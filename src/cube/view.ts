/**
 * Vẽ cube bằng Three.js (T11) + điều khiển chuột / cảm ứng / bàn phím (T12).
 * - Thân khối con và sticker là hai InstancedMesh → chỉ 2 lệnh vẽ cho mọi kích thước.
 * - Chỉ vẽ lại khi có thay đổi (đang xoay, đang kéo, đổi kích thước) để tiết kiệm pin.
 * - Hàng đợi nước xoay: nước sau chạy khi nước trước xong; hàng đợi dài thì xoay nhanh hơn.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CubeModel, type Move, type Vec3 } from './model';
import { pickTurn } from './drag';
import { CSTIMER_KEYS } from './keyboard';
import { formatMove, invertMove, parseMoves } from './notation';
import { decodeState, encodeState } from './state-string';

/** Màu theo thứ tự U R F D L B (chuẩn WCA: trắng trên, xanh lá trước). */
export const STICKER_COLORS = [0xf5f7fa, 0xe8222e, 0x16b84a, 0xffd500, 0xff7f11, 0x1565ff];
/** Vàng trên, trắng dưới — cách cầm phổ biến khi học CFOP (dấu thập trắng ở mặt dưới). */
export const YELLOW_TOP = [0xffd500, 0xe8222e, 0x16b84a, 0xf5f7fa, 0xff7f11, 0x1565ff];
const BODY_COLOR = 0x0b0f17;
const CUBE_WORLD_SIZE = 3;
const DRAG_THRESHOLD = 10;

export interface CubeViewOptions {
  size?: number;
  /** Thời gian một nước 90°, ms. */
  duration?: number;
  keyboard?: boolean;
  /** Cho phép xoay lớp bằng chuột / cảm ứng (tắt khi chỉ phát lời giải). */
  interactive?: boolean;
  /** Màu theo thứ tự U R F D L B; mặc định STICKER_COLORS (trắng trên). Dùng YELLOW_TOP cho thuật toán tầng cuối. */
  colors?: readonly number[];
}

export interface MoveEvent {
  move: Move;
  notation: string;
  solved: boolean;
  /** 'user' = người chơi xoay, 'program' = gọi từ code (scramble, phát lời giải, undo). */
  source: 'user' | 'program';
}

type Listener = (e: MoveEvent) => void;

interface Anim {
  move: Move;
  source: MoveEvent['source'];
  start: number;
  duration: number;
  stickers: number[];
  bodies: number[];
}

export function isWebGLAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

export class CubeView {
  model: CubeModel;
  readonly canvas: HTMLCanvasElement;
  duration: number;
  keyboard: boolean;
  interactive: boolean;
  private colors: readonly number[];

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private root = new THREE.Group();
  private bodyMesh!: THREE.InstancedMesh;
  private stickerMesh!: THREE.InstancedMesh;
  private bodyPos: Vec3[] = [];
  private queue: { move: Move; source: MoveEvent['source'] }[] = [];
  private anim: Anim | null = null;
  private history: Move[] = [];
  private redoStack: Move[] = [];
  private listeners = new Set<Listener>();
  private frame = 0;
  private yaw = 0.62;
  private pitch = 0.5;
  private drag: {
    id: number;
    x: number;
    y: number;
    mode: 'turn' | 'orbit' | 'done';
    sticker?: { pos: Vec3; normal: Vec3 };
  } | null = null;
  private raycaster = new THREE.Raycaster();
  private resizeObserver: ResizeObserver;
  private cleanup: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, opts: CubeViewOptions = {}) {
    this.canvas = canvas;
    this.duration = opts.duration ?? 160;
    this.keyboard = opts.keyboard ?? true;
    this.interactive = opts.interactive ?? true;
    this.colors = opts.colors ?? STICKER_COLORS;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene.add(new THREE.AmbientLight(0xffffff, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(3, 6, 5);
    this.scene.add(sun);
    this.scene.add(this.root);
    this.model = new CubeModel(opts.size ?? 3);
    this.build();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    this.bindInput();
  }

  // ---------------- API ----------------

  get size() {
    return this.model.n;
  }
  get busy() {
    return this.anim !== null || this.queue.length > 0;
  }
  get moveHistory(): readonly Move[] {
    return this.history;
  }

  on(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Thêm nước xoay (đối tượng Move hoặc chuỗi ký hiệu) vào hàng đợi. */
  move(moves: Move | Move[] | string, source: MoveEvent['source'] = 'program') {
    const list = typeof moves === 'string' ? parseMoves(moves, this.size) : Array.isArray(moves) ? moves : [moves];
    for (const move of list) this.queue.push({ move, source });
    if (source === 'user') this.redoStack = [];
    this.requestRender();
  }

  /** Áp dụng ngay, không animation (ví dụ scramble). */
  applyInstant(moves: Move[] | string) {
    this.flush();
    const list = typeof moves === 'string' ? parseMoves(moves, this.size) : moves;
    this.model.apply(list);
    this.history.push(...list);
    this.redoStack = [];
    this.layout();
  }

  /** Đặt cube về trạng thái giải rồi áp scramble ngay (không animation); xoá lịch sử Undo / Redo. */
  loadScramble(moves: Move[]) {
    this.flush();
    this.model = new CubeModel(this.size);
    this.model.apply(moves);
    this.history = [];
    this.redoStack = [];
    this.layout();
  }

  undo() {
    this.flush();
    const m = this.history.pop();
    if (!m) return;
    this.redoStack.push(m);
    this.queue.push({ move: invertMove(m), source: 'program' });
    this.skipHistory++;
    this.requestRender();
  }

  redo() {
    this.flush();
    const m = this.redoStack.pop();
    if (!m) return;
    this.queue.push({ move: m, source: 'program' });
    this.requestRender();
  }

  /** Đổi kích thước (về trạng thái đã giải). */
  setSize(n: number) {
    this.flush();
    this.model = new CubeModel(n);
    this.history = [];
    this.redoStack = [];
    this.build();
    this.resize();
  }

  reset() {
    this.setSize(this.size);
  }

  getState(): string {
    this.flush();
    return encodeState(this.model);
  }

  /** Mở trạng thái từ chuỗi (link chia sẻ). Ném lỗi nếu chuỗi không hợp lệ. */
  setState(text: string) {
    const model = decodeState(text);
    this.flush();
    this.model = model;
    this.history = [];
    this.redoStack = [];
    this.build();
    this.resize();
  }

  /** Góc nhìn (radian). */
  setView(yaw: number, pitch: number) {
    this.yaw = yaw;
    this.pitch = Math.max(-1.45, Math.min(1.45, pitch));
    this.placeCamera();
    this.requestRender();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.cleanup.forEach((fn) => fn());
    this.disposeMeshes();
    this.renderer.dispose();
    // Trả context WebGL ngay (trình duyệt chỉ cho khoảng 16 context mỗi trang)
    this.renderer.forceContextLoss();
    this.listeners.clear();
  }

  // ---------------- Dựng hình ----------------

  private get unit() {
    return CUBE_WORLD_SIZE / this.size;
  }
  private world(c: number) {
    return (c * this.unit) / 2;
  }

  private disposeMeshes() {
    for (const m of [this.bodyMesh, this.stickerMesh]) {
      if (!m) continue;
      this.root.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.dispose();
    }
  }

  private build() {
    this.disposeMeshes();
    const n = this.size;
    const u = this.unit;
    const coords = Array.from({ length: n }, (_, i) => 2 * i - (n - 1));
    this.bodyPos = [];
    for (const x of coords)
      for (const y of coords)
        for (const z of coords) if ([x, y, z].some((c) => Math.abs(c) === n - 1)) this.bodyPos.push([x, y, z]);

    const bodyGeo = new RoundedBoxGeometry(u * 0.98, u * 0.98, u * 0.98, 2, u * 0.12);
    this.bodyMesh = new THREE.InstancedMesh(
      bodyGeo,
      new THREE.MeshLambertMaterial({ color: BODY_COLOR }),
      this.bodyPos.length,
    );

    const half = u * 0.42;
    const r = u * 0.12;
    const shape = new THREE.Shape();
    shape.moveTo(-half + r, -half);
    shape.lineTo(half - r, -half);
    shape.quadraticCurveTo(half, -half, half, -half + r);
    shape.lineTo(half, half - r);
    shape.quadraticCurveTo(half, half, half - r, half);
    shape.lineTo(-half + r, half);
    shape.quadraticCurveTo(-half, half, -half, half - r);
    shape.lineTo(-half, -half + r);
    shape.quadraticCurveTo(-half, -half, -half + r, -half);
    this.stickerMesh = new THREE.InstancedMesh(
      new THREE.ShapeGeometry(shape, 3),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      this.model.stickers.length,
    );
    const color = new THREE.Color();
    this.model.stickers.forEach((s, i) => this.stickerMesh.setColorAt(i, color.setHex(this.colors[s.color])));
    this.root.add(this.bodyMesh, this.stickerMesh);
    this.layout();
  }

  private tmpM = new THREE.Matrix4();
  private tmpR = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpV = new THREE.Vector3();
  private zAxis = new THREE.Vector3(0, 0, 1);

  private stickerMatrix(i: number, out: THREE.Matrix4) {
    const s = this.model.stickers[i];
    const n = this.tmpV.set(s.normal[0], s.normal[1], s.normal[2]);
    this.tmpQ.setFromUnitVectors(this.zAxis, n);
    const off = this.unit / 2 + 0.002;
    out.makeRotationFromQuaternion(this.tmpQ);
    out.setPosition(
      this.world(s.pos[0]) + n.x * off,
      this.world(s.pos[1]) + n.y * off,
      this.world(s.pos[2]) + n.z * off,
    );
    return out;
  }

  private bodyMatrix(j: number, out: THREE.Matrix4) {
    const p = this.bodyPos[j];
    return out.makeTranslation(this.world(p[0]), this.world(p[1]), this.world(p[2]));
  }

  /** Đặt lại toàn bộ ma trận theo mô hình (sau khi xong một nước). */
  private layout() {
    for (let i = 0; i < this.model.stickers.length; i++)
      this.stickerMesh.setMatrixAt(i, this.stickerMatrix(i, this.tmpM));
    for (let j = 0; j < this.bodyPos.length; j++) this.bodyMesh.setMatrixAt(j, this.bodyMatrix(j, this.tmpM));
    this.stickerMesh.instanceMatrix.needsUpdate = true;
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.stickerMesh.computeBoundingSphere();
    this.requestRender();
  }

  private resize() {
    const w = this.canvas.clientWidth || 300;
    const h = this.canvas.clientHeight || 300;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
    this.requestRender();
  }

  private placeCamera() {
    // Lùi camera đủ xa để cube vừa khung cả khi khung hẹp.
    const fit = CUBE_WORLD_SIZE * 2.05;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = fit / 2 / Math.tan(vFov / 2) / Math.min(1, this.camera.aspect);
    this.camera.position.set(
      dist * Math.cos(this.pitch) * Math.sin(this.yaw),
      dist * Math.sin(this.pitch),
      dist * Math.cos(this.pitch) * Math.cos(this.yaw),
    );
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
  }

  // ---------------- Vòng vẽ và animation ----------------

  private skipHistory = 0;

  private requestRender() {
    if (this.frame) return;
    this.frame = requestAnimationFrame((t) => {
      this.frame = 0;
      this.tick(t);
    });
  }

  private startNext(now: number) {
    const next = this.queue.shift();
    if (!next) return;
    const set = new Set(next.move.layers);
    const ax = next.move.axis;
    const stickers: number[] = [];
    this.model.stickers.forEach((s, i) => set.has(s.pos[ax]) && stickers.push(i));
    const bodies: number[] = [];
    this.bodyPos.forEach((p, j) => set.has(p[ax]) && bodies.push(j));
    const speedUp = Math.min(3, 1 + this.queue.length * 0.25);
    const duration = (this.duration * (Math.abs(next.move.turns) === 2 ? 1.5 : 1)) / speedUp;
    this.anim = { move: next.move, source: next.source, start: now, duration, stickers, bodies };
  }

  private finish(anim: Anim) {
    this.anim = null;
    this.model.apply(anim.move);
    if (this.skipHistory > 0) this.skipHistory--;
    else this.history.push(anim.move);
    this.layout();
    const ev: MoveEvent = {
      move: anim.move,
      notation: formatMove(anim.move, this.size),
      solved: this.model.isSolved(),
      source: anim.source,
    };
    this.listeners.forEach((l) => l(ev));
  }

  /** Hoàn tất ngay mọi nước đang chờ (trước khi đọc trạng thái hoặc bắt đầu kéo). */
  private flush() {
    if (this.anim) this.finish(this.anim);
    while (this.queue.length) {
      this.startNext(0);
      if (this.anim) this.finish(this.anim);
    }
  }

  private tick(now: number) {
    if (!this.anim && this.queue.length) this.startNext(now);
    const a = this.anim;
    if (a) {
      const t = Math.min(1, (now - a.start) / a.duration);
      if (t >= 1) {
        this.finish(a);
      } else {
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        this.tmpR.makeRotationAxis(AXES[a.move.axis], (a.move.turns * Math.PI * e) / 2);
        for (const i of a.stickers)
          this.stickerMesh.setMatrixAt(i, this.stickerMatrix(i, this.tmpM).premultiply(this.tmpR));
        for (const j of a.bodies) this.bodyMesh.setMatrixAt(j, this.bodyMatrix(j, this.tmpM).premultiply(this.tmpR));
        this.stickerMesh.instanceMatrix.needsUpdate = true;
        this.bodyMesh.instanceMatrix.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
    if (this.anim || this.queue.length) this.requestRender();
  }

  // ---------------- Điều khiển (T12) ----------------

  /** Đổi toạ độ mô hình (nhân đôi) sang pixel trên canvas. */
  project = (p: Vec3) => {
    const v = this.tmpV.set(this.world(p[0]), this.world(p[1]), this.world(p[2])).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - v.y) / 2) * this.canvas.clientHeight };
  };

  /** Sticker nằm dưới điểm (x, y) trên canvas, nếu có. */
  pickSticker(x: number, y: number): { pos: Vec3; normal: Vec3; index: number } | null {
    const ndc = new THREE.Vector2((x / this.canvas.clientWidth) * 2 - 1, -(y / this.canvas.clientHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.intersectObjects([this.stickerMesh, this.bodyMesh], false)[0];
    if (!hit || hit.object !== this.stickerMesh || hit.instanceId === undefined) return null;
    const s = this.model.stickers[hit.instanceId];
    return { pos: [...s.pos] as Vec3, normal: [...s.normal] as Vec3, index: hit.instanceId };
  }

  private bindInput() {
    const c = this.canvas;
    c.style.touchAction = 'none';
    const local = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || this.drag) return;
      this.flush();
      const p = local(e);
      const sticker = this.interactive ? this.pickSticker(p.x, p.y) : null;
      this.drag = { id: e.pointerId, x: p.x, y: p.y, mode: sticker ? 'turn' : 'orbit', sticker: sticker ?? undefined };
      c.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      const p = local(e);
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      if (d.mode === 'orbit') {
        this.setView(this.yaw - dx * 0.008, this.pitch + dy * 0.008);
        d.x = p.x;
        d.y = p.y;
      } else if (d.mode === 'turn' && Math.hypot(dx, dy) > DRAG_THRESHOLD && d.sticker) {
        const mv = pickTurn(d.sticker, { x: dx, y: dy }, this.project);
        if (mv) this.move(mv, 'user');
        d.mode = 'done';
      }
    };
    const up = (e: PointerEvent) => {
      if (this.drag?.id === e.pointerId) this.drag = null;
    };
    const key = (e: KeyboardEvent) => {
      if (!this.keyboard || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const notation = CSTIMER_KEYS[e.key.toLowerCase()];
      if (!notation) return;
      try {
        this.move(parseMoves(notation, this.size), 'user');
        e.preventDefault();
      } catch {
        // Nước không có trên cube này (ví dụ M trên 2x2): bỏ qua
      }
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    this.cleanup.push(() => {
      c.removeEventListener('pointerdown', down);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', up);
      c.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    });
  }
}

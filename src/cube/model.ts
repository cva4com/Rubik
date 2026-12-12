/**
 * Mô hình trạng thái Rubik NxN (T11), không phụ thuộc giao diện.
 *
 * Toạ độ "nhân đôi" để luôn là số nguyên: tâm khối con nằm ở -(n-1), -(n-3), …, n-1 trên mỗi trục;
 * mặt ngoài của cube ở ±n. Trục: x sang phải (R), y lên trên (U), z hướng về người xem (F).
 * Mỗi nhãn màu (sticker) lưu tâm khối con chứa nó (`pos`), hướng mặt (`normal`) và màu ban đầu.
 * Một nước xoay = quay các sticker có pos[axis] thuộc `layers` quanh trục +axis, mỗi bước 90° ngược
 * chiều kim đồng hồ khi nhìn từ phía +axis (quy tắc bàn tay phải, giống Three.js).
 */
export type Vec3 = [number, number, number];
export type Axis = 0 | 1 | 2;

/** turns: số bước 90° quanh trục +axis (dương = ngược chiều kim đồng hồ). Giữ dấu của nước 180° để vẽ đúng chiều. */
export interface Move {
  axis: Axis;
  layers: number[];
  turns: -2 | -1 | 1 | 2;
}

export const FACE_ORDER = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
export type Face = (typeof FACE_ORDER)[number];

/** Khung đọc từng mặt: n = pháp tuyến, r = hướng cột tăng, d = hướng hàng tăng (theo sơ đồ trải phẳng chuẩn). */
export interface FaceFrame {
  n: Vec3;
  r: Vec3;
  d: Vec3;
}
export const FRAMES: Record<Face, FaceFrame> = {
  U: { n: [0, 1, 0], r: [1, 0, 0], d: [0, 0, 1] },
  R: { n: [1, 0, 0], r: [0, 0, -1], d: [0, -1, 0] },
  F: { n: [0, 0, 1], r: [1, 0, 0], d: [0, -1, 0] },
  D: { n: [0, -1, 0], r: [1, 0, 0], d: [0, 0, -1] },
  L: { n: [-1, 0, 0], r: [0, 0, 1], d: [0, -1, 0] },
  B: { n: [0, 0, -1], r: [-1, 0, 0], d: [0, -1, 0] },
};

export interface Sticker {
  pos: Vec3;
  normal: Vec3;
  /** Chỉ số trong FACE_ORDER của mặt chứa sticker khi cube đã giải. */
  color: number;
}

export const MIN_SIZE = 2;
export const MAX_SIZE = 7;

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Quay vector nguyên q bước 90° quanh trục +axis. */
export function rotateVec(v: Vec3, axis: Axis, q: number): Vec3 {
  let [x, y, z] = v;
  const k = ((q % 4) + 4) % 4;
  for (let i = 0; i < k; i++) {
    // 0 - v thay cho -v để không sinh ra -0
    if (axis === 0) [y, z] = [0 - z, y];
    else if (axis === 1) [x, z] = [z, 0 - x];
    else [x, y] = [0 - y, x];
  }
  return [x, y, z];
}

export function faceOfNormal(normal: Vec3): number {
  for (let i = 0; i < 6; i++) {
    const f = FRAMES[FACE_ORDER[i]].n;
    if (f[0] === normal[0] && f[1] === normal[1] && f[2] === normal[2]) return i;
  }
  throw new Error(`Pháp tuyến không hợp lệ: ${normal.join(',')}`);
}

/** Các toạ độ lớp hợp lệ của cube n: -(n-1), -(n-3), …, n-1. */
export function layerCoords(n: number): number[] {
  return Array.from({ length: n }, (_, i) => 2 * i - (n - 1));
}

function assertSize(n: number) {
  if (!Number.isInteger(n) || n < MIN_SIZE || n > MAX_SIZE) {
    throw new RangeError(`Kích thước cube phải từ ${MIN_SIZE} đến ${MAX_SIZE}, nhận được ${n}`);
  }
}

export class CubeModel {
  readonly n: number;
  /** Mảng cố định thứ tự; nước xoay chỉ đổi pos/normal của từng phần tử (View dựa vào điều này). */
  readonly stickers: Sticker[];

  constructor(n: number, facelets?: ArrayLike<number>) {
    assertSize(n);
    this.n = n;
    this.stickers = [];
    FACE_ORDER.forEach((face, fi) => {
      const { n: nn, r, d } = FRAMES[face];
      for (let row = 0; row < n; row++)
        for (let col = 0; col < n; col++) {
          const a = 2 * col - (n - 1);
          const b = 2 * row - (n - 1);
          const pos: Vec3 = [0, 1, 2].map((k) => r[k] * a + d[k] * b + nn[k] * (n - 1)) as Vec3;
          const color = facelets ? facelets[fi * n * n + row * n + col] : fi;
          this.stickers.push({ pos, normal: [...nn] as Vec3, color });
        }
    });
    if (facelets) {
      if (facelets.length !== 6 * n * n) throw new Error('Số ô màu không khớp kích thước cube');
      const counts = new Array(6).fill(0);
      for (const s of this.stickers) {
        if (!(s.color >= 0 && s.color < 6)) throw new Error('Màu không hợp lệ');
        counts[s.color]++;
      }
      if (counts.some((c) => c !== n * n)) throw new Error(`Mỗi màu phải có đúng ${n * n} ô`);
    }
  }

  clone(): CubeModel {
    return new CubeModel(this.n, this.facelets());
  }

  /** Áp dụng một hoặc nhiều nước xoay (thay đổi tại chỗ). */
  apply(moves: Move | readonly Move[]): this {
    const list = Array.isArray(moves) ? moves : [moves as Move];
    for (const m of list) {
      const set = new Set(m.layers);
      for (const s of this.stickers) {
        if (!set.has(s.pos[m.axis])) continue;
        s.pos = rotateVec(s.pos, m.axis, m.turns);
        s.normal = rotateVec(s.normal, m.axis, m.turns);
      }
    }
    return this;
  }

  /** Màu theo thứ tự mặt U R F D L B, mỗi mặt đọc từ trái sang phải, trên xuống dưới. */
  facelets(): Uint8Array {
    const n = this.n;
    const out = new Uint8Array(6 * n * n);
    for (const s of this.stickers) {
      const fi = faceOfNormal(s.normal);
      const { r, d } = FRAMES[FACE_ORDER[fi]];
      const col = (dot(s.pos, r) + n - 1) / 2;
      const row = (dot(s.pos, d) + n - 1) / 2;
      out[fi * n * n + row * n + col] = s.color;
    }
    return out;
  }

  /** Đã giải khi mỗi mặt chỉ có một màu, ở bất kỳ hướng cầm nào. */
  isSolved(): boolean {
    const first = new Int8Array(6).fill(-1);
    for (const s of this.stickers) {
      const fi = faceOfNormal(s.normal);
      if (first[fi] === -1) first[fi] = s.color;
      else if (first[fi] !== s.color) return false;
    }
    return true;
  }
}

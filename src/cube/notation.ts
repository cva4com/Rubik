/**
 * Ký hiệu WCA / SiGN cho cube NxN (T11).
 * Hỗ trợ: R U F L D B, hậu tố ' 2 2', lớp rộng Rw / r / 3Rw / 3r, lớp đơn 2R,
 * lớp giữa M E S (mọi lớp trong), xoay cả khối x y z, nhóm ngoặc có lặp (R U R' U')2.
 */
import { layerCoords, type Axis, type Move } from './model';

export class NotationError extends Error {
  constructor(
    message: string,
    readonly token?: string,
  ) {
    super(message);
    this.name = 'NotationError';
  }
}

interface FaceDef {
  axis: Axis;
  /** Hướng mặt trên trục: +1 (R U F) hoặc -1 (L D B). */
  side: 1 | -1;
}
const FACES: Record<string, FaceDef> = {
  R: { axis: 0, side: 1 },
  L: { axis: 0, side: -1 },
  U: { axis: 1, side: 1 },
  D: { axis: 1, side: -1 },
  F: { axis: 2, side: 1 },
  B: { axis: 2, side: -1 },
};
/** Chiều xoay (quanh +axis) của nước theo chiều kim đồng hồ. M theo L, E theo D, S theo F; x theo R, y theo U, z theo F. */
const SLICES: Record<string, { axis: Axis; cw: 1 | -1 }> = {
  M: { axis: 0, cw: 1 },
  E: { axis: 1, cw: 1 },
  S: { axis: 2, cw: -1 },
};
const ROTATIONS: Record<string, { axis: Axis; cw: 1 | -1 }> = {
  x: { axis: 0, cw: -1 },
  y: { axis: 1, cw: -1 },
  z: { axis: 2, cw: -1 },
};

/** Toạ độ lớp thứ `depth` (đếm từ 1) tính từ mặt có hướng `side`. */
export const layerAt = (n: number, side: 1 | -1, depth: number) => side * (n - 1 - 2 * (depth - 1));

function normTurns(t: number): Move['turns'] | null {
  const q = ((t % 4) + 4) % 4;
  if (q === 0) return null;
  if (q === 1) return 1;
  if (q === 3) return -1;
  return t < 0 ? -2 : 2;
}

const TOKEN = /^(\d+)?([URFDLBurfdlbMESxyz])(w)?(\d+)?(')?$/;

function parseToken(tok: string, n: number): Move | null {
  const m = TOKEN.exec(tok);
  if (!m) throw new NotationError(`Không hiểu ký hiệu "${tok}"`, tok);
  const [, pre, letter, wide, amountStr, prime] = m;
  const amount = (amountStr ? Number(amountStr) : 1) * (prime ? -1 : 1);
  let axis: Axis;
  let layers: number[];
  let cw: number;

  if (letter in ROTATIONS || letter in SLICES) {
    if (pre || wide) throw new NotationError(`"${tok}": không dùng số lớp hoặc w với ${letter}`, tok);
    const def = ROTATIONS[letter] ?? SLICES[letter];
    axis = def.axis;
    cw = def.cw;
    layers = letter in ROTATIONS ? layerCoords(n) : layerCoords(n).slice(1, -1);
    if (layers.length === 0) throw new NotationError(`"${tok}": cube ${n}x${n} không có lớp giữa`, tok);
  } else {
    const lower = letter === letter.toLowerCase();
    const face = FACES[letter.toUpperCase()];
    if (lower && wide) throw new NotationError(`"${tok}": không dùng w với chữ thường`, tok);
    axis = face.axis;
    cw = -face.side;
    const depth = pre ? Number(pre) : 1;
    if (lower || wide) {
      const count = pre ? depth : 2;
      if (count < 1 || count > n) throw new NotationError(`"${tok}": cube ${n}x${n} không có ${count} lớp`, tok);
      layers = Array.from({ length: count }, (_, i) => layerAt(n, face.side, i + 1));
    } else {
      if (depth < 1 || depth > n) throw new NotationError(`"${tok}": cube ${n}x${n} không có lớp ${depth}`, tok);
      layers = [layerAt(n, face.side, depth)];
    }
  }
  const turns = normTurns(cw * amount);
  return turns === null ? null : { axis, layers, turns };
}

/** Đọc chuỗi ký hiệu thành danh sách nước xoay. Ném NotationError nếu có ký hiệu sai. */
export function parseMoves(text: string, n: number): Move[] {
  const clean = text.replace(/[’′`]/g, "'");
  const tokens = clean.match(/\(|\)\d*'?|[^\s()]+/g) ?? [];
  const stack: Move[][] = [[]];
  for (const tok of tokens) {
    if (tok === '(') {
      stack.push([]);
    } else if (tok.startsWith(')')) {
      if (stack.length < 2) throw new NotationError('Thừa dấu ")"', tok);
      let group = stack.pop()!;
      const [, rep, prime] = /^\)(\d*)('?)$/.exec(tok)!;
      if (prime) group = invertMoves(group);
      const times = rep ? Number(rep) : 1;
      for (let i = 0; i < times; i++) stack[stack.length - 1].push(...group);
    } else {
      // Cho phép "R'2" viết như "R2'"
      const fixed = tok.replace(/^(.*?)'(\d+)$/, "$1$2'");
      const mv = parseToken(fixed, n);
      if (mv) stack[stack.length - 1].push(mv);
    }
  }
  if (stack.length !== 1) throw new NotationError('Thiếu dấu ")"');
  return stack[0];
}

export const invertMove = (m: Move): Move => ({ ...m, layers: [...m.layers], turns: -m.turns as Move['turns'] });
export const invertMoves = (ms: readonly Move[]): Move[] => [...ms].reverse().map(invertMove);

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Ghi một nước xoay thành ký hiệu ngắn nhất có thể. */
export function formatMove(m: Move, n: number): string {
  const all = layerCoords(n);
  const suffix = (cw: number) => {
    const q = m.turns * cw; // số bước theo chiều kim đồng hồ của ký hiệu
    // Nước 180° luôn ghi "2" (R2 và R2' cho cùng trạng thái)
    return q === 1 ? '' : q === -1 ? "'" : '2';
  };
  const rot = Object.entries(ROTATIONS).find(([, d]) => d.axis === m.axis)!;
  if (sameSet(m.layers, all)) return rot[0] + suffix(rot[1].cw);
  const slice = Object.entries(SLICES).find(([, d]) => d.axis === m.axis)!;
  if (n >= 3 && sameSet(m.layers, all.slice(1, -1))) return slice[0] + suffix(slice[1].cw);

  for (const [letter, def] of Object.entries(FACES)) {
    if (def.axis !== m.axis) continue;
    const k = m.layers.length;
    const outer = Array.from({ length: k }, (_, i) => layerAt(n, def.side, i + 1));
    if (sameSet(m.layers, outer)) {
      const name = k === 1 ? letter : k === 2 ? `${letter}w` : `${k}${letter}w`;
      return name + suffix(-def.side);
    }
  }
  if (m.layers.length === 1) {
    const c = m.layers[0];
    const [letter, def] = Object.entries(FACES).find(
      ([, d]) => d.axis === m.axis && (c >= 0 ? d.side === 1 : d.side === -1),
    )!;
    const depth = (n - 1 - c * def.side) / 2 + 1;
    return `${depth}${letter}` + suffix(-def.side);
  }
  throw new NotationError('Không ghi được nước xoay này bằng một ký hiệu');
}

export const formatMoves = (ms: readonly Move[], n: number) => ms.map((m) => formatMove(m, n)).join(' ');

/**
 * Chuỗi xoay ngẫu nhiên (dùng tạm cho trang thử nghiệm; scramble chuẩn WCA làm ở T15).
 * Không có hai nước liền nhau cùng trục.
 */
export function randomMoves(n: number, length: number, rand: () => number = Math.random): Move[] {
  const out: Move[] = [];
  const faces = Object.values(FACES);
  let last = -1;
  while (out.length < length) {
    const f = faces[Math.floor(rand() * 6)];
    if (f.axis === last) continue;
    last = f.axis;
    const maxDepth = Math.max(1, Math.floor(n / 2));
    const depth = 1 + Math.floor(rand() * maxDepth);
    const layers = Array.from({ length: depth }, (_, i) => layerAt(n, f.side, i + 1));
    const turns = ([1, -1, 2] as const)[Math.floor(rand() * 3)];
    out.push({ axis: f.axis, layers, turns });
  }
  return out;
}

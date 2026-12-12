/**
 * Kiểm chứng thuật toán (T19, AC-17). Hàm thuần, dùng trong unit test và có thể dùng khi build.
 *
 * Quy ước: "trạng thái case" = cube đã giải rồi áp chuỗi đảo của thuật toán. Thuật toán đúng khi áp lên
 * trạng thái case thì đạt mục tiêu của nhóm (ví dụ OLL: hai tầng dưới còn nguyên, mặt trên một màu).
 * Vì case được sinh từ chính thuật toán, phần kiểm tra thật sự nằm ở: (1) thuật toán không phá phần phải
 * giữ (F2L, tầng dưới…), (2) case có đúng đặc trưng của nhóm (số cạnh lật, kiểu hoán vị…), (3) các case
 * trong một bộ khác nhau đôi một, và các thuật toán của cùng một case cho cùng một case.
 */
import { CubeModel, FACE_ORDER, FRAMES, faceOfNormal, type Vec3 } from './model';
import { invertMoves, parseMoves } from './notation';

const ROT_A = ['', 'x', 'x2', "x'", 'z', "z'"];
const ROT_B = ['', 'y', 'y2', "y'"];

/** Số sticker có màu trùng mặt đang nằm (tức là "đúng chỗ" so với hướng cầm chuẩn). */
function matchCount(c: CubeModel): number {
  let k = 0;
  for (const s of c.stickers) if (s.color === faceOfNormal(s.normal)) k++;
  return k;
}

/** Xoay cả khối về hướng chuẩn (trắng U, xanh lá F) — chọn trong 24 hướng cái khớp màu nhiều nhất. */
export function normalize(cube: CubeModel): CubeModel {
  let best = cube;
  let bestScore = -1;
  for (const a of ROT_A)
    for (const b of ROT_B) {
      const c = cube.clone().apply(parseMoves(`${a} ${b}`, cube.n));
      const score = matchCount(c);
      if (score > bestScore) {
        best = c;
        bestScore = score;
      }
    }
  return best;
}

const key = (p: Vec3) => p.join(',');

/** Các khối con (theo toạ độ tâm) cùng sticker của chúng. */
function cubies(c: CubeModel) {
  const map = new Map<string, { pos: Vec3; stickers: { color: number; face: number }[] }>();
  for (const s of c.stickers) {
    const k = key(s.pos);
    const e = map.get(k) ?? { pos: s.pos, stickers: [] };
    e.stickers.push({ color: s.color, face: faceOfNormal(s.normal) });
    map.set(k, e);
  }
  return [...map.values()];
}

/** Mọi khối con thoả `where` đều đúng chỗ và đúng hướng (cube đã được normalize). */
export function cubiesSolved(c: CubeModel, where: (pos: Vec3) => boolean): boolean {
  return cubies(c).every((q) => !where(q.pos) || q.stickers.every((s) => s.color === s.face));
}

/** Toàn bộ trừ tầng trên cùng. */
export const f2lSolved = (c: CubeModel) => cubiesSolved(c, (p) => p[1] < c.n - 1);
/** Tầng dưới cùng. */
export const firstLayerSolved = (c: CubeModel) => cubiesSolved(c, (p) => p[1] === -(c.n - 1));
/** Dấu thập mặt D (cạnh tầng dưới, chỉ cube 3x3). */
export const crossSolved = (c: CubeModel) =>
  cubiesSolved(c, (p) => p[1] === -(c.n - 1) && p.filter((v) => Math.abs(v) === c.n - 1).length === 2);

/** Mặt U một màu. */
export function topOriented(c: CubeModel): boolean {
  const n = c.n;
  const f = c.facelets();
  return f.slice(0, n * n).every((x) => x === f[0]);
}

export function isSolvedState(c: CubeModel) {
  return c.isSolved();
}

/** Trạng thái case: cube giải rồi áp chuỗi đảo của thuật toán; đã normalize. */
export function caseState(alg: string, n: number): CubeModel {
  return normalize(new CubeModel(n).apply(invertMoves(parseMoves(alg, n))));
}

/** Khoá nhận diện case không phụ thuộc AUF trước / sau: chuỗi màu nhỏ nhất qua 16 biến thể. */
export function caseKey(alg: string, n: number, project: (c: CubeModel) => string = fullString): string {
  const inv = invertMoves(parseMoves(alg, n));
  const turns = ['', 'U', 'U2', "U'"];
  let best: string | null = null;
  for (const a of turns)
    for (const b of turns) {
      const c = normalize(new CubeModel(n).apply(parseMoves(a, n)).apply(inv).apply(parseMoves(b, n)));
      const s = project(c);
      if (best === null || s < best) best = s;
    }
  return best!;
}

export const fullString = (c: CubeModel) => Array.from(c.facelets(), (x) => 'URFDLB'[x]).join('');

/** Mẫu định hướng tầng trên: 1 nếu ô mang màu của mặt U (dùng cho OLL / OCLL). */
export function orientationString(c: CubeModel): string {
  const n = c.n;
  const f = c.facelets();
  const uColor = 0; // cube đã normalize: mặt U luôn mang màu 0
  let s = '';
  for (let fi = 0; fi < 6; fi++)
    for (let r = 0; r < n; r++)
      for (let col = 0; col < n; col++) {
        const onTop = fi === 0 || (fi !== 3 && r === 0);
        if (onTop) s += f[fi * n * n + r * n + col] === uColor ? '1' : '0';
      }
  return s;
}

/** Số cạnh tầng trên bị lật (màu U không nằm ở mặt U) — 3x3. */
export function flippedTopEdges(c: CubeModel): number {
  let k = 0;
  for (const q of cubies(c)) {
    if (q.pos[1] !== 2 || q.pos.filter((v) => v !== 0).length !== 2) continue;
    const u = q.stickers.find((s) => s.color === 0);
    if (u && u.face !== 0) k++;
  }
  return k;
}

/** Vị trí gốc của khối con theo bộ màu của nó. */
function homeOf(colors: number[], n: number): string {
  const p: Vec3 = [0, 0, 0];
  for (const c of colors) {
    const nn = FRAMES[FACE_ORDER[c]].n;
    for (let k = 0; k < 3; k++) p[k] += nn[k] * (n - 1);
  }
  return key(p);
}

/** Kiểu chu trình của hoán vị góc / cạnh tầng trên (bỏ chu trình độ dài 1), ví dụ { corners: [2], edges: [2] }. */
export function topCycles(c: CubeModel): { corners: number[]; edges: number[] } {
  const n = c.n;
  const top = cubies(c).filter((q) => q.pos[1] === n - 1 && q.pos.filter((v) => v !== 0).length >= 2);
  const where = new Map<string, string>(); // vị trí hiện tại → vị trí gốc của khối đang nằm đó
  for (const q of top)
    where.set(
      key(q.pos),
      homeOf(
        q.stickers.map((s) => s.color),
        n,
      ),
    );
  const cycles = (isCorner: boolean) => {
    const seen = new Set<string>();
    const out: number[] = [];
    for (const q of top) {
      const k = key(q.pos);
      if ((q.pos.filter((v) => v !== 0).length === 3) !== isCorner || seen.has(k)) continue;
      let len = 0;
      let cur = k;
      while (!seen.has(cur)) {
        seen.add(cur);
        cur = where.get(cur)!;
        len++;
      }
      if (len > 1) out.push(len);
    }
    return out.sort();
  };
  return { corners: cycles(true), edges: cycles(false) };
}

/** Có biến thể AUF nào của case có kiểu chu trình như mong đợi không. */
export function matchesCycles(alg: string, expected: { corners: number[]; edges: number[] }): boolean {
  const inv = invertMoves(parseMoves(alg, 3));
  const turns = ['', 'U', 'U2', "U'"];
  const want = JSON.stringify(expected);
  for (const a of turns)
    for (const b of turns) {
      const c = normalize(new CubeModel(3).apply(parseMoves(a, 3)).apply(inv).apply(parseMoves(b, 3)));
      if (JSON.stringify(topCycles(c)) === want) return true;
    }
  return false;
}

/** Thuật toán có làm gì ngoài xoay mặt U không (tránh dữ liệu "rỗng"). */
export function isOnlyAuf(alg: string, n: number): boolean {
  const c = caseState(alg, n);
  for (const t of ['', 'U', 'U2', "U'"]) if (c.clone().apply(parseMoves(t, n)).isSolved()) return true;
  return false;
}

/** Vị trí + hướng của khối góc và cạnh khe FR trong trạng thái case, nhỏ nhất qua AUF (F2L). */
export function f2lPairKey(alg: string): string {
  const inv = invertMoves(parseMoves(alg, 3));
  let best: string | null = null;
  for (const a of ['', 'U', 'U2', "U'"]) {
    const c = normalize(new CubeModel(3).apply(inv).apply(parseMoves(a, 3)));
    // Góc F-R-D (màu 2,1,3) và cạnh F-R (màu 2,1)
    const parts: string[] = [];
    for (const q of cubies(c)) {
      const colors = q.stickers
        .map((s) => s.color)
        .sort()
        .join('');
      if (colors === '123' || colors === '12')
        parts.push(
          `${colors}@${key(q.pos)}:${q.stickers
            .map((s) => `${s.color}${s.face}`)
            .sort()
            .join('')}`,
        );
    }
    const s = parts.sort().join('|');
    if (best === null || s < best) best = s;
  }
  return best!;
}

/** F2L: thuật toán chỉ được đụng khe FR và tầng trên; dấu thập và 3 khe còn lại giữ nguyên. */
export function f2lOtherSlotsIntact(alg: string): boolean {
  const c = caseState(alg, 3);
  return cubiesSolved(c, (p) => p[1] < 2 && !(p[0] === 2 && p[2] === 2));
}

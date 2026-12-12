/**
 * Solver 3x3 (T16): đọc trạng thái cube từ màu từng ô, kiểm tra hợp lệ và chuyển sang dạng mảnh
 * (hoán vị + hướng) theo thứ tự Reid — cũng là thứ tự của cubing.js (EDGES / CORNERS).
 */
import { CubeModel, FACE_ORDER, FRAMES, faceOfNormal, type Face, type Vec3 } from '../cube/model';

export const EDGE_SLOTS = ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'] as const;
export const CORNER_SLOTS = ['UFR', 'URB', 'UBL', 'ULF', 'DRF', 'DFL', 'DLB', 'DBR'] as const;

const faceIndex = (f: string) => FACE_ORDER.indexOf(f as Face);
const slotPos = (slot: string): Vec3 => {
  const p: Vec3 = [0, 0, 0];
  for (const ch of slot) for (let k = 0; k < 3; k++) p[k] += FRAMES[ch as Face].n[k] * 2;
  return p;
};

export interface PieceState {
  edges: { pieces: number[]; orientation: number[] };
  corners: { pieces: number[]; orientation: number[] };
}

export type ValidationError =
  | { code: 'incomplete'; count: number }
  | { code: 'colorCount'; color: number; count: number }
  | { code: 'centers' }
  | { code: 'badPiece'; slot: string }
  | { code: 'duplicatePiece'; slot: string }
  | { code: 'edgeFlip' }
  | { code: 'cornerTwist' }
  | { code: 'parity' };

/** Màu (chỉ số mặt U R F D L B) của sticker trên mặt `face` tại khối con `pos`. */
function colorAt(cube: CubeModel, pos: Vec3, face: string): number {
  const fi = faceIndex(face);
  const s = cube.stickers.find((st) => st.pos.every((v, k) => v === pos[k]) && faceOfNormal(st.normal) === fi)!;
  return s.color;
}

/** facelets: 54 ô theo thứ tự U R F D L B (mỗi mặt đọc trái → phải, trên → dưới), -1 = chưa tô. */
export function validateFacelets(
  facelets: readonly number[],
): { ok: true; state: PieceState; cube: CubeModel } | { ok: false; error: ValidationError } {
  const empty = facelets.filter((c) => c < 0).length;
  if (empty) return { ok: false, error: { code: 'incomplete', count: empty } };
  for (let c = 0; c < 6; c++) {
    const count = facelets.filter((x) => x === c).length;
    if (count !== 9) return { ok: false, error: { code: 'colorCount', color: c, count } };
  }
  // Giữ mặt trắng ở trên, xanh lá ở trước: tâm mỗi mặt phải đúng màu của mặt đó
  for (let f = 0; f < 6; f++) if (facelets[f * 9 + 4] !== f) return { ok: false, error: { code: 'centers' } };
  const cube = new CubeModel(3, facelets);

  const edges = { pieces: [] as number[], orientation: [] as number[] };
  for (const slot of EDGE_SLOTS) {
    const pos = slotPos(slot);
    const cols = [...slot].map((f) => colorAt(cube, pos, f));
    const idx = EDGE_SLOTS.findIndex((p) => {
      const pc = [...p].map(faceIndex);
      return (pc[0] === cols[0] && pc[1] === cols[1]) || (pc[0] === cols[1] && pc[1] === cols[0]);
    });
    if (idx < 0) return { ok: false, error: { code: 'badPiece', slot } };
    if (edges.pieces.includes(idx)) return { ok: false, error: { code: 'duplicatePiece', slot } };
    edges.pieces.push(idx);
    // 0 khi màu "chính" của mảnh (chữ đầu trong tên) nằm ở mặt chính của vị trí
    edges.orientation.push(cols[0] === faceIndex(EDGE_SLOTS[idx][0]) ? 0 : 1);
  }

  const corners = { pieces: [] as number[], orientation: [] as number[] };
  for (const slot of CORNER_SLOTS) {
    const pos = slotPos(slot);
    const cols = [...slot].map((f) => colorAt(cube, pos, f));
    const idx = CORNER_SLOTS.findIndex((p) => {
      const pc = [...p].map(faceIndex).sort();
      return pc.join() === [...cols].sort().join();
    });
    if (idx < 0) return { ok: false, error: { code: 'badPiece', slot } };
    if (corners.pieces.includes(idx)) return { ok: false, error: { code: 'duplicatePiece', slot } };
    // Thứ tự màu phải cùng chiều với mảnh thật (một góc "lắp ngược" cũng là badPiece)
    const ref = [...CORNER_SLOTS[idx]].map(faceIndex);
    const k = cols.indexOf(ref[0]); // mặt U/D của mảnh đang ở vị trí thứ k của slot
    const rotated = [cols[k], cols[(k + 1) % 3], cols[(k + 2) % 3]];
    if (rotated.join() !== ref.join()) return { ok: false, error: { code: 'badPiece', slot } };
    corners.pieces.push(idx);
    corners.orientation.push((3 - k) % 3);
  }

  if (edges.orientation.reduce((a, b) => a + b, 0) % 2) return { ok: false, error: { code: 'edgeFlip' } };
  if (corners.orientation.reduce((a, b) => a + b, 0) % 3) return { ok: false, error: { code: 'cornerTwist' } };
  if (parity(edges.pieces) !== parity(corners.pieces)) return { ok: false, error: { code: 'parity' } };
  return { ok: true, state: { edges, corners }, cube };
}

function parity(perm: number[]): number {
  let p = 0;
  const seen = new Array(perm.length).fill(false);
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue;
    let len = 0;
    for (let j = i; !seen[j]; j = perm[j]) {
      seen[j] = true;
      len++;
    }
    p ^= (len - 1) & 1;
  }
  return p;
}

/** Giải bằng bộ giải two-phase của cubing.js (chạy trong Web Worker của thư viện). Trả về chuỗi ký hiệu. */
export async function solvePieces(state: PieceState): Promise<string> {
  const [{ cube3x3x3 }, { KPattern }, { experimentalSolve3x3x3IgnoringCenters }] = await Promise.all([
    import('cubing/puzzles'),
    import('cubing/kpuzzle'),
    import('cubing/search'),
  ]);
  const kpuzzle = await cube3x3x3.kpuzzle();
  const pattern = new KPattern(kpuzzle, {
    EDGES: state.edges,
    CORNERS: state.corners,
    CENTERS: { pieces: [0, 1, 2, 3, 4, 5], orientation: [0, 0, 0, 0, 0, 0], orientationMod: [1, 1, 1, 1, 1, 1] },
  });
  const alg = await experimentalSolve3x3x3IgnoringCenters(pattern);
  return alg.toString();
}

import { describe, expect, it } from 'vitest';
import {
  CubeModel,
  decodeState,
  encodeState,
  formatMove,
  formatMoves,
  invertMoves,
  parseMoves,
  randomMoves,
  NotationError,
} from '../../src/cube';

/** Bộ sinh số ngẫu nhiên cố định để test lặp lại được. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

const faceString = (c: CubeModel) => Array.from(c.facelets(), (x) => 'URFDLB'[x]).join('');

describe('CubeModel (T11)', () => {
  it.each([2, 3, 4, 5, 6, 7])('%dx%d mới tạo đã giải, đủ 6·n² sticker', (n) => {
    const c = new CubeModel(n);
    expect(c.stickers).toHaveLength(6 * n * n);
    expect(c.isSolved()).toBe(true);
  });

  it('từ chối kích thước ngoài 2–7', () => {
    expect(() => new CubeModel(1)).toThrow(RangeError);
    expect(() => new CubeModel(8)).toThrow(RangeError);
  });

  it.each([2, 3, 4, 5, 6, 7])('%dx%d: chuỗi ngẫu nhiên rồi chuỗi đảo → về trạng thái giải (AC-19)', (n) => {
    const rand = seeded(n * 97);
    for (let round = 0; round < 20; round++) {
      const moves = randomMoves(n, 40, rand);
      const c = new CubeModel(n).apply(moves);
      expect(c.isSolved()).toBe(false);
      c.apply(invertMoves(moves));
      expect(c.isSolved()).toBe(true);
    }
  });

  it('R kéo màu F lên U ở cột phải (chiều xoay đúng)', () => {
    const c = new CubeModel(3).apply(parseMoves('R', 3));
    // Mặt U, cột phải (chỉ số 2, 5, 8) phải là màu F
    expect(faceString(c).slice(0, 9)).toBe('UUFUUFUUF');
  });

  it.each([
    ['U', 'F', 'L'],
    ['F', 'U', 'R'],
    ['L', 'U', 'F'],
    ['D', 'F', 'R'],
    ['B', 'U', 'L'],
  ])('%s: sticker ở giữa cạnh mặt %s chuyển sang mặt %s', (move, from, to) => {
    const c = new CubeModel(3);
    const frames = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] } as const;
    const moveNormal = frames[move as keyof typeof frames];
    const fromN = frames[from as keyof typeof frames];
    // sticker trên mặt `from`, nằm ở lớp của `move`
    const s = c.stickers.find(
      (st) =>
        st.normal.every((v, i) => v === fromN[i]) &&
        st.pos.every((v, i) => (moveNormal[i] !== 0 ? v === moveNormal[i] * 2 : fromN[i] !== 0 || v === 0)),
    )!;
    c.apply(parseMoves(move, 3));
    expect(s.normal).toEqual(frames[to as keyof typeof frames]);
  });

  it.each([
    ["R U R' U'", 6],
    ['R', 4],
    ["R U2 D' B D'", 1260],
    ['M', 4],
    ['x', 4],
  ])('(%s) lặp %i lần → về giải', (alg, times) => {
    const c = new CubeModel(3);
    const moves = parseMoves(alg, 3);
    for (let i = 0; i < times; i++) c.apply(moves);
    expect(c.isSolved()).toBe(true);
  });

  it('đã giải ở mọi hướng cầm: xoay cả khối x y z vẫn là giải', () => {
    const c = new CubeModel(4).apply(parseMoves("x y2 z' x'", 4));
    expect(c.isSolved()).toBe(true);
    expect(faceString(c)).not.toBe(faceString(new CubeModel(4)));
  });

  it('superflip 3x3: mọi cạnh lật, góc và tâm đúng chỗ', () => {
    const c = new CubeModel(3).apply(parseMoves("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2", 3));
    const f = faceString(c);
    for (let face = 0; face < 6; face++) {
      const block = f.slice(face * 9, face * 9 + 9);
      const me = 'URFDLB'[face];
      expect([block[0], block[2], block[4], block[6], block[8]].every((x) => x === me)).toBe(true);
      expect([block[1], block[3], block[5], block[7]].every((x) => x !== me)).toBe(true);
    }
  });
});

describe('Ký hiệu (T11)', () => {
  it('đọc hậu tố và nhóm ngoặc có lặp', () => {
    expect(parseMoves("R U2 F' (R U R' U')2", 3)).toHaveLength(3 + 8);
    expect(parseMoves('R4', 3)).toHaveLength(0);
    expect(formatMoves(parseMoves("R2' U'2 F’", 3), 3)).toBe("R2 U2 F'");
  });

  it('lớp rộng và lớp đơn trên cube lớn', () => {
    expect(parseMoves('Rw', 5)[0].layers).toEqual([4, 2]);
    expect(parseMoves('r', 5)[0].layers).toEqual([4, 2]);
    expect(parseMoves('3Rw', 5)[0].layers).toEqual([4, 2, 0]);
    expect(parseMoves('2R', 5)[0].layers).toEqual([2]);
    expect(parseMoves('M', 5)[0].layers).toEqual([-2, 0, 2]);
  });

  it('báo lỗi ký hiệu sai, chỉ ra token', () => {
    expect(() => parseMoves('R Q', 3)).toThrow(NotationError);
    expect(() => parseMoves('M', 2)).toThrow(/không có lớp giữa/);
    expect(() => parseMoves('4R', 3)).toThrow(NotationError);
    expect(() => parseMoves('(R U', 3)).toThrow(/Thiếu/);
  });

  it.each([3, 4, 5, 7])('%dx%d: ghi ra rồi đọc lại cho cùng trạng thái', (n) => {
    const moves = randomMoves(n, 30, seeded(n));
    const text = formatMoves(moves, n);
    const a = new CubeModel(n).apply(moves);
    const b = new CubeModel(n).apply(parseMoves(text, n));
    expect(faceString(b)).toBe(faceString(a));
  });

  it('formatMove đặt tên đúng', () => {
    const f = (s: string, n = 3) => formatMove(parseMoves(s, n)[0], n);
    expect(['R', "L'", 'U2', 'x', "y'", 'M', "S'", 'E2'].map((s) => f(s))).toEqual([
      'R',
      "L'",
      'U2',
      'x',
      "y'",
      'M',
      "S'",
      'E2',
    ]);
    expect(f('r', 4)).toBe('Rw');
    expect(f("3Lw'", 6)).toBe("3Lw'");
    expect(f('2U', 5)).toBe('2U');
  });
});

describe('Chuỗi trạng thái cho URL (T11)', () => {
  it.each([2, 3, 4, 5, 6, 7])('%dx%d: mã hóa rồi giải mã giữ nguyên trạng thái', (n) => {
    const c = new CubeModel(n).apply(randomMoves(n, 30, seeded(n + 50)));
    const text = encodeState(c);
    expect(text).toMatch(/^[2-7]-[0-9a-z]+$/);
    expect(text.length).toBe(2 + 3 * n * n);
    expect(faceString(decodeState(text))).toBe(faceString(c));
  });

  it('báo lỗi chuỗi hỏng', () => {
    expect(() => decodeState('3-abc')).toThrow();
    expect(() => decodeState('9-' + '0'.repeat(27))).toThrow();
    // đủ độ dài nhưng toàn màu U → sai số lượng màu
    expect(() => decodeState('3-' + '0'.repeat(27))).toThrow(/Mỗi màu/);
  });
});

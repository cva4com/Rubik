import { describe, expect, it } from 'vitest';
import { CubeModel, formatMoves, parseMoves, randomMoves } from '../../src/cube';
import { solvePieces, validateFacelets } from '../../src/solver/pieces';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe('Solver 3x3 (T16, AC-26)', () => {
  it('chuyển đổi khớp với cubing.js trên 200 trạng thái ngẫu nhiên', async () => {
    const { cube3x3x3 } = await import('cubing/puzzles');
    const kp = await cube3x3x3.kpuzzle();
    const rand = seeded(7);
    for (let i = 0; i < 200; i++) {
      const alg = formatMoves(randomMoves(3, 25, rand), 3);
      const res = validateFacelets([...new CubeModel(3).apply(parseMoves(alg, 3)).facelets()]);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      const ref = kp.defaultPattern().applyAlg(alg).patternData;
      expect(res.state.edges, alg).toEqual(
        ref.EDGES ? { pieces: ref.EDGES.pieces, orientation: ref.EDGES.orientation } : null,
      );
      expect(res.state.corners, alg).toEqual({ pieces: ref.CORNERS.pieces, orientation: ref.CORNERS.orientation });
    }
  });

  it('giải đúng 100 trạng thái ngẫu nhiên', async () => {
    const rand = seeded(42);
    for (let i = 0; i < 100; i++) {
      const cube = new CubeModel(3).apply(randomMoves(3, 30, rand));
      const res = validateFacelets([...cube.facelets()]);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      const solution = await solvePieces(res.state);
      expect(cube.apply(parseMoves(solution, 3)).isSolved(), solution).toBe(true);
      expect(parseMoves(solution, 3).length).toBeLessThanOrEqual(26);
    }
  }, 120000);

  const solved = () => [...new CubeModel(3).facelets()];

  it('lật một cạnh → báo edgeFlip', () => {
    const f = solved();
    // cạnh UF: ô U(7) và ô F(1) đổi màu cho nhau
    [f[7], f[2 * 9 + 1]] = [f[2 * 9 + 1], f[7]];
    expect(validateFacelets(f)).toMatchObject({ ok: false, error: { code: 'edgeFlip' } });
  });

  it('xoay một góc → báo cornerTwist', () => {
    const f = solved();
    // góc UFR: U(8), F(2), R(0) xoay vòng
    const [u, fr, r] = [f[8], f[2 * 9 + 2], f[9 + 0]];
    [f[8], f[2 * 9 + 2], f[9 + 0]] = [r, u, fr];
    expect(validateFacelets(f)).toMatchObject({ ok: false, error: { code: 'cornerTwist' } });
  });

  it('đổi chỗ hai cạnh → báo parity', () => {
    const c = new CubeModel(3);
    const f = [...c.facelets()];
    // đổi UF và UB (cả hai sticker)
    [f[7], f[1]] = [f[1], f[7]];
    [f[2 * 9 + 1], f[5 * 9 + 1]] = [f[5 * 9 + 1], f[2 * 9 + 1]];
    expect(validateFacelets(f)).toMatchObject({ ok: false, error: { code: 'parity' } });
  });

  it('thiếu ô, sai số màu, sai tâm', () => {
    const f = solved();
    f[0] = -1;
    expect(validateFacelets(f)).toMatchObject({ ok: false, error: { code: 'incomplete', count: 1 } });
    f[0] = 1;
    expect(validateFacelets(f)).toMatchObject({ ok: false, error: { code: 'colorCount' } });
    const g = solved();
    [g[4], g[9 + 4]] = [g[9 + 4], g[4]];
    expect(validateFacelets(g)).toMatchObject({ ok: false, error: { code: 'centers' } });
  });
});

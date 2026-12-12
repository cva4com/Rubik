/**
 * Kiểm chứng mọi thuật toán (T19, AC-17): dữ liệu thư viện (src/data/algorithms/*.json)
 * và mọi <AlgPlayer alg="…"> trong nội dung hướng dẫn (src/content/guides/**.mdx).
 * Thuật toán sai một ký tự → test fail, thông báo chỉ ra file và case.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CubeModel, invertMoves, parseMoves } from '../../src/cube';
import {
  caseKey,
  caseState,
  crossSolved,
  f2lOtherSlotsIntact,
  f2lPairKey,
  f2lSolved,
  firstLayerSolved,
  flippedTopEdges,
  isOnlyAuf,
  matchesCycles,
  normalize,
  orientationString,
  topOriented,
} from '../../src/cube/verify';

interface AlgSet {
  puzzle: string;
  set: string;
  verify: 'oll' | 'pll' | 'f2l' | 'cll';
  cases: { id: string; name: string; group: string; algs: { alg: string }[] }[];
}

const ROOT = join(__dirname, '../..');
const dataDir = join(ROOT, 'src/data/algorithms');
const sets = readdirSync(dataDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({
    file: `src/data/algorithms/${f}`,
    data: JSON.parse(readFileSync(join(dataDir, f), 'utf8')) as AlgSet,
  }));

const sizeOf = (puzzle: string) => Number(/^(\d)x\d$/.exec(puzzle)?.[1] ?? 0);

/** Kiểu chu trình mong đợi của từng PLL (góc, cạnh). */
const PLL_CYCLES: Record<string, { corners: number[]; edges: number[] }> = {
  Aa: { corners: [3], edges: [] },
  Ab: { corners: [3], edges: [] },
  E: { corners: [2, 2], edges: [] },
  H: { corners: [], edges: [2, 2] },
  Z: { corners: [], edges: [2, 2] },
  Ua: { corners: [], edges: [3] },
  Ub: { corners: [], edges: [3] },
  ...Object.fromEntries(
    ['T', 'F', 'Ja', 'Jb', 'Ra', 'Rb', 'V', 'Y', 'Na', 'Nb'].map((k) => [k, { corners: [2], edges: [2] }]),
  ),
  ...Object.fromEntries(['Ga', 'Gb', 'Gc', 'Gd'].map((k) => [k, { corners: [3], edges: [3] }])),
};

/** Số cạnh tầng trên bị lật theo nhóm OLL. */
const OLL_FLIPPED: Record<string, number> = { Dot: 4, 'Cross (OCLL)': 0 };

const EXPECTED_COUNT: Record<string, number> = { OLL: 57, PLL: 21, F2L: 41, CLL: 42 };

describe.each(sets)('$file', ({ file, data }) => {
  const n = sizeOf(data.puzzle);
  const all = data.cases.flatMap((c) =>
    c.algs.map((a) => ({ c, alg: a.alg, where: `${file} › ${c.name} › "${a.alg}"` })),
  );

  it('đủ số case và id không trùng', () => {
    if (EXPECTED_COUNT[data.set]) expect(data.cases).toHaveLength(EXPECTED_COUNT[data.set]);
    expect(new Set(data.cases.map((c) => c.id)).size).toBe(data.cases.length);
  });

  it.each(all)('$where: đọc được ký hiệu, không chỉ là xoay mặt U', ({ alg, where }) => {
    expect(() => parseMoves(alg, n), where).not.toThrow();
    expect(isOnlyAuf(alg, n), where).toBe(false);
  });

  if (data.verify === 'oll' || data.verify === 'pll') {
    it.each(all)('$where: giữ nguyên hai tầng dưới', ({ alg, where }) => {
      expect(f2lSolved(caseState(alg, n)), where).toBe(true);
    });
  }

  if (data.verify === 'oll') {
    it.each(all)('$where: số cạnh lật đúng với nhóm', ({ alg, c, where }) => {
      const expected = OLL_FLIPPED[c.group] ?? 2;
      expect(flippedTopEdges(caseState(alg, n)), where).toBe(expected);
    });
    it.each(data.cases.filter((c) => c.group === 'Corners oriented'))('$name: 4 góc đã định hướng', (c) => {
      const s = caseState(c.algs[0].alg, n);
      const f = orientationString(s);
      // 4 góc mặt U ở vị trí 0, 2, 6, 8
      expect([0, 2, 6, 8].every((i) => f[i] === '1')).toBe(true);
    });
  }

  if (data.verify === 'pll') {
    it.each(all)('$where: mặt U vẫn một màu (chỉ hoán vị)', ({ alg, where }) => {
      expect(topOriented(caseState(alg, n)), where).toBe(true);
    });
    it.each(all)('$where: đúng kiểu hoán vị của case', ({ alg, c, where }) => {
      const short = c.name.replace(/ perm$/, '');
      expect(PLL_CYCLES[short], `${where}: thiếu bảng chu trình`).toBeDefined();
      expect(matchesCycles(alg, PLL_CYCLES[short]), where).toBe(true);
    });
  }

  if (data.verify === 'f2l') {
    it.each(all)('$where: chỉ đụng khe FR và tầng trên', ({ alg, where }) => {
      expect(f2lOtherSlotsIntact(alg), where).toBe(true);
    });
    it.each(all)('$where: áp lên case thì F2L xong', ({ alg, where }) => {
      const c = caseState(alg, 3).apply(parseMoves(alg, 3));
      expect(f2lSolved(normalize(c)), where).toBe(true);
    });
  }

  if (data.verify === 'cll') {
    it.each(all)('$where: giữ nguyên tầng dưới', ({ alg, where }) => {
      expect(firstLayerSolved(caseState(alg, n)), where).toBe(true);
    });
  }

  const keyOf = (alg: string) =>
    data.verify === 'oll'
      ? caseKey(alg, n, orientationString)
      : data.verify === 'f2l'
        ? f2lPairKey(alg)
        : caseKey(alg, n);

  it('các thuật toán của cùng một case cho cùng một case', () => {
    for (const c of data.cases) {
      const keys = new Set(c.algs.map((a) => keyOf(a.alg)));
      expect(keys.size, `${file} › ${c.name}`).toBe(1);
    }
  });

  it('các case khác nhau đôi một', () => {
    const seen = new Map<string, string>();
    for (const c of data.cases) {
      const k = keyOf(c.algs[0].alg);
      expect(seen.get(k), `${file} › ${c.name} trùng với ${seen.get(k)}`).toBeUndefined();
      seen.set(k, c.name);
    }
  });
});

// ---------------- Thuật toán trong nội dung hướng dẫn ----------------

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
  });
}

/** Đọc thuộc tính của mọi thẻ <AlgPlayer …/> trong MDX. */
export function extractPlayers(text: string) {
  const out: Record<string, string>[] = [];
  for (const m of text.matchAll(/<AlgPlayer\b([^>]*?)\/?>/gs)) {
    const attrs: Record<string, string> = {};
    for (const a of m[1].matchAll(/(\w+)=(?:"([^"]*)"|\{(\d+)\})/g)) attrs[a[1]] = a[2] ?? a[3];
    out.push(attrs);
  }
  return out;
}

const CHECKS: Record<string, (c: CubeModel) => boolean> = {
  solved: (c) => c.isSolved(),
  cross: crossSolved,
  'first-layer': firstLayerSolved,
  f2l: f2lSolved,
  'top-oriented': (c) => f2lSolved(c) && topOriented(c),
};

const guideFiles = walk(join(ROOT, 'src/content/guides'));
type Player = Record<string, string | undefined> & { file: string };
const players: Player[] = guideFiles.flatMap((file) =>
  extractPlayers(readFileSync(file, 'utf8')).map((p) => ({ ...p, file: relative(ROOT, file) })),
);

describe('Thuật toán trong hướng dẫn (MDX)', () => {
  it('đọc được thẻ AlgPlayer', () => {
    expect(extractPlayers('<AlgPlayer alg="R U" size={2} expect="f2l" />')).toEqual([
      { alg: 'R U', size: '2', expect: 'f2l' },
    ]);
  });

  const cubePlayers: Player[] = players.filter((p) => !p.puzzle || /^\dx\d$/.test(p.puzzle));
  it.each(cubePlayers.map((p): Player & { where: string } => ({ ...p, where: `${p.file} › "${p.alg}"` })))(
    '$where',
    (p) => {
      const n = Number(p.size ?? (p.puzzle ? p.puzzle[0] : 3));
      expect(p.alg, `${p.where}: thiếu alg`).toBeTruthy();
      const moves = parseMoves(p.alg ?? '', n);
      const expectKind = p.expect ?? 'any';
      if (expectKind === 'any') return;
      expect(CHECKS[expectKind], `${p.where}: expect="${expectKind}" không hợp lệ`).toBeDefined();
      // Có setup: setup rồi alg phải đạt mục tiêu. Không có: alg áp lên cube giải không phá phần cần giữ.
      const start = new CubeModel(n);
      if (p.setup) start.apply(parseMoves(p.setup, n));
      const end = normalize(start.apply(moves));
      expect(CHECKS[expectKind](end), p.where).toBe(true);
      void invertMoves;
    },
  );
});

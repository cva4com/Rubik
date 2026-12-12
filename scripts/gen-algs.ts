/**
 * Sinh thuật toán bằng tìm kiếm (T17 / T19): CLL 2x2 và F2L 3x3.
 * Chạy: npx tsx scripts/gen-algs.ts  → ghi src/data/algorithms/2x2-cll.json và 3x3-f2l.json
 * Kết quả được kiểm chứng lại độc lập bởi tests/unit/algorithms.test.ts.
 */
import { writeFileSync } from 'node:fs';
import { CubeModel, type Move } from '../src/cube/model';
import { formatMoves, invertMoves, parseMoves } from '../src/cube/notation';
import { caseKey, orientationString, f2lPairKey, caseState } from '../src/cube/verify';

type Perm = Uint16Array;

function permOf(n: number, move: Move): Perm {
  const m = new CubeModel(n);
  m.stickers.forEach((s, i) => (s.color = i));
  // facelets() đọc màu = nhãn duy nhất → vị trí i giờ chứa nhãn nào
  m.apply(move);
  const f = new Uint16Array(6 * n * n);
  const idx = new CubeModel(n);
  idx.stickers.forEach((s, i) => (s.color = i));
  // Bảng: nhãn sticker → chỉ số facelet ban đầu
  const labelToFacelet = new Uint16Array(6 * n * n);
  const base = facelets(idx);
  base.forEach((label, pos) => (labelToFacelet[label] = pos));
  facelets(m).forEach((label, pos) => (f[pos] = labelToFacelet[label]));
  return f;
}

/** Như CubeModel.facelets nhưng không ép kiểu Uint8 (nhãn có thể > 255). */
function facelets(m: CubeModel): Uint16Array {
  const out = new Uint16Array(m.stickers.length);
  const tmp = m.facelets.call({
    ...m,
    stickers: m.stickers.map((s, i) => ({ ...s, color: i % 256 })),
  } as unknown as CubeModel);
  void tmp;
  // tính lại thủ công để giữ nhãn đầy đủ
  const n = m.n;
  const FR = [
    { n: [0, 1, 0], r: [1, 0, 0], d: [0, 0, 1] },
    { n: [1, 0, 0], r: [0, 0, -1], d: [0, -1, 0] },
    { n: [0, 0, 1], r: [1, 0, 0], d: [0, -1, 0] },
    { n: [0, -1, 0], r: [1, 0, 0], d: [0, 0, -1] },
    { n: [-1, 0, 0], r: [0, 0, 1], d: [0, -1, 0] },
    { n: [0, 0, -1], r: [-1, 0, 0], d: [0, -1, 0] },
  ];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const s of m.stickers) {
    const fi = FR.findIndex((f) => f.n.every((v, k) => v === s.normal[k]));
    const col = (dot(s.pos, FR[fi].r) + n - 1) / 2;
    const row = (dot(s.pos, FR[fi].d) + n - 1) / 2;
    out[fi * n * n + row * n + col] = s.color;
  }
  return out;
}

const apply = (state: Uint16Array, p: Perm) => {
  const out = new Uint16Array(state.length);
  for (let i = 0; i < state.length; i++) out[i] = state[p[i]];
  return out;
};

interface Gen {
  name: string;
  move: Move;
  face: string;
}

function gens(n: number, names: string[]): (Gen & { perm: Perm })[] {
  return names.map((name) => {
    const move = parseMoves(name, n)[0];
    return { name, move, face: name[0], perm: permOf(n, move) };
  });
}

// ---------------- CLL 2x2: gặp nhau ở giữa ----------------
function genCll() {
  const n = 2;
  const G = gens(n, ['R', "R'", 'R2', 'U', "U'", 'U2', 'F', "F'", 'F2']);
  const size = 24;
  const solved = Uint16Array.from({ length: size }, (_, i) => i);
  const k = (s: Uint16Array) => s.join(',');
  // Bảng từ các trạng thái "đã giải sau AUF" đi tối đa 6 nước
  const fwd = new Map<string, string[]>();
  let frontier: { s: Uint16Array; path: string[]; last: string }[] = [];
  for (const auf of ['', 'U', 'U2', "U'"]) {
    const s = auf ? apply(solved, G.find((g) => g.name === auf)!.perm) : solved;
    fwd.set(k(s), []);
    frontier.push({ s, path: [], last: '' });
  }
  for (let d = 0; d < 6; d++) {
    const next: typeof frontier = [];
    for (const f of frontier)
      for (const g of G) {
        if (g.face === f.last) continue;
        const s = apply(f.s, g.perm);
        const kk = k(s);
        if (fwd.has(kk)) continue;
        const path = [...f.path, g.name];
        fwd.set(kk, path);
        next.push({ s, path, last: g.face });
      }
    frontier = next;
  }
  // Liệt kê mọi trạng thái tầng trên (tầng dưới giải) bằng cách duyệt chuỗi trong <R U F> và lọc
  const cases = new Map<string, { state: Uint16Array; alg: string }>();
  const lowerIdx: number[] = [];
  {
    const m = new CubeModel(2);
    const f = m.facelets();
    void f;
    // facelet của tầng dưới: D (3) toàn bộ + hàng dưới (row 1) của R F L B
    for (let i = 0; i < 4; i++) lowerIdx.push(3 * 4 + i);
    for (const fi of [1, 2, 4, 5]) lowerIdx.push(fi * 4 + 2, fi * 4 + 3);
  }
  const lowerOk = (s: Uint16Array) => lowerIdx.every((i) => s[i] === i);
  // Tìm lời giải cho trạng thái s: DFS tối đa 6 nước, gặp bảng fwd
  function solve(s: Uint16Array): string[] | null {
    let best: string[] | null = null;
    const dfs = (cur: Uint16Array, path: string[], last: string, depth: number) => {
      const hit = fwd.get(k(cur));
      if (hit) {
        // cur = (bảng) → giải bằng đảo của đường trong bảng
        const total = [...path, ...invertMoves(hit.map((x) => parseMoves(x, n)[0])).map((m) => formatMoves([m], n))];
        if (!best || total.length < best.length) best = total;
      }
      if (depth === 0) return;
      for (const g of G) {
        if (g.face === last) continue;
        dfs(apply(cur, g.perm), [...path, g.name], g.face, depth - 1);
      }
    };
    for (let d = 0; d <= 6 && !best; d++) dfs(s, [], '', d);
    return best;
  }
  // Sinh mọi trạng thái case: hoán vị 4 góc tầng trên × hướng, bằng BFS trong không gian <R U F> với tầng dưới giải
  // (dùng chính bảng fwd: lấy các trạng thái có tầng dưới giải)
  const seenStates = new Map<string, Uint16Array>();
  const queue: Uint16Array[] = [solved];
  seenStates.set(k(solved), solved);
  // Tầng trên có 4!·3^3 = 648 trạng thái; tạo bằng các thuật toán LL cơ bản
  const llGens = [
    "R U R' U R U2 R'",
    "R U2 R' U' R U' R'",
    "F R U R' U' F'",
    "R U R' U' R' F R2 U' R' U' R U R' F'",
    'U',
  ].map((a) => parseMoves(a, n).reduce((st, mv) => apply(st, permOf(n, mv)), Uint16Array.from(solved)));
  // llGens[i] là hoán vị (biểu diễn bằng trạng thái từ solved) → dùng làm phép biến đổi
  const asPerm = llGens.map((s) => s as Perm);
  while (queue.length) {
    const s = queue.shift()!;
    for (const p of asPerm) {
      const t = apply(s, p);
      const kk = k(t);
      if (!seenStates.has(kk) && lowerOk(t)) {
        seenStates.set(kk, t);
        queue.push(t);
      }
    }
  }
  console.log('Trạng thái tầng trên 2x2:', seenStates.size);
  for (const s of seenStates.values()) {
    const sol = solve(s);
    if (!sol) throw new Error('Không tìm được lời giải');
    const alg = sol.join(' ');
    if (!alg) continue;
    const key = caseKey(alg, 2);
    const prev = cases.get(key);
    if (!prev || alg.split(' ').length < prev.alg.split(' ').length) cases.set(key, { state: s, alg });
  }
  // bỏ case "chỉ cần AUF"
  const list = [...cases.values()].filter((c) => !caseState(c.alg, 2).isSolved() && !['U', "U'", 'U2'].includes(c.alg));
  console.log('Số case CLL:', list.length);
  return list.map((c) => c.alg);
}

// ---------------- F2L: DFS trong <R U> rồi <R U F> ----------------
function genF2l() {
  const n = 3;
  const solved = Uint16Array.from({ length: 54 }, (_, i) => i);
  // facelet thuộc dấu thập + 3 khe FL, BL, BR (tức mọi khối có y < 1 trừ khe FR)
  const keep: number[] = [];
  {
    const m = new CubeModel(3);
    m.stickers.forEach((s, i) => (s.color = i));
    const f = facelets(m);
    m.stickers.forEach((s) => {
      const inFR = s.pos[0] === 2 && s.pos[2] === 2;
      if (s.pos[1] < 2 && !inFR && !(s.pos.filter((v) => v !== 0).length === 1)) keep.push([...f].indexOf(s.color));
    });
  }
  const intact = (s: Uint16Array) => keep.every((i) => s[i] === i);
  const found = new Map<string, string>();
  const run = (names: string[], maxDepth: number) => {
    const G = gens(n, names);
    for (let depth = 1; depth <= maxDepth; depth++) {
      const dfs = (cur: Uint16Array, path: string[], last: string, d: number) => {
        if (d === 0) {
          if (!intact(cur)) return;
          const alg = formatMoves(invertMoves(path.map((p) => parseMoves(p, n)[0])), n);
          const key = f2lPairKey(alg);
          if (!found.has(key)) found.set(key, alg);
          return;
        }
        for (const g of G) {
          if (g.face === last) continue;
          dfs(apply(cur, g.perm), [...path, g.name], g.face, d - 1);
        }
      };
      dfs(solved, [], '', depth);
      console.log(`  ${names.join(' ')} độ sâu ${depth}: ${found.size} case`);
    }
  };
  run(['R', "R'", 'R2', 'U', "U'", 'U2'], 11);
  run(['F', "F'", 'F2', 'U', "U'", 'U2'], 9);
  run(['R', "R'", 'U', "U'", 'U2', 'F', "F'"], 8);
  // Ứng viên viết tay cho các case cặp đã nằm trong khe (tìm kiếm ngắn không tới)
  for (const alg of ["R2 U2 F R2 F' U2 R' U R'", "R U' R' F' L' U2 L F", "F' U F U2 R U R' U R U' R'"]) {
    const key = f2lPairKey(alg);
    if (!found.has(key)) found.set(key, alg);
  }
  const solvedKey = f2lPairKey("U U'");
  found.delete(solvedKey);
  console.log('Số case F2L:', found.size);
  return [...found.values()];
}

// ---------------- Đặt tên, nhóm và ghi file ----------------
const OCLL: [string, string][] = [
  ['Sune', "R U R' U R U2 R'"],
  ['Anti-Sune', "R U2 R' U' R U' R'"],
  ['H', 'R2 U2 R U2 R2'],
  ['Pi', "R U2 R2 U' R2 U' R2 U2 R"],
  ['U', "F R U R' U' F'"],
  ['T', "R U R' U' R' F R F'"],
  ['L', "F R' F' R U R U' R'"],
];
const ollKey = (alg: string, n: number) => caseKey(alg, n, orientationString);
const ocllKeys = OCLL.map(([name, alg]) => [name, ollKey(alg, 2)] as const);

function cllGroups(algs: string[]) {
  const groups = new Map<string, string[]>();
  for (const alg of algs) {
    const k = ollKey(alg, 2);
    const name = ocllKeys.find(([, kk]) => kk === k)?.[0] ?? 'PBL';
    groups.set(name, [...(groups.get(name) ?? []), alg]);
  }
  const order = [...OCLL.map(([n]) => n), 'PBL'];
  const cases: { id: string; name: string; group: string; algs: { alg: string }[] }[] = [];
  for (const g of order) {
    const list = (groups.get(g) ?? []).sort((a, b) => a.split(' ').length - b.split(' ').length || a.localeCompare(b));
    list.forEach((alg, i) =>
      cases.push({ id: `${g.toLowerCase()}-${i + 1}`, name: `${g} ${i + 1}`, group: g, algs: [{ alg }] }),
    );
  }
  return cases;
}

function f2lGroups(algs: string[]) {
  const where = (alg: string) => {
    const c = caseState(alg, 3);
    let corner = '';
    let edge = '';
    const seen = new Map<string, number[]>();
    for (const s of c.stickers) {
      const k = s.pos.join(',');
      seen.set(k, [...(seen.get(k) ?? []), s.color]);
    }
    for (const [k, colors] of seen) {
      const set = colors.slice().sort().join('');
      const y = Number(k.split(',')[1]);
      if (set === '123') corner = y === 2 ? 'top' : 'slot';
      if (set === '12') edge = y === 2 ? 'top' : 'slot';
    }
    return `${corner}-${edge}`;
  };
  const NAMES: Record<string, string> = {
    'top-top': 'Pair in the top layer',
    'top-slot': 'Corner on top, edge in slot',
    'slot-top': 'Corner in slot, edge on top',
    'slot-slot': 'Pair in slot',
  };
  const order = Object.keys(NAMES);
  const sorted = [...algs].sort(
    (a, b) =>
      order.indexOf(where(a)) - order.indexOf(where(b)) ||
      a.split(' ').length - b.split(' ').length ||
      a.localeCompare(b),
  );
  return sorted.map((alg, i) => ({
    id: `f2l-${i + 1}`,
    name: `F2L ${i + 1}`,
    group: NAMES[where(alg)],
    algs: [{ alg }],
  }));
}

const cll = genCll();
writeFileSync(
  'src/data/algorithms/2x2-cll.json',
  JSON.stringify(
    {
      puzzle: '2x2',
      set: 'CLL',
      verify: 'cll',
      order: 4,
      source: 'scripts/gen-algs.ts (optimal <R,U,F> search)',
      cases: cllGroups(cll),
    },
    null,
    2,
  ) + '\n',
);
const f2l = genF2l();
writeFileSync(
  'src/data/algorithms/3x3-f2l.json',
  JSON.stringify(
    {
      puzzle: '3x3',
      set: 'F2L',
      verify: 'f2l',
      order: 1,
      source: 'scripts/gen-algs.ts (<R,U>, <F,U>, <R,U,F> search + 3 hand-picked)',
      cases: f2lGroups(f2l),
    },
    null,
    2,
  ) + '\n',
);

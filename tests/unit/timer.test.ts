import { describe, expect, it } from 'vitest';
import {
  averageOf,
  bestOf,
  effectiveTime,
  formatSolve,
  formatTime,
  meanOf,
  rollingAverages,
  trimCount,
  type Penalty,
  type Solve,
} from '../../src/timer/stats';
import { TimerController, inspectionPenalty } from '../../src/timer/controller';
import { addSession, emptyData, fromCsv, mergeData, parseData, toCsv } from '../../src/timer/store';

const solve = (sec: number, penalty: Penalty = 'none', i = 0): Solve => ({
  id: `s${i}`,
  ms: Math.round(sec * 1000),
  penalty,
  scramble: 'R U',
  at: i,
});
const list = (...v: (number | [number, Penalty])[]) =>
  v.map((x, i) => (Array.isArray(x) ? solve(x[0], x[1], i) : solve(x, 'none', i)));

describe('Thống kê WCA (T14, AC-24)', () => {
  it('trimCount: ao5 → 1, ao12 → 1, ao100 → 5', () => {
    expect([5, 12, 100].map(trimCount)).toEqual([1, 1, 5]);
  });

  it('ao5 bình thường: bỏ tốt nhất và tệ nhất', () => {
    expect(averageOf(list(10, 11, 12, 13, 14), 5)).toBeCloseTo(12000);
    expect(averageOf(list(9.99, 10, 12, 20, 14), 5)).toBeCloseTo((10000 + 12000 + 14000) / 3);
  });

  it('chưa đủ lượt → undefined', () => {
    expect(averageOf(list(10, 11, 12, 13), 5)).toBeUndefined();
  });

  it('+2 được cộng vào thời gian tính điểm', () => {
    const a = list(10, 10, [10, 'plus2'], 10, 10);
    expect(effectiveTime(a[2])).toBe(12000);
    // 12 là lượt tệ nhất nên bị bỏ → ao5 = 10
    expect(averageOf(a, 5)).toBeCloseTo(10000);
    expect(averageOf(list([10, 'plus2'], [10, 'plus2'], 10, 11, 12), 5)).toBeCloseTo((12000 + 11000 + 12000) / 3);
  });

  it('một DNF trong ao5 → bị bỏ như lượt tệ nhất, vẫn có ao5', () => {
    expect(averageOf(list(10, 11, [9, 'dnf'], 13, 12), 5)).toBeCloseTo(12000);
  });

  it('hai DNF trong ao5 → DNF (AC-24)', () => {
    expect(averageOf(list(10, [9, 'dnf'], [9, 'dnf'], 13, 12), 5)).toBeNull();
  });

  it('ao12: một DNF vẫn có kết quả, hai DNF → DNF', () => {
    const base = Array.from({ length: 12 }, (_, i) => solve(10 + i * 0.1, 'none', i));
    const one = base.map((s, i) => (i === 3 ? { ...s, penalty: 'dnf' as const } : s));
    const two = one.map((s, i) => (i === 7 ? { ...s, penalty: 'dnf' as const } : s));
    expect(averageOf(one, 12)).not.toBeNull();
    expect(averageOf(two, 12)).toBeNull();
  });

  it('ao100 bỏ 5 tốt nhất và 5 tệ nhất; 5 DNF vẫn tính được, 6 DNF → DNF', () => {
    const base = Array.from({ length: 100 }, (_, i) => solve(10 + (i % 10), 'none', i));
    const dnf = (n: number) => base.map((s, i) => (i < n ? { ...s, penalty: 'dnf' as const } : s));
    expect(averageOf(dnf(5), 100)).not.toBeNull();
    expect(averageOf(dnf(6), 100)).toBeNull();
    expect(averageOf(base, 100)).toBeCloseTo(14500, -1);
  });

  it('chỉ lấy n lượt gần nhất', () => {
    expect(averageOf(list(1, 1, 1, 10, 11, 12, 13, 14), 5)).toBeCloseTo(12000);
  });

  it('mean, best bỏ qua DNF; formatSolve', () => {
    const a = list(10, [9, 'dnf'], [11, 'plus2'], 12);
    expect(bestOf(a)).toBe(10000);
    expect(meanOf(a)).toBeCloseTo((10000 + 13000 + 12000) / 3);
    expect(bestOf(list([9, 'dnf']))).toBeUndefined();
    expect(a.map(formatSolve)).toEqual(['10.00', 'DNF', '13.00+', '12.00']);
  });

  it('rollingAverages khớp averageOf từng điểm', () => {
    const a = list(10, 12, 11, 15, 9, 14, [8, 'dnf'], 13);
    const roll = rollingAverages(a, 5);
    expect(roll.slice(0, 4)).toEqual([undefined, undefined, undefined, undefined]);
    for (let i = 4; i < a.length; i++) expect(roll[i]).toEqual(averageOf(a.slice(0, i + 1), 5));
  });

  it.each([
    [13920, '13.92'],
    [13929, '13.92'], // cắt, không làm tròn lên
    [62340, '1:02.34'],
    [725100, '12:05.10'],
    [5000, '5.00'],
    [null, 'DNF'],
    [undefined, '–'],
  ])('formatTime(%s) = %s', (ms, text) => {
    expect(formatTime(ms)).toBe(text);
  });
});

describe('Máy trạng thái Timer (T14)', () => {
  function make(inspection: boolean) {
    let t = 0;
    const c = new TimerController({ inspection, now: () => t });
    const results: { ms: number; penalty: Penalty }[] = [];
    c.onResult = (r) => results.push(r);
    return { c, results, at: (x: number) => (t = x) };
  }

  it('inspectionPenalty theo luật WCA', () => {
    expect([14999, 15000, 15001, 17000, 17001].map(inspectionPenalty)).toEqual([
      'none',
      'none',
      'plus2',
      'plus2',
      'dnf',
    ]);
  });

  it('không inspection: giữ đủ lâu → thả → chạy → bấm dừng', () => {
    const { c, results, at } = make(false);
    c.press();
    expect(c.state).toBe('holding');
    at(400);
    expect(c.ready).toBe(true);
    c.release();
    expect(c.state).toBe('running');
    at(10400);
    expect(c.elapsed).toBe(10000);
    c.press();
    expect(results).toEqual([{ ms: 10000, penalty: 'none' }]);
    expect(c.state).toBe('stopped');
    c.release();
    expect(c.state).toBe('idle');
  });

  it('thả quá sớm (< 0.3 giây) → không bắt đầu', () => {
    const { c, at } = make(false);
    c.press();
    at(100);
    c.release();
    expect(c.state).toBe('idle');
  });

  it.each([
    [10000, 'none'],
    [15500, 'plus2'],
    [17500, 'dnf'],
  ] as const)('có inspection: quan sát %d ms → %s', (insp, penalty) => {
    const { c, results, at } = make(true);
    c.press();
    at(400);
    c.release();
    expect(c.state).toBe('inspecting');
    at(400 + insp);
    expect(c.inspectElapsed).toBe(insp);
    c.press();
    expect(c.state).toBe('inspectHolding');
    at(400 + insp + 400);
    c.release();
    expect(c.state).toBe('running');
    at(400 + insp + 400 + 9000);
    c.press();
    expect(results).toEqual([{ ms: 9000, penalty }]);
  });

  it('Esc huỷ lượt đang quan sát', () => {
    const { c, at } = make(true);
    c.press();
    at(400);
    c.release();
    c.cancel();
    expect(c.state).toBe('idle');
  });
});

describe('Lưu trữ, xuất / nhập (T14)', () => {
  const sample = () => {
    const d = emptyData();
    const s = addSession(d, '333', 'Phiên "đầu", 1');
    s.solves.push(solve(12.34, 'none', 1), solve(11, 'plus2', 2), solve(9, 'dnf', 3));
    s.solves[0].scramble = "R U R' U'";
    return d;
  };

  it('JSON: xuất rồi nhập lại giữ nguyên', () => {
    const d = sample();
    expect(parseData(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });

  it('JSON sai cấu trúc → báo lỗi', () => {
    expect(() => parseData({ version: 2 })).toThrow();
    expect(() => parseData({ version: 1, sessions: [{ solves: [{ ms: -1, penalty: 'none' }] }] })).toThrow();
    expect(() => parseData({ version: 1, sessions: [{ solves: [{ ms: 1, penalty: 'x' }] }] })).toThrow();
  });

  it('CSV: tên phiên có dấu phẩy và ngoặc kép, scramble có dấu nháy', () => {
    const d = sample();
    const back = fromCsv(toCsv(d));
    expect(back.sessions[0].name).toBe('Phiên "đầu", 1');
    expect(back.sessions[0].solves.map((s) => [s.ms, s.penalty, s.scramble])).toEqual([
      [12340, 'none', "R U R' U'"],
      [11000, 'plus2', 'R U'],
      [9000, 'dnf', 'R U'],
    ]);
    expect(() => fromCsv('abc')).toThrow();
  });

  it('mergeData bỏ qua lượt trùng', () => {
    const a = sample();
    const b = JSON.parse(JSON.stringify(a)) as typeof a;
    b.sessions[0].solves.push(solve(7, 'none', 9));
    expect(mergeData(a, parseData(b))).toBe(1);
    expect(a.sessions[0].solves).toHaveLength(4);
  });
});

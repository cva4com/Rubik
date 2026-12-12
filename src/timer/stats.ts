/** Thống kê Speed Timer theo luật WCA (T14, AC-24). Thời gian tính bằng mili giây. */
export type Penalty = 'none' | 'plus2' | 'dnf';

export interface Solve {
  id: string;
  ms: number;
  penalty: Penalty;
  scramble: string;
  /** Mốc thời gian (ms epoch) lúc giải xong. */
  at: number;
}

/** Thời gian tính điểm: +2 cộng 2 giây; DNF → null. */
export function effectiveTime(s: Pick<Solve, 'ms' | 'penalty'>): number | null {
  if (s.penalty === 'dnf') return null;
  return s.penalty === 'plus2' ? s.ms + 2000 : s.ms;
}

/** Số lượt bỏ ở mỗi đầu: 5% làm tròn lên (ao5 → 1, ao12 → 1, ao100 → 5). */
export const trimCount = (n: number) => Math.ceil(n * 0.05);

/**
 * Trung bình n lượt gần nhất (ao5, ao12, ao100…): bỏ lượt tốt nhất và tệ nhất, DNF tính là tệ nhất.
 * Trả về undefined nếu chưa đủ n lượt; null (DNF) nếu số DNF vượt số lượt được bỏ.
 */
export function averageOf(solves: readonly Solve[], n: number): number | null | undefined {
  if (solves.length < n) return undefined;
  return averageOfWindow(solves.slice(-n));
}

function averageOfWindow(window: readonly Solve[]): number | null {
  const times = window.map(effectiveTime);
  const trim = trimCount(window.length);
  const dnfs = times.filter((t) => t === null).length;
  if (dnfs > trim) return null;
  const valid = times.filter((t): t is number => t !== null).sort((a, b) => a - b);
  // Bỏ `trim` lượt tốt nhất ở đầu; phía tệ nhất bỏ phần DNF trước rồi mới đến lượt chậm nhất.
  const kept = valid.slice(trim, valid.length - (trim - dnfs));
  return kept.reduce((a, b) => a + b, 0) / kept.length;
}

/** Trung bình cộng mọi lượt hợp lệ; undefined nếu chưa có lượt nào hợp lệ. */
export function meanOf(solves: readonly Solve[]): number | undefined {
  const times = solves.map(effectiveTime).filter((t): t is number => t !== null);
  return times.length ? times.reduce((a, b) => a + b, 0) / times.length : undefined;
}

export function bestOf(solves: readonly Solve[]): number | undefined {
  const times = solves.map(effectiveTime).filter((t): t is number => t !== null);
  return times.length ? Math.min(...times) : undefined;
}

/** Chuỗi ao{n} chạy dọc theo các lượt (dùng vẽ biểu đồ); null = DNF, undefined = chưa đủ lượt. */
export function rollingAverages(solves: readonly Solve[], n: number): (number | null | undefined)[] {
  return solves.map((_, i) => (i + 1 < n ? undefined : averageOfWindow(solves.slice(i + 1 - n, i + 1))));
}

/** 13.92, 1:02.34, 12:05.10; DNF → "DNF". */
export function formatTime(ms: number | null | undefined, digits = 2): string {
  if (ms === undefined) return '–';
  if (ms === null) return 'DNF';
  const factor = 10 ** (3 - digits);
  const total = Math.floor(ms / factor) * factor; // cắt, không làm tròn (WCA)
  const m = Math.floor(total / 60000);
  const s = (total % 60000) / 1000;
  const sec = s.toFixed(digits).padStart(digits ? digits + 3 : 2, '0');
  return m > 0 ? `${m}:${sec}` : String(Number(sec).toFixed(digits));
}

/** Chuỗi hiển thị một lượt giải: "14.07+" cho +2, "DNF" cho DNF (kèm thời gian gốc nếu cần). */
export function formatSolve(s: Pick<Solve, 'ms' | 'penalty'>): string {
  if (s.penalty === 'dnf') return 'DNF';
  const t = formatTime(effectiveTime(s));
  return s.penalty === 'plus2' ? `${t}+` : t;
}

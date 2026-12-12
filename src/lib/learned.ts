/** Đánh dấu "đã thuộc" / "đã học" lưu trên máy (T17, T20, AC-18). */
const KEY = 'rubik-a4:learned';

function read(): Record<string, true> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, true>;
  } catch {
    return {};
  }
}

export function isLearned(id: string): boolean {
  return Boolean(read()[id]);
}

export function setLearned(id: string, on: boolean) {
  const d = read();
  if (on) d[id] = true;
  else delete d[id];
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // localStorage bị chặn
  }
}

export function learnedCount(ids: readonly string[]): number {
  const d = read();
  return ids.filter((id) => d[id]).length;
}

/** Lưu trữ Speed Timer trên máy (T14): phiên, lượt giải, cài đặt; xuất / nhập JSON và CSV. */
import type { Penalty, Solve } from './stats';

export interface Session {
  id: string;
  name: string;
  event: string;
  solves: Solve[];
}

export interface TimerSettings {
  inspection: boolean;
  beep: boolean;
  hideTime: boolean;
}

export interface TimerData {
  version: 1;
  sessions: Session[];
  /** Phiên đang dùng cho mỗi loại puzzle. */
  active: Record<string, string>;
  settings: TimerSettings;
}

export const STORAGE_KEY = 'rubik-a4:timer';
export const DEFAULT_SETTINGS: TimerSettings = { inspection: true, beep: true, hideTime: false };

export const emptyData = (): TimerData => ({ version: 1, sessions: [], active: {}, settings: { ...DEFAULT_SETTINGS } });

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function load(storage: Pick<Storage, 'getItem'> = localStorage): TimerData {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return raw ? parseData(JSON.parse(raw)) : emptyData();
  } catch {
    return emptyData();
  }
}

export function save(data: TimerData, storage: Pick<Storage, 'setItem'> = localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage đầy hoặc bị chặn: bỏ qua, dữ liệu vẫn còn trong trang
  }
}

const isPenalty = (p: unknown): p is Penalty => p === 'none' || p === 'plus2' || p === 'dnf';

function parseSolve(x: unknown): Solve {
  const s = x as Partial<Solve>;
  if (!s || typeof s.ms !== 'number' || !(s.ms >= 0) || !isPenalty(s.penalty))
    throw new Error('Lượt giải không hợp lệ');
  return {
    id: typeof s.id === 'string' ? s.id : newId(),
    ms: Math.round(s.ms),
    penalty: s.penalty,
    scramble: typeof s.scramble === 'string' ? s.scramble : '',
    at: typeof s.at === 'number' ? s.at : Date.now(),
  };
}

/** Kiểm tra và chuẩn hóa dữ liệu đọc từ localStorage hoặc file JSON. Ném lỗi nếu sai cấu trúc. */
export function parseData(raw: unknown): TimerData {
  const d = raw as Partial<TimerData>;
  if (!d || d.version !== 1 || !Array.isArray(d.sessions)) throw new Error('Không phải dữ liệu Rubik A4 Timer');
  return {
    version: 1,
    sessions: d.sessions.map((s) => ({
      id: String(s.id ?? newId()),
      name: String(s.name ?? ''),
      event: String(s.event ?? '333'),
      solves: (s.solves ?? []).map(parseSolve),
    })),
    active: typeof d.active === 'object' && d.active ? { ...d.active } : {},
    settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
  };
}

/** Phiên đang dùng của một loại puzzle; tạo mới nếu chưa có. */
export function activeSession(data: TimerData, event: string, defaultName: string): Session {
  const found = data.sessions.find((s) => s.id === data.active[event] && s.event === event);
  if (found) return found;
  const any = data.sessions.find((s) => s.event === event);
  if (any) {
    data.active[event] = any.id;
    return any;
  }
  return addSession(data, event, `${defaultName} 1`);
}

export function addSession(data: TimerData, event: string, name: string): Session {
  const s: Session = { id: newId(), name, event, solves: [] };
  data.sessions.push(s);
  data.active[event] = s.id;
  return s;
}

/** Gộp dữ liệu nhập vào: lượt trùng id bị bỏ qua; phiên trùng id thì gộp lượt. */
export function mergeData(into: TimerData, incoming: TimerData): number {
  let added = 0;
  for (const inc of incoming.sessions) {
    let target = into.sessions.find((s) => s.id === inc.id);
    if (!target) {
      target = { ...inc, solves: [] };
      into.sessions.push(target);
    }
    const have = new Set(target.solves.map((s) => s.id));
    for (const s of inc.solves) {
      if (have.has(s.id)) continue;
      target.solves.push(s);
      added++;
    }
    target.solves.sort((a, b) => a.at - b.at);
  }
  return added;
}

const CSV_HEADER = 'session,event,time_ms,penalty,scramble,date';
const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(data: TimerData): string {
  const rows = [CSV_HEADER];
  for (const s of data.sessions)
    for (const v of s.solves)
      rows.push([s.name, s.event, v.ms, v.penalty, v.scramble, new Date(v.at).toISOString()].map(csvCell).join(','));
  return rows.join('\n') + '\n';
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

/** Đọc file CSV do `toCsv` xuất ra thành dữ liệu (mỗi tên phiên + loại puzzle là một phiên). */
export function fromCsv(text: string): TimerData {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines[0]?.trim() !== CSV_HEADER) throw new Error('Không phải file CSV của Rubik A4 Timer');
  const data = emptyData();
  for (const line of lines.slice(1)) {
    const [name, event, ms, penalty, scramble, date] = parseCsvLine(line);
    let session = data.sessions.find((s) => s.name === name && s.event === event);
    if (!session) session = addSession(data, event, name);
    session.solves.push(parseSolve({ ms: Number(ms), penalty, scramble, at: Date.parse(date) || Date.now() }));
  }
  return data;
}

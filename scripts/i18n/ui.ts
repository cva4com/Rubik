/**
 * Chuỗi giao diện: `src/i18n/ui/<locale>.json` (khóa → chuỗi)
 * và thông tin bản dịch: `src/i18n/ui/meta/<locale>.json` (khóa → mã băm chuỗi tiếng Anh lúc dịch).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Locale } from '../../src/i18n/locales';
import { hashText } from './core';

export type UiDict = Record<string, string>;

export interface UiKeyMeta {
  hash: string;
  machine: boolean;
  reviewed: boolean;
}

export interface UiMeta {
  source: 'en';
  model?: string;
  translatedAt?: string;
  keys: Record<string, UiKeyMeta>;
}

export const uiPath = (root: string, locale: Locale) => join(root, 'src', 'i18n', 'ui', `${locale}.json`);
export const uiMetaPath = (root: string, locale: Locale) => join(root, 'src', 'i18n', 'ui', 'meta', `${locale}.json`);

function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback;
}

function writeJson(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export const readUi = (root: string, locale: Locale) => readJson<UiDict>(uiPath(root, locale), {});
export const readUiMeta = (root: string, locale: Locale) =>
  readJson<UiMeta>(uiMetaPath(root, locale), { source: 'en', keys: {} });

export function writeUi(root: string, locale: Locale, dict: UiDict, source: UiDict) {
  // Giữ thứ tự khóa theo bản tiếng Anh để dễ so sánh.
  const ordered: UiDict = {};
  for (const key of Object.keys(source)) if (dict[key] !== undefined) ordered[key] = dict[key];
  writeJson(uiPath(root, locale), ordered);
}

export const writeUiMeta = (root: string, locale: Locale, meta: UiMeta) => writeJson(uiMetaPath(root, locale), meta);

export type UiKeyStatus = 'ok' | 'missing' | 'stale' | 'untracked';

/**
 * Trạng thái từng khóa:
 * - missing: chưa có bản dịch;
 * - stale: chuỗi tiếng Anh đã đổi sau lần dịch;
 * - untracked: có bản dịch nhưng không có thông tin trong meta (ví dụ dịch tay) — chạy `--mark-reviewed` để ghi nhận.
 */
export function uiStatus(source: UiDict, dict: UiDict, meta: UiMeta): Record<string, UiKeyStatus> {
  const out: Record<string, UiKeyStatus> = {};
  for (const [key, value] of Object.entries(source)) {
    const translated = dict[key];
    const keyMeta = meta.keys[key];
    if (translated === undefined) out[key] = 'missing';
    else if (!keyMeta) out[key] = 'untracked';
    else if (keyMeta.hash !== hashText(value)) out[key] = 'stale';
    else out[key] = 'ok';
  }
  return out;
}

/**
 * Thư viện dùng chung cho quy trình dịch (T3):
 * - tìm file nguồn tiếng Anh và đường dẫn bản dịch tương ứng,
 * - tính mã băm bản gốc để phát hiện bản dịch lỗi thời,
 * - đọc / ghi frontmatter, bảo vệ phần không được dịch trong Markdown / MDX.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import matter from 'gray-matter';
import { DEFAULT_LOCALE, LOCALE_CODES, type Locale } from '../../src/i18n/locales';
import { CONTENT_EXTENSIONS, TRANSLATABLE_COLLECTIONS, TRANSLATABLE_FIELDS } from '../../src/i18n/translatable';

export const TARGET_LOCALES: readonly Locale[] = LOCALE_CODES.filter((l) => l !== DEFAULT_LOCALE);

export interface I18nMeta {
  source: string;
  sourceHash: string;
  machine: boolean;
  reviewed: boolean;
  translatedAt?: string;
  model?: string;
}

/* ------------------------------------------------------------------ */
/* Mã băm                                                              */
/* ------------------------------------------------------------------ */

/** Chuẩn hóa xuống dòng để Windows (CRLF) và Linux (LF) cho cùng mã băm. */
export function normalizeText(text: string): string {
  return (
    text
      .replace(/^﻿/, '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+$/gm, '')
      .trimEnd() + '\n'
  );
}

export function hashText(text: string): string {
  return createHash('sha256').update(normalizeText(text)).digest('hex').slice(0, 16);
}

/* ------------------------------------------------------------------ */
/* File nội dung                                                       */
/* ------------------------------------------------------------------ */

export interface ContentSource {
  collection: string;
  /** Đường dẫn tương đối trong thư mục ngôn ngữ, dùng dấu `/`: `3x3/beginner.mdx`. */
  rel: string;
  /** Đường dẫn tuyệt đối tới file tiếng Anh. */
  path: string;
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

export function contentDir(root: string, collection: string, locale: Locale): string {
  return join(root, 'src', 'content', collection, locale);
}

/** Mọi file nội dung tiếng Anh cần dịch. */
export function listContentSources(root: string): ContentSource[] {
  const sources: ContentSource[] = [];
  for (const collection of TRANSLATABLE_COLLECTIONS) {
    const dir = contentDir(root, collection, DEFAULT_LOCALE);
    for (const path of walk(dir)) {
      if (!CONTENT_EXTENSIONS.some((ext) => path.endsWith(ext))) continue;
      sources.push({ collection, rel: relative(dir, path).split(sep).join('/'), path });
    }
  }
  return sources.sort((a, b) => a.path.localeCompare(b.path));
}

/** File bản dịch có trong thư mục ngôn ngữ nhưng không còn bản gốc tiếng Anh. */
export function listOrphans(root: string, locale: Locale): string[] {
  const orphans: string[] = [];
  for (const collection of TRANSLATABLE_COLLECTIONS) {
    const dir = contentDir(root, collection, locale);
    for (const path of walk(dir)) {
      if (!CONTENT_EXTENSIONS.some((ext) => path.endsWith(ext))) continue;
      const rel = relative(dir, path);
      if (!existsSync(join(contentDir(root, collection, DEFAULT_LOCALE), rel))) orphans.push(path);
    }
  }
  return orphans;
}

export function targetPath(root: string, source: ContentSource, locale: Locale): string {
  return join(contentDir(root, source.collection, locale), ...source.rel.split('/'));
}

/* ------------------------------------------------------------------ */
/* Frontmatter                                                         */
/* ------------------------------------------------------------------ */

export interface ParsedDoc {
  data: Record<string, unknown>;
  body: string;
}

export function parseDoc(text: string): ParsedDoc {
  const parsed = matter(normalizeText(text));
  return { data: parsed.data as Record<string, unknown>, body: parsed.content };
}

export function stringifyDoc(data: Record<string, unknown>, body: string): string {
  return matter.stringify(body.startsWith('\n') ? body : `\n${body}`, data);
}

/** Các trường frontmatter cần dịch có giá trị là chuỗi. */
export function pickTranslatableFields(data: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of TRANSLATABLE_FIELDS) {
    const value = data[field];
    if (typeof value === 'string' && value.trim()) out[field] = value;
  }
  return out;
}

export function readMeta(path: string): I18nMeta | undefined {
  if (!existsSync(path)) return undefined;
  const meta = parseDoc(readFileSync(path, 'utf8')).data.i18n;
  return meta && typeof meta === 'object' ? (meta as I18nMeta) : undefined;
}

/* ------------------------------------------------------------------ */
/* Bảo vệ phần không được dịch                                         */
/* ------------------------------------------------------------------ */

export interface Protected {
  text: string;
  tokens: string[];
}

const TOKEN = (i: number) => `⟦${i}⟧`;

/**
 * Thay các phần không được dịch bằng ký hiệu ⟦n⟧ trước khi gửi đi dịch:
 * khối code, code trong dòng (ký hiệu thuật toán như `R U R' U'`), dòng import / export của MDX,
 * thẻ HTML / component MDX, biểu thức `{...}`, URL của link và ảnh, chú thích HTML.
 */
export function protect(markdown: string): Protected {
  const tokens: string[] = [];
  const keep = (match: string) => {
    tokens.push(match);
    return TOKEN(tokens.length - 1);
  };
  let text = markdown;
  text = text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, keep);
  text = text.replace(/<!--[\s\S]*?-->/g, keep);
  text = text.replace(/^(?:import|export)\s[^\n]*$/gm, keep);
  text = text.replace(/`[^`\n]+`/g, keep);
  text = text.replace(/<\/?[A-Za-z][^<>]*>/g, keep);
  text = text.replace(/\{[^{}\n]*\}/g, keep);
  text = text.replace(/\]\([^)\s]+(?:\s+"[^"]*")?\)/g, (m) => `]${keep(m.slice(1))}`);
  return { text, tokens };
}

/** Khôi phục ⟦n⟧; báo lỗi nếu bản dịch làm mất hoặc nhân đôi ký hiệu nào. */
export function restore(translated: string, tokens: readonly string[]): string {
  for (let i = 0; i < tokens.length; i++) {
    const count = translated.split(TOKEN(i)).length - 1;
    if (count !== 1) throw new Error(`Placeholder ${TOKEN(i)} xuất hiện ${count} lần trong bản dịch (cần đúng 1).`);
  }
  return translated.replace(/⟦(\d+)⟧/g, (m, n: string) => {
    const token = tokens[Number(n)];
    if (token === undefined) throw new Error(`Bản dịch có placeholder lạ ${m}.`);
    return token;
  });
}

/** Các biến dạng `{name}` trong chuỗi giao diện phải giữ nguyên sau khi dịch. */
export function interpolationVars(text: string): string[] {
  return [...text.matchAll(/\{[a-zA-Z0-9_]+\}/g)].map((m) => m[0]).sort();
}

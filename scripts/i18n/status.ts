import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import type { Locale } from '../../src/i18n/locales';
import { hashText, listContentSources, readMeta, targetPath, type ContentSource } from './core';

export type ContentStatus = 'ok' | 'missing' | 'stale' | 'untracked';

export interface ContentStatusRow {
  source: ContentSource;
  locale: Locale;
  target: string;
  status: ContentStatus;
  machine: boolean;
  reviewed: boolean;
  sourceHash: string;
}

/**
 * So từng file tiếng Anh với bản dịch:
 * - missing: chưa có file bản dịch;
 * - stale: `i18n.sourceHash` của bản dịch khác mã băm hiện tại của bản gốc;
 * - untracked: có file bản dịch nhưng thiếu frontmatter `i18n`;
 * - ok: đã dịch theo bản gốc mới nhất.
 */
export function contentStatus(root: string, locales: readonly Locale[]): ContentStatusRow[] {
  const rows: ContentStatusRow[] = [];
  for (const source of listContentSources(root)) {
    const sourceHash = hashText(readFileSync(source.path, 'utf8'));
    for (const locale of locales) {
      const target = targetPath(root, source, locale);
      const meta = readMeta(target);
      let status: ContentStatus;
      if (!existsSync(target)) status = 'missing';
      else if (!meta) status = 'untracked';
      else if (meta.sourceHash !== sourceHash) status = 'stale';
      else status = 'ok';
      rows.push({
        source,
        locale,
        target,
        status,
        machine: Boolean(meta?.machine),
        reviewed: Boolean(meta?.reviewed),
        sourceHash,
      });
    }
  }
  return rows;
}

export const rel = (root: string, path: string) => relative(root, path).split('\\').join('/');

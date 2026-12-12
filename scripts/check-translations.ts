/**
 * Báo cáo tình trạng bản dịch (T3, AC-12, NN-7).
 *
 *   npm run i18n:check                       # bảng tổng hợp
 *   npm run i18n:check -- --verbose          # liệt kê từng file lỗi thời / thiếu
 *   npm run i18n:check -- --fail-on=stale    # thoát mã 1 nếu có bản dịch lỗi thời (dùng trong CI)
 *   npm run i18n:check -- --fail-on=missing  # thoát mã 1 nếu còn thiếu hoặc lỗi thời
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { DEFAULT_LOCALE, type Locale } from '../src/i18n/locales';
import { TARGET_LOCALES, listOrphans } from './i18n/core';
import { contentStatus, rel } from './i18n/status';
import { readUi, readUiMeta, uiStatus } from './i18n/ui';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface LocaleReport {
  locale: Locale;
  content: Record<'ok' | 'missing' | 'stale' | 'untracked', number>;
  machineUnreviewed: number;
  ui: Record<'ok' | 'missing' | 'stale' | 'untracked', number>;
  staleFiles: string[];
  missingFiles: string[];
  staleKeys: string[];
  missingKeys: string[];
  extraKeys: string[];
  orphans: string[];
}

const zero = () => ({ ok: 0, missing: 0, stale: 0, untracked: 0 });

export function buildReport(root: string, locales: readonly Locale[] = TARGET_LOCALES): LocaleReport[] {
  const rows = contentStatus(root, locales);
  const sourceUi = readUi(root, DEFAULT_LOCALE);
  return locales.map((locale) => {
    const report: LocaleReport = {
      locale,
      content: zero(),
      machineUnreviewed: 0,
      ui: zero(),
      staleFiles: [],
      missingFiles: [],
      staleKeys: [],
      missingKeys: [],
      extraKeys: [],
      orphans: listOrphans(root, locale).map((p) => rel(root, p)),
    };
    for (const row of rows.filter((r) => r.locale === locale)) {
      report.content[row.status]++;
      if (row.status === 'stale' || row.status === 'untracked') report.staleFiles.push(rel(root, row.target));
      if (row.status === 'missing') report.missingFiles.push(rel(root, row.target));
      if (row.status !== 'missing' && row.machine && !row.reviewed) report.machineUnreviewed++;
    }
    const dict = readUi(root, locale);
    const status = uiStatus(sourceUi, dict, readUiMeta(root, locale));
    for (const [key, s] of Object.entries(status)) {
      report.ui[s]++;
      if (s === 'stale' || s === 'untracked') report.staleKeys.push(key);
      if (s === 'missing') report.missingKeys.push(key);
    }
    report.extraKeys = Object.keys(dict).filter((k) => !(k in sourceUi));
    return report;
  });
}

function main() {
  const { values } = parseArgs({
    options: {
      'fail-on': { type: 'string', default: 'none' },
      verbose: { type: 'boolean', default: false },
    },
  });
  const failOn = values['fail-on'];
  if (!['none', 'stale', 'missing'].includes(failOn)) throw new Error('--fail-on phải là none, stale hoặc missing.');

  const reports = buildReport(ROOT);
  console.log('Ngôn ngữ  | Nội dung: ok / lỗi thời / thiếu | Máy dịch chưa duyệt | Giao diện: ok / lỗi thời / thiếu');
  console.log('----------|--------------------------------|---------------------|--------------------------------');
  for (const r of reports) {
    const c = r.content;
    const u = r.ui;
    console.log(
      `${r.locale.padEnd(9)} | ${String(c.ok).padStart(4)} / ${String(c.stale + c.untracked).padStart(4)} / ${String(c.missing).padStart(4)}       | ${String(r.machineUnreviewed).padStart(19)} | ${String(u.ok).padStart(4)} / ${String(u.stale + u.untracked).padStart(4)} / ${String(u.missing).padStart(4)}`,
    );
    if (values.verbose) {
      for (const f of r.staleFiles) console.log(`    lỗi thời: ${f}`);
      for (const f of r.missingFiles) console.log(`    thiếu:    ${f}`);
      if (r.staleKeys.length) console.log(`    chuỗi lỗi thời: ${r.staleKeys.join(', ')}`);
      if (r.missingKeys.length) console.log(`    chuỗi thiếu: ${r.missingKeys.length}`);
    }
    for (const f of r.orphans) console.log(`    ⚠ không có bản gốc tiếng Anh: ${f}`);
    for (const k of r.extraKeys) console.log(`    ⚠ khóa thừa trong ui/${r.locale}.json: ${k}`);
  }

  const stale = reports.reduce((n, r) => n + r.staleFiles.length + r.staleKeys.length, 0);
  const missing = reports.reduce((n, r) => n + r.missingFiles.length + r.missingKeys.length, 0);
  console.log(`\nTổng: ${stale} mục lỗi thời, ${missing} mục còn thiếu.`);
  if ((failOn === 'stale' && stale > 0) || (failOn === 'missing' && stale + missing > 0)) {
    console.error(
      `✘ Có bản dịch ${failOn === 'stale' ? 'lỗi thời' : 'lỗi thời hoặc còn thiếu'}. Chạy: npm run translate`,
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`✘ ${(error as Error).message}`);
    process.exitCode = 1;
  }
}

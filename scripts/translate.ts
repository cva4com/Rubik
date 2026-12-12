/**
 * Dịch nội dung và chuỗi giao diện bằng Claude API (T3, AC-12).
 *
 * Ví dụ:
 *   npm run translate -- --dry-run                       # xem sẽ dịch những gì, không gọi API
 *   npm run translate -- --lang vi --file src/content/guides/en/notation.mdx
 *   npm run translate -- --lang all                     # dịch mọi thứ còn thiếu / lỗi thời sang 17 ngôn ngữ
 *   npm run translate -- --lang ja,ko --ui              # chỉ chuỗi giao diện
 *   npm run translate -- --lang vi --mark-reviewed --ui # ghi nhận bản dịch tay / đã duyệt là mới nhất
 *   npm run translate -- --lang vi --mock               # chạy thử bằng bộ dịch giả, không tốn phí
 *
 * Mặc định chỉ dịch phần còn thiếu hoặc lỗi thời; thêm --force để dịch lại tất cả.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { DEFAULT_LOCALE, isLocale, type Locale } from '../src/i18n/locales';
import {
  TARGET_LOCALES,
  hashText,
  interpolationVars,
  parseDoc,
  pickTranslatableFields,
  protect,
  restore,
  stringifyDoc,
  type I18nMeta,
} from './i18n/core';
import { glossaryPrompt, loadGlossary } from './i18n/glossary';
import { contentStatus, rel, type ContentStatusRow } from './i18n/status';
import { ClaudeTranslator, MockTranslator, type Translator } from './i18n/translator';
import { readUi, readUiMeta, uiStatus, writeUi, writeUiMeta, type UiDict } from './i18n/ui';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface TranslateOptions {
  root: string;
  locales: Locale[];
  /** Đường dẫn file tiếng Anh (tương đối với root) cần dịch; rỗng = mọi file. */
  files: string[];
  content: boolean;
  ui: boolean;
  force: boolean;
  dryRun: boolean;
  verify: boolean;
  markReviewed: boolean;
  concurrency: number;
  translator?: Translator;
  log?: (line: string) => void;
}

export interface TranslateSummary {
  translated: string[];
  skipped: number;
  failed: { target: string; error: string }[];
  reviewIssues: { target: string; issues: string[] }[];
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(size, items.length)) }, async () => {
    while (next < items.length) await fn(items[next++]!);
  });
  await Promise.all(workers);
}

/** Dịch một file nội dung (frontmatter + thân bài) và trả về nội dung file bản dịch. */
export async function translateDoc(
  sourceText: string,
  locale: Locale,
  translator: Translator,
  glossary: string,
): Promise<string> {
  const { data, body } = parseDoc(sourceText);
  const fields = pickTranslatableFields(data);
  let translatedFields: Record<string, string> = {};
  if (Object.keys(fields).length > 0) {
    const raw = await translator.translate({ locale, kind: 'json', text: JSON.stringify(fields, null, 2), glossary });
    translatedFields = JSON.parse(raw) as Record<string, string>;
    for (const key of Object.keys(fields)) {
      if (typeof translatedFields[key] !== 'string')
        throw new Error(`Thiếu trường "${key}" trong bản dịch frontmatter.`);
    }
  }

  const { text, tokens } = protect(body);
  const translatedBody = text.trim()
    ? restore(await translator.translate({ locale, kind: 'markdown', text, glossary }), tokens)
    : body;

  const meta: I18nMeta = {
    source: DEFAULT_LOCALE,
    sourceHash: hashText(sourceText),
    machine: true,
    reviewed: false,
    translatedAt: new Date().toISOString().slice(0, 10),
    model: translator.model,
  };
  const rest = { ...data };
  delete rest.i18n;
  return stringifyDoc({ ...rest, ...pickKeys(translatedFields, Object.keys(fields)), i18n: meta }, translatedBody);
}

function pickKeys(obj: Record<string, string>, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, obj[k]!]));
}

export async function runTranslate(opts: TranslateOptions): Promise<TranslateSummary> {
  const log = opts.log ?? ((line: string) => console.log(line));
  const summary: TranslateSummary = { translated: [], skipped: 0, failed: [], reviewIssues: [] };
  const needsApi = !opts.dryRun && !opts.markReviewed;
  const translator = opts.translator ?? (needsApi ? new ClaudeTranslator() : new MockTranslator());
  const glossary = loadGlossary(opts.root);

  /* ---------- Nội dung ---------- */
  if (opts.content) {
    const wanted = new Set(opts.files.map((f) => resolve(opts.root, f)));
    const rows = contentStatus(opts.root, opts.locales).filter(
      (r) => wanted.size === 0 || wanted.has(resolve(r.source.path)),
    );
    if (wanted.size > 0 && rows.length === 0) throw new Error('Không tìm thấy file nguồn tiếng Anh nào khớp --file.');

    const todo: ContentStatusRow[] = [];
    for (const row of rows) {
      if (opts.markReviewed) {
        if (row.status === 'missing') continue;
        const doc = parseDoc(readFileSync(row.target, 'utf8'));
        const meta: I18nMeta = {
          ...(doc.data.i18n as I18nMeta | undefined),
          source: DEFAULT_LOCALE,
          sourceHash: row.sourceHash,
          machine: Boolean((doc.data.i18n as I18nMeta | undefined)?.machine),
          reviewed: true,
        };
        writeFileSync(row.target, stringifyDoc({ ...doc.data, i18n: meta }, doc.body), 'utf8');
        log(`✔ đã duyệt  ${rel(opts.root, row.target)}`);
        continue;
      }
      if (opts.force || row.status !== 'ok') todo.push(row);
      else summary.skipped++;
    }

    if (opts.dryRun) {
      for (const row of todo) log(`• ${row.status.padEnd(9)} ${rel(opts.root, row.target)}`);
    } else {
      await pool(todo, opts.concurrency, async (row) => {
        const target = rel(opts.root, row.target);
        try {
          const sourceText = readFileSync(row.source.path, 'utf8');
          const output = await translateDoc(sourceText, row.locale, translator, glossaryPrompt(glossary, row.locale));
          mkdirSync(dirname(row.target), { recursive: true });
          writeFileSync(row.target, output, 'utf8');
          summary.translated.push(target);
          log(`✔ ${target}`);
          if (opts.verify) {
            const review = await translator.review(sourceText, output, row.locale);
            if (!review.ok || review.issues.length) summary.reviewIssues.push({ target, issues: review.issues });
          }
        } catch (error) {
          summary.failed.push({ target, error: (error as Error).message });
          log(`✘ ${target}: ${(error as Error).message}`);
        }
      });
    }
  }

  /* ---------- Chuỗi giao diện ---------- */
  if (opts.ui) {
    const source = readUi(opts.root, DEFAULT_LOCALE);
    await pool(opts.locales, opts.concurrency, async (locale) => {
      const dict = readUi(opts.root, locale);
      const meta = readUiMeta(opts.root, locale);
      const status = uiStatus(source, dict, meta);
      const label = `src/i18n/ui/${locale}.json`;

      if (opts.markReviewed) {
        for (const [key, s] of Object.entries(status)) {
          if (s === 'missing') continue;
          meta.keys[key] = { hash: hashText(source[key]!), machine: meta.keys[key]?.machine ?? false, reviewed: true };
        }
        writeUiMeta(opts.root, locale, meta);
        log(`✔ đã duyệt  ${label}`);
        return;
      }

      const keys = Object.keys(status).filter((k) => opts.force || status[k] === 'missing' || status[k] === 'stale');
      summary.skipped += Object.keys(status).length - keys.length;
      if (keys.length === 0) return;
      if (opts.dryRun) {
        log(`• ui        ${label}: ${keys.length} chuỗi`);
        return;
      }
      try {
        const request: UiDict = Object.fromEntries(keys.map((k) => [k, source[k]!]));
        const raw = await translator.translate({
          locale,
          kind: 'json',
          text: JSON.stringify(request, null, 2),
          glossary: glossaryPrompt(glossary, locale),
        });
        const result = JSON.parse(raw) as UiDict;
        for (const key of keys) {
          const value = result[key];
          if (typeof value !== 'string') throw new Error(`Thiếu khóa "${key}".`);
          if (interpolationVars(value).join() !== interpolationVars(source[key]!).join()) {
            throw new Error(`Khóa "${key}" làm mất hoặc đổi biến {…}.`);
          }
          dict[key] = value;
          meta.keys[key] = { hash: hashText(source[key]!), machine: true, reviewed: false };
        }
        meta.model = translator.model;
        meta.translatedAt = new Date().toISOString().slice(0, 10);
        writeUi(opts.root, locale, dict, source);
        writeUiMeta(opts.root, locale, meta);
        summary.translated.push(label);
        log(`✔ ${label} (${keys.length} chuỗi)`);
      } catch (error) {
        summary.failed.push({ target: label, error: (error as Error).message });
        log(`✘ ${label}: ${(error as Error).message}`);
      }
    });
  }

  return summary;
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

function parseLocales(value: string | undefined): Locale[] {
  if (!value || value === 'all') return [...TARGET_LOCALES];
  const list = value.split(',').map((s) => s.trim().toLowerCase());
  for (const l of list) {
    if (!isLocale(l) || l === DEFAULT_LOCALE)
      throw new Error(`Ngôn ngữ không hợp lệ: "${l}". Dùng một trong: ${TARGET_LOCALES.join(', ')}`);
  }
  return list as Locale[];
}

async function main() {
  try {
    process.loadEnvFile(resolve(ROOT, '.env'));
  } catch {
    // không có .env cũng được (ví dụ CI dùng biến môi trường)
  }
  const { values } = parseArgs({
    options: {
      lang: { type: 'string' },
      file: { type: 'string', multiple: true, default: [] },
      ui: { type: 'boolean', default: false },
      content: { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      mock: { type: 'boolean', default: false },
      verify: { type: 'boolean', default: false },
      'mark-reviewed': { type: 'boolean', default: false },
      concurrency: { type: 'string', default: '3' },
    },
  });
  const files = values.file ?? [];
  // Không chỉ định gì → dịch cả nội dung và chuỗi giao diện. Có --file → chỉ nội dung.
  const onlyUi = values.ui && !values.content && files.length === 0;
  const opts: TranslateOptions = {
    root: ROOT,
    locales: parseLocales(values.lang),
    files,
    content: !onlyUi,
    ui: values.ui || (!values.content && files.length === 0),
    force: values.force,
    dryRun: values['dry-run'],
    verify: values.verify,
    markReviewed: values['mark-reviewed'],
    concurrency: Number(values.concurrency) || 3,
    translator: values.mock ? new MockTranslator() : undefined,
  };
  const summary = await runTranslate(opts);
  console.log(
    `\nXong: ${summary.translated.length} file đã dịch, ${summary.skipped} mục đã mới nhất, ${summary.failed.length} lỗi.`,
  );
  for (const r of summary.reviewIssues) console.log(`⚠ ${r.target}\n  - ${r.issues.join('\n  - ')}`);
  if (summary.failed.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: Error) => {
    console.error(`✘ ${error.message}`);
    process.exitCode = 1;
  });
}

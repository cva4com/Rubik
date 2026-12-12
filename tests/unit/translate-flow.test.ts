import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildReport } from '../../scripts/check-translations';
import { parseDoc } from '../../scripts/i18n/core';
import { contentStatus } from '../../scripts/i18n/status';
import { MockTranslator } from '../../scripts/i18n/translator';
import { readUi, readUiMeta } from '../../scripts/i18n/ui';
import { runTranslate, type TranslateOptions } from '../../scripts/translate';

const REPO = resolve(__dirname, '../..');
const SOURCE = `---
title: Cube notation
description: Learn the letters.
puzzle: notation
level: beginner
order: 1
updatedDate: 2026-12-12
---

## The six faces

Turn \`R\` clockwise, then \`U'\`.

<AlgPlayer alg="R U R' U'" />
`;

let root: string;
const quiet: TranslateOptions['log'] = () => {};

function options(over: Partial<TranslateOptions> = {}): TranslateOptions {
  return {
    root,
    locales: ['vi', 'ja'],
    files: [],
    content: true,
    ui: true,
    force: false,
    dryRun: false,
    verify: false,
    markReviewed: false,
    concurrency: 2,
    translator: new MockTranslator(),
    log: quiet,
    ...over,
  };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'rubik-i18n-'));
  mkdirSync(join(root, 'src/content/guides/en'), { recursive: true });
  mkdirSync(join(root, 'src/i18n/ui'), { recursive: true });
  writeFileSync(join(root, 'src/content/guides/en/notation.mdx'), SOURCE);
  writeFileSync(join(root, 'src/i18n/ui/en.json'), JSON.stringify({ 'nav.home': 'Home', 'x.count': '{count} solves' }));
  cpSync(join(REPO, 'src/i18n/glossary.json'), join(root, 'src/i18n/glossary.json'));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('quy trình dịch (T3, AC-12)', () => {
  it('dịch file còn thiếu, giữ nguyên ký hiệu thuật toán và component, ghi frontmatter i18n', async () => {
    const summary = await runTranslate(options());
    expect(summary.failed).toEqual([]);

    const vi = readFileSync(join(root, 'src/content/guides/vi/notation.mdx'), 'utf8');
    const { data, body } = parseDoc(vi);
    expect(data.title).toBe('[vi] Cube notation');
    expect(data.puzzle).toBe('notation');
    expect(data.order).toBe(1);
    expect(data.i18n).toMatchObject({ source: 'en', machine: true, reviewed: false, model: 'mock' });
    expect(body).toContain("`U'`");
    expect(body).toContain(`<AlgPlayer alg="R U R' U'" />`);
    expect(body).toContain('[vi] The six faces');

    expect(readUi(root, 'ja')).toEqual({ 'nav.home': '[ja] Home', 'x.count': '[ja] {count} solves' });
    expect(readUiMeta(root, 'ja').keys['nav.home']).toMatchObject({ machine: true, reviewed: false });
    expect(contentStatus(root, ['vi', 'ja']).every((r) => r.status === 'ok')).toBe(true);
  });

  it('bỏ qua bản dịch đã mới nhất, dịch lại khi bản gốc đổi (NN-7)', async () => {
    await runTranslate(options());
    const again = await runTranslate(options());
    expect(again.translated).toEqual([]);

    writeFileSync(
      join(root, 'src/content/guides/en/notation.mdx'),
      SOURCE.replace('Learn the letters.', 'Learn all letters.'),
    );
    const report = buildReport(root, ['vi', 'ja']);
    expect(report.map((r) => r.staleFiles.length)).toEqual([1, 1]);

    const third = await runTranslate(options({ locales: ['vi'], ui: false }));
    expect(third.translated).toEqual(['src/content/guides/vi/notation.mdx']);
    expect(buildReport(root, ['vi'])[0]!.staleFiles).toEqual([]);
  });

  it('chuỗi giao diện đổi → báo lỗi thời', async () => {
    await runTranslate(options({ content: false }));
    writeFileSync(
      join(root, 'src/i18n/ui/en.json'),
      JSON.stringify({ 'nav.home': 'Home page', 'x.count': '{count} solves' }),
    );
    expect(buildReport(root, ['vi'])[0]!.staleKeys).toEqual(['nav.home']);
  });

  it('--mark-reviewed ghi nhận bản dịch tay mà không gọi API', async () => {
    writeFileSync(join(root, 'src/i18n/ui/vi.json'), JSON.stringify({ 'nav.home': 'Trang chủ' }));
    expect(buildReport(root, ['vi'])[0]!.staleKeys).toEqual(['nav.home']); // untracked
    await runTranslate(options({ locales: ['vi'], content: false, markReviewed: true }));
    const report = buildReport(root, ['vi'])[0]!;
    expect(report.staleKeys).toEqual([]);
    expect(report.missingKeys).toEqual(['x.count']);
    expect(readUiMeta(root, 'vi').keys['nav.home']).toMatchObject({ reviewed: true, machine: false });
  });

  it('--dry-run không ghi file', async () => {
    const lines: string[] = [];
    await runTranslate(options({ dryRun: true, log: (l) => lines.push(l) }));
    expect(lines.some((l) => l.includes('src/content/guides/vi/notation.mdx'))).toBe(true);
    expect(contentStatus(root, ['vi'])[0]!.status).toBe('missing');
  });

  it('báo lỗi nếu model làm mất placeholder', async () => {
    const broken = new MockTranslator();
    const original = broken.translate.bind(broken);
    broken.translate = async (req) =>
      req.kind === 'markdown' ? (await original(req)).replace('⟦0⟧', '') : original(req);
    const summary = await runTranslate(options({ locales: ['vi'], ui: false, translator: broken }));
    expect(summary.failed).toHaveLength(1);
    expect(summary.failed[0]!.error).toMatch(/⟦0⟧/);
  });
});

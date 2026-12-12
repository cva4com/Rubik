import { describe, expect, it } from 'vitest';
import { resolveLocalized, splitId } from '../../src/i18n/fallback';

const entry = (id: string, machine?: boolean, reviewed = false) => ({
  id,
  data: machine === undefined ? {} : { i18n: { source: 'en', sourceHash: 'x', machine, reviewed } },
});

describe('resolveLocalized (AC-9)', () => {
  const entries = [
    entry('en/notation'),
    entry('en/3x3/beginner'),
    entry('vi/notation', true, false),
    entry('ja/notation', true, true),
    entry('vi/only-vi'),
  ];

  it('tiếng Anh: luôn là bản gốc, không fallback', () => {
    const list = resolveLocalized(entries, 'en');
    expect(list.map((e) => e.slug)).toEqual(['3x3/beginner', 'notation']);
    expect(list.every((e) => !e.isFallback && e.contentLocale === 'en')).toBe(true);
  });

  it('dùng bản dịch nếu có, thiếu thì fallback tiếng Anh', () => {
    const list = resolveLocalized(entries, 'vi');
    const notation = list.find((e) => e.slug === 'notation')!;
    const beginner = list.find((e) => e.slug === '3x3/beginner')!;
    expect(notation).toMatchObject({ contentLocale: 'vi', isFallback: false, isMachine: true });
    expect(notation.entry.id).toBe('vi/notation');
    expect(beginner).toMatchObject({ contentLocale: 'en', isFallback: true, isMachine: false });
  });

  it('bản máy dịch đã duyệt không còn nhãn máy dịch', () => {
    expect(resolveLocalized(entries, 'ja').find((e) => e.slug === 'notation')!.isMachine).toBe(false);
  });

  it('bỏ trang không có bản gốc tiếng Anh', () => {
    expect(resolveLocalized(entries, 'vi').some((e) => e.slug === 'only-vi')).toBe(false);
  });

  it('splitId', () => {
    expect(splitId('zh-tw/3x3/cfop')).toEqual({ locale: 'zh-tw', slug: '3x3/cfop' });
  });
});

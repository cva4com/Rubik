import { describe, expect, it } from 'vitest';
import { LOCALES, alternates, localizePath, stripLocale, t } from '../../src/i18n';
import en from '../../src/i18n/ui/en.json';
import vi from '../../src/i18n/ui/vi.json';

describe('locales', () => {
  it('có đúng 18 ngôn ngữ, mã không trùng (AC-6)', () => {
    expect(LOCALES).toHaveLength(18);
    expect(new Set(LOCALES.map((l) => l.code)).size).toBe(18);
  });
});

describe('localizePath', () => {
  it('ghép base, ngôn ngữ và đường dẫn, luôn có dấu / cuối', () => {
    expect(localizePath('vi', '', '/Rubik/')).toBe('/Rubik/vi/');
    expect(localizePath('vi', 'guides/3x3', '/Rubik')).toBe('/Rubik/vi/guides/3x3/');
    expect(localizePath('de', '/guides/3x3/', '/Rubik/')).toBe('/Rubik/de/guides/3x3/');
    expect(localizePath('en', 'rss.xml', '/')).toBe('/en/rss.xml');
  });

  it('stripLocale bỏ base và mã ngôn ngữ (AC-8)', () => {
    expect(stripLocale('/Rubik/vi/guides/3x3/', '/Rubik/')).toBe('guides/3x3/');
    expect(stripLocale('/Rubik/zh-tw/', '/Rubik/')).toBe('');
    expect(stripLocale('/Rubik/about/', '/Rubik/')).toBe('about/');
  });

  it('alternates trả về 18 URL tuyệt đối (AC-10)', () => {
    const list = alternates('guides/', 'https://cva4com.github.io', '/Rubik/');
    expect(list).toHaveLength(18);
    expect(list.find((l) => l.code === 'pt-br')).toMatchObject({
      hreflang: 'pt-BR',
      href: 'https://cva4com.github.io/Rubik/pt-br/guides/',
    });
  });
});

describe('t()', () => {
  it('dùng bản dịch nếu có, không có thì dùng tiếng Anh (AC-9)', () => {
    expect(t('vi', 'nav.home')).toBe('Trang chủ');
    expect(t('pl', 'nav.home')).toBe(en['nav.home']);
  });

  it('vi.json có đủ khóa như en.json', () => {
    expect(Object.keys(vi).sort()).toEqual(Object.keys(en).sort());
  });
});

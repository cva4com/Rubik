/**
 * 18 ngôn ngữ của Rubik A4 (spec 001, mục "Ngôn ngữ").
 * - `code`: mã dùng trong URL và tên thư mục nội dung (viết thường).
 * - `htmlLang`: mã BCP 47 cho thuộc tính `lang` và thẻ `hreflang`.
 * - `shopRegion`: nhóm khu vực dùng để chọn link mua sắm (T27).
 */
export const LOCALES = [
  { code: 'en', htmlLang: 'en', name: 'English', englishName: 'English', script: 'latin', shopRegion: 'amazon-us' },
  {
    code: 'zh-cn',
    htmlLang: 'zh-CN',
    name: '简体中文',
    englishName: 'Chinese (Simplified)',
    script: 'sc',
    shopRegion: 'cn',
  },
  {
    code: 'zh-tw',
    htmlLang: 'zh-TW',
    name: '繁體中文',
    englishName: 'Chinese (Traditional)',
    script: 'tc',
    shopRegion: 'global',
  },
  { code: 'pl', htmlLang: 'pl', name: 'Polski', englishName: 'Polish', script: 'latin', shopRegion: 'amazon-pl' },
  { code: 'ru', htmlLang: 'ru', name: 'Русский', englishName: 'Russian', script: 'cyrillic', shopRegion: 'global' },
  { code: 'ko', htmlLang: 'ko', name: '한국어', englishName: 'Korean', script: 'kr', shopRegion: 'global' },
  { code: 'ja', htmlLang: 'ja', name: '日本語', englishName: 'Japanese', script: 'jp', shopRegion: 'amazon-jp' },
  {
    code: 'pt-br',
    htmlLang: 'pt-BR',
    name: 'Português (Brasil)',
    englishName: 'Portuguese (Brazil)',
    script: 'latin',
    shopRegion: 'amazon-br',
  },
  { code: 'fr', htmlLang: 'fr', name: 'Français', englishName: 'French', script: 'latin', shopRegion: 'amazon-fr' },
  { code: 'de', htmlLang: 'de', name: 'Deutsch', englishName: 'German', script: 'latin', shopRegion: 'amazon-de' },
  { code: 'vi', htmlLang: 'vi', name: 'Tiếng Việt', englishName: 'Vietnamese', script: 'latin', shopRegion: 'sea-vn' },
  { code: 'hi', htmlLang: 'hi', name: 'हिन्दी', englishName: 'Hindi', script: 'devanagari', shopRegion: 'amazon-in' },
  { code: 'ms', htmlLang: 'ms', name: 'Bahasa Melayu', englishName: 'Malay', script: 'latin', shopRegion: 'sea-my' },
  { code: 'ta', htmlLang: 'ta', name: 'தமிழ்', englishName: 'Tamil', script: 'tamil', shopRegion: 'global' },
  { code: 'es', htmlLang: 'es', name: 'Español', englishName: 'Spanish', script: 'latin', shopRegion: 'amazon-es' },
  { code: 'it', htmlLang: 'it', name: 'Italiano', englishName: 'Italian', script: 'latin', shopRegion: 'amazon-it' },
  {
    code: 'id',
    htmlLang: 'id',
    name: 'Bahasa Indonesia',
    englishName: 'Indonesian',
    script: 'latin',
    shopRegion: 'sea-id',
  },
  { code: 'th', htmlLang: 'th', name: 'ไทย', englishName: 'Thai', script: 'thai', shopRegion: 'sea-th' },
] as const;

export type Locale = (typeof LOCALES)[number]['code'];
export type LocaleInfo = (typeof LOCALES)[number];

/** Ngôn ngữ gốc của nội dung và ngôn ngữ dự phòng cuối cùng. */
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_CODES: readonly Locale[] = LOCALES.map((l) => l.code);

/** Khóa localStorage lưu ngôn ngữ người xem đã chọn. */
export const LOCALE_STORAGE_KEY = 'rubik-a4:locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALE_CODES as readonly string[]).includes(value);
}

export function getLocaleInfo(code: Locale): LocaleInfo {
  const info = LOCALES.find((l) => l.code === code);
  if (!info) throw new Error(`Unknown locale: ${code}`);
  return info;
}

import en from './ui/en.json';
import { DEFAULT_LOCALE, LOCALES, getLocaleInfo, type Locale } from './locales';

export * from './locales';

export type UiKey = keyof typeof en;
type UiDict = Partial<Record<UiKey, string>>;

// Nạp mọi file chuỗi giao diện có sẵn; ngôn ngữ thiếu file sẽ dùng tiếng Anh (AC-9).
const modules = import.meta.glob<{ default: UiDict }>('./ui/*.json', { eager: true });
const dictionaries: Partial<Record<Locale, UiDict>> = {};
for (const [path, mod] of Object.entries(modules)) {
  const code = path.match(/\/([a-z-]+)\.json$/)?.[1];
  if (code && !code.endsWith('.meta')) dictionaries[code as Locale] = mod.default;
}

/** Lấy chuỗi giao diện; thiếu bản dịch thì dùng tiếng Anh. */
export function t(locale: Locale, key: UiKey): string {
  return dictionaries[locale]?.[key] ?? en[key];
}

/** Có bản dịch thật (không phải fallback) cho khóa này không. */
export function hasTranslation(locale: Locale, key: UiKey): boolean {
  return locale === DEFAULT_LOCALE || dictionaries[locale]?.[key] !== undefined;
}

/**
 * Đường dẫn trong site cho một ngôn ngữ, có tính `base` của GitHub Pages.
 * `localizePath('vi', 'guides/3x3/')` → `/Rubik/vi/guides/3x3/`
 */
export function localizePath(locale: Locale, path = '', base: string = import.meta.env.BASE_URL): string {
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  const joined = `${cleanBase}${locale}/${cleanPath}`;
  return cleanPath === '' || cleanPath.endsWith('/') || /\.[a-z0-9]+$/i.test(cleanPath) ? joined : `${joined}/`;
}

/** Bỏ phần base và mã ngôn ngữ khỏi pathname: `/Rubik/vi/guides/` → `guides/`. */
export function stripLocale(pathname: string, base: string = import.meta.env.BASE_URL): string {
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const rest = pathname.startsWith(cleanBase) ? pathname.slice(cleanBase.length) : pathname.replace(/^\/+/, '');
  const [first, ...tail] = rest.split('/');
  return LOCALES.some((l) => l.code === first) ? tail.join('/') : rest;
}

/** Danh sách bản dịch của một trang, dùng cho `hreflang` và bộ chọn ngôn ngữ (AC-8, AC-10). */
export function alternates(path: string, site: URL | string, base: string = import.meta.env.BASE_URL) {
  return LOCALES.map((l) => ({
    code: l.code,
    hreflang: getLocaleInfo(l.code).htmlLang,
    name: l.name,
    href: new URL(localizePath(l.code, path, base), site).href,
  }));
}

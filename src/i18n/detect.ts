import { DEFAULT_LOCALE, isLocale, type Locale } from './locales';

/**
 * Chọn ngôn ngữ của trang từ danh sách ngôn ngữ trình duyệt (`navigator.languages`).
 * Trả về ngôn ngữ đầu tiên khớp; không khớp thì trả về `en` (AC-7).
 *
 * Quy tắc:
 * - So khớp không phân biệt hoa thường, chấp nhận `_` hoặc `-`.
 * - Tiếng Trung: Hant / TW / HK / MO → `zh-tw`; còn lại (Hans, CN, SG, `zh`) → `zh-cn`.
 * - Tiếng Bồ Đào Nha mọi vùng → `pt-br` (chỉ có một bản).
 * - Mã cũ `in` (Indonesia) → `id`.
 * - Các ngôn ngữ khác: lấy phần ngôn ngữ chính (`fr-CA` → `fr`, `en-GB` → `en`).
 */
export function matchBrowserLanguage(languages: readonly string[]): Locale {
  for (const raw of languages) {
    const match = matchOne(raw);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

function matchOne(raw: string): Locale | null {
  const tag = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!tag) return null;
  const [primary, ...rest] = tag.split('-');

  if (primary === 'zh') {
    const traditional = rest.some((p) => p === 'hant' || p === 'tw' || p === 'hk' || p === 'mo');
    return traditional ? 'zh-tw' : 'zh-cn';
  }
  if (primary === 'pt') return 'pt-br';
  if (primary === 'in') return 'id';
  return isLocale(primary) ? primary : null;
}

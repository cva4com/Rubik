import { DEFAULT_LOCALE, type Locale } from './locales';

/** Thông tin bản dịch lưu trong frontmatter `i18n` của file đã dịch (do scripts/translate.ts ghi). */
export interface TranslationMeta {
  source: string;
  sourceHash: string;
  machine: boolean;
  reviewed: boolean;
  translatedAt?: string;
  model?: string;
}

export interface LocalizedEntry<T> {
  /** Đường dẫn không có mã ngôn ngữ, ví dụ `3x3/beginner`. */
  slug: string;
  entry: T;
  /** Ngôn ngữ thực tế của nội dung hiển thị. */
  contentLocale: Locale;
  /** true khi trang ngôn ngữ này chưa có bản dịch và đang hiện bản tiếng Anh (AC-9). */
  isFallback: boolean;
  /** true khi bản dịch do máy làm và chưa được người duyệt. */
  isMachine: boolean;
}

/** Tách id của content collection: `vi/3x3/beginner` → { locale: 'vi', slug: '3x3/beginner' }. */
export function splitId(id: string): { locale: string; slug: string } {
  const [locale = '', ...rest] = id.split('/');
  return { locale, slug: rest.join('/') };
}

/**
 * Chọn nội dung cho một ngôn ngữ: lấy mọi trang có ở bản gốc tiếng Anh;
 * trang nào có bản dịch thì dùng bản dịch, không có thì dùng bản tiếng Anh và đánh dấu fallback.
 * Trang chỉ có ở ngôn ngữ khác mà không có bản gốc tiếng Anh bị bỏ qua (bản gốc là nguồn sự thật).
 */
export function resolveLocalized<T extends { id: string; data: { i18n?: TranslationMeta | undefined } }>(
  entries: readonly T[],
  locale: Locale,
): LocalizedEntry<T>[] {
  const bySlug = new Map<string, Partial<Record<string, T>>>();
  for (const entry of entries) {
    const { locale: l, slug } = splitId(entry.id);
    const group = bySlug.get(slug) ?? {};
    group[l] = entry;
    bySlug.set(slug, group);
  }

  const result: LocalizedEntry<T>[] = [];
  for (const [slug, group] of bySlug) {
    const source = group[DEFAULT_LOCALE];
    if (!source) continue;
    const translated = locale === DEFAULT_LOCALE ? undefined : group[locale];
    const entry = translated ?? source;
    result.push({
      slug,
      entry,
      contentLocale: translated ? locale : DEFAULT_LOCALE,
      isFallback: locale !== DEFAULT_LOCALE && !translated,
      isMachine: Boolean(translated?.data.i18n?.machine && !translated.data.i18n.reviewed),
    });
  }
  return result.sort((a, b) => a.slug.localeCompare(b.slug));
}

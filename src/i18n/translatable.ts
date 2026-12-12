/**
 * Cấu hình dùng chung cho quy trình dịch (scripts/translate.ts, scripts/check-translations.ts)
 * và content collections. Mọi nội dung cần dịch nằm ở `src/content/<collection>/<locale>/...`.
 */

/** Các collection có bản dịch theo thư mục ngôn ngữ. */
export const TRANSLATABLE_COLLECTIONS = ['guides', 'articles', 'blog', 'videos', 'gallery', 'products'] as const;
export type TranslatableCollection = (typeof TRANSLATABLE_COLLECTIONS)[number];

/** Trường frontmatter được dịch; mọi trường khác giữ nguyên như bản gốc. */
export const TRANSLATABLE_FIELDS = ['title', 'description', 'coverAlt', 'alt', 'caption', 'name', 'blurb'] as const;

/** Đuôi file nội dung được dịch. */
export const CONTENT_EXTENSIONS = ['.md', '.mdx'] as const;

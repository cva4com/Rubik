import { defineCollection, type SchemaContext } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Content collections của Rubik A4 (thiết kế T1, plan.md mục "Schema nội dung").
 *
 * Nội dung có chữ cần dịch: `src/content/<collection>/<locale>/<slug>.md(x)`
 *   → id = `<locale>/<slug>`, chọn bản dịch / fallback bằng `resolveLocalized()`.
 * Dữ liệu không phụ thuộc ngôn ngữ: `src/data/...` (thuật toán, sản phẩm, kỷ lục).
 */

/** Frontmatter `i18n` do scripts/translate.ts ghi vào bản dịch. Bản gốc tiếng Anh không có trường này. */
const i18nMeta = z
  .object({
    source: z.string(),
    sourceHash: z.string(),
    machine: z.boolean(),
    reviewed: z.boolean(),
    translatedAt: z.string().optional(),
    model: z.string().optional(),
  })
  .optional();

const PUZZLES = [
  'notation',
  '2x2',
  '3x3',
  '4x4',
  '5x5',
  '6x6',
  '7x7',
  'pyraminx',
  'megaminx',
  'skewb',
  'square-1',
] as const;

const guides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    puzzle: z.enum(PUZZLES),
    method: z.string().optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    order: z.number().int(),
    /** Tên và tóm tắt khoá học (chỉ cần ở bước đầu tiên của khoá). */
    courseTitle: z.string().optional(),
    courseSummary: z.string().optional(),
    /** Thời gian học ước tính của cả khoá, phút (bước đầu tiên). */
    minutes: z.number().int().positive().optional(),
    updatedDate: z.coerce.date(),
    draft: z.boolean().default(false),
    i18n: i18nMeta,
  }),
});

const post = ({ image }: SchemaContext) =>
  z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    coverAlt: z.string().optional(),
    author: z.string().default('Rubik A4'),
    draft: z.boolean().default(false),
    i18n: i18nMeta,
  });

const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: post,
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: post,
});

const videos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
    /** Video thay thế cho người xem ở Trung Quốc đại lục (không vào được YouTube). */
    bilibiliId: z.string().optional(),
    durationSec: z.number().int().positive().optional(),
    topic: z.enum(['tutorial', 'speedsolve', 'record', 'review', 'history', 'other']),
    channel: z.string(),
    channelUrl: z.url().optional(),
    publishedAt: z.coerce.date().optional(),
    /** Thứ tự hiển thị */
    order: z.number().int().default(0),
    i18n: i18nMeta,
  }),
});

const gallery = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/gallery' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      alt: z.string(),
      image: image(),
      credit: z.string(),
      license: z.enum(['own', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'Unsplash', 'Pexels']),
      sourceUrl: z.url().optional(),
      i18n: i18nMeta,
    }),
});

/** Tên và mô tả sản phẩm theo ngôn ngữ; slug trùng `id` trong src/data/products/. */
const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    name: z.string(),
    blurb: z.string(),
    i18n: i18nMeta,
  }),
});

const STORES = [
  'amazon',
  'aliexpress',
  'temu',
  'shopee',
  'lazada',
  'tiki',
  'thecubicle',
  'speedcubeshop',
  'taobao',
  'jd',
  'other',
] as const;

/** Dữ liệu sản phẩm không phụ thuộc ngôn ngữ (T27 viết quy tắc chọn link theo khu vực). */
const productData = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/data/products' }),
  schema: z.object({
    brand: z.string(),
    type: z.enum([...PUZZLES.filter((p) => p !== 'notation'), 'accessory']),
    magnetic: z.boolean().default(false),
    image: z.string(),
    links: z
      .array(
        z.object({
          store: z.enum(STORES),
          /** Mã khu vực: `global`, `us`, `de`, `jp`, `vn`, `my`, `id`, `th`, `cn`... */
          region: z.string(),
          url: z.url(),
          affiliate: z.boolean().default(false),
        }),
      )
      .min(1),
  }),
});

/**
 * Thư viện thuật toán (T17): mỗi file JSON là một bộ (OLL, PLL, F2L, CLL…) gồm nhiều case.
 * Mọi thuật toán được kiểm chứng tự động trong tests/unit/algorithms.test.ts (T19).
 */
export const VERIFY_KINDS = ['oll', 'pll', 'f2l', 'cll'] as const;
const algorithms = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/data/algorithms' }),
  schema: z.object({
    puzzle: z.enum(PUZZLES),
    set: z.string(),
    verify: z.enum(VERIFY_KINDS),
    /** Thứ tự hiển thị trong thư viện. */
    order: z.number().int(),
    source: z.string(),
    cases: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          group: z.string(),
          algs: z.array(z.object({ alg: z.string(), note: z.string().optional() })).min(1),
        }),
      )
      .min(1),
  }),
});

/** Kỷ lục thế giới WCA (T23), cập nhật thủ công, luôn ghi nguồn và ngày. */
const records = defineCollection({
  loader: file('./src/data/records.json'),
  schema: z.object({
    event: z.string(),
    type: z.enum(['single', 'average']),
    result: z.string(),
    holder: z.string(),
    /** Mã quốc gia ISO 3166-1 alpha-2 */
    country: z.string().length(2),
    competition: z.string().optional(),
    year: z.number().int(),
    /** Ngày đạt kỷ lục, khi nguồn ghi rõ */
    date: z.coerce.date().optional(),
    source: z.url(),
    checkedAt: z.coerce.date(),
  }),
});

export const collections = { guides, articles, blog, videos, gallery, products, productData, algorithms, records };

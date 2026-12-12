/** Bài báo và Blog (T24): đọc collection, tính thời gian đọc, phân trang, bài liên quan. */
import { getCollection, type CollectionEntry } from 'astro:content';
import { resolveLocalized } from '../i18n/fallback';
import type { Locale } from '../i18n';

export const KINDS = ['articles', 'blog'] as const;
export type Kind = (typeof KINDS)[number];
export type PostEntry = CollectionEntry<'articles'> | CollectionEntry<'blog'>;
export const PAGE_SIZE = 9;

export async function getPosts(kind: Kind, locale: Locale) {
  const all = (await getCollection(kind)) as PostEntry[];
  return resolveLocalized(
    all.filter((e) => !e.data.draft),
    locale,
  ).sort((a, b) => b.entry.data.pubDate.getTime() - a.entry.data.pubDate.getTime());
}

/** Thời gian đọc (phút) — chữ Latin ~200 từ/phút; chữ không dùng dấu cách (Trung, Nhật, Thái) ~500 ký tự/phút. */
export function readingMinutes(body: string): number {
  const text = body.replace(/```[\s\S]*?```/g, '').replace(/<[^>]+>/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  const cjk = (text.match(/[぀-ヿ㐀-鿿฀-๿]/g) ?? []).length;
  return Math.max(1, Math.round(words / 200 + cjk / 500));
}

export const tagSlug = (tag: string) =>
  tag
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

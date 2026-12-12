/** Gom các trang hướng dẫn thành khoá học (T20). Trang `en/3x3-beginner/02-cross.mdx` → khoá `3x3-beginner`, bước `02-cross`. */
import { getCollection, type CollectionEntry } from 'astro:content';
import { resolveLocalized, type LocalizedEntry } from '../i18n/fallback';
import type { Locale } from '../i18n';

export type GuideEntry = LocalizedEntry<CollectionEntry<'guides'>>;

export interface Course {
  slug: string;
  steps: (GuideEntry & { step: string })[];
  first: GuideEntry;
  puzzle: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  title: string;
  summary: string;
  minutes?: number;
}

/** Thứ tự khoá trên trang danh sách. */
const ORDER = [
  'notation',
  '2x2-beginner',
  '2x2-ortega',
  '3x3-beginner',
  '3x3-cfop',
  '4x4',
  '5x5',
  'pyraminx',
  'megaminx',
  'skewb',
  'square-1',
];

export async function getCourses(locale: Locale): Promise<Course[]> {
  const all = (await getCollection('guides')).filter((e) => !e.data.draft);
  const entries = resolveLocalized(all, locale);
  const map = new Map<string, Course['steps']>();
  for (const e of entries) {
    const [course, ...rest] = e.slug.split('/');
    const list = map.get(course) ?? [];
    list.push({ ...e, step: rest.join('/') });
    map.set(course, list);
  }
  const courses: Course[] = [];
  for (const [slug, steps] of map) {
    steps.sort((a, b) => a.entry.data.order - b.entry.data.order);
    const first = steps[0];
    const d = first.entry.data;
    courses.push({
      slug,
      steps,
      first,
      puzzle: d.puzzle,
      level: d.level,
      title: d.courseTitle ?? d.title,
      summary: d.courseSummary ?? d.description,
      minutes: d.minutes,
    });
  }
  return courses.sort((a, b) => (ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99));
}

/** Đường dẫn trang (không có mã ngôn ngữ): khoá 1 bước → `guides/notation/`, nhiều bước → `guides/3x3-beginner/02-cross/`. */
export const stepPath = (course: Course, step: Course['steps'][number]) =>
  course.steps.length === 1 && !step.step ? `guides/${course.slug}/` : `guides/${course.slug}/${step.step}/`;

/** Khoá dùng để lưu "đã học" trên máy. */
export const stepKey = (course: string, step: string) => `guide:${course}/${step || 'index'}`;

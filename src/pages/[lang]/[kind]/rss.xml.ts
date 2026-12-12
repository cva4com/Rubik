/** RSS riêng cho từng ngôn ngữ (T24, AC-29). */
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { LOCALES, localizePath, t, type Locale } from '../../../i18n';
import { KINDS, getPosts, type Kind } from '../../../lib/posts';

export function getStaticPaths() {
  return LOCALES.flatMap((l) => KINDS.map((kind) => ({ params: { lang: l.code, kind } })));
}

export async function GET(ctx: APIContext) {
  const locale = ctx.params.lang as Locale;
  const kind = ctx.params.kind as Kind;
  const posts = await getPosts(kind, locale);
  const site = ctx.site ?? new URL('https://cva4com.github.io');
  return rss({
    title: `Rubik A4 · ${t(locale, `posts.${kind}`)}`,
    description: t(locale, `posts.${kind}.lead`),
    site,
    customData: `<language>${LOCALES.find((l) => l.code === locale)!.htmlLang}</language>`,
    items: posts.map((p) => ({
      title: p.entry.data.title,
      description: p.entry.data.description,
      pubDate: p.entry.data.pubDate,
      link: new URL(localizePath(locale, `${kind}/${p.slug}/`), site).href,
      categories: p.entry.data.tags,
    })),
  });
}

import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { LOCALES } from './src/i18n/locales';

/**
 * GitHub Pages: https://cva4com.github.io/Rubik/
 * Khi có tên miền riêng: đặt SITE_URL=https://ten-mien và BASE_PATH=/ (xem README).
 */
const site = process.env.SITE_URL ?? 'https://cva4com.github.io';
const base = process.env.BASE_PATH ?? '/Rubik';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [
    mdx(),
    sitemap({
      // Trang gốc chỉ để chuyển hướng ngôn ngữ, không đưa vào sitemap.
      filter: (page) => new URL(page).pathname !== `${base.replace(/\/$/, '')}/`,
      i18n: {
        defaultLocale: 'en',
        locales: Object.fromEntries(LOCALES.map((l) => [l.code, l.htmlLang])),
      },
    }),
  ],
});

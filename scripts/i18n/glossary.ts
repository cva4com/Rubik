import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locale } from '../../src/i18n/locales';

export interface GlossaryTerm {
  id: string;
  en: string;
  /** true: giữ nguyên như tiếng Anh ở mọi ngôn ngữ (tên viết tắt, tên phương pháp). */
  keep?: boolean;
  note?: string;
  t?: Partial<Record<Locale, string>>;
}

export interface Glossary {
  status: string;
  terms: GlossaryTerm[];
}

export const glossaryPath = (root: string) => join(root, 'src', 'i18n', 'glossary.json');

export function loadGlossary(root: string): Glossary {
  return JSON.parse(readFileSync(glossaryPath(root), 'utf8')) as Glossary;
}

/** Phần thuật ngữ đưa vào prompt cho một ngôn ngữ đích. */
export function glossaryPrompt(glossary: Glossary, locale: Locale): string {
  const keep = glossary.terms.filter((t) => t.keep).map((t) => t.en);
  const mapped = glossary.terms
    .filter((t) => !t.keep && t.t?.[locale])
    .map((t) => `- "${t.en}" → "${t.t![locale]}"${t.note ? ` (${t.note})` : ''}`);
  return [
    `Keep these terms exactly as written (do not translate): ${keep.join(', ')}.`,
    'Use these translations for cubing terms:',
    ...mapped,
  ].join('\n');
}

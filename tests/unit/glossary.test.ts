import { describe, expect, it } from 'vitest';
import glossary from '../../src/i18n/glossary.json';
import { LOCALE_CODES } from '../../src/i18n/locales';

const targets = LOCALE_CODES.filter((l) => l !== 'en');

describe('glossary.json', () => {
  it('id không trùng', () => {
    const ids = glossary.terms.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(glossary.terms.filter((t) => !('keep' in t && t.keep)).map((t) => [t.id, t] as const))(
    '"%s" có bản dịch cho đủ 17 ngôn ngữ',
    (_id, term) => {
      const tr = (term as { t: Record<string, string> }).t;
      expect(Object.keys(tr).sort()).toEqual([...targets].sort());
      for (const value of Object.values(tr)) expect(value.trim()).not.toBe('');
    },
  );
});

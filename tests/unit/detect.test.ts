import { describe, expect, it } from 'vitest';
import { matchBrowserLanguage } from '../../src/i18n/detect';

describe('matchBrowserLanguage (AC-7)', () => {
  it.each([
    [['ja'], 'ja'],
    [['ja-JP', 'en-US'], 'ja'],
    [['sv-SE', 'de'], 'de'],
    [['sv'], 'en'],
    [[], 'en'],
    [['en-GB'], 'en'],
    [['fr-CA'], 'fr'],
    [['pt-PT'], 'pt-br'],
    [['pt-BR'], 'pt-br'],
    [['zh-CN'], 'zh-cn'],
    [['zh'], 'zh-cn'],
    [['zh-SG'], 'zh-cn'],
    [['zh-Hans-CN'], 'zh-cn'],
    [['zh-TW'], 'zh-tw'],
    [['zh-HK'], 'zh-tw'],
    [['zh-Hant'], 'zh-tw'],
    [['in-ID'], 'id'],
    [['ms_MY'], 'ms'],
    [['VI-vn'], 'vi'],
    [['ta-SG'], 'ta'],
  ])('%j → %s', (langs, expected) => {
    expect(matchBrowserLanguage(langs)).toBe(expected);
  });
});

/**
 * Bộ dịch: ClaudeTranslator gọi Claude API; MockTranslator dùng cho test và chạy thử (không tốn phí).
 */
import Anthropic from '@anthropic-ai/sdk';
import { getLocaleInfo, type Locale } from '../../src/i18n/locales';

export interface TranslateRequest {
  locale: Locale;
  /** `markdown`: nội dung trang đã thay phần cần giữ bằng ⟦n⟧; `json`: đối tượng khóa → chuỗi. */
  kind: 'markdown' | 'json';
  text: string;
  glossary: string;
}

export interface ReviewResult {
  ok: boolean;
  issues: string[];
}

export interface Translator {
  readonly model: string;
  translate(req: TranslateRequest): Promise<string>;
  review(source: string, translation: string, locale: Locale): Promise<ReviewResult>;
}

export const DEFAULT_MODEL = 'claude-sonnet-5-5';

function systemPrompt(req: TranslateRequest): string {
  const info = getLocaleInfo(req.locale);
  return [
    `You are a professional translator for "Rubik A4", a friendly website that teaches people of all ages to solve the Rubik's Cube.`,
    `Translate from English into ${info.englishName} (${info.htmlLang}). Write natural, clear ${info.englishName} as a native speaker would, using the terms that local speedcubers actually use.`,
    '',
    'Rules:',
    '- Translate only human-readable text. Keep Markdown structure (headings, lists, tables, emphasis, blockquotes) exactly.',
    '- Tokens like ⟦0⟧, ⟦1⟧ stand for code, cube notation, links or components. Copy every token exactly once, unchanged, in the right place.',
    "- Never translate cube notation letters (R, L, U, D, F, B, M, E, S, x, y, z, R', U2, Rw...).",
    '- Keep numbers, units and the brand name "Rubik A4" unchanged.',
    req.kind === 'json'
      ? '- The input is a JSON object of UI strings. Return a JSON object with exactly the same keys, values translated. Keep placeholders like {count} unchanged. Return only the JSON inside <translation> tags.'
      : '- Return only the translated text inside <translation></translation> tags, with no comments.',
    '',
    req.glossary,
  ].join('\n');
}

function extractTranslation(text: string): string {
  const match = text.match(/<translation>\n?([\s\S]*?)\n?<\/translation>/);
  if (!match) throw new Error('Phản hồi của model không có thẻ <translation>.');
  return match[1]!;
}

export class ClaudeTranslator implements Translator {
  private client: Anthropic;
  constructor(
    readonly model: string = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
    apiKey: string | undefined = process.env.ANTHROPIC_API_KEY,
  ) {
    if (!apiKey) {
      throw new Error(
        'Thiếu ANTHROPIC_API_KEY. Tạo file .env theo .env.example, hoặc chạy với --mock để thử không gọi API.',
      );
    }
    this.client = new Anthropic({ apiKey, maxRetries: 4 });
  }

  async translate(req: TranslateRequest): Promise<string> {
    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: 32000,
      system: systemPrompt(req),
      messages: [{ role: 'user', content: `<source>\n${req.text}\n</source>` }],
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === 'max_tokens') throw new Error('Bản dịch bị cắt vì quá dài (max_tokens).');
    const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    return extractTranslation(text);
  }

  async review(source: string, translation: string, locale: Locale): Promise<ReviewResult> {
    const info = getLocaleInfo(locale);
    const message = await this.client.messages
      .stream({
        model: this.model,
        max_tokens: 4000,
        system:
          `You review ${info.englishName} translations of Rubik's Cube tutorials. Compare the translation with the English source. ` +
          'Report only real problems: wrong meaning, missing or added content, wrong cube notation, wrong terminology, unnatural phrasing that could confuse a learner. ' +
          'Answer with JSON only: {"ok": boolean, "issues": ["..."]} where issues are short English sentences.',
        messages: [
          { role: 'user', content: `<source>\n${source}\n</source>\n<translation>\n${translation}\n</translation>` },
        ],
      })
      .finalMessage();
    const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    const json = text.match(/\{[\s\S]*\}/)?.[0];
    if (!json) return { ok: false, issues: ['Reviewer did not return JSON.'] };
    const parsed = JSON.parse(json) as ReviewResult;
    return { ok: Boolean(parsed.ok), issues: Array.isArray(parsed.issues) ? parsed.issues : [] };
  }
}

/**
 * Bộ dịch giả: thêm tiền tố `[vi]` vào mỗi dòng có chữ, giữ nguyên ⟦n⟧.
 * Dùng để kiểm tra quy trình (đọc / ghi file, frontmatter, placeholder) mà không gọi API.
 */
export class MockTranslator implements Translator {
  readonly model = 'mock';
  async translate(req: TranslateRequest): Promise<string> {
    if (req.kind === 'json') {
      const obj = JSON.parse(req.text) as Record<string, string>;
      return JSON.stringify(Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, `[${req.locale}] ${v}`])));
    }
    return req.text
      .split('\n')
      .map((line) =>
        /[A-Za-z]{2,}/.test(line.replace(/⟦\d+⟧/g, ''))
          ? line.replace(/^(\s*(?:[#>*-]+\s+|\d+\.\s+|\|\s*)?)/, `$1[${req.locale}] `)
          : line,
      )
      .join('\n');
  }
  async review(): Promise<ReviewResult> {
    return { ok: true, issues: [] };
  }
}

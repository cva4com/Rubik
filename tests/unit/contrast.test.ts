import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * AC-4: chữ và thành phần chính đạt tương phản WCAG AA (4.5:1 cho chữ thường) ở cả hai theme.
 * Đọc trực tiếp src/styles/tokens.css: mỗi màu khai báo dạng `--x: light-dark(<sáng>, <tối>)` hoặc một màu chung.
 */
const css = readFileSync(resolve(__dirname, '../../src/styles/tokens.css'), 'utf8');
const rootBlock = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));

type Theme = 'light' | 'dark';

function token(name: string, theme: Theme): string {
  const match = rootBlock.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`Không thấy token --${name}`);
  const value = match[1]!.trim();
  const ld = value.match(/^light-dark\(\s*(#[0-9a-f]{3,6})\s*,\s*(#[0-9a-f]{3,6})\s*\)$/i);
  if (ld) return theme === 'light' ? ld[1]! : ld[2]!;
  if (/^#[0-9a-f]{3,6}$/i.test(value)) return value;
  throw new Error(`Token --${name} không phải màu đơn: ${value}`);
}

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

/** [màu chữ, màu nền] */
const PAIRS: [string, string][] = [
  ['color-text', 'color-bg'],
  ['color-text', 'color-surface'],
  ['color-text', 'color-surface-2'],
  ['color-text-muted', 'color-bg'],
  ['color-text-muted', 'color-surface'],
  ['color-text-muted', 'color-surface-2'],
  ['color-link', 'color-bg'],
  ['color-link', 'color-surface'],
  ['color-on-accent', 'color-accent'],
  ['color-on-pink', 'color-pink'],
  ['color-on-violet', 'color-violet'],
  ['color-on-cyan', 'color-cyan'],
  ['color-on-neon', 'color-neon-start'],
  ['color-on-neon', 'color-neon-end'],
  ['color-success', 'color-surface'],
  ['color-warning', 'color-surface'],
  ['color-danger', 'color-surface'],
];

describe('tương phản màu WCAG AA (AC-4)', () => {
  it('công thức tương phản đúng', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  for (const theme of ['light', 'dark'] as const) {
    it.each(PAIRS)(`${theme}: --%s trên --%s ≥ 4.5`, (fg, bg) => {
      const ratio = contrast(token(fg, theme), token(bg, theme));
      expect(ratio, `${token(fg, theme)} / ${token(bg, theme)} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('viền ô (border) đủ rõ so với nền: ≥ 3:1 ở theme sáng (thành phần giao diện)', () => {
    expect(contrast(token('color-border', 'light'), token('color-bg', 'light'))).toBeGreaterThanOrEqual(3);
  });
});

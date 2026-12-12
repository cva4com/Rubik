import { describe, expect, it } from 'vitest';
import { hashText, interpolationVars, protect, restore } from '../../scripts/i18n/core';

describe('hashText', () => {
  it('không phụ thuộc kiểu xuống dòng hay khoảng trắng cuối dòng', () => {
    expect(hashText('a\r\nb  \r\n')).toBe(hashText('a\nb\n'));
    expect(hashText('a\nb')).not.toBe(hashText('a\nc'));
  });
});

describe('protect / restore', () => {
  const md = [
    "import AlgPlayer from '../../components/AlgPlayer.astro';",
    '',
    '## Sexy move',
    '',
    'Do `R U R\' U\'` six times. See <AlgPlayer alg="R U R\' U\'" size={3} /> and [the WCA](https://www.worldcubeassociation.org/regulations/ "WCA").',
    '',
    '```text',
    "R U R' U'",
    '```',
    '',
    '<!-- note for editors -->',
    '![Cube](../../assets/cube.png)',
    'Value {props.count} here.',
  ].join('\n');

  it('thay code, ký hiệu, component, URL bằng ⟦n⟧', () => {
    const { text, tokens } = protect(md);
    expect(text).not.toContain("R U R'");
    expect(text).not.toContain('import AlgPlayer');
    expect(text).not.toContain('worldcubeassociation');
    expect(text).not.toContain('<!--');
    expect(text).not.toContain('{props.count}');
    expect(text).toContain('Sexy move');
    expect(text).toContain('[the WCA]');
    expect(tokens.length).toBeGreaterThanOrEqual(7);
  });

  it('khôi phục đúng bản gốc', () => {
    const { text, tokens } = protect(md);
    expect(restore(text, tokens)).toBe(md);
  });

  it('báo lỗi khi bản dịch làm mất hoặc nhân đôi placeholder', () => {
    const { text, tokens } = protect('Use `R` and `U`.');
    expect(() => restore(text.replace('⟦1⟧', ''), tokens)).toThrow(/⟦1⟧/);
    expect(() => restore(`${text} ⟦0⟧`, tokens)).toThrow(/⟦0⟧/);
    expect(() => restore(`${text} ⟦9⟧`, tokens)).toThrow(/⟦9⟧/);
  });
});

describe('interpolationVars', () => {
  it('lấy các biến {name}', () => {
    expect(interpolationVars('{count} solves in {time}')).toEqual(['{count}', '{time}']);
  });
});

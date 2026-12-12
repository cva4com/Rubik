import { describe, expect, it } from 'vitest';
import { CubeModel, parseMoves } from '../../src/cube';
import { cubeNetSvg } from '../../src/lib/cube-net';
import { SCRAMBLE_EVENTS, cubeEvent, generateScramble } from '../../src/lib/scramble';

describe('Scramble WCA (T15, AC-25)', () => {
  it('có đủ 10 loại puzzle', () => {
    expect(SCRAMBLE_EVENTS.map((e) => e.id)).toEqual([
      '222',
      '333',
      '444',
      '555',
      '666',
      '777',
      'pyram',
      'minx',
      'skewb',
      'sq1',
    ]);
    expect(cubeEvent(5)).toBe('555');
  });

  it.each(SCRAMBLE_EVENTS.map((e) => [e.id, e.size] as const))(
    'sinh scramble cho %s',
    async (id, size) => {
      const text = await generateScramble(id);
      expect(text.length).toBeGreaterThan(5);
      expect(text).not.toMatch(/\n/);
      if (size) {
        // Cube NxN: engine của mình đọc được toàn bộ scramble và làm cube không còn ở trạng thái giải
        const cube = new CubeModel(size).apply(parseMoves(text, size));
        expect(cube.isSolved()).toBe(false);
      }
    },
    30000,
  );

  it('hình trải phẳng có đúng số ô', () => {
    const svg = cubeNetSvg(new CubeModel(4));
    expect(svg.match(/<rect/g)).toHaveLength(6 * 16);
  });
});

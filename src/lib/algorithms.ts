/** Đọc thư viện thuật toán (T17) và dựng hình minh họa khi build. */
import { getCollection } from 'astro:content';
import { CubeModel, invertMoves, parseMoves } from '../cube';
import { normalize } from '../cube/verify';
import { isoDiagram, topDiagram } from './cube-diagram';

export const SET_SLUGS = { OLL: 'oll', PLL: 'pll', F2L: 'f2l', CLL: 'cll' } as const;

export async function getSets() {
  const sets = await getCollection('algorithms');
  return sets.map((s) => s.data).sort((a, b) => a.order - b.order);
}

export function diagramFor(verify: string, puzzle: string, alg: string): string {
  const n = Number(puzzle[0]);
  const state = normalize(new CubeModel(n).apply(invertMoves(parseMoves(alg, n))));
  if (verify === 'f2l') return isoDiagram(state);
  return topDiagram(state, verify === 'oll' ? 'oll' : 'full');
}

export const slugOf = (set: string) => SET_SLUGS[set as keyof typeof SET_SLUGS] ?? set.toLowerCase();

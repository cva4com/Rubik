/** Hình trải phẳng của cube NxN dạng SVG (T15), dùng màu CSS `--cube-*`. */
import { FACE_ORDER, type CubeModel } from '../cube/model';

const NAMES = ['white', 'red', 'green', 'yellow', 'orange', 'blue'];
/** Vị trí từng mặt (cột, hàng) trên sơ đồ chữ thập: U ở trên, L F R B ở giữa, D ở dưới. */
const POS: Record<string, [number, number]> = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };

export function cubeNetSvg(cube: CubeModel): string {
  const n = cube.n;
  const cell = 12;
  const gap = 4;
  const face = n * cell;
  const f = cube.facelets();
  let out = '';
  FACE_ORDER.forEach((name, fi) => {
    const [cx, cy] = POS[name];
    const ox = cx * (face + gap);
    const oy = cy * (face + gap);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const color = NAMES[f[fi * n * n + r * n + c]];
        out += `<rect x="${ox + c * cell}" y="${oy + r * cell}" width="${cell - 1}" height="${cell - 1}" rx="2" fill="var(--cube-${color})"/>`;
      }
  });
  const w = 4 * face + 3 * gap;
  const h = 3 * face + 2 * gap;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
}

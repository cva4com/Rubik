/**
 * Hình minh họa case sinh tự động từ trạng thái cube (T17), dạng SVG chuỗi để dùng cả khi build và trên trình duyệt.
 * - `topDiagram`: nhìn từ trên xuống, có dải màu 4 cạnh (OLL, PLL, CLL).
 * - `isoDiagram`: hình 3 mặt U F R (F2L, hướng dẫn).
 * Màu theo cách cầm "vàng trên": mặt U (màu 0 của mô hình) hiển thị vàng, mặt D hiển thị trắng.
 */
import type { CubeModel } from '../cube/model';

const YELLOW_TOP = ['yellow', 'red', 'green', 'white', 'orange', 'blue'];
const fill = (c: number) => `var(--cube-${YELLOW_TOP[c]})`;
const GRAY = '#4a4a57';

/** mode 'oll': chỉ tô ô mang màu mặt trên (vàng), còn lại xám; 'full': đủ màu. */
export function topDiagram(cube: CubeModel, mode: 'oll' | 'full' = 'full'): string {
  const n = cube.n;
  const f = cube.facelets();
  const at = (face: number, r: number, c: number) => f[face * n * n + r * n + c];
  const color = (c: number) => (mode === 'oll' ? (c === 0 ? fill(0) : GRAY) : fill(c));
  const cell = 20;
  const strip = 8;
  const gap = 3;
  const o = strip + gap;
  const size = n * cell + 2 * o;
  let out = `<rect x="0" y="0" width="${size}" height="${size}" rx="10" fill="var(--cube-core)"/>`;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      out += `<rect x="${o + c * cell + 1.5}" y="${o + r * cell + 1.5}" width="${cell - 3}" height="${cell - 3}" rx="3" fill="${color(at(0, r, c))}"/>`;
  for (let i = 0; i < n; i++) {
    const pos = o + i * cell + 2.5;
    const len = cell - 5;
    // F (dưới): hàng 0, trái → phải
    out += `<rect x="${pos}" y="${size - strip - 1}" width="${len}" height="${strip - 2}" rx="2" fill="${color(at(2, 0, i))}"/>`;
    // B (trên): hàng 0 của B đọc từ phải sang trái khi nhìn từ trên
    out += `<rect x="${pos}" y="1" width="${len}" height="${strip - 2}" rx="2" fill="${color(at(5, 0, n - 1 - i))}"/>`;
    // L (trái): hàng 0 của L, từ sau ra trước = trên xuống dưới
    out += `<rect x="1" y="${pos}" width="${strip - 2}" height="${len}" rx="2" fill="${color(at(4, 0, i))}"/>`;
    // R (phải): hàng 0 của R bắt đầu từ trước → đảo
    out += `<rect x="${size - strip - 1}" y="${pos}" width="${strip - 2}" height="${len}" rx="2" fill="${color(at(1, 0, n - 1 - i))}"/>`;
  }
  return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${out}</svg>`;
}

/** Hình 3 mặt U, F, R theo phép chiếu isometric. */
export function isoDiagram(cube: CubeModel): string {
  const n = cube.n;
  const f = cube.facelets();
  const at = (face: number, r: number, c: number) => f[face * n * n + r * n + c];
  const S = 60 / n;
  const cx = 75;
  const cy = 72;
  // Toạ độ trên khối [0,n]^3: x sang phải, y sâu vào trong, z lên trên
  const P = (x: number, y: number, z: number) =>
    `${(cx + (x - y) * 0.866 * S).toFixed(1)},${(cy - n * S * 0.5 + (x + y) * 0.5 * S - z * S + n * S * 0.5).toFixed(1)}`;
  let out = '';
  const quad = (a: number[][], color: string) =>
    (out += `<polygon points="${a.map((p) => P(p[0], p[1], p[2])).join(' ')}" fill="${color}" stroke="var(--cube-core)" stroke-width="${(S * 0.09).toFixed(2)}" stroke-linejoin="round"/>`);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      // U: hàng r (sau → trước) = y từ 0..n, cột c trái → phải = x
      quad(
        [
          [c, r, n],
          [c + 1, r, n],
          [c + 1, r + 1, n],
          [c, r + 1, n],
        ],
        fill(at(0, r, c)),
      );
      // F: mặt y = n, hàng r từ trên xuống, cột c trái → phải
      quad(
        [
          [c, n, n - r],
          [c + 1, n, n - r],
          [c + 1, n, n - r - 1],
          [c, n, n - r - 1],
        ],
        fill(at(2, r, c)),
      );
      // R: mặt x = n, cột c từ trước ra sau
      quad(
        [
          [n, n - c, n - r],
          [n, n - c - 1, n - r],
          [n, n - c - 1, n - r - 1],
          [n, n - c, n - r - 1],
        ],
        fill(at(1, r, c)),
      );
    }
  return `<svg viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${out}</svg>`;
}

/**
 * Suy ra nước xoay từ thao tác kéo trên một sticker (T12). Hàm thuần, không phụ thuộc Three.js:
 * `project` đổi một điểm (toạ độ nhân đôi của mô hình) sang pixel trên màn hình (y hướng xuống).
 *
 * Cách làm: trên mặt có pháp tuyến n, thử hai trục nằm trong mặt; chọn trục mà hình chiếu lên màn hình
 * cùng phương nhất với hướng kéo. Hướng kéo trong không gian là v = ±trục đó. Xoay quanh a = n × v
 * (+90°) đưa điểm trên mặt đi theo hướng v, tức là đi theo tay người dùng.
 */
import type { Axis, Move, Vec3 } from './model';

export interface ScreenPoint {
  x: number;
  y: number;
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const UNIT: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

export function pickTurn(
  sticker: { pos: Vec3; normal: Vec3 },
  drag: ScreenPoint,
  project: (p: Vec3) => ScreenPoint,
): Move | null {
  const len = Math.hypot(drag.x, drag.y);
  if (len === 0) return null;
  const dx = drag.x / len;
  const dy = drag.y / len;
  const p: Vec3 = [0, 1, 2].map((k) => sticker.pos[k] + sticker.normal[k]) as Vec3;
  const p0 = project(p);
  let best: { t: Vec3; score: number } | null = null;
  for (const t of UNIT) {
    if (t[0] * sticker.normal[0] + t[1] * sticker.normal[1] + t[2] * sticker.normal[2] !== 0) continue;
    const p1 = project([p[0] + t[0], p[1] + t[1], p[2] + t[2]]);
    const sx = p1.x - p0.x;
    const sy = p1.y - p0.y;
    const sl = Math.hypot(sx, sy);
    if (sl < 1e-9) continue;
    const score = (sx * dx + sy * dy) / sl;
    if (!best || Math.abs(score) > Math.abs(best.score)) best = { t, score };
  }
  if (!best) return null;
  const sign = best.score >= 0 ? 1 : -1;
  const v: Vec3 = best.t.map((c) => c * sign) as Vec3;
  const a = cross(sticker.normal, v);
  const axis = a.findIndex((c) => c !== 0) as Axis;
  return { axis, layers: [sticker.pos[axis]], turns: a[axis] > 0 ? 1 : -1 };
}

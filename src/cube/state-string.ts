/**
 * Lưu / mở trạng thái cube bằng chuỗi ngắn, an toàn cho URL (T11, dùng cho nút Chia sẻ ở T13).
 * Dạng: "<n>-<dữ liệu>"; mỗi ký tự base36 chứa màu của 2 ô (6 × 6 = 36). 3x3 → 29 ký tự, 7x7 → 149.
 */
import { CubeModel } from './model';

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

export function encodeState(cube: CubeModel): string {
  const f = cube.facelets();
  let s = '';
  for (let i = 0; i < f.length; i += 2) s += DIGITS[f[i] * 6 + f[i + 1]];
  return `${cube.n}-${s}`;
}

/** Ném lỗi nếu chuỗi sai định dạng hoặc số ô mỗi màu không đúng. */
export function decodeState(text: string): CubeModel {
  const m = /^([2-7])-([0-9a-z]+)$/.exec(text.trim());
  if (!m) throw new Error('Chuỗi trạng thái không hợp lệ');
  const n = Number(m[1]);
  const data = m[2];
  if (data.length * 2 !== 6 * n * n) throw new Error('Chuỗi trạng thái không khớp kích thước cube');
  const f = new Uint8Array(6 * n * n);
  for (let i = 0; i < data.length; i++) {
    const v = DIGITS.indexOf(data[i]);
    f[2 * i] = Math.floor(v / 6);
    f[2 * i + 1] = v % 6;
  }
  return new CubeModel(n, f);
}

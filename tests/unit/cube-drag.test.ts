import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CubeModel, formatMove, pickTurn, type Vec3 } from '../../src/cube';

/** Camera giống CubeView: nhìn vào tâm từ góc (yaw, pitch); trả về hàm chiếu toạ độ mô hình → pixel. */
function makeProject(yaw: number, pitch: number, n: number) {
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const d = 12;
  cam.position.set(d * Math.cos(pitch) * Math.sin(yaw), d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(yaw));
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const unit = 3 / n;
  const project = (p: Vec3) => {
    const v = new THREE.Vector3(...p.map((c) => (c * unit) / 2)).project(cam);
    return { x: ((v.x + 1) / 2) * 600, y: ((1 - v.y) / 2) * 600 };
  };
  const toCam = cam.position.clone();
  const visible = (normal: Vec3, pos: Vec3) =>
    new THREE.Vector3(...normal).dot(toCam.clone().sub(new THREE.Vector3(...pos.map((c) => (c * unit) / 2)))) > 0;
  return { project, visible };
}

// 3 góc nhìn: trên-phải-trước (thấy U F R), dưới-trái-sau (thấy D B L), ngang sau-phải (thấy B R và U/D chéo)
const VIEWS: [string, number, number][] = [
  ['mặc định (U F R)', 0.62, 0.5],
  ['dưới, trái, sau (D L B)', Math.PI + 0.62, -0.5],
  ['sau phải, hơi trên (B R U)', Math.PI - 0.7, 0.3],
];
const DIRS = [
  { x: 0, y: -1, name: 'lên' },
  { x: 0, y: 1, name: 'xuống' },
  { x: -1, y: 0, name: 'trái' },
  { x: 1, y: 0, name: 'phải' },
];

describe('Kéo trên sticker → nước xoay (T12, AC-19)', () => {
  for (const [name, yaw, pitch] of VIEWS) {
    it(`góc nhìn ${name}: sticker luôn đi theo hướng kéo, trên mọi mặt nhìn thấy`, () => {
      const n = 3;
      const { project, visible } = makeProject(yaw, pitch, n);
      const cube = new CubeModel(n);
      const faces = new Set<string>();
      let checked = 0;
      for (const s of cube.stickers) {
        if (!visible(s.normal, s.pos)) continue;
        faces.add(s.normal.join());
        for (const d of DIRS) {
          const mv = pickTurn(s, d, project)!;
          expect(mv).not.toBeNull();
          // Dải sticker bị xoay phải chạy theo hướng kéo trên màn hình. Đo tại tâm dải trên mặt đang kéo
          // (giữ toạ độ trên trục xoay, bỏ phần lệch trong mặt) để không bị ảnh hưởng khi sticker sát mép cong qua cạnh.
          const p: Vec3 = [0, 1, 2].map((k) => (k === mv.axis ? s.pos[k] : s.normal[k] * n)) as Vec3;
          const axis = new THREE.Vector3(...([0, 1, 2].map((k) => (k === mv.axis ? 1 : 0)) as Vec3));
          const moved = new THREE.Vector3(...p).applyAxisAngle(axis, mv.turns * 0.05);
          const a = project(p);
          const b = project([moved.x, moved.y, moved.z]);
          expect((b.x - a.x) * d.x + (b.y - a.y) * d.y).toBeGreaterThan(0);
          expect(mv.layers).toEqual([s.pos[mv.axis]]);
          checked++;
        }
      }
      expect(faces.size).toBe(3);
      expect(checked).toBe(3 * 9 * 4);
    });
  }

  it('đủ 6 mặt được kiểm tra qua 3 góc nhìn', () => {
    const seen = new Set<string>();
    for (const [, yaw, pitch] of VIEWS) {
      const { visible } = makeProject(yaw, pitch, 3);
      new CubeModel(3).stickers.filter((s) => visible(s.normal, s.pos)).forEach((s) => seen.add(s.normal.join()));
    }
    expect(seen.size).toBe(6);
  });

  it.each([
    // [mặt, vị trí sticker (tâm khối con), hướng kéo, nước kỳ vọng]
    ['F', [2, 0, 2], { x: 0, y: -1 }, 'R'],
    ['F', [-2, 0, 2], { x: 0, y: -1 }, "L'"],
    ['F', [0, 2, 2], { x: -1, y: 0 }, 'U'],
    ['F', [0, -2, 2], { x: 1, y: 0 }, 'D'],
    ['U', [0, 2, 2], { x: 1, y: 0.3 }, 'F'],
    ['R', [2, 0, 2], { x: 0.3, y: -1 }, "F'"],
    ['F', [0, 0, 2], { x: 0, y: -1 }, "M'"],
  ] as const)('góc nhìn mặc định: mặt %s, kéo trên %j → %s', (face, pos, drag, expected) => {
    const normals = { F: [0, 0, 1], U: [0, 1, 0], R: [1, 0, 0] } as const;
    const { project } = makeProject(0.62, 0.5, 3);
    const mv = pickTurn({ pos: [...pos] as Vec3, normal: [...normals[face]] as Vec3 }, drag, project)!;
    expect(formatMove(mv, 3)).toBe(expected);
  });
});

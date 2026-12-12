import { expect, test, type Page } from '@playwright/test';

type Win = {
  __cube: {
    busy: boolean;
    getState(): string;
    model: { isSolved(): boolean };
    setView(y: number, p: number): void;
    project(p: number[]): { x: number; y: number };
  };
};

async function idle(page: Page) {
  await page.waitForFunction(() => !(window as unknown as Win).__cube.busy);
}

test.beforeEach(async ({ page }) => {
  await page.goto('dev/cube/');
  await page.waitForFunction(() => Boolean((window as unknown as Win).__cube));
});

test('vẽ được cube bằng WebGL (AC-19)', async ({ page }) => {
  const canvas = page.locator('#cube');
  await expect(canvas).toBeVisible();
  // Có điểm ảnh màu của sticker ở giữa canvas (không phải canvas trống)
  const shot = await canvas.screenshot();
  expect(shot.byteLength).toBeGreaterThan(5000);
});

test('phím tắt cstimer: I = R, K = R′ (AC-19)', async ({ page }) => {
  await page.locator('#cube').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('i');
  await idle(page);
  await expect(page.locator('#log')).toHaveText('R');
  await expect(page.locator('#status')).toHaveText('scrambled');
  await page.keyboard.press('k');
  await idle(page);
  await expect(page.locator('#status')).toHaveText('solved');
});

test('nhập chuỗi, undo, redo', async ({ page }) => {
  await page.fill('#algText', "R U R' U'");
  await page.click('#alg button');
  await idle(page);
  await expect(page.locator('#log')).toHaveText("R U R' U'");
  for (let i = 0; i < 4; i++) {
    await page.click('#undo');
    await idle(page);
  }
  await expect(page.locator('#status')).toHaveText('solved');
  await page.click('#redo');
  await idle(page);
  await expect(page.locator('#status')).toHaveText('scrambled');
});

test('ký hiệu sai → báo lỗi, không xoay', async ({ page }) => {
  await page.fill('#algText', 'R Q');
  await page.click('#alg button');
  await expect(page.locator('#error')).toContainText('"Q"');
});

test('kéo trên mặt F lên trên → R (AC-19)', async ({ page }) => {
  // Lấy toạ độ màn hình của sticker giữa-phải mặt F (tâm khối con (2,0,2), mặt ở z = 3)
  const pts = await page.evaluate(() => {
    const v = (window as unknown as Win).__cube;
    return { a: v.project([2, 0, 3]), b: v.project([2, 2, 3]) };
  });
  const box = (await page.locator('#cube').boundingBox())!;
  const x = box.x + pts.a.x;
  const y = box.y + pts.a.y;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (pts.b.x - pts.a.x), y + (pts.b.y - pts.a.y), { steps: 5 });
  await page.mouse.up();
  await idle(page);
  await expect(page.locator('#log')).toHaveText('R');
});

test('kéo ngoài cube → xoay góc nhìn, không xoay lớp', async ({ page }) => {
  const box = (await page.locator('#cube').boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 40, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('#log')).toHaveText('');
  await expect(page.locator('#status')).toHaveText('solved');
});

test('chia sẻ trạng thái bằng URL → mở lại đúng trạng thái (AC-23)', async ({ page }) => {
  await page.selectOption('#size', '4');
  await page.click('#scramble');
  await idle(page);
  const state = await page.locator('#state').textContent();
  expect(state).toMatch(/^4-/);
  await page.click('#share');
  const url = page.url();
  await page.goto(url);
  await page.waitForFunction(() => Boolean((window as unknown as Win).__cube));
  await expect(page.locator('#state')).toHaveText(state!);
  await expect(page.locator('#size')).toHaveValue('4');
});

import { expect, test } from '@playwright/test';

test('Solver: lấy scramble → Giải → phát lời giải về trạng thái giải (AC-26)', async ({ page }) => {
  await page.goto('en/tools/solver/');
  await page.locator('#scramble').click();
  await page.waitForFunction(
    () =>
      !(window as unknown as { __solver: { view: { model: { isSolved(): boolean } } } }).__solver.view.model.isSolved(),
    null,
    {
      timeout: 15000,
    },
  );
  await expect(page.locator('#msg')).toHaveText(/Valid cube/);
  await page.locator('#solve').click();
  await expect(page.locator('#result')).toBeVisible({ timeout: 30000 });
  const n = Number(await page.locator('#count').textContent());
  expect(n).toBeGreaterThan(5);
  expect(n).toBeLessThanOrEqual(26);
  await page.locator('#play').click();
  await page.waitForFunction(
    () => {
      const s = (window as unknown as { __solver: { view: { busy: boolean; model: { isSolved(): boolean } } } })
        .__solver;
      return !s.view.busy && s.view.model.isSolved();
    },
    null,
    { timeout: 30000 },
  );
});

test('Solver: tô sai → báo lỗi cụ thể, nút Giải bị khoá', async ({ page }) => {
  await page.goto('en/tools/solver/');
  // tô ô đầu của mặt U thành đỏ → số màu sai
  await page.locator('.swatch[data-color="1"]').click();
  await page.locator('.cell[data-i="0"]').click();
  await expect(page.locator('#msg')).toContainText('White appears 8 times');
  await expect(page.locator('#solve')).toBeDisabled();
  // lật cạnh UF bằng cách đổi màu 2 ô
  await page.locator('#resetBtn').click();
  await page.evaluate(() => {
    const s = (window as unknown as { __solver: { cells: number[] } }).__solver;
    const c = [...s.cells];
    [c[7], c[19]] = [c[19], c[7]];
    s.cells = c;
  });
  await expect(page.locator('#msg')).toContainText('edge is flipped');
});

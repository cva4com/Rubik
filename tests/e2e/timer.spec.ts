import { expect, test, type Page } from '@playwright/test';

async function solveOnce(page: Page, ms: number) {
  await page.keyboard.down('Space');
  await page.waitForTimeout(450);
  await page.keyboard.up('Space');
  await expect(page.locator('#pad')).toHaveAttribute('data-state', 'running');
  await page.waitForTimeout(ms);
  await page.keyboard.press('KeyA'); // bấm bất kỳ phím nào để dừng; nhả phím → về trạng thái chờ
  await expect(page.locator('#pad')).toHaveAttribute('data-state', 'idle');
}

test.beforeEach(async ({ page }) => {
  await page.goto('en/timer/');
  await page.waitForFunction(() => Boolean((window as unknown as { __timer: unknown }).__timer));
  // tắt inspection cho test nhanh
  await page.locator('#optInspection').click();
  await expect(page.locator('#optInspection')).toHaveAttribute('aria-pressed', 'false');
});

test('giữ Space, thả, chạy, bấm dừng → có một lượt trong danh sách (AC-24)', async ({ page }) => {
  await expect(page.locator('#scramble')).toHaveText(/^[URFDLBxyz'2 wM]+$/, { timeout: 15000 });
  await solveOnce(page, 700);
  await expect(page.locator('#list li')).toHaveCount(1);
  await expect(page.locator('#sCount')).toHaveText('1');
  await expect(page.locator('#sBest')).not.toHaveText('–');
});

test('+2 và DNF đổi hiển thị và thống kê; xoá lượt', async ({ page }) => {
  await solveOnce(page, 600);
  await page.locator('#list li button[data-action="plus2"]').click();
  await expect(page.locator('#list li .t')).toContainText('+');
  await page.locator('#list li button[data-action="dnf"]').click();
  await expect(page.locator('#list li .t')).toHaveText('DNF');
  await expect(page.locator('#sBest')).toHaveText('–');
  await page.locator('#list li button[data-action="del"]').click();
  await expect(page.locator('#list li')).toHaveCount(0);
});

test('inspection: Space → đếm ngược 15 → giữ và thả để giải', async ({ page }) => {
  await page.locator('#optInspection').click(); // bật lại
  await page.keyboard.down('Space');
  await page.waitForTimeout(450);
  await page.keyboard.up('Space');
  await expect(page.locator('#pad')).toHaveAttribute('data-state', 'inspecting');
  await expect(page.locator('#time')).toHaveText(/^1[45]$/);
  await page.keyboard.down('Space');
  await page.waitForTimeout(450);
  await page.keyboard.up('Space');
  await expect(page.locator('#pad')).toHaveAttribute('data-state', 'running');
});

test('dữ liệu còn sau khi tải lại; xoá dữ liệu cần bấm 2 lần', async ({ page }) => {
  await solveOnce(page, 500);
  await page.reload();
  await expect(page.locator('#sCount')).toHaveText('1');
  await page.locator('#clear').click();
  await expect(page.locator('#sCount')).toHaveText('1');
  await page.locator('#clear').click();
  await expect(page.locator('#sCount')).toHaveText('0');
});

test('xuất JSON rồi nhập lại vào máy trống', async ({ page }) => {
  await solveOnce(page, 500);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#exportJson').click()]);
  const path = await dl.path();
  await page.locator('#clear').click();
  await page.locator('#clear').click();
  await expect(page.locator('#sCount')).toHaveText('0');
  await page.locator('#importFile').setInputFiles(path);
  await expect(page.locator('#sCount')).toHaveText('1');
});

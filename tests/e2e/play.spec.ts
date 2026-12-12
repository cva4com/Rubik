import { expect, test } from '@playwright/test';

type Win = {
  __play: {
    phase: string;
    solve(): void;
    view: { busy: boolean; getState(): string; model: { isSolved(): boolean }; size: number };
  };
};

test.beforeEach(async ({ page }) => {
  await page.goto('en/play/');
  await page.waitForFunction(() => Boolean((window as unknown as Win).__play));
});

test('Scramble → xoay → giải xong → hiện thời gian và số bước (AC-20, AC-21)', async ({ page }) => {
  await page.locator('#bScramble').click();
  await expect(page.locator('#scramble')).toHaveText(/^[URFDLBxyz'2 wM]+$/, { timeout: 15000 });
  expect(await page.evaluate(() => (window as unknown as Win).__play.view.model.isSolved())).toBe(false);
  await page.evaluate(() => (window as unknown as Win).__play.solve());
  await expect(page.locator('#solved')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#solvedStats')).toContainText('TPS');
  await expect(page.locator('#moves')).not.toHaveText('0');
  expect(await page.evaluate(() => (window as unknown as Win).__play.phase)).toBe('solved');
});

test('đổi kích thước, Reset, Undo / Redo', async ({ page }) => {
  await page.locator('[data-size="4"]').click();
  expect(await page.evaluate(() => (window as unknown as Win).__play.view.size)).toBe(4);
  await page.locator('#bScramble').click();
  await expect(page.locator('#scramble')).toHaveText(/\w/, { timeout: 15000 });
  await page.locator('#bReset').click();
  expect(await page.evaluate(() => (window as unknown as Win).__play.view.model.isSolved())).toBe(true);
  await page.locator('#cube').click({ position: { x: 40, y: 300 } });
  await page.keyboard.press('i');
  await page.waitForFunction(() => !(window as unknown as Win).__play.view.busy);
  expect(await page.evaluate(() => (window as unknown as Win).__play.view.model.isSolved())).toBe(false);
  await page.locator('#bUndo').click();
  await page.waitForFunction(() => !(window as unknown as Win).__play.view.busy);
  expect(await page.evaluate(() => (window as unknown as Win).__play.view.model.isSolved())).toBe(true);
});

test('Chia sẻ: URL có state, mở lại đúng trạng thái (AC-22)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('[data-size="3"]').click();
  await page.locator('#bScramble').click();
  await expect(page.locator('#scramble')).toHaveText(/\w/, { timeout: 15000 });
  const state = await page.evaluate(() => (window as unknown as Win).__play.view.getState());
  await page.locator('#bShare').click();
  await expect(page.locator('#shareMsg')).not.toHaveText('');
  expect(page.url()).toContain(`state=${state}`);
  await page.goto(page.url());
  await page.waitForFunction(() => Boolean((window as unknown as Win).__play));
  expect(await page.evaluate(() => (window as unknown as Win).__play.view.getState())).toBe(state);
});

test('không có WebGL → thông báo thân thiện, không trắng trang (AC-23)', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/.test(type)) return null;
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest) as never;
    } as typeof orig;
  });
  await page.goto('en/play/');
  await expect(page.locator('#nogl')).toBeVisible();
  await expect(page.locator('#nogl a')).toHaveAttribute('href', /\/en\/timer\/$/);
  await ctx.close();
});

test('khớp mobile 390px, không tràn ngang (AC-5)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('en/play/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

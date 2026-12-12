import { expect, test } from '@playwright/test';

test('trang scramble: sinh scramble 3×3 và vẽ hình trải phẳng (AC-25)', async ({ page }) => {
  await page.goto('en/tools/scramble/');
  await expect(page.locator('#text')).toHaveText(/^[URFDLBxyz'2 wM]+$/, { timeout: 15000 });
  await expect(page.locator('#diagram svg rect')).toHaveCount(54);
});

test('đổi sang 5×5 và Pyraminx', async ({ page }) => {
  await page.goto('en/tools/scramble/');
  await page.getByRole('button', { name: '5×5' }).click();
  await expect(page.locator('#diagram svg rect')).toHaveCount(150, { timeout: 15000 });
  await page.getByRole('button', { name: 'Pyraminx' }).click();
  await expect(page.locator('#text')).toHaveText(/[ULRB]/, { timeout: 15000 });
  await expect(page.locator('#diagram twisty-player')).toBeAttached({ timeout: 15000 });
});

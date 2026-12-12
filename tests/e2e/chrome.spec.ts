import { expect, test } from '@playwright/test';

test.describe('theme (AC-3)', () => {
  test.use({ colorScheme: 'light' });

  test('nút đổi theme, nhớ lựa chọn sau khi tải lại', async ({ page }) => {
    await page.goto('en/');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
    await page.locator('[data-theme-toggle]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('chưa chọn → theo hệ điều hành', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('en/');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(7, 7, 11)');
  });
});

test('đổi ngôn ngữ giữ đúng trang (AC-8)', async ({ page }) => {
  await page.goto('vi/');
  await page.locator('.lang summary').click();
  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\/Rubik\/de\/$/);
});

test('không có Login / Đăng ký (AC-2)', async ({ page }) => {
  await page.goto('en/');
  const text = (await page.locator('body').innerText()).toLowerCase();
  expect(text).not.toMatch(/log ?in|sign ?up|register|đăng nhập|đăng ký/);
});

test('mobile 390px: không tràn ngang, menu mở được (AC-5)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('en/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.locator('.menu summary').click();
  await expect(page.getByRole('link', { name: 'Play 3D' })).toBeVisible();
});

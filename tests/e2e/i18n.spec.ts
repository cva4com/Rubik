import { expect, test } from '@playwright/test';

test.describe('chuyển hướng ngôn ngữ ở trang gốc (AC-7)', () => {
  test.describe('trình duyệt tiếng Nhật', () => {
    test.use({ locale: 'ja-JP' });
    test('→ /ja/', async ({ page }) => {
      await page.goto('./');
      await expect(page).toHaveURL(/\/Rubik\/ja\/$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    });
  });

  test.describe('ngôn ngữ không hỗ trợ (Thụy Điển)', () => {
    test.use({ locale: 'sv-SE' });
    test('→ /en/', async ({ page }) => {
      await page.goto('./');
      await expect(page).toHaveURL(/\/Rubik\/en\/$/);
    });
  });

  test('nhớ ngôn ngữ người xem đã chọn', async ({ page }) => {
    await page.goto('en/');
    await page.locator('.lang summary').click();
    await page.getByRole('link', { name: 'Tiếng Việt' }).click();
    await expect(page).toHaveURL(/\/Rubik\/vi\/$/);
    await page.goto('./');
    await expect(page).toHaveURL(/\/Rubik\/vi\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Xoay. Giải.');
  });
});

test('mỗi trang có lang và hreflang tới đủ 18 bản dịch (AC-10)', async ({ page }) => {
  await page.goto('pt-br/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(19); // 18 + x-default
  await expect(page.locator('link[hreflang="zh-TW"]')).toHaveAttribute(
    'href',
    'https://cva4com.github.io/Rubik/zh-tw/',
  );
});

test('không có Login / Đăng nhập (AC-2)', async ({ page }) => {
  await page.goto('en/');
  await expect(page.getByText(/log ?in|sign ?in|đăng nhập/i)).toHaveCount(0);
});

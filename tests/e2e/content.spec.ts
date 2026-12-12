import { expect, test } from '@playwright/test';

test('Video: không tải iframe trước khi bấm, bấm mới tải youtube-nocookie (AC-30)', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('en/videos/');
  await expect(page.locator('.lite')).toHaveCount(19);
  expect(await page.locator('iframe').count()).toBe(0);
  expect(requests.some((u) => /youtube(-nocookie)?\.com\/embed/.test(u))).toBe(false);
  await page.locator('.lite .play').first().click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
});

test('Video: lọc theo chủ đề', async ({ page }) => {
  await page.goto('en/videos/');
  await page.getByRole('button', { name: 'Records' }).click();
  await expect(page.locator('.grid .card:not([hidden])')).toHaveCount(2);
});

test('Thư viện ảnh: lightbox mở, chuyển ảnh, ghi giấy phép (AC-31)', async ({ page }) => {
  await page.goto('vi/gallery/');
  await expect(page.locator('.thumb')).toHaveCount(30);
  await expect(page.locator('.thumb picture source[type="image/avif"]').first()).toBeAttached();
  await page.locator('.thumb').first().click();
  await expect(page.locator('#lightbox')).toBeVisible();
  const first = await page.locator('#lbCap').textContent();
  await page.locator('#lbNext').click();
  await expect(page.locator('#lbCap')).not.toHaveText(first!);
  await expect(page.locator('#lbCap')).toContainText('Rubik A4');
});

test('Bài báo: danh sách, thẻ, chi tiết, thời gian đọc, RSS (AC-29)', async ({ page, request }) => {
  await page.goto('en/articles/');
  await expect(page.locator('.post')).toHaveCount(9);
  await expect(page.locator('.pager')).toContainText('1/2');
  await page.locator('.tags a', { hasText: 'math' }).click();
  await expect(page).toHaveURL(/\/articles\/tag\/math\/$/);
  await page.locator('.post a').first().click();
  await expect(page.locator('.article h1')).toBeVisible();
  await expect(page.locator('.article > .meta')).toContainText('min read');
  const rss = await request.get('vi/blog/rss.xml');
  expect(rss.ok()).toBe(true);
  const xml = await rss.text();
  expect(xml).toContain('<language>vi</language>');
  expect(xml.match(/<item>/g)).toHaveLength(10);
});

test('Hướng dẫn: đánh dấu đã học, tiến độ còn sau khi tải lại (AC-18)', async ({ page }) => {
  await page.goto('vi/guides/3x3-beginner/02-cross/');
  await page.locator('#learn').click();
  await expect(page.locator('#learn')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#learn')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.toc a.done')).toHaveCount(1);
  await page.goto('vi/guides/');
  await expect(page.locator('.card[data-puzzle="3x3"] [data-progress]').first()).toContainText('%');
});

test('AlgPlayer: phát công thức tới cuối (AC-16)', async ({ page }) => {
  await page.goto('en/guides/3x3-beginner/06-yellow-face/');
  const player = page.locator('.alg-player').first();
  await player.scrollIntoViewIfNeeded();
  await player.locator('[data-act="end"]').click();
  await expect(player.locator('[data-status]')).toHaveText('Move 7 of 7');
  await player.locator('[data-act="back"]').click();
  await expect(player.locator('[data-status]')).toHaveText('Move 6 of 7');
});

test('Thư viện thuật toán: đánh dấu đã thuộc và Trainer (AC-27)', async ({ page }) => {
  await page.goto('en/algorithms/pll/');
  await expect(page.locator('#cards .card')).toHaveCount(21);
  await page.locator('#cards .card .learn').first().click();
  await expect(page.locator('#learnedCount')).toHaveText('1');
  await page.locator('#onlyUnlearned').click();
  await expect(page.locator('#cards .card:not([hidden])')).toHaveCount(20);
  await page.locator('#openTrainer').click();
  await expect(page.locator('#trainer')).toBeVisible();
  await expect(page.locator('#poolSize')).toHaveText('20');
  await page.locator('#tReveal').click();
  await expect(page.locator('#tAlg')).toBeVisible();
});

test('Giới thiệu: bảng kỷ lục có nguồn (AC-28)', async ({ page }) => {
  await page.goto('en/about/');
  await expect(page.locator('[data-record="333-single"]')).toContainText('2.51');
  await expect(page.locator('tbody a[href^="https://"]').first()).toBeAttached();
});

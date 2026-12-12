import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
const BASE = process.env.BASE_PATH ?? '/Rubik';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}${BASE}/`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Cho phép dùng Chromium có sẵn trên máy (không tải được trình duyệt của Playwright).
        launchOptions: {
          ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
          // WebGL bằng phần mềm (SwiftShader) cho máy CI không có GPU — cần cho test cube 3D.
          args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        },
      },
    },
  ],
  webServer: {
    command: `npx tsx scripts/serve-dist.ts --port ${PORT}`,
    url: `http://localhost:${PORT}${BASE}/en/`,
    reuseExistingServer: !process.env.CI,
  },
});

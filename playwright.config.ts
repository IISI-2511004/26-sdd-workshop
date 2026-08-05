import { defineConfig, devices } from '@playwright/test'

/**
 * E2E 驗收設定。
 *
 * D7「你測的 ≠ 你出貨的」（docs/03-sd-design.md §7）：
 * webServer 一律先 `npm run build` 再 `npm run preview`，
 * 驗收永遠跑在 dist/ 出貨產物上，不跑 dev server（落差 G1）。
 */
const PORT = 4173
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // NFR-08（Chrome / Edge 最新兩版）於階段 6 啟用下列兩個 channel project；
    // 階段 3.5 僅用內建 Chromium，避免紅燈骨架因本機未安裝特定瀏覽器而無法執行。
    // { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    // { name: 'msedge', use: { ...devices['Desktop Edge'],   channel: 'msedge' } },
  ],

  webServer: {
    command: 'npm run build && npm run preview',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})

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

  /**
   * 預設只跑內建 Chromium。
   *
   * NFR-08 要求於 Chrome 與 Edge 各驗一次，但那兩個 project 依賴本機實際安裝的
   * 瀏覽器 —— 若無條件列入，未安裝 Chrome 的機器連 AC 驗收都跑不起來。
   * 故以環境變數閘門，階段 6 量測時明確開啟：
   *   PowerShell:  $env:NFR_BROWSERS=1; npx playwright test
   *   bash:        NFR_BROWSERS=1 npx playwright test
   */
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(process.env.NFR_BROWSERS
      ? [
          { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
          { name: 'msedge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
        ]
      : []),
  ],

  webServer: {
    command: 'npm run build && npm run preview',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})

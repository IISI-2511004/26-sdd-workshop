/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    // 單元測試預設跑 node 環境；需要 DOM 的元件測試於檔案頂端加
    // `// @vitest-environment jsdom` 逐檔切換（見 03-sd-design.md §7.2）
    environment: 'node',
    include: ['tests/unit/**/*.spec.ts', 'tests/component/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reportsDirectory: 'coverage',
      include: ['src/**/*.{ts,vue}'],
      // NFR-07：領域與持久化層 100%、整體 70%；未達門檻即失敗（不靠人工檢查）
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,
        'src/domain/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
        'src/storage/**': { lines: 100, functions: 100, branches: 100, statements: 100 },
      },
    },
  },
})

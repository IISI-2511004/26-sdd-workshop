// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import App from '@/App.vue'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T08 色票與版面骨架。
 *
 * 分層界線（04-dev-plan.md §6.1）：本檔**不得**斷言像素尺寸或 computed color。
 * jsdom 無版面引擎（getBoundingClientRect 恆回 0），也不解析 CSS 自訂屬性，
 * 那類斷言不論實作對錯都會通過（落差 G3）。實際尺寸與色票由 E2E 的
 * AC-06 以 boundingBox() 與 getComputedStyle() 驗證。
 * 此處只驗：DOM 結構、data-theme 屬性同步、以及 CSS 檔內容字串。
 */

class FakeStorage implements Storage {
  private map = new Map<string, string>()
  get length(): number {
    return this.map.size
  }
  clear(): void {
    this.map.clear()
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
}

const readCss = (name: string): string =>
  readFileSync(resolve(process.cwd(), 'src/styles', name), 'utf-8')

beforeEach(() => {
  useSchedule().__resetForTest(new FakeStorage())
  document.documentElement.removeAttribute('data-theme')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('T08 版面骨架', () => {
  it('案例 3：渲染側邊欄與主區兩個區塊', () => {
    const wrapper = mount(App)
    expect(wrapper.find('[data-testid="app"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sidebar"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="main-area"]').exists()).toBe(true)
  })

  it('掛載時執行 loadState()，側邊欄可取得 seed 出的 7 個種類', () => {
    mount(App)
    expect(useSchedule().state.categories).toHaveLength(7)
  })
})

describe('T08 主題同步', () => {
  it('案例 1：掛載後 documentElement 的 data-theme 為 dark（預設）', () => {
    mount(App)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('案例 2：setTheme 後 data-theme 同步，且不重新掛載元件（SD §6.5 純 CSS 重繪）', async () => {
    // 外審 finding F4：本案例原本寫成
    //   const spy = vi.fn(); spy(wrapper.vm); expect(wrapper.vm).toBe(spy.mock.calls[0][0])
    // —— 測試自己把 wrapper.vm 放進 spy 再拿出來比對，是同一個值自己比自己，
    // **不論主題切換有無造成重新掛載都會通過**，是不折不扣的假斷言。
    // 改為監聽真實的生命週期副作用：以 DayView 的掛載次數為觀測點。
    const mountCounts = { mounted: 0, unmounted: 0 }

    const wrapper = mount(App, {
      global: {
        mixins: [
          {
            mounted(this: { $options: { __name?: string } }) {
              if (this.$options.__name === 'DayView') mountCounts.mounted += 1
            },
            unmounted(this: { $options: { __name?: string } }) {
              if (this.$options.__name === 'DayView') mountCounts.unmounted += 1
            },
          },
        ],
      },
    })
    await wrapper.vm.$nextTick()
    const mountedAfterInit = mountCounts.mounted
    expect(mountedAfterInit).toBeGreaterThan(0) // 前提：確實掛載過，否則後續斷言無意義

    const s = useSchedule()
    s.setTheme('light')
    await wrapper.vm.$nextTick()

    expect(document.documentElement.dataset.theme).toBe('light')
    // 主題切換只改根屬性 —— 掛載／卸載次數皆不得變動
    expect(mountCounts.mounted).toBe(mountedAfterInit)
    expect(mountCounts.unmounted).toBe(0)
  })
})

describe('T08 色票定義（CSS 檔內容字串）', () => {
  const tokens = readCss('tokens.css')
  // 以「屬性選擇器不含引號的部分」定位，避免測試綁死 CSS 的引號風格
  const darkAt = tokens.indexOf('data-theme=')
  const lightAt = tokens.indexOf('data-theme=', darkAt + 1)

  it('tokens.css 同時定義了深色與淺色兩個主題區塊', () => {
    expect(darkAt).toBeGreaterThan(-1)
    expect(lightAt).toBeGreaterThan(darkAt)
  })

  it('案例 4：深色主題色票符合 ui-requirements §2', () => {
    const dark = tokens.slice(darkAt, lightAt)
    expect(dark).toContain("data-theme='dark'")
    expect(dark).toContain('--bg: #1a1c1e')
    expect(dark).toContain('--card: #202124')
    expect(dark).toContain('--card2: #2a2d30')
    expect(dark).toContain('--text: #e8eaed')
    expect(dark).toContain('--muted: #9aa0a6')
    expect(dark).toContain('--accent: #4a90e2')
    expect(dark).toContain('--weekend: #f28b82')
    expect(dark).toContain('--line: rgba(255, 255, 255, 0.09)')
    expect(dark).toContain('--grid: rgba(255, 255, 255, 0.06)')
  })

  it('案例 4：淺色主題色票符合 ui-requirements §2', () => {
    const light = tokens.slice(lightAt)
    expect(light).toContain("data-theme='light'")
    expect(light).toContain('--bg: #ffffff')
    expect(light).toContain('--card: #ffffff')
    expect(light).toContain('--card2: #f1f3f4')
    expect(light).toContain('--text: #202124')
    expect(light).toContain('--muted: #5f6368')
    expect(light).toContain('--accent: #2a78d6')
    expect(light).toContain('--weekend: #d93025')
    expect(light).toContain('--line: rgba(0, 0, 0, 0.12)')
    expect(light).toContain('--grid: rgba(0, 0, 0, 0.07)')
  })

  it('案例 5：字型為 Noto Sans TC 並帶 system-ui / sans-serif 備援', () => {
    const base = readCss('base.css')
    expect(base).toContain('Noto Sans TC')
    expect(base).toContain('system-ui')
    expect(base).toContain('sans-serif')
  })

  it('案例 5：字型載入使用 font-display: swap（NFR-01 不阻塞首次繪製）', () => {
    const base = readCss('base.css')
    expect(base).toContain('font-display: swap')
  })

  it('版面關鍵尺寸以常數寫入 CSS（實際像素由 E2E AC-06 驗證）', () => {
    const base = readCss('base.css')
    expect(base).toContain('250px') // 側邊欄固定寬
    expect(base).toContain('100vh') // 畫面佔滿可視範圍
  })
})

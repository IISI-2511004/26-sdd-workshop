// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ThemeSwitch from '@/components/sidebar/ThemeSwitch.vue'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T09 側邊欄外觀切換。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言 DOM 結構、文字內容、data-testid 與 aria-pressed 屬性，
 * 不斷言卡面色底或陰影等 computed style，那屬 E2E 的 AC-06。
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

beforeEach(() => {
  useSchedule().__resetForTest(new FakeStorage())
})

describe('ThemeSwitch', () => {
  it('案例 4：有 theme-light-btn 與 theme-dark-btn 兩顆按鈕，區塊標題為「外觀」', () => {
    const wrapper = mount(ThemeSwitch)
    expect(wrapper.text()).toContain('外觀')
    expect(wrapper.find('[data-testid="theme-light-btn"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="theme-dark-btn"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="theme-light-btn"]').text()).toBe('淺色')
    expect(wrapper.find('[data-testid="theme-dark-btn"]').text()).toBe('深色')
  })

  it('案例 5：theme === dark 時深色按鈕 aria-pressed=true、淺色為 false；點淺色後互換', async () => {
    const schedule = useSchedule()
    expect(schedule.state.theme).toBe('dark')

    const wrapper = mount(ThemeSwitch)
    expect(wrapper.find('[data-testid="theme-dark-btn"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('[data-testid="theme-light-btn"]').attributes('aria-pressed')).toBe(
      'false',
    )

    await wrapper.find('[data-testid="theme-light-btn"]').trigger('click')

    expect(schedule.state.theme).toBe('light')
    expect(wrapper.find('[data-testid="theme-light-btn"]').attributes('aria-pressed')).toBe(
      'true',
    )
    expect(wrapper.find('[data-testid="theme-dark-btn"]').attributes('aria-pressed')).toBe(
      'false',
    )
  })
})

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import TopBar from '@/components/topbar/TopBar.vue'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T12 主區頂列。
 *
 * 分層界線（04-dev-plan.md §1.1／任務說明）：jsdom 無版面引擎、不解析 CSS
 * 自訂屬性，本檔僅斷言 DOM 結構、文字、屬性與 emits，不斷言像素尺寸
 * （32px、20px）或 computed color，那些由 E2E 的 AC-06 負責。
 *
 * 區間標題一律取自 useSchedule().rangeTitle（由 formatRangeTitle 產生），
 * 不在測試中手打 EN DASH 字元，避免與 hyphen 混淆而產生假綠燈。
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

describe('T12 主區頂列', () => {
  it('案例 1：viewMode=day、anchorDate=2026-08-05 → range-title 文字為 2026年8月5日', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    s.setViewMode('day')
    const wrapper = mount(TopBar, {
      props: { rangeTitle: s.rangeTitle.value, viewMode: s.state.viewMode },
    })
    expect(wrapper.find('[data-testid="range-title"]').text()).toBe('2026年8月5日')
  })

  it('案例 2：viewMode=week → range-title 文字等於 s.rangeTitle（含 EN DASH 與前後空格）', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    s.setViewMode('week')
    const wrapper = mount(TopBar, {
      props: { rangeTitle: s.rangeTitle.value, viewMode: s.state.viewMode },
    })
    expect(wrapper.find('[data-testid="range-title"]').text()).toBe(s.rangeTitle.value)
  })

  it('案例 3：viewMode=month → range-title 文字為 2026年8月', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    s.setViewMode('month')
    const wrapper = mount(TopBar, {
      props: { rangeTitle: s.rangeTitle.value, viewMode: s.state.viewMode },
    })
    expect(wrapper.find('[data-testid="range-title"]').text()).toBe('2026年8月')
  })

  it('案例 4：三個頁籤存在，文字分別為 當日／當週／當月', () => {
    const wrapper = mount(TopBar, { props: { rangeTitle: '2026年8月5日', viewMode: 'day' } })
    const tabDay = wrapper.find('[data-testid="tab-day"]')
    const tabWeek = wrapper.find('[data-testid="tab-week"]')
    const tabMonth = wrapper.find('[data-testid="tab-month"]')
    expect(tabDay.exists()).toBe(true)
    expect(tabWeek.exists()).toBe(true)
    expect(tabMonth.exists()).toBe(true)
    expect(tabDay.text()).toBe('當日')
    expect(tabWeek.text()).toBe('當週')
    expect(tabMonth.text()).toBe('當月')
  })

  it('案例 5：目前選用頁籤 aria-selected=true，其餘為 false', () => {
    const wrapper = mount(TopBar, { props: { rangeTitle: '8月2日', viewMode: 'week' } })
    expect(wrapper.find('[data-testid="tab-day"]').attributes('aria-selected')).toBe('false')
    expect(wrapper.find('[data-testid="tab-week"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.find('[data-testid="tab-month"]').attributes('aria-selected')).toBe('false')
  })

  it('案例 6：點 today-btn emit goToday；點 next-btn emit shift(1)；點 prev-btn emit shift(-1)', async () => {
    const wrapper = mount(TopBar, { props: { rangeTitle: '2026年8月5日', viewMode: 'day' } })

    await wrapper.find('[data-testid="today-btn"]').trigger('click')
    expect(wrapper.emitted('goToday')).toHaveLength(1)

    await wrapper.find('[data-testid="next-btn"]').trigger('click')
    expect(wrapper.emitted('shift')).toHaveLength(1)
    expect(wrapper.emitted('shift')![0]).toEqual([1])

    await wrapper.find('[data-testid="prev-btn"]').trigger('click')
    expect(wrapper.emitted('shift')).toHaveLength(2)
    expect(wrapper.emitted('shift')![1]).toEqual([-1])
  })

  it('案例 7：點 tab-week emit changeView("week")', async () => {
    const wrapper = mount(TopBar, { props: { rangeTitle: '2026年8月5日', viewMode: 'day' } })
    await wrapper.find('[data-testid="tab-week"]').trigger('click')
    expect(wrapper.emitted('changeView')).toHaveLength(1)
    expect(wrapper.emitted('changeView')![0]).toEqual(['week'])
  })
})

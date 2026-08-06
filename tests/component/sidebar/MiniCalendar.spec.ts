// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import MiniCalendar from '@/components/sidebar/MiniCalendar.vue'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T11 迷你月曆。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔**不得**斷言像素尺寸（28px、11px）或 computed color——那屬 E2E AC-06 範疇。
 * 只斷言 DOM 結構、文字、data 屬性、emits。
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
  vi.setSystemTime(new Date(2026, 7, 5)) // 2026-08-05，星期三
  useSchedule().__resetForTest(new FakeStorage())
})

afterEach(() => {
  vi.useRealTimers()
})

describe('T11 迷你月曆', () => {
  it('案例 1：anchorDate=2026-08-05 → 標題為 2026年8月，渲染 42 個 mini-cal-day', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    expect(wrapper.find('[data-testid="mini-cal-title"]').text()).toBe('2026年8月')
    expect(wrapper.findAll('[data-testid="mini-cal-day"]')).toHaveLength(42)
  })

  it('案例 2：星期標頭為 日 一 二 三 四 五 六（7 個）', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    const headers = wrapper.findAll('.mini-cal-weekday')
    expect(headers).toHaveLength(7)
    expect(headers.map((h) => h.text())).toEqual(['日', '一', '二', '三', '四', '五', '六'])
  })

  it('案例 3：今日格 data-today=true，其餘為 false', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    const days = wrapper.findAll('[data-testid="mini-cal-day"]')
    const todayCells = days.filter((d) => d.attributes('data-date') === '2026-08-05')
    expect(todayCells).toHaveLength(1)
    expect(todayCells[0]!.attributes('data-today')).toBe('true')

    const others = days.filter((d) => d.attributes('data-date') !== '2026-08-05')
    expect(others.every((d) => d.attributes('data-today') === 'false')).toBe(true)
  })

  it('案例 4：data-date === anchorDate 的格子 data-selected=true', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-20')
    const wrapper = mount(MiniCalendar)

    const days = wrapper.findAll('[data-testid="mini-cal-day"]')
    const selected = days.filter((d) => d.attributes('data-date') === '2026-08-20')
    expect(selected).toHaveLength(1)
    expect(selected[0]!.attributes('data-selected')).toBe('true')

    const others = days.filter((d) => d.attributes('data-date') !== '2026-08-20')
    expect(others.every((d) => d.attributes('data-selected') === 'false')).toBe(true)
  })

  it('案例 5：非本月格 data-outside=true', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    const days = wrapper.findAll('[data-testid="mini-cal-day"]')
    // 2026-08-05 的月曆首格為 2026-07-26（8/1 為週六），屬非本月
    const outsideCell = days.find((d) => d.attributes('data-date') === '2026-07-26')
    expect(outsideCell?.attributes('data-outside')).toBe('true')

    const insideCell = days.find((d) => d.attributes('data-date') === '2026-08-05')
    expect(insideCell?.attributes('data-outside')).toBe('false')
  })

  it('案例 6：該日有待辦時 data-has-todo=true', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    s.setAnchorDate('2026-08-05')
    s.createTodo({
      subject: '會議',
      categoryId: s.state.categories[0]!.id,
      date: '2026-08-10',
      startTime: '09:00',
      endTime: '10:00',
    })
    const wrapper = mount(MiniCalendar)

    const days = wrapper.findAll('[data-testid="mini-cal-day"]')
    const withTodo = days.find((d) => d.attributes('data-date') === '2026-08-10')
    expect(withTodo?.attributes('data-has-todo')).toBe('true')

    const withoutTodo = days.find((d) => d.attributes('data-date') === '2026-08-11')
    expect(withoutTodo?.attributes('data-has-todo')).toBe('false')
  })

  it('案例 7：點擊 data-date=2026-08-20 的格子 emit pickDate("2026-08-20")', async () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    const days = wrapper.findAll('[data-testid="mini-cal-day"]')
    const target = days.find((d) => d.attributes('data-date') === '2026-08-20')
    await target!.trigger('click')

    expect(wrapper.emitted('pickDate')).toEqual([['2026-08-20']])
  })

  it('案例 8：點擊 mini-cal-next emit shift(1)', async () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    await wrapper.find('[data-testid="mini-cal-next"]').trigger('click')
    expect(wrapper.emitted('shift')).toEqual([[1]])
  })

  it('點擊 mini-cal-prev emit shift(-1)', async () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)

    await wrapper.find('[data-testid="mini-cal-prev"]').trigger('click')
    expect(wrapper.emitted('shift')).toEqual([[-1]])
  })

  it('根元素帶 data-testid="mini-calendar"', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MiniCalendar)
    expect(wrapper.find('[data-testid="mini-calendar"]').exists()).toBe(true)
  })
})

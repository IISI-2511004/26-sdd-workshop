// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import MonthView from '@/components/views/MonthView.vue'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T16 當月檢視。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔**不得**斷言像素尺寸（26px、6px、13px）或 computed color——那屬 E2E AC-06 範疇。
 * inline style 的 background-color 屬 DOM 屬性值（非 computed style），可以斷言。
 * 其餘只斷言 DOM 結構、文字、data 屬性、emits。
 */

/**
 * jsdom 對 inline style 的 `background-color` 一律序列化為 `rgb(r, g, b)`，
 * 無論綁定時寫入的是十六進位色碼（同 tests/component/sidebar/CategoryList.spec.ts
 * 的既有作法）。換算為 jsdom 序列化後的預期值再比對，而非比對原始色碼字面字串——
 * 比對對象仍是 DOM 屬性值本身，非 computed style。
 */
const hexToRgb = (hex: string): string => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgb(${r}, ${g}, ${b})`
}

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

describe('T16 當月檢視', () => {
  it('案例 1：渲染 42 個 month-cell，每個帶 data-date', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MonthView)

    const cells = wrapper.findAll('[data-testid="month-cell"]')
    expect(cells).toHaveLength(42)
    expect(cells.every((c) => !!c.attributes('data-date'))).toBe(true)
  })

  it('案例 2：星期標頭 7 個字 日 一 二 三 四 五 六；週日與週六標頭 data-weekend=true', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MonthView)

    const headers = wrapper.findAll('.month-weekday')
    expect(headers).toHaveLength(7)
    expect(headers.map((h) => h.text())).toEqual(['日', '一', '二', '三', '四', '五', '六'])

    expect(headers[0]!.attributes('data-weekend')).toBe('true') // 日
    expect(headers[6]!.attributes('data-weekend')).toBe('true') // 六
    for (const idx of [1, 2, 3, 4, 5]) {
      expect(headers[idx]!.attributes('data-weekend')).toBe('false')
    }
  })

  it('案例 3：非本月格帶 data-outside=true', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MonthView)

    const cells = wrapper.findAll('[data-testid="month-cell"]')
    // 2026-08-05 月曆首格為 2026-07-26（8/1 為週六），屬非本月
    const outsideCell = cells.find((c) => c.attributes('data-date') === '2026-07-26')
    expect(outsideCell?.attributes('data-outside')).toBe('true')

    const insideCell = cells.find((c) => c.attributes('data-date') === '2026-08-05')
    expect(insideCell?.attributes('data-outside')).toBe('false')
  })

  it('案例 4：今日格帶 data-today=true', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MonthView)

    const cells = wrapper.findAll('[data-testid="month-cell"]')
    const todayCell = cells.find((c) => c.attributes('data-date') === '2026-08-05')
    expect(todayCell?.attributes('data-today')).toBe('true')

    const others = cells.filter((c) => c.attributes('data-date') !== '2026-08-05')
    expect(others.every((c) => c.attributes('data-today') === 'false')).toBe(true)
  })

  it('案例 5：某日恰 3 筆待辦 → 渲染 3 個 month-chip，不出現 month-more', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    const categoryId = s.state.categories[0]!.id
    for (let i = 0; i < 3; i++) {
      s.createTodo({
        subject: `待辦${i}`,
        categoryId,
        date: '2026-08-15',
        startTime: '09:00',
        endTime: '10:00',
      })
    }
    const wrapper = mount(MonthView)

    const cell = wrapper
      .findAll('[data-testid="month-cell"]')
      .find((c) => c.attributes('data-date') === '2026-08-15')!
    expect(cell.findAll('[data-testid="month-chip"]')).toHaveLength(3)
    expect(cell.find('[data-testid="month-more"]').exists()).toBe(false)
  })

  it('案例 6：某日 4 筆待辦 → 3 個 month-chip 且 month-more 文字為 還有1項', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    const categoryId = s.state.categories[0]!.id
    for (let i = 0; i < 4; i++) {
      s.createTodo({
        subject: `待辦${i}`,
        categoryId,
        date: '2026-08-15',
        startTime: '09:00',
        endTime: '10:00',
      })
    }
    const wrapper = mount(MonthView)

    const cell = wrapper
      .findAll('[data-testid="month-cell"]')
      .find((c) => c.attributes('data-date') === '2026-08-15')!
    expect(cell.findAll('[data-testid="month-chip"]')).toHaveLength(3)
    expect(cell.find('[data-testid="month-more"]').text()).toBe('還有1項')
  })

  it('案例 7：某日 7 筆待辦 → month-more 文字為 還有4項', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    const categoryId = s.state.categories[0]!.id
    for (let i = 0; i < 7; i++) {
      s.createTodo({
        subject: `待辦${i}`,
        categoryId,
        date: '2026-08-15',
        startTime: '09:00',
        endTime: '10:00',
      })
    }
    const wrapper = mount(MonthView)

    const cell = wrapper
      .findAll('[data-testid="month-cell"]')
      .find((c) => c.attributes('data-date') === '2026-08-15')!
    expect(cell.findAll('[data-testid="month-chip"]')).toHaveLength(3)
    expect(cell.find('[data-testid="month-more"]').text()).toBe('還有4項')
  })

  it('案例 8：色籤圓點 inline style 的 background-color 等於該待辦所屬種類色碼', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    const category = s.state.categories[2]! // '會議' #e07a5f
    s.createTodo({
      subject: '專案會議',
      categoryId: category.id,
      date: '2026-08-15',
      startTime: '09:00',
      endTime: '10:00',
    })
    const wrapper = mount(MonthView)

    const chip = wrapper.find('[data-testid="month-chip"]')
    const dot = chip.find('.month-chip-dot')
    expect(dot.attributes('style')).toContain(`background-color: ${hexToRgb(category.color)}`)
  })

  it('案例 9：點擊格子（非色籤處）emit pickDate(該格日期)', async () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(MonthView)

    const cell = wrapper
      .findAll('[data-testid="month-cell"]')
      .find((c) => c.attributes('data-date') === '2026-08-20')!
    await cell.trigger('click')

    expect(wrapper.emitted('pickDate')).toEqual([['2026-08-20']])
  })

  it('額外：點擊色籤 emit openTodo(todoId) 且不觸發 pickDate（click.stop）', async () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    const categoryId = s.state.categories[0]!.id
    const result = s.createTodo({
      subject: '專案會議',
      categoryId,
      date: '2026-08-15',
      startTime: '09:00',
      endTime: '10:00',
    })
    const wrapper = mount(MonthView)

    const chip = wrapper.find('[data-testid="month-chip"]')
    await chip.trigger('click')

    expect(result.ok).toBe(true)
    const todoId = s.state.todos[0]!.id
    expect(wrapper.emitted('openTodo')).toEqual([[todoId]])
    expect(wrapper.emitted('pickDate')).toBeUndefined()
  })
})

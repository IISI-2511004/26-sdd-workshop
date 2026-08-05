// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DayView from '@/components/views/DayView.vue'
import EventBlock from '@/components/views/EventBlock.vue'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T14 當日檢視。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔**不得**斷言像素尺寸（24px）或 computed color——那屬 E2E AC-06 範疇。
 * inline style 的 border-left-color 屬 DOM 屬性值（非 computed style），可以斷言。
 * 其餘只斷言 DOM 結構、文字、data 屬性、props、emits。
 */

/**
 * jsdom 對 inline style 顏色一律序列化為 `rgb(r, g, b)`，無論綁定時寫入的是
 * 十六進位色碼（同 tests/component/sidebar/CategoryList.spec.ts 既有作法）。
 * 換算為 jsdom 序列化後的預期值再比對，比對對象仍是 DOM 屬性值本身，非 computed style。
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

describe('T14 當日檢視', () => {
  it('案例 1：頂端顯示日期數字 5 與 星期三', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(DayView)

    expect(wrapper.text()).toContain('5')
    expect(wrapper.text()).toContain('星期三')
  })

  it('案例 2：週六 anchorDate 的日期數字元素帶 data-weekend=true', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-08') // 週六
    const wrapper = mount(DayView)

    const dateNumber = wrapper.find('.day-date-number')
    expect(dateNumber.attributes('data-weekend')).toBe('true')
  })

  it('案例 2b：平日 anchorDate 的日期數字元素帶 data-weekend=false', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05') // 週三
    const wrapper = mount(DayView)

    const dateNumber = wrapper.find('.day-date-number')
    expect(dateNumber.attributes('data-weekend')).toBe('false')
  })

  it('案例 3：該日有 3 筆待辦 → 渲染 3 個 event-block；無待辦 → 0 個但 24 個 [data-hour] 列仍完整存在', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的種類
    const categoryId = s.state.categories[0]!.id
    for (let i = 0; i < 3; i++) {
      s.createTodo({
        subject: `待辦${i}`,
        categoryId,
        date: '2026-08-05',
        startTime: '09:00',
        endTime: '10:00',
      })
    }
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(DayView)

    expect(wrapper.findAll('[data-testid="event-block"]')).toHaveLength(3)
    expect(wrapper.findAll('[data-hour]')).toHaveLength(24)

    s.setAnchorDate('2026-08-20') // 無待辦的一天
    const emptyWrapper = mount(DayView)
    expect(emptyWrapper.findAll('[data-testid="event-block"]')).toHaveLength(0)
    expect(emptyWrapper.findAll('[data-hour]')).toHaveLength(24)
  })

  it('案例 4：事件方塊 border-left-color 等於其種類色碼', () => {
    const s = useSchedule()
    s.loadState()
    const category = s.state.categories[2]! // '會議' #e07a5f
    s.createTodo({
      subject: '專案會議',
      categoryId: category.id,
      date: '2026-08-05',
      startTime: '09:00',
      endTime: '10:00',
    })
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(DayView)

    const block = wrapper.find('[data-testid="event-block"]')
    expect(block.attributes('style')).toContain(`border-left: 3px solid ${hexToRgb(category.color)}`)
  })

  it('案例 5：傳給 EventBlock 的 compact prop 為 false', () => {
    const s = useSchedule()
    s.loadState()
    const categoryId = s.state.categories[0]!.id
    s.createTodo({
      subject: '待辦',
      categoryId,
      date: '2026-08-05',
      startTime: '09:00',
      endTime: '10:00',
    })
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(DayView)

    const eventBlock = wrapper.findComponent(EventBlock)
    expect(eventBlock.props('compact')).toBe(false)
  })

  it('案例 6：事件方塊 emit click 時 DayView 轉發 openTodo(todoId)', async () => {
    const s = useSchedule()
    s.loadState()
    const categoryId = s.state.categories[0]!.id
    const result = s.createTodo({
      subject: '待辦',
      categoryId,
      date: '2026-08-05',
      startTime: '09:00',
      endTime: '10:00',
    })
    expect(result.ok).toBe(true)
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(DayView)

    const todoId = s.state.todos[0]!.id
    await wrapper.find('[data-testid="event-block"]').trigger('click')

    expect(wrapper.emitted('openTodo')).toEqual([[todoId]])
  })
})

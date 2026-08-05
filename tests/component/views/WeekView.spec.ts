// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import WeekView from '@/components/views/WeekView.vue'
import EventBlock from '@/components/views/EventBlock.vue'
import { GUTTER_WIDTH_PX } from '@/domain/constants'
import { useSchedule } from '@/composables/useSchedule'

/**
 * T15 當週檢視。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔**不得**斷言像素尺寸（34px、12px、16px）或 computed color——那屬 E2E AC-06 範疇。
 * inline style 屬性字串屬 DOM 屬性值，可以斷言。其餘只斷言 DOM 結構、文字、
 * data 屬性、props、emits。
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

describe('T15 當週檢視', () => {
  it('案例 1：標頭 7 欄，日期數字依序為 2,3,4,5,6,7,8', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const numbers = wrapper.findAll('[data-testid="week-date-number"]')
    expect(numbers).toHaveLength(7)
    expect(numbers.map((n) => n.text())).toEqual(['2', '3', '4', '5', '6', '7', '8'])
  })

  it('案例 2：星期簡稱依序為 日 一 二 三 四 五 六', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const shorts = wrapper.findAll('.week-weekday-short')
    expect(shorts).toHaveLength(7)
    expect(shorts.map((n) => n.text())).toEqual(['日', '一', '二', '三', '四', '五', '六'])
  })

  it('案例 3：今日欄（2026-08-05）的日期數字帶 data-today=true，其餘為 false', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const numbers = wrapper.findAll('[data-testid="week-date-number"]')
    expect(numbers.map((n) => n.attributes('data-today'))).toEqual([
      'false',
      'false',
      'false',
      'true',
      'false',
      'false',
      'false',
    ])
  })

  it('案例 4：非今日的週末欄（8/2、8/8）帶 data-weekend=true；8/5 為 false', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const numbers = wrapper.findAll('[data-testid="week-date-number"]')
    expect(numbers.map((n) => n.attributes('data-weekend'))).toEqual([
      'true', // 8/2 週日
      'false',
      'false',
      'false', // 8/5 今日，非「非今日的週末」
      'false',
      'false',
      'true', // 8/8 週六
    ])
  })

  it('案例 5：待辦分別落在對應日期欄，8/3 一筆、8/5 兩筆', () => {
    const s = useSchedule()
    s.loadState() // 取得 seed 出的 7 個種類
    const categoryId = s.state.categories[0]!.id
    s.createTodo({
      subject: '待辦A',
      categoryId,
      date: '2026-08-03',
      startTime: '09:00',
      endTime: '10:00',
    })
    s.createTodo({
      subject: '待辦B',
      categoryId,
      date: '2026-08-05',
      startTime: '09:00',
      endTime: '10:00',
    })
    s.createTodo({
      subject: '待辦C',
      categoryId,
      date: '2026-08-05',
      startTime: '14:00',
      endTime: '15:00',
    })
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const col03 = wrapper.find('.week-column[data-date="2026-08-03"]')
    const col05 = wrapper.find('.week-column[data-date="2026-08-05"]')
    expect(col03.findAll('[data-testid="event-block"]')).toHaveLength(1)
    expect(col05.findAll('[data-testid="event-block"]')).toHaveLength(2)
  })

  it('案例 6：傳給 EventBlock 的 compact prop 為 true', () => {
    const s = useSchedule()
    s.loadState()
    const categoryId = s.state.categories[0]!.id
    s.createTodo({
      subject: '待辦A',
      categoryId,
      date: '2026-08-05',
      startTime: '09:00',
      endTime: '10:00',
    })
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const blocks = wrapper.findAllComponents(EventBlock)
    expect(blocks.length).toBeGreaterThan(0)
    expect(blocks.every((b) => b.props('compact') === true)).toBe(true)
  })

  it('案例 7：標頭左側預留區塊存在，寬度取自 GUTTER_WIDTH_PX', () => {
    const s = useSchedule()
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const gutter = wrapper.find('.week-header-gutter')
    expect(gutter.exists()).toBe(true)
    expect(gutter.attributes('style')).toContain(`width: ${GUTTER_WIDTH_PX}px`)
  })

  it('EventBlock click 轉發為 openTodo(todoId)', async () => {
    const s = useSchedule()
    s.loadState()
    const categoryId = s.state.categories[0]!.id
    const result = s.createTodo({
      subject: '待辦A',
      categoryId,
      date: '2026-08-05',
      startTime: '09:00',
      endTime: '10:00',
    })
    expect(result.ok).toBe(true)
    s.setAnchorDate('2026-08-05')
    const wrapper = mount(WeekView)

    const block = wrapper.findComponent(EventBlock)
    await block.trigger('click')

    expect(wrapper.emitted('openTodo')).toBeTruthy()
    const todoId = s.todosByDate.value.get('2026-08-05')![0]!.id
    expect(wrapper.emitted('openTodo')![0]).toEqual([todoId])
  })
})

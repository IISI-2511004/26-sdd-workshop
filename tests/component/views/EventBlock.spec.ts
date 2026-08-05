// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EventBlock from '@/components/views/EventBlock.vue'
import { formatEventTime } from '@/domain/constants'
import { topPx, heightPx } from '@/domain/timeGeometry'
import type { Todo } from '@/domain/types'

/**
 * T13 EventBlock（當日／當週檢視共用事件方塊）。
 *
 * 分層界線：jsdom 無版面引擎、不解析 CSS 自訂屬性，本檔**不得**斷言
 * computed style 或版面實際像素。案例 8、9 斷言的是 inline style 的
 * `element.style.top` / `element.style.height`（DOM 屬性值字串），
 * 不是 computed style，故可測；數值一律以 topPx／heightPx 計算，不手打常數。
 */

const baseTodo: Todo = {
  id: 'todo-1',
  subject: '團隊會議',
  categoryId: 'cat-1',
  date: '2026-08-05',
  startTime: '09:00',
  endTime: '10:00',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
}

describe('T13 EventBlock', () => {
  it('案例 5：主旨顯示於 event-subject、時間顯示於 event-time', () => {
    const wrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: false },
    })
    expect(wrapper.find('[data-testid="event-subject"]').text()).toBe('團隊會議')
    expect(wrapper.find('[data-testid="event-time"]').exists()).toBe(true)
  })

  it('案例 6：event-time 文字為 formatEventTime(start, end) 產出（EN DASH 無空格）', () => {
    const wrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: false },
    })
    expect(wrapper.find('[data-testid="event-time"]').text()).toBe(
      formatEventTime(baseTodo.startTime, baseTodo.endTime),
    )
  })

  it('案例 7：compact=true 時根元素 data-compact="true"；compact=false 時為 "false"', () => {
    const compactWrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: true },
    })
    expect(compactWrapper.find('[data-testid="event-block"]').attributes('data-compact')).toBe(
      'true',
    )

    const normalWrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: false },
    })
    expect(normalWrapper.find('[data-testid="event-block"]').attributes('data-compact')).toBe(
      'false',
    )
  })

  it('案例 8：09:00~10:00 → inline style top 為 432px、height 為 48px', () => {
    const wrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: false },
    })
    const el = wrapper.find('[data-testid="event-block"]').element as HTMLElement
    expect(el.style.top).toBe(`${topPx('09:00')}px`)
    expect(el.style.height).toBe(`${heightPx('09:00', '10:00')}px`)
    expect(el.style.top).toBe('432px')
    expect(el.style.height).toBe('48px')
  })

  it('案例 9：09:00~09:10 → height 夾制為最小高 28px', () => {
    const shortTodo: Todo = { ...baseTodo, startTime: '09:00', endTime: '09:10' }
    const wrapper = mount(EventBlock, {
      props: { todo: shortTodo, color: '#2a78d6', compact: false },
    })
    const el = wrapper.find('[data-testid="event-block"]').element as HTMLElement
    expect(el.style.height).toBe(`${heightPx('09:00', '09:10')}px`)
    expect(el.style.height).toBe('28px')
  })

  it('案例 10：點擊根元素 emit click 且參數為 todo.id', async () => {
    const wrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: false },
    })
    await wrapper.find('[data-testid="event-block"]').trigger('click')
    expect(wrapper.emitted('click')).toEqual([[baseTodo.id]])
  })

  it('根元素帶 data-todo-id="<todo.id>"', () => {
    const wrapper = mount(EventBlock, {
      props: { todo: baseTodo, color: '#2a78d6', compact: false },
    })
    expect(wrapper.find('[data-testid="event-block"]').attributes('data-todo-id')).toBe(
      baseTodo.id,
    )
  })
})

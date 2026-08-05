// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import App from '@/App.vue'
import { useSchedule } from '@/composables/useSchedule'
import { confirmDeleteMessage, ERROR_MESSAGES } from '@/domain/constants'
import { todayString } from '@/domain/dateRange'
import { TID } from '../e2e/testids'

/** T19 刪除待辦（FR-16、SA-D5 二次確認） */

class FakeStorage implements Storage {
  private map = new Map<string, string>()
  /** 設為 true 時 setItem 拋例外，用於驗證 E-07 路徑 */
  failWrites = false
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
    if (this.failWrites) throw new Error('QuotaExceededError')
    this.map.set(key, value)
  }
}

const tid = (name: string) => `[data-testid="${name}"]`

let wrapper: VueWrapper
let backend: FakeStorage

/** 建立一筆待辦並開啟其編輯對話框 */
async function openEditDialogForTodo(): Promise<void> {
  const s = useSchedule()
  s.createTodo({
    subject: '專案進度會議',
    categoryId: s.state.categories[0]!.id,
    date: todayString(),
    startTime: '09:00',
    endTime: '10:00',
  })
  await wrapper.vm.$nextTick()
  await wrapper.find(tid(TID.eventBlock)).trigger('click')
}

beforeEach(() => {
  backend = new FakeStorage()
  useSchedule().__resetForTest(backend)
  wrapper = mount(App, { attachTo: document.body })
})

afterEach(() => {
  wrapper.unmount()
  vi.restoreAllMocks()
})

describe('T19 刪除待辦', () => {
  it('案例 1：於編輯框觸發刪除後推入 confirm 層，兩層並存', async () => {
    await openEditDialogForTodo()
    await wrapper.find(tid(TID.todoDelete)).trigger('click')

    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(true)
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)
  })

  it('案例 2：確認框文字逐字符合 SA-D5', async () => {
    await openEditDialogForTodo()
    await wrapper.find(tid(TID.todoDelete)).trigger('click')

    expect(wrapper.find(tid(TID.confirmMessage)).text()).toBe(
      confirmDeleteMessage('專案進度會議'),
    )
  })

  it('案例 3：點取消退回編輯框，待辦未被刪除', async () => {
    const s = useSchedule()
    await openEditDialogForTodo()
    await wrapper.find(tid(TID.todoDelete)).trigger('click')
    await wrapper.find(tid(TID.confirmCancel)).trigger('click')

    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)
    expect(s.state.todos).toHaveLength(1)
  })

  it('案例 4：點確認後刪除該待辦，兩層一併關閉', async () => {
    const s = useSchedule()
    await openEditDialogForTodo()
    await wrapper.find(tid(TID.todoDelete)).trigger('click')
    await wrapper.find(tid(TID.confirmOk)).trigger('click')

    expect(s.state.todos).toHaveLength(0)
    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.eventBlock)).exists()).toBe(false)
  })

  it('案例 5：刪除時 persist 失敗 → 兩層不關閉，顯示 E-07', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const s = useSchedule()
    await openEditDialogForTodo()
    await wrapper.find(tid(TID.todoDelete)).trigger('click')

    backend.failWrites = true
    await wrapper.find(tid(TID.confirmOk)).trigger('click')

    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)
    expect(wrapper.find(tid(TID.dialogError)).text()).toBe(ERROR_MESSAGES['E-07'])
    expect(s.state.todos).toHaveLength(1)
    expect(spy).toHaveBeenCalled()
  })
})

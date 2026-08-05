// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import App from '@/App.vue'
import { useSchedule } from '@/composables/useSchedule'
import { confirmDeleteMessage, ERROR_MESSAGES } from '@/domain/constants'
import { todayString } from '@/domain/dateRange'
import { TID } from '../e2e/testids'

/**
 * T21 刪除種類（FR-21、BR-04、BR-08、SA-D1）。
 *
 * 最關鍵的一條是案例 4：唯一僅存**且**被引用時必須顯示 E-05 而非 E-06。
 * 那是 SA-D1 判定順序的唯一可觀測差異。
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

const tid = (name: string) => `[data-testid="${name}"]`

let wrapper: VueWrapper
let backend: FakeStorage

/** 開啟指定索引之種類的編輯對話框 */
async function openCategoryDialog(index: number): Promise<void> {
  await wrapper.findAll(tid(TID.categoryItem))[index]!.trigger('click')
}

/** 對第一個種類建立 n 筆待辦 */
function addTodosToFirstCategory(n: number): void {
  const s = useSchedule()
  for (let i = 0; i < n; i++) {
    s.createTodo({
      subject: `工作事項 ${i + 1}`,
      categoryId: s.state.categories[0]!.id,
      date: todayString(),
      startTime: `0${i + 1}:00`,
      endTime: `0${i + 2}:00`,
    })
  }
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

describe('T21 刪除種類', () => {
  it('案例 1：被 3 筆待辦引用時不推入 confirm 層，直接顯示 E-05', async () => {
    addTodosToFirstCategory(3)
    await wrapper.vm.$nextTick()
    await openCategoryDialog(0)
    await wrapper.find(tid(TID.categoryDelete)).trigger('click')

    // 可行性判定必須先於確認框：action 被呼叫時即視為已確認（SD §5.1）
    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.dialogError)).text()).toBe(ERROR_MESSAGES['E-05'](3))
  })

  it('案例 2：E-05 情境下對話框不關閉，且種類與待辦資料逐項不變', async () => {
    const s = useSchedule()
    addTodosToFirstCategory(3)
    await wrapper.vm.$nextTick()
    const before = backend.getItem('personal-schedule')

    await openCategoryDialog(0)
    await wrapper.find(tid(TID.categoryDelete)).trigger('click')

    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(true)
    expect(s.state.categories).toHaveLength(7)
    expect(s.state.todos).toHaveLength(3)
    expect(backend.getItem('personal-schedule')).toBe(before)
  })

  it('案例 3：唯一僅存且未被引用時顯示 E-06，不推入 confirm 層', async () => {
    const s = useSchedule()
    // 刪到只剩一個（皆未被引用）
    while (s.state.categories.length > 1) {
      s.deleteCategory(s.state.categories[s.state.categories.length - 1]!.id)
    }
    await wrapper.vm.$nextTick()

    await openCategoryDialog(0)
    await wrapper.find(tid(TID.categoryDelete)).trigger('click')

    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.dialogError)).text()).toBe(ERROR_MESSAGES['E-06'])
    expect(s.state.categories).toHaveLength(1)
  })

  it('案例 4：唯一僅存且被 2 筆引用時顯示 E-05 而非 E-06（SA-D1 判定順序）', async () => {
    const s = useSchedule()
    addTodosToFirstCategory(2)
    while (s.state.categories.length > 1) {
      s.deleteCategory(s.state.categories[s.state.categories.length - 1]!.id)
    }
    await wrapper.vm.$nextTick()
    expect(s.state.categories).toHaveLength(1)

    await openCategoryDialog(0)
    await wrapper.find(tid(TID.categoryDelete)).trigger('click')

    expect(wrapper.find(tid(TID.dialogError)).text()).toBe(ERROR_MESSAGES['E-05'](2))
    expect(wrapper.find(tid(TID.dialogError)).text()).not.toBe(ERROR_MESSAGES['E-06'])
  })

  it('案例 5：未被引用且非唯一時推入 confirm 層，確認後刪除並清空堆疊', async () => {
    const s = useSchedule()
    await openCategoryDialog(6) // 第 7 個種類「家庭」，未被引用
    const name = s.state.categories[6]!.name
    await wrapper.find(tid(TID.categoryDelete)).trigger('click')

    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(true)
    expect(wrapper.find(tid(TID.confirmMessage)).text()).toBe(confirmDeleteMessage(name))

    await wrapper.find(tid(TID.confirmOk)).trigger('click')

    expect(s.state.categories).toHaveLength(6)
    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(false)
  })
})

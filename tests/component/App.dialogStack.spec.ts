// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import App from '@/App.vue'
import { useSchedule } from '@/composables/useSchedule'
import { TID } from '../e2e/testids'

/**
 * 對話框堆疊（SD §2.4 的 S2 狀態機）與巢狀種類框回寫。
 *
 * 涵蓋計畫 §T17 案例 5~7 與 §T20 案例 9~11 —— 這些原屬 T17／T20，
 * 但因牽涉 App.vue（七個平行任務的共同修改點）而移交主流程序列執行。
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

beforeEach(() => {
  useSchedule().__resetForTest(new FakeStorage())
  wrapper = mount(App, { attachTo: document.body })
})

afterEach(() => {
  wrapper.unmount()
  vi.restoreAllMocks()
})

describe('T17 案例 5~7 對話框堆疊與層級', () => {
  it('案例 5：堆疊為空時不渲染任何對話框', () => {
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.confirmDialog)).exists()).toBe(false)
  })

  it('案例 6：開啟待辦表單後渲染 todo-dialog，z-index 為 1000', async () => {
    await wrapper.find(tid(TID.addTodoBtn)).trigger('click')

    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)
    const overlay = wrapper.findAll(tid(TID.dialogOverlay))[0]!
    expect(overlay.attributes('style')).toContain('z-index: 1000')
  })

  it('案例 7：待辦框內開啟種類框後兩者同時存在，種類框 z-index 為 1010（高於待辦框）', async () => {
    await wrapper.find(tid(TID.addTodoBtn)).trigger('click')
    await wrapper.find(tid(TID.todoNewCategoryBtn)).trigger('click')

    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)
    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(true)

    const overlays = wrapper.findAll(tid(TID.dialogOverlay))
    expect(overlays).toHaveLength(2)
    expect(overlays[0]!.attributes('style')).toContain('z-index: 1000')
    expect(overlays[1]!.attributes('style')).toContain('z-index: 1010')
  })
})

describe('T20 案例 9~11 巢狀種類框與回寫', () => {
  it('案例 9：由待辦框開啟的種類框，堆疊長度為 2 且標記 openedFromTodoForm', async () => {
    await wrapper.find(tid(TID.addTodoBtn)).trigger('click')
    await wrapper.find(tid(TID.todoNewCategoryBtn)).trigger('click')

    // 兩層皆在（openedFromTodoForm 的可觀測後果即「關閉後退回待辦框」，見案例 10）
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)
    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(true)
  })

  it('案例 10：巢狀種類框儲存成功後退回待辦框，且種類欄自動切為新建立的種類', async () => {
    const s = useSchedule()
    await wrapper.find(tid(TID.addTodoBtn)).trigger('click')
    await wrapper.find(tid(TID.todoNewCategoryBtn)).trigger('click')

    await wrapper.find(tid(TID.categoryName)).setValue('旅遊')
    await wrapper.find(tid(TID.categorySave)).trigger('click')

    // 退回待辦框（非清空堆疊）
    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(true)

    // 種類欄切為新建立的「旅遊」
    const created = s.state.categories.find((c) => c.name === '旅遊')
    expect(created).toBeDefined()
    const select = wrapper.find(tid(TID.todoCategory)).element as HTMLSelectElement
    expect(select.value).toBe(created!.id)
  })

  it('案例 11：由側邊欄開啟的種類框儲存成功後清空堆疊', async () => {
    await wrapper.find(tid(TID.categoryAddBtn)).trigger('click')
    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(true)

    await wrapper.find(tid(TID.categoryName)).setValue('旅遊')
    await wrapper.find(tid(TID.categorySave)).trigger('click')

    expect(wrapper.find(tid(TID.categoryDialog)).exists()).toBe(false)
    expect(wrapper.find(tid(TID.todoDialog)).exists()).toBe(false)
  })
})

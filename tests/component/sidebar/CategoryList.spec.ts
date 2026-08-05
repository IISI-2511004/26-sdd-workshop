// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import CategoryList from '@/components/sidebar/CategoryList.vue'
import { useSchedule } from '@/composables/useSchedule'
import type { Category } from '@/domain/types'

/**
 * T10 側邊欄事項種類清單。
 *
 * 分層界線（04-dev-plan.md §6.1）：本檔不得斷言像素尺寸（12px、4px）或
 * computed color——那些由 E2E 的 AC-06 負責。inline style 的
 * background-color 是 DOM 屬性值而非 computed style，可以斷言。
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

/**
 * jsdom（cssstyle）將 style 屬性中的顏色值序列化為 rgb() 格式，
 * 無論綁定時寫入的是十六進位或其他格式（實測即使用字串 `:style` 綁定
 * 亦同）。故此處換算為 jsdom 序列化後的預期值再比對，而非比對原始色碼
 * 字面字串——比對對象仍是 DOM 屬性值本身，非 computed style。
 */
const hexToRgb = (hex: string): string => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgb(${r}, ${g}, ${b})`
}

const makeCategories = (): Category[] => [
  { id: 'c-1', name: '工作', color: '#2a78d6', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'c-2', name: '個人', color: '#16a085', createdAt: '2026-01-02T00:00:00.000Z' },
  { id: 'c-3', name: '會議', color: '#e07a5f', createdAt: '2026-01-03T00:00:00.000Z' },
  { id: 'c-4', name: '提醒', color: '#f2b705', createdAt: '2026-01-04T00:00:00.000Z' },
  { id: 'c-5', name: '健康/運動', color: '#e0518a', createdAt: '2026-01-05T00:00:00.000Z' },
  { id: 'c-6', name: '學習', color: '#7c5cff', createdAt: '2026-01-06T00:00:00.000Z' },
  { id: 'c-7', name: '家庭', color: '#8d6e63', createdAt: '2026-01-07T00:00:00.000Z' },
]

beforeEach(() => {
  useSchedule().__resetForTest(new FakeStorage())
})

describe('T10 側邊欄事項種類清單', () => {
  it('案例 1：區塊標題為「事項種類」，新增按鈕文字含「新增」', () => {
    const wrapper = mount(CategoryList)
    expect(wrapper.text()).toContain('事項種類')
    const addBtn = wrapper.find('[data-testid="category-add-btn"]')
    expect(addBtn.exists()).toBe(true)
    expect(addBtn.text()).toContain('新增')
  })

  it('案例 2：給 7 個種類，渲染 7 個 category-item，順序等於傳入順序', () => {
    useSchedule().state.categories = makeCategories()
    const wrapper = mount(CategoryList)
    const items = wrapper.findAll('[data-testid="category-item"]')
    expect(items).toHaveLength(7)
    const categories = makeCategories()
    items.forEach((item, index) => {
      expect(item.attributes('data-category-id')).toBe(categories[index]!.id)
    })
  })

  it('案例 3：每列含 category-swatch-dot，data-color 與 inline background-color 皆為該種類色碼', () => {
    const categories = makeCategories()
    useSchedule().state.categories = categories
    const wrapper = mount(CategoryList)
    const dots = wrapper.findAll('[data-testid="category-swatch-dot"]')
    expect(dots).toHaveLength(7)
    dots.forEach((dot, index) => {
      const color = categories[index]!.color
      expect(dot.attributes('data-color')).toBe(color)
      expect(dot.attributes('style')).toContain(`background-color: ${hexToRgb(color)}`)
    })
  })

  it('案例 4：每列 data-category-id 等於該種類 id', () => {
    const categories = makeCategories()
    useSchedule().state.categories = categories
    const wrapper = mount(CategoryList)
    const items = wrapper.findAll('[data-testid="category-item"]')
    expect(items.map((item) => item.attributes('data-category-id'))).toEqual(
      categories.map((c) => c.id),
    )
  })

  it('案例 5：點擊「＋ 新增」emit openCategoryForm，參數為 undefined', async () => {
    useSchedule().state.categories = makeCategories()
    const wrapper = mount(CategoryList)
    await wrapper.find('[data-testid="category-add-btn"]').trigger('click')
    expect(wrapper.emitted('openCategoryForm')).toHaveLength(1)
    expect(wrapper.emitted('openCategoryForm')![0]).toEqual([undefined])
  })

  it('案例 6：點擊第 3 列 emit openCategoryForm("c-3")', async () => {
    useSchedule().state.categories = makeCategories()
    const wrapper = mount(CategoryList)
    const items = wrapper.findAll('[data-testid="category-item"]')
    await items[2]!.trigger('click')
    expect(wrapper.emitted('openCategoryForm')).toHaveLength(1)
    expect(wrapper.emitted('openCategoryForm')![0]).toEqual(['c-3'])
  })
})

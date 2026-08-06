// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CategoryFormDialog from '@/components/dialogs/CategoryFormDialog.vue'
import { PALETTE, ERROR_MESSAGES } from '@/domain/constants'
import type { Category } from '@/domain/types'

/**
 * T20 種類表單對話框（04-dev-plan.md §T20 案例 1~8，額外必測見 PA-5）。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言 DOM 結構、文字、屬性、value、emits，不斷言像素尺寸或 computed color。
 * 色票的 inline background-color 屬 DOM 屬性值，可斷言，惟 jsdom 會把十六進位
 * 正規化為 rgb(r, g, b)，故沿用 CategoryList.spec.ts 既有的 hexToRgb() 手法。
 */

const hexToRgb = (hex: string): string => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgb(${r}, ${g}, ${b})`
}

const sampleCategory: Category = {
  id: 'c-3',
  name: '會議',
  color: '#e07a5f',
  createdAt: '2026-01-03T00:00:00.000Z',
}

describe('T20 種類表單對話框', () => {
  it('案例 1：mode=create → 標題「新增事項種類」，無 category-delete，名稱空、選色為 PALETTE[0]', () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    expect(wrapper.find('[data-testid="category-dialog-title"]').text()).toBe('新增事項種類')
    expect(wrapper.find('[data-testid="category-delete"]').exists()).toBe(false)
    const nameInput = wrapper.find('[data-testid="category-name"]')
    expect((nameInput.element as HTMLInputElement).value).toBe('')
    const selected = wrapper.find('[data-testid="category-color-swatch"][data-selected="true"]')
    expect(selected.attributes('data-color')).toBe(PALETTE[0])
  })

  it('案例 2：mode=edit → 標題「編輯事項種類」，category-delete 存在，名稱與選色帶入現值', () => {
    const wrapper = mount(CategoryFormDialog, {
      props: { zIndex: 1010, mode: 'edit', category: sampleCategory },
    })
    expect(wrapper.find('[data-testid="category-dialog-title"]').text()).toBe('編輯事項種類')
    expect(wrapper.find('[data-testid="category-delete"]').exists()).toBe(true)
    const nameInput = wrapper.find('[data-testid="category-name"]')
    expect((nameInput.element as HTMLInputElement).value).toBe(sampleCategory.name)
    const selected = wrapper.find('[data-testid="category-color-swatch"][data-selected="true"]')
    expect(selected.attributes('data-color')).toBe(sampleCategory.color)
  })

  it('案例 3：名稱欄 placeholder「例如：旅遊」、maxlength=50，輸入 2 字後 char-counter 顯示 2/50', async () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    const nameInput = wrapper.find('[data-testid="category-name"]')
    expect(nameInput.attributes('placeholder')).toBe('例如：旅遊')
    expect(nameInput.attributes('maxlength')).toBe('50')
    await nameInput.setValue('旅遊')
    expect(wrapper.find('[data-testid="char-counter"]').text()).toBe('2/50')
  })

  it('案例 4：渲染 10 個 category-color-swatch，data-color 依序等於 PALETTE', () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    const swatches = wrapper.findAll('[data-testid="category-color-swatch"]')
    expect(swatches).toHaveLength(10)
    expect(swatches.map((s) => s.attributes('data-color'))).toEqual([...PALETTE])
  })

  it('案例 5：目前選取的色票 data-selected=true，其餘 false；點另一色票後選取狀態轉移', async () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    const swatches = wrapper.findAll('[data-testid="category-color-swatch"]')
    expect(swatches[0]!.attributes('data-selected')).toBe('true')
    swatches.slice(1).forEach((s) => expect(s.attributes('data-selected')).toBe('false'))

    await swatches[2]!.trigger('click')
    const swatchesAfter = wrapper.findAll('[data-testid="category-color-swatch"]')
    expect(swatchesAfter[2]!.attributes('data-selected')).toBe('true')
    expect(swatchesAfter[0]!.attributes('data-selected')).toBe('false')
  })

  it('色票 inline background-color 等於該色碼（jsdom 正規化為 rgb）', () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    const swatches = wrapper.findAll('[data-testid="category-color-swatch"]')
    swatches.forEach((s, i) => {
      expect(s.attributes('style')).toContain(`background-color: ${hexToRgb(PALETTE[i]!)}`)
    })
  })

  it('案例 6：名稱留空點 category-save → dialog-error 為「請輸入名稱」，不 emit submit', async () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    await wrapper.find('[data-testid="category-save"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-04'])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('案例 6b：名稱僅空白字元「   」點 category-save → dialog-error 為「請輸入名稱」，不 emit submit', async () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    await wrapper.find('[data-testid="category-name"]').setValue('   ')
    await wrapper.find('[data-testid="category-save"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-04'])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('無錯誤時 dialog-error 不存在', () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    expect(wrapper.find('[data-testid="dialog-error"]').exists()).toBe(false)
  })

  it('案例 7：合法輸入點儲存 → emit submit({ name, color })', async () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    await wrapper.find('[data-testid="category-name"]').setValue('旅遊')
    const swatches = wrapper.findAll('[data-testid="category-color-swatch"]')
    await swatches[4]!.trigger('click')
    await wrapper.find('[data-testid="category-save"]').trigger('click')
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('submit')![0]).toEqual([{ name: '旅遊', color: PALETTE[4] }])
  })

  it('案例 8：mode=edit 時不存在 todo-new-category-btn（本元件無巢狀新增入口）', () => {
    const wrapper = mount(CategoryFormDialog, {
      props: { zIndex: 1010, mode: 'edit', category: sampleCategory },
    })
    expect(wrapper.find('[data-testid="todo-new-category-btn"]').exists()).toBe(false)
  })

  it('點 category-cancel emit close', async () => {
    const wrapper = mount(CategoryFormDialog, { props: { zIndex: 1010, mode: 'create' } })
    await wrapper.find('[data-testid="category-cancel"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('額外必測（PA-5）：errorCode E-06 → dialog-error 顯示「至少須保留一個事項種類」', () => {
    const wrapper = mount(CategoryFormDialog, {
      props: { zIndex: 1010, mode: 'edit', category: sampleCategory, errorCode: 'E-06' },
    })
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-06'])
  })

  it('額外必測（PA-5）：errorCode E-05 與 errorCount 3 → dialog-error 顯示「此種類尚有3筆待辦，無法刪除」', () => {
    const wrapper = mount(CategoryFormDialog, {
      props: { zIndex: 1010, mode: 'edit', category: sampleCategory, errorCode: 'E-05', errorCount: 3 },
    })
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-05'](3))
  })

  it('額外必測（PA-5）：mode=edit 點 category-delete → emit requestDelete', async () => {
    const wrapper = mount(CategoryFormDialog, {
      props: { zIndex: 1010, mode: 'edit', category: sampleCategory },
    })
    await wrapper.find('[data-testid="category-delete"]').trigger('click')
    expect(wrapper.emitted('requestDelete')).toHaveLength(1)
  })

  it('內部驗證錯誤（E-04）優先於 errorCode prop 顯示', async () => {
    const wrapper = mount(CategoryFormDialog, {
      props: { zIndex: 1010, mode: 'edit', category: sampleCategory, errorCode: 'E-06' },
    })
    await wrapper.find('[data-testid="category-name"]').setValue('')
    await wrapper.find('[data-testid="category-save"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-04'])
  })
})

// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BrandBar from '@/components/sidebar/BrandBar.vue'

/**
 * T09 側邊欄品牌區。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言 DOM 結構、文字內容、data-testid 與 emits，
 * 不斷言像素尺寸（26px、10px…）或 computed color，那屬 E2E 的 AC-06。
 */

describe('BrandBar', () => {
  it('案例 1：品牌方塊內文字為「曆」，品牌名稱為「行事曆待辦」', () => {
    const wrapper = mount(BrandBar)
    const brand = wrapper.find('[data-testid="brand"]')
    expect(brand.exists()).toBe(true)
    expect(brand.find('.brand-icon').text()).toBe('曆')
    expect(brand.find('.brand-name').text()).toBe('行事曆待辦')
  })

  it('案例 2：主行動按鈕 data-testid 為 add-todo-btn，文字含「新增待辦事項」', () => {
    const wrapper = mount(BrandBar)
    const btn = wrapper.find('[data-testid="add-todo-btn"]')
    expect(btn.exists()).toBe(true)
    expect(btn.text()).toContain('新增待辦事項')
  })

  it('案例 3：點擊主行動按鈕 emit openTodoForm 一次', async () => {
    const wrapper = mount(BrandBar)
    await wrapper.find('[data-testid="add-todo-btn"]').trigger('click')
    expect(wrapper.emitted('openTodoForm')).toHaveLength(1)
  })
})

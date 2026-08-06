// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseDialog from '@/components/dialogs/BaseDialog.vue'

/**
 * T17 對話框基礎元件 — BaseDialog。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言 DOM 結構、inline style 屬性字串與 emits，
 * 不斷言 computed color 或實際像素版面，那屬 E2E 的 G3 範疇。
 */

describe('BaseDialog', () => {
  it('案例 1：點擊 dialog-overlay emit close 一次', async () => {
    const wrapper = mount(BaseDialog, { props: { width: 440, zIndex: 1000 } })
    await wrapper.find('[data-testid="dialog-overlay"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('案例 2：點擊對話框內部元素不 emit close（事件不冒泡至遮罩）', async () => {
    const wrapper = mount(BaseDialog, {
      props: { width: 440, zIndex: 1000 },
      slots: { default: '<button class="inner-btn">內部按鈕</button>' },
    })
    await wrapper.find('.inner-btn').trigger('click')
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('案例 3：width 440 → 對話框根元素 inline style width 為 440px', () => {
    const wrapper = mount(BaseDialog, { props: { width: 440, zIndex: 1000 } })
    const dialog = wrapper.find('[data-testid="dialog-overlay"] > *')
    expect(dialog.attributes('style')).toContain('width: 440px')
  })

  it('案例 4：zIndex 1010 → inline style z-index 為 1010', () => {
    const wrapper = mount(BaseDialog, { props: { width: 380, zIndex: 1010 } })
    const overlay = wrapper.find('[data-testid="dialog-overlay"]')
    expect(overlay.attributes('style')).toContain('z-index: 1010')
  })

  it('以 slot 承載對話框內容', () => {
    const wrapper = mount(BaseDialog, {
      props: { width: 440, zIndex: 1000 },
      slots: { default: '<div class="slot-content">內容</div>' },
    })
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })
})

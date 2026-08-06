// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ConfirmDialog from '@/components/dialogs/ConfirmDialog.vue'
import { confirmDeleteMessage } from '@/domain/constants'

/**
 * T17 對話框基礎元件 — ConfirmDialog。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言 DOM 結構、文字內容與 emits。
 */

describe('ConfirmDialog', () => {
  it('案例 8：顯示傳入的 message', () => {
    const wrapper = mount(ConfirmDialog, { props: { message: '任意訊息', zIndex: 1010 } })
    expect(wrapper.find('[data-testid="confirm-message"]').text()).toBe('任意訊息')
  })

  it('案例 8：點 confirm-ok emit confirm', async () => {
    const wrapper = mount(ConfirmDialog, { props: { message: '任意訊息', zIndex: 1010 } })
    await wrapper.find('[data-testid="confirm-ok"]').trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('案例 8：點 confirm-cancel emit cancel', async () => {
    const wrapper = mount(ConfirmDialog, { props: { message: '任意訊息', zIndex: 1010 } })
    await wrapper.find('[data-testid="confirm-cancel"]').trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('confirm-dialog 根元素存在', () => {
    const wrapper = mount(ConfirmDialog, { props: { message: '任意訊息', zIndex: 1010 } })
    expect(wrapper.find('[data-testid="confirm-dialog"]').exists()).toBe(true)
  })

  it('confirm-cancel 文案為「取消」、confirm-ok 文案為「刪除」', () => {
    const wrapper = mount(ConfirmDialog, { props: { message: '任意訊息', zIndex: 1010 } })
    expect(wrapper.find('[data-testid="confirm-cancel"]').text()).toBe('取消')
    expect(wrapper.find('[data-testid="confirm-ok"]').text()).toBe('刪除')
  })

  it('額外案例：搭配 confirmDeleteMessage 逐字顯示', () => {
    const message = confirmDeleteMessage('專案進度會議')
    const wrapper = mount(ConfirmDialog, { props: { message, zIndex: 1010 } })
    expect(wrapper.find('[data-testid="confirm-message"]').text()).toBe(message)
  })
})

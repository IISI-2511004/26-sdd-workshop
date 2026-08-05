// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CharCounter from '@/components/common/CharCounter.vue'

/**
 * T17 對話框基礎元件 — CharCounter。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言文字內容與 data-testid，不斷言像素定位。
 */

describe('CharCounter', () => {
  it('案例 9：{ current: 6, max: 100 } → 文字 6/100', () => {
    const wrapper = mount(CharCounter, { props: { current: 6, max: 100 } })
    expect(wrapper.find('[data-testid="char-counter"]').text()).toBe('6/100')
  })

  it('案例 10：{ current: 2, max: 50 } → 文字 2/50', () => {
    const wrapper = mount(CharCounter, { props: { current: 2, max: 50 } })
    expect(wrapper.find('[data-testid="char-counter"]').text()).toBe('2/50')
  })
})

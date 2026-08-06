// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import TimeGrid from '@/components/views/TimeGrid.vue'
import { HOUR_HEIGHT_PX } from '@/domain/constants'

/**
 * T13 TimeGrid（當日／當週檢視共用時間格）。
 *
 * 分層界線（04-dev-plan.md §6.1、任務說明）：jsdom 無版面引擎
 * （getBoundingClientRect 恆回 0）、不解析 CSS 自訂屬性，本檔**不得**斷言
 * computed style 或版面實際像素。62px（time-gutter 寬）以讀取元件原始碼
 * 字串斷言（同 App.spec.ts 的 readCss 手法，此處目標是 .vue 檔的 <style>
 * 區塊而非獨立 CSS 檔）；scrollTop 屬 DOM 屬性、可讀可寫，故可直接斷言。
 */

const readComponentSource = (): string =>
  readFileSync(resolve(process.cwd(), 'src/components/views/TimeGrid.vue'), 'utf-8')

describe('T13 TimeGrid', () => {
  it('案例 1：渲染 24 個 [data-hour] 列，data-hour 分別為 0~23', () => {
    const wrapper = mount(TimeGrid)
    const rows = wrapper.findAll('[data-hour]')
    expect(rows).toHaveLength(24)
    rows.forEach((row, index) => {
      expect(row.attributes('data-hour')).toBe(String(index))
    })
  })

  it('案例 2：時刻標籤共 24 個，含 00:00、07:00、23:00（小時補零）', () => {
    const wrapper = mount(TimeGrid)
    const rows = wrapper.findAll('[data-hour]')
    expect(rows).toHaveLength(24)
    expect(rows[0]?.text()).toBe('00:00')
    expect(rows[7]?.text()).toBe('07:00')
    expect(rows[23]?.text()).toBe('23:00')
  })

  it('案例 3：time-gutter 存在，其寬度以 CSS 定值 62px 寫入元件樣式（不斷言 computed 像素）', () => {
    const wrapper = mount(TimeGrid)
    expect(wrapper.find('[data-testid="time-gutter"]').exists()).toBe(true)
    expect(readComponentSource()).toContain('62px')
  })

  it('案例 4：呼叫 scrollToHour(7) 後 time-grid 容器 scrollTop === 336', async () => {
    const wrapper = mount(TimeGrid)
    const grid = wrapper.find('[data-testid="time-grid"]')
    expect(grid.exists()).toBe(true)

    ;(wrapper.vm as unknown as { scrollToHour: (hour: number) => void }).scrollToHour(7)
    await wrapper.vm.$nextTick()

    expect(grid.element.scrollTop).toBe(7 * HOUR_HEIGHT_PX)
    expect(grid.element.scrollTop).toBe(336)
  })

  it('time-grid 根容器帶 data-testid="time-grid"', () => {
    const wrapper = mount(TimeGrid)
    expect(wrapper.find('[data-testid="time-grid"]').exists()).toBe(true)
  })
})

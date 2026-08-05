import { describe, it, expect } from 'vitest'
import { isRealCalendarDate, isValidClockTime, validateTodo } from '@/domain/validation'
import type { Category } from '@/domain/types'

/**
 * 外審 finding F1／F2 的修正驗證（02-sa-spec.md Revision R3）。
 *
 * 這兩條在正常 UI 操作下都不可達（日期欄是 `<input type="date">`、
 * 種類欄是 `<select>`），但**經 DevTools 或直接呼叫 action 即可繞過**。
 * 缺了這層驗證，孤兒參照與不存在的日期會直接進入狀態層。
 */

const categories: Category[] = [
  { id: 'c-1', name: '工作', color: '#2a78d6', createdAt: '2026-08-01T00:00:00.000Z' },
  { id: 'c-2', name: '個人', color: '#16a085', createdAt: '2026-08-01T00:00:01.000Z' },
]

const validInput = (over: Record<string, string> = {}) => ({
  subject: '專案進度會議',
  categoryId: 'c-1',
  date: '2026-08-05',
  startTime: '09:00',
  endTime: '10:00',
  ...over,
})

describe('F1：真實日曆日判定', () => {
  it('接受真實存在的日期', () => {
    expect(isRealCalendarDate('2026-08-05')).toBe(true)
    expect(isRealCalendarDate('2024-02-29')).toBe(true) // 閏年
    expect(isRealCalendarDate('2026-12-31')).toBe(true)
  })

  it('拒絕格式正確但不存在的日期', () => {
    expect(isRealCalendarDate('2026-02-31')).toBe(false)
    expect(isRealCalendarDate('2026-13-99')).toBe(false)
    expect(isRealCalendarDate('2026-04-31')).toBe(false)
    expect(isRealCalendarDate('2026-00-10')).toBe(false)
    expect(isRealCalendarDate('2026-08-00')).toBe(false)
    expect(isRealCalendarDate('2025-02-29')).toBe(false) // 非閏年
  })

  it('拒絕格式本身不合法者', () => {
    expect(isRealCalendarDate('2026-8-5')).toBe(false) // 未補零
    expect(isRealCalendarDate('')).toBe(false)
    expect(isRealCalendarDate('not-a-date')).toBe(false)
  })
})

describe('F1：時分值域判定', () => {
  it('接受合法時分', () => {
    expect(isValidClockTime('00:00')).toBe(true)
    expect(isValidClockTime('09:30')).toBe(true)
    expect(isValidClockTime('23:59')).toBe(true)
  })

  it('拒絕格式正確但值域越界的時間', () => {
    expect(isValidClockTime('24:00')).toBe(false)
    expect(isValidClockTime('25:00')).toBe(false)
    expect(isValidClockTime('09:60')).toBe(false)
    expect(isValidClockTime('99:99')).toBe(false)
  })

  it('拒絕格式本身不合法者', () => {
    expect(isValidClockTime('9:00')).toBe(false) // 未補零
    expect(isValidClockTime('')).toBe(false)
  })
})

describe('F2：validateTodo 需檢查種類存在與值域（Revision R3）', () => {
  it('合法輸入通過', () => {
    expect(validateTodo(validInput(), categories)).toBeNull()
  })

  it('categoryId 不存在於清單 → E-08', () => {
    expect(validateTodo(validInput({ categoryId: 'c-不存在' }), categories)).toBe('E-08')
    expect(validateTodo(validInput({ categoryId: '' }), categories)).toBe('E-08')
  })

  it('日期格式正確但不存在 → E-02', () => {
    expect(validateTodo(validInput({ date: '2026-02-31' }), categories)).toBe('E-02')
    expect(validateTodo(validInput({ date: '2026-13-99' }), categories)).toBe('E-02')
  })

  it('時間格式正確但值域越界 → E-03', () => {
    expect(validateTodo(validInput({ startTime: '25:00', endTime: '26:00' }), categories)).toBe('E-03')
    expect(validateTodo(validInput({ startTime: '09:60', endTime: '10:60' }), categories)).toBe('E-03')
  })

  it('驗證順序：主旨空白優先於種類不存在', () => {
    expect(validateTodo(validInput({ subject: '', categoryId: '不存在' }), categories)).toBe('E-01')
  })

  it('驗證順序：種類不存在優先於時間越界（E-08 於 E-03 之後但先於寫入）', () => {
    // 依 R3，順序為 E-01 → E-02 → E-03 → E-08
    expect(validateTodo(validInput({ categoryId: '不存在', endTime: '09:00' }), categories)).toBe('E-03')
  })
})

/**
 * 複審（07c）在 F1 的修正中指出的兩處殘留，逐條反例。
 */
describe('複審殘留 R-1：早期四位數年份不應被誤擋', () => {
  it('0050-01-01 等早期年份為合法日曆日', () => {
    // JS 的 `new Date(y, m, d)` 對 0~99 的年份會映射到 1900~1999，
    // 逐欄比對時會誤判為「被正規化過」而擋掉合法的四位數年份。
    expect(isRealCalendarDate('0050-01-01')).toBe(true)
    expect(isRealCalendarDate('0099-12-31')).toBe(true)
    expect(isRealCalendarDate('0004-02-29')).toBe(true) // 西元 4 年為閏年
  })

  it('早期年份的不存在日期仍應被擋', () => {
    expect(isRealCalendarDate('0050-02-30')).toBe(false)
    expect(isRealCalendarDate('0100-02-29')).toBe(false) // 100 年非閏年
  })
})

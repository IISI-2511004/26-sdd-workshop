import { describe, it, expect } from 'vitest'
import {
  todayString,
  addDays,
  addMonths,
  shiftAnchor,
  weekRange,
  monthGrid,
  weekdayIndex,
  isWeekend,
  isSameMonth,
  formatRangeTitle,
  formatDayHeading,
} from '@/domain/dateRange'

describe('T03 addDays', () => {
  it('案例1：一般加日', () => {
    expect(addDays('2026-08-05', 1)).toBe('2026-08-06')
  })

  it('案例2：跨年回退', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
  })
})

describe('T03 addMonths', () => {
  it('案例3：月加減陷阱（1/31 +1月 → 2/28）', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
  })

  it('案例4：3/31 -1月 → 2/28', () => {
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28')
  })

  it('案例5：閏年 2/29 +12月 → 隔年 2/28', () => {
    expect(addMonths('2024-02-29', 12)).toBe('2025-02-28')
  })

  it('案例6：跨年 12/25 +1月 → 隔年 1/25', () => {
    expect(addMonths('2026-12-25', 1)).toBe('2027-01-25')
  })
})

describe('T03 shiftAnchor', () => {
  it('案例7：day 模式 +1', () => {
    expect(shiftAnchor('2026-08-05', 'day', 1)).toBe('2026-08-06')
  })

  it('案例8：week 模式 +1（即 +7 天）', () => {
    expect(shiftAnchor('2026-08-05', 'week', 1)).toBe('2026-08-12')
  })

  it('案例9：month 模式 -1', () => {
    expect(shiftAnchor('2026-08-05', 'month', -1)).toBe('2026-07-05')
  })
})

describe('T03 weekRange', () => {
  it('案例10：週日起算', () => {
    expect(weekRange('2026-08-05')).toEqual({ start: '2026-08-02', end: '2026-08-08' })
  })

  it('案例11：錨點本身即週日', () => {
    expect(weekRange('2026-08-02')).toEqual({ start: '2026-08-02', end: '2026-08-08' })
  })
})

describe('T03 monthGrid', () => {
  it('案例12：42 筆，首格回推至當週週日，末格延伸至下月', () => {
    const grid = monthGrid('2026-08-05')
    expect(grid).toHaveLength(42)
    expect(grid[0]).toBe('2026-07-26')
    expect(grid[41]).toBe('2026-09-05')
  })

  it('案例13：2 月僅 28 天時仍為 42 筆，首格為當月 1 日所屬週的週日', () => {
    // 2026-02-01 本身即為週日（node -e 驗證：Sun Feb 01 2026），故首格即為當月 1 日
    const grid = monthGrid('2026-02-01')
    expect(grid).toHaveLength(42)
    expect(grid[0]).toBe('2026-02-01')
  })
})

describe('T03 formatRangeTitle', () => {
  it('案例14：day 模式，月日不補零', () => {
    expect(formatRangeTitle('2026-08-05', 'day')).toBe('2026年8月5日')
  })

  it('案例15：week 模式，EN DASH 前後各一空格', () => {
    expect(formatRangeTitle('2026-08-05', 'week')).toBe('8月2日 – 8月8日')
  })

  it('案例16：month 模式', () => {
    expect(formatRangeTitle('2026-08-05', 'month')).toBe('2026年8月')
  })

  it('案例17：跨月週標題', () => {
    expect(formatRangeTitle('2026-08-31', 'week')).toBe('8月30日 – 9月5日')
  })
})

describe('T03 isWeekend', () => {
  it('案例18：週六為 true，週三為 false', () => {
    expect(isWeekend('2026-08-08')).toBe(true)
    expect(isWeekend('2026-08-05')).toBe(false)
  })
})

describe('T03 todayString', () => {
  it('案例19：以本地時區日曆日為準，不得用 toISOString()', () => {
    expect(todayString(new Date('2026-08-05T23:30:00'))).toBe('2026-08-05')
  })
})

describe('T03 weekdayIndex／isSameMonth／formatDayHeading（介面補充驗證，供後續任務依賴）', () => {
  it('weekdayIndex：0=週日…6=週六', () => {
    expect(weekdayIndex('2026-08-02')).toBe(0)
    expect(weekdayIndex('2026-08-08')).toBe(6)
    expect(weekdayIndex('2026-08-05')).toBe(3)
  })

  it('isSameMonth：同年同月為 true，否則 false', () => {
    expect(isSameMonth('2026-08-01', '2026-08-31')).toBe(true)
    expect(isSameMonth('2026-08-01', '2026-09-01')).toBe(false)
    expect(isSameMonth('2026-08-01', '2025-08-01')).toBe(false)
  })

  it('formatDayHeading：回傳不補零的日與星期全名', () => {
    expect(formatDayHeading('2026-08-05')).toEqual({ dayNumber: 5, weekdayFull: '星期三' })
  })
})

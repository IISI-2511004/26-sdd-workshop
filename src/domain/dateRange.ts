/**
 * 日期區間純函式（T03）。
 *
 * 全域約束（04-dev-plan.md §1.1）：`src/domain/**` 零 Vue 相依、零副作用，
 * 不得碰 `window`／`localStorage`／`Date.now()` 以外的環境。
 * 一律以本地時區組字串，禁用 `toISOString()`（那是 UTC，會在台灣時區晚間退成前一天）。
 */
import type { DateString, ViewMode } from './types'
import { WEEKDAY_FULL, DASH_WEEK_TITLE } from './constants'
import type { WeekdayIndex } from './constants'

/** 一律以本地時區組字串，禁用 toISOString() */
function toDateString(dt: Date): DateString {
  const p = (v: number) => String(v).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
}

/** 將 'YYYY-MM-DD' 解析為當地時區 00:00 的 Date */
function parseDate(d: DateString): Date {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, day)
}

export function todayString(now: Date = new Date()): DateString {
  return toDateString(now)
}

export function addDays(d: DateString, n: number): DateString {
  const dt = parseDate(d)
  return toDateString(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n))
}

// 月加減必須先把日設為 1，加完月再夾住日；直接 setMonth 會讓 1/31 溢位成 3/3。
export function addMonths(d: DateString, n: number): DateString {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  const base = new Date(y, m - 1 + n, 1) // 日固定為 1，避免溢位
  const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()
  return toDateString(new Date(base.getFullYear(), base.getMonth(), Math.min(day, lastDay)))
}

export function shiftAnchor(d: DateString, mode: ViewMode, dir: -1 | 1): DateString {
  if (mode === 'day') return addDays(d, dir)
  if (mode === 'week') return addDays(d, dir * 7)
  return addMonths(d, dir)
}

export function weekdayIndex(d: DateString): WeekdayIndex {
  // Date.prototype.getDay() 依 ECMA-262 規範必回 0~6，此處為規範保證的收窄，
  // 不是「以防萬一」的斷言；有了它，WEEKDAY_FULL 的索引存取即為型別安全。
  return parseDate(d).getDay() as WeekdayIndex
}

export function weekRange(d: DateString): { start: DateString; end: DateString } {
  const start = addDays(d, -weekdayIndex(d))
  const end = addDays(start, 6)
  return { start, end }
}

export function monthGrid(d: DateString): DateString[] {
  const [y, m] = d.split('-').map(Number) as [number, number, number]
  const firstOfMonth = toDateString(new Date(y, m - 1, 1))
  const gridStart = addDays(firstOfMonth, -weekdayIndex(firstOfMonth))
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
}

export function isWeekend(d: DateString): boolean {
  const idx = weekdayIndex(d)
  return idx === 0 || idx === 6
}

export function isSameMonth(a: DateString, b: DateString): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

export function formatRangeTitle(d: DateString, mode: ViewMode): string {
  const dt = parseDate(d)
  if (mode === 'day') {
    return `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`
  }
  if (mode === 'month') {
    return `${dt.getFullYear()}年${dt.getMonth() + 1}月`
  }
  const { start, end } = weekRange(d)
  const startDt = parseDate(start)
  const endDt = parseDate(end)
  const startLabel = `${startDt.getMonth() + 1}月${startDt.getDate()}日`
  const endLabel = `${endDt.getMonth() + 1}月${endDt.getDate()}日`
  return `${startLabel}${DASH_WEEK_TITLE}${endLabel}`
}

export function formatDayHeading(d: DateString): { dayNumber: number; weekdayFull: string } {
  return { dayNumber: parseDate(d).getDate(), weekdayFull: WEEKDAY_FULL[weekdayIndex(d)] }
}

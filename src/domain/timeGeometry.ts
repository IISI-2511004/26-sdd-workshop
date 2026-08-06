/**
 * 時間 → 像素換算（純函式，零副作用，見 03-sd-design.md §5.2）。
 */
import type { TimeString } from './types'
import { HOUR_HEIGHT_PX, MIN_EVENT_HEIGHT_PX, SCROLL_TO_HOUR } from './constants'

const MINUTES_PER_HOUR = 60

/** 'HH:mm' 轉為當日累計分鐘數 */
export function minutesOf(t: TimeString): number {
  const [hourStr, minuteStr] = t.split(':')
  return Number(hourStr) * MINUTES_PER_HOUR + Number(minuteStr)
}

/** 時刻對應的縱向像素位置 */
export function topPx(t: TimeString): number {
  return (minutesOf(t) / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX
}

/** 事件方塊高度，夾制最小高度 MIN_EVENT_HEIGHT_PX */
export function heightPx(start: TimeString, end: TimeString): number {
  const raw = ((minutesOf(end) - minutesOf(start)) * HOUR_HEIGHT_PX) / MINUTES_PER_HOUR
  return Math.max(raw, MIN_EVENT_HEIGHT_PX)
}

/** 檢視預設捲動位置（捲至 SCROLL_TO_HOUR 整點） */
export function scrollTopForDefaultHour(): number {
  return SCROLL_TO_HOUR * HOUR_HEIGHT_PX
}

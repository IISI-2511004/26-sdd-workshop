/**
 * 色盤、預設種類、錯誤文案、格式化定死值、幾何常數、長度上限。
 *
 * 本檔是 03-sd-design.md §10.2「格式化定死表」的唯一落地位置。
 * 測試與實作共用同一組常數 —— 元件禁止自行組裝錯誤字串或格式化樣板。
 */
import type { PaletteColor, TimeString } from './types'

/** 固定 10 色色盤（BR-06），順序即色票在對話框中的排列順序 */
export const PALETTE: readonly PaletteColor[] = [
  '#2a78d6',
  '#16a085',
  '#e07a5f',
  '#f2b705',
  '#e0518a',
  '#7c5cff',
  '#8d6e63',
  '#26a69a',
  '#ef5350',
  '#5c6bc0',
]

/** 首次啟動時建立的 7 個預設事項種類（BR-11），順序即清單顯示順序 */
export const SEED_CATEGORIES: readonly { name: string; color: PaletteColor }[] = [
  { name: '工作', color: '#2a78d6' },
  { name: '個人', color: '#16a085' },
  { name: '會議', color: '#e07a5f' },
  { name: '提醒', color: '#f2b705' },
  { name: '健康/運動', color: '#e0518a' },
  { name: '學習', color: '#7c5cff' },
  { name: '家庭', color: '#8d6e63' },
]

/**
 * 錯誤訊息的**唯一來源**（02-sa-spec.md §5.8）。
 * E-05 需帶入引用筆數，故為函式；其餘為定值字串。
 */
export const ERROR_MESSAGES = {
  'E-01': '請輸入主旨',
  'E-02': '請選擇日期',
  'E-03': '迄時必須晚於起時（活動不跨日）',
  'E-04': '請輸入名稱',
  'E-05': (n: number) => `此種類尚有${n}筆待辦，無法刪除`,
  'E-06': '至少須保留一個事項種類',
  'E-07': '儲存失敗：瀏覽器儲存空間不足',
  // E-08 於正常 UI 操作下不可達（種類欄為下拉選單）；它的存在是為了讓
  // 繞過 UI 的寫入有明確且非靜默的失敗語意（Revision R3）
  'E-08': '指定的事項種類不存在',
} as const

/**
 * 星期名稱一律宣告為 7 元組（非 `readonly string[]`）。
 *
 * 理由：`tsconfig` 開了 `noUncheckedIndexedAccess`，以 `number` 索引陣列會得到
 * `string | undefined`，逼使呼叫端寫出「索引超界」的防禦分支——但 `getDay()` 依
 * ECMA-262 規範必回 0~6，該分支永遠不可能執行到。以元組型別搭配 `WeekdayIndex`
 * 聯集索引，型別即可證明存取安全，不必為不可能發生的情境寫錯誤處理
 * （CLAUDE.md 開發四大原則之「簡約優先」）。
 */
type WeekdayNames = readonly [string, string, string, string, string, string, string]

/** 星期索引，0 = 週日（BR-13 週日起算） */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** 星期全名，索引 0 = 週日 */
export const WEEKDAY_FULL: WeekdayNames = [
  '星期日',
  '星期一',
  '星期二',
  '星期三',
  '星期四',
  '星期五',
  '星期六',
]

/** 星期簡稱，索引 0 = 週日 */
export const WEEKDAY_SHORT: WeekdayNames = ['日', '一', '二', '三', '四', '五', '六']

/**
 * 當週標題分隔符：EN DASH（U+2013）＋前後各一半形空格。
 * 與 DASH_EVENT_TIME 不同 —— 兩者混用會讓 E2E 逐字比對失敗，
 * 而 hyphen 與 EN DASH 在等寬字型下幾乎無法目視分辨，除錯成本極高。
 */
export const DASH_WEEK_TITLE = ' – '

/** 事件方塊時間分隔符：EN DASH（U+2013），前後無空格 */
export const DASH_EVENT_TIME = '–'

/** 時間格幾何（ui-requirements.md §8） */
export const HOUR_HEIGHT_PX = 48
export const GUTTER_WIDTH_PX = 62
export const MIN_EVENT_HEIGHT_PX = 28
export const SCROLL_TO_HOUR = 7

/** 長度上限（BR-10、SA-D11） */
export const SUBJECT_MAX_LENGTH = 100
export const CATEGORY_NAME_MAX_LENGTH = 50

/** 時間可選範圍（SA-D2）：迄時嚴格晚於起時且不跨日，故上限為 23:59 */
export const TIME_MIN_START: TimeString = '00:00'
export const TIME_MAX_START: TimeString = '23:58'
export const TIME_MIN_END: TimeString = '00:01'
export const TIME_MAX_END: TimeString = '23:59'

/** 儲存契約（SD §3.4、SA-D8） */
export const STORAGE_KEY = 'personal-schedule'
export const CURRENT_SCHEMA_VERSION = 1

/** 刪除二次確認文案（SA-D5），直角引號與全形標點皆為定死值 */
export function confirmDeleteMessage(name: string): string {
  return `確定刪除「${name}」？此操作無法復原。`
}

/** 字數計數器文案（FR-27），斜線前後無空格 */
export function formatCounter(current: number, max: number): string {
  return `${current}/${max}`
}

/** 事件方塊第二行的時間文案（FR-08） */
export function formatEventTime(start: TimeString, end: TimeString): string {
  return `${start}${DASH_EVENT_TIME}${end}`
}

/** 當月檢視的溢出提示（FR-10），無空格 */
export function formatMoreCount(n: number): string {
  return `還有${n}項`
}

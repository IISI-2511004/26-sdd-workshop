/**
 * 待辦與種類的欄位驗證。純函式，回傳 `ErrorCode | null`（合法時為 `null`）。
 *
 * 長度上限由本層把關 —— UI 的 `maxlength` 只是防線之一，不可作為唯一防線。
 * 同理，種類存在性與日期／時間值域也由本層把關：正常 UI 用 `<select>`／
 * `<input type="date">` 限制取值，但經 DevTools 或直接呼叫 action 都能繞過。
 * （02-sa-spec.md Revision R3，外審 finding F1／F2）
 */
import type { Category, CategoryInput, ErrorCode, TodoInput } from './types'
import { CATEGORY_NAME_MAX_LENGTH, SUBJECT_MAX_LENGTH } from './constants'

/**
 * 兩個驗證函式的回傳型別刻意收窄為它們**實際可能回傳**的錯誤碼子集，
 * 而非整個 `ErrorCode` 聯集。
 *
 * 理由：呼叫端（表單對話框）要把錯誤碼餵給 `ERROR_MESSAGES` 取文案，而
 * `ERROR_MESSAGES['E-05']` 的型別是 `(n: number) => string`。若回傳型別含
 * E-05，呼叫端就得為「永遠不會發生」的情境寫一條函式分支，而任何 fallback
 * 值都會渲染出語意錯誤的訊息——靜默錯誤比明顯錯誤更難查。
 * 用型別把不可能的值擋在源頭，呼叫端就不必處理不可能的情境。
 */
export type TodoErrorCode = Extract<ErrorCode, 'E-01' | 'E-02' | 'E-03' | 'E-08'>
export type CategoryErrorCode = Extract<ErrorCode, 'E-04'>

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_RE = /^(\d{2}):(\d{2})$/

/**
 * 是否為**真實存在**的日曆日。
 *
 * 只比對正規表示式不夠 —— `2026-02-31`、`2026-13-99` 的外形完全合法。
 * 作法是以拆出的年月日建構本地 `Date`，再逐欄比對是否被正規化過：
 * `new Date(2026, 1, 31)` 會被 JS 自動轉成 3/3，逐欄比對即可識破。
 */
export function isRealCalendarDate(value: string): boolean {
  const m = DATE_RE.exec(value)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const dt = new Date(y, mo - 1, d)
  // `new Date(y, ...)` 對 0~99 的年份會映射到 1900~1999（ECMA-262 的兩位數年份
  // 相容規則），逐欄比對時會把合法的 0050、0099 誤判成「被正規化過」而擋掉。
  // 明確補設一次年份即可繞開該規則，且不影響月底／閏年的正規化偵測。
  // （外審複審 07c 於 F1 修正中指出的殘留）
  dt.setFullYear(y)
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d
}

/** 時分是否在合法值域內（小時 00~23、分鐘 00~59）。`25:00`、`09:60` 外形合法但值域越界。 */
export function isValidClockTime(value: string): boolean {
  const m = TIME_RE.exec(value)
  if (!m) return false
  const [h, min] = [Number(m[1]), Number(m[2])]
  return h >= 0 && h <= 23 && min >= 0 && min <= 59
}

/**
 * 待辦驗證。順序固定為 E-01 → E-02 → E-03 → E-08，多項同時不合法時回傳第一個。
 *
 * @param categories 目前的種類清單。用於 BR-03 的「**既有**」約束 —— 缺了它，
 *                   繞過 UI 的寫入會產生孤兒參照，當場違反 INV-01。
 */
export function validateTodo(input: TodoInput, categories: readonly Category[]): TodoErrorCode | null {
  if (input.subject.trim().length === 0 || input.subject.length > SUBJECT_MAX_LENGTH) {
    return 'E-01'
  }
  if (input.date.trim().length === 0 || !isRealCalendarDate(input.date)) {
    return 'E-02'
  }
  if (!isValidClockTime(input.startTime) || !isValidClockTime(input.endTime)) {
    return 'E-03'
  }
  // 時間比較直接用 'HH:mm' 字串字典序即可，不需轉數值——
  // 兩者皆補零且長度固定，字典序等價於時間序。
  if (input.endTime <= input.startTime) {
    return 'E-03'
  }
  if (!categories.some((c) => c.id === input.categoryId)) {
    return 'E-08'
  }
  return null
}

export function validateCategory(input: CategoryInput): CategoryErrorCode | null {
  if (input.name.trim().length === 0 || input.name.length > CATEGORY_NAME_MAX_LENGTH) {
    return 'E-04'
  }
  return null
}

/**
 * 待辦與種類的欄位驗證。純函式，回傳 `ErrorCode | null`（合法時為 `null`）。
 *
 * 長度上限由本層把關 —— UI 的 `maxlength` 只是防線之一，不可作為唯一防線。
 */
import type { CategoryInput, ErrorCode, TodoInput } from './types'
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
export type TodoErrorCode = Extract<ErrorCode, 'E-01' | 'E-02' | 'E-03'>
export type CategoryErrorCode = Extract<ErrorCode, 'E-04'>

/** 驗證順序固定為 E-01 → E-02 → E-03，多項同時不合法時回傳第一個 */
export function validateTodo(input: TodoInput): TodoErrorCode | null {
  if (input.subject.trim().length === 0 || input.subject.length > SUBJECT_MAX_LENGTH) {
    return 'E-01'
  }
  if (input.date.trim().length === 0) {
    return 'E-02'
  }
  // 時間比較直接用 'HH:mm' 字串字典序即可，不需轉數值——
  // 兩者皆補零且長度固定，字典序等價於時間序。
  if (input.endTime <= input.startTime) {
    return 'E-03'
  }
  return null
}

export function validateCategory(input: CategoryInput): CategoryErrorCode | null {
  if (input.name.trim().length === 0 || input.name.length > CATEGORY_NAME_MAX_LENGTH) {
    return 'E-04'
  }
  return null
}

/**
 * 種類參照計數與刪除可行性判定（SD §5.2；FR-21、BR-04、BR-08、SA-D1）。
 */

import type { ErrorCode, Todo } from './types'

/**
 * `canDelete` 實際可能回傳的錯誤碼子集。宣告成整個 `ErrorCode` 會讓呼叫端
 * 拿到永遠不可能出現的值（如 E-01），被迫寫轉換或 fallback ——
 * 用型別擋在源頭，呼叫端就不必處理不可能的情境（同 DEV-05 原則）。
 */
export type CategoryDeleteBlockCode = Extract<ErrorCode, 'E-05' | 'E-06'>

/** 計算有多少筆待辦引用了指定種類 */
export function referenceCount(categoryId: string, todos: readonly Todo[]): number {
  return todos.filter((todo) => todo.categoryId === categoryId).length
}

/**
 * 判定種類是否可刪除。
 *
 * 判定順序（SA-D1）：先判「被引用」（E-05），再判「至少保留一個」（E-06）。
 * 「被引用」是更具體且對使用者更有行動指引的原因，優先於「至少保留一個」的通則——
 * 唯一僅存且被引用時，必須回 E-05 而非 E-06。
 */
export function canDelete(
  categoryId: string,
  todos: readonly Todo[],
  totalCategories: number
): CategoryDeleteBlockCode | null {
  if (referenceCount(categoryId, todos) >= 1) return 'E-05'
  if (totalCategories === 1) return 'E-06'
  return null
}

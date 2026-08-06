import type { Category, PersistedState, Todo } from '@/domain/types'
import { PALETTE, SEED_CATEGORIES } from '@/domain/constants'

/**
 * NFR-04 容量估算工具（僅供開發與階段 6 量測使用，不在正式流程中被呼叫）。
 *
 * 設計容量上限為待辦 5,000 筆 ＋ 事項種類 50 個，須落在 localStorage
 * 約 5MB 的限額內。本模組提供合成資料產生器與位元組估算，
 * 讓該數字可被實際量測而非憑感覺宣稱。
 */

/** localStorage 單一 origin 的常見限額（5MB） */
export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024

/**
 * 估算序列化後的位元組數。
 *
 * 用 UTF-16 碼元數 × 2 估算，而非字串長度 —— 瀏覽器的 localStorage
 * 以 UTF-16 儲存，中文主旨每字佔 2 bytes 而非 1。以長度估算會嚴重低估。
 */
export function estimateStorageBytes(state: PersistedState): number {
  return JSON.stringify(state).length * 2
}

/** 產生指定規模的合成資料，供容量量測使用 */
export function buildSyntheticState(todoCount: number, categoryCount: number): PersistedState {
  const categories: Category[] = Array.from({ length: categoryCount }, (_, i) => ({
    id: `c-${String(i).padStart(6, '0')}`,
    // 取用實際會出現的中文名稱長度，避免以純 ASCII 低估位元組數
    name: `${SEED_CATEGORIES[i % SEED_CATEGORIES.length]!.name}-${i}`,
    color: PALETTE[i % PALETTE.length]!,
    createdAt: '2026-08-05T00:00:00.000Z',
  }))

  const todos: Todo[] = Array.from({ length: todoCount }, (_, i) => ({
    id: `t-${String(i).padStart(6, '0')}`,
    subject: `待辦事項主旨範例 ${i}`,
    categoryId: categories[i % categories.length]!.id,
    date: '2026-08-05',
    startTime: '09:00',
    endTime: '10:00',
    createdAt: '2026-08-05T00:00:00.000Z',
    updatedAt: '2026-08-05T00:00:00.000Z',
  }))

  return { schemaVersion: 1, theme: 'dark', categories, todos }
}

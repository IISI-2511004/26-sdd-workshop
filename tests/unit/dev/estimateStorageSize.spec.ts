import { describe, it, expect } from 'vitest'
import {
  STORAGE_QUOTA_BYTES,
  buildSyntheticState,
  estimateStorageBytes,
} from '@/dev/estimateStorageSize'
import { parseState } from '@/storage/scheduleStorage'

/** T23 案例 3：NFR-04 設計容量上限（待辦 5,000 筆 ＋ 種類 50 個）須落在 5MB 內 */

describe('NFR-04 容量估算', () => {
  it('估算以 UTF-16 計算（中文每字 2 bytes），非字串長度', () => {
    const state = buildSyntheticState(1, 1)
    expect(estimateStorageBytes(state)).toBe(JSON.stringify(state).length * 2)
  })

  it('設計容量上限（5,000 筆待辦 ＋ 50 個種類）小於 5MB 限額', () => {
    const state = buildSyntheticState(5000, 50)
    const bytes = estimateStorageBytes(state)

    expect(bytes).toBeLessThan(STORAGE_QUOTA_BYTES)
    // 留存實際數字，供階段 6 報告逐指標記錄
    expect(bytes).toBeGreaterThan(0)
  })

  it('合成資料本身合法 —— 通過 parseState 的六項檢查', () => {
    // 若合成資料不合法，容量數字就沒有代表性（測到的不是真實會被儲存的形狀）
    const state = buildSyntheticState(50, 5)
    expect(parseState(JSON.stringify(state))).not.toBeNull()
  })
})

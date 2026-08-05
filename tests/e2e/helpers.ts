import type { Page } from '@playwright/test'
import { STORAGE_KEY } from './testids'

/**
 * E2E 前置輔助 —— 落實 docs/03-sd-design.md §7 的 D7 一致性策略。
 *
 * G6（測試 harness 自身的 D7）：初始 localStorage **一律以 addInitScript 注入**，
 * 它在頁面任何腳本執行前跑；若改用導航後的 page.evaluate，應用早已完成 loadState()
 * 與 seed，測到的會是「seed 後又被覆蓋」的狀態 —— 以錯誤理由通過，比紅燈更危險。
 *
 * G4（今日 = 系統日期會隨執行日漂移）：固定時鐘必須在導航前安裝。
 */

/** 測試統一使用的固定「今日」。星期三，非月初月末，便於推算前後日與所屬週。 */
export const FIXED_NOW = new Date('2026-08-05T09:00:00')
export const FIXED_TODAY = '2026-08-05'

/**
 * 在頁面腳本執行前設定 localStorage 初始狀態。
 * @param state 傳入物件則寫入該狀態；傳入 null 代表「明確設為空」（首次啟動情境）。
 *              不呼叫本函式與呼叫它並傳 null 是兩回事 —— 後者才有斷言價值。
 *
 * **只在該分頁的第一次導航生效**（以 sessionStorage 旗標守衛）。
 * `addInitScript` 會在**每一次**導航前執行，包含 `page.reload()` —— 若不守衛，
 * AC-05 驗證持久化時的重載會再次清掉 localStorage，應用重新 seed，
 * 看起來像「持久化壞掉」，實際上是測試自己把資料抹了。
 * 這正是 SD §7.1 落差 G6「測試 harness 自身的 D7」所指的情形：
 * harness 讓被測程式收到與作者意圖不符的輸入。
 */
export async function seedStorage(page: Page, state: object | null): Promise<void> {
  await page.addInitScript(
    ({ key, payload, guard }: { key: string; payload: string | null; guard: string }) => {
      if (window.sessionStorage.getItem(guard)) return
      window.sessionStorage.setItem(guard, '1')
      window.localStorage.removeItem(key)
      if (payload !== null) window.localStorage.setItem(key, payload)
    },
    {
      key: STORAGE_KEY,
      payload: state === null ? null : JSON.stringify(state),
      guard: '__e2e_seeded__',
    },
  )
}

/** 讀回 localStorage 原始字串（未解析），供「操作前後逐位元組相同」這類斷言使用。 */
export async function readStorageRaw(page: Page): Promise<string | null> {
  return page.evaluate((key: string) => window.localStorage.getItem(key), STORAGE_KEY)
}

/**
 * 安裝固定時鐘並導航至首頁。所有測試一律經由本函式進入應用。
 *
 * 用 `clock.install()` 而非只有 `setFixedTime()`：前者以 init script 形式安裝，
 * **能跨頁面重載存活**。AC-05 會 `page.reload()` 驗證持久化，若時鐘沒撐過重載，
 * 應用的「今日」會退回真實系統日期，導致定位日期與待辦日期對不上 ——
 * 那會被誤讀成「持久化壞了」，實際上是測試環境的時鐘沒撐住（落差 G4）。
 */
export async function gotoApp(page: Page): Promise<void> {
  await page.clock.install({ time: FIXED_NOW })
  await page.goto('/')
}

/** 收集 console.error 輸出，供 FR-25「損毀資料須留下錯誤紀錄」等斷言使用。 */
export function captureConsoleErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  return errors
}

/** 產生一筆合法的 PersistedState，供各測試在其上調整。 */
export function makeState(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    theme: 'dark',
    categories: [
      { id: 'c-work', name: '工作', color: '#2a78d6', createdAt: '2026-08-01T00:00:00.000Z' },
      { id: 'c-life', name: '個人', color: '#16a085', createdAt: '2026-08-01T00:00:01.000Z' },
    ],
    todos: [],
    ...overrides,
  }
}

/** 產生一筆合法的 Todo。 */
export function makeTodo(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 't-1',
    subject: '專案進度會議',
    categoryId: 'c-work',
    date: FIXED_TODAY,
    startTime: '09:00',
    endTime: '10:00',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    ...overrides,
  }
}

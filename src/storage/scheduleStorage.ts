/**
 * 執行期資料權威（03-sd-design.md §3.1 之 A2）。
 *
 * 唯一允許把 localStorage 讀回的未知資料收斂為 `PersistedState` 的位置——
 * 其他任何位置一律禁止對 storage 資料做型別斷言。`parseState()` 逐項檢查
 * 六道防線（SD §3.4），任一不過即回傳 `null`，由呼叫端（`load()`）走 seed 流程。
 */
import type { Category, PersistedState, ThemeName, Todo } from '@/domain/types'
import { CURRENT_SCHEMA_VERSION, PALETTE, SEED_CATEGORIES, STORAGE_KEY } from '@/domain/constants'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^\d{2}:\d{2}$/

/** 版本遷移表；目前只有 v1，故為空表。新增版本時在此登錄 */
const migrations: Record<number, (s: unknown) => unknown> = {}

export function parseState(raw: string | null): PersistedState | null {
  if (raw === null) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }

  // 檢查2：頂層為物件，schemaVersion 為數字且 <= CURRENT_SCHEMA_VERSION；
  // 小於則需在 migrations 表中查得對應遷移函式並套用（目前 migrations 為空表，
  // 故任何 < CURRENT_SCHEMA_VERSION 的版本一律視為不支援，例如 schemaVersion: 0）。
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null
  }
  const body: Record<string, unknown> = parsed as Record<string, unknown>
  const version = body.schemaVersion
  if (typeof version !== 'number' || version > CURRENT_SCHEMA_VERSION) {
    return null
  }
  if (version < CURRENT_SCHEMA_VERSION && !migrations[version]) {
    return null
  }

  // 檢查3：theme 屬允許集合；categories、todos 皆為陣列
  const theme = body.theme
  if (theme !== 'dark' && theme !== 'light') return null
  const rawCategories = body.categories
  const rawTodos = body.todos
  if (!Array.isArray(rawCategories) || !Array.isArray(rawTodos)) return null

  // 檢查4：每個 Category 的 id/name 為非空字串、color 存在於 PALETTE
  const categories: Category[] = []
  for (const item of rawCategories) {
    if (typeof item !== 'object' || item === null) return null
    const c = item as Record<string, unknown>
    const id = c.id
    const name = c.name
    const color = c.color
    const createdAt = c.createdAt
    if (typeof id !== 'string' || id.length === 0) return null
    if (typeof name !== 'string' || name.length === 0) return null
    if (typeof color !== 'string' || !(PALETTE as readonly string[]).includes(color)) return null
    if (typeof createdAt !== 'string') return null
    categories.push({ id, name, color: color as Category['color'], createdAt })
  }

  // 檢查5：每個 Todo 必填欄位型別正確、date/startTime/endTime 格式正確且 endTime > startTime、
  // categoryId 存在於 categories 中（INV-01 的執行期守門）
  const categoryIds = new Set(categories.map((c) => c.id))
  const todos: Todo[] = []
  for (const item of rawTodos) {
    if (typeof item !== 'object' || item === null) return null
    const t = item as Record<string, unknown>
    const id = t.id
    const subject = t.subject
    const categoryId = t.categoryId
    const date = t.date
    const startTime = t.startTime
    const endTime = t.endTime
    const createdAt = t.createdAt
    const updatedAt = t.updatedAt
    if (typeof id !== 'string' || id.length === 0) return null
    if (typeof subject !== 'string') return null
    if (typeof categoryId !== 'string' || !categoryIds.has(categoryId)) return null
    if (typeof date !== 'string' || !DATE_RE.test(date)) return null
    if (typeof startTime !== 'string' || !TIME_RE.test(startTime)) return null
    if (typeof endTime !== 'string' || !TIME_RE.test(endTime)) return null
    if (endTime <= startTime) return null
    if (typeof createdAt !== 'string' || typeof updatedAt !== 'string') return null
    todos.push({ id, subject, categoryId, date, startTime, endTime, createdAt, updatedAt })
  }

  // 檢查6：categories.length >= 1（INV-02）
  if (categories.length < 1) return null

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    theme: theme as ThemeName,
    categories,
    todos,
  }
}

export function seed(): PersistedState {
  const now = new Date().toISOString()
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    theme: 'dark',
    categories: SEED_CATEGORIES.map((c) => ({
      id: crypto.randomUUID(),
      name: c.name,
      color: c.color,
      createdAt: now,
    })),
    todos: [],
  }
}

export function save(state: PersistedState, backend: Storage = window.localStorage): void {
  backend.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function load(backend: Storage = window.localStorage): PersistedState {
  const raw = backend.getItem(STORAGE_KEY)
  const state = parseState(raw)
  if (state !== null) return state
  if (raw !== null) {
    console.error('[schedule] load: 儲存資料損毀或版本不支援')
  }
  return seed()
}

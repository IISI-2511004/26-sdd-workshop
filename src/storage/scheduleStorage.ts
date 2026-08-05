/**
 * 執行期資料權威（03-sd-design.md §3.1 之 A2）。
 *
 * 唯一允許把 localStorage 讀回的未知資料收斂為 `PersistedState` 的位置——
 * 其他任何位置一律禁止對 storage 資料做型別斷言。`parseState()` 逐項檢查
 * 六道防線（SD §3.4），任一不過即回傳 `null`，由呼叫端（`load()`）走 seed 流程。
 */
import type { Category, PersistedState, ThemeName, Todo } from '@/domain/types'
import { isRealCalendarDate, isValidClockTime } from '@/domain/validation'
import {
  CATEGORY_NAME_MAX_LENGTH,
  CURRENT_SCHEMA_VERSION,
  PALETTE,
  SEED_CATEGORIES,
  STORAGE_KEY,
  SUBJECT_MAX_LENGTH,
} from '@/domain/constants'

/**
 * 外審 finding F1（Revision R3）：只比對外形的正規表示式擋不住語意上不合法的值。
 * `2026-13-99` 的外形完全合法、`25:99` 也是；非空白與長度上限同樣需要把關，
 * 否則被竄改的資料會直接進入狀態層。
 */
const isNonBlank = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= max

/**
 * 嚴格的 ISO 8601 UTC 時戳（`YYYY-MM-DDTHH:mm:ss.sssZ`）。
 *
 * **不能只用 `Date.parse()` 判定**（外審複審 07c 於 F1 修正中指出的殘留）：
 * 它會接受 `August 5, 2026`、`08/05/2026` 這類非 ISO 格式，也會把
 * `2026-02-31T00:00:00.000Z` 正規化成 `2026-03-03` 後回傳有效值 ——
 * 等於這道檢查對「行事曆上不存在的時戳」完全失效。
 *
 * 故除了比對格式，再以 `toISOString()` 往返比對：被正規化過的值與原字串不同，
 * 即可識破。本應用寫入的時戳一律來自 `new Date().toISOString()`，格式必然相符。
 */
const ISO_TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

const isIsoTimestamp = (v: unknown): v is string => {
  if (typeof v !== 'string' || !ISO_TIMESTAMP_RE.test(v)) return false
  const parsed = new Date(v)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString() === v
}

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
  const seenCategoryIds = new Set<string>()
  const categories: Category[] = []
  for (const item of rawCategories) {
    if (typeof item !== 'object' || item === null) return null
    const c = item as Record<string, unknown>
    const id = c.id
    const name = c.name
    const color = c.color
    const createdAt = c.createdAt
    if (typeof id !== 'string' || id.length === 0) return null
    if (!isNonBlank(name, CATEGORY_NAME_MAX_LENGTH)) return null
    if (typeof color !== 'string' || !(PALETTE as readonly string[]).includes(color)) return null
    if (!isIsoTimestamp(createdAt)) return null
    // id 唯一性：§8.1 的「必填、唯一」契約；重複 id 會讓參照對應產生歧義
    if (seenCategoryIds.has(id)) return null
    seenCategoryIds.add(id)
    categories.push({ id, name, color: color as Category['color'], createdAt })
  }

  // 檢查5：每個 Todo 必填欄位型別正確、date/startTime/endTime 格式正確且 endTime > startTime、
  // categoryId 存在於 categories 中（INV-01 的執行期守門）
  const categoryIds = new Set(categories.map((c) => c.id))
  const seenTodoIds = new Set<string>()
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
    if (!isNonBlank(subject, SUBJECT_MAX_LENGTH)) return null
    if (typeof categoryId !== 'string' || !categoryIds.has(categoryId)) return null
    if (typeof date !== 'string' || !isRealCalendarDate(date)) return null
    if (typeof startTime !== 'string' || !isValidClockTime(startTime)) return null
    if (typeof endTime !== 'string' || !isValidClockTime(endTime)) return null
    if (endTime <= startTime) return null
    if (!isIsoTimestamp(createdAt) || !isIsoTimestamp(updatedAt)) return null
    if (seenTodoIds.has(id)) return null
    seenTodoIds.add(id)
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

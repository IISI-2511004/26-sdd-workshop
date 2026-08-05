/**
 * 應用狀態層（L2）—— 五項狀態、8 個寫入型 action、4 個導覽型 action、衍生索引。
 *
 * 兩條不可違反的規則：
 * 1. **所有寫入型 action 一律經由 `mutate()`**（SD §4.2 write-through with rollback）。
 *    persist 失敗必須與觸發它的操作在同一個呼叫棧，E-07 才回得到當前對話框。
 * 2. **導覽型 action 一律不得經由 `mutate()`**（PA-1）。`anchorDate` 與 `viewMode`
 *    依儲存契約不持久化，走了 mutate 就會誤寫進 localStorage。
 */
import { computed, reactive, type ComputedRef } from 'vue'
import type {
  ActionResult,
  CategoryActionErrorCode,
  TodoActionErrorCode,
  Category,
  CategoryInput,
  DateString,
  PersistedState,
  ThemeName,
  Todo,
  TodoInput,
  ViewMode,
} from '@/domain/types'
import { validateTodo, validateCategory } from '@/domain/validation'
import { STORAGE_KEY } from '@/domain/constants'
import { canDelete, referenceCount } from '@/domain/categoryIntegrity'
import { formatRangeTitle, monthGrid, todayString, shiftAnchor, weekRange } from '@/domain/dateRange'
import { load, parseState, save } from '@/storage/scheduleStorage'

interface ScheduleState {
  todos: Todo[]
  categories: Category[]
  theme: ThemeName
  /** 不持久化：每次啟動重設為系統當日（FR-26） */
  anchorDate: DateString
  /** 不持久化：每次啟動重設為當日檢視（FR-26） */
  viewMode: ViewMode
}

const state = reactive<ScheduleState>({
  todos: [],
  categories: [],
  theme: 'dark',
  anchorDate: todayString(),
  viewMode: 'day',
})

/** storage backend；測試以 `__resetForTest` 注入替身 */
let backend: Storage | undefined

function currentBackend(): Storage {
  return backend ?? window.localStorage
}

function toPersisted(): PersistedState {
  return {
    schemaVersion: 1,
    theme: state.theme,
    categories: state.categories,
    todos: state.todos,
  }
}

function nowIso(): string {
  return new Date().toISOString()
}

/**
 * 寫入型 action 的唯一出口：變更 → persist → 成功／回滾。
 *
 * 快照採陣列淺拷貝即可，因為所有元素都以「產生新物件」的方式替換，
 * 不做原地修改。若日後改為原地修改，回滾會靜默失效——
 * `tests/unit/composables/useSchedule.spec.ts` 案例 14 即為此而設。
 */
function mutate(fn: () => void): ActionResult<'E-07'> {
  const snapshot = {
    todos: [...state.todos],
    categories: [...state.categories],
    theme: state.theme,
  }
  fn()
  try {
    save(toPersisted(), currentBackend())
    return { ok: true }
  } catch (e) {
    // log 邊界（SD §6.3）：只記例外名稱，禁止輸出使用者輸入內容
    console.error('[schedule] persist failed:', e instanceof Error ? e.name : 'unknown')
    state.todos = snapshot.todos
    state.categories = snapshot.categories
    state.theme = snapshot.theme
    return { ok: false, code: 'E-07' }
  }
}

const todosByDate: ComputedRef<Map<DateString, Todo[]>> = computed(() => {
  const map = new Map<DateString, Todo[]>()
  for (const t of state.todos) {
    const bucket = map.get(t.date)
    if (bucket) bucket.push(t)
    else map.set(t.date, [t])
  }
  return map
})

const categoryById: ComputedRef<Map<string, Category>> = computed(
  () => new Map(state.categories.map((c) => [c.id, c])),
)

const visibleRange: ComputedRef<{ start: DateString; end: DateString }> = computed(() => {
  if (state.viewMode === 'day') return { start: state.anchorDate, end: state.anchorDate }
  if (state.viewMode === 'week') return weekRange(state.anchorDate)
  const grid = monthGrid(state.anchorDate)
  return { start: grid[0]!, end: grid[grid.length - 1]! }
})

const rangeTitle: ComputedRef<string> = computed(() =>
  formatRangeTitle(state.anchorDate, state.viewMode),
)

function loadState(): void {
  const raw = currentBackend().getItem(STORAGE_KEY)
  const loaded = load(currentBackend())
  state.categories = loaded.categories
  state.todos = loaded.todos
  state.theme = loaded.theme
  // anchorDate 與 viewMode 不持久化，一律重設（FR-26）
  state.anchorDate = todayString()
  state.viewMode = 'day'

  // 外審 finding F3：seed 與損毀復原的結果原本只留在記憶體。
  // 後果有二：① 損毀字串會一直留在 storage，每次啟動都重新報錯並產生新的 uuid；
  // ② 首次啟動若未發生任何寫入，重整後 seed 出的 id 會全部不同。
  // 故於「storage 內容與載入結果不一致」時寫回。
  // 啟動階段沒有任何對話框可承載 E-07，失敗只記錄 console.error 不阻斷啟動 ——
  // 與 setTheme 的既有失敗語意一致（SD §9）。
  if (raw === null || parseState(raw) === null) {
    try {
      save(toPersisted(), currentBackend())
    } catch (e) {
      console.error('[schedule] seed persist failed:', e instanceof Error ? e.name : 'unknown')
    }
  }
}

function createTodo(input: TodoInput): ActionResult<TodoActionErrorCode> {
  const code = validateTodo(input, state.categories)
  if (code) return { ok: false, code }

  const result = mutate(() => {
    const ts = nowIso()
    state.todos = [
      ...state.todos,
      { id: crypto.randomUUID(), ...input, createdAt: ts, updatedAt: ts },
    ]
  })
  // 定位日期切至該待辦日期（BR-14）；僅於真的寫入成功後才切
  if (result.ok) state.anchorDate = input.date
  return result
}

function updateTodo(id: string, input: TodoInput): ActionResult<TodoActionErrorCode> {
  const existing = state.todos.find((t) => t.id === id)
  if (!existing) {
    // 目標不存在不視為使用者錯誤，回 ok 讓 UI 走關閉分支（PA-4）
    console.error('[schedule] updateTodo: todo not found')
    return { ok: true }
  }

  const code = validateTodo(input, state.categories)
  if (code) return { ok: false, code }

  const result = mutate(() => {
    state.todos = state.todos.map((t) =>
      t.id === id ? { ...t, ...input, updatedAt: nowIso() } : t,
    )
  })
  // 編輯後定位日期亦切至該待辦（可能已變更的）日期（SA-D4）
  if (result.ok) state.anchorDate = input.date
  return result
}

function deleteTodo(id: string): ActionResult<'E-07'> {
  if (!state.todos.some((t) => t.id === id)) {
    console.error('[schedule] deleteTodo: todo not found')
    return { ok: true }
  }
  return mutate(() => {
    state.todos = state.todos.filter((t) => t.id !== id)
  })
}

function createCategory(input: CategoryInput): ActionResult<CategoryActionErrorCode> {
  const code = validateCategory(input)
  if (code) return { ok: false, code }

  return mutate(() => {
    // 新增者置於清單末端（FR-18）
    state.categories = [
      ...state.categories,
      { id: crypto.randomUUID(), name: input.name, color: input.color, createdAt: nowIso() },
    ]
  })
}

function updateCategory(id: string, input: CategoryInput): ActionResult<CategoryActionErrorCode> {
  if (!state.categories.some((c) => c.id === id)) {
    console.error('[schedule] updateCategory: category not found')
    return { ok: true }
  }

  const code = validateCategory(input)
  if (code) return { ok: false, code }

  return mutate(() => {
    state.categories = state.categories.map((c) =>
      c.id === id ? { ...c, name: input.name, color: input.color } : c,
    )
  })
}

function deleteCategory(id: string): ActionResult<CategoryActionErrorCode> {
  if (!state.categories.some((c) => c.id === id)) {
    console.error('[schedule] deleteCategory: category not found')
    return { ok: true }
  }

  // 判定順序：先 BR-04（被引用）後 BR-08（至少保留一個），見 SA-D1
  const code = canDelete(id, state.todos, state.categories.length)
  if (code === 'E-05') return { ok: false, code, n: referenceCount(id, state.todos) }
  if (code) return { ok: false, code }

  return mutate(() => {
    state.categories = state.categories.filter((c) => c.id !== id)
  })
}

function setTheme(theme: ThemeName): ActionResult<'E-07'> {
  return mutate(() => {
    state.theme = theme
  })
}

// ── 導覽型（PA-1）：只改 anchorDate／viewMode，兩者不持久化，故不得走 mutate ──

function setViewMode(mode: ViewMode): void {
  state.viewMode = mode
}

function setAnchorDate(date: DateString): void {
  state.anchorDate = date
}

function shiftAnchorBy(dir: -1 | 1): void {
  state.anchorDate = shiftAnchor(state.anchorDate, state.viewMode, dir)
}

function goToday(): void {
  state.anchorDate = todayString()
}

/** 測試用：注入 storage 替身並清空狀態，避免模組單例在測試間殘留 */
function __resetForTest(injected?: Storage): void {
  backend = injected
  state.todos = []
  state.categories = []
  state.theme = 'dark'
  state.anchorDate = todayString()
  state.viewMode = 'day'
}

export function useSchedule() {
  return {
    state,
    todosByDate,
    categoryById,
    visibleRange,
    rangeTitle,
    loadState,
    createTodo,
    updateTodo,
    deleteTodo,
    createCategory,
    updateCategory,
    deleteCategory,
    setTheme,
    setViewMode,
    setAnchorDate,
    shiftAnchorBy,
    goToday,
    __resetForTest,
  }
}

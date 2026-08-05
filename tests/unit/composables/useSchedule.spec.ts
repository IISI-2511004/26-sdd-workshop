import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { useSchedule } from '@/composables/useSchedule'
import { STORAGE_KEY, SEED_CATEGORIES } from '@/domain/constants'
import { todayString } from '@/domain/dateRange'
import type { TodoInput, CategoryInput } from '@/domain/types'

/**
 * T07 應用狀態層。
 *
 * 本檔不需要 jsdom —— storage backend 一律注入替身。
 * 真實 QuotaExceededError 的路徑由 T23 的 E2E 負責（jsdom 與替身都不會拋，落差 G2）。
 */

class FakeStorage implements Storage {
  private map = new Map<string, string>()
  /** 設為非 null 時，setItem 會拋出該例外（模擬配額不足） */
  throwOnSet: Error | null = null

  get length(): number {
    return this.map.size
  }
  clear(): void {
    this.map.clear()
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw this.throwOnSet
    this.map.set(key, value)
  }
}

let backend: FakeStorage
let s: ReturnType<typeof useSchedule>

const validTodo = (over: Partial<TodoInput> = {}): TodoInput => ({
  subject: '專案進度會議',
  categoryId: s.state.categories[0]!.id,
  date: '2026-08-05',
  startTime: '09:00',
  endTime: '10:00',
  ...over,
})

const validCategory = (over: Partial<CategoryInput> = {}): CategoryInput => ({
  name: '旅遊',
  color: '#e07a5f',
  ...over,
})

beforeEach(() => {
  backend = new FakeStorage()
  s = useSchedule()
  s.__resetForTest(backend)
  s.loadState()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('T07 初始化', () => {
  it('案例 1：空 backend 載入後 seed 出 7 個種類、待辦為空、主題深色', () => {
    expect(s.state.categories).toHaveLength(7)
    expect(s.state.categories.map((c) => c.name)).toEqual(SEED_CATEGORIES.map((c) => c.name))
    expect(s.state.todos).toHaveLength(0)
    expect(s.state.theme).toBe('dark')
  })

  it('案例 2：anchorDate 為系統當日、viewMode 為 day（FR-26，兩者不持久化）', () => {
    expect(s.state.anchorDate).toBe(todayString())
    expect(s.state.viewMode).toBe('day')
  })
})

describe('T07 待辦寫入型 action', () => {
  it('案例 3：createTodo 成功後 state 與 backend 同步', () => {
    const r = s.createTodo(validTodo())
    expect(r).toEqual({ ok: true })
    expect(s.state.todos).toHaveLength(1)
    expect(backend.getItem(STORAGE_KEY)).toContain('專案進度會議')
  })

  it('案例 4：createTodo 成功後 anchorDate 切至該待辦日期（BR-14）', () => {
    s.createTodo(validTodo({ date: '2026-09-15' }))
    expect(s.state.anchorDate).toBe('2026-09-15')
  })

  it('案例 5：主旨空白時回 E-01，state 與 backend 皆不變', () => {
    const before = backend.getItem(STORAGE_KEY)
    const r = s.createTodo(validTodo({ subject: '' }))
    expect(r).toEqual({ ok: false, code: 'E-01' })
    expect(s.state.todos).toHaveLength(0)
    expect(backend.getItem(STORAGE_KEY)).toBe(before)
  })

  it('案例 6：updateTodo 改日期後 anchorDate 跟著切換（SA-D4）', () => {
    s.createTodo(validTodo())
    const id = s.state.todos[0]!.id
    s.updateTodo(id, validTodo({ date: '2026-08-10' }))
    expect(s.state.anchorDate).toBe('2026-08-10')
    expect(s.state.todos[0]!.date).toBe('2026-08-10')
  })

  it('案例 7：updateTodo 目標不存在時回 { ok: true } 並 log，不拋例外、不寫入（PA-4）', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const before = backend.getItem(STORAGE_KEY)
    const r = s.updateTodo('不存在的id', validTodo())
    expect(r).toEqual({ ok: true })
    expect(spy).toHaveBeenCalled()
    expect(s.state.todos).toHaveLength(0)
    expect(backend.getItem(STORAGE_KEY)).toBe(before)
  })

  it('案例 8：deleteTodo 移除該筆並同步 backend', () => {
    s.createTodo(validTodo())
    const id = s.state.todos[0]!.id
    const r = s.deleteTodo(id)
    expect(r).toEqual({ ok: true })
    expect(s.state.todos).toHaveLength(0)
    expect(backend.getItem(STORAGE_KEY)).not.toContain('專案進度會議')
  })
})

describe('T07 種類寫入型 action', () => {
  it('案例 9：createCategory 成功後新種類位於清單末端（FR-18）', () => {
    const r = s.createCategory(validCategory())
    expect(r).toEqual({ ok: true })
    expect(s.state.categories).toHaveLength(8)
    expect(s.state.categories[7]!.name).toBe('旅遊')
  })

  it('案例 10：updateCategory 後 categoryById 反映新值', () => {
    const id = s.state.categories[0]!.id
    s.updateCategory(id, { name: '工作（改）', color: '#ef5350' })
    expect(s.categoryById.value.get(id)!.name).toBe('工作（改）')
    expect(s.categoryById.value.get(id)!.color).toBe('#ef5350')
  })

  it('案例 11：刪除被 3 筆待辦引用的種類回 E-05 帶 n=3，state 與 backend 完全不變', () => {
    const id = s.state.categories[0]!.id
    s.createTodo(validTodo({ categoryId: id, subject: 'A', startTime: '08:00', endTime: '09:00' }))
    s.createTodo(validTodo({ categoryId: id, subject: 'B', startTime: '10:00', endTime: '11:00' }))
    s.createTodo(validTodo({ categoryId: id, subject: 'C', startTime: '12:00', endTime: '13:00' }))
    const before = backend.getItem(STORAGE_KEY)

    const r = s.deleteCategory(id)

    expect(r).toEqual({ ok: false, code: 'E-05', n: 3 })
    expect(s.state.categories).toHaveLength(7)
    expect(s.state.todos).toHaveLength(3)
    expect(backend.getItem(STORAGE_KEY)).toBe(before)
  })

  it('案例 12：刪除唯一僅存且未被引用的種類回 E-06', () => {
    // 先刪到只剩一個
    while (s.state.categories.length > 1) {
      s.deleteCategory(s.state.categories[s.state.categories.length - 1]!.id)
    }
    const r = s.deleteCategory(s.state.categories[0]!.id)
    expect(r).toEqual({ ok: false, code: 'E-06' })
    expect(s.state.categories).toHaveLength(1)
  })

  it('案例 13：刪除未被引用且非唯一的種類成功', () => {
    const id = s.state.categories[6]!.id
    const r = s.deleteCategory(id)
    expect(r).toEqual({ ok: true })
    expect(s.state.categories).toHaveLength(6)
  })
})

describe('T07 失敗語意：write-through with rollback（SD §4.2）', () => {
  it('案例 14：persist 失敗時回 E-07，且 state 逐欄位回到操作前', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const snapshotTodos = JSON.parse(JSON.stringify(s.state.todos))
    const snapshotCategories = JSON.parse(JSON.stringify(s.state.categories))
    // 外審 finding F6 採納的部分：theme 也是 mutate() 快照的三個欄位之一，
    // 原案例漏了它的還原斷言
    const snapshotTheme = s.state.theme

    backend.throwOnSet = new Error('QuotaExceededError')
    const r = s.createTodo(validTodo())

    expect(r).toEqual({ ok: false, code: 'E-07' })
    expect(JSON.parse(JSON.stringify(s.state.todos))).toEqual(snapshotTodos)
    expect(JSON.parse(JSON.stringify(s.state.categories))).toEqual(snapshotCategories)
    expect(s.state.theme).toBe(snapshotTheme)
    expect(spy).toHaveBeenCalled()
  })

  it('案例 15：persist 失敗的 log 不含使用者輸入內容（SD §6.3 log 邊界）', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    backend.throwOnSet = new Error('QuotaExceededError')

    s.createTodo(validTodo({ subject: '機密會議主旨' }))

    const logged = spy.mock.calls.flat().map(String).join(' ')
    expect(logged).not.toContain('機密會議主旨')
  })
})

describe('T07 主題與導覽', () => {
  it('案例 16：setTheme 同步 state 與 backend', () => {
    const r = s.setTheme('light')
    expect(r).toEqual({ ok: true })
    expect(s.state.theme).toBe('light')
    expect(JSON.parse(backend.getItem(STORAGE_KEY)!).theme).toBe('light')
  })

  it('案例 17：導覽 action 不持久化 —— backend 逐位元組不變（PA-1）', () => {
    const before = backend.getItem(STORAGE_KEY)

    s.setAnchorDate('2026-09-01')
    s.setViewMode('month')
    s.shiftAnchorBy(1)
    s.goToday()

    expect(backend.getItem(STORAGE_KEY)).toBe(before)
  })

  it('案例 18：shiftAnchorBy 於 week 模式位移 7 天', () => {
    s.setAnchorDate('2026-08-05')
    s.setViewMode('week')
    s.shiftAnchorBy(1)
    expect(s.state.anchorDate).toBe('2026-08-12')
  })

  it('案例 19：goToday 回到系統當日', () => {
    s.setAnchorDate('2026-01-01')
    s.goToday()
    expect(s.state.anchorDate).toBe(todayString())
  })
})

describe('T07 衍生索引（NFR-02）', () => {
  it('案例 20：todosByDate 以日期為鍵分組，供月檢視 42 格以 Map.get 取代逐格 filter', () => {
    const cid = s.state.categories[0]!.id
    s.createTodo(validTodo({ categoryId: cid, subject: 'A', date: '2026-08-05', startTime: '08:00', endTime: '09:00' }))
    s.createTodo(validTodo({ categoryId: cid, subject: 'B', date: '2026-08-05', startTime: '10:00', endTime: '11:00' }))
    s.createTodo(validTodo({ categoryId: cid, subject: 'C', date: '2026-08-05', startTime: '12:00', endTime: '13:00' }))
    s.createTodo(validTodo({ categoryId: cid, subject: 'D', date: '2026-08-06', startTime: '08:00', endTime: '09:00' }))
    s.createTodo(validTodo({ categoryId: cid, subject: 'E', date: '2026-08-07', startTime: '08:00', endTime: '09:00' }))

    const index = s.todosByDate.value
    expect(index.get('2026-08-05')).toHaveLength(3)
    expect(index.get('2026-08-06')).toHaveLength(1)
    expect(index.get('2026-08-99')).toBeUndefined()

    // 索引求值一次後，查 42 格不得再逐格掃全表
    const filterSpy = vi.spyOn(Array.prototype, 'filter')
    for (let i = 0; i < 42; i++) index.get('2026-08-05')
    expect(filterSpy).not.toHaveBeenCalled()
  })

  it('案例 20b：visibleRange 與 rangeTitle 依 viewMode 產出', () => {
    s.setAnchorDate('2026-08-05')
    s.setViewMode('day')
    expect(s.rangeTitle.value).toBe('2026年8月5日')
    s.setViewMode('week')
    expect(s.visibleRange.value).toEqual({ start: '2026-08-02', end: '2026-08-08' })
    expect(s.rangeTitle.value).toBe('8月2日 – 8月8日')
    s.setViewMode('month')
    expect(s.rangeTitle.value).toBe('2026年8月')
  })
})

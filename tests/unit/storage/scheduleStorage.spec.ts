import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseState, seed, save, load } from '@/storage/scheduleStorage'
import { PALETTE, SEED_CATEGORIES, STORAGE_KEY, CURRENT_SCHEMA_VERSION } from '@/domain/constants'
import type { PersistedState } from '@/domain/types'

/** 實作 Storage 介面的假物件（測試一律注入替身，不需要 jsdom） */
class FakeStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) as string) : null
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value)
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  clear(): void {
    this.store.clear()
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }
}

function validPersisted(): PersistedState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    theme: 'dark',
    categories: [
      { id: 'c-1', name: '工作', color: PALETTE[0] as (typeof PALETTE)[number], createdAt: '2026-08-05T00:00:00.000Z' },
    ],
    todos: [
      {
        id: 't-1',
        subject: '待辦',
        categoryId: 'c-1',
        date: '2026-08-05',
        startTime: '09:00',
        endTime: '10:00',
        createdAt: '2026-08-05T00:00:00.000Z',
        updatedAt: '2026-08-05T00:00:00.000Z',
      },
    ],
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('T06 parseState', () => {
  it('案例1：parseState(null) → null', () => {
    expect(parseState(null)).toBeNull()
  })

  it('案例2：不是合法 JSON → null（檢查1）', () => {
    expect(parseState('{ 不是 JSON')).toBeNull()
  })

  it('案例3：頂層為陣列 → null（檢查2）', () => {
    expect(parseState('[]')).toBeNull()
  })

  it('案例4：schemaVersion 大於現行 → null（檢查2）', () => {
    const raw = JSON.stringify({ ...validPersisted(), schemaVersion: 2 })
    expect(parseState(raw)).toBeNull()
  })

  it('案例5：schemaVersion 為 0 且無 migrations[0] 登錄 → null（檢查2）', () => {
    const raw = JSON.stringify({ ...validPersisted(), schemaVersion: 0 })
    expect(parseState(raw)).toBeNull()
  })

  it('案例6：theme 不在允許集合 → null（檢查3）', () => {
    const raw = JSON.stringify({ ...validPersisted(), theme: 'blue' })
    expect(parseState(raw)).toBeNull()
  })

  it('案例7：categories 非陣列 → null（檢查3）', () => {
    const raw = JSON.stringify({ ...validPersisted(), categories: {} })
    expect(parseState(raw)).toBeNull()
  })

  it('案例8：Category 的 color 不在 PALETTE 內 → null（檢查4）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      categories: [{ ...state.categories[0], color: '#000000' }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('案例9：Category 的 name 為空字串 → null（檢查4）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      categories: [{ ...state.categories[0], name: '' }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('案例10：Todo 的 date 未補零 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      todos: [{ ...state.todos[0], date: '2026-8-5' }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('案例11：Todo 的 endTime <= startTime → null（檢查5，INV-03）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      todos: [{ ...state.todos[0], startTime: '10:00', endTime: '10:00' }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('案例12（INV-01 守門）：Todo 的 categoryId 指向不存在的種類 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      todos: [{ ...state.todos[0], categoryId: 'no-such-category' }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('案例13（INV-02 守門）：categories: [] → null（檢查6）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, categories: [], todos: [] })
    expect(parseState(raw)).toBeNull()
  })

  it('案例14：完全合法資料 → 回傳等值但非同一參考的物件', () => {
    const state = validPersisted()
    const raw = JSON.stringify(state)
    const parsed = JSON.parse(raw)
    const result = parseState(raw)
    expect(result).toEqual(state)
    expect(result).not.toBe(parsed)
  })

  // 以下為補充案例（超出計畫列出的 18 條代表性案例），
  // 用以覆蓋 SD §3.4 檢查4／檢查5 中「型別正確」「非空字串」的其餘分支，
  // 滿足 src/storage/** 100% 分支覆蓋率門檻（vitest.config.ts）。
  it('補充：categories 陣列元素為 null → null（檢查4）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, categories: [null] })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Category 的 id 為空字串 → null（檢查4）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      categories: [{ ...state.categories[0], id: '' }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Category 的 createdAt 非字串 → null（檢查4）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      categories: [{ ...state.categories[0], createdAt: 12345 }],
    })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：todos 陣列元素為 null → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, todos: [null] })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Todo 的 id 為空字串 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, todos: [{ ...state.todos[0], id: '' }] })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Todo 的 subject 非字串 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, todos: [{ ...state.todos[0], subject: 123 }] })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Todo 的 startTime 非字串 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, todos: [{ ...state.todos[0], startTime: 900 }] })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Todo 的 endTime 非字串 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({ ...state, todos: [{ ...state.todos[0], endTime: 1000 }] })
    expect(parseState(raw)).toBeNull()
  })

  it('補充：Todo 的 createdAt／updatedAt 非字串 → null（檢查5）', () => {
    const state = validPersisted()
    const raw = JSON.stringify({
      ...state,
      todos: [{ ...state.todos[0], createdAt: 1, updatedAt: 2 }],
    })
    expect(parseState(raw)).toBeNull()
  })
})

describe('T06 seed', () => {
  it('案例15：回傳 7 個種類（名稱與色碼逐項等於 SEED_CATEGORIES）、todos 空、theme dark、schemaVersion 1，且 id 互異非空', () => {
    const result = seed()
    expect(result.schemaVersion).toBe(1)
    expect(result.theme).toBe('dark')
    expect(result.todos).toEqual([])
    expect(result.categories).toHaveLength(SEED_CATEGORIES.length)
    result.categories.forEach((c, i) => {
      expect(c.name).toBe(SEED_CATEGORIES[i]?.name)
      expect(c.color).toBe(SEED_CATEGORIES[i]?.color)
      expect(c.id).toBeTruthy()
    })
    const ids = result.categories.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('T06 load', () => {
  it('補充：backend 內容合法 → 回傳解析後的實際狀態，而非 seed', () => {
    const backend = new FakeStorage()
    const state = validPersisted()
    backend.setItem(STORAGE_KEY, JSON.stringify(state))
    const result = load(backend)
    expect(result).toEqual(state)
  })

  it('案例16：backend 為空 → 回 seed 結果，且不拋例外', () => {
    const backend = new FakeStorage()
    let result: PersistedState | undefined
    expect(() => {
      result = load(backend)
    }).not.toThrow()
    expect(result?.theme).toBe('dark')
    expect(result?.categories).toHaveLength(SEED_CATEGORIES.length)
    expect(result?.todos).toEqual([])
  })

  it('案例17：backend 內容損毀 → 回 seed 結果，且 console.error 被呼叫至少一次', () => {
    const backend = new FakeStorage()
    backend.setItem(STORAGE_KEY, '{ 不是 JSON')
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const result = load(backend)
    expect(result.theme).toBe('dark')
    expect(result.categories).toHaveLength(SEED_CATEGORIES.length)
    expect(errorSpy).toHaveBeenCalled()
  })
})

describe('T06 save', () => {
  it('案例18：backend 的 setItem 拋 QuotaExceededError → 例外向上拋出，本層不吞', () => {
    const backend = new FakeStorage()
    vi.spyOn(backend, 'setItem').mockImplementation(() => {
      throw new DOMException('quota exceeded', 'QuotaExceededError')
    })
    expect(() => save(validPersisted(), backend)).toThrow('quota exceeded')
  })
})

/**
 * 外審 finding F1 的反例測試（02-sa-spec.md Revision R3）。
 *
 * codex 指出原本的 `parseState()` 只比對外形正規表示式，語意上不合法的值
 * （不存在的日曆日、越界時分、空白／超長字串、非 ISO 時戳、重複 id）
 * 全都會通過。以下逐項給出反例，每一條都應使整份 state 被拒。
 */
describe('F1 反例：parseState 須擋下語意上不合法的資料', () => {
  const okCategory = {
    id: 'c-1',
    name: '工作',
    color: '#2a78d6',
    createdAt: '2026-08-01T00:00:00.000Z',
  }
  const okTodo = {
    id: 't-1',
    subject: '專案進度會議',
    categoryId: 'c-1',
    date: '2026-08-05',
    startTime: '09:00',
    endTime: '10:00',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  }
  const wrap = (categories: unknown[], todos: unknown[]) =>
    JSON.stringify({ schemaVersion: 1, theme: 'dark', categories, todos })

  it('基準：完全合法的資料通過', () => {
    expect(parseState(wrap([okCategory], [okTodo]))).not.toBeNull()
  })

  it('拒絕格式正確但不存在的日期（2026-02-31）', () => {
    expect(parseState(wrap([okCategory], [{ ...okTodo, date: '2026-02-31' }]))).toBeNull()
  })

  it('拒絕月份越界的日期（2026-13-99）', () => {
    expect(parseState(wrap([okCategory], [{ ...okTodo, date: '2026-13-99' }]))).toBeNull()
  })

  it('拒絕小時越界的時間（25:00）', () => {
    expect(
      parseState(wrap([okCategory], [{ ...okTodo, startTime: '25:00', endTime: '26:00' }])),
    ).toBeNull()
  })

  it('拒絕分鐘越界的時間（09:60）', () => {
    expect(
      parseState(wrap([okCategory], [{ ...okTodo, startTime: '09:60', endTime: '10:60' }])),
    ).toBeNull()
  })

  it('拒絕空白或僅空白字元的主旨', () => {
    expect(parseState(wrap([okCategory], [{ ...okTodo, subject: '' }]))).toBeNull()
    expect(parseState(wrap([okCategory], [{ ...okTodo, subject: '   ' }]))).toBeNull()
  })

  it('拒絕超過 100 字的主旨', () => {
    expect(parseState(wrap([okCategory], [{ ...okTodo, subject: 'a'.repeat(101) }]))).toBeNull()
  })

  it('拒絕僅空白或超長的種類名稱', () => {
    expect(parseState(wrap([{ ...okCategory, name: '  ' }], []))).toBeNull()
    expect(parseState(wrap([{ ...okCategory, name: 'a'.repeat(51) }], []))).toBeNull()
  })

  it('拒絕非 ISO 8601 的時戳', () => {
    expect(parseState(wrap([{ ...okCategory, createdAt: '不是時間' }], []))).toBeNull()
    expect(parseState(wrap([okCategory], [{ ...okTodo, createdAt: 'nope' }]))).toBeNull()
    expect(parseState(wrap([okCategory], [{ ...okTodo, updatedAt: '' }]))).toBeNull()
  })

  it('拒絕重複的 Category id（§8.1 唯一性契約）', () => {
    expect(parseState(wrap([okCategory, { ...okCategory, name: '個人' }], []))).toBeNull()
  })

  it('拒絕重複的 Todo id（§8.1 唯一性契約）', () => {
    expect(
      parseState(wrap([okCategory], [okTodo, { ...okTodo, subject: '另一筆' }])),
    ).toBeNull()
  })
})

/**
 * 複審（07c）在 F1 修正中指出的殘留：`Date.parse()` 冒充 ISO 8601 驗證。
 *
 * `Date.parse` 會接受非 ISO 格式（`August 5, 2026`、`08/05/2026`），
 * 也會把 `2026-02-31T00:00:00.000Z` 正規化成 `2026-03-03` 後回傳有效值 ——
 * 等於這道檢查對「行事曆上不存在的時戳」完全失效。
 */
describe('複審殘留 R-2：時戳須為嚴格 ISO 8601，非 Date.parse 可解析即可', () => {
  const okCategory = {
    id: 'c-1',
    name: '工作',
    color: '#2a78d6',
    createdAt: '2026-08-01T00:00:00.000Z',
  }
  const wrapCat = (createdAt: string) =>
    JSON.stringify({ schemaVersion: 1, theme: 'dark', categories: [{ ...okCategory, createdAt }], todos: [] })

  it('接受標準 ISO 8601 UTC 時戳', () => {
    expect(parseState(wrapCat('2026-08-01T00:00:00.000Z'))).not.toBeNull()
  })

  it('拒絕行事曆上不存在的時戳（2026-02-31 會被 Date.parse 正規化為 03-03）', () => {
    expect(parseState(wrapCat('2026-02-31T00:00:00.000Z'))).toBeNull()
  })

  it('拒絕非 ISO 8601 的格式', () => {
    expect(parseState(wrapCat('August 5, 2026'))).toBeNull()
    expect(parseState(wrapCat('08/05/2026'))).toBeNull()
    expect(parseState(wrapCat('2026-08-01'))).toBeNull() // 只有日期、缺時間部分
    expect(parseState(wrapCat('2026-08-01T00:00:00Z'))).toBeNull() // 缺毫秒
  })
})

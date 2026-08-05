# 系統設計書（SD Design）— 個人待辦事項行事曆管理

## 1. 文件資訊

| 項目 | 內容 |
|---|---|
| **建立日期** | 2026-08-05 |
| **狀態** | 草稿 |
| **階段** | 3（系統設計 SD） |
| **唯一主要輸入** | `docs/02-sa-spec.md`（含 Revision R1／R2） |
| **技術選型摘要** | Vue 3（Composition API）＋ Vite ＋ **TypeScript**；狀態管理採**單一 composable ＋ `reactive`**；持久化採**各 action 顯式 `persist()`**；樣式為原生 CSS ＋ CSS 自訂屬性；日期運算自寫純函式（零相依）；測試 Vitest ＋ @vue/test-utils ＋ Playwright |
| **本階段權限邊界** | 只產出／修改 `docs/`，**禁止修改 `src/`**（AGENTS.md 階段權限邊界） |

> 本書依 `system-design` skill 的 D1~D8 設計維度逐項回答。**清單問的是「該問的問題」，答案依本專案技術棧填** —— 本專案無資料庫、無後端，故 D2 的權威來源形態為「型別定義＋資料契約」而非 DDL，D3 的答案形態為「同步 mutation 的失敗語意」而非鎖與交易。

---

## 2. 架構總覽 [D1]

### 2.1 分層與依賴方向

```
┌─────────────────────────────────────────────────────────┐
│ L1 檢視層（Vue SFC）                                     │
│    純呈現 + 事件發送；不持有業務狀態、不直接碰 storage    │
│    Sidebar / TopBar / DayView / WeekView / MonthView /   │
│    Dialogs                                               │
└───────────────────────┬─────────────────────────────────┘
                        │ 讀 state（唯讀）／呼叫 action
                        ▼
┌─────────────────────────────────────────────────────────┐
│ L2 應用狀態層（useSchedule composable）                  │
│    唯一可變狀態持有者；8 個 action；衍生 computed        │
│    每個寫入型 action = 變更 → persist() → 成功/回滾      │
└──────────┬──────────────────────────────┬───────────────┘
           │ 呼叫純函式                    │ 讀寫
           ▼                               ▼
┌────────────────────────────┐  ┌─────────────────────────┐
│ L3 領域邏輯層（純函式）      │  │ L4 持久化層             │
│  types / validation /      │  │  scheduleStorage        │
│  dateRange / timeGeometry /│  │  parse / migrate /      │
│  categoryIntegrity /       │  │  seed / save            │
│  constants                 │  │                         │
│  ★ 零 Vue 相依、零副作用    │  │  ★ 唯一碰 localStorage  │
└────────────────────────────┘  └─────────────────────────┘
```

**依賴規則（單向，不得反向）**：L1 → L2 → {L3, L4}；L4 → L3（用 types 與 constants）；**L3 不依賴任何其他層**。

### 2.2 模組職責

| 層 | 模組 | 職責 | 可獨立測試 | 可替換 |
|---|---|---|---|---|
| L3 | `domain/types.ts` | `Todo`／`Category`／`Theme`／`ViewMode`／`PersistedState`／`ErrorCode`／`ActionResult` 型別定義。**本專案資料契約的編譯期權威** | 型別層（`tsc --noEmit`） | 否（權威） |
| L3 | `domain/constants.ts` | 10 色色盤、7 個預設種類、錯誤訊息 E-01~E-07 文案、格式化常數（§10.2 定死表）、時間格幾何常數 | ✅ | 否 |
| L3 | `domain/validation.ts` | FR-17 待辦驗證、FR-22 種類驗證。輸入純資料、輸出 `ErrorCode \| null` | ✅ Vitest 直測 | ✅ |
| L3 | `domain/dateRange.ts` | FR-11 區間計算（當日／當週起訖／當月 42 格）、±1 天／±7 天／±1 月位移、標題格式化 | ✅ | ✅ |
| L3 | `domain/timeGeometry.ts` | 時間 → 像素換算（top／height／最小高 28px）、07:00 捲動位置 | ✅ | ✅ |
| L3 | `domain/categoryIntegrity.ts` | FR-21 刪除判定（先 BR-04 後 BR-08，SA-D1）、計算引用筆數 N | ✅ | ✅ |
| L4 | `storage/scheduleStorage.ts` | localStorage 單鍵讀寫、`schemaVersion` 檢查與遷移、seed、**執行期 schema 守門** | ✅（注入 Storage 替身） | ✅ |
| L2 | `composables/useSchedule.ts` | 五項狀態 ＋ 8 個 action ＋ 衍生 computed（含月檢視日期索引） | ✅ import 後直呼 | 否 |
| L1 | `components/**` | 呈現與互動 | ✅ @vue/test-utils | ✅ |

### 2.3 檔案結構

```
src/
  main.ts
  App.vue                              ← 版面骨架（側邊欄 250px + 主區）
  composables/
    useSchedule.ts                     [L2]
  domain/                              [L3] 全部零 Vue 相依
    types.ts
    constants.ts
    validation.ts
    dateRange.ts
    timeGeometry.ts
    categoryIntegrity.ts
  storage/
    scheduleStorage.ts                 [L4]
  components/
    sidebar/
      BrandBar.vue                     FR-04
      MiniCalendar.vue                 FR-05
      CategoryList.vue                 FR-06
      ThemeSwitch.vue                  FR-02
    topbar/
      TopBar.vue                       FR-07、FR-11
    views/
      DayView.vue                      FR-08
      WeekView.vue                     FR-09
      MonthView.vue                    FR-10
      TimeGrid.vue                     FR-08／FR-09 共用（24h × 48px、時刻列 62px、07:00 捲動）
      EventBlock.vue                   FR-08／FR-09 共用（一般／緊湊兩種樣式）
    dialogs/
      BaseDialog.vue                   遮罩、置中、點內部不關閉、層級（FR-13／FR-18 共用）
      TodoFormDialog.vue               FR-13／FR-15／FR-17（新增與編輯共用，mode prop 切換）
      CategoryFormDialog.vue           FR-18／FR-20／FR-22（同上）
      ConfirmDialog.vue                FR-16／FR-21（SA-D5 二次確認）
    common/
      CharCounter.vue                  FR-27（n/100、n/50 共用）
  styles/
    tokens.css                         深淺兩套色票（CSS 自訂屬性）
    base.css
tests/
  unit/                                Vitest（domain/**、storage、composable）
  component/                           Vitest + @vue/test-utils
  e2e/                                 Playwright（AC-01~AC-06，跑 build 產物）
scripts/
  compile.ps1 / package.ps1 / run.ps1 / stop.ps1     FR-28
```

### 2.4 對話框堆疊設計（承 spec §8.3 S2 狀態機）

階段 2 Handoff 點名「須以堆疊結構或明確狀態列舉承載，避免用布林旗標拼湊」。**採顯式堆疊**：

```ts
type DialogFrame =
  | { kind: 'todoForm';     mode: 'create' | 'edit'; todoId?: string }
  | { kind: 'categoryForm'; mode: 'create' | 'edit'; categoryId?: string;
      openedFromTodoForm: boolean }          // ← 決定關閉後退回 NONE 或退回 todoForm 並回寫種類欄
  | { kind: 'confirm';      message: string; onConfirm: () => void }

const dialogStack = ref<DialogFrame[]>([])   // 空陣列 = NONE
```

- `push` / `pop` 對應 S2 的轉出／退回；「確認刪除」為 `splice(0)` 一次清空兩層。
- z-index 由堆疊索引推導（`1000 + index * 10`），滿足 `ui-requirements.md` §12「種類對話框層級高於待辦對話框」。
- `openedFromTodoForm` 為布林，但**只有一個**且語意單一，非「用布林旗標拼湊狀態機」。

---

## 3. 資料/狀態模型與權威 [D2]

### 3.1 權威來源（**非 DDL** —— 本專案無資料庫）

本專案資料模型的權威由**兩份成對的產物**構成，缺一即出現「型別綠燈、執行期爆炸」：

| # | 權威 | 形態 | 守備範圍 |
|---|---|---|---|
| **A1** | `src/domain/types.ts` | TypeScript 型別定義 | **編譯期**：應用程式碼內部對 `Todo`／`Category`／`PersistedState` 的所有存取 |
| **A2** | `scheduleStorage.parseState()` | 執行期 schema 守門函式 | **執行期**：從 localStorage 反序列化回來的未知資料 |

> **為何必須成對**：TypeScript 型別在執行期不存在。localStorage 的內容可能來自舊版本、使用者手動編輯、或其他分頁寫入的損毀資料，`JSON.parse` 的結果實際型別是 `any`。若只有 A1 而把 `JSON.parse` 結果直接 `as PersistedState`，型別檢查會通過但執行期會在任意位置炸開 —— 這正是 FR-25 要防的情境。**`parseState()` 是型別系統與外部世界的唯一邊界，禁止在其他任何位置對 storage 資料做型別斷言。**

### 3.2 型別定義（A1）

```ts
// domain/types.ts —— 資料契約的編譯期權威
export type ThemeName = 'dark' | 'light'
export type ViewMode  = 'day' | 'week' | 'month'

/** 'YYYY-MM-DD'（本地時區日曆日，非 UTC 瞬間） */
export type DateString = string
/** 'HH:mm'，24 小時制、補零 */
export type TimeString = string

export interface Category {
  id: string          // crypto.randomUUID()
  name: string        // 非空白、≤ 50 字（SA-D11）
  color: PaletteColor // 10 色色盤之一（BR-06）
  createdAt: string   // ISO 8601，供「新增者置末端」排序
}

export interface Todo {
  id: string
  subject: string     // 非空白、≤ 100 字（BR-10）
  categoryId: string  // → Category.id（BR-03、INV-01）
  date: DateString
  startTime: TimeString  // 00:00 ~ 23:58（SA-D2）
  endTime: TimeString    // 00:01 ~ 23:59，且 > startTime（BR-02、INV-03）
  createdAt: string
  updatedAt: string
}

export interface PersistedState {
  schemaVersion: 1
  theme: ThemeName
  categories: Category[]
  todos: Todo[]
}

export type ErrorCode = 'E-01'|'E-02'|'E-03'|'E-04'|'E-05'|'E-06'|'E-07'
export type ActionResult =
  | { ok: true }
  | { ok: false; code: ErrorCode; params?: Record<string, string | number> }
```

- `PaletteColor` 為 10 色的字面量聯集型別，使 BR-06 成為**編譯期**約束。
- `ActionResult` 的 `params` 專供 E-05 帶入引用筆數 N（訊息文案由 L1 依 `constants.ts` 組出，見 §6.2）。

### 3.3 應用狀態（L2 持有）

```ts
const state = reactive({
  todos:      [] as Todo[],
  categories: [] as Category[],
  theme:      'dark'  as ThemeName,   // 持久化
  anchorDate: todayString(),          // ★ 不持久化（spec §8.4）
  viewMode:   'day'   as ViewMode,    // ★ 不持久化
})
```

**衍生 computed**（不進 state，避免同步失真）：

| computed | 用途 | 效能考量 |
|---|---|---|
| `todosByDate: Map<DateString, Todo[]>` | 三種檢視共用的日期索引 | **NFR-02 關鍵**：月檢視 42 格改為 42 次 `Map.get`，取代 42 × N 次 filter（階段 2 Handoff 點名的熱點） |
| `categoryById: Map<string, Category>` | 事件方塊取色 | 取代每個事件方塊各做一次 `find` |
| `visibleRange` | 依 `viewMode` + `anchorDate` 算出的起訖日 | 由 `dateRange.ts` 純函式計算 |
| `rangeTitle` | 頂列區間標題字串 | 格式定死於 §10.2 |

### 3.4 儲存契約與演進（承 spec §8.4）

鍵名 `personal-schedule`，單鍵原子寫入（SA-D8）。

```ts
// storage/scheduleStorage.ts
const STORAGE_KEY = 'personal-schedule'
const CURRENT_SCHEMA_VERSION = 1

/** 執行期權威（A2）：唯一允許把未知資料收斂為 PersistedState 的位置 */
export function parseState(raw: string | null): PersistedState | null
/** 版本遷移表；目前只有 v1，故為空表。新增版本時在此登錄 */
const migrations: Record<number, (s: unknown) => unknown> = {}
export function seed(): PersistedState        // FR-24
export function save(s: PersistedState): void // 可能拋出 QuotaExceededError
```

**`parseState()` 的檢查清單（任一不過即回傳 `null`，由呼叫端走 FR-25 seed 流程）**：
1. `JSON.parse` 不拋例外。
2. 頂層為物件，`schemaVersion` 為數字且 ≤ `CURRENT_SCHEMA_VERSION`；小於則依序套用 `migrations`。
3. `theme ∈ {'dark','light'}`；`categories`、`todos` 皆為陣列。
4. 每個 Category：`id`／`name` 為非空字串、`color` ∈ 10 色色盤。
5. 每個 Todo：必填欄位型別正確、`date` 符合 `YYYY-MM-DD`、`startTime`／`endTime` 符合 `HH:mm` 且 `endTime > startTime`、**`categoryId` 存在於 `categories` 中（INV-01 的執行期守門）**。
6. `categories.length ≥ 1`（INV-02）。

> 檢查 5 的最後一項是關鍵：即使程式碼保證 FR-21 不會刪掉被引用的種類，**外部竄改的資料仍可能違反 INV-01**。此處攔不住就會在事件方塊取色時得到 `undefined`。

**演進規劃**：`schemaVersion` 是唯一遷移接點。Phase 2 若加入待辦完成狀態，流程為 → 升 `CURRENT_SCHEMA_VERSION` 為 2 → 於 `migrations[1]` 登錄「補 `done: false` 欄位」→ `parseState` 自動套用。舊版本讀到 v2 資料時（`schemaVersion > CURRENT`）走 seed，屬預期的向前不相容。

---

## 4. 執行模型與失敗語意 [D3]

### 4.1 型態判定

本系統為**單執行緒瀏覽器環境、單一使用者、無共享可變狀態、無非同步 I/O 邊界**。因此 **D3 不套用「鎖／交易／樂觀鎖」**（那是有並發共享狀態時的答案），改答**同步 mutation 的失敗語意與可重現性**。

### 4.2 執行模型：write-through with rollback

每個寫入型 action 是一次**完全同步**的三段式操作，不存在暴露給 UI 的中間態：

```
① 快照（結構化淺拷貝受影響集合）
② 變更記憶體狀態
③ persist() → try 成功：回傳 { ok: true }
            → catch 失敗：console.error（不含使用者輸入內容）
                          → 回滾至快照
                          → 回傳 { ok: false, code: 'E-07' }
```

- **選定「各 action 顯式呼叫 `persist()`」而非 deep watcher 的理由**（見 §8.3）：watcher 的寫入發生在變更後的非同步 flush，已與觸發它的對話框脫鉤，E-07 無法歸屬到當前對話框，回滾也需另建機制。SA-D9「E-07 須回饋到當前對話框」在 watcher 方案下**不成立**。
- 為避免「忘記呼叫 persist」，所有寫入型 action 一律經由單一內部 wrapper：

```ts
function mutate(fn: () => void): ActionResult {
  const snapshot = { todos: [...state.todos], categories: [...state.categories], theme: state.theme }
  fn()
  try { save(toPersisted(state)); return { ok: true } }
  catch (e) {
    console.error('[schedule] persist failed', e instanceof Error ? e.name : 'unknown')
    Object.assign(state, snapshot)
    return { ok: false, code: 'E-07' }
  }
}
```

### 4.3 失敗語意矩陣

| 失敗情境 | 偵測點 | 語意 | 使用者可見結果 |
|---|---|---|---|
| 表單驗證不通過 | `validation.ts`（persist 前） | 不進入 mutate，狀態完全未動 | E-01~E-04 inline 紅字，對話框不關閉 |
| 種類被引用／為唯一僅存 | `categoryIntegrity.ts`（persist 前） | 同上 | E-05／E-06，對話框不關閉 |
| localStorage 寫入失敗 | `mutate()` 的 catch | **原子回滾**，記憶體狀態回到操作前 | E-07 inline 紅字，對話框不關閉 |
| 目標實體已不存在（id 找不到） | action 開頭 | `console.error` 後關閉對話框，不視為使用者錯誤 | 對話框關閉 |
| 啟動時無資料 | `parseState` 回傳 `null` | 執行 seed（FR-24） | 7 個預設種類、待辦空 |
| 啟動時資料損毀／版本不支援 | `parseState` 各項檢查 | `console.error` 後執行 seed（FR-25） | 同上，**不崩潰** |
| `setTheme` 的 persist 失敗 | `mutate()` 的 catch | 主題仍即時套用；無對話框可承載訊息 | 僅 `console.error`（spec §9 已定） |

### 4.4 可重現性與唯一的「類競態」

- **可重現性**：所有操作為同步且無隨機順序，相同輸入序列必得相同 `PersistedState`（唯一的非決定性來源為 `crypto.randomUUID()` 與 `createdAt` 時戳，兩者皆不影響顯示邏輯）。
- **多分頁 last-write-wins**：使用者在同一瀏覽器開啟兩個分頁時，兩者各持有獨立的記憶體狀態，後執行 `save()` 者會整份覆蓋先前者。這是本系統唯一的類競態。
  > **【待確認】多分頁同時開啟的資料覆蓋**。假設：**MVP 不處理**（不監聽 `window.storage` 事件、不做合併）。理由：① spec 未列此需求；② 監聽 storage 事件後還需定義衝突合併策略，成本遠超 MVP；③ 使用情境為單機個人行事曆，同開兩分頁編輯屬邊緣情境。**建議記為已知限制**；若使用者要求處理，最低成本方案為監聽 `storage` 事件並以「偵測到外部變更即整份重載並提示」處理，屬 Phase 2 範圍。

---

## 5. 介面契約 [D5]

**無對外 HTTP／CLI／事件介面**（spec §9 已標 N/A）。本節定義三組內部契約，作為模組邊界的驗收依據。

### 5.1 L2 action 契約（`useSchedule`）

| Action | 簽章 | 成功副作用 | 失敗碼 |
|---|---|---|---|
| `loadState()` | `() => void` | 填入五項狀態；無資料／損毀時 seed | 無（永不拋出） |
| `createTodo(input)` | `(TodoInput) => ActionResult` | 新增 Todo、persist、`anchorDate = input.date`（BR-14） | E-01／E-02／E-03／E-07 |
| `updateTodo(id, input)` | `(string, TodoInput) => ActionResult` | 更新、persist、`anchorDate = input.date`（SA-D4） | E-01／E-02／E-03／E-07 |
| `deleteTodo(id)` | `(string) => ActionResult` | 移除、persist | E-07 |
| `createCategory(input)` | `(CategoryInput) => ActionResult` | 新增（置末端）、persist | E-04／E-07 |
| `updateCategory(id, input)` | `(string, CategoryInput) => ActionResult` | 更新、persist | E-04／E-07 |
| `deleteCategory(id)` | `(string) => ActionResult` | 移除、persist | **E-05（含 params.n）／E-06**／E-07 |
| `setTheme(t)` | `(ThemeName) => ActionResult` | 套用主題、persist | E-07（僅 log） |

```ts
interface TodoInput     { subject: string; categoryId: string; date: DateString
                          startTime: TimeString; endTime: TimeString }
interface CategoryInput { name: string; color: PaletteColor }
```

**契約約定**：`deleteCategory` 內部依 SA-D1 順序判定 —— 先算引用筆數 N，N ≥ 1 即回 `{ok:false, code:'E-05', params:{n:N}}`；否則若 `categories.length === 1` 回 `E-06`；皆通過才 mutate。**二次確認由 L1 負責，action 本身不做確認**（action 被呼叫時即視為已確認）。

### 5.2 L3 純函式契約（節錄關鍵簽章）

```ts
// validation.ts
validateTodo(input: TodoInput): ErrorCode | null      // 依 E-01 → E-02 → E-03 順序回傳第一個
validateCategory(input: CategoryInput): ErrorCode | null

// dateRange.ts
shiftAnchor(d: DateString, mode: ViewMode, dir: -1 | 1): DateString
weekRange(d: DateString): { start: DateString; end: DateString }   // 週日起算（BR-13）
monthGrid(d: DateString): DateString[]                             // 恰 42 格，週日起算
formatRangeTitle(d: DateString, mode: ViewMode): string            // 格式見 §10.2

// timeGeometry.ts
topPx(t: TimeString): number            // (h * 60 + m) / 60 * 48
heightPx(s: TimeString, e: TimeString): number   // max(28, (end-start)/60*48)
scrollTopFor7am(): number               // 7 * 48 = 336

// categoryIntegrity.ts
referenceCount(categoryId: string, todos: Todo[]): number
canDelete(categoryId: string, todos: Todo[], total: number): ErrorCode | null  // SA-D1 順序
```

### 5.3 L1 元件契約（共用元件）

| 元件 | props | emits |
|---|---|---|
| `BaseDialog` | `width: number`, `zIndex: number` | `close`（點遮罩時發出；點內部不發出） |
| `TodoFormDialog` | `mode: 'create'\|'edit'`, `todo?: Todo`, `categories: Category[]`, `defaultDate: DateString` | `submit(TodoInput)`, `requestDelete`, `requestNewCategory`, `close` |
| `CategoryFormDialog` | `mode`, `category?: Category` | `submit(CategoryInput)`, `requestDelete`, `close` |
| `ConfirmDialog` | `message: string` | `confirm`, `cancel` |
| `CharCounter` | `current: number`, `max: number` | — |
| `EventBlock` | `todo: Todo`, `color: string`, `compact: boolean` | `click` |

---

## 6. 跨切面 [D4]

### 6.1 認證與授權

**N/A** —— 無後端、無多使用者、無登入（brief 決策 D1）。不設計任何 auth 機制。

### 6.2 統一錯誤處理

- **單一錯誤型別**：所有可預期失敗以 `ActionResult` 的 `ErrorCode` 表達，**不拋例外跨層**。例外只在 L4 的 `save()` 內部產生，並在 L2 的 `mutate()` 立即收斂為 `E-07`。
- **文案集中**：E-01~E-07 的文案只存在於 `constants.ts` 的 `ERROR_MESSAGES` 對照表；**L1 元件禁止自行組裝錯誤字串**（唯一例外為 E-05 需代入筆數 N，以 `ERROR_MESSAGES['E-05'](n)` 的函式形式提供）。此約束是 §10.2「文案逐字定死」得以成立的機制。
- **呈現位置統一**：所有錯誤訊息皆顯示於當前對話框按鈕列上方，週末色、字級 12px（spec §5.8）。無 Toast（SA-D7）、無全域錯誤橫幅。

### 6.3 log 邊界（**不含 PII**）

- 只使用 `console.error`，**不使用 `console.log` 輸出營運資訊**。
- **禁止 log 使用者輸入內容** —— 待辦主旨與種類名稱屬個人資料，log 一律只記錄錯誤類型／代碼／例外名稱，不記 payload。上方 `mutate()` 範例刻意只記 `e.name` 而非整個 error 物件或 state，即為此故。
- 禁止空 catch（NFR-09）；每個 catch 至少一行 `console.error`。以 ESLint `no-empty` 規則機械化把關。

### 6.4 XSS 與輸入處理

- 全專案**禁用 `v-html`**（NFR-05），以 ESLint `vue/no-v-html: error` 強制。使用者輸入一律走 Vue text interpolation。
- 輸入長度以 `maxlength` 硬限（主旨 100、名稱 50），驗證層再做一次「非空白」檢查（`trim().length > 0`）。

### 6.5 主題切換機制

- 深淺兩套色票以 CSS 自訂屬性定義於 `styles/tokens.css`，掛在 `:root[data-theme="dark"]` 與 `:root[data-theme="light"]`。
- `setTheme()` 只做兩件事：改 `state.theme` → `document.documentElement.dataset.theme = t`。**不重新渲染任何元件**，因此 NFR-02 的「主題切換 < 100ms」幾乎必然達成（純 CSS 重繪）。

---

## 7. 執行環境 vs 測試環境一致性 [D7] ★

> **核心命題：你測的東西 = 你出貨的東西嗎？** 本專案的答案有六處落差，逐項列出並給驗證策略。

### 7.1 落差清單

| # | 落差 | 風險 | 若不處理的後果 |
|---|---|---|---|
| **G1** | `vite dev`（未打包 ESM、HMR）vs `vite build` + `vite preview`（minified 產物） | 中 | 打包後才出現的問題（如 CSS 順序、tree-shaking 誤刪）不會被測到；**AC 全過但出貨產物壞掉** |
| **G2** | jsdom 的 `localStorage` vs 真實瀏覽器 localStorage | **高** | jsdom 實作**無 5MB 配額、不拋 `QuotaExceededError`**。FR-23／E-07 的整條失敗路徑在單元測試中只能靠 mock 拋錯模擬，等於**從未在真實環境驗證過** |
| **G3** | jsdom 無版面引擎（`getBoundingClientRect` 恆回 0） | **高** | AC-06 的所有像素規格（250px／62px／48px／28px／440px／380px／32px）在 jsdom 中**斷言什麼都會過**，屬「以錯誤理由通過」 |
| **G4** | 測試時鐘 vs 真實系統時鐘（FR-26「今日」= 系統日期） | **高** | 測試在不同日期執行會漂移；跨月／跨年邊界的測試可能今天過、下個月掛 |
| **G5** | 測試間的 localStorage 殘留 | 中 | AC-05 的「首次啟動」情境需要**真正空的** storage；殘留會讓 seed 分支從未被執行卻顯示通過 |
| **G6** | **測試 harness 自身的 D7**：Playwright 注入初始 localStorage 的時機 | **高** | 若用 `page.evaluate` 在導航後設定，應用早已完成 `loadState()` 與 seed，測試實際驗證的是「seed 後又被覆蓋」的狀態 —— **以錯誤理由通過，比紅燈更危險** |

### 7.2 驗證策略

| 測試層 | 工具與環境 | 涵蓋 | 對應落差 |
|---|---|---|---|
| **單元測試** | Vitest（node 環境，不需 jsdom） | `domain/**` 全部純函式、`scheduleStorage` 的 parse／migrate／seed（注入 `Storage` 替身）、`useSchedule` 的 action 與失敗語意 | — |
| **元件測試** | Vitest + jsdom + @vue/test-utils | 對話框開關與層級、表單驗證訊息文字、字數計數器、事件方塊內容文字 | **不得**用於像素斷言（G3） |
| **E2E 驗收** | **Playwright，對 `vite build` 產物以 `vite preview` 提供服務** | AC-01 ~ AC-06 六條 | **G1**（跑出貨產物，非 dev server） |
| **像素規格驗收** | Playwright `locator.boundingBox()` 對真實渲染量測 | AC-06 的具體尺寸；深淺兩套色票以 `getComputedStyle` 取實際值比對 | **G3** |
| **E-07 真實路徑** | Playwright：先以巨量資料填滿 localStorage 逼近配額，再執行一次新增 | FR-23 的真實 `QuotaExceededError` 至少驗證一次 | **G2** |
| **時鐘控制** | Playwright `clock.setFixedTime()` 在導航前固定系統時間 | FR-26 今日標示、AC-05；**額外跑一組跨月／跨年邊界日期** | **G4** |
| **測試隔離** | 每個 E2E test 前 `context.clearCookies()` ＋ 以 `addInitScript` 明確設定 storage 初始狀態（含「明確設為空」） | 測試間零污染 | **G5** |
| **注入時機** | **一律使用 `page.addInitScript()`**（在頁面任何腳本執行前注入），**禁止用導航後的 `page.evaluate` 設定初始 storage** | 前置狀態真正生效 | **G6** |

### 7.3 斷言紀律（承 skill 的 ⭐ 教訓）

- **斷言被測程式實際收到的輸入與被擋的真實理由，而非僅斷言結果**：
  - 驗證 E-05 時，不可只斷言「對話框沒關閉」—— 必須斷言**畫面上出現的字串確實是「此種類尚有 3 筆待辦，無法刪除」且 N = 3**，並額外斷言 localStorage 內容在操作前後**逐位元組相同**（證明真的沒寫入）。
  - 驗證 FR-25 資料損毀復原時，不可只斷言「應用有渲染」—— 必須先寫入一段確定損毀的 JSON，斷言 `console.error` 有被呼叫，且最終 storage 內容等於 seed 結果。
  - 驗證 AC-05 首次啟動時，必須斷言**注入前 storage 確實為空**（而非假設它是空的）。
- **禁止在 E2E 中以 `waitForTimeout` 取代明確等待**，避免「碰巧通過」。

### 7.4 對出貨產物驗收

- `scripts/package.ps1` 產生 `dist/`；`scripts/run.ps1` 以 `vite preview` 服務 `dist/`。
- **E2E 與效能量測（NFR-01~03）一律指向 `run.ps1` 啟動的 preview server**，不指向 dev server。
- 階段 6 的驗收報告須記錄「所測產物 = `dist/` 之 build hash」，使「測的 = 出的」可被稽核。

---

## 8. 技術選型與取捨 [D6]

### 8.1 語言：TypeScript vs JavaScript　→ **選 TypeScript**（使用者拍板）

| 方案 | 優點 | 缺點 |
|---|---|---|
| **TypeScript（選用）** | §3.1 的 A1「編譯期權威」得以成立；`PaletteColor` 字面量聯集使 BR-06 成為編譯期約束；`ActionResult` 聯集型別強制呼叫端處理失敗分支 | 多一份 `tsconfig.json`；`parseState` 的收斂寫法較繁瑣 |
| JavaScript | 建置最簡、與參照 demo 一致 | 資料契約只剩文件與執行期檢查，`schemaVersion` 演進無編譯期保護 |

> **偏離全域預設之說明**：全域 CLAUDE.md 預設 Java + Spring Boot。本專案於階段 1 決策 D1 經使用者明確選定 Vue 3 + Vite 純前端，本階段進一步選定 TypeScript，皆為使用者裁定而非 agent 自行假設。

### 8.2 狀態管理：composable + reactive vs Pinia　→ **選 composable + reactive**（使用者拍板）

| 方案 | 優點 | 缺點 |
|---|---|---|
| **單一 composable ＋ `reactive`（選用）** | 零額外執行期相依；本專案只有一個 store，Pinia 的分模組能力用不到；單元測試 `import` 後直接呼叫，無需 `setActivePinia` 前置 | 無 devtools 時光旅行；日後若真要拆多 store 需重構 |
| Pinia | 官方標準、devtools 支援、`createTestingPinia` | 多一個相依與安裝步驟；本專案規模下層級好處有限 |

**取捨理由**：符合簡約優先原則（`AGENTS.md` 通用工程規範第 2 條）。**風險緩解**：`useSchedule` 以模組單例輸出，並提供 `__resetForTest()` 供測試重置，避免測試間狀態殘留（呼應 G5）。

### 8.3 持久化觸發：顯式 persist vs deep watcher vs watcher+debounce　→ **選顯式 persist**（使用者拍板）

| 方案 | 優點 | 缺點 |
|---|---|---|
| **各 action 顯式 `persist()`（選用）** | 寫入失敗與觸發它的操作同一呼叫棧 → **E-07 可精準回饋到當前對話框**（SA-D9 的成立前提）；可在同一 catch 內回滾 | 需記得呼叫 → 以單一 `mutate()` wrapper 收斂（§4.2） |
| deep watcher | 不可能忘記寫入 | 寫入在非同步 flush，已與對話框脫鉤，**E-07 無法歸屬**；回滾需另建機制 |
| watcher + debounce | 連續操作只序列化一次，NFR-04 上限下效能最佳 | 「儲存後立即重整」有真實遺失風險，**直接抵觸 AC-05**；錯誤歸屬問題同上 |

**決定性理由**：SA-D9 是既有規格約束，watcher 系方案會使其無法實現。效能疑慮以 §9.1 的措施處理。

### 8.4 日期運算：自寫純函式 vs date-fns vs dayjs　→ **選自寫純函式**（SD 裁定）

| 方案 | 優點 | 缺點 |
|---|---|---|
| **自寫 `dateRange.ts`（選用）** | 零相依；需求面窄（±1 天／±7 天／±1 月、週起訖、42 格、三種標題格式）；NFR-07 要求核心日期邏輯 **100% 覆蓋**，自寫的表面積小且完全可控 | 月份加減有經典陷阱（`1/31 + 1 月`），需自行正確處理 |
| date-fns | 正確性經考驗、tree-shakable | 多一個相依；為了約 6 個函式引入整個生態 |
| dayjs | 體積小、API 友善 | 同上；且鏈式 API 產生的不可變性語意需額外注意 |

**風險緩解（必須落實）**：`addMonths` 一律以「先設 `date=1` → 加月 → 再夾住日」的作法實作，並**強制**加入下列邊界單元測試：`2026-01-31 +1月`、`2026-03-31 -1月`、`2024-02-29 +1年`、`2026-12-25 +1月`（跨年）、`2026-01-01 -1天`（跨年回退）。

### 8.5 樣式：原生 CSS + CSS 自訂屬性 vs CSS Modules vs Tailwind　→ **選原生 CSS + 自訂屬性**（SD 裁定）

`ui-requirements.md` 給的是**具體 px 與 hex**（250px、62px、48px、`#1a1c1e`…），且深淺兩套色票是天然的 CSS 自訂屬性使用情境。引入 Tailwind 需把具體數值轉成 utility class 再處理任意值，反而增加 1:1 還原的失真風險；CSS Modules 的作用域好處在單頁應用中由 SFC `<style scoped>` 已提供。

### 8.6 測試工具　→ Vitest（單元／元件）＋ Playwright（E2E）

Vitest 與 Vite 共用設定與轉譯管線，避免第二套建置組態產生 D7 落差。Playwright 提供 `addInitScript`（G6）、`clock`（G4）、`boundingBox`（G3）三項本專案剛好都需要的能力。

---

## 9. 非功能落地準備 [D8]

| NFR | 設計面準備 |
|---|---|
| NFR-01 TTI < 1.5s | 單頁、無路由、無 code splitting 需求；字型 Noto Sans TC 以 `font-display: swap` 載入，避免阻塞首次繪製 |
| **NFR-02 切換 < 100ms** | ① `todosByDate` Map 索引（§3.3）取代 42 × N filter；② 主題切換為純 CSS 自訂屬性替換，不觸發元件重渲染（§6.5）；③ 事件方塊以 `v-for` + `:key="todo.id"` 確保最小 DOM 異動 |
| NFR-03 導覽 < 100ms | 同 NFR-02 的索引機制；`shiftAnchor` 為 O(1) 純函式 |
| NFR-04 容量 5,000 筆／50 種類 | `persist()` 為全量序列化。提供 dev-only 工具函式估算目前序列化位元組數；階段 6 以合成資料量測 |
| NFR-05 禁 `v-html` | ESLint `vue/no-v-html: error`，納入 `compile` 腳本 |
| NFR-06 不存憑證 | 儲存契約（§3.4）僅四個欄位，型別層即封閉 |
| **NFR-07 覆蓋率** | Vitest coverage thresholds 寫進設定檔：`src/domain/**` 與 `src/storage/**` 門檻 100%、global 70%。**未達門檻即 build 失敗**，不靠人工檢查 |
| NFR-08 Chrome／Edge | Playwright 專案設定兩個 browser project（皆為 Chromium 核心，設定 channel `chrome` 與 `msedge`） |
| NFR-09 禁空 catch | ESLint `no-empty: ['error', { allowEmptyCatch: false }]` |

---

## 10. 設計權衡彙整

### 10.1 決策一覽

| # | 決策 | 選擇 | 主要取捨 | 決定者 |
|---|---|---|---|---|
| SD-1 | 語言 | TypeScript | 建置複雜度 ↔ 資料契約的編譯期權威 | 使用者 |
| SD-2 | 狀態管理 | composable + `reactive` | devtools／擴充性 ↔ 零相依與簡約 | 使用者 |
| SD-3 | 持久化觸發 | 各 action 顯式 `persist()` | 樣板碼 ↔ E-07 歸屬與可回滾（SA-D9 前提） | 使用者 |
| SD-4 | 日期運算 | 自寫純函式 | 自行維護正確性 ↔ 零相依與 100% 可覆蓋 | SD |
| SD-5 | 樣式 | 原生 CSS + 自訂屬性 | 工具鏈便利 ↔ 1:1 還原保真度 | SD |
| SD-6 | 測試 | Vitest + Playwright | — ↔ 與 Vite 共用管線、具備 D7 所需三項能力 | SD |
| SD-7 | 對話框狀態 | 顯式 `DialogFrame[]` 堆疊 | — ↔ 避免布林旗標拼湊狀態機 | SD |
| SD-8 | 失敗語意 | write-through with rollback | — ↔ 不暴露部分完成的中間態 | SD |
| SD-9 | 資料模型權威 | `types.ts`（編譯期）＋ `parseState()`（執行期）成對 | 多一層收斂程式碼 ↔ 消除「型別綠、執行期爆」 | SD |

### 10.2 **格式化定死表**（影響測試逐字比對，不得由實作階段自由發揮）

> `system-design` skill 要求：「會影響測試逐字比對穩定性者必須定死」。以下全部集中於 `domain/constants.ts`，測試與實作共用同一常數來源。

| 用途 | 定死格式 | 範例 | 注意 |
|---|---|---|---|
| 當日標題 | `{yyyy}年{M}月{d}日` | `2026年8月5日` | 月／日**不補零** |
| 當週標題 | `{M}月{d}日 – {M}月{d}日` | `8月2日 – 8月8日` | 分隔符為 **EN DASH `–`（U+2013）**，前後各一個半形空格；**不是** hyphen `-` |
| 當月標題 | `{yyyy}年{M}月` | `2026年8月` | 月不補零 |
| 迷你月曆標題 | `{yyyy}年{M}月` | `2026年8月` | 同上 |
| 時刻列標籤 | `{HH}:00` | `07:00` | 小時**補零** |
| 事件方塊時間 | `{HH}:mm–{HH}:mm` | `09:00–10:00` | **EN DASH，前後無空格**（與週標題不同，勿混用） |
| 當日檢視星期 | 全名 | `星期一` | — |
| 星期標頭 | 單字 | `日 一 二 三 四 五 六` | — |
| 月檢視溢出 | `還有{N}項` | `還有2項` | **無空格**；N 為未顯示筆數 |
| 字數計數器 | `{current}/{max}` | `6/100`、`2/50` | 斜線前後**無空格** |
| 刪除確認文案 | `確定刪除「{名稱}」？此操作無法復原。` | `確定刪除「專案進度會議」？此操作無法復原。` | 直角引號「」；全形問號與句號 |
| E-05 | `此種類尚有{N}筆待辦，無法刪除` | `此種類尚有3筆待辦，無法刪除` | N 為**引用該種類的待辦總數**，非當前區間內筆數 |
| E-01 ~ E-04、E-06、E-07 | 見 spec §5.8，逐字不變 | — | 由 `ERROR_MESSAGES` 單一來源提供 |

### 10.3 接手階段 2 交付物的裁示

| 項目 | 來源 | SD 裁示 |
|---|---|---|
| 種類名稱上限 50 字＋計數器 | spec §11 風險 #1（原【待確認】） | **採用**。已於階段 3 期間回補為 spec Revision R1（SA-D11） |
| 語言／狀態管理／持久化觸發 | spec §7 標「由階段 3 決定」 | **裁定完成**（SD-1~SD-3），已回補為 spec Revision R2 |
| 對話框層級以堆疊或狀態列舉承載 | spec Handoff「需架構決策處」 | **採用堆疊**（§2.4 `DialogFrame[]`） |
| 啟動時 seed 與主題還原須為單一初始化流程 | spec Handoff、階段 1 Handoff | **採用**：`loadState()` 為唯一初始化入口，一次 `parseState` 決定三者（§5.1） |
| 月檢視 42 格先建日期索引 | spec Handoff「效能熱點」 | **採用**：`todosByDate` computed（§3.3） |
| `persist` 是否 debounce | spec Handoff「效能熱點」 | **推翻 debounce**。理由：抵觸 AC-05 且破壞 E-07 歸屬（§8.3） |
| `Todo.date`／`startTime`／`endTime` 維持三欄分離 | spec Handoff「資料模型擴充點」 | **維持分離**。BR-02「不跨日」在分離模型下是欄位級不變式，合併為 datetime 反而需額外驗證 |
| `Category.createdAt` 僅供末端排序 | spec Handoff | **維持**。日後需自訂排序時再改為顯式 `order` 欄位，屬 Phase 2 |

### 10.4 本階段新增的【待確認】

1. **【待確認】多分頁同時開啟時的 last-write-wins 覆蓋**（§4.4）。假設：**MVP 不處理**，記為已知限制。理由：spec 未列此需求；處理需定義衝突合併策略，成本遠超 MVP；單機個人行事曆同開兩分頁編輯屬邊緣情境。**若使用者要求處理，屬 Phase 2 範圍。**

---

## Handoff Notes（給 Tech Lead）

### 高風險模組（建議優先、單獨排任務並加強測試）

1. **`domain/dateRange.ts`** —— 月份加減陷阱（`1/31 +1月`）、跨年邊界、42 格月曆的前後月補格、週日起算。§8.4 已列出五個**必須**存在的邊界測試案例。此模組錯了，三種檢視全錯。
2. **`storage/scheduleStorage.ts` 的 `parseState()`** —— §3.4 的六項檢查是 INV-01~INV-03 在執行期的唯一守門。特別是「`categoryId` 必須存在於 `categories` 中」這一項最容易被略過，但正是外部竄改資料時的崩潰點。
3. **`domain/timeGeometry.ts`** —— 三種檢視共用；最小高 28px 的夾制與「高度對應時長」的關係要明確（夾制後方塊底部會超出實際迄時位置，這是規格接受的行為）。
4. **`useSchedule.mutate()` 的回滾** —— 淺拷貝陣列即可（元素為不可變的新物件），但**若實作改為原地修改物件，回滾會失效**。此處須以測試釘住：mock `save` 拋錯後斷言 state 逐欄位等於操作前。
5. **對話框堆疊的退回邏輯** —— `openedFromTodoForm` 為真時關閉種類框須退回待辦框**並回寫種類欄**（FR-18）；為假時退回 `NONE`。兩條路徑都要測。

### 需先建立的共用元件（其他任務的前置相依）

- `domain/types.ts`、`domain/constants.ts`（含 §10.2 格式化定死表與 `ERROR_MESSAGES`）—— **所有其他模組的前置**，建議列為第一個任務。
- `components/dialogs/BaseDialog.vue`（遮罩、置中、點內部不關閉、z-index 由堆疊索引推導）
- `components/common/CharCounter.vue`
- `components/views/TimeGrid.vue`、`components/views/EventBlock.vue`（當日與當週共用）
- `scripts/{compile,package,run,stop}.ps1`（FR-28）—— **建議在階段 3.5 之前就備妥**，因 E2E 必須跑在 `run.ps1` 啟動的 build 產物上（§7.4）

### 建議任務切分點

依「相依方向由內而外」切：
① 型別與常數 → ② 領域純函式（validation／dateRange／timeGeometry／categoryIntegrity）→ ③ storage（parse／migrate／seed／save）→ ④ useSchedule（含 mutate 與 8 個 action）→ ⑤ 版面骨架與 tokens.css → ⑥ 側邊欄四元件 → ⑦ TimeGrid／EventBlock → ⑧ 三種檢視 → ⑨ 對話框四元件與堆疊 → ⑩ 建置腳本 → ⑪ E2E 補完。

①~④ 全部無 Vue 相依，可完全以單元測試驅動（TDD 友善），且正好涵蓋 NFR-07 要求 100% 覆蓋的範圍。

### 需特別測的邊界條件

- **日期**：`2026-01-31 +1月`、`2026-03-31 -1月`、`2024-02-29 +1年`、跨年 ±1 天、月曆首格為上月／末格為下月。
- **時間**：`startTime = endTime`（須擋，E-03）、`23:58 → 23:59`（合法且高度僅 0.8px → 被夾為 28px）、`00:00 → 00:01`。
- **種類刪除**：被引用（E-05，斷言 N 值正確）、唯一僅存且未被引用（E-06）、**唯一僅存且被引用（依 SA-D1 應顯示 E-05 而非 E-06）**。
- **持久化**：storage 為空、JSON 損毀、`schemaVersion = 0`／`= 2`、`categories` 為空陣列（違反 INV-02）、`categoryId` 指向不存在的種類（違反 INV-01）。
- **字數**：主旨第 100／101 字、名稱第 50／51 字、僅空白字元的主旨與名稱（須擋）。
- **月檢視**：某日恰好 3 筆（不顯示「還有」）、恰好 4 筆（顯示「還有1項」）。

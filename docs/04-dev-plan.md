# 開發計畫（Dev Plan）— 個人待辦事項行事曆管理

## 1. 文件資訊

| 項目 | 內容 |
|---|---|
| **建立日期** | 2026-08-05 |
| **狀態** | 草稿 |
| **階段** | 4（開發計畫 TL） |
| **唯一主要輸入** | `docs/03-sd-design.md` |
| **既有基礎** | 階段 3.5 已建立專案 scaffold、四支執行腳本（FR-28）、E2E 紅燈骨架與 `tests/e2e/testids.ts` 契約（decisions D001） |
| **技術棧** | Vue 3 Composition API ＋ Vite 6 ＋ TypeScript 5.7；Vitest 3（單元／元件）＋ Playwright 1.5x（E2E）；原生 CSS ＋ CSS 自訂屬性 |
| **計畫高度** | 依 `stage4-dev-plan.md`「計畫高度規則」：任務 ＋ 相依 ＋ Consumes/Produces 介面 ＋ 每任務驗證方式；**不逐行複製實作**，僅演算法核心與易誤解處放代表性片段錨定 |

### 1.1 全域約束（每個任務都隱含適用）

以下數值一律自 SD／SA 逐字複製，實作不得自行更動：

- **語言**：TypeScript，`strict: true`、`noUncheckedIndexedAccess: true`（`tsconfig.json` 已設定）。
- **依賴方向**（SD §2.1，不得反向）：L1 檢視 → L2 狀態 → {L3 領域, L4 持久化}；L4 → L3；**L3 不依賴任何其他層**。
- **L3 零副作用**：`src/domain/**` 不得 import Vue、不得碰 `window`／`localStorage`／`Date.now()` 以外的環境（`todayString()` 一律接受可選的 `now: Date` 參數以利測試）。
- **禁 `v-html`**（NFR-05）；**禁空 catch**（NFR-09）——ESLint 已設為 error，`scripts/compile.ps1` 會擋。
- **log 邊界**（SD §6.3）：只用 `console.error`；**禁止 log 使用者輸入內容**（主旨、種類名稱屬個人資料），只記錯誤代碼與例外名稱。
- **錯誤文案單一來源**：E-01~E-07 只存在於 `src/domain/constants.ts` 的 `ERROR_MESSAGES`；元件禁止自行組裝錯誤字串。
- **testid 契約**：所有 `data-testid` 一律取自 `tests/e2e/testids.ts` 的 `TID`，值逐字對齊，不得自行命名。
- **格式化定死值**（SD §10.2）：當週標題分隔為 EN DASH `–`（U+2013）**前後各一半形空格**；事件方塊時間分隔為 EN DASH **前後無空格**；`yyyy年M月d日` 月日**不補零**；`HH:00` 小時**補零**；`還有N項` 無空格；`n/100`、`n/50` 斜線前後無空格；確認框為 `確定刪除「<名稱>」？此操作無法復原。`
- **儲存契約**：localStorage 單鍵 `personal-schedule`，`schemaVersion: 1`，僅四個頂層欄位 `schemaVersion`／`theme`／`categories`／`todos`。
- **時間範圍**：起時 `00:00`~`23:58`、迄時 `00:01`~`23:59`，且迄時**嚴格大於**起時（SA-D2、BR-02）。
- **長度上限**：主旨 100 字、種類名稱 50 字（BR-10、SA-D11）。

### 1.2 計畫層新增項（SD 未列舉，於此補上並標明來源）

> `stage4-dev-plan.md` DoD 要求「每個任務可追溯到 SD 的某段設計與 SA 的 UC/BR」。以下兩項是展開任務時發現 SD 未列舉、但 FR 明確要求的介面，於本計畫補齊並標記來源，避免實作階段各自發明。

| 編號 | 項目 | 來源 | 說明 |
|---|---|---|---|
| **PA-1** | `useSchedule` 需增加四個**不觸發持久化**的導覽 action：`setViewMode`／`setAnchorDate`／`shiftAnchorBy`／`goToday` | FR-07、FR-11、FR-26 | SD §5.1 只列了 8 個寫入型 action，未列導覽型。導覽只改 `anchorDate`／`viewMode`，而這兩項依 SD §8.4 **不持久化**，因此**不得**走 `mutate()`（走了會寫入 localStorage，違反契約） |
| **PA-2** | `TimeGrid` 需暴露 `scrollToHour(hour: number): void` 供檢視切換時呼叫 | FR-12、SA-D3 | SD §5.3 的元件契約未列此方法。捲動時機為「檢視模式切換進入」，需由父層在 `viewMode` 變更後主動觸發，故必須是可呼叫的方法而非內部 side effect |
| **PA-3** | `ActionResult` 的失敗分支由 SD §3.2 的 `params?: Record<string, string \| number>` 收窄為 `n?: number` | SD §3.2、§5.1 | 全部七個錯誤碼中，只有 E-05 需要帶值（引用筆數 N）。泛型 `Record` 會讓呼叫端得到 `string \| number` 而必須額外收窄型別才能格式化，反而削弱 TypeScript 的作用。**此為對 SD 的收窄，非擴充**，階段 5 須於 `docs/05-impl-log.md` 偏離章節登錄 |
| **PA-4** | 「目標實體已不存在」的 action 回傳值定為 `{ ok: true }` | SD §4.3 | SD §4.3 只寫「`console.error` 後關閉對話框，不視為使用者錯誤」，未定義回傳值。既然不是使用者錯誤且 UI 應關閉對話框，回傳 `{ ok: true }` 才會走到關閉分支；回傳失敗會讓對話框卡住並顯示不存在的錯誤訊息 |
| **PA-5** | `TodoFormDialog` 與 `CategoryFormDialog` 增加 `errorCode?: ErrorCode \| null` prop | SD §4.3、§6.2 | 對話框自行以 `validateTodo`／`validateCategory` 產生 E-01~E-04，但 **E-05／E-06／E-07 由 L2 的 action 回傳**，需由 `App.vue` 往下傳。SD §5.3 的 props 未含此欄位，缺了它 T19 案例 5 與 T21 就無處呈現錯誤 |

---

## 2. 檔案結構

> 決定「哪些檔案存在、各自負責什麼」先於任務切分。結構依 SD §2.3，此處補上每檔的單一責任敘述與行數預期，作為「檔案是否長太大」的判準。

| 檔案 | 單一責任 | 層 | 預期規模 |
|---|---|---|---|
| `src/domain/types.ts` | 資料契約的編譯期權威。只有型別，零執行期程式碼 | L3 | ~70 行 |
| `src/domain/constants.ts` | 色盤、預設種類、錯誤文案、格式化定死值、幾何常數、長度上限 | L3 | ~90 行 |
| `src/domain/validation.ts` | 待辦與種類的欄位驗證，回傳 `ErrorCode \| null` | L3 | ~45 行 |
| `src/domain/dateRange.ts` | 日曆日運算與區間標題格式化 | L3 | ~110 行 |
| `src/domain/timeGeometry.ts` | 時間 → 像素換算 | L3 | ~35 行 |
| `src/domain/categoryIntegrity.ts` | 種類參照計數與刪除可行性判定 | L3 | ~30 行 |
| `src/storage/scheduleStorage.ts` | localStorage 讀寫、執行期 schema 守門、版本遷移、seed | L4 | ~130 行 |
| `src/composables/useSchedule.ts` | 五項狀態、8 個寫入型 action、4 個導覽 action、衍生索引 | L2 | ~230 行 |
| `src/styles/tokens.css` | 深淺兩套色票的 CSS 自訂屬性 | — | ~60 行 |
| `src/styles/base.css` | reset、字型、共用元件樣式 | — | ~70 行 |
| `src/App.vue` | 版面骨架（側邊欄 250px ＋ 主區）、對話框堆疊渲染、初始化 | L1 | ~120 行 |
| `src/components/sidebar/BrandBar.vue` | 品牌區 ＋「＋ 新增待辦事項」按鈕 | L1 | ~40 行 |
| `src/components/sidebar/MiniCalendar.vue` | 迷你月曆 6×7 與其導覽 | L1 | ~90 行 |
| `src/components/sidebar/CategoryList.vue` | 事項種類清單 ＋「＋ 新增」 | L1 | ~50 行 |
| `src/components/sidebar/ThemeSwitch.vue` | 淺色／深色分段按鈕 | L1 | ~40 行 |
| `src/components/topbar/TopBar.vue` | 今天鈕、上下頁鈕、區間標題、檢視頁籤 | L1 | ~60 行 |
| `src/components/views/TimeGrid.vue` | 24h × 48px 時間格骨架、時刻列 62px、捲動控制 | L1 | ~70 行 |
| `src/components/views/EventBlock.vue` | 單一事件方塊（一般／緊湊兩種樣式） | L1 | ~60 行 |
| `src/components/views/DayView.vue` | 當日檢視 | L1 | ~70 行 |
| `src/components/views/WeekView.vue` | 當週檢視 | L1 | ~90 行 |
| `src/components/views/MonthView.vue` | 當月檢視 | L1 | ~90 行 |
| `src/components/dialogs/BaseDialog.vue` | 遮罩、置中、寬度、z-index、點內部不關閉 | L1 | ~50 行 |
| `src/components/dialogs/TodoFormDialog.vue` | 待辦新增／編輯表單與驗證訊息 | L1 | ~130 行 |
| `src/components/dialogs/CategoryFormDialog.vue` | 種類新增／編輯表單與色盤 | L1 | ~100 行 |
| `src/components/dialogs/ConfirmDialog.vue` | 二次確認 | L1 | ~40 行 |
| `src/components/common/CharCounter.vue` | 字數計數器 | L1 | ~25 行 |

**分割原則**：`domain/` 依「會一起改的放一起」切 —— 日期運算與時間幾何是兩種不同的變更理由（前者改曆法規則、後者改版面尺寸），故不合併。三個檢視各自獨立，但共用 `TimeGrid`／`EventBlock`，避免當日與當週各寫一份時間格。

---

## 3. 任務清單

| 任務ID | 描述 | 相依 | 對應 SD / FR / BR | 驗證方式（測試） | 預估 |
|---|---|---|---|---|---|
| **T01** | 型別與常數基礎 | — | SD §3.2、§10.2；FR-27、BR-06、BR-10、BR-11、SA-D11 | 型別編譯通過；常數值逐字斷言（含 EN DASH 碼位） | S |
| **T02** | 表單驗證純函式 | T01 | SD §5.2；FR-17、FR-22、BR-01、BR-02、BR-05、BR-10 | 12 條案例，含順序、僅空白字元、邊界時間 | S |
| **T03** | 日期區間純函式 | T01 | SD §5.2、§8.4；FR-11、BR-12、BR-13 | 18 條案例，含月加減陷阱與跨年 | M |
| **T04** | 時間幾何純函式 | T01 | SD §5.2；FR-08、FR-09、FR-12 | 8 條案例，含最小高夾制與 07:00 捲動位置 | S |
| **T05** | 種類參照完整性 | T01 | SD §5.2；FR-21、BR-04、BR-08、SA-D1 | 6 條案例，含「唯一僅存且被引用」判定順序 | S |
| **T06** | 持久化層與 schema 守門 | T01 | SD §3.4、§4.3；FR-23、FR-24、FR-25、BR-11、SA-D8~D10、INV-01~03 | 14 條案例，含六項檢查逐項失敗、遷移、seed | M |
| **T07** | 應用狀態層 useSchedule | T02~T06 | SD §3.3、§4.2、§5.1；PA-1；全部寫入型 FR | 20 條案例，含 mutate 回滾、E-05 帶 N、導覽不持久化 | L |
| **T08** | 色票與版面骨架 | T07 | SD §6.5、§2.3；FR-01、FR-02、FR-03 | 元件測試：`data-theme` 切換；E2E AC-06 部分 | M |
| **T09** | 側邊欄品牌區與外觀切換 | T08 | SD §2.3；FR-04、FR-02、FR-03 | 元件測試：按鈕文案、點擊事件、主題按鈕狀態 | S |
| **T10** | 側邊欄事項種類清單 | T08 | SD §2.3；FR-06、FR-19 | 元件測試：逐列色塊與名稱、末端排序、點擊事件 | S |
| **T11** | 迷你月曆 | T08, T03 | SD §2.3；FR-05、BR-12 | 元件測試：42 格、今日／選取／非本月標示、點擊 | M |
| **T12** | 頂列 | T08, T03 | SD §2.3；FR-07、FR-11、BR-12 | 元件測試：三種標題格式、位移量、頁籤狀態 | M |
| **T13** | TimeGrid 與 EventBlock 共用元件 | T08, T04 | SD §2.3；PA-2；FR-08、FR-09、FR-12 | 元件測試：24 列、時刻標籤補零、方塊定位與夾制 | M |
| **T14** | 當日檢視 | T13 | SD §2.3；FR-08 | 元件測試：日期星期全名、週末色、事件內容兩行 | M |
| **T15** | 當週檢視 | T13, T03 | SD §2.3；FR-09、BR-13 | 元件測試：7 欄、標頭今日圓底、緊湊樣式 | M |
| **T16** | 當月檢視 | T08, T03 | SD §2.3、§3.3；FR-10 | 元件測試：42 格、最多 3 色籤、「還有N項」、點擊 | M |
| **T17** | 對話框基礎與堆疊 | T08 | SD §2.4、§5.3；FR-27 | 元件測試：遮罩關閉、內部不關閉、z-index、計數器 | M |
| **T18** | 待辦表單對話框 | T17, T07 | SD §5.3；FR-13、FR-15、FR-17、BR-14、SA-D4 | 元件測試：預設值重設、帶入原值、四種錯誤訊息 | L |
| **T19** | 刪除待辦 | T18 | SD §5.3；FR-16、SA-D5 | 元件測試：確認文案逐字、取消返回、確認清兩層 | S |
| **T20** | 種類表單對話框 | T17, T07 | SD §2.4、§5.3；FR-18、FR-20、FR-22、BR-06、BR-07 | 元件測試：巢狀開啟與回寫、色盤選取雙層外框 | L |
| **T21** | 刪除種類 | T20 | SD §5.3；FR-21、BR-04、BR-08、SA-D1 | 元件測試：E-05 帶 N、E-06、判定順序、零寫入 | M |
| **T22** | AC 驗收轉綠 | T09~T21 | SD §7.2；AC-01~AC-06 | 解除 `test.fixme`，6 條 AC 全綠（跑 `dist/` 產物） | M |
| **T23** | NFR 落地補完 | T22 | SD §7.2、§9；NFR-01~NFR-09 | 覆蓋率門檻實跑、E-07 真實配額 E2E、雙瀏覽器 | M |

預估：S ≈ 30 分內、M ≈ 30~90 分、L ≈ 90 分以上（僅供排序參考，非承諾）。

---

## 4. 任務細節

> 每個任務的 TDD 步驟一律為：① 寫失敗測試 → ② 執行確認**紅燈**（且失敗理由正確）→ ③ 最小實作 → ④ 執行確認綠燈 → ⑤ `npm run lint && npm run typecheck` → ⑥ commit（`feat: Tnn <描述>`）。
> 以下不重複列出這六步，只列各任務的**檔案、介面、驗證案例**與需要錨定的關鍵片段。

### T01 型別與常數基礎

**Files**
- Create: `src/domain/types.ts`
- Create: `src/domain/constants.ts`
- Test: `tests/unit/domain/constants.spec.ts`

**Interfaces — Produces**

```ts
// types.ts
export type ThemeName = 'dark' | 'light'
export type ViewMode = 'day' | 'week' | 'month'
export type DateString = string   // 'YYYY-MM-DD'
export type TimeString = string   // 'HH:mm'
export type PaletteColor =
  | '#2a78d6' | '#16a085' | '#e07a5f' | '#f2b705' | '#e0518a'
  | '#7c5cff' | '#8d6e63' | '#26a69a' | '#ef5350' | '#5c6bc0'
export interface Category  { id: string; name: string; color: PaletteColor; createdAt: string }
export interface Todo      { id: string; subject: string; categoryId: string; date: DateString
                             startTime: TimeString; endTime: TimeString
                             createdAt: string; updatedAt: string }
export interface PersistedState { schemaVersion: 1; theme: ThemeName
                                  categories: Category[]; todos: Todo[] }
export type ErrorCode = 'E-01'|'E-02'|'E-03'|'E-04'|'E-05'|'E-06'|'E-07'
export type ActionResult = { ok: true } | { ok: false; code: ErrorCode; n?: number }
export interface TodoInput     { subject: string; categoryId: string; date: DateString
                                 startTime: TimeString; endTime: TimeString }
export interface CategoryInput { name: string; color: PaletteColor }

// constants.ts
export const PALETTE: readonly PaletteColor[]                    // 10 色，順序見 BR-06
export const SEED_CATEGORIES: readonly { name: string; color: PaletteColor }[]  // 7 筆，順序見 BR-11
export const ERROR_MESSAGES: {
  'E-01': string; 'E-02': string; 'E-03': string; 'E-04': string
  'E-05': (n: number) => string; 'E-06': string; 'E-07': string
}
export const WEEKDAY_FULL: readonly string[]   // ['星期日', ..., '星期六']
export const WEEKDAY_SHORT: readonly string[]  // ['日','一','二','三','四','五','六']
export const DASH_WEEK_TITLE = ' – '      // EN DASH，前後各一半形空格
export const DASH_EVENT_TIME = '–'        // EN DASH，前後無空格
export const HOUR_HEIGHT_PX = 48
export const GUTTER_WIDTH_PX = 62
export const MIN_EVENT_HEIGHT_PX = 28
export const SCROLL_TO_HOUR = 7
export const SUBJECT_MAX_LENGTH = 100
export const CATEGORY_NAME_MAX_LENGTH = 50
export const TIME_MIN_START: TimeString = '00:00'
export const TIME_MAX_START: TimeString = '23:58'
export const TIME_MIN_END: TimeString = '00:01'
export const TIME_MAX_END: TimeString = '23:59'
export const STORAGE_KEY = 'personal-schedule'
export const CURRENT_SCHEMA_VERSION = 1
export function confirmDeleteMessage(name: string): string
export function formatCounter(current: number, max: number): string
export function formatEventTime(start: TimeString, end: TimeString): string
export function formatMoreCount(n: number): string
```

**驗證方式（代表性案例）**

1. `PALETTE` 長度為 10 且第 1、3、10 色分別為 `#2a78d6`、`#e07a5f`、`#5c6bc0`。
2. `SEED_CATEGORIES` 長度 7，第 5 筆為 `{ name: '健康/運動', color: '#e0518a' }`。
3. `ERROR_MESSAGES['E-03']` **逐字**等於 `迄時必須晚於起時（活動不跨日）`。
4. `ERROR_MESSAGES['E-05'](3)` 逐字等於 `此種類尚有3筆待辦，無法刪除`（無空格）。
5. **碼位斷言**：`DASH_WEEK_TITLE.charCodeAt(1) === 0x2013` 且 `DASH_WEEK_TITLE === ' – '`（長度 3）；`DASH_EVENT_TIME.charCodeAt(0) === 0x2013` 且長度為 1。此案例存在的理由：hyphen `-`（U+002D）與 EN DASH 在等寬字型下幾乎無法目視分辨，只靠字串比對會讓錯誤的字元一路矇混到 E2E。
6. `confirmDeleteMessage('專案進度會議')` 逐字等於 `確定刪除「專案進度會議」？此操作無法復原。`
7. `formatCounter(6, 100) === '6/100'`；`formatMoreCount(2) === '還有2項'`；`formatEventTime('09:00','10:00') === '09:00–10:00'`。
8. **跨模組一致性**：`ERROR_MESSAGES` 的七個值與 `tests/e2e/testids.ts` 的 `ERR` 逐項相等（防止 E2E 契約與實作各自漂移）。

---

### T02 表單驗證純函式

**Files**
- Create: `src/domain/validation.ts`
- Test: `tests/unit/domain/validation.spec.ts`

**Interfaces**
- Consumes: `TodoInput`／`CategoryInput`／`ErrorCode`（T01）、`SUBJECT_MAX_LENGTH`／`CATEGORY_NAME_MAX_LENGTH`（T01）
- Produces:
  ```ts
  export function validateTodo(input: TodoInput): ErrorCode | null
  export function validateCategory(input: CategoryInput): ErrorCode | null
  ```

**驗證方式（代表性案例）**

1. 合法輸入 → `null`。
2. `subject: ''` → `'E-01'`。
3. `subject: '   '`（僅空白字元）→ `'E-01'`。
4. `date: ''` → `'E-02'`。
5. `startTime: '09:00', endTime: '09:00'`（相等）→ `'E-03'`。
6. `startTime: '10:00', endTime: '09:00'`（早於）→ `'E-03'`。
7. `startTime: '23:58', endTime: '23:59'` → `null`（合法邊界）。
8. `startTime: '00:00', endTime: '00:01'` → `null`（合法邊界）。
9. **順序**：`subject: ''` 且 `date: ''` 且 `endTime <= startTime` 三者同時不合法 → 回 `'E-01'`（第一個）。
10. `subject` 為 101 字 → `'E-01'`（長度亦由此把關，`maxlength` 為 UI 層防線，不可作為唯一防線）。
11. `validateCategory({ name: '', color: '#2a78d6' })` → `'E-04'`；`name: '  '` → `'E-04'`。
12. `validateCategory` 名稱 51 字 → `'E-04'`。

**關鍵片段（易誤解處錨定）**

```ts
// 時間比較直接用 'HH:mm' 字串字典序即可，不需轉數值——
// 兩者皆補零且長度固定，字典序等價於時間序。改用 parseInt 反而容易在 '09' 上踩到八進位歷史包袱。
if (input.endTime <= input.startTime) return 'E-03'
```

---

### T03 日期區間純函式

**Files**
- Create: `src/domain/dateRange.ts`
- Test: `tests/unit/domain/dateRange.spec.ts`

**Interfaces**
- Consumes: `DateString`／`ViewMode`（T01）、`WEEKDAY_FULL`／`DASH_WEEK_TITLE`（T01）
- Produces:
  ```ts
  export function todayString(now?: Date): DateString
  export function addDays(d: DateString, n: number): DateString
  export function addMonths(d: DateString, n: number): DateString
  export function shiftAnchor(d: DateString, mode: ViewMode, dir: -1 | 1): DateString
  export function weekRange(d: DateString): { start: DateString; end: DateString }
  export function monthGrid(d: DateString): DateString[]          // 恰 42 筆
  export function weekdayIndex(d: DateString): number             // 0=週日 … 6=週六
  export function isWeekend(d: DateString): boolean
  export function isSameMonth(a: DateString, b: DateString): boolean
  export function formatRangeTitle(d: DateString, mode: ViewMode): string
  export function formatDayHeading(d: DateString): { dayNumber: number; weekdayFull: string }
  ```

**驗證方式（代表性案例）**

1. `addDays('2026-08-05', 1) === '2026-08-06'`。
2. **跨年回退**：`addDays('2026-01-01', -1) === '2025-12-31'`。
3. **月加減陷阱**：`addMonths('2026-01-31', 1) === '2026-02-28'`。
4. `addMonths('2026-03-31', -1) === '2026-02-28'`。
5. **閏年**：`addMonths('2024-02-29', 12) === '2025-02-28'`。
6. **跨年**：`addMonths('2026-12-25', 1) === '2027-01-25'`。
7. `shiftAnchor('2026-08-05', 'day', 1) === '2026-08-06'`。
8. `shiftAnchor('2026-08-05', 'week', 1) === '2026-08-12'`（+7 天）。
9. `shiftAnchor('2026-08-05', 'month', -1) === '2026-07-05'`。
10. `weekRange('2026-08-05')` → `{ start: '2026-08-02', end: '2026-08-08' }`（週日起算，BR-13）。
11. `weekRange('2026-08-02')`（本身即週日）→ `{ start: '2026-08-02', end: '2026-08-08' }`。
12. `monthGrid('2026-08-05').length === 42`；`[0] === '2026-07-26'`（8/1 為週六，故首格回推至該週週日）；`[41] === '2026-09-05'`。
13. `monthGrid('2026-02-01')` 於 2 月僅 28 天時仍為 42 筆且首格為當月 1 日所屬週的週日。
14. `formatRangeTitle('2026-08-05','day') === '2026年8月5日'`（**月日不補零**）。
15. `formatRangeTitle('2026-08-05','week') === '8月2日 – 8月8日'`（EN DASH 前後各一空格）。
16. `formatRangeTitle('2026-08-05','month') === '2026年8月'`。
17. **跨月週標題**：`formatRangeTitle('2026-08-31','week') === '8月30日 – 9月5日'`。
18. `isWeekend('2026-08-08') === true`（週六）；`isWeekend('2026-08-05') === false`（週三）。
19. `todayString(new Date('2026-08-05T23:30:00'))` 回 `'2026-08-05'`（**以本地時區日曆日為準，不得用 `toISOString()`** —— 那是 UTC，在台灣時區的晚間會退成前一天）。

**關鍵片段（演算法核心錨定）**

```ts
// 月加減必須先把日設為 1，加完月再夾住日；直接 setMonth 會讓 1/31 溢位成 3/3。
export function addMonths(d: DateString, n: number): DateString {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  const base = new Date(y, m - 1 + n, 1)          // 日固定為 1，避免溢位
  const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()
  return toDateString(new Date(base.getFullYear(), base.getMonth(), Math.min(day, lastDay)))
}

// 一律以本地時區組字串，禁用 toISOString()
function toDateString(dt: Date): DateString {
  const p = (v: number) => String(v).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
}
```

---

### T04 時間幾何純函式

**Files**
- Create: `src/domain/timeGeometry.ts`
- Test: `tests/unit/domain/timeGeometry.spec.ts`

**Interfaces**
- Consumes: `TimeString`（T01）、`HOUR_HEIGHT_PX`／`MIN_EVENT_HEIGHT_PX`／`SCROLL_TO_HOUR`（T01）
- Produces:
  ```ts
  export function minutesOf(t: TimeString): number
  export function topPx(t: TimeString): number
  export function heightPx(start: TimeString, end: TimeString): number
  export function scrollTopForDefaultHour(): number
  ```

**驗證方式（代表性案例）**

1. `minutesOf('00:00') === 0`；`minutesOf('09:30') === 570`；`minutesOf('23:59') === 1439`。
2. `topPx('00:00') === 0`；`topPx('01:00') === 48`；`topPx('09:30') === 456`（570/60×48）。
3. `heightPx('09:00','10:00') === 48`。
4. **最小高夾制**：`heightPx('09:00','09:10') === 28`（原為 8px，夾至 28）。
5. `heightPx('09:00','09:35') === 28`（原為 28px，恰在邊界）。
6. `heightPx('09:00','09:36') === 28.8`（略高於邊界，不再夾制）。
7. `heightPx('23:58','23:59') === 28`（最短合法時距亦被夾制）。
8. `scrollTopForDefaultHour() === 336`（7 × 48）。

---

### T05 種類參照完整性

**Files**
- Create: `src/domain/categoryIntegrity.ts`
- Test: `tests/unit/domain/categoryIntegrity.spec.ts`

**Interfaces**
- Consumes: `Todo`／`ErrorCode`（T01）
- Produces:
  ```ts
  export function referenceCount(categoryId: string, todos: readonly Todo[]): number
  export function canDelete(categoryId: string, todos: readonly Todo[], totalCategories: number): ErrorCode | null
  ```

**驗證方式（代表性案例）**

1. `referenceCount('c-1', [])` → `0`。
2. `referenceCount('c-1', todos)` 其中 3 筆指向 `c-1`、2 筆指向 `c-2` → `3`。
3. `canDelete('c-1', todosWith3Refs, 7)` → `'E-05'`。
4. `canDelete('c-1', [], 7)` → `null`（未被引用且非唯一）。
5. `canDelete('c-1', [], 1)` → `'E-06'`（未被引用但為唯一僅存）。
6. **判定順序（SA-D1）**：`canDelete('c-1', todosWith2Refs, 1)` → `'E-05'`（**不是** `'E-06'`）。理由：「被引用」是更具體且對使用者更有行動指引的原因。此案例是 SA-D1 的唯一可觀測差異，遺漏它等於沒驗證這條裁定。

---

### T06 持久化層與 schema 守門

**Files**
- Create: `src/storage/scheduleStorage.ts`
- Test: `tests/unit/storage/scheduleStorage.spec.ts`

**Interfaces**
- Consumes: `PersistedState`／`Category`／`Todo`（T01）、`PALETTE`／`SEED_CATEGORIES`／`STORAGE_KEY`／`CURRENT_SCHEMA_VERSION`（T01）
- Produces:
  ```ts
  /** 執行期權威：唯一允許把未知資料收斂為 PersistedState 的位置 */
  export function parseState(raw: string | null): PersistedState | null
  export function seed(): PersistedState
  export function save(state: PersistedState, backend?: Storage): void   // 可能拋 QuotaExceededError
  export function load(backend?: Storage): PersistedState                // parseState 失敗即 seed
  ```
  `backend` 預設 `window.localStorage`；測試一律注入替身，因此本模組的單元測試**不需要 jsdom**。

**驗證方式（代表性案例）** —— 對應 SD §3.4 的六項檢查，逐項各一條失敗案例

1. `parseState(null)` → `null`。
2. `parseState('{ 不是 JSON')` → `null`（檢查 1）。
3. `parseState('[]')` → `null`（頂層非物件，檢查 2）。
4. `schemaVersion: 2`（大於現行）→ `null`（檢查 2）。
5. `schemaVersion: 0` → `null`（無 `migrations[0]` 登錄，檢查 2）。
6. `theme: 'blue'` → `null`（檢查 3）。
7. `categories` 非陣列 → `null`（檢查 3）。
8. Category 的 `color` 不在 `PALETTE` 內 → `null`（檢查 4）。
9. Category 的 `name` 為空字串 → `null`（檢查 4）。
10. Todo 的 `date` 為 `'2026-8-5'`（未補零）→ `null`（檢查 5）。
11. Todo 的 `endTime <= startTime` → `null`（檢查 5，INV-03）。
12. **INV-01 守門**：Todo 的 `categoryId` 指向不存在的種類 → `null`（檢查 5）。此案例是外部竄改資料時的唯一防線，攔不住就會在事件方塊取色時得到 `undefined`。
13. **INV-02 守門**：`categories: []` → `null`（檢查 6）。
14. 完全合法的資料 → 回傳等值物件（且**不是**同一個參考，確認有做收斂而非直接 `as`）。
15. `seed()` 回傳 7 個種類（名稱與色碼逐項等於 `SEED_CATEGORIES`）、`todos: []`、`theme: 'dark'`、`schemaVersion: 1`；每個 `id` 互異且非空。
16. `load(fakeStorage)` 當 backend 為空 → 回 seed 結果，且**不拋例外**。
17. `load(fakeStorage)` 當 backend 內容損毀 → 回 seed 結果，且 `console.error` 被呼叫**至少一次**（以 `vi.spyOn(console,'error')` 斷言）。
18. `save()` 當 backend 的 `setItem` 拋 `QuotaExceededError` → 例外**向上拋出**（由 L2 的 `mutate()` 收斂為 E-07，本層不吞）。

---

### T07 應用狀態層 useSchedule

**Files**
- Create: `src/composables/useSchedule.ts`
- Test: `tests/unit/composables/useSchedule.spec.ts`

**Interfaces**
- Consumes: 全部 T02~T06 的公開函式
- Produces:
  ```ts
  export function useSchedule(): {
    readonly state: { todos: Todo[]; categories: Category[]
                      theme: ThemeName; anchorDate: DateString; viewMode: ViewMode }
    // 衍生
    readonly todosByDate: ComputedRef<Map<DateString, Todo[]>>
    readonly categoryById: ComputedRef<Map<string, Category>>
    readonly visibleRange: ComputedRef<{ start: DateString; end: DateString }>
    readonly rangeTitle: ComputedRef<string>
    // 初始化
    loadState(): void
    // 寫入型（走 mutate，會 persist）
    createTodo(input: TodoInput): ActionResult
    updateTodo(id: string, input: TodoInput): ActionResult
    deleteTodo(id: string): ActionResult
    createCategory(input: CategoryInput): ActionResult
    updateCategory(id: string, input: CategoryInput): ActionResult
    deleteCategory(id: string): ActionResult
    setTheme(theme: ThemeName): ActionResult
    // 導覽型（PA-1，不 persist）
    setViewMode(mode: ViewMode): void
    setAnchorDate(date: DateString): void
    shiftAnchorBy(dir: -1 | 1): void
    goToday(): void
    // 測試用
    __resetForTest(backend?: Storage): void
  }
  ```

**驗證方式（代表性案例）**

1. `loadState()` 於空 backend → `state.categories.length === 7`、`todos` 為空、`theme === 'dark'`。
2. `loadState()` → `state.anchorDate === todayString()` 且 `state.viewMode === 'day'`（FR-26）。
3. `createTodo(validInput)` → `{ ok: true }`，`state.todos.length` +1，且 backend 內容含該筆。
4. `createTodo` 成功後 `state.anchorDate === input.date`（BR-14）。
5. `createTodo({ subject: '' , ...})` → `{ ok: false, code: 'E-01' }` 且 `state.todos.length` **不變**、backend 內容**不變**。
6. `updateTodo(id, inputWithNewDate)` 成功後 `state.anchorDate === 新日期`（SA-D4）。
7. `updateTodo('不存在的id', input)` → 回傳 `{ ok: true }`（PA-4：不視為使用者錯誤，讓 UI 走關閉分支），`console.error` 被呼叫一次，`state.todos` 不變，且**不拋例外**、**不寫入 backend**。
8. `deleteTodo(id)` → todos 少一筆，backend 同步。
9. `createCategory` 成功後新種類位於 `state.categories` **末端**（`createdAt` 排序，FR-18）。
10. `updateCategory(id, { name, color })` 成功後該種類欄位更新，且 `categoryById` computed 反映新值。
11. `deleteCategory(被 3 筆引用的 id)` → `{ ok: false, code: 'E-05', n: 3 }`，`state` 與 backend **完全不變**。
12. `deleteCategory(唯一僅存且未被引用的 id)` → `{ ok: false, code: 'E-06' }`。
13. `deleteCategory(未被引用且非唯一的 id)` → `{ ok: true }`。
14. **mutate 回滾（SD §4.2）**：令 backend 的 `setItem` 拋例外，呼叫 `createTodo(valid)` → 回 `{ ok: false, code: 'E-07' }`，且 `state.todos` 逐欄位等於操作前的快照。此案例釘住「回滾真的有效」——若實作改為原地修改物件，淺拷貝回滾會失效而此測試會紅。
15. 令 backend 的 `setItem` 拋例外，呼叫 `createTodo({ subject: '機密會議主旨', ... })` → `console.error` 被呼叫，且以 `expect(spy.mock.calls.flat().join(' ')).not.toContain('機密會議主旨')` 斷言 log 參數**不含**待辦主旨文字（SD §6.3 log 邊界）。
16. `setTheme('light')` → `state.theme === 'light'` 且 backend 的 `theme` 為 `'light'`。
17. **PA-1 導覽不持久化**：`setAnchorDate('2026-09-01')` 後，backend 內容與呼叫前**逐位元組相同**。
18. `shiftAnchorBy(1)` 於 `viewMode: 'week'` → `anchorDate` +7 天。
19. `goToday()` → `anchorDate === todayString()`。
20. **`todosByDate` 索引**：3 筆同日 + 2 筆他日 → `Map.get(該日)!.length === 3`；且對 1,000 筆資料呼叫 42 次 `Map.get` 不需走 filter（以 `vi.spyOn(Array.prototype,'filter')` 斷言 computed 求值後的 filter 呼叫次數為 O(1) 級，非 42 次）。

**關鍵片段（失敗語意錨定）**

```ts
// 所有寫入型 action 一律經由這個 wrapper，避免「忘記呼叫 persist」。
function mutate(fn: () => void): ActionResult {
  const snapshot = { todos: [...state.todos], categories: [...state.categories], theme: state.theme }
  fn()
  try {
    save(toPersisted(state))
    return { ok: true }
  } catch (e) {
    // log 邊界：只記例外名稱，不記 state 或使用者輸入
    console.error('[schedule] persist failed:', e instanceof Error ? e.name : 'unknown')
    state.todos = snapshot.todos
    state.categories = snapshot.categories
    state.theme = snapshot.theme
    return { ok: false, code: 'E-07' }
  }
}
```

---

### T08 色票與版面骨架

**Files**
- Create: `src/styles/tokens.css`
- Create: `src/styles/base.css`
- Modify: `src/App.vue`（取代階段 3.5 的「尚未實作」空殼）
- Modify: `src/main.ts`（引入樣式）
- Test: `tests/component/App.spec.ts`

**Interfaces**
- Consumes: `useSchedule()`（T07）
- Produces: `App.vue` 於掛載時呼叫 `loadState()`，並以 `watchEffect` 將 `state.theme` 同步到 `document.documentElement.dataset.theme`

**驗證方式（代表性案例）**

1. 掛載後 `document.documentElement.dataset.theme === 'dark'`（預設）。
2. 呼叫 `setTheme('light')` 後 `dataset.theme === 'light'`，且**未觸發元件重新掛載**（以 `onMounted` spy 呼叫次數為 1 斷言，對應 SD §6.5「純 CSS 重繪」）。
3. 版面有 `data-testid="sidebar"` 與 `data-testid="main-area"` 兩個區塊。
4. `tokens.css` 於 `:root[data-theme="dark"]` 定義 `--bg: #1a1c1e`、`--card: #202124`、`--text: #e8eaed`、`--muted: #9aa0a6`、`--accent: #4a90e2`、`--weekend: #f28b82`、`--line: rgba(255,255,255,.09)`、`--grid: rgba(255,255,255,.06)`；`light` 對應 `#ffffff`／`#ffffff`／`#202124`／`#5f6368`／`#2a78d6`／`#d93025`／`rgba(0,0,0,.12)`／`rgba(0,0,0,.07)`。以逐條字串比對 CSS 檔內容斷言（**不用 jsdom 量測 computed style**，那屬 E2E 的 G3 範疇）。
5. `base.css` 的字型宣告含 `Noto Sans TC` 與備援 `system-ui, sans-serif`，且 `@font-face` 設定 `font-display: swap`（NFR-01）。

---

### T09 側邊欄品牌區與外觀切換

**Files**
- Create: `src/components/sidebar/BrandBar.vue`
- Create: `src/components/sidebar/ThemeSwitch.vue`
- Modify: `src/App.vue`
- Test: `tests/component/sidebar/BrandBar.spec.ts`、`tests/component/sidebar/ThemeSwitch.spec.ts`

**Interfaces**
- Consumes: `useSchedule().setTheme`／`state.theme`（T07）
- Produces:
  - `BrandBar` emits `openTodoForm`
  - `ThemeSwitch` 無 emits（直接呼叫 `setTheme`）

**驗證方式**

1. `BrandBar` 品牌方塊內文字為 `曆`，品牌名稱為 `行事曆待辦`。
2. `BrandBar` 主行動按鈕文字含 `新增待辦事項`，`data-testid` 為 `add-todo-btn`。
3. 點擊主行動按鈕 emit `openTodoForm` 一次。
4. `ThemeSwitch` 有 `theme-light-btn` 與 `theme-dark-btn` 兩顆按鈕，區塊標題為 `外觀`。
5. `state.theme === 'dark'` 時，深色按鈕有 `aria-pressed="true"`、淺色為 `"false"`；點淺色後互換。

---

### T10 側邊欄事項種類清單

**Files**
- Create: `src/components/sidebar/CategoryList.vue`
- Modify: `src/App.vue`
- Test: `tests/component/sidebar/CategoryList.spec.ts`

**Interfaces**
- Consumes: `useSchedule().state.categories`（T07）
- Produces: emits `openCategoryForm(categoryId?: string)` —— 無參數代表新增、帶 id 代表編輯

**驗證方式**

1. 區塊標題為 `事項種類`，右側按鈕 `data-testid="category-add-btn"` 文字含 `新增`。
2. 給 7 個種類 → 渲染 7 個 `category-item`，順序等於傳入順序（`createdAt` 已由 T07 排好）。
3. 每列含 `category-swatch-dot`，其 `data-color` 等於該種類色碼，`background-color` 樣式取自該色碼。
4. 每列 `data-category-id` 等於該種類 id。
5. 點擊「＋ 新增」emit `openCategoryForm` 且參數為 `undefined`。
6. 點擊第 3 列 emit `openCategoryForm('c-3')`。

---

### T11 迷你月曆

**Files**
- Create: `src/components/sidebar/MiniCalendar.vue`
- Modify: `src/App.vue`
- Test: `tests/component/sidebar/MiniCalendar.spec.ts`

**Interfaces**
- Consumes: `monthGrid`／`isSameMonth`／`formatRangeTitle`／`todayString`（T03）、`useSchedule().state.anchorDate`／`todosByDate`（T07）
- Produces: emits `pickDate(date: DateString)`、`shift(dir: -1 | 1)`

**驗證方式**

1. `anchorDate = '2026-08-05'` → 標題為 `2026年8月`，渲染 42 個 `mini-cal-day`。
2. 星期標頭為 `日 一 二 三 四 五 六`（7 個字，字級 11px 以 class 斷言）。
3. 今日格（固定時鐘 `2026-08-05`）有 `data-today="true"`，其餘為 `"false"` 或不存在。
4. 選取格（`data-date === anchorDate`）有 `data-selected="true"`。
5. 非本月格有 `data-outside="true"`。
6. 該日有待辦時 `data-has-todo="true"`（供 AC-01 斷言）。
7. 點擊 `data-date="2026-08-20"` 的格子 emit `pickDate('2026-08-20')`。
8. 點擊 `mini-cal-next` emit `shift(1)`。

---

### T12 頂列

**Files**
- Create: `src/components/topbar/TopBar.vue`
- Modify: `src/App.vue`
- Test: `tests/component/topbar/TopBar.spec.ts`

**Interfaces**
- Consumes: `useSchedule().rangeTitle`／`state.viewMode`（T07）
- Produces: emits `goToday`、`shift(dir: -1 | 1)`、`changeView(mode: ViewMode)`

**驗證方式**

1. `viewMode='day'`、`anchorDate='2026-08-05'` → `range-title` 文字為 `2026年8月5日`。
2. `viewMode='week'` → `8月2日 – 8月8日`（含 EN DASH 與前後空格）。
3. `viewMode='month'` → `2026年8月`。
4. 三個頁籤 `tab-day`／`tab-week`／`tab-month` 存在，文字分別為 `當日`／`當週`／`當月`。
5. 目前選用頁籤有 `aria-selected="true"`。
6. 點 `today-btn` emit `goToday`；點 `next-btn` emit `shift(1)`；點 `prev-btn` emit `shift(-1)`。
7. 點 `tab-week` emit `changeView('week')`。

---

### T13 TimeGrid 與 EventBlock 共用元件

**Files**
- Create: `src/components/views/TimeGrid.vue`
- Create: `src/components/views/EventBlock.vue`
- Test: `tests/component/views/TimeGrid.spec.ts`、`tests/component/views/EventBlock.spec.ts`

**Interfaces**
- Consumes: `topPx`／`heightPx`／`scrollTopForDefaultHour`（T04）、`formatEventTime`（T01）
- Produces:
  ```ts
  // TimeGrid.vue
  defineExpose<{ scrollToHour(hour: number): void }>()   // PA-2
  // EventBlock.vue
  defineProps<{ todo: Todo; color: PaletteColor; compact: boolean }>()
  defineEmits<{ click: [todoId: string] }>()
  ```

**驗證方式**

1. `TimeGrid` 渲染 24 個 `[data-hour]` 列，`data-hour` 分別為 0~23。
2. 時刻標籤文字為 `00:00`、`07:00`、`23:00`（**小時補零**）；共 24 個。
3. 時刻列容器 `time-gutter` 的 class 對應 62px 寬（以 CSS 檔字串斷言，實際像素由 E2E 的 G3 驗）。
4. 呼叫 `scrollToHour(7)` 後容器 `scrollTop === 336`。
5. `EventBlock` 主旨顯示於第一行（`event-subject`）、時間於第二行（`event-time`）。
6. `event-time` 文字為 `09:00–10:00`（EN DASH 無空格）。
7. `compact: true` 時根元素帶 `data-compact="true"`。
8. 根元素 inline style 的 `top` 為 `432px`（09:00 → 540/60×48）、`height` 為 `48px`。
9. `todo` 為 09:00~09:10 時 `height` 為 `28px`（最小高夾制）。
10. 點擊 emit `click` 且參數為 `todo.id`。

---

### T14 當日檢視

**Files**
- Create: `src/components/views/DayView.vue`
- Modify: `src/App.vue`
- Test: `tests/component/views/DayView.spec.ts`

**Interfaces**
- Consumes: `TimeGrid`／`EventBlock`（T13）、`formatDayHeading`／`isWeekend`（T03）、`todosByDate`／`categoryById`（T07）
- Produces: emits `openTodo(todoId: string)`

**驗證方式**

1. `anchorDate='2026-08-05'` → 頂端顯示日期數字 `5` 與 `星期三`。
2. `anchorDate='2026-08-08'`（週六）→ 日期數字元素帶 `data-weekend="true"`。
3. 該日有 3 筆待辦 → 渲染 3 個 `event-block`；該日無待辦 → 0 個，但 24 列時間格仍完整存在。
4. 事件方塊的 `border-left-color` inline style 等於其種類色碼。
5. `compact` prop 傳入 `false`。
6. 事件方塊 emit `click` 時，DayView 轉發 `openTodo(todoId)`。

---

### T15 當週檢視

**Files**
- Create: `src/components/views/WeekView.vue`
- Modify: `src/App.vue`
- Test: `tests/component/views/WeekView.spec.ts`

**Interfaces**
- Consumes: `TimeGrid`／`EventBlock`（T13）、`weekRange`／`isWeekend`（T03）、`todosByDate`／`categoryById`（T07）
- Produces: emits `openTodo(todoId: string)`

**驗證方式**

1. `anchorDate='2026-08-05'` → 標頭 7 欄，日期數字依序為 `2,3,4,5,6,7,8`（週日 8/2 起算）。
2. 星期簡稱依序為 `日 一 二 三 四 五 六`。
3. 今日欄（固定時鐘 8/5）的日期數字帶 `data-today="true"`。
4. 非今日的週末欄（8/2、8/8）帶 `data-weekend="true"`；8/5 不帶。
5. 待辦分別落在對應日期欄：8/3 一筆、8/5 兩筆 → 該兩欄各自渲染 1 與 2 個 `event-block`。
6. 事件方塊 `compact` prop 為 `true`。
7. 標頭左側預留區塊 class 對應 62px（與時刻列對齊）。

---

### T16 當月檢視

**Files**
- Create: `src/components/views/MonthView.vue`
- Modify: `src/App.vue`
- Test: `tests/component/views/MonthView.spec.ts`

**Interfaces**
- Consumes: `monthGrid`／`isSameMonth`／`isWeekend`／`todayString`（T03）、`todosByDate`／`categoryById`（T07）、`formatMoreCount`（T01）
- Produces: emits `pickDate(date: DateString)`、`openTodo(todoId: string)`

**驗證方式**

1. 渲染 42 個 `month-cell`，每個帶 `data-date`。
2. 星期標頭 7 個字 `日 一 二 三 四 五 六`；週日與週六標頭帶 `data-weekend="true"`。
3. 非本月格帶 `data-outside="true"`。
4. 今日格帶 `data-today="true"`。
5. 某日 **恰 3 筆**待辦 → 渲染 3 個 `month-chip`，**不出現** `month-more`。
6. 某日 **4 筆**待辦 → 渲染 3 個 `month-chip` 且 `month-more` 文字為 `還有1項`。
7. 某日 **7 筆** → `month-more` 文字為 `還有4項`。
8. 色籤圓點 `background-color` 等於該待辦所屬種類色碼。
9. 點擊格子（非色籤處）emit `pickDate(該格日期)`。

---

### T17 對話框基礎與堆疊

**Files**
- Create: `src/components/dialogs/BaseDialog.vue`
- Create: `src/components/dialogs/ConfirmDialog.vue`
- Create: `src/components/common/CharCounter.vue`
- Modify: `src/App.vue`（加入 `dialogStack` 與渲染分派）
- Test: `tests/component/dialogs/BaseDialog.spec.ts`、`tests/component/dialogs/ConfirmDialog.spec.ts`、`tests/component/common/CharCounter.spec.ts`

**Interfaces**
- Consumes: `confirmDeleteMessage`／`formatCounter`（T01）
- Produces:
  ```ts
  // App.vue 內部
  type DialogFrame =
    | { kind: 'todoForm';     mode: 'create' | 'edit'; todoId?: string }
    | { kind: 'categoryForm'; mode: 'create' | 'edit'; categoryId?: string; openedFromTodoForm: boolean }
    | { kind: 'confirm';      message: string; onConfirm: () => void }
  const dialogStack = ref<DialogFrame[]>([])
  // BaseDialog.vue
  defineProps<{ width: number; zIndex: number }>()
  defineEmits<{ close: [] }>()
  // ConfirmDialog.vue
  defineProps<{ message: string }>()
  defineEmits<{ confirm: []; cancel: [] }>()
  // CharCounter.vue
  defineProps<{ current: number; max: number }>()
  ```

**驗證方式**

1. `BaseDialog` 點擊 `dialog-overlay` emit `close` 一次。
2. 點擊對話框內部元素**不** emit `close`（事件不冒泡至遮罩）。
3. `width: 440` → 根元素 inline style `width: 440px`。
4. `zIndex: 1010` → inline style `z-index: 1010`。
5. `App.vue` 的 `dialogStack` 為空時不渲染任何對話框。
6. push 一個 `todoForm` frame → 渲染 `todo-dialog`，`z-index` 為 `1000`。
7. 再 push 一個 `categoryForm` frame → 兩者同時渲染，`category-dialog` 的 `z-index` 為 `1010`（**高於**待辦框，`ui-requirements.md` §12）。
8. `ConfirmDialog` 顯示傳入的 `message`；點 `confirm-ok` emit `confirm`；點 `confirm-cancel` emit `cancel`。
9. `CharCounter` `{ current: 6, max: 100 }` → 文字 `6/100`。
10. `CharCounter` `{ current: 2, max: 50 }` → 文字 `2/50`。

---

### T18 待辦表單對話框

**Files**
- Create: `src/components/dialogs/TodoFormDialog.vue`
- Modify: `src/App.vue`
- Test: `tests/component/dialogs/TodoFormDialog.spec.ts`

**Interfaces**
- Consumes: `BaseDialog`／`CharCounter`（T17）、`validateTodo`（T02）、`ERROR_MESSAGES`／`SUBJECT_MAX_LENGTH`／時間邊界常數（T01）
  > 本元件**不直接呼叫 store**：它只負責產生 E-01~E-03 並 emit `submit`；
  > E-07 由 `App.vue` 接住 action 回傳後經 `errorCode` prop 傳回（PA-5）。
- Produces:
  ```ts
  defineProps<{ mode: 'create' | 'edit'; todo?: Todo
                categories: Category[]; defaultDate: DateString
                errorCode?: ErrorCode | null }>()          // PA-5
  defineEmits<{ submit: [input: TodoInput]; requestDelete: []
                requestNewCategory: []; close: [] }>()
  ```

**驗證方式**

1. `mode: 'create'` → 標題 `新增待辦事項`；**無** `todo-delete` 按鈕。
2. `mode: 'create'` 開啟時預設值：主旨空、種類為 `categories[0].id`、日期 `= defaultDate`、起時 `09:00`、迄時 `10:00`（FR-13）。
3. `mode: 'edit'` → 標題 `編輯待辦事項`；`todo-delete` 存在；五欄帶入 `todo` 現值。
4. 主旨欄 `placeholder` 為 `要做什麼？`；`maxlength` 為 `100`。
5. 日期欄下方說明文字為 `活動不跨日、不指定週期`。
6. 起時欄 `min="00:00" max="23:58"`、迄時欄 `min="00:01" max="23:59"`（SA-D2）。
7. 主旨輸入 6 字後 `char-counter` 顯示 `6/100`。
8. 主旨留空點 `todo-save` → `dialog-error` 文字為 `請輸入主旨`，**不** emit `submit`。
9. 日期清空點儲存 → `dialog-error` 為 `請選擇日期`，不 emit。
10. 迄時 = 起時點儲存 → `dialog-error` 為 `迄時必須晚於起時（活動不跨日）`，不 emit。
11. 合法輸入點儲存 → emit `submit` 一次，參數逐欄位等於表單值。
12. 點 `todo-cancel` emit `close`；點 `todo-new-category-btn` emit `requestNewCategory`；`mode:'edit'` 點 `todo-delete` emit `requestDelete`。
13. `dialog-error` 元素在無錯誤時**不存在**（而非存在但空字串）。

---

### T19 刪除待辦

**Files**
- Modify: `src/App.vue`（`requestDelete` → push confirm frame）
- Test: `tests/component/App.deleteTodo.spec.ts`

**Interfaces**
- Consumes: `ConfirmDialog`（T17）、`confirmDeleteMessage`（T01）、`useSchedule().deleteTodo`（T07）
- Produces: 無新公開介面

**驗證方式**

1. 於 `todoForm(edit)` 觸發 `requestDelete` → `dialogStack` 長度變 2，頂層為 `confirm`。
2. 確認框文字逐字為 `確定刪除「專案進度會議」？此操作無法復原。`
3. 點 `confirm-cancel` → `dialogStack` 長度回到 1，頂層為 `todoForm`，且 `deleteTodo` **未被呼叫**。
4. 點 `confirm-ok` → `deleteTodo(todoId)` 被呼叫一次，`dialogStack` 長度變 **0**（兩層一併關閉，SD §2.4）。
5. `deleteTodo` 回 `{ ok:false, code:'E-07' }` 時 → 兩層**不關閉**，`dialog-error` 顯示 `儲存失敗：瀏覽器儲存空間不足`。

---

### T20 種類表單對話框

**Files**
- Create: `src/components/dialogs/CategoryFormDialog.vue`
- Modify: `src/App.vue`
- Test: `tests/component/dialogs/CategoryFormDialog.spec.ts`、`tests/component/App.nestedDialog.spec.ts`

**Interfaces**
- Consumes: `BaseDialog`／`CharCounter`（T17）、`validateCategory`（T02）、`PALETTE`／`ERROR_MESSAGES`／`CATEGORY_NAME_MAX_LENGTH`（T01）
  > 同 T18：本元件只產生 E-04 並 emit `submit`；E-05／E-06／E-07 由 `App.vue` 經 `errorCode` prop 傳入（PA-5）。
- Produces:
  ```ts
  defineProps<{ mode: 'create' | 'edit'; category?: Category
                errorCode?: ErrorCode | null }>()          // PA-5
  defineEmits<{ submit: [input: CategoryInput]; requestDelete: []; close: [] }>()
  ```

**驗證方式**

1. `mode:'create'` → 標題 `新增事項種類`，無 `category-delete`；名稱空、選色為 `PALETTE[0]`。
2. `mode:'edit'` → 標題 `編輯事項種類`，`category-delete` 存在，名稱與選色帶入現值。
3. 名稱欄 `placeholder` 為 `例如：旅遊`，`maxlength` 為 `50`；輸入 2 字後計數器顯示 `2/50`。
4. 渲染 10 個 `category-color-swatch`，`data-color` 依序等於 `PALETTE`。
5. 目前選取的色票帶 `data-selected="true"`，其餘為 `"false"`。
6. 名稱留空點 `category-save` → `dialog-error` 為 `請輸入名稱`，不 emit `submit`。
7. 合法輸入點儲存 → emit `submit({ name, color })`。
8. **編輯框不提供巢狀新增入口**：`mode:'edit'` 時不存在 `todo-new-category-btn`（SD FR-20）。
9. **巢狀與回寫（App 層）**：於 `todoForm` 點 `todo-new-category-btn` → `dialogStack` 長度 2，頂層 `categoryForm` 且 `openedFromTodoForm === true`。
10. 該巢狀 `categoryForm` 儲存成功 → `dialogStack` 長度回到 1（退回 `todoForm`，**非**清空），且 `todo-category` 選中值為**新建立**的種類 id（FR-18）。
11. 由側邊欄開啟的 `categoryForm`（`openedFromTodoForm === false`）儲存成功 → `dialogStack` 長度變 0。

---

### T21 刪除種類

**Files**
- Modify: `src/App.vue`
- Modify: `src/components/dialogs/CategoryFormDialog.vue`（顯示 E-05／E-06）
- Test: `tests/component/App.deleteCategory.spec.ts`

**Interfaces**
- Consumes: `useSchedule().deleteCategory`（T07）、`ERROR_MESSAGES`（T01）
- Produces: 無新公開介面

**驗證方式**

1. 對被 3 筆待辦引用的種類觸發 `requestDelete` → **不** push confirm frame，`dialog-error` 直接顯示 `此種類尚有3筆待辦，無法刪除`。此處釘住「E-05 在確認框之前」——SD §5.1 明訂 action 被呼叫時即視為已確認，故可行性判定必須先於確認框。
2. 對被 3 筆待辦引用的種類觸發 `requestDelete` → `deleteCategory` 回傳 `{ ok:false, code:'E-05', n:3 }`，`dialogStack` 長度維持 1（頂層仍為 `categoryForm`），`state.categories` 與 `state.todos` 逐項不變。
3. 對唯一僅存且未被引用的種類 → `dialog-error` 為 `至少須保留一個事項種類`，不 push confirm。
4. **判定順序**：唯一僅存**且**被 2 筆引用 → 顯示 `此種類尚有2筆待辦，無法刪除`（**不是** E-06，SA-D1）。
5. 未被引用且非唯一 → push confirm frame，文字為 `確定刪除「旅遊」？此操作無法復原。`；點 `confirm-ok` 後 `deleteCategory` 被呼叫且 `dialogStack` 長度變 0。

---

### T22 AC 驗收轉綠

**Files**
- Modify: `tests/e2e/personal-schedule.spec.ts`（移除 `SKELETON` 判斷與 `test.fixme` 呼叫）
- Modify: 依 E2E 失敗結果回頭修正對應元件（不新增 AC）
- Test: 即 `tests/e2e/personal-schedule.spec.ts` 本身

**Interfaces**
- Consumes: 全部 T09~T21 產出的元件與 `tests/e2e/testids.ts` 的 `TID` 契約
- Produces: 無

**驗證方式**

1. `pwsh scripts/package.ps1` → PASS，產出 `dist/`。
2. `npx playwright test` → **6 passed / 0 failed**（跑 `vite build` 產物，非 dev server）。
3. 逐條確認 AC-01~AC-06 皆為 passed，並記錄 `dist/` 的 build 檔名雜湊供階段 6 稽核（SD §7.4）。
4. `tests/e2e/user-login.spec.ts` 的 5 個 skipped 維持不變（框架既存範例，decisions D002），不得誤計入本專案 AC 結果。

---

### T23 NFR 落地補完

**Files**
- Create: `tests/e2e/nfr.spec.ts`（E-07 真實配額路徑）
- Create: `src/dev/estimateStorageSize.ts`（dev-only 容量估算，`import.meta.env.DEV` 守衛）
- Modify: `playwright.config.ts`（啟用 `chrome`／`msedge` 兩個 channel project）
- Test: 上述二者 ＋ 覆蓋率門檻實跑

**Interfaces**
- Consumes: `save`（T06）、`STORAGE_KEY`（T01）
- Produces: `export function estimateStorageBytes(state: PersistedState): number`

**驗證方式**

1. **NFR-07**：`npm run test:unit:coverage` → PASS，且 `src/domain/**` 與 `src/storage/**` 四項指標皆 100%、整體 ≥ 70%（門檻已寫入 `vite.config.ts`，未達即失敗）。
2. **G2 落差**：`tests/e2e/nfr.spec.ts` 以 `addInitScript` 先寫入接近 5MB 的填充資料，再執行一次新增待辦 → 斷言 `dialog-error` 顯示 `儲存失敗：瀏覽器儲存空間不足`，且 `state` 未變。此為 E-07 在**真實瀏覽器**的唯一驗證（jsdom 不拋 `QuotaExceededError`）。
3. **NFR-04**：`estimateStorageBytes` 以 5,000 筆待辦 ＋ 50 個種類的合成資料計算 → 結果 < 5,242,880。
4. **NFR-08**：`npx playwright test --project=chrome --project=msedge` → 6 條 AC 於兩個 channel 皆 passed。
5. **NFR-05／NFR-09 靜態檢查**：全專案 `grep -r "v-html" src/` 結果為 0 筆；`npm run lint` PASS（`no-empty` 與 `vue/no-v-html` 皆為 error）。
6. **NFR-01／NFR-02／NFR-03**：依 SA §6 各自的量測方法宣告執行，逐指標記錄 PASS／FAIL／NOT_MEASURED（階段 6 判定，本任務只負責備妥量測腳本與資料）。

---

## 5. 執行順序與平行分支

### 5.1 相依拓樸

```
T01 型別與常數
 ├─→ T02 validation ─┐
 ├─→ T03 dateRange ──┤
 ├─→ T04 timeGeometry┼─→ T07 useSchedule ─→ T08 色票與版面骨架
 ├─→ T05 integrity ──┤                          │
 └─→ T06 storage ────┘                          │
                                                 ├─→ T09 品牌區＋外觀切換
                                                 ├─→ T10 種類清單
                                                 ├─→ T11 迷你月曆（＋T03）
                                                 ├─→ T12 頂列（＋T03）
                                                 ├─→ T13 TimeGrid/EventBlock（＋T04）
                                                 │      ├─→ T14 當日檢視
                                                 │      └─→ T15 當週檢視（＋T03）
                                                 ├─→ T16 當月檢視（＋T03）
                                                 └─→ T17 對話框基礎
                                                        ├─→ T18 待辦表單 ─→ T19 刪除待辦
                                                        └─→ T20 種類表單 ─→ T21 刪除種類
                                                                                │
                            T09~T21 全數完成 ─────────────→ T22 AC 轉綠 ─→ T23 NFR 補完
```

**無循環**；起點唯一為 T01。

### 5.2 可平行分支

| 波次 | 可同時進行的任務 | 說明 |
|---|---|---|
| 波次 0 | **T01** | 唯一起點，所有任務的前置 |
| 波次 1 | **T02、T03、T04、T05、T06** | 五者互不相依，只依賴 T01。全部零 Vue 相依，可完全以單元測試驅動 |
| 波次 2 | **T07** | 收斂點，需波次 1 全數完成 |
| 波次 3 | **T08** | 收斂點，UI 的共同前置 |
| 波次 4 | **T09、T10、T11、T12、T13、T16、T17** | 七者互不相依。若採 subagent 平行執行，各自只改自己的元件檔，僅 `App.vue` 為共同修改點——建議 `App.vue` 的接線由單一序列步驟收尾，避免衝突 |
| 波次 5 | **T14、T15**（依 T13）、**T18**（依 T17）、**T20**（依 T17） | 四者可平行 |
| 波次 6 | **T19**（依 T18）、**T21**（依 T20） | 兩者可平行 |
| 波次 7 | **T22** | 需 T09~T21 全數完成 |
| 波次 8 | **T23** | 需 T22 綠燈 |

### 5.3 里程碑

| 里程碑 | 完成條件 | 對應價值 |
|---|---|---|
| **M1 領域核心可測** | T01~T06 完成，`npm run test:unit` 全綠且 `domain/`＋`storage/` 覆蓋率 100% | 全部業務規則（BR-01~BR-14）已被可執行的測試釘住，與 UI 無關 |
| **M2 狀態層可用** | T07 完成，含 mutate 回滾與 E-05 帶 N 的案例 | 8 個寫入型 action 與失敗語意完備，UI 之後只是呈現 |
| **M3 可看見的應用** | T08~T16 完成 | 三種檢視、迷你月曆、頂列、主題切換皆可操作（唯讀） |
| **M4 CRUD 完整** | T17~T21 完成 | 兩個主體的完整 CRUD 到位 |
| **M5 驗收通過** | T22 完成，6 條 AC 於 `dist/` 產物全綠 | 可交付 |
| **M6 NFR 就緒** | T23 完成 | 階段 6 可據以逐指標判定 |

---

## 6. 測試策略

### 6.1 TDD 範圍與分層

| 層級 | 工具與環境 | 涵蓋任務 | 涵蓋內容 |
|---|---|---|---|
| **單元測試** | Vitest（**node 環境**，不需 jsdom） | T01~T07 | 全部 L3 純函式、L4 storage（注入 `Storage` 替身）、L2 的 action 與失敗語意 |
| **元件測試** | Vitest ＋ jsdom ＋ @vue/test-utils（檔頭 `// @vitest-environment jsdom`） | T08~T21 | 對話框開關與層級、表單驗證訊息**文字**、字數計數器、事件方塊**內容**、emits 契約 |
| **E2E 驗收** | Playwright，對 `vite build` ＋ `vite preview` 產物 | T22、T23 | AC-01~AC-06、E-07 真實配額路徑、雙 channel |

**分層界線（來自 SD §7.2，違反即為無效測試）**：

- **像素規格一律不進元件測試**。jsdom 無版面引擎，`getBoundingClientRect()` 恆回 0，斷言 250px／62px／48px／28px **不論實作對錯都會通過**（落差 G3）。這類斷言只能寫在 E2E 並用 `boundingBox()`。
- **色票實際值一律不進元件測試**。同理，CSS 自訂屬性的解析需要真實 CSSOM。元件測試只斷言 CSS 檔內容字串與 `data-theme` 屬性；實際 computed color 由 E2E 驗。
- **E-07 的真實配額路徑一律不進單元測試**。jsdom 的 localStorage 無 5MB 限制、不拋 `QuotaExceededError`（落差 G2）；單元測試只能用 mock 拋錯驗證**回滾邏輯**，真實路徑必須有一條 E2E（T23）。

### 6.2 優先覆蓋的核心業務規則

以下規則若無測試，缺陷會直接流到使用者面前，故列為**必測**且優先於任何 UI 工作：

| 規則 | 測試位置 | 為何優先 |
|---|---|---|
| BR-02 迄時嚴格晚於起時且不跨日 | T02 案例 5~8 | 唯一的資料完整性時間約束，錯了會產生負高度方塊 |
| BR-04 ＋ BR-08 刪除判定**順序**（SA-D1） | T05 案例 6 | 兩條規則的交集只有一個可觀測差異，最容易漏 |
| BR-07 改色四處同步 | T07 案例 10 ＋ E2E AC-02 | 漏一處在畫面上是「顏色不一致」，不會報錯 |
| BR-12／BR-13 位移量與週起算 | T03 案例 7~11 | 三種檢視共用，錯了全盤皆錯 |
| INV-01 `categoryId` 必指向存在的種類 | T06 案例 12 | 外部竄改資料的唯一防線，攔不住即崩潰 |
| SD §4.2 mutate 回滾 | T07 案例 14 | 若實作改為原地修改，回滾靜默失效 |
| PA-1 導覽不持久化 | T07 案例 17 | 寫進去了畫面看不出差異，只會在重整後暴露 |

### 6.3 覆蓋率目標（可量測，未達即建置失敗）

門檻已寫入 `vite.config.ts` 的 `test.coverage.thresholds`，非人工檢查：

| 範圍 | lines | functions | branches | statements |
|---|---|---|---|---|
| `src/domain/**` | 100% | 100% | 100% | 100% |
| `src/storage/**` | 100% | 100% | 100% | 100% |
| 整體 | 70% | 70% | 70% | 70% |

**AC 未覆蓋項的補充驗證**（承 SA §10.1，階段 6 報告須載明「AC 全過 ≠ 需求全數驗收」）：FR-25 由 T06 案例 16~17 覆蓋；FR-27 由 T17 案例 9~10 覆蓋；FR-28 已於階段 3.5 實跑驗證；NFR-01~09 由 T23 覆蓋。

---

## 7. 建置與執行

四支腳本已於**階段 3.5 建立並實跑驗證**（decisions D001），本階段不重複建立，僅列出契約供實作階段使用：

| 腳本 | 內容 | 已驗證結果 |
|---|---|---|
| `scripts/compile.{ps1,sh}` | `vue-tsc --noEmit` ＋ `eslint . --max-warnings 0` | PASS（exit 0） |
| `scripts/package.{ps1,sh}` | 清 `dist/` → `npm run build` → 列出產物清單 | PASS，產出 `dist/index.html` ＋ `dist/assets/*.js` |
| `scripts/run.{ps1,sh}` | 以 `node node_modules/vite/bin/vite.js preview` 服務 `dist/`（**非 dev server**），寫入 `.run/preview.json` 身分指紋 | PASS，HTTP 200 |
| `scripts/stop.{ps1,sh}` | 比對 PID ＋ 行程名稱 ＋ 啟動時間 ticks，相符才終止 | PASS，確認服務停止且狀態檔清除 |

**每個任務結束前必跑**：`pwsh scripts/compile.ps1`（型別 ＋ lint）。
**T22 起必跑**：`pwsh scripts/package.ps1` → `npx playwright test`。

---

## 8. SD 逐節覆蓋核對（DoD v1.5）

> 「SD 寫了但計畫沒展開成任務的項目，整個階段 5 都不會發現它不存在——因為沒有任務就沒有測試。」逐節核對如下。

| SD 章節 | 設計項目 | 對應任務 | 狀態 |
|---|---|---|---|
| §2.1 | 四層架構與單向依賴 | T01~T07 的模組歸屬 ＋ §1.1 全域約束 | ✅ |
| §2.2 | 9 個模組職責 | T01~T07 逐一對應 | ✅ |
| §2.3 | 25 個檔案結構 | §2 檔案結構表逐檔對應 | ✅ |
| §2.4 | `DialogFrame[]` 顯式堆疊、z-index 由索引推導、`openedFromTodoForm` | T17（堆疊與 z-index）、T20（回寫） | ✅ |
| §3.1 | 權威 A1 `types.ts` ＋ A2 `parseState()` **成對** | T01（A1）、T06（A2，含 6 項檢查） | ✅ |
| §3.2 | 型別定義（含 `PaletteColor` 字面量聯集） | T01 | ✅ |
| §3.3 | 五項狀態 ＋ 四個衍生 computed（含 `todosByDate` 索引） | T07（案例 20 釘住索引而非 filter） | ✅ |
| §3.4 | 儲存契約、`migrations` 表、6 項檢查、演進規劃 | T06（案例 1~14） | ✅ |
| §4.1 | 不套鎖／交易之判定 | §1.1 全域約束載明；無需任務 | ✅ |
| §4.2 | `mutate()` write-through with rollback | T07（案例 14~15 ＋ 關鍵片段） | ✅ |
| §4.3 | 七種失敗情境語意矩陣 | T02/T05（驗證型）、T06（啟動型）、T07（寫入型）、T19/T21（UI 呈現） | ✅ |
| §4.4 | 可重現性 | T03/T04 純函式測試即為證明 | ✅ |
| §4.4 | **多分頁 last-write-wins【待確認】** | **無對應任務（MVP 刻意不處理）** | ⚠ 見下方說明 |
| §5.1 | 8 個 action 契約 ＋ `deleteCategory` 的 SA-D1 順序 | T07（案例 3~16）、T21 | ✅ |
| §5.1 | 導覽型 action | **T07（PA-1 補列）** | ✅ 計畫層補齊 |
| §3.2 | `ActionResult` 失敗分支帶值方式 | **T01（PA-3 收窄為 `n?: number`）** | ⚠ 對 SD 之收窄，須登錄偏離 |
| §4.3 | 「目標實體不存在」的回傳語意 | **T07（PA-4 定為 `{ ok: true }`）** | ✅ 計畫層補齊 |
| §5.3 | 對話框呈現 L2 回傳錯誤的管道 | **T18／T20（PA-5 新增 `errorCode` prop）** | ✅ 計畫層補齊 |
| §5.2 | L3 純函式簽章 | T02~T05 | ✅ |
| §5.3 | 元件 props/emits 契約 | T13、T17、T18、T20 | ✅ |
| §5.3 | `TimeGrid.scrollToHour` | **T13（PA-2 補列）** | ✅ 計畫層補齊 |
| §6.1 | 認證 N/A | 無需任務 | ✅ |
| §6.2 | 統一 `ErrorCode`、文案集中、呈現位置統一 | T01（`ERROR_MESSAGES`）、T18/T20/T21（呈現） | ✅ |
| §6.3 | log 邊界（只 `console.error`、不含使用者輸入） | T07（案例 15 斷言參數不含主旨） | ✅ |
| §6.4 | 禁 `v-html`、`maxlength` ＋ `trim()` 雙防線 | §1.1 全域約束 ＋ T02（案例 3、10）＋ T23（案例 5） | ✅ |
| §6.5 | 主題以 `data-theme` ＋ CSS 自訂屬性，不重渲染 | T08（案例 1~4） | ✅ |
| §7.1 | 六項落差 G1~G6 | 階段 3.5 已內建於 `playwright.config.ts`／`helpers.ts`；G2 由 T23 案例 2 補完 | ✅ |
| §7.2 | 測試分層與工具 | §6.1 測試策略 | ✅ |
| §7.3 | 斷言紀律（斷言真實理由） | 階段 3.5 E2E 已落實；T05/T07/T21 的順序案例同此精神 | ✅ |
| §7.4 | 對出貨產物驗收、記錄 build hash | T22（案例 1~3） | ✅ |
| §8.1~§8.6 | 六項選型 | 已於 scaffold 落地（階段 3.5） | ✅ |
| §9 | NFR-01~09 落地準備 | T08（字型 swap）、T07（Map 索引）、T23（其餘） | ✅ |
| §10.2 | 格式化定死表 | T01（案例 3~7，含 EN DASH **碼位**斷言） | ✅ |
| §10.3 | 接手階段 2 的 8 項裁示 | 已內含於各任務 | ✅ |

**⚠ 唯一無對應任務的設計項目：SD §4.4 多分頁 last-write-wins。**
這是 SD 明確標記為【待確認】且假設「MVP 不處理」的項目，**刻意不建立任務**。此處明列出來，是為了避免階段 6 誤判為「計畫遺漏」。若使用者要求處理，最低成本方案為監聽 `window` 的 `storage` 事件並整份重載，屬 Phase 2。

---

## 9. 風險與緩解

| # | 風險 | 影響 | 緩解 |
|---|---|---|---|
| 1 | `dateRange` 的月份加減與 42 格邊界寫錯 | 三種檢視全盤錯位，且錯得「看起來很合理」 | T03 列了 19 條案例，其中 3~6 為經典陷阱；關鍵片段已在計畫中錨定實作手法 |
| 2 | `todayString()` 誤用 `toISOString()` | 台灣時區晚間 8 點後「今日」退成前一天，且**只在晚上重現** | T03 案例 19 明確以 `23:30` 的時間點斷言 |
| 3 | `mutate()` 回滾因改為原地修改而靜默失效 | 寫入失敗後 state 與 storage 不一致，使用者看到不存在的資料 | T07 案例 14 以逐欄位快照比對釘住 |
| 4 | EN DASH 被寫成 hyphen | E2E 逐字比對失敗，但目視完全看不出差異，除錯成本極高 | T01 案例 5 以 `charCodeAt` 斷言**碼位**而非字串 |
| 5 | 元件測試誤用來驗像素或色票 | 「不論實作對錯都通過」的假綠燈（落差 G3） | §6.1 明訂分層界線；T08 案例 4 刻意以 CSS 檔字串斷言而非 computed style |
| 6 | 波次 4 平行執行時多個任務同時改 `App.vue` | 合併衝突 | §5.2 建議 `App.vue` 接線由單一序列步驟收尾 |
| 7 | AC 上限 6 條，FR-25／FR-27／全部 NFR 無 AC 覆蓋 | 「AC 全過」被誤讀為「需求全數驗收」 | §6.3 列出各自的補充驗證任務；階段 6 報告須載明 |
| 8 | `tests/e2e/user-login.spec.ts` 混入報告 | 誤計 skipped 數量 | T22 案例 4 明確排除；decisions D002 已記錄 |

---

## Handoff Notes（給 Dev 的重點提示）

### 建議第一個動手的任務

**T01**。它是唯一的起點，且 `constants.ts` 一旦定調，後面 22 個任務的文案、格式、幾何常數全部從它取值。特別注意 T01 案例 8：`ERROR_MESSAGES` 必須與 `tests/e2e/testids.ts` 的 `ERR` 逐項相等 —— 這條測試是防止「實作與 E2E 契約各自漂移」的唯一機制。

### 共用基礎設施的建立順序

1. **`src/domain/types.ts` ＋ `constants.ts`（T01）** —— 所有模組的前置，不可跳過。
2. **`src/domain/dateRange.ts`（T03）** —— T11、T12、T15、T16 四個元件都要用，且是最容易寫錯的一支，建議在波次 1 中優先完成。
3. **`src/composables/useSchedule.ts`（T07）** —— 全部 UI 的資料來源，它沒好之前做 UI 只能靠假資料。
4. **`BaseDialog.vue` ＋ `CharCounter.vue`（T17）** —— 兩個表單對話框共用；先做這個，T18 與 T20 才能平行。
5. **`TimeGrid.vue` ＋ `EventBlock.vue`（T13）** —— 當日與當週共用；跳過它直接做 DayView，等於保證之後要重寫一次。

### 需要特別測試的邊界條件

- **日期**：`2026-01-31 +1月`（→ 02-28）、`2026-03-31 -1月`（→ 02-28）、`2024-02-29 +12月`（→ 2025-02-28）、`2026-12-25 +1月`（跨年）、`2026-01-01 -1天`（跨年回退）、`monthGrid` 首格為上月／末格為下月。
- **時間**：`start === end`（須擋 E-03）、`23:58 → 23:59`（合法，且高度 0.8px 須夾為 28px）、`00:00 → 00:01`（合法邊界）。
- **種類刪除**：被引用（E-05 且 N 值正確）、唯一僅存且未被引用（E-06）、**唯一僅存且被引用（依 SA-D1 應顯示 E-05）**。
- **持久化**：storage 空、JSON 損毀、`schemaVersion` 為 0 與 2、`categories: []`（違反 INV-02）、`categoryId` 指向不存在的種類（違反 INV-01）。
- **字數**：主旨第 100／101 字、名稱第 50／51 字、僅空白字元（`'   '`）的主旨與名稱皆須擋。
- **月檢視**：某日恰 3 筆（**不**顯示「還有」）、恰 4 筆（顯示 `還有1項`）。
- **對話框堆疊**：由待辦框開啟的種類框關閉後須**退回**待辦框並回寫種類欄；由側邊欄開啟的則清空堆疊。兩條路徑都要測。

### 每個任務的收尾動作（AGENTS.md 品質機制）

1. `pwsh scripts/compile.ps1` → 必須 PASS。
2. `git commit -m "feat: Tnn <描述>"` —— **每任務一 commit**。
3. 若實作與 SD／本計畫不符，**在同一個 commit** 內更新 `docs/05-impl-log.md` 的偏離章節（偏離點／理由／影響／是否回寫 SD）。階段 6 會做 SD 合規對照，任一偏離無紀錄連結即判 No-Go。

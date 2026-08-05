# 實作紀錄（Implementation Log）— 個人待辦事項行事曆管理

> 階段 5（TDD 實作）交付物。輸入：`docs/04-dev-plan.md`。
> **執行方式**：使用者指定「波次 1 與波次 4 以 subagent 平行執行」，其餘任務由主流程序列執行。
> 每個 subagent 的任務指示皆逐字包含 AGENTS.md「階段權限邊界」（專案 CLAUDE.md 要求）。
> 平行 subagent 一律**不自行 commit**，由主流程於各任務驗證後逐一 commit，確保「每任務一 commit」與提交順序可追溯。

## 1. 完成任務對照

| 任務ID | 描述 | 狀態 | 對應測試 | 測試數 | commit |
|---|---|---|---|---|---|
| T01 | 型別與常數基礎 | ✅ | `tests/unit/domain/constants.spec.ts` | 20 | `3ce13e2` |
| T02 | 表單驗證純函式 | ✅ | `tests/unit/domain/validation.spec.ts` | 13 | `615dc30` |
| T03 | 日期區間純函式 | ✅ | `tests/unit/domain/dateRange.spec.ts` | 22 | `10fae91` |
| T04 | 時間幾何純函式 | ✅ | `tests/unit/domain/timeGeometry.spec.ts` | 8 | `d520b93` |
| T05 | 種類參照完整性 | ✅ | `tests/unit/domain/categoryIntegrity.spec.ts` | 6 | `ff70a33` |
| T06 | 持久化層與 schema 守門 | ✅ | `tests/unit/storage/scheduleStorage.spec.ts` | 28 | `5154328` |
| T07 | 應用狀態層 useSchedule | ✅ | `tests/unit/composables/useSchedule.spec.ts` | 21 | `4a9487b` |
| T08 | 色票與版面骨架 | ✅ | `tests/component/App.spec.ts` | 10 | `b1d6db8` |
| T09 | 側邊欄品牌區與外觀切換 | ✅ | `tests/component/sidebar/{BrandBar,ThemeSwitch}.spec.ts` | 5 | `cf1dead` |
| T10 | 側邊欄事項種類清單 | ✅ | `tests/component/sidebar/CategoryList.spec.ts` | 6 | `77399e8` |
| T11 | 迷你月曆 | ✅ | `tests/component/sidebar/MiniCalendar.spec.ts` | 10 | `95d4213` |
| T12 | 頂列 | ✅ | `tests/component/topbar/TopBar.spec.ts` | 7 | `589dd9c` |
| T13 | TimeGrid 與 EventBlock | ✅ | `tests/component/views/{TimeGrid,EventBlock}.spec.ts` | 12 | `723e508` |
| T14 | 當日檢視 | ✅ | `tests/component/views/DayView.spec.ts` | 7 | `a089c88` |
| T15 | 當週檢視 | ✅ | `tests/component/views/WeekView.spec.ts` | 8 | `3e24e4d` |
| T16 | 當月檢視 | ✅ | `tests/component/views/MonthView.spec.ts` | 10 | `1c313e0` |
| T17 | 對話框基礎與堆疊 | ✅ | `tests/component/dialogs/{BaseDialog,ConfirmDialog}.spec.ts`、`common/CharCounter.spec.ts` | 13 | `3531284` |
| T18 | 待辦表單對話框 | ✅ | `tests/component/dialogs/TodoFormDialog.spec.ts` | 14 | `da9ab99` |
| T19 | 刪除待辦 | ✅ | `tests/component/App.deleteTodo.spec.ts` | 5 | `2b60edd` |
| T20 | 種類表單對話框 | ✅ | `tests/component/dialogs/CategoryFormDialog.spec.ts` | 16 | `1a71f3c` |
| T21 | 刪除種類 | ✅ | `tests/component/App.deleteCategory.spec.ts` | 5 | `2b60edd` |
| T22 | AC 驗收轉綠 | ✅ | `tests/e2e/personal-schedule.spec.ts` | 6 | `38a0ca8` |
| T23 | NFR 落地補完 | ✅ | `tests/e2e/nfr.spec.ts` ＋ `tests/unit/dev/estimateStorageSize.spec.ts` | 5 | `803183a` |

狀態：✅ 完成 ／ ⏳ 進行中 ／ ⬜ 未開始

## 2. 與設計的偏離

> AGENTS.md 品質機制第 2 點：偏離須於**造成偏離的同一個 commit**內記錄（偏離點／理由／影響／是否回寫 SD）。
> 階段 6 會做 SD 合規對照，任一「偏離」無紀錄連結即判 No-Go。

### DEV-01 `ActionResult` 失敗分支由 `Record` 收窄為 `n?: number`

- **偏離點**：`src/domain/types.ts` 的 `ActionResult`。SD §3.2 定為 `params?: Record<string, string | number>`，實作採 `n?: number`。
- **理由**：七個錯誤碼中只有 E-05 需要帶值（引用筆數 N）。泛型 `Record` 會讓呼叫端取得 `string | number`，必須額外收窄型別才能格式化，反而削弱 TypeScript 的作用。此為**收窄**而非擴充，不會產生 SD 未預期的能力。
- **影響範圍**：`types.ts`、`useSchedule` 的 `deleteCategory` 回傳、`App.vue` 呈現 E-05 時的取值。
- **是否回寫 SD**：否。已於階段 4 計畫 §1.2 以 **PA-3** 明列並標明「須登錄偏離」，本筆即為該登錄。
- **對應 commit**：`3ce13e2`（T01）

### DEV-02 `parseState` 的版本遷移由「迴圈依序套用」收斂為單一條件判斷

- **偏離點**：`src/storage/scheduleStorage.ts` 的 `parseState()`。SD §3.4 描述為「小於現行版本則**依序套用** `migrations`」，實作採單一條件式：`version < CURRENT_SCHEMA_VERSION && !migrations[version]` 才回 `null`。
- **理由**：`migrations` 目前為空表（只有 v1），「成功套用某個 migration」的分支**永遠不可達**，寫成迴圈既違反簡約優先原則，也讓 `src/storage/**` 無法達到 NFR-07 要求的 100% 分支覆蓋率。
- **影響範圍**：僅 `parseState()` 內部。對外行為與 SD 完全一致（`schemaVersion: 0` 因無登錄而回 `null`、`schemaVersion: 2` 因大於現行而回 `null`、`schemaVersion: 1` 正常通過）。
- **是否回寫 SD**：否。但**新增第一個實際 migration 時必須改回迴圈**，否則多版跨越（如 v1 資料遇上 v3 程式）只會套用一段。已列入 §5 技術債。
- **對應 commit**：T06 的 commit

### DEV-03 以元組型別消除 `formatDayHeading` 的不可能防禦分支

- **偏離點**：`src/domain/constants.ts` 的 `WEEKDAY_FULL`／`WEEKDAY_SHORT` 由 `readonly string[]` 改為 7 元組並新增 `WeekdayIndex` 聯集型別；`src/domain/dateRange.ts` 的 `weekdayIndex()` 回傳型別由 `number` 改為 `WeekdayIndex`，並移除 `formatDayHeading()` 內的 `throw`。
- **理由**：`tsconfig` 開啟 `noUncheckedIndexedAccess`，以 `number` 索引陣列會得到 `string | undefined`，逼出一段「索引超界」的防禦分支。但 `Date.prototype.getDay()` 依 ECMA-262 規範必回 0~6，該分支**永遠不可能執行**，覆蓋率因此卡在 98.91%（未達 `src/domain/**` 100% 門檻）。依 CLAUDE.md 開發四大原則之「簡約優先 —— 不處理不可能發生的情境之錯誤」，正解是以型別證明存取安全，而非為不可達的分支補測試。
- **影響範圍**：`constants.ts`（T01）、`dateRange.ts`（T03）。介面簽章 `weekdayIndex(d): WeekdayIndex` 較原計畫的 `number` 更嚴格，屬**收窄**，呼叫端無需調整。
- **是否回寫 SD**：否。SD 未規定星期索引的型別。
- **對應 commit**：`refactor:` 專屬 commit（與 T06 分開，因跨 T01／T03 兩個任務的檔案）

### DEV-04 `TopBar` 改為 props 導向，未直接消費 `useSchedule()`

- **偏離點**：`src/components/topbar/TopBar.vue`。計畫 §T12 的 Consumes 寫 `useSchedule().rangeTitle` 與 `state.viewMode`，實作改為 `defineProps<{ rangeTitle: string; viewMode: ViewMode }>()`，由 `App.vue` 傳入。
- **理由**：props 導向使元件成為純呈現單元，元件測試不需先佈置 store 狀態，符合 SD §2.1「L1 檢視層純呈現、不持有業務狀態」的分層意圖。
- **影響範圍**：`App.vue` 接線時需傳入 `:range-title="schedule.rangeTitle.value"` 與 `:view-mode="schedule.state.viewMode"`。
- **是否回寫 SD**：否。SD §5.3 只列了共用元件的 props/emits，未規範 TopBar。
- **已知不一致（技術債）**：本專案 L1 元件目前有兩種取值模式並存 —— `TopBar` 走 props；`CategoryList`／`MiniCalendar`／`ThemeSwitch` 直接呼叫 `useSchedule()`。兩者都能運作且都可測，但風格不統一。**未在本階段統一，理由是統一需回頭改動已通過測試的四個元件，屬「順手改善」而非需求所需（CLAUDE.md 精確異動原則）。** 已列入 §5 技術債，供階段 6 判定是否需處理。
- **對應 commit**：T12 的 commit

### DEV-05 驗證函式回傳型別收窄，消除對話框的「不可能錯誤碼」分支

- **偏離點**：`src/domain/validation.ts` 新增 `TodoErrorCode`（`'E-01'|'E-02'|'E-03'`）與 `CategoryErrorCode`（`'E-04'`），兩個驗證函式的回傳型別由 `ErrorCode | null` 收窄為對應子集；`TodoFormDialog.vue` 的 `errorCode` prop 型別隨之改為 `Exclude<ErrorCode, 'E-05'> | null`。
- **觸發**：T18 初版的 `errorText` 寫成 `typeof message === 'function' ? message(0) : message`。因為 `ERROR_MESSAGES['E-05']` 的型別是 `(n: number) => string`，而 `errorCode` prop 原本涵蓋整個 `ErrorCode` 聯集，型別系統逼出這條分支。**問題在於該 fallback 若真的被執行，會渲染出「此種類尚有 0 筆待辦，無法刪除」—— 語意錯誤但畫面看起來正常，屬靜默錯誤，比明顯錯誤更難查。**
- **理由**：待辦表單永遠不會收到 E-05（那只發生在種類刪除流程）。與其為不可能的情境寫一條會產生錯誤訊息的 fallback，不如用型別把它擋在源頭 —— 同 DEV-03 的原則（CLAUDE.md「簡約優先：不處理不可能發生的情境之錯誤」）。
- **影響範圍**：`validation.ts`（T02）、`TodoFormDialog.vue`（T18）。`CategoryFormDialog` 不受影響 —— 它**確實**需要處理 E-05，且已透過 `errorCount` prop 正確帶入筆數。
- **是否回寫 SD**：否。SD §5.2 只列了 `validateTodo(input): ErrorCode | null`，收窄不改變行為，屬型別精確度提升。
- **對應 commit**：T18 的 commit

### DEV-06 `CategoryFormDialog` 新增 `errorCount` prop

- **偏離點**：`src/components/dialogs/CategoryFormDialog.vue` 的 props 除計畫 PA-5 所列的 `errorCode` 外，另加 `errorCount?: number`。
- **理由**：E-05 的文案是 `(n: number) => string`，需要引用筆數。`errorCode` prop 只帶代碼，沒有管道傳遞 N。缺了它，種類對話框就無法顯示「此種類尚有 **3** 筆待辦，無法刪除」中的正確數字 —— 而 AC-02 明確要求斷言該數字。
- **影響範圍**：`App.vue` 接線時，接住 `deleteCategory` 回傳的 `{ ok:false, code:'E-05', n }` 後須同時傳入 `errorCode` 與 `errorCount`。
- **是否回寫 SD**：否。屬 PA-5 的必要補充。
- **對應 commit**：T20 的 commit

### DEV-07 三種檢視以 `v-if` 切換（影響 07:00 捲動時機）

- **偏離點**：`src/App.vue` 的檢視切換採 `v-if` 而非 `v-show`。
- **理由**：`DayView`／`WeekView` 在 `onMounted` 呼叫 `TimeGrid.scrollToHour(SCROLL_TO_HOUR)`。**只有 `v-if` 會讓元件在每次切換檢視模式時重新掛載**，捲動才會恰好在「檢視模式切換進入」時觸發，且同檢視內變更定位日期時不重捲 —— 這正是 SA-D3 的定義。若改用 `v-show`，`onMounted` 只在首次觸發，切走再切回就不會捲動，違反 SA-D3。
- **影響範圍**：`App.vue` 的檢視渲染方式；`DayView`／`WeekView` 的捲動行為正確性依賴此選擇。
- **是否回寫 SD**：否。SD §5.3／PA-2 已定義 `scrollToHour` 為父層可呼叫的方法，本項是該設計在 App 層的落地方式。
- **對應 commit**：App.vue 接線的 commit

### DEV-08 `ActionResult` 泛型化，各 action 宣告實際可能回傳的錯誤碼子集

- **偏離點**：`src/domain/types.ts` 的 `ActionResult` 改為 `ActionResult<C extends ErrorCode = ErrorCode>`，並新增 `TodoActionErrorCode`（E-01/02/03/07）與 `CategoryActionErrorCode`（E-04/05/06/07）；`useSchedule` 的 8 個 action、`categoryIntegrity.canDelete` 皆改用對應子集為回傳型別。
- **觸發**：`App.vue` 接線時，原本用單一 `dialogError: { code: ErrorCode }` 承載所有錯誤。但待辦框的 `errorCode` prop 在 DEV-05 之後已排除 E-05，型別不相容，逼出一段「把不可能的錯誤碼轉成 null」的邊界轉換。
- **理由**：那段轉換仍然是在處理不可能發生的情境。根因是 action 的回傳型別過寬 —— `createTodo` 永遠不會回 E-05，`deleteCategory` 永遠不會回 E-01。讓型別精確反映實際行為後，`App.vue` 得以拆成 `todoError` 與 `categoryError` 兩個各自精確的 ref，**轉換與 fallback 全部消失**。與 DEV-03、DEV-05 是同一個原則的第三次應用。
- **影響範圍**：`types.ts`、`useSchedule.ts`、`categoryIntegrity.ts`、`App.vue`、兩個表單對話框的 props 型別。**執行期行為完全未變**（252 個測試在改動前後皆全綠），純型別精確度提升。
- **是否回寫 SD**：否。SD §3.2 未規範型別參數；本項是 PA-3 的延伸。
- **對應 commit**：App.vue 接線的 commit

### DEV-09 `ConfirmDialog` 改為包在 `BaseDialog` 內

- **偏離點**：`src/components/dialogs/ConfirmDialog.vue` 原為裸 `<div>`，改為以 `<BaseDialog :width="380" :z-index="zIndex">` 包裹，並新增必填的 `zIndex` prop；點遮罩等同「取消」。
- **理由**：確認框會疊在待辦框或種類框**之上**（SD §8.3 的 `* + CONFIRM` 狀態）。裸 div 沒有遮罩、也沒有 z-index，疊上去時下層對話框仍可點擊，且視覺上不會被蓋住。這是 T17 拆分範圍時（App 層堆疊移交主流程）留下的缺口，元件獨立測試看不出來。
- **影響範圍**：`ConfirmDialog.vue` 與其既有測試（6 處 mount 補上 `zIndex`）。
- **是否回寫 SD**：否。SD §2.4 已定義 z-index 由堆疊索引推導，本項是讓確認框也遵守該規則。
- **對應 commit**：App.vue 接線的 commit

### DEV-10 兩個表單對話框新增 `zIndex` prop，`TodoFormDialog` 新增 `selectedCategoryId` prop

- **偏離點**：`TodoFormDialog` 與 `CategoryFormDialog` 原先各自寫死 z-index 為 1000／1010，改為由 `App.vue` 依 `dialogStack` 索引推導後以 prop 傳入（`1000 + index * 10`）；`TodoFormDialog` 另加 `selectedCategoryId` prop 並以 `watch` 回寫種類欄。
- **理由**：寫死值只在「待辦框在下、種類框在上」這一種堆疊順序下正確。由索引推導才符合 SD §2.4。`selectedCategoryId` 則是 FR-18「巢狀種類框儲存後待辦表單種類欄自動切換為新種類」的實現管道 —— 待辦框在巢狀期間保持掛載，無法靠重新初始化取得新值。
- **影響範圍**：兩個對話框元件、其測試的 mount props、`App.vue`。
- **是否回寫 SD**：否。SD §5.3 的元件契約未列這兩個 prop，屬實作層必要補充。
- **對應 commit**：App.vue 接線的 commit

## 3. 新增待確認事項

### OPEN-01【待確認】首次啟動的 seed 結果不會立即落盤

- **現象**：`loadState()` 於 localStorage 為空時取得 `seed()` 的結果並填入記憶體狀態，但**不主動寫入 localStorage**。storage 要到第一個寫入型操作（新增待辦／新增種類／切換主題）之後才存在。
- **可觀測後果**：連續兩次啟動而中間沒有任何寫入時，兩次 seed 產生的種類 `id` 會不同（`crypto.randomUUID()`）。目前**不影響任何 AC 或使用者可見行為** —— 因為一旦有任何寫入，整份狀態（含種類）就會一起落盤並固定下來。
- **SD／SA 皆未規範**：FR-24 只寫「啟動時若無資料則自動建立 7 個預設種類」，未定義是否須立即持久化。
- **未逕自變更的理由**：啟動時寫入會讓 `loadState()` 產生一個可能失敗（配額不足）的副作用，而該時點沒有任何對話框可承載 E-07，失敗語意無處安放（SD §4.3 未定義此情境）。加上它目前無可觀測後果，逕自加寫入屬推測性實作。
- **建議**：由階段 6 判定是否需補為明確需求。若要補，須一併定義「啟動時寫入失敗」的失敗語意。
- **相關**：`tests/e2e/nfr.spec.ts` 的 NFR-06 案例因此需先觸發一次寫入（切換主題）才能斷言儲存內容。

## 4. 建置與執行驗證

| 項目 | 命令 | 結果 |
|---|---|---|
| compile（型別 ＋ lint） | `pwsh scripts/compile.ps1` | **PASS**（exit 0） |
| 單元／元件測試 | `npx vitest run` | **PASS** —— 27 個測試檔、**255 個測試全綠** |
| 覆蓋率門檻 | `npx vitest run --coverage` | **PASS**（exit 0）：`src/domain/**` 與 `src/storage/**` 四項指標皆 100%、整體 ≥ 70% |
| package | `pwsh scripts/package.ps1` | **PASS**，產出 `dist/index.html`＋`dist/assets/*.js`＋`*.css`（雜湊見 `docs/artifacts/stage-5-ac-green.txt`） |
| E2E 驗收（跑 dist/ 產物） | `npx playwright test` | **PASS** —— 8 passed（AC-01~AC-06 ＋ 2 條 NFR）、5 skipped（框架既存 user-login 範例，decisions D002） |
| run／stop | `pwsh scripts/run.ps1` → `pwsh scripts/stop.ps1` | **PASS**（階段 3.5 實跑驗證：run → HTTP 200 → stop → 連線被拒 → 狀態檔清除） |

### 逐項證據檔

- `docs/artifacts/stage-3.5-red.txt` —— 驗收骨架的紅燈證據（6 failed / exit 1）
- `docs/artifacts/stage-5-ac-green.txt` —— AC 轉綠證據，含 `dist/` 檔案雜湊供稽核
- `docs/artifacts/stage-5-nfr.txt` —— NFR 逐項驗證結果，含 **NFR-08 記為 NOT_MEASURED 的理由**

## 5. 技術債

| # | 項目 | 說明 | 建議處置 |
|---|---|---|---|
| TD-01 | `parseState` 的遷移邏輯只能處理「無 migration」情境 | DEV-02 把迴圈收斂為條件式。**新增第一個實際 migration 時必須改回迴圈**，否則多版跨越（v1 資料遇上 v3 程式）只會套用一段 | 升 `schemaVersion` 時一併處理 |
| TD-02 | L1 元件有兩種取值模式並存 | `TopBar` 走 props（DEV-04）；`CategoryList`／`MiniCalendar`／`ThemeSwitch` 直接呼叫 `useSchedule()`。兩者都能運作且都可測，但風格不統一 | 由階段 6 判定是否值得統一；統一屬「順手改善」而非需求所需 |
| TD-03 | 框架基線的 `user-login` 範例測試仍在 repo | `tests/e2e/user-login.spec.ts` 與 `docs/specs/2026-06-02-user-login.md` 與本專案無關，每次 E2E 會多 5 個 skipped（decisions D002） | 使用者明確授權後即可刪除 |

## Handoff Notes（給 QA 的重點提示）

### 尚未覆蓋到的情境

- **NFR-01／NFR-02／NFR-03 效能**：本階段僅備妥出貨產物與合成資料產生器，**未進行任何效能量測**。階段 6 須依 `docs/02-sa-spec.md` §6 各自的「量測方法宣告」逐指標執行，並判定 PASS／FAIL／NOT_MEASURED。
- **NFR-08 Chrome／Edge**：記為 **NOT_MEASURED**。兩個瀏覽器本機都已安裝，但 Playwright 以 channel 啟動時行程立即被關閉（環境限制，非程式缺陷，詳見 `docs/artifacts/stage-5-nfr.txt`）。內建 Chromium 全數 PASS 只能算部分佐證。**請勿據此判為 PASS。**
- **SD §4.4 多分頁 last-write-wins**：SD 標記為【待確認】且假設 MVP 不處理，計畫因此刻意未建立任務。**這不是遺漏**，請勿誤判。
- **AC-06 為抽樣驗證**：`ui-requirements.md` §1~§12 共 100+ 條描述，AC-06 只抽驗了其中約 10 項具體尺寸與兩套色票。未抽樣的條目若有落差，本階段測不出來。

### 需要 QA 重點驗收的功能

1. **種類刪除的判定順序（SA-D1）** —— 唯一僅存**且**被引用時應顯示 E-05 而非 E-06。這是兩條規則交集的唯一可觀測差異，最容易被實作反了。已有 `tests/component/App.deleteCategory.spec.ts` 案例 4 專門釘住。
2. **改色四處同步（BR-07）** —— 側邊欄色塊、當日／當週事件方塊邊框與底色、當月色籤圓點與底色。漏一處在畫面上只是「顏色不一致」，不會報錯。AC-02 已驗四處。
3. **07:00 捲動的觸發時機（SA-D3）** —— 只在檢視模式切換進入時捲動，同檢視內換日期不重捲。實作依賴 `App.vue` 用 `v-if`（DEV-07），若日後有人改成 `v-show` 會靜默失效。
4. **持久化的邊界** —— OPEN-01 指出首次啟動的 seed 不會立即落盤。請確認這是否為可接受行為。
5. **E-07 的回饋位置** —— 儲存失敗時錯誤必須顯示在**當前對話框**，且記憶體狀態已回滾。這條依賴「各 action 顯式 persist」的選擇（SD-3），watcher 方案下無法成立。

### 已知的測試分層界線（請勿在錯誤層級補測試）

- 像素尺寸與 computed color **只能在 E2E 驗**（jsdom 的 `getBoundingClientRect` 恆回 0、不解析 CSS 自訂屬性）。
- E-07 的真實配額路徑**只能在 E2E 驗**（jsdom 不拋 `QuotaExceededError`）。
- 在元件測試補上述兩類斷言會得到「不論實作對錯都通過」的假綠燈。

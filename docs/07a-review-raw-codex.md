# 外部審查初審原文（codex）

> **本檔為唯讀原文**。主流程的 triage 裁定見 `docs/07b-response.md`；複審產出見 `docs/07c-reverify-codex.md`。
> 完整執行 transcript（430KB／7,730 行）保留於 `docs/07a-raw-output-codex.txt`。

## 審查引擎聲明

| 項目 | 內容 |
|---|---|
| 審查引擎 | **OpenAI Codex CLI 0.145.0-alpha.18** |
| 與實作 agent 同源 | 否 |
| 同源判定依據 | 實作為 Claude／Anthropic，審查為 Codex／OpenAI —— **異家** |
| 執行模式 | CLI（`codex exec -s read-only`），由 review-runner subagent 於獨立環境派送 |
| 使用者確認 | 2026-08-06，由使用者於階段 6 開始時指定「外審引擎用 codex」 |
| 審查範圍 | 全模組（`src/` 與 `tests/`），高半徑（新系統）＋首次外審 |
| 外向動作授權 | 已授權（使用者指定引擎即為授權）；全程 read-only，未修改任何檔案 |

### 環境前置檢查（v1.5 必做）

以 `scripts/resolve-codex.ps1 -Verify` 實跑最小命令驗證：

```
候選（依 helper 時間新到舊）：
  → %LOCALAPPDATA%\OpenAI\Codex\bin\5dee10576ec7a5b8\codex.exe  helper=2026-07-20
    %LOCALAPPDATA%\OpenAI\Codex\bin\codex.exe                   helper=2026-05-10
版本：codex-cli 0.145.0-alpha.18
驗證通過：sandbox helper 可用，shell 命令可執行。
```

**結論：引擎確實能執行程式。** 本機存在兩份 codex 安裝，PATH 上那份的 sandbox helper 為舊版；實際採用的是與可用 helper 同層的 `bin\5dee10576ec7a5b8\codex.exe`——這正是 AGENTS.md v1.5 所警告的情形。

### 引擎自述的驗證限制（如實記載）

codex 於報告末段自述：

> 執行 `npm run test:unit` 時，Vitest 因唯讀 sandbox 無法建立 `node_modules/.vite-temp`，以 `EPERM` 在啟動階段終止。因此本次沒有宣稱測試通過或失敗；以上結論來自規格、實作與測試碼的逐項靜態交叉審查。

**這是 read-only 沙箱的環境限制，不是「引擎不能執行程式」** —— 前置檢查已證實它能執行 shell 命令，且它確實讀取了專案檔案並逐檔交叉比對。此限制的影響是：本輪 findings 全數來自靜態閱讀，未經引擎端實際執行驗證。

---

## 初審結果

**結論：發現 2 項 High、2 項 Medium、2 項 Low。未發現 Critical。未修改任何檔案。**

### 1. High｜`parseState()` 接受語意上不合法的日期、時間與欄位內容

- **檔案與行號**：`src/storage/scheduleStorage.ts:11`、`:49`、`:65`
- **問題描述**：
  - 日期只檢查 `/^\d{4}-\d{2}-\d{2}$/`，所以 `2026-02-31`、`2026-13-99` 都會通過。
  - 時間只檢查字串外形及字典序，因此 `25:00–26:00`、`09:60–10:60` 都會通過。
  - `subject: ''`、僅空白的 `subject`／`name`、超過 100／50 字的內容會通過。
  - `createdAt`、`updatedAt` 只要求是字串，不要求有效 ISO 8601。
  - Category ID 與 Todo ID 沒有檢查唯一性，違反 SA Spec §8 的「必填、唯一」契約。重複 Category ID 也會使參照對應產生歧義。
- **影響**：被竄改資料可能進入狀態層，造成錯誤日期顯示、事件超出時間格、重複 key、編輯／刪除多筆同 ID 資料等資料完整性問題。
- **修正建議**：
  - 日期以拆分後的年月日建立本地 `Date`，再逐欄比對，拒絕正規化後不同的日期。
  - 時間明確驗證小時 `0–23`、分鐘 `0–59`，並套用 `00:00–23:58`／`00:01–23:59`。
  - 共用 domain 驗證規則檢查非空白與長度。
  - 用 `Set` 驗證 Category／Todo ID 各自唯一。
  - 驗證 timestamp 可解析且符合選定的 ISO 8601 格式。
  - 增加上述每一種竄改資料的反例測試。

### 2. High｜寫入 action 可建立指向不存在種類的 Todo，破壞 INV-01

- **檔案與行號**：`src/domain/validation.ts:23`、`src/composables/useSchedule.ts:129`、`:145`
- **問題描述**：`validateTodo()` 沒有檢查 `categoryId` 是否存在，也未完整驗證日期與時間值域。雖然正常 UI 使用 `<select>`、`date`、`time` 欄位，但經 DevTools、程式呼叫或 DOM 竄改，仍可讓 `createTodo()`／`updateTodo()` 寫入孤兒參照或不合法值。
- **影響**：目前 session 立即違反 INV-01；重新整理時 `parseState()` 可能拒絕整份資料並改走 seed，導致所有既有資料看似消失。
- **修正建議**：在 store action 進入 `mutate()` 前驗證：`categoryId` 存在於目前 categories、日期為真實日曆日、時間位於規定範圍且 `endTime > startTime`。建議將「純欄位驗證」與「需要目前 state 的參照驗證」分層，並新增繞過 UI 的 action 單元測試。

### 3. Medium｜損毀資料復原與首次 seed 沒有寫回 localStorage

- **檔案與行號**：`src/storage/scheduleStorage.ts:121`、`src/composables/useSchedule.ts:119`
- **問題描述**：`load()` 遇到空 storage 或損毀資料只回傳 `seed()`，`loadState()` 也只將結果放入記憶體，沒有寫回。這已在 `05-impl-log.md` 的 OPEN-01 記錄，但尚未裁定或修正。
- **影響**：
  - 損毀字串會一直留在 localStorage，每次啟動都重新報錯並產生新 UUID。
  - 首次啟動若沒有任何寫入操作，重新整理後 seed ID 會全部變更。
  - 不符合 SD 測試指引所述「最終 storage 內容等於 seed 結果」。
- **修正建議**：明確裁定 seed 是否必須立即落盤。若是，讓初始化流程在 seed 後嘗試 `save()`；寫入失敗至少記錄 `console.error`，並定義啟動階段無對話框時的 E-07 呈現策略。

### 4. Medium｜主題切換「不重新掛載」測試是假斷言

- **檔案與行號**：`tests/component/App.spec.ts:73`
- **問題描述**：測試先自行執行 `onMountedSpy(wrapper.vm)`，再斷言 `wrapper.vm` 等於該 spy 的第一個參數。兩者本來就是測試程式親手放入的同一個值，因此不論主題切換是否導致重新掛載都會通過。
- **修正建議**：以具有 `onMounted`／`onUnmounted` 計數器的測試子元件，或 spy 真正的生命週期副作用；切換主題後斷言 mount 次數仍為 1、unmount 次數仍為 0。

### 5. Low｜UTC／本地時區測試不足以跨環境證明實作正確

- **檔案與行號**：`tests/unit/domain/dateRange.spec.ts:111`
- **問題描述**：`new Date('2026-08-05T23:30:00')` 是本地時間；在 UTC 測試環境中，即使實作錯誤改用 `toISOString()`，此案例仍可能通過。這不是永遠通過的假斷言，但對時區 regression 的防護不足。
- **修正建議**：在明確非 UTC 的 `TZ`（例如 `Asia/Taipei` 與 `America/Los_Angeles`）分別執行測試，加入 UTC 日期與本地日期不同的瞬間；或抽象出 timezone-independent 的本地欄位格式化測試。

### 6. Low｜回滾測試只覆蓋 `createTodo()`，沒有覆蓋所有可變欄位與 action

- **檔案與行號**：`tests/unit/composables/useSchedule.spec.ts:180`
- **問題描述**：案例 14 只測 `createTodo()`，並只比較 todos 與 categories；沒有測 theme，也沒有逐一測 update／delete Todo、create／update／delete Category、setTheme。
- **修正建議**：使用 table-driven 測試逐一讓各寫入 action 的 `save()` 失敗，驗證 todos、categories、theme 及 storage 全部維持操作前狀態。

---

## 六項指定檢查的結論（原文）

1. **日期運算**：已檢查。`addMonths()` 先固定日期為 1 再夾住月底，月底、閏年與跨年邏輯正確；`monthGrid()` 固定產生星期日起算的 42 格；使用本地 getter，未使用 `toISOString()`。實作未發現問題，但測試的跨時區證據不足，見 Low 發現 5。
2. **`parseState()` 防竄改能力**：已檢查，**確認不成立**。無法擋住所有不合法資料，詳見 High 發現 1。
3. **`mutate()` 完整回滾**：已檢查。現有 mutator 都以新陣列／新物件替換，淺快照可還原 todos、categories、theme；目前實作未發現回滾漏洞。但測試覆蓋不完整，見 Low 發現 6。若未來改成原地修改物件，現有淺快照會失效。
4. **種類刪除判定順序**：已檢查、**未發現問題**。`canDelete()`、store action 與 `App.vue` 都先判 E-05，再判 E-06；unit 與 component 測試也涵蓋「唯一且被引用」的交集案例。
5. **對話框堆疊**：已檢查、**未發現可重現的狀態轉換漏洞**。巢狀 Category 關閉採 `pop()`、Todo 關閉採 `closeAll()`、確認取消採 `pop()`，成功／E-07 分支與 z-index 推導一致。底層 overlay 仍存在 DOM 中，但較高 z-index 的全畫面 overlay 會攔截正常指標操作。
6. **假斷言**：已檢查，發現 1 個確定不論行為對錯都會通過的斷言，見 Medium 發現 4。另有一組與本應用無關、以 `test.fixme()` 跳過的登入教材骨架；它們不會被算成通過，但會污染整體 E2E 統計與驗收範圍。

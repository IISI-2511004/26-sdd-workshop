# 從零開始：在全新專案套用六階段流程

> **這份是什麼**：你要開一個**全新專案**，想用本套六階段流程把它從需求一路做到交付——本檔是**從零開始的逐步操作指南**。
> **與其他文件的關係**：流程定義見 [`00-dev-workflow.md`](00-dev-workflow.md)；情境化操作見 [`operations-playbook.md`](operations-playbook.md)；目錄慣例見 [`ref-project-structure.md`](ref-project-structure.md)。本檔把它們串成「一個新專案實際怎麼開、怎麼跑完」。
> **範例**：全文以一個假想小專案 **「待辦清單 API（todo-api）」** 貫穿示範。

---

## 0. 心法（先讀三句）

1. **全新專案通常是「高半徑」**（新系統、可能含認證/資料/並發）→ 預設走**全套六階段 + 3.5 驗收先行 + 獨立驗證**。若只是個小工具，再依 [`operations-playbook.md`](operations-playbook.md) §1 降級。
2. **單向接力 + 可回溯**：每階段只吃「上一份產物」，後段發現前段缺漏用 **Revision** 區塊回補，不重寫整份。
3. **地板三項永不省**：① DoD ＋ 真跑過的證據　② 明確假設 / `【待確認】`　③ 可追溯到需求。

---

## Step 0 · 專案 bootstrap（建立骨架）

> 注意：本 repo 因為要「同時驗證兩種型態」才有 `web-ui/`、`non-crud/` 雙案例結構。**一般新專案不需要雙案例**——直接在專案根層放 `docs/` 與程式碼即可。

### 0.1 建立目錄骨架

```text
todo-api/
├─ docs/                # 階段 1~6 交付物（此時先建空目錄）
│   ├─ index.md         # 交付物看板（狀態總覽）
│   └─ 00-dev-workflow.md   # 複製流程總綱（可選；或在 README 連結）
├─ src/                 # 程式碼（階段 5 才開始寫）
├─ tests/               # 測試（階段 3.5 起）
├─ CLAUDE.md            # 專案層指示（承襲全域 + 本專案規範）
└─ README.md
```

### 0.2 建立交付物看板 `docs/index.md`

```markdown
# 交付物看板（todo-api）

| # | 階段 | 驅動 skill | 交付物 | 狀態 |
|---|------|-----------|--------|------|
| 01 | 需求釐清 BA | brainstorming | docs/01-project-brief.md | ⬜ |
| 02 | 系統分析 SA | spec-template | docs/02-sa-spec.md | ⬜ |
| 03 | 系統設計 SD | system-design | docs/03-sd-design.md | ⬜ |
| 3.5 | 驗收先行 | e2e-from-spec / 行程級 / 整合 | tests/... | ⬜ |
| 04 | 開發計畫 TL | writing-plans | docs/04-dev-plan.md | ⬜ |
| 05 | 實作 Dev/TDD | TDD + subagent-driven | 程式碼 + docs/05-impl-log.md | ⬜ |
| 06 | 測試驗收 QA | requesting-code-review + verification | docs/06-test-report.md | ⬜ |
| 6+ | 外部審查 | external-review | docs/<adapter>-review-*.md | ⬜ |

> 狀態：✅ 完成 ／ 🟡 進行中 ／ ⬜ 未開始。每完成一階段更新本表。
```

### 0.3 建立專案層 `CLAUDE.md`

承襲全域 `~/.claude/CLAUDE.md`，再補本專案規範（語言、流程、權限邊界）。最關鍵是把**階段權限邊界**寫進去（見下方各階段）。

### 0.4 選定語言與目錄結構

依 [`ref-project-structure.md`](ref-project-structure.md) 挑對應段落（預設 Java/Spring Boot；採用其他語言前先確認）。**此時先不建程式碼目錄細節**，等階段 5 再依設計落地。

> ✅ **Step 0 DoD**：`docs/`、`index.md`、`CLAUDE.md` 就緒；語言與建置/啟動方式已決定（每個專案須有可重現的 compile/package/run 腳本）。

---

## 逐階段操作（高半徑全套；以 todo-api 示範）

> **每階段通則**：只吃上一份產物 → 用 skill 驅動 → 產出編號產物 → 結尾寫 Handoff＋`【待確認】` → 過 DoD（含取證）才交棒 → **更新 `index.md` 狀態**。
> **權限邊界（務必寫進每個 subagent 的任務指示）**：階段 1~4 **只寫 `docs/`、禁改 `src/`**；階段 5 **才可改 `src/`**；階段 6 **禁改實作碼**。

### 階段 1 · 需求釐清（BA）→ `docs/01-project-brief.md`

- **做什麼**：把「我想做一個待辦清單 API」收斂成可分析的 brief——界定 In/Out of Scope、編號業務規則（BR）、量化非功能需求（NFR）。
- **Claude Code 實操**：
  1. 呼叫 **`brainstorming`** skill（它會一次問一個問題、提 2~3 方案讓你選），把目標、角色、範圍問清楚。
  2. 若派 subagent：`general-purpose`，任務指示寫明「**僅產出 `docs/01-project-brief.md`，禁改 `src/`**」。
- **範例產出重點**：In Scope＝建立/查詢/更新/刪除待辦、標記完成；Out of Scope＝多人協作、提醒推播（Phase 2）。BR-01 標題長度上限、BR-02 完成的待辦不可再編輯…。NFR：API P95 < 300ms。
- **DoD**：Scope 各有明列項目、每條 BR 有編號、NFR 量化、無阻斷 `【待確認】`。
- **交棒**：點名 SA 要深入的 BR、整合點、易誤解名詞。

### 階段 2 · 系統分析（SA）→ `docs/02-sa-spec.md`

- **做什麼**：把 brief 展開為**使用案例（UC，含主/例外流程）**、**領域模型 / 狀態機**、**API 介面契約**、可測試的**驗收條件（AC，含編號）**。
- **Claude Code 實操**：
  1. 呼叫 **`spec-template`** skill；每條 AC 標題帶 `[FR-xx]` / `[AC-xx]` 編號（階段 3.5 會用標記映射）。
  2. UX 一致性：先問「前端棧 + adapter」；**純 API、無 UI → 整段 UX 層標 N/A 略過**。
- **範例**：UC-01 建立待辦（主流程、標題空白的例外）；狀態機 `OPEN → DONE`；API `POST /todos`、`PATCH /todos/{id}`…；AC-01「標題空白回 400」。
- **DoD**：每功能對應 UC、每 UC 連 BR+AC、狀態機無死狀態、API 涵蓋成功與主要錯誤。
- **交棒**：點名需架構決策處（並發、交易邊界）、效能熱點。

### 階段 3 · 系統設計（SD）→ `docs/03-sd-design.md`

- **做什麼**：決定「**怎麼蓋**」——分層架構、資料/狀態模型與**權威來源**、執行模型與失敗語意、跨切面（認證/錯誤/log）、介面細節、選型取捨。**只做設計，不寫實作碼、不拆任務。**
- **Claude Code 實操**：
  1. 呼叫 **`system-design`** skill（v0.1），逐項回答 **D1~D8** 設計維度清單（清單問「問題」，答案依你的技術棧填）。
  2. ⭐ **D7 必答**：「**你測的 = 你出貨的嗎？落差在哪？**」——例如 todo-api 後端：測試用 H2/SQLite、出貨用 PostgreSQL？那把關級驗收要對真 DB 跑。
  3. 取捨用「2~3 方案 + 推薦」方式記錄。
  4. subagent 約束：只寫 `docs/03`、禁改 `src/`（**可唯讀探索既有碼**）。
- **DoD**：每 API 對應到層與類別、資料模型可由 DDL 建立且權威明確、並發/交易邊界明確、**D7 一致性已評估記錄**、選型偏離預設已說明、灰區標 `【待確認】`。
- **交棒**：點名高風險模組、需先建的共用元件、建議的任務切分點。

### 階段 3.5 · 驗收測試先行 → `tests/...`（初始紅燈）

- **做什麼**：在實作前，把**功能性 AC** 變成**可執行、初始紅燈**的驗收測試骨架＝「**完成定義**」。外環包住 TDD 內環，不取代 TDD。**置於 03 之後、04 之前**（介面契約已定）。
- **Claude Code 實操**：
  1. 選 adapter：**Web/UI → `e2e-from-spec`（Playwright）**；**CLI → 行程級**；**HTTP API（如 todo-api）→ 整合測試**（Spring 用 MockMvc/REST-assured/Testcontainers；Node 用 supertest…）。
  2. **環境前置守衛**：先 `build`、**對出貨產物/執行期等價組態跑**（D7）；web 另需 `npx playwright install` 對齊瀏覽器版本。
  3. ⚠️ **隱性前處理守則（AC-16 教訓）**：行程級/CLI harness 可能對輸入做隱性正規化——**斷言「被測程式實際收到的輸入與被擋的真實理由」，不只結果碼**。
- **DoD**：每條功能性 AC 對一個可執行測試骨架（綁編號、初始紅燈）、可被 CI 收集、跑在執行期等價組態、非功能 AC 已標記路由到階段 6（不混入）。

### 階段 4 · 開發計畫（TL）→ `docs/04-dev-plan.md`

- **做什麼**：把設計拆成「可獨立實作、可驗證、有相依順序」的任務；每任務標 **Consumes/Produces 介面** 與 **驗證方式（測試案例描述）**；訂測試策略與建置/啟動腳本。
- **Claude Code 實操**：
  1. 呼叫 **`writing-plans`** skill。
  2. **高度**：04 維持「任務 + 相依 + 介面 + 每任務驗證方式」，**不逐行複製完整實作**（留階段 5）。例外：演算法核心可放「代表性測試 + 關鍵片段」錨定。
  3. subagent 約束：只寫 `docs/04`、禁改 `src/`。
- **DoD**：每任務可追溯到 SD/SA、皆有驗證方式、相依無循環、有可執行起點、測試策略涵蓋核心 BR。
- **交棒**：點出建議第一個動手的任務、共用基建先後、需特別測的邊界條件。

### 階段 5 · 實作（Dev，採 TDD）→ 程式碼 + `docs/05-impl-log.md`

> **此階段才放開 `src/` 修改。**

- **做什麼**：逐任務 **紅 → 綠 → 重構**；逐一**點亮 3.5 的驗收骨架**（外環全綠＝功能完成）；記錄偏離設計處與新 `【待確認】`。
- **Claude Code 實操**：
  1. 呼叫 **`subagent-driven-development`**（同 session、逐任務派新 implementer + 任務間審查）或 **`executing-plans`**（平行 session、批次 + 檢查點）；implementer 內走 **`test-driven-development`**，web 用 **`playwright-cli`**。
  2. 建議 **worktree 隔離**（`using-git-worktrees`）；派工時**明確指定 model**（機械式照抄用便宜模型、整合/判斷用標準模型）。
  3. 每任務流程：派 implementer → DONE → 產 review package → 派 task reviewer（spec + 品質兩 verdict）→ 有 Critical/Important 才派 fix subagent → 過關才下一任務。
  4. 遵守全域規範：參數化查詢、不空 catch、敏感資訊走環境變數。
- **DoD**：每任務有測試且全綠、可編譯/打包/啟動（有腳本）、無空 catch、敏感資訊未寫死、偏離已記錄。

### 階段 6 · 測試驗收（QA，獨立角色）→ `docs/06-test-report.md`

> **禁改實作碼。**

- **做什麼**：以 AC 為準端對端驗證；AC 對照、覆蓋率、非功能門檻**實測**、缺陷分級、**Go / No-Go**。獨立於 Dev 以降自洽偏誤。
- **Claude Code 實操**：
  1. 呼叫 **`requesting-code-review`** + **`verification-before-completion`**（**先取證再宣稱**，不是「應該會動」）。
  2. 把關級驗收跑在 **build / 出貨產物**。
- **DoD**：每條 AC 有結果、覆蓋率達標、非功能門檻（如 P95 < 300ms）已實測、缺陷分級、阻斷級已處理或明確記錄。

### 階段 6+ · 外部 / 獨立審查（`external-review`，新專案＝高半徑必跑 ≥1）

- **做什麼**：換審查引擎注入獨立性、對抗自洽偏誤；**疊加**於內部 review，不取代。
- **Claude Code 實操**：
  1. 呼叫 **`external-review`** skill；選 adapter——**codex**（語意/設計）、**sonarqube**（靜態/SCA 規則）、human、other-LLM。**高半徑建議並跑語意型(codex)＋規則型(sonar)**。
  2. **runner subagent**（read-only 沙箱）跑 adapter → 原始報告落 `docs/<adapter>-review-<date>.md` → 回傳結構化 findings。
  3. **triage**（`receiving-code-review` 紀律）：逐條核對 `file:line` vs 真實碼，裁定（採納/打折/Phase-scope/延後），產 `docs/<adapter>-review-response.md`。
  4. **外向動作守則**：送碼到第三方需**授權**、read-only、不外洩 secrets/PII、告知耗時/額度。
  5. **Gate 連動**：三方確認（外部提 + 主流程採納 + 屬本階段）之 **Critical/High 未處理 → No-Go**。

---

## 收尾與後續

- **交付**：六階段全綠、`06-test-report` 給 Go → 交付；`index.md` 全部標 ✅。
- **後續迭代（Revision）**：新增小功能就在對應產物末端加 `## Revision YYYY-MM-DD：<功能>` 區塊，重跑受影響的後段階段；新 Phase 則從階段 1 重走一輪、沿用編號慣例。
- **後段發現前段錯**：回上游交付物加 Revision 區塊補（不重寫整份），重跑受影響後段。

---

## 新專案啟動快速檢核清單

```
[ ] Step 0  建 docs/、index.md 看板、專案層 CLAUDE.md（含階段權限邊界）
[ ] Step 0  選定語言 + 建置/啟動腳本（ref-project-structure 對應段落）
[ ] 階段1   brainstorming → 01-project-brief（Scope/BR/NFR，無阻斷待確認）
[ ] 階段2   spec-template → 02-sa-spec（UC/領域/API 契約/AC 編號）
[ ] 階段3   system-design → 03-sd-design（D1~D8，★D7 已評估）
[ ] 階段3.5 驗收骨架（綁 AC 編號、初始紅燈、跑執行期等價組態）
[ ] 階段4   writing-plans → 04-dev-plan（任務+相依+介面+驗證方式）
[ ] 階段5   TDD 逐任務（紅→綠→重構，點亮驗收骨架；此階段才改 src/）
[ ] 階段6   QA：AC 對照/覆蓋/非功能實測/缺陷分級/Go·No-Go（禁改實作碼）
[ ] 階段6+  external-review（高半徑必跑≥1；triage + gate 連動）
[ ] 全程    每步 Handoff＋【待確認】、過 DoD 取證才交棒、更新 index.md
```

---

## 相關文件

| 文件 | 用途 |
|---|---|
| [`00-dev-workflow.md`](00-dev-workflow.md) | 流程總綱（why/what、各階段定義） |
| [`operations-playbook.md`](operations-playbook.md) | 情境化操作（判半徑、三套走法、常見狀況排除） |
| [`ref-project-structure.md`](ref-project-structure.md) | 各語言目錄結構與建置/測試指令 |
| [`index.md`](index.md) | 交付物看板範式 |

---

*本指南對應流程 `00-dev-workflow` v1.1；已固化 skill：`system-design`、`external-review`（皆 v0.1 實驗性）。新專案請依實際影響半徑用 [`operations-playbook.md`](operations-playbook.md) §1 調整走法深度。*

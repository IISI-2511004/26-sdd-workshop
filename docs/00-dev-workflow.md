# 軟體開發階段工作流（AI Coding Agent 執行流程）

> **文件定位**：本文件是貫穿 `01`～`06` 各階段交付物的**總綱（meta）**。
> 描述「以階段化交付物驅動軟體開發」時，每個階段由哪個代理角色執行、讀什麼輸入、做什麼活動、產出哪份編號交付物，以及何時算完成（DoD）。
>
> **適用情境**：以 AI Coding Agent（Codex／GitHub Copilot／Claude Code…）接力推進一個專案，從需求釐清一路到測試交付。
> **版本**：v1.5.2（2026-07-31，外審進度回報與靜默預告）｜v1.5（2026-07-27，多輪外審：07a↔07c 後綴配對、已閉環異家可免同源降級、外審環境前置檢查、階段 4 逐節核對 SD↔任務、AC 上限優先保護錯誤路徑、stop 腳本納入交付物）｜v1.4（2026-07-08，證據強化：外審引擎確認與同源降級、交棒原子 checklist、分支合流語意與 gate ancestor 檢查）｜v1.3（2026-07-05，agent-portable：新增 `agent-guides/` 中立指引與 `AGENTS.md` 共同入口，任何 AI Coding Agent 皆可執行本流程）｜v1.2（2026-07-02，證據簽核修訂）｜v1.1（2026-06-18）｜v1.0 正式版（2026-06-16 定稿）
> **實證狀態**：本流程已完成 **§10 兩個案例**端到端實證（皆 Go 放行）——web/UI 驗證案例（會議室借用系統，產物於 `web-ui/`，見 [`workflow-retrospective-web-ui.md`](../web-ui/docs/workflow-retrospective-web-ui.md)、[`10-validation-web-ui.md`](../web-ui/docs/10-validation-web-ui.md)）＋非 CRUD 驗證案例（銷售交易彙總 ETL CLI，產物於 `non-crud/`，見 [`10-validation-noncrud.md`](../non-crud/docs/10-validation-noncrud.md)）。雙案例 gate PASS（§6）。

---

## 1. 流程總覽

整體採「**單向接力 + 可回溯修訂**」：每個階段以前一階段的交付物為唯一輸入，產出本階段交付物後交棒；若後段發現前段缺漏，以 **Revision 區塊**回頭補（不重寫整份文件）。

| # | 階段 | 代理角色 | 輸入 | 主要交付物 | TDD |
|---|------|---------|------|-----------|-----|
| 1 | 需求釐清 | BA（商業分析） | 使用者想法、口頭需求 | `01-project-brief.md` | — |
| 2 | 系統分析 | SA（系統分析） | `01` | `docs/02-sa-spec.md` | — |
| 3 | 系統設計 | SD／架構師 | `02` | `docs/03-sd-design.md` | — |
| 4 | 開發計畫 | Tech Lead | `03` | `docs/04-dev-plan.md` | — |
| 5 | 實作 | Dev（採 TDD） | `04` | 程式碼 ＋ `docs/05-impl-log.md` | ✅ |
| 6 | 測試驗收 | QA | `04`、`02`、`03`、程式碼 | `docs/06-test-report.md` | ✅ |

### 流程圖

```
使用者想法
   │
   ▼
[1] 需求釐清(BA) ──► 01-project-brief.md
   │
   ▼
[2] 系統分析(SA) ──► 02-sa-spec.md   （UC、領域模型、API 合約、BR、AC）
   │
   ▼
[3] 系統設計(SD) ──► 03-sd-design.md （架構、資料模型 DDL、API 細節、技術選型）
   │
   ▼
[4] 開發計畫(TL) ──► 04-dev-plan.md  （任務拆解、相依排序、測試策略）
   │
   ▼
[5] 實作(Dev/TDD)──► 程式碼 + 05-impl-log.md
   │                  （紅→綠→重構，逐任務）
   ▼
[6] 測試驗收(QA) ──► 06-test-report.md（驗收對照、覆蓋率、缺陷）
   │
   ▼
 交付 / 進入下一個 Revision
```

### 通用原則（套用於每個階段）

- **單一輸入來源**：每階段只讀「上一份交付物」，避免散落的口頭資訊污染。
- **明確假設**：交付物未明定處標記 **【待確認】**，禁止暗中假設後直接往下做（呼應 Karpathy 原則 1）。
- **精確異動**：後段補前段時用 Revision 區塊追加，不動既有已驗證內容。
- **可驗證的 DoD**：每階段都有「能機械化檢查」的完成準則，達標才交棒。
- **交棒提示（Handoff Notes）**：每份交付物結尾，向下一棒點出重點與陷阱。
- **版控前置（v1.2）**：git repository 必須存在且可 commit，否則階段 1 不得開始。
- **證據簽核（v1.2）**：任何 gate 的「完成」宣稱必須引用可查證 artifact（commit、tag、外部複審檔、量測數據），禁止自我宣稱。
- **Karpathy 四大原則（v1.5.3）**：先思考後動手／簡約優先／精確異動／目標導向執行——為**專案層級規範**（全文與階段對照見 [`ref-coding-principles.md`](ref-coding-principles.md)），不依賴任何全域設定，所有 agent 一體適用。

### 階段 tag 與 commit 規則（v1.2）

| 時點 | 動作 |
|------|------|
| 階段 1~4 交付物完成 | commit + tag `stage-N`（N=1..4） |
| 階段 3.5 驗收骨架紅燈證據產出 | commit + tag `stage-3.5-red` |
| 階段 5 每任務 Tnn 完成 | commit（格式 `feat: Tnn <描述>`；紅／綠可拆兩個 commit） |
| 階段 5 全任務完成 | tag `stage-5` |
| 階段 6 GO 簽核 | tag `stage-6-go` |

交棒前執行 `scripts/check-stage-gate.ps1 -Stage <N>` 作機械化檢查（驗證本階段 tag 存在**且為 HEAD 祖先**（v1.4）；階段 5 另驗 impl-log commit 欄非空；階段 6 另驗外審複審檔與 07a 審查引擎聲明（v1.4），並**逐份比對 07a↔07c 的後綴配對**、已閉環的異家外審可免除同源降級標示（v1.5），見 §6.5）。檢查未過**不得交棒**。

### 交棒條件（v1.4，權威定義）

每階段皆同，**缺一即該階段未完成**：

0. 若於分支／worktree 作業：先合回主線，再執行以下步驟。
1. 交付物檔案已寫入對應位置。
2. `git commit`——僅含本階段之交付物與看板／紀錄檔。
3. 打上本階段 tag。**tag 即該階段最終狀態**：若 tag 後需補改本階段文件，刪除舊 tag、補 commit 後重打。
4. 執行 `scripts/check-stage-gate.ps1 -Stage <N>`，結果為 PASS（exit 0）。
5. 看板 `docs/index.md` 該階段標記 ✅。

### 分支與合流（v1.4）

- **允許**以分支／worktree 進行階段作業（隔離未完成的工作區是良好實踐）。
- **合流條件**：階段 tag 必須指向主線可達的 commit——分支作業者於打 tag 前先合回主線（交棒條件第 0 條）；gate 以 `git merge-base --is-ancestor <tag> HEAD` 驗證。
- **界定**：ancestor 檢查解決「tag 打在未合流分支」；「tag 後又改本階段文件」該檢查無法偵測（tag 仍為祖先），由交棒條件第 3 條的重打 tag 規則約束。
- **Revision 回寫**早期階段文件（如階段 6 偏離回寫 SD）**不需**重打早期階段 tag——原簽核點不變，回寫以偏離記錄與「實作現況」註記留痕。

---

## 2. 各階段定義

每個階段以固定六要素描述：**目的 / 輸入 / 代理活動 / 產出物範本骨架 / 完成準則(DoD) / 交棒提示**。

---

### 階段 1：需求釐清（BA）

- **目的**：把模糊的使用者想法收斂成可分析的需求 brief，界定範圍與業務規則。
- **輸入**：使用者口頭/文字想法。
- **代理活動**
  1. 釐清專案目標、使用者角色、功能範圍（In/Out of Scope）。
  2. 整理業務規則（BR）、領域名詞、非功能需求。
  3. 標出 Phase 切分與成功指標。
  4. 需求不明確處主動提問，不自行假設。

- **產出物骨架** — `01-project-brief.md`
  ```markdown
  # Project Brief
  ## 專案名稱
  ## 背景與目標
  ## 使用者角色            （表格：角色 / 描述 / 主要操作）
  ## 功能範圍
     ### In Scope（Phase 1 MVP）
     ### Out of Scope（明確排除）
  ## 業務規則              （BR-01, BR-02, ...）
  ## 非功能需求            （效能 / 安全 / 資料庫 / 部署）
  ## 時程與 Phase
  ## 成功指標
  ## Handoff Notes（給 SA 的重點提示）
  ```

- **完成準則（DoD）**
  - [ ] In/Out of Scope 各至少明列項目，無模糊地帶。
  - [ ] 每條業務規則有唯一編號（BR-xx）。
  - [ ] 非功能需求量化（如「API < 500ms」）。
  - [ ] 無未解決的 **【待確認】** 阻斷項。
  - [ ] 交付物已 commit，tag `stage-1` 已建立（`check-stage-gate.ps1 -Stage 1`）。（v1.2）

- **交棒提示**：點名需 SA 深入的業務規則、技術整合點、易誤解的名詞定義。

---

### 階段 2：系統分析（SA）

- **目的**：把需求展開為可供設計與開發的使用案例、領域模型、API 合約與驗收條件。
- **輸入**：`01-project-brief.md`。
- **代理活動**
  1. 撰寫使用案例（UC，含主要/例外流程）。
  2. 建立領域模型與狀態流轉（如 PENDING→APPROVED）。
  3. 定義 API 合約（路徑、請求/回應、錯誤碼）。
  4. 補強並編號業務規則，撰寫驗收條件（AC）。
  5. Brief 未明定處標 **【待確認】** 並提出假設。

- **產出物骨架** — `docs/02-sa-spec.md`
  ```markdown
  # 系統分析規格書（SA Spec）
  ## 1. 文件資訊        （版本 / 階段 / 基礎來源 / 涵蓋範圍）
  ## 2. 系統概述        （目標 / 角色 / In-Out Scope）
  ## 3. 使用案例        （UC-01 ~ UC-nn：參與者/前置/主流程/例外/關聯 BR）
  ## 4. 領域與資料模型  （實體、關係、狀態機、天數/額度等計算規則）
  ## 5. API 合約        （endpoint 一覽、請求/回應、錯誤碼）
  ## 6. 業務規則        （BR 對照表）
  ## 7. 驗收條件（AC）  （對應 UC，可測試的條件；量測型 AC 必附「量測方法宣告」：指標、樣本數、暖機、併發模型、環境，v1.2）
  ## 8. 待確認事項
  ## Handoff Notes（給 SD 的重點提示）
  ```

- **完成準則（DoD）**
  - [ ] 每個 In-Scope 功能至少對應一個 UC。
  - [ ] 每個 UC 關聯到至少一條 BR 與一條 AC。
  - [ ] API 合約涵蓋成功與主要錯誤情境。
  - [ ] 狀態流轉圖/表完整且無死狀態。
  - [ ] 交付物已 commit，tag `stage-2` 已建立（`check-stage-gate.ps1 -Stage 2`）。（v1.2）

- **交棒提示**：點名需架構決策處（並發、交易邊界）、資料模型擴充點、效能熱點。

---

### 階段 3：系統設計（SD／架構）

- **目的**：決定「怎麼蓋」——架構分層、資料模型 DDL、API 實作細節、技術選型與跨切面（安全、交易、錯誤處理）。
- **輸入**：`docs/02-sa-spec.md`。
- **代理活動**
  1. 定義分層架構與模組邊界（Controller / Service / Repository 等）。
  2. 將領域模型落為資料庫 schema（DDL、索引、migration 規劃）。
  3. 細化 API（DTO、驗證、狀態碼、例外對應）。
  4. 設計跨切面：認證授權、交易與並發控制、錯誤處理與 log。
  5. 確認技術選型（依全域偏好：Java/Spring Boot 為預設）。

- **產出物骨架** — `docs/03-sd-design.md`
  ```markdown
  # 系統設計書（SD Design）
  ## 1. 文件資訊
  ## 2. 架構總覽        （分層圖、模組邊界、套件結構）
  ## 3. 資料模型        （ER 圖、DDL、索引、Flyway migration 規劃）
  ## 4. API 設計        （每端點：DTO、驗證規則、狀態碼、例外對應）
  ## 5. 跨切面設計      （認證授權 / 交易與並發 / 錯誤處理與 log）
  ## 6. 技術選型與相依  （框架、函式庫、版本）
  ## 7. 設計權衡        （方案比較與選擇理由）
  ## Handoff Notes（給 Tech Lead 的重點提示）
  ```

- **完成準則（DoD）**
  - [ ] 每個 API 合約對應到具體的層與類別職責。
  - [ ] 資料模型可由 DDL 直接建立，外鍵/索引明確。
  - [ ] 並發與交易邊界（如額度扣減）有明確設計。
  - [ ] 技術選型若偏離全域預設，已標註並說明理由。
  - [ ] 交付物已 commit，tag `stage-3` 已建立（`check-stage-gate.ps1 -Stage 3`）。（v1.2）

- **交棒提示**：點名實作風險高的模組、需先建立的共用元件、建議的任務切分點。

---

### 階段 4：開發計畫（Tech Lead）

- **目的**：把設計拆成「可獨立實作、可驗證、有相依順序」的任務清單，並訂定測試策略。
- **輸入**：`docs/03-sd-design.md`。
- **代理活動**
  1. 將設計拆解為任務（每個任務小而有單一目的）。
  2. 標記任務相依與建議執行順序。
  3. 為每個任務定義「驗證方式」（對應測試）。
  4. 訂定 TDD 測試策略與覆蓋率目標。
  5. 規劃編譯、打包、啟動腳本（呼應全域：專案須有啟動程序）。

- **產出物骨架** — `docs/04-dev-plan.md`
  ```markdown
  # 開發計畫（Dev Plan）
  ## 1. 文件資訊
  ## 2. 任務清單
     | 任務ID | 描述 | 相依 | 對應UC/BR | 驗證方式(測試) | 預估 |
  ## 3. 執行順序        （相依拓樸 / 里程碑）
  ## 4. 測試策略        （TDD 範圍、單元/整合、覆蓋率目標）
  ## 5. 建置與執行      （編譯 / 打包 / 啟動腳本規劃）
  ## 6. 風險與緩解
  ## Handoff Notes（給 Dev 的重點提示）
  ```

- **完成準則（DoD）**
  - [ ] 每個任務可追溯到 SD 的某段設計與 SA 的 UC/BR。
  - [ ] 每個任務都有明確「驗證方式」。
  - [ ] 任務相依無循環，存在可執行的起點。
  - [ ] 測試策略涵蓋核心業務規則。
  - [ ] 交付物已 commit，tag `stage-4` 已建立（`check-stage-gate.ps1 -Stage 4`）。（v1.2）

- **交棒提示**：點出建議第一個動手的任務、共用基礎設施先後、需特別測的邊界條件。

---

### 階段 5：實作（Dev，採 TDD）

- **目的**：依計畫逐任務以 TDD 完成實作——先寫失敗測試，再寫最小實作通過，最後重構。
- **輸入**：`docs/04-dev-plan.md`（及上游交付物）。
- **專案結構**：依實際語言，遵循 [`ref-project-structure.md`](ref-project-structure.md) 對應段落的目錄慣例（流程正文不綁定特定語言；預設 Java/Spring Boot，採用其他語言前先確認）。
- **代理活動**（每個任務循環）
  1. **紅**：依任務「驗證方式」寫出會失敗的測試。
  2. **綠**：寫最小程式碼讓測試通過。
  3. **重構**：在測試保護下清理，維持綠燈。
  4. 記錄完成的任務、偏離設計處、新增的 **【待確認】**。**（v1.2）偏離就地記錄**：實作與 SD/Plan 不符（檔案清單、模組結構、技術選型）時，**同一 commit** 必須包含 `05-impl-log` 偏離章節更新（偏離點／理由／影響／是否需回寫 SD）。
  5. 遵守全域規範：參數化查詢、不空 catch、敏感資訊走環境變數。

- **產出物**：程式碼 ＋ `docs/05-impl-log.md`
  ```markdown
  # 實作紀錄（Implementation Log）
  ## 1. 完成任務對照     （任務ID / 狀態 / 對應測試 / 對應 commit）
  ## 2. 與設計的偏離     （偏離點 / 理由 / 影響 / 是否需回寫 SD；與對應任務同 commit，v1.2）
  ## 3. 新增待確認事項
  ## 4. 建置與執行驗證   （compile / test / 啟動 是否通過）
  ## Handoff Notes（給 QA 的重點提示）
  ```

- **完成準則（DoD）**
  - [ ] 每個任務都有對應測試且全綠。
  - [ ] 專案可編譯、打包、啟動（有腳本）。
  - [ ] 無空的 catch；敏感資訊未寫死於程式碼。
  - [ ] 偏離設計處已記錄，非暗中變更。
  - [ ] 每任務一 commit（`feat: Tnn <描述>`），`05-impl-log` 任務對照表 commit 欄**必填**；全任務完成後 tag `stage-5`（`check-stage-gate.ps1 -Stage 5`）。（v1.2）

- **交棒提示**：點出未覆蓋的情境、已知技術債、需 QA 重點驗收的功能。

---

### 階段 6：測試驗收（QA）

- **目的**：以驗收條件為準，端對端驗證系統行為，產出可追溯的測試報告。
- **輸入**：`docs/04-dev-plan.md`、`docs/02-sa-spec.md`（AC）、`docs/03-sd-design.md`（合規對照，v1.2）、程式碼。
- **代理活動**
  1. 依 SA 的驗收條件（AC）逐項驗證。
  2. 跑單元/整合測試，蒐集覆蓋率。
  3. 驗證非功能需求（如效能門檻）。**（v1.2）逐指標判定**：量測型 AC 內每個指標各自判定 `PASS`／`FAIL`／`NOT_MEASURED`；任一指標 `NOT_MEASURED` → 整條 AC 記 `PARTIAL`，**不得記 `PASS`**。
  4. 記錄缺陷，分級並回報；必要時開 Revision 回上游。

- **產出物骨架** — `docs/06-test-report.md`
  ```markdown
  # 測試報告（Test Report）
  ## 1. 文件資訊
  ## 2. 驗收對照表       | AC編號 | 對應UC | 測試方式 | 結果(Pass/Fail) | 備註 |
  ## 3. 測試覆蓋率       （單元/整合、數值）
  ## 4. 非功能驗證       （效能/安全門檻是否達標）
  ## 5. 缺陷清單         | 缺陷ID | 嚴重度 | 描述 | 狀態 |
  ## 5a. SD 合規對照表（v1.2）
     | SD 節（D1~D8） | 判定（符合/偏離/未實作） | 證據／偏離紀錄連結 |
     （任一「偏離」必須連結到 05 偏離紀錄或 decisions.md，無連結 → No-Go）
  ## 6. 結論與放行建議
  ## Handoff Notes（給下一個 Revision / 維運的提示）
  ```

- **完成準則（DoD）**
  - [ ] 每條 AC 都有對應的驗證結果。
  - [ ] 覆蓋率達計畫設定目標。
  - [ ] 非功能門檻（如 P95 < 500ms）已實測。
  - [ ] 缺陷皆分級，阻斷級缺陷已處理或明確記錄。
  - [ ] SD 合規對照表（D1~D8）完成，任一「偏離」均連結到 05 偏離紀錄或 decisions.md；無連結 → No-Go。（v1.2）
  - [ ] GO 簽核後 tag `stage-6-go`（`check-stage-gate.ps1 -Stage 6`）。（v1.2）

- **交棒提示**：總結未竟事項，標示應納入下一 Phase / Revision 的項目。

---

## 3. 代理執行建議（通用）＋ Claude Code 對照（v1.3 中立化）

> 本節為流程的**執行面補述**，適用任何 AI Coding Agent（Codex／GitHub Copilot／Claude Code…）。
> **通用原則**：
> 1. **權限最小化**：各階段權限邊界（1~4 只寫 `docs/`、5 才可改 `src/`、6 禁改實作碼）必須寫進每次派工的任務指示，不依賴 agent 預設行為。
> 2. **指引先行**：每階段開始前，先讀 `docs/agent-guides/` 對應指引（對照見 §6.1）。
> 3. **探索與實作分離**：大範圍掃檔用唯讀模式，避免污染主流程上下文。
>
> 下表為 **Claude Code 用戶**的 agent type 對照（其他 agent 依上述通用原則自行對應）。
> 原文脈絡：當以 Claude Code subagent 接力推進時，建議各階段使用的 agent type 與工具權限——需要產出文件的階段（1~4）採全工具型代理（`general-purpose`／`claude`，內建 `Plan`/`Explore` 為唯讀、無法寫檔），但以**任務指示**限定其「只准寫 `docs/`、禁止修改 `src/`」；實作與測試階段才放開對程式碼的修改。

| 階段 | 建議 agent type | 工具權限 | 範圍約束（寫進任務指示） | 隔離 |
|------|----------------|---------|------------------------|------|
| 1 需求釐清 | `general-purpose`（或 brainstorming 流程） | 全工具 | 僅寫 `docs/01`，禁改 `src/` | — |
| 2 系統分析 | `general-purpose` | 全工具 | 僅寫 `docs/02`，禁改 `src/` | — |
| 3 系統設計 | `general-purpose` | 全工具 | 僅寫 `docs/03`，禁改 `src/`；可唯讀探索既有碼 | — |
| 4 開發計畫 | `general-purpose` | 全工具 | 僅寫 `docs/04`，禁改 `src/` | — |
| 5 實作（TDD） | `general-purpose`（或 `claude`） | 全工具（Read/Edit/Write/Bash） | 可改 `src/` 與測試；紅→綠→重構 | 建議 worktree |
| 6 測試驗收 | `general-purpose` | 全工具 | 跑測試與覆蓋率、產出 `06`；**禁改實作碼** | — |

- **為何不用 `Plan`/`Explore`**：內建 `Plan`/`Explore` 雖偏向規劃/探索，但**沒有 Write 權限、無法落檔**。階段 3、4 需「一手規劃、一手寫出 `03`/`04`」，故採全工具的 `general-purpose`，再以任務指示維持紀律。
- **探索輔助**：任何階段需要大範圍掃檔但只要結論時，可另派 `Explore` 唯讀代理，避免污染主流程上下文。
- **接力方式**：以「上一份交付物路徑」作為下一棒 subagent 的唯一輸入指引，搭配該交付物的 Handoff Notes。
- **約束落地**：「只准寫 `docs/`、禁改 `src/`」屬**階段限定**，寫在派工的 subagent 任務指示裡；若要硬擋，再評估 `.claude/settings.json` 的 deny 規則（需設計成不誤擋階段 5）。此邊界亦記於專案 `CLAUDE.md`。

---

## 4. Revision（後續迭代／修訂）機制

既有 `01-project-brief.md` 已示範以 **Revision 區塊**追加增量需求（如 2026-04-16 主管部門查詢）。後續迭代沿用同一套流程：

- **小增量**：在對應交付物末端追加 `## Revision YYYY-MM-DD：<功能名>` 區塊，重跑受影響的後段階段。
- **新功能/Phase**：從階段 1 重新走一輪，但沿用既有編號與命名慣例。
- **回溯修訂**：後段發現前段缺漏時，回到該交付物加 Revision，不重寫整份文件（呼應「精確異動」原則）。

---

## 5. 相關文件

| 文件 | 用途 |
|------|------|
| [`index.md`](index.md) | 交付物看板：各階段狀態總覽 |
| [`ref-project-structure.md`](ref-project-structure.md) | 階段 5 專案結構慣例（依語言可切換） |
| [`ref-coding-principles.md`](ref-coding-principles.md) | 程式開發四大原則（Karpathy；專案層級規範＋階段對照）（v1.5.3） |
| [`agent-guides/README.md`](agent-guides/README.md) | 各階段中立執行指引索引（v1.3，所有 AI Agent 適用；入口見專案根 `AGENTS.md`） |
| [`../refactor/pipeline-integration-spec.md`](../refactor/pipeline-integration-spec.md) | 六階段 × skills 整併規格（驅動引擎層/驗收先行步之完整出處） |

---

## 6. 驅動引擎層（skill ↔ 編號產物）與接縫規格（v1.1，§10 gate 後併入）

> 本節為 **§3 subagent 設定表的並列層**：把「行為導向的 skills」對應到「六階段的編號產物」，作為以 skill 驅動六階段時的執行引擎。出處＝`refactor/pipeline-integration-spec.md` 附錄 C；經 §10 **web/UI 驗證案例 + 非 CRUD 驗證案例**兩個案例 gate PASS 後併入。

### 6.1 驅動引擎層對照（C.1）

| 階段 | 中立指引（v1.3，所有 agent） | Claude 加速 skill | 對應之編號產物 | 備註 |
|------|------------------------------|-------------------|---------------|------|
| 1 BA | `agent-guides/stage1-brief.md` | `brainstorming` | `01-project-brief`（9 區塊） | 以 9 區塊覆蓋 skill 預設 design doc 路徑 |
| 2 SA | `agent-guides/stage2-sa-spec.md` | `spec-template` | `02-sa-spec` | FR/AC 編號 + UC/領域/介面契約；UX 一致性層見 §6.2 |
| 3 SD | `agent-guides/stage3-sd-design.md` | **`system-design`（v0.1）** | `03-sd-design` | 已固化 skill；D1~D8，D2/D3 型態中立、D7 為核心 |
| 3.5 驗收先行 | `agent-guides/stage35-acceptance.md` | `e2e-from-spec`(web) ／ **步驟規格(其他 adapter)** | `tests/e2e/*`（web）或 `tests/acceptance/*`（CLI/API） | **binding-agnostic 版暫緩固化**（附錄 B.8）；CLI＝行程級、API＝整合測試 |
| 4 TL | `agent-guides/stage4-dev-plan.md` | `writing-plans` | `04-dev-plan` | 高度見 §6.3 |
| 5 Dev | `agent-guides/stage5-tdd-impl.md` | `test-driven-development`＋`subagent-driven-development` | 程式碼 + `05-impl-log` | 點亮 3.5 驗收骨架 |
| 6 QA | `agent-guides/stage6-qa-review.md` | `requesting-code-review`＋`verification-before-completion`＋`external-review` | `06-test-report` | verification 為**每步 DoD 共通行為**，非僅階段 6 |

> **產物對應契約**：skill 預設輸出路徑與六階段編號產物不同時，**以專案流程覆蓋預設**，落到編號產物且含該階段 DoD 要素 + Handoff + 待確認。**驗收骨架以 AC 標題的 `[FR-xx]`/`[AC-xx]` 標記映射、不依區段位置**（故 spec 用 §3/§8 亦可）。**（v1.3）中立指引與 skill 同源；內容出入時以中立指引（`agent-guides/`）為權威。**

### 6.2 spec-template 的 UX 一致性層抽象化（C.2 + C.5）

UX 一致性須拆**概念層（跨棧不變、必訪談：新增/更新/刪除成功提示、後端錯誤提示、業務錯誤 inline 紅字、必填前端攔截、字數計數、批次/匯入結果）+ adapter 層（棧 specific：primevue/vanilla/react…）**。訪談先問「前端棧 + adapter」再填具體值。**新增「無 UI / CLI / 管線」型態＝整段 UX 層標 N/A 並略過**（非 CRUD 驗證案例教訓）。

### 6.3 writing-plans ↔ 04 的高度（C.3）

04 維持「**任務 + 相依 + Consumes/Produces 介面 + 每任務驗證方式（測試案例描述）**」高度，**不逐行複製完整實作**；完整 TDD 代碼於階段 5 產生。**例外**：演算法核心/易誤解處可放「代表性測試 + 關鍵片段」錨定。

### 6.4 驗收環境前置與「隱性前處理」守則（C.4 + C.6）

- **環境前置守衛**：驗收前先確保執行期等價組態就緒（web：`playwright install` 對齊瀏覽器版本 + `build`；CLI/後端：先 `build`，**對出貨產物跑**）。
- **隱性前處理守則（C.6，AC-16 教訓）**：行程級/CLI 驗收的 harness 自身可能在執行前對輸入做隱性正規化（如 `path.join` 吃掉 `..`），使被測程式收到與意圖不符的輸入、甚至以錯誤理由偶然通過。**守則：斷言「被測程式實際收到的輸入與被擋的真實理由」，而非僅斷言結果碼；構造邊界輸入避免用會預正規化的 API。** 此為 **D7 在測試工具層的延伸**。

### 6.5 外部審查複審閉環（v1.2）

外部審查（`external-review` skill）在六階段專案的落檔與閉環規則：

- **三分檔**：`docs/07a-review-raw.md`（外部 adapter 初審原文，唯讀）→ `docs/07b-response.md`（己方 triage 裁定與修正紀錄）→ `docs/07c-reverify.md`（外部 adapter 複審產出，唯讀）。多 adapter 時可加後綴（如 `07a-review-raw-codex.md`），字首固定。
- **複審閉環**：Critical／Important findings 修正後，**必須**回送**同一 adapter** 複審「修正 diff + 受影響檔案」，複審結果存 `07c`。每個 finding 的修正對應**獨立 commit**（與階段 tag 規則咬合，複審時 diff 可精確圈定）。
- **範圍規則**：Medium 以下可內部驗證豁免，但需在 `06-test-report` 標明「豁免＋理由」。
- **證據簽核**：`06-test-report` 簽核表的外部審查欄位**只准填 `07c` 檔案路徑**；`check-stage-gate.ps1 -Stage 6` 驗證——`07a` 存在且含 Critical/Important 時，`07c` 缺檔 → **禁止 GO**。
- **審查引擎確認（v1.4）**：進入外審前，**須向使用者確認**執行單位——引擎名稱與版本、與實作 agent 是否同源、傳遞方式（人工貼送／CLI／CI）；未確認**不得產出 `07a`**。確認結果記入 `07a`「審查引擎聲明」區塊（引擎／同源與否／執行模式／使用者確認），gate 驗證該區塊存在。同源定義：與實作 agent 為同一模型／同一供應商之代理系統（含隔離子代理、同 CLI 換 session）；不同供應商模型、獨立靜態分析工具為異家。
- **同源留痕降級（v1.4，判定於 v1.5 修訂）**：容許經使用者確認的同源外審，但其 GO 簽核必須於 `06-test-report` 帶「GO（同源外審）」降級標示（gate 驗證），實質含義：**此簽核未經不同源引擎驗證**——同源複審無法識破自身的虛構證據（v1.3 dogfood run #1 實證）。隔離子代理可作外審前的前置自查，其產出不得逕作 `07a` 正式外審來源。
  **v1.5 修訂**：降級標示僅在「**沒有任何已閉環的異家外審**」時要求。「已閉環」＝該異家 `07a` 無阻斷級 findings，或有對應後綴的 `07c`。原規則假設「只有一輪外審」，在異家輪完成後仍強制降級標示，會迫使報告寫下不符事實的結論。
- **多輪外審的複審配對（v1.5）**：`07a-review-raw-<engine>.md` 的複審檔必須是 `07c-reverify-<engine>.md`，gate **逐份比對**。原規則只檢查「`docs/` 下有沒有任何 `07c`」，多引擎時前一輪的 `07c` 會讓後一輪的 findings 免於複審而仍然 PASS。
- **外審環境前置檢查（v1.5）**：進入外審前先**實跑一個最小命令**確認引擎能否執行程式。「引擎不能執行程式」與「呼叫到錯誤的執行檔」症狀完全相同，誤判會讓整輪外審白跑並在文件留下錯誤結論。若確認不能執行，才改用靜態閱讀模式，並在 `07a` 如實記載為**環境限制**。
- **高半徑直接採異家（v1.5 實證）**：同源與異家的 findings 可能**零重疊**——同源能換「觀察方式」（改成實際執行、注入故障），換不了「視角」。先做同源再補異家只會多花一輪才發現真問題。
- **進度回報與靜默預告（v1.5.2）**：外審含數個「主流程無法輸出」的長靜默段（派 runner 跑外部引擎、等待複審回收）。使用者無從判斷任務是否仍在進行時，會誤判停擺而中斷——而中斷點多半落在「runner 已送出、結果尚未落檔」的區間，該輪外審整個白跑且不留痕跡。規則：①**靜默前預告**——進入任何預期無輸出的長動作前，先說明做什麼／預估耗時／期間不會有畫面／請勿中斷；②**里程碑回報**——引擎確認與環境前置檢查完成、runner 派出、findings 取回（筆數與嚴重度分布）、triage 進度、複審送出、複審回收與 gate 結果，各輸出一則簡短狀態；③**逾時據實說**——超過預估仍未完成時主動說明現況與後續處置（續等／改靜態閱讀／中止），不得靜默延長。此為**溝通義務**，不是選配禮貌：靜默的成本由使用者承擔。

---

*本文件為 **v1.5.2**（2026-07-31）。v1.0 正式版（2026-06-16 定稿）經一次端到端實證（web/UI 驗證案例，見 `web-ui/docs/workflow-retrospective-web-ui.md`）；v1.1 於 §10 **web/UI + 非 CRUD 兩個案例 gate PASS** 後，併入附錄 C 接縫規格與驅動引擎層（§6），並固化 `system-design` skill（驗收先行步暫緩固化）。*

*v1.5.2（2026-07-31）依實跑經驗修訂：外審過程未定期說明進行狀態，使用者無從判斷任務是否仍在進行，因而中斷了實際仍在跑的外審。修訂項：§6.5 新增**進度回報與靜默預告**（靜默前預告、里程碑回報、逾時據實說），並同步 `agent-guides/stage6-qa-review.md` 與 `external-review` skill。*

*v1.5（2026-07-27）依 `personal_schedule_claude5_20260726` 端到端實證修訂：該案例跑完六階段後做了兩輪外審（輪 1 同源、輪 2 異家 Codex），**findings 零重疊**，且兩次都在「AC 6/6、測試全綠、NFR 達標」的狀態下判出 No-Go。修訂項：①多輪外審的 07a↔07c 後綴配對與同源降級判定（§6.5＋gate 兩實作同步）②外審環境前置檢查 ③階段 4 收尾逐節核對 SD↔任務 ④AC 上限時優先保護錯誤路徑 ⑤stop 腳本納入交付物要求。*

*版本沿革：v0.1 初版六階段 → v0.2 納入專案結構附錄、看板、subagent 設定 → v0.3 subagent 設定改做法 2 → **v1.0 經 web/UI 驗證案例實證定稿** → **v1.1 經非 CRUD 案例驗證、雙案例 gate PASS，併入附錄 C/驅動引擎層、固化 system-design** → **v1.2（2026-07-02）依 todo API 案例缺漏分析（`docs/research/six-stage-workflow-gap-analysis-20260702.html`）修訂：宣稱改證據簽核——版控前置與階段 tag、偏離就地記錄＋SD 合規對照 gate、外審三分檔與同 adapter 複審閉環（§6.5）、NFR 量測方法宣告與逐指標判定；新增 `scripts/check-stage-gate.ps1` 交棒硬擋** → **v1.3（2026-07-05）agent-portable：抽出 `agent-guides/` 中立指引、新增 `AGENTS.md` 共同入口與薄配接層（CLAUDE.md／copilot-instructions.md），§3 中立化、§6.1 加中立指引欄** → **v1.4（2026-07-08）依 v1.3 dogfood run #1（docs/research/six-stage-workflow-v13-dogfood-run1-20260708.html）修訂：外審引擎確認與同源留痕降級（§6.5＋gate 硬檢查）、交棒條件原子 checklist（§1）、分支/合流語意與 gate ancestor 檢查（§1）**。*

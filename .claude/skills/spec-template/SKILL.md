---
name: spec-template
description: >
  當使用者提出新功能需求、系統變更，或 brainstorming 完成後需要整理出
  標準化 spec、釐清需求與驗收條件時觸發。
user-invocable: true
disable-model-invocation: false
allowed-tools: Read Write Bash(mkdir:*) Bash(date:*)
argument-hint: [主題名稱]
---

# Spec Template — 引導式需求訪談

根據分階段收斂的方式，引導使用者完成需求分析，產出標準化的 spec 文件。

## 行為規則

- 一次只問一個問題
- 選擇題優先，開放題為輔
- 不自行假設需求，不明確就追問
- 訪談語言使用繁體中文（台灣用語）
- 完成後不自動銜接下一個 skill，交由使用者決定

## 階段一：全貌探索

用 2-3 個開放問題，快速掌握需求全貌：

1. **核心問題**：「你要做什麼？解決什麼問題？」
   - 抓出：概述 (Overview)、背景 (Background)、目標 (Goals)
2. **使用情境**：「預期的使用者是誰？主要使用情境是什麼？」
   - 抓出：功能需求 (Functional Requirements) 方向
3. **邊界釐清**：「有沒有明確不做的事？或已知的限制？」
   - 抓出：非目標 (Non-Goals)、非功能需求 (Non-Functional Requirements)

### 特殊情境

- 若使用者透過 `$ARGUMENTS` 帶入主題名稱，以此作為起點，讓第一題更聚焦
- 若從 brainstorming 銜接過來，沿用已有上下文，跳過已涵蓋的問題
- 若使用者說「跟上次類似」，請使用者指定參考的 spec 路徑，讀取後僅針對差異提問

## 階段二：區段補齊

掃描階段一的對話內容，判斷以下 12 個區段中哪些資訊不足，只針對不足的區段補問：

1. 概述 (Overview)
2. 背景 (Background)
3. 目標 (Goals)
4. 非目標 (Non-Goals)
5. 功能需求 (Functional Requirements)
6. 非功能需求 (Non-Functional Requirements)
7. 技術方案 (Technical Approach)
8. 資料模型 (Data Model) — 先判斷是否適用，不適用則跳過
9. API 規格 (API Specification) — 先判斷是否適用，不適用則跳過
10. 驗收條件 (Acceptance Criteria)
11. 風險與未決事項 (Risks & Open Questions)
12. 參考資料 (References)

### 補問原則

- 每次一個問題，聚焦單一區段
- 優先用選擇題縮小範圍
- 資料模型與 API 規格先確認適用性，不適用直接標註 N/A
- 驗收條件引導使用者用具體情境描述，由 Claude 轉換為 Given/When/Then 格式
- 每條驗收條件都要標註其驗證的功能需求編號（如 `AC-01 [FR-03]`），供 e2e-from-spec 還原 FR→AC 歸屬；一條 AC 對應多個 FR 時可寫 `[FR-03, FR-05]`，無法對應任何 FR 時標 `[FR-?]`

### 必訪談項目（UX 一致性）

下列題目屬於跨需求的一致性要求，若 spec 涉及任何「資料 CRUD」流程，**必須**逐題確認。

**i18n 權威來源確認（逐題訪談前先問一次）**：詢問使用者「請提供 i18n 訊息檔的位置或檔案（例如 `frontend/src/i18n/zh-TW.json`）」：
- **有提供** → 讀取該來源，以其中實際存在的 key 為準；若與 `references/ux-consistency.md` 不一致，提醒使用者並建議同步該檔（更新表格值、「權威來源」欄與「上次同步」日期）。
- **未提供** → 採用**預設方式**：以本 skill 目錄下 `references/ux-consistency.md` 的現行值表格為準，並在 spec §12 參考資料註明「i18n key 採 ux-consistency.md 預設值（未經權威來源確認）」。

**具體的 i18n key、業務錯誤碼、CSS 範式與參考路徑屬易變值，一律以本 skill 目錄下的 `references/ux-consistency.md` 為預設現行值**——訪談前先讀取該檔，將其中的現行值作為各題預設值提供給使用者。

- [ ] **新增成功**：是否需要顯示成功提示（CustomToast）？若否，需要其他成功提示嗎？
- [ ] **編輯／更新成功**：是否需要顯示成功提示？
- [ ] **刪除成功**：是否需要顯示成功提示？
- [ ] **後端錯誤（非業務錯誤）**：失敗時是否一律以 CustomToast 顯示？或需要彈系統錯誤對話框？
- [ ] **業務錯誤（如名稱重複）**：是否要在對應欄位（InputText）下方紅字提示？是否同時要 CustomToast？
- [ ] **必填欄位驗證**：前端是否要先攔截並顯示紅字提示？或一律送出由後端驗證後以 Toast 顯示？
- [ ] **InputText 字數計數器**：可輸入的 `InputText` / `Textarea` 是否需要在右下角顯示「目前長度 / 上限長度」（如 `12/100`）？（規範與範式見參考檔）
- [ ] **匯入 / 批次操作結果訊息格式**：成功 Toast 是否採用統一格式？若需詳列失敗列（row / 欄位 / 原因），是否以獨立 Dialog 呈現？（格式見參考檔）

訪談結果記入 spec §5 對應 FR 或 §6 NFR；填入時採用 `references/ux-consistency.md` 的現行 i18n key／格式（例如：「FR-XX：新增成功顯示 `t-add-f-success` Toast」）。

## 階段三：整理產出

訪談資訊充足後，執行以下步驟：

1. 讀取本 skill 目錄下的 `template.md` 取得標準格式
2. 若 spec 涉及 CRUD，讀取本 skill 目錄下的 `references/ux-consistency.md`，§5.x 的 i18n key／CSS 範式／格式一律以該檔現行值填入
3. 將訪談結果填入各區段
4. 驗收條件統一使用 Given/When/Then 格式
5. 功能需求編號 FR-01、FR-02...，非功能需求編號 NFR-01...，驗收條件編號 AC-01...，且每條 AC 標題後標註所屬 FR：`AC-01 [FR-03]：...`
6. 不適用的區段填入 N/A
7. 狀態設為「草稿」
8. 確認 `docs/specs/` 目錄存在，不存在則建立
9. 以 `date +%F` 取得當天日期，寫入 `docs/specs/YYYY-MM-DD-<topic>.md`（topic 為英文小寫連字號）
10. 呈現完成的 spec 內容摘要，請使用者審閱確認
11. 使用者確認後，結束。不自動銜接其他 skill

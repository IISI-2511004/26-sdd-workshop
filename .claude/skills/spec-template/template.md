# {主題名稱}

> **建立日期**：{YYYY-MM-DD}
> **狀態**：草稿 | 已確認 | 實作中 | 已完成
> **作者**：{作者}

## 1. 概述 (Overview)

{一句話描述這個需求要做什麼、為什麼做}

## 2. 背景 (Background)

{相關上下文、現有系統狀況、痛點}

## 3. 目標 (Goals)

- {目標 1}
- {目標 2}

## 4. 非目標 (Non-Goals)

- {明確排除不做的事}

## 5. 功能需求 (Functional Requirements)

- [ ] FR-01：{需求描述}
- [ ] FR-02：{需求描述}

### 5.x UX 一致性需求（CRUD 提示）

> 涉及任何資料 CRUD 流程的 spec 都應明列以下提示行為（訪談時逐題確認；未涉及可填「N/A」）。
> 下方 `<...>` 處填入 `references/ux-consistency.md` 的**現行值**（i18n key、業務碼、Toast 格式皆以該檔為準）。

- [ ] FR-XX：**新增成功** → CustomToast `<新增成功 i18n key>`
- [ ] FR-XX：**編輯／更新成功** → CustomToast `<更新成功 i18n key>`
- [ ] FR-XX：**刪除成功** → CustomToast `<刪除成功 i18n key>`
- [ ] FR-XX：**後端錯誤（非業務錯誤）** → CustomToast `<後端錯誤 i18n key>`（不彈系統錯誤對話框）
- [ ] FR-XX：**業務錯誤（如名稱重複）** → 對應欄位下方紅字「<具體訊息>」+ CustomToast 同訊息
- [ ] FR-XX：**必填欄位** → 前端攔截、紅字提示「請輸入<欄位名稱>」（不送 API）
- [ ] FR-XX：**InputText / Textarea 字數計數器** → 所有可輸入欄位右下角顯示「目前長度 / 上限長度」；`:maxlength` 與後端 `@Size` 對齊；`:disabled` / 唯讀顯示時**不**顯示（範式見 `references/ux-consistency.md`）
- [ ] FR-XX：**匯入 / 批次操作 Toast 格式** → 採 `references/ux-consistency.md` 的統一格式；詳列失敗列若需要由獨立 Dialog 呈現

## 6. 非功能需求 (Non-Functional Requirements)

> 量測型 NFR（效能、吞吐、容量）之對應 AC 必須附「量測方法宣告」（見 §10 範式）。

- [ ] NFR-01：{效能/安全/可用性等限制}

## 7. 技術方案 (Technical Approach)

{預計使用的技術、工具、架構方向}

## 8. 資料模型 (Data Model)

{資料結構或 DB schema，不適用則標註 N/A}

## 9. API 規格 (API Specification)

{對外介面定義，不適用則標註 N/A}

## 10. 驗收條件 (Acceptance Criteria)

> 每條 AC 標題後以 `[FR-xx]` 標註其驗證的功能需求（供 e2e-from-spec 還原 FR→AC 歸屬）；對應多個 FR 寫 `[FR-03, FR-05]`，無對應寫 `[FR-?]`。

- [ ] AC-01 [FR-01]：
  - **Given** {前置條件}
  - **When** {操作}
  - **Then** {預期結果}

> **量測型 AC（對應 NFR）必附量測方法宣告**，範式如下；階段 6 逐指標判定（PASS/FAIL/NOT_MEASURED），任一指標 NOT_MEASURED 則整條 AC 記 PARTIAL、不得記 PASS。

- [ ] AC-XX [NFR-XX]：{效能門檻描述}
  - **量測方法宣告**：
    - 指標 1：{如 P95 < 200ms}（樣本 ≥{N}，暖機 {M} 次）
    - 指標 2：{如 吞吐量 ≥ 20 req/s}（併發 {C}，持續 {T}s）
    - 環境：{如 production build + 真 DB}

## 11. 風險與未決事項 (Risks & Open Questions)

| # | 項目 | 類型 | 狀態 |
|---|------|------|------|
| 1 | {描述} | 風險/未決 | 開放/已解決 |

## 12. 參考資料 (References)

- {相關文件、連結、設計圖}

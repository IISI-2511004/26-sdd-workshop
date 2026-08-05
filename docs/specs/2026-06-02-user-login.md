# 使用者登入

> **建立日期**：2026-06-02
> **狀態**：已完成
> **作者**：團隊範例（spec-template → e2e-from-spec 端到端示範，保留作為 `[FR-xx]` 契約教材）

## 1. 概述 (Overview)

提供帳號密碼登入功能，讓既有使用者進入系統存取個人資料。

## 2. 背景 (Background)

系統原為內網免登入使用，對外開放後需要基本的身分驗證；本期僅做帳密登入，SSO 與雙因素驗證屬後續 Phase。

## 3. 目標 (Goals)

- 使用者能以帳號密碼登入
- 登入失敗有明確且不洩漏帳號存在與否的錯誤提示
- 登入成功後導向使用者首頁

## 4. 非目標 (Non-Goals)

- SSO／OAuth 第三方登入
- 雙因素驗證（2FA)
- 忘記密碼流程（另立 spec）

## 5. 功能需求 (Functional Requirements)

- [x] FR-01：使用者可在登入頁輸入帳號與密碼進行登入，驗證通過建立 session
- [x] FR-02：登入失敗（帳號不存在或密碼錯誤）顯示同一則錯誤訊息「帳號或密碼錯誤」，不區分失敗原因
- [x] FR-03：登入成功後導向 `/home`；若原本被攔截自某受保護頁面，導回該頁面

### 5.x UX 一致性需求（CRUD 提示）

N/A——本 spec 無資料 CRUD 流程（登入錯誤提示於 FR-02 個別定義）。

## 6. 非功能需求 (Non-Functional Requirements)

- [x] NFR-01：連續登入失敗 5 次後鎖定該帳號 15 分鐘（防暴力破解）

## 7. 技術方案 (Technical Approach)

前端登入頁（表單 + 前端必填攔截）；後端驗證帳密（密碼以 bcrypt 雜湊比對）、發 session cookie（HttpOnly + Secure）。

## 8. 資料模型 (Data Model)

沿用既有 `users` 表（`username`、`password_hash`、`failed_attempts`、`locked_until`），本期不改 schema。

## 9. API 規格 (API Specification)

- `POST /api/login`：body `{ username, password }`；成功 `200` + Set-Cookie；失敗 `401 { message: "帳號或密碼錯誤" }`；鎖定中 `423 { message: "帳號已鎖定，請稍後再試" }`

## 10. 驗收條件 (Acceptance Criteria)

> 每條 AC 標題後以 `[FR-xx]` 標註其驗證的功能需求（供 e2e-from-spec 還原 FR→AC 歸屬）；
> 對應多個 FR 寫 `[FR-01, FR-03]`，無對應寫 `[FR-?]`（會被歸入「未對應 AC」區塊）。

- [x] AC-01 [FR-01]：正確帳密可成功登入
  - **Given** 存在帳號 `alice`（密碼 `correct-password`）且未被鎖定
  - **When** 在登入頁輸入 `alice` / `correct-password` 並送出
  - **Then** 登入成功，取得 session cookie

- [x] AC-02 [FR-02]：錯誤密碼顯示統一錯誤訊息
  - **Given** 存在帳號 `alice`
  - **When** 輸入 `alice` / `wrong-password` 並送出
  - **Then** 顯示「帳號或密碼錯誤」，且與「帳號不存在」情境的訊息完全相同

- [x] AC-03 [FR-01, FR-03]：登入成功導向原受保護頁面
  - **Given** 未登入狀態下造訪 `/settings` 被導向登入頁
  - **When** 完成登入
  - **Then** 導回 `/settings` 而非 `/home`

- [x] AC-04 [FR-?]：登入頁可切換密碼顯示／隱藏
  - **Given** 停留在登入頁
  - **When** 點擊密碼欄位的眼睛圖示
  - **Then** 密碼明碼／遮罩切換
  - ※ 本條刻意無對應 FR——示範 `[FR-?]` 會被 e2e-from-spec 歸入「未對應 AC」describe 並列入提示

## 11. 風險與未決事項 (Risks & Open Questions)

| # | 項目 | 類型 | 狀態 |
|---|------|------|------|
| 1 | 帳號鎖定（NFR-01）之解鎖通知是否需要寄信 | 未決 | 已解決（本期不寄信） |

## 12. 參考資料 (References)

- 對應 E2E 骨架：`tests/e2e/user-login.spec.ts`（由 e2e-from-spec 產生）
- `[FR-xx]` 契約說明：`.claude/skills/README.md`

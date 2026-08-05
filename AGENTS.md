# AGENTS.md（personal_schedule_claude_1.5.3.1）

> 本檔為所有 AI Coding Agent（Codex、GitHub Copilot、Claude Code、Cursor 等）的**共同指示來源**。
> 進行任何開發活動前先讀完本檔；各階段開始前，先讀 `docs/agent-guides/` 對應指引。

## 開發流程：六階段（含 3.5 驗收先行）

本專案採「階段化交付物驅動開發」（完整定義見 `docs/00-dev-workflow.md`）。
**單向接力**：每階段只讀上一份交付物；後段發現前段缺漏用 Revision 區塊回補，不重寫整份。
未明定處標 **【待確認】**，不自行假設。

**影響半徑分級**：高半徑（新系統／認證／資料遷移／並發／跨切面組態）走全套六階段＋外部審查；中半徑可依情境縮減；低半徑（小改/bugfix）輕量化——但**地板三項永不省**：① DoD＋真跑過的證據　② 明確假設／【待確認】　③ 可追溯到需求。

| 階段 | 產出 | 開始前先讀 | 完成 tag |
|---|---|---|---|
| 1 需求釐清 | `docs/01-project-brief.md` | `docs/agent-guides/stage1-brief.md` | `stage-1` |
| 2 系統分析 | `docs/02-sa-spec.md` | `docs/agent-guides/stage2-sa-spec.md` | `stage-2` |
| 3 系統設計 | `docs/03-sd-design.md` | `docs/agent-guides/stage3-sd-design.md` | `stage-3` |
| 3.5 驗收先行 | `tests/...`（紅燈骨架） | `docs/agent-guides/stage35-acceptance.md` | `stage-3.5-red` |
| 4 開發計畫 | `docs/04-dev-plan.md` | `docs/agent-guides/stage4-dev-plan.md` | `stage-4` |
| 5 實作（TDD） | `src/` + `tests/` + `docs/05-impl-log.md` | `docs/agent-guides/stage5-tdd-impl.md` | `stage-5` |
| 6 測試驗收 | `docs/06-test-report.md`（＋外審三分檔） | `docs/agent-guides/stage6-qa-review.md` | `stage-6-go` |

> **交棒條件（每階段皆同，缺一即該階段未完成）**
>
> 0. 若於分支／worktree 作業：先合回主線，再執行以下步驟。
> 1. 交付物檔案已寫入對應位置（見上表「產出」欄）。
> 2. `git commit`——僅含本階段之交付物與看板／紀錄檔。
> 3. 打上本階段 tag（見上表「完成 tag」欄）。**tag 即該階段最終狀態**：若 tag 後需補改本階段文件，刪除舊 tag、補 commit 後重打。
> 4. 執行 `scripts/check-stage-gate.ps1 -Stage <N>`（需 pwsh 7+），結果為 PASS（exit 0）。
> 5. 看板 `docs/index.md` 該階段標記 ✅。
>
> 「檔案已寫好」不等於完成——寫檔、commit、tag、gate、看板五者齊備才算交棒。

## 階段權限邊界（必須遵守；派工時寫進任務指示）

- **階段 1~4**：只產出／修改 `docs/`，**禁止修改 `src/`**（階段 3 可唯讀探索既有碼）。
- **階段 5**：採 TDD（先寫失敗測試再實作），**此階段才可修改 `src/` 與 `tests/`**。
- **階段 6**：可執行測試與撰寫報告，**禁止修改實作碼**（發現缺陷回階段 5 修正）。

## 品質機制（宣稱必須連結證據）

1. **版控軌跡**：git repo 必須存在才可開始階段 1（安裝時已建立基線 tag `stage-0`）；
   階段 5 每任務一 commit（`feat: Tnn <描述>`）、`05-impl-log` 的 commit 欄必填。
2. **偏離就地記錄**：實作與 SD/Plan 不符時，**同一 commit** 更新 `docs/05-impl-log.md`
   偏離章節（偏離點／理由／影響／是否回寫 SD）；階段 6 做 SD 合規對照（D1~D8），
   任一「偏離」無紀錄連結 → No-Go。
3. **外部審查閉環**：階段 6 以外部引擎（另一家 AI／靜態分析工具）獨立審查——三分檔
   `docs/07a-review-raw.md`（初審原文，唯讀）→ `07b-response.md`（triage 裁定與修正）→
   `07c-reverify.md`（複審產出，唯讀）；Critical/Important 修正後**必回送同一引擎複審**，
   簽核表外部欄位只准引用 `07c` 路徑。
   外審前**須向使用者確認**審查引擎（異家 AI／獨立工具／同源）並記入 `07a`「審查引擎聲明」
   （引擎／與實作 agent 同源與否／執行模式）；經確認採同源時，報告之 GO 須帶
   「GO（同源外審）」降級標示（此簽核未經不同源引擎驗證）。
   **高半徑應直接採異家**——實證顯示同源與異家的 findings 可能零重疊（v1.5）。

   > **⚠ 外審前必做：確認引擎真的能執行程式（v1.5）**
   >
   > 「引擎不能執行程式」與「呼叫到錯誤的執行檔」症狀完全相同，誤判會讓整輪外審白跑。
   > 以 Codex 為例：同一台機器可能有多份安裝，而**只有與 sandbox helper 同層的那份能執行 shell**，
   > PATH 上的未必是它（症狀為「所有 shell 命令都無法啟動」）。
   > 請先實跑一個最小命令驗證；本框架提供 `scripts/resolve-codex.ps1`（`-Verify` 會實跑驗證）。
   > 若確認無法執行，才改用「原始碼隨 prompt 送入」的靜態閱讀模式，
   > 並在 `07a` **如實記載這是環境限制**，不可寫成「引擎不能執行程式」。
4. **NFR 誠實量測**：量測型 AC 定義時附「量測方法宣告」（指標／樣本／暖機／併發／環境）；
   驗收逐指標判定 `PASS`／`FAIL`／`NOT_MEASURED`，任一 `NOT_MEASURED` → 整條 AC 記
   `PARTIAL`，**不得記 `PASS`**。
5. **spec 契約驗證（v1.5.1）**：`docs/02-sa-spec.md`／`docs/specs/*.md` 異動後執行
   `scripts/validate-spec.ps1`（或 `.sh`）檢查 [FR-xx] 契約（AC 標記／FR 引用／狀態欄）；
   階段 2 gate 亦強制執行。**Claude Code 由 PostToolUse hook 於寫檔時自動驗證；
   其他 agent（Copilot、Codex 等）無同等 hook 機制，請於 spec 異動後手動執行**——
   漏跑仍有階段 2 gate 兜底。

## 通用工程規範

### 程式開發四大原則（Karpathy；專案層級，全文見 `docs/ref-coding-principles.md`）

降低常見 LLM 程式錯誤的行為準則，**不依賴任何全域設定**，對所有 agent 一體適用：

1. **先思考後動手**：不假設、不隱藏困惑；多種解讀列出討論，不自行暗中選擇。
2. **簡約優先**：最少的程式碼解決問題；不加需求外功能、不做推測性實作。
3. **精確異動**：只動必要的部分；不「順手改善」相鄰程式碼，只清理自己製造的混亂。
4. **目標導向執行**：定義可驗證的成功標準，循環驗證直到達成。

### 其他規範

- 文件與 commit message 使用繁體中文（台灣用語）、UTF-8。
- Commit 遵循 Conventional Commits；每次 commit 只含單一邏輯變更。
- SQL 一律參數化查詢；錯誤處理不得空 catch（至少 log）；敏感資訊走環境變數或 secrets。
- 專案須有可重現的 **compile／package／run／stop** 腳本（v1.5：關閉腳本亦為交付物，否則背景啟動的服務只能靠人工找行程；`stop` 須先比對行程身分再終止，避免誤殺）。

## 文件地圖

- 流程總綱：`docs/00-dev-workflow.md` ｜ 交付物看板：`docs/index.md`
- 指引索引：`docs/agent-guides/README.md`
- 操作指南：`docs/new-project-six-stage-guide.md`、`docs/operations-playbook.md`、`docs/ref-project-structure.md`
- 開發四大原則（全文＋階段對照）：`docs/ref-coding-principles.md`
- 協作文件：`docs/state.md`／`tasks.md`／`handoff.md`／`decisions.md`
- Agent 專屬配接：`CLAUDE.md`（Claude Code）、`.github/copilot-instructions.md`（GitHub Copilot）

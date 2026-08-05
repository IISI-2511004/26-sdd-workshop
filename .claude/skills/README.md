# 團隊 Skills 索引

本目錄收錄團隊共用的工作流 skill，串成一條「需求 → 測試 → 實作 → 交接／同步」的開發流水線。

## Pipeline 全貌

```
brainstorming（superpowers，釐清想法）
        │
        ▼
spec-template ────► docs/specs/YYYY-MM-DD-<topic>.md
        │            （標準化 spec，FR/AC 編號，AC 標 [FR-xx]）
        ▼
e2e-from-spec ────► tests/e2e/<topic>.spec.ts
        │            （依 [FR-xx] 映射產生 Playwright 測試骨架）
        ▼
   功能實作（TDD）＋ playwright-cli（補 locators/assertions）
        │
        ▼
handoff / daily-sync ────► docs/handoffs/ 、docs/daily-sync/
                            （交接紀錄、每日進度摘要）
```

## Skill 一覽

| Skill | 角色 | 何時觸發 | 主要輸入 → 輸出 |
|---|---|---|---|
| `spec-template` | 引導式需求訪談 | 提出新需求、系統變更，或 brainstorming 後要整理 spec | 訪談對話 → `docs/specs/YYYY-MM-DD-<topic>.md` |
| `e2e-from-spec` | spec → E2E 測試骨架 | spec 完成、進入實作前 | spec 路徑 → `tests/e2e/<topic>.spec.ts` |
| `playwright-cli` | 瀏覽器自動化工具（外部上游） | 操作瀏覽器、補測試 locators/assertions | CLI 指令 → 頁面快照/操作 |
| `handoff` | 交接紀錄 | 暫停工作、切換任務、下班交接 | git 狀態＋補充 → `docs/handoffs/YYYY-MM-DD-<人員>-<主題>.md` |
| `daily-sync` | 每日進度摘要 | 同步進度、站會準備、回顧當日 | git log＋spec/handoff 掃描 → `docs/daily-sync/YYYY-MM-DD.md` |

## 關鍵約定

### `[FR-xx]` 標記（spec-template ↔ e2e-from-spec 的契約）
`spec-template` 產出的 §10 驗收條件，每條 AC 標題後須標註其驗證的功能需求：

```
- [ ] AC-01 [FR-03]：...        # 對應單一 FR
- [ ] AC-04 [FR-02, FR-03]：... # 對應多個 FR（會被歸入每個 FR 的 describe）
- [ ] AC-05 [FR-?]：...          # 無對應 FR，歸入「未對應 AC」區塊
```

`e2e-from-spec` **依此標記**將 AC 映射到對應的 `test.describe`，**不依排列位置**。手寫或沿用舊 spec 時務必補上標記，否則 AC 會被歸入「未對應 AC」。

> 此契約由**三層機制**保護（v1.5.1；驗證規則單一實作於 `scripts/validate-spec.*`，AC 漏標、引用不存在的 FR、狀態欄非法值都會被指出）：
>
> 1. **通用硬擋（所有 agent）**：`scripts/validate-spec.ps1`／`.sh` 可隨時手動執行；`check-stage-gate -Stage 2` 對 `docs/02-sa-spec.md` 強制檢查，不過不了關。
> 2. **Claude Code 即時回饋**：`.claude/hooks/validate-spec.sh`（PostToolUse hook）在寫入 `docs/specs/*.md` 或 `02-sa-spec.md` 時自動驗證並回饋修正——**僅 Claude Code 生效**（其他 agent 無同等 hook 機制）。
> 3. **其他 agent（Copilot、Codex 等）**：spec 異動後依 `AGENTS.md` 手動執行 `scripts/validate-spec`；漏跑仍有第 1 層 gate 兜底。

### 其他共通規範
- 日期一律以 `date +%F` 取得，不憑記憶填寫。
- spec 狀態生命週期：草稿 →（審閱後）已確認 →（e2e-from-spec 產出骨架、經使用者同意後）實作中 → 已完成。
- 各 skill 完成後不自動銜接下一個 skill，由使用者決定下一步。
- 產出文件使用繁體中文（台灣用語）。

## 範例

`spec-template → e2e-from-spec` 的端到端示範（保留作為參考）：
- spec 範例：[`docs/specs/2026-06-02-user-login.md`](../../docs/specs/2026-06-02-user-login.md)
- 對應骨架：[`tests/e2e/user-login.spec.ts`](../../tests/e2e/user-login.spec.ts)

## 相關文件（依歷程）

skills 的歷次分析與異動紀錄（2026-06-02 第一輪、2026-06-11 第二輪、2026-07-29 skills 分析 v1.4／v1.5 版）**不隨安裝包提供**——見上游 six-stage-workshop repo 的 `docs/research/`。

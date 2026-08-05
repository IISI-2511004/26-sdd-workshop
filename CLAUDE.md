# CLAUDE.md（personal_schedule_claude_1.5.3.1 — Claude Code 配接層）

> 本專案以 `AGENTS.md` 為所有 AI Agent 的**共同指示來源**。**請先讀取並遵循 `AGENTS.md`**
> （六階段流程、階段權限邊界、品質機制、通用工程規範皆定義於該檔）。
> 本檔僅補充 Claude Code 專屬事項，不重複流程內容。

## Claude Code 專屬：skill 加速對照

各階段可用下列 skill 加速執行；skill 觸發時，仍以對應中立指引與 `AGENTS.md` 的規則為準：

| 階段 | 加速 skill | 對應中立指引 |
|---|---|---|
| 1 需求釐清 | brainstorming | `docs/agent-guides/stage1-brief.md` |
| 2 系統分析 | spec-template | `docs/agent-guides/stage2-sa-spec.md` |
| 3 系統設計 | system-design | `docs/agent-guides/stage3-sd-design.md` |
| 3.5 驗收先行 | e2e-from-spec | `docs/agent-guides/stage35-acceptance.md` |
| 4 開發計畫 | writing-plans | `docs/agent-guides/stage4-dev-plan.md` |
| 5 實作 | test-driven-development ＋ subagent-driven-development | `docs/agent-guides/stage5-tdd-impl.md` |
| 6 測試驗收 | requesting-code-review ＋ verification-before-completion ＋ external-review | `docs/agent-guides/stage6-qa-review.md` |

## 注意事項

- 專案層 skills 位於 `.claude/skills/`；內容與 agent-guides 同源，**若有出入以 agent-guides 為權威**。
- 派 subagent 時，`AGENTS.md`「階段權限邊界」必須逐字寫進任務指示。

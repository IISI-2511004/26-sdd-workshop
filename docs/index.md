# 交付物看板（personal_schedule_claude_1.5.3.1）

> 各階段交付物狀態總覽。流程定義見 `00-dev-workflow.md`。
> 狀態：✅ 完成 ／ 🟡 進行中 ／ ⬜ 未開始

| # | 階段 | 驅動 skill | 交付物 | 狀態 | 完成 tag（v1.2） |
|---|------|-----------|--------|------|------------------|
| 01 | 需求釐清 BA | brainstorming | docs/01-project-brief.md | ✅ | `stage-1` |
| 02 | 系統分析 SA | spec-template | docs/02-sa-spec.md | ✅ | `stage-2` |
| 03 | 系統設計 SD | system-design | docs/03-sd-design.md | ✅ | `stage-3` |
| 3.5 | 驗收測試先行 | e2e-from-spec / 整合 / 行程級 | tests/... | ✅ | `stage-3.5-red` |
| 04 | 開發計畫 TL | writing-plans | docs/04-dev-plan.md | ✅ | `stage-4` |
| 05 | 實作 Dev/TDD | TDD + subagent-driven | 程式碼 + docs/05-impl-log.md | ✅ | `stage-5` |
| 06 | 測試驗收 QA | requesting-code-review + verification | docs/06-test-report.md | ✅ | `stage-6-go` |
| 6+ | 外部審查 | external-review | docs/07a-review-raw-codex.md / 07b-response.md / 07c-reverify-codex.md | ✅ | （併入 stage-6-go） |

> 每完成一階段，更新對應列狀態。

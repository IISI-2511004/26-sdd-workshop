# agent-guides 指引索引

本目錄為六階段的 agent 中立執行指引，適用任何 AI Coding Agent；Claude Code 用戶可用對應 skill 加速。

各階段開始前，先讀本目錄對應指引檔；指引內容以 `docs/00-dev-workflow.md`（流程總綱）為權威來源，若有出入以該檔為準。

## 階段對照表

| 階段 | 指引檔 | 交付物 | 完成 tag | Claude Code 加速 skill |
|---|---|---|---|---|
| 1 需求釐清 | `stage1-brief.md` | `docs/01-project-brief.md` | `stage-1` | brainstorming |
| 2 系統分析 | `stage2-sa-spec.md` | `docs/02-sa-spec.md` | `stage-2` | spec-template |
| 3 系統設計 | `stage3-sd-design.md` | `docs/03-sd-design.md` | `stage-3` | system-design |
| 3.5 驗收先行 | `stage35-acceptance.md` | `tests/...`（紅燈骨架） | `stage-3.5-red` | e2e-from-spec |
| 4 開發計畫 | `stage4-dev-plan.md` | `docs/04-dev-plan.md` | `stage-4` | writing-plans |
| 5 實作（TDD） | `stage5-tdd-impl.md` | `src/` + `tests/` + `docs/05-impl-log.md` | `stage-5` | test-driven-development ＋ subagent-driven-development |
| 6 測試驗收 | `stage6-qa-review.md` | `docs/06-test-report.md`（＋外審三分檔） | `stage-6-go` | requesting-code-review ＋ verification-before-completion ＋ external-review |

## 使用方式

- 依表列順序單向接力：每階段只讀上一份交付物，完成後 commit 並打上表列 tag。
- 未明定處標 **【待確認】**，不自行假設。
- 七份階段指引已全數到位；各檔內容與 `docs/00-dev-workflow.md` 對應階段的骨架與 DoD 同源。

---
name: external-review
description: >
  階段 6 QA 對外部/獨立審查引擎（codex / sonarqube / human / other-LLM）做 code review；
  依影響半徑決定是否必跑，派 read-only runner subagent 執行、由握脈絡的主流程 triage、
  連動 Go/No-Go gate。目的：注入獨立性、對抗自洽偏誤。
  觸發詞：外部審查、獨立審查、external review、codex review、sonar review、階段 6 review。
user-invocable: true
allowed-tools: Read Write Edit Bash Task
argument-hint: [要審查的驗證案例/diff 路徑；可選 adapter（codex/sonarqube/...）]
---

# External Review — 外部/獨立審查步（階段 6 QA）

> **狀態：v0.1（實驗性）**。本 skill 由 `refactor/pipeline-integration-spec.md` 附錄 D（D.1~D.9）固化而來，已 dogfood：**codex adapter ×2**（web-ui 驗證案例 dogfood #1，2026-06-19 + non-crud 驗證案例 dogfood #2，2026-06-19）、**sonarqube adapter ×1 次 dogfood 掃兩個案例**（dogfood #3，2026-06-19）、**兩輪外審端到端實證**（personal_schedule 案例，2026-07：輪 1 同源＋輪 2 異家，findings 零重疊）。**樣本偏小（自洽偏誤未消）**；請在真實專案 dogfood 中持續修正，必要時調整本清單。
>
> **規則權威**：本 skill 為操作骨架；外審規則以中立指引 `docs/agent-guides/stage6-qa-review.md` 與總綱 `docs/00-dev-workflow.md` §6.5 為權威，內容出入時以指引為準。本檔已同步 **v1.4**（引擎確認／同源降級）、**v1.5**（環境前置檢查／多輪後綴配對／高半徑直接採異家）與 **v1.5.2**（進度回報與靜默預告）規則。

## 本質與天花板（先讀，別高估）

這是「**獨立性注入器 + adapter 協調器**」——即 stage 6 QA `requesting-code-review` 的 **binding-agnostic adapter family**（同一步、換審查引擎；與附錄 D.1 / 設計 spec §1 定位一致）——**疊加**於內部 review + verification，**不取代**。它保證 review 具備**外部獨立性**（不同廠商/模型/人），對抗同一代理鏈「自寫 AC + 實作 + 驗收」的自洽偏誤。

**天花板**：外部審查者**缺專案脈絡**（不知 Phase 範圍、刻意取捨），其結論是「**待評估的建議**」，必經 D.4 triage 後才可做處置決策——**不照單全收、不做 performative agreement**。

## 觸發（依影響半徑）

依 §9 影響半徑分級：

- **高半徑**（認證/資料遷移/並發/跨切面組態/新系統）：**必跑 ≥1 外部 adapter**，且**應直接採異家、不要先做同源再補**（v1.5）——實證顯示同源與異家的 findings 可能**零重疊**：同源能換「觀察方式」（改實際執行、注入故障），換不了「視角」。
- **中半徑**（一般功能）：建議跑。
- **低半徑**（小改/bugfix，非高半徑區）：可略——但**地板（內部 review + verification）不可省**。

**觸發點**：階段 5 完成（實作 + 驗收骨架綠）→ 階段 6 QA 內、**簽核前**。

**審查範圍**：預設審本次 **change（diff）**；高半徑或首次可全模組。

## 外審前置（v1.4/v1.5——未完成不得產出 `07a`）

1. **審查引擎確認（v1.4）**：向使用者確認 ①引擎名稱與版本　②與實作 agent 是否**同源**（同源＝同一模型／同一供應商之代理系統，含隔離子代理、同 CLI 換 session）　③傳遞方式（人工貼送／CLI／CI）。確認結果記入 `07a`「審查引擎聲明」區塊（引擎／同源與否／執行模式／使用者確認）——gate 驗證該區塊存在。隔離子代理可作外審前的前置自查，其產出**不得**逕作 `07a` 正式外審來源。
2. **環境前置檢查（v1.5）**：先**實跑一個最小命令**確認引擎能否執行程式——「引擎不能執行程式」與「呼叫到錯誤的執行檔」症狀完全相同，誤判會讓整輪外審白跑並在文件留下錯誤結論。Windows 的 codex 以 `scripts/resolve-codex.ps1 -Verify` 解析並實跑驗證。確認不能執行才改用靜態閱讀模式，並在 `07a` **如實記載為環境限制**（不可寫成「引擎不能執行程式」）。
3. **同源降級（v1.4，判定於 v1.5 修訂）**：經使用者確認採同源時，報告之 GO 須帶「GO（同源外審）」降級標示——實質含義：**此簽核未經不同源引擎驗證**（同源複審無法識破自身的虛構證據）。**v1.5**：僅在「沒有任何**已閉環**的異家外審」時要求；「已閉環」＝該異家 `07a` 無阻斷級 findings，或有對應後綴的 `07c`。

## 執行（runner subagent 隔離）

QA 派一個 **review-runner subagent**，任務為：
1. 在 **read-only 沙箱**跑該 adapter（如 `codex exec review` read-only；或 sonar 掃描）。
2. 原始報告落 `<leg>/docs/<adapter>-review-<YYYY-MM-DD>.md`。
3. 回傳**結構化 findings**：`{ id, severity, file:line, desc, suggestion }[]`。

可**平行**跑多 adapter（隔離冗長外部輸出，不污染主 context）。

**外向動作守則**（送碼至第三方屬外向動作）：
- **需使用者授權**（一次性或專案級）。
- 全程 **read-only**，log/stderr **不外洩 secrets/PII**。
- 事先告知預計耗時與額度消耗。

**進度回報與靜默預告（v1.5.2）**：派 runner 期間主流程**無法輸出**，使用者看不到動靜會誤判停擺而中斷；中斷點多半落在「runner 已送出、結果尚未落檔」的區間，該輪外審**整個白跑且不留痕跡**。

- **靜默前預告**：進入任何預期無輸出的長動作前，先說明做什麼／預估耗時／期間不會有畫面／請勿中斷。
- **里程碑回報**：①引擎確認與環境前置檢查完成　②runner 派出（引擎、審查範圍、預估耗時）　③findings 取回（筆數與嚴重度分布）　④triage 進度（清單長時每處理一批回報一次）　⑤複審送出　⑥複審回收與 gate 結果。每點一則簡短狀態，讓每段靜默都有明確起訖。
- **逾時據實說**：超過預估仍未完成時主動說明現況與後續處置（續等／改靜態閱讀／中止），**不得靜默延長**。

這是溝通義務而非選配禮貌——靜默的成本由使用者承擔。

---

> **固化教訓 #1（runner 不綁特定 CLI/MCP）**：sonarqube adapter dogfood #3 顯示，完整 sonarqube-cli/MCP 整合對「本機自架 server + 瀏覽器 OAuth」有摩擦。改用 **`sonar-scanner-cli` 容器 + REST API 取結果**即達等效（無主機安裝、無全域設定汙染）。`external-review` runner adapter **應允許「掃描器容器 + 結果查詢 REST API」直連，不強制完整 sonarqube-cli/MCP 整合**。

## triage（主流程核對）

**主 agent（握專案脈絡者）** 逐條執行：

- **VERIFY**：核對 `file:line` 與真實碼（**不照單全收、不 performative agreement**；可實測佐證）。
- **裁定**：採納 / 打折（YAGNI、誤判）/ **Phase-scope 脈絡澄清** / 延後；給**我方 severity**（可覆寫外部的）。
- **產出** `<leg>/docs/<adapter>-review-response.md`：分流總表 + 理由 + 驗證紀錄 + finding ↔ 處置 ↔ commit 對照。
- **「未涵蓋路徑」清單是待辦，不是免責聲明（v1.5）**：`07c` 誠實列出的未涵蓋失敗路徑（逾時、部分成功、格式正確但內容不合理、併發競態…），下一輪外審很可能就從那份清單裡找到缺陷——列出之後要去驗，不是列出就結案。

---

> **固化教訓 #3（triage 必要性範例）**：dogfood #3 web-ui W1——`String(req.query.month ?? '')` 規則層看似物件序列化漏洞（SonarQube S6551），但核對真實碼後發現下游 `booking.ts:79` 的 `MONTH.test()` 正規式**已攔截非法格式回 400**，最壞情況僅為「400 內部值略失真」，**非真實缺陷**。→ 裁定：打折（留證）。此筆完美示範**「規則層誤報、脈絡層化解」**——外部工具缺脈絡，triage 不可省。

## 處置路由

| 裁定 | 路由 |
|---|---|
| 採納且屬本階段 | TDD 修（紅→綠）→ 重驗 → 標 resolved |
| 採納但屬**上游缺漏** | 回 **Revision 對應上游交付物（02/03…）** + 修 |
| **Phase-scope 澄清**（如假登入等刻意設計） | 記入**延後 backlog** + 預約對應 Phase；**不阻斷** |
| 打折 / 誤判 | 記理由**留證**（供未來回看） |

## Gate 連動（分級阻斷）

三方確認（**外部提 + 主流程採納 + 屬本階段範圍**）之：

- **Critical/High 未處理 → No-Go**。
- **Medium/Low** → 記錄 + **風險接受**可放行。
- **Phase-scope 澄清項** → **不阻斷**、標 Phase。

結果寫入 `06-test-report` 的「外部審查」小節，作為 Go/No-Go 依據之一。

## DoD（完成準則）

- [ ] 觸發符合半徑規則（高半徑確有跑外部 adapter）。
- [ ] 每條 finding 有裁定（採納/打折/澄清/延後）。
- [ ] 採納項有處置 / commit 對照；阻斷級已處理或明確風險接受。
- [ ] 原始報告 + 回應文件兩份已存於 `<leg>/docs/`。
- [ ] （v1.2）Critical/Important 採納項已回送同一 adapter 複審，複審檔（`07c`）存在且逐項標示 resolved；簽核欄引用複審檔路徑。
- [ ] （v1.2）NFR／量測型 AC 的測試斷言覆蓋 AC 宣稱的**全部**指標（宣稱 vs 實測一致性）。
- [ ] （v1.4）`07a` 含「審查引擎聲明」（引擎／同源與否／執行模式／使用者確認），且**經使用者確認後**才產出。
- [ ] （v1.5）外審開始前已**實跑最小命令**確認引擎能否執行程式；不能執行時 `07a` 如實記載為環境限制。
- [ ] （v1.5）每一份含阻斷級 findings 的 `07a-*` 都有**對應後綴**的 `07c-*`（多引擎逐份配對）。
- [ ] （v1.5）聲明為同源且**無已閉環的異家外審**、結論為 GO 時，`06-test-report` 帶「GO（同源外審）」降級標示。
- [ ] （v1.5.2）每段預期無輸出的長動作前已**靜默預告**（做什麼／預估耗時／期間無畫面／勿中斷），六個里程碑點各有狀態回報；逾預估未完成時已主動說明。
- [ ] 外向動作經授權、read-only、無 secrets 外洩。

## adapter 對照表

| adapter | 引擎 | 擅長 | 執行 | 備註 |
|---|---|---|---|---|
| **codex** | LLM agent（OpenAI Codex CLI） | 語意/設計/邏輯/安全推理 | `codex exec [review] -s read-only -o <報告>` | 缺專案脈絡，須 triage |
| **sonarqube** | 靜態分析 / SCA | 規則違反、相依漏洞、重複、覆蓋 | 本專案既有 `sonarqube` skills（sonar-analyze 等）；亦可用掃描器容器 + REST API | 與 codex 互補（規則 vs 語意） |
| **human** | 人工 reviewer | 領域知識、產品判斷 | PR / 文件 | 最高脈絡，最慢 |
| **other-LLM** | 另一家/模型 | 第二獨立意見 | 同 codex 模式 | 提升獨立性多樣度 |

---

> **固化教訓 #2（規則 × 語意並跑）**：dogfood #3 觀察——codex（語意型，dogfood #1/#2）與 sonarqube（規則型，dogfood #3）的 findings **型別零交集**（codex 抓邏輯/語意 bug、sonar 抓可維護性 smell）。**高半徑時建議並跑語意型（codex）＋規則型（sonar）**，兩者互補不重疊。

## 步驟

1. 取得 `$ARGUMENTS`（驗證案例/diff 路徑、可選 adapter）；無則請使用者指定。
2. 依影響半徑決定是否必跑、adapter 組合（單跑或並跑；**高半徑直接採異家**，v1.5）。
3. **外審前置（v1.4/v1.5）**：審查引擎確認（未確認不得產出 `07a`）＋環境前置檢查（實跑最小命令）——見「外審前置」節。
4. **（v1.5.2）派工前先預告**——告知要跑什麼、預估耗時、期間畫面不會有輸出、請勿中斷；再派 review-runner subagent（Task）跑 adapter，取回結構化 findings，**取回後立即回報筆數與嚴重度分布**。
5. 主流程逐條 triage（VERIFY → 裁定 → 給我方 severity）。
6. 產出 `<adapter>-review-response.md`（分流總表 + 裁定理由 + 驗證紀錄）。
7. **（v1.2）複審閉環**：Critical/Important 採納項修正完成後（每 finding 一 commit），**同樣先預告再派工**（v1.5.2——複審是第二個長靜默段），派 runner 回送**同一 adapter** 複審「修正 diff + 受影響檔案」，複審產出落獨立檔（六階段專案為 `docs/07c-reverify.md`；初審原文＝`07a-review-raw.md`、triage 回應＝`07b-response.md`，依產物對應契約以編號產物覆蓋本 skill 預設路徑）。**（v1.5）多引擎時後綴須配對**：`07a-review-raw-<engine>.md` 的複審檔必須是 `07c-reverify-<engine>.md`，gate 逐份比對、不接受「有任何一份 07c 就算過」。**複審必須採用與初審相同的驗證條件**。Medium 以下可內部驗證豁免，須在報告標明豁免＋理由。
8. Gate 連動（Critical/High 阻斷判斷）；結果寫入 `06-test-report` 外部審查小節。**（v1.2）簽核表外部欄位只准引用複審檔（`07c`）路徑，禁止自填**；**（v1.5）同源降級標示判定**見「外審前置」節第 3 點。
9. **完成後不自動銜接下一步**，交由使用者決定是否放行。

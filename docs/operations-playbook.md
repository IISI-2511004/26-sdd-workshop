# 六階段流程 — 操作指引（How-to Playbook）

> **這份是什麼**：純**操作手冊**——「遇到 X 情境，照哪些步驟做」。
> 不解釋「為什麼這樣設計」（那在 [`00-dev-workflow.md`](00-dev-workflow.md) 與說明簡報 `workflow-six-stage-deck.html`），也不是規格草稿（那在 [`../refactor/pipeline-integration-spec.md`](../refactor/pipeline-integration-spec.md)）。
> **怎麼用**：先用 §1 判斷**影響半徑** → §2 選**走法** → §3 照**逐階段操作步驟**做 → 卡住查 §5 **常見狀況排除** → 趕時間翻 §6 **速查表**。
> **每個階段都給兩層**：① **概念步驟**（做什麼、產出什麼、過什麼關）② **Claude Code 實操**（呼叫哪個 skill、派什麼 subagent、任務指示怎麼下、權限怎麼限）。

---

## 0. 三十秒總覽

```
判半徑 ──► 選走法 ──► 逐階段接力（單一輸入 → skill 驅動 → 編號產物 → Handoff＋待確認 → 過 DoD 取證才交棒）
  │                         │
  │                         ├─ 高半徑：全套六階段 + 3.5 驗收先行 + 獨立驗證(QA + external-review)
  │                         ├─ 中半徑：半套（SA + 3.5 + TL + Dev + 驗收）
  │                         └─ 低半徑：輕量（行為為主，產物塌縮成 commit/PR）
  │
  └─ 不論哪套，地板三項不可省：① DoD＋實際取證 ② 明確假設/【待確認】 ③ 可追溯到需求
```

---

## 1. 第一步：判斷影響半徑（不是看行數，看 blast radius）

| 問自己 | 命中任一 → 半徑 |
|---|---|
| 碰到**認證 / 授權、資料遷移、並發、跨切面組態**（如 `ddl-auto`、security 設定）？ | **高** |
| 是**新系統 / 新模組 / 新 Phase**？ | **高** |
| 是既有系統的**一般新功能**（多檔、有整合）？ | **中** |
| 是**小修 / bugfix**、且不在上述高半徑區？ | **低** |

> ⚠️ 一行改 `ddl-auto`、一行改 security 設定——**行數極小、半徑極大**，走高半徑。**用半徑量、不是行數。**

---

## 2. 三套走法總表（半徑 → 要做哪些步驟）

| 步驟 | 低半徑 | 中半徑 | 高半徑 |
|---|:---:|:---:|:---:|
| 1 需求釐清（BA / `brainstorming`） | inline 釐清 | 視需要 | ✅ |
| 2 系統分析（SA / `spec-template`） | — | ✅ | ✅ |
| 3 系統設計（SD / `system-design`） | — | 視需要 | ✅ |
| 3.5 驗收測試先行 | — | ✅ | ✅ |
| 4 開發計畫（TL / `writing-plans`） | — | ✅ | ✅ |
| 5 實作（Dev / TDD） | ✅（行為為主） | ✅ | ✅ |
| 6 測試驗收（QA / 獨立角色） | 地板取證 | ✅ | ✅ |
| 6+ 外部 / 獨立審查（`external-review`） | 可略 | 建議 | ✅ 必跑 ≥1 |
| 編號產物 01~06 | 塌縮成 commit/PR | 編號產物 + Handoff | 全部 + Index/Revision |
| 獨立驗證（獨立 QA / external-review） | 可省（知情接受） | 建議 | **不可省** |

> **地板三項任何走法都不可裁**：① DoD ＋ 真跑過的證據；② 明確假設 / `【待確認】`；③ 可追溯到需求。
> 低半徑省掉的是「**獨立 QA 角色**」，**不是「驗證」本身**。

---

## 3. 逐階段操作步驟

> **每階段通則**：只吃「上一份產物」當輸入；產出**編號產物**；結尾寫 **Handoff Notes** + `【待確認】`；過 **DoD（含取證）** 才交棒。
> **權限邊界（階段限定，務必寫進 subagent 任務指示）**：階段 1~4 **只寫 `docs/`、禁改 `src/`**；階段 5 **才可改 `src/`**；階段 6 **禁改實作碼**。

### 階段 1 · 需求釐清（BA）

- **概念步驟**：模糊想法 → 收斂；界定 In/Out of Scope、編號業務規則（BR）、量化非功能需求（NFR）；不確定就提問，不暗中假設。
- **產出**：`<leg>/docs/01-project-brief.md`（9 區塊）
- **DoD**：Scope 明列、BR 有編號、NFR 量化（如「API < 500ms」）、無阻斷 `【待確認】`。
- **Claude Code 實操**：
  1. 呼叫 **`brainstorming`** skill（一次一問、提 2~3 方案讓你選）。
  2. 若派 subagent：`general-purpose`，任務指示寫明「**僅產出 `docs/01-project-brief.md`，禁改 `src/`**」。
  3. 交棒：在 brief 結尾點名 SA 要深入的 BR、整合點、易誤解名詞。

### 階段 2 · 系統分析（SA）

- **概念步驟**：把需求展開為 **UC（使用案例，含主/例外流程）**、**領域模型 / 狀態機**、**介面契約（API/CLI/事件）**、可測試的 **AC（驗收條件，含編號）**。
- **輸入**：`01-project-brief.md`　**產出**：`<leg>/docs/02-sa-spec.md`
- **DoD**：每功能對應 UC、每 UC 連 BR+AC、狀態機無死狀態、介面涵蓋成功與主要錯誤。
- **Claude Code 實操**：
  1. 呼叫 **`spec-template`** skill；AC 標題帶 **`[FR-xx]` / `[AC-xx]`** 編號（3.5 用標記映射、不依區段位置）。
  2. UX 一致性：先問「**前端棧 + adapter**」；**無 UI / CLI / 管線型態 → 整段 UX 層標 N/A 略過**。
  3. subagent 約束同階段 1（只寫 `docs/02`、禁改 `src/`）。

### 階段 3 · 系統設計（SD）

- **概念步驟**：決定「**怎麼蓋**」——分層架構、資料/狀態模型與**權威來源**、執行模型與失敗語意、跨切面、介面細節、選型取捨。**只做設計決策，不寫實作碼、不拆任務。**
- **輸入**：`02-sa-spec.md`　**產出**：`<leg>/docs/03-sd-design.md`（D1~D8）
- **DoD**：每介面對應到層與責任（D1/D5）、資料模型可落地且權威明確（D2）、執行/失敗邊界明確（D3）、**D7 測試 vs 出貨一致性已評估**、選型偏離預設有說明、灰區標 `【待確認】`。
- **Claude Code 實操**：
  1. 呼叫 **`system-design`** skill（v0.1）；逐項回答 **D1~D8 清單**（清單問「問題」，答案依技術棧填）。
  2. ⭐ **D7 必答**：「你測的 = 你出貨的嗎？落差在哪？」（後端＝對真 DB；前端＝真 API/prod build；ETL＝真實資料形狀/打包後）。
  3. 取捨用 brainstorming 式「2~3 方案 + 推薦」。
  4. subagent 約束：只寫 `docs/03`、禁改 `src/`（**可唯讀探索既有碼**）。

### 階段 3.5 · 驗收測試先行（outside-in / ATDD）

- **概念步驟**：實作前，把**功能性 AC**變成**可執行、初始紅燈**的驗收骨架＝「**完成定義**」。外環包住 TDD 內環、不取代 TDD。
- **時機**：**03 之後、04 之前**（介面契約已定）。**輸入**：`02` 功能性 AC + `03` 介面契約　**產出**：`<leg>/tests/e2e/*` 或 `tests/acceptance/*` + AC↔測試對照。
- **DoD**：每條功能性 AC 對一個可執行測試骨架（綁編號、初始紅燈）、可被 CI 收集、**跑在執行期等價組態（D7）**、非功能 AC 已標記路由到階段 6（不混入）。
- **Claude Code 實操**：
  1. adapter 選擇：**web → `e2e-from-spec`（Playwright）**；**CLI → 行程級**（跑二進位、斷言 stdout/exit code）；**API → 整合測試**（MockMvc/REST-assured/Testcontainers）。
  2. **環境前置守衛**：web 先 `npx playwright install` 對齊瀏覽器版本 + `build`；CLI/後端先 `build`、**對出貨產物跑**。
  3. ⚠️ **隱性前處理守則（AC-16 教訓）**：行程級/CLI harness 可能對輸入做隱性正規化（如 `path.join` 吃掉 `..`）。**斷言「被測程式實際收到的輸入與被擋的真實理由」，不只結果碼**；構造邊界輸入避免用會預正規化的 API。

### 階段 4 · 開發計畫（TL）

- **概念步驟**：把設計拆成「可獨立實作、可驗證、有相依順序」的任務；每任務標 **Consumes/Produces 介面** 與 **驗證方式**；訂測試策略與建置/啟動腳本。
- **輸入**：`03-sd-design.md`　**產出**：`<leg>/docs/04-dev-plan.md`
- **DoD**：每任務可追溯到 SD/SA、皆有驗證方式、相依無循環、有可執行起點、測試策略涵蓋核心 BR。
- **Claude Code 實操**：
  1. 呼叫 **`writing-plans`** skill。
  2. **高度**：04 維持「任務 + 相依 + 介面 + 每任務驗證方式（測試案例描述）」，**不逐行複製完整實作**（留階段 5）。**例外**：演算法核心/易誤解處可放「代表性測試 + 關鍵片段」錨定。
  3. subagent 約束：只寫 `docs/04`、禁改 `src/`。

### 階段 5 · 實作（Dev，採 TDD）

- **概念步驟**：逐任務 **紅 → 綠 → 重構**；逐一**點亮 3.5 的驗收骨架**（外環全綠＝功能完成）；記錄偏離設計處與新 `【待確認】`。
- **輸入**：`04-dev-plan.md`　**產出**：程式碼 + `<leg>/docs/05-impl-log.md`
- **DoD**：每任務有測試且全綠、可編譯/打包/啟動（有腳本）、無空 catch、敏感資訊走環境變數、偏離已記錄。
- **Claude Code 實操**：
  1. 呼叫 **`subagent-driven-development`**（同 session、逐任務派新 implementer + 任務間審查）或 **`executing-plans`**（平行 session、批次 + 檢查點）；implementer 內走 **`test-driven-development`**、web 用 **`playwright-cli`**。
  2. **此階段才放開 `src/` 修改**；建議 **worktree 隔離**（`using-git-worktrees`）。
  3. 每任務：派 implementer subagent → DONE → 產 review package → 派 task reviewer（spec + 品質兩verdict）→ 有 Critical/Important 才派 fix subagent → 過關才下一任務。
  4. 模型：機械式照抄用便宜模型、整合/判斷用標準模型、**派工時明確指定 model**。

### 階段 6 · 測試驗收（QA，獨立角色）

- **概念步驟**：以 AC 為準端對端驗證；AC 對照、覆蓋率、非功能門檻**實測**、缺陷分級、**Go / No-Go**。獨立於 Dev 以降自洽偏誤。
- **輸入**：`02`(AC)、`04`、程式碼　**產出**：`<leg>/docs/06-test-report.md`
- **DoD**：每條 AC 有結果、覆蓋率達標、非功能門檻（如 P95 < 500ms）已實測、缺陷分級、阻斷級已處理或明確記錄。
- **Claude Code 實操**：
  1. 呼叫 **`requesting-code-review`** + **`verification-before-completion`**（**先取證再宣稱**，不是「應該會動」）。
  2. **禁改實作碼**（寫進 QA subagent 任務指示）。
  3. 把關級驗收跑在 **build / 出貨產物**（非開發便利組態）。

### 階段 6+ · 外部 / 獨立審查（`external-review`，疊加於 QA）

- **概念步驟**：換審查引擎注入獨立性、對抗自洽偏誤；**疊加**於內部 review + verification，**不取代**。外部者缺脈絡 → 結論是「**待評估建議**」，必經 triage。
- **時機**：階段 5 完成（實作 + 驗收骨架綠）→ 階段 6 簽核前。**觸發依半徑**：高半徑**必跑 ≥1**、中建議、低可略。
- **產出**：`<leg>/docs/<adapter>-review-<date>.md`（原始）+ `<adapter>-review-response.md`（triage）。
- **Claude Code 實操**：
  1. 呼叫 **`external-review`** skill。
  2. 選 adapter：**codex**（LLM 語意/設計）、**sonarqube**（靜態/SCA 規則）、human、other-LLM。**高半徑建議並跑語意型(codex)＋規則型(sonar)**（findings 型別常零交集）。
  3. **runner subagent**（read-only 沙箱）跑 adapter → 原始報告落檔 → 回傳結構化 findings `{id,severity,file:line,desc,suggestion}`。**runner 不綁特定 CLI/MCP**：sonarqube 用「`sonar-scanner-cli` 容器 + REST API」直連即可。
  4. **triage（`receiving-code-review` 紀律）**：逐條核對 `file:line` vs 真實碼、裁定（採納/打折/Phase-scope/延後）、給我方 severity、產 response。
  5. **外向動作守則**：送碼到第三方**需授權**、read-only、不外洩 secrets/PII、告知耗時/額度。
  6. **Gate 連動**：三方確認（外部提 + 主流程採納 + 屬本階段）之 **Critical/High 未處理 → No-Go**；Medium/Low → 記錄 + 風險接受；Phase-scope → 不阻斷。

---

## 4. 通用紀律（每一步都套）

| 元件 | 怎麼做 |
|---|---|
| **單一輸入** | 每步只讀「上一份產物」，不靠散落口頭資訊 |
| **編號產物** | 每步留 `01~06`（+3.5/10）可追溯文件，狀態上 `docs/index.md` 看板 |
| **Handoff Notes** | 產物結尾點名下游陷阱、高風險處、建議起手點 |
| **`【待確認】` 帳本** | 未明定處顯性標記、跨步驟累積、由人裁示，不暗中假設 |
| **DoD ＋ 取證** | 每步可機械化檢查的完成準則；**先跑過、有證據再宣稱完成** |
| **Revision** | 後段發現前段缺漏 → 回該產物加 `## Revision YYYY-MM-DD` 區塊補，**不重寫整份** |
| **角色分離** | Dev 與 QA 分開；review 為獨立行為，可在實作完成即觸發 |

---

## 5. 常見狀況排除（Troubleshooting）

### 5.1 QA / external-review 判 **No-Go**
1. 看缺陷分級：**阻斷級（Critical/High 且屬本階段）** 才擋。
2. 屬**本階段** → 階段 5 以 TDD 修（紅→綠）→ 重驗 → 標 resolved。
3. 屬**上游缺漏** → 回上游交付物（02/03…）加 **Revision** 區塊再修（見 5.2）。
4. **Phase-scope**（如刻意的假登入）→ 記延後 backlog、預約對應 Phase，**不阻斷**。
5. Medium/Low → 記錄 + **風險接受**可放行。

### 5.2 後段發現前段缺漏 → **Revision 回溯**
- 不重寫整份文件。回到該編號產物末端加 `## Revision YYYY-MM-DD：<主題>` 區塊，敘明補了什麼、影響哪些後段，**重跑受影響的後段階段**。

### 5.3 自洽偏誤（測試與實作互相遷就）
- 同一代理鏈自寫 AC + 實作 + 驗收會有盲點。**高半徑務必保留獨立驗證**：獨立 QA subagent + **external-review**（不同廠商/模型，獨立性更徹底）。

### 5.4 「測試綠、實機掛」（D7）
- 把關級驗收**跑在出貨產物 / 執行期等價組態**，不是 mock / dev server / 樣本資料。
- 前置守衛：web `playwright install` + `build`；後端/CLI 先 `build` 對產物跑。

### 5.5 驗收 harness 自身作弊（AC-16）
- 行程級/CLI 測試的 harness 可能在 spawn 前對輸入隱性正規化，使「綠燈成因與意圖不符」。
- **斷言被測程式實際收到的輸入字串與被擋的真實理由**，不只 exit code；邊界輸入別用會預正規化的 API（如 `path.join`）。

### 5.6 權限越界（subagent 改到不該改的）
- 約束是**階段限定**、寫在 subagent 任務指示裡（階段 1~4 禁改 `src/`、階段 6 禁改實作碼）。
- 要硬擋 → 評估 `.claude/settings.json` 的 deny 規則（須設計成不誤擋階段 5）。

### 5.7 外部審查送碼合規
- 送碼到第三方（如 codex）屬**外向動作**：先取得**授權**（一次性或專案級）、**read-only** 跑、log/stderr 不外洩 secrets/PII、事先告知耗額度與時間。

### 5.8 環境雜訊
- Playwright 瀏覽器漂移 → `npx playwright install`；CRLF 警告無害；本機自架 SonarQube 用 Podman 容器 + REST 直連、避開瀏覽器 OAuth 摩擦。

---

## 6. 速查表（情境 → 步驟）

| 情境 | 走法 | 操作序 |
|---|---|---|
| **新系統 / 新 Phase** | 高半徑全套 | BA→SA→SD→**3.5**→TL→Dev(TDD)→QA→**external-review**；全銜接 + Index/Revision + 獨立驗證 |
| **一般新功能** | 中半徑半套 | SA→**3.5**→TL→Dev→驗收（SD 視需要）；編號產物 + Handoff；external-review 建議 |
| **小修 / bugfix（非高半徑）** | 低半徑輕量 | brainstorming 略；TDD + verification；產物塌縮成 commit/PR；**守地板三項** |
| **碰認證 / 資料遷移 / 並發 / 跨切面組態** | 強制升高半徑 | 即使改動很小 → 全套 + 獨立驗證（**用半徑、非行數**） |
| **後段發現前段錯** | — | 回上游加 **Revision** 區塊、重跑受影響後段（5.2） |
| **要不要找外部審查** | 依半徑 | 高=必跑 ≥1（建議 codex+sonar 並跑）、中=建議、低=可略；**內部 review 地板不可省** |

---

## 7. 相關文件

| 文件 | 用途 |
|---|---|
| [`00-dev-workflow.md`](00-dev-workflow.md) | 流程總綱（why/what、各階段定義、§6 驅動引擎層） |
| [`index.md`](index.md) | 交付物看板（狀態總覽） |
| [`ref-project-structure.md`](ref-project-structure.md) | 階段 5 專案結構慣例 |
| [`../refactor/pipeline-integration-spec.md`](../refactor/pipeline-integration-spec.md) | 整併規格草稿（附錄 A~D：SD/驗收先行/接縫/external-review） |
| `workflow-six-stage-deck.html` / `.pptx` | 說明簡報（why/what） |
| `workflow-playbook-deck.html` / `.pptx` | **本指引的操作簡報（how-to）** |

---

*本操作指引對應流程 `00-dev-workflow` v1.1；已固化 skill：`system-design`、`external-review`（皆 v0.1 實驗性）；`acceptance-first`（驗收先行）暫緩固化。*

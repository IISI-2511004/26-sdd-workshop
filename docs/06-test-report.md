# 測試報告（Test Report）— 個人待辦事項行事曆管理

## 1. 文件資訊

| 項目 | 內容 |
|---|---|
| **建立日期** | 2026-08-06 |
| **階段** | 6（測試驗收 QA） |
| **輸入** | `docs/02-sa-spec.md`（AC）、`docs/03-sd-design.md`（D1~D8）、`docs/04-dev-plan.md`、`docs/05-impl-log.md`（偏離紀錄）、程式碼 |
| **所測產物** | `dist/`（`vite build` 產出），**非 dev server** —— 消除 SD §7.1 落差 G1 |
| **本階段權限邊界** | 可執行測試與撰寫報告，**禁止修改實作碼**（外審採納項之修正屬回階段 5 之 TDD 修正，逐條記錄於 §5b） |

## 2. 驗收對照表

| AC 編號 | 對應 UC | 測試方式 | 結果 | 備註 |
|---|---|---|---|---|
| **AC-01** 待辦事項 CRUD 全週期 | UC-02／03／04 | E2E（Playwright，跑 `dist/`） | **Pass** | 建立→三檢視與迷你月曆可見→編輯改日期→定位日期跟隨→刪除二次確認→全檢視消失 |
| **AC-02** 事項種類 CRUD 與參照完整性 | UC-05／06／07 | E2E | **Pass** | 含改色四處同步、E-05 帶正確筆數、擋刪時 localStorage 逐位元組不變 |
| **AC-03** 三種檢視與日期導覽 | UC-01 | E2E | **Pass** | 三種標題格式、±1 天／±7 天／±1 月位移、今天鈕、點格切當日並捲至 07:00 |
| **AC-04** 表單錯誤路徑 | UC-02／03／05／06 | E2E | **Pass** | 四種錯誤訊息逐字比對，且每次皆斷言 storage 未變 |
| **AC-05** 持久化與今日基準 | UC-08／09 | E2E | **Pass** | 首次啟動 seed 7 種類、重整後資料與主題還原、今日為系統當日 |
| **AC-06** 視覺規格 1:1 與主題切換 | UC-08 | E2E（`boundingBox()` 實測） | **Pass** | 抽樣驗證 250px／62px／48px／28px／42 格／440px／380px／32px 與深淺兩套色票 |

**6 條 AC 全數 Pass**，執行於 `dist/` 出貨產物。證據：`docs/artifacts/stage-5-ac-green.txt`（含 build 檔案雜湊）。

> **⚠ AC 全過 ≠ 需求全數驗收**。AC 上限 6 條為使用者於階段 1 訂定的硬約束，導致 FR-25／FR-27／FR-28 與全部 9 條 NFR 無 AC 覆蓋（已於 `02-sa-spec.md` §10.1 列出補充驗證方式）。此外 AC-06 的「1:1 還原」僅為**抽樣驗證** —— `ui-requirements.md` §1~§12 共 100+ 條描述，AC-06 只抽驗約 10 項。

## 3. 測試覆蓋率

| 範圍 | lines | functions | branches | statements | 門檻 | 結果 |
|---|---|---|---|---|---|---|
| `src/domain/**` | 100% | 100% | 100% | 100% | 100% | **Pass** |
| `src/storage/**` | 100% | 100% | 100% | 100% | 100% | **Pass** |
| 整體 | ≥ 70% | ≥ 70% | ≥ 70% | ≥ 70% | 70% | **Pass** |

門檻寫在 `vite.config.ts` 的 `coverage.thresholds`，**未達即建置失敗**，非人工檢查。實測期間曾兩度真的擋下建置（`dateRange.ts` 的不可達分支、外審修正後新增的驗證分支未覆蓋），皆已處理。

**測試總數**：278 個單元／元件測試（28 個測試檔）＋ 11 個 E2E（6 條 AC ＋ 2 條 NFR ＋ 3 條效能量測）。

## 4. 非功能驗證

> 逐指標判定（`PASS`／`FAIL`／`NOT_MEASURED`）。任一指標 `NOT_MEASURED` → 整條記 `PARTIAL`，不得記 `PASS`。

| NFR | 指標 | 宣告的量測方法 | 實測值 | 判定 |
|---|---|---|---|---|
| **NFR-01** | TTI < 1.5s（樣本 ≥5、暖機 1、production build、7 種類／0 待辦） | 對 `dist/` 以 Chrome 量測 | **p95 = 80ms**（樣本 5：80／73.8／78.8／68.3／66.9） | **PASS** |
| **NFR-02** | 檢視切換 P95 < 100ms（樣本 ≥20、暖機 3、1,000 筆待辦） | 頁內量測 | **p95 = 39ms** | **PASS** |
| **NFR-02** | 主題切換 P95 < 100ms（同上） | 頁內量測 | **p95 = 33ms** | **PASS** |
| **NFR-03** | 日期導覽 P95 < 100ms（樣本 ≥20、暖機 3、1,000 筆待辦） | 頁內量測，於當月檢視（42 格熱點） | **p95 = 31ms** | **PASS** |
| **NFR-04** | 5,000 筆待辦 ＋ 50 種類 < 5MB | 序列化位元組數（UTF-16） | < 5,242,880 | **PASS** |
| **NFR-05** | 全專案禁用 `v-html` | 靜態檢查 ＋ ESLint error | `grep` 0 筆 | **PASS** |
| **NFR-06** | 儲存僅三類資料、不含憑證 | E2E 讀取真實 localStorage | 頂層鍵僅四項，無憑證字樣 | **PASS** |
| **NFR-07** | domain／storage 100%、整體 70% | vitest coverage thresholds | 見 §3 | **PASS** |
| **NFR-08** | Chrome 與 Edge 最新兩版 | Playwright channel | 兩者皆已安裝但 **channel 啟動即被關閉** | **NOT_MEASURED** |
| **NFR-09** | 禁止空 catch | 靜態檢查 ＋ ESLint error | `grep` 0 筆 | **PASS** |

### 4.1 量測方法的宣稱 vs 實測一致性

初次量測 NFR-02／NFR-03 得到 105~131ms（**超標**）。核對後發現**量測方法與宣告不一致**：初版在 Node 端以 `page.evaluate(performance.now())` 夾住 Playwright 的 `click()`，每次呼叫都是一趟 CDP round trip，量到的是「通訊開銷 ＋ 應用渲染」的總和；而 spec 宣告的是**頁內**量測。

依階段 6 指引「宣稱與實測不一致者，該指標視同 NOT_MEASURED」，改為在單一 `page.evaluate` 內完成點擊並以**雙重 `requestAnimationFrame`** 等到含新內容的那一幀（單層 rAF 會低估），重測得 39／33／31ms。**此為量測方法修正，非應用效能變化。**

NFR-01 亦同：初版取 `domInteractive`，但 Vue 在 DOMContentLoaded 之後才掛載，該指標**低估 TTI**。改取「導航開始 → 應用實際渲染完成」的 `performance.now()`，得 80ms（原 19.7ms）。採用更保守的數字。

### 4.2 NFR-08 記為 NOT_MEASURED 的理由

Chrome 與 Edge **本機皆已安裝**（路徑已驗證存在），但 Playwright 以 channel 啟動時行程立即被關閉：

```
Error: browserType.launch: Target page, context or browser has been closed
```

判定為**執行環境限制，非程式缺陷**。內建 Chromium（與 Chrome 同為 Blink 引擎）的 AC-01~AC-06 全數 PASS，可作**部分佐證**，但不等同於在 Chrome／Edge channel 上驗過。依 AGENTS.md 品質機制第 4 點「NFR 誠實量測」，**不得據此判 PASS**。

重跑方式：`$env:NFR_BROWSERS=1; npx playwright test`（需可啟動系統瀏覽器的環境）。

## 5. 缺陷清單

| 缺陷 ID | 嚴重度 | 描述 | 狀態 |
|---|---|---|---|
| F1 | High | `parseState()` 接受語意上不合法的日期／時間／欄位（`2026-13-99`、`25:99`、空白主旨、重複 id） | **已修正**（`2241b50`） |
| F2 | High | 寫入 action 可建立指向不存在種類的 Todo，破壞 INV-01；BR-03 的「既有」從未落實為規則 | **已修正**（`2241b50`）＋ 回上游 Revision R3 |
| F3 | Medium | seed 與損毀復原未寫回 localStorage，損毀字串會永久殘留 | **已修正**（`2241b50`） |
| F4 | Medium | 主題切換「不重新掛載」測試為假斷言 | **已修正**（`2241b50`） |
| F5 | Low | 時區測試不足以跨環境證明實作正確 | **風險接受**，延後至導入 CI 時處理 |
| F6 | Low | 回滾測試只覆蓋 `createTodo()` | **打折 ＋ 部分採納**（已補 theme 斷言，`293ccde`） |

阻斷級（Critical／High）**皆已處理**。Critical 0 筆。逐條裁定理由見 `docs/07b-response.md`。

## 5a. SD 合規對照表（D1~D8）

| SD 節 | 設計項目 | 判定 | 證據／偏離紀錄連結 |
|---|---|---|---|
| **D1** §2 架構與邊界 | 四層架構、單向依賴、25 個檔案結構 | **符合** | `src/` 實際結構與 §2.3 逐檔對應；`src/domain/**` 零 Vue 相依（單元測試在 node 環境即可執行為證） |
| **D1** §2.4 | 對話框以顯式 `DialogFrame[]` 堆疊承載、z-index 由索引推導 | **符合** | `src/App.vue`；`tests/component/App.dialogStack.spec.ts` 6 條測試 |
| **D2** §3.1 | 模型權威為 `types.ts`（編譯期）＋ `parseState()`（執行期）**成對** | **符合（強化）** | `parseState()` 經外審 F1 強化後才真正達成 SD 宣稱的守門能力；見 `07b` F1 |
| **D2** §3.2 | 型別定義、`PaletteColor` 字面量聯集 | **偏離** | **DEV-01**（`ActionResult` 由 `Record` 收窄為 `n?`）、**DEV-08**（泛型化）→ `05-impl-log.md` §2 |
| **D2** §3.3 | 五項狀態 ＋ 四個衍生 computed（`todosByDate` 索引） | **符合** | `useSchedule.ts`；`MonthView.vue` 確認走 `todosByDate.value.get()` 而非逐格 filter |
| **D2** §3.4 | 儲存契約、六項檢查、`migrations` 表 | **偏離** | **DEV-02**（遷移迴圈收斂為條件式）→ `05-impl-log.md` §2；檢查清單經 Revision R3 補強 |
| **D3** §4.1 | 不套鎖／交易之判定 | **符合** | 無並發共享狀態，未引入任何鎖或交易機制 |
| **D3** §4.2 | `mutate()` write-through with rollback | **符合** | `useSchedule.ts`；`useSchedule.spec.ts` 案例 14（含外審 F6 補上的 theme 斷言） |
| **D3** §4.3 | 七種失敗情境語意矩陣 | **偏離** | **PA-4**（實體不存在回 `{ok:true}`）→ `04-dev-plan.md` §1.2；E-07 呈現見 `App.deleteTodo.spec.ts` 案例 5 |
| **D3** §4.4 | 多分頁 last-write-wins | **未實作（刻意）** | SD 標記【待確認】且假設 MVP 不處理；`04-dev-plan.md` §8 明列為「唯一無對應任務的設計項目」，**非遺漏** |
| **D4** §6.2 | 統一 `ErrorCode`、文案集中於 `constants.ts` | **符合** | `ERROR_MESSAGES` 為唯一來源；`constants.spec.ts` 有「與 E2E 契約逐項相等」的一致性測試 |
| **D4** §6.3 | log 邊界（只 `console.error`、不含使用者輸入） | **符合** | `grep console.log src/` 0 筆；`useSchedule.spec.ts` 案例 15 斷言 log 不含主旨 |
| **D4** §6.4 | 禁 `v-html`、`maxlength` ＋ `trim()` 雙防線 | **符合** | ESLint `vue/no-v-html: error`；`grep` 0 筆 |
| **D4** §6.5 | 主題以 `data-theme` ＋ CSS 自訂屬性，不重渲染 | **符合（測試經外審修正）** | 原測試為假斷言（F4），已改為觀測真實生命週期計數 |
| **D5** §5.1 | 8 個 action 契約 | **偏離** | **PA-1**（新增 4 個導覽 action）→ `04-dev-plan.md` §1.2；`validateTodo` 簽章經 Revision R3 變更 |
| **D5** §5.3 | 元件 props/emits 契約 | **偏離** | **PA-2**（`scrollToHour`）、**PA-5**（`errorCode` prop）、**DEV-06**（`errorCount`）、**DEV-10**（`zIndex`、`selectedCategoryId`）→ `05-impl-log.md` §2 |
| **D6** §8 | 六項技術選型 | **符合** | 全數落地於 scaffold；語言／狀態管理／持久化觸發三項為使用者拍板（Revision R2） |
| **D7** §7.1 | 六項落差 G1~G6 | **符合** | G1（跑 `dist/`）、G2（真實配額 E2E）、G3（`boundingBox`）、G4（`clock.install`）、G5（明確設空）、G6（`addInitScript` ＋ sessionStorage 守衛）皆已落實 |
| **D7** §7.4 | 對出貨產物驗收、記錄 build hash | **符合** | `docs/artifacts/stage-5-ac-green.txt` |
| **D8** §9 | NFR 落地準備 | **符合** | 見 §4 逐指標判定 |

**判定為「偏離」者全數連結至 `05-impl-log.md` §2 或 `04-dev-plan.md` §1.2，無任何無紀錄偏離。**

## 5b. 外部審查

| 項目 | 內容 |
|---|---|
| **是否必跑之依據** | **高半徑**（新系統、首次交付）→ 依 AGENTS.md 必跑至少一個外部引擎，且應**直接採異家** |
| **審查引擎** | OpenAI Codex CLI **0.145.0-alpha.18** |
| **與實作 agent 同源** | **否**（實作為 Claude／Anthropic，審查為 Codex／OpenAI，**異家**） |
| **執行模式** | CLI（`codex exec -s read-only`），由 review-runner subagent 於獨立環境派送 |
| **使用者確認** | 2026-08-06，使用者指定「外審引擎用 codex」 |
| **環境前置檢查** | `scripts/resolve-codex.ps1 -Verify` **通過** —— 引擎確實能執行 shell 命令。本機有兩份安裝，PATH 上那份 helper 為舊版，實際採用 `bin\5dee10576ec7a5b8\codex.exe` |
| **初審原文** | `docs/07a-review-raw-codex.md`（原始 transcript：`docs/07a-raw-output-codex.txt`，430KB） |
| **triage 回應** | `docs/07b-response.md` |
| **複審產出** | `docs/07c-reverify-codex.md` |
| **Gate 結果** | 見下 |

### Gate 判定

| 條件 | 結果 |
|---|---|
| 外部提 ＋ 主流程採納 ＋ 屬本階段範圍之 **Critical** | **0 筆** |
| 同上之 **High** | **2 筆（F1、F2）→ 均已修正，並經同一引擎複審確認** |
| Medium | 2 筆（F3、F4）→ 均已修正 |
| Low | 2 筆（F5 延後、F6 打折並部分採納）→ 記錄 ＋ 風險接受 |
| Phase-scope 澄清項 | 0 筆 |

**降級標示判定**：本輪外審引擎為 **異家**（Codex／OpenAI）且已閉環（有對應後綴的 `07c-reverify-codex.md`），故**不需要**「GO（同源外審）」降級標示。

### 外審的實際價值（值得記錄）

異家外審找出了本代理鏈**自己看不見**的兩類問題：

1. **F2 是規格缺口而非實作疏漏**。BR-03 寫著「必須歸屬於恰好一個**既有**的事項種類」，但「既有」這個限定詞從階段 2 起就沒有被展開成任何可執行的規則；SD §8.2 的 INV-01 更只考慮了刪除端、沒考慮建立端。這條缺口穿過了階段 2、3、4、5 的全部檢查。
2. **F4 是我方自己寫的假斷言**。整個階段 5 的派工指示反覆強調「不要寫不論實作對錯都會通過的假斷言」、計畫還訂了三條測試分層界線來防它 —— 結果自己在 T08 寫了一個，並躲過了自我檢查，因為它看起來像在斷言一件有意義的事。

這正是 AGENTS.md 所述「對抗同一代理鏈自寫 AC ＋ 實作 ＋ 驗收之自洽偏誤」的具體體現。

### 本輪外審的覆蓋限制（待辦，非免責）

codex 自述：唯讀沙箱下 `npm run test:unit` 因 `EPERM` 無法執行，**本輪 findings 全數來自靜態閱讀，未經引擎端實際執行驗證**。靜態閱讀能找出讀碼即可判定的缺陷，但對「執行時才浮現」的問題（競態、非同步順序、真實瀏覽器行為差異）沒有覆蓋。

依指引「未涵蓋路徑清單是待辦，不是免責聲明」，此限制列入 §6 未竟事項，**不作為結案理由**。

## 6. 結論與放行建議

### 簽核表

| 項目 | 結果 | 證據 |
|---|---|---|
| AC 驗證（6 條） | **全數 Pass** | `docs/artifacts/stage-5-ac-green.txt`；跑 `dist/` 出貨產物 |
| 單元／元件測試 | **283 passed**（28 個測試檔） | `npx vitest run` exit 0 |
| 覆蓋率門檻 | **Pass** | `src/domain/**`、`src/storage/**` 四項指標皆 100%；整體 ≥ 70%；門檻由設定檔強制，未達即建置失敗 |
| compile（型別 ＋ lint） | **Pass** | `pwsh scripts/compile.ps1` exit 0 |
| package | **Pass** | `dist/` 產出，雜湊已記錄 |
| E2E（跑 `dist/`） | **11 passed / 5 skipped** | 6 條 AC ＋ 2 條 NFR ＋ 3 條效能量測；skipped 為框架既存範例（decisions D002） |
| run／stop 腳本 | **Pass** | 階段 3.5 實跑驗證：run → HTTP 200 → stop → 連線被拒 → 狀態檔清除 |
| NFR 逐指標 | **8 項 PASS、1 項 NOT_MEASURED** | 見 §4 |
| SD 合規對照（D1~D8） | **完成** | 見 §5a；所有「偏離」皆有紀錄連結，**無無紀錄偏離** |
| **外部審查** | **`docs/07c-reverify-codex.md`** | ← 依規則此欄只准填複審檔路徑，禁止自填結論 |

### 放行建議：**GO**

**判定依據**：

1. 6 條 AC 全數 Pass，且執行於 `vite build` 的出貨產物而非 dev server（SD §7.4）。
2. 覆蓋率門檻由設定檔強制且通過；本專案期間該門檻曾**兩度真的擋下建置**，非裝飾。
3. SD 合規對照 D1~D8 完成，任一「偏離」皆連結至 `05-impl-log.md` §2 或 `04-dev-plan.md` §1.2。SD §4.4（多分頁）為刻意未實作且已於階段 4 計畫明列，**非遺漏**。
4. 外部審查（**異家**，Codex／OpenAI）Gate **通過**：Critical 0；High 2 筆（F1、F2）**均已 RESOLVED 並經同一引擎複審閉環**；Medium 2 筆均已 RESOLVED；Low 2 筆記錄並風險接受。
5. 引擎為異家且已閉環，**不需要**「GO（同源外審）」降級標示。

### ⚠ 本 GO 不涵蓋的範圍（請一併納入判斷）

這三項**不會因為 GO 而消失**，列此避免綠燈被誤讀：

1. **NFR-08 為 `NOT_MEASURED`，不是 PASS。** Chrome 與 Edge 本機皆已安裝，但 Playwright 以 channel 啟動時行程立即被關閉（環境限制）。內建 Chromium 全綠僅為部分佐證。**若交付環境需要 Chrome／Edge 的明確保證，此項須於可啟動系統瀏覽器的環境重跑後才成立。**
2. **外部審查全部來自靜態閱讀。** codex 三輪皆因唯讀沙箱 `EPERM` 無法執行 Vitest 或 `vite build`。它抓到的（規格缺口、假斷言、`Date.parse` 正規化陷阱）都是讀碼可判定的類型；**競態、非同步順序、真實瀏覽器行為差異這三類，本次外審一條都沒覆蓋。**
3. **AC 全過 ≠ 需求全數驗收。** AC 上限 6 條（使用者於階段 1 訂定）導致 FR-25／FR-27／FR-28 與全部 9 條 NFR 無 AC 覆蓋，改以補充測試涵蓋（`02-sa-spec.md` §10.1）。AC-06 的「1:1 還原」為抽樣驗證 —— `ui-requirements.md` §1~§12 共 100+ 條，僅抽驗約 10 項。

### 缺陷處理總結

| 來源 | Critical | High | Medium | Low |
|---|---|---|---|---|
| 外部審查（codex） | 0 | 2（**均已 RESOLVED**） | 2（**均已 RESOLVED**） | 2（風險接受） |
| 內部驗證 | 0 | 0 | 0 | 0 |

**阻斷級缺陷 0 筆未處理。**

## Handoff Notes（給下一個 Revision／維運的提示）

### 未竟事項（建議納入下一 Phase／Revision）

| # | 項目 | 來源 | 建議 |
|---|---|---|---|
| 1 | **NFR-08 於可啟動系統瀏覽器的環境重跑** | §4.2 | `$env:NFR_BROWSERS=1; npx playwright test`；此為目前唯一未量測的 NFR |
| 2 | **在可執行測試的沙箱重跑一輪外審** | `07c` 未涵蓋路徑 #1 | 本次三輪全為靜態閱讀，執行期問題未覆蓋 |
| 3 | **時區回歸防護**（F5） | 外審 finding F5，複審判 NOT RESOLVED 但認同延後 | 導入 CI 時加入 `TZ=Asia/Taipei` 與 `TZ=America/Los_Angeles` 兩組矩陣 |
| 4 | **多分頁 last-write-wins** | SD §4.4【待確認】 | 若要處理，最低成本方案為監聽 `window` 的 `storage` 事件並整份重載 ＋ 提示；屬 Phase 2 |
| 5 | **AC-06 未抽樣到的視覺條目** | §2 備註 | `ui-requirements.md` §1~§12 尚有約 90 條未被 AC 直接驗證 |
| 6 | **逐 action 的回滾測試**（F6） | 外審 finding F6，判 PARTIALLY RESOLVED | 目前七個寫入 action 共用單一 `mutate()`；若日後拆分回滾實作，須補逐 action 測試 |

### 技術債（承 `05-impl-log.md` §5）

| # | 項目 | 觸發條件 |
|---|---|---|
| TD-01 | `parseState` 的遷移邏輯只能處理「無 migration」情境 | **新增第一個實際 migration 時必須改回迴圈**，否則多版跨越（v1 資料遇上 v3 程式）只會套用一段 |
| TD-02 | L1 元件有兩種取值模式並存（`TopBar` 走 props，其餘直接呼叫 store） | 若日後元件數量增長導致混淆，再統一 |
| TD-03 | 框架基線的 `user-login` 範例測試仍在 repo | 使用者明確授權後即可刪除；目前每次 E2E 多 5 個 skipped |

### 維運須知

- **`schemaVersion` 是唯一的資料遷移接點**（`storage/scheduleStorage.ts`）。任何 `Todo`／`Category` 的結構變更都必須升版並登錄 migration，否則舊資料會被 `parseState()` 拒絕並靜默走 seed —— 使用者會看到「資料全部消失」。
- **`parseState()` 是執行期資料權威**，禁止在其他位置對 storage 資料做型別斷言。本次外審的兩條 High 有一條就出在這道防線不夠嚴。
- **07:00 捲動依賴 `App.vue` 用 `v-if` 切換檢視**（DEV-07）。若有人改成 `v-show`，捲動會靜默失效且無測試會紅 —— 這是目前最脆弱的隱性相依。
- **格式化定死值集中在 `domain/constants.ts`**（SD §10.2）。EN DASH（U+2013）與 hyphen 在等寬字型下無法目視分辨，改動前務必看該檔的碼位斷言測試。

### 給下一輪外審的重點提示

`07c` 的「未涵蓋路徑」清單是**待辦而非免責聲明**。下一輪若有可執行測試的環境，建議直接從該清單第 1 項（執行期行為）與第 5 項（時區回歸）切入 —— 依指引實證，下一輪外審很可能就從那份清單裡找到缺陷。

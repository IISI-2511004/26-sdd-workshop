# 外部審查複審產出（codex）

> **本檔為唯讀複審產出**。初審原文見 `docs/07a-review-raw-codex.md`；triage 裁定見 `docs/07b-response.md`。
> 原始 transcript：`docs/07c-raw-output-codex.txt`（輪 2，817KB）、`docs/07c-raw-output-codex-round3.txt`（輪 3）。

## 複審條件聲明

| 項目 | 內容 |
|---|---|
| 複審引擎 | **與初審相同**：OpenAI Codex CLI 0.145.0-alpha.18（`bin\5dee10576ec7a5b8\codex.exe`） |
| 執行模式 | **與初審相同**：`codex exec -s read-only -C <專案根>` |
| 與實作 agent 同源 | 否（異家） |
| 複審輪次 | 輪 2（F1~F6 全項）、輪 3（scoped，僅 F1 的殘留修正） |

> **驗證條件與初審一致**是複審有意義的前提 —— 換一組較寬鬆的條件，「修好了」就無從比較。三輪皆使用同一執行檔、同一沙箱模式、同一工作目錄。

### 引擎自述的驗證限制（三輪一致）

codex 三輪皆回報：唯讀沙箱下 `npm run test:unit` 因無法建立 `node_modules/.vite-temp` 而以 `EPERM` 終止。**因此三輪的結論全數來自靜態閱讀與型別檢查／建置，未經引擎端實際執行測試驗證。**

輪 2 與輪 3 中 codex 確實執行了 shell 命令（`git show`、`Select-String`、讀取原始碼、`npm run typecheck`、`npm run build`，並自行撰寫 node 腳本實測 `Date.parse()` 邊界），故此為**read-only 沙箱的環境限制，非引擎能力限制**。

---

## 輪 2 複審結論（F1 ~ F6 全項）

| Finding | 初審 severity | **複審判定** | 依據 |
|---|---|---|---|
| **F1** | High | **PARTIALLY RESOLVED** | 日期／時間／長度／唯一性檢查皆已生效，但殘留兩點（見下 §R） |
| **F2** | High | **RESOLVED** | 所有 production `validateTodo()` 呼叫端（`TodoFormDialog.vue:121`、`useSchedule.ts:146`／`:169`）皆已帶入 categories；`createTodo`／`updateTodo` 在進入 `mutate()` 前驗證，**無孤兒 categoryId 的繞過路徑** |
| **F3** | Medium | **RESOLVED** | `useSchedule.ts:120-142` 於 storage 為空或 `parseState()` 回 null 時寫回；`save()` 失敗僅 log 不阻斷啟動，與宣稱相符 |
| **F4** | Medium | **RESOLVED** | `App.spec.ts:73-106` 以 global mixin 真實計數 `DayView` 的 mounted／unmounted；**若改成以 theme 為 key 造成重掛載會使斷言失敗**，確認非假斷言 |
| **F5** | Low | **NOT RESOLVED**（裁定合理） | 測試檔仍未加入非 UTC 環境，回歸防護缺口依舊；但複審認同「採納但延後」作為低風險延後是合理判斷 |
| **F6** | Low | **PARTIALLY RESOLVED**（裁定合理） | 已補上 theme 快照斷言；複審認同「七個 action 共用同一 `mutate()`、逐一測等於重複」的理由成立，惟逐 action 測試仍有防未來遺漏的價值，故維持 PARTIALLY |

### 輪 2 指出的「修正本身引入的新問題」

複審在 F1 的修正範圍內指出兩點殘留：

- **R-1**：`validation.ts` 的 `isRealCalendarDate()` 因 JS `new Date(y, ...)` 對 0~99 年的兩位數年份相容規則，會**誤擋合法的四位數早期年份**（0001~0099）。
- **R-2**：`scheduleStorage.ts` 的 `isIsoTimestamp` 以 `!Number.isNaN(Date.parse(v))` 冒充 ISO 8601 驗證 —— 會接受 `August 5, 2026`、`08/05/2026` 等非 ISO 格式，也會把 `2026-02-31T00:00:00.000Z` 正規化成 `2026-03-03` 後回傳有效值。

複審明確表示：**未發現** `validateTodo` 呼叫端遺漏、F3 寫回覆蓋合法資料、E-08 接線遺漏、F4 假斷言殘留。

## <a id="R"></a>主流程對輪 2 殘留的處置

**兩點皆經實測確認屬實**（非誤判）：

```
=== isIsoTimestamp 現行實作：!Number.isNaN(Date.parse(v)) ===
接受  "2026-02-31T00:00:00.000Z" -> 2026-03-03T00:00:00.000Z
接受  "August 5, 2026"           -> 2026-08-04T16:00:00.000Z
接受  "08/05/2026"               -> 2026-08-04T16:00:00.000Z

=== isRealCalendarDate 對早期年份 ===
0050 -> getFullYear()= 1950  誤擋
0099 -> getFullYear()= 1999  誤擋
0100 -> getFullYear()=  100  通過
```

### 為何不以「我方 severity 可覆寫外部」直接放行

triage 規則允許主流程覆寫外部給定的 severity。就實務影響而言，這兩點確實偏低 —— `createdAt`／`updatedAt` 僅用於種類清單排序，年份 0050 對個人行事曆也不具現實意義。**但用「覆寫 severity」來繞過剛被指出的缺陷，與照單全收同屬壞的 triage。** 兩點合計不到 20 行修正，成本遠低於辯論成本，且修掉之後 F1 才算真正閉環。

### 處置（commit `416cfc9`）

| 殘留 | 修正 |
|---|---|
| R-1 | `isRealCalendarDate()` 於逐欄比對前補一次 `dt.setFullYear(y)`，繞開 ECMA-262 的兩位數年份相容規則；不影響月底／閏年的正規化偵測 |
| R-2 | `isIsoTimestamp` 改為嚴格格式比對（`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$`）＋ `toISOString()` 往返比對 —— 被正規化過的值與原字串不同即可識破 |

新增 5 條反例測試（早期年份合法／不存在日期仍擋、非 ISO 格式、缺毫秒、行事曆上不存在的時戳）。**283 個測試全綠，`src/domain` 與 `src/storage` 覆蓋率維持 100%。**

---

## 輪 3 複審結論（scoped：僅 F1 的殘留修正，commit `416cfc9`）

| 殘留 | **複審判定** | 依據 |
|---|---|---|
| **R-1** `isRealCalendarDate()` 誤擋早期年份 | **RESOLVED** | 補 `setFullYear(y)` 後，實測 0001／0050／0099 等早期年份正確通過；同時仍擋下月底越界，且 Gregorian 閏年規則（4／100／400）邊界正確 —— 0100、1900 拒絕，0004、2000 接受 |
| **R-2** `isIsoTimestamp` 以 `Date.parse` 冒充 ISO 驗證 | **RESOLVED** | 改為固定格式正則 ＋ `toISOString()` 往返比對後，實測擋下 `August 5, 2026`、`08/05/2026`、`2026-02-31T...`（原會被正規化成 3/3）、非閏年 2/29、`24:00`、閏秒、負年份／擴展年份、帶時區 offset 的 ISO 變體；同時正確接受本應用實際寫入的 canonical UTC 格式與合法閏日 |

**新引入問題**：複審明確回報「**未發現** runtime 或驗證邏輯上的新問題」。

> **一則值得記錄的插曲**：codex 在輪 3 自行撰寫暴力掃描腳本驗證 `isRealCalendarDate()`，一度回報 24 筆 MISMATCH。但它隨後查出那是**自己驗證腳本中對 `y < 100` 的期望值公式有瑕疵**，而非被審程式碼的問題，於是改以逐項顯式案例確認實作行為正確，**未把該錯誤結果當作結論依據**。這是外審引擎自我修正的正面例子 —— 若它照單報出那 24 筆，主流程就得多花一輪 triage 才能化解。

### 輪 3 的執行證據

codex 確實執行了 shell 命令：先因 git "dubious ownership" 失敗一次，改以 `git -c safe.directory=... show 416cfc9` 成功讀出實際 diff；自行撰寫 Node 腳本對兩個函式做獨立輸入矩陣實測（涵蓋時區 offset、閏秒、負年份、極端年份、0001~9999 逐年月底／閏年掃描）；`npm run typecheck`（`vue-tsc --noEmit`）成功執行，`npm run test:unit` 與 `npm run build` 仍因唯讀沙箱 `EPERM` 受阻（與前兩輪一致）。

---

## finding F1 最終判定

### **RESOLVED**

輪 2 判 PARTIALLY RESOLVED → 主流程修正兩點殘留（`416cfc9`）→ 輪 3 scoped 複審確認 R-1、R-2 皆 RESOLVED 且無新引入問題。

---

## 逐項最終狀態

| Finding | 初審 severity | 我方 severity | **最終狀態** | 閉環方式 |
|---|---|---|---|---|
| **F1** | High | High | **RESOLVED** | 修正 ＋ 輪 2 ＋ 輪 3 scoped 複審 |
| **F2** | High | High | **RESOLVED** | 修正（含上游 Revision R3）＋ 輪 2 複審 |
| **F3** | Medium | Medium | **RESOLVED** | 修正 ＋ 輪 2 複審 |
| **F4** | Medium | Medium | **RESOLVED** | 修正 ＋ 輪 2 複審 |
| **F5** | Low | Low | **延後（風險接受）** | 複審認同延後裁定合理；實作本身正確，缺的是回歸防護強度 |
| **F6** | Low | Low | **部分採納（風險接受）** | 複審認同打折理由成立；已補上原本漏掉的 theme 斷言 |

## Gate 結論

| 條件 | 結果 |
|---|---|
| 三方確認（外部提 ＋ 主流程採納 ＋ 屬本階段範圍）之 **Critical** | **0 筆** |
| 同上之 **High** | **2 筆（F1、F2）→ 均已 RESOLVED 並經同一引擎複審閉環** |
| **Medium** | 2 筆（F3、F4）→ 均已 RESOLVED |
| **Low** | 2 筆（F5、F6）→ 記錄 ＋ 風險接受 |
| Phase-scope 澄清項 | 0 筆 |

### **Gate：通過（無阻斷級未處理項）**

**同源降級標示判定**：本輪外審引擎為 **Codex／OpenAI**，與實作 agent（Claude／Anthropic）**異家**，且已閉環（本檔即為對應後綴的 `07c-reverify-codex.md`，且無阻斷級 findings 殘留）。依 AGENTS.md v1.5，**不需要**「GO（同源外審）」降級標示。

---

## 未涵蓋路徑（待辦，非免責聲明）

依指引「`07c` 誠實列出的未涵蓋失敗路徑，下一輪外審很可能就從那份清單裡找到缺陷 —— 列出來之後要去看，不是列出來就結案」，本輪誠實列出：

1. **執行期行為完全未經外審驗證**。codex 三輪皆因唯讀沙箱 `EPERM` 無法執行 Vitest 或 `vite build`，findings 全數來自靜態閱讀、型別檢查與自撰的 Node 實測腳本。**競態、非同步順序、真實瀏覽器行為差異這三類問題，本次外審一條都沒覆蓋到。**
2. **多分頁 last-write-wins**（SD §4.4）刻意未實作，外審亦未觸及。兩個分頁同時開啟時，後寫入者會整份覆蓋先前者。
3. **視覺 1:1 還原僅抽樣驗證**。`ui-requirements.md` §1~§12 共 100+ 條描述，AC-06 抽驗約 10 項；外審未涵蓋視覺層。
4. **NFR-08（Chrome／Edge channel）未量測**，屬環境限制；外審亦在同一環境內執行，無法補足。
5. **F5 的時區回歸防護缺口仍在**：測試未在非 UTC 環境執行過，`toISOString()` 誤用的回歸目前擋不住。

**建議**：若日後有可執行測試的沙箱環境，優先從第 1 項與第 5 項重跑一輪外審。

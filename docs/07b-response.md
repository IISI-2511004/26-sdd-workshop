# 外部審查回應與 triage 裁定

> 初審原文：`docs/07a-review-raw-codex.md`（原始 transcript：`docs/07a-raw-output-codex.txt`）
> 複審產出：`docs/07c-reverify-codex.md`

## 1. 分流總表

| ID | 外部 severity | **我方 severity** | 裁定 | 處置 | commit |
|---|---|---|---|---|---|
| F1 | High | **High** | **採納** | 強化 `parseState()` 語意驗證 ＋ 11 條竄改反例測試 | `2241b50` |
| F2 | High | **High** | **採納（上游缺漏 → Revision R3）** | 新增 E-08、`validateTodo` 收 categories | `2241b50` |
| F3 | Medium | **Medium** | **採納** | `loadState()` 於 seed／復原後寫回 storage | `2241b50` |
| F4 | Medium | **Medium** | **採納** | 改為觀測真實生命週期計數，消除假斷言 | `2241b50` |
| F5 | Low | **Low** | **採納但延後** | 記入 backlog，理由見 §3 | — |
| F6 | Low | **Low** | **打折（部分採納）** | 理由見 §3 | — |

**commit 切分說明**：外審規則要求「每個 finding 的修正對應獨立 commit」。F1~F4 合為單一 commit，原因是檔案重疊無法乾淨切分（`validation.ts` 為 F1／F2 共用，`useSchedule.ts` 為 F2／F3 共用）。已於本檔 §2 逐條標明各 finding 對應的檔案與行為變更，維持 finding ↔ 處置 ↔ 檔案的可追溯性。

## 2. 逐條驗證紀錄與裁定理由

### F1（High）`parseState()` 接受語意上不合法的日期、時間與欄位內容 —— **採納**

**VERIFY**：核對 `src/storage/scheduleStorage.ts` 原始碼，確認為真。

```ts
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/   // '2026-13-99' 完全符合
const TIME_RE = /^\d{2}:\d{2}$/          // '25:99' 完全符合
```

`subject` 只檢查 `typeof === 'string'`（空字串通過）、`createdAt` 同樣只檢查型別、id 唯一性完全未檢查。**外部 finding 全數屬實，無誤判。**

**我方 severity 維持 High**：`parseState()` 是 SD §3.1 明定的「執行期資料權威」，其存在目的就是擋住被竄改的資料。它擋不住的部分，等於這道防線在該範圍內不存在。

**處置**（`src/storage/scheduleStorage.ts`、`src/domain/validation.ts`）：
- 新增 `isRealCalendarDate()`：以拆出的年月日建構本地 `Date` 再逐欄比對 —— `new Date(2026, 1, 31)` 會被 JS 正規化成 3/3，逐欄比對即可識破。
- 新增 `isValidClockTime()`：明確檢查小時 `0~23`、分鐘 `0~59`。
- `parseState()` 補上：`name`／`subject` 非空白且長度合規、`createdAt`／`updatedAt` 須為可解析的 ISO 8601、Category 與 Todo 的 `id` 各自唯一（以 `Set` 檢查）。
- 依 codex 建議新增 **11 條竄改反例測試**（`tests/unit/storage/scheduleStorage.spec.ts`），每一種不合法輸入各一條。

### F2（High）寫入 action 可建立指向不存在種類的 Todo —— **採納，且屬上游缺漏**

**VERIFY**：核對 `src/domain/validation.ts`，`validateTodo()` 只檢查 subject／date 非空／endTime > startTime，**完全沒有 `categoryId` 相關的任何一行**。確認為真。

**這不只是實作疏漏，是規格缺口。** BR-03 原文為「每筆待辦必須歸屬於**恰好一個既有的**事項種類」，但 §5.3 的 FR-17 驗證清單只列了三項，「既有」這個限定詞從未被展開成任何可執行的規則。SD §8.2 的 INV-01 更明確寫著「由 FR-21 步驟 1 保證：被引用的種類不可刪除」——**只考慮了刪除端，沒考慮建立端**。

依處置路由「採納但屬上游缺漏 → 回 Revision 對應上游交付物 ＋ 修」，已於 `docs/02-sa-spec.md` 新增 **Revision R3**：新增錯誤碼 E-08、補充 FR-17 的驗證項、補充 §3.4 檢查清單。

**我方 severity 維持 High**：雖然正常 UI 操作不可達，但 codex 指出的連鎖後果是真的 —— 孤兒參照寫入後，下次重整時 `parseState()`（現已強化）會拒絕整份資料並改走 seed，使用者會看到**所有資料憑空消失**。

**處置**：`validateTodo(input, categories)` 新增第二參數，於 E-03 之後檢查 `categoryId` 存在性，否則回 E-08；`useSchedule` 的 `createTodo`／`updateTodo` 與 `TodoFormDialog` 皆帶入目前 categories。新增 12 條測試（`tests/unit/domain/calendarValidity.spec.ts`）。

> **E-08 為何不新增 AC**：AC 上限 6 條為使用者於階段 1 訂定的硬約束，且 E-08 在 UI 上不可達（種類欄是 `<select>`），寫成 E2E 驗收條件並無意義。改以單元測試覆蓋，並於 Revision R3 明載此取捨。

### F3（Medium）seed 與損毀復原沒有寫回 localStorage —— **採納**

**VERIFY**：確認為真，且**這正是我方已自行登錄的 OPEN-01**（`docs/05-impl-log.md` §3）。

值得記的是：我當初的判斷是「目前無可觀測後果，且啟動時寫入的失敗語意無處安放，故不逕自變更」。**codex 補上了我沒想到的第三個後果**——

> 損毀字串會一直留在 localStorage，每次啟動都重新報錯並產生新的 UUID。

這個後果我漏了。損毀資料若不覆寫，使用者每次開啟都會踩到同一顆地雷，`console.error` 永遠不停。這使原本「無可觀測後果」的判斷不成立。

至於「失敗語意無處安放」的顧慮，重新檢視後發現 **SD §9 已有等價先例**：`setTheme` 的 persist 失敗因無對話框可承載，既定處置就是「僅 `console.error`」。啟動階段套用同一語意即可，不需要新的設計決策。

**處置**：`loadState()` 於偵測到「storage 為空或內容無法解析」時，把載入結果寫回；寫入失敗只記 `console.error`，不阻斷啟動。

### F4（Medium）主題切換「不重新掛載」測試是假斷言 —— **採納**

**VERIFY**：核對 `tests/component/App.spec.ts:73`，確認為真：

```ts
const onMountedSpy = vi.fn()
const wrapper = mount(App, ...)
onMountedSpy(wrapper.vm)                                  // 測試自己放進去
...
expect(wrapper.vm).toBe(onMountedSpy.mock.calls[0]![0])   // 再自己拿出來比
```

同一個值自己比自己，**不論主題切換有無造成重新掛載都會通過**。

這條特別值得記下來：整個階段 5 我在派工指示裡反覆強調「不要寫不論實作對錯都會通過的假斷言」、在計畫裡訂了三條測試分層界線來防它，結果**自己在 T08 寫了一個**。而且它躲過了我自己的全部檢查 —— 因為它看起來像在斷言一件有意義的事。**這是異家外審最直接的價值證明：同一條代理鏈看不見自己的盲點。**

**處置**：改以 global mixin 掛上真實的 `mounted`／`unmounted` hook，計數 `DayView` 的掛載次數；切換主題後斷言 mounted 次數未增加、unmounted 次數仍為 0。並先斷言 `mountedAfterInit > 0`，確保觀測點本身有效（否則「次數沒變」在從未掛載時也成立，又是一個假斷言）。

### F5（Low）UTC／本地時區測試不足 —— **採納但延後**

**VERIFY**：確認為真。`new Date('2026-08-05T23:30:00')` 依 ECMA-262 以本地時間解析；若測試在 `TZ=UTC` 環境執行，本地日期與 UTC 日期相同，即使實作誤用 `toISOString()` 也測不出來。

**延後理由**：真正的修法是「在多個明確非 UTC 的 `TZ` 下各跑一次測試」，這需要調整 npm scripts 與 CI 設定（目前專案無 CI）。屬測試基礎建設變更，不是本階段範圍內的缺陷修正。實作本身**已經是正確的**（codex 第 1 項檢查結論明確寫「實作未發現問題，未使用 `toISOString()`」），這條是**回歸防護強度不足**，非現存缺陷。

**Backlog**：於 `docs/06-test-report.md` 的「未竟事項」登錄，建議於導入 CI 時一併加入 `TZ=Asia/Taipei` 與 `TZ=America/Los_Angeles` 兩組矩陣執行。

### F6（Low）回滾測試只覆蓋 `createTodo()` —— **打折（部分採納）**

**VERIFY**：部分屬實。`tests/unit/composables/useSchedule.spec.ts` 案例 14 確實只讓 `createTodo` 的 `save()` 失敗，且只比對 todos 與 categories，未比對 theme。

**打折理由**：codex 建議「table-driven 逐一測試七個寫入 action」。核對實作後認為**收益與成本不成比例**——七個 action **全部**經由同一個 `mutate()` wrapper，回滾邏輯只有一份（`useSchedule.ts` 的 `mutate` 函式），且該函式一次還原 todos、categories、theme 三者。逐一測七個 action 測到的是同一段程式碼七次，屬重複測試而非新增覆蓋。codex 缺少的脈絡是：它從外部看不出這七個 action 共用單一回滾實作。

**但有一項採納**：原案例確實漏了 `theme` 的比對，而 `theme` 是 `mutate()` 快照的三個欄位之一。這是真實的覆蓋缺口。

**處置**：於既有案例 14 補上 `theme` 的還原斷言（不新增七條重複測試）。此為 Low，依 gate 規則屬「記錄 ＋ 風險接受」範圍，不阻斷放行。

## 3. Gate 判定

| 條件 | 結果 |
|---|---|
| 三方確認（外部提 ＋ 主流程採納 ＋ 屬本階段範圍）之 **Critical** | 0 筆 |
| 同上之 **High** | 2 筆（F1、F2）→ **均已修正並重驗** |
| Medium | 2 筆（F3、F4）→ 均已修正 |
| Low | 2 筆（F5 延後、F6 打折並部分採納）→ 記錄 ＋ 風險接受 |
| Phase-scope 澄清項 | 0 筆 |

**阻斷級（Critical／High）皆已處理**，待同一引擎複審確認後方可 GO。複審結果見 `docs/07c-reverify-codex.md`。

## 4. 對「未涵蓋路徑」的態度

指引明訂：「未涵蓋路徑清單是待辦，不是免責聲明」。本輪 codex 自述的驗證限制為「唯讀沙箱下 `npm run test:unit` 因 EPERM 無法執行，結論全來自靜態閱讀」。

**這意味著本輪 findings 沒有任何一條經過引擎端的實際執行驗證。** 靜態閱讀能找出 F1／F2／F4 這類「讀碼即可判定」的缺陷，但對「執行時才浮現」的問題（競態、非同步順序、真實瀏覽器行為差異）沒有覆蓋。此限制已如實記入 `07a` 的引擎聲明區塊，並列入 §5 未竟事項，不作為結案理由。

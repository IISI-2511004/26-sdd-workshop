# 階段 3.5：驗收先行（建立失敗中的驗收測試骨架）— 中立執行指引

## 目的

在實作前，依驗收條件（AC）建立「會失敗」的驗收測試骨架，確保先紅後綠有客觀證據，避免實作完成後才臨時補測試、導致測試向實作妥協。型態對應：web/UI＝E2E 測試、CLI＝行程級測試、API＝整合測試。

## 輸入

`docs/02-sa-spec.md`（或等價 spec 文件）之 FR/AC 清單。

## 步驟

1. **解析 Spec**：讀取標題（第一行 `# {主題名稱}`，作為測試套件名稱）、FR-xx 清單（功能需求區段）、AC-xx 清單（驗收條件區段，含 Given/When/Then）。
2. **建立 FR → AC 映射（`[FR-xx]`/`[AC-xx]` 標記映射，不依區段位置）**：解析每條 AC 標題的 `[FR-xx]` 標記，歸屬對應 FR；標記為 `[FR-03, FR-05]` 則同一條 AC 歸入多個 FR。標記為 `[FR-?]`、無標記，或標記的 FR 不存在時，歸入獨立「未對應 AC」分組，並在完成後的提示中列出。**即使來源 spec 採用不同章節編號慣例**（例如以 §3/§8 的 UC 結構取代 §5/§10 的 FR/AC 結構），仍以 AC 標題上的 `[FR-xx]`／`[AC-xx]` 標記歸屬，不依賴區段位置判斷。
3. **依系統型態選擇驗收測試層級並產生骨架**：
   - **web/UI 型態**：以 E2E 測試框架（如 Playwright）建立每個 FR 一個 `test.describe` 區塊、每個 AC 一個 `test` 區塊，保留 Given/When/Then 為行內註解。
   - **CLI 型態**：以行程級測試建立骨架——spawn 子行程、驗證 stdout/stderr/exit code。
   - **API 型態**：以整合測試建立骨架——呼叫實際 HTTP 端點或應用內建 client。
   - 骨架中尚未實作的測試一律標記為「待完成／skip」（例如對應框架的 `fixme`/`skip`/`pending` 標記），**不得**標記為「預期失敗」（如 `test.fail()` 類語意）——否則骨架若意外通過會被誤判為錯誤，且無法明確表達「尚未實作」的語意。
4. **建立目錄與檔案**：確認對應測試目錄存在，不存在則建立；依 spec 的主題（topic，去除日期前綴與副檔名）命名寫入骨架檔。
5. **紅燈證據留檔**：首次執行剛產生的骨架，將失敗輸出（stdout/stderr/exit code）存檔留存為證據，commit 並打 tag `stage-3.5-red`。
6. **環境前置守衛**（轉錄自 `docs/00-dev-workflow.md` §6.4）：驗收前先確保執行期等價組態就緒——web：安裝／對齊瀏覽器版本 + 完成 build；CLI/後端：先 build，**對出貨產物跑**（而非直譯或開發模式）。
7. **隱性前處理守則**（轉錄自 `docs/00-dev-workflow.md` §6.4，AC-16 教訓）：行程級/CLI 驗收所用的測試工具本身，可能在執行前對輸入做隱性正規化（例如以會吃掉 `..` 的路徑組合 API 處理路徑），使被測程式收到與撰寫者意圖不符的輸入，甚至以錯誤理由偶然通過（比紅燈更危險）。**守則：斷言「被測程式實際收到的輸入」與「被擋的真實理由」，而非僅斷言結果碼；構造邊界輸入時避免使用會預先正規化路徑的 API。** 此為執行環境/測試環境一致性原則在測試工具層的延伸。
8. 完成後，依專案流程決定 spec 狀態是否推進（如原狀態為「草稿」或「已確認」，可推進為「實作中」）；輸出摘要：共產生幾個分組與幾個測試骨架、列出未映射的 AC（若有）、提示後續步驟。

## 產出（模板/骨架）

檔案：`tests/e2e/{topic}.spec.ts`（web/UI 型態範例；CLI/API 型態依對應測試框架調整，結構原則相同）

```typescript
import { test } from '@playwright/test';
// 補 assertions 時再加回 expect：import { test, expect } from '@playwright/test';

// Spec: {spec 標題}
// 來源: {spec 路徑}
// 產生日期: {YYYY-MM-DD}

test.describe('FR-01 {需求描述}', () => {

  test('AC-01 {測試標題}', async ({ page }) => {
    test.fixme(); // 骨架尚未實作，標示為待完成（會 skip 並列入待修，語意正確）
    // Given: {前置條件}
    // When:  {操作}
    // Then:  {預期結果}

    // TODO: 補充 locators 與 assertions（實作完成後再行補齊）
    await page.goto('/');
  });

});
```

> CLI 型態：以子行程 spawn 對應命令，斷言 stdout/stderr/exit code，並比照上例保留 Given/When/Then 註解與「待完成」標記。
> API 型態：以整合測試呼叫端點，斷言回應狀態碼與內容，同樣保留 Given/When/Then 註解與「待完成」標記。

## DoD

- [ ] 骨架涵蓋全部 AC（含未對應 AC 已明確列出並提示）。
- [ ] 首次執行的紅燈（失敗）輸出已存檔留證。
- [ ] 交付物已 commit，tag `stage-3.5-red` 已建立。

## 交棒提示

- **先完成 AGENTS.md「交棒條件」checklist**（合流→檔案→commit→tag→gate→看板，缺一即未完成），再看下列本階段提示。
- 點出尚未有具體 locator／assertions 的骨架清單，交給實作階段補齊。
- 點出未映射的 AC（若有），提示 spec 需要補充 `[FR-xx]` 標記。
- 提示後續步驟：實作完成後補齊 locators 與 assertions、移除待完成標記、執行測試確認通過、納入 CI 流程。

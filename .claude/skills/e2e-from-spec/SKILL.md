---
name: e2e-from-spec
description: >
  當 spec 已建立、進入實作前需要建立 E2E 驗收測試架構，或要把 FR/AC
  轉成 Playwright 測試骨架時觸發。
user-invocable: true
allowed-tools: Read Write Edit Bash(mkdir:*) Bash(date:*)
argument-hint: [spec 文件路徑]
---

# E2E From Spec — 從規格產生 E2E 測試骨架

讀取已完成的 spec 文件，將 FR / AC 映射為 Playwright TypeScript 測試骨架。

## 行為規則

- 不自行推斷需求，嚴格依據 spec 內容產生
- 每個 FR 產生一個 `test.describe` 區塊
- 每個 AC 產生一個 `test` 區塊，保留 Given/When/Then 為行內註解
- 輸出語言：TypeScript
- 產生日期以 `date +%F` 取得，不要憑記憶填寫
- 完成後不自動銜接下一步，交由使用者決定

## 步驟一：解析 Spec

1. 若 `$ARGUMENTS` 帶入 spec 路徑，直接讀取；否則請使用者指定路徑
2. 從 spec 讀取以下內容：
   - **標題**（第一行 `# {主題名稱}`，作為測試套件名稱）
   - **FR-xx 清單**（`## 5. 功能需求` 區段）
   - **AC-xx 清單**（`## 10. 驗收條件` 區段，含 Given/When/Then）
3. 建立 FR → AC 映射（spec §5 與 §10 為分離區段，**以 AC 標題的 `[FR-xx]` 標記歸屬，不依排列位置**）：
   - 解析每條 AC 標題的 `[FR-xx]` 標記，歸屬對應 FR；標記為 `[FR-03, FR-05]` 則同一條 AC 歸入多個 FR
   - 標記為 `[FR-?]`、無標記或標記的 FR 不存在時，歸入獨立 `test.describe('未對應 AC')` 區塊，並列入步驟三的「未映射 AC」提示

## 步驟二：產生測試骨架

依下列結構產生 TypeScript 測試檔：

```typescript
import { test } from '@playwright/test';
// 補 assertions 時再加回 expect：import { test, expect } from '@playwright/test';

// Spec: {spec 標題}
// 來源: {spec 路徑}
// 產生日期: {YYYY-MM-DD}

test.describe('FR-01 {需求描述}', () => {

  test('AC-01 {測試標題}', async ({ page }) => {
    test.fixme(); // 骨架尚未實作，標示為待完成（Playwright 會 skip 並列入待修）
    // Given: {前置條件}
    // When:  {操作}
    // Then:  {預期結果}

    // TODO: 補充 locators 與 assertions（實作完成後使用 playwright-cli 輔助）
    await page.goto('/');
  });

});
```

> **注意**：用 `test.fixme()` 標示「尚未實作」——它會 skip 該測試並在報告中明確列為待修，語意正確。
> 不要用 `test.fail()`：那代表「預期失敗」，骨架若意外通過反而會被判定為錯誤。實作 assertions 後移除 `test.fixme()`。

## 步驟三：寫出檔案

1. 確認 `tests/e2e/` 目錄存在，不存在則執行 `mkdir -p tests/e2e`
2. 從 spec 路徑取得 topic（去除日期前綴 `YYYY-MM-DD-` 與副檔名 `.md`）
3. 寫入 `tests/e2e/{topic}.spec.ts`
4. 詢問使用者是否將 spec 狀態推進為「實作中」；使用者同意且原狀態為「草稿」或「已確認」時，以 Edit 修改 spec 標頭的狀態欄；其他狀態維持不動並提醒使用者
5. 輸出摘要：
   - 共產生幾個 describe、幾個 test
   - 列出未映射的 AC（若有）
   - 提示後續步驟

## 後續步驟提示（完成後告知使用者）

```
已產生 E2E 測試骨架：tests/e2e/{topic}.spec.ts

後續步驟：
1. 進行功能實作（TDD 單元測試同步進行）
2. 實作完成後，使用 playwright-cli 對 dev 環境操作，補齊 locators 與 assertions
3. 移除各 test 中的 test.fixme() 標記
4. 執行 npx playwright test tests/e2e/{topic}.spec.ts 確認通過
5. 納入 CI 流程
```

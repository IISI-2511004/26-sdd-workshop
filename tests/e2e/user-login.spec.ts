import { test } from '@playwright/test';
// 補 assertions 時再加回 expect：import { test, expect } from '@playwright/test';

// Spec: 使用者登入
// 來源: docs/specs/2026-06-02-user-login.md
// 產生日期: 2026-06-02
// （團隊範例：e2e-from-spec 依 AC 標題的 [FR-xx] 標記產生之骨架，保留作為契約教材）

test.describe('FR-01 使用者可在登入頁輸入帳號與密碼進行登入，驗證通過建立 session', () => {

  test('AC-01 正確帳密可成功登入', async ({ page }) => {
    test.fixme(); // 骨架尚未實作，標示為待完成（Playwright 會 skip 並列入待修）
    // Given: 存在帳號 alice（密碼 correct-password）且未被鎖定
    // When:  在登入頁輸入 alice / correct-password 並送出
    // Then:  登入成功，取得 session cookie

    // TODO: 補充 locators 與 assertions（實作完成後使用 playwright-cli 輔助）
    await page.goto('/');
  });

  test('AC-03 登入成功導向原受保護頁面', async ({ page }) => {
    test.fixme();
    // Given: 未登入狀態下造訪 /settings 被導向登入頁
    // When:  完成登入
    // Then:  導回 /settings 而非 /home
    await page.goto('/');
  });

});

test.describe('FR-02 登入失敗顯示同一則錯誤訊息，不區分失敗原因', () => {

  test('AC-02 錯誤密碼顯示統一錯誤訊息', async ({ page }) => {
    test.fixme();
    // Given: 存在帳號 alice
    // When:  輸入 alice / wrong-password 並送出
    // Then:  顯示「帳號或密碼錯誤」，且與「帳號不存在」情境的訊息完全相同
    await page.goto('/');
  });

});

test.describe('FR-03 登入成功後導向 /home；若原本被攔截自受保護頁面，導回該頁面', () => {

  test('AC-03 登入成功導向原受保護頁面（多 FR 對應：同一 AC 歸入每個 FR 的 describe）', async ({ page }) => {
    test.fixme();
    // Given: 未登入狀態下造訪 /settings 被導向登入頁
    // When:  完成登入
    // Then:  導回 /settings 而非 /home
    await page.goto('/');
  });

});

test.describe('未對應 AC', () => {

  test('AC-04 登入頁可切換密碼顯示／隱藏（標記 [FR-?]，請回 spec 補對應 FR 或確認確實無對應）', async ({ page }) => {
    test.fixme();
    // Given: 停留在登入頁
    // When:  點擊密碼欄位的眼睛圖示
    // Then:  密碼明碼／遮罩切換
    await page.goto('/');
  });

});

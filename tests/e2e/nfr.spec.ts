import { test, expect } from '@playwright/test'
import { TID, ERR, SEED_CATEGORIES } from './testids'
import { seedStorage, gotoApp, FIXED_TODAY } from './helpers'

/**
 * 非功能需求的真實環境驗證（T23）。
 *
 * 為何這條非放 E2E 不可（SD §7.1 落差 G2）：
 * jsdom 的 localStorage 實作**沒有 5MB 配額，也不會拋 QuotaExceededError**。
 * 單元測試只能用替身 mock 拋錯來驗「回滾邏輯」，`save()` 遇到真實配額例外時
 * 的整條路徑從未在真實瀏覽器跑過。本檔補上這一段。
 */

test.describe('NFR / FR-23：localStorage 寫入失敗的真實路徑（E-07）', () => {
  test('配額耗盡時新增待辦顯示 E-07、對話框不關閉、資料不變', async ({ page }) => {
    // Given: 乾淨啟動，seed 出 7 個預設種類
    await seedStorage(page, null)
    await gotoApp(page)
    await expect(page.getByTestId(TID.categoryItem)).toHaveCount(SEED_CATEGORIES.length)

    // And Given: 以填充資料把 localStorage 塞到真的寫不進去為止。
    // 這裡刻意在應用載入「之後」才填充 —— 若在 addInitScript 階段填滿，
    // 應用連自己的 seed 都寫不進去，測到的就不是「新增待辦時配額耗盡」了。
    const filled = await page.evaluate(() => {
      // 逐級縮小區塊把剩餘空間榨乾。只用 64KB 粗粒度填到拋錯，最多仍會留下
      // 近 64KB 空隙，而一筆待辦只佔約 2KB —— 那樣根本不會觸發 QuotaExceededError，
      // 測試會以「沒有錯誤」為由假通過。
      let count = 0
      for (const size of [64 * 1024, 4 * 1024, 256, 16]) {
        const chunk = 'x'.repeat(size)
        try {
          for (;;) {
            window.localStorage.setItem(`__quota_filler_${count}`, chunk)
            count += 1
          }
        } catch {
          // 此粒度已填滿，換更小的區塊繼續
        }
      }
      return count
    })
    expect(filled, '應能寫入若干填充區塊後才觸及配額上限').toBeGreaterThan(0)

    // When: 於此狀態下新增一筆待辦
    await page.getByTestId(TID.addTodoBtn).click()
    await page.getByTestId(TID.todoSubject).fill('配額耗盡測試')
    await page.getByTestId(TID.todoDate).fill(FIXED_TODAY)
    await page.getByTestId(TID.todoStart).fill('09:00')
    await page.getByTestId(TID.todoEnd).fill('10:00')
    await page.getByTestId(TID.todoSave).click()

    // Then: 顯示 E-07、對話框不關閉（斷言被擋的真實理由，而非僅「沒關閉」）
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-07'])
    await expect(page.getByTestId(TID.todoDialog)).toBeVisible()

    // And Then: 記憶體狀態已回滾 —— 關閉對話框後畫面上沒有該待辦
    await page.getByTestId(TID.todoCancel).click()
    await expect(page.getByTestId(TID.eventBlock)).toHaveCount(0)
  })
})

test.describe('NFR-05 / NFR-06：安全面', () => {
  test('儲存內容僅含契約定義的四個頂層欄位，且不含任何憑證欄位', async ({ page }) => {
    await seedStorage(page, null)
    await gotoApp(page)

    // 先觸發一次真實寫入 —— `load()` 於首次啟動只在記憶體 seed，不主動落盤，
    // 因此 localStorage 要到第一個寫入型操作之後才存在（見 05-impl-log OPEN-01）。
    await page.getByTestId(TID.themeLightBtn).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    const raw = await page.evaluate(() => window.localStorage.getItem('personal-schedule'))
    expect(raw).not.toBeNull()

    const parsed = JSON.parse(raw as string) as Record<string, unknown>
    expect(Object.keys(parsed).sort()).toEqual(['categories', 'schemaVersion', 'theme', 'todos'])

    // 不得出現任何疑似憑證的鍵名（NFR-06）
    const serialized = JSON.stringify(parsed).toLowerCase()
    for (const forbidden of ['token', 'password', 'secret', 'credential', 'apikey']) {
      expect(serialized, `儲存內容不得包含「${forbidden}」`).not.toContain(forbidden)
    }
  })
})

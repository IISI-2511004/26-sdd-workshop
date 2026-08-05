import { test, expect } from '@playwright/test'
import { TID, ERR, FMT, SEED_CATEGORIES } from './testids'
import {
  seedStorage,
  readStorageRaw,
  gotoApp,
  captureConsoleErrors,
  makeState,
  makeTodo,
  FIXED_TODAY,
} from './helpers'

/**
 * Spec: 個人待辦事項行事曆管理 — 系統分析規格（SA Spec）
 * 來源: docs/02-sa-spec.md（§10 驗收條件，AC-01 ~ AC-06）
 * 設計: docs/03-sd-design.md（§7 D7 一致性策略、§10.2 格式化定死表）
 * 產生日期: 2026-08-05（階段 3.5 驗收先行）
 *
 * ── FR → AC 映射（依 AC 標題的 [FR-xx] 標記，不依區段位置）────────────────
 *   AC-01 [FR-13, FR-14, FR-15, FR-16]        待辦事項 CRUD 全週期
 *   AC-02 [FR-18, FR-19, FR-20, FR-21]        事項種類 CRUD 與參照完整性
 *   AC-03 [FR-05, FR-07, FR-08, FR-09,
 *          FR-10, FR-11, FR-12]               三種檢視與日期導覽
 *   AC-04 [FR-17, FR-22]                      表單錯誤路徑
 *   AC-05 [FR-03, FR-23, FR-24, FR-26]        持久化與今日基準
 *   AC-06 [FR-01, FR-02, FR-04, FR-06]        視覺規格 1:1 與主題切換
 *   未映射的 AC：無（6 條全數帶標記且引用的 FR 均存在）
 *
 * 分組方式說明：指引原則為「每個 FR 一個 describe」，但本 spec 的 6 條 AC 合計
 * 覆蓋 22 個 FR，逐 FR 建立 describe 會產生 22 個重複的測試本體。此處改為
 * 「每個 AC 一個 describe，標題列出其完整 FR 集合」——追溯性完全保留，
 * 且不製造重複。未被任何 AC 覆蓋的 FR/NFR 清單見 02-sa-spec.md §10.1。
 *
 * ── 骨架狀態 ────────────────────────────────────────────────────────────
 * 每個 test 以 test.fixme(SKELETON, ...) 標示「尚未實作」（skip 語意，
 * 非「預期失敗」）。設環境變數 RUN_RED=1 可實際執行，用於留存紅燈證據：
 *   PowerShell:  $env:RUN_RED=1; npx playwright test
 *   bash:        RUN_RED=1 npx playwright test
 * 階段 5 實作完成後移除 SKELETON 判斷，測試轉為常態執行。
 */
const SKELETON = !process.env.RUN_RED
const FIXME_REASON = '階段 3.5 驗收骨架：功能尚未實作（設 RUN_RED=1 可取得紅燈證據）'

// ────────────────────────────────────────────────────────────────────────
test.describe('AC-01 [FR-13, FR-14, FR-15, FR-16] 待辦事項 CRUD 全週期', () => {
  test('建立→三檢視與迷你月曆可見→編輯改日期→刪除後全檢視消失', async ({ page }) => {
    test.fixme(SKELETON, FIXME_REASON)

    // Given: 系統中至少存在一個事項種類，定位日期為 D（固定今日 2026-08-05）
    await seedStorage(page, makeState())
    await gotoApp(page)

    // When: 由側邊欄「＋ 新增待辦事項」填入五個欄位並儲存
    await page.getByTestId(TID.addTodoBtn).click()
    await page.getByTestId(TID.todoSubject).fill('專案進度會議')
    await page.getByTestId(TID.todoCategory).selectOption({ label: '工作' })
    await page.getByTestId(TID.todoDate).fill(FIXED_TODAY)
    await page.getByTestId(TID.todoStart).fill('09:00')
    await page.getByTestId(TID.todoEnd).fill('10:00')
    await page.getByTestId(TID.todoSave).click()

    // Then: 對話框關閉、定位日期切至該待辦日期，且三檢視與迷你月曆皆可見
    await expect(page.getByTestId(TID.todoDialog)).toHaveCount(0)
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月5日')

    const dayEvent = page.getByTestId(TID.eventBlock).filter({ hasText: '專案進度會議' })
    await expect(dayEvent).toHaveCount(1)
    await expect(dayEvent.getByTestId(TID.eventTime))
      .toHaveText(`09:00${FMT.EVENT_TIME_DASH}10:00`)

    await page.getByTestId(TID.tabWeek).click()
    await expect(page.getByTestId(TID.weekView).getByTestId(TID.eventBlock)
      .filter({ hasText: '專案進度會議' })).toHaveCount(1)

    await page.getByTestId(TID.tabMonth).click()
    await expect(page.locator(`[data-testid="${TID.monthCell}"][data-date="${FIXED_TODAY}"]`)
      .getByTestId(TID.monthChip)).toContainText('專案進度會議')

    await expect(page.locator(`[data-testid="${TID.miniCalDay}"][data-date="${FIXED_TODAY}"]`))
      .toHaveAttribute('data-has-todo', 'true')

    // And When: 點擊該待辦開啟編輯對話框
    await page.getByTestId(TID.tabDay).click()
    await dayEvent.click()

    // Then: 標題為「編輯待辦事項」、五欄帶入原值、左下角有刪除鈕
    await expect(page.getByTestId(TID.todoDialogTitle)).toHaveText('編輯待辦事項')
    await expect(page.getByTestId(TID.todoSubject)).toHaveValue('專案進度會議')
    await expect(page.getByTestId(TID.todoDate)).toHaveValue(FIXED_TODAY)
    await expect(page.getByTestId(TID.todoStart)).toHaveValue('09:00')
    await expect(page.getByTestId(TID.todoEnd)).toHaveValue('10:00')
    await expect(page.getByTestId(TID.todoDelete)).toBeVisible()

    // And When: 將日期改為 D+5 並儲存
    await page.getByTestId(TID.todoDate).fill('2026-08-10')
    await page.getByTestId(TID.todoSave).click()

    // Then: 定位日期切至 2026-08-10（SA-D4），三檢視同步反映新日期
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月10日')
    await expect(page.getByTestId(TID.eventBlock).filter({ hasText: '專案進度會議' })).toHaveCount(1)

    // And When: 再次開啟並刪除（二次確認，SA-D5）
    await page.getByTestId(TID.eventBlock).filter({ hasText: '專案進度會議' }).click()
    await page.getByTestId(TID.todoDelete).click()
    await expect(page.getByTestId(TID.confirmMessage))
      .toHaveText('確定刪除「專案進度會議」？此操作無法復原。')
    await page.getByTestId(TID.confirmOk).click()

    // Then: 兩層對話框關閉，該待辦自所有檢視消失
    await expect(page.getByTestId(TID.confirmDialog)).toHaveCount(0)
    await expect(page.getByTestId(TID.todoDialog)).toHaveCount(0)
    await expect(page.getByTestId(TID.eventBlock)).toHaveCount(0)
    await page.getByTestId(TID.tabMonth).click()
    await expect(page.getByTestId(TID.monthChip)).toHaveCount(0)
  })
})

// ────────────────────────────────────────────────────────────────────────
test.describe('AC-02 [FR-18, FR-19, FR-20, FR-21] 事項種類 CRUD 與參照完整性', () => {
  test('新增→改色四處同步→被引用時擋刪並零寫入→未被引用可刪', async ({ page }) => {
    test.fixme(SKELETON, FIXME_REASON)

    // Given: 7 個預設種類，且「工作」被 3 筆待辦引用
    const state = makeState({
      categories: SEED_CATEGORIES.map((c, i) => ({
        id: `c-${i}`, name: c.name, color: c.color,
        createdAt: `2026-08-01T00:00:0${i}.000Z`,
      })),
      todos: [1, 2, 3].map((n) => makeTodo({
        id: `t-${n}`, subject: `工作事項 ${n}`, categoryId: 'c-0',
        startTime: `0${n + 7}:00`, endTime: `0${n + 8}:00`,
      })),
    })
    await seedStorage(page, state)
    await gotoApp(page)
    await expect(page.getByTestId(TID.categoryItem)).toHaveCount(7)

    // When: 由側邊欄「＋ 新增」建立「旅遊」、選色盤第三色
    await page.getByTestId(TID.categoryAddBtn).click()
    await page.getByTestId(TID.categoryName).fill('旅遊')
    await page.locator(`[data-testid="${TID.categoryColorSwatch}"][data-color="#e07a5f"]`).click()
    await page.getByTestId(TID.categorySave).click()

    // Then: 出現在清單末端，且待辦表單下拉含「旅遊」
    await expect(page.getByTestId(TID.categoryItem)).toHaveCount(8)
    await expect(page.getByTestId(TID.categoryItem).last()).toContainText('旅遊')
    await page.getByTestId(TID.addTodoBtn).click()
    await expect(page.getByTestId(TID.todoCategory).getByRole('option', { name: '旅遊' })).toHaveCount(1)
    await page.getByTestId(TID.todoCancel).click()

    // And When: 把被 3 筆待辦引用的「工作」改色為 #ef5350
    await page.locator(`[data-testid="${TID.categoryItem}"][data-category-id="c-0"]`).click()
    await page.locator(`[data-testid="${TID.categoryColorSwatch}"][data-color="#ef5350"]`).click()
    await page.getByTestId(TID.categorySave).click()

    // Then: 四處同步更新（BR-07）—— 側邊欄色塊、當日事件方塊、當週事件方塊、當月色籤
    const NEW_RGB = 'rgb(239, 83, 80)'
    await expect(page.locator(`[data-testid="${TID.categoryItem}"][data-category-id="c-0"]`)
      .getByTestId(TID.categorySwatchDot)).toHaveCSS('background-color', NEW_RGB)
    await expect(page.getByTestId(TID.eventBlock).first())
      .toHaveCSS('border-left-color', NEW_RGB)
    await page.getByTestId(TID.tabWeek).click()
    await expect(page.getByTestId(TID.weekView).getByTestId(TID.eventBlock).first())
      .toHaveCSS('border-left-color', NEW_RGB)
    await page.getByTestId(TID.tabMonth).click()
    await expect(page.getByTestId(TID.monthChip).first().locator('span').first())
      .toHaveCSS('background-color', NEW_RGB)

    // And When: 刪除仍被引用的「工作」
    const before = await readStorageRaw(page)
    await page.locator(`[data-testid="${TID.categoryItem}"][data-category-id="c-0"]`).click()
    await page.getByTestId(TID.categoryDelete).click()

    // Then: 顯示 E-05（N=3，須斷言真實理由而非僅「沒關閉」）、對話框不關閉、
    //       且 localStorage 逐位元組相同（證明真的沒寫入）
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-05'](3))
    await expect(page.getByTestId(TID.categoryDialog)).toBeVisible()
    await expect(page.getByTestId(TID.confirmDialog)).toHaveCount(0)
    expect(await readStorageRaw(page)).toBe(before)
    await page.getByTestId(TID.categoryCancel).click()

    // And When: 改為刪除未被引用的「旅遊」（此時種類總數 > 1）
    await page.getByTestId(TID.categoryItem).last().click()
    await page.getByTestId(TID.categoryDelete).click()
    await page.getByTestId(TID.confirmOk).click()

    // Then: 自側邊欄清單與待辦表單下拉移除
    await expect(page.getByTestId(TID.categoryItem)).toHaveCount(7)
    await page.getByTestId(TID.addTodoBtn).click()
    await expect(page.getByTestId(TID.todoCategory).getByRole('option', { name: '旅遊' })).toHaveCount(0)
  })
})

// ────────────────────────────────────────────────────────────────────────
test.describe('AC-03 [FR-05, FR-07, FR-08, FR-09, FR-10, FR-11, FR-12] 三種檢視與日期導覽', () => {
  test('三檢視標題格式→位移量 ±1天/±7天/±1月→今天→點格切當日並捲至 07:00', async ({ page }) => {
    test.fixme(SKELETON, FIXME_REASON)

    // Given: 定位日期為固定今日 2026-08-05（星期三；所屬週為 08-02 日 ~ 08-08 六）
    await seedStorage(page, makeState())
    await gotoApp(page)

    // Then: 三種檢視的區間標題格式（03-sd-design.md §10.2 定死）
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月5日')
    await page.getByTestId(TID.tabWeek).click()
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText(`8月2日${FMT.WEEK_TITLE_DASH}8月8日`)
    await page.getByTestId(TID.tabMonth).click()
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月')

    // And When/Then: 各檢視點「下一頁」的位移量（BR-12）
    await page.getByTestId(TID.nextBtn).click()
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年9月') // 月：+1 月

    await page.getByTestId(TID.tabWeek).click()
    await page.getByTestId(TID.todayBtn).click()
    await page.getByTestId(TID.nextBtn).click()
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText(`8月9日${FMT.WEEK_TITLE_DASH}8月15日`) // 週：+7 天

    await page.getByTestId(TID.tabDay).click()
    await page.getByTestId(TID.todayBtn).click()
    await page.getByTestId(TID.nextBtn).click()
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月6日') // 日：+1 天

    // And When: 點「今天」
    await page.getByTestId(TID.todayBtn).click()
    // Then: 回到系統當日（固定時鐘 2026-08-05）
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月5日')

    // And When: 於當月檢視點擊任一日期格
    await page.getByTestId(TID.tabMonth).click()
    await page.locator(`[data-testid="${TID.monthCell}"][data-date="2026-08-20"]`).click()

    // Then: 定位日期切為該日、檢視切為當日，且時間格捲動位置為 07:00（7 × 48px = 336）
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月20日')
    await expect(page.getByTestId(TID.dayView)).toBeVisible()
    await expect
      .poll(async () => page.getByTestId(TID.timeGrid).evaluate((el) => el.scrollTop))
      .toBe(336)

    // And When: 點迷你月曆任一日期格（FR-05）
    await page.locator(`[data-testid="${TID.miniCalDay}"][data-date="2026-08-25"]`).click()
    // Then: 同樣切為該日的當日檢視
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月25日')
    await expect(page.getByTestId(TID.dayView)).toBeVisible()
  })
})

// ────────────────────────────────────────────────────────────────────────
test.describe('AC-04 [FR-17, FR-22] 表單錯誤路徑', () => {
  test('主旨空白→日期未選→迄時≤起時→種類名稱空白，四種錯誤皆不關閉且零寫入', async ({ page }) => {
    test.fixme(SKELETON, FIXME_REASON)

    // Given: 已開啟新增待辦事項對話框
    await seedStorage(page, makeState())
    await gotoApp(page)
    const before = await readStorageRaw(page)
    await page.getByTestId(TID.addTodoBtn).click()

    // When: 主旨留空並儲存 → Then: E-01，不關閉、未新增
    await page.getByTestId(TID.todoSubject).fill('')
    await page.getByTestId(TID.todoSave).click()
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-01'])
    await expect(page.getByTestId(TID.todoDialog)).toBeVisible()
    expect(await readStorageRaw(page)).toBe(before)

    // When: 填主旨但清空日期 → Then: E-02
    await page.getByTestId(TID.todoSubject).fill('測試待辦')
    await page.getByTestId(TID.todoDate).fill('')
    await page.getByTestId(TID.todoSave).click()
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-02'])
    await expect(page.getByTestId(TID.todoDialog)).toBeVisible()
    expect(await readStorageRaw(page)).toBe(before)

    // When: 迄時等於起時 → Then: E-03
    await page.getByTestId(TID.todoDate).fill(FIXED_TODAY)
    await page.getByTestId(TID.todoStart).fill('09:00')
    await page.getByTestId(TID.todoEnd).fill('09:00')
    await page.getByTestId(TID.todoSave).click()
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-03'])
    await expect(page.getByTestId(TID.todoDialog)).toBeVisible()
    expect(await readStorageRaw(page)).toBe(before)

    // When: 迄時早於起時 → Then: 同樣 E-03
    await page.getByTestId(TID.todoEnd).fill('08:00')
    await page.getByTestId(TID.todoSave).click()
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-03'])
    expect(await readStorageRaw(page)).toBe(before)
    await page.getByTestId(TID.todoCancel).click()

    // And Given/When: 種類對話框名稱留空 → Then: E-04，不關閉、未新增
    await page.getByTestId(TID.categoryAddBtn).click()
    await page.getByTestId(TID.categoryName).fill('   ') // 僅空白字元亦須擋下
    await page.getByTestId(TID.categorySave).click()
    await expect(page.getByTestId(TID.dialogError)).toHaveText(ERR['E-04'])
    await expect(page.getByTestId(TID.categoryDialog)).toBeVisible()
    expect(await readStorageRaw(page)).toBe(before)
  })
})

// ────────────────────────────────────────────────────────────────────────
test.describe('AC-05 [FR-03, FR-23, FR-24, FR-26] 持久化與今日基準', () => {
  test('首次啟動 seed 7 種類→新增/編輯/切主題→重整全數還原且今日為系統當日', async ({ page }) => {
    test.fixme(SKELETON, FIXME_REASON)

    // Given: localStorage 明確為空（斷言前置狀態真的是空的，而非假設）
    await seedStorage(page, null)
    const consoleErrors = captureConsoleErrors(page)
    await gotoApp(page)

    // Then: 自動建立 7 個預設種類、待辦為空、主題深色、今日 = 系統當日
    await expect(page.getByTestId(TID.categoryItem)).toHaveCount(7)
    for (const [i, c] of SEED_CATEGORIES.entries()) {
      const item = page.getByTestId(TID.categoryItem).nth(i)
      await expect(item).toContainText(c.name)
      await expect(item.getByTestId(TID.categorySwatchDot))
        .toHaveAttribute('data-color', c.color)
    }
    await expect(page.getByTestId(TID.eventBlock)).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月5日')
    await expect(page.locator(`[data-testid="${TID.miniCalDay}"][data-date="${FIXED_TODAY}"]`))
      .toHaveAttribute('data-today', 'true')
    expect(consoleErrors, '首次啟動不應產生任何 console.error').toEqual([])

    // When: 新增一筆待辦、編輯其主旨、新增一個種類、切換主題為淺色
    await page.getByTestId(TID.addTodoBtn).click()
    await page.getByTestId(TID.todoSubject).fill('晨間規劃')
    await page.getByTestId(TID.todoDate).fill(FIXED_TODAY)
    await page.getByTestId(TID.todoStart).fill('08:00')
    await page.getByTestId(TID.todoEnd).fill('08:30')
    await page.getByTestId(TID.todoSave).click()

    await page.getByTestId(TID.eventBlock).first().click()
    await page.getByTestId(TID.todoSubject).fill('晨間規劃（已修訂）')
    await page.getByTestId(TID.todoSave).click()

    await page.getByTestId(TID.categoryAddBtn).click()
    await page.getByTestId(TID.categoryName).fill('旅遊')
    await page.getByTestId(TID.categorySave).click()

    await page.getByTestId(TID.themeLightBtn).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    // And When: 重新整理
    await page.reload()

    // Then: 待辦（含編輯後主旨）、種類、淺色主題全數還原；
    //       定位日期重設為系統當日、檢視為當日檢視（anchorDate/viewMode 不持久化）
    await expect(page.getByTestId(TID.eventBlock).filter({ hasText: '晨間規劃（已修訂）' })).toHaveCount(1)
    await expect(page.getByTestId(TID.categoryItem)).toHaveCount(8)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByTestId(TID.rangeTitle)).toHaveText('2026年8月5日')
    await expect(page.getByTestId(TID.dayView)).toBeVisible()

    // And Then: 儲存內容僅含契約定義的四個欄位（NFR-06）
    const raw = await readStorageRaw(page)
    expect(raw).not.toBeNull()
    expect(Object.keys(JSON.parse(raw as string)).sort())
      .toEqual(['categories', 'schemaVersion', 'theme', 'todos'])
  })
})

// ────────────────────────────────────────────────────────────────────────
test.describe('AC-06 [FR-01, FR-02, FR-04, FR-06] 視覺規格 1:1 與主題切換', () => {
  test('版面尺寸抽樣符合 ui-requirements §1~§12→深淺主題色票即時切換', async ({ page }) => {
    test.fixme(SKELETON, FIXME_REASON)

    // Given: 應用已載入（含一筆待辦，供事件方塊尺寸量測）
    await seedStorage(page, makeState({ todos: [makeTodo({ startTime: '09:00', endTime: '09:10' })] }))
    await gotoApp(page)

    // Then: 版面尺寸（G3 —— 一律以真實渲染的 boundingBox 量測，不可用 jsdom）
    expect((await page.getByTestId(TID.sidebar).boundingBox())?.width).toBe(250)
    expect((await page.getByTestId(TID.timeGutter).boundingBox())?.width).toBe(62)

    // 每小時 48px：量測相鄰兩個整點格線的垂直距離
    const hourRows = page.getByTestId(TID.timeGrid).locator('[data-hour]')
    const y0 = (await hourRows.nth(0).boundingBox())?.y ?? 0
    const y1 = (await hourRows.nth(1).boundingBox())?.y ?? 0
    expect(y1 - y0).toBe(48)

    // 事件方塊：左邊框 3px；10 分鐘（8px）之事件須被夾為最小高 28px
    const block = page.getByTestId(TID.eventBlock).first()
    await expect(block).toHaveCSS('border-left-width', '3px')
    expect((await block.boundingBox())?.height).toBe(28)

    // 當月檢視 6×7 = 42 格
    await page.getByTestId(TID.tabMonth).click()
    await expect(page.getByTestId(TID.monthCell)).toHaveCount(42)

    // 對話框寬度 440px / 380px；色票 32×32px 圓形
    await page.getByTestId(TID.addTodoBtn).click()
    expect((await page.getByTestId(TID.todoDialog).boundingBox())?.width).toBe(440)
    await page.getByTestId(TID.todoNewCategoryBtn).click()
    expect((await page.getByTestId(TID.categoryDialog).boundingBox())?.width).toBe(380)
    const swatch = page.getByTestId(TID.categoryColorSwatch).first()
    const swatchBox = await swatch.boundingBox()
    expect(swatchBox?.width).toBe(32)
    expect(swatchBox?.height).toBe(32)
    await page.getByTestId(TID.categoryCancel).click()
    await page.getByTestId(TID.todoCancel).click()

    // When: 點「淺色」→ Then: 不重整即切換為淺色色票
    await page.getByTestId(TID.themeLightBtn).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByTestId(TID.app)).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(page.getByTestId(TID.app)).toHaveCSS('color', 'rgb(32, 33, 36)')

    // And When: 再點「深色」→ Then: 切回深色色票
    await page.getByTestId(TID.themeDarkBtn).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByTestId(TID.app)).toHaveCSS('background-color', 'rgb(26, 28, 30)')
    await expect(page.getByTestId(TID.app)).toHaveCSS('color', 'rgb(232, 234, 237)')

    // And Then: 品牌區與事項種類區存在（FR-04、FR-06）
    await expect(page.getByTestId(TID.brand)).toContainText('行事曆待辦')
    await expect(page.getByTestId(TID.addTodoBtn)).toContainText('新增待辦事項')
    await expect(page.getByTestId(TID.categoryList)).toBeVisible()
    await expect(page.getByTestId(TID.categoryAddBtn)).toBeVisible()
  })
})

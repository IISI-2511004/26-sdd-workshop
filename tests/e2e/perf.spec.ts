import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { TID } from './testids'
import { seedStorage, gotoApp, makeState, makeTodo } from './helpers'

/**
 * NFR-01 ~ NFR-03 效能量測（階段 6 QA）。
 *
 * 本檔是**量測 harness**，非功能測試 —— 階段 6 權限邊界允許「執行測試與撰寫報告」，
 * 不含修改實作碼；本檔未觸及 `src/`。
 *
 * ── 量測方法（對齊 docs/02-sa-spec.md §6 的「量測方法宣告」）──────────────
 *   NFR-01  TTI < 1.5s    樣本 ≥5、暖機 1、production build、7 種類 / 0 待辦
 *   NFR-02  P95 < 100ms   樣本 ≥20、暖機 3、1,000 筆待辦、檢視切換與主題切換
 *   NFR-03  P95 < 100ms   樣本 ≥20、暖機 3、同上資料量、日期導覽
 *
 * **一次操作的量測全部在頁內完成**（單一 `page.evaluate` 內點擊並等到下一個
 * 繪製幀），而非在 Node 端夾住 Playwright 的 click。後者每次呼叫都是一趟 CDP
 * round trip，量到的是「Playwright 通訊開銷 ＋ 應用渲染」的總和 —— 初版就是這樣
 * 量出 105~131ms，與 spec 宣告的「Chrome Performance 面板量測」（頁內時間）
 * 並非同一件事。宣稱與實測不一致者，依階段 6 指引該指標視同 NOT_MEASURED，
 * 故此處改為頁內量測以符合宣告。
 *
 * 等到「下一個繪製幀」採雙重 requestAnimationFrame：第一個 rAF 在本幀繪製前
 * 觸發，第二個才代表含新內容的那一幀已排入繪製。單層 rAF 會低估。
 */

const WARMUP_TTI = 1
const SAMPLES_TTI = 5
const WARMUP_OP = 3
const SAMPLES_OP = 20
const TODO_COUNT = 1000

const TTI_BUDGET_MS = 1500
const OP_BUDGET_MS = 100

function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)
  return sorted[index]!
}

const round = (v: number) => Math.round(v * 10) / 10

/** 於頁內點擊指定 testid 並回傳「點擊 → 下一個繪製幀」的毫秒數 */
async function measureClick(page: Page, testid: string): Promise<number> {
  return page.evaluate((id: string) => {
    return new Promise<number>((resolve) => {
      const el = document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
      if (!el) {
        resolve(Number.NaN)
        return
      }
      const t0 = performance.now()
      el.click()
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve(performance.now() - t0))
      })
    })
  }, testid)
}

/** 產生 1,000 筆合法待辦，分散於當月，供 NFR-02／NFR-03 的資料量條件使用 */
function heavyState() {
  const categories = [
    { id: 'c-perf', name: '工作', color: '#2a78d6', createdAt: '2026-08-01T00:00:00.000Z' },
  ]
  const todos = Array.from({ length: TODO_COUNT }, (_, i) => {
    const day = String((i % 28) + 1).padStart(2, '0')
    const startHour = i % 22
    return makeTodo({
      id: `t-perf-${i}`,
      subject: `效能量測待辦 ${i}`,
      categoryId: 'c-perf',
      date: `2026-08-${day}`,
      startTime: `${String(startHour).padStart(2, '0')}:00`,
      endTime: `${String(startHour + 1).padStart(2, '0')}:00`,
    })
  })
  return makeState({ categories, todos })
}

test.describe('NFR-01 首屏可互動（TTI）', () => {
  test(`TTI < ${TTI_BUDGET_MS}ms（樣本 ${SAMPLES_TTI}、暖機 ${WARMUP_TTI}、7 種類 / 0 待辦）`, async ({
    page,
  }) => {
    // 本項刻意**不安裝固定時鐘**（不走 gotoApp）：
    // `page.clock.install()` 會接管時間來源，使 Performance Timeline 取不到
    // navigation entry（`getEntriesByType('navigation')[0]` 為 undefined）。
    // TTI 量測沒有任何日期斷言，不需要固定時鐘。
    await seedStorage(page, null)
    await page.goto('/')
    await expect(page.getByTestId(TID.app)).toBeVisible()

    const samples: number[] = []
    // 首次導航即暖機樣本；其後以 reload 取樣（initScript 只能安裝一次）
    for (let i = 0; i < WARMUP_TTI + SAMPLES_TTI; i++) {
      if (i > 0) {
        await page.reload()
        await expect(page.getByTestId(TID.app)).toBeVisible()
      }
      // 取「導航開始 → 應用實際渲染完成」而非 `domInteractive`：
      // Vue 於 DOMContentLoaded 之後才掛載，用 domInteractive 會低估 TTI。
      // `performance.now()` 以 timeOrigin（導航開始）為基準，且此處已先等到
      // app 元素可見，故量到的是含掛載與首次渲染的保守值。
      const tti = await page.evaluate(() => performance.now())
      if (i >= WARMUP_TTI) samples.push(tti)
    }

    const value = p95(samples)
    console.log(
      `[NFR-01] samples=${JSON.stringify(samples.map(round))} p95=${round(value)}ms budget=${TTI_BUDGET_MS}ms`,
    )
    expect(value).toBeLessThan(TTI_BUDGET_MS)
  })
})

test.describe('NFR-02 檢視切換與主題切換', () => {
  test(`P95 < ${OP_BUDGET_MS}ms（樣本 ${SAMPLES_OP}、暖機 ${WARMUP_OP}、${TODO_COUNT} 筆待辦）`, async ({
    page,
  }) => {
    await seedStorage(page, heavyState())
    await gotoApp(page)
    await expect(page.getByTestId(TID.dayView)).toBeVisible()

    const viewSamples: number[] = []
    const themeSamples: number[] = []
    const tabs = [TID.tabWeek, TID.tabMonth, TID.tabDay]

    for (let i = 0; i < WARMUP_OP + SAMPLES_OP; i++) {
      const viewMs = await measureClick(page, tabs[i % tabs.length]!)
      if (i >= WARMUP_OP) viewSamples.push(viewMs)

      const themeMs = await measureClick(page, i % 2 === 0 ? TID.themeLightBtn : TID.themeDarkBtn)
      if (i >= WARMUP_OP) themeSamples.push(themeMs)
    }

    const viewP95 = p95(viewSamples)
    const themeP95 = p95(themeSamples)
    console.log(
      `[NFR-02] view p95=${round(viewP95)}ms theme p95=${round(themeP95)}ms n=${viewSamples.length} budget=${OP_BUDGET_MS}ms`,
    )
    expect(viewP95).toBeLessThan(OP_BUDGET_MS)
    expect(themeP95).toBeLessThan(OP_BUDGET_MS)
  })
})

test.describe('NFR-03 日期導覽', () => {
  test(`P95 < ${OP_BUDGET_MS}ms（樣本 ${SAMPLES_OP}、暖機 ${WARMUP_OP}、${TODO_COUNT} 筆待辦）`, async ({
    page,
  }) => {
    await seedStorage(page, heavyState())
    await gotoApp(page)
    // 於當月檢視量測 —— 42 格逐格取待辦是計畫點名的效能熱點
    await page.getByTestId(TID.tabMonth).click()
    await expect(page.getByTestId(TID.monthView)).toBeVisible()

    const samples: number[] = []
    for (let i = 0; i < WARMUP_OP + SAMPLES_OP; i++) {
      const ms = await measureClick(page, i % 2 === 0 ? TID.nextBtn : TID.prevBtn)
      if (i >= WARMUP_OP) samples.push(ms)
    }

    const value = p95(samples)
    console.log(
      `[NFR-03] samples=${JSON.stringify(samples.map(round))} p95=${round(value)}ms budget=${OP_BUDGET_MS}ms`,
    )
    expect(value).toBeLessThan(OP_BUDGET_MS)
  })
})

import { describe, it, expect } from 'vitest'
import {
  PALETTE,
  SEED_CATEGORIES,
  ERROR_MESSAGES,
  WEEKDAY_FULL,
  WEEKDAY_SHORT,
  DASH_WEEK_TITLE,
  DASH_EVENT_TIME,
  HOUR_HEIGHT_PX,
  GUTTER_WIDTH_PX,
  MIN_EVENT_HEIGHT_PX,
  SCROLL_TO_HOUR,
  SUBJECT_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  TIME_MIN_START,
  TIME_MAX_START,
  TIME_MIN_END,
  TIME_MAX_END,
  STORAGE_KEY,
  CURRENT_SCHEMA_VERSION,
  confirmDeleteMessage,
  formatCounter,
  formatEventTime,
  formatMoreCount,
} from '@/domain/constants'
import { ERR, STORAGE_KEY as E2E_STORAGE_KEY, SEED_CATEGORIES as E2E_SEED } from '../../e2e/testids'

describe('T01 色盤與預設種類', () => {
  it('PALETTE 為 10 色且順序符合 BR-06', () => {
    expect(PALETTE).toHaveLength(10)
    expect(PALETTE[0]).toBe('#2a78d6')
    expect(PALETTE[2]).toBe('#e07a5f')
    expect(PALETTE[9]).toBe('#5c6bc0')
  })

  it('SEED_CATEGORIES 為 7 筆且符合 BR-11', () => {
    expect(SEED_CATEGORIES).toHaveLength(7)
    expect(SEED_CATEGORIES[4]).toEqual({ name: '健康/運動', color: '#e0518a' })
  })

  it('SEED_CATEGORIES 的顏色皆取自 PALETTE', () => {
    for (const c of SEED_CATEGORIES) {
      expect(PALETTE).toContain(c.color)
    }
  })
})

describe('T01 錯誤訊息文案（逐字）', () => {
  it('E-03 逐字符合 spec §5.8', () => {
    expect(ERROR_MESSAGES['E-03']).toBe('迄時必須晚於起時（活動不跨日）')
  })

  it('E-05 為帶入引用筆數的函式且無空格', () => {
    expect(ERROR_MESSAGES['E-05'](3)).toBe('此種類尚有3筆待辦，無法刪除')
    expect(ERROR_MESSAGES['E-05'](12)).toBe('此種類尚有12筆待辦，無法刪除')
  })

  it('其餘六條逐字符合 spec §5.8', () => {
    expect(ERROR_MESSAGES['E-01']).toBe('請輸入主旨')
    expect(ERROR_MESSAGES['E-02']).toBe('請選擇日期')
    expect(ERROR_MESSAGES['E-04']).toBe('請輸入名稱')
    expect(ERROR_MESSAGES['E-06']).toBe('至少須保留一個事項種類')
    expect(ERROR_MESSAGES['E-07']).toBe('儲存失敗：瀏覽器儲存空間不足')
  })
})

describe('T01 格式化定死值（SD §10.2）', () => {
  // hyphen (U+002D) 與 EN DASH (U+2013) 在等寬字型下幾乎無法目視分辨，
  // 只靠字串比對會讓錯誤的字元一路矇混到 E2E，故此處斷言「碼位」。
  it('當週標題分隔為 EN DASH 前後各一半形空格', () => {
    expect(DASH_WEEK_TITLE).toHaveLength(3)
    expect(DASH_WEEK_TITLE.charCodeAt(0)).toBe(0x20)
    expect(DASH_WEEK_TITLE.charCodeAt(1)).toBe(0x2013)
    expect(DASH_WEEK_TITLE.charCodeAt(2)).toBe(0x20)
  })

  it('事件方塊時間分隔為 EN DASH 且前後無空格', () => {
    expect(DASH_EVENT_TIME).toHaveLength(1)
    expect(DASH_EVENT_TIME.charCodeAt(0)).toBe(0x2013)
  })

  it('confirmDeleteMessage 逐字符合 SA-D5', () => {
    expect(confirmDeleteMessage('專案進度會議')).toBe('確定刪除「專案進度會議」？此操作無法復原。')
  })

  it('formatCounter 斜線前後無空格', () => {
    expect(formatCounter(6, 100)).toBe('6/100')
    expect(formatCounter(2, 50)).toBe('2/50')
    expect(formatCounter(0, 100)).toBe('0/100')
  })

  it('formatEventTime 使用無空格 EN DASH', () => {
    expect(formatEventTime('09:00', '10:00')).toBe('09:00–10:00')
  })

  it('formatMoreCount 無空格', () => {
    expect(formatMoreCount(1)).toBe('還有1項')
    expect(formatMoreCount(4)).toBe('還有4項')
  })

  it('星期名稱由週日起算', () => {
    expect(WEEKDAY_FULL).toEqual(['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'])
    expect(WEEKDAY_SHORT).toEqual(['日', '一', '二', '三', '四', '五', '六'])
  })
})

describe('T01 幾何與邊界常數', () => {
  it('時間格幾何常數符合 ui-requirements §8', () => {
    expect(HOUR_HEIGHT_PX).toBe(48)
    expect(GUTTER_WIDTH_PX).toBe(62)
    expect(MIN_EVENT_HEIGHT_PX).toBe(28)
    expect(SCROLL_TO_HOUR).toBe(7)
  })

  it('長度上限符合 BR-10 與 SA-D11', () => {
    expect(SUBJECT_MAX_LENGTH).toBe(100)
    expect(CATEGORY_NAME_MAX_LENGTH).toBe(50)
  })

  it('時間可選範圍符合 SA-D2', () => {
    expect(TIME_MIN_START).toBe('00:00')
    expect(TIME_MAX_START).toBe('23:58')
    expect(TIME_MIN_END).toBe('00:01')
    expect(TIME_MAX_END).toBe('23:59')
  })

  it('儲存契約符合 SD §3.4', () => {
    expect(STORAGE_KEY).toBe('personal-schedule')
    expect(CURRENT_SCHEMA_VERSION).toBe(1)
  })
})

describe('T01 與 E2E 契約的一致性', () => {
  // 這組測試是防止「實作與 E2E 契約各自漂移」的唯一機制：
  // E2E 於階段 3.5 先行寫死了文案，實作若自行改字，只會在跑 E2E 時才炸開。
  it('ERROR_MESSAGES 的七條與 tests/e2e/testids.ts 的 ERR 逐項相等', () => {
    expect(ERROR_MESSAGES['E-01']).toBe(ERR['E-01'])
    expect(ERROR_MESSAGES['E-02']).toBe(ERR['E-02'])
    expect(ERROR_MESSAGES['E-03']).toBe(ERR['E-03'])
    expect(ERROR_MESSAGES['E-04']).toBe(ERR['E-04'])
    expect(ERROR_MESSAGES['E-05'](3)).toBe(ERR['E-05'](3))
    expect(ERROR_MESSAGES['E-06']).toBe(ERR['E-06'])
    expect(ERROR_MESSAGES['E-07']).toBe(ERR['E-07'])
  })

  it('STORAGE_KEY 與 E2E 契約相同', () => {
    expect(STORAGE_KEY).toBe(E2E_STORAGE_KEY)
  })

  it('SEED_CATEGORIES 與 E2E 契約逐項相同', () => {
    expect(SEED_CATEGORIES.map((c) => ({ name: c.name, color: c.color })))
      .toEqual(E2E_SEED.map((c) => ({ name: c.name, color: c.color })))
  })
})

import { describe, it, expect } from 'vitest'
import { minutesOf, topPx, heightPx, scrollTopForDefaultHour } from '@/domain/timeGeometry'

describe('T04 時間幾何純函式', () => {
  it('minutesOf 換算分鐘數', () => {
    expect(minutesOf('00:00')).toBe(0)
    expect(minutesOf('09:30')).toBe(570)
    expect(minutesOf('23:59')).toBe(1439)
  })

  it('topPx 依 HOUR_HEIGHT_PX 換算像素位置', () => {
    expect(topPx('00:00')).toBe(0)
    expect(topPx('01:00')).toBe(48)
    expect(topPx('09:30')).toBe(456)
  })

  it('heightPx 一般時距', () => {
    expect(heightPx('09:00', '10:00')).toBe(48)
  })

  it('heightPx 最小高夾制：原 8px 夾至 28', () => {
    expect(heightPx('09:00', '09:10')).toBe(28)
  })

  it('heightPx 恰在邊界：原 28px 仍為 28', () => {
    expect(heightPx('09:00', '09:35')).toBe(28)
  })

  it('heightPx 略高於邊界時不再夾制且不取整', () => {
    expect(heightPx('09:00', '09:36')).toBe(28.8)
  })

  it('heightPx 最短合法時距亦被夾制', () => {
    expect(heightPx('23:58', '23:59')).toBe(28)
  })

  it('scrollTopForDefaultHour 為 7 × HOUR_HEIGHT_PX', () => {
    expect(scrollTopForDefaultHour()).toBe(336)
  })
})

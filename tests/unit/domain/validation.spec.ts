import { describe, it, expect } from 'vitest'
import { validateTodo, validateCategory } from '@/domain/validation'
import type { TodoInput, CategoryInput } from '@/domain/types'

const validTodo: TodoInput = {
  subject: '專案會議',
  categoryId: 'c-1',
  date: '2026-08-05',
  startTime: '09:00',
  endTime: '10:00',
}

const validCategory: CategoryInput = {
  name: '工作',
  color: '#2a78d6',
}

describe('T02 validateTodo', () => {
  it('案例1：合法輸入 → null', () => {
    expect(validateTodo(validTodo)).toBeNull()
  })

  it('案例2：subject 為空字串 → E-01', () => {
    expect(validateTodo({ ...validTodo, subject: '' })).toBe('E-01')
  })

  it('案例3：subject 僅空白字元 → E-01', () => {
    expect(validateTodo({ ...validTodo, subject: '   ' })).toBe('E-01')
  })

  it('案例4：date 為空字串 → E-02', () => {
    expect(validateTodo({ ...validTodo, date: '' })).toBe('E-02')
  })

  it('案例5：startTime 與 endTime 相等 → E-03', () => {
    expect(validateTodo({ ...validTodo, startTime: '09:00', endTime: '09:00' })).toBe('E-03')
  })

  it('案例6：endTime 早於 startTime → E-03', () => {
    expect(validateTodo({ ...validTodo, startTime: '10:00', endTime: '09:00' })).toBe('E-03')
  })

  it('案例7：合法邊界 23:58~23:59 → null', () => {
    expect(validateTodo({ ...validTodo, startTime: '23:58', endTime: '23:59' })).toBeNull()
  })

  it('案例8：合法邊界 00:00~00:01 → null', () => {
    expect(validateTodo({ ...validTodo, startTime: '00:00', endTime: '00:01' })).toBeNull()
  })

  it('案例9：多項同時不合法時回傳第一個（E-01 優先於 E-02、E-03）', () => {
    expect(
      validateTodo({
        ...validTodo,
        subject: '',
        date: '',
        startTime: '10:00',
        endTime: '09:00',
      })
    ).toBe('E-01')
  })

  it('案例10：subject 為 101 字（超出長度上限）→ E-01', () => {
    expect(validateTodo({ ...validTodo, subject: 'a'.repeat(101) })).toBe('E-01')
  })
})

describe('T02 validateCategory', () => {
  it('案例1：合法輸入 → null', () => {
    expect(validateCategory(validCategory)).toBeNull()
  })

  it('案例11：name 為空字串或僅空白字元 → E-04', () => {
    expect(validateCategory({ ...validCategory, name: '' })).toBe('E-04')
    expect(validateCategory({ ...validCategory, name: '  ' })).toBe('E-04')
  })

  it('案例12：name 為 51 字（超出長度上限）→ E-04', () => {
    expect(validateCategory({ ...validCategory, name: 'a'.repeat(51) })).toBe('E-04')
  })
})

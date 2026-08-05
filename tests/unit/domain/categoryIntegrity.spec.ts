import { describe, it, expect } from 'vitest'
import { referenceCount, canDelete } from '@/domain/categoryIntegrity'
import type { Todo } from '@/domain/types'

function makeTodo(overrides: Partial<Todo>): Todo {
  return {
    id: 'todo-1',
    subject: '待辦',
    categoryId: 'c-1',
    date: '2026-08-05',
    startTime: '09:00',
    endTime: '10:00',
    createdAt: '2026-08-05T00:00:00.000Z',
    updatedAt: '2026-08-05T00:00:00.000Z',
    ...overrides,
  }
}

describe('T05 referenceCount', () => {
  it('案例1：空陣列 → 0', () => {
    expect(referenceCount('c-1', [])).toBe(0)
  })

  it('案例2：5 筆中 3 筆指向 c-1、2 筆指向 c-2 → 3', () => {
    const todos: Todo[] = [
      makeTodo({ id: 't-1', categoryId: 'c-1' }),
      makeTodo({ id: 't-2', categoryId: 'c-1' }),
      makeTodo({ id: 't-3', categoryId: 'c-1' }),
      makeTodo({ id: 't-4', categoryId: 'c-2' }),
      makeTodo({ id: 't-5', categoryId: 'c-2' }),
    ]
    expect(referenceCount('c-1', todos)).toBe(3)
  })
})

describe('T05 canDelete', () => {
  it('案例3：被 3 筆引用 → E-05', () => {
    const todos: Todo[] = [
      makeTodo({ id: 't-1', categoryId: 'c-1' }),
      makeTodo({ id: 't-2', categoryId: 'c-1' }),
      makeTodo({ id: 't-3', categoryId: 'c-1' }),
    ]
    expect(canDelete('c-1', todos, 7)).toBe('E-05')
  })

  it('案例4：未被引用且非唯一 → null', () => {
    expect(canDelete('c-1', [], 7)).toBeNull()
  })

  it('案例5：未被引用但為唯一僅存 → E-06', () => {
    expect(canDelete('c-1', [], 1)).toBe('E-06')
  })

  it('案例6（SA-D1 判定順序）：唯一僅存且被引用 → E-05，不是 E-06', () => {
    const todos: Todo[] = [
      makeTodo({ id: 't-1', categoryId: 'c-1' }),
      makeTodo({ id: 't-2', categoryId: 'c-1' }),
    ]
    expect(canDelete('c-1', todos, 1)).toBe('E-05')
  })
})

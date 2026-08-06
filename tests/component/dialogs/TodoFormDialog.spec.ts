// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TodoFormDialog from '@/components/dialogs/TodoFormDialog.vue'
import { ERROR_MESSAGES, SUBJECT_MAX_LENGTH } from '@/domain/constants'
import type { Category, Todo } from '@/domain/types'

/**
 * T18 待辦表單對話框。
 *
 * 分層界線（04-dev-plan.md §6.1）：jsdom 無版面引擎、不解析 CSS 自訂屬性，
 * 本檔僅斷言 DOM 結構、文字內容、屬性（maxlength/min/max/placeholder）、value 與 emits，
 * 不斷言像素尺寸或 computed color（那些屬於 E2E 的 AC-06）。
 */

const categories: Category[] = [
  { id: 'c-1', name: '工作', color: '#2a78d6', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'c-2', name: '個人', color: '#16a085', createdAt: '2026-01-02T00:00:00.000Z' },
]

const existingTodo: Todo = {
  id: 't-1',
  subject: '既有主旨',
  categoryId: 'c-2',
  date: '2026-08-10',
  startTime: '13:00',
  endTime: '14:00',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
}

const defaultDate = '2026-08-05'

function mountCreate() {
  return mount(TodoFormDialog, {
    props: { zIndex: 1000, mode: 'create', categories, defaultDate },
  })
}

function mountEdit() {
  return mount(TodoFormDialog, {
    props: { zIndex: 1000, mode: 'edit', todo: existingTodo, categories, defaultDate },
  })
}

describe('TodoFormDialog', () => {
  it('案例1：mode create → 標題為新增待辦事項，無 todo-delete', () => {
    const wrapper = mountCreate()
    expect(wrapper.find('[data-testid="todo-dialog-title"]').text()).toBe('新增待辦事項')
    expect(wrapper.find('[data-testid="todo-delete"]').exists()).toBe(false)
  })

  it('案例2：mode create 預設值', () => {
    const wrapper = mountCreate()
    expect((wrapper.find('[data-testid="todo-subject"]').element as HTMLInputElement).value).toBe('')
    expect((wrapper.find('[data-testid="todo-category"]').element as HTMLSelectElement).value).toBe('c-1')
    expect((wrapper.find('[data-testid="todo-date"]').element as HTMLInputElement).value).toBe(defaultDate)
    expect((wrapper.find('[data-testid="todo-start"]').element as HTMLInputElement).value).toBe('09:00')
    expect((wrapper.find('[data-testid="todo-end"]').element as HTMLInputElement).value).toBe('10:00')
  })

  it('案例3：mode edit → 標題為編輯待辦事項，todo-delete 存在，五欄帶入現值', () => {
    const wrapper = mountEdit()
    expect(wrapper.find('[data-testid="todo-dialog-title"]').text()).toBe('編輯待辦事項')
    expect(wrapper.find('[data-testid="todo-delete"]').exists()).toBe(true)
    expect((wrapper.find('[data-testid="todo-subject"]').element as HTMLInputElement).value).toBe(
      existingTodo.subject,
    )
    expect((wrapper.find('[data-testid="todo-category"]').element as HTMLSelectElement).value).toBe(
      existingTodo.categoryId,
    )
    expect((wrapper.find('[data-testid="todo-date"]').element as HTMLInputElement).value).toBe(existingTodo.date)
    expect((wrapper.find('[data-testid="todo-start"]').element as HTMLInputElement).value).toBe(
      existingTodo.startTime,
    )
    expect((wrapper.find('[data-testid="todo-end"]').element as HTMLInputElement).value).toBe(existingTodo.endTime)
  })

  it('案例4：主旨欄 placeholder 與 maxlength', () => {
    const wrapper = mountCreate()
    const input = wrapper.find('[data-testid="todo-subject"]')
    expect(input.attributes('placeholder')).toBe('要做什麼？')
    expect(input.attributes('maxlength')).toBe(String(SUBJECT_MAX_LENGTH))
  })

  it('案例5：日期欄下方說明文字', () => {
    const wrapper = mountCreate()
    expect(wrapper.text()).toContain('活動不跨日、不指定週期')
  })

  it('案例6：起時／迄時欄 min/max', () => {
    const wrapper = mountCreate()
    const start = wrapper.find('[data-testid="todo-start"]')
    const end = wrapper.find('[data-testid="todo-end"]')
    expect(start.attributes('min')).toBe('00:00')
    expect(start.attributes('max')).toBe('23:58')
    expect(end.attributes('min')).toBe('00:01')
    expect(end.attributes('max')).toBe('23:59')
  })

  it('案例7：主旨輸入 6 字後 char-counter 顯示 6/100', async () => {
    const wrapper = mountCreate()
    await wrapper.find('[data-testid="todo-subject"]').setValue('123456')
    expect(wrapper.find('[data-testid="char-counter"]').text()).toBe(`6/${SUBJECT_MAX_LENGTH}`)
  })

  it('案例8：主旨留空點儲存 → dialog-error 為請輸入主旨，不 emit submit', async () => {
    const wrapper = mountCreate()
    await wrapper.find('[data-testid="todo-save"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-01'])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('案例9：日期清空點儲存 → dialog-error 為請選擇日期，不 emit submit', async () => {
    const wrapper = mountCreate()
    await wrapper.find('[data-testid="todo-subject"]').setValue('主旨')
    await wrapper.find('[data-testid="todo-date"]').setValue('')
    await wrapper.find('[data-testid="todo-save"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-02'])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('案例10：迄時等於起時點儲存 → dialog-error 為迄時必須晚於起時，不 emit submit', async () => {
    const wrapper = mountCreate()
    await wrapper.find('[data-testid="todo-subject"]').setValue('主旨')
    await wrapper.find('[data-testid="todo-start"]').setValue('09:00')
    await wrapper.find('[data-testid="todo-end"]').setValue('09:00')
    await wrapper.find('[data-testid="todo-save"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-03'])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('案例11：合法輸入點儲存 → emit submit 一次，參數逐欄位等於表單值', async () => {
    const wrapper = mountCreate()
    await wrapper.find('[data-testid="todo-subject"]').setValue('新的待辦')
    await wrapper.find('[data-testid="todo-category"]').setValue('c-2')
    await wrapper.find('[data-testid="todo-date"]').setValue('2026-08-20')
    await wrapper.find('[data-testid="todo-start"]').setValue('11:00')
    await wrapper.find('[data-testid="todo-end"]').setValue('12:30')
    await wrapper.find('[data-testid="todo-save"]').trigger('click')

    const submitted = wrapper.emitted('submit')
    expect(submitted).toHaveLength(1)
    expect(submitted?.[0]?.[0]).toEqual({
      subject: '新的待辦',
      categoryId: 'c-2',
      date: '2026-08-20',
      startTime: '11:00',
      endTime: '12:30',
    })
  })

  it('案例12：todo-cancel emit close；todo-new-category-btn emit requestNewCategory；edit 模式 todo-delete emit requestDelete', async () => {
    const createWrapper = mountCreate()
    await createWrapper.find('[data-testid="todo-cancel"]').trigger('click')
    expect(createWrapper.emitted('close')).toHaveLength(1)

    await createWrapper.find('[data-testid="todo-new-category-btn"]').trigger('click')
    expect(createWrapper.emitted('requestNewCategory')).toHaveLength(1)

    const editWrapper = mountEdit()
    await editWrapper.find('[data-testid="todo-delete"]').trigger('click')
    expect(editWrapper.emitted('requestDelete')).toHaveLength(1)
  })

  it('案例13：無錯誤時 dialog-error 元素不存在', () => {
    const wrapper = mountCreate()
    expect(wrapper.find('[data-testid="dialog-error"]').exists()).toBe(false)
  })

  it('額外案例（PA-5）：errorCode 為 E-07 時 dialog-error 顯示儲存失敗文案', () => {
    const wrapper = mount(TodoFormDialog, {
      props: { zIndex: 1000, mode: 'create', categories, defaultDate, errorCode: 'E-07' },
    })
    expect(wrapper.find('[data-testid="dialog-error"]').text()).toBe(ERROR_MESSAGES['E-07'])
  })
})

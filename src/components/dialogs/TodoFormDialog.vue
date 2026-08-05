<script setup lang="ts">
/**
 * 待辦新增／編輯表單對話框（T18、ui-requirements.md §11）。
 *
 * PA-5：本元件不直接呼叫 store。E-01～E-03 由 `validateTodo` 於點擊「儲存」時
 * 產生並顯示；E-05／E-07 由 `App.vue` 接住 store 的 action 回傳後經 `errorCode`
 * prop 傳回，本元件只需在 `dialog-error` 同一位置顯示對應文案。
 * 內部驗證錯誤優先於 `errorCode` prop 顯示。
 *
 * z-index 由 App 層依對話框堆疊索引推導後以 prop 傳入（SD §2.4）。
 */
import { computed, ref, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import CharCounter from '../common/CharCounter.vue'
import { validateTodo } from '@/domain/validation'
import type { TodoErrorCode } from '@/domain/validation'
import {
  ERROR_MESSAGES,
  SUBJECT_MAX_LENGTH,
  TIME_MAX_END,
  TIME_MAX_START,
  TIME_MIN_END,
  TIME_MIN_START,
} from '@/domain/constants'
import type { Category, DateString, Todo, TodoActionErrorCode, TodoInput } from '@/domain/types'

/**
 * 本對話框可能顯示的錯誤碼。刻意排除 E-05（種類仍被引用）——
 * 它只發生在種類刪除流程，且其文案是 `(n: number) => string`。
 * 若把它留在型別裡，就得為「永遠不會發生」的情境寫一條 fallback，
 * 而任何 fallback 值（例如 n=0）都會渲染出語意錯誤的訊息 ——
 * 靜默錯誤比明顯錯誤更難查。用型別擋掉才是正解（CLAUDE.md 簡約優先）。
 */
type TodoDialogErrorCode = TodoActionErrorCode

const props = defineProps<{
  mode: 'create' | 'edit'
  todo?: Todo | undefined
  categories: Category[]
  defaultDate: DateString
  errorCode?: TodoDialogErrorCode | null | undefined
  /** 由對話框堆疊索引推導（SD §2.4），使巢狀種類框得以疊在本框之上 */
  zIndex: number
  /**
   * 巢狀種類框建立新種類後回寫用（FR-18）。App 層在巢狀框儲存成功後
   * 設定此值，本框的種類欄即切換為新建立的種類。
   */
  selectedCategoryId?: string | null | undefined
}>()

const emit = defineEmits<{
  submit: [input: TodoInput]
  requestDelete: []
  requestNewCategory: []
  close: []
}>()

/** T18 案例 2、3：開啟時（掛載時）依 mode 決定表單初始值 */
const DEFAULT_START_TIME = '09:00'
const DEFAULT_END_TIME = '10:00'

function buildInitialInput(): TodoInput {
  if (props.mode === 'edit' && props.todo) {
    return {
      subject: props.todo.subject,
      categoryId: props.todo.categoryId,
      date: props.todo.date,
      startTime: props.todo.startTime,
      endTime: props.todo.endTime,
    }
  }
  return {
    subject: '',
    categoryId: props.categories[0]?.id ?? '',
    date: props.defaultDate,
    startTime: DEFAULT_START_TIME,
    endTime: DEFAULT_END_TIME,
  }
}

const initial = buildInitialInput()
const subject = ref(initial.subject)
const categoryId = ref(initial.categoryId)
const date = ref(initial.date)
const startTime = ref(initial.startTime)
const endTime = ref(initial.endTime)

const dialogTitle = computed(() => (props.mode === 'create' ? '新增待辦事項' : '編輯待辦事項'))

/** 巢狀種類框建立新種類後，把種類欄切過去（FR-18） */
watch(
  () => props.selectedCategoryId,
  (id) => {
    if (id) categoryId.value = id
  },
)

/** 內部驗證產生的錯誤碼；`validateTodo` 的回傳型別已收窄為 E-01～E-03 */
const localErrorCode = ref<TodoErrorCode | null>(null)

/** 內部驗證錯誤優先於 errorCode prop（PA-5） */
const displayErrorCode = computed<TodoDialogErrorCode | null>(
  () => localErrorCode.value ?? props.errorCode ?? null,
)

const errorText = computed<string | null>(() => {
  const code = displayErrorCode.value
  if (!code) return null
  // 排除 E-05 後，ERROR_MESSAGES[code] 的型別必為 string，不需要函式分支
  return ERROR_MESSAGES[code]
})

function handleSave(): void {
  const input: TodoInput = {
    subject: subject.value,
    categoryId: categoryId.value,
    date: date.value,
    startTime: startTime.value,
    endTime: endTime.value,
  }
  const code = validateTodo(input, props.categories)
  localErrorCode.value = code
  if (code) return
  emit('submit', input)
}
</script>

<template>
  <BaseDialog
    :width="440"
    :z-index="zIndex"
    @close="emit('close')"
  >
    <div
      class="todo-dialog"
      data-testid="todo-dialog"
    >
      <h2
        class="dialog-title"
        data-testid="todo-dialog-title"
      >
        {{ dialogTitle }}
      </h2>

      <div class="field field-subject">
        <input
          v-model="subject"
          type="text"
          class="input-text"
          data-testid="todo-subject"
          placeholder="要做什麼？"
          :maxlength="SUBJECT_MAX_LENGTH"
        >
        <CharCounter
          :current="subject.length"
          :max="SUBJECT_MAX_LENGTH"
        />
      </div>

      <div class="field field-category">
        <label class="field-label-row">
          <span>事項種類</span>
          <button
            type="button"
            class="btn-new-category"
            data-testid="todo-new-category-btn"
            @click="emit('requestNewCategory')"
          >
            ＋ 新增種類
          </button>
        </label>
        <select
          v-model="categoryId"
          class="input-select"
          data-testid="todo-category"
        >
          <option
            v-for="category in props.categories"
            :key="category.id"
            :value="category.id"
          >
            {{ category.name }}
          </option>
        </select>
      </div>

      <div class="field field-date">
        <label>日期</label>
        <input
          v-model="date"
          type="date"
          class="input-date"
          data-testid="todo-date"
        >
        <p class="date-hint">
          活動不跨日、不指定週期
        </p>
      </div>

      <div class="field field-time-row">
        <div class="field-time">
          <label>起時</label>
          <input
            v-model="startTime"
            type="time"
            data-testid="todo-start"
            :min="TIME_MIN_START"
            :max="TIME_MAX_START"
          >
        </div>
        <div class="field-time">
          <label>迄時</label>
          <input
            v-model="endTime"
            type="time"
            data-testid="todo-end"
            :min="TIME_MIN_END"
            :max="TIME_MAX_END"
          >
        </div>
      </div>

      <p
        v-if="errorText"
        class="dialog-error"
        data-testid="dialog-error"
      >
        {{ errorText }}
      </p>

      <div class="dialog-actions">
        <button
          v-if="props.mode === 'edit'"
          type="button"
          class="btn-danger"
          data-testid="todo-delete"
          @click="emit('requestDelete')"
        >
          刪除
        </button>
        <div class="dialog-actions-right">
          <button
            type="button"
            class="btn-outline"
            data-testid="todo-cancel"
            @click="emit('close')"
          >
            取消
          </button>
          <button
            type="button"
            class="btn-accent"
            data-testid="todo-save"
            @click="handleSave"
          >
            儲存
          </button>
        </div>
      </div>
    </div>
  </BaseDialog>
</template>

<style scoped>
.todo-dialog {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dialog-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-subject {
  position: relative;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field-time-row {
  display: flex;
  flex-direction: row;
  gap: 12px;
}

.field-time {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.input-text,
.input-select,
.input-date,
.field-time input {
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 8px 10px;
}

.input-text {
  padding-right: 48px;
}

.date-hint {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.btn-new-category {
  background: transparent;
  border: none;
  color: var(--accent);
  cursor: pointer;
  padding: 0;
}

.dialog-error {
  margin: 0;
  font-size: 12px;
  color: var(--weekend);
}

.dialog-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dialog-actions-right {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.btn-outline {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
}

.btn-accent {
  border: none;
  background: var(--accent);
  color: #fff;
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
}

.btn-danger {
  border: none;
  background: var(--weekend);
  color: #fff;
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
}
</style>

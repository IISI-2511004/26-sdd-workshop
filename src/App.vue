<script setup lang="ts">
import { computed, onMounted, ref, watchEffect } from 'vue'
import { useSchedule } from '@/composables/useSchedule'
import { canDelete, referenceCount } from '@/domain/categoryIntegrity'
import { confirmDeleteMessage } from '@/domain/constants'
import type {
  CategoryActionErrorCode,
  CategoryInput,
  DateString,
  TodoActionErrorCode,
  TodoInput,
  ViewMode,
} from '@/domain/types'
import BrandBar from '@/components/sidebar/BrandBar.vue'
import MiniCalendar from '@/components/sidebar/MiniCalendar.vue'
import CategoryList from '@/components/sidebar/CategoryList.vue'
import ThemeSwitch from '@/components/sidebar/ThemeSwitch.vue'
import TopBar from '@/components/topbar/TopBar.vue'
import DayView from '@/components/views/DayView.vue'
import WeekView from '@/components/views/WeekView.vue'
import MonthView from '@/components/views/MonthView.vue'
import TodoFormDialog from '@/components/dialogs/TodoFormDialog.vue'
import CategoryFormDialog from '@/components/dialogs/CategoryFormDialog.vue'
import ConfirmDialog from '@/components/dialogs/ConfirmDialog.vue'

/**
 * 應用外框與接線層。
 *
 * 初始化只有一個入口：`loadState()` 一次決定 seed／主題／資料三者，
 * 避免多處各自讀 storage 產生競態（SD Handoff 點名）。
 */
const schedule = useSchedule()

onMounted(() => {
  schedule.loadState()
})

// 主題只改根元素屬性，讓 CSS 自訂屬性重新解析；不重新渲染任何元件（SD §6.5）
watchEffect(() => {
  document.documentElement.dataset.theme = schedule.state.theme
})

// ── 對話框堆疊（SD §2.4 的 S2 狀態機）─────────────────────────────────
//
// 採顯式堆疊而非布林旗標拼湊：z-index 由索引推導，關閉時 pop 即自然退回下層。
// `openedFromTodoForm` 是唯一的布林，語意單一（決定關閉後退回待辦框或清空）。

type DialogFrame =
  | { kind: 'todoForm'; mode: 'create' | 'edit'; todoId?: string | undefined }
  | {
      kind: 'categoryForm'
      mode: 'create' | 'edit'
      categoryId?: string | undefined
      openedFromTodoForm: boolean
    }
  | { kind: 'confirm'; message: string; onConfirm: () => void }

const BASE_Z_INDEX = 1000
const Z_INDEX_STEP = 10

const dialogStack = ref<DialogFrame[]>([])
/**
 * 由 store action 回傳、需顯示於對應對話框的錯誤（PA-5）。
 *
 * 刻意拆成兩個各自精確型別的 ref，而非一個共用的 `ErrorCode`：
 * 待辦框在型別上就收不到 E-05／E-06，種類框也收不到 E-01～E-03。
 * 共用一個寬型別會逼出「把不可能的錯誤碼轉成 null」的邊界轉換 ——
 * 那仍是在處理不可能發生的情境（DEV-05 的同一個原則）。
 */
const todoError = ref<TodoActionErrorCode | null>(null)
const categoryError = ref<{ code: CategoryActionErrorCode; n?: number | undefined } | null>(null)
/** 巢狀種類框建立成功後，要回寫到待辦框種類欄的 id（FR-18） */
const pendingCategoryId = ref<string | null>(null)

const zIndexOf = (index: number): number => BASE_Z_INDEX + index * Z_INDEX_STEP

function clearErrors(): void {
  todoError.value = null
  categoryError.value = null
}

function push(frame: DialogFrame): void {
  clearErrors()
  dialogStack.value = [...dialogStack.value, frame]
}

function pop(): void {
  clearErrors()
  dialogStack.value = dialogStack.value.slice(0, -1)
}

function closeAll(): void {
  clearErrors()
  dialogStack.value = []
}

const editingTodo = computed(() => {
  const frame = dialogStack.value.find((f) => f.kind === 'todoForm')
  if (!frame || frame.kind !== 'todoForm' || !frame.todoId) return undefined
  return schedule.state.todos.find((t) => t.id === frame.todoId)
})

const editingCategory = computed(() => {
  const frame = dialogStack.value.find((f) => f.kind === 'categoryForm')
  if (!frame || frame.kind !== 'categoryForm' || !frame.categoryId) return undefined
  return schedule.state.categories.find((c) => c.id === frame.categoryId)
})

// ── 側邊欄與檢視的事件接線 ─────────────────────────────────────────────

function openCreateTodo(): void {
  push({ kind: 'todoForm', mode: 'create' })
}

function openEditTodo(todoId: string): void {
  push({ kind: 'todoForm', mode: 'edit', todoId })
}

function openCategoryForm(categoryId?: string): void {
  push({
    kind: 'categoryForm',
    mode: categoryId ? 'edit' : 'create',
    categoryId,
    openedFromTodoForm: false,
  })
}

function pickDate(date: DateString): void {
  schedule.setAnchorDate(date)
  schedule.setViewMode('day')
}

function changeView(mode: ViewMode): void {
  schedule.setViewMode(mode)
}

// ── 待辦表單 ───────────────────────────────────────────────────────────

function submitTodo(input: TodoInput): void {
  const frame = dialogStack.value[dialogStack.value.length - 1]
  if (frame?.kind !== 'todoForm') return

  const result =
    frame.mode === 'edit' && frame.todoId
      ? schedule.updateTodo(frame.todoId, input)
      : schedule.createTodo(input)

  if (result.ok) {
    pendingCategoryId.value = null
    closeAll()
  } else {
    todoError.value = result.code
  }
}

function requestDeleteTodo(): void {
  const todo = editingTodo.value
  if (!todo) return
  push({
    kind: 'confirm',
    message: confirmDeleteMessage(todo.subject),
    onConfirm: () => {
      const result = schedule.deleteTodo(todo.id)
      if (result.ok) {
        closeAll()
      } else {
        // confirm 層關閉、待辦框保留，錯誤顯示於待辦表單（T19 案例 5）
        pop()
        todoError.value = result.code
      }
    },
  })
}

// ── 種類表單 ───────────────────────────────────────────────────────────

function requestNewCategoryFromTodoForm(): void {
  push({ kind: 'categoryForm', mode: 'create', openedFromTodoForm: true })
}

function submitCategory(input: CategoryInput): void {
  const frame = dialogStack.value[dialogStack.value.length - 1]
  if (frame?.kind !== 'categoryForm') return

  const before = schedule.state.categories.map((c) => c.id)
  const result =
    frame.mode === 'edit' && frame.categoryId
      ? schedule.updateCategory(frame.categoryId, input)
      : schedule.createCategory(input)

  if (!result.ok) {
    categoryError.value = { code: result.code, n: result.n }
    return
  }

  if (frame.openedFromTodoForm) {
    // 退回待辦框並把種類欄切為新建立的種類（FR-18）
    const created = schedule.state.categories.find((c) => !before.includes(c.id))
    if (created) pendingCategoryId.value = created.id
    pop()
  } else {
    closeAll()
  }
}

function requestDeleteCategory(): void {
  const category = editingCategory.value
  if (!category) return

  // 可行性判定必須先於確認框：store 的 action 被呼叫時即視為已確認（SD §5.1）。
  // 判定順序由 domain 的 canDelete 單一來源決定（SA-D1：先 E-05 後 E-06）。
  const blocked = canDelete(category.id, schedule.state.todos, schedule.state.categories.length)
  if (blocked === 'E-05') {
    categoryError.value = { code: blocked, n: referenceCount(category.id, schedule.state.todos) }
    return
  }
  if (blocked) {
    categoryError.value = { code: blocked }
    return
  }

  push({
    kind: 'confirm',
    message: confirmDeleteMessage(category.name),
    onConfirm: () => {
      const result = schedule.deleteCategory(category.id)
      if (result.ok) {
        closeAll()
      } else {
        pop()
        categoryError.value = { code: result.code, n: result.n }
      }
    },
  })
}
</script>

<template>
  <div
    class="app-shell"
    data-testid="app"
  >
    <aside
      class="app-sidebar"
      data-testid="sidebar"
    >
      <BrandBar @open-todo-form="openCreateTodo" />
      <MiniCalendar
        @pick-date="pickDate"
        @shift="schedule.shiftAnchorBy"
      />
      <CategoryList @open-category-form="openCategoryForm" />
      <ThemeSwitch />
    </aside>

    <main
      class="app-main"
      data-testid="main-area"
    >
      <TopBar
        :range-title="schedule.rangeTitle.value"
        :view-mode="schedule.state.viewMode"
        @go-today="schedule.goToday"
        @shift="schedule.shiftAnchorBy"
        @change-view="changeView"
      />

      <!--
        三種檢視以 v-if 切換（DEV-07）。只有 v-if 會讓元件在每次切換檢視模式時
        重新掛載，DayView／WeekView 的 onMounted 捲動才會恰好發生在
        「檢視模式切換進入」時，而同檢視內變更定位日期不重捲——即 SA-D3 的定義。
      -->
      <DayView
        v-if="schedule.state.viewMode === 'day'"
        @open-todo="openEditTodo"
      />
      <WeekView
        v-else-if="schedule.state.viewMode === 'week'"
        @open-todo="openEditTodo"
      />
      <MonthView
        v-else
        @pick-date="pickDate"
        @open-todo="openEditTodo"
      />
    </main>

    <template
      v-for="(frame, index) in dialogStack"
      :key="index"
    >
      <TodoFormDialog
        v-if="frame.kind === 'todoForm'"
        :mode="frame.mode"
        :todo="editingTodo"
        :categories="schedule.state.categories"
        :default-date="schedule.state.anchorDate"
        :error-code="todoError"
        :selected-category-id="pendingCategoryId"
        :z-index="zIndexOf(index)"
        @submit="submitTodo"
        @request-delete="requestDeleteTodo"
        @request-new-category="requestNewCategoryFromTodoForm"
        @close="closeAll"
      />
      <CategoryFormDialog
        v-else-if="frame.kind === 'categoryForm'"
        :mode="frame.mode"
        :category="editingCategory"
        :error-code="categoryError?.code ?? null"
        :error-count="categoryError?.n"
        :z-index="zIndexOf(index)"
        @submit="submitCategory"
        @request-delete="requestDeleteCategory"
        @close="pop"
      />
      <ConfirmDialog
        v-else
        :message="frame.message"
        :z-index="zIndexOf(index)"
        @confirm="frame.onConfirm"
        @cancel="pop"
      />
    </template>
  </div>
</template>

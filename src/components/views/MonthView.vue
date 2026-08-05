<script setup lang="ts">
/**
 * 當月檢視（T16）。
 *
 * 6×7 共 42 格，首列由星期日起算（monthGrid）。每格最多顯示 3 筆待辦色籤，
 * 超過者於下方顯示「還有N項」。效能要求（NFR-02）：一律以
 * todosByDate.value.get(date) 取值，不對 state.todos 逐格 filter。
 */
import { monthGrid, isSameMonth, todayString } from '@/domain/dateRange'
import { WEEKDAY_SHORT, formatMoreCount } from '@/domain/constants'
import type { DateString, Todo } from '@/domain/types'
import { useSchedule } from '@/composables/useSchedule'

/** 每格最多顯示的色籤數（ui-requirements.md §10） */
const MAX_CHIPS_PER_CELL = 3

defineEmits<{ pickDate: [date: DateString]; openTodo: [todoId: string] }>()

const schedule = useSchedule()

function todosOf(date: DateString): Todo[] {
  return schedule.todosByDate.value.get(date) ?? []
}

function categoryColorOf(categoryId: string): string | undefined {
  return schedule.categoryById.value.get(categoryId)?.color
}
</script>

<template>
  <div
    class="month-view"
    data-testid="month-view"
  >
    <div class="month-weekdays">
      <span
        v-for="(wd, idx) in WEEKDAY_SHORT"
        :key="wd"
        class="month-weekday"
        :data-weekend="String(idx === 0 || idx === 6)"
      >
        {{ wd }}
      </span>
    </div>
    <div class="month-grid">
      <div
        v-for="day in monthGrid(schedule.state.anchorDate)"
        :key="day"
        class="month-cell"
        data-testid="month-cell"
        :data-date="day"
        :data-today="String(day === todayString())"
        :data-outside="String(!isSameMonth(day, schedule.state.anchorDate))"
        @click="$emit('pickDate', day)"
      >
        <div class="month-date-number">
          {{ Number(day.slice(8, 10)) }}
        </div>
        <div class="month-chips">
          <div
            v-for="todo in todosOf(day).slice(0, MAX_CHIPS_PER_CELL)"
            :key="todo.id"
            class="month-chip"
            data-testid="month-chip"
            :data-todo-id="todo.id"
            :style="{ '--chip-color': categoryColorOf(todo.categoryId) }"
            @click.stop="$emit('openTodo', todo.id)"
          >
            <span
              class="month-chip-dot"
              :style="{ backgroundColor: categoryColorOf(todo.categoryId) }"
            />
            <span class="month-chip-subject">{{ todo.subject }}</span>
          </div>
          <div
            v-if="todosOf(day).length > MAX_CHIPS_PER_CELL"
            class="month-more"
            data-testid="month-more"
          >
            {{ formatMoreCount(todosOf(day).length - MAX_CHIPS_PER_CELL) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.month-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: var(--text);
}

.month-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  font-size: 13px;
  text-align: center;
}

.month-weekday[data-weekend='true'] {
  color: var(--weekend);
}

.month-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: repeat(6, 1fr);
  flex: 1;
}

.month-cell {
  border-right: 1px solid var(--grid);
  border-bottom: 1px solid var(--grid);
  cursor: pointer;
  padding: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.month-cell[data-outside='true'] {
  background: var(--outside-bg);
}

.month-cell[data-outside='true'] .month-date-number {
  color: var(--muted);
  opacity: 0.5;
}

.month-date-number {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.month-cell[data-today='true'] .month-date-number {
  background: var(--accent);
  color: #fff;
}

.month-chips {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.month-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 1px 4px;
  border-radius: 4px;
  background-color: color-mix(in srgb, var(--chip-color) calc(var(--chip-bg-alpha) * 100%), transparent);
  overflow: hidden;
}

.month-chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.month-chip-subject {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.month-more {
  color: var(--muted);
  font-size: 12px;
}
</style>

<script setup lang="ts">
/**
 * 當週檢視（T15）。
 *
 * 週的範圍由星期日起算至星期六共 7 欄（weekRange + addDays 展開）。時間格
 * 結構與當日檢視相同，直接沿用 TimeGrid，7 欄事件層塞進它的 slot。
 * 事件方塊採緊湊樣式（compact=true），定位規則與當日檢視相同（由 EventBlock
 * 內部依 startTime/endTime 換算）。
 */
import { computed } from 'vue'
import TimeGrid from '@/components/views/TimeGrid.vue'
import EventBlock from '@/components/views/EventBlock.vue'
import { addDays, weekRange, isWeekend, todayString } from '@/domain/dateRange'
import { WEEKDAY_SHORT, GUTTER_WIDTH_PX } from '@/domain/constants'
import type { Category, DateString, Todo } from '@/domain/types'
import { useSchedule } from '@/composables/useSchedule'

defineEmits<{ openTodo: [todoId: string] }>()

const schedule = useSchedule()

const weekDays = computed<DateString[]>(() => {
  const { start } = weekRange(schedule.state.anchorDate)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
})

function eventsOf(date: DateString): { todo: Todo; category: Category }[] {
  return (schedule.todosByDate.value.get(date) ?? [])
    .map((todo) => ({ todo, category: schedule.categoryById.value.get(todo.categoryId) }))
    .filter(
      // INV-01 保證此 filter 在執行期為 no-op，僅為滿足型別系統，非防禦性錯誤處理
      (e): e is { todo: Todo; category: Category } => e.category !== undefined,
    )
}
</script>

<template>
  <div
    class="week-view"
    data-testid="week-view"
  >
    <div class="week-header">
      <div
        class="week-header-gutter"
        :style="{ width: `${GUTTER_WIDTH_PX}px` }"
      />
      <div class="week-header-days">
        <div
          v-for="(day, idx) in weekDays"
          :key="day"
          class="week-day-header"
          :data-date="day"
        >
          <span class="week-weekday-short">{{ WEEKDAY_SHORT[idx] }}</span>
          <div
            class="week-date-number"
            data-testid="week-date-number"
            :data-today="String(day === todayString())"
            :data-weekend="String(day !== todayString() && isWeekend(day))"
          >
            {{ Number(day.slice(8, 10)) }}
          </div>
        </div>
      </div>
    </div>
    <TimeGrid class="week-time-grid">
      <div class="week-columns">
        <div
          v-for="day in weekDays"
          :key="day"
          class="week-column"
          :data-date="day"
        >
          <EventBlock
            v-for="e in eventsOf(day)"
            :key="e.todo.id"
            :todo="e.todo"
            :color="e.category.color"
            :compact="true"
            @click="$emit('openTodo', $event)"
          />
        </div>
      </div>
    </TimeGrid>
  </div>
</template>

<style scoped>
.week-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: var(--text);
}

.week-header {
  display: flex;
}

.week-header-gutter {
  flex-shrink: 0;
}

.week-header-days {
  display: flex;
  flex: 1;
}

.week-day-header {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0;
  border-right: 1px solid var(--grid);
}

.week-weekday-short {
  font-size: 12px;
  color: var(--muted);
}

.week-date-number {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.week-date-number[data-today='true'] {
  background: var(--accent);
  color: #fff;
}

.week-date-number[data-weekend='true'] {
  color: var(--weekend);
}

.week-time-grid {
  flex: 1;
  min-height: 0;
}

.week-columns {
  display: flex;
  height: 100%;
}

.week-column {
  flex: 1;
  position: relative;
  border-right: 1px solid var(--grid);
}
</style>

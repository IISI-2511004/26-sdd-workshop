<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatDayHeading, isWeekend } from '@/domain/dateRange'
import { SCROLL_TO_HOUR } from '@/domain/constants'
import { useSchedule } from '@/composables/useSchedule'
import TimeGrid from '@/components/views/TimeGrid.vue'
import EventBlock from '@/components/views/EventBlock.vue'
import type { Category, Todo } from '@/domain/types'

/**
 * 當日檢視（T14，ui-requirements.md §8）。
 *
 * 頂端日期／星期一律取自 formatDayHeading，不自行重算星期。時間格與事件層
 * 沿用 TimeGrid／EventBlock（T13），此處只負責當日待辦的篩選與轉發。
 */
defineEmits<{ openTodo: [todoId: string] }>()

const schedule = useSchedule()
const timeGrid = ref<InstanceType<typeof TimeGrid> | null>(null)

const heading = computed(() => formatDayHeading(schedule.state.anchorDate))
const weekend = computed(() => isWeekend(schedule.state.anchorDate))

const events = computed(() =>
  (schedule.todosByDate.value.get(schedule.state.anchorDate) ?? [])
    .map((todo) => ({ todo, category: schedule.categoryById.value.get(todo.categoryId) }))
    // INV-01 保證 categoryId 必指向存在的種類（parseState／deleteCategory 兩端都守著），
    // 執行期不會是 undefined；此 filter 僅為滿足型別系統，不是防禦性錯誤處理。
    .filter((e): e is { todo: Todo; category: Category } => e.category !== undefined),
)

onMounted(() => {
  timeGrid.value?.scrollToHour(SCROLL_TO_HOUR)
})
</script>

<template>
  <div
    class="day-view"
    data-testid="day-view"
  >
    <div class="day-heading">
      <span
        class="day-date-number"
        :data-weekend="String(weekend)"
      >
        {{ heading.dayNumber }}
      </span>
      <span class="day-weekday-full">{{ heading.weekdayFull }}</span>
    </div>
    <TimeGrid ref="timeGrid">
      <EventBlock
        v-for="e in events"
        :key="e.todo.id"
        :todo="e.todo"
        :color="e.category.color"
        :compact="false"
        @click="$emit('openTodo', $event)"
      />
    </TimeGrid>
  </div>
</template>

<style scoped>
.day-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: var(--text);
}

.day-heading {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
}

.day-date-number {
  font-size: 24px;
}

.day-date-number[data-weekend='true'] {
  color: var(--weekend);
}

.day-weekday-full {
  color: var(--muted);
}

.day-view :deep(.time-grid) {
  flex: 1;
}
</style>

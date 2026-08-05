<script setup lang="ts">
/**
 * 迷你月曆（T11）。
 *
 * 6×7 共 42 格，首列由星期日起算（monthGrid）。標題與格子狀態一律由
 * useSchedule().state.anchorDate 與 todosByDate 衍生，不自行維護日期狀態。
 */
import { computed } from 'vue'
import { monthGrid, isSameMonth, formatRangeTitle, todayString } from '@/domain/dateRange'
import { WEEKDAY_SHORT } from '@/domain/constants'
import type { DateString } from '@/domain/types'
import { useSchedule } from '@/composables/useSchedule'

defineEmits<{ pickDate: [date: DateString]; shift: [dir: -1 | 1] }>()

const schedule = useSchedule()

const title = computed(() => formatRangeTitle(schedule.state.anchorDate, 'month'))
const days = computed(() => monthGrid(schedule.state.anchorDate))
</script>

<template>
  <div
    class="mini-calendar"
    data-testid="mini-calendar"
  >
    <div class="mini-cal-header">
      <span
        class="mini-cal-title"
        data-testid="mini-cal-title"
      >{{ title }}</span>
      <button
        type="button"
        class="mini-cal-nav"
        data-testid="mini-cal-prev"
        aria-label="上一月"
        @click="$emit('shift', -1)"
      >
        ‹
      </button>
      <button
        type="button"
        class="mini-cal-nav"
        data-testid="mini-cal-next"
        aria-label="下一月"
        @click="$emit('shift', 1)"
      >
        ›
      </button>
    </div>
    <div class="mini-cal-weekdays">
      <span
        v-for="wd in WEEKDAY_SHORT"
        :key="wd"
        class="mini-cal-weekday"
      >{{ wd }}</span>
    </div>
    <div class="mini-cal-grid">
      <button
        v-for="day in days"
        :key="day"
        type="button"
        class="mini-cal-day"
        data-testid="mini-cal-day"
        :data-date="day"
        :data-today="String(day === todayString())"
        :data-selected="String(day === schedule.state.anchorDate)"
        :data-outside="String(!isSameMonth(day, schedule.state.anchorDate))"
        :data-has-todo="String((schedule.todosByDate.value.get(day)?.length ?? 0) > 0)"
        @click="$emit('pickDate', day)"
      >
        {{ Number(day.slice(8, 10)) }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.mini-calendar {
  color: var(--text);
}

.mini-cal-header {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mini-cal-title {
  flex: 1;
  font-weight: 600;
}

.mini-cal-nav {
  background: transparent;
  border: none;
  color: var(--text);
  cursor: pointer;
}

.mini-cal-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  font-size: 11px;
  color: var(--muted);
  text-align: center;
}

.mini-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
}

.mini-cal-day {
  height: 28px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.mini-cal-day[data-today='true'] {
  background: var(--accent);
  color: #fff;
}

.mini-cal-day[data-selected='true'] {
  background: color-mix(in srgb, var(--accent) calc(var(--selected-alpha) * 100%), transparent);
}

.mini-cal-day[data-outside='true'] {
  color: var(--muted);
  opacity: 0.45;
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import type { PaletteColor, Todo } from '@/domain/types'
import { formatEventTime } from '@/domain/constants'
import { topPx, heightPx } from '@/domain/timeGeometry'

/**
 * 單一事件方塊，供 DayView（一般樣式）與 WeekView（緊湊樣式）共用
 * （ui-requirements.md §8、§9）。
 *
 * 垂直位置與高度是絕對定位的 inline style，由 topPx／heightPx 換算；
 * 背景透明度不寫死，一律透過 `--event-bg-alpha` 自訂屬性（tokens.css）
 * 以 color-mix 混色，深淺主題各自的數值由 CSS 決定。
 */
const props = defineProps<{
  todo: Todo
  color: PaletteColor
  compact: boolean
}>()

const emit = defineEmits<{
  click: [todoId: string]
}>()

const blockStyle = computed(() => ({
  top: `${topPx(props.todo.startTime)}px`,
  height: `${heightPx(props.todo.startTime, props.todo.endTime)}px`,
  borderLeft: `3px solid ${props.color}`,
  background: `color-mix(in srgb, ${props.color} calc(var(--event-bg-alpha) * 100%), transparent)`,
}))
</script>

<template>
  <div
    class="event-block"
    data-testid="event-block"
    :data-todo-id="todo.id"
    :data-compact="compact ? 'true' : 'false'"
    :style="blockStyle"
    @click="emit('click', todo.id)"
  >
    <div
      class="event-subject"
      data-testid="event-subject"
    >
      {{ todo.subject }}
    </div>
    <div
      class="event-time"
      data-testid="event-time"
    >
      {{ formatEventTime(todo.startTime, todo.endTime) }}
    </div>
  </div>
</template>

<style scoped>
.event-block {
  position: absolute;
  left: 5px;
  right: 5px;
  box-sizing: border-box;
  padding: 4px 6px;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
}

.event-subject,
.event-time {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.event-subject {
  color: var(--text);
  font-size: 13px;
}

.event-time {
  color: var(--muted);
  font-size: 11px;
}

.event-block[data-compact='true'] {
  padding: 2px 5px;
}

.event-block[data-compact='true'] .event-subject {
  font-size: 11px;
}

.event-block[data-compact='true'] .event-time {
  font-size: 10px;
}
</style>

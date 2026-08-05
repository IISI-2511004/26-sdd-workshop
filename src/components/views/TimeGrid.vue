<script setup lang="ts">
import { ref } from 'vue'
import { HOUR_HEIGHT_PX } from '@/domain/constants'

/**
 * 24 小時時間格骨架（ui-requirements.md §8、§9），由 DayView／WeekView 共用。
 *
 * 左側時刻列固定寬 62px，逐時顯示 `HH:00` 標籤；事件層由呼叫端經 `<slot>`
 * 塞入絕對定位的 EventBlock，故此元件不知道待辦內容。
 *
 * `scrollToHour` 必須是可呼叫方法而非掛載時的 side effect（PA-2）——捲動時機
 * 由父層在 `viewMode` 變更後主動觸發。
 */
const HOURS = Array.from({ length: 24 }, (_, i) => i)

const formatHourLabel = (hour: number): string => `${String(hour).padStart(2, '0')}:00`

const scrollEl = ref<HTMLElement | null>(null)

defineExpose<{ scrollToHour(hour: number): void }>({
  scrollToHour(hour: number): void {
    if (scrollEl.value) {
      scrollEl.value.scrollTop = hour * HOUR_HEIGHT_PX
    }
  },
})
</script>

<template>
  <div
    ref="scrollEl"
    data-testid="time-grid"
    class="time-grid"
  >
    <div class="time-grid-inner">
      <div
        data-testid="time-gutter"
        class="time-gutter"
      >
        <div
          v-for="hour in HOURS"
          :key="hour"
          class="gutter-row"
          :data-hour="hour"
        >
          {{ formatHourLabel(hour) }}
        </div>
      </div>
      <div class="time-body">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.time-grid {
  height: 100%;
  overflow-y: auto;
}

.time-grid-inner {
  display: flex;
  position: relative;
}

.time-gutter {
  flex-shrink: 0;
  width: 62px;
}

.gutter-row {
  box-sizing: border-box;
  height: 48px;
  padding-top: 2px;
  border-top: 1px solid var(--grid);
  color: var(--muted);
  font-size: 12px;
  text-align: right;
  padding-right: 8px;
}

.time-body {
  position: relative;
  flex: 1;
  /* 24 小時 × 48px，與 .gutter-row 的逐時高度總和對齊 */
  height: calc(48px * 24);
  background-image: repeating-linear-gradient(
    to bottom,
    var(--grid) 0,
    var(--grid) 1px,
    transparent 1px,
    transparent 48px
  );
}
</style>

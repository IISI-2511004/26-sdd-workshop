<script setup lang="ts">
import type { ViewMode } from '@/domain/types'

/**
 * 主區頂列（ui-requirements.md §7）。
 * 由左至右：今天鈕、上一頁／下一頁鈕、區間標題、檢視切換頁籤（靠右）。
 *
 * 區間標題不在此元件內組字串，一律由呼叫端透過 rangeTitle prop 傳入
 * （來源為 useSchedule().rangeTitle，已由 formatRangeTitle 產出定死格式）。
 */
defineProps<{
  rangeTitle: string
  viewMode: ViewMode
}>()

const emit = defineEmits<{
  goToday: []
  shift: [dir: -1 | 1]
  changeView: [mode: ViewMode]
}>()

const tabs: { mode: ViewMode; testid: string; label: string }[] = [
  { mode: 'day', testid: 'tab-day', label: '當日' },
  { mode: 'week', testid: 'tab-week', label: '當週' },
  { mode: 'month', testid: 'tab-month', label: '當月' },
]
</script>

<template>
  <div
    data-testid="topbar"
    class="topbar"
  >
    <button
      type="button"
      data-testid="today-btn"
      class="today-btn"
      @click="emit('goToday')"
    >
      今天
    </button>
    <button
      type="button"
      data-testid="prev-btn"
      class="nav-btn"
      aria-label="上一頁"
      @click="emit('shift', -1)"
    >
      ‹
    </button>
    <button
      type="button"
      data-testid="next-btn"
      class="nav-btn"
      aria-label="下一頁"
      @click="emit('shift', 1)"
    >
      ›
    </button>
    <div
      data-testid="range-title"
      class="range-title"
    >
      {{ rangeTitle }}
    </div>
    <div
      class="view-tabs"
      role="tablist"
    >
      <button
        v-for="tab in tabs"
        :key="tab.mode"
        type="button"
        :data-testid="tab.testid"
        class="view-tab"
        role="tab"
        :aria-selected="viewMode === tab.mode ? 'true' : 'false'"
        @click="emit('changeView', tab.mode)"
      >
        {{ tab.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  height: 64px;
  border-bottom: 1px solid var(--line);
}

.today-btn {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  border-radius: 8px;
  padding: 6px 14px;
  cursor: pointer;
}

.nav-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  border-radius: 8px;
  cursor: pointer;
}

.range-title {
  font-size: 20px;
  color: var(--text);
  margin-right: auto;
}

.view-tabs {
  display: flex;
  gap: 4px;
}

.view-tab {
  border: none;
  background: transparent;
  color: var(--muted);
  padding: 6px 14px;
  border-radius: 8px;
  cursor: pointer;
}

.view-tab[aria-selected='true'] {
  background: var(--card);
  color: var(--text);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}
</style>

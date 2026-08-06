<script setup lang="ts">
/**
 * 側邊欄外觀切換（T09、ui-requirements.md §6）。
 *
 * 無 emits：直接呼叫 useSchedule().setTheme()，選用狀態以 aria-pressed 表達。
 */
import { useSchedule } from '@/composables/useSchedule'

const schedule = useSchedule()
</script>

<template>
  <div class="theme-switch">
    <div class="theme-switch-title">
      外觀
    </div>
    <div class="theme-switch-buttons">
      <button
        type="button"
        class="theme-btn"
        data-testid="theme-light-btn"
        :aria-pressed="schedule.state.theme === 'light'"
        @click="schedule.setTheme('light')"
      >
        淺色
      </button>
      <button
        type="button"
        class="theme-btn"
        data-testid="theme-dark-btn"
        :aria-pressed="schedule.state.theme === 'dark'"
        @click="schedule.setTheme('dark')"
      >
        深色
      </button>
    </div>
  </div>
</template>

<style scoped>
.theme-switch {
  border-top: 1px solid var(--line);
  padding-top: 12px;
}

.theme-switch-title {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 8px;
}

.theme-switch-buttons {
  display: flex;
  gap: 6px;
}

.theme-btn {
  flex: 1;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  padding: 6px 0;
  cursor: pointer;
}

.theme-btn[aria-pressed='true'] {
  background: var(--card);
  color: var(--text);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}
</style>

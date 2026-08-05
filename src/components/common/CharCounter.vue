<script setup lang="ts">
/**
 * 字數計數器（T17、FR-27）。
 *
 * 定位於輸入欄右下角，純顯示、不攔截滑鼠事件、不可被選取。
 */
import { formatCounter } from '@/domain/constants'

const props = defineProps<{ current: number; max: number }>()
</script>

<template>
  <span
    class="char-counter"
    data-testid="char-counter"
  >{{ formatCounter(props.current, props.max) }}</span>
</template>

<style scoped>
.char-counter {
  position: absolute;
  right: 8px;
  bottom: 6px;
  font-size: 12px;
  color: var(--muted);
  pointer-events: none;
  user-select: none;
}
</style>

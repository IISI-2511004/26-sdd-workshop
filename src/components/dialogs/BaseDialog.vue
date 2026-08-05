<script setup lang="ts">
/**
 * 對話框基礎元件（T17、ui-requirements.md §11、§12）。
 *
 * 提供遮罩、置中、寬度與 z-index，內容由 slot 承載。
 * 點擊遮罩區域關閉；點擊對話框內部以 @click.stop 阻止事件冒泡至遮罩，不關閉。
 */
defineProps<{ width: number; zIndex: number }>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <div
    class="dialog-overlay"
    data-testid="dialog-overlay"
    :style="{ zIndex }"
    @click="emit('close')"
  >
    <div
      class="dialog-box"
      :style="{ width: `${width}px` }"
      @click.stop
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.dialog-box {
  max-height: 90vh;
  overflow-y: auto;
  background: var(--card);
  color: var(--text);
  border-radius: 10px;
}
</style>

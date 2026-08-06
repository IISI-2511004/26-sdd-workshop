<script setup lang="ts">
/**
 * 二次確認對話框（T17、SA-D5）。
 *
 * 純呈現元件：不持有狀態，「刪除」以週末色標示危險性。
 * 與兩個表單對話框一樣包在 BaseDialog 內 —— 它疊在表單框之上時同樣需要遮罩，
 * 且 z-index 須由對話框堆疊索引推導才能正確蓋住下層（SD §2.4）。
 * 點遮罩等同「取消」。
 */
import BaseDialog from './BaseDialog.vue'

const CONFIRM_DIALOG_WIDTH = 380

defineProps<{ message: string; zIndex: number }>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
</script>

<template>
  <BaseDialog
    :width="CONFIRM_DIALOG_WIDTH"
    :z-index="zIndex"
    @close="emit('cancel')"
  >
    <div
      class="confirm-dialog"
      data-testid="confirm-dialog"
    >
      <p
        class="confirm-message"
        data-testid="confirm-message"
      >
        {{ message }}
      </p>
      <div class="confirm-actions">
        <button
          type="button"
          class="btn-cancel"
          data-testid="confirm-cancel"
          @click="emit('cancel')"
        >
          取消
        </button>
        <button
          type="button"
          class="btn-danger"
          data-testid="confirm-ok"
          @click="emit('confirm')"
        >
          刪除
        </button>
      </div>
    </div>
  </BaseDialog>
</template>

<style scoped>
.confirm-dialog {
  padding: 20px;
}

.confirm-message {
  color: var(--text);
  margin: 0 0 16px;
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn-cancel {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
}

.btn-danger {
  border: none;
  background: var(--weekend);
  color: #fff;
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
}
</style>

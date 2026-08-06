<script setup lang="ts">
/**
 * 側邊欄品牌區與新增入口（T09、ui-requirements.md §3）。
 *
 * 純呈現元件：不持有狀態，點擊主行動按鈕只 emit，由 App.vue 決定如何開啟對話框。
 */
defineEmits<{ openTodoForm: [] }>()
</script>

<template>
  <div class="brand-bar">
    <div
      class="brand"
      data-testid="brand"
    >
      <div class="brand-icon">
        曆
      </div>
      <span class="brand-name">行事曆待辦</span>
    </div>
    <button
      type="button"
      class="add-todo-btn"
      data-testid="add-todo-btn"
      @click="$emit('openTodoForm')"
    >
      ＋ 新增待辦事項
    </button>
  </div>
</template>

<style scoped>
.brand-bar {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-icon {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  background: var(--accent);
  color: #fff;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
}

.add-todo-btn {
  width: 100%;
  border: none;
  border-radius: 10px;
  background: var(--accent);
  color: #fff;
  padding: 10px 12px;
  font-size: 14px;
  cursor: pointer;
}
</style>

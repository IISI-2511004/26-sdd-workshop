<script setup lang="ts">
import { useSchedule } from '@/composables/useSchedule'

/**
 * 側邊欄事項種類清單（T10，ui-requirements §5）。
 *
 * 直接消費 useSchedule().state.categories（已依 createdAt 排序，
 * 新增者置於末端），不接受 props——與 T07 的狀態層單一權威一致。
 */
const emit = defineEmits<{ openCategoryForm: [categoryId?: string] }>()

const schedule = useSchedule()
</script>

<template>
  <section
    class="category-list"
    data-testid="category-list"
  >
    <div class="category-list__header">
      <h2 class="category-list__title">
        事項種類
      </h2>
      <button
        type="button"
        class="category-list__add-btn"
        data-testid="category-add-btn"
        @click="emit('openCategoryForm', undefined)"
      >
        ＋ 新增
      </button>
    </div>
    <ul class="category-list__items">
      <li
        v-for="category in schedule.state.categories"
        :key="category.id"
        class="category-list__item"
        data-testid="category-item"
        :data-category-id="category.id"
        @click="emit('openCategoryForm', category.id)"
      >
        <span
          class="category-list__swatch-dot"
          data-testid="category-swatch-dot"
          :data-color="category.color"
          :style="{ backgroundColor: category.color }"
        />
        <span class="category-list__name">{{ category.name }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.category-list__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.category-list__title {
  color: var(--text);
}

.category-list__add-btn {
  background: none;
  border: none;
  color: var(--accent);
  cursor: pointer;
}

.category-list__items {
  list-style: none;
  margin: 0;
  padding: 0;
}

.category-list__item {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.category-list__swatch-dot {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  flex-shrink: 0;
}

.category-list__name {
  color: var(--text);
}
</style>

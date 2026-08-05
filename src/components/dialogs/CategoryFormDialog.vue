<script setup lang="ts">
/**
 * 事項種類表單對話框（T20、ui-requirements.md §12），新增與編輯共用。
 *
 * PA-5：本元件不直接呼叫 store。只用 validateCategory 產生 E-04 並在通過時
 * emit submit；E-05／E-06／E-07 由 App.vue 接住 store 回傳後經 errorCode
 * prop 傳回，本元件只負責把對應文案顯示於同一個 dialog-error 位置。
 * 內部驗證錯誤（E-04）優先於 errorCode prop 顯示。
 */
import { computed, ref } from 'vue'
import BaseDialog from './BaseDialog.vue'
import CharCounter from '../common/CharCounter.vue'
import { validateCategory } from '@/domain/validation'
import { CATEGORY_NAME_MAX_LENGTH, ERROR_MESSAGES, PALETTE } from '@/domain/constants'
import type {
  Category,
  CategoryActionErrorCode,
  CategoryInput,
  ErrorCode,
  PaletteColor,
} from '@/domain/types'

const props = defineProps<{
  mode: 'create' | 'edit'
  category?: Category | undefined
  errorCode?: CategoryActionErrorCode | null | undefined
  errorCount?: number | undefined
  /** 由對話框堆疊索引推導（SD §2.4）；巢狀時須高於下層待辦框 */
  zIndex: number
}>()
const emit = defineEmits<{ submit: [input: CategoryInput]; requestDelete: []; close: [] }>()

// 種類對話框層級須高於待辦對話框（1000）；App 層之後會改為由堆疊索引推導，此處暫寫死。

const name = ref(props.mode === 'edit' && props.category ? props.category.name : '')
const color = ref<PaletteColor>(props.mode === 'edit' && props.category ? props.category.color : PALETTE[0]!)
const localError = ref<ErrorCode | null>(null)

const title = computed(() => (props.mode === 'create' ? '新增事項種類' : '編輯事項種類'))

const errorMessage = computed<string | null>(() => {
  if (localError.value === 'E-04') return ERROR_MESSAGES['E-04']
  if (props.errorCode === 'E-05') return ERROR_MESSAGES['E-05'](props.errorCount ?? 0)
  if (props.errorCode === 'E-06') return ERROR_MESSAGES['E-06']
  if (props.errorCode === 'E-07') return ERROR_MESSAGES['E-07']
  return null
})

function selectColor(c: PaletteColor): void {
  color.value = c
}

function handleSave(): void {
  const input: CategoryInput = { name: name.value, color: color.value }
  const error = validateCategory(input)
  if (error) {
    localError.value = error
    return
  }
  localError.value = null
  emit('submit', input)
}
</script>

<template>
  <BaseDialog
    :width="380"
    :z-index="zIndex"
    @close="emit('close')"
  >
    <div
      class="category-dialog"
      data-testid="category-dialog"
    >
      <h2
        class="category-dialog__title"
        data-testid="category-dialog-title"
      >
        {{ title }}
      </h2>

      <label class="category-dialog__field">
        <span class="category-dialog__label">名稱</span>
        <span class="category-dialog__name-wrap">
          <input
            v-model="name"
            type="text"
            class="category-dialog__name-input"
            data-testid="category-name"
            :maxlength="CATEGORY_NAME_MAX_LENGTH"
            placeholder="例如：旅遊"
          >
          <CharCounter
            :current="name.length"
            :max="CATEGORY_NAME_MAX_LENGTH"
          />
        </span>
      </label>

      <div class="category-dialog__field">
        <span class="category-dialog__label">顏色</span>
        <div class="category-dialog__palette">
          <button
            v-for="c in PALETTE"
            :key="c"
            type="button"
            class="category-dialog__swatch"
            data-testid="category-color-swatch"
            :data-color="c"
            :data-selected="c === color"
            :style="{ backgroundColor: c }"
            @click="selectColor(c)"
          />
        </div>
      </div>

      <p
        v-if="errorMessage"
        class="category-dialog__error"
        data-testid="dialog-error"
      >
        {{ errorMessage }}
      </p>

      <div class="category-dialog__actions">
        <button
          v-if="mode === 'edit'"
          type="button"
          class="btn-danger category-dialog__delete"
          data-testid="category-delete"
          @click="emit('requestDelete')"
        >
          刪除
        </button>
        <div class="category-dialog__spacer" />
        <button
          type="button"
          class="btn-cancel"
          data-testid="category-cancel"
          @click="emit('close')"
        >
          取消
        </button>
        <button
          type="button"
          class="btn-primary"
          data-testid="category-save"
          @click="handleSave"
        >
          儲存
        </button>
      </div>
    </div>
  </BaseDialog>
</template>

<style scoped>
.category-dialog {
  padding: 20px;
}

.category-dialog__title {
  font-size: 18px;
  font-weight: bold;
  color: var(--text);
  margin: 0 0 16px;
}

.category-dialog__field {
  display: block;
  margin-bottom: 16px;
}

.category-dialog__label {
  display: block;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 4px;
}

.category-dialog__name-wrap {
  position: relative;
  display: block;
}

.category-dialog__name-input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 40px 8px 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
  color: var(--text);
}

.category-dialog__palette {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-dialog__swatch {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid var(--card);
  outline: 2px solid transparent;
  outline-offset: 1px;
  cursor: pointer;
  padding: 0;
}

.category-dialog__swatch[data-selected='true'] {
  outline-color: currentColor;
}

.category-dialog__error {
  font-size: 12px;
  color: var(--weekend);
  margin: 0 0 12px;
}

.category-dialog__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.category-dialog__spacer {
  flex: 1;
}

.btn-cancel {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
}

.btn-primary {
  border: none;
  background: var(--accent);
  color: #fff;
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

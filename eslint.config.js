import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**', 'node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
  },
  {
    rules: {
      // NFR-05：禁止以 v-html 呈現任何使用者輸入（XSS）
      'vue/no-v-html': 'error',
      // NFR-09：錯誤處理不得使用空 catch，至少要有 log
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
]

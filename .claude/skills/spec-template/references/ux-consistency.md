# UX 一致性 — 現行具體值（spec-template 專用參考）

> 本檔是**易變的專案具體值**（i18n key、業務錯誤碼、CSS 範式、參考路徑）的**預設值來源**。
> `spec-template` 訪談時會先詢問使用者 i18n 權威來源（檔案或位置）：有提供以該來源為準（不一致時同步本檔）；**未提供時以本檔為預設值**，並於 spec §12 註明「採預設值（未經權威來源確認）」。
> **權威來源**：未設定（團隊確認後請填入實際路徑，例如 `frontend/src/i18n/zh-TW.json`）。
> **上次同步**：2026-06-02。變更時**只需更新本檔**，無需動 skill 本體。

## 1. CustomToast i18n key（CRUD 結果提示）

| 情境 | i18n key | 備註 |
|---|---|---|
| 新增成功 | `t-add-f-success` | 傳入 `{ f: 「<名稱>」 }` |
| 編輯／更新成功 | `t-update-function-success` | |
| 刪除成功 | `t-delete-function-success` | |
| 後端錯誤（非業務錯誤） | `t-backend-error` | 不彈系統錯誤對話框 |

## 2. 業務錯誤

- 名稱重複錯誤碼：`4090` → 對應欄位（InputText）下方紅字「<具體訊息>」+ CustomToast 顯示同訊息

## 3. 元件

- 結果提示元件：`CustomToast`
- 輸入元件：PrimeVue `InputText` / `Textarea`

## 4. 字數計數器範式

- 規範：**有 `v-model` 的可輸入欄位都要顯示字數計數器**；`:disabled` 或唯讀顯示的不顯示。
- 上限值 `:maxlength` 必須與後端 DTO `@Size` / 資料表欄位長度一致，禁止前端硬寫不一致的值。
- 現行範式（同既有實作 `frontend/src/views/report/ImportSR.vue`）：

```html
<div class="relative">
  <InputText style="padding-right: 4rem" ... />
  <span class="absolute right-2 bottom-0 text-sm text-slate-500 pointer-events-none select-none">{{ value.length }}/{{ MAX }}</span>
</div>
```

## 5. 匯入／批次操作 Toast 格式

- 成功格式：`匯入完成：成功 X / Y 筆，與既有重複 N 筆`
- 失敗詳列（如需要）：以獨立 Dialog 呈現「成功筆數 / 失敗筆數」＋失敗的「列數、欄位、原因」

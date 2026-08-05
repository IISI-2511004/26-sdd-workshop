/**
 * 資料契約的**編譯期權威**（03-sd-design.md §3.1 之 A1）。
 *
 * 注意：TypeScript 型別在執行期不存在。從 localStorage 反序列化回來的資料
 * 必須經由 `storage/scheduleStorage.ts` 的 `parseState()`（執行期權威 A2）收斂，
 * **禁止在其他任何位置對 storage 資料做型別斷言**。
 */

export type ThemeName = 'dark' | 'light'
export type ViewMode = 'day' | 'week' | 'month'

/** 'YYYY-MM-DD'（本地時區日曆日，非 UTC 瞬間） */
export type DateString = string
/** 'HH:mm'，24 小時制、補零 */
export type TimeString = string

/** 固定 10 色色盤（BR-06）。字面量聯集使色碼約束成為編譯期檢查。 */
export type PaletteColor =
  | '#2a78d6'
  | '#16a085'
  | '#e07a5f'
  | '#f2b705'
  | '#e0518a'
  | '#7c5cff'
  | '#8d6e63'
  | '#26a69a'
  | '#ef5350'
  | '#5c6bc0'

export interface Category {
  id: string
  /** 非空白、≤ 50 字（SA-D11）；不強制唯一（D8） */
  name: string
  color: PaletteColor
  /** ISO 8601，供「新增者置於清單末端」排序 */
  createdAt: string
}

export interface Todo {
  id: string
  /** 非空白、≤ 100 字（BR-10） */
  subject: string
  /** → Category.id（BR-03、INV-01） */
  categoryId: string
  date: DateString
  /** 00:00 ~ 23:58（SA-D2） */
  startTime: TimeString
  /** 00:01 ~ 23:59，且嚴格大於 startTime（BR-02、INV-03） */
  endTime: TimeString
  createdAt: string
  updatedAt: string
}

export interface PersistedState {
  schemaVersion: 1
  theme: ThemeName
  categories: Category[]
  todos: Todo[]
}

export type ErrorCode = 'E-01' | 'E-02' | 'E-03' | 'E-04' | 'E-05' | 'E-06' | 'E-07' | 'E-08'

/**
 * 寫入型 action 的回傳值。
 *
 * 偏離 SD §3.2（PA-3）：SD 原定 `params?: Record<string, string | number>`，
 * 此處收窄為 `n?: number` —— 七個錯誤碼中只有 E-05 需要帶值（引用筆數），
 * 泛型 Record 會讓呼叫端拿到 `string | number` 而必須額外收窄才能格式化。
 *
 * 型別參數 `C` 讓每個 action 宣告它**實際可能回傳**的錯誤碼子集
 * （例如待辦相關 action 永遠不會回 E-05）。呼叫端因此不必為不可能的
 * 錯誤碼寫轉換或 fallback —— 同 DEV-05 的原則。
 */
export type ActionResult<C extends ErrorCode = ErrorCode> =
  | { ok: true }
  | { ok: false; code: C; n?: number | undefined }

/** 待辦表單對話框可能顯示的錯誤碼：三條驗證錯誤 ＋ 儲存失敗 */
export type TodoActionErrorCode = Extract<ErrorCode, 'E-01' | 'E-02' | 'E-03' | 'E-07' | 'E-08'>
/** 種類表單對話框可能顯示的錯誤碼：名稱驗證 ＋ 兩條刪除阻擋 ＋ 儲存失敗 */
export type CategoryActionErrorCode = Extract<ErrorCode, 'E-04' | 'E-05' | 'E-06' | 'E-07'>

export interface TodoInput {
  subject: string
  categoryId: string
  date: DateString
  startTime: TimeString
  endTime: TimeString
}

export interface CategoryInput {
  name: string
  color: PaletteColor
}

/**
 * data-testid 契約 —— 階段 3.5（驗收先行）建立，階段 5 實作必須據此對齊。
 *
 * 為何獨立成檔：驗收測試先於實作寫成，locator 若散落各測試檔，
 * 實作階段就會出現「測試遷就實作」的漂移。集中於此，讓契約先於實作固定下來。
 *
 * 命名規則：kebab-case；需要區辨個體者一律另掛 data 屬性
 * （例如 data-date="2026-08-05"、data-todo-id、data-category-id、data-color），
 * 而非把識別值編進 testid。
 */
export const TID = {
  // 版面（FR-01）
  app: 'app',
  sidebar: 'sidebar',
  main: 'main-area',

  // 側邊欄（FR-04、FR-05、FR-06、FR-02）
  brand: 'brand',
  addTodoBtn: 'add-todo-btn',
  miniCalendar: 'mini-calendar',
  miniCalTitle: 'mini-cal-title',
  miniCalPrev: 'mini-cal-prev',
  miniCalNext: 'mini-cal-next',
  miniCalDay: 'mini-cal-day', // + data-date
  categoryList: 'category-list',
  categoryAddBtn: 'category-add-btn',
  categoryItem: 'category-item', // + data-category-id
  categorySwatchDot: 'category-swatch-dot',
  themeLightBtn: 'theme-light-btn',
  themeDarkBtn: 'theme-dark-btn',

  // 頂列（FR-07、FR-11）
  topbar: 'topbar',
  todayBtn: 'today-btn',
  prevBtn: 'prev-btn',
  nextBtn: 'next-btn',
  rangeTitle: 'range-title',
  tabDay: 'tab-day',
  tabWeek: 'tab-week',
  tabMonth: 'tab-month',

  // 檢視（FR-08、FR-09、FR-10、FR-12）
  dayView: 'day-view',
  weekView: 'week-view',
  monthView: 'month-view',
  timeGrid: 'time-grid',
  timeGutter: 'time-gutter',
  eventBlock: 'event-block', // + data-todo-id
  eventSubject: 'event-subject',
  eventTime: 'event-time',
  monthCell: 'month-cell', // + data-date
  monthChip: 'month-chip', // + data-todo-id
  monthMore: 'month-more',

  // 待辦對話框（FR-13、FR-15、FR-16、FR-17）
  todoDialog: 'todo-dialog',
  todoDialogTitle: 'todo-dialog-title',
  todoSubject: 'todo-subject',
  todoCategory: 'todo-category',
  todoDate: 'todo-date',
  todoStart: 'todo-start',
  todoEnd: 'todo-end',
  todoNewCategoryBtn: 'todo-new-category-btn',
  todoSave: 'todo-save',
  todoCancel: 'todo-cancel',
  todoDelete: 'todo-delete',

  // 種類對話框（FR-18、FR-20、FR-21、FR-22）
  categoryDialog: 'category-dialog',
  categoryDialogTitle: 'category-dialog-title',
  categoryName: 'category-name',
  categoryColorSwatch: 'category-color-swatch', // + data-color
  categorySave: 'category-save',
  categoryCancel: 'category-cancel',
  categoryDelete: 'category-delete',

  // 共用（FR-16、FR-21、FR-27、E-01~E-07）
  dialogOverlay: 'dialog-overlay',
  dialogError: 'dialog-error',
  charCounter: 'char-counter',
  confirmDialog: 'confirm-dialog',
  confirmMessage: 'confirm-message',
  confirmOk: 'confirm-ok',
  confirmCancel: 'confirm-cancel',
} as const

/** localStorage 單鍵（03-sd-design.md §3.4，SA-D8） */
export const STORAGE_KEY = 'personal-schedule'

/** 格式化定死值（03-sd-design.md §10.2）—— 測試與實作必須共用同一組常數 */
export const FMT = {
  /** 當週標題分隔：EN DASH U+2013，前後各一半形空格 */
  WEEK_TITLE_DASH: ' – ',
  /** 事件方塊時間分隔：EN DASH U+2013，前後無空格 */
  EVENT_TIME_DASH: '–',
} as const

/** 錯誤訊息定死文案（02-sa-spec.md §5.8） */
export const ERR = {
  'E-01': '請輸入主旨',
  'E-02': '請選擇日期',
  'E-03': '迄時必須晚於起時（活動不跨日）',
  'E-04': '請輸入名稱',
  'E-05': (n: number) => `此種類尚有${n}筆待辦，無法刪除`,
  'E-06': '至少須保留一個事項種類',
  'E-07': '儲存失敗：瀏覽器儲存空間不足',
} as const

/** 預設 7 個事項種類（BR-11 / FR-24） */
export const SEED_CATEGORIES = [
  { name: '工作', color: '#2a78d6' },
  { name: '個人', color: '#16a085' },
  { name: '會議', color: '#e07a5f' },
  { name: '提醒', color: '#f2b705' },
  { name: '健康/運動', color: '#e0518a' },
  { name: '學習', color: '#7c5cff' },
  { name: '家庭', color: '#8d6e63' },
] as const

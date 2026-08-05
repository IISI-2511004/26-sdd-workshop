# 決策記錄

---

## [D001] 專案 scaffold 提前至階段 3.5 建立（階段權限邊界偏離）

- **日期**：2026-08-05
- **決策者**：使用者（明確指示）；Claude Code 執行並記錄
- **背景**：AGENTS.md「階段權限邊界」規定**階段 1~4 只產出／修改 `docs/`，禁止修改 `src/`**，`src/` 與 `tests/` 要到階段 5 才可異動（階段 3.5 的例外只有 `tests/` 紅燈骨架）。
  但階段 3.5 的驗收骨架依 `docs/03-sd-design.md` §7.4 必須**跑在 `vite build` 的 `dist/` 出貨產物上**（消除落差 G1「dev server ≠ 出貨產物」）。
  若無專案 scaffold，Playwright 的 `webServer` 無從啟動，驗收骨架連「能執行並如實失敗」都做不到，
  紅燈證據將淪為「因為專案不存在而失敗」，而非「因為功能未實作而失敗」——兩者在證據價值上完全不同。
- **選項**：
  - **A. scaffold 提前至階段 3.5**：本階段建立建置骨架與空殼，骨架可對真實出貨產物執行並如實紅燈。代價：偏離階段權限邊界，本階段動到 `src/`。
  - **B. 維持邊界，階段 3.5 只寫測試檔不執行**：不違反規範，但無法產出可執行的紅燈證據，`stage-3.5-red` 的 tag 名實不符，且 DoD「首次執行的紅燈輸出已存檔留證」無法滿足。
  - **C. 骨架改跑 dev server**：不需完整 scaffold（仍需 Vite 專案），但直接違反 SD 的 D7 策略，把 G1 落差留到階段 6 才爆。
- **決策**：採 **A**。
- **理由**：驗收先行的目的是「先紅後綠有客觀證據」（`stage35-acceptance.md` 目的節）。
  選項 B 產出的是「無法執行」而非「執行後失敗」，證據強度不足；選項 C 犧牲的是 SD 已識別的高風險落差。
  A 的偏離範圍可控——本階段的 `src/` 內容嚴格限定為**建置骨架與空殼**（`main.ts` 掛載 + `App.vue` 顯示「尚未實作」），
  不含任何功能實作，因此 6 條 AC 全數如實失敗。
- **影響範圍**：
  - 本階段新增：`package.json`／`package-lock.json`／`vite.config.ts`／`tsconfig.json`／`index.html`／`eslint.config.js`／`playwright.config.ts`／`.gitignore`
  - 本階段新增：`src/main.ts`、`src/App.vue`（空殼）
  - 本階段新增：`scripts/{compile,package,run,stop}.{ps1,sh}`（FR-28，原屬階段 5 交付物，一併提前）
  - **階段 5 起，`src/` 的功能實作仍須依 TDD（先寫失敗測試再實作）**，本偏離不放寬該要求。
  - 階段 6 的 SD 合規對照須將本筆列為「已記錄之偏離」，不得判為無紀錄偏離。

---

## [D002] 框架基線既存的 user-login 範例測試予以保留

- **日期**：2026-08-05
- **決策者**：Claude Code（依 AGENTS.md／CLAUDE.md 原則）
- **背景**：repo 基線含 `tests/e2e/user-login.spec.ts` 與 `docs/specs/2026-06-02-user-login.md`，
  屬六階段框架自帶的範例，與本專案（個人待辦事項行事曆）無關。
  執行 `npx playwright test` 時會一併列入（5 個 skipped），使 stage-3.5 的執行證據混入無關項目。
- **選項**：A. 刪除範例檔；B. 保留但於證據檔註明；C. 以 `testMatch` 排除。
- **決策**：採 **B**。
- **理由**：CLAUDE.md 開發四大原則之「精確異動」明訂「不移除原本就存在的廢棄程式碼，除非被明確要求」。
  選項 C 會讓它從報告中消失，反而降低可見度。
- **影響範圍**：`docs/artifacts/stage-3.5-red.txt` 已加註；階段 6 報告須再次點明其與 AC 判定無關。
  **若使用者要求清理，屬明確授權，可於後續階段刪除。**

---

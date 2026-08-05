# GitHub Copilot 指示

本倉庫以根目錄的 `AGENTS.md` 為所有 AI Agent 的**共同指示來源**，請先讀取並遵循其中的：

1. 六階段開發流程與各階段交付物——每階段開始前，先讀 `docs/agent-guides/` 對應指引。
2. 階段權限邊界——階段 1~4 禁改 `src/`、階段 5 才可實作（TDD）、階段 6 禁改實作碼。
3. 品質機制——階段 tag 與 `scripts/check-stage-gate.ps1` 交棒檢查、偏離就地記錄、
   外部審查三分檔複審閉環、NFR 逐指標判定。
4. 通用工程規範——繁體中文文件、Conventional Commits、參數化查詢、不空 catch。

本檔不重複流程內容；`AGENTS.md` 修訂時本檔無需同步。

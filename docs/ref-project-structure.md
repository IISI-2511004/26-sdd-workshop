# 參考附錄：專案結構慣例（依語言）

> **定位**：本檔為 `00-dev-workflow.md` 階段 5（實作）的**可替換參考**。
> 流程正文不寫死任何語言的目錄結構；實作時依實際語言挑選下方對應段落套用。
> 預設語言為 **Java / Spring Boot**（呼應全域偏好）；採用其他語言前請先確認。
>
> 各語言段落彼此獨立，新增語言時只新增一段，不影響其他段落與流程正文。

---

## 通用約定（跨語言）

| 項目 | 約定 |
|------|------|
| 文件 | 各階段交付物一律置於 `docs/`，沿用 `00`~`06` 編號 |
| 設定/敏感資訊 | 走環境變數或 secrets，不寫死於程式碼 |
| 建置與啟動 | 每個專案須提供可重現的 compile／package／run 腳本 |
| 測試位置 | 測試與被測程式碼鏡像對應，命名可一眼對照 |
| 容器化 | 優先 Podman，其次 Docker；提供 `Containerfile`/`Dockerfile` |

---

## Java / Spring Boot（預設）

| 路徑 | 用途 |
|------|------|
| `src/main/java/<base>/controller/` | REST 端點（對應 SD 的 API 設計） |
| `src/main/java/<base>/service/` | 業務邏輯、交易與並發控制 |
| `src/main/java/<base>/repository/` | 資料存取（參數化查詢） |
| `src/main/java/<base>/domain/`（或 `entity/`） | 領域實體、Enum、狀態機 |
| `src/main/java/<base>/dto/` | 請求/回應 DTO 與驗證註解 |
| `src/main/java/<base>/config/` | 安全、認證、跨切面設定 |
| `src/main/resources/db/migration/` | Flyway migration（`V_n__*.sql`） |
| `src/main/resources/application*.yml` | 設定檔（敏感值用環境變數） |
| `src/test/java/<base>/...` | 單元/整合測試（鏡像主程式套件） |
| `pom.xml` / `build.gradle` | 相依與建置 |

- **建置/啟動**：`./mvnw clean package`、`./mvnw spring-boot:run`（或 Gradle 對應指令）。
- **測試**：`./mvnw test`；TDD 以 JUnit 5 + Mockito 為主。

---

## Node.js / TypeScript（替代）

| 路徑 | 用途 |
|------|------|
| `src/routes/`（或 `controllers/`） | HTTP 端點 |
| `src/services/` | 業務邏輯 |
| `src/repositories/`（或 `db/`） | 資料存取 |
| `src/domain/`（或 `models/`） | 領域模型、型別 |
| `src/dto/`（或 `schemas/`） | 請求/回應結構與驗證（如 zod） |
| `src/config/` | 設定與跨切面 |
| `migrations/` | 資料庫 migration |
| `test/`（或 `*.test.ts` 同層） | 測試 |
| `package.json` | 相依與 scripts |

- **建置/啟動**：`npm run build`、`npm start`。
- **測試**：`npm test`；TDD 以 Vitest／Jest 為主。

---

## Python（替代）

| 路徑 | 用途 |
|------|------|
| `app/api/`（或 `routers/`） | HTTP 端點 |
| `app/services/` | 業務邏輯 |
| `app/repositories/`（或 `db/`） | 資料存取 |
| `app/domain/`（或 `models/`） | 領域模型 |
| `app/schemas/` | 請求/回應結構（如 Pydantic） |
| `app/core/` | 設定與跨切面 |
| `migrations/`（如 Alembic） | 資料庫 migration |
| `tests/` | 測試 |
| `pyproject.toml` | 相依與工具設定 |

- **建置/啟動**：`pip install -e .`、`uvicorn app.main:app`（依框架而定）。
- **測試**：`pytest`；TDD 以 pytest 為主。

---

*新增語言時，複製任一段落結構，填入該語言的目錄慣例與建置/測試指令即可。*

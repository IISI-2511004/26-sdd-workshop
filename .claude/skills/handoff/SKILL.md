---
name: handoff
description: >
  當使用者暫停工作、切換任務、下班交接，或需要讓他人接手目前工作、
  記錄進度與待辦時觸發。
user-invocable: true
disable-model-invocation: false
allowed-tools: Read Write Glob Grep Bash(git branch:*) Bash(git status:*) Bash(git log:*) Bash(git config:*) Bash(mkdir:*) Bash(date:*)
argument-hint: [主題名稱]
---

# Handoff — 交接紀錄產出

當成員暫停工作、切換任務或下班交接時，產出結構化的交接紀錄，讓接手的人能快速掌握狀態。

## 行為規則

- 先自動蒐集再詢問補充，減少手動填寫
- 交接紀錄使用繁體中文（台灣用語）
- 產出後不自動銜接其他 skill

## 步驟一：自動蒐集

不需使用者輸入，自動執行以下操作：

1. `git branch --show-current` — 目前所在分支
2. `git status` — 未 commit 的變更
3. `git log -5 --oneline` — 最近 5 筆 commit
4. `git config user.name` — 取得交接人名稱（填入檔名與紀錄）
5. 從分支名稱中擷取 task-id（**假設命名慣例為 `feature/FR-03-user-auth` → `FR-03`**；不符此慣例則略過此步，改用 `$ARGUMENTS` 或詢問）
6. 用 task-id 反查 `docs/specs/` 中關聯的 spec 檔案
7. 如果有 `$ARGUMENTS`，以此作為主題名稱；否則從分支名稱推導

## 步驟二：詢問補充

依序詢問（每次一個問題）：

1. 「目前做到哪？還有哪些沒完成？」
2. 「有沒有已知的坑或注意事項？」
3. 「接手的人需要優先處理什麼？」

如果自動蒐集的資訊已經很完整，可以將問題合併或簡化。

## 步驟三：產出紀錄

1. 讀取本 skill 目錄下的 `template.md` 取得標準格式
2. 以 `date +%F` 取得當天日期（不要憑記憶填寫）
3. 將蒐集資訊與使用者補充填入各區段
4. 確認 `docs/handoffs/` 目錄存在，不存在則建立
5. 寫入 `docs/handoffs/YYYY-MM-DD-<人員>-<主題>.md`（人員取自 `git config user.name`）
6. 呈現交接紀錄摘要，請使用者確認
7. 使用者確認後，結束

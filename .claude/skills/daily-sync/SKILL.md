---
name: daily-sync
description: >
  當使用者需要同步小組進度、準備每日站會、回顧當日工作，或想彙整近期
  git 提交與未完成事項時觸發。
user-invocable: true
disable-model-invocation: false
allowed-tools: Read Write Glob Grep Bash(git log:*) Bash(git branch:*) Bash(git symbolic-ref:*) Bash(mkdir:*) Bash(date:*)
argument-hint: [天數，預設 1]
---

# Daily Sync — 每日進度摘要

自動從 git 與專案文件中蒐集進度資訊，產出小組每日摘要。

## 行為規則

- 以自動掃描為主，最小化手動輸入
- 產出使用繁體中文（台灣用語）
- 預設掃描 1 天，可透過 `$ARGUMENTS` 指定天數（如 `/daily-sync 7` 掃描近 7 天）
- 產出後不自動銜接其他 skill

## 步驟一：自動掃描

不需使用者輸入，自動執行以下操作：

1. 取得掃描天數：`$ARGUMENTS` 有值則使用，否則預設 1
2. `git log --all --since="N days ago" --format="%h %an %s" --no-merges` — 抓所有分支近期 commit，依 author 分組
3. 偵測主分支：`git symbolic-ref --short refs/remotes/origin/HEAD`（取 `origin/` 後的名稱），偵測不到才退回 `main`；以 `git branch -a --no-merged <主分支>` 列出未合併的分支，判斷 PR 狀態
4. 掃描 `docs/specs/` — 列出狀態為「草稿」「已確認」「實作中」的 spec（「已完成」略過），在追蹤表標明各自狀態並比對 FR/AC 完成狀況
5. 掃描 `docs/handoffs/` — 找出近期交接紀錄中的未完成事項（checkbox 未勾選）

## 步驟二：詢問補充

一個問題：
- 「有沒有 git 看不到的進度或阻塞要補充？」

使用者可以直接回答，也可以說「沒有」跳過。

## 步驟三：產出摘要

1. 以 `date +%F` 取得當天日期（不要憑記憶填寫）
2. 確認 `docs/daily-sync/` 目錄存在，不存在則建立
3. 將掃描結果整理為以下格式
4. 寫入 `docs/daily-sync/YYYY-MM-DD.md`
5. 呈現摘要內容，請使用者確認
6. 使用者確認後，結束

## 產出格式

```markdown
# 每日進度摘要：{YYYY-MM-DD}

## 各成員進度

### {Author A}
- {commit 摘要}
- 分支狀態：`{branch}` — {進行中/已送 PR/已合併}

### {Author B}
- {commit 摘要}
- 分支狀態：`{branch}` — {狀態}

## Spec 追蹤

| Spec | 狀態 | 已完成 FR | 未完成 FR |
|------|------|----------|----------|
| {spec 名稱} | {狀態} | {編號} | {編號} |

## 未完成交接事項

- {從 handoff 紀錄中抓出的待辦}

## 阻塞與風險

- {手動補充或自動偵測的阻塞}

## 待合併 PR

- `{branch}` — {待 review/review 中/已 approve}
```

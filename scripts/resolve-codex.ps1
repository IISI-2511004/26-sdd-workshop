# 解析出「可以真正執行 shell 命令」的 codex.exe 路徑
#
# 用法：
#   $codex = ./scripts/resolve-codex.ps1        # 回傳路徑字串
#   & $codex exec -s read-only "..."            # 用它執行外審
#   ./scripts/resolve-codex.ps1 -Verify         # 額外實跑一次驗證 shell 真的能用
#
# 【為什麼需要這支腳本 —— 2026-07-27 外審輪 2 的實際踩雷】
#
# 本機有**兩份互不相干的 Codex 安裝**：
#
#   A. %LOCALAPPDATA%\Programs\OpenAI\Codex\bin\codex.exe   ← 在 PATH 上
#      獨立 CLI 安裝。**完全沒有帶 codex-windows-sandbox-setup.exe。**
#
#   B. %LOCALAPPDATA%\OpenAI\Codex\bin\<hash>\codex.exe     ← 不在 PATH 上
#      desktop app 的執行期。與 sandbox helper 同層。
#
# 直接打 `codex` 會拿到 A。A 在需要 sandbox 時會以裸檔名 spawn helper，
# 而 helper 所在目錄不在 PATH，於是回 `program not found`——
# 表面症狀是「所有 shell 命令都無法啟動」，很容易被誤判為「Codex 裝壞了」或
# 「引擎不能執行程式」。實際上只是**呼叫到沒有 helper 的那一份**。
#
# 那次誤判的代價：異家外審整輪只能靠靜態閱讀，白花 146,455 tokens，
# 並在文件裡留下「引擎無法執行程式」這個錯誤結論（後已更正）。
#
# 為什麼不直接把 helper 目錄加進 PATH：<hash> 目錄會隨 desktop app 更新變動
# （本機目前已累積 4 個），硬寫或加進 PATH 都會在下次更新後失效。
# 因此改為**執行期解析**：找出所有「與 helper 同層」的 codex.exe，取最新的一份。

param(
    [switch]$Verify
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$HelperName = 'codex-windows-sandbox-setup.exe'
$SearchRoots = @(
    (Join-Path $env:LOCALAPPDATA 'OpenAI\Codex\bin'),
    (Join-Path $env:LOCALAPPDATA 'Programs\OpenAI\Codex\bin')
)

# 找出所有「同一層同時有 codex.exe 與 helper」的候選，依 helper 的時間新到舊排序
$candidates = foreach ($root in $SearchRoots) {
    if (-not (Test-Path $root)) { continue }
    Get-ChildItem $root -Recurse -Filter 'codex.exe' -ErrorAction SilentlyContinue | ForEach-Object {
        $helper = Join-Path $_.DirectoryName $HelperName
        if (Test-Path $helper) {
            [pscustomobject]@{
                Codex      = $_.FullName
                Helper     = $helper
                HelperTime = (Get-Item $helper).LastWriteTime
            }
        }
    }
}
$candidates = @($candidates | Sort-Object HelperTime -Descending)

if ($candidates.Count -eq 0) {
    Write-Error @"
找不到任何與 sandbox helper 同層的 codex.exe。

已搜尋：
$($SearchRoots -join "`n")

這代表 Codex 的 sandbox 元件確實不存在（而非只是路徑解析問題）。
在此狀態下 `codex exec -s read-only` 無法執行任何 shell 命令——
若仍要進行外審，必須改以「把原始碼連同 prompt 一起送入」的方式，
並在 07a 的執行方式欄明確記載此限制，不可寫成「引擎不能執行程式」。
"@
}

$chosen = $candidates[0]

if ($Verify) {
    Write-Host "候選（依 helper 時間新到舊）："
    $candidates | ForEach-Object {
        $mark = if ($_.Codex -eq $chosen.Codex) { '→' } else { ' ' }
        "  $mark $($_.Codex.Replace($env:LOCALAPPDATA,'%LOCALAPPDATA%'))  helper=$($_.HelperTime.ToString('yyyy-MM-dd'))"
    }
    Write-Host "`n版本：$(& $chosen.Codex --version 2>&1)"

    # 真正跑一次 read-only 的 shell 命令——這是唯一能證明 helper 可用的方法
    Write-Host "`n驗證 shell 是否真的可用（-s read-only 下執行一個命令）..."
    $probe = & $chosen.Codex exec -s read-only --skip-git-repo-check `
        '執行一個列出當前目錄的命令，只回覆「OK」兩個字。若命令無法執行，回覆錯誤訊息原文。' 2>&1 | Out-String

    if ($probe -match 'program not found|sandbox-setup|Rejected') {
        Write-Error "驗證失敗：shell 命令仍無法執行。輸出片段：`n$($probe.Trim())"
    }
    Write-Host "驗證通過：sandbox helper 可用，shell 命令可執行。"
}

# 只輸出路徑，方便 $codex = ./scripts/resolve-codex.ps1 這樣接
$chosen.Codex

#Requires -Version 7.0
<#
.SYNOPSIS
  spec 檔 [FR-xx] 契約驗證（docs/00-dev-workflow.md §6.1「產物對應契約」）。
.DESCRIPTION
  驗證規則（對 docs/specs/*.md 與 docs/02-sa-spec.md 等 spec 檔）：
    R1 每條 AC 清單項的標題須含 [FR-xx] 標記（允許 [FR-03, FR-05]、[FR-?]、[NFR-xx]）。
    R2 標記引用的 FR/NFR 編號必須在檔內有定義（存在「FR-xx：」形式的定義行）。
       僅當檔內宣告了 FR（/NFR）定義清單時才檢查——8 區段 UC 導向 spec（如 02-sa-spec）
       的 FR 編號只存在於標記本身、作為分組鍵，屬總綱 §6.1 允許格式，不強制定義行。
    R3 「**狀態**：」欄若存在，值必須是：草稿｜已確認｜實作中｜已完成。
    R4 spec 至少要有一條 AC 清單項。
  用法：validate-spec.ps1 -Path <spec.md> [<spec2.md> ...]
  PASS 回 exit 0；FAIL 回 exit 1 並逐行輸出 FAIL: <檔案>: <原因>。
  本腳本同時被 check-stage-gate（階段 2 硬擋）與 .claude/hooks/validate-spec.sh
  （Claude Code PostToolUse 即時回饋）呼叫——驗證邏輯只在此與 validate-spec.sh 各一份，
  兩實作必須同步修改。
#>
param(
  [Parameter(Mandatory = $true)]
  [string[]]$Path
)

$ErrorActionPreference = 'Stop'
$failures = @()

# AC 清單項：- [ ] AC-01 ...／- [x] **AC-01 ...**／* AC-01 ...
$acLineRe = '^\s*[-*]\s*(\[[ xX]\]\s*)?(\*\*)?AC-\d+'
# 合法標記：[FR-01]、[FR-03, FR-05]、[FR-?]、[NFR-01]，允許頓號分隔
$markerRe = '\[(FR-(\d+|\?)|NFR-\d+)(\s*[,、]\s*(FR-(\d+|\?)|NFR-\d+))*\]'

foreach ($file in $Path) {
  if (-not (Test-Path $file)) {
    $failures += "${file}: 檔案不存在"
    continue
  }
  $lines = Get-Content $file
  $text = ($lines -join "`n")
  $acCount = 0
  # R2 條件：檔內是否宣告 FR／NFR 定義清單（UC 導向 spec 可無 FR 定義行）
  $hasFrDefs = $text -match '(^|[^0-9A-Za-z])FR-\d+[：:]'
  $hasNfrDefs = $text -match 'NFR-\d+[：:]'

  foreach ($line in $lines) {
    # R3：狀態欄合法值
    if ($line -match '\*\*狀態\*\*\s*[：:]\s*(.+)$') {
      $status = $Matches[1].Trim()
      if ($status -notmatch '^(草稿|已確認|實作中|已完成)$') {
        $failures += "${file}: 狀態欄非法值「$status」（允許：草稿｜已確認｜實作中｜已完成）"
      }
      continue
    }

    if ($line -notmatch $acLineRe) { continue }
    $acCount++
    $acId = ([regex]::Match($line, 'AC-\d+')).Value

    # R1：AC 標題須含 [FR-xx] 標記
    $markerMatch = [regex]::Match($line, $markerRe)
    if (-not $markerMatch.Success) {
      $failures += "${file}: $acId 缺 [FR-xx] 標記（供 FR→AC 映射；無對應請標 [FR-?]）"
      continue
    }

    # R2：引用的 FR/NFR 必須在檔內有定義（FR-xx：）——僅於定義清單存在時檢查
    foreach ($ref in [regex]::Matches($markerMatch.Value, '(FR|NFR)-\d+')) {
      $id = $ref.Value
      if ($id.StartsWith('NFR')) { if (-not $hasNfrDefs) { continue } }
      elseif (-not $hasFrDefs) { continue }
      if ($text -notmatch "(^|[^0-9A-Za-z])$id[：:]") {
        $failures += "${file}: $acId 引用不存在的 $id（檔內找不到「$id：」定義）"
      }
    }
  }

  # R4：至少一條 AC
  if ($acCount -eq 0) {
    $failures += "${file}: 找不到任何 AC 清單項（依 [FR-xx] 契約，spec 須含 AC 清單）"
  }
}

if ($failures.Count -gt 0) {
  $failures | ForEach-Object { Write-Host "FAIL: $_" }
  exit 1
}
Write-Host "PASS: [FR-xx] 契約檢查通過（$($Path.Count) 檔）"
exit 0

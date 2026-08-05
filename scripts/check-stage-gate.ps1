#Requires -Version 7.0
<#
.SYNOPSIS
  六階段工作流 v1.5 交棒硬擋檢查（docs/00-dev-workflow.md §1「階段 tag 與 commit 規則」、§6.5）。
.DESCRIPTION
  驗證：git repo 存在、本階段 tag 已建立；
  本階段 tag 須為 HEAD 祖先（v1.4 分支合流）；
  階段 2 另驗 02-sa-spec 存在且通過 validate-spec 的 [FR-xx] 契約檢查（v1.5.1）；
  階段 5 另驗 05-impl-log 任務對照表 commit 欄非空；
  階段 6 另驗外審複審檔（07a 含 Critical/Important 時，07c 必須存在）。
  階段 6 另驗 07a 審查引擎聲明與同源降級標示；
  多輪外審時逐份比對 07a ↔ 07c 的後綴配對，且已閉環的異家外審可免除同源降級標示。
  PASS 回 exit 0；FAIL 回 exit 1 並逐行輸出 FAIL: <原因>。
#>
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('1', '2', '3', '3.5', '4', '5', '6')]
  [string]$Stage,

  [string]$RepoRoot = (Get-Location).Path
)

$ErrorActionPreference = 'Stop'
$failures = @()

# --- 檢查 1：git repository 必須存在（流程前置條件） ---
git -C $RepoRoot rev-parse --git-dir 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "FAIL: '$RepoRoot' 不是 git repository（版控前置條件，階段 1 不得開始）"
  exit 1
}

# --- 檢查 2：本階段 tag ---
$tagMap = @{
  '1' = 'stage-1'; '2' = 'stage-2'; '3' = 'stage-3'
  '3.5' = 'stage-3.5-red'; '4' = 'stage-4'
  '5' = 'stage-5'; '6' = 'stage-6-go'
}
$expectedTag = $tagMap[$Stage]
$tagFound = git -C $RepoRoot tag -l $expectedTag
if (-not $tagFound) {
  $failures += "缺 tag：$expectedTag（交付物完成後須 commit + tag，見 00-dev-workflow §1）"
}
else {
  # v1.4：階段 tag 必須為目前 HEAD 的祖先（分支須先合回主線再打 tag）
  git -C $RepoRoot merge-base --is-ancestor $expectedTag HEAD 2>$null
  if ($LASTEXITCODE -ne 0) {
    $failures += "tag $expectedTag 不在目前 HEAD 歷史中（分支未合流？請先合回主線再打 tag，見 AGENTS.md 交棒條件第 0 條）"
  }
}

# --- 檢查 2b（階段 2）：02-sa-spec 的 [FR-xx] 契約（v1.5.1，委派 validate-spec） ---
if ($Stage -eq '2') {
  $saSpec = Join-Path $RepoRoot 'docs/02-sa-spec.md'
  $validator = Join-Path $PSScriptRoot 'validate-spec.ps1'
  if (-not (Test-Path $saSpec)) {
    $failures += "缺 docs/02-sa-spec.md（階段 2 交付物）"
  }
  elseif (-not (Test-Path $validator)) {
    # 靜默跳過＝宣稱的保護不存在（F1 的原始教訓），故大聲失敗
    $failures += "缺 scripts/validate-spec.ps1（v1.5.1 起與 gate 腳本一起佈署，升級時兩檔須一起更新）"
  }
  else {
    # *>&1：validator 以 Write-Host 輸出（information stream），2>&1 捕捉不到
    $validatorOutput = & $validator -Path $saSpec *>&1
    if ($LASTEXITCODE -ne 0) {
      $validatorOutput | Where-Object { "$_" -match '^FAIL:' } | ForEach-Object {
        $failures += ("$_" -replace '^FAIL:\s*', '')
      }
    }
  }
}

# --- 檢查 3（階段 5）：impl-log 任務對照表 commit 欄非空 ---
if ($Stage -eq '5') {
  $implLog = Join-Path $RepoRoot 'docs/05-impl-log.md'
  if (-not (Test-Path $implLog)) {
    $failures += "缺 docs/05-impl-log.md"
  }
  else {
    $lines = Get-Content $implLog
    $headerIndex = -1
    $commitCol = -1
    for ($i = 0; $i -lt $lines.Count; $i++) {
      if ($lines[$i] -match '^\|' -and $lines[$i] -match 'commit') {
        $cells = ($lines[$i].Trim('|') -split '\|') | ForEach-Object { $_.Trim() }
        $candidateCol = -1
        for ($c = 0; $c -lt $cells.Count; $c++) {
          if ($cells[$c] -match 'commit') { $candidateCol = $c; break }
        }
        # 候選表頭必須接分隔列（|---|）才承認為合法表頭，否則繼續往下找
        if ($candidateCol -ge 0 -and $i + 1 -lt $lines.Count -and $lines[$i + 1] -match '^\|[\s:-]+\|') {
          $headerIndex = $i; $commitCol = $candidateCol; break
        }
      }
    }
    if ($headerIndex -lt 0) {
      $failures += "05-impl-log.md 找不到含 commit 欄的任務對照表（v1.2 要求必填）"
    }
    else {
      # 跳過分隔列（|---|），逐資料列檢查 commit 欄
      for ($i = $headerIndex + 1; $i -lt $lines.Count; $i++) {
        $line = $lines[$i]
        if ($line -notmatch '^\|') { break }          # 表格結束
        if ($line -match '^\|[\s:-]+\|') { continue } # 分隔列
        $cells = ($line.Trim('|') -split '\|') | ForEach-Object { $_.Trim() }
        # 未填判定：空白、半形連字號、全形－（U+FF0D）、em dash（—）之任意組合，含空字串
        if ($cells.Count -le $commitCol -or $cells[$commitCol] -match '^[\s\-－—]*$') {
          $failures += "05-impl-log.md 任務對照表有 commit 欄空白列：$line"
        }
      }
    }
  }
}

# 從 07a／07c 的檔名取出引擎後綴（多引擎並行時用於配對）。
# 07a-review-raw.md → ''（無後綴）；07a-review-raw-codex.md → 'codex'
# 檔名未採標準 stem 時，退回「07a- 之後的全部內容」作為後綴，使非標準命名仍會被配對檢查。
function Get-ReviewSuffix {
  param([string]$BaseName, [string]$Stem)

  if ($BaseName -eq $Stem) { return '' }
  if ($BaseName.StartsWith("$Stem-")) { return $BaseName.Substring($Stem.Length + 1) }

  $prefix = $Stem.Substring(0, 4)   # '07a-' 或 '07c-'
  if ($BaseName.StartsWith($prefix)) { return $BaseName.Substring($prefix.Length) }
  return $BaseName
}

# --- 檢查 4（階段 6）：外審複審檔（§6.5 複審閉環） ---
if ($Stage -eq '6') {
  $docsDir = Join-Path $RepoRoot 'docs'
  $rawFiles = @(Get-ChildItem $docsDir -Filter '07a-*.md' -ErrorAction SilentlyContinue)
  if ($rawFiles.Count -gt 0) {
    # v1.4：07a 必含「審查引擎聲明」且同源欄有明確值；同源＋GO 須帶降級標示
    $sameSource = $false
    $crossSourceClosed = $false

    foreach ($f in $rawFiles) {
      $content = Get-Content $f.FullName -Raw
      if ($content -notmatch '審查引擎聲明' -or $content -notmatch '與實作 agent 同源\s*\|\s*(是|否)\s*\|') {
        $failures += "$($f.Name) 缺「審查引擎聲明」區塊或「與實作 agent 同源：是/否」明確值（v1.4：外審前須向使用者確認執行單位）"
      }
      elseif ($content -match '與實作 agent 同源\s*\|\s*是\s*\|') {
        $sameSource = $true
      }
      elseif ($content -match '與實作 agent 同源\s*\|\s*否\s*\|') {
        # 異家外審。是否「已閉環」取決於它的阻斷級 findings 有沒有對應的 07c
        $sfx = Get-ReviewSuffix -BaseName $f.BaseName -Stem '07a-review-raw'
        $expected = if ($sfx) { "07c-reverify-$sfx.md" } else { '07c-reverify.md' }
        $hasBlockerHere = Select-String -Path $f.FullName -Pattern 'Critical|Important' -Quiet
        if (-not $hasBlockerHere -or (Test-Path (Join-Path $docsDir $expected))) {
          $crossSourceClosed = $true
        }
      }
    }
    # v1.4 原規則：任一 07a 聲明同源 → GO 必須帶降級標示。
    # 該規則假設「只有一輪外審」。多輪時（例如輪 1 同源、輪 2 異家）降級標示的實質含義
    # 「此簽核未經不同源引擎驗證」已不成立，強制要求反而使報告必須寫下不符事實的結論。
    #
    # 修正後的判定：只有在「沒有任何已閉環的異家外審」時才要求降級標示。
    # 「已閉環」＝該異家 07a 沒有阻斷級 findings，或有對應後綴的 07c 複審檔——
    # 否則只要放一份異家 07a 就能免掉降級標示，等於開後門。
    if ($sameSource -and -not $crossSourceClosed) {
      $report = Join-Path $docsDir '06-test-report.md'
      if ((Test-Path $report)) {
        $reportContent = Get-Content $report -Raw
        $isNakedGo = $reportContent -cmatch '(結論|Gate 結果)[：\s\|\*]*GO(?!（同源外審）)'
        if ($isNakedGo) {
          $failures += "外審僅有同源（無已閉環的異家外審）時，GO 須帶降級標示「GO（同源外審）」"
        }
      }
    }

    # 逐份比對 07a ↔ 07c 的配對。
    # 原規則只檢查「docs/ 下有沒有任何 07c」——多引擎時輪 1 的 07c 會讓輪 2 的
    # findings 免於複審而仍然 PASS。改為每一份含阻斷級 findings 的 07a
    # 都必須有相同後綴的 07c。
    foreach ($f in $rawFiles) {
      if (-not (Select-String -Path $f.FullName -Pattern 'Critical|Important' -Quiet)) { continue }

      $suffix = Get-ReviewSuffix -BaseName $f.BaseName -Stem '07a-review-raw'
      $expectedReverify = if ($suffix) { "07c-reverify-$suffix.md" } else { '07c-reverify.md' }

      if (-not (Test-Path (Join-Path $docsDir $expectedReverify))) {
        $label = if ($suffix) { "後綴 -$suffix" } else { '無後綴' }
        $failures += "$($f.Name) 含 Critical/Important findings，但缺對應的複審檔 $expectedReverify（$label）（§6.5：禁止 GO）"
      }
    }
  }
}

# --- 結果 ---
if ($failures.Count -gt 0) {
  $failures | ForEach-Object { Write-Host "FAIL: $_" }
  exit 1
}
Write-Host "PASS: stage $Stage gate 檢查通過（tag=$expectedTag）"
exit 0

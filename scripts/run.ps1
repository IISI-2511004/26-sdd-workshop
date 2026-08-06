#Requires -Version 7.0
<#
.SYNOPSIS
  啟動：以 vite preview 服務 dist/ 出貨產物（非 dev server）。
.DESCRIPTION
  對應 AGENTS.md 之 run。刻意服務 dist/ 而非跑 dev server，
  以消除 docs/03-sd-design.md §7.1 落差 G1（dev server ≠ 出貨產物）。
  背景啟動後將 PID 與行程識別資訊寫入 .run/preview.json，供 stop.ps1 比對身分後才終止。
.PARAMETER Port
  服務埠號，預設 4173（與 playwright.config.ts 之 baseURL 一致）。
#>
param([int]$Port = 4173)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  if (-not (Test-Path 'dist')) {
    Write-Host '[run] dist/ 不存在，先執行 package'
    & "$PSScriptRoot/package.ps1"
    if ($LASTEXITCODE -ne 0) { throw "package 失敗（exit $LASTEXITCODE）" }
  }

  $runDir = Join-Path $root '.run'
  New-Item -ItemType Directory -Force -Path $runDir | Out-Null
  $stateFile = Join-Path $runDir 'preview.json'

  if (Test-Path $stateFile) {
    $prev = Get-Content $stateFile -Raw | ConvertFrom-Json
    $alive = Get-Process -Id $prev.pid -ErrorAction SilentlyContinue
    if ($alive) { throw "已有 preview 行程在執行中（PID $($prev.pid)），請先執行 stop.ps1" }
    Remove-Item $stateFile -Force
  }

  # 直接以 node 啟動 vite，不經 npm。原因：Windows 上 Start-Process 'npm' 會解析到
  # 無副檔名的 npm shell script 並交由關聯程式（記事本）開啟，根本不會啟動服務；
  # 走 npm.cmd 則多一層 cmd wrapper，終止 wrapper 會留下孤兒 node 行程。
  $viteBin = Join-Path $root 'node_modules/vite/bin/vite.js'
  if (-not (Test-Path $viteBin)) { throw "找不到 $viteBin，請先執行 npm install" }

  Write-Host "[run] 背景啟動 vite preview（port $Port）"
  $proc = Start-Process -FilePath 'node' `
    -ArgumentList @($viteBin, 'preview', '--port', "$Port", '--strictPort') `
    -WorkingDirectory $root -PassThru -WindowStyle Hidden

  # 身分指紋：stop 時須逐項比對，避免 PID 重用導致誤殺其他行程（AGENTS.md v1.5）。
  # 啟動時間存 ticks（int64）而非格式化字串——JSON 來回轉換會把 ISO 字串還原成
  # DateTime 物件，再比對字串必然不符，導致 stop 永遠拒絕終止。
  @{
    pid            = $proc.Id
    name           = $proc.ProcessName
    startTimeTicks = $proc.StartTime.Ticks
    port           = $Port
    root           = $root
  } | ConvertTo-Json | Set-Content -Path $stateFile -Encoding utf8

  Write-Host "PASS: run 已啟動（PID $($proc.Id)，http://localhost:$Port）"
  Write-Host "      停止請執行 scripts/stop.ps1"
  exit 0
}
catch {
  Write-Host "FAIL: run — $_"
  exit 1
}
finally { Pop-Location }

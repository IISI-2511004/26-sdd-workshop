#Requires -Version 7.0
<#
.SYNOPSIS
  打包：產生 dist/ 出貨產物。
.DESCRIPTION
  對應 AGENTS.md 之 package。E2E 驗收與效能量測一律針對本步驟產出的 dist/ 執行
  （docs/03-sd-design.md §7.4「對出貨產物驗收」，落差 G1）。
  完成後輸出 dist/ 內容清單，供階段 6 報告記錄「所測產物」。
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  if (-not (Test-Path 'node_modules')) {
    Write-Host '[package] node_modules 不存在，先執行 npm install'
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install 失敗（exit $LASTEXITCODE）" }
  }

  if (Test-Path 'dist') {
    Write-Host '[package] 清除既有 dist/'
    Remove-Item -Recurse -Force 'dist'
  }

  Write-Host '[package] vite build'
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "build 失敗（exit $LASTEXITCODE）" }

  Write-Host '[package] dist/ 內容：'
  Get-ChildItem -Recurse -File 'dist' | ForEach-Object {
    '  {0}  ({1} bytes)' -f $_.FullName.Substring($root.Length + 1), $_.Length
  }

  Write-Host 'PASS: package 完成（產物位於 dist/）'
  exit 0
}
catch {
  Write-Host "FAIL: package — $_"
  exit 1
}
finally { Pop-Location }

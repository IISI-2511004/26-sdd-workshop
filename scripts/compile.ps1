#Requires -Version 7.0
<#
.SYNOPSIS
  編譯檢查：型別檢查（vue-tsc）＋ 靜態規則檢查（ESLint）。
.DESCRIPTION
  對應 AGENTS.md「專案須有可重現的 compile／package／run／stop 腳本」之 compile。
  ESLint 同時把關 NFR-05（禁 v-html）與 NFR-09（禁空 catch），見 docs/03-sd-design.md §9。
  PASS 回 exit 0；任一步失敗即回非 0。
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  if (-not (Test-Path 'node_modules')) {
    Write-Host '[compile] node_modules 不存在，先執行 npm install'
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install 失敗（exit $LASTEXITCODE）" }
  }

  Write-Host '[compile] 型別檢查 vue-tsc --noEmit'
  npm run typecheck
  if ($LASTEXITCODE -ne 0) { throw "型別檢查失敗（exit $LASTEXITCODE）" }

  Write-Host '[compile] 靜態檢查 eslint'
  npm run lint
  if ($LASTEXITCODE -ne 0) { throw "ESLint 失敗（exit $LASTEXITCODE）" }

  Write-Host 'PASS: compile 完成'
  exit 0
}
catch {
  Write-Host "FAIL: compile — $_"
  exit 1
}
finally { Pop-Location }

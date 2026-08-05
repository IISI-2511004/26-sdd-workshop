#Requires -Version 7.0
<#
.SYNOPSIS
  停止：終止由 run.ps1 啟動的 preview 行程。
.DESCRIPTION
  對應 AGENTS.md 之 stop。依 AGENTS.md v1.5 要求，
  「stop 須先比對行程身分再終止，避免誤殺」——本腳本在 Stop-Process 之前，
  逐項比對 .run/preview.json 記錄的 PID、行程名稱與啟動時間；
  任一項不符即拒絕終止（代表該 PID 已被作業系統重用給其他行程）。
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$stateFile = Join-Path $root '.run/preview.json'

try {
  if (-not (Test-Path $stateFile)) {
    Write-Host '[stop] 找不到 .run/preview.json，視為未啟動，無須停止'
    exit 0
  }

  $state = Get-Content $stateFile -Raw | ConvertFrom-Json
  $proc = Get-Process -Id $state.pid -ErrorAction SilentlyContinue

  if (-not $proc) {
    Write-Host "[stop] PID $($state.pid) 已不存在，清除狀態檔"
    Remove-Item $stateFile -Force
    exit 0
  }

  # 身分比對：名稱與啟動時間皆須相符，才確認是我們啟動的那個行程。
  # 啟動時間比對 ticks（int64）而非格式化字串——JSON 來回轉換會改變字串表示法，
  # 用字串比對會恆為不符，使 stop 永遠拒絕終止。
  $sameName = $proc.ProcessName -eq $state.name
  $sameStart = [int64]$proc.StartTime.Ticks -eq [int64]$state.startTimeTicks
  if (-not ($sameName -and $sameStart)) {
    throw ("PID $($state.pid) 的身分不符（現為 '$($proc.ProcessName)' ticks=$($proc.StartTime.Ticks)，" +
           "記錄為 '$($state.name)' ticks=$($state.startTimeTicks)）；判定為 PID 重用，拒絕終止")
  }

  Write-Host "[stop] 身分比對通過，終止 PID $($state.pid)（$($proc.ProcessName)）"
  Stop-Process -Id $state.pid -Force -Confirm:$false
  Remove-Item $stateFile -Force
  Write-Host 'PASS: stop 完成'
  exit 0
}
catch {
  Write-Host "FAIL: stop — $_"
  exit 1
}

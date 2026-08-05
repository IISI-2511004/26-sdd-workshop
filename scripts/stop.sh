#!/usr/bin/env bash
# 停止：終止由 run.sh 啟動的 preview 行程。
# 依 AGENTS.md v1.5「stop 須先比對行程身分再終止」，在 kill 之前比對記錄的命令列；
# 不符即拒絕終止（代表該 PID 已被作業系統重用給其他行程）。
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
state='.run/preview.json'

if [ ! -f "$state" ]; then
  echo '[stop] 找不到 .run/preview.json，視為未啟動，無須停止'
  exit 0
fi

pid="$(sed -n 's/.*"pid"[[:space:]]*:[[:space:]]*\([0-9]*\).*/\1/p' "$state")"
recorded_cmd="$(sed -n 's/.*"cmd"[[:space:]]*:[[:space:]]*"\(.*\)", "port".*/\1/p' "$state")"

if [ -z "$pid" ] || ! kill -0 "$pid" 2>/dev/null; then
  echo "[stop] PID ${pid:-未知} 已不存在，清除狀態檔"
  rm -f "$state"
  exit 0
fi

current_cmd="$(ps -o args= -p "$pid" 2>/dev/null | tr -d '\n' || echo '')"
if [ "$current_cmd" != "$recorded_cmd" ]; then
  echo "FAIL: PID $pid 的身分不符（現為 '$current_cmd'，記錄為 '$recorded_cmd'）；判定為 PID 重用，拒絕終止" >&2
  exit 1
fi

echo "[stop] 身分比對通過，終止 PID $pid"
kill "$pid"
rm -f "$state"
echo 'PASS: stop 完成'

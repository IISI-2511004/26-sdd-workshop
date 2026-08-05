#!/usr/bin/env bash
# 啟動：以 vite preview 服務 dist/ 出貨產物（非 dev server），消除落差 G1。
# 背景啟動後將 PID 與行程識別資訊寫入 .run/preview.json，供 stop.sh 比對身分後才終止。
# 用法：scripts/run.sh [port]
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
port="${1:-4173}"

if [ ! -d dist ]; then
  echo '[run] dist/ 不存在，先執行 package'
  "$root/scripts/package.sh"
fi

mkdir -p .run
state='.run/preview.json'

if [ -f "$state" ]; then
  prev_pid="$(sed -n 's/.*"pid"[[:space:]]*:[[:space:]]*\([0-9]*\).*/\1/p' "$state")"
  if [ -n "$prev_pid" ] && kill -0 "$prev_pid" 2>/dev/null; then
    echo "FAIL: 已有 preview 行程在執行中（PID $prev_pid），請先執行 stop.sh" >&2
    exit 1
  fi
  rm -f "$state"
fi

# 直接以 node 啟動 vite，不經 npm：npm 會多包一層 wrapper 行程，
# 終止 wrapper 會留下孤兒 node 行程，stop 也就無法真正停掉服務。
vite_bin="node_modules/vite/bin/vite.js"
if [ ! -f "$vite_bin" ]; then
  echo "FAIL: 找不到 $vite_bin，請先執行 npm install" >&2
  exit 1
fi

echo "[run] 背景啟動 vite preview（port $port）"
node "$vite_bin" preview --port "$port" --strictPort >.run/preview.log 2>&1 &
pid=$!

# 身分指紋：stop 時比對，避免 PID 重用導致誤殺（AGENTS.md v1.5）
cmd="$(ps -o args= -p "$pid" 2>/dev/null | tr -d '\n' || echo unknown)"
printf '{"pid": %s, "cmd": "%s", "port": %s, "root": "%s"}\n' \
  "$pid" "$(printf '%s' "$cmd" | sed 's/"/\\"/g')" "$port" "$root" >"$state"

echo "PASS: run 已啟動（PID $pid，http://localhost:$port）"
echo '      停止請執行 scripts/stop.sh'

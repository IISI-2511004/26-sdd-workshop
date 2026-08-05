#!/usr/bin/env bash
# 打包：產生 dist/ 出貨產物。與 package.ps1 等價。
# E2E 驗收與效能量測一律針對本步驟產出的 dist/ 執行（03-sd-design.md §7.4，落差 G1）。
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

if [ ! -d node_modules ]; then
  echo '[package] node_modules 不存在，先執行 npm install'
  npm install
fi

if [ -d dist ]; then
  echo '[package] 清除既有 dist/'
  rm -rf dist
fi

echo '[package] vite build'
npm run build

echo '[package] dist/ 內容：'
find dist -type f -printf '  %p  (%s bytes)\n'

echo 'PASS: package 完成（產物位於 dist/）'

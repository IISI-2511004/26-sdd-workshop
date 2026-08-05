#!/usr/bin/env bash
# 編譯檢查：型別檢查（vue-tsc）＋ 靜態規則檢查（ESLint）。
# 與 compile.ps1 等價；ESLint 同時把關 NFR-05（禁 v-html）與 NFR-09（禁空 catch）。
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

if [ ! -d node_modules ]; then
  echo '[compile] node_modules 不存在，先執行 npm install'
  npm install
fi

echo '[compile] 型別檢查 vue-tsc --noEmit'
npm run typecheck

echo '[compile] 靜態檢查 eslint'
npm run lint

echo 'PASS: compile 完成'

#!/usr/bin/env bash
# Claude Code PostToolUse hook：spec 檔寫入後即時驗證 [FR-xx] 契約。
# 薄包裝——驗證邏輯在 scripts/validate-spec.sh（stage gate 與本 hook 共用同一實作，
# 規則不在此重複；三層架構見 .claude/skills/README.md「[FR-xx] 契約」節）。
# 非 spec 檔、取不到路徑、缺 validator：靜默放行（hook 只加速，硬擋在 gate）。
# 驗證失敗：exit 2，FAIL 明細經 stderr 回饋給 Claude 修正。
set -uo pipefail

input="$(cat)"
# 從 tool_input JSON 取 file_path（不依賴 jq）
file_path="$(printf '%s' "$input" | sed -nE 's/.*"file_path"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/p' | head -n1)"
[[ -z "$file_path" ]] && exit 0

# 只驗 spec 檔（docs/specs/*.md 與 02-sa-spec.md；萬用字元同時容納 / 與 \ 分隔）
case "$file_path" in
  *docs*specs*.md | *02-sa-spec.md) ;;
  *) exit 0 ;;
esac

# JSON 跳脫的反斜線（\\）還原為單一反斜線，Git Bash 可直接開啟 Windows 路徑
file_path="${file_path//\\\\/\\}"
[[ -f "$file_path" ]] || exit 0

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
validator="$root/scripts/validate-spec.sh"
[[ -f "$validator" ]] || exit 0

if ! out="$(bash "$validator" "$file_path" 2>&1)"; then
  {
    echo "spec [FR-xx] 契約驗證未通過："
    printf '%s\n' "$out"
    echo "請修正上述問題後重新寫入（規則見 scripts/validate-spec.sh 檔頭）。"
  } >&2
  exit 2
fi
exit 0

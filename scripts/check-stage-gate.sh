#!/usr/bin/env bash
# 六階段工作流 v1.5 交棒硬擋檢查（bash 版，對應 check-stage-gate.ps1）。
#   驗證：git repo 存在、本階段 tag 已建立；本階段 tag 須為 HEAD 祖先（v1.4 分支合流）；
#   階段 2 另驗 02-sa-spec 存在且通過 validate-spec 的 [FR-xx] 契約檢查（v1.5.1）；
#   階段 5 另驗 05-impl-log 任務對照表 commit 欄非空；
#   階段 6 另驗 07a 審查引擎聲明、同源降級標示與外審複審檔（07c）；
#   多輪外審時逐份比對 07a ↔ 07c 的後綴配對，且已閉環的異家外審可免除同源降級標示（v1.5）。
#   用法：check-stage-gate.sh --stage <1|2|3|3.5|4|5|6> [--repo-root <路徑>]
#   PASS 回 exit 0；FAIL 回 exit 1 並逐行輸出 FAIL: <原因>。
set -euo pipefail

STAGE=""
REPO_ROOT="$(pwd)"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --stage|-s)     STAGE="${2:-}"; shift 2 ;;
    --stage=*)      STAGE="${1#*=}"; shift ;;
    --repo-root|-r) REPO_ROOT="${2:-}"; shift 2 ;;
    --repo-root=*)  REPO_ROOT="${1#*=}"; shift ;;
    -h|--help)
      echo "用法：check-stage-gate.sh --stage <1|2|3|3.5|4|5|6> [--repo-root <路徑>]"
      exit 0 ;;
    *)
      echo "FAIL: 未知參數 '$1'"; exit 1 ;;
  esac
done

case "$STAGE" in
  1|2|3|3.5|4|5|6) ;;
  "") echo "FAIL: 缺 --stage 參數（1|2|3|3.5|4|5|6）"; exit 1 ;;
  *)  echo "FAIL: --stage 值無效 '$STAGE'（允許：1|2|3|3.5|4|5|6）"; exit 1 ;;
esac

failures=()

# --- 檢查 1：git repository 必須存在（流程前置條件） ---
if ! git -C "$REPO_ROOT" rev-parse --git-dir >/dev/null 2>&1; then
  echo "FAIL: '$REPO_ROOT' 不是 git repository（版控前置條件，階段 1 不得開始）"
  exit 1
fi

# --- 檢查 2：本階段 tag ---
case "$STAGE" in
  1)   EXPECTED_TAG="stage-1" ;;
  2)   EXPECTED_TAG="stage-2" ;;
  3)   EXPECTED_TAG="stage-3" ;;
  3.5) EXPECTED_TAG="stage-3.5-red" ;;
  4)   EXPECTED_TAG="stage-4" ;;
  5)   EXPECTED_TAG="stage-5" ;;
  6)   EXPECTED_TAG="stage-6-go" ;;
esac

if [[ -z "$(git -C "$REPO_ROOT" tag -l "${EXPECTED_TAG}")" ]]; then
  failures+=("缺 tag：${EXPECTED_TAG}（交付物完成後須 commit + tag，見 00-dev-workflow §1）")
else
  # v1.4：階段 tag 必須為目前 HEAD 的祖先（分支須先合回主線再打 tag）
  if ! git -C "$REPO_ROOT" merge-base --is-ancestor "${EXPECTED_TAG}" HEAD >/dev/null 2>&1; then
    failures+=("tag ${EXPECTED_TAG} 不在目前 HEAD 歷史中（分支未合流？請先合回主線再打 tag，見 AGENTS.md 交棒條件第 0 條）")
  fi
fi

# --- 檢查 2b（階段 2）：02-sa-spec 的 [FR-xx] 契約（v1.5.1，委派 validate-spec） ---
if [[ "$STAGE" == "2" ]]; then
  SA_SPEC="$REPO_ROOT/docs/02-sa-spec.md"
  GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  VALIDATOR="$GATE_DIR/validate-spec.sh"
  if [[ ! -f "$SA_SPEC" ]]; then
    failures+=("缺 docs/02-sa-spec.md（階段 2 交付物）")
  elif [[ ! -f "$VALIDATOR" ]]; then
    # 靜默跳過＝宣稱的保護不存在（F1 的原始教訓），故大聲失敗
    failures+=("缺 scripts/validate-spec.sh（v1.5.1 起與 gate 腳本一起佈署，升級時兩檔須一起更新）")
  else
    while IFS= read -r line; do
      [[ "$line" == FAIL:* ]] && failures+=("${line#FAIL: }")
    done < <(bash "$VALIDATOR" "$SA_SPEC" 2>&1 || true)
  fi
fi

# --- 檢查 3（階段 5）：impl-log 任務對照表 commit 欄非空 ---
if [[ "$STAGE" == "5" ]]; then
  IMPL_LOG="$REPO_ROOT/docs/05-impl-log.md"
  if [[ ! -f "$IMPL_LOG" ]]; then
    failures+=("缺 docs/05-impl-log.md")
  else
    while IFS= read -r reason; do
      [[ -n "$reason" ]] && failures+=("$reason")
    done < <(perl -Mutf8 -CSD -e '
      my $f = shift;
      open(my $fh, "<:encoding(UTF-8)", $f) or exit 0;
      my @lines = <$fh>; chomp @lines;
      my ($hdr, $col) = (-1, -1);
      for my $i (0 .. $#lines) {
        my $l = $lines[$i];
        next unless $l =~ /^\|/ && $l =~ /commit/i;
        (my $inner = $l) =~ s/^\|//; $inner =~ s/\|$//;
        my @cells = split /\|/, $inner, -1;
        my $cand = -1;
        for my $c (0 .. $#cells) { my $t = $cells[$c]; $t =~ s/^\s+//; $t =~ s/\s+$//; if ($t =~ /commit/i) { $cand = $c; last } }
        if ($cand >= 0 && $i + 1 <= $#lines && $lines[$i+1] =~ /^\|[\s:-]+\|/) { $hdr = $i; $col = $cand; last }
      }
      if ($hdr < 0) { print "05-impl-log.md 找不到含 commit 欄的任務對照表（v1.2 要求必填）\n"; exit 0 }
      for my $i ($hdr + 1 .. $#lines) {
        my $l = $lines[$i];
        last unless $l =~ /^\|/;
        next if $l =~ /^\|[\s:-]+\|/;
        (my $inner = $l) =~ s/^\|//; $inner =~ s/\|$//;
        my @cells = split /\|/, $inner, -1;
        my $v = ($col <= $#cells) ? $cells[$col] : "";
        $v =~ s/^\s+//; $v =~ s/\s+$//;
        if ($col > $#cells || $v =~ /^[\s\x{2014}\x{FF0D}-]*$/) { print "05-impl-log.md 任務對照表有 commit 欄空白列：$l\n" }
      }
    ' "$IMPL_LOG")
  fi
fi

# --- 檢查 4（階段 6）：外審複審檔（§6.5 複審閉環） ---
if [[ "$STAGE" == "6" ]]; then
  DOCS_DIR="$REPO_ROOT/docs"
  raw_files=()
  while IFS= read -r f; do raw_files+=("$f"); done < <(find "$DOCS_DIR" -maxdepth 1 -name '07a-*.md' 2>/dev/null | sort)
  # 從 07a／07c 檔名取出引擎後綴（多引擎並行時用於配對）
  # 07a-review-raw.md → 空；07a-review-raw-codex.md → codex
  # 非標準命名時退回「07a- 之後的全部內容」，使其仍會被配對檢查
  review_suffix() {
    local base="$1" stem="$2"
    if [[ "$base" == "$stem" ]]; then echo ''; return; fi
    if [[ "$base" == "$stem-"* ]]; then echo "${base#"$stem"-}"; return; fi
    local prefix="${stem:0:4}"   # '07a-' 或 '07c-'
    if [[ "$base" == "$prefix"* ]]; then echo "${base#"$prefix"}"; return; fi
    echo "$base"
  }

  if [[ ${#raw_files[@]} -gt 0 ]]; then
    # v1.5：07a 必含「審查引擎聲明」且同源欄有明確值。
    #
    # 同源降級標示的判定（v1.4 原規則假設「只有一輪外審」）：
    # 只有在「沒有任何已閉環的異家外審」時才要求降級標示。多輪時（例如輪 1 同源、
    # 輪 2 異家）該標示的實質含義「此簽核未經不同源引擎驗證」已不成立。
    # 「已閉環」＝該異家 07a 無阻斷級 findings，或有對應後綴的 07c——
    # 否則只要放一份異家 07a 就能免掉降級標示，等於開後門。
    same_source=false
    cross_source_closed=false
    for f in "${raw_files[@]}"; do
      base="$(basename "$f" .md)"
      if ! grep -q '審查引擎聲明' "$f" || ! grep -qE '與實作 agent 同源[[:space:]]*\|[[:space:]]*(是|否)[[:space:]]*\|' "$f"; then
        failures+=("$(basename "$f") 缺「審查引擎聲明」區塊或「與實作 agent 同源：是/否」明確值（外審前須向使用者確認執行單位）")
      elif grep -qE '與實作 agent 同源[[:space:]]*\|[[:space:]]*是[[:space:]]*\|' "$f"; then
        same_source=true
      elif grep -qE '與實作 agent 同源[[:space:]]*\|[[:space:]]*否[[:space:]]*\|' "$f"; then
        sfx="$(review_suffix "$base" '07a-review-raw')"
        if [[ -n "$sfx" ]]; then expected="07c-reverify-$sfx.md"; else expected='07c-reverify.md'; fi
        if ! grep -qiE 'Critical|Important' "$f" || [[ -f "$DOCS_DIR/$expected" ]]; then
          cross_source_closed=true
        fi
      fi
    done

    if [[ "$same_source" == true && "$cross_source_closed" == false ]]; then
      REPORT="$DOCS_DIR/06-test-report.md"
      if [[ -f "$REPORT" ]]; then
        # 裸 GO（未帶「（同源外審）」降級標示）→ FAIL；用 perl 處理負向前瞻
        naked_rc=0
        perl -0777 -Mutf8 -CSD -ne 'exit(/(結論|Gate 結果)[：\s\|\*]*GO(?!（同源外審）)/ ? 10 : 0)' "$REPORT" || naked_rc=$?
        if [[ "$naked_rc" -eq 10 ]]; then
          failures+=("外審僅有同源（無已閉環的異家外審）時，GO 須帶降級標示「GO（同源外審）」")
        fi
      fi
    fi

    # 逐份比對 07a ↔ 07c 的後綴配對。
    # v1.4 原規則只檢查「docs/ 下有沒有任何 07c」——多引擎時輪 1 的 07c 會讓
    # 輪 2 的 findings 免於複審而仍然 PASS。
    for f in "${raw_files[@]}"; do
      grep -qiE 'Critical|Important' "$f" || continue
      base="$(basename "$f" .md)"
      sfx="$(review_suffix "$base" '07a-review-raw')"
      if [[ -n "$sfx" ]]; then expected="07c-reverify-$sfx.md"; label="後綴 -$sfx"; else expected='07c-reverify.md'; label='無後綴'; fi
      if [[ ! -f "$DOCS_DIR/$expected" ]]; then
        failures+=("$(basename "$f") 含 Critical/Important findings，但缺對應的複審檔 $expected（$label）（§6.5：禁止 GO）")
      fi
    done
  fi
fi

# --- 結果 ---
if [[ ${#failures[@]} -gt 0 ]]; then
  for r in "${failures[@]}"; do echo "FAIL: $r"; done
  exit 1
fi
echo "PASS: stage $STAGE gate 檢查通過（tag=${EXPECTED_TAG}）"
exit 0

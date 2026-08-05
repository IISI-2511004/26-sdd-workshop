#!/usr/bin/env bash
# spec 檔 [FR-xx] 契約驗證（bash 版，對應 validate-spec.ps1；規則見該檔檔頭）。
#   R1 每條 AC 清單項的標題須含 [FR-xx] 標記（允許 [FR-03, FR-05]、[FR-?]、[NFR-xx]）
#   R2 標記引用的 FR/NFR 編號必須在檔內有定義（FR-xx：）——僅當檔內宣告了 FR（/NFR）
#      定義清單時才檢查；8 區段 UC 導向 spec 的 FR 編號只存在於標記本身（§6.1 允許）
#   R3 「**狀態**：」欄若存在，值必須是：草稿｜已確認｜實作中｜已完成
#   R4 spec 至少要有一條 AC 清單項
#   用法：validate-spec.sh <spec.md> [<spec2.md> ...]
#   PASS 回 exit 0；FAIL 回 exit 1 並逐行輸出 FAIL: <檔案>: <原因>。
#   驗證邏輯只在本檔與 validate-spec.ps1 各一份，兩實作必須同步修改。
#   掃描核心用單一 perl pass（比逐行 spawn grep 快數十倍，Git Bash 上尤其明顯）。
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "FAIL: 缺參數——用法：validate-spec.sh <spec.md> [<spec2.md> ...]"
  exit 1
fi

failures=()

for file in "$@"; do
  if [[ ! -f "$file" ]]; then
    failures+=("$file: 檔案不存在")
    continue
  fi
  while IFS= read -r reason; do
    [[ -n "$reason" ]] && failures+=("$file: $reason")
  done < <(perl -CSD -Mutf8 -e '
    my $f = shift;
    open(my $fh, "<:encoding(UTF-8)", $f) or exit 0;
    my @lines = <$fh>; chomp @lines;
    my $text = join("\n", @lines);

    # R2 條件：檔內是否宣告 FR／NFR 定義清單（UC 導向 spec 可無 FR 定義行）
    my $has_fr_defs  = ($text =~ /(^|[^0-9A-Za-z])FR-\d+[：:]/) ? 1 : 0;
    my $has_nfr_defs = ($text =~ /NFR-\d+[：:]/) ? 1 : 0;

    my $marker_re = qr/\[(?:FR-(?:\d+|\?)|NFR-\d+)(?:\s*[,、]\s*(?:FR-(?:\d+|\?)|NFR-\d+))*\]/;
    my $ac_count = 0;

    for my $line (@lines) {
      # R3：狀態欄合法值
      if ($line =~ /\*\*狀態\*\*\s*[：:]\s*(.+)$/) {
        my $status = $1; $status =~ s/^\s+//; $status =~ s/\s+$//;
        unless ($status =~ /^(草稿|已確認|實作中|已完成)$/) {
          print "狀態欄非法值「$status」（允許：草稿｜已確認｜實作中｜已完成）\n";
        }
        next;
      }

      next unless $line =~ /^\s*[-*]\s*(?:\[[ xX]\]\s*)?(?:\*\*)?AC-\d+/;
      $ac_count++;
      my ($ac_id) = $line =~ /(AC-\d+)/;

      # R1：AC 標題須含 [FR-xx] 標記
      my ($marker) = $line =~ /($marker_re)/;
      unless (defined $marker) {
        print "$ac_id 缺 [FR-xx] 標記（供 FR→AC 映射；無對應請標 [FR-?]）\n";
        next;
      }

      # R2：引用的 FR/NFR 必須在檔內有定義（FR-xx：）——僅於定義清單存在時檢查
      for my $ref ($marker =~ /((?:N)?FR-\d+)/g) {
        if ($ref =~ /^NFR/) { next unless $has_nfr_defs; }
        else                { next unless $has_fr_defs; }
        unless ($text =~ /(^|[^0-9A-Za-z])\Q$ref\E[：:]/) {
          print "$ac_id 引用不存在的 $ref（檔內找不到「$ref：」定義）\n";
        }
      }
    }

    # R4：至少一條 AC
    if ($ac_count == 0) {
      print "找不到任何 AC 清單項（依 [FR-xx] 契約，spec 須含 AC 清單）\n";
    }
  ' "$file")
done

if [[ ${#failures[@]} -gt 0 ]]; then
  for r in "${failures[@]}"; do echo "FAIL: $r"; done
  exit 1
fi
echo "PASS: [FR-xx] 契約檢查通過（$# 檔）"
exit 0

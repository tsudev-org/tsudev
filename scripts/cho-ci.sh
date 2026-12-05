#!/usr/bin/env bash
#
# cho-ci.sh - chờ CI của một commit tới khi XONG, rồi in kết luận + test hỏng. Chạy MỘT lần trong tiến trình nền
# (Bash run_in_background) - tiến trình tự báo khi thoát, agent không cần vòng echo/sleep (AGENT_PROTOCOL 4.3.1).
#
# Vì sao không dùng `gh pr checks --watch`:
#   - Nó đọc bảng check của PR (statusCheckRollup). Khi GitHub suy giảm "Pull Requests"/"Webhooks" (sự cố 02-03/12/2026),
#     bảng đó báo "no checks reported" và `--watch` THOÁT NGAY với mã 1, dù workflow vẫn đang chạy bình thường.
#     Script này hỏi thẳng Actions API theo SHA (`actions/runs?head_sha=` + `check-runs`), nguồn ít phụ thuộc hơn.
#   - Không thấy run nào sau NGUONG_SU_CO giây ⇒ tự tra githubstatus.com và in sự cố đang mở (Actions/Webhooks), để
#     không ai mất công nghi workflow khi lỗi nằm ở GitHub.
#
# Cách dùng:
#   scripts/cho-ci.sh                 # commit HEAD của nhánh hiện tại
#   scripts/cho-ci.sh <PR|SHA>        # số PR hoặc SHA
#   HAN_CHO=7200 scripts/cho-ci.sh    # trần chờ (giây), mặc định 5400
#
# Mã thoát: 0 mọi check xanh · 1 có check đỏ (in tên job + dòng test hỏng) · 2 hết trần chờ · 3 không có run nào
# và GitHub đang có sự cố (chạy lại sau khi githubstatus hết sự cố).
#
# Token: lệnh ghi/đọc dùng tài khoản admin org theo ~/.claude/CLAUDE.md, KHÔNG in token.
set -euo pipefail

REPO="${REPO:-tsumind-org/tsumind}"
HAN_CHO="${HAN_CHO:-5400}"
NHIP="${NHIP:-60}"
NGUONG_SU_CO="${NGUONG_SU_CO:-600}"
: "${GH_TOKEN:=$(gh auth token --user tsudev-tsudev 2>/dev/null || gh auth token)}"
export GH_TOKEN

dich="${1:-HEAD}"
if [[ "$dich" =~ ^[0-9]+$ ]]; then
  sha=$(gh api "repos/$REPO/pulls/$dich" --jq .head.sha)
elif [[ "$dich" == HEAD ]]; then
  sha=$(git rev-parse HEAD)
else
  sha="$dich"
fi
echo "cho-ci: $REPO @ ${sha:0:12} (trần ${HAN_CHO}s)"

su_co_github() {
  local r
  r=$(curl -fsS -m 10 https://www.githubstatus.com/api/v2/summary.json 2>/dev/null) || return 0
  printf '%s' "$r" | python3 -c '
import json, sys
d = json.load(sys.stdin)
bad = [c["name"] + "=" + c["status"] for c in d["components"]
       if c["name"] in ("Actions", "Webhooks", "Pull Requests", "API Requests") and c["status"] != "operational"]
inc = [i["name"] + " (" + i["status"] + ")" for i in d["incidents"]]
if bad or inc:
    print("GitHub đang có sự cố: " + "; ".join(bad + inc))
' || true
}

bat_dau=$SECONDS
da_bao_su_co=0
while :; do
  # Tổng hợp mọi check-run của commit: tổng / chưa xong / đỏ.
  tom=$(gh api "repos/$REPO/commits/$sha/check-runs?per_page=100" --jq '
    [.check_runs[] | select(.app.slug == "github-actions")] as $r
    | "\($r | length) \([$r[] | select(.status != "completed")] | length) \([$r[] | select(.conclusion == "failure" or .conclusion == "timed_out" or .conclusion == "cancelled")] | length)"' 2>/dev/null || echo "0 0 0")
  read -r tong chua do <<<"$tom"
  troi=$((SECONDS - bat_dau))

  if [[ "$tong" -gt 0 && "$chua" -eq 0 ]]; then
    if [[ "$do" -eq 0 ]]; then
      echo "cho-ci: XANH - $tong check, ${troi}s"
      exit 0
    fi
    echo "cho-ci: ĐỎ - $do/$tong check hỏng:"
    gh api "repos/$REPO/commits/$sha/check-runs?per_page=100" --jq '
      .check_runs[] | select(.conclusion == "failure" or .conclusion == "timed_out" or .conclusion == "cancelled")
      | "  - \(.name) [\(.conclusion)] \(.html_url)"'
    # Dòng test hỏng của từng run đỏ (Jest/Node test) - đủ để sửa mà không mở log dài.
    for run in $(gh api "repos/$REPO/actions/runs?head_sha=$sha&per_page=50" \
      --jq '.workflow_runs[] | select(.conclusion == "failure") | .id'); do
      gh run view "$run" -R "$REPO" --log-failed 2>/dev/null | sed 's/^.*Z //' |
        grep -E '^\s*(FAIL|✕|not ok|Tests:|Test Suites:)|● .* › |##\[error\]' | sort -u | head -25 || true
    done
    exit 1
  fi

  if [[ "$tong" -eq 0 && "$troi" -ge "$NGUONG_SU_CO" && "$da_bao_su_co" -eq 0 ]]; then
    tin=$(su_co_github)
    da_bao_su_co=1
    if [[ -n "$tin" ]]; then
      echo "cho-ci: chưa có run nào sau ${troi}s. $tin - tiếp tục chờ tới trần."
    else
      echo "cho-ci: chưa có run nào sau ${troi}s, GitHub không báo sự cố ⇒ kiểm 'on:'/paths-ignore của workflow và quyền Actions."
    fi
  fi

  if [[ "$troi" -ge "$HAN_CHO" ]]; then
    if [[ "$tong" -eq 0 ]]; then
      tin=$(su_co_github)
      [[ -n "$tin" ]] && { echo "cho-ci: HẾT TRẦN, không có run. $tin"; exit 3; }
    fi
    echo "cho-ci: HẾT TRẦN ${HAN_CHO}s - $chua/$tong check chưa xong"
    exit 2
  fi
  sleep "$NHIP"
done

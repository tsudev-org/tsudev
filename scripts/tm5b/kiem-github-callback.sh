#!/usr/bin/env bash
# Kiểm callback GitHub OAuth của tsumind.com (chỉ đọc, không đăng nhập). In redirect_uri site gửi + phản ứng của GitHub.
set -u
J=$(mktemp); trap 'rm -f "$J"' EXIT
r=$(curl -s -c "$J" -b "$J" https://tsumind.com/api/auth/csrf)
csrf=$(printf '%s' "$r" | python3 -c 'import sys,json;print(json.load(sys.stdin)["csrfToken"])')
loc=$(curl -s -o /dev/null -w '%{redirect_url}' -c "$J" -b "$J" -X POST \
  --data-urlencode "csrfToken=$csrf" --data-urlencode "callbackUrl=https://tsumind.com/" \
  https://tsumind.com/api/auth/signin/github)
echo "redirect_uri site gửi: $(python3 -c 'import sys,urllib.parse as u;q=u.parse_qs(u.urlparse(sys.argv[1]).query);print(q.get("redirect_uri",["?"])[0])' "$loc")"
gh_loc=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$loc")
echo "GitHub trả: $gh_loc" | sed -E 's/(state|code)=[^&]*/\1=…/g' | cut -c1-200
case "$gh_loc" in
  *redirect_uri_mismatch*) echo "KẾT LUẬN: CHƯA ĐỔI (GitHub từ chối redirect_uri tsumind.com)";;
  *github.com/login*) echo "KẾT LUẬN: KHÔNG PHÂN BIỆT ĐƯỢC - GitHub chỉ kiểm redirect_uri SAU khi đăng nhập; phải thử đăng nhập thật";;
  *) echo "KẾT LUẬN: chưa rõ - xem dòng trên";;
esac

#!/usr/bin/env bash
# Đo production sau TM5b (chỉ đọc, không bí mật).
c() { curl -s -o /dev/null -w "%{http_code} %{redirect_url}" --max-time 20 "$@"; }
echo "== discovery"
for h in tsumind.com tsudev.com; do
  r=$(curl -s --max-time 20 "https://$h/oidc/.well-known/openid-configuration")
  printf '%s' "$r" | python3 -c "import sys,json;d=json.load(sys.stdin);print('$h', d['issuer'], d['authorization_endpoint'], d['jwks_uri'])"
done
# Phản hồi giữ trong biến rồi mới phân tích: không đường ống tải-rồi-chạy (Scorecard Pinned-Dependencies, RQ1).
ja=$(curl -s https://tsumind.com/oidc/jwks); jb=$(curl -s https://tsudev.com/oidc/jwks)
a=$(printf '%s' "$ja" | python3 -c "import sys,json;print(sorted(k['kid'] for k in json.load(sys.stdin)['keys']))")
b=$(printf '%s' "$jb" | python3 -c "import sys,json;print(sorted(k['kid'] for k in json.load(sys.stdin)['keys']))")
echo "jwks trùng: $([ "$a" = "$b" ] && echo CO || echo KHONG) $a"
echo "== 301 / miễn trừ"
for u in https://tsudev.com/blog "https://tsudev.com/projects?x=1" https://www.tsudev.com/ https://id.tsudev.com/login https://tsudev.com/.well-known/webauthn https://tsudev.com/install.sh https://tsudev.com/.well-known/tsudev/versions.json https://tsudev.com/api/auth/providers https://tsumind.com/ https://tsumind.com/blog https://www.tsumind.com/ https://id.tsumind.com/login https://tsumind.com/api/auth/providers; do
  echo "$(c "$u")  $u"
done
echo "webauthn: $(curl -s https://tsudev.com/.well-known/webauthn) ct=$(curl -sI https://tsudev.com/.well-known/webauthn | grep -i content-type | tr -d '\r')"
pv=$(curl -s https://tsumind.com/api/auth/providers)
echo "providers: $(printf '%s' "$pv" | python3 -c 'import sys,json;print(list(json.load(sys.stdin)))')"
echo "canonical /: $(curl -s https://tsumind.com/ | grep -o '<link rel="canonical"[^>]*>' | head -1)"
echo "files.tsudev.com/phien-ban.json: $(c https://files.tsudev.com/phien-ban.json)"
echo "console.tsudev.com: $(curl -s -o /dev/null -w "%{http_code}" https://console.tsudev.com/)"

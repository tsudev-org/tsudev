#!/bin/bash
# Xoay RELEASE_SIGNING_KEY trên Render: khoá cũ (công khai) vào RETIRED TRƯỚC, rồi khoá mới. Không in giá trị bí mật.
#
# Dùng (chủ dự án, XK1 05/12/2026): sinh khoá mới bằng
#   node services/content-service/scripts/genkey.js > ~/.config/tsumind/khoa-ky/release-<YYYY-MM>/key.env  (600)
# rồi:  ./scripts/xoay-khoa-phat-hanh.sh ~/.config/tsumind/khoa-ky/release-<YYYY-MM>/key.env
# Sau đó OWNER ký lại từng bản đang công bố (Trung tâm an ninh → "Ký lại", cần TOTP), rồi gỡ kid cũ khỏi RETIRED
# (khoá cũ coi như đã lộ - XK-0001). Token tầng 1: ~/.config/tsumind/render.env.
set -euo pipefail; umask 077
KEYFILE="${1:?thiếu đường dẫn key.env của khoá mới}"
[ -f "$KEYFILE" ] || { echo "không thấy $KEYFILE" >&2; exit 1; }
set -a; . ~/.config/tsumind/render.env; set +a
S=https://api.render.com/v1/services/srv-da0buctbedkc73ae1kmg
rd() { curl -sS -H "Authorization: Bearer $RENDER_API_KEY" -H 'accept: application/json' "$@"; }
J=$(rd "$S/env-vars?limit=100")
get() { printf '%s' "$J" | jq -j --arg k "$1" '.[]|select(.envVar.key==$k)|.envVar.value'; }
put() { jq -Rs '{value:.}' | rd -o /dev/null -w "PUT $1 %{http_code}\n" -X PUT -H 'content-type: application/json' --data-binary @- "$S/env-vars/$1"; }
OLDKID=$(get RELEASE_SIGNING_KEY_ID); [ -n "$OLDKID" ]
# Khoá công khai cũ suy từ khoá riêng đang chạy - chỉ khoá CÔNG KHAI ra stdout.
OLDPUB=$(get RELEASE_SIGNING_KEY | node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{s=s.trim();const pem=/BEGIN/.test(s)?s:Buffer.from(s,"base64").toString();
const pub=require("crypto").createPublicKey(pem).export({type:"spki",format:"pem"});process.stdout.write(Buffer.from(pub).toString("base64"))})')
[ -n "$OLDPUB" ]
RET=$(get RELEASE_SIGNING_KEYS_RETIRED)
case ",$RET," in *",$OLDKID:"*) NEWRET="$RET";; *) NEWRET="${RET:+$RET,}$OLDKID:$OLDPUB";; esac
printf '%s' "$NEWRET" | put RELEASE_SIGNING_KEYS_RETIRED
( set -a; . "$KEYFILE"; set +a
  printf '%s' "$RELEASE_SIGNING_KEY" | put RELEASE_SIGNING_KEY
  printf '%s' "$RELEASE_SIGNING_KEY_ID" | put RELEASE_SIGNING_KEY_ID )
D=$(rd -X POST -H 'content-type: application/json' -d '{}' "$S/deploys" | jq -r .id); echo "deploy $D"
for i in $(seq 1 90); do st=$(rd "$S/deploys/$D" | jq -r .status); case $st in live|*failed|canceled) break;; esac; sleep 10; done; echo "$st"

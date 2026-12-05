#!/usr/bin/env bash
#
# console-env-sync.sh - sinh và đặt secret cho Worker `tsudev-console` (CP2, docs/console-access.md).
#
#   ./scripts/console-env-sync.sh                  # sinh khoá riêng (nếu chưa có) + đặt vào Worker console
#   ./scripts/console-env-sync.sh --xoay-nextauth  # thêm: XOAY NEXTAUTH_SECRET ở CẢ HAI Worker
#                                                 #   ⚠️ mọi phiên đăng nhập hiện có bị đăng xuất một lần
#
# Bản gốc: ~/.config/tsumind/keys/noi-bo.env (600, từ XK1 05/12/2026 - do scripts/xoay-bi-mat.sh sinh). KHÔNG in giá trị ra màn hình/log. Không `source` tệp bí mật.
set -euo pipefail
cd "$(dirname "$0")/.."
# Token tầng 1 (ADR-0003, XK1): Cloudflare API, KHÔNG `wrangler login` dùng chung.
set -a
. "$HOME/.config/tsumind/cloudflare-tsumind-workers.env"
set +a
CF="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts"
KEYS="$HOME/.config/tsumind/keys"
FILE="$KEYS/noi-bo.env"
# Định danh Access, KHÔNG phải bí mật - còn ở chỗ cũ.
ACCESS="$HOME/.config/tsudev/keys/console-access.env"

[ -f "$ACCESS" ] || { echo "Thiếu $ACCESS - chạy scripts/cloudflare-access-console.sh --ap-dung trước" >&2; exit 1; }
umask 077
mkdir -p "$KEYS"
touch "$FILE"

doc() { sed -n "s/^$1=//p" "$2" | tr -d '\r\n'; }
sinh() { # TEN - sinh nếu chưa có, không đổi nếu đã có
  [ -n "$(doc "$1" "$FILE")" ] || printf '%s=%s\n' "$1" "$(openssl rand -base64 48 | tr -d '\n/+=' )" >>"$FILE"
}
worker_of() { sed -n 's/^ *"name": *"\([^"]*\)".*/\1/p' "$1/wrangler.jsonc" | head -1; }
dat() { # TEN_SECRET GIA_TRI THU_MUC_APP - giá trị đi qua stdin của curl, không qua đối số
  [ -n "$2" ] || { echo "✘ $1 rỗng" >&2; exit 1; }
  local w body
  w=$(worker_of "$3")
  [ -n "$w" ] || { echo "✘ không đọc được tên Worker ở $3/wrangler.jsonc" >&2; exit 1; }
  body=$(printf '%s' "$2" | jq -Rs --arg n "$1" '{name: $n, text: ., type: "secret_text"}')
  curl -sS -X PUT -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'content-type: application/json' \
    --data-binary @- "$CF/$w/secrets" <<<"$body" | jq -e '.success' >/dev/null ||
    { echo "✘ $1 → $w" >&2; exit 1; }
  echo "✓ $1 → $w (${#2} ký tự)"
}

sinh INTERNAL_IDENTITY_SECRET_CONSOLE
sinh EDGE_SIGNING_KEY_CONSOLE

dat INTERNAL_IDENTITY_SECRET_CONSOLE "$(doc INTERNAL_IDENTITY_SECRET_CONSOLE "$FILE")" apps/console
# Ở Worker, khoá biên mang tên EDGE_SIGNING_KEY; ở Render nó là EDGE_SIGNING_KEY_CONSOLE.
dat EDGE_SIGNING_KEY "$(doc EDGE_SIGNING_KEY_CONSOLE "$FILE")" apps/console
dat CF_ACCESS_TEAM_DOMAIN "$(doc CF_ACCESS_TEAM_DOMAIN "$ACCESS")" apps/console
dat CF_ACCESS_AUD_CONSOLE "$(doc CF_ACCESS_AUD_CONSOLE "$ACCESS")" apps/console

if [ "${1:-}" = "--xoay-nextauth" ]; then
  MOI="$(openssl rand -base64 48 | tr -d '\n')"
  sed -i '/^NEXTAUTH_SECRET=/d' "$FILE"
  printf 'NEXTAUTH_SECRET=%s\n' "$MOI" >>"$FILE"
  dat NEXTAUTH_SECRET "$MOI" apps/frontend-main
  dat NEXTAUTH_SECRET "$MOI" apps/console
elif [ -n "$(doc NEXTAUTH_SECRET "$FILE")" ]; then
  dat NEXTAUTH_SECRET "$(doc NEXTAUTH_SECRET "$FILE")" apps/console
else
  echo "! NEXTAUTH_SECRET chưa có bản gốc - console chưa đọc được phiên. Chạy lại với --xoay-nextauth khi sẵn sàng."
fi

cat <<MSG

Còn lại (👤 Render Dashboard → tsudev-backend → Environment), chép TỪ tệp SANG Render:
  INTERNAL_IDENTITY_SECRET_CONSOLE, EDGE_SIGNING_KEY_CONSOLE   ← $FILE
  CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD_CONSOLE                 ← $ACCESS
KHÔNG sửa INTERNAL_IDENTITY_SECRET / EDGE_SIGNING_KEY đang có.
MSG

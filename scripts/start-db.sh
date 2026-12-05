#!/usr/bin/env bash
# Khởi động Postgres cluster user-space cho local dev (không cần Docker/sudo).
# Idempotent: init cluster nếu chưa có, start nếu chưa chạy, tạo DB tsudev.
set -e

. "$(dirname "${BASH_SOURCE[0]}")/lib/bien-tsumind.sh"
tsumind_bien_cu PGDATA PGPORT PGSOCK

PGDATA="${TSUMIND_PGDATA:-$HOME/.tsudev/pgdata}"
PGPORT="${TSUMIND_PGPORT:-5433}"
PGSOCK="${TSUMIND_PGSOCK:-/tmp}"
PGUSER="tsudev"
PGPASS="tsudev"
PGDB="tsudev"

# Tìm postgres binaries (Ubuntu đặt trong /usr/lib/postgresql/<ver>/bin)
if ! command -v pg_ctl >/dev/null 2>&1; then
  PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
  export PATH="$PGBIN:$PATH"
fi

# Cụm dữ liệu của bản chính khác binary hiện có (vd. cụm PG16 sau khi máy gỡ PG16 để cài PG18 cho pg_dump Neon):
# postgres sẽ báo "control file appears to be corrupt" - trông như hỏng dữ liệu mà KHÔNG phải (03/12/2026). Dừng,
# nói rõ, không tự xoá: dời cụm cũ sang bên rồi chạy lại để khởi tạo cụm mới, hoặc cài lại đúng bản cũ.
if [ -f "$PGDATA/PG_VERSION" ]; then
  CUM="$(cat "$PGDATA/PG_VERSION")"
  BIN="$(pg_ctl --version | sed -E 's/[^0-9]*([0-9]+).*/\1/')"
  if [ "$CUM" != "$BIN" ]; then
    echo "[db] LỆCH PHIÊN BẢN: cụm $PGDATA là PostgreSQL $CUM, binary là PostgreSQL $BIN." >&2
    echo "[db] Dữ liệu không hỏng. Giữ lại: mv \"$PGDATA\" \"$PGDATA-pg$CUM-\$(date +%Y%m%d)\" rồi chạy lại để khởi tạo cụm $BIN" >&2
    echo "[db] (sau đó: db:migrate + db:seed + db:seed:dev), hoặc cài lại postgresql-$CUM." >&2
    exit 1
  fi
fi

if [ ! -f "$PGDATA/PG_VERSION" ]; then
  echo "[db] initializing cluster at $PGDATA"
  mkdir -p "$(dirname "$PGDATA")"
  echo "$PGPASS" > /tmp/.tsudev_pw
  # Locale C.UTF-8 cố định: initdb chép locale của shell vào postgresql.conf (lc_messages...), và locale như
  # vi_VN bị gỡ khỏi máy sau đó làm postgres từ chối khởi động ("configuration file ... contains errors").
  initdb -D "$PGDATA" -U "$PGUSER" --auth=scram-sha-256 --pwfile=/tmp/.tsudev_pw \
    --locale=C.UTF-8 --encoding=UTF8 >/dev/null
  rm -f /tmp/.tsudev_pw
  grep -q "^port = $PGPORT" "$PGDATA/postgresql.conf" || echo "port = $PGPORT" >> "$PGDATA/postgresql.conf"
fi

if pg_ctl -D "$PGDATA" status >/dev/null 2>&1; then
  echo "[db] already running"
else
  echo "[db] starting on port $PGPORT"
  pg_ctl -D "$PGDATA" -l "$HOME/.tsudev/pg.log" \
    -o "-p $PGPORT -k $PGSOCK -c listen_addresses='localhost'" -w start >/dev/null
fi

export PGPASSWORD="$PGPASS"
if ! psql -h localhost -p "$PGPORT" -U "$PGUSER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$PGDB'" | grep -q 1; then
  createdb -h localhost -p "$PGPORT" -U "$PGUSER" "$PGDB"
  echo "[db] created database $PGDB"
fi
echo "[db] ready: postgresql://$PGUSER:***@localhost:$PGPORT/$PGDB"

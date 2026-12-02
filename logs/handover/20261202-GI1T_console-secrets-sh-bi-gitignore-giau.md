# PHIẾU - GI1T: `scripts/console-secrets.sh` bị mẫu `*secret*` giấu khỏi git (chưa từng commit)

- **Mã phiếu**: 20261202-GI1T - **Từ**: phiên `tsuguard` (theo phiếu tsumind-standards `20261202-GI1`) - **Đến**: phiên `tsudev`/`tsumind`
- **Trạng thái**: ĐÓNG (03/12/2026) - **Mức**: cao
- **Căn cứ**: chủ dự án 02/12/2026 ủy quyền agent chọn phương án cho các việc còn chờ quyết.

## 1. Tình trạng

- `scripts/console-secrets.sh` bị `.gitignore:25 *secret*` ⇒ chưa bao giờ vào git, dù `docs/console-access.md` (dòng 26) và phiếu CP1
  hướng dẫn chạy nó ⇒ bản clone sạch/CI/máy mới thiếu script.
- `noleak-inspect` báo `MIXED_RAW` ⇒ HARD STOP 4a (CLAUDE.md máy): có thể chứa chuỗi bí mật thô. Phiên tsuguard và phiên điều phối
  KHÔNG mở nội dung.

## 2. Phương án đã chọn (theo ủy quyền)

1. **Giữ tệp ngoài git** cho tới khi chứng minh không chứa giá trị bí mật. Không thêm ngoại lệ `.gitignore` trước bước 2.
2. Phiên repo này: chạy lại `python3 ~/.claude/hooks/noleak-inspect.py scripts/console-secrets.sh`; nếu vẫn `MIXED_RAW` ⇒ DỪNG, báo
   chủ dự án xem tệp (không tự đọc). Nếu chủ dự án xác nhận có giá trị bí mật: coi như có thể đã lộ trên máy từng nhiễm ⇒ phiếu XK
   xoay khoá đó; tách giá trị ra `~/.config/tsumind/<nen-tang>-...env` (600, `KEY=VALUE`), script chỉ `set -a; . <tệp>; set +a`.
3. Khi script chỉ còn mã: **đổi tên** thành `scripts/console-env-sync.sh` (tránh trúng mẫu, không cần ngoại lệ), sửa
   `docs/console-access.md` + phiếu CP1, commit qua PR (gitleaks xanh).
4. Thêm vào cổng kiểm của repo (khi bộ quy ước ra bản có cảnh báo GI1): không còn tệp mã nguồn bị ignore.

## 3. Kết quả (phiên repo điền)

- 02/12/2026 (phiên tsuguard, KHÔNG mở nội dung): `gitleaks dir --redact` trên tệp: **0 phát hiện**. `noleak-inspect`: 59 dòng, 2811 byte,
  "khoá" thấy được chỉ là tên biến script (`XDG_CONFIG_HOME`, `KEYS`, `FILE`, `ACCESS`, `MOI`); `MIXED_RAW` do các dòng lệnh shell
  không có `=`. ⇒ Gần như chắc chỉ là mã, nhưng hook vẫn HARD STOP ⇒ agent không đọc.
- Bước còn lại: 👤 chủ dự án tự xem nhanh (`! less ~/projects/tsudev/scripts/console-secrets.sh`, ~1 phút). Không có giá trị bí mật ⇒
  phiên tsudev làm mục 2 bước 3 (đổi tên `scripts/console-env-sync.sh`, sửa `docs/console-access.md` + CP1, PR). Có ⇒ mục 2 bước 2.
- 03/12/2026 (phiên tsudev TM5C): đo lại - `noleak-inspect` `MIXED_RAW` (thoát 3, tên "khoá" chỉ là biến script), `gitleaks dir --redact`
  0 phát hiện. Chủ dự án xem tệp (`! less`): **chỉ là mã**, mọi giá trị đọc lúc chạy từ `~/.config/tsudev/keys/console.env` +
  `console-access.env` (600). ⇒ mục 2 bước 3: đổi tên `scripts/console-env-sync.sh` (không trúng `*secret*`, `git check-ignore` thoát 1),
  sửa tên trong chính script + `docs/console-access.md`, `bash -n` + gitleaks xanh, PR riêng. Phiếu CP1 là lịch sử - giữ tên cũ.
  Bài học: `noleak-inspect` HARD STOP trên SCRIPT là dương tính giả có hệ thống (dòng lệnh không có `=`) - vẫn phải để chủ dự án xem.

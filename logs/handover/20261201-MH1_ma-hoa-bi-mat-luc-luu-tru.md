# Phiếu MH1 - Mã hoá dữ liệu bí mật lúc lưu trữ (tsudev)

- **Từ**: phiên điều phối tsumind-standards, 01/12/2026 (chủ dự án ủy quyền phát phiếu)
- **Phiếu gốc**: `~/projects/tsudev-standards/tsudev-standards/logs/handover/20261201-MH1_ma-hoa-du-lieu-bi-mat-luc-luu-tru-toan-he.md` (nhóm A-D, quy trình 6 bước, điều cấm). Mẫu đã làm: tsufiles PR #165 / XK1.
- **Nhóm áp dụng**: A, B, C, D - NẶNG NHẤT

## 1. Tài sản phát hiện (khảo sát CHỈ siêu dữ liệu 01/12/2026)

- C/D LÀM TRƯỚC: `backup/neon-*-20261106-truoc-an-ninh.dump` (2 tệp, quyền **644**, trong thư mục repo) và `~/tsudev-backups/truoc-*.dump` (4 tệp chưa `.age`): mã hoá `age` (bản `.age` ở E: đã đúng chuẩn - đối chiếu), kiểm giải mã được, rồi `shred` bản rõ; xác nhận `backup/` đã gitignore.
- A: `~/.config/tsudev/keys/versions-signing-2026.env`, `tsu-versions-2026.env` (khoá ký versions - KHÔNG xoay).
- B: `.env`, `apps/*/.env.local`, `.dev.vars`, `keys/*.env`, `neon.env`, `render.env` (render.env còn hiệu lực nhưng không dùng - chủ dự án thu hồi, xem STATE điều phối).

## 2. Việc cần làm

1. Kiểm kê lại bằng `python3 ~/.claude/hooks/noleak-inspect.py <tệp>` (bản đã sửa #135) - KHÔNG đọc nội dung tệp bí mật.
2. Khoá ký phát hành (nhóm A): mã hoá lại bằng `age` với CÙNG khoá - **KHÔNG BAO GIỜ xoay khoá ký/updater**. Ký thử một tệp mẫu
   và kiểm chữ ký bằng khoá công khai TRƯỚC khi `shred -u` bản rõ. Mật khẩu không nằm cùng thư mục với khoá.
3. Tệp `.env`/token (nhóm B): đúng `KEY=VALUE`, quyền 600, thư mục 700, chỉ trên ổ Linux.
4. Sao lưu (nhóm C): chỉ `.age`; bản rõ đã có `.age` tương ứng (kiểm giải mã được) thì `shred -u`.
5. Dữ liệu người dùng (nhóm D): quyền 600, không bản rõ ngoài máy.
6. Cần `age`/`minisign`: máy chưa cài - chủ dự án chạy `sudo apt install age minisign` (đã ghi STATE điều phối).

## 3. Tiêu chí xong

- Không còn khoá/bí mật bản rõ ngoài chuẩn 12.2; mọi tệp RAW_TOKEN đã KEY=VALUE; ký thử đạt; ghi kết quả + ngày giờ vào mục 4.
- Phát hiện nguy cơ lộ mới: phiếu XK theo `.standards/docs/templates/XOAY_KHOA.md`, báo chủ dự án.

## 4. Kết quả (agent repo điền)

-

## Kết quả (phiên repo `tsumind`, 01/12/2026)

- [x] `backup/` nằm trong `.gitignore` (dòng 284); thư mục 700.
- [x] Mã hoá `age` (X25519) 7 bản dump: 2 trong `backup/` + 5 `~/tsudev-backups/truoc-*.dump` (gồm `truoc-tm5a-20261201-1835`).
      Mỗi tệp: mã hoá → giải mã thử, so sha256 với bản gốc (khớp cả 7) → `shred -u` bản rõ. `.age` quyền 600.
- [x] Khoá: `~/.config/tsumind/backup-age.env` (`AGE_IDENTITY`, `AGE_RECIPIENT`; KEY=VALUE, 600) - khác chỗ với `.age`.
      Quy trình migrate Neon từ nay mã hoá dump ngay sau `pg_dump`.
- [ ] 👤 Sao một bản `AGE_IDENTITY` ra nơi ngoại tuyến/trình quản lý mật khẩu - hiện chỉ có MỘT bản trên máy này.

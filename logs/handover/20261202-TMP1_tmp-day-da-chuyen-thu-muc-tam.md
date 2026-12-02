# PHIẾU - TMP1: `/tmp` đầy - thư mục tạm Claude của repo này đã CHUYỂN sang ổ đĩa

- **Mã phiếu**: 20261202-TMP1 - **Từ**: phiên điều phối `tsumind-standards` (chủ dự án ủy quyền xử lý `/tmp`, 02/12/2026)
- **Trạng thái**: THÔNG BÁO (không cần làm gì nếu không dùng lại tệp tạm cũ) - **Mức**: thấp

## Đã làm

02/12/2026 ~11:50: `/tmp` (tmpfs 3,9 GB) đầy 100% làm lỗi "No space left on device" ở mọi phiên. Không phiên Claude nào của repo
này đang chạy, không tiến trình nào mở tệp trong thư mục (đã kiểm `lsof`) ⇒ thư mục tạm `/tmp/claude-1000/-home-tsumind-projects-tsudev/` đã được
**sao chép nguyên vẹn** (`cp -a` + `diff -rq` khớp) sang `~/.cache/tsumind-tmp-chuyen-20261202/-home-tsumind-projects-tsudev/` rồi mới xoá bản trong `/tmp`. Không mất gì.

## Việc của phiên repo (khi mở phiên kế)

- Cần tệp tạm cũ (bản build, APK, log trong `scratchpad/`) ⇒ lấy ở `~/.cache/tsumind-tmp-chuyen-20261202/-home-tsumind-projects-tsudev/`.
- Không cần ⇒ xoá thư mục đó để giải phóng ổ (`rm -rf ~/.cache/tsumind-tmp-chuyen-20261202/-home-tsumind-projects-tsudev`).
- Phòng lặp lại: build lớn (Rust `target`, APK, Flutter) đặt trong repo (`target/` đã gitignore) hoặc `~/.cache/<repo>`, KHÔNG
  trong scratchpad `/tmp` (tmpfs chỉ 3,9 GB, dùng chung mọi phiên).

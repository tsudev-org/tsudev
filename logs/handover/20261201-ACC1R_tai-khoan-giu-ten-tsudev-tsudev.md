# PHIẾU BÀN GIAO - D-19: tài khoản giữ tên `tsudev-tsudev`, gỡ phụ thuộc tên người trên GitHub

- **Mã phiếu**: 20261201-ACC1R
- **Từ**: phiên điều phối `tsumind-standards` (projects-40) - **Đến**: phiên repo `tsudev`
- **Thời điểm**: 01/12/2026
- **Trạng thái**: MỞ
- **Nguồn**: bộ quy ước `v10.8.0` - `TSUMIND_MIGRATION.md` mục 0.6.2 (D-19), `GIT_WORKFLOW.md` mục 7; phiếu gốc ACC1 ở repo standards

## 1. Bối cảnh (đo 30/11-01/12/2026)

- Tài khoản làm việc của chủ dự án (id `291851597`) nay tên **`tsumind-tsudev`**. Tên **`tsudev-tsudev`** nay là **tài khoản giữ tên**
  khác (id `245447864`, trước là `b4djl1h`): `@tsudev-tsudev` / `github.com/tsudev-tsudev` KHÔNG còn là chủ dự án.
- Chuyển hướng `github.com/tsudev-tsudev/<repo cũ>` vẫn 301 - chỉ chết nếu có repo CÙNG TÊN dưới `tsudev-tsudev`.
  `MUST NOT` tạo/fork/đổi tên repo nào thành tên cũ ở đó.
- Nhãn `gh` trên máy lệch: `gh auth token --user tsudev-tsudev` = tài khoản `tsumind-tsudev`. Kiểm tên thật bằng `gh api user -q .login`.
- Nguyên tắc mới: `CODEOWNERS`, ruleset bypass, URL updater/manifest/tài liệu tải về chỉ dùng team/org
  (`@tsumind-org/chu-so-huu`, `github.com/tsumind-org/<repo>`), không tên người. Cổng `check-standards.sh` mục 5c cảnh báo
  (cần `sync-standards.sh --ref v10.8.0` sau khi bản này phát hành).
- Đo lại: `~/projects/tsudev-standards/tsudev-standards/scripts/b11/gh-url-audit.sh --owner tsudev-tsudev --chi-tiet`.

## 2. Việc của repo này

- [ ] `packages/ui/src/lib/ecosystem.ts:341`, `packages/ui/src/lib/contributors.json` (12, 24), `packages/ui/test/ecosystem.test.ts` (293-295):
      `tsudev-tsudev/app-la-ban` - repo thật nay ở `tsumind-tsudev/app-la-ban`, sắp chuyển vào `tsumind-org`. Đổi khi app-la-ban chuyển xong
      (một lần, sang `tsumind-org/app-la-ban`), không đổi hai lần.
- [ ] PR #431 (`CODEOWNERS` → `@tsumind-org/chu-so-huu`, 18 lỗi `codeowners/errors`) chờ chủ dự án duyệt; sau merge phiên điều phối gỡ
      worktree `~/projects/.wt-b11/tsumind-codeowners`.
- [ ] Phiếu DUY1 mục 3.3 (sẽ phát riêng): thêm `tsumind-tsudev` vào `OWNER_LOGINS` (`scripts/eco-contributors.js`) và `NOI_BO`
      (`scripts/he-sinh-thai/tin-hieu.mjs`).

## 3. Ràng buộc

- Lịch sử (nhật ký phiên, ADR, CHANGELOG, `.handoff/` cũ) GIỮ NGUYÊN - không viết lại quá khứ.
- `CODEOWNERS`, `NOTICE`, `LICENSE`, dòng bản quyền bị cổng "Bảo vệ bản quyền" chặn ⇒ PR riêng, chờ chủ dự án duyệt; KHÔNG Approve
  bằng tài khoản `nguyentrangtinhsu`, không lách cổng.
- Updater: đổi tiền tố tin cậy chỉ khi manifest ký mới đã phát hành ở URL mới; giữ test âm. KHÔNG xoay khoá ký.
- Không in token; `GH_TOKEN=$(gh auth token --user tsudev-tsudev) <lệnh>` (nhãn này = tài khoản `tsumind-tsudev`).
- Xong: cập nhật STATE của repo, đánh dấu phiếu XONG, nhắn phiên điều phối `projects-40` (hoặc ghi STATE để phiên sau đọc).

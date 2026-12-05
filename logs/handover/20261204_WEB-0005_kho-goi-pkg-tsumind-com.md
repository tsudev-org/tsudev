# PHIẾU WEBSITE CHÍNH - Kho gói Linux: địa chỉ mới `pkg.tsumind.com`

- **Mã phiếu**: WEB-0005
- **Từ**: `tsumind-org/linux-packages` (phiên `linux-packages-f3`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 04/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi URL

## 1. Thông tin

`https://pkg.tsumind.com` đã chạy (04/12/2026), cùng nội dung với `pkg.tsudev.com`. Khoá GPG không đổi.

## 2. Việc đề nghị

- [x] Làm ngay được: đổi host `pkg.tsudev.com` sang `pkg.tsumind.com` ở `public/install.sh` (`PKG_BASE`), `scripts/pkg-catalog-sync.js`,
      `packages/ui/src/lib/ecosystem.ts`, `pages/apps.tsx`. Giữ nguyên tên tệp `tsudev-archive-keyring.*` và `rpm/tsudev.repo`.
- [x] Chờ lần xuất bản kế của kho (chủ dự án duyệt): khi `https://pkg.tsumind.com/tsumind-archive-keyring.gpg` trả `200` thì đổi sang tên
      tệp `tsumind-archive-keyring.*` và `rpm/tsumind.repo`. Nội dung khoá giống từng byte nên `PIN_*_SHA256` không đổi.
- [x] KHÔNG đặt 301 cho `pkg.tsudev.com`: apt/dnf trên máy đã thêm kho vẫn gọi tên này.

## 3. Kết quả (phiên nhận điền)

- 05/12/2026 (phiên tsudev-5d, nhánh `fix/web-0004-goi-kho-ten-moi`): đo `https://pkg.tsumind.com/tsumind-archive-keyring.gpg`/`.asc` và `rpm/tsumind.repo` đều 200, khoá trùng từng byte bản tên cũ, băm `PIN_*_SHA256` không đổi ⇒ làm cả hai bước một lần: `install.sh` (`PKG_BASE`, tệp khoá/`.list`/`.repo` tên `tsumind`), `pkg-catalog-sync.js`, `ecosystem.ts` (`PKG_REPO`, lệnh APT/DNF), `apps.tsx`, tài liệu hệ sinh thái. Không đặt 301 cho tên cũ.

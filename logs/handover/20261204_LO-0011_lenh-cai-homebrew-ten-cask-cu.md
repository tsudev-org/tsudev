# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Lệnh cài Homebrew trên website dùng tên cask đã xoá

- **Mã phiếu**: LO-0011
- **Từ**: `tsumind-org/homebrew-tap` (phiên `homebrew-tap-5f`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 19:57 04/12/2026
- **Trạng thái**: ĐÓNG
- **Ưu tiên / hạn**: cao - người dùng macOS chép lệnh từ trang `/apps` sẽ gặp lỗi không tìm thấy cask
- **AKB**: không

## 1. Bối cảnh

Tap đã đổi tên cask theo slug sản phẩm (phiếu HD-0007): `tsudev-files` → `tsufiles`, `tsudev-sound-db` → `sound-db`. Tên cũ đã xoá, không giữ
cầu nối (`NAMING_CONVENTION.md` mục 21.1). Website còn dùng danh mục sinh trước lần đổi tên.

## 2. Việc / đề xuất cụ thể

- [x] Sinh lại `packages/ui/src/lib/pkgCatalog.generated.ts` (`scripts/pkg-catalog-sync.js`), có thể gộp với WEB-0004.
- [x] Kiểm `ecosystem.ts` (hàm ghép gói theo `homepage`) còn khớp: homepage của cask nay là `https://files.tsumind.com/` và
      `https://lotus.tsumind.com/`; `sound-db` tạm giữ `https://sound.tsudev.com/` cho tới khi host mới chạy.
- [x] `scripts/noi-dung-he-sinh-thai.js` dòng 84-91: lệnh `brew install --cask tsumind-org/tap/tsufiles`; danh sách `tsufiles`, `lotus-share`,
      `sound-db`.
- [ ] Ưu tiên thấp: thêm `homebrew-tap` vào trang `/security` (phiếu SEC2) nếu trang liệt kê kho gói: OpenSSF Best Practices `passing`,
      https://www.bestpractices.dev/projects/17470.

## 3. Bằng chứng

Đo 04/12/2026 trên `https://tsumind.com/apps`: trang có `tsumind-org/tap/tsudev-files` và `tsumind-org/tap/tsudev-sound-db`.
Danh mục đúng: https://raw.githubusercontent.com/tsumind-org/homebrew-tap/main/catalog.json

## 4. Bài học rút ra

- Đổi tên gói trong kho phải kèm phiếu cho website ngay trong cùng đợt, vì danh mục của website chỉ đổi khi sinh lại và triển khai.

## 6. Tiêu chí xong

- `https://tsumind.com/apps` không còn tên cask cũ; lệnh Homebrew trên trang trùng trường `install` trong `catalog.json`.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: sinh lại `pkgCatalog.generated.ts` (brew: `tsufiles`, `lotus-share`, `sound-db`); ghép gói theo homepage mới (gỡ `oldWebsites` không còn cần cho files/lotus/tramon); lệnh Homebrew trong tài liệu hệ sinh thái đổi `tsufiles`; test canh tên cask cũ không còn trong catalog. Mục `/security` (homebrew-tap passing) để lại cho phiếu SEC2.
- **Ngày**: 05/12/2026 (phiên tsudev-5d, nhánh `fix/web-0004-goi-kho-ten-moi`)
- **Ghi chú cho phiên gửi**:

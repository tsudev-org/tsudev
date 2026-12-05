# PHIẾU WEBSITE CHÍNH - Scoop bucket: cập nhật (đổi tên gói và tên kho sang TsuMIND, thêm tsutmylink)

- **Mã phiếu**: WEB-0004
- **Từ**: `tsumind-org/scoop-bucket` (phiên `scoop-bucket-c5`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 18:50 04/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi thông tin

## 1. Thông tin

PR https://github.com/tsumind-org/scoop-bucket/pull/39 (phiếu HD-0007, DP-0006, HD-0004) đổi `catalog.json` mà website đọc lúc build
(`https://raw.githubusercontent.com/tsumind-org/scoop-bucket/main/catalog.json`). Đổi thẳng theo `NAMING_CONVENTION.md` mục 21.1:
manifest tên cũ đã xoá, không giữ cầu nối.

| Trước                                                                             | Sau                                                                                                               |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Kho cục bộ `tsudev` (`scoop bucket add tsudev ...`, `scoop install tsudev/<gói>`) | `tsumind` (`scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket`, `scoop install tsumind/<gói>`) |
| `tsudev-trafficmonitor`                                                           | `tsutramon` (26.12.0101, x64/x86/arm64)                                                                           |
| `tsudev-files`                                                                    | `tsufiles` (lệnh `tsufiles`; bỏ bí danh lệnh cũ)                                                                  |
| `tsudev-sound-db`                                                                 | `sound-db` (26.12.0101)                                                                                           |
| `tsudev-contact`, `tsudev-swico`, `tsudev-lotus`                                  | xoá; dùng `tsucontact`, `tsuswico`, `lotus-share`                                                                 |
| -                                                                                 | mới: `tsutmylink` (26.12.0401, lệnh `tmylink`)                                                                    |

Trang chủ trong catalog chuyển sang `*.tsumind.com`, trừ `contact` và `sound`: hai host này chưa phân giải, nên vẫn giữ `.tsudev.com`.

## 2. Nền tảng và tải về

Chỉ áp cho kênh Scoop trên Windows; winget và Release không đổi trong phiếu này.

## 3. Việc cần làm trên `tsumind.com` (sau khi PR #39 gộp)

- [x] Sinh lại `packages/ui/src/lib/pkgCatalog.generated.ts` từ catalog mới.
- [x] `packages/ui/src/lib/ecosystem.ts`: bỏ hai chú thích GIỮ `tsudev-trafficmonitor` (dòng ~280) và `tsudev-files` (dòng ~391); dùng gói `tsutramon` và `tsufiles`.
- [x] `scripts/noi-dung-he-sinh-thai.js` dòng ~80-83: lệnh `scoop install tsumind/tsutramon` và danh sách gói mới.
- [x] `packages/ui/test/ecosystem.test.ts` dòng ~169: cập nhật tên gói kỳ vọng.
- [x] `install.ps1`: tìm kho theo URL (PACKAGING.md mục 1.1). Tên gói cũ không còn trong catalog.

## 4. Ghi chú phát hành ngắn

Kho Scoop đổi tên thành `tsumind`; các gói dùng tên sản phẩm mới (`tsutramon`, `tsufiles`, `sound-db`); có thêm `tsutmylink`.

## 5. Bài học rút ra

- Cổng `Bảo vệ bản quyền` so khớp không phân biệt hoa thường. Vì thế khi sửa dòng liên kết `TRADEMARKS.md`, cổng vẫn bắt chữ "trademark" và đòi chủ sở hữu duyệt. Nên tách những dòng như vậy sang PR riêng.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**:
- **Đã cập nhật**:
- **Ngày**:

## 6. Kết quả (phiên website chính điền)

- **Đã làm**: sinh lại catalog (scoop: `tsutramon`, `tsufiles`, `sound-db`, `tsutmylink`...); `ecosystem.ts` bỏ chú thích GIỮ tên cũ; tài liệu hệ sinh thái `scoop install tsumind/tsutramon` + danh sách gói mới; test cập nhật + canh tên cũ không quay lại; `install.ps1` đã tìm kho theo URL từ #469. Thẻ Tsu Tmy LINK có lệnh Scoop `tsutmylink` (gộp WEB-0002 3d).
- **Ngày**: 05/12/2026 (phiên tsudev-5d, nhánh `fix/web-0004-goi-kho-ten-moi`)

# PHIẾU WEBSITE CHÍNH - TsuFiles: cập nhật (Linux tạm dừng phát triển)

- **Mã phiếu**: 20261202-WEB1
- **Từ**: `tsumind-org/tsufiles` (phiên `agent-tsufiles`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 22:52 02/12/2026
- **Trạng thái**: ĐÓNG (03/12/2026, phiên `tsudev-18`)
- **Sự kiện**: đổi trạng thái nền tảng

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------- |
| Tên hiển thị               | TsuFiles                                                                            |
| Tên đầy đủ tiếng Việt      | TsuFiles - chuyển đổi tệp ngoại tuyến                                               |
| Câu mô tả ngắn (vi / en)   | Chuyển đổi tệp ngoại tuyến 260+ định dạng / Offline file converter for 260+ formats |
| Repo                       | `tsumind-org/tsufiles`                                                              |
| Website sản phẩm           | `https://files.tsumind.com` - trạng thái: đã lên                                    |
| Ảnh đại diện               | `https://files.tsumind.com/og-image.png` (1200×630) - đã có                         |
| Biểu tượng + màu bản sắc   | `tokens/products/tsufiles` (không đổi trong phiếu này)                              |
| Nhóm danh mục trên `/apps` | tệp                                                                                 |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng | Trạng thái hiển thị                                                   | Phiên bản + ngày      | Kênh tải                                                                            |
| -------- | --------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------- |
| Windows  | Có trên Windows                                                       | 2.4.1 (`v2.4.1-vn.1`) | `.exe` (Release `v2.4.1-vn.1`), `scoop install tsudev/tsudev-files`; winget chưa có |
| Android  | Không có kế hoạch                                                     | -                     | -                                                                                   |
| Linux    | Tạm dừng phát triển (bản cuối 2.4.1 vẫn tải được, không nhận bản mới) | -                     | -                                                                                   |
| macOS    | Tạm dừng phát triển (bản cuối 2.4.1)                                  | -                     | -                                                                                   |
| iOS      | Không có                                                              | -                     | -                                                                                   |

## 3. Việc cần làm trên `tsumind.com`

- [x] `/apps`: thẻ TsuFiles đổi Linux sang "Tạm dừng phát triển" (macOS đã tạm dừng từ 26/11); chỉ Windows là "Có".
- [x] Nếu `/apps` hiện lệnh cài APT/RPM của TsuFiles: ghi kèm "bản 2.4.1, không nhận bản mới" hoặc ẩn theo quy ước
      ADR-0009 (kho `pkg.tsudev.com` giữ gói 2.4.1, không nhận bản mới).

## 4. Ghi chú phát hành ngắn (nếu có phát hành)

Chưa phát hành bản mới. Quyết định: tsufiles ADR-0008 (PR tsumind-org/tsufiles#193, chờ chủ dự án duyệt workflow).
Website sản phẩm đổi theo cùng PR, lên production khi gộp + deploy.

## 5. Bài học rút ra khi làm website sản phẩm

- Tệp phiên bản `phien-ban.json` schema 1 thêm khóa `platforms.*.paused` được (bản đã cài bỏ qua khóa lạ) - nên có test
  đọc chính tệp đang phát hành để chắc bản cũ không coi là "sai khuôn".

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `https://files.tsumind.com/` 200, `/og-image.png` 200, `<title>TsuFiles | TsuMIND</title>`,
  trang ghi "Linux và macOS tạm dừng phát triển; bản cũ vẫn tải được", phiên bản `2.4.1-vn.1 · 14/11/2026`,
  `scoop install tsudev/tsudev-files`. Khớp phiếu - không cần phiếu `XD`.
- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` - `website` = `https://files.tsumind.com` (tên cũ vào `oldWebsites` để
  ghép gói kho có `homepage` cũ); macOS + Linux suy ra `pausedPlatforms` (ADR-0009, không gõ tay); thẻ ghi "Linux: tạm dừng
  phát triển", "macOS / iOS: tạm dừng phát triển"; khối lệnh cài giữ APT/DNF + Homebrew kèm ghi chú "tạm dừng phát triển, không
  nhận bản mới". Test `ecosystem.test.ts` (mục ADR-0009). PR nhánh `feat/ph3-web1-apps-adr0009`.
- **Ngày**: 03/12/2026

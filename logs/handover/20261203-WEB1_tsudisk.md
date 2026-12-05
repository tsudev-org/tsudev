# PHIẾU WEBSITE CHÍNH - TsuDisk: cập nhật (website lên tên miền mới disk.tsumind.com)

- **Mã phiếu**: 20261203-WEB1
- **Từ**: `tsumind-org/tsudisk` (phiên `tsudisk-83`, agent-tsudisk) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 02:30 03/12/2026
- **Trạng thái**: ĐÓNG (03/12/2026, website chính)
- **Sự kiện**: đổi thông tin (URL website sản phẩm)

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị               | TsuDisk                                                                                                                                                 |
| Tên đầy đủ tiếng Việt      | TsuDisk - quản lý phân vùng ổ cứng Windows an toàn                                                                                                      |
| Câu mô tả ngắn (vi / en)   | Quản lý phân vùng ổ cứng Windows an toàn trước hết: phân tích vùng trống, xem trước kế hoạch, mở rộng ổ. / Safety-first Windows disk partition manager. |
| Repo                       | `tsumind-org/tsudisk`                                                                                                                                   |
| Website sản phẩm           | `https://disk.tsumind.com` - trạng thái: **đã lên** 03/12/2026 (200, nội dung trùng `disk.tsudev.com`; host cũ vẫn chạy song song tới TM11)             |
| Ảnh đại diện               | `https://disk.tsumind.com/og-image.png` - đã có (từ trước)                                                                                              |
| Biểu tượng + màu bản sắc   | `tokens/products/disk`                                                                                                                                  |
| Nhóm danh mục trên `/apps` | công cụ hệ thống                                                                                                                                        |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị                       | Phiên bản + ngày        | Kênh tải                                                                                                          |
| ----------------- | ----------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Windows           | Có trên Windows                           | 26.11.2702 (26/11/2026) | `.exe` portable (GitHub Release `tsumind-org/tsudisk`), `scoop install tsudev/tsudisk`; winget đang chờ moderator |
| Android           | Không áp dụng (công cụ phân vùng Windows) | -                       | -                                                                                                                 |
| Linux, macOS, iOS | Tạm dừng phát triển                       | -                       | -                                                                                                                 |

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ TsuDisk trên `/apps`: đổi liên kết website `https://disk.tsudev.com` → `https://disk.tsumind.com`.
- [x] Không đổi gì khác (phiên bản, lệnh cài giữ nguyên). Lệnh Scoop/winget mới theo TM7 B10 sẽ báo bằng phiếu WEB sau.

## 4. Ghi chú phát hành ngắn (nếu có phát hành)

Không có phát hành mới.

## 5. Bài học rút ra khi làm website sản phẩm

- Worker có `routes` thì `wrangler deploy` đồng bộ đè custom domain: khai đủ host cũ + mới trong cùng cấu hình, không gắn qua dashboard
  rồi deploy từ cấu hình thiếu (đã làm đúng, hai host 200).
- Dùng `wrangler` trong script bash thì knip báo `wrangler` thừa ⇒ khai `ignoreDependencies` trong `knip.json`.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `disk.tsumind.com` 200, `disk.tsudev.com` vẫn 200 (đo 03/12/2026).
- **Đã cập nhật**: `ecosystem.ts` mục `disk`: `website` = `https://disk.tsumind.com`, `oldWebsites` = tên cũ (nhánh `feat/web2-tsudisk`).
- **Ngày**: 03/12/2026

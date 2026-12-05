# PHIẾU WEBSITE CHÍNH - TsuDisk: cập nhật (trạng thái nền tảng + lệnh cài Scoop)

- **Mã phiếu**: 20261203-WEB2
- **Từ**: `tsumind-org/tsudisk` (phiên 22, agent-tsudisk) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 11:05 03/12/2026
- **Trạng thái**: ĐÓNG (03/12/2026, website chính)
- **Sự kiện**: đổi trạng thái nền tảng (+ lệnh cài)

## 1. Thông tin sản phẩm

Không đổi so với phiếu `20261203-WEB1` (tên, mô tả, `https://disk.tsumind.com`, `og-image.png`, `tokens/products/disk`, công cụ hệ thống).

## 2. Nền tảng và tải về (ADR-0009) - đã lên `disk.tsumind.com` (deploy-2026.12.03.2, commit `e28a44a`)

| Nền tảng             | Trạng thái hiển thị                                                   | Phiên bản + ngày        | Kênh tải                                                                                                                                                                                        |
| -------------------- | --------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows 10, 11 (x64) | Có trên Windows                                                       | 26.11.2702 (26/11/2026) | `.exe` (GitHub Release `tsumind-org/tsudisk`); `scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket` + `scoop install tsumind/tsudisk`; winget: chờ moderator (chưa hiện lệnh) |
| Linux, macOS         | Tạm dừng phát triển                                                   | -                       | -                                                                                                                                                                                               |
| Android, iOS         | Không áp dụng (điện thoại không cho ứng dụng quản lý phân vùng ổ đĩa) | -                       | -                                                                                                                                                                                               |

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ TsuDisk trên `/apps`: trạng thái nền tảng như bảng mục 2 (tách "Android, iOS: không áp dụng" khỏi "Linux, macOS: tạm dừng").
- [x] Nếu `/apps` hiện lệnh Scoop: đổi `scoop install tsudev/tsudisk` → `scoop install tsumind/tsudisk` (tên kho cục bộ; cùng kho
      `tsumind-org/scoop-bucket`, người đã thêm kho tên `tsudev` vẫn cập nhật bình thường).

## 4. Ghi chú phát hành ngắn

Không có phát hành mới.

## 5. Bài học rút ra khi làm website sản phẩm

- Cổng chỉ cho một script cùng nguồn (CSP `script-src 'self'`) ⇒ nút "Sao chép" lệnh cài gộp vào `theme.js`, nút ẩn sẵn và chỉ hiện khi
  có Clipboard API; không JS vẫn đọc/chọn được lệnh trong `<pre>`.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `disk.tsumind.com` 200 (03/12/2026); gói Scoop `tsudisk` có trong catalog bucket.
- **Đã cập nhật**: (1) trường mới `otherPlatforms` (`ecosystem.ts`, `PlatformRow.tsx`): thẻ TsuDisk hiện "Windows · Linux, macOS: tạm dừng
  phát triển · Android, iOS: không áp dụng" (lý do ở `title`), test canh `tạm dừng` chỉ cho nền tảng ADR-0009; (2) tên kho Scoop cục bộ
  `tsumind` cho MỌI app ở `/apps` (lệnh từng thẻ, lệnh gộp, mục hướng dẫn), `install.ps1` dùng tiếp kho tên `tsudev` nếu máy đã có;
  phiếu `20261203-HD5` gửi bộ quy ước sửa PACKAGING.md. Nhánh `feat/web2-tsudisk`.
- **Ngày**: 03/12/2026

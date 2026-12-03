# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: dựng mới

- **Mã phiếu**: 20261203-WEB1
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 19:55 03/12/2026
- **Trạng thái**: HOÀN THÀNH - tiếp ở phiếu `20261203-WEB2` (ra mắt, PR #479)
- **Sự kiện**: dựng mới (chưa lên tên miền riêng - chờ DNS, phiếu `20261203-HD8` ở bộ quy ước; sẽ gửi phiếu "ra mắt" khi trả 200)

## 1. Thông tin sản phẩm

| Trường                     | Giá trị                                                                                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị               | Tsu Tmy LINK                                                                                                                                                          |
| Tên đầy đủ tiếng Việt      | Tsu Tmy LINK - bàn làm việc số cho cán bộ xã, phường                                                                                                                  |
| Câu mô tả ngắn (vi / en)   | Mọi hệ thống, văn bản và hạn xử lý trên một bàn làm việc; dữ liệu chỉ ở trên máy. / Every system, document and deadline on one desk; your data stays on your devices. |
| Repo                       | `TsuTmyLINK/tsutmylink` (công khai; tổ chức riêng, không thuộc `tsumind-org`)                                                                                         |
| Website sản phẩm           | `https://tmylink.tsumind.com` - trạng thái: **đang dựng** (Cloudflare Pages dự án `tsutmylink`, chờ DNS)                                                              |
| Ảnh đại diện               | `https://tmylink.tsumind.com/og-image.png` (1200×630) - đã có trong bản dựng                                                                                          |
| Biểu tượng + màu bản sắc   | `tokens/products/tmylink` **chưa có** (phiếu HD8); dấu tạm `site/public/brand/tmylink-mark.svg`                                                                       |
| Nhóm danh mục trên `/apps` | văn phòng / công việc                                                                                                                                                 |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày | Kênh tải                               |
| ----------------- | ------------------- | ---------------- | -------------------------------------- |
| Windows           | Sắp có              | - (Phase P8)     | chưa có - không đăng lệnh winget/scoop |
| Android           | Sắp có              | - (Phase P9)     | chưa có                                |
| Linux, macOS, iOS | Tạm dừng phát triển | -                | -                                      |

## 3. Việc cần làm trên `tsumind.com`

- [ ] Khi tên miền riêng trả 200 (phiếu "ra mắt" sau): thêm thẻ Tsu Tmy LINK vào `/apps`, trạng thái "Sắp có" cho Windows/Android.
- [ ] Trước đó: chỉ ghi nhận, chưa đăng thẻ (website chưa truy cập được qua tên miền riêng).

## 4. Ghi chú phát hành ngắn

Chưa có bản phát hành.

## 5. Bài học rút ra khi làm website sản phẩm

- Ảnh màn hình "thật với dữ liệu giả" lấy rẻ nhất từ chính widget test Flutter (cùng phông golden, mật độ 2) rồi nén AVIF/WebP
  bằng sharp - không cần chạy app trên máy thật.
- `animation-timeline: view()` trong `@supports` + `prefers-reduced-motion` cho hiệu ứng cuộn mà không cần JS (CSP giữ `script-src 'self'`).
- wrangler 4.169 `pages project create` ủy quyền sang Workers: token chỉ `Pages · Edit` phải dùng `--force` một lần khi tạo dự án.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: chưa - `tmylink.tsumind.com` chưa có DNS (đúng phiếu: chỉ ghi nhận)
- **Đã cập nhật**: chưa đăng thẻ vào `/apps` (`packages/ui/src/lib/ecosystem.ts`) theo mục 3; chờ phiếu "ra mắt" khi tên miền trả 200.
  Lưu ý khi đăng: repo ở tổ chức `TsuTmyLINK` (không thuộc `tsumind-org`) ⇒ `npm run eco:contributors` phải đọc được repo đó; chưa có
  `tokens/products/tmylink` ⇒ thẻ không có dải màu sản phẩm (không đoán màu)
- **Ngày**: 03/12/2026 - đóng: phiếu "ra mắt" `20261203-WEB2` tới cùng ngày, thẻ thêm ở PR #479

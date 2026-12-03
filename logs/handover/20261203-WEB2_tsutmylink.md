# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: ra mắt

- **Mã phiếu**: 20261203-WEB2
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 21:10 03/12/2026
- **Trạng thái**: ĐANG XỬ LÝ (thẻ ở nhánh `feat/web2-tsutmylink`, chờ gộp + deploy `tsumind.com`)
- **Sự kiện**: ra mắt website (tiếp phiếu WEB1)

## 1. Thông tin sản phẩm

| Trường                     | Giá trị                                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tên hiển thị               | Tsu Tmy LINK                                                                                                                                                                                     |
| Tên đầy đủ tiếng Việt      | Tsu Tmy LINK - bàn làm việc số cho cán bộ xã, phường                                                                                                                                             |
| Câu mô tả ngắn (vi / en)   | Mọi hệ thống, văn bản và hạn xử lý trên một bàn làm việc; dữ liệu chỉ ở trên máy. / Every system, document and deadline on one desk; your data stays on your devices.                            |
| Repo                       | `TsuTmyLINK/tsutmylink` - **công khai** (tổ chức `TsuTmyLINK`, ngoài `tsumind-org`); `eco:contributors` đọc được qua API công khai                                                               |
| Website sản phẩm           | `https://tmylink.tsumind.com` - trạng thái: **đã lên** (200, kiểm 21:05 03/12/2026; bản tiếng Anh `/en/`)                                                                                        |
| Ảnh đại diện               | `https://tmylink.tsumind.com/og-image.png` (1200×630) - 200                                                                                                                                      |
| Biểu tượng + màu bản sắc   | `tokens/products/tmylink` (đồng thau trầm, PR tsumind-standards #225, chờ v13.13.0); website sẽ gắn `data-product` sau khi sync. Dấu tạm `https://tmylink.tsumind.com/brand/tmylink-mark-64.png` |
| Nhóm danh mục trên `/apps` | văn phòng / công việc                                                                                                                                                                            |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày | Kênh tải                               |
| ----------------- | ------------------- | ---------------- | -------------------------------------- |
| Windows           | Sắp có              | - (Phase P8)     | chưa có - không đăng lệnh winget/scoop |
| Android           | Sắp có              | - (Phase P9)     | chưa có                                |
| Linux, macOS, iOS | Tạm dừng phát triển | -                | -                                      |

## 3. Việc cần làm trên `tsumind.com`

- [ ] Thêm thẻ Tsu Tmy LINK vào `/apps`: liên kết `https://tmylink.tsumind.com`, trạng thái Windows/Android "Sắp có", Linux/macOS/iOS "Tạm dừng phát triển".
- [ ] Không đăng nút tải hay lệnh cài (chưa có bản phát hành).

## 4. Ghi chú phát hành ngắn

Chưa có bản phát hành app; chỉ ra mắt website giới thiệu.

## 5. Bài học rút ra khi làm website sản phẩm

- Video demo quay từ widget test Flutter: chụp khung bằng `captureImage` mỗi `pump(100 ms)` + ghi mốc phụ đề theo số khung ⇒ ffmpeg ra
  WebM AV1 (libsvtav1) + MP4 H.264 + WebVTT; 100-215 KB mỗi video 10 giây ở 1366×768 - không cần quay màn hình thật.
- Component Astro kiểm tệp tồn tại lúc dựng: dùng `process.cwd()`, KHÔNG `import.meta.url` (trỏ vào chunk tạm của Vite ⇒ luôn "không có").
- `<video>` có ảnh `loading="lazy"` làm phần dự phòng bên trong: ảnh đó không bao giờ tải ⇒ dùng liên kết chữ.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: 21:3x 03/12/2026 - `https://tmylink.tsumind.com/` 200, `/en/` 200, `og-image.png` 200,
  `brand/tmylink-mark-64.png` 200; tiêu đề "Tsu Tmy LINK | TsuMIND". Repo `TsuTmyLINK/tsutmylink` công khai, không fork; tài khoản
  `tsumind-tsudev` là admin tổ chức `TsuTmyLINK` (đã kiểm trước khi cho repo ngoài `tsumind-org` vào danh bạ).
- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` thêm `tmylink`: danh mục "Tiện ích" (chưa có nhóm "văn phòng / công việc"),
  không nút tải/lệnh cài, website `tmylink.tsumind.com`, nhãn OPEN theo bản chụp GitHub. Trạng thái nền tảng MỚI `soon` ("Sắp có", test
  canh không che nền tảng ADR-0009 đang dừng): "Windows, Android: sắp có", "Linux, macOS, iOS: tạm dừng phát triển".
  `scripts/eco-contributors.js` + test: cho thêm ĐÚNG repo `TsuTmyLINK/tsutmylink` (`EXTRA_REPOS`, không mở cả tổ chức).
  Logo: ô màu đồng thau trầm + glyph liên kết - dấu tạm 64px quá nhỏ cho logo 128px; khi có `tokens/products/tmylink` + logo gốc ≥ 256px
  thì gửi phiếu WEB "đổi ảnh" để thay. Phiếu WEB1 đóng cùng phiếu này.
- **Cần phiên gửi xác nhận**: GitHub đếm 1 người đóng góp ngoài là `Tmy156` (thành viên tổ chức `TsuTmyLINK`, không có trong sổ tài khoản
  máy). Nếu đó là tài khoản của chủ dự án ⇒ báo để thêm vào `OWNER_LOGINS` (thẻ sẽ ghi "Tự phát triển"). Trường `homepage` của repo đang là
  `http://xanuicam.vn/` - nên đổi thành `https://tmylink.tsumind.com`.
- **Ngày**: 03/12/2026

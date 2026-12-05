# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: cập nhật (logo riêng)

- **Mã phiếu**: WEB-0008
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 19:10 05/12/2026
- **Trạng thái**: ĐÓNG (05/12/2026, phiên tsudev)
- **Sự kiện**: đổi thông tin (logo sản phẩm - BRAND_ASSETS mục 15.6)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Tên hiển thị     | Tsu Tmy LINK (không đổi)                                                                          |
| Repo             | `TsuTmyLINK/tsutmylink` (công khai)                                                               |
| Website sản phẩm | `https://tmylink.tsumind.com` - đã lên                                                            |
| Ảnh đại diện     | `https://tmylink.tsumind.com/og-image.png` (1200×630) - chụp lại với logo mới                     |
| Biểu tượng       | **logo riêng** do chủ dự án giao 05/12/2026: dải lụa xanh dương + vàng kim trên ô xanh đen bo góc |
| Màu bản sắc      | không đổi trong phiếu này (MAU-0001 làm riêng)                                                    |

## 2. Nền tảng và tải về

Không đổi (Windows `v26.12.0401` đã công bố; Android sắp có; Linux/macOS/iOS tạm dừng).

## 3. Việc cần làm trên `tsumind.com`

Bộ logo nằm ở nhánh `br-0001/bo-nhan-dien` (PR sắp mở); URL công khai chỉ có sau khi PR gộp `main` và website deploy - kiểm 200 trước khi lấy.

- [x] Thẻ Tsu Tmy LINK trên `/apps` dùng logo mới thay dấu tạm (nét đồng thau, 6 nút). Nguồn:
  - ảnh gốc (nguồn sự thật cho `build-vector-marks.js`/`build-eco-icons.js`):
    `https://raw.githubusercontent.com/TsuTmyLINK/tsutmylink/main/assets/brand/source/logo-tsutmylink.png`,
    SHA-256 `ead34e0bf116d388186635d0ff5b1fa890a88f0c959a7c09beb32306dabd1448`, 1024×1024, nền trắng, ô 516 px ở giữa (toạ độ 254,254);
  - dấu nền trong suốt: `https://tmylink.tsumind.com/brand/tmylink-mark-{32,64,128}.{avif,webp,png}`;
  - icon ô (PWA): `https://tmylink.tsumind.com/android-chrome-{192,512}x{192,512}.png`.
- [x] **Không vector hoá**: logo minh hoạ (chuyển sắc, bóng khối) - vtracer cho SVG 85 KB sau SVGO, bệt màu, viền tối quanh nét vàng
      (bằng chứng `assets/brand/bang-chung/raster-vs-vtracer.webp` trong repo sản phẩm) ⇒ ngoại lệ 15.4, dùng raster.
- [x] Không đổi tên, tagline, trạng thái nền tảng.

## 4. Ghi chú phát hành ngắn

Không có phát hành; logo mới vào app ở bản Windows kế tiếp.

## 5. Bài học rút ra khi làm website sản phẩm

- Logo vẽ trên ô nền **chuyển sắc**: khoá màu theo một màu nền cố định để sót mảng; nội suy màu nền theo hàng (trên → dưới) rồi tính
  khoảng cách màu tới nền nội suy cho alpha sạch. Tiêu chí độ sáng (`max(r,g,b)`) làm mảng xanh đậm của logo thành bán trong suốt.
- Test golden Flutter: `Image.asset` giải mã bất đồng bộ thật ⇒ ảnh trống trong golden; `tester.runAsync(() => precacheImage(...))`
  trước `pumpAndSettle`.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `https://tmylink.tsumind.com/brand/tmylink-mark-128.png` 200, ảnh gốc raw trên `main` 200
  (05/12/2026). Xem thử dấu nền trong suốt trên nền `#0A0A0A` và `#F8FAFC`: đọc rõ cả hai ⇒ dùng dấu (không dùng ô PWA).
- **Đã cập nhật**: `packages/brand/build-eco-icons.js` thêm nguồn `tmylink` (as-is, raster - không vector hoá theo 15.4) ⇒
  `apps/frontend-main/public/eco/tmylink.webp` (12,5 kB, SHA-256 nguồn `8008d60e…`); `ecosystem.ts` thêm `logo`. Tên, tagline, nền tảng giữ nguyên.
- **Ngày**: 05/12/2026

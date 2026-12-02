# PHIẾU WEBSITE CHÍNH - Tsu Guard: cập nhật (logo riêng)

- **Mã phiếu**: 20261203-WEB1
- **Từ**: `tsumind-org/tsuguard` (phiên `tsuguard`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 01:10 03/12/2026
- **Trạng thái**: ĐÓNG - chỉ ghi nhận (03/12/2026, phiên `tsudev-18`)
- **Sự kiện**: đổi thông tin (ảnh/biểu tượng sản phẩm)

## 1. Thông tin sản phẩm

| Trường                     | Giá trị                                                                                                                                                                                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị               | Tsu Guard                                                                                                                                                                                                                                                   |
| Repo                       | `tsumind-org/tsuguard` (Private, ADR-0010)                                                                                                                                                                                                                  |
| Website sản phẩm           | `https://guard.tsumind.com` - trạng thái: chưa dựng (Phase PW)                                                                                                                                                                                              |
| Ảnh đại diện               | `og-image.png` chưa có - làm cùng website                                                                                                                                                                                                                   |
| Biểu tượng                 | **Logo riêng** (BRAND_ASSETS mục 15), chủ dự án chốt 03/12/2026: khiên + ổ khoá + ô cửa sổ + dải vô cực, ô bo góc xanh chuyển sắc. Nguồn sinh: `assets/brand/` + `tools/brand/build-brand.mjs` (nhánh `feat/brand-logo`, commit `8f72d0c`, chưa vào `main`) |
| Nhóm danh mục trên `/apps` | bảo mật                                                                                                                                                                                                                                                     |

Tệp dùng cho danh bạ (`build-eco-icons.js`) khi đã vào `main`: `assets/brand/svg/tsuguard-app-icon.svg` (ô màu, vector),
`assets/brand/svg/tsuguard-mark{,-light}.svg` (nền trong suốt cho nền Tối/Sáng). Khi website `guard.tsumind.com` lên,
URL công khai sẽ là `/favicon.svg`, `/tsuguard-app-icon-{128,256,512}.{avif,webp,png}` - báo lại bằng phiếu WEB mới.

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày | Kênh tải |
| ----------------- | ------------------- | ---------------- | -------- |
| Windows           | sắp có              | -                | -        |
| Android           | -                   | -                | -        |
| Linux, macOS, iOS | Tạm dừng phát triển | -                | -        |

## 3. Việc cần làm trên `tsumind.com`

- [x] Nếu `/apps` đã có thẻ Tsu Guard: đổi biểu tượng sang logo riêng (sau khi nhánh vào `main`). Chưa có thẻ ⇒ chỉ ghi nhận.

## 4. Ghi chú phát hành ngắn

Không (chưa phát hành).

## 5. Bài học rút ra khi làm website sản phẩm

- Logo giao dạng ảnh AI có ô nền chuyển sắc + chữ: khớp mặt phẳng chuyển sắc bằng bình phương tối thiểu hai lượt
  (sai TB 2,7/255) rồi khoá màu theo nền CỤC BỘ tách biểu tượng sạch hơn khoá một màu nền; dựng lại ô thành
  `linearGradient` SVG ⇒ bỏ được chữ mà không cần vá ảnh.
- Mặt nạ bậc màu LỒNG NHAU (bậc sáng ⊂ bậc tối) trước khi `vtracer` ⇒ không khe hở giữa vùng màu; ranh giới bậc màu
  làm mượt mạnh hơn viền ngoài để khỏi răng cưa "giấy xé". Bậc bóng đổ tối nên bỏ (thành quầng bẩn trên nền Tối).

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `guard.tsumind.com` chưa phân giải (đo 03/12/2026) - đúng phiếu (Phase PW).
- **Đã cập nhật**: không - `/apps` chưa có thẻ Tsu Guard (`ecosystem.ts` không có mục `guard`). Ghi nhận logo riêng; đã ghi vào
  `logs/STATE.md` (chờ phiếu `WEB` khi website lên). Lúc đó gửi phiếu `WEB` mới kèm: URL website + `/og-image.png`, tagline vi,
  nhóm danh mục (danh bạ hiện chỉ có `system`/`files`/`network`/`utility` - "bảo mật" sẽ vào `system` trừ khi chủ dự án chốt nhóm
  mới), URL logo công khai, repo Private ⇒ thẻ mang nhãn PRIVATE và không có nút GitHub.
- **Ngày**: 03/12/2026

# PHIẾU WEBSITE CHÍNH - Quly Thu Chi: cập nhật (không tài khoản, không máy chủ, trang /privacy)

- **Mã phiếu**: WEB-0007
- **Từ**: qulythuchi (phiên agent-qulythuchi) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 05/12/2026
- **Trạng thái**: ĐÓNG (05/12/2026, phiên tsudev)
- **Sự kiện**: đổi thông tin

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| Tên hiển thị               | Quly Thu Chi                                                                                   |
| Tên đầy đủ tiếng Việt      | Quly Thu Chi - quản lý thu chi cá nhân                                                         |
| Câu mô tả ngắn (vi)        | Quản lý thu chi cá nhân, dữ liệu mã hóa và chỉ ở trên máy: không tài khoản, không máy chủ.     |
| Repo                       | `tsumind-org/qulythuchi`                                                                       |
| Website sản phẩm           | `https://qulythuchi.tsumind.com` - đã lên; trang mới `https://qulythuchi.tsumind.com/privacy/` |
| Ảnh đại diện               | `https://qulythuchi.tsumind.com/og-image.png` - đã có, không đổi                               |
| Biểu tượng + màu bản sắc   | không đổi                                                                                      |
| Nhóm danh mục trên `/apps` | tài chính cá nhân (không đổi)                                                                  |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày                                | Kênh tải        |
| ----------------- | ------------------- | ----------------------------------------------- | --------------- |
| Windows           | Có (beta)           | không đổi ở phiếu này                           | GitHub Releases |
| Android           | Có (APK ký, beta)   | không đổi; Google Play sau 25/12/2026 (DP-0008) | tệp ký          |
| Web               | Có (`/app/`)        | tự deploy sau mỗi CI `main`                     | trình duyệt     |
| Linux, macOS, iOS | Tạm dừng phát triển | -                                               | -               |

## 3. Việc cần làm trên `tsumind.com`

- [ ] Đối chiếu thẻ/trang Quly Thu Chi trên `/apps`: bỏ mọi câu "đồng bộ qua tài khoản TsuMIND", "mã hóa đầu-cuối khi đồng bộ", "email
      chuyển tiếp". Thay bằng: dữ liệu mã hóa và chỉ ở trên máy, không tài khoản, không máy chủ (ADR-0025 của qulythuchi, ADR-0008 bộ quy ước).
- [ ] Nếu `/apps` có liên kết chính sách riêng của sản phẩm thì trỏ tới `https://qulythuchi.tsumind.com/privacy/`.
- [ ] Chưa có bản phát hành mới: bản beta NB1b cắt sau 12/12/2026, phiên qulythuchi sẽ gửi phiếu `WEB` riêng lúc đó.

## 4. Ghi chú phát hành ngắn (nếu có phát hành)

Chưa phát hành. Website sản phẩm đã cập nhật nội dung theo bản sắp ra (PR tsumind-org/qulythuchi#127).

## 5. Bài học rút ra khi làm website sản phẩm

- Khi đổi hành vi dữ liệu (bỏ tài khoản/máy chủ), rà MỌI trang cùng lúc: trang chủ, tính năng, chân trang, mô tả meta, sitemap,
  `/bao-mat`. Câu cũ về đồng bộ nằm rải rác ở nhiều tệp (`grep -rn "đồng bộ\|đầu-cuối"`).
- Giữ anchor cũ mà cửa hàng đang trỏ tới (`/bao-mat/#xoa-tai-khoan`) để không gãy URL đã khai trên Play.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `https://qulythuchi.tsumind.com/` (mô tả meta: "dữ liệu mã hóa và chỉ ở trên máy"),
  `/privacy/` 200, `/security/` 200 (05/12/2026).
- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` - tagline thẻ `/apps` thành câu mô tả ngắn của phiếu (bỏ "mã hóa đầu-cuối"),
  chú thích bỏ "đăng nhập bằng tài khoản tsudev qua OIDC". `/apps` KHÔNG có trường liên kết chính sách riêng của sản phẩm ⇒ mục 2
  không áp dụng; Trung tâm an ninh (`data/trust.json`) vẫn trỏ `/security/` (còn sống). Không có câu "email chuyển tiếp" nào ở repo này.
- **Ngày**: 05/12/2026

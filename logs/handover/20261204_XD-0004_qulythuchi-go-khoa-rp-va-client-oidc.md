# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - XD1: gỡ khoá công khai RP + chuẩn bị ngừng client OIDC `qulythuchi` (ADR-0008)

- **Mã phiếu**: XD-0004

- **Từ**: `tsumind-org/qulythuchi` (phiên `qulythuchi-d2`) - **Đến**: `tsumind-org/tsumind` (`~/projects/tsudev`, IdP + Neon)
- **Thời điểm**: 04/12/2026 - **Trạng thái**: ĐÓNG - **Ưu tiên**: cao (phiếu xoay khoá XK-0002 của qulythuchi, khoá coi như đã lộ)

## 1. Bối cảnh

- Khoá riêng JWK RP của qulythuchi (kênh quyền lợi Pro, ADR-0016) coi như đã lộ (WSL thời `infatica_agent.exe`).
- Chủ dự án chốt 04/12/2026: qulythuchi **bỏ máy chủ hoàn toàn** theo ADR-0008 (không đăng nhập, không quyền lợi qua máy chủ,
  Pro chuyển sang `.tsulic`/Play). ⇒ chọn đường "gỡ" thay vì xoay.
- qulythuchi ĐÃ làm 04/12: xoá secret Worker `RP_PRIVATE_JWK` (Worker `qulythuchi` không còn ký được client assertion), huỷ tệp
  khoá riêng cục bộ (`shred`). `/api/v1/me/entitlements` trả `status: unknown` (gate `PRO_ENFORCE` tắt nên không ảnh hưởng đồng bộ).

## 2. Việc cần phiên tsumind làm

- [x] Neon tsudev: `UPDATE "OAuthClient" SET "rpPublicJwk" = NULL WHERE id = 'qulythuchi';` (thu hồi phía bên nhận - mọi assertion ký
      bằng khoá cũ bị từ chối). Kiểm: truy vấn lại cột trả NULL.
- [x] Ghi nhận: client OIDC `qulythuchi` sẽ NGỪNG ở bản phát hành kế tiếp của app (Phase NB1 trong `qulythuchi/docs/PLAN.md`). CHƯA xoá
      client - app đã cài còn đăng nhập/đồng bộ tới khi máy chủ qulythuchi đóng theo lịch báo trước (Luật 91/2025). qulythuchi sẽ gửi
      phiếu kế khi đóng.
- [x] Người đã mua Pro theo tài khoản cho qulythuchi (nếu có) ⇒ báo chủ dự án cấp `.tsulic` (NB1R mục 3).

## 3. Bài học rút ra

- Kênh RP lưu đúng MỘT khoá công khai (cột `rpPublicJwk`), không phải JWKS ⇒ không xoay chồng được (khoá mới/cũ song song). Kênh RP
  mới (nếu còn) nên dùng JWKS nhiều `kid`.

## 4. Kết quả (phiên nhận điền)

- **Đã làm**: `UPDATE "OAuthClient" SET "rpPublicJwk" = NULL WHERE id = 'qulythuchi'` trên Neon production (một giao dịch, cùng lần với client còn lại); truy vấn lại: cột NULL. Client OIDC `qulythuchi` GIỮ, chờ phiếu đóng máy chủ. Bảng `Entitlement` chỉ có 1 dòng (nguồn `play`, tài khoản OWNER của chủ dự án) ⇒ không có khách mua Pro theo tài khoản, không cần cấp `.tsulic`.
- **Ngày**: 05/12/2026 (phiên tsudev-5d)

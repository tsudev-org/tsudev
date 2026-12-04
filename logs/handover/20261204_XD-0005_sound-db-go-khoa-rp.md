# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - gỡ khoá công khai RP của client OIDC `sounddb` (ADR-0008, XK-0003)

- **Mã phiếu**: XD-0005
- **Từ**: `tsumind-org/sound-db` (Phase S8) - **Đến**: `tsumind-org/tsumind` (`~/projects/tsudev`, IdP + Neon)
- **Thời điểm**: 04/12/2026 - **Trạng thái**: ĐÓNG - **Ưu tiên**: cao (phiếu xoay khoá XK-0003 của sound-db, khoá coi như đã lộ)

## 1. Bối cảnh

- Khoá riêng JWK RP của sound-db (kênh quyền lợi Pro `private_key_jwt`) coi như đã lộ (WSL thời `infatica_agent.exe`).
- Phase S8 (PR sound-db #89, ADR-0010 của sound-db, phiếu HD-0013): quyền lợi Pro chuyển sang `.tsulic` + Play Billing trên thiết bị;
  app KHÔNG còn đăng nhập. Máy chủ sound-db đã gỡ mã kênh RP, `/api/v1/me/entitlements`, bảng `entitlements` (deploy đang chờ duyệt).
- sound-db ĐÃ làm 04/12: xoá secret Worker `RP_PRIVATE_JWK` (Worker `sound-db` không còn ký được client assertion), huỷ tệp khoá
  riêng + công khai cục bộ (`shred`), không còn bản sao trên máy/ổ E.

## 2. Việc cần phiên tsumind làm

- [x] Neon tsudev: `UPDATE "OAuthClient" SET "rpPublicJwk" = NULL WHERE id = 'sounddb';` (thu hồi phía bên nhận). Kiểm: truy vấn lại cột trả NULL.
- [x] GIỮ client OIDC `sounddb` và hai redirect (`https://sound.tsudev.com/auth/callback`, `https://sounddb.tsudev.com/auth/callback`):
      web sound-db còn đăng nhập cho Bảng điều khiển (thiết bị, nhật ký, xuất/xoá tài khoản) tới phiếu NB1R. sound-db sẽ gửi phiếu kế khi bỏ.
- [x] Người đã mua Pro theo tài khoản cho sound-db (nếu có) ⇒ báo chủ dự án cấp `.tsulic` (NB1R mục 3).

## 3. Bài học rút ra

- Khoá bị coi là lộ mà kênh dùng nó sắp bỏ theo ADR ⇒ gỡ kênh + xoá khoá ở cả hai phía rẻ hơn xoay (cột `rpPublicJwk` chỉ giữ MỘT khoá,
  không xoay chồng được).

## 4. Kết quả (phiên nhận điền)

- **Đã làm**: `UPDATE "OAuthClient" SET "rpPublicJwk" = NULL WHERE id = 'sounddb'` trên Neon production (một giao dịch, cùng lần với client còn lại); truy vấn lại: cột NULL. Client OIDC `sounddb` + 2 redirect GIỮ, chờ phiếu NB1R. Bảng `Entitlement` chỉ có 1 dòng (nguồn `play`, tài khoản OWNER của chủ dự án) ⇒ không có khách mua Pro theo tài khoản, không cần cấp `.tsulic`.
- **Ngày**: 05/12/2026 (phiên tsudev-5d)

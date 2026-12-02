# PHIẾU BÀN GIAO 20261201-TM10M - Đồng bộ mã với thư gửi từ `@tsumind.com` (Render đã đổi)

- **Từ:** phiên `tsuswico` (01/12/2026, chủ dự án yêu cầu + cấp token Render tạm)
- **Tới:** phiên repo `tsudev`
- **Trạng thái:** ĐÓNG (03/12/2026, PR TM5b)
- **Liên quan:** TM10/TM56 (`20261130-TM56_*`), phiếu chủ TMD1 (tsumind-standards, mục Resend), `.standards/docs/EMAIL.md`.

## 1. Đã làm (hạ tầng, không sửa mã)

- Resend: domain `tsumind.com` verified (ap-northeast-1); DNS đã vào IaC (tsumind-infra#12).
- Khoá mới `tsumind-sending` (`sending_access`, chỉ `tsumind.com`) - bản ở `~/.config/tsumind/resend.env` (`RESEND_API_KEY`, 600).
- Render `tsudev-backend` (`srv-da0buctbedkc73ae1kmg`): `MAIL_FROM=TsuMIND <no-reply@tsumind.com>`, `MAIL_REPLY_TO=contact@tsumind.com`
  (có Email Routing), `RESEND_API_KEY` = khoá mới. Deploy `dep-dc74q459el5s73cdj5a0` live, `/health` 200.
- Giá trị cũ: `MAIL_FROM=tsudev <no-reply@tsudev.com>`, `MAIL_REPLY_TO=contact@tsudev.com`. Chủ dự án thử Quên mật khẩu: thư tới từ
  `TsuMIND <no-reply@tsumind.com>` (01/12/2026). Khoá Resend cũ `Produc-Render-tsudev-2` + token Render tạm đã thu hồi (401), tệp tạm đã shred.

## 2. Việc của repo tsudev

- [ ] `render.yaml` (~dòng 84): `MAIL_FROM` đang ghi cứng `tsudev <no-reply@tsudev.com>` ⇒ đổi `TsuMIND <no-reply@tsumind.com>`.
      Blueprint sync với giá trị cũ = gửi thư HỎNG (khoá mới không gửi được từ `tsudev.com`). Cân nhắc khai `MAIL_REPLY_TO`.
- [ ] `services/auth-service/src/mailer.ts` dòng 91/95: mặc định `no-reply@tsumind.com` / `contact@tsumind.com`; cập nhật test.
- [ ] `docs/deployment.md`, `docs/auth.md`: tài liệu biến thư.
- [ ] STATE/PLAN: dòng `MAIL_FROM production` (👤) ⇒ xong phần email. Liên kết trong thân thư (`NEXT_PUBLIC_MAIN_URL`,
      `tsudev.com/forgot-password`) vẫn `tsudev.com` - thuộc TM56, chưa đổi.

## 3. Kết quả xử lý (phiên tsudev điền)

- 03/12/2026 (phiên `tsudev-19`, PR TM5b): `render.yaml` `MAIL_FROM=TsuMIND <no-reply@tsumind.com>` + `MAIL_REPLY_TO=contact@tsumind.com`;
  `mailer.ts` mặc định `@tsumind.com`, link "đặt lại mật khẩu" trong thư cảnh báo theo `idUrl()` (`id.tsumind.com`);
  `docs/auth.md` bảng biến. Liên kết trong thư theo `NEXT_PUBLIC_MAIN_URL` = `https://tsumind.com` từ TM5b.

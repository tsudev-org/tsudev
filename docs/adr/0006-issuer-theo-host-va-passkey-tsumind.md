# ADR-0006: Issuer OIDC theo host và passkey sang `tsumind.com` (TM5)

- **Ngày**: 01/12/2026 (phiếu [`20261130-TM56`](../../logs/handover/20261130-TM56_tsumind-com-id-website-chuyen-huong.md),
  [`20261201-UIF1B`](../../logs/handover/20261201-UIF1B_tin-hieu-issuer-theo-host-cho-tsumind-ui-flutter.md))
- **Trạng thái**: **ĐÃ CHẤP NHẬN** (D-14/D-15 của chủ dự án; phương án kỹ thuật do agent chọn, chủ dự án duyệt kế hoạch 01/12/2026)
- **Sửa đổi**: ADR-0005 mục 2 ("issuer giữ `https://tsudev.com/oidc`") - nay là MỘT trong hai issuer tới TM11.

## Bối cảnh

D-15 chuyển mọi `*.tsudev.com` sang `*.tsumind.com`; `tsudev.com` chỉ còn 301. Nhưng app đã cài (desktop loopback,
Flutter, site RP) ghim issuer `https://tsudev.com/oidc`, JWKS và `htu` của `/api/me/entitlements`, và còn phải ĐĂNG NHẬP
MỚI được sau khi cắt. Passkey đã đăng ký buộc vào rpID `tsudev.com` - đổi rpID là mọi passkey cũ thành vô dụng.

## Quyết định

1. **Một auth-service, nhiều instance `oidc-provider`**, mỗi tên miền một issuer (`<gốc>/oidc`), khoá bằng host. Danh
   sách = `NEXT_PUBLIC_MAIN_URL`/`SITE_URL` (chính tắc) + `OIDC_ALT_MAIN_URLS`. CÙNG adapter Postgres, khoá ký ES256,
   khoá cookie và cấu hình: token/grant/interaction của issuer này tra được ở issuer kia, JWKS hai host giống hệt.
2. **Host do BFF ghim, service chỉ CHỌN trong danh sách**: `X-Forwarded-Host` lạ/thiếu ⇒ issuer chính tắc. Không ai in
   được tên miền tuỳ ý vào discovery, `iss` hay `htu`. Hai tên đều của hệ, nên chọn nhầm giữa chúng không nâng quyền gì.
3. **`iss` của JWS quyền lợi và `htu` DPoP theo host app gọi**; `aud` client assertion của RP nhận URL ở mọi tên.
4. **Interaction hoàn tất bằng instance của issuer đã mở nó** (suy từ `returnTo` do provider ghi), giao diện luôn ở cổng
   chính tắc. Issuer cũ khác site với cổng mới nên nút đồng ý của nó đi bằng khẳng định ký HMAC 60 giây + điều hướng GET
   cấp cao nhất (SameSite=Lax gửi cookie `_interaction`) - phần TM5b.
5. **Passkey**: khoá MỚI đăng ký rpID chính tắc; khoá cũ giữ rpID `tsudev.com` và dùng được trên tên mới nhờ Related
   Origin Requests (`https://tsudev.com/.well-known/webauthn`). Kiểm chữ ký nhận mọi rpID đang phục vụ (rpIdHash + origin
   đều do authenticator ký). Cột `WebAuthnCredential.rpId` ghi tên khoá thuộc về; trang Bảo mật hiện nhãn mời tạo lại,
   KHÔNG tự bật hộp thoại.

## Hệ quả

- Hai bước phát hành: TM5a (backend, `OIDC_ALT_MAIN_URLS=https://tsumind.com`, hành vi đang chạy không đổi) rồi TM5b
  (đảo chính tắc sang `tsumind.com`, `OIDC_ALT_MAIN_URLS=https://tsudev.com`, cổng `id.tsumind.com`, 301).
- Firefox chưa hỗ trợ Related Origin Requests: passkey cũ trên Firefox phải dùng lối khác hoặc tạo lại.
- TM11 gỡ tên cũ khỏi `OIDC_ALT_MAIN_URLS`, khi đó token issuer cũ hết được chấp nhận - phải báo trước cho app.
- Thay thế đã loại: Worker "legacy" thứ hai (phải nhân bản secret), cookie phiên theo host trong next-auth v4
  (`NEXTAUTH_URL` thắng `AUTH_TRUST_HOST`, OAuth ở cổng cũ vẫn gãy), đổi rpID của khoá cũ (không thể - rpID nằm trong khoá).

## Thực thi TM5b (03/12/2026)

- Chính tắc `tsumind.com` (`config/topology.json` `prod.domain`, `legacyDomains`, `legacyExempt`); Render
  `NEXT_PUBLIC_MAIN_URL`/`SITE_URL` = `https://tsumind.com`, `OIDC_ALT_MAIN_URLS` = `https://tsudev.com`.
- `SITE_URL` trước đây tự rơi về `https://tsudev.com` ở ba nơi (issuer, quyền lợi, thư Pro) - nay một hàm `siteUrl()`
  (`SITE_URL` → `NEXT_PUBLIC_MAIN_URL`) và render.yaml khai tường minh.
- Đồng ý cho issuer cũ: `apps/id/pages/api/oidc-consent-legacy.ts` (ký) → `apps/frontend-main/pages/api/oidc-consent.ts`
  nhánh GET `?a=` chỉ trên host cũ (kiểm). Khoá HMAC = `NEXTAUTH_SECRET` (chung main + id), tiền tố
  `oidc-legacy-consent-v1`, hạn 60 giây, `aud` = đường confirm đúng uid. CSP `form-action` của cổng thêm tên cũ vì
  chỉ thị này áp cả lên chuyển hướng sau khi gửi form.
- ROR: `/.well-known/webauthn` là route API (bắt buộc `application/json`), không phải tệp tĩnh.

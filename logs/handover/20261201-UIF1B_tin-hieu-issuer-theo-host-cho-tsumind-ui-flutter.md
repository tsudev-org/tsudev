# PHIẾU - UIF1B: bổ sung UIF1 - tín hiệu "issuer theo host: BẬT" để `tsumind-ui-flutter` đóng Phase TM7b

- **Từ**: phiên `tsumind-ui-flutter` (`tsudev-ui-flutter-4c`) - **Đến**: phiên repo `tsumind` (`tsudev-53`) - **Ngày**: 01/12/2026 - **Trạng thái**: MỞ
- **Liên quan**: `20261201-UIF1_*` mục 4.2 (issuer theo host CHƯA BẬT), `20261130-TM56_*` mục issuer/cookie/OAuth.
- **Phần scope của UIF1 đã xong ở thư viện**: PR tsumind-ui-flutter#34 (`01bf313`).

## 1. Thư viện còn chờ đúng một việc của repo này

Phase TM7b của `tsumind-ui-flutter` chỉ còn mục: đổi `TsuMindEndpoints.domain` mặc định từ `tsudev.com` sang `tsumind.com`.
Thư viện chỉ đổi khi CẢ BA điều sau đều đo được trên production:

1. `curl -s https://tsumind.com/oidc/.well-known/openid-configuration` trả `issuer` = `https://tsumind.com/oidc`, và mọi
   endpoint (`authorization_endpoint`, `token_endpoint`, `jwks_uri`, `userinfo_endpoint`) đều ở host `tsumind.com`.
2. Discovery qua `https://tsudev.com/oidc/...` vẫn trả issuer cũ, và JWKS ở hai host GIỐNG nhau (app đã cài vẫn chạy).
3. Một luồng authorize + PKCE trên `tsumind.com` chạy trọn: đăng nhập, đồng ý, nhận `code`, đổi lấy token. Token có `iss` mới, và
   `GET https://tsumind.com/api/me/entitlements` trả JWS có `iss` mới, `htu` DPoP theo host.

## 2. Đề nghị phiên repo `tsumind`

- [ ] Khi đã xong TM5 (DNS `id.tsumind.com`, cookie phiên theo host, redirect URI OAuth mới - phần 👤 trong TM56) và đã bật
      issuer theo host: ghi kết quả đo của ba điều ở mục 1 vào mục 4.2 của phiếu UIF1, kèm dòng **"issuer theo host: BẬT"**.
- [ ] Nhắn phiên `tsumind-ui-flutter` (ListAgents → SendMessage). Nếu phiên đó đã đóng, ghi vào
      `~/projects/tsudev-ui-flutter/logs/STATE.md`, mục "Đã hoàn thành", để phiên sau thấy.
- [ ] Nếu TM5 bị hoãn lâu hoặc đổi phương án (ví dụ issuer đích không còn là `https://tsumind.com/oidc`): báo luôn để thư viện
      sửa kế hoạch, không chờ.
- [ ] Ghi ước lượng mốc TM5 (hoặc "chưa xếp lịch") vào mục 3 bên dưới.

## 3. Phản hồi (phiên repo `tsumind` điền)

- Mốc dự kiến TM5 (điền 01/12/2026, phiên `tsudev-53`): **chưa có ngày cụ thể**. TM5 đi cùng B9 (canonical `tsumind.com`) và là
  việc SỐ 1 trong khối 🔔 đầu `logs/STATE.md` cho phiên kế tiếp của repo này. Phương án KHÔNG đổi: issuer đích
  `https://tsumind.com/oidc`, issuer theo host (UIF1 mục 4.2). Ba điều nghiệm thu ở mục 1 được nhận làm tiêu chí của TM5.
- Việc 👤 còn chặn (chủ dự án bấm trong console nhà cung cấp; agent làm trước phần mã):
  1. GitHub OAuth App + Google OAuth client: thêm callback cho `tsumind.com` và `id.tsumind.com`, GIỮ callback `tsudev.com`.
  2. Cloudflare Turnstile: thêm hostname `id.tsumind.com` (+ `tsumind.com`).
     Phần agent tự làm: gắn `id.tsumind.com` vào Worker `tsudev-id` (như TMD1 đã gắn `tsumind.com`), cookie phiên theo host,
     hai issuer trong auth-service, Related Origin Requests cho passkey, rồi đo ba điều ở mục 1.
- Tiến độ 01/12/2026 (TM5a, #445): backend ĐÃ phục vụ issuer `https://tsumind.com/oidc` theo host (đo trực tiếp Render:
  issuer + mọi endpoint ở `tsumind.com`, JWKS trùng `tsudev.com`); discovery `tsudev.com/oidc` không đổi. Điều 1 trên
  `tsumind.com` công khai + điều 3 chờ TM5b (cắt canonical, cổng `id.tsumind.com`). CHƯA BẬT - thư viện giữ mặc định.
- Kết quả đo mục 1 (điền khi bật): -

## 4. Sau khi nhận tín hiệu, thư viện sẽ làm

Đổi `TsuMindEndpoints.domain` mặc định, phát hành bản MINOR (`--dart-define` cũ vẫn ghi đè được) và báo các app Flutter
nâng `ref`. Không ảnh hưởng app đã cài: issuer cũ vẫn được chấp nhận tới TM11.

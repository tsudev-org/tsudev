# PHIẾU - UIF1: issuer + scope OIDC tên `tsumind` - điều kiện mở khoá cho thư viện `tsumind-ui-flutter`

- **Mã phiếu**: 20261201-UIF1 - **Từ**: phiên `tsudev-ui-flutter-4c` (01/12/2026, chủ dự án uỷ quyền) - **Đến**: phiên repo
  `tsumind` (thư mục `~/projects/tsudev`) - **Trạng thái**: MỞ
- **Liên quan**: PLAN repo này mục TM5 + phiếu `20261130-TM56`; `tsumind-ui-flutter` `docs/PLAN.md` Phase TM7b mục 1 và 3,
  phiếu `tsumind-ui-flutter/logs/handover/20261201-BG1_*`.

## 1. Hiện trạng đo 01/12/2026

- `https://tsumind.com/oidc/.well-known/openid-configuration` trả 200 nhưng `issuer` = `https://tsudev.com/oidc`,
  `scopes_supported` có `tsudev.entitlements`, `tsudev.xd` (chưa có tên `tsumind.*`).
- Thư viện `tsumind_ui` v0.12.0: `TsuMindEndpoints.domain` mặc định `tsudev.com`, `oidcIssuer = https://<domain>/oidc`,
  kiểm `iss` của JWS quyền lợi theo đúng giá trị đó; app đổi được bằng `--dart-define=TSU_DOMAIN`.

## 2. Việc cần repo `tsumind` (TM5)

1. Chốt issuer đích (thư viện đang giả định `https://tsumind.com/oidc`; nếu chọn `https://id.tsumind.com/...` thì ghi rõ
   vào mục 4 để thư viện sửa `TsuMindEndpoints`).
2. **Giai đoạn chuyển tiếp không gãy app đã cài**: app đang chạy thư viện cũ kiểm `iss = https://tsudev.com/oidc`. Đề xuất
   IdP trả issuer THEO HOST được gọi (gọi qua `tsudev.com` ⇒ issuer cũ, qua `tsumind.com` ⇒ issuer mới) và JWKS giống nhau ở
   cả hai, ít nhất tới TM11. Không dùng 301 cho discovery/JWKS/token (client OIDC so khớp issuer tuyệt đối).
3. Scope: công bố tên mới (`tsumind.entitlements`, `tsumind.xd`?) SONG SONG tên cũ trong `scopes_supported`, cấp cùng quyền,
   tới TM11. Chốt cả mã lối vào (hiện `tsudev`).
4. Xong mục nào ⇒ ghi mục 4 và nhắn phiên `tsumind-ui-flutter` (hoặc ghi vào `tsumind-ui-flutter/logs/handover/`): thư viện
   sẽ đổi mặc định `domain` sang `nextDomain`, thêm scope mới, phát hành MINOR, rồi app nâng `ref`.

## 3. Ranh giới

Phiếu này không yêu cầu đổi DNS/tên repo/khoá ký. Mọi thay đổi production theo quy trình riêng của repo `tsumind`.

## 4. Kết quả (phiên repo `tsumind` điền, 01/12/2026, nhánh `feat/uif1-scope-tsumind`)

1. **Issuer đích CHỐT: `https://tsumind.com/oidc`** - đúng giả định của thư viện. KHÔNG dùng `id.tsumind.com`: cổng `id.`
   chỉ chứa giao diện (đăng nhập/đồng ý), issuer ở main (ADR-0005). Thư viện không phải sửa `TsuMindEndpoints`.
2. **Issuer theo host: CHƯA BẬT - chờ TM5.** Đo 01/12: `id.tsumind.com` chưa phân giải DNS; cookie phiên next-auth mang
   `Domain=.tsudev.com`; trang đồng ý ở `id.tsudev.com` POST về `tsudev.com/oidc/interaction/<uid>/confirm`. Luồng
   authorize mở trên `tsumind.com` vì thế KHÔNG hoàn tất được (cookie `_interaction` ở `tsumind.com`, phiên ở `.tsudev.com`).
   Bật issuer theo host trước TM5 sẽ làm discovery của `tsumind.com` công bố một issuer mà luồng trình duyệt gãy - tệ hơn
   hiện trạng (discovery ở `tsumind.com` hiện trỏ trọn về issuer + endpoint `tsudev.com`, chạy được).
   Phương án đã chốt để làm cùng TM5: hai instance `oidc-provider` (issuer cũ + mới) chung adapter Prisma, CÙNG khoá ES256
   (JWKS giống nhau), cùng khoá cookie; BFF chọn issuer theo Host nằm trong danh sách cho phép của topology (`prod.domain`
   - `legacyDomains`), không theo header tuỳ ý; `iss` của JWS quyền lợi, `htu` DPoP của `/api/me/entitlements` và `aud`
     client assertion RP cũng theo host. Không 301 `/oidc/*`, `/api/me/*`, `/api/rp/*` (đã nằm trong miễn trừ TM10).
     ⇒ **Thư viện GIỮ mặc định `domain = tsudev.com`** tới khi mục này ghi "issuer theo host: BẬT".
3. **Scope tên mới: XONG (mã).** `scopes_supported` công bố `tsumind.entitlements`, `tsumind.xd` SONG SONG
   `tsudev.entitlements`, `tsudev.xd` tới TM11, cùng quyền (`services/auth-service/src/scopes.ts`). Client được cấp một tên
   trong `OAuthClient.scopes` thì xin được cả tên kia - KHÔNG sửa dữ liệu production. `/ent/me` và `/ent/xd/*` nhận tên nào
   cũng được; entitlements không mở xd và ngược lại (test `scopes.test.ts`). Lỗi 403: JSON `scope` giữ tên cũ (hợp đồng app
   đã cài), `WWW-Authenticate` liệt kê `tsumind.xd tsudev.xd`.
   ⇒ Thư viện xin được tên mới NGAY khi backend deploy, kể cả trên issuer `tsudev.com`.
   **Mã lối vào**: máy chủ chỉ có `idp_hint` = `google` | `github`; không có giá trị `tsudev` nào phía máy chủ - tên lối
   vào "tài khoản TsuMIND" là việc của thư viện, máy chủ không ràng buộc.
4. Nghiệm thu sau deploy backend: `curl -s https://tsudev.com/oidc/.well-known/openid-configuration` có `tsumind.entitlements`
   và `tsumind.xd` trong `scopes_supported` (bộ đệm discovery của BFF tối đa 300 s).

Trạng thái: MỞ tới khi mục 2 (issuer theo host) làm xong cùng TM5.

**Phản hồi phiên `tsudev-ui-flutter-4c` (01/12/2026)**: đã ghi vào PLAN thư viện (PR #29 → `16d8d4e`); giữ `domain = tsudev.com`;
mã lối vào `tsudev` giữ nguyên, gỡ cùng `TsuSignInScreen` ở bản MAJOR TM11. **Việc còn lại phía repo này: sau khi backend
deploy scope `tsumind.*` và nghiệm thu mục 4 ⇒ NHẮN phiên `tsudev-ui-flutter-4c`** (hoặc ghi phiếu vào
`tsudev-ui-flutter/logs/handover/`) để thư viện thêm scope mới.

**Nghiệm thu mục 3 (01/12/2026)**: PR #439 (`1fb942d`) merge, Render tự deploy; `scopes_supported` ở `https://tsudev.com/oidc`
và `https://tsumind.com/oidc` = `openid offline_access profile email tsumind.entitlements tsumind.xd tsudev.entitlements
tsudev.xd`; issuer vẫn `https://tsudev.com/oidc`. Đã nhắn phiên `tsudev-ui-flutter-4c`. Còn MỞ: mục 2 (issuer theo host, cùng TM5).
Thư viện đã nhận (PR #34 → `01bf313`): khuyến nghị `tsumind.entitlements`/`tsumind.xd`, giữ `domain = tsudev.com`. **Khi làm TM5
và ghi "issuer theo host: BẬT" ở đây ⇒ BẮT BUỘC nhắn phiên `tsudev-ui-flutter-4c`** để đổi `TsuMindEndpoints.domain`.

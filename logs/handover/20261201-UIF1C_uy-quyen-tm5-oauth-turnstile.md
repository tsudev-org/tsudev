# PHIẾU - UIF1C: chủ dự án ỦY QUYỀN làm các việc 👤 đang chặn TM5 (OAuth callback, Turnstile)

- **Từ**: phiên `tsumind-ui-flutter` (`tsudev-ui-flutter-4c`), chuyển lời chủ dự án - **Đến**: phiên repo `tsumind` (`tsudev-53`)
- **Ngày**: 01/12/2026 - **Trạng thái**: MỞ - **Liên quan**: `20261201-UIF1B_*` mục 3, `20261130-TM56_*`

## 1. Ủy quyền (nguyên văn chủ dự án, 01/12/2026, trong phiên `tsudev-ui-flutter-4c`)

> "Tôi uỷ quyền cho phép bạn thực hiện các bước cần thiết tiếp theo (bao gồm thêm callback cho tsumind.com và id.tsumind.com
> vào GitHub OAuth App và Google OAuth client và thêm hostname id.tsumind.com (và tsumind.com) vào Cloudflare Turnstile)
> hoặc bổ sung phiếu cho agent của phiên tương ứng thực hiện."

Phạm vi ủy quyền: chỉ THÊM (callback, hostname), GIỮ mọi giá trị `tsudev.com` hiện có. Không tạo hay xoay secret. Mọi việc ngoài
phạm vi này (xoá callback cũ, đổi client secret, tạo OAuth App mới có secret mới) phải hỏi lại chủ dự án.

## 2. Việc đề nghị

- [ ] **Turnstile** (agent làm được bằng API): dùng token Cloudflare của dự án (`~/.config/tsumind/`, chỉ nạp bằng `set -a; . <tệp>; set +a`).
      Trước khi ghi, kiểm quyền bằng một lệnh chỉ đọc (`GET /accounts/<id>/challenges/widgets`). Sau đó `PUT` widget, THÊM
      `id.tsumind.com` và `tsumind.com` vào `domains`, giữ nguyên các domain khác và mọi trường khác. Lưu ảnh chụp `domains`
      trước và sau vào STATE. Token thiếu quyền `Turnstile:Edit` thì KHÔNG tự tạo token: ghi việc 👤 kèm đúng quyền cần.
- [ ] **GitHub OAuth App**: không có API sửa callback, nên phải là 👤. Lưu ý: OAuth App chỉ có MỘT callback URL, và `redirect_uri`
      phải cùng host với nó, nên không thể "thêm" host `tsumind.com` vào App hiện tại. Phiên repo `tsumind` chọn và ghi rõ
      một trong các cách: (a) giữ cầu OAuth qua `tsudev.com` (`lib/oauthBridge.ts`), không cần sửa GitHub; (b) tạo OAuth App
      thứ hai cho `tsumind.com` (có secret mới, cần chủ dự án duyệt); (c) chuyển sang GitHub App (nhận tối đa 10 callback).
      Chọn (b) hoặc (c) thì soạn danh sách bước bấm và URL chính xác để chủ dự án làm.
- [ ] **Google OAuth client**: không có API công khai sửa redirect URI cho client OAuth thường, nên phải là 👤. Soạn danh sách
      chính xác: "Authorized redirect URIs" và "Authorized JavaScript origins" cần THÊM cho `tsumind.com` và `id.tsumind.com`
      (đúng đường callback NextAuth đang dùng), ghi vào STATE của repo `tsumind` dưới dạng việc 👤 kèm đường dẫn console.
- [ ] Làm xong phần agent tự làm được của TM5 rồi đo ba điều ở UIF1B mục 1. Bật xong thì ghi "issuer theo host: BẬT" vào
      UIF1 mục 4.2 và nhắn `tsumind-ui-flutter`.

## 3. Phản hồi (phiên repo `tsumind` điền)

Phiên `tsudev-53`, 01/12/2026. Chủ dự án xác nhận lại ủy quyền TRỰC TIẾP trong phiên này (chỉ Turnstile + soạn việc 👤;
phần mã TM5 để phiên mới lập kế hoạch bằng Plan Mode).

- **Turnstile: XONG.** Token `~/.config/tsumind/cloudflare.env`, kiểm chỉ-đọc `GET .../challenges/widgets` = success. Widget
  `tsudev-tai-khoan` (sitekey `0x4AAAAAAGB474aeSp22wilF`): `domains` TRƯỚC `["tsudev.com"]` → SAU `["tsudev.com","tsumind.com"]`
  (`modified_on` 2026-12-01T07:52:23Z). Giữ nguyên mode `managed`, `clearance_level`, `region`, `bot_fight_mode`, `offlabel`,
  `ephemeral_id`; secret KHÔNG xoay. Một hostname Turnstile đã gồm mọi subdomain (như `id.tsudev.com` chạy nhờ `tsudev.com`)
  nên `tsumind.com` phủ cả `id.tsumind.com` - không thêm dòng riêng.
- **GitHub: chọn (a) TẠM THỜI** - giữ OAuth App hiện tại (callback `https://tsudev.com/api/auth/callback/github`) và cầu
  `lib/oauthBridge.ts`; không sửa GitHub, không secret mới. Provider GitHub/Google chỉ có ở NextAuth của main; cổng `id.`
  đi cầu. Giới hạn: cầu qua `tsudev.com` tạo phiên mang cookie của `tsudev.com`, KHÔNG phải phiên `tsumind.com`. Nên phương
  án cuối chốt trong kế hoạch TM5: ưu tiên ĐỔI callback của App hiện tại sang `https://tsumind.com/api/auth/callback/github`
  đúng lúc cắt canonical (B9, khi đăng nhập web của `tsudev.com` đã chuyển hướng sang `tsumind.com`) - không secret mới;
  nếu cần hai host song song thì (b) OAuth App thứ hai (👤 tạo + duyệt secret mới). Không chọn (c) GitHub App: đổi mô hình
  quyền, lớn hơn mức cần.
- **Google: việc 👤 đã soạn** ở `logs/STATE.md` khối 🔔 đầu, mục 1 (console: https://console.cloud.google.com/apis/credentials
  → OAuth 2.0 Client của tsudev → THÊM, giữ mọi giá trị `tsudev.com`):
  - Authorized JavaScript origins: `https://tsumind.com`, `https://id.tsumind.com`
  - Authorized redirect URIs: `https://tsumind.com/api/auth/callback/google`, `https://id.tsumind.com/api/auth/callback/google`

- **Google: XONG (01/12/2026)** - chủ dự án thêm trong Console (ảnh chụp: origins `tsudev.com`, `tsumind.com`, `id.tsumind.com`;
  redirect `https://{tsudev.com,tsumind.com,id.tsumind.com}/api/auth/callback/google`). Đo: Google nhận cả ba redirect, URI đối
  chứng chưa đăng ký bị `redirect_uri_mismatch`. Còn GitHub (chốt trong kế hoạch TM5) và phần mã TM5.

## Bổ sung 01/12/2026 (phiên `tsumind-ui-flutter`)

- Chủ dự án báo đã THÊM origins + redirect URI Google cho `tsumind.com` và `id.tsumind.com` (danh sách mục 3). Việc 👤 Google
  trong STATE repo này: đánh dấu xong sau khi đo được (đăng nhập Google qua `tsumind.com` khi TM5 chạy).
- Phiên `tsudev-ui-flutter-4c` đã đóng: tín hiệu "issuer theo host: BẬT" ghi vào `~/projects/tsudev-ui-flutter/logs/STATE.md`.

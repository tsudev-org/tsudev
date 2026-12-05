# PHIẾU XOAY KHOÁ - khoá nội bộ console/edge

- **Mã phiếu**: XK-0001
- **Trạng thái**: ĐANG XỬ LÝ (nhóm A xong 05/12/2026)
- **Người phát hiện**: phiên bộ quy ước `tsudev-standards` (phiếu cha `tsumind-standards/logs/handover/20261202-XK3_*`) - **Thời điểm**: 04/12/2026
- **Mức độ**: Cao
- **Căn cứ**: `SECURITY_BASELINE.md` v3.15.0 mục 12.3 điểm 3, [ADR-0019](agent tự xoay, bộ quy ước v13.29.0); mẫu `XOAY_KHOA.md`

> **KHÔNG ghi giá trị bí mật, kể cả một phần, vào phiếu này.**

## 1. Bí mật

| Tên biến / loại                                                                   | Dịch vụ + phạm vi                                               | Nơi lưu                                     | Nơi đang dùng                                                                |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| `EDGE_SIGNING_KEY`                                                                | Ký edge nội bộ (nhóm A)                                         | `~/.config/tsudev/keys/edge.env` (26/11)    | Worker frontend-main, `infrastructure/canh-site-cron`, auth-service (Render) |
| `EDGE_SIGNING_KEY_CONSOLE`, `INTERNAL_IDENTITY_SECRET_CONSOLE`, `NEXTAUTH_SECRET` | Console + định danh nội bộ (nhóm A)                             | `~/.config/tsudev/keys/console.env` (26/11) | Worker `tsudev-console`, `apps/id`, auth-service (Render)                    |
| `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD_CONSOLE`                                  | Định danh Cloudflare Access - KHÔNG phải bí mật, không cần xoay | `keys/console-access.env`                   | -                                                                            |

## 1b. Kiểm kê bổ sung (phiên bộ quy ước, 04/12/2026 chiều - chỉ TÊN secret qua Cloudflare API, không giá trị)

Phạm vi lớn hơn bảng mục 1: mọi giá trị từng nằm trên máy trước 29/11 (tệp `keys/*.env`, `.env*` của repo; `apps/frontend-main/.dev.vars`
ngày 03/08) coi như đã lộ. Tệp `.env*` sửa 01-03/12 KHÔNG chứng minh giá trị đã đổi.

| Worker                 | Secret (tên)                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tsudev`               | `EDGE_SIGNING_KEY`, `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `INTERNAL_API_TOKEN`, `INTERNAL_IDENTITY_SECRET`, `NEXTAUTH_SECRET`, `TURNSTILE_SITE_KEY` |
| `tsudev-console`       | `EDGE_SIGNING_KEY`, `INTERNAL_IDENTITY_SECRET_CONSOLE`, `NEXTAUTH_SECRET`, `CF_ACCESS_*` (không phải bí mật)                                                        |
| `tsudev-id`            | `EDGE_SIGNING_KEY`, `INTERNAL_IDENTITY_SECRET_ID`, `NEXTAUTH_SECRET`, `TURNSTILE_SITE_KEY`                                                                          |
| `tsudev-newsroom-cron` | `EDGE_SIGNING_KEY`, `INTERNAL_API_TOKEN`, `NEON_API_KEY`, `NEWSROOM_TICK_TOKEN`, `POST_VIEWS_TOKEN`, `RELEASE_INTEGRITY_TOKEN`, `TELEGRAM_BOT_TOKEN`                |
| Render `auth-service`  | Phiên repo đối chiếu (`render.yaml`)                                                                                                                                |

Nhóm theo ADR-0019: **A** (agent tự sinh, tự đặt): `EDGE_SIGNING_KEY*`, `INTERNAL_*`, `NEXTAUTH_SECRET`, `NEWSROOM_TICK_TOKEN`,
`POST_VIEWS_TOKEN`, `RELEASE_INTEGRITY_TOKEN`. **B**: `NEON_API_KEY` (tạo khoá mới qua Neon API bằng chính khoá cũ, đặt, kiểm chứng, xoá khoá
cũ). **C** (👤 bước web): `GITHUB_CLIENT_SECRET` (OAuth App → Generate new client secret), `GOOGLE_CLIENT_SECRET` (Google Cloud Console),
`TELEGRAM_BOT_TOKEN` (@BotFather `/revoke`). Trước hết hỏi: OAuth GitHub/Google còn cần sau ADR-0008 (không tài khoản/đăng nhập)? Không ⇒
gỡ secret + xoá OAuth App (cũng là xoay, rủi ro 0).

**Cách đặt không cần `wrangler login`** (ADR-0003): token tầng 1 `~/.config/tsumind/cloudflare-tsumind-workers.env`, API
`PUT /accounts/<id>/workers/scripts/<worker>/secrets` (body JSON `{"name","text","type":"secret_text"}` sinh bằng `jq` từ biến, không in);
Render: `~/.config/tsumind/render.env` + Render API env-vars. Thứ tự cho khoá dùng chung: đặt `*_PREV` = cũ ở MỌI nơi nhận → đặt khoá mới ở
mọi nơi → kiểm chứng → xoá `*_PREV`. `scripts/console-env-sync.sh` đang dùng `XDG_CONFIG_HOME=~/.config/wrangler-tsudev` (đăng nhập
wrangler dùng chung - trái ADR-0003): sửa sang token tầng 1 trong cùng Phase.

## 2. Lộ ở đâu, khi nào

- Tệp tạo trước 29/11/2026 trên ổ WSL, thời Windows chạy `infatica_agent.exe` (đọc được `\\wsl$`). Windows đã cài lại, ổ WSL giữ nguyên
  ⇒ coi như đã lộ (`SECURITY_BASELINE.md` 12.3, runbook sự cố tsuguard giai đoạn B).

## 3. Việc xoay - nhóm A, phiên repo này tự làm ngay (ADR-0019)

- [ ] Trước hết: dịch vụ nào còn chạy sau ADR-0008 (không tài khoản/đăng nhập)? Dịch vụ đã gỡ ⇒ xoá secret khỏi Worker/Render + xoá biến
      khỏi tệp, ghi "đã gỡ" ở mục 4 (cũng là xoay).
- [ ] `EDGE_SIGNING_KEY`: mã đã hỗ trợ `EDGE_SIGNING_KEY_PREV` (`packages/auth/src/edge.ts`) ⇒ đặt khoá cũ vào `_PREV`, khoá mới (CSPRNG,
      `openssl rand -base64 48`) vào `EDGE_SIGNING_KEY` ở MỌI nơi dùng, kiểm chứng, rồi xoá `_PREV`.
- [ ] Console: `scripts/console-env-sync.sh` (thêm cờ xoay cho khoá console nếu chưa có; `--xoay-nextauth` đăng xuất phiên một lần - chưa có
      người dùng thật nên chấp nhận được).
- [ ] Đặt secret qua stdin (`wrangler secret put`, Render API/dashboard), token tầng 1 theo ADR-0003 - KHÔNG `wrangler login` dùng chung.
- [ ] Kiểm chứng (`/health`, e2e console), ghi mục 4, cập nhật tệp `600`.

## 4. Kết quả

- <ngày> - <tên bí mật> - <nhóm> - <nơi đã cập nhật> - <cách kiểm chứng> - <đã thu hồi cũ: có/chưa> - <ai>
- 05/12/2026 - `EDGE_SIGNING_KEY`, `EDGE_SIGNING_KEY_CONSOLE`, `INTERNAL_IDENTITY_SECRET{,_ID,_CONSOLE}`, `INTERNAL_API_TOKEN`,
  `POST_VIEWS_TOKEN`, `RELEASE_INTEGRITY_TOKEN` - A - Render `tsudev-backend` + Worker `tsudev`, `tsudev-id`, `tsudev-console`,
  `tsudev-newsroom-cron` qua `_PREV` (`scripts/xoay-bi-mat.sh`, PR #498) - đo thẳng Render bằng khoá mới (edge/token/lượt xem/3 vùng danh
  tính qua cổng, khoá sai 401), `/api/search` đầu-cuối 200 đủ kết quả SAU khi xoá `_PREV`, log Render không có lượt `sai` - cũ: CÓ (xoá
  `_PREV`, huỷ `~/.config/tsudev/keys/{edge,console,id}.env`) - agent
- 05/12/2026 - `NEXTAUTH_SECRET` - A - 3 Worker (cùng giá trị) - `/api/auth/providers` 200; mọi phiên đăng xuất một lần - cũ: CÓ - agent
- 05/12/2026 - `NEWSROOM_TICK_TOKEN` - A - gỡ khỏi Worker cron (không mã nào đọc từ 29/10) - cũ: CÓ (đã gỡ) - agent
- 05/12/2026 - khoá bản kê `tsu-versions-2026` - ký - sinh `tsu-versions-2026b`, JWKS công bố cả hai (`VERSIONS_SIGNING_KEYS_NEXT`),
  phiếu HD-0029 cho app ghim thêm - cũ: CHƯA (máy chủ còn ký bằng khoá cũ tới khi app phát hành bản ghim mới) - agent
- 05/12/2026 - `RELEASE_SIGNING_KEY` - ký - chủ dự án chạy `scripts/xoay-khoa-phat-hanh.sh`: ký bằng `tsu-2026-12-97f5c9`, kid cũ vào
  RETIRED; JWKS 2 tên miền có cả hai, `/health` 200 - cũ: CHƯA (gỡ khỏi RETIRED sau khi xác nhận không còn bản cần ký lại) - chủ dự án + agent
- Còn của phiếu: nhóm B `NEON_API_KEY`, nhóm C (`GITHUB/GOOGLE_CLIENT_SECRET`, `TELEGRAM_BOT_TOKEN`), `VERSIONS_RAISE_TOKEN` (trên máy
  từ 26/11, dùng chung với CI của app) - Phase sau.

Xong thì đổi Trạng thái -> ĐÓNG và nhắn phiên bộ quy ước (cập nhật bảng XK3).

## 5. Bổ sung (phiên tsudev-5d, 05/12/2026) - khoá KÝ trên máy trước 29/11, ngoài phạm vi agent tự xoay

Kiểm siêu dữ liệu (không đọc giá trị): `~/.config/tsudev/keys/tsu-versions-2026.env` và `versions-signing-2026.env` ngày **26/11/2026**
⇒ theo mục 2 coi như đã lộ. Đây là khoá ký bản kê phiên bản (`VERSIONS_SIGNING_KEY`, kid `tsu-versions-2026`) mà app ghim lúc dựng
⇒ SECURITY_BASELINE 12.3 điểm 7: agent KHÔNG tự xoay khoá ký. Cần chủ dự án quyết: xoay theo `docs/release-signing.md` (phát bản app
ghim CẢ khoá mới ⇒ `VERSIONS_SIGNING_KEYS_RETIRED` ⇒ thay) hay chấp nhận rủi ro. Khoá bản phát hành `RELEASE_SIGNING_KEY` (kid
`tsu-2026-08-efdb94`) cùng tình trạng cần đối chiếu nơi lưu. Tuyên bố `tsumind.json` (DP-0005) chờ quyết định này rồi mới ký.

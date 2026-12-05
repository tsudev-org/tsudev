# PLAN - repo `tsumind` (website `tsudev.com` → `tsumind.com`)

Kế hoạch theo Phase (`.standards/docs/AGENT_PROTOCOL.md` mục 4.2). Hàng đợi việc ngắn hạn vẫn ở `logs/STATE.md` và phiếu
`logs/handover/`; tệp này giữ các Phase dài và điều kiện mở khoá.

## Phase XK1 - Xoay khoá ký bản kê + toàn bộ bí mật nhóm A (phiếu XK-0001, chủ dự án uỷ quyền 05/12/2026)

Chủ dự án uỷ quyền 05/12: agent tự chọn phương án xoay khoá/bảo mật tốt nhất. Quyết định: XOAY (không ký tuyên bố bằng khoá có thể đã lộ).

- [x] Nhóm A (XK-0001 mục 3): `EDGE_SIGNING_KEY*`, `INTERNAL_*`, `NEXTAUTH_SECRET`, token cron qua `_PREV` bằng API tầng 1 (PR #498,
      `scripts/xoay-bi-mat.sh`); đo đầu-cuối + log Render sạch; `NEWSROOM_TICK_TOKEN` gỡ; tệp cũ đã huỷ (05/12)
- [ ] Khoá bản kê: [x] sinh `tsu-versions-2026b` [x] JWKS công bố cả hai (`VERSIONS_SIGNING_KEYS_NEXT`) [x] phiếu HD-0029 (tsucwico,
      tsutmylink, tsuguard, tsudisk) - [ ] khi app đã phát hành bản ghim mới: ký bằng khoá mới, GỠ khoá cũ (nghi lộ, không vào RETIRED)
- [x] Khoá bản phát hành: [x] chủ dự án chạy `scripts/xoay-khoa-phat-hanh.sh` (05/12) ⇒ ký bằng `tsu-2026-12-97f5c9`, JWKS có cả kid cũ
      `tsu-2026-08-efdb94` (RETIRED); [x] đo Neon 05/12: `ProjectRelease` 0 dòng ⇒ không bản nào cần ký lại; [x] script thêm
      `--go-kid <kid>` (từ chối kid đang ký / còn bản ký bằng kid) [x] chủ dự án chạy `--go-kid tsu-2026-08-efdb94` 05/12
      (RETIRED xoá, deploy `dep-dc9qbq0u01pc73b0vjjg` live); [x] JWKS phát hành trên tsumind.com + tsudev.com chỉ còn `tsu-2026-12-97f5c9`
- [ ] Ký `docs/key-continuity/tsumind.json` theo khuôn `v: 2` (XD-0007 ĐÓNG, bộ quy ước `13.42.0` phương án A):
      [x] sync `13.42.0` [x] `tsumind.json` v2 (2 khoá cũ `compromised_suspected`: bản kê `retiring` tới 31/12, phát hành `retired`
      05/12; khoá mới `replaces`; `trust_anchors` https + sigstore; `--nhap` đạt khuôn + vân tay) [x] workflow `ky-tuyen-bo.yml`
      (Ed25519 khoá mới + Sigstore keyless, CHỈ khoá mới) - [x] 👤 Environment `production` (chỉ `main`; duyệt: chủ dự án + `tsumind-tsudev` theo ADR-0022, 05/12) +
      secret `KC_VERSIONS_SIGNING_KEY`/`KC_RELEASE_SIGNING_KEY` [x] #503 gộp `9dcdc59` [x] chạy workflow (run 47504816553, 05/12,
      tự kiểm `--sigstore` đạt; 2 chữ ký Ed25519 khoá mới kiểm lại ở máy đạt) [x] chép artifact vào `public/.well-known/tsumind/key-continuity/` + mục `/security` [x] CI cài cosign + `keyContinuity.test.ts` chạy `--sigstore` [ ] deploy + đo 2 tên miền (Content-Type, byte khớp)
      [ ] thêm neo `pinned-in-app` khi app ghim khoá mới ĐÃ phát hành (HD-0029)
- [ ] Huỷ tệp khoá cũ trên máy: [x] nhóm A (05/12) - [ ] 👤 khoá phát hành cũ `tsu-2026-08-efdb94` (agent không được liệt kê thư mục bí mật) - [ ] khoá bản kê cũ sau khi app thay xong
- [ ] Phase sau (XK-0001 còn lại): nhóm B `NEON_API_KEY`, nhóm C (OAuth GitHub/Google, Telegram), `VERSIONS_RAISE_TOKEN` (CI app dùng chung)

## Phase TM11 - `tsudev.com` ⇒ `tsumind.com` 301 toàn site (chủ dự án uỷ quyền 05/12/2026)

- [ ] Kiểm kê nơi gọi tên cũ: OAuth callback (Google/GitHub), passkey rpID + Related Origin Requests, OIDC issuer/redirect của app
      (sounddb, qulythuchi...), JWKS/bản kê app ghim, `install.*`, Turnstile, Access - chuyển sang tên mới + đo 200 TRƯỚC - [x] 05/12: đo 24h lưu lượng nhóm miễn (Analytics) + quét mã các repo; `tsumind.com` đã phục vụ đủ, khác duy nhất `issuer` OIDC
- [x] Phiếu `HD-0027` (05/12) cho qulythuchi, sound-db, tsucwico, tsuswico, tsusync, tsutramon - chờ họ phát hành bản gọi tên mới
      (05/12 tối: phiếu con sound-db bị sót ở lần gửi đầu ⇒ đã gửi bù; 6/6 phiếu con còn MỞ, chưa repo nào chuyển xong)
- [ ] Bỏ `LEGACY_EXEMPT` dần theo nhóm khi bên gọi đã chuyển; cuối cùng 301 giữ đường dẫn cho mọi đường TRỪ
      `/.well-known/webauthn` (05/12: passkey rpID `tsudev.com` chỉ dùng được trên tên mới nhờ Related Origin Requests - trình duyệt tải
      tệp này tại CHÍNH rpID cũ; giữ 200 tới khi mọi passkey cũ đã đăng ký lại, đo bằng truy vấn đếm passkey theo rpID)
- [ ] 👤 OAuth GitHub/Google: callback `https://tsumind.com/api/auth/callback/{github,google}` đã đăng ký ở OAuth App chưa (nhóm C, XK-0001)
- [ ] KHÔNG chuyển hướng `pkg.tsudev.com` (apt/dnf đã cài - WEB-0005); giữ đăng ký tên miền `tsudev.com` vĩnh viễn
- [ ] Hết `TMNC-EXCEPTION` tạm tới TM11 ⇒ `check-naming` full giảm tương ứng (TM7 B7)

## Phase DP-0005 - Tuyên bố liên tục khoá ký: nơi công bố + cổng CI (phiếu `20261204_DP-0005.tsudev`, hạn 18/12/2026)

- [x] Sync bộ quy ước `13.37.0` (05/12)
- [x] Thư mục tĩnh `/.well-known/tsumind/key-continuity/` (`_headers`, `.prettierignore` giữ nguyên byte)
- [x] Cổng: `apps/frontend-main/test/keyContinuity.test.ts` chạy `kiem-lien-tuc-khoa.py` cho mọi tệp + đối chiếu `/security`
- [x] `/security`: mục tuyên bố theo sản phẩm; kho gói Linux (WEB-0006) lên đầu tiên
- [ ] `tsumind.json` - đã xoay (XK1), ký + công bố theo mục "Ký `docs/key-continuity/tsumind.json`" của Phase XK1
- [ ] Nhận phiếu `WEB` của các sản phẩm còn lại

Nghiệm thu: sau deploy, `curl -I` cả hai tên miền trả 200 + đúng Content-Type; `kiem-lien-tuc-khoa.py` thoát 0 trên tệp tải về.

## Phase DP-0002 - Định danh tiếng Anh: sync bộ quy ước `13.20.0` + team `maintainers` (phiếu `20261204_DP-0002.tsumind`, NAMING_CONVENTION 20) - XONG 04/12/2026

- [x] Sync `13.15.0` ⇒ `13.20.0` (gộp `13.16.0` TM12), `scripts/sync-standards.sh` theo bản trung tâm; tokens + màu nhấn sinh lại không lệch; cổng ĐẠT 15 lưu ý
- [x] CODEOWNERS `@tsumind-org/chu-so-huu` ⇒ `@tsumind-org/maintainers` + `doi_ten_duoc_phep` trong `config/ban-quyen.json` (nhánh `chore/dp-0002-codeowners-maintainers`, chủ dự án duyệt)
- [x] 👤 Đổi tên ruleset `main - bảo vệ nhánh chính` (id 27323681) ⇒ `main-protection` (chủ dự án chạy 04/12, luật không đổi)
- [x] Sau gộp (#485 `1a5eb1e`, #486 `12ed629`): `codeowners/errors` = 0 trên `main`

Nghiệm thu: phiếu DP-0002 mục 2.

## Phase HD9B - Trường `recent` trong bản kê phiên bản (phiếu `20261203-HD9B`, APP_INTEGRITY v2.1.0 mục 2.6) - XONG 03/12/2026

- [x] Kiểm app đã phát hành có cổng KHÔNG từ chối trường lạ (TRƯỚC khi ký bản kê có `recent`): tsudisk `26.11.2702`
      (`JsonDocument` + `TryGetProperty`) bỏ qua; tsucwico `26.11.1901` chưa có cổng; tsutmylink chưa phát hành, đã đọc `recent`
- [x] Bảng lịch sử `AppVersionHistory` (sản phẩm, kênh, phiên bản đã đo tải được) + migration điền từ `AppVersionChannel`
- [x] Mỗi lần nâng (`nangPhienBan`) ghi lịch sử trong cùng giao dịch
- [x] `buildBody` phát `recent` (giảm dần, không trùng, `recent[0]` == `latest`, ≤ 10, ≤ `latest`); `kiemBanKe` kiểm ràng buộc (kể cả
      `platforms` khi có), sai ⇒ không ký
- [x] Test ràng buộc + test tích hợp nâng hai lần ⇒ `recent` hai mục
- [x] Migrate Neon TRƯỚC (sao lưu `truoc-hd9b-20261203-2247.dump.age`), gộp SAU (#482 `677f57d`); production có `recent`,
      chữ ký `tsu-versions-2026` hợp lệ; phiếu đóng

Nghiệm thu: phiếu HD9B mục 6. HD9R (favicon ghép huy hiệu) là Phase riêng sau khi sync bộ quy ước `13.14.0`.

## Phase HD9R - Huy hiệu "bản cũ" chấm than (phiếu `20261203-HD9R`, APP_INTEGRITY v2.1.0 mục 2.6) - XONG 04/12/2026 (không áp dụng)

- [x] Bộ quy ước đã có `13.15.0` (gồm `13.14.0`, DP-0001); đọc mục 2.6 + 8.1
- [x] Phần riêng repo này (bản kê có `recent`) đã làm ở HD9B (#482)
- [x] Website/PWA: `site.webmanifest` `display: standalone` nhưng KHÔNG có service worker (đo 04/12: không có `navigator.serviceWorker` trong
      `apps/` + `packages/`) ⇒ mỗi lần mở tải trang từ máy chủ, luôn là bản mới nhất ⇒ `k` = 0 luôn ⇒ không có trạng thái "bản cũ" để báo
- [x] Không có workflow phát hành sản phẩm chạy được ⇒ không cần `app-integrity.json` (mục 8.1; cổng 5e ĐẠT "không có workflow phát hành")

Nghiệm thu: phiếu HD9R mục 7 ghi kết luận. Mở lại nếu thêm service worker có đệm trang (khi đó favicon ghép + `setAppBadge` theo mục 2.6).

## Phase DP-0001 - Sổ đăng ký định danh: sync bộ quy ước `13.15.0` + dọn phiếu đóng (phiếu `20261203_DP-0001.tsumind`, ADR-0017)

- [x] `./scripts/sync-standards.sh` lên `13.15.0` (gộp luôn `13.14.0` cho HD9R); đọc ADR-0017 mục 2, `NAMING_CONVENTION.md` mục 19
      (03/12: `--check` OK, `check-standards.sh` ĐẠT 15 lưu ý; `sync-standards.sh` nâng theo bản trung tâm để chép cổng `.py`)
- [x] Cổng 5k `tsu-phieu kiem` (03/12): ĐẠT 180 phiếu, không trùng mã
- [x] `tsu-phieu don --kiem` (03/12: 13 phiếu ĐÓNG > 30 ngày, phiếu kết phiên 08/2026) ⇒ `don --xoa` + commit `logs/handover/DA-DON.tsv`
      (03/12: đã dọn 13, cổng 5k sau dọn ĐẠT 167 phiếu)
- [x] Từ 04/12: phiếu mới cấp mã bằng `tsu-phieu moi <LOAI> <chu-de> --repo <repo nhận> --tao`; Phase mới id = mã phiếu hoặc `P<n>`;
      ADR mới số từ `tsu-phieu adr-so` (ghi vào `AGENTS.md` B.1d + B.1c cho phiếu `WEB`)
- [x] Điền mục 5 "Kết quả" phiếu + nhắn phiên điều phối bộ quy ước

Hạn: sync trong 7 ngày (tới 10/12/2026). Làm SAU khi HD9B gộp.

## Phase TM7 - Đổi tên TsuDEV → TsuMIND trong mã (phiếu `20261130-TM7`)

- [x] B0 bộ quy ước `v10.7.0` (#432)
- [x] B1 kiểm kê: `check-naming` full 4245 dòng (30/11) → 2098 (01/12, sau B2 + B3)
- [x] B2 `allowlist-legacy.txt` (lịch sử + nguyên văn bộ quy ước)
- [x] B3 chuỗi hiển thị `TsuDEV` → `TsuMIND` (UI, email, README, tài liệu; giữ ADR/thiết kế lịch sử)
- [x] B5 logo/favicon/manifest/OG TsuMIND (master từ tsumind-standards `v10.7.0`)
- [x] B6 `/home/devtsuitstmy`: 0 dòng
- [x] B11 URL GitHub `tsumind-org` (#430, #432); CODEOWNERS ở #431 (chờ chủ dự án duyệt)
- [x] B4 + B8: gói `@tsumind/*`, `TSUMIND_*`, `com.tsumind.*` (#434, phiếu `20261201-TM7P`)
- [ ] B7 cổng `NAMING_STRICT=1` trong CI - CHỈ bật khi `check-naming` full = 0 (sau B4, B9)
  - [x] B7a (03/12, nhánh `chore/tm7-ten-san-pham-viet-lien`): tên sản phẩm viết liền `TsuCwico`/`TsuSwico`/`TsuContact`/`TsuTramon`/`TsuLink` (NAMING_CONVENTION 3.4, chủ dự án chốt 27/11) ⇒ `check-naming` mặc định = 0 trên tệp git theo dõi (còn 23 dòng ở 2 tệp đặc tả gốc `20261127-*.md` chưa theo dõi); CI job Lint chạy `npm run naming:check` (`NAMING_STRICT=1`, chế độ mặc định)
  - [x] B7b (04/12, nhánh `chore/tm7-b7-naming-full`): dữ liệu giả `@tsudev.local`/`tsudev.test` ⇒ `tsumind`; chữ hiển thị QrApprove, trang OWNER ⇒ TsuMIND/OWNER (dòng `© tsudev` tách PR riêng - cổng bản quyền cần chủ dự án Approve); allowlist nhóm "hợp đồng vĩnh viễn" theo NỘI DUNG (scope OIDC, GUC/hàm Postgres, khoá localStorage, Play `tsudev_pro`, `/.well-known/tsudev`, kho APT/RPM, tên hạ tầng D-07) + 2 đặc tả gốc ⇒ full 1819 → 1353. Test + lint + typecheck xanh; chưa đẩy
  - [x] B9a (04/12, #490 `10a77d6`): đo website sản phẩm - Lotus Share + 5 game khai canonical `*.tsumind.com` ⇒ `website` tên mới, tên cũ vào `oldWebsites` (thêm trường cho `EcoGame`, gói kho vẫn ghép theo homepage cũ); compass, nuicam3d (canonical cũ), sound, contact, pkg (tên mới chưa sống) GIỮ. Nội dung tài liệu hệ sinh thái (`scripts/noi-dung-he-sinh-thai.js`, chưa áp lên production) đổi chữ TsuMIND + URL mới; bài blog 12/11 giữ nguyên văn. Full 1358 → 1340. Chưa làm (việc riêng): `packages/brand/build-eco-icons.js` (tệp thương hiệu), `scripts/he-sinh-thai/metadata.json` (khoá tên repo cũ, `--apply` ghi lên org)
  - [x] B9b (04/12, nhánh `chore/tm7-b9-ten-mien`): chữ/chú thích "website là tsudev.com" ⇒ `tsumind.com` (~100 tệp mã, test, README, .env*.example, security.txt thêm Canonical tên mới); GIỮ: chú thích sự cố lịch sử, migration ghi rpID cũ, `oidc.ts`/`passkey.ts`/`siteUrls.ts` auth-service (cầu nối), Access `console.tsudev.com`, miền thư `INTERNAL_MAIL_DOMAIN`, `ALLOWED_HOSTS` (gắn `TMNC-EXCEPTION`); email giả ⇒ `@tsumind.com`; allowlist nhóm TẠM tới TM11 (đường `legacyExempt` trên tên cũ, route Worker, tệp cầu nối) + TẠM tới TM10 (hộp thư `@tsudev.com`) ⇒ full 1340 → 1053; CORS R2 ⇒ `console.tsumind.com` (lỗi thật từ TM5b, đã áp production 04/12)
  - [ ] Còn 1053 (đo 04/12): `docs/` (~280), `ecosystem.ts`/`pkgCatalog.generated.ts`/`metadata.json`/`build-eco-icons.js` (website + kho gói chưa sống tên mới - TM9), cầu nối auth-service (gắn `TMNC-EXCEPTION`), `.github/` + `data/ung-ho.json`, `release-tag.js`, `deploy-frontend.js` (tệp bảo vệ - PR riêng, chủ dự án Approve), `install.*` (B10), `trust.json` (HSTS preload/SSL Labs đo cho tên cũ - cần đo tên mới), cùng chữ `tsudev` không kèm `.com`
  - [ ] (cũ) Còn 1340: tên miền `tsudev.com` (B9/TM11 ⇒ gom một chỗ + `TMNC-EXCEPTION`), tên repo cũ bất khả xâm phạm, winget `tsudev.cwico` (B10), chữ hiển thị/chú thích `tsudev` còn sót (vd. `scripts/noi-dung-he-sinh-thai.js`, `install.ps1/sh` thông báo), `.github/workflows/ci.yml:243` (tệp nhạy cảm, PR riêng)
  - [ ] (cũ) Full còn 1846 dòng (03/12): frontend-main 277, auth-service 241, packages/ui 155, content 78, console 57 - phần lớn tên miền `tsudev.com`/định danh cầu nối giữ tới TM11 ⇒ gắn `TMNC-EXCEPTION` hoặc đổi theo TM7b B9

Nghiệm thu: phiếu TM7 mục 6.

## Phase TM5 - Issuer theo host + `id.tsumind.com` + cắt canonical B9 (phiếu TM56/UIF1B, ADR-0006)

Kế hoạch chủ dự án duyệt 01/12/2026. Mỗi Phase con một PR + một ngữ cảnh.

### TM5a - backend hai issuer (hành vi đang chạy không đổi)

- [x] `siteUrls.ts`: `OIDC_ALT_MAIN_URLS`, `allMainUrls`, `idUrlFor`
- [x] `oidc.ts`: mỗi issuer một provider (chung adapter/khoá/cookie), chọn theo `X-Forwarded-Host` trong danh sách; summary trả `issuer`; finish theo `returnTo`
- [x] Quyền lợi: `iss`/`htu` theo host, `aud` RP nhận mọi tên
- [x] Passkey: rpID chính tắc cho khoá mới, kiểm nhận rpID cũ, `rp` gợi ý ở login-options, cột `rpId` (migration `20261201190000_passkey_rpid`), `legacyRp` ở list
- [x] Test: `tm5HostIssuers.test.ts`, `oidc.node.test.mjs` (discovery/JWKS/iss theo host); ADR-0006; `render.yaml` `OIDC_ALT_MAIN_URLS`
- [x] Neon migrate TRƯỚC khi gộp (dump `truoc-tm5a-20261201-1835`); CI xanh; gộp #445 `6943eb2`; Render live 19:00 01/12
- [x] Đo 01/12: `tsudev.com/oidc` discovery không đổi; Render + `X-Forwarded-Host: tsumind.com` ⇒ issuer `https://tsumind.com/oidc`, JWKS trùng

Nghiệm thu: CI xanh, hai điều đo ở trên đạt.

### TM5b - cắt canonical `tsumind.com` + cổng `id.tsumind.com` (B9)

- [x] topology `prod.domain=tsumind.com` + `legacyDomains`/`legacyExempt`; biến wrangler/.env.production/render.yaml (đảo chính tắc) + `SITE_URL`/`siteUrl()` (issuer từng tự rơi về tsudev.com)
- [x] proxy 301 host cũ (trừ `/api/`, `/oidc/`, `/.well-known/`, `install.*`); `id.tsudev.com`/`console.tsudev.com` 301
- [x] `/oidc` proxy + BFF quyền lợi chuyển host request (trong danh sách) - `lib/issuerHost.ts`
- [x] Đồng ý cho issuer cũ: khẳng định HMAC 60s + GET tới `tsudev.com/oidc/interaction/<uid>/confirm`
- [x] `/.well-known/webauthn` (ROR); login lối phụ passkey cũ; badge `legacyRp` ở Bảo mật
- [x] Kèm phiếu TM10M: `MAIL_FROM`/`MAIL_REPLY_TO` `@tsumind.com` trong render.yaml + mặc định mailer
- [x] XK2 4.1: xoay `NEXTAUTH_SECRET` (Worker main/id/console) + `INTERNAL_IDENTITY_SECRET` (Worker + 👤 Render) trong CÙNG lần deploy (03/12)
- [x] Deploy (Render → main/id/console) 03/12: #457 `1101113`, Worker `9991ab07`/`a9056bf7`/`a30d8b3f`
- [ ] 👤 đổi callback GitHub sang `https://tsumind.com/api/auth/callback/github` (đã nhắn 03/12)
- [x] Đo điều 1-2 UIF1B + 301/miễn trừ/ROR/providers (03/12) ⇒ "issuer theo host: BẬT" ghi UIF1B mục 3
- [ ] 👤 Đo điều 3 (PKCE thật trên `tsumind.com` + luồng issuer cũ qua khẳng định HMAC) ⇒ "issuer theo host: BẬT" vào UIF1 4.2, nhắn `tsumind-ui-flutter` + `tsutramon` (đã hỏi 02/12: refresh token issuer cũ, URL JWKS/entitlements mới, hạn scope `tsudev.*`)

### TM5C - việc còn lại sau TM5b (phiếu `20261203-TM5C`, làm trước NN1)

- [x] GitHub callback ⇒ `https://tsumind.com/api/auth/callback/github` (👤 bấm, chủ dự án thử đăng nhập GitHub) - XONG 03/12
- [x] Đo điều 3 UIF1B: `scripts/tm5b/do-pkce.mjs` (agent viết) + 👤 đăng nhập một lần; cả issuer mới và issuer cũ (khẳng định HMAC) - ĐẠT cả hai 03/12, UIF1B ĐÓNG
  - [x] Lỗi phát hiện khi đo: trang đồng ý ở cổng `id.` trả 403 `origin` (meta `no-referrer` ⇒ `Origin: null`) - sửa `strict-origin` + test, deploy Worker id (#460)
  - [x] Lỗi 2: `form-action` của cổng chặn chặng tới `redirect_uri` ⇒ trang chuyển tiếp 200 ở host chính (`lib/oidcResume.ts`), deploy Worker main (#463, `8afa5dc6`)
- [x] Đóng XK2: `kid` phát hành KHAC (4.4); `TOTP_ENCRYPTION_KEY` production không giải được bằng khoá dev cũ (0/2) ⇒ GIỮ, phiếu ĐÓNG (4.5, 03/12)
- [x] GI1T: noleak-inspect + gitleaks, 👤 xem tệp, đổi tên `scripts/console-env-sync.sh` + PR - XONG 03/12
- [x] TMP1: liệt kê tên, xoá thư mục tạm cũ (giữ nếu có dump/backup) - XONG 03/12, không có dump
- [x] Deploy `canh-site-cron` (`SITE_URL=https://tsumind.com`) - XONG 03/12, version `84b71d9b`, `/dem` 200

## Hàng đợi phiếu 02/12/2026 (xếp ở phiên `tsudev-19`, 03/12)

| Phiếu    | Việc còn lại                                                                                                                                               | Khi nào                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| TM10M    | XONG cùng TM5b                                                                                                                                             | -                               |
| UT1      | XONG: không job macOS/iOS/Linux nào (đo 03/12); `/apps` theo ADR-0009 từ PH3                                                                               | -                               |
| TMP1     | XONG 03/12 (TM5C): đã xoá ~146 MB, không có dump                                                                                                           | bất kỳ                          |
| GI1T     | XONG 03/12: chủ dự án xem - chỉ là mã ⇒ đổi tên `scripts/console-env-sync.sh` + PR                                                                         | -                               |
| NN1      | XONG 03/12: `docs/architecture.md` → `docs/ARCHITECTURE.md` (cổng 5g đòi đúng tên) + 3 mục; 3 dòng `AGENTS.md` B.1; khoảng trống ⇒ NN1b                    | -                               |
| TK1-ADR3 | Phase **TK2**: xếp tầng token trong `AGENTS.md` B.1, đích tầng 0 (workflow deploy CI + Environment secret 👤)                                              | sau NN1                         |
| KN1      | Sau khi bộ quy ước `v12.3.0` được tag: sync, bỏ `scripts/cho-ci.sh` riêng, `npm run ci:cho` gọi `.standards/scripts/ci-cho.sh`                             | sau tag v12.3.0                 |
| NB1R     | Phase **NB1**: kiểm kê đường mạng của website, khai `network-egress.json` (Turnstile, video nhúng, OAuth là chức năng web - E5 + ADR)                      | sau TK2, trước bản phát hành kế |
| XD4R     | Sync bộ quy ước `13.5.0` ⇒ `data-product="tsudev"` → `tsumind` + test tương phản; thử Exo 2 cho tiêu đề (đo `size-adjust`); 👤 hỏi số 0 trơn riêng/toàn hệ | cùng TM7b hoặc UX3              |
| HD4R     | Gộp vào Kế hoạch huy hiệu (HH1): C4/C10/C11, `sitemap.xml`/`robots.txt`; C9 xác minh Domain `tsumind.com` (DNS TXT, 👤 Search Console)                     | hạn 10/12/2026 cùng HH1         |

## Phase TK2 - Token nền tảng theo ADR-0003 (phiếu `20261202-TK1-ADR3`, 03/12/2026)

- [x] Bộ quy ước đã có ADR-0003 (`v12.1.0` ⊇ `v10.11.0`) - không cần sync thêm
- [x] Kiểm kê chỗ đọc token (grep tên tệp/biến): deploy 3 Worker, `cloudflare-access-console.sh`, `console-env-sync.sh`, `r2:cors`, Neon/Render/Resend
- [x] Xếp tầng ⇒ bảng ở `AGENTS.md` B.1; `cloudflare.env` (hạ tầng) KHÔNG dùng để deploy (test canh)
- [x] `scripts/cloudflare-token.js` + `deploy-frontend.js`: môi trường (tầng 0) → `cloudflare-tsumind-workers.env` (tầng 1) → OAuth `wrangler-tsudev`; `--kiem` chỉ đọc (token sống, account ghim, đủ quyền theo Worker); test `apps/frontend-main/test/cloudflareToken.test.ts`
- [x] Đo `--kiem` 03/12: `id`, `console` ĐẠT bằng tầng 1; `frontend-main` thiếu R2 (403) + D1 (401) ⇒ OAuth (khớp account)
- [x] 👤 Chủ dự án thêm `Workers R2 Storage: Edit` + `D1: Edit` cho token `tsumind-workers-deploy-20261202` (03/12) ⇒ `--kiem` đạt cả 3 Worker bằng tầng 1
- [x] Deploy thật `tsudev-console` bằng tầng 1 (03/12, version `c9e59f61`): `console.tsumind.com`/`console.tsudev.com` 302 về Access, `tsumind.com` 200
- [x] HT1: sổ hạn thiếu `render.env`, `neon.env`, `tsudev/resend.env` - đã gửi phiếu `20261203-HT1T` cho bộ quy ước

Nghiệm thu: `--kiem` đạt cả 3 Worker bằng tầng 1; một lần deploy thật đạt; bảng tầng ở `AGENTS.md` B.1.

## Phase TK2b - Tầng 0: deploy production qua CI (đích ADR-0003)

- [ ] 👤 GitHub Environment `production` (chỉ nhánh `main`, required reviewer chủ dự án - dữ liệu D2) + secret `CLOUDFLARE_API_TOKEN` (token CI RIÊNG, nhóm workers + R2 + D1, hạn <= 30 ngày, ghi sổ hạn)
- [ ] Workflow `deploy.yml` (`workflow_dispatch` + `environment: production`, action ghim SHA) gọi `scripts/deploy-frontend.js` - đường token môi trường đã có; ⛔ chạm workflow ⇒ cổng Bảo vệ bản quyền
- [ ] Bỏ đường OAuth `wrangler-tsudev` khi tầng 0/1 đủ

## Phase TK2c - Token Render/Neon sau HD7W (phiếu `20261203-HD7W`, 03/12/2026)

- [x] `AGENTS.md` B.1: `render.env` → `~/.config/tsumind/render.env`, `neon.env` → `~/.config/tsumind/neon-tsumind.env` (+ cách nạp/thử, bẫy
      `channel_binding`, xoay Neon phải sửa Render cùng lúc); script/tài liệu vận hành trong repo không còn trỏ đường cũ (grep 03/12: chỉ
      nhật ký/phiếu cũ - giữ nguyên làm lịch sử)
- [ ] Xác nhận key Neon `20261105-api-key-neon` là secret `NEON_API_KEY` của Worker `canh-site-cron` (đối chiếu "Last used" sau một nhịp cron)
- [ ] 👤 Tạo key Neon project-scoped (project `tsudev`, chỉ đọc hạn mức) tên `canh-site-cron-YYYYMMDD` ⇒ `npm run cron:secret-neon` ⇒ đo cổng
      hạn mức chạy ⇒ xoá key cũ (chuyển trước, thu hồi sau) ⇒ `so-han.py them` (xoay 90 ngày)
- [ ] Tách role Neon: `tsumind_backend` (Render) và role máy agent (migrate) thay `neondb_owner` dùng chung - tối thiểu quyền 12.4; cần
      migration quyền + 👤 sửa `DATABASE_URL` Render

Nghiệm thu: không tệp vận hành nào trỏ `~/.config/tsudev/{render,neon}.env`; key Neon có hạn + trong sổ hạn; backend và máy agent khác role.

## Phase NN1b - Khoảng trống ngôn ngữ mạnh 5.2 (từ NN1, 03/12/2026)

- [ ] `packages/trust-crypto`: tách ba hàm FFI `unsafe extern "C"` ra mô-đun riêng, `// SAFETY:` từng khối, lõi `#![deny(unsafe_code)]` (crate có FFI nên `forbid` chỉ đặt ở mô-đun lõi); dựng lại + commit `.wasm` (job WASM so khớp)
- [ ] Job WASM thêm `cargo clippy -- -D warnings` + `cargo audit`/`cargo deny` (⛔ chạm workflow - cổng Bảo vệ bản quyền, chờ chủ dự án duyệt)
- [ ] `docs/THREAT_MODEL.md` (STRIDE) tổng hợp từ `docs/security-plan.md` + ADR - đúng tên chuẩn

Nghiệm thu: job WASM xanh với clippy/audit; bảng 5.2 ở `docs/ARCHITECTURE.md` hết "Khoảng trống".

## Phase UX3 - Giao diện/bố cục tsumind.com: việc còn mở (gom 03/12/2026)

Rà 03/12/2026 mọi phiếu/kế hoạch giao diện. Kế hoạch gốc ĐÃ CHỐT, không thiết kế lại: phiếu `20261119-65` (P4-P9), phiếu
`20261124-UX1` (UX1-a..g), `docs/thiet-ke/tsu-tdd-v2.md` chương 4-13 + 23. Đã xong: P1-P3 (rà quét, TDD v2.0), P4 trừ PR 4.3
(UX1-a/b/d: Studio, trình soạn, E2E), UX2-a/b/c (chống nháy, nền Sáng giấy, hoạ tiết), STD50 (bố cục `cong`), ECO1-a.
⚠️ TDD v2.0 viết TRƯỚC ADR-0005: `/settings/*` nay ở `apps/id`, admin + Studio ở `apps/console` ⇒ ánh xạ lại cột "file sẽ sửa".
Mỗi mục dưới một Phase/một PR, theo thứ tự:

- [x] **Quyết định bản sắc** - ADR-0007 (03/12/2026, chủ dự án ủy quyền agent chọn): giữ hệ token hiện tại (đen `#0A0A0A` + xanh
      lơ logo, Be Vietnam Pro, Chivo Mono, "TsuMIND"); lấy từ sổ tay phần logo/OG/favicon/giọng văn; lệch sổ tay ⇒ phiếu `XD` bộ quy ước
- [ ] UX3-a = UX1-e/P5 PR 5.1-5.3: `RoleGate` + `AdminLayout` (rà lại ở `apps/console`), header mới (mega-menu Hệ sinh thái bấm-để-mở,
      `CommandPalette` Ctrl+K dùng `/api/search`, menu tài khoản), `SettingsLayout` 8 mục + `StickyBar` ở `apps/id`
- [ ] UX3-b = P5 PR 5.4-5.6: phiên 14 ngày + BFF kiểm `Origin`; axe + cuộn ngang trong `smoke.spec.js`; ⛔ chân trang lưới icon app (cổng bản quyền)
- [ ] UX3-c = UX1-f/P6: `/apps/[slug]`, `/install`, docs 3 cột + mục lục, blog theo chuyên mục/thẻ, `/changelog`, `/security` + `security.txt`, trang lỗi
- [ ] UX3-d = UX1-g: Lighthouse CI LCP ≤ 2,5 s / CLS ≤ 0,1
- [ ] UX3-e = UX1-c/PR 4.3: tải ảnh WebP lên R2 - ⛔ 👤 tạo bucket media + miền (nay `media.tsumind.com`, không `media.tsudev.com`)
- [ ] P7 (CÓ migration, Neon TRƯỚC merge) → P8 (báo cáo nội dung, xuất dữ liệu, nhật ký) → P9 (header A+, CSP nonce, uptime) theo phiếu 65
- [ ] Đóng phiếu cũ còn "MỞ" đã xong thực chất: `20261110-05`, `20261125-UX2` (đo production sau UX2-b)

Nghiệm thu mỗi mục: tiêu chí ở phiếu 65 / TDD 23 + `budget:js` + axe 0 critical/serious hai chế độ + 390 px không cuộn ngang.

## Phase UX3-n - Hoạ tiết theo thể loại thay nền gradient (chủ dự án yêu cầu + uỷ quyền agent chọn phương án, 05/12/2026)

Thứ tự đã chốt (agent chọn theo uỷ quyền 05/12): **UX3-n → UX3-a..d (gồm `/settings/profile`) → Phase TEAM**.
Lý do: UX3-n nhỏ, thấy ngay và tạo ra hệ hoạ tiết dùng lại cho cả site; UX3-a..d theo TDD v2 đã đo lỗi thật; TEAM cần migration + ADR.

- [x] Bỏ `linear-gradient` ở `HomeShowcase.tsx` (4 thẻ + băng chuyền trò chơi) và `EcoIcon.tsx` (nền phẳng `tint[0]` + hoạ tiết `tint[1]`)
- [x] Hệ hoạ tiết SVG theo thể loại, vẽ bằng token (không hex, không ảnh ngoài ⇒ không đụng CSP/`budget:js`): Ứng dụng = lưới
      mạch, Tài liệu = dòng kẻ giấy, Blog = vân chữ/dấu ngoặc kép, Trò chơi = lưới điểm ảnh; độ đậm thấp, một nền liền mạch.
      Chốt kỹ thuật: `.tsu-pt` ở globals.css - ô lặp SVG data URI làm MASK trên nền token, vẽ ở `::before` của chính thẻ cha
      (bản đầu là component SVG nội tuyến: +0,9 KB JS mỗi trang ⇒ trượt `budget:js`, bỏ)
- [x] Dùng chung cho thẻ app `/apps` (`EcoAppCard`) theo danh mục `ecosystem.ts` (`tsu-pt-<category>`, độ đậm ×0,35 vì `--text-muted` Tối)
- [x] `prefers-reduced-motion` tắt hiệu ứng chuyển động của hoạ tiết (trượt một ô bằng `mask-position` khi rê chuột)
- [x] Ảnh trước-sau 390/1366 Sáng + Tối vào `docs/thiet-ke/anh/` (`ux3-n-*.webp`; ảnh "trước" chụp từ tsumind.com = `main` `9dcdc59`)

Nghiệm thu: `contrast.test.ts` (chữ trên nền hoạ tiết đạt AA hai chế độ), axe 0 critical/serious, 390 px không cuộn ngang, `budget:js` không tăng.

Đo 05/12/2026: `test/categoryPattern.test.ts` (đọc `--pt-a`/`--pt-k` từ CSS, đo chữ trên nền phủ hoạ tiết tối đa hai chế độ - 25 test xanh,
tăng `--pt-a` mạch in lên 0,4 ⇒ 3 test đỏ); axe 0 critical/serious (`/`, `/apps` × 390/1366 × Sáng/Tối); 390 px không cuộn ngang;
`budget:js` `/` 157,7 KB, `/apps` 154,4 KB = đúng `main` (byte gzip chênh +10/+11 B do tên lớp).

## Phase TEAM - Trang Đội ngũ + hồ sơ công khai người đóng góp (chủ dự án yêu cầu 05/12/2026; sau P7)

Quyết định agent (uỷ quyền 05/12; bảo mật/riêng tư đặt trước): hồ sơ công khai **chỉ tự bật (opt-in, mặc định tắt)** và chỉ cho
AUTHOR+ hoặc người có đóng góp GitHub vào repo hệ sinh thái - không mở cho mọi tài khoản (giữ tinh thần LG-02, chống spam/mạo danh).

- [ ] ADR của repo `docs/adr/0008-ho-so-cong-khai.md` (khác ADR-0008 bộ quy ước): sửa LG-02 + mục "Không làm" của TDD v2 (bỏ loại trừ `/authors/[username]`, đặt tên `/people/[username]`; `/author*` cũ đã 308 sang `/studio`)
- [ ] Migration (Neon TRƯỚC merge): cờ `profilePublic`, liên kết GitHub đã xác minh qua OAuth (không tự khai), trường giới thiệu/liên kết
- [ ] `/team`: lưới người đóng góp (nguồn `contributors.json` GitHub công khai + hồ sơ đã bật); `/people/[username]`: ảnh, giới thiệu,
      các app đã đóng góp (theo `ecosystem.ts`), liên kết; ISR như trang đọc công khai
- [ ] `/settings/profile`: công tắc "Hiện hồ sơ công khai" + xem trước thẻ hồ sơ
- [ ] Hồ sơ tắt/không đủ điều kiện ⇒ 404 (không lộ sự tồn tại tài khoản); `noindex` khi chưa có nội dung

Nghiệm thu: E2E bật/tắt hồ sơ, test 404 cho hồ sơ tắt, axe 0 critical/serious, ISR giữ cache khi backend lỗi.

## Phase LO1 - Cổng `id.`: điều hướng về `tsumind.com` (phiếu `20261203-LO1`, từ tsutmylink)

- [x] `SiteHeader`/`SiteFooter`/`Layout` (`packages/ui`) nhận `navBase` (prop, hoặc `NavBaseProvider` - `lib/navBase.tsx`); `apps/id/_app.tsx`
      bọc `NavBaseProvider base={MAIN_URL}` (phủ cả `AuthShell` dùng chung) ⇒ logo, Trang chủ/Ứng dụng/Blog/Tài liệu/Tải ứng dụng/`/search`,
      Giao diện/Huy hiệu và mọi liên kết tương đối của chân trang là URL tuyệt đối; `frontend-main` giữ tương đối; `/` vẫn trong `GATE_PATHS`.
      `apps/console` dùng `ConsoleLayout` riêng (không dùng header chung) - `/`, `/login` của nó là đường của chính console, không đổi
- [x] `apps/id/pages/login.tsx`, `signup.tsx`: `/terms`, `/privacy` dùng `MAIN_URL` (thêm `noreferrer` cho `target="_blank"`)
- [x] Bỏ `interest-cohort` khỏi `Permissions-Policy` (`apps/id`, `apps/console`; `tsumind.com` vốn không có - cảnh báo đo được ở đó là
      sau khi đi qua `id.`)
- [x] CSP `img-src` `CDN_SRC` (id + console) `cdn.tsudev.com` → `cdn.tsumind.com` (D-18). Đo 03/12: CẢ HAI tên chưa có DNS (miền R2
      tuỳ chỉnh chưa gắn, gắn ở UX3-e)
- [x] Test hồi quy: `packages/ui/test/navBase.test.ts` (render header + footer 3 trạng thái phiên, có/không `navBase`, quét nguồn),
      `apps/id/test/navBase.test.ts` (href tương đối của cổng chỉ là đường cổng; `_app` bọc provider; không `interest-cohort`)
- [x] E2E `e2e/tests/id-nav.spec.js` (project `app`): logo + 4 mục từ `/login` và `/settings/security`, phản hồi điều hướng đầu tiên từ
      site chính và không 3xx - CHƯA chạy được ở máy (Postgres dev `~/.tsudev/pgdata` báo `control file appears to be corrupt`) ⇒ đo ở
      CI job `e2e-app`
- [x] Sau deploy `id` + đo production theo phiếu mục 6 (03/12: #473 gộp `2574dc5`, E2E 10/10 trên CI; Worker `tsudev-id` `8e9b9fa1`,
      `tsudev-console` `aae26720`; tiêu chí 1 + 2 của phiếu ĐẠT - phiếu chờ tiêu chí 3 = UX3-m)

Nghiệm thu: phiếu LO1 mục 6 (đi thẳng tới `https://tsumind.com/...`, không vòng 307; hết cảnh báo `interest-cohort`).

## Phase UX3-m - Tái cấu trúc modal/thẻ ứng dụng (phiếu `20261203-LO1` mục 2C, chủ dự án yêu cầu) - XONG 03/12/2026

`EcoAppCard.tsx`, `DownloadModal.tsx`, `HomeShowcase.tsx` - chuyên nghiệp, hiện đại, nhất quán lớp nền:

- [x] `ecoAuthorship()` (`packages/ui/src/lib/ecosystem.ts`) trả `{ author, contributors, selfDeveloped }`; `ecoContributorsLabel()`;
      `ecoAuthorLine()` còn làm chữ trơn tiếng Việt ("Tác giả: TsuMIND - Tự phát triển" / "+ N người đóng góp") (+ test)
- [x] Wordmark TSUMIND: `build-assets.js` `wordmarkOf()` CẮT từ master (bỏ cú theo khe cột, bỏ đường mạch gạch chân theo khe hàng - không
      vẽ lại) ⇒ `public/brand/tsumind-wordmark{,-light}-{16,32,48}h.*`; `Logo variant="wordmark"` hai bản theo `.tsu-logo-dark/-light`
      (Tối: chữ sáng; Sáng: Midnight Navy gốc), CẢ HAI bản `alt="TsuMIND"` (bản ẩn `display:none`)
- [x] 0 người đóng góp ngoài ⇒ nhãn `success` + icon `check` "Tự phát triển"
- [x] "N người đóng góp" = `Badge tone="info"` + icon `users` (cặp `--info-ink/--info-tint` đã có trong `contrast.test.ts`, AA hai chế độ)
- [x] Thẻ app (`EcoAppCard`): `AuthorLine` dưới tên + hàng nhãn `AuthorBadges` (tác giả + danh mục) CHIẾM CẢ BỀ RỘNG thẻ (trong cột tên
      nhãn chồng 3 tầng ở mọi bề rộng); ảnh trước-sau 360/768/1366/1920 sáng + tối: `docs/thiet-ke/anh/ux3-m-the-ung-dung-truoc-sau.webp`;
      axe 0 critical/serious `/apps` 1280 + 390 hai chế độ, 0 cuộn ngang (đo 03/12 trên `next dev`); E2E `eco-cards.spec.js` cập nhật
- [x] Rà `DownloadModal.tsx` (đo 03/12 bằng trang nháp dữ liệu mẫu - Postgres dev vẫn hỏng): tab macOS/Linux gắn "· Tạm dừng" + ghi chú
      "Tạm dừng phát triển ... bản cuối, không nhận bản mới" (ADR-0009, ngoại lệ `ADR0009_CONTINUING` theo slug; `lib/releasePlatform.ts`);
      thanh tab nay có ←/→/Home/End + `tabIndex` lăn + `tabpanel` (chú thích cũ đòi mà mã chưa làm); test `releasePlatform.test.ts`;
      axe 0 critical/serious hộp thoại 360 + 1366 hai chế độ. `HomeShowcase.tsx`: không có dòng tác giả/trạng thái nền tảng, bố cục ổn
      360-1920 hai chế độ, 0 cuộn ngang - không cần sửa

Nghiệm thu: phiếu LO1 mục 6 + `contrast.test.ts` + axe 0 critical/serious hai chế độ.

Đã nghiệm thu 03/12/2026: #477 gộp `98f07cc`, deploy `deploy-2026.12.03.3`; đo production trang chủ + `/apps`, Sáng + Tối, 1280 + 390 px:
11/11 dòng "Tác giả" có ảnh chữ TSUMIND tải xong, 0 chữ "Author/Contributor", 0 cuộn ngang, axe 0 critical/serious (đo với `bypassCSP`
vì CSP production chặn chèn axe - E2E `eco-cards.spec.js` trỏ production trượt đúng ở bước đó, mọi khẳng định trước nó đạt).

## Phase TM7b - Phần chờ (làm ngay khi điều kiện đạt, không chờ phiếu mới)

| Mục                           | Việc                                                                                                                                     | Mở khoá khi                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| B9 / TM6                      | Gom `tsudev.com` về `config/topology.json` (`prod.domain` + `legacyDomains`), đổi sang `tsumind.com`; CSP/CORS/OAuth giữ tên cũ tới TM11 | ĐÃ MỞ 01/12: `tsumind.com` 200 (TMD1 #436). Đi cùng TM5; 👤 callback OAuth + Turnstile - phiếu TM56 |
| ~~Chữ nguyên văn~~ XONG 03/12 | `TsuMIND Pro` + modal bản không chính thức (pay.ts, proRenewal.ts, proReminders.ts, appGate.ts) - sync v12.1.0, PR PH3/WEB1              | -                                                                                                   |
| `data-product="tsudev"`       | Đổi sang bảng `tsumind.json` nếu chủ dự án chọn màu TsuMIND cho website                                                                  | quyết định thiết kế (giữ màu nhấn riêng theo B5)                                                    |
| `MAIL_FROM` production        | Tên hiển thị người gửi `TsuMIND <no-reply@...>`                                                                                          | 👤 sửa biến Render; email `@tsumind.com` khi TM10 xong                                              |
| B10                           | winget/Scoop/Homebrew ID mới (`tsudev.cwico` ...) trong danh bạ `/apps`, `install.ps1`                                                   | repo sản phẩm phát hành ID mới (TM9)                                                                |
| D-19                          | `tsudev-tsudev/app-la-ban` → `tsumind-org/app-la-ban` (ecosystem.ts, contributors.json, test)                                            | app-la-ban chuyển vào org (phiếu `20261201-ACC1R`)                                                  |
| TM5                           | `id.tsumind.com`, issuer mới, Related Origin Requests cho passkey                                                                        | phiếu `20261130-TM56`                                                                               |

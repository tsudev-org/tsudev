# PLAN - repo `tsumind` (website `tsudev.com` → `tsumind.com`)

Kế hoạch theo Phase (`.standards/docs/AGENT_PROTOCOL.md` mục 4.2). Hàng đợi việc ngắn hạn vẫn ở `logs/STATE.md` và phiếu
`logs/handover/`; tệp này giữ các Phase dài và điều kiện mở khoá.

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

- [ ] topology `prod.domain=tsumind.com` + `legacyDomains`/`legacyExempt`; biến wrangler/.env.production/render.yaml (đảo chính tắc)
- [ ] proxy 301 host cũ (trừ `/api/`, `/oidc/`, `/.well-known/`, `install.*`); `id.tsudev.com`/`console.tsudev.com` 301
- [ ] `/oidc` proxy + BFF quyền lợi chuyển host request (trong danh sách)
- [ ] Đồng ý cho issuer cũ: khẳng định HMAC 60s + GET tới `tsudev.com/oidc/interaction/<uid>/confirm`
- [ ] `/.well-known/webauthn` (ROR); login lối phụ passkey cũ; badge `legacyRp` ở Bảo mật
- [ ] XK2 4.1: xoay `NEXTAUTH_SECRET` (Worker main/id/console) + `INTERNAL_IDENTITY_SECRET` (Worker + 👤 Render) trong CÙNG lần deploy
- [ ] Deploy (Render → main/id/console); 👤 đổi callback GitHub sang `https://tsumind.com/api/auth/callback/github`
- [ ] Đo ba điều UIF1B mục 1 (+ luồng issuer cũ) ⇒ "issuer theo host: BẬT" vào UIF1 4.2, nhắn `tsumind-ui-flutter` + `tsutramon` (đã hỏi 02/12: refresh token issuer cũ, URL JWKS/entitlements mới, hạn scope `tsudev.*`)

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

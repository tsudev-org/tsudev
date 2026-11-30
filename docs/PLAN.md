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
- [ ] B4 + B8: gói `@tsumind/*`, `TSUMIND_*`, `com.tsumind.*` - phiếu song song `20261201-TM7P`
- [ ] B7 cổng `NAMING_STRICT=1` trong CI - CHỈ bật khi `check-naming` full = 0 (sau B4, B9)

Nghiệm thu: phiếu TM7 mục 6.

## Phase TM7b - Phần chờ (làm ngay khi điều kiện đạt, không chờ phiếu mới)

| Mục                     | Việc                                                                                                                                     | Mở khoá khi                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| B9 / TM6                | Gom `tsudev.com` về `config/topology.json` (`prod.domain` + `legacyDomains`), đổi sang `tsumind.com`; CSP/CORS/OAuth giữ tên cũ tới TM11 | `curl -sI https://tsumind.com` = 200 (zone TM4, 👤 token Cloudflare) - phiếu `20261130-TM56`         |
| Chữ nguyên văn          | `TsuDEV Pro`, thông báo bản không chính thức (pay.ts, proRenewal.ts, proReminders.ts, appGate.ts)                                        | bộ quy ước đổi PRODUCT_POLICY 3.7/7.5/7.6 + APP_INTEGRITY 2.2-2.3 sang TsuMIND, rồi `sync-standards` |
| `data-product="tsudev"` | Đổi sang bảng `tsumind.json` nếu chủ dự án chọn màu TsuMIND cho website                                                                  | quyết định thiết kế (giữ màu nhấn riêng theo B5)                                                     |
| `MAIL_FROM` production  | Tên hiển thị người gửi `TsuMIND <no-reply@...>`                                                                                          | 👤 sửa biến Render; email `@tsumind.com` khi TM10 xong                                               |
| B10                     | winget/Scoop/Homebrew ID mới (`tsudev.cwico` ...) trong danh bạ `/apps`, `install.ps1`                                                   | repo sản phẩm phát hành ID mới (TM9)                                                                 |
| D-19                    | `tsudev-tsudev/app-la-ban` → `tsumind-org/app-la-ban` (ecosystem.ts, contributors.json, test)                                            | app-la-ban chuyển vào org (phiếu `20261201-ACC1R`)                                                   |
| TM5                     | `id.tsumind.com`, issuer mới, Related Origin Requests cho passkey                                                                        | phiếu `20261130-TM56`                                                                                |

# PHIẾU BÀN GIAO - TM5 + TM6 + TM10 (phần web): `tsumind.com`, `id.tsumind.com`, chuyển hướng từ `tsudev.com`

- **Mã phiếu**: 20261130-TM56-tsudev
- **Từ**: phiên điều phối `tsudev-standards` (phiếu gốc `20261130-TM7R`, quyết định D-14..D-18) - **Đến**: phiên agent repo `tsudev`
- **Thời điểm**: 02:30 30/11/2026
- **Trạng thái**: MỞ
- **Nhánh git**: tự tạo từ `main` (mỗi Phase một PR); nhánh `docs/cp4a-ket-qua` đang dở thì chốt nó trước
- **Đi kèm**: phiếu `20261130-TM7_doi-ten-tsudev-tsumind.md` (đổi tên trong mã repo này) - làm TM7 trước hoặc song song

## 0. Quyết định áp dụng (chủ dự án 30/11/2026, `.standards/docs/TSUMIND_MIGRATION.md` mục 0.4-0.5 sau khi đồng bộ `v10.5.0`)

- D-15: mọi `*.tsudev.com` → `*.tsumind.com` (cùng nhãn subdomain). `tsudev.com` chỉ còn 301 giữ nguyên đường dẫn, **vĩnh viễn**.
- D-14: agent được ủy quyền tự chọn phương án chuyên nghiệp, không dừng hỏi; dừng ở HARD STOP bảo mật và việc [OWNER].
- Hạ tầng Worker/D1/KV/R2 giữ tên (D-07): chỉ thêm custom domain/route.

## 1. Việc cần làm

### TM6 - Website gốc `tsumind.com`

- [x] `config/topology.json`: `prod.domain` = `tsumind.com`, thêm `legacyDomains: ["tsudev.com"]` (một nguồn sự thật, P4-T01); mọi
      nơi sinh URL đọc từ đây (canonical, sitemap, OG, JSON-LD, email link, CSP, CORS).
- [x] Mỗi Worker/Pages (`main`, `tsudev-id`, `tsudev-console`, ...): thêm custom domain `*.tsumind.com` **song song** tên cũ.
- [ ] Hiển thị + SEO: TsuMIND, logo TM2 (`.standards/assets/brand/tsumind/`), `hreflang`, `robots.txt`, `manifest.webmanifest`,
      `og-image`; danh bạ `/apps` dùng tên chuẩn và định danh `com.tsumind.*` (chấp nhận cả `com.tsudev.*` trong thời gian cầu nối).
- [ ] Trang pháp lý từ `.standards/templates/legal/` (phiếu TM3b); `/security` có Tuyên bố liên tục khoá (P7-T03: khoá ký giữ nguyên).
- [ ] Nghiệm thu: `curl -sI https://<host>.tsumind.com` = `200` cho mọi host trong topology; ghi bảng vào STATE.

### TM5 - Danh tính `id.tsumind.com`

- [x] Issuer mới `https://tsumind.com/oidc` (hoặc theo topology); **chấp nhận token của issuer cũ** tới TM11; JWKS cùng khoá.
- [x] Cookie `__Host-` theo host mới; đăng nhập lại một lần là chấp nhận được (D-08).
- [x] OAuth Google/GitHub/Apple: thêm redirect URI mới, giữ cũ. Bấm trong console nhà cung cấp là việc [OWNER] - ghi danh sách URI
      chính xác vào phiếu, làm phần mã trước.
- [x] WebAuthn: passkey gắn rpId `tsudev.com`. Dùng **Related Origin Requests** (`https://tsudev.com/.well-known/webauthn` liệt kê
      origin `tsumind.com`) để passkey cũ dùng được trên tên mới; đăng ký passkey mới với rpId `tsumind.com` và mời đổi trong
      Cài đặt › Bảo mật (không modal tự hiện). ADR mới trong `docs/adr/`.
- [x] `console.tsumind.com`: thêm vào ứng dụng Cloudflare Access (cùng policy) trước khi mở route.

### TM10 - Chuyển hướng (phần web)

- [ ] Khi TM6 nghiệm thu xong: `tsudev.com/*` → 301 `tsumind.com/*` giữ path + query, TRỪ các đường app cũ đã cài còn gọi (updater,
      API, `/oidc` issuer cũ, `/.well-known/*`, `pkg.`): phục vụ ở cả hai tên tới TM11. Danh sách miễn trừ đặt trong topology.
      Miễn trừ từ repo con (01/12/2026): tsufiles - `files.tsudev.com/phien-ban.json` BẮT BUỘC giữ 200 (updater 2.4.1
      không theo chuyển hướng); các trang khác của `files.` 301 được (tsufiles PR #156). Quy tắc 301 cấp zone phải loại đường này.
      Miễn trừ của repo này (TMD1 01/12): toàn bộ `/api/*`, `/.well-known/*`, `/install.sh`, `/install.ps1` (+ `.sha256`),
      `/oidc` issuer cũ, `id.tsudev.com` tới TM5/TM11.
- [ ] Search Console/Bing: thêm `tsumind.com`, khai đổi địa chỉ (việc [OWNER] nếu cần đăng nhập).

## 2. Phụ thuộc

| Phần                       | Chờ                                                                                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS/SSL/zone `tsumind.com` | TM4: [OWNER] cấp token Cloudflare mới (token cũ đã thu hồi trong đợt xoay 29/11). Không có token thì làm toàn bộ phần mã + cấu hình, deploy sau |
| Email `@tsumind.com`       | TM10 hạ tầng (Email Routing + Resend) - phiên điều phối                                                                                         |

## 3. Cảnh báo

- Không đổi khoá ký, JWKS, khoá Pro JWS. Không đọc/in secret; secret mới nạp bằng `wrangler secret put` qua stdin.
- Đọc `~/xoay-secret/BAT-DAU-O-DAY.md` trước khi đụng secret Worker (đợt xoay đang mở, phiếu XK1-XK3).

## 7. Kết quả xử lý (agent repo `tsudev` điền)

- **TM5 XONG - nghiệm thu 04/12/2026** (phiên bộ quy ước `tsudev-standards-ce` đo công khai, bộ quy ước PR #259; phiên `tsudev` đo lại
  cùng ngày): `tsumind.com/oidc` discovery có issuer `https://tsumind.com/oidc`, `tsudev.com/oidc` giữ issuer cũ (chấp nhận tới TM11),
  JWKS chung `kid`; `tsudev.com/.well-known/webauthn` liệt kê `tsumind.com` + `id.tsumind.com` (Related Origin Requests); cookie
  `__Host-`; callback GitHub/Google mới (Apple chưa cấu hình nhà cung cấp - không có redirect URI để thêm); `console.tsumind.com` 302
  sang Cloudflare Access; `tsudev.com` 301 sang `tsumind.com`. Mã: Phase TM5a #445, TM5b (docs/PLAN.md), ADR-0006.
- **TM6 đo 04/12/2026 sau deploy `deploy-2026.12.04.1`** (phiếu LO-0003): `/security` có Tuyên bố liên tục khoá ký, `hreflang` `vi` +
  `x-default` có trên trang chủ. Host:

  | Host                  | Mã  | Ghi chú                        |
  | --------------------- | --- | ------------------------------ |
  | `tsumind.com`         | 200 |                                |
  | `www.tsumind.com`     | 308 | về `tsumind.com`               |
  | `id.tsumind.com`      | 307 | `/login` 200                   |
  | `console.tsumind.com` | 302 | Cloudflare Access              |
  | `cdn.tsumind.com`     | -   | không kết nối được (chưa dùng) |

- TM6 CÒN MỞ: trang chủ còn link `sound`/`contact`/`compass.tsudev.com` (website tên mới chưa sẵn sàng); `data-product="tsudev"`; trang
  pháp lý chưa đối chiếu với `.standards/templates/legal/`; định danh `com.tsumind.*` ở `/apps` chưa rà. TM10: còn MỞ.

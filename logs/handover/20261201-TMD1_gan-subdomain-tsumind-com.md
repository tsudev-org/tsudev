# PHIẾU BÀN GIAO 20261201-TMD1 - Gắn tên miền `*.tsumind.com` cho repo `tsudev`

- **Từ:** phiên `tsuswico` (01/12/2026, theo yêu cầu trực tiếp của chủ dự án)
- **Tới:** phiên agent của repo `tsudev`
- **Trạng thái:** MỞ
- **Phiếu chủ (điều phối):** `~/projects/tsudev-standards/tsudev-standards/logs/handover/20261201-TMD1_hoan-thien-ten-mien-tsumind-com-va-subdomain-toan-he.md` - phiên `tsudev-standards` theo dõi, gắn chuyển hướng 301 và Access.
- **Liên quan:** phiếu `20261130-TM7_doi-ten-tsudev-tsumind.md` của repo này (mục B9), `.standards/docs/TSUMIND_MIGRATION.md`
  mục 3.1 + 4 (Giai đoạn A8: P1-T39, P1-T40) + 5 (Phase 5, 9).

## 0. Vì sao

Chủ dự án yêu cầu (01/12/2026) mỗi dự án **hoàn thiện tên miền `<nhãn>.tsumind.com`** của mình (D-15: cùng nhãn subdomain,
`*.tsudev.com` chỉ còn 301). Zone `tsumind.com` đã active (NS Cloudflare, Email Routing, TLS Full strict, WAF) nhưng **chưa có bản
ghi web nào** - không ai gắn thì mục B9 của phiếu TM7 kẹt mãi ở điều kiện "host mới trả 200".

## 1. Tên miền của repo này (kiểm kê API + DoH 01/12/2026)

| Host cũ                      | Host mới                       | Loại tài nguyên                       | Cấu hình                            |
| ---------------------------- | ------------------------------ | ------------------------------------- | ----------------------------------- |
| `tsudev.com, www.tsudev.com` | `tsumind.com, www.tsumind.com` | Worker custom domain `tsudev`         | `apps/frontend-main/wrangler.jsonc` |
| `id.tsudev.com`              | `id.tsumind.com`               | Worker custom domain `tsudev-id`      | `apps/id/wrangler.jsonc`            |
| `console.tsudev.com`         | `console.tsumind.com`          | Worker custom domain `tsudev-console` | `apps/console/wrangler.jsonc`       |

Lưu ý riêng:

- Phiếu này KHÔNG thay `20261130-TM56`; nó chốt phần gắn tên miền của TM56 mục TM6 và báo phiên điều phối khi xong.
- `tsumind.com` apex: phiên điều phối có thể dựng trang giữ chỗ nếu TM6 chưa sẵn sàng - thống nhất qua SendMessage trước khi gắn để không giành hostname.
- `console.tsumind.com` CHỈ gắn sau khi phiên điều phối báo đã thêm hostname vào ứng dụng Access (lộ trang quản trị = sự cố).
- `id.tsumind.com`: thêm hostname Turnstile, origin passkey/WebAuthn, OAuth redirect mới song song cũ (TM5, TM56 mục TM5).
- Host `auth.tsudev.com` (CNAME Render `tsudev-sso`): quyết giữ/đổi khi làm `id.tsumind.com` (TM5), ghi ở mục 5.

## 2. Việc cần làm

> **Chế độ 6b (phiếu chủ):** phiên điều phối có thể đã gắn hộ domain bằng API. Kiểm trước: `curl -sI https://<host>.tsumind.com`.
> Nếu đã gắn: bỏ bước gắn, nhưng **BẮT BUỘC** thêm dòng custom domain mới vào wrangler/cấu hình Pages của repo TRƯỚC lần deploy kế
> (deploy từ cấu hình cũ có thể gỡ domain vừa gắn), rồi làm tiếp các bước còn lại.

- [ ] **Gắn song song** tên miền mới cạnh tên cũ (KHÔNG xoá tên cũ):
  - Worker: thêm `{ "pattern": "<host>.tsumind.com", "custom_domain": true }` vào `routes` cạnh dòng cũ trong wrangler (wrangler tự tạo
    DNS + chứng chỉ; zone `tsumind.com` cùng tài khoản Cloudflare - đã đo).
  - Pages: thêm custom domain `<host>.tsumind.com` vào dự án Pages (API `pages/projects/<tên>/domains` hoặc dashboard); ghi tên dự án
    Pages + cách gắn vào tài liệu triển khai của repo để lần sau không phải dò.
  - R2: _Bucket → Settings → Custom Domains_.
- [ ] **Deploy bằng token của dự án** (`~/.config/tsumind/<repo>-cloudflare.env`, `KEY=VALUE`, 600) qua script deploy có bước kiểm chỉ-đọc.
      KHÔNG `wrangler login`/`logout`, không dùng phiên OAuth chung. Chưa có token/thiếu quyền ⇒ ghi việc 👤 vào `logs/STATE.md` với đúng
      quyền cần (`Workers Scripts:Edit` + `Workers Routes:Edit` trên zone `tsumind.com`, hoặc `Cloudflare Pages:Edit`) rồi làm phần mã trước.
- [ ] **Kiểm (P1-T40):** `curl -sI https://<host>.tsumind.com` trả **cùng mã** với host cũ, chứng chỉ khớp tên, có header bảo mật
      (HSTS do zone quyết - không tự thêm `preload`); nội dung trang giống host cũ.
- [ ] **Ứng dụng nhận cả hai tên** (giữ tên cũ tới TM11, gắn `TMNC-EXCEPTION`): CSP, CORS, OAuth redirect, danh sách host tin cậy,
      origin WebSocket/WebAuthn nếu có.
- [ ] **Bật B9** (phiếu TM7 của repo): canonical, `og:url`, `sitemap.xml`, `robots.txt`, link trong app/README/manifest đổi sang host mới
      qua MỘT chỗ cấu hình. Tên cũ vẫn phục vụ được.
- [ ] **Danh sách miễn trừ 301**: liệt kê mọi tiền tố đường mà bản app ĐÃ CÀI còn gọi vào host cũ (updater, API, tải tệp, kho gói).
      Phiên điều phối dùng danh sách này khi bật 301 `tsudev.com` → `tsumind.com` (TM10). Không có thì ghi "không có".
- [ ] Điền mục 5, nhắn phiên `tsudev-standards` (ListAgents → SendMessage; không có phiên thì để phiếu, phiên điều phối đo định kỳ).

## 3. KHÔNG được làm

- Không gỡ custom domain/route `*.tsudev.com`, không tự đặt 301 trên `tsudev.com` (phiên điều phối làm ở TM10 qua `tsumind-infra`).
- Không sửa bản ghi DNS/rule zone `tsumind.com` bằng tay hay từ repo này (IaC ở `tsumind-infra`); cần rule zone ⇒ nhắn phiên điều phối.
- Không gắn host nằm sau Cloudflare Access trước khi phiên điều phối xác nhận hostname mới đã vào ứng dụng Access.
- Không in/ghi giá trị token; không tạo/xoay token nền tảng. Không đổi tên repo/org; tên `tsudev*` cũ vẫn bất khả xâm phạm.

## 4. Tiêu chí nghiệm thu

- [ ] Mọi host mục 1: `curl -sI https://<host>.tsumind.com` = mã như host cũ, chứng chỉ hợp lệ - dán bảng đo vào mục 5.
- [ ] Host cũ `*.tsudev.com` vẫn chạy như trước.
- [ ] Build/test/cổng kiểm của repo xanh; `check-naming.sh` không báo tên mới sai.
- [ ] Mục B9 phiếu TM7 đánh dấu xong (hoặc ghi lý do chờ); danh sách miễn trừ 301 đã gửi.

## 5. Kết quả xử lý (agent repo `tsudev` điền)

- 01/12/2026, phiên `tsudev-6d` - phiên điều phối `projects-40` đồng ý KHÔNG dựng trang giữ chỗ ở apex.
- `apps/frontend-main/wrangler.jsonc` `routes` khai ĐỦ `tsudev.com`, `www.tsudev.com`, `tsumind.com`, `www.tsumind.com`
  (wrangler deploy đồng bộ đè custom domain: domain không khai bị gỡ - phiên điều phối đã thử). PR #436; deploy Worker `tsudev`
  bằng `scripts/deploy-frontend.js` (cấu hình `~/.config/wrangler-tsudev`, có bước kiểm tài khoản).

| Host                  | `curl -sI`                      | Ghi chú                                                                   |
| --------------------- | ------------------------------- | ------------------------------------------------------------------------- |
| `tsumind.com`         | 200                             | `X-Robots-Tag: noindex, nofollow` (host lạ với `NEXTAUTH_URL`), HSTS, CSP |
| `www.tsumind.com`     | 308 → `tsumind.com`             | #437 (giữ path + query, như `www.tsudev.com`)                             |
| `console.tsumind.com` | 302 → Access `purple-cake-8f2a` | sau Access; `/`, `/api/me`, `/admin` đều 302 (deploy 180decc2, #438)      |
| `tsudev.com`          | 200                             | không đổi                                                                 |
| `www.tsudev.com`      | 308 → `tsudev.com`              | không đổi                                                                 |

Chứng chỉ: CN `tsumind.com`, SAN `*.tsumind.com`, `tsumind.com`.

- `id.tsumind.com`: CHƯA - làm cùng TM5 (Turnstile hostname 👤, rpID/Related Origin Requests passkey, OAuth redirect, cookie).
- `console.tsumind.com`: XONG 01/12 (`apps/console/wrangler.jsonc` khai đủ hai tên, #438).
- B9: chưa bật - đổi `NEXTAUTH_URL`/canonical làm cookie phiên + callback OAuth đổi theo, nên đi cùng TM5 (`docs/PLAN.md` TM7b).
- Danh sách miễn trừ 301 (repo này): đường app đã cài gọi vào `tsudev.com` - TOÀN BỘ `/api/*` (`v1`, `pro`, `rp`, `versions`, `releases`,
  `oidc` - app đã cài gọi API, Pro JWS, chứng thực app; POST không theo 301 an toàn), `/.well-known/*`, `/install.sh`, `/install.ps1` (+ `.sha256`), `/oidc` issuer cũ; `files.tsudev.com/phien-ban.json` (tsufiles).
  Ghi chi tiết ở phiếu TM56 mục TM10.
- Trạng thái: MỞ một phần (`id.tsumind.com` + B9 còn lại, đi cùng TM5).

## Ghi chú phiên điều phối (01/12/2026, TMD1)

- `tsumind.com`, `www.tsumind.com` (308 → apex) đã gắn bởi phiên tsudev-6d (PR tsumind#436, #437) - ĐẠT.
- Access: ĐÃ thêm `console.tsumind.com` vào ứng dụng Access "TsuDEV console" (cùng policy/IdP/cookie, đối chiếu trước-sau không đổi gì khác). `console.tsumind.com` gắn được.
- `mta-sts.tsumind.com`: phiên điều phối đã dựng Worker riêng `tsumind-mta-sts` (repo tsumind-infra `workers/mta-sts`), testing.
- **Đã thử thực tế (Worker tạm, wrangler 4.160):** config CÓ `routes` ⇒ `wrangler deploy` ĐỒNG BỘ ĐÈ custom domain: host nào không khai trong `routes` bị GỠ. Khai ĐỦ host cũ + host mới trong cùng một lần deploy; đừng gắn qua API/dashboard rồi deploy từ config thiếu (AKB `tsumind-infra#LES-20261201-0910-9f92`).

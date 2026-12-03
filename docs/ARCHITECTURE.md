# Kiến trúc TsuMIND

Monorepo npm workspaces (`apps/*`, `services/*`, `packages/*`). Không có công cụ
build monorepo (Turbo/Nx): mọi thứ chạy qua `npm --workspace <path> run <script>`.

**Một app, ba service, một tiến trình ở production.** TsuMIND là website cá nhân
để **phát hành file cài đặt của các app tự phát triển** (SHA-256 + chữ ký
Ed25519), kèm dự án/bản quyền, blog và tài liệu. Đã gỡ: diễn đàn, chợ, tin nhắn
([refactor-personal-site.md](refactor-personal-site.md)); Toà soạn Agent AI
(29/10/2026) và Con dấu tín nhiệm (04/11/2026) -
[refactor-tsudev-2026-q4.md](refactor-tsudev-2026-q4.md) §7, §8.

## Bản đồ

```
apps/
  frontend-main/     Next.js 16 (Pages Router) + React 19 · app DUY NHẤT
                     trang chủ, dự án + tải app, blog, docs, author, admin
                     production: Cloudflare Workers qua @opennextjs/cloudflare
services/            Express + CommonJS, mỗi service một tiến trình ở dev
  content-service/   :4001  blog, docs, dự án, bản phát hành (ký + niêm phong)
  storage-service/   :4002  presign S3/R2, upload phía server, liệt kê file
  auth-service/      :4004  mật khẩu, 2FA, passkey - RANH GIỚI BẢO MẬT
  backend-bundle/    :4000  production: gộp ba service vào MỘT tiến trình (Render)
infrastructure/
  canh-site-cron/    Worker có lịch: giữ ấm Render, đo nội dung, canh hạn mức Neon
  r2/                cấu hình CORS của bucket
packages/
  @tsumind/db         Prisma schema + migration + seed (nguồn dữ liệu duy nhất)
  @tsumind/auth       kiểm danh tính + phân quyền dùng chung
  @tsumind/identity-token  hợp đồng khẳng định danh tính BFF→service
  @tsumind/trust-crypto    Ed25519 bằng Rust→WASM (ký bản phát hành)
  @tsumind/search · @tsumind/ratelimit · @tsumind/types
  @tsumind/ui         design system + tokens.css + Storybook
  brand/             ảnh gốc logo/avatar/favicon + script sinh asset
  observability/     initSentry.js · notify.js (Telegram/email)
```

## Luồng request

Ở dev, mọi thứ trình duyệt chạm tới đi qua **một cổng vào duy nhất**
(`scripts/dev-proxy.js`, cổng 8080) và phân biệt bằng subdomain. Bảng cổng:
`config/topology.json`.

```
trình duyệt
   │  chỉ gọi cùng origin
   ▼
Worker (Next): trang ISR (getStaticProps + R2 incremental cache)
          •    API route (pages/api/<domain>/[...path].ts)
   │  chuyển tiếp kèm header nội bộ + khẳng định danh tính
   ▼
backend-bundle (Render) → bảng tiền tố → content / storage / identity
   │  jose kiểm khẳng định danh tính do BFF ký (@tsumind/identity-token)
   ▼
Prisma → PostgreSQL (Neon)   ·   S3/R2 (storage + bản phát hành)
```

**Trình duyệt không bao giờ gọi thẳng cổng service.** Hai đường vào service:

- **Đọc công khai** (blog, docs, dự án) là trang **ISR**: dựng ở Worker, cache
  trong R2, dựng lại mỗi 5 phút. Backend chết thì trang vẫn trả bản cache gần
  nhất (`lib/isr.ts`, đã nghiệm thu bằng cách tắt backend - kế hoạch Q4 §6.5).
  Slug chưa từng vào cache thì không có bản cũ: `pages/_error.tsx` trả **503 +
  `Retry-After`** kèm trang "tạm thời chưa tải được", không cache. Lỗi khác vẫn 500.
- **Ghi và đọc riêng tư** đi qua route proxy; trình duyệt không tự khai được vai
  trò của mình, danh tính lấy từ phiên next-auth rồi tiêm vào header.

| Proxy                                                          | Đích            |
| -------------------------------------------------------------- | --------------- |
| `/api/identity/*`, `/api/account/*` (tự phục vụ + step-up)     | auth-service    |
| `/api/releases/<slug>/<id>` (tải về, công khai)                | content-service |
| `/api/releases/jwks` ← `/.well-known/tsudev-release-jwks.json` | content-service |

**Từ CP3 (27/11/2026) mọi thao tác điều hành nằm ở `console.tsudev.com`** (`apps/console`, sau Cloudflare
Access - [console-access.md](console-access.md)): quản trị, Studio, duyệt bài, bản phát hành, quản lý tài khoản,
đối soát thanh toán. Proxy `/api/content/*` (nhánh `admin`, `author`) và `/api/account/*` điều hành
(`useradmin`, `payadmin`, `alias`) chỉ có ở console và ký khẳng định vùng `console`; backend từ chối vùng main ở
các route đó (`requireConsole()`). `tsudev.com/admin*`, `/studio*`, `/author*` chuyển 308 sang console.
`npm run check:public-bundle` (CI) quét bản dựng công khai để không đường điều hành nào quay lại.

Proxy dùng **danh sách trắng tiền tố**: nhánh chưa khai thì 404. Bỏ sót một nhánh
là nó không chạy - an toàn hơn lỡ mở cả `/api`.

Tệp phát hành KHÔNG đi qua Worker hay Render: trình duyệt PUT thẳng vào R2 bằng
URL presign, tải về qua URL presign GET - xem [release-signing.md](release-signing.md).

## Bề mặt API

Đầy đủ trong mã (`services/*/src/index.ts`). Nhóm chính:

- **content-service** - `/api/posts`, `/api/docs`, `/api/projects`,
  `/api/releases`, `/api/projects/:slug/releases*`, `/api/author/*` (AUTHOR),
  `/api/admin/*` (ADMIN), `/.well-known/tsudev-release-jwks.json`
- **storage-service** - `/api/presign`, `/api/upload`, `/api/files`
- **auth-service** - `/api/identity/*`

Mọi service có `GET /health` (Render dùng làm health check; nó KHÔNG chạm DB).

## Dữ liệu

Một database PostgreSQL, một schema Prisma dùng chung
(`packages/db/prisma/schema.prisma`). Các service **không** có DB riêng - đây là
microservice về mặt tiến trình, không phải về mặt dữ liệu.

16 model (sau migration DROP 04/11/2026, 17 bảng của Toà soạn + Con dấu đã xoá):
nội dung `Post` `Doc` `Project` `ProjectRelease` `FileObject`; danh tính `User`
`OAuthAccount` `WebAuthnCredential` `WebAuthnChallenge` `TotpCredential`
`BackupCode` `AuthToken` `LoginAttempt` `EmailAlias` `SecurityEvent`; và
`TrustAuditLog` - **giữ lại** dù mang tên Con dấu: auth-service dùng nó làm nhật
ký thao tác quản trị tài khoản.

- Vai trò: enum `Role` = `GUEST` < `MEMBER` < `VIP` < `AUTHOR` < `MODERATOR` <
  `ADMIN` < `OWNER`. `VIP` còn trong enum (Postgres không `DROP VALUE`) nhưng
  không cấp được nữa.
- Xoá mềm: trigger Postgres chặn DELETE cứng (`deletedAt`).
- Migration đã áp dụng là **bất biến**. Thứ tự phát hành: `db:migrate` lên Neon
  TRƯỚC, merge SAU - backend có `migrationGate` thoát 1 khi DB thiếu migration.
- Đổi `schema.prisma` xong phải chạy `npm run db:generate`.

## Điểm lệch cần biết

- `services/api-gateway` xuất hiện trong TSD nhưng **không tồn tại** trong repo;
  vai trò gateway hiện do các route proxy của Next đảm nhiệm.
- **Cây thư mục theo Hình trạng B (monorepo) của
  `.standards/docs/PROJECT_STRUCTURE.md` §2 - HẾT LỆCH từ 25/08/2026.** Repo này
  là npm workspaces (`apps/` · `services/` · `packages/`, mỗi workspace có `src/`
  riêng và ranh giới build/test riêng), và quy ước v2.8.0 nay mô tả đúng hình
  trạng đó. Trước v2.8.0 quy ước chỉ có một cây `src/` chung - hình trạng của ứng
  dụng ĐƠN - nên đây từng là điểm lệch có chủ đích; đề xuất sửa từ repo này đã
  được trung tâm nhận. Hồ sơ:
  [`structure-upstream-proposal.md`](structure-upstream-proposal.md).

## Nền tảng theo giai đoạn (`LANGUAGE_SELECTION.md` 5.3, ADR-0009)

Khai ngày 03/12/2026 (phiếu `20261202-NN1`).

- **Loại sản phẩm**: website gốc của hệ sinh thái (`tsumind.com`, tên cũ `tsudev.com` 301 trừ `/api/`, `/oidc/`,
  `/.well-known/`, `install.*` - ADR-0006). Không phải website của MỘT sản phẩm; không có bản cài Windows/Android riêng.
- **Thứ tự áp dụng**: hàng "Web app" của bảng 5.3 - chỉ Website. Giai đoạn hiện tại: **Website** (đang chạy, không có giai
  đoạn kế). Không job CI dựng macOS/iOS/đóng gói Linux (cổng 5g, đo 03/12/2026).
- **Đã phát hành giữ nguyên** (5.3 điểm 2): `install.ps1`/`install.sh` (`install.tsumind.com`) là script tải app của HỆ, không
  phải nền tảng của repo này - giữ.
- **Trang `/apps`** hiển thị nền tảng từng sản phẩm theo ADR-0009: "Tạm dừng phát triển" SUY RA từ `ADR0009_PAUSED`
  (`packages/ui/src/lib/ecosystem.ts`, ngoại lệ Lotus Share Linux), dữ liệu lấy từ phiếu `WEB` của repo sản phẩm (`AGENTS.md` B.1c).
- Lịch nền tảng (ADR-0009): không có - repo không có nền tảng đang dừng.

## Website (`PRODUCT_POLICY.md` 5.1)

Repo này là trang chủ hệ sinh thái, KHÔNG phải website sản phẩm: áp 5.1 điểm 5 (kỹ thuật, SEO, header bảo mật, ngân sách
`budget:js` 170 KB, CSP băm không `unsafe-inline` cho script) cho chính trang; điểm 1-4 (website riêng mỗi sản phẩm) áp cho
repo sản phẩm, trang này chỉ liên kết tới chúng.

- **Host**: `https://tsumind.com` (chính tắc từ TM5b, 03/12/2026).
- **Kiểu hero**: bố cục `cong` + hoạ tiết `quang-sang` (STD50, #358) - tiêu đề lớn hai dòng chữ, không ảnh thiết bị.
- **Thứ tự khối trang chủ** (`apps/frontend-main/pages/index.tsx`): hero → "Sản phẩm của TsuMIND" (lưới thẻ, mở website riêng
  từng app) → "Dự án của TsuMIND" (ẩn khi trống) → "Bài viết nổi bật" (ẩn khi trống) → khối "Tải về rồi mà Windows cảnh
  báo?" (cài qua trình quản lý gói). Lưới danh mục nằm ở đầu `/apps` (UX2-a, 25/11/2026).
- Việc giao diện còn mở: `docs/PLAN.md` "Phase UX3".

## Ngôn ngữ mạnh - đối chiếu `LANGUAGE_SELECTION.md` 5.2 (03/12/2026)

Dự án đang chạy giữ stack (mục 8 điểm 5); bảng dưới chỉ ghi đạt/khoảng trống. Khoảng trống ⇒ `docs/PLAN.md` "Phase NN1b".

| Quy tắc 5.2                                                                                                              | Hiện trạng                                                                                                                                                                  | Kết luận                |
| ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1. TS `strict` + `noUncheckedIndexedAccess`                                                                              | `tsconfig.base.json` bật cả hai, mọi workspace `extends`; `typecheck` + `typecheck:ts7` trong CI                                                                            | Đạt                     |
| 2. Mã mới đọc dữ liệu không tin cậy an toàn bộ nhớ + fuzz                                                                | TypeScript (BFF, service) + Rust→WASM (ký Ed25519); không C/C++. Không có bộ phân tích định dạng tệp tự viết (tệp phát hành chỉ băm + ký, không phân tích) ⇒ không cần fuzz | Đạt                     |
| 3. Rust `forbid(unsafe_code)` ở lõi, `unsafe` chỉ ở mô-đun FFI có `// SAFETY:`, `clippy -D warnings`, `cargo audit/deny` | `packages/trust-crypto/src/lib.rs` trộn lõi và ba hàm FFI `unsafe extern "C"` (có doc `# Safety`, chưa có `// SAFETY:` từng khối); job WASM chỉ `cargo test`                | **Khoảng trống** ⇒ NN1b |
| 4. Cảnh báo = lỗi trong CI                                                                                               | `eslint --max-warnings 0`, `tsc --noEmit` (typecheck)                                                                                                                       | Đạt (Rust: xem 3)       |
| 5. Kiến trúc bảo mật từ bản đầu                                                                                          | `docs/security-plan.md` + ADR; CSP băm, Argon2id, khẳng định danh tính HMAC, ký phát hành do máy chủ. Thiếu `docs/THREAT_MODEL.md` (STRIDE) đúng tên chuẩn                  | **Khoảng trống** ⇒ NN1b |
| 6. Định dạng/giao thức mang phiên bản + tên thuật toán                                                                   | Chữ ký phát hành mang `kid` + JWKS `alg: EdDSA`; khẳng định danh tính BFF→service là JWT mang `alg` trong header, bên kiểm ghim `algorithms` (`@tsumind/identity-token`)    | Đạt                     |

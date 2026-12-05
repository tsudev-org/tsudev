# Xác thực & phân quyền

Ba lớp riêng biệt, hay bị lẫn:

1. **Phiên trình duyệt** - NextAuth, cookie `httpOnly` trên `.tsudev.com`.
2. **Danh tính gửi xuống service** - khẳng định có chữ ký do BFF ký.
3. **Phân quyền** - cột `User.role` trong DB, fail closed.

Xác thực do **codebase tự quản lý**: không có nhà cung cấp danh tính ngoài, không
có origin `auth.*`, không có biến issuer/client-id/client-secret nào cần đặt.

## 0. Cổng xác thực `id.tsudev.com` (CP4a, 27/11/2026)

Chuẩn tsudev-standards v9 `AUTH_AND_ACCOUNT` mục 2.1 "một cổng đăng nhập" + ADR-0005. Mọi trang nhận thông tin đăng
nhập hoặc quản lý tài khoản nằm ở Worker `tsudev-id` (`apps/id`): `/login`, `/signup`, quên/đặt lại mật khẩu, xác minh
email, đổi email, thu hồi phiên, `/settings/security`, `/settings/profile`, trang đồng ý OIDC `/oidc/interaction/<uid>`.

- tsudev.com chuyển 308 các đường đó sang cổng (`apps/frontend-main/next.config.js` `ID_PAGES`, giữ vô thời hạn);
  `npm run check:public-bundle` chặn bản dựng của main có lại trang nào trong số đó.
- **Bất biến**: issuer `https://tsudev.com/oidc`, rpID passkey `tsudev.com` (passkey cũ chạy ở `id.` vì `expectedOrigin`
  là danh sách main + id - `services/auth-service/src/passkey.ts`), URL app đã ghim.
- NextAuth dùng CHUNG một module, tách theo `NEXTAUTH_ZONE`: `id` có mật khẩu, passkey, QR; main chỉ còn Google/GitHub.
  CP4a giữ cookie phiên `next-auth.session-token` Domain `.tsudev.com` (cùng `NEXTAUTH_SECRET`) để main và console đọc
  được phiên - không ai bị đăng xuất. CP4b đổi sang cookie `__Host-` của cổng + main/console thành RP OIDC.
- **Cầu OAuth** `tsudev.com/oauth-start` (không ô nhập): callback Google/GitHub còn đăng ký ở tsudev.com, nên nút ở cổng
  đi qua NextAuth của main. Gỡ ở CP4b khi 👤 đổi callback sang `id.`.
- **Đồng ý OIDC**: cổng đọc tóm tắt THEO UID (`GET /api/identity/oidc-summary/:uid`); Cho phép/Từ chối là FORM POST về
  `tsudev.com/oidc/interaction/<uid>/confirm` để cookie `_interaction` (host tsudev.com) đi kèm - biết uid thôi không
  hoàn tất được luồng của trình duyệt khác. `pages/api/oidc-consent.ts` kiểm Origin (main/id), trả 303.
- Đích quay về sau đăng nhập: chỉ đường tương đối hoặc ba origin của hệ (`safeReturn`, callback `redirect` của NextAuth).
- Link trong thư tài khoản trỏ cổng (`services/auth-service/src/siteUrls.ts` `idUrl()`, suy `id.<host main>` nếu không
  đặt `ID_URL` - production không cần biến Render mới).
- Khẳng định danh tính của cổng ký bằng vùng RIÊNG `id` (`INTERNAL_IDENTITY_SECRET_ID`, `aud` `tsudev-services:id`):
  quyền ngang main, không qua route điều hành (`requireConsoleZone`), Worker cổng không giữ khoá vùng main. Backend
  thiếu biến đó ⇒ khẳng định vùng id 401 (test `services/auth-service/test/idZone.test.ts`).

## 1. Phiên trình duyệt - NextAuth

`apps/frontend-main/pages/api/auth/[...nextauth].ts`.

Ba provider:

| Provider          | Dùng khi                                             |
| ----------------- | ---------------------------------------------------- |
| `credentials`     | tên đăng nhập/email + mật khẩu (+ mã 2FA nếu đã bật) |
| `passkey`         | WebAuthn - chữ ký đã được auth-service kiểm          |
| `github`/`google` | chỉ được thêm KHI ĐỦ biến môi trường                 |

Provider OAuth thiếu biến thì **không được thêm vào** thay vì được dựng ra rồi
không đăng nhập được - một nút bấm câm là lỗi khó chẩn đoán hơn một nút vắng mặt.

- `session.strategy = 'jwt'`. Cookie `httpOnly: true` khai **tường minh**:
  next-auth gộp cấu hình cookie NÔNG ở cấp tên cookie, nên khai `sessionToken`
  là thay thế trọn gói mặc định - kể cả `httpOnly` nằm bên trong. Bỏ dòng đó là
  cookie phiên đọc được bằng JavaScript.
- `pages.signIn = '/login'` - trang của chính site, không phải trang mặc định.
- `NEXTAUTH_COOKIE_DOMAIN` do `config/topology.json` sinh; đừng đặt tay.

**Không có provider dev nào.** Đăng nhập ở local đi qua đúng đường của
production: mật khẩu Argon2id trong DB. Tài khoản dev do `npm run db:seed:dev`
đặt (`tsudev` ADMIN · `alice` MEMBER · `bob` AUTHOR, mật khẩu `tsudev-dev-2026!`).

> Bản trước có provider `e2e-dev` nhận **bất kỳ username nào** với mật khẩu
> `devpass`, gác sau một cờ môi trường bỏ qua xác thực. Ngày 16/08/2026 bản
> production đã mang theo cờ đó. Cả provider lẫn cờ đã bị gỡ khỏi mã nguồn.

## 2. Danh tính gửi xuống service

`packages/identity-token` - dùng chung giữa bên ký và bên kiểm.

BFF đọc phiên next-auth, ký một JWT HS256 hạn **120 giây**, gửi trong
`Authorization: Bearer`. `packages/auth` kiểm nó. Người dùng không bao giờ giữ
token này.

Claim:

| Claim  | Nghĩa                                                             |
| ------ | ----------------------------------------------------------------- |
| `sub`  | tên đăng nhập - service tra `User` theo giá trị này               |
| `role` | **CHỈ ĐỂ THAM KHẢO**, không phải nguồn phân quyền                 |
| `sv`   | `sessionVersion` lúc đăng nhập, đối chiếu với DB để thu hồi phiên |

`INTERNAL_IDENTITY_SECRET` (≥32 ký tự) phải **giống nhau** ở Cloudflare Workers
và Render. Lệch nhau ⇒ mọi đường ghi đã xác thực trả 401.

> Bản trước gửi danh tính bằng header thuần `x-dev-user`, mà service chỉ đọc
> header đó khi `AUTH_DEV_BYPASS=true` - biến không đặt ở production. Hệ quả là
> hai lỗi ngược chiều: production 401 ở mọi đường ghi, còn bật cờ lên thì một
> dòng header cấp quyền ADMIN.

### Ranh giới của từng service

- `content-service`: `/api` dùng **xác thực TUỲ CHỌN** - có Bearer thì kiểm, không
  có thì đi tiếp. Blog/tài liệu/dự án là nội dung công khai và SSR gọi không kèm
  token. Đường ghi nằm dưới `/api/admin` và tự gọi `requireAdmin()`.
- `storage-service`: `requireRole('MEMBER')` theo từng route.
- Đường ghi của AUTHOR dưới `/api/author/*` tự gọi `requireAuthor()` (đọc) và
  `requireVerifiedAuthor()` (ghi - đòi email đã xác minh).
- `auth-service`: **không có endpoint công khai nào**; mọi thứ đi qua BFF.

## 3. Phân quyền

**MỘT nguồn sự thật: cột `User.role`.** Thang: `GUEST` < `MEMBER` < `VIP` <
`AUTHOR` < `MODERATOR` < `ADMIN` < `OWNER`. `VIP` còn trong enum (Postgres không
`DROP VALUE`) nhưng không cấp được nữa - nó là vé vào Con dấu tín nhiệm, đã gỡ.

`requireRole(role)` từ `@tsumind/auth` **fail closed**, không có biến môi trường
nào tắt được. Lỗi DB cho 503, không phải "cho qua". Claim `role` trong khẳng
định KHÔNG nâng được quyền - có test canh.

Muốn dùng lại vai trò từ token của nhà cung cấp bên ngoài thì phải ánh xạ sang
`User.role` TRƯỚC. Đừng dựng hệ thứ hai chạy song song: bản trước đã có, gác sau
`REQUIRE_ROLE_ENFORCEMENT`, và nó chưa bao giờ hoạt động ở production.

### Đường nâng vai trò: chỉ còn trang quản lý tài khoản

`/api/identity/useradmin/*` (gác `requireOwner`) - chỉ OWNER, cấp được tối đa
ADMIN. `ASSIGNABLE_ROLES = MEMBER · AUTHOR · MODERATOR · ADMIN`: CỐ Ý bỏ OWNER và
GUEST (để dữ liệu nói được bậc cao nhất là ai ghi vào bảng role cũng tự cấp
OWNER), và bỏ VIP từ 04/11/2026. OWNER cấp duy nhất bằng seed/DB.

Mã mời (đường lên VIP của Con dấu, `invite.ts`) đã gỡ cùng Con dấu 04/11/2026.

⚠️ **`token.role` của next-auth chỉ được ghi ở lần đăng nhập ĐẦU TIÊN.** Sau khi
OWNER đổi vai trò, DB nói AUTHOR còn phiên vẫn nói MEMBER. `POST /api/identity/session-state`
và nhánh `trigger === 'update'` ở callback `jwt` tồn tại đúng vì chuyện đó - vai
trò được đọc lại **từ DB**, không bao giờ từ tham số mà client truyền vào
`update()`. Trang nào lọc giao diện theo `session.role` mà không đi qua đường đó
sẽ hiển thị vai trò cũ, và triệu chứng là "đổi vai trò xong mà không thấy gì đổi".

## 4. auth-service - nơi giữ bí mật

Service DUY NHẤT đọc `User.passwordHash`. Nó tách riêng vì một ràng buộc hạ
tầng trùng với ranh giới đúng: `frontend-main` chạy trên Cloudflare Workers,
không có kết nối Postgres và không nạp được native module, nên Argon2id không
thể chạy ở đó.

| Cơ chế             | Chi tiết                                                             |
| ------------------ | -------------------------------------------------------------------- |
| Mật khẩu           | Argon2id 19MiB/2/1 (OWASP). Tối thiểu 12 ký tự.                      |
| Chống dò tài khoản | Tài khoản không tồn tại vẫn chạy một lần verify thật (`burnTiming`)  |
| Giới hạn tần suất  | Hai trục: theo IP (`LoginAttempt`) và theo tài khoản (`lockedUntil`) |
| 2FA                | TOTP tự cài trên `crypto` của Node, có test theo vector RFC 6238     |
| Mã dự phòng        | 10 mã, chỉ lưu SHA-256, dùng một lần                                 |
| Passkey            | WebAuthn qua `@simplewebauthn/server`                                |
| Token một lần      | Chỉ lưu SHA-256; đổi bằng `updateMany` có điều kiện `usedAt: null`   |

### Vì sao đăng nhập bằng passkey không hỏi thêm TOTP

Chữ ký WebAuthn được **trình duyệt buộc vào tên miền**. Một trang giả ở
`tsudev-login.example` không lấy được chữ ký dùng cho `tsudev.com`, kể cả khi
người dùng bị lừa hoàn toàn. Mật khẩu và TOTP đều không có tính chất đó. Bắt
thêm một bước nữa chỉ đổi bảo mật lấy phiền phức.

Passkey **vẫn** phải qua cổng khoá tài khoản - nếu không nó thành đường vòng
quanh chính cơ chế đó.

### Khu quản trị bắt buộc TOTP (G6)

Mọi route quản trị gọi `requireSecondFactor()` (`@tsumind/auth`) SAU khi kiểm vai
trò: tài khoản chưa có TOTP **đã xác nhận** (`TotpCredential.confirmedAt`) ⇒ 403
`{ code: 'MFA_REQUIRED' }`, lỗi DB ⇒ 503 (fail closed). Frontend bắt mã này và chỉ
người dùng sang `/settings/security`.

**Passkey chưa được tính cho khu quản trị.** Đăng nhập mật khẩu chỉ đòi bước hai
khi có TOTP đã xác nhận, và phiên không ghi phương thức xác thực (amr) - nên tài
khoản chỉ có passkey vẫn vào được bằng mật khẩu đơn thuần. Tính passkey ở cổng
nghĩa là một mật khẩu lộ đủ để vào khu quản trị. Gỡ hạn chế này cùng step-up B3
(`docs/security-plan.md`). Bất biến cổng dựa vào có test ở
`services/auth-service/test/ownerMfaGate.test.ts`.

Các route tự bật TOTP/passkey của chính tài khoản KHÔNG gác cổng này - gác thì
ADMIN/OWNER chưa có 2FA tự khoá mình ngoài.

### Giới hạn tần suất theo tài khoản

Ngoài hai trục chống dò mật khẩu ở bảng trên, mỗi service có bộ đếm trong bộ nhớ
(`@tsumind/ratelimit`, cửa sổ 60 giây). Khoá là `sub` của khẳng định danh tính khi
request có danh tính, không thì IP do BFF đặt (lấy từ `CF-Connecting-IP`). Cần vì
BFF được miễn giới hạn theo IP (mọi người dùng chung IP egress của Worker) - trước
đây một tài khoản đã đăng nhập gọi được đường ghi không giới hạn.

| Biến                       | Mặc định  | Phạm vi                                                                                     |
| -------------------------- | --------- | ------------------------------------------------------------------------------------------- |
| `RATE_LIMIT_IDENTITY_MAX`  | 120       | mọi `/api/identity/*` của auth-service                                                      |
| `RATE_LIMIT_SENSITIVE_MAX` | 10        | route thắng bằng thử nhiều lần: mã TOTP/email, mật khẩu hiện tại, token đặt lại, đăng ký... |
| `RATE_LIMIT_ACCOUNT_MAX`   | 600 / 120 | `/api` của content-service / storage-service, chỉ request CÓ danh tính                      |

10 lượt/phút: người thật gõ sai vài lần không chạm tới, máy dò 10^6 mã TOTP cần
hơn 69 ngày. Danh sách route nhạy cảm là `SENSITIVE` trong
`services/auth-service/src/index.ts` - thêm route nhận mã/mật khẩu thì thêm vào đó.
Bộ đếm sống trong một tiến trình: đúng với `backend-bundle` hiện tại, sai nếu sau
này chạy nhiều bản sao.

### Thu hồi phiên

`User.sessionVersion` tăng khi đổi/đặt lại mật khẩu. Khẳng định mang số cũ bị từ
chối ở tầng service - nơi truy vấn `User` đằng nào cũng đã xảy ra, nên phép so
sánh miễn phí. Kiểm ở BFF sẽ tốn một truy vấn Workers → Neon cho **mỗi** request.

## 5. Tài khoản không có mật khẩu

Tài khoản có từ trước khi mật khẩu được giữ trong DB thì không có `passwordHash`. Đường tự phục hồi là
"quên mật khẩu", nhưng nó chỉ chạy khi tài khoản có email **thật** - mà
`resolveUser()` tạo tài khoản với `<username>@tsumind.local`, tên miền không nhận
được thư.

Cho những tài khoản đó:

```bash
# PRODUCTION - phải xuất DATABASE_URL TRƯỚC
set -a; . <(grep '^DATABASE_URL=' backup/production-env-2026-08-16.txt); set +a
NEW_PASSWORD='…' node services/auth-service/scripts/set-password.js <username>
```

⚠️ **Không xuất `DATABASE_URL` thì script nhắm DB LOCAL.** Nó nạp `.env` ở gốc
repo, vốn trỏ cluster dev. Chạy thiếu bước đó thì nó vẫn báo "thành công" -
thành công thật, chỉ là trên máy dev - còn cột `passwordHash` ở production vẫn
rỗng và tài khoản vẫn không đăng nhập được. Đã xảy ra thật. Script nay **in ra
host của database trước khi ghi**; đọc dòng đó.

Mật khẩu truyền qua **biến môi trường**, không phải tham số dòng lệnh: tham số
nằm trong `ps` và trong lịch sử shell.

### Liên kết Google/GitHub và danh sách nhà cung cấp (STD43, 21/11/2026)

- `GET /api/v1/auth/providers` (công khai, CORS `*`, cache 300s) trả `{ providers: [{ id, name, idp_hint }] }`
  - CHÍNH mảng provider của NextAuth (`lib/idpProviders.ts`), nên chỉ nhà cung cấp đã đủ biến mới hiện. RP dựng
    nút từ đây rồi gửi `idp_hint` vào `/oidc/auth` (bộ quy ước v4.3.0 `AUTH_AND_ACCOUNT.md` mục 3.2 + 15). Tập
    `idp_hint` phải khớp ba nơi (`lib/idpProviders.ts`, `IDP_HINTS` ở auth-service, trang `/oidc/interaction`) -
    `test/idpProviders.test.ts` canh. Apple chưa bật: chỉ làm khi chủ dự án quyết phát hành App Store.
- `/settings/security` mục "Tài khoản liên kết": liên kết KHÁC email được, vì callback OAuth gắn vào PHIÊN HIỆN
  TẠI khi có cookie ý định `tsu-link-intent` (HMAC bằng `NEXTAUTH_SECRET`, 10 phút, `Path=/api/auth`, do
  `POST /api/account-link` đặt) VÀ username trong cookie trùng phiên. Thiếu một điều kiện ⇒ luồng đăng nhập thường.
  Callback trả URL chuyển hướng nên phiên KHÔNG đổi.
- auth-service: `oauth/list` · `oauth/unlink` (step-up nếu có TOTP; từ chối gỡ lối vào cuối cùng - không mật khẩu,
  không passkey, không liên kết khác) · `oauth/link` (CHỈ BFF gọi từ callback; KHÔNG có trong `ALLOWED` của proxy
  `/api/account`). Cặp đã thuộc người khác ⇒ 409 `oauth_linked_elsewhere`, không bao giờ chuyển chủ.

### Rào chắn đường tạo / liên kết tài khoản (ACC1, 26/11/2026)

- **Tự liên kết theo email** (`oauth/upsert` nhánh 3, đăng nhập OAuth lần đầu bằng email trùng tài khoản sẵn có, nhà
  cung cấp khai `emailVerified`) CHỈ còn cho tài khoản MEMBER chưa có TOTP/passkey. Vai trò từ AUTHOR trở lên, hoặc đã
  bật TOTP/passkey ⇒ 409 `oauth_link_required` (BFF hiện `OAuthAccountNotLinked`: "đăng nhập theo cách cũ rồi liên kết
  trong cài đặt"), ghi sự kiện `oauth_autolink_blocked` và gửi thư cảnh báo cho chủ tài khoản.
- **Liên kết khi đã đăng nhập đòi step-up** (tài khoản có TOTP): trang Bảo mật gọi `oauth/link-check` qua `useStepUp`
  (401 `STEP_UP_REQUIRED` ⇒ hộp nhập mã) TRƯỚC khi rời trang; token đi trong cookie `tsu-link-intent` (ký chung HMAC) và
  `oauth/link` kiểm LẠI - ranh giới thi hành ở auth-service. Chặng ở nhà cung cấp quá 5 phút ⇒ `link_error=step_up_required`.
- **Email trùng theo hộp thư Gmail** (`services/auth-service/src/emailCanon.ts`): `gmail.com`/`googlemail.com` bỏ dấu
  chấm và `+nhãn` khi KIỂM TRÙNG ở đăng ký (im lặng + thư), OAuth tạo mới (409 `email_taken`), `useradmin/create`
  (409) và đổi email. Cột `email` đã lưu không đổi, không migration. Domain khác chỉ hạ chữ thường.
- **Seed** (`packages/db/prisma/seed.js`) từ chối `NODE_ENV=production` và mọi host DB ngoài loopback
  (`packages/db/prisma/localOnly.js`, không cờ vượt) - cùng chốt với `db:seed:dev`.
- Chỉ ba chỗ `prisma.user.create` ở mã production (register, oauth/upsert, useradmin/create), mỗi chỗ kiểm trùng email
  chuẩn hoá trước - `test/acc1AccountSafety.test.ts` canh; thêm chỗ thứ tư thì test đỏ.

## 6. Xác thực tài khoản theo NĐ 147/2024 - vì sao KHÔNG thu số điện thoại

Quyết định 05/11/2026 (chủ dự án giao agent chọn phương án): tài khoản xác thực
bằng **email**; site **không** thu số điện thoại hay số định danh.

Điểm e khoản 3 Điều 23 Nghị định 147/2024/NĐ-CP buộc xác thực bằng số điện thoại
di động Việt Nam (hoặc số định danh) - nhưng đó là nghĩa vụ của bên **cung cấp
dịch vụ mạng xã hội**. TsuMIND hiện không phải: người dùng không đăng hay trao đổi
thông tin với nhau, nội dung công khai chỉ do tài khoản AUTHOR đăng, và AUTHOR chỉ
OWNER cấp được (§3). Thu số điện thoại khi không có nghĩa vụ thì ngược nguyên tắc
tối thiểu hoá dữ liệu của Luật BVDLCN 91/2025, thêm dữ liệu D2 phải bảo vệ, và
OTP qua SMS ở Việt Nam cần brandname nhà mạng - có phí, trái hạ tầng 0 đồng.
`.standards/docs/AUTH_AND_ACCOUNT.md` cũng cấm SMS làm lớp xác thực thứ hai.

⚠️ **Nghĩa vụ bật lại** ngay khi thêm bất kỳ tính năng nào cho người dùng đăng
tải hoặc trao đổi thông tin công khai - bình luận, diễn đàn, tin nhắn, hồ sơ
công khai tự viết. Khi đó phải làm xác thực số điện thoại TRƯỚC khi mở tính năng,
và sửa `/terms` + `/privacy` cùng commit.
`apps/frontend-main/test/legalClaims.test.ts` canh hai chiều: văn bản không được
hứa thu số điện thoại khi schema không có trường đó, và ngược lại.

Đây là nhận định vận hành, không phải ý kiến pháp lý chính thức.

## 7. Chống bot - Cloudflare Turnstile (P1.7)

Widget ở `/signup`, `/forgot-password`, và `/login` khi tài khoản HOẶC IP đã sai từ 3 lần trong cửa sổ throttle
(tính cả IP để tên đăng nhập không tồn tại cũng bị đòi - nếu không thì "có đòi Turnstile hay không" là kênh dò tài
khoản). Token đi trong thân request (`turnstileToken`); auth-service kiểm bằng siteverify (`src/turnstile.ts`).

| Trạng thái                          | Hành vi                                                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Có `TURNSTILE_SECRET_KEY`           | Kiểm thật. Token sai/thiếu ⇒ 400 `turnstile_failed` (đăng ký, quên mật khẩu) hoặc 401 `turnstile_required` (đăng nhập) |
| Thiếu khoá                          | Bỏ qua kiểm; production log lỗi mỗi lần khởi động                                                                      |
| Thiếu khoá + `TURNSTILE_REQUIRED=1` | Từ chối khởi động                                                                                                      |
| siteverify không trả lời            | Cho qua kèm log (fail-open, cùng lý do HIBP D7)                                                                        |

Bật: tạo widget ở dashboard Cloudflare (Turnstile, tên miền `tsudev.com`) ⇒ đặt `TURNSTILE_SECRET_KEY` ở Render VÀ
`TURNSTILE_SITE_KEY` (công khai) ở Worker (`wrangler.jsonc` vars hoặc dashboard). Site key đọc LÚC CHẠY qua
`GET /api/turnstile-site-key`, không phải `NEXT_PUBLIC_*`, nên không phải dựng lại. CSP đã mở
`challenges.cloudflare.com` ở `script-src` và `frame-src` (`test/csp.test.ts` canh). Chạy ổn rồi đặt
`TURNSTILE_REQUIRED=1`.

## 8. Đăng nhập chung cho site con - OpenID Connect (P4, D1)

tsudev.com là nhà cung cấp OIDC, issuer `https://tsudev.com/oidc` (discovery:
`/oidc/.well-known/openid-configuration`). Thư viện `oidc-provider` 9 trong auth-service (`src/oidc.ts`); Worker
chuyển `/oidc/*` qua route proxy `pages/api/oidc/[...path].ts` (rewrite NỘI BỘ - không bao giờ rewrite ra URL ngoài
trong `next.config.js`, `test/oidcRewrites.test.ts` canh). Trang đồng ý: `pages/oidc/interaction/[uid].tsx`.

| Bất biến                                                                                | Canh ở                                |
| --------------------------------------------------------------------------------------- | ------------------------------------- |
| Chỉ Authorization Code + PKCE S256; không implicit/password/đăng ký động                | `test/oidc.node.test.mjs`             |
| Client công khai (không secret), redirect URI khớp tuyệt đối, đọc từ bảng `OAuthClient` | như trên                              |
| Refresh token xoay vòng; dùng lại token đã xoay ⇒ thu hồi cả grant                      | như trên                              |
| Đổi `sessionVersion` ⇒ mọi trạng thái OIDC của người đó bị xoá (trigger Postgres)       | như trên + migration `20261114140000` |
| Khoá ký ES256 riêng `OIDC_SIGNING_JWK`; thiếu ⇒ `/oidc` trả 503, KHÔNG chặn khởi động   | `src/oidc.ts`                         |

**Trạng thái tài khoản cho app (LG3-a, chuẩn `AUTH_AND_ACCOUNT` 9.2/10/14.4.4).** Userinfo/ID token (scope
`openid`) và JWS quyền lợi (`/ent/me`, `/ent/rp/:sub`) mang `status` + `status_reason`, suy ra ở MỘT chỗ
`src/accountStatus.ts` từ cột sẵn có: hẹn xoá ⇒ `pending_deletion`; vô hiệu hoá mềm ⇒ `restricted` +
`account_deactivated`; `lockedUntil` còn hạn ⇒ `locked`; chưa xác minh quá 7 ngày ⇒ `restricted` +
`account_restricted`; chưa xác minh trong hạn ⇒ `active` + `account_unverified`; JWS cho `sub` không còn ⇒ `deleted`.
`suspended` (khoá do vi phạm) có trong kiểu nhưng CHƯA có cột - thêm cột cần migration (👤 Neon) và trang quản trị.
App KHÔNG tự suy luận vi phạm ở máy khách.

`oidc-provider` là ESM thuần nên test chạy bằng `node --test` trên `dist/` (Jest không nạp được `import()` động);
`npm --workspace services/auth-service test` chạy cả hai.

**Bật ở production (👤)**:

```bash
node -e "const {generateKeyPairSync,randomUUID}=require('crypto');const k=generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({format:'jwk'});console.log(JSON.stringify({...k,kid:randomUUID()}))"
```

Dán kết quả vào `OIDC_SIGNING_JWK` ở Render (và sao lưu mã hoá như `infrastructure/sao-luu/README.md` mục G11).

**Đăng ký một site con** (chưa có giao diện - chèn thẳng bảng, chỉ OWNER làm):

```sql
INSERT INTO "OAuthClient" (id, name, "redirectUris") VALUES
  ('files', 'TsuFiles', ARRAY['https://files.tsudev.com/auth/callback']);
```

Site con dùng thư viện RP có chứng nhận (ví dụ `openid-client`), `code_challenge_method=S256`, không client secret.
Nghiệm thu đầy đủ bằng bộ conformance của OpenID Foundation (Basic OP) cần một issuer công khai - làm khi bật ở
production.

## Biến môi trường

| Biến                          | Bắt buộc ở production | Ghi chú                                                                                    |
| ----------------------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| `NEXTAUTH_SECRET`             | ✔                     |                                                                                            |
| `INTERNAL_IDENTITY_SECRET`    | ✔ (≥32 ký tự)         | phải GIỐNG NHAU ở frontend và backend                                                      |
| `TOTP_ENCRYPTION_KEY`         | ✔ (≥32 ký tự)         | đổi = mọi thiết bị 2FA hỏng                                                                |
| `RESEND_API_KEY`              | ✔                     | thiếu ⇒ không gửi được thư đặt lại mật khẩu                                                |
| `NEXT_PUBLIC_MAIN_URL`        | ✔                     | liên kết trong thư và RP ID của passkey (`tsumind.com` từ TM5b)                            |
| `SITE_URL`                    | - (render.yaml đặt)   | issuer OIDC + kênh quyền lợi; thiếu ⇒ `NEXT_PUBLIC_MAIN_URL`                               |
| `OIDC_ALT_MAIN_URLS`          | -                     | issuer phụ theo host (TM5b: `https://tsudev.com`, gỡ ở TM11)                               |
| `MAIL_FROM` / `MAIL_REPLY_TO` | -                     | `TsuMIND <no-reply@tsumind.com>` / `contact@tsumind.com` (Resend chỉ xác minh tsumind.com) |
| `GITHUB_*` / `GOOGLE_*`       | -                     | thiếu ⇒ provider không xuất hiện                                                           |
| `INTERNAL_API_TOKEN`          | -                     | cổng chặn `/api` của content/storage/auth                                                  |

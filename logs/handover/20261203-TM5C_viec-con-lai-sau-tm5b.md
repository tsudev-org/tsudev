# PHIẾU BÀN GIAO - TM5C: việc còn lại sau TM5b (GitHub callback, đo PKCE, đóng XK2, GI1T, TMP1, cron)

- **Mã phiếu**: 20261203-TM5C - **Từ**: phiên `tsudev-19` (TM5b) - **Đến**: phiên kế tiếp của repo này
- **Ngày**: 03/12/2026 - **Trạng thái**: ĐÓNG (03/12/2026 - mục 7) - **Ưu tiên**: làm TRƯỚC Phase NN1 (đều là việc ngắn, phần lớn chỉ đo/chốt)
- **Liên quan**: `docs/PLAN.md` Phase TM5b, phiếu `20261201-UIF1B`, `20261126-XK2`, `20261202-GI1T`, `20261202-TMP1`, ADR-0006

Mỗi mục dưới đây: agent làm phần của mình, chỉ hỏi chủ dự án đúng câu/bước được ghi 👤. Xong mục nào ghi kết quả vào mục 7
và vào phiếu gốc tương ứng, đánh `[x]` ở `docs/PLAN.md`.

## 1. Callback GitHub OAuth App (👤 bấm, agent kiểm)

Hướng dẫn chủ dự án đã nhận trong chat 03/12. Agent:

- [x] Hỏi chủ dự án đã đổi chưa (một câu). Chưa ⇒ nhắc lại hướng dẫn ngắn: github.com → Settings → Developer settings →
      OAuth Apps → app có Client ID `Ov23linf2cV3T6RT1zVk` → "Authorization callback URL" =
      `https://tsumind.com/api/auth/callback/github` (+ "Homepage URL" `https://tsumind.com`) → Update application.
      Không thấy app ở tài khoản cá nhân ⇒ xem Settings của org `tsumind-org` → Developer settings → OAuth Apps.
- [x] `bash scripts/tm5b/kiem-github-callback.sh` - xác nhận site gửi `redirect_uri=https://tsumind.com/api/auth/callback/github`.
      ⚠️ Script KHÔNG phân biệt được đã đổi hay chưa: GitHub chỉ kiểm `redirect_uri` SAU khi người dùng đăng nhập GitHub
      (khách chưa đăng nhập luôn được 302 tới `github.com/login`). Nghiệm thu thật = chủ dự án bấm "Tiếp tục với GitHub" ở
      `https://id.tsumind.com/login` và vào được; trang lỗi "The redirect_uri is not associated with this application" ⇒ chưa đổi.
- [x] Ghi kết quả vào `20261201-UIF1C` + PLAN TM5b.

## 2. Đo điều 3 của UIF1B - PKCE thật + quyền lợi (agent dựng, 👤 đăng nhập một lần)

Điều kiện: thư viện `tsumind-ui-flutter` chỉ đổi mặc định khi điều này đạt. Agent:

- [x] Tìm một client OIDC công khai (public, PKCE, redirect loopback) đã đăng ký: `git grep -n "redirect_uris\|127.0.0.1" services/auth-service/src`
      và bảng client trong DB qua `docs/auth.md` mục OIDC. KHÔNG tạo client mới trên production nếu chưa hỏi.
- [x] Viết `scripts/tm5b/do-pkce.mjs` (Node 20, không phụ thuộc mới): sinh `code_verifier`/`code_challenge` S256 + `state`, mở
      listener `127.0.0.1:<cổng client>` một lần, in URL authorize `https://tsumind.com/oidc/auth?...` (scope có
      `tsudev.entitlements` nếu client được phép), nhận `code`, đổi ở `https://tsumind.com/oidc/token`; nếu client yêu cầu DPoP thì
      ký bằng khoá ES256 tạm sinh trong bộ nhớ. Chỉ in: `iss` của id_token/access token, `aud`, `exp`, mã trạng thái; KHÔNG in token.
- [x] `GET https://tsumind.com/api/me/entitlements` với access token (+ DPoP `htu=https://tsumind.com/api/me/entitlements`):
      in `iss` của JWS trả về (phải `https://tsumind.com/oidc`) - không in payload khác.
- [x] 👤 Chủ dự án chạy script trong terminal của mình (`! node scripts/tm5b/do-pkce.mjs`), đăng nhập ở `id.tsumind.com`, bấm Cho phép.
- [x] Lặp lại với issuer cũ: `--issuer https://tsudev.com/oidc` ⇒ trang đồng ý ở `id.tsumind.com` phải đi đường khẳng định HMAC
      (`/api/oidc-consent-legacy` → `tsudev.com/oidc/interaction/<uid>/confirm?a=`), token `iss` = `https://tsudev.com/oidc`,
      entitlements gọi ở `tsudev.com` ra `iss` cũ. Đây là đường mới nhất của TM5b, chưa từng chạy thật - đo kỹ, lỗi ⇒ Plan Mode.
- [x] Đạt ⇒ ghi UIF1B mục 3 điều 3 "ĐẠT", đổi Trạng thái UIF1B → ĐÓNG; điền mục 4 phiếu `20261203-TM5B` đã đặt ở
      `~/projects/tsudev-ui-flutter/logs/handover/` và `~/projects/tsutramon/logs/handover/` (chỉ thêm dòng kết quả) hoặc nhắn phiên
      đang chạy của hai repo đó (ListAgents → SendMessage).

## 3. Đóng XK2 - đối chiếu `kid` phát hành và `TOTP_ENCRYPTION_KEY` (agent đo, 👤 xác nhận một câu)

Phần xoay đã xong 03/12 (XK2 mục 4.3). Còn hai bí mật KHÔNG được xoay mù:

- [x] `RELEASE_SIGNING_KEY`: lấy `kid` production CÔNG KHAI:
      `curl -s https://tsumind.com/.well-known/tsudev-release-jwks.json | python3 -c 'import sys,json;print([k["kid"] for k in json.load(sys.stdin)["keys"]])'`.
      So với dev KHÔNG in giá trị: `( set -a; . ./.env; set +a; P='<kid prod>'; [ "$RELEASE_SIGNING_KEY_ID" = "$P" ] && echo TRUNG || echo KHAC )`
      (lặp cho từng `kid` prod; `kid` là định danh công khai nhưng biến nằm trong `.env` nên vẫn chỉ in TRUNG/KHAC).
      Dev đã sinh lại 01/12 (XK2 4.2) nên dự kiến KHAC. TRUNG ⇒ HARD STOP, báo chủ dự án (khoá ký phát hành - agent không tự xoay).
- [x] `TOTP_ENCRYPTION_KEY` (03/12: chủ dự án ủy quyền agent chọn; đo giải mã `secretEnc` production bằng khoá dev cũ = 0/2 ⇒ GIỮ, XK2 4.5 ĐÓNG). Cũ: agent KHÔNG đọc được giá trị Render. 👤 hỏi đúng một câu: "Production `TOTP_ENCRYPTION_KEY` trên Render có
      phải từng chép từ `.env` dev không?" Không ⇒ ghi XK2 mục 4, Trạng thái → ĐÓNG. Có/không chắc ⇒ Phase riêng "mã hoá lại TOTP"
      (migration giải bằng khoá cũ, mã hoá bằng khoá mới) - Plan Mode, chưa làm.
- [x] Đóng ⇒ hook đầu phiên hết nhắc `PHIEU XOAY KHOA DANG MO`.

## 4. GI1T - `scripts/console-secrets.sh` bị `.gitignore` giấu (agent kiểm, 👤 xem tệp)

- [x] Chạy lại `python3 ~/.claude/hooks/noleak-inspect.py scripts/console-secrets.sh` và `gitleaks dir --redact scripts/console-secrets.sh`
      (KHÔNG `cat`/`Read`/`grep` nội dung - HARD STOP 4a). Ghi số đo vào GI1T mục 3.
- [x] 👤 Nhờ chủ dự án gõ `! less scripts/console-secrets.sh` (~1 phút) và trả lời: "có giá trị bí mật trong tệp không?".
- [x] Không có ⇒ `git mv` không áp được (tệp chưa theo dõi) nên: `mv scripts/console-secrets.sh scripts/console-env-sync.sh`,
      `git add scripts/console-env-sync.sh` (tên mới không trúng mẫu `*secret*`), sửa mọi chỗ nhắc tên cũ
      (`git grep -n console-secrets` - `docs/console-access.md`, phiếu CP1), PR riêng, gitleaks xanh. Ghi GI1T mục 3, ĐÓNG.
- [x] Có ⇒ GI1T mục 2 bước 2: phiếu XK mới (`logs/handover/YYYYMMDD-XK<n>_xoay-<tên>.md`), tách giá trị ra
      `~/.config/tsumind/<nen-tang>-...env` (600, `KEY=VALUE`), script chỉ `set -a; . <tệp>; set +a`. Không tự xoay.

## 5. TMP1 - thư mục tạm cũ 145 MB (agent tự làm, phiếu đã ủy quyền xoá khi không cần)

- [x] Liệt kê TÊN (không mở nội dung): `find ~/.cache/tsumind-tmp-chuyen-20261202/-home-tsumind-projects-tsudev -maxdepth 3 | head -50`
      và `du -sh` từng thư mục con. Đó là scratchpad/tasks của các phiên đã đóng (log lệnh, ảnh chụp, script tạm).
- [x] Không có gì repo cần (mọi kết quả phiên cũ đã nằm trong git/AKB) ⇒ `rm -rf ~/.cache/tsumind-tmp-chuyen-20261202/-home-tsumind-projects-tsudev`.
      Thấy tệp có vẻ là bản sao lưu/dump (`*.dump`, `*.age`, `*.sql`) ⇒ KHÔNG xoá, hỏi chủ dự án.
- [x] Ghi TMP1 "Kết quả", Trạng thái → ĐÓNG.

## 6. Cron `canh-site-cron` - deploy `SITE_URL=https://tsumind.com` (agent tự làm)

- [x] `infrastructure/canh-site-cron/wrangler.jsonc` đã đổi trong #457 nhưng CHƯA deploy. Đọc `infrastructure/canh-site-cron/README.md`
      mục deploy, chạy với `XDG_CONFIG_HOME=$HOME/.config/wrangler-tsudev` + `set -a; . ~/.config/tsumind/cloudflare.env; set +a`.
- [x] Đo: log lượt cron kế tiếp (`wrangler tail` ngắn hoặc dashboard) không còn chạy theo 301 của `tsudev.com`; `kiemPhienBan` 200.

## 7. Kết quả (phiên nhận điền)

- **Mục 6 - XONG** (03/12): `npm run cron:deploy` từ `main` `3050ad9`, Worker `tsudev-newsroom-cron` version `84b71d9b`,
  `SITE_URL=https://tsumind.com`. Đo: `/dem` 200, `base=https://tsumind.com`, `dat: true`; `tsumind.com/.well-known/tsudev/versions.json`
  - `.sig` 200 (đích của `kiemPhienBan`).
- **Mục 5 - XONG**: TMP1 ĐÓNG (8 thư mục phiên cũ ~146 MB, không dump/age/sql ⇒ đã xoá).
- **Mục 3 - phần khoá ký XONG**: kid prod `tsu-2026-08-efdb94` KHAC kid dev hiện tại, KHAC mọi khoá trong `RELEASE_SIGNING_KEYS_RETIRED`
  dev (khoá dev cũ đã lộ) - XK2 mục 4.4. `TOTP_ENCRYPTION_KEY`: production có 1 TOTP đã bật (OWNER, từ 21/08), 10 mã dự phòng chưa
  dùng, 1 passkey ⇒ khoá đang đặt và chạy; chờ chủ dự án xác nhận có chép từ dev không.
- **Mục 1**: chủ dự án báo đã đổi callback GitHub (03/12); nghiệm thu đăng nhập GitHub ở `id.tsumind.com` - chờ.
- **Mục 2 - LỖI THẬT, đang sửa**: client dùng `tsutramon` (đã đăng ký, loopback). Lần chạy đầu: bấm Cho phép ⇒
  `tsumind.com/oidc/interaction/<uid>/confirm` trả `{"error":"origin"}`. Nguyên nhân: `apps/id/pages/_document.tsx` có
  `<meta name="referrer" content="no-referrer">` (từ CP4 #426) ⇒ form POST mang `Origin: null` ⇒ 403 ở `oidc-consent.ts:94` VÀ
  `oidc-consent-legacy.ts:22`. Trang đồng ý ở cổng chưa từng hoàn tất từ 27/11. Sửa: meta `strict-origin` + test quét nguồn (nhánh
  `fix/tm5c-id-referrer-origin`), deploy Worker id, rồi chủ dự án chạy lại. Kèm: script bỏ qua `/callback` không có `code`/`error`.
- **Mục 2 - lỗi 1 XONG** (#460 `3992a56`, Worker id `6e7f7ca2`): meta `strict-origin`; đo `id.tsumind.com`/`id.tsudev.com` trả đúng meta.
- **Mục 2 - lỗi 2** (đo lại 4:31): Cho phép ⇒ trang đứng yên, callback không tới; `wrangler tail`: POST confirm 4:31:30 → resume
  `GET /oidc/auth/<uid>` → POST confirm lần hai 4:31:34 ⇒ "hết hạn". Nguyên nhân: `form-action` của cổng chặn chặng tới
  `redirect_uri`. Sửa: trang chuyển tiếp 200 ở host chính (`lib/oidcResume.ts`, chỉ nhận URL `/oidc/` của issuer đã biết), nhánh
  `fix/tm5c-consent-form-action`, deploy Worker main.
- **Mục 2 - lỗi 2 XONG** (#463 `ce6a0e0`, Worker `tsudev` `8afa5dc6`; providers chỉ github/google). Cổng "Bảo vệ bản quyền"
  `startup_failure` từ 01:19Z: policy org 15243 thiếu tên repo `tsumind` - chủ dự án thêm; đóng/mở lại PR để chạy lại.
- **Mục 2 - XONG, ĐẠT cả hai issuer** (~10:58): chủ dự án chạy `do-pkce.mjs` - `tsumind.com/oidc` ĐẠT, `tsudev.com/oidc` (khẳng định
  HMAC) ĐẠT (token/RFC 9207 `iss`, entitlements DPoP JWS, xoay refresh). UIF1B ĐÓNG; ghi mục 4 phiếu TM5B ở `tsudev-ui-flutter`, `tsutramon`.
- **Mục 3 - XONG**: `TOTP_ENCRYPTION_KEY` GIỮ (chủ dự án ủy quyền agent chọn): giải `secretEnc` prod bằng khoá dev cũ = 0/2 - XK2 4.5 ĐÓNG.
- **Mục 1 - XONG**: chủ dự án đăng nhập GitHub ở `id.tsumind.com` thành công (03/12). **Mục 4 - XONG**: GI1T ĐÓNG, #461 gộp.
- **Mục 4**: `noleak-inspect` báo `MIXED_RAW` (thoát 3, 20 dòng không `KEY=VALUE`, quyền 755); `gitleaks dir --redact`: không thấy gì.
  HARD STOP 4a - đã dừng đọc, chờ chủ dự án xem tệp.

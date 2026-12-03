# PHIẾU XOAY KHOÁ - bí mật `.env` phát triển của tsudev

> Theo `SECURITY_BASELINE.md` mục 12.3 (tsudev-standards v8.3.0). Còn `MỞ` thì hook `SessionStart` nhắc mọi phiên của repo
> này; agent `MUST` nhắc chủ dự án ở đầu phiên, trước khi làm task. **KHÔNG ghi giá trị bí mật vào phiếu.**

- **Mã phiếu**: 20261126-XK2
- **Trạng thái**: ĐÓNG (03/12/2026, phiên TM5C - mục 4.5)
- **Người phát hiện**: phiên cấu hình máy (projects-dc), rà soát Zero Secret Exposure - **Thời điểm**: 19:16 26/11/2026
- **Mức độ**: Trung bình

## 1. Bí mật

| Tên biến / loại            | Dịch vụ + phạm vi                  | Nơi lưu                                                            | Nơi đang dùng |
| -------------------------- | ---------------------------------- | ------------------------------------------------------------------ | ------------- |
| `NEXTAUTH_SECRET`          | ký phiên đăng nhập (dev)           | `.env`, `apps/console/.env.local`, `apps/frontend-main/.env.local` | dev cục bộ    |
| `TOTP_ENCRYPTION_KEY`      | mã hoá bí mật TOTP (dev)           | như trên                                                           | dev cục bộ    |
| `INTERNAL_IDENTITY_SECRET` | xác thực nội bộ giữa dịch vụ (dev) | như trên                                                           | dev cục bộ    |
| `RELEASE_SIGNING_KEY`      | khoá ký bản phát hành (dev)        | như trên                                                           | dev cục bộ    |
| `DATABASE_URL`             | Postgres **localhost** (dev)       | như trên                                                           | dev cục bộ    |

## 2. Lộ ở đâu, khi nào

- Giá trị **đang dùng** xuất hiện trong lịch sử phiên agent tsudev: `NEXTAUTH_SECRET` 10 phiên, `TOTP_ENCRYPTION_KEY` 4,
  `INTERNAL_IDENTITY_SECRET` 3, `RELEASE_SIGNING_KEY` 1, `DATABASE_URL` 1 (trước 26/11/2026).
- Đã đối chiếu: các giá trị KHÔNG trùng kho `~/.config/tsudev/`, `DATABASE_URL` trỏ localhost -> nhiều khả năng chỉ là
  giá trị dev. Rủi ro thật chỉ có nếu production (Cloudflare `wrangler secret`, Render) **dùng lại** cùng giá trị.

## 3. Việc của chủ dự án / agent (khi chủ dự án ủy quyền)

- [x] Chủ dự án xác nhận production KHÔNG dùng lại 5 giá trị dev trên (nhất là `RELEASE_SIGNING_KEY`, `TOTP_ENCRYPTION_KEY`).
      Nếu có dùng lại -> nâng Mức độ "Nghiêm trọng", xoay production trước.
- [x] Sinh lại giá trị dev (agent tự làm được khi ủy quyền: `openssl rand -base64 32` ghi thẳng vào tệp, không in;
      `TOTP_ENCRYPTION_KEY` đổi thì dữ liệu TOTP dev cũ không giải được -> reset DB dev)
- [x] Ghi mục 4, đổi Trạng thái -> ĐÓNG

## 4. Kết quả

### 4.1 Phương án (01/12/2026, phiên tsudev TM5a - chủ dự án ủy quyền agent chọn phương án an toàn nhất)

Không đối chiếu được production với dev mà không đọc bí mật (wrangler secret chỉ ghi; env Render agent không đọc được)
⇒ coi như CÓ THỂ đã dùng lại. Mức độ giữ Trung bình tới khi xoay xong các mục dưới.

| Bí mật                     | Production                                                                                                                                                                                                                          | Dev                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `NEXTAUTH_SECRET`          | Xoay TRONG lần deploy TM5b (đổi cookie domain đã buộc đăng nhập lại ⇒ không gián đoạn thêm); `openssl rand -base64 32 \| wrangler secret put` cho Worker main + id + console, không in                                              | Sinh lại                  |
| `INTERNAL_IDENTITY_SECRET` | Xoay cùng lúc TM5b: Worker (agent) + Render `tsudev-backend` (👤 dán qua clipboard theo quy trình mục "Quy trình agent") - lệch nhau ⇒ mọi đường ghi 401                                                                            | Sinh lại                  |
| `TOTP_ENCRYPTION_KEY`      | KHÔNG xoay mù (đổi = hỏng mọi thiết bị 2FA). Rủi ro còn lại: chỉ có nghĩa nếu kẻ có khoá dev CÙNG có bản sao DB production. Xoay đúng cách cần migration mã hoá lại (khoá cũ + mới) - việc riêng nếu chủ dự án xác nhận có dùng lại | Sinh lại + reset TOTP dev |
| `RELEASE_SIGNING_KEY`      | KHÔNG tự xoay (khoá ký phát hành - quy tắc 12.3). JWKS phát hành công bố `kid` production; chủ dự án đối chiếu `kid` dev ≠ production là đủ chứng minh không dùng lại                                                               | Sinh lại                  |

### 4.2 Phần dev - XONG (01/12/2026, chủ dự án ủy quyền ngoại lệ gộp dòng 44-47)

- Nguyên nhân `MIXED_RAW`: dòng 44-47 là `GITHUB_CLIENT_ID=`, `GITHUB_CLIENT_SECRET=`, `GOOGLE_CLIENT_ID=`,
  `GOOGLE_CLIENT_SECRET=` RỖNG; hook coi khoá tên dài >= 16 ký tự mà rỗng là dòng thô. Không có giá trị nhiều dòng nào.
  Sửa: chuyển 4 dòng thành chú thích (`# GITHUB_CLIENT_ID=`) ở `.env` VÀ `.env.example` (để bản sao mới không mắc lại);
  rỗng hay vắng đều tắt provider (`[...nextauth].ts` kiểm truthy).
- Sao lưu `.env` cũ trước khi sửa: `~/tsudev-backups/env-dev-truoc-xk2-20261201.age` (age, quyền 600).
- Sinh lại KHÔNG in (Node `crypto`, ghi thẳng vào `.env`): `NEXTAUTH_SECRET` (base64 32 byte), `INTERNAL_IDENTITY_SECRET`
  và `TOTP_ENCRYPTION_KEY` (base64url 48 byte, 64 ký tự), `RELEASE_SIGNING_KEY` + `RELEASE_SIGNING_KEY_ID` (Ed25519 mới,
  kid `tsu-2026-12-dev...`); phần CÔNG KHAI của khoá dev cũ chuyển vào `RELEASE_SIGNING_KEYS_RETIRED` để bản phát hành dev
  đã ký vẫn xác minh được. `node scripts/write-env-local.js` sinh lại hai `apps/*/.env.local`.
- Kiểm: `noleak-inspect` cả 3 tệp = `KEY=VALUE`, quyền 600, thoát 0; ký thử + xác minh bằng khoá mới đạt; khoá nghỉ đọc được.
- Không đổi: `DATABASE_URL` (localhost, mật khẩu dev công khai trong `.env.example` - không phải bí mật);
  `INTERNAL_IDENTITY_SECRET_CONSOLE`/`_ID` (không nằm trong phạm vi lộ của phiếu).
- Hệ quả dev: phiên đăng nhập dev cũ mất hiệu lực; thiết bị 2FA dev (nếu có) phải đăng ký lại.
- Còn lại: phần production theo bảng 4.1 - làm cùng deploy TM5b (`docs/PLAN.md` Phase TM5b). Phiếu ĐÓNG khi xong phần đó.

### 4.3 Phần production - XONG phần xoay (03/12/2026, phiên `tsudev-19`, chủ dự án chọn "Xoay cả hai")

- `INTERNAL_IDENTITY_SECRET`: sinh mới (64 ký tự) vào tệp 600 tạm; chủ dự án dán vào Render `tsudev-backend` qua clipboard
  (`tsu-nhan-bi-mat --dua-vao-clipboard`), Render live 02:5x; agent đặt cùng giá trị cho Worker `tsudev`
  (`tsu-nhan-bi-mat --dung-ngay --stdout | wrangler secret put`). Không in giá trị. Log Render sau đó: không 401/503.
- `NEXTAUTH_SECRET`: sinh mới, đặt cho Worker `tsudev`, `tsudev-id`, `tsudev-console` (cùng giá trị, cùng đường clipboard),
  trong cùng lần deploy TM5b (cookie đổi `.tsumind.com` đã buộc đăng nhập lại).
- Tệp tạm đã `shred -u`, lịch sử Win+V đã dọn. Ảnh chụp màn hình Render của chủ dự án có lộ 8/64 ký tự (đầu/cuối) - rủi ro
  không đáng kể, không xoay lại.
- `TOTP_ENCRYPTION_KEY`, `RELEASE_SIGNING_KEY`: KHÔNG xoay (đúng bảng 4.1). **Còn 👤**: đối chiếu `kid` dev ≠ `kid` production
  trong `https://tsumind.com/.well-known/tsudev-release-jwks.json` và xác nhận production không dùng lại `TOTP_ENCRYPTION_KEY`
  dev ⇒ đóng phiếu.

### 4.4 Đối chiếu khoá ký phát hành - XONG (03/12/2026, phiên TM5C)

- JWKS phát hành production (`https://tsumind.com/.well-known/tsudev-release-jwks.json`): 1 khoá, kid `tsu-2026-08-efdb94`.
- So với `.env` dev (nạp bằng `dotenv`, chỉ in TRUNG/KHAC): kid dev hiện tại (thế hệ `tsu-2026-12-...`) = kid prod: **KHAC**;
  kid prod nằm trong `RELEASE_SIGNING_KEYS_RETIRED` dev (khoá dev CŨ đã lộ): **KHAC**; khoá công khai `x` của prod nằm trong
  đó: **KHAC** ⇒ production chưa từng dùng khoá dev, không cần xoay khoá ký phát hành.
- Lưu ý: `. ./.env` dừng ở dòng `MAIL_FROM=tsudev <no-reply@tsudev.localhost>` (thiếu nháy - `<` là chuyển hướng trong bash) nên
  biến phía sau không nạp được bằng `set -a; . ./.env`. Đối chiếu đầu tiên bằng cách đó cho `RETIRED` rỗng - đừng tin số đo
  kiểu đó; dùng `dotenv` hoặc sửa dòng thành `MAIL_FROM="tsudev <no-reply@tsudev.localhost>"` (👤/ủy quyền, tệp bí mật).
- `TOTP_ENCRYPTION_KEY`: xem 4.5.

### 4.5 `TOTP_ENCRYPTION_KEY` production - GIỮ, phiếu ĐÓNG (03/12/2026, phiên TM5C, chủ dự án ủy quyền agent chọn, ưu tiên an toàn)

- So bản sao lưu khoá Render (15/11) không làm được: tệp `.age` mã hoá cho người nhận khác (`no identity matched`).
- Đo trực tiếp thay thế: đọc `TotpCredential.secretEnc` của Neon production (phiên chỉ đọc), thử giải mã AES-256-GCM
  (`scrypt(khoá, 'tsudev-totp-v1')`, đúng `services/auth-service/src/totp.ts`) bằng khoá dev CŨ đã lộ (từ
  `~/tsudev-backups/env-dev-truoc-xk2-20261201.age`) và khoá dev mới; CHỈ in số đếm. Kết quả: 2 bí mật production,
  giải được bằng khoá dev cũ **0**, khoá dev mới **0**. GCM có thẻ xác thực ⇒ khoá sai không thể "giải nhầm" ⇒ production
  KHÔNG dùng khoá dev đã lộ.
- Quyết định: **GIỮ** khoá production. Xoay không giảm rủi ro nào (khoá production chưa lộ) mà làm hỏng 2FA đang bật (chưa có
  migration mã hoá lại khoá cũ + mới). Script đo: scratchpad phiên TM5C `thu-khoa-totp.sh` (không lưu vào repo).
- Mọi bí mật trong mục 1 đã xử lý (4.2 dev, 4.3 production, 4.4 khoá ký, 4.5 TOTP) ⇒ phiếu ĐÓNG.

## Quy trình agent của repo này (chủ dự án ủy quyền 26/11/2026)

1. **Đầu mỗi phiên** (hook SessionStart hiện dòng `PHIEU XOAY KHOA DANG MO`): nhắc chủ dự án đúng một câu nêu mã phiếu +
   việc cần làm, TRƯỚC khi làm task. Chủ dự án trả lời "để sau" thì không nhắc lại trong phiên đó.
2. **Tự xoay khi chủ dự án đồng ý** và việc xoay không gián đoạn dịch vụ/không hạ bảo mật (SECURITY_BASELINE 12.3):
   - Bí mật do dịch vụ ngoài cấp (cần chủ dự án tạo trên dashboard): nhận qua CLIPBOARD, KHÔNG qua chat:
     chạy `tsu-nhan-bi-mat ...` bằng `run_in_background`, nhắn "Bấm Copy khoá mới trên trang <dịch vụ> - KHÔNG dán vào
     chat"; công cụ tự kiểm định dạng, lưu `chmod 600`, xoá clipboard + lịch sử Win+V.
   - Đẩy lên kho bí mật nền tảng không in giá trị: `tsu-nhan-bi-mat ... --stdout | wrangler secret put <TÊN>` hoặc
     `( set -a; . <tệp>; set +a; printf %s "$TÊN" | gh secret set <TÊN> -R <org/repo> )`.
   - Bí mật tự sinh (dev, khoá phiên): `openssl rand -base64 32` ghi thẳng vào tệp/`wrangler secret put`, không in.
   - Kiểm chứng dịch vụ chạy -> nhắc chủ dự án thu hồi khoá cũ trên dashboard -> ghi mục 4, đổi Trạng thái -> ĐÓNG.
3. KHÔNG đọc/in giá trị (`cat`, `grep`, `echo`); chỉ `noleak-inspect.py` (tên khoá). Hook chặn thì không lách.

### Lệnh cụ thể (XK2)

- Hỏi chủ dự án 1 câu: "production (Cloudflare/Render) có dùng lại giá trị dev của NEXTAUTH_SECRET/TOTP_ENCRYPTION_KEY/
  INTERNAL_IDENTITY_SECRET/RELEASE_SIGNING_KEY không?" - KHÔNG -> agent tự sinh lại 4 giá trị dev trong `.env`,
  `apps/console/.env.local`, `apps/frontend-main/.env.local` (giữ cùng giá trị giữa 3 tệp; `TOTP_ENCRYPTION_KEY` đổi ->
  reset dữ liệu TOTP của DB dev); `DATABASE_URL` localhost: đổi mật khẩu Postgres dev nếu chủ dự án muốn. CÓ -> nâng
  Mức độ "Nghiêm trọng", xoay production trước (`openssl rand ... | wrangler secret put`), báo trước việc đăng xuất
  toàn bộ phiên người dùng khi đổi `NEXTAUTH_SECRET`.

# STATE.md - Trạng thái project (agent đọc đầu phiên, cập nhật cuối phiên)

## Chờ chủ dự án

ADR-0014 (bộ quy ước `v13.8.0`, chưa sync): agent tự duyệt + gộp, nhưng bộ phân loại quyền Claude Code chặn `gh pr review --approve`
bằng `nguoi-duyet` VÀ deploy production (đo 03/12) ⇒ chủ dự án chạy dòng `!` agent đưa, hoặc thêm `allow` hẹp qua `/permissions`
(ADR-0014 2.4.2, mẫu `templates/claude-permissions.json`).

| Việc               | Tóm tắt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Rủi ro                         | Lệnh           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------- |
| Quyền              | `allow` hẹp cho Approve `nguoi-duyet` + deploy Worker để agent tự làm trọn                                                                                                                                                                                                                                                                                                                                                                                                                    | -                              | `/permissions` |
| `[OWNER]` autoMode | Quy tắc `allow` cho `duyet-pr.py` ĐÃ CÓ, nhưng bộ phân loại chế độ auto vẫn chặn (`[Undermining Oversight]`) khi phiên không có uỷ quyền rõ (đo 04/12, #490; có uỷ quyền rõ thì qua). Đề xuất chủ dự án tự thêm vào cấu hình người dùng Claude Code: `"autoMode": {"allow": ["$defaults", "Approve PR qua rao chan may duyet-pr.py (ADR-0014, chu du an uy quyen thuong truc; script tu kiem tac gia agent, CI xanh, tep nhay cam)"]}`. Hook bảo vệ cấm agent tự sửa (SECURITY_BASELINE 12.9) | thấp - script vẫn giữ rào chắn | sửa tay        |
| WEB-0003           | Tsu Scan có logo riêng (cú + tia quét) - phiếu `20261204_WEB-0003_tsuscan-logo-rieng.md`; ưu tiên thấp, làm SAU khi PR P7c tsuscan gộp main                                                                                                                                                                                                                                                                                                                                                   | -                              | -              |

Hậu kiểm 03/12: #468 (làn A: bộ lọc log-injection `edge.ts`); #469 (làn B: `install.ps1` tìm kho Scoop theo URL, tên kho là đối số,
sha256 khớp); #470 (làn B: `deploy-frontend.js` chọn token tầng 0/1/OAuth, không in token, `--kiem` chỉ đọc). Ba PR gộp; Approve #469/#470
do chủ dự án chạy lệnh `!`. Deploy `tsumind.com` `deploy-2026.12.03.2` (Worker `cf0dd490`, chủ dự án chạy): `/apps` có TsuDisk.

> **[OWNER] Uỷ quyền toàn phần 05/12 tối** (duyệt mọi PR, đóng Dependabot, xử lý mọi cảnh báo): hook `[Quyền agent]` chặn agent chạm
> cấu hình quyền Claude Code (12.9) ⇒ chuyển phiếu **XD-0008** cho bộ quy ước (đã nhắn `tsudev-standards-22`). Trong lúc chờ, chủ dự án tự áp
> mẫu ADR-0022: `python3 ~/projects/tsudev-standards/tsudev-standards/scripts/agent-hooks/ap-mau-quyen.py --ghi` (chạy từ repo, KHÔNG từ bản
> sao trong thư mục hook - LO-0016) + tự thêm khối `autoMode.allow` từ `templates/claude-permissions.json` (XD-0006).

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026 khuya, sau #504)** - thêm trên khối "05/12/2026 khuya, hàng đợi PR".
>
> #370 đã gộp (chủ dự án). #504 GỘP `a1245f3` (cập nhật nhánh, Approve còn hiệu lực, CI 17 xanh, rà độc lập opus ĐẠT): bộ quy ước
> v13.44.1 + `tsumind.json` v2 công bố ở `public/.well-known/tsumind/key-continuity/` + `/security` hiện khoá mới. HD-0036: #509 GỘP
> `3c6f034` (`AGENTS.md` B.1b làn bản quyền, agent duyệt qua `duyet-pr.py`). **👤 Chủ dự án duyệt tay #510** (chép cổng
> `bao-ve-ban-quyen.mjs` chuẩn + `workflow_dispatch` cho tự kiểm - chạm chính cổng, làn bản quyền không cho qua). Gửi LO-0018 (mẫu tự
> kiểm bỏ path workflow cổng) - bộ quy ước đã vá ở `13.46.1` ⇒ sync khi tiện. **👤 Deploy** `scripts/deploy-frontend.js` rồi đo
> `/.well-known/tsumind/key-continuity/tsumind.json` trên 2 tên miền (Content-Type, byte khớp) ⇒ đánh `[x]` XK1. Còn chờ: #489, #396.
>
> Đã gộp: #505 (UX3-n), #506 (WEB-0007 Quly Thu Chi), #507 (WEB-0008 logo Tsu Tmy LINK), #480, #427. **Chưa deploy** ⇒ `/apps` +
> hoạ tiết lên `tsumind.com` ở lần deploy kế (👤 `scripts/deploy-frontend.js`).
> **👤 Chủ dự án**: (1) gộp #370 (Dependabot marked 17→18 MAJOR, đã Approve, CI xanh @ `512fef2`) - agent bị bộ phân loại chặn gộp PR
> Dependabot; (2) Approve LẠI #504 (XK1: sync v13.44.1 + sửa `/security` hiện khoá phát hành mới `tsu-2026-12-97f5c9` thay khoá cũ nghi
> lộ - trước đó trang ghi khoá cũ và câu "đổi tên không đổi khoá") rồi Re-run "Bảo vệ bản quyền"; #489, #396 cũng chạm tệp được bảo
> vệ: cập nhật nhánh làm mất Approve ⇒ duyệt từng PR một sau khi agent cập nhật (XD-0015; bộ quy ước gỡ bằng ADR-0024 làn C, chờ cài
> `duyet-pr.py` mới). Chờ khác: `/.well-known/tsumind/versions.json` 404 (HD-0007) - xong thì nhắn tsutmylink. Phase kế: **UX3-a..d**.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026 đêm, UX3-n XONG)** - thêm trên khối "05/12/2026 khuya".
>
> UX3-n (#505 GỘP): hoạ tiết theo thể loại bằng CSS `.tsu-pt` (mask SVG, 0 JS), bỏ gradient ở `HomeShowcase`/`EcoIcon`,
> thẻ `/apps` theo danh mục; cổng `test/categoryPattern.test.ts`. Phase kế: **UX3-a..d**. Song song: XK1 #504 chờ sync bộ quy ước
> **v13.44.1** (XD-0011 đã vá, phiên bộ quy ước báo 05/12) + chủ dự án Approve (cổng bản quyền - tệp workflow). Phiếu **WEB-0007**
> (Quly Thu Chi: không tài khoản + trang `/privacy/`) MỞ, chờ đối chiếu `ecosystem.ts`.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026 khuya, TM11 + kế hoạch giao diện)** - thêm trên khối "05/12/2026 tối".
>
> TM11 chờ app: 6/6 phiếu con HD-0027 còn MỞ (sound-db bị sót, đã gửi bù) ⇒ chưa bỏ được nhóm `LEGACY_EXEMPT` nào. Chủ dự án uỷ quyền
> agent tự chọn cả phương án giao diện ⇒ PLAN thêm **UX3-n** (hoạ tiết theo thể loại thay gradient) và **TEAM** (hồ sơ công khai opt-in,
> sau P7). Đã đưa chủ dự án script huỷ khoá phát hành cũ (dò `RELEASE_SIGNING_KEY_ID=tsu-2026-08-efdb94`, chạy thử rồi `--ghi`) - chờ
> chủ dự án chạy rồi đánh `[x]` mục XK1. Phase kế: **UX3-n**.
>
> **👤 XK1 ký tuyên bố (#503, workflow `ky-tuyen-bo.yml`)**: TRƯỚC khi thêm secret, tạo Environment `production` = giới hạn nhánh CHỈ
> `main` + người duyệt bắt buộc là chủ dự án; rồi đặt `KC_VERSIONS_SIGNING_KEY`, `KC_RELEASE_SIGNING_KEY` (PEM PKCS#8 base64 của 2 khoá
> MỚI) CHỈ ở cấp environment, nhập qua stdin. Thêm ở cấp repo hoặc environment không giới hạn nhánh ⇒ ai có quyền ghi cũng rút được khoá.
> **#503 GỘP `9dcdc59` (05/12, chủ dự án Approve)**. Hook `duyet-pr.py` đã cài lại từ bộ quy ước `main` `7a8aa13` (XD-0009 làn bản quyền 7b,
> #299) ⇒ từ nay agent tự duyệt + gộp PR chỉ đỏ cổng bản quyền (không chạm LICENSE/NOTICE/dấu hiệu). Kế: 👤 Environment + secret như trên ⇒
> chạy workflow "Ký tuyên bố liên tục khoá" (input = `sha256sum docs/key-continuity/tsumind.json`) ⇒ agent chép artifact vào
> `public/.well-known/tsumind/key-continuity/` + CI cài cosign chạy `--sigstore` (hạn DP-0005 18/12).
> Cập nhật 05/12 chiều: Environment `production` dựng xong (chỉ `main`; người duyệt `nguyentrangtinhsu` + `tsumind-tsudev` - chủ dự án uỷ
> quyền, khớp ADR-0022 ⇒ agent tự duyệt lượt ký qua `duyet-moi-truong.py`), 2 secret do chủ dự án nạp; workflow ký XONG; PR công bố mở.
> **#504 chờ XD-0011** (bộ quy ước: cổng gạch ngang chặn em-dash trong checkpoint Rekor của `tsumind.json.sigstore.json` - tệp bất biến byte,
> không sửa được) ⇒ sync bản vá rồi chạy lại. Còn: deploy + đo; phiếu `HD-0036` (sync bộ quy ước v13.43.1 + thay đoạn B.1b `AGENTS.md`, làn bản quyền ADR-0023) - PR riêng.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026 tối, XK1 khoá phát hành)** - thêm trên khối "05/12/2026 chiều".
>
> Đo Neon (chỉ đọc): `ProjectRelease` 0 dòng ⇒ mục 👤 "xác nhận Trung tâm an ninh" đã trả lời bằng dữ liệu. `scripts/xoay-khoa-phat-hanh.sh`
> thêm `--go-kid <kid>`; chủ dự án đã chạy (RETIRED xoá, deploy live) ⇒ JWKS phát hành 2 tên miền chỉ còn `tsu-2026-12-97f5c9`. **👤** huỷ
> tệp khoá phát hành cũ `tsu-2026-08-efdb94` (`shred -u`; agent bị chặn liệt kê `~/.config/*`). Chờ khác: HD-0029 (tsudisk đã ghim #125, chờ phát hành; 3 app còn MỞ), XD-0007 MỞ.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026 chiều, XK1 nhóm A XONG)** - thêm trên khối "05/12/2026 sáng, sau deploy".
>
> Chủ dự án uỷ quyền 05/12 (duyệt/gộp/xoay khoá). #498 gộp `a429127` (agent Approve qua `duyet-pr.py`; CodeQL #183 đóng dương tính
> giả như #96). Nhóm A xoay XONG qua `_PREV` (`scripts/xoay-bi-mat.sh` 3 bước): đo thẳng Render bằng khoá mới, `/api/search` đầu-cuối
> đủ kết quả sau khi xoá `_PREV`, log Render không có lượt `sai`; tệp `~/.config/tsudev/keys/{edge,console,id}.env` đã huỷ; bản gốc mới
> `~/.config/tsumind/keys/noi-bo.env` (600). `NEXTAUTH_SECRET` đổi ⇒ mọi phiên đăng xuất một lần. JWKS bản kê có `tsu-versions-2026` +
> `tsu-versions-2026b`; phiếu HD-0029 (4 app ghim), HD-0027 (TM11, 6 repo), XD-0007 (bộ quy ước: khuôn tuyên bố khi khoá cũ nghi lộ).
> Khoá phát hành ĐÃ XOAY (chủ dự án chạy script 05/12): ký bằng `tsu-2026-12-97f5c9`, kid cũ `tsu-2026-08-efdb94` còn trong RETIRED; 0 dự án
> công bố. **👤** xác nhận Trung tâm an ninh không còn bản `KHOA_DA_NGHI` (hoặc "Ký lại") ⇒ agent gỡ kid cũ khỏi RETIRED + huỷ tệp khoá cũ.
> Còn MỞ: HD-0026 (linux-packages `paused`), XK-0001 nhóm B/C + `VERSIONS_RAISE_TOKEN`, TM11 chờ app, B9c, HD-0018.
>
> **[OWNER] Đề xuất quyền (SECURITY_BASELINE 12.9 - agent không tự cấp)**: chủ dự án 05/12 muốn agent bớt hỏi lại. Quy tắc hẹp nhất cho việc
> đã bị chặn trong phiên: `Bash(./scripts/xoay-khoa-phat-hanh.sh:*)` (xoay khoá phát hành, script trong repo, không in giá trị). Thêm qua
> `/permissions` → Allow. Không đề xuất quyền rộng (`Bash(*)`, `bypassPermissions`) - trái 12.9 và làm yếu tư thế bảo mật.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026 sáng, sau deploy)** - thêm trên khối "05/12/2026, phiên tsudev-5d".
>
> #495 GỘP `007769e`, #496 GỘP `7938ae9`, deploy **`deploy-2026.12.05.1`** (Worker Version `64c632b8`): đo production - `/apps` hết tên gói
> cũ + `pkg.tsudev.com`; `install.sh` dùng `pkg.tsumind.com`, khớp `.sha256`; `/.well-known/tsumind/key-continuity/linux-packages.json(+.sig)`
> 200 đúng byte + Content-Type trên CẢ hai tên miền, `kiem-lien-tuc-khoa.py` thoát 0; `/security` có mục mới. Đã báo linux-packages (LP3 bắt đầu).
> Bẫy deploy (AKB `ISS-20261205-0804-99dd`): wrangler `fetch failed` sau build trên WSL ⇒ chạy với
> `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=3000`; ĐỪNG dùng `--dns-result-order=ipv4first` (làm hỏng wrangler).
> "token không còn hiệu lực (HTTP 0)" = mạng mất, không phải token hết hạn.
> **QUYẾT ĐỊNH CHỦ DỰ ÁN 05/12** (uỷ quyền agent tự chọn): đổi TOÀN BỘ tsudev ⇒ tsumind, `tsudev.com` 301 ⇒ `tsumind.com`, tự chọn cách xoay
> khoá. Agent chốt: XOAY khoá bản kê (không ký tuyên bố bằng khoá có thể đã lộ) ⇒ Phase **XK1**; 301 toàn site theo thứ tự "chuyển nơi gọi +
> đo 200 trước, bật 301 sau" ⇒ Phase **TM11** (PLAN). Việc thuộc repo app (ghim khoá mới, đổi URL updater/OIDC) ⇒ phiếu `HD` cho repo đó.
> Chưa chạy: `don-noi-dung-lac-de.js --noi-dung` (tài liệu hệ sinh thái lên DB prod). Phase kế: **XK1** (bắt đầu nhóm A) → TM11 → B9c → HD-0018.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (05/12/2026, phiên tsudev-5d)** - thêm trên khối "TM7 B9b XONG".
>
> ĐÃ LÀM: XD-0004/XD-0005 ĐÓNG (Neon: `rpPublicJwk` = NULL cho `qulythuchi`, `sounddb`; Entitlement chỉ có dòng OWNER ⇒ không cấp `.tsulic`).
> PR **#495** (`fix/web-0004-goi-kho-ten-moi`): LO-0011 + WEB-0004 + WEB-0005 ĐÓNG, WEB-0002 3c/3d (Tsu Tmy LINK có bản tải + Scoop),
> `install.sh`/`install.ps1`/`install-scripts.yml` theo tên gói + `pkg.tsumind.com`, sửa lỗi thật `slugifyHeading` (fast-check).
> PR **#496** (`chore/dp-0005-sync-13-37`): sync bộ quy ước `13.37.0`, DP-0005 (thư mục `/.well-known/tsumind/key-continuity/` + cổng
> `keyContinuity.test.ts` + mục `/security`), WEB-0006 ĐÓNG. Hai PR CI xanh trừ cổng **Bảo vệ bản quyền** ⇒ 👤 chủ dự án Approve + Re-run.
> SAU KHI GỘP: deploy (`scripts/deploy-frontend.js`), đo `curl -I` tệp key-continuity trên 2 tên miền + `/apps` không còn `tsudev-files`,
> rồi NHẮN `linux-packages-f3` một dòng (họ chờ để làm LP3). Chạy `don-noi-dung-lac-de.js --noi-dung` để tài liệu hệ sinh thái lên DB.
> 👤 QUYẾT ĐỊNH: khoá riêng `tsu-versions-2026` (tệp 26/11, trước mốc XK-0001) ⇒ xoay hay ký `docs/key-continuity/tsumind.json` (XK-0001 mục 5).
> Ghi nhận: `tsumind.com` chưa nộp HSTS preload (linux-packages đo 05/12) - `trust.json` còn đo cho tên cũ (B9).
> Còn MỞ: XK-0001 (xoay nhóm A - Phase riêng, cần token Cloudflare/Render), HD-0007, HD-0018 (chỉ tiếng Việt, lần phát hành kế),
> WEB-0002 3a/3b (bản kê `versions.json` - cần ký), WEB-0003, B9c docs. Bài học AKB: LES-20261205-0301-{7acf,690c,9c19}; phiếu KN-0023 ở bộ quy ước.
> Phase kế: gộp + deploy #495/#496 → XK-0001 (nhóm A) → B9c → HD-0018.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (TM7 B9b XONG, 04/12/2026)** - thêm trên khối "TM7 B9a XONG".
>
> B9b GỘP #493 `cc6c4d7`: tên miền chính trong mã ⇒ `tsumind.com`, cầu nối tên cũ vào allowlist nhóm TẠM tới TM11/TM10. CORS R2 đã áp
> production (chủ dự án chạy): preflight PUT từ `console.tsumind.com` 204, tên cũ 403; chưa thử tải tệp thật trong Studio.
> Tách khỏi B9b, cần PR riêng chủ dự án duyệt: `data/ung-ho.json`, `release-tag.js`, `deploy-frontend.js`, `releaseTag.test.ts`.
> LO-0003 (PR #494): tuyên bố khoá ký ở `/security` + `hreflang`; còn deploy `tsumind.com` (kéo theo #490), rồi checklist TM6 trong
> phiếu TM56 và nhắn phiên bộ quy ước. Agent không tự Approve / ghi CORS được (chế độ auto chặn) ⇒ chủ dự án chạy dòng `!`.
> Phase kế: deploy + đóng LO-0003 → B9c (`docs/` + cầu nối auth-service `TMNC-EXCEPTION`) → WEB-0002 3b/3c → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (TM7 B9a XONG, 04/12/2026)** - thêm trên khối "TM7 B7b XONG".
>
> B9a GỘP #490 `10a77d6` (agent Approve qua `duyet-pr.py` sau khi chủ dự án uỷ quyền rõ trong phiên): danh bạ `/apps` trỏ Lotus Share + 5 game sang `*.tsumind.com` (đo canonical), tên cũ giữ
> ở `oldWebsites` để ghép gói kho; tài liệu hệ sinh thái đổi chữ/URL (cần chạy `don-noi-dung-lac-de.js --noi-dung` lên production để
> hiện - việc ghi DB prod, làm cùng lần deploy kế). Full 1340. Việc riêng: `build-eco-icons.js` (thương hiệu), `metadata.json` (tên repo
> cũ). Phase kế: tiếp B9 (tên miền chính `tsudev.com` trong mã/test ⇒ topology + `TMNC-EXCEPTION`) → WEB-0002 3b/3c → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (TM7 B7b XONG, 04/12/2026)** - thêm trên khối "sau DP-0002 XONG".
>
> #488 (B7b): dữ liệu giả + chữ hiển thị ⇒ TsuMIND, allowlist nhóm "hợp đồng vĩnh viễn" theo nội dung ⇒ `check-naming` full
> 1819 → 1353. Dòng `© tsudev` tách sang #489 - cổng Bảo vệ bản quyền cần 👤 chủ dự án Approve + Re-run (đúng thiết kế).
> CI từng đỏ `fonts:check` do Google trả CSS thiếu Chivo Mono 400 (tạm thời; máy đạt, chạy lại xanh). #487 gộp `3699c11`.
> Còn của B7: tên miền `tsudev.com` (B9: gom một chỗ + `TMNC-EXCEPTION`), tên repo cũ, winget (B10), chữ/chú thích sót, `ci.yml:243`
> (tệp nhạy cảm, PR riêng). WEB-0002: Release đầu `v26.12.0401` đã có ⇒ mục 3b + 3c MỞ KHOÁ (tin phiên tsutmylink 04/12).
> Phase kế: tiếp B7 (B9 tên miền) → WEB-0002 3b/3c → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau DP-0002 XONG, 04/12/2026)** - thêm trên khối "sau HD9R XONG".
>
> Phase DP-0002 XONG: #485 `1a5eb1e` (sync bộ quy ước `13.20.0` + HD9R), #486 `12ed629` (CODEOWNERS ⇒ `@tsumind-org/maintainers`);
> ruleset ⇒ `main-protection` (chủ dự án chạy, luật không đổi); `codeowners/errors` = 0 trên `main`. Phiếu DP-0002 HOÀN THÀNH.
> Chủ dự án đã áp mẫu quyền `ap-mau-quyen.py --ghi` (vòng đời PR: create/update-branch/merge/rerun/push nhánh) ⇒ agent tự đi trọn PR
> thường; tệp bảo vệ vẫn chờ chủ dự án Approve. Bộ quy ước đã có `13.21.0` (HD-0002, mẫu quyền) ⇒ sync ở lần kế.
> Việc còn ghi nhận: nâng cổng bản quyền theo lưu ý 5d (script chưa đọc `doi_ten_duoc_phep`), 5h `workflow_dispatch:`, 5i kế hoạch huy hiệu,
> `tokens:check` vào `.husky/pre-push`. Phase kế: **TM7 B7** → WEB-0002 3a → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau HD9R XONG, 04/12/2026)** - thêm trên khối "sau DP-0001 XONG".
>
> Phase HD9R XONG - không áp dụng (nhánh `docs/hd9r-khong-ap-dung`): website không có service worker nên luôn là bản mới nhất, không có
> workflow phát hành sản phẩm ⇒ không cần `app-integrity.json`; phần bản kê `recent` đã xong ở HD9B. Phiếu HD9R HOÀN THÀNH.
> Phiếu MỞ mới (04/12): `20261204_DP-0002` (sync `13.20.0` hạn 11/12 + team `maintainers`, CODEOWNERS/ruleset ⇒ dòng `!` chủ dự án) và
> `20261204_WEB-0002` (Tsu Tmy LINK: mục 3a chuẩn bị `products.tsutmylink` trong bản kê, chưa ghi `latest`; 3b-3c chờ Release đầu).
> Phase kế: **DP-0002** (sync `13.20.0`, gộp luôn `13.16.0` TM12) → TM7 B7 → WEB-0002 3a → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau DP-0001 XONG, 03/12/2026)** - thêm trên khối "sau HD9B XONG".
>
> Phase DP-0001 XONG (nhánh `chore/dp-0001-sync-standards-13-15`, chờ đẩy + PR): bộ quy ước `12.1.0` ⇒ `13.15.0`, cổng ĐẠT 15 lưu ý;
> dọn 13 phiếu đóng (`logs/handover/DA-DON.tsv`); `AGENTS.md` B.1d - **từ 04/12 phiếu mới cấp mã bằng `tsu-phieu moi`**, Phase xử
> lý phiếu id = mã phiếu, Phase khác `P<n>`. Phiếu DP-0001 HOÀN THÀNH. Lưu ý cổng mới chưa làm: 5h thêm `workflow_dispatch:` vào
> `ci.yml` + `bao-ve-ban-quyen-tu-kiem.yml`; 5i "Kế hoạch huy hiệu" trong PLAN (CERTIFICATION.md mục 3); 5d nâng cổng bản quyền theo
> `.standards/templates/ban-quyen/README.md` + `doi_ten_duoc_phep` (tệp nhạy cảm - chủ dự án duyệt).
> Bộ quy ước mới nhất đã là `v13.16.0` (TM12: chữ hiển thị TsuMIND, ECOSYSTEM_IDENTITY v4.3.0/BRAND_ASSETS v4.6.0) ⇒ lần sync kế lên
> `13.16.0`. Phiên điều phối đã ghi DP-0001 vào `ID1_TRACKER.md` (bộ quy ước PR #237).
> Sự cố trong PR #484: sync làm lệch `productAccents.generated.ts` (màu `guard`, `tmylink`) ⇒ CI Lint đỏ, pre-push không bắt
> (AKB `ISS-20261203-2350-3618`, phiếu `KN-0002` ĐÃ XỬ LÝ ở bộ quy ước `13.17.3`). Việc riêng (tệp cổng, PR riêng): thêm
> `npm run tokens:check` vào `.husky/pre-push`. Sau mọi lần sync: `npm run tokens:sync && npm run products:gen` trước commit.
> Phase kế: **HD9R** (favicon huy hiệu) → TM7 B7 → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau HD9B XONG, 03/12/2026)** - thêm trên khối "sau UX3-m XONG + deploy".
>
> Phase HD9B XONG: #482 gộp `677f57d` (bảng `AppVersionHistory`, `recent` trong `versions.json`, `kiemBanKe` chặn ký khi vi phạm); Neon
> migrate trước khi gộp (sao lưu `truoc-hd9b-20261203-2247.dump.age`); production có `recent`, chữ ký hợp lệ ⇒ phiếu HD9B HOÀN THÀNH.
> Kèm: sửa test `rateLimitStore` chập chờn ở máy dev (AKB `ISS-20261203-2254-263c`). Approve vẫn do chủ dự án chạy dòng `!`: bộ phân loại
> chặn agent gọi `duyet-pr.py` và chặn agent tự thêm quy tắc quyền dù được uỷ quyền bằng lời (AKB `LES-20261203-2254-548b`) ⇒ 👤 chủ
> dự án tự thêm quy tắc qua `/permissions`. Chủ dự án yêu cầu: gặp sự cố/xung đột/mẹo ⇒ agent TỰ ghi AKB/phiếu.
> Phase kế: **DP-0001** (sync bộ quy ước `13.15.0`, `tsu-phieu don --xoa` 13 phiếu, hạn 10/12) → HD9R (favicon huy hiệu) → TM7 B7 → UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau UX3-m XONG + deploy, 03/12/2026)** - thêm trên khối "sau UX3-m phần thẻ app".
>
> Phase UX3-m XONG: #478 (Postgres dev), #479 (Tsu Tmy LINK), #477 (UX3-m) gộp; deploy `tsumind.com` `deploy-2026.12.03.3` (agent chạy,
> token tầng 1); đo production đạt ⇒ phiếu LO1 + WEB1 + WEB2 HOÀN THÀNH. Hậu kiểm ADR-0014: #478 + #479 Approve qua `duyet-pr.py`
> (đọc toàn diff, kết luận trong nội dung Approve); #477 (tệp thương hiệu) chủ dự án Approve trực tiếp. `[OWNER]` PR #480 thêm
> `.github/check-ghim-duyet.txt` ("Bảo vệ bản quyền") - bộ phân loại chặn agent tự duyệt (`[Undermining Oversight]`, đúng: tệp quyết định
> check nào công cụ duyệt bỏ qua) ⇒ chủ dự án duyệt + gộp; có nó thì PR tệp thương hiệu sau agent tự đi trọn.
> Ghi nhận chưa làm: `eco-contributors.js` không token + cạn hạn mức API ghi im lặng mọi repo thành `private`/0 (nên dừng hẳn khi API lỗi);
> test `apps/frontend-main` chập chờn 1 lần ở pre-push (chưa rõ test nào). Phase kế: phiếu HD9B (trường `recent` bản kê phiên bản có
> ký - Phase riêng) + HD9R (huy hiệu favicon bản cũ) từ bộ quy ước; TM7 B7 phần còn lại; UX3-a.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau UX3-m phần thẻ app, 03/12/2026)** - thêm trên khối "sau LO1 XONG".
>
> UX3-m (nhánh `feat/ux3-m-the-tac-gia`): thẻ app "Tác giả" + ảnh chữ TSUMIND (wordmark cắt từ master, không gạch chân, hai bản theo
> chế độ) + nhãn "Tự phát triển" / "N người đóng góp"; ảnh trước-sau `docs/thiet-ke/anh/ux3-m-the-ung-dung-truoc-sau.webp`.
> `DownloadModal`: tab macOS/Linux "Tạm dừng" (ADR-0009) + phím mũi tên; `HomeShowcase` rà xong không sửa. PR #477: cổng Bảo vệ bản
> quyền chờ chủ dự án duyệt (ảnh logo mới). Sau gộp: deploy `tsumind.com` rồi đo `/apps` ⇒ phiếu LO1 tiêu chí 3.
> Postgres dev ĐÃ SỬA (03/12): không hỏng - cụm PG16 + binary PG18 + locale `vi_VN` đã gỡ; cụm cũ giữ ở
> `~/.tsudev/pgdata-pg16-20261203`, cụm PG18 mới đã migrate + seed, E2E `eco-cards` + `id-nav` 14/14 ở máy; `start-db.sh` báo rõ lệch
> phiên bản (PR #478). Tsu Tmy LINK ra mắt (phiếu WEB2): thẻ `/apps` + trạng thái "Sắp có" ở PR #479 (chờ xác nhận `Tmy156`).
> Thứ tự gộp: #478, #479, rồi #477 (cổng bản quyền ghim duyệt vào commit - `update-branch` #477 xong mới duyệt) ⇒ deploy một lần. Phiếu `20261203-WEB1` (Tsu Tmy LINK) chỉ ghi nhận, chờ phiếu "ra mắt". Bẫy chụp ảnh local: `next dev` chuyển
> hướng trình duyệt về `tsudev.localhost:8090` ⇒ chạy thêm `node scripts/dev-proxy.js`; Chromium trong sandbox Bash không nối được máy chủ
> dev ⇒ chạy cả máy chủ lẫn script chụp ngoài sandbox.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau LO1 XONG, 03/12/2026)** - thêm trên khối "sau HD7W + vá pre-push".
>
> Phase LO1 XONG: #473 gộp `2574dc5` (E2E `id-nav.spec.js` 10/10 trên CI); deploy Worker `tsudev-id` `8e9b9fa1`, `tsudev-console`
> `aae26720` (chủ dự án chạy); đo production phiếu LO1 tiêu chí 1 + 2 ĐẠT. Phiếu LO1 ĐANG XỬ LÝ tới khi xong UX3-m (tiêu chí 3).
> Quyền harness: phiếu `20261203-KN10` ĐÃ XỬ LÝ ở bộ quy ước 13.11.0 (mẫu `claude-permissions.json` có push/deploy/rerun/update-branch
>
> - deny push `main`/`--force`); 👤 chủ dự án thêm quy tắc qua `/permissions` hoặc chạy script gộp (agent không tự sửa quyền - 12.9).
>   Còn ghi nhận (chưa làm): CSP `img-src` cổng id không cho ảnh đại diện Google/GitHub; chữ "Đăng nhập ở tsudev.com" ở
>   `apps/console/components/ConsoleLayout.tsx`. Phase kế: **UX3-m**.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau HD7W + vá pre-push, 03/12/2026)** - thêm trên khối "sau LO1".
>
> Phiếu `20261203-HD7W` mục 1 XONG (PR #474 gộp `a630514`): `AGENTS.md` B.1 trỏ `~/.config/tsumind/render.env` +
> `~/.config/tsumind/neon-tsumind.env`, ghi chú vận hành Neon. Mục 2 (key Neon không hạn của `canh-site-cron`) + tách role ⇒ Phase TK2c.
> PR #475 gộp `5f06428`: `.husky/pre-push` CHẶN khi đẩy nhánh khác nhánh đang mở (test-cham chỉ kiểm được cây làm việc - lần đẩy
> đầu của LO1 vì thế không chạy test nào và CI đỏ `searchHeader.test.ts`). `git push` của agent bị bộ phân loại quyền chặn 03/12 ⇒
> chủ dự án chạy `! git push ...` hoặc thêm `allow` hẹp qua `/permissions`. Bẫy: cổng Bảo vệ bản quyền ghim duyệt vào commit đầu PR ⇒
> gộp các PR khác TRƯỚC, `update-branch` xong rồi mới xin duyệt (03/12 phải xin duyệt #473 hai lần).

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau LO1, 03/12/2026)** - thêm trên khối "sau TM7 B7a".
>
> LO1 (nhánh `fix/lo1-id-dieu-huong`): `navBase`/`NavBaseProvider` ở `packages/ui`, cổng `id` bọc `MAIN_URL` ⇒ header/footer trên `id.`
> là URL tuyệt đối tới `tsumind.com`; `/terms`, `/privacy` của login/signup dùng `MAIN_URL`; bỏ `interest-cohort` (id + console);
> `CDN_SRC` → `cdn.tsumind.com` (cả hai tên CDN chưa có DNS). Còn: E2E `id-nav.spec.js` chờ CI `e2e-app` (Postgres dev ở máy hỏng
> control file - chưa sửa, cần chủ dự án quyết init lại hay khôi phục); sau gộp ⇒ deploy Worker `id` + `console` rồi đo phiếu mục 6.
> Ghi nhận thêm (chưa làm): CSP `img-src` của cổng id không cho ảnh đại diện Google/GitHub; chữ "Đăng nhập ở tsudev.com" ở
> `apps/console/components/ConsoleLayout.tsx`. Phase kế: UX3-m.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau TM7 B7a, 03/12/2026)** - thêm trên khối "sau TK2".
>
> TM7 B7a (nhánh `chore/tm7-ten-san-pham-viet-lien`): tên sản phẩm viết liền (`TsuCwico`...) ở `ecosystem.ts` + test + chú thích ⇒
> `check-naming` mặc định = 0 trên tệp theo dõi; CI job Lint chạy `npm run naming:check` (`NAMING_STRICT=1`, chế độ mặc định - chủ
> dự án cho agent tự làm 03/12). KHÔNG đưa vào pre-push (quét cả tệp chưa theo dõi). Full = 1846 (chi tiết PLAN TM7). Phase kế: TK2b, NN1b, UX3.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau TK2, 03/12/2026)** - thêm trên khối "sau RQ1"; khối "sau WEB TsuDisk" nằm ở PR #469.
>
> TK2 XONG (PR #470 gộp `6e351c6`): deploy 3 Worker đọc tầng 1 `cloudflare-tsumind-workers.env` (đã đủ R2 + D1), kiểm trước bằng
> `npm --workspace apps/<app> run deploy -- --kiem`; deploy thật `tsudev-console` `c9e59f61` đạt. Bảng tầng token ở `AGENTS.md` B.1; phiếu
> TK1-ADR3 ĐÓNG phần tầng 1; HT1 ⇒ phiếu `20261203-HT1T` bộ quy ước. #468, #469 đã gộp + deploy.
> Phiếu `20261203-FM1` làm cùng XD4R khi sync bộ quy ước `13.6.0`+ (HD6 đã thành ADR-0014 bản `13.8.0` - sync khi phát hành).
> Phase kế: TK2b (👤 Environment `production` + secret CI), NN1b, UX3.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau WEB TsuDisk, 03/12/2026)** - thêm trên khối "sau RQ1".
>
> Phiếu `20261203-WEB1/WEB2_tsudisk` ĐÓNG (PR #469 đã gộp 03/12): `disk.tsumind.com`; trường mới `otherPlatforms`
> (nền tảng chưa phát hành: tạm dừng / không áp dụng); tên kho Scoop cục bộ `tsudev` → `tsumind` cho mọi app, `install.ps1` dùng
> tiếp kho tên cũ nếu có (sha256 cập nhật). Gửi phiếu `20261203-HD5` bộ quy ước (PACKAGING.md dòng 14).
> TM7 B7 (`NAMING_STRICT=1`) CHƯA mở khoá: `check-naming` full = 1838 dòng (03/12). Phase kế: TK2, NN1b, UX3.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau RQ1, 03/12/2026)** - thêm trên khối "sau NN1".
>
> RQ1 ĐÓNG (03/12): #467 gộp, dismiss #168/#169 (RC-1), `@dependabot rebase` #370. PR `fix/rq1-sau-gop`: sửa cảnh báo #178
> `js/log-injection` (CodeQL chỉ nhận `replace(..., '')`). Còn: #370 `marked` 18 (CI rồi 👤 duyệt), #107 chờ phiên điều phối áp ruleset
> ADR-0011. `.standards` còn v12.1.0 (mới nhất v13.3.0) - sync bộ quy ước là việc riêng; `gh-ra-quet.sh` chạy từ
> `~/projects/tsudev-standards/tsudev-standards/scripts/`. Bẫy lockfile npm 10 vs 11: AKB LES-20261203-1222-7fc8.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau NN1, 03/12/2026)** - thay khối "sau TM5C" bên dưới.
>
> Đã xong 03/12: **NN1** (nhánh `docs/nn1-nen-tang-giai-doan`): `docs/architecture.md` → `docs/ARCHITECTURE.md` (cổng 5g
> đọc đúng tên hoa) + mục "Nền tảng theo giai đoạn", "Website", bảng đối chiếu 5.2; `AGENTS.md` B.1 thêm 3 dòng; phiếu NN1 ĐÓNG.
> Khoảng trống 5.2 ⇒ **Phase NN1b** (Rust FFI/clippy/audit, `THREAT_MODEL.md`). `CLAUDE.md` còn trỏ `docs/architecture.md`
> (dòng "Theo vùng") - sửa ở cuối một phiên (không sửa giữa phiên: bust cache).
>
> Rà giao diện/bố cục 03/12 (chủ dự án yêu cầu): mọi việc giao diện còn mở gom vào **Phase UX3** (`docs/PLAN.md`) - kế hoạch
> gốc phiếu `20261119-65` + `20261124-UX1` + TDD v2.0. Bản sắc (sổ tay `TsuMIND/` navy/Exo 2 vs hiện trạng
> đen/xanh/Be Vietnam Pro) - ĐÃ CHỌN: ADR-0007 giữ hệ token hiện tại; phiếu HD3 + XD4 gửi bộ quy ước.
>
> Phiếu MỞ chưa xử lý (chưa commit): `20261203-CT0` (G0 dọn thay đổi), `20261203-RQ1-tsudev` (rà quét bảo mật, hạn 48 giờ - ưu
> tiên cao), `20261203-WEB1/WEB2_tsudisk` (thẻ TsuDisk `/apps`). Phase kế: **RQ1** (hạn), rồi WEB TsuDisk, TK2, NN1b, UX3.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau TM5C, 03/12/2026)** - thay khối "sau TM5b" bên dưới (đã xong).
>
> Đã xong 03/12 (phiên TM5C, phiếu `20261203-TM5C` mục 7): callback GitHub (👤 đổi, đăng nhập GitHub OK); cron `canh-site-cron`
> version `84b71d9b` (`SITE_URL=https://tsumind.com`); TMP1 ĐÓNG (xoá ~146 MB); GI1T ĐÓNG (#461 `scripts/console-env-sync.sh`);
> **XK2 ĐÓNG**: kid phát hành prod KHAC dev (4.4), `TOTP_ENCRYPTION_KEY` prod GIỮ - 2 bí mật TOTP prod giải bằng khoá dev cũ = 0 (4.5).
> Đo PKCE phát hiện 2 lỗi trang đồng ý (chưa từng hoàn tất từ 27/11): (1) meta `no-referrer` ⇒ `Origin: null` ⇒ 403 - #460
> `3992a56`, Worker `tsudev-id` `6e7f7ca2`; (2) CSP `form-action` của cổng chặn chặng redirect tới app - #463 `ce6a0e0` trang chuyển
> tiếp 200 (`lib/oidcResume.ts`), Worker `tsudev` `8afa5dc6`. HANDOFF §0.7 + AKB ISS-20261203-1047-9a51, LES-...-817d, LES-...-eb9e.
>
> Cổng "Bảo vệ bản quyền" `startup_failure` từ 03/12 01:19Z: policy org 15243 khớp theo tên repo, thiếu `tsumind` - chủ dự án đã thêm
> (giữ `tsudev`). PR Dependabot mở (#462 #454 #435 #391 #370) chạy lại cổng khi Dependabot rebase - ĐỪNG đóng/mở lại PR Dependabot.
> #396, #378 đỏ từ trước (không liên quan). `tsudev-tsudev` chỉ là MEMBER org (admin: `nguyentrangtinhsu`, `tsumind-tsudev`) - scope
> `admin:org` vô dụng, đã thu lại 03/12; policy org chỉ sửa trên web bằng tài khoản admin. `gh` active: `tsudev-tsudev`.
> `.env` dòng `MAIL_FROM=tsudev <...>` thiếu nháy ⇒ `set -a; . ./.env` dừng ở đó (XK2 4.4) - 👤/ủy quyền sửa (tệp bí mật).
>
> **Đo PKCE thật (UIF1B điều 3) ĐẠT cả `tsumind.com/oidc` lẫn `tsudev.com/oidc`** - UIF1B, TM5C ĐÓNG; đã ghi mục 4 phiếu TM5B ở
> `tsudev-ui-flutter`, `tsutramon` (chưa commit ở repo đó - phiên repo đó tự commit). Script `scripts/tm5b/do-pkce.mjs` dùng lại được.
>
> Phase kế: **NN1** (`docs/PLAN.md` "Hàng đợi phiếu"). Prompt: `tiếp NN1`.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau TM5b, 03/12/2026)** - thay hai khối 🔔 bên dưới (đã xong).
>
> Đã xong 03/12 (phiên `tsudev-19`): **TM5b** (#457 `1101113`, ADR-0006 mục "Thực thi TM5b"): `tsumind.com` CHÍNH tắc;
> `tsudev.com` chỉ phục vụ `/api/`, `/oidc/`, `/.well-known/`, `/install.*`, còn lại 301; `id.`/`console.` tên cũ 301; issuer
> theo host (`lib/issuerHost.ts`); đồng ý cho issuer cũ bằng khẳng định HMAC 60s; ROR `/.well-known/webauthn`; lối phụ passkey cũ
>
> - nhãn `legacyRp`. Phát hiện + sửa: issuer chính tắc từng lấy `SITE_URL || tsudev.com` - nay `siteUrl()` + render.yaml `SITE_URL`.
>   Phiếu TM10M, UT1 ĐÓNG; XK2 phần xoay XONG (còn 👤 đối chiếu kid/TOTP); 7 phiếu 02/12 + KN1 xếp ở `docs/PLAN.md` "Hàng đợi phiếu".
>
> Production 03/12: Render live `1101113` (blueprint sync + `INTERNAL_IDENTITY_SECRET` mới); Worker `tsudev` `9991ab07`,
> `tsudev-id` `a9056bf7` (thêm `id.tsumind.com`), `tsudev-console` `a30d8b3f`; `NEXTAUTH_SECRET` mới cả ba. Đo: discovery hai
> host đúng issuer, JWKS trùng; 301/miễn trừ đúng; webauthn JSON; providers github/google; canonical `https://tsumind.com`.
>
> 👤 Còn: (1) callback GitHub OAuth App ⇒ `https://tsumind.com/api/auth/callback/github` (tới khi đổi, đăng nhập GitHub hỏng);
> (2) đo điều 3 UIF1B (PKCE thật + entitlements) - nhờ app mẫu `tsumind-ui-flutter`; (3) XK2: đối chiếu `kid` phát hành dev ≠ prod;
> (4) GI1T: xem `scripts/console-secrets.sh`; (5) TMP1: xoá `~/.cache/tsumind-tmp-chuyen-20261202/...` (145 MB) nếu không cần.
> Cron `canh-site-cron`: `SITE_URL` đổi trong mã nhưng CHƯA deploy (đo `tsudev.com` vẫn 200 nhờ miễn trừ `/.well-known/`).
>
> **Việc còn lại có bước chi tiết cho agent: phiếu `logs/handover/20261203-TM5C_viec-con-lai-sau-tm5b.md`** (GitHub callback, đo
> PKCE điều 3, đóng XK2, GI1T, TMP1, deploy cron) - làm TRƯỚC NN1. Script đo: `scripts/tm5b/do-production.sh`,
> `scripts/tm5b/kiem-github-callback.sh` (lưu ý: không đăng nhập thì GitHub không lộ lỗi redirect_uri).
>
> Phase kế: **TM5C** rồi **NN1** (`docs/PLAN.md` "Hàng đợi phiếu"). Prompt: `tiếp TM5C`.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau PH3 + WEB1, 03/12/2026)** - khối sau TM5a bên dưới vẫn đúng, làm tiếp từ đó.
>
> Đã xong 03/12 (phiên `tsudev-18`): sync bộ quy ước `v12.1.0`; `AGENTS.md` B.1c - repo này nhận phiếu `WEB` toàn hệ
> (mở phiên: `grep -l "Trạng thái\*\*: MỞ" logs/handover/*-WEB*.md`); `/apps` theo ADR-0009 (`pausedPlatforms` suy từ
> `ADR0009_PAUSED`, ngoại lệ Lotus Linux); website tramon/cwico/swico/qulythuchi/files sang `*.tsumind.com`; nguyên văn
> `TsuMIND Pro` + modal không chính thức. Phiếu PH3, WEB1 ĐÓNG. Gửi `XD1` cho app-la-ban (`/og-image.png` 404).
>
> Production 03/12: #455 gộp `5d8701a`; Render live `5d8701a`; Worker `tsudev` version `12ee556c` (tsudev.com + tsumind.com).
> Đo: `/apps` 13 nhãn "tạm dừng phát triển" (Linux ×3, macOS/iOS ×3), 5 app trỏ `*.tsumind.com`; `/pro` "TsuMIND Pro";
> providers chỉ github/google. Mới: `npm run test:cham` (pre-push) + `npm run ci:cho -- <PR>` (chờ CI theo SHA) - `docs/testing.md`.
>
> Chờ phiếu `WEB`: Lotus Share, Sound Db, TsuDisk, Tsu Contact khi chuyển `*.tsumind.com`; TsuScan, Tsu Guard khi website lên (Tsu Guard đã có logo riêng - phiếu `20261203-WEB1_tsuguard` ĐÓNG, chỉ ghi nhận).
> Phiếu MỞ chưa xử lý trong repo (chưa commit): NB1R, NN1, UT1, TK1-ADR3, TMP1, GI1T, TM10M - đọc ở phiên sau.
> Phase kế: **TM5b** (khối dưới). Prompt: `tiếp TM5b`.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau TM5a, 01/12/2026)** - làm theo thứ tự:
>
> Đã xong 01/12: **TM5a** (#445 `6943eb2`, ADR-0006): auth-service phục vụ issuer theo host (`OIDC_ALT_MAIN_URLS` trong
> `render.yaml`, Render tự đồng bộ). Đo: Render + `X-Forwarded-Host: tsumind.com` ⇒ issuer + mọi endpoint ở
> `https://tsumind.com/oidc`; `tsudev.com/oidc` không đổi; host lạ ⇒ issuer chính tắc; JWKS hai host giống hệt. Migration
> `20261201190000_passkey_rpid` đã áp Neon (dump `~/tsudev-backups/truoc-tm5a-20261201-1835.dump`).
>
> 1. **Phase TM5b** (`docs/PLAN.md` - kế hoạch đã duyệt ở ADR-0006 + plan TM5): cắt canonical `tsumind.com`, cổng
>    `id.tsumind.com`, 301 host cũ (trừ `/api/`, `/oidc/`, `/.well-known/`, `install.*`), đồng ý issuer cũ bằng khẳng định
>    HMAC 60s + GET, `/.well-known/webauthn` (ROR), lối phụ passkey cũ + badge `legacyRp`. 👤 ngay sau deploy: đổi callback
>    GitHub OAuth App sang `https://tsumind.com/api/auth/callback/github`. Xong ⇒ đo UIF1B mục 1, ghi "issuer theo host:
>    BẬT", nhắn `tsumind-ui-flutter` + `tsutramon` (chờ mốc; đo luồng refresh token của issuer cũ sau cắt).
> 2. XONG TK1 (#447): script ghim account, hết tham chiếu `cloudflare.env`; token `cloudflare-access.env` cũng hết hạn ⇒ 👤
>    cấp token Access mới khi cần sửa Access theo `docs/cloudflare-tokens.md` (tạo/sửa/Roll + lệnh ghi tệp). Đã báo `projects-40`.
>    Token deploy `cloudflare.env` tạo mới 01/12/2026, **hết hạn 01/03/2027** ⇒ 👤 tạo lại từ 15/02/2027 (sổ hạn
>    `~/.local/share/tsumind/so-han.tsv` + `so-han.py`, lịch gộp `tsumind-lich-han-khoa-nen-tang.ics`). Token Access: chưa cần (console đã sau Access).
> 3. XONG MH1: 7 dump đã mã hoá age + shred (khoá `~/.config/tsumind/backup-age.env`); 👤 sao `AGE_IDENTITY` ra ngoại tuyến.
>    XONG XK2 phần dev (4.2): `.env` + 2 `.env.local` đạt `KEY=VALUE`, 4 bí mật dev đã sinh lại không in. XK2 4.1 (production)
>    đi cùng deploy TM5b; phiếu đóng khi xong.
> 4. Postgres dev 5433 vẫn hỏng (ISS-20261201-0050-8ae8): test cần DB chỉ chạy được trên CI.
>
> Prompt phiên sau: `tiếp TM5b` - đọc khối này, ADR-0006, `docs/PLAN.md` Phase TM5b; Plan đã duyệt, thực thi luôn.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-6d, TM7 + TMD1, 01/12/2026)** - làm theo thứ tự:
>
> Đã xong 01/12: #433 gộp `cbc52f6` (gom #431 CODEOWNERS + #432 B11/v10.7.0 + TsuMIND hiển thị/logo), #434 B4+B8 (phiên
> song song); deploy `tsudev` + console + id; production đo: logo `tsumind-lockup-*`, favicon, `og-image.png` 200, tiêu đề
> "TsuMIND - ...", providers chỉ GitHub/Google. TMD1: `tsumind.com` + `www.tsumind.com` gắn vào Worker `tsudev` (#436), 200 +
> noindex (NEXTAUTH_URL vẫn tsudev.com). Render backend live `cbc52f6`.
>
> 1. Phase TM7b - B9 (`docs/PLAN.md`): đổi canonical sang `tsumind.com` qua `config/topology.json` (`prod.domain` +
>    `legacyDomains`). Đi CÙNG TM5 (`id.tsumind.com`, cookie domain, issuer): 👤 thêm callback OAuth GitHub/Google cho
>    `tsumind.com`, hostname Turnstile `id.tsumind.com`. `routes` của wrangler PHẢI khai đủ host cũ + mới (deploy gỡ domain
>    không khai - phiên điều phối đã thử). Miễn trừ 301 (TM10): `files.tsudev.com/phien-ban.json` giữ 200 (phiếu TM56).
>    01/12 (UIF1C): Turnstile ĐÃ thêm `tsumind.com` (phủ `id.tsumind.com`). Google OAuth client ĐÃ thêm (chủ dự án 01/12,
>    đo bằng `accounts.google.com/o/oauth2/v2/auth`: 3 redirect `tsudev.com`/`tsumind.com`/`id.tsumind.com` OK, đối chứng chưa
>    đăng ký = `redirect_uri_mismatch`) origins + redirect `https://{tsumind.com,id.tsumind.com}/api/auth/callback/google`. GitHub: tạm
>    giữ cầu qua `tsudev.com`; phương án cuối (đổi callback lúc cắt B9 hoặc App thứ hai) chốt trong kế hoạch TM5 - phiếu UIF1C.
>    TM5 xong ⇒ ghi "issuer theo host: BẬT" vào UIF1 mục 4.2 + nhắn `tsudev-ui-flutter-4c` (phiếu UIF1B).
> 2. XONG: `www.tsumind.com` 308 (#437), `console.tsumind.com` sau Access = 302 (#438). Còn `id.tsumind.com` (TM5, mục 1).
> 3. TM7XR: đồng bộ bộ quy ước `v10.10.0` khi có tag (check-naming hết fail-open, kiểm mẫu BRE của `allowlist-legacy.txt`).
> 4. Postgres dev 5433 "control file corrupt" (ISS-20261201-0050-8ae8) - `npm run dev:full` nếu chấp nhận mất dữ liệu dev.
>    Phiếu XK1/XK2 còn MỞ; CP4b vẫn chờ (khối 🔔 dưới). PR của agent tự merge theo phiếu AM1 khi mọi check xanh.
>
> Prompt phiên sau:
>
> ```text
> Đọc AGENTS.md, CHỈ khối 🔔 đầu tiên của logs/STATE.md, docs/PLAN.md (Phase TM7b) và phiếu TM56/TMD1/AM1. akb start +
> akb search "tsumind.com B9". Nhắc XK1/XK2. Lên Plan Mode (Opus) lập phương án B9+TM5 (canonical tsumind.com, cookie,
> OAuth, passkey) - liệt kê việc 👤 trước; thực thi phần mã, PR, tự merge khi xanh (AM1), deploy, đo. Cuối phiên: STATE,
> phiếu TM56/TMD1 mục kết quả, akb close + sync.
> ```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-CP4a lên production, 27/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **CP4b** (phiếu [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md) hàng CP4),
>    Plan Mode trước: cookie `__Host-` ở `id.`, main + console thành RP OIDC (PKCE), Google/GitHub callback sang `id.`
>    (👤 console OAuth), bỏ cầu `tsudev.com/oauth-start`, Observatory A+ cho `id.`. Không đổi issuer, rpID passkey.
> 3. 👤 còn của CP4a: thử passkey cũ + mở trang tài khoản ở `id.tsudev.com` khi đã đăng nhập (agent chưa đo được);
>    dismiss GitGuardian 41140300 (máy không có token); xoá ba tài khoản ACC1 mục 2a; phiếu **XK1/XK2 còn MỞ**.
> 4. Phiếu toàn hệ mới [`20261127-GH1`](handover/20261127-GH1_ra-quet-khac-phuc-moi-van-de-repo-github-toan-he.md):
>    phần của tsudev còn #139 `js/log-injection` (`packages/auth/src/edge.ts:138`), #107 BranchProtection, 6 PR mở -
>    làm gộp với SEC3 + LG4 sau CP4b (hoặc chen trước nếu chủ dự án muốn). Phiếu MỞ khác: `20261127-LOGIN1`.
> 5. Còn nợ: DPoP `cnf.jkt` cho INT1-c; đo lại `app_header_missing` sau 03/12; SEC3, LG4, CTX1, PRO3.
>
> Đã xong CP4a (27/11): #426 squash `61afefc`, Render `live`, `tsudev` `deploy-2026.11.27.3`, cron `35313e29`; 19 cảnh
> báo CodeQL missing-rate-limiting dismiss có kiểm chứng. Số đo: phiếu CP1 mục 3 (dòng "tsudev-CP4 (phiên 2)").
>
> Prompt phiên sau:
>
> ```text
> Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới (không đọc khối 🔔 cũ hơn).
> Chạy akb start + akb search "CP4b oidc rp pkce __Host" trước khi làm. Nhắc chủ dự án XK1/XK2 đầu phiên (và NH1 nếu
> đã tới 28/11). CP4a đã lên production. Lập phương án CP4b ở Plan Mode (phiếu CP1 hàng CP4, ADR-0005, chuẩn một cổng
> đăng nhập v9.0.0), rồi thực thi. Không đổi issuer OIDC, rpID passkey, URL app đã ghim; không đăng xuất hàng loạt.
> Quyền: tự commit/push/PR/gộp khi check bắt buộc xanh, tự deploy Worker (scripts/deploy-frontend.js,
> XDG_CONFIG_HOME=~/.config/wrangler-tsudev) và đo production. Biến Render, dashboard Cloudflare, console OAuth là
> việc 👤. Cuối phiên: phiếu CP1, khối 🔔 mới, CHANGELOG + thẻ deploy, LOCKS, akb close + sync. Xong một phase thì dừng.
> ```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-CP4 nhịp CP4a, 27/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **Hoàn tất CP4a** (PR #426, nhánh `feat/cp4-id`): mã xong, `tsudev-id` đã lên (`id.tsudev.com`, version
>    `cf9e0046`); `tsudev.com` CHƯA deploy, PR CHƯA gộp. Thứ tự (phiếu
>    [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md) mục 3 dòng tsudev-CP4):
>    (a) 👤 đặt biến Render `INTERNAL_IDENTITY_SECRET_ID` cho `tsudev-backend` (giá trị ở
>    `~/.config/tsudev/keys/id.env`, KHÔNG in); (b) 👤 `nguyentrangtinhsu` Approve #426 + Re-run "Bảo vệ bản quyền";
>    👤 dismiss 12 cảnh báo CodeQL "Missing rate limiting" của #426 (false positive - bộ phân loại chặn agent);
>    (c) agent: CI xanh -> gộp -> Render `live` -> deploy `tsudev` (main) + cron `tsudev-newsroom-cron` -> đo issuer
>    `https://tsudev.com/oidc` không đổi, `tsudev.com/login` 308 sang `id.`, `/api/auth/providers` chỉ google/github,
>    `versions.json` 200, trang tài khoản ở `id.` hết 401; (d) 👤 thử passkey cũ đăng nhập ở `id.`.
> 3. Sau đó **CP4b**: cookie `__Host-` ở `id.`, main + console thành RP OIDC (PKCE), Google/GitHub callback sang `id.`
>    (👤 console OAuth), bỏ cầu `tsudev.com/oauth-start`, Observatory A+ cho `id.`.
> 4. 👤 còn từ CP3: dismiss 12 cảnh báo CodeQL của #424 + GitGuardian 41140300; xoá ba tài khoản ACC1 mục 2a; phiếu
>    **XK1/XK2 (xoay khoá) còn MỞ**. Phiếu mới MỞ: [`20261127-LOGIN1`](handover/20261127-LOGIN1_ra-soat-mot-cong-dang-nhap.md).
> 5. Còn nợ: DPoP `cnf.jkt` cho INT1-c; đo lại `app_header_missing` sau 03/12; SEC3, LG4, CTX1, PRO3.
>
> Prompt phiên sau:
>
> ```text
> Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới (không đọc khối 🔔 cũ hơn).
> Chạy akb start + akb search "CP4 id.tsudev.com" trước khi làm. Nhắc chủ dự án XK1/XK2 đầu phiên. Hoàn tất CP4a
> (PR #426): kiểm 👤 đã đặt biến Render INTERNAL_IDENTITY_SECRET_ID và Approve chưa; check bắt buộc xanh thì gộp,
> chờ Render live, deploy tsudev (scripts/deploy-frontend.js, XDG_CONFIG_HOME=~/.config/wrangler-tsudev) + cron
> canh-site-cron, đo production theo phiếu CP1 mục 3 dòng tsudev-CP4. Xong CP4a mới lập phương án CP4b ở Plan Mode.
> Quyền: tự commit/push/PR/gộp khi check bắt buộc xanh, tự deploy Worker và đo production. Biến Render, dashboard
> Cloudflare, console OAuth là việc 👤. Cuối phiên: phiếu CP1, khối 🔔 mới, CHANGELOG + thẻ deploy, LOCKS, akb close + sync.
> ```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-CP3, 27/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **CP4** - cổng `id.tsudev.com` (phiếu [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md)
>    mục 1 hàng CP4), Plan Mode trước, đúng ADR-0005 + `.standards/docs/CONTROL_PLANE.md` + chuẩn "một cổng đăng nhập"
>    (tsudev-standards **v9.0.0** `AUTH_AND_ACCOUNT.md`; `.standards` của repo còn v7.2.0 - đồng bộ lên v9 là bước đầu
>    CP4, khi đó cần `.central-login-allow` cho chính cổng `id.`). Không đổi issuer OIDC (`https://tsudev.com/oidc`),
>    rpID passkey, URL app đã ghim. App cài đặt nhận phiên qua trình duyệt (PKCE, loopback/deep link) - chủ dự án chốt 27/11.
> 3. Kèm trong CP4 (nhỏ): gỡ đường cũ `/api/internal/versions` (CP3 giữ một nhịp, nay đã có `/api/pipeline/versions`);
>    VS1 mục 4 - bộ đệm bền cho cặp `versions.json`/`.sig` ở Worker (Cache API hoặc R2) + giám sát mã khác 200.
> 4. 👤 chủ dự án: dismiss 12 cảnh báo CodeQL "Missing rate limiting" của #424 + #141/#142/#143 + GitGuardian 41140300
>    (false positive); xoá ba tài khoản ở phiếu ACC1 mục 2a qua `console.tsudev.com/accounts`; thêm email tác giả khác vào
>    policy Access (nếu có); mở thử `console.` một lượt (duyệt, soạn bài, tải tệp); phiếu **XK1/XK2 (xoay khoá) còn MỞ**.
> 5. Còn nợ: DPoP `cnf.jkt` cho INT1-c; đo lại `app_header_missing` sau 03/12 trước khi bật `X_TSU_APP_REQUIRED`;
>    SEC3, LG4, CTX1, PRO3.
>
> Đã xong CP3 (27/11): PR #424, Render `live` `2ef7635`, `tsudev-console` + `tsudev` `deploy-2026.11.27.2`, R2 CORS chỉ
> `console.`. Số đo + chi tiết: phiếu CP1 mục 3 (dòng 27/11 tsudev-CP3).
>
> Prompt phiên sau:
>
> ```text
> Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới (không đọc khối 🔔 cũ hơn).
> Chạy akb start + akb search "CP4 id.tsudev.com oidc passkey" trước khi làm. Nhắc chủ dự án XK1/XK2 đầu phiên.
> CP3 đã xong (27/11). Làm phase CP4 của phiếu logs/handover/20261126-CP1 mục 1 (cổng id.tsudev.com), đúng ADR-0005,
> .standards/docs/CONTROL_PLANE.md và chuẩn một cổng đăng nhập tsudev-standards v9.0.0 (đồng bộ .standards lên v9
> trước); lập phương án ở Plan Mode trước khi sửa mã. Không đổi issuer OIDC, rpID passkey hay URL app đã ghim; passkey
> cũ phải đăng nhập được ở id. Kèm: gỡ /api/internal/versions, bộ đệm bền versions.json (VS1 mục 4). Quyền: tự chọn
> phương án, tự commit/push/PR/gộp khi check bắt buộc xanh, tự deploy các Worker (XDG_CONFIG_HOME=~/.config/wrangler-tsudev,
> qua scripts/deploy-frontend.js) và đo production. Bí mật mới sinh vào ~/.config/tsudev/keys/ (600), không in ra; biến
> Render và dashboard Cloudflare là việc 👤. Chỉ dừng hỏi khi gặp việc 👤 hoặc cổng Bảo vệ bản quyền. Cuối phiên: cập
> nhật phiếu CP1 (bảng phase + mục 3), khối 🔔 mới ở đầu STATE kèm prompt, CHANGELOG + thẻ deploy nếu deploy, nhả
> LOCKS, akb close + akb sync. Xong một phase thì dừng.
> ```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-ACC1, 27/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **CP3** (phiếu [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md) mục 1) - Plan Mode
>    trước, đúng ADR-0005 + `.standards/docs/CONTROL_PLANE.md`. Không đổi issuer OIDC, rpID passkey, URL app đã ghim.
> 3. 👤 chủ dự án: dismiss CodeQL #143 (false positive, phiếu ACC1 mục 3), #141/#142, GitGuardian 41140300; xoá ba tài
>    khoản ở phiếu ACC1 mục 2a qua `console.tsudev.com/accounts`; phiếu XK1/XK2 (xoay khoá) còn MỞ.
> 4. Đo lại `app_header_missing` sau 03/12 trước khi bật `X_TSU_APP_REQUIRED`. Chưa làm: SEC3, LG4, CTX1, INT1-c, PRO3.
>
> Đã xong ACC1 (27/11): #421 logo Tsu Swico theo chế độ Sáng/Tối, #422 rào chắn tạo/liên kết tài khoản; Render `live`
> `a5a98b0`, frontend `deploy-2026.11.27.1`. Chi tiết + số đo: phiếu ACC1 mục 3.
>
> Prompt phiên sau:
>
> ```text
> Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới (không đọc khối 🔔 cũ hơn).
> Chạy akb start + akb search trước khi làm. ACC1 đã xong (27/11). Làm phase CP3 của phiếu
> logs/handover/20261126-CP1 mục 1, đúng ADR-0005 và .standards/docs/CONTROL_PLANE.md; lập phương án ở Plan Mode
> trước khi sửa mã. Không đổi issuer OIDC, rpID passkey hay URL app đã ghim. Quyền: tự chọn phương án, tự
> commit/push/PR/gộp khi check bắt buộc xanh, tự deploy hai Worker (XDG_CONFIG_HOME=~/.config/wrangler-tsudev) và
> đo production. Bí mật mới sinh vào ~/.config/tsudev/keys/ (600), không in ra; biến Render và dashboard Cloudflare
> Zero Trust là việc 👤. Chỉ dừng hỏi khi gặp việc 👤 hoặc cổng Bảo vệ bản quyền. Cuối phiên: cập nhật phiếu CP1
> (bảng phase + mục 3), khối 🔔 mới ở đầu STATE kèm prompt, CHANGELOG nếu deploy, akb close + akb sync. Xong một
> phase thì dừng.
> ```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-CP2 chốt, 26/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **Phép đo CP2 cuối, cần 👤**: đăng nhập lại `tsudev.com`, mở `console.tsudev.com/accounts` (OWNER + TOTP) - danh
>    sách tài khoản phải hiện. Sau đó agent đọc log Render: không có `[access] JWT Access không đạt` và không có
>    `[console] chưa có`. Chưa đạt ⇒ sửa trước CP3 (lùi: `docs/console-access.md` mục 4). Chưa đạt thì KHÔNG làm CP3.
>    2b. **ACC1 - bảo mật tài khoản, TRƯỚC CP3** (phiếu [`20261126-ACC1`](handover/20261126-ACC1_ra-soat-tai-khoan-va-duong-tao-tai-khoan.md)):
>    seed chốt production, cấm tự liên kết OAuth vào vai trò cao, step-up cho liên kết, email trùng kiểu Gmail. Plan Mode trước.
>    26/11 chủ dự án đã mở `console./accounts` được, log Render không có `[access]`/`[console]` ⇒ **CP2 ĐẠT**.
> 3. **CP3** (phiếu [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md) mục 1).
> 4. Đo 26/11: CP1 sạch; `app_header_missing` còn 2 dòng ⇒ chưa bật `X_TSU_APP_REQUIRED` (đo lại sau 03/12).
> 5. Chưa làm: SEC3, LG4 (khối CP1 mục 5-6 bên dưới), `20261126-CTX1` (phiên `projects-dc` gửi, chờ chủ dự án giao).
>    INT1-c, PRO3 như cũ. 👤 đóng cảnh báo CodeQL #141/#142 và GitGuardian 41140300 (false positive / khoá giả).
>
> Đã xong CP2 (26/11): #417 (`6323f28`) + #418, `deploy-2026.11.26.5`, Worker `tsudev-console`, secret + xoay
> `NEXTAUTH_SECRET`, 👤 đặt 4 biến Render (deploy `live` 19:08). Đo đạt: ẩn danh `console.` ⇒ 302 Access; backend nhận
> chữ ký biên khoá console (GET `/api/posts` ký đúng 200, không ký / ký sai 401); `tsudev.com` không hồi quy.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-CP1, 26/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **Đo bộ đếm CP1** (Render `live` bản `d2bf0f1` có #414 sau lần `aeab126` update_failed): log Render `text=edge`
>    7 ngày; `curl https://tsudev-backend.onrender.com/api/posts` rồi đọc log Render tìm dòng
>    `[edge] lượt KHÔNG qua biên (ghi): thieu|GET /api/posts|cong-cu`; lượt qua `tsudev.com` không được sinh dòng
>    `thieu` nào cho `/api/posts`, `/oidc`, `/ent`, `/api/identity` (nếu có ⇒ một đường ký sai, sửa trước CP2).
> 3. **Kiểm cổng `X-Tsu-App`** (2 phút): truy vấn `app_header_missing` 7 ngày (`docs/release-signing.md` §Cổng
>    X-Tsu-App). 26/11 còn 2 dòng ⇒ chưa bật. Hết dòng 7 ngày ⇒ bật `X_TSU_APP_REQUIRED=1` (👤 Render), đo 400.
> 4. **CP2 - khung `console.`** (phiếu [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md)
>    mục 1; ADR-0005; `.standards` v7.2.0 `CONTROL_PLANE.md` mục 3). Access đã dựng (AUD ở
>    `~/.config/tsudev/keys/console-access.env`). Worker `console` cần khoá biên RIÊNG (backend nhận danh sách khoá).
> 5. **Phiếu SEC3** (điều phối `projects-82` đã giao 26/11): mục 2.1-2.5 cho repo tsudev, trọng tâm 2.3 web; báo lại
>    `projects-82` qua SendMessage.
> 6. **Phiếu LG4** ([`20261126-LG4`](handover/20261126-LG4_bo-nhac-dang-nhap-tu-dong-khong-lam-phien-toan-he.md), thay
>    LG3 - LG3 ĐÓNG): đồng bộ `.standards` v8.0.0; KHÔNG gắn `<tsu-signin-reminder>`, thêm `<tsu-account-entry>`;
>    `/privacy#dang-nhap` "đăng nhập khi bạn chọn"; rà không One Tap/chấm đỏ/lời mời tự hiện (PRODUCT_POLICY 3.8).
>    Có thể gộp cùng phiên SEC3; xong báo `projects-82`.
> 7. INT1-c chỉ khi 👤 đưa SHA-256 chứng thư ký. PRO3 như khối cũ.
>
> Đo 26/11 sau deploy: gọi thẳng `*.onrender.com` ⇒ log `[edge] thieu|GET /api/posts|cong-cu` (+ `/api/projects`,
> `/oidc/.well-known`); lượt qua `tsudev.com` (trang, JWKS, OIDC, tìm kiếm) và nhịp cron không sinh dòng `thieu` nào.
>
> Đã xong 26/11 (tsudev-CP1): khoá origin `X-Tsu-Edge` ở chế độ `ghi` (#414) - bên kiểm `@tsudev/auth` `edgeGuard()`
> ở ba service, bên ký Worker `tsudev` + `tsudev-newsroom-cron` (đã `wrangler secret put` + deploy), `/api/admin/edge-stats`.

**Prompt chuẩn cho phiên kế tiếp** (từ 28/11 thêm câu đầu "Làm phiếu 20261128-NH1 trước."):

```text
Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới
(không đọc các khối 🔔 cũ hơn). Chạy akb start + akb search trước khi làm.

CP2 đã đạt (26/11). Làm phiếu 20261126-ACC1 trước CP3.

Làm theo thứ tự: (1) phase ACC1 (khối 🔔 mục 2b), xong thì dừng; phiên sau (2) phase CP3 của phiếu logs/handover/
20261126-CP1 mục 1, đúng ADR-0005 và .standards/docs/CONTROL_PLANE.md; lập
phương án ở Plan Mode trước khi sửa mã. Không đổi issuer OIDC, rpID passkey hay
URL app đã ghim.

Quyền: tự chọn phương án kỹ thuật, tự commit/push/mở PR/gộp khi CI xanh, tự
deploy hai Worker (XDG_CONFIG_HOME=~/.config/wrangler-tsudev) và đo production.
Bí mật mới: sinh vào ~/.config/tsudev/keys/ (600), không in ra; biến Render và
dashboard Cloudflare Zero Trust là việc 👤. Chỉ dừng hỏi khi gặp việc 👤 hoặc
cổng Bảo vệ bản quyền.

Cuối phiên: cập nhật phiếu CP1 (bảng phase + mục 3), khối 🔔 mới ở đầu STATE kèm
prompt cho phase kế tiếp, CHANGELOG nếu có deploy, akb close + akb sync. Xong
một phase thì dừng.
```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-CP0, 26/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **Kiểm cổng `X-Tsu-App`** (2 phút): truy vấn `app_header_missing` 7 ngày (`docs/release-signing.md` §Cổng X-Tsu-App,
>    URL Neon ở `~/.config/tsudev/neon.env`). Còn dòng (26/11: chưa app nào gửi header) ⇒ KHÔNG bật; đã hết ⇒ bật
>    `X_TSU_APP_REQUIRED=1` trên Render (bị chặn ⇒ đưa chủ dự án). Đo: thiếu header ⇒ 400.
> 3. **CP1 - khoá origin `X-Tsu-Edge`** (phiếu [`20261126-CP1`](handover/20261126-CP1_tram-dieu-hanh-va-cong-xac-thuc-tap-trung.md)
>    mục 1; ADR-0005; chuẩn `.standards` v7.2.0 `CONTROL_PLANE.md` - đồng bộ `.standards` trước nếu còn v7.1.0).
>    Các phase sau CP2-CP7 mỗi phiên một phase.
>    3b. ✅ Cloudflare Access cho `console.` ĐÃ DỰNG 26/11 (team `purple-cake-8f2a.cloudflareaccess.com`, AUD ở
>    `~/.config/tsudev/keys/console-access.env`); `EDGE_SIGNING_KEY` ĐÃ đặt trên Render (bản gốc `keys/edge.env`).
>    CP1/CP2 dùng ngay. Đổi email: sửa `~/.config/tsudev/console-access-emails.txt` rồi chạy lại script `--ap-dung`.
>    3c. **Phiếu SEC3** toàn hệ (`logs/handover/20261126-SEC3_*`): phần của repo tsudev - kiểm kê, dọn PR, cổng mã sạch.
> 4. **INT1-c** (Key Attestation) chỉ khi 👤 đã đưa SHA-256 chứng thư ký từng app; nếu chưa ⇒ để sau CP1.
> 5. LG3: gắn `<tsu-signin-reminder>` khi có trang cần. PRO3: (e) logo BCT chờ DK2; khung ảnh Pro trên Avatar.
>
> Đã xong 26/11 (tsudev-CP0): 7 cảnh báo CodeQL `js/missing-rate-limiting` (#111-113, #128-129, #136-137) đánh dấu
> false positive kèm route giới hạn đã kiểm (`@tsudev/ratelimit` không được CodeQL mô hình hoá); #107 (Scorecard
> branch protection) giữ - đánh đổi có chủ đích. Lập kế hoạch trạm điều hành `console.` + cổng `id.`: tsudev-standards
> v7.2.0 `CONTROL_PLANE.md`, ADR-0005, phiếu CP1 (7 phase).

**Prompt chuẩn cho phiên kế tiếp** (từ 28/11 thêm câu đầu "Làm phiếu 20261128-NH1 trước."):

```text
Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới
(không đọc các khối 🔔 cũ hơn). Chạy akb start + akb search trước khi làm.

Làm theo thứ tự khối 🔔: (1) kiểm nhật ký app_header_missing, đủ điều kiện thì
bật X_TSU_APP_REQUIRED=1 và đo; (2) phase kế tiếp CHƯA ✅ của phiếu
logs/handover/20261126-CP1 mục 1 (bắt đầu CP1), đúng ADR-0005 và
.standards/docs/CONTROL_PLANE.md; tham chiếu ~/projects/ubnd CHỈ ĐỌC theo mục 0
của phiếu. Mỗi cơ chế chặn đi ghi → số đo sạch → chan; không đổi issuer OIDC,
rpID passkey hay URL app đã ghim.

Quyền: tự chọn phương án kỹ thuật, tự commit/push/mở PR/gộp khi CI xanh, tự xử
lý cảnh báo CodeQL đã kiểm chứng, tự deploy frontend và đo production. Migration:
URL Neon ở ~/.config/tsudev/neon.env (không in nội dung) - pg_dump 18 sao lưu vào
~/tsudev-backups, kiểm tệp dump tồn tại, migrate lên Neon TRƯỚC rồi mới gộp, xác
nhận bằng prisma migrate status. Bí mật mới: sinh vào ~/.config/tsudev/keys/ (600),
không in ra log; Worker dùng wrangler secret put; biến Render và dashboard
Cloudflare Zero Trust là việc 👤 - đưa bước cụ thể rồi làm tiếp phần khác. Chỉ
dừng hỏi khi gặp việc 👤 hoặc cổng Bảo vệ bản quyền.

Tiết kiệm: định vị bằng grep rồi đọc đúng đoạn; chạy test theo workspace bị ảnh
hưởng; gộp cổng (format/lint/typecheck/topology) một lần cuối cụm; dồn sửa tài
liệu/STATE/CHANGELOG vào cùng PR với code; chờ CI bằng tác vụ nền; không sửa
cây làm việc trong lúc deploy chạy nền.

Cuối phiên: cập nhật phiếu CP1 (bảng phase + mục 3), khối 🔔 mới ở đầu STATE kèm
prompt chuẩn cho phase kế tiếp, CHANGELOG nếu có deploy, akb close + akb sync,
báo điều phối qua SendMessage. Trả lời tôi bằng tiếng Việt, ngắn gọn.
```

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-INT1b, 26/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **INT1-c** (phiếu [`20261125-INT1`](handover/20261125-INT1_toan-ven-ung-dung-bat-buoc-cap-nhat.md) mục 6):
>    Android Key Attestation (`/api/attest/nonce`, `/api/attest/android`, bảng `AttestedKey`), DPoP bắt buộc ở
>    `/api/me/entitlements`, `403 untrusted_client` ghi `SecurityAuditLog`. ⛔ 👤 cần SHA-256 chứng thư ký từng app +
>    migrate Neon trước khi gộp.
> 3. 👤 INT1-f: khi `SecurityAuditLog` hết dòng `app_header_missing` (truy vấn ở `docs/release-signing.md` §Cổng
>    X-Tsu-App) ⇒ đặt `X_TSU_APP_REQUIRED=1` trên Render (thiếu header ⇒ 400).
> 4. 👤 CodeQL #136/#137 (`js/missing-rate-limiting`) vẫn "open" theo API sau khi gộp #409 - kiểm lại trên tab Security.
> 5. LG3 còn lại: gắn `<tsu-signin-reminder>` khi có trang cần. PRO3 còn: (e) logo BCT chờ DK2; khung ảnh Pro trên Avatar.
>
> Đã xong 26/11 (tsudev-INT1b): gộp #409 (INT1-a + `suspended`), deploy frontend, đo bản kê production (200, chữ ký
> Ed25519 kiểm được bằng JWKS, kid `tsu-versions-2026`). **INT1-b**: cổng `X-Tsu-App` ở `/ent/*` + `/oidc/me`
> (400/426, kênh khác cho qua, BFF không qua cổng), bảng `SecurityAuditLog` (IP /24-/48, `jkt` băm, dọn > 12 tháng).
> Migration `20261126150000_nhat_ky_an_ninh_app` đã áp Neon (dump `~/tsudev-backups/truoc-int1b-20261126-0949.dump`).

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-INT1a, 26/11/2026)** - làm theo thứ tự:
>
> 0. **Gộp PR #409** (INT1-a + `suspended`; Neon ĐÃ migrate 26/11, dump `~/tsudev-backups/truoc-int1a-20261126-0759.dump`)
>    khi 👤 đã: (a) đặt `VERSIONS_SIGNING_KEY`, `VERSIONS_SIGNING_KEY_ID`, `VERSIONS_RAISE_TOKEN` trên Render (tệp
>    `~/.config/tsudev/keys/tsu-versions-2026.env`); (b) đánh dấu false positive 2 cảnh báo CodeQL #136, #137
>    (`js/missing-rate-limiting` - route có `versionsLimit`; agent bị chặn làm việc này). Sau gộp: deploy frontend
>    (`next.config.js` + `/api/versions`), đo `curl -s https://tsudev.com/.well-known/tsudev/versions.json` (200 JSON,
>    `products: {}`) + `.sig` + `versions-jwks.json` (kid `tsu-versions-2026`, KHÔNG phải `dev-insecure-versions`).
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **INT1-b** (phiếu [`20261125-INT1`](handover/20261125-INT1_toan-ven-ung-dung-bat-buoc-cap-nhat.md) mục 6): cổng
>    `X-Tsu-App` (400/426) cho `/api/me/entitlements`, `/api/rp/*`, `userinfo` đọc `AppVersionChannel`; bảng
>    `SecurityAuditLog` + dọn > 12 tháng. ⛔ 👤 migrate Neon trước khi gộp. Prompt chuẩn ở cuối khối này.
> 3. LG3 còn lại: gắn `<tsu-signin-reminder>` khi có trang cần.
> 4. PRO3 còn: (e) logo BCT chờ DK2; khung ảnh Pro trên Avatar. 👤 xem lại `/pro`, `/terms`, `/privacy`,
>    `/chinh-sach-thanh-toan` trước khi nộp BCT.
>
> Đã xong 26/11 (tsudev-INT1a): **INT1-a** - bản kê `/.well-known/tsudev/versions.json` + `.sig` (Ed25519 detached,
> kid `tsu-versions-2026`) + JWKS, `POST /api/versions/raise/<sp>/<kênh>` (token riêng `VERSIONS_RAISE_TOKEN`, chốt
> chặn đo URL); **`suspended` của LG3** - cột `User.suspendedAt`/`suspendedReason`, OWNER đặt/gỡ ở `/admin/accounts`,
> 403 `account_suspended` ở cổng chung `@tsudev/auth`. Migration `20261126120000_ban_ke_phien_ban_tam_khoa` (thuần
> thêm). Khoá + token ở `~/.config/tsudev/keys/tsu-versions-2026.env` (600) - 👤 đặt 3 biến lên Render.

**Prompt chuẩn cho phiên kế tiếp** (từ 28/11 thêm câu đầu "Làm phiếu 20261128-NH1 trước."):

```text
Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới
(không đọc các khối 🔔 cũ hơn). Chạy akb start + akb search trước khi làm.

Trước tiên: nếu PR #409 chưa gộp và tôi đã báo đặt xong biến Render + xử lý
CodeQL thì gộp nó, deploy frontend, đo bản kê production theo khối 🔔 mục 0.

Làm phase INT1-b (phiếu logs/handover/20261125-INT1 mục 6): cổng header
X-Tsu-App: <sp>/<phiên bản>/<kênh> cho API mà app gọi (/api/me/entitlements,
/api/rp/*, /ent/*, OIDC userinfo): thiếu/sai ⇒ 400; phiên bản < latest của kênh
trong AppVersionChannel ⇒ 426 {"error":"update_required","latest","url"}; kênh
khác/sản phẩm chưa có dòng ⇒ cho qua; BFF trình duyệt không bị cổng chặn. Bảng
SecurityAuditLog (loại, client_id, jkt băm, IP rút gọn /24 hoặc /48) + dọn > 12
tháng (PRODUCT_POLICY 7.7). Test 400/426/kênh khác; quét nguồn: mọi route app
nằm sau cổng. Đổi schema.prisma ⇒ npm run db:generate.

Quyền: tự chọn phương án kỹ thuật, tự commit/push/mở PR/gộp khi CI xanh,
tự deploy frontend và đo production. Migration: URL Neon ở
~/.config/tsudev/neon.env (không in nội dung) - pg_dump 18 sao lưu vào
~/tsudev-backups, kiểm tệp dump tồn tại, migrate lên Neon TRƯỚC rồi mới gộp,
xác nhận bằng prisma migrate status. Chỉ dừng hỏi khi gặp việc 👤 hoặc cổng
Bảo vệ bản quyền.

Tiết kiệm: định vị bằng grep rồi đọc đúng đoạn; chạy test theo workspace bị
ảnh hưởng; gộp cổng (lint/typecheck/format) một lần cuối cụm; dồn sửa
tài liệu/STATE/CHANGELOG vào cùng PR với code; chờ CI bằng tác vụ nền.

Cuối phiên: cập nhật phiếu INT1 (mục kết quả), khối 🔔 mới ở đầu STATE,
CHANGELOG nếu có deploy, akb close + akb sync, báo điều phối qua SendMessage.
Trả lời tôi bằng tiếng Việt, ngắn gọn.
```

Chủ dự án muốn tự migrate ⇒ thay câu "Migration: ..." bằng: "Migration: KHÔNG tự chạy - khi PR sẵn sàng thì DỪNG, đưa
tôi tên nhánh để tôi tự sao lưu + migrate theo docs/deployment.md, chờ tôi báo "đã migrate" rồi mới gộp."

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-LG3a, 26/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **INT1-a + `suspended` của LG3 trong CÙNG PR** (phiếu
>    [`20261125-INT1`](handover/20261125-INT1_toan-ven-ung-dung-bat-buoc-cap-nhat.md) mục 6 + phiếu
>    [`20261126-LG3`](handover/20261126-LG3_nhac-dang-nhap-khi-co-internet.md) mục 4) - để chủ dự án chỉ migrate Neon
>    MỘT lần. ⛔ 👤 migrate Neon trước khi gộp + đặt `VERSIONS_SIGNING_KEY` trên Render. Prompt chuẩn ở cuối khối này.
> 3. LG3 còn lại: gắn `<tsu-signin-reminder>` khi có trang cần.
> 4. PRO3 còn: (e) logo BCT chờ DK2; khung ảnh Pro trên Avatar. 👤 xem lại `/pro`, `/terms`, `/privacy`,
>    `/chinh-sach-thanh-toan` trước khi nộp BCT.
>
> Đã xong 26/11 (tsudev-LG3a): **LG3-a** - `.standards` v7.1.0; `<tsu-signin-reminder>` + chính sách nhịp trong
> `@tsudev/ui`; IdP trả `status` + `status_reason` ở userinfo và JWS quyền lợi (`src/accountStatus.ts`, không
> migration). Không deploy frontend (không trang nào đổi); backend lên theo Render khi gộp. Không khoá, không tác vụ nền.

**Prompt chuẩn cho phiên kế tiếp** (chủ dự án chốt 26/11/2026; từ 28/11 thêm câu đầu "Làm phiếu 20261128-NH1 trước."):

```text
Đọc AGENTS.md, rồi CHỈ khối 🔔 đầu tiên của logs/STATE.md và các phiếu nó trỏ tới
(không đọc các khối 🔔 cũ hơn). Chạy akb start + akb search trước khi làm.

Làm phase INT1-a (phiếu logs/handover/20261125-INT1 mục 6): bản kê versions.json
có chữ ký. GỘP vào CÙNG PR phần `suspended` của LG3 (phiếu
logs/handover/20261126-LG3 mục 4), để chủ dự án chỉ migrate Neon MỘT lần:
- Migration thêm cột vào User: mốc tạm khoá + lý do (theo AUTH_AND_ACCOUNT 9.2).
  Gộp chung một thư mục migration với INT1-a, hoặc hai migration liền nhau.
- services/auth-service/src/accountStatus.ts suy ra `suspended` +
  `account_suspended` từ cột mới; cập nhật test accountStatus + entitlements.
- OWNER đặt/gỡ tạm khoá ở trang quản lý tài khoản (/api/identity/useradmin/*),
  sửa khớp ĐỦ BỐN chỗ trong một commit theo CLAUDE.md (route + test useradmin +
  proxy ALLOWED + pages/admin/accounts.tsx). Ghi nhật ký kiểm toán vào
  TrustAuditLog (ai, từ gì sang gì, lý do, thời điểm, IP).
- Tài khoản bị tạm khoá: các đường ghi đã xác thực trả 403 `account_suspended`
  (mục 10); xem nội dung công khai và Xuất dữ liệu vẫn chạy.
Đổi schema.prisma ⇒ chạy npm run db:generate.

Quyền: tự chọn phương án kỹ thuật, tự commit/push/mở PR/gộp khi CI xanh,
tự deploy frontend và đo production. Migration: URL Neon ở
~/.config/tsudev/neon.env (không in nội dung) - pg_dump 18 sao lưu vào
~/tsudev-backups, kiểm tệp dump tồn tại, migrate lên Neon TRƯỚC rồi mới gộp,
xác nhận bằng prisma migrate status. VERSIONS_SIGNING_KEY: tự sinh khoá, ghi
vào tệp quyền 600 trong ~/.config/tsudev/, KHÔNG in ra log, rồi DỪNG báo tôi
đặt lên Render trước khi gộp. Chỉ dừng hỏi khi gặp việc 👤 hoặc cổng
Bảo vệ bản quyền.

Tiết kiệm: định vị bằng grep rồi đọc đúng đoạn; chạy test theo workspace bị
ảnh hưởng; gộp cổng (lint/typecheck/format) một lần cuối cụm; dồn sửa
tài liệu/STATE/CHANGELOG vào cùng PR với code; chờ CI bằng tác vụ nền.

Cuối phiên: cập nhật phiếu INT1 và LG3 (mục kết quả), khối 🔔 mới ở đầu STATE,
CHANGELOG nếu có deploy, akb close + akb sync, báo điều phối qua SendMessage.
Trả lời tôi bằng tiếng Việt, ngắn gọn.
```

Chủ dự án muốn tự migrate (như phiếu DP2) ⇒ thay câu "Migration: ..." bằng: "Migration: KHÔNG tự chạy - khi PR sẵn
sàng thì DỪNG, đưa tôi tên nhánh để tôi tự sao lưu + migrate theo docs/deployment.md, chờ tôi báo "đã migrate" rồi mới
gộp." Nếu `~/.config/tsudev/neon.env` đã bị xoá thì bắt buộc dùng câu thay này.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-ECO2/SYN1, 26/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **LG3-a** (phiếu [`20261126-LG3`](handover/20261126-LG3_nhac-dang-nhap-khi-co-internet.md) mục 4): `.standards`
>    v7.1.0 + `<tsu-signin-reminder>` + IdP trả `status`. Không vướng 👤.
> 3. **INT1-a** (phiếu [`20261125-INT1`](handover/20261125-INT1_toan-ven-ung-dung-bat-buoc-cap-nhat.md) mục 6 - kế hoạch
>    phase a-f): bản kê `versions.json` có chữ ký. ⛔ 👤 migrate Neon trước khi gộp + đặt `VERSIONS_SIGNING_KEY` trên Render.
> 4. PRO3 còn: (e) logo BCT chờ DK2; khung ảnh Pro trên Avatar. 👤 xem lại `/pro`, `/terms`, `/privacy`,
>    `/chinh-sach-thanh-toan` trước khi nộp BCT (điều phối in lại PDF).
>
> Đã xong 26/11 (tsudev-ECO2/SYN1): **ECO2 ĐÓNG** (#402) + **SYN1 phần tsudev.com** (#403) cùng
> **`deploy-2026.11.26.1`** Worker `8cd67527`; `.standards` v7.0.0; **INT1-e** modal khoá/không chính thức trong
> `@tsudev/ui` (PR kèm STATE này). Ghi chú: 3 test `rateLimitStore` của auth-service đỏ ở máy cả trên `main` (CI xanh) -
> không phải do thay đổi. Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-PRO3c, 25/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **ECO2** (phiếu MỚI [`20261125-ECO2`](handover/20261125-ECO2_nhan-open-private-theo-github.md)): nhãn OPEN/PRIVATE
>    theo `visibility` GitHub (La bàn là repo PUBLIC ⇒ OPEN), chữ OPEN trắng trên xanh đậm, chuyển sắc + kính bóng;
>    chuẩn tsudev-standards v6.5.0 PRODUCT_POLICY 3.7.7 (đã Release). PR riêng.
> 3. PRO3 còn: (e) logo BCT chờ DK2; khung ảnh Pro (`--pro-ring-*`) trên Avatar.
>
> Đã xong 25/11 (tsudev-PRO3c): **PRO3 (c)** chủ đề Pro Q2 (#400, `deploy-2026.11.25.10` Worker `3bff95e6`) +
> câu định vị mới v6.6.0 (PR kế tiếp). Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-PRO3, 25/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **PRO3 còn mở** (phiếu [`20261125-PRO3`](handover/20261125-PRO3_pro-goi-tu-nguyen-ung-ho-tac-gia.md)): (c) Q2 chủ đề
>    Pro trong `@tsudev/ui` + Cài đặt → Giao diện (xong thì thêm Q2 vào `FEATURES` của `/pro`); (e) logo BCT ở
>    `SiteFooter.tsx` CHỈ sau khi DK2 được duyệt (cổng Bảo vệ bản quyền ⇒ 👤 duyệt).
> 3. **ECO1-b** như dưới. ⛔ **ECO1-e ĐÃ HUỶ** (👤 25/11: giữ Pro tự nguyện) - đừng gỡ `/pro`.
> 4. AP3 (iPhone/iPad PWA): thêm nút "iPhone / iPad (web)" ở `/apps` CHỈ sau khi các repo app xong.
>
> Đã xong 25/11 (tsudev-PRO3): **PRO3 (a)(b)(d)(f)** + nhãn Open xanh lá phủ góc (#398, `deploy-2026.11.25.9` Worker
> `da201bae`). `PAYMENT_DOC_DATES` hiệu lực 24/11, cập nhật 25/11/2026; `TERMS_DOC_DATES` tách riêng. Sửa E2E Studio
> chập chờn (đặt con trỏ qua API TipTap). Ghi chú: chạy E2E ở máy với `DEV_PROXY_PORT` khác ⇒ `.env` lệch, pre-push
> chặn - `npm run topology:gen` trước khi push. Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-26, 25/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **ECO1-b** (phiếu [`20261125-ECO1`](handover/20261125-ECO1_nhan-open-private-ho-so-ung-ho-go-pro.md) mục 3) -
>    logo app làm hình chìm trên thẻ, thẻ nhóm bỏ icon đầu, hiệu ứng xuất hiện khi cuộn, nền hoạ tiết (CLS = 0).
> 3. 👤 duyệt PR **#396** (workflow contributors hằng tuần - cổng Bảo vệ bản quyền); sau gộp có thể chạy tay
>    `gh workflow run eco-contributors.yml` để thử.
> 4. UX1-c chỉ khi 👤 đã tạo bucket R2 `tsudev-media`; 👤 còn mở: `docs/ho-so-tac-gia.md` (ECO1-c), tài khoản
>    Sponsors/Ko-fi/PayPal.me (ECO1-d), thay khoá VirusTotal, theo dõi HSTS preload.
>
> Đã xong 25/11 (tsudev-26): **ECO1-a** - dải Open/Private + "Author: TsuDEV + N Contributors" (#395,
> `deploy-2026.11.25.8` Worker `62f266cb`). Ghi chú: `next build`/deploy làm bẩn `apps/frontend-main/next-env.d.ts` ⇒
> thẻ deploy không tự gắn; `git checkout` tệp đó rồi `npm run release:tag`. Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-7d, 25/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **ECO1-a** (phiếu MỚI [`20261125-ECO1`](handover/20261125-ECO1_nhan-open-private-ho-so-ung-ho-go-pro.md) mục 3) -
>    nhãn chéo góc Open/Private + "Author: TsuDEV + N Contributors" (script GitHub API + Action hằng tuần). ECO1 gom
>    yêu cầu 25/11 của chủ dự án: nền thẻ, hồ sơ tác giả, "Ủng hộ tính năng mới", gỡ Pro, nhãn + thống kê người ủng
>    hộ, modal trước khi app mở trình duyệt - 8 phase, MỖI PHIÊN MỘT PHASE.
> 3. UX1-c chỉ khi 👤 đã tạo bucket R2 `tsudev-media` + `media.tsudev.com` (đo 25/11: CHƯA có).
> 4. 👤 còn mở: điền `docs/ho-so-tac-gia.md` (cho ECO1-c); đăng ký GitHub Sponsors / Ko-fi / PayPal.me (ECO1-d); thay
>    khoá VirusTotal; theo dõi HSTS preload.
>
> Đã xong 25/11 (tsudev-7d): **UX1-d** - E2E Studio + axe 2 chế độ (#393, `deploy-2026.11.25.7` Worker `f61d0e13`).
> Phiếu BQ1 (trang Bản quyền: tác giả/contributors/phiên bản) đặt vào `logs/handover/` của tsudev-trafficmonitor
> (đã nhắn phiên -62), tsufiles, lotus-share (không có phiên chạy). Cổng 8080 bị ubnd chiếm ⇒ `DEV_PROXY_PORT=8081`.
> Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-d9, 25/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **UX1-c** (phiếu [`20261124-UX1`](handover/20261124-UX1_giao-dien-chuyen-nghiep-studio.md) mục 2) - tải ảnh WebP.
>    ⛔ 👤 chủ dự án tạo bucket R2 `tsudev-media` + miền `media.tsudev.com` TRƯỚC khi merge; chưa có ⇒ làm UX1-d (E2E
>    Studio) trước.
> 3. Theo dõi HSTS preload `tsudev.com`. 4. 👤 thay khoá VirusTotal.
>
> Đã xong 25/11 (tsudev-d9): **UX1-b** - trình soạn đầy đủ (#390, `deploy-2026.11.25.6` Worker `0ae74ecd`). Ghi chú:
> máy KHÔNG có `jq` (dùng `gh --jq`/python); cổng 8080 có lúc bị backend `ubnd` chiếm ⇒ `DEV_PROXY=0` và mở
> `tsudev.localhost:3000`. Dependabot còn mở như phiếu trước (#369 #373 #370 #378). Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (sau tsudev-c4, 25/11/2026)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **UX1-b** (phiếu [`20261124-UX1`](handover/20261124-UX1_giao-dien-chuyen-nghiep-studio.md) mục 2 + việc còn ghi ở
>    dòng UX1-a mục 4) - trình soạn: menu `/`, menu nổi, bảng, callout, phím tắt, Kiểm tra, chỉ báo tự lưu.
> 3. Theo dõi HSTS preload `tsudev.com` (đo 25/11: `pending`).
> 4. 👤 còn mở: thay khoá VirusTotal.
>
> Đã xong 25/11 (tsudev-c4): **UX1-a** - Studio `/studio*` + WorkspaceLayout, `/author*` → 308 (#387,
> `deploy-2026.11.25.5` Worker `9f338206`). #388 cô lập bản dựng production khỏi dev stack; #372 svgo (Dependabot High).
> DK3 ĐÓNG (303). Dependabot còn mở: #369 #373 (chưa xét), #370 `marked` 18 đỏ test services, #378 actions ⛔ cổng bản
> quyền (👤 `nguyentrangtinhsu`). Không khoá, không tác vụ nền.

> 🔔 **PHIÊN KẾ TIẾP BẮT ĐẦU Ở ĐÂY (25/11/2026, sau tsudev-3e)** - làm theo thứ tự:
>
> 1. **Từ 28/11**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) (đầu phiên).
> 2. **UX1-a** (phiếu [`20261124-UX1`](handover/20261124-UX1_giao-dien-chuyen-nghiep-studio.md)) - WorkspaceLayout + `/studio`.
> 3. DK3: nếu `curl` `/oidc/auth?client_id=tsutramon` đã 303 ⇒ ghi Kết quả phiếu
>    [`20261125-DK3`](handover/20261125-DK3_client-oidc-tsutramon.md) + nhắn phiên tsudev-trafficmonitor; chưa ⇒ 👤 chạy
>    `bash ~/dk3-tsutramon.sh` trong terminal WSL riêng (tệp ngoài repo, nhập URL Neon ẩn).
> 4. Theo dõi HSTS preload `tsudev.com` (`hstspreload.org/api/v2/status?domain=tsudev.com`: pending ⇒ preloaded).
> 5. 👤 còn mở: thay khoá VirusTotal.
>
> Đã xong 25/11 (tsudev-3e): #381 `.1`, #382+#383 `.2` (hết nháy Ctrl+F5), tsudev-standards **v6.0.0** + #384 `.3` (nền
> Sáng giấy), #385 `.4` (`/security`, HSTS preload đã nộp). EM2: chủ dự án thử "Quên mật khẩu" đạt. Phiếu UI2 toàn hệ đã
> phát + các phiên tsutramon/sound-db/qulythuchi đã nhận. Không khoá, không tác vụ nền.

> ⏰ **TỪ 28/11/2026 - LÀM ĐẦU PHIÊN**: phiếu [`20261128-NH1`](handover/20261128-NH1_nhac-email-bct-ncsc-danh-gia-nhan.md) -
> nhắc chủ dự án kiểm email duyệt tài khoản BCT + thư NCA ở `contact@tsudev.com`, rồi đánh giá nhãn (DMCA, Chống Lừa Đảo,
> Project Galileo, nhãn khác). Mở trước 28/11 thì bỏ qua, làm UX1-a.

> 🔔 **tsudev-b5dd kết (24/11/2026)**: #377 gộp, **`deploy-2026.11.24.1`** Worker `516aaf52` (chính sách thanh toán, chủ sở
> hữu ở chân trang, security.txt, knip + budget:js). DK2: Tín nhiệm mạng tsudev.com ĐÃ GỬI (chờ NCA); BCT tài khoản Cá nhân
> CHỜ DUYỆT ⇒ sau duyệt mới nộp thông báo website (phiếu gốc DK2 mục 4). TM1 mục 2 (danh bạ Tsu Tramon) + phiếu UX1 phase
> **UX1-a** là việc kế tiếp. 👤 thay khoá VirusTotal. Không khoá, không tác vụ nền.

> 🔔 **Giao diện (24/11/2026)**: phiếu [`20261124-UX1`](handover/20261124-UX1_giao-dien-chuyen-nghiep-studio.md) - chuẩn hoá
> giao diện tsudev.com, ưu tiên Studio "Viết bài"; MỖI PHIÊN MỘT PHASE, bắt đầu **UX1-a** (PR 4.5 WorkspaceLayout + /studio).

> 🔔 **tsudev-b5dd (24/11/2026)**: tiếp tsudev-c9d4 bị cắt. Nhánh `chore/std-sync-v5-3-0`, PR #377 (chủ dự án duyệt hoàn tiền + cho push/deploy): `.standards` v5.3.0 + cổng `knip` + cổng `budget:js` (`730389b`); DK2 trang
> `/chinh-sach-thanh-toan` + chủ sở hữu ở chân trang (`709071b`, 👤 duyệt điều kiện hoàn tiền); UI1 test (`75651a4`).
> SEC1, AV1 ĐÓNG; EM1 mục 1, 3-6 chờ token Email Routing (👤). ⚠️ khoá VirusTotal lộ vào nhật ký phiên ⇒ 👤 thay.
> Kế tiếp: PR + deploy, rồi cổng LCP/CLS (Lighthouse CI), nộp hồ sơ BCT/NCSC (phiếu gốc DK2). Không khoá, không tác vụ nền.

> 🔔 **Điều phối tsudev-e3 (21/11/2026)**: K2 đợt 5 xong (DEC game-kit 1; 02/03 con trỏ cho 5 game tsugamelabs/, game-kit,
> quansu-xanuicam, b4djl1h-cmdb, tsudev-org-dotgithub - game + quansu viết tay). tsuscan chưa có Release. Thư nhắc Pro:
> lượt 01:23 UTC 22/11 chưa chạy lúc phiên mở - phiên sau mở SAU 01:45 UTC 22/11 rồi đọc log Render (ISS-20261121-2215-5fa5).
> Phiếu [`20261121-15`](handover/20261121-15_dieu-phoi-k2-dot-5.md). Không khoá, không tác vụ nền.

> 🔔 **Điều phối tsudev-f7 (21/11/2026)**: #360 gộp; #362 vá 2 cổng CI chập chờn (fonts:check, test oauth_linked). K2 đợt 4 xong (DEC sound-db 5, tsudev 4; 02/03 cho sound-db,
> tsudev, tsudev-standards, mieubathuong, tsudev-nuicam3d); công cụ backfill chống DEC trùng. tsuscan chưa có Release.
> Thư nhắc Pro: log Render (API) cho thấy lượt 01:23 UTC 21/11 KHÔNG chạy tới backend (401/503 im lặng hoặc không tới);
> #364 thêm log từ chối, deploy `dcf709f` - đọc lượt 01:23 UTC 22/11 (phiếu mục 5 bước 0; ISS-20261121-2215-5fa5). Phiếu [`20261121-14`](handover/20261121-14_dieu-phoi-k2-dot-4.md). Không khoá,
> không tác vụ nền.

> 🔔 **Điều phối tsudev-ad (21/11/2026)**: K2 đợt 3 xong (DEC qulythuchi 19, tsusync 3, app-la-ban 2; 02/03 con trỏ cho
> qulythuchi, tsusync, app-la-ban, scoop-bucket, homebrew-tap). lotus-share SignPath đo lại 0/6 (1194 lượt tải, Scorecard
> 6.9) - đã gửi phiên lotus-share-0c. tsuscan chưa có Release. Thư nhắc Pro VẪN chờ log Render (👤). Phiếu
> [`20261121-13`](handover/20261121-13_dieu-phoi-k2-dot-3-lotus-share-signpath.md). Không khoá, không tác vụ nền.

> 🔔 **STD50 ĐÓNG (21/11/2026, tsudev-ae)**: PR 2 bố cục `cong` + hoạ tiết `quang-sang` + thẻ /apps màu sản phẩm -
> #358, `deploy-2026.11.21.5` Worker `8616d7ed`, nghiệm thu production. K2 đợt 2 xong (5 repo). Phiếu
> [`20261121-12`](handover/20261121-12_std50-pr2-bo-cuc-cong-k2-dot-2.md). Không khoá, không tác vụ nền.

> 🔔 **STD50 (21/11/2026, tsudev-40)**: bản sắc v5.0.0 PR 1 xong + deploy `deploy-2026.11.21.4` (#356). Phiên kế tiếp:
> PR 2 bố cục `cong` + hoạ tiết `quang-sang` - phiếu [`20261121-STD50`](handover/20261121-STD50_ban-sac-san-pham-v5.0.0.md).

> 🔔 **Điều phối tsudev-40 (21/11/2026)**: BP **sound-db 16974** passing 100% (sound-db#32); app-la-ban KHÔNG làm được
> (giấy phép độc quyền); K2 backfill AKB 5 repo (tsufiles, tsucontact, tsuswico, tsucwico, tsudisk); `.standards` v4.4.0.
> Thư nhắc Pro 01:23 UTC 21/11: cron ĐÃ chạy và gọi backend, kết quả gửi/hỏng cần log Render (👤). Phiếu
> [`20261121-11`](handover/20261121-11_bp-sound-db-k2-akb-standards-v4-4-0.md). Không khoá, không tác vụ nền.

> 🔔 **Điều phối tsudev-10 (21/11/2026)**: STD43 mục 1, 2, 4 xong - `.standards` v4.3.0, `GET /api/v1/auth/providers`,
> liên kết Google/GitHub ở /settings/security (#351, `deploy-2026.11.21.2`). Phiếu
> [`20261121-10`](handover/20261121-10_std43-providers-lien-ket-tai-khoan.md). Thư nhắc Pro 01:23 UTC 21/11 VẪN chưa
> kiểm. BP tsuscan hoãn tới bản phát hành đầu. Không khoá, không tác vụ nền.

> 🔔 **Điều phối tsudev-09 (21/11/2026)**: `.standards` v4.2.0 toàn hệ (11 repo gộp, tsufiles#123 chờ CI), BP tsusync 16955. Phiếu [`20261121-09`](handover/20261121-09_dieu-phoi-standards-v4-2-0-bp-tsusync.md) mục 3-4. Thư nhắc Pro
> 01:23 UTC 21/11 chưa kiểm. Không khoá, không tác vụ nền.

> 🔔 **PRO1 - PRO-B bước B1 (20/11/2026, phiên điều phối projects-33)**: tsudev-standards **v3.9.0** đã phát hành
> (PRO-A). Nhánh `feat/pro-b-may-chu-quyen-loi`: ADR-0002 ĐÃ CHẤP NHẬN + mục "Bổ sung PRO1"; migration
> `20261120090000_quyen_loi_pro_ung_ho` (Entitlement, EntitlementEvent, PaymentIntent, AppInstallation,
> `OAuthClient.rpPublicJwk`); `/ent/me` + `/ent/rp/{sub}` (proxy `/api/me/entitlements`, `/api/rp/entitlements/{sub}`).
> ⚠️ Chạy migration trên Neon TRƯỚC khi gộp (migrationGate). Còn B2 (Play - cần 👤 tài khoản dịch vụ) và B3 (`/pro`,
> VietQR, quản trị, Huy hiệu) - ADR-0002 mục "Bổ sung PRO1" khoản 5. Không chen vào phase P4-P9 của phiếu 65.

> **Phiên kế tiếp BẮT ĐẦU Ở ĐÂY** (19/11/2026, sau phiên tsudev-55 - P3 xong): phiếu
> [`20261119-65`](handover/20261119-65_ke-hoach-tai-cau-truc-toan-dien.md) mục 4 - phase kế tiếp **P4** (Studio giai
> đoạn A). Kế hoạch PR 4.1-4.7 ở chương 23 của `docs/thiet-ke/tsu-tdd-v2.md`; đọc 22.1 (đính chính) trước. ⚠️ PR 4.3
> cần chủ dự án tạo bucket R2 `tsudev-media` + miền `media.tsudev.com` (ảnh trong bài, SEC-05) trước khi merge.
> 🔔 Kênh báo động Telegram vẫn chưa cấu hình (OB-01). Không khoá, không tác vụ nền.

> **Phiên kế tiếp BẮT ĐẦU Ở ĐÂY** (19/11/2026, sau phiên tsudev-54 - P2 xong): phiếu
> [`20261119-65`](handover/20261119-65_ke-hoach-tai-cau-truc-toan-dien.md) mục 4 - phase kế tiếp **P3** (TDD v2.0 chương
> 14-23, viết nối vào `docs/thiet-ke/tsu-tdd-v2.md` + bản ngoài repo, giữ hai bản giống nhau). Danh sách việc P2 chuyển
> cho P3 nằm ở cuối chương 13. Không khoá, không tác vụ nền.

> **Phiên kế tiếp BẮT ĐẦU Ở ĐÂY** (19/11/2026, sau phiên tsudev-ab - P1 xong): phiếu
> [`20261119-65`](handover/20261119-65_ke-hoach-tai-cau-truc-toan-dien.md) mục 4 - phase kế tiếp **P2** (TDD v2.0 chương
> 1-13). Đầu vào mới: `docs/thiet-ke/ra-quet-20261119.md` + `docs/adr/0003-dinh-dang-noi-dung.md`. Không khoá, không
> tác vụ nền.

> **Phiên kế tiếp BẮT ĐẦU Ở ĐÂY** (19/11/2026, sau phiên tsudev-64): kế hoạch tái cấu trúc toàn diện chia 9 phase ở
> phiếu [`20261119-65`](handover/20261119-65_ke-hoach-tai-cau-truc-toan-dien.md). Mỗi phiên làm ĐÚNG MỘT phase, bắt đầu
> từ phase ghi ở mục 4 của phiếu (hiện: **P1 - rà quét sâu**). Không khoá, không tác vụ nền.

> **Phiên kế tiếp BẮT ĐẦU Ở ĐÂY** (kết phiên tsudev-64, 19/11/2026). Phiếu
> [`20261119-64`](handover/20261119-64_phien-64-ziczac-qt4-de-xuat-author.md). ✅ #327 khối ziczac trang chủ + #326 QT4
> idp_hint, `deploy-2026.11.19.5` Worker `76760e4c`. 🧭 Chờ chủ dự án chốt `docs/de-xuat-trang-viet-bai.md` (trang
> /author). Hàng đợi cũ bên dưới vẫn mở. Không khoá, không tác vụ nền.

> **Phiên kế tiếp BẮT ĐẦU Ở ĐÂY** (19/11/2026, phiên điều phối projects-19). ✅ #315 deploy `deploy-2026.11.19.1`: TsuDEV,
> Danh sách ứng dụng, icon xanh. Hàng đợi: (1) phiếu [`20261119-TC1`](handover/20261119-TC1_yeu-cau-danh-ba-khong-ten-du-an-goc.md)
> bước 2-5 (bước 1 đã xong trong #315); (2) phiếu toàn hệ `~/projects/logs/handover/20261119-01_ke-hoach-toan-he-v3.8.0.md`
> phase T1 (sync tsudev-standards v3.8.x), T3 (khoá `tsudev-theme` mặc định `system`), T5 (máy chủ quyền lợi Pro/Ủng hộ),
> T6 (component huy hiệu). Không khoá, không tác vụ nền.

> **Phiên kế tiếp (phiếu toàn hệ 20261117-P2):** đọc `~/projects/logs/handover/20261117-P2_ke-hoach-phan-phoi-tin-cay-da-nen-tang.md` hàng 13 (`tsudev`, website) ở mục 3,
> rồi `.standards/docs/DISTRIBUTION_TRUST.md` (chuẩn v3.7.0) và `.standards/docs/VERSIONING.md` mục 2. Thẻ deploy website theo
> `deploy-YYYY.MM.DD.N` (phiếu V1 bước 8).

> **Phiên 60 BẮT ĐẦU Ở ĐÂY** (kết phiên 59, 17/11/2026 tối). Phiếu:
> [`20261117-05`](handover/20261117-05_phien-59-deploy-oidc-interaction.md) (hàng đợi gốc vẫn ở 20261117-02 mục 2).
>
> ✅ #310 (404 `/oidc/interaction/<uid>`) đã deploy: `deploy-2026.11.17.9` Worker `cef19fd9`. Đo: `/oidc/auth?client_id=sounddb`
> ⇒ 303 → interaction ⇒ 307 `/login` (trước 404 text/plain). `/` `/apps` `/blog` `/docs` 200; providers chỉ 4 provider thật.
> ✅ Gói duyệt xong: linux-packages #29 #27, scoop #12, brew #6, trafficmonitor #69 merge; APT/RPM Sound Db 1705, 0 lệch.
> 🔐 Vẫn mở: ĐỔI mật khẩu Neon → Render `DATABASE_URL` → xoá `neon.env`. 🧭 V1 chờ tsudev-standards v3.7.0 (đang v3.6.0).
> 🧭 tsudev-standards **v3.7.0** đã phát hành (VERSIONING v3 + DISTRIBUTION_TRUST). Phiên kế tiếp (quy mô `~/projects`):
> phiếu `~/projects/logs/handover/20261117-P2_ke-hoach-phan-phoi-tin-cay-da-nen-tang.md` - P0 sync v3.7.0 cho mọi repo;
> việc của repo này ở mục 3 hàng 13 (trang `code-signing`, chính sách quyền riêng tư từng app, nút Store/Play trên /apps).
> Không khoá, không tác vụ nền.

> **Phiên 59 BẮT ĐẦU Ở ĐÂY** (kết phiên 58, 17/11/2026). Phiếu:
> [`20261117-04`](handover/20261117-04_phien-58-luot-xem-the-deploy.md) mục 2 (hàng đợi gốc vẫn ở 20261117-02 mục 2).
>
> ✅ Lượt xem trên /author + thẻ deploy `deploy-YYYY.MM.DD.N` (#306, `deploy-2026.11.17.7` Worker `ea6ceb72`).
> ✅ C6 xong (TsuFiles 2.4.1-vn.1 trong catalog); Sound Db có kênh cài, ngoại lệ C4 `sounddb` gỡ.
> ✅ (cùng phiên) Neon: OAuthClient `sounddb` chèn (SD1 ĐÓNG) + nội dung giới thiệu áp lại; #290 merge.
> 🔐 ĐỔI mật khẩu Neon (đã lộ vào nhật ký phiên 58) → sửa Render `DATABASE_URL` → xoá `~/.config/tsudev/neon.env`.
> Không khoá, không tác vụ nền.

> **Phiên 58 BẮT ĐẦU Ở ĐÂY** (kết phiên 57, 17/11/2026 tối). Đọc theo thứ tự:
>
> 1. [`20261117-02`](handover/20261117-02_phien-57-ban-giao-cuoi.md) mục 2 - việc còn lại của phiên 57.
> 2. [`20261117-03`](handover/20261117-03_an-ninh-github-toan-he.md) - an ninh GitHub: agent nay là Member + Maintain
>    (cả `tsudev-tsudev`); việc quản trị (ruleset, secret, environment, policy org) nhờ chủ dự án bằng `nguyentrangtinhsu`.
> 3. [`20261117-V1`](handover/20261117-V1_quy-uoc-phien-ban-thong-nhat.md) - thống nhất phiên bản toàn hệ; bước 1 là
>    VERSIONING v3 ở tsudev-standards, bước 8 là thẻ deploy `deploy-YYYY.MM.DD.N` của repo này.
>
> Tên tài khoản `tsudev-tsudev` GIỮ NGUYÊN (tên `tsudev` thuộc người khác; đổi tên thả `tsudev-tsudev` cho người lạ
> chiếm ⇒ updater Swico đã cài theo chuyển hướng `tsudev-tsudev/swico` tải bản giả). Không khoá, không tác vụ nền.

> **Phiên 58 BẮT ĐẦU Ở ĐÂY** (kết phiên 57, 17/11/2026). Phiếu:
> [`20261117-02`](handover/20261117-02_phien-57-ban-giao-cuoi.md) mục 2 (đọc kèm 20261117-01).
>
> ✅ Best Practices passing: Tsu Contact 16836, Tsu Swico 16837, Tsu Cwico 16838 (+ tsudev 16731, tsufiles 16719).
> Policy 15243 cho `pull_request_target`. tsudev.com `v2026.11.17.6`. Không giữ khoá, không tác vụ nền.
> 👤 xuat-ban linux-packages · Neon (sounddb + nội dung) · duyệt PR bằng `nguyentrangtinhsu` · thu `admin:org`.
> 🔐 An ninh GitHub toàn hệ: phiếu [`20261117-03`](handover/20261117-03_an-ninh-github-toan-he.md) mục 3 (người duyệt DUY NHẤT
> `nguyentrangtinhsu`; `tsudev-tsudev` + `b4djl1h` là tài khoản agent).

> **Phiên 58 BẮT ĐẦU Ở ĐÂY** (kết phiên 57, 17/11/2026). Phiếu:
> [`20261117-01`](handover/20261117-01_phien-57-ket-kiem-thu-he-sinh-thai.md) mục 2. ✅ Hạn 02/12 cho
> `pull_request_target` đã xử lý: Actions event policy id 15243 (17/11). Sau đó: v2026.11.17.3 (OIDC endpoint ở
> tsudev.com, #297), v2026.11.17.4 (Sound Db trên /apps, #298); 👤 OWNER chèn OAuthClient `sounddb` (phiếu SD1).
>
> ✅ `v2026.11.17.1` Worker `db19215f` (#293): Bảo mật/Quản lý tài khoản hết lỗi hiển thị, tiêu đề, C6. #294 (logo
> TsuDisk ⛔), #295 (Scoop TsuDisk) mở.

> **Phiên 58 BẮT ĐẦU Ở ĐÂY** (cuối phiên 57, 16/11/2026). Phiếu:
> [`20261116-03`](handover/20261116-03_phien-57-dependabot-deploy-de-xuat-mau-xanh.md) mục 2.
>
> ✅ Merge Dependabot #281 #283 #282 + deploy `v2026.11.16.6` Worker `9f683a4f` (có #288 logo 5 trò chơi); Render
> `e5a3831` success, OIDC discovery 200. Ba phiếu đổi tên (90, C1, S1) ĐÓNG. Đề xuất bảng màu xanh logo lên bộ quy
> ước: tsudev-standards#55.
> ✅ (sau) TsuDisk vào danh bạ (#291, `v2026.11.16.7` Worker `be10a2d2`), phiếu D1 ĐÓNG; ngoại lệ C4 tạm cho `disk`.
> ⛔ #290 xoá 5 logo gốc trò chơi - chờ `nguyentrangtinhsu` duyệt. Chủ dự án UỶ QUYỀN tự merge/deploy (16/11).
> 🧭 Việc 1 (đo lượt gộp sau 01:23 UTC 17/11 → /author) và Việc 2 (C6) vẫn mở.

> **Phiên 57 BẮT ĐẦU Ở ĐÂY** (cuối phiên 56, 16/11/2026). Việc mở như phiên 56 bên dưới (phiếu 20261116-02 mục 2).
>
> ✅ Tiêu đề trang chủ đổi thành "Phần mềm nhỏ / để dùng hàng ngày" (#286), `v2026.11.16.5` Worker `3f0c6733`; production
> `/` có câu mới, câu cũ 0 lần; `/` `/apps` `/blog` `/docs` `/ung-ho` 200. C6: catalog vẫn 2.4.0-vn.1 (đo 05:34 UTC 16/11).
> 🧭 Việc 1 (đo lượt gộp sau 01:23 UTC 17/11 → /author) và Việc 2 (C6) vẫn mở.

> **Phiên 56 BẮT ĐẦU Ở ĐÂY** (cuối phiên 55, 16/11/2026). Phiếu:
> [`20261116-02`](handover/20261116-02_phien-55-den-xanh-logo-so-0-tron.md) mục 2 (+ mục 2 phiếu 20261116-01).
>
> ✅ tsudev.com đổi sang **đen tuyền + xanh logo**, font mono **Chivo Mono** (số 0 trơn) - #284, `v2026.11.16.4`
> Worker `3ba346ef`. Trang Ủng hộ trafficmonitor/lotus cùng khuôn tsudev.com + logo chung tsudev (trafficmonitor#68,
> lotus-share#46, đã deploy). tsufiles: phiếu 20261116-55 ở repo đó.
> 🧭 Việc 1: đo lượt gộp lượt xem (sau 01:23 UTC 17/11) → /author. 🧭 Việc 2: C6 khi có tsudev-files 2.4.1-vn.1.

> **Phiên 55 BẮT ĐẦU Ở ĐÂY** (cuối phiên 54, 16/11/2026). Phiếu:
> [`20261116-01`](handover/20261116-01_phien-54-best-practices-the-phien-ban.md) mục 1b + 2.
>
> ✅ Best Practices **16731 passing 100%**; thẻ `vYYYY.MM.DD.N` mỗi deploy (mới nhất `v2026.11.16.3`, Worker `7678a4fb`);
> `main` bảo vệ bằng RULESET (không còn kiểu cổ điển); lượt xem bài D1 → cron → `PostViewDaily` (#274); đổi tên Tsu
> Swico/Cwico/Contact (#275); E2E gõ tiếng Việt giả lập (#277).
> 🧭 Việc 1: đo lượt gộp lượt xem đầu tiên (sau 01:23 UTC 17/11), rồi đưa số lên /author.
> 🧭 Việc 2: C6 `pkg:catalog` khi có `tsudev-files` 2.4.1-vn.1.
> ✅ (cập nhật) Nội dung giới thiệu đã áp lên Neon (4 tài liệu + 1 bài, tên mới, tên cũ 0); CLAUDE.md thêm tên cũ
> trong `tsudev-org` ⇒ hai việc 👤 đó ở dòng dưới đã XONG. JS Detections cũng XONG (phiên tsudev-swico-34 tắt
> 16/11, `enable_js=false`; đo: HTML `/` và `/apps` không còn `challenge-platform`). Còn: bộ gõ thật, THU HỒI token
> Render VÀ Cloudflare (`cloudflare.env` cũng đã lộ vào nhật ký phiên tsudev-swico-34).
> ⛔ #276 TRADEMARKS. 👤 áp nội dung giới thiệu lên Neon (lệnh ở phiếu), CLAUDE.md dòng 239, bộ gõ thật, JS Detections,
> THU HỒI token Render (đã lộ vào nhật ký phiên 54).

> **Phiên 54 BẮT ĐẦU Ở ĐÂY** (cuối phiên 53, 15/11/2026 tối). Phiếu:
> [`20261114-02`](handover/20261114-02_phien-53-p0-p1-bao-mat-tai-khoan.md) mục 000 → 00 → 0.
>
> ✅ Production: P1 bảo mật tài khoản, P2 CMS (Tiptap 3), P4 OIDC (BẬT, ES256), Turnstile (BẬT), C2/C4, chân trang
> "Tài khoản". GitHub 0 cảnh báo mở; GitGuardian sạch. G9 G11 G12 ĐÓNG (sao lưu age đã diễn tập). Worker `62452ce0`.
> 🧭 Việc 1: phiếu [`20261115-01`](handover/20261115-01_yeu-cau-ho-so-xac-minh.md) - hồ sơ OpenSSF Best Practices +
> Scorecard (đọc phiếu mẹ `~/projects/logs/handover/20261115-01_*` mục 0 TRƯỚC; chỉ ghi Met khi có bằng chứng; công cụ
> `~/projects/logs/tools/bestpractices/` dùng chung profile Edge - mỗi lúc MỘT phiên). LICENSE cho `tsudev-org/.github`
> chạm vùng giấy phép ⇒ PR + chủ sở hữu duyệt.
> 🧭 Việc 2: C6 - khi `pkg.tsudev.com/catalog.json` có `tsudev-files` 2.4.1-vn.1 (đo 15/11: vẫn 2.4.0) ⇒ `npm run pkg:catalog`.
> 🧭 Việc 3 (nhỏ): lượt xem bài (`PostViewDaily`) theo lô; kiểm gõ tiếng Việt 2 bộ gõ (ADR-0001) cần người thật.
> 👤 Còn: thu hồi token Render/Cloudflare/GitGuardian + xoá tệp `~/.config/tsudev/*.env`; tuỳ chọn tắt JS Detections
> (Cloudflare → Security → Bots - agent bị chặn); thử đăng ký trên trình duyệt thật (Turnstile); in khoá `age` ra giấy.
> 🪤 Bộ phân loại an toàn CHẶN agent: tải/cài binary, tắt tính năng bảo mật, rút token OAuth của wrangler dùng việc khác.

> **Phiên 53 BẮT ĐẦU Ở ĐÂY** (cuối phiên 52, 13/11/2026). Phiếu:
> [`20261113-08`](handover/20261113-08_phien-52-menu-tai-khoan-ra-quet-giao-dien.md).
>
> ✅ #251 (Worker `8a1da656`): avatar + menu "Hồ sơ tài khoản / Đăng xuất" ở header; sửa tiêu đề lặp + h1 thiếu.
> ⏳ #252 cột "Tài khoản" ở chân trang theo phiên ("Bảo mật tài khoản"): CHỜ `nguyentrangtinhsu` duyệt.
> ✅ 14/11: phương án ĐÃ CHỐT (D1-D9) - làm theo `docs/de-xuat-bao-mat-cms-cai-bang-lenh.md`: **P0** (#252, E2E chập
> chờn, đối soát phiếu tồn) → **P1** bảo mật tài khoản → **P2** CMS + Góp ý → **P3** cài bằng lệnh → **P4** OIDC → **P5**.
> KHÔNG hỏi lại chủ dự án các quyết định đã chốt; việc 👤/⛔ thì ghi lại và làm tiếp việc khác.
> 🗺️ Kế hoạch tổng toàn hệ: `~/projects/logs/handover/20261114-01_ke-hoach-tong-he-sinh-thai.md` (bản sao ở 16 repo).
> 📨 Phiếu 20261113-07 (rà quét giao diện) ở 14 repo; công cụ `~/projects/logs/tools/quet-giao-dien.cjs`.

> **Phiên 52 BẮT ĐẦU Ở ĐÂY** (cuối phiên 51, 13/11/2026). Phiếu:
> [`20261113-06`](handover/20261113-06_phien-51-merge-245-tsufiles.md).
>
> ✅ #245 (logo 6 trò chơi + chân trang di động) merge + deploy `d27dba3f`; #248 tên hiển thị TsuFiles, deploy
> `14f17871` - nghiệm thu production. Bot scoop/homebrew qua deploy key: success.
> ✅ #247 `metadata.json` khoá repo `tsufiles` merge; nội dung giới thiệu (TsuFiles) đã áp lên Neon.

> **Phiên 51 BẮT ĐẦU Ở ĐÂY** (cuối phiên 50, 13/11/2026). Phiếu:
> [`20261113-05`](handover/20261113-05_phien-50-apps-lenh-gop-logo-tro-choi.md).
>
> ✅ #244 (Worker `090c840f`): /apps lệnh cài gộp theo hệ điều hành, ô chọn tròn, chọn bằng vùng trống, hàng nền tảng ở
> đáy thẻ, thanh lọc dính sát header - nghiệm thu production.
> ⏳ #245 logo 6 trò chơi + chân trang di động một hàng: CHỜ `nguyentrangtinhsu` duyệt (cổng Bảo vệ bản quyền).
> 📨 Phiếu 20261113-04 (logo riêng) ở 6 repo game + tsudev-game-kit. 🪤 `tsudev-files` → `tsufiles` (13/11).

> **Phiên 50 BẮT ĐẦU Ở ĐÂY** (cuối phiên 49 - cập nhật lần cuối 13/11/2026 chiều). Đọc phiếu
> [`20261113-03`](handover/20261113-03_phien-49-logo-icon-auth-cai-bang-lenh.md) mục 8-9 TRƯỚC.
>
> ⛔ Repo có cổng **`Bảo vệ bản quyền`** (check bắt buộc) + CODEOWNERS → team `chu-so-huu` (`nguyentrangtinhsu`): PR chạm
> giấy phép / NOTICE / logo / chân trang / ủng hộ / script cài / `.github/workflows/`, hoặc XOÁ dòng `Copyright`, cần chủ
> sở hữu duyệt - agent DỪNG và báo, không vượt (`AGENTS.md` B.1b, `docs/ban-quyen.md`).
> 📊 Uy tín hệ sinh thái: `npm run he-sinh-thai:tin-hieu` mỗi tuần; kế hoạch `~/projects/logs/handover/20261113-02_ke-hoach-uy-tin-he-sinh-thai.md`.
>
> (bản trước:) Phiếu:
> [`20261113-03`](handover/20261113-03_phien-49-logo-icon-auth-cai-bang-lenh.md).
>
> ✅ Logo `logo-tsudev.png` (logo/favicon/OG, nguyên vẹn, xoá nền) · hết chớp "Đăng nhập" · `/projects` trống → 307 `/apps`
> · logo riêng 7 app trên `/apps` + mục "Cài bằng lệnh" · tên tsudev-trafficmonitor · phiếu 20261113-01 + 20261112-03 ĐÓNG.
> PR #228 (Worker `3154a393`) + PR logo cwico/SWICO/contact - nghiệm thu production.
>
> 🎯 Chủ dự án: áp `--noi-dung` lên Neon (mục 4.1 phiếu); quyết đề xuất "cài bằng một lệnh" (mục 5 phiếu).
> 📨 Phiếu logo riêng 20261113-01 đã đặt ở tsudev-cwico, tsudev-swico, tsudev-contact.

> **Phiên 49 BẮT ĐẦU Ở ĐÂY** (cuối phiên 48, 12/11/2026). Phiếu đã xử lý trong phiên:
> [`20261112-02`](handover/20261112-02_yeu-cau-danh-muc-tro-choi.md) (mục Trò chơi - ĐÓNG),
> [`20261112-01`](handover/20261112-01_yeu-cau-trang-ung-ho-trung-tam.md) (trang `/ung-ho` - ĐÃ XỬ LÝ),
> [`20261111-01`](handover/20261111-01_yeu-cau-tai-khoan-github-rieng-moi-phien.md) (đã ghi "Đã đọc": KHÔNG `gh auth switch`).
>
> Phiếu bàn giao: [`20261112-04`](handover/20261112-04_phien-48-tro-choi-ung-ho-deploy.md).
>
> ✅ `/apps#tro-choi` (6 game `ECO_GAMES`), `/ung-ho` (VietQR kiểm lúc build + SHA-256 ghim, CODEOWNERS, FUNDING.yml),
> Lotus Share trên `/apps` - production nghiệm thu.
>
> 🪤 Deploy: `XDG_CONFIG_HOME=$HOME/.config/wrangler-tsudev npm --workspace apps/frontend-main run deploy` (ngoài
> sandbox). `~/.config/.wrangler` dùng chung đã bị đăng nhập sang tài khoản khác; triệu chứng là R2 worker timeout vô hạn.
>
> ✅ Sau đó (cùng ngày): Code Owners bật trên branch protection `main` (🪤 PR của agent sửa dữ liệu ủng hộ không tự
> duyệt được - cố ý); nội dung giới thiệu đã áp lên Neon + nghiệm thu; tệp cài game CHỐT phương án A (chờ phiên game
> tạo `TsuGameLabs/tsudev-luyen-go-phim-releases`, rồi `linux-packages`, rồi `ECO_GAMES.pkg`).

> **Phiên 48 BẮT ĐẦU Ở ĐÂY** (cuối phiên 47, 10/11/2026). Phiếu:
> [`20261110-05`](handover/20261110-05_phien-47-giao-dien-den-tim-supabase.md) (đọc kèm 20261110-03).
>
> ✅ Giao diện đen tuyền + tím kiểu Supabase, chỉ Sáng / Tối / Hệ thống: PR #213, deploy `88759036`, nghiệm thu
> production + ảnh chụp 2 chế độ × 2 khổ. tsudev-files cũng ĐÓNG phiếu 20261110-05.
>
> 🧹 Đã dọn production: ẩn 577 bài + 50 tài liệu + 4 dự án do Toà soạn/seed; đăng 4 tài liệu + 1 bài thật
> (`scripts/don-noi-dung-lac-de.js --apply --noi-dung`). Cổng đếm nội dung ĐẠT.
>
> 📨 Phiếu `20261110-05` đã đặt ở 8 repo hệ sinh thái (thay phần nút-ở-header của phiếu 20261110-02/03).

> **Phiên 47 BẮT ĐẦU Ở ĐÂY** (cuối phiên 46, 10/11/2026). Phiếu:
> [`20261110-03`](handover/20261110-03_phien-46-ket-thuc-ban-giao.md) (đọc kèm 20261110-01).
>
> ✅ Không khoá, không tiến trình nền. Nhật ký phiên 46 CHƯA commit - việc 1 của phiên 47 (PR, xin xác nhận push).
>
> 🎯 Phiếu 20261109-06 chờ chủ dự án chốt kiểu URL; cwico chờ deploy; minimatch từ 08:08 11/11.

> **Phiên 46 (10/11/2026)**: giao diện đen + xanh (Tối mặc định) + danh bạ `/apps` kiểu winstall - #211 merge,
> frontend deploy `9e94665b`, nghiệm thu production. Phiếu nút Sáng/Tối gửi 6 repo hệ sinh thái. Phiếu
> [`20261110-01`](handover/20261110-01_phien-46-giao-dien-den-xanh-he-sinh-thai.md).

> **Phiên 46 BẮT ĐẦU Ở ĐÂY** (cuối phiên 45, 09/11/2026). Phiếu:
> [`20261109-05`](handover/20261109-05_phien-45-minimatch-11-vo-glob-10.md) (thay 20261109-04 và §2 phiếu 20261109-02).
>
> 🪤 minimatch 11 phá API: glob 10 (dùng bởi `@node-minify` của OpenNext và `test-exclude` của jest) trả `[]`
> không báo lỗi. Override phải KÈM `"glob@>=10 <13": "13.0.6"`.
>
> 🎯 Từ 08:08 11/11: override minimatch `11.0.2` + glob `13.0.6`, ghim chính xác, so build/coverage trước-sau.

> **Phiên 45 BẮT ĐẦU Ở ĐÂY** (cuối phiên 44, 09/11/2026). Phiếu:
> [`20261109-04`](handover/20261109-04_phien-44-quy-uoc-v3.2.0-va-dong-bo.md) + §2 phiếu 20261109-02 (minimatch).
>
> ✅ Bộ quy ước v3.2.0 (tsudev-org + quy tắc tên repo cũ), đồng bộ xong 4 repo con. trafficmonitor đã vào org.
>
> 🎯 Minimatch: sớm nhất 08:08 11/11, ghim chính xác.

> **Phiên 45 (bản trước)** (09/11/2026). Phiếu:
> [`20261109-03`](handover/20261109-03_phien-44-chuyen-repo-vao-tsudev-org.md) + §2 phiếu 20261109-02 (minimatch).
>
> ✅ 5 repo đã chuyển sang `tsudev-org` (#204). Secret scanning + CodeQL bị tắt khi chuyển - đã bật lại.
>
> ✅ T22 (Render nối `tsudev-org/tsudev`) + T23 (GitGuardian cho org) xong 09/11.
>
> 🎯 Minimatch: sớm nhất 08:08 11/11, ghim chính xác (phiếu 20261109-02 §2).

> **Phiên 44 (đang chạy, 09/11/2026)**: merge #202 (chú thích `eslint.config.mjs` theo ESLint 10).
> Đã đặt lịch CronCreate một lần **08:17 11/11** làm trọn §2 phiếu
> [`20261109-02`](handover/20261109-02_phien-43-xoa-nhanh-va-sua-moc-minimatch.md) (chỉ sống khi phiên 44 còn mở).
> Phiên 44 bị đóng trước giờ đó ⇒ phiên sau làm tay theo đúng §2 phiếu đó.

> **Phiên 44 BẮT ĐẦU Ở ĐÂY** (phiên 43 tiếp, 09/11/2026). Phiếu:
> [`20261109-02`](handover/20261109-02_phien-43-xoa-nhanh-va-sua-moc-minimatch.md).
>
> ✅ 13 nhánh remote cũ đã xoá (đầu nhánh ghim ở `refs/archive/*` local).
>
> 🎯 Minimatch: SỚM NHẤT 08:08 11/11, GHIM CHÍNH XÁC bản đủ 14 ngày - KHÔNG `^11.0.1` (giải ra 11.0.5).

> **Phiên 44 (bản trước) BẮT ĐẦU Ở ĐÂY** (cuối phiên 43, 09/11/2026). Phiếu:
> [`20261109-01`](handover/20261109-01_ket-phien-43-dependabot-197-199.md).
>
> ✅ Dependabot #197-#199 merged, Render `295ddc4` nghiệm thu (`/health`, JWKS 200). `fonts:check` CI có thể
> đỏ chập chờn do Google Fonts - chạy lại job trước.
>
> 🎯 Từ 10/11: override minimatch (phiếu 07-01 §3.1). ESLint 10 plugin, TS 7: vẫn bị peer chặn (đo 09/11).

> **Phiên 43 BẮT ĐẦU Ở ĐÂY** (cuối phiên 42, 07/11/2026). Phiếu:
> [`20261107-01`](handover/20261107-01_ket-phien-42-react-hooks7-eslint10-ts7-tailwind4.md).
>
> ✅ react-hooks 7 (#192, 26 vi phạm sửa thật, `useLoader`), ESLint 10 (#193), tsconfig sẵn sàng
> TS 7 + cổng `typecheck:ts7` (#194), Tailwind 4 (#195, 36 ảnh × 3 chế độ giống v3 từng điểm ảnh).
> Frontend `4656fc12`, backend Render `3d48981` - nghiệm thu production.
>
> ⚠️ TS 7 chưa thay được 5.9 (không có API JS cho Next/ts-jest/typescript-eslint) - chỉ kiểm song song.
>
> 🔴 Chủ dự án: xoá 13 nhánh remote cũ (phiếu 20261107-01 §5, từng bước).
>
> 🎯 Từ 10/11: override minimatch.

> **Phiên 42 BẮT ĐẦU Ở ĐÂY** (cuối phiên 41, 06/11/2026). Phiếu:
> [`20261106-07`](handover/20261106-07_ket-phien-41-dependabot-eslint9-storybook10.md).
>
> ✅ Dependabot #180-#188: merge husky 9, dotenv 18 (+`quiet: true`), globals 17; đóng tailwind 4
> (#181) và `@eslint/js` 10 (#187) + chặn major. `@types/node` ^22 (#185).
>
> ✅ ESLint 8 → 9 flat config (#186), Storybook 10 + vite 8 (#189, đếm 36/36 khung).
> Frontend deploy `283ee102`, backend Render `28e6ea7` - nghiệm thu đủ nội dung.
>
> 🔴 Chủ dự án: xoá 13 nhánh remote cũ (lệnh ở phiếu 07 §2 - agent bị chặn xoá ref).
>
> 🎯 Từ 10/11: override minimatch. Bị chặn bởi peer: ESLint 10, TypeScript 7.

> **Phiên 41 BẮT ĐẦU Ở ĐÂY** (cuối phiên 40, 06/11/2026). Phiếu:
> [`20261106-06`](handover/20261106-06_ket-phien-40-dependabot-va-test-tinh-chat.md).
>
> ✅ 7 PR Dependabot dọn xong: merge #165-#168 (jest 30, supertest 7), đóng #164 (Node 25),
> #169/#170 (Storybook 10, vite 8 phá peer) + chặn major trong `dependabot.yml` (#171).
> #172: test tính chất XSS từ #163 đỏ ngẫu nhiên theo seed - sửa bất biến, đầu ra vốn vô hại.
>
> Đợt 2: merge #178 (simplewebauthn/browser 14), đóng #174-#177 (TS 7, eslint 10, react-hooks 7,
> @types/node 26) + chặn major. Nâng `@types/node` lên ^22 là việc tay.
>
> 🎯 Từ 10/11: override minimatch ⇒ đóng hai cảnh báo cuối (Dependabot #40, Scorecard #76).
>
> 📋 Phiếu 06 §3 gán agent cho từng việc (`infra-deploy`, `design-system`, `frontend-web`); §6 liệt kê nhánh remote cũ chờ dọn.

> **Phiên 40 BẮT ĐẦU Ở ĐÂY** (cuối phiên 39, 06/11/2026). Phiếu:
> [`20261106-05`](handover/20261106-05_ket-phien-39-don-canh-bao-github.md).
>
> ✅ Tab Security dọn sạch (#163, `2e04819`, Render đã deploy): CodeQL 44 → 0, Scorecard 13 → 1,
> Dependabot 2 → 1. Sửa thật 15 cảnh báo trong mã; 28 rate-limit dương tính giả dismiss kèm
> `routeOrder.test.ts` canh thứ tự limiter. Docker ghim digest, SECURITY.md, fast-check.
>
> 🎯 Từ 10/11: override minimatch ⇒ đóng hai cảnh báo cuối (Dependabot #40, Scorecard #76).

> **Phiên 39 BẮT ĐẦU Ở ĐÂY** (cuối phiên 38, 06/11/2026). Phiếu:
> [`20261106-04`](handover/20261106-04_ket-phien-38-express5-len-prod-g7.md).
>
> ✅ LÊN PRODUCTION: Express 5 (#157), Trung tâm an ninh phát hành B1-B7 + G7 step-up (#159,
> migration Neon đã áp), frontend `76def872`, cron `da2cc231`.
>
> ✅ T24/T25/T28/T29 xong (secret kiểm toàn vẹn + VirusTotal, mật khẩu Neon đã đổi, `keycloak` đã xoá).
> `INTERNAL_API_TOKEN` đã xoay (Render + Worker `tsudev` + cron) sau sự cố BFF 401 ~6 phút.
>
> 🎯 Agent: nghiệm thu lượt cron `23 1,13` UTC, dismiss CodeQL dương tính giả, Dependabot.

> **Phiên 38 BẮT ĐẦU Ở ĐÂY** (cuối phiên 37, 06/11/2026). Phiếu:
> [`20261106-03`](handover/20261106-03_ket-phien-37-giai-doan-2-attt.md).
>
> ✅ Dựng xong (cục bộ, CHƯA push): Express 5 (thay #154), docs §3.5, Giai đoạn 2 ATTT B1-B7
> (`/admin/release-security`, kiểm toàn vẹn, VirusTotal, step-up, nhật ký chỉ-thêm).
>
> ⚠️ Phiếu + STATE này CHỈ có trên nhánh cục bộ `docs/siet-tai-len-va-totp` cho tới khi push.
>
> 🔴 Chủ dự án: cho push (T22); `db:migrate` Neon TRƯỚC merge nhánh an ninh (T23); đặt
> `RELEASE_INTEGRITY_TOKEN` (T24), `VIRUSTOTAL_API_KEY` (T25).

> **Phiên 37 BẮT ĐẦU Ở ĐÂY** (cuối phiên 36, 06/11/2026). Phiếu:
> [`20261106-02`](handover/20261106-02_ket-phien-36-bao-mat-va-tai-khoan.md).
>
> ✅ Production đã deploy bản mới (icon/logo, chặn duyệt ngược BFF). Backend Node 22, giới hạn
> tần suất theo tài khoản, audit prod 0 / dev 0 high-critical. 13 check bắt buộc + strict.
>
> 🔴 Chủ dự án: xoá 2 repo (T18), tạo Organization (T19), THU HỒI PAT lộ ở xanuicam/ubnd (T20).
> Agent: chuyển repo vào Org, Express 5 (#154), override minimatch sau 10/11.

> **Phiên 37 BẮT ĐẦU Ở ĐÂY** (cuối phiên 36, 05/11/2026). Phiếu:
> [`20261105-06`](handover/20261105-06_ket-phien-36-icon-a4.md).
>
> ✅ Xanh, CHỜ chủ dự án merge: #137 (icon nền tảng chính thức + hover màu hãng, logo cú
> AVIF 2-9 kB thay PNG 131 kB) và #138 (A4: dependency-review, actionlint, zizmor, Trivy,
> Scorecard). Vector hoá cú bằng máy đã đo: 40 kB gzip + mất chi tiết ⇒ không làm.
>
> 🔴 Frontend VẪN chưa deploy (T9). Sau #138: thêm 4 check mới vào branch protection +
> `strict: true` (T15).

> **Phiên 36 BẮT ĐẦU Ở ĐÂY** (cuối phiên 35, 05/11/2026). Phiếu:
> [`20261105-05`](handover/20261105-05_ket-phien-35-giai-doan-1.md).
>
> ✅ Giai đoạn 1 ATTT đã merge: #127 (gitleaks + npm audit + Dependabot), #129 (siết tải
> lên + magic bytes), #128 (ép TOTP cho ADMIN/OWNER). Branch protection `main` BẬT
> (8 check bắt buộc, mọi thay đổi qua PR). Secret scanning + push protection + CodeQL bật.
>
> 🔴 **Frontend CHƯA deploy** ⇒ tải tệp lên ở `/admin/projects` hỏng tới khi chủ dự án chạy
> `npm --workspace apps/frontend-main run deploy` (agent bị chặn deploy production).
>
> 🎯 Kế tiếp: nghiệm thu sau deploy → A4 cổng PR (nhánh `ci/cong-pr-chuyen-nghiep`, WIP) →
> Dependabot major #133-#135 (không merge mù) → giai đoạn 2 (phiếu 04 §3).

> **Phiên 35 BẮT ĐẦU Ở ĐÂY** (cuối phiên 34, 05/11/2026). Phiếu:
> [`20261105-04`](handover/20261105-04_giao-viec-phien-35-attt.md) - việc chia theo agent.
>
> 🎯 Trọng tâm: **kế hoạch an toàn thông tin** (`docs/security-plan.md`) - giai đoạn 1
> (A1 CI gitleaks + audit + Dependabot · A2 ép 2FA cho ADMIN/OWNER · A3 siết tải lên
>
> - magic bytes) rồi giai đoạn 2 (Trung tâm an ninh phát hành `/admin/release-security`).
>
> 🔴 Chủ dự án làm trước: **bật 2FA cho `tsudev` (T1) trước khi A2 lên prod**, đồng ý
> branch protection (T3), ẩn nội dung rác ở `/admin/content` (T4).

> **Phiên 35 - đọc thêm:** kế hoạch ATTT `docs/security-plan.md` - việc kế tiếp của
> agent là GIAI ĐOẠN 1 (CI gitleaks + audit, ép 2FA cho ADMIN, giới hạn tải lên +
> magic bytes) rồi GIAI ĐOẠN 2 (Trung tâm an ninh phát hành `/admin/release-security`).
> Phụ thuộc production đã 0 lỗ hổng (#124).
>
> **Phiên 35 bắt đầu ở đây** (cập nhật cuối phiên 34, 05/11/2026). Phiếu:
> [`20261105-03`](handover/20261105-03_ket-phien-34.md).
>
> ✅ CORS bucket R2 `tsudev` ĐÃ áp (preflight 204/403 đo được) ⇒ nút tải tệp ở
> `/admin/projects` không còn bị CORS chặn. Secret cron Telegram/Neon đã có trên
> Worker. Slug ISR chưa cache + backend chết nay trả **503 + Retry-After** kèm
> trang thân thiện, 404 có trang tĩnh (#114, deploy `4f5920be`).
>
> ✅ Giao diện tông CHÀM (#4F46E5 + nhấn cam, nền #FAFAF9) + trang chủ mới +
> wordmark SVG đã LIVE (#118). `/api/releases` hết 404 ở production (#117).
>
> 🔴 **Việc tay của chủ dự án** (phiếu §2): đổi mật khẩu Neon · `TELEGRAM_*` trên
> Render · xoá rác ở tài khoản Cloudflare sai · sửa dự án `tsudev-trust-seal` và
> mô tả `tsudev Platform` · nội dung trang pháp lý còn nhắc Con dấu. Nghiệm thu chờ: tải tệp thật ở production (cần ADMIN),
> log cron nhịp `23 1,13` UTC.

> **Phiên 34 bắt đầu ở đây** (cập nhật cuối phiên 33, 05/11/2026). Phiếu:
> [`20261105-02`](handover/20261105-02_ke-hoach-q4-xong.md).
>
> ✅ **Kế hoạch Q4/2026 XONG phần agent làm được.** Production chạy đủ: ISR + R2
> (trang còn nội dung khi backend chết - đã đo), Toà soạn + Con dấu gỡ hẳn kể cả
> dữ liệu (DROP sau `pg_dump`), tải tệp phát hành lên R2 + máy chủ niêm phong
> sha256 + ký Ed25519 (#109), cổng hạn mức Neon trong Worker cron (#111).
>
> 🔴 **Việc tay của chủ dự án** (phiếu §2): `npm run r2:cors` (thiếu thì không tải
> tệp lên được) · đổi mật khẩu Neon · secret Telegram/Neon cho cron · xoá rác ở
> tài khoản Cloudflare sai · sửa dự án `tsudev-trust-seal` · quyết định logo/màu.

> **Phiên 33 bắt đầu ở đây** (cập nhật cuối phiên 32, 05/11/2026). Phiếu:
> [`20261105-01`](handover/20261105-01_go-xong-ma-cho-migrate-prod.md).
>
> 🔴 **tsudev.com ĐANG TREO** - backend `/health` không trả lời. Nguyên nhân suy
> ra: migration `20261028140000_project_release` chưa áp lên Neon trong khi mã
> cần nó đã ở `main` từ 30/10 ⇒ `migrationGate` exit(1). **Cần chủ dự án chạy
> `npm run db:migrate` với `DATABASE_URL` prod** - phiếu §1.
>
> ✅ **Phần MÃ của việc gỡ Toà soạn (§8 C1-C2) và Con dấu (§7 B1-B3) đã ở `main`**
> (#99, #102), cùng đường ghi tài liệu `/api/author/docs` (#98) và CI xanh lại (#97).
> Khoá ký Ed25519 đổi vai thành khoá ký bản phát hành (content-service).
>
> 🟠 **Chờ**: #101 (DRAFT, migration DROP - backup + migrate TRƯỚC merge).
> #103 (cache ở biên ISR + R2) ĐÃ MERGE nhưng CHƯA LIVE: wrangler trên máy này
> đăng nhập SAI tài khoản Cloudflare - phiếu §4b.

> **Phiên 31 bắt đầu ở đây** (cập nhật cuối phiên 30).
>
> 🆕 **MỤC TIÊU PROJECT ĐỔI (29/10/2026): website cá nhân ĐĂNG VÀ PHÁT HÀNH FILE
> CÀI ĐẶT của các app/phần mềm tự phát triển.**
>
> Hai hệ quả, chốt cùng ngày - cả hai đều GỠ HOÀN TOÀN:
>
> | gỡ                                                                                 | dòng   | model | enum | kế hoạch |
> | ---------------------------------------------------------------------------------- | ------ | ----- | ---- | -------- |
> | **Con dấu tín nhiệm**                                                              | ~6.300 | 10    | 6    | §7       |
> | **Toà soạn Agent AI** (bỏ hẳn tự động đăng bài, để tiết kiệm token/ngữ cảnh Agent) | ~5.300 | 8     | 6    | §8       |
>
> Tổng **~11.600 dòng**. Schema **33 model → 15**. Kế hoạch ở
> `docs/refactor-tsudev-2026-q4.md` §7 và §8; phiếu bàn giao
> [`20261029-01`](handover/20261029-01_bo-con-dau-va-24-24.md).
>
> ✅ **TOÀ SOẠN ĐÃ DỪNG (29/10/2026) - cả hai nửa.**
>
> | nửa                                  | ai làm        | trạng thái                                          |
> | ------------------------------------ | ------------- | --------------------------------------------------- |
> | gỡ nhịp cron chạm DB                 | agent         | ✅ `Version f720db98`, còn đúng `*/5 0-17,23 * * *` |
> | `NEWSROOM_ENABLED=false` trên Render | **chủ dự án** | ✅ đã đổi, backend `/health` còn 200                |
>
> Nhịp `"7 0-17,23 * * *"` là **nguồn đánh thức Neon theo LỊCH duy nhất**. Gỡ nó
> cộng bản vá vòng poll 3 giây ⇒ không còn gì đánh thức database theo lịch.
> `tick()` và `TICK_CRON` gỡ hẳn; `/tick` trả **410** kèm lý do, không còn gác
> bằng token (gác một endpoint đã chết chỉ để lại phụ thuộc vào secret). Secret
> `NEWSROOM_TICK_TOKEN` trên Cloudflare **chưa xoá** có chủ đích - xoá secret
> không quay lui được, thuộc bước C2.
>
> ✅ **CỔNG ĐẾM NỘI DUNG ĐÃ CHẠY TỰ ĐỘNG (29/10/2026) - việc §6.1 XONG.** > `Version 6feb76fc`. Nhịp thứ hai `23 1,13 * * *` trong chính Worker cron.
>
> Vì sao ở đó: Worker miễn phí, có lịch, và **KHÔNG có kết nối Postgres** - nên nó
> vẫn trả lời được đúng lúc database chết, tức đúng lúc cần nhất.
> `newsroom:canh-kenh` thì cần `DATABASE_URL`, mà DB chính là thứ đang chết.
>
> 🔴 **HAI LƯỢT/NGÀY, ĐỪNG DÀY HƠN.** Các trang nó đo là SSR: mỗi lượt fetch đi
> Worker → Render → Neon và giữ Neon thức thêm ~5 phút. Cắm vào nhịp 5 phút = 288
> lượt/ngày = đúng cái bẫy vừa gỡ, lần này do chính cổng canh gây ra. Dày lên
> được CHỈ KHI đường đọc đã cache ở biên (§6.2-6.3).
>
> Nghiệm thu đã chạy THẬT, không suy luận: `/dem` trên Worker trả **503** với 5/5
> phép đo rỗng · `wrangler dev --test-scheduled` chứng minh nhịp `23 1,13` đi vào
> nhánh đếm và nhịp `*/5` đi vào nhánh giữ ấm · đường báo động chạy và **suy giảm
> ồn ào** thành `console.error` khi chưa có Telegram.
>
> ✅ **BÁO ĐỘNG TELEGRAM - NỬA CLOUDFLARE ĐÃ XONG (29/10/2026).**
> Chủ dự án đã tạo bot, lấy chat id, và đưa hai secret lên Worker. Agent xác nhận
> độc lập bằng `wrangler secret list`: `TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID`
> đều có mặt (`type: secret_text`).
>
> 🟠 **CÒN HAI VIỆC, và cả hai là loại "tưởng xong mà chưa":**
>
> **1. Nửa RENDER chưa làm.** `notify.alert()` của backend đọc hai biến CÙNG TÊN
> nhưng từ môi trường Render, không phải từ Worker. Chưa đặt ⇒ báo động của
> `migrationGate` vẫn đi vào hư không - đúng trạng thái mà `docs/alerting.md` ra
> đời để sửa. Dashboard Render → `tsudev-backend` → Environment.
> `render.yaml` đã khai sẵn hai khoá với `sync: false`.
>
> **2. Đường báo động chưa được chứng minh ĐẦU-CUỐI.** Hai phép thử đã làm không
> chứng minh điều này, và lý do rất cụ thể:
>
> | đã thử                       | chứng minh được gì   | KHÔNG chứng minh được gì                                       |
> | ---------------------------- | -------------------- | -------------------------------------------------------------- |
> | `/dem` trả JSON đúng         | phần ĐẾM chạy        | phần GỬI - `/dem` cố ý KHÔNG gửi báo động, để thử không làm ồn |
> | `cron:tail` chạy bình thường | luồng log thông      | rằng một tin đã được gửi                                       |
> | `secret list` có hai tên     | secret đã TỚI Worker | rằng Telegram nhận được                                        |
>
> Bằng chứng duy nhất là dòng này trong `cron:tail`:
>
>     [cron] báo động → Telegram 200
>
> Hoặc đơn giản hơn: **điện thoại nhận được tin.**
>
> 🟢 **Và nó sẽ tự xảy ra, không cần làm gì thêm**: site đang ĐỎ (Neon treo), nên
> nhịp đếm kế tiếp - **01:23 hoặc 13:23 UTC** (08:23 / 20:23 giờ VN) - sẽ gửi
> thật. Không nhận được tin vào hai mốc đó nghĩa là có gì đó sai; quay lại
> `docs/alerting.md` bước 3 (gửi tin thử bằng `sendMessage`) để tách "giá trị sai"
> khỏi "Worker chưa đọc được giá trị".

> **Phiên 30 bắt đầu ở đây** (cập nhật cuối phiên 29).
>
> 🆕 **Có cổng canh kênh toà soạn im lặng: `npm run newsroom:canh-kenh`.**
> Ba cổng cũ đều hỏi "toà soạn có chạy không" - và câu trả lời luôn là CÓ, kể cả
> lúc `/docs` chết nhiều ngày. Cổng mới hỏi **"KÊNH NÀY đã bao lâu không ra bài"**,
> và nó có **MÃ THOÁT** (0/1/2) nên cắm được vào cron; `chan-doan` thì luôn thoát 0
> vì nó là báo cáo, không phải cổng.
> Nguyên tắc chia mức: **trượt vì KẾT QUẢ, trục trặc nguồn chỉ giải thích TẠI SAO** -
> kênh còn ra bài thì nguồn hỏng là VÀNG (không chặn), kênh ngừng ra bài thì đúng
> trục trặc đó thành ĐỎ và được nêu tên như nguyên nhân. Bản đầu bắt mọi trục trặc
> thành ĐỎ và sẽ đỏ vĩnh viễn vì Genk ngủ 8 ngày trong khi BLOG vẫn đăng đều - một
> cổng kêu oan là một cổng chết mà vẫn còn chạy.
> Nhánh `feat/cong-canh-kenh-toa-soan`, phiếu
> [`20260827-03`](handover/20260827-03_cong-canh-kenh.md).
>
> 🟠 **Cần quyết định: chạy cổng đó tự động bằng gì.** GitHub Actions theo lịch thì
> phải đặt DATABASE_URL prod thành secret GitHub - quyết định BẢO MẬT, không phải
> kỹ thuật, nên agent không tự chọn. Đường rẻ nhất mà không tốn gì: gõ
> `npm run newsroom:canh-kenh` mỗi đầu phiên, cạnh việc đọc `logs/STATE.md`.
> (Nhét vào `infrastructure/newsroom-cron/` KHÔNG được: đó là Cloudflare Worker,
> không có kết nối Postgres.)
>
> ✅ **`/docs` ĐÃ THÔNG - chuỗi sinh tài liệu sống lần đầu tiên (27/08/2026).** > `TopicIdea` kênh DOC: **0 → 3**. Con số đó đứng ở 0 suốt toàn bộ lịch sử dự án.
>
> Phải gỡ **BA tầng chồng nhau**, và mỗi tầng chỉ nhìn thấy được sau khi gỡ tầng trước:
>
> | tầng |                                                                                                                                                     |
> | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
> | 1    | Thiếu nguồn DOC - sửa 26/08 (phiên 25). **Chưa đủ.**                                                                                                |
> | 2    | Van áp lực ngược TOÀN CỤC + truy vấn chọn nguồn không `orderBy` ⇒ nguồn DOC chưa từng được quét (`scan.skipped` 119 lần/7 ngày). PR #89.            |
> | 3    | Quét được rồi thì ăn `403` - trần GitHub 60 lượt/giờ tính theo IP, mà Render đi ra bằng **IP dùng chung**. PR #90 + secret `NEWSROOM_GITHUB_TOKEN`. |
>
> **Nghiệm thu đo được, không suy luận:** nguồn DOC `quét=10:38 27/08`, `lastError` > **rỗng**, và lượt quét lúc 09:28 chỉ lấy **đúng 1 nguồn** (BLOG bão hoà bị lọc,
> DOC vẫn lọt) - chứng minh cả `nulls: 'first'` lẫn trần-theo-kênh đều chạy. Ba ý
> tưởng DOC rút ra từ chính commit `feat(...)` của phiên 29.
>
> 🟠 **Bài chưa lên `/docs` ngay, và đó KHÔNG phải lỗi**: 60 việc PENDING trong
> hàng đợi, ý tưởng DOC đứng thứ 19/21, mỗi nhịp nhặt 5 và nhịp mỗi giờ ⇒ khoảng
> 12 giờ để tới lượt. Trần kênh DOC là 1 bài/ngày. Muốn nhanh thì gõ thêm
> `npm run newsroom:check`, hoặc bấm "Hồi sinh việc đã dừng" (**35** sự kiện DEAD).
>
> 🟠 **`/projects` sẽ KHÔNG BAO GIỜ có bài của agent - đó là thiết kế.** Agent bị
> cấm tạo dự án mới (Project mang phiên bản/giấy phép/bản quyền - dữ liệu pháp lý);
> nó chỉ sửa mô tả dự án đã có. Nguồn gán sai kênh đã chuyển về BLOG, kênh PROJECT
> nay cố ý không có nguồn, có test canh.
>
> 👉 **Bài học chung của cả ba tầng**: mỗi bản vá chỉ làm lộ ra tầng kế tiếp, và
> đó là dấu hiệu nó CHẠY chứ không phải nó sai. Tầng 3 không thể thấy trước khi
> nguồn còn chưa từng được quét - chưa quét thì chưa gọi API, chưa gọi API thì
> chưa có 403.
>
> 🔴 **SỰ CỐ SUÝT XẢY RA 27/08 - luật thứ tự migration vừa bị vi phạm một lần.**
> PR #88 (VERIFY-CODE) được merge **TRƯỚC** khi `prisma migrate deploy` chạy trên
> prod - đúng thứ tự mà phiếu, `LOCKS.md` và chính file migration đều cảnh báo là
> làm SẬP CẢ SITE. Đo lúc phát hiện: `migrate status` báo
> `20260826152436_email_verify_code` **chưa áp dụng** trong khi `main` đã có mã cần
> nó. Site còn 200 vì hai điều MAY, không phải vì an toàn: (a) migration này thuần
> bổ sung (`ADD VALUE` + `ADD COLUMN ... DEFAULT`) nên không phá mã cũ, và (b)
> Render chưa dựng xong bản mới tại thời điểm đó. Đã áp ngay khi phát hiện;
> `migrate status` nay "up to date", bốn trang prod đều 200.
> **Lần sau đảo thứ tự với một migration có DROP/RENAME thì không có cái may nào.**
>
> ✅ **B1 XONG VÀ ĐÃ GỘP - next@16.3.3, `npm audit --omit=dev` về 0.** PR #86 merged
> 27/08, **`main` = `381d98b`**. CI trên `main` **7/7 xanh** - đây là lượt CI HOÀN
> TẤT đầu tiên trên `main` kể từ 14:28 ngày 26/08 (xem sự cố Actions bên dưới).
> Production đã kiểm sau khi Render tự dựng lại: `/`, `/blog`, `/docs`, `/search`
> đều 200 **kèm nội dung thật** (`/blog` liệt kê 50 bài), `providers` sạch
> (credentials · passkey · github · google), header `content-security-policy` còn
> ở edge.
>
> 🟠 **CÒN ĐÚNG MỘT BƯỚC: deploy frontend Cloudflare.** Bản Worker đang chạy vẫn là
> bản dựng next@15 cũ - `main` đã là next@16 nhưng Worker thì chưa. **Không có skew
> nguy hiểm** (đợt này không đổi hợp đồng API nào, backend mới + Worker cũ chạy
> chung được), nhưng B1 chưa LIVE cho tới khi chạy:
> `npm --workspace apps/frontend-main run deploy` - **đừng gọi thẳng
> `opennextjs-cloudflare deploy`**, `scripts/deploy-frontend.js` là thứ dời
> `.env.local` ra khỏi bản dựng. Nghiệm thu ở §7.1 của phiếu. Chặn cứng của phiên 19 mở ra vì `@opennextjs/cloudflare@1.20.3`
> khai peer `next: '>=15.5.24 <16 || >=16.3.3'` - khoảng trống `<16` CHÍNH LÀ vùng
> phiên 19 đã thử. Nhánh KHÔNG migration; sau merge phải **deploy frontend
> Cloudflare** thì bản Worker mới đổi. Phiếu
> [`20260827-01`](handover/20260827-01_b1-next16.md).
>
> ⚠️ **Hai điều của B1 đáng nhớ hơn cả bản nâng cấp:**
>
> 1. **`npm run build` xanh KHÔNG chứng minh deploy được.** Cả hai lỗi chặn của đợt
>    này đều qua `next build` sạch và chỉ chết ở `opennextjs-cloudflare build` - bước
>    CI **không** chạy. Đã vá: CI nay chạy bước gói (đã xác nhận trên runner thật).
> 2. **Một lockfile thừa im lặng nhiều tháng rồi thành chí mạng.** > `apps/frontend-main/package-lock.json` vào repo từ commit đầu tiên, ghim
>    `next@^13`; next@16 khiến Turbopack VÀ opennextjs cùng dùng "lockfile gần nhất"
>    để tìm gốc workspace. **55 lỗi esbuild của phiên 19 cũng do đây** - nghi upstream
>    trước, nghi repo sau, lần này nghi sai chiều.
>
> 🟠 **e2e đang ĐỎ SẴN trên `main` do PR #85, không do B1.** Ô tìm kiếm ở header nay
> là `<form>` thật nên mang nút gửi `sr-only` đứng TRƯỚC nút của trang ⇒
> `button[type="submit"]` trần khớp 2 phần tử ⇒ 7/20 treo 60s. PR #86 đã neo selector
> lại.
>
> 🔴 **Vì sao lọt - đã truy ra 27/08: PR #85 KHÔNG chạy job E2E, và không chạy bất cứ
> thứ gì.** Mọi PR khác sinh CẶP run `CI` + `Cổng kiểm quy ước`; PR #85 chỉ có nửa
> sau và nửa đó chưa từng khởi động (job `queued`, không log). GitHub Actions ngừng
> điều phối cho repo từ ~15:07 ngày 26/08: PR mở 15:07:44 → merge 15:10:53 → run quy
> ước bị đánh `failure` ở mức run lúc 15:10:57, tức 4 giây SAU khi merge; hai push
> lên `main` lúc 15:11 và 15:13 sinh run **kẹt `queued` tới tận hôm nay**. Không phải
> "merge khi CI đỏ", cũng không phải "job bị tắt" - là merge vào đúng khoảng trống
> hạ tầng, và `main` không có branch protection nên GitHub cho merge khi check còn treo.
>
> ⚠️ **`main` = `33cc680` CHƯA TỪNG được một lượt CI hoàn tất nào xác minh.** `ci.yml`
> chỉ nghe `push: [main]` + `pull_request`, **không có `workflow_dispatch`** nên không
> kích tay lại được; đường sạch nhất là merge PR #86.
>
> 👉 **Bài học vận hành**: ở repo không có branch protection, "CI xanh" và "CI không
> tồn tại" hiện ra giống hệt nhau trên giao diện PR - đều là _không có dấu đỏ_. Trước
> khi merge phải ĐẾM xem có đủ cặp run, đừng đọc "không thấy đỏ" thành "đã kiểm".
>
> 🔴 **Toà soạn chạy nhưng KHÔNG đẻ ra bài: vai `write` hỏng 80%** (16/20 lượt,
> đo 26/08). Hạ tầng đã đúng hết - công tắc bật, hàng đợi chạy, Neuron tiêu đều -
> nhưng `write` là vai duy nhất bắt cả bài Markdown nằm trong một chuỗi JSON, và
> mỗi dấu nháy kép trong bài làm hỏng TOÀN BỘ khối đó. Bản vá đưa thân bài ra
> ngoài JSON: nhánh `fix/newsroom-writer-chan-doan`, phiếu
> [`20260826-06`](handover/20260826-06_writer-hong-80-phan-tram.md).
> **Nghiệm thu phải đo lại tỉ lệ hỏng SAU khi backend lên**, không suy ra từ việc
> commit đã vào `main` - xem §2 của phiếu.
>
> ⚠️ `newsroom:check` KHÔNG bắt được lớp lỗi này: nó đếm `AgentRun` tăng lên, mà
> lượt chạy HỎNG cũng làm số đó tăng. Suốt buổi nó vẫn in "✔ Toà soạn ĐANG CHẠY
> THẬT" trong khi 80% lượt ném lỗi. Dùng `newsroom:chan-doan` (nay có bảng đếm
> theo vai).
>
> **PR #81 (DOCS-SEARCH) và PR #82 (QU-STD-1) ĐÃ MERGE.** Migration của #81 đã áp
> dụng trên prod - đo bằng `prisma migrate status`: 22 migration, "Database schema
> is up to date". Backend Render và tsudev.com đều trả 200. **PR #83 (toà soạn) là
> PR cuối còn mở.**
>
> 🟠 **Đợt DOCS-SEARCH còn HAI bước chưa xong, bỏ qua thì trông y hệt chưa làm:**
>
> 1. **`search:reindex` trên prod** - mọi `Doc` tạo trước migration mang
>    `search*Norm` NULL nên vẫn không tìm thấy được, và **không có gì báo lỗi**.
>    `set -a && . ~/.tsudev-prod.env && set +a && npm --workspace services/content-service run search:reindex`
> 2. **Deploy frontend Cloudflare** qua `npm --workspace apps/frontend-main run deploy`
>    (đừng gọi thẳng `opennextjs-cloudflare`), rồi nghiệm thu bằng PAYLOAD:
>    `curl -s 'https://tsudev.com/api/search?q=tai%20lieu&type=doc'` phải có ít nhất
>    một hàng `"kind":"doc"`.
>
> **Toà soạn Agent AI đã chạy lại** sau khi bật `NEWSROOM_ENABLED=true` ở Render
> (đo 26/08: `AgentRun` 515 → 520). Việc còn lại của nó ở phiếu
> [`handover/20260826-05`](handover/20260826-05_toa-soan-im-lang.md): seed nguồn
> kênh DOC trên prod, và bấm "Hồi sinh việc đã dừng" sau khi #83 lên.
>
> Ba phiếu của đợt này:
> [`20260826-03`](20260826-03_ket-phien-27.md) DOCS-SEARCH ·
> [`20260826-04`](20260826-04_ket-phien-28.md) QU-STD-1 ·
> [`20260826-05`](20260826-05_toa-soan-im-lang.md) toà soạn im lặng.
>
> Phiếu cũ hơn: [`handover/20260826-02`](handover/20260826-02_ket-phien-26.md) - kết phiên 26.
> Phiếu cũ hơn giữ làm tham chiếu:
> [`handover/20260826-01`](handover/20260826-01_ket-phien-25.md) - phiếu kết
> phiên ĐẦY ĐỦ, gồm cả phần phát hành. Phiếu `20260825-03` là bản giữa phiên,
> đã đóng.
>
> **`main` = `2bbeaf0`.** Toàn bộ việc của phiên 26 đã vào `main` và **đã phát
> hành cả hai tầng**: backend qua Render autoDeploy, frontend Cloudflare Version
> `cd78358d`. Không còn PR nào mở, không còn nhánh dở.
>
> ⚠️ **VIỆC ĐẦU TIÊN của phiên 27: hai phép ĐO đang chờ, chỉ chủ dự án làm được**
> (chi tiết + năm bước chẩn đoán: phiếu `20260826-02` §2.1):
>
> - **Bí danh thư `security@tsudev.com` gửi thử KHÔNG TỚI.** MX/SPF của zone đã
>   đúng và quy tắc đã được Cloudflare tạo thật, nên hỏng nằm ở khâu chuyển tiếp.
>   Nghi phạm số một: địa chỉ ĐÍCH chưa được xác minh riêng.
> - **Chưa biết `RESEND_API_KEY` đã có ở Render chưa.** Đo 30 giây: vào
>   `/forgot-password`, nhập email của mình, xem thư có về không.
>
> Hai việc cũ của phiên 25 vẫn còn nguyên: `db:seed:newsroom` trên prod và xác
> nhận `NEWSROOM_ENABLED=true` ở Render (phiếu `20260826-01` §2.1a, §2.1b).
>
> ✅ **`BLOG-500` ĐÃ ĐÓNG 26/08/2026 (phiên 26).** Nguyên nhân: migration
> `20260825165439_dau_vet_dang_nhap` chưa chạy trên Neon prod ⇒
> `The column User.lastLoginIp does not exist`. **DO phiên 25 gây ra** (bước
> `db:migrate` thủ công bị quên), trái với ghi chép cũ. Chủ dự án đã chạy
> `prisma migrate deploy`; sáu phép đo trên prod lật hết, `/blog` có 48 bài.
> Cổng chặn tái phát đã vào `main` (`4a739c3`, PR #80).
>
> Đăng nhập trên prod cũng đã được chủ dự án kiểm tay và vào `/admin` được ⇒
> việc con BLOG-500-AUTH đóng luôn. **Không còn phần nào của BLOG-500 mở.**
>
> Hàng đợi còn: **QU-STD-AUTH** (nặng nhất, cần quyết định OIDC của chủ dự án) →
> QU-STD-1/3 → B1/C1. **DOCS-SEARCH đã xong ở phiên 27** (chờ phát hành, xem trên).
>
> ⚠️ Bốn điều đáng nhớ của phiên 25: (a) `router.query` **rỗng ở lần dựng đầu**
> trên trang tối ưu tĩnh, nên bản viết tay của đợt 1 đã **tự ghi đè `?page=3`
> thành `?page=1`** - nay chữa bằng `lib/useUrlPaging.ts`; (b) ba endpoint hoá ra
> **không có trần nào** chứ không phải trần sai (`trust applications`,
> `author/posts`, `admin/projects`); (c) xoá CỨNG bảng `Project` bị chặn ở cấp
> database - test dọn dữ liệu phải đi qua `tsudev.allow_hard_delete`; (d) **đổi
> hợp đồng một endpoint là đổi ở HAI tầng phát hành lệch pha nhau** - Render tự
> deploy khi merge, Cloudflare thì thủ công, và khoảng lệch đó đã là một sự cố
> 500 thật trên `/docs`.
>
> <details><summary>Lịch sử phiên trước</summary>
>
> Phiên 25 đã **gộp PR #76** và làm xong **QU-STD-TABLE đợt 2**: mười endpoint
> danh sách chuyển sang `{data, meta}` + `largePageRateLimit`, bảy trang gắn
> `RecordFooter`, và trả nốt món nợ khai `@tsudev/ratelimit` của content/storage.
> Hàng đợi còn: **QU-STD-AUTH** (nặng nhất, cần quyết định OIDC của chủ dự án) →
> QU-STD-1/3 → B1/C1.
> ⚠️ Ba điều đáng nhớ của phiên 25: (a) `router.query` **rỗng ở lần dựng đầu**
> trên trang tối ưu tĩnh, nên bản viết tay của đợt 1 đã **tự ghi đè `?page=3`
> thành `?page=1`** - nay chữa bằng `lib/useUrlPaging.ts`; (b) ba endpoint hoá ra
> **không có trần nào** chứ không phải trần sai (`trust applications`,
> `author/posts`, `admin/projects`); (c) xoá CỨNG bảng `Project` bị chặn ở cấp
> database - test dọn dữ liệu phải đi qua `tsudev.allow_hard_delete`.
>
> </details>
>
> **Phiên 25 bắt đầu ở đây** (cập nhật cuối phiên 24): đọc
> [`handover/20260825-02`](handover/20260825-02_ket-phien-24.md).
> **VIỆC ĐẦU TIÊN: gộp PR #76** (QU-STD-TABLE đợt 1, CI 7/7 xanh, chờ chủ dự án) -
> log của cả phiên 24 nằm trong PR đó, chưa merge thì `main` chưa có.
> Phiên 24 đã phát hành xong chương trình editor (frontend Cloudflare Version
> `2c9dd20c` → LIVE đủ ba tầng), đóng hai đề xuất đẩy ngược (v2.8.0 đã nhận),
> nâng bộ quy ước **v3.0.0 → v3.1.1**, và làm xong **QU-STD-BRAND** + **QU-STD-TABLE
> đợt 1**. Hàng đợi còn: QU-STD-TABLE **đợt 2** (bảng còn lại + 5 endpoint) →
> QU-STD-AUTH (nặng nhất, cần quyết định OIDC của chủ dự án) → QU-STD-1/3 → B1/C1.
> ⚠️ Hai bẫy vừa gặp, đừng lặp: `.standards-version` phải **ghim nhãn**
> (`ref=v3.1.1`, KHÔNG để `ref=main`), và nghiệm thu tính năng mới trên prod phải
> đọc **payload** chứ đừng `grep` chuỗi hiển thị.
>
> **Phiên 24 bắt đầu ở đây** (cập nhật cuối phiên 23): đọc
> [`handover/20260824-02`](handover/20260824-02_ket-phien-23.md). **CHƯƠNG TRÌNH
> EDITOR NÂNG CẤP ĐÃ PHÁT HÀNH backend+DB** (chủ dự án trao quyền tự chạy + cấp Neon
> creds). Đã làm: `prisma migrate deploy 20260824043047` trên Neon prod (status "up to
> date") · gộp **PR #68 (editor) + #69 (QU-STD-2)** vào `main` (`7f3b622`, squash) →
> Render tự deploy backend · `search:reindex` 35 bài prod · nghiệm thu prod XANH
> (homepage 200 có nội dung, /blog liệt kê bài thật, /api/auth/providers sạch không rò
> dev). **CÒN ĐÚNG 1 BƯỚC = deploy frontend Cloudflare**:
> `node scripts/deploy-frontend.js deploy` - **classifier CHẶN**, chủ dự án phải tự chạy
> (gõ `!node scripts/deploy-frontend.js deploy` để mình nghiệm thu ngay). Tới khi chạy,
> UI mới (`/author` editor, `/search`, cover/references/tag-chip) CHƯA hiện; backend+DB
> đã sẵn và **tương thích ngược** (frontend cũ + backend mới chạy chung được, mọi thay
> đổi additive). Nghiệm thu sau deploy: `curl /api/auth/providers` CHỈ credentials·
> passkey·github·google (đai chống rò config dev). Tuỳ chọn: `PEXELS_API_KEY` ở Render
> (ảnh bìa agent) + kiểm `S3_PUBLIC_ENDPOINT` prod cho GET công khai (ảnh/video nhúng).
> **QU-STD-2 XONG** (đã merge). **QU-STD-4 KHÔNG làm - là BẪY** (`.env.production` commit
> CHỦ ĐÍCH cho tái lập CI/máy khác; xem memory `qu-std-4-env-production-bay` + handover
> §5). QU-STD-1/3 cần mắt người (đổi màu phá vỡ).
>
> **Phiên 23 bắt đầu ở đây** (cập nhật cuối phiên 22): đọc
> [`handover/20260824-01`](handover/20260824-01_pha1-editor-nang-cap.md) (§6 ghi kết
> quả Pha 2-7). **CHƯƠNG TRÌNH EDITOR NÂNG CẤP 7 PHA ĐÃ XONG TOÀN BỘ** (chủ dự án
> trao quyền tự quyết chạy thẳng). Sửa bài đã đăng đầy đủ (nội dung/tiêu đề/thời
> gian) + lên lịch + xem trước + ảnh bìa/SEO + media ảnh-video (upload + render an
> toàn) + Nguồn tham khảo {label,url} + tìm/lọc theo tag (chuẩn SEARCH_AND_FILTER
> GĐ1-3: không dấu, debounce, highlight ánh xạ ngược, ARIA, facet, /search) + agent
> AI tự chèn ảnh bìa. **Mọi cổng XANH**: typecheck·lint·format·topology·tokens;
> test content 60 · storage 15 · newsroom 49 · bundle 15 · frontend 40. **CHƯA
> commit, CHƯA phát hành** - chờ chủ dự án review + phát hành. Phát hành CẦN:
> `prisma migrate deploy` migration `20260824043047` trên Neon + (tuỳ chọn)
> `PEXELS_API_KEY` ở Render cho ảnh agent + `npm run search:reindex` backfill bài
> cũ trên prod. Chi tiết ở §6 phiếu 20260824-01.
>
> **Phiên 21 bắt đầu ở đây** (cập nhật cuối phiên 20): đọc
> [`handover/20260822-07`](handover/20260822-07_ket-phien-20.md). **HÀNG ĐỢI CẠN
> việc agent làm được** - mọi mục còn lại chờ chủ dự án (C1 gated-prod, Phase 0
> DevTools CSP) hoặc upstream (B1). Phiên 20: xác nhận B1 vẫn CHẶN
> (`@opennextjs/cloudflare` vẫn 1.20.2); dọn nhánh stale (xóa 4, còn 2 nhánh
> `docs/ket-phien-15` + `fix/phase-a-ssrf-ratelimit` cần `git branch -D` - đã ở
> trong main, an toàn, classifier chặn force-delete); xác minh main XANH toàn bộ
> (lint·typecheck·topology·tokens). **Bẫy đã gỡ**: typecheck từng đỏ ở trust-service
> do Prisma client cũ sau đợt install nhánh next16 - `npm run db:generate` là hết
> (main KHÔNG đỏ thật). Prod SẴN SÀNG, không CVE reachable.
>
> **Phiên 20 bắt đầu ở đây** (cập nhật cuối phiên 19): đọc
> [`handover/20260822-06`](handover/20260822-06_ket-phien-19.md). **PR #60 (Phase
> A) ĐÃ MERGED + phát hành** (`f994ed4`, CI 6/6 xanh; backend live -
> `/api/trust/verify/<rác>` → 401 JSON sạch). **B1 next@16: phiên 19 làm tới cùng,
> giải xong 4/5 blocker nhưng CHẶN CỨNG ở `@opennextjs/cloudflare@1.20.2` (không
> bundle được next@16), đã REVERT** - cây ở next@15, chờ opennextjs > 1.20.2
> (memory `nang-cap-next16-express5` giữ lời giải 4 blocker). **C1** gated-prod;
> **Phase 0**: đăng nhập GitHub thật ✅ đã xác nhận prod (phiên 19), còn 1 mục mắt
> người (DevTools Console sạch CSP). Không còn việc agent làm được mà không cần
> chủ dự án hoặc bản opennextjs mới.

> **⚠️ BỘ QUY ƯỚC ĐÃ LÊN v3.0.0 (25/08), sinh ba việc mã nguồn.** Chủ dự án tự
> chạy đồng bộ (PR #71) nên **QU-STD-V3 xong, cổng kiểm xanh trở lại** - v3.0.0 là
> THAY ĐỔI PHÁ VỠ về **chức năng sản phẩm**: đăng nhập OIDC tập trung · xác minh
> tài khoản · bộ chọn số bản ghi · nhận diện. Ba việc phái sinh **QU-STD-AUTH /
> TABLE / BRAND** nay nằm trong hàng đợi; CHANGELOG nói rõ chúng `MUST NOT` làm
> vội trong cùng PR đồng bộ. Tin tốt đã đo: **không token màu nào đổi** (QU-STD-1
> vẫn đúng nguyên) và bước dọn em-dash **đã đạt sẵn**. Chi tiết: mục QU-STD-V3.
>
> **🎉 CHƯƠNG TRÌNH EDITOR NÂNG CẤP ĐÃ LIVE ĐỦ BA TẦNG (25/08/2026, phiên 24).**
> Chủ dự án chạy `node scripts/deploy-frontend.js deploy` → exit 0, **Version
> `2c9dd20c`**, `.env.local` được dời khỏi bản dựng rồi trả lại. Nghiệm thu prod
> XANH: providers sạch (credentials·github·google·passkey) · `/search` 404→**200** ·
> tìm KHÔNG DẤU chạy thật (`bao mat`=`bảo mật`=7, `tuong tac`=`tương tác`=3) · chặn
> min-2 · facet tag · tag chip + `/blog?tag=` lọc đúng · `/author` 200 · homepage
> và `/blog` 200 KÈM nội dung · canonical/OG = `tsudev.com`, 0 chuỗi `localhost`.
> **CHƯA nghiệm thu được vì thiếu DỮ LIỆU (không phải mã hỏng)**: vùng "Nguồn tham
> khảo" (quét 12 bài, 0 bài có `references` thật) và ảnh bìa riêng (0 bài có
> `coverImageUrl` - `PEXELS_API_KEY` chưa đặt ở Render). Đóng bằng cách đặt
> `PEXELS_API_KEY` rồi chờ agent ra bài mới, hoặc đăng 1 bài qua `/author`.
> Chi tiết + **hai lần công cụ đo tự sinh lỗi giả**: phiếu
> [`20260825-01`](handover/20260825-01_ket-phien-24.md) §7.
>
> **Phiên 24 (25/08/2026)**: đóng hai đề xuất đẩy ngược - `.standards/` **v2.8.0
> đã nhận NGUYÊN VĂN cả hai** (Issue #1/#2 ở `tsudev-standards` đã close). **Hệ quả
> đo được, đổi bản chất QU-STD-1**: giá trị `extensions.tsudev-web` ghi đè cục bộ
> TRÙNG KHÍT khối `color` chuẩn mới ⇒ di trú token **KHÔNG đổi pixel nào** ở
> `text-muted`/`border-control`; nhãn "thay đổi PHÁ VỠ" có từ thời `.standards/`
> v1.0.0 và nay hết đúng. Sửa kèm 2 link CHẾT trong `docs/README.md` mà QU-STD-2
> bỏ sót. **Frontend Cloudflare VẪN CHƯA deploy** (`/search` prod = 404).

## Hàng đợi task (làm từ trên xuống)

- [x] **🔴 QU-STD-V3. Nâng bộ quy ước lên v3.0.0 → v3.1.1** - ✅ **XONG 25/08/2026.**
      v3.0.0 do chủ dự án tự chạy (PR #71 `0dc6d1f`, 09:58Z). **v3.1.1 do phiên 24
      đồng bộ tiếp** (PR #75 `64ec7ca`) - trung tâm phát hành v3.1.0 rồi v3.1.1 ngay
      trong lúc phiên chạy. Ba việc phái sinh QU-STD-AUTH/TABLE/BRAND ở hàng đợi.
      🔑 **v3.1.x vá hai lỗ hổng của CHÍNH cơ chế đồng bộ, cả hai đã cắn repo này:** - **TS-17**: `--check` từng đối chiếu với `main` thay vì nhãn đang ghim, nên
      cổng chặn merge hỏi "tôi đã nâng cấp chưa" thay vì "bản sao của tôi có bị
      sửa trộm không". Đó là lý do PR #70 và #73 đỏ job "Kiểm quy ước" dù không
      PR nào đụng `.standards/`. ⚠️ **`.standards-version` phải GHIM NHÃN**
      (`ref=v3.1.1`), KHÔNG để `ref=main`: chạy `sync-standards.sh` mà quên
      `--ref` sẽ ghim `main` và tái tạo đúng cái bẫy này - phiên 24 đã dính rồi
      sửa lại. `SYNC.md` mục 5.1 nói thẳng điều đó. Dấu hiệu đúng: dòng OK của
      `--check` in kèm `(ref=v3.1.1)`. - **TS-16**: `scripts/` không nằm trong gói đồng bộ, nên repo con lấy
      `check-standards.sh` đúng một lần lúc bootstrap rồi không bao giờ lấy lại.
      v3.0.0 mở cổng gạch ngang từ 10 lên **47 đuôi file** và cải tiến đó không
      đến được repo nào - cổng vẫn xanh trong khi bỏ sót `.py/.cs/.html/.sql/.toml`.
      **Cổng kiểm tự cũ đi trong im lặng thì tệ hơn không có cổng**, vì nó phát
      tín hiệu "đạt chuẩn" sai. Nay `.standards/scripts/` có mặt và mỗi lần đồng
      bộ ghi đè luôn `scripts/check-standards.sh` ở gốc.
      **Nâng `scripts/sync-standards.sh` phải chép TAY đúng một lần** (`SYNC.md`
      mục 2): script không tự ghi đè chính nó khi đang chạy. Đối chiếu `sha256` với
      `MANIFEST.sha256` đã xác minh TRƯỚC khi chạy thứ tải về; dùng `mv` chứ không
      `cp` (cp ghi đè đúng inode đang mở, mà bash đọc script theo từng đoạn).
      **Hai điều đo được trong phiên 24, giữ lại vì chúng gỡ lo cho việc sau:** - ✅ **Bước 1 (dọn em-dash trước khi sync) ĐÃ ĐẠT SẴN.** CHANGELOG cảnh báo cổng
      kiểm mới quét rộng gấp ~5 lần nên "repo đang xanh vẫn có thể đỏ ngay sau khi
      đồng bộ". Đo `git grep -lP '\x{2014}'` toàn repo: đúng **1 file**,
      `CLAUDE.md:173` - dòng trích chính ký tự để DẠY LUẬT, đã có mã điểm
      `(U+2014)` trên cùng dòng = đúng ngoại lệ v3.0.0 cho phép. Không phải sửa gì,
      và thực tế cổng đã xanh sau khi sync. - ✅ **KHÔNG token màu nào đổi giá trị** giữa v2.8.0 và v3.0.0 (so khối `color`
      bằng script; CHANGELOG §"Điều KHÔNG đổi" cũng tự khẳng định). ⇒ giao diện
      không phải vẽ lại, và **kết luận QU-STD-1 bên dưới vẫn đúng nguyên**.
      ⚠️ Nhắc cho ba việc phái sinh: CHANGELOG nói **máy chủ trước, giao diện sau** -
      nâng trần `page_size` lên 200 kèm giới hạn tần suất TRƯỚC khi mở mốc 200 trên
      giao diện; mở giao diện trước là tự tạo đường cạn tài nguyên trong khoảng giữa.

**Đợt khắc phục triệt để - chi tiết + tiêu chí xong ở [`handover/20260822-03`](handover/20260822-03_ke-hoach-khac-phuc-triet-de.md). Thứ tự: A2 → A1 → A3 → B1 → C1.**

- [x] **🟠 A2. npm audit non-breaking** - ✅ ĐIỀU TRA XONG 22/08 (phiên 17):
      **KHÔNG có bản vá non-breaking**. express@4.22.1 ghim `qs ~6.14.0`, loại trừ
      qs 6.15.2 vá lỗi ⇒ override bị npm từ chối. Lỗi qs (GHSA-q8mj-m7cp-5q26) ở
      `qs.stringify` mà mã ta KHÔNG dùng (grep sạch cả `qs.stringify` lẫn
      `encodeValuesOnly`) ⇒ **không với tới được**. 3 moderate này gộp vào B1
      (nâng express@5 cùng next@16). 4 high vẫn là sharp → B1.
- [x] **🔴 A1. SSRF `domainVerify` vá triệt để** - ✅ XONG 22/08 (phiên 17). Thay
      `fetch(redirect:'follow')` bằng `node:https` + `guardedLookup` (kiểm mọi IP,
      GHIM IP đã kiểm vào socket qua option `lookup` - đóng TOCTOU) + `safeGet`
      theo redirect THỦ CÔNG tối đa 3 chặng, chỉ https, mỗi chặng qua guardedLookup
      (đóng redirect-SSRF), từ chối hạ cấp http. Zero-dep (không undici). Test
      `domainVerify.test.ts` **30** (isPrivateAddress đủ dải metadata/loopback/
      CGNAT/IPv6-mapped · guardedLookup chặn nội bộ+đa-bản-ghi · safeGet chặn
      http-downgrade+vòng lặp). trust-service **87/87**; lint/prettier/typecheck
      sạch. CHƯA phát hành (chờ deploy backend Render - gộp với A3).
- [x] **🟠 A3. Rate limit content + storage QUA module dùng chung** - ✅ XONG
      22/08 (phiên 17). Trích `createRateLimit`+`callerIp` thành `@tsudev/ratelimit`
      (reference ở 3 tsconfig; Dockerfile đã COPY packages/). content+storage gắn
      limiter `/api` MIỄN TRỪ lưu lượng mang `x-internal-token` đúng (BFF không
      chuyển IP client xuống, giới hạn không miễn trừ sẽ gộp cả site một xô); chỉ
      lưu lượng trực tiếp bị giới hạn theo IP thật. Ngưỡng env-chỉnh-được: content
      300, storage 120/phút. trust **87** · content **46** · storage **15**; cổng
      chung sạch. CHƯA phát hành (Render tự dựng khi merge - xem phiếu 03 §3).
- [x] **🟡 B1. Đợt nâng cấp dependency major** - ✅ **XONG 27/08/2026 (phiên 29,
      nhánh `feat/next16-b1`, **PR #86 ĐÃ MERGE 27/08, `main` = `381d98b`**, CI 7/7
      xanh cả ở PR lẫn ở `main`; còn bước deploy frontend Cloudflare).** Chặn cứng của phiên 19 đã mở:
      `@opennextjs/cloudflare@1.20.3` (26/08) khai peer `next: '>=15.5.24 <16 || >=16.3.3'` -
      **khoảng trống `<16` chính là vùng phiên 19 đã thử** (16.2.12, 16.3.2), và
      `next@16.3.3` nay đã có. Kết quả: `opennextjs-cloudflare build` **xanh**,
      `npm audit --omit=dev` **3 moderate + 4 high → 0**, e2e **20/20**, 702 test đơn
      vị xanh, cả năm cổng chung xanh. Bốn lời giải của phiên 19 áp đúng nguyên
      (webpack builder · dedup react 19 + Storybook 8 · next-auth một bản ở root ·
      không xoá lockfile). **Ba thứ phiên 19 chưa gặp** - chi tiết ở phiếu
      [`20260827-01`](handover/20260827-01_b1-next16.md):
      (a) 🔴 `apps/frontend-main/package-lock.json` là **hoá thạch từ commit đầu tiên**
      ghim `next@^13`; npm workspaces bỏ qua nó nên nó vô hại nhiều tháng, nhưng
      Turbopack VÀ opennextjs đều tìm gốc workspace bằng **lockfile gần nhất** ⇒ hai
      triệu chứng ngược chiều từ cùng một nguyên nhân. **55 lỗi esbuild của phiên 19
      cũng do đây** - tức chặn "upstream" một phần là lỗi của chính repo, và không
      cách nào tách ra trước khi 1.20.3 ra vì hai nguyên nhân cho cùng một thông báo.
      (b) 🔴 `jose`/`@panva/hkdf` khai `exports` CÓ ĐIỀU KIỆN: bộ dò của Next chạy
      dưới điều kiện `node` nên chỉ chép `dist/node`, còn esbuild của opennextjs gói
      dưới `workerd` nơi chỉ `dist/browser` hợp lệ ⇒ "Could not resolve jose" trong
      khi gói NẰM ĐÚNG CHỖ. Vá bằng `outputFileTracingIncludes`.
      (c) `middleware.ts` → `proxy.ts` (next@16 phế, next@17 bỏ hẳn); nội dung CSP
      không đổi một dòng, và đã chứng minh nó còn mắc vào bằng BA lớp - drift-guard
      của `csp.test.ts`, dòng `ƒ Proxy` + mất cảnh báo phế ở `next build`, và băm
      THEME_SCRIPT có mặt trong `.open-next/middleware/handler.mjs`.
      ⚠️ **express@5 vẫn KHÔNG làm**: `--omit=dev` đã về 0 nên nhánh qs không còn
      trên bề mặt production. 25 lỗ hổng còn lại đều là công cụ dev, không chạm runtime.
      ✅ **Đã vá lỗ hổng CI cùng đợt**: job "Build frontends" trước chỉ chạy
      `next build` nên cả hai bẫy trên VÔ HÌNH với CI (cây xanh 7/7 trong khi bản
      deploy được không dựng nổi). Nay chạy
      `npm --workspace apps/frontend-main exec -- opennextjs-cloudflare build`, lệnh
      này tự gọi `next build` rồi mới gói nên phủ cả hai mà không tốn thêm một lần
      dựng. Đã nghiệm thu đúng dạng lệnh đó từ gốc repo trên cây sạch, VÀ trên runner
      GitHub thật ở PR #86: job "Build frontends" 2m31s, log có "Generating bundle" +
      "Worker saved in `.open-next/worker.js`" ⇒ bước gói chạy thật chứ không lặng lẽ
      bỏ qua. Chi phí thêm khoảng 1 phút, vì lệnh này thay chỗ `next build` cũ.
- [ ] **⚪ C1. (tuỳ chọn) Siết CSP** (`frontend-web`) - bỏ style-src unsafe-inline +
      thu hẹp connect-src. **Đánh giá phiên 18: cả hai phần chỉ nghiệm thu được
      trên prod HTTPS** (bài học #2), style-src unsafe-inline "khó bỏ" (Next/Tailwind
      chèn style nội tuyến), connect-src cần đúng host R2 presign (ở secret). Ship
      mù = rủi ro vỡ style/upload IM LẶNG. Để lại như bước gated-prod của chủ dự án.
- [x] **⚪ Phase 0 (rẻ) - CODE XONG 22/08 (phiên 18).** Rà nốt 7/9 lỗi TS-migrate
      (#3-#9) bằng grep: TẤT CẢ đã vá (#3 basis enum, #4 certCard guard, #5/#6
      instanceof, #7 qStr+Array.isArray, #8 routeParam, #9 `|| 'Khác'`). Đóng memory
      `loi-that-typescript-bat-duoc` (giữ làm tham chiếu lịch sử). Mắt người:
      **đăng nhập GitHub thật ✅ chủ dự án xác nhận CHẠY trên prod (22/08, phiên 19)** - auto-link OAuth hoạt động. CÒN 1 mục: DevTools prod /admin,/login Console
      sạch dòng CSP vi phạm.

### Đã hoàn thành trước đợt này (giữ tham chiếu)

- [x] **🔴 BƯỚC 3: bấm nút "Hồi sinh việc đã dừng"** - ✅ chủ dự án đã bấm
      (21/08). Nghiệm thu `npm run newsroom:check`: AgentRun **220 → 224** (+4 lượt).
      Toà soạn chạy thật.

- [x] **🔴 GitHub Actions không chạy được - ĐÃ KHẮC PHỤC 21/08 (phiên 13).**
      Nguyên nhân: repo Private + GitHub Free 2.000 phút/tháng, tài khoản vướng
      thanh toán ⇒ mọi job fail 4s (không chạy dòng nào). **Cách sửa: chuyển repo
      `tsudev` sang PUBLIC** (Actions miễn phí không giới hạn phút cho repo công
      khai). Nghiệm thu: chạy lại run `32473196835` → 5/5 job **success** (Lint ·
      E2E smoke · Build frontends · Migrate & test · WASM). Trước khi Public đã
      quét secret cả tree lẫn 164 commit history: sạch (chi tiết phiếu phiên 13).

- [x] **🔴 GỘP PR #37** - ✅ chủ dự án đã MERGED (`a8cfde9`, 20/08). Render tự dựng lại backend.
- [x] **🟠 GỘP PR #38** - ✅ chủ dự án đã MERGED (`a8248a4`, 21/08). Local về
      `main`, nhánh đã xóa.
- [x] **🟠 Gửi hai gói đẩy ngược lên repo quy ước trung tâm** - ✅ 21/08 (phiên 13).
      Repo `tsudev-tsudev/tsudev-standards` đã tạo + bootstrap (10 file, `91038af`);
      hai gói mở thành Issue: [#1](https://github.com/tsudev-tsudev/tsudev-standards/issues/1)
      (token WCAG) · [#2](https://github.com/tsudev-tsudev/tsudev-standards/issues/2)
      (cấu trúc monorepo). Chờ QUYẾT ĐỊNH ở repo trung tâm.
- [x] **🟠 Xoay `NEWSROOM_TICK_TOKEN`** - ✅ HOÀN THÀNH 21/08 (phiên 12). Token cũ
      `mB50…` (lộ scrollback phiên 9) đã vô hiệu. Đổi đồng thời cả ba chỗ (Render
      `tsudev-backend`, Worker `tsudev-newsroom-cron`, backup). Nghiệm thu: curl
      Render 202, `newsroom:check` AgentRun 237 → 240. **Bài học**: base64 có `=`/`-`/`_`
      hay bị form web cắt khi dán → dùng `openssl rand -hex 32` (không ký tự đặc biệt).
- [x] **🟠 PHÁT HÀNH hệ AUTHOR/OWNER + đổi tên nhân sự** - ✅ HOÀN THÀNH 21/08
      (phiên 14), chủ dự án chạy. Migration `20260821200000_add_author_owner_roles`
      áp trên Neon (enum có AUTHOR/OWNER); `seed-newsroom.js` prod (4 agent đổi
      tên); SQL nâng `tsudev`→OWNER; frontend deploy Cloudflare
      (`/api/auth/providers` chỉ credentials+passkey); backend Render **Live**.
      **Hotfix kèm theo (PR #42, `e759dce`)**: nâng OWNER làm lộ regression -
      `auth-service requireAdmin` so `role === 'ADMIN'` bằng đúng nên OWNER bị 403
      ở mã mời Con dấu. Đã đổi sang `hasAtLeastRole`. CÒN LẠI: nghiệm thu RBAC
      bằng mắt (dưới đây).
- [x] **🟠 Hoàn thiện kiến trúc TÀI KHOẢN/ĐĂNG NHẬP - đợt 1: Xác minh email +
      Đổi email an toàn** - ✅ CODE-COMPLETE 21/08 (phiên 15). Chi tiết ở mục "Đã
      hoàn thành" dưới. Cổng chung sạch; auth 85 · content 44 · bundle 15. **ĐÃ
      PHÁT HÀNH prod 22/08** (xem record trên cùng mục Đã hoàn thành). Quyết định chủ dự án: **chặn mềm
      ân hạn 7 ngày**; sau ân hạn chưa xác minh thì chặn **đăng bài (AUTHOR ghi
      Post) + nâng vai trò tự phục vụ (mã mời)** - KHÔNG đụng Con dấu (giữ ngoài
      vùng trust-seal). Chuỗi: `@tsudev/types` (helper `emailUsable`, ân hạn 7d) →
      `packages/db` (enum `EMAIL_CHANGE` + cột `AuthToken.newEmail` + migration;
      seed `tsudev`→verified) → `auth-service` (`verify/resend`, `email/change`,
      `confirm-email-change` + cổng `emailUsable` ở `invite/redeem`) →
      `content-service` (cổng ở 3 route ghi Post) → frontend (profile: trạng thái/
      đếm ngược/gửi lại/đổi email; trang confirm; mở 2 proxy allowlist; accounts
      hiện ân hạn) → qa-test. Hạ tầng xác minh CƠ BẢN đã có sẵn (verify-email,
      AuthToken, mailer Resend) - đợt này BỔ SUNG chứ không dựng lại.
- [x] **🟠 Kiến trúc TÀI KHOẢN - đợt 2: Nhật ký bảo mật (audit log)** - ✅
      CODE-COMPLETE 21/08 (phiên 15). Chi tiết ở mục "Đã hoàn thành" dưới. Cổng
      chung sạch; auth **91** · bundle 15. **ĐÃ PHÁT HÀNH prod 22/08**. Quyết
      định chủ dự án: ghi ĐẦY ĐỦ (gồm IP + User-Agent), làm CẢ
      HAI bề mặt (user "Hoạt động gần đây" + console OWNER xuyên tài khoản). **Tách
      model `SecurityEvent` RIÊNG** (không đổ vào `TrustAuditLog` vì trust-service
      dùng nặng + console `/api/trust/admin/audit` sẽ ngập nếu chứa mọi lượt đăng
      nhập). Sự kiện admin/vai trò (invite/useradmin) giữ nguyên ở TrustAuditLog.
      Chuỗi: `packages/db` (model + migration) → `auth-service` (helper `logSecurity` + ghi ở các điểm: login, đăng ký, đổi/đặt lại mật khẩu, xác minh/đổi email,
      bật/tắt 2FA, thêm/xoá passkey; 2 endpoint đọc: own + OWNER) → frontend
      (/settings/security mục "Hoạt động gần đây" + trang /admin/security + proxy)
      → qa-test. Prune 90 ngày.
- [x] **🟡 Nghiệm thu RBAC bằng MẮT NGƯỜI trên prod** - ✅ chủ dự án xác nhận hoàn
      thiện (22/08, phiên 16). Chi tiết ma trận bên dưới giữ để tham chiếu.
      tsudev (OWNER) tạo tài
      khoản thử từng vai trò qua `/admin/accounts` (mật khẩu tự đặt, xoá sau),
      đối chiếu ma trận: OWNER=mọi thứ · ADMIN=admin nhưng KHÔNG accounts ·
      MODERATOR/AUTHOR/VIP=Con dấu, không admin · MEMBER=không gì. **KHÔNG** bơm
      tài khoản dev (alice/bob, mật khẩu `tsudev-dev-2026!`) vào prod. Kiểm tsudev
      cấp/thu hồi mã mời Con dấu chạy (hết 403 sau khi `e759dce` Live).
- [x] **⚪ Trình soạn/đăng bài cho AUTHOR** - ✅ CODE-COMPLETE 21/08 (phiên 15).
      content-service có `/api/author/posts` (list·create·get·patch·delete) gác
      `requireAuthor` (đọc DB, fail closed), SCOPE cứng `authorId === me`; proxy
      `/api/content/author/*` + prefix `/api/author` trong backend-bundle; trang
      `/author` (editor list+form). Test `author.test.ts` 11 + routing +1. Còn:
      **(a)** ✅ link "Viết bài"→`/author` ở header (SiteHeader NAV, gác
      `needsAuthor` = `hasAtLeastRole(role,'AUTHOR')`, ẩn với người chưa đủ quyền - giấu link, KHÔNG phải cổng; hiện cả nav desktop lẫn di động) - HOÀN THÀNH
      21/08 (phiên 15), **PR #45 merged** (`12c67a6`); **(b)** phát hành prod
      (deploy) - CHƯA; **(c)** e2e tuỳ chọn.
- [x] **🟡 Rà giao diện bằng MẮT NGƯỜI** - ✅ chủ dự án xác nhận hoàn thiện (22/08,
      phiên 16). Công cụ: `npm --workspace packages/ui run storybook`, nút **Giao
      diện** đổi ba chế độ trên thanh công cụ.

- [x] **QU-STD-1** ✅ XONG 26/08/2026 (phiên 28, nhánh `chore/qu-std-1-tokens`).
      Đã XOÁ `tokens/design-tokens.json` + `tokens/tokens.css` (bản sao cục bộ
      v1.0.0); `tokens/` nay chỉ còn `extensions.tsudev-web.json` - phần riêng của
      web. `scripts/sync-tokens.js` đọc bảng dùng chung THẲNG từ
      `.standards/tokens/design-tokens.json` rồi ghép khối riêng lên trên.
      **Đo trước/sau trên 180 biến CSS hiệu lực: 178 giống hệt** - khối ghi đè
      `text-muted`/`border-control` bị gỡ vì bảng chuẩn v2.8.0 đã mang đúng giá trị
      đó, nên không đổi một pixel nào. **Hai biến còn lại là một LỖI THẬT mà bản sao
      cục bộ đã che**: bản chuẩn v2.0.0 đổi tên `line-height.long-text` thành
      `long`, app viết `var(--lh-long)`, biến đó **không tồn tại** trong artifact
      sinh ra từ bản sao ⇒ mọi khối `.prose-tsu` (thân bài blog và tài liệu) và mọi
      `text-lg` rơi về `--lh-body` 1.55 thay vì 1.6. Không cổng nào đỏ, vì mỗi cổng
      chỉ đối chiếu bản sao với chính nó. Đó là lý do việc này đáng làm, không phải
      "repoint đường dẫn cho gọn". Cổng: tokens · topology · format · lint ·
      typecheck · check-standards · `sync-standards --check` XANH; packages/ui
      **199/199**, frontend-main **41/41** (thêm 1 test chặn dựng lại bản sao).
      _(mô tả cũ, giữ làm bối cảnh)_ Hiện có **17 file mã nguồn** đọc token cục bộ. ⚠️ **ĐÁNH GIÁ LẠI
      25/08 (phiên 24) - KHÔNG còn phá vỡ về MÀU**: `.standards/` v2.8.0 đã nhận
      đề xuất token, nên khối `color` chuẩn nay mang đúng giá trị mà
      `extensions.tsudev-web` đang ghi đè (`text-muted` `#52627A`/`#5E5646`/`#9BB0C9` + `border-control` `#74899F`/`#8E8064`/`#6E88AE`, `border-strong` giữ nguyên).
      Đo: `diff` khối `color` local vs `.standards/` chỉ lệch đúng `text-muted`
      (bản local là v1.0.0 cũ, bị extensions đè trong cùng scope `:root` nên
      **không** hiệu lực) và khoảng trắng trong `rgba()`. Việc còn lại là **cơ khí**
      (repoint 17 file + gỡ ghi đè dư thừa + `tokens:sync`), rủi ro thấp hơn nhãn
      cũ nhiều. Vẫn nên chụp lại ảnh giao diện để nghiệm thu.
- [x] **QU-STD-2** ✅ XONG 24/08 (phiên 23). Xóa 3 bản sao v1.0.0 đã lỗi thời
      (`.standards/` là v2.0.0): `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STRUCTURE.md`,
      `docs/templates/HANDOVER.md` (+ thư mục `docs/templates/` rỗng). Repoint 12 tham
      chiếu SỐNG sang `.standards/docs/…` (comment ở packages/ui, apps/frontend-main,
      scripts, tokens/design-tokens.json format-block, AGENTS.md §B, CHANGELOG,
      docs/{design-system,architecture}.md); `.prettierignore` bỏ 3 dòng chết. GIỮ hồ
      sơ đóng băng (logs/handover, HANDOFF/STATE lịch sử) + `structure-upstream-proposal.md`
      (nêu tên v1.0.0 làm chủ đề đề xuất). Cổng: tokens·topology·format XANH.
- [x] **QU-STD-3** ✅ XONG 26/08/2026 (phiên 28) - **rà xong, KHÔNG phải sửa gì.**
      Đây là việc ĐO, và số đo là: mọi vùng tương tác đã dùng `border-line-control`
      sẵn (`Button` secondary · `Input` · `Badge outline` · `RecordFooter` select và
      nút trang · `AccountFilters` · ô tìm kiếm và chip lọc ở `/search` ·
      `/author`). Tám chỗ còn dùng `border-line-strong` đều là ranh giới TRANG TRÍ,
      đúng vai trò mà chuẩn giữ lại cho nó: `SiteFooter` · `LegalDoc` ·
      `/trust/verify/[serial]` (kẻ ngang trên chân trang), `Avatar` (ring), `Card`
      (viền đậm lên khi hover), `TableOfContents` (gạch dọc khi hover), hai khối
      panel ở `/admin/trust` và `/admin/newsroom`. Việc này bị xếp phụ thuộc
      QU-STD-1 vì `border-control` "chưa tồn tại" - thực ra nó đã tồn tại qua khối
      `extensions` từ đợt vá tiếp cận phiên 13, và đợt đó đã đổi hết ngay lúc ấy.
      Nhãn phụ thuộc trong hàng đợi đã lỗi thời, không phải việc còn dở.
- [ ] **QU-STD-AUTH** Rà luồng đăng nhập theo `.standards/docs/AUTH_AND_ACCOUNT.md` mục 17. Repo này là **hạng A**. Trọng tâm: `tsudev.com` phải là IdP OIDC duy nhất (hiện NextAuth nối thẳng Google/GitHub vào frontend - đó chính là kiểu nối tài liệu mục 2 cấm), ba lối vào đúng thứ tự, và cơ chế Xác minh tài khoản ân hạn 7 ngày ở mục 8. Mọi hạn chế `MUST` thi hành ở tầng máy chủ.
- [x] **QU-STD-TABLE** ✅ XONG 25/08/2026 (đợt 1 phiên 24, đợt 2 phiên 25). Bộ
      chọn số bản ghi `10/20/50/100/200` cho MỌI bảng và mọi modal có bản ghi.
      Chuẩn: `.standards/docs/DATA_TABLE.md` mục 12.
      **ĐỢT 1 XONG 25/08 (phiên 24): nền tảng + bảng `/admin/accounts` trọn vẹn.**
      Làm đúng thứ tự CHANGELOG bắt buộc - **máy chủ trước, giao diện sau**. - **Nền tảng máy chủ** (`@tsudev/types`): `PAGE_SIZES` · `normalizePageSize`
      (quy về mốc gần nhất KHÔNG lớn hơn, không báo lỗi: 15→10, 99→50, 5000→200)
      · `parsePaging` (ra `skip`/`take` dùng thẳng cho Prisma) · `pageMeta`
      (`total_pages` tối thiểu 1, vì 0 làm giao diện hiện "trang 1 / 0"). - **Giới hạn tần suất mốc lớn** (`@tsudev/ratelimit.largePageRateLimit`):
      10 yêu cầu/phút/**tài khoản** cho `page_size >= 100`. Quy ước gọi đây là
      "cái giá của việc nâng trần lên 200 và là ĐIỀU KIỆN của việc nâng đó".
      Đếm theo TÀI KHOẢN chứ không IP (một văn phòng chung NAT sẽ chặn lẫn
      nhau), và CHỈ đếm khi thật sự xin mốc lớn - người lật trang ở mốc 10 cả
      ngày không được phép tự khoá mình ra khỏi mốc 200. `createRateLimit` nhận
      thêm `keyOf` + `when` để làm được điều đó. - **`useradmin/list`**: trước đây `take: 500` một phát, trả MẢNG THUẦN -
      vượt trần cứng 200 của quy ước và bắt trình duyệt dựng 500 dòng. Nay
      `{data, meta}` + phân trang. ⚠️ **PHÁ VỠ client cũ** nên trang đi cùng
      commit; `useradmin.test.ts` đã cập nhật và chính nó bắt được thay đổi này. - **Component dùng chung** `RecordFooter` + hook `usePageSize`
      (`@tsudev/ui`): chân vùng chia ba (trái bộ chọn · giữa tóm tắt · phải
      phân trang), tối đa 7 ô trang, số có dấu phân cách tiếng Việt, `aria-live`
      sau khi đổi, tiêu điểm ở lại bộ chọn, nhớ mốc theo TỪNG bảng bằng
      `tsudev.pagesize.<mã-bảng>` (bọc try/catch - `localStorage` ném lỗi thật
      trong cửa sổ ẩn danh), và `pageAfterResize` giữ nguyên bản ghi đầu đang
      nhìn thấy thay vì ném người dùng về trang 1. - **`/admin/accounts`**: URL mang `page`/`page_size`; vùng cuộn ngang có
      `tabindex`+nhãn (mục 7); khung xương đúng số dòng khi tải lại để bảng
      không co giãn. Tách cờ `booted` khỏi `loading` - dùng chung một cờ thì mỗi
      lần lật trang cả trang chớp một cái và tiêu điểm trên bộ chọn bị mất. - `.eslintrc.cjs` nới `jsx-a11y/no-noninteractive-tabindex` cho `role="region"`:
      quy ước BUỘC vùng cuộn ngang có `tabindex`, nên ở đây nó đúng chứ không
      phải sơ suất - nới một vai trò thay vì rải `eslint-disable` từng bảng.
      **ĐỢT 2 XONG 25/08 (phiên 25)**. Mười endpoint danh sách nay theo hình dạng
      chuẩn ở mục 8.2, gắn `largePageRateLimit`; bảy trang có `RecordFooter`:

      | Endpoint | Trần cũ | Trang dùng |
      | --- | --- | --- |
      | `identity/invite/list` | 100 | `/admin/trust` |
      | `identity/security/events` | 50 | `/settings/security` |
      | `identity/useradmin/security` | 200 | `/admin/security` |
      | `trust/admin/audit` | 100 | `/admin/trust` |
      | `trust/admin/certificates` | 200 | `/admin/trust` |
      | `trust/admin/applications` | **không có trần nào** | `/admin/trust` |
      | `admin/projects` | **không có trần nào** | `/admin/projects` |
      | `author/posts` | **không có trần nào** | `/author` |
      | `files` (storage) | 100 | - |
      | `posts/search` | page_size trần 100 → **200** | `/search` |

      Ba dòng "không có trần nào" là phát hiện của đợt này: chúng KHÔNG phải trần
      sai mà là **không có trần**, tức trần duy nhất là "hiện chưa nhiều bản ghi".
      Nợ khai `@tsudev/ratelimit` của `content-service`/`storage-service` đã trả
      (thêm vào `dependencies` + `references`); `storage-service` còn thiếu cả
      `@tsudev/types` nên khai luôn.

      🔑 **Bẫy đã chữa, đáng nhớ**: trang KHÔNG có `getServerSideProps` được Next
      tối ưu tĩnh, và trên trang đó `router.query` **rỗng ở lần dựng đầu**. Bản
      viết tay của đợt 1 (`/admin/accounts`) vì thế khởi tạo trang = 1, rồi effect
      ghi ngược lên URL **xoá `?page=3` của người dùng thành `?page=1`** - liên
      kết chia sẻ không phải "không chạy", nó bị chính trang đó huỷ khi vừa mở.
      Nay cả bảy trang dùng chung `apps/frontend-main/lib/useUrlPaging.ts`: chờ
      `router.isReady` → NHẬN giá trị từ URL → mới bật `ready`, và chỉ ghi ngược
      khi `ready`. `useUrlPagingSync` nhận CẢ DANH SÁCH bảng và ghi MỘT lần, vì
      nhiều effect cùng `router.replace` trong một lượt sẽ giẫm lên nhau (mỗi cái
      trải `router.query` cũ) - `/admin/trust` có bốn bảng nên dính ngay lần dựng
      đầu; ở đó tham số URL mang tiền tố (`queue_page`, `audit_page_size`…) còn
      tham số gửi lên máy chủ vẫn đúng tên chuẩn.

      **CỐ Ý ĐỂ NGOÀI**: `/admin/newsroom` là bảng kanban thời gian thực (poll 3
      giây, cột cắt ở 12 mục), không phải bảng bản ghi - phân trang ở đó là sai
      hình. Danh sách passkey ở `/settings/security` cũng để ngoài: nó vài mục cho
      mỗi người và endpoint không có trần thật nào để chạm.

- [x] **ACCOUNTS-ADMIN** (Pha 0-2 XONG 26/08/2026) Nâng `/admin/accounts` thành công cụ quản trị nhân sự
      đầy đủ: email nội bộ `@tsudev.com`, lọc theo phương pháp đăng nhập / thời
      gian / IP / quốc gia, và các thao tác vận hành hàng loạt. **Kế hoạch chốt
      25/08/2026 (phiên 25), chưa viết mã.**

  Hiện trạng đã ĐO (sự kiện, không phải phỏng đoán):

  - **Có sẵn, dùng được ngay**: `OAuthAccount.provider` (github/google) ⇒ lọc
    theo nền tảng đăng nhập khả thi mà không cần cột mới · `SecurityEvent.ip` +
    `userAgent` + `createdAt` ⇒ lọc theo IP/thời gian ·
    `WebAuthnCredential`/`TotpCredential` ⇒ trạng thái 2FA/passkey ·
    `User.passwordHash IS NULL` ⇒ tài khoản chỉ-OAuth.
  - **`SecurityEvent.ip` ghi ĐÚNG IP người dùng cuối** - đã lần chuỗi chuyển
    tiếp: BFF đọc `x-forwarded-for` (Cloudflare đặt) rồi chuyển tiếp, `callerIp`
    lấy phần tử đầu. Nền móng cho bộ lọc IP là thật.
  - 🔴 **KHÔNG có dữ liệu địa lý ở bất kỳ đâu** - lọc theo quốc gia cần nguồn mới.
  - 🔴 **Đăng nhập bằng OAuth KHÔNG để lại dấu vết nào.**
    `/api/identity/oauth/upsert` với tài khoản ĐÃ liên kết chạy
    `if (linked) return res.json(...)`: không `logSecurity('login')`, không ghi
    `lastLoginAt`. Mà `lastLoginAt` chỉ được ghi ở **một** chỗ duy nhất -
    `services/auth-service/src/throttle.ts:80`, trên đường mật khẩu. Hệ quả đo
    được: cột "Đăng nhập gần nhất" của `/admin/accounts` **vĩnh viễn là `-`**
    với mọi tài khoản chỉ dùng GitHub/Google, và `/settings/security` của họ
    trống. Đây là điều kiện TIÊN QUYẾT: không sửa thì mọi bộ lọc "phương pháp
    đăng nhập / thời gian / IP" đều mù đúng ở nhóm tài khoản mà yêu cầu nhắm tới.

  Kế hoạch bốn pha, làm đúng thứ tự:

  - **Pha 0 - nền móng dấu vết đăng nhập (ĐIỀU KIỆN TIÊN QUYẾT).** `data-schema`
    thêm `SecurityEvent.country` + ba cột phi chuẩn hoá trên `User`
    (`lastLoginIp`, `lastLoginCountry`, `lastLoginMethod`) để lọc bằng chỉ mục
    thay vì join lại sau mỗi dòng → `backend-api` ghi `logSecurity('login')` +
    `lastLoginAt` ở nhánh `linked` của `oauth/upsert` → `frontend-web` chuyển
    tiếp header → `qa-test` canh "một lần đăng nhập = đúng một sự kiện".
  - **Pha 1 - bộ lọc + bảng.** `useradmin/list` nhận `q`, `role[]`,
    `loginMethod[]`, `country[]`, `ip`, `status`, khoảng `createdAt` và
    `lastLoginAt`, kèm facet đếm như `/search` đã làm. Giao diện dùng lại
    `RecordFooter` + `useUrlPaging` (đã có), thêm chọn nhiều + thao tác hàng
    loạt (`RecordFooter` vốn đã có `selectedCount`/`onClearSelection`) và ngăn
    kéo chi tiết từng tài khoản.
  - **Pha 2 - email nội bộ qua Cloudflare Email Routing** (chủ dự án chọn bí
    danh chuyển tiếp, miễn phí, không giới hạn địa chỉ). Model `EmailAlias` là
    bản sao, **CF là nguồn sự thật**, có thao tác đối soát. Secret
    `CF_API_TOKEN` + `CF_ZONE_ID` đặt ở **Render, KHÔNG ở Worker**. Thiếu env ⇒
    tính năng tự tắt và nói rõ lý do, không nổ.
  - **Pha 3 - GeoLite2 cấp thành phố**: để ngỏ, làm khi thật sự cần. Chủ dự án
    chọn "CF ngay, GeoLite2 sau" nên Pha 0 không được khoá cửa này.

  🔑 Ba cái bẫy đã đo được, đừng dẫm vào:

  1. `apps/frontend-main/pages/api/auth/[...nextauth].ts:225` gọi `oauth/upsert`
     mà **KHÔNG chuyển tiếp `x-forwarded-for`** - khác hẳn đường mật khẩu, vốn
     có. Thêm log mà quên chỗ này ⇒ cột IP đầy **IP egress của Render** và trông
     y hệt dữ liệu thật. `CF-IPCountry` cũng phải chuyển tiếp ở đúng đây.
  2. Callback `signIn` của next-auth chỉ chạy **một lần mỗi lần đăng nhập**
     (làm mới token đi qua `jwt`), nên ghi log ở `oauth/upsert` không gây lũ sự
     kiện. Đã kiểm rồi, đừng kiểm lại.
  3. Proxy `pages/api/account/[...path].ts` **chặn đường dẫn quá 2 đoạn**
     (`parts.length > 2`), nên route email phải đặt tên hai đoạn (`alias/list`,
     `alias/create`…), không phải `useradmin/alias/create`. Và bề mặt useradmin
     khớp **BỐN chỗ** trong cùng một commit - xem `CLAUDE.md`.

  ⚠️ Chồng lấn nặng với **QU-STD-AUTH**. Chủ dự án chọn **làm song song, chấp
  nhận sửa lại** (25/08). Lưu ý cho người đọc sau: QU-STD-AUTH vẫn **đang chặn ở
  quyết định OIDC**, nên trên thực tế đây không phải hai luồng cùng chạy -
  ACCOUNTS-ADMIN chạy, OIDC nằm chờ.

- [x] **NEWSROOM-DOCS** ✅ XONG 26/08/2026 (phiên 25). Toà soạn Agent AI không đăng bài nào ở `/docs`.
      **Nguyên nhân đã tìm ra + kế hoạch chốt 25/08/2026 (phiên 25), chưa sửa.**

  Đo trên prod: `https://tsudev.com/docs` trả 200 nhưng chỉ có **2 tài liệu**, cả
  hai là `getting-started` + `api-reference` từ seed gốc - **0 bài do agent viết**.

  **Nguyên nhân KHÔNG nằm ở đường đăng bài.** `dispatcher.ts:524` đã có nhánh
  `draft.target === 'DOC'` gọi `prisma.doc.create(...)` đầy đủ, và `Doc` đã có sẵn
  `sourceDraftId` + `authoredByAgentId`. Chuỗi thật là `NewsroomSource.target` →
  `TopicIdea.target` (`dispatcher.ts:248,260`) → `ContentDraft.target` → đăng. Mà
  `seed-newsroom.js` khai **8 nguồn BLOG, 2 nguồn PROJECT, 0 nguồn DOC** ⇒ không (⚠️ đã sửa 26/08, nhưng xem 27/08: thêm nguồn CHƯA đủ - nó chưa từng được quét)
  bao giờ sinh ra đề tài DOC ⇒ **nhánh đăng DOC chưa từng chạy một lần nào**. Kênh
  DOC có tồn tại và `enabled` mặc định true (seed dòng 132) - nó chỉ không có gì
  để làm.

  Ba món phát hiện kèm:

  - `ContentDraft.publishedPostId` đang giữ **id của Doc** khi target=DOC
    (`dispatcher.ts:538`) - chạy được nhưng là mìn đặt sẵn cho người đọc sau.
  - `Doc` **không được đánh chỉ mục tìm kiếm**: `buildPostSearch` chỉ chạy cho
    `Post`, nên tài liệu do agent viết sẽ không hiện ở `/search`.
  - `GET /api/docs` (`content-service:351`) **không có trần nào** - sót lại sau
    QU-STD-TABLE vì `/docs` là trang công khai, không phải bảng.

  Kế hoạch: chủ dự án chọn **lấy đề tài từ chính repo/sản phẩm**, không phải RSS,
  vì tài liệu nói về tsudev chứ không phải tin tức bên ngoài. Năm bước:

  - **B0 (0 dòng mã, làm trước tiên)**: bơm 2-3 đề tài DOC qua route
    `POST /api/newsroom/admin/idea` vốn đã nhận `target=DOC`. Mục đích không phải
    "có bài" mà là **chứng minh nhánh đăng DOC chạy thật trên prod** trước khi xây
    gì lên trên nó - nó chưa từng chạy lần nào.
  - **B1**: `NewsroomSource.kind` thêm `'repo_docs'`. `kind` là String và
    `fetchSource(kind, url)` đã là bảng điều phối ⇒ **không cần migration**, chỉ
    thêm một nhánh. Nguồn đọc GitHub API của chính repo (đã Public từ 21/08/2026)
    - `docs/`, CHANGELOG, phát hành - rồi trả `RawItem[]` để Scout chọn. Toàn bộ
      đường ống còn lại dùng lại nguyên vẹn.
  - **B2**: Scout của kênh DOC phải nhận thêm **tiêu đề `Doc` ĐÃ ĐĂNG**, không chỉ
    `TopicIdea` chưa tiêu thụ như hiện nay - nếu không nó đề xuất lại thứ đã có.
    (`fingerprint` chỉ chặn trùng giữa các ý tưởng, không biết gì về `Doc`.)
  - **B3**: sửa ba món kèm ở trên, cộng `category`/`position` đang cắm cứng
    (`category: 'huong-dan'`, `position` mặc định 0 ⇒ mọi tài liệu agent dồn một
    rổ, cùng thứ tự, nên `/docs` sắp xếp tuỳ tiện).
  - **B4 - nghiệm thu**: test tích hợp lái một bản nháp DOC qua
    `onPublishRequested` rồi khẳng định có hàng `Doc` thật VÀ nó hiện ở
    `GET /api/docs`; trên prod thì **đọc PAYLOAD của `/api/docs`**, không `grep`
    chuỗi hiển thị (bài học phiên 24).

- [x] ✅ **BLOG-500 - ĐÓNG 26/08/2026 (phiên 26).** `/blog` và `/feed.xml` không
      hiện bài nào. **Nguyên văn ngoại lệ**:
      `The column User.lastLoginIp does not exist in the current database.`

  Migration `20260825165439_dau_vet_dang_nhap` (phiên 25) chưa chạy trên Neon
  prod; client đã sinh sẵn cứ SELECT ba cột đó. `prisma migrate deploy` KHÔNG tự
  chạy lúc boot - bước thủ công đó bị quên. **Tức lỗi DO phiên 25 gây ra**, trái
  với ghi chép ban đầu.

  **Cơ chế im lặng**: Prisma chỉ phát truy vấn `User` khi tập kết quả có ít nhất
  một `authorId` khác NULL. Ba bài SEED có tác giả, bài của Toà soạn AI thì
  không ⇒ trang nào chứa bài seed thì nổ, trang toàn bài agent thì xanh. `count`
  và facet (`select: { tags: true }`) không chạm `User` nên `meta.total` vẫn báo
  48 trong khi trang hiện 0 bài, và `lib/api.ts` nuốt lỗi thành `[]`.

  ⚠️ **Kết luận "ngưỡng là SỐ BẢN GHI trong một phản hồi" của phiên 25 là SAI** -
  hai công cụ đo tự sinh ra nó, giữ lại vì cả hai sẽ tái diễn:

  - `parsePaging` **kẹp `page_size` về mốc chuẩn** (10/20/50/100/200). `page_size`
    21/25/30 trả 200 với payload Y HỆT `page_size=20` - đó là 20 bản ghi, không
    phải 21-30.
  - Phép "lật bốn trang `page_size=10` đều 200" **dừng ở bản ghi 40** trong tập 48. `page_size=10&page=5` (bản ghi 41-48) trả 500. Bản ghi hỏng nằm đúng
    trong tám cái không được lật tới.
  - (lần thứ ba trong hai phiên) `grep -c` trên HTML nén một dòng báo `/blog` có
    "1 link bài" khi nó có 48. Đếm LƯỢT bằng `grep -o | wc -l`, đừng đếm DÒNG.

  **Nghiệm thu sau khi chủ dự án chạy `db:migrate`** (26/08, đo từ ngoài, đã phá
  cache) - sáu phép đo lật hết:

  | Phép đo                     | Trước              | Sau         |
  | --------------------------- | ------------------ | ----------- |
  | `/api/search page_size=50`  | 500                | 200         |
  | `page_size=10&page=5`       | 500                | 200         |
  | `tag=seo`                   | 500                | 200         |
  | `/blog/toi-uu-seo-nextjs`   | trang 404          | có `<h1>`   |
  | `/blog`                     | "Chưa có bài viết" | 48 link bài |
  | `/feed.xml` · `sitemap.xml` | 0 · 0              | 48 · 48     |

  3/48 bài có `author` khác null - đúng ba bài seed từng làm nổ truy vấn.

  **Chống tái phát, đã vào `main` (`4a739c3`, PR #80)**:
  `services/backend-bundle/src/migrationGate.ts` đối chiếu
  `packages/db/prisma/migrations/` với bảng `_prisma_migrations` trước khi
  `listen()`; thiếu một cái là log + `notify.alert` rồi `exit(1)`. Không kiểm
  được (DB ngủ, mạng chập) thì chỉ cảnh báo - "không biết" khác "biết là lệch".
  5 test ở `test/migrationGate.test.ts`.
  ⚠️ **Hệ quả: merge một PR có migration mà chưa chạy `db:migrate` trên prod ⇒
  Render autoDeploy làm SẬP CẢ SITE.** Thứ tự bắt buộc: migration TRƯỚC, merge
  SAU. Đã ghi vào `docs/deployment.md`.

- [x] ✅ **BLOG-500-AUTH - ĐÓNG 26/08/2026.** `packages/auth/src/index.ts:110` là
      `findUnique({ where: { username } })` KHÔNG có `select` ⇒ nó đi qua đúng
      đường đã nổ, nên trong ba ngày BLOG-500 sống thì phân quyền và đăng nhập
      nhiều khả năng cũng hỏng. Sau khi chạy migration, **chủ dự án đã đăng nhập
      thật và vào được `/admin`** - phép đo, không phải suy luận. Agent không có
      credentials nên việc này bắt buộc phải là mắt người.

- [x] **DOCS-SEARCH** ✅ CODE XONG 26/08/2026 (phiên 27, nhánh `feat/docs-search`,
      **PR #81 mở, CI 7/7 xanh, chưa merge - chờ chạy migration trên prod trước**).
      Hai commit: `74dfaa9` (mã) + `bec9d0b` (sổ sách). Đủ sáu phần đã nêu:
      2 cột + 2 index GIN trgm (migration `20260825230122_doc_search_index`),
      `buildDocSearch` ở `@tsudev/search` gắn vào đường ghi Doc DUY NHẤT của
      production (`newsroom-service/dispatcher.ts`), `search:reindex` nay phủ cả
      Post lẫn Doc, hợp đồng `/api/posts/search` đổi sang **hàng có `kind`** kèm
      hai trục lọc mới `type`/`category`, và `/search` dựng thẻ riêng cho tài liệu.
      Đo thật trên endpoint đã dựng: gõ **`tai lieu api`** (không dấu) ra
      `doc/api-reference` "Tài liệu API" - đúng triệu chứng việc này ra đời để
      chấm dứt. Ba điều đáng nhớ ghi ở mục "Đã hoàn thành" bên dưới.

- [ ] **QU-STD-4** Chuyển `NEXT_PUBLIC_MAIN_URL` ra khỏi `apps/frontend-main/.env.production` (dùng ở 18 chỗ gồm `scripts/deploy-frontend.js`, `render.yaml`, `config/topology.json`), rồi xóa dòng miễn trừ trong `.standards-allow`. Miễn trừ **hết hạn 31/12/2026**.

## Đang thực hiện

| Task      | Agent | Bắt đầu |
| --------- | ----- | ------- |
| _(trống)_ |       |         |

## Đã hoàn thành (mới nhất trên cùng)

- 27/08/2026 - **Cổng canh kênh toà soạn im lặng** (phiên 29, nhánh
  `feat/cong-canh-kenh-toa-soan`, KHÔNG migration). Chi tiết ở phiếu
  [`20260827-03`](handover/20260827-03_cong-canh-kenh.md). Ba điều đáng nhớ:
  (a) **Một cổng kêu oan là một cổng chết mà vẫn còn chạy.** Bản đầu bắt mọi trục
  trặc nguồn thành ĐỎ; chạy thử trên prod thì nó đỏ vì Genk ngủ 8 ngày TRONG KHI
  BLOG vẫn đăng 2 bài/ngày. Sửa thành: trượt vì KẾT QUẢ, trục trặc nguồn chỉ giải
  thích TẠI SAO.
  (b) **Ân hạn 6 GIỜ chứ không phải ngày.** Sự cố thật lộ ra khi nguồn mới được
  20 giờ; ân hạn theo ngày thì cổng im suốt tuần đầu và sự cố sống y như cũ.
  (c) **Hai ca "không có nguồn" ngược nghĩa nhau**: chưa từng ra bài = cố ý để
  trống (kênh PROJECT); TỪNG ra bài rồi mất nguồn = hồi quy. Gộp làm một là bỏ lọt
  đúng thứ cổng sinh ra để bắt.
  Logic tách thành hàm THUẦN nên 18 test dựng thẳng ca biên không cần database;
  bốn ca dựng lại đúng số đo production. newsroom 86 → 107 test.
- 27/08/2026 - **Toà soạn bỏ đói kênh DOC; nguồn kênh PROJECT gán sai** (phiên 29,
  nhánh `fix/toa-soan-bo-doi-kenh-doc`, KHÔNG migration). Chi tiết ở phiếu
  [`20260827-02`](handover/20260827-02_bo-doi-kenh-doc.md). Ba điều đáng nhớ:
  (a) **Van toàn cục trên hàng đợi NHIỀU KÊNH luôn bỏ đói kênh chậm.** Van tự nó
  đúng và sinh ra từ một số đo thật; sai lầm là đếm một con số chung. Nay đếm theo
  từng kênh (`IDEA_QUEUE_CAP_PER_TARGET`).
  (b) **`nulls: 'first'` không phải trang trí.** Postgres xếp NULL ở CUỐI khi sắp
  tăng dần, nên nguồn CHƯA TỪNG quét lại xuống cuối hàng - đúng cơ chế đã giết
  kênh DOC. Đối chứng: Tuổi Trẻ và Genk (cùng là BLOG) cũng kẹt 8 ngày, nên đây
  không phải chuyện riêng của DOC.
  (c) **Thêm nguồn CHƯA đủ.** Phiên 25 thêm nguồn DOC và coi việc đã xong; nguồn
  tồn tại trên prod suốt từ 26/08 với `lastScanAt` NULL. "Đã cấu hình" không đồng
  nghĩa "đã chạy" - phải đo `lastScanAt`, giống họ "mã 200 không chứng minh trang
  có nội dung".
  Bản vá được chứng minh bằng **ba phép đột biến**: gỡ `nulls:'first'`, làm phép
  lọc thành no-op, hoặc lặp lại trên danh sách thô - mỗi cái đều làm đỏ đúng một
  test. newsroom 73 → 81 test.
- 27/08/2026 - **B1: next@16.3.3, bề mặt production hết CVE** (phiên 29, nhánh
  `feat/next16-b1`, **PR #86 ĐÃ MERGE - `main` = `381d98b`**, KHÔNG migration). Chi tiết ở mục B1 trong hàng đợi và phiếu
  [`20260827-01`](handover/20260827-01_b1-next16.md). Ba điều đáng nhớ:
  (a) **Một lockfile thừa đủ để làm hỏng bản dựng deploy, và im lặng nhiều tháng.**
  `apps/frontend-main/package-lock.json` vào repo từ commit đầu tiên, ghim `next@^13`,
  không ai đọc - cho tới khi next@16 khiến Turbopack và opennextjs cùng dùng "lockfile
  gần nhất" để tìm gốc workspace. Nghi ngờ upstream trước, nghi repo sau - lần này
  nghi sai chiều mất một phiên rưỡi.
  (b) **`npm run build` xanh KHÔNG chứng minh deploy được.** Cả hai lỗi chặn của đợt
  này đều đi qua `next build` sạch sẽ và chỉ chết ở `opennextjs-cloudflare build` -
  bước CI **không** chạy. Cùng họ với "mã 200 không chứng minh trang có nội dung".
  (c) 🟠 **e2e đang ĐỎ SẴN trên `main`, do PR #85 chứ không do đợt này.** Ô tìm kiếm
  ở header nay là `<form>` thật nên mang nút gửi `sr-only` đứng TRƯỚC nút của trang;
  `page.click('button[type="submit"]')` trần khớp 2 phần tử và Playwright bấm nhầm
  nút bị icon che ⇒ 7/20 treo 60s. Đã neo selector vào biểu mẫu đăng nhập. **Đáng
  hỏi lại: PR #85 merge khi job E2E đỏ, hay job đó không chạy?**
- 26/08/2026 - **DOCS-SEARCH: tài liệu vào chỉ mục tìm kiếm** (phiên 27, nhánh
  `feat/docs-search`, **PR #81 - CI 7/7 xanh, chưa merge**). Chi tiết ở mục
  DOCS-SEARCH trong hàng đợi. Năm điều đáng nhớ:
  (a) **Bản đầu tính chỉ mục ngay trong `packages/db/prisma/seed.js` và đó là
  bẫy**: `@tsudev/search` chỉ có `dist/` sau `build:services`, mà `dev:full` chạy
  `db:seed` TRƯỚC bước đó ⇒ lần dựng máy đầu tiên sẽ chết. Đã hoàn nguyên; seed
  cũng không lập chỉ mục Post từ trước, nên đường chuẩn cho dữ liệu seed là
  `search:reindex`, không phải seed.
  (b) **Xếp hạng Doc CỐ Ý không đọc `searchBodyNorm`.** Cột đó lớn ngang cả bài mà
  tập ứng viên tới 500 hàng. Vì `WHERE` đã lọc "khớp tiêu đề HOẶC khớp thân bài",
  không khớp tiêu đề tức là khớp thân bài - suy ra được, không phải kéo về. Cùng
  lý do, `contentMd` chỉ nạp cho đúng các hàng LÊN TRANG để dựng đoạn trích.
  (c) **Phân trang theo NGÀY nay CHÍNH XÁC ở mọi trang, kể cả khi trộn hai nguồn**:
  để lấy trang P mốc S chỉ cần P\*S hàng đầu của MỖI nguồn, nên nhánh này không cần
  trần. Trần 500 chỉ còn ở nhánh xếp hạng theo độ liên quan (phải chấm điểm cả tập)

  - đúng như trước, không phải hồi quy mới.
    (d) **Thẻ là trục của bài viết, chuyên mục là trục của tài liệu.** Lọc AND giữa
    các nhóm ⇒ chọn `tag` thì tài liệu rơi khỏi phạm vi và ngược lại. Máy chủ thi
    hành; giao diện ẩn luôn ô chip không áp dụng được, để người dùng không tự đưa
    mình vào tổ hợp cho ra 0 kết quả.
    (e) **Byte NUL THẬT trong nguồn làm `git diff` báo file là NHỊ PHÂN** -
    `search.tsx` đã dính một lần, ở dấu tách của `resetKey` vốn phải là DÃY THOÁT.
    Cả trang thành không rà soát được, trong khi prettier, eslint và typecheck đều
    XANH. Dấu hiệu nhận ra: `file <đường dẫn>` in `data` thay vì `JavaScript
source`. Đã sửa trước khi commit; nó tái diễn ngay trong phiếu bàn giao nên
    đáng ghi lại.

- 26/08/2026 - **ACCOUNTS-ADMIN Pha 0-2** (phiên 25). **Pha 0**: `oauth/upsert`
  nay ghi `login` + `lastLoginAt` ở CẢ BỐN nhánh (trước đó nhánh "đã liên kết"
  không ghi gì, nên cột "Đăng nhập gần nhất" vĩnh viễn trống với tài khoản chỉ
  dùng GitHub/Google); ba đường đăng nhập gom về một hàm `recordLogin`; thêm
  `SecurityEvent.country` + `User.lastLogin{Ip,Country,Method}`; BFF chuyển tiếp
  `x-forwarded-for` + `CF-IPCountry`. **Pha 1**: `useradmin/list` nhận `q`,
  `role[]`, `loginMethods[]`, `country[]`, `ip` (khớp tiền tố), `status[]`, hai
  khoảng ngày, kèm facet đếm theo bộ lọc hiện tại và `total_unfiltered`; giao
  diện có thanh lọc, ba cột mới, chọn nhiều + thu hồi phiên hàng loạt. **Pha 2**:
  bí danh thư `*@tsudev.com` qua Cloudflare Email Routing (model `EmailAlias`,
  bốn route hai đoạn, thao tác đối soát ba chiều).
  Bốn điều đáng nhớ: (a) callback `signIn` của next-auth không có `req`, nên
  handler dựng lại bộ callback cho TỪNG request - nhét request vào biến cấp
  module sẽ trộn IP giữa những người đăng nhập cùng lúc; (b) `oauth/upsert`
  trước đó KHÔNG chuyển tiếp `x-forwarded-for`, nên thêm log mà quên chỗ đó là
  ghi IP egress của Render vào hồ sơ người dùng; (c) auth-service gắn `auth`
  theo TỪNG NHÁNH nên nhánh `alias` mới phải khai riêng - quên là OWNER cũng
  nhận 401; (d) bản đầu của bộ lọc quên `where` ở `findMany` trong khi `count`
  có - đúng cái bẫy mà chính chú thích trong hàm đó cảnh báo.
- 26/08/2026 - **VERIFY-CODE: xác minh tài khoản bằng mã số** (phiên 28, nhánh
  `feat/xac-minh-bang-ma`, **CÓ MIGRATION**). Đăng nhập Google/GitHub không còn
  được đánh dấu đã xác minh ngay; ai cũng đi qua cùng một cửa: bấm "Xác minh tài
  khoản" ở /settings/profile, nhận mã 6 số, gõ lại mã.
  (a) **Cờ `emailVerified` của bên thứ ba nói sai câu hỏi.** Nó nói NHÀ CUNG CẤP
  tin địa chỉ đó; nó không nói người vừa đăng nhập đọc được hộp thư đó NGAY BÂY
  GIỜ - mà "đọc được ngay bây giờ" mới là thứ mọi đường khôi phục tài khoản dựa
  vào. Không phải hàng rào chặn: `emailUsable()` vẫn cho ân hạn 7 ngày.
  (b) **BA lớp chặn, chặn ba thứ khác nhau.** Cooldown 60s chặn dội thư; trần
  5 lần/ngày chặn kiểu rải đều để lách cooldown; trần 5 lần GÕ SAI chặn DÒ mã -
  và đó là lớp duy nhất chặn được hướng không cần gửi thêm mã nào, kẻ tấn công
  chỉ gõ liên tục vào một mã đang sống. Mã 6 số chỉ có 10^6 khả năng.
  (c) 🔴 **Bắt được một lỗi tồn từ #81**: `Post` khai hai index GIN trgm trong
  `schema.prisma`, `Doc` thì KHÔNG. Prisma sinh migration bằng cách so schema với
  DB, nên index có trong DB mà không có trong schema bị coi là trôi lệch - và
  migration đầu tiên sinh ra sau đó **tự động kèm `DROP INDEX`** đúng hai index
  của DOCS-SEARCH. Nếu lọt: tìm kiếm tài liệu VẪN CHẠY, chỉ là quét toàn bảng,
  chậm dần theo dữ liệu, không gì báo lỗi. Đã khai bổ sung vào `Doc`.
  (d) Đếm trần ngày bằng `SecurityEvent` chứ không bảng riêng: sổ đó vốn đã là
  nhật ký bảo mật chính chủ đọc được ở /settings/security, nên mỗi lần gửi mã để
  lại dấu vết người dùng nhìn thấy - đúng thứ cần khi ai đó lạm dụng tài khoản họ.
- 26/08/2026 - **SEARCH-HEADER: một bộ tìm kiếm, một chỗ dùng** (phiên 28, nhánh
  `feat/search-o-header`). Ô "Tìm kiếm…" ở header trước đợt này là một `<input>`
  KHÔNG state, KHÔNG form, KHÔNG onSubmit - gõ rồi Enter thì không có gì xảy ra.
  Một ô trang trí đặt ở chỗ dễ thấy nhất của site, và **không cổng nào bắt được**
  vì một `<input>` không hành động thì cũng không lỗi. Đây là lớp hỏng chỉ MẮT
  NGƯỜI thấy, nên nay có test quét NGUỒN canh - cùng cách `themeTokens.test.ts`
  canh ba bản sao màu nền.
  (a) Ô header thành `<form method="get" action="/search">` THẬT. Không dựng lại
  logic tìm kiếm thứ hai: `/search` đã đọc `q`/`type`/`tag`/`category`/`sort` từ
  URL, nên gửi biểu mẫu là đủ. `packages/ui` cũng không phải phụ thuộc next/router,
  và biểu mẫu GET còn chạy khi JavaScript chưa kịp tải.
  (b) Thanh lọc theo thẻ rời `/blog` sang `/search`, nơi nó đứng cùng chuyên mục
  và loại nội dung trong một bộ facet. `/blog` giữ thẻ của TỪNG BÀI để nhận diện
  chủ đề - chúng không còn là bộ lọc.
  (c) `/blog?tag=x` **chuyển hướng** sang `/search?tag=x` chứ không bị bỏ. Liên
  kết cũ còn trong bookmark và trong lịch sử; bỏ nhánh này thì chúng lặng lẽ trả
  về trang KHÔNG lọc gì - sai kết quả mà không báo lỗi, tệ hơn 404.
  (d) Thêm mục "Tìm kiếm" vào menu di động: ô ở thanh trên chỉ hiện từ `xl`, mà
  đợt này vừa gỡ thanh thẻ khỏi `/blog` - không có mục đó thì máy điện thoại mất
  hẳn cả hai đường.
- 26/08/2026 - **Writer hỏng 80%: tài liệu dài không nằm được trong chuỗi JSON**
  (phiên 28, nhánh `fix/newsroom-writer-chan-doan`). Chi tiết ở phiếu `20260826-06`.
  (a) **Thứ chỉ ra thủ phạm là phép đếm theo VAI, không phải nhật ký.** Trong nhật
  ký sự kiện, "thỉnh thoảng lỗi" và "hỏng hệ thống" hiện ra giống hệt nhau. Đếm
  `AgentRun` theo `action` thì tương quan lộ ngay: `write` 80%, `seo` 0%, và `write`
  là vai duy nhất trả về một tài liệu dài.
  (b) **Dấu nháy kép mới là thủ phạm, không phải cắt cụt.** Bài kỹ thuật tiếng Việt
  đầy dấu nháy - lời dẫn, tên riêng, mẫu mã nguồn - và mỗi cái không thoát đóng
  chuỗi sớm, làm mất TRỌN VẸN bài chứ không hỏng một trường. Bản vá
  `escapeRawControlChars` của đợt trước đúng cho triệu chứng nó gặp; cùng thiết kế
  đó còn sinh ra hai lớp lỗi nữa.
  (c) **Một thông điệp lỗi gộp nhiều nguyên nhân tệ hơn không có thông điệp**, vì
  nó tạo cảm giác đã biết. 16 dòng `event.failed` giống hệt nhau nói được đúng một
  điều là "có hỏng".
- 26/08/2026 - **Toà soạn im lặng: ba lỗi cùng một họ** (phiên 28, nhánh
  `fix/newsroom-duyet-dang`). Chi tiết + số đo ở phiếu `20260826-05`. Điều đáng
  nhớ nhất không phải ba bản vá mà là **họ** của chúng: cả ba đều là một nhánh
  trả về sớm mà không ghi lại gì.
  (a) `tick()` thoát ở dòng đầu khi `NEWSROOM_ENABLED` chưa bật - TRƯỚC mọi lệnh
  ghi nhật ký ⇒ toà soạn tắt mà không sự kiện nào chứng kiến. Chính sự vắng mặt
  tuyệt đối đó lại là bằng chứng khép kín, vì mọi đường thoát KHÁC đều để lại dấu.
  (b) `reclaimStale` giết sự kiện kẹt CLAIMED mà không emit `event.dead` ⇒
  `reviveQuotaCasualties` không bao giờ khớp được chúng ⇒ nút "Hồi sinh" trả 0
  vĩnh viễn. Kẹt CLAIMED chính là thứ Render restart gây ra, tức lớp phổ biến nhất.
  (c) `act()` ở dashboard vứt phản hồi đi ⇒ 401, 404, 500 và `{revived:0}` trông
  y hệt thành công. Cùng họ §0.7 "mã 200 không chứng minh trang có nội dung",
  nặng hơn một bậc.
  **Im lặng không phải trạng thái trung tính - nó là trạng thái sai khó phát hiện
  nhất.** Kèm theo: `render.yaml` khai `value:` literal cho một công tắc vận hành
  là tự cài bẫy ghi đè; `sync: false` giữ nguyên mặc định an toàn mà bỏ được vế đó.
- 26/08/2026 - **QU-STD-1 + QU-STD-3: gỡ bản sao token cục bộ** (phiên 28, nhánh
  `chore/qu-std-1-tokens`, **PR #82 - CI 7/7 xanh, chưa merge**, chờ mắt người).
  Chi tiết + số đo ở hai mục
  tương ứng trong hàng đợi. Ba điều đáng nhớ:
  (a) **Một bản sao "chỉ để tiện" trôi lệch được cả một phiên bản major mà không
  cổng nào bắt.** `tokens:check` đối chiếu bản sao với chính nó; `check-standards`
  chỉ soi `.standards/`. Cả hai xanh trong khi bản sao ở v1.0.0 còn bản chuẩn đã ở
  v2.0.0. Cùng họ với bài học "công cụ ĐO có thể sai" ở `HANDOFF.md` §0.7, khác ở
  chỗ công cụ đo ở đây hoàn toàn đúng - nó chỉ được chĩa vào nhầm thứ.
  (b) **Triệu chứng của lỗi đó là chữ, không phải mã màu.** `var(--lh-long)` trỏ
  vào một biến không tồn tại nên khai báo bị bỏ và `line-height` rơi về giá trị kế
  thừa - không lệch đủ nhiều để ai nhìn ra, không có gì đỏ lên. Phiên này đã quét
  NGUỒN một lần (mọi `var(--x)` không có giá trị dự phòng phải được khai ở
  `packages/ui/src/tokens.css` hoặc `globals.css`) và kết quả sạch sau khi vá; nên
  cân nhắc đưa hẳn phép quét đó vào CI ở đợt sau - nó rẻ và bắt đúng lớp lỗi này.
  (c) `.standards/tokens/design-tokens.json` tự khai "khối `extensions.*` riêng của
  từng repo con KHÔNG nằm ở đây", tức đường đi này là thứ bộ quy ước đã tính trước,
  không phải cách lách.
- 26/08/2026 - **NEWSROOM-DOCS** (phiên 25). Nguyên nhân: `seed-newsroom.js`
  không có nguồn nào `target: 'DOC'`, nên nhánh đăng DOC (vốn đã đầy đủ trong
  `dispatcher.ts`) **chưa từng chạy lần nào**. Đã thêm nguồn `kind: 'repo_docs'`
  đọc GitHub API của chính repo (`docs/` + commit `feat`) - đo thật: 19 đề tài;
  Scout của kênh DOC nay nhận thêm tiêu đề `Doc` đã đăng để không viết lại thứ
  đã có; `position` nối vào cuối chuyên mục thay vì để mọi tài liệu cùng khoá
  sắp xếp; `publishedPostId` đổi tên trường thành `publishedRefId` (giữ nguyên
  tên cột bằng `@map` - đổi tên cột thật sẽ thành DROP + ADD và mất dữ liệu);
  `GET /api/docs` có trần. **Test newsroom-service trước đó KHÔNG nằm trong CI**

  - đã đưa vào, cùng lúc với test đầu tiên của toà soạn chạm DB thật.

- 25/08/2026 - **QU-STD-TABLE đợt 2: mười endpoint + bảy trang** (phiên 25).
  Chi tiết ở mục QU-STD-TABLE trong hàng đợi. Ba điểm đáng nhớ: (a) `router.query`
  rỗng ở lần dựng đầu trên trang tối ưu tĩnh làm trang **tự xoá `?page=` của chính
  liên kết chia sẻ** - đã chữa bằng `lib/useUrlPaging.ts` và sửa cả bản đợt 1;
  (b) ba endpoint hoá ra **không có trần nào**, không phải trần sai; (c) xoá CỨNG
  bảng `Project` bị chặn ở cấp database (trigger + `tsudev.allow_hard_delete`),
  nên test dọn dữ liệu phải đi qua đúng cửa thoát đó chứ không `deleteMany` được.
  Test mới: `trust-service/test/adminPagination.test.ts` ·
  `storage-service/test/filesPagination.test.ts` ·
  `content-service/test/adminProjectsPagination.test.ts`.
- 25/08/2026 - **Gộp PR #76** (QU-STD-TABLE đợt 1) vào `main` bằng rebase.
- 25/08/2026 - **QU-STD-TABLE đợt 1: nền tảng phân trang + `/admin/accounts`**
  (phiên 24, PR **#76** CI 7/7 xanh, **CHƯA merge**). Chi tiết ở mục QU-STD-TABLE
  trong hàng đợi. Điểm đáng nhớ: `useradmin/list` từng lấy `take: 500` một phát và
  trả **mảng thuần** - vượt trần cứng 200 của quy ước.
- 25/08/2026 - **QU-STD-BRAND: tài sản nhận diện + cổng kiểm** (phiên 24, PR #73
  `9ea5abe`). Bốn thứ thiếu đều hỏng IM LẶNG; nặng nhất là `apple-touch-icon` còn
  alpha nên **iOS tô nền đen** - lỗi đang chạy trên prod từ trước. Cổng kiểm mới
  `scripts/check-brand-assets.js` đã chứng minh bắt được lỗi bằng ba cách hỏng thật.
- 25/08/2026 - **Nâng bộ quy ước v3.0.0 → v3.1.1** (phiên 24, PR #75 `64ec7ca`;
  v3.0.0 do chủ dự án tự chạy ở PR #71). v3.1.x vá hai lỗ hổng của chính cơ chế
  đồng bộ (TS-16, TS-17) - xem mục QU-STD-V3.
- 25/08/2026 - **Đóng hai đề xuất đẩy ngược** (phiên 24, PR #70 `7c70096`).
  `.standards/` v2.8.0 đã nhận NGUYÊN VĂN cả hai; Issue #1/#2 ở `tsudev-standards`
  đã close. Dọn kèm 2 link CHẾT trong `docs/README.md` mà QU-STD-2 bỏ sót.
- 25/08/2026 - **PHÁT HÀNH frontend Cloudflare** (phiên 24, chủ dự án chạy lệnh,
  agent nghiệm thu). Version `2c9dd20c` ⇒ chương trình editor nâng cấp **LIVE đủ ba
  tầng**. Nghiệm thu prod xanh; tìm không dấu chạy thật (`bao mat` = `bảo mật` = 7).

- 25/08/2026 - **PHÁT HÀNH frontend Cloudflare - chương trình editor nâng cấp LIVE
  đủ ba tầng** (phiên 24, chủ dự án chạy lệnh, agent nghiệm thu). Version
  **`2c9dd20c`**; `.env.local` dời khỏi bản dựng rồi trả lại. Nghiệm thu XANH toàn
  bộ (bảng đầy đủ ở phiếu [`20260825-01`](handover/20260825-01_ket-phien-24.md) §7).
  Điểm đáng nhớ: **tìm không dấu chạy thật trên prod** - `bao mat` cho đúng 7 kết quả
  như `bảo mật`, `tuong tac` đúng 3 như `tương tác`. Hai mục **chưa nghiệm thu được vì
  chưa có dữ liệu** (references + ảnh bìa), không phải mã hỏng. **Bài học mới, đã ghi
  vào phiếu**: nghiệm thu tính năng mới trên prod phải đọc PAYLOAD (`__NEXT_DATA__`/
  API), đừng `grep` chuỗi hiển thị - phiên này grep "Nguồn tham khảo" trúng 2 bài
  nhưng đó là VĂN BẢN THÂN BÀI do agent AI viết, còn `references` thật là `[]`; và
  một script đo dò sai tên khoá JSON (`items` thay vì `data`) suýt kết luận "search
  hỏng". Cùng loại bài học §0.7 #4, sai được theo CẢ HAI chiều.
- 25/08/2026 - **Đóng hai đề xuất đẩy ngược lên repo quy ước trung tâm** (phiên 24,
  `docs-curator`). Đối chiếu `.standards/` **v2.8.0** (`bf4ea54`): **cả hai đề xuất
  đã được nhận NGUYÊN VĂN**. (1) Token - `text-muted` = `#52627A`/`#5E5646`/`#9BB0C9`
  (khớp bảng A), `border-control` mới = `#74899F`/`#8E8064`/`#6E88AE` (khớp bảng B),
  `border-strong` **giữ nguyên** mã cũ và `DESIGN_SYSTEM.md` §1 nay tách vai trò
  trang trí vs vùng tương tác + ngưỡng 3:1 (WCAG 1.4.11). (2) Cấu trúc -
  `PROJECT_STRUCTURE.md` tách **§1 Hình trạng A** / **§2 Hình trạng B - monorepo**,
  còn thêm bảng phân biệt `services/` gốc repo (tiến trình độc lập) vs `src/services/`
  trong app - đúng chỗ dễ nhầm nhất mà đề xuất gốc chưa nêu. **Issue #1 + #2 ở
  `tsudev-tsudev/tsudev-standards` đã CLOSE** kèm bảng đối chiếu. Hai file
  `docs/*-upstream-proposal.md` GIỮ LẠI làm hồ sơ đo, đổi header sang "ĐÃ ĐƯỢC NHẬN".
  **Phát hiện kèm theo, đổi bản chất QU-STD-1**: ghi đè cục bộ nay TRÙNG KHÍT chuẩn
  ⇒ di trú không đổi pixel (chi tiết ở mục QU-STD-1). **Sửa 2 link CHẾT**:
  `docs/README.md` còn trỏ `DESIGN_SYSTEM.md`/`PROJECT_STRUCTURE.md` đã bị QU-STD-2
  xoá (bỏ sót vì lần đó chỉ repoint tham chiếu dạng text) → trỏ `.standards/docs/…`;
  §"Hai tài liệu viết HOA" viết lại (còn nói v1.0.0 + như thể file nằm trong `docs/`).
  `docs/architecture.md` §Điểm lệch: mục cây thư mục **hết lệch**, rút xuống một dòng
  khai báo Hình trạng B. Quét lại toàn bộ link trong `docs/README.md`: **0 link chết**.
  Cổng: format·tokens·topology XANH; 0 em/en-dash. **CÒN NỢ** (vùng `design-system`,
  không tự vượt biên): `$accessibility_gap` trong `tokens/design-tokens.json` vẫn ghi
  "bảng `color` chuẩn v1.0.0 KHÔNG đạt" - nay lỗi thời, nên viết lại khi làm QU-STD-1.
  `CLAUDE.md` mục Tài liệu cũng mô tả hai file là "gói đề xuất gửi ngược lên trung
  tâm" - sửa vào CUỐI phiên theo quy ước không bust cache.
- 24/08/2026 - **PHÁT HÀNH chương trình editor nâng cấp (backend+DB) + gộp 2 PR**
  (phiên 23, chủ dự án trao quyền tự chạy release + cấp Neon creds). (1) **Migration
  prod**: `prisma migrate deploy 20260824043047` trên Neon qua DIRECT_URL (datasource
  KHÔNG có `directUrl`, pooler không giữ được advisory lock → phải dùng URL non-pooled);
  status cuối "Database schema is up to date!". Additive/tương thích ngược. (2) **Merge**:
  PR #68 (editor Pha 1-7, kèm fix `export {}` cho `authoringEnhancements.test.ts` - CI
  bắt lỗi TS2451 global-collision mà local jest giấu) + PR #69 (QU-STD-2) squash vào
  `main` (`7f3b622`/`24e7805`) → Render autoDeploy backend (render.yaml KHÔNG khai
  `autoDeploy` ⇒ mặc định true). (3) **Reindex**: `search:reindex` prod = 35 bài
  backfill `search*Norm` (chạy sau `db:generate`; pooler URL OK cho query app).
  (4) **Nghiệm thu prod XANH**: homepage 200 có nội dung · /blog bài thật · providers
  sạch. **CÒN LẠI**: deploy frontend Cloudflare (classifier chặn agent - chủ dự án tự
  chạy `node scripts/deploy-frontend.js deploy`). Chi tiết + runbook: handover
  [`20260824-02`](handover/20260824-02_ket-phien-23.md).
- 24/08/2026 - **QU-STD-2: dọn bản sao quy ước trùng `.standards/`** (phiên 23, chủ
  dự án trao quyền tự chọn+chạy tới hoàn thành). `docs/DESIGN_SYSTEM.md` +
  `docs/PROJECT_STRUCTURE.md` cục bộ là **v1.0.0 lỗi thời**, `.standards/docs/` đã là
  **v2.0.0** (thêm `border-control`, bảng tương phản, hình trạng monorepo B). Xóa 3
  file trùng + repoint 12 tham chiếu sống → `.standards/docs/…` (chỉ comment/text, 0
  rủi ro runtime; `tokens.css` sinh lại qua `tokens:sync` sau khi sửa template trong
  `sync-tokens.js`). Cổng XANH: tokens·topology·format (chỉ cảnh báo
  `.claude/settings.local.json` gitignored). **Phát hiện phụ**: hai đề xuất đẩy ngược
  (`docs/{token,structure}-upstream-proposal.md`) DƯỜNG NHƯ đã được nhận vào v2.0.0
  của `.standards/` (border-control + hình trạng B đã có) - việc rà/đóng chúng thuộc
  docs-curator, NGOÀI phạm vi QU-STD-2. **Chưa commit** (chờ chủ dự án). QU-STD-3 phụ
  thuộc QU-STD-1 (token `border-control` chưa tồn tại tới khi QU-STD-1 xong).
- 24/08/2026 - **Chương trình editor nâng cấp: HOÀN TẤT Pha 2-7** (phiên 22, chủ
  dự án trao quyền tự quyết chạy thẳng). Kết quả đầy đủ ở [`handover/20260824-01`](handover/20260824-01_pha1-editor-nang-cap.md)
  §6. Tóm tắt:
  - **Pha 2 backend** (content-service): `readPostBody` nhận publishedAt/references/
    coverImageUrl/metaDescription (URL http/https-only chống XSS); MỌI đường ghi Post
    gọi `buildPostSearch`; đọc công khai thêm cổng lịch `publishedAt<=now()` + xếp
    theo publishedAt; endpoint `GET /api/posts/search` (đặt TRƯỚC `:slug`) chuẩn §7:
    q không dấu qua cột norm + trigram, ranking §5, facet tag, trần page_size 100;
    `/api/posts?tag=` lọc tag; script `search:reindex`.
  - **Pha 3 editor** (`/author`): sửa mọi trường + chọn thời gian đăng (datetime-local)
    - lên lịch (badge) + nguồn tham khảo nhiều dòng + ảnh bìa + SEO + đếm từ
      (viWordCount) + nút Xem trước (renderMarkdown chống XSS).
  - **Pha 4 công khai + search UI**: blog/[slug] render vùng "Nguồn tham khảo"
    (rel=noopener) + ảnh bìa + OG metaDescription + tag chip bấm được; blog index lọc
    `?tag=` + thanh chip; trang `/search` tương tác (debounce 350ms, AbortController,
    min 2 ký tự, highlight ánh xạ ngược `findMatchRanges`, ARIA combobox/listbox,
    keyboard ↑↓↵Esc, facet, sort, URL state, SSR ban đầu) + proxy `/api/search`.
  - **Pha 5 media**: `lib/md` render `![](url)` → `<img>`, đuôi video → `<video>`
    (src qua whitelist, alt escape - md.test 15/15 giữ nguyên); editor có nút tải
    ảnh/video + ảnh bìa lên object storage; storage presign/upload trả thêm
    `publicUrl` (từ S3_PUBLIC_ENDPOINT+bucket+key).
  - **Pha 6 agent AI**: newsroom `dispatcher` gọi `buildPostSearch` + đặt publishedAt
    - tự chọn ảnh bìa `pickCoverImage` (Pexels free-key, no-op nếu chưa cấu hình
      `PEXELS_API_KEY`) + ghi công tác giả ảnh vào references.
  - **Pha 7 test**: `authoringEnhancements.test.ts` (14): unit @tsudev/search (đ/Đ,
    NFC=NFD, wordcount, buildPostSearch, findMatchRanges) + write mọi trường + lịch
    ẩn/hiện + references validate 400 + search min-2/facet/page_size-cap + IDOR nháp
    không lọt search. **Rerun-safe** (chạy 2 lần).
  - **Cổng XANH toàn bộ**: typecheck·lint·format·topology·tokens; content 60 ·
    storage 15 · newsroom 49 · bundle 15 · frontend 40. **CHƯA commit/phát hành.**
- 24/08/2026 - **Pha 1 chương trình editor nâng cấp: nền dữ liệu + module search**
  (phiên 21). Chủ dự án chốt: publishedAt riêng · toàn bộ tính năng pro (lịch,
  preview, ảnh bìa/SEO, media ảnh/video, agent AI chèn ảnh) · references
  {label,url} · search đầy đủ chuẩn GĐ1-3. **Migration
  `20260824043047_upgrade_post_publishing_search`** (áp local + backfill
  `publishedAt=createdAt`): Post thêm `publishedAt, references Json, coverImageUrl,
metaDescription, searchTitleNorm, searchBodyNorm`; index `[published,publishedAt]`
  - GIN `tags` + 2 GIN trigram (`pg_trgm`/`unaccent`) trên cột chuẩn hoá; drift
    check **No difference**. **Package mới `@tsudev/search`** (dual Node+Workers,
    0-dep): `viRemoveDiacritics`/`viNormalizeText` (xử lý đ/Đ, §3.2) ·`viWordCount`·
    `stripToPlainText`·`buildPostSearch` (tính sẵn 2 cột lúc ghi). Đăng ký ở
    tsconfig gốc + services. Cổng: typecheck·lint·format·topology **xanh**; smoke-test
    6/6 (đ/Đ, NFC=NFD, không dấu, wordcount, strip md). **Quyết định**: KHÔNG đổi
    `published` boolean → enum; lịch suy ra `published=true`+publishedAt tương lai.
    **Chưa commit, chưa phát hành.** Kế tiếp Pha 2 (backend-api): `readPostBody` mở
    rộng + `buildPostSearch` khi ghi + đường đọc lọc `publishedAt<=now()` + endpoint
    `/api/posts?q=&tag=&sort=&page=` chuẩn §7 + `search:reindex` backfill 2 cột cho
    bài cũ.
- 24/08/2026 - **Dọn nhánh stale + xác minh main xanh** (phiên 20, chủ dự án trao
  quyền tự quyết). B1 vẫn chặn (opennextjs vẫn 1.20.2). Xóa 4 nhánh merged
  (`feat/next16-upgrade`, `docs/oauth-live`, `fix/nut-hoi-sinh-viec-da-dung`,
  `refactor/giao-dien-quy-uoc-v1`); **2 nhánh còn cần `git branch -D`**
  (`docs/ket-phien-15`, `fix/phase-a-ssrf-ratelimit` - đã ở main, classifier chặn
  force-delete). Cổng chung XANH: lint·typecheck·topology·tokens (format chỉ cảnh
  báo `.claude/settings.local.json` gitignored). **typecheck từng đỏ** ở
  trust-service (`Prisma.SealApplicationWhereInput`/`TrustCertificate` không
  export) do Prisma client cũ sau đợt install nhánh next16 → `npm run db:generate`
  hết đỏ; main KHÔNG đỏ thật. Không sửa mã, không khóa. Phiếu
  [`20260822-07`](handover/20260822-07_ket-phien-20.md).
- 22/08/2026 - **Đăng nhập GitHub thật trên prod ✅** (phiên 19, chủ dự án xác
  nhận). Auto-link OAuth chạy đúng - đóng 1/2 mục mắt người Phase 0. Còn lại:
  DevTools prod Console sạch dòng CSP vi phạm.
- 22/08/2026 - **Xác nhận PR #60 (Phase A) MERGED + phát hành** (phiên 19). Đầu
  phiên phát hiện PR #60 đã được chủ dự án gộp vào `origin/main` (`f994ed4`,
  07:40Z, CI 6/6 xanh) - local `main` còn cũ ở #59, đã fetch xác nhận. A1 (SSRF
  domainVerify) + A2 (audit → B1) + A3 (rate limit content/storage qua
  `@tsudev/ratelimit`) chính thức phát hành; Render tự dựng backend-bundle.
  **Nghiệm thu nhẹ**: `/api/trust/verify/<rác>` trả **401 JSON sạch** (auth-gated,
  phản hồi bình thường, không sập) = backend live. Flood 429 KHÔNG chạy trên prod
  (không nện 300+ lượt) - để chủ dự án đo có kiểm soát khi cần. **Hàng đợi cạn
  việc agent**: B1 (đợt migration riêng), C1 (gated-prod), Phase 0 (2 mục mắt
  người) đều chờ chủ dự án. Không sửa file mã, không khóa.
- 22/08/2026 - **B1 next@16: làm tới cùng, CHẶN CỨNG upstream, REVERT** (phiên 19,
  nhánh `feat/next16-upgrade`). Chủ dự án yêu cầu "làm mọi task". Giải XONG 4/5
  blocker: (1) Turbopack→`next build --webpack` (opennextjs tự theo qua buildCommand);
  (2) React #31 /admin prerender→dedup MỘT react 19 toàn workspace (packages/ui
  18→19 + **Storybook 7→8.6.18** vì SB7 peer react^18 chặn; gỡ webpack alias cũ);
  (3) next-auth split SessionContext (useSession undefined khi prerender)→một bản
  next-auth ở root (thêm root devDep + peer ở packages/ui, KHÔNG dev-dep packages/ui);
  (4) npm 10.9.8 rớt dep khi `rm package-lock.json`→giữ lock main, install tăng dần
  - `npm dedupe`. `next build --webpack` XANH (CI "Build frontends" sẽ qua). **Blocker
    #5 CHẶN CỨNG**: `@opennextjs/cloudflare@1.20.2` (bản mới nhất, không canary) KHÔNG
    bundle được next@16 - `opennextjs-cloudflare build` chết 55 lỗi esbuild resolve
    next-server internals (`.open-next/.../next-server.js` → `./node-environment`,
    `../shared/lib/utils`…), cả next@16.2.12 lẫn 16.3.2. Prod = Workers qua opennextjs
    ⇒ không deploy được ⇒ **B1 bất khả cho tới khi opennextjs hỗ trợ next@16**. Đã
    REVERT sạch về next@15 (cây = main, chỉ log khác; lockfile khớp main). Lời giải
    4 blocker ghi memory `nang-cap-next16-express5` để lần sau khỏi dò lại. **C1 KHÔNG
    làm** (chỉ nghiệm thu prod HTTPS được, ship mù = hỏng im lặng - giữ nguyên quyết
    định phiên 18). Phiếu [`20260822-06`](handover/20260822-06_ket-phien-19.md).
- 22/08/2026 - **Phase 0 (code) + đo B1 + đóng gói Phase A** (phiên 18). **Phase 0**:
  rà 7/9 lỗi TS-migrate còn lại (#3-#9) bằng grep - tất cả đã vá; đóng memory
  `loi-that-typescript-bat-duoc`. **B1 đo-rồi-revert**: next@16.3.2 clear toàn bộ
  CVE high/critical prod (`audit --omit=dev` → 3 moderate qs non-reachable) NHƯNG
  migration breaking nhiều mặt (Turbopack default · React #31 dual-copy prerender ·
  Sentry edge · middleware→proxy) - không ship, revert sạch về next@15; ghi memory
  `nang-cap-next16-express5`. Sharp/qs đều không reachable prod ⇒ **prod không có
  CVE reachable**; B1 để đợt riêng, express@5 không đáng. **C1 hoãn** (chỉ nghiệm
  thu prod HTTPS được). **Phase A đóng gói thành PR** (chủ dự án cho phép push);
  cổng chung sạch, test trust 87 · content 46 · storage 15. Phiếu
  [`20260822-05`](handover/20260822-05_ket-phien-18.md).
- 22/08/2026 - **Phase A đợt khắc phục triệt để: SSRF + rate limit** (phiên 17).
  A1 vá SSRF `domainVerify` (guarded lookup ghim IP + redirect thủ công, đóng cả
  TOCTOU lẫn lỗ redirect-SSRF mới phát hiện; 30 test). A2 điều tra npm audit:
  không có bản vá non-breaking, dời sang B1. A3 trích `@tsudev/ratelimit` (module
  dùng chung, chủ dự án chốt) + gắn content/storage với mô hình miễn-trừ-token
  (BFF không forward IP client). Cổng chung sạch; trust 87 · content 46 ·
  storage 15. **CHƯA phát hành, CHƯA commit** (để chủ dự án review). Phiếu
  [`20260822-04`](handover/20260822-04_ket-phien-17.md) + [`20260822-03`](handover/20260822-03_ke-hoach-khac-phuc-triet-de.md).
- 22/08/2026 - **Sửa CSP runtime: chặn inline script trên /admin,/login** (phiên 16).
  Chủ dự án soi DevTools prod thấy CSP chặn inline script ở /admin,/login. **ĐO**:
  mỗi trang prod có script inline #2 `window.__CF$cv$params...` (nạp
  `/cdn-cgi/challenge-platform/scripts/jsd/main.js`) - **Cloudflare Bot Fight Mode
  "JavaScript Detections"** chèn ở TẦNG EDGE, tham số đổi mỗi request nên **hash
  không phủ được** (không có trên local/`next start` - chỉ hiện prod). **Fix: CSP
  băm + NONCE**, chuyển về `middleware.ts` (nonce per-request). Băm phủ THEME_SCRIPT
  (chạy cả trang tĩnh); nonce phủ JSD (CF tự đọc nonce từ CSP response header và gắn
  - xác nhận qua tài liệu CF). KHÔNG luồn nonce vào Next/\_document (script Next là
    self/external) → né lỗi prerender tĩnh. `next.config.js` bỏ CSP (giữ header tĩnh
    khác). Test `csp.test.ts` (7): hash khớp nguồn (drift-guard) · nonce đổi mỗi
    request · beacon · không unsafe-inline · dev không CSP · redirect không CSP.
    **ĐÃ PHÁT HÀNH prod** (PR #57, Version `19422ca7`). Nghiệm thu prod: header có
    hash+nonce+beacon, 0 unsafe-inline; và **script JSD của CF nay MANG `nonce` KHỚP
    nonce trong CSP header** (vd /admin `ksgSYI08…` = `<script nonce="ksgSYI08…">`) -
    chính script trước bị chặn nay được nonce hợp lệ phủ, đúng như tài liệu CF. Lỗi
    hết ở tầng HTML/header. CÒN LẠI (mắt người): DevTools prod /admin,/login Console
    phải sạch dòng CSP vi phạm.
- 22/08/2026 - **PHÁT HÀNH prod: ép CSP (băm) + en-dash - LIVE** (phiên 16). PR #55
  CI 6/6 xanh → merged vào `main` (`b785994`) → deploy Cloudflare qua
  `scripts/deploy-frontend.js` (**Version `e000fe9b`**, `.env.local` được dời khỏi
  build rồi trả lại). **Nghiệm thu đo HÀNH VI trên prod** (`/` và `/trust`): CSP
  header **ép thật** (không Report-Only) = `script-src 'self'
'sha256-y2cjX…ZdXg=' https://static.cloudflareinsights.com`, băm khớp nguồn,
  allowlist beacon CF, **0 unsafe-inline** trong script-src; `/api/auth/providers`
  = credentials·passkey·github·google (không rò dev); homepage 200; 0 em-dash trên
  mọi trang. Beacon CF không thấy qua curl là bình thường (CF chỉ chèn cho trình
  duyệt thật). **CÒN LẠI (mắt người)**: mở DevTools prod, Console phải KHÔNG có
  dòng CSP vi phạm nào - runtime thật trên HTTPS mà curl không đo được.
- 22/08/2026 - **Allowlist beacon Cloudflare Web Analytics vào CSP** (phiên 16).
  Chủ dự án soi DevTools prod thấy cảnh báo CSP với `static.cloudflareinsights.com`
  - beacon do CF chèn ở TẦNG EDGE (sau khi rời Worker) nên không có trong HTML mà
    `next build` local sinh ra, mọi test ở máy này mù với nó (đúng loại "lỗi chỉ
    sống trên prod/HTTPS"). Thêm host vào `script-src` (đường POST beacon đã nằm
    trong `connect-src https:`). Test canh allowlist này.
- 22/08/2026 - **G - ÉP CSP THẬT (hết Report-Only)** (phiên 16, vùng frontend-web).
  Chủ dự án cho phép khởi động. **Dùng BĂM SHA-256 của THEME_SCRIPT, KHÔNG dùng
  nonce** - xem Quyết định bên dưới vì sao đổi hướng giữa chừng. `next.config.js`:
  `themeScriptHash()` đọc THEME_SCRIPT từ `_document.tsx` (một nguồn, không
  hardcode) → `Content-Security-Policy` ép thật `script-src 'self' 'sha256-…'`
  (bỏ `'unsafe-inline'`), CHỈ ở production (dev bỏ qua để HMR sống - `headers()`
  hoá tĩnh lúc build nên NODE_ENV tự tách). Giữ `style-src 'unsafe-inline'`
  (Next/Tailwind) + `connect-src https:` (presign R2). middleware.ts và
  \_document.tsx GIỮ NGUYÊN (đã thử nonce rồi revert). Test `csp.test.ts` (4): gọi
  thẳng `next.config.headers()`, đối chứng băm độc lập, canh dev-không-CSP.
  **Nghiệm thu RUNTIME** (`next build && next start`): trang tĩnh (/signup) lẫn
  động (/blog,/login,/trust) đều enforcing + băm khớp header + 0 nonce + 0
  unsafe-inline + đúng 1 inline script (THEME_SCRIPT, khớp băm); HTML không có
  script cross-origin / inline handler / `javascript:` → không vi phạm nào. Cổng
  chung sạch; frontend-main jest **36**. CHƯA phát hành (chờ deploy Cloudflare).
- 22/08/2026 - **Nghiệm thu RBAC + rà giao diện Storybook** - ✅ chủ dự án xác nhận
  hoàn thiện (phiên 16). Gộp PR #3 `tsudev-standards` cũng đã MERGED.
- 22/08/2026 - **Thống nhất en-dash `-` → hyphen `-`** (phiên 16). Chủ dự án quyết
  thống nhất luôn. Chuyển en-dash (U+2013) trên **16 file** (hầu hết khoảng số:
  `đợt 1-5`, `:4001-:4005`, `3-32 ký tự`, `14-15px`, `4000-4003`). **GIỮ 4 chỗ cố
  ý** (trích ký tự `-` để dạy luật): `AGENTS.md:74`, `CLAUDE.md:168`,
  `STATE.md:113`, `handover/20260822-01:59`. **AGENTS.md chỉ sửa dòng 212 (Phần
  B, khoảng số), giữ dòng 74 Phần A.** `docs/DESIGN_SYSTEM.md` KHÔNG đụng - BẤT
  KHẢ XÂM PHẠM (repo trung tâm); 4 en-dash typography còn lại ở đó (`400-480px`,
  `14-15px`…) là việc của repo `tsudev-standards` (đưa vào PR #3 nếu chủ dự án
  muốn). Nghiệm thu: typecheck·lint·format(file đã sửa)·tokens·topology sạch.
  Migration không đụng (bất biến). CHƯA phát hành prod (thay đổi text/comment,
  không đổi hành vi runtime).
- 22/08/2026 - **PHÁT HÀNH: gạch ngang (#52) + OAuth link-fix (#51) LIVE** (phiên
  15). Deploy frontend Cloudflare (Version `ea433300`) từ `main` sau khi gộp #52;
  backend Render tự dựng từ #51/#52. **Deploy SẠCH, không còn config-drift** vì 4
  OAuth secret giờ là encrypted secret (tách khỏi config) - chứng minh: providers
  vẫn `credentials·passkey·github·google` sau deploy (plaintext var trước đây bị
  xoá mỗi lần deploy, encrypted thì sống sót). OAuth link-fix live (frontend
  `resolveOAuthEmail` qua GitHub `/user/emails`; backend auto-link theo email đã
  verified). CÒN LẠI cho chủ dự án: thử lại đăng nhập GitHub (giờ liên kết vào
  đúng tài khoản Google sẵn có); gộp PR #3 ở repo `tsudev-standards`.
- 22/08/2026 - **Thống nhất gạch ngang: em-dash `-` → hyphen `-` toàn repo** (phiên
  15, nhánh `chore/dash-hyphen`). Thay **374 em-dash** trên **29 file** (perl UTF-8
  `s/\x{2014}/-/g`). **NGOẠI LỆ bắt buộc**: `packages/db/prisma/migrations/**` giữ
  nguyên 2 em-dash trong comment SQL - migration BẤT BIẾN, đổi comment lệch checksum
  → prod không boot. tokens/ đổi được vì em-dash nằm ở comment/extensions, không
  phải khối `color` mà `tokens:check` so. En-dash `-` (17 file, hầu hết khoảng số
  đúng typography) CHƯA đụng - chờ chủ dự án quyết. **Quy ước mới** thêm vào
  `AGENTS.md` §6 + `CLAUDE.md` (Quy ước code): chỉ dùng `-`, không em-dash. Đồng
  bộ lên repo trung tâm `tsudev-standards` (bên dưới). Nghiệm thu: JSON hợp lệ ·
  typecheck · lint · format · tokens · topology sạch; ui 199.
- 22/08/2026 - **PHÁT HÀNH OAuth GitHub/Google - LIVE** (phiên 15). Chủ dự án đặt
  4 giá trị làm **encrypted secret** (`wrangler secret put`, không phải plaintext
  var) + xoá var plaintext. Frontend đã deploy code #49 (Version 18:57Z). **Nghiệm
  thu hành vi**: `/api/auth/providers` = credentials·passkey·**github·google**;
  POST signin/github → `github.com/login/oauth/authorize` (scope `read:user
user:email`, redirect_uri `https://tsudev.com/api/auth/callback/github`); POST
  signin/google → `accounts.google.com/o/oauth2/v2/auth` (scope `openid email
profile`); client_id nạp đúng, secret KHÔNG lộ trong URL/providers. Còn lại:
  một lần đăng nhập OAuth THẬT để chạy callback + oauth/upsert (mắt người).
- 22/08/2026 - **Đăng nhập OAuth GitHub/Google (E)** (phiên 15, nhánh
  `feat/oauth-login`). Provider + nút /login + thông điệp `OAuthAccountNotLinked`
  đã có sẵn; đợt này dựng MẮT XÍCH còn thiếu: liên kết tài khoản.
  - **auth-service** `POST /api/identity/oauth/upsert` (INTERNAL, không auth
    middleware - người dùng chưa có danh tính): khoá liên kết là
    `(provider, providerAccountId)` KHÔNG phải email (chống chiếm TK). Chưa liên
    kết + email trống ⇒ 409 `oauth_no_email`; email đã thuộc user khác ⇒ 409
    `email_taken` (không tự gộp); else tạo User MEMBER + OAuthAccount, username
    sinh tự động duy nhất, emailVerifiedAt nếu bên thứ ba đã verify. Chống đua
    P2002. Không dùng migration (model `OAuthAccount` có sẵn).
  - **NextAuth** callback `signIn`: OAuth → gọi oauth/upsert → ghi danh tính
    chính tắc (username/role/sessionVersion) vào `user` để `jwt` đọc; thất bại ⇒
    `/login?error=OAuthAccountNotLinked`. Credentials/passkey đi thẳng.
  - Test `oauthLink.test.ts` (5). Nghiệm thu: typecheck·lint·format·topology·
    tokens sạch; auth **108** · bundle 15. **CHƯA phát hành**: cần chủ dự án đặt
    `GITHUB_CLIENT_ID/SECRET` + `GOOGLE_CLIENT_ID/SECRET` làm **Worker secret**
    (Cloudflare, KHÔNG phải Render - NextAuth chạy ở Worker) rồi deploy frontend.
    Redirect URI: `https://tsudev.com/api/auth/callback/{github,google}`.
- 22/08/2026 - **PHÁT HÀNH prod toàn bộ kiến trúc tài khoản (đợt 1-5)** (phiên 15).
  Chủ dự án chạy `prisma migrate deploy` trên Neon (migration đợt 1-5) + đặt
  `RESEND_API_KEY` trên Render. Frontend deploy Cloudflare qua
  `scripts/deploy-frontend.js` (Version `e2f67e96`, `.env.local` được dời khỏi
  build); backend Render tự dựng lại từ merge #46/#47. **Nghiệm thu đo HÀNH VI**:
  `/api/auth/providers` chỉ credentials+passkey · www→apex 308 · backend-bundle
  `/health` ok · confirm-email-change (đợt1) token rác→400 · account/security/events
  (đợt2)→401 · security/revoke-all (đợt3)→401 · account/deactivate+delete (đợt4)→401
  · trang /confirm-email-change render 200 có nội dung. Tất cả 5 đợt LIVE. CÒN LẠI:
  E (OAuth) + G (nonce CSP) chờ chủ dự án; nghiệm thu RBAC/giao diện bằng mắt người.
- 22/08/2026 - **Củng cố tài khoản (đợt 3-5 kiến trúc tài khoản)** (phiên 15,
  nhánh `feat/account-hardening`). E (OAuth) BỎ QUA đợt này (cần chủ dự án tạo
  OAuth app + secret); G (ép CSP) GIỮ Report-Only theo quyết định - chỉ rà soát.
  - **Đợt 3 (B+C, `cbfa254`)**: `POST security/revoke-all` tự đăng xuất mọi thiết
    bị (nút ở /settings/security + update() giữ tab). Thư cảnh báo `securityAlertHtml`:
    đăng nhập thiết bị/vị trí LẠ (IP chưa từng thấy), đổi mật khẩu, tắt 2FA, gỡ
    passkey, đổi vai trò. Fire-and-forget. Test sessionRevoke (2).
  - **Đợt 4 (D, `7c96d61`)**: vòng đời tài khoản. `User.deactivatedAt` +
    `deletionScheduledAt` + migration. `account/deactivate` (mềm, đăng nhập lại
    khôi phục); `account/delete` (hẹn xoá 30 ngày, đăng nhập trong hạn huỷ, quá
    hạn purge + login 401; OWNER 403). `handleLifecycleOnLogin` ở cả 2 đường
    login. Frontend "Vùng nguy hiểm" + badge /admin/accounts. Test accountLifecycle (5).
  - **Đợt 5 (F, `0038efb`)**: chặn mật khẩu rò rỉ HIBP k-anonymity (chỉ gửi 5 ký
    tự đầu SHA-1), FAIL-OPEN, fetcher tiêm được, test env không gọi mạng. Chặn ở
    4 điểm ghi mật khẩu + thông điệp frontend. Test breachCheck (5).
  - **G - rà soát CSP**: đã Report-Only có chủ đích. Blocker để ép: `script-src
'unsafe-inline'` (THEME_SCRIPT ở \_document + bootstrap Next) cần nonce qua
    middleware; `style-src 'unsafe-inline'` (Next/Tailwind) khó bỏ; `connect-src
https:` rộng nhưng cần cho presign R2. Không flip - cần một đợt nonce riêng.
  - Nghiệm thu: typecheck·lint·format·topology·tokens sạch; auth **103** ·
    content 44 · bundle 15. **ĐÃ phát hành prod 22/08** (record trên cùng).
- 21/08/2026 - **Nhật ký bảo mật (đợt 2 kiến trúc tài khoản)** (phiên 15, chuỗi
  `data-schema`→`auth-service`→`frontend-web`). **Model `SecurityEvent` RIÊNG**
  (tách khỏi `TrustAuditLog` vì trust-service dùng nặng + console Con dấu sẽ ngập
  nếu chứa mọi lượt đăng nhập) + migration `20260821163458_add_security_event`.
  Ghi ĐẦY ĐỦ IP + User-Agent.
  - **auth-service**: helper `logSecurity` (fire-and-forget, prune 90 ngày ngay ở
    đường ghi - Render free không có cron thường trực). Điểm ghi: `login`
    (mật khẩu + passkey), `account_created`, `email_verified`, `password_change`,
    `password_reset`, `email_change_request`, `email_changed`, `totp_enabled`,
    `totp_disabled`, `passkey_added`, `passkey_removed`, `role_changed`,
    `sessions_revoked`. Hành động admin ghi vào timeline của TARGET, `byAdmin`+
    `actorName`. Hai endpoint đọc: `security/events` (own, 50) và
    `useradmin/security` (OWNER, 200, xuyên tài khoản, kèm username).
  - **frontend**: component dùng chung `SecurityEventList` (nhãn loại sự kiện +
    rút gọn UA→"Trình duyệt · OS"); `/settings/security` thêm mục "Hoạt động gần
    đây"; trang mới `/admin/security` (OWNER-gated, bám phản hồi 401/403) + thẻ ở
    `/admin`; mở proxy allowlist (`security/events`, `useradmin/security`).
  - **Test**: `securityLog.test.ts` (6) - ghi kèm IP · phạm vi đọc own vs OWNER ·
    người thường 403 · hành động admin vào timeline target. Nghiệm thu:
    typecheck·lint·format·topology·tokens sạch; auth **91/91**, bundle **15/15**.
    CHƯA phát hành prod.
- 21/08/2026 - **Xác minh email + Đổi email an toàn (đợt 1 kiến trúc tài khoản)**
  (phiên 15, chuỗi xuyên vùng một phiên điều phối). Hạ tầng xác minh CƠ BẢN đã có
  sẵn (register→verify-email, AuthToken, mailer Resend) - đợt này BỔ SUNG:
  - **Chặn MỀM ân hạn 7 ngày**: helper thuần `emailUsable`/`emailGraceRemainingMs`
    - `EMAIL_VERIFY_GRACE_DAYS=7` ở `@tsudev/types` (một nguồn, ba nơi dùng). Chưa
      xác minh + quá 7 ngày ⇒ chặn **đăng bài** (content-service `requireVerifiedAuthor`
      ở POST/PATCH/DELETE `/api/author/posts`; đọc list/get VẪN mở) và **nâng vai
      trò tự phục vụ** (auth-service cổng ở `invite/redeem`, TRƯỚC khi xét mã). KHÔNG
      đụng Con dấu (ngoài vùng trust-seal, theo quyết định).
  - **Gửi lại xác minh**: `POST /api/identity/verify/resend` (auth), no-op nếu đã
    xác minh, cooldown 60s chống dội thư.
  - **Đổi email hai bước "xác minh trước, thay sau"**: `email/change` (auth, đòi
    mật khẩu; địa chỉ đã có chủ ⇒ phản hồi giống nhau chống dò, không phát token)
    → token `EMAIL_CHANGE` mang `newEmail`, gửi thư tới địa chỉ MỚI →
    `confirm-email-change` (công khai, token) đổi email + set verified + **tăng
    sessionVersion** (đá phiên) + báo địa chỉ CŨ. Xử lý địa chỉ bị chiếm giữa
    chừng ⇒ 409.
  - **Data**: enum `AuthTokenPurpose.EMAIL_CHANGE` + cột `AuthToken.newEmail` +
    migration `20260821160912_add_email_change_token` (áp sạch local); seed
    `tsudev`(OWNER)→`emailVerifiedAt` (dứt điểm "chưa xác minh" ở /admin/accounts).
  - **Frontend**: `/settings/profile` thêm mục "Email và xác minh" (badge trạng
    thái + đếm ngược ân hạn + nút gửi lại + form đổi email); trang
    `/confirm-email-change`; mở proxy allowlist (`verify/resend`,`email/change` ở
    account; `confirm-email-change` ở identity); `/admin/accounts` hiện "còn ân
    hạn/quá hạn".
  - **Test**: auth `emailChange.test.ts` (11) + content `emailVerifyGate.test.ts`
    (7). Nghiệm thu: typecheck·lint·format·topology·tokens sạch; auth **85/85**,
    content **44/44**, bundle **15/15**. **ĐÃ phát hành prod 22/08** (record trên cùng).
- 21/08/2026 - **Link "Viết bài"→`/author` ở header** (phiên 15, vùng
  design-system). `SiteHeader` NAV thêm mục gác `needsAuthor`; điều kiện hiện =
  `hasAtLeastRole(session.role,'AUTHOR')` (mirror `useCanSeeTrust`) - giấu link
  cho người chưa đủ quyền, KHÔNG phải cổng (cổng thật là `requireAuthor` của
  content-service). Hiện ở cả nav desktop và di động (cùng mảng `nav`). Nghiệm
  thu: typecheck·lint·format·tokens sạch; `packages/ui` 199/199. Đóng mục (a) của
  editor AUTHOR. **PR #45 đã MERGED vào `main`** (`12c67a6`, commit `79f9ad3`);
  nhánh đã xóa. CHƯA deploy prod (mục (b)).
- 21/08/2026 - **Editor AUTHOR (đăng/sửa bài của chính mình)** (phiên 15). Chuỗi
  `backend-api`→`frontend-web` (kèm chạm `backend-bundle`/test). content-service:
  5 route `/api/author/posts` gác `requireAuthor` (`hasAtLeastRole(role,'AUTHOR')`,
  đọc DB fail closed), MỌI truy vấn kẹp `authorId === me.id` → AUTHOR/ADMIN/OWNER
  đi đường này chỉ đụng bài của chính mình; bài của người khác trả **404** (không
  lộ tồn tại). `authorId`/`authoredByAgentId` do PHIÊN quyết định, không đọc từ
  body (test canh cướp tác giả). slugify tiếng Việt (bỏ dấu, đ→d). Xoá MỀM. Prefix
  mới `/api/author` thêm vào bảng backend-bundle + proxy `ALLOWED` + routing test
  (bằng chứng thân-401 tới đúng content). Frontend trang `/author` (list+form,
  gating bám phản hồi 403 của backend, noindex). Nghiệm thu: typecheck·lint·format·
  topology·tokens sạch; content-service **37/37** (chạy 2 lần, rerun-safe);
  backend-bundle **15/15**. CHƯA phát hành; link header là handoff design-system.
- 21/08/2026 - **PHÁT HÀNH prod hệ AUTHOR/OWNER + hotfix OWNER≥ADMIN** (phiên 14).
  Chủ dự án chạy chuỗi prod: migrate Neon (enum AUTHOR/OWNER) · seed-newsroom
  (đổi tên 4 agent) · SQL nâng tsudev→OWNER · deploy Cloudflare · backend Render
  Live. **Hotfix PR #42 (`e759dce`)**: `auth-service requireAdmin` dùng
  `hasAtLeastRole` thay cho so `=== 'ADMIN'` bằng đúng (OWNER trên ADMIN từng bị
  403 ở mã mời Con dấu). Kèm 2 chỗ trust UI `alreadyIn` → `hasAtLeastRole(role,'VIP')`
  và test regression. Cả #40/#41/#42 CI xanh, main `e759dce` xanh.
- 21/08/2026 - **Hệ vai trò AUTHOR/OWNER + trang quản lý tài khoản** (phiên 14).
  Chuỗi xuyên vùng trọn gói: (data) `packages/types` thang role thêm AUTHOR (trên
  VIP) và OWNER (trần), `enum Role` + migration `20260821200000_add_author_owner_roles`
  (áp sạch trên PG, `ALTER TYPE ADD VALUE`), seed nâng `tsudev`→OWNER; (auth-service)
  6 endpoint `/api/identity/useradmin/*` gác `requireOwner` (đọc DB, fail closed):
  list·create·update·role·revoke·delete - **OWNER không bao giờ cấp được qua dữ
  liệu** (ASSIGNABLE_ROLES bỏ OWNER/GUEST), không tự-hạ/tự-xoá, không đụng OWNER
  khác, passwordHash không lộ; (frontend) trang `/admin/accounts` OWNER-gated +
  proxy `useradmin/*` + thẻ owner-only ở `/admin`. Test mới `useradmin.test.ts`
  **12/12** canh bất biến leo thang. Nghiệm thu: typecheck·lint·format sạch;
  auth-service **73/73**; bundle 14/14; migration áp + seed verify trên DB thật
  (4 agent đổi tên, tsudev=OWNER). **CHƯA phát hành** (xem ops bên dưới).
- 21/08/2026 - **Đổi tên 4 nhân sự Toà soạn** (phiên 14): scout-01 "Thợ săn tin",
  writer-01 "Biên tập viên", editor-01 "Tổng biên tập", seo-01 "Chuyên viên
  Marketing" (chỉ `displayName`; title/prompt giữ nguyên theo quyết định chủ dự
  án). Nguồn: `seed-newsroom.js`, lan sang DB qua upsert.update - đã verify local.
- 21/08/2026 - **Đính chính `CLAUDE.md` visibility** (phiên 14). Dòng bản đồ
  `private` → `Public (từ 21/08/2026)`; và dòng branch-protection: lý do cũ
  "(repo private)" nay sai - Public thì GitHub Free CHO phép branch protection,
  chỉ là chưa bật; ghi rõ đó là năng lực chưa dùng, `.husky/pre-push` vẫn là lớp
  chắn duy nhất. Đóng mục còn lại của phiếu 13 §2.
- 21/08/2026 - **Repo chuyển PUBLIC → CI hồi sinh** (phiên 13). Chủ dự án chạy
  `gh repo edit … --visibility public`; nghiệm thu `visibility=PUBLIC`. Chạy lại
  run `32473196835` → **5/5 job xanh** (billing-block đã thông vì repo công khai
  được Actions miễn phí không giới hạn). Trước khi Public: quét secret tree +
  164 commit history = sạch (chỉ mẫu/placeholder/fixture; `mB50…` là tiền tố
  token đã xoay). **Đã tạo repo quy ước trung tâm** `tsudev-tsudev/tsudev-standards`
  (Private - không chạy workflow nên 0 phút Actions, không chạm giới hạn).
  Bootstrap 10 file (`91038af`): AGENTS.md Phần A · DESIGN_SYSTEM · PROJECT_STRUCTURE
  · template HANDOVER · tokens.css + khối token dùng chung · hai proposal → Issue #1/#2.
- 21/08/2026 - **Gộp PR #38 + hồi sinh toà soạn** (phiên 12). Chủ dự án MERGED #38
  (`a8248a4`); local về `main`, xóa nhánh. Chủ dự án bấm "Hồi sinh việc đã dừng";
  `newsroom:check` xác nhận AgentRun **220 → 224** (+4). Soạn quy trình xoay
  `NEWSROOM_TICK_TOKEN` cho chủ dự án. Phiếu: `logs/handover/20260821-02`.
- 21/08/2026 - **Mở PR #38** cho `chore/storybook-chay-duoc` (phiên 11). #37 đã
  được chủ dự án gộp vào `main` (`a8cfde9`) nên diff của #38 sạch, chỉ còn
  Storybook + gỡ `@tsudev/utils` + hai gói đẩy ngược + docs. Cổng chung xanh
  (lint · typecheck · topology · tokens); MERGEABLE. Chờ chủ dự án bấm Merge.
- 20/08/2026 - **Storybook chạy được lần đầu**: hàng đợi ghi "thiếu
  devDependencies, `npm i` là xong" - đó mới là tầng thứ nhất trong **bốn** tầng
  hỏng, ba tầng còn lại không làm lệnh nào thất bại (glob extglob dùng dấu phẩy ⇒
  khớp 0/9 file · `@tsudev/types` CommonJS qua `/@fs` ⇒ mọi khung story rỗng ·
  `next-auth` đòi `process` + `SessionProvider`). Nghiệm thu **36/36 lượt**
  (12 story × 3 chế độ) vẽ ra nội dung, 0 lỗi console, 0 ảnh 404. Đóng luôn món
  nợ ghim `react@18` ở root.
- 20/08/2026 - **Gỡ `@tsudev/utils`** (một hàm, không nơi nào dùng) và dòng
  `references` của nó trong `tsconfig.json` gốc.
- 20/08/2026 - **Hai gói đẩy ngược lên repo quy ước trung tâm đã soạn xong**:
  `docs/token-upstream-proposal.md` · `docs/structure-upstream-proposal.md`.
  Điểm lệch cấu trúc ghi vào `docs/architecture.md` thay vì để im lặng.
- 20/08/2026 - **Sổ Neuron đếm ĐỦ cả khi lượt chạy hỏng**: chi phí nay ghi tại
  ranh giới nhà cung cấp vào sổ theo ngữ cảnh (`withCostLedger`, AsyncLocalStorage),
  `withRun()` đọc sổ ở **cả hai** nhánh try/catch. Đường trả chi phí cũ
  (`AgentCost` trong `agents.ts`) đã bỏ hẳn - một sổ, không phải hai.
  Canh bằng `services/newsroom-service/test/costLedger.test.ts` (7 test, đã kiểm
  chứng đỏ trên mã cũ). Newsroom 42 → **49 xanh**; bundle 14; format/lint/typecheck sạch.
- 20/08/2026 - **PHÁT HÀNH phiên 9**: PR #36 gộp vào `main` (`12987d0`), Render dựng
  lại backend, frontend lên Cloudflare Workers (version `d59853a7`). Nghiệm thu
  **đếm hành vi**: `/api/auth/providers` chỉ `credentials`+`passkey` · `www` → 308
  apex · `newsroom:check` tick 202, `AgentRun` 160→165. Trước khi gộp: chạy tay đủ
  **năm** hạng mục CI gồm cả cổng WASM (9 test Rust, `.wasm` khớp mã nguồn) và e2e
  20/20. Phiếu: `logs/handover/20260820-05`.
- 20/08/2026 - **Kết phiên 8**. Phiếu: `logs/handover/20260820-04`. Ba đợt việc
  đã commit và push (PR #36, 5 commit): chuẩn hoá URL · van hạn mức LLM · e2e
  lặp lại được. Chặn ở khâu gộp + GitHub Actions không chạy được vì tài khoản.
- 20/08/2026 - **Bộ e2e lặp lại được**: seed dev nay đặt lại `User.role` (trước
  chỉ có ở nhánh `create` của upsert) và dọn tài khoản `e2e-*`. Chứng minh bằng
  vòng seed → 20/20 → seed → chạy lại invite vẫn xanh.
- 20/08/2026 - **Nghiệm thu phiên 8**: e2e **20/20** (tuần tự); test service
  213 xanh (content 26 · storage 13 · trust 57 · auth 61 · newsroom 42 ·
  bundle 14); `packages/ui` 199; frontend-main 29; `next build` sạch.
  PR #36 đã mở, **chưa gộp**.
- 20/08/2026 - **Van hạn mức LLM của Toà soạn**: cạn Neuron nay làm hệ **hoãn**
  chứ không **hỏng**. Ba khiếm khuyết chồng nhau đã sửa (van đọc sổ ước lượng của
  ta thay vì lời nhà cung cấp · không có trí nhớ giữa các nhịp · cạn hạn mức ăn
  hết 3 lần thử rồi giết bản nháp vĩnh viễn). Thêm nút hồi sinh cho bản nháp đã
  chết. Phiếu: `logs/handover/20260820-03`.
- 20/08/2026 - **Chuẩn hoá URL**: `www` → 308 về apex; `*.workers.dev` noindex;
  trang chủ thôi in cổng nội bộ; `topology:check` có khẳng định D chặn hồi quy;
  `docs/url-convention.md` là nguồn duy nhất trả lời "địa chỉ nào chính tắc".
- 20/08/2026 - **Nghiệm thu đợt giao diện**: rà máy 12 trang × 3 chế độ (36 ảnh,
  đã đăng nhập ADMIN) → **0 vấn đề tương phản**; e2e **20/20 xanh**; bản dựng
  production sạch, không còn cỡ chữ hay mã màu nào ngoài token. Bốn lỗi thật tìm
  thêm được và đã sửa: thang chữ mặc định Tailwind lọt qua 41 chỗ, `site.webmanifest`
  trôi lệch màu nền, `::placeholder` màu cắm cứng, hai chỗ chữ 11px.
- 20/08/2026 - **Tái cấu trúc toàn diện giao diện theo quy ước v1.0.0**.
  Phiếu bàn giao: `logs/handover/20260820-01_tai-cau-truc-giao-dien.md`
- 20/08/2026 - Cài bộ quy ước v1.0.0 vào repo: `logs/`, `docs/DESIGN_SYSTEM.md`,
  `docs/PROJECT_STRUCTURE.md`, `docs/templates/HANDOVER.md`, `tokens/`, `CHANGELOG.md`
- 19/08/2026 - Khởi tạo bộ quy ước v1.0.0

## Quyết định quan trọng

- 22/08/2026 - **CSP ép cho Pages Router prerender TĨNH phải dùng BĂM, không nonce.**
  Hướng đầu (nonce qua middleware) chạy đúng trên trang ĐỘNG nhưng vỡ trên trang
  TĨNH: HTML tĩnh sinh lúc build không mang được nonce của lượt tải, nên CSP ép
  chặn luôn THEME_SCRIPT ở đó (đo được: trang tĩnh 0/11 script có nonce). Thêm nữa
  `NextScript` của Next đọc nonce từ `this.props.nonce` mà `_document` render
  `<NextScript/>` không truyền, nên ngay cả trang động cũng chỉ 1 script có nonce.
  Băm SHA-256 cố định theo NỘI DUNG, đúng trên cả tĩnh lẫn động - hợp vì site chỉ
  có ĐÚNG MỘT inline script thực thi (THEME_SCRIPT); mọi thứ khác là `<script src>`
  cùng origin (`'self'`). Băm tính TỪ NGUỒN `_document.tsx` (không hardcode) để
  không trôi lệch. Quy tắc: nonce + prerender tĩnh là xung khắc; đo trang tĩnh
  TRƯỚC khi chọn nonce. Bài học kiểu "mã 200 vẫn trang trắng" - header có, chỉ
  script bị chặn.
- 22/08/2026 - **Secret OAuth (và mọi secret của Worker) là ENCRYPTED SECRET,
  KHÔNG phải `vars` plaintext.** Đặt CLIENT_SECRET làm biến `vars` (qua dashboard
  hay wrangler.jsonc) có HAI cái hỏng: (1) giá trị hiện plaintext ở dashboard/CLI
  và **in ra log lúc deploy** (đã lộ một lần, nên xoay lại là an toàn nhất); (2)
  `opennextjs-cloudflare deploy` ghi đè config remote bằng `wrangler.jsonc` local
  nên **var plaintext bị XOÁ mỗi lần deploy** - OAuth chết im lặng. `wrangler
secret put` mã hoá, không bao giờ hiện ra, và **sống sót qua mọi deploy** (secret
  tách khỏi config). Sửa config Worker bằng tay ở dashboard còn tạo drift khiến
  lần deploy kế tiếp cảnh báo "override remote". Quy tắc: secret → `wrangler secret
put`; đừng sờ vào config Worker qua dashboard.
- 21/08/2026 - **Thêm bậc vai trò TRÊN một bậc cũ phải rà MỌI cổng của bậc cũ.**
  Nâng tsudev ADMIN→OWNER tưởng thuần cộng, nhưng cổng nào kiểm `role === 'ADMIN'`
  BẰNG ĐÚNG (thay vì `hasAtLeastRole`) thì bậc mới cao hơn lại TRƯỢT. Ở đây đúng
  một chỗ (`auth-service requireAdmin`) khoá tsudev khỏi mã mời Con dấu, im lặng
  (trang vẫn dựng, chỉ 403 khi gọi). Triệu chứng trông như "mới nâng quyền mà lại
  mất quyền". Quy tắc: bậc trần chỉ an toàn khi mọi cổng đọc quyền theo THỨ BẬC.
- 21/08/2026 - **Đừng đẩy fix vào một PR đang có thể bị gộp đồng thời.** #40 bị
  gộp ở head `449b2f9` (bản còn lỗi) đúng lúc đẩy tiếp fix - GitHub trễ đồng bộ
  head PR nên fix `6fe6304`/`9707b3b` không vào PR, main đỏ. Phải mở #41 vá riêng.
  Quy tắc: sửa xong hẵng mở PR, hoặc chờ CI xanh hẳn rồi mới gộp; trước khi gộp,
  đối chiếu `git ls-remote` (branch) == `pulls/N .head.sha` (PR).
- 21/08/2026 - **"Tài khoản đăng bài" ≠ có bề mặt đăng bài.** Role AUTHOR ship
  được ngay (quản lý + phân quyền), nhưng content-service chưa có route ghi Post
  cho người, nên AUTHOR chưa đăng được gì - đây là follow-up, không phải lỗi RBAC.
  Ghi rõ để phiên sau không chẩn nhầm.
- 20/08/2026 - **"Lệnh chạy xong" không chứng minh công cụ chạy được.** Storybook
  lên server, `index.json` liệt kê đủ 12 story, `storybook build` xanh - mà cả 36
  lượt mở story đều RỖNG. Cùng họ với "mã 200 không chứng minh trang có nội dung":
  phép nghiệm thu phải đếm THỨ CÔNG CỤ SINH RA, không đếm việc nó khởi động.
- 20/08/2026 - **Điểm lệch bộ quy ước chung phải được GHI, kèm gói đẩy ngược.**
  File quy ước bất khả xâm phạm ⇒ repo con không sửa được ⇒ lệch là chuyện sẽ xảy
  ra. Lệch mà im lặng thì phiên sau tưởng là quên; lệch mà chỉ ghi chú thì lỗi
  gốc sống mãi ở trung tâm. Hai gói `docs/*-upstream-proposal.md` là đường ra.
- 20/08/2026 - **Sổ đo phải ghi ở NƠI PHÁT SINH, không ở đường `return`.** Chỗ
  kết quả về đích và chỗ chi phí phát sinh chỉ trùng nhau khi không có gì hỏng;
  agent hay hỏng NGAY SAU lượt gọi mô hình, nên sổ cũ đếm thiếu đúng ở nhánh hay
  xảy ra nhất. Đầy đủ: `HANDOFF.md` §0.7 (mục thứ 16).
- 20/08/2026 - **Điều kiện hiện một nút phải là điều kiện nút đó CHỮA, không phải
  triệu chứng đi kèm.** Nút "Hồi sinh việc đã dừng" từng lồng trong thẻ "hôm nay
  cạn hạn mức", nên nó biến mất đúng lúc cần: hạn mức reset xong mới là lúc đi dọn
  xác. Trang vẫn dựng, vẫn 200, chỉ thiếu một nút - không gì đỏ lên. Canh bằng test
  quét nguồn vì trang này không có test kết xuất.
- 20/08/2026 - **Phép đo "route mới đã có chưa" chỉ có giá trị khi đường đó nằm
  NGOÀI mọi cổng chặn**, hoặc khi đo kèm một đường đối chứng chắc chắn không tồn
  tại. Middleware xác thực chạy trước bảng định tuyến, nên 401 che mất 404 và hai
  bản dựng trả cùng một mã. Đây là phép đo sai theo kiểu trông y hệt **thành
  công** - chiều nguy hơn, vì không ai đi điều tra một kết quả tốt. Đầy đủ:
  `HANDOFF.md` §0.7 (mục thứ 15).
- 20/08/2026 - **"Render đã Live chưa" phải hỏi dashboard Render**, không suy ra
  từ mã HTTP: backend không có bề mặt công khai nào phân biệt hai bản dựng
  (`/health` không mang commit SHA).
- 20/08/2026 - **Ước lượng chi phí phía mình là van PHỤ; lời của nhà cung cấp là
  sổ CHÍNH.** Khi API báo cạn hạn mức thì ghi lại và tin tới mốc reset, ghi vào DB
  chứ không vào biến nhớ. Lý do đầy đủ: `HANDOFF.md` §0.7.
- 20/08/2026 - **Mọi hàng đợi có retry phải phân biệt HOÃN với THẤT BẠI.** Hoãn
  thì hoàn lại lần thử đã tính. Trộn hai thứ này là cách một ngày cạn hạn mức
  giết sạch hàng đợi.
- 20/08/2026 - **Giữ cổng dev 8080, KHÔNG hạ xuống 80.** Cổng < 1024 cần root;
  đổi lấy URL đẹp bằng việc chạy dev dưới quyền root là đánh đổi tồi.
  `docs/url-convention.md` §1.
- 20/08/2026 - **Mặc định vẫn là chế độ Sáng**, KHÔNG bám `prefers-color-scheme`.
  `DESIGN_SYSTEM.md` §1 và `CLAUDE.md` mâu thuẫn nhau ở điểm này; hoà giải bằng
  cách thêm lựa chọn thứ tư "Theo hệ thống" để người dùng tự bật. Lý do giữ mặc
  định Sáng: hai người mở cùng một link phải thấy cùng một trang.
- 20/08/2026 - **`fontSize` của Tailwind là GHI ĐÈ, không phải `extend`.** Với
  `extend`, thang mặc định của Tailwind sống song song với thang token và 41 chỗ
  trong app đã dùng nó mà không ai biết. Ghi đè thì class ngoài bảng không sinh ra
  CSS và lộ ra ngay khi nhìn. Ba bậc `display-*` cho hero nằm ở
  `extensions.tsudev-web.typography` vì thang §4 dừng ở 30px.
- 20/08/2026 - `tokens/design-tokens.json` là nguồn chân lý;
  `packages/ui/src/tokens.css` là bản SINH RA (`npm run tokens:sync`, CI canh bằng
  `npm run tokens:check`). `tokens/tokens.css` là bản chuẩn hệ sinh thái, script
  KHÔNG ghi đè - chỉ đối chiếu và báo lệch.
- 20/08/2026 - Đổi tên toàn bộ token sang tên quy ước (`--surface`→`--bg-base`,
  `--ink`→`--text-primary`, `--error`→`--danger`…), thay vì dựng lớp bí danh.
  Hai bộ tên song song chính là thứ quy ước sinh ra để dẹp.
- 20/08/2026 - Token riêng của repo (6 màu icon theo nhóm hành động, `accent`,
  cặp `-ink`/`-tint` cho badge, `border-control`, ba bậc `display-*`) sống ở khối
  `extensions.tsudev-web`, tách bạch khỏi khối `color` bất khả xâm phạm.
- 19/08/2026 - Dùng Inter làm font chuẩn; token là nguồn chân lý duy nhất; region
  ưu tiên Singapore → Nhật Bản.

## Phiếu bàn giao

| Mã                                                                  | Chủ đề                                                                      | Trạng thái |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------- |
| [20260827-03](handover/20260827-03_cong-canh-kenh.md)               | Cổng canh kênh toà soạn im lặng (chờ quyết định chạy tự động)               | **MỞ**     |
| [20260827-02](handover/20260827-02_bo-doi-kenh-doc.md)              | Vì sao /docs và /projects không có bài của Agent AI (chờ seed prod)         | **MỞ**     |
| [20260827-01](handover/20260827-01_b1-next16.md)                    | B1 - next@16.3.3, prod hết CVE, e2e 20/20 (đã merge; chờ deploy frontend)   | **MỞ**     |
| [20260826-03](handover/20260826-03_ket-phien-27.md)                 | Kết phiên 27 - DOCS-SEARCH (chờ migration prod + merge)                     | **MỞ**     |
| [20260826-02](handover/20260826-02_ket-phien-26.md)                 | Kết phiên 26 - đóng BLOG-500, cổng chặn migration, dọn trang chủ, siết mail | **MỞ**     |
| [20260822-05](handover/20260822-05_ket-phien-18.md)                 | Kết phiên 18 - Phase 0 + đo B1 + phát hành Phase A                          | **MỞ**     |
| [20260822-04](handover/20260822-04_ket-phien-17.md)                 | Kết phiên 17 - Phase A (SSRF + rate limit) code-complete                    | HOÀN THÀNH |
| [20260822-03](handover/20260822-03_ke-hoach-khac-phuc-triet-de.md)  | Kế hoạch khắc phục triệt để (SSRF · rate limit · audit)                     | **MỞ**     |
| [20260822-02](handover/20260822-02_ket-phien-16.md)                 | Kết phiên 16 - phát hành CSP + en-dash, prod sẵn sàng                       | HOÀN THÀNH |
| [20260822-01](handover/20260822-01_ket-phien-15.md)                 | Kết phiên 15 - kiến trúc tài khoản + OAuth + gạch ngang                     | HOÀN THÀNH |
| [20260821-04](handover/20260821-04_ket-phien-14.md)                 | Kết phiên 14 - AUTHOR/OWNER, trang tài khoản, phát hành                     | HOÀN THÀNH |
| [20260821-03](handover/20260821-03_ket-phien-13.md)                 | Kết phiên 13 - repo Public, CI, repo quy ước                                | HOÀN THÀNH |
| [20260821-02](handover/20260821-02_ket-phien-12.md)                 | Kết phiên 12 - gộp #38, hồi sinh toà soạn                                   | HOÀN THÀNH |
| [20260821-01](handover/20260821-01_ket-phien-11.md)                 | Kết phiên 11 - gộp #37, mở PR #38                                           | HOÀN THÀNH |
| [20260820-06](handover/20260820-06_ket-phien-10.md)                 | Kết phiên 10 - sổ Neuron, Storybook, dọn nợ                                 | HOÀN THÀNH |
| [20260820-05](handover/20260820-05_phat-hanh-phien-9.md)            | Phát hành PR #36 lên production                                             | HOÀN THÀNH |
| [20260820-04](handover/20260820-04_ket-phien-8.md)                  | Kết phiên 8 - chuỗi phát hành                                               | HOÀN THÀNH |
| [20260820-03](handover/20260820-03_chuan-hoa-url-va-van-han-muc.md) | Chuẩn hoá URL + van hạn mức LLM                                             | HOÀN THÀNH |
| [20260820-02](handover/20260820-02_viec-con-lai-sau-giao-dien.md)   | Việc còn lại sau đợt giao diện                                              | HOÀN THÀNH |
| [20260820-01](handover/20260820-01_tai-cau-truc-giao-dien.md)       | Tái cấu trúc giao diện theo quy ước v1.0.0                                  | HOÀN THÀNH |

## Ghi chú vận hành

- **E2E ở máy này phải chạy `--workers=1`.** Chạy song song trên 4 nhân cho 18/20
  với hai lỗi RẢI RÁC (một ở `invite`, một ở `smoke` tài liệu); chạy lại từng cái
  một thì cả hai xanh, và cả bộ tuần tự thì 20/20. Đây là flake do tải, không phải
  hồi quy - nhưng nó trông y hệt hồi quy, nên đừng đọc kết quả chạy song song.
- Chạy e2e trên máy 4 nhân: **đừng chạy song song thứ gì khác**. Lần đầu bị 5 test
  đỏ vì timeout 60s trong lúc load average ~6.4 - `next dev` biên dịch nguội từng
  route. Chạy lại trên stack đã ấm (`E2E_NO_WEBSERVER=1`) thì 20/20 xanh.

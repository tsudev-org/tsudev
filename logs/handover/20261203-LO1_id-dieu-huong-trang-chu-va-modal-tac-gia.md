# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Cổng id: "Trang chủ" không về tsumind.com + kế hoạch tái cấu trúc modal ứng dụng (Tác giả/Người đóng góp)

- **Mã phiếu**: 20261203-LO1 (`LO` lỗi ở repo khác + yêu cầu trực tiếp của chủ dự án)
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind` (`~/projects/tsudev`, phiên `tsudev-f4`)
- **Thời điểm**: 17:55 03/12/2026
- **Trạng thái**: HOÀN THÀNH (03/12/2026: 2A + 2B #473, 2C #477; deploy `deploy-2026.12.03.3`, đo production đạt cả 3 tiêu chí)
- **Ưu tiên / hạn**: vừa - lỗi điều hướng làm trước; phần giao diện modal đưa vào `docs/PLAN.md` của repo website chính
- **AKB**: không

## 1. Bối cảnh

Chủ dự án (03/12/2026, trong phiên tsutmylink) yêu cầu: (a) rà quét sâu nguyên nhân "vào `id.tsumind.com` rồi bấm Trang chủ/Ứng dụng/
Blog/Tài liệu thì không về `tsumind.com`", cùng các lỗi/xung đột/chồng lấn khác của hệ website; (b) BỔ SUNG VÀO KẾ HOẠCH của website chính
việc tái cấu trúc giao diện modal ứng dụng/dự án. Theo quy tắc "phiên sản phẩm KHÔNG tự sửa repo website chính", phiên tsutmylink chỉ đọc
mã + kiểm thử chỉ đọc trên trình duyệt thật (Playwright) rồi chuyển phiếu này. Không sửa tệp nào khác của repo nhận.

## 2. Việc / đề xuất cụ thể

### 2A. Lỗi điều hướng trên cổng `id.tsumind.com` (sửa trước)

- [ ] **Nguyên nhân gốc (đã tái hiện)**: header dùng chung `packages/ui/src/components/SiteHeader.tsx` dựng href TƯƠNG ĐỐI (giả định "một
      site" - dòng 12, 21-27, logo dòng ~98). Trên cổng id, `/` nằm trong `GATE_PATHS` (`apps/id/proxy.ts:31` `/^\/$/`) và
      `apps/id/next.config.js:31` chuyển `/` ⇒ `/settings/security`. Hệ quả: bấm **logo** hoặc **"Trang chủ"** ở `id.tsumind.com` ở lại
      cổng id và rơi vào trang Bảo mật, KHÔNG về `tsumind.com`.
- [ ] **Ứng dụng/Blog/Tài liệu** hiện CHẠY ĐÚNG nhưng chỉ nhờ một bước vòng: trình duyệt tải `id.tsumind.com/apps` ⇒ proxy trả 307 ⇒
      `tsumind.com/apps` (thêm một vòng mạng; phụ thuộc proxy + matcher; nếu proxy không chạy ở biên thì sẽ ra 404 của cổng). Rất có thể
      chủ dự án gặp lỗi ở các thẻ này trước khi bản 1101113/5c953c7 (03/12 sáng) lên production, hoặc cùng lúc với lỗi "Trang chủ".
- [ ] **Đề xuất sửa (không phá passkey/OIDC)**: cho `SiteHeader` (và `SiteFooter`) nhận tuỳ chọn `navBase` (vd. `MAIN_URL`); app `id` (và
      `console` nếu dùng lại header) truyền `navBase={MAIN_URL}` để mọi mục điều hướng công khai + logo + "Tải ứng dụng" + `/search`
      thành URL tuyệt đối tới `https://tsumind.com/...`. Giữ href tương đối cho `frontend-main`. KHÔNG bỏ `/` khỏi `GATE_PATHS` (đó là
      trang vào cổng hợp lệ).
- [ ] Rà cùng lớp lỗi trong các trang của cổng: `pages/login.tsx:335,339` và `pages/signup.tsx:160,164` trỏ `/terms`, `/privacy` tương
      đối ⇒ cũng đi vòng 307; nên dùng `MAIN_URL`.
- [ ] **Test hồi quy** (e2e hoặc test đơn vị render header với `navBase`): trên host `id.` mọi liên kết header/footer trừ đường cổng phải
      là `https://tsumind.com/...`; một test e2e bấm logo + 4 mục điều hướng từ `/login` và `/settings/security`.

### 2B. Lỗi/vấn đề khác phát hiện khi rà

- [ ] Cảnh báo trình duyệt ở cả `id.` và `tsumind.com`: `Error with Permissions-Policy header: Unrecognized feature: 'interest-cohort'`
      ⇒ bỏ `interest-cohort` khỏi header `Permissions-Policy` (tính năng FLoC đã bị Chrome gỡ).
- [ ] CSP cổng id `img-src` còn `https://cdn.tsudev.com` (`apps/id/proxy.ts` `CDN_SRC`) - xác nhận có chủ ý (CDN chưa đổi tên theo D-18)
      hay cần thêm/thay `cdn.tsumind.com`.
- [ ] Phiên website chính nên tự rà tiếp theo cùng hướng "header dùng chung nhưng khác origin" ở `apps/console` (`next.config.js:19`).

### 2C. Kế hoạch tái cấu trúc giao diện modal ứng dụng/dự án (thêm vào `docs/PLAN.md` - yêu cầu chủ dự án)

Mục tiêu: modal/thẻ phần mềm trên `tsumind.com` (`apps/frontend-main/components/EcoAppCard.tsx`, `DownloadModal.tsx`, `HomeShowcase.tsx`)
được xây lại giao diện **chuyên nghiệp, hiện đại nhất**, nhất quán với lớp nền hệ thống. Bắt buộc gồm:

- [ ] Đổi nhãn **"Author" ⇒ "Tác giả"** khi ngôn ngữ mặc định tiếng Việt (nguồn: `packages/ui/src/lib/ecosystem.ts:242` `ecoAuthorLine`,
      cả test `packages/ui/test/ecosystem.test.ts`). Nên tách thành dữ liệu có cấu trúc (`{ author, contributors }`) thay vì chuỗi ghép,
      để giao diện tự trình bày.
- [ ] Chữ "TsuMIND" sau "Tác giả" thay bằng **hình ảnh chữ "TSUMIND" của logo** (wordmark; tài nguyên `public/brand/tsumind-lockup-*`
      hoặc tách bản chỉ chữ), **bỏ gạch chân** dưới chữ, và **đổi màu theo nền**: giao diện tối/nền đen ⇒ chữ "TSUMIN" màu trắng (giữ màu
      nhận diện của phần còn lại theo sổ tay nhận diện) để nổi bật; giao diện sáng ⇒ bản màu gốc. Có `alt="TsuMIND"` cho trình đọc màn hình.
- [ ] Ứng dụng **chỉ có tác giả TsuMIND** (0 người đóng góp ngoài) ⇒ thêm nhãn **"Tự phát triển"** cạnh chữ TSUMIND.
- [ ] Đổi **"N Contributors" ⇒ "N Người đóng góp"** (không số nhiều kiểu tiếng Anh), trình bày thành **nhãn (badge/pill) đẹp, hiện đại**
      (vd. icon nhóm người + số, nền nhạt theo tông, tương phản đạt WCAG AA cả sáng/tối), không còn là chuỗi chữ thường.
- [ ] Rà toàn bộ modal: bố cục, khoảng cách, phân cấp chữ, nút tải/nền tảng, trạng thái tạm dừng nền tảng (ADR-0009), golden/ảnh chụp
      so sánh trước-sau ở 360/768/1366/1920 sáng + tối.

## 3. Bằng chứng

Kiểm chỉ đọc lúc 17:49 03/12/2026 (Playwright, chưa đăng nhập):

```text
https://id.tsumind.com/login  → bấm "Trang chủ" (href "/")  → https://id.tsumind.com/settings/security?page=1&page_size=10   (LỖI)
https://id.tsumind.com/login  → bấm "Ứng dụng" (href "/apps") → https://tsumind.com/apps   (đúng, qua 307)
https://id.tsumind.com/       → bấm "Blog" (href "/blog")     → https://tsumind.com/blog   (đúng, qua 307)
curl -sI https://id.tsumind.com/apps  → HTTP/2 307, location: https://tsumind.com/apps
curl -sI https://id.tsudev.com/apps   → HTTP/2 301, location: https://id.tsumind.com/apps
[WARNING] Error with Permissions-Policy header: Unrecognized feature: 'interest-cohort'.
```

Liên kết header đọc trên trang `/login` của cổng: `"" -> /`, `Trang chủ -> /`, `Ứng dụng -> /apps`, `Blog -> /blog`, `Tài liệu -> /docs`,
`Đăng nhập -> https://id.tsumind.com/login`, `Tải ứng dụng -> /apps`.

## 4. Bài học rút ra

- Thành phần giao diện dùng chung giữa nhiều origin (site chính, cổng id, console) KHÔNG được giả định href tương đối: phải nhận gốc URL
  (`navBase`) từ app dùng nó. Chuyển hướng 307 ở proxy chỉ là lưới an toàn, và không cứu được đường mà origin kia cũng phục vụ (như `/`).
- Khi gom nhãn hiển thị thành một chuỗi ghép sẵn (`"Author: TsuMIND + 3 Contributors"`) thì khó bản địa hoá và khó làm giao diện đẹp ⇒
  trả dữ liệu có cấu trúc, để lớp giao diện trình bày.

## 6. Tiêu chí xong

- Từ mọi trang của `id.tsumind.com`, logo + Trang chủ/Ứng dụng/Blog/Tài liệu/Tải ứng dụng đi thẳng tới `https://tsumind.com/...`
  (không vòng 307), có test hồi quy.
- Cảnh báo `interest-cohort` hết trên cả hai host.
- `docs/PLAN.md` website chính có Phase/mục "Tái cấu trúc modal ứng dụng" đủ các ý 2C; khi làm xong: "Tác giả", wordmark TSUMIND đổi màu
  theo nền + không gạch chân, nhãn "Tự phát triển", nhãn "N Người đóng góp" - có ảnh chụp sáng/tối.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: 2C đưa vào `docs/PLAN.md` thành Phase `UX3-m`; 2A + 2B thành Phase `LO1` (làm ở ngữ cảnh kế, PR riêng) - PR #472
- **Ngày**: 03/12/2026
- **Ghi chú cho phiên gửi**: cảm ơn bằng chứng Playwright; phiếu giữ MỞ tới khi Phase LO1 gộp + đo production
- **LO1 (03/12/2026, nhánh `fix/lo1-id-dieu-huong`)**: 2A theo đúng đề xuất (`navBase` + `NavBaseProvider` ở `_app` của cổng, phủ cả
  `AuthShell`); `/terms`/`/privacy` dùng `MAIN_URL`; 2B: bỏ `interest-cohort` (id + console - `tsumind.com` vốn không có), `CDN_SRC` →
  `cdn.tsumind.com` (đo: cả hai tên CDN chưa có DNS); console dùng `ConsoleLayout` riêng nên không cùng lớp lỗi. Test đơn vị + E2E
  `id-nav.spec.js`. Chờ CI + deploy `id` để đo mục 6.
- **Gộp + đo production (03/12/2026)**: PR #473 gộp `2574dc5` (E2E `id-nav.spec.js` 10/10 trên CI, job E2E 46/46); deploy Worker
  `tsudev-id` `8e9b9fa1`, `tsudev-console` `aae26720`. Đo: `id.tsumind.com/login` - logo, Trang chủ/Ứng dụng/Blog/Tài liệu là
  `https://tsumind.com/...`, đích trả 200 thẳng (không 3xx); `/terms`, `/privacy` ⇒ `https://tsumind.com/...`; `Permissions-Policy` của
  `id` và `console` không còn `interest-cohort`; CSP `img-src` ⇒ `cdn.tsumind.com`; `/api/auth/providers` chỉ Mật khẩu + Passkey.
  ⇒ Tiêu chí 1 + 2 ĐẠT. Phiếu giữ ĐANG XỬ LÝ tới khi Phase UX3-m (tiêu chí 3) xong.
- **UX3-m (03/12/2026, nhánh `feat/ux3-m-the-tac-gia`)**: "Author" ⇒ "Tác giả" + ẢNH chữ TSUMIND (cắt từ master, bỏ cú + đường mạch gạch
  chân; Tối chữ sáng, Sáng màu gốc; `alt="TsuMIND"`), nhãn "Tự phát triển" khi 0 người đóng góp ngoài, nhãn "N người đóng góp" có icon
  (cặp `--info-ink/--info-tint`, AA hai chế độ). Dữ liệu có cấu trúc `ecoAuthorship()`. Ảnh sáng/tối trước-sau:
  `docs/thiet-ke/anh/ux3-m-the-ung-dung-truoc-sau.webp`. Còn: rà `DownloadModal` + `HomeShowcase`; tiêu chí 3 đo sau deploy.
- **Đóng (03/12/2026)**: #477 gộp `98f07cc`, deploy `deploy-2026.12.03.3`. Tiêu chí 3 đo trên `https://tsumind.com` (trang chủ + `/apps`, hai
  chế độ, 1280/390): 11/11 "Tác giả" + ảnh chữ TSUMIND, nhãn "Tự phát triển" (8) / "N người đóng góp" (3), axe 0 critical/serious.

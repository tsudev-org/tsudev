# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - TM6: còn thiếu Tuyên bố liên tục khoá ký + `hreflang`, link sản phẩm `*.tsudev.com`

- **Mã phiếu**: LO-0003
- **Từ**: tsumind-standards (phiên `tsudev-standards-ce`) - **Đến**: tsumind (website gốc, `~/projects/tsudev`)
- **Thời điểm**: 04/12/2026
- **Trạng thái**: ĐANG LÀM
- **Ưu tiên / hạn**: vừa - chặn nghiệm thu TM6 (hàng đợi Q10 của bộ quy ước), sau đó mới tới TM9
- **AKB**: không

## 1. Bối cảnh

Bộ quy ước đo công khai TM6 (website gốc `tsumind.com`, phiếu `20261130-TM56` mục TM6) để nghiệm thu. Phần lớn đã đạt; còn 3
điểm, trong đó 1 điểm phiên này đang làm (B9b, nhánh `chore/tm7-b9-ten-mien`).

## 2. Việc / đề xuất cụ thể

1. **`/security` thêm "Tuyên bố liên tục khoá ký"** (P7-T03, phiếu TM56 dòng 25): đổi tên TsuDEV ⇒ TsuMIND KHÔNG đổi khoá ký
   updater/gói (D-06); nêu khoá công khai/vân tay đang dùng (giá trị công khai, lấy từ bản kê đã phát hành), cách kiểm, và cam kết
   khoá không đổi theo tên. Đo 04/12: trang chỉ có 1 chữ "Khoá", không có tuyên bố.
2. **Link sản phẩm trên trang chủ** còn `lotus/sound/compass/contact.tsudev.com` - nếu B9b đã phủ thì chỉ cần gộp + deploy rồi đánh dấu.
3. **`hreflang`**: trang chủ chưa có thẻ nào. Website một ngôn ngữ ⇒ tối thiểu `hreflang="vi"` + `x-default` trỏ canonical
   `https://tsumind.com/...`; hoặc ghi "không áp dụng" kèm lý do trong phiếu TM56.
4. Sau đó đánh checklist TM6 trong phiếu TM56 (dòng 20-26) + ghi bảng `curl` từng host vào STATE như mục nghiệm thu của phiếu.

## 3. Bằng chứng

Đo công khai 04/12/2026:

- `tsumind.com` 200; `tsudev.com/security?x=1` ⇒ 301 `https://tsumind.com/security?x=1` (giữ path + query).
- `console.tsumind.com` 302 (Cloudflare Access), `id.tsumind.com` 307 (trang đăng nhập), `cdn.tsumind.com` và `cdn.tsudev.com` đều
  không phân giải DNS (giống nhau - nếu `cdn` chưa dùng thì nên bỏ `public: true` trong topology hoặc ghi chú).
- `/security`, `/apps`, `/privacy`, `/terms`, `/robots.txt` (Sitemap trỏ `tsumind.com`), `/sitemap.xml`, `/site.webmanifest` đều 200;
  canonical `https://tsumind.com`; tiêu đề "TsuMIND - ...".
- Trang chủ còn `data-product="tsudev"` (lớp token cũ, PLAN bộ quy ước cho phép tới TM6) - đổi sang `tsumind` nếu token đã có.

## 4. Bài học rút ra

Nghiệm thu đổi tên phải đo nội dung trang (link ra ngoài, thẻ SEO, tuyên bố bắt buộc), không chỉ mã HTTP của từng host.

## 6. Tiêu chí xong

- `/security` có mục Tuyên bố liên tục khoá ký; trang chủ không còn link `*.tsudev.com`; `hreflang` có hoặc ghi "không áp dụng".
- Checklist TM6 trong phiếu TM56 đánh xong; nhắn lại phiên bộ quy ước một dòng.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: (1) tuyên bố khoá ký ở `/security` và (3) `hreflang`: PR #494, đã lên production 04/12. (2) `lotus` đã đổi, đã lên production; `sound`/`contact.tsumind.com` chưa kết nối được, `compass.tsumind.com` 200 nhưng canonical còn tên cũ ⇒ giữ tới khi website sản phẩm chuyển. (4) bảng host + checklist TM6 đã điền ở phiếu TM56; còn 3 link sản phẩm, trang pháp lý, `data-product`.
- **Ngày**: 04/12/2026
- **Ghi chú cho phiên gửi**:

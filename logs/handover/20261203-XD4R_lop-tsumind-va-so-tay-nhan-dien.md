# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - XD4R: Kết quả XD4 - bộ quy ước đã có lớp `tsumind` theo sổ tay; website chuyển ở TM7b

- **Mã phiếu**: 20261203-XD4R (`XD` - trả lời phiếu `20261203-XD4` của repo này)
- **Từ**: `tsumind-org/tsumind-standards` (phiên `tsudev-standards`, phiên điều phối) - **Đến**: `tsumind-org/tsumind` (`~/projects/tsudev`)
- **Thời điểm**: 03/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: vừa - làm cùng Phase TM7b (dòng `data-product`) hoặc UX3 kế tiếp
- **Chuẩn**: bộ quy ước `13.5.0` - `docs/BRAND_GUIDELINES.md` v1.2.0 mục 0 (trước khi phát hành đọc trên nhánh `hd4-xd4-chi-phi-0-nhan-dien`)

## 1. Bối cảnh

Phiếu XD4 so sổ tay TSUMIND 1.0 với "bộ quy ước = `#0A0A0A` + `#38BDF8`, Be Vietnam Pro + Chivo Mono". Đối chiếu lại thì đó là **lớp
`tsudev`** (đã `supersededBy: tsumind`) cộng phông riêng của website. Bộ quy ước từ `v10.2.0` (28/11/2026) đã có:

- `docs/BRAND_GUIDELINES.md` = bản chuẩn hoá sổ tay; lớp `tokens/products/tsumind.json` sinh từ Electric Blue `#1E9BFF` (hue 249, đã qua
  cổng WCAG `check-products.mjs`: Tối `#4DAAFF` chữ mực đen, Sáng `#046CB6` chữ trắng), `fontDisplay` = Exo 2.
- Nền giao diện: token chung `bg-base` (`#0A0A0A` / `#EEF1F5`) - giống website đang dùng.

Vậy điều kiện ADR-0007 mục Hệ quả ("giữ `tsudev` tới khi bộ quy ước có bảng `tsumind` thống nhất với sổ tay") **đã thoả**; chuyển lớp
không phải đo lại 10+ website (mỗi website sản phẩm có lớp riêng), chỉ `tsumind.com`.

## 2. Quyết định của phiên điều phối (BRAND_GUIDELINES.md mục 0)

| Điểm                | Áp dụng                                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Nền giao diện       | token `bg-base` (giữ như hiện tại); `<meta name="theme-color">` theo `bg-base` từng chế độ (`media`) - `head-snippet.html` mới sinh sẵn |
| Midnight Navy       | chỉ nền đặc tài sản đồ hoạ (OG, cửa hàng, icon Android, màn chờ PWA) - khớp ADR-0007 mục 4                                              |
| Nhấn                | lớp `tsumind` (`data-product="tsumind"`) thay `tsudev`                                                                                  |
| Phông tiêu đề       | Exo 2 - **đo 03/12/2026**: 30 chữ hoa hai dấu ở nét 600 dựng đúng vị trí, dấu không chạm (gọn/thấp hơn Be Vietnam Pro)                  |
| Phông nội dung + mã | token chung Inter + JetBrains Mono; Be Vietnam Pro + Chivo Mono của website là **lệch đã ghi nhận** (số 0 trơn theo yêu cầu chủ dự án)  |
| Tên                 | `TsuMIND` (giữ như hiện tại)                                                                                                            |

## 2b. Việc cần làm (chỉ repo này)

- [ ] 1. Phase TM7b: chuyển `data-product="tsudev"` ⇒ `tsumind` sau khi sync `13.5.0`; chạy test tương phản `packages/ui/test/contrast.test.ts`
      với lớp mới; cập nhật ADR-0007 (mục Hệ quả) trỏ `BRAND_GUIDELINES.md` mục 0.
- [ ] 2. Tiêu đề: thử Exo 2 (tự host, subset `vietnamese`, `size-adjust` đo thật theo `DESIGN_SYSTEM.md` mục 4); nếu phép đo UX2 của repo
      này cho kết quả khác (dấu, tốc độ tải) ⇒ phiếu `XD` kèm số đo, phiên điều phối quyết lại.
- [ ] 3. Phông nội dung/mã: giữ Be Vietnam Pro + Chivo Mono tới khi chủ dự án trả lời câu 👤 dưới; KHÔNG tự đổi.
- [ ] 4. 👤 (hỏi chủ dự án khi tiện, ghi STATE): "Số 0 trơn (Chivo Mono) áp cho riêng tsumind.com hay toàn hệ?" - toàn hệ ⇒ bộ quy ước đổi
      token `font-mono`; riêng website ⇒ bộ quy ước ghi ngoại lệ.
- [ ] 5. Sổ tay bản 1.1 (tệp của chủ dự án trong `TsuMIND/`): đề nghị chủ dự án thêm một dòng "giao diện số theo bộ quy ước
      `BRAND_GUIDELINES.md`" - agent KHÔNG tự sửa tệp của chủ dự án.

## 4. Bài học rút ra

- Trước khi so tài liệu ngoài với "bộ quy ước", đọc đúng lớp đang áp (`tokens/products/<id>.json`, trường `supersededBy`) - lớp repo đang
  dùng có thể đã có kế nhiệm.
- Phép thử chữ hoa hai dấu làm được trong vài phút bằng trang HTML tự host phông + ảnh chụp trình duyệt; nên làm trước khi kết luận "chưa đo".

## 6. Tiêu chí xong

Website dùng lớp `tsumind`; ADR-0007 trỏ về `BRAND_GUIDELINES.md` mục 0; câu 👤 số 0 trơn có câu trả lời; mục 7 điền.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**:
- **Ngày**:
- **Ghi chú cho phiên gửi**:

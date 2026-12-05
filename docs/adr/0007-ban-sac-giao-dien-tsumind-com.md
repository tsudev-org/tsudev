# ADR-0007: Bản sắc giao diện tsumind.com - giữ hệ token hiện tại, đối chiếu sổ tay nhận diện TSUMIND

- **Ngày**: 03/12/2026 (Phase UX3, mục "Quyết định bản sắc" trong `docs/PLAN.md`)
- **Trạng thái**: **ĐÃ CHẤP NHẬN** - chủ dự án ủy quyền agent tự chọn phương án (03/12/2026)
- **Liên quan**: CLAUDE.md mục "Giao diện"; UX2 (`logs/handover/20261125-UX2_*.md`); STD50; TM7b dòng `data-product`

## Bối cảnh

Sổ tay nhận diện `TsuMIND/TSUMIND – Sổ tay Quy chuẩn Nhận diện Thương hiệu.md` (bản 1.0, chưa commit) đề xuất cho website:
nền Midnight Navy `#0A1B3D`, nhấn Electric Blue `#1E9BFF` / Neon Cyan `#3CD2F5`, phông Exo 2 (tiêu đề) + Inter (nội dung) +
JetBrains Mono (mã), viết tên "TSUMIND" in hoa, `theme-color` `#0A1B3D`. Chính sổ tay ghi các mã màu là "giá trị tham chiếu,
cần đối chiếu lại" và lộ trình đổi tên miền vào 2027.

Hiện trạng (chủ dự án chốt 10-25/11/2026, bộ quy ước v6.0.0 trở đi): Tối mặc định nền `#0A0A0A`, nhấn xanh lơ logo
`#38BDF8` (chữ trên nút là mực đen), Sáng "giấy" xám-xanh + nhấn `#0D6E89`; Be Vietnam Pro (tiêu đề + nội dung), Chivo Mono
(số 0 trơn - chủ dự án yêu cầu); tên "TsuMIND" (D-18, `NAMING_CONVENTION.md`). Mọi cặp màu ở hai chế độ có test WCAG AA
(`packages/ui/test/contrast.test.ts`); bảng màu chung thuộc `.standards/tokens/` (chỉ-đọc).

## Quyết định

1. **Giữ hệ token hiện tại** cho giao diện web. Nhấn `#38BDF8` cùng họ xanh lơ với Electric Blue/Neon Cyan của sổ tay nên
   nhận diện vẫn nhất quán với logo, trong khi đã qua đo tương phản ở cả hai chế độ. Nền navy `#0A1B3D` làm nền chính sẽ
   kéo theo việc đo lại toàn bộ cặp màu, đổi bảng chung của 10+ website và không làm giao diện dễ dùng hơn.
2. **Phông giữ Be Vietnam Pro + Chivo Mono.** Be Vietnam Pro được chọn qua đo 5 phông có tiếng Việt (UX2-a: tổ hợp hai dấu
   đúng vị trí); Inter đã bị gỡ vì dấu là phần thêm sau và nặng thêm 143 KB tới muộn. Exo 2 chưa qua đo đó; JetBrains Mono
   có số 0 chấm mà chủ dự án đã bỏ.
3. **Tên hiển thị "TsuMIND"** theo bộ quy ước; "TSUMIND" in hoa chỉ trong hình logo chữ.
4. **Lấy từ sổ tay** những gì không đụng tới hệ token: biến thể logo (ngang ở header, đơn sắc ở chân trang), thang cỡ ảnh
   OG 1200×630, bộ favicon/PWA, giọng văn mục 9, hệ biểu tượng sản phẩm con có khung huy hiệu chung (đi qua `BRAND_ASSETS`
   của bộ quy ước). Midnight Navy dùng được cho nền ảnh OG/ảnh cửa hàng, không dùng làm nền giao diện.
5. Sổ tay lệch bộ quy ước (màu, phông, cách viết tên) ⇒ phiếu `XD` cho bộ quy ước để đồng bộ hai nguồn; tới khi bộ quy ước
   phát hành bản mới, `.standards/` thắng.

## Hệ quả

- UX3-a..c làm tiếp ngay trên hệ token hiện tại; không có migration màu.
- TM7b dòng `data-product`: giữ `tsudev` (bảng màu nhấn riêng của website) tới khi bộ quy ước có bảng `tsumind` thống nhất với sổ tay.
- Đổi hướng sau này: đề xuất ở `tsumind-standards` (`docs/SYNC.md`), không sửa `packages/ui/src/tokens.css` tay.

# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Trường `recent` trong bản kê phiên bản (đếm số bản chậm cho huy hiệu vàng/đỏ)

- **Mã phiếu**: 20261203-HD9B (`HD` - đổi hợp đồng dùng chung: định dạng `versions.json`)
- **Từ**: tsumind-standards (phiên điều phối) - **Đến**: tsumind (website chính, chủ pipeline ký `versions.json`)
- **Thời điểm**: 03/12/2026
- **Trạng thái**: HOÀN THÀNH (03/12/2026, PR #482)
- **Ưu tiên / hạn**: vừa - các app cần trường này để hiện huy hiệu đỏ (thiếu ⇒ app chỉ hiện vàng, không hỏng)
- **AKB**: không

## 1. Bối cảnh

Bộ quy ước `13.14.0`, `APP_INTEGRITY.md` v2.1.0 mục 2.6 (phiếu gốc `20261203-HD9`, chủ dự án chốt 03/12/2026): app chậm 1 bản ⇒ huy hiệu
chấm than vàng, chậm ≥ 2 bản ⇒ đỏ. Bản kê hiện chỉ có `latest` nên app không đếm được số bản chậm (phiên bản `YY.M.DDNN` là ngày, không
phải số thứ tự).

## 2. Việc cần làm

- [ ] Thêm `recent` vào mỗi kênh và mỗi `platforms.<nền tảng>` của `versions.json`: các phiên bản **đã tải được thật** trên đúng kênh/nền
      tảng đó (cùng chốt chặn với `latest`, mục 2.1), giảm dần, không trùng, `recent[0]` == `latest` cùng cấp, tối đa 10 mục; có `platforms` thì
      `recent` cấp kênh chỉ gồm phiên bản ≤ `latest` cấp kênh. Không đổi `v`.
- [ ] Pipeline ký kiểm các ràng buộc trên, sai ⇒ không ký (giống kiểm `latest` cấp kênh = nhỏ nhất của `platforms`). Test.
- [ ] **Trước** khi ký bản kê đầu tiên có `recent`: kiểm mọi app đã phát hành có cổng (bộ phân tích bản kê) KHÔNG từ chối trường lạ. Có app
      từ chối ⇒ chờ app đó ra bản đọc được rồi mới thêm; ghi kết quả kiểm vào mục 7.
- [ ] Điền `recent` ban đầu từ lịch sử Release/cửa hàng đã đo tải được (không điền bản chưa từng tải được).
- [ ] Website/PWA của chính repo: phiếu `20261203-HD9R` (favicon đã ghép huy hiệu).

## 3. Bằng chứng

- `tsumind-standards/docs/APP_INTEGRITY.md` v2.1.0 mục 2.6 (khối JSON mẫu); `services/content-service/src/versionsManifest.ts`.

## 4. Bài học rút ra

- Trường thêm vào định dạng có chữ ký phải kiểm "bản cũ có bỏ qua trường lạ không" TRƯỚC khi ký - ký xong mới biết thì đã khoá nhầm app.

## 5. Phương án và lý do

| Phương án                               | Ưu                                 | Nhược                                        | Bên đề xuất         |
| --------------------------------------- | ---------------------------------- | -------------------------------------------- | ------------------- |
| `recent` liệt kê bản đã tải được (chọn) | Đếm chính xác, cùng chốt chặn kênh | Bản kê dài thêm ≤ 10 mục/kênh                | bộ quy ước          |
| Suy từ hiệu số phiên bản                | Không đổi bản kê                   | Sai: phiên bản là ngày                       | phiếu HD9 (đã loại) |
| Đỏ theo thời gian (chậm > N ngày)       | Không đổi bản kê                   | Không đúng ý chủ dự án "qua nhiều phiên bản" | -                   |

## 6. Tiêu chí xong

- `versions.json` production có `recent` hợp lệ, pipeline kiểm ràng buộc, đã kiểm app cũ không từ chối trường lạ.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: bảng `AppVersionHistory` (sản phẩm, kênh, phiên bản đã đo tải được), migration `20261203200000_lich_su_phien_ban`
  điền từ `latest` hiện hành; `nangPhienBan` ghi lịch sử CÙNG giao dịch với `latest` (chỉ sau chốt chặn đo URL); `buildBody` phát
  `recent` cấp kênh (giảm dần, không trùng, `recent[0]` == `latest`, ≤ `latest`, ≤ 10); `kiemBanKe` kiểm mọi ràng buộc mục 2.6 + 2.1.1
  (cả `platforms` khi có) TRƯỚC khi ký - sai ⇒ ném, không ký. Test 19/19 (`versionsManifest.test.ts`).
- **Kiểm app cũ với trường lạ (03/12/2026)**: tsudisk `26.11.2702` (C# `JsonDocument` + `TryGetProperty`) bỏ qua trường lạ - an toàn;
  tsucwico bản đã phát hành `26.11.1901` CHƯA có cổng (mã hiện tại serde không `deny_unknown_fields`); tsutmylink chưa phát hành, đã đọc
  `recent`. Bản kê production 03/12 chỉ có `tsudisk` (`github`, `scoop`).
- **Lịch sử ban đầu**: chỉ `latest` hiện hành - tsudisk mới có đúng một Release (`v26.11.2702`), không có bản cũ nào để điền.
- **Chưa làm**: `platforms` - bản kê của repo này chưa từng phát `platforms` (chưa app nào khai); `kiemBanKe` đã kiểm sẵn khi có.
- **Production (03/12/2026)**: Neon migrate trước khi gộp (sao lưu `pg_dump` 18 mã hoá `age`); #482 gộp `677f57d`; Render dựng
  lại; `https://tsumind.com/.well-known/tsudev/versions.json` có `recent` ở `tsudisk/github` + `tsudisk/scoop`, chữ ký tách kiểm bằng
  `versions-jwks.json` (kid `tsu-versions-2026`) HỢP LỆ.
- **Ngày**: 03/12/2026
- **Ghi chú cho phiên gửi**: bộ quy ước repo này vẫn ở `v12.1.0`; sync `13.14.0` đi cùng Phase HD9R.

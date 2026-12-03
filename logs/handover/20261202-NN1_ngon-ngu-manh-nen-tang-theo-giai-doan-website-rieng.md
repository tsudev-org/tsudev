# PHIẾU - NN1: ngôn ngữ mạnh, nền tảng theo giai đoạn, website sản phẩm riêng (bộ quy ước v11.0.0 + v11.1.0)

- **Mã phiếu**: 20261202-NN1 - **Từ**: phiên điều phối (tsumind-standards) - **Đến**: phiên repo `tsudev`
- **Trạng thái**: ĐÓNG 03/12/2026 (khai báo xong; khoảng trống ⇒ `docs/PLAN.md` Phase NN1b) - **Gốc**: chủ dự án yêu cầu 02/12/2026; bộ quy ước phiếu `20261202-NN1`, `20261202-PH1`
- **Ưu tiên**: thường - làm sau việc đang dở; khai báo (mục 2) là PR nhỏ, phần thiếu thành Phase riêng trong `docs/PLAN.md`

## 1. Đồng bộ

`./scripts/sync-standards.sh --ref v11.1.0` (hai lượt), đọc CHANGELOG mục 11.0.0 + 11.1.0 ("Hướng dẫn nâng cấp").
Áp ngay (đã có trong `~/.claude/CLAUDE.md`): `AGENT_PROTOCOL.md` 4.3.1 ngưỡng ngữ cảnh 60/75/85% ⇒ bàn giao rồi dừng; 7.1 phối hợp giữa phiên.

## 2. Việc

### 2.1. Ngôn ngữ mạnh + kiến trúc bảo mật, nền tảng theo giai đoạn (`LANGUAGE_SELECTION.md` v3.0.0 mục 5.2, 5.3)

- `docs/ARCHITECTURE.md` (tạo nếu chưa có) thêm mục **"Nền tảng theo giai đoạn"**: loại sản phẩm, GĐ1/GĐ2/GĐ3 theo bảng 5.3, GĐ hiện tại,
  nền tảng ĐÃ phát hành (giữ nguyên, không gỡ - điểm 4), cổng sang GĐ kế (điểm 2). Đảo thứ tự ⇒ ghi lý do + AKB `decision` (điểm 6).
- `AGENTS.md` mục B.1: 2 dòng mới (theo `templates/AGENTS.downstream.md`): "Nền tảng theo giai đoạn", "Website sản phẩm".
- Đối chiếu 6 quy tắc mục 5.2 (`strict`, mã đọc dữ liệu không tin cậy an toàn bộ nhớ + fuzz, Rust `forbid(unsafe_code)` ở lõi,
  cảnh báo = lỗi trong CI, `docs/THREAT_MODEL.md`, định dạng/giao thức mới mang phiên bản + tên thuật toán). Khoảng trống ⇒ Phase trong
  `docs/PLAN.md`; bật cảnh báo = lỗi ở **PR riêng** sau khi sửa hết cảnh báo. KHÔNG viết lại stack đang chạy (mục 8 điểm 5).
- CI: không gỡ job/`ios/` đã có; không thêm job cho nền tảng chưa tới giai đoạn (điểm 3).

### 2.2. Website gốc hệ sinh thái

- Repo này là trang chủ hệ sinh thái (không phải website sản phẩm). Áp mục 5.1 điểm 5 (kỹ thuật/SEO/header bảo mật) cho chính trang; trang
  danh bạ `/apps` hiển thị giai đoạn nền tảng từng sản phẩm ("Có trên ..." / "Sắp có trên ...") lấy từ khai báo của repo sản phẩm.

## 3. Ranh giới

- Chỉ sửa repo này; giữ khoá ký/updater, định danh app (đổi định danh ⇒ bẫy thư mục dữ liệu `TSUMIND_MIGRATION.md` 0.5.1), tên cũ được bảo vệ.
- Việc chạm repo khác ⇒ phiếu ở repo đó + nhắn phiên giữ nó (`AGENT_PROTOCOL.md` 7.1). Cái hay có tác động toàn hệ ⇒ phiếu cho bộ quy ước.

## 7. Kết quả (phiên repo điền)

- GĐ hiện tại / GĐ1-2-3: website gốc hệ sinh thái - chỉ Website (hàng "Web app" bảng 5.3 v4.0.0), đang ở Website; không job
  macOS/iOS/Linux. Khai ở `docs/ARCHITECTURE.md` (đổi tên từ `docs/architecture.md` - cổng 5g đọc đúng tên hoa).
- Website (host, kiểu hero, thứ tự khối): `https://tsumind.com`; hero bố cục `cong` + hoạ tiết `quang-sang`; hero → Sản phẩm →
  Dự án → Bài viết nổi bật → "Tải về rồi mà Windows cảnh báo?". Trang gốc nên áp 5.1 điểm 5, không áp điểm 1-4.
- Khoảng trống 5.2 → Phase: quy tắc 3 (Rust trust-crypto: FFI chưa tách mô-đun, chưa clippy/audit trong CI) và 5 (chưa có
  `docs/THREAT_MODEL.md`) ⇒ Phase **NN1b**. Quy tắc 1, 2, 4, 6 đạt.
- PR: nhánh `docs/nn1-nen-tang-giai-doan` (03/12/2026).

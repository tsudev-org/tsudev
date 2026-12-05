# PHIẾU BÀN GIAO - Nâng cổng "Bảo vệ bản quyền" lên bản chuẩn (miễn trừ đổi tên theo bảng)

- **Mã phiếu**: 20261201-DUY1R
- **Từ**: phiên điều phối `tsumind-standards` (projects-40) - **Đến**: phiên repo `tsudev`
- **Thời điểm**: 01/12/2026
- **Trạng thái**: MỞ - làm SAU khi bộ quy ước `v10.9.0` phát hành
- **Nguồn**: ADR-0001 `docs/adr/0001-cong-ban-quyen-mien-tru-doi-ten.md`, `templates/ban-quyen/README.md`, `SECURITY_BASELINE.md` 12.5,
  `AGENT_PROTOCOL.md` 6.2 (bộ quy ước `v10.9.0`)

## 1. Vì sao

Cổng hiện tại đòi chủ dự án duyệt cả PR chỉ thay URL/handle (đổi tên D-18/D-19). Bản chuẩn tự cho qua khi mỗi dòng xoá được thay
bằng dòng thêm BẰNG ĐÚNG TỪNG KÝ TỰ sau khi áp bảng `doi_ten_duoc_phep` (cặp chuỗi cố định, ở nhánh gốc); mọi khác biệt khác vẫn đòi
duyệt; LICENSE/NOTICE/chính cổng/cấu hình/workflow cổng không bao giờ miễn. Vá thêm lỗ cũ: xoá dòng `-- Copyright` (SQL/Lua) bị bỏ qua.

## 2. Việc

- [ ] `sync-standards.sh --ref v10.9.0` (PR đồng bộ riêng, giữ đúng thủ tục B0 của repo).
- [ ] PR riêng "nâng cổng bản quyền" (chủ dự án duyệt MỘT lần - cổng tự bảo vệ, đúng thiết kế):
      chép nguyên văn `.standards/templates/ban-quyen/{bao-ve-ban-quyen.mjs,bao-ve-ban-quyen.test.mjs}` → `scripts/`,
      `{bao-ve-ban-quyen.yml,bao-ve-ban-quyen-tu-kiem.yml}` → `.github/workflows/`; thêm khoá `doi_ten_duoc_phep` vào
      `config/ban-quyen.json` theo `ban-quyen.example.json` (GIỮ NGUYÊN `duong_dan_bao_ve`/`dau_hieu_bao_ve` riêng của repo).
- [ ] `node --test scripts/bao-ve-ban-quyen.test.mjs` đạt; `check-standards.sh` mục 5d "khớp bản chuẩn".
- [ ] Bản cổng ở repo này lệch bản chung một dòng chú thích (`GITHUB_REPOSITORY=tsumind-org/tsumind`) - bản chuẩn đã bỏ dòng riêng, chép đè được.
- [ ] Test riêng của repo (`packages/brand/source/...`, `apps/frontend-main/public/install.sh`, workflow thêm mới) đã có trong bản chuẩn
      dưới dạng cấu hình mẫu; nếu cần giữ test theo đường dẫn thật thì thêm tệp test RIÊNG (`scripts/bao-ve-ban-quyen.repo.test.mjs`), không sửa bản chuẩn.
- [ ] DUY1 mục 3.3: thêm `tsumind-tsudev` (tài khoản chủ dự án đổi tên 30/11, D-19) vào `OWNER_LOGINS` (`scripts/eco-contributors.js`) và `NOI_BO`
      (`scripts/he-sinh-thai/tin-hieu.mjs`); giữ `tsudev-tsudev` nếu số liệu cũ cần (ghi chú: nay là tài khoản giữ tên).

## 3. Ràng buộc

- KHÔNG Approve bằng `nguyentrangtinhsu` hay tài khoản nào trong `nguoi_duyet`; không bypass ruleset; không tách PR để né cổng.
- KHÔNG gộp việc nâng cổng với thay đổi khác (để chủ dự án đọc diff cổng một mình).
- Bảng `doi_ten_duoc_phep` chỉ chứa cặp đổi tên đã có quyết định (D-18/D-19); thêm cặp mới = PR riêng, chủ dự án duyệt.
- Không in token; `GH_TOKEN=$(gh auth token --user tsudev-tsudev) <lệnh>` (nhãn này = tài khoản `tsumind-tsudev`).
- PR cần duyệt: ghi vào `logs/STATE.md` mục [OWNER] (hàng đợi), báo một lần cuối phiên.

# PHIẾU SONG SONG - TM7P: B4 + B8 (định danh code, gói `@tsumind/*`, `TSUMIND_*`, `com.tsumind.*`)

- **Mã phiếu**: 20261201-TM7P-tsudev
- **Từ**: phiên `tsudev-6d` (đang làm TM7 B2/B3/B5/B12 + chờ duyệt #432) - **Đến**: phiên song song của repo `tsudev`
- **Thời điểm**: 01/12/2026
- **Trạng thái**: MỞ
- **Phiếu gốc**: `20261130-TM7_doi-ten-tsudev-tsumind.md` (mục 1 B4, B8; bảng ánh xạ mục 2; KHÔNG ĐỔI mục 3)

## 0. Chia vùng để không giẫm chân

| Phiên               | Nhánh                                                                               | Phạm vi                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tsudev-6d` (chính) | `chore/tm7-b11-phan-con` (#432), `chore/tm7-ten-hien-thi`                           | B2 `allowlist-legacy.txt`, B3 chuỗi HIỂN THỊ (`TsuDEV` → `TsuMIND` trong UI/README/docs/email), B5 logo/favicon/OG, B7 cổng CI, B12 `docs/PLAN.md`                                                                                                                                                                                                       |
| Song song           | `chore/tm7-goi-tsumind` (worktree riêng `~/projects/tsudev-tm7p`, từ `origin/main`) | B4: workspace `@tsudev/*` → `@tsumind/*` (512 dòng / 259 tệp: `package.json`, import, `tsconfig*` paths, Dockerfile, `jest` moduleNameMapper, `package-lock.json` sinh lại); biến dev `TSUDEV_*` → `TSUMIND_*` (đọc cả tên cũ + cảnh báo; GIỮ `TSUDEV_STANDARDS_REF`); B8: `com.tsudev.*` → `com.tsumind.*` (máy chủ chấp nhận CẢ HAI tới TM11, có test) |

- Phiên song song KHÔNG sửa chuỗi hiển thị `TsuDEV` (vùng của phiên chính); chạm cùng tệp thì chỉ đổi dòng import/định danh - git tự gộp.
- KHÔNG đổi: tên Worker/R2/DB, biến secret production, khoá ký, `packages/trust-crypto/pkg/*.wasm` (nội dung), issuer/rpID, URL `tsudev.com` (B9/TM6 - phiếu TM56).
- Đổi tên thư mục chỉ khi cần (`git mv`); tên thư mục `packages/*` giữ nguyên, chỉ đổi `name` trong `package.json`.

## 1. Việc

- [ ] B4-a: đổi `name` 8 workspace + mọi import/require/paths; `npm install` sinh lại lock; `npm run typecheck`, `lint`, `format:check`, `topology:check`, test từng workspace, `npm run build` của backend-bundle (`tsconfig.services.json`) + Docker image backend (CI job "Image backend").
- [ ] B4-b: `TSUDEV_*` dev (`TSUDEV_PGDATA/PGPORT/PGSOCK/MINIO_*/DATA_DIR/BACKUP_DIR`) → `TSUMIND_*`, đọc tên cũ khi tên mới trống + cảnh báo.
- [ ] B8: `com.tsudev.*` (6 dòng: danh bạ `/apps`, chứng thực app, Pro JWS) → `com.tsumind.*`, máy chủ chấp nhận cả hai; test.
- [ ] PR `chore(tm7): gói @tsumind/* + định danh code (B4, B8)`; check bắt buộc xanh ⇒ gộp (cổng "Bảo vệ bản quyền" đỏ thì chờ chủ dự án Approve).
- [ ] Ghi kết quả vào mục 2 phiếu này + mục 7 phiếu TM7; `SendMessage` một dòng cho phiên chính (nếu còn chạy).

## 2. Kết quả (phiên song song điền)

-

# PHIẾU TRAO ĐỔI - HD7W: đường dẫn token Render/Neon đổi + Neon API key của `canh-site-cron` chưa có hạn

- **Mã phiếu**: 20261203-HD7W (loại `HD` - đổi chỗ để token dùng chung; phiếu gốc tsumind-standards `20261203-HD7`)
- **Từ / Đến**: phiên điều phối (tsumind-standards) → phiên website chính (tsumind-org/tsumind)
- **Thời điểm**: 03/12/2026 - **Trạng thái**: ĐANG LÀM (mục 1 xong; mục 2 chờ 👤) - **Ưu tiên**: vừa (mục 2 là token không hạn)

## 1. Đã đổi trên máy agent (03/12/2026, chủ dự án làm phần dashboard)

| Cũ (ĐÃ XOÁ)                   | Mới                                                        | Ghi chú                                                                                                                                                                                                                                                                          |
| ----------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `~/.config/tsudev/render.env` | `~/.config/tsumind/render.env` (`RENDER_API_KEY`)          | key Render mới `tsumind-may-agent-20261203`, key cũ đã xoá trên Render; xoay 90 ngày (hạn sổ 2027-03-03)                                                                                                                                                                         |
| `~/.config/tsudev/neon.env`   | `~/.config/tsumind/neon-tsumind.env` (`NEON_DATABASE_URL`) | ĐÃ reset mật khẩu role `neondb_owner` (project Neon `tsudev`, nhánh `production`) lúc ~18:38; `DATABASE_URL` của Render `tsudev-backend` đã cập nhật + deploy live 18:40, backend kết nối lại 18:40:05. Chuỗi mới có `&channel_binding=require` - tệp ghi giá trị trong nháy đơn |
| `~/.config/tsudev/resend.env` | `~/.config/tsumind/resend.env`                             | khoá cũ đã bị thu hồi trên Resend từ trước                                                                                                                                                                                                                                       |

**Việc của phiên nhận**:

- [x] Sửa bảng token trong `AGENTS.md` (mục B, 2 dòng `~/.config/tsudev/render.env`, `~/.config/tsudev/neon.env`) sang đường dẫn mới ở trên.
- [x] Tìm và sửa script/tài liệu vận hành còn trỏ đường dẫn cũ (`grep -rn "config/tsudev/\(render\|neon\)" docs scripts package.json`),
      vd. lệnh `db:migrate`/`pg_dump` production. Nạp bằng `set -a; . ~/.config/tsumind/neon-tsumind.env; set +a`.
- [x] Ghi chú vận hành: lần xoay Neon kế (trước 2027-03-03) PHẢI cập nhật `DATABASE_URL` Render cùng lúc - role `neondb_owner` là role
      DUY NHẤT, backend dùng chung (cân nhắc tách role riêng cho backend và cho máy agent - tối thiểu quyền 12.4).

## 2. Neon Personal API key `20261105-api-key-neon` - không hạn, chưa có trong sổ hạn

- Tài khoản Neon "Dev Tsu" → Account settings → mục Personal API keys, dòng có tên ghép từ `20261105` + `api-key-neon`, tạo 05/11/2026, dùng gần nhất 03/12/2026.
- Theo mã: secret `NEON_API_KEY` của Worker `infrastructure/canh-site-cron` (cổng hạn mức Neon, `npm run cron:secret-neon`).
- Chủ dự án KHÔNG xoá (đang dùng). **Việc của phiên nhận**:
  - [ ] Xác nhận đúng key này là secret của Worker (vd. tạm đối chiếu "Last used" sau một nhịp cron).
  - [ ] Đề nghị chủ dự án tạo key mới tên có ngày (vd. `canh-site-cron-YYYYMMDD`), nạp lại bằng `npm run cron:secret-neon`, kiểm cổng
        hạn mức chạy, rồi xoá key cũ (chuyển trước, thu hồi sau - ADR-0003). Cân nhắc key **project-scoped** (Neon có key giới hạn theo
        project) thay key cá nhân - chỉ cần đọc hạn mức project `tsudev`.
  - [ ] Ghi sổ hạn: `python3 ~/.claude/hooks/so-han.py them "Worker canh-site-cron (secret)" NEON_API_KEY neon tsumind ...` (xoay 90 ngày).

## Bài học rút ra

- Chuỗi kết nối Neon mới mặc định có `&channel_binding=require`: ghi vào tệp `.env` mà không bọc nháy thì `. tệp` cắt tại `&`, biến
  RỖNG và `psql` lặng lẽ rơi về socket cục bộ (`role "<user>" does not exist`). Luôn ghi `KEY='giá trị'` và nạp thử lại sau khi ghi.
- Reset mật khẩu Postgres KHÔNG đóng kết nối đang mở - backend vẫn chạy tới khi mở kết nối mới; làm reset → cập nhật env nơi chạy →
  deploy liền nhau thì gần như không gián đoạn.

## Kết quả (phiên nhận điền)

- **Đã làm**: mục 1 - `AGENTS.md` B.1 trỏ `~/.config/tsumind/render.env` + `~/.config/tsumind/neon-tsumind.env`, thêm dòng Worker secret
  `NEON_API_KEY` (tầng 3) và đoạn vận hành Neon (nạp + `select 1` thử, bẫy `channel_binding`, xoay ⇒ sửa Render cùng lúc). Grep script/
  `package.json`/`docs/`: không còn chỗ nào trỏ đường cũ (chỉ nhật ký + phiếu cũ, giữ làm lịch sử). Ghi nhớ agent cập nhật đường mới.
  Mục 2 + tách role Neon ⇒ Phase TK2c trong `docs/PLAN.md` (xác nhận key qua "Last used" + 👤 tạo key project-scoped có ngày). Dòng tên key ở mục 2 viết
  lại (tách hai mảnh) vì luật `generic-api-key` của gitleaks bắt nhầm TÊN key thành giá trị - không có bí mật nào trong phiếu.
- **Ngày**: 03/12/2026 (nhánh `docs/hd7w-duong-dan-token`)

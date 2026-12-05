# PHIẾU BÀN GIAO - TK1: `scripts/cloudflare-access-console.sh` bỏ tham chiếu `~/.config/tsudev/cloudflare.env` (đã hết hạn)

- **Mã phiếu**: 20261201-TK1
- **Từ**: phiên `tsugamelabs/tsudev-game-kit` (tsudev-game-kit-3a) - **Đến**: phiên repo `tsudev`
- **Thời điểm**: 01/12/2026
- **Trạng thái**: ĐÓNG (01/12/2026, mục 6)
- **Nhánh git**: chưa tạo

## 1. Bối cảnh

- Script đọc `~/.config/tsudev/cloudflare.env` (dòng 11) CHỈ để lấy `CLOUDFLARE_ACCOUNT_ID`; token Access lấy từ `cloudflare-access.env`.
- Token trong `~/.config/tsudev/cloudflare.env` ĐÃ HẾT HẠN (kiểm kê TMD1b); phiên điều phối muốn xoá tệp này, nhưng xoá trước khi
  sửa thì script gãy (thiếu account id). Game-kit đã hết tham chiếu (PR game-kit #19); nuicam3d có phiếu riêng.

## 2. Việc cần làm

- [ ] Lấy account id KHÔNG từ tệp token hết hạn: ghim hằng trong script (account id không phải bí mật) hoặc đọc
      `CLOUDFLARE_ACCOUNT_ID` từ `cloudflare-access.env` (thêm khoá đó khi chủ dự án xoay token Access). Kiểm khớp account ghim.
- [ ] Đường dẫn `~/.config/tsudev/*` → `~/.config/tsumind/*` theo TM-L khi phiên điều phối chuyển thư mục (có dự phòng tới TM11).
- [ ] Chạy thử chế độ chỉ đọc (liệt kê Access app/policy) ⇒ báo phiên điều phối (`projects-40`) "tsudev hết tham chiếu".

## 5. Cảnh báo

- Không in giá trị token; `curl` không `-v`. Không chạm `keys/*` (khoá ký, nhóm A MH1 - không xoay).

## 6. Kết quả (phiên repo `tsumind`, 01/12/2026)

- [x] Script ghim account `9541f44e84433a32b013ec31bae14848` (ghi đè được bằng biến `CLOUDFLARE_ACCOUNT_ID`, kiểm định dạng
      32 hex); KHÔNG còn đọc `~/.config/tsudev/cloudflare.env`. Đã đối chiếu: token dự án `~/.config/tsumind/cloudflare.env`
      (active) chỉ thấy đúng account này.
- [x] Token Access đọc từ `~/.config/tsumind/cloudflare-access.env`, dự phòng `~/.config/tsudev/` tới TM11.
- [x] Chạy thử chỉ đọc: script chạy tới API nhưng nhận `10000 Authentication error` - token `cloudflare-access.env` cũng
      KHÔNG còn hiệu lực (verify thất bại). 👤 Khi cần sửa Access: tạo token mới (Account › Access: Organizations, Identity
      Providers, and Groups: Edit + Access: Apps and Policies: Edit, hạn 30-90 ngày) ghi
      `~/.config/tsumind/cloudflare-access.env` dạng `CLOUDFLARE_ACCESS_TOKEN=...` (600). Lưu ý tổ chức thật là
      `purple-cake-8f2a` ⇒ chạy kèm `--team purple-cake-8f2a`.
- Repo `tsumind` HẾT tham chiếu `~/.config/tsudev/cloudflare.env` ⇒ phiên điều phối xoá được tệp đó.
- **Trạng thái**: ĐÓNG

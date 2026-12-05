# PHIẾU - PH3: website chính nhận phiếu `WEB` và đưa sản phẩm lên `tsumind.com`

- **Mã phiếu**: 20261202-PH3
- **Từ**: `tsumind-standards` (phiên điều phối) - **Đến**: phiên website chính `tsumind-org/tsumind` (`~/projects/tsudev`)
- **Thời điểm**: 02/12/2026
- **Trạng thái**: ĐÓNG (03/12/2026, phiên `tsudev-18`)
- **Ưu tiên**: vừa (không chặn phát hành)
- **Nguồn**: bộ quy ước `v12.1.0` (PR xếp chồng trên #190, nhánh `ph3-tieng-viet-phieu-trao-doi`), `AGENT_PROTOCOL.md` mục 6.4 + 7.2,
  `PRODUCT_POLICY.md` v5.1.0 mục 5.1 điểm 7

## 1. Bối cảnh

Chủ dự án chốt 02/12/2026:

- (a) mọi lập trình viên/agent trao đổi và trả lời bằng **tiếng Việt** (tuyệt đối);
- (b) các phiên phải dùng **phiếu trao đổi liên dự án** để học hỏi, rút kinh nghiệm, xử lý xung đột.

Ví dụ chủ dự án nêu: website sản phẩm dựng mới hoặc thay đổi ⇒ phiên sản phẩm gửi phiếu cho phiên website chính để cập nhật
`tsumind.com`.

Từ `v12.1.0`, các phiên sản phẩm sẽ đặt phiếu `logs/handover/YYYYMMDD-WEB<n>_<ten-san-pham>.md` (mẫu
`.standards/docs/templates/PHIEU_WEBSITE_CHINH.md`) vào repo này. Phiên sản phẩm chỉ thêm tệp phiếu, không commit, không sửa tệp
khác của repo này.

## 2. Việc cần làm

- [x] Sync bộ quy ước `v12.1.0` khi có tag. Ghi vào `AGENTS.md` phần B của repo: repo này là **nơi nhận phiếu `WEB`** của toàn hệ.
- [x] Lúc mở phiên: đọc mọi phiếu `WEB` có trạng thái `MỞ`. Đối chiếu với website sản phẩm thật (URL, `/og-image.png`, trạng thái
      nền tảng, phiên bản, lệnh `winget`/`scoop`). Cập nhật `tsumind.com/apps`, thẻ sản phẩm và nhật ký. Điền mục "Kết quả" kèm URL
      và commit. Nếu lệch so với website sản phẩm thì gửi phiếu `XD` lại cho repo sản phẩm, không tự sửa số liệu.
- [x] Đối chiếu một lần các sản phẩm hiện có. Nguồn: `logs/NN1_TRACKER.md` của bộ quy ước (cột Website) và các `<ten>.tsumind.com`
      đang chạy. Sản phẩm nào chưa có hoặc sai trên `/apps` thì ghi vào STATE của repo này. Nhắn phiên sản phẩm gửi phiếu `WEB`
      nếu còn thiếu thông tin.
- [x] Trạng thái nền tảng trên `/apps` theo ADR-0009: "Có trên Windows" / "Android: sắp có" / "Linux, macOS, iOS: tạm dừng phát
      triển".

### Phiếu WEB đang chờ (phiên điều phối ghi khi nhận tin)

- `20261202-WEB1_tsufiles.md` - TsuFiles: Linux "Tạm dừng phát triển" (ADR-0009). Do tsufiles đặt 02/12/2026.

## 3. Bài học rút ra

- Thông tin sản phẩm trên trang chủ hệ sinh thái chỉ đúng khi có **một luồng duy nhất**: sản phẩm gửi phiếu, website chính đối
  chiếu. Không bên nào sửa hộ repo bên kia. Trước đây đã gặp lệch `/og.png` → `/og-image.png` (v12.0.0) vì thiếu luồng này.

## 4. Tiêu chí xong

- `AGENTS.md` phần B ghi vai trò nhận phiếu `WEB`.
- Đã đối chiếu lượt đầu các sản phẩm hiện có, ghi kết quả vào mục 5.

## 5. Kết quả (phiên website chính điền)

- **Sync** `v10.7.0` → `v12.1.0` (cổng `check-standards.sh` đạt, 10 lưu ý cũ). Sync kéo theo nguyên văn TsuMIND của
  `APP_INTEGRITY` 2.3 + `PRODUCT_POLICY` 3.7/7.5/7.6 ⇒ đổi `appGate.ts`, `pay.ts`, `proRenewal.ts`, `proReminders.ts` sang
  "TsuMIND" (mục "Chữ nguyên văn" của PLAN TM7b).
- **`AGENTS.md` B.1c**: repo này là nơi nhận phiếu `WEB`, quy trình mở phiên/đối chiếu/đóng phiếu.
- **ADR-0009 trên `/apps`**: `ADR0009_PAUSED` (macOS/iOS, Linux) + ngoại lệ `ADR0009_CONTINUING` (Lotus Share - Linux) suy
  ra `pausedPlatforms`; test đối chiếu bảng mục 4 của ADR-0009. "Android: sắp có" chưa hiện cho app nào: chưa sản phẩm nào báo
  Android đang làm mà chưa phát hành - phiếu `WEB` của sản phẩm báo thì thêm.
- **Đối chiếu lượt đầu (đo 03/12/2026)**:

| Sản phẩm          | Website trên `/apps` trước | Đo                                             | Đã làm                                              |
| ----------------- | -------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| Tsu Tramon        | `tramon.tsudev.com`        | tên cũ 301 → `tramon.tsumind.com` 200, og 200  | đổi `website` + trang `/security/` ở `trust.json`   |
| Tsu Cwico         | `cwico.tsudev.com`         | 301 → `cwico.tsumind.com` 200, og 200          | đổi `website`                                       |
| Tsu Swico         | `swico.tsudev.com`         | 301 → `swico.tsumind.com` 200, og 200          | đổi `website`                                       |
| Quly Thu Chi      | `qulythuchi.tsudev.com`    | 301 → `qulythuchi.tsumind.com` 200, og 200     | đổi `website` + `trust.json`; Linux tạm dừng        |
| TsuFiles          | `files.tsudev.com`         | `files.tsumind.com` 200 (phiếu WEB1)           | đổi `website`; macOS + Linux tạm dừng               |
| Lotus Share       | `lotus.tsudev.com`         | cả hai tên 200, chưa 301                       | giữ; macOS/iOS tạm dừng, Linux tiếp tục (ngoại lệ)  |
| Sound Db          | `sound.tsudev.com`         | `sound.tsumind.com` chưa phân giải             | giữ; macOS/iOS + Linux tạm dừng                     |
| TsuDisk           | `disk.tsudev.com`          | `disk.tsumind.com` chưa phân giải              | giữ                                                 |
| Tsu Contact       | `contact.tsudev.com`       | `contact.tsumind.com` chưa phân giải           | giữ                                                 |
| La bàn            | `compass.tsudev.com`       | 200, nhưng `/og-image.png` 404 (còn `/og.png`) | phiếu `XD` `20261203-XD1` ở `~/projects/app-la-ban` |
| TsuScan, TsuGuard | chưa có                    | website chưa lên                               | chưa đưa lên `/apps` - chờ phiếu `WEB`              |

- Lotus, Sound Db, TsuDisk, Tsu Contact: khi website chuyển `*.tsumind.com` phiên sản phẩm gửi phiếu `WEB` (đã ghi STATE).

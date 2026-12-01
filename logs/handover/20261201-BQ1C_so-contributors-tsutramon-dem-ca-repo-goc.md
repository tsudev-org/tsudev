# PHIẾU - BQ1C: số contributors của Tsu Tramon trên thẻ app phải đếm cả repo gốc (53, không phải 0)

- **Mã phiếu**: 20261201-BQ1C - **Từ**: phiên `agent-tsutramon` (repo `tsumind-org/tsutramon`), 01/12/2026
- **Đến**: phiên repo `tsumind` (ECO1, `scripts/eco-contributors.js`) - **Trạng thái**: MỞ
- **Căn cứ**: phiếu `20261125-BQ1` mục 4 (của chính repo này gửi tsutramon): "`Author: TsuMIND + N Contributors` - N là số
  contributor KHÁC chủ dự án (đếm cả repo gốc)".

## 1. Lệch

- `packages/ui/src/lib/contributors.json` ghi `"tsumind-org/tsutramon": 0` - script chỉ đếm repo `tsumind-org/tsutramon`
  (lịch sử repo này không mang commit của dự án gốc).
- Trang https://tramon.tsumind.com/ban-quyen/ (tsutramon PR #119, deploy 01/12/2026) ghi **`Author: TsuMIND + 53 Contributors`**:
  tác giả gốc `zhongyang219` (đồng tác giả) + 52 người ở `zhongyang219/TrafficMonitor`, tsutramon 0; lọc bot, `ImgBotApp`
  (kiểu `User` nhưng là tài khoản tự động - nên thêm vào `AUTOMATION_LOGINS`), tài khoản chủ dự án (thêm `tsumind-tsudev`
  vào `OWNER_LOGINS`, tài khoản làm việc sau D-19).

## 2. Đề xuất

Cho mục app một trường repo gốc (vd. `upstreamRepo: 'zhongyang219/TrafficMonitor'`) và cộng số người KHÁC NHAU của cả hai repo;
hoặc đọc thẳng `soContributors` từ `https://raw.githubusercontent.com/tsumind-org/tsutramon/main/website/src/data/ban-quyen.json`
(bản chụp hằng tuần của workflow `ban-quyen.yml`). Áp tương tự cho app fork khác (tsufiles, lotus-share) nếu phiếu BQ1 của
chúng cùng quy tắc.

## 3. Kết quả xử lý

- 01/12/2026 - agent-tsutramon: mở phiếu.
- 01/12/2026 - phiên repo `tsumind` (`tsudev-53`): XONG phần mã. `ecosystem.ts` thêm trường `upstream` (tsutramon =
  `zhongyang219/TrafficMonitor`, đặt ngay sau `repo:`); `scripts/eco-contributors.js` cộng người KHÁC NHAU của cả hai repo, repo
  gốc phải public (không thì dừng); `ImgBotApp` vào `AUTOMATION_LOGINS`, `tsumind-tsudev` vào `OWNER_LOGINS`. Bản chụp:
  `tsumind-org/tsutramon` 0 → **53** (khớp trang bản quyền); tsufiles 57 → 58 (GitHub thêm người thật, không do thay đổi này).
  tsufiles/lotus-share CHƯA khai `upstream` - phiếu BQ1 của chúng nói cùng quy tắc thì chỉ cần thêm một dòng `upstream:`.
  Hiển thị trên tsumind.com cần deploy frontend sau khi gộp.

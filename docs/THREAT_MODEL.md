# THREAT_MODEL.md - tsumind.com

> Trạng thái: **khung tối thiểu** (03/12/2026, phiếu RQ1) - chỉ có mục rủi ro chấp nhận mà quy trình dọn cảnh báo
> (`.standards/docs/SECURITY_BASELINE.md` mục 4.5) đòi trước khi dismiss. Mô hình STRIDE đầy đủ tổng hợp từ
> [`security-plan.md`](security-plan.md) + ADR là việc của Phase NN1b (`docs/PLAN.md`). Tới lúc đó, kế hoạch an toàn
> thông tin và các khoảng trống đo được vẫn nằm ở `docs/security-plan.md`.

## Rủi ro chấp nhận / cảnh báo đã dismiss

Mỗi dòng: cảnh báo (công cụ, luật, vị trí) - vì sao không sửa ở mã - điều kiện mở lại. Dismiss trên GitHub PHẢI trích
đúng mục ở đây.

### RC-1 - CodeQL `js/file-access-to-http` ở `scripts/eco-contributors.js` (cảnh báo #168, #169)

- **Luồng bị báo**: tên repo đọc từ `packages/ui/src/lib/ecosystem.ts` (tệp trong repo) đi vào URL `api.github.com/repos/<repo>`.
- **Vì sao chấp nhận**: đó chính là chức năng của script (đếm contributors của các repo trong danh bạ, chạy tay hoặc trong
  workflow hằng tuần). Dữ liệu là tệp đã qua review trong repo, không phải đầu vào người dùng; mọi tên repo phải khớp
  `REPO_RE`/`UPSTREAM_RE` (chỉ `tsumind-org/*`, `tsudev-tsudev/*` không mang tên cũ) trước khi gửi, nên không dựng được URL
  tới máy chủ khác hay đường dẫn API khác. Không gửi nội dung tệp nào ngoài tên repo.
- **Dismiss**: "Won't fix" kèm trích "THREAT_MODEL.md RC-1".
- **Mở lại khi**: script đọc thêm nguồn dữ liệu ngoài repo, hoặc bỏ/nới `REPO_RE`.

### Không dismiss

- **Scorecard `Branch-Protection`** (#107): quy trình, không sửa được bằng mã ở repo; ruleset do phiên điều phối áp theo
  ADR-0011 bộ quy ước (1 người duyệt, 0 bypass). Để mở tới khi ruleset được áp.

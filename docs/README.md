# Tài liệu TsuMIND - mục lục định tuyến

Đọc **chọn lọc** theo vùng công việc. Không nạp cả thư mục: mỗi file thừa là
token trả tiền mà không dùng đến.

| Đang làm việc ở đâu                                         | Đọc file nào                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Mới vào repo, cần bản đồ tổng thể                           | [ARCHITECTURE.md](ARCHITECTURE.md)                                                 |
| Dựng môi trường, chạy local, gỡ lỗi khởi động               | [development.md](development.md)                                                   |
| Địa chỉ nào là chính tắc, hình dạng đường dẫn               | [url-convention.md](url-convention.md)                                             |
| Đăng nhập, mật khẩu, 2FA, passkey, RBAC                     | [auth.md](auth.md)                                                                 |
| Viết/chạy test, E2E presign-upload                          | [testing.md](testing.md)                                                           |
| **Quy tắc** giao diện (hệ sinh thái, KHÔNG SỬA)             | [../.standards/docs/DESIGN_SYSTEM.md](../.standards/docs/DESIGN_SYSTEM.md)         |
| Repo này hiện thực quy tắc đó bằng file nào                 | [design-system.md](design-system.md)                                               |
| Cấu trúc thư mục chuẩn (hệ sinh thái, KHÔNG SỬA)            | [../.standards/docs/PROJECT_STRUCTURE.md](../.standards/docs/PROJECT_STRUCTURE.md) |
| _(hồ sơ đã đóng)_ hai mã màu chuẩn không đạt WCAG           | [token-upstream-proposal.md](token-upstream-proposal.md)                           |
| _(hồ sơ đã đóng)_ cây thư mục monorepo                      | [structure-upstream-proposal.md](structure-upstream-proposal.md)                   |
| Đưa lên production, biến môi trường, CI                     | [deployment.md](deployment.md)                                                     |
| Trạm điều hành `console.`: lớp khoá, dựng, đo, sự cố        | [console-access.md](console-access.md)                                             |
| Hạn mức gói miễn phí, van chi phí                           | [free-tier.md](free-tier.md)                                                       |
| Nhận báo động khi site hỏng (Telegram)                      | [alerting.md](alerting.md)                                                         |
| Token API Cloudflare: tạo, sửa, lưu tệp, kiểm               | [cloudflare-tokens.md](cloudflare-tokens.md)                                       |
| Phát hành app: tải lên R2, niêm phong, ký Ed25519           | [release-signing.md](release-signing.md)                                           |
| Kế hoạch an toàn thông tin + Trung tâm an ninh phát hành    | [security-plan.md](security-plan.md)                                               |
| Mô hình mối đe doạ + rủi ro chấp nhận (khung, RQ1)          | [THREAT_MODEL.md](THREAT_MODEL.md)                                                 |
| Hồ sơ OpenSSF Best Practices (tự chứng nhận, có bằng chứng) | [best-practices.md](best-practices.md) · [`.json`](best-practices.json)            |
| Vì sao repo mất Diễn đàn/Chợ/Tin nhắn                       | [refactor-personal-site.md](refactor-personal-site.md)                             |
| Vì sao chỉ còn một cổng vào ở dev                           | [refactor-network-topology.md](refactor-network-topology.md)                       |
| _(hồ sơ đã đóng - Con dấu gỡ 04/11/2026)_ chế độ mời        | [refactor-trust-invite-access.md](refactor-trust-invite-access.md)                 |
| _(hồ sơ đã đóng - Toà soạn gỡ 29/10/2026)_ Newsroom         | [refactor-newsroom-agents.md](refactor-newsroom-agents.md)                         |
| Kế hoạch tái cấu trúc Q4/2026 (xong 05/11/2026)             | [refactor-tsudev-2026-q4.md](refactor-tsudev-2026-q4.md)                           |
| Logo, favicon, avatar                                       | [../packages/brand/README.md](../packages/brand/README.md)                         |
| Hạ tầng Cloudflare/giám sát (kế hoạch)                      | [../infrastructure/README.md](../infrastructure/README.md)                         |

## Tài liệu viết HOA là quy ước dùng chung, và chúng KHÔNG nằm ở đây

Quy ước dùng chung của hệ sinh thái sống trong [`.standards/`](../.standards/) -
bản sao chỉ-đọc đồng bộ từ repo `tsudev-standards`, phiên bản ghi ở
[`.standards-version`](../.standards-version). Từ 24/08/2026 (QU-STD-2) thư mục
`docs/` **không còn giữ bản sao nào** của chúng: hai bản `DESIGN_SYSTEM.md` và
`PROJECT_STRUCTURE.md` từng nằm ở đây là v1.0.0 đã lỗi thời trong khi
`.standards/` đã đi tiếp, nên chúng bị xoá thay vì để hai nguồn nói khác nhau.
Cần quy ước nào thì đọc thẳng `.standards/docs/`, đừng chép về.

`.standards/` **bất khả xâm phạm**: chỉ đọc-hiểu-tuân thủ. Cần đổi quy ước thì mở
đề xuất ở repo trung tâm theo [`.standards/docs/SYNC.md`](../.standards/docs/SYNC.md)
mục 1, rồi đồng bộ xuống. Hai đề xuất đã đi trọn đường đó và **đã được nhận vào
v2.8.0** - hồ sơ giữ ở hai file `*-upstream-proposal.md` trong bảng trên, làm ví
dụ mẫu cho lần sau.

Quy tắc phân biệt: file viết HOA = quy tắc chung cho cả hệ sinh thái; file viết
thường = hiện trạng của riêng repo này. Khi hai bên nói khác nhau, file viết
thường phải ghi rõ mâu thuẫn và cách hoà giải, đừng im lặng đi đường riêng.

## Đặc tả gốc

[`documents-tsudev.md`](../documents-tsudev.md) ở thư mục gốc là **đặc tả kỹ
thuật (TSD)** do chủ dự án ban hành - tài liệu **yêu cầu**, không phải mô tả
hiện trạng. Khi TSD và mã nguồn mâu thuẫn, mã nguồn là hiện trạng còn TSD là
đích đến; chênh lệch đáng kể được ghi ngay trong file đó.

## Quy ước của thư mục này

- Mỗi file trả lời **một** câu hỏi vận hành, đặt tên theo câu hỏi đó.
- Viết hiện trạng đã kiểm chứng. Ý tưởng/lộ trình thuộc về `documents-tsudev.md`
  hoặc issue, không nằm ở đây.
- Không lưu nhật ký hội thoại, báo cáo "tôi vừa làm gì", hay danh sách
  "bước tiếp theo tôi có thể làm". Tài liệu là trạng thái, không phải biên bản.

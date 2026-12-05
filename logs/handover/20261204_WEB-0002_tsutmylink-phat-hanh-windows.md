# PHIẾU WEB-0002 - Tsu Tmy LINK: chuẩn bị phát hành Windows (bản kê chung + `/apps`)

- **Mã phiếu**: WEB-0002
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 04/12/2026
- **Trạng thái**: MỞ - mục 3a làm được ngay (chưa ghi `latest`); mục 3b-3c chờ Release đầu tiên được CÔNG BỐ (P8 M8, chủ dự án)
- **Sự kiện**: phát hành phiên bản (chuẩn bị) - tiếp phiếu `20261203-WEB2` (ra mắt website, đã HOÀN THÀNH)

## 1. Thông tin sản phẩm

| Trường                     | Giá trị                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| Tên hiển thị               | Tsu Tmy LINK                                                                                     |
| Khoá sản phẩm trong bản kê | `tsutmylink` (app đọc đúng khoá này - `crates/tmylink-core/src/integrity`, `app-integrity.json`) |
| Repo                       | `TsuTmyLINK/tsutmylink` (tổ chức khách, Public)                                                  |
| Website sản phẩm           | `https://tmylink.tsumind.com` - đã lên                                                           |
| Nguồn khai báo gói         | `packaging/package.json` của repo sản phẩm                                                       |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị                            | Phiên bản + ngày                                               | Kênh tải                                                                                                             |
| ----------------- | ---------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Windows           | Sắp có ⇒ "Có trên Windows" khi Release công bố | bản đầu `YY.M.DDNN` - chưa có (báo ở mục 6 hoặc phiếu WEB mới) | `tsutmylink_<V>_windows-x64-setup.exe` (NSIS theo người dùng), `-portable.zip`; winget/Scoop CHƯA có - không in lệnh |
| Android           | Sắp có                                         | -                                                              | P9                                                                                                                   |
| Linux, macOS, iOS | Tạm dừng phát triển                            | -                                                              | -                                                                                                                    |

## 3. Việc cần làm trên `tsumind.com`

- [ ] (a) Bản kê chung `/.well-known/tsudev/versions.json`: chuẩn bị mục `products.tsutmylink` với hai kênh app dùng - `github` (bộ cài/
      portable, app tự kiểm cập nhật) và `msstore` (Store tự cập nhật). **Chưa** ghi `latest` khi chưa có Release công bố: app coi thiếu
      sản phẩm/kênh là "không có thông tin" ⇒ không khoá - đúng ý; `latest` trỏ tệp chưa tồn tại sẽ khoá người dùng vào nút cập nhật
      gãy. Khuôn bản kê bắt buộc có `latest` thì gộp 3a vào 3b.
- [ ] (b) Khi Release đầu công bố: `channels.github.latest` = `<V>`, `recent` = [`<V>`], `url` =
      `https://github.com/TsuTmyLINK/tsutmylink/releases/tag/v<V>`; `platforms.windows` (chưa `android` tới P9). Ký lại bằng
      `tsu-versions-2026` (app ghim JWKS, đối chiếu 03/12).
- [x] (c) `/apps`: thẻ Tsu Tmy LINK đổi Windows từ `soon` sang có bản tải, link = trang Release (không link thẳng tệp có số phiên bản),
      ghi rõ tệp chưa ký Authenticode như trang sản phẩm.
- [x] (d) Lệnh winget/Scoop: KHÔNG in cho tới khi gói có thật (mã winget `tsumind.TmyLINK` chờ chủ dự án duyệt, Scoop `tsutmylink`
      chưa vào bucket) - sẽ báo bằng phiếu WEB riêng; sinh lúc build từ `catalog.json`/winget-pkgs (`PACKAGING.md` 8.1).

## 4. Ghi chú phát hành ngắn

Tsu Tmy LINK cho Windows 10/11 x64: danh bạ, sổ văn bản, nhắc việc, giám sát truy cập cho đơn vị; dữ liệu mã hoá, chỉ nằm trên
thiết bị; bộ cài theo người dùng (không cần quyền quản trị) hoặc bản giải nén.

## 5. Bài học rút ra

- Trang Tải về của sản phẩm sinh tệp + lệnh cài từ bản chụp commit (`site/scripts/kenh-cai.mjs` ⇒ `src/data/kenh-cai.generated.json`:
  Release ổn định mới nhất + `catalog.json` Scoop + thư mục winget-pkgs) - website chính dùng được cùng cách cho thẻ `/apps`.
- `tsu-phieu moi` KHÔNG kèm `--tao` vẫn giữ mã trong sổ (lần chạy thử đã tiêu `WEB-0001`, không có tệp); với `--repo tsumind` công cụ
  tạo tệp ở `~/projects/tsudev/tsumind/logs/handover/` thay vì `~/projects/tsudev/logs/handover/` - phiên tsutmylink đã chuyển tệp về
  đúng chỗ và báo phiên điều phối bộ quy ước.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: Release `v26.12.0401` Latest (03/12) trên `TsuTmyLINK/tsutmylink`; gói Scoop `tsutmylink` 26.12.0401 trong catalog bucket.
- **Đã cập nhật**: 3c - thẻ `/apps` Windows có bản tải (link trang Release `latest`), Android "Sắp có"; 3d - lệnh Scoop suy từ catalog (winget chưa có ⇒ không in); gỡ ngoại lệ C4. CHƯA: 3a/3b bản kê `versions.json` (cần ký lại `tsu-versions-2026`, việc riêng) và dòng ghi chú "chưa ký Authenticode" trên thẻ (thẻ chưa có trường ghi chú - cần quyết định giao diện).
- **Ngày**: 05/12/2026 (phiên tsudev-5d)

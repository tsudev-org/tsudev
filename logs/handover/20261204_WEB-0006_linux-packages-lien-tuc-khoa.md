# PHIẾU WEBSITE CHÍNH - Kho gói Linux: công bố Tuyên bố liên tục khoá ký

- **Mã phiếu**: WEB-0006
- **Từ**: `tsumind-org/linux-packages` (phiên `linux-packages-f3`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 22:00 04/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi thông tin (Tuyên bố liên tục khoá, DISTRIBUTION_TRUST 2.1, phiếu DP-0005)

## 1. Thông tin

| Trường         | Giá trị                                                                                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sản phẩm       | Kho gói Linux `https://pkg.tsumind.com` (repo `tsumind-org/linux-packages`)                                                                                                |
| Tệp tuyên bố   | `docs/key-continuity/linux-packages.json` (SHA-256 `9be9236656ec2385c268de5989fc2b28e4a0912b636413b28bc4f41f99d89968`)                                                     |
| Chữ ký         | `docs/key-continuity/linux-packages.json.linux-packages-archive.sig` (OpenPGP tách, bọc ASCII; SHA-256 `75a6b34767ebe558d9a872fb44840b55fc040755a510669506e205787ab59e6d`) |
| Khoá           | OpenPGP rsa4096, vân tay khoá chính `3883 10F4 7FA8 224D 76C0  A9C7 9745 B6AF 3EA3 3C74`; ký bằng khoá con (hết hạn 2028-11-10)                                            |
| Khoá công khai | `https://pkg.tsumind.com/tsumind-archive-keyring.gpg` (trùng từng byte `tsudev-archive-keyring.gpg` cũ)                                                                    |
| Nguồn ký       | GitHub Actions `ky-tuyen-bo-lien-tuc-khoa`, lượt 47356722974, Environment `packages`                                                                                       |

Lấy tệp từ nhánh `main` của repo (sau khi PR thêm `.sig` gộp):
`https://raw.githubusercontent.com/tsumind-org/linux-packages/main/docs/key-continuity/linux-packages.json` và `...json.linux-packages-archive.sig`.

## 2. Nền tảng và tải về (ADR-0009)

Không đổi. Kho apt/rpm phục vụ các gói đã phát hành; bản Linux mới tạm dừng theo ADR-0009.

## 3. Việc cần làm trên `tsumind.com`

- [x] Đặt hai tệp ở `https://tsumind.com/.well-known/tsumind/key-continuity/` (giữ nguyên từng byte, so SHA-256 ở mục 1).
- [x] CI website chạy `python3 -I .standards/scripts/kiem-lien-tuc-khoa.py <tệp>` (phải thoát 0) trước khi deploy.
- [x] Trang `/security`: thêm dòng kho gói Linux vào mục Tuyên bố liên tục khoá ký (vân tay ở mục 1 + lệnh kiểm dưới đây). Phần này
      cũng đáp ứng một phần LO-0003 mục 2.1.

Lệnh kiểm cho người dùng:

```sh
curl -fsSLO https://tsumind.com/.well-known/tsumind/key-continuity/linux-packages.json
curl -fsSLO https://tsumind.com/.well-known/tsumind/key-continuity/linux-packages.json.linux-packages-archive.sig
gpgv --keyring /usr/share/keyrings/tsumind-archive-keyring.gpg linux-packages.json.linux-packages-archive.sig linux-packages.json
```

(`/usr/share/keyrings/tsumind-archive-keyring.gpg` là khoá máy người dùng đã cài từ kho; máy cài từ trước có thể là tên `tsudev-...`.)

## 4. Ghi chú phát hành ngắn

Kho gói Linux công bố tuyên bố ký số: đổi tên TsuDEV thành TsuMIND không đổi khoá ký kho apt/rpm.

## 5. Bài học rút ra khi làm website sản phẩm

- Khoá OpenPGP có khoá chính chỉ chứng thực: chữ ký tách tạo bằng khoá con vẫn được cổng nhận, vì `VALIDSIG` trả vân tay khoá chính ở
  trường 11. Không cần đưa khoá chính lên CI.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**:
- **Đã cập nhật**:
- **Ngày**:

## Kết quả (phiên website chính điền)

- 05/12/2026 (phiên tsudev-5d): hai tệp đặt nguyên byte (SHA-256 khớp mục 1) ở `/.well-known/tsumind/key-continuity/`;
  `kiem-lien-tuc-khoa.py` thoát 0 (1/1 khoá); test CI canh; `/security` có dòng kho gói Linux + vân tay + lệnh `gpgv`.
  Sống sau lần deploy kế của PR DP-0005.

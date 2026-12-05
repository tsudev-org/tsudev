/**
 * Tuyên bố liên tục khoá ký đã công bố ở `/.well-known/tsumind/key-continuity/` (DISTRIBUTION_TRUST 2.1, phiếu DP-0005).
 * Mỗi mục tới qua một phiếu `WEB` của repo sản phẩm. KHÔNG gõ vân tay theo trí nhớ: `test/keyContinuity.test.ts`
 * đối chiếu từng mục với chính tệp đã ký (vân tay, tên tệp chữ ký), và tệp chỉ được đặt khi `kiem-lien-tuc-khoa.py` thoát 0.
 */
export const KEY_CONTINUITY_PATH = '/.well-known/tsumind/key-continuity';

export type KeyContinuityEntry = {
  /** Trường `product` trong tệp - cũng là tên tệp `<product>.json`. */
  product: string;
  /** Tên hiển thị. */
  name: string;
  /** Mã khoá (`keys[].id`) ⇒ tệp chữ ký `<product>.json.<keyId>.sig`. */
  keyId: string;
  /** Vân tay ĐÚNG như trường `fingerprint` của khoá trong tệp. */
  fingerprint: string;
  /** Lệnh kiểm cho người dùng, chạy sau khi tải hai tệp. */
  verify: string;
};

export const KEY_CONTINUITY: readonly KeyContinuityEntry[] = [
  {
    // Phiếu WEB-0006 (linux-packages, 04/12/2026): ký trong GitHub Actions, Environment `packages`.
    product: 'linux-packages',
    name: 'Kho gói Linux (pkg.tsumind.com)',
    keyId: 'linux-packages-archive',
    fingerprint: 'openpgp:388310F47FA8224D76C0A9C79745B6AF3EA33C74',
    verify:
      'gpgv --keyring /usr/share/keyrings/tsumind-archive-keyring.gpg linux-packages.json.linux-packages-archive.sig linux-packages.json',
  },
];

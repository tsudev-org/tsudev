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
  {
    // XK1 + XD-0007 (05/12/2026): khuôn v2 - hai khoá cũ nghi lộ ĐÃ THAY, tệp chỉ ký bằng khoá mới + Sigstore keyless từ CI
    // `main` (workflow `ky-tuyen-bo.yml`). Lệnh kiểm dùng Sigstore vì đó là neo duy nhất không phụ thuộc khoá có thể đã lộ.
    product: 'tsumind',
    name: 'tsumind.com - khoá ký bản phát hành và bản kê phiên bản (đã thay khoá nghi lộ)',
    keyId: 'tsu-2026-12-97f5c9',
    fingerprint: 'sha256:22e53a2e776ed006ed65f4ca992150edf47f1d52f4497ad94d3f71e3fd539816',
    verify:
      'cosign verify-blob --bundle tsumind.json.sigstore.json --certificate-identity https://github.com/tsumind-org/tsumind/.github/workflows/ky-tuyen-bo.yml@refs/heads/main --certificate-oidc-issuer https://token.actions.githubusercontent.com tsumind.json',
  },
];

import { LEGACY_MAIN_URLS, MAIN_URL } from '../../../packages/ui/src/lib/siteUrls';

const ISSUER_HOSTS = [MAIN_URL, ...LEGACY_MAIN_URLS].map((u) => new URL(u).host);

/**
 * TM5b (ADR-0006 mục 2-3): host gửi xuống auth-service trong `X-Forwarded-Host` = host của request NẾU nằm trong
 * {chính tắc, tên cũ}, không thì chính tắc. App đã cài gọi `tsudev.com/oidc` nhận issuer cũ (`iss`, `htu` DPoP của
 * `/api/me/entitlements` theo tên đó), app mới gọi `tsumind.com` nhận tên mới; host lạ (bản xem trước) không in được
 * tên tuỳ ý vào discovery. auth-service chọn lại lần nữa trong danh sách của nó.
 */
export function issuerHost(hostHeader: unknown): string {
  const h = (typeof hostHeader === 'string' ? hostHeader : '').trim().toLowerCase();
  return ISSUER_HOSTS.find((x) => x === h) || (ISSUER_HOSTS[0] as string);
}

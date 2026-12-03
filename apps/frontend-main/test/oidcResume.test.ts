/**
 * TM5C (03/12/2026): sau Cho phép/Từ chối, host chính trả trang chuyển tiếp 200 thay vì 303 thẳng tới resume - CSP
 * `form-action` của cổng `id.` áp cho cả chuỗi chuyển hướng sau lượt gửi form và chặn im lặng chặng tới `redirect_uri`
 * của app. Không test nào chạy CSP của trình duyệt, nên canh hình dạng trang + quét nguồn route.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import { isIssuerResumeUrl, resumePage } from '../lib/oidcResume';

const BASES = ['https://tsumind.com', 'https://tsudev.com'];
const RESUME = 'https://tsumind.com/oidc/auth/abcDEF_123-xyz';

test('nhận đường resume dưới /oidc/ của issuer đã biết (cả issuer cũ)', () => {
  expect(isIssuerResumeUrl(RESUME, BASES)).toBe(true);
  expect(isIssuerResumeUrl('https://tsudev.com/oidc/auth/abc', BASES)).toBe(true);
});

test.each([
  ['host lạ', 'https://evil.example/oidc/auth/x'],
  ['đuôi giả', 'https://tsumind.com.evil.example/oidc/auth/x'],
  ['ngoài /oidc/', 'https://tsumind.com/login'],
  ['gần giống /oidc', 'https://tsumind.com/oidcx/auth'],
  ['javascript:', 'javascript:alert(1)'],
  ['tương đối kiểu //', '//evil.example/oidc/auth/x'],
  ['có user:pass', 'https://a:b@tsumind.com/oidc/auth/x'],
  ['không phải chuỗi', 42],
  ['rỗng', ''],
])('từ chối %s', (_n, to) => {
  expect(isIssuerResumeUrl(to, BASES)).toBe(false);
  expect(resumePage(to, BASES)).toBeNull();
});

test('trang 200 có meta refresh + liên kết tới đúng resume, header chặt', () => {
  const p = resumePage(RESUME, BASES);
  expect(p).not.toBeNull();
  expect(p!.status).toBe(200);
  expect(p!.body).toContain(`<meta http-equiv="refresh" content="0;url=${RESUME}">`);
  expect(p!.body).toContain(`<a href="${RESUME}">`);
  expect(p!.body).not.toMatch(/<script/i);
  expect(p!.headers['Cache-Control']).toBe('no-store');
  expect(p!.headers['Content-Security-Policy']).toContain("default-src 'none'");
  expect(p!.headers['X-Frame-Options']).toBe('DENY');
  expect(p!.headers['Referrer-Policy']).toBe('no-referrer');
});

test('escape ký tự HTML trong URL', () => {
  const to = "https://tsumind.com/oidc/auth/x?a=\"><script>&b='1'";
  const p = resumePage(to, BASES)!;
  expect(p.body).not.toContain('"><script>');
  expect(p.body).toContain('&#34;&#62;&#60;script&#62;&#38;b=&#39;1&#39;');
});

test('route đồng ý: hai nhánh thành công đi qua trang chuyển tiếp, không 303 thẳng', () => {
  const src = readFileSync(join(__dirname, '../pages/api/oidc-consent.ts'), 'utf8');
  expect(src).not.toMatch(/res\.redirect\(303,\s*to\)/);
  expect(src.match(/sendResume\(res,/g)?.length).toBe(2);
  expect(src).toContain('resumePage(to, [MAIN_URL, ...LEGACY_MAIN_URLS])');
});

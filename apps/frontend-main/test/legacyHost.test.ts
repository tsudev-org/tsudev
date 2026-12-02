/**
 * TM5b (ADR-0006, B9): tsumind.com chính tắc, tsudev.com chỉ còn lớp mỏng cho app đã cài.
 *
 * - Đường miễn trừ (`/api/`, `/oidc/`, `/.well-known/`, `/install.*`) PHỤC VỤ tại chỗ trên tên cũ - app đã cài ghim
 *   issuer `tsudev.com/oidc`, JWKS, `/api/me/entitlements` (`htu` DPoP), bản kê phiên bản, lệnh cài một dòng.
 * - Còn lại 301 (GET/HEAD) / 308 (method khác) sang tên chính tắc, GIỮ path + query.
 * - Danh sách miễn trừ trong proxy.ts khớp `prod.legacyExempt` của config/topology.json.
 * - Host issuer gửi xuống auth-service CHỌN trong {chính tắc, tên cũ}; host lạ ⇒ chính tắc.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import { NextRequest } from 'next/server';

process.env.NEXT_PUBLIC_MAIN_URL = 'https://tsumind.com';
process.env.NEXT_PUBLIC_LEGACY_MAIN_URLS = 'https://tsudev.com';

/* eslint-disable @typescript-eslint/no-require-imports */
const { proxy, LEGACY_EXEMPT } = require('../proxy') as {
  proxy: (r: NextRequest) => Response;
  LEGACY_EXEMPT: string[];
};
const { issuerHost } = require('../lib/issuerHost') as { issuerHost: (h: unknown) => string };
const { relatedOrigins } = require('../pages/api/well-known/webauthn') as {
  relatedOrigins: () => string[];
};
/* eslint-enable @typescript-eslint/no-require-imports */

const ORIGINAL_ENV = process.env.NODE_ENV;
beforeAll(() => {
  (process.env as Record<string, string>).NODE_ENV = 'production';
  process.env.NEXTAUTH_URL = 'https://tsumind.com';
});
afterAll(() => {
  (process.env as Record<string, string>).NODE_ENV = ORIGINAL_ENV as string;
  delete process.env.NEXTAUTH_URL;
});

const call = (url: string, method = 'GET') => {
  const u = new URL(url);
  return proxy(new NextRequest(url, { method, headers: { host: u.host, accept: 'text/html' } }));
};

test('tên cũ: trang thường ⇒ 301 sang tsumind.com, giữ path + query', () => {
  for (const host of ['tsudev.com', 'www.tsudev.com']) {
    const res = call(`https://${host}/blog/bai-viet?trang=2`);
    expect({ host, status: res.status }).toEqual({ host, status: 301 });
    expect(res.headers.get('location')).toBe('https://tsumind.com/blog/bai-viet?trang=2');
  }
  expect(call('https://tsudev.com/').headers.get('location')).toBe('https://tsumind.com/');
});

test('tên cũ: method khác GET/HEAD ⇒ 308 (giữ method + body)', () => {
  expect(call('https://tsudev.com/pro', 'POST').status).toBe(308);
});

test('tên cũ: đường miễn trừ PHỤC VỤ tại chỗ, không lập chỉ mục, có CSP', () => {
  for (const p of [
    '/oidc/.well-known/openid-configuration',
    '/oidc/jwks',
    '/oidc/token',
    '/api/me/entitlements',
    '/api/rp/entitlements/status',
    '/.well-known/webauthn',
    '/.well-known/tsudev/versions.json',
    '/install.sh',
    '/install.ps1.sha256',
  ]) {
    const res = call(`https://tsudev.com${p}`);
    expect({ p, location: res.headers.get('location') }).toEqual({ p, location: null });
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(res.headers.get('content-security-policy')).toBeTruthy();
  }
});

test('tên chính tắc phục vụ bình thường; www. của nó 308 về apex', () => {
  const res = call('https://tsumind.com/blog');
  expect(res.headers.get('location')).toBeNull();
  expect(res.headers.get('x-robots-tag')).toBeNull();
  const w = call('https://www.tsumind.com/blog?a=1');
  expect(w.status).toBe(308);
  expect(w.headers.get('location')).toBe('https://tsumind.com/blog?a=1');
});

test('đường miễn trừ trong proxy.ts khớp prod.legacyExempt của config/topology.json', () => {
  const topo = JSON.parse(
    readFileSync(join(__dirname, '..', '..', '..', 'config', 'topology.json'), 'utf8')
  );
  expect(LEGACY_EXEMPT).toEqual(topo.prod.legacyExempt);
  expect(topo.prod.domain).toBe('tsumind.com');
  expect(topo.prod.legacyDomains).toEqual(['tsudev.com']);
});

test('issuerHost: chỉ chọn trong {chính tắc, tên cũ}; host lạ/thiếu ⇒ chính tắc', () => {
  expect(issuerHost('tsumind.com')).toBe('tsumind.com');
  expect(issuerHost('tsudev.com')).toBe('tsudev.com');
  expect(issuerHost('TSUDEV.COM')).toBe('tsudev.com');
  expect(issuerHost('evil.example')).toBe('tsumind.com');
  expect(issuerHost('tsudev-backend.onrender.com')).toBe('tsumind.com');
  expect(issuerHost(undefined)).toBe('tsumind.com');
});

test('Related Origin Requests công bố tên chính tắc (+ cổng id.) cho rpID cũ', () => {
  const o = relatedOrigins();
  expect(o).toContain('https://tsumind.com');
  expect(o.every((u) => u.startsWith('https://') || u.startsWith('http://'))).toBe(true);
});

test('entitlementProxy gửi X-Forwarded-Host qua issuerHost (iss/htu theo tên app gọi)', () => {
  const src = readFileSync(join(__dirname, '..', 'lib', 'entitlementProxy.ts'), 'utf8');
  expect(src).toMatch(/headers\['x-forwarded-host'\] = issuerHost\(req\.headers\.host\)/);
});

test('GET khẳng định đồng ý chỉ nhận trên host cũ (host mới/lạ ⇒ không có base ⇒ 404)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { legacyBaseOf } = require('../pages/api/oidc-consent') as {
    legacyBaseOf: (h: unknown) => string;
  };
  expect(legacyBaseOf('tsudev.com')).toBe('https://tsudev.com');
  expect(legacyBaseOf('tsudev.com:443')).toBe('https://tsudev.com');
  expect(legacyBaseOf('tsumind.com')).toBe('');
  expect(legacyBaseOf('evil.example')).toBe('');
  expect(legacyBaseOf(undefined)).toBe('');
});

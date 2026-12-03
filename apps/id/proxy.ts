import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { LEGACY_MAIN_URLS } from '../../packages/ui/src/lib/siteUrls';

/**
 * Cổng của Worker `id.` (CP4, CONTROL_PLANE.md mục 2.4 - luật riêng của cổng).
 *
 * 1. **Chỉ phục vụ đường của cổng.** Trang dùng lại `Layout` của tsudev.com nên có liên kết tương đối (`/blog`,
 *    `/projects`...); mọi đường ngoài `GATE_PATHS` được trả về tsudev.com (307 - không ghim vĩnh viễn ở trình
 *    duyệt). Cổng không có trang thứ hai nào để chiếm.
 * 2. **CSP nonce + Trusted Types**: `script-src` nonce + `'strict-dynamic'`, không `'unsafe-inline'`; ngoại lệ bên thứ
 *    ba DUY NHẤT là Turnstile (`challenges.cloudflare.com`, CONTROL_PLANE 2.4 "Turnstile khi có dấu hiệu dò").
 *    `form-action` mở thêm tên chính tắc cho nút Cho phép/Từ chối của trang đồng ý OIDC (cookie `_interaction`) và
 *    tên CŨ: `/api/oidc-consent-legacy` chuyển 303 sang issuer cũ, mà `form-action` áp cả lên chuyển hướng sau form.
 *    Chặng cuối tới `redirect_uri` của app KHÔNG mở ở đây: host chính trả trang chuyển tiếp 200 (frontend-main
 *    lib/oidcResume.ts) để kết thúc lượt gửi form trước khi tới app (TM5C).
 * 3. **TM5b (ADR-0006)**: host cổng cũ (`id.<tên cũ>`) ⇒ 301 sang cổng chính tắc, giữ path + query (link trong thư cũ).
 */
const DEV = process.env.NODE_ENV !== 'production';
const MAIN = (process.env.NEXT_PUBLIC_MAIN_URL || 'https://tsumind.com').replace(/\/+$/, '');
const SELF = (process.env.NEXT_PUBLIC_ID_URL || 'https://id.tsumind.com').replace(/\/+$/, '');
/** Host `id.` của các tên cũ (`id.tsudev.com`). */
export const LEGACY_ID_HOSTS = LEGACY_MAIN_URLS.map((u) => `id.${new URL(u).hostname}`);
export const CF_TURNSTILE = 'https://challenges.cloudflare.com';
// Tên D-18 (`*.tsudev.com` → `*.tsumind.com`). Đo 03/12/2026: cả `cdn.tsudev.com` lẫn `cdn.tsumind.com` CHƯA có DNS
// (miền R2 tuỳ chỉnh chưa gắn - xem UX3-e `media.tsumind.com`); đổi tên ở đây để khỏi treo tên cũ (phiếu LO1).
const CDN_SRC = 'https://cdn.tsumind.com';

/** Đường của cổng. Thêm trang vào cổng ⇒ thêm vào đây (test canh hai chiều với `pages/`). */
export const GATE_PATHS: RegExp[] = [
  /^\/$/,
  /^\/(login|signup|forgot-password|reset-password|verify-email|confirm-email-change|revoke-sessions)\/?$/,
  /^\/settings\/(security|profile)\/?$/,
  /^\/oidc\/interaction\/[A-Za-z0-9_-]{1,64}\/?$/,
  /^\/x\/[A-Za-z0-9_-]{1,64}\/?$/,
  /^\/api\/(auth|identity|account|xd)\/.+$/,
  /^\/api\/(account-link|turnstile-site-key|healthz|oidc-consent-legacy)\/?$/,
  /^\/(robots\.txt|favicon\.ico|favicon-16x16\.png|favicon-32x32\.png|apple-touch-icon\.png)$/,
  /^\/(fonts|brand)\/[\w.-]+$/,
  /^\/_next\//,
];

export function isGatePath(pathname: string): boolean {
  return GATE_PATHS.some((re) => re.test(pathname));
}

function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function buildIdCsp(
  nonce: string,
  dev = DEV,
  main = MAIN,
  legacy: string[] = LEGACY_MAIN_URLS
): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: ${CDN_SRC}${dev ? ' http:' : ''}`,
    "font-src 'self'",
    `connect-src 'self' ${CF_TURNSTILE}${dev ? ' ws: http:' : ''}`,
    `frame-src ${CF_TURNSTILE}`,
    "frame-ancestors 'none'",
    "base-uri 'none'",
    `form-action 'self' ${[main, ...legacy].join(' ')}`,
    "object-src 'none'",
    "manifest-src 'self'",
    ...(dev
      ? []
      : [
          "require-trusted-types-for 'script'",
          "trusted-types default nextjs#bundler nextjs dompurify 'allow-duplicates'",
        ]),
  ].join('; ');
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(':')[0]
    ?.toLowerCase();
  if (host && LEGACY_ID_HOSTS.includes(host)) {
    return NextResponse.redirect(`${SELF}${pathname}${search}`, 301);
  }
  if (!isGatePath(pathname)) {
    return NextResponse.redirect(`${MAIN}${pathname}${search}`, 307);
  }
  const nonce = newNonce();
  const headers = new Headers(req.headers);
  headers.set('x-nonce', nonce);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set('content-security-policy', buildIdCsp(nonce));
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|favicon.ico|fonts/).*)'],
};

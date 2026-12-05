/**
 * TM5b (ADR-0006 mục 4) - nút Cho phép/Từ chối cho luồng OIDC của issuer CŨ (`https://tsudev.com/oidc`).
 *
 * Sau khi cắt, giao diện chỉ còn ở cổng `id.tsumind.com`, còn cookie `_interaction` của luồng issuer cũ nằm ở host
 * `tsudev.com` - KHÁC site với cổng, nên một form POST chéo site không mang nó theo (SameSite=Lax), và cookie phiên
 * `.tsumind.com` cũng không tới được `tsudev.com`. Cách nối:
 *
 * 1. Cổng (cùng site với phiên) kiểm phiên rồi ký một khẳng định NGẮN HẠN: `{aud, uid, sub, role, sv, allow, exp}`.
 * 2. Trình duyệt được 303 tới `aud` = `https://tsudev.com/oidc/interaction/<uid>/confirm?a=<khẳng định>` - điều hướng
 *    GET cấp cao nhất nên Lax GỬI cookie `_interaction`; provider chỉ hoàn tất cho đúng trình duyệt đã mở luồng.
 * 3. Host cũ kiểm chữ ký + `aud` + hạn, dựng khẳng định danh tính cho `sub` rồi gọi `finish` như luồng thường.
 *
 * Khoá: HMAC-SHA-256 bằng `NEXTAUTH_SECRET` (đã CÙNG giá trị ở Worker main + id), tách miền bằng tiền tố phiên bản
 * riêng của payload - không thêm bí mật mới. Hạn 60 giây; phát lại vô ích vì interaction chỉ kết thúc được một lần.
 * `sv` (sessionVersion) đi theo để thu hồi phiên vẫn có hiệu lực ở bước 3.
 */
export const LEGACY_CONSENT_TTL_S = 60;
const PREFIX = 'oidc-legacy-consent-v1';
const UID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export type LegacyConsent = {
  aud: string;
  uid: string;
  sub: string;
  role: string;
  sv?: number;
  allow: boolean;
  exp: number;
};

const enc = new TextEncoder();

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return Array.from(sig, (x) => x.toString(16).padStart(2, '0')).join('');
}

function sameHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const b64url = (s: string): string =>
  btoa(String.fromCharCode(...enc.encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

function unb64url(s: string): string {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
}

/** URL đích (và `aud`) của khẳng định: đường confirm của issuer cũ cho đúng uid. */
export function legacyConfirmUrl(legacyBase: string, uid: string): string {
  return `${legacyBase.replace(/\/+$/, '')}/oidc/interaction/${encodeURIComponent(uid)}/confirm`;
}

export async function signLegacyConsent(
  secret: string,
  c: Omit<LegacyConsent, 'exp'>,
  nowMs = Date.now()
): Promise<string> {
  if (!secret) throw new Error('thiếu khoá');
  if (!UID_RE.test(c.uid)) throw new Error('uid sai định dạng');
  const body: LegacyConsent = { ...c, exp: Math.floor(nowMs / 1000) + LEGACY_CONSENT_TTL_S };
  const payload = b64url(JSON.stringify(body));
  return `${payload}.${await hmacHex(secret, `${PREFIX}\n${payload}`)}`;
}

/** Khẳng định hợp lệ cho đúng `aud` + `uid`, còn hạn; không thì `null`. */
export async function verifyLegacyConsent(
  secret: string,
  token: unknown,
  expect: { aud: string; uid: string },
  nowMs = Date.now()
): Promise<LegacyConsent | null> {
  if (!secret || typeof token !== 'string' || token.length > 2048) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^[A-Za-z0-9_-]+$/.test(payload) || !/^[0-9a-f]{64}$/.test(sig)) return null;
  if (!sameHex(sig, await hmacHex(secret, `${PREFIX}\n${payload}`))) return null;
  let c: Partial<LegacyConsent>;
  try {
    c = JSON.parse(unb64url(payload)) as Partial<LegacyConsent>;
  } catch {
    return null;
  }
  const now = Math.floor(nowMs / 1000);
  if (
    c.aud !== expect.aud ||
    c.uid !== expect.uid ||
    typeof c.sub !== 'string' ||
    !c.sub ||
    typeof c.role !== 'string' ||
    typeof c.allow !== 'boolean' ||
    typeof c.exp !== 'number' ||
    c.exp < now ||
    c.exp > now + LEGACY_CONSENT_TTL_S + 5 ||
    (c.sv !== undefined && typeof c.sv !== 'number')
  ) {
    return null;
  }
  return c as LegacyConsent;
}

import type { NextApiRequest, NextApiResponse } from 'next';

import { IDENTITY, internalHeaders } from '../../lib/services';
import { identityHeaders } from '../../lib/identity';
import { readSessionToken } from '../../lib/sessionCookie';
import { oidcCookies } from '../../lib/oidcCookie';
import { ID_URL, LEGACY_MAIN_URLS, MAIN_URL } from '../../../../packages/ui/src/lib/siteUrls';
import { legacyConfirmUrl, verifyLegacyConsent } from '../../lib/legacyConsent';
import { resumePage } from '../../lib/oidcResume';
import type { JWT } from 'next-auth/jwt';

/**
 * P4: "Cho phép" / "Từ chối" trên trang đồng ý. Trình duyệt gọi
 * `/oidc/interaction/<uid>/confirm` (next.config rewrite về đây) để cookie
 * `_interaction` của provider đi kèm. Người dùng phải ĐANG đăng nhập.
 *
 * CP4: trang đồng ý ở cổng `id.` gửi FORM (application/x-www-form-urlencoded, `allow=1|0`) - điều hướng cả trang,
 * cùng site nên cookie `_interaction` (host tsumind.com, SameSite=Lax) và cookie phiên đi kèm; không cần CORS. Thành
 * công ⇒ 303 tới `redirectTo` của provider; hỏng ⇒ 303 về trang đồng ý ở cổng kèm `?loi=`. Bản JSON (fetch) giữ
 * nguyên cho luồng cũ. Origin khác tsumind.com/`id.` ⇒ 403 (lớp thứ hai sau SameSite).
 *
 * TM5b (ADR-0006 mục 4): luồng của issuer CŨ (`tsudev.com/oidc`) tới đây bằng GET `?a=<khẳng định>` do cổng ký
 * (lib/legacyConsent.ts) - CHỈ trên host cũ, nơi có cookie `_interaction` của luồng đó. Danh tính lấy từ khẳng định
 * (cookie phiên `.tsumind.com` không tới được host cũ).
 */
const CONSENT_ORIGINS = new Set([MAIN_URL, ID_URL]);

/**
 * Thành công ⇒ trang chuyển tiếp 200, KHÔNG 303 thẳng tới resume (TM5C): `form-action` của cổng áp cho cả chuỗi chuyển
 * hướng sau lượt gửi form, và chặng cuối tới `redirect_uri` của app bị chặn im lặng. Xem lib/oidcResume.ts.
 */
function sendResume(res: NextApiResponse, to: unknown): boolean {
  const page = resumePage(to, [MAIN_URL, ...LEGACY_MAIN_URLS]);
  if (!page) return false;
  for (const [k, v] of Object.entries(page.headers)) res.setHeader(k, v);
  res.status(page.status).send(page.body);
  return true;
}

/** URL gốc cũ mà request này đang ở trên (theo host), hoặc rỗng. */
export function legacyBaseOf(hostHeader: unknown): string {
  const host = (typeof hostHeader === 'string' ? hostHeader : '')
    .split(':')[0]
    ?.trim()
    .toLowerCase();
  if (!host) return '';
  return LEGACY_MAIN_URLS.find((u) => new URL(u).hostname === host) || '';
}

async function finish(
  req: NextApiRequest,
  token: JWT,
  allow: boolean
): Promise<{ ok: boolean; status: number; data: { redirectTo?: unknown } }> {
  const up = await fetch(`${IDENTITY}/api/identity/oidc/interaction/finish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...internalHeaders('POST', `${IDENTITY}/api/identity/oidc/interaction/finish`),
      ...(await identityHeaders(token)),
      'x-oidc-cookie': oidcCookies(req.headers.cookie),
    },
    body: JSON.stringify({ allow }),
  });
  const data = (await up.json().catch(() => ({}))) as { redirectTo?: unknown };
  return { ok: up.ok, status: up.status, data };
}

async function legacyGet(req: NextApiRequest, res: NextApiResponse, uid: string) {
  res.setHeader('Cache-Control', 'no-store');
  const back = (code: string) =>
    res.redirect(
      303,
      `${ID_URL}/oidc/interaction/${encodeURIComponent(uid)}?loi=${encodeURIComponent(code)}`
    );
  const base = legacyBaseOf(req.headers.host);
  // Host mới (hoặc host lạ) KHÔNG nhận đường này: khẳng định chỉ có nghĩa ở nơi có cookie `_interaction` cũ.
  if (!base) return res.status(404).json({ error: 'Không có' });
  const c = await verifyLegacyConsent(process.env.NEXTAUTH_SECRET || '', req.query.a, {
    aud: legacyConfirmUrl(base, uid),
    uid,
  });
  if (!c) return back('het-han');
  try {
    const r = await finish(
      req,
      { name: c.sub, role: c.role, sessionVersion: c.sv } as JWT,
      c.allow
    );
    if (!r.ok || !sendResume(res, r.data.redirectTo)) return back('het-han');
    return;
  } catch {
    return back('ket-noi');
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET' && typeof req.query.a === 'string') {
    return legacyGet(req, res, typeof req.query.uid === 'string' ? req.query.uid : '');
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (origin && !CONSENT_ORIGINS.has(origin)) return res.status(403).json({ error: 'origin' });
  const isForm = String(req.headers['content-type'] || '').startsWith(
    'application/x-www-form-urlencoded'
  );
  const uid = typeof req.query.uid === 'string' ? req.query.uid : '';
  const backToGate = (code: string) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(
      303,
      `${ID_URL}/oidc/interaction/${encodeURIComponent(uid)}?loi=${encodeURIComponent(code)}`
    );
  };
  const allow = isForm ? req.body?.allow === '1' : req.body?.allow === true;
  const token = await readSessionToken(req);
  if (!token) {
    if (isForm) return backToGate('dang-nhap');
    return res.status(401).json({ error: 'Bạn cần đăng nhập' });
  }
  try {
    const { status, data, ok } = await finish(req, token, allow);
    if (isForm) {
      // `redirectTo` do provider sinh: đường resume của chính issuer (<issuer>/auth/<uid>) - sendResume vẫn kiểm.
      if (!ok || !sendResume(res, data.redirectTo)) return backToGate('het-han');
      return;
    }
    return res.status(status).json(data);
  } catch {
    if (isForm) return backToGate('ket-noi');
    return res.status(502).json({ error: 'Không kết nối được dịch vụ đăng nhập' });
  }
}

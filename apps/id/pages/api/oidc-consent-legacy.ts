import type { NextApiRequest, NextApiResponse } from 'next';
import { ID_URL, LEGACY_MAIN_URLS } from '@tsumind/ui';

import { readSessionToken } from '../../../frontend-main/lib/sessionCookie';
import { roleFromToken, usernameFromToken } from '../../../frontend-main/lib/identity';
import { legacyConfirmUrl, signLegacyConsent } from '../../../frontend-main/lib/legacyConsent';
import { fetchOidcSummary, legacyBaseOfIssuer } from '../../lib/oidcSummary';

/**
 * TM5b (ADR-0006 mục 4): Cho phép/Từ chối cho luồng của issuer CŨ. Trang đồng ý POST form CÙNG origin tới đây (cookie
 * phiên `.tsumind.com` đi kèm); cổng kiểm phiên, đọc lại issuer của uid TỪ SERVICE (không tin form), ký khẳng định
 * 60 giây rồi 303 GET tới đường confirm của issuer cũ - nơi có cookie `_interaction` của luồng (lib/legacyConsent.ts).
 */
const UID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (origin && origin !== ID_URL) return res.status(403).json({ error: 'origin' });
  res.setHeader('Cache-Control', 'no-store');
  const uid = typeof req.body?.uid === 'string' ? req.body.uid : '';
  if (!UID_RE.test(uid)) return res.status(400).json({ error: 'uid' });
  const back = (code: string) =>
    res.redirect(303, `${ID_URL}/oidc/interaction/${encodeURIComponent(uid)}?loi=${code}`);
  const token = await readSessionToken(req);
  if (!token) return back('dang-nhap');
  const summary = await fetchOidcSummary(uid);
  if (!summary) return back('het-han');
  const base = legacyBaseOfIssuer(summary.issuer, LEGACY_MAIN_URLS);
  if (!base) return back('het-han');
  const secret = process.env.NEXTAUTH_SECRET || '';
  if (!secret) return back('ket-noi');
  const aud = legacyConfirmUrl(base, uid);
  const a = await signLegacyConsent(secret, {
    aud,
    uid,
    sub: usernameFromToken(token),
    role: roleFromToken(token),
    sv: typeof token.sessionVersion === 'number' ? token.sessionVersion : undefined,
    allow: req.body?.allow === '1',
  });
  return res.redirect(303, `${aud}?a=${encodeURIComponent(a)}`);
}

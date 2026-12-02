import type { NextApiRequest, NextApiResponse } from 'next';
import { ID_URL, MAIN_URL } from '../../../../../packages/ui/src/lib/siteUrls';

/**
 * TM5b (ADR-0006 mục 5) - Related Origin Requests của WebAuthn: `https://<rpID cũ>/.well-known/webauthn`.
 *
 * Passkey đăng ký trước TM5 buộc vào rpID `tsudev.com`. Trình duyệt chỉ cho trang ở origin KHÁC (`tsumind.com`,
 * `id.tsumind.com`) dùng rpID đó khi chính `tsudev.com` công bố danh sách origin này (next.config rewrite về đây;
 * `/.well-known/` là đường miễn trừ của tên cũ ở proxy.ts nên không bị 301). JSON bắt buộc `application/json`.
 * Firefox chưa hỗ trợ - passkey cũ trên Firefox dùng lối khác hoặc tạo lại.
 */
export function relatedOrigins(): string[] {
  return [...new Set([MAIN_URL, ID_URL])];
}

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).send(JSON.stringify({ origins: relatedOrigins() }));
}

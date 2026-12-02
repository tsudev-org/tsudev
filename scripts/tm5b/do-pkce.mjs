#!/usr/bin/env node
// Đo điều 3 UIF1B (phiếu 20261203-TM5C mục 2): luồng PKCE THẬT của một client native loopback trên
// production, rồi đổi code lấy token, gọi `/api/me/entitlements` kèm DPoP, và thử refresh token.
//
//   node scripts/tm5b/do-pkce.mjs                                  # issuer mới https://tsumind.com/oidc
//   node scripts/tm5b/do-pkce.mjs --issuer https://tsudev.com/oidc # issuer cũ (đồng ý qua khẳng định HMAC)
//   tuỳ chọn: --client tsutramon  --port 0 (cổng ngẫu nhiên)  --app tsutramon/1.0.0/stable (header X-Tsu-App)
//
// Client mặc định `tsutramon`: đã đăng ký sẵn trên production (redirect `http://127.0.0.1/callback` cổng bất kỳ,
// scope `tsudev.entitlements`) - KHÔNG tạo client mới. Chỉ dùng thư viện có sẵn của Node 20.
//
// KHÔNG BAO GIỜ in token, code hay code_verifier: chỉ in `iss`, `aud`, `exp`, mã trạng thái và các phép so sánh đúng/sai.

import { createHash, generateKeyPairSync, randomBytes, randomUUID, sign } from 'node:crypto';
import { createServer } from 'node:http';

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};
const ISSUER = arg('issuer', 'https://tsumind.com/oidc').replace(/\/$/, '');
const CLIENT = arg('client', 'tsutramon');
const PORT = Number(arg('port', '0'));
const APP = arg('app', '');
const TIMEOUT_MS = 10 * 60 * 1000;

const b64u = (b) => Buffer.from(b).toString('base64url');
const claims = (jwt) => {
  if (typeof jwt !== 'string' || jwt.split('.').length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
};
const exp = (c) => (c?.exp ? new Date(c.exp * 1000).toISOString() : '-');
const tom = (label, c) =>
  console.log(
    `  ${label}: iss=${c?.iss ?? '-'} aud=${JSON.stringify(c?.aud ?? '-')} exp=${exp(c)}`
  );
let dat = true;
const kiem = (label, ok) => {
  console.log(`  [${ok ? 'ĐẠT' : 'TRƯỢT'}] ${label}`);
  if (!ok) dat = false;
};

async function main() {
  console.log(`== Issuer: ${ISSUER} · client: ${CLIENT}`);
  const disc = await (await fetch(`${ISSUER}/.well-known/openid-configuration`)).json();
  kiem('discovery.issuer khớp issuer yêu cầu', disc.issuer === ISSUER);
  const origin = new URL(ISSUER).origin;
  const entUrl = `${origin}/api/me/entitlements`;

  const verifier = b64u(randomBytes(32));
  const challenge = b64u(createHash('sha256').update(verifier).digest());
  const state = b64u(randomBytes(16));
  const nonce = b64u(randomBytes(16));

  // Listener loopback một lần (RFC 8252 7.3): cổng ngẫu nhiên, chỉ 127.0.0.1.
  let redirectUri = '';
  const got = new Promise((resolve, reject) => {
    const srv = createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/callback') {
        res.writeHead(404).end();
        return;
      }
      // Chỉ phản hồi THẬT của máy chủ (có `code` hoặc `error`) mới kết thúc lượt chờ - mở tay địa chỉ chờ thì bỏ qua.
      if (!u.searchParams.has('code') && !u.searchParams.has('error')) {
        res.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
        res.end('<p>Chưa có code - script vẫn đang chờ. Mở URL authorize in trong terminal.</p>');
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(
        '<p>Đã nhận phản hồi - quay lại terminal để xem kết quả đo. Có thể đóng tab này.</p>'
      );
      srv.close();
      resolve(u.searchParams);
    });
    srv.on('error', reject);
    srv.listen(PORT, '127.0.0.1', () => {
      redirectUri = `http://127.0.0.1:${srv.address().port}/callback`;
      const q = new URLSearchParams({
        response_type: 'code',
        client_id: CLIENT,
        redirect_uri: redirectUri,
        scope: 'openid offline_access tsudev.entitlements',
        prompt: 'consent',
        state,
        nonce,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      });
      console.log('\nMở URL này trong trình duyệt, đăng nhập rồi bấm Cho phép:\n');
      console.log(`  ${disc.authorization_endpoint}?${q}\n`);
      console.log(`(đang chờ phản hồi ở ${redirectUri} - đừng mở địa chỉ này; tối đa 10 phút)`);
    });
    setTimeout(() => {
      srv.close();
      reject(new Error('hết 10 phút chờ'));
    }, TIMEOUT_MS).unref();
  });

  const p = await got;
  console.log('\n== Phản hồi authorize');
  if (p.get('error')) {
    console.log(`  lỗi: ${p.get('error')} - ${p.get('error_description') ?? ''}`);
    process.exit(1);
  }
  kiem('state khớp', p.get('state') === state);
  kiem(`tham số iss (RFC 9207) = ${p.get('iss')}`, p.get('iss') === ISSUER);

  console.log('\n== Đổi code lấy token');
  const tr = await fetch(disc.token_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: p.get('code') ?? '',
      redirect_uri: redirectUri,
      client_id: CLIENT,
      code_verifier: verifier,
    }),
  });
  const tok = await tr.json();
  console.log(
    `  HTTP ${tr.status}${tok.error ? ` ${tok.error}: ${tok.error_description ?? ''}` : ''}`
  );
  if (!tr.ok) process.exit(1);
  const idc = claims(tok.id_token);
  tom('id_token', idc);
  kiem('id_token.iss = issuer', idc?.iss === ISSUER);
  kiem(
    'id_token.aud = client',
    idc?.aud === CLIENT || (Array.isArray(idc?.aud) && idc.aud.includes(CLIENT))
  );
  kiem('id_token.nonce khớp', idc?.nonce === nonce);
  const atc = claims(tok.access_token);
  if (atc) tom('access_token (JWT)', atc);
  else console.log(`  access_token: opaque, dài ${String(tok.access_token ?? '').length}`);
  console.log(`  scope cấp: ${tok.scope ?? '-'} · có refresh_token: ${Boolean(tok.refresh_token)}`);

  console.log(`\n== GET ${entUrl} (DPoP ES256, khoá tạm trong bộ nhớ)`);
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const pub = publicKey.export({ format: 'jwk' });
  const jwk = { crv: 'P-256', kty: 'EC', x: pub.x, y: pub.y };
  const jkt = b64u(createHash('sha256').update(JSON.stringify(jwk)).digest());
  const head = b64u(JSON.stringify({ typ: 'dpop+jwt', alg: 'ES256', jwk }));
  const body = b64u(
    JSON.stringify({
      htm: 'GET',
      htu: entUrl,
      iat: Math.floor(Date.now() / 1000),
      jti: randomUUID(),
      ath: b64u(createHash('sha256').update(tok.access_token).digest()),
    })
  );
  const sig = b64u(
    sign('sha256', Buffer.from(`${head}.${body}`), { key: privateKey, dsaEncoding: 'ieee-p1363' })
  );
  const headers = { authorization: `Bearer ${tok.access_token}`, dpop: `${head}.${body}.${sig}` };
  if (APP) headers['x-tsu-app'] = APP;
  const er = await fetch(entUrl, { headers });
  const ej = await er.json().catch(() => ({}));
  console.log(`  HTTP ${er.status}${ej.error ? ` ${ej.error}` : ''}`);
  const jc = claims(ej.jws);
  tom('JWS quyền lợi', jc);
  kiem('JWS.iss = issuer', jc?.iss === ISSUER);
  kiem('JWS.aud = client', jc?.aud === CLIENT);
  kiem('JWS.cnf.jkt = khoá DPoP tạm', jc?.cnf?.jkt === jkt);

  if (tok.refresh_token) {
    console.log('\n== Refresh token');
    const rr = await fetch(disc.token_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tok.refresh_token,
        client_id: CLIENT,
      }),
    });
    const rj = await rr.json();
    console.log(`  HTTP ${rr.status}${rj.error ? ` ${rj.error}` : ''}`);
    const rc = claims(rj.id_token);
    tom('id_token sau refresh', rc);
    kiem('refresh: id_token.iss = issuer', rc?.iss === ISSUER);
    kiem(
      'refresh: refresh_token được xoay',
      Boolean(rj.refresh_token) && rj.refresh_token !== tok.refresh_token
    );
  }

  console.log(`\n== KẾT LUẬN (${ISSUER}): ${dat ? 'ĐẠT' : 'TRƯỢT'}`);
  process.exit(dat ? 0 : 1);
}

main().catch((e) => {
  console.error(`Lỗi: ${e.message}`);
  process.exit(1);
});

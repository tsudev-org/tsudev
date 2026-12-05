// P4 OIDC - chạy bằng `node --test` trên dist/ THẬT, không qua Jest: `oidc-provider`
// là ESM thuần và môi trường VM của Jest không nạp được `import()` động. Đi trọn luồng
// giao thức qua HTTP với DB thật (cần DATABASE_URL, như mọi test service).
//
// Canh các bất biến ở đầu src/oidc.ts: chỉ code + PKCE S256, không đăng ký động,
// redirect URI khớp tuyệt đối, refresh token xoay vòng + dùng lại ⇒ thu hồi grant,
// đổi sessionVersion ⇒ token chết (trigger Postgres).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createPublicKey, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

process.env.NODE_ENV = 'test';
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!';
// CP4: cổng `id.` suy từ main (siteUrls.ts) - CI không có .env nên đặt rõ.
process.env.NEXT_PUBLIC_MAIN_URL = 'https://tsumind.test';
delete process.env.ID_URL;
delete process.env.NEXT_PUBLIC_ID_URL;
delete process.env.INTERNAL_API_TOKEN;
delete process.env.OIDC_SIGNING_JWK;

const require = createRequire(import.meta.url);
const { prisma } = require('@tsumind/db');
const { signIdentity } = require('@tsumind/identity-token');

let base = '';
let server;
let app;
let userId = '';
const stamp = Date.now();
const USER = `test-oidc-${stamp}`;
const CLIENT = `site-thu-${stamp}`;
const REDIRECT = 'https://site-thu.tsudev.com/callback';
const NATIVE = `app-thu-${stamp}`;
const WEBLOOP = `web-loop-${stamp}`;

before(async () => {
  // Cổng ngẫu nhiên PHẢI biết trước khi dựng provider (issuer là URL tuyệt đối).
  const http = require('node:http');
  const probe = http.createServer();
  await new Promise((r) => probe.listen(0, '127.0.0.1', r));
  const port = probe.address().port;
  await new Promise((r) => probe.close(r));
  base = `http://127.0.0.1:${port}`;
  process.env.OIDC_ISSUER = `${base}/oidc`;
  // TM5: issuer thứ hai theo host (X-Forwarded-Host) - cùng khoá, cùng kho.
  process.env.OIDC_ALT_MAIN_URLS = 'https://tsumind.test';

  ({ app } = require('../dist/index.js'));
  await require('../dist/oidc.js').initOidc();
  server = app.listen(port, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));

  userId = (
    await prisma.user.create({
      data: { username: USER, email: `${USER}@tsumind.local`, emailVerifiedAt: new Date() },
    })
  ).id;
  await prisma.oAuthClient.create({
    data: {
      id: CLIENT,
      name: 'Site thử',
      redirectUris: [REDIRECT],
      scopes: ['profile', 'email', 'tsudev.entitlements'],
    },
  });
  // Phiếu 20261120-CW1: app desktop đăng ký loopback KHÔNG cổng ⇒ native, cổng bất kỳ.
  await prisma.oAuthClient.create({
    data: {
      id: NATIVE,
      name: 'App thử',
      redirectUris: ['http://127.0.0.1/callback', 'http://[::1]/callback'],
      scopes: ['tsudev.entitlements'],
    },
  });
  // Client web có redirect loopback CÓ cổng (kiểu dev) - phải giữ khớp tuyệt đối.
  await prisma.oAuthClient.create({
    data: {
      id: WEBLOOP,
      name: 'Web loopback',
      redirectUris: ['http://127.0.0.1:3000/callback'],
      scopes: [],
    },
  });
});

after(async () => {
  await prisma.oidcPayload.deleteMany({
    where: { payload: { path: ['accountId'], equals: userId } },
  });
  await prisma.oAuthClient.deleteMany({ where: { id: { in: [CLIENT, NATIVE, WEBLOOP] } } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
  server?.close();
});

const b64url = (b) => Buffer.from(b).toString('base64url');
const pkce = () => {
  const verifier = b64url(randomBytes(32));
  return { verifier, challenge: b64url(createHash('sha256').update(verifier).digest()) };
};
const cookiesOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]);
const get = (url, cookies = []) =>
  fetch(url.startsWith('http') ? url : `${base}${url}`, {
    redirect: 'manual',
    headers: cookies.length ? { cookie: cookies.join('; ') } : {},
  });
const tokenReq = (params) =>
  fetch(`${base}/oidc/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT, ...params }),
  });

/** Chạy trọn luồng tới lúc có mã ủy quyền; trả { code, verifier }. */
async function authorize(scope = 'openid profile email offline_access') {
  const { verifier, challenge } = pkce();
  const q = new URLSearchParams({
    client_id: CLIENT,
    response_type: 'code',
    redirect_uri: REDIRECT,
    scope,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state: 'st',
    prompt: 'consent',
  });
  const start = await get(`/oidc/auth?${q}`);
  assert.equal(start.status, 303);
  const interaction = start.headers.get('location');
  // CP4: provider chuyển tới trang đồng ý ở CỔNG `id.` (URL tuyệt đối); issuer vẫn ở main.
  assert.match(interaction, /^https?:\/\/id\.[^/]+\/oidc\/interaction\/[\w-]+$/);
  let jar = cookiesOf(start);

  // CP4: cổng `id.` đọc tóm tắt THEO UID, không cookie; uid lạ ⇒ 404.
  const uid = interaction.split('/').pop();
  const sum = await get(`/api/identity/oidc-summary/${uid}`);
  assert.equal(sum.status, 200);
  const sd = await sum.json();
  assert.equal(sd.uid, uid);
  assert.ok(sd.scopes.includes('openid'));
  // TM5: cổng biết issuer của luồng (để chọn đường đồng ý cùng site / khác site).
  assert.equal(sd.issuer, `${base}/oidc`);
  assert.equal(sum.headers.get('cache-control'), 'no-store');
  assert.equal((await get('/api/identity/oidc-summary/khong-ton-tai-uid-nao')).status, 404);

  const auth = `Bearer ${await signIdentity({ sub: USER }, process.env.INTERNAL_IDENTITY_SECRET)}`;
  const fin = await fetch(`${base}/api/identity/oidc/interaction/finish`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: auth,
      'x-oidc-cookie': jar.join('; '),
    },
    body: JSON.stringify({ allow: true }),
  });
  assert.equal(fin.status, 200, await fin.clone().text());
  const { redirectTo } = await fin.json();

  // Lần chuyển hướng tiếp theo có thể qua thêm một chặng resume - theo tới redirect_uri.
  let url = redirectTo;
  for (let i = 0; i < 4 && !url.startsWith(REDIRECT); i++) {
    const r = await get(url, jar);
    jar = [...jar, ...cookiesOf(r)];
    url = r.headers.get('location');
    assert.ok(url, `chặng ${i} không chuyển hướng (mã ${r.status})`);
  }
  const back = new URL(url);
  assert.equal(back.searchParams.get('state'), 'st');
  return { code: back.searchParams.get('code'), verifier };
}

test('discovery: chỉ code + PKCE S256, không implicit/password, không đăng ký động', async () => {
  const d = await (await get('/oidc/.well-known/openid-configuration')).json();
  assert.equal(d.issuer, `${base}/oidc`);
  assert.deepEqual(d.response_types_supported, ['code']);
  assert.deepEqual(d.code_challenge_methods_supported, ['S256']);
  assert.ok(!d.grant_types_supported.includes('implicit'));
  assert.ok(!d.grant_types_supported.includes('password'));
  assert.equal(d.registration_endpoint, undefined);
});

test('JWKS công khai: ES256, KHÔNG lộ phần riêng tư', async () => {
  const { keys } = await (await get('/oidc/jwks')).json();
  assert.equal(keys[0].alg, 'ES256');
  assert.equal(keys[0].d, undefined);
});

test('thiếu PKCE ⇒ từ chối (invalid_request), không phát mã', async () => {
  const q = new URLSearchParams({
    client_id: CLIENT,
    response_type: 'code',
    redirect_uri: REDIRECT,
    scope: 'openid',
  });
  const r = await get(`/oidc/auth?${q}`);
  const loc = r.headers.get('location') || '';
  assert.match(loc, /error=invalid_request/);
  assert.doesNotMatch(loc, /[?&]code=/);
});

test('redirect_uri lệch (dù cùng tiền tố) ⇒ 400 tại chỗ, KHÔNG chuyển hướng', async () => {
  const { challenge } = pkce();
  const q = new URLSearchParams({
    client_id: CLIENT,
    response_type: 'code',
    redirect_uri: `${REDIRECT}/../evil`,
    scope: 'openid',
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  const r = await get(`/oidc/auth?${q}`);
  assert.equal(r.status, 400);
  assert.equal(r.headers.get('location'), null);
});

test('trọn luồng: mã + PKCE ⇒ id_token đúng sub; sai verifier ⇒ invalid_grant', async () => {
  const { code, verifier } = await authorize();
  const bad = await tokenReq({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT,
    code_verifier: 'x'.repeat(43),
  });
  assert.equal(bad.status, 400);

  const again = await authorize();
  const ok = await tokenReq({
    grant_type: 'authorization_code',
    code: again.code,
    redirect_uri: REDIRECT,
    code_verifier: again.verifier,
  });
  assert.equal(ok.status, 200, await ok.clone().text());
  const t = await ok.json();
  const claims = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url').toString());
  assert.equal(claims.sub, userId);
  assert.ok(t.refresh_token);
  void verifier;
});

test('refresh token xoay vòng; dùng lại token cũ ⇒ thu hồi cả grant', async () => {
  const { code, verifier } = await authorize();
  const first = await (
    await tokenReq({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT,
      code_verifier: verifier,
    })
  ).json();
  const r1 = await tokenReq({ grant_type: 'refresh_token', refresh_token: first.refresh_token });
  assert.equal(r1.status, 200);
  const second = await r1.json();
  assert.notEqual(second.refresh_token, first.refresh_token);

  const reuse = await tokenReq({ grant_type: 'refresh_token', refresh_token: first.refresh_token });
  assert.equal(reuse.status, 400);
  const after = await tokenReq({
    grant_type: 'refresh_token',
    refresh_token: second.refresh_token,
  });
  assert.equal(after.status, 400, 'grant phải bị thu hồi sau khi phát hiện dùng lại');
});

test('đổi sessionVersion ⇒ refresh token chết (trigger Postgres)', async () => {
  const { code, verifier } = await authorize();
  const t = await (
    await tokenReq({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT,
      code_verifier: verifier,
    })
  ).json();
  await prisma.user.update({ where: { id: userId }, data: { sessionVersion: { increment: 1 } } });
  const r = await tokenReq({ grant_type: 'refresh_token', refresh_token: t.refresh_token });
  assert.equal(r.status, 400);
});

test('idp_hint (QT4): google/github trả về khi chưa đăng nhập; giá trị lạ ⇒ null', async () => {
  const hintFor = async (idpHint) => {
    const { challenge } = pkce();
    const q = new URLSearchParams({
      client_id: CLIENT,
      response_type: 'code',
      redirect_uri: REDIRECT,
      scope: 'openid',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      idp_hint: idpHint,
    });
    const start = await get(`/oidc/auth?${q}`);
    assert.equal(start.status, 303);
    const r = await fetch(`${base}/api/identity/oidc-hint`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-oidc-cookie': cookiesOf(start).join('; ') },
      body: '{}',
    });
    assert.equal(r.status, 200);
    return (await r.json()).hint;
  };
  assert.equal(await hintFor('google'), 'google');
  assert.equal(await hintFor('github'), 'github');
  assert.equal(await hintFor('apple'), null);
  assert.equal(await hintFor('https://ke-tan-cong.example'), null);
  // Không có cookie interaction ⇒ null, không lỗi 500.
  const r = await fetch(`${base}/api/identity/oidc-hint`, { method: 'POST' });
  assert.deepEqual(await r.json(), { hint: null });
});

// PRO-B (ADR-0002): access token THẬT của provider ⇒ /ent/me trả JWS ký bằng đúng khoá
// công bố ở JWKS (cùng `kid`), `aud` = client. Không scope ⇒ 403.
test('quyền lợi: access token có scope tsudev.entitlements ⇒ JWS kiểm được bằng JWKS', async () => {
  const tokenFor = async (scope) => {
    const { code, verifier } = await authorize(scope);
    const r = await tokenReq({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT,
      code_verifier: verifier,
    });
    assert.equal(r.status, 200, await r.clone().text());
    return (await r.json()).access_token;
  };
  const without = await tokenFor('openid profile');
  const r403 = await fetch(`${base}/ent/me`, { headers: { authorization: `Bearer ${without}` } });
  assert.equal(r403.status, 403);

  const at = await tokenFor('openid tsudev.entitlements');
  const r = await fetch(`${base}/ent/me`, { headers: { authorization: `Bearer ${at}` } });
  assert.equal(r.status, 200, await r.clone().text());
  const { jws } = await r.json();
  const [h, b] = jws.split('.');
  const header = JSON.parse(Buffer.from(h, 'base64url').toString());
  const payload = JSON.parse(Buffer.from(b, 'base64url').toString());
  const { keys } = await (await get('/oidc/jwks')).json();
  const jwk = keys.find((k) => k.kid === header.kid);
  assert.ok(jwk, 'kid của JWS phải có trong JWKS');
  const { verify } = require('node:crypto');
  const ok = verify(
    'sha256',
    Buffer.from(`${h}.${b}`),
    { key: createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' },
    Buffer.from(jws.split('.')[2], 'base64url')
  );
  assert.ok(ok);
  assert.equal(payload.iss, `${base}/oidc`);
  assert.equal(payload.sub, userId);
  assert.equal(payload.aud, CLIENT);
  assert.equal(payload.badge, 'none');
});

/** /oidc/auth với client + redirect cho trước; trả mã HTTP và Location. */
async function authStatus(clientId, redirectUri) {
  const { challenge } = pkce();
  const q = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: 'openid tsudev.entitlements',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state: 'st',
    nonce: 'n',
  });
  const r = await get(`/oidc/auth?${q}`);
  return { status: r.status, location: r.headers.get('location') || '' };
}

test('client native loopback (RFC 8252 7.3): cổng bất kỳ ⇒ vào màn đăng nhập', async () => {
  for (const uri of [
    'http://127.0.0.1:53682/callback',
    'http://127.0.0.1:61001/callback',
    'http://[::1]:49152/callback',
  ]) {
    const r = await authStatus(NATIVE, uri);
    assert.ok([302, 303].includes(r.status), `${uri} ⇒ ${r.status}`);
    assert.match(r.location, /\/oidc\/interaction\//, uri);
  }
});

test('client native: localhost / path khác / https / userinfo ⇒ 400 tại chỗ', async () => {
  for (const uri of [
    'http://localhost:53682/callback',
    'http://127.0.0.1:53682/cb',
    'http://127.0.0.1:53682/callback/x',
    'https://127.0.0.1:53682/callback',
    'http://evil@127.0.0.1:53682/callback',
    'http://127.0.0.2:53682/callback',
  ]) {
    const r = await authStatus(NATIVE, uri);
    assert.equal(r.status, 400, uri);
    assert.equal(r.location, '', uri);
  }
});

test('client web có redirect loopback: cổng khác ⇒ 400 (không nới quy tắc cho web)', async () => {
  assert.ok(
    [302, 303].includes((await authStatus(WEBLOOP, 'http://127.0.0.1:3000/callback')).status)
  );
  assert.equal((await authStatus(WEBLOOP, 'http://127.0.0.1:3001/callback')).status, 400);
});

test('isLoopbackNative: chỉ loopback IP, không cổng, không localhost', () => {
  const { isLoopbackNative } = require('../dist/oidc.js');
  assert.equal(isLoopbackNative(['http://127.0.0.1/callback']), true);
  assert.equal(isLoopbackNative(['http://127.0.0.1/callback', 'http://[::1]/callback']), true);
  assert.equal(isLoopbackNative([]), false);
  assert.equal(isLoopbackNative(['http://127.0.0.1:8080/callback']), false);
  assert.equal(isLoopbackNative(['http://localhost/callback']), false);
  assert.equal(isLoopbackNative(['http://127.0.0.1/callback', 'https://a.tsudev.com/cb']), false);
  assert.equal(isLoopbackNative(['http://127.0.0.1/callback?x=1']), false);
  assert.equal(isLoopbackNative(['http://u@127.0.0.1/callback']), false);
});

test('TM5 issuer theo host: discovery + JWKS + iss của JWS quyền lợi theo X-Forwarded-Host trong danh sách', async () => {
  const alt = { 'x-forwarded-host': 'tsumind.test', 'x-forwarded-proto': 'https' };
  const d = await (
    await fetch(`${base}/oidc/.well-known/openid-configuration`, { headers: alt })
  ).json();
  assert.equal(d.issuer, 'https://tsumind.test/oidc');
  for (const k of ['authorization_endpoint', 'token_endpoint', 'jwks_uri', 'userinfo_endpoint']) {
    assert.ok(String(d[k]).startsWith('https://tsumind.test/oidc/'), `${k} = ${d[k]}`);
  }
  // Host lạ ⇒ issuer chính tắc, không phản chiếu tên miền người gọi tự đặt.
  const odd = await (
    await fetch(`${base}/oidc/.well-known/openid-configuration`, {
      headers: { 'x-forwarded-host': 'ke-gian.example' },
    })
  ).json();
  assert.equal(odd.issuer, `${base}/oidc`);
  // Hai issuer, MỘT bộ khoá.
  const a = await (await fetch(`${base}/oidc/jwks`, { headers: alt })).json();
  const b = await (await get('/oidc/jwks')).json();
  assert.deepEqual(a, b);

  // Access token phát ở issuer chính tắc vẫn đọc được quyền lợi qua tên kia; `iss` theo tên app gọi.
  const { code, verifier } = await authorize('openid tsudev.entitlements');
  const t = await (
    await tokenReq({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT,
      code_verifier: verifier,
    })
  ).json();
  const r = await fetch(`${base}/ent/me`, {
    headers: { authorization: `Bearer ${t.access_token}`, 'x-forwarded-host': 'tsumind.test' },
  });
  assert.equal(r.status, 200, await r.clone().text());
  const payload = JSON.parse(
    Buffer.from((await r.json()).jws.split('.')[1], 'base64url').toString()
  );
  assert.equal(payload.iss, 'https://tsumind.test/oidc');
});

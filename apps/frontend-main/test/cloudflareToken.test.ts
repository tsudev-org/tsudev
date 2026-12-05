// Chọn + kiểm token Cloudflare cho deploy (`scripts/cloudflare-token.js`, ADR-0003 bộ quy ước, phiếu TK1-ADR3).
// Không cần mạng: fetch được thay bằng bản giả. Sống ở đây để chạy trong CI cùng bộ test frontend-main.
import fs from 'fs';
import os from 'os';
import path from 'path';

const MODULE = path.join(__dirname, '../../../scripts/cloudflare-token.js');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chonToken, kiemToken, docTepEnv, CAN } = require(MODULE);

const GHIM = '9541f44e84433a32b013ec31bae14848';
const KHAC = '098cc741000000000000000000000000';
const thuMuc = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-token-'));
const tep = (ten: string, noiDung: string) => {
  const p = path.join(thuMuc, ten);
  fs.writeFileSync(p, noiDung, { mode: 0o600 });
  return p;
};
const envGoc = { ...process.env };
const fetchGoc = globalThis.fetch;
afterEach(() => {
  process.env = { ...envGoc };
  globalThis.fetch = fetchGoc;
});

test('docTepEnv: KEY=VALUE, bỏ chú thích, bỏ nháy, chấp nhận export', () => {
  const p = tep('a.env', '# x\nexport A="1"\nB=\'2\'\n\nC=3\n');
  expect(docTepEnv(p)).toEqual({ A: '1', B: '2', C: '3' });
});

test('môi trường có token ⇒ tầng 0; account môi trường khác ghim ⇒ ném', () => {
  process.env.CLOUDFLARE_API_TOKEN = 'test-token-not-real';
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  expect(chonToken(GHIM, '/khong/co').nguon).toBe('env');
  process.env.CLOUDFLARE_ACCOUNT_ID = KHAC;
  expect(() => chonToken(GHIM, '/khong/co')).toThrow(/khác tài khoản ghim/);
});

test('tầng 1: đọc tệp; account khác ghim ⇒ ném; thiếu khoá ⇒ ném; không tệp ⇒ oauth', () => {
  delete process.env.CLOUDFLARE_API_TOKEN;
  const ok = tep(
    'ok.env',
    `CLOUDFLARE_API_TOKEN=test-token-not-real\nCLOUDFLARE_ACCOUNT_ID=${GHIM}\n`
  );
  expect(chonToken(GHIM, ok)).toEqual({ nguon: 'tang1', token: 'test-token-not-real', tep: ok });
  const sai = tep(
    'sai.env',
    `CLOUDFLARE_API_TOKEN=test-token-not-real\nCLOUDFLARE_ACCOUNT_ID=${KHAC}\n`
  );
  expect(() => chonToken(GHIM, sai)).toThrow(/khác tài khoản ghim/);
  expect(() => chonToken(GHIM, tep('rong.env', 'X=1\n'))).toThrow(/thiếu khoá/);
  expect(chonToken(GHIM, path.join(thuMuc, 'khong-co.env')).nguon).toBe('oauth');
});

test('mã (bỏ chú thích) không trỏ tới token hạ tầng cloudflare.env', () => {
  const src = fs
    .readFileSync(MODULE, 'utf8')
    .split('\n')
    .filter((d) => !d.trim().startsWith('//'))
    .join('\n');
  expect(src).not.toMatch(/['"`/]cloudflare\.env['"`]/);
});

function giaFetch(maTheoDuong: Record<string, number>) {
  globalThis.fetch = (async (url: string) => {
    const k = Object.keys(maTheoDuong).find((d) => url.includes(d));
    const status = (k && maTheoDuong[k]) || 200;
    return {
      status,
      ok: status < 400,
      json: async () => ({ success: status < 400, result: { status: 'active' } }),
    };
  }) as unknown as typeof fetch;
}

test('kiemToken: frontend-main cần r2 + d1; id/console chỉ cần scripts', async () => {
  expect(CAN['frontend-main']).toEqual(['scripts', 'r2', 'd1']);
  giaFetch({ '/r2/': 403, '/d1/': 401 });
  const fm = await kiemToken({ token: 't', account: GHIM, app: 'frontend-main' });
  expect(fm.ok).toBe(false);
  expect(fm.thieu).toEqual(['r2 (HTTP 403)', 'd1 (HTTP 401)']);
  expect((await kiemToken({ token: 't', account: GHIM, app: 'id' })).ok).toBe(true);
  giaFetch({ 'tokens/verify': 401 });
  expect((await kiemToken({ token: 't', account: GHIM, app: 'id' })).lyDo).toMatch(
    /không còn hiệu lực/
  );
});

'use strict';
// Chọn token Cloudflare cho deploy theo ADR-0003 bộ quy ước (tài khoản × nhóm quyền, SECURITY_BASELINE 12.6).
//
// Thứ tự:
//   1. `CLOUDFLARE_API_TOKEN` đã có trong môi trường  ⇒ tầng 0 (CI, Environment secret `production`).
//   2. `~/.config/tsumind/cloudflare-tsumind-workers.env` ⇒ tầng 1 máy agent, nhóm quyền `workers`.
//   3. Không có token ⇒ đăng nhập OAuth của wrangler trong cấu hình RIÊNG `~/.config/wrangler-tsudev`
//      (đường cũ, chỉ để không gián đoạn tới khi tầng 1 đủ quyền cho mọi Worker).
//
// KHÔNG BAO GIỜ đọc `~/.config/tsumind/cloudflare.env`: đó là token hạ tầng (Zone/DNS/Access) của `tsumind-infra`,
// ADR-0003 cấm dùng để deploy. Giá trị token không bao giờ được in - chỉ tên tệp, tên biến, mã lỗi.
const fs = require('fs');
const os = require('os');
const path = require('path');

const TANG1 = path.join(os.homedir(), '.config/tsumind/cloudflare-tsumind-workers.env');
const API = 'https://api.cloudflare.com/client/v4';

// Đọc tệp KEY=VALUE vào bộ nhớ (không `source`, không in). Bỏ dòng trống/chú thích, bỏ nháy bao ngoài.
function docTepEnv(tep) {
  const out = {};
  for (const dong of fs.readFileSync(tep, 'utf8').split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(dong);
    if (!m) continue;
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

// Quyền cần theo Worker (khớp binding trong `apps/<app>/wrangler.jsonc`).
const CAN = {
  'frontend-main': ['scripts', 'r2', 'd1'], // r2: cache ISR `tsudev-next-cache`; d1: `tsudev-luot-xem`
  console: ['scripts'],
  id: ['scripts'],
};

async function goi(token, duong) {
  try {
    const r = await fetch(`${API}/${duong}`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok && body.success !== false, body };
  } catch (e) {
    return { status: 0, ok: false, body: { errors: [{ message: String(e && e.message) }] } };
  }
}

// Kiểm CHỈ ĐỌC: token sống, đúng tài khoản ghim, đủ quyền cho app. Không ghi gì lên Cloudflare.
async function kiemToken({ token, account, app }) {
  const thieu = [];
  let v = await goi(token, `accounts/${account}/tokens/verify`); // Account API token
  if (!v.ok) v = await goi(token, 'user/tokens/verify'); // user token (cũ)
  if (!v.ok || (v.body.result && v.body.result.status !== 'active')) {
    return { ok: false, lyDo: `token không còn hiệu lực (HTTP ${v.status})`, thieu };
  }
  const tham = {
    scripts: `accounts/${account}/workers/scripts`,
    r2: `accounts/${account}/r2/buckets/tsudev-next-cache`,
    d1: `accounts/${account}/d1/database?name=tsudev-luot-xem`,
  };
  for (const q of CAN[app] || ['scripts']) {
    const r = await goi(token, tham[q]);
    if (!r.ok) thieu.push(`${q} (HTTP ${r.status})`);
  }
  return thieu.length
    ? { ok: false, lyDo: `token thiếu quyền: ${thieu.join(', ')}`, thieu }
    : { ok: true, thieu };
}

// Trả { nguon: 'env' | 'tang1' | 'oauth', token?, tep? }. Ném lỗi khi tầng 1 ghim sai tài khoản.
function chonToken(accountGhim, tep = TANG1) {
  if (process.env.CLOUDFLARE_API_TOKEN) {
    const acc = process.env.CLOUDFLARE_ACCOUNT_ID;
    if (acc && acc !== accountGhim) {
      throw new Error(
        `CLOUDFLARE_ACCOUNT_ID trong môi trường (${acc.slice(0, 8)}…) khác tài khoản ghim`
      );
    }
    return { nguon: 'env', token: process.env.CLOUDFLARE_API_TOKEN };
  }
  if (fs.existsSync(tep)) {
    const kv = docTepEnv(tep);
    if (!kv.CLOUDFLARE_API_TOKEN) throw new Error(`${tep} thiếu khoá CLOUDFLARE_API_TOKEN`);
    if (kv.CLOUDFLARE_ACCOUNT_ID && kv.CLOUDFLARE_ACCOUNT_ID !== accountGhim) {
      throw new Error(
        `${tep}: CLOUDFLARE_ACCOUNT_ID (${kv.CLOUDFLARE_ACCOUNT_ID.slice(0, 8)}…) khác tài khoản ghim`
      );
    }
    return { nguon: 'tang1', token: kv.CLOUDFLARE_API_TOKEN, tep };
  }
  return { nguon: 'oauth' };
}

module.exports = { chonToken, kiemToken, docTepEnv, TANG1, CAN };

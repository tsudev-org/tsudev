#!/usr/bin/env node
'use strict';
// Dựng và phát hành frontend-main lên Cloudflare Workers.
//
// TỒN TẠI VÌ MỘT LỖ HỔNG THẬT, đã xảy ra trên production ngày 16/08/2026:
//
// `apps/frontend-main/.env.local` là BẢN SAO NGUYÊN VĂN của `.env` gốc (do
// scripts/write-env-local.js sinh ra), gồm cả NEXTAUTH_SECRET=change-me-secret,
// khoá ký dev, và - vào thời điểm sự cố - hai cờ bỏ qua xác thực dùng cho dev
// và E2E. Next xếp `.env.local` CAO HƠN `.env.production`,
// còn lệnh deploy thì chạy trên máy dev - nên mọi giá trị dev bị nướng vào bản
// production. Hậu quả đã đo được: NextAuth bật provider `e2e-dev`, tức là BẤT KỲ
// AI cũng đăng nhập được vào tài khoản ADMIN bằng mật khẩu `devpass`.
//
// Provider đó nay đã bị gỡ hẳn, nhưng lỗ hổng thì KHÔNG phải là nó: lỗ hổng là
// việc giá trị dev đi được vào bản dựng production. Biến dev tiếp theo sẽ khác
// tên, và tệp này tồn tại để chặn cả những biến chưa được đặt ra.
//
// Chặn từng biến một là trò đuổi bắt: mỗi biến dev mới thêm vào `.env` lại là
// một lỗ mới, và không có gì báo lỗi. Nên ở đây làm điều dứt khoát: DỜI
// `.env.local` RA KHỎI ĐƯỜNG trong suốt lúc dựng, rồi trả lại.
//
// Biến môi trường production đến từ hai nguồn, cả hai đều không phải file này:
//   - NEXT_PUBLIC_* (nội suy lúc build) ← apps/frontend-main/.env.production
//   - biến/secret lúc chạy            ← wrangler.jsonc `vars` + `wrangler secret`

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { loadTopology, prodUrl, legacyProdUrls } = require('./topology/load');
const { chonToken, kiemToken, TANG1 } = require('./cloudflare-token');

const ROOT = path.resolve(__dirname, '..');
// `--app console` (CP2): cùng một đường phát hành an toàn (dời .env.local, kiểm tài khoản) cho Worker thứ hai.
// `--app id` (CP4): cổng xác thực `id.tsumind.com`.
const APPS = ['frontend-main', 'console', 'id'];
const appFlag = process.argv.indexOf('--app');
const APP_NAME = appFlag > 0 ? process.argv[appFlag + 1] : 'frontend-main';
if (!APPS.includes(APP_NAME)) {
  console.error(`Không biết app "${APP_NAME}". Dùng: ${APPS.join(' | ')}`);
  process.exit(1);
}
const APP = path.join(ROOT, 'apps', APP_NAME);
const ENV_LOCAL = path.join(APP, '.env.local');
const STASHED = path.join(APP, '.env.local.deploy-stash');
// Tài khoản Cloudflare chứa Worker `tsudev` và bucket `tsudev-next-cache` (không phải bí mật:
// nó nằm trong mọi URL API của Cloudflare). Khớp `node_modules/.cache/wrangler/wrangler-account.json`.
const CF_ACCOUNT = '9541f44e84433a32b013ec31bae14848';

const action = process.argv[2] || 'deploy';
if (!['deploy', 'preview', 'upload'].includes(action)) {
  console.error(`Không biết hành động "${action}". Dùng: deploy | preview | upload`);
  process.exit(1);
}

// Chạy cả bước kiểm tài khoản rồi dừng, không dựng/không deploy: `npm --workspace apps/<app> run deploy -- --kiem`.
const KIEM = process.argv.includes('--kiem');

// Tài khoản + token Cloudflare TRƯỚC khi dựng (ADR-0003, scripts/cloudflare-token.js). Lịch sử: `~/.config/.wrangler`
// dùng CHUNG cho mọi phiên trên máy và ngày 12/11/2026 bị đăng nhập sang tài khoản khác. Khi đó deploy không báo
// "sai tài khoản": bước đẩy cache R2 thử lại VÔ HẠN với lỗi "Failed to send request to R2 worker ... timeout" (thật
// ra là 403). Nay ưu tiên token (tầng 0 môi trường → tầng 1 `cloudflare-tsumind-workers.env`), kiểm CHỈ ĐỌC đủ quyền
// cho đúng Worker; thiếu quyền ở tầng 1 thì quay về OAuth trong cấu hình RIÊNG `~/.config/wrangler-tsudev`.
async function chuanBiTaiKhoan() {
  let cf;
  try {
    cf = chonToken(CF_ACCOUNT);
  } catch (e) {
    console.error(`✘ ${e.message}`);
    process.exit(1);
  }
  if (cf.token) {
    const ten =
      cf.nguon === 'env' ? 'CLOUDFLARE_API_TOKEN (môi trường, tầng 0)' : `${cf.tep} (tầng 1)`;
    const k = await kiemToken({ token: cf.token, account: CF_ACCOUNT, app: APP_NAME });
    if (k.ok) {
      console.log(
        `⇢ token ${ten}: hợp lệ, tài khoản ${CF_ACCOUNT.slice(0, 8)}…, đủ quyền cho ${APP_NAME}`
      );
      return { CLOUDFLARE_API_TOKEN: cf.token, CLOUDFLARE_ACCOUNT_ID: CF_ACCOUNT };
    }
    if (cf.nguon === 'env') {
      console.error(`✘ ${ten}: ${k.lyDo}`);
      process.exit(1);
    }
    console.warn(
      `⚠ ${ten}: ${k.lyDo}.\n  👤 Thêm quyền cho token nhóm workers (docs/cloudflare-tokens.md mục 1). Tạm dùng OAuth wrangler-tsudev.`
    );
  }
  let accounts = [];
  try {
    const out = execFileSync('npx', ['wrangler', 'whoami', '--json'], {
      cwd: APP,
      env: process.env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    accounts = (JSON.parse(out).accounts || []).map((a) => a.id);
  } catch {
    // chưa đăng nhập ⇒ accounts rỗng ⇒ dừng ở dưới với hướng dẫn
  }
  if (!accounts.includes(CF_ACCOUNT)) {
    console.error(
      `✘ Không có token tầng 1 đủ quyền, và wrangler OAuth không thấy tài khoản Cloudflare của tsumind (${CF_ACCOUNT.slice(0, 8)}…); đang thấy: ${
        accounts.map((a) => a.slice(0, 8)).join(', ') || '(chưa đăng nhập)'
      }.\n  Cách 1 (đích ADR-0003): token ${TANG1} đủ quyền.\n  Cách 2 (tạm): XDG_CONFIG_HOME=$HOME/.config/wrangler-tsudev npm --workspace apps/${APP_NAME} run deploy\n  KHÔNG chạy \`wrangler login\` trên cấu hình chung - nó đổi tài khoản của mọi phiên khác.`
    );
    process.exit(1);
  }
  console.log(`⇢ OAuth wrangler-tsudev: tài khoản Cloudflare ${CF_ACCOUNT.slice(0, 8)}… - khớp`);
  return {};
}

function chayDeploy(cfEnv) {
  // Lần chạy trước bị giết cứng có thể để lại file dời dở. Trả lại TRƯỚC khi làm gì
  // khác, nếu không máy dev im lặng mất .env.local.
  if (fs.existsSync(STASHED) && !fs.existsSync(ENV_LOCAL)) {
    fs.renameSync(STASHED, ENV_LOCAL);
    console.log('↩ trả lại .env.local còn sót từ lần chạy trước');
  }

  let stashed = false;
  function restore() {
    if (stashed && fs.existsSync(STASHED)) {
      fs.renameSync(STASHED, ENV_LOCAL);
      stashed = false;
      console.log('↩ đã trả lại .env.local');
    }
  }
  process.on('exit', restore);
  ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((s) => process.on(s, () => process.exit(130)));

  try {
    if (fs.existsSync(ENV_LOCAL)) {
      fs.renameSync(ENV_LOCAL, STASHED);
      stashed = true;
      console.log('⇢ tạm dời .env.local ra khỏi bản dựng production');
    }

    const mainUrl = prodUrl(loadTopology(), 'main');
    console.log(`⇢ NEXT_PUBLIC_MAIN_URL=${mainUrl}`);

    const env = {
      ...process.env,
      ...cfEnv,
      NEXT_PUBLIC_MAIN_URL: mainUrl,
      // CP3: site công khai chuyển /admin, /studio sang đây và menu trỏ thẳng tới đây - cùng lý do phải đặt ở shell.
      NEXT_PUBLIC_CONSOLE_URL: prodUrl(loadTopology(), 'console'),
      // CP4: liên kết đăng nhập/tài khoản trỏ thẳng cổng `id.`; tsumind.com chuyển 308 các trang cũ.
      NEXT_PUBLIC_ID_URL: prodUrl(loadTopology(), 'id'),
      // TM5b (ADR-0006): tên miền cũ - proxy.ts phục vụ lớp mỏng miễn trừ, 301 phần còn lại.
      NEXT_PUBLIC_LEGACY_MAIN_URLS: legacyProdUrls(loadTopology()).join(','),
      // Bản dựng KHÔNG được nói chuyện với backend nào. Không đặt thì getStaticProps
      // rơi về địa chỉ mặc định (localhost) của lib/services.ts - và nếu máy dev
      // đang chạy dev stack, dữ liệu DEV đi vào bản dựng + cache ISR đẩy lên R2, hoặc
      // build đỏ ("`redirect` can not be returned from getStaticProps", /projects -
      // ISS-20261125-0204, gặp 25/11/2026). Cổng 9 (discard) đóng ⇒ lỗi kết nối ngay,
      // y như CI. Lúc CHẠY, Worker đọc ba biến này từ `vars` của wrangler.jsonc.
      CONTENT_SERVICE_URL: 'http://127.0.0.1:9',
      STORAGE_SERVICE_URL: 'http://127.0.0.1:9',
      AUTH_SERVICE_URL: 'http://127.0.0.1:9',
      // Hai cờ dev từng được xoá tường minh ở đây làm đai an toàn thứ hai. Cả hai
      // nay đã bị GỠ KHỎI MÃ NGUỒN - không còn dòng nào đọc chúng - nên việc xoá
      // ở đây là mã chết, và mã chết trong một tệp bảo mật đọc như một lớp phòng
      // thủ đang hoạt động.
      //
      // Lớp phòng thủ THẬT vẫn là việc dời .env.local ra khỏi đường ở trên: nó bảo
      // vệ mọi biến dev, kể cả những biến chưa tồn tại lúc viết dòng này.
    };

    // execFileSync, KHÔNG qua shell: `action` đã qua danh sách trắng ở đầu tệp,
    // nhưng ghép nó vào một chuỗi shell là để lớp an toàn duy nhất nằm cách đó 40
    // dòng. Truyền dạng mảng đối số thì không ký tự nào thành lệnh được.
    const opts = { cwd: APP, stdio: 'inherit', env };

    // Tài khoản Cloudflare đã kiểm ở chuanBiTaiKhoan() TRƯỚC khi dời .env.local.

    // Cổng chống tráo QR / số tài khoản của /ung-ho (phiếu 20261112-01 mục 3.4): ảnh QR
    // phải khớp SHA-256 đã ghim và VietQR phải trỏ đúng tài khoản - lệch thì KHÔNG dựng.
    const GATE_TEST = {
      'frontend-main': 'test/ungHo.test.ts',
      console: 'test/consoleGate.test.ts',
      id: 'test/idGate.test.ts',
    };
    execFileSync('npx', ['jest', GATE_TEST[APP_NAME]], {
      ...opts,
      env: { ...env, NODE_ENV: 'test' },
    });
    // OpenNext gọi `npm run build` ⇒ `prebuild` của console tự chép phông/logo dùng chung.
    execFileSync('npx', ['opennextjs-cloudflare', 'build'], opts);
    execFileSync('npx', ['opennextjs-cloudflare', action], opts);
  } finally {
    restore();
  }

  // Bản production vừa lên ⇒ gắn thẻ deploy `deploy-YYYY.MM.DD.N` cho commit đó
  // (scripts/release-tag.js). Chỉ khi deploy thật; điều kiện không đủ (HEAD không
  // trùng origin/main, cây bẩn) chỉ cảnh báo - Worker đã lên rồi, đừng báo thất bại.
  // Thẻ deploy-* đánh dấu bản của site công khai (CHANGELOG) - console không gắn thẻ riêng.
  if (action === 'deploy' && APP_NAME === 'frontend-main') {
    // BỎ XDG_CONFIG_HOME: deploy chạy với cấu hình wrangler riêng
    // (XDG_CONFIG_HOME=~/.config/wrangler-tsudev), và `gh` - trình cấp thông tin đăng
    // nhập cho `git push` - cũng đọc cấu hình theo biến đó ⇒ không thấy phiên GitHub
    // ⇒ "could not read Username" (thẻ v2026.11.16.1 và .2 đều phải đẩy tay vì thế).
    const tagEnv = { ...process.env };
    delete tagEnv.XDG_CONFIG_HOME;
    execFileSync(process.execPath, [path.join(__dirname, 'release-tag.js'), '--from-deploy'], {
      cwd: ROOT,
      stdio: 'inherit',
      env: tagEnv,
    });
  }
}

chuanBiTaiKhoan().then((cfEnv) => {
  if (KIEM) {
    console.log('✔ --kiem: chỉ đọc, không dựng, không deploy');
    return;
  }
  chayDeploy(cfEnv);
});

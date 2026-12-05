#!/usr/bin/env node
'use strict';
/**
 * Chụp trạng thái GitHub của repo từng app hệ sinh thái và ghi `packages/ui/src/lib/contributors.json`:
 *   - `visibility` (phiếu 20261125-ECO2, tsudev-standards PRODUCT_POLICY 3.7.7) - nguồn DUY NHẤT của nhãn
 *     OPEN (repo `public`) / PRIVATE. Repo không đọc được (404/403 - private mà token không có quyền) ghi
 *     `private`: không bao giờ đoán OPEN;
 *   - số CONTRIBUTORS (phiếu 20261125-ECO1, phase ECO1-a) - dòng "Author: TsuMIND + N Contributors". Repo
 *     không public thì KHÔNG đếm (không lộ gì từ repo private) - ghi 0.
 *
 *   npm run eco:contributors              # tải + ghi bản chụp (in danh sách login để người duyệt PR đối chiếu)
 *   npm run eco:contributors -- --check   # chỉ báo bản chụp có lệch GitHub không (exit 1 nếu lệch)
 *
 * Vì sao BẢN CHỤP đã commit chứ không gọi GitHub lúc chạy (giống pkg-catalog-sync.js): trang chủ + /apps là
 * trang tĩnh/ISR, CSP `connect-src` không mở api.github.com, giới hạn 60 lượt/giờ cho IP ẩn danh, và bản dựng
 * không được phụ thuộc mạng. Action `.github/workflows/eco-contributors.yml` chạy hằng tuần, đổi thì mở PR.
 *
 * Danh sách repo đọc từ trường `repo: '<owner>/<name>'` trong `packages/ui/src/lib/ecosystem.ts` - KHÔNG khai
 * lại ở đây (test `ecosystem.test.ts` canh mọi `repo` đều có số trong JSON và ngược lại).
 *
 * App fork khai thêm `upstream: '<owner>/<tên>'` ngay sau `repo:` (phiếu BQ1C): số đếm = người KHÁC NHAU của cả
 * hai repo (BQ1 mục 4 "đếm cả repo gốc"), cùng bộ lọc. Repo gốc phải public, không thì dừng (không đoán).
 *
 * Lọc (chỉ đếm NGƯỜI ĐÓNG GÓP KHÁC chủ dự án - chủ dự án đã nằm trong chữ "TsuMIND"):
 *   - bot: `type === 'Bot'` hoặc login đuôi `[bot]`;
 *   - tài khoản của chủ dự án (TsuMIND): OWNER_LOGINS;
 *   - tài khoản tự động/AI không phải người: AUTOMATION_LOGINS.
 * Có `GITHUB_TOKEN` thì dùng (CI); không có vẫn chạy (60 lượt/giờ là đủ cho ~10 repo).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ECOSYSTEM = path.join(ROOT, 'packages', 'ui', 'src', 'lib', 'ecosystem.ts');
const OUT = path.join(ROOT, 'packages', 'ui', 'src', 'lib', 'contributors.json');

/** Tài khoản GitHub của chủ dự án - hiện chung một chữ "TsuMIND", không tính là contributor. */
// `tsumind-tsudev`: tài khoản làm việc sau D-19 (phiếu BQ1C).
// Tmy156: tài khoản của chủ dự án, người tạo repo gốc TsuTmyLINK/tsutmylink (chủ dự án xác nhận 03/12/2026).
const OWNER_LOGINS = ['nguyentrangtinhsu', 'tsudev-tsudev', 'tsumind-tsudev', 'b4djl1h', 'Tmy156'];
/** Tài khoản tự động không phải người (GitHub không gắn `type: Bot` cho chúng). */
const AUTOMATION_LOGINS = [
  'claude',
  'copilot',
  'github-actions',
  'web-flow',
  'actions-user',
  'weblate',
  // Kiểu `User` nhưng là dịch vụ nén ảnh tự động (repo gốc TrafficMonitor, phiếu BQ1C).
  'imgbotapp',
];
const SKIP = new Set([...OWNER_LOGINS, ...AUTOMATION_LOGINS].map((l) => l.toLowerCase()));

// tsumind-org/* hoặc repo còn sống dưới tài khoản cũ tsudev-tsudev (vd. app-la-ban) - nhưng KHÔNG BAO GIỜ một
// tên đã chuyển/đổi tên (chỉ sống nhờ chuyển hướng của GitHub, ~/.claude/CLAUDE.md).
const REPO_RE = /^(tsumind-org|tsudev-tsudev)\/[A-Za-z0-9._-]+$/;
// Repo sản phẩm ở tổ chức RIÊNG của hệ (ngoài tsumind-org) - liệt kê TỪNG repo, không mở cả tổ chức. Thêm dòng chỉ
// khi tài khoản tsumind-tsudev là admin của tổ chức đó (`gh api user/memberships/orgs/<tổ chức>`, đo 03/12/2026
// TsuTmyLINK: admin, active). Đồng bộ với test packages/ui/test/ecosystem.test.ts.
const EXTRA_REPOS = new Set(['TsuTmyLINK/tsutmylink']);
const OLD_NAMES = new Set([
  'tsudev',
  'tsudev-files',
  'tsudev-contact',
  'tsudev-swico',
  'swico',
  'tsudev-cwico',
  'tsudev-trafficmonitor',
  'tsudev-standards',
]);
// Repo gốc của app fork: bất kỳ chủ sở hữu nào, chỉ ký tự hợp lệ của GitHub.
const UPSTREAM_RE = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
const MAX_PAGES = 20; // 2000 contributors - trần an toàn, vượt là dừng chứ không lặp mãi

function fail(msg) {
  console.error(`eco-contributors: ${msg}`);
  process.exit(1);
}

/** Đọc mọi `repo: '...'` trong ecosystem.ts (chỉ chấp nhận repo trong tsumind-org + EXTRA_REPOS). */
function readRepos() {
  const src = fs.readFileSync(ECOSYSTEM, 'utf8');
  const repos = [...src.matchAll(/^\s*repo:\s*'([^']+)'/gm)].map((m) => m[1]);
  if (repos.length === 0) fail('không thấy trường `repo:` nào trong ecosystem.ts');
  for (const r of repos) {
    if (!REPO_RE.test(r) && !EXTRA_REPOS.has(r))
      fail(`repo không hợp lệ (phải tsumind-org/*, tsudev-tsudev/* hoặc trong EXTRA_REPOS): ${r}`);
    const [owner, name] = r.split('/');
    if (owner === 'tsudev-tsudev' && OLD_NAMES.has(name)) fail(`repo mang tên cũ đã chuyển: ${r}`);
  }
  return [...new Set(repos)].sort();
}

/** `repo` → `upstream` cho app fork (`upstream:` ngay dòng sau `repo:` trong ecosystem.ts). */
function readUpstreams() {
  const src = fs.readFileSync(ECOSYSTEM, 'utf8');
  const map = {};
  for (const m of src.matchAll(/^\s*repo:\s*'([^']+)',\s*\n\s*upstream:\s*'([^']+)'/gm)) {
    if (!UPSTREAM_RE.test(m[2])) fail(`upstream không hợp lệ: ${m[2]}`);
    map[m[1]] = m[2];
  }
  // `upstream:` lạc chỗ (không ngay sau `repo:`) sẽ bị bỏ qua im lặng - chặn ở đây.
  const all = [...src.matchAll(/^\s*upstream:\s*'([^']+)'/gm)].length;
  if (all !== Object.keys(map).length) fail('mọi `upstream:` phải nằm NGAY dòng sau `repo:`');
  return map;
}

/** Có phải người đóng góp được tính không. */
function counts(c) {
  const login = String(c.login || '');
  if (!login) return false;
  if (c.type === 'Bot' || /\[bot\]$/i.test(login)) return false;
  return !SKIP.has(login.toLowerCase());
}

function ghHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'tsudev-eco-contributors',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
}

/** `public` | `private` | `internal`; 404/403 (không đọc được) ⇒ `private` - không đoán OPEN. */
async function fetchVisibility(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: ghHeaders(),
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404 || res.status === 403) return 'private';
  if (!res.ok) fail(`${repo}: GitHub trả ${res.status} (${(await res.text()).slice(0, 200)})`);
  const body = await res.json();
  const v = String(body.visibility || (body.private === false ? 'public' : 'private'));
  return v === 'public' ? 'public' : 'private';
}

async function fetchContributors(repo) {
  const headers = ghHeaders();
  const all = [];
  let url = `https://api.github.com/repos/${repo}/contributors?per_page=100`;
  for (let page = 0; url; page++) {
    if (page >= MAX_PAGES) fail(`${repo}: quá ${MAX_PAGES} trang contributors`);
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
    // 204 = repo rỗng (chưa commit) - không có contributor nào.
    if (res.status === 204) break;
    if (!res.ok) fail(`${repo}: GitHub trả ${res.status} (${(await res.text()).slice(0, 200)})`);
    const body = await res.json();
    if (!Array.isArray(body)) fail(`${repo}: phản hồi không phải mảng`);
    all.push(...body);
    const next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get('link') || '');
    url = next ? next[1] : null;
  }
  return all
    .filter(counts)
    .map((c) => c.login)
    .sort((a, b) => a.localeCompare(b));
}

async function main() {
  const check = process.argv.includes('--check');
  const repos = readRepos();
  const upstreams = readUpstreams();
  const result = {};
  const visibility = {};
  for (const repo of repos) {
    visibility[repo] = await fetchVisibility(repo);
    // Repo không public: không đếm, không in login (không lộ gì từ repo private).
    let logins = visibility[repo] === 'public' ? await fetchContributors(repo) : [];
    const up = upstreams[repo];
    if (up && visibility[repo] === 'public') {
      if ((await fetchVisibility(up)) !== 'public') fail(`${repo}: repo gốc ${up} không public`);
      const seen = new Set(logins.map((l) => l.toLowerCase()));
      const extra = (await fetchContributors(up)).filter((l) => !seen.has(l.toLowerCase()));
      console.log(`  + repo gốc ${up}: ${extra.length} người khác`);
      logins = [...logins, ...extra].sort((a, b) => a.localeCompare(b));
    }
    result[repo] = logins.length;
    console.log(
      `${repo} [${visibility[repo]}]: ${logins.length}${logins.length ? ` - ${logins.join(', ')}` : ''}`
    );
  }
  // Chỉ số đếm vào JSON (tệp này vào bundle trình duyệt của / và /apps - giữ nhỏ); danh sách login
  // in ra stdout để workflow đưa vào thân PR cho người duyệt đối chiếu.
  const next = JSON.stringify({ repos: result, visibility }, null, 2) + '\n';
  if (check) {
    // Chỉ ĐỌC ở chế độ kiểm; chế độ ghi thì ghi thẳng (git diff cho biết có đổi không) - không
    // "kiểm rồi ghi" trên cùng tệp (CodeQL js/file-system-race).
    let prev = '';
    try {
      prev = fs.readFileSync(OUT, 'utf8');
    } catch {
      /* chưa có bản chụp ⇒ coi như lệch */
    }
    if (prev !== next) fail('contributors.json lệch GitHub - chạy `npm run eco:contributors`');
    console.log('eco-contributors: khớp');
    return;
  }
  fs.writeFileSync(OUT, next);
  console.log(`eco-contributors: đã ghi ${path.relative(ROOT, OUT)}`);
}

main().catch((e) => fail(e && e.stack ? e.stack : String(e)));

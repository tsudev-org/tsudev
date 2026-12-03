#!/usr/bin/env node
/**
 * test-cham.js - chạy ĐỦ test của mọi workspace bị nhánh này chạm, CỘNG workspace phụ thuộc vào nó, TRƯỚC khi đẩy.
 *
 * Vì sao (PR #455, 03/12/2026): đổi `website` trong `packages/ui/src/lib/ecosystem.ts`, chỉ chạy test của `packages/ui`
 * và vài test frontend theo tên ⇒ `apps/frontend-main/test/trustData.test.ts` (đọc danh bạ qua `@tsumind/ui`) đỏ trên CI.
 * Chọn test theo TÊN là đoán; chọn theo ĐỒ THỊ PHỤ THUỘC là đủ. Ba nguồn kéo workspace vào danh sách:
 *   1. có tệp đổi nằm trong workspace;
 *   2. workspace khai phụ thuộc (dependencies/devDependencies) vào một workspace ở (1) - lan truyền tới điểm cố định;
 *   3. đổi `.standards/` ⇒ mọi workspace có test đọc `.standards/` (test so nguyên văn với bộ quy ước).
 *
 * Workspace cần Postgres (services/*, packages/db) mà cổng DB dev không mở ⇒ BỎ QUA có cảnh báo to (CI chạy),
 * không coi là xanh.
 *
 * Cách dùng: `npm run test:cham` (so với origin/main) · `node scripts/test-cham.js --base <ref>` · `--dry` chỉ liệt kê.
 * Mã thoát: 0 mọi test chạy được đều xanh · 1 có test đỏ.
 */
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'origin/main';
const dry = args.includes('--dry');

// Gọi git bằng mảng tham số, KHÔNG qua shell: `--base <ref>` đến từ dòng lệnh (CodeQL js/indirect-command-line-injection).
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
if (base.startsWith('-')) {
  console.error(`test-cham: --base không hợp lệ: ${base}`);
  process.exit(1);
}

// Tệp đổi: so với điểm rẽ nhánh + tệp chưa commit (kể cả chưa theo dõi).
const mergeBase = git('merge-base', base, 'HEAD');
const changed = new Set(
  [git('diff', '--name-only', mergeBase), git('ls-files', '--others', '--exclude-standard')]
    .join('\n')
    .split('\n')
    .filter(Boolean)
);

// Bản đồ workspace: thư mục → tên gói, phụ thuộc nội bộ, có script test không.
const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const globs = rootPkg.workspaces.packages || rootPkg.workspaces;
const dirs = globs.flatMap((g) => {
  if (!g.endsWith('/*')) return [g];
  const parent = g.slice(0, -2);
  return fs
    .readdirSync(path.join(ROOT, parent), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `${parent}/${d.name}`);
});
const ws = dirs
  .filter((d) => fs.existsSync(path.join(ROOT, d, 'package.json')))
  .map((d) => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, d, 'package.json'), 'utf8'));
    return {
      dir: d,
      name: pkg.name,
      deps: Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }),
      hasTest: Boolean(pkg.scripts && pkg.scripts.test),
    };
  });
const byName = new Map(ws.map((w) => [w.name, w]));

const picked = new Map(); // dir → lý do
for (const w of ws) {
  if ([...changed].some((f) => f.startsWith(`${w.dir}/`))) picked.set(w.dir, 'tệp đổi');
}
// Lan truyền theo phụ thuộc ngược tới điểm cố định.
for (let grew = true; grew;) {
  grew = false;
  for (const w of ws) {
    if (picked.has(w.dir)) continue;
    const dep = w.deps.find((n) => byName.has(n) && picked.has(byName.get(n).dir));
    if (dep) {
      picked.set(w.dir, `phụ thuộc ${dep}`);
      grew = true;
    }
  }
}
if ([...changed].some((f) => f.startsWith('.standards/'))) {
  for (const w of ws) {
    if (picked.has(w.dir) || !fs.existsSync(path.join(ROOT, w.dir, 'test'))) continue;
    const hit = spawnSync('grep', ['-rlq', '.standards/', path.join(ROOT, w.dir, 'test')]);
    if (hit.status === 0) picked.set(w.dir, 'test đọc .standards/');
  }
}

const needsDb = (dir) => dir.startsWith('services/') || dir === 'packages/db';
const dbOpen = () =>
  new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: 5433, timeout: 1500 });
    s.on('connect', () => (s.destroy(), resolve(true)));
    s.on('error', () => resolve(false));
    s.on('timeout', () => (s.destroy(), resolve(false)));
  });

(async () => {
  const list = [...picked].filter(([d]) => ws.find((w) => w.dir === d).hasTest);
  if (list.length === 0) {
    console.log('test-cham: không workspace có test nào bị chạm.');
    return;
  }
  console.log('test-cham: workspace cần chạy test');
  for (const [d, why] of list) console.log(`  - ${d} (${why})`);
  if (dry) return;

  const db = await dbOpen();
  const failed = [];
  const skipped = [];
  for (const [d] of list) {
    if (needsDb(d) && !db) {
      skipped.push(d);
      continue;
    }
    console.log(`\n=== ${d} ===`);
    const r = spawnSync('npm', ['--workspace', d, 'test', '--', '--silent'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    if (r.status !== 0) failed.push(d);
  }
  if (skipped.length)
    console.warn(
      `\n⚠ test-cham: BỎ QUA (Postgres 5433 không mở - CI sẽ chạy, CHƯA phải xanh): ${skipped.join(', ')}`
    );
  if (failed.length) {
    console.error(`\n✗ test-cham: ĐỎ ở ${failed.join(', ')}`);
    process.exit(1);
  }
  console.log('\n✓ test-cham: mọi workspace chạy được đều xanh.');
})();

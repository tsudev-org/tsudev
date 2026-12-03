/**
 * Phiếu 20261203-LO1: trên cổng `id.`, đường tương đối chỉ hợp lệ khi là đường CỦA CỔNG; mọi đường của site chính
 * (`/terms`, `/privacy`, `/apps`...) phải là URL tuyệt đối dựng từ `MAIN_URL` - nếu không chúng đi vòng 307, còn `/`
 * thì kẹt ở `/settings/security`. Header/footer dùng chung lấy gốc từ `NavBaseProvider` ở `_app.tsx`.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

import { isGatePath } from '../proxy';

const APP = join(__dirname, '..');
const read = (f: string) => readFileSync(join(APP, f), 'utf8');
const walk = (dir: string): string[] =>
  readdirSync(join(APP, dir)).flatMap((n) => {
    const rel = `${dir}/${n}`;
    return statSync(join(APP, rel)).isDirectory() ? walk(rel) : [rel];
  });

test('_app bọc NavBaseProvider với MAIN_URL', () => {
  const src = read('pages/_app.tsx');
  expect(src).toMatch(/<NavBaseProvider base=\{MAIN_URL\}>/);
});

test('mọi href/action tương đối trong pages/ + AuthShell là đường của cổng', () => {
  const files = [
    ...walk('pages').filter((f) => /\.tsx$/.test(f) && !/_document\.tsx$/.test(f)),
    '../frontend-main/components/AuthShell.tsx',
  ];
  const bad: string[] = [];
  let seen = 0;
  for (const f of files) {
    for (const m of read(f).matchAll(/(?:href|action)=["'{`]+(\/[^"'}`\s]*)/g)) {
      seen++;
      const href = m[1] ?? '';
      if (!isGatePath(href.split(/[?#]/)[0] ?? '')) bad.push(`${f}: ${href}`);
    }
  }
  expect(seen).toBeGreaterThan(10);
  expect(bad).toEqual([]);
});

test('Permissions-Policy không còn `interest-cohort` (FLoC đã gỡ - trình duyệt cảnh báo)', () => {
  expect(read('next.config.js')).not.toMatch(/interest-cohort/);
  expect(read('../console/next.config.js')).not.toMatch(/interest-cohort/);
});

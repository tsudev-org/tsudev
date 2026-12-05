// @ts-check
// Phiếu 20261203-LO1: từ cổng `id.`, logo + Trang chủ/Ứng dụng/Blog/Tài liệu phải đi THẲNG tới site chính - không ở lại
// cổng (`/` của cổng chuyển sang /settings/security) và không đi vòng 307 qua proxy của cổng.
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');
const { signIn } = require('./helpers/login');

const topo = loadTopology();
const MAIN = (process.env.E2E_MAIN_URL || publicUrl(topo, 'main')).replace(/\/+$/, '');
const ID = (process.env.E2E_ID_URL || publicUrl(topo, 'id')).replace(/\/+$/, '');

const TARGETS = [
  ['logo', (page) => page.getByRole('link', { name: 'TsuMIND trang chủ' }), '/'],
  [
    'Trang chủ',
    (page) =>
      page.getByRole('navigation', { name: 'Chính' }).getByRole('link', { name: 'Trang chủ' }),
    '/',
  ],
  [
    'Ứng dụng',
    (page) =>
      page.getByRole('navigation', { name: 'Chính' }).getByRole('link', { name: 'Ứng dụng' }),
    '/apps',
  ],
  [
    'Blog',
    (page) => page.getByRole('navigation', { name: 'Chính' }).getByRole('link', { name: 'Blog' }),
    '/blog',
  ],
  [
    'Tài liệu',
    (page) =>
      page.getByRole('navigation', { name: 'Chính' }).getByRole('link', { name: 'Tài liệu' }),
    '/docs',
  ],
];

for (const [start, needLogin] of [
  ['/login', false],
  ['/settings/security', true],
]) {
  for (const [name, locate, path] of TARGETS) {
    test(`cổng id ${start}: bấm ${name} ⇒ ${MAIN}${path} không qua chuyển hướng`, async ({
      page,
    }) => {
      if (needLogin) await signIn(page, MAIN, 'alice');
      await page.goto(`${ID}${start}`, { waitUntil: 'domcontentloaded' });
      expect(new URL(page.url()).pathname).toBe(start);
      const link = locate(page);
      await expect(link).toHaveAttribute('href', `${MAIN}${path}`);
      // Phản hồi điều hướng ĐẦU TIÊN sau cú bấm phải đến từ site chính và không phải 3xx: vòng 307 qua proxy của
      // cổng (hoặc ở lại cổng) chính là lỗi phiếu LO1 tả.
      const first = page.waitForResponse(
        (r) => r.request().isNavigationRequest() && r.request().frame() === page.mainFrame()
      );
      await link.click();
      const resp = await first;
      expect(new URL(resp.url()).origin).toBe(new URL(MAIN).origin);
      expect(resp.status()).toBeLessThan(300);
      await page.waitForLoadState('domcontentloaded');
      expect(new URL(page.url()).pathname).toBe(path);
    });
  }
}

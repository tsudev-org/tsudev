import { readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * Phiếu 20261203-LO1: header/footer dùng chung vẽ ở origin KHÁC site chính (cổng `id.`). Cách hỏng mà trang vẫn
 * chạy: href tương đối ⇒ "Trang chủ" (`/`) ở cổng id rơi vào `/settings/security`, các mục khác chỉ tới site chính
 * nhờ vòng 307 của proxy. Có `navBase` thì MỌI đường của site chính phải là URL tuyệt đối; không có thì giữ tương đối.
 */
let sessionState: { data: unknown; status: string } = { data: null, status: 'unauthenticated' };
jest.mock('next-auth/react', () => ({
  useSession: () => sessionState,
  signOut: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SiteHeader } = require('../src/components/SiteHeader');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SiteFooter } = require('../src/components/SiteFooter');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { Layout } = require('../src/components/Layout');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { NavBaseProvider, withBase } = require('../src/lib/navBase');

const MAIN = 'https://tsumind.com';
// So ORIGIN đã phân tích, không so chuỗi đầu (CodeQL js/incomplete-url-substring-sanitization). Href tương đối ⇒ ''.
const originOf = (h: string) => (/^https?:\/\//.test(h) ? new URL(h).origin : '');
const hrefs = (html: string) =>
  [...html.matchAll(/\s(?:href|action)="([^"]*)"/g)]
    .map((m) => m[1] ?? '')
    .filter((h) => h !== '#main-content');
const render = (el: React.ReactElement) => renderToStaticMarkup(el);

describe.each([
  ['unauthenticated', null],
  ['loading', null],
  ['authenticated', { user: { name: 'alice', email: 'a@example.test' } }],
])('phiên %s', (status, data) => {
  beforeEach(() => {
    sessionState = { data, status };
  });

  test('NavBaseProvider ⇒ header + footer không còn href tương đối nào', () => {
    const html = render(
      React.createElement(
        NavBaseProvider,
        { base: `${MAIN}/` },
        React.createElement(Layout, { active: '/login' })
      )
    );
    const all = hrefs(html);
    expect(all.length).toBeGreaterThan(15);
    expect(all.filter((h) => !/^https?:\/\//.test(h))).toEqual([]);
    for (const p of ['/', '/apps', '/blog', '/docs', '/search', '/privacy', '/terms']) {
      expect(all).toContain(`${MAIN}${p}`);
    }
  });

  test('prop navBase thắng ngữ cảnh, áp cho cả header lẫn footer', () => {
    const html = render(
      React.createElement(
        NavBaseProvider,
        { base: 'https://sai.example' },
        React.createElement(SiteHeader, { navBase: MAIN }),
        React.createElement(SiteFooter, { navBase: MAIN })
      )
    );
    expect(hrefs(html).some((h) => originOf(h) === 'https://sai.example')).toBe(false);
    expect(hrefs(html)).toContain(`${MAIN}/apps`);
  });

  test('không navBase (site chính) ⇒ điều hướng giữ tương đối', () => {
    const all = hrefs(render(React.createElement(Layout, { active: '/' })));
    for (const p of ['/', '/apps', '/blog', '/docs', '/search', '/privacy'])
      expect(all).toContain(p);
    expect(all.some((h) => originOf(h) === originOf(MAIN))).toBe(false);
  });
});

test('withBase chỉ ghép vào đường tương đối của site', () => {
  expect(withBase(MAIN, '/apps#tro-choi')).toBe(`${MAIN}/apps#tro-choi`);
  expect(withBase(MAIN, 'https://disk.tsumind.com')).toBe('https://disk.tsumind.com');
  expect(withBase(MAIN, '//evil.example')).toBe('//evil.example');
  expect(withBase(MAIN, '#neo')).toBe('#neo');
  expect(withBase('', '/apps')).toBe('/apps');
});

// Menu di động và menu tài khoản chỉ vẽ khi mở (state) nên render tĩnh không thấy: canh NGUỒN để không còn
// literal `href="/..."`/`action="/..."` nào lọt qua `to()`/`withBase`.
test.each(['SiteHeader.tsx', 'SiteFooter.tsx'])('%s không có href tương đối viết thẳng', (f) => {
  const src = readFileSync(join(__dirname, '..', 'src', 'components', f), 'utf8');
  expect(src.match(/(?:href|action)="\/[^"]*"/g) ?? []).toEqual([]);
});

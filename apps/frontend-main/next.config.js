// Trạm điều hành (config/topology.json). Biến được nội suy LÚC BUILD; thiếu nó ở bản dựng production thì dùng tên
// miền thật chứ không rơi về URL dev. Không `require` script topology: image Docker của app không có `scripts/`.
const CONSOLE_URL = (
  process.env.NEXT_PUBLIC_CONSOLE_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://console.tsumind.com'
    : 'http://console.tsudev.localhost:8080')
).replace(/\/+$/, '');

// Cổng xác thực (CP4) - cùng cách suy như trên.
const ID_URL = (
  process.env.NEXT_PUBLIC_ID_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://id.tsumind.com'
    : 'http://id.tsudev.localhost:8080')
).replace(/\/+$/, '');

/** Trang đã dời sang cổng `id.` (CP4). Test `idGatewaySplit.test.ts` canh: không trang nào ở đây còn tồn tại. */
const ID_PAGES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/confirm-email-change',
  '/revoke-sessions',
  '/settings/security',
  '/settings/profile',
];

/** @type {import('next').NextConfig} */

// CSP KHÔNG đặt ở đây. Nó cần NONCE mỗi request (để Cloudflare Bot Fight Mode gắn
// vào script JSD nó chèn ở edge), mà `headers()` của next.config là TĨNH. CSP ép
// thật nằm ở `proxy.ts` (băm THEME_SCRIPT + nonce mỗi request). Xem chú thích
// ở đầu proxy.ts. Ở đây chỉ giữ các header bảo mật TĨNH (không phụ thuộc request).

const nextConfig = {
  reactStrictMode: true,

  // `jose` và `@panva/hkdf` (đường ký/giải mã JWT của next-auth) khai `exports` có
  // ĐIỀU KIỆN: `workerd`/`worker`/`browser` trỏ `dist/browser` (jose) và `dist/web`
  // (hkdf), còn `require`/`import` trỏ `dist/node`. Bộ dò phụ thuộc của Next chạy
  // dưới điều kiện NODE nên chỉ chép `dist/node`; nhưng `opennextjs-cloudflare` gói
  // lại bằng esbuild dưới điều kiện WORKERD, và ở đó chỉ có `dist/browser` là hợp lệ.
  // Thiếu nhánh đó, esbuild báo "Could not resolve jose" - gói NẰM ĐÚNG CHỖ, chỉ là
  // nhánh điều kiện được yêu cầu chưa được chép sang.
  //
  // ⚠️ Đây là lớp hỏng chỉ lộ ở bước gói cho Cloudflare, KHÔNG lộ ở `next build`:
  // `npm run build` xanh trơn tru trong khi bản deploy được thì không dựng nổi.
  outputFileTracingIncludes: {
    '**': ['../../node_modules/jose/dist/browser/**', '../../node_modules/@panva/hkdf/dist/web/**'],
  },

  // JWKS phải nằm đúng đường chuẩn /.well-known/ để bên thứ ba tìm thấy theo
  // quy ước; nội dung do content-service sinh từ khoá ký bản phát hành nên không
  // thể là file tĩnh. (JWKS cũ của Con dấu, tsudev-trust-jwks.json, đã gỡ cùng
  // Con dấu 04/11/2026 - chưa cấp chứng chỉ nào nên không ai còn trỏ tới nó.)
  // `/blog?tag=x` → `/search?tag=x`. Trước đây nằm trong getServerSideProps của
  // /blog; trang đó nay là ISR (không đọc được query) nên chuyển lên đây. Query
  // được Next tự chuyển tiếp sang đích. Liên kết cũ trong bookmark và trong bài
  // đã đăng không được biến thành trang "không lọc gì cả".
  async redirects() {
    return [
      {
        source: '/blog',
        has: [{ type: 'query', key: 'tag', value: '(?<tag>.+)' }],
        destination: '/search',
        permanent: false,
      },
      // Đường dẫn tiếng Việt mà hồ sơ Bộ Công Thương / Tín nhiệm mạng và tài liệu hệ sinh
      // thái dẫn tới (phiếu DK2). Trang gốc giữ tên cũ vì link ngoài đã trỏ vào đó.
      { source: '/dieu-khoan', destination: '/terms', permanent: true },
      { source: '/quyen-rieng-tu', destination: '/privacy', permanent: true },
      { source: '/noi-quy', destination: '/rules', permanent: true },
      // CP3 (ADR-0005): điều hành và Studio chỉ còn ở trạm điều hành - Worker này không giữ mã của chúng. 308
      // (permanent) giữ query; GIỮ VÔ THỜI HẠN - bookmark và liên kết trong thư cũ trỏ vào đây.
      { source: '/admin', destination: `${CONSOLE_URL}/`, permanent: true },
      { source: '/admin/:path*', destination: `${CONSOLE_URL}/:path*`, permanent: true },
      { source: '/studio', destination: `${CONSOLE_URL}/studio`, permanent: true },
      { source: '/studio/:path*', destination: `${CONSOLE_URL}/studio/:path*`, permanent: true },
      // IA-02 (UX1-a): đường cũ /author. Thẻ Tài liệu cũ (`?tab=docs`) là trang riêng - phải đứng TRƯỚC luật chung.
      {
        source: '/author',
        has: [{ type: 'query', key: 'tab', value: 'docs' }],
        destination: `${CONSOLE_URL}/studio/docs`,
        permanent: true,
      },
      { source: '/author', destination: `${CONSOLE_URL}/studio`, permanent: true },
      { source: '/author/:path*', destination: `${CONSOLE_URL}/studio/:path*`, permanent: true },
      // CP4 (ADR-0005, chuẩn "một cổng đăng nhập"): mọi trang đăng nhập/đăng ký/khôi phục/tài khoản chỉ còn ở cổng
      // `id.`. 308 giữ query (`callbackUrl`, `token` trong link thư cũ); GIỮ VÔ THỜI HẠN. `/oidc/interaction/<uid>`
      // cũng sang cổng (luồng đang dở lúc deploy); `/confirm` của nó vẫn ở đây (rewrite bên dưới, cần cookie).
      ...ID_PAGES.map((p) => ({ source: p, destination: `${ID_URL}${p}`, permanent: true })),
      {
        source: '/oidc/interaction/:uid([A-Za-z0-9_-]{1,64})',
        destination: `${ID_URL}/oidc/interaction/:uid`,
        permanent: true,
      },
      // QR đăng nhập (CROSS_DEVICE_LOGIN T9): mã QR VẪN in `https://tsudev.com/x/<id>` - bộ quét trong app ghim tiền tố
      // đó. Trang + provider `qr` ở cổng; trình duyệt giữ `#<k>` qua 308 nên bí mật không vào log máy chủ.
      {
        source: '/x/:id([A-Za-z0-9_-]{1,64})',
        destination: `${ID_URL}/x/:id`,
        permanent: true,
      },
    ];
  },

  async rewrites() {
    return {
      // P4 OIDC: nút "Cho phép/Từ chối" của trang đồng ý gửi tới đường DƯỚI
      // `/oidc/interaction/<uid>` để trình duyệt kèm cookie `_interaction` (provider gắn
      // nó đúng đường dẫn đó). Phải đứng TRƯỚC luật `/oidc/:path*` bên dưới.
      beforeFiles: [
        { source: '/oidc/interaction/:uid/confirm', destination: '/api/oidc-consent?uid=:uid' },
      ],
      afterFiles: [
        { source: '/.well-known/tsudev-release-jwks.json', destination: '/api/releases/jwks' },
        // TM5b (ADR-0006): Related Origin Requests cho passkey rpID cũ - phục vụ ở tên cũ (đường miễn trừ).
        { source: '/.well-known/webauthn', destination: '/api/well-known/webauthn' },
        // INT1-a: bản kê phiên bản có chữ ký + khoá công khai (pipeline nâng qua /api/versions/raise/*).
        {
          source:
            '/.well-known/tsudev/:file(versions\\.json|versions\\.json\\.sig|versions-jwks\\.json)',
          destination: '/api/versions/:file',
        },
        // issuer https://tsudev.com/oidc → route proxy (đọc địa chỉ service lúc chạy).
        // 🔴 afterFiles được xét TRƯỚC trang có tham số động (`[uid]`) - chỉ sau trang TĨNH.
        // Bản `/oidc/:path*` trần nuốt luôn `/oidc/interaction/<uid>` sang provider ⇒ 404
        // text/plain, mọi client OIDC tắc ở bước đăng nhập (17/11/2026, phiên sound-db).
        // Nên luật này LOẠI đúng trang đó; `/confirm` đã do luật beforeFiles bắt.
        { source: '/oidc/:path((?!interaction/[^/]+/?$).*)', destination: '/api/oidc/:path' },
      ],
      fallback: [],
    };
  },

  // Header bảo mật cho MỌI phản hồi.
  //
  // Trước đây site không đặt một header nào trong nhóm này - trong khi
  // packages/db/prisma/seed.js lại khai "Có CSP, X-Content-Type-Options,
  // Referrer-Policy" làm TIÊU CHÍ cấp con dấu tín nhiệm. Tức là tsudev đi cấp dấu
  // cho tiêu chí mà chính nó trượt.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Chặn trình duyệt tự đoán kiểu nội dung - biến một tệp tải lên thành
          // HTML thực thi được là cách cũ nhất để leo từ upload lên XSS.
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Không rò đường dẫn đầy đủ sang site khác. Trang xác minh chứng chỉ
          // hay được mở từ site của khách, và URL của nó chứa số serial.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Mã nhúng huy hiệu dùng <a> + <img>, KHÔNG dùng iframe - nên chặn
          // đóng khung không phá vỡ tính năng nào, mà dập được clickjacking.
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
          },
          // Cloudflare thường tự thêm, nhưng đặt ở đây thì nó đúng kể cả khi đổi
          // nhà cung cấp. 2 năm + preload là mức khuyến nghị hiện hành.
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          // P1.8 (14/11/2026): cách ly cửa sổ. Trang khác mở tsudev.com bằng
          // window.open KHÔNG giữ được tham chiếu `window.opener` tới nó (chặn
          // tabnabbing và rò trạng thái qua XS-Leaks). Đăng nhập OAuth đi bằng
          // chuyển hướng toàn trang, không bằng cửa sổ bật - nên không vỡ gì.
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          // Tài nguyên của tsumind.com chỉ được NHÚNG bởi chính hệ *.tsudev.com
          // (logo, ảnh đại diện ở các site con). Site ngoài nhúng thì trình duyệt
          // chặn - không ai dựng lại được giao diện tsudev bằng tài nguyên thật.
          { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
          // CSP (Content-Security-Policy) đặt ở `proxy.ts` chứ không ở đây -
          // nó cần nonce mỗi request. Xem chú thích đầu proxy.ts.
        ],
      },
    ];
  },
  // next-auth hoisted ở root node_modules - nếu để Next externalize nó, require()
  // runtime có thể lấy nhầm một bản React khác thay vì react 19 (2 bản React cùng
  // lúc -> useState trả null). Ép transpile để nó đi qua đúng một bản.
  //
  // ⚠️ KHÔNG dựng lại `webpack(config)` alias react/react-dom bằng đường TUYỆT ĐỐI
  // ở đây. Nó có từ thời `packages/ui` giữ react 18 trong devDependencies, và dưới
  // next@16 nó KHÔNG bắt hết - chính nó là nguồn của React error #31 lúc prerender
  // `/admin` ({$$typeof, type, key, ref, props} = chữ ký hai bản React song song).
  // Cách đúng đã áp: dedup về MỘT bản react 19 cho toàn workspace (packages/ui nâng
  // devDeps react 18.3.1 -> 19.2.8 kèm Storybook 7.6 -> 8.6.18, vì SB7 peer react^18
  // chặn react 19), và `next-auth` nằm ở devDependencies GỐC chứ không ở packages/ui -
  // hai bản next-auth là hai SessionContext, `useSession()` trả undefined lúc prerender.
  // Kiểm khi đụng lại: `find . -path '*/node_modules/react/package.json'` phải ra
  // ĐÚNG một dòng ngoài `.open-next/`.
  transpilePackages: ['@tsumind/ui', 'next-auth'],
};

module.exports = nextConfig;
module.exports.ID_PAGES = ID_PAGES;

// Không gọi initOpenNextCloudflareForDev() ở đây - nó dựng proxy wrangler
// dev cho Cloudflare bindings (R2/KV) mà app này chưa dùng trực tiếp, và
// từng treo cứng `next dev` cục bộ (server "Starting..." không bao giờ
// xong). Cần preview đúng runtime Cloudflare thì dùng `npm run preview`
// (opennextjs-cloudflare build && opennextjs-cloudflare preview) thay vì
// `next dev`.

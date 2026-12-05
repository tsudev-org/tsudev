// Nạp .env TRƯỚC mọi import khác. Đây là lý do phải dùng require chứ không phải
// import: `import` bị nâng lên đầu module, nên biến môi trường sẽ chưa có mặt
// khi next-auth đọc chúng ở thân module.
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config();
import NextAuth from 'next-auth';
import { clientIp } from '../../../lib/clientIp';
import type { NextAuthOptions } from 'next-auth';
import type { NextApiRequest, NextApiResponse } from 'next';
import CredentialsProvider from 'next-auth/providers/credentials';
import GitHubProvider from 'next-auth/providers/github';
import GoogleProvider from 'next-auth/providers/google';
import type { Provider } from 'next-auth/providers/index';

import { IDENTITY, internalHeaders } from '../../../lib/services';
import { identityHeaders } from '../../../lib/identity';
import { SESSION_COOKIE_NAME, readSessionToken } from '../../../lib/sessionCookie';
import { usernameFromToken } from '../../../lib/identity';
import { LINK_INTENT_COOKIE, verifyLinkIntent } from '../../../lib/linkIntent';
import { XD_TICKET_COOKIE, readCookie } from '../../../lib/crossDevice';
import type { JWT } from 'next-auth/jwt';
import { CONSOLE_URL, ID_URL, MAIN_URL } from '@tsumind/ui';

/**
 * Xác thực do codebase tự quản lý.
 *
 * KHÔNG CÒN PROVIDER `e2e-dev`. Nó nhận BẤT KỲ username nào với mật khẩu
 * `devpass`, và chỉ được gác sau một cờ môi trường bỏ qua xác thực. Ngày
 * 16/08/2026 bản production đã từng mang theo cờ đó - ai cũng đăng nhập được
 * vào tài khoản ADMIN, site vẫn chạy bình thường, không có gì báo lỗi. Một đường đăng nhập
 * mà độ an toàn phụ thuộc vào việc một biến môi trường KHÔNG được đặt là một
 * đường đăng nhập đang chờ tới lượt hỏng.
 *
 * Dev và production nay dùng CÙNG một luồng: mật khẩu Argon2id trong DB, kiểm
 * bởi auth-service. Tài khoản dev sinh ra bằng `npm run db:seed`.
 */

/**
 * Mật khẩu KHÔNG được kiểm ở đây.
 *
 * App này chạy trên Cloudflare Workers: không có kết nối Postgres và không nạp
 * được native module, nên Argon2id không thể chạy trong tiến trình này. Việc
 * kiểm nằm ở auth-service, và ràng buộc hạ tầng đó trùng với ranh giới đúng -
 * hash mật khẩu không nên đi qua tầng biên.
 */
/**
 * Header mô tả NGƯỜI GỌI THẬT, để auth-service ghi đúng dấu vết đăng nhập.
 *
 * `x-forwarded-for` đã có sẵn ở đường mật khẩu từ trước (giới hạn tần suất cần
 * nó). `cf-ipcountry` là mới: Cloudflare đặt header này ở tầng biên trên MỌI
 * request, nên lấy quốc gia ở đây là miễn phí và chính xác - không cần cơ sở dữ
 * liệu GeoIP nào.
 *
 * ⚠️ Bỏ sót hàm này ở một đường đăng nhập KHÔNG làm gì đỏ lên: cột IP vẫn đầy,
 * chỉ là đầy **IP egress của Render** thay vì IP người dùng, và trông y hệt dữ
 * liệu thật. Đường OAuth từng thiếu đúng chỗ này.
 */
function callerHeaders(req: NextApiRequest): Record<string, string> {
  // IP thật từ CF-Connecting-IP - xem lib/clientIp.ts vì sao KHÔNG đọc X-Forwarded-For đầu.
  const ip = clientIp(req.headers, req.socket?.remoteAddress);
  const cc = req.headers['cf-ipcountry'];
  const country = (Array.isArray(cc) ? cc[0] : cc)?.trim() || '';
  return {
    ...(ip ? { 'x-forwarded-for': ip } : {}),
    ...(country ? { 'cf-ipcountry': country } : {}),
  };
}

async function verifyWithIdentityService(
  identifier: string,
  password: string,
  totp: string,
  fwd: Record<string, string>,
  turnstileToken = ''
) {
  const res = await fetch(`${IDENTITY}/api/identity/verify-credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...internalHeaders('POST', `${IDENTITY}/api/identity/verify-credentials`),
      // Giới hạn tần suất theo IP nằm ở auth-service; nó cần IP THẬT của người
      // dùng, không phải IP của tiến trình Next. Quốc gia đi cùng đường.
      ...fwd,
    },
    body: JSON.stringify({ identifier, password, totp, turnstileToken }),
  });
  // Mã lỗi được TRẢ RA NGUYÊN VĂN cho tầng trên, không nuốt thành null: trang
  // /login cần phân biệt "sai mật khẩu" với "cần nhập mã 2FA" để biết hiện ô
  // nào. Đây là ranh giới duy nhất mà sự phân biệt đó an toàn - người gọi đã
  // qua được bước mật khẩu.
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    // `turnstile_required` (P1.7) cũng phải lọt ra: trang cần biết để HIỆN widget.
    if (
      body?.error === 'totp_required' ||
      body?.error === 'totp_invalid' ||
      body?.error === 'turnstile_required'
    ) {
      throw new Error(body.error);
    }
    return null;
  }
  return (await res.json()) as {
    id: string;
    username: string;
    email: string;
    displayName: string | null;
    role: string;
    sessionVersion: number;
    emailVerified: boolean;
  };
}

/**
 * Provider passkey.
 *
 * Cũng là CredentialsProvider, nhưng "thông tin đăng nhập" ở đây là một chữ ký
 * WebAuthn đã được auth-service kiểm - không phải mật khẩu. Dùng lại cơ chế
 * credentials của next-auth để tránh dựng một luồng phiên thứ hai chạy song
 * song với luồng đã có.
 */
const passkeyProvider = CredentialsProvider({
  id: 'passkey',
  name: 'Passkey',
  credentials: {
    challengeId: { label: 'challengeId', type: 'text' },
    response: { label: 'response', type: 'text' },
  },
  async authorize(credentials) {
    if (!credentials?.challengeId || !credentials?.response) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(credentials.response);
    } catch {
      return null;
    }
    const res = await fetch(`${IDENTITY}/api/identity/passkey/login-verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', `${IDENTITY}/api/identity/passkey/login-verify`),
      },
      body: JSON.stringify({ challengeId: credentials.challengeId, response: parsed }),
    });
    if (!res.ok) return null;
    const user = (await res.json()) as {
      id: string;
      username: string;
      email: string;
      role: string;
      sessionVersion: number;
    };
    return {
      id: user.id,
      name: user.username,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    };
  },
});

/**
 * Provider đăng nhập QR (CROSS_DEVICE_LOGIN). Vé KHÔNG đến từ thân request (JavaScript không bao giờ thấy nó): proxy
 * `/api/xd/verify` đặt vé vào cookie HttpOnly `Path=/api/auth` sống 60 giây; ở đây đọc cookie, đổi ở auth-service
 * (dùng một lần, kiểm khoá tài khoản, ghi nhật ký `qr` + cảnh báo thiết bị lạ) như passkey.
 */
const qrProvider = CredentialsProvider({
  id: 'qr',
  name: 'Mã QR',
  credentials: {},
  async authorize(_credentials, req) {
    const ticket = readCookie(String(req?.headers?.cookie || ''), XD_TICKET_COOKIE);
    if (!ticket) return null;
    const res = await fetch(`${IDENTITY}/api/identity/xd/redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', `${IDENTITY}/api/identity/xd/redeem`),
        ...callerHeaders(req as unknown as NextApiRequest),
      },
      body: JSON.stringify({ ticket }),
    });
    if (!res.ok) return null;
    const user = (await res.json()) as {
      id: string;
      username: string;
      email: string;
      role: string;
      sessionVersion: number;
    };
    return {
      id: user.id,
      name: user.username,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    };
  },
});

/**
 * CP4 - một nguồn, hai bản dựng: tệp này chạy ở Worker `tsudev` (tsumind.com) VÀ Worker cổng `tsudev-id`
 * (`apps/id` tái xuất nguyên văn), phân biệt bằng `NEXTAUTH_ZONE`.
 *
 * - `id`: giữ mọi lối nhập thông tin đăng nhập - mật khẩu, passkey, QR. Chuẩn "một cổng đăng nhập"
 *   (AUTH_AND_ACCOUNT mục 2.1): đây là nơi DUY NHẤT nhận chúng.
 * - còn lại (tsumind.com): KHÔNG còn provider nhận mật khẩu/passkey/QR. Chỉ giữ Google/GitHub vì callback đã đăng ký
 *   ở hai nhà cung cấp vẫn là tsumind.com (cầu `oauth-start`, lib/oauthBridge.ts) - chuyển sang cổng ở CP4b (👤).
 *
 * Cả hai cấp CÙNG cookie phiên (`.tsumind.com`, cùng NEXTAUTH_SECRET) ở CP4a nên đăng nhập ở cổng là đăng nhập
 * tsumind.com + console; `test/idGatewaySplit.test.ts` canh sự phân chia này.
 */
export const NEXTAUTH_ZONE: 'id' | 'main' = process.env.NEXTAUTH_ZONE === 'id' ? 'id' : 'main';

/** Origin được phép làm đích quay về sau đăng nhập/đăng xuất (chống open redirect). */
export const RETURN_ORIGINS: readonly string[] = [MAIN_URL, CONSOLE_URL, ID_URL];

export function safeRedirect(url: string, baseUrl: string): string {
  if (url.startsWith('/')) return `${baseUrl}${url}`;
  try {
    const u = new URL(url);
    if (u.origin === new URL(baseUrl).origin || RETURN_ORIGINS.includes(u.origin)) return u.href;
  } catch {
    // rơi xuống mặc định
  }
  return baseUrl;
}

const localProviders: Provider[] = [
  CredentialsProvider({
    id: 'credentials',
    name: 'Mật khẩu',
    credentials: {
      identifier: { label: 'Tên đăng nhập hoặc email', type: 'text' },
      password: { label: 'Mật khẩu', type: 'password' },
      totp: { label: 'Mã xác thực hai bước', type: 'text' },
      turnstileToken: { label: 'Turnstile', type: 'text' },
    },
    async authorize(credentials, req) {
      if (!credentials?.identifier || !credentials?.password) return null;
      const user = await verifyWithIdentityService(
        credentials.identifier,
        credentials.password,
        credentials.totp || '',
        callerHeaders(req as unknown as NextApiRequest),
        credentials.turnstileToken || ''
      );
      if (!user) return null;
      return {
        id: user.id,
        name: user.username,
        email: user.email,
        role: user.role,
        sessionVersion: user.sessionVersion,
      };
    },
  }),
  passkeyProvider,
  qrProvider,
];

const providers: Provider[] = NEXTAUTH_ZONE === 'id' ? [...localProviders] : [];

// Nhà cung cấp bên thứ ba: chỉ thêm khi ĐÃ cấu hình đủ. next-auth vẫn dựng ra
// một provider khi thiếu biến - chỉ là nó không bao giờ đăng nhập được, và
// người dùng thấy một nút bấm không làm gì cả.
//
// Phạm vi GHIM TƯỜNG MINH (PRODUCT_POLICY 7.7, phiếu SYN1): đăng nhập bên thứ ba
// chỉ để định danh - KHÔNG xin quyền đọc repo, Drive, ảnh, danh bạ... Ghim ở đây
// để một bản next-auth mới đổi mặc định cũng không nới được; `test/oauthScopes.test.ts` canh.
export const GITHUB_SCOPE = 'read:user user:email';
export const GOOGLE_SCOPE = 'openid email profile';
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  providers.push(
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      authorization: { params: { scope: GITHUB_SCOPE } },
    })
  );
}
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: { params: { scope: GOOGLE_SCOPE } },
    })
  );
}

/**
 * Vai trò hiện tại trong DB, cho callback `jwt` khi client gọi `update()`.
 *
 * Trả về null khi có bất kỳ trục trặc nào - token giữ nguyên giá trị cũ. Đó là
 * hướng an toàn: giá trị cũ luôn là vai trò THẤP HƠN hoặc bằng (vai trò chỉ
 * được nâng qua đường này), nên hỏng mạng dẫn tới ít quyền hơn chứ không nhiều
 * hơn. Ném lỗi ở đây thì người dùng bị đăng xuất.
 */
async function freshSessionState(
  token: import('next-auth/jwt').JWT
): Promise<{ role: string; sessionVersion: number } | null> {
  try {
    const res = await fetch(`${IDENTITY}/api/identity/session-state`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', `${IDENTITY}/api/identity/session-state`),
        ...(await identityHeaders(token)),
      },
      body: '{}',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { role?: unknown; sessionVersion?: unknown };
    if (typeof data.role !== 'string' || typeof data.sessionVersion !== 'number') return null;
    return { role: data.role, sessionVersion: data.sessionVersion };
  } catch {
    return null;
  }
}

/**
 * Đổi một danh tính OAuth (GitHub/Google) lấy User tsudev chính tắc.
 *
 * Chạy phía server (BFF trên Worker), gọi auth-service - nơi DUY NHẤT chạm
 * Postgres. Trả về null khi không liên kết được (không email, email đã thuộc
 * người khác, hoặc service lỗi); người gọi từ chối đăng nhập khi đó.
 */
async function upsertOAuthUser(
  provider: string,
  providerAccountId: string,
  data: { email: string | null; name: string | null; emailVerified: boolean },
  fwd: Record<string, string>
): Promise<{
  id: string;
  username: string;
  email: string;
  role: string;
  sessionVersion: number;
} | null> {
  try {
    const res = await fetch(`${IDENTITY}/api/identity/oauth/upsert`, {
      method: 'POST',
      // `fwd` là BẮT BUỘC, không phải trang trí: endpoint này ghi dấu vết đăng
      // nhập, nên thiếu header ở đây là ghi IP của Render vào hồ sơ người dùng.
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', `${IDENTITY}/api/identity/oauth/upsert`),
        ...fwd,
      },
      body: JSON.stringify({
        provider,
        providerAccountId,
        email: data.email,
        name: data.name,
        emailVerified: data.emailVerified,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      id: string;
      username: string;
      email: string;
      role: string;
      sessionVersion: number;
    };
  } catch {
    return null;
  }
}

/**
 * Email XÁC MINH của bên thứ ba, cùng cờ verified. Quan trọng vì auth-service tự
 * liên kết provider mới vào tài khoản sẵn có CHỈ khi email đã xác minh - đoán bừa
 * "đã xác minh" là mở đường chiếm tài khoản.
 *
 *  - Google: `profile.email_verified` nói thẳng.
 *  - GitHub: hồ sơ /user KHÔNG mang cờ verified; phải hỏi /user/emails bằng
 *    access token để lấy địa chỉ primary đã verified. Không có địa chỉ verified
 *    nào ⇒ coi như chưa xác minh.
 */
async function resolveOAuthEmail(
  provider: string,
  user: { email?: string | null },
  profile: unknown,
  accessToken: string | undefined
): Promise<{ email: string | null; emailVerified: boolean }> {
  if (provider === 'google') {
    const verified = (profile as { email_verified?: boolean } | undefined)?.email_verified === true;
    return { email: user.email ?? null, emailVerified: verified };
  }
  if (provider === 'github' && accessToken) {
    try {
      const res = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'tsudev',
        },
      });
      if (res.ok) {
        const emails = (await res.json()) as Array<{
          email: string;
          primary: boolean;
          verified: boolean;
        }>;
        const pick = emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified);
        if (pick) return { email: pick.email, emailVerified: true };
      }
    } catch {
      /* rơi xuống nhánh chưa xác minh */
    }
  }
  return { email: user.email ?? null, emailVerified: false };
}

export const authOptions: NextAuthOptions = {
  providers,
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt' },
  pages: {
    // Trang đăng nhập của cổng (tsumind.com/login chuyển 308 sang `id.`), không phải trang mặc định của next-auth.
    signIn: '/login',
    error: '/login',
  },
  debug: process.env.NODE_ENV !== 'production',
  callbacks: {
    // Bản không có request: chỉ dùng khi ai đó nạp `authOptions` ngoài đường
    // HTTP (hiện chưa ai). Đường thật đi qua `export default` bên dưới, nơi có
    // `req` để lấy IP + quốc gia.
    signIn: (params) => oauthSignIn(params, {}),
    redirect: async ({ url, baseUrl }) => safeRedirect(url, baseUrl),
    async jwt({ token, user, trigger }) {
      // `user` chỉ có mặt ở lần đăng nhập đầu; các lần sau token đã mang sẵn.
      if (user) {
        token.role = (user as { role?: string }).role;
        token.sessionVersion = (user as { sessionVersion?: number }).sessionVersion ?? 0;
        return token;
      }
      // Client gọi `update()` từ useSession. Vai trò đọc lại từ DB qua
      // auth-service - KHÔNG bao giờ từ tham số mà client truyền vào, vì tham
      // số đó là dữ liệu người dùng và token này là thứ quyết định họ là ai.
      //
      // Cần thiết vì `token.role` chỉ được ghi ở lần đăng nhập đầu: đổi mã mời
      // xong thì DB nói VIP còn phiên vẫn nói MEMBER, và điều hướng tiếp tục
      // giấu mục Con dấu - trông y hệt như đổi mã không có tác dụng.
      if (trigger === 'update') {
        const fresh = await freshSessionState(token);
        if (fresh) {
          token.role = fresh.role;
          token.sessionVersion = fresh.sessionVersion;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string }).role =
          typeof token.role === 'string' ? token.role : undefined;
      }
      return session;
    },
  },
  cookies: {
    sessionToken: {
      // Cùng hằng với mọi nơi đọc phiên. Khai lại chuỗi ở đây là mở đúng
      // khoảng cách đã làm hỏng toàn bộ đường ghi trên production - xem
      // lib/sessionCookie.ts.
      name: SESSION_COOKIE_NAME,
      options: {
        // httpOnly PHẢI khai tường minh ở đây.
        //
        // next-auth gộp cấu hình cookie NÔNG, ở cấp tên cookie:
        //   cookies: { ...defaultCookies(secure), ...authOptions.cookies }
        // Khai `sessionToken` là thay thế TRỌN GÓI mặc định, kể cả
        // `httpOnly: true` nằm bên trong `options`. Trước dòng này, cookie phiên
        // của tsumind.com ĐỌC ĐƯỢC BẰNG JAVASCRIPT - nghĩa là bất kỳ lỗ XSS nào
        // cũng nâng cấp thành chiếm tài khoản.
        httpOnly: true,
        domain: process.env.NEXTAUTH_COOKIE_DOMAIN || process.env.COOKIE_DOMAIN || undefined,
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
};

type SignInParams = Parameters<NonNullable<NonNullable<NextAuthOptions['callbacks']>['signIn']>>[0];

/**
 * Thân thật của callback `signIn`, tách ra để nhận thêm header của người gọi.
 *
 * next-auth không đưa `req` vào callback, mà đường OAuth lại cần IP + quốc gia
 * THẬT để ghi dấu vết đăng nhập. Cách sửa là dựng lại bộ callback cho từng
 * request ở handler bên dưới - KHÔNG phải nhét request vào một biến cấp module:
 * biến đó sẽ bị request khác ghi đè giữa hai lần `await`, và triệu chứng là dấu
 * vết đăng nhập của người này mang IP của người kia. Một lỗi như thế gần như
 * không tái hiện được khi đi tìm.
 */
async function oauthSignIn(
  { user, account, profile }: SignInParams,
  fwd: Record<string, string>,
  link: { provider: string; token: JWT; stepUp: string } | null = null
): Promise<boolean | string> {
  if (
    !account ||
    account.provider === 'credentials' ||
    account.provider === 'passkey' ||
    account.provider === 'qr'
  ) {
    return true;
  }
  // Nhánh LIÊN KẾT (STD43): người đang đăng nhập bấm "Liên kết" ở /settings/security.
  // Trả về chuỗi URL ⇒ next-auth chuyển hướng mà KHÔNG đổi phiên - người dùng ở lại đúng
  // tài khoản của mình, kể cả khi email bên thứ ba khác hẳn.
  if (link && link.provider === account.provider) {
    const code = await linkOAuthAccount(
      link.token,
      account.provider,
      account.providerAccountId,
      link.stepUp
    );
    return code === 'ok'
      ? `/settings/security?linked=${account.provider}#lien-ket`
      : `/settings/security?link_error=${code}#lien-ket`;
  }
  if (account.provider === 'github' || account.provider === 'google') {
    const { email, emailVerified } = await resolveOAuthEmail(
      account.provider,
      user,
      profile,
      account.access_token
    );
    const linked = await upsertOAuthUser(
      account.provider,
      account.providerAccountId,
      { email, name: user.name ?? null, emailVerified },
      fwd
    );
    // Từ chối sạch: đẩy về /login với mã lỗi đã có thông điệp tiếng Việt.
    if (!linked) return '/login?error=OAuthAccountNotLinked';
    // Ghi danh tính CHÍNH TẮC vào `user` để callback jwt bên dưới đọc lại:
    // username thay cho tên hiển thị của bên thứ ba, kèm role + sessionVersion.
    user.id = linked.id;
    user.name = linked.username;
    user.email = linked.email;
    (user as { role?: string }).role = linked.role;
    (user as { sessionVersion?: number }).sessionVersion = linked.sessionVersion;
    return true;
  }
  return true;
}

/**
 * Gắn (provider, providerAccountId) vào tài khoản của phiên `token` ở auth-service.
 * Trả 'ok' hoặc mã lỗi ngắn cho trang Bảo mật hiển thị (không bao giờ ném).
 */
async function linkOAuthAccount(
  token: JWT,
  provider: string,
  providerAccountId: string,
  stepUp = ''
): Promise<string> {
  try {
    const res = await fetch(`${IDENTITY}/api/identity/oauth/link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', `${IDENTITY}/api/identity/oauth/link`),
        ...(await identityHeaders(token)),
      },
      body: JSON.stringify({ provider, providerAccountId, ...(stepUp ? { stepUp } : {}) }),
    });
    if (res.ok) return 'ok';
    const body = (await res.json().catch(() => ({}))) as { error?: unknown; code?: unknown };
    // ACC1: auth-service đòi step-up (token thiếu hoặc quá 5 phút) - mã chữ hoa, ánh xạ riêng.
    if (body.code === 'STEP_UP_REQUIRED') return 'step_up_required';
    return typeof body.error === 'string' && /^[a-z_]{1,40}$/.test(body.error)
      ? body.error
      : 'link_failed';
  } catch {
    return 'link_failed';
  }
}

/**
 * Ý định liên kết của REQUEST NÀY, chỉ ở chặng callback OAuth: cookie hợp lệ + phiên
 * đang đăng nhập đúng người ghi trong cookie. Thiếu một điều kiện ⇒ null ⇒ luồng đăng
 * nhập thường, như trước STD43.
 */
async function linkContext(
  req: NextApiRequest
): Promise<{ provider: string; token: JWT; stepUp: string } | null> {
  const parts = Array.isArray(req.query.nextauth) ? req.query.nextauth : [];
  if (parts[0] !== 'callback') return null;
  const raw = req.cookies?.[LINK_INTENT_COOKIE];
  if (!raw) return null;
  const intent = await verifyLinkIntent(process.env.NEXTAUTH_SECRET || '', raw);
  if (!intent || parts[1] !== intent.provider) return null;
  const token = await readSessionToken(req);
  if (!token || usernameFromToken(token) !== intent.username) return null;
  return { provider: intent.provider, token, stepUp: intent.stepUp };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const fwd = callerHeaders(req);
  const link = await linkContext(req);
  // Cookie ý định được trang Bảo mật xoá (DELETE /api/account-link) khi quay về; tự hết
  // hạn sau 10 phút nếu không. Dùng lại trong hạn chỉ là liên kết lại chính cặp đó (idempotent).
  return NextAuth(req, res, {
    ...authOptions,
    callbacks: {
      ...authOptions.callbacks,
      signIn: (params) => oauthSignIn(params, fwd, link),
    },
  });
}

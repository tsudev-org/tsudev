import { SignJWT, jwtVerify } from 'jose';

import type { Role } from '@tsumind/types';

/**
 * Khẳng định danh tính do BFF ký, gửi xuống service backend.
 *
 * VÌ SAO TỒN TẠI
 *
 * Trước đây BFF nói cho service biết người gọi là ai bằng một header thuần:
 * `x-dev-user: tsudev`. Service chỉ đọc header đó khi `AUTH_DEV_BYPASS=true`,
 * và biến đó KHÔNG được đặt ở production. Hệ quả là hai lỗi ngược chiều nhau,
 * cùng một gốc:
 *
 *   - Ở production `req.user` luôn rỗng ⇒ mọi đường ghi đã xác thực trả 401.
 *   - Nếu ai đó "sửa" bằng cách bật cờ đó lên, thì `x-dev-user: <bất kỳ ai>`
 *     trở thành quyền ADMIN cấp bằng một dòng header.
 *
 * Khẳng định có chữ ký thay cả hai: nó buộc danh tính vào một chữ ký và một
 * hạn dùng, và nó chạy GIỐNG NHAU ở dev lẫn production - chính sự khác biệt
 * giữa hai môi trường mới là thứ đã giấu lỗi này đi.
 *
 * VÌ SAO LÀ MỘT PACKAGE RIÊNG
 *
 * Bên ký (apps/frontend-main, chạy trên Cloudflare Workers) và bên kiểm
 * (packages/auth, chạy trong service Node) phải khớp nhau từng claim. Chép
 * đoạn này thành hai bản là tái lập đúng lỗi mà ba bản authMiddleware gần
 * trùng nhau đã gây ra. Package này CỐ Ý không phụ thuộc Prisma - @tsumind/auth
 * có, và frontend trên Workers không nạp được nó.
 */

/** Ai ký. Kiểm ở phía service để một token từ hệ khác không dùng lại được. */
export const ISSUER = 'tsudev-bff';
/** Ký cho ai - vùng `main` (Worker công khai `tsumind.com`). Giữ nguyên chuỗi cũ để khẳng định đang bay không gãy. */
export const AUDIENCE = 'tsudev-services';

/**
 * VÙNG KÝ (CP2, ADR-0005 mục 4, `.standards` CONTROL_PLANE.md mục 3 L5).
 *
 * Mỗi Worker là một vùng và ký bằng bí mật RIÊNG, `aud` riêng. Route điều hành ở backend chỉ nhận `aud` của vùng
 * `console`: Worker công khai bị chiếm (XSS chuỗi cung ứng, lộ secret của nó) KHÔNG ký được khẳng định cho vùng điều
 * hành, vì nó không có `INTERNAL_IDENTITY_SECRET_CONSOLE`. Hai lớp độc lập: khoá khác nhau VÀ `aud` khác nhau - lộ nhầm
 * cùng một khoá cho hai vùng vẫn không đổi được `aud`.
 */
//
// Vùng `id` (CP4, cổng id.tsumind.com): quyền ngang `main` (không qua được route điều hành), nhưng khoá riêng - lộ
// secret của Worker cổng không ký được cho Worker công khai và ngược lại, xoay được độc lập.
export type Zone = 'main' | 'console' | 'id';
export const ZONES: readonly Zone[] = ['main', 'console', 'id'];
export const ZONE_AUDIENCE: Record<Zone, string> = {
  main: AUDIENCE,
  console: 'tsudev-services:console',
  id: 'tsudev-services:id',
};
/** Biến môi trường mang khoá của từng vùng. */
export const ZONE_SECRET_ENV: Record<Zone, string> = {
  main: 'INTERNAL_IDENTITY_SECRET',
  console: 'INTERNAL_IDENTITY_SECRET_CONSOLE',
  id: 'INTERNAL_IDENTITY_SECRET_ID',
};

/**
 * Hạn dùng NGẮN, có chủ đích.
 *
 * Khẳng định được ký lại cho từng request từ phiên next-auth, nên không có lý
 * do gì để nó sống lâu. Cửa sổ hẹp giới hạn thiệt hại nếu một token lọt ra
 * ngoài qua log truy cập hay bản ghi lỗi.
 */
const TTL_SECONDS = 120;

export type IdentityClaims = {
  /** Tên đăng nhập. Service tra `User` theo giá trị này. */
  sub: string;
  /**
   * Phiên bản phiên tại thời điểm đăng nhập, đối chiếu với `User.sessionVersion`
   * trong DB. Đây là thứ làm cho "đăng xuất mọi thiết bị" và "đổi mật khẩu thì
   * đá phiên cũ" có hiệu lực THẬT.
   *
   * Kiểm ở tầng service chứ không ở BFF, và đó là điểm mấu chốt: service đằng
   * nào cũng đã truy vấn `User` để lấy vai trò, nên phép so sánh này miễn phí.
   * Kiểm ở BFF sẽ tốn một truy vấn Workers → Neon cho MỖI request.
   */
  sv?: number;
  /**
   * Vai trò lấy từ phiên. CHỈ ĐỂ THAM KHẢO, KHÔNG phải nguồn phân quyền -
   * `requireRole()` luôn đọc `User.role` từ DB và fail closed. Có claim này để
   * ghi log và gỡ lỗi được, không phải để tin.
   */
  role?: Role | string;
  /** Vùng đã ký - do bên KIỂM điền theo khoá + `aud` khớp, không đọc từ payload. */
  zone?: Zone;
};

const key = (secret: string): Uint8Array => new TextEncoder().encode(secret);

/**
 * Tên biến môi trường mang khoá ký. Khai ở đây để hai bên không bao giờ đọc
 * hai tên khác nhau - thiếu khoá ở một bên là 401 im lặng.
 */
export const SECRET_ENV = 'INTERNAL_IDENTITY_SECRET';

/**
 * Khoá HMAC phải đủ dài. Một chuỗi ngắn có thể bị dò offline từ một token duy
 * nhất bắt được, và dò được khoá nghĩa là mạo danh được bất kỳ ai.
 */
export const MIN_SECRET_LEN = 32;

export function readSecret(
  env: Record<string, string | undefined>,
  zone: Zone = 'main'
): string | null {
  const s = env[ZONE_SECRET_ENV[zone]];
  if (!s || s.length < MIN_SECRET_LEN) return null;
  return s;
}

/**
 * Khoá dùng để KIỂM: khoá hiện hành rồi `<TÊN>_PREV` (XK1 - xoay không gián đoạn). Bên ký (Worker) chỉ ký bằng
 * khoá hiện hành; bên kiểm (Render) nhận cả hai trong lúc Worker chuyển sang khoá mới, xong thì xoá `_PREV`.
 * Khoá hiện hành thiếu ⇒ mảng rỗng: `_PREV` một mình KHÔNG đủ để bật xác thực (fail closed như `readSecret`).
 */
export function readSecrets(
  env: Record<string, string | undefined>,
  zone: Zone = 'main'
): string[] {
  const cur = readSecret(env, zone);
  if (!cur) return [];
  const prev = env[`${ZONE_SECRET_ENV[zone]}_PREV`];
  return prev && prev.length >= MIN_SECRET_LEN && prev !== cur ? [cur, prev] : [cur];
}

/** Ký một khẳng định. Chạy được cả trên Node lẫn Cloudflare Workers (jose dùng WebCrypto). */
export async function signIdentity(
  claims: IdentityClaims,
  secret: string,
  zone: Zone = 'main'
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: claims.role, sv: claims.sv })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(ZONE_AUDIENCE[zone])
    .setIssuedAt(now)
    .setExpirationTime(now + TTL_SECONDS)
    .sign(key(secret));
}

/** Kiểm một khẳng định. Trả về null cho MỌI lý do thất bại - không phân biệt ra ngoài. */
export async function verifyIdentity(
  token: string,
  secret: string,
  zone: Zone = 'main'
): Promise<IdentityClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      issuer: ISSUER,
      audience: ZONE_AUDIENCE[zone],
      // Không có dung sai đồng hồ. Hạn dùng đã là 120s; cộng thêm dung sai chỉ
      // nới cửa sổ mà không giải quyết vấn đề nào có thật ở đây.
      clockTolerance: 0,
    });
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    if (!sub) return null;
    return {
      sub,
      role: typeof payload.role === 'string' ? payload.role : undefined,
      sv: typeof payload.sv === 'number' ? payload.sv : undefined,
      zone,
    };
  } catch {
    return null;
  }
}

/** Kiểm bằng từng khoá trong `secrets` (hiện hành trước, `_PREV` sau); khớp khoá nào trả claims của khoá đó. */
export async function verifyIdentityAny(
  token: string,
  secrets: string[],
  zone: Zone = 'main'
): Promise<IdentityClaims | null> {
  for (const s of secrets) {
    const c = await verifyIdentity(token, s, zone);
    if (c) return c;
  }
  return null;
}

export * from './access';

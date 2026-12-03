/**
 * TM5C (03/12/2026): trang chuyển tiếp sau khi bấm Cho phép/Từ chối ở trang đồng ý OIDC.
 *
 * Trang đồng ý nằm ở cổng `id.` và gửi FORM sang host chính. Trình duyệt áp CSP `form-action` của cổng cho CẢ chuỗi
 * chuyển hướng sau lượt gửi form - chặng cuối tới `redirect_uri` của app (loopback cổng bất kỳ, website của RP) không
 * nằm trong danh sách nên bị chặn IM LẶNG: trang đứng yên, người dùng bấm lần hai, interaction đã dùng ⇒ "hết hạn".
 * Trả 200 một trang tối giản (meta refresh) KẾT THÚC lượt gửi form; điều hướng tiếp theo thuộc tài liệu mới, không còn
 * chịu `form-action` của cổng - nên CSP của cổng giữ chặt, không phải mở `http://127.0.0.1:*` hay redirect của mọi client.
 *
 * `to` do provider sinh (đường resume `<issuer>/auth/<uid>`), nhưng trang này không tin mù: chỉ nhận URL dưới `/oidc/`
 * của issuer đã biết - không thành trang chuyển hướng mở.
 */

export type ResumePage = { status: 200; headers: Record<string, string>; body: string };

const esc = (v: string): string => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** `to` có nằm dưới `<base>/oidc/` của một trong `bases` không (so origin + tiền tố đường dẫn, không so chuỗi thô). */
export function isIssuerResumeUrl(to: unknown, bases: readonly string[]): to is string {
  if (typeof to !== 'string' || to.length > 2048) return false;
  let u: URL;
  try {
    u = new URL(to);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (u.username || u.password) return false;
  return bases.some((b) => {
    try {
      const base = new URL(b);
      return u.origin === base.origin && u.pathname.startsWith('/oidc/');
    } catch {
      return false;
    }
  });
}

/** Trang chuyển tiếp cho `to`, hoặc `null` khi `to` không phải đường resume của issuer đã biết. */
export function resumePage(to: unknown, bases: readonly string[]): ResumePage | null {
  if (!isIssuerResumeUrl(to, bases)) return null;
  const href = esc(to);
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
    },
    body: `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${href}"><meta name="robots" content="noindex"><title>Đang chuyển về ứng dụng - TsuMIND</title></head><body style="font-family:system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem"><p>Đang chuyển về ứng dụng…</p><p><a href="${href}">Tiếp tục</a> nếu trang không tự chuyển.</p></body></html>`,
  };
}

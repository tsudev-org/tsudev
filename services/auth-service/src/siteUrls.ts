/**
 * Địa chỉ công khai của hai vùng mà auth-service phải biết (CP4, ADR-0005).
 *
 * - `mainUrl()`: `tsudev.com` - issuer OIDC (`/oidc`) và rpID passkey suy từ đây, BẤT BIẾN.
 * - `idUrl()`: cổng `id.tsudev.com` - nơi đặt giao diện đăng nhập, đồng ý OIDC, bảo mật tài khoản, và đích của
 *   mọi link trong thư tài khoản. `ID_URL` (hoặc `NEXT_PUBLIC_ID_URL`) nếu đặt; không thì suy `id.<host của main>`
 *   (giữ giao thức + cổng) - nhờ vậy production không cần thêm biến Render, dev ra `id.` + host dev.
 */
export function mainUrl(): string {
  return (process.env.NEXT_PUBLIC_MAIN_URL || '').replace(/\/+$/, '')
}

/**
 * URL gốc CHÍNH tắc của issuer OIDC, kênh quyền lợi và link trong thư nhắc Pro. `SITE_URL` nếu đặt, không thì
 * `NEXT_PUBLIC_MAIN_URL` (render.yaml quản lý). TM5b: trước đây ba nơi tự rơi về `https://tsudev.com` - đảo chính tắc
 * mà Render thiếu `SITE_URL` thì issuer mới biến mất khỏi danh sách, im lặng.
 */
export function siteUrl(): string {
  return (process.env.SITE_URL || mainUrl() || 'https://tsumind.com').replace(/\/+$/, '')
}

export function idUrl(): string {
  const explicit = (process.env.ID_URL || process.env.NEXT_PUBLIC_ID_URL || '').replace(/\/+$/, '')
  if (explicit) return explicit
  const main = mainUrl()
  if (!main) return ''
  const u = new URL(main)
  u.hostname = `id.${u.hostname}`
  return u.origin
}

/**
 * TM5 (phiếu TM56, D-15) - issuer theo host. Ngoài `mainUrl()` (CHÍNH tắc), service phục vụ song song các tên miền
 * trong `OIDC_ALT_MAIN_URLS` (CSV URL gốc, vd. `https://tsumind.com` trước khi cắt B9, `https://tsudev.com` sau đó)
 * tới TM11: app đã cài giữ issuer cũ, app mới dùng issuer mới, cùng khoá ký và cùng kho trạng thái.
 *
 * Host chỉ được CHỌN trong danh sách này - header `X-Forwarded-Host` lạ rơi về host chính tắc, nên người gọi không
 * in được tên miền tuỳ ý vào discovery hay `iss`.
 */
const origin = (u: string): string => {
  try {
    return new URL(u).origin
  } catch {
    return ''
  }
}

export function altMainUrls(): string[] {
  return (process.env.OIDC_ALT_MAIN_URLS || '')
    .split(',')
    .map((s) => origin(s.trim()))
    .filter(Boolean)
}

/** Mọi URL gốc được phục vụ, chính tắc đứng đầu, không trùng. */
export function allMainUrls(): string[] {
  const main = mainUrl() ? origin(mainUrl()) : ''
  return [...new Set([main, ...altMainUrls()].filter(Boolean))]
}

/** Cổng `id.` của một URL gốc: chính tắc theo `idUrl()` (có thể khai tường minh), tên phụ suy `id.<host>`. */
export function idUrlFor(main: string): string {
  if (origin(main) === origin(mainUrl())) return idUrl()
  const u = new URL(main)
  u.hostname = `id.${u.hostname}`
  return u.origin
}

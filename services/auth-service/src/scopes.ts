/**
 * Scope OIDC riêng của hệ (phiếu UIF1, TM5 mục scope): tên `tsumind.*` công bố SONG SONG tên cũ `tsudev.*`, cấp
 * cùng quyền, tới TM11. App đã cài (thư viện `tsumind_ui` < bản đổi tên) vẫn xin `tsudev.*`; bản mới xin `tsumind.*`.
 *
 * - Bảng `OAuthClient.scopes` KHÔNG phải sửa: client được cấp một tên thì được xin cả tên kia (`expandClientScopes`),
 *   nên không cần thay đổi dữ liệu production.
 * - Đường kiểm quyền (`/ent/me`, `/ent/xd/*`) chấp nhận BẤT KỲ tên nào trong cặp (`hasScope`).
 * - Gỡ tên cũ ở TM11: xoá cột trái của `PAIRS` - mọi nơi khác đọc từ đây.
 */
const PAIRS: ReadonlyArray<readonly [legacy: string, current: string]> = [
  ['tsudev.entitlements', 'tsumind.entitlements'],
  ['tsudev.xd', 'tsumind.xd'],
]

/** Scope riêng công bố trong discovery (`scopes_supported`): tên mới trước, tên cũ sau. */
export const CUSTOM_SCOPES: readonly string[] = [
  ...PAIRS.map(([, cur]) => cur),
  ...PAIRS.map(([old]) => old),
]

const twin = new Map<string, string>(PAIRS.flatMap(([a, b]) => [[a, b] as const, [b, a] as const]))

/** Hai tên (mới, cũ) của cùng một quyền. */
const namesOf = (current: string): string[] => {
  const other = twin.get(current)
  return other ? [current, other] : [current]
}

/** `tsumind.entitlements` + `tsudev.entitlements`: access token đọc được `/api/me/entitlements` (PRO-B). */
export const ENTITLEMENT_SCOPES = namesOf('tsumind.entitlements')
/** `tsumind.xd` + `tsudev.xd`: app đã đăng nhập làm thiết bị xác nhận đăng nhập QR (QR2b). */
export const XD_SCOPES = namesOf('tsumind.xd')

/** Thêm tên song sinh cho mọi scope riêng client được cấp; giữ thứ tự, bỏ trùng. */
export function expandClientScopes(scopes: readonly string[]): string[] {
  const out: string[] = []
  for (const s of scopes) {
    for (const n of [s, twin.get(s)]) if (n && !out.includes(n)) out.push(n)
  }
  return out
}

/** Token mang ít nhất một tên của quyền cần. */
export const hasScope = (have: readonly string[], names: readonly string[]): boolean =>
  names.some((n) => have.includes(n))

/** Giá trị `scope` cho `WWW-Authenticate` (RFC 6750 §3: danh sách cách nhau bởi dấu cách). */
export const scopeHint = (names: readonly string[]): string => names.join(' ')

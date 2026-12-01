// UIF1: scope `tsumind.*` song song `tsudev.*` tới TM11 - cùng quyền, không cần sửa bảng OAuthClient.
import {
  CUSTOM_SCOPES,
  ENTITLEMENT_SCOPES,
  XD_SCOPES,
  expandClientScopes,
  hasScope,
} from '../src/scopes'

test('discovery công bố cả hai tên, tên mới trước', () => {
  expect(CUSTOM_SCOPES).toEqual([
    'tsumind.entitlements',
    'tsumind.xd',
    'tsudev.entitlements',
    'tsudev.xd',
  ])
})

test('client cấp tên cũ xin được tên mới và ngược lại; scope khác giữ nguyên', () => {
  expect(expandClientScopes(['profile', 'tsudev.entitlements'])).toEqual([
    'profile',
    'tsudev.entitlements',
    'tsumind.entitlements',
  ])
  expect(expandClientScopes(['tsumind.xd'])).toEqual(['tsumind.xd', 'tsudev.xd'])
  expect(expandClientScopes(['tsudev.xd', 'tsumind.xd'])).toEqual(['tsudev.xd', 'tsumind.xd'])
  expect(expandClientScopes([])).toEqual([])
})

test('không nâng quyền chéo: entitlements không mở xd', () => {
  expect(hasScope(['tsumind.entitlements'], XD_SCOPES)).toBe(false)
  expect(hasScope(['tsudev.xd'], ENTITLEMENT_SCOPES)).toBe(false)
  expect(expandClientScopes(['tsudev.entitlements'])).not.toContain('tsumind.xd')
  expect(hasScope(['tsudev.entitlements'], ENTITLEMENT_SCOPES)).toBe(true)
  expect(hasScope(['tsumind.entitlements'], ENTITLEMENT_SCOPES)).toBe(true)
})

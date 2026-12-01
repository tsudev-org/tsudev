// TM5 (phiếu TM56/UIF1B, ADR-0006) - issuer theo host. Canh: host chỉ được CHỌN trong danh sách cấu hình (host lạ rơi
// về chính tắc - người gọi không in được tên miền tuỳ ý vào `iss`/`htu`), passkey mới buộc vào tên chính tắc và
// passkey cũ vẫn kiểm được, `aud` của kênh RP nhận mọi tên đang phục vụ.
import { loginRpId, rp } from '../src/passkey'
import { allMainUrls, altMainUrls, idUrlFor } from '../src/siteUrls'
import { oidcIssuerForHost, oidcIssuers } from '../src/oidc'
import { meEntitlementsHtu, rpAssertionAudiences } from '../src/entitlementRoutes'

const saved = { ...process.env }
beforeEach(() => {
  process.env.NEXT_PUBLIC_MAIN_URL = 'https://tsumind.com'
  process.env.SITE_URL = 'https://tsumind.com'
  process.env.OIDC_ALT_MAIN_URLS = 'https://tsudev.com/, rac khong phai url'
  delete process.env.OIDC_ISSUER
  delete process.env.ID_URL
  delete process.env.NEXT_PUBLIC_ID_URL
})
afterEach(() => {
  process.env = { ...saved }
})

test('siteUrls: tên phụ chuẩn hoá về origin, chuỗi rác bị bỏ, chính tắc đứng đầu', () => {
  expect(altMainUrls()).toEqual(['https://tsudev.com'])
  expect(allMainUrls()).toEqual(['https://tsumind.com', 'https://tsudev.com'])
  expect(idUrlFor('https://tsudev.com')).toBe('https://id.tsudev.com')
  process.env.ID_URL = 'https://id.tsumind.com'
  expect(idUrlFor('https://tsumind.com')).toBe('https://id.tsumind.com')
})

test('issuer theo host: tên trong danh sách ⇒ issuer của nó; host lạ/thiếu ⇒ chính tắc', () => {
  expect(oidcIssuers()).toEqual(['https://tsumind.com/oidc', 'https://tsudev.com/oidc'])
  expect(oidcIssuerForHost('tsudev.com')).toBe('https://tsudev.com/oidc')
  expect(oidcIssuerForHost('TSUDEV.com, proxy.lan')).toBe('https://tsudev.com/oidc')
  expect(oidcIssuerForHost('tsumind.com')).toBe('https://tsumind.com/oidc')
  for (const h of [
    'ke-gian.example',
    'tsudev.com.ke-gian.example',
    '',
    undefined,
    ['tsudev.com'],
  ]) {
    expect(oidcIssuerForHost(h)).toBe('https://tsumind.com/oidc')
  }
})

test('không cấu hình tên phụ ⇒ đúng MỘT issuer như trước TM5', () => {
  delete process.env.OIDC_ALT_MAIN_URLS
  process.env.SITE_URL = 'https://tsudev.com'
  expect(oidcIssuers()).toEqual(['https://tsudev.com/oidc'])
  expect(oidcIssuerForHost('tsumind.com')).toBe('https://tsudev.com/oidc')
})

test('quyền lợi: htu theo host trong danh sách, aud RP nhận mọi tên', () => {
  expect(meEntitlementsHtu('tsudev.com')).toBe('https://tsudev.com/api/me/entitlements')
  expect(meEntitlementsHtu('ke-gian.example')).toBe('https://tsumind.com/api/me/entitlements')
  expect(meEntitlementsHtu()).toBe('https://tsumind.com/api/me/entitlements')
  expect(rpAssertionAudiences()).toEqual([
    'https://tsumind.com/api/rp/entitlements',
    'https://tsudev.com/api/rp/entitlements',
  ])
})

test('passkey: khoá MỚI buộc tên chính tắc; rpID cũ chỉ khi trang hỏi rõ và nằm trong danh sách', () => {
  const r = rp()
  expect(r.id).toBe('tsumind.com')
  expect(r.legacyIds).toEqual(['tsudev.com'])
  expect(r.origins).toEqual([
    'https://tsumind.com',
    'https://id.tsumind.com',
    'https://tsudev.com',
    'https://id.tsudev.com',
  ])
  expect(loginRpId()).toBe('tsumind.com')
  expect(loginRpId('tsudev.com')).toBe('tsudev.com')
  expect(loginRpId('ke-gian.example')).toBe('tsumind.com')
  expect(loginRpId({ rp: 'tsudev.com' })).toBe('tsumind.com')
})

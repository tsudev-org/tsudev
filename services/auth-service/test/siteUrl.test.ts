/**
 * TM5b: URL gốc chính tắc (issuer OIDC, kênh quyền lợi, link thư Pro) theo `SITE_URL`, thiếu thì `NEXT_PUBLIC_MAIN_URL`.
 * Trước đây ba nơi tự rơi về `https://tsudev.com` - đảo chính tắc mà Render thiếu `SITE_URL` thì issuer mới biến mất.
 */
import { siteUrl } from '../src/siteUrls'

const KEEP = { site: process.env.SITE_URL, main: process.env.NEXT_PUBLIC_MAIN_URL }
afterAll(() => {
  if (KEEP.site === undefined) delete process.env.SITE_URL
  else process.env.SITE_URL = KEEP.site
  if (KEEP.main === undefined) delete process.env.NEXT_PUBLIC_MAIN_URL
  else process.env.NEXT_PUBLIC_MAIN_URL = KEEP.main
})

test('thiếu SITE_URL ⇒ theo NEXT_PUBLIC_MAIN_URL (render.yaml quản lý)', () => {
  delete process.env.SITE_URL
  process.env.NEXT_PUBLIC_MAIN_URL = 'https://tsumind.com/'
  expect(siteUrl()).toBe('https://tsumind.com')
})

test('SITE_URL thắng khi đặt', () => {
  process.env.SITE_URL = 'https://khac.test/'
  expect(siteUrl()).toBe('https://khac.test')
})

test('thiếu cả hai ⇒ tên chính tắc tsumind.com, KHÔNG phải tên cũ', () => {
  delete process.env.SITE_URL
  delete process.env.NEXT_PUBLIC_MAIN_URL
  expect(siteUrl()).toBe('https://tsumind.com')
})

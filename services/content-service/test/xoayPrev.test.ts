// XK1 - xoay bí mật không gián đoạn qua `_PREV` + công bố trước khoá bản kê kế tiếp.
//
// Bất biến (hỏng IM LẶNG nếu mất):
//  1. Bên kiểm nhận khoá hiện hành VÀ `_PREV`; `_PREV` một mình KHÔNG bật được gì (fail closed).
//  2. Khẳng định ký bằng khoá lạ vẫn bị từ chối khi có `_PREV`.
//  3. `VERSIONS_SIGNING_KEYS_NEXT` xuất hiện trong JWKS nhưng máy chủ vẫn KÝ bằng khoá hiện hành.
export {}
import { generateKeyPairSync } from 'crypto'

const CUR = 'khoa-hien-hanh-du-dai-cho-hmac-256-bit-0001'
const PREV = 'khoa-cu-dang-xoay-du-dai-cho-hmac-256-bit-02'
const LA = 'khoa-la-khong-ai-cap-du-dai-cho-hmac-256-b03'

describe('identity-token: readSecrets + verifyIdentityAny', () => {
  const { readSecrets, signIdentity, verifyIdentityAny } = require('@tsumind/identity-token')

  test('hiện hành + _PREV, bỏ _PREV trùng hoặc ngắn', () => {
    expect(readSecrets({ INTERNAL_IDENTITY_SECRET: CUR })).toEqual([CUR])
    expect(
      readSecrets({ INTERNAL_IDENTITY_SECRET: CUR, INTERNAL_IDENTITY_SECRET_PREV: PREV })
    ).toEqual([CUR, PREV])
    expect(
      readSecrets({ INTERNAL_IDENTITY_SECRET: CUR, INTERNAL_IDENTITY_SECRET_PREV: CUR })
    ).toEqual([CUR])
    expect(
      readSecrets({ INTERNAL_IDENTITY_SECRET: CUR, INTERNAL_IDENTITY_SECRET_PREV: 'ngan' })
    ).toEqual([CUR])
    expect(
      readSecrets(
        { INTERNAL_IDENTITY_SECRET_ID: CUR, INTERNAL_IDENTITY_SECRET_ID_PREV: PREV },
        'id'
      )
    ).toEqual([CUR, PREV])
  })

  test('_PREV một mình không bật xác thực', () => {
    expect(readSecrets({ INTERNAL_IDENTITY_SECRET_PREV: PREV })).toEqual([])
  })

  test('nhận khẳng định ký bằng khoá cũ trong lúc xoay, từ chối khoá lạ', async () => {
    const claims = { sub: 'u1', role: 'MEMBER', sv: 1 }
    const cu = await signIdentity(claims, PREV, 'main')
    const moi = await signIdentity(claims, CUR, 'main')
    const la = await signIdentity(claims, LA, 'main')
    expect((await verifyIdentityAny(cu, [CUR, PREV], 'main'))?.sub).toBe('u1')
    expect((await verifyIdentityAny(moi, [CUR, PREV], 'main'))?.sub).toBe('u1')
    expect(await verifyIdentityAny(la, [CUR, PREV], 'main')).toBeNull()
    // Xoá _PREV xong ⇒ khoá cũ chết.
    expect(await verifyIdentityAny(cu, [CUR], 'main')).toBeNull()
    // Không lẫn vùng: khoá đúng, `aud` sai.
    expect(await verifyIdentityAny(moi, [CUR, PREV], 'id')).toBeNull()
  })
})

describe('@tsumind/auth: tokenMatchesAny + internalTokenMatches', () => {
  const { tokenMatchesAny, internalTokenMatches } = require('@tsumind/auth')
  const req = (tok?: string) => ({
    get: (h: string) => (h.toLowerCase() === 'x-internal-token' ? tok : undefined),
  })
  afterEach(() => {
    delete process.env.INTERNAL_API_TOKEN_PREV
  })

  test('khớp một trong các khoá, bỏ phần tử rỗng, mảng rỗng ⇒ false', () => {
    expect(tokenMatchesAny(PREV, [CUR, PREV])).toBe(true)
    expect(tokenMatchesAny(CUR, [CUR, undefined])).toBe(true)
    expect(tokenMatchesAny(LA, [CUR, PREV])).toBe(false)
    expect(tokenMatchesAny('', [CUR])).toBe(false)
    expect(tokenMatchesAny(undefined, [CUR])).toBe(false)
    expect(tokenMatchesAny(CUR, [undefined, ''])).toBe(false)
  })

  test('INTERNAL_API_TOKEN_PREV nhận trong lúc xoay, không thay được khoá hiện hành', () => {
    expect(internalTokenMatches(req(PREV), CUR)).toBe(false)
    process.env.INTERNAL_API_TOKEN_PREV = PREV
    expect(internalTokenMatches(req(PREV), CUR)).toBe(true)
    expect(internalTokenMatches(req(CUR), CUR)).toBe(true)
    expect(internalTokenMatches(req(LA), CUR)).toBe(false)
    // Khoá hiện hành trống = cổng tắt ở nơi gọi; hàm vẫn fail closed dù có _PREV.
    expect(internalTokenMatches(req(PREV), '')).toBe(false)
  })
})

describe('edgeKeys: _PREV của khoá chính và khoá console', () => {
  const { edgeKeys } = require('@tsumind/auth')
  test('đủ bốn khoá, bỏ phần tử rỗng', () => {
    expect(
      edgeKeys({
        EDGE_SIGNING_KEY: 'a',
        EDGE_SIGNING_KEY_PREV: 'b',
        EDGE_SIGNING_KEY_CONSOLE: 'c',
        EDGE_SIGNING_KEY_CONSOLE_PREV: 'd',
      } as NodeJS.ProcessEnv)
    ).toEqual(['a', 'b', 'c', 'd'])
    expect(
      edgeKeys({ EDGE_SIGNING_KEY: 'a', EDGE_SIGNING_KEY_PREV: '' } as NodeJS.ProcessEnv)
    ).toEqual(['a'])
  })
})

describe('versionsManifest: VERSIONS_SIGNING_KEYS_NEXT', () => {
  const pair = () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519')
    return {
      priv: Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' }) as string).toString(
        'base64'
      ),
      pub: Buffer.from(publicKey.export({ type: 'spki', format: 'pem' }) as string).toString(
        'base64'
      ),
    }
  }

  test('JWKS công bố khoá kế tiếp, chữ ký vẫn mang kid hiện hành', () => {
    const cur = pair()
    const next = pair()
    const saved = { ...process.env }
    process.env.VERSIONS_SIGNING_KEY = cur.priv
    process.env.VERSIONS_SIGNING_KEY_ID = 'tsu-versions-test-a'
    process.env.VERSIONS_SIGNING_KEYS_NEXT = `tsu-versions-test-b:${next.pub}`
    try {
      jest.isolateModules(() => {
        const v = require('../src/versionsManifest')
        const kids = v.jwks().keys.map((k: { kid: string }) => k.kid)
        expect(kids).toEqual(['tsu-versions-test-a', 'tsu-versions-test-b'])
        const sig: string = v.signDetached('{"a":1}')
        const header = JSON.parse(
          Buffer.from(sig.split('.')[0] ?? '', 'base64url').toString('utf8')
        )
        expect(header.kid).toBe('tsu-versions-test-a')
        expect(v.verifyDetached('{"a":1}', sig)).toBe(true)
      })
    } finally {
      process.env = saved
    }
  })
})

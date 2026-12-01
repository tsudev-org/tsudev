import { createHash, createHmac, createPrivateKey, generateKeyPairSync } from 'crypto'
import type { JsonWebKey, KeyObject } from 'crypto'
import type { Request, Response, RequestHandler } from 'express'
import { prisma } from '@tsumind/db'
import type { Prisma } from '@prisma/client'
import { accountStatus } from './accountStatus'
import { altMainUrls, idUrl } from './siteUrls'
import { CUSTOM_SCOPES, expandClientScopes } from './scopes'

/**
 * P4 - tsudev.com làm nhà cung cấp OpenID Connect cho các site `*.tsudev.com`
 * (quyết định D1). Thư viện `oidc-provider` (panva, có chứng nhận OpenID) - KHÔNG tự
 * viết giao thức: sai một chi tiết của OIDC là một lỗ hổng.
 *
 * Bất biến (test/oidc.test.ts canh):
 *   - CHỈ Authorization Code + PKCE S256. Không implicit, không hybrid, không
 *     password grant, không dynamic registration.
 *   - Client CÔNG KHAI (`token_endpoint_auth_method: none`), đọc từ bảng `OAuthClient`;
 *     redirect URI khớp TUYỆT ĐỐI (thư viện so chuỗi nguyên vẹn). Ngoại lệ DUY NHẤT: app
 *     native (desktop) mà MỌI redirect là `http://127.0.0.1/...` hoặc `http://[::1]/...` không
 *     ghi cổng ⇒ `application_type: native`, thư viện bỏ qua cổng loopback (RFC 8252 mục 7.3)
 *     nhưng vẫn so khớp nguyên vẹn phần còn lại - `localhost` hay path khác vẫn bị từ chối.
 *   - Khoá ký ES256 RIÊNG (`OIDC_SIGNING_JWK`) - không dùng chung khoá ký bản phát hành.
 *   - Refresh token xoay vòng; dùng lại token đã xoay ⇒ thư viện thu hồi cả grant.
 *   - Đổi `sessionVersion` ⇒ trigger Postgres xoá mọi trạng thái OIDC của người đó
 *     (migration 20261114140000).
 *
 * Thư viện là ESM thuần, service là CommonJS ⇒ nạp bằng `import()` động trong
 * `initOidc()`. Thiếu khoá ký ở production ⇒ OIDC TẮT (503) kèm log, KHÔNG chặn
 * khởi động: chưa site con nào dùng, chặn khởi động là sập đăng nhập của chính tsudev.com.
 */

// Kiểu tối thiểu của phần thư viện ta dùng - tránh kéo kiểu ESM vào biên dịch CJS.
type OidcProvider = {
  callback: () => (req: unknown, res: unknown) => void
  proxy: boolean
  interactionDetails: (req: unknown, res: unknown) => Promise<Interaction>
  interactionResult: (
    req: unknown,
    res: unknown,
    result: unknown,
    opts?: unknown
  ) => Promise<string>
  Grant: new (args: { accountId: string; clientId: string }) => GrantInstance
  Client: { find: (id: string) => Promise<{ clientName?: string; clientId: string } | undefined> }
  Interaction: { find: (uid: string) => Promise<Interaction | undefined> }
  AccessToken: {
    find: (
      value: string
    ) => Promise<
      { accountId?: string; clientId?: string; scope?: string; isExpired?: boolean } | undefined
    >
  }
}
type GrantInstance = {
  addOIDCScope: (s: string) => void
  addOIDCClaims: (c: string[]) => void
  addResourceScope: (r: string, s: string) => void
  save: () => Promise<string>
}
type Interaction = {
  uid: string
  prompt: { name: string; details: Record<string, unknown> }
  params: Record<string, unknown>
  session?: { accountId?: string }
  grantId?: string
  returnTo?: string
}

/** Provider CHÍNH tắc (issuer `oidcIssuer()`). */
let provider: OidcProvider | null = null
/**
 * TM5 - issuer theo host: mỗi issuer một instance, khoá bằng host của issuer. CÙNG adapter, khoá ký, khoá cookie và
 * cấu hình, nên token/grant/interaction của issuer này tra được ở instance kia; chỉ URL công bố (discovery, `iss`)
 * khác nhau. Host ngoài bảng ⇒ instance chính tắc.
 */
const providers = new Map<string, OidcProvider>()
let disabledReason = 'chưa khởi tạo'

export const oidcIssuer = (): string =>
  (
    process.env.OIDC_ISSUER ||
    `${(process.env.SITE_URL || 'https://tsudev.com').replace(/\/$/, '')}/oidc`
  ).replace(/\/$/, '')

/** Mọi issuer được phục vụ: chính tắc đứng đầu, rồi `OIDC_ALT_MAIN_URLS` + `/oidc`. */
export const oidcIssuers = (): string[] => [
  ...new Set([oidcIssuer(), ...altMainUrls().map((u) => `${u}/oidc`)]),
]

const hostOf = (u: string): string => new URL(u).host.toLowerCase()

/** Issuer ứng với host (`X-Forwarded-Host` do BFF đặt); host lạ/thiếu ⇒ issuer chính tắc. */
export function oidcIssuerForHost(host: unknown): string {
  const h = typeof host === 'string' ? (host.split(',')[0] ?? '').trim().toLowerCase() : ''
  return oidcIssuers().find((i) => h && hostOf(i) === h) || oidcIssuer()
}

const providerForHost = (host: unknown): OidcProvider | null =>
  providers.get(hostOf(oidcIssuerForHost(host))) || provider

/** Issuer đã mở interaction - suy từ `returnTo` (`<issuer>/auth/<uid>`) mà chính provider ghi. */
function issuerOfInteraction(i: Interaction): string {
  const to = String(i.returnTo || '')
  return oidcIssuers().find((iss) => to.startsWith(`${iss}/`)) || oidcIssuer()
}

/** Khoá cookie của provider - suy từ INTERNAL_IDENTITY_SECRET (đã có), không thêm secret mới. */
const cookieKey = (): string | null => {
  const s = process.env.INTERNAL_IDENTITY_SECRET || ''
  return s.length >= 32
    ? createHmac('sha256', s).update('tsudev-oidc-cookie-v1').digest('base64url')
    : null
}

/** Khoá ký ES256: JWK riêng tư từ env; dev/test sinh tạm (token mất hiệu lực khi khởi động lại - chấp nhận). */
function signingJwk(): Record<string, unknown> | null {
  const raw = (process.env.OIDC_SIGNING_JWK || '').trim()
  if (raw) {
    const jwk = JSON.parse(raw) as Record<string, unknown>
    if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.d) {
      throw new Error('OIDC_SIGNING_JWK phải là JWK EC P-256 RIÊNG TƯ (có trường d)')
    }
    return { use: 'sig', alg: 'ES256', ...jwk }
  }
  if (process.env.NODE_ENV === 'production') return null
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  return { ...privateKey.export({ format: 'jwk' }), use: 'sig', alg: 'ES256', kid: 'dev-tam' }
}

// ---------------------------------------------------------------------------
// Adapter Postgres (bảng OidcPayload). Loại `Client` đọc từ bảng OAuthClient.
// ---------------------------------------------------------------------------
type Payload = Record<string, unknown> & {
  grantId?: string
  userCode?: string
  uid?: string
  consumed?: number
}

/** Khoá ký đang dùng của provider - dùng lại để ký JWS quyền lợi (PRO-B, ADR-0002). */
let activeSigning: { key: KeyObject; kid: string } | null = null

/** `kid` = thumbprint RFC 7638 khi JWK không tự ghi `kid` - cùng cách `oidc-provider` công bố ở JWKS. */
function jwkKid(jwk: Record<string, unknown>): string {
  if (typeof jwk.kid === 'string' && jwk.kid) return jwk.kid
  const canon = JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y })
  return createHash('sha256').update(canon).digest('base64url')
}

/** Khoá ES256 + `kid` để ký JWS quyền lợi; `null` khi OIDC tắt (thiếu khoá). */
export const entitlementSigningKey = (): { key: KeyObject; kid: string } | null => activeSigning

/**
 * Tra access token OIDC (token mờ, lưu ở OidcPayload) - cho `/api/me/entitlements`.
 * Hết hạn / không tồn tại / OIDC tắt ⇒ `null`.
 */
export async function findAccessToken(
  value: string
): Promise<{ accountId: string; clientId: string; scopes: string[] } | null> {
  if (!provider || !value || value.length > 512) return null
  const t = await provider.AccessToken.find(value)
  if (!t || t.isExpired || !t.accountId || !t.clientId) return null
  return { accountId: t.accountId, clientId: t.clientId, scopes: String(t.scope || '').split(' ') }
}

/**
 * Client native loopback (RFC 8252 mục 7.3, phiếu 20261120-CW1 - Tsu Cwico): CÓ redirect và MỌI
 * redirect là `http://127.0.0.1` hoặc `http://[::1]`, KHÔNG ghi cổng, không query/fragment.
 * Không ghi cổng là cách đăng ký nói "cổng bất kỳ" một cách tường minh; client web giữ quy tắc
 * khớp tuyệt đối. `localhost` cố ý không được tính (nó phân giải được ra ngoài loopback).
 * Không cần cột mới: hình dạng redirect đã nói đủ client là gì.
 */
export function isLoopbackNative(uris: readonly string[]): boolean {
  return (
    uris.length > 0 &&
    uris.every((u) => {
      try {
        const x = new URL(u)
        return (
          x.protocol === 'http:' &&
          (x.hostname === '127.0.0.1' || x.hostname === '[::1]') &&
          x.port === '' &&
          !x.search &&
          !x.hash &&
          !x.username &&
          !x.password &&
          u.startsWith(`http://${x.hostname}/`)
        )
      } catch {
        return false
      }
    })
  )
}

async function clientMetadata(id: string): Promise<Record<string, unknown> | undefined> {
  const c = await prisma.oAuthClient.findUnique({ where: { id } })
  if (!c || c.disabledAt) return undefined
  return {
    client_id: c.id,
    client_name: c.name,
    application_type: isLoopbackNative(c.redirectUris) ? 'native' : 'web',
    redirect_uris: c.redirectUris,
    post_logout_redirect_uris: c.postLogoutRedirectUris,
    token_endpoint_auth_method: 'none',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    scope: ['openid', 'offline_access', ...expandClientScopes(c.scopes)].join(' '),
  }
}

export class PrismaAdapter {
  constructor(private readonly type: string) {}

  async upsert(id: string, payload: Payload, expiresIn: number): Promise<void> {
    const data = {
      payload: payload as unknown as Prisma.InputJsonValue,
      grantId: payload.grantId ?? null,
      userCode: payload.userCode ?? null,
      uid: payload.uid ?? null,
      expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000) : null,
    }
    await prisma.oidcPayload.upsert({
      where: { type_id: { type: this.type, id } },
      create: { type: this.type, id, ...data },
      update: data,
    })
  }

  async find(id: string): Promise<Payload | undefined> {
    if (this.type === 'Client') return clientMetadata(id)
    const row = await prisma.oidcPayload.findUnique({ where: { type_id: { type: this.type, id } } })
    if (!row || (row.expiresAt && row.expiresAt.getTime() < Date.now())) return undefined
    return {
      ...(row.payload as Payload),
      ...(row.consumedAt ? { consumed: Math.floor(row.consumedAt.getTime() / 1000) } : {}),
    }
  }

  async findByUid(uid: string): Promise<Payload | undefined> {
    const row = await prisma.oidcPayload.findFirst({ where: { type: this.type, uid } })
    return row ? this.find(row.id) : undefined
  }

  async findByUserCode(userCode: string): Promise<Payload | undefined> {
    const row = await prisma.oidcPayload.findFirst({ where: { type: this.type, userCode } })
    return row ? this.find(row.id) : undefined
  }

  async consume(id: string): Promise<void> {
    await prisma.oidcPayload.updateMany({
      where: { type: this.type, id },
      data: { consumedAt: new Date() },
    })
  }

  async destroy(id: string): Promise<void> {
    await prisma.oidcPayload.deleteMany({ where: { type: this.type, id } })
  }

  async revokeByGrantId(grantId: string): Promise<void> {
    await prisma.oidcPayload.deleteMany({ where: { grantId } })
  }
}

// ---------------------------------------------------------------------------
// Tài khoản: claim theo scope. `sub` = User.id (ổn định qua đổi tên/email).
// ---------------------------------------------------------------------------
async function findAccount(_ctx: unknown, id: string) {
  const u = await prisma.user.findUnique({ where: { id } })
  if (!u || u.deactivatedAt || u.deletionScheduledAt) return undefined
  return {
    accountId: u.id,
    async claims() {
      return {
        sub: u.id,
        preferred_username: u.username,
        name: u.displayName || u.username,
        picture: u.avatarUrl || undefined,
        email: u.email,
        email_verified: Boolean(u.emailVerifiedAt),
        // LG3-a (AUTH_AND_ACCOUNT 14.4.4): app hiện `suspended`/`restricted` theo máy chủ.
        ...accountStatus(u, new Date()),
      }
    },
  }
}

export async function initOidc(): Promise<void> {
  const key = cookieKey()
  let jwk: Record<string, unknown> | null
  try {
    jwk = signingJwk()
  } catch (e) {
    disabledReason = e instanceof Error ? e.message : String(e)
    console.error(`[auth] OIDC TẮT: ${disabledReason}`)
    return
  }
  if (!key || !jwk) {
    disabledReason = !key ? 'thiếu INTERNAL_IDENTITY_SECRET' : 'thiếu OIDC_SIGNING_JWK'
    console.error(`[auth] OIDC TẮT (${disabledReason}) - /oidc trả 503`)
    return
  }
  const mod = (await import('oidc-provider')) as unknown as {
    default: new (issuer: string, config: Record<string, unknown>) => OidcProvider
  }
  const build = (issuer: string): OidcProvider => {
    const p = new mod.default(issuer, {
      adapter: PrismaAdapter,
      findAccount,
      jwks: { keys: [jwk] },
      cookies: { keys: [key] },
      responseTypes: ['code'],
      // Khoá duy nhất là ES256 ⇒ mặc định client và thuật toán công bố cũng chỉ ES256.
      clientDefaults: { id_token_signed_response_alg: 'ES256' },
      enabledJWA: { idTokenSigningAlgValues: ['ES256'] },
      pkce: { required: () => true },
      // Gợi ý lối đăng nhập từ RP (phiếu 20261119-QT4): chỉ đọc qua `interactionHint`, giá trị
      // ngoài danh sách bị bỏ qua - không bao giờ đi thẳng vào URL chuyển hướng.
      extraParams: ['idp_hint'],
      // `tsumind.entitlements` (PRO-B): access token đọc được `/api/me/entitlements`.
      // `tsumind.xd` (QR2b): app đã đăng nhập làm thiết bị xác nhận đăng nhập QR (`/ent/xd/*`).
      // Tên cũ `tsudev.*` công bố song song tới TM11 (scopes.ts, phiếu UIF1).
      // Client chỉ xin được khi bảng OAuthClient.scopes có nó (hoặc tên song sinh của nó).
      scopes: ['openid', 'offline_access', 'profile', 'email', ...CUSTOM_SCOPES],
      claims: {
        openid: ['sub', 'status', 'status_reason'],
        profile: ['preferred_username', 'name', 'picture'],
        email: ['email', 'email_verified'],
      },
      features: {
        devInteractions: { enabled: false },
        registration: { enabled: false },
        revocation: { enabled: true },
        introspection: { enabled: false },
        rpInitiatedLogout: { enabled: true },
      },
      // CP4: giao diện tương tác nằm ở cổng `id.tsudev.com` (ADR-0005 mục 2) - issuer vẫn là tsudev.com/oidc.
      // Cổng đọc tóm tắt theo uid (`interactionSummary`), còn nút Cho phép/Từ chối POST về
      // `tsudev.com/oidc/interaction/<uid>/confirm` để cookie `_interaction` (host tsudev.com) đi kèm - ràng buộc
      // luồng vào ĐÚNG trình duyệt đã mở nó. Không suy được cổng ⇒ đường tương đối như trước.
      interactions: {
        url: (_ctx: unknown, i: { uid: string }) => `${idUrl()}/oidc/interaction/${i.uid}`,
      },
      rotateRefreshToken: true,
      ttl: {
        AccessToken: 15 * 60,
        AuthorizationCode: 60,
        IdToken: 15 * 60,
        Interaction: 10 * 60,
        Grant: 30 * 24 * 60 * 60,
        Session: 14 * 24 * 60 * 60,
        RefreshToken: 30 * 24 * 60 * 60,
      },
      clientBasedCORS: () => false,
      // Trang lỗi của chính tsudev: mặc định của thư viện nạp font từ Google (ngoài CSP)
      // và nói tiếng Anh. Mã lỗi OAuth giữ nguyên văn để site con chẩn đoán được.
      renderError: async (ctx: { type: string; body: string }, out: Record<string, string>) => {
        const esc = (v: unknown) =>
          String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
        ctx.type = 'html'
        ctx.body = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Không đăng nhập được - TsuMIND</title><body style="font-family:system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem"><h1>Không đăng nhập được</h1><p>Yêu cầu đăng nhập từ ứng dụng này không hợp lệ.</p><p><code>${esc(out.error)}</code>: ${esc(out.error_description)}</p><p><a href="/">Về tsudev.com</a></p></body></html>`
      },
    })
    // Sau proxy (Cloudflare Worker → Render): tin X-Forwarded-Proto để cookie `secure` đúng.
    p.proxy = true
    return p
  }
  providers.clear()
  for (const iss of oidcIssuers()) providers.set(hostOf(iss), build(iss))
  provider = providers.get(hostOf(oidcIssuer())) || null
  activeSigning = {
    key: createPrivateKey({ key: jwk as JsonWebKey, format: 'jwk' }),
    kid: jwkKid(jwk),
  }
  disabledReason = ''
}

/** Middleware Express gắn ở `/oidc`. OIDC tắt ⇒ 503 nói rõ lý do. */
export const oidcHandler: RequestHandler = (req, res) => {
  const p = providerForHost(req.get('x-forwarded-host'))
  if (!p) {
    res.status(503).json({ error: 'oidc_disabled', detail: disabledReason })
    return
  }
  p.callback()(req, res)
}

/**
 * Đọc interaction bằng cookie `_interaction` mà trình duyệt gửi tới trang Next, được
 * BFF chuyển nguyên văn trong `x-oidc-cookie`. Cookie đó do provider ký - BFF không
 * giả được, và nó buộc interaction với ĐÚNG trình duyệt đã bắt đầu luồng.
 */
function withOidcCookie(req: Request): Request {
  const raw = String(req.get('x-oidc-cookie') || '').slice(0, 8192)
  // CHỈ cookie của provider - không chuyển cookie phiên tsudev xuống service.
  const kept = raw
    .split(';')
    .map((c) => c.trim())
    .filter((c) => /^_(interaction|interaction_resume|session)(\.legacy)?(\.sig)?=/.test(c))
    .join('; ')
  req.headers.cookie = kept
  return req
}

export async function interactionDetails(req: Request, res: Response) {
  if (!provider) return null
  const i = await provider.interactionDetails(withOidcCookie(req), res)
  const clientId = String(i.params.client_id || '')
  const client = await provider.Client.find(clientId)
  return {
    uid: i.uid,
    prompt: i.prompt.name,
    clientId,
    clientName: client?.clientName || clientId,
    scopes: String(i.params.scope || '')
      .split(' ')
      .filter(Boolean),
  }
}

const UID_RE = /^[A-Za-z0-9_-]{10,64}$/

/**
 * Tóm tắt interaction cho trang đồng ý ở cổng `id.` - tra THEO UID, không cần cookie `_interaction` (cookie đó
 * thuộc host tsudev.com, trình duyệt không gửi sang `id.`). Chỉ trả thứ hiển thị: tên client, scope, gợi ý lối
 * đăng nhập (trong `IDP_HINTS`). uid là chuỗi ngẫu nhiên khó đoán và biết nó KHÔNG đủ để hoàn tất: bước
 * finish vẫn đòi cookie do provider ký ở trình duyệt đã mở luồng.
 */
export async function interactionSummary(uid: string): Promise<{
  uid: string
  prompt: string
  clientName: string
  scopes: string[]
  hint: IdpHint | null
  issuer: string
} | null> {
  if (!provider || !UID_RE.test(uid)) return null
  const i = await provider.Interaction.find(uid)
  if (!i) return null
  const clientId = String(i.params.client_id || '')
  const client = await provider.Client.find(clientId)
  const hint = String(i.params.idp_hint || '')
  return {
    uid: i.uid,
    prompt: i.prompt.name,
    clientName: client?.clientName || clientId,
    scopes: String(i.params.scope || '')
      .split(' ')
      .filter(Boolean),
    hint: (IDP_HINTS as readonly string[]).includes(hint) ? (hint as IdpHint) : null,
    // TM5: cổng chọn đường đồng ý theo issuer (cùng site hay khác site với cổng).
    issuer: issuerOfInteraction(i),
  }
}

/** Lối đăng nhập RP gợi ý được chấp nhận. Thêm giá trị ⇒ thêm provider tương ứng ở NextAuth. */
export const IDP_HINTS = ['google', 'github'] as const
export type IdpHint = (typeof IDP_HINTS)[number]

/**
 * `idp_hint` của interaction đang mở, CHỈ khi nằm trong `IDP_HINTS` (ngược lại `null`).
 * Gọi được khi CHƯA đăng nhập: cookie `_interaction` do provider ký, và câu trả lời chỉ là
 * một giá trị trong danh sách cố định - không lộ client, scope hay dữ liệu tài khoản nào.
 */
export async function interactionHint(req: Request, res: Response): Promise<IdpHint | null> {
  if (!provider) return null
  const i = await provider.interactionDetails(withOidcCookie(req), res)
  const hint = String(i.params.idp_hint || '')
  return (IDP_HINTS as readonly string[]).includes(hint) ? (hint as IdpHint) : null
}

/**
 * Hoàn tất interaction cho `userId` (đã xác thực ở BFF, tra lại ở service). Một lượt
 * làm cả login + consent: người dùng đã đăng nhập tsudev.com và bấm "Cho phép" trên
 * trang đồng ý - không hỏi lại mật khẩu (SSO là mục đích của D1).
 */
export async function interactionFinish(
  req: Request,
  res: Response,
  userId: string,
  allow: boolean
): Promise<string | null> {
  const base = providerForHost(req.get('x-forwarded-host'))
  if (!base) return null
  const r = withOidcCookie(req)
  const i = await base.interactionDetails(r, res)
  // Hoàn tất bằng ĐÚNG instance đã mở interaction (kho dùng chung nên instance nào cũng đọc được, nhưng kết quả
  // thuộc về issuer của luồng).
  const p = providers.get(hostOf(issuerOfInteraction(i))) || base
  if (!allow) {
    return p.interactionResult(r, res, {
      error: 'access_denied',
      error_description: 'Người dùng từ chối',
    })
  }
  const clientId = String(i.params.client_id || '')
  const grant = new p.Grant({ accountId: userId, clientId })
  const requested = String(i.params.scope || '')
    .split(' ')
    .filter(Boolean)
  const meta = await clientMetadata(clientId)
  const allowed = new Set(String(meta?.scope || 'openid').split(' '))
  grant.addOIDCScope(requested.filter((s) => allowed.has(s)).join(' '))
  const grantId = await grant.save()
  return p.interactionResult(
    r,
    res,
    { login: { accountId: userId }, consent: { grantId } },
    { mergeWithLastSubmission: false }
  )
}

require('source-map-support').install()
require('dotenv').config({ quiet: true })
// npm workspace đặt cwd ở thư mục service, nơi không có .env - nạp thêm .env ở
// gốc repo. Giống ba service kia.
if (!process.env.DATABASE_URL) {
  require('dotenv').config({ quiet: true, path: require('path').join(__dirname, '../../../.env') })
}
try {
  require('../../../packages/observability/initSentry').initServer({ service: 'auth-service' })
} catch (e) {
  /* observability là tuỳ chọn */
}
import { appVersionGate } from './appVersionGate'
import express from 'express'
import type { ErrorRequestHandler, Request, RequestHandler, Response } from 'express'

import { prisma } from '@tsumind/db'
import type { Prisma } from '@prisma/client'
import {
  createAuthMiddleware,
  edgeGuard,
  isReadMethod,
  hasConfirmedTotp,
  internalTokenMatches,
  issueStepUp,
  lookupUser,
  requireSecondFactor,
  requireConsole,
  requireStepUp,
  stepUpSecret,
} from '@tsumind/auth'
import { hasAtLeastRole, parsePaging, pageMeta, ROLES } from '@tsumind/types'
import { findEmailOwnerId } from './emailCanon'
import type { Role } from '@tsumind/types'
import { createRateLimit, identityKey, largePageRateLimit } from '@tsumind/ratelimit'
import { postgresRateLimitStore } from './rateLimitStore'
import { idUrl } from './siteUrls'
import {
  initOidc,
  interactionDetails,
  interactionFinish,
  interactionHint,
  interactionSummary,
  oidcHandler,
} from './oidc'
import { accountStatus, STATUS_SELECT } from './accountStatus'
import {
  assertTurnstileConfig,
  LOGIN_TURNSTILE_AFTER,
  turnstileBlocks,
  verifyTurnstile,
} from './turnstile'
import { createHash, randomInt } from 'crypto'

import {
  checkPasswordPolicy,
  hashPassword,
  verifyPassword,
  burnTiming,
  breachStamp,
  checkPasswordBreach,
} from './password'
import {
  issueToken,
  consumeToken,
  consumeEmailChange,
  constantTimeEqual,
  issueVerifyCode,
  checkVerifyCode,
  MAX_CODE_ATTEMPTS,
} from './tokens'
import * as cfMail from './cloudflareEmail'
import { loginOptions, loginVerify, registerOptions, registerVerify, rp } from './passkey'
import * as xd from './crossDevice'
import {
  decryptSecret,
  encryptSecret,
  generateBackupCodes,
  generateSecret,
  otpauthUri,
  verifyTotp,
} from './totp'
import { deviceLabel, shouldAlertNewDevice } from './device'
import { entitlementRouter } from './entitlementRoutes'
import { xdAppRouter } from './xdAppRoutes'
import { proReminderRouter } from './proReminders'
import { payAdminRouter, payRouter } from './paymentRoutes'
import {
  sendMail,
  verifyEmailHtml,
  verifyCodeHtml,
  resetPasswordHtml,
  changeEmailHtml,
  emailChangedNoticeHtml,
  securityAlertHtml,
} from './mailer'
import {
  accountIsLocked,
  callerIp,
  ipFailures,
  ipIsThrottled,
  callerCountry,
  noteAccountFailure,
  noteAccountSuccess,
  pruneAttempts,
  recordAttempt,
} from './throttle'

export const app = express()
// CP1: khoá origin `X-Tsu-Edge` - ĐẦU TIÊN, trước cổng phiên bản và OIDC (xem @tsumind/auth edge.ts).
app.use(edgeGuard())
// P4 OIDC: gắn TRƯỚC bộ parse body - provider (Koa) tự đọc thân request ở token
// endpoint; express.json đọc trước là provider nhận luồng rỗng. Ngoài `/api` nên
// không qua cổng INTERNAL_API_TOKEN: đây là giao thức công khai cho site con.
// INT1-b: cổng `X-Tsu-App` (400/426) cho userinfo - app gọi nó sau đăng nhập. Gắn TRƯỚC provider.
app.use('/oidc/me', appVersionGate)
app.use('/oidc', oidcHandler)
app.use(express.json({ limit: '64kb' }))
app.disable('x-powered-by')

// Header bảo mật, giống ba service kia (xem commit 74c496a).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  next()
})

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'auth-service' }))

// PRO-B (ADR-0002): máy chủ quyền lợi - công khai cho app/máy chủ RP, NGOÀI `/api` (như
// `/oidc`), mỗi route tự xác thực bằng access token OIDC hoặc private_key_jwt.
// PRO2 2.4: thư nhắc gia hạn - `/run` cho cron (tự kiểm INTERNAL_API_TOKEN), `/unsubscribe`
// công khai (HMAC trong link). Gắn TRƯỚC `/ent` để không bị giới hạn tần suất của quyền lợi.
app.use('/ent/reminders', proReminderRouter)
// INT1-b: cổng `X-Tsu-App` (400/426) cho MỌI route app gọi dưới `/ent` - SAU `/ent/reminders`
// (cron, không phải app), TRƯỚC mọi router khác của `/ent`. `test/appVersionGate.test.ts` canh thứ tự.
app.use('/ent', appVersionGate)
// QR2b: vai xác nhận QR trong app (access token OIDC scope `tsudev.xd`) - giới hạn tần suất riêng, gắn TRƯỚC `/ent`.
app.use('/ent/xd', xdAppRouter)
app.use('/ent', entitlementRouter)

// ---------------------------------------------------------------------------
// Cổng nội bộ
//
// Ở đây KHÔNG có endpoint công khai nào. Mọi route đều do
// BFF của Next gọi, không bao giờ do trình duyệt gọi thẳng. Nếu một ngày nào đó
// cần một route công khai thì nó phải được cân nhắc riêng, không phải mặc định.
// ---------------------------------------------------------------------------
const INTERNAL_TOKEN = process.env.INTERNAL_API_TOKEN || ''
app.use('/api', (req, res, next) => {
  if (!INTERNAL_TOKEN) return next()
  if (internalTokenMatches(req, INTERNAL_TOKEN)) return next()
  return res.status(401).json({ error: 'Thiếu hoặc sai x-internal-token' })
})

// ---------------------------------------------------------------------------
// Giới hạn tần suất CHUNG cho mọi route identity (sau cổng token).
//
// Trước đây chỉ đường đăng nhập/quên mật khẩu có throttle (DB, theo IP). Mọi
// route khác - đăng ký, đặt lại mật khẩu, đổi mật khẩu, xác nhận TOTP, xác nhận
// mã email - không có giới hạn nào: một phiên đăng nhập bị chiếm (hoặc một vòng
// lặp lỗi) gọi được không đếm xuể.
//
// Khoá: request CÓ danh tính ⇒ theo tài khoản (`sub` của khẳng định, identityKey);
// không có ⇒ theo IP mà BFF đặt vào X-Forwarded-For (lấy từ CF-Connecting-IP,
// tin được vì đã qua cổng token). Bộ đếm trong bộ nhớ - một tiến trình, xem
// @tsumind/ratelimit.
// ---------------------------------------------------------------------------
const identityKeyOrIp = (req: Request): string =>
  typeof req.headers.authorization === 'string'
    ? identityKey(req)
    : `ip:${callerIp(req.headers as Record<string, unknown>, req.ip || '0.0.0.0')}`

app.use(
  '/api/identity',
  createRateLimit({
    name: 'identity-chung',
    windowMs: 60_000,
    max: Number(process.env.RATE_LIMIT_IDENTITY_MAX) || 120,
    keyOf: identityKeyOrIp,
  })
)

// Tầng CHẶT cho những route mà kẻ tấn công thắng bằng cách THỬ NHIỀU LẦN: mã 6
// số (TOTP, mã email), mật khẩu hiện tại khi đổi mật khẩu, token đặt lại/xác
// minh, và đăng ký (chống tạo tài khoản hàng loạt). 10 lượt/phút/khoá: người
// thật gõ sai vài lần không chạm tới, máy dò 10^6 mã thì cần hơn 69 ngày.
const SENSITIVE = [
  '/api/identity/register',
  '/api/identity/verify-email',
  '/api/identity/reset-password',
  '/api/identity/revoke-sessions',
  '/api/identity/confirm-email-change',
  '/api/identity/password/change',
  '/api/identity/totp/confirm',
  '/api/identity/totp/disable',
  '/api/identity/totp/backup-codes',
  '/api/identity/passkey/delete',
  '/api/identity/oauth/unlink',
  '/api/identity/oauth/link-check',
  '/api/identity/step-up',
  '/api/identity/verify/code/confirm',
  '/api/identity/verify/code/send',
  '/api/identity/verify/resend',
  '/api/identity/email/change',
  // Đăng nhập QR (CROSS_DEVICE_LOGIN mục 5): tạo phiên, quét, nhận, gõ mã khớp.
  '/api/identity/xd/create-pull',
  '/api/identity/xd/create-push',
  '/api/identity/xd/claim',
  '/api/identity/xd/scan',
  '/api/identity/xd/verify',
  '/api/identity/xd/redeem',
]
app.use(
  SENSITIVE,
  createRateLimit({
    name: 'identity-nhay-cam',
    windowMs: 60_000,
    max: Number(process.env.RATE_LIMIT_SENSITIVE_MAX) || 10,
    keyOf: identityKeyOrIp,
    // LƯU BỀN (G9/D8): đây là tầng kẻ tấn công thắng bằng số lần thử - khởi động
    // lại tiến trình không được phép trả lại cho chúng 10 lượt mới. Tầng chung ở
    // trên vẫn ở RAM: nó đếm MỌI request, ghi DB cho từng cái là thành nguồn tải.
    store: process.env.RATE_LIMIT_STORE === 'memory' ? undefined : postgresRateLimitStore,
  })
)

const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next)
  }

const str = (v: unknown, max = 400): string => (typeof v === 'string' ? v.slice(0, max) : '')

/**
 * P1.3 - step-up cho thao tác đổi "chìa khoá" của chính tài khoản (đổi email, đổi
 * mật khẩu, tắt TOTP, xoá passkey, tạo lại mã dự phòng).
 *
 * CHỈ đòi khi tài khoản ĐÃ có TOTP xác nhận. Lý do (chốt 14/11/2026): token step-up
 * chỉ phát được bằng mã TOTP (POST /step-up), nên đòi nó ở tài khoản chưa có TOTP
 * là khoá họ khỏi chính việc đổi mật khẩu. Tài khoản chưa có TOTP vẫn bị đòi MẬT
 * KHẨU HIỆN TẠI ở từng route - kẻ cầm cookie phiên bị đánh cắp không qua được.
 * Tài khoản có TOTP thì thêm một lớp: cookie + mật khẩu lộ vẫn chưa đủ.
 *
 * Lỗi DB khi tra TOTP ⇒ 503, FAIL CLOSED.
 */
async function stepUpIfTotp(
  req: Request,
  res: Response,
  user: { id: string; sessionVersion: number }
): Promise<boolean> {
  let has: boolean
  try {
    has = await hasConfirmedTotp(user.id)
  } catch (e) {
    console.error('[auth] stepUpIfTotp lỗi:', e instanceof Error ? e.message : e)
    res.status(503).json({ error: 'Không kiểm tra được xác thực hai lớp' })
    return false
  }
  return has ? requireStepUp(req, res, user) : true
}

/** IP người gọi cho siteverify (BFF đặt X-Forwarded-For từ CF-Connecting-IP). */
const turnstileIp = (req: Request): string | null =>
  callerIp(req.headers as Record<string, unknown>, req.ip || '') || null

/** P1.7: kiểm token Turnstile ở `req.body.turnstileToken`. Đã ghi 400 khi chặn. */
async function passTurnstile(req: Request, res: Response): Promise<boolean> {
  const r = await verifyTurnstile(req.body?.turnstileToken, turnstileIp(req))
  if (!turnstileBlocks(r)) return true
  res.status(400).json({ error: 'turnstile_failed' })
  return false
}

/** Tên đăng nhập: chữ, số, gạch dưới, gạch ngang, chấm. Không phân biệt hoa thường. */
const USERNAME_RE = /^[a-z0-9](?:[a-z0-9._-]{1,30})[a-z0-9]$/
/** Kiểm email ở mức "có đúng một @ và hai bên không rỗng" - phần còn lại do việc gửi thư tự chứng minh. */
const EMAIL_RE = /^[^\s@]+@[^\s@.]+\.[^\s@]+$/

// ---------------------------------------------------------------------------
// Đăng ký
// ---------------------------------------------------------------------------
app.post(
  '/api/identity/register',
  asyncHandler(async (req, res) => {
    if (!(await passTurnstile(req, res))) return
    const username = str(req.body?.username, 40).trim().toLowerCase()
    const email = str(req.body?.email, 200).trim().toLowerCase()
    const password = str(req.body?.password, 400)
    const displayName = str(req.body?.displayName, 80).trim() || username

    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({ error: 'invalid_username' })
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'invalid_email' })
    }
    const pwProblem = checkPasswordPolicy(password)
    if (pwProblem) return res.status(400).json({ error: 'weak_password', detail: pwProblem })
    const breach = await checkPasswordBreach(password)
    if (breach) return res.status(400).json({ error: 'weak_password', detail: 'breached' })

    // Tên đăng nhập bị chiếm thì PHẢI nói thẳng - người dùng cần chọn tên khác,
    // và tên đăng nhập vốn công khai trên site nên không có gì để giấu.
    const takenName = await prisma.user.findUnique({ where: { username }, select: { id: true } })
    if (takenName) return res.status(409).json({ error: 'username_taken' })

    // Email trùng thì NGƯỢC LẠI: trả về như thể đã tạo xong. Nói "email này đã
    // đăng ký" biến form đăng ký thành công cụ dò xem ai có tài khoản ở đây.
    // Người sở hữu thật vẫn biết chuyện gì xảy ra - họ nhận được thư báo.
    // ACC1: trùng theo dạng chuẩn hoá Gmail (bỏ dấu chấm/`+nhãn`) cũng là trùng - cùng một
    // hộp thư. Thư vẫn gửi tới đúng địa chỉ người vừa nhập (chính hộp thư đó).
    const existing = await findEmailOwnerId(email)
    if (existing) {
      const link = `${idUrl()}/login`
      await sendMail(
        email,
        'Có người thử đăng ký bằng email của bạn',
        `<p>Địa chỉ này đã có tài khoản TsuMIND. Nếu bạn vừa thử đăng ký, hãy <a href="${link}">đăng nhập</a> hoặc dùng chức năng quên mật khẩu.</p>`,
        'register_duplicate_email'
      )
      return res.status(201).json({ ok: true })
    }

    const user = await prisma.user.create({
      data: {
        username,
        email,
        displayName,
        passwordHash: await hashPassword(password),
        ...breachStamp(breach),
        role: 'MEMBER',
      },
      select: { id: true, displayName: true },
    })

    const token = await issueToken(user.id, 'EMAIL_VERIFY')
    await sendMail(
      email,
      'Xác minh email cho tài khoản TsuMIND',
      verifyEmailHtml(user.displayName || username, `${idUrl()}/verify-email?token=${token.raw}`),
      'verify_email'
    )
    logSecurity(user.id, 'account_created', req)
    return res.status(201).json({ ok: true })
  })
)

// ---------------------------------------------------------------------------
// Kiểm thông tin đăng nhập - do NextAuth authorize() gọi
//
// Đây là service DUY NHẤT đọc User.passwordHash. `apps/frontend-main` chạy trên
// Cloudflare Workers: nó không có kết nối Postgres và không nạp được native
// module, nên việc kiểm mật khẩu KHÔNG THỂ nằm ở đó. Ràng buộc hạ tầng ấy tình
// cờ trùng với ranh giới bảo mật đúng đắn.
// ---------------------------------------------------------------------------
app.post(
  '/api/identity/verify-credentials',
  asyncHandler(async (req, res) => {
    const identifier = str(req.body?.identifier, 200).trim().toLowerCase()
    const password = str(req.body?.password, 400)
    const ip = callerIp(req.headers as Record<string, unknown>, req.ip || '0.0.0.0')

    if (!identifier || !password) return res.status(400).json({ error: 'invalid_credentials' })

    if (await ipIsThrottled(ip)) {
      return res.status(429).json({ error: 'rate_limited' })
    }

    const user = await prisma.user.findFirst({
      where: { OR: [{ username: identifier }, { email: identifier }] },
    })

    // P1.7: sau LOGIN_TURNSTILE_AFTER lần sai liên tiếp của tài khoản, HOẶC của IP
    // trong cửa sổ throttle, phải qua Turnstile. Tính cả IP để tên đăng nhập
    // KHÔNG tồn tại cũng bị đòi - nếu không thì "có đòi Turnstile hay không" là
    // một kênh dò tài khoản. Khi Turnstile chưa cấu hình, verifyTurnstile bỏ qua.
    if (
      (user?.failedLoginCount ?? 0) >= LOGIN_TURNSTILE_AFTER ||
      (await ipFailures(ip)) >= LOGIN_TURNSTILE_AFTER
    ) {
      const t = await verifyTurnstile(req.body?.turnstileToken, turnstileIp(req))
      if (turnstileBlocks(t)) {
        await burnTiming(password)
        return res.status(401).json({ error: 'turnstile_required' })
      }
    }

    // Không có tài khoản: vẫn đốt thời gian bằng một lần verify thật. Trả lời
    // trong 1ms ở nhánh này và ~50ms ở nhánh kia là một kênh liệt kê tài khoản.
    if (!user || !user.passwordHash) {
      await burnTiming(password)
      await recordAttempt(ip, false)
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    const ok = await verifyPassword(user.passwordHash, password)

    if (!ok) {
      await recordAttempt(ip, false)
      await noteAccountFailure(user.id)
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    // Mật khẩu ĐÚNG nhưng tài khoản đang bị khoá tạm. Chỉ tới nhánh này mới nói
    // ra chuyện khoá - người đang đứng đây đã chứng minh họ biết mật khẩu, nên
    // câu trả lời không tiết lộ gì cho người ngoài.
    if (accountIsLocked(user)) {
      await recordAttempt(ip, false)
      return res
        .status(423)
        .json({ error: 'account_locked', until: user.lockedUntil?.toISOString() })
    }

    // --- Bước hai: TOTP -----------------------------------------------------
    //
    // Chỉ tính khi người dùng ĐÃ XÁC NHẬN (confirmedAt khác null). Một bí mật đã
    // tạo nhưng chưa xác nhận nghĩa là họ mới quét mã QR rồi bỏ dở - coi đó là
    // đã bật 2FA sẽ khoá chính họ ra khỏi tài khoản.
    const totp = await prisma.totpCredential.findUnique({ where: { userId: user.id } })
    if (totp?.confirmedAt) {
      const supplied = str(req.body?.totp, 32).trim()
      if (!supplied) {
        // Mật khẩu đã đúng, nên nói ra rằng cần bước hai là an toàn: người gọi
        // đã tự chứng minh. KHÔNG ghi nhận là đăng nhập thành công ở đây.
        return res.status(401).json({ error: 'totp_required' })
      }
      const secret = totp.secretEnc ? decryptSecret(totp.secretEnc) : null
      const okTotp = secret ? verifyTotp(secret, supplied) : false
      const okBackup = okTotp ? false : await consumeBackupCode(user.id, supplied)
      if (!okTotp && !okBackup) {
        await recordAttempt(ip, false)
        await noteAccountFailure(user.id)
        return res.status(401).json({ error: 'totp_invalid' })
      }
    }

    // Vòng đời tài khoản: hẹn-xoá quá hạn ⇒ purge + từ chối; còn hạn / vô hiệu
    // hoá ⇒ khôi phục rồi cho vào. Xử lý TRƯỚC khi coi là đăng nhập thành công.
    const lifecycle = await handleLifecycleOnLogin(user, req)
    if (lifecycle === 'purged') {
      await recordAttempt(ip, false)
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    await recordAttempt(ip, true)
    await recordLogin(user, req, 'password')
    recheckBreachOnLogin(user, password)
    pruneAttempts().catch(() => {
      /* dọn rác hỏng không được làm hỏng đăng nhập */
    })

    return res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      sessionVersion: user.sessionVersion,
      emailVerified: !!user.emailVerifiedAt,
    })
  })
)

// ---------------------------------------------------------------------------
// Xác minh email
// ---------------------------------------------------------------------------
app.post(
  '/api/identity/verify-email',
  asyncHandler(async (req, res) => {
    const userId = await consumeToken(str(req.body?.token, 200), 'EMAIL_VERIFY')
    if (!userId) return res.status(400).json({ error: 'invalid_token' })
    await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } })
    logSecurity(userId, 'email_verified', req)
    return res.json({ ok: true })
  })
)

// ---------------------------------------------------------------------------
// Liên kết đăng nhập bên thứ ba (OAuth: GitHub, Google)
//
// GỌI TỪ NextAuth phía server (không phải trình duyệt): sau khi bên thứ ba xác
// thực xong, BFF gửi {provider, providerAccountId, email, name} xuống đây để tìm
// hoặc TẠO User tsudev tương ứng và trả về danh tính CHÍNH TẮC (username/role/
// sessionVersion). Không có bước này thì phiên OAuth không có vai trò, và không
// tài khoản nào được ghi vào DB.
//
// Bất biến:
//  - Khoá liên kết là (provider, providerAccountId), KHÔNG phải email. Email của
//    bên thứ ba đổi được và tin nó là đường chiếm tài khoản (xem OAuthAccount).
//  - Email đã thuộc user khác mà CHƯA liên kết ⇒ TỪ CHỐI (email_taken), không tự
//    gộp. Người dùng phải đăng nhập bằng cách cũ rồi liên kết (bề mặt liên kết
//    trong cài đặt là việc sau).
//  - Không có email ⇒ từ chối: User.email bắt buộc + duy nhất.
// ---------------------------------------------------------------------------

/** Hình dạng danh tính chính tắc trả cho BFF. KHÔNG lộ passwordHash. */
const oauthPublicUser = (u: {
  id: string
  username: string
  email: string
  role: string
  sessionVersion: number
}) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  role: u.role,
  sessionVersion: u.sessionVersion,
})

/** Sinh username hợp lệ, duy nhất, từ một gốc (local-part email hoặc tên). */
async function generateUsername(base: string): Promise<string> {
  let slug = base
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 24)
  if (slug.length < 2) slug = `user${slug}`
  let candidate = slug
  for (let i = 0; i < 50; i++) {
    const taken = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    })
    if (!taken) return candidate
    candidate = `${slug}${randomInt(1000, 10000)}`
  }
  return `${slug}${Date.now().toString(36)}`
}

const OAUTH_PROVIDERS = new Set(['github', 'google'])

app.post(
  '/api/identity/oauth/upsert',
  asyncHandler(async (req, res) => {
    const provider = str(req.body?.provider, 20)
    const providerAccountId = str(req.body?.providerAccountId, 200)
    if (!OAUTH_PROVIDERS.has(provider) || !providerAccountId) {
      return res.status(400).json({ error: 'invalid_request' })
    }
    const email = str(req.body?.email, 200).trim().toLowerCase()
    const name = str(req.body?.name, 200)
    const emailVerified = req.body?.emailVerified === true

    // 1. Đã liên kết trước đó ⇒ trả đúng user.
    const linked = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId } },
      include: { user: true },
    })
    if (linked) {
      // Đây LÀ một lần đăng nhập, không phải một lần tra cứu. Callback `signIn`
      // của next-auth chỉ chạy một lần cho mỗi lần đăng nhập (làm mới token đi
      // qua callback `jwt`), nên ghi ở đây không sinh ra lũ sự kiện - đã kiểm.
      await recordLogin(linked.user, req, `oauth:${provider}`)
      return res.json(oauthPublicUser(linked.user))
    }

    // 2. Chưa liên kết: cần email hợp lệ để tạo tài khoản.
    if (!EMAIL_RE.test(email)) return res.status(409).json({ error: 'oauth_no_email' })

    // 3. Email đã thuộc một tài khoản sẵn có.
    //
    // ACC1: email KHÁC chuỗi nhưng CÙNG hộp Gmail (dấu chấm, `+nhãn`) ⇒ từ chối, không tạo
    // tài khoản thứ hai trên cùng hộp thư, cũng không tự liên kết (chuỗi khác nhau thì người
    // dùng không thể biết mình đang gắn vào tài khoản nào).
    const sameBox = await findEmailOwnerId(email)
    if (sameBox && !sameBox.exact) return res.status(409).json({ error: 'email_taken' })
    const emailOwner = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        role: true,
        sessionVersion: true,
      },
    })
    if (emailOwner) {
      // Bên thứ ba ĐÃ XÁC MINH người này kiểm soát hộp thư ⇒ TỰ LIÊN KẾT provider
      // mới vào tài khoản sẵn có. An toàn ngang đường đặt-lại-mật-khẩu (cũng chỉ
      // cần kiểm soát hộp thư), và là thứ khiến MỘT người dùng được cả Google lẫn
      // GitHub cùng một email. Đây KHÔNG vi phạm "email không phải KHOÁ": khoá tra
      // cứu vẫn là (provider, providerAccountId); email chỉ dùng để nhận ra chủ ở
      // lần liên kết đầu, và chỉ khi đã xác minh.
      //
      // CHƯA xác minh ⇒ vẫn từ chối: một tài khoản bên thứ ba khai email của người
      // khác mà chưa chứng minh kiểm soát nó là đúng đường chiếm tài khoản.
      if (!emailVerified) return res.status(409).json({ error: 'email_taken' })
      // ACC1: KHÔNG tự liên kết vào tài khoản "đáng giá" - vai trò từ AUTHOR trở lên, hoặc đã
      // bật TOTP/passkey. Với các tài khoản đó, "kiểm soát hộp thư" là ít hơn hẳn thứ họ đã
      // dựng để vào (2FA), và một lối vào mới gắn im lặng sẽ đi vòng qua chính lớp đó. Chủ tài
      // khoản liên kết qua /settings/security (đã đăng nhập + step-up). Lỗi DB ⇒ ném, 500.
      const [hasTotp, passkeys] = await Promise.all([
        hasConfirmedTotp(emailOwner.id),
        prisma.webAuthnCredential.count({ where: { userId: emailOwner.id } }),
      ])
      if (hasAtLeastRole(emailOwner.role, 'AUTHOR') || hasTotp || passkeys > 0) {
        await logSecurity(emailOwner.id, 'oauth_autolink_blocked', req, { note: provider })
        sendAlert(
          {
            email: emailOwner.email,
            displayName: emailOwner.displayName,
            username: emailOwner.username,
          },
          'Có người thử đăng nhập bằng tài khoản bên thứ ba chưa liên kết',
          `Nhà cung cấp: ${provider}. Lối vào này KHÔNG được gắn vào tài khoản của bạn. Nếu là bạn, hãy đăng nhập rồi liên kết ở Cài đặt > Bảo mật.`
        )
        return res.status(409).json({ error: 'oauth_link_required' })
      }
      try {
        await prisma.oAuthAccount.create({
          data: { provider, providerAccountId, userId: emailOwner.id },
        })
      } catch (e) {
        // Đua: một request khác vừa liên kết đúng cặp này. Coi như đã liên kết.
        if ((e as { code?: string })?.code !== 'P2002') throw e
      }
      logSecurity(emailOwner.id, 'oauth_linked', req, { note: provider })
      // Liên kết XONG là người đó đăng nhập luôn - ba nhánh của endpoint này đều
      // kết thúc bằng một phiên, nên cả ba đều phải ghi dấu vết. Bỏ sót một
      // nhánh là lại tạo ra đúng cái lỗ vừa vá.
      await recordLogin(emailOwner, req, `oauth:${provider}`)
      return res.json(oauthPublicUser(emailOwner))
    }

    // 4. Tạo user + bản ghi liên kết trong một thao tác.
    //
    //    ⚠️ `emailVerifiedAt` CỐ Ý để NULL, kể cả khi bên thứ ba khai
    //    `emailVerified: true` (26/08/2026). Trước đó ta tin thẳng cờ đó và
    //    đánh dấu đã xác minh ngay lúc đăng nhập lần đầu.
    //
    //    Vì sao bỏ: cờ đó nói rằng NHÀ CUNG CẤP tin địa chỉ đó, không nói rằng
    //    người vừa đăng nhập đọc được hộp thư đó NGAY BÂY GIỜ - và "đọc được
    //    hộp thư ngay bây giờ" mới là thứ mọi đường khôi phục tài khoản dựa
    //    vào. Nay ai cũng đi qua cùng một cửa: bấm "Xác minh tài khoản" ở
    //    /settings/profile, nhận mã, gõ lại mã.
    //
    //    Không phải hàng rào chặn: `emailUsable()` cho ân hạn 7 ngày kể từ lúc
    //    tạo tài khoản, nên người mới đăng nhập vẫn dùng được site ngay.
    const username = await generateUsername(email.split('@')[0] || name || provider)
    try {
      const user = await prisma.user.create({
        data: {
          username,
          email,
          displayName: name || username,
          role: 'MEMBER',
          emailVerifiedAt: null,
          oauthAccounts: { create: { provider, providerAccountId } },
        },
      })
      logSecurity(user.id, 'account_created', req, { note: `oauth:${provider}` })
      await recordLogin(user, req, `oauth:${provider}`)
      return res.json(oauthPublicUser(user))
    } catch (e) {
      // Hai first-login song song cùng một tài khoản bên thứ ba: ràng buộc
      // @@unique([provider, providerAccountId]) để một cái thắng. Cái thua tra
      // lại và trả về user đã tạo, thay vì nổ 500.
      if ((e as { code?: string })?.code === 'P2002') {
        const again = await prisma.oAuthAccount.findUnique({
          where: { provider_providerAccountId: { provider, providerAccountId } },
          include: { user: true },
        })
        if (again) {
          await recordLogin(again.user, req, `oauth:${provider}`)
          return res.json(oauthPublicUser(again.user))
        }
      }
      throw e
    }
  })
)

// ---------------------------------------------------------------------------
// Quên / đặt lại mật khẩu
// ---------------------------------------------------------------------------
/**
 * P1.5 - công khai: "Không phải tôi" từ thư cảnh báo thiết bị mới. Token
 * SESSION_REVOKE dùng một lần ⇒ `sessionVersion++` (mọi phiên, kể cả của kẻ vừa
 * đăng nhập, mất hiệu lực). Không cần phiên: người bấm có thể đang ở máy khác.
 * Không lộ gì: token sai/hết hạn/đã dùng đều ra cùng một 400.
 */
app.post(
  '/api/identity/revoke-sessions',
  asyncHandler(async (req, res) => {
    const userId = await consumeToken(str(req.body?.token, 200), 'SESSION_REVOKE')
    if (!userId) return res.status(400).json({ error: 'invalid_token' })
    await prisma.user.update({ where: { id: userId }, data: { sessionVersion: { increment: 1 } } })
    logSecurity(userId, 'sessions_revoked', req, {
      note: 'nút "Không phải tôi" trong thư cảnh báo',
    })
    return res.json({ ok: true })
  })
)

app.post(
  '/api/identity/request-password-reset',
  asyncHandler(async (req, res) => {
    const email = str(req.body?.email, 200).trim().toLowerCase()
    const ip = callerIp(req.headers as Record<string, unknown>, req.ip || '0.0.0.0')

    // Phản hồi GIỐNG NHAU dù email có tồn tại hay không, kể cả khi bị chặn tần
    // suất. Đây là điểm dò tài khoản kinh điển.
    const generic = { ok: true }
    // Turnstile TRƯỚC mọi thứ: token sai ⇒ 400 ở MỌI email, nên không lộ tồn tại.
    if (!(await passTurnstile(req, res))) return
    if (await ipIsThrottled(ip)) return res.json(generic)
    await recordAttempt(ip, false)

    if (!EMAIL_RE.test(email)) return res.json(generic)
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return res.json(generic)

    const token = await issueToken(user.id, 'PASSWORD_RESET')
    await sendMail(
      email,
      'Đặt lại mật khẩu TsuMIND',
      resetPasswordHtml(
        user.displayName || user.username,
        `${idUrl()}/reset-password?token=${token.raw}`
      ),
      'password_reset'
    )
    return res.json(generic)
  })
)

app.post(
  '/api/identity/reset-password',
  asyncHandler(async (req, res) => {
    const password = str(req.body?.password, 400)
    const pwProblem = checkPasswordPolicy(password)
    if (pwProblem) return res.status(400).json({ error: 'weak_password', detail: pwProblem })
    const breach = await checkPasswordBreach(password)
    if (breach) return res.status(400).json({ error: 'weak_password', detail: 'breached' })

    const userId = await consumeToken(str(req.body?.token, 200), 'PASSWORD_RESET')
    if (!userId) return res.status(400).json({ error: 'invalid_token' })

    // sessionVersion tăng lên: đặt lại mật khẩu PHẢI đá mọi phiên đang mở ra.
    // Nếu tài khoản bị chiếm thì kẻ chiếm đang giữ một phiên hợp lệ, và đổi mật
    // khẩu mà không thu hồi phiên thì không lấy lại được gì.
    //
    // Mở khoá luôn: người vừa chứng minh quyền kiểm soát hộp thư không nên bị
    // giữ ngoài cửa bởi bộ đếm mà chính kẻ tấn công đã làm tăng.
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: await hashPassword(password),
        ...breachStamp(breach),
        sessionVersion: { increment: 1 },
        failedLoginCount: 0,
        lockedUntil: null,
        // Đặt lại mật khẩu qua email CHỨNG MINH quyền kiểm soát địa chỉ đó, nên
        // nó cũng xác minh luôn email nếu trước đó chưa xác minh.
        emailVerifiedAt: new Date(),
      },
    })
    logSecurity(userId, 'password_reset', req)
    return res.json({ ok: true })
  })
)

/**
 * Đổi một mã dự phòng lấy quyền đi tiếp, và ĐÁNH DẤU ĐÃ DÙNG.
 *
 * `updateMany` có điều kiện `usedAt: null` là thứ làm cho "một lần" là thật:
 * hai request đến cùng lúc thì chỉ một cái đếm được 1 dòng đã đổi.
 *
 * Mã lưu dưới dạng SHA-256 - không phải Argon2id, và đó là đúng: mã do CSPRNG
 * sinh, entropy cao, không có gì để dò.
 */
async function consumeBackupCode(userId: string, supplied: string): Promise<boolean> {
  const normalized = supplied.toUpperCase().replace(/[\s-]/g, '')
  if (!/^[A-Z2-7]{10}$/.test(normalized)) return false
  const codeHash = createHash('sha256').update(normalized).digest('hex')
  const rows = await prisma.backupCode.findMany({ where: { userId, usedAt: null } })
  const match = rows.find((r) => constantTimeEqual(r.codeHash, codeHash))
  if (!match) return false
  const claimed = await prisma.backupCode.updateMany({
    where: { id: match.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  return claimed.count === 1
}

// ---------------------------------------------------------------------------
// Xác nhận đổi email
//
// CÔNG KHAI như verify-email: người bấm liên kết đang chứng minh quyền kiểm soát
// địa chỉ MỚI, và token trong liên kết là bằng chứng đó - không cần phiên. Yêu
// cầu đổi (đòi mật khẩu) nằm ở /api/identity/email/change bên dưới, có xác thực.
// ---------------------------------------------------------------------------
app.post(
  '/api/identity/confirm-email-change',
  asyncHandler(async (req, res) => {
    const outcome = await consumeEmailChange(str(req.body?.token, 200))
    if (!outcome) return res.status(400).json({ error: 'invalid_token' })
    const { userId, newEmail } = outcome

    // Địa chỉ mới có thể đã bị người khác đăng ký trong khoảng giữa lúc yêu cầu
    // và lúc xác nhận. `email` là @unique nên update sẽ ném; bắt trước để trả lỗi
    // sạch thay vì 500.
    const taken = await prisma.user.findUnique({
      where: { email: newEmail },
      select: { id: true },
    })
    if (taken && taken.id !== userId) return res.status(409).json({ error: 'email_taken' })

    const before = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, username: true, displayName: true },
    })
    if (!before) return res.status(400).json({ error: 'invalid_token' })

    // Đổi email = đổi danh tính đăng nhập ⇒ tăng sessionVersion để đá mọi phiên
    // cũ ra, cùng lý do với đặt lại mật khẩu.
    await prisma.user.update({
      where: { id: userId },
      data: { email: newEmail, emailVerifiedAt: new Date(), sessionVersion: { increment: 1 } },
    })
    logSecurity(userId, 'email_changed', req, { note: `${before.email} → ${newEmail}` })

    // Báo địa chỉ CŨ: nếu tài khoản bị chiếm thì chủ thật vẫn nhận được ở hộp thư
    // cũ và biết đường lấy lại.
    await sendMail(
      before.email,
      'Email tài khoản TsuMIND vừa được đổi',
      emailChangedNoticeHtml(before.displayName || before.username, newEmail),
      'email_changed_notice'
    )
    return res.json({ ok: true })
  })
)

// ---------------------------------------------------------------------------
// Quản lý 2FA - cần đăng nhập
//
// Gắn xác thực theo NHÁNH: mọi thứ dưới /api/identity/totp đòi khẳng định danh
// tính của BFF. Các route phía trên (đăng ký, quên mật khẩu) cố ý công khai vì
// người gọi chúng chưa có danh tính nào.
// ---------------------------------------------------------------------------
// Tạm khoá (LG3, AUTH_AND_ACCOUNT 9.2 + 10): service này dùng POST cho cả việc ĐỌC (hộp
// thư danh tính không đặt dữ liệu vào URL), nên nhóm "vẫn dùng được khi bị tạm khoá" phải
// liệt kê tường minh. Ngoài danh sách = 403 `account_suspended`. Gồm: xem hồ sơ/thiết bị/
// nhật ký của mình, làm mới phiên, đăng xuất mọi thiết bị (tự bảo vệ tài khoản), và đăng
// nhập vào app qua OIDC (đăng nhập vẫn được - app nhận `status: suspended` từ IdP).
// CỐ Ý chặn vô hiệu hoá/xoá tài khoản khi đang bị tạm khoá: giữ hiện trạng cho tới khi quản
// trị xử lý xong vi phạm (dữ liệu vẫn xuất được).
const SUSPENDED_MAY_POST = new Set([
  '/api/identity/profile/get',
  '/api/identity/passkey/list',
  '/api/identity/oauth/list',
  '/api/identity/security/posture',
  '/api/identity/security/events',
  '/api/identity/security/revoke-all',
  '/api/identity/session-state',
  '/api/identity/alias/list',
])
export const suspendedMayUse = (req: Request): boolean => {
  if (isReadMethod(req)) return true
  const path = req.originalUrl.split('?')[0] ?? ''
  return SUSPENDED_MAY_POST.has(path) || path.startsWith('/api/identity/oidc/')
}
const auth = createAuthMiddleware('auth', { suspendedMayUse })
app.use('/api/identity/totp', auth)
// Xác thực lại cho thao tác nguy hiểm (G7).
app.use('/api/identity/step-up', auth)
// Gửi lại email xác minh, và đổi email - đều đòi đã đăng nhập.
app.use('/api/identity/verify', auth)
app.use('/api/identity/email', auth)
// Nhật ký bảo mật của chính mình.
app.use('/api/identity/security', auth)
// Vòng đời tài khoản (vô hiệu hoá / hẹn xoá).
app.use('/api/identity/account', auth)
app.use('/api/identity/oidc', auth)
// CỔNG VÙNG ĐIỀU HÀNH (ADR-0005 L5): `useradmin/*`, `payadmin/*`, `alias/*` chỉ nhận khẳng định danh tính do Worker
// `console.` ký. Cổng quyền (OWNER đọc từ DB + TOTP) vẫn nằm trong từng route.
const consoleGate = requireConsole('auth-service')
// Giới hạn tần suất cho bề mặt điều hành (CP3), đặt TRƯỚC cổng xác thực/vùng: đếm theo tài khoản (`sub` của khẳng
// định), không có thì theo IP. Ngưỡng rộng cho người điều hành thật, đủ chặn dội request.
const consoleRateLimit = createRateLimit({
  name: 'auth-console',
  windowMs: 60_000,
  max: Number(process.env.RATE_LIMIT_CONSOLE_MAX) || 300,
  keyOf: identityKey,
})
// PRO-B bước B3: mua Pro / ủng hộ bằng VietQR + OWNER xác nhận (paymentRoutes.ts).
app.use('/api/identity/pay', auth, payRouter)
app.use('/api/identity/payadmin', consoleRateLimit, auth, consoleGate, payAdminRouter)

/** Số ngày ân hạn trước khi tài khoản hẹn-xoá bị purge vĩnh viễn. */
const ACCOUNT_DELETION_GRACE_MS = 30 * 24 * 60 * 60 * 1000

/** Chính chủ: vô hiệu hoá MỀM. Đòi mật khẩu. Đăng nhập lại sẽ khôi phục. */
app.post(
  '/api/identity/account/deactivate',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const password = str(req.body?.password, 400)
    if (!user.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      return res.status(401).json({ error: 'invalid_credentials' })
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { deactivatedAt: new Date(), sessionVersion: { increment: 1 } },
    })
    logSecurity(user.id, 'account_deactivated', req)
    sendAlert(user, 'Tài khoản vừa bị vô hiệu hoá', 'Đăng nhập lại bất cứ lúc nào để khôi phục.')
    return res.json({ ok: true })
  })
)

/**
 * Chính chủ: hẹn XOÁ vĩnh viễn. Đòi mật khẩu. Tài khoản bị vô hiệu hoá ngay và
 * lên lịch purge sau ân hạn; đăng nhập lại trước hạn sẽ huỷ hẹn.
 */
app.post(
  '/api/identity/account/delete',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const password = str(req.body?.password, 400)
    if (!user.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      return res.status(401).json({ error: 'invalid_credentials' })
    }
    // OWNER không tự xoá được đường này: tài khoản gốc chỉ cấp bằng seed/DB, và
    // để nó tự xoá là tự tay bỏ bậc trần duy nhất. Hạ/xoá OWNER phải qua DB.
    if (user.role === 'OWNER') return res.status(403).json({ error: 'owner_cannot_self_delete' })

    const scheduledAt = new Date(Date.now() + ACCOUNT_DELETION_GRACE_MS)
    await prisma.user.update({
      where: { id: user.id },
      data: {
        deletionScheduledAt: scheduledAt,
        deactivatedAt: new Date(),
        sessionVersion: { increment: 1 },
      },
    })
    logSecurity(user.id, 'account_deletion_scheduled', req, {
      note: `purge sau ${scheduledAt.toISOString()}`,
    })
    sendAlert(
      user,
      'Tài khoản được hẹn xoá vĩnh viễn',
      'Đăng nhập lại trước 30 ngày để huỷ. Quá hạn, dữ liệu sẽ bị xoá và không khôi phục được.'
    )
    return res.json({ ok: true, deletionScheduledAt: scheduledAt })
  })
)

/** Phát lại email xác minh cho chính mình. No-op nếu đã xác minh. */
app.post(
  '/api/identity/verify/resend',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (user.emailVerifiedAt) return res.json({ ok: true, alreadyVerified: true })

    // Chống dội thư: một token EMAIL_VERIFY vừa phát trong 60 giây thì từ chối.
    // Bấm "gửi lại" liên tục không được biến thành công cụ dội mail vào người
    // khác (email do người dùng khai lúc đăng ký, chưa được chứng minh là của họ).
    const recent = await prisma.authToken.findFirst({
      where: {
        userId: user.id,
        purpose: 'EMAIL_VERIFY',
        createdAt: { gt: new Date(Date.now() - 60_000) },
      },
      select: { id: true },
    })
    if (recent) return res.status(429).json({ error: 'too_soon' })

    const token = await issueToken(user.id, 'EMAIL_VERIFY')
    await sendMail(
      user.email,
      'Xác minh email cho tài khoản TsuMIND',
      verifyEmailHtml(
        user.displayName || user.username,
        `${idUrl()}/verify-email?token=${token.raw}`
      ),
      'verify_email_resend'
    )
    return res.json({ ok: true })
  })
)

// ---------------------------------------------------------------------------
// Xác minh tài khoản bằng MÃ SỐ (26/08/2026)
//
// Ba lớp chặn, và chúng chặn ba thứ KHÁC NHAU - bỏ lớp nào cũng hở một hướng:
//
//   1. `COOLDOWN_MS`  - chặn dội thư liên tục vào một hộp thư.
//   2. `DAILY_CAP`    - chặn rải đều cả ngày để lách lớp 1.
//   3. `MAX_CODE_ATTEMPTS` (ở tokens.ts) - chặn DÒ mã. Đây là lớp duy nhất
//      chặn được kiểu tấn công không cần gửi thêm mã nào: kẻ tấn công chỉ gõ
//      liên tục vào một mã đang có hiệu lực. Hai lớp trên hoàn toàn vô dụng
//      với hướng đó.
//
// Trần đếm bằng `SecurityEvent` chứ không phải một bảng đếm riêng: sổ đó vốn đã
// là nhật ký bảo mật mà chính chủ tài khoản đọc được ở /settings/security, nên
// mỗi lần gửi mã đều để lại dấu vết người dùng nhìn thấy - đúng thứ cần khi ai
// đó lạm dụng tài khoản của họ.
// ---------------------------------------------------------------------------

const VERIFY_CODE_COOLDOWN_MS = parseInt(process.env.VERIFY_CODE_COOLDOWN_MS || '60000', 10)
const VERIFY_CODE_DAILY_CAP = parseInt(process.env.VERIFY_CODE_DAILY_CAP || '5', 10)
const VERIFY_CODE_TTL_MIN = 10

async function verifyCodesSentToday(userId: string): Promise<number> {
  return prisma.securityEvent.count({
    where: {
      userId,
      type: 'verify_code_sent',
      createdAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  })
}

/** Gửi mã xác minh 6 số tới email của chính mình. */
app.post(
  '/api/identity/verify/code/send',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (user.emailVerifiedAt) return res.json({ ok: true, alreadyVerified: true })

    // Lớp 1 - khoảng cách giữa hai lần gửi.
    const recent = await prisma.authToken.findFirst({
      where: {
        userId: user.id,
        purpose: 'EMAIL_VERIFY_CODE',
        createdAt: { gt: new Date(Date.now() - VERIFY_CODE_COOLDOWN_MS) },
      },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
    })
    if (recent) {
      const waitMs = VERIFY_CODE_COOLDOWN_MS - (Date.now() - recent.createdAt.getTime())
      return res
        .status(429)
        .json({ error: 'too_soon', retryAfterSec: Math.max(1, Math.ceil(waitMs / 1000)) })
    }

    // Lớp 2 - trần mỗi ngày. Kiểm TRƯỚC khi phát mã: phát rồi mới từ chối gửi
    // thì mã cũ đã bị huỷ, và người dùng mất luôn cái đang gõ dở.
    const sentToday = await verifyCodesSentToday(user.id)
    if (sentToday >= VERIFY_CODE_DAILY_CAP) {
      logSecurity(user.id, 'verify_code_blocked', req, { note: 'daily_cap' })
      return res.status(429).json({ error: 'daily_cap', cap: VERIFY_CODE_DAILY_CAP })
    }

    const code = await issueVerifyCode(user.id)
    await sendMail(
      user.email,
      'Mã xác minh tài khoản TsuMIND',
      verifyCodeHtml(user.displayName || user.username, code.raw, VERIFY_CODE_TTL_MIN),
      'verify_code'
    )
    // AWAIT: dòng này là bộ đếm của trần ngày, không chỉ là nhật ký - xem logSecurity.
    await logSecurity(user.id, 'verify_code_sent', req)
    return res.json({
      ok: true,
      expiresAt: code.expiresAt,
      ttlMinutes: VERIFY_CODE_TTL_MIN,
      remainingToday: Math.max(0, VERIFY_CODE_DAILY_CAP - sentToday - 1),
    })
  })
)

/** Gõ lại mã để xác minh. */
app.post(
  '/api/identity/verify/code/confirm',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (user.emailVerifiedAt) return res.json({ ok: true, alreadyVerified: true })

    // Bỏ khoảng trắng và gạch: người ta hay dán "123 456" từ thư ra.
    const code = str(req.body?.code, 20).replace(/[\s-]/g, '')
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'bad_code' })

    const check = await checkVerifyCode(user.id, code)
    if (!check.ok) {
      if (check.reason === 'wrong') {
        logSecurity(user.id, 'verify_code_wrong', req)
        return res.status(400).json({ error: 'wrong_code', attemptsLeft: check.left ?? 0 })
      }
      if (check.reason === 'too_many_attempts') {
        logSecurity(user.id, 'verify_code_blocked', req, { note: 'attempts' })
        return res.status(429).json({ error: 'too_many_attempts', max: MAX_CODE_ATTEMPTS })
      }
      return res.status(400).json({ error: check.reason })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date() },
    })
    logSecurity(user.id, 'email_verified', req, { note: 'code' })
    return res.json({ ok: true })
  })
)

/** Yêu cầu đổi email: đòi mật khẩu, gửi liên kết xác nhận tới địa chỉ MỚI. */
app.post(
  '/api/identity/email/change',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (!(await stepUpIfTotp(req, res, user))) return

    // Đổi email đòi mật khẩu hiện tại: cookie phiên bị đánh cắp không đủ để chiếm
    // đường khôi phục tài khoản. Cùng khuôn với totp/disable.
    const password = str(req.body?.password, 400)
    if (!user.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    const newEmail = str(req.body?.newEmail, 200).trim().toLowerCase()
    if (!EMAIL_RE.test(newEmail)) return res.status(400).json({ error: 'invalid_email' })
    if (newEmail === user.email.toLowerCase()) return res.status(400).json({ error: 'same_email' })

    // ACC1: cùng hộp Gmail với tài khoản KHÁC cũng là trùng; với chính mình (đổi cách viết
    // dấu chấm) thì cho qua.
    const owner = await findEmailOwnerId(newEmail)
    const taken = owner && owner.id !== user.id
    if (taken) {
      // KHÔNG tiết lộ rằng địa chỉ đã có người dùng. Báo cho chính địa chỉ đó
      // biết có người thử gắn nó, rồi trả về như thể đã gửi thư xác nhận - cùng
      // nhánh chống dò tài khoản với email trùng ở đăng ký.
      await sendMail(
        newEmail,
        'Có người thử dùng email của bạn',
        `<p>Một tài khoản TsuMIND vừa thử đổi email sang địa chỉ này, nhưng nó đã gắn với một tài khoản khác. Nếu là bạn, hãy đăng nhập bằng tài khoản sẵn có hoặc dùng chức năng quên mật khẩu.</p>`
      )
      return res.json({ ok: true })
    }

    const token = await issueToken(user.id, 'EMAIL_CHANGE', newEmail)
    logSecurity(user.id, 'email_change_request', req, { note: `→ ${newEmail}` })
    await sendMail(
      newEmail,
      'Xác nhận đổi email tài khoản TsuMIND',
      changeEmailHtml(
        user.displayName || user.username,
        newEmail,
        `${idUrl()}/confirm-email-change?token=${token.raw}`
      ),
      'email_change_confirm'
    )
    return res.json({ ok: true })
  })
)

// ---------------------------------------------------------------------------
// P4 OIDC - trang đồng ý ở tsumind.com gọi qua BFF. BFF chuyển cookie `_interaction`
// của trình duyệt trong `x-oidc-cookie` (provider ký nó - không giả được) và khẳng
// định danh tính người đang đăng nhập; service tra lại User từ DB.
// ---------------------------------------------------------------------------
app.post(
  '/api/identity/oidc/interaction',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    try {
      const d = await interactionDetails(req, res)
      if (!d) return res.status(503).json({ error: 'oidc_disabled' })
      return res.json(d)
    } catch {
      return res.status(400).json({ error: 'interaction_invalid' })
    }
  })
)

// Gợi ý lối đăng nhập (QT4) - KHÔNG cần đăng nhập: trang interaction gọi lúc người dùng
// chưa có phiên. Đường NẰM NGOÀI `/api/identity/oidc` vì cả tiền tố đó bị gác `auth` (401) để chuyển thẳng sang Google/GitHub. Chỉ trả giá trị trong IDP_HINTS.
app.post(
  '/api/identity/oidc-hint',
  asyncHandler(async (req, res) => {
    try {
      return res.json({ hint: await interactionHint(req, res) })
    } catch {
      return res.json({ hint: null })
    }
  })
)

// CP4: trang đồng ý ở cổng `id.` đọc tóm tắt THEO UID (cookie `_interaction` ở host tsumind.com không tới được
// `id.`). Không cần đăng nhập - trang gọi cả lúc chưa có phiên để biết gợi ý lối đăng nhập. Nằm ngoài tiền tố
// `/api/identity/oidc` (gác `auth`). Hoàn tất vẫn đi `finish` bên dưới, có cookie + phiên.
app.get(
  '/api/identity/oidc-summary/:uid',
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    try {
      const d = await interactionSummary(String(req.params.uid || ''))
      if (!d) return res.status(404).json({ error: 'interaction_invalid' })
      return res.json(d)
    } catch {
      return res.status(404).json({ error: 'interaction_invalid' })
    }
  })
)

app.post(
  '/api/identity/oidc/interaction/finish',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    try {
      const redirectTo = await interactionFinish(req, res, user.id, req.body?.allow === true)
      if (!redirectTo) return res.status(503).json({ error: 'oidc_disabled' })
      logSecurity(user.id, req.body?.allow === true ? 'oidc_consent' : 'oidc_denied', req)
      return res.json({ redirectTo })
    } catch {
      return res.status(400).json({ error: 'interaction_invalid' })
    }
  })
)

/** Sinh bí mật mới và trả về URI để quét. CHƯA bật 2FA - phải xác nhận đã. */
app.post(
  '/api/identity/totp/setup',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })

    const existing = await prisma.totpCredential.findUnique({ where: { userId: user.id } })
    if (existing?.confirmedAt) return res.status(409).json({ error: 'totp_already_enabled' })

    const secret = generateSecret()
    await prisma.totpCredential.upsert({
      where: { userId: user.id },
      update: { secretEnc: encryptSecret(secret), confirmedAt: null },
      create: { userId: user.id, secretEnc: encryptSecret(secret) },
    })
    // Bí mật thô CHỈ rời khỏi máy chủ ở đây, đúng một lần, cho chính chủ đang
    // đăng nhập. Sau khi xác nhận thì không đường nào đọc lại được nữa.
    return res.json({ secret, uri: otpauthUri(secret, user.email) })
  })
)

/** Xác nhận bằng mã đầu tiên, và CHỈ khi đó mới bật 2FA + phát mã dự phòng. */
app.post(
  '/api/identity/totp/confirm',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })

    const row = await prisma.totpCredential.findUnique({ where: { userId: user.id } })
    if (!row) return res.status(400).json({ error: 'totp_not_started' })
    if (row.confirmedAt) return res.status(409).json({ error: 'totp_already_enabled' })

    const secret = decryptSecret(row.secretEnc)
    if (!secret || !verifyTotp(secret, str(req.body?.code, 32))) {
      return res.status(400).json({ error: 'totp_invalid' })
    }

    // Mã dự phòng phát CÙNG LÚC với việc bật, không phải "để sau": mất điện
    // thoại mà chưa có mã dự phòng là mất tài khoản.
    const codes = generateBackupCodes()
    await prisma.$transaction([
      prisma.totpCredential.update({
        where: { userId: user.id },
        data: { confirmedAt: new Date() },
      }),
      prisma.backupCode.deleteMany({ where: { userId: user.id } }),
      prisma.backupCode.createMany({
        data: codes.map((c) => ({
          userId: user.id,
          codeHash: createHash('sha256').update(c).digest('hex'),
        })),
      }),
    ])
    logSecurity(user.id, 'totp_enabled', req)
    // Mã thô hiện đúng một lần.
    return res.json({ ok: true, backupCodes: codes })
  })
)

/**
 * P1.3: tạo lại mã dự phòng (mã cũ hết hiệu lực ngay). Đòi step-up - TOTP đã bật
 * là điều kiện của route nên `stepUpIfTotp` ở đây luôn đòi token.
 */
app.post(
  '/api/identity/totp/backup-codes',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const row = await prisma.totpCredential.findUnique({ where: { userId: user.id } })
    if (!row?.confirmedAt) return res.status(409).json({ error: 'totp_not_enabled' })
    if (!(await stepUpIfTotp(req, res, user))) return

    const codes = generateBackupCodes()
    await prisma.$transaction([
      prisma.backupCode.deleteMany({ where: { userId: user.id } }),
      prisma.backupCode.createMany({
        data: codes.map((c) => ({
          userId: user.id,
          codeHash: createHash('sha256').update(c).digest('hex'),
        })),
      }),
    ])
    logSecurity(user.id, 'backup_codes_regenerated', req)
    sendAlert(user, 'Bộ mã dự phòng 2FA vừa được tạo lại - bộ cũ đã hết hiệu lực')
    return res.json({ ok: true, backupCodes: codes })
  })
)

/**
 * XÁC THỰC LẠI (step-up, G7): đổi một mã TOTP đúng lấy token sống 5 phút cho
 * thao tác nguy hiểm ở service khác (thu hồi/khôi phục/ký lại bản phát hành).
 *
 * Chỉ TOTP ĐÃ XÁC NHẬN - không nhận mã dự phòng (mã đó để cứu tài khoản khi mất
 * thiết bị, đốt nó cho một thao tác thường ngày là phí) và chưa nhận passkey
 * (xem hasConfirmedTotp). Thử sai bị giới hạn 10 lượt/phút (SENSITIVE).
 */
app.post(
  '/api/identity/step-up',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const secret = stepUpSecret()
    if (!secret) return res.status(503).json({ error: 'step_up_unavailable' })

    const row = await prisma.totpCredential.findUnique({ where: { userId: user.id } })
    if (!row?.confirmedAt) return res.status(403).json({ error: 'totp_not_enabled' })
    const plain = decryptSecret(row.secretEnc)
    if (!plain || !verifyTotp(plain, str(req.body?.code, 32).trim())) {
      logSecurity(user.id, 'step_up_failed', req)
      return res.status(401).json({ error: 'totp_invalid' })
    }
    logSecurity(user.id, 'step_up', req)
    return res.json(issueStepUp(user, secret))
  })
)

/** Tắt 2FA. Đòi mật khẩu hiện tại - cookie phiên bị đánh cắp không đủ để tháo. */
app.post(
  '/api/identity/totp/disable',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (!(await stepUpIfTotp(req, res, user))) return

    const password = str(req.body?.password, 400)
    if (!user.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      return res.status(401).json({ error: 'invalid_credentials' })
    }
    await prisma.$transaction([
      prisma.totpCredential.deleteMany({ where: { userId: user.id } }),
      prisma.backupCode.deleteMany({ where: { userId: user.id } }),
    ])
    logSecurity(user.id, 'totp_disabled', req)
    sendAlert(user, 'Xác thực hai bước (2FA) vừa bị tắt')
    return res.json({ ok: true })
  })
)

// ---------------------------------------------------------------------------
// Passkey (WebAuthn)
//
// Hai luồng, hai mức bảo vệ khác nhau:
//   - ĐĂNG KÝ khoá mới đòi đã đăng nhập (gắn auth theo nhánh, bên dưới).
//   - ĐĂNG NHẬP bằng khoá thì công khai - người gọi chưa có danh tính nào.
// ---------------------------------------------------------------------------

/** Công khai: xin thử thách để đăng nhập bằng passkey. */
app.post(
  '/api/identity/passkey/login-options',
  // `rp`: trang hỏi rõ rpID cũ cho passkey tạo trước TM5 (chỉ nhận tên trong danh sách, passkey.ts).
  asyncHandler(async (req, res) => res.json(await loginOptions(req.body?.rp)))
)

/** Công khai: nộp chữ ký. Trả về danh tính giống hệt verify-credentials. */
app.post(
  '/api/identity/passkey/login-verify',
  asyncHandler(async (req, res) => {
    const ip = callerIp(req.headers as Record<string, unknown>, req.ip || '0.0.0.0')
    if (await ipIsThrottled(ip)) return res.status(429).json({ error: 'rate_limited' })

    // Không rẽ nhánh theo giá trị người gửi trước khi kiểm (CodeQL
    // js/user-controlled-bypass): mọi lượt đều đi qua loginVerify, id rỗng hay sai
    // thì nó không tìm thấy thử thách nào và trả null - từ chối.
    const userId = await loginVerify(str(req.body?.challengeId, 60), req.body?.response)
    if (!userId) {
      await recordAttempt(ip, false)
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return res.status(401).json({ error: 'invalid_credentials' })

    // Tài khoản đang bị khoá thì passkey CŨNG không vào được. Bỏ qua ở đây sẽ
    // biến passkey thành đường vòng quanh chính cơ chế khoá.
    if (accountIsLocked(user)) {
      return res
        .status(423)
        .json({ error: 'account_locked', until: user.lockedUntil?.toISOString() })
    }

    // KHÔNG hỏi TOTP sau passkey: passkey đã là hai yếu tố trong một (thứ bạn
    // có + xác minh người dùng trên thiết bị), và nó chống giả mạo tên miền
    // mạnh hơn TOTP. Bắt thêm một bước nữa chỉ đổi bảo mật lấy phiền phức.
    const lifecycle = await handleLifecycleOnLogin(user, req)
    if (lifecycle === 'purged') {
      await recordAttempt(ip, false)
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    await recordAttempt(ip, true)
    await recordLogin(user, req, 'passkey')
    return res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      sessionVersion: user.sessionVersion,
      emailVerified: !!user.emailVerifiedAt,
    })
  })
)

// ---------------------------------------------------------------------------
// Đăng nhập chéo thiết bị bằng QR + mã khớp (CROSS_DEVICE_LOGIN, crossDevice.ts).
// Thiết bị MỚI: công khai (chưa có danh tính). Thiết bị XÁC NHẬN: gắn `auth` theo nhánh.
// `redeem` CHỈ NextAuth phía máy chủ gọi (proxy trình duyệt không có nó) - như verify-credentials.
// ---------------------------------------------------------------------------
const xdDevice = (req: Request) => ({
  label: deviceLabel(str(req.headers['user-agent'] as string, 400)),
  country: callerCountry(req.headers as Record<string, unknown>) || '',
})
const xdMaskEmail = (email: string) => {
  const [u, d] = email.split('@')
  return `${(u || '').slice(0, 2)}***@${d || ''}`
}
const xdRoute =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) =>
    fn(req, res).catch((e) => {
      if (e instanceof xd.XdError) {
        const [code, left] = e.code.split(':')
        return res
          .status(e.status)
          .json(left ? { error: code, attemptsLeft: Number(left) } : { error: code })
      }
      return next(e)
    })

app.post(
  '/api/identity/xd/create-pull',
  xdRoute(async (req, res) => res.json(await xd.createPull(xdDevice(req))))
)
app.post(
  '/api/identity/xd/claim',
  xdRoute(async (req, res) =>
    res.json(await xd.claim(str(req.body?.id, 40), str(req.body?.k, 80), xdDevice(req)))
  )
)
app.post(
  '/api/identity/xd/status',
  xdRoute(async (req, res) => {
    const s = await xd.status(str(req.body?.id, 40), str(req.body?.poll, 80))
    if (!s.approverId) return res.json({ state: s.state })
    // T3: thiết bị mới THẤY tài khoản sắp vào (email che) trước khi gõ mã.
    const u = await prisma.user.findUnique({ where: { id: s.approverId } })
    return res.json({
      state: s.state,
      account: u
        ? { email: xdMaskEmail(u.email), displayName: u.displayName || u.username }
        : undefined,
    })
  })
)
app.post(
  '/api/identity/xd/verify',
  xdRoute(async (req, res) =>
    res.json(
      await xd.verify(str(req.body?.id, 40), str(req.body?.poll, 80), str(req.body?.code, 20))
    )
  )
)
app.post(
  '/api/identity/xd/redeem',
  xdRoute(async (req, res) => {
    const userId = await xd.redeem(str(req.body?.ticket, 120))
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return res.status(401).json({ error: 'invalid_ticket' })
    if (accountIsLocked(user)) {
      return res
        .status(423)
        .json({ error: 'account_locked', until: user.lockedUntil?.toISOString() })
    }
    // Như passkey: thiết bị xác nhận đã đăng nhập + người dùng gõ đúng mã hiện trên đó = hai yếu tố.
    if ((await handleLifecycleOnLogin(user, req)) === 'purged') {
      return res.status(401).json({ error: 'invalid_ticket' })
    }
    await recordLogin(user, req, 'qr')
    return res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      sessionVersion: user.sessionVersion,
      emailVerified: !!user.emailVerifiedAt,
    })
  })
)

// Vai xác nhận (trừ thăm dò `peek`): 20 lượt/phút/tài khoản (CROSS_DEVICE_LOGIN mục 5), gắn CÙNG chuỗi với `auth` - ngoài tầng chung
// `/api/identity` và tầng nhạy cảm ở trên.
const xdApproverRateLimit = createRateLimit({
  name: 'xd-xac-nhan',
  windowMs: 60_000,
  max: 20,
  keyOf: identityKeyOrIp,
})
app.use(
  [
    '/api/identity/xd/create-push',
    '/api/identity/xd/scan',
    '/api/identity/xd/approve',
    '/api/identity/xd/deny',
  ],
  xdApproverRateLimit,
  auth
)
// `peek` là thăm dò 2 giây/lần của màn Đ1 (~30/phút) - chỉ tầng chung 120/phút, không vào tầng 20/phút ở trên.
app.use('/api/identity/xd/peek', auth)
/** Thiết bị xác nhận phải là tài khoản đang dùng được (không khoá) - khoá rồi thì không mở cửa cho máy khác. */
const xdApprover = async (req: Request) => {
  const user = await lookupUser(req)
  if (!user) throw new xd.XdError(401, 'unauthenticated')
  const full = await prisma.user.findUnique({ where: { id: user.id } })
  if (!full || accountIsLocked(full)) throw new xd.XdError(423, 'account_locked')
  return { id: full.id, country: callerCountry(req.headers as Record<string, unknown>) || '' }
}
app.post(
  '/api/identity/xd/create-push',
  xdRoute(async (req, res) => {
    const a = await xdApprover(req)
    return res.json(await xd.createPush(a.id, a.country))
  })
)
app.post(
  '/api/identity/xd/scan',
  xdRoute(async (req, res) => {
    const a = await xdApprover(req)
    return res.json(await xd.scan(str(req.body?.id, 40), str(req.body?.k, 80), a.id, a.country))
  })
)
app.post(
  '/api/identity/xd/peek',
  xdRoute(async (req, res) => {
    const a = await xdApprover(req)
    return res.json(await xd.peek(str(req.body?.id, 40), a.id))
  })
)
app.post(
  '/api/identity/xd/approve',
  xdRoute(async (req, res) => {
    const a = await xdApprover(req)
    return res.json(await xd.approve(str(req.body?.id, 40), a.id, a.country))
  })
)
app.post(
  '/api/identity/xd/deny',
  xdRoute(async (req, res) => {
    const a = await xdApprover(req)
    await xd.deny(str(req.body?.id, 40), a.id)
    return res.json({ ok: true })
  })
)

// Đăng KÝ khoá mới thì phải đang đăng nhập.
app.use('/api/identity/passkey/register-options', auth)
app.use('/api/identity/passkey/register-verify', auth)
app.use('/api/identity/passkey/list', auth)
app.use('/api/identity/passkey/delete', auth)

app.post(
  '/api/identity/passkey/register-options',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    return res.json(await registerOptions(user))
  })
)

app.post(
  '/api/identity/passkey/register-verify',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const ok = await registerVerify(
      user.id,
      str(req.body?.challengeId, 60),
      req.body?.response,
      str(req.body?.label, 60)
    )
    if (ok) logSecurity(user.id, 'passkey_added', req)
    return ok ? res.json({ ok: true }) : res.status(400).json({ error: 'passkey_invalid' })
  })
)

app.post(
  '/api/identity/passkey/list',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const keys = await prisma.webAuthnCredential.findMany({
      where: { userId: user.id },
      // KHÔNG trả publicKey ra ngoài: nó không bí mật, nhưng cũng không có lý do
      // gì để nó rời khỏi máy chủ.
      select: { id: true, label: true, createdAt: true, lastUsedAt: true, rpId: true },
      orderBy: { createdAt: 'desc' },
    })
    // TM5 (ADR-0006): khoá buộc vào tên miền cũ vẫn dùng được (Related Origin Requests) nhưng nên tạo lại - trang
    // Bảo mật hiện nhãn mời, KHÔNG tự bật hộp thoại. Thêm trường, không đổi hình mảng (client cũ vẫn đọc được).
    const canonical = rp().id
    return res.json(keys.map((k) => ({ ...k, legacyRp: !!k.rpId && k.rpId !== canonical })))
  })
)

app.post(
  '/api/identity/passkey/delete',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (!(await stepUpIfTotp(req, res, user))) return
    // deleteMany có ràng buộc userId: một id của người khác sẽ xoá 0 dòng thay
    // vì xoá khoá của họ. `delete` theo id trần là lỗ tham chiếu trực tiếp.
    const gone = await prisma.webAuthnCredential.deleteMany({
      where: { id: str(req.body?.id, 60), userId: user.id },
    })
    if (gone.count === 1) {
      logSecurity(user.id, 'passkey_removed', req)
      sendAlert(user, 'Một passkey vừa bị gỡ khỏi tài khoản')
    }
    return res.json({ ok: gone.count === 1 })
  })
)

// ---------------------------------------------------------------------------
// Tài khoản liên kết (STD43, AUTH_AND_ACCOUNT mục 15 `GET/DELETE /me/identities`)
//
// `oauth/upsert` chỉ liên kết được khi email bên thứ ba TRÙNG email tài khoản và đã xác
// minh. Ba route dưới đây cho chính chủ xem, CHỦ ĐỘNG liên kết (kể cả khác email) và gỡ.
//
// `oauth/link` KHÔNG mở qua proxy /api/account: chỉ BFF gọi, từ callback OAuth của
// next-auth, sau khi (1) nhà cung cấp đã xác thực `providerAccountId` và (2) cookie ý định
// liên kết ký bằng NEXTAUTH_SECRET khớp đúng người đang đăng nhập (lib/linkIntent.ts).
// ---------------------------------------------------------------------------
app.use('/api/identity/oauth/list', auth)
app.use('/api/identity/oauth/link', auth)
app.use('/api/identity/oauth/link-check', auth)
app.use('/api/identity/oauth/unlink', auth)

app.post(
  '/api/identity/oauth/list',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const [accounts, passkeys] = await Promise.all([
      prisma.oAuthAccount.findMany({
        where: { userId: user.id },
        // KHÔNG trả providerAccountId: định danh ổn định ở bên thứ ba, không cần cho giao diện.
        select: { provider: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.webAuthnCredential.count({ where: { userId: user.id } }),
    ])
    return res.json({ accounts, hasPassword: !!user.passwordHash, passkeys })
  })
)

/**
 * ACC1: kiểm step-up TRƯỚC khi rời trang sang nhà cung cấp. Trang Bảo mật gọi nó qua
 * `useStepUp` (401 STEP_UP_REQUIRED ⇒ hộp nhập TOTP), rồi gửi token vào cookie ý định
 * liên kết; `oauth/link` kiểm LẠI chính token đó - ranh giới thi hành ở đây, không ở BFF.
 */
app.post(
  '/api/identity/oauth/link-check',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (!(await stepUpIfTotp(req, res, user))) return
    return res.json({ ok: true })
  })
)

app.post(
  '/api/identity/oauth/link',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const provider = str(req.body?.provider, 20)
    const providerAccountId = str(req.body?.providerAccountId, 200)
    if (!OAUTH_PROVIDERS.has(provider) || !providerAccountId) {
      return res.status(400).json({ error: 'invalid_request' })
    }
    // ACC1: thêm một lối vào là đổi "chìa khoá" - cùng mức với gỡ liên kết, đổi email.
    // Tài khoản có TOTP phải kèm token step-up còn hạn (5 phút), do BFF chuyển từ cookie ý định.
    if (!(await stepUpIfTotp(req, res, user))) return
    const existing = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId } },
      select: { userId: true },
    })
    if (existing) {
      // Đã thuộc chính mình ⇒ idempotent. Thuộc người khác ⇒ từ chối, KHÔNG chuyển chủ:
      // chuyển là cho người đang đăng nhập cướp lối vào của tài khoản kia.
      return existing.userId === user.id
        ? res.json({ ok: true, provider })
        : res.status(409).json({ error: 'oauth_linked_elsewhere' })
    }
    // Mỗi nhà cung cấp tối đa MỘT liên kết/tài khoản: hai GitHub trên một tài khoản chỉ
    // làm trang Bảo mật khó hiểu và nhân đôi lối vào phải canh.
    const same = await prisma.oAuthAccount.count({ where: { userId: user.id, provider } })
    if (same > 0) return res.status(409).json({ error: 'oauth_provider_already_linked' })
    try {
      await prisma.oAuthAccount.create({ data: { provider, providerAccountId, userId: user.id } })
    } catch (e) {
      if ((e as { code?: string })?.code !== 'P2002') throw e
      return res.status(409).json({ error: 'oauth_linked_elsewhere' })
    }
    logSecurity(user.id, 'oauth_linked', req, { note: provider })
    sendAlert(user, 'Một tài khoản đăng nhập bên thứ ba vừa được liên kết')
    return res.json({ ok: true, provider })
  })
)

app.post(
  '/api/identity/oauth/unlink',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const provider = str(req.body?.provider, 20)
    if (!OAUTH_PROVIDERS.has(provider)) return res.status(400).json({ error: 'invalid_request' })
    if (!(await stepUpIfTotp(req, res, user))) return
    const [mine, passkeys] = await Promise.all([
      prisma.oAuthAccount.findMany({ where: { userId: user.id }, select: { provider: true } }),
      prisma.webAuthnCredential.count({ where: { userId: user.id } }),
    ])
    if (!mine.some((a) => a.provider === provider)) {
      return res.status(404).json({ error: 'not_linked' })
    }
    // Không được gỡ LỐI VÀO CUỐI CÙNG: thiếu mật khẩu, passkey và liên kết khác thì người
    // dùng tự khoá mình ngoài tài khoản (đặt lại mật khẩu cứu được nhưng là lối vòng).
    const others = mine.filter((a) => a.provider !== provider).length
    if (!user.passwordHash && passkeys === 0 && others === 0) {
      return res.status(409).json({ error: 'last_login_method' })
    }
    const gone = await prisma.oAuthAccount.deleteMany({ where: { userId: user.id, provider } })
    if (gone.count > 0) {
      logSecurity(user.id, 'oauth_unlinked', req, { note: provider })
      sendAlert(user, 'Một tài khoản đăng nhập bên thứ ba vừa bị gỡ liên kết')
    }
    return res.json({ ok: gone.count > 0 })
  })
)

// ---------------------------------------------------------------------------
// Hồ sơ của chính mình - cần đăng nhập
//
// Trước đợt này KHÔNG có route nào cho người dùng sửa hồ sơ của chính họ: mọi
// `prisma.user.update` trong repo đều thuộc về đặt lại mật khẩu, bộ đếm đăng
// nhập, hoặc quản trị. `displayName` được đặt một lần lúc đăng ký rồi không có
// đường nào đổi - mà nó lại là thứ hiển thị công khai dưới mỗi bài viết.
//
// Cả hai nhánh đi qua proxy CÓ PHIÊN pages/api/account/[...path].ts, không phải
// proxy công khai của /api/identity.
// ---------------------------------------------------------------------------
app.use('/api/identity/profile', auth)
app.use('/api/identity/password', auth)

/** Giới hạn độ dài. Cắt ở service chứ không tin giao diện đã cắt hộ. */
const MAX_DISPLAY_NAME = 60
const MAX_BIO = 500

/**
 * Chuẩn hoá một trường tuỳ chọn: chuỗi rỗng ⇒ NULL, không phải chuỗi rỗng.
 *
 * Phân biệt này có thật ở tầng dưới: `authorCard` của content-service rơi về
 * `username` khi `displayName` là NULL, còn chuỗi rỗng thì nó hiển thị ra một
 * khoảng trắng dưới bài viết. Để giao diện gửi '' mà lưu nguyên là tạo một
 * trạng thái không ai gõ được lần thứ hai.
 */
const optional = (v: unknown, max: number): string | null => {
  const t = str(v, max).trim()
  return t.length ? t : null
}

/** Hồ sơ hiện tại. POST (không phải GET) để đi chung một khuôn với proxy. */
app.post(
  '/api/identity/profile/get',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    return res.json({
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      role: user.role,
      hasPassword: Boolean(user.passwordHash),
      emailVerified: Boolean(user.emailVerifiedAt),
      // createdAt để giao diện đếm ngược ân hạn xác minh (emailUsable ở
      // @tsumind/types). Không nhạy cảm - chính chủ đọc hồ sơ của mình.
      createdAt: user.createdAt.toISOString(),
    })
  })
)

/**
 * Sửa hồ sơ. CHỈ ba trường, và danh sách đó là cố ý đóng.
 *
 * `username`, `email` và `role` KHÔNG nằm ở đây: đổi email là đường chiếm tài
 * khoản nếu không xác minh địa chỉ mới trước (§1.7 đợt B), còn `role` chỉ đổi
 * được qua công cụ của OWNER (useradmin) - để nó lọt vào một route "sửa hồ sơ"
 * nghĩa là ai cũng tự cấp được quyền bằng một dòng JSON.
 */
app.post(
  '/api/identity/profile/update',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })

    const displayName = optional(req.body?.displayName, MAX_DISPLAY_NAME)
    const bio = optional(req.body?.bio, MAX_BIO)

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { displayName, bio },
      select: { displayName: true, bio: true },
    })
    return res.json({ ok: true, ...updated })
  })
)

/**
 * Đổi mật khẩu - ĐÒI MẬT KHẨU HIỆN TẠI.
 *
 * Cookie phiên bị đánh cắp KHÔNG được phép đủ để đổi mật khẩu. Không có phép
 * kiểm này thì một phiên bị chiếm là mất hẳn tài khoản, vì kẻ chiếm đổi mật
 * khẩu xong là chính chủ không vào lại được.
 *
 * `sessionVersion` tăng lên để đá MỌI phiên khác ra - cùng lý do với
 * reset-password. Phiên đang thao tác cũng bị đá theo, nên trả `sessionVersion`
 * mới về để client gọi `update()` của useSession và tự nâng phiên của mình lên;
 * không có bước đó thì người vừa đổi mật khẩu thành công bị đăng xuất ngay lập
 * tức và trông y hệt như đổi mật khẩu đã hỏng.
 *
 * Tài khoản chỉ đăng nhập bằng passkey thì KHÔNG có `passwordHash`. Nó cần
 * "quên mật khẩu" chứ không phải route này - nói rõ ra, vì thông điệp
 * `invalid_credentials` ở đó sẽ khiến người dùng thử đi thử lại một thứ không
 * bao giờ đúng.
 */
app.post(
  '/api/identity/password/change',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (!(await stepUpIfTotp(req, res, user))) return

    const current = str(req.body?.currentPassword, 400)
    const next = str(req.body?.newPassword, 400)

    if (!user.passwordHash) {
      // Đốt thời gian như nhánh sai mật khẩu: hai nhánh này phải tốn thời gian
      // gần nhau, nếu không thì đo thời lượng là biết tài khoản nào có mật khẩu.
      await burnTiming(current)
      return res.status(409).json({ error: 'no_password_set' })
    }
    if (!(await verifyPassword(user.passwordHash, current))) {
      return res.status(401).json({ error: 'invalid_credentials' })
    }

    const problem = checkPasswordPolicy(next)
    if (problem) return res.status(400).json({ error: 'weak_password', detail: problem })
    const breach = await checkPasswordBreach(next)
    if (breach) return res.status(400).json({ error: 'weak_password', detail: 'breached' })

    const saved = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(next),
        ...breachStamp(breach),
        sessionVersion: { increment: 1 },
        failedLoginCount: 0,
        lockedUntil: null,
      },
      select: { sessionVersion: true },
    })
    logSecurity(user.id, 'password_change', req)
    sendAlert(user, 'Mật khẩu vừa được đổi')
    return res.json({ ok: true, sessionVersion: saved.sessionVersion })
  })
)

// ---------------------------------------------------------------------------
// Trạng thái phiên - cần đăng nhập
// ---------------------------------------------------------------------------
app.use('/api/identity/session-state', auth)

/**
 * Vai trò và sessionVersion HIỆN TẠI, đọc từ DB.
 *
 * Tồn tại vì `token.role` của next-auth chỉ được ghi ở lần đăng nhập ĐẦU TIÊN.
 * Sau khi OWNER đổi vai trò, DB nói AUTHOR còn phiên vẫn nói MEMBER, nên điều
 * hướng tiếp tục giấu mục "Viết bài" - trông y hệt như việc đổi vai trò không có
 * tác dụng, và không có lỗi nào để lần theo.
 *
 * Chỉ trả về ba trường. Đây là đường mà callback `jwt` gọi, và bất cứ thứ gì
 * trả về ở đây đều đi thẳng vào JWT của người dùng.
 */
app.post(
  '/api/identity/session-state',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    return res.json({
      username: user.username,
      role: user.role,
      sessionVersion: user.sessionVersion,
    })
  })
)

// ---------------------------------------------------------------------------
// Quản lý tài khoản & phân quyền - CHỈ OWNER (tài khoản tsudev)
//
// Đây là bề mặt cấp/thu hồi vai trò, nên nó là ranh giới leo thang đặc quyền.
// Ba bất biến, mỗi cái chặn một đường tự nâng quyền:
//
//  1. Người gọi phải là OWNER, đọc TỪ DB fail-closed (requireOwner) - claim
//     trong khẳng định danh tính KHÔNG được tin (xem gotcha REQUIRE_ROLE...).
//  2. OWNER KHÔNG bao giờ cấp được qua endpoint: ASSIGNABLE_ROLES cố ý bỏ OWNER
//     (và GUEST). Bậc cao nhất chỉ đến từ seed/DB - để "ai ghi được vào bảng
//     role là tự cấp OWNER" không thành sự thật.
//  3. Không thao tác được lên một tài khoản OWNER khác, và không tự hạ/tự xoá
//     chính mình - tránh khoá cứng và tránh owner bị chính công cụ này lật.
//
// Đi qua proxy CÓ PHIÊN của trạm điều hành, apps/console/pages/api/account/[...path].ts.
// Tên action 2 đoạn vì proxy chặn path quá 2 đoạn.
// ---------------------------------------------------------------------------
app.use('/api/identity/useradmin', consoleRateLimit, auth)
app.use('/api/identity/useradmin', consoleGate)

/** Vai trò cấp được qua công cụ. OWNER và GUEST cố ý vắng mặt. */
// VIP gỡ khỏi danh sách 04/11/2026 cùng Con dấu tín nhiệm (nó là vé vào Con dấu).
// Giá trị vẫn nằm trong enum Role - Postgres không DROP VALUE được, và tài khoản
// đang mang VIP vẫn hợp lệ (đứng giữa MEMBER và AUTHOR, không mở thêm gì).
const ASSIGNABLE_ROLES = ['MEMBER', 'AUTHOR', 'MODERATOR', 'ADMIN'] as const
type AssignableRole = (typeof ASSIGNABLE_ROLES)[number]
const isAssignableRole = (v: unknown): v is AssignableRole =>
  typeof v === 'string' && (ASSIGNABLE_ROLES as readonly string[]).includes(v)

/** Người gọi phải là OWNER. Đọc vai trò TỪ DB, không từ claim. Fail closed. */
const requireOwner = async (req: Request, res: Response) => {
  const user = await lookupUser(req)
  if (!user) {
    res.status(401).json({ error: 'unauthenticated' })
    return null
  }
  if (user.role !== 'OWNER') {
    res.status(403).json({ error: 'forbidden' })
    return null
  }
  // Ép 2FA (G6): OWNER chưa có TOTP đã xác nhận ⇒ 403
  // MFA_REQUIRED (passkey KHÔNG tính - xem hasConfirmedTotp); lỗi DB ⇒ 503. Các route /totp/* và /passkey/register-* KHÔNG
  // đi qua requireOwner nên vẫn mở để OWNER tự bật 2FA.
  if (!(await requireSecondFactor(user, res))) return null
  return user
}

/**
 * Nhật ký bất biến cho thao tác lên tài khoản. Bảng mang tên `TrustAuditLog` vì
 * sinh ra cùng Con dấu tín nhiệm; Con dấu đã gỡ nhưng bảng ĐƯỢC GIỮ vì đây là
 * người dùng còn lại của nó (đừng DROP cùng các bảng trust).
 */
const auditUser = (
  actor: { id: string; displayName: string | null; username: string },
  action: string,
  targetId: string,
  targetLabel: string,
  note?: string
) =>
  prisma.trustAuditLog.create({
    data: {
      actorId: actor.id,
      actorName: actor.displayName || actor.username,
      action,
      targetType: 'User',
      targetId,
      targetLabel,
      note: note || null,
    },
  })

/** Giữ nhật ký bảo mật 90 ngày. */
const SECURITY_EVENT_RETENTION_MS = 90 * 24 * 60 * 60 * 1000

/**
 * Ghi một sự kiện bảo mật cho tài khoản. FIRE-AND-FORGET: ghi log hỏng KHÔNG
 * được làm hỏng thao tác đã thành công (đăng nhập, đổi mật khẩu...). `actor` khác
 * chủ ⇒ hành động do admin thực hiện lên tài khoản người khác.
 *
 * Trả Promise (KHÔNG BAO GIỜ reject) cho nơi dùng sự kiện làm BỘ ĐẾM và phải
 * `await` nó: `verify/code/send` đếm `verify_code_sent` cho trần ngày - không đợi
 * thì lượt gửi kế tiếp đếm trước khi dòng này kịp ghi, và gửi dồn dập lọt quá trần
 * (đã thấy ở CI: `verifyCode.test.ts` "quá trần ngày" ra 200, phiếu 20261106-05).
 */
function logSecurity(
  userId: string,
  type: string,
  req: Request,
  opts: { actor?: { id: string; displayName: string | null; username: string }; note?: string } = {}
): Promise<void> {
  const ip = callerIp(req.headers as Record<string, unknown>, req.ip || '')
  const country = callerCountry(req.headers as Record<string, unknown>)
  const userAgent = str(req.get('user-agent') || '', 400)
  return (
    prisma.securityEvent
      .create({
        data: {
          userId,
          type,
          ip: ip || null,
          country,
          userAgent: userAgent || null,
          actorId: opts.actor ? opts.actor.id : null,
          actorName: opts.actor ? opts.actor.displayName || opts.actor.username : null,
          note: opts.note || null,
        },
      })
      // Prune ngay của CHÍNH tài khoản này: nhật ký cũ hơn 90 ngày bị xoá. Giữ ở
      // đường ghi (bounded theo user, dùng index [userId, createdAt]) thay vì một
      // cron riêng - Render free không có chỗ chạy cron thường trực.
      .then(() =>
        prisma.securityEvent.deleteMany({
          where: { userId, createdAt: { lt: new Date(Date.now() - SECURITY_EVENT_RETENTION_MS) } },
        })
      )
      .then(() => undefined)
      .catch((e) => console.error('[auth] logSecurity hỏng:', e instanceof Error ? e.message : e))
  )
}

/**
 * Gửi thư CẢNH BÁO bảo mật (fire-and-forget). Khác `sendMail` trần: gói sẵn khuôn
 * "nếu không phải bạn thì làm gì". Dùng cho các sự kiện nhạy cảm mà chủ tài khoản
 * cần biết ngay cả khi CHÍNH họ vừa làm - vì nếu KHÔNG phải họ thì đây là tín
 * hiệu duy nhất họ nhận được.
 */
function sendAlert(
  user: { email: string; displayName: string | null; username: string },
  title: string,
  context?: string,
  notMeUrl?: string
): void {
  sendMail(
    user.email,
    `Cảnh báo bảo mật: ${title}`,
    securityAlertHtml(user.displayName || user.username, title, context, notMeUrl),
    'security_alert'
  ).catch((e) => console.error('[auth] sendAlert hỏng:', e instanceof Error ? e.message : e))
}

/**
 * Đăng nhập từ thiết bị/vị trí LẠ thì gửi cảnh báo. Quy tắc "lạ" nằm ở
 * `device.ts` cùng lý do của nó - tóm tắt: trùng IP, HOẶC trùng dòng thiết bị và
 * trùng quốc gia, thì coi là quen. Fire-and-forget và fail-safe: không có tín
 * hiệu nào thì bỏ qua (không đoán bừa), lỗi truy vấn không chặn đăng nhập.
 */
async function alertIfNewDevice(
  user: { id: string; email: string; displayName: string | null; username: string },
  req: Request
): Promise<void> {
  try {
    const cur = {
      ip: callerIp(req.headers as Record<string, unknown>, req.ip || '') || null,
      country: callerCountry(req.headers as Record<string, unknown>),
      userAgent: str(req.get('user-agent') || '', 200) || null,
    }
    // Trần 200: đủ để một thiết bị quen xuất hiện ít nhất một lần, và giữ truy
    // vấn nằm gọn trong chỉ mục [userId, createdAt]. Không có trần thì tài khoản
    // dùng lâu năm kéo về hàng nghìn hàng ở MỖI lượt đăng nhập.
    const past = await prisma.securityEvent.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { ip: true, country: true, userAgent: true },
    })
    if (!shouldAlertNewDevice(past, cur)) return

    const where = [cur.ip ? `IP: ${cur.ip}` : null, cur.country ? `Quốc gia: ${cur.country}` : null]
      .filter(Boolean)
      .join(' · ')
    // P1.5: nút "Không phải tôi" - token dùng một lần, 7 ngày. Trang đích CHỈ
    // tiêu thụ token khi người dùng BẤM nút (POST), không phải khi mở liên kết:
    // trình quét thư tự mở mọi liên kết, và một GET tự thu hồi phiên sẽ đăng xuất
    // chính chủ ở mỗi lần đăng nhập máy mới.
    const revoke = await issueToken(user.id, 'SESSION_REVOKE')
    sendAlert(
      user,
      'Có đăng nhập mới từ thiết bị hoặc vị trí chưa từng thấy',
      [deviceLabel(cur.userAgent), where].filter(Boolean).join(' · '),
      `${idUrl()}/revoke-sessions?token=${revoke.raw}`
    )
    // Ghi lại chính lượt cảnh báo này. Hai công dụng, và cái thứ hai mới là lý do
    // chính: nó đưa thiết bị vừa báo vào tập "đã thấy", nên một thiết bị mới chỉ
    // sinh ĐÚNG MỘT thư dù người dùng đăng nhập lại bao nhiêu lần sau đó.
    logSecurity(user.id, 'new_device_alert', req, { note: deviceLabel(cur.userAgent) })
  } catch (e) {
    console.error('[auth] alertIfNewDevice hỏng:', e instanceof Error ? e.message : e)
  }
}

/**
 * P1.4: đối chiếu lại mật khẩu với HIBP lúc đăng nhập bằng mật khẩu, khi lần kiểm
 * trước đã quá 30 ngày (hoặc chưa từng). Đây là chỗ DUY NHẤT thấy được mật khẩu
 * của tài khoản cũ - mật khẩu đặt trước khi có kiểm HIBP, hoặc lộ SAU khi đặt.
 *
 * Fire-and-forget: KHÔNG chặn đăng nhập (lộ thì thẻ "Mức an toàn" nhắc đổi), và
 * HIBP không trả lời thì không ghi gì - lần sau thử lại.
 */
const BREACH_RECHECK_MS = 30 * 24 * 60 * 60 * 1000
function recheckBreachOnLogin(
  user: { id: string; passwordCheckedAt?: Date | null },
  password: string
): void {
  const last = user.passwordCheckedAt?.getTime() ?? 0
  if (Date.now() - last < BREACH_RECHECK_MS) return
  checkPasswordBreach(password)
    .then((r) => {
      if (r === null) return
      return prisma.user.update({ where: { id: user.id }, data: breachStamp(r) }).then(() => {
        if (r) console.warn(`[auth] mật khẩu của ${user.id} nằm trong kho rò rỉ HIBP`)
      })
    })
    .catch((e) => console.error('[auth] kiểm lại HIBP hỏng:', e instanceof Error ? e.message : e))
}

/**
 * Ghi nhận MỘT lần đăng nhập thành công - chỗ DUY NHẤT làm việc đó.
 *
 * Gom lại vì ba đường đăng nhập (mật khẩu, passkey, OAuth) phải làm đúng cùng
 * một bộ ba việc, và trước đợt này **đường OAuth không làm việc nào cả**:
 * `oauth/upsert` với tài khoản đã liên kết chạy `if (linked) return` là xong.
 * Hệ quả sống nhiều tháng mà không ai thấy - cột "Đăng nhập gần nhất" của trang
 * quản trị VĨNH VIỄN trống với mọi tài khoản chỉ dùng GitHub/Google, và
 * `/settings/security` của họ không có dòng nào. Không có gì báo lỗi, vì không
 * ghi gì cả thì cũng không hỏng gì cả.
 *
 * Thêm một phương pháp đăng nhập mới ⇒ gọi hàm này, đừng chép lại ba lời gọi.
 */
async function recordLogin(
  user: { id: string; email: string; displayName: string | null; username: string },
  req: Request,
  method: string
): Promise<void> {
  const ip = callerIp(req.headers as Record<string, unknown>, req.ip || '')
  await noteAccountSuccess(user.id, {
    method,
    ip: ip || null,
    country: callerCountry(req.headers as Record<string, unknown>),
  })
  // Kiểm thiết bị lạ TRƯỚC khi ghi sự kiện login này: ghi trước thì chính IP
  // hiện tại đã "từng thấy" và không cảnh báo lần nào.
  void alertIfNewDevice(user, req)
  logSecurity(user.id, 'login', req, { note: method === 'password' ? undefined : method })
}

/**
 * Xử lý vòng đời tài khoản tại thời điểm đăng nhập THÀNH CÔNG (mật khẩu/passkey
 * đã đúng). Gọi TRƯỚC khi ghi nhận đăng nhập:
 *  - Hẹn xoá đã quá hạn ⇒ purge tài khoản, trả 'purged' (người gọi từ chối đăng nhập).
 *  - Hẹn xoá còn trong hạn ⇒ huỷ hẹn + khôi phục, trả 'cancelled'.
 *  - Chỉ vô hiệu hoá ⇒ khôi phục, trả 'reactivated'.
 *  - Bình thường ⇒ 'ok'.
 */
async function handleLifecycleOnLogin(
  user: { id: string; deactivatedAt: Date | null; deletionScheduledAt: Date | null },
  req: Request
): Promise<'ok' | 'purged' | 'cancelled' | 'reactivated'> {
  if (user.deletionScheduledAt) {
    if (user.deletionScheduledAt.getTime() <= Date.now()) {
      // Quá ân hạn: xoá thật. Bài viết giữ lại (Post.authorId ON DELETE SET NULL);
      // dữ liệu chặn xoá thì nuốt lỗi - tài khoản vẫn vô hiệu hoá nên vô hại.
      try {
        await prisma.user.delete({ where: { id: user.id } })
      } catch {
        /* linked records chặn xoá - để lần sau, tài khoản vẫn không vào được */
      }
      return 'purged'
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { deletionScheduledAt: null, deactivatedAt: null },
    })
    logSecurity(user.id, 'account_reactivated', req, { note: 'huỷ hẹn xoá khi đăng nhập' })
    return 'cancelled'
  }
  if (user.deactivatedAt) {
    await prisma.user.update({ where: { id: user.id }, data: { deactivatedAt: null } })
    logSecurity(user.id, 'account_reactivated', req)
    return 'reactivated'
  }
  return 'ok'
}

/** Hình dạng sự kiện bảo mật trả ra ngoài. IP/UA chỉ chủ tài khoản và OWNER đọc. */
const publicSecurityEvent = (e: {
  id: string
  type: string
  ip: string | null
  userAgent: string | null
  actorId: string | null
  actorName: string | null
  note: string | null
  createdAt: Date
}) => ({
  id: e.id,
  type: e.type,
  ip: e.ip,
  userAgent: e.userAgent,
  byAdmin: e.actorId != null,
  actorName: e.actorName,
  note: e.note,
  createdAt: e.createdAt,
})

const SECURITY_EVENT_SELECT = {
  id: true,
  type: true,
  ip: true,
  userAgent: true,
  actorId: true,
  actorName: true,
  note: true,
  createdAt: true,
} as const

/**
 * P1.1 - "Mức an toàn" của chính tài khoản: SỰ KIỆN THÔ, không phải chữ hiển thị
 * (nhãn, nút "làm ngay" nằm ở trang). Mỗi mục là một thứ đo được trong DB, không
 * suy đoán: `password.breached` chỉ có nghĩa khi `checkedAt` khác null - HIBP
 * không trả lời thì không có kết luận, và trang phải nói "chưa rõ".
 */
app.post(
  '/api/identity/security/posture',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const [totp, passkeys, backupLeft] = await Promise.all([
      prisma.totpCredential.findUnique({
        where: { userId: user.id },
        select: { confirmedAt: true },
      }),
      prisma.webAuthnCredential.count({ where: { userId: user.id } }),
      prisma.backupCode.count({ where: { userId: user.id, usedAt: null } }),
    ])
    const totpOn = Boolean(totp?.confirmedAt)
    return res.json({
      emailVerified: Boolean(user.emailVerifiedAt),
      totp: totpOn,
      passkeys,
      backupCodesRemaining: totpOn ? backupLeft : null,
      password: {
        set: Boolean(user.passwordHash),
        checkedAt: user.passwordCheckedAt ? user.passwordCheckedAt.toISOString() : null,
        breached: user.passwordCheckedAt ? user.passwordBreached : null,
      },
    })
  })
)

/** Chính chủ: đăng xuất khỏi MỌI thiết bị. Tăng sessionVersion - mọi token đã
 *  phát (kể cả phiên đang gọi) mất hiệu lực. Client phải làm mới phiên sau đó. */
app.post(
  '/api/identity/security/revoke-all',
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const saved = await prisma.user.update({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
      select: { sessionVersion: true },
    })
    logSecurity(user.id, 'sessions_revoked', req)
    return res.json({ ok: true, sessionVersion: saved.sessionVersion })
  })
)

/** Chính chủ: nhật ký bảo mật của mình (mới nhất trước). */
app.post(
  '/api/identity/security/events',
  largePageRateLimit({
    name: 'security/events page_size lớn',
    identify: (req) => req.user?.preferred_username || req.user?.sub,
  }),
  asyncHandler(async (req, res) => {
    const user = await lookupUser(req)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    const paging = parsePaging(req.body ?? {})
    const where = { userId: user.id }
    const [total, rows] = await Promise.all([
      prisma.securityEvent.count({ where }),
      prisma.securityEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: paging.skip,
        take: paging.take,
        select: SECURITY_EVENT_SELECT,
      }),
    ])
    return res.json({ data: rows.map(publicSecurityEvent), meta: pageMeta(total, paging) })
  })
)

/**
 * Hình dạng an toàn của User để trả ra ngoài. Khai TƯỜNG MINH từng trường -
 * KHÔNG BAO GIỜ có `passwordHash`. Thêm cột bí mật vào model sau này sẽ không
 * tự lọt ra nếu ở đây không dùng phép trải.
 */
const publicUser = (u: {
  id: string
  username: string
  email: string
  displayName: string | null
  role: string
  emailVerifiedAt: Date | null
  createdAt: Date
  lastLoginAt: Date | null
  lastLoginIp?: string | null
  lastLoginCountry?: string | null
  lastLoginMethod?: string | null
  lockedUntil?: Date | null
  passwordHash?: string | null
  oauthAccounts?: Array<{ provider: string }>
  _count?: { passkeys: number }
  totp?: { confirmedAt: Date | null } | null
  deactivatedAt: Date | null
  deletionScheduledAt: Date | null
  suspendedAt?: Date | null
  suspendedReason?: string | null
}) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  displayName: u.displayName,
  role: u.role,
  emailVerified: u.emailVerifiedAt != null,
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt,
  lastLoginIp: u.lastLoginIp ?? null,
  lastLoginCountry: u.lastLoginCountry ?? null,
  lastLoginMethod: u.lastLoginMethod ?? null,
  lockedUntil: u.lockedUntil ?? null,
  // `passwordHash` KHÔNG bao giờ ra khỏi đây - chỉ dùng để biết CÓ hay KHÔNG.
  loginMethods:
    u.oauthAccounts && u._count
      ? loginMethodsOf({
          passwordHash: u.passwordHash ?? null,
          oauthAccounts: u.oauthAccounts,
          _count: u._count,
        })
      : undefined,
  twoFactorEnabled: u.totp?.confirmedAt != null,
  deactivatedAt: u.deactivatedAt,
  deletionScheduledAt: u.deletionScheduledAt,
  suspendedAt: u.suspendedAt ?? null,
  suspendedReason: u.suspendedReason ?? null,
})

const USER_SELECT = {
  id: true,
  username: true,
  email: true,
  displayName: true,
  role: true,
  emailVerifiedAt: true,
  createdAt: true,
  lastLoginAt: true,
  lastLoginIp: true,
  lastLoginCountry: true,
  lastLoginMethod: true,
  lockedUntil: true,
  passwordHash: true,
  deactivatedAt: true,
  deletionScheduledAt: true,
  suspendedAt: true,
  suspendedReason: true,
  oauthAccounts: { select: { provider: true } },
  _count: { select: { passkeys: true } },
  totp: { select: { confirmedAt: true } },
} as const

/**
 * NĂNG LỰC đăng nhập của một tài khoản: những cách người đó ĐĂNG NHẬP ĐƯỢC.
 *
 * Khác hẳn `lastLoginMethod`, thứ chỉ nói lần gần nhất họ dùng cách nào. Hai câu
 * hỏi khác nhau và trang quản trị cần cả hai: "ai đăng nhập được bằng GitHub"
 * (năng lực, dùng để lọc) và "lần cuối họ vào bằng gì" (dấu vết, dùng để đọc).
 * Trộn hai thứ là cách để bộ lọc "tài khoản GitHub" bỏ sót đúng những người có
 * GitHub nhưng lần cuối vào bằng mật khẩu.
 */
const loginMethodsOf = (u: {
  passwordHash: string | null
  oauthAccounts: Array<{ provider: string }>
  _count: { passkeys: number }
}): string[] => [
  ...(u.passwordHash ? ['password'] : []),
  ...(u._count.passkeys > 0 ? ['passkey'] : []),
  ...u.oauthAccounts.map((a) => a.provider),
]

/**
 * OWNER: liệt kê tài khoản.
 *
 * Phân trang theo DATA_TABLE.md mục 8. Trước đây route này lấy `take: 500` một
 * phát và trả MẢNG THUẦN - vượt trần cứng 200 của quy ước, và bảng phía giao
 * diện phải dựng 500 dòng cùng lúc.
 *
 * Phản hồi nay là `{ data, meta }`. Đó là thay đổi PHÁ VỠ với client cũ, nên
 * trang `/admin/accounts` phải đi cùng commit - không có bước trung gian nào
 * đọc được cả hai dạng.
 */
/** Mảng chuỗi đã lọc sạch từ body - bỏ giá trị lạ thay vì báo lỗi cả yêu cầu. */
const strList = (raw: unknown, allowed?: readonly string[]): string[] => {
  if (!Array.isArray(raw)) return []
  const out = raw
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 20)
  return allowed ? out.filter((v) => allowed.includes(v)) : out
}

const dateOrNull = (raw: unknown): Date | null => {
  if (typeof raw !== 'string' || !raw.trim()) return null
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Các trạng thái vận hành mà trang quản trị lọc theo. */
const USER_STATUSES = [
  'active',
  'deactivated',
  'scheduled_deletion',
  'locked',
  'unverified',
] as const

/**
 * Dựng điều kiện lọc cho bảng tài khoản.
 *
 * Hai điểm dễ sai, cả hai đều im lặng:
 *
 *  1. `loginMethods` lọc theo NĂNG LỰC (đăng nhập được bằng gì), không theo
 *     `lastLoginMethod` (lần cuối dùng gì). Lọc nhầm sang cột kia thì "tài khoản
 *     GitHub" bỏ sót đúng những người có GitHub nhưng lần cuối vào bằng mật khẩu
 *     - và kết quả vẫn ra một danh sách trông hợp lý.
 *  2. Phép ĐẾM phải dùng chính điều kiện này. Đếm bằng `where` khác là dòng tóm
 *     tắt nói một đằng, bảng hiện một nẻo.
 */
function buildUserFilter(body: Record<string, unknown>): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = []

  const q = str(body.q, 120).trim()
  if (q) {
    // `insensitive` là của Postgres, không phải mặc định của Prisma. Không có nó
    // thì tìm "Alice" không ra "alice" và trông như dữ liệu bị thiếu.
    and.push({
      OR: [
        { username: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { displayName: { contains: q, mode: 'insensitive' } },
      ],
    })
  }

  const roles = strList(body.role, ROLES)
  if (roles.length) and.push({ role: { in: roles as Role[] } })

  const countries = strList(body.country).map((c) => c.toUpperCase())
  if (countries.length) and.push({ lastLoginCountry: { in: countries } })

  const ip = str(body.ip, 45).trim()
  // Tiền tố chứ không phải bằng đúng: điều tra thường bắt đầu từ một dải
  // ("203.0.113." là cả mạng con), và gõ đủ IP thì `startsWith` vẫn khớp.
  if (ip) and.push({ lastLoginIp: { startsWith: ip } })

  const methods = strList(body.loginMethods)
  if (methods.length) {
    and.push({
      OR: methods.map((m): Prisma.UserWhereInput => {
        if (m === 'password') return { passwordHash: { not: null } }
        if (m === 'passkey') return { passkeys: { some: {} } }
        return { oauthAccounts: { some: { provider: m } } }
      }),
    })
  }

  const now = new Date()
  for (const st of strList(body.status, USER_STATUSES)) {
    if (st === 'active') {
      and.push({ deactivatedAt: null, deletionScheduledAt: null })
    } else if (st === 'deactivated') {
      and.push({ deactivatedAt: { not: null } })
    } else if (st === 'scheduled_deletion') {
      and.push({ deletionScheduledAt: { not: null } })
    } else if (st === 'locked') {
      // Đang khoá NGAY BÂY GIỜ, không phải "từng bị khoá": `lockedUntil` trong
      // quá khứ nghĩa là khoá đã hết hạn.
      and.push({ lockedUntil: { gt: now } })
    } else if (st === 'unverified') {
      and.push({ emailVerifiedAt: null })
    }
  }

  const createdFrom = dateOrNull(body.createdFrom)
  const createdTo = dateOrNull(body.createdTo)
  if (createdFrom || createdTo) {
    and.push({
      createdAt: {
        ...(createdFrom ? { gte: createdFrom } : {}),
        ...(createdTo ? { lte: createdTo } : {}),
      },
    })
  }

  const loginFrom = dateOrNull(body.lastLoginFrom)
  const loginTo = dateOrNull(body.lastLoginTo)
  if (loginFrom || loginTo) {
    and.push({
      lastLoginAt: {
        ...(loginFrom ? { gte: loginFrom } : {}),
        ...(loginTo ? { lte: loginTo } : {}),
      },
    })
  }

  return and.length ? { AND: and } : {}
}

/**
 * Số đếm cho các chip lọc, tính TRÊN bộ lọc hiện tại.
 *
 * Đếm trên toàn bảng thì các con số không đổi khi lọc, và người dùng đọc chúng
 * như lời hứa "chọn thêm cái này sẽ ra ngần này" - một lời hứa sai.
 */
async function userFacets(where: Prisma.UserWhereInput) {
  const [byRole, byCountry] = await Promise.all([
    prisma.user.groupBy({ by: ['role'], where, _count: { _all: true } }),
    prisma.user.groupBy({
      by: ['lastLoginCountry'],
      where: { AND: [where, { lastLoginCountry: { not: null } }] },
      _count: { _all: true },
      orderBy: { _count: { lastLoginCountry: 'desc' } },
      take: 20,
    }),
  ])
  return {
    role: byRole.map((r) => ({ value: r.role, count: r._count._all })),
    country: byCountry.map((r) => ({ value: r.lastLoginCountry as string, count: r._count._all })),
  }
}

app.post(
  '/api/identity/useradmin/list',
  largePageRateLimit({
    name: 'useradmin/list page_size lớn',
    identify: (req) => req.user?.preferred_username || req.user?.sub,
  }),
  asyncHandler(async (req, res) => {
    if (!(await requireOwner(req, res))) return
    const paging = parsePaging(req.body ?? {})
    const where = buildUserFilter(req.body ?? {})
    const [total, rows, unfiltered, facets] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: paging.skip,
        take: paging.take,
        select: USER_SELECT,
      }),
      // Tổng TRƯỚC khi lọc: dòng tóm tắt cần nói "12 / 42 (lọc từ 128)", và
      // không có số này thì người dùng không biết bộ lọc đang giấu bao nhiêu.
      prisma.user.count(),
      userFacets(where),
    ])
    // Trang vượt quá trang cuối trả mảng rỗng kèm meta ĐÚNG, không phải 404.
    return res.json({
      data: rows.map(publicUser),
      meta: pageMeta(total, paging),
      total_unfiltered: unfiltered,
      facets,
    })
  })
)

/** OWNER: tạo tài khoản mới. Email đặt sẵn xác minh - đây là tài khoản nội bộ
 *  do owner cấp, không đi qua luồng gửi thư xác minh. */
app.post(
  '/api/identity/useradmin/create',
  asyncHandler(async (req, res) => {
    const actor = await requireOwner(req, res)
    if (!actor) return

    const username = str(req.body?.username, 40).trim().toLowerCase()
    const email = str(req.body?.email, 200).trim().toLowerCase()
    const displayName = str(req.body?.displayName, 80).trim() || username
    const password = str(req.body?.password, 400)
    const role = str(req.body?.role, 20)

    if (!USERNAME_RE.test(username)) return res.status(400).json({ error: 'invalid_username' })
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'invalid_email' })
    if (!isAssignableRole(role)) return res.status(400).json({ error: 'invalid_role' })
    const pwProblem = checkPasswordPolicy(password)
    if (pwProblem) return res.status(400).json({ error: 'weak_password', detail: pwProblem })
    const breach = await checkPasswordBreach(password)
    if (breach) return res.status(400).json({ error: 'weak_password', detail: 'breached' })

    // Công cụ quản trị nội bộ: nói thẳng khi trùng. Khác form đăng ký công khai
    // (nơi trùng email bị giấu để không thành máy dò tài khoản) - ở đây chỉ OWNER
    // gọi được, không có gì để dò.
    if (await prisma.user.findUnique({ where: { username }, select: { id: true } })) {
      return res.status(409).json({ error: 'username_taken' })
    }
    if (await findEmailOwnerId(email)) {
      return res.status(409).json({ error: 'email_taken' })
    }

    const user = await prisma.user.create({
      data: {
        username,
        email,
        displayName,
        passwordHash: await hashPassword(password),
        ...breachStamp(breach),
        role,
        emailVerifiedAt: new Date(),
      },
      select: USER_SELECT,
    })
    await auditUser(actor, 'user.create', user.id, username, `role=${role}`)
    return res.status(201).json(publicUser(user))
  })
)

/** OWNER: đổi tên hiển thị. "Chỉnh sửa" ở mức an toàn - KHÔNG đổi email/mật khẩu
 *  qua đây (đổi email là đường chiếm tài khoản, mật khẩu có luồng đặt lại riêng). */
app.post(
  '/api/identity/useradmin/update',
  asyncHandler(async (req, res) => {
    const actor = await requireOwner(req, res)
    if (!actor) return

    const id = str(req.body?.id, 60)
    const displayName = str(req.body?.displayName, 80).trim()
    if (!displayName) return res.status(400).json({ error: 'invalid_displayName' })

    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } })
    if (!target) return res.status(404).json({ error: 'not_found' })
    if (target.role === 'OWNER' && target.id !== actor.id) {
      return res.status(403).json({ error: 'cannot_target_owner' })
    }

    const user = await prisma.user.update({
      where: { id },
      data: { displayName },
      select: USER_SELECT,
    })
    await auditUser(actor, 'user.update', id, user.username)
    return res.json(publicUser(user))
  })
)

/** OWNER: phân quyền / thu hồi vai trò (đặt về MEMBER). KHÔNG cấp được OWNER.
 *  Đòi step-up (TOTP < 5 phút) - xem `POST /api/identity/step-up`. */
app.post(
  '/api/identity/useradmin/role',
  asyncHandler(async (req, res) => {
    const actor = await requireOwner(req, res)
    if (!actor) return

    const id = str(req.body?.id, 60)
    const role = str(req.body?.role, 20)
    if (!isAssignableRole(role)) return res.status(400).json({ error: 'invalid_role' })

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, username: true, email: true, displayName: true },
    })
    if (!target) return res.status(404).json({ error: 'not_found' })
    if (target.id === actor.id) return res.status(400).json({ error: 'cannot_change_self' })
    if (target.role === 'OWNER') return res.status(403).json({ error: 'cannot_target_owner' })
    // Step-up (G7): đổi vai trò là đường LEO THANG ĐẶC QUYỀN - cookie phiên bị
    // đánh cắp không được đủ để cấp ADMIN cho tài khoản khác. Kiểm SAU các lỗi
    // đầu vào để người dùng không bị đòi mã TOTP cho một yêu cầu vốn đã hỏng.
    if (!requireStepUp(req, res, actor)) return

    const user = await prisma.user.update({ where: { id }, data: { role }, select: USER_SELECT })
    await auditUser(actor, 'user.role', id, target.username, `${target.role} -> ${role}`)
    logSecurity(id, 'role_changed', req, { actor, note: `${target.role} → ${role}` })
    sendAlert(target, 'Vai trò tài khoản vừa được thay đổi', `${target.role} → ${role}`)
    return res.json(publicUser(user))
  })
)

/** OWNER: thu hồi mọi phiên của một tài khoản (đăng xuất mọi thiết bị). Tăng
 *  sessionVersion - mọi token đã phát mất hiệu lực ngay. */
app.post(
  '/api/identity/useradmin/revoke',
  asyncHandler(async (req, res) => {
    const actor = await requireOwner(req, res)
    if (!actor) return

    const id = str(req.body?.id, 60)
    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, username: true },
    })
    if (!target) return res.status(404).json({ error: 'not_found' })
    if (target.role === 'OWNER' && target.id !== actor.id) {
      return res.status(403).json({ error: 'cannot_target_owner' })
    }

    await prisma.user.update({ where: { id }, data: { sessionVersion: { increment: 1 } } })
    await auditUser(actor, 'user.revoke_sessions', id, target.username)
    logSecurity(id, 'sessions_revoked', req, { actor })
    return res.json({ ok: true })
  })
)

/** Trần độ dài lý do tạm khoá (hiển thị cho chính chủ + ghi nhật ký). */
const SUSPEND_REASON_MAX = 500

/**
 * OWNER: TẠM KHOÁ / GỠ tạm khoá (LG3, AUTH_AND_ACCOUNT 9.2 - "Quản trị viên" vào, "Quản trị
 * viên gỡ" ra). Body `{ id, suspended: boolean, reason }`; lý do BẮT BUỘC cả khi đặt lẫn gỡ -
 * nhật ký kiểm toán phải trả lời được "vì sao".
 *
 * KHÔNG thu hồi phiên: tài khoản bị tạm khoá vẫn đăng nhập, xem nội dung và xuất dữ liệu được
 * (mục 10); cổng ở `@tsumind/auth` chặn mọi đường ghi bằng 403 `account_suspended`. App nhận
 * `status: suspended` từ userinfo/JWS quyền lợi.
 *
 * Nhật ký: TrustAuditLog (bất biến, chuỗi băm, không bị dọn ⇒ giữ quá 12 tháng) ghi ai, từ
 * trạng thái nào sang trạng thái nào, lý do, IP; thời điểm là `createdAt` do trigger đặt.
 * Đòi step-up: cookie bị đánh cắp không được đủ để khoá hàng loạt tài khoản người khác.
 */
app.post(
  '/api/identity/useradmin/suspend',
  asyncHandler(async (req, res) => {
    const actor = await requireOwner(req, res)
    if (!actor) return

    const id = str(req.body?.id, 60)
    const suspended = req.body?.suspended
    const reason = str(req.body?.reason, SUSPEND_REASON_MAX + 1).trim()
    if (typeof suspended !== 'boolean') return res.status(400).json({ error: 'invalid_suspended' })
    if (!reason) return res.status(400).json({ error: 'reason_required' })
    if (reason.length > SUSPEND_REASON_MAX)
      return res.status(400).json({ error: 'reason_too_long' })

    const target = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        username: true,
        email: true,
        displayName: true,
        ...STATUS_SELECT,
      },
    })
    if (!target) return res.status(404).json({ error: 'not_found' })
    if (target.id === actor.id) return res.status(400).json({ error: 'cannot_change_self' })
    if (target.role === 'OWNER') return res.status(403).json({ error: 'cannot_target_owner' })
    if (Boolean(target.suspendedAt) === suspended) {
      return res.status(409).json({ error: suspended ? 'already_suspended' : 'not_suspended' })
    }
    if (!requireStepUp(req, res, actor)) return

    const now = new Date()
    const before = accountStatus(target, now).status
    const user = await prisma.user.update({
      where: { id },
      data: suspended
        ? { suspendedAt: now, suspendedReason: reason }
        : { suspendedAt: null, suspendedReason: null },
      select: USER_SELECT,
    })
    const after = accountStatus({ ...target, suspendedAt: user.suspendedAt }, now).status
    const ip = callerIp(req.headers as Record<string, unknown>, req.ip || '') || 'không rõ'
    await auditUser(
      actor,
      suspended ? 'user.suspend' : 'user.unsuspend',
      id,
      target.username,
      `${before} -> ${after} | lý do: ${reason} | ip: ${ip}`
    )
    logSecurity(id, suspended ? 'account_suspended' : 'account_unsuspended', req, {
      actor,
      note: reason,
    })
    sendAlert(
      target,
      suspended ? 'Tài khoản của bạn đang bị tạm khoá' : 'Tài khoản của bạn đã được gỡ tạm khoá',
      suspended
        ? `Lý do: ${reason}. Bạn vẫn đăng nhập, xem nội dung và xuất dữ liệu được; các thao tác ghi bị chặn cho tới khi quản trị gỡ khoá.`
        : `Lý do: ${reason}.`
    )
    return res.json(publicUser(user))
  })
)

/** OWNER: xoá tài khoản. Bài viết của họ còn lại (Post.authorId ON DELETE SET
 *  NULL). Nếu tài khoản có dữ liệu liên kết chặn xoá thì trả 409 thay vì nổ -
 *  owner nên thu hồi vai trò + phiên. */
app.post(
  '/api/identity/useradmin/delete',
  asyncHandler(async (req, res) => {
    const actor = await requireOwner(req, res)
    if (!actor) return

    const id = str(req.body?.id, 60)
    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, username: true },
    })
    if (!target) return res.status(404).json({ error: 'not_found' })
    if (target.id === actor.id) return res.status(400).json({ error: 'cannot_delete_self' })
    if (target.role === 'OWNER') return res.status(403).json({ error: 'cannot_target_owner' })
    // Step-up (G7): xoá là thao tác không hoàn tác được.
    if (!requireStepUp(req, res, actor)) return

    try {
      await prisma.user.delete({ where: { id } })
    } catch (e) {
      const code = (e as { code?: string })?.code
      if (code === 'P2003' || code === 'P2014') {
        return res.status(409).json({ error: 'has_linked_records' })
      }
      throw e
    }
    await auditUser(actor, 'user.delete', id, target.username)
    return res.json({ ok: true })
  })
)

// Xác thực cho nhánh bí danh thư.
//
// ⚠️ auth-service gắn `auth` theo TỪNG NHÁNH (xem loạt `app.use('/api/identity/...', auth)`
// rải khắp file này), nên thêm một nhánh riêng tư mà quên dòng này là route đó
// KHÔNG có `req.user` và mọi lời gọi trả 401 - kể cả của OWNER. Bản đầu của đợt
// này đã quên đúng dòng này. May là nó hỏng ĐÓNG chứ không mở, nhưng triệu
// chứng ("OWNER cũng bị 401") trông y hệt hỏng cấu hình danh tính.
app.use('/api/identity/alias', consoleRateLimit, auth, consoleGate)

// ---------------------------------------------------------------------------
// Bí danh thư nội bộ `*@tsudev.com` (Cloudflare Email Routing).
//
// ⚠️ Tên route CỐ Ý chỉ có HAI đoạn (`alias/list`, không phải
// `useradmin/alias/list`): proxy `apps/console/pages/api/account/[...path].ts`
// từ chối mọi đường dẫn quá hai đoạn (`parts.length > 2`). Đặt tên ba đoạn thì
// route sống ở đây mà trang nhận 404, và 404 đó trông y hệt "chưa làm xong".
//
// Cả bốn route đòi OWNER: bí danh thư là bề mặt nhận thư của tổ chức, không
// phải tiện nghi cá nhân.
// ---------------------------------------------------------------------------

/** Hình dạng trả ra ngoài, kèm cờ nói bí danh đã sống thật bên Cloudflare chưa. */
const publicAlias = (a: {
  id: string
  localPart: string
  destination: string
  cfRuleId: string | null
  enabled: boolean
  createdAt: Date
  user?: { id: string; username: string } | null
}) => ({
  id: a.id,
  localPart: a.localPart,
  address: cfMail.addressOf(a.localPart),
  destination: a.destination,
  // `live=false` nghĩa là bảng có mà Cloudflare không: thư gửi tới sẽ bị trả
  // về. Trạng thái này PHẢI nhìn thấy được, đừng gộp nó vào `enabled`.
  live: a.cfRuleId != null,
  enabled: a.enabled,
  createdAt: a.createdAt,
  user: a.user ? { id: a.user.id, username: a.user.username } : null,
})

const ALIAS_SELECT = {
  id: true,
  localPart: true,
  destination: true,
  cfRuleId: true,
  enabled: true,
  createdAt: true,
  user: { select: { id: true, username: true } },
} as const

app.post(
  '/api/identity/alias/list',
  largePageRateLimit({
    name: 'alias/list page_size lớn',
    identify: (req) => req.user?.preferred_username || req.user?.sub,
  }),
  asyncHandler(async (req, res) => {
    if (!(await requireOwner(req, res))) return
    const paging = parsePaging(req.body ?? {})
    const userId = str(req.body?.userId, 60)
    const where = userId ? { userId } : {}
    const [total, rows] = await Promise.all([
      prisma.emailAlias.count({ where }),
      prisma.emailAlias.findMany({
        where,
        orderBy: { localPart: 'asc' },
        skip: paging.skip,
        take: paging.take,
        select: ALIAS_SELECT,
      }),
    ])
    return res.json({
      data: rows.map(publicAlias),
      meta: pageMeta(total, paging),
      domain: cfMail.mailDomain(),
      // Trả lý do CỤ THỂ thay vì chỉ `configured: false`: "Chưa cấu hình:
      // CF_ZONE_ID" tự nó là hướng dẫn sửa, còn một cờ boolean thì không.
      configProblem: cfMail.configProblem(),
    })
  })
)

app.post(
  '/api/identity/alias/create',
  asyncHandler(async (req, res) => {
    if (!(await requireOwner(req, res))) return

    const localPart = str(req.body?.localPart, 40).trim().toLowerCase()
    const destination = str(req.body?.destination, 200).trim().toLowerCase()
    const userId = str(req.body?.userId, 60) || null

    if (!cfMail.LOCAL_PART_RE.test(localPart)) {
      return res.status(400).json({ error: 'invalid_local_part' })
    }
    if (!EMAIL_RE.test(destination)) return res.status(400).json({ error: 'invalid_destination' })
    if (cfMail.configProblem()) {
      // Từ chối TRƯỚC khi ghi. Ghi vào bảng rồi mới phát hiện không gọi được
      // Cloudflare sẽ để lại một bí danh chết mà giao diện hiện như đã tạo.
      return res.status(503).json({ error: 'not_configured', detail: cfMail.configProblem() })
    }
    if (await prisma.emailAlias.findUnique({ where: { localPart } })) {
      return res.status(409).json({ error: 'alias_taken' })
    }
    if (
      userId &&
      !(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))
    ) {
      return res.status(404).json({ error: 'not_found' })
    }

    // Cloudflare TRƯỚC, DB sau. Ngược lại thì lỗi mạng để lại một hàng nói bí
    // danh tồn tại trong khi không có quy tắc nào - và hình dạng hỏng đó im
    // lặng (thư bị trả về ở đâu đó, không ai thấy log).
    let rule: cfMail.AliasRule
    try {
      rule = await cfMail.createRule(localPart, destination)
    } catch (e) {
      return res
        .status(502)
        .json({ error: 'cloudflare_failed', detail: (e as Error).message.slice(0, 300) })
    }

    const alias = await prisma.emailAlias.create({
      data: { localPart, destination, cfRuleId: rule.id, userId },
      select: ALIAS_SELECT,
    })
    return res.status(201).json(publicAlias(alias))
  })
)

app.post(
  '/api/identity/alias/delete',
  asyncHandler(async (req, res) => {
    if (!(await requireOwner(req, res))) return
    const id = str(req.body?.id, 60)
    const alias = await prisma.emailAlias.findUnique({ where: { id }, select: ALIAS_SELECT })
    if (!alias) return res.status(404).json({ error: 'not_found' })

    if (alias.cfRuleId) {
      try {
        await cfMail.deleteRule(alias.cfRuleId)
      } catch (e) {
        // KHÔNG xoá hàng khi chưa xoá được quy tắc: xoá đi thì bí danh vẫn nhận
        // thư thật mà không còn chỗ nào trong hệ thống này biết nó tồn tại.
        return res
          .status(502)
          .json({ error: 'cloudflare_failed', detail: (e as Error).message.slice(0, 300) })
      }
    }
    await prisma.emailAlias.delete({ where: { id } })
    return res.json({ ok: true })
  })
)

/**
 * Đối soát với Cloudflare.
 *
 * Cần có vì Cloudflare là nguồn sự thật và người ta sửa được trực tiếp trên bảng
 * điều khiển bên đó. Không có thao tác này thì cách duy nhất phát hiện lệch là
 * có người báo "tôi không nhận được thư".
 *
 * Chỉ ĐỌC rồi báo cáo, KHÔNG tự sửa: tự xoá hàng theo Cloudflare sẽ mất liên kết
 * bí danh ↔ tài khoản mà chỉ bảng này có, còn tự tạo lại quy tắc bên đó là ghi
 * vào hạ tầng thư dựa trên một bản sao có thể đã cũ. Người vận hành quyết định.
 */
app.post(
  '/api/identity/alias/sync',
  asyncHandler(async (req, res) => {
    if (!(await requireOwner(req, res))) return
    if (cfMail.configProblem()) {
      return res.status(503).json({ error: 'not_configured', detail: cfMail.configProblem() })
    }
    let rules: cfMail.AliasRule[]
    try {
      rules = await cfMail.listRules()
    } catch (e) {
      return res
        .status(502)
        .json({ error: 'cloudflare_failed', detail: (e as Error).message.slice(0, 300) })
    }
    const rows = await prisma.emailAlias.findMany({ select: ALIAS_SELECT })
    const byAddress = new Map(rules.map((r) => [r.address.toLowerCase(), r]))
    const known = new Set(rows.map((r) => cfMail.addressOf(r.localPart).toLowerCase()))

    return res.json({
      // Có ở đây, KHÔNG có bên Cloudflare ⇒ bí danh chết, thư bị trả về.
      missingAtCloudflare: rows
        .filter((r) => !byAddress.has(cfMail.addressOf(r.localPart).toLowerCase()))
        .map(publicAlias),
      // Có bên Cloudflare, KHÔNG có ở đây ⇒ ai đó tạo tay; đang nhận thư thật mà
      // trang này không biết.
      unknownAtCloudflare: rules.filter((r) => !known.has(r.address.toLowerCase())),
      // Cùng địa chỉ nhưng chuyển tiếp tới hộp thư khác nhau - nguy hiểm nhất
      // trong ba loại lệch, vì cả hai bên đều "có" nên nhìn qua thấy khớp.
      destinationMismatch: rows
        .map((r) => ({ row: r, rule: byAddress.get(cfMail.addressOf(r.localPart).toLowerCase()) }))
        .filter(
          (p) => p.rule && p.rule.destination.toLowerCase() !== p.row.destination.toLowerCase()
        )
        .map((p) => ({
          ...publicAlias(p.row),
          cloudflareDestination: p.rule?.destination ?? null,
        })),
      checkedAt: new Date(),
    })
  })
)

/** OWNER: nhật ký bảo mật xuyên tài khoản. Lọc theo `userId` nếu có, mặc định toàn bộ. */
app.post(
  '/api/identity/useradmin/security',
  largePageRateLimit({
    name: 'useradmin/security page_size lớn',
    identify: (req) => req.user?.preferred_username || req.user?.sub,
  }),
  asyncHandler(async (req, res) => {
    if (!(await requireOwner(req, res))) return
    const userId = str(req.body?.userId, 60)
    const paging = parsePaging(req.body ?? {})
    // Lọc theo tài khoản đổi TỔNG SỐ chứ không chỉ đổi danh sách - đếm phải
    // dùng ĐÚNG `where` của truy vấn, nếu không dòng tóm tắt nói "12 / 4.000"
    // trong khi bảng chỉ có 12 bản ghi.
    const where = userId ? { userId } : {}
    const [total, rows] = await Promise.all([
      prisma.securityEvent.count({ where }),
      prisma.securityEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: paging.skip,
        take: paging.take,
        select: {
          ...SECURITY_EVENT_SELECT,
          userId: true,
          user: { select: { username: true, displayName: true } },
        },
      }),
    ])
    return res.json({
      data: rows.map((e) => ({
        ...publicSecurityEvent(e),
        userId: e.userId,
        username: e.user.username,
        userDisplayName: e.user.displayName,
      })),
      meta: pageMeta(total, paging),
    })
  })
)

/**
 * URL công khai của site, dùng để dựng liên kết trong thư.
 *
 * KHÔNG có giá trị dự phòng cắm cứng. Một fallback sai ở đây nghĩa là thư đặt
 * lại mật khẩu mang liên kết trỏ vào hư không, mà lỗi đó chỉ lộ ra ở hộp thư
 * của người dùng - không log nào bắt được. Biến này do `npm run topology:gen`
 * sinh vào .env, và init() từ chối khởi động ở production nếu thiếu.
 */
function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_MAIN_URL || '').replace(/\/+$/, '')
}

// Lỗi không lường trước: ở production trả chuỗi chung, chi tiết chỉ vào log.
// err.message của Node hay mang theo đường dẫn tệp, tên bảng hoặc chuỗi kết nối.
const onError: ErrorRequestHandler = (err, req, res, next) => {
  console.error('[auth] lỗi không bắt được:', err instanceof Error ? err.stack : err)
  if (res.headersSent) return next(err)
  const detail = process.env.NODE_ENV === 'production' ? undefined : String(err?.message || err)
  res.status(500).json({ error: 'internal_error', detail })
}
app.use(onError)

/**
 * Chuẩn bị lúc khởi động: dọn token đã hết hạn và nhật ký thử đăng nhập cũ.
 *
 * backend-bundle gọi hàm này cho từng service ở chế độ gộp. Không có nó thì
 * hai bảng chỉ-ghi này lớn mãi - AuthToken hết hạn không còn dùng được nữa
 * nhưng vẫn là hash của thứ từng là bí mật, nên giữ lại là nợ chứ không phải
 * tài sản.
 */
export async function init(): Promise<void> {
  // P1.7: ném khi TURNSTILE_REQUIRED=1 mà thiếu khoá - CỐ Ý chặn khởi động.
  assertTurnstileConfig()
  // P4: thiếu khoá ký ⇒ OIDC tắt (503) kèm log, không chặn khởi động - xem oidc.ts.
  await initOidc()
  // Thiếu ở production = mọi liên kết trong thư đều hỏng, và hỏng ở một nơi
  // không quan sát được. Chết ồn ào lúc khởi động thay vì âm thầm lúc chạy -
  // cùng khuôn với khoá ký bản phát hành của content-service.
  if (process.env.NODE_ENV === 'production' && !siteUrl()) {
    throw new Error(
      '[auth] NEXT_PUBLIC_MAIN_URL bắt buộc ở production - liên kết trong thư dựng từ nó'
    )
  }
  try {
    const [tokens] = await Promise.all([
      prisma.authToken.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
      pruneAttempts(),
    ])
    if (tokens.count) console.log(`[auth] dọn ${tokens.count} token đã hết hạn`)
  } catch (e) {
    // Dọn rác hỏng không được chặn service khởi động.
    console.error('[auth] dọn lúc khởi động hỏng:', e instanceof Error ? e.message : e)
  }
}

export async function startServer(): Promise<void> {
  await init()
  const port = Number(process.env.PORT || process.env.AUTH_SERVICE_PORT || 4004)
  const host = process.env.BIND_HOST || '0.0.0.0'
  // Express 5 đưa lỗi listen (EADDRINUSE...) vào callback thay vì phát 'error'
  // - bỏ qua tham số là tiến trình sống mà không nghe cổng nào.
  await new Promise<void>((resolve, reject) => {
    app.listen(port, host, (err?: Error) => {
      if (err) return reject(err)
      console.log(`[auth] auth-service nghe ${host}:${port}`)
      resolve()
    })
  })
}

// EMBEDDED=1 do backend-bundle đặt: ở chế độ gộp chỉ tiến trình cha mở cổng.
if (process.env.NODE_ENV !== 'test' && !process.env.EMBEDDED) {
  startServer().catch((err) => {
    console.error('[auth] không khởi động được', err && (err.stack || err))
  })
}

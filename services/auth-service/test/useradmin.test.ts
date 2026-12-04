// Bất biến của trang quản lý tài khoản & phân quyền (endpoint /api/identity/useradmin/*).
//
// Đây là bề mặt CẤP/THU HỒI vai trò, nên nó là một đường LEO THANG ĐẶC QUYỀN.
// Mọi thứ khoá ở đây đều là cách đường đó hỏng mà site vẫn chạy bình thường:
//
//  1. Chỉ OWNER dùng được, đọc vai trò TỪ DB. Claim role=OWNER trong khẳng định
//     danh tính KHÔNG mở được cửa (gotcha REQUIRE_ROLE_ENFORCEMENT).
//  2. OWNER KHÔNG BAO GIỜ cấp được qua endpoint - dữ liệu không quyết định được
//     bậc cao nhất, nếu không thì ai ghi được vào bảng role là tự cấp OWNER.
//  3. Không thao tác được lên tài khoản OWNER, và không tự hạ/tự xoá chính mình.
//  4. passwordHash không bao giờ ra khỏi service.
//
// `export {}` biến tệp thành MODULE: các `const` ở đầu tệp (request, prisma,
// app, post, ADMIN, MEMBER…) trùng tên với invite.test.ts (đã gỡ). Nếu cả hai là script
// (global scope) thì trình biên dịch báo TS6200 "trùng định nghĩa" khi gộp
// chương trình, và `post` bị giải nhầm sang bản của invite.test.ts (sub: string)
// gây tiếp TS2345 ở lời gọi `post('list', null)`. Module hoá là dập cả hai.
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
// Hai biến dưới chỉ cần cho khối "ép 2FA" (bật TOTP + đăng ký passkey).
process.env.TOTP_ENCRYPTION_KEY = 'khoa-ma-hoa-totp-du-dai-cho-test-0123456789'
process.env.NEXT_PUBLIC_MAIN_URL ||= 'https://tsumind.test'
delete process.env.INTERNAL_API_TOKEN

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { app } = require('../src/index')
const { totpCode } = require('../src/totp')
const { issueStepUp } = require('@tsumind/auth')

const OWNER = 'test-ua-owner'
const ADMIN = 'test-ua-admin'
const MEMBER = 'test-ua-member'
const PW = 'Matkhau-du-dai-cho-test-2026'

const asUser = async (sub: string, extra: Record<string, unknown> = {}) => ({
  Authorization: `Bearer ${await signIdentity(
    { sub, ...extra },
    process.env.INTERNAL_IDENTITY_SECRET
  )}`,
})

const post = async (action: string, sub: string | null, body: Record<string, unknown> = {}) => {
  const req = request(app).post(`/api/identity/useradmin/${action}`)
  if (sub) req.set(await asUser(sub))
  return req.send(body)
}

/** Token step-up (G7) hợp lệ cho `username` - như thể vừa nhập đúng mã TOTP. */
const stepUpFor = async (username: string) => {
  const u = (await prisma.user.findUnique({ where: { username } }))!
  return issueStepUp(u, process.env.INTERNAL_IDENTITY_SECRET as string).token as string
}

const roleOf = async (username: string) =>
  (await prisma.user.findUnique({ where: { username } }))?.role

const clean = async () => {
  // TrustAuditLog là nhật ký CHỈ-THÊM (trigger, G8): dọn test phải mở khoá.
  await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_audit_purge = 'on'`),
    prisma.trustAuditLog.deleteMany({ where: { targetType: 'User' } }),
  ])
  await prisma.user.deleteMany({ where: { username: { startsWith: 'test-ua-' } } })
}

beforeEach(async () => {
  await clean()
  await Promise.all(
    (
      [
        [OWNER, 'OWNER'],
        [ADMIN, 'ADMIN'],
        [MEMBER, 'MEMBER'],
      ] as const
    ).map(([username, role]) =>
      prisma.user.create({
        data: {
          username,
          email: `${username}@tsumind.local`,
          displayName: username,
          role,
          // Ép 2FA (G6): requireOwner đòi TOTP đã xác nhận (passkey không tính).
          // Các ca thiếu 2FA nằm ở khối "ép 2FA" cuối tệp.
          ...(role === 'OWNER'
            ? { totp: { create: { secretEnc: 'test', confirmedAt: new Date() } } }
            : {}),
        },
      })
    )
  )
})

afterAll(async () => {
  await clean()
  await prisma.$disconnect()
})

describe('cổng OWNER', () => {
  test('người chưa đăng nhập bị 401', async () => {
    expect((await post('list', null)).status).toBe(401)
  }, 20000)

  test('ADMIN (không phải OWNER) bị 403 ở MỌI thao tác', async () => {
    expect((await post('list', ADMIN)).status).toBe(403)
    expect((await post('create', ADMIN, { username: 'test-ua-x' })).status).toBe(403)
    expect((await post('role', ADMIN, { id: 'x', role: 'ADMIN' })).status).toBe(403)
    expect((await post('revoke', ADMIN, { id: 'x' })).status).toBe(403)
    expect((await post('delete', ADMIN, { id: 'x' })).status).toBe(403)
  }, 20000)

  // Cùng một mặt với mã mời: claim role=OWNER trong khẳng định danh tính không
  // qua được, vì vai trò đọc từ DB nơi tài khoản này là MEMBER.
  test('claim role=OWNER giả mạo không mở được cửa', async () => {
    const forged = await signIdentity(
      { sub: MEMBER, role: 'OWNER' },
      process.env.INTERNAL_IDENTITY_SECRET
    )
    const res = await request(app)
      .post('/api/identity/useradmin/list')
      .set({ Authorization: `Bearer ${forged}` })
      .send({})
    expect(res.status).toBe(403)
  }, 20000)
})

describe('liệt kê & tạo', () => {
  test('OWNER liệt kê được, và KHÔNG bao giờ lộ passwordHash', async () => {
    const res = await post('list', OWNER)
    expect(res.status).toBe(200)
    // Từ 25/08/2026 route trả `{ data, meta }` chứ không còn mảng thuần
    // (DATA_TABLE.md mục 8.2). Đổi này PHÁ VỠ client cũ, nên `/admin/accounts`
    // đi cùng commit.
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.meta).toMatchObject({ page: 1, page_size: 10 })
    for (const row of res.body.data) expect(row.passwordHash).toBeUndefined()
  }, 20000)

  test('phân trang: mốc lạ quy về mốc hợp lệ, trần cứng 200', async () => {
    // 15 không phải mốc chuẩn -> quy về 10, KHÔNG trả lỗi: một tham số hiển thị
    // sai không đáng làm hỏng cả trang.
    const odd = await post('list', OWNER, { page: 1, page_size: 15 })
    expect(odd.status).toBe(200)
    expect(odd.body.meta.page_size).toBe(10)

    // Xin 5000 cũng chỉ được 200. Trần này áp cho MỌI người gọi, kể cả OWNER.
    const huge = await post('list', OWNER, { page: 1, page_size: 5000 })
    expect(huge.status).toBe(200)
    expect(huge.body.meta.page_size).toBe(200)
    expect(huge.body.data.length).toBeLessThanOrEqual(200)
  }, 20000)

  test('trang vượt quá trang cuối trả mảng rỗng kèm meta đúng, KHÔNG 404', async () => {
    const res = await post('list', OWNER, { page: 9999, page_size: 10 })
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual([])
    expect(res.body.meta.page).toBe(9999)
    expect(res.body.meta.total).toBeGreaterThanOrEqual(0)
  }, 20000)

  test('OWNER tạo tài khoản AUTHOR, email đặt sẵn xác minh, không lộ passwordHash', async () => {
    const res = await post('create', OWNER, {
      username: 'test-ua-new',
      email: 'test-ua-new@tsumind.com',
      displayName: 'Tác giả mới',
      password: PW,
      role: 'AUTHOR',
    })
    expect(res.status).toBe(201)
    expect(res.body.role).toBe('AUTHOR')
    expect(res.body.emailVerified).toBe(true)
    expect(res.body.passwordHash).toBeUndefined()
    expect(await roleOf('test-ua-new')).toBe('AUTHOR')
  }, 20000)

  // Bất biến quan trọng nhất của tệp: OWNER không cấp được qua dữ liệu.
  test('KHÔNG tạo được tài khoản OWNER dù thân request khai role=OWNER', async () => {
    const res = await post('create', OWNER, {
      username: 'test-ua-evil',
      email: 'test-ua-evil@tsumind.com',
      password: PW,
      role: 'OWNER',
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('invalid_role')
    expect(await prisma.user.findUnique({ where: { username: 'test-ua-evil' } })).toBeNull()
  }, 20000)

  // VIP là vé vào Con dấu tín nhiệm, đã gỡ 04/11/2026. Giá trị còn trong enum
  // (Postgres không DROP VALUE được) nhưng KHÔNG cấp mới được nữa.
  test('VIP không còn cấp được - gỡ cùng Con dấu', async () => {
    const res = await post('create', OWNER, {
      username: 'test-ua-vip',
      email: 'test-ua-vip@tsumind.com',
      password: PW,
      role: 'VIP',
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('invalid_role')
  }, 20000)

  test('tên/email trùng bị 409', async () => {
    const dup = { email: 'x@tsumind.com', password: PW, role: 'MEMBER' }
    expect((await post('create', OWNER, { ...dup, username: OWNER })).body.error).toBe(
      'username_taken'
    )
    expect(
      (
        await post('create', OWNER, {
          ...dup,
          username: 'test-ua-ok',
          email: `${OWNER}@tsumind.local`,
        })
      ).body.error
    ).toBe('email_taken')
  }, 20000)
})

describe('phân quyền, thu hồi, xoá', () => {
  test('OWNER đổi vai trò MEMBER lên ADMIN', async () => {
    const id = (await prisma.user.findUnique({ where: { username: MEMBER } }))!.id
    const res = await post('role', OWNER, { id, role: 'ADMIN', stepUp: await stepUpFor(OWNER) })
    expect(res.status).toBe(200)
    expect(await roleOf(MEMBER)).toBe('ADMIN')
  }, 20000)

  test('KHÔNG cấp được OWNER qua đổi vai trò', async () => {
    const id = (await prisma.user.findUnique({ where: { username: MEMBER } }))!.id
    expect((await post('role', OWNER, { id, role: 'OWNER' })).body.error).toBe('invalid_role')
    expect(await roleOf(MEMBER)).toBe('MEMBER')
  }, 20000)

  test('OWNER không tự đổi vai trò mình, không đụng OWNER khác', async () => {
    const ownerId = (await prisma.user.findUnique({ where: { username: OWNER } }))!.id
    const self = await post('role', OWNER, { id: ownerId, role: 'ADMIN' })
    expect(self.status).toBe(400)
    expect(self.body.error).toBe('cannot_change_self')
    expect(await roleOf(OWNER)).toBe('OWNER')
  }, 20000)

  test('thu hồi phiên tăng sessionVersion', async () => {
    const before = (await prisma.user.findUnique({ where: { username: MEMBER } }))!
    const res = await post('revoke', OWNER, { id: before.id })
    expect(res.status).toBe(200)
    const after = (await prisma.user.findUnique({ where: { username: MEMBER } }))!
    expect(after.sessionVersion).toBe(before.sessionVersion + 1)
  }, 20000)

  test('xoá được MEMBER, nhưng KHÔNG xoá được chính mình hay OWNER khác', async () => {
    const ownerId = (await prisma.user.findUnique({ where: { username: OWNER } }))!.id
    const memberId = (await prisma.user.findUnique({ where: { username: MEMBER } }))!.id
    const owner2 = await prisma.user.create({
      data: {
        username: 'test-ua-owner2',
        email: 'test-ua-owner2@tsumind.local',
        displayName: 'Owner 2',
        role: 'OWNER',
      },
    })

    // Tự xoá: chặn ở tầng self (bắn trước tầng owner).
    expect((await post('delete', OWNER, { id: ownerId })).body.error).toBe('cannot_delete_self')
    // Xoá OWNER khác: chặn ở tầng owner.
    expect((await post('delete', OWNER, { id: owner2.id })).body.error).toBe('cannot_target_owner')
    expect(await roleOf('test-ua-owner2')).toBe('OWNER')

    const res = await post('delete', OWNER, { id: memberId, stepUp: await stepUpFor(OWNER) })
    expect(res.status).toBe(200)
    expect(await prisma.user.findUnique({ where: { username: MEMBER } })).toBeNull()
  }, 20000)
})

// G7 (docs/security-plan.md): đổi vai trò và xoá tài khoản đòi XÁC THỰC LẠI.
// Thiếu token, token của người khác, hay token phát trước khi thu hồi phiên đều
// phải dừng ở 401 STEP_UP_REQUIRED và KHÔNG đổi gì trong DB.
describe('step-up cho đổi vai trò và xoá', () => {
  const memberId = async () => (await prisma.user.findUnique({ where: { username: MEMBER } }))!.id

  test('thiếu token ⇒ 401 STEP_UP_REQUIRED, vai trò giữ nguyên', async () => {
    const res = await post('role', OWNER, { id: await memberId(), role: 'ADMIN' })
    expect(res.status).toBe(401)
    expect(res.body.code).toBe('STEP_UP_REQUIRED')
    expect(await roleOf(MEMBER)).toBe('MEMBER')
  }, 20000)

  test('thiếu token ⇒ không xoá được', async () => {
    const res = await post('delete', OWNER, { id: await memberId() })
    expect(res.status).toBe(401)
    expect(res.body.code).toBe('STEP_UP_REQUIRED')
    expect(await roleOf(MEMBER)).toBe('MEMBER')
  }, 20000)

  test('token của NGƯỜI KHÁC không dùng được', async () => {
    const res = await post('role', OWNER, {
      id: await memberId(),
      role: 'ADMIN',
      stepUp: await stepUpFor(ADMIN),
    })
    expect(res.status).toBe(401)
    expect(await roleOf(MEMBER)).toBe('MEMBER')
  }, 20000)

  test('token phát TRƯỚC khi thu hồi phiên (sessionVersion tăng) hết hiệu lực', async () => {
    const token = await stepUpFor(OWNER)
    await prisma.user.update({
      where: { username: OWNER },
      data: { sessionVersion: { increment: 1 } },
    })
    const res = await post('role', OWNER, { id: await memberId(), role: 'ADMIN', stepUp: token })
    expect(res.status).toBe(401)
    expect(await roleOf(MEMBER)).toBe('MEMBER')
  }, 20000)

  test('lỗi đầu vào vẫn trả trước, không đòi mã TOTP cho yêu cầu đã hỏng', async () => {
    const res = await post('role', OWNER, { id: await memberId(), role: 'OWNER' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('invalid_role')
  }, 20000)
})

// G6 (docs/security-plan.md): OWNER chưa có TOTP ĐÃ XÁC NHẬN thì
// mọi route dưới requireOwner trả 403 MFA_REQUIRED - nhưng các route TỰ BẬT
// 2FA phải vẫn mở, nếu không OWNER tự khoá mình khỏi khu quản trị.
describe('ép 2FA cho OWNER', () => {
  const BARE = 'test-ua-owner-no2fa'
  let bareId = ''

  beforeEach(async () => {
    const u = await prisma.user.create({
      data: { username: BARE, email: `${BARE}@tsumind.local`, displayName: BARE, role: 'OWNER' },
    })
    bareId = u.id
  })

  afterEach(async () => {
    await prisma.webAuthnChallenge.deleteMany({ where: { userId: bareId } })
  })

  const self = async (path: string, body: Record<string, unknown> = {}) =>
    request(app)
      .post(`/api/identity/${path}`)
      .set(await asUser(BARE))
      .send(body)

  test('OWNER không 2FA ⇒ 403 MFA_REQUIRED ở MỌI route useradmin + alias', async () => {
    for (const action of ['list', 'create', 'update', 'role', 'revoke', 'delete', 'security']) {
      const res = await post(action, BARE, { id: 'x' })
      expect(res.status).toBe(403)
      expect(res.body.code).toBe('MFA_REQUIRED')
      expect(res.body.error).toMatch(/settings\/security/)
    }
    for (const action of ['list', 'create', 'delete', 'sync']) {
      const res = await self(`alias/${action}`, { id: 'x' })
      expect(res.status).toBe(403)
      expect(res.body.code).toBe('MFA_REQUIRED')
    }
  }, 30000)

  test('TOTP CHƯA xác nhận ⇒ vẫn 403 MFA_REQUIRED', async () => {
    await prisma.totpCredential.create({ data: { userId: bareId, secretEnc: 'test' } })
    const res = await post('list', BARE)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('MFA_REQUIRED')
  }, 20000)

  test('TOTP đã xác nhận ⇒ 200', async () => {
    await prisma.totpCredential.create({
      data: { userId: bareId, secretEnc: 'test', confirmedAt: new Date() },
    })
    expect((await post('list', BARE)).status).toBe(200)
  }, 20000)

  test('chỉ có passkey (không TOTP) ⇒ 403 MFA_REQUIRED', async () => {
    // Passkey KHÔNG đạt cổng: đăng nhập mật khẩu chỉ đòi bước hai khi có TOTP
    // đã xác nhận, nên tài khoản chỉ có passkey vẫn vào được bằng mật khẩu đơn
    // thuần. Tính passkey ở đây = mật khẩu lộ là vào được khu quản trị. Fail
    // closed cho tới khi phiên ghi được amr (step-up B3).
    await prisma.webAuthnCredential.create({
      data: { userId: bareId, credentialId: `test-ua-cred-${Date.now()}`, publicKey: 'x' },
    })
    const res = await post('list', BARE)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('MFA_REQUIRED')
  }, 20000)

  test('ADMIN (không phải OWNER) vẫn nhận 403 cũ, không phải MFA_REQUIRED', async () => {
    const res = await post('list', ADMIN)
    expect(res.status).toBe(403)
    expect(res.body.code).toBeUndefined()
  }, 20000)

  test('route bật 2FA vẫn mở: setup + confirm TOTP rồi useradmin thông', async () => {
    const setup = await self('totp/setup')
    expect(setup.status).toBe(200)
    const confirm = await self('totp/confirm', { code: totpCode(setup.body.secret) })
    expect(confirm.status).toBe(200)
    expect((await post('list', BARE)).status).toBe(200)
  }, 20000)

  test('route đăng ký passkey vẫn mở với OWNER chưa có 2FA', async () => {
    const res = await self('passkey/register-options')
    expect(res.status).toBe(200)
    expect(res.body.challengeId).toBeTruthy()
  }, 20000)
})

// LG3 / AUTH_AND_ACCOUNT 9.2 + 10: tạm khoá do quản trị. Ba bất biến hỏng im lặng nếu mất:
//  1. Chỉ OWNER, có step-up, có lý do; không tự khoá mình, không khoá OWNER khác.
//  2. Mỗi lần đặt/gỡ ghi TrustAuditLog đủ "từ gì sang gì, lý do, IP" (thời điểm = createdAt).
//  3. Tài khoản bị tạm khoá: đường ghi đã xác thực ⇒ 403 `account_suspended`; đường đọc vẫn
//     chạy (xem hồ sơ của mình), và gỡ khoá là chạy lại ngay - không cần đăng nhập lại.
describe('tạm khoá tài khoản (useradmin/suspend)', () => {
  const memberId = async () => (await prisma.user.findUnique({ where: { username: MEMBER } }))!.id

  test('OWNER tạm khoá + gỡ khoá MEMBER, nhật ký ghi đủ từ-sang, lý do, IP', async () => {
    const id = await memberId()
    const res = await request(app)
      .post('/api/identity/useradmin/suspend')
      .set(await asUser(OWNER))
      .set('CF-Connecting-IP', '203.0.113.7')
      .send({ id, suspended: true, reason: 'Spam bình luận', stepUp: await stepUpFor(OWNER) })
    expect(res.status).toBe(200)
    expect(res.body.suspendedAt).toBeTruthy()
    expect(res.body.suspendedReason).toBe('Spam bình luận')
    expect(res.body).not.toHaveProperty('passwordHash')

    const un = await post('suspend', OWNER, {
      id,
      suspended: false,
      reason: 'Đã xác minh',
      stepUp: await stepUpFor(OWNER),
    })
    expect(un.status).toBe(200)
    expect(un.body.suspendedAt).toBeNull()

    const logs = await prisma.trustAuditLog.findMany({
      where: { targetId: id, action: { in: ['user.suspend', 'user.unsuspend'] } },
      orderBy: { createdAt: 'asc' },
    })
    expect(logs.map((l: { action: string }) => l.action)).toEqual([
      'user.suspend',
      'user.unsuspend',
    ])
    expect(logs[0].note).toMatch(/-> suspended \| lý do: Spam bình luận \| ip: /)
    expect(logs[1].note).toMatch(/^suspended -> \w+ \| lý do: Đã xác minh \| ip: /)
  }, 20000)

  test('thiếu lý do 400, thiếu step-up 401, khoá lại khi đang khoá 409, ADMIN 403', async () => {
    const id = await memberId()
    expect((await post('suspend', OWNER, { id, suspended: true })).body.error).toBe(
      'reason_required'
    )
    const noStep = await post('suspend', OWNER, { id, suspended: true, reason: 'x' })
    expect(noStep.status).toBe(401)
    expect(noStep.body.code).toBe('STEP_UP_REQUIRED')
    expect((await prisma.user.findUnique({ where: { id } }))!.suspendedAt).toBeNull()

    expect((await post('suspend', OWNER, { id, suspended: false, reason: 'x' })).status).toBe(409)
    expect((await post('suspend', ADMIN, { id, suspended: true, reason: 'x' })).status).toBe(403)
  }, 20000)

  test('không tự khoá mình, không khoá OWNER khác', async () => {
    const ownerId = (await prisma.user.findUnique({ where: { username: OWNER } }))!.id
    const self = await post('suspend', OWNER, { id: ownerId, suspended: true, reason: 'x' })
    expect(self.body.error).toBe('cannot_change_self')
    const owner2 = await prisma.user.create({
      data: { username: 'test-ua-owner3', email: 'test-ua-owner3@tsumind.local', role: 'OWNER' },
    })
    const other = await post('suspend', OWNER, { id: owner2.id, suspended: true, reason: 'x' })
    expect(other.body.error).toBe('cannot_target_owner')
  }, 20000)

  test('bị tạm khoá: ghi ⇒ 403 account_suspended, đọc hồ sơ vẫn 200; gỡ khoá là chạy lại', async () => {
    const id = await memberId()
    await prisma.user.update({ where: { id }, data: { suspendedAt: new Date() } })
    const blocked = await request(app)
      .post('/api/identity/profile/update')
      .set(await asUser(MEMBER))
      .send({ displayName: 'Tên mới' })
    expect(blocked.status).toBe(403)
    expect(blocked.body.code).toBe('account_suspended')

    const read = await request(app)
      .post('/api/identity/profile/get')
      .set(await asUser(MEMBER))
      .send({})
    expect(read.status).toBe(200)

    await prisma.user.update({ where: { id }, data: { suspendedAt: null } })
    const after = await request(app)
      .post('/api/identity/profile/update')
      .set(await asUser(MEMBER))
      .send({ displayName: 'Tên mới' })
    expect(after.body.code).not.toBe('account_suspended')
  }, 20000)
})

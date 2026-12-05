/**
 * TM5b (ADR-0006 mục 4): khẳng định đồng ý cho issuer cũ - ký ở cổng, kiểm ở host cũ. Sống 60 giây, buộc vào ĐÚNG
 * `aud` (đường confirm của issuer cũ) và `uid`; khoá sai, sửa payload, hết hạn, uid/aud lệch ⇒ từ chối.
 */
import {
  LEGACY_CONSENT_TTL_S,
  legacyConfirmUrl,
  signLegacyConsent,
  verifyLegacyConsent,
} from '../lib/legacyConsent';

const SECRET = 'test-secret-not-real-0123456789abcdef';
const UID = 'abcDEF_123-x';
const AUD = legacyConfirmUrl('https://tsudev.com', UID);
const NOW = 1_800_000_000_000;
const base = { aud: AUD, uid: UID, sub: 'alice', role: 'MEMBER', sv: 3, allow: true };

test('đường confirm của issuer cũ', () => {
  expect(AUD).toBe(`https://tsudev.com/oidc/interaction/${UID}/confirm`);
});

test('ký rồi kiểm đúng ⇒ trả lại nội dung', async () => {
  const a = await signLegacyConsent(SECRET, base, NOW);
  const c = await verifyLegacyConsent(SECRET, a, { aud: AUD, uid: UID }, NOW + 1000);
  expect(c).toMatchObject({ sub: 'alice', role: 'MEMBER', sv: 3, allow: true });
  expect(c?.exp).toBe(Math.floor(NOW / 1000) + LEGACY_CONSENT_TTL_S);
});

test('khoá sai / payload bị sửa / chữ ký hỏng ⇒ null', async () => {
  const a = await signLegacyConsent(SECRET, base, NOW);
  expect(
    await verifyLegacyConsent('khoa-khac-not-real', a, { aud: AUD, uid: UID }, NOW)
  ).toBeNull();
  const [p, sig] = a.split('.') as [string, string];
  const forged = Buffer.from(JSON.stringify({ ...base, sub: 'owner', exp: 9e9 })).toString(
    'base64url'
  );
  expect(
    await verifyLegacyConsent(SECRET, `${forged}.${sig}`, { aud: AUD, uid: UID }, NOW)
  ).toBeNull();
  expect(
    await verifyLegacyConsent(SECRET, `${p}.${'0'.repeat(64)}`, { aud: AUD, uid: UID }, NOW)
  ).toBeNull();
  expect(await verifyLegacyConsent(SECRET, 'rac', { aud: AUD, uid: UID }, NOW)).toBeNull();
  expect(await verifyLegacyConsent(SECRET, undefined, { aud: AUD, uid: UID }, NOW)).toBeNull();
  expect(await verifyLegacyConsent('', a, { aud: AUD, uid: UID }, NOW)).toBeNull();
});

test('hết hạn sau 60 giây ⇒ null', async () => {
  const a = await signLegacyConsent(SECRET, base, NOW);
  expect(
    await verifyLegacyConsent(
      SECRET,
      a,
      { aud: AUD, uid: UID },
      NOW + (LEGACY_CONSENT_TTL_S + 1) * 1000
    )
  ).toBeNull();
});

test('uid hoặc aud lệch ⇒ null (không dùng khẳng định của luồng này cho luồng khác)', async () => {
  const a = await signLegacyConsent(SECRET, base, NOW);
  expect(await verifyLegacyConsent(SECRET, a, { aud: AUD, uid: 'uid-khac' }, NOW)).toBeNull();
  const otherAud = legacyConfirmUrl('https://tsumind.com', UID);
  expect(await verifyLegacyConsent(SECRET, a, { aud: otherAud, uid: UID }, NOW)).toBeNull();
});

test('uid sai định dạng ⇒ không ký', async () => {
  await expect(signLegacyConsent(SECRET, { ...base, uid: '../x' }, NOW)).rejects.toThrow();
  await expect(signLegacyConsent('', base, NOW)).rejects.toThrow();
});

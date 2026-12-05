// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

import { readFileSync } from 'fs';
import { join } from 'path';
import trust from '../data/trust.json';
import { ECOSYSTEM_APPS } from '../../../packages/ui/src/lib/ecosystem';

/**
 * Dữ liệu trang /security (phiếu SEC2, mục 0 - chủ dự án chốt 25/11/2026): KHÔNG nhãn trang trí.
 * Mỗi bằng chứng phải có liên kết https tới trang kết quả + ngày đo thật; số đo không được để quá
 * cũ (một điểm A+ đo từ năm ngoái là một lời khẳng định không còn kiểm được).
 */
describe('data/trust.json - bằng chứng tự kiểm chứng được', () => {
  it('mỗi bằng chứng có tên, trạng thái, liên kết https và ngày đo YYYY-MM-DD', () => {
    expect(trust.evidence.length).toBeGreaterThan(0);
    for (const e of trust.evidence) {
      expect(e.name.trim()).not.toBe('');
      expect(e.status.trim()).not.toBe('');
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.measured).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('không có số đo cũ hơn 400 ngày', () => {
    const now = Date.now();
    for (const e of trust.evidence) {
      const days = (now - Date.parse(`${e.measured}T00:00:00Z`)) / 86_400_000;
      expect(days).toBeLessThan(400);
    }
  });

  it('không có chữ trang trí bị cấm', () => {
    const raw = JSON.stringify(trust).toLowerCase();
    for (const bad of ['secured by', '100%', 'an toàn tuyệt đối', 'dmca']) {
      expect(raw).not.toContain(bad);
    }
  });

  it('mục không áp dụng phải có lý do', () => {
    for (const m of trust.notApplicable) expect(m.reason.length).toBeGreaterThan(20);
  });

  it('trang An toàn của sản phẩm trỏ đúng sản phẩm có trong danh bạ, bằng https', () => {
    // Trang An toàn nằm dưới CHÍNH website của sản phẩm trong danh bạ - đổi tên miền (tsudev.com → tsumind.com, TM10)
    // thì danh bạ và trust.json phải đổi cùng nhau, không ghim tên miền cứng ở đây.
    for (const [id, url] of Object.entries(trust.products)) {
      const app = ECOSYSTEM_APPS.find((a) => a.id === id);
      expect(app).toBeDefined();
      expect(app!.website).toMatch(/^https:\/\//);
      // So tiền tố bằng chuỗi, không dựng RegExp từ dữ liệu (CodeQL js/incomplete-sanitization).
      expect({ id, underWebsite: url.startsWith(`${app!.website}/`) }).toEqual({
        id,
        underWebsite: true,
      });
    }
  });

  it('tuyên bố liên tục khoá ký: khoá Ed25519 công khai hợp lệ + ngày kiểm (LO-0003)', () => {
    const k = trust.releaseKey;
    expect(k.kid).toMatch(/^tsu-\d{4}-\d{2}-[0-9a-f]{6}$/);
    // Ed25519: 32 byte ⇒ 43 ký tự base64url không đệm.
    expect(k.x).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(k.measured).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const page = readFileSync(join(__dirname, '../pages/security.tsx'), 'utf8');
    expect(page).toContain('id="lien-tuc-khoa"');
    expect(page).toContain('RELEASE_KEY.x');
  });

  it('khoá phát hành trên /security = khoá release ĐANG hiệu lực trong tuyên bố tsumind.json (XK1)', () => {
    // Sau khi xoay khoá phát hành (XK-0001, 05/12/2026), trust.json còn ghi khoá cũ nghi lộ và trang
    // /security hiện nó như khoá hiện hành - không cổng nào đỏ. Nay buộc khớp tuyên bố đã ký.
    const kc = JSON.parse(
      readFileSync(join(__dirname, '../../../docs/key-continuity/tsumind.json'), 'utf8')
    ) as { keys: { id: string; purpose: string; public_key: string; status?: string }[] };
    const live = kc.keys.filter((k) => k.purpose === 'release' && !k.status);
    expect(live.map((k) => k.id)).toEqual([trust.releaseKey.kid]);
    const b64url = (live[0] as { public_key: string }).public_key
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(trust.releaseKey.x).toBe(b64url);
  });

  it('Seo khai hreflang vi + x-default trỏ canonical (LO-0003)', () => {
    const seo = readFileSync(join(__dirname, '../components/Seo.tsx'), 'utf8');
    expect(seo).toContain('hrefLang="vi" href={canonical}');
    expect(seo).toContain('hrefLang="x-default" href={canonical}');
  });

  it('security.txt trỏ Policy về trang /security, và chân trang có liên kết', () => {
    const txt = readFileSync(join(__dirname, '../public/.well-known/security.txt'), 'utf8');
    expect(txt).toMatch(/^Policy: https:\/\/tsumind\.com\/security$/m);
    const footer = readFileSync(
      join(__dirname, '../../../packages/ui/src/components/SiteFooter.tsx'),
      'utf8'
    );
    expect(footer).toContain("'/security'");
  });
});

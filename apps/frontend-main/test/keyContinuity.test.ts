// Cổng Tuyên bố liên tục khoá ký (DISTRIBUTION_TRUST 2.1, phiếu DP-0005): MỌI tệp công bố ở
// `/.well-known/tsumind/key-continuity/` phải qua `kiem-lien-tuc-khoa.py` (thoát 0 = khuôn đạt + đủ chữ ký
// hợp lệ) TRƯỚC khi deploy. Chạy trong job test của CI nên không cần sửa workflow.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { KEY_CONTINUITY } from '../lib/keyContinuity';

const ROOT = path.join(__dirname, '..', '..', '..');
const PUBLISHED = path.join(__dirname, '..', 'public', '.well-known', 'tsumind', 'key-continuity');
const DRAFTS = path.join(ROOT, 'docs', 'key-continuity');
const CHECKER = path.join(ROOT, '.standards', 'scripts', 'kiem-lien-tuc-khoa.py');

const hasGpg = spawnSync('gpg', ['--version']).status === 0;
const hasCosign = spawnSync('cosign', ['version']).status === 0;
// Bó Sigstore `<ma>.json.sigstore.json` cũng đuôi .json nhưng KHÔNG phải một tuyên bố.
const jsonIn = (dir: string) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.endsWith('.sigstore.json'))
    : [];
// Neo `sigstore` khai trong tệp (bắt buộc khi có khoá nghi lộ - DISTRIBUTION_TRUST 2.1 điểm 5, XD-0007).
const hasSigstoreAnchor = (text: string) => /"type":\s*"sigstore"/.test(text);

function check(file: string, draft = false, sigstore = false): number {
  const args = [
    '-I',
    CHECKER,
    ...(draft ? ['--nhap'] : []),
    ...(sigstore ? ['--sigstore'] : []),
    file,
  ];
  return spawnSync('python3', args, { encoding: 'utf8' }).status ?? -1;
}

describe('Tuyên bố liên tục khoá ký - tệp công bố', () => {
  test('thư mục có ít nhất một tuyên bố', () => {
    expect(jsonIn(PUBLISHED).length).toBeGreaterThan(0);
  });

  test.each(jsonIn(PUBLISHED))('%s: khuôn đạt và đủ chữ ký hợp lệ (thoát 0)', (name) => {
    const text = fs.readFileSync(path.join(PUBLISHED, name), 'utf8');
    // Khoá OpenPGP cần gpg để kiểm; runner GitHub có sẵn gpg, máy thiếu thì báo rõ thay vì xanh giả.
    if (text.includes('"alg": "openpgp"') && !hasGpg)
      throw new Error('thiếu gpg để kiểm chữ ký OpenPGP');
    // Có neo sigstore ⇒ PHẢI kiểm bó bằng cosign (CI cài sẵn); máy thiếu cosign thì báo rõ thay vì xanh giả.
    const sigstore = hasSigstoreAnchor(text);
    if (sigstore && !hasCosign) {
      // CI (job "Migrate & test services") cài cosign ⇒ ở đó thiếu là ĐỎ. Máy dev không bắt buộc cài: bỏ qua kèm cảnh báo.
      if (process.env.CI) throw new Error('thiếu cosign để kiểm bó Sigstore trong CI');
      console.warn(`${name}: bỏ qua kiểm Sigstore - máy không có cosign (CI vẫn kiểm)`);
      return;
    }
    expect(check(path.join(PUBLISHED, name), false, sigstore)).toBe(0);
  });

  test('mọi .sig đều đi kèm đúng một tệp .json cùng tên gốc', () => {
    const files = fs.readdirSync(PUBLISHED);
    for (const sig of files.filter((f) => f.endsWith('.sig') || f.endsWith('.sigstore.json'))) {
      expect(files).toContain(sig.replace(/\.json\.(.+\.sig|sigstore\.json)$/, '.json'));
    }
    // Không đặt gì khác ngoài tuyên bố + chữ ký (khoá riêng, tệp tạm...).
    expect(files.every((f) => f.endsWith('.json') || f.endsWith('.sig'))).toBe(true);
  });
});

describe('Tuyên bố liên tục khoá ký - bản nháp chờ ký', () => {
  test.each(jsonIn(DRAFTS))(
    '%s: khuôn + vân tay đạt (thoát 3 = chờ ký, 0 = đã đủ chữ ký)',
    (name) => {
      expect([0, 3]).toContain(check(path.join(DRAFTS, name), true));
    }
  );

  test('python3 có sẵn để chạy cổng', () => {
    expect(execFileSync('python3', ['--version'], { encoding: 'utf8' })).toMatch(/^Python 3/);
  });
});

describe('Danh sách trên /security khớp tệp đã ký (không gõ vân tay theo trí nhớ)', () => {
  test.each(KEY_CONTINUITY.map((k) => [k.product, k] as const))('%s', (_, k) => {
    const file = path.join(PUBLISHED, `${k.product}.json`);
    const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(doc.product).toBe(k.product);
    const key = doc.keys.find((x: { id: string }) => x.id === k.keyId);
    expect(key?.fingerprint).toBe(k.fingerprint);
    expect(fs.existsSync(`${file}.${k.keyId}.sig`)).toBe(true);
  });

  test('mọi tuyên bố đã công bố đều được liệt kê trên trang', () => {
    expect(jsonIn(PUBLISHED).sort()).toEqual(KEY_CONTINUITY.map((k) => `${k.product}.json`).sort());
  });
});

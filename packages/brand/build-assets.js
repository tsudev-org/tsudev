#!/usr/bin/env node
'use strict';
/**
 * Sinh toàn bộ tài nguyên thương hiệu cho web từ các file gốc trong `source/`.
 *
 *   node packages/brand/build-assets.js
 *
 * Yêu cầu: `sharp` (có sẵn trong node_modules gốc qua Next; thiếu thì
 * `npm i --no-save sharp`). Kết quả đã được commit sẵn nên chỉ cần chạy lại
 * script này khi thay ảnh gốc.
 *
 * Nguồn logo từ 01/12/2026 (TM7 B5): master TsuMIND `source/tsumind-{mark,lockup,lockup-light}.png`
 * chép nguyên từ tsumind-standards v10.7.0 (BRAND_ASSETS.md mục 16). Logo tsudev cũ
 * (`source/logo-tsudev.png`, xoá nền bằng thuật toán riêng) đã thôi dùng - còn trong lịch sử git.
 * Không cắt, không kéo giãn: mọi cỡ `fit: 'contain'`, giữ đúng tỉ lệ gốc.
 *
 * Đầu ra được ghi vào `public/` của MỌI app trong APPS bên dưới.
 */

const fs = require('fs');
const path = require('path');

let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.error('Thiếu `sharp`. Chạy: npm i --no-save sharp');
  process.exit(1);
}

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(__dirname, 'source');
const APPS = ['apps/frontend-main'].map((a) => path.join(ROOT, a, 'public'));

// Số biến thể avatar mặc định + góc xoay hue (độ) so với ảnh gốc (xanh dương).
const AVATAR_VARIANTS = [
  { name: 'default-01', hue: 0 }, // xanh dương (gốc)
  { name: 'default-02', hue: -40 }, // xanh ngọc
  { name: 'default-03', hue: -90 }, // xanh lá
  { name: 'default-04', hue: 45 }, // tím
  { name: 'default-05', hue: 95 }, // hồng sen
  { name: 'default-06', hue: 155 }, // hổ phách
];
// Tông xanh gốc của thương hiệu; các biến thể lệch hue so với mốc này.
const BASE_HUE = 213;

// Hai mức chi tiết cho quả cầu lưới. Ở 32-40px, 3 kinh + 5 vĩ bị rối nét, nên
// bản `sm` rút còn 2 kinh + 3 vĩ và tăng bề dày nét tương đối để vẫn rõ.
// `Avatar.jsx` chọn bộ nào theo prop `size` (ngưỡng AVATAR_SMALL_MAX).
const DETAIL = {
  lg: {
    dir: 'avatars',
    size: 256,
    meridians: [0, 32, 58],
    latitudes: [-52, -26, 0, 26, 52],
    nodesEq: 8,
    nodesOther: 6,
    strokeScale: 1,
  },
  sm: {
    dir: 'avatars/sm',
    size: 128,
    meridians: [0, 50],
    latitudes: [-32, 0, 32],
    nodesEq: 6,
    nodesOther: 4,
    strokeScale: 1.45,
  },
};

function ensureDir(d) {
  fs.mkdirSync(d, { recursive: true });
}

/**
 * Avatar mặc định: quả cầu lưới phát sáng, VẼ BẰNG VECTOR.
 *
 * Vì sao không cắt từ `source/avatar.png`: ảnh đó có dòng chữ "tsudev_" đè lên
 * vùng xích đạo của quả cầu, nên phần lưới nằm dưới chữ đã mất hẳn dữ liệu.
 * Mọi cách vá (lấp từ bản xoay, nội suy) đều để lại vệt rõ. Dựng lại bằng vector
 * cho hình sạch tuyệt đối ở mọi kích thước, file nhỏ, và đổi màu chính xác theo
 * từng biến thể thay vì xoay hue gần đúng.
 */
function networkGlobeSvg({ hue = 210, size = 256, detail = DETAIL.lg } = {}) {
  const S = size;
  const c = S / 2;
  const R = S * 0.345;
  const { meridians: MERIDIANS, latitudes: LATITUDES, nodesEq, nodesOther, strokeScale } = detail;
  const hsl = (h, s, l, a = 1) => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}% / ${a})`;
  const arc = hsl(hue, 72, 58);
  const arcDim = hsl(hue, 65, 44);
  const nodeHot = hsl(hue, 95, 88);

  // Kinh tuyến: hình chiếu trực giao của kinh tuyến lên mặt cầu là ellipse có
  // bán trục ngang R*cos(λ), bán trục dọc R.
  const meridians = MERIDIANS.map((deg) => {
    const rx = Math.max(1.2, R * Math.cos((deg * Math.PI) / 180));
    return `<ellipse cx="${c}" cy="${c}" rx="${rx.toFixed(1)}" ry="${R.toFixed(1)}"/>`;
  }).join('');

  // Vĩ tuyến: ellipse dẹt, tâm dịch theo R*sin(φ).
  const latitudes = LATITUDES.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const rx = R * Math.cos(rad);
    const ry = Math.max(1.1, rx * 0.28);
    const cy = c - R * Math.sin(rad) * 0.92;
    return `<ellipse cx="${c}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>`;
  }).join('');

  // Nút mạng đặt trên các vĩ tuyến, cỡ và độ sáng thay đổi theo một chuỗi tất
  // định (không dùng random để mỗi lần build ra kết quả giống hệt).
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const nodes = [];
  for (const deg of LATITUDES) {
    const rad = (deg * Math.PI) / 180;
    const rx = R * Math.cos(rad);
    const ry = Math.max(1.1, rx * 0.28);
    const cy = c - R * Math.sin(rad) * 0.92;
    const n = deg === 0 ? nodesEq : nodesOther;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + rnd() * 0.25;
      const x = c + rx * Math.cos(t);
      const y = cy + ry * Math.sin(t);
      const r = (rnd() * 1.7 + 1.5) * (S / 256) * strokeScale;
      const hot = rnd() > 0.62;
      nodes.push(
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${
          hot ? nodeHot : arc
        }"/>`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <radialGradient id="disc" cx="50%" cy="42%" r="62%">
      <stop offset="0%" stop-color="${hsl(hue, 42, 12)}"/>
      <stop offset="70%" stop-color="${hsl(hue, 38, 7)}"/>
      <stop offset="100%" stop-color="${hsl(hue, 30, 4)}"/>
    </radialGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="${(S / 90).toFixed(2)}" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="${c}" cy="${c}" r="${c}" fill="url(#disc)"/>
  <g filter="url(#glow)">
    <g fill="none" stroke="${arcDim}" stroke-width="${((S / 170) * strokeScale).toFixed(
      2
    )}" opacity="0.85">${meridians}${latitudes}</g>
    <circle cx="${c}" cy="${c}" r="${R.toFixed(1)}" fill="none" stroke="${arc}" stroke-width="${(
      (S / 140) *
      strokeScale
    ).toFixed(2)}"/>
    <g>${nodes.join('')}</g>
  </g>
</svg>`;
}

/** Ghi cùng một buffer vào cùng đường dẫn tương đối của mọi app. */
function emit(relPath, buf) {
  for (const pub of APPS) {
    const out = path.join(pub, relPath);
    ensureDir(path.dirname(out));
    fs.writeFileSync(out, buf);
  }
  console.log(`  ${relPath.padEnd(34)} ${(buf.length / 1024).toFixed(1)} kB`);
}

/** PNG nén bảng màu - logo là hình đồ hoạ nên giảm được rất nhiều dung lượng. */
const pngOpts = { palette: true, quality: 90, effort: 10, compressionLevel: 9 };

/** Đặt ảnh vào khung vuông `size`, giữ NGUYÊN tỉ lệ (không kéo giãn). */
const square = (buf, size) =>
  sharp(buf)
    .resize(size, size, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: 'lanczos3',
    })
    .png({ compressionLevel: 9 })
    .toBuffer();

/** Dựng file .ico thật (container nhiều độ phân giải, dữ liệu PNG bên trong). */
function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = icon
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(16 * entries.length);
  let offset = header.length + dir.length;
  entries.forEach((e, i) => {
    const b = i * 16;
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, b + 0);
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, b + 1);
    dir.writeUInt8(0, b + 2); // số màu bảng
    dir.writeUInt8(0, b + 3); // reserved
    dir.writeUInt16LE(1, b + 4); // planes
    dir.writeUInt16LE(32, b + 6); // bits per pixel
    dir.writeUInt32LE(e.data.length, b + 8);
    dir.writeUInt32LE(offset, b + 12);
    offset += e.data.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.data)]);
}

/**
 * Ảnh xem trước khi chia sẻ link (1200x630). Nền tối là HẰNG thương hiệu (không theo chế độ của
 * người đọc - nền tảng chia sẻ cache một ảnh cho mọi người), nên lấy bảng TỐI của tsudev.
 *
 * Hoạ tiết chữ ký `quang-sang` (tsudev-standards v5.0.0, DESIGN_SYSTEM.md mục 1.2.4): cùng hoạ tiết
 * với nền hero trang chủ (`.tsu-quang-sang` ở globals.css) - quầng sáng ở ĐỈNH ảnh + vòng cung mảnh,
 * vẽ bằng `glow`/`accent` đọc THẲNG từ `.standards/tokens/products/tsudev.json` (không chép mã màu),
 * độ phủ ≤ 15%.
 *
 *   node packages/brand/build-assets.js --chi-og   # chỉ sinh lại og-image.png
 */
async function buildOg(lockup) {
  console.log('\n[5/5] Ảnh Open Graph 1200x630 - hoạ tiết quang-sang');
  const product = JSON.parse(
    fs.readFileSync(path.join(ROOT, '.standards', 'tokens', 'products', 'tsudev.json'), 'utf8')
  );
  if (product.motif !== 'quang-sang')
    throw new Error(`tsudev.json motif = ${product.motif}, og-image chỉ biết vẽ quang-sang`);
  const dark = product.colors.dark;
  // glow là rgba(r, g, b, a) - tách để SVG dùng stop-opacity; chặn trần 15% theo chuẩn.
  const m = /rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)/.exec(dark.glow);
  if (!m) throw new Error(`glow không phải rgba(): ${dark.glow}`);
  const glowRgb = `rgb(${m[1]},${m[2]},${m[3]})`;
  const glowA = Math.min(Number(m[4]), 0.15);
  const ACCENT_A = 0.12;
  const OG_W = 1200;
  const OG_H = 630;
  const LOGO_H = 300;
  const ogBackdrop = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}">
      <defs>
        <radialGradient id="quang" cx="0.5" cy="-0.1" r="0.75" gradientTransform="translate(0.5 0) scale(1 1.1) translate(-0.5 0)">
          <stop offset="0%" stop-color="${glowRgb}" stop-opacity="${glowA}"/>
          <stop offset="100%" stop-color="${glowRgb}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="loi" cx="0.5" cy="-0.06" r="0.32">
          <stop offset="0%" stop-color="${dark.accent}" stop-opacity="${ACCENT_A}"/>
          <stop offset="100%" stop-color="${dark.accent}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="mep" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stop-color="${dark.accent}" stop-opacity="0"/>
          <stop offset="30%" stop-color="${dark.accent}" stop-opacity="${ACCENT_A}"/>
          <stop offset="70%" stop-color="${dark.accent}" stop-opacity="${ACCENT_A}"/>
          <stop offset="100%" stop-color="${dark.accent}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="${OG_W}" height="${OG_H}" fill="#0a0a0a"/>
      <rect width="${OG_W}" height="${OG_H}" fill="url(#quang)"/>
      <rect width="${OG_W}" height="${OG_H}" fill="url(#loi)"/>
      <ellipse cx="${OG_W / 2}" cy="-150" rx="560" ry="${150 + 260}" fill="none" stroke="url(#mep)" stroke-width="1.5"/>
      <text x="${OG_W / 2}" y="${OG_H - 92}" text-anchor="middle"
            font-family="DejaVu Sans, Verdana, sans-serif" font-size="30" fill="#d4d4d8">
        Hệ sinh thái phần mềm · Cài bằng một lệnh
      </text>
      <text x="${OG_W / 2}" y="${OG_H - 46}" text-anchor="middle"
            font-family="DejaVu Sans, Verdana, sans-serif" font-size="24" fill="${dark.primary}">
        tsumind.com
      </text>
    </svg>`
  );
  emit(
    'og-image.png',
    await sharp(ogBackdrop)
      .composite([
        await (async () => {
          const input = await lockupAt(lockup, LOGO_H).png().toBuffer();
          const { width } = await sharp(input).metadata();
          return { input, left: Math.round((OG_W - width) / 2), top: 120 };
        })(),
      ])
      .png(pngOpts)
      .toBuffer()
  );
}

/** Nạp master PNG RGBA (đã trong suốt) của bộ TsuMIND và cắt viền trong suốt thừa. */
const loadMaster = async (name) =>
  sharp(path.join(SRC, `${name}.png`))
    .ensureAlpha()
    .trim()
    .png()
    .toBuffer();

/** Logo ngang giữ NGUYÊN tỉ lệ, cao `h` px (rộng tự tính). */
const lockupAt = (buf, h) => sharp(buf).resize({ height: h, fit: 'inside' });

/** Dải trong suốt RỘNG NHẤT theo cột (`axis='x'`) hoặc hàng (`'y'`) của ảnh RGBA: `[đầu, cuối)` hoặc null. */
async function widestGap(buf, axis) {
  const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
  const [outer, inner] = axis === 'x' ? [info.width, info.height] : [info.height, info.width];
  const alpha = (o, i) => data[(axis === 'x' ? i * info.width + o : o * info.width + i) * 4 + 3];
  let best = null;
  let start = -1;
  for (let o = 0; o <= outer; o++) {
    let empty = o < outer;
    for (let i = 0; empty && i < inner; i++) if (alpha(o, i) > 16) empty = false;
    if (empty && start < 0) start = o;
    if (!empty && start >= 0) {
      if (!best || o - start > best[1] - best[0]) best = [start, o];
      start = -1;
    }
  }
  return { gap: best, width: info.width, height: info.height };
}

/**
 * Chỉ phần CHỮ "TSUMIND" của logo ngang (wordmark, Phase UX3-m - dòng "Tác giả" trên thẻ app).
 * Cắt từ master, không vẽ lại: (1) bỏ cú - lấy phần phải của khe cột trong suốt rộng nhất
 * (master 884px: cột 373-409); (2) bỏ đường mạch gạch chân dưới chữ (phiếu LO1 2C "bỏ gạch chân") -
 * lấy phần trên của khe hàng trong suốt rộng nhất. Mỗi bước một pipeline: trong MỘT pipeline sharp
 * chạy trim TRƯỚC extract. Master đổi bố cục mà mất khe ⇒ ném lỗi, không đoán.
 */
async function wordmarkOf(buf) {
  const cols = await widestGap(buf, 'x');
  if (!cols.gap || cols.gap[1] - cols.gap[0] < 8)
    throw new Error('wordmark: không tìm thấy khe giữa cú và chữ');
  const text = await sharp(buf)
    .extract({ left: cols.gap[1], top: 0, width: cols.width - cols.gap[1], height: cols.height })
    .png()
    .toBuffer();
  const trimmed = await sharp(text).trim().png().toBuffer();
  const rows = await widestGap(trimmed, 'y');
  if (!rows.gap || rows.gap[1] - rows.gap[0] < 3)
    throw new Error('wordmark: không tìm thấy khe giữa chữ và gạch chân');
  const glyphs = await sharp(trimmed)
    .extract({ left: 0, top: 0, width: rows.width, height: rows.gap[0] })
    .png()
    .toBuffer();
  return sharp(glyphs).trim().png().toBuffer();
}

/** Bậc chiều cao wordmark (Wordmark.tsx đọc cùng danh sách - đổi thì đổi cả hai). */
const WORDMARK_HEIGHTS = [16, 32, 48];

async function buildWordmarks(lockup, lockupLight) {
  for (const [name, buf] of [
    ['tsumind-wordmark', await wordmarkOf(lockup)],
    ['tsumind-wordmark-light', await wordmarkOf(lockupLight)],
  ]) {
    const meta = await sharp(buf).metadata();
    console.log(
      `  ${name}: ${meta.width}x${meta.height} (tỉ lệ ${(meta.width / meta.height).toFixed(4)})`
    );
    for (const h of WORDMARK_HEIGHTS) {
      const base = lockupAt(buf, h);
      emit(
        `brand/${name}-${h}h.avif`,
        await base.clone().avif({ quality: 70, effort: 9 }).toBuffer()
      );
      emit(
        `brand/${name}-${h}h.webp`,
        await base.clone().webp({ quality: 90, effort: 6 }).toBuffer()
      );
    }
    emit(`brand/${name}-48h.png`, await lockupAt(buf, 48).png(pngOpts).toBuffer());
  }
}

async function main() {
  for (const pub of APPS) ensureDir(pub);

  // Từ 01/12/2026 (TM7 B5): bộ nhận diện TsuMIND - master chép NGUYÊN từ
  // tsumind-standards v10.7.0 `assets/brand/tsumind/source/master/` (BRAND_ASSETS.md mục 16):
  // `tsumind-mark` (cú trong vòng tròn, cho chỗ vuông + favicon), `tsumind-lockup` (cú + chữ,
  // nền TỐI) và `tsumind-lockup-light` (chữ Midnight Navy cho nền SÁNG). Chỉ thu nhỏ, không vẽ lại.
  console.log('\n[1/5] Logo TsuMIND - biểu tượng vuông + logo ngang hai bản Tối/Sáng');
  const mark = await loadMaster('tsumind-mark');
  const lockup = await loadMaster('tsumind-lockup');
  const lockupLight = await loadMaster('tsumind-lockup-light');
  if (process.argv.includes('--chi-og')) return buildOg(lockup);
  if (process.argv.includes('--chi-wordmark')) return buildWordmarks(lockup, lockupLight);

  emit(
    'brand/tsumind-mark.png',
    await sharp(await square(mark, 1024))
      .png(pngOpts)
      .toBuffer()
  );
  // Logo.tsx chọn bậc vừa cỡ qua <picture> + srcset (AVIF trước, WebP sau, PNG cuối) - đổi
  // bậc thì sửa MARK_SIZES / LOCKUP_HEIGHTS ở Logo.tsx.
  for (const s of [48, 96, 144, 192]) {
    const base = sharp(await square(mark, s));
    emit(
      `brand/tsumind-mark-${s}.avif`,
      await base.clone().avif({ quality: 70, effort: 9 }).toBuffer()
    );
    emit(
      `brand/tsumind-mark-${s}.webp`,
      await base.clone().webp({ quality: 90, effort: 6 }).toBuffer()
    );
  }
  emit(
    'brand/tsumind-mark-256.png',
    await sharp(await square(mark, 256))
      .png(pngOpts)
      .toBuffer()
  );
  for (const [name, buf] of [
    ['tsumind-lockup', lockup],
    ['tsumind-lockup-light', lockupLight],
  ]) {
    for (const h of [40, 80, 120, 160]) {
      const base = lockupAt(buf, h);
      emit(
        `brand/${name}-${h}h.avif`,
        await base.clone().avif({ quality: 70, effort: 9 }).toBuffer()
      );
      emit(
        `brand/${name}-${h}h.webp`,
        await base.clone().webp({ quality: 90, effort: 6 }).toBuffer()
      );
    }
    emit(`brand/${name}-160h.png`, await lockupAt(buf, 160).png(pngOpts).toBuffer());
  }
  await buildWordmarks(lockup, lockupLight);

  console.log('\n[2/5] Avatar mặc định - quả cầu lưới, 6 tông × 2 mức chi tiết');
  for (const d of [DETAIL.lg, DETAIL.sm]) {
    for (const v of AVATAR_VARIANTS) {
      const svg = networkGlobeSvg({ hue: BASE_HUE + v.hue, size: d.size, detail: d });
      emit(
        `${d.dir}/${v.name}.webp`,
        await sharp(Buffer.from(svg)).webp({ quality: 88, effort: 6 }).toBuffer()
      );
    }
  }

  console.log('\n[3/5] Favicon - biểu tượng cú TsuMIND, nền trong suốt');
  // TsuMIND (BRAND_ASSETS.md mục 16.2): favicon là BIỂU TƯỢNG (cú trong vòng tròn) - chữ
  // "TSUMIND" ở 16-48px không đọc được.
  const PNG_SMALL = { compressionLevel: 9, palette: true, quality: 90, effort: 10 };
  const iconAt = (size) => square(mark, size);
  const iconPng = async (size) =>
    sharp(await iconAt(size))
      .png(PNG_SMALL)
      .toBuffer();

  // Nền đặc cho icon mà HỆ ĐIỀU HÀNH tự tô nền nếu để trong suốt (iOS, maskable
  // Android). Dùng gần-đen #0A0A0A = `--bg-base` chế độ Tối: logo vốn vẽ trên nền
  // đen, nên đây là nền nó được thiết kế cho.
  const SOLID_BG = { r: 0x0a, g: 0x0a, b: 0x0a, alpha: 1 };

  // `removeAlpha()` hạ PNG xuống color type 2 (RGB) để `scripts/check-brand-assets.js`
  // đọc được "nền đặc" từ header ảnh mà không cần giải mã pixel.
  const onSolid = async (size, scale) => {
    const inner = Math.round(size * scale);
    const pad = Math.round((size - inner) / 2);
    return sharp({ create: { width: size, height: size, channels: 4, background: SOLID_BG } })
      .composite([{ input: await iconAt(inner), top: pad, left: pad }])
      .flatten({ background: SOLID_BG })
      .removeAlpha()
      .png(PNG_SMALL)
      .toBuffer();
  };

  emit('android-chrome-512x512.png', await iconPng(512));
  emit('android-chrome-192x192.png', await iconPng(192));
  // Maskable: Android xén theo hình dạng máy, vùng an toàn là 80% giữa.
  emit('android-chrome-maskable-512x512.png', await onSolid(512, 0.8));
  emit('android-chrome-maskable-192x192.png', await onSolid(192, 0.8));
  // apple-touch-icon `MUST` nền đặc: iOS tô ĐEN vào chỗ trong suốt và tự bo góc.
  emit('apple-touch-icon.png', await onSolid(180, 0.9));
  emit('favicon-96x96.png', await iconPng(96));
  emit('favicon-32x32.png', await iconAt(32));
  emit('favicon-16x16.png', await iconAt(16));

  // ICO thật bảy lớp (BRAND_ASSETS.md mục 7).
  const icoEntries = [];
  for (const size of [16, 24, 32, 48, 64, 128, 256])
    icoEntries.push({
      size,
      data: await sharp(await iconAt(size))
        .png(PNG_SMALL)
        .toBuffer(),
    });
  emit('favicon.ico', buildIco(icoEntries));

  console.log('\n[4/5] Web app manifest');
  const manifest = {
    name: 'TsuMIND - Hệ sinh thái phần mềm',
    short_name: 'TsuMIND',
    description:
      'Tìm, tải và cài ứng dụng của hệ sinh thái TsuMIND bằng một lệnh: winget, Scoop, Homebrew, APT, DNF.',
    start_url: '/',
    display: 'standalone',
    // = `--bg-base` chế độ Tối (mặc định); `test/themeTokens.test.ts` canh.
    theme_color: '#0a0a0a',
    background_color: '#0a0a0a',
    // `purpose` khai TÁCH BẠCH: gộp 'any maskable' trên một ảnh thì một trong hai
    // cách Android dùng nó chắc chắn sai.
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/android-chrome-maskable-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/android-chrome-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
  };
  emit('site.webmanifest', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'));

  await buildOg(lockup);

  console.log('\nXong. Đầu ra:');
  for (const pub of APPS) console.log('  ' + path.relative(ROOT, pub));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

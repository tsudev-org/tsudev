// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

import { readFileSync } from 'fs';
import { join } from 'path';

/** Tên lớp hoạ tiết (`.tsu-pt-<loại>`) - tên hình hoặc danh mục `ecosystem.ts`. */
type PatternKind = string;
const KINDS = ['circuit', 'ruled', 'quote', 'pixel', 'nodes'];
const CATEGORIES = ['system', 'files', 'network', 'utility'];

/**
 * Phase UX3-n: hoạ tiết theo thể loại thay nền dải chuyển sắc.
 *
 * 1. Tương phản: hoạ tiết là một lớp màu phủ lên nền thẻ, nên chữ đứng trên nó phải đạt WCAG AA (4.5:1) ở điểm
 *    TỆ NHẤT - nơi hoạ tiết đậm nhất (`--pt-a` × `--pt-k` đọc THẲNG từ globals.css, mask mờ dần coi như không có). Đo ở CẢ HAI chế độ từ
 *    `packages/ui/src/tokens.css` (bản sinh từ bộ quy ước), và ở cả nền thẻ khi rê chuột.
 * 2. Quét nguồn: ba component từng vẽ `linear-gradient` không được mọc lại nó.
 */
const ROOT = join(__dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const TOKENS = readFileSync(
  join(ROOT, '..', '..', 'packages', 'ui', 'src', 'tokens.css'),
  'utf8'
).replace(/\/\*[\s\S]*?\*\//g, '');

/** Biến CSS mà một phần tử khớp `selector` nhìn thấy: `:root` trần trước, khối của chế độ sau. */
function tokensIn(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([^{}]+)\{([^{}]*)\}/g;
  const blocks: [string[], string][] = [];
  for (let m = re.exec(TOKENS); m; m = re.exec(TOKENS)) {
    blocks.push([
      (m[1] as string).split(',').map((x) => x.replace(/\s+/g, ' ').trim()),
      m[2] as string,
    ]);
  }
  for (const want of [':root', selector]) {
    for (const [sels, body] of blocks) {
      if (!sels.includes(want)) continue;
      for (const d of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
        out[d[1] as string] = (d[2] as string).trim();
    }
  }
  return out;
}

const rgb = (hex: string) => {
  const h = hex.replace('#', '');
  expect(h).toMatch(/^[0-9a-f]{6}$/i);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const hex = (c: number[]) =>
  '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** `color-mix(in srgb, a p, b)` và cũng là phép phủ `a` độ mờ `p` lên `b`. */
const mix = (a: string, b: string, p: number) => {
  const x = rgb(a);
  const y = rgb(b);
  return hex(x.map((v, i) => v * p + (y[i] as number) * (1 - p)));
};
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

const CSS = read('styles/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');
const RULES: [string[], string][] = [];
for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  RULES.push([
    (m[1] as string).split(',').map((x) => x.replace(/\s+/g, ' ').trim()),
    m[2] as string,
  ]);
}
/** Thân MỌI khối CSS có `sel` trong danh sách selector, nối lại (null nếu không có). */
const findBlock = (sel: string) => {
  const bodies = RULES.filter(([sels]) => sels.includes(sel)).map(([, b]) => b);
  return bodies.length ? bodies.join('\n') : null;
};
function block(sel: string): string {
  const b = findBlock(sel);
  expect({ sel, found: b !== null }).toEqual({ sel, found: true });
  return b as string;
}
const num = (body: string, prop: string) => {
  const m = new RegExp(`${prop}:\\s*([\\d.]+)`).exec(body);
  expect({ prop, m: Boolean(m) }).toEqual({ prop, m: true });
  return Number((m as RegExpExecArray)[1]);
};
const spec = (kind: PatternKind) => {
  const b = block(`.tsu-pt-${kind}`);
  const tone = /--pt-color:\s*var\((--[\w-]+)\)/.exec(b);
  return { alpha: num(b, '--pt-a'), tone: (tone as RegExpExecArray)[1] as string };
};
const CARD_K = num(block('.tsu-glow-card.tsu-pt'), '--pt-k');
const MARGIN_A = num(block('.tsu-pt-ruled::after'), '--pt-margin-a');

/** Các lớp màu một hoạ tiết phủ lên nền: nét chính + (giấy kẻ dòng) lề đỏ. */
function layers(kind: PatternKind, tone: string, k: number): [string, number][] {
  const out: [string, number][] = [[tone, spec(kind).alpha * k]];
  if (findBlock(`.tsu-pt-${kind}::after`) !== null) out.push(['--danger', MARGIN_A * k]);
  return out;
}

const MODES: [string, string][] = [
  ['Tối', ":root[data-theme='dark']"],
  ['Sáng', ":root[data-theme='light']"],
];

describe.each(MODES)('chữ trên nền hoạ tiết - chế độ %s', (_label, selector) => {
  const t = tokensIn(selector);
  const v = (name: string) => {
    const x = t[name];
    expect({ name, x }).toEqual({ name, x: expect.stringMatching(/^#[0-9a-f]{6}$/i) });
    return x as string;
  };

  // Khối trang chủ: nền thẻ = 4% sắc thẻ trên --bg-surface (.tsu-sc), hoạ tiết vẽ bằng chính sắc thẻ.
  // `.tsu-sc-<tone>.tsu-pt` chọn hình; khối showcase đặt `--pt-color: var(--sc)`.
  const SHOWCASE: [string, string, string][] = [
    ['apps', 'circuit', '--primary'],
    ['docs', 'ruled', '--success'],
    ['blog', 'quote', '--accent'],
    ['games', 'pixel', '--warning'],
  ];
  test.each(SHOWCASE)('thẻ trang chủ %s (%s)', (tone, kind, sc) => {
    expect(block(`.tsu-sc-${tone}.tsu-pt`)).toBe(block(`.tsu-pt-${kind}`));
    expect(block(`.tsu-sc-${tone}`)).toContain(`--sc: var(${sc})`);
    const base = mix(v(sc), v('--bg-surface'), 0.04);
    for (const [color, a] of layers(kind, sc, 1)) {
      const bg = mix(v(color), base, a);
      for (const ink of ['--text-primary', '--text-secondary', '--text-link']) {
        expect({ ink, color, ratio: contrast(v(ink), bg) >= 4.5 }).toEqual({
          ink,
          color,
          ratio: true,
        });
      }
    }
  });

  // Thẻ /apps: nền --bg-surface, khi rê chuột 55% --bg-hover (.tsu-glow-card); hoạ tiết nhân `--pt-k` của `.tsu-glow-card.tsu-pt`.
  test.each(CATEGORIES)('thẻ /apps danh mục %s', (kind) => {
    const surface = v('--bg-surface');
    for (const base of [surface, mix(v('--bg-hover'), surface, 0.55)]) {
      for (const [color, a] of layers(kind, spec(kind).tone, CARD_K)) {
        const bg = mix(v(color), base, a);
        for (const ink of ['--text-primary', '--text-secondary', '--text-muted']) {
          expect({ ink, color, ratio: contrast(v(ink), bg) >= 4.5 }).toEqual({
            ink,
            color,
            ratio: true,
          });
        }
      }
    }
  });
});

describe('không còn nền dải chuyển sắc ở các component đã chuyển sang hoạ tiết', () => {
  it.each(['components/HomeShowcase.tsx', 'components/EcoIcon.tsx', 'components/EcoAppCard.tsx'])(
    '%s',
    (f) => {
      const src = read(f);
      expect(src).not.toMatch(/linear-gradient/);
      expect(src).toMatch(/tsu-pt( tsu-pt-| tsu-sc-)/);
    }
  );

  it('mọi loại hoạ tiết đều có lớp CSS (ô lặp SVG data URI, không ảnh ngoài)', () => {
    for (const kind of [...KINDS, ...CATEGORIES]) {
      expect(block(`.tsu-pt-${kind}`)).toMatch(/--pt-tile: url\("data:image\/svg\+xml,/);
    }
  });

  it('danh mục hoạ tiết khớp đúng union EcoCategory của ecosystem.ts', () => {
    const src = readFileSync(
      join(ROOT, '..', '..', 'packages', 'ui', 'src', 'lib', 'ecosystem.ts'),
      'utf8'
    );
    const m = /export type EcoCategory =([^;]+);/.exec(src);
    const union = [...((m as RegExpExecArray)[1] as string).matchAll(/'(\w+)'/g)]
      .map((x) => x[1])
      .sort();
    expect(union).toEqual([...CATEGORIES].sort());
  });

  it('hoạ tiết đứng yên dưới prefers-reduced-motion', () => {
    const css = read('styles/globals.css');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.tsu-pt::before \{\s*animation: none !important;/
    );
  });
});

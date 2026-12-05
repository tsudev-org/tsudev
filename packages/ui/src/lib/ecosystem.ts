/**
 * Danh mục sản phẩm của hệ sinh thái tsudev - các app có WEBSITE RIÊNG (*.tsudev.com)
 * hoặc trang phát hành riêng trên GitHub, nằm NGOÀI cơ sở dữ liệu của tsudev.com.
 *
 * Vì sao là dữ liệu tĩnh chứ không phải bảng `Project` trong DB:
 *  - Đây là danh bạ ĐIỀU HƯỚNG ra các website khác, không phải bản phát hành do
 *    tsudev.com niêm phong + ký. Bản phát hành có chữ ký vẫn đi qua `/projects`.
 *  - SiteFooter (packages/ui) cũng cần danh sách này, mà footer không gọi API.
 *
 * Mọi đường link dưới đây ĐÃ ĐO ngày 10/11/2026 (tên + logo đo lại 13/11/2026) (curl: website 200 kèm <title>
 * đúng sản phẩm; `releases/latest` có bản phát hành; gói winget có thư mục phiên
 * bản trong microsoft/winget-pkgs; gói Scoop / Homebrew được CI của bucket và tap
 * cài thử thật - đo 11/11/2026; gói `pkg` trong kho APT/RPM pkg.tsumind.com được CI
 * của tsumind-org/linux-packages cài thật trên Ubuntu, Debian, Fedora - đo 11/11/2026). Thêm mục mới thì đo lại như vậy - một nút
 * "Tải về" trỏ vào trang 404 tệ hơn không có nút.
 *
 * Repo nằm ở `tsumind-org` (tên cũ `tsudev-org` trước 30/11/2026) - KHÔNG BAO GIỜ trỏ về tên cũ dưới `tsudev-tsudev`
 * (xem CLAUDE.md: tên repo cũ là bất khả xâm phạm).
 */

import { PKG_CATALOG } from './pkgCatalog.generated';
import CONTRIBUTORS from './contributors.json';

export type EcoPlatform = 'windows' | 'android' | 'apple' | 'linux';

export const ECO_PLATFORM_LABEL: Record<EcoPlatform, string> = {
  windows: 'Windows',
  android: 'Android',
  apple: 'macOS / iOS',
  linux: 'Linux',
};

export type EcoCategory = 'system' | 'files' | 'network' | 'utility';

export const ECO_CATEGORY_LABEL: Record<EcoCategory, string> = {
  system: 'Hệ thống',
  files: 'Tệp & dữ liệu',
  network: 'Mạng & chia sẻ',
  utility: 'Tiện ích',
};

/** Một dòng trạng thái nền tảng chưa phát hành - xem `EcoApp.otherPlatforms`. */
export type EcoOtherPlatform = {
  /** Vd. "Linux, macOS". */
  label: string;
  /** Biểu tượng hiện trước nhãn, theo thứ tự. */
  icons: readonly EcoPlatform[];
  /**
   * `paused` = tạm dừng phát triển (ADR-0009, chỉ nền tảng trong `ADR0009_PAUSED`); `na` = không áp dụng (kèm
   * `reason`); `soon` = đang phát triển, chưa có bản tải (phiếu `20261203-WEB2` Tsu Tmy LINK) - chỉ cho nền tảng
   * KHÔNG bị ADR-0009 dừng.
   */
  status: 'paused' | 'na' | 'soon';
  /** Lý do (hiện ở `title`) - bắt buộc với `na`. */
  reason?: string;
};

/** Nhãn của nền tảng không áp dụng (vd. app quản lý phân vùng trên điện thoại). */
export const ECO_NA_LABEL = 'Không áp dụng';

/** Nhãn của nền tảng đang phát triển, chưa có bản tải (`EcoOtherPlatform.status = 'soon'`). */
export const ECO_SOON_LABEL = 'Sắp có';

export type EcoApp = {
  /** Khoá ổn định - dùng cho React key và tham số chọn nhiều. */
  id: string;
  name: string;
  /** Một dòng, hiện trên thẻ. */
  tagline: string;
  category: EcoCategory;
  platforms: EcoPlatform[];
  /**
   * Nền tảng trong `platforms` đang TẠM DỪNG PHÁT TRIỂN (ADR-0009 bộ quy ước v12.0.0): bản đã phát hành vẫn
   * tải được, không nhận bản mới. KHÔNG gõ tay - suy từ `ADR0009_PAUSED` trừ `ADR0009_CONTINUING`.
   */
  pausedPlatforms: EcoPlatform[];
  /**
   * Nền tảng CHƯA từng phát hành mà website sản phẩm vẫn nêu trạng thái (phiếu `20261203-WEB2` TsuDisk) - hiện sau
   * `platforms`. Nhãn tự viết vì `apple` gộp macOS với iOS mà hai bên có thể khác trạng thái. `paused` CHỈ hợp lệ
   * cho nền tảng trong `ADR0009_PAUSED` (test canh); `na` = nền tảng không cho loại app này chạy, kèm `reason`.
   */
  otherPlatforms?: readonly EcoOtherPlatform[];
  /** Trang sản phẩm riêng - mở tab mới. */
  website?: string;
  /**
   * Tên miền CŨ của website vẫn sống (chuyển hướng về `website`). Chỉ để ghép gói ở kho
   * mà bản đã phát hành còn mang `homepage` cũ - kho APT/RPM chỉ dựng lại gói khi app có
   * phiên bản mới. Không hiện ra giao diện.
   */
  oldWebsites?: readonly string[];
  /** Trang phát hành mới nhất (GitHub Releases) - mở tab mới. */
  releases?: string;
  /** Mã gói winget ĐÃ có trong microsoft/winget-pkgs. */
  winget?: string;
  /** Gói Scoop (bucket tsumind-org/scoop-bucket) - suy từ catalog của bucket, không gõ tay. */
  scoop?: string;
  /** Cask Homebrew (tap tsumind-org/homebrew-tap) - suy từ catalog của tap, không gõ tay. */
  brew?: string;
  /**
   * Gói trong kho APT/RPM `pkg.tsumind.com` - KHÔNG gõ tay: suy từ bản chụp
   * `pkgCatalog.generated.ts` (catalog.json của kho) theo `website` = `homepage`.
   */
  pkg?: string;
  /** Kiến trúc của gói `pkg` (vd. "Linux x86-64 · ARM64"), cùng nguồn với `pkg`. */
  pkgArch?: string;
  /**
   * Nhãn OPEN (true) / PRIVATE (false) - KHÔNG gõ tay (tsudev-standards PRODUCT_POLICY 3.7.7, phiếu ECO2):
   * suy từ `visibility` của `repo` trong bản chụp `contributors.json` (`npm run eco:contributors`, chạy
   * trong CI). Chỉ `public` mới là OPEN; không có `repo`, repo không đọc được hay private ⇒ PRIVATE.
   */
  openSource: boolean;
  /**
   * Repo GitHub chứa mã nguồn `<owner>/<tên>` (`tsumind-org/*`, hoặc repo còn sống dưới `tsudev-tsudev` như
   * La bàn) - nguồn của nhãn OPEN/PRIVATE và số contributors (`scripts/eco-contributors.js` đọc trường
   * này). KHÔNG BAO GIỜ trỏ tên cũ đã chuyển/đổi tên (test canh).
   */
  repo?: string;
  /**
   * Repo GỐC `<owner>/<tên>` của app fork (phiếu BQ1C, BQ1 mục 4: "đếm cả repo gốc") - số contributors cộng người
   * KHÁC NHAU của cả `repo` và `upstream`. PHẢI đặt ngay dòng sau `repo:` (script đọc theo cặp).
   */
  upstream?: string;
  /**
   * Số người đóng góp KHÁC chủ dự án (đã lọc bot + tài khoản TsuMIND) - KHÔNG gõ tay: suy từ bản chụp
   * `contributors.json` theo `repo`. Không có `repo` ⇒ 0.
   */
  contributors?: number;
  /**
   * LOGO THẬT của app (đường dẫn trên tsudev.com) - chỉ app có logo riêng; tự lưu vì CSP `img-src` của
   * tsudev.com chỉ cho 'self'. Hai loại:
   * - WebP vuông 128px, sinh bằng `packages/brand/build-eco-icons.js` (logo đã trong suốt, đọc được ở cả hai nền);
   * - SVG nền trong suốt cho nền Tối, sinh bằng `packages/brand/build-vector-marks.js` từ logo vẽ trên ô nền
   *   tối (24/11/2026) - LUÔN đi kèm `logoLight`.
   */
  logo?: string;
  /** Bản SVG cho nền Sáng (nét trắng đổi sang màu nền gốc của logo) - bắt buộc khi `logo` là SVG. */
  logoLight?: string;
  /**
   * Ô màu riêng [màu đầu, màu cuối] của dải chuyển sắc - nền của `icon` khi app
   * CHƯA có logo riêng (favicon của nó là con cú dùng chung, đặt lên danh bạ thì
   * mọi thẻ giống hệt nhau). Mỗi app một sắc độ khác nhau; glyph vẽ màu trắng nên
   * màu đầu phải đủ đậm (>= 3:1 với trắng - WCAG 1.4.11 cho đồ hoạ).
   */
  tint: readonly [string, string];
  /** Glyph SVG nét 1.6 trên lưới 24x24 (cùng ngữ pháp với `ICONS` của packages/ui). */
  icon: string;
};

/** Nhãn kiến trúc của catalog (`x64`, `arm64`) cho người đọc. */
const ARCH_LABEL: Record<string, string> = { x64: 'x86-64', arm64: 'ARM64' };
const ARCH_ORDER: string[] = ['x64', 'arm64'];

/** So website theo dạng không có `/` cuối. */
const sameSite = (a?: string, b?: string) =>
  Boolean(a && b) && a!.replace(/\/$/, '') === b!.replace(/\/$/, '');

/**
 * Ghép gói từ catalog của BA kho (APT/RPM, Scoop, Homebrew) vào một sản phẩm, theo
 * website = homepage. KHÔNG gõ tay `pkg`/`scoop`/`brew` ở dữ liệu bên dưới - bản chụp
 * `pkgCatalog.generated.ts` (`npm run pkg:catalog`) là nguồn duy nhất, nên đổi tên gói ở
 * kho không còn để lại tên cũ trên site. Sản phẩm không có gói ở kho nào thì giữ nguyên
 * (không hiện lệnh - PACKAGING.md mục 8). Riêng winget giữ trong dữ liệu: manifest nằm ở
 * microsoft/winget-pkgs, không có catalog của mình.
 */
function withCatalog<
  T extends {
    website?: string;
    oldWebsites?: readonly string[];
    pkg?: string;
    pkgArch?: string;
    scoop?: string;
    brew?: string;
  },
>(item: T): T {
  const sites = [item.website, ...(item.oldWebsites ?? [])];
  const find = (list: readonly { name: string; homepage: string; arch: readonly string[] }[]) =>
    list.find((p) => sites.some((w) => sameSite(p.homepage, w)));
  const pkg = find(PKG_CATALOG.pkg);
  const scoop = find(PKG_CATALOG.scoop);
  const brew = find(PKG_CATALOG.brew);
  return {
    ...item,
    ...(pkg && {
      pkg: pkg.name,
      pkgArch: `Linux ${[...pkg.arch]
        .sort((a, b) => ARCH_ORDER.indexOf(a) - ARCH_ORDER.indexOf(b))
        .map((a) => ARCH_LABEL[a] ?? a)
        .join(' · ')}`,
    }),
    ...(scoop && { scoop: scoop.name }),
    ...(brew && { brew: brew.name }),
  };
}

/**
 * Thứ tự nền tảng tuyệt đối Website → Windows → Android (ADR-0009, bộ quy ước v12.0.0, chủ dự án chốt 02/12/2026):
 * Linux, macOS, iOS DỪNG cho mọi sản phẩm tới khi chủ dự án ấn định ngày. Website ghi "Tạm dừng phát triển"
 * thay vì "Sắp có"; bản đã phát hành giữ nguyên (không gỡ gói khỏi kho).
 */
export const ADR0009_PAUSED: readonly EcoPlatform[] = ['apple', 'linux'];

/**
 * Ngoại lệ ADR-0009 mục 4 - nền tảng chủ dự án đã ấn định cho phát triển tiếp. Thêm dòng ở đây CHỈ khi bảng mục 4
 * của ADR-0009 (`.standards/docs/adr/0009-*.md`) có dòng tương ứng; test `ecosystem.test.ts` đối chiếu.
 */
export const ADR0009_CONTINUING: Readonly<Record<string, readonly EcoPlatform[]>> = {
  lotus: ['linux'], // Lotus Share làm Linux song song (ngoại lệ trong yêu cầu gốc).
};

/** Nhãn hiển thị của nền tảng tạm dừng (ADR-0009 mục 2.4 điểm 2). */
export const ECO_PAUSED_LABEL = 'Tạm dừng phát triển';

function withPlatformPolicy(app: EcoAppInput): EcoAppInput & Pick<EcoApp, 'pausedPlatforms'> {
  const continuing = ADR0009_CONTINUING[app.id] ?? [];
  return {
    ...app,
    pausedPlatforms: app.platforms.filter(
      (p) => ADR0009_PAUSED.includes(p) && !continuing.includes(p)
    ),
  };
}

/** Dữ liệu khai tay của một app - nhãn, số contributors, nền tảng tạm dừng KHÔNG nằm ở đây (suy ra). */
type EcoAppInput = Omit<EcoApp, 'openSource' | 'contributors' | 'pausedPlatforms'>;

/**
 * Ghép từ bản chụp GitHub `contributors.json` (`npm run eco:contributors`) theo `repo`: nhãn OPEN khi và chỉ
 * khi repo `public` (PRODUCT_POLICY 3.7.7); repo không public thì 0 contributors và bỏ liên kết Releases
 * trỏ vào chính repo đó (repo private không được có nút/liên kết nguồn).
 */
function withGithub(app: EcoAppInput & Pick<EcoApp, 'pausedPlatforms'>): EcoApp {
  const visibility: Record<string, string> = CONTRIBUTORS.visibility;
  const counts: Record<string, number> = CONTRIBUTORS.repos;
  const open = Boolean(app.repo && visibility[app.repo] === 'public');
  if (open) return { ...app, openSource: true, contributors: counts[app.repo!] || 0 };
  const { releases, ...rest } = app;
  const leaksRepo = Boolean(app.repo && releases?.startsWith(`https://github.com/${app.repo}/`));
  return {
    ...rest,
    ...(releases && !leaksRepo && { releases }),
    openSource: false,
    contributors: 0,
  };
}

/** Tác giả của một app, dạng có cấu trúc để giao diện tự trình bày (Phase UX3-m, phiếu 20261203-LO1 mục 2C). */
export type EcoAuthorship = {
  /** Luôn là TsuMIND - mọi app trong danh bạ do chủ dự án xây dựng, sở hữu. */
  author: 'TsuMIND';
  /** Người đóng góp NGOÀI tác giả, từ bản chụp `contributors.json` (repo PRIVATE luôn 0). */
  contributors: number;
  /** Không có người đóng góp ngoài ⇒ nhãn "Tự phát triển". */
  selfDeveloped: boolean;
};

export function ecoAuthorship(app: Pick<EcoApp, 'contributors'>): EcoAuthorship {
  const contributors = Math.max(0, app.contributors ?? 0);
  return { author: 'TsuMIND', contributors, selfDeveloped: contributors === 0 };
}

/** "N người đóng góp" - tiếng Việt không chia số nhiều (thay "N Contributors" của ECO1-a). */
export const ecoContributorsLabel = (n: number): string => `${n} người đóng góp`;

/**
 * Dòng tác giả dạng chữ trơn (đọc màn hình, mô tả, chỗ không vẽ được ảnh): "Tác giả: TsuMIND - Tự phát
 * triển" hoặc "Tác giả: TsuMIND + 3 người đóng góp". Thẻ app vẽ bằng ảnh chữ TSUMIND + nhãn, không dùng chuỗi này.
 */
export function ecoAuthorLine(app: Pick<EcoApp, 'contributors'>): string {
  const a = ecoAuthorship(app);
  return a.selfDeveloped
    ? `Tác giả: ${a.author} - Tự phát triển`
    : `Tác giả: ${a.author} + ${ecoContributorsLabel(a.contributors)}`;
}

export const ECOSYSTEM_APPS: EcoApp[] = (
  [
    {
      id: 'trafficmonitor',
      // Tên sản phẩm TsuTramon từ 24/11/2026 (repo tsumind-org/tsutramon, phiếu 20261124-TM1).
      // GIỮ: id `trafficmonitor` (data-product, logo). Gói Scoop `tsutramon` từ 04/12/2026 (phiếu WEB-0004).
      // winget `tsudev.TrafficMonitor` CHƯA có (PR winget-pkgs #477193 chờ duyệt) - đừng
      // thêm trường `winget` trước khi gói vào kho.
      name: 'TsuTramon',
      tagline:
        'Theo dõi tốc độ mạng, CPU, RAM trên thanh tác vụ Windows - bản Việt hoá, gia cố bảo mật của TrafficMonitor.',
      category: 'system',
      platforms: ['windows'],
      // Tên miền tsumind.com từ TM10 (đo 03/12/2026: tramon.tsudev.com 301 sang đây).
      website: 'https://tramon.tsumind.com',
      releases: 'https://github.com/tsumind-org/tsutramon/releases/latest',
      repo: 'tsumind-org/tsutramon',
      upstream: 'zhongyang219/TrafficMonitor',
      logo: '/eco/trafficmonitor.webp',
      tint: ['#4f46e5', '#312e81'],
      icon: 'M4.5 17a7.5 7.5 0 1 1 15 0M12 17l3.6-5.2M7.6 13.4h.01M12 9.6v.01M16.4 13.4h.01',
    },
    {
      id: 'cwico',
      // Tên sản phẩm TsuCwico từ 16/11/2026 (repo tsumind-org/tsucwico, phiếu 20261116-90).
      // GIỮ: id `cwico`, winget `tsudev.cwico`, cwico.tsudev.com, logo.
      name: 'TsuCwico',
      tagline:
        'Rà quét sâu và gỡ phần mềm thừa trên Windows - chặn cứng thành phần hệ thống, tạo điểm khôi phục trước mỗi lần chạy.',
      category: 'system',
      platforms: ['windows'],
      website: 'https://cwico.tsumind.com', // đo 03/12/2026: cwico.tsudev.com 301 sang đây
      oldWebsites: ['https://cwico.tsudev.com'],
      releases: 'https://github.com/tsumind-org/tsucwico/releases/latest',
      winget: 'tsudev.cwico',
      repo: 'tsumind-org/tsucwico',
      // Logo riêng do chủ dự án giao 13/11/2026 (packages/brand/source/eco/) - repo cwico
      // nhận phiếu 20261113-01 để dùng nó cho app + website.
      logo: '/eco/cwico.webp',
      tint: ['#e11d48', '#881337'],
      icon: 'M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5',
    },
    {
      id: 'swico',
      // Tên sản phẩm TsuSwico từ 16/11/2026 (ADR-0001 repo tsumind-org/tsuswico, phiếu 20261116-S1).
      // GIỮ: id `swico`, winget `tsudev.SWICO`, swico.tsudev.com, lệnh swico.exe.
      name: 'TsuSwico',
      tagline:
        'Kiểm tra bản quyền Windows, Office và thu thập cấu hình phần cứng bằng một tệp .exe - dữ liệu không rời khỏi máy.',
      category: 'system',
      platforms: ['windows'],
      website: 'https://swico.tsumind.com', // đo 03/12/2026: swico.tsudev.com 301 sang đây
      oldWebsites: ['https://swico.tsudev.com'],
      releases: 'https://github.com/tsumind-org/tsuswico/releases/latest',
      winget: 'tsudev.SWICO',
      repo: 'tsumind-org/tsuswico',
      logo: '/eco/swico.svg',
      logoLight: '/eco/swico-light.svg',
      tint: ['#059669', '#064e3b'],
      icon: 'M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6zM8.8 12.2l2.2 2.2 4.4-4.4',
    },
    {
      id: 'disk',
      // Sản phẩm mới 16/11/2026 (phiếu 20261116-D1, repo tsumind-org/tsudisk); logo riêng 17/11/2026 (phiếu
      // 20261117-D2). Gói Scoop `tsudisk` từ 17/11/2026 (phiếu 20261117-D3) - tự lấy từ catalog, không khai tay.
      name: 'TsuDisk',
      tagline:
        'Quản lý phân vùng ổ cứng Windows an toàn: phân tích, lập kế hoạch, mở rộng ổ C: kể cả khi phân vùng Recovery chắn đường.',
      category: 'system',
      platforms: ['windows'],
      // Linux/macOS chưa từng phát hành - website sản phẩm ghi "tạm dừng" (ADR-0009), điện thoại không áp dụng
      // (phiếu 20261203-WEB2, đo disk.tsumind.com 03/12/2026).
      otherPlatforms: [
        { label: 'Linux, macOS', icons: ['linux', 'apple'], status: 'paused' },
        {
          label: 'Android, iOS',
          icons: ['android'],
          status: 'na',
          reason: 'Điện thoại không cho ứng dụng quản lý phân vùng ổ đĩa',
        },
      ],
      website: 'https://disk.tsumind.com', // phiếu 20261203-WEB1; tên cũ vẫn 200
      oldWebsites: ['https://disk.tsudev.com'],
      releases: 'https://github.com/tsumind-org/tsudisk/releases/latest',
      repo: 'tsumind-org/tsudisk',
      logo: '/eco/disk.svg',
      logoLight: '/eco/disk-light.svg',
      tint: ['#b45309', '#78350f'],
      icon: 'M4 13 6 5h12l2 8M4 13h16v6H4zM8 16h5M16.5 16h.01',
    },
    {
      id: 'tmylink',
      // Ra mắt website 03/12/2026 (phiếu 20261203-WEB1 dựng mới, 20261203-WEB2 ra mắt; đo tmylink.tsumind.com 200,
      // /en/ 200). Repo ở tổ chức RIÊNG `TsuTmyLINK` (ngoài tsumind-org), công khai. Release đầu v26.12.0401 (03/12/2026)
      // + gói Scoop `tsutmylink` (suy từ catalog) ⇒ Windows có bản tải (phiếu WEB-0002 3c/3d); winget chưa có; Android (P9) "Sắp có". Danh mục "văn phòng / công việc" của phiếu
      // chưa có trong `EcoCategory` ⇒ xếp "Tiện ích". Logo riêng từ 05/12/2026 (phiếu WEB-0008, dấu nền trong suốt của
      // website, `build-eco-icons.js`); `tint`/`icon` chỉ còn là dự phòng.
      name: 'Tsu Tmy LINK',
      tagline:
        'Bàn làm việc số cho cán bộ xã, phường: mọi hệ thống, văn bản và hạn xử lý ở một chỗ; dữ liệu chỉ ở trên máy.',
      category: 'utility',
      platforms: ['windows'],
      otherPlatforms: [
        { label: 'Android', icons: ['android'], status: 'soon' },
        { label: 'Linux, macOS, iOS', icons: ['linux', 'apple'], status: 'paused' },
      ],
      website: 'https://tmylink.tsumind.com',
      // Trang Release, không link thẳng tệp có số phiên bản (WEB-0002 3c).
      releases: 'https://github.com/TsuTmyLINK/tsutmylink/releases/latest',
      repo: 'TsuTmyLINK/tsutmylink',
      logo: '/eco/tmylink.webp',
      tint: ['#8a6a2b', '#4d3a14'],
      icon: 'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
    },
    {
      id: 'files',
      // Tên sản phẩm TsuFiles từ 12/11/2026 (ADR-0003 repo tsumind-org/tsufiles). Gói Scoop/Homebrew `tsufiles` từ
      // 04/12/2026 (WEB-0004, LO-0011); gói APT/RPM vẫn `tsudev-files` - suy từ catalog, đừng gõ tay.
      name: 'TsuFiles',
      tagline:
        'Chuyển đổi tệp ngoại tuyến bằng kéo thả - hơn 260 định dạng, không tải tệp lên mạng.',
      category: 'files',
      // Linux + macOS tạm dừng phát triển ở bản 2.4.1 (ADR-0009; phiếu 20261202-WEB1, tsufiles ADR-0008) - giữ trong
      // `platforms` vì bản cuối vẫn tải được; nhãn "tạm dừng" suy từ ADR0009_PAUSED.
      platforms: ['windows', 'apple', 'linux'],
      website: 'https://files.tsumind.com', // phiếu 20261202-WEB1
      repo: 'tsumind-org/tsufiles',
      logo: '/eco/files.webp',
      tint: ['#7c3aed', '#4c1d95'],
      icon: 'M6 3h7l5 5v4M6 3v18h6M13 3v5h5M14.5 17H21M18.5 14.5 21 17l-2.5 2.5',
    },
    {
      id: 'lotus',
      // Đổi tên thành Lotus Share 12/11/2026 (phiếu ~/projects/logs/handover/20261112-02_yeu-cau-dong-goi-
      // doi-ten-lotus-share.md): repo, gói APT/RPM, Scoop, Homebrew đều là `lotus-share`; gói cũ
      // `tsudev-lotus` chỉ còn là gói chuyển tiếp. Đo 12/11/2026. Đo 04/12/2026: lotus.tsumind.com 200 và cả hai tên
      // khai canonical tên mới (tên cũ vẫn 200, là homepage gói ở kho).
      name: 'Lotus Share',
      tagline:
        'Gửi tệp và tin nhắn giữa điện thoại, máy tính trong cùng mạng Wi-Fi - không cần Internet, mã hoá đầu cuối.',
      category: 'network',
      platforms: ['windows', 'android', 'apple', 'linux'],
      website: 'https://lotus.tsumind.com',
      releases: 'https://github.com/tsumind-org/lotus-share/releases/latest',
      repo: 'tsumind-org/lotus-share',
      logo: '/eco/lotus.webp',
      tint: ['#db2777', '#831843'],
      icon: 'M20.5 3.5 3.5 10l6.5 2.8L13 20zM10 12.8 20.5 3.5',
    },
    {
      id: 'sounddb',
      // Sản phẩm mới 17/11/2026 (phiếu 20261117-SD1, repo tsumind-org/sound-db, Apache-2.0). Đăng nhập bằng tài khoản
      // tsudev qua OIDC (client `sounddb`). Logo riêng từ 20/11/2026 (phiếu LG1, lấy từ website app). Bản đầu v26.11.1704 (17/11/2026) vào cả ba kho gói ⇒ ngoại lệ C4 tạm đã gỡ.
      name: 'Sound Db',
      tagline: 'Máy đo âm thanh chính xác: dB, phổ FFT, octave, cao độ - có cả bản chạy trên web.',
      category: 'utility',
      platforms: ['android', 'apple', 'windows', 'linux'],
      // Tên miền đổi 20/11/2026 (sound-db ADR-0007, phiếu SDB2); tên cũ giữ vĩnh viễn qua chuyển hướng.
      website: 'https://sound.tsudev.com',
      oldWebsites: ['https://sounddb.tsudev.com'],
      releases: 'https://github.com/tsumind-org/sound-db/releases/latest',
      repo: 'tsumind-org/sound-db',
      logo: '/eco/sounddb.svg',
      logoLight: '/eco/sounddb-light.svg',
      tint: ['#0f766e', '#134e4a'],
      icon: 'M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2M21 12h0',
    },
    {
      id: 'qulythuchi',
      // Sản phẩm mới 18/11/2026 (phiếu 20261118-QT3, repo tsumind-org/qulythuchi, AGPL-3.0). Từ 05/12/2026 KHÔNG tài khoản,
      // không máy chủ - dữ liệu mã hoá chỉ ở trên máy (ADR-0025 của repo đó, ADR-0008 bộ quy ước; phiếu WEB-0007).
      // Logo riêng từ 20/11/2026 (phiếu LG1, lấy từ website app).
      // Bản web /app/ dùng được ngay; bản cài ra ở P10 của repo đó ⇒ ngoại lệ C4 tạm (test/installChannels).
      name: 'Quly Thu Chi',
      tagline:
        'Quản lý thu chi cá nhân, dữ liệu mã hóa và chỉ ở trên máy: không tài khoản, không máy chủ.',
      category: 'utility',
      platforms: ['android', 'windows', 'linux'],
      website: 'https://qulythuchi.tsumind.com', // đo 03/12/2026: qulythuchi.tsudev.com 301 sang đây
      oldWebsites: ['https://qulythuchi.tsudev.com'],
      repo: 'tsumind-org/qulythuchi',
      logo: '/eco/qulythuchi.webp',
      tint: ['#0369a1', '#0c4a6e'],
      icon: 'M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2',
    },
    {
      id: 'compass',
      name: 'La bàn',
      tagline:
        'La bàn thông minh: bắc thực theo mô hình từ trường WMM, toạ độ, độ cao, thước thuỷ - không quảng cáo theo dõi.',
      category: 'utility',
      platforms: ['android'],
      website: 'https://compass.tsudev.com',
      // Repo PUBLIC (đo 25/11/2026) ⇒ OPEN. Giữ nguyên chủ `tsudev-tsudev` - KHÔNG chuyển/đổi tên repo.
      // Chưa có `releases`: mới có bản pre-release, `/releases/latest` của GitHub bỏ qua pre-release ⇒ 404.
      repo: 'tsudev-tsudev/app-la-ban',
      logo: '/eco/compass.webp',
      tint: ['#2563eb', '#1e3a8a'],
      icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
    },
    {
      id: 'contact',
      // Tên sản phẩm TsuContact từ 16/11/2026 (repo tsumind-org/tsucontact, phiếu 20261116-C1).
      // GIỮ: id `contact`, contact.tsudev.com. Winget `tsudev.TsuContact` chưa phát hành ⇒ chưa khai.
      name: 'TsuContact',
      tagline:
        'Chuyển danh bạ CSV sang vCard (.vcf) để nạp vào điện thoại, có xem trước từng trang.',
      category: 'files',
      platforms: ['windows'],
      // Website lên 10/11/2026 (phiếu 20261110-04 của repo tsudev-contact; đo 200 + <title>).
      website: 'https://contact.tsudev.com',
      releases: 'https://github.com/tsumind-org/tsucontact/releases/latest',
      repo: 'tsumind-org/tsucontact',
      logo: '/eco/contact.svg',
      logoLight: '/eco/contact-light.svg',
      tint: ['#0284c7', '#0c4a6e'],
      icon: 'M4 5h16v14H4zM9 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5.8 16.5a3.4 3.4 0 0 1 6.4 0M14 9.5h4M14 13h4',
    },
  ] as EcoAppInput[]
)
  .map(withCatalog)
  .map(withPlatformPolicy)
  .map(withGithub);

/**
 * Trò chơi của hệ sinh thái (org GitHub `TsuGameLabs`) - chạy trên TRÌNH DUYỆT ở
 * `<id>.tsumind.com` (Cloudflare Pages; tên cũ `<id>.tsudev.com` vẫn 200 - đo 04/12/2026, trừ
 * Núi Cấm 3D còn khai canonical tên cũ): không bản cài, không GitHub Releases, repo
 * private. Tách khỏi `ECOSYSTEM_APPS` vì không có lệnh cài, không lọc theo hệ điều hành.
 *
 * Nguồn sự thật: `danh-muc.json` của repo `TsuGameLabs/tsumind-game-kit` (phiếu
 * 20261112-02). `tagline` chép NGUYÊN VĂN `mo_ta` của tệp đó. Đã đo 12/11/2026: trang
 * chủ 200 + `<title>` đúng tên, `og-image.png` 200.
 *
 * CHỈ LIÊN KẾT, không nhúng iframe: game đặt `X-Frame-Options: SAMEORIGIN` và
 * `frame-ancestors 'self'`. KHÔNG đưa link studio World Editor của Núi Cấm 3D (sau
 * Cloudflare Access).
 */
export type EcoGame = {
  id: string;
  name: string;
  /** Thể loại (`the_loai` trong danh-muc.json). */
  genre: string;
  tagline: string;
  website: string;
  /** Như `EcoApp.oldWebsites` - tên miền cũ còn sống, chỉ để ghép gói ở kho. */
  oldWebsites?: readonly string[];
  openSource: false;
  /**
   * Bản cài máy tính trong kho APT/RPM (Tauri, repo `TsuGameLabs/tsumind-<id>-releases`) -
   * suy từ catalog của kho như `EcoApp.pkg`, KHÔNG gõ tay.
   */
  pkg?: string;
  pkgArch?: string;
  /**
   * Logo riêng của game (WebP vuông trên tsudev.com) - như `EcoApp.logo`. Sinh bằng
   * `packages/brand/build-eco-icons.js` từ logo chủ dự án giao (13/11/2026).
   */
  logo?: string;
  /** Như `EcoApp.tint` - nền ô khi chưa có `logo`. */
  tint: readonly [string, string];
  /** Đường vẽ SVG 24x24, nét 1.6 - cùng ngữ pháp với `EcoApp.icon`. */
  icon: string;
};

export const ECO_GAMES: EcoGame[] = (
  [
    {
      id: 'xin-chao-nui-cam',
      name: 'Xin Chào Núi Cấm',
      genre: 'Trò chơi khám phá',
      tagline:
        'Trò chơi khám phá vùng Núi Cấm (An Giang): ghép các ô cùng cấp trên lưới để nâng dần lên các biểu tượng của Núi Cấm. Phù hợp trẻ em, đồ hoạ tươi sáng, âm thanh nhẹ nhàng.',
      website: 'https://xin-chao-nui-cam.tsumind.com',
      oldWebsites: ['https://xin-chao-nui-cam.tsudev.com'],
      openSource: false,
      logo: '/eco/game-xin-chao-nui-cam.webp',
      tint: ['#16a34a', '#14532d'],
      icon: 'M3 19 9.5 8l4 6.5 2-3L21 19zM16.5 6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    },
    {
      id: 'chu-chim-vo-canh',
      name: 'Chú Chim Vỗ Cánh',
      genre: 'Trò chơi hành động',
      tagline:
        'Điều khiển chú chim sáo vỗ cánh bay qua các vách đá Núi Cấm (An Giang), nhặt trái thốt nốt để thêm điểm. Sáu chặng từ Chân núi tới Vồ Bồ Hong, rèn tập trung và phản xạ.',
      website: 'https://chu-chim-vo-canh.tsumind.com',
      oldWebsites: ['https://chu-chim-vo-canh.tsudev.com'],
      openSource: false,
      logo: '/eco/game-chu-chim-vo-canh.webp',
      tint: ['#d97706', '#78350f'],
      icon: 'M3 11c3-4 6-4 9 0 3-4 6-4 9 0M12 11v4.5M9.5 18.5h5',
    },
    {
      id: 'lat-manh-ghep',
      name: 'Lật Mảnh Ghép',
      genre: 'Trò chơi giải đố',
      tagline:
        'Lật thẻ tìm cặp hình giống nhau qua nhiều cấp độ và chủ đề - rèn trí nhớ, sự tập trung và tư duy logic.',
      website: 'https://lat-manh-ghep.tsumind.com',
      oldWebsites: ['https://lat-manh-ghep.tsudev.com'],
      openSource: false,
      logo: '/eco/game-lat-manh-ghep.webp',
      tint: ['#c026d3', '#701a75'],
      icon: 'M3.5 6h8v12h-8zM14.5 7.5 20 6l2 11.5-5.5 1.5M7.5 10.5v3',
    },
    {
      id: 'noi-hinh-giong-nhau',
      name: 'Nối Hình Giống Nhau',
      genre: 'Trò chơi trí tuệ',
      tagline:
        'Nối các cặp hình giống nhau bằng đường gấp khúc tối đa hai lần rẽ để xoá khỏi bảng; có điểm, combo và cấp độ tăng dần.',
      website: 'https://noi-hinh-giong-nhau.tsumind.com',
      oldWebsites: ['https://noi-hinh-giong-nhau.tsudev.com'],
      openSource: false,
      logo: '/eco/game-noi-hinh-giong-nhau.webp',
      tint: ['#0d9488', '#134e4a'],
      icon: 'M4 4h5v5H4zM15 15h5v5h-5zM6.5 9v8.5H15',
    },
    {
      id: 'luyen-go-phim',
      name: 'Luyện Gõ Phím',
      genre: 'Công cụ luyện tập',
      // Lệch NGUYÊN VĂN danh-muc.json có chủ ý (ECO2): thẻ PRIVATE không được có chữ "mã nguồn mở"
      // (PRODUCT_POLICY 3.7.7) - câu gốc nói về dự án thượng nguồn, dễ đọc thành chính trò chơi này.
      tagline:
        'Luyện gõ phím ngoại tuyến: đo WPM, độ chính xác, theo dõi tiến bộ cục bộ. Phát triển từ một dự án theo giấy phép MIT.',
      website: 'https://luyen-go-phim.tsumind.com',
      oldWebsites: ['https://luyen-go-phim.tsudev.com'],
      openSource: false,
      logo: '/eco/game-luyen-go-phim.webp',
      tint: ['#4f46e5', '#1e1b4b'],
      icon: 'M3 7h18v10H3zM6.5 10.5h.01M10 10.5h.01M13.5 10.5h.01M17 10.5h.01M8 14h8',
    },
    {
      id: 'nuicam3d',
      name: 'Núi Cấm 3D',
      genre: 'Trò chơi thế giới mở 3D',
      tagline:
        'Tham quan xã Núi Cấm trong thế giới 3D (three.js + Rapier), có studio World Editor riêng.',
      website: 'https://nuicam3d.tsudev.com',
      openSource: false,
      logo: '/eco/game-nuicam3d.webp',
      tint: ['#ea580c', '#7c2d12'],
      icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
    },
  ] as EcoGame[]
).map(withCatalog);

/**
 * Kho APT/RPM `pkg.tsumind.com` (tsumind-standards PACKAGING.md mục 5; phiếu WEB-0005 - khoá trùng từng byte bản tên cũ). Khóa chính RSA-4096 giữ ngoại tuyến;
 * CI chỉ có khóa con ký. Vân tay này PHẢI khớp `keys/` của tsumind-org/linux-packages.
 */
export const PKG_REPO = {
  url: 'https://pkg.tsumind.com',
  source: 'https://github.com/tsumind-org/linux-packages',
  keyring: 'https://pkg.tsumind.com/tsumind-archive-keyring.gpg',
  fingerprint: '3883 10F4 7FA8 224D 76C0  A9C7 9745 B6AF 3EA3 3C74',
} as const;

/** Lệnh thêm kho APT (dạng `signed-by`, không dùng `apt-key`) rồi cài gói. */
export function aptCommand(pkg: string): string {
  return (
    `curl -fsSL ${PKG_REPO.keyring} | sudo tee /usr/share/keyrings/tsumind.gpg >/dev/null && ` +
    `echo "deb [signed-by=/usr/share/keyrings/tsumind.gpg] ${PKG_REPO.url}/apt stable main" | ` +
    `sudo tee /etc/apt/sources.list.d/tsumind.list >/dev/null && sudo apt update && sudo apt install ${pkg}`
  );
}

/** Lệnh thêm kho RPM rồi cài gói (dnf kiểm chữ ký cả siêu dữ liệu lẫn gói). */
export function dnfCommand(pkg: string): string {
  return `sudo curl -fsSLo /etc/yum.repos.d/tsumind.repo ${PKG_REPO.url}/rpm/tsumind.repo && sudo dnf install ${pkg}`;
}

/** Các kênh gói một sản phẩm có thể có - dùng chung cho app và trò chơi. */
export type Installable = Partial<Pick<EcoApp, 'winget' | 'scoop' | 'brew' | 'pkg'>>;

/** Mọi lệnh cài bằng terminal của một app/game, theo thứ tự ưu tiên (tsudev-standards PACKAGING.md). */
export function installCommands(app: Installable): { channel: string; cmd: string }[] {
  const out: { channel: string; cmd: string }[] = [];
  if (app.winget) out.push({ channel: 'winget', cmd: `winget install --id ${app.winget} -e` });
  if (app.scoop)
    out.push({
      channel: 'Scoop',
      cmd: `scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket; scoop install tsumind/${app.scoop}`,
    });
  if (app.brew)
    out.push({ channel: 'Homebrew', cmd: `brew install --cask tsumind-org/tap/${app.brew}` });
  if (app.pkg) {
    out.push({ channel: 'APT', cmd: aptCommand(app.pkg) });
    out.push({ channel: 'DNF', cmd: dnfCommand(app.pkg) });
  }
  return out;
}

/**
 * Hệ điều hành đích của lệnh cài GỘP (khay "Đã chọn N" ở /apps). Mỗi đích một shell
 * và một nhóm kênh - lệnh winget KHÔNG BAO GIỜ nằm chung dòng với apt/brew, vì người
 * dùng chép cả dòng vào một terminal duy nhất.
 */
export type InstallTarget = 'windows' | 'macos' | 'debian' | 'fedora';

export const INSTALL_TARGETS: {
  id: InstallTarget;
  label: string;
  /** Shell mà lệnh gộp được viết cho - hiện cạnh lệnh. */
  shell: string;
  icon: 'windows' | 'apple' | 'linux';
}[] = [
  { id: 'windows', label: 'Windows', shell: 'PowerShell', icon: 'windows' },
  { id: 'macos', label: 'macOS', shell: 'Terminal (zsh/bash)', icon: 'apple' },
  { id: 'debian', label: 'Ubuntu / Debian', shell: 'bash', icon: 'linux' },
  { id: 'fedora', label: 'Fedora / RHEL', shell: 'bash', icon: 'linux' },
];

export type InstallPlan = {
  /** MỘT dòng lệnh cho đúng shell của đích; '' khi không sản phẩm nào cài được. */
  cmd: string;
  /** Từng bước (đã gộp) - để hiện dạng nhiều dòng dễ đọc. `cmd` = các bước nối lại. */
  steps: string[];
  /** Sản phẩm có trong lệnh, kèm kênh đã chọn cho nó. */
  covered: { name: string; channel: string }[];
  /** Sản phẩm KHÔNG có kênh dòng lệnh nào trên đích này. */
  missing: string[];
};

type Named = Installable & { name: string };

/**
 * Lệnh cài GỘP mọi sản phẩm đã chọn cho MỘT hệ điều hành:
 *   - mỗi sản phẩm lấy kênh ưu tiên nhất có trên đích (Windows: winget rồi Scoop);
 *   - lệnh thêm nguồn (bucket, kho APT/RPM) chỉ xuất hiện MỘT lần;
 *   - trình quản lý gói nhận nhiều gói trong một lệnh (`scoop install a b`,
 *     `brew install --cask a b`, `apt install a b`) - winget thì mỗi gói một lệnh vì
 *     `winget install` chỉ nhận một gói trên các bản Windows 10 còn phổ biến;
 *   - nối bằng đúng toán tử của shell: PowerShell 5.1 không có `&&` nên dùng `;`,
 *     bash dùng `&&` để dừng ngay khi một bước lỗi (không cài tiếp trên kho chưa thêm).
 */
export function installPlan(items: Named[], target: InstallTarget): InstallPlan {
  const covered: InstallPlan['covered'] = [];
  const missing: string[] = [];
  const steps: string[] = [];

  if (target === 'windows') {
    const winget = items.filter((i) => i.winget);
    const scoop = items.filter((i) => !i.winget && i.scoop);
    for (const i of winget) {
      steps.push(
        `winget install --id ${i.winget} -e --accept-package-agreements --accept-source-agreements`
      );
      covered.push({ name: i.name, channel: 'winget' });
    }
    if (scoop.length) {
      steps.push('scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket');
      steps.push(`scoop install ${scoop.map((i) => `tsumind/${i.scoop}`).join(' ')}`);
      for (const i of scoop) covered.push({ name: i.name, channel: 'Scoop' });
    }
    for (const i of items) if (!i.winget && !i.scoop) missing.push(i.name);
    return { cmd: steps.join('; '), steps, covered, missing };
  }

  if (target === 'macos') {
    const brew = items.filter((i) => i.brew);
    if (brew.length) {
      steps.push(`brew install --cask ${brew.map((i) => `tsumind-org/tap/${i.brew}`).join(' ')}`);
      for (const i of brew) covered.push({ name: i.name, channel: 'Homebrew' });
    }
    for (const i of items) if (!i.brew) missing.push(i.name);
    return { cmd: steps.join(' && '), steps, covered, missing };
  }

  const pkgs = items.filter((i) => i.pkg);
  for (const i of items) if (!i.pkg) missing.push(i.name);
  if (pkgs.length) {
    const names = pkgs.map((i) => i.pkg).join(' ');
    if (target === 'debian') {
      steps.push(
        `curl -fsSL ${PKG_REPO.keyring} | sudo tee /usr/share/keyrings/tsumind.gpg >/dev/null`,
        `echo "deb [signed-by=/usr/share/keyrings/tsumind.gpg] ${PKG_REPO.url}/apt stable main" | sudo tee /etc/apt/sources.list.d/tsumind.list >/dev/null`,
        'sudo apt update',
        `sudo apt install -y ${names}`
      );
    } else {
      steps.push(
        `sudo curl -fsSLo /etc/yum.repos.d/tsumind.repo ${PKG_REPO.url}/rpm/tsumind.repo`,
        `sudo dnf install -y ${names}`
      );
    }
    const ch = target === 'debian' ? 'APT' : 'DNF';
    for (const i of pkgs) covered.push({ name: i.name, channel: ch });
  }
  return { cmd: steps.join(' && '), steps, covered, missing };
}

/** Đoán hệ điều hành của người xem từ User-Agent - CHỈ để chọn sẵn tab, người dùng đổi được. */
export function guessInstallTarget(ua: string): InstallTarget {
  if (/Windows/i.test(ua)) return 'windows';
  if (/Mac OS X|Macintosh/i.test(ua) && !/iPhone|iPad/i.test(ua)) return 'macos';
  if (/Fedora|Red Hat|CentOS|Rocky|Alma/i.test(ua)) return 'fedora';
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return 'debian';
  return 'windows';
}

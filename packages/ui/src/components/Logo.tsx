import React from 'react';

type LogoProps = {
  /**
   * `lockup` (mặc định): CHIỀU CAO logo ngang (cú + chữ TSUMIND), rộng tự tính theo tỉ lệ.
   * `mark`: cạnh khung vuông của biểu tượng cú.
   * `wordmark`: CHIỀU CAO phần chữ TSUMIND (mặc định 12).
   */
  size?: number;
  /**
   * `lockup` = logo ngang (header, chân trang); `mark` = chỉ biểu tượng (chỗ hẹp, cạnh chữ);
   * `wordmark` = chỉ chữ TSUMIND, không cú, không đường mạch gạch chân (dòng "Tác giả" trên thẻ app).
   */
  variant?: 'lockup' | 'mark' | 'wordmark';
  className?: string;
};

// Bậc do packages/brand/build-assets.js sinh ra. Đổi ở đây thì đổi cùng vòng `for` trong script đó.
const MARK_SIZES = [48, 96, 144, 192] as const;
const LOCKUP_HEIGHTS = [40, 80, 120, 160] as const;
// Tỉ lệ rộng/cao của `tsumind-lockup` SAU khi build-assets cắt viền trong suốt (bản 160h: 367x160).
const LOCKUP_RATIO = 367 / 160;
// Wordmark cắt từ master bởi build-assets (`wordmarkOf`, bậc `WORDMARK_HEIGHTS`): 475x73 ở master.
const WORDMARK_HEIGHTS = [16, 32, 48] as const;
const WORDMARK_RATIO = 475 / 73;

const markSet = (ext: 'avif' | 'webp') =>
  MARK_SIZES.map((s) => `/brand/tsumind-mark-${s}.${ext} ${s}w`).join(', ');
const lockupSet = (name: string, ext: 'avif' | 'webp') =>
  LOCKUP_HEIGHTS.map((h) => `/brand/${name}-${h}h.${ext} ${Math.round(h * LOCKUP_RATIO)}w`).join(
    ', '
  );
const wordmarkSet = (name: string, ext: 'avif' | 'webp') =>
  WORDMARK_HEIGHTS.map(
    (h) => `/brand/${name}-${h}h.${ext} ${Math.round(h * WORDMARK_RATIO)}w`
  ).join(', ');

// Bộ nhận diện TsuMIND (TM7 B5, 01/12/2026; `.standards/docs/BRAND_ASSETS.md` mục 16): master
// chép nguyên từ tsumind-standards, chỉ thu nhỏ. Logo ngang có HAI bản - chữ sáng cho nền Tối
// (mặc định, `:root` trần) và chữ Midnight Navy cho `data-theme="light"`; CSS `.tsu-logo-dark` /
// `.tsu-logo-light` ở globals.css của từng app ẩn bản không dùng. Không vẽ thêm chữ HTML cạnh
// logo ngang (lặp chữ); tên đọc màn hình do `aria-label` của thẻ <a> bao ngoài hoặc `alt`.
// <picture>: AVIF trước, WebP sau, PNG cuối cùng.
export const Logo = ({ size, variant = 'lockup', className = '' }: LogoProps) => {
  if (variant === 'mark') {
    const s = size ?? 48;
    return (
      <picture className={`inline-flex shrink-0 ${className}`}>
        <source type="image/avif" srcSet={markSet('avif')} sizes={`${s}px`} />
        <source type="image/webp" srcSet={markSet('webp')} sizes={`${s}px`} />
        <img
          src="/brand/tsumind-mark-256.png"
          alt="TsuMIND"
          width={s}
          height={s}
          decoding="async"
          className="object-contain"
          style={{ width: s, height: s }}
        />
      </picture>
    );
  }
  const word = variant === 'wordmark';
  const h = size ?? (word ? 12 : 40);
  const w = Math.round(h * (word ? WORDMARK_RATIO : LOCKUP_RATIO));
  const set = word ? wordmarkSet : lockupSet;
  const base = word ? 'tsumind-wordmark' : 'tsumind-lockup';
  const one = (name: string, cls: string, alt: string) => (
    <picture className={`${cls} shrink-0`}>
      <source type="image/avif" srcSet={set(name, 'avif')} sizes={`${w}px`} />
      <source type="image/webp" srcSet={set(name, 'webp')} sizes={`${w}px`} />
      <img
        src={`/brand/${name}-${word ? 48 : 160}h.png`}
        alt={alt}
        width={w}
        height={h}
        decoding="async"
        className="object-contain"
        style={{ width: w, height: h }}
      />
    </picture>
  );
  return (
    <span className={`inline-flex shrink-0 ${className}`}>
      {one(base, 'tsu-logo-dark', 'TsuMIND')}
      {/* Wordmark đứng giữa câu ("Tác giả [TSUMIND]") nên bản nào hiện cũng phải có tên; bản ẩn là
          display:none nên không bị đọc lặp. Logo ngang để `alt` cho thẻ <a> bao ngoài. */}
      {one(`${base}-light`, 'tsu-logo-light', word ? 'TsuMIND' : '')}
    </span>
  );
};

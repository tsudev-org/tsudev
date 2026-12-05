import React from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

type LayoutProps = {
  children?: React.ReactNode;
  active?: string;
  bare?: boolean;
  /** Gốc URL site chính cho header/footer khi trang ở origin khác (lib/navBase.tsx); bỏ trống = theo ngữ cảnh. */
  navBase?: string;
};

export const Layout = ({ children, active = '/', bare = false, navBase }: LayoutProps) => (
  // KHÔNG đặt bg-base ở đây: nền trang do <body> vẽ (globals.css) - MỘT nền liền
  // mạch từ header tới footer. `.tsu-backdrop` là một quầng xanh rất nhẹ CỐ ĐỊNH ở
  // đỉnh khung nhìn (z-index -1), nên nó không tạo ra ranh giới nào khi cuộn.
  // Không dùng z-index dương cho <main>: nó tạo ngữ cảnh xếp chồng và nhốt Modal
  // (z-modal) xuống dưới header dính (z-40).
  <div className="min-h-screen flex flex-col text-fg font-sans">
    <div className="tsu-backdrop" style={{ zIndex: -1 }} aria-hidden="true" />
    <SiteHeader active={active} navBase={navBase} />
    <main
      id="main-content"
      role="main"
      className={bare ? 'flex-1' : 'flex-1 max-w-6xl w-full mx-auto px-4 py-10'}
    >
      {children}
    </main>
    {/* Lớp bọc chỉ để vẽ hoạ tiết nền tĩnh của chân trang (.tsu-site-foot ở globals.css). */}
    <div className="tsu-site-foot">
      <SiteFooter navBase={navBase} />
    </div>
  </div>
);

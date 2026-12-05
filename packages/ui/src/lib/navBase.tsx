import React, { createContext, useContext } from 'react';

/**
 * Gốc URL cho điều hướng CÔNG KHAI của header/footer dùng chung (phiếu 20261203-LO1).
 *
 * `frontend-main` để trống ⇒ href tương đối (một origin, như trước). App ở origin KHÁC dùng lại header/footer (cổng
 * `id.`) bọc `NavBaseProvider base={MAIN_URL}` ⇒ logo, Trang chủ/Ứng dụng/Blog/Tài liệu, "Tải ứng dụng", `/search` và
 * mọi liên kết tương đối của chân trang thành URL tuyệt đối tới site chính. Thiếu nó thì "Trang chủ" (`/`) ở cổng id
 * ở lại cổng và rơi vào `/settings/security` (`/` là trang vào cổng hợp lệ, KHÔNG bỏ khỏi `GATE_PATHS`), còn các mục
 * khác chỉ tới được site chính nhờ một vòng 307 của `proxy.ts`.
 */
const NavBaseContext = createContext('');

// Vòng lặp thay regex `/\/+$/` - CodeQL js/polynomial-redos với chuỗi nhiều `/` (đầu vào từ props).
const stripSlash = (u: string) => {
  let end = u.length;
  while (end > 0 && u[end - 1] === '/') end--;
  return u.slice(0, end);
};

export const NavBaseProvider = ({
  base,
  children,
}: {
  base: string;
  children?: React.ReactNode;
}) => <NavBaseContext.Provider value={stripSlash(base)}>{children}</NavBaseContext.Provider>;

/** Gốc đang áp: tham số truyền thẳng (nếu có) thắng ngữ cảnh. */
export const useNavBase = (override?: string): string => {
  const ctx = useContext(NavBaseContext);
  return override === undefined ? ctx : stripSlash(override);
};

/** Ghép gốc vào đường TƯƠNG ĐỐI của site (`/apps`). URL tuyệt đối, `//host`, `#neo` giữ nguyên. */
export const withBase = (base: string, href: string): string =>
  base && href.startsWith('/') && !href.startsWith('//') ? `${base}${href}` : href;

import { ADR0009_PAUSED, ADR0009_CONTINUING } from '@tsumind/ui';
import type { EcoPlatform } from '@tsumind/ui';
import type { ReleasePlatform } from './types';

/**
 * Nền tảng bản phát hành (`ReleasePlatform` của `/projects`) ⇒ nền tảng của danh bạ hệ sinh thái. Chỉ ánh xạ
 * nền tảng có trong chính sách ADR-0009; WEB/SOURCE không có nghĩa "tạm dừng".
 */
const ECO_OF: Partial<Record<ReleasePlatform, EcoPlatform>> = {
  WINDOWS: 'windows',
  ANDROID: 'android',
  MACOS: 'apple',
  LINUX: 'linux',
};

/**
 * Nền tảng này của dự án có đang TẠM DỪNG phát triển theo ADR-0009 không (Phase UX3-m). Bản đã phát hành vẫn
 * tải được, nhưng người tải phải biết nó không nhận bản mới. Ngoại lệ mục 4 (`ADR0009_CONTINUING`) tra theo
 * `slug` dự án - cùng khoá với `id` của danh bạ khi hai bên trùng tên (vd. `lotus`).
 */
export function isPausedRelease(platform: ReleasePlatform, projectSlug: string): boolean {
  const eco = ECO_OF[platform];
  if (!eco || !ADR0009_PAUSED.includes(eco)) return false;
  return !(ADR0009_CONTINUING[projectSlug] ?? []).includes(eco);
}

/**
 * Phím điều hướng của thanh tab (WAI-ARIA Tabs): ←/→ vòng quanh, Home/End về đầu/cuối. Phím khác ⇒ null
 * (để trình duyệt xử lý bình thường).
 */
export function nextTab<T>(tabs: readonly T[], current: T, key: string): T | null {
  if (tabs.length === 0) return null;
  const i = Math.max(0, tabs.indexOf(current));
  switch (key) {
    case 'ArrowRight':
      return tabs[(i + 1) % tabs.length] ?? null;
    case 'ArrowLeft':
      return tabs[(i - 1 + tabs.length) % tabs.length] ?? null;
    case 'Home':
      return tabs[0] ?? null;
    case 'End':
      return tabs[tabs.length - 1] ?? null;
    default:
      return null;
  }
}

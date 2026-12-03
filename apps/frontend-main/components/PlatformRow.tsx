import React from 'react';
import {
  Icon,
  ECO_PLATFORM_LABEL,
  ECO_PAUSED_LABEL,
  ECO_NA_LABEL,
  ECO_SOON_LABEL,
} from '@tsumind/ui';
import type { EcoOtherPlatform, EcoPlatform, IconName } from '@tsumind/ui';

/**
 * Hàng biểu tượng nền tảng ở ĐÁY thẻ sản phẩm. Mô tả của thẻ giãn (`flex-1`) nên trong
 * lưới các thẻ cao bằng nhau, hàng này của mọi thẻ cùng hàng nằm thẳng nhau ở đáy.
 * `web` = chạy trên trình duyệt (trò chơi).
 *
 * `paused` (ADR-0009): nền tảng tạm dừng phát triển - vẫn liệt kê vì bản cuối còn tải được, nhưng kèm chữ
 * "Tạm dừng phát triển" (không chỉ đổi màu - WCAG 1.4.1) và chữ mờ để không đọc nhầm thành "đang hỗ trợ".
 *
 * `other`: nền tảng CHƯA phát hành mà website sản phẩm vẫn nêu trạng thái (tạm dừng / không áp dụng / sắp có) -
 * cùng kiểu chữ mờ, nhãn tự viết (`EcoApp.otherPlatforms`).
 */
type Platform = EcoPlatform | 'web';

const ICON: Record<Platform, IconName> = {
  windows: 'windows',
  android: 'android',
  apple: 'apple',
  linux: 'linux',
  web: 'globe',
};

const LABEL: Record<Platform, string> = { ...ECO_PLATFORM_LABEL, web: 'Trình duyệt' };

const OTHER: Record<EcoOtherPlatform['status'], { label: string; title: string }> = {
  paused: {
    label: ECO_PAUSED_LABEL,
    title: 'Chưa phát hành; nền tảng này đang tạm dừng phát triển',
  },
  na: { label: ECO_NA_LABEL, title: '' },
  soon: { label: ECO_SOON_LABEL, title: 'Đang phát triển, chưa có bản tải về' },
};

export default function PlatformRow({
  platforms,
  paused = [],
  other = [],
}: {
  platforms: readonly Platform[];
  paused?: readonly Platform[];
  other?: readonly EcoOtherPlatform[];
}) {
  return (
    <ul
      className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4"
      aria-label="Nền tảng hỗ trợ"
    >
      {platforms.map((p) =>
        paused.includes(p) ? (
          <li
            key={p}
            className="inline-flex items-center gap-1.5 text-xs text-fg-muted"
            title="Bản đã phát hành vẫn tải được, không nhận bản mới"
          >
            <Icon name={ICON[p]} size={14} />
            {LABEL[p]}: {ECO_PAUSED_LABEL.toLowerCase()}
          </li>
        ) : (
          <li key={p} className="inline-flex items-center gap-1.5 text-xs text-fg-secondary">
            <Icon name={ICON[p]} size={14} />
            {LABEL[p]}
          </li>
        )
      )}
      {other.map((o) => (
        <li
          key={o.label}
          className="inline-flex items-center gap-1.5 text-xs text-fg-muted"
          title={o.status === 'na' ? o.reason : OTHER[o.status].title}
        >
          {o.icons.map((p) => (
            <Icon key={p} name={ICON[p]} size={14} />
          ))}
          {o.label}: {OTHER[o.status].label.toLowerCase()}
        </li>
      ))}
    </ul>
  );
}

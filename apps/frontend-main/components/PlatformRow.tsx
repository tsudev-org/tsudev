import React from 'react';
import { Icon, ECO_PLATFORM_LABEL, ECO_PAUSED_LABEL } from '@tsumind/ui';
import type { EcoPlatform, IconName } from '@tsumind/ui';

/**
 * Hàng biểu tượng nền tảng ở ĐÁY thẻ sản phẩm. Mô tả của thẻ giãn (`flex-1`) nên trong
 * lưới các thẻ cao bằng nhau, hàng này của mọi thẻ cùng hàng nằm thẳng nhau ở đáy.
 * `web` = chạy trên trình duyệt (trò chơi).
 *
 * `paused` (ADR-0009): nền tảng tạm dừng phát triển - vẫn liệt kê vì bản cuối còn tải được, nhưng kèm chữ
 * "Tạm dừng phát triển" (không chỉ đổi màu - WCAG 1.4.1) và chữ mờ để không đọc nhầm thành "đang hỗ trợ".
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

export default function PlatformRow({
  platforms,
  paused = [],
}: {
  platforms: readonly Platform[];
  paused?: readonly Platform[];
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
    </ul>
  );
}

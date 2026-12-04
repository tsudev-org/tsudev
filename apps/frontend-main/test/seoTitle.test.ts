import { tieuDeDayDu } from '../lib/seoTitle';

describe('tieuDeDayDu - tiêu đề tab không lặp tên site', () => {
  test('nối "- TsuMIND" cho tiêu đề thường', () => {
    expect(tieuDeDayDu('Blog')).toBe('Blog - TsuMIND');
  });
  test('không nối khi tiêu đề đã kết bằng TsuMIND (không phân biệt hoa thường)', () => {
    expect(tieuDeDayDu('Nội quy TsuMIND')).toBe('Nội quy TsuMIND');
    expect(tieuDeDayDu('Điều khoản sử dụng dịch vụ TsuMIND')).toBe(
      'Điều khoản sử dụng dịch vụ TsuMIND'
    );
    expect(tieuDeDayDu('Nội quy tsumind')).toBe('Nội quy tsumind');
  });
  test('tên site ở giữa câu hoặc dính chữ khác vẫn nối', () => {
    expect(tieuDeDayDu('tsumind.com có giao diện mới')).toBe(
      'tsumind.com có giao diện mới - TsuMIND'
    );
    expect(tieuDeDayDu('Cài tsudev-files')).toBe('Cài tsudev-files - TsuMIND');
  });
  test('không có tiêu đề -> tiêu đề trang chủ', () => {
    expect(tieuDeDayDu()).toBe('TsuMIND - Phát hành ứng dụng tự phát triển');
  });
});

/**
 * src/config/site.ts — hằng số cấu hình sản phẩm.
 * Đọc được từ cả Server Component lẫn Client Component, nên không chứa secret.
 */

export const siteConfig = {
  name: 'LostLink School',
  shortName: 'LostLink',
  tagline: 'Nhặt được không còn là chuyện may mắn — Trả lại trở thành điều dễ dàng.',
  description:
    'Hệ thống kết nối người mất đồ và người nhặt được đồ trong trường học. Báo mất, báo nhặt, quét QR tại chỗ, và để hệ thống tự ghép nối hai bên.',
  school: process.env.NEXT_PUBLIC_SCHOOL_NAME ?? 'Trường THPT Nguyễn Trãi',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  locales: ['vi', 'en'] as const,
  defaultLocale: 'vi' as const,
} as const

export type Locale = (typeof siteConfig.locales)[number]

/** Menu chính. `roles` rỗng nghĩa là ai cũng thấy. */
export const mainNav = [
  { href: '/', label: 'Trang chủ', labelEn: 'Home', icon: 'Home' },
  { href: '/tin', label: 'Danh sách đồ', labelEn: 'Items', icon: 'LayoutGrid' },
  { href: '/ban-do', label: 'Bản đồ', labelEn: 'Map', icon: 'Map' },
  { href: '/thong-ke', label: 'Thống kê', labelEn: 'Statistics', icon: 'BarChart3' },
  { href: '/bang-vang', label: 'Bảng vàng', labelEn: 'Honor board', icon: 'Trophy' },
] as const

export const adminNav = [
  { href: '/admin', label: 'Tổng quan', icon: 'LayoutDashboard' },
  { href: '/admin/items', label: 'Quản lý tin', icon: 'Package' },
  { href: '/admin/matches', label: 'Ghép nối', icon: 'Link2' },
  { href: '/admin/claims', label: 'Yêu cầu nhận đồ', icon: 'ShieldQuestion' },
  { href: '/admin/locations', label: 'Vị trí', icon: 'MapPin' },
  { href: '/admin/qr', label: 'Mã QR', icon: 'QrCode' },
  { href: '/admin/users', label: 'Người dùng', icon: 'Users' },
  { href: '/admin/survey', label: 'Khảo sát', icon: 'ClipboardList' },
  { href: '/admin/audit', label: 'Nhật ký', icon: 'ScrollText' },
] as const

/**
 * Tham số nghiệp vụ.
 *
 * File này được import từ CẢ Server Component lẫn Client Component, nên mọi
 * giá trị ở đây phải là hằng số viết thẳng — không đọc `process.env`.
 *
 * Lý do: biến môi trường không có tiền tố `NEXT_PUBLIC_` sẽ bị thay bằng
 * `undefined` trong bundle gửi xuống trình duyệt. Một giá trị "đọc từ env" ở
 * file dùng chung sẽ đúng ở server và im lặng rơi về mặc định ở client — kiểu
 * lỗi khó tìm nhất, vì nó không báo gì cả.
 *
 * Những tham số thật sự cần đọc env nằm ở `src/config/server-rules.ts`, và
 * file đó chỉ server import được.
 */
export const rules = {
  /** Tin quá hạn này mà chưa xử lý sẽ được chuyển sang ARCHIVED. */
  itemTtlDays: 90,
  /** Số ảnh tối đa cho một tin. */
  maxImagesPerItem: 5,
  /** Kích thước ảnh tối đa, byte. */
  maxImageBytes: 6 * 1024 * 1024,
  /** Điểm việc tốt cho từng hành động. */
  points: {
    reportFound: 5,
    submitToOffice: 10,
    itemReturned: 25,
    confirmMatch: 3,
  },
  /** Số lần gọi tối đa trong một cửa sổ, theo tên hành động. */
  rateLimit: {
    createItem: { limit: 10, windowMs: 60 * 60 * 1000 },
    createClaim: { limit: 15, windowMs: 60 * 60 * 1000 },
    search: { limit: 120, windowMs: 60 * 1000 },
    auth: { limit: 8, windowMs: 15 * 60 * 1000 },
    upload: { limit: 30, windowMs: 60 * 60 * 1000 },
  },
} as const

/** Trọng số của sáu thành phần điểm ghép nối. Tổng đúng bằng 1. */
export const MATCH_WEIGHTS = {
  category: 0.22,
  color: 0.13,
  keyword: 0.3,
  location: 0.15,
  time: 0.12,
  brand: 0.08,
} as const

export const MATCH_WEIGHT_LABELS: Record<keyof typeof MATCH_WEIGHTS, string> = {
  category: 'Cùng loại đồ',
  color: 'Cùng màu',
  keyword: 'Mô tả trùng từ khoá',
  location: 'Vị trí gần nhau',
  time: 'Thời gian hợp lý',
  brand: 'Cùng hãng, cùng model',
}

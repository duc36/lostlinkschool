/**
 * src/config/taxonomy.ts
 *
 * Một chỗ duy nhất định nghĩa nhãn tiếng Việt, icon và màu cho mọi enum
 * của domain. Component chỉ đọc từ đây, không tự viết chuỗi tiếng Việt.
 *
 * Vì sao tách ra file config thay vì để trong schema Prisma: Prisma enum chỉ
 * chứa được tên viết hoa không dấu. Toàn bộ phần hiển thị — nhãn, mô tả,
 * icon, màu — là chuyện của tầng giao diện.
 */

import type {
  Category,
  ClaimStatus,
  ColorTag,
  ItemKind,
  ItemStatus,
  LocationType,
  MatchStatus,
  Role,
  StorageState,
} from '@/generated/prisma/enums'

export type Meta = {
  label: string
  short?: string
  description?: string
  icon: string
  /** Class Tailwind cho badge. Viết sẵn để tránh class động bị purge. */
  className: string
}

export const CATEGORY_META: Record<Category, Meta> = {
  CALCULATOR: {
    label: 'Máy tính cầm tay',
    short: 'Máy tính',
    icon: 'Calculator',
    className: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  },
  ELECTRONICS: {
    label: 'Thiết bị điện tử',
    short: 'Điện tử',
    icon: 'Smartphone',
    className: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
  },
  STATIONERY: {
    label: 'Đồ dùng học tập',
    short: 'Học tập',
    icon: 'PenLine',
    className: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  },
  BOOK: {
    label: 'Sách, vở, tài liệu',
    short: 'Sách vở',
    icon: 'BookOpen',
    className: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
  },
  CLOTHING: {
    label: 'Quần áo, đồng phục',
    short: 'Quần áo',
    icon: 'Shirt',
    className: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  },
  BOTTLE: {
    label: 'Bình nước, ly, cốc',
    short: 'Bình nước',
    icon: 'CupSoda',
    className: 'bg-cyan-500/15 text-cyan-300 ring-cyan-500/30',
  },
  BAG: {
    label: 'Cặp, balo, túi',
    short: 'Cặp túi',
    icon: 'Backpack',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  },
  KEY: {
    label: 'Chìa khoá',
    icon: 'KeyRound',
    className: 'bg-yellow-500/15 text-yellow-300 ring-yellow-500/30',
  },
  CARD_ID: {
    label: 'Thẻ học sinh, giấy tờ',
    short: 'Giấy tờ',
    description: 'Loại này được đánh dấu nhạy cảm, hệ thống ẩn bớt chi tiết ở trang công khai.',
    icon: 'IdCard',
    className: 'bg-red-500/15 text-red-300 ring-red-500/30',
  },
  WALLET: {
    label: 'Ví, bóp tiền',
    short: 'Ví',
    icon: 'Wallet',
    className: 'bg-red-500/15 text-red-300 ring-red-500/30',
  },
  JEWELRY: {
    label: 'Trang sức, đồng hồ',
    short: 'Trang sức',
    icon: 'Watch',
    className: 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30',
  },
  SPORTS: {
    label: 'Đồ thể thao',
    short: 'Thể thao',
    icon: 'Volleyball',
    className: 'bg-lime-500/15 text-lime-300 ring-lime-500/30',
  },
  UMBRELLA: {
    label: 'Ô, dù, áo mưa',
    short: 'Ô dù',
    icon: 'Umbrella',
    className: 'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30',
  },
  OTHER: {
    label: 'Khác',
    icon: 'Package',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  },
}

/** Màu hiển thị của từng nhãn màu. `swatch` là màu thật để vẽ chấm tròn. */
export const COLOR_META: Record<ColorTag, Meta & { swatch: string }> = {
  BLACK: { label: 'Đen', icon: 'Circle', className: '', swatch: '#111827' },
  WHITE: { label: 'Trắng', icon: 'Circle', className: '', swatch: '#f8fafc' },
  GRAY: { label: 'Xám', icon: 'Circle', className: '', swatch: '#94a3b8' },
  RED: { label: 'Đỏ', icon: 'Circle', className: '', swatch: '#ef4444' },
  ORANGE: { label: 'Cam', icon: 'Circle', className: '', swatch: '#f97316' },
  YELLOW: { label: 'Vàng', icon: 'Circle', className: '', swatch: '#eab308' },
  GREEN: { label: 'Xanh lá', icon: 'Circle', className: '', swatch: '#22c55e' },
  BLUE: { label: 'Xanh dương', icon: 'Circle', className: '', swatch: '#3b82f6' },
  PURPLE: { label: 'Tím', icon: 'Circle', className: '', swatch: '#a855f7' },
  PINK: { label: 'Hồng', icon: 'Circle', className: '', swatch: '#ec4899' },
  BROWN: { label: 'Nâu', icon: 'Circle', className: '', swatch: '#92400e' },
  MULTICOLOR: { label: 'Nhiều màu', icon: 'Palette', className: '', swatch: 'conic' },
}

export const LOCATION_TYPE_META: Record<LocationType, Meta> = {
  CLASSROOM: { label: 'Phòng học', icon: 'School', className: '' },
  CORRIDOR: { label: 'Hành lang', icon: 'MoveHorizontal', className: '' },
  STAIRCASE: { label: 'Cầu thang', icon: 'Footprints', className: '' },
  LAB: { label: 'Phòng thực hành', icon: 'FlaskConical', className: '' },
  LIBRARY: { label: 'Thư viện', icon: 'Library', className: '' },
  CANTEEN: { label: 'Căn tin', icon: 'Utensils', className: '' },
  GYM: { label: 'Nhà thi đấu', icon: 'Dumbbell', className: '' },
  YARD: { label: 'Sân trường', icon: 'Trees', className: '' },
  OFFICE: { label: 'Văn phòng', icon: 'Building2', className: '' },
  TOILET: { label: 'Nhà vệ sinh', icon: 'Bath', className: '' },
  GATE: { label: 'Cổng trường', icon: 'DoorOpen', className: '' },
  PARKING: { label: 'Nhà xe', icon: 'Bike', className: '' },
  OTHER: { label: 'Khu vực khác', icon: 'MapPin', className: '' },
}

export const ITEM_KIND_META: Record<ItemKind, Meta> = {
  LOST: {
    label: 'Đồ bị mất',
    short: 'Mất',
    description: 'Có người đang đi tìm món đồ này.',
    icon: 'SearchX',
    className: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  },
  FOUND: {
    label: 'Đồ nhặt được',
    short: 'Nhặt được',
    description: 'Có người đang giữ món đồ này và muốn trả lại.',
    icon: 'HandHeart',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  },
}

export const ITEM_STATUS_META: Record<ItemStatus, Meta> = {
  DRAFT: {
    label: 'Nháp',
    icon: 'FileEdit',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  },
  ACTIVE: {
    label: 'Đang tìm',
    description: 'Tin còn hiệu lực, hệ thống vẫn đang quét ghép nối.',
    icon: 'Radar',
    className: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  },
  MATCHED: {
    label: 'Có gợi ý khớp',
    description: 'Hệ thống tìm thấy ít nhất một tin ở phía bên kia có thể là món đồ này.',
    icon: 'Link2',
    className: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  },
  CLAIMED: {
    label: 'Đang xác minh',
    description: 'Có người nhận là chủ, đang chờ giám thị duyệt.',
    icon: 'ShieldQuestion',
    className: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
  },
  RETURNED: {
    label: 'Đã trả',
    icon: 'CheckCircle2',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  },
  ARCHIVED: {
    label: 'Đã lưu trữ',
    icon: 'Archive',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  },
  REJECTED: {
    label: 'Bị từ chối',
    icon: 'Ban',
    className: 'bg-red-500/15 text-red-300 ring-red-500/30',
  },
}

export const STORAGE_STATE_META: Record<StorageState, Meta> = {
  WITH_FINDER: {
    label: 'Người nhặt đang giữ',
    icon: 'User',
    className: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  },
  AT_OFFICE: {
    label: 'Đã nộp văn phòng',
    icon: 'Building2',
    className: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  },
  RETURNED: {
    label: 'Đã trả cho chủ',
    icon: 'CheckCircle2',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  },
}

export const MATCH_STATUS_META: Record<MatchStatus, Meta> = {
  SUGGESTED: {
    label: 'Hệ thống gợi ý',
    icon: 'Sparkles',
    className: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  },
  CONFIRMED: {
    label: 'Đã xác nhận đúng',
    icon: 'CheckCircle2',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  },
  REJECTED: {
    label: 'Không phải',
    icon: 'XCircle',
    className: 'bg-red-500/15 text-red-300 ring-red-500/30',
  },
  EXPIRED: {
    label: 'Hết hạn',
    icon: 'Clock',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  },
}

export const CLAIM_STATUS_META: Record<ClaimStatus, Meta> = {
  PENDING: {
    label: 'Chờ tiếp nhận',
    icon: 'Hourglass',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  },
  VERIFYING: {
    label: 'Đang xác minh',
    icon: 'ShieldQuestion',
    className: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  },
  APPROVED: {
    label: 'Đã duyệt, chờ nhận',
    icon: 'BadgeCheck',
    className: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  },
  REJECTED: {
    label: 'Bị từ chối',
    icon: 'XCircle',
    className: 'bg-red-500/15 text-red-300 ring-red-500/30',
  },
  HANDED_OVER: {
    label: 'Đã bàn giao',
    icon: 'CheckCircle2',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  },
  CANCELLED: {
    label: 'Đã huỷ',
    icon: 'Ban',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  },
}

export const ROLE_META: Record<Role, Meta> = {
  STUDENT: { label: 'Học sinh', icon: 'GraduationCap', className: '' },
  TEACHER: { label: 'Giáo viên', icon: 'UserCog', className: '' },
  SUPERVISOR: { label: 'Giám thị', icon: 'ShieldCheck', className: '' },
  ADMIN: { label: 'Quản trị', icon: 'Crown', className: '' },
}

/** Thứ hạng quyền. Số lớn hơn bao hàm mọi quyền của số nhỏ hơn. */
export const ROLE_RANK: Record<Role, number> = {
  STUDENT: 0,
  TEACHER: 1,
  SUPERVISOR: 2,
  ADMIN: 3,
}

/** Danh sách dùng cho `<select>` — giữ thứ tự cố định để giao diện không nhảy. */
export const CATEGORY_ORDER: Category[] = [
  'CALCULATOR',
  'ELECTRONICS',
  'STATIONERY',
  'BOOK',
  'CLOTHING',
  'BOTTLE',
  'BAG',
  'KEY',
  'CARD_ID',
  'WALLET',
  'JEWELRY',
  'SPORTS',
  'UMBRELLA',
  'OTHER',
]

export const COLOR_ORDER: ColorTag[] = [
  'BLACK',
  'WHITE',
  'GRAY',
  'RED',
  'ORANGE',
  'YELLOW',
  'GREEN',
  'BLUE',
  'PURPLE',
  'PINK',
  'BROWN',
  'MULTICOLOR',
]

/** Nhóm category nhạy cảm: hệ thống tự bật cờ `isSensitive`. */
export const SENSITIVE_CATEGORIES: Category[] = ['CARD_ID', 'WALLET']

/**
 * Từ khoá gợi ý category từ tiêu đề, dùng khi người dùng bỏ trống ô phân loại.
 * Viết ở dạng đã bỏ dấu để so khớp trực tiếp với `toSearchText`.
 */
export const CATEGORY_HINTS: Array<[Category, string[]]> = [
  ['CALCULATOR', ['may tinh', 'casio', 'fx', 'calculator', 'vinacal']],
  [
    'ELECTRONICS',
    ['dien thoai', 'tai nghe', 'airpod', 'sac', 'cap sac', 'usb', 'laptop', 'chuot', 'ipad'],
  ],
  ['STATIONERY', ['but', 'viet', 'thuoc', 'hop but', 'compa', 'tay', 'gom', 'bang keo']],
  ['BOOK', ['sach', 'vo', 'tap', 'giao khoa', 'de cuong', 'tai lieu']],
  ['CLOTHING', ['ao', 'quan', 'dong phuc', 'khan', 'ao khoac', 'ao gio']],
  ['BOTTLE', ['binh nuoc', 'binh', 'chai', 'ly', 'coc', 'giu nhiet']],
  ['BAG', ['cap', 'balo', 'tui', 'tui xach']],
  ['KEY', ['chia khoa', 'khoa xe', 'moc khoa']],
  ['CARD_ID', ['the hoc sinh', 'the', 'cccd', 'cmnd', 'giay to', 'the thu vien']],
  ['WALLET', ['vi', 'bop', 'vi tien']],
  ['JEWELRY', ['dong ho', 'vong', 'nhan', 'day chuyen', 'bong tai']],
  ['SPORTS', ['bong', 'vot', 'giay the thao', 'day nhay']],
  ['UMBRELLA', ['du', 'ao mua', 'umbrella']],
]

/** Từ khoá gợi ý màu, cùng nguyên tắc với CATEGORY_HINTS. */
export const COLOR_HINTS: Array<[ColorTag, string[]]> = [
  ['BLACK', ['den', 'black']],
  ['WHITE', ['trang', 'white']],
  ['GRAY', ['xam', 'ghi', 'gray', 'grey', 'bac']],
  ['RED', ['do', 'red', 'do tuoi', 'do do']],
  ['ORANGE', ['cam', 'orange']],
  ['YELLOW', ['vang', 'yellow']],
  ['GREEN', ['xanh la', 'green', 'la cay', 'xanh reu']],
  ['BLUE', ['xanh duong', 'xanh bien', 'xanh da troi', 'blue', 'xanh navy', 'navy']],
  ['PURPLE', ['tim', 'purple']],
  ['PINK', ['hong', 'pink']],
  ['BROWN', ['nau', 'brown', 'be']],
]

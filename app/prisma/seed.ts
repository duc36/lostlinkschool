/**
 * prisma/seed.ts — dữ liệu mẫu.
 *
 * Chạy: npm run db:seed
 *
 * Seed không phải là chuyện phụ. Không có dữ liệu thật thì không nhìn thấy
 * giao diện thật, không đo được matching engine, và không demo được cho ai.
 * File này dựng ra một trường học đủ dùng: 30 vị trí, 12 lớp, 24 người dùng,
 * và khoảng 70 tin — 29 tin viết tay (trong đó có 5 cặp mất–nhặt được thiết kế
 * để engine tìm ra và dùng làm ví dụ trong sách) cộng khoảng 33 tin sinh máy
 * rải trên 60 ngày để biểu đồ có dữ liệu thật để vẽ.
 *
 * Chạy lại nhiều lần được: mọi thao tác ghi đều dùng `upsert` hoặc xoá sạch
 * trước khi tạo lại.
 */

import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import type {
  Category,
  ColorTag,
  ItemKind,
  LocationType,
  StorageState,
} from '../src/generated/prisma/enums.ts'
import { scoreMatch } from '../src/server/matching/score.ts'
// Dung THANG cac ham that trong `src/lib/text-vi.ts`, khong chep lai.
// Ban dau seed co mot ban sao rut gon cua file nay; hai ban da bat dau troi xa
// nhau (ban chep khong co synonym), va seed sinh ra du lieu khac voi du lieu
// ma ung dung that sinh ra — dung kieu sai lam matching engine trong "kem hon
// thuc te" ma khong ai biet vi sao.
import { keywordList, toSearchText } from '../src/lib/text-vi.ts'
import { rules } from '../src/config/site.ts'
import { generateSeedImage } from './seed-images.ts'
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const db = new PrismaClient({ adapter })

// Doc thang tu env thay vi import `server-rules.ts`: file do co
// `import 'server-only'` nen chay duoi tsx se nem loi.
const MIN_SCORE = Number(process.env.MATCH_MIN_SCORE ?? 0.42)

/* ── Tiện ích nhỏ ───────────────────────────────────────────── */

const daysAgo = (days: number, hour = 9) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, Math.floor(Math.random() * 60), 0, 0)
  return d
}

const pick = <T>(array: readonly T[]): T => array[Math.floor(Math.random() * array.length)]!

const QR_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const qrCode = () =>
  Array.from({ length: 8 }, () => QR_ALPHABET[Math.floor(Math.random() * QR_ALPHABET.length)]).join(
    '',
  )

/* ── Dữ liệu nguồn ──────────────────────────────────────────── */

type LocationSeed = {
  code: string
  name: string
  type: LocationType
  building?: string
  floor?: number
  mapX: number
  mapY: number
  hotspot?: boolean
}

const LOCATIONS: LocationSeed[] = [
  {
    code: 'A101',
    name: 'Phòng A101',
    type: 'CLASSROOM',
    building: 'A',
    floor: 1,
    mapX: 18,
    mapY: 26,
  },
  {
    code: 'A102',
    name: 'Phòng A102',
    type: 'CLASSROOM',
    building: 'A',
    floor: 1,
    mapX: 24,
    mapY: 26,
  },
  {
    code: 'A103',
    name: 'Phòng A103',
    type: 'CLASSROOM',
    building: 'A',
    floor: 1,
    mapX: 30,
    mapY: 26,
  },
  {
    code: 'A201',
    name: 'Phòng A201',
    type: 'CLASSROOM',
    building: 'A',
    floor: 2,
    mapX: 18,
    mapY: 20,
  },
  {
    code: 'A202',
    name: 'Phòng A202',
    type: 'CLASSROOM',
    building: 'A',
    floor: 2,
    mapX: 24,
    mapY: 20,
  },
  {
    code: 'A203',
    name: 'Phòng A203',
    type: 'CLASSROOM',
    building: 'A',
    floor: 2,
    mapX: 30,
    mapY: 20,
    hotspot: true,
  },
  {
    code: 'A301',
    name: 'Phòng A301',
    type: 'CLASSROOM',
    building: 'A',
    floor: 3,
    mapX: 18,
    mapY: 14,
  },
  {
    code: 'A302',
    name: 'Phòng A302',
    type: 'CLASSROOM',
    building: 'A',
    floor: 3,
    mapX: 24,
    mapY: 14,
  },
  {
    code: 'AHL1',
    name: 'Hành lang tầng 1 toà A',
    type: 'CORRIDOR',
    building: 'A',
    floor: 1,
    mapX: 24,
    mapY: 31,
    hotspot: true,
  },
  {
    code: 'AHL2',
    name: 'Hành lang tầng 2 toà A',
    type: 'CORRIDOR',
    building: 'A',
    floor: 2,
    mapX: 24,
    mapY: 24,
  },
  {
    code: 'ACT',
    name: 'Cầu thang toà A',
    type: 'STAIRCASE',
    building: 'A',
    floor: 0,
    mapX: 13,
    mapY: 24,
  },
  {
    code: 'B101',
    name: 'Phòng B101',
    type: 'CLASSROOM',
    building: 'B',
    floor: 1,
    mapX: 55,
    mapY: 26,
  },
  {
    code: 'B102',
    name: 'Phòng B102',
    type: 'CLASSROOM',
    building: 'B',
    floor: 1,
    mapX: 61,
    mapY: 26,
  },
  {
    code: 'B201',
    name: 'Phòng B201',
    type: 'CLASSROOM',
    building: 'B',
    floor: 2,
    mapX: 55,
    mapY: 20,
  },
  {
    code: 'B202',
    name: 'Phòng B202',
    type: 'CLASSROOM',
    building: 'B',
    floor: 2,
    mapX: 61,
    mapY: 20,
  },
  {
    code: 'BHL1',
    name: 'Hành lang tầng 1 toà B',
    type: 'CORRIDOR',
    building: 'B',
    floor: 1,
    mapX: 58,
    mapY: 31,
  },
  {
    code: 'LAB1',
    name: 'Phòng thực hành Lý',
    type: 'LAB',
    building: 'B',
    floor: 3,
    mapX: 55,
    mapY: 14,
  },
  {
    code: 'LAB2',
    name: 'Phòng thực hành Hoá',
    type: 'LAB',
    building: 'B',
    floor: 3,
    mapX: 61,
    mapY: 14,
  },
  {
    code: 'TIN1',
    name: 'Phòng Tin học 1',
    type: 'LAB',
    building: 'B',
    floor: 2,
    mapX: 67,
    mapY: 20,
    hotspot: true,
  },
  {
    code: 'TIN2',
    name: 'Phòng Tin học 2',
    type: 'LAB',
    building: 'B',
    floor: 2,
    mapX: 73,
    mapY: 20,
  },
  {
    code: 'TV',
    name: 'Thư viện',
    type: 'LIBRARY',
    building: 'C',
    floor: 1,
    mapX: 42,
    mapY: 46,
    hotspot: true,
  },
  {
    code: 'CT',
    name: 'Căn tin',
    type: 'CANTEEN',
    building: 'C',
    floor: 1,
    mapX: 68,
    mapY: 52,
    hotspot: true,
  },
  { code: 'NTĐ', name: 'Nhà thi đấu', type: 'GYM', building: 'D', floor: 1, mapX: 80, mapY: 68 },
  { code: 'SAN', name: 'Sân trường', type: 'YARD', mapX: 42, mapY: 66, hotspot: true },
  { code: 'SANBB', name: 'Sân bóng rổ', type: 'YARD', mapX: 62, mapY: 74 },
  {
    code: 'VP',
    name: 'Văn phòng giám thị',
    type: 'OFFICE',
    building: 'A',
    floor: 1,
    mapX: 10,
    mapY: 36,
  },
  {
    code: 'VPĐ',
    name: 'Văn phòng Đoàn – Đội',
    type: 'OFFICE',
    building: 'A',
    floor: 1,
    mapX: 10,
    mapY: 42,
  },
  {
    code: 'WCA',
    name: 'Nhà vệ sinh toà A',
    type: 'TOILET',
    building: 'A',
    floor: 1,
    mapX: 36,
    mapY: 31,
  },
  { code: 'CONG', name: 'Cổng trường', type: 'GATE', mapX: 42, mapY: 90 },
  { code: 'NX', name: 'Nhà xe học sinh', type: 'PARKING', mapX: 16, mapY: 78, hotspot: true },
]

const CLASSES = [
  { name: '10A1', grade: 10 },
  { name: '10A2', grade: 10 },
  { name: '10B1', grade: 10 },
  { name: '11A1', grade: 11 },
  { name: '11A2', grade: 11 },
  { name: '11B2', grade: 11 },
  { name: '11C3', grade: 11 },
  { name: '12A1', grade: 12 },
  { name: '12A2', grade: 12 },
  { name: '12B1', grade: 12 },
  { name: '12C1', grade: 12 },
  { name: '10B2', grade: 10 },
]

const STUDENT_NAMES = [
  'Trần Minh Đức',
  'Nguyễn Thị Hà My',
  'Lê Quang Huy',
  'Phạm Ngọc Anh',
  'Vũ Đình Nam',
  'Hoàng Thu Trang',
  'Đặng Bảo Long',
  'Bùi Khánh Linh',
  'Đỗ Gia Bảo',
  'Ngô Phương Thảo',
  'Dương Tuấn Kiệt',
  'Lý Hoàng Yến',
  'Trịnh Anh Khoa',
  'Mai Thuỳ Dương',
  'Cao Đức Thịnh',
  'Phan Hải Yến',
  'Tạ Minh Quân',
  'Lưu Ngọc Diệp',
  'Hồ Nhật Minh',
  'Đinh Thanh Vân',
]

const BADGES = [
  {
    code: 'FIRST_FOUND',
    name: 'Bàn tay tử tế',
    description: 'Đăng tin nhặt được đồ lần đầu tiên.',
    icon: 'HandHeart',
    tier: 'BRONZE' as const,
    threshold: 1,
    metric: 'found_count',
  },
  {
    code: 'FIVE_FOUND',
    name: 'Người quan sát',
    description: 'Đăng 5 tin nhặt được đồ.',
    icon: 'Eye',
    tier: 'SILVER' as const,
    threshold: 5,
    metric: 'found_count',
  },
  {
    code: 'FIRST_RETURN',
    name: 'Trả lại nguyên vẹn',
    description: 'Có 1 món đồ nhặt được đã về đúng tay chủ.',
    icon: 'PackageCheck',
    tier: 'BRONZE' as const,
    threshold: 1,
    metric: 'returned_count',
  },
  {
    code: 'THREE_RETURN',
    name: 'Địa chỉ tin cậy',
    description: 'Có 3 món đồ nhặt được đã về đúng tay chủ.',
    icon: 'ShieldCheck',
    tier: 'SILVER' as const,
    threshold: 3,
    metric: 'returned_count',
  },
  {
    code: 'TEN_RETURN',
    name: 'Huyền thoại trung thực',
    description: 'Có 10 món đồ nhặt được đã về đúng tay chủ.',
    icon: 'Crown',
    tier: 'GOLD' as const,
    threshold: 10,
    metric: 'returned_count',
  },
  {
    code: 'POINTS_100',
    name: 'Trăm điểm việc tốt',
    description: 'Tích luỹ 100 điểm việc tốt.',
    icon: 'Sparkles',
    tier: 'SILVER' as const,
    threshold: 100,
    metric: 'points',
  },
  {
    code: 'POINTS_300',
    name: 'Ba trăm điểm việc tốt',
    description: 'Tích luỹ 300 điểm việc tốt.',
    icon: 'Trophy',
    tier: 'GOLD' as const,
    threshold: 300,
    metric: 'points',
  },
  {
    code: 'POINTS_1000',
    name: 'Cột mốc nghìn điểm',
    description: 'Tích luỹ 1000 điểm việc tốt.',
    icon: 'Gem',
    tier: 'DIAMOND' as const,
    threshold: 1000,
    metric: 'points',
  },
]

/** Các cặp mất–nhặt được thiết kế để engine tìm ra. */
type ItemSeed = {
  kind: ItemKind
  title: string
  description: string
  marks?: string
  category: Category
  color?: ColorTag
  brand?: string
  location: string
  daysAgo: number
  hour?: number
  storage?: StorageState
  returned?: boolean
}

const ITEMS: ItemSeed[] = [
  // Cặp 1 — máy tính Casio, khớp rất cao
  {
    kind: 'LOST',
    title: 'Máy tính Casio FX-580VN X',
    description:
      'Em để quên máy tính trên bàn cuối lớp sau tiết Toán. Máy màu đen, có dán sticker 12A1 ở mặt sau.',
    marks: 'Sticker "12A1" mặt sau, góc phải bị xước',
    category: 'CALCULATOR',
    color: 'BLACK',
    brand: 'Casio',
    location: 'A203',
    daysAgo: 6,
    hour: 10,
  },
  {
    kind: 'FOUND',
    title: 'Máy tính cầm tay Casio có sticker',
    description:
      'Nhặt được một cái máy tính Casio màu đen ở hành lang tầng 2 toà A, mặt sau có dán sticker ghi 12A1.',
    marks: 'Có sticker lớp 12A1',
    category: 'CALCULATOR',
    color: 'BLACK',
    brand: 'Casio FX-580VN X',
    location: 'AHL2',
    daysAgo: 6,
    hour: 12,
    storage: 'AT_OFFICE',
  },

  // Cặp 2 — bình giữ nhiệt, khớp qua synonym
  {
    kind: 'LOST',
    title: 'Bình nước màu xanh',
    description:
      'Mình để quên bình nước ở căn tin lúc ăn trưa. Bình màu xanh dương, có dán hình con mèo.',
    marks: 'Hình dán con mèo trắng ở thân bình',
    category: 'BOTTLE',
    color: 'BLUE',
    location: 'CT',
    daysAgo: 4,
    hour: 12,
  },
  {
    kind: 'FOUND',
    title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
    description:
      'Thấy một bình giữ nhiệt màu xanh để trên bàn căn tin từ trưa tới chiều không ai lấy. Trên bình có sticker con mèo.',
    category: 'BOTTLE',
    color: 'BLUE',
    brand: 'Lock&Lock',
    location: 'CT',
    daysAgo: 4,
    hour: 16,
    storage: 'AT_OFFICE',
  },

  // Cặp 3 — áo khoác, đã trả xong
  {
    kind: 'LOST',
    title: 'Áo khoác đồng phục màu đen',
    description:
      'Em bỏ quên áo khoác ở thư viện chiều thứ Tư. Áo đen, thêu tên trường trước ngực, túi trái có bút bi.',
    marks: 'Thêu tên trường, túi trái có bút',
    category: 'CLOTHING',
    color: 'BLACK',
    location: 'TV',
    daysAgo: 21,
    hour: 15,
    returned: true,
  },
  {
    kind: 'FOUND',
    title: 'Áo khoác đen bỏ quên ở thư viện',
    description:
      'Áo khoác đồng phục màu đen treo ở ghế thư viện cả buổi chiều. Đã mang nộp văn phòng giám thị.',
    category: 'CLOTHING',
    color: 'BLACK',
    location: 'TV',
    daysAgo: 21,
    hour: 17,
    storage: 'RETURNED',
    returned: true,
  },

  // Cặp 4 — thẻ học sinh
  {
    kind: 'LOST',
    title: 'Thẻ học sinh lớp 11C3',
    description: 'Mất thẻ học sinh khi đi qua nhà xe. Thẻ có ảnh và tên mình, đeo dây màu đỏ.',
    category: 'CARD_ID',
    color: 'RED',
    location: 'NX',
    daysAgo: 3,
    hour: 17,
  },
  {
    kind: 'FOUND',
    title: 'Nhặt được thẻ học sinh dây đỏ ở nhà xe',
    description:
      'Nhặt được một thẻ học sinh có dây đeo màu đỏ rơi cạnh chỗ để xe máy điện. Đã nộp cho bác bảo vệ.',
    category: 'CARD_ID',
    color: 'RED',
    location: 'NX',
    daysAgo: 3,
    hour: 18,
    storage: 'AT_OFFICE',
  },

  // Cặp 5 — tai nghe
  {
    kind: 'LOST',
    title: 'Tai nghe không dây màu trắng',
    description:
      'Rơi hộp tai nghe ở sân trường lúc tập thể dục. Hộp màu trắng, nắp có vết xước dài.',
    marks: 'Vết xước dài ở nắp hộp',
    category: 'ELECTRONICS',
    color: 'WHITE',
    brand: 'Soundcore',
    location: 'SAN',
    daysAgo: 9,
    hour: 7,
  },
  {
    kind: 'FOUND',
    title: 'Hộp tai nghe trắng nhặt ở sân trường',
    description:
      'Nhặt được hộp tai nghe bluetooth màu trắng ở sân trường sau giờ thể dục, nắp hộp bị xước.',
    category: 'ELECTRONICS',
    color: 'WHITE',
    location: 'SAN',
    daysAgo: 9,
    hour: 9,
    storage: 'WITH_FINDER',
  },

  // Tin đơn lẻ — mất
  {
    kind: 'LOST',
    title: 'Chìa khoá xe đạp điện',
    description:
      'Mất chùm chìa khoá xe đạp điện có móc hình gấu nâu. Nghi làm rơi ở khu nhà xe hoặc cổng trường.',
    marks: 'Móc khoá hình gấu nâu',
    category: 'KEY',
    color: 'BROWN',
    location: 'CONG',
    daysAgo: 2,
    hour: 17,
  },
  {
    kind: 'LOST',
    title: 'Hộp bút màu hồng',
    description: 'Để quên hộp bút ở phòng Tin học 1 sau tiết 4. Hộp vải màu hồng, có in hình hoa.',
    category: 'STATIONERY',
    color: 'PINK',
    location: 'TIN1',
    daysAgo: 5,
    hour: 11,
  },
  {
    kind: 'LOST',
    title: 'Kính cận gọng bạc',
    description: 'Rơi kính cận ở phòng thực hành Hoá. Gọng kim loại màu bạc, hộp kính màu xanh lá.',
    category: 'JEWELRY',
    color: 'GRAY',
    location: 'LAB2',
    daysAgo: 11,
    hour: 14,
  },
  {
    kind: 'LOST',
    title: 'Sách giáo khoa Vật lý 12',
    description:
      'Quên quyển Vật lý 12 ở thư viện. Trong sách có ghi tên và lớp ở trang đầu, nhiều chỗ tô highlight vàng.',
    marks: 'Tên ghi ở trang đầu, highlight vàng',
    category: 'BOOK',
    location: 'TV',
    daysAgo: 7,
    hour: 16,
  },
  {
    kind: 'LOST',
    title: 'Ví da nâu nhỏ',
    description: 'Mất ví da màu nâu ở căn tin, bên trong có thẻ xe buýt và một ít tiền lẻ.',
    category: 'WALLET',
    color: 'BROWN',
    location: 'CT',
    daysAgo: 13,
    hour: 12,
  },
  {
    kind: 'LOST',
    title: 'Ô gấp màu tím',
    description: 'Để quên ô ở hành lang tầng 1 toà B hôm mưa. Ô gấp ba, màu tím, cán màu đen.',
    category: 'UMBRELLA',
    color: 'PURPLE',
    location: 'BHL1',
    daysAgo: 15,
    hour: 16,
  },
  {
    kind: 'LOST',
    title: 'Balo đen hiệu Mikkor',
    description:
      'Mất balo đen ở nhà thi đấu sau buổi tập bóng chuyền. Bên trong có bộ đồ thể thao và một chai nước.',
    category: 'BAG',
    color: 'BLACK',
    brand: 'Mikkor',
    location: 'NTĐ',
    daysAgo: 8,
    hour: 17,
  },
  {
    kind: 'LOST',
    title: 'Đồng hồ điện tử Casio',
    description: 'Rơi đồng hồ điện tử ở sân bóng rổ. Đồng hồ Casio dây nhựa đen, mặt vuông.',
    category: 'JEWELRY',
    color: 'BLACK',
    brand: 'Casio',
    location: 'SANBB',
    daysAgo: 19,
    hour: 16,
  },
  {
    kind: 'LOST',
    title: 'USB 32GB màu đen',
    description:
      'Cắm USB vào máy phòng Tin 2 rồi quên rút. USB màu đen, vỏ nhựa, có dán băng dính xanh ở đuôi.',
    marks: 'Băng dính xanh ở đuôi',
    category: 'ELECTRONICS',
    color: 'BLACK',
    location: 'TIN2',
    daysAgo: 1,
    hour: 15,
  },

  // Tin đơn lẻ — nhặt được
  {
    kind: 'FOUND',
    title: 'Thước kẻ 30cm có ghi tên',
    description:
      'Nhặt được thước kẻ nhựa trong dài 30cm ở phòng A101, trên thước có ghi tên bằng bút xoá.',
    category: 'STATIONERY',
    location: 'A101',
    daysAgo: 3,
    hour: 10,
    storage: 'WITH_FINDER',
  },
  {
    kind: 'FOUND',
    title: 'Áo gió màu xanh navy',
    description:
      'Áo gió xanh đậm treo ở lan can hành lang tầng 1 toà A hai ngày không ai lấy. Đã mang xuống văn phòng.',
    category: 'CLOTHING',
    color: 'BLUE',
    location: 'AHL1',
    daysAgo: 5,
    hour: 16,
    storage: 'AT_OFFICE',
  },
  {
    kind: 'FOUND',
    title: 'Bình nước inox không nắp',
    description: 'Nhặt được bình nước inox mất nắp ở sân trường. Thân bình có vết móp nhỏ.',
    category: 'BOTTLE',
    color: 'GRAY',
    location: 'SAN',
    daysAgo: 10,
    hour: 15,
    storage: 'AT_OFFICE',
  },
  {
    kind: 'FOUND',
    title: 'Máy tính Vinacal màu xanh',
    description: 'Nhặt được máy tính cầm tay hiệu Vinacal màu xanh dương ở phòng B201.',
    category: 'CALCULATOR',
    color: 'BLUE',
    brand: 'Vinacal',
    location: 'B201',
    daysAgo: 12,
    hour: 9,
    storage: 'AT_OFFICE',
  },
  {
    kind: 'FOUND',
    title: 'Chùm chìa khoá 3 chiếc',
    description: 'Nhặt được chùm ba chìa khoá ở cổng trường, không có móc khoá.',
    category: 'KEY',
    location: 'CONG',
    daysAgo: 14,
    hour: 17,
    storage: 'AT_OFFICE',
  },
  {
    kind: 'FOUND',
    title: 'Vở ghi môn Hoá',
    description: 'Nhặt được một quyển vở ghi môn Hoá ở phòng LAB1, bìa xanh, chưa ghi tên chủ.',
    category: 'BOOK',
    color: 'GREEN',
    location: 'LAB1',
    daysAgo: 6,
    hour: 14,
    storage: 'WITH_FINDER',
  },
  {
    kind: 'FOUND',
    title: 'Ô dài màu đen',
    description: 'Ô dài màu đen dựng ở góc thư viện đã nhiều ngày.',
    category: 'UMBRELLA',
    color: 'BLACK',
    location: 'TV',
    daysAgo: 18,
    hour: 16,
    storage: 'AT_OFFICE',
  },
  {
    kind: 'FOUND',
    title: 'Cặp sách màu xám',
    description: 'Nhặt được cặp sách màu xám ở nhà xe, bên trong có vở và hộp bút.',
    category: 'BAG',
    color: 'GRAY',
    location: 'NX',
    daysAgo: 20,
    hour: 17,
    storage: 'AT_OFFICE',
  },
  {
    kind: 'FOUND',
    title: 'Dây sạc điện thoại type-C',
    description: 'Nhặt được dây sạc trắng đầu type-C ở phòng Tin học 1.',
    category: 'ELECTRONICS',
    color: 'WHITE',
    location: 'TIN1',
    daysAgo: 2,
    hour: 11,
    storage: 'WITH_FINDER',
  },
  {
    kind: 'FOUND',
    title: 'Giày thể thao trắng size 40',
    description: 'Đôi giày thể thao trắng để quên ở nhà thi đấu sau buổi tập.',
    category: 'SPORTS',
    color: 'WHITE',
    location: 'NTĐ',
    daysAgo: 25,
    hour: 18,
    storage: 'AT_OFFICE',
  },
]

/* ── Tin sinh thêm để biểu đồ có dữ liệu ────────────────────── */

/**
 * 29 tin viết tay ở trên là phần "có kịch bản": chúng chứa 5 cặp được thiết kế
 * để matching engine tìm ra, và dùng làm ví dụ trong sách.
 *
 * Nhưng 29 tin trải trên 60 ngày thì biểu đồ đường trông như một đường thẳng
 * có vài cái gai. Khối dưới đây sinh thêm khoảng 33 tin nữa, rải theo một
 * phân bố gần với thực tế: nhiều vào giữa tuần, ít vào cuối tuần, và có một
 * đợt cao điểm rơi vào tuần kiểm tra.
 *
 * Dữ liệu sinh máy KHÔNG được đưa vào ví dụ trong sách — nó chỉ để giao diện
 * và biểu đồ trông đúng như khi hệ thống đã chạy được vài tháng.
 */
const FILLER_TITLES: Array<[Category, string[]]> = [
  [
    'STATIONERY',
    ['Hộp bút xanh', 'Bút bi Thiên Long', 'Thước kẻ 20cm', 'Compa hộp bạc', 'Bảng con'],
  ],
  ['BOOK', ['Vở ghi Toán', 'Sách Ngữ văn 11', 'Tập đề cương Sử', 'Vở bài tập Anh']],
  ['BOTTLE', ['Bình nước hồng', 'Ly giữ nhiệt xám', 'Chai nước thể thao']],
  ['CLOTHING', ['Áo khoác xám', 'Khăn quàng đỏ', 'Áo đồng phục thể dục', 'Mũ lưỡi trai đen']],
  ['ELECTRONICS', ['Cáp sạc trắng', 'Tai nghe có dây', 'Chuột máy tính', 'Pin dự phòng']],
  ['CALCULATOR', ['Máy tính Casio FX-570', 'Máy tính Vinacal 570']],
  ['BAG', ['Túi vải tote', 'Balo xanh rêu', 'Túi đựng giày']],
  ['SPORTS', ['Vợt cầu lông', 'Bóng rổ số 6', 'Dây nhảy']],
  ['UMBRELLA', ['Ô gấp đen', 'Áo mưa xanh']],
  ['KEY', ['Chìa khoá tủ', 'Móc khoá hình sao']],
  ['OTHER', ['Hộp cơm inox', 'Gấu bông nhỏ', 'Kính bơi']],
]

const FILLER_COLORS: ColorTag[] = [
  'BLACK',
  'WHITE',
  'GRAY',
  'RED',
  'BLUE',
  'GREEN',
  'PINK',
  'YELLOW',
]

async function seedFillerItems(
  students: Array<{ id: string; name: string | null; classId: string | null }>,
  locationIds: string[],
  classByName: Map<string, string>,
  startLost: number,
  startFound: number,
) {
  let lostSeq = startLost
  let foundSeq = startFound
  let count = 0

  for (let dayOffset = 59; dayOffset >= 0; dayOffset--) {
    const date = new Date()
    date.setDate(date.getDate() - dayOffset)
    const weekday = date.getDay()

    // Cuối tuần trường vắng nên gần như không có tin.
    if (weekday === 0 || weekday === 6) continue

    // Tuần thứ ba tính từ hôm nay là tuần kiểm tra: học sinh mang nhiều đồ hơn.
    const isExamWeek = dayOffset >= 14 && dayOffset <= 20
    const perDay = isExamWeek ? 2 + Math.floor(Math.random() * 2) : Math.random() < 0.55 ? 1 : 0

    for (let i = 0; i < perDay; i++) {
      const [category, titles] = pick(FILLER_TITLES)
      const title = pick(titles)
      const kind: ItemKind = Math.random() < 0.52 ? 'LOST' : 'FOUND'
      const reporter = pick(students)
      const classInfo = CLASSES.find((c) => classByName.get(c.name) === reporter.classId)
      const color = pick(FILLER_COLORS)
      const description =
        kind === 'LOST'
          ? `${title} bị mất trong giờ ra chơi. Nếu bạn nào nhặt được, nhắn giúp mình với.`
          : `Nhặt được ${title.toLowerCase()} ở khu vực này, chưa rõ của bạn nào.`
      const text = `${title} ${description}`
      const occurredAt = new Date(date)
      occurredAt.setHours(7 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60), 0, 0)

      const sequence = kind === 'LOST' ? ++lostSeq : ++foundSeq
      const resolved = Math.random() < 0.22

      await db.item.create({
        data: {
          publicId: `${kind === 'LOST' ? 'L' : 'F'}${String(sequence).padStart(3, '0')}`,
          kind,
          status: resolved ? 'RETURNED' : 'ACTIVE',
          title,
          description,
          category,
          colorTag: color,
          locationId: pick(locationIds),
          occurredAt,
          createdAt: new Date(occurredAt.getTime() + 45 * 60_000),
          reporterId: reporter.id,
          contactName: reporter.name!,
          contactClass: classInfo?.name ?? null,
          storageState:
            kind === 'FOUND' ? (Math.random() < 0.6 ? 'AT_OFFICE' : 'WITH_FINDER') : 'WITH_FINDER',
          searchText: toSearchText(text),
          keywords: keywordList(text),
          viewCount: Math.floor(Math.random() * 60),
          resolvedAt: resolved ? new Date(occurredAt.getTime() + 26 * 3_600_000) : null,
          expiresAt: new Date(Date.now() + 90 * 24 * 3_600_000),
        },
      })
      count++
    }
  }

  return count
}

/* ── Ghép nối cho dữ liệu seed ──────────────────────────────── */

/**
 * Chấm điểm mọi cặp (tin mất, tin nhặt được) và ghi lại những cặp vượt ngưỡng.
 *
 * Ở đây quét toàn bộ tích Descartes vì seed chỉ có vài chục tin. Bản chạy thật
 * trong `src/server/matching/engine.ts` lọc thô bằng index trước rồi mới chấm.
 */
async function seedMatches(): Promise<number> {
  const [lost, found] = await Promise.all([
    db.item.findMany({
      where: { kind: 'LOST' },
      select: scorableFields,
    }),
    db.item.findMany({
      where: { kind: 'FOUND' },
      select: scorableFields,
    }),
  ])

  let count = 0
  for (const l of lost) {
    const results = found
      .map((f) => ({ f, result: scoreMatch(l, f) }))
      .filter((r) => r.result.score >= MIN_SCORE)
      .sort((a, b) => b.result.score - a.result.score)
      .slice(0, 8)

    for (const { f, result } of results) {
      await db.matchCandidate.create({
        data: {
          lostItemId: l.id,
          foundItemId: f.id,
          score: result.score,
          breakdown: result as unknown as object,
        },
      })
      count++
    }

    if (results.length > 0) {
      await db.item.updateMany({
        where: { id: { in: [l.id, ...results.map((r) => r.f.id)] }, status: 'ACTIVE' },
        data: { status: 'MATCHED' },
      })
    }
  }
  return count
}

const scorableFields = {
  id: true,
  title: true,
  description: true,
  distinguishingMarks: true,
  category: true,
  colorTag: true,
  brand: true,
  occurredAt: true,
  keywords: true,
  location: { select: { id: true, building: true, floor: true, mapX: true, mapY: true } },
} as const

/* ── Chạy ───────────────────────────────────────────────────── */

async function main() {
  console.log('› Xoá dữ liệu cũ…')
  await db.$transaction([
    db.goodDeed.deleteMany(),
    db.userBadge.deleteMany(),
    db.notification.deleteMany(),
    db.claim.deleteMany(),
    db.matchCandidate.deleteMany(),
    db.itemImage.deleteMany(),
    db.item.deleteMany(),
    db.qrCode.deleteMany(),
    db.auditLog.deleteMany(),
    db.surveyResponse.deleteMany(),
    db.session.deleteMany(),
    db.account.deleteMany(),
  ])
  await db.user.deleteMany()
  await db.schoolClass.deleteMany()
  await db.location.deleteMany()
  await db.badge.deleteMany()

  console.log('› Tạo lớp…')
  const classes = await Promise.all(
    CLASSES.map((c) => db.schoolClass.create({ data: c, select: { id: true, name: true } })),
  )
  const classByName = new Map(classes.map((c) => [c.name, c.id]))

  console.log('› Tạo vị trí và mã QR…')
  const locations = await Promise.all(
    LOCATIONS.map((l) =>
      db.location.create({
        data: {
          code: l.code,
          name: l.name,
          type: l.type,
          building: l.building ?? null,
          floor: l.floor ?? null,
          mapX: l.mapX,
          mapY: l.mapY,
          isHotspot: l.hotspot ?? false,
        },
        select: { id: true, code: true },
      }),
    ),
  )
  const locationByCode = new Map(locations.map((l) => [l.code, l.id]))

  console.log('› Tạo huy hiệu…')
  await Promise.all(BADGES.map((b) => db.badge.create({ data: b })))

  console.log('› Tạo người dùng…')
  const password = await bcrypt.hash('lostlink123', 12)

  const admin = await db.user.create({
    data: {
      name: 'Nguyễn Văn Mạnh',
      email: 'admin@lostlink.school',
      passwordHash: password,
      role: 'ADMIN',
      points: 0,
    },
    select: { id: true },
  })

  await db.user.create({
    data: {
      name: 'Trần Thị Hoa',
      email: 'giamthi@lostlink.school',
      passwordHash: password,
      role: 'SUPERVISOR',
    },
    select: { id: true },
  })

  await db.user.create({
    data: {
      name: 'Lê Văn Bình',
      email: 'gvcn@lostlink.school',
      passwordHash: password,
      role: 'TEACHER',
      classId: classByName.get('12A1'),
    },
    select: { id: true },
  })

  const students = await Promise.all(
    STUDENT_NAMES.map((name, index) =>
      db.user.create({
        data: {
          name,
          email: `hs${String(index + 1).padStart(2, '0')}@lostlink.school`,
          passwordHash: password,
          role: 'STUDENT',
          classId: classByName.get(CLASSES[index % CLASSES.length]!.name),
          points: 0,
        },
        select: { id: true, name: true, email: true, classId: true },
      }),
    ),
  )

  // Một tài khoản demo dễ nhớ cho người đọc sách.
  const duc = await db.user.create({
    data: {
      name: 'Trần Minh Đức (demo)',
      email: 'duc@lostlink.school',
      passwordHash: password,
      role: 'STUDENT',
      classId: classByName.get('12A1'),
    },
    select: { id: true, name: true, classId: true },
  })

  console.log('› Tạo mã QR cho từng vị trí…')
  await Promise.all(
    locations.map((l) =>
      db.qrCode.create({
        data: { code: qrCode(), locationId: l.id, createdById: admin.id },
      }),
    ),
  )

  console.log('› Tạo tin báo mất và báo nhặt được…')
  let lostSeq = 0
  let foundSeq = 0
  const createdItems: Array<{ id: string; kind: ItemKind; title: string; reporterId: string }> = []

  for (const seed of ITEMS) {
    const reporter = pick([...students, duc])
    const classInfo = CLASSES.find((c) => classByName.get(c.name) === reporter.classId)
    const text = `${seed.title} ${seed.description} ${seed.marks ?? ''} ${seed.brand ?? ''}`
    const sequence = seed.kind === 'LOST' ? ++lostSeq : ++foundSeq

    const item = await db.item.create({
      data: {
        publicId: `${seed.kind === 'LOST' ? 'L' : 'F'}${String(sequence).padStart(3, '0')}`,
        kind: seed.kind,
        status: seed.returned ? 'RETURNED' : 'ACTIVE',
        title: seed.title,
        description: seed.description,
        distinguishingMarks: seed.marks ?? null,
        category: seed.category,
        colorTag: seed.color ?? null,
        brand: seed.brand ?? null,
        isSensitive: seed.category === 'CARD_ID' || seed.category === 'WALLET',
        locationId: locationByCode.get(seed.location)!,
        occurredAt: daysAgo(seed.daysAgo, seed.hour ?? 10),
        createdAt: daysAgo(seed.daysAgo, (seed.hour ?? 10) + 1),
        reporterId: reporter.id,
        contactName: reporter.name!,
        contactClass: classInfo?.name ?? null,
        contactPhone: `09${Math.floor(10_000_000 + Math.random() * 89_999_999)}`,
        storageState: seed.kind === 'FOUND' ? (seed.storage ?? 'WITH_FINDER') : 'WITH_FINDER',
        holderName: seed.kind === 'FOUND' ? reporter.name : null,
        storageLocationId:
          seed.kind === 'FOUND' && seed.storage === 'AT_OFFICE' ? locationByCode.get('VP')! : null,
        searchText: toSearchText(text),
        keywords: keywordList(text),
        viewCount: Math.floor(Math.random() * 90),
        resolvedAt: seed.returned ? daysAgo(seed.daysAgo - 1, 15) : null,
        expiresAt: new Date(Date.now() + 90 * 24 * 3_600_000),
      },
      select: { id: true, publicId: true, kind: true, title: true, reporterId: true },
    })

    // Ảnh minh hoạ được vẽ bằng code (xem `seed-images.ts`), không lấy từ mạng.
    const image = await generateSeedImage(item.publicId, seed.category, seed.title)
    await db.itemImage.create({
      data: {
        itemId: item.id,
        url: image.url,
        width: image.width,
        height: image.height,
        blurDataUrl: image.blurDataUrl,
        order: 0,
      },
    })

    createdItems.push({ ...item, reporterId: item.reporterId! })
  }

  console.log('› Cộng điểm việc tốt…')
  const foundItems = createdItems.filter((i) => i.kind === 'FOUND')
  for (const item of foundItems) {
    await db.goodDeed.create({
      data: {
        userId: item.reporterId,
        itemId: item.id,
        points: 5,
        reason: 'Đăng tin nhặt được đồ',
      },
    })
    await db.user.update({ where: { id: item.reporterId }, data: { points: { increment: 5 } } })
  }

  // Một vài người có thành tích cao để bảng vàng nhìn ra thứ hạng.
  //
  // Điểm thưởng chỉ trao cho người THẬT SỰ có tin nhặt được. Bản đầu tiên trao
  // cho sáu người đầu danh sách bất kể họ có tin nào không, và bảng vàng hiện ra
  // những dòng vô lý kiểu "0 tin nhặt được · 135 điểm" — dữ liệu mẫu mà tự mâu
  // thuẫn thì người xem mất niềm tin vào cả hệ thống.
  const finderIds = [...new Set(foundItems.map((item) => item.reporterId))]
  const stars = finderIds.slice(0, 6)

  for (const [index, userId] of stars.entries()) {
    // Mỗi lần "đồ về đúng tay chủ" là một sự kiện riêng, nên ghi thành nhiều
    // dòng goodDeed thay vì một dòng cộng dồn — đúng như hệ thống thật ghi.
    const returnedCount = 3 - Math.floor(index / 2)
    for (let i = 0; i < returnedCount; i++) {
      await db.goodDeed.create({
        data: {
          userId,
          points: rules.points.itemReturned,
          reason: 'Đồ đã về đúng tay chủ',
          createdAt: daysAgo(4 + index * 3 + i * 2, 15),
        },
      })
    }
    await db.user.update({
      where: { id: userId },
      data: { points: { increment: rules.points.itemReturned * returnedCount } },
    })
  }

  console.log('› Sinh thêm tin để biểu đồ có dữ liệu…')
  const fillerCount = await seedFillerItems(
    students,
    locations.map((l) => l.id),
    classByName,
    lostSeq,
    foundSeq,
  )

  console.log('› Chạy matching engine trên dữ liệu vừa tạo…')
  // Gọi thẳng bộ chấm điểm thuần (`score.ts`) chứ không gọi `engine.ts`, vì
  // engine import `db.ts` mà file đó có `import 'server-only'` — thứ chỉ chạy
  // được bên trong bundler của Next, không chạy được dưới `tsx`.
  const matchCount = await seedMatches()

  console.log('› Tạo phiếu khảo sát mẫu…')
  const surveyCategories: Category[] = [
    'CALCULATOR',
    'BOTTLE',
    'STATIONERY',
    'CLOTHING',
    'CARD_ID',
    'BOOK',
  ]
  await Promise.all(
    Array.from({ length: 48 }, () => {
      const cls = pick(CLASSES)
      return db.surveyResponse.create({
        data: {
          respondentClass: cls.name,
          grade: cls.grade,
          lostCount: Math.floor(Math.random() * 6),
          lostCategories: [pick(surveyCategories), pick(surveyCategories)],
          lostLocations: [pick(['CT', 'TV', 'SAN', 'A203', 'NX', 'TIN1'])],
          recoveredCount: Math.floor(Math.random() * 3),
          comment: Math.random() > 0.7 ? 'Mong trường có tủ đồ thất lạc ở gần căn tin.' : null,
        },
      })
    }),
  )

  console.log('› Gán huy hiệu…')
  const badgeRows = await db.badge.findMany()
  for (const student of students) {
    const user = await db.user.findUnique({ where: { id: student.id }, select: { points: true } })
    const foundCount = await db.item.count({ where: { reporterId: student.id, kind: 'FOUND' } })
    for (const badge of badgeRows) {
      const value =
        badge.metric === 'points'
          ? (user?.points ?? 0)
          : badge.metric === 'found_count'
            ? foundCount
            : 0
      if (value >= badge.threshold) {
        await db.userBadge
          .create({ data: { userId: student.id, badgeId: badge.id } })
          .catch(() => {})
      }
    }
  }

  const summary = {
    lop: classes.length,
    viTri: locations.length,
    nguoiDung: students.length + 4,
    tin: createdItems.length + fillerCount,
    gopNoi: matchCount,
  }

  console.log('\n─────────────────────────────────────────')
  console.log('  Seed xong.')
  console.log(`  Lớp: ${summary.lop} · Vị trí: ${summary.viTri} · Người dùng: ${summary.nguoiDung}`)
  console.log(`  Tin: ${summary.tin} (${createdItems.length} viết tay + ${fillerCount} sinh thêm)`)
  console.log(`  Gợi ý ghép nối: ${summary.gopNoi}`)
  console.log('\n  Tài khoản đăng nhập (mật khẩu chung: lostlink123)')
  console.log('    admin@lostlink.school     — quản trị')
  console.log('    giamthi@lostlink.school   — giám thị')
  console.log('    gvcn@lostlink.school      — giáo viên chủ nhiệm')
  console.log('    duc@lostlink.school       — học sinh (demo)')
  console.log('    hs01@lostlink.school …    — học sinh')
  console.log('─────────────────────────────────────────\n')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => db.$disconnect())

/**
 * src/server/services/items.ts — truy vấn và nghiệp vụ quanh Item.
 *
 * Tầng này đứng giữa Server Action và Prisma. Action lo chuyện xác thực,
 * validate và revalidate cache; service lo chuyện dữ liệu. Tách ra để test
 * được nghiệp vụ mà không phải giả lập request.
 */

import 'server-only'
import { db } from '@/server/db'
import { rules } from '@/config/site'
import { serverRules } from '@/config/server-rules'
import { CATEGORY_HINTS, COLOR_HINTS, SENSITIVE_CATEGORIES } from '@/config/taxonomy'
import { formatPublicId } from '@/lib/ids'
import { toSearchText } from '@/lib/text-vi'
import { buildSearchFields } from '@/server/matching/engine'
import type { MatchScore } from '@/server/matching/score'
import type { ItemFilter } from '@/lib/validation'
import type { Category, ColorTag, ItemKind } from '@/generated/prisma/enums'
import type { Prisma } from '@/generated/prisma/client'

/** Trường dùng cho card trong danh sách. Giữ nhẹ để trang feed tải nhanh. */
export const itemCardSelect = {
  id: true,
  publicId: true,
  kind: true,
  status: true,
  title: true,
  category: true,
  colorTag: true,
  brand: true,
  description: true,
  occurredAt: true,
  createdAt: true,
  isSensitive: true,
  storageState: true,
  viewCount: true,
  location: { select: { id: true, code: true, name: true, building: true, floor: true } },
  images: { select: { url: true, blurDataUrl: true }, orderBy: { order: 'asc' }, take: 1 },
  _count: { select: { matchesAsLost: true, matchesAsFound: true } },
} satisfies Prisma.ItemSelect

export type ItemCard = Prisma.ItemGetPayload<{ select: typeof itemCardSelect }>

/** Trường đầy đủ cho trang chi tiết. */
export const itemDetailSelect = {
  ...itemCardSelect,
  distinguishingMarks: true,
  approximateValue: true,
  locationNote: true,
  contactName: true,
  contactClass: true,
  contactPhone: true,
  contactEmail: true,
  holderName: true,
  holderContact: true,
  storageNote: true,
  keywords: true,
  resolvedAt: true,
  reporterId: true,
  reporter: { select: { id: true, name: true, image: true, points: true } },
  storageLocation: { select: { id: true, code: true, name: true } },
  images: {
    select: { id: true, url: true, blurDataUrl: true, width: true, height: true },
    orderBy: { order: 'asc' },
  },
} satisfies Prisma.ItemSelect

export type ItemDetail = Prisma.ItemGetPayload<{ select: typeof itemDetailSelect }>

/* ── Đoán category và màu từ chữ ────────────────────────────── */

/**
 * Đoán loại đồ từ tiêu đề và mô tả. Dùng khi người dùng để nguyên "Khác".
 * Trả về null khi không đủ tự tin, để không đoán bừa.
 */
export function guessCategory(text: string): Category | null {
  const haystack = toSearchText(text)
  let best: { category: Category; score: number } | null = null
  for (const [category, hints] of CATEGORY_HINTS) {
    for (const hint of hints) {
      if (haystack.includes(hint)) {
        const score = hint.length
        if (!best || score > best.score) best = { category, score }
      }
    }
  }
  return best?.category ?? null
}

/** Đoán màu, cùng nguyên tắc. Ưu tiên cụm dài ("xanh duong" trước "xanh la"). */
export function guessColor(text: string): ColorTag | null {
  const haystack = toSearchText(text)
  let best: { color: ColorTag; score: number } | null = null
  for (const [color, hints] of COLOR_HINTS) {
    for (const hint of hints) {
      if (haystack.includes(hint)) {
        const score = hint.length
        if (!best || score > best.score) best = { color, score }
      }
    }
  }
  return best?.color ?? null
}

/* ── Tạo tin ────────────────────────────────────────────────── */

/**
 * Sinh publicId kế tiếp cho một loại tin.
 *
 * Dùng count + 1 chứ không dùng sequence của Postgres vì hai lý do: mã phải
 * đọc được ("L001"), và trường học không có tải đủ lớn để hai người tạo tin
 * đúng cùng một mili giây. Nếu trùng, `@unique` ở database sẽ chặn và tầng
 * gọi thử lại — xem `createItemRecord`.
 */
async function nextPublicId(kind: ItemKind): Promise<string> {
  const count = await db.item.count({ where: { kind } })
  return formatPublicId(kind, count + 1)
}

export type CreateItemData = {
  kind: ItemKind
  title: string
  description: string
  distinguishingMarks?: string | null
  category: Category
  colorTag?: ColorTag | null
  brand?: string | null
  approximateValue?: number | null
  locationId: string
  locationNote?: string | null
  occurredAt: Date
  reporterId?: string | null
  contactName: string
  contactClass?: string | null
  contactPhone?: string | null
  contactEmail?: string | null
  storageState?: 'WITH_FINDER' | 'AT_OFFICE' | 'RETURNED'
  holderName?: string | null
  holderContact?: string | null
  storageLocationId?: string | null
  storageNote?: string | null
  /** Ảnh đã qua xử lý: URL, kích thước thật và ảnh mờ 16px. */
  images?: Array<{ url: string; width?: number; height?: number; blurDataUrl?: string }>
}

/** Ghi một tin mới. Thử lại tối đa 3 lần nếu publicId đụng nhau. */
export async function createItemRecord(data: CreateItemData) {
  const category =
    data.category === 'OTHER'
      ? (guessCategory(`${data.title} ${data.description}`) ?? 'OTHER')
      : data.category

  const colorTag = data.colorTag ?? guessColor(`${data.title} ${data.description}`)

  const search = buildSearchFields({
    title: data.title,
    description: data.description,
    distinguishingMarks: data.distinguishingMarks,
    brand: data.brand,
    locationNote: data.locationNote,
  })

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.item.create({
        data: {
          publicId: await nextPublicId(data.kind),
          kind: data.kind,
          status: 'ACTIVE',
          title: data.title,
          description: data.description,
          distinguishingMarks: data.distinguishingMarks || null,
          category,
          colorTag,
          brand: data.brand || null,
          approximateValue: data.approximateValue ?? null,
          isSensitive: SENSITIVE_CATEGORIES.includes(category),
          locationId: data.locationId,
          locationNote: data.locationNote || null,
          occurredAt: data.occurredAt,
          reporterId: data.reporterId ?? null,
          contactName: data.contactName,
          contactClass: data.contactClass || null,
          contactPhone: data.contactPhone || null,
          contactEmail: data.contactEmail || null,
          storageState:
            data.kind === 'FOUND' ? (data.storageState ?? 'WITH_FINDER') : 'WITH_FINDER',
          holderName: data.holderName || null,
          holderContact: data.holderContact || null,
          storageLocationId: data.storageLocationId || null,
          storageNote: data.storageNote || null,
          searchText: search.searchText,
          keywords: search.keywords,
          expiresAt: new Date(Date.now() + rules.itemTtlDays * 24 * 3_600_000),
          images: {
            create: (data.images ?? []).slice(0, rules.maxImagesPerItem).map((image, index) => ({
              url: image.url,
              width: image.width ?? null,
              height: image.height ?? null,
              blurDataUrl: image.blurDataUrl ?? null,
              order: index,
            })),
          },
        },
        select: itemDetailSelect,
      })
    } catch (error) {
      const isUniqueViolation =
        typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
      if (!isUniqueViolation || attempt === 2) throw error
    }
  }
  throw new Error('Không tạo được mã tin. Thử lại sau ít giây.')
}

/* ── Đọc ────────────────────────────────────────────────────── */

/** Tìm tin theo cuid hoặc theo publicId ("L001"). */
export async function getItem(idOrPublicId: string): Promise<ItemDetail | null> {
  const byPublicId = /^[LF]\d{3,}$/i.test(idOrPublicId)
  return db.item.findFirst({
    where: byPublicId ? { publicId: idOrPublicId.toUpperCase() } : { id: idOrPublicId },
    select: itemDetailSelect,
  })
}

/** Tăng lượt xem. Cố ý không await ở tầng page để không chặn render. */
export async function bumpViewCount(id: string) {
  await db.item.update({ where: { id }, data: { viewCount: { increment: 1 } } }).catch(() => {})
}

/**
 * Danh sách tin có lọc và phân trang bằng cursor.
 *
 * Vì sao cursor mà không phải offset: với `skip: 2000`, Postgres vẫn phải đọc
 * và bỏ đi 2000 row. Cursor dùng index trên `createdAt` nên chi phí không đổi
 * theo độ sâu trang. Đổi lại, cursor không nhảy thẳng tới "trang 47" được —
 * điều mà giao diện cuộn vô hạn của trang feed không cần.
 */
export async function listItems(filter: ItemFilter) {
  const where: Prisma.ItemWhereInput = {
    status: filter.status ? filter.status : { in: ['ACTIVE', 'MATCHED', 'CLAIMED', 'RETURNED'] },
  }

  if (filter.kind) where.kind = filter.kind
  if (filter.category) where.category = filter.category
  if (filter.color) where.colorTag = filter.color
  if (filter.locationId) where.locationId = filter.locationId
  if (filter.building) where.location = { building: filter.building }

  if (filter.from || filter.to) {
    where.occurredAt = {
      ...(filter.from ? { gte: new Date(filter.from) } : {}),
      ...(filter.to ? { lte: new Date(`${filter.to}T23:59:59`) } : {}),
    }
  }

  if (filter.q) {
    const normalized = toSearchText(filter.q)
    const tokens = normalized.split(' ').filter((t) => t.length >= 2)
    where.OR = [
      { searchText: { contains: normalized } },
      { publicId: { equals: filter.q.toUpperCase() } },
      ...(tokens.length > 0 ? [{ keywords: { hasSome: tokens } }] : []),
    ]
  }

  const take = filter.take
  const rows = await db.item.findMany({
    where,
    select: itemCardSelect,
    orderBy: filter.sort === 'oldest' ? { createdAt: 'asc' } : { createdAt: 'desc' },
    take: take + 1,
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
  })

  const hasMore = rows.length > take
  return {
    items: hasMore ? rows.slice(0, take) : rows,
    nextCursor: hasMore ? rows[take - 1]!.id : null,
  }
}

/** Gợi ý ghép nối đã lưu của một tin, kèm tin đối diện. */
export async function getItemMatches(itemId: string) {
  const rows = await db.matchCandidate.findMany({
    where: {
      OR: [{ lostItemId: itemId }, { foundItemId: itemId }],
      status: { in: ['SUGGESTED', 'CONFIRMED'] },
    },
    include: {
      lostItem: { select: itemCardSelect },
      foundItem: { select: itemCardSelect },
    },
    orderBy: [{ status: 'asc' }, { score: 'desc' }],
    take: serverRules.matchMaxSuggestions,
  })

  return rows.map((row) => ({
    id: row.id,
    score: row.score,
    status: row.status,
    // `breakdown` là cột Json nên Prisma trả về kiểu `JsonValue`. Ép về đúng
    // hình dạng mà `scoreMatch` đã ghi vào — đây là một trong số ít chỗ ép kiểu
    // hợp lý, vì cùng một file trong repo vừa ghi vừa đọc nó.
    breakdown: row.breakdown as unknown as MatchScore,
    counterpart: row.lostItemId === itemId ? row.foundItem : row.lostItem,
    isCounterpartFound: row.lostItemId === itemId,
  }))
}

/**
 * Câu hỏi xác minh khi có người nhận là chủ món đồ.
 *
 * Sinh từ chính dữ liệu của tin: hỏi những thứ chỉ chủ thật mới trả lời được,
 * và cố ý **không** hỏi những thứ đã hiện công khai trên trang.
 */
export function buildVerificationQuestions(item: {
  category: Category
  colorTag: ColorTag | null
  brand: string | null
  isSensitive: boolean
}): string[] {
  const questions = [
    'Mô tả một đặc điểm riêng của món đồ mà người khác nhìn qua sẽ không thấy (vết xước, hình dán, chữ viết bên trong…).',
    'Bạn mất món đồ này vào lúc nào và ở đâu?',
  ]

  if (!item.colorTag) questions.push('Món đồ có màu gì?')
  if (!item.brand && (item.category === 'CALCULATOR' || item.category === 'ELECTRONICS')) {
    questions.push('Món đồ thuộc hãng nào, model gì?')
  }
  if (item.category === 'BAG') questions.push('Trong cặp/túi có những gì?')
  if (item.category === 'WALLET' || item.category === 'CARD_ID') {
    questions.push('Trong ví/giấy tờ có tên ai, số thẻ mấy số cuối?')
  }
  if (item.category === 'BOTTLE') questions.push('Bình có nắp kiểu gì, còn nước bên trong không?')

  return questions
}

/* ── Thống kê ───────────────────────────────────────────────── */

export async function getStats() {
  const now = new Date()
  const monthAgo = new Date(now.getTime() - 30 * 24 * 3_600_000)

  const [totalLost, totalFound, returned, activeSearching, thisMonth, avgHours] = await Promise.all(
    [
      db.item.count({ where: { kind: 'LOST' } }),
      db.item.count({ where: { kind: 'FOUND' } }),
      db.item.count({ where: { status: 'RETURNED' } }),
      db.item.count({ where: { status: { in: ['ACTIVE', 'MATCHED'] } } }),
      db.item.count({ where: { createdAt: { gte: monthAgo } } }),
      db.$queryRaw<Array<{ avg: number | null }>>`
      SELECT AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600)::float AS avg
      FROM items
      WHERE "resolvedAt" IS NOT NULL
    `,
    ],
  )

  const total = totalLost + totalFound
  return {
    totalLost,
    totalFound,
    total,
    returned,
    activeSearching,
    thisMonth,
    returnRate: total > 0 ? returned / total : 0,
    averageResolveHours: avgHours[0]?.avg ?? null,
  }
}

/** Số tin theo loại đồ, dùng cho biểu đồ cột ở trang thống kê. */
export async function getCategoryStats() {
  const rows = await db.item.groupBy({
    by: ['category', 'kind'],
    _count: { _all: true },
  })
  return rows.map((r) => ({ category: r.category, kind: r.kind, count: r._count._all }))
}

/** Điểm nóng: nơi mất đồ nhiều nhất. Đây là dữ liệu cho bản đồ nhiệt. */
export async function getHotspots(limit = 12) {
  const rows = await db.item.groupBy({
    by: ['locationId'],
    where: { locationId: { not: null } },
    _count: { _all: true },
    orderBy: { _count: { locationId: 'desc' } },
    take: limit,
  })

  const ids = rows.map((r) => r.locationId!).filter(Boolean)
  if (ids.length === 0) return []

  const locations = await db.location.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      code: true,
      name: true,
      type: true,
      building: true,
      floor: true,
      mapX: true,
      mapY: true,
    },
  })
  const byId = new Map(locations.map((l) => [l.id, l]))

  return rows
    .map((r) => {
      const location = byId.get(r.locationId!)
      return location ? { ...location, count: r._count._all } : null
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
}

/** Số tin theo ngày trong N ngày gần nhất, cho biểu đồ đường. */
export async function getDailyTrend(days = 30) {
  const rows = await db.$queryRaw<Array<{ day: Date; kind: ItemKind; count: bigint }>>`
    SELECT date_trunc('day', "createdAt") AS day, kind, COUNT(*) AS count
    FROM items
    WHERE "createdAt" >= NOW() - (${days}::int * INTERVAL '1 day')
    GROUP BY 1, 2
    ORDER BY 1 ASC
  `
  return rows.map((r) => ({
    day: r.day.toISOString().slice(0, 10),
    kind: r.kind,
    count: Number(r.count),
  }))
}

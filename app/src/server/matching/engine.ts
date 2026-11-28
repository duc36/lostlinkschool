/**
 * src/server/matching/engine.ts
 *
 * Tầng nối giữa database và bộ chấm điểm.
 *
 * Bài toán thực tế: mỗi khi có một tin mới, phải so nó với tất cả tin ở phía
 * bên kia. Nếu trường có 5.000 tin thì so hết là 5.000 phép chấm điểm cho mỗi
 * lần đăng tin — quá nhiều cho một request đồng bộ.
 *
 * Giải pháp là lọc thô trước rồi mới chấm điểm kỹ. Bước lọc thô chạy bằng
 * SQL và index, giữ lại vài chục ứng viên có khả năng nhất:
 *
 *   1. đúng phía bên kia (LOST tìm FOUND và ngược lại)
 *   2. còn hiệu lực (ACTIVE hoặc MATCHED)
 *   3. cùng category, hoặc category gần, hoặc trùng ít nhất một keyword
 *   4. thời gian nằm trong cửa sổ hợp lý
 *
 * Chỉ những tin qua được bốn lưới này mới được đưa vào `scoreMatch`.
 */

import 'server-only'
import { db } from '@/server/db'
import { serverRules } from '@/config/server-rules'
import { keywordList, toSearchText } from '@/lib/text-vi'
import { scoreMatch, type MatchScore, type ScorableItem } from './score'
import type { Category, ItemKind, Prisma } from '@/generated/prisma/client'

/** Cửa sổ thời gian tối đa giữa hai tin để còn được coi là ứng viên. */
const TIME_WINDOW_DAYS = 75
/** Số ứng viên tối đa lấy ra từ bước lọc thô. */
const CANDIDATE_LIMIT = 120

/** Những cặp category coi là "gần" nhau ở bước lọc thô. */
const NEAR_CATEGORY: Partial<Record<Category, Category[]>> = {
  CALCULATOR: ['ELECTRONICS', 'OTHER'],
  ELECTRONICS: ['CALCULATOR', 'JEWELRY', 'OTHER'],
  STATIONERY: ['BOOK', 'OTHER'],
  BOOK: ['STATIONERY', 'BAG', 'OTHER'],
  CLOTHING: ['BAG', 'OTHER'],
  BOTTLE: ['OTHER'],
  BAG: ['CLOTHING', 'BOOK', 'OTHER'],
  KEY: ['CARD_ID', 'OTHER'],
  CARD_ID: ['WALLET', 'KEY', 'OTHER'],
  WALLET: ['CARD_ID', 'OTHER'],
  JEWELRY: ['ELECTRONICS', 'OTHER'],
  SPORTS: ['OTHER'],
  UMBRELLA: ['OTHER'],
  OTHER: [],
}

/** Những trường tối thiểu cần select để chấm điểm. Giữ payload nhỏ. */
const scorableSelect = {
  id: true,
  publicId: true,
  reporterId: true,
  kind: true,
  status: true,
  title: true,
  description: true,
  distinguishingMarks: true,
  category: true,
  colorTag: true,
  brand: true,
  occurredAt: true,
  keywords: true,
  createdAt: true,
  location: {
    select: {
      id: true,
      code: true,
      name: true,
      building: true,
      floor: true,
      mapX: true,
      mapY: true,
    },
  },
} satisfies Prisma.ItemSelect

type ScorableRow = Prisma.ItemGetPayload<{ select: typeof scorableSelect }>

export type MatchSuggestion = {
  lostItemId: string
  foundItemId: string
  counterpart: ScorableRow
  result: MatchScore
}

/**
 * Sinh keyword và searchText cho một tin. Gọi ở mọi chỗ tạo hoặc sửa Item,
 * để cột `searchText` và `keywords` không bao giờ lệch với nội dung thật.
 */
export function buildSearchFields(input: {
  title: string
  description: string
  distinguishingMarks?: string | null
  brand?: string | null
  locationNote?: string | null
}) {
  const text = [
    input.title,
    input.description,
    input.distinguishingMarks,
    input.brand,
    input.locationNote,
  ]
    .filter(Boolean)
    .join(' ')
  return {
    searchText: toSearchText(text),
    keywords: keywordList(text),
  }
}

/** Bước lọc thô: lấy ứng viên từ database bằng index, chưa chấm điểm. */
async function fetchCandidates(item: ScorableRow): Promise<ScorableRow[]> {
  const oppositeKind: ItemKind = item.kind === 'LOST' ? 'FOUND' : 'LOST'
  const windowMs = TIME_WINDOW_DAYS * 24 * 3_600_000

  const categories: Category[] = [item.category, ...(NEAR_CATEGORY[item.category] ?? [])]

  return db.item.findMany({
    where: {
      kind: oppositeKind,
      status: { in: ['ACTIVE', 'MATCHED'] },
      occurredAt: {
        gte: new Date(item.occurredAt.getTime() - windowMs),
        lte: new Date(item.occurredAt.getTime() + windowMs),
      },
      OR: [
        { category: { in: categories } },
        item.keywords.length > 0
          ? { keywords: { hasSome: item.keywords.slice(0, 20) } }
          : { id: '' },
      ],
    },
    select: scorableSelect,
    orderBy: { createdAt: 'desc' },
    take: CANDIDATE_LIMIT,
  })
}

function toScorable(row: ScorableRow): ScorableItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    distinguishingMarks: row.distinguishingMarks,
    category: row.category,
    colorTag: row.colorTag,
    brand: row.brand,
    occurredAt: row.occurredAt,
    keywords: row.keywords,
    location: row.location,
  }
}

/**
 * Tìm gợi ý cho một tin, nhưng chưa ghi gì vào database.
 * Tách riêng để trang xem trước và test dùng lại được.
 */
export async function findSuggestions(itemId: string): Promise<MatchSuggestion[]> {
  const item = await db.item.findUnique({ where: { id: itemId }, select: scorableSelect })
  if (!item) return []

  const candidates = await fetchCandidates(item)
  const self = toScorable(item)

  const scored = candidates.map((candidate) => {
    const other = toScorable(candidate)
    // scoreMatch luôn nhận (lost, found) theo đúng thứ tự đó.
    const result = item.kind === 'LOST' ? scoreMatch(self, other) : scoreMatch(other, self)
    return {
      lostItemId: item.kind === 'LOST' ? item.id : candidate.id,
      foundItemId: item.kind === 'LOST' ? candidate.id : item.id,
      counterpart: candidate,
      result,
    }
  })

  return scored
    .filter((s) => s.result.score >= serverRules.matchMinScore)
    .sort((a, b) => b.result.score - a.result.score)
    .slice(0, serverRules.matchMaxSuggestions)
}

/**
 * Chạy ghép nối cho một tin và ghi kết quả vào bảng `match_candidates`.
 *
 * Trả về danh sách cặp **mới được tạo** — tầng gọi dùng nó để quyết định gửi
 * thông báo cho ai. Cặp đã tồn tại chỉ được cập nhật điểm, không thông báo lại,
 * nếu không mỗi lần chỉnh sửa mô tả người dùng lại nhận một thông báo trùng.
 */
export async function runMatching(itemId: string): Promise<{
  created: Array<{ id: string; lostItemId: string; foundItemId: string }>
  updated: string[]
  suggestions: MatchSuggestion[]
}> {
  const suggestions = await findSuggestions(itemId)
  const created: Array<{ id: string; lostItemId: string; foundItemId: string }> = []
  const updated: string[] = []

  for (const suggestion of suggestions) {
    const existing = await db.matchCandidate.findUnique({
      where: {
        lostItemId_foundItemId: {
          lostItemId: suggestion.lostItemId,
          foundItemId: suggestion.foundItemId,
        },
      },
      select: { id: true, status: true },
    })

    if (!existing) {
      const row = await db.matchCandidate.create({
        data: {
          lostItemId: suggestion.lostItemId,
          foundItemId: suggestion.foundItemId,
          score: suggestion.result.score,
          breakdown: suggestion.result as unknown as Prisma.InputJsonValue,
        },
        select: { id: true },
      })
      created.push({
        id: row.id,
        lostItemId: suggestion.lostItemId,
        foundItemId: suggestion.foundItemId,
      })
      continue
    }

    // Cặp đã bị người dùng bác bỏ thì không hồi sinh nó.
    if (existing.status === 'REJECTED') continue

    await db.matchCandidate.update({
      where: { id: existing.id },
      data: {
        score: suggestion.result.score,
        breakdown: suggestion.result as unknown as Prisma.InputJsonValue,
      },
    })
    updated.push(existing.id)
  }

  // Tin nào có gợi ý thì chuyển trạng thái để giao diện hiện đúng nhãn.
  if (suggestions.length > 0) {
    const ids = new Set<string>()
    for (const s of suggestions) {
      ids.add(s.lostItemId)
      ids.add(s.foundItemId)
    }
    await db.item.updateMany({
      where: { id: { in: [...ids] }, status: 'ACTIVE' },
      data: { status: 'MATCHED' },
    })
  }

  return { created, updated, suggestions }
}

/**
 * Quét lại toàn bộ tin đang hoạt động. Dùng cho nút "Quét lại" ở khu admin và
 * cho cron job hằng đêm.
 *
 * Chạy tuần tự có chủ đích: quét lại là việc nền, không ai chờ nó, và chạy
 * song song hàng trăm query chỉ làm nghẽn connection pool của Postgres.
 */
export async function rescanAll(options: { limit?: number } = {}) {
  const items = await db.item.findMany({
    where: { kind: 'LOST', status: { in: ['ACTIVE', 'MATCHED'] } },
    select: { id: true },
    orderBy: { createdAt: 'desc' },
    take: options.limit ?? 500,
  })

  let created = 0
  let updated = 0
  for (const item of items) {
    const result = await runMatching(item.id)
    created += result.created.length
    updated += result.updated.length
  }

  return { scanned: items.length, created, updated }
}

/**
 * Đánh dấu hết hạn những gợi ý cũ mà không ai đụng tới. Giữ danh sách gợi ý
 * ngắn và có ý nghĩa, thay vì để nó phình ra theo thời gian.
 */
export async function expireStaleMatches(olderThanDays = 45) {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 3_600_000)
  const result = await db.matchCandidate.updateMany({
    where: { status: 'SUGGESTED', createdAt: { lt: cutoff } },
    data: { status: 'EXPIRED' },
  })
  return result.count
}

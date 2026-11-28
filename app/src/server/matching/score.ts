/**
 * src/server/matching/score.ts
 *
 * Bộ chấm điểm ghép nối. File này là hàm thuần: đưa vào hai object mô tả đồ,
 * trả về một điểm 0..1 kèm bảng giải thích. Không chạm database, không async.
 *
 * Vì sao tách khỏi tầng truy vấn: chấm điểm là phần dễ sai nhất và cũng là
 * phần cần test nhiều nhất. Tách ra rồi thì `score.test.ts` chạy trong vài
 * mili giây, không cần dựng Postgres.
 *
 * Điểm cuối là tổng có trọng số của sáu thành phần, mỗi thành phần 0..1:
 *
 *   category  0.22   cùng loại đồ
 *   color     0.13   cùng màu
 *   keyword   0.30   mô tả trùng từ khoá  ← nặng nhất, và cũng khó nhất
 *   location  0.15   vị trí gần nhau
 *   time      0.12   nhặt được sau khi mất, và không quá xa
 *   brand     0.08   cùng hãng hoặc cùng model
 *
 * Khi một thành phần không đủ dữ liệu để chấm (ví dụ cả hai bên đều bỏ trống
 * ô màu), nó không bị tính 0 — trọng số của nó được chia lại cho các thành
 * phần còn lại. Nếu không làm vậy, một tin viết sơ sài sẽ bị phạt hai lần:
 * một lần vì thiếu thông tin, một lần nữa vì điểm bị kéo xuống.
 */

import { MATCH_WEIGHTS } from '@/config/site'
import { coverage, fuzzyCoverage, jaccard, keywordSet, toSearchText } from '@/lib/text-vi'
import type { Category, ColorTag } from '@/generated/prisma/enums'

/** Dữ liệu tối thiểu cần để chấm điểm một tin. */
export type ScorableItem = {
  id: string
  title: string
  description: string
  distinguishingMarks?: string | null
  category: Category
  colorTag?: ColorTag | null
  brand?: string | null
  occurredAt: Date
  keywords?: string[]
  location?: {
    id: string
    building?: string | null
    floor?: number | null
    mapX?: number | null
    mapY?: number | null
  } | null
}

export type ScoreComponent = {
  key: keyof typeof MATCH_WEIGHTS
  /** Điểm thô 0..1 của riêng thành phần này. */
  raw: number
  /** Trọng số đã chuẩn hoá lại sau khi bỏ các thành phần không chấm được. */
  weight: number
  /** raw × weight — phần đóng góp vào điểm cuối. */
  contribution: number
  /** Một câu tiếng Việt giải thích vì sao ra con số đó. */
  reason: string
  /** false khi không đủ dữ liệu; thành phần bị loại khỏi phép tính. */
  applicable: boolean
}

export type MatchScore = {
  score: number
  components: ScoreComponent[]
  /** Ba câu tóm tắt để hiện thẳng lên card gợi ý. */
  highlights: string[]
}

/* ────────────────────────────────────────────────────────────
 * Từng thành phần
 * ──────────────────────────────────────────────────────────── */

function scoreCategory(lost: ScorableItem, found: ScorableItem) {
  if (lost.category === found.category) {
    if (lost.category === 'OTHER') {
      return {
        raw: 0.5,
        applicable: true,
        reason: 'Cả hai đều xếp vào nhóm "Khác" nên chưa nói lên nhiều.',
      }
    }
    return { raw: 1, applicable: true, reason: 'Cùng một loại đồ.' }
  }

  // Vài cặp loại đồ hay bị khai nhầm lẫn nhau: cho điểm một phần thay vì 0.
  const NEAR: Array<[Category, Category]> = [
    ['ELECTRONICS', 'CALCULATOR'],
    ['STATIONERY', 'BOOK'],
    ['BAG', 'CLOTHING'],
    ['CARD_ID', 'WALLET'],
    ['JEWELRY', 'ELECTRONICS'],
  ]
  const isNear = NEAR.some(
    ([a, b]) =>
      (lost.category === a && found.category === b) ||
      (lost.category === b && found.category === a),
  )
  if (isNear) {
    return { raw: 0.45, applicable: true, reason: 'Hai loại đồ này hay bị khai lẫn nhau.' }
  }
  if (lost.category === 'OTHER' || found.category === 'OTHER') {
    return { raw: 0.3, applicable: true, reason: 'Một bên chưa chọn loại đồ cụ thể.' }
  }
  return { raw: 0, applicable: true, reason: 'Khác loại đồ.' }
}

function scoreColor(lost: ScorableItem, found: ScorableItem) {
  if (!lost.colorTag || !found.colorTag) {
    return { raw: 0, applicable: false, reason: 'Một bên không ghi màu.' }
  }
  if (lost.colorTag === found.colorTag) {
    return { raw: 1, applicable: true, reason: 'Cùng màu.' }
  }
  if (lost.colorTag === 'MULTICOLOR' || found.colorTag === 'MULTICOLOR') {
    return { raw: 0.55, applicable: true, reason: 'Một bên ghi nhiều màu.' }
  }

  // Những cặp màu người ta hay gọi lẫn nhau dưới ánh đèn phòng học.
  const CONFUSABLE: Array<[ColorTag, ColorTag]> = [
    ['BLUE', 'PURPLE'],
    ['BLUE', 'GREEN'],
    ['GRAY', 'BLACK'],
    ['GRAY', 'WHITE'],
    ['RED', 'PINK'],
    ['RED', 'ORANGE'],
    ['ORANGE', 'YELLOW'],
    ['BROWN', 'BLACK'],
  ]
  const confusable = CONFUSABLE.some(
    ([a, b]) =>
      (lost.colorTag === a && found.colorTag === b) ||
      (lost.colorTag === b && found.colorTag === a),
  )
  if (confusable) {
    return { raw: 0.4, applicable: true, reason: 'Hai màu này dễ nhìn nhầm nhau.' }
  }
  return { raw: 0, applicable: true, reason: 'Màu khác hẳn nhau.' }
}

/** Gộp mọi trường mô tả của một tin thành một tập token đã mở rộng synonym. */
export function itemKeywords(item: ScorableItem): Set<string> {
  if (item.keywords && item.keywords.length > 0) return new Set(item.keywords)
  const text = [item.title, item.description, item.distinguishingMarks, item.brand]
    .filter(Boolean)
    .join(' ')
  return keywordSet(text)
}

function scoreKeyword(lost: ScorableItem, found: ScorableItem) {
  const a = itemKeywords(lost)
  const b = itemKeywords(found)
  if (a.size === 0 || b.size === 0) {
    return { raw: 0, applicable: false, reason: 'Mô tả quá ngắn để so sánh.' }
  }

  // Ba cách đo, lấy trung bình có trọng số.
  //   coverage: bao nhiêu phần mô tả của người mất xuất hiện ở tin nhặt được
  //   jaccard:  hai mô tả giống nhau đến đâu khi xét cả hai chiều
  //   fuzzy:    tha cho lỗi gõ
  const cov = coverage(a, b)
  const jac = jaccard(a, b)
  const fuz = fuzzyCoverage(a, b)
  const raw = Math.min(1, cov * 0.5 + jac * 0.2 + fuz * 0.3)

  const shared = [...a].filter((t) => b.has(t) && !t.includes(' ')).slice(0, 5)
  const reason =
    shared.length > 0
      ? `Trùng ${shared.length} từ khoá: ${shared.join(', ')}.`
      : 'Không có từ khoá nào trùng nhau.'

  return { raw, applicable: true, reason }
}

/**
 * Điểm vị trí. Ba mức, từ chắc chắn tới suy đoán:
 *   1.0  cùng một phòng
 *   0.7  cùng toà, cùng tầng
 *   0.5  cùng toà, khác tầng — đồ rơi ở cầu thang là chuyện thường
 *   0..0.45 theo khoảng cách trên bản đồ, khi có toạ độ
 */
function scoreLocation(lost: ScorableItem, found: ScorableItem) {
  const a = lost.location
  const b = found.location
  if (!a || !b) {
    return { raw: 0, applicable: false, reason: 'Một bên chưa chọn vị trí.' }
  }
  if (a.id === b.id) {
    return { raw: 1, applicable: true, reason: 'Mất và nhặt được ở cùng một chỗ.' }
  }
  if (a.building && b.building && a.building === b.building) {
    if (a.floor != null && b.floor != null && a.floor === b.floor) {
      return { raw: 0.7, applicable: true, reason: `Cùng toà ${a.building}, cùng tầng ${a.floor}.` }
    }
    return { raw: 0.5, applicable: true, reason: `Cùng toà ${a.building}, khác tầng.` }
  }
  if (a.mapX != null && a.mapY != null && b.mapX != null && b.mapY != null) {
    // Toạ độ lưu theo phần trăm khung bản đồ (0..100), nên khoảng cách tối đa
    // trên đường chéo là khoảng 141.
    const distance = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY)
    const raw = Math.max(0, 0.45 * (1 - distance / 45))
    return {
      raw,
      applicable: true,
      reason:
        raw > 0.1
          ? 'Hai vị trí nằm gần nhau trên bản đồ trường.'
          : 'Hai vị trí cách xa nhau trên bản đồ trường.',
    }
  }
  return { raw: 0.1, applicable: true, reason: 'Hai vị trí khác nhau.' }
}

/**
 * Điểm thời gian. Ràng buộc vật lý: người ta chỉ nhặt được món đồ **sau** khi
 * nó bị đánh rơi. Tin nhặt được ghi thời điểm sớm hơn tin mất thì gần như
 * chắc chắn không phải cùng một món — trừ sai số khai báo vài giờ.
 */
function scoreTime(lost: ScorableItem, found: ScorableItem) {
  const gapHours = (found.occurredAt.getTime() - lost.occurredAt.getTime()) / 3_600_000

  if (gapHours < -24) {
    return {
      raw: 0,
      applicable: true,
      reason: 'Nhặt được trước khi mất hơn một ngày — khó là cùng món.',
    }
  }
  if (gapHours < 0) {
    return {
      raw: 0.35,
      applicable: true,
      reason: 'Giờ khai của hai bên lệch nhau, có thể do nhớ nhầm.',
    }
  }
  if (gapHours <= 6) {
    return { raw: 1, applicable: true, reason: 'Nhặt được ngay trong vài giờ sau khi mất.' }
  }
  if (gapHours <= 48) {
    return { raw: 0.85, applicable: true, reason: 'Nhặt được trong vòng hai ngày sau khi mất.' }
  }
  if (gapHours <= 24 * 14) {
    return { raw: 0.55, applicable: true, reason: 'Cách nhau dưới hai tuần.' }
  }
  if (gapHours <= 24 * 60) {
    return { raw: 0.25, applicable: true, reason: 'Cách nhau khá lâu.' }
  }
  return { raw: 0.05, applicable: true, reason: 'Cách nhau hơn hai tháng.' }
}

function scoreBrand(lost: ScorableItem, found: ScorableItem) {
  const a = lost.brand ? toSearchText(lost.brand) : ''
  const b = found.brand ? toSearchText(found.brand) : ''
  if (!a || !b) {
    return { raw: 0, applicable: false, reason: 'Một bên không ghi hãng.' }
  }
  if (a === b) return { raw: 1, applicable: true, reason: `Cùng hãng: ${lost.brand}.` }
  if (a.includes(b) || b.includes(a)) {
    return { raw: 0.75, applicable: true, reason: 'Tên hãng của một bên chứa tên bên kia.' }
  }
  const overlap = jaccard(new Set(a.split(' ')), new Set(b.split(' ')))
  if (overlap > 0) {
    return { raw: overlap, applicable: true, reason: 'Tên hãng trùng một phần.' }
  }
  return { raw: 0, applicable: true, reason: 'Hãng khác nhau.' }
}

/* ────────────────────────────────────────────────────────────
 * Ghép sáu thành phần lại
 * ──────────────────────────────────────────────────────────── */

/**
 * Chấm điểm một cặp (tin mất, tin nhặt được).
 *
 * Thứ tự tham số có ý nghĩa: `lost` phải là tin LOST và `found` phải là tin
 * FOUND, vì thành phần `time` giả định chiều thời gian đúng như vậy.
 */
export function scoreMatch(lost: ScorableItem, found: ScorableItem): MatchScore {
  const parts: Array<[keyof typeof MATCH_WEIGHTS, ReturnType<typeof scoreCategory>]> = [
    ['category', scoreCategory(lost, found)],
    ['color', scoreColor(lost, found)],
    ['keyword', scoreKeyword(lost, found)],
    ['location', scoreLocation(lost, found)],
    ['time', scoreTime(lost, found)],
    ['brand', scoreBrand(lost, found)],
  ]

  // Chuẩn hoá lại trọng số trên các thành phần chấm được.
  const applicableWeight = parts
    .filter(([, r]) => r.applicable)
    .reduce((sum, [key]) => sum + MATCH_WEIGHTS[key], 0)

  const components: ScoreComponent[] = parts.map(([key, r]) => {
    const weight = r.applicable && applicableWeight > 0 ? MATCH_WEIGHTS[key] / applicableWeight : 0
    return {
      key,
      raw: Number(r.raw.toFixed(4)),
      weight: Number(weight.toFixed(4)),
      contribution: Number((r.raw * weight).toFixed(4)),
      reason: r.reason,
      applicable: r.applicable,
    }
  })

  let score = components.reduce((sum, c) => sum + c.contribution, 0)

  // Hai chốt chặn cứng, đứng ngoài phép cộng có trọng số.
  //
  // Chốt thứ nhất: khác loại đồ hẳn và mô tả cũng không trùng gì thì dù vị trí
  // và thời gian có đẹp đến mấy cũng không nên gợi ý.
  const categoryPart = components.find((c) => c.key === 'category')!
  const keywordPart = components.find((c) => c.key === 'keyword')!
  if (categoryPart.raw === 0 && keywordPart.raw < 0.25) {
    score *= 0.35
  }

  // Chốt thứ hai: nhặt được trước khi mất quá lâu — cắt thẳng.
  const timePart = components.find((c) => c.key === 'time')!
  if (timePart.raw === 0) {
    score *= 0.4
  }

  const highlights = components
    .filter((c) => c.applicable && c.raw >= 0.5)
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map((c) => c.reason)

  return {
    score: Number(Math.min(1, Math.max(0, score)).toFixed(4)),
    components,
    highlights,
  }
}

/** Nhãn tiếng Việt cho một điểm số, dùng trên giao diện. */
export function scoreLabel(score: number): { label: string; tone: 'high' | 'medium' | 'low' } {
  if (score >= 0.75) return { label: 'Rất có thể là món này', tone: 'high' }
  if (score >= 0.55) return { label: 'Khá giống', tone: 'medium' }
  return { label: 'Có vài điểm trùng', tone: 'low' }
}

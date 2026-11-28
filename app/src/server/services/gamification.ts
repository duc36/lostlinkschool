/**
 * src/server/services/gamification.ts — điểm việc tốt, huy hiệu, bảng vàng.
 *
 * Mục tiêu giáo dục của dự án nằm ở đây: làm cho việc trả lại đồ nhặt được
 * trở thành một thứ nhìn thấy được, chứ không chỉ là chuyện tử tế thầm lặng.
 *
 * Nguyên tắc thiết kế điểm: chỉ cộng điểm cho **hành vi đã được xác nhận**,
 * không cộng cho hành vi tự khai. Đăng một tin nhặt được thì được ít điểm;
 * món đồ về đúng tay chủ thì được nhiều. Nếu làm ngược lại, hệ thống sẽ đẻ ra
 * một cuộc thi xem ai đăng nhiều tin nhất.
 */

import 'server-only'
import { db } from '@/server/db'
import { rules } from '@/config/site'
import { notify } from '@/server/notifications/notify'

export type PointReason = keyof typeof rules.points

const REASON_LABEL: Record<PointReason, string> = {
  reportFound: 'Đăng tin nhặt được đồ',
  submitToOffice: 'Nộp đồ nhặt được cho văn phòng',
  itemReturned: 'Đồ đã về đúng tay chủ',
  confirmMatch: 'Xác nhận một gợi ý ghép nối',
}

/** Cộng điểm và ghi lại lý do. Trả về tổng điểm mới của người đó. */
export async function awardPoints(
  userId: string,
  reason: PointReason,
  itemId?: string | null,
): Promise<number> {
  const points = rules.points[reason]

  const [, user] = await db.$transaction([
    db.goodDeed.create({
      data: { userId, itemId: itemId ?? null, points, reason: REASON_LABEL[reason] },
    }),
    db.user.update({
      where: { id: userId },
      data: { points: { increment: points } },
      select: { points: true },
    }),
  ])

  await checkBadges(userId)
  return user.points
}

/**
 * Kiểm tra và trao huy hiệu mới.
 *
 * Ba loại chỉ tiêu:
 *   returned_count — số món đồ mình nhặt được đã về tay chủ
 *   found_count    — số tin nhặt được đã đăng
 *   points         — tổng điểm việc tốt
 */
export async function checkBadges(userId: string) {
  const [badges, owned, user, returnedCount, foundCount] = await Promise.all([
    db.badge.findMany(),
    db.userBadge.findMany({ where: { userId }, select: { badgeId: true } }),
    db.user.findUnique({ where: { id: userId }, select: { points: true } }),
    db.item.count({ where: { reporterId: userId, kind: 'FOUND', status: 'RETURNED' } }),
    db.item.count({ where: { reporterId: userId, kind: 'FOUND' } }),
  ])

  if (!user) return []

  const ownedIds = new Set(owned.map((o) => o.badgeId))
  const metrics: Record<string, number> = {
    returned_count: returnedCount,
    found_count: foundCount,
    points: user.points,
  }

  const earned: string[] = []
  for (const badge of badges) {
    if (ownedIds.has(badge.id)) continue
    const value = metrics[badge.metric] ?? 0
    if (value < badge.threshold) continue

    await db.userBadge.create({ data: { userId, badgeId: badge.id } }).catch(() => {})
    earned.push(badge.name)

    await notify({
      userId,
      type: 'BADGE_EARNED',
      title: `Bạn vừa nhận huy hiệu "${badge.name}"`,
      body: badge.description,
      url: '/toi',
    })
  }

  return earned
}

/** Bảng vàng cá nhân. */
export async function getLeaderboard(limit = 20) {
  const users = await db.user.findMany({
    where: { points: { gt: 0 }, isActive: true },
    select: {
      id: true,
      name: true,
      image: true,
      points: true,
      class: { select: { name: true } },
      badges: { select: { badge: { select: { code: true, name: true, icon: true, tier: true } } } },
      _count: { select: { reportedItems: { where: { kind: 'FOUND' } } } },
    },
    orderBy: [{ points: 'desc' }, { createdAt: 'asc' }],
    take: limit,
  })

  return users.map((user, index) => ({
    rank: index + 1,
    id: user.id,
    name: user.name ?? 'Ẩn danh',
    image: user.image,
    points: user.points,
    className: user.class?.name ?? null,
    foundCount: user._count.reportedItems,
    badges: user.badges.map((b) => b.badge),
  }))
}

/**
 * Bảng vàng theo lớp: tổng điểm của mọi thành viên trong lớp.
 * Đây là con số nhà trường dùng để tính vào thi đua tuần.
 */
export async function getClassLeaderboard(limit = 15) {
  const rows = await db.schoolClass.findMany({
    select: {
      id: true,
      name: true,
      grade: true,
      members: { select: { points: true } },
      _count: { select: { members: true } },
    },
  })

  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      grade: row.grade,
      memberCount: row._count.members,
      totalPoints: row.members.reduce((sum, m) => sum + m.points, 0),
    }))
    .filter((row) => row.totalPoints > 0)
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, limit)
    .map((row, index) => ({ ...row, rank: index + 1 }))
}

/** Lịch sử việc tốt của một người, hiện ở trang cá nhân. */
export async function getGoodDeeds(userId: string, limit = 30) {
  return db.goodDeed.findMany({
    where: { userId },
    include: { item: { select: { id: true, publicId: true, title: true, kind: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}

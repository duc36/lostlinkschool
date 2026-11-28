/**
 * src/server/services/claims.ts — luồng nhận lại đồ.
 *
 * Đây là phần nhạy cảm nhất của hệ thống: nó quyết định món đồ về tay ai.
 * Vì vậy nó không tự động. Máy chỉ gợi ý và ghi lại; người quyết định là
 * giám thị, và mọi bước đều để lại dấu vết.
 *
 * Máy trạng thái:
 *
 *   PENDING ──(giám thị mở ra xem)──▶ VERIFYING
 *      │                                 │
 *      │                       ┌─────────┴─────────┐
 *      │                       ▼                   ▼
 *      │                   APPROVED             REJECTED
 *      │                       │
 *      │              (nhập đúng mã 6 số)
 *      │                       ▼
 *      └──(người nhận huỷ)──▶ CANCELLED    HANDED_OVER
 *
 * Chỉ HANDED_OVER mới làm Item chuyển sang RETURNED và mới cộng điểm.
 */

import 'server-only'
import { db } from '@/server/db'
import { newHandoverCode } from '@/lib/ids'
import { notify, notifyMany, staffUserIds } from '@/server/notifications/notify'
import { awardPoints } from './gamification'
import { audit } from './audit'
import type { ClaimStatus } from '@/generated/prisma/enums'

export class ClaimError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ClaimError'
  }
}

/** Những chuyển trạng thái được phép. Mọi bước khác bị chặn. */
const ALLOWED_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  PENDING: ['VERIFYING', 'APPROVED', 'REJECTED', 'CANCELLED'],
  VERIFYING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['HANDED_OVER', 'CANCELLED'],
  REJECTED: [],
  HANDED_OVER: [],
  CANCELLED: [],
}

function assertTransition(from: ClaimStatus, to: ClaimStatus) {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new ClaimError(`Không thể chuyển yêu cầu từ trạng thái ${from} sang ${to}.`)
  }
}

/** Tạo yêu cầu nhận đồ. */
export async function createClaim(input: {
  itemId: string
  claimantId: string
  message?: string | null
  answers: Array<{ question: string; answer: string }>
  evidenceUrls?: string[]
}) {
  const item = await db.item.findUnique({
    where: { id: input.itemId },
    select: { id: true, publicId: true, title: true, kind: true, status: true, reporterId: true },
  })
  if (!item) throw new ClaimError('Không tìm thấy tin này.')
  if (item.kind !== 'FOUND') throw new ClaimError('Chỉ gửi yêu cầu nhận với tin nhặt được.')
  if (item.status === 'RETURNED') throw new ClaimError('Món đồ này đã được trả cho chủ.')
  if (item.reporterId === input.claimantId) {
    throw new ClaimError('Bạn là người đăng tin này nên không cần gửi yêu cầu nhận.')
  }

  const existing = await db.claim.findFirst({
    where: {
      itemId: input.itemId,
      claimantId: input.claimantId,
      status: { in: ['PENDING', 'VERIFYING', 'APPROVED'] },
    },
    select: { id: true },
  })
  if (existing) throw new ClaimError('Bạn đã gửi yêu cầu cho món đồ này và nó đang được xử lý.')

  const claim = await db.claim.create({
    data: {
      itemId: input.itemId,
      claimantId: input.claimantId,
      message: input.message || null,
      answers: input.answers,
      evidenceUrls: input.evidenceUrls ?? [],
    },
    select: { id: true, itemId: true },
  })

  await db.item.update({ where: { id: item.id }, data: { status: 'CLAIMED' } })

  const claimant = await db.user.findUnique({
    where: { id: input.claimantId },
    select: { name: true, class: { select: { name: true } } },
  })

  await notifyMany(await staffUserIds(), {
    type: 'CLAIM_REQUESTED',
    title: 'Có yêu cầu nhận lại đồ mới',
    body: `${claimant?.name ?? 'Một học sinh'}${
      claimant?.class ? ` (${claimant.class.name})` : ''
    } cho rằng "${item.title}" (${item.publicId}) là của mình.`,
    url: `/admin/claims/${claim.id}`,
  })

  if (item.reporterId) {
    await notify({
      userId: item.reporterId,
      type: 'CLAIM_REQUESTED',
      title: 'Có người nhận là chủ món đồ bạn nhặt được',
      body: `Giám thị sẽ xác minh trước khi bàn giao "${item.title}".`,
      url: `/tin/${item.publicId}`,
    })
  }

  await audit({
    actorId: input.claimantId,
    action: 'claim.create',
    entity: 'Claim',
    entityId: claim.id,
    after: { itemId: item.id, itemPublicId: item.publicId },
  })

  return claim
}

/** Giám thị mở yêu cầu ra xem: PENDING -> VERIFYING. */
export async function startVerifying(claimId: string, staffId: string) {
  const claim = await db.claim.findUnique({ where: { id: claimId }, select: { status: true } })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  if (claim.status !== 'PENDING') return
  assertTransition(claim.status, 'VERIFYING')
  await db.claim.update({
    where: { id: claimId },
    data: { status: 'VERIFYING', reviewedById: staffId },
  })
}

/**
 * Duyệt yêu cầu. Sinh mã bàn giao 6 số và gửi cho người nhận.
 *
 * Mã này là bước xác minh cuối: người nhận đọc mã cho giám thị, giám thị gõ
 * vào hệ thống. Không có mã thì không có bàn giao, kể cả khi đã duyệt — nhờ
 * vậy một người đứng cạnh nghe lỏm tên món đồ cũng không nhận thay được.
 */
export async function approveClaim(claimId: string, staffId: string) {
  const claim = await db.claim.findUnique({
    where: { id: claimId },
    select: {
      id: true,
      status: true,
      claimantId: true,
      item: { select: { id: true, publicId: true, title: true, storageState: true } },
    },
  })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  assertTransition(claim.status, 'APPROVED')

  const code = newHandoverCode()

  await db.$transaction([
    db.claim.update({
      where: { id: claimId },
      data: {
        status: 'APPROVED',
        handoverCode: code,
        reviewedById: staffId,
        reviewedAt: new Date(),
      },
    }),
    // Mọi yêu cầu khác cho cùng món đồ bị từ chối: một món đồ chỉ có một chủ.
    db.claim.updateMany({
      where: {
        itemId: claim.item.id,
        id: { not: claimId },
        status: { in: ['PENDING', 'VERIFYING'] },
      },
      data: {
        status: 'REJECTED',
        rejectionReason: 'Một yêu cầu khác đã được duyệt cho món đồ này.',
        reviewedById: staffId,
        reviewedAt: new Date(),
      },
    }),
  ])

  await notify({
    userId: claim.claimantId,
    type: 'CLAIM_APPROVED',
    title: 'Yêu cầu nhận đồ của bạn đã được duyệt',
    body: `Đọc mã ${code} cho giám thị để nhận "${claim.item.title}". Mã chỉ dùng được một lần.`,
    url: `/toi/yeu-cau/${claimId}`,
    external: true,
  })

  await audit({
    actorId: staffId,
    action: 'claim.approve',
    entity: 'Claim',
    entityId: claimId,
    after: { itemPublicId: claim.item.publicId },
  })

  return { code }
}

export async function rejectClaim(claimId: string, staffId: string, reason: string) {
  const claim = await db.claim.findUnique({
    where: { id: claimId },
    select: {
      id: true,
      status: true,
      claimantId: true,
      itemId: true,
      item: { select: { title: true } },
    },
  })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  assertTransition(claim.status, 'REJECTED')

  await db.claim.update({
    where: { id: claimId },
    data: {
      status: 'REJECTED',
      rejectionReason: reason || 'Thông tin xác minh chưa khớp.',
      reviewedById: staffId,
      reviewedAt: new Date(),
    },
  })

  // Không còn yêu cầu nào đang chờ thì đưa món đồ về lại danh sách đang tìm.
  const remaining = await db.claim.count({
    where: { itemId: claim.itemId, status: { in: ['PENDING', 'VERIFYING', 'APPROVED'] } },
  })
  if (remaining === 0) {
    await db.item.update({ where: { id: claim.itemId }, data: { status: 'ACTIVE' } })
  }

  await notify({
    userId: claim.claimantId,
    type: 'CLAIM_REJECTED',
    title: 'Yêu cầu nhận đồ chưa được duyệt',
    body:
      reason || 'Thông tin xác minh chưa khớp với món đồ. Bạn có thể liên hệ giám thị để bổ sung.',
    url: `/toi/yeu-cau/${claimId}`,
    external: true,
  })

  await audit({
    actorId: staffId,
    action: 'claim.reject',
    entity: 'Claim',
    entityId: claimId,
    after: { reason },
  })
}

/**
 * Bàn giao thật: giám thị nhập mã người nhận đọc. Đây là bước duy nhất làm
 * Item chuyển sang RETURNED và cộng điểm cho người nhặt được.
 */
export async function handOver(claimId: string, staffId: string, code: string) {
  const claim = await db.claim.findUnique({
    where: { id: claimId },
    select: {
      id: true,
      status: true,
      handoverCode: true,
      claimantId: true,
      item: { select: { id: true, publicId: true, title: true, reporterId: true } },
    },
  })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  assertTransition(claim.status, 'HANDED_OVER')
  if (!claim.handoverCode || claim.handoverCode !== code) {
    throw new ClaimError('Mã bàn giao không đúng. Yêu cầu người nhận đọc lại mã trong thông báo.')
  }

  const now = new Date()

  await db.$transaction([
    db.claim.update({
      where: { id: claimId },
      data: { status: 'HANDED_OVER', handedOverAt: now, reviewedById: staffId },
    }),
    db.item.update({
      where: { id: claim.item.id },
      data: {
        status: 'RETURNED',
        storageState: 'RETURNED',
        resolvedAt: now,
        returnedToId: claim.claimantId,
      },
    }),
    // Tin báo mất tương ứng, nếu đã được xác nhận ghép nối, cũng đóng luôn.
    db.item.updateMany({
      where: {
        kind: 'LOST',
        status: { in: ['ACTIVE', 'MATCHED', 'CLAIMED'] },
        matchesAsLost: { some: { foundItemId: claim.item.id, status: 'CONFIRMED' } },
      },
      data: { status: 'RETURNED', resolvedAt: now, returnedToId: claim.claimantId },
    }),
  ])

  if (claim.item.reporterId) {
    await awardPoints(claim.item.reporterId, 'itemReturned', claim.item.id)
    await notify({
      userId: claim.item.reporterId,
      type: 'ITEM_RETURNED',
      title: 'Món đồ bạn nhặt được đã về đúng tay chủ',
      body: `"${claim.item.title}" đã được bàn giao. Cảm ơn bạn — bạn vừa được cộng điểm việc tốt.`,
      url: `/tin/${claim.item.publicId}`,
      external: true,
    })
  }

  await notify({
    userId: claim.claimantId,
    type: 'CLAIM_HANDED_OVER',
    title: 'Bạn đã nhận lại đồ',
    body: `"${claim.item.title}" đã được bàn giao cho bạn.`,
    url: `/tin/${claim.item.publicId}`,
  })

  await audit({
    actorId: staffId,
    action: 'claim.handover',
    entity: 'Claim',
    entityId: claimId,
    after: { itemPublicId: claim.item.publicId, claimantId: claim.claimantId },
  })
}

/** Người gửi tự huỷ yêu cầu của mình. */
export async function cancelClaim(claimId: string, userId: string) {
  const claim = await db.claim.findUnique({
    where: { id: claimId },
    select: { id: true, status: true, claimantId: true, itemId: true },
  })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  if (claim.claimantId !== userId) throw new ClaimError('Đây không phải yêu cầu của bạn.')
  assertTransition(claim.status, 'CANCELLED')

  await db.claim.update({ where: { id: claimId }, data: { status: 'CANCELLED' } })

  const remaining = await db.claim.count({
    where: { itemId: claim.itemId, status: { in: ['PENDING', 'VERIFYING', 'APPROVED'] } },
  })
  if (remaining === 0) {
    await db.item.update({ where: { id: claim.itemId }, data: { status: 'ACTIVE' } })
  }
}

/** Danh sách yêu cầu cho khu admin. */
export async function listClaims(options: {
  status?: ClaimStatus
  take?: number
  cursor?: string
}) {
  const take = Math.min(options.take ?? 30, 100)
  const rows = await db.claim.findMany({
    where: options.status ? { status: options.status } : {},
    include: {
      claimant: {
        select: { id: true, name: true, image: true, class: { select: { name: true } } },
      },
      reviewedBy: { select: { id: true, name: true } },
      item: {
        select: {
          id: true,
          publicId: true,
          title: true,
          kind: true,
          status: true,
          images: { select: { url: true }, take: 1, orderBy: { order: 'asc' } },
        },
      },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: take + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  })

  const hasMore = rows.length > take
  return {
    items: hasMore ? rows.slice(0, take) : rows,
    nextCursor: hasMore ? rows[take - 1]!.id : null,
  }
}

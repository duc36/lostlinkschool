/**
 * src/server/services/audit.ts — nhật ký thao tác.
 *
 * Mọi hành động làm thay đổi trạng thái quan trọng đều để lại một dòng ở đây:
 * ai làm, làm gì, trên bản ghi nào, trước và sau ra sao.
 *
 * Vì sao cần: hệ thống này giữ đồ của người khác. Khi có tranh chấp — "em nộp
 * cái máy tính rồi mà sao giờ không thấy" — thứ trả lời được câu hỏi đó không
 * phải trí nhớ của ai, mà là một dòng log có dấu thời gian.
 */

import 'server-only'
import { headers } from 'next/headers'
import { db } from '@/server/db'
import type { Prisma } from '@/generated/prisma/client'

export type AuditAction =
  | 'item.create'
  | 'item.update'
  | 'item.delete'
  | 'item.status'
  | 'match.confirm'
  | 'match.reject'
  | 'match.rescan'
  | 'claim.create'
  | 'claim.approve'
  | 'claim.reject'
  | 'claim.handover'
  | 'user.role'
  | 'user.signup'
  | 'location.create'
  | 'location.update'
  | 'qr.generate'
  | 'qr.scan'

/**
 * Lấy IP và user-agent từ header của request hiện tại.
 * Trên Vercel, IP thật nằm ở `x-forwarded-for`, phần tử đầu tiên.
 */
async function requestContext() {
  try {
    const h = await headers()
    const forwarded = h.get('x-forwarded-for')
    return {
      ip: forwarded?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? null,
      userAgent: h.get('user-agent')?.slice(0, 300) ?? null,
    }
  } catch {
    // Gọi ngoài ngữ cảnh request (ví dụ từ script seed).
    return { ip: null, userAgent: null }
  }
}

export async function audit(input: {
  actorId?: string | null
  action: AuditAction
  entity: string
  entityId?: string | null
  before?: Prisma.InputJsonValue
  after?: Prisma.InputJsonValue
}) {
  const context = await requestContext()
  try {
    await db.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        before: input.before,
        after: input.after,
        ip: context.ip,
        userAgent: context.userAgent,
      },
    })
  } catch (error) {
    // Ghi log hỏng không được làm hỏng nghiệp vụ.
    console.error('[audit] ghi thất bại:', error)
  }
}

/** Đọc nhật ký cho trang admin, phân trang bằng cursor. */
export async function listAuditLogs(options: {
  entity?: string
  entityId?: string
  actorId?: string
  cursor?: string
  take?: number
}) {
  const take = Math.min(options.take ?? 50, 200)
  const rows = await db.auditLog.findMany({
    where: {
      entity: options.entity,
      entityId: options.entityId,
      actorId: options.actorId,
    },
    include: { actor: { select: { id: true, name: true, email: true, role: true } } },
    orderBy: { createdAt: 'desc' },
    take: take + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  })

  const hasMore = rows.length > take
  return {
    items: hasMore ? rows.slice(0, take) : rows,
    nextCursor: hasMore ? rows[take - 1]!.id : null,
  }
}

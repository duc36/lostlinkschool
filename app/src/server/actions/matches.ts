'use server'

/**
 * src/server/actions/matches.ts — xác nhận hoặc bác bỏ một gợi ý ghép nối.
 *
 * Máy gợi ý, người quyết định. Mỗi lần người dùng bấm "Đúng rồi" hay
 * "Không phải", hệ thống ghi lại quyết định đó — vừa để đóng luồng nghiệp vụ,
 * vừa để sau này đo xem bộ chấm điểm đang đúng bao nhiêu phần trăm.
 */

import { revalidatePath } from 'next/cache'
import { db } from '@/server/db'
import { formDataToObject, matchDecisionSchema, zodFieldErrors } from '@/lib/validation'
import { rescanAll } from '@/server/matching/engine'
import { notify } from '@/server/notifications/notify'
import { awardPoints } from '@/server/services/gamification'
import { audit } from '@/server/services/audit'
import { AuthError, hasRole, requireStaff, requireUser } from '@/server/session'
import { fail, succeed, type ActionState } from './types'

export async function decideMatchAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let user
  try {
    user = await requireUser()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = matchDecisionSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Dữ liệu không hợp lệ.', zodFieldErrors(parsed.error))

  const match = await db.matchCandidate.findUnique({
    where: { id: parsed.data.matchId },
    include: {
      lostItem: { select: { id: true, publicId: true, title: true, reporterId: true } },
      foundItem: { select: { id: true, publicId: true, title: true, reporterId: true } },
    },
  })
  if (!match) return fail('Không tìm thấy gợi ý này.')

  // Chỉ hai người trong cuộc, hoặc giám thị, mới được quyết định.
  const isParticipant =
    match.lostItem.reporterId === user.id || match.foundItem.reporterId === user.id
  if (!isParticipant && !hasRole(user, 'SUPERVISOR')) {
    return fail('Chỉ người đăng một trong hai tin, hoặc giám thị, mới xác nhận được gợi ý này.')
  }

  if (match.status !== 'SUGGESTED') {
    return fail('Gợi ý này đã được xử lý rồi.')
  }

  const confirmed = parsed.data.decision === 'CONFIRM'

  await db.matchCandidate.update({
    where: { id: match.id },
    data: {
      status: confirmed ? 'CONFIRMED' : 'REJECTED',
      decidedById: user.id,
      decidedAt: new Date(),
    },
  })

  if (confirmed) {
    await awardPoints(user.id, 'confirmMatch', match.foundItem.id)

    const otherReporterId =
      match.lostItem.reporterId === user.id ? match.foundItem.reporterId : match.lostItem.reporterId
    if (otherReporterId) {
      await notify({
        userId: otherReporterId,
        type: 'MATCH_CONFIRMED',
        title: 'Một gợi ý ghép nối vừa được xác nhận',
        body: `"${match.lostItem.title}" và "${match.foundItem.title}" được xác nhận là cùng một món đồ. Bước tiếp theo là hẹn nhận đồ.`,
        url: `/tin/${match.foundItem.publicId}`,
        external: true,
      })
    }
  } else {
    // Không còn gợi ý nào thì trả tin về trạng thái đang tìm.
    for (const itemId of [match.lostItemId, match.foundItemId]) {
      const remaining = await db.matchCandidate.count({
        where: {
          OR: [{ lostItemId: itemId }, { foundItemId: itemId }],
          status: { in: ['SUGGESTED', 'CONFIRMED'] },
        },
      })
      if (remaining === 0) {
        await db.item.updateMany({
          where: { id: itemId, status: 'MATCHED' },
          data: { status: 'ACTIVE' },
        })
      }
    }
  }

  await audit({
    actorId: user.id,
    action: confirmed ? 'match.confirm' : 'match.reject',
    entity: 'MatchCandidate',
    entityId: match.id,
    after: { score: match.score, lost: match.lostItem.publicId, found: match.foundItem.publicId },
  })

  revalidatePath(`/tin/${match.lostItem.publicId}`)
  revalidatePath(`/tin/${match.foundItem.publicId}`)
  revalidatePath('/admin/matches')

  return succeed(
    confirmed
      ? 'Đã xác nhận. Hai tin được nối với nhau, bước tiếp theo là hẹn nhận đồ.'
      : 'Đã bỏ gợi ý này. Hệ thống sẽ không đề xuất lại cặp này nữa.',
  )
}

/** Quét lại toàn bộ. Chạy khi vừa chỉnh trọng số hoặc vừa nhập dữ liệu cũ. */
export async function rescanAction(): Promise<ActionState<{ scanned: number; created: number }>> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const result = await rescanAll({ limit: 400 })
  await audit({
    actorId: staff.id,
    action: 'match.rescan',
    entity: 'MatchCandidate',
    after: result,
  })

  revalidatePath('/admin/matches')
  return succeed(
    `Đã quét ${result.scanned} tin, tạo mới ${result.created} gợi ý và cập nhật ${result.updated}.`,
    { scanned: result.scanned, created: result.created },
  )
}

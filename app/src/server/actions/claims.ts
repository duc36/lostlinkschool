'use server'

/**
 * src/server/actions/claims.ts — Server Action cho luồng nhận lại đồ.
 *
 * Mọi hàm ở đây chỉ làm ba việc: kiểm tra quyền, gọi service, rồi revalidate
 * đường dẫn bị ảnh hưởng. Nghiệp vụ nằm hết ở `services/claims.ts`.
 */

import { revalidatePath } from 'next/cache'
import { db } from '@/server/db'
import { rules } from '@/config/site'
import { enforceRateLimit, RateLimitError } from '@/lib/rate-limit'
import {
  claimDecisionSchema,
  claimSchema,
  formDataToObject,
  handoverSchema,
  zodFieldErrors,
} from '@/lib/validation'
import {
  approveClaim,
  cancelClaim,
  ClaimError,
  createClaim,
  handOver,
  rejectClaim,
  startVerifying,
} from '@/server/services/claims'
import { AuthError, requireStaff, requireUser } from '@/server/session'
import { fail, succeed, type ActionState } from './types'

/**
 * Gửi yêu cầu nhận lại đồ.
 *
 * Câu trả lời xác minh đến từ form dưới dạng nhiều field cùng tên
 * `answer[]` kèm `question[]` song song. Ghép lại theo chỉ số.
 */
export async function createClaimAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ claimId: string }>> {
  let user
  try {
    user = await requireUser()
    await enforceRateLimit('createClaim', `u:${user.id}`, rules.rateLimit.createClaim)
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }

  const questions = formData.getAll('question[]').map(String)
  const answers = formData.getAll('answer[]').map(String)
  const raw = formDataToObject(formData)

  const parsed = claimSchema.safeParse({
    itemId: raw.itemId,
    message: raw.message,
    evidenceUrls: [],
    answers: questions.map((question, index) => ({
      question,
      answer: answers[index] ?? '',
    })),
  })

  if (!parsed.success) {
    return fail('Bạn cần trả lời đủ các câu xác minh.', zodFieldErrors(parsed.error))
  }

  try {
    const claim = await createClaim({
      itemId: parsed.data.itemId,
      claimantId: user.id,
      message: parsed.data.message,
      answers: parsed.data.answers,
      evidenceUrls: parsed.data.evidenceUrls,
    })

    const item = await db.item.findUnique({
      where: { id: parsed.data.itemId },
      select: { publicId: true },
    })
    if (item) revalidatePath(`/tin/${item.publicId}`)
    revalidatePath('/toi')
    revalidatePath('/admin/claims')

    return succeed(
      'Đã gửi yêu cầu. Giám thị sẽ xác minh và báo lại cho bạn qua thông báo trên hệ thống.',
      { claimId: claim.id },
    )
  } catch (error) {
    if (error instanceof ClaimError) return fail(error.message)
    throw error
  }
}

/** Giám thị mở yêu cầu ra xem. */
export async function startVerifyingAction(claimId: string): Promise<ActionState> {
  try {
    const staff = await requireStaff()
    await startVerifying(claimId, staff.id)
    revalidatePath(`/admin/claims/${claimId}`)
    revalidatePath('/admin/claims')
    return succeed('Đã nhận xử lý yêu cầu này.')
  } catch (error) {
    if (error instanceof AuthError || error instanceof ClaimError) return fail(error.message)
    throw error
  }
}

/** Duyệt hoặc từ chối yêu cầu. */
export async function decideClaimAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ code?: string }>> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = claimDecisionSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Dữ liệu không hợp lệ.', zodFieldErrors(parsed.error))

  try {
    if (parsed.data.decision === 'APPROVE') {
      const { code } = await approveClaim(parsed.data.claimId, staff.id)
      revalidatePath(`/admin/claims/${parsed.data.claimId}`)
      revalidatePath('/admin/claims')
      return succeed(
        `Đã duyệt. Mã bàn giao là ${code}. Yêu cầu học sinh đọc mã này khi tới nhận đồ.`,
        { code },
      )
    }

    await rejectClaim(parsed.data.claimId, staff.id, parsed.data.reason || '')
    revalidatePath(`/admin/claims/${parsed.data.claimId}`)
    revalidatePath('/admin/claims')
    return succeed('Đã từ chối yêu cầu và báo lại cho học sinh.')
  } catch (error) {
    if (error instanceof ClaimError) return fail(error.message)
    throw error
  }
}

/** Bàn giao: giám thị nhập mã 6 số. */
export async function handOverAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = handoverSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Mã bàn giao không hợp lệ.', zodFieldErrors(parsed.error))

  try {
    await handOver(parsed.data.claimId, staff.id, parsed.data.code)
    revalidatePath(`/admin/claims/${parsed.data.claimId}`)
    revalidatePath('/admin/claims')
    revalidatePath('/tin')
    revalidatePath('/thong-ke')
    revalidatePath('/bang-vang')
    return succeed('Đã bàn giao. Món đồ được đánh dấu là đã trả về đúng chủ.')
  } catch (error) {
    if (error instanceof ClaimError) return fail(error.message)
    throw error
  }
}

/** Người gửi tự huỷ yêu cầu. */
export async function cancelClaimAction(claimId: string): Promise<ActionState> {
  try {
    const user = await requireUser()
    await cancelClaim(claimId, user.id)
    revalidatePath('/toi')
    return succeed('Đã huỷ yêu cầu.')
  } catch (error) {
    if (error instanceof AuthError || error instanceof ClaimError) return fail(error.message)
    throw error
  }
}

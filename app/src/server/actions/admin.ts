'use server'

/**
 * src/server/actions/admin.ts — thao tác của giám thị và quản trị.
 *
 * Mọi hàm ở đây đều mở đầu bằng `requireStaff()` hoặc `requireRole('ADMIN')`.
 * Không có ngoại lệ, kể cả những hàm "chỉ đọc thôi mà" — vì một hàm chỉ đọc
 * hôm nay có thể thành hàm ghi sau ba tháng, và người sửa nó sẽ không nhớ
 * kiểm tra lại quyền.
 */

import { revalidatePath } from 'next/cache'
import { db } from '@/server/db'
import {
  formDataToObject,
  locationSchema,
  qrGenerateSchema,
  surveySchema,
  userRoleSchema,
  zodFieldErrors,
} from '@/lib/validation'
import { generateQrCodes } from '@/server/services/qr'
import { audit } from '@/server/services/audit'
import { AuthError, requireRole, requireStaff } from '@/server/session'
import { fail, succeed, type ActionState } from './types'

/** Thêm hoặc sửa một vị trí. */
export async function saveLocationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ id: string }>> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const raw = formDataToObject(formData)
  const parsed = locationSchema.safeParse({
    ...raw,
    isActive: raw.isActive === 'on' || raw.isActive === 'true',
  })
  if (!parsed.success) return fail('Kiểm tra lại thông tin vị trí.', zodFieldErrors(parsed.error))

  const { id, ...data } = parsed.data
  const payload = {
    code: data.code,
    name: data.name,
    type: data.type,
    building: data.building || null,
    floor: data.floor ?? null,
    description: data.description || null,
    mapX: data.mapX ?? null,
    mapY: data.mapY ?? null,
    isActive: data.isActive,
  }

  try {
    const location = id
      ? await db.location.update({ where: { id }, data: payload, select: { id: true } })
      : await db.location.create({ data: payload, select: { id: true } })

    await audit({
      actorId: staff.id,
      action: id ? 'location.update' : 'location.create',
      entity: 'Location',
      entityId: location.id,
      after: payload,
    })

    revalidatePath('/admin/locations')
    revalidatePath('/ban-do')
    return succeed(id ? 'Đã cập nhật vị trí.' : 'Đã thêm vị trí mới.', { id: location.id })
  } catch (error) {
    const isDuplicate =
      typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
    if (isDuplicate) {
      return fail('Mã vị trí này đã tồn tại.', { code: 'Mã đã được dùng cho vị trí khác.' })
    }
    throw error
  }
}

/** Sinh mã QR cho một loạt vị trí. */
export async function generateQrAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ created: number; reused: number }>> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = qrGenerateSchema.safeParse({
    locationIds: formData.getAll('locationIds').map(String),
    label: formData.get('label') ?? '',
  })
  if (!parsed.success) return fail('Chọn ít nhất một vị trí.', zodFieldErrors(parsed.error))

  const result = await generateQrCodes(parsed.data.locationIds, staff.id, parsed.data.label)

  revalidatePath('/admin/qr')
  return succeed(
    `Đã tạo ${result.created.length} mã mới${
      result.reused.length > 0 ? `, dùng lại ${result.reused.length} mã đã có` : ''
    }.`,
    { created: result.created.length, reused: result.reused.length },
  )
}

/** Đổi role của một người. Chỉ ADMIN. */
export async function setUserRoleAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let admin
  try {
    admin = await requireRole('ADMIN')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = userRoleSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Dữ liệu không hợp lệ.', zodFieldErrors(parsed.error))

  if (parsed.data.userId === admin.id) {
    return fail('Bạn không tự đổi quyền của chính mình được. Nhờ một quản trị khác làm giúp.')
  }

  const before = await db.user.findUnique({
    where: { id: parsed.data.userId },
    select: { role: true, name: true },
  })
  if (!before) return fail('Không tìm thấy người dùng.')

  await db.user.update({ where: { id: parsed.data.userId }, data: { role: parsed.data.role } })

  await audit({
    actorId: admin.id,
    action: 'user.role',
    entity: 'User',
    entityId: parsed.data.userId,
    before: { role: before.role },
    after: { role: parsed.data.role },
  })

  revalidatePath('/admin/users')
  return succeed(`Đã đổi quyền của ${before.name ?? 'người dùng'} thành ${parsed.data.role}.`)
}

/** Khoá hoặc mở khoá tài khoản. */
export async function toggleUserActiveAction(userId: string): Promise<ActionState> {
  let admin
  try {
    admin = await requireRole('ADMIN')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }
  if (userId === admin.id) return fail('Bạn không khoá được tài khoản của chính mình.')

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isActive: true, name: true },
  })
  if (!user) return fail('Không tìm thấy người dùng.')

  await db.user.update({ where: { id: userId }, data: { isActive: !user.isActive } })
  revalidatePath('/admin/users')
  return succeed(user.isActive ? `Đã khoá tài khoản ${user.name}.` : `Đã mở khoá ${user.name}.`)
}

/** Gửi phiếu khảo sát. Ai cũng gửi được, không cần đăng nhập. */
export async function submitSurveyAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = surveySchema.safeParse({
    ...formDataToObject(formData),
    lostCategories: formData.getAll('lostCategories').map(String),
    lostLocations: formData.getAll('lostLocations').map(String),
  })
  if (!parsed.success) return fail('Kiểm tra lại phiếu khảo sát.', zodFieldErrors(parsed.error))

  await db.surveyResponse.create({
    data: {
      respondentClass: parsed.data.respondentClass.toUpperCase(),
      grade: parsed.data.grade,
      lostCount: parsed.data.lostCount,
      lostCategories: parsed.data.lostCategories,
      lostLocations: parsed.data.lostLocations,
      recoveredCount: parsed.data.recoveredCount,
      comment: parsed.data.comment || null,
    },
  })

  revalidatePath('/admin/survey')
  return succeed('Cảm ơn bạn đã trả lời khảo sát.')
}

'use server'

/**
 * src/server/actions/items.ts — Server Action cho việc đăng và sửa tin.
 *
 * "use server" ở đầu file biến mọi hàm export trong file thành một endpoint
 * HTTP mà Next.js tự sinh ra. Client gọi hàm như gọi hàm thường; bên dưới nó
 * là một POST request. Vì vậy mọi hàm ở đây phải coi tham số đầu vào là dữ
 * liệu từ Internet: validate lại, kiểm tra quyền lại, không tin gì cả.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { rules } from '@/config/site'
import { enforceRateLimit, RateLimitError } from '@/lib/rate-limit'
import { formDataToObject, itemSchema, zodFieldErrors } from '@/lib/validation'
import { createItemRecord, itemDetailSelect } from '@/server/services/items'
import { saveImages } from '@/server/services/upload'
import { runMatching } from '@/server/matching/engine'
import { notify } from '@/server/notifications/notify'
import { awardPoints } from '@/server/services/gamification'
import { audit } from '@/server/services/audit'
import {
  AuthError,
  canEditItem,
  getCurrentUser,
  hasRole,
  requireRole,
  requireStaff,
  requireUser,
} from '@/server/session'
import { fail, succeed, type ActionState } from './types'
import { scoreLabel } from '@/server/matching/score'
import { headers } from 'next/headers'

/** Khoá dùng cho rate limit: userId khi đã đăng nhập, IP khi chưa. */
async function identity(userId?: string | null): Promise<string> {
  if (userId) return `u:${userId}`
  const h = await headers()
  return `ip:${h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'}`
}

/**
 * Đăng tin mới (cả báo mất lẫn báo nhặt được).
 *
 * Chữ ký `(prevState, formData)` là chữ ký mà `useActionState` yêu cầu.
 * Tham số đầu là state của lần chạy trước — ở đây không dùng, nhưng vẫn phải
 * khai báo đúng vị trí.
 */
export async function createItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ publicId: string; matchCount: number }>> {
  const user = await getCurrentUser()

  try {
    await enforceRateLimit('createItem', await identity(user?.id), rules.rateLimit.createItem)
  } catch (error) {
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }

  // Ảnh đi riêng vì FormData giữ chúng dưới dạng File, không phải chuỗi.
  const files = formData.getAll('images').filter((f): f is File => f instanceof File)
  let uploaded: Awaited<ReturnType<typeof saveImages>> = []

  if (files.some((file) => file.size > 0)) {
    try {
      await enforceRateLimit('upload', await identity(user?.id), rules.rateLimit.upload)
      uploaded = await saveImages(files)
    } catch (error) {
      if (error instanceof RateLimitError) return fail(error.message)
      return fail(error instanceof Error ? error.message : 'Không tải được ảnh lên.')
    }
  }

  const imageUrls = uploaded.map((image) => image.url)
  const raw = { ...formDataToObject(formData), imageUrls }
  const parsed = itemSchema.safeParse(raw)
  if (!parsed.success) {
    return fail('Vui lòng kiểm tra lại các ô được đánh dấu.', zodFieldErrors(parsed.error))
  }

  const input = parsed.data

  const location = await db.location.findUnique({
    where: { id: input.locationId },
    select: { id: true, isActive: true },
  })
  if (!location?.isActive) {
    return fail('Vị trí này không còn dùng được. Chọn lại giúp mình.', {
      locationId: 'Chọn một vị trí trong danh sách.',
    })
  }

  const item = await createItemRecord({
    kind: input.kind,
    title: input.title,
    description: input.description,
    distinguishingMarks: input.distinguishingMarks || null,
    category: input.category,
    colorTag: input.colorTag ?? null,
    brand: input.brand || null,
    approximateValue: input.approximateValue ?? null,
    locationId: input.locationId,
    locationNote: input.locationNote || null,
    occurredAt: input.occurredAt,
    reporterId: user?.id ?? null,
    contactName: input.contactName,
    contactClass: input.contactClass || null,
    contactPhone: input.contactPhone || null,
    contactEmail: input.contactEmail || user?.email || null,
    ...(input.kind === 'FOUND'
      ? {
          storageState: input.storageState,
          holderName: input.holderName || user?.name || null,
          holderContact: input.holderContact || null,
          storageLocationId: input.storageLocationId || null,
          storageNote: input.storageNote || null,
        }
      : {}),
    images: uploaded,
  })

  // Ghép nối chạy ngay tại đây, không đẩy sang job nền: người vừa đăng tin
  // muốn thấy gợi ý ngay ở màn hình kế tiếp, và với quy mô một trường học thì
  // vài chục phép chấm điểm chỉ mất vài chục mili giây.
  const { suggestions, created } = await runMatching(item.id)

  if (user && input.kind === 'FOUND') {
    await awardPoints(
      user.id,
      input.storageState === 'AT_OFFICE' ? 'submitToOffice' : 'reportFound',
      item.id,
    )
  }

  // Bao cho phia ben kia, nhung CHI voi nhung cap vua duoc tao lan dau.
  // Kiem theo tung cap chu khong kiem `created.length > 0`: neu chi kiem tong,
  // mot cap cu nam chung danh sach voi mot cap moi cung bi gui thong bao lai.
  const createdPairs = new Set(created.map((pair) => `${pair.lostItemId}:${pair.foundItemId}`))

  for (const suggestion of suggestions) {
    if (!createdPairs.has(`${suggestion.lostItemId}:${suggestion.foundItemId}`)) continue

    const counterpartReporterId = suggestion.counterpart.reporterId
    if (!counterpartReporterId || counterpartReporterId === user?.id) continue

    await notify({
      userId: counterpartReporterId,
      type: 'MATCH_SUGGESTED',
      title: 'Có thể đây là món đồ bạn đang tìm',
      body: `${scoreLabel(suggestion.result.score).label}: "${item.title}". ${
        suggestion.result.highlights[0] ?? ''
      }`.trim(),
      url: `/tin/${item.publicId}`,
      external: suggestion.result.score >= 0.7,
    })
  }

  await audit({
    actorId: user?.id,
    action: 'item.create',
    entity: 'Item',
    entityId: item.id,
    after: { publicId: item.publicId, kind: item.kind, title: item.title },
  })

  revalidatePath('/tin')
  revalidatePath('/')
  revalidatePath('/thong-ke')

  return succeed(
    suggestions.length > 0
      ? `Đã đăng tin ${item.publicId}. Hệ thống tìm thấy ${suggestions.length} tin có thể khớp.`
      : `Đã đăng tin ${item.publicId}. Hệ thống sẽ báo cho bạn ngay khi có tin khớp.`,
    { publicId: item.publicId, matchCount: suggestions.length },
  )
}

/** Sửa tin. Chỉ chủ tin hoặc giám thị trở lên. */
export async function updateItemAction(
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

  const id = String(formData.get('id') ?? '')
  const item = await db.item.findUnique({
    where: { id },
    select: { id: true, publicId: true, reporterId: true, title: true, description: true },
  })
  if (!item) return fail('Không tìm thấy tin này.')
  if (!canEditItem(user, item)) return fail('Bạn không có quyền sửa tin này.')

  const raw = formDataToObject(formData)
  const patch: Record<string, unknown> = {}
  for (const field of ['title', 'description', 'distinguishingMarks', 'brand', 'locationNote']) {
    if (typeof raw[field] === 'string') patch[field] = raw[field]
  }
  if (typeof raw.category === 'string') patch.category = raw.category
  if (typeof raw.colorTag === 'string' && raw.colorTag) patch.colorTag = raw.colorTag
  if (typeof raw.locationId === 'string' && raw.locationId) patch.locationId = raw.locationId

  const { buildSearchFields } = await import('@/server/matching/engine')
  const search = buildSearchFields({
    title: String(patch.title ?? item.title),
    description: String(patch.description ?? item.description),
    distinguishingMarks: (patch.distinguishingMarks as string) ?? null,
    brand: (patch.brand as string) ?? null,
  })

  await db.item.update({ where: { id }, data: { ...patch, ...search } })
  await runMatching(id)

  await audit({
    actorId: user.id,
    action: 'item.update',
    entity: 'Item',
    entityId: id,
    before: { title: item.title },
    after: patch as Record<string, string>,
  })

  revalidatePath(`/tin/${item.publicId}`)
  revalidatePath('/tin')
  return succeed('Đã lưu thay đổi.')
}

/** Đổi trạng thái tin. Dành cho giám thị: đóng tin, lưu trữ, gỡ tin spam. */
export async function setItemStatusAction(
  itemId: string,
  status: 'ACTIVE' | 'ARCHIVED' | 'REJECTED' | 'RETURNED',
): Promise<ActionState> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const item = await db.item.findUnique({
    where: { id: itemId },
    select: { id: true, publicId: true, status: true },
  })
  if (!item) return fail('Không tìm thấy tin này.')

  await db.item.update({
    where: { id: itemId },
    data: {
      status,
      ...(status === 'RETURNED' ? { resolvedAt: new Date() } : {}),
    },
  })

  await audit({
    actorId: staff.id,
    action: 'item.status',
    entity: 'Item',
    entityId: itemId,
    before: { status: item.status },
    after: { status },
  })

  revalidatePath(`/tin/${item.publicId}`)
  revalidatePath('/admin/items')
  return succeed('Đã cập nhật trạng thái tin.')
}

/**
 * Xoa han mot tin. Chi ADMIN.
 *
 * Xoa la thao tac khong hoan tac duoc, nen no nam o bac quyen cao nhat. Giam
 * thi co the go tin bang `setItemStatusAction(id, 'REJECTED')` — tin bien mat
 * khoi trang cong khai nhung du lieu van con de tra lai.
 */
export async function deleteItemAction(itemId: string): Promise<ActionState> {
  let staff
  try {
    staff = await requireRole('ADMIN')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const item = await db.item.findUnique({
    where: { id: itemId },
    select: { publicId: true, status: true, title: true },
  })
  if (!item) return fail('Không tìm thấy tin này.')
  if (item.status === 'RETURNED') {
    return fail('Tin đã hoàn tất bàn giao thì không xoá được, để giữ lịch sử. Hãy lưu trữ nó.')
  }

  await db.item.delete({ where: { id: itemId } })
  await audit({
    actorId: staff.id,
    action: 'item.delete',
    entity: 'Item',
    entityId: itemId,
    before: { publicId: item.publicId, title: item.title },
  })

  revalidatePath('/tin')
  revalidatePath('/admin/items')
  return succeed(`Đã xoá tin ${item.publicId}.`)
}

/**
 * Xem truoc goi y cua mot tin.
 *
 * Van phai kiem quyen du no "chi doc": ham nhan `itemId` tu client, va neu
 * khong kiem thi bat ky ai cung liet ke duoc goi y cua tin nguoi khac — trong
 * do co tieu de cua nhung tin chua cong khai.
 */
export async function previewMatchesAction(itemId: string) {
  const user = await getCurrentUser()
  if (!user) return { ok: false as const, items: [] }

  const item = await db.item.findUnique({ where: { id: itemId }, select: itemDetailSelect })
  if (!item) return { ok: false as const, items: [] }
  if (item.reporterId !== user.id && !hasRole(user, 'SUPERVISOR')) {
    return { ok: false as const, items: [] }
  }
  const { findSuggestions } = await import('@/server/matching/engine')
  const suggestions = await findSuggestions(itemId)
  return {
    ok: true as const,
    items: suggestions.map((s) => ({
      id: s.counterpart.id,
      publicId: s.counterpart.publicId,
      title: s.counterpart.title,
      score: s.result.score,
      highlights: s.result.highlights,
    })),
  }
}

/** Điều hướng tới trang chi tiết sau khi đăng xong. Gọi từ client. */
export async function goToItem(publicId: string): Promise<never> {
  redirect(`/tin/${publicId}`)
}

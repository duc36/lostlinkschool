/**
 * src/server/session.ts — cổng kiểm tra quyền dùng ở mọi Server Action.
 *
 * Nguyên tắc: **không bao giờ tin dữ liệu từ client**. Mọi Server Action đều
 * bắt đầu bằng một trong các hàm ở đây, chứ không nhận `userId` qua tham số.
 * Nếu nhận qua tham số thì bất kỳ ai cũng gửi được `userId` của người khác.
 */

import 'server-only'
import { auth } from '@/server/auth'
import { ROLE_RANK } from '@/config/taxonomy'
import type { Role } from '@/generated/prisma/enums'

export type SessionUser = {
  id: string
  name: string | null
  email: string | null
  image: string | null
  role: Role
  classId: string | null
  points: number
}

/** Lỗi nghiệp vụ được các Server Action bắt lại và biến thành thông báo. */
export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN' = 'UNAUTHENTICATED',
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

/** Trả về người dùng hiện tại, hoặc null nếu chưa đăng nhập. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth()
  if (!session?.user?.id) return null
  return {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
    image: session.user.image ?? null,
    role: session.user.role,
    classId: session.user.classId,
    points: session.user.points,
  }
}

/** Bắt buộc phải đăng nhập. Ném AuthError nếu không. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new AuthError('Bạn cần đăng nhập để làm việc này.')
  return user
}

/** Bắt buộc có role từ `minimum` trở lên theo thang ROLE_RANK. */
export async function requireRole(minimum: Role): Promise<SessionUser> {
  const user = await requireUser()
  if (ROLE_RANK[user.role] < ROLE_RANK[minimum]) {
    throw new AuthError('Tài khoản của bạn không có quyền làm việc này.', 'FORBIDDEN')
  }
  return user
}

/** Đường tắt hay dùng: giám thị trở lên. */
export function requireStaff() {
  return requireRole('SUPERVISOR')
}

/** Kiểm tra quyền mà không ném lỗi — dùng để ẩn/hiện nút trên giao diện. */
export function hasRole(user: { role: Role } | null | undefined, minimum: Role): boolean {
  if (!user) return false
  return ROLE_RANK[user.role] >= ROLE_RANK[minimum]
}

/**
 * Người này có được sửa tin kia không: chủ tin, hoặc giám thị trở lên.
 */
export function canEditItem(
  user: SessionUser | null,
  item: { reporterId: string | null },
): boolean {
  if (!user) return false
  if (hasRole(user, 'SUPERVISOR')) return true
  return item.reporterId === user.id
}

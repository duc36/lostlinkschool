'use server'

/**
 * src/server/actions/notifications.ts — đọc và đánh dấu thông báo.
 */

import { revalidatePath } from 'next/cache'
import { db } from '@/server/db'
import { AuthError, requireUser } from '@/server/session'
import { fail, succeed, type ActionState } from './types'

export async function markNotificationRead(id: string): Promise<ActionState> {
  try {
    const user = await requireUser()
    await db.notification.updateMany({
      where: { id, userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    })
    revalidatePath('/thong-bao')
    return succeed('')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }
}

export async function markAllNotificationsRead(): Promise<ActionState> {
  try {
    const user = await requireUser()
    const result = await db.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    })
    revalidatePath('/thong-bao')
    return succeed(result.count > 0 ? `Đã đánh dấu ${result.count} thông báo là đã đọc.` : '')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }
}

/** Lấy danh sách thông báo cho panel ở header. */
export async function fetchNotifications(take = 15) {
  const user = await requireUser().catch(() => null)
  if (!user) return { items: [], unreadCount: 0 }

  const [items, unreadCount] = await Promise.all([
    db.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        url: true,
        isRead: true,
        createdAt: true,
      },
    }),
    db.notification.count({ where: { userId: user.id, isRead: false } }),
  ])

  return {
    items: items.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })),
    unreadCount,
  }
}

/** Lưu chatId Telegram để nhận thông báo qua bot. */
export async function linkTelegramAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser()
    const chatId = String(formData.get('chatId') ?? '').trim()
    if (!/^-?\d{5,20}$/.test(chatId)) {
      return fail('Chat ID gồm 5–20 chữ số. Nhắn /start cho bot để lấy mã này.')
    }
    await db.user.update({ where: { id: user.id }, data: { telegramChatId: chatId } })
    revalidatePath('/toi')
    return succeed('Đã nối tài khoản Telegram. Từ giờ bạn nhận được thông báo qua bot.')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }
}

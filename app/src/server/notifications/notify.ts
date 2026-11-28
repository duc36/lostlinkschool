/**
 * src/server/notifications/notify.ts
 *
 * Một cửa duy nhất để gửi thông báo. Tầng nghiệp vụ gọi `notify(...)` và
 * không cần biết có bao nhiêu kênh, kênh nào bật, kênh nào tắt.
 *
 * Thứ tự công việc:
 *   1. ghi vào bảng `notifications` — đây là nguồn sự thật, luôn thành công
 *   2. đẩy qua SSE cho tab đang mở — tức thì
 *   3. gửi email và Telegram — chậm, không chờ, không làm hỏng bước 1
 */

import 'server-only'
import { db } from '@/server/db'
import { publish } from './bus'
import { sendEmail, sendTelegram } from './channels'
import type { NotificationType } from '@/generated/prisma/enums'
import type { Prisma } from '@/generated/prisma/client'

export type NotifyInput = {
  userId: string
  type: NotificationType
  title: string
  body: string
  url?: string | null
  meta?: Prisma.InputJsonValue
  /** Bật để gửi cả email và Telegram. Mặc định chỉ in-app cho đỡ ồn. */
  external?: boolean
}

export async function notify(input: NotifyInput) {
  const notification = await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      url: input.url ?? null,
      meta: input.meta,
    },
    select: { id: true, type: true, title: true, body: true, url: true, createdAt: true },
  })

  const unreadCount = await db.notification.count({
    where: { userId: input.userId, isRead: false },
  })

  publish(input.userId, {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    url: notification.url,
    createdAt: notification.createdAt.toISOString(),
    unreadCount,
  })

  if (input.external) {
    // Không await: kênh ngoài chậm và có thể timeout. Người dùng không phải
    // chờ SMTP để thấy trang phản hồi.
    void deliverExternal(input.userId, notification.id, {
      title: input.title,
      body: input.body,
      url: input.url,
    })
  }

  return notification
}

async function deliverExternal(
  userId: string,
  notificationId: string,
  message: { title: string; body: string; url?: string | null },
) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, telegramChatId: true },
    })
    if (!user) return

    const sent: string[] = ['IN_APP']
    if (user.email && (await sendEmail(user.email, message))) sent.push('EMAIL')
    if (user.telegramChatId && (await sendTelegram(user.telegramChatId, message)))
      sent.push('TELEGRAM')

    await db.notification.update({
      where: { id: notificationId },
      data: { channelsSent: sent },
    })
  } catch (error) {
    console.error('[notify] kênh ngoài lỗi:', error)
  }
}

/** Gửi cùng một thông báo cho nhiều người. Dùng khi báo cho toàn bộ giám thị. */
export async function notifyMany(userIds: string[], input: Omit<NotifyInput, 'userId'>) {
  const unique = [...new Set(userIds)]
  await Promise.all(unique.map((userId) => notify({ ...input, userId })))
}

/** Danh sách id của toàn bộ giám thị và quản trị đang hoạt động. */
export async function staffUserIds(): Promise<string[]> {
  const rows = await db.user.findMany({
    where: { role: { in: ['SUPERVISOR', 'ADMIN'] }, isActive: true },
    select: { id: true },
  })
  return rows.map((r) => r.id)
}

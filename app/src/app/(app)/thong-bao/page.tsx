/**
 * src/app/(app)/thong-bao/page.tsx — toàn bộ thông báo.
 *
 * Panel ở header chỉ hiện 15 thông báo mới nhất. Trang này hiện tất cả, có
 * phân trang, và là nơi người dùng đọc lại thứ họ lỡ bỏ qua.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Bell } from 'lucide-react'
import { db } from '@/server/db'
import { requireUser } from '@/server/session'
import { formatDateTime, formatRelative } from '@/lib/format'
import { Card, Container, EmptyState, SectionHeading } from '@/components/ui/primitives'
import { MarkAllReadButton } from '@/components/layout/mark-all-read-button'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Thông báo', robots: { index: false } }

export default async function NotificationsPage() {
  const session = await requireUser().catch(() => null)
  if (!session) redirect('/dang-nhap?callbackUrl=/thong-bao')

  const [notifications, unread] = await Promise.all([
    db.notification.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    db.notification.count({ where: { userId: session.id, isRead: false } }),
  ])

  return (
    <Container size="default" className="py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          level={1}
          eyebrow="Thông báo"
          title="Mọi thứ hệ thống đã báo cho bạn"
          description={
            unread > 0 ? `Bạn có ${unread} thông báo chưa đọc.` : 'Bạn đã đọc hết thông báo.'
          }
        />
        {unread > 0 && <MarkAllReadButton />}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell />}
          title="Chưa có thông báo nào"
          description="Khi hệ thống tìm thấy tin khớp với đồ của bạn, hoặc khi giám thị duyệt yêu cầu nhận đồ, thông báo sẽ hiện ở đây."
          className="mt-10"
        />
      ) : (
        <Card className="mt-8 divide-y divide-[var(--border)] overflow-hidden">
          {notifications.map((notification) => {
            const body = (
              <div className="flex items-start gap-3.5 px-5 py-4">
                {!notification.isRead && (
                  <span className="bg-brand-400 mt-2 size-2 shrink-0 rounded-full" />
                )}
                <div className={cn('min-w-0 flex-1', notification.isRead && 'pl-5')}>
                  <p className="text-sm font-medium">{notification.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
                    {notification.body}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--fg-subtle)]">
                    {formatRelative(notification.createdAt)} ·{' '}
                    {formatDateTime(notification.createdAt)}
                  </p>
                </div>
              </div>
            )

            return notification.url ? (
              <Link
                key={notification.id}
                href={notification.url}
                className={cn(
                  'block transition-colors hover:bg-[var(--card-hover)]',
                  !notification.isRead && 'bg-brand-500/5',
                )}
              >
                {body}
              </Link>
            ) : (
              <div key={notification.id} className={cn(!notification.isRead && 'bg-brand-500/5')}>
                {body}
              </div>
            )
          })}
        </Card>
      )}
    </Container>
  )
}

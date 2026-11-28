'use client'

/**
 * src/components/layout/notification-bell.tsx — chuông thông báo realtime.
 *
 * Kết nối SSE (Server-Sent Events) tới `/api/notifications/stream`. Trình duyệt
 * có sẵn `EventSource` để làm việc này, không cần thư viện.
 *
 * Ba việc `EventSource` lo hộ mà nếu tự viết bằng `fetch` sẽ phải tự làm:
 * tự kết nối lại khi rớt mạng, cắt đúng ranh giới từng message, và dừng khi
 * tab bị đóng.
 *
 * Có thêm một vòng poll 60 giây làm lưới an toàn: khi ứng dụng chạy trên nhiều
 * instance, thông báo phát ở instance khác sẽ không tới qua SSE, nhưng vẫn tới
 * chậm hơn một phút qua vòng poll này.
 */

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { DropdownMenu } from 'radix-ui'
import { Bell, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/server/actions/notifications'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

type Item = {
  id: string
  type: string
  title: string
  body: string
  url: string | null
  isRead: boolean
  createdAt: string
}

export function NotificationBell() {
  const [items, setItems] = useState<Item[]>([])
  const [unread, setUnread] = useState(0)
  const [pulse, setPulse] = useState(false)

  const load = useCallback(async () => {
    const data = await fetchNotifications()
    setItems(data.items)
    setUnread(data.unreadCount)
  }, [])

  useEffect(() => {
    // Nạp danh sách lần đầu. `load` gọi setState, và quy tắc
    // `set-state-in-effect` cảnh báo mọi trường hợp như vậy — nhưng đây đúng là
    // công dụng của effect: lấy dữ liệu từ một hệ thống bên ngoài React khi
    // component xuất hiện. Không có cách nào tính sẵn nó trong lúc render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()

    const source = new EventSource('/api/notifications/stream')

    source.addEventListener('notification', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as {
        id: string
        title: string
        body: string
        url?: string | null
        createdAt: string
        unreadCount: number
      }
      setUnread(payload.unreadCount)
      setItems((prev) => [
        { ...payload, url: payload.url ?? null, type: 'SYSTEM', isRead: false },
        ...prev.filter((i) => i.id !== payload.id),
      ])
      setPulse(true)
      setTimeout(() => setPulse(false), 1600)
      toast(payload.title, {
        description: payload.body,
        action: payload.url
          ? {
              label: 'Xem',
              onClick: () => {
                window.location.href = payload.url!
              },
            }
          : undefined,
      })
    })

    // EventSource tự kết nối lại; ta chỉ cần không làm gì ở đây để nó tự lo.
    source.onerror = () => {}

    const interval = setInterval(load, 60_000)
    return () => {
      source.close()
      clearInterval(interval)
    }
  }, [load])

  async function handleOpen(item: Item) {
    if (!item.isRead) {
      setUnread((n) => Math.max(0, n - 1))
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)))
      await markNotificationRead(item.id)
    }
  }

  async function handleMarkAll() {
    setUnread(0)
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })))
    await markAllNotificationsRead()
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="relative flex size-10 items-center justify-center rounded-xl text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
          aria-label={unread > 0 ? `${unread} thông báo chưa đọc` : 'Thông báo'}
        >
          <motion.span
            animate={pulse ? { rotate: [0, -14, 12, -8, 6, 0] } : {}}
            transition={{ duration: 0.7 }}
          >
            <Bell className="size-4.5" />
          </motion.span>
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute top-1.5 right-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-[var(--bg)]"
              >
                {unread > 9 ? '9+' : unread}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="glass z-60 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl shadow-[var(--shadow-lift)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <p className="text-sm font-semibold">Thông báo</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-brand-400 flex items-center gap-1 text-xs hover:underline"
              >
                <CheckCheck className="size-3.5" />
                Đánh dấu đã đọc hết
              </button>
            )}
          </div>

          <div className="no-scrollbar max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-[var(--fg-muted)]">
                Chưa có thông báo nào. Khi hệ thống tìm thấy tin khớp với đồ của bạn, nó sẽ báo ở
                đây.
              </p>
            ) : (
              items.map((item) => (
                <DropdownMenu.Item key={item.id} asChild>
                  <Link
                    href={item.url ?? '/thong-bao'}
                    onClick={() => handleOpen(item)}
                    className={cn(
                      'block cursor-pointer border-b border-[var(--border)] px-4 py-3 transition-colors outline-none last:border-0',
                      'hover:bg-[var(--card-hover)] focus:bg-[var(--card-hover)]',
                      !item.isRead && 'bg-brand-500/6',
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {!item.isRead && (
                        <span className="bg-brand-400 mt-1.5 size-2 shrink-0 rounded-full" />
                      )}
                      <div className={cn('min-w-0 flex-1', item.isRead && 'pl-4.5')}>
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                          {item.body}
                        </p>
                        <p className="mt-1 text-[11px] text-[var(--fg-subtle)]">
                          {formatRelative(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  </Link>
                </DropdownMenu.Item>
              ))
            )}
          </div>

          <DropdownMenu.Item asChild>
            <Link
              href="/thong-bao"
              className="text-brand-400 block cursor-pointer border-t border-[var(--border)] px-4 py-3 text-center text-sm outline-none hover:bg-[var(--card-hover)]"
            >
              Xem tất cả thông báo
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

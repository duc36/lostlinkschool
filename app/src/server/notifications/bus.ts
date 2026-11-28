/**
 * src/server/notifications/bus.ts
 *
 * Kênh phát thông báo realtime trong tiến trình.
 *
 * Cách hoạt động: trình duyệt mở một kết nối SSE (Server-Sent Events) tới
 * `/api/notifications/stream` và giữ nó mở. Khi có thông báo mới, tầng nghiệp
 * vụ gọi `publish(userId, payload)`, bus tìm mọi kết nối đang mở của người đó
 * rồi đẩy dữ liệu xuống.
 *
 * Vì sao SSE mà không phải WebSocket: thông báo chỉ đi một chiều từ server
 * xuống client. SSE là HTTP thường, tự động kết nối lại khi rớt mạng, không
 * cần thư viện nào ở cả hai đầu. WebSocket giải quyết bài toán hai chiều —
 * ở đây không có bài toán đó.
 *
 * GIỚI HẠN cần nói rõ: bus nằm trong RAM của một tiến trình. Trên Vercel với
 * nhiều instance, một thông báo phát ở instance A không tới được client đang
 * nối vào instance B. Client vẫn nhận được nhờ cơ chế poll dự phòng ở
 * `useNotifications`, chỉ là chậm hơn vài giây. Muốn realtime thật ở nhiều
 * instance thì thay bus này bằng Redis pub/sub.
 */

import 'server-only'

export type NotificationEvent = {
  id: string
  type: string
  title: string
  body: string
  url?: string | null
  createdAt: string
  unreadCount: number
}

type Subscriber = {
  userId: string
  send: (event: NotificationEvent | { type: 'ping' }) => void
}

const globalForBus = globalThis as unknown as { notificationBus?: Set<Subscriber> }
const subscribers: Set<Subscriber> = globalForBus.notificationBus ?? new Set()
if (process.env.NODE_ENV !== 'production') globalForBus.notificationBus = subscribers

/** Đăng ký một kết nối. Trả về hàm huỷ đăng ký — nhớ gọi khi client ngắt. */
export function subscribe(userId: string, send: Subscriber['send']): () => void {
  const subscriber: Subscriber = { userId, send }
  subscribers.add(subscriber)
  return () => {
    subscribers.delete(subscriber)
  }
}

/** Đẩy một thông báo tới mọi tab đang mở của một người. */
export function publish(userId: string, event: NotificationEvent) {
  for (const subscriber of subscribers) {
    if (subscriber.userId !== userId) continue
    try {
      subscriber.send(event)
    } catch {
      // Kết nối đã chết mà chưa kịp gọi unsubscribe. Bỏ nó ra khỏi tập.
      subscribers.delete(subscriber)
    }
  }
}

/** Số kết nối đang mở — dùng cho trang chẩn đoán của admin. */
export function connectionCount(): number {
  return subscribers.size
}

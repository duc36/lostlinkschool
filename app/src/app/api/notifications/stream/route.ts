/**
 * src/app/api/notifications/stream/route.ts
 *
 * Endpoint SSE (Server-Sent Events). Trình duyệt mở kết nối này một lần rồi
 * giữ mở; server đẩy dữ liệu xuống bất cứ lúc nào có thông báo mới.
 *
 * Định dạng SSE rất đơn giản — chỉ là text theo dòng:
 *
 *     event: notification
 *     data: {"id":"...","title":"..."}
 *     <dòng trống kết thúc một message>
 *
 * Ba header bắt buộc:
 *   Content-Type: text/event-stream   — báo cho trình duyệt đây là SSE
 *   Cache-Control: no-store           — không được cache, đây là dòng chảy liên tục
 *   X-Accel-Buffering: no             — bảo proxy (nginx) đừng gom buffer rồi mới gửi
 *
 * `runtime = 'nodejs'` là bắt buộc: handler này giữ kết nối lâu và chạm vào
 * bus trong bộ nhớ, hai thứ Edge Runtime không làm được.
 */

import { getCurrentUser } from '@/server/session'
import { subscribe, type NotificationEvent } from '@/server/notifications/bus'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Gửi ping mỗi 25 giây để proxy và trình duyệt không tự đóng kết nối rảnh rỗi. */
const HEARTBEAT_MS = 25_000

export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return new Response('Chưa đăng nhập.', { status: 401 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      let closed = false

      function write(chunk: string) {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(chunk))
        } catch {
          closed = true
        }
      }

      // Dòng comment SSE (bắt đầu bằng dấu hai chấm) để mở kết nối ngay lập tức.
      write(': ket noi mo\n\n')
      write('retry: 5000\n\n')

      const unsubscribe = subscribe(user!.id, (event) => {
        if ('type' in event && event.type === 'ping') {
          write(': ping\n\n')
          return
        }
        const payload = event as NotificationEvent
        write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`)
      })

      const heartbeat = setInterval(() => write(': ping\n\n'), HEARTBEAT_MS)

      function cleanup() {
        if (closed) return
        closed = true
        clearInterval(heartbeat)
        unsubscribe()
        try {
          controller.close()
        } catch {
          // Đã đóng từ phía client rồi.
        }
      }

      request.signal.addEventListener('abort', cleanup)
    },
  })

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    },
  })
}

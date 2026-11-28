/**
 * src/lib/rate-limit.ts — giới hạn số lần gọi, bản chạy trong bộ nhớ.
 *
 * Thuật toán: sliding window đơn giản. Mỗi khoá giữ một mảng timestamp; khi
 * có request mới, bỏ các timestamp đã ra ngoài cửa sổ rồi đếm phần còn lại.
 *
 * ĐÁNH ĐỔI cần nói rõ: bộ đếm nằm trong RAM của một tiến trình. Khi deploy
 * lên Vercel với nhiều instance, mỗi instance đếm riêng, nên hạn mức thực tế
 * bằng hạn mức nhân số instance. Với quy mô một trường học thì chấp nhận được,
 * và nó chặn được đúng thứ cần chặn: một người bấm gửi form hai mươi lần.
 *
 * Khi cần chặt hơn, thay `MemoryStore` bằng Redis (Upstash) mà không phải sửa
 * chỗ gọi — interface `RateLimitStore` giữ nguyên.
 */

export type RateLimitResult = {
  ok: boolean
  remaining: number
  /** Thời điểm hạn mức được nạp lại, tính bằng mili giây epoch. */
  resetAt: number
}

export interface RateLimitStore {
  hit(key: string, limit: number, windowMs: number): Promise<RateLimitResult>
}

class MemoryStore implements RateLimitStore {
  private buckets = new Map<string, number[]>()
  private lastSweep = Date.now()

  async hit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now()
    this.sweep(now)

    const timestamps = this.buckets.get(key) ?? []
    const fresh = timestamps.filter((t) => now - t < windowMs)

    if (fresh.length >= limit) {
      this.buckets.set(key, fresh)
      return { ok: false, remaining: 0, resetAt: fresh[0]! + windowMs }
    }

    fresh.push(now)
    this.buckets.set(key, fresh)
    return { ok: true, remaining: limit - fresh.length, resetAt: now + windowMs }
  }

  /** Dọn khoá cũ mỗi 5 phút để Map không phình vô hạn. */
  private sweep(now: number) {
    if (now - this.lastSweep < 5 * 60_000) return
    this.lastSweep = now
    const cutoff = now - 60 * 60_000
    for (const [key, timestamps] of this.buckets) {
      const fresh = timestamps.filter((t) => t > cutoff)
      if (fresh.length === 0) this.buckets.delete(key)
      else this.buckets.set(key, fresh)
    }
  }
}

const globalForRateLimit = globalThis as unknown as { rateLimitStore?: RateLimitStore }
export const rateLimitStore: RateLimitStore = globalForRateLimit.rateLimitStore ?? new MemoryStore()
if (process.env.NODE_ENV !== 'production') globalForRateLimit.rateLimitStore = rateLimitStore

/**
 * Kiểm tra hạn mức cho một hành động.
 *
 * `identity` nên là userId khi đã đăng nhập, và IP khi chưa. Trộn hai loại vào
 * cùng một không gian khoá là cố ý: một người chưa đăng nhập không được mượn
 * hạn mức của người đã đăng nhập và ngược lại.
 */
export async function checkRateLimit(
  action: string,
  identity: string,
  config: { limit: number; windowMs: number },
): Promise<RateLimitResult> {
  return rateLimitStore.hit(`${action}:${identity}`, config.limit, config.windowMs)
}

/** Lỗi ném ra khi vượt hạn mức. Tầng action bắt lại và đổi thành thông báo. */
export class RateLimitError extends Error {
  constructor(readonly resetAt: number) {
    const seconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
    super(
      seconds > 90
        ? `Bạn thao tác hơi nhanh. Thử lại sau khoảng ${Math.ceil(seconds / 60)} phút.`
        : `Bạn thao tác hơi nhanh. Thử lại sau ${seconds} giây.`,
    )
    this.name = 'RateLimitError'
  }
}

/**
 * Rate limit có bị tắt không.
 *
 * Bài toán thật gặp phải khi viết test end-to-end: bộ test đăng nhập hàng chục
 * lần trong vài phút, tất cả từ cùng một địa chỉ IP (`::1`). Hạn mức 8 lần / 15
 * phút — đúng cho người thật — làm mọi test sau lần thứ tám đỏ hết.
 *
 * Có **hai** cách tắt, và cả hai đều nằm sau cùng một điều kiện: `NODE_ENV`
 * khác `'production'`. Điều kiện đó quan trọng hơn cả hai cách cộng lại — nếu
 * ai đó lỡ tay đặt biến môi trường hay gửi header này lên server thật, nó vẫn
 * không có tác dụng nào.
 *
 *   1. Biến môi trường `DISABLE_RATE_LIMIT=1`. Playwright đặt nó cho server mà
 *      nó tự khởi động.
 *   2. Header `x-e2e-no-rate-limit: 1` trên từng request.
 *
 * Cách thứ hai tồn tại vì cách thứ nhất có một lỗ đã cắn thật một lần.
 * `reuseExistingServer` của Playwright dùng luôn server nào đang nghe ở cổng
 * 3000; nếu đó là một `npm run dev` bạn tự mở ở cửa sổ khác, biến môi trường
 * kia không bao giờ tới nơi, và bộ test đỏ với thông báo "không tìm thấy nút
 * Menu tài khoản" — một triệu chứng chẳng gợi gì về nguyên nhân. Đổi cổng
 * không cứu được, vì Next 16 từ chối chạy hai dev server trong cùng thư mục.
 * Dấu hiệu đi theo **request** thì đúng bất kể server do ai khởi động.
 *
 * Bản thân bộ đếm vẫn được test riêng ở `tests/rate-limit.test.ts`, nên tắt nó
 * ở e2e không làm mất phần kiểm tra hành vi này.
 */
async function isDisabled() {
  if (process.env.NODE_ENV === 'production') return false
  if (process.env.DISABLE_RATE_LIMIT === '1') return true

  // `next/headers` chỉ tồn tại bên trong một request của Next. Import động và
  // bọc try/catch để hàm này vẫn gọi được từ test đơn vị chạy trên Node thuần.
  try {
    const { headers } = await import('next/headers')
    return (await headers()).get('x-e2e-no-rate-limit') === '1'
  } catch {
    return false
  }
}

/** Gọi và ném lỗi luôn nếu vượt hạn mức. */
export async function enforceRateLimit(
  action: string,
  identity: string,
  config: { limit: number; windowMs: number },
) {
  if (await isDisabled()) {
    return { ok: true, remaining: config.limit, resetAt: Date.now() + config.windowMs }
  }
  const result = await checkRateLimit(action, identity, config)
  if (!result.ok) throw new RateLimitError(result.resetAt)
  return result
}

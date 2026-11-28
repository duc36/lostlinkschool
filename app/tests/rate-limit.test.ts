/**
 * tests/rate-limit.test.ts — test cho bộ đếm hạn mức.
 *
 * Bộ đếm này bị **tắt** khi chạy test end-to-end (`DISABLE_RATE_LIMIT=1`), vì
 * hàng chục lần đăng nhập trong vài phút từ cùng một IP sẽ chạm hạn mức và làm
 * đỏ mọi test phía sau. Đổi lại, hành vi của nó phải được kiểm ở đây — nếu
 * không, tắt ở e2e đồng nghĩa với không ai kiểm nữa.
 *
 * `vi.useFakeTimers()` cho phép "tua" thời gian mà không phải thật sự chờ 15
 * phút. Đây là lý do bộ đếm nhận `windowMs` qua tham số thay vì đọc thẳng hằng
 * số: tham số hoá làm nó test được.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkRateLimit, enforceRateLimit, RateLimitError } from '@/lib/rate-limit'

const CONFIG = { limit: 3, windowMs: 60_000 }

/** Mỗi test dùng một khoá riêng để không đụng vào bộ đếm của test khác. */
let counter = 0
function freshIdentity() {
  counter += 1
  return `test-identity-${counter}`
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-08-28T09:00:00+07:00'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('checkRateLimit', () => {
  it('cho qua đúng số lần trong hạn mức', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) {
      const result = await checkRateLimit('test', identity, CONFIG)
      expect(result.ok).toBe(true)
    }
  })

  it('chặn từ lần vượt hạn mức trở đi', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('test', identity, CONFIG)

    const blocked = await checkRateLimit('test', identity, CONFIG)
    expect(blocked.ok).toBe(false)
    expect(blocked.remaining).toBe(0)
  })

  it('đếm ngược số lần còn lại', async () => {
    const identity = freshIdentity()
    const first = await checkRateLimit('test', identity, CONFIG)
    const second = await checkRateLimit('test', identity, CONFIG)
    expect(first.remaining).toBe(2)
    expect(second.remaining).toBe(1)
  })

  it('mở lại sau khi cửa sổ thời gian trôi qua', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('test', identity, CONFIG)
    expect((await checkRateLimit('test', identity, CONFIG)).ok).toBe(false)

    // Tua qua đúng cửa sổ. Cửa sổ trượt nên các dấu thời gian cũ rơi ra ngoài.
    vi.advanceTimersByTime(CONFIG.windowMs + 1)

    expect((await checkRateLimit('test', identity, CONFIG)).ok).toBe(true)
  })

  it('đếm riêng cho từng người, không dùng chung một bộ đếm', async () => {
    const a = freshIdentity()
    const b = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('test', a, CONFIG)

    expect((await checkRateLimit('test', a, CONFIG)).ok).toBe(false)
    expect((await checkRateLimit('test', b, CONFIG)).ok).toBe(true)
  })

  it('đếm riêng cho từng hành động', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('hanh-dong-a', identity, CONFIG)

    expect((await checkRateLimit('hanh-dong-a', identity, CONFIG)).ok).toBe(false)
    expect((await checkRateLimit('hanh-dong-b', identity, CONFIG)).ok).toBe(true)
  })
})

describe('enforceRateLimit', () => {
  it('ném RateLimitError khi vượt hạn mức', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await enforceRateLimit('test', identity, CONFIG)

    await expect(enforceRateLimit('test', identity, CONFIG)).rejects.toBeInstanceOf(RateLimitError)
  })

  it('thông báo lỗi nói bằng tiếng Việt và cho biết chờ bao lâu', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await enforceRateLimit('test', identity, CONFIG)

    try {
      await enforceRateLimit('test', identity, CONFIG)
      expect.unreachable('Đáng lẽ phải ném lỗi')
    } catch (error) {
      expect(error).toBeInstanceOf(RateLimitError)
      expect((error as RateLimitError).message).toMatch(/Thử lại sau/)
    }
  })
})

describe('cờ tắt rate limit khi phát triển', () => {
  it('bỏ qua hạn mức khi DISABLE_RATE_LIMIT=1 và không phải production', async () => {
    const identity = freshIdentity()
    vi.stubEnv('DISABLE_RATE_LIMIT', '1')
    vi.stubEnv('NODE_ENV', 'test')

    for (let i = 0; i < CONFIG.limit + 5; i++) {
      const result = await enforceRateLimit('test', identity, CONFIG)
      expect(result.ok).toBe(true)
    }

    vi.unstubAllEnvs()
  })

  it('KHÔNG bỏ qua hạn mức ở production, kể cả khi cờ được bật', async () => {
    const identity = freshIdentity()
    vi.stubEnv('DISABLE_RATE_LIMIT', '1')
    vi.stubEnv('NODE_ENV', 'production')

    for (let i = 0; i < CONFIG.limit; i++) await enforceRateLimit('test', identity, CONFIG)
    await expect(enforceRateLimit('test', identity, CONFIG)).rejects.toBeInstanceOf(RateLimitError)

    vi.unstubAllEnvs()
  })
})

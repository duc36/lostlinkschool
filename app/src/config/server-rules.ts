/**
 * src/config/server-rules.ts — tham số chỉ đọc được ở phía server.
 *
 * Tách khỏi `site.ts` vì file này đọc `process.env` với những biến KHÔNG có
 * tiền tố `NEXT_PUBLIC_`. Một Client Component import nhầm file này sẽ nhận
 * `undefined` ở mọi biến, và lỗi đó không báo gì — nó chỉ âm thầm dùng giá trị
 * mặc định. `import 'server-only'` biến chuyện đó thành lỗi lúc build.
 */

import 'server-only'

export const serverRules = {
  /** Điểm tối thiểu để hệ thống dám gợi ý một cặp ghép nối. */
  matchMinScore: Number(process.env.MATCH_MIN_SCORE ?? 0.42),
  /** Số gợi ý tối đa lưu cho mỗi tin. Nhiều hơn thế chỉ làm người dùng rối. */
  matchMaxSuggestions: Number(process.env.MATCH_MAX_SUGGESTIONS ?? 8),
} as const

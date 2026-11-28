'use client'

/**
 * src/components/item/just-posted-banner.tsx
 *
 * Băng chúc mừng hiện ngay sau khi đăng tin thành công, kèm pháo giấy nhẹ.
 *
 * Vì sao đáng làm: khoảnh khắc ngay sau khi gửi form là lúc người dùng lo nhất
 * — "gửi được chưa, có ai thấy không". Một phản hồi rõ ràng ở đúng lúc đó làm
 * giảm hẳn số người gửi lại tin lần hai vì tưởng lần đầu hỏng.
 *
 * Pháo giấy vẽ bằng div và transform, không dùng thư viện: 40 phần tử chạy
 * trong một giây rồi biến mất, không đáng để thêm một dependency.
 */

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { CheckCircle2, Sparkles, X } from 'lucide-react'

const COLORS = ['#6366f1', '#22d3ee', '#f472b6', '#34d399', '#fbbf24']

export function JustPostedBanner({
  publicId,
  matchCount,
}: {
  publicId: string
  matchCount: number
}) {
  const [visible, setVisible] = useState(true)
  const prefersReduced = useReducedMotion()

  // Tự ẩn sau 12 giây để nó không nằm mãi trên trang.
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 12_000)
    return () => clearTimeout(timer)
  }, [])

  if (!visible) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="relative mb-8 overflow-hidden rounded-2xl border border-emerald-500/30 bg-emerald-500/8 px-5 py-4 sm:px-6"
    >
      {!prefersReduced && <Confetti />}

      <div className="relative flex items-start gap-3.5">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-400" />
        <div className="flex-1">
          <p className="font-semibold">
            Đã đăng tin <span className="font-mono">{publicId}</span>
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
            {matchCount > 0 ? (
              <>
                Hệ thống tìm thấy <strong>{matchCount} tin</strong> có thể là cùng một món. Kéo
                xuống phần &ldquo;gợi ý ghép nối&rdquo; để xem và xác nhận.
              </>
            ) : (
              <>
                Chưa có tin nào khớp lúc này. Hệ thống vẫn quét lại mỗi khi có tin mới, và sẽ báo
                cho bạn ngay khi tìm ra.
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)]"
          aria-label="Đóng thông báo"
        >
          <X className="size-4" />
        </button>
      </div>
    </motion.div>
  )
}

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 40 }, (_, i) => {
        const left = (i * 37) % 100
        const delay = (i % 10) * 0.08
        const color = COLORS[i % COLORS.length]!
        return (
          <motion.span
            key={i}
            className="absolute top-0 size-1.5 rounded-[2px]"
            style={{ left: `${left}%`, background: color }}
            initial={{ y: -20, opacity: 1, rotate: 0 }}
            animate={{ y: 140, opacity: 0, rotate: 420 }}
            transition={{ duration: 1.6, delay, ease: 'easeIn' }}
          />
        )
      })}
      <Sparkles className="absolute top-3 right-14 size-4 text-emerald-300/50" />
    </div>
  )
}

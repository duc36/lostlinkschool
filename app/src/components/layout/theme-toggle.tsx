'use client'

/**
 * src/components/layout/theme-toggle.tsx — nút đổi sáng/tối.
 *
 * Chi tiết bắt buộc: trước khi component "mounted", ta không biết theme thật
 * là gì (nó nằm trong localStorage của trình duyệt, server không đọc được).
 * Render icon dựa trên giá trị chưa biết đó sẽ gây hydration mismatch. Vì vậy
 * lần render đầu ta trả về một ô trống cùng kích thước — không nhảy layout.
 */

import { useTheme } from 'next-themes'
import { AnimatePresence, motion } from 'motion/react'
import { Moon, Sun } from 'lucide-react'
import { useMounted } from '@/hooks/use-mounted'

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()

  if (!mounted) return <div className="size-10" aria-hidden />

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="relative flex size-10 items-center justify-center overflow-hidden rounded-xl text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
      aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'moon' : 'sun'}
          initial={{ y: -18, opacity: 0, rotate: -70 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: 18, opacity: 0, rotate: 70 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="absolute"
        >
          {isDark ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

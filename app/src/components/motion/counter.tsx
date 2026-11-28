'use client'

/**
 * src/components/motion/counter.tsx — số chạy từ 0 lên giá trị thật.
 *
 * Dùng cho các con số trên trang chủ. Con số nhảy lên có tác dụng thật: nó
 * kéo mắt về đúng chỗ ta muốn người đọc nhìn. Nhưng nó chỉ nên chạy **một lần**
 * khi cuộn tới, không lặp lại, và phải xong trong khoảng một giây rưỡi.
 *
 * Chi tiết dễ bỏ sót: chuỗi hiển thị được định dạng theo `vi-VN` (dấu chấm
 * ngăn nghìn). Nếu để `toLocaleString()` không tham số, server và client có thể
 * chọn locale khác nhau và React sẽ báo hydration mismatch.
 */

import { useEffect, useRef, useState } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export function Counter({
  value,
  className,
  duration = 1.4,
  decimals = 0,
  suffix = '',
  prefix = '',
}: {
  value: number
  className?: string
  duration?: number
  decimals?: number
  suffix?: string
  prefix?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const prefersReduced = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    // Người bật "giảm chuyển động" không chạy animation nào cả, nên effect này
    // không có việc gì để làm — giá trị đã được lấy thẳng lúc render bên dưới.
    if (!inView || prefersReduced) return

    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest),
    })
    return () => controls.stop()
  }, [inView, value, duration, prefersReduced])

  // Giá trị hiển thị được tính trong lúc render, không gán bằng setState trong
  // effect. Nhờ vậy bản không-animation hiện đúng số ngay ở lần vẽ đầu tiên,
  // thay vì hiện 0 rồi mới nhảy.
  const shown = prefersReduced || !inView ? (prefersReduced ? value : display) : display

  const formatted = new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(shown)

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

/**
 * Số kiểu đồng hồ cơ: mỗi chữ số là một cột trượt dọc.
 * Nặng hơn `Counter` nên chỉ dùng cho một, hai con số nổi bật nhất trang.
 */
export function OdometerNumber({ value, className }: { value: number; className?: string }) {
  const digits = new Intl.NumberFormat('vi-VN').format(value).split('')

  return (
    <span className={cn('inline-flex tabular-nums', className)} aria-label={String(value)}>
      {digits.map((char, index) => (
        <span
          key={`${index}-${char}`}
          aria-hidden
          className="animate-tick inline-block"
          style={{ animationDelay: `${index * 60}ms` }}
        >
          {char}
        </span>
      ))}
    </span>
  )
}

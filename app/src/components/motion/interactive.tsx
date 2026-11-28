'use client'

/**
 * src/components/motion/interactive.tsx — những thành phần phản ứng với con trỏ.
 *
 * Ba thứ ở đây đều dùng `useMotionValue` + `useSpring` thay vì `useState`.
 * Khác biệt quan trọng: `useState` làm React render lại toàn bộ component ở
 * mỗi lần chuột dịch một pixel — nghĩa là hàng trăm lần render mỗi giây.
 * `useMotionValue` ghi thẳng vào style của phần tử DOM, bỏ qua React hoàn toàn.
 */

import { useRef, type ReactNode } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Nút bị "hút" nhẹ về phía con trỏ khi chuột lại gần.
 * Không dùng cho nút quan trọng trên mobile — ở đó không có con trỏ, và hiệu
 * ứng này biến mất, nên đừng để nó là dấu hiệu duy nhất báo "đây là nút bấm".
 */
export function Magnetic({
  children,
  className,
  strength = 0.32,
}: {
  children: ReactNode
  className?: string
  strength?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const prefersReduced = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 260, damping: 18, mass: 0.5 })
  const springY = useSpring(y, { stiffness: 260, damping: 18, mass: 0.5 })

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength)
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength)
  }

  function reset() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      ref={ref}
      className={cn('inline-block', className)}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {children}
    </motion.div>
  )
}

/**
 * Thẻ nghiêng theo vị trí con trỏ, kèm một vệt sáng chạy theo.
 * Dùng cho card nội dung lớn, không dùng cho danh sách hàng chục thẻ — nghiêng
 * đồng loạt sẽ thành nhiễu chứ không còn là điểm nhấn.
 */
export function TiltCard({
  children,
  className,
  max = 8,
  glare = true,
}: {
  children: ReactNode
  className?: string
  max?: number
  glare?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const prefersReduced = useReducedMotion()

  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)

  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), {
    stiffness: 200,
    damping: 20,
  })
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), {
    stiffness: 200,
    damping: 20,
  })
  const glareX = useTransform(px, (v) => `${v * 100}%`)
  const glareY = useTransform(py, (v) => `${v * 100}%`)

  // Tinh o day, khong tinh trong JSX. Ban dau `useTransform` nay nam ngay trong
  // thuoc tinh `style` cua khoi `{glare && ...}` — tuc la mot hook chi duoc goi
  // khi dieu kien dung. React yeu cau moi hook phai duoc goi dung so lan va
  // dung thu tu o MOI lan render; goi co dieu kien la mot loi that, khong phai
  // chuyen phong cach.
  const glareBackground = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(320px circle at ${gx} ${gy}, oklch(1 0 0 / 0.12), transparent 65%)`,
  )

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    px.set((event.clientX - rect.left) / rect.width)
    py.set((event.clientY - rect.top) / rect.height)
  }

  function reset() {
    px.set(0.5)
    py.set(0.5)
  }

  return (
    <motion.div
      ref={ref}
      className={cn('preserve-3d relative', className)}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {children}
      {glare && !prefersReduced && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glareBackground }}
        />
      )}
    </motion.div>
  )
}

/**
 * Vệt sáng đi theo con trỏ bên trong một thẻ. Nhẹ hơn TiltCard vì không
 * đụng tới transform, nên dùng được cho cả danh sách dài.
 */
export function Spotlight({
  children,
  className,
  size = 380,
}: {
  children: ReactNode
  className?: string
  size?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(-9999)
  const y = useMotionValue(-9999)

  const background = useTransform(
    [x, y],
    ([mx, my]) =>
      `radial-gradient(${size}px circle at ${mx}px ${my}px, oklch(0.62 0.2 272 / 0.16), transparent 72%)`,
  )

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    x.set(event.clientX - rect.left)
    y.set(event.clientY - rect.top)
  }

  return (
    <div
      ref={ref}
      className={cn('group relative', className)}
      onMouseMove={handleMove}
      onMouseLeave={() => {
        x.set(-9999)
        y.set(-9999)
      }}
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      {children}
    </div>
  )
}

'use client'

/**
 * src/components/motion/reveal.tsx
 *
 * Hiện nội dung khi nó cuộn vào tầm mắt.
 *
 * Đây là hiệu ứng dùng nhiều nhất trong cả sản phẩm, nên nó được viết một lần
 * ở đây thay vì chép lại ở từng trang. Ba lựa chọn: hướng đi vào, độ trễ, và
 * khoảng cách dịch chuyển.
 *
 * `whileInView` + `viewport={{ once: true }}` nghĩa là: chạy khi phần tử vào
 * khung nhìn, và chỉ chạy một lần. Không dùng `once: false` cho nội dung dài,
 * vì nội dung nhấp nháy lại mỗi lần cuộn qua sẽ gây mệt mắt.
 */

import { motion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Direction = 'up' | 'down' | 'left' | 'right' | 'scale' | 'blur'

const OFFSET: Record<Direction, { x?: number; y?: number; scale?: number; filter?: string }> = {
  up: { y: 28 },
  down: { y: -28 },
  left: { x: 32 },
  right: { x: -32 },
  scale: { scale: 0.94 },
  blur: { y: 16, filter: 'blur(10px)' },
}

export function Reveal({
  children,
  className,
  direction = 'up',
  delay = 0,
  duration = 0.7,
  once = true,
  amount = 0.25,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  direction?: Direction
  delay?: number
  duration?: number
  once?: boolean
  amount?: number
  as?: 'div' | 'section' | 'li' | 'article' | 'span'
}) {
  const Component = motion[as]
  const from = OFFSET[direction]

  return (
    <Component
      className={className}
      initial={{ opacity: 0, ...from }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once, amount }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </Component>
  )
}

/**
 * Hiện lần lượt từng phần tử con.
 *
 * Cách dùng: bọc danh sách bằng `<Stagger>`, và bọc mỗi phần tử bằng
 * `<StaggerItem>`. Framer Motion truyền variant từ cha xuống con tự động, nên
 * con không cần khai báo `initial`/`animate` nữa.
 */
const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(6px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
}

export function Stagger({
  children,
  className,
  amount = 0.15,
  once = true,
}: {
  children: ReactNode
  className?: string
  amount?: number
  once?: boolean
}) {
  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'li' | 'article'
}) {
  const Component = motion[as]
  return (
    <Component className={className} variants={itemVariants}>
      {children}
    </Component>
  )
}

/**
 * Tách một câu thành từng chữ rồi cho chúng bay vào lần lượt.
 * Chỉ dùng cho tiêu đề lớn — dùng cho đoạn văn dài sẽ khiến người đọc phải
 * chờ mới đọc được, tức là hiệu ứng đang cản trở nội dung.
 */
export function SplitText({
  text,
  className,
  wordClassName,
  delay = 0,
}: {
  text: string
  className?: string
  wordClassName?: string
  delay?: number
}) {
  const words = text.split(' ')

  return (
    <span className={cn('inline-block', className)}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden pb-[0.12em] align-bottom"
        >
          <motion.span
            className={cn('inline-block', wordClassName)}
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.85,
              delay: delay + index * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
            {index < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </span>
  )
}

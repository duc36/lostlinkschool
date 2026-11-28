/**
 * src/components/ui/button.tsx
 *
 * Một component nút duy nhất cho cả sản phẩm, với các biến thể được liệt kê
 * tường minh bằng `cva` (class-variance-authority).
 *
 * Vì sao không để mỗi trang tự viết `className` cho nút của mình: sau ba
 * tháng sẽ có mười một kiểu nút hơi khác nhau, và không ai biết kiểu nào là
 * kiểu đúng. Liệt kê biến thể ở một chỗ khiến câu hỏi "nút này trông thế nào"
 * có đúng một câu trả lời.
 *
 * Đây là Server Component: nó không có state, không có event handler. Chỉ khi
 * nút cần `onClick` thì file gọi nó mới phải là Client Component.
 */

import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  [
    'relative inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'font-medium select-none',
    'transition-[transform,background-color,border-color,box-shadow,color] duration-200',
    'active:scale-[0.975]',
    'disabled:pointer-events-none disabled:opacity-50',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
    '[&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: [
          'text-white shadow-[0_10px_30px_-12px_oklch(0.54_0.22_271/0.9)]',
          'bg-gradient-to-r from-brand-600 via-brand-500 to-aqua-500',
          'hover:shadow-[0_16px_44px_-14px_oklch(0.54_0.22_271/1)] hover:brightness-110',
        ],
        secondary: [
          'glass text-[var(--fg)]',
          'hover:border-[var(--border-strong)] hover:bg-[var(--card-hover)]',
        ],
        outline: [
          'border border-[var(--border-strong)] bg-transparent text-[var(--fg)]',
          'hover:bg-[var(--card-hover)]',
        ],
        ghost:
          'bg-transparent text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)]',
        danger: 'bg-red-500/90 text-white hover:bg-red-500',
        success: 'bg-emerald-500/90 text-white hover:bg-emerald-500',
        link: 'text-brand-400 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 rounded-lg px-3.5 text-sm [&_svg]:size-4',
        md: 'h-11 rounded-xl px-5 text-sm [&_svg]:size-4',
        lg: 'h-13 rounded-2xl px-7 text-base [&_svg]:size-5',
        xl: 'h-15 rounded-2xl px-9 text-lg [&_svg]:size-5',
        icon: 'size-10 rounded-xl [&_svg]:size-4.5',
        'icon-sm': 'size-8 rounded-lg [&_svg]:size-4',
      },
      full: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', full: false },
  },
)

export type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>

export function Button({ className, variant, size, full, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size, full }), className)} {...props} />
}

export { buttonVariants }

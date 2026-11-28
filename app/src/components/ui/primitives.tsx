/**
 * src/components/ui/primitives.tsx — những khối dựng hình cơ bản.
 *
 * Gom vào một file vì chúng ngắn và luôn được dùng cùng nhau. Khi một trong
 * số này dài quá năm mươi dòng, tách nó ra file riêng.
 *
 * Tất cả đều là Server Component. Không có `'use client'` ở đầu file, nghĩa là
 * chúng không gửi một byte JavaScript nào xuống trình duyệt.
 */

import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps, ReactNode } from 'react'
import { cn, initials } from '@/lib/utils'

/* ── Card ───────────────────────────────────────────────────── */

export function Card({
  className,
  glow = false,
  ...props
}: ComponentProps<'div'> & { glow?: boolean }) {
  return (
    <div
      className={cn('glass relative overflow-hidden rounded-2xl', glow && 'border-glow', className)}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1.5 p-5 sm:p-6', className)} {...props} />
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return <h3 className={cn('text-lg font-semibold tracking-tight', className)} {...props} />
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-sm text-[var(--fg-muted)]', className)} {...props} />
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5 pt-0 sm:p-6 sm:pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 border-t border-[var(--border)] p-5 sm:p-6',
        className,
      )}
      {...props}
    />
  )
}

/* ── Badge ──────────────────────────────────────────────────── */

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full font-medium ring-1 ring-inset whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'bg-[var(--card-hover)] text-[var(--fg-muted)] ring-[var(--border-strong)]',
        brand: 'bg-brand-500/15 text-brand-300 ring-brand-500/30',
        aqua: 'bg-aqua-500/15 text-aqua-300 ring-aqua-500/30',
        success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
        warning: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
        danger: 'bg-red-500/15 text-red-300 ring-red-500/30',
      },
      size: {
        sm: 'px-2 py-0.5 text-[11px] [&_svg]:size-3',
        md: 'px-2.5 py-1 text-xs [&_svg]:size-3.5',
        lg: 'px-3 py-1.5 text-sm [&_svg]:size-4',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'md' },
  },
)

export function Badge({
  className,
  tone,
  size,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone, size }), className)} {...props} />
}

/* ── Skeleton ───────────────────────────────────────────────── */

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('skeleton rounded-lg', className)} {...props} />
}

/* ── Avatar ─────────────────────────────────────────────────── */

/**
 * Ảnh đại diện, hoặc chữ cái đầu khi người dùng chưa có ảnh.
 *
 * Phần lấy chữ cái đầu dùng lại `initials()` ở `src/lib/utils.ts` thay vì tự
 * viết. Bản đầu tiên có một bản sao ngay trong file này, và hai bản đã lệch
 * nhau: bản ở đây cho tên một chữ ra một ký tự ("Đức" -> "Đ"), bản kia cho ra
 * hai ("ĐỨ"). Cùng một người, hai avatar khác nhau tuỳ chỗ hiển thị.
 */
export function Avatar({
  name,
  src,
  size = 40,
  className,
}: {
  name?: string | null
  src?: string | null
  size?: number
  className?: string
}) {
  const letters = initials(name)

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        'from-brand-600 to-aqua-500 bg-gradient-to-br font-semibold text-white',
        'ring-1 ring-[var(--border-strong)]',
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ?? ''} className="size-full object-cover" loading="lazy" />
      ) : (
        letters
      )}
    </span>
  )
}

/* ── Trạng thái rỗng ────────────────────────────────────────── */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed',
        'border-[var(--border-strong)] px-6 py-16 text-center',
        className,
      )}
    >
      {icon && (
        <div className="text-brand-400/70 flex size-14 items-center justify-center rounded-2xl bg-[var(--card-hover)] [&_svg]:size-7">
          {icon}
        </div>
      )}
      <div className="space-y-1.5">
        <p className="font-semibold">{title}</p>
        {description && (
          <p className="mx-auto max-w-md text-sm text-[var(--fg-muted)]">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}

/* ── Bố cục ─────────────────────────────────────────────────── */

export function Container({
  className,
  size = 'default',
  ...props
}: ComponentProps<'div'> & { size?: 'narrow' | 'default' | 'wide' | 'full' }) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        size === 'narrow' && 'max-w-3xl',
        size === 'default' && 'max-w-6xl',
        size === 'wide' && 'max-w-[88rem]',
        size === 'full' && 'max-w-none',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Tiêu đề của một khối nội dung.
 *
 * `level` mặc định là 2, nhưng **tiêu đề chính của mỗi trang phải truyền
 * `level={1}`**. Một trang chỉ được có đúng một `<h1>`, và nó phải nói ra trang
 * này là trang gì. Không có `<h1>`, trình đọc màn hình đọc trang ra như một
 * danh sách khối rời rạc, và công cụ tìm kiếm cũng không biết trang nói về gì.
 *
 * Đây là loại lỗi không ai nhìn thấy bằng mắt — bản đầu tiên của bảy trang
 * trong dự án này đều thiếu `<h1>`, và chỉ bị phát hiện khi bộ test e2e tìm
 * phần tử theo vai trò thay vì theo class.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  level = 2,
  className,
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  level?: 1 | 2 | 3
  className?: string
}) {
  const Heading = `h${level}` as 'h1' | 'h2' | 'h3'

  return (
    <div
      className={cn('space-y-3', align === 'center' && 'mx-auto max-w-2xl text-center', className)}
    >
      {eyebrow && (
        <p className="text-aqua-400 text-xs font-semibold tracking-[0.22em] uppercase">{eyebrow}</p>
      )}
      <Heading className="text-2xl font-bold sm:text-3xl lg:text-4xl">{title}</Heading>
      {description && (
        <p className="text-[15px] leading-relaxed text-[var(--fg-muted)]">{description}</p>
      )}
    </div>
  )
}

/** Đường kẻ ngang có chữ ở giữa. */
export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn('border-[var(--border)]', className)} />
  return (
    <div className={cn('flex items-center gap-4', className)}>
      <div className="h-px flex-1 bg-[var(--border)]" />
      <span className="text-xs tracking-wide text-[var(--fg-subtle)] uppercase">{label}</span>
      <div className="h-px flex-1 bg-[var(--border)]" />
    </div>
  )
}

/**
 * Chấm tròn nhấp nháy báo "đang hoạt động".
 *
 * Chú ý: class Tailwind phải viết đầy đủ, không ghép chuỗi. Tailwind quét mã
 * nguồn bằng cách tìm chuỗi ký tự, nên `` `bg-${tone}-500` `` sẽ không được
 * sinh ra và chấm sẽ không có màu.
 */
const DOT_TONES = {
  emerald: ['bg-emerald-400', 'bg-emerald-500'],
  brand: ['bg-brand-400', 'bg-brand-500'],
  amber: ['bg-amber-400', 'bg-amber-500'],
  red: ['bg-red-400', 'bg-red-500'],
} as const

export function LiveDot({
  className,
  tone = 'emerald',
}: {
  className?: string
  tone?: keyof typeof DOT_TONES
}) {
  const [ping, solid] = DOT_TONES[tone]
  return (
    <span className={cn('relative flex size-2', className)}>
      <span
        className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', ping)}
      />
      <span className={cn('relative inline-flex size-2 rounded-full', solid)} />
    </span>
  )
}

/**
 * src/components/ui/field.tsx — ô nhập liệu và nhãn.
 *
 * Ba luật đi kèm mọi ô nhập trong dự án này, và chúng được ép ngay ở component
 * chứ không để người dùng component tự nhớ:
 *
 *   1. Mọi ô đều có `<label>` gắn với nó qua `htmlFor`/`id`. Không có nhãn thì
 *      trình đọc màn hình chỉ đọc được "ô nhập, trống".
 *   2. Lỗi được nối vào ô bằng `aria-describedby`, và ô được đánh dấu
 *      `aria-invalid`. Nhờ vậy người dùng bàn phím nghe được lỗi ngay.
 *   3. Ô bắt buộc hiện dấu sao **và** thuộc tính `required`, không chỉ hiện
 *      dấu sao cho đẹp.
 */

import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const fieldBase = [
  'w-full rounded-xl px-4 text-[15px]',
  'bg-[var(--bg-sunken)]/60 text-[var(--fg)]',
  'border border-[var(--border-strong)]',
  'placeholder:text-[var(--fg-subtle)]',
  'transition-[border-color,box-shadow,background-color] duration-200',
  'hover:border-[var(--fg-subtle)]',
  'focus:border-brand-500 focus:bg-[var(--bg-sunken)] focus:outline-none',
  'focus:ring-4 focus:ring-brand-500/15',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15',
]

export function Label({
  className,
  required,
  children,
  ...props
}: ComponentProps<'label'> & { required?: boolean }) {
  return (
    <label className={cn('flex items-center gap-1 text-sm font-medium', className)} {...props}>
      {children}
      {required && (
        <span className="text-red-400" aria-hidden>
          *
        </span>
      )}
    </label>
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(fieldBase, 'h-12', className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(fieldBase, 'min-h-28 resize-y py-3 leading-relaxed', className)}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select
        className={cn(
          fieldBase,
          'h-12 appearance-none pr-11',
          // Trên iOS, select không kế thừa màu nền nên phải ép màu chữ của option.
          '[&>option]:bg-[var(--bg-elevated)] [&>option]:text-[var(--fg)]',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-[var(--fg-subtle)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M5 7.5 10 12.5 15 7.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

/**
 * Bọc nhãn, ô nhập, gợi ý và lỗi thành một khối.
 *
 * Nhận `children` là một hàm để trẻ con biết id và các thuộc tính aria cần gắn.
 * Cách này dài dòng hơn một chút nhưng loại hẳn được nhóm lỗi "quên nối lỗi
 * vào ô", vốn là lỗi accessibility phổ biến nhất trong form.
 */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  className?: string
  children: (props: {
    id: string
    'aria-invalid': boolean
    'aria-describedby': string | undefined
    required?: boolean
  }) => ReactNode
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
        required,
      })}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-[var(--fg-subtle)]">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-xs text-red-400"
        >
          <svg viewBox="0 0 20 20" className="mt-px size-3.5 shrink-0" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 5a1 1 0 012 0v5a1 1 0 11-2 0V5zm1 9a1.25 1.25 0 100 2.5A1.25 1.25 0 0010 14z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Ô chọn dạng thẻ, dùng thay cho radio khi cần hình ảnh lớn hơn.
 *
 * Bên trong là một `<input type="radio">` thật, chỉ bị ẩn khỏi mắt bằng
 * `sr-only`. Giữ input thật là bắt buộc: nó cho phép di chuyển bằng phím mũi
 * tên trong nhóm, cho phép trình đọc màn hình đọc đúng "đã chọn / chưa chọn",
 * và cho phép form gửi dữ liệu mà không cần một dòng JavaScript nào.
 *
 * `focus-within` là phần bù cho việc ẩn input: khi input vô hình nhận focus,
 * cái thẻ bao quanh nó phải sáng lên. Không có dòng đó, người dùng bàn phím
 * nhấn Tab vào nhóm này và không thấy con trỏ đang ở đâu.
 */
export function OptionCard({
  className,
  checked,
  children,
  ...props
}: ComponentProps<'label'> & { checked?: boolean }) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-all duration-200',
        'hover:border-[var(--fg-subtle)]',
        'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]',
        checked
          ? 'border-brand-500 bg-brand-500/10 ring-brand-500/20 ring-4'
          : 'border-[var(--border-strong)] bg-[var(--bg-sunken)]/40',
        className,
      )}
      {...props}
    >
      {children}
    </label>
  )
}

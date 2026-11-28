'use client'

/**
 * src/components/forms/auth-forms.tsx — form đăng nhập, đăng ký, hoàn tất hồ sơ.
 *
 * Ba form gom vào một file vì chúng dùng chung bố cục và cùng một cách xử lý
 * lỗi. Mỗi form đều là một `<form action={...}>` bọc quanh một Server Action —
 * nghĩa là nó **vẫn gửi được khi JavaScript chưa tải xong**. Trình duyệt gửi
 * form theo cách cổ điển, server xử lý, rồi trả trang mới về.
 *
 * Đây không phải chi tiết lý thuyết. Học sinh vào trang bằng mạng 3G ở sân
 * trường thường bấm nút trước khi JavaScript kịp chạy.
 */

import { useActionState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, LogIn, UserPlus } from 'lucide-react'
import {
  completeOnboardingAction,
  signInAction,
  signInWithGoogle,
  signUpAction,
} from '@/server/actions/auth'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { Field, Input } from '@/components/ui/field'
import { Divider } from '@/components/ui/primitives'

function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <form action={signInWithGoogle.bind(null, callbackUrl)}>
      <button
        type="submit"
        className="glass glass-hover flex h-12 w-full items-center justify-center gap-3 rounded-xl text-sm font-medium"
      >
        {/* Logo Google vẽ bằng SVG inline: không gọi ra ngoài, không tốn thêm
            một request, và hiện ngay cả khi mạng chậm. */}
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.38 12 5.38z"
          />
        </svg>
        Tiếp tục với tài khoản Google
      </button>
    </form>
  )
}

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, idleState)
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/'

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đăng nhập thành công.')
      router.push(callbackUrl)
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  return (
    <div className="space-y-5">
      <GoogleButton callbackUrl={callbackUrl} />
      <Divider label="hoặc dùng email" />

      <form action={formAction} className="space-y-4">
        <Field id="email" label="Email" required error={state.errors?.email}>
          {(props) => (
            <Input
              {...props}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="hs01@lostlink.school"
            />
          )}
        </Field>

        <Field id="password" label="Mật khẩu" required error={state.errors?.password}>
          {(props) => (
            <Input {...props} name="password" type="password" autoComplete="current-password" />
          )}
        </Field>

        {state.message && !state.ok && (
          <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
          Đăng nhập
        </button>
      </form>

      <p className="text-center text-sm text-[var(--fg-muted)]">
        Chưa có tài khoản?{' '}
        <Link href="/dang-ky" className="text-brand-400 font-medium hover:underline">
          Đăng ký
        </Link>
      </p>
    </div>
  )
}

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, idleState)
  const router = useRouter()

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã tạo tài khoản.')
      router.push('/chao-mung')
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  return (
    <div className="space-y-5">
      <GoogleButton callbackUrl="/chao-mung" />
      <Divider label="hoặc dùng email" />

      <form action={formAction} className="space-y-4">
        <Field id="name" label="Họ và tên" required error={state.errors?.name}>
          {(props) => (
            <Input {...props} name="name" autoComplete="name" placeholder="Trần Minh Đức" />
          )}
        </Field>

        <Field
          id="signup-email"
          label="Email"
          required
          error={state.errors?.email}
          hint="Dùng email trường cấp nếu có. Email này nhận thông báo khi có tin khớp."
        >
          {(props) => <Input {...props} name="email" type="email" autoComplete="email" />}
        </Field>

        <Field
          id="className"
          label="Lớp"
          error={state.errors?.className}
          hint="Ví dụ: 12A1. Bỏ trống nếu bạn là giáo viên."
        >
          {(props) => <Input {...props} name="className" placeholder="12A1" maxLength={20} />}
        </Field>

        <Field
          id="password"
          label="Mật khẩu"
          required
          error={state.errors?.password}
          hint="Ít nhất 8 ký tự, có chữ thường và chữ số."
        >
          {(props) => (
            <Input {...props} name="password" type="password" autoComplete="new-password" />
          )}
        </Field>

        <Field
          id="confirmPassword"
          label="Nhập lại mật khẩu"
          required
          error={state.errors?.confirmPassword}
        >
          {(props) => (
            <Input {...props} name="confirmPassword" type="password" autoComplete="new-password" />
          )}
        </Field>

        {state.message && !state.ok && (
          <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          Tạo tài khoản
        </button>
      </form>

      <p className="text-center text-sm text-[var(--fg-muted)]">
        Đã có tài khoản?{' '}
        <Link href="/dang-nhap" className="text-brand-400 font-medium hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  )
}

export function OnboardingForm({
  defaults,
}: {
  defaults: { name: string; className: string; phone: string }
}) {
  const [state, formAction, pending] = useActionState(completeOnboardingAction, idleState)
  const router = useRouter()

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã lưu.')
      router.push('/')
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  return (
    <form action={formAction} className="space-y-4">
      <Field id="name" label="Họ và tên" required error={state.errors?.name}>
        {(props) => (
          <Input {...props} name="name" defaultValue={defaults.name} autoComplete="name" />
        )}
      </Field>

      <Field
        id="className"
        label="Lớp"
        required
        error={state.errors?.className}
        hint="Giám thị dùng lớp để liên hệ với bạn khi tìm thấy đồ."
      >
        {(props) => (
          <Input {...props} name="className" defaultValue={defaults.className} placeholder="12A1" />
        )}
      </Field>

      <Field
        id="phone"
        label="Số điện thoại"
        error={state.errors?.phone}
        hint="Không bắt buộc. Trang công khai chỉ hiện dạng 0912***678."
      >
        {(props) => (
          <Input
            {...props}
            name="phone"
            type="tel"
            inputMode="numeric"
            defaultValue={defaults.phone}
            placeholder="0912345678"
          />
        )}
      </Field>

      {state.message && !state.ok && (
        <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        Xong, bắt đầu dùng
      </button>
    </form>
  )
}

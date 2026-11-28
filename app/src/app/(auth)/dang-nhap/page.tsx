/**
 * src/app/(auth)/dang-nhap/page.tsx
 */

import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/server/session'
import { Card } from '@/components/ui/primitives'
import { SignInForm } from '@/components/forms/auth-forms'

export const metadata: Metadata = { title: 'Đăng nhập', robots: { index: false } }

export default async function SignInPage() {
  // Đã đăng nhập rồi thì không có lý do gì ở lại trang này.
  if (await getCurrentUser()) redirect('/')

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="text-2xl font-bold">Đăng nhập</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
        Đăng nhập để nhận thông báo khi có tin khớp với đồ của bạn, và để gửi yêu cầu nhận lại đồ.
      </p>

      <div className="mt-6">
        <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
          <SignInForm />
        </Suspense>
      </div>

      <div className="mt-6 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-sunken)]/50 px-4 py-3">
        <p className="text-xs font-semibold text-[var(--fg-subtle)]">TÀI KHOẢN DÙNG THỬ</p>
        <ul className="mt-1.5 space-y-0.5 font-mono text-[11px] text-[var(--fg-muted)]">
          <li>duc@lostlink.school — học sinh</li>
          <li>giamthi@lostlink.school — giám thị</li>
          <li>admin@lostlink.school — quản trị</li>
          <li>Mật khẩu chung: lostlink123</li>
        </ul>
      </div>
    </Card>
  )
}

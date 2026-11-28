/**
 * src/app/(auth)/dang-ky/page.tsx
 */

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/server/session'
import { Card } from '@/components/ui/primitives'
import { SignUpForm } from '@/components/forms/auth-forms'

export const metadata: Metadata = { title: 'Đăng ký', robots: { index: false } }

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect('/')

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="text-2xl font-bold">Tạo tài khoản</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
        Không bắt buộc phải có tài khoản mới đăng tin được. Nhưng có tài khoản thì bạn nhận được
        thông báo, theo dõi được tin của mình, và tên bạn mới lên được Bảng vàng trung thực.
      </p>

      <div className="mt-6">
        <SignUpForm />
      </div>
    </Card>
  )
}

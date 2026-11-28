/**
 * src/app/(auth)/chao-mung/page.tsx — hoàn tất hồ sơ sau lần đăng nhập đầu.
 *
 * Đăng nhập bằng Google chỉ cho ta tên và email. Lớp và số điện thoại phải hỏi
 * riêng, và hỏi ngay lúc này chứ không hỏi lúc người dùng đang vội đăng tin.
 */

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { requireUser } from '@/server/session'
import { Card } from '@/components/ui/primitives'
import { OnboardingForm } from '@/components/forms/auth-forms'

export const metadata: Metadata = { title: 'Chào mừng', robots: { index: false } }

export default async function WelcomePage() {
  const user = await requireUser().catch(() => null)
  if (!user) redirect('/dang-nhap')

  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: { name: true, phone: true, class: { select: { name: true } } },
  })

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="text-2xl font-bold">Còn hai ô nữa thôi</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
        Giám thị cần biết bạn học lớp nào để liên hệ khi tìm thấy đồ. Số điện thoại không bắt buộc,
        và nó không bao giờ hiện đầy đủ trên trang công khai.
      </p>

      <div className="mt-6">
        <OnboardingForm
          defaults={{
            name: profile?.name ?? user.name ?? '',
            className: profile?.class?.name ?? '',
            phone: profile?.phone ?? '',
          }}
        />
      </div>
    </Card>
  )
}

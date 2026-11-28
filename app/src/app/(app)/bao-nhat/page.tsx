/**
 * src/app/(app)/bao-nhat/page.tsx — trang báo nhặt được đồ.
 *
 * Gần như giống hệt trang báo mất; khác ở prop `kind` truyền cho form, ở màu
 * và ở phần chữ dẫn. Bản thân form tự bật thêm bước hỏi "món đồ đang ở đâu"
 * khi `kind === 'FOUND'`.
 */

import type { Metadata } from 'next'
import { HandHeart } from 'lucide-react'
import { db } from '@/server/db'
import { rules } from '@/config/site'
import { getCurrentUser } from '@/server/session'
import { Container } from '@/components/ui/primitives'
import { ReportForm } from '@/components/forms/report-form'

export const metadata: Metadata = {
  title: 'Báo nhặt được đồ',
  description:
    'Bạn nhặt được đồ của ai đó? Đăng lên đây, hệ thống sẽ tìm chủ giúp bạn. Mất một phút, và bạn được cộng điểm việc tốt.',
}

export default async function ReportFoundPage({
  searchParams,
}: {
  searchParams: Promise<{ vitri?: string }>
}) {
  const { vitri } = await searchParams
  const [user, locations] = await Promise.all([
    getCurrentUser(),
    db.location.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, building: true, floor: true },
      orderBy: [{ building: 'asc' }, { floor: 'asc' }, { code: 'asc' }],
    }),
  ])

  const profile = user
    ? await db.user.findUnique({
        where: { id: user.id },
        select: { name: true, phone: true, email: true, class: { select: { name: true } } },
      })
    : null

  return (
    <Container size="wide" className="py-12 sm:py-16">
      <header className="mb-10 max-w-2xl">
        <div className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5">
          <HandHeart className="size-6 text-emerald-300" />
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">Báo nhặt được đồ</h1>
        <p className="mt-3 leading-relaxed text-[var(--fg-muted)]">
          Một phút của bạn có thể cứu cả tuần của người khác. Chụp ảnh món đồ, mô tả ngắn, và cho
          biết bạn đang giữ hay đã nộp văn phòng. Khi món đồ về đúng tay chủ, bạn được cộng{' '}
          {rules.points.itemReturned} điểm việc tốt và tên bạn lên Bảng vàng trung thực.
        </p>
      </header>

      <ReportForm
        kind="FOUND"
        locations={locations}
        prefillLocationId={vitri}
        defaults={{
          name: profile?.name ?? '',
          className: profile?.class?.name ?? '',
          phone: profile?.phone ?? '',
          email: profile?.email ?? '',
        }}
      />
    </Container>
  )
}

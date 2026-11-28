/**
 * src/app/(app)/bao-mat/page.tsx — trang báo mất đồ.
 *
 * Server Component: nó lấy danh sách vị trí và thông tin người đang đăng nhập
 * rồi truyền xuống cho form. Form là Client Component vì nó có state nhiều bước.
 *
 * `searchParams.qr` cho phép trang này được mở từ một mã QR đã quét, với vị trí
 * điền sẵn — xem `src/app/q/[code]/page.tsx`.
 */

import type { Metadata } from 'next'
import { SearchX } from 'lucide-react'
import { db } from '@/server/db'
import { getCurrentUser } from '@/server/session'
import { Container } from '@/components/ui/primitives'
import { ReportForm } from '@/components/forms/report-form'

export const metadata: Metadata = {
  title: 'Báo mất đồ',
  description:
    'Mô tả món đồ bạn bị mất. Hệ thống sẽ tự so khớp với những gì người khác nhặt được và báo cho bạn.',
}

export default async function ReportLostPage({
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
        <div className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/20 to-rose-500/5">
          <SearchX className="size-6 text-rose-300" />
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">Báo mất đồ</h1>
        <p className="mt-3 leading-relaxed text-[var(--fg-muted)]">
          Mất khoảng hai phút. Càng mô tả kỹ, hệ thống càng dễ nhận ra món đồ của bạn trong đống tin
          nhặt được. Sau khi gửi, bạn nhận thông báo ngay khi có tin khớp.
        </p>
      </header>

      <ReportForm
        kind="LOST"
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

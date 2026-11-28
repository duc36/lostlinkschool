/**
 * src/app/(app)/tin/page.tsx — danh sách toàn bộ tin.
 *
 * `(app)` là route group: dấu ngoặc làm thư mục này biến mất khỏi URL. Đường
 * dẫn thật vẫn là `/tin`. Nhóm này tồn tại để những trang bên trong dùng chung
 * một layout riêng mà không phải đổi URL.
 *
 * Trong Next 16, `searchParams` là một Promise, phải `await`. Lý do: Next cần
 * bắt đầu render trang trước khi biết tham số, để phần tĩnh của trang được
 * stream xuống sớm.
 */

import type { Metadata } from 'next'
import { Suspense } from 'react'
import { db } from '@/server/db'
import { itemFilterSchema } from '@/lib/validation'
import { listItems } from '@/server/services/items'
import { Container, SectionHeading } from '@/components/ui/primitives'
import { ItemFilters } from '@/components/item/item-filters'
import { ItemFeed } from '@/components/item/item-feed'
import { ItemCardSkeleton } from '@/components/item/item-card'

export const metadata: Metadata = {
  title: 'Danh sách đồ thất lạc',
  description:
    'Xem toàn bộ tin báo mất và tin nhặt được trong trường. Lọc theo loại đồ, màu sắc, vị trí và thời gian.',
}

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const filter = itemFilterSchema.parse(raw)

  const [{ items, nextCursor }, locations, counts] = await Promise.all([
    listItems(filter),
    db.location.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, building: true },
      orderBy: [{ building: 'asc' }, { code: 'asc' }],
    }),
    db.item.groupBy({
      by: ['kind'],
      where: { status: { in: ['ACTIVE', 'MATCHED'] } },
      _count: { _all: true },
    }),
  ])

  const lostCount = counts.find((c) => c.kind === 'LOST')?._count._all ?? 0
  const foundCount = counts.find((c) => c.kind === 'FOUND')?._count._all ?? 0

  return (
    <Container size="wide" className="py-12 sm:py-16">
      <SectionHeading
        level={1}
        eyebrow="Danh sách"
        title="Đồ thất lạc trong trường"
        description={`Đang có ${lostCount} tin báo mất và ${foundCount} tin nhặt được. Nếu bạn thấy món đồ của mình, mở tin ra và gửi yêu cầu nhận lại.`}
      />

      <div className="mt-10">
        {/* Suspense là bắt buộc quanh component dùng useSearchParams, nếu không
            Next sẽ từ chối build trang tĩnh. */}
        <Suspense fallback={<div className="skeleton h-32 rounded-2xl" />}>
          <ItemFilters locations={locations} />
        </Suspense>

        <Suspense
          key={JSON.stringify(raw)}
          fallback={
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <ItemCardSkeleton key={i} />
              ))}
            </div>
          }
        >
          {/* `key` gắn với bộ lọc: đổi bộ lọc thì React dựng lại ItemFeed từ
              đầu thay vì đồng bộ state cũ theo props mới. */}
          <ItemFeed key={JSON.stringify(raw)} initialItems={items} initialCursor={nextCursor} />
        </Suspense>
      </div>
    </Container>
  )
}

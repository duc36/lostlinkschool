/**
 * src/app/(app)/ban-do/page.tsx — bản đồ điểm nóng thất lạc.
 *
 * Số liệu được tính bằng một truy vấn `groupBy` duy nhất cho cả hai loại tin,
 * rồi ghép vào danh sách vị trí trong bộ nhớ. Cách này gọi database đúng hai
 * lần, thay vì gọi một lần cho mỗi vị trí (vấn đề N+1 kinh điển).
 */

import type { Metadata } from 'next'
import { Map as MapIcon } from 'lucide-react'
import { db } from '@/server/db'
import { Container, SectionHeading } from '@/components/ui/primitives'
import { CampusMap, type MapPoint } from '@/components/map/campus-map'

export const metadata: Metadata = {
  title: 'Bản đồ thất lạc',
  description:
    'Sơ đồ trường với các điểm nóng thất lạc. Biết nơi nào hay mất đồ nhất để đặt tủ đồ thất lạc đúng chỗ.',
}

export const revalidate = 120

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ vitri?: string }>
}) {
  const { vitri } = await searchParams

  const [locations, grouped] = await Promise.all([
    db.location.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        building: true,
        floor: true,
        mapX: true,
        mapY: true,
      },
      orderBy: { code: 'asc' },
    }),
    db.item.groupBy({
      by: ['locationId', 'kind'],
      where: { locationId: { not: null } },
      _count: { _all: true },
    }),
  ])

  const counts = new Map<string, { lost: number; found: number }>()
  for (const row of grouped) {
    if (!row.locationId) continue
    const entry = counts.get(row.locationId) ?? { lost: 0, found: 0 }
    if (row.kind === 'LOST') entry.lost += row._count._all
    else entry.found += row._count._all
    counts.set(row.locationId, entry)
  }

  const points: MapPoint[] = locations.map((location) => ({
    ...location,
    lostCount: counts.get(location.id)?.lost ?? 0,
    foundCount: counts.get(location.id)?.found ?? 0,
  }))

  const totalTracked = points.reduce((sum, p) => sum + p.lostCount + p.foundCount, 0)

  return (
    <Container size="wide" className="py-12 sm:py-16">
      <div className="mb-10 flex items-start gap-4">
        <div className="from-aqua-500/20 to-aqua-500/5 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br">
          <MapIcon className="text-aqua-300 size-6" />
        </div>
        <SectionHeading
          level={1}
          eyebrow="Bản đồ"
          title="Đồ hay thất lạc ở đâu trong trường"
          description={`${totalTracked} tin đã được ghi nhận trên ${points.length} vị trí. Sơ đồ này là dữ liệu để nhà trường quyết định đặt tủ đồ thất lạc và dán mã QR ở đâu, thay vì quyết định theo cảm tính.`}
        />
      </div>

      <CampusMap points={points} focusId={vitri} />
    </Container>
  )
}

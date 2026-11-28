/**
 * src/app/(app)/toi/tin-cua-toi/page.tsx — toàn bộ tin của một người.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Package } from 'lucide-react'
import { db } from '@/server/db'
import { requireUser } from '@/server/session'
import { itemCardSelect } from '@/server/services/items'
import { Container, EmptyState, SectionHeading } from '@/components/ui/primitives'
import { ItemCard } from '@/components/item/item-card'
import { Stagger, StaggerItem } from '@/components/motion/reveal'

export const metadata: Metadata = { title: 'Tin của tôi', robots: { index: false } }

export default async function MyItemsPage() {
  const session = await requireUser().catch(() => null)
  if (!session) redirect('/dang-nhap?callbackUrl=/toi/tin-cua-toi')

  const items = await db.item.findMany({
    where: { reporterId: session.id },
    select: itemCardSelect,
    orderBy: { createdAt: 'desc' },
  })

  const lost = items.filter((item) => item.kind === 'LOST')
  const found = items.filter((item) => item.kind === 'FOUND')

  return (
    <Container size="wide" className="py-12 sm:py-16">
      <SectionHeading
        level={1}
        eyebrow="Hồ sơ của tôi"
        title="Tin tôi đã đăng"
        description={`${lost.length} tin báo mất và ${found.length} tin nhặt được. Bấm vào một tin để xem gợi ý ghép nối và trạng thái xử lý.`}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title="Chưa có tin nào"
          description="Khi bạn đăng tin đầu tiên, nó sẽ hiện ở đây kèm mọi gợi ý ghép nối mà hệ thống tìm được."
          action={
            <Link
              href="/bao-nhat"
              className="from-brand-600 to-aqua-500 rounded-xl bg-gradient-to-r px-5 py-2.5 text-sm font-semibold text-white"
            >
              Đăng tin đầu tiên
            </Link>
          }
          className="mt-10"
        />
      ) : (
        <Stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <StaggerItem key={item.id}>
              <ItemCard item={item} className="h-full" />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </Container>
  )
}

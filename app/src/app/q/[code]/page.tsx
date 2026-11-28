/**
 * src/app/q/[code]/page.tsx — trang đích khi quét một mã QR.
 *
 * Đường dẫn cố tình rất ngắn (`/q/K7M2P9QW`) vì nó được in ra giấy: mã QR càng
 * chứa ít ký tự thì các ô vuông càng to, và càng dễ quét từ xa hoặc dưới ánh
 * sáng yếu ở hành lang.
 *
 * Trang này nằm ngoài route group `(app)` để nó nhẹ nhất có thể — người vừa
 * quét xong đang đứng giữa hành lang với mạng 3G.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { HandHeart, MapPin, SearchX } from 'lucide-react'
import { resolveQrCode } from '@/server/services/qr'
import { db } from '@/server/db'
import { LOCATION_TYPE_META } from '@/config/taxonomy'
import { Badge, Card, Container } from '@/components/ui/primitives'
import { Reveal } from '@/components/motion/reveal'
import { ItemCard } from '@/components/item/item-card'
import { itemCardSelect } from '@/server/services/items'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  const qr = await resolveQrCode(code)
  return {
    title: qr ? `Bạn đang ở ${qr.location.name}` : 'Mã QR không hợp lệ',
    robots: { index: false },
  }
}

export default async function QrLandingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const qr = await resolveQrCode(code)
  if (!qr) notFound()

  const location = qr.location

  // Những tin gần đây gắn với đúng vị trí này. Rất hay có chuyện người nhặt
  // được đồ quét mã và thấy ngay tin báo mất của người kia ở cùng chỗ.
  const nearby = await db.item.findMany({
    where: { locationId: location.id, status: { in: ['ACTIVE', 'MATCHED'] } },
    select: itemCardSelect,
    orderBy: { createdAt: 'desc' },
    take: 4,
  })

  return (
    <Container size="default" className="py-12 sm:py-16">
      <Reveal>
        <Card className="overflow-hidden">
          <div className="from-brand-600/25 to-aqua-500/15 bg-grid-sm border-b border-[var(--border)] bg-gradient-to-br px-6 py-8 sm:px-8">
            <Badge tone="aqua" size="sm">
              <MapPin className="size-3" />
              Đã nhận diện vị trí
            </Badge>
            <h1 className="mt-4 text-2xl font-bold sm:text-3xl">{location.name}</h1>
            <p className="mt-2 text-sm text-[var(--fg-muted)]">
              {LOCATION_TYPE_META[location.type].label}
              {location.building ? ` · Toà ${location.building}` : ''}
              {location.floor != null ? ` · Tầng ${location.floor}` : ''}
              {` · Mã ${location.code}`}
            </p>
            {location.description && (
              <p className="mt-2 text-sm text-[var(--fg-muted)]">{location.description}</p>
            )}
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
              Bạn muốn làm gì tại đây? Cả hai form dưới đây đã điền sẵn địa điểm này, bạn chỉ cần mô
              tả món đồ.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href={`/bao-nhat?vitri=${location.id}`}
                className="from-brand-600 to-aqua-500 group flex flex-col gap-2 rounded-2xl bg-gradient-to-br p-6 text-white transition-[filter] hover:brightness-110"
              >
                <HandHeart className="size-7" />
                <span className="text-lg font-semibold">Tôi nhặt được đồ ở đây</span>
                <span className="text-sm text-white/80">
                  Chụp ảnh, mô tả ngắn, và cho biết bạn giữ hay đã nộp văn phòng.
                </span>
              </Link>

              <Link
                href={`/bao-mat?vitri=${location.id}`}
                className="glass glass-hover group flex flex-col gap-2 rounded-2xl p-6"
              >
                <SearchX className="size-7 text-rose-300" />
                <span className="text-lg font-semibold">Tôi mất đồ ở đây</span>
                <span className="text-sm text-[var(--fg-muted)]">
                  Mô tả món đồ, hệ thống sẽ tìm trong các tin nhặt được.
                </span>
              </Link>
            </div>
          </div>
        </Card>
      </Reveal>

      {nearby.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Tin gần đây tại {location.name}</h2>
          <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
            Biết đâu món đồ bạn vừa nhặt được đang có người tìm ngay tại đây.
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {nearby.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-12 text-center text-xs text-[var(--fg-subtle)]">
        Mã QR này đã được quét {qr.scanCount} lần.
      </p>
    </Container>
  )
}

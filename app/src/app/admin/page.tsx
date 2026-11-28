/**
 * src/app/admin/page.tsx — bảng điều khiển của giám thị.
 *
 * Thiết kế theo một câu hỏi duy nhất: **sáng nay tôi phải làm gì trước?**
 * Vì vậy phần trên cùng không phải biểu đồ đẹp, mà là danh sách việc đang chờ
 * người xử lý, xếp theo mức khẩn.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Link2,
  Package,
  ShieldQuestion,
  Users,
} from 'lucide-react'
import { db } from '@/server/db'
import { getStats } from '@/server/services/items'
import { formatRelative } from '@/lib/format'
import { CLAIM_STATUS_META } from '@/config/taxonomy'
import { Badge, Card } from '@/components/ui/primitives'
import { RescanButton } from '@/components/admin/rescan-button'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Tổng quan' }
export const dynamic = 'force-dynamic'

/** Xem chú thích cùng tên ở `src/app/admin/items/page.tsx`. */
function thirtyDaysAgo() {
  return new Date(Date.now() - 30 * 24 * 3_600_000)
}

export default async function AdminDashboard() {
  const [stats, pendingClaims, newMatches, staleItems, userCount, unstoredFound] =
    await Promise.all([
      getStats(),
      db.claim.findMany({
        where: { status: { in: ['PENDING', 'VERIFYING'] } },
        include: {
          claimant: { select: { name: true, class: { select: { name: true } } } },
          item: { select: { publicId: true, title: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 8,
      }),
      db.matchCandidate.count({ where: { status: 'SUGGESTED' } }),
      db.item.count({
        where: {
          status: { in: ['ACTIVE', 'MATCHED'] },
          createdAt: { lt: thirtyDaysAgo() },
        },
      }),
      db.user.count({ where: { isActive: true } }),
      db.item.count({
        where: {
          kind: 'FOUND',
          storageState: 'WITH_FINDER',
          status: { in: ['ACTIVE', 'MATCHED'] },
        },
      }),
    ])

  const tiles = [
    {
      label: 'Yêu cầu chờ xử lý',
      value: pendingClaims.length,
      href: '/admin/claims',
      icon: ShieldQuestion,
      urgent: pendingClaims.length > 0,
    },
    { label: 'Gợi ý chưa ai quyết định', value: newMatches, href: '/admin/matches', icon: Link2 },
    {
      label: 'Đồ nhặt được chưa nộp văn phòng',
      value: unstoredFound,
      href: '/admin/items?storage=WITH_FINDER',
      icon: Package,
    },
    {
      label: 'Tin quá 30 ngày chưa xử lý',
      value: staleItems,
      href: '/admin/items?stale=1',
      icon: Clock,
    },
  ]

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold">Việc đang chờ</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <Link key={tile.label} href={tile.href}>
              <Card
                className={cn(
                  'glass-hover h-full p-5',
                  tile.urgent && 'border-amber-500/35 bg-amber-500/6',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <tile.icon
                    className={cn('size-5', tile.urgent ? 'text-amber-400' : 'text-brand-400')}
                  />
                  {tile.urgent && <AlertTriangle className="size-4 text-amber-400" />}
                </div>
                <p className="mt-3 font-mono text-3xl font-bold tabular-nums">{tile.value}</p>
                <p className="mt-1 text-xs leading-snug text-[var(--fg-subtle)]">{tile.label}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Yêu cầu nhận đồ cần xử lý</h2>
          <Link href="/admin/claims" className="text-brand-400 text-sm hover:underline">
            Xem tất cả
          </Link>
        </div>

        {pendingClaims.length === 0 ? (
          <Card className="mt-4 p-8 text-center text-sm text-[var(--fg-muted)]">
            Không còn yêu cầu nào đang chờ. Mọi thứ đã được xử lý.
          </Card>
        ) : (
          <Card className="mt-4 divide-y divide-[var(--border)] overflow-hidden">
            {pendingClaims.map((claim) => (
              <Link
                key={claim.id}
                href={`/admin/claims/${claim.id}`}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--card-hover)]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{claim.item.title}</p>
                  <p className="text-xs text-[var(--fg-subtle)]">
                    <span className="font-mono">{claim.item.publicId}</span> · {claim.claimant.name}
                    {claim.claimant.class ? ` (${claim.claimant.class.name})` : ''} ·{' '}
                    {formatRelative(claim.createdAt)}
                  </p>
                </div>
                <Badge size="sm" className={CLAIM_STATUS_META[claim.status].className}>
                  {CLAIM_STATUS_META[claim.status].label}
                </Badge>
                <ArrowRight className="size-4 shrink-0 text-[var(--fg-subtle)]" />
              </Link>
            ))}
          </Card>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Tổng số tin', stats.total],
          ['Đang tìm', stats.activeSearching],
          ['Đã trả về chủ', stats.returned],
          ['Người dùng đang hoạt động', userCount],
        ].map(([label, value]) => (
          <Card key={label as string} className="p-5">
            <p className="text-xs text-[var(--fg-subtle)]">{label as string}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">{value as number}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="flex items-center gap-2 font-semibold">
            <Link2 className="text-brand-400 size-4.5" />
            Quét lại toàn bộ gợi ý
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            Chạy lại bộ ghép nối trên mọi tin đang hoạt động. Dùng khi vừa nhập một loạt dữ liệu cũ,
            hoặc sau khi chỉnh trọng số chấm điểm trong{' '}
            <code className="font-mono text-xs">.env</code>. Việc này có thể mất vài chục giây.
          </p>
          <div className="mt-4">
            <RescanButton />
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="flex items-center gap-2 font-semibold">
            <Users className="text-aqua-400 size-4.5" />
            Xuất dữ liệu cho báo cáo
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            File CSV mở trực tiếp bằng Excel, đã có sẵn dấu BOM nên tiếng Việt không bị vỡ chữ.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {/* Hai link dưới là link tải file, không phải điều hướng trong
                ứng dụng, nên chúng phải là <a> thật chứ không phải <Link>. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/api/export?kind=items"
              className="glass glass-hover rounded-xl px-4 py-2.5 text-sm font-medium"
            >
              Danh sách tin
            </a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/api/export?kind=survey"
              className="glass glass-hover rounded-xl px-4 py-2.5 text-sm font-medium"
            >
              Kết quả khảo sát
            </a>
          </div>
        </Card>
      </section>
    </div>
  )
}

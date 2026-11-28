/**
 * src/app/admin/items/page.tsx — bảng quản lý tin.
 *
 * Khác trang `/tin` ở chỗ: đây là **bảng**, không phải lưới thẻ. Giám thị cần
 * quét nhanh 50 dòng để tìm một mã tin, chứ không cần xem ảnh đẹp.
 *
 * Bảng dùng cho dữ liệu tra cứu — đúng chỗ để dùng bảng.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { Download, Search } from 'lucide-react'
import { db } from '@/server/db'
import { itemFilterSchema } from '@/lib/validation'
import { listItems } from '@/server/services/items'
import {
  CATEGORY_META,
  ITEM_KIND_META,
  ITEM_STATUS_META,
  STORAGE_STATE_META,
} from '@/config/taxonomy'
import { formatDate, formatRelative } from '@/lib/format'
import { Badge, Card, EmptyState } from '@/components/ui/primitives'
import { ItemStatusMenu } from '@/components/admin/item-status-menu'
import type { Prisma } from '@/generated/prisma/client'

export const metadata: Metadata = { title: 'Quản lý tin' }
export const dynamic = 'force-dynamic'

/**
 * Tách `Date.now()` ra khỏi thân component.
 *
 * Đọc đồng hồ ngay trong thân một component là một phép tính không thuần: cùng
 * một đầu vào cho hai kết quả khác nhau. Với Server Component nó chưa gây hại
 * thấy được, nhưng nó chặn mọi tối ưu dựa trên giả định "render lại cho cùng
 * kết quả", và đó là lý do React Compiler cảnh báo.
 */
function thirtyDaysAgo() {
  return new Date(Date.now() - 30 * 24 * 3_600_000)
}

export default async function AdminItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const filter = itemFilterSchema.parse({ ...raw, take: 48 })

  // Hai bộ lọc riêng của khu admin, không có ở trang công khai.
  const extra: Prisma.ItemWhereInput = {}
  if (raw.storage === 'WITH_FINDER') {
    extra.storageState = 'WITH_FINDER'
    extra.kind = 'FOUND'
  }
  if (raw.stale === '1') {
    extra.createdAt = { lt: thirtyDaysAgo() }
    extra.status = { in: ['ACTIVE', 'MATCHED'] }
  }

  const [{ items }, total] = await Promise.all([
    Object.keys(extra).length > 0
      ? db.item
          .findMany({
            where: extra,
            include: {
              location: { select: { code: true, name: true } },
              _count: { select: { claims: true, matchesAsFound: true, matchesAsLost: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 48,
          })
          .then((rows) => ({ items: rows }))
      : listItems(filter).then(async ({ items: cards }) => {
          const ids = cards.map((c) => c.id)
          const rows = await db.item.findMany({
            where: { id: { in: ids } },
            include: {
              location: { select: { code: true, name: true } },
              _count: { select: { claims: true, matchesAsFound: true, matchesAsLost: true } },
            },
            orderBy: { createdAt: 'desc' },
          })
          return { items: rows }
        }),
    db.item.count(),
  ])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Quản lý tin</h2>
          <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
            Tổng {total} tin trong hệ thống. Đang hiện {items.length} tin theo bộ lọc.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/api/export?kind=items"
          className="glass glass-hover inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
        >
          <Download className="size-4" />
          Xuất CSV
        </a>
      </div>

      <form className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
        <input
          type="search"
          name="q"
          defaultValue={filter.q ?? ''}
          placeholder="Tìm theo mã tin, tên đồ, mô tả…"
          className="focus:border-brand-500 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-sunken)]/60 pr-4 pl-12 text-sm outline-none"
          aria-label="Tìm tin"
        />
      </form>

      {items.length === 0 ? (
        <EmptyState title="Không có tin nào khớp" description="Thử bỏ bớt điều kiện lọc." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left">
                {['Mã', 'Tên đồ vật', 'Loại', 'Vị trí', 'Ngày', 'Trạng thái', 'Liên quan', ''].map(
                  (head) => (
                    <th
                      key={head}
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold whitespace-nowrap text-[var(--fg-subtle)]"
                    >
                      {head}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--card-hover)]"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/tin/${item.publicId}`}
                      className="text-brand-400 font-mono text-xs hover:underline"
                    >
                      {item.publicId}
                    </Link>
                  </td>
                  <td className="max-w-64 px-4 py-3">
                    <p className="truncate font-medium">{item.title}</p>
                    <p className="truncate text-xs text-[var(--fg-subtle)]">
                      {item.contactName}
                      {item.contactClass ? ` · ${item.contactClass}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge size="sm" tone={item.kind === 'LOST' ? 'danger' : 'success'}>
                      {ITEM_KIND_META[item.kind].short}
                    </Badge>
                    <p className="mt-1 text-xs text-[var(--fg-subtle)]">
                      {CATEGORY_META[item.category].short ?? CATEGORY_META[item.category].label}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    {item.location?.code ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-[var(--fg-muted)]">
                    <span title={formatDate(item.createdAt)}>{formatRelative(item.createdAt)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge size="sm" className={ITEM_STATUS_META[item.status].className}>
                      {ITEM_STATUS_META[item.status].label}
                    </Badge>
                    {item.kind === 'FOUND' && (
                      <p className="mt-1 text-[11px] text-[var(--fg-subtle)]">
                        {STORAGE_STATE_META[item.storageState].label}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-[var(--fg-muted)]">
                    {item._count.matchesAsLost + item._count.matchesAsFound} gợi ý
                    {item._count.claims > 0 ? ` · ${item._count.claims} yêu cầu` : ''}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ItemStatusMenu itemId={item.id} status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}

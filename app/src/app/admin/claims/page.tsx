/**
 * src/app/admin/claims/page.tsx — danh sách yêu cầu nhận đồ.
 *
 * Sắp xếp theo `status` rồi tới `createdAt` giảm dần: việc chưa xử lý luôn nằm
 * trên đầu, và trong nhóm đó thì cái cũ nhất lên trước — nguyên tắc hàng đợi,
 * để không ai bị bỏ quên vì tới sớm.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Inbox } from 'lucide-react'
import { listClaims } from '@/server/services/claims'
import { CLAIM_STATUS_META } from '@/config/taxonomy'
import { formatRelative } from '@/lib/format'
import { Avatar, Badge, Card, EmptyState } from '@/components/ui/primitives'
import { claimStatusSchema } from '@/lib/validation'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Yêu cầu nhận đồ' }
export const dynamic = 'force-dynamic'

const FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ tiếp nhận' },
  { value: 'VERIFYING', label: 'Đang xác minh' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'HANDED_OVER', label: 'Đã bàn giao' },
  { value: 'REJECTED', label: 'Bị từ chối' },
] as const

export default async function AdminClaimsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status } = await searchParams
  const parsed = status ? claimStatusSchema.safeParse(status) : null
  const { items } = await listClaims({
    status: parsed?.success ? parsed.data : undefined,
    take: 60,
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Yêu cầu nhận lại đồ</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
          Mở từng yêu cầu, đọc câu trả lời xác minh, đối chiếu với món đồ đang giữ rồi quyết định.
          Máy không tự duyệt — quyết định trao đồ cho ai là việc của con người.
        </p>
      </div>

      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-[var(--bg-sunken)]/60 p-1">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value || 'all'}
            href={filter.value ? `/admin/claims?status=${filter.value}` : '/admin/claims'}
            className={cn(
              'shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
              (status ?? '') === filter.value
                ? 'from-brand-600 to-aqua-500 bg-gradient-to-r text-white'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Inbox />}
          title="Không có yêu cầu nào ở trạng thái này"
          description="Khi học sinh gửi yêu cầu nhận lại đồ, nó sẽ xuất hiện ở đây."
        />
      ) : (
        <Card className="divide-y divide-[var(--border)] overflow-hidden">
          {items.map((claim) => (
            <Link
              key={claim.id}
              href={`/admin/claims/${claim.id}`}
              className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--card-hover)]"
            >
              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-sunken)]">
                {claim.item.images[0] ? (
                  <Image
                    src={claim.item.images[0].url}
                    alt=""
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                ) : (
                  <div className="bg-grid-sm size-full" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{claim.item.title}</p>
                <p className="mt-0.5 text-xs text-[var(--fg-subtle)]">
                  <span className="font-mono">{claim.item.publicId}</span> ·{' '}
                  {formatRelative(claim.createdAt)}
                  {claim.reviewedBy ? ` · đang xử lý bởi ${claim.reviewedBy.name}` : ''}
                </p>
              </div>

              <div className="hidden items-center gap-2 sm:flex">
                <Avatar name={claim.claimant.name} src={claim.claimant.image} size={30} />
                <div className="text-xs">
                  <p className="max-w-32 truncate font-medium">{claim.claimant.name}</p>
                  <p className="text-[var(--fg-subtle)]">{claim.claimant.class?.name ?? '—'}</p>
                </div>
              </div>

              <Badge size="sm" className={CLAIM_STATUS_META[claim.status].className}>
                {CLAIM_STATUS_META[claim.status].label}
              </Badge>

              <ArrowRight className="size-4 shrink-0 text-[var(--fg-subtle)]" />
            </Link>
          ))}
        </Card>
      )}
    </div>
  )
}

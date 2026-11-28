/**
 * src/app/admin/matches/page.tsx — bảng theo dõi chất lượng ghép nối.
 *
 * Trang này không chỉ để duyệt gợi ý. Nó còn là **công cụ đo chính bộ chấm
 * điểm**: tỷ lệ gợi ý được xác nhận đúng trên tổng số gợi ý đã có người quyết
 * định cho biết trọng số hiện tại đang tốt tới đâu.
 *
 * Nếu tỷ lệ đó thấp, có hai khả năng: ngưỡng `MATCH_MIN_SCORE` đặt quá thấp
 * nên hệ thống gợi ý bừa, hoặc trọng số đang đặt sai chỗ. Cả hai đều sửa được
 * bằng biến môi trường, không cần sửa code.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { Link2, TrendingUp } from 'lucide-react'
import { db } from '@/server/db'
import { MATCH_WEIGHTS, MATCH_WEIGHT_LABELS } from '@/config/site'
import { serverRules } from '@/config/server-rules'
import { MATCH_STATUS_META } from '@/config/taxonomy'
import { formatPercent, formatRelative } from '@/lib/format'
import { Badge, Card, EmptyState } from '@/components/ui/primitives'
import { RescanButton } from '@/components/admin/rescan-button'

export const metadata: Metadata = { title: 'Ghép nối' }
export const dynamic = 'force-dynamic'

export default async function AdminMatchesPage() {
  const [matches, counts] = await Promise.all([
    db.matchCandidate.findMany({
      include: {
        lostItem: { select: { publicId: true, title: true } },
        foundItem: { select: { publicId: true, title: true } },
        decidedBy: { select: { name: true } },
      },
      orderBy: [{ status: 'asc' }, { score: 'desc' }],
      take: 80,
    }),
    db.matchCandidate.groupBy({ by: ['status'], _count: { _all: true } }),
  ])

  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Record<
    string,
    number
  >
  const confirmed = byStatus.CONFIRMED ?? 0
  const rejected = byStatus.REJECTED ?? 0
  const decided = confirmed + rejected
  const precision = decided > 0 ? confirmed / decided : null

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Gợi ý ghép nối</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
          Ngưỡng gợi ý hiện tại là {formatPercent(serverRules.matchMinScore)} — cặp nào chấm dưới
          mức này thì hệ thống im lặng. Mỗi tin giữ tối đa {serverRules.matchMaxSuggestions} gợi ý.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Đang chờ quyết định', byStatus.SUGGESTED ?? 0],
          ['Đã xác nhận đúng', confirmed],
          ['Đã bác bỏ', rejected],
          ['Tỷ lệ gợi ý đúng', precision != null ? formatPercent(precision) : 'chưa đủ dữ liệu'],
        ].map(([label, value]) => (
          <Card key={label as string} className="p-5">
            <p className="text-xs text-[var(--fg-subtle)]">{label as string}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">{value as string}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <TrendingUp className="text-brand-400 size-4.5" />
          Trọng số đang dùng
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          Sáu thành phần dưới đây cộng lại bằng 1. Sửa chúng trong{' '}
          <code className="font-mono text-xs">src/config/site.ts</code>, rồi bấm quét lại để áp dụng
          cho toàn bộ dữ liệu cũ.
        </p>
        <dl className="mt-4 space-y-2">
          {(Object.keys(MATCH_WEIGHTS) as Array<keyof typeof MATCH_WEIGHTS>).map((key) => (
            <div key={key} className="flex items-center gap-3">
              <dt className="w-44 shrink-0 text-sm text-[var(--fg-muted)]">
                {MATCH_WEIGHT_LABELS[key]}
              </dt>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                <div
                  className="from-brand-500 to-aqua-400 h-full rounded-full bg-gradient-to-r"
                  style={{ width: `${MATCH_WEIGHTS[key] * 100 * 3}%` }}
                />
              </div>
              <dd className="w-12 shrink-0 text-right font-mono text-xs tabular-nums">
                {MATCH_WEIGHTS[key].toFixed(2)}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-5">
          <RescanButton />
        </div>
      </Card>

      {matches.length === 0 ? (
        <EmptyState
          icon={<Link2 />}
          title="Chưa có gợi ý nào"
          description="Hệ thống tạo gợi ý mỗi khi có tin mới. Bấm quét lại nếu bạn vừa nhập dữ liệu cũ."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left">
                {[
                  'Điểm',
                  'Tin báo mất',
                  'Tin nhặt được',
                  'Trạng thái',
                  'Người quyết định',
                  'Tạo lúc',
                ].map((head) => (
                  <th
                    key={head}
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold whitespace-nowrap text-[var(--fg-subtle)]"
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matches.map((match) => (
                <tr
                  key={match.id}
                  className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--card-hover)]"
                >
                  <td className="px-4 py-3">
                    <span
                      className={
                        match.score >= 0.75
                          ? 'font-mono text-sm font-bold text-emerald-300 tabular-nums'
                          : match.score >= 0.55
                            ? 'font-mono text-sm font-bold text-amber-300 tabular-nums'
                            : 'font-mono text-sm text-[var(--fg-muted)] tabular-nums'
                      }
                    >
                      {Math.round(match.score * 100)}%
                    </span>
                  </td>
                  <td className="max-w-56 px-4 py-3">
                    <Link
                      href={`/tin/${match.lostItem.publicId}`}
                      className="text-brand-400 font-mono text-xs hover:underline"
                    >
                      {match.lostItem.publicId}
                    </Link>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {match.lostItem.title}
                    </p>
                  </td>
                  <td className="max-w-56 px-4 py-3">
                    <Link
                      href={`/tin/${match.foundItem.publicId}`}
                      className="text-brand-400 font-mono text-xs hover:underline"
                    >
                      {match.foundItem.publicId}
                    </Link>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {match.foundItem.title}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge size="sm" className={MATCH_STATUS_META[match.status].className}>
                      {MATCH_STATUS_META[match.status].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--fg-muted)]">
                    {match.decidedBy?.name ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-[var(--fg-subtle)]">
                    {formatRelative(match.createdAt)}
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

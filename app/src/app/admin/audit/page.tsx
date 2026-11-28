/**
 * src/app/admin/audit/page.tsx — nhật ký thao tác.
 *
 * Hệ thống này giữ đồ của người khác. Khi có tranh chấp — "em nộp cái máy tính
 * rồi mà sao giờ không thấy" — thứ trả lời được câu hỏi đó không phải trí nhớ
 * của ai, mà là những dòng dưới đây.
 *
 * Nhật ký chỉ đọc, không sửa, không xoá. Một nhật ký xoá được thì không còn là
 * nhật ký.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { ScrollText } from 'lucide-react'
import { listAuditLogs } from '@/server/services/audit'
import { ROLE_META } from '@/config/taxonomy'
import { formatDateTime, formatRelative } from '@/lib/format'
import { Badge, Card, EmptyState } from '@/components/ui/primitives'

export const metadata: Metadata = { title: 'Nhật ký' }
export const dynamic = 'force-dynamic'

/** Nhãn tiếng Việt cho từng loại hành động. */
const ACTION_LABEL: Record<
  string,
  { label: string; tone: 'neutral' | 'brand' | 'success' | 'danger' | 'warning' }
> = {
  'item.create': { label: 'Đăng tin', tone: 'brand' },
  'item.update': { label: 'Sửa tin', tone: 'neutral' },
  'item.delete': { label: 'Xoá tin', tone: 'danger' },
  'item.status': { label: 'Đổi trạng thái tin', tone: 'warning' },
  'match.confirm': { label: 'Xác nhận ghép nối', tone: 'success' },
  'match.reject': { label: 'Bác bỏ ghép nối', tone: 'neutral' },
  'match.rescan': { label: 'Quét lại ghép nối', tone: 'neutral' },
  'claim.create': { label: 'Gửi yêu cầu nhận đồ', tone: 'brand' },
  'claim.approve': { label: 'Duyệt yêu cầu', tone: 'success' },
  'claim.reject': { label: 'Từ chối yêu cầu', tone: 'danger' },
  'claim.handover': { label: 'Bàn giao đồ', tone: 'success' },
  'user.role': { label: 'Đổi quyền người dùng', tone: 'warning' },
  'user.signup': { label: 'Tạo tài khoản', tone: 'neutral' },
  'location.create': { label: 'Thêm vị trí', tone: 'neutral' },
  'location.update': { label: 'Sửa vị trí', tone: 'neutral' },
  'qr.generate': { label: 'Sinh mã QR', tone: 'neutral' },
  'qr.scan': { label: 'Quét mã QR', tone: 'neutral' },
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string; entity?: string }>
}) {
  const { cursor, entity } = await searchParams
  const { items, nextCursor } = await listAuditLogs({ cursor, entity, take: 60 })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Nhật ký thao tác</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
          Ai làm gì, lúc nào, trên bản ghi nào. Nhật ký không sửa và không xoá được — kể cả với tài
          khoản quản trị.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ScrollText />}
          title="Chưa có ghi nhận nào"
          description="Nhật ký bắt đầu ghi từ thao tác đầu tiên trên hệ thống."
        />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left">
                  {['Thời gian', 'Người làm', 'Hành động', 'Đối tượng', 'Chi tiết', 'IP'].map(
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
                {items.map((log) => {
                  const meta = ACTION_LABEL[log.action] ?? {
                    label: log.action,
                    tone: 'neutral' as const,
                  }
                  return (
                    <tr
                      key={log.id}
                      className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--card-hover)]"
                    >
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap text-[var(--fg-muted)]">
                        <span title={formatDateTime(log.createdAt)}>
                          {formatRelative(log.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        {log.actor ? (
                          <>
                            <p className="text-xs font-medium">
                              {log.actor.name ?? log.actor.email}
                            </p>
                            <p className="text-[11px] text-[var(--fg-subtle)]">
                              {ROLE_META[log.actor.role].label}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-[var(--fg-subtle)]">hệ thống</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge size="sm" tone={meta.tone}>
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--fg-muted)]">
                        {log.entity}
                        {log.entityId ? `#${log.entityId.slice(-6)}` : ''}
                      </td>
                      <td className="max-w-72 truncate px-4 py-2.5 font-mono text-[11px] text-[var(--fg-subtle)]">
                        {log.after ? JSON.stringify(log.after) : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--fg-subtle)]">
                        {log.ip ?? '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>

          {nextCursor && (
            <div className="flex justify-center">
              <Link
                href={`/admin/audit?cursor=${nextCursor}${entity ? `&entity=${entity}` : ''}`}
                className="glass glass-hover rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Xem thêm
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/**
 * src/app/admin/claims/[id]/page.tsx — màn hình xét duyệt một yêu cầu.
 *
 * Đây là màn hình quan trọng nhất của cả hệ thống với giám thị. Nó phải trả
 * lời được ba câu, theo đúng thứ tự đó, mà không phải cuộn đi cuộn lại:
 *
 *   1. Món đồ này trông thế nào, và người đăng đã mô tả những gì?
 *   2. Người xin nhận trả lời ra sao, có khớp không?
 *   3. Tôi bấm gì bây giờ?
 *
 * Vì vậy bố cục là hai cột: bên trái là **bằng chứng**, bên phải là **quyết
 * định**. Không trộn lẫn hai thứ đó vào nhau.
 */

import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, ArrowLeft, MapPin, Tag, User } from 'lucide-react'
import { db } from '@/server/db'
import { requireStaff } from '@/server/session'
import { startVerifying } from '@/server/services/claims'
import { CATEGORY_META, CLAIM_STATUS_META, COLOR_META, STORAGE_STATE_META } from '@/config/taxonomy'
import { formatDateTime, formatRelative } from '@/lib/format'
import { Avatar, Badge, Card } from '@/components/ui/primitives'
import { ClaimDecisionPanel } from '@/components/admin/claim-decision-panel'

export const metadata: Metadata = { title: 'Xét duyệt yêu cầu' }
export const dynamic = 'force-dynamic'

export default async function AdminClaimDetail({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, staff] = await Promise.all([params, requireStaff()])

  const claim = await db.claim.findUnique({
    where: { id },
    include: {
      claimant: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          phone: true,
          points: true,
          class: { select: { name: true } },
          _count: { select: { claims: true } },
        },
      },
      reviewedBy: { select: { name: true } },
      item: {
        include: {
          images: { orderBy: { order: 'asc' } },
          location: { select: { name: true, code: true, building: true, floor: true } },
          storageLocation: { select: { name: true } },
          reporter: { select: { name: true, class: { select: { name: true } } } },
        },
      },
    },
  })

  if (!claim) notFound()

  // Mở trang này = tiếp nhận yêu cầu. Chuyển PENDING sang VERIFYING để người
  // khác biết đã có người đang xử lý, tránh hai giám thị làm trùng nhau.
  if (claim.status === 'PENDING') {
    await startVerifying(claim.id, staff.id).catch(() => {})
  }

  const answers = claim.answers as Array<{ question: string; answer: string }>
  const otherClaims = await db.claim.count({
    where: {
      itemId: claim.itemId,
      id: { not: claim.id },
      status: { in: ['PENDING', 'VERIFYING'] },
    },
  })

  return (
    <div className="space-y-6">
      <Link
        href="/admin/claims"
        className="inline-flex items-center gap-2 text-sm text-[var(--fg-muted)] hover:text-[var(--fg)]"
      >
        <ArrowLeft className="size-4" />
        Về danh sách yêu cầu
      </Link>

      {otherClaims > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/8 px-5 py-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-semibold">
              Còn {otherClaims} người nữa cũng nhận là chủ món đồ này
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
              Đọc hết các yêu cầu trước khi duyệt. Duyệt một yêu cầu sẽ tự động từ chối những yêu
              cầu còn lại cho cùng món đồ.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* ── Cột trái: bằng chứng ─────────────────────── */}
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="border-b border-[var(--border)] p-5">
              <p className="text-xs font-semibold text-[var(--fg-subtle)]">MÓN ĐỒ ĐANG XÉT</p>
              <h2 className="mt-2 text-xl font-bold">{claim.item.title}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge size="sm" className="font-mono">
                  {claim.item.publicId}
                </Badge>
                <Badge size="sm" className={CATEGORY_META[claim.item.category].className}>
                  {CATEGORY_META[claim.item.category].label}
                </Badge>
                {claim.item.colorTag && (
                  <Badge size="sm">{COLOR_META[claim.item.colorTag].label}</Badge>
                )}
                <Badge size="sm" className={STORAGE_STATE_META[claim.item.storageState].className}>
                  {STORAGE_STATE_META[claim.item.storageState].label}
                </Badge>
              </div>
            </div>

            {claim.item.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
                {claim.item.images.map((image) => (
                  <div
                    key={image.id}
                    className="relative aspect-square overflow-hidden rounded-lg bg-[var(--bg-sunken)]"
                  >
                    <Image src={image.url} alt="" fill sizes="200px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}

            <dl className="space-y-3 p-5 text-sm">
              <div>
                <dt className="text-xs text-[var(--fg-subtle)]">Mô tả của người đăng</dt>
                <dd className="mt-1 leading-relaxed whitespace-pre-wrap">
                  {claim.item.description}
                </dd>
              </div>

              {claim.item.distinguishingMarks && (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Tag className="size-3.5" />
                    DẤU HIỆU RIÊNG — dùng để đối chiếu
                  </dt>
                  <dd className="mt-1.5 leading-relaxed">{claim.item.distinguishingMarks}</dd>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
                    <MapPin className="size-3.5" />
                    Nhặt được tại
                  </dt>
                  <dd className="mt-1">
                    {claim.item.location?.name ?? '—'}
                    {claim.item.location?.building ? ` · Toà ${claim.item.location.building}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--fg-subtle)]">Thời điểm</dt>
                  <dd className="mt-1">{formatDateTime(claim.item.occurredAt)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
                    <User className="size-3.5" />
                    Người nhặt được
                  </dt>
                  <dd className="mt-1">
                    {claim.item.reporter?.name ?? claim.item.contactName}
                    {claim.item.reporter?.class ? ` (${claim.item.reporter.class.name})` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--fg-subtle)]">Đang giữ ở</dt>
                  <dd className="mt-1">
                    {claim.item.storageLocation?.name ?? claim.item.holderName ?? 'Chưa ghi rõ'}
                  </dd>
                </div>
              </div>

              {claim.item.storageNote && (
                <div>
                  <dt className="text-xs text-[var(--fg-subtle)]">Ghi chú bàn giao</dt>
                  <dd className="mt-1">{claim.item.storageNote}</dd>
                </div>
              )}
            </dl>
          </Card>

          {/* ── Câu trả lời xác minh ─────────────────── */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold">Câu trả lời của người xin nhận</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
              So từng câu với mô tả và với món đồ thật đang cầm trên tay. Một câu đúng chi tiết mà
              tin gốc không hề nhắc tới là bằng chứng mạnh nhất.
            </p>

            <dl className="mt-4 space-y-4">
              {answers.map((answer, index) => (
                <div key={index} className="rounded-xl bg-[var(--bg-sunken)]/50 px-4 py-3">
                  <dt className="text-xs text-[var(--fg-subtle)]">
                    {index + 1}. {answer.question}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed">{answer.answer}</dd>
                </div>
              ))}
            </dl>

            {claim.message && (
              <div className="mt-4 border-t border-[var(--border)] pt-4">
                <p className="text-xs text-[var(--fg-subtle)]">Lời nhắn</p>
                <p className="mt-1 text-sm leading-relaxed">{claim.message}</p>
              </div>
            )}
          </Card>
        </div>

        {/* ── Cột phải: quyết định ────────────────────── */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="text-xs font-semibold text-[var(--fg-subtle)]">NGƯỜI XIN NHẬN</p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={claim.claimant.name} src={claim.claimant.image} size={44} />
              <div className="min-w-0">
                <p className="truncate font-medium">{claim.claimant.name}</p>
                <p className="text-sm text-[var(--fg-subtle)]">
                  {claim.claimant.class?.name ?? 'Chưa cập nhật lớp'}
                </p>
              </div>
            </div>
            <dl className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--fg-subtle)]">Email</dt>
                <dd className="truncate">{claim.claimant.email}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--fg-subtle)]">Điện thoại</dt>
                <dd>{claim.claimant.phone ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--fg-subtle)]">Điểm việc tốt</dt>
                <dd className="font-mono">{claim.claimant.points}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--fg-subtle)]">Số yêu cầu đã gửi</dt>
                <dd className="font-mono">{claim.claimant._count.claims}</dd>
              </div>
            </dl>
            {claim.claimant._count.claims > 5 && (
              <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
                Bạn này đã gửi khá nhiều yêu cầu. Không nhất thiết là dấu hiệu xấu, nhưng đáng xem
                lại lịch sử trước khi duyệt.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[var(--fg-subtle)]">TRẠNG THÁI</p>
              <Badge size="sm" className={CLAIM_STATUS_META[claim.status].className}>
                {CLAIM_STATUS_META[claim.status].label}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-[var(--fg-subtle)]">
              Gửi {formatRelative(claim.createdAt)}
              {claim.reviewedBy ? ` · xử lý bởi ${claim.reviewedBy.name}` : ''}
            </p>

            <div className="mt-5">
              <ClaimDecisionPanel
                claimId={claim.id}
                status={claim.status}
                handoverCode={claim.handoverCode}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/**
 * src/app/(app)/tin/[id]/page.tsx — trang chi tiết một tin.
 *
 * `[id]` nhận cả cuid lẫn publicId ("L001"), nên link ngắn đọc qua loa được
 * vẫn mở đúng trang.
 *
 * Quyền xem thông tin liên hệ được quyết định ở **server**, trong chính file
 * này. Không gửi số điện thoại xuống rồi ẩn bằng CSS — ai mở DevTools cũng
 * đọc được. Dữ liệu không được phép thấy thì không rời khỏi server.
 */

import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  Building2,
  Clock,
  Eye,
  Hash,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Tag,
  User,
} from 'lucide-react'
import { db } from '@/server/db'
import {
  buildVerificationQuestions,
  bumpViewCount,
  getItem,
  getItemMatches,
} from '@/server/services/items'
import { getCurrentUser, hasRole } from '@/server/session'
import {
  CATEGORY_META,
  COLOR_META,
  ITEM_KIND_META,
  ITEM_STATUS_META,
  STORAGE_STATE_META,
} from '@/config/taxonomy'
import { formatDateTime, formatRelative, maskEmail, maskPhone } from '@/lib/format'
import { Avatar, Badge, Card, Container } from '@/components/ui/primitives'
import { MatchList } from '@/components/item/match-list'
import { ClaimDialog } from '@/components/item/claim-dialog'
import { JustPostedBanner } from '@/components/item/just-posted-banner'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const item = await getItem(id)
  if (!item) return { title: 'Không tìm thấy tin' }
  return {
    title: `${item.publicId} · ${item.title}`,
    description: item.description.slice(0, 160),
    openGraph: {
      title: item.title,
      description: item.description.slice(0, 160),
      images: item.images[0] ? [{ url: item.images[0].url }] : undefined,
    },
  }
}

export default async function ItemDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ 'vua-dang'?: string }>
}) {
  const [{ id }, query, user] = await Promise.all([params, searchParams, getCurrentUser()])

  const item = await getItem(id)
  if (!item) notFound()

  const [matches, claim] = await Promise.all([
    getItemMatches(item.id),
    user
      ? db.claim.findFirst({
          where: { itemId: item.id, claimantId: user.id },
          select: { id: true, status: true, handoverCode: true },
          orderBy: { createdAt: 'desc' },
        })
      : null,
  ])

  void bumpViewCount(item.id)

  const isOwner = user?.id === item.reporterId
  const isStaff = hasRole(user, 'SUPERVISOR')
  const canDecideMatch = Boolean(isOwner || isStaff)

  /**
   * Ai được xem thông tin liên hệ đầy đủ:
   *   - chính người đăng tin
   *   - giám thị trở lên
   *   - người đăng tin ở PHÍA BÊN KIA của một cặp ghép nối đã xác nhận
   *
   * Chú ý điều kiện thứ ba. Bản đầu tiên chỉ kiểm "tin này có cặp nào
   * CONFIRMED không", nghĩa là mọi người đã đăng nhập đều thấy số điện thoại
   * đầy đủ ngay khi hai người khác xác nhận với nhau. Đây là một lỗi IDOR
   * (Insecure Direct Object Reference) — truy cập dữ liệu không thuộc về mình
   * chỉ vì hệ thống quên hỏi "bạn có liên quan không".
   */
  const isMatchedParty = user
    ? (await db.matchCandidate.count({
        where: {
          status: 'CONFIRMED',
          OR: [
            { lostItemId: item.id, foundItem: { reporterId: user.id } },
            { foundItemId: item.id, lostItem: { reporterId: user.id } },
          ],
        },
      })) > 0
    : false

  const canSeeContact = Boolean(isOwner || isStaff || isMatchedParty)

  const kindMeta = ITEM_KIND_META[item.kind]
  const statusMeta = ITEM_STATUS_META[item.status]
  const categoryMeta = CATEGORY_META[item.category]

  return (
    <Container size="wide" className="py-10 sm:py-14">
      {query['vua-dang'] && (
        <JustPostedBanner matchCount={matches.length} publicId={item.publicId} />
      )}

      <nav
        className="mb-6 flex items-center gap-2 text-sm text-[var(--fg-subtle)]"
        aria-label="Đường dẫn"
      >
        <Link href="/tin" className="hover:text-[var(--fg)]">
          Danh sách đồ
        </Link>
        <span>/</span>
        <span className="font-mono">{item.publicId}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          {/* ── Ảnh ─────────────────────────────────────── */}
          {item.images.length > 0 ? (
            <div className="grid gap-3">
              <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-[var(--bg-sunken)]">
                <Image
                  src={item.images[0]!.url}
                  alt={item.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                />
              </div>
              {item.images.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {item.images.slice(1).map((image) => (
                    <div
                      key={image.id}
                      className="relative aspect-square overflow-hidden rounded-xl bg-[var(--bg-sunken)]"
                    >
                      <Image src={image.url} alt="" fill sizes="20vw" className="object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-grid flex aspect-[16/9] items-center justify-center rounded-3xl border border-dashed border-[var(--border-strong)]">
              <p className="text-sm text-[var(--fg-subtle)]">Tin này không có ảnh</p>
            </div>
          )}

          {/* ── Tiêu đề ─────────────────────────────────── */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={item.kind === 'LOST' ? 'danger' : 'success'}>{kindMeta.label}</Badge>
              <Badge className={statusMeta.className}>{statusMeta.label}</Badge>
              <Badge className={categoryMeta.className}>{categoryMeta.label}</Badge>
              {item.colorTag && (
                <Badge>
                  <span
                    className="size-2.5 rounded-full ring-1 ring-white/25"
                    style={{
                      background:
                        COLOR_META[item.colorTag].swatch === 'conic'
                          ? 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)'
                          : COLOR_META[item.colorTag].swatch,
                    }}
                  />
                  {COLOR_META[item.colorTag].label}
                </Badge>
              )}
              {item.isSensitive && (
                <Badge tone="danger">
                  <ShieldAlert className="size-3.5" />
                  Giấy tờ tuỳ thân
                </Badge>
              )}
            </div>

            <h1 className="text-2xl font-bold sm:text-4xl">{item.title}</h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--fg-subtle)]">
              <span className="flex items-center gap-1.5 font-mono">
                <Hash className="size-3.5" />
                {item.publicId}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5" />
                Đăng {formatRelative(item.createdAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="size-3.5" />
                {item.viewCount} lượt xem
              </span>
            </div>
          </header>

          {/* ── Mô tả ───────────────────────────────────── */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Mô tả</h2>
            <p className="leading-relaxed whitespace-pre-wrap text-[var(--fg-muted)]">
              {item.description}
            </p>

            {item.distinguishingMarks && !item.isSensitive && (
              <div className="mt-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-sunken)]/50 px-5 py-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-subtle)]">
                  <Tag className="size-3.5" />
                  DẤU HIỆU RIÊNG
                </p>
                <p className="mt-1.5 text-sm leading-relaxed">{item.distinguishingMarks}</p>
              </div>
            )}

            {item.distinguishingMarks && item.isSensitive && (
              <p className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/8 px-5 py-4 text-sm text-amber-200/90">
                Đây là giấy tờ tuỳ thân nên dấu hiệu nhận dạng được giữ kín. Chỉ giám thị thấy được,
                và nó dùng để đối chiếu khi có người tới nhận.
              </p>
            )}
          </section>

          {/* ── Thời gian và vị trí ─────────────────────── */}
          <section className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-subtle)]">
                <MapPin className="size-3.5" />
                {item.kind === 'LOST' ? 'NƠI NGHI LÀM RƠI' : 'NƠI NHẶT ĐƯỢC'}
              </p>
              <p className="mt-2 font-medium">{item.location?.name ?? 'Chưa xác định'}</p>
              {item.location && (
                <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
                  {item.location.building ? `Toà ${item.location.building}` : ''}
                  {item.location.floor != null ? ` · Tầng ${item.location.floor}` : ''}
                  {` · Mã ${item.location.code}`}
                </p>
              )}
              {item.locationNote && (
                <p className="mt-2 text-sm text-[var(--fg-muted)]">{item.locationNote}</p>
              )}
              <Link
                href={`/ban-do?vitri=${item.location?.id ?? ''}`}
                className="text-aqua-400 mt-3 inline-block text-sm hover:underline"
              >
                Xem trên bản đồ trường
              </Link>
            </Card>

            <Card className="p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-subtle)]">
                <Clock className="size-3.5" />
                {item.kind === 'LOST' ? 'MẤT VÀO LÚC' : 'NHẶT ĐƯỢC LÚC'}
              </p>
              <p className="mt-2 font-medium">{formatDateTime(item.occurredAt)}</p>
              <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
                {formatRelative(item.occurredAt)}
              </p>

              {item.kind === 'FOUND' && (
                <div className="mt-4 border-t border-[var(--border)] pt-3">
                  <p className="text-xs font-semibold text-[var(--fg-subtle)]">MÓN ĐỒ ĐANG Ở ĐÂU</p>
                  <Badge className={`mt-2 ${STORAGE_STATE_META[item.storageState].className}`}>
                    {STORAGE_STATE_META[item.storageState].label}
                  </Badge>
                  {item.storageLocation && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--fg-muted)]">
                      <Building2 className="size-3.5" />
                      {item.storageLocation.name}
                    </p>
                  )}
                  {item.storageNote && (
                    <p className="mt-1.5 text-sm text-[var(--fg-muted)]">{item.storageNote}</p>
                  )}
                </div>
              )}
            </Card>
          </section>

          {/* ── Gợi ý ghép nối ──────────────────────────── */}
          <MatchList matches={matches} canDecide={canDecideMatch} />
        </div>

        {/* ── Cột phải ──────────────────────────────────── */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="text-xs font-semibold text-[var(--fg-subtle)]">NGƯỜI ĐĂNG TIN</p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar
                name={item.reporter?.name ?? item.contactName}
                src={item.reporter?.image}
                size={42}
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{item.reporter?.name ?? item.contactName}</p>
                <p className="text-sm text-[var(--fg-subtle)]">
                  {item.contactClass ?? 'Chưa cập nhật lớp'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4 text-sm">
              {item.contactPhone && (
                <p className="flex items-center gap-2 text-[var(--fg-muted)]">
                  <Phone className="size-3.5 shrink-0" />
                  {canSeeContact ? (
                    <a href={`tel:${item.contactPhone}`} className="hover:underline">
                      {item.contactPhone}
                    </a>
                  ) : (
                    <span className="font-mono">{maskPhone(item.contactPhone)}</span>
                  )}
                </p>
              )}
              {item.contactEmail && (
                <p className="flex items-center gap-2 text-[var(--fg-muted)]">
                  <Mail className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {canSeeContact ? item.contactEmail : maskEmail(item.contactEmail)}
                  </span>
                </p>
              )}
              {item.kind === 'FOUND' && item.holderName && (
                <p className="flex items-center gap-2 text-[var(--fg-muted)]">
                  <User className="size-3.5 shrink-0" />
                  Người giữ: {item.holderName}
                </p>
              )}
            </div>

            {!canSeeContact && (item.contactPhone || item.contactEmail) && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
                Số điện thoại được che bớt để tránh bị làm phiền. Nó hiện đầy đủ khi hai bên đã xác
                nhận ghép nối, hoặc khi giám thị mở tin này.
              </p>
            )}
          </Card>

          {/* ── Hành động ─────────────────────────────── */}
          {item.kind === 'FOUND' && item.status !== 'RETURNED' && (
            <Card className="space-y-3 p-5">
              {!user ? (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--fg-muted)]">
                    Đăng nhập để gửi yêu cầu nhận lại món đồ này.
                  </p>
                  <Link
                    href={`/dang-nhap?callbackUrl=/tin/${item.publicId}`}
                    className="from-brand-600 to-aqua-500 inline-flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r text-sm font-semibold text-white"
                  >
                    Đăng nhập
                  </Link>
                </div>
              ) : claim ? (
                <ClaimStatusBox
                  status={claim.status}
                  code={claim.handoverCode}
                  claimId={claim.id}
                />
              ) : (
                <ClaimDialog
                  itemId={item.id}
                  itemTitle={item.title}
                  questions={buildVerificationQuestions(item)}
                  disabled={isOwner}
                  disabledReason="Bạn là người đăng tin này nên không cần gửi yêu cầu nhận."
                />
              )}
            </Card>
          )}

          {(isOwner || isStaff) && (
            <Card className="space-y-2.5 p-5">
              <p className="text-xs font-semibold text-[var(--fg-subtle)]">QUẢN LÝ TIN</p>
              <Link
                href={`/tin/${item.publicId}/sua`}
                className="block rounded-lg px-3 py-2 text-sm text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
              >
                Sửa nội dung tin
              </Link>
              {isStaff && (
                <Link
                  href={`/admin/items?q=${item.publicId}`}
                  className="block rounded-lg px-3 py-2 text-sm text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
                >
                  Mở trong khu quản trị
                </Link>
              )}
            </Card>
          )}

          <Card className="p-5">
            <p className="text-xs font-semibold text-[var(--fg-subtle)]">CÙNG LOẠI</p>
            <Link
              href={`/tin?category=${item.category}&kind=${item.kind === 'LOST' ? 'FOUND' : 'LOST'}`}
              className="text-brand-400 mt-2 block text-sm hover:underline"
            >
              Xem mọi tin {item.kind === 'LOST' ? 'nhặt được' : 'báo mất'} thuộc nhóm{' '}
              {categoryMeta.label.toLowerCase()}
            </Link>
          </Card>
        </aside>
      </div>
    </Container>
  )
}

function ClaimStatusBox({
  status,
  code,
  claimId,
}: {
  status: string
  code: string | null
  claimId: string
}) {
  const map: Record<string, { title: string; body: string; tone: string }> = {
    PENDING: {
      title: 'Yêu cầu của bạn đang chờ',
      body: 'Giám thị sẽ xem trong giờ hành chính và báo lại cho bạn qua thông báo.',
      tone: 'border-[var(--border-strong)]',
    },
    VERIFYING: {
      title: 'Giám thị đang xác minh',
      body: 'Câu trả lời của bạn đang được đối chiếu với món đồ.',
      tone: 'border-amber-500/30 bg-amber-500/8',
    },
    APPROVED: {
      title: 'Đã duyệt — tới nhận đồ',
      body: 'Đọc mã bên dưới cho giám thị ở văn phòng để nhận lại món đồ.',
      tone: 'border-emerald-500/30 bg-emerald-500/8',
    },
    REJECTED: {
      title: 'Yêu cầu chưa được duyệt',
      body: 'Thông tin xác minh chưa khớp. Bạn có thể gặp trực tiếp giám thị để bổ sung.',
      tone: 'border-red-500/30 bg-red-500/8',
    },
    HANDED_OVER: {
      title: 'Đã bàn giao',
      body: 'Món đồ đã về tay bạn. Chúc mừng.',
      tone: 'border-emerald-500/30 bg-emerald-500/8',
    },
    CANCELLED: {
      title: 'Yêu cầu đã huỷ',
      body: 'Bạn đã huỷ yêu cầu này.',
      tone: 'border-[var(--border-strong)]',
    },
  }
  const info = map[status] ?? map.PENDING!

  return (
    <div className={`rounded-xl border px-5 py-4 ${info.tone}`}>
      <p className="text-sm font-semibold">{info.title}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">{info.body}</p>
      {status === 'APPROVED' && code && (
        <div className="mt-4 rounded-lg bg-[var(--bg-sunken)] px-4 py-3 text-center">
          <p className="text-[11px] text-[var(--fg-subtle)]">MÃ BÀN GIAO</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-[0.3em] text-emerald-300">
            {code}
          </p>
        </div>
      )}
      <Link
        href={`/toi/yeu-cau/${claimId}`}
        className="text-brand-400 mt-3 inline-block text-xs hover:underline"
      >
        Xem chi tiết yêu cầu
      </Link>
    </div>
  )
}

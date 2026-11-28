/**
 * src/app/(app)/toi/page.tsx — trang cá nhân.
 *
 * Gom tất cả những gì thuộc về một người: tin đã đăng, yêu cầu nhận đồ, điểm
 * việc tốt, huy hiệu, và ô nối Telegram.
 *
 * `requireUser()` ném lỗi khi chưa đăng nhập; ở đây ta bắt lại và `redirect`
 * thay vì để lỗi nổ, vì chưa đăng nhập là chuyện bình thường chứ không phải
 * sự cố.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Award, Clock, Package, Send, Sparkles, Trophy } from 'lucide-react'
import { db } from '@/server/db'
import { requireUser } from '@/server/session'
import { getGoodDeeds } from '@/server/services/gamification'
import { itemCardSelect } from '@/server/services/items'
import { CLAIM_STATUS_META, ROLE_META } from '@/config/taxonomy'
import { formatRelative } from '@/lib/format'
import { Avatar, Badge, Card, Container, EmptyState } from '@/components/ui/primitives'
import { Counter } from '@/components/motion/counter'
import { Reveal } from '@/components/motion/reveal'
import { ItemCard } from '@/components/item/item-card'
import { TelegramLinkForm } from '@/components/forms/telegram-link-form'

export const metadata: Metadata = { title: 'Trang cá nhân', robots: { index: false } }

export default async function ProfilePage() {
  const session = await requireUser().catch(() => null)
  if (!session) redirect('/dang-nhap?callbackUrl=/toi')

  const [user, items, claims, deeds] = await Promise.all([
    db.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        points: true,
        telegramChatId: true,
        createdAt: true,
        class: { select: { name: true } },
        badges: { select: { earnedAt: true, badge: true }, orderBy: { earnedAt: 'desc' } },
        _count: {
          select: {
            reportedItems: true,
            claims: true,
            notifications: { where: { isRead: false } },
          },
        },
      },
    }),
    db.item.findMany({
      where: { reporterId: session.id },
      select: itemCardSelect,
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    db.claim.findMany({
      where: { claimantId: session.id },
      select: {
        id: true,
        status: true,
        createdAt: true,
        handoverCode: true,
        item: { select: { publicId: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    getGoodDeeds(session.id, 12),
  ])

  if (!user) redirect('/dang-nhap')

  const returnedCount = await db.item.count({
    where: { reporterId: user.id, kind: 'FOUND', status: 'RETURNED' },
  })

  return (
    <Container size="wide" className="py-12 sm:py-16">
      {/* ── Đầu trang ─────────────────────────────────── */}
      <Card className="overflow-hidden">
        <div className="from-brand-600/20 to-aqua-500/10 bg-grid-sm flex flex-col items-start gap-5 bg-gradient-to-br p-6 sm:flex-row sm:items-center sm:p-8">
          <Avatar name={user.name} src={user.image} size={80} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{user.name ?? 'Chưa đặt tên'}</h1>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">{user.email}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="brand" size="sm">
                {ROLE_META[user.role].label}
              </Badge>
              {user.class && <Badge size="sm">Lớp {user.class.name}</Badge>}
              <Badge size="sm">Tham gia {formatRelative(user.createdAt)}</Badge>
            </div>
          </div>
          <div className="text-center">
            <p className="font-mono text-4xl font-bold text-amber-300 tabular-nums">
              <Counter value={user.points} />
            </p>
            <p className="text-xs text-[var(--fg-subtle)]">điểm việc tốt</p>
          </div>
        </div>

        <dl className="grid grid-cols-2 divide-x divide-[var(--border)] border-t border-[var(--border)] sm:grid-cols-4">
          {[
            ['Tin đã đăng', user._count.reportedItems, Package],
            ['Đồ đã trả về chủ', returnedCount, Sparkles],
            ['Yêu cầu nhận đồ', user._count.claims, Clock],
            ['Huy hiệu', user.badges.length, Award],
          ].map(([label, value, Icon]) => {
            const IconComponent = Icon as typeof Package
            return (
              <div key={label as string} className="px-5 py-4">
                <dt className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
                  <IconComponent className="size-3.5" />
                  {label as string}
                </dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums">
                  {value as number}
                </dd>
              </div>
            )
          })}
        </dl>
      </Card>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-8">
          {/* ── Tin của tôi ──────────────────────────── */}
          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Tin của tôi</h2>
              <Link href="/toi/tin-cua-toi" className="text-brand-400 text-sm hover:underline">
                Xem tất cả
              </Link>
            </div>

            {items.length === 0 ? (
              <EmptyState
                icon={<Package />}
                title="Bạn chưa đăng tin nào"
                description="Mất đồ thì báo, nhặt được thì đăng. Cả hai đều mất chưa tới hai phút."
                action={
                  <div className="flex gap-3">
                    <Link
                      href="/bao-mat"
                      className="glass glass-hover rounded-xl px-5 py-2.5 text-sm font-medium"
                    >
                      Báo mất đồ
                    </Link>
                    <Link
                      href="/bao-nhat"
                      className="from-brand-600 to-aqua-500 rounded-xl bg-gradient-to-r px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      Báo nhặt được
                    </Link>
                  </div>
                }
                className="mt-4"
              />
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* ── Yêu cầu nhận đồ ──────────────────────── */}
          <section>
            <h2 className="text-lg font-semibold">Yêu cầu nhận lại đồ</h2>
            {claims.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--fg-muted)]">
                Bạn chưa gửi yêu cầu nào. Khi thấy món đồ của mình trong danh sách nhặt được, mở tin
                ra và bấm &ldquo;Đây là đồ của tôi&rdquo;.
              </p>
            ) : (
              <Card className="mt-4 divide-y divide-[var(--border)] overflow-hidden">
                {claims.map((claim) => (
                  <Link
                    key={claim.id}
                    href={`/toi/yeu-cau/${claim.id}`}
                    className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--card-hover)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{claim.item.title}</p>
                      <p className="text-xs text-[var(--fg-subtle)]">
                        <span className="font-mono">{claim.item.publicId}</span> ·{' '}
                        {formatRelative(claim.createdAt)}
                      </p>
                    </div>
                    {claim.status === 'APPROVED' && claim.handoverCode && (
                      <span className="hidden font-mono text-sm font-bold tracking-[0.2em] text-emerald-300 sm:block">
                        {claim.handoverCode}
                      </span>
                    )}
                    <Badge size="sm" className={CLAIM_STATUS_META[claim.status].className}>
                      {CLAIM_STATUS_META[claim.status].label}
                    </Badge>
                  </Link>
                ))}
              </Card>
            )}
          </section>
        </div>

        {/* ── Cột phải ──────────────────────────────── */}
        <div className="space-y-6">
          <Reveal direction="right">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Trophy className="size-4.5 text-amber-400" />
                Huy hiệu của bạn
              </h2>
              {user.badges.length === 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Chưa có huy hiệu nào. Huy hiệu đầu tiên đến khi bạn đăng tin nhặt được đồ lần đầu.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {user.badges.map(({ badge, earnedAt }) => (
                    <li key={badge.id} className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/25 to-amber-600/10 text-sm font-bold text-amber-300">
                        {badge.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{badge.name}</p>
                        <p className="text-xs text-[var(--fg-subtle)]">
                          {badge.description} · nhận {formatRelative(earnedAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </Reveal>

          <Reveal direction="right" delay={0.08}>
            <Card className="p-5">
              <h2 className="font-semibold">Nhật ký việc tốt</h2>
              {deeds.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--fg-muted)]">Chưa có ghi nhận nào.</p>
              ) : (
                <ol className="mt-4 space-y-2.5">
                  {deeds.map((deed) => (
                    <li key={deed.id} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-amber-300 tabular-nums">
                        +{deed.points}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[var(--fg-muted)]">{deed.reason}</p>
                        {deed.item && (
                          <Link
                            href={`/tin/${deed.item.publicId}`}
                            className="text-brand-400 text-xs hover:underline"
                          >
                            {deed.item.publicId} · {deed.item.title}
                          </Link>
                        )}
                        <p className="text-[11px] text-[var(--fg-subtle)]">
                          {formatRelative(deed.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </Reveal>

          <Reveal direction="right" delay={0.16}>
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Send className="text-aqua-400 size-4.5" />
                Nhận thông báo qua Telegram
              </h2>
              <TelegramLinkForm current={user.telegramChatId} />
            </Card>
          </Reveal>
        </div>
      </div>
    </Container>
  )
}

/**
 * src/app/page.tsx — trang chủ.
 *
 * Đây là Server Component: nó gọi thẳng vào database, không đi qua API nào cả.
 * Toàn bộ HTML được dựng ở server rồi gửi xuống, nên trang hiện nội dung thật
 * ngay ở lần vẽ đầu tiên — không có khoảnh khắc trang trắng chờ JavaScript.
 *
 * Những phần cần tương tác (hero có parallax, demo ghép nối) được tách ra
 * thành Client Component riêng. Ranh giới nằm đúng ở chỗ cần tương tác, không
 * rộng hơn một dòng nào.
 */

import Link from 'next/link'
import { ArrowRight, MapPin, Trophy } from 'lucide-react'
import { db } from '@/server/db'
import { getHotspots, getStats, itemCardSelect } from '@/server/services/items'
import { getLeaderboard } from '@/server/services/gamification'
import { Container, SectionHeading, Badge, Avatar } from '@/components/ui/primitives'
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal'
import { Hero, Marquee } from '@/components/home/hero'
import { HowItWorks, QuickActions } from '@/components/home/how-it-works'
import { ItemCard } from '@/components/item/item-card'
import { LOCATION_TYPE_META } from '@/config/taxonomy'

/** Trang chủ đọc số liệu sống, nên không cache tĩnh. */
export const revalidate = 30

export default async function HomePage() {
  const [stats, recent, hotspots, leaderboard] = await Promise.all([
    getStats(),
    db.item.findMany({
      where: { status: { in: ['ACTIVE', 'MATCHED'] } },
      select: itemCardSelect,
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    getHotspots(6),
    getLeaderboard(5),
  ])

  return (
    <>
      <Hero stats={stats} />

      <Marquee
        words={[
          'Máy tính Casio',
          'Bình giữ nhiệt',
          'Áo khoác đồng phục',
          'Thẻ học sinh',
          'Tai nghe',
          'Chìa khoá xe',
          'Hộp bút',
          'Kính cận',
          'Ô dù',
          'USB',
          'Ví tiền',
        ]}
      />

      <HowItWorks />

      {/* ── Tin mới nhất ──────────────────────────────────── */}
      <section className="py-20">
        <Container size="wide">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              eyebrow="Vừa đăng"
              title="Những món đang được tìm"
              description="Lướt qua một vòng. Biết đâu món đồ ai đó đang tìm lại đang nằm trong cặp của bạn."
            />
            <Link
              href="/tin"
              className="glass glass-hover group inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium"
            >
              Xem tất cả
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <Stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((item) => (
              <StaggerItem key={item.id}>
                <ItemCard item={item} className="h-full" />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* ── Điểm nóng và bảng vàng ────────────────────────── */}
      <section className="py-20">
        <Container size="wide">
          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal direction="left">
              <div className="glass h-full rounded-4xl p-7 sm:p-9">
                <div className="flex items-center gap-2.5">
                  <MapPin className="text-aqua-400 size-5" />
                  <p className="text-aqua-400 text-xs font-semibold tracking-[0.2em] uppercase">
                    Điểm nóng thất lạc
                  </p>
                </div>
                <h3 className="mt-4 text-2xl font-bold">Đồ hay biến mất ở đâu nhất</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Con số này không chỉ để xem cho biết. Nhà trường dùng nó để quyết định đặt tủ đồ
                  thất lạc ở đâu, và dán mã QR ở chỗ nào trước.
                </p>

                <ol className="mt-7 space-y-2.5">
                  {hotspots.map((spot, index) => {
                    const max = hotspots[0]?.count ?? 1
                    return (
                      <li key={spot.id} className="flex items-center gap-3.5">
                        <span className="w-5 shrink-0 text-right font-mono text-xs text-[var(--fg-subtle)]">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="truncate text-sm font-medium">{spot.name}</p>
                            <span className="shrink-0 font-mono text-xs text-[var(--fg-muted)] tabular-nums">
                              {spot.count} tin
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                            <div
                              className="from-aqua-500 to-brand-500 h-full rounded-full bg-gradient-to-r"
                              style={{ width: `${(spot.count / max) * 100}%` }}
                            />
                          </div>
                        </div>
                        <Badge size="sm" className="hidden shrink-0 sm:inline-flex">
                          {LOCATION_TYPE_META[spot.type].label}
                        </Badge>
                      </li>
                    )
                  })}
                </ol>

                <Link
                  href="/ban-do"
                  className="text-aqua-400 mt-7 inline-flex items-center gap-2 text-sm font-medium hover:underline"
                >
                  Mở bản đồ trường
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </Reveal>

            <Reveal direction="right">
              <div className="glass h-full rounded-4xl p-7 sm:p-9">
                <div className="flex items-center gap-2.5">
                  <Trophy className="size-5 text-amber-400" />
                  <p className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">
                    Bảng vàng trung thực
                  </p>
                </div>
                <h3 className="mt-4 text-2xl font-bold">Những bạn trả lại nhiều đồ nhất</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Điểm chỉ được cộng khi món đồ thật sự về tay chủ, không phải khi đăng tin. Trả lại
                  một món có giá trị hơn đăng mười tin.
                </p>

                <ol className="mt-7 space-y-2">
                  {leaderboard.map((person) => (
                    <li
                      key={person.id}
                      className="flex items-center gap-3.5 rounded-xl bg-[var(--bg-sunken)]/50 px-3.5 py-3"
                    >
                      <span
                        className={
                          person.rank <= 3
                            ? 'flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 font-mono text-xs font-bold text-amber-950'
                            : 'flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--card-hover)] font-mono text-xs text-[var(--fg-muted)]'
                        }
                      >
                        {person.rank}
                      </span>
                      <Avatar name={person.name} src={person.image} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{person.name}</p>
                        <p className="text-xs text-[var(--fg-subtle)]">
                          {person.className ?? 'Chưa cập nhật lớp'} · {person.foundCount} tin nhặt
                          được
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                        {person.points}
                      </span>
                    </li>
                  ))}
                </ol>

                <Link
                  href="/bang-vang"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-amber-400 hover:underline"
                >
                  Xem toàn bộ bảng vàng
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <QuickActions />
    </>
  )
}

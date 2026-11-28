/**
 * src/app/(app)/bang-vang/page.tsx — bảng vàng trung thực.
 *
 * Đây là phần "giáo dục ý thức" trong mục tiêu dự án, và nó chỉ có tác dụng
 * nếu thoả hai điều kiện:
 *
 *   1. **Điểm phải khó kiếm và khó gian.** Điểm chỉ cộng khi món đồ thật sự về
 *      tay chủ, sau khi giám thị bàn giao. Đăng tin không đủ.
 *   2. **Bảng phải nhìn thấy được.** Xếp hạng lớp quan trọng không kém xếp
 *      hạng cá nhân, vì thi đua ở trường phổ thông diễn ra theo lớp.
 */

import type { Metadata } from 'next'
import { Award, Medal, Trophy, Users } from 'lucide-react'
import { db } from '@/server/db'
import { getClassLeaderboard, getLeaderboard } from '@/server/services/gamification'
import { rules } from '@/config/site'
import { Avatar, Badge, Card, Container, SectionHeading } from '@/components/ui/primitives'
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal'
import { Counter } from '@/components/motion/counter'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Bảng vàng trung thực',
  description:
    'Những bạn đã trả lại nhiều đồ nhặt được nhất, và bảng xếp hạng theo lớp. Điểm chỉ được cộng khi món đồ về đúng tay chủ.',
}

export const revalidate = 120

const MEDAL_STYLES = [
  'bg-gradient-to-br from-amber-300 to-amber-600 text-amber-950',
  'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900',
  'bg-gradient-to-br from-orange-300 to-orange-700 text-orange-950',
]

export default async function HonorBoardPage() {
  const [people, classes, badges, totalReturned] = await Promise.all([
    getLeaderboard(20),
    getClassLeaderboard(12),
    db.badge.findMany({
      orderBy: [{ metric: 'asc' }, { threshold: 'asc' }],
      include: { _count: { select: { users: true } } },
    }),
    db.item.count({ where: { status: 'RETURNED' } }),
  ])

  return (
    <Container size="wide" className="py-12 sm:py-16">
      <div className="mb-10 flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5">
          <Trophy className="size-6 text-amber-300" />
        </div>
        <SectionHeading
          level={1}
          eyebrow="Bảng vàng"
          title="Trả lại đồ là một việc đáng được nhìn thấy"
          description={`Đã có ${totalReturned} món đồ về đúng tay chủ nhờ những bạn dưới đây. Điểm chỉ được cộng sau khi giám thị bàn giao xong — đăng mười tin không bằng trả lại một món.`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* ── Cá nhân ─────────────────────────────────── */}
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Medal className="size-5 text-amber-400" />
            Xếp hạng cá nhân
          </h2>

          {people.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--fg-muted)]">
              Chưa có ai trên bảng vàng. Bạn có thể là người đầu tiên.
            </Card>
          ) : (
            <>
              {/* Ba hạng đầu được nhấn mạnh bằng bục, giống lễ trao giải thật. */}
              <Stagger className="grid gap-3 sm:grid-cols-3">
                {people.slice(0, 3).map((person, index) => (
                  <StaggerItem key={person.id}>
                    <Card
                      className={cn(
                        'flex h-full flex-col items-center gap-3 p-6 text-center',
                        index === 0 && 'border-amber-500/35 bg-amber-500/6',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-9 items-center justify-center rounded-xl font-mono text-sm font-bold',
                          MEDAL_STYLES[index],
                        )}
                      >
                        {index + 1}
                      </span>
                      <Avatar name={person.name} src={person.image} size={64} />
                      <div>
                        <p className="font-semibold">{person.name}</p>
                        <p className="text-xs text-[var(--fg-subtle)]">
                          {person.className ?? 'Chưa cập nhật lớp'}
                        </p>
                      </div>
                      <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums">
                        <Counter value={person.points} />
                      </p>
                      <p className="text-[11px] text-[var(--fg-subtle)]">
                        {person.foundCount} tin nhặt được
                      </p>
                    </Card>
                  </StaggerItem>
                ))}
              </Stagger>

              <Card className="divide-y divide-[var(--border)] overflow-hidden">
                {people.slice(3).map((person) => (
                  <div key={person.id} className="flex items-center gap-3.5 px-5 py-3.5">
                    <span className="w-6 shrink-0 text-right font-mono text-sm text-[var(--fg-subtle)]">
                      {person.rank}
                    </span>
                    <Avatar name={person.name} src={person.image} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{person.name}</p>
                      <p className="text-xs text-[var(--fg-subtle)]">
                        {person.className ?? 'Chưa cập nhật lớp'} · {person.foundCount} tin nhặt
                        được
                      </p>
                    </div>
                    <div className="hidden shrink-0 gap-1 sm:flex">
                      {person.badges.slice(0, 3).map((badge) => (
                        <span
                          key={badge.code}
                          title={badge.name}
                          className="flex size-6 items-center justify-center rounded-md bg-[var(--card-hover)] text-[10px] font-bold text-amber-300"
                        >
                          {badge.name.slice(0, 1)}
                        </span>
                      ))}
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                      {person.points}
                    </span>
                  </div>
                ))}
              </Card>
            </>
          )}
        </div>

        {/* ── Lớp và huy hiệu ─────────────────────────── */}
        <div className="space-y-6">
          <Reveal direction="right">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Users className="text-aqua-400 size-4.5" />
                Xếp hạng theo lớp
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                Tổng điểm việc tốt của cả lớp. Con số này nộp thẳng vào bảng thi đua tuần.
              </p>

              <ol className="mt-4 space-y-2">
                {classes.map((item) => {
                  const max = classes[0]?.totalPoints ?? 1
                  return (
                    <li key={item.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="flex items-center gap-2">
                          <span className="w-4 text-right font-mono text-xs text-[var(--fg-subtle)]">
                            {item.rank}
                          </span>
                          <span className="font-medium">{item.name}</span>
                        </span>
                        <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
                          {item.totalPoints}
                        </span>
                      </div>
                      <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                        <div
                          className="from-brand-500 to-aqua-400 h-full rounded-full bg-gradient-to-r"
                          style={{ width: `${(item.totalPoints / max) * 100}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ol>
            </Card>
          </Reveal>

          <Reveal direction="right" delay={0.08}>
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Award className="size-4.5 text-amber-400" />
                Huy hiệu và cách lấy
              </h2>
              <ul className="mt-4 space-y-3">
                {badges.map((badge) => (
                  <li key={badge.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--card-hover)] text-xs font-bold text-amber-300">
                      {badge.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        {badge.name}
                        <Badge size="sm">{badge._count.users} bạn</Badge>
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--fg-subtle)]">
                        {badge.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>

          <Reveal direction="right" delay={0.16}>
            <Card className="p-5">
              <h2 className="font-semibold">Điểm được cộng khi nào</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                {[
                  ['Đăng tin nhặt được đồ', rules.points.reportFound],
                  ['Nộp đồ nhặt được cho văn phòng', rules.points.submitToOffice],
                  ['Xác nhận một gợi ý ghép nối', rules.points.confirmMatch],
                  ['Món đồ về đúng tay chủ', rules.points.itemReturned],
                ].map(([label, points]) => (
                  <div key={label as string} className="flex items-center justify-between gap-3">
                    <dt className="text-[var(--fg-muted)]">{label}</dt>
                    <dd className="shrink-0 font-mono font-semibold text-amber-300 tabular-nums">
                      +{points}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
                Thang điểm cố ý đặt phần thưởng lớn nhất ở bước cuối. Nếu đăng tin được nhiều điểm
                hơn, hệ thống sẽ biến thành cuộc thi xem ai đăng nhiều nhất — chứ không phải ai giúp
                được nhiều nhất.
              </p>
            </Card>
          </Reveal>
        </div>
      </div>
    </Container>
  )
}

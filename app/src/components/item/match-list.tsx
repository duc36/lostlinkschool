'use client'

/**
 * src/components/item/match-list.tsx — danh sách gợi ý ghép nối của một tin.
 *
 * Điểm thiết kế quan trọng: hệ thống **giải thích được** vì sao nó gợi ý.
 * Người dùng bấm "Vì sao?" và thấy đúng sáu thành phần điểm cùng lý do bằng
 * tiếng Việt. Một hệ thống chấm điểm mà không giải thích được thì người dùng
 * hoặc tin mù quáng, hoặc không tin gì cả — cả hai đều tệ.
 */

import { useActionState, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { Check, ChevronDown, Loader2, Sparkles, X } from 'lucide-react'
import { decideMatchAction } from '@/server/actions/matches'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { MATCH_WEIGHT_LABELS } from '@/config/site'
import { scoreLabel, type MatchScore } from '@/server/matching/score'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/primitives'
import type { ItemCard } from '@/server/services/items'

/**
 * Hình dạng của cột `breakdown` — chính là giá trị `scoreMatch` trả về, đã
 * được lưu xuống database dưới dạng Json. Dùng lại type từ `score.ts` thay vì
 * khai báo lại, để hai bên không lệch nhau khi thêm thành phần điểm mới.
 */
export type MatchRow = {
  id: string
  score: number
  status: string
  breakdown: Partial<MatchScore>
  counterpart: ItemCard
  isCounterpartFound: boolean
}

export function MatchList({ matches, canDecide }: { matches: MatchRow[]; canDecide: boolean }) {
  if (matches.length === 0) return null

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2.5">
        <Sparkles className="size-5 text-amber-400" />
        <h2 className="text-lg font-semibold">
          Hệ thống tìm thấy {matches.length} tin có thể là cùng một món
        </h2>
      </div>
      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
        Đây là gợi ý của máy, không phải kết luận. Mở từng tin ra xem ảnh và mô tả, rồi xác nhận nếu
        đúng. Nếu không phải, bấm &ldquo;Không phải&rdquo; để hệ thống không hỏi lại.
      </p>

      <div className="space-y-3">
        {matches.map((match) => (
          <MatchCard key={match.id} match={match} canDecide={canDecide} />
        ))}
      </div>
    </section>
  )
}

function MatchCard({ match, canDecide }: { match: MatchRow; canDecide: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [state, formAction, pending] = useActionState(decideMatchAction, idleState)
  const label = scoreLabel(match.score)
  const item = match.counterpart
  const image = item.images[0]

  useActionResult(state, {
    onSuccess: (_data, message) => toast.success(message ?? 'Đã ghi nhận.'),
    onError: (message) => toast.error(message),
  })

  const confirmed = match.status === 'CONFIRMED'

  return (
    <motion.article
      layout
      className={cn(
        'glass overflow-hidden rounded-2xl transition-colors',
        confirmed && 'border-emerald-500/35 bg-emerald-500/6',
      )}
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-sunken)] sm:size-24">
          {image ? (
            <Image src={image.url} alt="" fill sizes="96px" className="object-cover" />
          ) : (
            <div className="bg-grid-sm size-full" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={item.kind === 'LOST' ? 'danger' : 'success'} size="sm">
              {item.kind === 'LOST' ? 'Tin báo mất' : 'Tin nhặt được'}
            </Badge>
            <span className="font-mono text-[11px] text-[var(--fg-subtle)]">{item.publicId}</span>
            {confirmed && (
              <Badge tone="success" size="sm">
                <Check className="size-3" />
                Đã xác nhận đúng
              </Badge>
            )}
          </div>

          <h3 className="mt-1.5 font-semibold">
            <Link href={`/tin/${item.publicId}`} className="hover:underline">
              {item.title}
            </Link>
          </h3>

          <p className="mt-1 line-clamp-2 text-sm text-[var(--fg-muted)]">{item.description}</p>

          {match.breakdown.highlights && match.breakdown.highlights.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {match.breakdown.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="rounded-md bg-[var(--card-hover)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)]"
                >
                  {highlight}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <ScoreRing score={match.score} />
          <span
            className={cn(
              'text-[11px] font-medium',
              label.tone === 'high'
                ? 'text-emerald-300'
                : label.tone === 'medium'
                  ? 'text-amber-300'
                  : 'text-[var(--fg-subtle)]',
            )}
          >
            {label.label}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
          aria-expanded={expanded}
        >
          Vì sao hệ thống nghĩ hai tin này khớp nhau?
          <ChevronDown className={cn('size-3.5 transition-transform', expanded && 'rotate-180')} />
        </button>

        <div className="ml-auto flex gap-2">
          <Link
            href={`/tin/${item.publicId}`}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
          >
            Xem chi tiết
          </Link>

          {canDecide && !confirmed && (
            <form action={formAction} className="flex gap-2">
              <input type="hidden" name="matchId" value={match.id} />
              <button
                type="submit"
                name="decision"
                value="REJECT"
                disabled={pending}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
              >
                <X className="size-3.5" />
                Không phải
              </button>
              <button
                type="submit"
                name="decision"
                value="CONFIRM"
                disabled={pending}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500/90 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
              >
                {pending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                Đúng là món này
              </button>
            </form>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-[var(--border)]"
          >
            <div className="space-y-2.5 bg-[var(--bg-sunken)]/40 p-4">
              {(match.breakdown.components ?? []).map((component) => (
                <div key={component.key} className="flex items-center gap-3">
                  <span
                    className={cn(
                      'w-40 shrink-0 text-xs',
                      component.applicable
                        ? 'text-[var(--fg-muted)]'
                        : 'text-[var(--fg-subtle)] line-through',
                    )}
                  >
                    {MATCH_WEIGHT_LABELS[component.key]}
                  </span>
                  <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        component.applicable
                          ? 'from-brand-500 to-aqua-400 bg-gradient-to-r'
                          : 'bg-[var(--border-strong)]',
                      )}
                      style={{ width: `${component.raw * 100}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 font-mono text-[11px] text-[var(--fg-subtle)] tabular-nums">
                    {component.applicable ? component.raw.toFixed(2) : '—'}
                  </span>
                  <span className="min-w-0 flex-1 text-[11px] leading-snug text-[var(--fg-subtle)]">
                    {component.reason}
                  </span>
                </div>
              ))}
              <p className="border-t border-[var(--border)] pt-2.5 text-[11px] leading-relaxed text-[var(--fg-subtle)]">
                Điểm cuối là tổng có trọng số của các thành phần chấm được. Thành phần bị gạch không
                đủ dữ liệu để chấm, nên trọng số của nó được chia lại cho những thành phần còn lại
                thay vì tính là 0.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

/** Vòng tròn tiến trình hiển thị điểm khớp. Vẽ bằng SVG, không cần thư viện. */
function ScoreRing({ score }: { score: number }) {
  const radius = 24
  const circumference = 2 * Math.PI * radius
  const tone = score >= 0.75 ? '#34d399' : score >= 0.55 ? '#fbbf24' : '#94a3b8'

  return (
    <div className="relative size-16">
      <svg viewBox="0 0 60 60" className="size-full -rotate-90">
        <circle cx="30" cy="30" r={radius} fill="none" stroke="var(--border)" strokeWidth="5" />
        <motion.circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - score) }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold tabular-nums">
        {Math.round(score * 100)}
        <span className="text-[10px]">%</span>
      </span>
    </div>
  )
}

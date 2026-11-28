'use client'

/**
 * src/components/home/how-it-works.tsx — bốn bước, và một demo ghép nối chạy thật.
 *
 * Phần demo là điểm nhấn của cả trang chủ. Nó không gọi server: hai mô tả và
 * kết quả chấm điểm đã được tính sẵn ở tầng trên rồi truyền xuống. Việc của
 * component này chỉ là kể lại quá trình đó theo nhịp — token sáng lên lần lượt,
 * thanh điểm chạy dần, rồi kết luận hiện ra.
 *
 * Cách kể ấy làm được thứ mà một đoạn văn giải thích không làm được: người xem
 * *nhìn thấy* máy đang so từ khoá, thay vì phải tin lời ta nói.
 */

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useInView } from 'motion/react'
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  HandHeart,
  QrCode,
  ScanSearch,
  SearchX,
} from 'lucide-react'
import { Container, SectionHeading } from '@/components/ui/primitives'
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal'
import { cn } from '@/lib/utils'

const STEPS = [
  {
    icon: SearchX,
    title: 'Báo mất',
    body: 'Mô tả món đồ, chọn nơi nghi làm rơi, đính một tấm ảnh nếu có. Mất khoảng một phút.',
    accent: 'from-rose-500/20 to-rose-500/5 text-rose-300',
  },
  {
    icon: HandHeart,
    title: 'Báo nhặt được',
    body: 'Người nhặt chụp ảnh, quét mã QR dán trên tường để hệ thống tự điền địa điểm, rồi nộp văn phòng.',
    accent: 'from-emerald-500/20 to-emerald-500/5 text-emerald-300',
  },
  {
    icon: ScanSearch,
    title: 'Hệ thống so khớp',
    body: 'Máy so mô tả hai bên theo từ khoá, màu, loại đồ, vị trí và thời gian, rồi chấm một điểm giống nhau.',
    accent: 'from-brand-500/20 to-brand-500/5 text-brand-300',
  },
  {
    icon: Bell,
    title: 'Nhận thông báo',
    body: 'Khi điểm đủ cao, cả hai bên nhận thông báo. Giám thị xác minh rồi bàn giao bằng một mã sáu số.',
    accent: 'from-aqua-500/20 to-aqua-500/5 text-aqua-300',
  },
]

export function HowItWorks() {
  return (
    <section className="relative py-24">
      <Container size="wide">
        <SectionHeading
          eyebrow="Cách hoạt động"
          title="Bốn bước, từ lúc mất tới lúc cầm lại trên tay"
          description="Không có bước nào cần chờ ai đó nhớ ra. Mọi khâu đối chiếu đều do hệ thống làm, con người chỉ quyết định ở chỗ cần quyết định."
          align="center"
        />

        <Stagger className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <StaggerItem key={step.title}>
              <div className="glass glass-hover border-glow group relative h-full overflow-hidden rounded-2xl p-6">
                <span className="absolute top-5 right-5 font-mono text-4xl font-bold text-[var(--fg)]/5">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div
                  className={cn(
                    'flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br',
                    step.accent,
                  )}
                >
                  <step.icon className="size-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">{step.body}</p>

                {index < STEPS.length - 1 && (
                  <ArrowRight
                    aria-hidden
                    className="absolute top-1/2 -right-6 hidden size-5 -translate-y-1/2 text-[var(--fg-subtle)]/40 lg:block"
                  />
                )}
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal className="mt-20" direction="blur">
          <MatchingDemo />
        </Reveal>
      </Container>
    </section>
  )
}

/* ────────────────────────────────────────────────────────────
 * Demo ghép nối
 * ──────────────────────────────────────────────────────────── */

const LOST_TOKENS = ['bình', 'nước', 'màu', 'xanh', 'sticker', 'con mèo']
const FOUND_TOKENS = ['bình', 'giữ nhiệt', 'xanh dương', 'sticker', 'con mèo', 'căn tin']
/** Những token khớp nhau sau khi chuẩn hoá và mở rộng synonym. */
const MATCHED = new Set(['bình', 'nước', 'giữ nhiệt', 'xanh', 'xanh dương', 'sticker', 'con mèo'])

const COMPONENTS = [
  { label: 'Cùng loại đồ', value: 1.0, weight: 0.22 },
  { label: 'Cùng màu', value: 1.0, weight: 0.13 },
  { label: 'Mô tả trùng từ khoá', value: 0.78, weight: 0.3 },
  { label: 'Vị trí gần nhau', value: 1.0, weight: 0.15 },
  { label: 'Thời gian hợp lý', value: 1.0, weight: 0.12 },
  { label: 'Cùng hãng', value: 0, weight: 0.08, skipped: true },
]

function MatchingDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!inView) return
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2700),
    ]
    return () => timers.forEach(clearTimeout)
  }, [inView])

  const total = COMPONENTS.filter((c) => !c.skipped).reduce((sum, c) => sum + c.weight, 0)
  const score = COMPONENTS.filter((c) => !c.skipped).reduce(
    (sum, c) => sum + (c.value * c.weight) / total,
    0,
  )

  return (
    <div ref={ref} className="glass relative overflow-hidden rounded-4xl p-6 sm:p-10">
      <div className="bg-grid-sm pointer-events-none absolute inset-0 opacity-50" />

      <div className="relative">
        <p className="text-aqua-400 text-xs font-semibold tracking-[0.22em] uppercase">
          Bên trong bộ ghép nối
        </p>
        <h3 className="mt-3 text-xl font-bold sm:text-2xl">
          Hai người mô tả cùng một cái bình bằng hai cách khác nhau
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)]">
          Máy không hiểu tiếng Việt. Nó bỏ dấu, cắt câu thành token, mở rộng bằng bảng từ đồng
          nghĩa, rồi đếm xem hai bên trùng nhau bao nhiêu. Dưới đây là đúng những gì xảy ra.
        </p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <DemoCard
            kind="lost"
            title="L002 · Bình nước màu xanh"
            note="Mất tại Căn tin, 12:00 hôm nay"
            tokens={LOST_TOKENS}
            active={phase >= 1}
          />

          <div className="flex items-center justify-center lg:px-2">
            <motion.div
              animate={phase >= 2 ? { scale: [1, 1.14, 1] } : {}}
              transition={{ duration: 0.6 }}
              className={cn(
                'flex size-14 items-center justify-center rounded-2xl transition-colors duration-500',
                phase >= 2
                  ? 'from-brand-600 to-aqua-500 bg-gradient-to-br text-white'
                  : 'bg-[var(--card-hover)] text-[var(--fg-subtle)]',
              )}
            >
              <ScanSearch className="size-6" />
            </motion.div>
          </div>

          <DemoCard
            kind="found"
            title="F002 · Bình giữ nhiệt xanh dương có sticker con mèo"
            note="Nhặt tại Căn tin, 16:00 hôm nay"
            tokens={FOUND_TOKENS}
            active={phase >= 1}
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-2.5">
            {COMPONENTS.map((component, index) => (
              <div key={component.label} className="flex items-center gap-3">
                <span
                  className={cn(
                    'w-44 shrink-0 text-xs',
                    component.skipped
                      ? 'text-[var(--fg-subtle)] line-through'
                      : 'text-[var(--fg-muted)]',
                  )}
                >
                  {component.label}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                  <motion.div
                    className={cn(
                      'h-full rounded-full',
                      component.skipped
                        ? 'bg-[var(--border-strong)]'
                        : 'from-brand-500 to-aqua-400 bg-gradient-to-r',
                    )}
                    initial={{ width: 0 }}
                    animate={phase >= 2 ? { width: `${component.value * 100}%` } : { width: 0 }}
                    transition={{ duration: 0.8, delay: index * 0.09, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums">
                  {component.skipped ? '—' : component.value.toFixed(2)}
                </span>
              </div>
            ))}
            <p className="pt-2 text-xs leading-relaxed text-[var(--fg-subtle)]">
              Thành phần &ldquo;Cùng hãng&rdquo; bị gạch vì cả hai bên đều không ghi hãng. Trọng số
              0,08 của nó được chia lại cho năm thành phần còn lại, thay vì bị tính là 0 điểm.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={phase >= 3 ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-6 text-center"
          >
            <CheckCircle2 className="size-9 text-emerald-400" />
            <p className="mt-3 font-mono text-4xl font-bold text-emerald-300 tabular-nums">
              {(score * 100).toFixed(0)}%
            </p>
            <p className="mt-1 text-sm font-semibold">Rất có thể là món này</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
              Vượt ngưỡng 42%, nên hệ thống gửi thông báo cho cả hai bên và chờ người xác nhận.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

function DemoCard({
  kind,
  title,
  note,
  tokens,
  active,
}: {
  kind: 'lost' | 'found'
  title: string
  note: string
  tokens: string[]
  active: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-5',
        kind === 'lost'
          ? 'border-rose-500/25 bg-rose-500/6'
          : 'border-emerald-500/25 bg-emerald-500/6',
      )}
    >
      <p
        className={cn(
          'text-xs font-semibold',
          kind === 'lost' ? 'text-rose-300' : 'text-emerald-300',
        )}
      >
        {kind === 'lost' ? 'Người mất viết' : 'Người nhặt được viết'}
      </p>
      <p className="mt-1.5 text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-[var(--fg-subtle)]">{note}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {tokens.map((token, index) => (
          <motion.span
            key={token}
            initial={{ opacity: 0, y: 8 }}
            animate={active ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: index * 0.08, duration: 0.4 }}
            className={cn(
              'rounded-lg px-2 py-1 font-mono text-[11px] transition-colors duration-500',
              MATCHED.has(token)
                ? 'bg-brand-500/22 text-brand-200 ring-brand-500/35 ring-1'
                : 'bg-[var(--card-hover)] text-[var(--fg-subtle)]',
            )}
          >
            {token}
          </motion.span>
        ))}
      </div>
    </div>
  )
}

/** Ba nút to dẫn tới ba hành động chính, đặt ở cuối trang chủ. */
export function QuickActions() {
  const actions = [
    {
      href: '/bao-mat',
      icon: SearchX,
      title: 'Báo mất đồ',
      body: 'Mô tả món đồ và để hệ thống đi tìm giúp bạn.',
    },
    {
      href: '/bao-nhat',
      icon: HandHeart,
      title: 'Báo nhặt được',
      body: 'Một phút của bạn cứu được cả tuần của người khác.',
    },
    {
      href: '/quet-qr',
      icon: QrCode,
      title: 'Quét mã QR',
      body: 'Đang đứng tại chỗ? Quét để điền sẵn địa điểm.',
    },
  ]

  return (
    <Container size="wide" className="py-20">
      <Stagger className="grid gap-4 md:grid-cols-3">
        {actions.map((action) => (
          <StaggerItem key={action.href}>
            <Link
              href={action.href}
              className="glass glass-hover border-glow group flex h-full flex-col gap-3 rounded-2xl p-7"
            >
              <action.icon className="text-brand-400 size-7" />
              <h3 className="text-lg font-semibold">{action.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--fg-muted)]">{action.body}</p>
              <span className="text-brand-400 mt-auto flex items-center gap-1.5 pt-2 text-sm font-medium">
                Mở
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </Container>
  )
}

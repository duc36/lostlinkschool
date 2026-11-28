'use client'

/**
 * src/components/home/hero.tsx — phần đầu trang chủ.
 *
 * Đây là chỗ duy nhất trong sản phẩm được phép "phô diễn": aurora trôi, hạt
 * sáng nối nhau, chữ bay vào từng từ, nút bị hút theo con trỏ. Lý do cho phép
 * là mục tiêu của trang này — thuyết phục một học sinh lớp 10 rằng hệ thống
 * đáng dùng, trong ba giây đầu.
 *
 * Ở mọi trang khác, chuyển động phải phục vụ việc hiểu chứ không phải gây ấn
 * tượng. Đó là ranh giới, và nó được giữ nghiêm.
 */

import Link from 'next/link'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { ArrowRight, HandHeart, QrCode, SearchX, Sparkles } from 'lucide-react'
import { Aurora, GridField, Particles } from '@/components/motion/backdrop'
import { SplitText } from '@/components/motion/reveal'
import { Magnetic } from '@/components/motion/interactive'
import { Counter } from '@/components/motion/counter'
import { Container, LiveDot } from '@/components/ui/primitives'
import { siteConfig } from '@/config/site'

export function Hero({
  stats,
}: {
  stats: {
    activeSearching: number
    returned: number
    returnRate: number
    averageResolveHours: number | null
  }
}) {
  const ref = useRef<HTMLElement>(null)
  const prefersReduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })

  // Hiệu ứng parallax: nội dung trôi chậm hơn trang khi cuộn, và mờ dần đi.
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', prefersReduced ? '0%' : '22%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, prefersReduced ? 1 : 0])

  return (
    <section
      ref={ref}
      className="relative flex min-h-[92vh] items-center overflow-hidden pt-10 pb-20"
    >
      <Aurora />
      <GridField />
      <Particles />

      <Container size="wide" className="relative">
        <motion.div
          style={{ y: contentY, opacity: contentOpacity }}
          className="mx-auto max-w-4xl text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="glass mb-8 inline-flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2.5 text-sm"
          >
            <LiveDot />
            <span className="text-[var(--fg-muted)]">
              Đang tìm{' '}
              <strong className="text-[var(--fg)] tabular-nums">
                <Counter value={stats.activeSearching} />
              </strong>{' '}
              món đồ ngay lúc này
            </span>
          </motion.div>

          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            <SplitText text="Mất đồ hôm nay," />
            <br />
            <span className="text-gradient">
              <SplitText text="tìm thấy ngay ngày mai." delay={0.3} />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.7 }}
            className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg"
          >
            {siteConfig.name} nối người mất đồ với người nhặt được, ngay trong {siteConfig.school}.
            Bạn mô tả món đồ, hệ thống tự so khớp với những gì người khác nhặt được, rồi báo cho
            bạn.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7 }}
            className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
          >
            <Magnetic>
              <Link
                href="/bao-mat"
                className="from-brand-600 via-brand-500 to-aqua-500 group inline-flex h-14 items-center gap-2.5 rounded-2xl bg-gradient-to-r px-8 text-base font-semibold text-white shadow-[0_16px_44px_-14px_oklch(0.54_0.22_271/1)] transition-[filter,box-shadow] hover:brightness-110"
              >
                <SearchX className="size-5" />
                Tôi bị mất đồ
                <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </Magnetic>

            <Magnetic>
              <Link
                href="/bao-nhat"
                className="glass glass-hover inline-flex h-14 items-center gap-2.5 rounded-2xl px-8 text-base font-semibold"
              >
                <HandHeart className="text-aqua-400 size-5" />
                Tôi nhặt được đồ
              </Link>
            </Magnetic>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.15, duration: 0.7 }}
            className="mt-6"
          >
            <Link
              href="/quet-qr"
              className="inline-flex items-center gap-2 text-sm text-[var(--fg-subtle)] transition-colors hover:text-[var(--fg)]"
            >
              <QrCode className="size-4" />
              Đang đứng ngay chỗ nhặt được? Quét mã QR trên tường để điền sẵn địa điểm
            </Link>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3, duration: 0.8 }}
            className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4"
          >
            <HeroStat label="Đã trả về chủ" value={<Counter value={stats.returned} />} />
            <HeroStat label="Đang tìm" value={<Counter value={stats.activeSearching} />} />
            <HeroStat
              label="Tỷ lệ tìm lại"
              value={<Counter value={Math.round(stats.returnRate * 100)} suffix="%" />}
            />
            <HeroStat
              label="Thời gian trung bình"
              value={
                stats.averageResolveHours != null ? (
                  <Counter value={Math.round(stats.averageResolveHours)} suffix=" giờ" />
                ) : (
                  <span className="text-[var(--fg-subtle)]">—</span>
                )
              }
            />
          </motion.dl>
        </motion.div>
      </Container>

      {/* Mũi tên gợi ý cuộn xuống. Ẩn với trình đọc màn hình vì nó không mang
          thông tin — người dùng bàn phím đã có Tab để đi tiếp. */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
        className="absolute inset-x-0 bottom-8 flex justify-center"
        style={{ opacity: contentOpacity }}
      >
        <motion.span
          animate={{ y: [0, 9, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-10 w-6 items-start justify-center rounded-full border border-[var(--border-strong)] pt-2"
        >
          <span className="bg-brand-400 size-1.5 rounded-full" />
        </motion.span>
      </motion.div>
    </section>
  )
}

function HeroStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl px-4 py-5">
      <dd className="text-gradient text-2xl font-bold tabular-nums sm:text-3xl">{value}</dd>
      <dt className="mt-1 text-xs text-[var(--fg-subtle)]">{label}</dt>
    </div>
  )
}

/** Dải chữ chạy ngang, liệt kê những món hay bị mất nhất. */
export function Marquee({ words }: { words: string[] }) {
  const doubled = [...words, ...words]
  return (
    <div className="mask-fade-x relative overflow-hidden border-y border-[var(--border)] py-4">
      <div className="animate-marquee flex w-max gap-8">
        {doubled.map((word, index) => (
          <span
            key={`${word}-${index}`}
            className="flex items-center gap-8 text-sm font-medium tracking-wide whitespace-nowrap text-[var(--fg-subtle)] uppercase"
          >
            {word}
            <Sparkles className="text-brand-500/50 size-3.5" />
          </span>
        ))}
      </div>
    </div>
  )
}

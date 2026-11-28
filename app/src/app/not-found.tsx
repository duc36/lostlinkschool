/**
 * src/app/not-found.tsx — trang 404.
 *
 * Next.js render file này khi một route không tồn tại, hoặc khi code gọi
 * `notFound()`. Nó là Server Component, nên không tốn JavaScript.
 *
 * Một trang 404 tốt không chỉ nói "không tìm thấy" — nó đưa người dùng đi tiếp.
 * Ở đây có ba lối ra, và một lời nhắc rằng có thể họ đang tìm một mã tin.
 */

import Link from 'next/link'
import { Home, LayoutGrid, SearchX } from 'lucide-react'
import { Container } from '@/components/ui/primitives'
import { Aurora, GridField } from '@/components/motion/backdrop'

export default function NotFound() {
  return (
    <div className="relative flex min-h-[70vh] items-center overflow-hidden py-20">
      <Aurora intensity={0.5} />
      <GridField />

      <Container size="narrow" className="relative text-center">
        <p className="text-gradient font-mono text-7xl font-extrabold sm:text-8xl">404</p>
        <h1 className="mt-6 text-2xl font-bold sm:text-3xl">Không tìm thấy trang này</h1>
        <p className="mx-auto mt-3 max-w-lg leading-relaxed text-[var(--fg-muted)]">
          Đường dẫn có thể đã gõ nhầm, hoặc tin bạn đang tìm đã bị gỡ. Nếu bạn có mã tin dạng L001
          hay F012, thử tìm thẳng nó trong danh sách đồ.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="from-brand-600 to-aqua-500 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-6 text-sm font-semibold text-white"
          >
            <Home className="size-4" />
            Về trang chủ
          </Link>
          <Link
            href="/tin"
            className="glass glass-hover inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-medium"
          >
            <LayoutGrid className="size-4" />
            Danh sách đồ
          </Link>
          <Link
            href="/bao-mat"
            className="glass glass-hover inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-medium"
          >
            <SearchX className="size-4" />
            Báo mất đồ
          </Link>
        </div>
      </Container>
    </div>
  )
}

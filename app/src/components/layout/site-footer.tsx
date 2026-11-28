/**
 * src/components/layout/site-footer.tsx — chân trang.
 *
 * Server Component: không có state, không có event handler, nên không tốn
 * một byte JavaScript nào ở phía trình duyệt.
 */

import Link from 'next/link'
import { Code2, Heart, QrCode, SearchX } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { Container } from '@/components/ui/primitives'

const columns = [
  {
    title: 'Bắt đầu',
    links: [
      { href: '/bao-mat', label: 'Báo mất đồ' },
      { href: '/bao-nhat', label: 'Báo nhặt được đồ' },
      { href: '/quet-qr', label: 'Quét mã QR tại chỗ' },
      { href: '/tin', label: 'Danh sách đồ đang tìm' },
    ],
  },
  {
    title: 'Khám phá',
    links: [
      { href: '/ban-do', label: 'Bản đồ điểm nóng' },
      { href: '/thong-ke', label: 'Thống kê nhà trường' },
      { href: '/bang-vang', label: 'Bảng vàng trung thực' },
      { href: '/khao-sat', label: 'Phiếu khảo sát' },
    ],
  },
  {
    title: 'Về hệ thống',
    links: [
      { href: '/gioi-thieu', label: 'Giới thiệu dự án' },
      { href: '/huong-dan', label: 'Hướng dẫn sử dụng' },
      { href: '/quy-dinh', label: 'Quy định nhận lại đồ' },
      { href: '/rieng-tu', label: 'Dữ liệu và quyền riêng tư' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-[var(--border)]">
      <div className="bg-grid-sm pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,#000,transparent_70%)] opacity-40" />

      <Container size="wide" className="relative py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="from-brand-600 to-aqua-500 flex size-9 items-center justify-center rounded-xl bg-gradient-to-br">
                <SearchX className="size-5 text-white" strokeWidth={2.4} />
              </span>
              <span className="text-[15px] font-bold">{siteConfig.name}</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--fg-muted)]">
              {siteConfig.tagline}
            </p>
            <p className="mt-4 text-xs text-[var(--fg-subtle)]">
              Dự án chuyển đổi số học đường của {siteConfig.school}.
            </p>

            <Link
              href="/quet-qr"
              className="glass glass-hover mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
            >
              <QrCode className="size-4" />
              Quét QR tại nơi bạn đang đứng
            </Link>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-xs font-semibold tracking-[0.16em] text-[var(--fg-subtle)] uppercase">
                {column.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-8 sm:flex-row">
          <p className="text-xs text-[var(--fg-subtle)]">
            © {new Date().getFullYear()} {siteConfig.name}. Mã nguồn mở phục vụ giáo dục.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
            Dựng bằng Next.js, Prisma và
            <Heart className="size-3.5 text-rose-400" fill="currentColor" />
            bởi học sinh
          </p>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)] transition-colors hover:text-[var(--fg)]"
          >
            <Code2 className="size-3.5" />
            Mã nguồn
          </a>
        </div>
      </Container>
    </footer>
  )
}

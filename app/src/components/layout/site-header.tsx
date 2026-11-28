'use client'

/**
 * src/components/layout/site-header.tsx — thanh điều hướng trên cùng.
 *
 * Ba hành vi đáng chú ý:
 *   1. Nền chuyển từ trong suốt sang mờ khi cuộn xuống — để logo luôn đọc được
 *      dù nội dung phía dưới có màu gì.
 *   2. Một khối sáng trượt theo mục đang chọn (`layoutId`), thay vì mỗi mục tự
 *      đổi màu. Chuyển động liên tục giúp mắt bám được vị trí hiện tại.
 *   3. Menu mobile là một tấm phủ toàn màn hình, khoá cuộn nền khi mở.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from 'motion/react'
import {
  BarChart3,
  HandHeart,
  LayoutGrid,
  LogIn,
  Map as MapIcon,
  Menu,
  QrCode,
  SearchX,
  Trophy,
  X,
} from 'lucide-react'
import { mainNav, siteConfig } from '@/config/site'
import { cn } from '@/lib/utils'
import { ThemeToggle } from './theme-toggle'
import { UserMenu } from './user-menu'
import { NotificationBell } from './notification-bell'
import type { SessionUser } from '@/server/session'

const NAV_ICONS: Record<string, typeof LayoutGrid> = {
  '/': LayoutGrid,
  '/tin': LayoutGrid,
  '/ban-do': MapIcon,
  '/thong-ke': BarChart3,
  '/bang-vang': Trophy,
}

export function SiteHeader({ user }: { user: SessionUser | null }) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [menuState, setMenuState] = useState({ open: false, path: pathname })
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 24)
  })

  /**
   * Menu phải tự đóng khi người dùng bấm một mục và chuyển sang trang khác.
   *
   * Cách hiển nhiên là `useEffect(() => setMenuOpen(false), [pathname])`. Cách
   * đó chạy đúng nhưng tốn một lần render thừa: React vẽ trang mới với menu
   * còn mở, rồi effect chạy, rồi vẽ lại lần nữa. Trên máy chậm, người dùng
   * thấy menu nháy một cái.
   *
   * Cách ở đây lưu kèm đường dẫn lúc menu được mở, rồi suy ra trạng thái ngay
   * trong lúc render. Không có render thừa, và cũng không có effect nào.
   */
  const menuOpen = menuState.open && menuState.path === pathname
  const setMenuOpen = (open: boolean) => setMenuState({ open, path: pathname })

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const isAdminArea = pathname.startsWith('/admin')

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-50 w-full transition-all duration-500',
          scrolled
            ? 'border-b border-[var(--border)] bg-[var(--bg)]/72 backdrop-blur-xl'
            : 'border-b border-transparent',
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-[88rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="from-brand-600 to-aqua-500 relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br shadow-[0_8px_24px_-8px_oklch(0.54_0.22_271/0.9)]">
              <SearchX className="size-5 text-white" strokeWidth={2.4} />
              <span className="bg-aqua-400 absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-[var(--bg)]" />
            </span>
            <span className="hidden flex-col leading-none sm:flex">
              <span className="text-[15px] font-bold tracking-tight">{siteConfig.name}</span>
              <span className="mt-0.5 text-[10px] tracking-[0.14em] text-[var(--fg-subtle)] uppercase">
                {siteConfig.school}
              </span>
            </span>
          </Link>

          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
            {mainNav.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              const Icon = NAV_ICONS[item.href] ?? LayoutGrid
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    active ? 'text-[var(--fg)]' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg bg-[var(--card-hover)] ring-1 ring-[var(--border-strong)]"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    <Icon className="size-4" />
                    {item.label}
                  </span>
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <Link
              href="/quet-qr"
              className="hidden size-10 items-center justify-center rounded-xl text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)] sm:flex"
              aria-label="Quét mã QR"
              title="Quét mã QR"
            >
              <QrCode className="size-4.5" />
            </Link>

            <ThemeToggle />
            {user && <NotificationBell />}

            <div className="hidden items-center gap-2 md:flex">
              {/* Dùng thẳng <Link> chứ không bọc <Link> trong <Button>: một thẻ
                  tương tác lồng trong một thẻ tương tác khác là HTML không hợp
                  lệ và làm rối trình đọc màn hình. */}
              <Link
                href="/bao-mat"
                className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
              >
                <SearchX className="size-4" />
                Tôi bị mất đồ
              </Link>
              <Link
                href="/bao-nhat"
                className="from-brand-600 to-aqua-500 inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r px-3.5 text-sm font-medium text-white transition-[filter,box-shadow] hover:brightness-110"
              >
                <HandHeart className="size-4" />
                Tôi nhặt được đồ
              </Link>
            </div>

            {user ? (
              <UserMenu user={user} />
            ) : (
              <Link
                href="/dang-nhap"
                className="hidden size-10 items-center justify-center rounded-xl text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)] md:flex"
                aria-label="Đăng nhập"
              >
                <LogIn className="size-4.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex size-10 items-center justify-center rounded-xl text-[var(--fg)] transition-colors hover:bg-[var(--card-hover)] lg:hidden"
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Thanh tiến trình cuộn — chi tiết nhỏ, cho biết trang còn dài bao nhiêu. */}
        <ScrollProgress />
      </header>

      <AnimatePresence>
        {menuOpen && <MobileMenu pathname={pathname} isAdminArea={isAdminArea} user={user} />}
      </AnimatePresence>
    </>
  )
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.div
      aria-hidden
      className="from-brand-500 to-aqua-400 absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r"
      style={{ scaleX: scrollYProgress }}
    />
  )
}

function MobileMenu({
  pathname,
  isAdminArea,
  user,
}: {
  pathname: string
  isAdminArea: boolean
  user: SessionUser | null
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 top-16 z-40 bg-[var(--bg)]/96 backdrop-blur-2xl lg:hidden"
    >
      <nav className="flex flex-col gap-1 p-5" aria-label="Điều hướng trên điện thoại">
        {mainNav.map((item, index) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          const Icon = NAV_ICONS[item.href] ?? LayoutGrid
          return (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.045, ease: [0.16, 1, 0.3, 1] }}
            >
              <Link
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-4 py-3.5 text-base font-medium transition-colors',
                  active
                    ? 'bg-[var(--card-hover)] text-[var(--fg)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--card-hover)]',
                )}
              >
                <Icon className="size-5" />
                {item.label}
              </Link>
            </motion.div>
          )
        })}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link
            href="/bao-mat"
            className="glass flex flex-col items-center gap-2 rounded-2xl px-4 py-6 text-center"
          >
            <SearchX className="text-brand-400 size-7" />
            <span className="text-sm font-semibold">Tôi bị mất đồ</span>
          </Link>
          <Link
            href="/bao-nhat"
            className="from-brand-600 to-aqua-500 flex flex-col items-center gap-2 rounded-2xl bg-gradient-to-br px-4 py-6 text-center text-white"
          >
            <HandHeart className="size-7" />
            <span className="text-sm font-semibold">Tôi nhặt được đồ</span>
          </Link>
        </div>

        <Link
          href="/quet-qr"
          className="glass mt-3 flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-medium"
        >
          <QrCode className="size-4.5" />
          Quét mã QR tại chỗ
        </Link>

        {!user && (
          <Link
            href="/dang-nhap"
            className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 py-3.5 text-sm font-medium"
          >
            <LogIn className="size-4.5" />
            Đăng nhập
          </Link>
        )}
        {user && !isAdminArea && user.role !== 'STUDENT' && (
          <Link
            href="/admin"
            className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 py-3.5 text-sm font-medium"
          >
            Khu quản trị
          </Link>
        )}
      </nav>
    </motion.div>
  )
}

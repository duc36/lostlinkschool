'use client'

/**
 * src/components/admin/admin-nav.tsx — menu dọc của khu quản trị.
 *
 * Trên màn hình lớn nó là một cột dính (sticky). Trên điện thoại nó thành một
 * hàng cuộn ngang — giám thị thường xử lý yêu cầu bằng điện thoại ngay tại
 * văn phòng, nên khu này phải dùng được bằng một tay.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'motion/react'
import * as Icons from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Role } from '@/generated/prisma/enums'

type NavItem = { href: string; label: string; icon: string }

/** Vài mục chỉ ADMIN mới thấy. */
const ADMIN_ONLY = new Set(['/admin/users'])

export function AdminNav({ items, role }: { items: NavItem[]; role: Role }) {
  const pathname = usePathname()
  const visible = items.filter((item) => role === 'ADMIN' || !ADMIN_ONLY.has(item.href))

  return (
    <nav
      className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:px-0"
      aria-label="Điều hướng khu quản trị"
    >
      {visible.map((item) => {
        const active =
          item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
        const Icon =
          (Icons as unknown as Record<string, typeof Icons.Circle>)[item.icon] ?? Icons.Circle

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
              active ? 'text-[var(--fg)]' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            {active && (
              <motion.span
                layoutId="admin-nav-active"
                className="glass absolute inset-0 rounded-xl"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <Icon className="relative size-4" />
            <span className="relative">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

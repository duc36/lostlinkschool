'use client'

/**
 * src/components/layout/user-menu.tsx — menu tài khoản ở góc phải.
 *
 * Dùng `DropdownMenu` của Radix thay vì tự viết. Lý do không phải là lười:
 * một dropdown đúng chuẩn phải bẫy focus, đóng khi nhấn Escape, di chuyển
 * bằng phím mũi tên, trả focus về nút khi đóng, và tự lật lên trên khi hết
 * chỗ ở dưới. Tự viết đủ sáu thứ đó tốn nhiều công hơn là học một thư viện.
 */

import Link from 'next/link'
import { DropdownMenu } from 'radix-ui'
import { LayoutDashboard, LogOut, Package, ShieldCheck, Trophy, User } from 'lucide-react'
import { Avatar, Badge } from '@/components/ui/primitives'
import { ROLE_META } from '@/config/taxonomy'
import { signOutAction } from '@/server/actions/auth'
import type { SessionUser } from '@/server/session'

export function UserMenu({ user }: { user: SessionUser }) {
  const isStaff = user.role === 'SUPERVISOR' || user.role === 'ADMIN'

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="rounded-full ring-offset-2 ring-offset-[var(--bg)] transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          aria-label="Menu tài khoản"
        >
          <Avatar name={user.name} src={user.image} size={36} />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="glass data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 z-60 w-64 origin-top-right overflow-hidden rounded-2xl p-1.5 shadow-[var(--shadow-lift)]"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar name={user.name} src={user.image} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name ?? 'Chưa đặt tên'}</p>
              <p className="truncate text-xs text-[var(--fg-muted)]">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between px-3 pb-2.5">
            <Badge tone={isStaff ? 'brand' : 'neutral'} size="sm">
              {ROLE_META[user.role].label}
            </Badge>
            <span className="text-aqua-300 flex items-center gap-1 text-xs font-medium">
              <Trophy className="size-3.5" />
              {user.points} điểm
            </span>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border)]" />

          <MenuLink href="/toi" icon={<User className="size-4" />}>
            Trang cá nhân
          </MenuLink>
          <MenuLink href="/toi/tin-cua-toi" icon={<Package className="size-4" />}>
            Tin của tôi
          </MenuLink>
          <MenuLink href="/bang-vang" icon={<Trophy className="size-4" />}>
            Bảng vàng trung thực
          </MenuLink>

          {isStaff && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-[var(--border)]" />
              <MenuLink href="/admin" icon={<LayoutDashboard className="size-4" />}>
                Khu quản trị
              </MenuLink>
              <MenuLink href="/admin/claims" icon={<ShieldCheck className="size-4" />}>
                Yêu cầu nhận đồ
              </MenuLink>
            </>
          )}

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border)]" />

          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-red-400 transition-colors hover:bg-red-500/10"
            >
              <LogOut className="size-4" />
              Đăng xuất
            </button>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function MenuLink({
  href,
  icon,
  children,
}: {
  href: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <DropdownMenu.Item asChild>
      <Link
        href={href}
        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-[var(--fg-muted)] transition-colors outline-none hover:bg-[var(--card-hover)] hover:text-[var(--fg)] focus:bg-[var(--card-hover)] focus:text-[var(--fg)]"
      >
        {icon}
        {children}
      </Link>
    </DropdownMenu.Item>
  )
}

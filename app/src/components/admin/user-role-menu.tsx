'use client'

/**
 * src/components/admin/user-role-menu.tsx — đổi quyền và khoá tài khoản.
 *
 * Gọi Server Action bằng cách dựng `FormData` thủ công thay vì qua thẻ `<form>`.
 * Lý do: hành động này nằm trong một menu dropdown, và đặt `<form>` bên trong
 * `DropdownMenu.Item` sẽ làm hỏng cơ chế đóng menu của Radix.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { DropdownMenu } from 'radix-ui'
import { toast } from 'sonner'
import { Loader2, Lock, MoreHorizontal, Unlock } from 'lucide-react'
import { setUserRoleAction, toggleUserActiveAction } from '@/server/actions/admin'
import { ROLE_META } from '@/config/taxonomy'
import type { Role } from '@/generated/prisma/enums'

const ROLES: Role[] = ['STUDENT', 'TEACHER', 'SUPERVISOR', 'ADMIN']

export function UserRoleMenu({
  userId,
  role,
  isActive,
}: {
  userId: string
  role: Role
  isActive: boolean
}) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function changeRole(next: Role) {
    startTransition(async () => {
      const formData = new FormData()
      formData.set('userId', userId)
      formData.set('role', next)
      const result = await setUserRoleAction({ ok: false }, formData)
      if (result.ok) toast.success(result.message ?? 'Đã đổi quyền.')
      else toast.error(result.message ?? 'Không đổi được quyền.')
      router.refresh()
    })
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={pending}
          className="flex size-8 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)] disabled:opacity-50"
          aria-label="Thao tác với người dùng"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <MoreHorizontal className="size-4" />
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="glass z-60 w-52 rounded-xl p-1.5 shadow-[var(--shadow-lift)]"
        >
          <p className="px-3 py-1.5 text-[11px] font-semibold text-[var(--fg-subtle)]">ĐỔI QUYỀN</p>
          {ROLES.filter((r) => r !== role).map((next) => (
            <DropdownMenu.Item
              key={next}
              onSelect={() => changeRole(next)}
              className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-[var(--fg-muted)] outline-none hover:bg-[var(--card-hover)] hover:text-[var(--fg)] focus:bg-[var(--card-hover)]"
            >
              {ROLE_META[next].label}
            </DropdownMenu.Item>
          ))}

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border)]" />

          <DropdownMenu.Item
            onSelect={() =>
              startTransition(async () => {
                const result = await toggleUserActiveAction(userId)
                if (result.ok) toast.success(result.message ?? 'Đã cập nhật.')
                else toast.error(result.message ?? 'Không thực hiện được.')
                router.refresh()
              })
            }
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm outline-none hover:bg-[var(--card-hover)] focus:bg-[var(--card-hover)]"
          >
            {isActive ? (
              <>
                <Lock className="size-4 text-red-400" />
                <span className="text-red-400">Khoá tài khoản</span>
              </>
            ) : (
              <>
                <Unlock className="size-4 text-emerald-400" />
                <span className="text-emerald-400">Mở khoá</span>
              </>
            )}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

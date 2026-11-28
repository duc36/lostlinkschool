'use client'

/**
 * src/components/admin/item-status-menu.tsx — menu đổi trạng thái một tin.
 *
 * Đặt trong bảng nên nó phải nhỏ. Một nút ba chấm mở menu, và menu chỉ liệt kê
 * những trạng thái hợp lệ tiếp theo — không cho phép nhảy từ "Đã trả" ngược về
 * "Đang tìm", vì lịch sử bàn giao đã được ghi và không nên bị viết lại.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { DropdownMenu } from 'radix-ui'
import { toast } from 'sonner'
import { Archive, Ban, Loader2, MoreHorizontal, Radar, Trash2 } from 'lucide-react'
import { deleteItemAction, setItemStatusAction } from '@/server/actions/items'
import type { ItemStatus } from '@/generated/prisma/enums'

const ACTIONS = [
  { value: 'ACTIVE', label: 'Mở lại — đang tìm', icon: Radar },
  { value: 'ARCHIVED', label: 'Lưu trữ', icon: Archive },
  { value: 'REJECTED', label: 'Gỡ tin (vi phạm)', icon: Ban },
] as const

export function ItemStatusMenu({ itemId, status }: { itemId: string; status: ItemStatus }) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  const available = ACTIONS.filter((action) => action.value !== status && status !== 'RETURNED')

  function run(fn: () => Promise<{ ok: boolean; message?: string }>) {
    startTransition(async () => {
      const result = await fn()
      if (result.ok) toast.success(result.message ?? 'Đã cập nhật.')
      else toast.error(result.message ?? 'Không thực hiện được.')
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
          aria-label="Thao tác với tin này"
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
          className="glass z-60 w-56 rounded-xl p-1.5 shadow-[var(--shadow-lift)]"
        >
          {available.length === 0 && (
            <p className="px-3 py-2.5 text-xs text-[var(--fg-subtle)]">
              Tin đã hoàn tất bàn giao — không đổi trạng thái được nữa.
            </p>
          )}

          {available.map((action) => (
            <DropdownMenu.Item
              key={action.value}
              onSelect={() => run(() => setItemStatusAction(itemId, action.value))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-[var(--fg-muted)] outline-none hover:bg-[var(--card-hover)] hover:text-[var(--fg)] focus:bg-[var(--card-hover)]"
            >
              <action.icon className="size-4" />
              {action.label}
            </DropdownMenu.Item>
          ))}

          {status !== 'RETURNED' && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-[var(--border)]" />
              <DropdownMenu.Item
                onSelect={() => {
                  if (!window.confirm('Xoá hẳn tin này? Thao tác không hoàn tác được.')) return
                  run(() => deleteItemAction(itemId))
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-red-400 outline-none hover:bg-red-500/10 focus:bg-red-500/10"
              >
                <Trash2 className="size-4" />
                Xoá hẳn
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

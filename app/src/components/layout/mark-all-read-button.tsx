'use client'

/**
 * src/components/layout/mark-all-read-button.tsx
 *
 * Một nút gọi Server Action rồi làm mới dữ liệu server. `useTransition` giữ
 * cho giao diện không bị đơ trong lúc chờ: nút hiện trạng thái đang chạy, phần
 * còn lại của trang vẫn bấm được.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCheck, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { markAllNotificationsRead } from '@/server/actions/notifications'

export function MarkAllReadButton() {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await markAllNotificationsRead()
          if (result.message) toast.success(result.message)
          router.refresh()
        })
      }
      className="glass glass-hover inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />}
      Đánh dấu đã đọc hết
    </button>
  )
}

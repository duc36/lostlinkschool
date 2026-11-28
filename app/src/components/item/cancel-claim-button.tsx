'use client'

/**
 * src/components/item/cancel-claim-button.tsx — huỷ yêu cầu nhận đồ.
 *
 * Hành động khó hoàn tác nên phải hỏi lại một lần. Ở đây dùng `confirm()` của
 * trình duyệt thay vì dựng một hộp thoại riêng: nó là hành động hiếm, và một
 * hộp thoại tự viết cho việc này là công sức không đáng bỏ.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, X } from 'lucide-react'
import { cancelClaimAction } from '@/server/actions/claims'

export function CancelClaimButton({ claimId }: { claimId: string }) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm('Huỷ yêu cầu nhận món đồ này? Bạn vẫn gửi lại được sau.')) return
        startTransition(async () => {
          const result = await cancelClaimAction(claimId)
          if (result.ok) toast.success(result.message ?? 'Đã huỷ.')
          else toast.error(result.message ?? 'Không huỷ được.')
          router.refresh()
        })
      }}
      className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
      Huỷ yêu cầu này
    </button>
  )
}

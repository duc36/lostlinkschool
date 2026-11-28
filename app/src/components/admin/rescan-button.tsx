'use client'

/**
 * src/components/admin/rescan-button.tsx — nút quét lại toàn bộ gợi ý ghép nối.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, RefreshCw } from 'lucide-react'
import { rescanAction } from '@/server/actions/matches'

export function RescanButton() {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await rescanAction()
          if (result.ok) toast.success(result.message ?? 'Đã quét xong.')
          else toast.error(result.message ?? 'Quét thất bại.')
          router.refresh()
        })
      }
      className="from-brand-600 to-aqua-500 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r px-5 text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
      {pending ? 'Đang quét…' : 'Quét lại ngay'}
    </button>
  )
}

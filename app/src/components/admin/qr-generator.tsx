'use client'

/**
 * src/components/admin/qr-generator.tsx — chọn vị trí và sinh mã QR hàng loạt.
 */

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, QrCode } from 'lucide-react'
import { generateQrAction } from '@/server/actions/admin'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { cn } from '@/lib/utils'

type LocationOption = { id: string; code: string; name: string; building: string | null }

export function QrGenerator({ locations }: { locations: LocationOption[] }) {
  const [state, formAction, pending] = useActionState(generateQrAction, idleState)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const router = useRouter()

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã sinh mã.')
      setSelected(new Set())
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <form action={formAction} className="space-y-3">
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="locationIds" value={id} />
      ))}

      <div className="flex flex-wrap gap-1.5">
        {locations.map((location) => (
          <button
            key={location.id}
            type="button"
            onClick={() => toggle(location.id)}
            aria-pressed={selected.has(location.id)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              selected.has(location.id)
                ? 'bg-brand-500 text-white'
                : 'bg-[var(--card-hover)] text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            {location.code} · {location.name}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setSelected(new Set(locations.map((l) => l.id)))}
          className="text-brand-400 text-xs hover:underline"
        >
          Chọn tất cả
        </button>
        <button
          type="button"
          onClick={() => setSelected(new Set())}
          className="text-xs text-[var(--fg-muted)] hover:underline"
        >
          Bỏ chọn
        </button>

        <button
          type="submit"
          disabled={pending || selected.size === 0}
          className="from-brand-600 to-aqua-500 ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <QrCode className="size-4" />}
          Sinh mã cho {selected.size} vị trí
        </button>
      </div>
    </form>
  )
}

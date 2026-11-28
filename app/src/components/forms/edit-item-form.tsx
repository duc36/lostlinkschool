'use client'

/**
 * src/components/forms/edit-item-form.tsx — form sửa tin, một trang phẳng.
 */

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Save } from 'lucide-react'
import { updateItemAction } from '@/server/actions/items'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { CATEGORY_META, CATEGORY_ORDER, COLOR_META, COLOR_ORDER } from '@/config/taxonomy'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import type { Category, ColorTag } from '@/generated/prisma/enums'

type EditableItem = {
  id: string
  publicId: string
  title: string
  description: string
  distinguishingMarks: string | null
  brand: string | null
  category: Category
  colorTag: ColorTag | null
  locationId: string
  locationNote: string | null
}

export function EditItemForm({
  item,
  locations,
}: {
  item: EditableItem
  locations: Array<{ id: string; code: string; name: string; building: string | null }>
}) {
  const [state, formAction, pending] = useActionState(updateItemAction, idleState)
  const router = useRouter()

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã lưu.')
      router.push(`/tin/${item.publicId}`)
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="id" value={item.id} />

      <Field id="edit-title" label="Tên đồ vật" required error={state.errors?.title}>
        {(props) => <Input {...props} name="title" defaultValue={item.title} maxLength={120} />}
      </Field>

      <Field id="edit-description" label="Mô tả" required error={state.errors?.description}>
        {(props) => (
          <Textarea
            {...props}
            name="description"
            rows={5}
            maxLength={2000}
            defaultValue={item.description}
          />
        )}
      </Field>

      <Field
        id="edit-marks"
        label="Dấu hiệu riêng"
        error={state.errors?.distinguishingMarks}
        hint="Ô này giám thị dùng để xác minh chủ sở hữu."
      >
        {(props) => (
          <Textarea
            {...props}
            name="distinguishingMarks"
            rows={3}
            maxLength={500}
            defaultValue={item.distinguishingMarks ?? ''}
          />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Loại đồ</span>
          <Select name="category" defaultValue={item.category}>
            {CATEGORY_ORDER.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_META[value].label}
              </option>
            ))}
          </Select>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Màu</span>
          <Select name="colorTag" defaultValue={item.colorTag ?? ''}>
            <option value="">Không ghi màu</option>
            {COLOR_ORDER.map((value) => (
              <option key={value} value={value}>
                {COLOR_META[value].label}
              </option>
            ))}
          </Select>
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="edit-brand" label="Hãng hoặc model" error={state.errors?.brand}>
          {(props) => (
            <Input {...props} name="brand" defaultValue={item.brand ?? ''} maxLength={80} />
          )}
        </Field>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Vị trí</span>
          <Select name="locationId" defaultValue={item.locationId}>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.code} — {location.name}
              </option>
            ))}
          </Select>
        </label>
      </div>

      <Field id="edit-location-note" label="Ghi chú vị trí" error={state.errors?.locationNote}>
        {(props) => (
          <Input
            {...props}
            name="locationNote"
            maxLength={300}
            defaultValue={item.locationNote ?? ''}
          />
        )}
      </Field>

      {state.message && !state.ok && (
        <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="from-brand-600 to-aqua-500 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-7 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        Lưu thay đổi
      </button>
    </form>
  )
}

'use client'

/**
 * src/components/admin/location-editor.tsx — hộp thoại thêm/sửa vị trí.
 *
 * Cùng một component dùng cho cả hai việc: không truyền `location` thì nó là
 * nút "Thêm vị trí", truyền vào thì nó là nút "Sửa". Server Action nhận biết
 * qua việc có `id` hay không.
 *
 * Đây là pattern nên dùng lại: hai form thêm và sửa của cùng một thực thể
 * hầu như luôn giống nhau, và tách đôi chúng là nguồn của những cặp bug kiểu
 * "sửa được nhưng thêm thì lỗi".
 */

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog } from 'radix-ui'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { Loader2, Pencil, Plus, X } from 'lucide-react'
import { saveLocationAction } from '@/server/actions/admin'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { LOCATION_TYPE_META } from '@/config/taxonomy'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import type { LocationType } from '@/generated/prisma/enums'

type LocationInput = {
  id: string
  code: string
  name: string
  type: LocationType
  building: string | null
  floor: number | null
  description: string | null
  mapX: number | null
  mapY: number | null
  isActive: boolean
}

export function LocationEditor({ location }: { location?: LocationInput }) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(saveLocationAction, idleState)
  const router = useRouter()
  const isEdit = Boolean(location)

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã lưu.')
      setOpen(false)
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        {isEdit ? (
          <button
            type="button"
            className="flex size-8 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
            aria-label={`Sửa vị trí ${location!.code}`}
          >
            <Pencil className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            className="from-brand-600 to-aqua-500 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r px-5 text-sm font-semibold text-white"
          >
            <Plus className="size-4" />
            Thêm vị trí
          </button>
        )}
      </Dialog.Trigger>

      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-70 bg-black/65 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 14 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="glass fixed top-1/2 left-1/2 z-80 max-h-[88vh] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl p-6 sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <Dialog.Title className="text-lg font-bold">
                    {isEdit ? `Sửa ${location!.code}` : 'Thêm vị trí mới'}
                  </Dialog.Title>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="flex size-8 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--card-hover)]"
                      aria-label="Đóng"
                    >
                      <X className="size-4" />
                    </button>
                  </Dialog.Close>
                </div>

                <form action={formAction} className="mt-5 space-y-4">
                  {location && <input type="hidden" name="id" value={location.id} />}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id="loc-code"
                      label="Mã vị trí"
                      required
                      error={state.errors?.code}
                      hint="Ngắn, viết hoa. Ví dụ: A203, CT, NX."
                    >
                      {(props) => (
                        <Input
                          {...props}
                          name="code"
                          defaultValue={location?.code}
                          maxLength={20}
                          className="font-mono uppercase"
                        />
                      )}
                    </Field>

                    <Field id="loc-name" label="Tên đầy đủ" required error={state.errors?.name}>
                      {(props) => (
                        <Input
                          {...props}
                          name="name"
                          defaultValue={location?.name}
                          maxLength={100}
                        />
                      )}
                    </Field>
                  </div>

                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium">Loại vị trí</span>
                    <Select name="type" defaultValue={location?.type ?? 'CLASSROOM'}>
                      {(Object.keys(LOCATION_TYPE_META) as LocationType[]).map((value) => (
                        <option key={value} value={value}>
                          {LOCATION_TYPE_META[value].label}
                        </option>
                      ))}
                    </Select>
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="loc-building" label="Toà nhà" error={state.errors?.building}>
                      {(props) => (
                        <Input
                          {...props}
                          name="building"
                          defaultValue={location?.building ?? ''}
                          maxLength={20}
                          placeholder="A"
                        />
                      )}
                    </Field>
                    <Field id="loc-floor" label="Tầng" error={state.errors?.floor}>
                      {(props) => (
                        <Input
                          {...props}
                          name="floor"
                          type="number"
                          min={-1}
                          max={20}
                          defaultValue={location?.floor ?? ''}
                        />
                      )}
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id="loc-mapx"
                      label="Toạ độ X trên bản đồ"
                      error={state.errors?.mapX}
                      hint="0 = mép trái, 100 = mép phải."
                    >
                      {(props) => (
                        <Input
                          {...props}
                          name="mapX"
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          defaultValue={location?.mapX ?? ''}
                        />
                      )}
                    </Field>
                    <Field
                      id="loc-mapy"
                      label="Toạ độ Y trên bản đồ"
                      error={state.errors?.mapY}
                      hint="0 = mép trên, 100 = mép dưới."
                    >
                      {(props) => (
                        <Input
                          {...props}
                          name="mapY"
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          defaultValue={location?.mapY ?? ''}
                        />
                      )}
                    </Field>
                  </div>

                  <Field id="loc-desc" label="Mô tả" error={state.errors?.description}>
                    {(props) => (
                      <Textarea
                        {...props}
                        name="description"
                        rows={2}
                        maxLength={300}
                        defaultValue={location?.description ?? ''}
                        placeholder="Cạnh cầu thang bộ, đối diện phòng giáo viên."
                      />
                    )}
                  </Field>

                  <label className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      name="isActive"
                      defaultChecked={location?.isActive ?? true}
                      className="accent-brand-500 size-4"
                    />
                    Vị trí đang dùng (hiện trong danh sách chọn của form)
                  </label>

                  {state.message && !state.ok && (
                    <p
                      role="alert"
                      className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300"
                    >
                      {state.message}
                    </p>
                  )}

                  <div className="flex gap-3 pt-1">
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] text-sm font-medium"
                      >
                        Huỷ
                      </button>
                    </Dialog.Close>
                    <button
                      type="submit"
                      disabled={pending}
                      className="from-brand-600 to-aqua-500 inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {pending && <Loader2 className="size-4 animate-spin" />}
                      {isEdit ? 'Lưu thay đổi' : 'Thêm vị trí'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

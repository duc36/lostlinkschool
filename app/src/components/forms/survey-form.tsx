'use client'

/**
 * src/components/forms/survey-form.tsx — phiếu khảo sát.
 *
 * Bảy câu, không câu nào bắt buộc phải gõ chữ dài. Mọi lựa chọn đều là bấm.
 * Đây là quy tắc thiết kế của mọi phiếu khảo sát muốn có người trả lời: mỗi ô
 * text tự do làm rơi thêm một phần người dùng.
 */

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { toast } from 'sonner'
import { CheckCircle2, Loader2, Send } from 'lucide-react'
import { submitSurveyAction } from '@/server/actions/admin'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { CATEGORY_META, CATEGORY_ORDER } from '@/config/taxonomy'
import { Field, Input, Label, Select, Textarea } from '@/components/ui/field'
import { Card } from '@/components/ui/primitives'
import { cn } from '@/lib/utils'
import type { Category } from '@/generated/prisma/enums'

export function SurveyForm({
  locations,
}: {
  locations: Array<{ id: string; code: string; name: string }>
}) {
  const [state, formAction, pending] = useActionState(submitSurveyAction, idleState)
  const [categories, setCategories] = useState<Set<Category>>(new Set())
  const [places, setPlaces] = useState<Set<string>>(new Set())
  const [done, setDone] = useState(false)

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Cảm ơn bạn.')
      setDone(true)
    },
    onError: (message) => toast.error(message),
  })

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <CheckCircle2 className="size-12 text-emerald-400" />
          <h2 className="text-xl font-bold">Cảm ơn bạn đã trả lời</h2>
          <p className="max-w-md text-sm leading-relaxed text-[var(--fg-muted)]">
            Câu trả lời của bạn đã được ghi nhận. Nếu bạn đang mất một món đồ nào đó, đừng chờ kết
            quả khảo sát — báo ngay bây giờ, hệ thống bắt đầu tìm luôn.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/bao-mat"
              className="from-brand-600 to-aqua-500 rounded-xl bg-gradient-to-r px-5 py-2.5 text-sm font-semibold text-white"
            >
              Báo mất đồ
            </Link>
            <Link
              href="/tin"
              className="glass glass-hover rounded-xl px-5 py-2.5 text-sm font-medium"
            >
              Xem danh sách đồ nhặt được
            </Link>
          </div>
        </Card>
      </motion.div>
    )
  }

  function toggle<T>(set: Set<T>, value: T, update: (next: Set<T>) => void) {
    const next = new Set(set)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    update(next)
  }

  return (
    <form action={formAction} className="space-y-7">
      {[...categories].map((category) => (
        <input key={category} type="hidden" name="lostCategories" value={category} />
      ))}
      {[...places].map((place) => (
        <input key={place} type="hidden" name="lostLocations" value={place} />
      ))}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="respondentClass"
          label="Bạn học lớp nào?"
          required
          error={state.errors?.respondentClass}
        >
          {(props) => <Input {...props} name="respondentClass" placeholder="12A1" maxLength={20} />}
        </Field>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Khối</span>
          <Select name="grade" defaultValue="10">
            {[6, 7, 8, 9, 10, 11, 12].map((grade) => (
              <option key={grade} value={grade}>
                Khối {grade}
              </option>
            ))}
          </Select>
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="lostCount"
          label="Năm học này bạn mất bao nhiêu món đồ ở trường?"
          required
          error={state.errors?.lostCount}
          hint="Kể cả những món tìm lại được sau đó."
        >
          {(props) => (
            <Input {...props} name="lostCount" type="number" min={0} max={50} defaultValue={0} />
          )}
        </Field>

        <Field
          id="recoveredCount"
          label="Trong số đó bạn tìm lại được mấy món?"
          error={state.errors?.recoveredCount}
        >
          {(props) => (
            <Input
              {...props}
              name="recoveredCount"
              type="number"
              min={0}
              max={50}
              defaultValue={0}
            />
          )}
        </Field>
      </div>

      <div className="space-y-3">
        <Label>Bạn hay mất những loại đồ nào? (chọn nhiều được)</Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_ORDER.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => toggle(categories, value, setCategories)}
              aria-pressed={categories.has(value)}
              className={cn(
                'rounded-xl border px-3.5 py-2 text-sm transition-all',
                categories.has(value)
                  ? 'border-brand-500 bg-brand-500/12 text-brand-200'
                  : 'border-[var(--border-strong)] text-[var(--fg-muted)] hover:border-[var(--fg-subtle)]',
              )}
            >
              {CATEGORY_META[value].short ?? CATEGORY_META[value].label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <Label>Thường mất ở đâu nhất? (chọn nhiều được)</Label>
        <div className="no-scrollbar flex max-h-48 flex-wrap gap-2 overflow-y-auto">
          {locations.map((location) => (
            <button
              key={location.id}
              type="button"
              onClick={() => toggle(places, location.code, setPlaces)}
              aria-pressed={places.has(location.code)}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-xs transition-all',
                places.has(location.code)
                  ? 'border-aqua-500 bg-aqua-500/12 text-aqua-200'
                  : 'border-[var(--border-strong)] text-[var(--fg-muted)] hover:border-[var(--fg-subtle)]',
              )}
            >
              {location.name}
            </button>
          ))}
        </div>
      </div>

      <Field
        id="comment"
        label="Bạn muốn nhà trường làm gì để đỡ mất đồ hơn?"
        error={state.errors?.comment}
        hint="Không bắt buộc, nhưng đây là ô cho ra những ý hay nhất."
      >
        {(props) => (
          <Textarea
            {...props}
            name="comment"
            rows={3}
            maxLength={1000}
            placeholder="Mong trường có tủ đồ thất lạc ở gần căn tin, và nhắc trên loa vào cuối buổi."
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
        className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        Gửi phiếu
      </button>
    </form>
  )
}

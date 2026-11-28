'use client'

/**
 * src/components/forms/report-form.tsx — form báo mất và báo nhặt được.
 *
 * Một component phục vụ cả hai luồng, khác nhau ở prop `kind`. Hai form này
 * giống nhau tới 80%; tách thành hai file sẽ dẫn tới chuyện sửa một bên quên
 * bên kia — lỗi đã xảy ra ở bản nháp đầu tiên.
 *
 * ── Vì sao chia thành nhiều bước ──
 * Bản đầu tiên là một form dài 14 ô. Đặt cạnh nhau trên điện thoại, nó dài
 * bốn màn hình và người dùng bỏ dở ở ô thứ sáu. Chia thành năm bước, mỗi bước
 * ba tới bốn ô, thì mỗi màn hình chỉ hỏi một câu hỏi: "cái gì", "trông ra sao",
 * "ở đâu, lúc nào", "liên hệ thế nào", "kiểm lại đã đúng chưa".
 *
 * ── Vì sao vẫn là MỘT thẻ <form> ──
 * Mọi bước nằm trong cùng một `<form>`; các bước không hiện được ẩn bằng CSS
 * chứ không bị gỡ khỏi DOM. Nhờ vậy khi bấm Gửi, FormData chứa đủ mọi field,
 * và trình duyệt vẫn tự điền (autofill) được như một form thường.
 */

import { useActionState, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  HandHeart,
  Loader2,
  MapPin,
  QrCode,
  Search,
  SearchX,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { createItemAction } from '@/server/actions/items'
import { idleState, type ActionState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { CATEGORY_META, CATEGORY_ORDER, COLOR_META, COLOR_ORDER } from '@/config/taxonomy'
import { rules } from '@/config/site'
import { toLocalDateTimeValue } from '@/lib/format'
import { toSearchText } from '@/lib/text-vi'
import { cn } from '@/lib/utils'
import { Field, Input, Label, OptionCard, Select, Textarea } from '@/components/ui/field'
import { Badge } from '@/components/ui/primitives'
import type { Category, ColorTag, ItemKind } from '@/generated/prisma/enums'

export type LocationOption = {
  id: string
  code: string
  name: string
  building: string | null
  floor: number | null
}

type Step = { id: string; title: string; hint: string }

const STEPS: Step[] = [
  { id: 'what', title: 'Món đồ gì', hint: 'Loại đồ và một câu mô tả' },
  { id: 'looks', title: 'Trông thế nào', hint: 'Màu, hãng, dấu hiệu riêng, ảnh' },
  { id: 'where', title: 'Ở đâu, lúc nào', hint: 'Vị trí và thời điểm' },
  { id: 'who', title: 'Liên hệ với ai', hint: 'Để người kia tìm được bạn' },
  { id: 'review', title: 'Kiểm lại', hint: 'Đọc một lượt rồi gửi' },
]

/**
 * Field nào thuộc bước nào.
 *
 * Server trả lỗi theo tên field; giao diện cần biết phải quay về bước mấy.
 * Bảng này để ngoài component vì nó là hằng số — đặt bên trong thì nó được dựng
 * lại ở mỗi lần render mà chẳng để làm gì.
 */
const STEP_OF_FIELD: Record<string, number> = {
  title: 0,
  description: 0,
  category: 0,
  colorTag: 1,
  brand: 1,
  distinguishingMarks: 1,
  imageUrls: 1,
  approximateValue: 1,
  locationId: 2,
  occurredAt: 2,
  locationNote: 2,
  contactName: 3,
  contactClass: 3,
  contactPhone: 3,
  contactEmail: 3,
  storageState: 3,
  holderName: 3,
  storageLocationId: 3,
  storageNote: 3,
}

export function ReportForm({
  kind,
  locations,
  defaults,
  prefillLocationId,
}: {
  kind: ItemKind
  locations: LocationOption[]
  defaults: { name: string; className: string; phone: string; email: string }
  prefillLocationId?: string
}) {
  const router = useRouter()
  // Kiểu tường minh cho state: `idleState` là `ActionState<unknown>`, nên nếu
  // không nói rõ, TypeScript suy ra `data` là `unknown` và `data.publicId` báo lỗi.
  const [state, formAction, pending] = useActionState<
    ActionState<{ publicId: string; matchCount: number }>,
    FormData
  >(createItemAction, idleState)
  const [step, setStep] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  // State cục bộ chỉ để hiển thị bản xem trước và kiểm tra bước.
  // Giá trị thật gửi lên server vẫn lấy từ chính các ô input, không lấy từ đây.
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [colorTag, setColorTag] = useState<ColorTag | ''>('')
  const [locationId, setLocationId] = useState(prefillLocationId ?? '')
  const [occurredAt, setOccurredAt] = useState(() => toLocalDateTimeValue(new Date()))
  const [storageState, setStorageState] = useState<'WITH_FINDER' | 'AT_OFFICE'>('WITH_FINDER')
  const [images, setImages] = useState<Array<{ file: File; preview: string }>>([])
  const [locationQuery, setLocationQuery] = useState('')

  const isLost = kind === 'LOST'
  const selectedLocation = locations.find((l) => l.id === locationId)

  /** Gợi ý loại đồ ngay khi người dùng gõ tiêu đề. */
  const suggestedCategory = useMemo(() => {
    if (category) return null
    const haystack = toSearchText(`${title} ${description}`)
    if (haystack.length < 3) return null
    for (const value of CATEGORY_ORDER) {
      const meta = CATEGORY_META[value]
      const key = toSearchText(meta.short ?? meta.label)
      if (key && haystack.includes(key)) return value
    }
    return null
  }, [title, description, category])

  const filteredLocations = useMemo(() => {
    if (!locationQuery.trim()) return locations
    const needle = toSearchText(locationQuery)
    return locations.filter((l) =>
      toSearchText(`${l.code} ${l.name} ${l.building ?? ''}`).includes(needle),
    )
  }, [locationQuery, locations])

  // Dọn URL xem trước khi component bị gỡ, nếu không trình duyệt giữ blob
  // trong bộ nhớ tới khi đóng tab.
  useEffect(() => {
    return () => images.forEach((image) => URL.revokeObjectURL(image.preview))
  }, [images])

  useActionResult(state, {
    onSuccess: (data, message) => {
      toast.success(message ?? 'Đã đăng tin.')
      if (data?.publicId) router.push(`/tin/${data.publicId}?vua-dang=1`)
    },
    onError: (message, errors) => {
      toast.error(message)
      // Nhảy về bước đầu tiên có lỗi, để người dùng không phải tự đi tìm ô nào
      // đang đỏ trong năm bước.
      const steps = Object.keys(errors ?? {})
        .map((field) => STEP_OF_FIELD[field])
        .filter((step): step is number => step !== undefined)
      if (steps.length > 0) setStep(Math.min(...steps))
    },
  })

  function addImages(files: FileList | null) {
    if (!files) return
    const room = rules.maxImagesPerItem - images.length
    if (room <= 0) {
      toast.error(`Mỗi tin chỉ đính được tối đa ${rules.maxImagesPerItem} ảnh.`)
      return
    }
    const accepted: Array<{ file: File; preview: string }> = []
    for (const file of Array.from(files).slice(0, room)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" không phải ảnh.`)
        continue
      }
      if (file.size > rules.maxImageBytes) {
        toast.error(`"${file.name}" nặng quá ${Math.round(rules.maxImageBytes / 1024 / 1024)} MB.`)
        continue
      }
      accepted.push({ file, preview: URL.createObjectURL(file) })
    }
    setImages((prev) => [...prev, ...accepted])
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  /**
   * Kiểm tra tối thiểu ở client để không cho người dùng đi tiếp khi còn thiếu.
   * Đây **không phải** là bảo mật — server vẫn validate lại toàn bộ bằng Zod.
   * Nó chỉ để người dùng biết ngay, thay vì biết sau khi bấm Gửi.
   */
  function canAdvance(from: number): string | null {
    if (from === 0) {
      if (title.trim().length < 3) return 'Đặt tên món đồ, ít nhất 3 ký tự.'
      if (description.trim().length < 10) return 'Mô tả thêm một chút, ít nhất 10 ký tự.'
    }
    if (from === 2) {
      if (!locationId) return isLost ? 'Chọn nơi bạn nghi làm rơi.' : 'Chọn nơi bạn nhặt được.'
      if (!occurredAt) return 'Chọn thời điểm.'
    }
    return null
  }

  function next() {
    const problem = canAdvance(step)
    if (problem) {
      toast.error(problem)
      return
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div>
        <StepBar current={step} onJump={(i) => i < step && setStep(i)} />

        <form ref={formRef} action={formAction} className="mt-8">
          <input type="hidden" name="kind" value={kind} />
          {images.map((image, index) => (
            <HiddenFile key={index} name="images" file={image.file} />
          ))}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={STEPS[step]!.id}
              initial={{ opacity: 0, x: 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -26 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Mọi bước đều được render; bước không hiện bị ẩn bằng CSS để
                  FormData vẫn chứa đủ field khi gửi. */}
              <div className={step === 0 ? '' : 'hidden'}>
                <StepWhat
                  kind={kind}
                  title={title}
                  setTitle={setTitle}
                  description={description}
                  setDescription={setDescription}
                  category={category}
                  setCategory={setCategory}
                  suggested={suggestedCategory}
                  errors={state.errors}
                />
              </div>

              <div className={step === 1 ? '' : 'hidden'}>
                <StepLooks
                  colorTag={colorTag}
                  setColorTag={setColorTag}
                  images={images}
                  addImages={addImages}
                  removeImage={removeImage}
                  errors={state.errors}
                />
              </div>

              <div className={step === 2 ? '' : 'hidden'}>
                <StepWhere
                  kind={kind}
                  locations={filteredLocations}
                  locationQuery={locationQuery}
                  setLocationQuery={setLocationQuery}
                  locationId={locationId}
                  setLocationId={setLocationId}
                  occurredAt={occurredAt}
                  setOccurredAt={setOccurredAt}
                  errors={state.errors}
                />
              </div>

              <div className={step === 3 ? '' : 'hidden'}>
                <StepWho
                  kind={kind}
                  defaults={defaults}
                  storageState={storageState}
                  setStorageState={setStorageState}
                  locations={locations}
                  errors={state.errors}
                />
              </div>

              <div className={step === 4 ? '' : 'hidden'}>
                <StepReview
                  title={title}
                  description={description}
                  category={category}
                  colorTag={colorTag}
                  location={selectedLocation}
                  occurredAt={occurredAt}
                  imageCount={images.length}
                  onEdit={setStep}
                />
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-10 flex items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0 || pending}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)] disabled:pointer-events-none disabled:opacity-0"
            >
              <ArrowLeft className="size-4" />
              Quay lại
            </button>

            {/*
              `key` ở hai nhánh dưới đây trông thừa và không hề thừa.

              Không có nó, React thấy hai nhánh của ternary cùng render ra thẻ
              `button` ở cùng vị trí, nên nó **dùng lại đúng node DOM cũ** và chỉ
              sửa `type` với nội dung bên trong. Hậu quả là một cú bấm vật lý có
              thể làm hai việc: `mousedown` và `mouseup` rơi vào nút "Tiếp tục",
              `onClick` chạy `setStep(4)`, React đổi node đó thành `type="submit"`
              — rồi sự kiện `click` cuối cùng của chính cú bấm ấy rơi vào một nút
              submit và gửi luôn form. Người dùng bấm "Tiếp tục" ở bước 4 và tin
              được đăng ngay, không kịp đọc lại bước 5.

              Lỗi này lộ ra ở bộ test end-to-end khi máy chạy chậm, và nó chỉ xuất
              hiện lúc chậm — đúng loại lỗi khó tin nhất khi chỉ thử bằng tay.
              Đặt `key` khác nhau buộc React gỡ node cũ và tạo node mới, nên chuỗi
              sự kiện không thể chạy tiếp trên một nút đã đổi vai.
            */}
            {step < STEPS.length - 1 ? (
              <button
                key="next"
                type="button"
                onClick={next}
                className="from-brand-600 to-aqua-500 group inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-7 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
              >
                Tiếp tục
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </button>
            ) : (
              <button
                key="submit"
                type="submit"
                disabled={pending}
                className="from-brand-600 to-aqua-500 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-7 text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
              >
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Đang gửi…
                  </>
                ) : (
                  <>
                    {isLost ? <SearchX className="size-4" /> : <HandHeart className="size-4" />}
                    {isLost ? 'Gửi tin báo mất' : 'Gửi tin nhặt được'}
                  </>
                )}
              </button>
            )}
          </div>

          {state.message && !state.ok && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {state.message}
            </p>
          )}
        </form>
      </div>

      {/* `aria-label` biến khối này thành một landmark có tên. Trình đọc màn
          hình nhảy thẳng tới được, và test e2e cũng khoanh vùng được nó thay vì
          bắt trúng chữ trùng tên ở bước "Kiểm lại" đang bị ẩn. */}
      <aside aria-label="Xem trước tin" className="lg:sticky lg:top-24 lg:self-start">
        <PreviewCard
          kind={kind}
          title={title}
          description={description}
          category={category}
          colorTag={colorTag}
          location={selectedLocation}
          image={images[0]?.preview}
        />
      </aside>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────
 * Thanh bước
 * ──────────────────────────────────────────────────────────── */

function StepBar({ current, onJump }: { current: number; onJump: (index: number) => void }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        {STEPS.map((step, index) => (
          <button
            key={step.id}
            type="button"
            onClick={() => onJump(index)}
            disabled={index > current}
            className="group flex flex-1 flex-col gap-2 text-left disabled:cursor-default"
          >
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
              <motion.div
                className="from-brand-500 to-aqua-400 h-full rounded-full bg-gradient-to-r"
                initial={false}
                animate={{ width: index <= current ? '100%' : '0%' }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <span
              className={cn(
                'hidden text-xs font-medium transition-colors sm:block',
                index === current
                  ? 'text-[var(--fg)]'
                  : index < current
                    ? 'text-brand-400'
                    : 'text-[var(--fg-subtle)]',
              )}
            >
              {index < current && <Check className="mr-1 inline size-3" />}
              {step.title}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-[var(--fg-muted)]">
        Bước {current + 1} / {STEPS.length} — {STEPS[current]!.hint}
      </p>
    </div>
  )
}

/**
 * Đưa một File đã chọn trở lại vào form.
 *
 * Bài toán: người dùng chọn ảnh ở bước 2, nhưng `<input type="file">` không
 * gán giá trị bằng JavaScript được (vì lý do bảo mật — nếu gán được thì một
 * trang web có thể tự đính file bất kỳ trên máy bạn). Cách hợp lệ duy nhất là
 * dựng một `DataTransfer` rồi gán `input.files` từ đó.
 */
function HiddenFile({ name, file }: { name: string; file: File }) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const transfer = new DataTransfer()
    transfer.items.add(file)
    ref.current.files = transfer.files
  }, [file])

  return <input ref={ref} type="file" name={name} className="hidden" tabIndex={-1} aria-hidden />
}

/* ────────────────────────────────────────────────────────────
 * Từng bước
 * ──────────────────────────────────────────────────────────── */

function StepWhat({
  kind,
  title,
  setTitle,
  description,
  setDescription,
  category,
  setCategory,
  suggested,
  errors,
}: {
  kind: ItemKind
  title: string
  setTitle: (v: string) => void
  description: string
  setDescription: (v: string) => void
  category: Category | ''
  setCategory: (v: Category | '') => void
  suggested: Category | null
  errors?: Record<string, string>
}) {
  const isLost = kind === 'LOST'
  return (
    <div className="space-y-6">
      <Field
        id="title"
        label={isLost ? 'Bạn mất món gì?' : 'Bạn nhặt được món gì?'}
        required
        error={errors?.title}
        hint="Viết như đang kể cho bạn cùng lớp. Ví dụ: Máy tính Casio FX-580VN X màu đen."
      >
        {(props) => (
          <Input
            {...props}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isLost ? 'Máy tính Casio FX-580VN X' : 'Máy tính cầm tay Casio có sticker'}
            maxLength={120}
            autoComplete="off"
          />
        )}
      </Field>

      <Field
        id="description"
        label="Mô tả chi tiết"
        required
        error={errors?.description}
        hint="Càng chi tiết, hệ thống càng dễ tìm ra tin khớp. Nhắc tới màu, kích thước, hình dán, vết xước."
      >
        {(props) => (
          <Textarea
            {...props}
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            maxLength={2000}
            placeholder={
              isLost
                ? 'Em để quên trên bàn cuối lớp sau tiết Toán. Máy màu đen, mặt sau có dán sticker ghi 12A1, góc phải bị xước một đường.'
                : 'Nhặt được ở hành lang tầng 2 toà A lúc tan tiết 3. Máy màu đen, mặt sau có sticker ghi 12A1.'
            }
          />
        )}
      </Field>

      <div className="space-y-3">
        <Label>Loại đồ</Label>
        {suggested && (
          <button
            type="button"
            onClick={() => setCategory(suggested)}
            className="border-brand-500/35 bg-brand-500/10 text-brand-300 flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm"
          >
            <Sparkles className="size-4 shrink-0" />
            Có vẻ đây là <strong>{CATEGORY_META[suggested].label}</strong>. Bấm để chọn.
          </button>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CATEGORY_ORDER.map((value) => (
            <OptionCard key={value} checked={category === value} className="items-start py-3">
              <input
                type="radio"
                name="category"
                value={value}
                checked={category === value}
                onChange={() => setCategory(value)}
                className="sr-only"
              />
              <span className="text-sm font-medium">
                {CATEGORY_META[value].short ?? CATEGORY_META[value].label}
              </span>
              {CATEGORY_META[value].description && (
                <span className="text-[11px] leading-snug text-[var(--fg-subtle)]">
                  {CATEGORY_META[value].description}
                </span>
              )}
            </OptionCard>
          ))}
        </div>
      </div>
    </div>
  )
}

function StepLooks({
  colorTag,
  setColorTag,
  images,
  addImages,
  removeImage,
  errors,
}: {
  colorTag: ColorTag | ''
  setColorTag: (v: ColorTag | '') => void
  images: Array<{ file: File; preview: string }>
  addImages: (files: FileList | null) => void
  removeImage: (index: number) => void
  errors?: Record<string, string>
}) {
  const [dragging, setDragging] = useState(false)

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Label>Màu chủ đạo</Label>
        <div className="flex flex-wrap gap-2">
          {COLOR_ORDER.map((value) => {
            const meta = COLOR_META[value]
            const selected = colorTag === value
            return (
              <label
                key={value}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition-all',
                  selected
                    ? 'border-brand-500 bg-brand-500/10 ring-brand-500/20 ring-4'
                    : 'border-[var(--border-strong)] hover:border-[var(--fg-subtle)]',
                )}
              >
                <input
                  type="radio"
                  name="colorTag"
                  value={value}
                  checked={selected}
                  onChange={() => setColorTag(value)}
                  className="sr-only"
                />
                <span
                  className="size-4 rounded-full ring-1 ring-white/25"
                  style={{
                    background:
                      meta.swatch === 'conic'
                        ? 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)'
                        : meta.swatch,
                  }}
                  aria-hidden
                />
                {meta.label}
              </label>
            )
          })}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="brand"
          label="Hãng hoặc model"
          error={errors?.brand}
          hint="Bỏ trống nếu không nhớ."
        >
          {(props) => (
            <Input {...props} name="brand" placeholder="Casio, Lock&Lock, Mikkor…" maxLength={80} />
          )}
        </Field>
        <Field
          id="approximateValue"
          label="Giá trị ước tính (VNĐ)"
          error={errors?.approximateValue}
          hint="Giúp nhà trường ưu tiên xử lý. Không bắt buộc."
        >
          {(props) => (
            <Input
              {...props}
              name="approximateValue"
              type="number"
              min={0}
              step={1000}
              placeholder="500000"
            />
          )}
        </Field>
      </div>

      <Field
        id="distinguishingMarks"
        label="Dấu hiệu riêng"
        error={errors?.distinguishingMarks}
        hint="Đây là ô quan trọng nhất khi xác minh chủ sở hữu. Ghi thứ chỉ chủ thật mới biết."
      >
        {(props) => (
          <Textarea
            {...props}
            name="distinguishingMarks"
            rows={3}
            maxLength={500}
            placeholder="Sticker hình con mèo ở thân, vết xước dài ở nắp, chữ ký ở trang đầu…"
          />
        )}
      </Field>

      <div className="space-y-3">
        <Label>
          Ảnh ({images.length}/{rules.maxImagesPerItem})
        </Label>
        <label
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            addImages(e.dataTransfer.files)
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors',
            dragging
              ? 'border-brand-500 bg-brand-500/10'
              : 'border-[var(--border-strong)] hover:border-[var(--fg-subtle)]',
          )}
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="sr-only"
            onChange={(e) => {
              addImages(e.target.files)
              e.target.value = ''
            }}
          />
          <Camera className="text-brand-400 size-8" />
          <span className="text-sm font-medium">Kéo ảnh vào đây, hoặc bấm để chọn</span>
          <span className="text-xs text-[var(--fg-subtle)]">
            JPG, PNG, WebP hoặc GIF · tối đa {Math.round(rules.maxImageBytes / 1024 / 1024)} MB mỗi
            ảnh
          </span>
        </label>

        {images.length > 0 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {images.map((image, index) => (
              <motion.div
                key={image.preview}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group relative aspect-square overflow-hidden rounded-xl ring-1 ring-[var(--border-strong)]"
              >
                <Image src={image.preview} alt="" fill className="object-cover" unoptimized />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-lg bg-black/60 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 focus:opacity-100"
                  aria-label={`Xoá ảnh ${index + 1}`}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StepWhere({
  kind,
  locations,
  locationQuery,
  setLocationQuery,
  locationId,
  setLocationId,
  occurredAt,
  setOccurredAt,
  errors,
}: {
  kind: ItemKind
  locations: LocationOption[]
  locationQuery: string
  setLocationQuery: (v: string) => void
  locationId: string
  setLocationId: (v: string) => void
  occurredAt: string
  setOccurredAt: (v: string) => void
  errors?: Record<string, string>
}) {
  const isLost = kind === 'LOST'
  const grouped = useMemo(() => {
    const map = new Map<string, LocationOption[]>()
    for (const location of locations) {
      const key = location.building ? `Toà ${location.building}` : 'Khu vực chung'
      const list = map.get(key) ?? []
      list.push(location)
      map.set(key, list)
    }
    return [...map.entries()]
  }, [locations])

  return (
    <div className="space-y-6">
      <input type="hidden" name="locationId" value={locationId} />

      <div className="space-y-3">
        <Label required>{isLost ? 'Bạn nghi làm rơi ở đâu?' : 'Bạn nhặt được ở đâu?'}</Label>

        <div className="border-aqua-500/25 bg-aqua-500/8 flex items-start gap-3 rounded-xl border px-4 py-3">
          <QrCode className="text-aqua-400 mt-0.5 size-4.5 shrink-0" />
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            Nếu bạn đang đứng ngay tại chỗ đó, hãy tìm tờ giấy dán tường có mã QR và quét nó — ô này
            sẽ tự điền. Nhanh hơn và ít sai hơn gõ tay.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
          <Input
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            placeholder="Gõ tên phòng, ví dụ A203 hoặc căn tin…"
            className="pl-11"
            aria-label="Tìm vị trí"
          />
        </div>

        <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-[var(--border-strong)] p-3">
          {grouped.length === 0 && (
            <p className="py-6 text-center text-sm text-[var(--fg-subtle)]">
              Không có vị trí nào khớp. Thử gõ ngắn hơn.
            </p>
          )}
          {grouped.map(([group, list]) => (
            <div key={group}>
              <p className="flex items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold tracking-wider text-[var(--fg-subtle)] uppercase">
                <Building2 className="size-3" />
                {group}
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {list.map((location) => (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => setLocationId(location.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                      locationId === location.id
                        ? 'bg-brand-500/15 text-brand-200 ring-brand-500/30 ring-1'
                        : 'hover:bg-[var(--card-hover)]',
                    )}
                  >
                    <MapPin className="size-4 shrink-0 opacity-60" />
                    <span className="min-w-0 flex-1 truncate">{location.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--fg-subtle)]">
                      {location.code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {errors?.locationId && (
          <p role="alert" className="text-xs text-red-400">
            {errors.locationId}
          </p>
        )}
      </div>

      <Field
        id="occurredAt"
        label={isLost ? 'Mất vào lúc nào?' : 'Nhặt được vào lúc nào?'}
        required
        error={errors?.occurredAt}
        hint="Không nhớ chính xác cũng không sao — chọn khoảng gần đúng. Hệ thống có tính tới sai số."
      >
        {(props) => (
          <div className="relative">
            <Clock className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
            <Input
              {...props}
              name="occurredAt"
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              max={toLocalDateTimeValue(new Date())}
              className="pl-11"
            />
          </div>
        )}
      </Field>

      <Field
        id="locationNote"
        label="Ghi chú thêm về vị trí"
        error={errors?.locationNote}
        hint="Ví dụ: bàn cuối dãy trong cùng, cạnh cửa sổ."
      >
        {(props) => (
          <Input
            {...props}
            name="locationNote"
            maxLength={300}
            placeholder="Bàn cuối dãy trong cùng"
          />
        )}
      </Field>
    </div>
  )
}

function StepWho({
  kind,
  defaults,
  storageState,
  setStorageState,
  locations,
  errors,
}: {
  kind: ItemKind
  defaults: { name: string; className: string; phone: string; email: string }
  storageState: 'WITH_FINDER' | 'AT_OFFICE'
  setStorageState: (v: 'WITH_FINDER' | 'AT_OFFICE') => void
  locations: LocationOption[]
  errors?: Record<string, string>
}) {
  const offices = locations.filter((l) => l.code.startsWith('VP') || l.name.includes('Văn phòng'))

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="contactName" label="Họ và tên" required error={errors?.contactName}>
          {(props) => (
            <Input
              {...props}
              name="contactName"
              defaultValue={defaults.name}
              maxLength={80}
              autoComplete="name"
            />
          )}
        </Field>
        <Field id="contactClass" label="Lớp" error={errors?.contactClass} hint="Ví dụ: 12A1">
          {(props) => (
            <Input
              {...props}
              name="contactClass"
              defaultValue={defaults.className}
              maxLength={20}
              placeholder="12A1"
            />
          )}
        </Field>
        <Field
          id="contactPhone"
          label="Số điện thoại"
          error={errors?.contactPhone}
          hint="Chỉ giám thị và người được ghép nối mới thấy đầy đủ. Trang công khai chỉ hiện 0912***678."
        >
          {(props) => (
            <Input
              {...props}
              name="contactPhone"
              type="tel"
              inputMode="numeric"
              defaultValue={defaults.phone}
              placeholder="0912345678"
              autoComplete="tel"
            />
          )}
        </Field>
        <Field id="contactEmail" label="Email" error={errors?.contactEmail}>
          {(props) => (
            <Input
              {...props}
              name="contactEmail"
              type="email"
              defaultValue={defaults.email}
              autoComplete="email"
            />
          )}
        </Field>
      </div>

      {kind === 'FOUND' && (
        <div className="space-y-4 rounded-2xl border border-[var(--border-strong)] p-5">
          <div>
            <Label required>Món đồ đang ở đâu?</Label>
            <p className="mt-1 text-xs text-[var(--fg-subtle)]">
              Nộp cho văn phòng giám thị là cách an toàn nhất, và bạn được cộng gấp đôi điểm việc
              tốt.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <OptionCard checked={storageState === 'AT_OFFICE'}>
              <input
                type="radio"
                name="storageState"
                value="AT_OFFICE"
                checked={storageState === 'AT_OFFICE'}
                onChange={() => setStorageState('AT_OFFICE')}
                className="sr-only"
              />
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Building2 className="size-4" />
                Đã nộp văn phòng
              </span>
              <span className="text-xs leading-relaxed text-[var(--fg-subtle)]">
                Bạn đã mang xuống văn phòng giám thị hoặc đoàn – đội.
              </span>
              <Badge tone="success" size="sm" className="mt-1 self-start">
                +{rules.points.submitToOffice} điểm việc tốt
              </Badge>
            </OptionCard>

            <OptionCard checked={storageState === 'WITH_FINDER'}>
              <input
                type="radio"
                name="storageState"
                value="WITH_FINDER"
                checked={storageState === 'WITH_FINDER'}
                onChange={() => setStorageState('WITH_FINDER')}
                className="sr-only"
              />
              <span className="text-sm font-semibold">Mình đang giữ</span>
              <span className="text-xs leading-relaxed text-[var(--fg-subtle)]">
                Bạn giữ và sẽ trao tận tay khi tìm được chủ.
              </span>
              <Badge size="sm" className="mt-1 self-start">
                +{rules.points.reportFound} điểm việc tốt
              </Badge>
            </OptionCard>
          </div>

          {storageState === 'AT_OFFICE' && offices.length > 0 && (
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Nộp ở đâu</span>
              <Select name="storageLocationId" defaultValue={offices[0]!.id}>
                {offices.map((office) => (
                  <option key={office.id} value={office.id}>
                    {office.name}
                  </option>
                ))}
              </Select>
            </label>
          )}

          <Field id="storageNote" label="Ghi chú bàn giao" hint="Ví dụ: đã đưa cho cô Hoa lúc 16h.">
            {(props) => <Input {...props} name="storageNote" maxLength={300} />}
          </Field>
        </div>
      )}
    </div>
  )
}

function StepReview({
  title,
  description,
  category,
  colorTag,
  location,
  occurredAt,
  imageCount,
  onEdit,
}: {
  title: string
  description: string
  category: Category | ''
  colorTag: ColorTag | ''
  location?: LocationOption
  occurredAt: string
  imageCount: number
  onEdit: (step: number) => void
}) {
  const rows: Array<[string, string, number]> = [
    ['Tên món đồ', title || '(chưa điền)', 0],
    ['Mô tả', description || '(chưa điền)', 0],
    ['Loại đồ', category ? CATEGORY_META[category].label : 'Chưa chọn — hệ thống sẽ tự đoán', 0],
    ['Màu', colorTag ? COLOR_META[colorTag].label : 'Chưa chọn', 1],
    ['Ảnh', imageCount > 0 ? `${imageCount} ảnh` : 'Không có ảnh', 1],
    ['Vị trí', location ? `${location.name} (${location.code})` : '(chưa chọn)', 2],
    ['Thời điểm', occurredAt ? occurredAt.replace('T', ' lúc ') : '(chưa chọn)', 2],
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/8 px-5 py-4">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" />
        <div>
          <p className="text-sm font-semibold">Đọc lại một lượt trước khi gửi</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
            Ngay sau khi gửi, hệ thống sẽ so tin của bạn với mọi tin ở phía bên kia và báo cho bạn
            nếu tìm thấy tin khớp. Bạn vẫn sửa được tin sau khi đăng.
          </p>
        </div>
      </div>

      <dl className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border-strong)]">
        {rows.map(([label, value, stepIndex]) => (
          <div key={label} className="flex items-start gap-4 px-5 py-3.5">
            <dt className="w-28 shrink-0 text-xs text-[var(--fg-subtle)]">{label}</dt>
            <dd className="min-w-0 flex-1 text-sm break-words">{value}</dd>
            <button
              type="button"
              onClick={() => onEdit(stepIndex)}
              className="text-brand-400 shrink-0 text-xs hover:underline"
            >
              Sửa
            </button>
          </div>
        ))}
      </dl>

      <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
        Bằng việc gửi tin, bạn xác nhận thông tin trên là đúng. Tin sai sự thật để chiếm đoạt đồ của
        người khác sẽ bị khoá tài khoản và báo về giáo viên chủ nhiệm.
      </p>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────
 * Bản xem trước
 * ──────────────────────────────────────────────────────────── */

function PreviewCard({
  kind,
  title,
  description,
  category,
  colorTag,
  location,
  image,
}: {
  kind: ItemKind
  title: string
  description: string
  category: Category | ''
  colorTag: ColorTag | ''
  location?: LocationOption
  image?: string
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold tracking-[0.18em] text-[var(--fg-subtle)] uppercase">
        Xem trước
      </p>
      <div className="glass overflow-hidden rounded-2xl">
        <div className="bg-grid-sm relative aspect-[4/3] bg-[var(--bg-sunken)]">
          {image ? (
            <Image src={image} alt="" fill className="object-cover" unoptimized />
          ) : (
            <div className="flex size-full items-center justify-center">
              <Camera className="size-8 text-[var(--fg-subtle)]" />
            </div>
          )}
          <div className="absolute top-3 left-3">
            <Badge tone={kind === 'LOST' ? 'danger' : 'success'} size="sm">
              {kind === 'LOST' ? 'Mất' : 'Nhặt được'}
            </Badge>
          </div>
        </div>
        <div className="space-y-2.5 p-4">
          <div className="flex flex-wrap gap-1.5">
            {category && (
              <Badge size="sm" className={CATEGORY_META[category].className}>
                {CATEGORY_META[category].short ?? CATEGORY_META[category].label}
              </Badge>
            )}
            {colorTag && (
              <Badge size="sm">
                <span
                  className="size-2.5 rounded-full"
                  style={{
                    background:
                      COLOR_META[colorTag].swatch === 'conic'
                        ? 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)'
                        : COLOR_META[colorTag].swatch,
                  }}
                />
                {COLOR_META[colorTag].label}
              </Badge>
            )}
          </div>
          <p className={cn('font-semibold', !title && 'text-[var(--fg-subtle)]')}>
            {title || 'Tên món đồ sẽ hiện ở đây'}
          </p>
          <p className="line-clamp-3 text-sm leading-relaxed text-[var(--fg-muted)]">
            {description || 'Mô tả sẽ hiện ở đây khi bạn gõ.'}
          </p>
          {location && (
            <p className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
              <MapPin className="size-3.5" />
              {location.name}
            </p>
          )}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
        Đây là cách tin của bạn xuất hiện trong danh sách. Số điện thoại không hiện công khai.
      </p>
    </div>
  )
}

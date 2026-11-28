'use client'

/**
 * src/components/item/claim-dialog.tsx — hộp thoại "Đây là đồ của tôi".
 *
 * Đây là chỗ hệ thống phải cẩn thận nhất. Ai cũng có thể bấm nút này và nói
 * món đồ là của mình. Thứ chặn được chuyện đó không phải là mật khẩu, mà là
 * những câu hỏi mà chỉ chủ thật mới trả lời được — và những câu hỏi ấy được
 * sinh ra từ chính dữ liệu của tin, cố ý tránh những gì đã hiện công khai.
 *
 * Câu trả lời không được so tự động. Giám thị đọc và quyết định. Máy không đủ
 * hiểu tiếng Việt để phân biệt "vết xước ở góc phải" với "vết xước ở góc trái",
 * và nhầm ở đây nghĩa là trao đồ cho nhầm người.
 */

import { useActionState, useState } from 'react'
import { Dialog } from 'radix-ui'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { HandHeart, Loader2, ShieldQuestion, X } from 'lucide-react'
import { createClaimAction } from '@/server/actions/claims'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { Textarea } from '@/components/ui/field'

export function ClaimDialog({
  itemId,
  itemTitle,
  questions,
  disabled,
  disabledReason,
}: {
  itemId: string
  itemTitle: string
  questions: string[]
  disabled?: boolean
  disabledReason?: string
}) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(createClaimAction, idleState)

  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã gửi yêu cầu.')
      setOpen(false)
    },
    onError: (message) => toast.error(message),
  })

  if (disabled) {
    return (
      <div className="rounded-xl border border-[var(--border-strong)] px-5 py-4 text-sm text-[var(--fg-muted)]">
        {disabledReason}
      </div>
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
        >
          <HandHeart className="size-4.5" />
          Đây là đồ của tôi
        </button>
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
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 16 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="glass fixed top-1/2 left-1/2 z-80 max-h-[88vh] w-[min(38rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl p-6 shadow-[var(--shadow-lift)] sm:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="text-xl font-bold">Xác minh chủ sở hữu</Dialog.Title>
                    <Dialog.Description className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                      Trả lời vài câu để giám thị đối chiếu với món đồ đang giữ. Đây là bước bảo vệ
                      chính bạn: nếu ai đó nhận nhầm đồ của bạn, họ cũng phải qua đúng bước này.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)]"
                      aria-label="Đóng"
                    >
                      <X className="size-4.5" />
                    </button>
                  </Dialog.Close>
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3">
                  <ShieldQuestion className="mt-0.5 size-4.5 shrink-0 text-amber-400" />
                  <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                    Trả lời sai sự thật để lấy đồ của người khác là hành vi gian dối. Mọi yêu cầu
                    đều được ghi lại kèm tên, lớp và thời gian.
                  </p>
                </div>

                <form action={formAction} className="mt-6 space-y-5">
                  <input type="hidden" name="itemId" value={itemId} />

                  <p className="text-sm">
                    Món đồ: <strong>{itemTitle}</strong>
                  </p>

                  {questions.map((question, index) => (
                    <div key={question} className="space-y-2">
                      <input type="hidden" name="question[]" value={question} />
                      <label htmlFor={`answer-${index}`} className="block text-sm font-medium">
                        {index + 1}. {question}
                      </label>
                      <Textarea
                        id={`answer-${index}`}
                        name="answer[]"
                        rows={2}
                        required
                        maxLength={500}
                        placeholder="Trả lời càng cụ thể càng tốt…"
                      />
                    </div>
                  ))}

                  <div className="space-y-2">
                    <label htmlFor="claim-message" className="block text-sm font-medium">
                      Nhắn thêm cho giám thị (không bắt buộc)
                    </label>
                    <Textarea
                      id="claim-message"
                      name="message"
                      rows={2}
                      maxLength={1000}
                      placeholder="Em học lớp 12A1, giờ ra chơi em xuống văn phòng nhận được ạ."
                    />
                  </div>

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
                        className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] text-sm font-medium transition-colors hover:bg-[var(--card-hover)]"
                      >
                        Huỷ
                      </button>
                    </Dialog.Close>
                    <button
                      type="submit"
                      disabled={pending}
                      className="from-brand-600 to-aqua-500 inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
                    >
                      {pending ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Đang gửi…
                        </>
                      ) : (
                        'Gửi yêu cầu'
                      )}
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

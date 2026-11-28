'use client'

/**
 * src/components/admin/claim-decision-panel.tsx — ba nút quyết định của giám thị.
 *
 * Bố cục thay đổi theo trạng thái, và đó là chủ đích: ở mỗi thời điểm chỉ hiện
 * đúng những hành động hợp lệ. Máy trạng thái ở `services/claims.ts` cũng chặn
 * các bước sai, nhưng chặn ở giao diện thì người dùng không bao giờ gặp lỗi.
 *
 * Nút "Từ chối" cố ý không phải nút màu đỏ to đặt cạnh nút "Duyệt". Hai hành
 * động ngược nhau đặt sát nhau, cùng kích cỡ, là công thức gây bấm nhầm.
 */

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { BadgeCheck, Check, Copy, Loader2, PackageCheck, X } from 'lucide-react'
import { decideClaimAction, handOverAction } from '@/server/actions/claims'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { Input, Textarea } from '@/components/ui/field'
import type { ClaimStatus } from '@/generated/prisma/enums'

export function ClaimDecisionPanel({
  claimId,
  status,
  handoverCode,
}: {
  claimId: string
  status: ClaimStatus
  handoverCode: string | null
}) {
  const router = useRouter()
  const [decisionState, decisionAction, decisionPending] = useActionState(
    decideClaimAction,
    idleState,
  )
  const [handoverState, handoverFormAction, handoverPending] = useActionState(
    handOverAction,
    idleState,
  )
  const [rejecting, setRejecting] = useState(false)
  const [copied, setCopied] = useState(false)

  useActionResult(decisionState, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã lưu.')
      setRejecting(false)
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  useActionResult(handoverState, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã bàn giao.')
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })

  if (status === 'HANDED_OVER') {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-4 py-4 text-center">
        <PackageCheck className="mx-auto size-7 text-emerald-400" />
        <p className="mt-2 text-sm font-semibold">Đã bàn giao xong</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
          Món đồ đã được đánh dấu là đã trả, và người nhặt được đã được cộng điểm việc tốt.
        </p>
      </div>
    )
  }

  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <p className="rounded-xl border border-[var(--border-strong)] px-4 py-4 text-center text-sm text-[var(--fg-muted)]">
        Yêu cầu này đã đóng. Không còn thao tác nào.
      </p>
    )
  }

  if (status === 'APPROVED') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-4 py-4 text-center">
          <p className="text-xs text-[var(--fg-subtle)]">MÃ BÀN GIAO ĐÃ GỬI CHO HỌC SINH</p>
          <div className="mt-2 flex items-center justify-center gap-2">
            <p className="font-mono text-3xl font-bold tracking-[0.25em] text-emerald-300">
              {handoverCode}
            </p>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(handoverCode ?? '')
                setCopied(true)
                setTimeout(() => setCopied(false), 1600)
              }}
              className="flex size-8 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--card-hover)]"
              aria-label="Sao chép mã"
            >
              {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
            </button>
          </div>
        </div>

        <form action={handoverFormAction} className="space-y-3">
          <input type="hidden" name="claimId" value={claimId} />
          <label htmlFor="handover-code" className="block text-sm font-medium">
            Nhập mã học sinh đọc cho bạn
          </label>
          <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
            Đừng đọc mã ra trước. Để học sinh đọc, bạn gõ vào đây. Đó là cả điểm của bước này.
          </p>
          <Input
            id="handover-code"
            name="code"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            className="text-center font-mono text-2xl tracking-[0.3em]"
            required
          />
          <button
            type="submit"
            disabled={handoverPending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-semibold text-white transition-colors hover:bg-emerald-400 disabled:opacity-60"
          >
            {handoverPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <PackageCheck className="size-4" />
            )}
            Xác nhận đã trao đồ
          </button>
        </form>
      </div>
    )
  }

  // PENDING hoặc VERIFYING
  return (
    <div className="space-y-3">
      <form action={decisionAction}>
        <input type="hidden" name="claimId" value={claimId} />
        <button
          type="submit"
          name="decision"
          value="APPROVE"
          disabled={decisionPending}
          className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
        >
          {decisionPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <BadgeCheck className="size-4.5" />
          )}
          Duyệt và sinh mã bàn giao
        </button>
      </form>

      <AnimatePresence initial={false}>
        {rejecting ? (
          <motion.form
            key="reject-form"
            action={decisionAction}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-3 overflow-hidden"
          >
            <input type="hidden" name="claimId" value={claimId} />
            <label htmlFor="reject-reason" className="block text-sm font-medium">
              Lý do từ chối
            </label>
            <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
              Học sinh sẽ đọc được câu này. Viết cụ thể để bạn ấy biết cần bổ sung gì, thay vì chỉ
              biết mình bị từ chối.
            </p>
            <Textarea
              id="reject-reason"
              name="reason"
              rows={3}
              maxLength={500}
              placeholder="Đặc điểm em mô tả không khớp với món đồ đang giữ. Mời em xuống văn phòng để xem trực tiếp."
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejecting(false)}
                className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] text-sm font-medium"
              >
                Quay lại
              </button>
              <button
                type="submit"
                name="decision"
                value="REJECT"
                disabled={decisionPending}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-500/90 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
              >
                {decisionPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <X className="size-4" />
                )}
                Từ chối
              </button>
            </div>
          </motion.form>
        ) : (
          <motion.button
            key="reject-trigger"
            type="button"
            onClick={() => setRejecting(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full rounded-xl px-4 py-2.5 text-sm text-[var(--fg-muted)] transition-colors hover:bg-red-500/10 hover:text-red-300"
          >
            Thông tin không khớp — từ chối yêu cầu
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

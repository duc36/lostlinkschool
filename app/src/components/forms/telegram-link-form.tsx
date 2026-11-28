'use client'

/**
 * src/components/forms/telegram-link-form.tsx — nối tài khoản với bot Telegram.
 *
 * Telegram không cho phép bot chủ động nhắn tin cho một người chưa từng nhắn
 * cho nó. Vì vậy luồng bắt buộc phải là: người dùng nhắn `/start` cho bot
 * trước, bot trả về `chatId`, người dùng dán mã đó vào đây.
 *
 * Đây là một ràng buộc chống spam của Telegram, không phải thiếu sót của thiết
 * kế — và giải thích nó cho người dùng ngay tại chỗ sẽ đỡ được rất nhiều câu
 * hỏi "sao em làm mãi không được".
 */

import { useActionState } from 'react'
import { toast } from 'sonner'
import { Check, ExternalLink, Loader2 } from 'lucide-react'
import { linkTelegramAction } from '@/server/actions/notifications'
import { idleState } from '@/server/actions/types'
import { useActionResult } from '@/hooks/use-action-result'
import { Input } from '@/components/ui/field'

export function TelegramLinkForm({ current }: { current: string | null }) {
  const [state, formAction, pending] = useActionState(linkTelegramAction, idleState)

  useActionResult(state, {
    onSuccess: (_data, message) => toast.success(message ?? 'Đã lưu.'),
    onError: (message) => toast.error(message),
  })

  if (current) {
    return (
      <div className="mt-3 space-y-3">
        <p className="flex items-center gap-2 text-sm text-emerald-300">
          <Check className="size-4" />
          Đã nối. Bot sẽ nhắn cho bạn khi có tin khớp.
        </p>
        <p className="font-mono text-xs text-[var(--fg-subtle)]">Chat ID: {current}</p>
        <form action={formAction} className="flex gap-2">
          <Input name="chatId" defaultValue={current} className="font-mono" aria-label="Chat ID" />
          <button
            type="submit"
            disabled={pending}
            className="glass h-12 shrink-0 rounded-xl px-4 text-sm font-medium disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : 'Đổi'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="mt-3 space-y-3">
      <ol className="space-y-2 text-xs leading-relaxed text-[var(--fg-muted)]">
        <li>
          <strong className="text-[var(--fg)]">1.</strong> Mở Telegram, tìm bot của trường và nhắn{' '}
          <code className="rounded bg-[var(--bg-sunken)] px-1.5 py-0.5 font-mono">/start</code>.
        </li>
        <li>
          <strong className="text-[var(--fg)]">2.</strong> Bot trả lại một dãy số — đó là Chat ID
          của bạn.
        </li>
        <li>
          <strong className="text-[var(--fg)]">3.</strong> Dán dãy số đó vào ô dưới đây.
        </li>
      </ol>

      <form action={formAction} className="flex gap-2">
        <Input
          name="chatId"
          placeholder="123456789"
          inputMode="numeric"
          className="font-mono"
          aria-label="Chat ID Telegram"
        />
        <button
          type="submit"
          disabled={pending}
          className="from-brand-600 to-aqua-500 h-12 shrink-0 rounded-xl bg-gradient-to-r px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : 'Nối'}
        </button>
      </form>

      <a
        href="https://t.me"
        target="_blank"
        rel="noreferrer noopener"
        className="text-aqua-400 inline-flex items-center gap-1.5 text-xs hover:underline"
      >
        Mở Telegram
        <ExternalLink className="size-3" />
      </a>
    </div>
  )
}

'use client'

/**
 * src/app/error.tsx — error boundary của toàn ứng dụng.
 *
 * File này **bắt buộc** phải là Client Component: nó cần bắt lỗi xảy ra ở phía
 * trình duyệt, và cần một nút gọi `reset()`.
 *
 * Hai điều một trang lỗi tốt phải làm, và cả hai đều hay bị bỏ qua:
 *
 *   1. **Không hiện stack trace cho người dùng.** Thông báo lỗi thô thường lộ
 *      tên bảng, tên cột, đôi khi cả chuỗi kết nối. Ở production, Next.js đã
 *      thay `error.message` bằng một chuỗi chung và chỉ giữ lại `digest` — mã
 *      để tra trong log server.
 *   2. **Cho một đường thoát.** Thử lại, hoặc về trang chủ. Một trang lỗi cụt
 *      buộc người dùng phải bấm nút Back của trình duyệt.
 */

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, Home, RefreshCw } from 'lucide-react'
import { Container } from '@/components/ui/primitives'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Ở dự án thật, đây là chỗ gửi lỗi sang Sentry hoặc dịch vụ tương đương.
    // Khi chạy trên máy mình, in ra console là đủ để đọc.
    console.error('[error boundary]', error)
  }, [error])

  return (
    <div className="flex min-h-[70vh] items-center py-20">
      <Container size="narrow" className="text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5">
          <AlertTriangle className="size-8 text-amber-400" />
        </div>

        <h1 className="mt-6 text-2xl font-bold sm:text-3xl">Có gì đó vừa hỏng</h1>
        <p className="mx-auto mt-3 max-w-lg leading-relaxed text-[var(--fg-muted)]">
          Lỗi đã được ghi lại. Bạn thử lại xem sao — phần lớn trường hợp là do kết nối chập chờn và
          lần thứ hai sẽ chạy được.
        </p>

        {error.digest && (
          <p className="mt-4 font-mono text-xs text-[var(--fg-subtle)]">Mã lỗi: {error.digest}</p>
        )}

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="from-brand-600 to-aqua-500 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-6 text-sm font-semibold text-white"
          >
            <RefreshCw className="size-4" />
            Thử lại
          </button>
          <Link
            href="/"
            className="glass glass-hover inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-medium"
          >
            <Home className="size-4" />
            Về trang chủ
          </Link>
        </div>

        <p className="mt-10 text-xs leading-relaxed text-[var(--fg-subtle)]">
          Nếu lỗi lặp lại nhiều lần, báo cho thầy cô phụ trách hệ thống kèm mã lỗi ở trên. Mã đó
          giúp tra đúng dòng log trên máy chủ.
        </p>
      </Container>
    </div>
  )
}

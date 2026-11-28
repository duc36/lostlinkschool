/**
 * src/app/(app)/khao-sat/page.tsx — phiếu khảo sát học sinh.
 *
 * Đây là Giai đoạn 1 của kế hoạch triển khai, và nó cố ý **không yêu cầu đăng
 * nhập**. Bắt đăng nhập trước khi trả lời một phiếu một phút sẽ làm mất phần
 * lớn người trả lời, và dữ liệu khảo sát cần số lượng hơn cần danh tính.
 *
 * Đổi lại, phiếu không gắn với ai cả — không truy ngược được ai đã trả lời gì.
 * Đó là đánh đổi có ý thức, và cũng là điều nên nói rõ với học sinh.
 */

import type { Metadata } from 'next'
import { ClipboardList } from 'lucide-react'
import { db } from '@/server/db'
import { Container } from '@/components/ui/primitives'
import { SurveyForm } from '@/components/forms/survey-form'

export const metadata: Metadata = {
  title: 'Phiếu khảo sát',
  description:
    'Một phút để cho nhà trường biết bạn hay mất gì và mất ở đâu. Kết quả dùng để quyết định đặt tủ đồ thất lạc ở chỗ nào.',
}

export default async function SurveyPage() {
  const [locations, count] = await Promise.all([
    db.location.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { code: 'asc' },
    }),
    db.surveyResponse.count(),
  ])

  return (
    <Container size="narrow" className="py-12 sm:py-16">
      <header className="mb-10">
        <div className="from-aqua-500/20 to-aqua-500/5 mb-4 inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br">
          <ClipboardList className="text-aqua-300 size-6" />
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">Bạn hay mất gì ở trường?</h1>
        <p className="mt-3 leading-relaxed text-[var(--fg-muted)]">
          Phiếu này mất khoảng một phút và không hỏi tên bạn. Kết quả dùng để quyết định đặt tủ đồ
          thất lạc ở đâu và dán mã QR chỗ nào trước — nên câu trả lời thật sẽ đổi được vài thứ trong
          trường.
        </p>
        <p className="mt-3 text-sm text-[var(--fg-subtle)]">Đã có {count} bạn trả lời.</p>
      </header>

      <SurveyForm locations={locations} />
    </Container>
  )
}

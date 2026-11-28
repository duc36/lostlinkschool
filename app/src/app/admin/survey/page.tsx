/**
 * src/app/admin/survey/page.tsx — kết quả khảo sát.
 *
 * Khảo sát là **Giai đoạn 1** của kế hoạch triển khai: trước khi viết dòng code
 * nào, nhóm phát phiếu hỏi học sinh mất những gì và mất ở đâu. Trang này là nơi
 * kết quả đó sống tiếp, và là chỗ so sánh "học sinh nghĩ gì" với "dữ liệu thật
 * nói gì" sau vài tháng chạy hệ thống.
 *
 * Hai con số hay lệch nhau nhất: học sinh nhớ mình mất nhiều hơn số tin thật
 * sự được đăng — vì phần lớn vụ mất đồ trước đây không được ghi lại ở đâu cả.
 */

import type { Metadata } from 'next'
import { ClipboardList, Download } from 'lucide-react'
import { db } from '@/server/db'
import { CATEGORY_META } from '@/config/taxonomy'
import { formatDate } from '@/lib/format'
import { Card, EmptyState } from '@/components/ui/primitives'
import type { Category } from '@/generated/prisma/enums'

export const metadata: Metadata = { title: 'Khảo sát' }
export const dynamic = 'force-dynamic'

export default async function AdminSurveyPage() {
  const responses = await db.surveyResponse.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })

  const totalLost = responses.reduce((sum, r) => sum + r.lostCount, 0)
  const totalRecovered = responses.reduce((sum, r) => sum + r.recoveredCount, 0)
  const recoveryRate = totalLost > 0 ? totalRecovered / totalLost : 0

  // Đếm tần suất từng loại đồ được nhắc tới.
  const categoryCount = new Map<string, number>()
  for (const response of responses) {
    for (const category of response.lostCategories) {
      categoryCount.set(category, (categoryCount.get(category) ?? 0) + 1)
    }
  }
  const topCategories = [...categoryCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
  const maxCategory = topCategories[0]?.[1] ?? 1

  const byGrade = new Map<number, { count: number; lost: number }>()
  for (const response of responses) {
    const entry = byGrade.get(response.grade) ?? { count: 0, lost: 0 }
    entry.count++
    entry.lost += response.lostCount
    byGrade.set(response.grade, entry)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Kết quả khảo sát</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
            {responses.length} phiếu trả lời. Đây là dữ liệu Giai đoạn 1, dùng để so với số liệu
            thật sau khi hệ thống chạy.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/api/export?kind=survey"
          className="glass glass-hover inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
        >
          <Download className="size-4" />
          Xuất CSV
        </a>
      </div>

      {responses.length === 0 ? (
        <EmptyState
          icon={<ClipboardList />}
          title="Chưa có phiếu nào"
          description="Gửi link /khao-sat cho các lớp. Phiếu không cần đăng nhập, trả lời mất khoảng một phút."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Số phiếu', responses.length],
              ['Tổng số món đã mất', totalLost],
              ['Tìm lại được', totalRecovered],
              ['Tỷ lệ tìm lại trước khi có hệ thống', `${Math.round(recoveryRate * 100)}%`],
            ].map(([label, value]) => (
              <Card key={label as string} className="p-5">
                <p className="text-xs leading-snug text-[var(--fg-subtle)]">{label as string}</p>
                <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">
                  {value as string}
                </p>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h3 className="font-semibold">Loại đồ học sinh hay mất nhất</h3>
              <p className="mt-1.5 text-xs text-[var(--fg-subtle)]">
                Theo lời học sinh tự khai, không phải theo số tin trên hệ thống.
              </p>
              <ol className="mt-4 space-y-2.5">
                {topCategories.map(([category, count]) => (
                  <li key={category} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span>{CATEGORY_META[category as Category]?.label ?? category}</span>
                      <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
                        {count} lượt nhắc
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                      <div
                        className="from-brand-500 to-aqua-400 h-full rounded-full bg-gradient-to-r"
                        style={{ width: `${(count / maxCategory) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold">Theo khối lớp</h3>
              <table className="mt-4 w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left">
                    <th scope="col" className="pb-2 text-xs font-semibold text-[var(--fg-subtle)]">
                      Khối
                    </th>
                    <th
                      scope="col"
                      className="pb-2 text-right text-xs font-semibold text-[var(--fg-subtle)]"
                    >
                      Số phiếu
                    </th>
                    <th
                      scope="col"
                      className="pb-2 text-right text-xs font-semibold text-[var(--fg-subtle)]"
                    >
                      Món đã mất
                    </th>
                    <th
                      scope="col"
                      className="pb-2 text-right text-xs font-semibold text-[var(--fg-subtle)]"
                    >
                      Trung bình
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...byGrade.entries()]
                    .sort((a, b) => a[0] - b[0])
                    .map(([grade, data]) => (
                      <tr key={grade} className="border-b border-[var(--border)] last:border-0">
                        <td className="py-2">Khối {grade}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{data.count}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{data.lost}</td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {(data.lost / data.count).toFixed(1)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </Card>
          </div>

          <Card className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left">
                  {['Lớp', 'Khối', 'Đã mất', 'Tìm lại', 'Loại đồ', 'Ghi chú', 'Ngày'].map(
                    (head) => (
                      <th
                        key={head}
                        scope="col"
                        className="px-4 py-3 text-xs font-semibold whitespace-nowrap text-[var(--fg-subtle)]"
                      >
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {responses.slice(0, 60).map((response) => (
                  <tr key={response.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-4 py-2.5 font-medium">{response.respondentClass}</td>
                    <td className="px-4 py-2.5 text-xs">{response.grade}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                      {response.lostCount}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                      {response.recoveredCount}
                    </td>
                    <td className="max-w-56 truncate px-4 py-2.5 text-xs text-[var(--fg-muted)]">
                      {response.lostCategories
                        .map((c) => CATEGORY_META[c as Category]?.short ?? c)
                        .join(', ')}
                    </td>
                    <td className="max-w-64 truncate px-4 py-2.5 text-xs text-[var(--fg-subtle)]">
                      {response.comment ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap text-[var(--fg-subtle)]">
                      {formatDate(response.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  )
}

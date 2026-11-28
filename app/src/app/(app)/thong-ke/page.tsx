/**
 * src/app/(app)/thong-ke/page.tsx — trang thống kê.
 *
 * Trang này tồn tại vì một lý do rất thực tế: cuối học kỳ nhà trường phải báo
 * cáo, và trước khi có hệ thống thì con số duy nhất có được là "cũng nhiều".
 *
 * Mọi truy vấn được gom vào một `Promise.all` để chúng chạy song song. Gọi
 * tuần tự sáu truy vấn, mỗi truy vấn 20ms, thì trang chờ 120ms; gọi song song
 * thì chờ đúng truy vấn chậm nhất.
 */

import type { Metadata } from 'next'
import { BarChart3, Download } from 'lucide-react'
import { db } from '@/server/db'
import { getCategoryStats, getDailyTrend, getHotspots, getStats } from '@/server/services/items'
import { getCurrentUser, hasRole } from '@/server/session'
import { Container, SectionHeading } from '@/components/ui/primitives'
import { Reveal } from '@/components/motion/reveal'
import {
  CategoryChart,
  HotspotChart,
  ReturnRateGauge,
  StatTiles,
  TrendChart,
} from '@/components/charts/stats-charts'
import { formatNumber } from '@/lib/format'
import type { Category } from '@/generated/prisma/enums'

export const metadata: Metadata = {
  title: 'Thống kê',
  description:
    'Số liệu thất lạc của toàn trường: loại đồ hay mất, nơi hay mất, diễn biến theo ngày và tỷ lệ tìm lại được.',
}

export const revalidate = 120

export default async function StatsPage() {
  const [stats, categories, hotspots, trend, user, classCount, surveyCount] = await Promise.all([
    getStats(),
    getCategoryStats(),
    getHotspots(10),
    getDailyTrend(30),
    getCurrentUser(),
    db.schoolClass.count(),
    db.surveyResponse.count(),
  ])

  // Gộp hai dòng LOST/FOUND của cùng một category thành một dòng.
  const byCategory = new Map<Category, { category: Category; lost: number; found: number }>()
  for (const row of categories) {
    const entry = byCategory.get(row.category) ?? { category: row.category, lost: 0, found: 0 }
    if (row.kind === 'LOST') entry.lost += row.count
    else entry.found += row.count
    byCategory.set(row.category, entry)
  }

  const isStaff = hasRole(user, 'SUPERVISOR')

  return (
    <Container size="wide" className="py-12 sm:py-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="from-brand-500/20 to-brand-500/5 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br">
            <BarChart3 className="text-brand-300 size-6" />
          </div>
          <SectionHeading
            level={1}
            eyebrow="Thống kê"
            title="Con số thay cho cảm tính"
            description={`Dữ liệu tổng hợp từ ${formatNumber(stats.total)} tin của ${classCount} lớp, cộng ${surveyCount} phiếu khảo sát. Mọi biểu đồ đều có nút chuyển sang bảng số.`}
          />
        </div>

        {/* Link tải file, không phải điều hướng trong ứng dụng — phải là <a>
            thật chứ không phải <Link>. */}
        {isStaff && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a
            href="/api/export?kind=items"
            className="glass glass-hover inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium"
          >
            <Download className="size-4" />
            Tải file CSV
          </a>
        )}
      </div>

      <StatTiles
        items={[
          {
            label: 'Tổng số tin',
            value: formatNumber(stats.total),
            hint: `${formatNumber(stats.thisMonth)} tin trong 30 ngày qua`,
          },
          {
            label: 'Đang tìm',
            value: formatNumber(stats.activeSearching),
            hint: 'Tin còn hiệu lực',
            slot: 0,
          },
          {
            label: 'Đã trả về chủ',
            value: formatNumber(stats.returned),
            hint: 'Đã bàn giao xong',
            slot: 2,
          },
          {
            label: 'Thời gian xử lý trung bình',
            value:
              stats.averageResolveHours != null
                ? `${Math.round(stats.averageResolveHours)} giờ`
                : '—',
            hint: 'Từ lúc đăng tin tới lúc trả xong',
          },
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <TrendChart data={trend} days={30} />
        </Reveal>
        <Reveal delay={0.08}>
          <ReturnRateGauge
            returned={stats.returned}
            total={stats.total}
            activeSearching={stats.activeSearching}
          />
        </Reveal>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Reveal>
          <CategoryChart data={[...byCategory.values()]} />
        </Reveal>
        <Reveal delay={0.08}>
          <HotspotChart data={hotspots.map((h) => ({ id: h.id, name: h.name, count: h.count }))} />
        </Reveal>
      </div>

      <Reveal className="mt-10">
        <div className="glass rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Đọc mấy con số này thế nào</h2>
          <div className="mt-4 grid gap-6 text-sm leading-relaxed text-[var(--fg-muted)] sm:grid-cols-2">
            <p>
              <strong className="text-[var(--fg)]">Tỷ lệ trả lại</strong> là chỉ số quan trọng nhất,
              và nó chỉ tăng khi có người thật sự nhận lại được đồ. Đăng thêm tin không làm nó tăng.
              Nếu tỷ lệ này đứng yên trong khi số tin tăng, nghĩa là khâu ghép nối hoặc khâu bàn
              giao đang tắc, chứ không phải học sinh lười dùng.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Thời gian xử lý trung bình</strong> đo từ lúc
              đăng tin tới lúc bấm bàn giao. Mục tiêu ban đầu của dự án là đưa con số này xuống dưới
              48 giờ. Khi nó vượt quá, thường là vì đồ đã nộp văn phòng mà chưa ai vào hệ thống đánh
              dấu.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Điểm nóng</strong> không dùng để trách ai. Nó
              dùng để quyết định đặt tủ đồ thất lạc ở đâu. Một cái tủ đặt đúng chỗ tiết kiệm nhiều
              công hơn mười lần nhắc nhở.
            </p>
            <p>
              <strong className="text-[var(--fg)]">Loại đồ hay mất</strong> là dữ liệu cho buổi sinh
              hoạt đầu tuần. Nhắc chung chung &ldquo;giữ gìn đồ dùng&rdquo; không có tác dụng bằng
              nói thẳng loại đồ nào đang biến mất nhiều nhất trong tháng.
            </p>
          </div>
        </div>
      </Reveal>
    </Container>
  )
}

'use client'

/**
 * src/components/charts/stats-charts.tsx — bốn biểu đồ của trang thống kê.
 *
 * Quy ước áp dụng cho cả bốn, và chúng là lý do biểu đồ đọc được chứ không chỉ
 * nhìn được:
 *
 *   · mark mảnh, bo góc 4px ở đầu cột, chân cột dính đúng vào trục
 *   · khe 2px giữa hai cột cạnh nhau, để mắt tách được hai series
 *   · đường 2px, điểm mốc ≥ 8px khi hover
 *   · lưới và trục mờ hơn dữ liệu — chúng là bối cảnh, không phải nội dung
 *   · chữ luôn dùng màu chữ, không bao giờ dùng màu series
 *   · mỗi hình có nút chuyển sang bảng số
 *
 * Một quy tắc bị vi phạm nhiều nhất ở nơi khác mà ở đây không: **không có
 * biểu đồ hai trục y**. Hai đại lượng khác thang đo thì vẽ thành hai hình.
 */

import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SERIES_SLOT } from '@/config/chart-palette'
import { CATEGORY_META } from '@/config/taxonomy'
import { formatNumber } from '@/lib/format'
import { ChartTooltip, Figure, useChartColors } from './figure'
import type { Category } from '@/generated/prisma/enums'

/* ────────────────────────────────────────────────────────────
 * 1. Số tin theo loại đồ — hai series, cột nhóm
 * ──────────────────────────────────────────────────────────── */

export function CategoryChart({
  data,
}: {
  data: Array<{ category: Category; lost: number; found: number }>
}) {
  const colors = useChartColors()

  const rows = useMemo(
    () =>
      [...data]
        .sort((a, b) => b.lost + b.found - (a.lost + a.found))
        .slice(0, 8)
        .map((row) => ({
          name: CATEGORY_META[row.category].short ?? CATEGORY_META[row.category].label,
          lost: row.lost,
          found: row.found,
        })),
    [data],
  )

  const top = rows[0]

  return (
    <Figure
      title={top ? `Nhóm hay thất lạc nhất là ${top.name.toLowerCase()}` : 'Số tin theo loại đồ'}
      caption="Nhà trường dùng bảng này để biết nên nhắc học sinh giữ kỹ thứ gì nhất trong buổi sinh hoạt đầu tuần."
      legend={[
        { label: 'Đồ bị mất', color: colors.series[SERIES_SLOT.LOST]! },
        { label: 'Đồ nhặt được', color: colors.series[SERIES_SLOT.FOUND]! },
      ]}
      table={{
        head: ['Loại đồ', 'Bị mất', 'Nhặt được', 'Tổng'],
        rows: rows.map((row) => [row.name, row.lost, row.found, row.lost + row.found]),
      }}
      height={320}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 4, left: -18 }} barGap={2}>
          <CartesianGrid vertical={false} stroke={colors.grid} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.axis }}
            interval={0}
            angle={-18}
            textAnchor="end"
            height={54}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.axis }}
            allowDecimals={false}
            width={44}
          />
          <Tooltip content={<ChartTooltip unit=" tin" />} cursor={{ fill: colors.grid }} />
          <Bar
            dataKey="lost"
            name="Đồ bị mất"
            fill={colors.series[SERIES_SLOT.LOST]}
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
          >
            <LabelList dataKey="lost" position="top" fontSize={10} fill={colors.axis} />
          </Bar>
          <Bar
            dataKey="found"
            name="Đồ nhặt được"
            fill={colors.series[SERIES_SLOT.FOUND]}
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
          >
            <LabelList dataKey="found" position="top" fontSize={10} fill={colors.axis} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Figure>
  )
}

/* ────────────────────────────────────────────────────────────
 * 2. Diễn biến theo ngày — hai series, vùng chồng nhau
 * ──────────────────────────────────────────────────────────── */

export function TrendChart({
  data,
  days,
}: {
  data: Array<{ day: string; kind: 'LOST' | 'FOUND'; count: number }>
  days: number
}) {
  const colors = useChartColors()

  const rows = useMemo(() => {
    // Dựng đủ mọi ngày trong khoảng, kể cả ngày không có tin nào. Bỏ ngày
    // trống đi sẽ làm đường biểu đồ nén lại và trông như có nhiều tin hơn thật.
    const byDay = new Map<string, { lost: number; found: number }>()
    const today = new Date()
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      byDay.set(date.toISOString().slice(0, 10), { lost: 0, found: 0 })
    }
    for (const row of data) {
      const entry = byDay.get(row.day)
      if (!entry) continue
      if (row.kind === 'LOST') entry.lost += row.count
      else entry.found += row.count
    }
    return [...byDay.entries()].map(([day, value]) => ({
      day,
      label: `${day.slice(8, 10)}/${day.slice(5, 7)}`,
      ...value,
    }))
  }, [data, days])

  const total = rows.reduce((sum, row) => sum + row.lost + row.found, 0)

  return (
    <Figure
      title={`${formatNumber(total)} tin trong ${days} ngày gần nhất`}
      caption="Những ngày nhô cao thường rơi vào tuần kiểm tra và buổi thi đấu thể thao — lúc học sinh mang nhiều đồ tới trường nhất."
      legend={[
        { label: 'Đồ bị mất', color: colors.series[SERIES_SLOT.LOST]! },
        { label: 'Đồ nhặt được', color: colors.series[SERIES_SLOT.FOUND]! },
      ]}
      table={{
        head: ['Ngày', 'Bị mất', 'Nhặt được'],
        rows: rows.map((row) => [row.label, row.lost, row.found]),
      }}
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 12, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="fillLost" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.series[SERIES_SLOT.LOST]} stopOpacity={0.32} />
              <stop offset="100%" stopColor={colors.series[SERIES_SLOT.LOST]} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="fillFound" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.series[SERIES_SLOT.FOUND]} stopOpacity={0.32} />
              <stop offset="100%" stopColor={colors.series[SERIES_SLOT.FOUND]} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={colors.grid} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.axis }}
            minTickGap={26}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.axis }}
            allowDecimals={false}
            width={44}
          />
          <Tooltip
            content={<ChartTooltip unit=" tin" />}
            cursor={{ stroke: colors.axis, strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          <Area
            type="monotone"
            dataKey="lost"
            name="Đồ bị mất"
            stroke={colors.series[SERIES_SLOT.LOST]}
            strokeWidth={2}
            fill="url(#fillLost)"
            activeDot={{ r: 4.5, strokeWidth: 2, stroke: colors.surface }}
          />
          <Area
            type="monotone"
            dataKey="found"
            name="Đồ nhặt được"
            stroke={colors.series[SERIES_SLOT.FOUND]}
            strokeWidth={2}
            fill="url(#fillFound)"
            activeDot={{ r: 4.5, strokeWidth: 2, stroke: colors.surface }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </Figure>
  )
}

/* ────────────────────────────────────────────────────────────
 * 3. Điểm nóng — một series, cột ngang
 * ──────────────────────────────────────────────────────────── */

export function HotspotChart({
  data,
}: {
  data: Array<{ id: string; name: string; count: number }>
}) {
  const colors = useChartColors()
  const rows = data.slice(0, 10)

  return (
    <Figure
      title="Mười nơi có nhiều tin thất lạc nhất"
      caption="Chỉ một series nên không cần chú giải — độ dài cột đã nói hết. Số hiện ngay đầu cột để không phải dò sang trục."
      table={{
        head: ['Vị trí', 'Số tin'],
        rows: rows.map((row) => [row.name, row.count]),
      }}
      height={340}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 34, bottom: 4, left: 8 }}
          barCategoryGap={6}
        >
          <CartesianGrid horizontal={false} stroke={colors.grid} />
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.axis }}
            width={132}
          />
          <Tooltip content={<ChartTooltip unit=" tin" />} cursor={{ fill: colors.grid }} />
          <Bar
            dataKey="count"
            name="Số tin"
            fill={colors.series[0]}
            radius={[0, 4, 4, 0]}
            maxBarSize={18}
          >
            <LabelList
              dataKey="count"
              position="right"
              fontSize={11}
              fill={colors.axis}
              offset={8}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Figure>
  )
}

/* ────────────────────────────────────────────────────────────
 * 4. Tỷ lệ trả lại — một con số, vẽ bằng vòng cung
 * ──────────────────────────────────────────────────────────── */

/**
 * Đây không phải biểu đồ tròn. Nó là **một con số** được vẽ thành vòng cung để
 * mắt ước lượng được ngay "đã đi được bao nhiêu phần đường".
 *
 * Biểu đồ tròn nhiều lát bị bỏ có chủ đích: người ta so sánh độ dài tốt hơn so
 * sánh diện tích hình quạt. Ở đây chỉ có một tỷ lệ, nên vòng cung là hợp lý.
 */
export function ReturnRateGauge({
  returned,
  total,
  activeSearching,
}: {
  returned: number
  total: number
  activeSearching: number
}) {
  const colors = useChartColors()
  const rate = total > 0 ? returned / total : 0
  const radius = 78
  const circumference = Math.PI * radius // nửa vòng tròn

  return (
    <Figure
      title={`${Math.round(rate * 100)}% số tin đã kết thúc bằng việc trả lại đồ`}
      caption={`${formatNumber(returned)} món đã về đúng tay chủ trên tổng số ${formatNumber(total)} tin. ${formatNumber(activeSearching)} tin vẫn đang được tìm.`}
      table={{
        head: ['Chỉ số', 'Giá trị'],
        rows: [
          ['Đã trả về chủ', returned],
          ['Đang tìm', activeSearching],
          ['Tổng số tin', total],
          ['Tỷ lệ trả lại', `${Math.round(rate * 100)}%`],
        ],
      }}
      height={220}
    >
      <div className="flex h-full items-center justify-center">
        <svg
          viewBox="0 0 200 116"
          className="h-full w-auto"
          role="img"
          aria-label={`Tỷ lệ trả lại ${Math.round(rate * 100)} phần trăm`}
        >
          <path
            d={`M 22 100 A ${radius} ${radius} 0 0 1 178 100`}
            fill="none"
            stroke={colors.grid}
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d={`M 22 100 A ${radius} ${radius} 0 0 1 178 100`}
            fill="none"
            stroke={colors.series[SERIES_SLOT.RETURNED]}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - rate)}
            style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.16,1,0.3,1)' }}
          />
          <text
            x="100"
            y="86"
            textAnchor="middle"
            className="fill-[var(--fg)] font-mono text-[34px] font-bold"
          >
            {Math.round(rate * 100)}%
          </text>
          <text x="100" y="108" textAnchor="middle" className="fill-[var(--fg-subtle)] text-[10px]">
            đã về đúng tay chủ
          </text>
        </svg>
      </div>
    </Figure>
  )
}

/* ────────────────────────────────────────────────────────────
 * 5. Ô số — không phải biểu đồ, và cố ý không phải
 * ──────────────────────────────────────────────────────────── */

export function StatTiles({
  items,
}: {
  items: Array<{ label: string; value: string; hint?: string; slot?: number }>
}) {
  const colors = useChartColors()
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2">
            {item.slot !== undefined && (
              <span
                className="size-2.5 rounded-[3px]"
                style={{ background: colors.series[item.slot] }}
                aria-hidden
              />
            )}
            <p className="text-xs text-[var(--fg-subtle)]">{item.label}</p>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums">{item.value}</p>
          {item.hint && <p className="mt-1 text-xs text-[var(--fg-subtle)]">{item.hint}</p>}
        </div>
      ))}
    </div>
  )
}

/** Ô hiển thị các ô Cell tô màu — dùng khi cần nhấn một cột trong nhóm. */
export function HighlightedCells({ children }: { children: React.ReactNode }) {
  return <Cell>{children}</Cell>
}

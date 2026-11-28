'use client'

/**
 * src/components/charts/figure.tsx — khung chung của mọi biểu đồ.
 *
 * Mỗi biểu đồ trong dự án đều được bọc bởi component này, và nó lo bốn thứ mà
 * người vẽ biểu đồ hay quên:
 *
 *   1. **Tiêu đề nói ra kết luận**, không nói ra tên trục. "Đồ hay mất nhất là
 *      máy tính cầm tay" tốt hơn "Số tin theo loại đồ".
 *   2. **Chú giải (legend)** khi có từ hai series trở lên — màu không bao giờ
 *      là dấu hiệu duy nhất.
 *   3. **Nút chuyển sang bảng số.** Bắt buộc: có người không phân biệt được
 *      màu, có người dùng trình đọc màn hình, và có người chỉ muốn con số.
 *   4. **Màu theo theme hiện tại.** Bảng màu tối và sáng là hai bộ khác nhau
 *      đã được kiểm riêng, không phải một bộ bị đảo ngược.
 */

import { useState, type ReactNode } from 'react'
import { useTheme } from 'next-themes'
import { motion } from 'motion/react'
import { BarChart3, Table2 } from 'lucide-react'
import { CHART_COLORS, type ChartMode } from '@/config/chart-palette'
import { useMounted } from '@/hooks/use-mounted'
import { cn } from '@/lib/utils'

/**
 * Bảng màu biểu đồ theo theme đang dùng.
 *
 * Trước khi component chạy ở trình duyệt, ta chưa biết người dùng chọn theme
 * nào — giá trị đó nằm trong localStorage. Trả về bảng màu tối làm mặc định:
 * server và client cùng vẽ một thứ ở lần render đầu, nên không có mismatch.
 */
export function useChartColors() {
  const { resolvedTheme } = useTheme()
  const mounted = useMounted()
  const mode: ChartMode = mounted && resolvedTheme === 'light' ? 'light' : 'dark'
  return { ...CHART_COLORS[mode], mode, mounted }
}

export type LegendEntry = { label: string; color: string }

export function Figure({
  title,
  caption,
  legend,
  table,
  children,
  className,
  height = 300,
}: {
  /** Nói ra điều cần rút ra, không mô tả lại trục. */
  title: string
  caption?: string
  legend?: LegendEntry[]
  /** Bảng số tương đương — bắt buộc với mọi biểu đồ có dữ liệu. */
  table: { head: string[]; rows: Array<Array<string | number>> }
  children: ReactNode
  className?: string
  height?: number
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart')

  return (
    <figure className={cn('glass rounded-2xl p-5 sm:p-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="leading-snug font-semibold">{title}</h3>
          {caption && (
            <figcaption className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
              {caption}
            </figcaption>
          )}
        </div>

        <div className="flex shrink-0 rounded-lg bg-[var(--bg-sunken)] p-0.5">
          {(
            [
              ['chart', BarChart3, 'Xem biểu đồ'],
              ['table', Table2, 'Xem bảng số'],
            ] as const
          ).map(([value, Icon, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              aria-pressed={view === value}
              aria-label={label}
              title={label}
              className={cn(
                'flex size-8 items-center justify-center rounded-md transition-colors',
                view === value
                  ? 'bg-[var(--card-hover)] text-[var(--fg)]'
                  : 'text-[var(--fg-subtle)] hover:text-[var(--fg)]',
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      {legend && legend.length >= 2 && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {legend.map((entry) => (
            <li
              key={entry.label}
              className="flex items-center gap-2 text-xs text-[var(--fg-muted)]"
            >
              <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: entry.color }}
                aria-hidden
              />
              {entry.label}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5">
        {view === 'chart' ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ height }}
            className="w-full"
          >
            {children}
          </motion.div>
        ) : (
          <div className="overflow-x-auto" style={{ maxHeight: height }}>
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[var(--bg-elevated)]">
                <tr className="border-b border-[var(--border)]">
                  {table.head.map((head, index) => (
                    <th
                      key={head}
                      scope="col"
                      className={cn(
                        'py-2 text-xs font-semibold text-[var(--fg-subtle)]',
                        index === 0 ? 'pr-4 text-left' : 'px-2 text-right',
                      )}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[var(--border)] last:border-0">
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className={cn(
                          'py-2',
                          cellIndex === 0
                            ? 'pr-4 text-[var(--fg)]'
                            : 'px-2 text-right font-mono text-[var(--fg-muted)] tabular-nums',
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </figure>
  )
}

/**
 * Tooltip dùng chung cho mọi biểu đồ Recharts.
 * Chữ trong tooltip dùng màu chữ bình thường; chỉ chấm nhỏ mang màu series.
 */
export function ChartTooltip({
  active,
  payload,
  label,
  unit = '',
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number | string; color?: string; dataKey?: string }>
  label?: string | number
  unit?: string
}) {
  if (!active || !payload?.length) return null

  return (
    <div className="glass rounded-xl px-3.5 py-2.5 shadow-[var(--shadow-lift)]">
      {label != null && <p className="text-xs font-medium text-[var(--fg)]">{label}</p>}
      <ul className="mt-1.5 space-y-1">
        {payload.map((entry, index) => (
          <li key={index} className="flex items-center gap-2 text-xs">
            <span
              className="size-2 shrink-0 rounded-[2px]"
              style={{ background: entry.color }}
              aria-hidden
            />
            <span className="text-[var(--fg-muted)]">{entry.name}</span>
            <span className="ml-auto font-mono font-medium text-[var(--fg)] tabular-nums">
              {entry.value}
              {unit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

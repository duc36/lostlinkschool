'use client'

/**
 * src/components/map/campus-map.tsx — bản đồ trường tương tác.
 *
 * Bản đồ vẽ bằng SVG viết tay chứ không dùng thư viện bản đồ. Ba lý do:
 *
 *   1. Đây là **sơ đồ mặt bằng một ngôi trường**, không phải bản đồ Trái Đất.
 *      Không cần phép chiếu, không cần tile, không cần toạ độ GPS.
 *   2. SVG là DOM: mỗi phòng là một phần tử, gắn được sự kiện, focus được bằng
 *      bàn phím, và trình đọc màn hình đọc được nhãn của nó.
 *   3. Không tốn một dependency nào, và không gọi ra Internet — quan trọng khi
 *      hệ thống chạy trong mạng nội bộ của trường.
 *
 * Toạ độ `mapX`/`mapY` lưu trong database theo **phần trăm** (0–100), nên khi
 * đổi kích thước khung nhìn không phải tính lại gì cả.
 */

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { Flame, MapPin, X } from 'lucide-react'
import { LOCATION_TYPE_META } from '@/config/taxonomy'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/primitives'
import type { LocationType } from '@/generated/prisma/enums'

export type MapPoint = {
  id: string
  code: string
  name: string
  type: LocationType
  building: string | null
  floor: number | null
  mapX: number | null
  mapY: number | null
  lostCount: number
  foundCount: number
}

/** Khối nhà vẽ nền, toạ độ theo cùng hệ phần trăm với điểm. */
const BUILDINGS = [
  { id: 'A', label: 'Toà A — Khối phòng học', x: 8, y: 8, w: 32, h: 28 },
  { id: 'B', label: 'Toà B — Khối chuyên và Tin học', x: 48, y: 8, w: 34, h: 28 },
  { id: 'C', label: 'Thư viện và Căn tin', x: 32, y: 40, w: 46, h: 20 },
  { id: 'D', label: 'Nhà thi đấu', x: 70, y: 62, w: 22, h: 16 },
  { id: 'Y', label: 'Sân trường', x: 22, y: 60, w: 42, h: 24 },
  { id: 'P', label: 'Nhà xe', x: 6, y: 68, w: 18, h: 20 },
]

export function CampusMap({ points, focusId }: { points: MapPoint[]; focusId?: string }) {
  const [selected, setSelected] = useState<MapPoint | null>(
    () => points.find((p) => p.id === focusId) ?? null,
  )
  const [mode, setMode] = useState<'lost' | 'found' | 'all'>('all')

  const maxCount = useMemo(
    () => Math.max(1, ...points.map((p) => countOf(p, mode))),
    [points, mode],
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['all', 'Tất cả'],
              ['lost', 'Nơi hay mất đồ'],
              ['found', 'Nơi hay nhặt được'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={cn(
                'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                mode === value
                  ? 'from-brand-600 to-aqua-500 bg-gradient-to-r text-white'
                  : 'glass text-[var(--fg-muted)] hover:text-[var(--fg)]',
              )}
              aria-pressed={mode === value}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="glass bg-grid-sm relative overflow-hidden rounded-3xl p-4">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
            className="aspect-[4/3] w-full"
            role="img"
            aria-label="Sơ đồ mặt bằng trường với các điểm thất lạc"
          >
            <defs>
              <linearGradient id="buildingFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.1" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
              </linearGradient>
              <radialGradient id="heat">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.55" />
                <stop offset="55%" stopColor="#f97316" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Khối nhà */}
            {BUILDINGS.map((building) => (
              <g key={building.id} className="text-[var(--fg)]">
                <rect
                  x={building.x}
                  y={building.y}
                  width={building.w}
                  height={building.h}
                  rx="2"
                  fill="url(#buildingFill)"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="0.3"
                />
                <text
                  x={building.x + 1.5}
                  y={building.y + 3}
                  fontSize="1.9"
                  fill="currentColor"
                  fillOpacity="0.42"
                  className="font-medium"
                >
                  {building.label}
                </text>
              </g>
            ))}

            {/* Vùng nhiệt — vẽ trước để nằm dưới các chấm */}
            {points
              .filter((p) => p.mapX != null && p.mapY != null && countOf(p, mode) > 0)
              .map((point) => {
                const intensity = countOf(point, mode) / maxCount
                return (
                  <circle
                    key={`heat-${point.id}`}
                    cx={point.mapX!}
                    cy={point.mapY!}
                    r={4 + intensity * 11}
                    fill="url(#heat)"
                    opacity={0.35 + intensity * 0.65}
                  />
                )
              })}

            {/* Điểm vị trí */}
            {points
              .filter((p) => p.mapX != null && p.mapY != null)
              .map((point, index) => {
                const count = countOf(point, mode)
                const intensity = count / maxCount
                const isSelected = selected?.id === point.id
                return (
                  <g key={point.id}>
                    {count >= maxCount * 0.6 && count > 0 && (
                      <circle
                        cx={point.mapX!}
                        cy={point.mapY!}
                        r="2"
                        fill="none"
                        stroke="#fb923c"
                        strokeWidth="0.25"
                        className="animate-pulse-ring origin-center"
                        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                      />
                    )}
                    <motion.circle
                      cx={point.mapX!}
                      cy={point.mapY!}
                      r={isSelected ? 2 : 1.2 + intensity * 1.1}
                      fill={count > 0 ? '#f97316' : 'var(--fg-subtle)'}
                      stroke="white"
                      strokeWidth={isSelected ? 0.5 : 0.25}
                      strokeOpacity={0.85}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: index * 0.015, duration: 0.4 }}
                      className="cursor-pointer"
                      onClick={() => setSelected(point)}
                      tabIndex={0}
                      role="button"
                      aria-label={`${point.name}, ${count} tin`}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelected(point)
                        }
                      }}
                    />
                  </g>
                )
              })}
          </svg>

          <div className="absolute right-4 bottom-4 flex items-center gap-3 rounded-xl bg-[var(--bg)]/75 px-3.5 py-2 text-[11px] backdrop-blur-md">
            <span className="text-[var(--fg-subtle)]">Ít</span>
            <span className="h-2 w-24 rounded-full bg-gradient-to-r from-slate-500/40 via-orange-500/60 to-orange-500" />
            <span className="text-[var(--fg-subtle)]">Nhiều</span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
          Bấm vào một chấm để xem chi tiết. Chấm càng to và càng sáng thì nơi đó càng nhiều tin thất
          lạc. Đây là sơ đồ tượng trưng — vị trí các khối nhà được đặt theo `mapX` và `mapY` trong
          bảng `locations`, sửa được ở khu quản trị.
        </p>
      </div>

      <aside className="space-y-4">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="glass rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge size="sm">{LOCATION_TYPE_META[selected.type].label}</Badge>
                  <h3 className="mt-2 font-semibold">{selected.name}</h3>
                  <p className="mt-0.5 text-xs text-[var(--fg-subtle)]">
                    {selected.building ? `Toà ${selected.building}` : 'Khu vực chung'}
                    {selected.floor != null ? ` · Tầng ${selected.floor}` : ''} · {selected.code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--card-hover)]"
                  aria-label="Đóng"
                >
                  <X className="size-4" />
                </button>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-rose-500/10 px-3 py-2.5">
                  <dd className="text-xl font-bold text-rose-300 tabular-nums">
                    {selected.lostCount}
                  </dd>
                  <dt className="text-[11px] text-[var(--fg-subtle)]">tin báo mất</dt>
                </div>
                <div className="rounded-xl bg-emerald-500/10 px-3 py-2.5">
                  <dd className="text-xl font-bold text-emerald-300 tabular-nums">
                    {selected.foundCount}
                  </dd>
                  <dt className="text-[11px] text-[var(--fg-subtle)]">tin nhặt được</dt>
                </div>
              </dl>

              <div className="mt-4 space-y-2">
                <Link
                  href={`/tin?locationId=${selected.id}`}
                  className="glass glass-hover block rounded-xl px-4 py-2.5 text-center text-sm font-medium"
                >
                  Xem mọi tin tại đây
                </Link>
                <Link
                  href={`/bao-nhat?vitri=${selected.id}`}
                  className="from-brand-600 to-aqua-500 block rounded-xl bg-gradient-to-r px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Báo nhặt được ở đây
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass rounded-2xl p-5"
            >
              <MapPin className="text-brand-400 size-6" />
              <p className="mt-3 font-medium">Chọn một vị trí</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                Bấm vào bất kỳ chấm nào trên sơ đồ để xem số tin thất lạc tại đó.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="glass rounded-2xl p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Flame className="size-4 text-orange-400" />
            Năm điểm nóng nhất
          </p>
          <ol className="mt-3 space-y-1.5">
            {[...points]
              .sort((a, b) => countOf(b, mode) - countOf(a, mode))
              .slice(0, 5)
              .map((point, index) => (
                <li key={point.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(point)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-[var(--card-hover)]"
                  >
                    <span className="w-4 shrink-0 font-mono text-xs text-[var(--fg-subtle)]">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{point.name}</span>
                    <span className="shrink-0 font-mono text-xs text-orange-300 tabular-nums">
                      {countOf(point, mode)}
                    </span>
                  </button>
                </li>
              ))}
          </ol>
          <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
            Con số này dùng để quyết định đặt tủ đồ thất lạc ở đâu, và dán mã QR tại chỗ nào trước.
          </p>
        </div>
      </aside>
    </div>
  )
}

function countOf(point: MapPoint, mode: 'lost' | 'found' | 'all') {
  if (mode === 'lost') return point.lostCount
  if (mode === 'found') return point.foundCount
  return point.lostCount + point.foundCount
}

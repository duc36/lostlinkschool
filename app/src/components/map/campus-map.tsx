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

'use client'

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

type BuildingZone = {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  kind: 'gate' | 'building' | 'yard' | 'garden' | 'parking'
}

/** Sơ đồ mặt bằng trường theo bản vẽ thực tế (hệ toạ độ 0-100). */
const BUILDINGS: BuildingZone[] = [
  // Hàng trên cùng
  { id: 'GATE', label: 'Cổng chính', x: 32, y: 4, w: 22, h: 6.5, kind: 'gate' },
  { id: 'GARDEN_TOP', label: 'Vườn', x: 52, y: 15, w: 18, h: 12, kind: 'garden' },
  { id: 'PARKING_TR', label: 'Nhà xe', x: 75, y: 15, w: 10, h: 16, kind: 'parking' },

  // Cánh trái
  { id: 'B', label: 'Nhà B', x: 14, y: 31, w: 18, h: 12, kind: 'building' },
  { id: 'GARDEN_LEFT', label: 'Vườn', x: 12, y: 49, w: 16, h: 12, kind: 'garden' },
  { id: 'PARKING_BL', label: 'Nhà xe', x: 2, y: 63, w: 8, h: 17, kind: 'parking' },

  // Khu trung tâm
  { id: 'YARD', label: 'Sân trường', x: 31, y: 45, w: 23, h: 25, kind: 'yard' },
  { id: 'A', label: 'Nhà A', x: 32, y: 74, w: 17, h: 12, kind: 'building' },

  // Cánh phải & góc dưới phải
  { id: 'C', label: 'Nhà C', x: 58, y: 34, w: 22, h: 12, kind: 'building' },
  { id: 'D', label: 'Nhà D', x: 58, y: 61, w: 22, h: 10, kind: 'building' },
  { id: 'PARKING_BR', label: 'Nhà xe', x: 63, y: 77, w: 16, h: 11, kind: 'parking' },
  { id: 'GYM', label: 'Nhà đa năng', x: 83, y: 68, w: 15, h: 22, kind: 'building' },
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
            viewBox="0 0 100 96"
            preserveAspectRatio="xMidYMid meet"
            className="aspect-[100/96] w-full"
            role="img"
            aria-label="Sơ đồ mặt bằng trường với các điểm thất lạc"
          >
            <defs>
              <linearGradient id="buildingFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="yardFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.03" />
              </linearGradient>
              <linearGradient id="gardenFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.04" />
              </linearGradient>
              <linearGradient id="parkingFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.04" />
              </linearGradient>
              <radialGradient id="heat">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.55" />
                <stop offset="55%" stopColor="#f97316" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Các khu vực và khối nhà */}
            {BUILDINGS.map((zone) => {
              const fillUrl =
                zone.kind === 'yard'
                  ? 'url(#yardFill)'
                  : zone.kind === 'garden'
                    ? 'url(#gardenFill)'
                    : zone.kind === 'parking'
                      ? 'url(#parkingFill)'
                      : 'url(#buildingFill)'

              const strokeColor =
                zone.kind === 'yard'
                  ? '#38bdf8'
                  : zone.kind === 'garden'
                    ? '#34d399'
                    : 'currentColor'

              const isNarrowVertical = zone.w < 12 && zone.h > 14

              return (
                <g key={zone.id} className="text-[var(--fg)]">
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.w}
                    height={zone.h}
                    rx={zone.kind === 'yard' ? 3.5 : 1.8}
                    fill={fillUrl}
                    stroke={strokeColor}
                    strokeOpacity={zone.kind === 'building' ? 0.26 : 0.32}
                    strokeWidth={zone.kind === 'gate' ? 0.45 : 0.35}
                    strokeDasharray={zone.kind === 'garden' ? '1.2 0.9' : undefined}
                  />
                  {isNarrowVertical ? (
                    <text
                      x={zone.x + zone.w / 2}
                      y={zone.y + zone.h / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="1.9"
                      fill="currentColor"
                      fillOpacity="0.65"
                      className="font-medium"
                    >
                      <tspan x={zone.x + zone.w / 2} dy="-1.1">
                        Nhà
                      </tspan>
                      <tspan x={zone.x + zone.w / 2} dy="2.4">
                        xe
                      </tspan>
                    </text>
                  ) : zone.id === 'GYM' ? (
                    <text
                      x={zone.x + zone.w / 2}
                      y={zone.y + zone.h / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="2.1"
                      fill="currentColor"
                      fillOpacity="0.72"
                      className="font-medium"
                    >
                      <tspan x={zone.x + zone.w / 2} dy="-1.2">
                        Nhà đa
                      </tspan>
                      <tspan x={zone.x + zone.w / 2} dy="2.6">
                        năng
                      </tspan>
                    </text>
                  ) : (
                    <text
                      x={zone.x + zone.w / 2}
                      y={zone.y + zone.h / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={zone.kind === 'yard' ? '2.4' : '2.1'}
                      fill="currentColor"
                      fillOpacity={zone.kind === 'building' || zone.kind === 'gate' ? 0.75 : 0.6}
                      className="font-medium"
                    >
                      {zone.label}
                    </text>
                  )}
                </g>
              )
            })}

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
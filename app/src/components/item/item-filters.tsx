'use client'

/**
 * src/components/item/item-filters.tsx — thanh lọc của trang danh sách.
 *
 * Toàn bộ trạng thái lọc nằm trên **URL**, không nằm trong `useState`. Đây là
 * quyết định thiết kế quan trọng nhất của trang này, và nó cho ba thứ miễn phí:
 *
 *   1. gửi link cho bạn bè thì họ thấy đúng bộ lọc đó
 *   2. nút Back của trình duyệt quay lại bộ lọc trước
 *   3. tải lại trang không mất bộ lọc
 *
 * Ô tìm kiếm dùng `useDeferredValue` cộng debounce: gõ tới đâu hiện tới đó,
 * nhưng chỉ gọi server khi người dùng đã ngừng gõ 350 mili giây.
 */

import { useCallback, useEffect, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import { Loader2, Search, SlidersHorizontal, X } from 'lucide-react'
import { CATEGORY_META, CATEGORY_ORDER, COLOR_META, COLOR_ORDER } from '@/config/taxonomy'
import { cn } from '@/lib/utils'
import { Input, Select } from '@/components/ui/field'

type LocationOption = { id: string; code: string; name: string; building: string | null }

const KIND_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'LOST', label: 'Đồ bị mất' },
  { value: 'FOUND', label: 'Đồ nhặt được' },
] as const

export function ItemFilters({ locations }: { locations: LocationOption[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      // Đổi bộ lọc là đổi trang 1, nên bỏ cursor cũ đi.
      params.delete('cursor')
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })
      })
    },
    [pathname, router, searchParams],
  )

  // Debounce ô tìm kiếm.
  useEffect(() => {
    const current = searchParams.get('q') ?? ''
    if (query === current) return
    const timer = setTimeout(() => setParam('q', query || null), 350)
    return () => clearTimeout(timer)
  }, [query, searchParams, setParam])

  const kind = searchParams.get('kind') ?? ''
  const category = searchParams.get('category') ?? ''
  const color = searchParams.get('color') ?? ''
  const locationId = searchParams.get('locationId') ?? ''
  const status = searchParams.get('status') ?? ''
  const activeCount = [category, color, locationId, status].filter(Boolean).length

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo tên đồ, màu, đặc điểm, hoặc mã tin (L001)…"
            className="pr-11 pl-12"
            aria-label="Tìm kiếm đồ thất lạc"
          />
          <AnimatePresence>
            {pending && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute top-1/2 right-4 -translate-y-1/2"
              >
                <Loader2 className="text-brand-400 size-4 animate-spin" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className={cn(
            'glass glass-hover flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-medium',
            advancedOpen && 'border-brand-500/40 bg-brand-500/10',
          )}
          aria-expanded={advancedOpen}
        >
          <SlidersHorizontal className="size-4" />
          Bộ lọc
          {activeCount > 0 && (
            <span className="bg-brand-500 flex size-5 items-center justify-center rounded-full text-[11px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab loại tin — khối sáng trượt theo tab đang chọn. */}
      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-[var(--bg-sunken)]/60 p-1">
        {KIND_TABS.map((tab) => {
          const active = kind === tab.value
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => setParam('kind', tab.value || null)}
              className={cn(
                'relative flex-1 rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
                active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
              )}
              aria-pressed={active}
            >
              {active && (
                <motion.span
                  layoutId="kind-tab"
                  className="from-brand-600 to-aqua-500 absolute inset-0 rounded-lg bg-gradient-to-r"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative">{tab.label}</span>
            </button>
          )
        })}
      </div>

      <AnimatePresence initial={false}>
        {advancedOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="glass grid gap-4 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Loại đồ</span>
                <Select
                  value={category}
                  onChange={(e) => setParam('category', e.target.value || null)}
                >
                  <option value="">Tất cả loại</option>
                  {CATEGORY_ORDER.map((value) => (
                    <option key={value} value={value}>
                      {CATEGORY_META[value].label}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Màu sắc</span>
                <Select value={color} onChange={(e) => setParam('color', e.target.value || null)}>
                  <option value="">Tất cả màu</option>
                  {COLOR_ORDER.map((value) => (
                    <option key={value} value={value}>
                      {COLOR_META[value].label}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Vị trí</span>
                <Select
                  value={locationId}
                  onChange={(e) => setParam('locationId', e.target.value || null)}
                >
                  <option value="">Toàn trường</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.code} — {location.name}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Trạng thái</span>
                <Select value={status} onChange={(e) => setParam('status', e.target.value || null)}>
                  <option value="">Tất cả</option>
                  <option value="ACTIVE">Đang tìm</option>
                  <option value="MATCHED">Có gợi ý khớp</option>
                  <option value="CLAIMED">Đang xác minh</option>
                  <option value="RETURNED">Đã trả</option>
                </Select>
              </label>

              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    startTransition(() => router.replace(pathname, { scroll: false }))
                  }}
                  className="flex items-center gap-1.5 self-end text-sm text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  <X className="size-4" />
                  Xoá hết bộ lọc
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

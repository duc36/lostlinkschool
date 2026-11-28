'use client'

/**
 * src/components/item/item-feed.tsx — lưới thẻ kèm cuộn vô hạn.
 *
 * Trang đầu tiên được render ở server (đọc thẳng database), rồi component này
 * nhận nó qua props và chỉ gọi `/api/items` cho các trang sau. Nhờ vậy lần vào
 * trang đầu tiên vẫn có nội dung ngay trong HTML, tốt cho cả tốc độ lẫn SEO.
 *
 * "Cuộn tới đâu tải tới đó" được làm bằng `IntersectionObserver` chứ không phải
 * bằng sự kiện `scroll`. Khác biệt: sự kiện scroll bắn hàng trăm lần mỗi giây
 * và mỗi lần đều phải hỏi trình duyệt xem phần tử ở đâu — một phép đo buộc
 * trình duyệt tính lại layout. IntersectionObserver báo đúng một lần, khi phần
 * tử thật sự đi vào tầm nhìn.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { Loader2, PackageSearch } from 'lucide-react'
import { ItemCard, ItemCardSkeleton } from './item-card'
import { EmptyState } from '@/components/ui/primitives'
import type { ItemCard as ItemCardData } from '@/server/services/items'

export function ItemFeed({
  initialItems,
  initialCursor,
}: {
  initialItems: ItemCardData[]
  initialCursor: string | null
}) {
  const searchParams = useSearchParams()
  const [items, setItems] = useState(initialItems)
  const [cursor, setCursor] = useState(initialCursor)
  const [loading, setLoading] = useState(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  /*
   * Không có effect nào để "đồng bộ state theo props" ở đây, và đó là chủ đích.
   *
   * Khi bộ lọc đổi, server trả về một trang đầu khác, nên `items` và `cursor`
   * phải quay về giá trị mới. Cách hiển nhiên là một effect gọi `setItems`.
   * Cách đúng hơn là **cho component chết đi rồi sinh lại**: trang gọi nó
   * truyền `key` gắn với bộ lọc (xem `src/app/(app)/tin/page.tsx`), và React
   * tự dựng lại component với state khởi tạo mới.
   *
   * Ít code hơn, không có render thừa, và không có khoảnh khắc nào state cũ
   * còn nằm cạnh props mới.
   */

  const loadMore = useCallback(async () => {
    if (!cursor || loading) return
    setLoading(true)
    try {
      const params = new URLSearchParams(searchParams.toString())
      params.set('cursor', cursor)
      const response = await fetch(`/api/items?${params.toString()}`)
      if (!response.ok) return
      const data = (await response.json()) as { items: ItemCardData[]; nextCursor: string | null }
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id))
        return [...prev, ...data.items.filter((i) => !seen.has(i.id))]
      })
      setCursor(data.nextCursor)
    } finally {
      setLoading(false)
    }
  }, [cursor, loading, searchParams])

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !cursor) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore()
      },
      // Bắt đầu tải khi còn cách đáy 600px, để người dùng không nhìn thấy
      // khoảng trống chờ.
      { rootMargin: '600px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [cursor, loadMore])

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<PackageSearch />}
        title="Không có tin nào khớp bộ lọc"
        description="Thử bỏ bớt điều kiện lọc, hoặc tìm bằng một từ khoá ngắn hơn. Ví dụ tìm 'bình' thay vì 'bình giữ nhiệt Lock&Lock màu xanh'."
        className="mt-8"
      />
    )
  }

  return (
    <>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {items.map((item, index) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{
                duration: 0.45,
                // Chỉ trễ theo bậc thang cho 12 thẻ đầu. Từ thẻ thứ 13 trở đi
                // người dùng đã cuộn tới nơi rồi, trễ thêm chỉ gây khó chịu.
                delay: index < 12 ? (index % 12) * 0.04 : 0,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <ItemCard item={item} className="h-full" />
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && Array.from({ length: 4 }, (_, i) => <ItemCardSkeleton key={`skeleton-${i}`} />)}
      </div>

      <div ref={sentinelRef} className="h-px" aria-hidden />

      {loading && (
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-[var(--fg-muted)]">
          <Loader2 className="size-4 animate-spin" />
          Đang tải thêm…
        </p>
      )}

      {!cursor && items.length > 12 && (
        <p className="mt-10 text-center text-sm text-[var(--fg-subtle)]">
          Bạn đã xem hết {items.length} tin khớp bộ lọc này.
        </p>
      )}
    </>
  )
}

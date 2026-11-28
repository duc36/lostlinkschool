/**
 * src/components/item/item-card.tsx — thẻ hiển thị một tin trong danh sách.
 *
 * Đây là component được render nhiều nhất trong cả sản phẩm, nên nó cố ý là
 * **Server Component**: không `'use client'`, không state, không hook. Một
 * trang 18 thẻ vì vậy không gửi thêm một dòng JavaScript nào xuống trình duyệt.
 *
 * Hiệu ứng hover được làm bằng CSS thuần (`glass-hover`, `border-glow` trong
 * globals.css) chứ không bằng Framer Motion — cùng kết quả, không tốn JS.
 */

import Image from 'next/image'
import Link from 'next/link'
import { Clock, ImageOff, Link2, MapPin, ShieldAlert } from 'lucide-react'
import {
  CATEGORY_META,
  COLOR_META,
  ITEM_KIND_META,
  ITEM_STATUS_META,
  STORAGE_STATE_META,
} from '@/config/taxonomy'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/primitives'
import type { ItemCard as ItemCardData } from '@/server/services/items'

export function ItemCard({ item, className }: { item: ItemCardData; className?: string }) {
  const kindMeta = ITEM_KIND_META[item.kind]
  const categoryMeta = CATEGORY_META[item.category]
  const statusMeta = ITEM_STATUS_META[item.status]
  const image = item.images[0]
  const matchCount = item._count.matchesAsLost + item._count.matchesAsFound

  return (
    <article
      className={cn(
        'glass glass-hover border-glow group relative flex flex-col overflow-hidden rounded-2xl',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--bg-sunken)]">
        {image ? (
          <Image
            src={image.url}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
            placeholder={image.blurDataUrl ? 'blur' : 'empty'}
            blurDataURL={image.blurDataUrl ?? undefined}
          />
        ) : (
          <div className="bg-grid-sm flex size-full items-center justify-center">
            <ImageOff className="size-8 text-[var(--fg-subtle)]" />
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge
            tone={item.kind === 'LOST' ? 'danger' : 'success'}
            size="sm"
            className="backdrop-blur-md"
          >
            {kindMeta.short}
          </Badge>
          <span className="rounded-full bg-black/45 px-2 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-md">
            {item.publicId}
          </span>
        </div>

        {matchCount > 0 && item.status !== 'RETURNED' && (
          <div className="absolute right-3 bottom-3">
            <Badge tone="warning" size="sm" className="backdrop-blur-md">
              <Link2 className="size-3" />
              {matchCount} gợi ý khớp
            </Badge>
          </div>
        )}

        {item.status === 'RETURNED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-emerald-950/55 backdrop-blur-[2px]">
            <span className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white">
              Đã trả cho chủ
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge size="sm" className={categoryMeta.className}>
            {categoryMeta.short ?? categoryMeta.label}
          </Badge>
          {item.colorTag && (
            <span className="flex items-center gap-1.5 rounded-full bg-[var(--card-hover)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)] ring-1 ring-[var(--border-strong)] ring-inset">
              <span
                className="size-2.5 rounded-full ring-1 ring-white/25"
                style={{
                  background:
                    COLOR_META[item.colorTag].swatch === 'conic'
                      ? 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)'
                      : COLOR_META[item.colorTag].swatch,
                }}
                aria-hidden
              />
              {COLOR_META[item.colorTag].label}
            </span>
          )}
          {item.isSensitive && (
            <Badge tone="danger" size="sm" title="Giấy tờ tuỳ thân — chi tiết được ẩn bớt">
              <ShieldAlert className="size-3" />
              Giấy tờ
            </Badge>
          )}
        </div>

        <h3 className="line-clamp-2 leading-snug font-semibold">
          <Link href={`/tin/${item.publicId}`} className="stretched-link">
            {item.title}
          </Link>
        </h3>

        <p className="line-clamp-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          {item.description}
        </p>

        <div className="mt-auto space-y-1.5 pt-1 text-xs text-[var(--fg-subtle)]">
          {item.location && (
            <p className="flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">
                {item.location.name}
                {item.location.building ? ` · Toà ${item.location.building}` : ''}
              </span>
            </p>
          )}
          <p className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0" />
            {item.kind === 'LOST' ? 'Mất' : 'Nhặt được'} {formatRelative(item.occurredAt)}
          </p>
        </div>

        {item.kind === 'FOUND' && item.status !== 'RETURNED' && (
          <div className="border-t border-[var(--border)] pt-3">
            <Badge size="sm" className={STORAGE_STATE_META[item.storageState].className}>
              {STORAGE_STATE_META[item.storageState].label}
            </Badge>
          </div>
        )}

        {item.status === 'MATCHED' && (
          <p className="text-[11px] text-amber-300/90">{statusMeta.description}</p>
        )}
      </div>
    </article>
  )
}

/** Khung xám lúc chờ dữ liệu. Giữ đúng kích thước thẻ thật để trang không nhảy. */
export function ItemCardSkeleton() {
  return (
    <div className="glass overflow-hidden rounded-2xl">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-4">
        <div className="flex gap-2">
          <div className="skeleton h-5 w-20 rounded-full" />
          <div className="skeleton h-5 w-16 rounded-full" />
        </div>
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-3 w-1/2" />
      </div>
    </div>
  )
}

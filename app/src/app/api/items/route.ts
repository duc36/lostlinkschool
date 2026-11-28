/**
 * src/app/api/items/route.ts
 *
 * Route Handler trả JSON cho phần cuộn vô hạn ở trang danh sách.
 *
 * Vì sao chỗ này dùng Route Handler chứ không dùng Server Action như mọi chỗ
 * khác: Server Action là POST và không cache được. Danh sách tin là dữ liệu
 * đọc, gọi rất nhiều lần, và cùng một bộ lọc luôn cho cùng kết quả trong vài
 * giây — đúng thứ mà GET có cache sinh ra để phục vụ.
 */

import { NextResponse } from 'next/server'
import { itemFilterSchema } from '@/lib/validation'
import { listItems } from '@/server/services/items'
import { rules } from '@/config/site'
import { checkRateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'

  const limit = await checkRateLimit('search', `ip:${ip}`, rules.rateLimit.search)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Bạn tìm kiếm hơi nhanh. Thử lại sau một chút.' },
      {
        status: 429,
        headers: { 'retry-after': String(Math.ceil((limit.resetAt - Date.now()) / 1000)) },
      },
    )
  }

  const parsed = itemFilterSchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Tham số lọc không hợp lệ.' }, { status: 400 })
  }

  const result = await listItems(parsed.data)

  return NextResponse.json(result, {
    headers: {
      // Cho phép CDN giữ bản sao 15 giây, và phục vụ bản cũ thêm 60 giây nữa
      // trong lúc lấy bản mới. Người dùng không bao giờ phải chờ.
      'cache-control': 'public, s-maxage=15, stale-while-revalidate=60',
    },
  })
}

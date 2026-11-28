/**
 * src/app/loading.tsx — khung chờ mặc định cho mọi trang.
 *
 * Next.js hiện file này ngay lập tức trong lúc Server Component còn đang chờ
 * dữ liệu. Nhờ vậy người dùng thấy khung trang ngay, thay vì thấy trang cũ
 * đứng yên rồi bỗng nhảy sang trang mới.
 *
 * Khung chờ nên **có hình dạng giống nội dung thật**. Một vòng xoay ở giữa màn
 * hình không cho biết gì; một khung xám đúng chỗ tiêu đề và đúng chỗ lưới thẻ
 * thì cho biết trang sắp hiện ra trông thế nào, và trang không bị nhảy khi dữ
 * liệu về.
 */

import { Container, Skeleton } from '@/components/ui/primitives'

export default function Loading() {
  return (
    <Container size="wide" className="py-12 sm:py-16">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-full max-w-2xl" />
        <Skeleton className="h-4 w-4/5 max-w-xl" />
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="glass overflow-hidden rounded-2xl">
            <Skeleton className="aspect-[4/3] rounded-none" />
            <div className="space-y-3 p-4">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </Container>
  )
}

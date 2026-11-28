/**
 * src/app/(auth)/layout.tsx — layout cho ba trang đăng nhập, đăng ký, chào mừng.
 *
 * Route group `(auth)` không xuất hiện trong URL. Nó tồn tại để ba trang này
 * dùng chung một khung: nền aurora, một cột hẹp, và không có menu điều hướng
 * gây phân tâm.
 */

import Link from 'next/link'
import { SearchX } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { Aurora, GridField } from '@/components/motion/backdrop'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-12">
      <Aurora intensity={0.7} />
      <GridField />

      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="from-brand-600 to-aqua-500 flex size-10 items-center justify-center rounded-xl bg-gradient-to-br">
            <SearchX className="size-5.5 text-white" strokeWidth={2.4} />
          </span>
          <span className="text-lg font-bold">{siteConfig.name}</span>
        </Link>
        {children}
      </div>
    </div>
  )
}

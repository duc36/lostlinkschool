/**
 * src/app/admin/layout.tsx — khung của khu quản trị.
 *
 * Kiểm tra quyền ở **layout**, không ở từng trang. Một trang mới thêm vào
 * `/admin/` sau này sẽ tự động được bảo vệ, không phụ thuộc vào việc người
 * viết trang đó có nhớ kiểm tra hay không.
 *
 * Đây là lý do `middleware`/`proxy` một mình không đủ: middleware chặn được
 * đường dẫn, nhưng layout mới là nơi đọc được role thật từ database.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { getCurrentUser, hasRole } from '@/server/session'
import { adminNav } from '@/config/site'
import { ROLE_META } from '@/config/taxonomy'
import { Badge, Container } from '@/components/ui/primitives'
import { AdminNav } from '@/components/admin/admin-nav'

export const metadata: Metadata = {
  title: { default: 'Quản trị', template: '%s · Quản trị LostLink' },
  robots: { index: false, follow: false },
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) redirect('/dang-nhap?callbackUrl=/admin')
  if (!hasRole(user, 'SUPERVISOR')) {
    redirect('/?loi=khong-du-quyen')
  }

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="from-brand-600 to-aqua-500 flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br">
            <ShieldCheck className="size-5.5 text-white" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Khu quản trị</h1>
            <p className="text-xs text-[var(--fg-subtle)]">
              Đăng nhập với quyền {ROLE_META[user.role].label}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone="brand" size="sm">
            {user.name ?? user.email}
          </Badge>
          <Link href="/" className="glass glass-hover rounded-xl px-4 py-2 text-sm font-medium">
            Về trang chính
          </Link>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
        <AdminNav items={[...adminNav]} role={user.role} />
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  )
}

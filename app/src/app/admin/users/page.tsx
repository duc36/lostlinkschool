/**
 * src/app/admin/users/page.tsx — quản lý người dùng và phân quyền.
 *
 * Chỉ ADMIN vào được. Giám thị không tự nâng quyền cho mình được — đó là ranh
 * giới quan trọng nhất của phân quyền trong một hệ thống nội bộ.
 */

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { requireRole } from '@/server/session'
import { ROLE_META } from '@/config/taxonomy'
import { formatRelative } from '@/lib/format'
import { Avatar, Badge, Card } from '@/components/ui/primitives'
import { UserRoleMenu } from '@/components/admin/user-role-menu'

export const metadata: Metadata = { title: 'Người dùng' }
export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const admin = await requireRole('ADMIN').catch(() => null)
  if (!admin) redirect('/admin')

  const users = await db.user.findMany({
    include: {
      class: { select: { name: true } },
      _count: { select: { reportedItems: true, claims: true } },
    },
    orderBy: [{ role: 'desc' }, { points: 'desc' }],
    take: 200,
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Người dùng</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
          {users.length} tài khoản. Nâng quyền cho giám thị và giáo viên tại đây. Bạn không đổi được
          quyền của chính mình — cần một quản trị khác làm việc đó.
        </p>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[46rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left">
              {['Người dùng', 'Lớp', 'Quyền', 'Điểm', 'Hoạt động', 'Lần cuối', ''].map((head) => (
                <th
                  key={head}
                  scope="col"
                  className="px-4 py-3 text-xs font-semibold whitespace-nowrap text-[var(--fg-subtle)]"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--card-hover)]"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} src={user.image} size={32} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{user.name ?? 'Chưa đặt tên'}</p>
                      <p className="truncate text-xs text-[var(--fg-subtle)]">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">{user.class?.name ?? '—'}</td>
                <td className="px-4 py-3">
                  <Badge size="sm" tone={user.role === 'STUDENT' ? 'neutral' : 'brand'}>
                    {ROLE_META[user.role].label}
                  </Badge>
                </td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">{user.points}</td>
                <td className="px-4 py-3 text-xs text-[var(--fg-muted)]">
                  {user._count.reportedItems} tin · {user._count.claims} yêu cầu
                </td>
                <td className="px-4 py-3 text-xs whitespace-nowrap text-[var(--fg-subtle)]">
                  {user.lastSeenAt ? formatRelative(user.lastSeenAt) : 'chưa đăng nhập'}
                </td>
                <td className="px-4 py-3 text-right">
                  {user.id !== admin.id && (
                    <UserRoleMenu userId={user.id} role={user.role} isActive={user.isActive} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

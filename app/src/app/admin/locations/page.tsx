/**
 * src/app/admin/locations/page.tsx — quản lý vị trí trong trường.
 *
 * Vị trí là dữ liệu nền của cả hệ thống: form chọn từ đây, bản đồ vẽ từ đây,
 * và mã QR gắn vào đây. Trường nào cũng có sơ đồ khác nhau, nên danh sách này
 * phải sửa được từ giao diện chứ không nằm cứng trong code.
 */

import type { Metadata } from 'next'
import { MapPin } from 'lucide-react'
import { db } from '@/server/db'
import { LOCATION_TYPE_META } from '@/config/taxonomy'
import { Badge, Card } from '@/components/ui/primitives'
import { LocationEditor } from '@/components/admin/location-editor'

export const metadata: Metadata = { title: 'Vị trí' }
export const dynamic = 'force-dynamic'

export default async function AdminLocationsPage() {
  const locations = await db.location.findMany({
    orderBy: [{ building: 'asc' }, { floor: 'asc' }, { code: 'asc' }],
    include: {
      _count: { select: { items: true, qrCodes: true } },
    },
  })

  const grouped = new Map<string, typeof locations>()
  for (const location of locations) {
    const key = location.building ? `Toà ${location.building}` : 'Khu vực chung'
    grouped.set(key, [...(grouped.get(key) ?? []), location])
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Vị trí trong trường</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
          {locations.length} vị trí. Toạ độ <code className="font-mono text-xs">mapX</code> và{' '}
          <code className="font-mono text-xs">mapY</code> tính theo phần trăm khung bản đồ (0–100),
          quyết định chấm nằm ở đâu trên sơ đồ trường.
        </p>
      </div>

      <LocationEditor />

      {[...grouped.entries()].map(([group, list]) => (
        <section key={group}>
          <h3 className="mb-3 text-sm font-semibold text-[var(--fg-subtle)]">{group}</h3>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left">
                  {['Mã', 'Tên', 'Loại', 'Tầng', 'Toạ độ', 'Tin', 'QR', ''].map((head) => (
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
                {list.map((location) => (
                  <tr
                    key={location.id}
                    className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--card-hover)]"
                  >
                    <td className="px-4 py-3 font-mono text-xs">{location.code}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{location.name}</span>
                      {!location.isActive && (
                        <Badge size="sm" tone="danger" className="ml-2">
                          Đã tắt
                        </Badge>
                      )}
                      {location.isHotspot && (
                        <Badge size="sm" tone="warning" className="ml-2">
                          Điểm nóng
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--fg-muted)]">
                      {LOCATION_TYPE_META[location.type].label}
                    </td>
                    <td className="px-4 py-3 text-xs">{location.floor ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--fg-subtle)]">
                      {location.mapX != null && location.mapY != null
                        ? `${location.mapX}, ${location.mapY}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">{location._count.items}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{location._count.qrCodes}</td>
                    <td className="px-4 py-3 text-right">
                      <LocationEditor
                        location={{
                          id: location.id,
                          code: location.code,
                          name: location.name,
                          type: location.type,
                          building: location.building,
                          floor: location.floor,
                          description: location.description,
                          mapX: location.mapX,
                          mapY: location.mapY,
                          isActive: location.isActive,
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      ))}

      {locations.length === 0 && (
        <Card className="flex flex-col items-center gap-3 p-10 text-center">
          <MapPin className="text-brand-400 size-8" />
          <p className="font-medium">Chưa có vị trí nào</p>
          <p className="max-w-md text-sm text-[var(--fg-muted)]">
            Thêm ít nhất một vị trí trước khi học sinh đăng tin, vì ô &ldquo;nơi xảy ra&rdquo; là ô
            bắt buộc.
          </p>
        </Card>
      )}
    </div>
  )
}

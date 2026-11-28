/**
 * src/app/admin/qr/page.tsx — quản lý mã QR.
 *
 * Một mã QR gắn với một vị trí, và nó tồn tại mãi. Đổi tên phòng không làm mã
 * hỏng, vì mã chỉ chứa một chuỗi ngẫu nhiên trỏ về database — không chứa tên
 * phòng. Nhờ vậy tờ giấy đã in không bao giờ phải in lại vì lý do đổi tên.
 *
 * Cột "Số lần quét" là dữ liệu đáng giá: mã nào không ai quét thì có thể dán
 * sai chỗ, dán quá cao, hoặc bị che.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { Printer, QrCode } from 'lucide-react'
import { db } from '@/server/db'
import { qrUrl } from '@/server/services/qr'
import { formatRelative } from '@/lib/format'
import { Badge, Card, EmptyState } from '@/components/ui/primitives'
import { QrGenerator } from '@/components/admin/qr-generator'

export const metadata: Metadata = { title: 'Mã QR' }
export const dynamic = 'force-dynamic'

export default async function AdminQrPage() {
  const [codes, locationsWithoutQr] = await Promise.all([
    db.qrCode.findMany({
      include: { location: { select: { code: true, name: true, building: true } } },
      orderBy: [{ location: { building: 'asc' } }, { location: { code: 'asc' } }],
    }),
    db.location.findMany({
      where: { isActive: true, qrCodes: { none: { isActive: true } } },
      select: { id: true, code: true, name: true, building: true },
      orderBy: [{ building: 'asc' }, { code: 'asc' }],
    }),
  ])

  const neverScanned = codes.filter((code) => code.scanCount === 0).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Mã QR theo vị trí</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
            {codes.length} mã đang hoạt động
            {neverScanned > 0 ? `, trong đó ${neverScanned} mã chưa ai quét lần nào` : ''}.
          </p>
        </div>
        <Link
          href="/admin/qr/in"
          className="glass glass-hover inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
        >
          <Printer className="size-4" />
          Trang in
        </Link>
      </div>

      {locationsWithoutQr.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/6 p-5">
          <h3 className="text-sm font-semibold">
            {locationsWithoutQr.length} vị trí chưa có mã QR
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
            Chọn những vị trí cần in mã, hệ thống sẽ sinh mã mới. Vị trí đã có mã sẽ được giữ nguyên
            mã cũ để không phải thay giấy đã dán.
          </p>
          <div className="mt-4">
            <QrGenerator locations={locationsWithoutQr} />
          </div>
        </Card>
      )}

      {codes.length === 0 ? (
        <EmptyState
          icon={<QrCode />}
          title="Chưa có mã QR nào"
          description="Sinh mã cho các vị trí, in ra giấy A4 rồi dán ở nơi dễ thấy trong mỗi phòng."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left">
                {[
                  'Mã',
                  'Vị trí',
                  'Đường dẫn',
                  'Số lần quét',
                  'Lần quét gần nhất',
                  'Trạng thái',
                ].map((head) => (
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
              {codes.map((code) => (
                <tr
                  key={code.id}
                  className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--card-hover)]"
                >
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{code.code}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{code.location.name}</p>
                    <p className="font-mono text-xs text-[var(--fg-subtle)]">
                      {code.location.code}
                      {code.location.building ? ` · Toà ${code.location.building}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/q/${code.code}`}
                      className="text-brand-400 font-mono text-xs hover:underline"
                    >
                      {qrUrl(code.code).replace(/^https?:\/\//, '')}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">{code.scanCount}</td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-[var(--fg-muted)]">
                    {code.lastScannedAt ? formatRelative(code.lastScannedAt) : 'chưa lần nào'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge size="sm" tone={code.isActive ? 'success' : 'neutral'}>
                      {code.isActive ? 'Đang dùng' : 'Đã tắt'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}

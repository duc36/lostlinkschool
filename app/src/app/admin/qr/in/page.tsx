/**
 * src/app/admin/qr/in/page.tsx — trang in mã QR ra giấy A4.
 *
 * Ba điều khiến tờ giấy này dùng được trong hành lang thật, và cả ba đều là
 * quyết định có chủ đích:
 *
 *   1. **Mã QR to.** Ô vuông càng lớn thì camera càng bắt được từ xa và trong
 *      ánh sáng yếu. Mỗi tờ chỉ chứa hai mã, không nhồi tám mã cho tiết kiệm giấy.
 *   2. **In kèm mã chữ.** Camera hỏng, điện thoại cũ, hoặc ống kính mờ — lúc đó
 *      người ta gõ tay tám ký tự. Bảng chữ cái đã bỏ các ký tự dễ nhầm (0/O, 1/I).
 *   3. **Nền trắng, chữ đen.** Giao diện tối rất đẹp trên màn hình và rất tốn
 *      mực trên giấy. Quy tắc `@media print` trong globals.css lo việc này.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Printer } from 'lucide-react'
import { listQrCodesForPrint } from '@/server/services/qr'
import { siteConfig } from '@/config/site'
import { LOCATION_TYPE_META } from '@/config/taxonomy'

export const metadata: Metadata = { title: 'In mã QR' }
export const dynamic = 'force-dynamic'

export default async function QrPrintPage() {
  const codes = await listQrCodesForPrint()

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/qr"
          className="inline-flex items-center gap-2 text-sm text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="size-4" />
          Về danh sách mã QR
        </Link>
        <p className="text-sm text-[var(--fg-muted)]">
          {codes.length} tờ. Nhấn Ctrl+P (hoặc Cmd+P) để in, chọn khổ A4, bỏ tick phần
          header/footer.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 print:gap-0">
        {codes.map((qr) => (
          <div
            key={qr.id}
            className="glass flex break-inside-avoid flex-col items-center gap-4 rounded-2xl p-8 text-center print:h-[48vh] print:rounded-none print:border print:border-slate-300"
          >
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--fg-subtle)] uppercase print:text-slate-500">
              {siteConfig.name}
            </p>

            <h2 className="text-2xl font-bold print:text-slate-900">{qr.location.name}</h2>
            <p className="text-sm text-[var(--fg-muted)] print:text-slate-600">
              {LOCATION_TYPE_META[qr.location.type].label}
              {qr.location.building ? ` · Toà ${qr.location.building}` : ''}
              {qr.location.floor != null ? ` · Tầng ${qr.location.floor}` : ''}
            </p>

            <div className="rounded-2xl bg-white p-4">
              <Image
                src={qr.dataUrl}
                alt={`Mã QR cho ${qr.location.name}`}
                width={220}
                height={220}
                unoptimized
              />
            </div>

            <div>
              <p className="text-sm font-semibold print:text-slate-900">
                Nhặt được đồ ở đây? Quét mã này.
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)] print:text-slate-600">
                Camera không quét được thì mở {siteConfig.url.replace(/^https?:\/\//, '')}/quet-qr
                rồi nhập mã dưới đây.
              </p>
            </div>

            <p className="font-mono text-2xl font-bold tracking-[0.3em] print:text-slate-900">
              {qr.code}
            </p>
          </div>
        ))}
      </div>

      {codes.length === 0 && (
        <p className="py-16 text-center text-sm text-[var(--fg-muted)]">
          Chưa có mã QR nào. Quay lại trang quản lý mã để sinh mã trước.
        </p>
      )}

      <div className="no-print flex justify-center pt-6">
        <p className="inline-flex items-center gap-2 text-sm text-[var(--fg-subtle)]">
          <Printer className="size-4" />
          Mẹo: in hai mặt để tiết kiệm giấy, và ép plastic nếu dán ngoài trời.
        </p>
      </div>
    </div>
  )
}

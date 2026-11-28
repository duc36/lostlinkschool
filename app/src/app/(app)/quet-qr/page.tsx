/**
 * src/app/(app)/quet-qr/page.tsx — trang quét mã QR.
 */

import type { Metadata } from 'next'
import { QrCode } from 'lucide-react'
import { Container } from '@/components/ui/primitives'
import { QrScanner } from '@/components/qr/qr-scanner'

export const metadata: Metadata = {
  title: 'Quét mã QR',
  description:
    'Quét mã QR dán tại phòng học hoặc khu vực để hệ thống tự điền địa điểm khi bạn báo mất hoặc báo nhặt được đồ.',
}

export default function ScanPage() {
  return (
    <Container size="default" className="py-12 sm:py-16">
      <header className="mb-10 max-w-2xl">
        <div className="from-aqua-500/20 to-aqua-500/5 mb-4 inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br">
          <QrCode className="text-aqua-300 size-6" />
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">Quét mã QR tại chỗ</h1>
        <p className="mt-3 leading-relaxed text-[var(--fg-muted)]">
          Mỗi phòng học và mỗi khu vực trong trường có một tờ giấy dán tường in mã QR riêng. Quét mã
          ở nơi bạn đang đứng, hệ thống sẽ tự điền toà nhà, tầng và tên phòng vào form — bạn không
          phải gõ, và cũng không gõ nhầm.
        </p>
      </header>

      <QrScanner />
    </Container>
  )
}

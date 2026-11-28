/**
 * src/server/services/qr.ts — sinh và quản lý mã QR theo vị trí.
 *
 * Ý tưởng: mỗi phòng học, mỗi khu vực có một tờ giấy dán tường in mã QR.
 * Ai nhặt được đồ ở đó chỉ cần mở camera, quét mã, và form báo nhặt hiện ra
 * với ô địa điểm đã điền sẵn. Bớt được đúng thao tác mà người ta hay bỏ dở:
 * gõ tên phòng.
 *
 * Mã QR chứa một URL dạng `https://…/q/K7M2P9QW`. Không nhúng dữ liệu vào
 * chính mã, vì như vậy khi đổi tên phòng sẽ phải in lại toàn bộ giấy dán.
 */

import 'server-only'
import QRCode from 'qrcode'
import { db } from '@/server/db'
import { siteConfig } from '@/config/site'
import { newQrCode } from '@/lib/ids'
import { audit } from './audit'

/** URL mà mã QR trỏ tới. */
export function qrUrl(code: string): string {
  return `${siteConfig.url}/q/${code}`
}

/** Sinh ảnh QR dạng data URI để nhúng thẳng vào trang in. */
export async function renderQrDataUrl(code: string): Promise<string> {
  return QRCode.toDataURL(qrUrl(code), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 512,
    color: { dark: '#0b1020', light: '#ffffff' },
  })
}

/** Sinh QR dạng SVG — nét sắc ở mọi khổ giấy, và nhẹ hơn PNG. */
export async function renderQrSvg(code: string): Promise<string> {
  return QRCode.toString(qrUrl(code), {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 1,
    color: { dark: '#0b1020', light: '#ffffff' },
  })
}

/**
 * Tạo mã QR cho một loạt vị trí. Vị trí nào đã có mã đang hoạt động thì
 * dùng lại mã cũ, để không phải thay giấy dán đã in.
 */
export async function generateQrCodes(locationIds: string[], createdById: string, label?: string) {
  const existing = await db.qrCode.findMany({
    where: { locationId: { in: locationIds }, isActive: true },
    select: { id: true, code: true, locationId: true },
  })
  const covered = new Set(existing.map((q) => q.locationId))
  const missing = locationIds.filter((id) => !covered.has(id))

  const created = await Promise.all(
    missing.map((locationId) =>
      db.qrCode.create({
        data: { code: newQrCode(), locationId, createdById, label: label || null },
        select: { id: true, code: true, locationId: true },
      }),
    ),
  )

  if (created.length > 0) {
    await audit({
      actorId: createdById,
      action: 'qr.generate',
      entity: 'QrCode',
      after: { count: created.length, locationIds: missing },
    })
  }

  return { created, reused: existing }
}

/** Đọc một mã QR khi có người quét. Tăng bộ đếm để biết chỗ nào được dùng. */
export async function resolveQrCode(code: string) {
  const qr = await db.qrCode.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      location: {
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          building: true,
          floor: true,
          description: true,
        },
      },
    },
  })

  if (!qr || !qr.isActive) return null

  await db.qrCode
    .update({
      where: { id: qr.id },
      data: { scanCount: { increment: 1 }, lastScannedAt: new Date() },
    })
    .catch(() => {})

  return qr
}

/** Danh sách mã QR kèm ảnh, cho trang in của admin. */
export async function listQrCodesForPrint(locationIds?: string[]) {
  const codes = await db.qrCode.findMany({
    where: {
      isActive: true,
      ...(locationIds && locationIds.length > 0 ? { locationId: { in: locationIds } } : {}),
    },
    include: {
      location: { select: { code: true, name: true, building: true, floor: true, type: true } },
    },
    orderBy: [{ location: { building: 'asc' } }, { location: { code: 'asc' } }],
  })

  return Promise.all(
    codes.map(async (qr) => ({
      ...qr,
      dataUrl: await renderQrDataUrl(qr.code),
      url: qrUrl(qr.code),
    })),
  )
}

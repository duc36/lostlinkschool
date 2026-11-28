/**
 * src/app/api/qr/[code]/route.ts
 *
 * Trả ảnh QR dạng SVG cho một mã. Dùng ở trang in của admin và ở thẻ vị trí.
 *
 * SVG chứ không phải PNG vì QR sẽ được in ra giấy A4 rồi dán tường: SVG là
 * hình vector nên nét vẫn sắc ở mọi khổ, và file nhỏ hơn PNG cùng chất lượng.
 *
 * Chú ý cú pháp Next 16: `params` là một Promise, phải `await`.
 */

import { renderQrSvg } from '@/server/services/qr'

export const runtime = 'nodejs'

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params

  if (!/^[0-9A-Z]{6,12}$/i.test(code)) {
    return new Response('Mã không hợp lệ.', { status: 400 })
  }

  const svg = await renderQrSvg(code.toUpperCase())

  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      // Nội dung của một mã QR không bao giờ đổi, nên cache được rất lâu.
      'cache-control': 'public, max-age=31536000, immutable',
    },
  })
}

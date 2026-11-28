/**
 * src/proxy.ts — lớp chạy trước mọi request.
 *
 * Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts`. Tên cũ vẫn chạy
 * nhưng kèm cảnh báo, nên dự án này dùng tên mới.
 *
 * File này làm hai việc, và cố ý **chỉ** hai việc:
 *
 *   1. Chặn người chưa đăng nhập ở những đường dẫn cần đăng nhập, rồi chuyển
 *      họ sang trang đăng nhập kèm `callbackUrl` để quay lại đúng chỗ.
 *   2. Gắn vài security header mà `next.config.ts` không đặt được vì chúng phụ
 *      thuộc từng request.
 *
 * Việc **không** làm ở đây: kiểm tra role. Proxy chạy ở Edge Runtime, nơi
 * không có Prisma và không đọc được database. Nó chỉ thấy JWT, mà JWT thì có
 * thể cũ hơn dữ liệu thật vài chục phút. Kiểm tra role được làm lại ở
 * `src/app/admin/layout.tsx` và ở từng Server Action — nơi đọc được sự thật.
 */

import NextAuth from 'next-auth'
import { NextResponse } from 'next/server'
import { authConfig, PROTECTED_PREFIXES } from '@/server/auth.config'

const { auth } = NextAuth(authConfig)

export default auth((request) => {
  const { nextUrl } = request
  const path = nextUrl.pathname
  const isLoggedIn = Boolean(request.auth?.user)

  const needsAuth = PROTECTED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  )

  if (needsAuth && !isLoggedIn) {
    const signInUrl = new URL('/dang-nhap', nextUrl.origin)
    signInUrl.searchParams.set('callbackUrl', `${path}${nextUrl.search}`)
    return NextResponse.redirect(signInUrl)
  }

  const response = NextResponse.next()

  // Header không đặt được ở next.config vì nó tham chiếu tới origin của request.
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      // Next.js cần 'unsafe-inline' cho script khởi tạo, và 'unsafe-eval' ở
      // chế độ dev cho hot reload. Ở production chỉ còn 'unsafe-inline'.
      process.env.NODE_ENV === 'development'
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
        : "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://api.telegram.org",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  )

  return response
})

/**
 * `matcher` quyết định request nào đi qua proxy. Loại trừ file tĩnh và ảnh để
 * không tốn một lần chạy hàm cho mỗi file CSS.
 */
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|uploads|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}

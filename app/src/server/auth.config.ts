/**
 * src/server/auth.config.ts
 *
 * Phần cấu hình Auth.js **không chạm database**. Tách ra vì middleware chạy
 * ở Edge Runtime, nơi không có `pg` và không có Prisma. Middleware import
 * file này; còn `auth.ts` (chạy ở Node) import lại nó rồi thêm adapter và
 * provider Credentials.
 */

import type { NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'

/**
 * Đường dẫn chỉ người đã đăng nhập mới vào được.
 *
 * Chú ý `/bao-mat` và `/bao-nhat` KHÔNG nằm trong danh sách này, dù chúng là
 * hai trang ghi dữ liệu. Đó là một quyết định sản phẩm, không phải sơ suất:
 * bắt đăng nhập trước khi cho báo mất đồ sẽ chặn đúng nhóm người cần nó nhất —
 * bạn học sinh vừa mất máy tính, đang vội, và chưa có tài khoản.
 *
 * `createItemAction` xử lý được tin không có `reporterId`. Đổi lại, người đăng
 * ẩn danh không nhận được thông báo và không gửi được yêu cầu nhận đồ — hai
 * lý do đủ mạnh để họ tự tạo tài khoản sau đó.
 */
export const PROTECTED_PREFIXES = ['/toi', '/thong-bao', '/admin']

/*
 * Cố ý KHÔNG có danh sách "đường dẫn chỉ giám thị vào được" ở file này.
 *
 * `proxy.ts` chạy ở Edge Runtime, nơi không đọc được database, nên nó chỉ nhìn
 * thấy role đã đóng băng trong JWT — thứ có thể cũ hơn sự thật vài chục phút.
 * Kiểm tra role bằng dữ liệu cũ là một cảm giác an toàn giả. Việc đó được làm
 * ở `src/app/admin/layout.tsx` và ở từng Server Action, nơi đọc được database.
 */

export const authConfig = {
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  pages: {
    signIn: '/dang-nhap',
    error: '/dang-nhap',
    newUser: '/chao-mung',
  },
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  trustHost: true,
  callbacks: {
    /**
     * Chạy ở mọi request đi qua middleware. Trả về `false` nghĩa là chưa đăng
     * nhập và Auth.js sẽ tự chuyển hướng sang trang `pages.signIn`.
     */
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname
      const isProtected = PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
      if (!isProtected) return true
      return Boolean(auth?.user)
    },
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id as string
        token.role = (user as { role?: string }).role ?? 'STUDENT'
        token.classId = (user as { classId?: string | null }).classId ?? null
        token.points = (user as { points?: number }).points ?? 0
      }
      // Khi client gọi `updateSession()` sau lúc hoàn tất onboarding.
      if (trigger === 'update' && session) {
        const patch = session as { role?: string; classId?: string | null; name?: string }
        if (patch.role) token.role = patch.role
        if (patch.classId !== undefined) token.classId = patch.classId
        if (patch.name) token.name = patch.name
      }
      return token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as never
        session.user.classId = (token.classId as string | null) ?? null
        session.user.points = (token.points as number) ?? 0
      }
      return session
    },
  },
} satisfies NextAuthConfig

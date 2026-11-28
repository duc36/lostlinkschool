/**
 * src/server/auth.ts — cấu hình Auth.js đầy đủ, chạy ở Node runtime.
 *
 * Hai cách đăng nhập:
 *   - Google OAuth: dành cho trường đã có Google Workspace cho học sinh.
 *   - Email + mật khẩu: dành cho trường chưa có, và cho tài khoản giám thị.
 *
 * Session lưu ở JWT chứ không ở database. Lý do bắt buộc: provider Credentials
 * của Auth.js chỉ hoạt động với `strategy: 'jwt'`. Đổi lại, mỗi lần đổi role
 * cho một người, phải gọi `updateSession()` ở client hoặc chờ token hết hạn.
 */

import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { db } from '@/server/db'
import { authConfig } from '@/server/auth.config'

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  providers: [
    ...authConfig.providers,
    Credentials({
      name: 'Email và mật khẩu',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Mật khẩu', type: 'password' },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw)
        if (!parsed.success) return null

        const user = await db.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            role: true,
            classId: true,
            points: true,
            passwordHash: true,
            isActive: true,
          },
        })

        // So sánh hash kể cả khi không tìm thấy user, để thời gian phản hồi
        // không tiết lộ email nào có trong hệ thống.
        const hash =
          user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin'
        const ok = await bcrypt.compare(parsed.data.password, hash)

        if (!user || !user.passwordHash || !user.isActive || !ok) return null

        await db.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          classId: user.classId,
          points: user.points,
        }
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    /**
     * Với Google OAuth, thông tin role/classId nằm ở database chứ không nằm
     * trong profile Google trả về. Nạp lại từ database ở lần đăng nhập đầu.
     */
    async jwt({ token, user, trigger, session, account }) {
      const next = authConfig.callbacks!.jwt!({ token, user, trigger, session, account } as never)
      const resolved = await next

      if (account && resolved.id) {
        const fresh = await db.user.findUnique({
          where: { id: resolved.id as string },
          select: { role: true, classId: true, points: true, isActive: true },
        })
        if (fresh) {
          resolved.role = fresh.role
          resolved.classId = fresh.classId
          resolved.points = fresh.points
        }
      }
      return resolved
    },
  },
  events: {
    async signIn({ user }) {
      if (user.id) {
        await db.user
          .update({ where: { id: user.id }, data: { lastSeenAt: new Date() } })
          .catch(() => {})
      }
    },
  },
})

/** Băm mật khẩu. Cost 12 là mức cân bằng giữa an toàn và tốc độ đăng nhập. */
export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12)
}

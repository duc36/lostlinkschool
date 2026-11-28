/**
 * src/types/next-auth.d.ts
 *
 * Mở rộng type có sẵn của Auth.js để `session.user.role` không còn là lỗi
 * TypeScript. Đây là declaration merging: ta khai báo thêm field vào interface
 * đã tồn tại trong module `next-auth`, chứ không định nghĩa lại nó.
 */

import type { Role } from '@/generated/prisma/enums'
import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: Role
      classId: string | null
      points: number
    } & DefaultSession['user']
  }

  interface User {
    role?: Role
    classId?: string | null
    points?: number
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string
    role?: Role
    classId?: string | null
    points?: number
  }
}

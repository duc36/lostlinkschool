/**
 * src/server/db.ts — một instance PrismaClient duy nhất cho cả tiến trình.
 *
 * Vì sao phải cache vào `globalThis`: ở chế độ dev, Next.js nạp lại module mỗi
 * lần bạn sửa file. Nếu tạo `new PrismaClient()` ở top level thì sau vài chục
 * lần lưu file sẽ có vài chục connection pool cùng mở, và Postgres từ chối
 * connection mới với lỗi "too many clients already".
 *
 * Prisma 7 bỏ query engine binary mặc định: client nói chuyện với Postgres
 * qua driver adapter (`@prisma/adapter-pg`), tức là qua đúng thư viện `pg` mà
 * mọi ứng dụng Node khác vẫn dùng.
 */

import 'server-only'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(
    'Thiếu DATABASE_URL. Copy .env.example thành .env rồi điền chuỗi kết nối Postgres.',
  )
}

function createClient() {
  const adapter = new PrismaPg({ connectionString })
  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === 'development'
        ? [
            { emit: 'stdout', level: 'warn' },
            { emit: 'stdout', level: 'error' },
          ]
        : [{ emit: 'stdout', level: 'error' }],
  })
}

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> }

export const db = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}

export type Db = typeof db

/**
 * src/lib/validation.ts — mọi schema Zod của dự án.
 *
 * Một schema, hai công dụng:
 *   1. kiểm tra dữ liệu ở runtime, ngay tại biên nhận dữ liệu từ ngoài vào
 *   2. suy ra type TypeScript bằng `z.infer`, khỏi phải viết type hai lần
 *
 * Nguyên tắc: **kiểm tra ở server, luôn luôn**. Kiểm tra ở client chỉ để báo
 * lỗi cho đẹp; nó không phải là bảo mật, vì bất kỳ ai cũng gửi được request
 * thẳng tới server mà không đi qua form.
 */

import { z } from 'zod'
import {
  Category,
  ClaimStatus,
  ColorTag,
  ItemKind,
  ItemStatus,
  LocationType,
  Role,
  StorageState,
} from '@/generated/prisma/enums'

/* ── Nguyên liệu dùng lại ───────────────────────────────────── */

/**
 * Zod 4 nhận thẳng một object hằng dạng `{ A: 'A', B: 'B' } as const` — đúng
 * hình dạng mà Prisma sinh ra cho enum. Nhờ vậy type suy ra là union chữ
 * ('LOST' | 'FOUND') chứ không phải `string`, và Prisma Client nhận được nó
 * mà không cần ép kiểu.
 */
const enumOf = <T extends Record<string, string>>(e: T) => z.enum(e)

/** Số điện thoại Việt Nam: 10 số, bắt đầu bằng 0. Cho phép khoảng trắng và dấu chấm. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.\-()]/g, ''))
  .refine(
    (v) => v === '' || /^0\d{9}$/.test(v),
    'Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.',
  )

/** Tên lớp: "12A1", "10B2", "6/3". */
export const classNameSchema = z
  .string()
  .trim()
  .regex(
    /^(1[0-2]|[6-9])[A-Za-z]?\d{0,2}(\/\d{1,2})?$/,
    'Tên lớp không hợp lệ. Ví dụ: 12A1, 10B2, 6/3.',
  )

/**
 * URL của một ảnh.
 *
 * KHÔNG dùng `z.string().url()` cho việc này. Hàm đó chỉ kiểm cú pháp URL, và
 * `javascript:alert(1)` là một URL đúng cú pháp — nó sẽ đi lọt. Nếu chuỗi đó
 * sau này rơi vào một thuộc tính `src` hay `href`, ta có một lỗ XSS.
 *
 * Ở đây chỉ chấp nhận hai dạng, và không gì khác:
 *   - đường dẫn nội bộ bắt đầu bằng `/uploads/` (driver local)
 *   - URL tuyệt đối dùng giao thức https (Vercel Blob và các CDN khác)
 *
 * Trong `createItemAction`, danh sách ảnh do server tự dựng và ghi đè lên giá
 * trị client gửi lên, nên lớp kiểm này là phòng thủ theo chiều sâu chứ không
 * phải phòng thủ duy nhất. Đó chính là lý do nó đáng có.
 */
const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (value.startsWith('/uploads/')) return !value.includes('..')
    try {
      return new URL(value).protocol === 'https:'
    } catch {
      return false
    }
  }, 'Đường dẫn ảnh không hợp lệ.')

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} phải có ít nhất ${min} ký tự.`)
    .max(max, `${label} không được dài quá ${max} ký tự.`)

/**
 * Ngày giờ xảy ra. Nhận cả Date lẫn chuỗi từ input[type=datetime-local].
 * Không cho phép ngày trong tương lai: không ai mất đồ vào tuần sau.
 */
export const occurredAtSchema = z
  .union([z.date(), z.string().min(1, 'Chọn thời gian.')])
  .transform((v) => (v instanceof Date ? v : new Date(v)))
  .refine((d) => !Number.isNaN(d.getTime()), 'Thời gian không hợp lệ.')
  .refine((d) => d.getTime() <= Date.now() + 60_000, 'Thời gian không thể ở tương lai.')
  .refine(
    (d) => d.getTime() > Date.now() - 3 * 365 * 24 * 3_600_000,
    'Thời gian quá xa trong quá khứ.',
  )

/* ── Item ───────────────────────────────────────────────────── */

/** Phần chung của hai form báo mất và báo nhặt. */
const itemBase = z.object({
  title: trimmed(3, 120, 'Tên đồ vật'),
  description: trimmed(10, 2000, 'Mô tả'),
  distinguishingMarks: z.string().trim().max(500).optional().or(z.literal('')),
  category: enumOf(Category).default(Category.OTHER),
  colorTag: enumOf(ColorTag).optional().nullable(),
  brand: z.string().trim().max(80).optional().or(z.literal('')),
  approximateValue: z.coerce.number().int().min(0).max(100_000_000).optional().nullable(),
  locationId: z.string().trim().min(1, 'Chọn nơi xảy ra.'),
  locationNote: z.string().trim().max(300).optional().or(z.literal('')),
  occurredAt: occurredAtSchema,
  contactName: trimmed(2, 80, 'Họ tên'),
  contactClass: z.string().trim().max(20).optional().or(z.literal('')),
  contactPhone: phoneSchema.optional().or(z.literal('')),
  contactEmail: z.string().trim().email('Email không hợp lệ.').optional().or(z.literal('')),
  imageUrls: z.array(imageUrlSchema).max(5, 'Tối đa 5 ảnh.').default([]),
})

export const lostItemSchema = itemBase.extend({
  kind: z.literal(ItemKind.LOST),
})

export const foundItemSchema = itemBase.extend({
  kind: z.literal(ItemKind.FOUND),
  storageState: enumOf(StorageState).default(StorageState.WITH_FINDER),
  holderName: z.string().trim().max(80).optional().or(z.literal('')),
  holderContact: z.string().trim().max(120).optional().or(z.literal('')),
  storageLocationId: z.string().trim().optional().or(z.literal('')),
  storageNote: z.string().trim().max(300).optional().or(z.literal('')),
})

/**
 * Union phân biệt theo `kind`. Zod chọn nhánh đúng rồi mới validate, nên
 * thông báo lỗi trỏ đúng field thay vì liệt kê lỗi của cả hai nhánh.
 */
export const itemSchema = z.discriminatedUnion('kind', [lostItemSchema, foundItemSchema])

export type LostItemInput = z.infer<typeof lostItemSchema>
export type FoundItemInput = z.infer<typeof foundItemSchema>
export type ItemInput = z.infer<typeof itemSchema>

export const itemUpdateSchema = itemBase.partial().extend({
  id: z.string().min(1),
  status: enumOf(ItemStatus).optional(),
})

/* ── Tìm kiếm và lọc ────────────────────────────────────────── */

export const itemFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  kind: enumOf(ItemKind).optional(),
  status: enumOf(ItemStatus).optional(),
  category: enumOf(Category).optional(),
  color: enumOf(ColorTag).optional(),
  locationId: z.string().optional(),
  building: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  sort: z.enum(['newest', 'oldest', 'relevance']).default('newest'),
  cursor: z.string().optional(),
  take: z.coerce.number().int().min(1).max(48).default(18),
})

export type ItemFilter = z.infer<typeof itemFilterSchema>

/* ── Claim ──────────────────────────────────────────────────── */

export const claimAnswerSchema = z.object({
  question: z.string().min(1).max(200),
  answer: z.string().trim().min(1, 'Chưa trả lời câu này.').max(500),
})

export const claimSchema = z.object({
  itemId: z.string().min(1),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
  answers: z
    .array(claimAnswerSchema)
    .min(1, 'Trả lời các câu xác minh để chứng minh đây là đồ của bạn.'),
  evidenceUrls: z.array(imageUrlSchema).max(3).default([]),
})

export type ClaimInput = z.infer<typeof claimSchema>

export const claimDecisionSchema = z.object({
  claimId: z.string().min(1),
  decision: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().max(500).optional().or(z.literal('')),
})

export const handoverSchema = z.object({
  claimId: z.string().min(1),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Mã bàn giao gồm đúng 6 chữ số.'),
})

/* ── Match ──────────────────────────────────────────────────── */

export const matchDecisionSchema = z.object({
  matchId: z.string().min(1),
  decision: z.enum(['CONFIRM', 'REJECT']),
})

/* ── Auth ───────────────────────────────────────────────────── */

export const signUpSchema = z
  .object({
    name: trimmed(2, 80, 'Họ tên'),
    email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
    password: z
      .string()
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
      .max(72, 'Mật khẩu quá dài.')
      .regex(/[a-z]/, 'Mật khẩu cần ít nhất một chữ thường.')
      .regex(/[0-9]/, 'Mật khẩu cần ít nhất một chữ số.'),
    confirmPassword: z.string(),
    className: z.string().trim().optional().or(z.literal('')),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Hai mật khẩu không giống nhau.',
    path: ['confirmPassword'],
  })

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Nhập mật khẩu.'),
})

export const onboardingSchema = z.object({
  name: trimmed(2, 80, 'Họ tên'),
  className: classNameSchema,
  phone: phoneSchema.optional().or(z.literal('')),
})

/* ── Admin ──────────────────────────────────────────────────── */

export const locationSchema = z.object({
  id: z.string().optional(),
  code: trimmed(1, 20, 'Mã vị trí').transform((v) => v.toUpperCase()),
  name: trimmed(2, 100, 'Tên vị trí'),
  type: enumOf(LocationType).default(LocationType.CLASSROOM),
  building: z.string().trim().max(20).optional().or(z.literal('')),
  floor: z.coerce.number().int().min(-1).max(20).optional().nullable(),
  description: z.string().trim().max(300).optional().or(z.literal('')),
  mapX: z.coerce.number().min(0).max(100).optional().nullable(),
  mapY: z.coerce.number().min(0).max(100).optional().nullable(),
  isActive: z.coerce.boolean().default(true),
})

export const qrGenerateSchema = z.object({
  locationIds: z.array(z.string()).min(1, 'Chọn ít nhất một vị trí.'),
  label: z.string().trim().max(80).optional().or(z.literal('')),
})

export const userRoleSchema = z.object({
  userId: z.string().min(1),
  role: enumOf(Role),
})

export const surveySchema = z.object({
  respondentClass: classNameSchema,
  grade: z.coerce.number().int().min(6).max(12),
  lostCount: z.coerce.number().int().min(0).max(50),
  lostCategories: z.array(enumOf(Category)).max(14).default([]),
  lostLocations: z.array(z.string()).max(20).default([]),
  recoveredCount: z.coerce.number().int().min(0).max(50),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
})

export const claimStatusSchema = enumOf(ClaimStatus)

/* ── Tiện ích ───────────────────────────────────────────────── */

/**
 * Đọc FormData thành object phẳng, gộp các field trùng tên thành mảng.
 * Cần vì Server Action nhận FormData chứ không nhận JSON.
 */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) continue
    const clean = key.replace(/\[\]$/, '')
    const existing = out[clean]
    if (existing === undefined) {
      out[clean] = key.endsWith('[]') ? [value] : value
    } else if (Array.isArray(existing)) {
      existing.push(value)
    } else {
      out[clean] = [existing, value]
    }
  }
  return out
}

/** Biến lỗi Zod thành `{ field: 'thông báo' }` để form hiển thị thẳng. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const path = issue.path.join('.') || '_form'
    if (!out[path]) out[path] = issue.message
  }
  return out
}

'use server'

/**
 * src/server/actions/auth.ts — đăng ký, đăng nhập, hoàn tất hồ sơ.
 *
 * Điểm cần cẩn thận: thông báo lỗi khi đăng nhập sai **không được** nói rõ là
 * sai email hay sai mật khẩu. Nói rõ tức là cho người lạ một công cụ để dò
 * xem email nào đã có tài khoản trong trường.
 */

import { AuthError as NextAuthError } from 'next-auth'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { db } from '@/server/db'
import { rules } from '@/config/site'
import { enforceRateLimit, RateLimitError } from '@/lib/rate-limit'
import {
  formDataToObject,
  onboardingSchema,
  signInSchema,
  signUpSchema,
  zodFieldErrors,
} from '@/lib/validation'
import { hashPassword, signIn, signOut } from '@/server/auth'
import { audit } from '@/server/services/audit'
import { AuthError, requireUser } from '@/server/session'
import { fail, succeed, type ActionState } from './types'

async function clientIdentity() {
  const h = await headers()
  return `ip:${h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'}`
}

/** Tạo tài khoản bằng email và mật khẩu. */
export async function signUpAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await enforceRateLimit('auth', await clientIdentity(), rules.rateLimit.auth)
  } catch (error) {
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }

  const parsed = signUpSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return fail('Kiểm tra lại thông tin đăng ký.', zodFieldErrors(parsed.error))
  }

  const { name, email, password, className } = parsed.data

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } })
  if (existing) {
    return fail('Email này đã có tài khoản. Bạn thử đăng nhập, hoặc dùng email khác.', {
      email: 'Email đã được dùng.',
    })
  }

  // Lớp chưa có trong danh sách thì tạo mới. Trường nào cũng có lớp mới mỗi năm.
  let classId: string | null = null
  if (className) {
    const grade = Number(className.match(/^\d{1,2}/)?.[0] ?? 10)
    const schoolClass = await db.schoolClass.upsert({
      where: { name: className.toUpperCase() },
      update: {},
      create: { name: className.toUpperCase(), grade },
      select: { id: true },
    })
    classId = schoolClass.id
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      classId,
      role: 'STUDENT',
    },
    select: { id: true, email: true },
  })

  await audit({ actorId: user.id, action: 'user.signup', entity: 'User', entityId: user.id })

  try {
    await signIn('credentials', { email, password, redirect: false })
  } catch {
    return succeed('Đã tạo tài khoản. Bạn đăng nhập lại giúp mình nhé.')
  }

  revalidatePath('/')
  return succeed('Tạo tài khoản xong. Chào mừng bạn tới LostLink School.')
}

/** Đăng nhập bằng email và mật khẩu. */
export async function signInAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await enforceRateLimit('auth', await clientIdentity(), rules.rateLimit.auth)
  } catch (error) {
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }

  const parsed = signInSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return fail('Nhập email và mật khẩu.', zodFieldErrors(parsed.error))
  }

  try {
    await signIn('credentials', {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    })
  } catch (error) {
    if (error instanceof NextAuthError) {
      return fail('Email hoặc mật khẩu không đúng.')
    }
    throw error
  }

  revalidatePath('/')
  return succeed('Đăng nhập thành công.')
}

/** Đăng nhập bằng Google. Gọi từ nút, không phải từ form. */
export async function signInWithGoogle(callbackUrl = '/') {
  await signIn('google', { redirectTo: callbackUrl })
}

export async function signOutAction() {
  await signOut({ redirectTo: '/' })
}

/** Hoàn tất hồ sơ sau lần đăng nhập đầu bằng Google. */
export async function completeOnboardingAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ classId: string }>> {
  let user
  try {
    user = await requireUser()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = onboardingSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) {
    return fail('Kiểm tra lại thông tin.', zodFieldErrors(parsed.error))
  }

  const { name, className, phone } = parsed.data
  const grade = Number(className.match(/^\d{1,2}/)?.[0] ?? 10)

  const schoolClass = await db.schoolClass.upsert({
    where: { name: className.toUpperCase() },
    update: {},
    create: { name: className.toUpperCase(), grade },
    select: { id: true },
  })

  await db.user.update({
    where: { id: user.id },
    data: { name, classId: schoolClass.id, phone: phone || null },
  })

  revalidatePath('/toi')
  return succeed('Đã lưu hồ sơ.', { classId: schoolClass.id })
}

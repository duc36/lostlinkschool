/**
 * src/lib/ids.ts — sinh mã cho người đọc.
 *
 * Phân biệt hai loại id:
 *   - `id` (cuid) do Prisma sinh: dùng trong URL, trong quan hệ, máy đọc.
 *   - `publicId` (L001, F042): dùng khi nói chuyện với nhau. Bác bảo vệ đọc
 *     "L001" qua loa được, chứ không đọc được "cm3x8q2p40000".
 */

import { customAlphabet } from 'nanoid'

/**
 * Bảng chữ cái bỏ các ký tự dễ đọc nhầm: 0/O, 1/I/l.
 * Mã QR dán ở hành lang sẽ có người gõ tay khi camera hỏng.
 */
const UNAMBIGUOUS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

const nanoQr = customAlphabet(UNAMBIGUOUS, 8)
const nanoHandover = customAlphabet('0123456789', 6)
const nanoToken = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 21)

/** Mã QR dán tại một vị trí. Ví dụ: "K7M2P9QW". */
export function newQrCode(): string {
  return nanoQr()
}

/**
 * Mã bàn giao 6 chữ số. Người nhận đọc mã này cho giám thị để nhận đồ,
 * giám thị nhập vào hệ thống rồi mới trao đồ.
 */
export function newHandoverCode(): string {
  return nanoHandover()
}

/** Token ngẫu nhiên cho link đặt lại mật khẩu, xác minh email. */
export function newToken(): string {
  return nanoToken()
}

/**
 * Mã tin cho người đọc: "L001" cho tin mất, "F001" cho tin nhặt được.
 * Số thứ tự do tầng gọi đưa vào (đếm từ database), hàm này chỉ định dạng.
 */
export function formatPublicId(kind: 'LOST' | 'FOUND', sequence: number): string {
  return `${kind === 'LOST' ? 'L' : 'F'}${String(sequence).padStart(3, '0')}`
}

/** Đọc ngược lại publicId. Trả về null nếu chuỗi không đúng dạng. */
export function parsePublicId(value: string): { kind: 'LOST' | 'FOUND'; sequence: number } | null {
  const match = /^([LF])(\d{3,})$/i.exec(value.trim())
  if (!match) return null
  return {
    kind: match[1]!.toUpperCase() === 'L' ? 'LOST' : 'FOUND',
    sequence: Number(match[2]),
  }
}

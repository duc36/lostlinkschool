/**
 * src/lib/utils.ts — tiện ích dùng được ở cả server lẫn client.
 * Không import bất cứ thứ gì chạm database ở đây.
 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Gộp class Tailwind và xử lý xung đột.
 * `cn('p-2', condition && 'p-4')` -> `'p-4'` chứ không phải `'p-2 p-4'`.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Chờ n mili giây. Chỉ dùng cho demo và test, không dùng trong request thật. */
export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Kẹp một số vào khoảng [min, max]. */
export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

/** Nội suy tuyến tính giữa a và b theo t (0..1). Dùng cho animation. */
export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** Chia mảng thành các nhóm n phần tử. */
export function chunk<T>(array: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < array.length; i += size) out.push(array.slice(i, i + size))
  return out
}

/** Gom mảng theo khoá. Trả về Record thay vì Map để serialize được sang client. */
export function groupBy<T, K extends string | number>(
  array: T[],
  keyOf: (item: T) => K,
): Record<K, T[]> {
  const out = {} as Record<K, T[]>
  for (const item of array) {
    const key = keyOf(item)
    ;(out[key] ??= []).push(item)
  }
  return out
}

/** Loại phần tử trùng theo khoá, giữ phần tử xuất hiện trước. */
export function uniqueBy<T, K>(array: T[], keyOf: (item: T) => K): T[] {
  const seen = new Set<K>()
  const out: T[] = []
  for (const item of array) {
    const key = keyOf(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

/** Trộn mảng theo thuật toán Fisher–Yates. Không sửa mảng gốc. */
export function shuffle<T>(array: T[]): T[] {
  const out = [...array]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/**
 * Debounce một hàm. Dùng cho ô tìm kiếm: chỉ gọi server khi người dùng
 * đã ngừng gõ `wait` mili giây.
 */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait = 300) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return (...args: A) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}

/** Kiểm tra một giá trị có phải object thuần không (không phải array, không phải null). */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Lấy chữ cái đầu của tên để làm avatar chữ. "Tran Minh Duc" -> "TD".
 *
 * Bỏ qua những phần không bắt đầu bằng chữ cái. Không có bước lọc đó, một tên
 * như "Tran Minh Duc (demo)" cho ra "T(" — hai ký tự, trong đó một ký tự là dấu
 * ngoặc. Chuyện này đã xảy ra thật với tài khoản demo trong dữ liệu mẫu.
 */
export function initials(name: string | null | undefined): string {
  if (!name) return '?'

  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => /^\p{L}/u.test(part))

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}

/** Sinh một mảng số từ 0 tới n-1. Dùng cho vòng lặp render skeleton. */
export function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i)
}

/**
 * src/lib/format.ts — hiển thị dữ liệu cho người Việt đọc.
 *
 * Toàn bộ hàm ở đây phải cho ra cùng một kết quả trên server và trên client,
 * nếu không React sẽ báo hydration mismatch. Vì vậy mọi định dạng đều truyền
 * locale và timeZone tường minh thay vì để môi trường tự quyết.
 */

const TZ = 'Asia/Ho_Chi_Minh'

/** "10/08/2026" */
export function formatDate(date: Date | string | number): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: TZ,
  }).format(new Date(date))
}

/**
 * "10/08/2026 14:35"
 *
 * Ghép tay từ `formatDate` và `formatTime` thay vì đưa cả hai vào một lần gọi
 * `Intl.DateTimeFormat`. Lý do: với locale `vi-VN`, gọi một lần cho ra
 * "14:35 10/08/2026" — giờ đứng trước ngày. Đó là thứ tự của chuẩn CLDR, nhưng
 * không phải thứ tự người Việt viết trong một dòng nhật ký hay một bảng dữ liệu.
 */
export function formatDateTime(date: Date | string | number): string {
  const value = new Date(date)
  return `${formatDate(value)} ${formatTime(value)}`
}

/** "14:35" */
export function formatTime(date: Date | string | number): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TZ,
  }).format(new Date(date))
}

/**
 * Khoảng cách thời gian dạng người nói: "3 giờ trước", "2 ngày trước".
 *
 * Nhận thêm tham số `now` để test cố định được thời điểm so sánh — không có
 * nó thì test sẽ hỏng vào lúc nửa đêm.
 */
export function formatRelative(date: Date | string | number, now: Date = new Date()): string {
  const then = new Date(date).getTime()
  const diffSeconds = Math.round((then - now.getTime()) / 1000)
  const abs = Math.abs(diffSeconds)

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]

  const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })
  for (const [unit, seconds] of units) {
    if (abs >= seconds) {
      return rtf.format(Math.round(diffSeconds / seconds), unit)
    }
  }
  return 'vừa xong'
}

/** "1.250.000 ₫" */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

/** "1.234" */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value)
}

/** "78%" — nhận đầu vào 0..1 */
export function formatPercent(ratio: number, digits = 0): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'percent',
    maximumFractionDigits: digits,
  }).format(ratio)
}

/** "1,2 MB" */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / Math.pow(1024, i)
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value)} ${units[i]}`
}

/**
 * Chuyển giá trị `datetime-local` của input HTML thành Date.
 * Input trả về chuỗi kiểu "2026-08-10T14:35" không kèm timezone.
 */
export function parseLocalDateTime(value: string): Date {
  return new Date(value)
}

/** Ngược lại: Date -> chuỗi hợp lệ cho input[type=datetime-local]. */
export function toLocalDateTimeValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

/** Che số điện thoại khi hiển thị công khai: "0912345678" -> "0912***678". */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7) return '***'
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`
}

/** Che email: "duc.tran@gmail.com" -> "du***@gmail.com". */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return ''
  const [local, domain] = email.split('@')
  if (!domain || !local) return '***'
  return `${local.slice(0, 2)}***@${domain}`
}

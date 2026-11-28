/**
 * tests/format.test.ts — test cho lớp định dạng hiển thị.
 *
 * Nhóm hàm này trông vô hại nhất trong dự án và lại là nhóm gây ra loại lỗi
 * khó chịu nhất: **hydration mismatch**. Server render "10/08/2026", trình
 * duyệt render "8/10/2026", React thấy hai chuỗi khác nhau và ném cảnh báo đỏ
 * lên console.
 *
 * Nguyên nhân luôn là một trong hai: không truyền locale, hoặc không truyền
 * timezone. `tests/setup.ts` cố định `TZ=Asia/Ho_Chi_Minh` để test chạy giống
 * nhau trên mọi máy, nhưng bản thân các hàm cũng phải tự truyền tường minh —
 * và đó là thứ file này kiểm.
 */

import { describe, expect, it } from 'vitest'
import {
  formatBytes,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelative,
  formatTime,
  maskEmail,
  maskPhone,
  parseLocalDateTime,
  toLocalDateTimeValue,
} from '@/lib/format'

/** 10/08/2026 lúc 14:35 giờ Việt Nam. */
const SAMPLE = new Date('2026-08-10T14:35:00+07:00')

describe('định dạng ngày giờ theo cách người Việt đọc', () => {
  it('ngày viết theo thứ tự ngày/tháng/năm', () => {
    expect(formatDate(SAMPLE)).toBe('10/08/2026')
  })

  it('giờ dùng đồng hồ 24 tiếng, không có AM/PM', () => {
    expect(formatTime(SAMPLE)).toBe('14:35')
  })

  it('ngày giờ đầy đủ đặt ngày trước giờ, đúng cách người Việt viết', () => {
    expect(formatDateTime(SAMPLE)).toBe('10/08/2026 14:35')
  })

  it('cho cùng kết quả dù nhận Date, chuỗi ISO hay số mili giây', () => {
    expect(formatDate(SAMPLE)).toBe(formatDate(SAMPLE.toISOString()))
    expect(formatDate(SAMPLE)).toBe(formatDate(SAMPLE.getTime()))
  })

  it('quy về múi giờ Việt Nam, không theo múi giờ của máy chạy', () => {
    // 23:30 giờ UTC ngày 09/08 là 06:30 sáng ngày 10/08 ở Việt Nam.
    expect(formatDate('2026-08-09T23:30:00Z')).toBe('10/08/2026')
  })
})

describe('formatRelative', () => {
  const now = new Date('2026-08-10T12:00:00+07:00')

  it('nói "vừa xong" với khoảng cách dưới một phút', () => {
    expect(formatRelative(new Date(now.getTime() - 20_000), now)).toBe('vừa xong')
  })

  it('đếm theo phút, giờ, ngày và tuần', () => {
    expect(formatRelative(new Date(now.getTime() - 5 * 60_000), now)).toMatch(/phút/)
    expect(formatRelative(new Date(now.getTime() - 3 * 3_600_000), now)).toMatch(/giờ/)
    // `numeric: 'auto'` cho ra "Hôm kia" thay vì "2 ngày trước" — đúng cách nói,
    // và là lý do dùng Intl.RelativeTimeFormat thay vì tự trừ rồi nối chuỗi.
    expect(formatRelative(new Date(now.getTime() - 2 * 86_400_000), now)).toMatch(/ngày|[Hh]ôm/)
    expect(formatRelative(new Date(now.getTime() - 10 * 86_400_000), now)).toMatch(/tuần/)
  })

  it('nhận tham số `now` để test không đổi kết quả theo thời điểm chạy', () => {
    const a = formatRelative(new Date(now.getTime() - 3_600_000), now)
    const b = formatRelative(new Date(now.getTime() - 3_600_000), now)
    expect(a).toBe(b)
  })
})

describe('định dạng số', () => {
  it('dùng dấu chấm ngăn nghìn theo quy ước Việt Nam', () => {
    expect(formatNumber(1234567)).toBe('1.234.567')
  })

  it('tiền tệ hiện ký hiệu đồng và không có phần thập phân', () => {
    const result = formatCurrency(1250000)
    expect(result).toContain('1.250.000')
    expect(result).not.toContain(',00')
  })

  it('phần trăm nhận đầu vào 0..1', () => {
    expect(formatPercent(0.78)).toBe('78%')
    expect(formatPercent(0.4235, 1)).toMatch(/42,4|42\.4/)
  })

  it('dung lượng file đổi đơn vị đúng ngưỡng', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1024)).toBe('1 KB')
    expect(formatBytes(1_258_291)).toMatch(/MB$/)
  })
})

describe('che thông tin liên hệ', () => {
  it('giữ bốn số đầu và ba số cuối của số điện thoại', () => {
    expect(maskPhone('0912345678')).toBe('0912***678')
  })

  it('bỏ ký tự không phải số trước khi che', () => {
    expect(maskPhone('091 234 5678')).toBe('0912***678')
  })

  it('trả về chuỗi rỗng khi không có số, thay vì "undefined"', () => {
    expect(maskPhone(null)).toBe('')
    expect(maskPhone(undefined)).toBe('')
  })

  it('không để lộ toàn bộ số dù đầu vào quá ngắn', () => {
    expect(maskPhone('0912')).toBe('***')
  })

  it('email chỉ giữ hai ký tự đầu và giữ nguyên tên miền', () => {
    expect(maskEmail('duc.tran@gmail.com')).toBe('du***@gmail.com')
  })

  it('email dị dạng không làm hàm nổ', () => {
    expect(maskEmail('khong-phai-email')).toBe('***')
    expect(maskEmail(null)).toBe('')
  })
})

describe('chuyển đổi cho input datetime-local', () => {
  it('đi một vòng ra chuỗi rồi về Date mà không lệch phút', () => {
    const value = toLocalDateTimeValue(SAMPLE)
    expect(value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)

    const back = parseLocalDateTime(value)
    expect(back.getFullYear()).toBe(SAMPLE.getFullYear())
    expect(back.getHours()).toBe(SAMPLE.getHours())
    expect(back.getMinutes()).toBe(SAMPLE.getMinutes())
  })

  it('thêm số 0 ở đầu cho tháng, ngày, giờ và phút một chữ số', () => {
    const value = toLocalDateTimeValue(new Date(2026, 0, 5, 7, 9))
    expect(value).toBe('2026-01-05T07:09')
  })
})

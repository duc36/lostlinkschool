/**
 * tests/validation.test.ts — test cho lớp kiểm dữ liệu đầu vào.
 *
 * Đây là lớp phòng thủ đầu tiên của server. Mọi thứ đi qua được nó sẽ được
 * phần còn lại của hệ thống coi là đúng, nên một lỗ hổng ở đây lan ra khắp nơi.
 *
 * Test ở đây cố ý gồm cả **đầu vào ác ý**, không chỉ đầu vào sai vô tình:
 * chuỗi quá dài, ngày ở tương lai, email dị dạng, và mảng ảnh vượt giới hạn.
 */

import { describe, expect, it } from 'vitest'
import {
  claimSchema,
  classNameSchema,
  formDataToObject,
  handoverSchema,
  itemFilterSchema,
  itemSchema,
  locationSchema,
  occurredAtSchema,
  phoneSchema,
  signUpSchema,
  surveySchema,
  zodFieldErrors,
} from '@/lib/validation'

const HOUR = 3_600_000

/** Bộ dữ liệu hợp lệ tối thiểu cho một tin báo mất. */
function lostInput(overrides: Record<string, unknown> = {}) {
  return {
    kind: 'LOST',
    title: 'Máy tính Casio FX-580VN X',
    description: 'Máy màu đen, mặt sau có dán sticker ghi 12A1, góc phải bị xước.',
    category: 'CALCULATOR',
    locationId: 'loc-a203',
    occurredAt: new Date(Date.now() - 2 * HOUR),
    contactName: 'Trần Minh Đức',
    imageUrls: [],
    ...overrides,
  }
}

describe('phoneSchema', () => {
  it('nhận số 10 chữ số bắt đầu bằng 0', () => {
    expect(phoneSchema.parse('0912345678')).toBe('0912345678')
  })

  it('bỏ khoảng trắng, dấu chấm và dấu gạch trước khi kiểm', () => {
    expect(phoneSchema.parse('091 234 56.78')).toBe('0912345678')
    expect(phoneSchema.parse('091-234-5678')).toBe('0912345678')
  })

  it('từ chối số sai độ dài hoặc sai đầu số', () => {
    expect(phoneSchema.safeParse('123456789').success).toBe(false)
    expect(phoneSchema.safeParse('09123456789').success).toBe(false)
  })

  it('cho phép chuỗi rỗng, vì số điện thoại không bắt buộc', () => {
    expect(phoneSchema.safeParse('').success).toBe(true)
  })
})

describe('classNameSchema', () => {
  it('nhận các dạng tên lớp phổ thông Việt Nam', () => {
    for (const name of ['12A1', '10B2', '11C3', '6/3', '9A']) {
      expect(classNameSchema.safeParse(name).success).toBe(true)
    }
  })

  it('từ chối chuỗi không phải tên lớp', () => {
    for (const name of ['lop 12', '13A1', 'A1', '']) {
      expect(classNameSchema.safeParse(name).success).toBe(false)
    }
  })
})

describe('occurredAtSchema', () => {
  it('nhận Date và nhận cả chuỗi từ input datetime-local', () => {
    const asDate = occurredAtSchema.parse(new Date(Date.now() - HOUR))
    expect(asDate).toBeInstanceOf(Date)

    const asString = occurredAtSchema.parse('2026-08-20T14:30')
    expect(asString).toBeInstanceOf(Date)
  })

  it('từ chối thời điểm ở tương lai', () => {
    const result = occurredAtSchema.safeParse(new Date(Date.now() + 24 * HOUR))
    expect(result.success).toBe(false)
  })

  it('từ chối thời điểm quá xa trong quá khứ', () => {
    const fourYearsAgo = new Date(Date.now() - 4 * 365 * 24 * HOUR)
    expect(occurredAtSchema.safeParse(fourYearsAgo).success).toBe(false)
  })

  it('từ chối chuỗi không phải ngày giờ', () => {
    expect(occurredAtSchema.safeParse('hôm qua').success).toBe(false)
  })
})

describe('itemSchema — union phân biệt theo kind', () => {
  it('nhận một tin báo mất hợp lệ', () => {
    const result = itemSchema.safeParse(lostInput())
    expect(result.success).toBe(true)
  })

  it('nhận một tin nhặt được kèm trạng thái lưu giữ', () => {
    const result = itemSchema.safeParse({
      ...lostInput({ kind: 'FOUND' }),
      storageState: 'AT_OFFICE',
      holderName: 'Nguyễn Thị Hà My',
    })
    expect(result.success).toBe(true)
  })

  it('từ chối tiêu đề quá ngắn', () => {
    const result = itemSchema.safeParse(lostInput({ title: 'ab' }))
    expect(result.success).toBe(false)
    expect(zodFieldErrors(result.error!).title).toMatch(/ít nhất 3 ký tự/)
  })

  it('từ chối mô tả quá ngắn', () => {
    const result = itemSchema.safeParse(lostInput({ description: 'mất rồi' }))
    expect(result.success).toBe(false)
    expect(zodFieldErrors(result.error!).description).toBeDefined()
  })

  it('từ chối khi bỏ trống vị trí', () => {
    const result = itemSchema.safeParse(lostInput({ locationId: '' }))
    expect(result.success).toBe(false)
    expect(zodFieldErrors(result.error!).locationId).toMatch(/Chọn nơi/)
  })

  it('từ chối tiêu đề dài quá 120 ký tự', () => {
    const result = itemSchema.safeParse(lostInput({ title: 'a'.repeat(200) }))
    expect(result.success).toBe(false)
  })

  it('từ chối quá 5 ảnh', () => {
    const urls = Array.from({ length: 6 }, (_, i) => `https://example.com/${i}.webp`)
    const result = itemSchema.safeParse(lostInput({ imageUrls: urls }))
    expect(result.success).toBe(false)
  })

  it('từ chối URL ảnh dùng giao thức nguy hiểm', () => {
    // `z.string().url()` sẽ cho những chuỗi này đi lọt vì chúng đúng cú pháp
    // URL. Đó là lý do dự án dùng một schema riêng, chỉ nhận https và đường dẫn
    // nội bộ dưới /uploads/.
    for (const bad of ['javascript:alert(1)', 'data:text/html,<script>', 'http://x.test/a.png']) {
      expect(itemSchema.safeParse(lostInput({ imageUrls: [bad] })).success).toBe(false)
    }
  })

  it('nhận đường dẫn nội bộ và URL https', () => {
    for (const good of ['/uploads/2026-08-abc.webp', 'https://cdn.example.com/a.webp']) {
      expect(itemSchema.safeParse(lostInput({ imageUrls: [good] })).success).toBe(true)
    }
  })

  it('chặn đường dẫn nội bộ có ".." để không thoát ra khỏi thư mục uploads', () => {
    expect(itemSchema.safeParse(lostInput({ imageUrls: ['/uploads/../../.env'] })).success).toBe(
      false,
    )
  })

  it('suy ra đúng type: kind là union chữ, không phải string', () => {
    const parsed = itemSchema.parse(lostInput())
    // Dòng dưới chỉ biên dịch được khi `kind` là 'LOST' | 'FOUND'.
    const kind: 'LOST' | 'FOUND' = parsed.kind
    expect(kind).toBe('LOST')
  })
})

describe('itemFilterSchema', () => {
  it('điền giá trị mặc định khi không có tham số nào', () => {
    const parsed = itemFilterSchema.parse({})
    expect(parsed.sort).toBe('newest')
    expect(parsed.take).toBe(18)
  })

  it('ép chuỗi từ URL thành số', () => {
    const parsed = itemFilterSchema.parse({ take: '24' })
    expect(parsed.take).toBe(24)
  })

  it('chặn take quá lớn để không ai kéo cả database về bằng một request', () => {
    expect(itemFilterSchema.safeParse({ take: '10000' }).success).toBe(false)
  })

  it('bỏ qua tham số lạ thay vì nổ', () => {
    const parsed = itemFilterSchema.parse({ q: 'bình', khong_biet_la_gi: 'x' })
    expect(parsed.q).toBe('bình')
  })
})

describe('claimSchema', () => {
  it('bắt buộc phải có ít nhất một câu trả lời xác minh', () => {
    const result = claimSchema.safeParse({ itemId: 'x', answers: [], evidenceUrls: [] })
    expect(result.success).toBe(false)
  })

  it('từ chối câu trả lời rỗng', () => {
    const result = claimSchema.safeParse({
      itemId: 'x',
      answers: [{ question: 'Món đồ có màu gì?', answer: '   ' }],
      evidenceUrls: [],
    })
    expect(result.success).toBe(false)
  })

  it('nhận yêu cầu hợp lệ', () => {
    const result = claimSchema.safeParse({
      itemId: 'x',
      answers: [{ question: 'Món đồ có màu gì?', answer: 'Xanh dương, có sticker con mèo.' }],
      evidenceUrls: [],
    })
    expect(result.success).toBe(true)
  })
})

describe('handoverSchema', () => {
  it('chỉ nhận đúng sáu chữ số', () => {
    expect(handoverSchema.safeParse({ claimId: 'x', code: '123456' }).success).toBe(true)
    expect(handoverSchema.safeParse({ claimId: 'x', code: '12345' }).success).toBe(false)
    expect(handoverSchema.safeParse({ claimId: 'x', code: '12345a' }).success).toBe(false)
  })
})

describe('signUpSchema', () => {
  it('bắt hai mật khẩu phải giống nhau', () => {
    const result = signUpSchema.safeParse({
      name: 'Trần Minh Đức',
      email: 'duc@lostlink.school',
      password: 'matkhau123',
      confirmPassword: 'matkhau124',
    })
    expect(result.success).toBe(false)
    expect(zodFieldErrors(result.error!).confirmPassword).toMatch(/không giống nhau/)
  })

  it('bắt mật khẩu có cả chữ thường lẫn chữ số', () => {
    const base = { name: 'Trần Minh Đức', email: 'duc@lostlink.school' }
    expect(
      signUpSchema.safeParse({ ...base, password: 'matkhaudai', confirmPassword: 'matkhaudai' })
        .success,
    ).toBe(false)
    expect(
      signUpSchema.safeParse({ ...base, password: '1234567890', confirmPassword: '1234567890' })
        .success,
    ).toBe(false)
  })

  it('thường hoá email để hai cách viết hoa không thành hai tài khoản', () => {
    const parsed = signUpSchema.parse({
      name: 'Trần Minh Đức',
      email: 'DUC@Lostlink.School',
      password: 'matkhau123',
      confirmPassword: 'matkhau123',
    })
    expect(parsed.email).toBe('duc@lostlink.school')
  })
})

describe('locationSchema', () => {
  it('viết hoa mã vị trí để "a203" và "A203" là một', () => {
    const parsed = locationSchema.parse({ code: 'a203', name: 'Phòng A203' })
    expect(parsed.code).toBe('A203')
  })

  it('chặn toạ độ bản đồ nằm ngoài khoảng 0–100', () => {
    expect(locationSchema.safeParse({ code: 'A', name: 'Phòng A', mapX: 140 }).success).toBe(false)
  })
})

describe('surveySchema', () => {
  it('nhận phiếu hợp lệ và ép số từ chuỗi', () => {
    const parsed = surveySchema.parse({
      respondentClass: '12A1',
      grade: '12',
      lostCount: '3',
      recoveredCount: '1',
      lostCategories: ['CALCULATOR'],
      lostLocations: ['CT'],
    })
    expect(parsed.grade).toBe(12)
    expect(parsed.lostCount).toBe(3)
  })

  it('chặn số lượng phi lý', () => {
    expect(
      surveySchema.safeParse({
        respondentClass: '12A1',
        grade: '12',
        lostCount: '9999',
        recoveredCount: '0',
      }).success,
    ).toBe(false)
  })
})

describe('formDataToObject', () => {
  it('đọc FormData thành object phẳng', () => {
    const formData = new FormData()
    formData.set('title', 'Bình nước')
    formData.set('kind', 'LOST')
    expect(formDataToObject(formData)).toEqual({ title: 'Bình nước', kind: 'LOST' })
  })

  it('gộp các field trùng tên thành mảng', () => {
    const formData = new FormData()
    formData.append('answer[]', 'một')
    formData.append('answer[]', 'hai')
    expect(formDataToObject(formData).answer).toEqual(['một', 'hai'])
  })

  it('bỏ qua File, vì file được xử lý ở một đường riêng', () => {
    const formData = new FormData()
    formData.set('title', 'Bình nước')
    formData.set('images', new File(['x'], 'a.png', { type: 'image/png' }))
    expect(formDataToObject(formData)).toEqual({ title: 'Bình nước' })
  })
})

describe('zodFieldErrors', () => {
  it('biến lỗi Zod thành map field -> thông báo, giữ lỗi đầu tiên của mỗi field', () => {
    const result = itemSchema.safeParse(lostInput({ title: 'a', description: 'b' }))
    const errors = zodFieldErrors(result.error!)
    expect(Object.keys(errors)).toContain('title')
    expect(Object.keys(errors)).toContain('description')
    expect(typeof errors.title).toBe('string')
  })
})

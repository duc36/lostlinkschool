/**
 * tests/score.test.ts — test cho bộ chấm điểm ghép nối.
 *
 * `scoreMatch` là hàm thuần, nên test nó không cần database, không cần server,
 * và chạy trong vài mili giây. Đây chính là phần thưởng của việc tách nó ra
 * khỏi tầng truy vấn ngay từ đầu.
 *
 * Chiến lược test ở đây không phải là kiểm tra con số cụ thể — con số sẽ đổi
 * mỗi lần chỉnh trọng số, và một bộ test bám vào con số sẽ đỏ mỗi lần tinh
 * chỉnh. Thay vào đó ta kiểm tra **quan hệ**: cặp đúng phải cao hơn cặp sai,
 * thiếu dữ liệu phải bị loại khỏi phép tính chứ không bị tính 0, và hai chốt
 * chặn cứng phải hoạt động.
 */

import { describe, expect, it } from 'vitest'
import { scoreMatch, scoreLabel, itemKeywords, type ScorableItem } from '@/server/matching/score'

const HOURS = 3_600_000

function makeItem(overrides: Partial<ScorableItem> = {}): ScorableItem {
  return {
    id: 'x',
    title: 'Bình nước màu xanh',
    description: 'Bình nước màu xanh dương, có dán sticker hình con mèo.',
    distinguishingMarks: null,
    category: 'BOTTLE',
    colorTag: 'BLUE',
    brand: null,
    occurredAt: new Date('2026-08-20T12:00:00+07:00'),
    keywords: undefined,
    location: { id: 'loc-canteen', building: 'C', floor: 1, mapX: 68, mapY: 52 },
    ...overrides,
  }
}

describe('scoreMatch — cặp thật sự khớp', () => {
  it('cho điểm cao khi mọi thành phần đều khớp', () => {
    const lost = makeItem()
    const found = makeItem({
      id: 'y',
      title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
      description:
        'Thấy một bình giữ nhiệt màu xanh để trên bàn căn tin, trên bình có sticker con mèo.',
      occurredAt: new Date('2026-08-20T16:00:00+07:00'),
    })

    const result = scoreMatch(lost, found)
    expect(result.score).toBeGreaterThan(0.7)
    expect(result.highlights.length).toBeGreaterThan(0)
  })

  it('nhận ra hai cách gọi khác nhau của cùng một vật nhờ synonym', () => {
    const lost = makeItem({ title: 'Bình nước', description: 'Bình nước màu xanh của em.' })
    const found = makeItem({
      id: 'y',
      title: 'Bình giữ nhiệt',
      description: 'Nhặt được bình giữ nhiệt màu xanh dương.',
      occurredAt: new Date('2026-08-20T15:00:00+07:00'),
    })

    const keyword = scoreMatch(lost, found).components.find((c) => c.key === 'keyword')!
    expect(keyword.raw).toBeGreaterThan(0.3)
  })
})

describe('scoreMatch — cặp không liên quan', () => {
  it('cho điểm thấp khi khác loại đồ và mô tả không trùng gì', () => {
    const lost = makeItem()
    const found = makeItem({
      id: 'y',
      title: 'Sách giáo khoa Vật lý 12',
      description: 'Nhặt được quyển sách giáo khoa Vật lý lớp 12 ở thư viện.',
      category: 'BOOK',
      colorTag: 'WHITE',
      location: { id: 'loc-library', building: 'C', floor: 1, mapX: 42, mapY: 46 },
    })

    expect(scoreMatch(lost, found).score).toBeLessThan(0.42)
  })

  it('cặp đúng luôn được chấm cao hơn cặp sai', () => {
    const lost = makeItem()
    const right = makeItem({
      id: 'right',
      title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
      occurredAt: new Date('2026-08-20T16:00:00+07:00'),
    })
    const wrong = makeItem({
      id: 'wrong',
      title: 'Áo khoác đen',
      description: 'Áo khoác đồng phục màu đen bỏ quên ở thư viện.',
      category: 'CLOTHING',
      colorTag: 'BLACK',
    })

    expect(scoreMatch(lost, right).score).toBeGreaterThan(scoreMatch(lost, wrong).score)
  })
})

describe('chuẩn hoá lại trọng số khi thiếu dữ liệu', () => {
  it('loại thành phần không chấm được thay vì tính nó là 0 điểm', () => {
    const lost = makeItem({ brand: null })
    const found = makeItem({ id: 'y', brand: null })

    const result = scoreMatch(lost, found)
    const brand = result.components.find((c) => c.key === 'brand')!

    expect(brand.applicable).toBe(false)
    expect(brand.weight).toBe(0)

    // Tổng trọng số của các thành phần còn lại phải bằng 1 (sai số làm tròn).
    const totalWeight = result.components.reduce((sum, c) => sum + c.weight, 0)
    expect(totalWeight).toBeCloseTo(1, 2)
  })

  it('tin viết sơ sài không bị phạt hai lần', () => {
    const rich = makeItem({ id: 'a', brand: 'Lock&Lock' })
    const found = makeItem({
      id: 'y',
      title: 'Bình giữ nhiệt xanh dương',
      brand: 'Lock&Lock',
      occurredAt: new Date('2026-08-20T15:00:00+07:00'),
    })
    const poor = makeItem({ id: 'b', brand: null, colorTag: null })
    const foundPoor = { ...found, brand: null, colorTag: null }

    // Cả hai đều là cặp khớp; bản thiếu dữ liệu không được thấp hơn quá nhiều.
    const richScore = scoreMatch(rich, found).score
    const poorScore = scoreMatch(poor, foundPoor).score
    expect(poorScore).toBeGreaterThan(richScore * 0.6)
  })
})

describe('chốt chặn cứng', () => {
  it('cắt điểm khi khác hẳn loại đồ và mô tả cũng không trùng gì', () => {
    const lost = makeItem({ location: { id: 'same', building: 'C', floor: 1 } })
    const found = makeItem({
      id: 'y',
      title: 'Chìa khoá xe đạp điện',
      description: 'Chùm chìa khoá có móc hình gấu nâu.',
      category: 'KEY',
      colorTag: 'BROWN',
      location: { id: 'same', building: 'C', floor: 1 },
      occurredAt: new Date('2026-08-20T13:00:00+07:00'),
    })

    // Cùng vị trí, cùng thời điểm — nhưng vẫn phải bị chặn.
    expect(scoreMatch(lost, found).score).toBeLessThan(0.42)
  })

  it('cắt điểm khi tin nhặt được ghi thời điểm sớm hơn tin mất quá lâu', () => {
    const lost = makeItem({ occurredAt: new Date('2026-08-20T12:00:00+07:00') })
    const foundEarlier = makeItem({
      id: 'y',
      title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
      occurredAt: new Date('2026-08-15T12:00:00+07:00'),
    })
    const foundLater = makeItem({
      id: 'z',
      title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
      occurredAt: new Date('2026-08-20T16:00:00+07:00'),
    })

    expect(scoreMatch(lost, foundEarlier).score).toBeLessThan(
      scoreMatch(lost, foundLater).score * 0.6,
    )
  })
})

describe('thành phần thời gian', () => {
  it('cho điểm cao nhất khi nhặt được ngay trong vài giờ', () => {
    const lost = makeItem()
    const found = makeItem({ id: 'y', occurredAt: new Date(lost.occurredAt.getTime() + 3 * HOURS) })
    const time = scoreMatch(lost, found).components.find((c) => c.key === 'time')!
    expect(time.raw).toBe(1)
  })

  it('giảm dần theo khoảng cách thời gian', () => {
    const lost = makeItem()
    const scoreAt = (hours: number) =>
      scoreMatch(
        lost,
        makeItem({ id: 'y', occurredAt: new Date(lost.occurredAt.getTime() + hours * HOURS) }),
      ).components.find((c) => c.key === 'time')!.raw

    expect(scoreAt(3)).toBeGreaterThan(scoreAt(30))
    expect(scoreAt(30)).toBeGreaterThan(scoreAt(24 * 10))
    expect(scoreAt(24 * 10)).toBeGreaterThan(scoreAt(24 * 90))
  })
})

describe('thành phần vị trí', () => {
  it('cùng một phòng cho điểm tuyệt đối', () => {
    const lost = makeItem({ location: { id: 'a203', building: 'A', floor: 2 } })
    const found = makeItem({ id: 'y', location: { id: 'a203', building: 'A', floor: 2 } })
    const location = scoreMatch(lost, found).components.find((c) => c.key === 'location')!
    expect(location.raw).toBe(1)
  })

  it('cùng toà cùng tầng cao hơn cùng toà khác tầng', () => {
    const lost = makeItem({ location: { id: 'a201', building: 'A', floor: 2 } })
    const sameFloor = makeItem({ id: 'y', location: { id: 'a203', building: 'A', floor: 2 } })
    const otherFloor = makeItem({ id: 'z', location: { id: 'a103', building: 'A', floor: 1 } })

    const raw = (item: ScorableItem) =>
      scoreMatch(lost, item).components.find((c) => c.key === 'location')!.raw

    expect(raw(sameFloor)).toBeGreaterThan(raw(otherFloor))
  })

  it('không chấm được khi một bên thiếu vị trí', () => {
    const lost = makeItem({ location: null })
    const found = makeItem({ id: 'y' })
    const location = scoreMatch(lost, found).components.find((c) => c.key === 'location')!
    expect(location.applicable).toBe(false)
  })
})

describe('thành phần màu', () => {
  it('hai màu dễ nhìn nhầm được cho điểm một phần', () => {
    const lost = makeItem({ colorTag: 'BLUE' })
    const found = makeItem({ id: 'y', colorTag: 'PURPLE' })
    const color = scoreMatch(lost, found).components.find((c) => c.key === 'color')!
    expect(color.raw).toBeGreaterThan(0)
    expect(color.raw).toBeLessThan(1)
  })

  it('hai màu khác hẳn nhau không được điểm nào', () => {
    const lost = makeItem({ colorTag: 'BLUE' })
    const found = makeItem({ id: 'y', colorTag: 'YELLOW' })
    const color = scoreMatch(lost, found).components.find((c) => c.key === 'color')!
    expect(color.raw).toBe(0)
  })
})

describe('giá trị trả về luôn hợp lệ', () => {
  it('điểm luôn nằm trong khoảng 0 tới 1', () => {
    const cases: Array<[ScorableItem, ScorableItem]> = [
      [makeItem(), makeItem({ id: 'y' })],
      [
        makeItem({ colorTag: null, brand: null, location: null }),
        makeItem({ id: 'y', colorTag: null, brand: null, location: null }),
      ],
      [makeItem({ category: 'OTHER' }), makeItem({ id: 'y', category: 'OTHER' })],
    ]
    for (const [lost, found] of cases) {
      const { score } = scoreMatch(lost, found)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(1)
    }
  })

  it('mỗi thành phần đều kèm một câu giải thích bằng tiếng Việt', () => {
    const result = scoreMatch(makeItem(), makeItem({ id: 'y' }))
    for (const component of result.components) {
      expect(component.reason.length).toBeGreaterThan(5)
    }
  })
})

describe('scoreLabel', () => {
  it('gắn nhãn theo ba mức', () => {
    expect(scoreLabel(0.9).tone).toBe('high')
    expect(scoreLabel(0.6).tone).toBe('medium')
    expect(scoreLabel(0.45).tone).toBe('low')
  })
})

describe('itemKeywords', () => {
  it('dùng lại keywords đã lưu nếu có, thay vì tính lại', () => {
    const item = makeItem({ keywords: ['abc', 'xyz'] })
    expect([...itemKeywords(item)]).toEqual(['abc', 'xyz'])
  })

  it('tự tính từ mô tả khi chưa có keywords', () => {
    const item = makeItem({ keywords: undefined })
    expect(itemKeywords(item).size).toBeGreaterThan(0)
  })
})

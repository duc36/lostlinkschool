/**
 * tests/text-vi.test.ts — test cho bộ xử lý tiếng Việt.
 *
 * Đây là file test quan trọng nhất của dự án, vì `text-vi.ts` là chỗ mà một
 * thay đổi nhỏ (thêm một từ vào bảng stopword) có thể làm hỏng ghép nối của
 * hàng trăm tin mà không ai nhận ra ngay.
 *
 * Cách viết test ở đây: mỗi `it` mô tả **một hành vi**, và tên của nó đọc lên
 * thành một câu tiếng Việt hoàn chỉnh. Khi test đỏ, người đọc biết ngay cái gì
 * hỏng mà không cần mở file ra xem.
 */

import { describe, expect, it } from 'vitest'
import {
  coverage,
  deaccent,
  expandTokens,
  fuzzyCoverage,
  isFuzzyEqual,
  jaccard,
  keywordList,
  keywordSet,
  levenshtein,
  normalize,
  slugify,
  stripPunctuation,
  toSearchText,
  tokenize,
  truncate,
} from '@/lib/text-vi'

describe('deaccent — bỏ dấu tiếng Việt', () => {
  it('bỏ hết dấu thanh và dấu mũ', () => {
    expect(deaccent('Bình giữ nhiệt')).toBe('binh giu nhiet')
    expect(deaccent('Máy tính Casio')).toBe('may tinh casio')
    expect(deaccent('Áo khoác đồng phục')).toBe('ao khoac dong phuc')
  })

  it('xử lý được chữ đ, thứ mà cách dùng NFD không làm được', () => {
    expect(deaccent('đỏ')).toBe('do')
    expect(deaccent('Đức')).toBe('duc')
    expect(deaccent('đường')).toBe('duong')
  })

  it('giữ nguyên chữ và số không dấu', () => {
    expect(deaccent('FX-580VN X')).toBe('fx-580vn x')
    expect(deaccent('12A1')).toBe('12a1')
  })

  it('không đổi kết quả khi chuỗi đã ở dạng tổ hợp khác (NFD)', () => {
    const nfc = 'bình'
    const nfd = 'bình'.normalize('NFD')
    expect(deaccent(nfc)).toBe(deaccent(nfd))
  })
})

describe('normalize và stripPunctuation', () => {
  it('thường hoá và cắt khoảng trắng thừa', () => {
    expect(normalize('  Bình Nước  ')).toBe('bình nước')
  })

  it('bỏ dấu câu và gộp khoảng trắng', () => {
    expect(stripPunctuation('máy tính, casio!! (FX-580)')).toBe('máy tính casio FX 580')
  })
})

describe('toSearchText — giá trị lưu vào cột searchText', () => {
  it('gộp cả bỏ dấu lẫn bỏ dấu câu', () => {
    expect(toSearchText('Bình giữ nhiệt "Lock&Lock" — màu xanh!')).toBe(
      'binh giu nhiet lock lock mau xanh',
    )
  })

  it('cho ra cùng kết quả với hai cách viết khác nhau của cùng một món', () => {
    expect(toSearchText('Máy tính CASIO')).toBe(toSearchText('may tinh casio'))
  })
})

describe('tokenize — cắt token và bỏ stopword', () => {
  it('bỏ những từ xuất hiện ở gần như mọi mô tả', () => {
    const tokens = tokenize('em bị mất một cái bình nước của em')
    expect(tokens).not.toContain('em')
    expect(tokens).not.toContain('cai')
    expect(tokens).not.toContain('mot')
    expect(tokens).toContain('binh')
    expect(tokens).toContain('nuoc')
  })

  it('bỏ token ngắn hơn hai ký tự', () => {
    expect(tokenize('a b binh')).toEqual(['binh'])
  })

  it('giữ lại từ mang nghĩa dù nó rất phổ biến', () => {
    // "nuoc" là từ hay gặp, nhưng bỏ nó đi thì "bình nước" mất một nửa tín hiệu.
    expect(tokenize('bình nước')).toContain('nuoc')
  })
})

describe('expandTokens — mở rộng bằng synonym', () => {
  it('nối được hai cách gọi khác nhau của cùng một vật', () => {
    const lost = expandTokens(tokenize('bình nước màu xanh'))
    const found = expandTokens(tokenize('bình giữ nhiệt xanh dương'))
    // Sau khi mở rộng, hai tập phải giao nhau.
    const shared = [...lost].filter((token) => found.has(token))
    expect(shared.length).toBeGreaterThan(0)
  })

  it('ghép bigram trước khi tra bảng synonym', () => {
    const tokens = expandTokens(['may', 'tinh'])
    expect(tokens.has('may tinh')).toBe(true)
    expect(tokens.has('casio')).toBe(true)
  })

  it('nhận ra tên hãng là đồng nghĩa với loại đồ', () => {
    const set = keywordSet('máy tính Casio FX-580VN X')
    expect(set.has('casio')).toBe(true)
    expect(set.has('may tinh')).toBe(true)
  })
})

describe('keywordList — giá trị lưu vào cột keywords', () => {
  it('không vượt quá giới hạn để row không phình vô hạn', () => {
    const long = Array.from({ length: 200 }, (_, i) => `tu${i}`).join(' ')
    expect(keywordList(long).length).toBeLessThanOrEqual(64)
  })

  it('trả về mảng không trùng lặp', () => {
    const list = keywordList('bình bình bình nước nước')
    expect(new Set(list).size).toBe(list.length)
  })
})

describe('jaccard và coverage — hai cách đo độ giống nhau', () => {
  it('jaccard bằng 1 khi hai tập trùng khít', () => {
    const a = new Set(['binh', 'nuoc'])
    expect(jaccard(a, new Set(['binh', 'nuoc']))).toBe(1)
  })

  it('jaccard bằng 0 khi không có phần tử chung', () => {
    expect(jaccard(new Set(['binh']), new Set(['sach']))).toBe(0)
  })

  it('coverage không phạt bên mô tả dài hơn, còn jaccard thì có', () => {
    const short = new Set(['binh', 'nuoc'])
    const long = new Set(['binh', 'nuoc', 'giu', 'nhiet', 'sticker', 'meo', 'xanh'])
    expect(coverage(short, long)).toBe(1)
    expect(jaccard(short, long)).toBeLessThan(1)
  })

  it('trả về 0 khi một bên rỗng, thay vì chia cho 0', () => {
    expect(coverage(new Set(), new Set(['a']))).toBe(0)
    expect(jaccard(new Set(), new Set(['a']))).toBe(0)
  })
})

describe('levenshtein — khoảng cách sửa chuỗi', () => {
  it('bằng 0 với hai chuỗi giống hệt', () => {
    expect(levenshtein('casio', 'casio')).toBe(0)
  })

  it('đếm đúng số phép sửa', () => {
    expect(levenshtein('casio', 'casiio')).toBe(1)
    expect(levenshtein('binh', 'bing')).toBe(1)
  })

  it('dừng sớm khi vượt ngưỡng thay vì tính hết', () => {
    // Hai chuỗi khác hẳn nhau: hàm trả về maxDistance + 1 chứ không trả số thật.
    expect(levenshtein('binh nuoc', 'sach giao khoa', 2)).toBe(3)
  })
})

describe('isFuzzyEqual — tha cho lỗi gõ', () => {
  it('chấp nhận sai một ký tự ở từ ngắn', () => {
    expect(isFuzzyEqual('casio', 'casiio')).toBe(true)
  })

  it('không chấp nhận với từ quá ngắn, vì dễ nhầm sang từ khác hẳn', () => {
    expect(isFuzzyEqual('do', 'da')).toBe(false)
  })

  it('không coi hai từ khác hẳn là giống nhau', () => {
    expect(isFuzzyEqual('binh', 'sach')).toBe(false)
  })
})

describe('fuzzyCoverage', () => {
  it('cho điểm một phần khi token chỉ gần giống', () => {
    const needle = new Set(['casio'])
    const haystack = new Set(['casiio'])
    const score = fuzzyCoverage(needle, haystack)
    expect(score).toBeGreaterThan(0)
    expect(score).toBeLessThan(1)
  })

  it('cho điểm đầy đủ khi trùng chính xác', () => {
    expect(fuzzyCoverage(new Set(['casio']), new Set(['casio']))).toBe(1)
  })
})

describe('truncate và slugify', () => {
  it('cắt ở ranh giới từ, không cắt giữa chữ', () => {
    const result = truncate('bình giữ nhiệt màu xanh dương có sticker con mèo', 20)
    expect(result.endsWith('…')).toBe(true)
    expect(result.length).toBeLessThanOrEqual(21)
  })

  it('giữ nguyên chuỗi ngắn hơn giới hạn', () => {
    expect(truncate('bình nước', 50)).toBe('bình nước')
  })

  it('slugify cho ra chuỗi dùng được trong URL', () => {
    expect(slugify('Bình giữ nhiệt màu xanh')).toBe('binh-giu-nhiet-mau-xanh')
  })
})

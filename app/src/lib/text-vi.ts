/**
 * src/lib/text-vi.ts
 *
 * Xử lý text tiếng Việt cho matching engine.
 *
 * Bài toán: người mất viết "bình nước màu xanh", người nhặt viết
 * "Bình giữ nhiệt xanh dương có sticker con mèo". Hai câu này phải
 * nhận ra nhau. Muốn vậy cần bốn bước:
 *
 *   1. normalize  — về NFC, thường hoá, bỏ dấu câu, gộp khoảng trắng
 *   2. deaccent   — bỏ dấu thanh và dấu mũ ("xanh" == "xanh", "cặp" == "cap")
 *   3. tokenize   — cắt thành token, bỏ stopword
 *   4. expand     — mở rộng bằng synonym ("bình giữ nhiệt" -> "binh nuoc")
 *
 * Toàn bộ file này là hàm thuần: không đọc database, không gọi mạng.
 * Nhờ vậy nó test được bằng Vitest mà không cần dựng gì cả.
 */

/** Bảng thay thế ký tự tiếng Việt -> ASCII. Nhanh hơn regex Unicode nhiều lần. */
const VN_CHAR_MAP: Record<string, string> = {
  à: 'a',
  á: 'a',
  ạ: 'a',
  ả: 'a',
  ã: 'a',
  â: 'a',
  ầ: 'a',
  ấ: 'a',
  ậ: 'a',
  ẩ: 'a',
  ẫ: 'a',
  ă: 'a',
  ằ: 'a',
  ắ: 'a',
  ặ: 'a',
  ẳ: 'a',
  ẵ: 'a',
  è: 'e',
  é: 'e',
  ẹ: 'e',
  ẻ: 'e',
  ẽ: 'e',
  ê: 'e',
  ề: 'e',
  ế: 'e',
  ệ: 'e',
  ể: 'e',
  ễ: 'e',
  ì: 'i',
  í: 'i',
  ị: 'i',
  ỉ: 'i',
  ĩ: 'i',
  ò: 'o',
  ó: 'o',
  ọ: 'o',
  ỏ: 'o',
  õ: 'o',
  ô: 'o',
  ồ: 'o',
  ố: 'o',
  ộ: 'o',
  ổ: 'o',
  ỗ: 'o',
  ơ: 'o',
  ờ: 'o',
  ớ: 'o',
  ợ: 'o',
  ở: 'o',
  ỡ: 'o',
  ù: 'u',
  ú: 'u',
  ụ: 'u',
  ủ: 'u',
  ũ: 'u',
  ư: 'u',
  ừ: 'u',
  ứ: 'u',
  ự: 'u',
  ử: 'u',
  ữ: 'u',
  ỳ: 'y',
  ý: 'y',
  ỵ: 'y',
  ỷ: 'y',
  ỹ: 'y',
  đ: 'd',
}

/**
 * Từ dừng — những từ xuất hiện ở gần như mọi mô tả nên không giúp phân biệt gì.
 * Giữ danh sách ngắn có chủ đích: bỏ quá nhiều từ sẽ xoá mất tín hiệu thật
 * ("cái" trong "cái kẹp tóc" là rác, nhưng "nước" trong "bình nước" thì không).
 */
const STOPWORDS = new Set([
  'la',
  'cua',
  'va',
  'hoac',
  'voi',
  'cho',
  'tu',
  'den',
  'tai',
  'o',
  'trong',
  'ngoai',
  'tren',
  'duoi',
  'ben',
  'mot',
  'cai',
  'chiec',
  'con',
  'nhung',
  'cac',
  'nay',
  'do',
  'kia',
  'ay',
  'toi',
  'minh',
  'em',
  'anh',
  'chi',
  'ban',
  'ai',
  'bi',
  'bo',
  'quen',
  'lam',
  'roi',
  'mat',
  'nhat',
  'duoc',
  'co',
  'khong',
  'rat',
  'hoi',
  'kha',
  'nua',
  'khoang',
  'chung',
  'gan',
  'tam',
  'a',
  'the',
  'of',
  'and',
  'or',
  'with',
  'for',
  'in',
  'on',
  'at',
  'is',
])

/**
 * Synonym: mỗi dòng là một nhóm từ đồng nghĩa. Khi mở rộng token, mọi từ
 * trong nhóm đều được thêm vào tập token, nên "giữ nhiệt" khớp được "bình nước".
 *
 * Viết ở dạng đã bỏ dấu để so khớp trực tiếp sau bước deaccent.
 */
const SYNONYM_GROUPS: string[][] = [
  ['binh', 'chai', 'ly', 'coc', 'binh nuoc', 'giu nhiet', 'thermos', 'bidon'],
  ['may tinh', 'casio', 'calculator', 'may tinh cam tay', 'fx'],
  ['dien thoai', 'phone', 'smartphone', 'iphone', 'samsung', 'oppo', 'xiaomi'],
  ['tai nghe', 'headphone', 'earphone', 'airpod', 'airpods', 'earbud'],
  ['ao', 'ao khoac', 'jacket', 'hoodie', 'ao am', 'ao gio', 'ao dong phuc'],
  ['cap', 'balo', 'backpack', 'tui', 'tui xach', 'bag'],
  ['but', 'viet', 'pen', 'bút bi', 'but bi', 'but chi', 'pencil'],
  ['thuoc', 'ruler', 'thuoc ke'],
  ['the', 'the hoc sinh', 'card', 'id', 'the tu', 'the thu vien'],
  ['chia khoa', 'key', 'chia khoa xe', 'khoa'],
  ['usb', 'the nho', 'flash', 'usb flash', 'o cung'],
  ['vi', 'wallet', 'bop', 'vi tien'],
  ['kinh', 'mat kinh', 'kinh can', 'glasses', 'kinh mat'],
  ['sach', 'vo', 'tap', 'book', 'notebook', 'sgk', 'sach giao khoa'],
  ['dong ho', 'watch', 'smartwatch'],
  ['du', 'o', 'umbrella'],
  ['giay', 'dep', 'shoe', 'sneaker'],
  ['non', 'mu', 'cap', 'hat'],
  ['sticker', 'decal', 'hinh dan', 'nhan dan'],
  ['xanh la', 'green', 'la cay'],
  ['xanh duong', 'xanh biec', 'xanh nuoc bien', 'blue', 'xanh da troi'],
  ['do', 'red', 'do tuoi'],
  ['den', 'black'],
  ['trang', 'white'],
  ['vang', 'yellow', 'vang chanh'],
  ['tim', 'purple', 'tim than'],
  ['hong', 'pink'],
  ['xam', 'ghi', 'gray', 'grey'],
  ['nau', 'brown'],
  ['cam', 'orange'],
]

/** Index ngược: token -> nhóm synonym chứa nó. Dựng một lần khi load module. */
const SYNONYM_INDEX = new Map<string, Set<string>>()
for (const group of SYNONYM_GROUPS) {
  const set = new Set(group.flatMap((phrase) => phrase.split(' ')))
  for (const phrase of group) {
    SYNONYM_INDEX.set(phrase, set)
    for (const word of phrase.split(' ')) {
      const existing = SYNONYM_INDEX.get(word)
      if (existing) {
        for (const s of set) existing.add(s)
      } else {
        SYNONYM_INDEX.set(word, new Set(set))
      }
    }
  }
}

/** Đưa chuỗi về NFC rồi thường hoá. Bước bắt buộc trước mọi so sánh. */
export function normalize(input: string): string {
  return input.normalize('NFC').toLowerCase().trim()
}

/**
 * Bỏ dấu tiếng Việt. "Bình giữ nhiệt" -> "binh giu nhiet".
 *
 * Dùng bảng tra thay vì `normalize('NFD').replace(/\p{Diacritic}/gu,'')` vì
 * cách kia không xử lý được chữ đ, và chậm hơn trên chuỗi dài.
 */
export function deaccent(input: string): string {
  const lower = normalize(input)
  let out = ''
  for (const ch of lower) {
    out += VN_CHAR_MAP[ch] ?? ch
  }
  return out
}

/** Bỏ mọi ký tự không phải chữ/số/khoảng trắng, rồi gộp khoảng trắng thừa. */
export function stripPunctuation(input: string): string {
  return input
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Chuỗi dùng để tìm kiếm: bỏ dấu, bỏ dấu câu, một khoảng trắng giữa các từ.
 * Đây là giá trị lưu vào cột `Item.searchText`.
 */
export function toSearchText(input: string): string {
  return stripPunctuation(deaccent(input))
}

/** Cắt chuỗi thành token, bỏ stopword và token dài dưới 2 ký tự. */
export function tokenize(input: string): string[] {
  return toSearchText(input)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
}

/**
 * Mở rộng tập token bằng synonym.
 *
 * Trả về một Set để phép giao ở tầng scoring chạy O(n) thay vì O(n·m).
 * Ghép cả bigram ("binh nuoc") trước khi tra bảng, vì nhiều nhóm synonym
 * được định nghĩa theo cụm hai từ chứ không phải từ đơn.
 */
export function expandTokens(tokens: string[]): Set<string> {
  // Thứ tự chèn có ý nghĩa, vì `keywordList` cắt danh sách ở phần tử thứ 40
  // và Set giữ nguyên thứ tự chèn. Nếu chèn bigram trước synonym thì với một
  // mô tả dài, bigram sẽ lấp kín 40 chỗ và không synonym nào sống sót — tức
  // bước quan trọng nhất của pipeline tiếng Việt bị vô hiệu hoá bởi một hằng
  // số. Vì vậy: unigram trước, rồi synonym, bigram sau cùng.
  const out = new Set(tokens)

  const bigrams: string[] = []
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`)
  }

  // Synonym tra theo cả unigram lẫn bigram, nhưng được chèn trước bigram.
  for (const token of [...tokens, ...bigrams]) {
    const synonyms = SYNONYM_INDEX.get(token)
    if (synonyms) {
      for (const s of synonyms) out.add(s)
    }
  }

  for (const bigram of bigrams) out.add(bigram)

  return out
}

/** Đường tắt hay dùng: từ text thô ra thẳng tập token đã mở rộng. */
export function keywordSet(input: string): Set<string> {
  return expandTokens(tokenize(input))
}

/**
 * Danh sách keyword để lưu vào `Item.keywords` (Postgres text[]).
 *
 * Cắt ở 64 phần tử để row không phình ra vô hạn với mô tả dài. Con số này đủ
 * cho một mô tả khoảng 150 chữ kèm toàn bộ synonym của nó — đo trên dữ liệu
 * seed, mô tả dài nhất sinh ra 48 keyword.
 */
export function keywordList(input: string, limit = 64): string[] {
  return [...keywordSet(input)].slice(0, limit)
}

/**
 * Hệ số Jaccard giữa hai tập: |giao| / |hợp|.
 * Trả về 0..1. Dùng khi hai mô tả có độ dài tương đương.
 */
export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let intersection = 0
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  for (const item of small) {
    if (large.has(item)) intersection++
  }
  const union = a.size + b.size - intersection
  return union === 0 ? 0 : intersection / union
}

/**
 * Độ phủ: bao nhiêu phần trăm token của `needle` có trong `haystack`.
 *
 * Khác Jaccard ở chỗ nó không phạt khi một bên mô tả dài hơn hẳn. Người nhặt
 * thường viết chi tiết hơn người mất, nên đây mới là chỉ số công bằng.
 */
export function coverage(needle: Set<string>, haystack: Set<string>): number {
  if (needle.size === 0) return 0
  let hit = 0
  for (const token of needle) {
    if (haystack.has(token)) hit++
  }
  return hit / needle.size
}

/**
 * Khoảng cách Levenshtein có giới hạn trên.
 *
 * Dừng sớm khi vượt `maxDistance` để không tốn thời gian với hai chuỗi
 * rõ ràng khác nhau. Dùng cho lỗi gõ: "casio" và "casiio".
 */
export function levenshtein(a: string, b: string, maxDistance = 3): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  let current = new Array<number>(b.length + 1)

  for (let i = 1; i <= a.length; i++) {
    current[0] = i
    let rowMin = current[0]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(current[j - 1]! + 1, previous[j]! + 1, previous[j - 1]! + cost)
      if (current[j]! < rowMin) rowMin = current[j]!
    }
    if (rowMin > maxDistance) return maxDistance + 1
    const swap = previous
    previous = current
    current = swap
  }

  return previous[b.length]!
}

/** Hai token coi là "gần giống" khi Levenshtein <= ngưỡng theo độ dài. */
export function isFuzzyEqual(a: string, b: string): boolean {
  if (a === b) return true
  const maxLen = Math.max(a.length, b.length)
  if (maxLen < 4) return false
  const threshold = maxLen <= 6 ? 1 : 2
  return levenshtein(a, b, threshold) <= threshold
}

/**
 * Độ phủ có chấp nhận lỗi gõ. Chậm hơn `coverage` nên chỉ dùng cho phần
 * token chưa khớp chính xác, không quét lại toàn bộ.
 */
export function fuzzyCoverage(needle: Set<string>, haystack: Set<string>): number {
  if (needle.size === 0) return 0
  const haystackArray = [...haystack]
  let hit = 0
  for (const token of needle) {
    if (haystack.has(token)) {
      hit++
      continue
    }
    if (haystackArray.some((h) => isFuzzyEqual(token, h))) hit += 0.7
  }
  return Math.min(1, hit / needle.size)
}

/** Cắt chuỗi ở ranh giới từ, thêm dấu ba chấm khi phải cắt. */
export function truncate(input: string, max = 120): string {
  if (input.length <= max) return input
  const cut = input.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut}…`
}

/** Chuyển tên thành slug ASCII dùng cho URL. */
export function slugify(input: string): string {
  return toSearchText(input).replace(/\s+/g, '-').replace(/-+/g, '-')
}

/** Nội bộ — export để test kiểm được danh sách stopword không bị phình. */
export const __internal = { STOPWORDS, SYNONYM_INDEX, VN_CHAR_MAP }

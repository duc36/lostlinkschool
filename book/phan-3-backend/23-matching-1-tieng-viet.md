# Chương 23 — Matching (1): dạy máy đọc tiếng Việt

> **Sau chương này bạn làm được gì**
> - Viết được `src/lib/text-vi.ts` đầy đủ: `normalize`, `deaccent`, `stripPunctuation`, `toSearchText`, `tokenize`, `expandTokens`, `keywordSet`, `keywordList`
> - Giải thích được vì sao LostLink dùng bảng tra `VN_CHAR_MAP` chứ không dùng `normalize('NFD')`, và chỉ ra đúng chữ cái làm cách kia thất bại
> - Chọn được giữa `coverage` và `jaccard` cho một bài toán cụ thể, và tính tay được cả hai
> - Viết được `levenshtein` có giới hạn trên và dừng sớm, rồi dùng nó cho `isFuzzyEqual` và `fuzzyCoverage`
> - Nhận ra một lớp lỗi rất khó thấy: thứ tự chèn phần tử vào một `Set` kết hợp với một hằng số cắt danh sách, khiến bước quan trọng nhất của pipeline bị vô hiệu hoá mà không có thông báo lỗi nào
> - Chạy được bộ test `tests/text-vi.test.ts` và đọc hiểu vì sao mỗi `it` kiểm đúng một hành vi
>
> **Bạn cần có trước:** Chương 7 (TypeScript), Chương 18 (Prisma và schema, đặc biệt là hai cột `searchText` và `keywords` của model `Item`), Chương 22 (Vitest đã cấu hình xong). Dự án chạy được `npm run test`.   **Thời gian ước lượng:** 210 phút

Linh mất bình nước vào giờ ăn trưa thứ Ba. Tối đó Linh mở LostLink, gõ vào ô tiêu đề đúng bốn chữ: *"Bình nước màu xanh"*. Linh không viết dài hơn vì trong đầu Linh, cái bình đó chỉ có một, và bốn chữ ấy đủ để chính Linh nhận ra nó giữa một nghìn cái bình khác.

Cùng buổi chiều hôm ấy, Đức thấy một cái bình đứng trơ trọi trên bàn căn tin từ trưa tới lúc tan học. Đức cầm lên, xoay một vòng, rồi đăng tin: *"Bình giữ nhiệt xanh dương có sticker con mèo"*. Đức viết dài hơn vì Đức đang cầm món đồ trên tay và nhìn thấy mọi chi tiết của nó.

Hai câu ấy nói về đúng một cái bình. Với bạn thì chuyện đó hiển nhiên tới mức không đáng nói. Với máy tính thì hai chuỗi ký tự này không có một điểm chung nào đủ để kết luận gì: `"Bình nước màu xanh"` và `"Bình giữ nhiệt xanh dương có sticker con mèo"` khác nhau về độ dài, khác nhau về từ, và ngay cả chữ `"Bình"` viết hoa ở cả hai bên cũng chưa chắc là hai chuỗi bằng nhau — chuyện đó phụ thuộc vào cách chữ `ì` được lưu trong bộ nhớ.

Chương này giải quyết một nửa của bài toán ghép nối: biến hai câu tiếng Việt do người viết thành hai tập hợp từ mà máy so sánh được, và đo độ giống nhau giữa hai tập ấy bằng những con số có ý nghĩa. Nửa còn lại — cộng điểm từ sáu thành phần, chặn những cặp phi lý, ghi kết quả vào database — nằm ở Chương 24.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới bác bảo vệ trường với cuốn sổ ghi đồ thất lạc. Mỗi tối bác đọc hai trang: trang "ai báo mất gì" và trang "ai nhặt được gì". Bác không đọc từng chữ; bác đọc lướt và tự rút ra vài từ khoá cho mỗi dòng — "bình, xanh, căn tin". Rồi bác so những nắm từ khoá ấy với nhau. Bác cũng tự biết rằng "bình giữ nhiệt" và "bình nước" là một thứ, rằng "xanh dương" và "xanh da trời" là một màu, và rằng một chữ viết sai chính tả vẫn là chữ ấy. Cả chương này là công việc dạy máy làm đúng bốn thao tác mà bác bảo vệ làm trong đầu một cách tự nhiên: rút từ khoá, bỏ những từ vô nghĩa, biết từ nào đồng nghĩa từ nào, và tha thứ cho lỗi gõ.

---

## 23.1 Bốn rào chắn giữa hai câu tiếng Việt

Trước khi viết dòng code đầu tiên, cần gọi tên cho đủ những thứ đứng chắn giữa `"Bình nước màu xanh"` và `"Bình giữ nhiệt xanh dương có sticker con mèo"`. Bốn rào, và mỗi rào tương ứng với một bước trong pipeline.

**Rào thứ nhất, dấu tiếng Việt.** `"Bình"` và `"binh"` là hai chuỗi khác nhau với máy nhưng là một từ với người. Tệ hơn, Unicode cho phép viết chữ `"ề"` bằng hai cách: một code point duy nhất (`U+1EC1`), hoặc chữ `"e"` cộng thêm hai ký tự dấu rời. Hai cách hiển thị giống hệt nhau trên màn hình và không bằng nhau khi so sánh bằng `===`. Bạn không kiểm soát được người dùng gõ bằng bộ gõ nào hay copy từ đâu.

**Rào thứ hai, từ đồng nghĩa.** *"bình giữ nhiệt"* là *"bình nước"*. *"máy tính"* trong ngữ cảnh trường học thường là *"casio"*. *"cặp"* là *"balo"*. Không cặp nào trong số đó có một ký tự chung.

**Rào thứ ba, độ dài lệch nhau.** Người nhặt được luôn mô tả chi tiết hơn người mất, vì họ đang nhìn thấy món đồ còn người mất thì đang nhớ lại. Một phép đo phạt sự chênh lệch độ dài sẽ phạt oan mọi cặp đúng.

**Rào thứ tư, lỗi gõ.** *"casiio"*, *"binh nươc"*, *"sitcker"*. Học sinh gõ tiếng Việt có dấu trên điện thoại, đứng giữa sân trường, trong giờ ra chơi mười lăm phút.

Bốn rào ấy dẫn tới đúng bốn bước, và bốn bước ấy được ghi thẳng vào đầu file thật:

```ts
// src/lib/text-vi.ts — phần chú thích đầu file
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
```

Dòng cuối của khối chú thích ấy là một quyết định kiến trúc, không phải một lời khoe. **Hàm thuần** — pure function, hàm chỉ phụ thuộc vào tham số truyền vào và không thay đổi gì bên ngoài — có một tính chất mà bạn sẽ thấy giá trị ngay trong mục 23.13: nó test được mà không cần Docker, không cần database, không cần server. Toàn bộ `tests/text-vi.test.ts` chạy trong vài chục mili giây.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mọi lệnh trong chương này chạy trong thư mục `lostlink-school/`, tức thư mục có `package.json`. File bạn sắp viết là `src/lib/text-vi.ts` — nó nằm ở `lib/` chứ không nằm ở `server/`, và sự khác biệt đó có ý nghĩa: `lib/` là nơi chứa hàm thuần dùng được từ cả server lẫn trình duyệt. Form ở Chương 31 import `toSearchText` từ chính file này để lọc danh sách vị trí ngay trên máy người dùng, nên file không được có `import 'server-only'`.

---

## 23.2 Bước 1 — `normalize` và chuyện hai chữ "ề"

```ts
// src/lib/text-vi.ts
/** Đưa chuỗi về NFC rồi thường hoá. Bước bắt buộc trước mọi so sánh. */
export function normalize(input: string): string {
  return input.normalize('NFC').toLowerCase().trim()
}
```

Ba lệnh gọi nối nhau, và chỉ có lệnh đầu tiên cần giải thích.

`normalize('NFC')` gọi hàm có sẵn của JavaScript, và `NFC` là viết tắt của **Normalization Form C** — dạng chuẩn hoá gộp một chữ cái với các dấu của nó thành một code point duy nhất. Unicode có bốn dạng chuẩn hoá; hai dạng bạn cần biết tên là NFC (gộp lại) và NFD (tách ra).

Vì sao chuyện này có thật chứ không phải lo xa? Vì các bộ gõ tiếng Việt không thống nhất với nhau. Một số bộ gõ trên macOS sinh ra dạng tách rời. Một số trang web lưu dạng tách rời. Khi người dùng copy tên món đồ từ một tin nhắn Messenger rồi dán vào ô mô tả của LostLink, bạn nhận được thứ mà máy của họ đang có, chứ không phải thứ bạn giả định.

Hậu quả nếu bỏ bước này thì im lặng và khó lần. Hai tin cùng viết `"bình"` nhưng ở hai dạng khác nhau sẽ không bao giờ ghép được với nhau, và không có thông báo lỗi nào. Bạn nhìn màn hình, thấy hai chữ giống hệt, và không hiểu tại sao engine không tìm ra.

`toLowerCase()` và `trim()` thì thẳng thắn hơn: thường hoá để `"Bình"` gặp `"bình"`, và cắt khoảng trắng thừa ở hai đầu vì người ta hay bấm dấu cách trước khi bấm Gửi.

Test tương ứng nằm ngay trong bộ test thật, và nó là loại test đáng chép lại:

```ts
// tests/text-vi.test.ts — trích
  it('không đổi kết quả khi chuỗi đã ở dạng tổ hợp khác (NFD)', () => {
    const nfc = 'bình'
    const nfd = 'bình'.normalize('NFD')
    expect(deaccent(nfc)).toBe(deaccent(nfd))
  })
```

Hai biến `nfc` và `nfd` chứa cùng một từ nhìn bằng mắt, và `nfc === nfd` là `false`. Test khẳng định rằng sau khi đi qua pipeline, chúng bằng nhau. Đây là cách viết test cho một thứ vô hình: bạn không kiểm giá trị cụ thể, bạn kiểm một **quan hệ** phải đúng.

---

## 23.3 Bước 2 — `deaccent`, bảng tra 67 dòng, và chữ đ

Bỏ dấu tiếng Việt là chỗ mà gần như mọi hướng dẫn trên mạng đưa ra một câu trả lời sai. Câu trả lời phổ biến trông rất gọn:

```ts
// KHÔNG dùng — đây là cách phổ biến trên mạng, để đối chiếu
input.normalize('NFD').replace(/\p{Diacritic}/gu, '')
```

Ý tưởng: tách chữ cái ra khỏi dấu bằng NFD, rồi xoá mọi ký tự thuộc nhóm "dấu phụ" bằng một regex Unicode. Với `"ề"` thì đúng: NFD biến nó thành `"e"` cộng hai dấu, regex xoá hai dấu, còn lại `"e"`.

Với chữ `đ` thì sai hoàn toàn.

`đ` **không phải** là `d` cộng một dấu gạch ngang. Trong Unicode, nó là một chữ cái riêng biệt (`U+0111`), giống như `ø` của tiếng Đan Mạch hay `ß` của tiếng Đức. NFD không tách nó ra được vì không có gì để tách. Regex không xoá nó vì nó không phải dấu phụ. Kết quả: `"đen"` sau khi "bỏ dấu" vẫn là `"đen"`, và nó sẽ không bao giờ khớp `"den"` mà người khác gõ.

Trong một hệ thống về đồ thất lạc ở trường Việt Nam, chữ `đ` xuất hiện ở khắp nơi: *đen*, *đỏ*, *đồng phục*, *đồng hồ*, *điện thoại*, *đũa*, và tên người. Một lỗi bỏ dấu ở chữ đó cắt đứt một phần đáng kể của từ vựng.

LostLink dùng bảng tra:

```ts
// src/lib/text-vi.ts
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
```

Sáu mươi bảy dòng, và dòng cuối cùng là dòng quan trọng nhất: `đ: 'd'`. Bảng chỉ liệt kê chữ thường vì `deaccent` gọi `normalize` trước, mà `normalize` đã hạ chữ hoa xuống chữ thường.

Hàm dùng bảng ấy rất ngắn:

```ts
// src/lib/text-vi.ts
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
```

Vòng `for...of` trên một chuỗi duyệt theo **code point** chứ không theo đơn vị mã UTF-16, nên nó xử lý đúng cả những ký tự nằm ngoài mặt phẳng cơ bản. `VN_CHAR_MAP[ch] ?? ch` đọc thành: nếu ký tự có trong bảng thì lấy giá trị thay thế, không có thì giữ nguyên. Toán tử `??` — nullish coalescing — chỉ nhảy sang vế phải khi vế trái là `null` hoặc `undefined`, khác với `||` vốn nhảy cả khi vế trái là chuỗi rỗng. Ở đây hai toán tử cho cùng kết quả, nhưng `??` diễn đạt đúng ý định hơn.

Chú thích còn nói bảng tra nhanh hơn regex Unicode. Lý do: mỗi lần tra bảng là một phép tìm trong hash map, còn regex với `\p{Diacritic}` phải kiểm tra thuộc tính Unicode của từng ký tự. Với vài chục nghìn tin được index lại trong một lần `rescanAll`, khác biệt ấy đo được. Nhưng đó là lý do phụ. Lý do chính vẫn là chữ `đ`.

> **CHẾ ĐỘ HỎNG.** Nếu bạn dùng cách NFD cộng regex, không có lỗi nào xuất hiện. Build sạch, test không báo gì, giao diện chạy bình thường. Triệu chứng duy nhất: những tin có chữ `đ` trong mô tả sẽ ghép nối kém hơn hẳn những tin khác, và bạn không có cách nào nhận ra bằng mắt. Cách phát hiện: mở terminal, chạy `npm run test -- text-vi`, và tìm test `xử lý được chữ đ, thứ mà cách dùng NFD không làm được`. Nếu bạn viết pipeline mà bỏ qua test đó, hãy tự viết lại nó ngay — nó là ba dòng `expect` và nó chặn một lớp lỗi mà mắt người không thấy.

Kèm theo `deaccent` là một hàm nữa, làm nốt phần dấu câu:

```ts
// src/lib/text-vi.ts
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
```

`\p{L}` là "mọi ký tự thuộc loại chữ cái" và `\p{N}` là "mọi ký tự thuộc loại chữ số" theo phân loại của Unicode; cờ `u` bật chế độ Unicode cho regex. Dấu `^` trong ngoặc vuông đảo ngược tập hợp, nên biểu thức đọc thành: mọi thứ không phải chữ, số hoặc khoảng trắng thì thay bằng một khoảng trắng.

Chú ý là thay bằng khoảng trắng chứ không phải xoá. Khác biệt ấy quyết định kết quả: `"FX-580VN"` thành `"FX 580VN"` (hai token có ích) chứ không thành `"FX580VN"` (một token mà không ai gõ lại đúng như vậy).

`toSearchText` ghép hai bước, và giá trị nó trả về chính là thứ được lưu vào cột `searchText` của model `Item` mà bạn đã khai ở Chương 18. Bộ test khẳng định điều đó bằng một ví dụ có mọi thứ khó cùng lúc — dấu tiếng Việt, dấu ngoặc kép, ký tự `&`, gạch ngang dài, dấu chấm than:

```ts
// tests/text-vi.test.ts — trích
  it('gộp cả bỏ dấu lẫn bỏ dấu câu', () => {
    expect(toSearchText('Bình giữ nhiệt "Lock&Lock" — màu xanh!')).toBe(
      'binh giu nhiet lock lock mau xanh',
    )
  })
```

`"Lock&Lock"` thành `lock lock`. Trùng lặp, nhưng vô hại: bước sau đưa mọi thứ vào một `Set`, mà `Set` không giữ phần tử trùng.

---

## 23.4 Bước 3 — `tokenize`, và vì sao danh sách stopword lại ngắn

**Token** là một đơn vị từ sau khi cắt chuỗi. **Stopword** là những từ xuất hiện ở gần như mọi câu nên không giúp phân biệt câu này với câu kia.

```ts
// src/lib/text-vi.ts
/** Cắt chuỗi thành token, bỏ stopword và token dài dưới 2 ký tự. */
export function tokenize(input: string): string[] {
  return toSearchText(input)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
}
```

Ba dòng, và mọi quyết định khó nằm ở nội dung của `STOPWORDS` chứ không ở đây. Điều kiện `t.length >= 2` loại những mảnh vụn còn lại sau khi cắt dấu câu — chữ `a` lẻ, chữ `x` trong `"FX-580VN X"`. `STOPWORDS.has(t)` là phép tra trong một `Set`, chi phí không đổi theo kích thước danh sách.

Bây giờ tới phần đáng bàn. Đây là chú thích đứng trên danh sách trong file thật:

```ts
// src/lib/text-vi.ts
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
```

Sáu mươi từ. Người mới học thường nghĩ danh sách stopword càng dài càng tốt — bỏ được nhiều rác hơn thì tín hiệu càng rõ. Trực giác ấy sai, và câu trong ngoặc đơn của chú thích giải thích ngắn gọn vì sao.

Xét chữ *"nước"*. Đó là một trong những từ phổ biến nhất tiếng Việt. Một danh sách stopword lấy từ một bộ từ điển tần suất chung sẽ có nó. Nhưng trong hệ thống này, *"nước"* trong *"bình nước"* mang gần một nửa tín hiệu của cả cụm — bỏ nó đi thì *"bình nước"* còn lại *"bình"*, mà *"bình"* thì cũng có trong *"bình hoa"*, *"bình cứu hoả"*, *"bình tĩnh"*.

Ngược lại, chữ *"cái"* trong *"cái kẹp tóc"* không mang tín hiệu nào. Bỏ nó đi thì cụm còn nguyên nghĩa.

Phép thử để quyết định một từ có nên vào danh sách hay không: **nếu xoá từ này khỏi mọi mô tả trong hệ thống, có cặp đúng nào bị mất khả năng ghép nối không?** Với *"cái"*, không. Với *"nước"*, có.

Đọc kỹ danh sách thật, bạn sẽ thấy nó gồm đúng năm nhóm và không có nhóm nào là danh từ chỉ vật:

| Nhóm | Ví dụ trong danh sách |
|---|---|
| Giới từ, liên từ | `la` `cua` `va` `hoac` `voi` `cho` `tu` `den` `tai` `o` `trong` `tren` |
| Lượng từ, chỉ định từ | `mot` `cai` `chiec` `con` `nhung` `cac` `nay` `do` `kia` `ay` |
| Đại từ nhân xưng | `toi` `minh` `em` `anh` `chi` `ban` `ai` |
| Động từ và trạng từ quá phổ biến | `bi` `bo` `quen` `lam` `roi` `mat` `nhat` `duoc` `co` `khong` `rat` |
| Từ tiếng Anh hay lẫn vào | `the` `of` `and` `or` `with` `for` `in` `on` `at` `is` |

Ba từ trong nhóm thứ tư đáng dừng lại: `mat`, `nhat`, `quen`. Chúng là những động từ trung tâm của cả sản phẩm — *mất*, *nhặt*, *quên*. Chính vì thế mà chúng vô dụng cho việc phân biệt: **mọi** tin trên LostLink đều chứa ít nhất một trong ba từ ấy. Một từ có mặt ở mọi nơi thì không chỉ ra được nơi nào.

Có một cái giá phải trả và bạn nên biết trước. Sau khi bỏ dấu, `mat` cũng là dạng của *"mặt"* (mặt sau máy tính) và *"mắt"* (mắt kính). `do` cũng là dạng của *"đỏ"*. `con` cũng là dạng của *"con mèo"*. Loại bỏ dấu rồi lọc stopword nghĩa là bạn chấp nhận mất vài từ có nghĩa để đổi lấy việc mọi cách gõ dấu đều gặp nhau. Với một hệ thống về đồ thất lạc, đánh đổi ấy nghiêng hẳn về một phía: người dùng gõ sai dấu nhiều hơn nhiều so với số lần họ phụ thuộc vào riêng chữ *"đỏ"* để mô tả món đồ, và thành phần `color` ở Chương 24 đã bắt màu bằng một trường riêng.

> **ĐÁNH ĐỔI.** Danh sách stopword ngắn giữ lại tín hiệu, nhưng nó cũng giữ lại nhiễu: những mô tả dài lan man sẽ sinh ra nhiều token vô ích, làm mẫu số của phép `coverage` phình lên và kéo điểm xuống. Khi nào **không** nên giữ danh sách ngắn: nếu hệ thống của bạn xử lý văn bản dài kiểu bài báo hoặc bình luận, nơi tỷ lệ từ chức năng trên tổng số từ cao hơn nhiều, thì một danh sách stopword đầy đủ theo chuẩn ngôn ngữ học sẽ tốt hơn. LostLink thì khác: mô tả trung bình dưới bốn mươi chữ và gần như toàn danh từ với tính từ. Danh sách 60 từ được chọn cho đúng loại văn bản đó, không phải cho tiếng Việt nói chung.

Bộ test giữ nguyên tắc này bằng một `it` viết như một lời nhắc cho người sửa file sau này:

```ts
// tests/text-vi.test.ts — trích
  it('giữ lại từ mang nghĩa dù nó rất phổ biến', () => {
    // "nuoc" là từ hay gặp, nhưng bỏ nó đi thì "bình nước" mất một nửa tín hiệu.
    expect(tokenize('bình nước')).toContain('nuoc')
  })
```

Nếu sáu tháng sau có người thêm `nuoc` vào `STOPWORDS` vì thấy nó phổ biến, test này đỏ ngay và câu comment giải thích luôn vì sao đừng làm vậy.

---

## 23.5 Nhóm synonym và index ngược

Bước bỏ dấu và bước lọc stopword mới chỉ dọn dẹp. Bước làm nên khác biệt là bước dạy cho máy biết *"giữ nhiệt"* và *"bình nước"* là một thứ.

Kiến thức ấy được viết tay, thành ba mươi nhóm:

```ts
// src/lib/text-vi.ts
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
```

Mười chín nhóm đầu là loại vật, mười một nhóm cuối là màu. Ba điểm đáng chú ý về cách viết.

Thứ nhất, **mọi từ đều đã bỏ dấu**, vì bảng này được tra sau bước `deaccent`. Chú thích nói rõ điều đó. Có đúng một ngoại lệ lọt lưới trong nhóm thứ bảy: `'bút bi'` còn dấu, đứng ngay cạnh `'but bi'` không dấu. Phần tử có dấu ấy sẽ không bao giờ được tra tới, vì token đầu vào luôn đã bỏ dấu. Nó vô hại — chỉ là một phần tử chết trong bảng — nhưng nó cho thấy một dữ liệu viết tay dài thì luôn có chỗ lệch, và đó là lý do tồn tại của bộ test.

Thứ hai, **nhiều phần tử là cụm hai từ**: `'binh nuoc'`, `'may tinh'`, `'giu nhiet'`, `'chia khoa'`. Chi tiết này quyết định thiết kế của hàm mở rộng ở mục sau, vì một token đơn không bao giờ khớp được với `'giu nhiet'`.

Thứ ba, **tên hãng nằm chung nhóm với loại vật**: `casio` cùng nhóm `may tinh`, `iphone` cùng nhóm `dien thoai`. Đó là một quyết định ngữ cảnh: trong trường học Việt Nam, người ta gọi cái máy tính cầm tay là "cái Casio" như gọi tên chung. Trong một hệ thống khác, gộp tên hãng vào loại vật có thể là sai.

Danh sách phẳng như trên thì dễ đọc và dễ sửa, nhưng tra cứu chậm: muốn biết `giu` thuộc nhóm nào phải duyệt cả ba mươi nhóm. Vì vậy khi module được nạp, LostLink dựng một **index ngược** — reverse index, bảng ánh xạ từ mỗi từ tới nhóm chứa nó:

```ts
// src/lib/text-vi.ts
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
```

Đọc theo cụm dòng.

Dòng `const set = ...` dựng tập giá trị của nhóm. `flatMap` chạy `split(' ')` trên từng phần tử rồi trải phẳng kết quả thành một mảng, nên nhóm thứ nhất cho ra `{binh, chai, ly, coc, nuoc, giu, nhiet, thermos, bidon}` — chín phần tử, vì cụm `'binh nuoc'` đóng góp thêm `nuoc` và cụm `'giu nhiet'` đóng góp `giu` với `nhiet`.

Vòng lặp bên trong ghi hai loại khoá vào index. Khoá thứ nhất là **nguyên cụm**: `SYNONYM_INDEX.set('binh nuoc', set)`. Khoá thứ hai là **từng từ trong cụm**, và ở đây có một nhánh rẽ: nếu từ đó đã có trong index từ một nhóm trước, ta gộp thêm vào tập đang có; nếu chưa, ta tạo một bản sao.

Vì sao phải gộp? Vì một từ có thể thuộc nhiều nhóm. Từ `nuoc` xuất hiện trong nhóm 1 qua cụm `'binh nuoc'`, và cũng xuất hiện trong nhóm 21 qua cụm `'xanh nuoc bien'`. Sau khi gộp, tra `nuoc` cho ra hợp của cả hai tập. Điều đó đúng về mặt ngữ nghĩa: chữ *nước* có thể đang nói về cái bình, mà cũng có thể đang nói về màu xanh nước biển. Mở rộng theo cả hai hướng rồi để tầng chấm điểm quyết định là cách xử lý an toàn hơn là ép chọn một hướng.

Vì sao nhánh `else` phải là `new Set(set)` chứ không phải `set`? Vì nếu gán thẳng, hai khoá khác nhau sẽ trỏ vào cùng một object trong bộ nhớ, và một lần `existing.add(s)` ở nhóm sau sẽ âm thầm sửa cả tập của nhóm trước. Sao chép ở đúng chỗ này là cách chặn một lớp lỗi rất khó dò.

Kết quả cuối cùng: tra một token là một phép `Map.get`, chi phí không đổi, và toàn bộ công việc dựng bảng chỉ chạy đúng một lần trong đời tiến trình Node.

> **TỪ HỆ THỐNG THẬT.** `SYNONYM_INDEX` được export ra ngoài qua đúng một cửa, ở dòng cuối file: `export const __internal = { STOPWORDS, SYNONYM_INDEX, VN_CHAR_MAP }`. Tên bắt đầu bằng hai gạch dưới là quy ước "đây không phải API công khai, đừng import ở code sản phẩm". Chú thích ngay trên nó ghi rõ mục đích: *"Nội bộ — export để test kiểm được danh sách stopword không bị phình."* Đây là cách xử lý một mâu thuẫn thật: giữ dữ liệu nội bộ kín thì test không kiểm được, mà mở hẳn ra thì người khác sẽ dùng. Đặt tên có tiền tố `__internal` là lối đi giữa, và nó dựa vào kỷ luật của người đọc chứ không dựa vào compiler.

---

## 23.6 Bước 4 — `expandTokens`, và một hằng số suýt giết cả pipeline

Đây là hàm quan trọng nhất của chương, và câu chuyện đằng sau nó là câu chuyện đáng nhớ nhất cả cuốn sách.

Bắt đầu bằng bản đã sửa, tức bản đang chạy trong hệ thống thật:

```ts
// src/lib/text-vi.ts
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
```

### Ba việc hàm này làm

**Việc thứ nhất — giữ nguyên unigram.** `new Set(tokens)` nhận toàn bộ token đơn. Đây là tín hiệu gốc, không được mất.

**Việc thứ hai — ghép bigram.** **Bigram** là cụm hai từ đứng liền nhau. Từ `[binh, nuoc, mau, xanh]`, vòng lặp sinh ra `['binh nuoc', 'nuoc mau', 'mau xanh']`. Chú ý điều kiện dừng `i < tokens.length - 1`: phần tử cuối không có từ nào đứng sau nên không ghép được, và viết `tokens.length` thay vì `tokens.length - 1` sẽ cho ra một cụm kết thúc bằng `undefined`.

Vì sao cần bigram? Vì bảng synonym có những khoá là cụm hai từ. Không có bước này, chuỗi *"bình nước"* chỉ tra được `binh` và `nuoc` riêng lẻ, còn khoá `'binh nuoc'` — thứ nối trực tiếp tới `'giu nhiet'` — không bao giờ được chạm tới.

**Việc thứ ba — tra synonym.** Vòng lặp chạy trên `[...tokens, ...bigrams]`, tức trên cả token đơn lẫn cụm hai từ, và đổ mọi từ đồng nghĩa tìm được vào `out`.

### Một ví dụ tính tay từ đầu tới cuối

Lấy đúng câu của Linh: `"bình nước màu xanh"`.

`toSearchText` cho ra `"binh nuoc mau xanh"`. `tokenize` giữ cả bốn token — `mau` không nằm trong `STOPWORDS`, và cả bốn đều dài từ hai ký tự trở lên. Vậy `tokens = [binh, nuoc, mau, xanh]`.

`out` khởi tạo với bốn phần tử ấy. `bigrams = ['binh nuoc', 'nuoc mau', 'mau xanh']`.

Vòng tra synonym chạy trên bảy chuỗi. Bốn trong số đó có mặt trong index:

| Khoá tra | Tập trả về |
|---|---|
| `binh` | `binh, chai, ly, coc, nuoc, giu, nhiet, thermos, bidon` |
| `nuoc` | tập trên, cộng thêm `xanh, duong, biec, bien, blue, da, troi` |
| `xanh` | `xanh, la, green, cay, duong, biec, nuoc, bien, blue, da, troi` |
| `binh nuoc` | như tập của `binh` |

`mau`, `'nuoc mau'` và `'mau xanh'` không có trong bảng nên không đóng góp gì.

Cuối cùng ba bigram được chèn vào. Tập kết quả có **23 phần tử**:

```text
binh · nuoc · mau · xanh
chai · ly · coc · giu · nhiet · thermos · bidon
duong · biec · bien · blue · da · troi
la · green · cay
binh nuoc · nuoc mau · mau xanh
```

Hãy nhìn hàng thứ hai. Trong tập token của một câu **không hề chứa chữ "giữ nhiệt"**, bây giờ có `giu` và có `nhiet`. Đó chính xác là cây cầu nối sang tin của Đức, và đó là toàn bộ lý do tồn tại của bước thứ tư.

> **DỪNG LẠI VÀ THỬ.** Mở terminal ở thư mục `lostlink-school/` và chạy `npx tsx -e "import('./src/lib/text-vi.ts').then(m => console.log([...m.keywordSet('bình nước màu xanh')]))"`. Đếm số phần tử in ra và so với con số 23 ở trên. Rồi đổi chuỗi thành `'bình giữ nhiệt xanh dương'` và tự trả lời hai câu hỏi trước khi chạy: tập mới có chứa `nuoc` không, và có chứa `binh nuoc` không. Chạy xong thì đối chiếu. Nếu bạn dự đoán sai một trong hai, hãy đọc lại đoạn về khoá nguyên cụm ở mục 23.5 — đó chính là chỗ quyết định.

### Câu chuyện: thứ tự chèn vào `Set`, và một hằng số bằng 40

Bản đầu tiên của hàm này ngắn hơn và trông hợp lý hơn:

```ts
// KHÔNG dùng — bản đầu tiên, để đối chiếu
export function expandTokens(tokens: string[]): Set<string> {
  const out = new Set(tokens)
  for (let i = 0; i < tokens.length - 1; i++) out.add(`${tokens[i]} ${tokens[i + 1]}`)
  for (const token of [...out]) {
    const synonyms = SYNONYM_INDEX.get(token)
    if (synonyms) for (const s of synonyms) out.add(s)
  }
  return out
}
```

Bản này làm đúng ba việc như bản hiện tại, chỉ khác **thứ tự**: unigram, rồi bigram, rồi synonym. Nó gọn hơn — chỉ cần một vòng lặp tra bảng thay vì hai, vì `[...out]` lúc đó đã chứa cả unigram lẫn bigram.

Về mặt logic, hai bản cho ra **cùng một tập hợp**. `Set` là tập hợp, không quan tâm thứ tự. Mọi test so sánh nội dung tập đều xanh với cả hai bản.

Vấn đề nằm ở một hàm khác, cách đó hai chục dòng:

```ts
// src/lib/text-vi.ts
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
```

Ở bản đầu, con số ấy là `40`. Và `[...aSet]` trải một `Set` thành mảng **theo đúng thứ tự các phần tử đã được chèn vào** — đây là một hành vi được đặc tả của JavaScript, không phải chuyện may rủi.

Ghép hai sự thật ấy lại thì ra hậu quả. Với một mô tả dài — mà mô tả trong seed đều dài, vì `buildSearchFields` nối tiêu đề, mô tả chi tiết, dấu hiệu riêng, hãng và ghi chú vị trí thành một chuỗi — số unigram cộng số bigram đã vượt quá 40. Bigram luôn ít hơn unigram đúng một cái, nên một mô tả 25 token sinh ra 25 unigram cộng 24 bigram, tức 49 phần tử, **trước khi** synonym kịp được chèn.

`slice(0, 40)` cắt ở đó. Không một synonym nào sống sót.

Điều đáng sợ nhất của lỗi này là **nó không gây ra lỗi**. Không có exception. Không có test đỏ. Không có cảnh báo lúc build. Cột `keywords` trong database vẫn có 40 phần tử trông rất hợp lý. Matching engine vẫn chạy, vẫn tìm ra cặp, vẫn cho điểm. Chỉ là điểm thấp hơn nó đáng được, và một số cặp đúng rơi xuống dưới ngưỡng gợi ý rồi biến mất khỏi màn hình của người dùng mà không ai biết.

Đo bằng số, trên cặp bình nước của Linh và Đức trong dữ liệu seed:

| | Trước khi sửa | Sau khi sửa |
|---|---|---|
| Số phần tử trong tập keyword của tin `LOST` | 40 (bị cắt từ 62) | 62 |
| Số synonym sống sót | 2 | toàn bộ |
| `keyword_raw` | 0,3962 | 0,5812 |
| **Điểm cặp L002 × F002** | **0,787** | **0,863** |

Với cặp máy tính Casio thì còn rõ hơn: mô tả dài hơn, unigram cộng bigram lấp kín 40 chỗ, và **không synonym nào sống sót**. Bước tốn công nhất của cả pipeline tiếng Việt — ba mươi nhóm từ đồng nghĩa viết tay, một index ngược, một bước ghép bigram tồn tại chỉ để tra được các khoá cụm — bị vô hiệu hoá hoàn toàn bởi một tham số mặc định trong một hàm khác.

Cách sửa gồm hai phần, và cả hai đều nằm trong code hiện tại. Phần thứ nhất: đổi thứ tự chèn thành unigram, synonym, rồi bigram sau cùng — vì synonym mang nhiều tín hiệu hơn một cụm hai từ liền kề. Phần thứ hai: nâng `limit` từ 40 lên 64, con số được chọn sau khi đo trên dữ liệu seed rằng mô tả dài nhất sinh ra 48 keyword.

Chú ý là comment trong file hiện tại vẫn viết "cắt danh sách ở phần tử thứ 40" trong khi mặc định đã là 64. Đó là dấu vết còn lại của lần sửa, và nó nhắc một điều: **comment không được compiler kiểm tra**. Khi bạn sửa một hằng số, hãy tìm mọi comment nhắc tới con số cũ.

> **CHẾ ĐỘ HỎNG.** Lớp lỗi này — một giới hạn im lặng cắt mất dữ liệu quan trọng — không hiếm, và nó có ba dấu hiệu nhận biết. Một: ở đâu đó có một lời gọi `slice`, `take`, `limit` hoặc `LIMIT` với một con số viết cứng. Hai: thứ bị cắt đi được sinh ra theo một thứ tự nào đó mà người viết không chủ ý chọn. Ba: hệ thống vẫn chạy sau khi cắt, chỉ kém đi. Cách phát hiện trong LostLink: chạy `npm run db:reset` rồi mở Prisma Studio, xem cột `keywords` của một tin có mô tả dài, và tự hỏi phần tử cuối cùng trong mảng là loại gì. Nếu mọi phần tử cuối đều là bigram và bạn không thấy một từ tiếng Anh hay một từ đồng nghĩa nào, bạn đang gặp đúng lỗi này.

---

## 23.7 `keywordSet` và `keywordList`: hai cửa ra của pipeline

```ts
// src/lib/text-vi.ts
/** Đường tắt hay dùng: từ text thô ra thẳng tập token đã mở rộng. */
export function keywordSet(input: string): Set<string> {
  return expandTokens(tokenize(input))
}
```

Một dòng, và nó là hàm được gọi nhiều nhất trong cả file. `keywordSet` là cửa ra dùng cho việc **so sánh tại chỗ**: đưa vào một chuỗi, nhận về một `Set` để giao với `Set` khác.

`keywordList` là cửa ra dùng cho việc **lưu xuống database**, và đó là lý do nó có giới hạn. Cột `Item.keywords` là kiểu `String[]` của Postgres. Không giới hạn thì một tin có mô tả hai nghìn ký tự sẽ sinh ra vài trăm phần tử, làm row nặng lên và làm truy vấn `hasSome` ở bước lọc thô — bạn sẽ gặp nó ở Chương 24 — chậm đi.

Vì sao trả về `Set` mà không trả về mảng? Chú thích của `expandTokens` trả lời: *"Trả về một Set để phép giao ở tầng scoring chạy O(n) thay vì O(n·m)."*

Cụ thể là thế này. Muốn đếm số phần tử chung giữa hai mảng, bạn phải duyệt mảng thứ nhất và với mỗi phần tử lại duyệt mảng thứ hai để tìm — với hai mảng 60 phần tử là 3.600 phép so sánh. Với hai `Set`, bạn duyệt tập thứ nhất và tra tập thứ hai bằng `has`, mà `has` có chi phí không đổi — 60 phép. Ở quy mô một request phải chấm 120 cặp, khác biệt ấy có thật.

---

## 23.8 `jaccard` và `coverage`: hai câu hỏi khác nhau

Có hai tập token rồi, cần một con số nói chúng giống nhau đến đâu. Có hai cách đo cổ điển, và chọn sai cách là một trong những lỗi thiết kế phổ biến nhất khi làm hệ thống ghép nối.

### `jaccard` — đối xứng

```ts
// src/lib/text-vi.ts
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
```

Công thức: số phần tử chung chia cho tổng số phần tử khác nhau của cả hai tập.

Dòng `const [small, large] = ...` là một chi tiết nhỏ có ý: luôn duyệt tập nhỏ hơn và tra tập lớn hơn. Kết quả không đổi — phép giao đối xứng — nhưng số vòng lặp bằng kích thước tập nhỏ. Với một tập 5 phần tử và một tập 60 phần tử, bạn chạy 5 vòng thay vì 60.

Dòng `const union = a.size + b.size - intersection` dùng công thức bao hàm loại trừ thay vì dựng một tập hợp mới. Rẻ hơn và không cấp phát bộ nhớ.

Hai lần kiểm chia cho 0: một ở đầu hàm khi có tập rỗng, một ở cuối. Cái thứ hai là dư thừa về mặt logic — nếu cả hai tập đều khác rỗng thì `union` không thể bằng 0 — nhưng nó rẻ và nó bảo vệ hàm khỏi việc trả về `NaN`. Một `NaN` lọt vào phép cộng có trọng số sẽ làm điểm cuối cùng thành `NaN`, và `NaN` so sánh với bất kỳ số nào cũng cho `false`, nên cặp đó sẽ im lặng biến mất khỏi mọi danh sách.

### `coverage` — bất đối xứng

```ts
// src/lib/text-vi.ts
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
```

Công thức: số phần tử của `needle` tìm thấy trong `haystack`, chia cho kích thước của `needle`. Mẫu số chỉ có một bên.

Tên tham số là một phần của tài liệu. `needle` là cây kim, `haystack` là đống rơm. Bạn hỏi "bao nhiêu phần của cây kim nằm trong đống rơm", chứ không hỏi ngược lại. Đảo hai tham số cho ra một con số khác hẳn, và đó không phải lỗi mà là bản chất của phép đo này.

### Ví dụ bằng số, tính tay

Lấy hai tập nhỏ để tính được trong đầu. Giả sử sau khi tokenize mà chưa mở rộng synonym:

```text
A (tin LOST của Linh)   = { binh, nuoc, xanh }
B (tin FOUND của Đức)   = { binh, giu, nhiet, xanh, duong, sticker, meo }
```

Phần chung: `binh` và `xanh`. Vậy `|A ∩ B| = 2`.

**coverage(A, B)** = 2 / |A| = 2 / 3 = **0,667**. Đọc thành: hai phần ba những gì Linh viết đều có mặt trong tin của Đức.

**jaccard(A, B)** = |A ∩ B| / |A ∪ B| = 2 / (3 + 7 − 2) = 2 / 8 = **0,250**.

Cùng một cặp tin, hai con số cách nhau gần ba lần. Sự chênh lệch ấy đến từ đúng một chỗ: Jaccard tính cả năm token mà chỉ mình Đức viết — `giu`, `nhiet`, `duong`, `sticker`, `meo` — vào mẫu số, và coi chúng là bằng chứng cho việc hai tin **khác nhau**.

Nhưng năm token ấy không phải bằng chứng cho điều gì cả. Chúng chỉ có nghĩa là Đức đang cầm cái bình trên tay còn Linh thì không. Trong bài toán này, người mô tả kỹ hơn không nên bị phạt vì đã mô tả kỹ.

Đảo chiều thì càng rõ: `coverage(B, A)` = 2 / 7 = **0,286**. Con số này trả lời một câu hỏi khác — "bao nhiêu phần những gì Đức viết có trong tin của Linh" — và câu hỏi đó không phải câu hỏi ta cần.

### Vậy khi nào dùng cái nào

| Câu hỏi bạn đang hỏi | Phép đo |
|---|---|
| Mô tả ngắn của người mất có được nội dung tin nhặt được bao phủ không | `coverage(lost, found)` |
| Hai mô tả có độ dài tương đương giống nhau đến đâu | `jaccard` |
| Hai tập có phải một không, không thiên vị bên nào | `jaccard` |
| Một truy vấn tìm kiếm ngắn có khớp một tài liệu dài không | `coverage(query, doc)` |

LostLink không chọn một trong hai. Nó dùng cả ba phép đo với trọng số khác nhau, và mục 23.10 sẽ ghép chúng lại.

Bộ test khoá lại đúng sự khác biệt này bằng một `it` duy nhất, và đây là kiểu test nên học thuộc:

```ts
// tests/text-vi.test.ts — trích
  it('coverage không phạt bên mô tả dài hơn, còn jaccard thì có', () => {
    const short = new Set(['binh', 'nuoc'])
    const long = new Set(['binh', 'nuoc', 'giu', 'nhiet', 'sticker', 'meo', 'xanh'])
    expect(coverage(short, long)).toBe(1)
    expect(jaccard(short, long)).toBeLessThan(1)
  })
```

Test không khẳng định Jaccard bằng bao nhiêu. Nó khẳng định `coverage` bằng 1 và `jaccard` nhỏ hơn 1 — tức khẳng định **quan hệ** giữa hai phép đo. Nếu sau này ai đó đổi cách tính Jaccard, con số sẽ đổi nhưng quan hệ phải còn.

---

## 23.9 `levenshtein`: đếm số phép sửa, và biết lúc nào nên bỏ cuộc

Rào thứ tư là lỗi gõ. `"casiio"` và `"casio"` không bằng nhau nhưng rõ ràng là một từ.

Cách đo tiêu chuẩn là **khoảng cách Levenshtein** — số phép sửa ít nhất để biến chuỗi này thành chuỗi kia, với ba loại phép sửa: thêm một ký tự, xoá một ký tự, đổi một ký tự thành ký tự khác. `"casio"` sang `"casiio"` cần đúng một phép thêm, nên khoảng cách là 1.

```ts
// src/lib/text-vi.ts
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
```

Bản này khác bản trong sách giáo khoa ở ba chỗ, và cả ba đều đáng học.

**Dòng 2 — thoát ngay khi hai chuỗi bằng nhau.** Trường hợp phổ biến nhất, và nó tránh cả việc cấp phát hai mảng.

**Dòng 3 — chặn theo độ dài.** Nếu hai chuỗi lệch nhau về độ dài hơn `maxDistance` thì khoảng cách chắc chắn lớn hơn `maxDistance`, vì mỗi phép thêm hoặc xoá chỉ đổi độ dài được một đơn vị. Kiểm tra này tốn hai phép trừ và cắt bỏ phần lớn các cặp không liên quan.

**Hai mảng thay cho một ma trận.** Thuật toán kinh điển dựng một bảng hai chiều kích thước `(|a|+1) × (|b|+1)`. Nhưng để tính một hàng, bạn chỉ cần hàng ngay trước nó. Giữ hai mảng `previous` và `current` rồi hoán đổi chúng sau mỗi hàng cho ra cùng kết quả với bộ nhớ tuyến tính thay vì bình phương. Ba dòng cuối vòng lặp làm việc hoán đổi ấy, và chúng tái sử dụng mảng cũ thay vì cấp phát mảng mới.

**Dừng sớm giữa chừng.** `rowMin` theo dõi giá trị nhỏ nhất của hàng vừa tính. Khoảng cách cuối cùng không bao giờ nhỏ hơn giá trị nhỏ nhất của bất kỳ hàng nào đã tính — đây là một tính chất của thuật toán. Vậy nếu `rowMin` đã vượt `maxDistance`, ta biết chắc kết quả sẽ vượt, và trả về `maxDistance + 1` ngay.

Giá trị trả về khi dừng sớm là `maxDistance + 1` chứ không phải khoảng cách thật, và đó là một hợp đồng cần nhớ. Hàm này trả lời câu hỏi "khoảng cách là bao nhiêu, nếu nó không quá `maxDistance`", chứ không trả lời "khoảng cách chính xác là bao nhiêu". Bộ test ghi rõ hợp đồng ấy:

```ts
// tests/text-vi.test.ts — trích
  it('dừng sớm khi vượt ngưỡng thay vì tính hết', () => {
    // Hai chuỗi khác hẳn nhau: hàm trả về maxDistance + 1 chứ không trả số thật.
    expect(levenshtein('binh nuoc', 'sach giao khoa', 2)).toBe(3)
  })
```

Khoảng cách thật giữa hai chuỗi ấy lớn hơn 3 nhiều. Hàm trả về 3 vì `maxDistance` là 2. Một người đọc code mà không biết hợp đồng này sẽ tưởng hàm sai.

Dấu chấm than sau `previous[j]!` là **non-null assertion** của TypeScript — lời khẳng định "tôi biết giá trị này không phải `undefined`". Nó cần thiết vì dự án bật `noUncheckedIndexedAccess`, chế độ khiến mọi phép truy cập mảng theo chỉ số đều có kiểu `number | undefined`. Ở đây ta biết chỉ số luôn hợp lệ vì mảng được cấp phát đúng độ dài, nhưng compiler thì không suy ra được điều đó.

---

## 23.10 `isFuzzyEqual` và `fuzzyCoverage`

Có khoảng cách rồi, cần một ngưỡng để nói "gần giống thì tính là giống".

```ts
// src/lib/text-vi.ts
/** Hai token coi là "gần giống" khi Levenshtein <= ngưỡng theo độ dài. */
export function isFuzzyEqual(a: string, b: string): boolean {
  if (a === b) return true
  const maxLen = Math.max(a.length, b.length)
  if (maxLen < 4) return false
  const threshold = maxLen <= 6 ? 1 : 2
  return levenshtein(a, b, threshold) <= threshold
}
```

Ngưỡng thay đổi theo độ dài từ, và đó là điểm cốt lõi:

| Độ dài từ dài hơn | Cho phép sai | Vì sao |
|---|---|---|
| Dưới 4 ký tự | 0 — phải khớp tuyệt đối | `do` và `da` chỉ cách nhau một phép sửa nhưng là hai từ khác hẳn |
| 4 tới 6 ký tự | 1 | `casio` và `casiio` |
| Trên 6 ký tự | 2 | `dien thoai` và `dien thoia` |

Quy tắc ngầm bên dưới: một phép sửa trên một từ hai ký tự làm đổi 50% nội dung, còn một phép sửa trên một từ mười ký tự chỉ đổi 10%. Ngưỡng cố định sẽ quá chặt với từ dài và quá lỏng với từ ngắn.

Hai `it` trong bộ test khoá đúng hai đầu của thang này:

```ts
// tests/text-vi.test.ts — trích
  it('chấp nhận sai một ký tự ở từ ngắn', () => {
    expect(isFuzzyEqual('casio', 'casiio')).toBe(true)
  })

  it('không chấp nhận với từ quá ngắn, vì dễ nhầm sang từ khác hẳn', () => {
    expect(isFuzzyEqual('do', 'da')).toBe(false)
  })
```

Cuối cùng là hàm ghép hai ý tưởng lại:

```ts
// src/lib/text-vi.ts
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
```

Cấu trúc giống `coverage`, khác ở ba điểm.

**Khớp chính xác được 1 điểm, khớp gần giống được 0,7 điểm.** Con số 0,7 là một quy ước tuỳ ý chứ không phải hằng số tự nhiên. Nó nói: lỗi gõ có thật và đáng được tính, nhưng không được tính ngang với khớp chính xác. Bạn đổi nó thành 0,8 hay 0,6 thì hệ thống vẫn chạy, chỉ khác độ nhạy.

**Câu `continue` sau khi khớp chính xác** là chỗ mà chú thích "chỉ dùng cho phần token chưa khớp chính xác" trở thành code. Token đã khớp thì không cần quét mảng để tìm từ gần giống, và quét thừa như vậy là O(n²) không đổi lấy gì.

**`Math.min(1, ...)`** ở cuối. Không có nó, hàm không thể vượt 1 với công thức hiện tại, nhưng phép chặn ở đây là một tấm lưới an toàn: nếu ai đó sau này đổi 0,7 thành 1,2 vì lý do nào đó, giá trị trả về vẫn nằm trong khoảng hợp lệ và tầng chấm điểm không bị vỡ.

Chi phí xấu nhất của hàm này là O(|needle| × |haystack| × độ dài chuỗi), và đó là lý do nó chỉ là một trong ba phép đo chứ không phải phép đo duy nhất. Với hai tập 60 phần tử, phần lớn token khớp chính xác và thoát sớm; chỉ những token không khớp mới trả giá.

---

## 23.11 Ghép ba phép đo lại

Ba phép đo cho ba con số. Tầng chấm điểm ở Chương 24 gộp chúng thành một:

```ts
// src/server/matching/score.ts — trích từ scoreKeyword
  // Ba cách đo, lấy trung bình có trọng số.
  //   coverage: bao nhiêu phần mô tả của người mất xuất hiện ở tin nhặt được
  //   jaccard:  hai mô tả giống nhau đến đâu khi xét cả hai chiều
  //   fuzzy:    tha cho lỗi gõ
  const cov = coverage(a, b)
  const jac = jaccard(a, b)
  const fuz = fuzzyCoverage(a, b)
  const raw = Math.min(1, cov * 0.5 + jac * 0.2 + fuz * 0.3)
```

Ba trọng số, và mỗi con số là một câu trả lời cho câu hỏi "phép đo này đáng tin đến đâu trong bài toán của chúng ta".

`coverage` nặng nhất, 0,5, vì nó trả lời đúng câu hỏi cần hỏi: mô tả của người mất có được tin nhặt được bao phủ không.

`jaccard` nhẹ nhất, 0,2, vì nó phạt sự chênh lệch độ dài — thứ vốn bình thường ở đây. Không bỏ hẳn nó vì nó vẫn mang một thông tin mà `coverage` không có: khi hai mô tả gần bằng nhau về độ dài và trùng nhau nhiều, Jaccard cao, và đó là một tín hiệu thật.

`fuzzy` đứng giữa, 0,3. Lỗi gõ có thật, nhưng một cặp khớp nhờ lỗi gõ thì kém chắc chắn hơn một cặp khớp chính xác.

Áp vào ví dụ ở mục 23.8, với hai tập nhỏ chưa mở rộng synonym: `cov = 0,667`, `jac = 0,250`, còn `fuz` cũng bằng 0,667 vì không token nào trong ba token của A gần giống một token nào của B mà chưa khớp chính xác.

```text
raw = 0,667 × 0,5 + 0,250 × 0,2 + 0,667 × 0,3
    = 0,3335 + 0,0500 + 0,2001
    = 0,5836
```

Với tập đã mở rộng synonym thì con số cao hơn hẳn, vì `giu` và `nhiet` của bên A gặp `giu` và `nhiet` của bên B — đó chính là phần chênh lệch từ 0,3962 lên 0,5812 ở bảng mục 23.6.

---

## 23.12 Bài tập tính tay

Làm ba bài này bằng giấy bút trước khi chạy code. Đáp án nằm ngay sau, nhưng che nó lại đã.

**Bài 1.** Cho hai tập:

```text
A = { but, bi, xanh }
B = { but, bi, xanh, muc, thuy, tinh, nap, trong }
```

Tính `coverage(A, B)`, `coverage(B, A)`, và `jaccard(A, B)`. Rồi trả lời: nếu A là tin báo mất và B là tin nhặt được, con số nào bạn nên đưa vào công thức chấm điểm?

**Bài 2.** Cho chuỗi `"Áo khoác đồng phục"`. Viết ra kết quả sau từng bước: `deaccent`, `stripPunctuation`, `tokenize`. Rồi liệt kê các bigram sẽ được sinh ra. Cuối cùng, tra `SYNONYM_GROUPS` ở mục 23.5 và cho biết bigram nào có mặt trong bảng.

**Bài 3.** Tính `levenshtein('casio', 'casino', 2)` bằng cách vẽ bảng hai chiều. Rồi trả lời: `isFuzzyEqual('casio', 'casino')` cho ra gì, và vì sao?

---

**Đáp án bài 1.** `coverage(A, B) = 3/3 = 1,000`. `coverage(B, A) = 3/8 = 0,375`. `jaccard(A, B) = 3 / (3 + 8 − 3) = 3/8 = 0,375`. Con số nên dùng là `coverage(A, B)` — mọi thứ người mất viết đều có trong tin nhặt được, và năm chi tiết thêm của người nhặt không phải bằng chứng chống lại.

**Đáp án bài 2.** `deaccent` cho `"ao khoac dong phuc"`. `stripPunctuation` không đổi gì vì không có dấu câu. `tokenize` giữ cả bốn token — không từ nào nằm trong `STOPWORDS`, tất cả đều từ hai ký tự trở lên — nên `tokens = [ao, khoac, dong, phuc]`. Bigram: `'ao khoac'`, `'khoac dong'`, `'dong phuc'`. Trong bảng có `'ao khoac'` (nhóm thứ năm) và có `'ao dong phuc'` — nhưng `'ao dong phuc'` là **trigram**, ba từ, nên nó không bao giờ được tra tới bằng cơ chế bigram hiện tại. Đó là một hạn chế thật của thiết kế: mọi khoá ba từ trở lên trong `SYNONYM_GROUPS` chỉ tra được qua các từ đơn của chúng, không tra được nguyên cụm.

**Đáp án bài 3.** `levenshtein('casio', 'casino', 2)` bằng 1 — chèn thêm chữ `n`. `isFuzzyEqual('casio', 'casino')` cho `true`, vì `maxLen` bằng 6 nên `threshold` bằng 1, và 1 ≤ 1. Đây là một **false positive** — hai từ khác nghĩa hẳn bị coi là gần giống — và nó minh hoạ giới hạn của mọi phép đo dựa trên ký tự. Trong ngữ cảnh LostLink thì tác hại nhỏ: một token khớp nhầm chỉ cộng 0,7 vào tử số của `fuzzyCoverage`, mà `fuzzyCoverage` chỉ chiếm 0,3 trong `keyword_raw`, mà `keyword_raw` chỉ chiếm 0,30 trong điểm cuối.

---

## 23.13 Bộ test thật

Mở `tests/text-vi.test.ts`. Đầu file có một đoạn đáng đọc trước khi đọc bất kỳ `it` nào:

```ts
// tests/text-vi.test.ts — chú thích đầu file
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
```

Quy ước đặt tên ấy đáng bắt chước. So sánh hai cách viết tên test:

```text
it('deaccent works')                                        ← không nói được gì
it('xử lý được chữ đ, thứ mà cách dùng NFD không làm được')  ← nói đủ cả hành vi lẫn lý do
```

Khi bộ test chạy trong CI và một dòng chuyển sang đỏ, dòng chữ ấy là thứ duy nhất bạn nhìn thấy đầu tiên. Đặt tên tốt là viết tài liệu cho lúc hệ thống hỏng.

Bộ test có mười nhóm `describe`, mỗi nhóm ứng với một hàm hoặc một cặp hàm. Chạy nó:

```bash
# chạy trong thư mục lostlink-school/
npm run test -- text-vi
```

Ba nhóm test đáng học nhất, vì mỗi nhóm minh hoạ một kỹ thuật khác nhau.

**Nhóm thứ nhất — kiểm giá trị cụ thể.** Dùng khi hàm có đầu ra xác định và ngắn: `expect(deaccent('Bình giữ nhiệt')).toBe('binh giu nhiet')`. Loại này rõ ràng nhất và cũng dễ vỡ nhất khi bạn đổi logic.

**Nhóm thứ hai — kiểm quan hệ.** Dùng khi con số cụ thể không quan trọng bằng thứ tự giữa các con số. Test `coverage không phạt bên mô tả dài hơn, còn jaccard thì có` ở mục 23.8 là ví dụ. Chương 24 dùng chiến lược này cho gần như toàn bộ bộ test chấm điểm.

**Nhóm thứ ba — kiểm bất biến.** Dùng khi bạn muốn khoá một tính chất phải luôn đúng bất kể đầu vào:

```ts
// tests/text-vi.test.ts — trích
  it('không vượt quá giới hạn để row không phình vô hạn', () => {
    const long = Array.from({ length: 200 }, (_, i) => `tu${i}`).join(' ')
    expect(keywordList(long).length).toBeLessThanOrEqual(64)
  })

  it('trả về mảng không trùng lặp', () => {
    const list = keywordList('bình bình bình nước nước')
    expect(new Set(list).size).toBe(list.length)
  })
```

Test đầu dựng một chuỗi 200 từ giả rồi khẳng định đầu ra không quá 64 phần tử. Test sau khẳng định không có phần tử trùng, bằng một mẹo gọn: đưa mảng vào một `Set` rồi so kích thước — nếu có phần tử trùng, `Set` sẽ nhỏ hơn.

Và một nhóm nữa, nhóm kiểm chính cái cầu nối mà cả chương này dựng lên:

```ts
// tests/text-vi.test.ts — trích
  it('nối được hai cách gọi khác nhau của cùng một vật', () => {
    const lost = expandTokens(tokenize('bình nước màu xanh'))
    const found = expandTokens(tokenize('bình giữ nhiệt xanh dương'))
    // Sau khi mở rộng, hai tập phải giao nhau.
    const shared = [...lost].filter((token) => found.has(token))
    expect(shared.length).toBeGreaterThan(0)
  })
```

Test này không nói giao nhau bao nhiêu phần tử, chỉ nói phải lớn hơn 0. Nếu ai đó xoá một nhóm khỏi `SYNONYM_GROUPS`, hoặc đảo lại thứ tự chèn trong `expandTokens` mà quên hậu quả, hoặc thêm `nuoc` vào `STOPWORDS`, test này đỏ và tên của nó nói đúng cái gì vừa hỏng.

> **TỪ HỆ THỐNG THẬT.** Ba mươi nhóm synonym trong `SYNONYM_GROUPS` không phải là kết quả của một buổi ngồi nghĩ. Chúng đến từ danh sách 14 giá trị của enum `Category` trong `prisma/schema.prisma` — mỗi loại đồ hay bị mất được ít nhất một nhóm — cộng với 12 giá trị của enum `ColorTag`. Nếu bạn thêm một `Category` mới vào schema, hãy thêm một nhóm synonym tương ứng trong cùng lần sửa. Hai file ấy không có ràng buộc kỹ thuật nào buộc chúng khớp nhau; chỉ có kỷ luật của người viết.

---

## 23.14 Tự kiểm tra

1. Vì sao `normalize` phải gọi `normalize('NFC')` trước khi `toLowerCase()`? Chuyện gì xảy ra nếu bỏ bước đó, và bạn nhận được thông báo lỗi nào?
2. Chỉ ra chữ cái tiếng Việt duy nhất làm cách bỏ dấu bằng `normalize('NFD').replace(/\p{Diacritic}/gu, '')` thất bại. Giải thích lý do bằng khái niệm code point.
3. `stripPunctuation` thay ký tự lạ bằng một khoảng trắng chứ không xoá hẳn. Cho một ví dụ mà hai cách làm cho ra kết quả khác nhau, và nói cách nào đúng hơn cho LostLink.
4. Danh sách `STOPWORDS` có 60 từ và chú thích nói nó ngắn có chủ đích. Nêu phép thử để quyết định một từ có nên vào danh sách hay không, rồi áp phép thử đó cho ba từ: `cai`, `nuoc`, `mat`.
5. Trong `SYNONYM_INDEX`, vì sao nhánh `else` viết `new Set(set)` chứ không viết `set`? Mô tả lỗi sẽ xảy ra nếu viết `set`.
6. `expandTokens` chèn phần tử theo thứ tự unigram, synonym, bigram. Giải thích vì sao thứ tự đó quan trọng dù `Set` là tập hợp không có thứ tự về mặt toán học.
7. Với mô tả `"Bình nước màu xanh"`, tập keyword có 23 phần tử. Liệt kê 4 phần tử đến từ bước tra synonym mà nếu thiếu chúng thì tin này không bao giờ ghép được với `"Bình giữ nhiệt xanh dương"`.
8. Viết công thức của `jaccard` và của `coverage`. Với `A = {a, b}` và `B = {a, b, c, d, e}`, tính cả hai theo cả hai chiều.
9. Bạn đang làm ô tìm kiếm cho trang danh sách: người dùng gõ hai chữ, hệ thống so với mô tả dài của từng tin. Dùng `coverage` hay `jaccard`, và tham số nào là `needle`?
10. `levenshtein('binh nuoc', 'sach giao khoa', 2)` trả về 3. Con số 3 có phải khoảng cách thật không? Giải thích hợp đồng của hàm này.
11. Nêu hai kỹ thuật giúp `levenshtein` không phải tính hết ma trận, và nói mỗi kỹ thuật cắt bỏ loại đầu vào nào.
12. `isFuzzyEqual` dùng ba ngưỡng theo độ dài. Vì sao từ dưới 4 ký tự phải khớp tuyệt đối? Cho một ví dụ hỏng nếu nới ngưỡng đó.
13. Trong `fuzzyCoverage`, câu `continue` sau khi khớp chính xác giúp gì? Bỏ nó đi thì chi phí đổi thế nào?
14. Giải thích công thức `cov * 0.5 + jac * 0.2 + fuz * 0.3` cho một bạn chưa đọc chương này: mỗi hệ số nói lên điều gì về mức tin cậy của phép đo tương ứng?
15. Kể lại câu chuyện giới hạn 40 phần tử bằng bốn câu: hiện tượng là gì, nguyên nhân ở đâu, vì sao không có test nào bắt được, và cách sửa gồm hai phần nào.

---

## 23.15 Prompt cho chương này

### Prompt 1 — Viết hàm bỏ dấu tiếng Việt

```text
# ROLE
Bạn là engineer viết thư viện xử lý ngôn ngữ tiếng Việt, quen với những chỗ
Unicode xử lý tiếng Việt khác với các ngôn ngữ Latin khác.

# CONTEXT
Dự án LostLink School — hệ thống báo mất và trả lại đồ thất lạc trong trường
học Việt Nam. TypeScript 5.9 chế độ strict, có bật noUncheckedIndexedAccess.
File đích: src/lib/text-vi.ts. File này là hàm thuần, không import gì từ
database, không gọi mạng, dùng được từ cả server lẫn trình duyệt.
Dữ liệu đầu vào là mô tả món đồ do học sinh gõ trên điện thoại. Chuỗi có thể
tới từ nhiều bộ gõ khác nhau, nên cùng một chữ có thể ở dạng tổ hợp
(một code point) hoặc dạng tách rời (chữ cái cộng ký tự dấu).
Chữ đ trong tiếng Việt là một chữ cái riêng ở Unicode (U+0111), không phải
chữ d cộng một dấu phụ.

# GOAL
Viết hai hàm export: normalize(input: string): string và
deaccent(input: string): string.
Kết quả cuối cùng là deaccent('Đường Bình') trả về đúng chuỗi 'duong binh',
và deaccent của một chuỗi ở dạng tách rời bằng deaccent của chính chuỗi đó ở
dạng tổ hợp.

# CONSTRAINTS
- Không dùng thư viện ngoài; không thêm dependency nào
- Không dùng normalize('NFD') kết hợp regex \p{Diacritic} để bỏ dấu
- Không dùng vòng lặp lồng nhau trên chuỗi
- Không đổi tên hai hàm, không thêm tham số

# RULES
1. Dòng đầu của khối code là comment ghi đường dẫn file.
2. normalize phải gọi String.prototype.normalize với dạng NFC, rồi thường hoá,
   rồi cắt khoảng trắng hai đầu — theo đúng thứ tự đó.
3. deaccent phải gọi normalize trước, rồi tra một bảng Record<string, string>
   ánh xạ từng ký tự tiếng Việt về ASCII.
4. Bảng ánh xạ chỉ chứa chữ thường, và phải có đủ mọi tổ hợp dấu của
   a ă â e ê i o ô ơ u ư y, cộng chữ đ.
5. Ký tự không có trong bảng thì giữ nguyên, dùng toán tử ?? chứ không dùng ||.
6. Trên mỗi hàm có một khối JSDoc ngắn; JSDoc của deaccent phải nêu lý do
   không dùng cách NFD cộng regex.

# OUTPUT
Trả về đúng một khối code TypeScript chứa bảng ánh xạ và hai hàm.
Không kèm lời dẫn, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Bảng có dòng ánh xạ chữ đ về d
- [ ] Không có chuỗi 'NFD' ở bất kỳ đâu trong output
- [ ] normalize gọi đúng ba bước theo đúng thứ tự
- [ ] Dùng ?? chứ không dùng || ở chỗ tra bảng
- [ ] Đếm lại bảng: đủ 17 biến thể của a, 11 của e, 5 của i, 17 của o,
      11 của u, 5 của y, và 1 dòng cho đ
```

**Vì sao prompt này viết như vậy.** Đoạn CONTEXT nói thẳng "chữ đ là một chữ cái riêng ở Unicode (U+0111)" thay vì chỉ ra lệnh "phải xử lý được chữ đ", và đó là khác biệt quyết định. Mô hình được huấn luyện trên rất nhiều code bỏ dấu bằng NFD cộng regex, vì cách đó đúng cho tiếng Pháp, tiếng Tây Ban Nha, tiếng Bồ Đào Nha — gần như mọi ngôn ngữ Latin trừ tiếng Việt. Đưa **sự thật kỹ thuật** vào CONTEXT khiến mô hình tự suy ra rằng cách quen thuộc không dùng được ở đây; chỉ cấm suông trong CONSTRAINTS thì nó sẽ tìm một biến thể khác của cùng cách làm sai, ví dụ NFD cộng một regex tự chế. Câu về "nhiều bộ gõ khác nhau" trong CONTEXT tồn tại để mô hình không bỏ bước NFC — bước đó trông thừa với người không biết vấn đề, và là thứ đầu tiên bị cắt khi mô hình cố viết gọn. RULES số 5 nói rõ `??` chứ không `||` vì hai toán tử cho cùng kết quả ở đây nhưng khác nghĩa, và một code review nghiêm túc sẽ hỏi tại sao. EVALUATION cuối cùng bắt đếm số dòng theo từng nguyên âm: bảng dài 67 dòng là chỗ mô hình rất hay bỏ sót vài biến thể hiếm như `ẵ` hay `ự`, và một checklist đếm được là cách duy nhất bắt được chuyện đó mà không cần chạy code.

### Prompt 2 — Viết bước mở rộng synonym, có tính tới giới hạn cắt

```text
# ROLE
Bạn là engineer làm search relevance, quen với việc một tham số nhỏ ở tầng
lưu trữ có thể vô hiệu hoá cả một bước xử lý ở tầng trên.

# CONTEXT
Dự án LostLink School. TypeScript 5.9 strict. File src/lib/text-vi.ts.
Đã có sẵn trong file:
  - tokenize(input: string): string[] — cắt token, bỏ dấu, bỏ stopword
  - SYNONYM_GROUPS: string[][] — 30 nhóm từ đồng nghĩa đã bỏ dấu; nhiều phần
    tử là cụm hai từ, ví dụ 'binh nuoc', 'may tinh', 'giu nhiet'
  - SYNONYM_INDEX: Map<string, Set<string>> — index ngược đã dựng sẵn, tra
    được cả từ đơn lẫn nguyên cụm
Kết quả của bước mở rộng sẽ đi qua keywordList(input, limit = 64), hàm này
làm [...keywordSet(input)].slice(0, limit) rồi lưu vào cột Postgres text[].
Trong JavaScript, việc trải một Set thành mảng giữ nguyên thứ tự các phần tử
đã được chèn vào Set. Vì vậy phần tử chèn sau cùng là phần tử bị slice cắt
mất trước tiên.
Trong pipeline này, synonym mang nhiều tín hiệu hơn bigram: bigram chỉ là hai
từ liền nhau trong cùng một câu, còn synonym nối được hai cách gọi khác nhau
của cùng một vật.

# GOAL
Viết hàm expandTokens(tokens: string[]): Set<string>.
Kết quả cuối cùng là expandTokens(tokenize('bình nước màu xanh')) chứa cả
'giu' lẫn 'nhiet', và khi tập bị cắt còn 40 phần tử đầu thì phần bị mất là
bigram chứ không phải synonym.

# CONSTRAINTS
- Không sửa tokenize, SYNONYM_GROUPS hay SYNONYM_INDEX
- Không dùng thư viện ngoài
- Không trả về mảng; phải trả về Set
- Không sinh trigram hay n-gram bậc cao hơn 2

# RULES
1. Dòng đầu của khối code là comment ghi đường dẫn file.
2. Thứ tự chèn phải là: unigram trước, rồi synonym, rồi bigram sau cùng.
3. Bigram phải được sinh trước bước tra synonym, vì nhiều khoá trong bảng là
   cụm hai từ và phải tra được bằng nguyên cụm.
4. Vòng tra synonym chạy trên hợp của unigram và bigram, nhưng kết quả tra
   được chèn vào Set trước khi bigram được chèn.
5. Có một comment trong thân hàm giải thích vì sao thứ tự chèn quan trọng,
   nhắc tới giới hạn cắt của keywordList.
6. Có JSDoc trên hàm nêu lý do trả về Set thay vì mảng.

# OUTPUT
Trả về đúng một khối code TypeScript chứa một hàm expandTokens.
Sau khối code, thêm một bảng Markdown hai cột: bước, và số phần tử được thêm
vào khi chạy với đầu vào ['binh','nuoc','mau','xanh'].
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Bigram được đẩy vào Set ở vòng lặp CUỐI CÙNG của hàm
- [ ] Vòng tra synonym có đọc cả bigram, dù bigram chưa nằm trong Set
- [ ] Điều kiện sinh bigram là i < tokens.length - 1, không phải length
- [ ] Có comment trong thân hàm nhắc tới giới hạn cắt
- [ ] Hàm không sửa mảng tokens đầu vào
```

**Vì sao prompt này viết như vậy.** Bài toán ở đây có một cái bẫy mà mô hình gần như chắc chắn rơi vào nếu không được cảnh báo: viết bản gọn nhất là dựng `Set` rồi thêm bigram rồi duyệt `[...out]` để tra synonym — bản đầu tiên trong lịch sử của chính file này. Bản đó **đúng về mặt tập hợp** và sai về mặt thứ tự, nên không một cách kiểm tra thông thường nào phát hiện ra. Vì vậy CONTEXT phải nói ba sự thật liên tiếp: `Set` giữ thứ tự chèn, `slice` cắt từ cuối, và synonym có giá trị hơn bigram. Ba câu ấy hợp lại thành một lập luận đầy đủ, và mô hình suy ra được kết luận thay vì phải nhận lệnh. RULES số 3 và số 4 tách bạch hai chuyện dễ lẫn: bigram phải **được sinh** trước bước tra, nhưng phải **được chèn** sau bước tra. Không tách rõ thì mô hình sẽ hiểu thành một trong hai và làm sai một nửa. Yêu cầu về bảng đếm số phần tử trong OUTPUT là một cái bẫy ngược dành cho mô hình: muốn điền được bảng, nó phải chạy thuật toán trong đầu, và một hàm viết sai thứ tự sẽ lộ ra ngay ở dòng cuối bảng. EVALUATION có mục kiểm điều kiện `i < tokens.length - 1` vì đó là lỗi lệch một đơn vị kinh điển, và hậu quả của nó — một bigram kết thúc bằng chữ `undefined` — không gây exception mà chỉ âm thầm làm bẩn dữ liệu.

### Prompt 3 — Viết bộ test cho pipeline

```text
# ROLE
Bạn là engineer viết test cho thư viện xử lý văn bản, ưu tiên test mô tả
hành vi hơn test bám vào con số cụ thể.

# CONTEXT
Dự án LostLink School. Vitest 4, cấu hình ở vitest.config.ts với alias '@'
trỏ tới thư mục src. File test đặt tại tests/text-vi.test.ts.
Module cần test là src/lib/text-vi.ts, export các hàm:
normalize, deaccent, stripPunctuation, toSearchText, tokenize, expandTokens,
keywordSet, keywordList, jaccard, coverage, levenshtein, isFuzzyEqual,
fuzzyCoverage, truncate, slugify.
Ba tính chất của thư viện mà test phải khoá lại:
  - deaccent xử lý được chữ đ, và cho cùng kết quả với chuỗi ở dạng NFC lẫn NFD
  - danh sách stopword ngắn có chủ đích: từ 'nuoc' PHẢI còn lại sau tokenize,
    vì bỏ nó thì cụm 'bình nước' mất một nửa tín hiệu
  - coverage không phạt bên mô tả dài hơn, còn jaccard thì có
levenshtein(a, b, maxDistance) trả về maxDistance + 1 khi khoảng cách thật
vượt ngưỡng, chứ không trả về khoảng cách thật.

# GOAL
Viết file test đầy đủ cho module trên.
Kết quả cuối cùng là `npm run test -- text-vi` chạy xanh, và mỗi tên test đọc
lên thành một câu tiếng Việt hoàn chỉnh mô tả hành vi.

# CONSTRAINTS
- Chỉ dùng describe, it, expect từ vitest; không dùng thư viện assert khác
- Không mock gì cả — mọi hàm đều là hàm thuần
- Không viết test khẳng định một điểm số bằng đúng một con số thập phân
- Không dùng snapshot test

# RULES
1. Dòng đầu là comment ghi đường dẫn file, sau đó là khối JSDoc nêu quy ước
   đặt tên test của file.
2. Mỗi describe ứng với một hàm hoặc một cặp hàm liên quan.
3. Tên mỗi it viết bằng tiếng Việt, mô tả hành vi chứ không mô tả hàm.
   Ví dụ đạt: 'bỏ token ngắn hơn hai ký tự'.
   Ví dụ không đạt: 'tokenize works'.
4. Với ba tính chất nêu ở CONTEXT, mỗi tính chất có ít nhất một test riêng,
   và test đó có comment giải thích vì sao tính chất ấy quan trọng.
5. Với các phép đo, ưu tiên khẳng định quan hệ (toBeGreaterThan,
   toBeLessThan) thay vì khẳng định giá trị.
6. Có ít nhất một test kiểm bất biến: keywordList không vượt giới hạn với đầu
   vào rất dài, và mảng trả về không có phần tử trùng.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung file test.
Không kèm lời dẫn, không giải thích ngoài code và comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có test cho chữ đ, và test so sánh NFC với NFD
- [ ] Có test khẳng định 'nuoc' còn lại sau tokenize
- [ ] Có test đặt coverage và jaccard cạnh nhau trên cùng một cặp tập
- [ ] Test cho levenshtein dừng sớm khẳng định maxDistance + 1, không khẳng
      định khoảng cách thật
- [ ] Không có expect nào so sánh bằng với một số thập phân nhiều chữ số
- [ ] Mọi tên it đọc lên thành câu tiếng Việt hoàn chỉnh
```

**Vì sao prompt này viết như vậy.** Ba gạch đầu dòng "tính chất phải khoá lại" trong CONTEXT là phần đáng học nhất của prompt này. Nếu chỉ nói "viết test cho module này", mô hình sẽ sinh ra ba chục test đều đặn và nhạt: mỗi hàm một test hạnh phúc, một test đầu vào rỗng. Bộ test ấy chạy xanh và không chặn được lỗi nào đáng chặn. Cách chữa là nói thẳng **những thay đổi nào trong tương lai sẽ gây hại**, vì một bộ test tốt là một bộ test được viết cho lần sửa sáu tháng sau chứ không cho hôm nay. CONSTRAINTS "không viết test khẳng định một điểm số bằng đúng một con số thập phân" chặn thói quen chép giá trị đang chạy vào `expect` — bộ test kiểu đó đỏ mỗi lần bạn tinh chỉnh trọng số, và sau ba lần đỏ oan thì người ta bắt đầu sửa test cho khớp code thay vì đọc xem code sai gì. RULES số 3 kèm hai ví dụ đối chiếu vì "tên test mô tả hành vi" là một yêu cầu trừu tượng mà mô hình rất hay hiểu thành "tên test dài hơn"; một cặp đạt/không đạt đặt cạnh nhau hiệu chỉnh được điều đó chỉ trong hai dòng. RULES số 4 buộc có comment giải thích lý do, và đó là phần phục vụ người đọc chứ không phục vụ máy: một test đỏ kèm một câu giải thích tại sao nó tồn tại sẽ được sửa đúng cách, còn một test đỏ trần trụi thì hay bị xoá.

---

## 23.16 Nếu bị kẹt

**`deaccent('đen')` trả về `'đen'`.** Bảng `VN_CHAR_MAP` thiếu dòng `đ: 'd'`, hoặc bạn đang dùng cách NFD cộng regex. Đây là lỗi số một của chương. Mở lại mục 23.3.

**Hai chuỗi nhìn giống hệt nhau nhưng `toSearchText` cho ra hai kết quả khác nhau.** Một trong hai đang ở dạng tách rời còn bạn quên gọi `normalize('NFC')`. Kiểm nhanh trong terminal: `node -e "console.log('bình'.length)"` — nếu in ra 5 thay vì 4 thì chuỗi đó đang ở dạng tách rời.

**`tokenize` trả về mảng rỗng với một câu có chữ.** Nhiều khả năng mọi token đều dưới hai ký tự sau khi cắt dấu câu, hoặc mọi token đều nằm trong `STOPWORDS`. Thử với `"bình nước"` — nếu vẫn rỗng thì `STOPWORDS` của bạn đang chứa `binh` hoặc `nuoc`, và bạn đã chép nhầm một danh sách stopword tiếng Việt tổng quát từ trên mạng.

**`expandTokens` không chứa `giu` và `nhiet` khi đầu vào là `"bình nước"`.** Ba khả năng theo thứ tự phổ biến. Một: `SYNONYM_INDEX` chưa được dựng vì bạn để vòng lặp dựng index bên trong một hàm thay vì ở cấp cao nhất của module. Hai: bạn chỉ ghi khoá là nguyên cụm mà quên ghi khoá là từng từ, nên tra `binh` không ra gì. Ba: bạn ghi synonym còn dấu trong `SYNONYM_GROUPS`, nên token đã bỏ dấu không bao giờ khớp.

**Cột `keywords` trong database chỉ toàn bigram, không có từ tiếng Anh nào.** Đây chính xác là lỗi ở mục 23.6. Kiểm hai chỗ: thứ tự chèn trong `expandTokens`, và giá trị mặc định của `limit` trong `keywordList`. Sửa xong phải chạy lại `npm run db:reset`, vì dữ liệu cũ trong database không tự tính lại.

**`jaccard` trả về `NaN`.** Một trong hai tập rỗng và bạn đã bỏ dòng kiểm ở đầu hàm. `NaN` không gây exception mà lan ra toàn bộ phép cộng có trọng số ở Chương 24, nên hãy chặn nó ngay tại đây.

**`levenshtein` trả về một số nhỏ hơn bạn tính tay.** Kiểm lại vị trí của dòng `if (rowMin > maxDistance) return maxDistance + 1`. Nó phải nằm **sau** vòng lặp trong, không nằm bên trong nó — đặt sai chỗ thì hàm thoát giữa một hàng chưa tính xong và trả về số vô nghĩa.

**Test `không đổi kết quả khi chuỗi đã ở dạng tổ hợp khác (NFD)` đỏ.** `deaccent` của bạn không gọi `normalize` ở dòng đầu. Bảng tra chỉ có ký tự dạng tổ hợp, nên chuỗi dạng tách rời đi qua bảng mà không đổi gì.

**`npm run test` báo `Cannot find module '@/lib/text-vi'`.** Alias `@` chưa được khai trong `vitest.config.ts`. Đây là cấu hình riêng của Vitest, không kế thừa từ `tsconfig.json`. Xem lại Chương 22.

**Điểm ghép nối thấp hơn hẳn con số trong sách dù code giống hệt.** Kiểm xem dữ liệu của bạn có phải do `prisma/seed.ts` sinh ra không. Seed dùng một bản rút gọn của tokenizer — không có bước synonym và danh sách stopword ngắn hơn — vì `tsx` không hiểu alias `@/`. Nghĩa là **dữ liệu do seed sinh ra không giống hệt dữ liệu do hệ thống thật sinh ra**, và mọi phép đo chạy trên seed phải tính tới điều đó. Muốn có con số đúng đường chạy thật, đăng một tin mới qua giao diện rồi so.

**Đọc thêm ở đâu.** Với Unicode và các dạng chuẩn hoá, `unicode.org/reports/tr15` là nguồn gốc, còn trang `String.prototype.normalize` trên MDN đủ cho việc hằng ngày. Với các phép đo tương đồng tập hợp, chương về similarity trong *Introduction to Information Retrieval* của Manning giải thích vì sao hệ thống tìm kiếm thật dùng TF-IDF thay vì Jaccard trần — và cũng vì sao ở quy mô một trường học thì Jaccard cộng coverage là đủ. Với Levenshtein, bài gốc của Vladimir Levenshtein năm 1965 ngắn hơn bạn tưởng, còn phần dừng sớm thì đọc mô tả thuật toán Ukkonen.

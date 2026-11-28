# Chương 24 — Matching (2): chấm điểm, chốt chặn, và cách biết mình đúng

> **Sau chương này bạn làm được gì**
> - Viết được `src/server/matching/score.ts` với sáu thành phần điểm, và giải thích được vì sao mỗi thành phần có trọng số như vậy
> - Cài được cơ chế chuẩn hoá lại trọng số khi thiếu dữ liệu, và chứng minh bằng số rằng nếu không có nó thì một tin viết sơ sài bị phạt hai lần
> - Viết được hai chốt chặn cứng nhân thẳng vào điểm, và nói được vì sao chúng không thể thay bằng một trọng số
> - Viết được `src/server/matching/engine.ts` với bước lọc thô bằng SQL, và chứng minh chi phí ghép nối một tin không tăng theo số tin trong database
> - Chấm điểm tay cho một cặp tin bất kỳ, ra đúng con số mà hệ thống thật cho
> - Đo được chất lượng engine bằng tỷ lệ gợi ý được xác nhận, và biết cách so hai bộ trọng số xem bộ nào tốt hơn
> - Viết test cho một hàm chấm điểm mà không làm bộ test đỏ mỗi lần bạn tinh chỉnh một con số
>
> **Bạn cần có trước:** Chương 18 (schema, đặc biệt model `MatchCandidate` với `@@unique([lostItemId, foundItemId])`), Chương 21 (Server Actions), Chương 23 (pipeline tiếng Việt). Dự án chạy `npm run test` và `npm run db:seed` được.   **Thời gian ước lượng:** 240 phút

Chương 23 dừng lại ở một con số: `keyword_raw = 0,5812` cho cặp bình nước của Linh và Đức. Con số ấy nói rằng hai mô tả trùng nhau kha khá về từ ngữ.

Nhưng trùng từ ngữ chưa đủ để kết luận. Hai học sinh cùng viết *"bình nước màu xanh"* thì trong một trường nghìn người có thể là hai cái bình khác nhau, và trong tuần lễ thể thao thì gần như chắc chắn là hai cái khác nhau. Ngược lại, có những cặp đúng mà mô tả trùng rất ít: người mất ghi *"cái ví"*, người nhặt ghi *"bóp da nâu có thẻ học sinh lớp 11B2"*.

Muốn quyết định đúng, hệ thống cần nhìn thêm năm thứ nữa: có cùng loại đồ không, có cùng màu không, mất và nhặt ở gần nhau không, thứ tự thời gian có hợp lý không, và có cùng hãng không. Sáu tín hiệu, mỗi cái không đủ, cộng lại thì đủ.

Chương này làm ba việc. Việc thứ nhất là cộng sáu tín hiệu ấy thành một điểm, một cách công bằng với cả những tin thiếu thông tin. Việc thứ hai là nối bộ chấm điểm với database sao cho chi phí không phình lên khi trường có năm nghìn tin. Việc thứ ba, và là việc mà phần lớn hướng dẫn bỏ qua, là **biết được bộ chấm điểm của mình đang đúng hay sai** — vì nếu không đo được, chỉnh trọng số chỉ là đổi cảm giác này lấy cảm giác khác.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới cách ban giám khảo chấm một cuộc thi nấu ăn. Không ai chấm bằng một con mắt duy nhất. Có người chấm vị, có người chấm cách bày, có người chấm độ chín, có người chấm sự sáng tạo. Mỗi tiêu chí cho một điểm riêng, rồi ban giám khảo nhân mỗi điểm với mức quan trọng của tiêu chí đó — vị nặng hơn cách bày — và cộng lại. Còn một chuyện nữa họ làm mà ít ai để ý: nếu một món không có phần trang trí vì đề bài không yêu cầu, họ **bỏ tiêu chí đó ra khỏi phép tính** chứ không cho nó không điểm. Cho không điểm nghĩa là phạt thí sinh vì một thứ đề bài không hỏi. Cả mục 24.3 của chương này chỉ nói về đúng chỗ đó.

---

## 24.1 Sáu thành phần, và một chỗ duy nhất chứa trọng số

Trọng số nằm ở một file, sáu dòng:

```ts
// src/config/site.ts
/** Trọng số của sáu thành phần điểm ghép nối. Tổng đúng bằng 1. */
export const MATCH_WEIGHTS = {
  category: 0.22,
  color: 0.13,
  keyword: 0.3,
  location: 0.15,
  time: 0.12,
  brand: 0.08,
} as const
```

Đặt chúng ở `src/config/site.ts` chứ không rải trong `score.ts` là một quyết định có chủ đích: sáu con số này là thứ bạn sẽ chỉnh nhiều nhất trong đời dự án, và chúng phải nằm ở một chỗ mà người chỉnh tìm thấy trong ba giây. Trang `/admin/matches` cũng đọc chính hằng số này để vẽ biểu đồ, nên không có nguy cơ hai chỗ lệch nhau.

Mỗi trọng số trả lời một câu hỏi khác nhau:

| Thành phần | Trọng số | Trả lời câu hỏi |
|---|---|---|
| `keyword` | 0,30 | Hai mô tả có nói về cùng một thứ không |
| `category` | 0,22 | Có cùng loại đồ không |
| `location` | 0,15 | Nơi mất và nơi nhặt có gần nhau không |
| `color` | 0,13 | Có cùng màu không |
| `time` | 0,12 | Thứ tự thời gian có hợp lý không |
| `brand` | 0,08 | Có cùng hãng không |

`keyword` nặng nhất vì nó mang nhiều thông tin nhất — chú thích ở đầu `score.ts` gọi nó là *"nặng nhất, và cũng khó nhất"*. `brand` nhẹ nhất vì phần lớn người dùng bỏ trống ô đó, và một tín hiệu ít khi có mặt thì không nên được tin nhiều.

Tổng đúng bằng 1. Đó là một quy ước chứ không phải một ràng buộc kỹ thuật — code vẫn chạy nếu tổng là 0,95 hay 1,1, vì cơ chế chuẩn hoá ở mục 24.3 chia lại theo tổng thực tế. Nhưng giữ tổng bằng 1 khiến ngưỡng `MATCH_MIN_SCORE` giữ nguyên ý nghĩa, và khiến một người đọc bảng trên hiểu ngay 0,30 nghĩa là "ba mươi phần trăm".

File chấm điểm mở đầu bằng một khối chú thích ghi lại toàn bộ thiết kế:

```ts
// src/server/matching/score.ts — chú thích đầu file
/**
 * src/server/matching/score.ts
 *
 * Bộ chấm điểm ghép nối. File này là hàm thuần: đưa vào hai object mô tả đồ,
 * trả về một điểm 0..1 kèm bảng giải thích. Không chạm database, không async.
 *
 * Vì sao tách khỏi tầng truy vấn: chấm điểm là phần dễ sai nhất và cũng là
 * phần cần test nhiều nhất. Tách ra rồi thì `score.test.ts` chạy trong vài
 * mili giây, không cần dựng Postgres.
 *
 * Điểm cuối là tổng có trọng số của sáu thành phần, mỗi thành phần 0..1:
 *
 *   category  0.22   cùng loại đồ
 *   color     0.13   cùng màu
 *   keyword   0.30   mô tả trùng từ khoá  ← nặng nhất, và cũng khó nhất
 *   location  0.15   vị trí gần nhau
 *   time      0.12   nhặt được sau khi mất, và không quá xa
 *   brand     0.08   cùng hãng hoặc cùng model
 *
 * Khi một thành phần không đủ dữ liệu để chấm (ví dụ cả hai bên đều bỏ trống
 * ô màu), nó không bị tính 0 — trọng số của nó được chia lại cho các thành
 * phần còn lại. Nếu không làm vậy, một tin viết sơ sài sẽ bị phạt hai lần:
 * một lần vì thiếu thông tin, một lần nữa vì điểm bị kéo xuống.
 */
```

Đoạn *"Vì sao tách khỏi tầng truy vấn"* là bài học kiến trúc của cả chương. `score.ts` không import `db`, không có `async`, không đọc file. Nhờ vậy 30 test trong `tests/score.test.ts` chạy xong trước khi bạn kịp nhìn lên màn hình. Nếu bộ chấm điểm nằm lẫn trong hàm truy vấn, mỗi lần muốn kiểm một công thức bạn phải dựng Postgres, tạo dữ liệu, dọn dữ liệu — và bạn sẽ không kiểm.

Kiểu dữ liệu đầu vào và đầu ra được khai rõ:

```ts
// src/server/matching/score.ts
/** Dữ liệu tối thiểu cần để chấm điểm một tin. */
export type ScorableItem = {
  id: string
  title: string
  description: string
  distinguishingMarks?: string | null
  category: Category
  colorTag?: ColorTag | null
  brand?: string | null
  occurredAt: Date
  keywords?: string[]
  location?: {
    id: string
    building?: string | null
    floor?: number | null
    mapX?: number | null
    mapY?: number | null
  } | null
}

export type ScoreComponent = {
  key: keyof typeof MATCH_WEIGHTS
  /** Điểm thô 0..1 của riêng thành phần này. */
  raw: number
  /** Trọng số đã chuẩn hoá lại sau khi bỏ các thành phần không chấm được. */
  weight: number
  /** raw × weight — phần đóng góp vào điểm cuối. */
  contribution: number
  /** Một câu tiếng Việt giải thích vì sao ra con số đó. */
  reason: string
  /** false khi không đủ dữ liệu; thành phần bị loại khỏi phép tính. */
  applicable: boolean
}
```

Chú ý `ScorableItem` là một type **hẹp hơn** model `Item` của Prisma rất nhiều. `Item` có 40 field; bộ chấm điểm chỉ cần 10. Khai một type riêng thay vì dùng thẳng type sinh ra từ Prisma cho ba lợi ích: hàm test được bằng object viết tay ba dòng, hàm không phụ thuộc vào schema database, và người đọc thấy ngay dữ liệu nào thật sự tham gia vào quyết định.

Field `reason` trong `ScoreComponent` là chỗ đáng học. Mỗi thành phần không chỉ trả về một con số mà còn trả về một câu tiếng Việt giải thích con số ấy. Đây là điều kiện để hệ thống **giải thích được điểm** — người dùng bấm vào một gợi ý và đọc được "Cùng một loại đồ. Cùng màu. Nhặt được ngay trong vài giờ sau khi mất." thay vì nhìn một con số 0,86 không biết từ đâu ra.

---

## 24.2 Từng thành phần một

### `category` — 0,22

```ts
// src/server/matching/score.ts
function scoreCategory(lost: ScorableItem, found: ScorableItem) {
  if (lost.category === found.category) {
    if (lost.category === 'OTHER') {
      return {
        raw: 0.5,
        applicable: true,
        reason: 'Cả hai đều xếp vào nhóm "Khác" nên chưa nói lên nhiều.',
      }
    }
    return { raw: 1, applicable: true, reason: 'Cùng một loại đồ.' }
  }

  // Vài cặp loại đồ hay bị khai nhầm lẫn nhau: cho điểm một phần thay vì 0.
  const NEAR: Array<[Category, Category]> = [
    ['ELECTRONICS', 'CALCULATOR'],
    ['STATIONERY', 'BOOK'],
    ['BAG', 'CLOTHING'],
    ['CARD_ID', 'WALLET'],
    ['JEWELRY', 'ELECTRONICS'],
  ]
  const isNear = NEAR.some(
    ([a, b]) =>
      (lost.category === a && found.category === b) ||
      (lost.category === b && found.category === a),
  )
  if (isNear) {
    return { raw: 0.45, applicable: true, reason: 'Hai loại đồ này hay bị khai lẫn nhau.' }
  }
  if (lost.category === 'OTHER' || found.category === 'OTHER') {
    return { raw: 0.3, applicable: true, reason: 'Một bên chưa chọn loại đồ cụ thể.' }
  }
  return { raw: 0, applicable: true, reason: 'Khác loại đồ.' }
}
```

Năm nhánh, và hai nhánh giữa là chỗ hàm này khác một phép so sánh bằng đơn thuần.

**Cùng loại và loại đó là `OTHER` chỉ được 0,5.** Hai người cùng không phân loại thì không nói lên điều gì. Cho 1 điểm ở đây là thưởng cho sự lười của cả hai bên.

**Danh sách `NEAR` cho 0,45.** Năm cặp trong danh sách là năm cặp mà chú thích gọi đúng bản chất: *"Vài cặp loại đồ hay bị khai nhầm lẫn nhau"*. Một cái máy tính Casio được người này xếp vào `CALCULATOR`, người kia xếp vào `ELECTRONICS`, và cả hai đều không sai. Một cái ba lô là `BAG` hay `CLOTHING`? Tuỳ người. Cho 0,45 nghĩa là: đây không phải bằng chứng ủng hộ, nhưng cũng không phải bằng chứng chống lại.

Cách kiểm định xem một cặp có xứng đáng vào `NEAR` không: mở khu admin, tìm những cặp đã được người dùng bấm "Đúng rồi" nhưng có `category` khác nhau, và đếm xem cặp loại nào xuất hiện nhiều nhất. Năm cặp hiện tại là suy đoán ban đầu, không phải kết quả đo — và mục 24.11 nói cách thay suy đoán bằng số liệu.

### `color` — 0,13

```ts
// src/server/matching/score.ts
function scoreColor(lost: ScorableItem, found: ScorableItem) {
  if (!lost.colorTag || !found.colorTag) {
    return { raw: 0, applicable: false, reason: 'Một bên không ghi màu.' }
  }
  if (lost.colorTag === found.colorTag) {
    return { raw: 1, applicable: true, reason: 'Cùng màu.' }
  }
  if (lost.colorTag === 'MULTICOLOR' || found.colorTag === 'MULTICOLOR') {
    return { raw: 0.55, applicable: true, reason: 'Một bên ghi nhiều màu.' }
  }

  // Những cặp màu người ta hay gọi lẫn nhau dưới ánh đèn phòng học.
  const CONFUSABLE: Array<[ColorTag, ColorTag]> = [
    ['BLUE', 'PURPLE'],
    ['BLUE', 'GREEN'],
    ['GRAY', 'BLACK'],
    ['GRAY', 'WHITE'],
    ['RED', 'PINK'],
    ['RED', 'ORANGE'],
    ['ORANGE', 'YELLOW'],
    ['BROWN', 'BLACK'],
  ]
  const confusable = CONFUSABLE.some(
    ([a, b]) =>
      (lost.colorTag === a && found.colorTag === b) ||
      (lost.colorTag === b && found.colorTag === a),
  )
  if (confusable) {
    return { raw: 0.4, applicable: true, reason: 'Hai màu này dễ nhìn nhầm nhau.' }
  }
  return { raw: 0, applicable: true, reason: 'Màu khác hẳn nhau.' }
}
```

Đây là thành phần đầu tiên có thể trả về `applicable: false`, và nhánh ấy đứng ở dòng đầu tiên. Một bên bỏ trống ô màu thì không có gì để so, và mục 24.3 sẽ nói chuyện gì xảy ra tiếp theo.

Tám cặp trong `CONFUSABLE` đến từ một quan sát vật lý mà chú thích ghi lại: *"Những cặp màu người ta hay gọi lẫn nhau dưới ánh đèn phòng học."* Đèn huỳnh quang trắng lạnh làm xanh dương ngả tím, làm nâu thành đen, làm xám thành trắng. Học sinh nhìn món đồ dưới thứ ánh sáng đó rồi chọn màu trong danh sách mười hai giá trị của enum `ColorTag`, và họ chọn khác nhau.

`MULTICOLOR` được 0,55 vì nó là một câu trả lời mơ hồ: món đồ nhiều màu thì có thể chứa màu bên kia ghi, mà cũng có thể không.

### `keyword` — 0,30

```ts
// src/server/matching/score.ts
/** Gộp mọi trường mô tả của một tin thành một tập token đã mở rộng synonym. */
export function itemKeywords(item: ScorableItem): Set<string> {
  if (item.keywords && item.keywords.length > 0) return new Set(item.keywords)
  const text = [item.title, item.description, item.distinguishingMarks, item.brand]
    .filter(Boolean)
    .join(' ')
  return keywordSet(text)
}

function scoreKeyword(lost: ScorableItem, found: ScorableItem) {
  const a = itemKeywords(lost)
  const b = itemKeywords(found)
  if (a.size === 0 || b.size === 0) {
    return { raw: 0, applicable: false, reason: 'Mô tả quá ngắn để so sánh.' }
  }

  // Ba cách đo, lấy trung bình có trọng số.
  //   coverage: bao nhiêu phần mô tả của người mất xuất hiện ở tin nhặt được
  //   jaccard:  hai mô tả giống nhau đến đâu khi xét cả hai chiều
  //   fuzzy:    tha cho lỗi gõ
  const cov = coverage(a, b)
  const jac = jaccard(a, b)
  const fuz = fuzzyCoverage(a, b)
  const raw = Math.min(1, cov * 0.5 + jac * 0.2 + fuz * 0.3)

  const shared = [...a].filter((t) => b.has(t) && !t.includes(' ')).slice(0, 5)
  const reason =
    shared.length > 0
      ? `Trùng ${shared.length} từ khoá: ${shared.join(', ')}.`
      : 'Không có từ khoá nào trùng nhau.'

  return { raw, applicable: true, reason }
}
```

Phần công thức đã nói ở Chương 23. Hai chi tiết mới ở đây.

`itemKeywords` có một nhánh quyết định kết quả: `if (item.keywords && item.keywords.length > 0) return new Set(item.keywords)`. Tin đã có cột `keywords` lưu sẵn thì dùng luôn, không tính lại từ text. Trong luồng chạy thật thì **mọi tin đều có**, vì mọi chỗ tạo Item đều gọi `buildSearchFields` ở mục 24.6. Nhánh tính lại chỉ chạy khi bạn chấm điểm một object viết tay chưa lưu vào database — tức là trong test.

Hệ quả cần nhớ: hai nhánh này **không nhất thiết cho cùng kết quả**, vì nhánh lưu sẵn đã đi qua `keywordList` với giới hạn 64 phần tử. Với dữ liệu hiện tại thì chúng trùng nhau, vì mô tả dài nhất trong seed sinh ra 48 keyword — dưới 64. Với một mô tả 200 chữ thì chúng sẽ lệch.

Dòng dựng `shared` có một bộ lọc đáng chú ý: `!t.includes(' ')` loại bỏ bigram khỏi câu giải thích. Người dùng đọc *"Trùng 5 từ khoá: may, tinh, casio, fx, 580vn"* thì hiểu ngay; đọc *"Trùng 5 từ khoá: may tinh, tinh casio, casio fx"* thì thấy lạ. Con số và câu chữ ở đây phục vụ người đọc, không phục vụ máy.

### `location` — 0,15

```ts
// src/server/matching/score.ts
/**
 * Điểm vị trí. Ba mức, từ chắc chắn tới suy đoán:
 *   1.0  cùng một phòng
 *   0.7  cùng toà, cùng tầng
 *   0.5  cùng toà, khác tầng — đồ rơi ở cầu thang là chuyện thường
 *   0..0.45 theo khoảng cách trên bản đồ, khi có toạ độ
 */
function scoreLocation(lost: ScorableItem, found: ScorableItem) {
  const a = lost.location
  const b = found.location
  if (!a || !b) {
    return { raw: 0, applicable: false, reason: 'Một bên chưa chọn vị trí.' }
  }
  if (a.id === b.id) {
    return { raw: 1, applicable: true, reason: 'Mất và nhặt được ở cùng một chỗ.' }
  }
  if (a.building && b.building && a.building === b.building) {
    if (a.floor != null && b.floor != null && a.floor === b.floor) {
      return { raw: 0.7, applicable: true, reason: `Cùng toà ${a.building}, cùng tầng ${a.floor}.` }
    }
    return { raw: 0.5, applicable: true, reason: `Cùng toà ${a.building}, khác tầng.` }
  }
  if (a.mapX != null && a.mapY != null && b.mapX != null && b.mapY != null) {
    // Toạ độ lưu theo phần trăm khung bản đồ (0..100), nên khoảng cách tối đa
    // trên đường chéo là khoảng 141.
    const distance = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY)
    const raw = Math.max(0, 0.45 * (1 - distance / 45))
    return {
      raw,
      applicable: true,
      reason:
        raw > 0.1
          ? 'Hai vị trí nằm gần nhau trên bản đồ trường.'
          : 'Hai vị trí cách xa nhau trên bản đồ trường.',
    }
  }
  return { raw: 0.1, applicable: true, reason: 'Hai vị trí khác nhau.' }
}
```

Thang điểm đi từ chắc chắn tới suy đoán, và mức 0,5 cho "cùng toà, khác tầng" có lý do được ghi thẳng trong chú thích: *"đồ rơi ở cầu thang là chuyện thường"*. Một cái bút rơi khỏi cặp ở tầng ba có thể được nhặt ở chiếu nghỉ tầng hai.

Công thức khoảng cách dùng `Math.hypot(dx, dy)` — độ dài cạnh huyền, tức khoảng cách đường chim bay. Hai toạ độ `mapX` và `mapY` lưu theo phần trăm khung bản đồ (0 tới 100), như bạn đã khai ở Chương 18 và sẽ dùng lại ở Chương 33. Đường chéo tối đa của khung là `hypot(100, 100)` ≈ 141.

Mẫu số 45 nghĩa là điểm về 0 khi hai vị trí cách nhau 45 đơn vị, gần một nửa chiều rộng sân trường. Ba mươi đơn vị cho `0,45 × (1 − 30/45)` = 0,15; sáu mươi đơn vị cho một số âm, và `Math.max(0, ...)` kẹp nó về 0.

> **TỪ HỆ THỐNG THẬT.** Có một chỗ nhãn không khớp số, và đáng nói ra thay vì giấu đi. Ngưỡng chọn câu giải thích là `raw > 0.1`, tương ứng khoảng cách dưới 35 đơn vị — vẫn là một phần ba chiều rộng bản đồ. Cặp đối chứng ở mục 24.9 nhận `raw = 0,1298` ở khoảng cách 32 đơn vị và được mô tả là *"Hai vị trí nằm gần nhau trên bản đồ trường."*, trong khi đó là quãng đường từ căn tin sang phòng Tin học. Điểm số đúng; câu chữ hơi rộng tay. Muốn sửa thì đổi ngưỡng trong `scoreLocation` thành `raw > 0.25`, và nhớ rằng thay đổi ấy không ảnh hưởng tới bất kỳ con số nào — nó chỉ đổi câu tiếng Việt hiển thị.

### `time` — 0,12

Thành phần duy nhất mã hoá một **ràng buộc vật lý** chứ không phải một phép đo tương đồng.

```ts
// src/server/matching/score.ts
/**
 * Điểm thời gian. Ràng buộc vật lý: người ta chỉ nhặt được món đồ **sau** khi
 * nó bị đánh rơi. Tin nhặt được ghi thời điểm sớm hơn tin mất thì gần như
 * chắc chắn không phải cùng một món — trừ sai số khai báo vài giờ.
 */
function scoreTime(lost: ScorableItem, found: ScorableItem) {
  const gapHours = (found.occurredAt.getTime() - lost.occurredAt.getTime()) / 3_600_000

  if (gapHours < -24) {
    return {
      raw: 0,
      applicable: true,
      reason: 'Nhặt được trước khi mất hơn một ngày — khó là cùng món.',
    }
  }
  if (gapHours < 0) {
    return {
      raw: 0.35,
      applicable: true,
      reason: 'Giờ khai của hai bên lệch nhau, có thể do nhớ nhầm.',
    }
  }
  if (gapHours <= 6) {
    return { raw: 1, applicable: true, reason: 'Nhặt được ngay trong vài giờ sau khi mất.' }
  }
  if (gapHours <= 48) {
    return { raw: 0.85, applicable: true, reason: 'Nhặt được trong vòng hai ngày sau khi mất.' }
  }
  if (gapHours <= 24 * 14) {
    return { raw: 0.55, applicable: true, reason: 'Cách nhau dưới hai tuần.' }
  }
  if (gapHours <= 24 * 60) {
    return { raw: 0.25, applicable: true, reason: 'Cách nhau khá lâu.' }
  }
  return { raw: 0.05, applicable: true, reason: 'Cách nhau hơn hai tháng.' }
}
```

Bảy bậc, và **dấu** của `gapHours` quan trọng hơn độ lớn của nó:

| `gapHours` | `raw` | Nghĩa |
|---|---|---|
| dưới −24 | 0 | Nhặt được trước khi mất hơn một ngày |
| −24 tới 0 | 0,35 | Lệch giờ khai, có thể do nhớ nhầm |
| 0 tới 6 | 1 | Nhặt được ngay trong vài giờ |
| 6 tới 48 | 0,85 | Trong vòng hai ngày |
| 48 tới 336 | 0,55 | Dưới hai tuần |
| 336 tới 1440 | 0,25 | Khá lâu |
| trên 1440 | 0,05 | Hơn hai tháng |

Dung sai âm 24 giờ là thứ phân biệt một mô hình dùng được với một mô hình đúng trên giấy. Học sinh khai *"mất hôm qua"* rồi chọn 8 giờ sáng, trong khi thật ra là 4 giờ chiều hôm kia. Người nhặt được cũng ước lượng tương tự. Phạt thẳng tay mọi giá trị âm sẽ giết phần lớn cặp đúng.

Chú ý `raw` không bao giờ bằng 0 trừ khi `gapHours < -24` — sàn là 0,05. Tính chất đó được dùng ở mục 24.4, nơi chốt chặn thứ hai kiểm tra đúng điều kiện `raw === 0`.

### `brand` — 0,08

```ts
// src/server/matching/score.ts
function scoreBrand(lost: ScorableItem, found: ScorableItem) {
  const a = lost.brand ? toSearchText(lost.brand) : ''
  const b = found.brand ? toSearchText(found.brand) : ''
  if (!a || !b) {
    return { raw: 0, applicable: false, reason: 'Một bên không ghi hãng.' }
  }
  if (a === b) return { raw: 1, applicable: true, reason: `Cùng hãng: ${lost.brand}.` }
  if (a.includes(b) || b.includes(a)) {
    return { raw: 0.75, applicable: true, reason: 'Tên hãng của một bên chứa tên bên kia.' }
  }
  const overlap = jaccard(new Set(a.split(' ')), new Set(b.split(' ')))
  if (overlap > 0) {
    return { raw: overlap, applicable: true, reason: 'Tên hãng trùng một phần.' }
  }
  return { raw: 0, applicable: true, reason: 'Hãng khác nhau.' }
}
```

Hàm này gọi lại `toSearchText` từ Chương 23, nên `"Casio"` và `"casio"` và `"CASIO"` là một.

Mức 0,75 cho quan hệ chứa nhau xử lý đúng trường hợp phổ biến nhất: người mất chỉ nhớ tên hãng (`"Casio"`), người nhặt cầm máy trên tay nên đọc được cả model (`"Casio FX-580VN X"`). Đó chính xác là cặp thứ nhất trong seed.

Nhánh cuối dùng lại `jaccard` — lần này trên tập **từ** của hai tên hãng chứ không phải trên tập keyword của cả mô tả. Cùng một hàm, hai mức độ chi tiết khác nhau; đó là lợi ích của việc viết các phép đo thành hàm thuần độc lập.

---

## 24.3 Chuẩn hoá lại trọng số: cơ chế tinh tế nhất của cả engine

Đây là mục quan trọng nhất chương. Đọc chậm.

### Vấn đề

Linh không ghi hãng cho cái bình nước, vì cái bình đó Linh được tặng và Linh chưa bao giờ nhìn xuống đáy bình. Đức thì ghi `"Lock&Lock"` vì Đức đang cầm nó và chữ in trên thân.

Vậy thành phần `brand` không chấm được. Câu hỏi: điểm cuối cùng nên tính thế nào?

**Cách sai — tính `brand` là 0.** Điểm cuối là tổng của sáu tích, và tích thứ sáu là `0 × 0,08 = 0`. Điểm tối đa mà cặp này có thể đạt trở thành 0,92 thay vì 1.

Nghe có vẻ hợp lý cho tới khi bạn nghĩ kỹ. Linh bị mất 0,08 điểm không phải vì tin của Linh kém khớp, mà vì Linh không biết hãng của cái bình. **Không biết hãng không phải là bằng chứng cho việc hai món đồ khác nhau.** Nó chỉ là sự vắng mặt của bằng chứng.

Tệ hơn nữa, hình phạt ấy cộng dồn. Một học sinh vội, gõ trên điện thoại giữa giờ ra chơi, bỏ trống ô màu và ô hãng và ô vị trí: mất 0,13 cộng 0,08 cộng 0,15, tức 0,36 điểm — hơn một phần ba thang điểm — trước khi bất cứ phép so sánh nào diễn ra. Tin của bạn ấy gần như không thể vượt ngưỡng 0,42, dù nó khớp hoàn hảo với một tin nhặt được.

Đó là ý nghĩa của cụm *"bị phạt hai lần"* trong chú thích đầu file: một lần vì thiếu thông tin để so, một lần nữa vì điểm bị kéo xuống.

### Cách làm đúng

Bỏ thành phần không chấm được ra khỏi phép tính, rồi **chia lại trọng số của nó cho những thành phần còn lại theo tỷ lệ**.

```ts
// src/server/matching/score.ts — trích từ scoreMatch
  // Chuẩn hoá lại trọng số trên các thành phần chấm được.
  const applicableWeight = parts
    .filter(([, r]) => r.applicable)
    .reduce((sum, [key]) => sum + MATCH_WEIGHTS[key], 0)

  const components: ScoreComponent[] = parts.map(([key, r]) => {
    const weight = r.applicable && applicableWeight > 0 ? MATCH_WEIGHTS[key] / applicableWeight : 0
    return {
      key,
      raw: Number(r.raw.toFixed(4)),
      weight: Number(weight.toFixed(4)),
      contribution: Number((r.raw * weight).toFixed(4)),
      reason: r.reason,
      applicable: r.applicable,
    }
  })
```

`applicableWeight` là tổng trọng số gốc của những thành phần chấm được. Mỗi thành phần rồi lấy trọng số gốc của mình chia cho tổng ấy.

Với trường hợp của Linh: `brand` bị loại, nên `applicableWeight = 1 − 0,08 = 0,92`. Năm thành phần còn lại đều được nhân lên hệ số `1 / 0,92 ≈ 1,087`:

| Thành phần | Trọng số gốc | Phép tính | Sau chuẩn hoá |
|---|---|---|---|
| `category` | 0,22 | 0,22 / 0,92 | 0,2391 |
| `color` | 0,13 | 0,13 / 0,92 | 0,1413 |
| `keyword` | 0,30 | 0,30 / 0,92 | 0,3261 |
| `location` | 0,15 | 0,15 / 0,92 | 0,1630 |
| `time` | 0,12 | 0,12 / 0,92 | 0,1304 |
| `brand` | 0,08 | bị loại | 0 |
| **Tổng** | 1,00 | | **0,9999** |

Tổng bằng 0,9999 chứ không phải 1 vì mỗi số bị làm tròn về bốn chữ số thập phân. Sai số đó nhỏ hơn mọi thứ có ý nghĩa ở đây, và bộ test dùng `toBeCloseTo(1, 2)` chứ không dùng `toBe(1)` đúng vì lý do này.

Kết quả: **thang điểm luôn là 0 tới 1, bất kể tin có bao nhiêu ô trống**. Một tin đầy đủ và một tin thiếu hãng cạnh tranh với nhau trên cùng một thang.

### Ba thành phần có thể bị loại, ba thành phần thì không

Đọc lại sáu hàm chấm điểm, chỉ có ba hàm trả về `applicable: false` được: `color`, `location`, `brand`. Ba hàm còn lại luôn `applicable: true`, và mỗi cái có một lý do riêng:

- `category` luôn chấm được vì cột `category` có giá trị mặc định `OTHER` trong schema — không có trạng thái "chưa chọn".
- `time` luôn chấm được vì `occurredAt` là cột bắt buộc, không cho phép null.
- `keyword` về lý thuyết có thể `false` khi một tập token rỗng, nhưng Zod ở tầng validate bắt mô tả tối thiểu 10 ký tự, nên trong thực tế nó không xảy ra.

Hệ quả tính được: `applicableWeight` không bao giờ nhỏ hơn `0,22 + 0,30 + 0,12 = 0,64`, và hệ số phóng đại tối đa là `1 / 0,64 ≈ 1,5625`.

Con số 1,5625 ấy đáng nhớ, vì nó là **giới hạn trên của lòng khoan dung**. Một tin bỏ trống cả màu lẫn vị trí lẫn hãng sẽ được chấm chỉ dựa trên loại đồ, mô tả và thời gian — và ba tín hiệu ấy được thổi lên gấp rưỡi. Nếu ba tín hiệu đó cũng yếu, điểm vẫn thấp. Chuẩn hoá lại không phải là tha bổng; nó chỉ ngừng phạt oan.

> **ĐÁNH ĐỔI.** Chuẩn hoá lại trọng số mua sự công bằng bằng độ tin cậy. Một cặp được 0,80 nhờ sáu tín hiệu chắc chắn hơn một cặp được 0,80 nhờ ba tín hiệu, nhưng điểm số không phân biệt được hai trường hợp đó. Khi **không** nên dùng cơ chế này: nếu hệ thống của bạn phải ra quyết định tự động không có người duyệt — ví dụ tự động chuyển tiền, tự động mở khoá — thì thiếu dữ liệu phải là lý do để **từ chối**, không phải để chia lại trọng số. LostLink chấp nhận được vì mọi gợi ý đều phải có người bấm xác nhận, và vì một gợi ý sai chỉ tốn của người dùng hai giây bấm "Không phải". Nếu sau này bạn cần phân biệt, cách rẻ nhất là lưu thêm `applicableWeight` vào cột `breakdown` và hiển thị nó như một chỉ số độ tin cậy riêng.

Bộ test khoá lại cả hai mặt của cơ chế này:

```ts
// tests/score.test.ts — trích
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
```

Test thứ hai không nói `poorScore` bằng bao nhiêu. Nó nói `poorScore` không được thấp hơn 60% của `richScore`. Đó là cách viết một test cho một tính chất "công bằng" — một khái niệm không có con số duy nhất đúng, nhưng có một ngưỡng dưới mà nếu vượt qua thì rõ ràng là sai.

---

## 24.4 Hai chốt chặn cứng

Trung bình có trọng số là một công cụ tốt, và nó có đúng hai chỗ hỏng trong bài toán này. Cả hai được xử lý bằng cách nhân thẳng vào tổng, đứng ngoài phép cộng.

```ts
// src/server/matching/score.ts — trích từ scoreMatch
  let score = components.reduce((sum, c) => sum + c.contribution, 0)

  // Hai chốt chặn cứng, đứng ngoài phép cộng có trọng số.
  //
  // Chốt thứ nhất: khác loại đồ hẳn và mô tả cũng không trùng gì thì dù vị trí
  // và thời gian có đẹp đến mấy cũng không nên gợi ý.
  const categoryPart = components.find((c) => c.key === 'category')!
  const keywordPart = components.find((c) => c.key === 'keyword')!
  if (categoryPart.raw === 0 && keywordPart.raw < 0.25) {
    score *= 0.35
  }

  // Chốt thứ hai: nhặt được trước khi mất quá lâu — cắt thẳng.
  const timePart = components.find((c) => c.key === 'time')!
  if (timePart.raw === 0) {
    score *= 0.4
  }
```

### Chốt thứ nhất — khác loại và không trùng chữ

Vì sao cần? Vì trung bình có trọng số cho phép hai tín hiệu yếu cộng lại thành một điểm không đáng có.

Xét một cái ô và một cái ví, cùng mất ở căn tin, cùng buổi trưa. `category` bằng 0, `color` bằng 0, `keyword` gần 0. Nhưng `location` bằng 1 (cùng một chỗ) và `time` bằng 1 (cùng vài giờ). Với trọng số đã chuẩn hoá khi thiếu hãng, hai thành phần ấy đóng góp `0,1630 + 0,1304 = 0,2934`.

Con số 0,2934 dưới ngưỡng 0,42 nên chưa lọt. Nhưng chỉ cần thêm một chút màu trùng nhau — cả hai đều đen — là `0,1413` nữa, thành 0,4347. Lọt.

Và cặp ấy hoàn toàn vô nghĩa. Một cái ô không bao giờ là một cái ví, dù chúng mất cùng chỗ cùng giờ.

Chốt chặn nhận ra tình huống ấy bằng hai điều kiện phải đồng thời đúng: **khác loại đồ hẳn** (`category.raw === 0`, tức không phải cùng loại, không phải cặp `NEAR`, không bên nào là `OTHER`) **và mô tả cũng gần như không trùng gì** (`keyword.raw < 0.25`). Khi cả hai đúng, không có bằng chứng nào nói hai món này là một, và mọi điểm còn lại chỉ là trùng hợp về hoàn cảnh.

Hệ số 0,35 chứ không phải 0 vì hệ thống không nên tự tin tuyệt đối. Người dùng chọn sai `category` là chuyện thường, và một mô tả quá ngắn có thể không trùng chữ nào dù nói về cùng món đồ.

### Chốt thứ hai — nhặt được trước khi mất

`timePart.raw === 0` chỉ xảy ra khi `gapHours < -24`, tức tin nhặt được ghi thời điểm sớm hơn tin mất hơn một ngày. Trên thực tế vật lý, chuyện đó không xảy ra được.

Hệ số 0,4 chứ không phải 0 vì vẫn phải chừa chỗ cho trường hợp cả hai bên đều khai sai ngày — đúng ngày thì nhớ, đúng tuần thì hay nhầm. Một cặp có mọi thành phần khác hoàn hảo, khoảng 0,88 điểm, sau chốt này còn khoảng 0,35: dưới ngưỡng 0,42 nên không hiện ra, nhưng vẫn nhìn thấy được nếu ai đó hạ ngưỡng xuống để rà lại.

Hai chốt có thể cộng dồn: `0,35 × 0,4 = 0,14`. Cuối cùng điểm được kẹp về khoảng hợp lệ và làm tròn:

```ts
// src/server/matching/score.ts — trích, phần kết của scoreMatch
  const highlights = components
    .filter((c) => c.applicable && c.raw >= 0.5)
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map((c) => c.reason)

  return {
    score: Number(Math.min(1, Math.max(0, score)).toFixed(4)),
    components,
    highlights,
  }
}
```

`highlights` là ba câu tiếng Việt hiện thẳng lên card gợi ý: lấy những thành phần chấm được có `raw ≥ 0,5`, sắp theo đóng góp giảm dần, giữ ba cái đầu. Sắp theo `contribution` chứ không theo `raw` là chi tiết đúng — một thành phần đạt 0,55 với trọng số lớn nói lên nhiều hơn một thành phần đạt 1 với trọng số nhỏ.

Và nhãn hiển thị:

```ts
// src/server/matching/score.ts
/** Nhãn tiếng Việt cho một điểm số, dùng trên giao diện. */
export function scoreLabel(score: number): { label: string; tone: 'high' | 'medium' | 'low' } {
  if (score >= 0.75) return { label: 'Rất có thể là món này', tone: 'high' }
  if (score >= 0.55) return { label: 'Khá giống', tone: 'medium' }
  return { label: 'Có vài điểm trùng', tone: 'low' }
}
```

Ba nhãn, và không nhãn nào nói "chắc chắn". Đó là một lựa chọn về ngôn ngữ chứ không phải về code: hệ thống đưa ra gợi ý, người quyết định.

> **CHẾ ĐỘ HỎNG.** Nếu bạn thấy engine gợi ý những cặp hoàn toàn vô lý — một cái ô ghép với một cái ví — hãy kiểm chốt thứ nhất trước tiên. Ba nguyên nhân theo thứ tự phổ biến. Một: bạn kiểm `categoryPart.contribution === 0` thay vì `categoryPart.raw === 0`; hai đại lượng ấy khác nhau, và `contribution` cũng bằng 0 khi trọng số bằng 0. Hai: bạn đặt chốt chặn **trước** dòng `let score = components.reduce(...)`, nên nó nhân vào một biến chưa có giá trị. Ba: bạn viết `score *= 0.35` nhưng quên rằng `score` được khai bằng `const`, và TypeScript báo `Cannot assign to 'score' because it is a constant` — lỗi này thì rõ ràng, hai lỗi trên thì không.

---

## 24.5 `engine.ts`: lọc thô bằng SQL trước, chấm điểm kỹ sau

`score.ts` là hàm thuần và không biết database tồn tại. `engine.ts` là tầng nối hai thế giới, và bài toán nó giải được ghi ngay ở đầu file:

```ts
// src/server/matching/engine.ts — chú thích đầu file
/**
 * src/server/matching/engine.ts
 *
 * Tầng nối giữa database và bộ chấm điểm.
 *
 * Bài toán thực tế: mỗi khi có một tin mới, phải so nó với tất cả tin ở phía
 * bên kia. Nếu trường có 5.000 tin thì so hết là 5.000 phép chấm điểm cho mỗi
 * lần đăng tin — quá nhiều cho một request đồng bộ.
 *
 * Giải pháp là lọc thô trước rồi mới chấm điểm kỹ. Bước lọc thô chạy bằng
 * SQL và index, giữ lại vài chục ứng viên có khả năng nhất:
 *
 *   1. đúng phía bên kia (LOST tìm FOUND và ngược lại)
 *   2. còn hiệu lực (ACTIVE hoặc MATCHED)
 *   3. cùng category, hoặc category gần, hoặc trùng ít nhất một keyword
 *   4. thời gian nằm trong cửa sổ hợp lý
 *
 * Chỉ những tin qua được bốn lưới này mới được đưa vào `scoreMatch`.
 */
```

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung bạn cần tìm một quyển sách trong thư viện trường. Cách thứ nhất: cầm quyển sách mẫu trong tay rồi đi dọc từng kệ, so bìa từng quyển một trong mười nghìn quyển. Cách thứ hai: nhìn bảng chỉ dẫn, đi thẳng tới kệ "Vật lý lớp 12", ở đó có bốn mươi quyển, rồi mới so bìa từng quyển. Cách thứ hai không thông minh hơn ở bước so bìa — nó chỉ khôn hơn ở chỗ biết trước phải đứng ở đâu. Bảng chỉ dẫn ấy là index của database, và bước "đi thẳng tới kệ" là bước lọc thô.

### Bốn lưới lọc

```ts
// src/server/matching/engine.ts
/** Bước lọc thô: lấy ứng viên từ database bằng index, chưa chấm điểm. */
async function fetchCandidates(item: ScorableRow): Promise<ScorableRow[]> {
  const oppositeKind: ItemKind = item.kind === 'LOST' ? 'FOUND' : 'LOST'
  const windowMs = TIME_WINDOW_DAYS * 24 * 3_600_000

  const categories: Category[] = [item.category, ...(NEAR_CATEGORY[item.category] ?? [])]

  return db.item.findMany({
    where: {
      kind: oppositeKind,
      status: { in: ['ACTIVE', 'MATCHED'] },
      occurredAt: {
        gte: new Date(item.occurredAt.getTime() - windowMs),
        lte: new Date(item.occurredAt.getTime() + windowMs),
      },
      OR: [
        { category: { in: categories } },
        item.keywords.length > 0
          ? { keywords: { hasSome: item.keywords.slice(0, 20) } }
          : { id: '' },
      ],
    },
    select: scorableSelect,
    orderBy: { createdAt: 'desc' },
    take: CANDIDATE_LIMIT,
  })
}
```

**Lưới 1 và 2** — `kind` và `status` — dùng index tổ hợp `items_kind_status_createdAt_idx` mà bạn đã khai ở Chương 18. Đây là chỗ quyết định thiết kế "tin mất và tin nhặt cùng một table, phân biệt bằng một cột" trả cổ tức: một truy vấn với `kind: oppositeKind`, không phải nối hai table.

**Lưới 3** là một `OR` hai nhánh. Nhánh `category` dùng bảng riêng, rộng hơn `NEAR` trong `score.ts` một cách cố ý:

```ts
// src/server/matching/engine.ts
/** Những cặp category coi là "gần" nhau ở bước lọc thô. */
const NEAR_CATEGORY: Partial<Record<Category, Category[]>> = {
  CALCULATOR: ['ELECTRONICS', 'OTHER'],
  ELECTRONICS: ['CALCULATOR', 'JEWELRY', 'OTHER'],
  STATIONERY: ['BOOK', 'OTHER'],
  BOOK: ['STATIONERY', 'BAG', 'OTHER'],
  CLOTHING: ['BAG', 'OTHER'],
  BOTTLE: ['OTHER'],
  BAG: ['CLOTHING', 'BOOK', 'OTHER'],
  KEY: ['CARD_ID', 'OTHER'],
  CARD_ID: ['WALLET', 'KEY', 'OTHER'],
  WALLET: ['CARD_ID', 'OTHER'],
  JEWELRY: ['ELECTRONICS', 'OTHER'],
  SPORTS: ['OTHER'],
  UMBRELLA: ['OTHER'],
  OTHER: [],
}
```

Nguyên tắc phân biệt hai bảng: ở bước lọc thô, **thà lấy dư còn hơn bỏ sót**. Một ứng viên lấy dư chỉ tốn một phép chấm điểm rồi bị loại vì điểm thấp. Một ứng viên bỏ sót thì mất hẳn — không có bước nào sau đó cứu được. Vì vậy `NEAR_CATEGORY` thêm `OTHER` vào gần như mọi dòng, còn `NEAR` trong `score.ts` thì không.

Nhánh thứ hai của `OR` bắt trường hợp người dùng chọn sai loại đồ nhưng mô tả vẫn trùng từ khoá. `hasSome` của Prisma ánh xạ sang toán tử giao mảng của Postgres. `slice(0, 20)` giới hạn số keyword đưa vào truy vấn, vì một mảng `IN` quá dài làm câu SQL nặng.

Có một chi tiết cú pháp đáng nhìn kỹ:

```ts
// src/server/matching/engine.ts — trích nhánh OR thứ hai
        item.keywords.length > 0
          ? { keywords: { hasSome: item.keywords.slice(0, 20) } }
          : { id: '' },
```

Khi tin không có keyword nào, nhánh này trở thành `{ id: '' }` — một điều kiện không bao giờ đúng, vì cuid không bao giờ là chuỗi rỗng. Đây là cách viết "tắt nhánh này đi" mà vẫn giữ mảng `OR` đúng hình dạng, thay vì dựng object `where` bằng nhiều nhánh `if` lồng nhau. Mẹo nhỏ, đọc một lần là nhớ.

**Lưới 4** là cửa sổ thời gian:

```ts
// src/server/matching/engine.ts
/** Cửa sổ thời gian tối đa giữa hai tin để còn được coi là ứng viên. */
const TIME_WINDOW_DAYS = 75
/** Số ứng viên tối đa lấy ra từ bước lọc thô. */
const CANDIDATE_LIMIT = 120
```

Con số 75 không ngẫu nhiên. `scoreTime` cho 0,25 tới mốc 60 ngày và 0,05 sau đó; lấy ứng viên xa hơn 75 ngày là lấy về những cặp gần như chắc chắn dưới ngưỡng. Hai hằng số này phải được chỉnh cùng nhau — nếu bạn nới bậc thời gian trong `scoreTime`, nhớ nới cả `TIME_WINDOW_DAYS`.

### Độ phức tạp, và vì sao không quét toàn bộ

| Bước | Chi phí | Ghi chú |
|---|---|---|
| `fetchCandidates` | Một truy vấn, tối đa 120 row | Chặn trên cứng bởi `CANDIDATE_LIMIT` |
| `scoreMatch` × N | O(N × T), N ≤ 120, T ≤ 64 | T bị `keywordList` chặn ở 64 |
| `fuzzyCoverage` | O(T² × L) xấu nhất | Chỉ chạy trên token chưa khớp; `levenshtein` cắt sớm |
| Ghi kết quả | tối đa 8 lần `findUnique` cộng ghi | Chặn bởi `matchMaxSuggestions` |
| **Tổng cho một tin** | **O(1) theo kích thước database** | |

Dòng cuối là tính chất quan trọng nhất của thiết kế: **chi phí ghép nối một tin không tăng theo số tin trong hệ thống**. Trường có 500 tin hay 50.000 tin, `runMatching` vẫn chấm tối đa 120 cặp.

Nếu bỏ bước lọc thô và quét toàn bộ, chi phí thành O(M) với M là số tin — và với 5.000 tin, mỗi lần ai đó bấm Gửi sẽ có 5.000 phép chấm điểm chạy trong một request đồng bộ. Người dùng chờ. Connection pool của Postgres bị giữ. Và tệ nhất: hệ thống chạy tốt trong tháng đầu rồi chậm dần theo từng tuần, mà không có thay đổi code nào để đổ lỗi.

Vì sao ghép nối chạy ngay trong request chứ không đẩy sang một job nền? Chú thích ở chỗ gọi trả lời:

```ts
// src/server/actions/items.ts — trích
  // Ghép nối chạy ngay tại đây, không đẩy sang job nền: người vừa đăng tin
  // muốn thấy gợi ý ngay ở màn hình kế tiếp, và với quy mô một trường học thì
  // vài chục phép chấm điểm chỉ mất vài chục mili giây.
  const { suggestions, created } = await runMatching(item.id)
```

Đây là một quyết định phụ thuộc quy mô, và chú thích nói rõ điều đó. Với một trường học, chạy đồng bộ cho trải nghiệm tốt hơn hẳn. Với một hệ thống toàn thành phố, câu trả lời sẽ khác.

---

## 24.6 `buildSearchFields`: một cửa duy nhất

```ts
// src/server/matching/engine.ts
/**
 * Sinh keyword và searchText cho một tin. Gọi ở mọi chỗ tạo hoặc sửa Item,
 * để cột `searchText` và `keywords` không bao giờ lệch với nội dung thật.
 */
export function buildSearchFields(input: {
  title: string
  description: string
  distinguishingMarks?: string | null
  brand?: string | null
  locationNote?: string | null
}) {
  const text = [
    input.title,
    input.description,
    input.distinguishingMarks,
    input.brand,
    input.locationNote,
  ]
    .filter(Boolean)
    .join(' ')
  return {
    searchText: toSearchText(text),
    keywords: keywordList(text),
  }
}
```

Hàm này nhỏ nhưng nó là điều kiện để mọi thứ khác đúng. `searchText` và `keywords` là **dữ liệu dẫn xuất** — chúng không mang thông tin mới, chúng là kết quả xử lý từ năm trường khác. Dữ liệu dẫn xuất có đúng một rủi ro: nó lệch với nguồn.

Chuyện lệch xảy ra khi ai đó sửa `description` bằng một đường khác — một câu SQL tay, một lần chỉnh trong Prisma Studio, một endpoint mới quên gọi hàm này. Lúc đó cột `keywords` giữ giá trị cũ, và engine chấm điểm theo mô tả cũ trong khi người dùng nhìn thấy mô tả mới.

Cách chặn của LostLink không phải kỹ thuật mà là kỷ luật: mọi chỗ tạo hoặc sửa `Item` đều đi qua `buildSearchFields`, không có ngoại lệ. Nếu bạn muốn một tấm lưới kỹ thuật, chỗ đúng là một Prisma extension hoặc một trigger ở Postgres — cả hai đều nằm ngoài phạm vi cuốn sách này.

Chú ý `.filter(Boolean)` trước `.join(' ')`. Không có nó, một trường `null` sẽ trở thành chuỗi `"null"` trong text gộp, và `null` sẽ thành một keyword. Đây là loại lỗi chỉ lộ ra khi bạn đọc dữ liệu thật.

---

## 24.7 `runMatching`, và câu chuyện thông báo gửi hai lần

```ts
// src/server/matching/engine.ts
/**
 * Chạy ghép nối cho một tin và ghi kết quả vào bảng `match_candidates`.
 *
 * Trả về danh sách cặp **mới được tạo** — tầng gọi dùng nó để quyết định gửi
 * thông báo cho ai. Cặp đã tồn tại chỉ được cập nhật điểm, không thông báo lại,
 * nếu không mỗi lần chỉnh sửa mô tả người dùng lại nhận một thông báo trùng.
 */
export async function runMatching(itemId: string): Promise<{
  created: Array<{ id: string; lostItemId: string; foundItemId: string }>
  updated: string[]
  suggestions: MatchSuggestion[]
}> {
  const suggestions = await findSuggestions(itemId)
  const created: Array<{ id: string; lostItemId: string; foundItemId: string }> = []
  const updated: string[] = []

  for (const suggestion of suggestions) {
    const existing = await db.matchCandidate.findUnique({
      where: {
        lostItemId_foundItemId: {
          lostItemId: suggestion.lostItemId,
          foundItemId: suggestion.foundItemId,
        },
      },
      select: { id: true, status: true },
    })

    if (!existing) {
      const row = await db.matchCandidate.create({
        data: {
          lostItemId: suggestion.lostItemId,
          foundItemId: suggestion.foundItemId,
          score: suggestion.result.score,
          breakdown: suggestion.result as unknown as Prisma.InputJsonValue,
        },
        select: { id: true },
      })
      created.push({
        id: row.id,
        lostItemId: suggestion.lostItemId,
        foundItemId: suggestion.foundItemId,
      })
      continue
    }

    // Cặp đã bị người dùng bác bỏ thì không hồi sinh nó.
    if (existing.status === 'REJECTED') continue

    await db.matchCandidate.update({
      where: { id: existing.id },
      data: {
        score: suggestion.result.score,
        breakdown: suggestion.result as unknown as Prisma.InputJsonValue,
      },
    })
    updated.push(existing.id)
  }
  // …
}
```

Ba trường hợp, và mỗi cái là một quyết định sản phẩm.

**Cặp chưa tồn tại** thì `create` và đẩy vào mảng `created`. Phép tra dùng khoá tổ hợp `lostItemId_foundItemId` — tên do Prisma sinh ra từ `@@unique([lostItemId, foundItemId])` ở Chương 18. Constraint ấy làm hai việc: cho phép tra bằng đúng một truy vấn, và chặn hai request chạy song song tạo ra hai dòng trùng.

**Cặp đã bị người dùng bác bỏ** thì bỏ qua hoàn toàn. Chú thích ghi ngắn gọn: *"không hồi sinh nó"*. Người dùng đã bấm "Không phải" thì máy không được hỏi lại — kể cả khi lần chấm điểm mới cho điểm cao hơn.

**Cặp còn lại** thì cập nhật điểm và `breakdown`, đẩy vào `updated`, và **không** gửi thông báo.

Cột `breakdown` lưu nguyên `MatchScore` — sáu thành phần, điểm thô, trọng số, câu giải thích — vào một cột `Json`. Ép kiểu `as unknown as Prisma.InputJsonValue` là cách nói với TypeScript rằng object này serialize được thành JSON; hai type không chồng lên nhau nên phải đi qua `unknown`.

Giá trị của cột `breakdown` lớn hơn vẻ ngoài. Nó là **ảnh chụp lý do tại thời điểm gợi ý**. Sáu tháng sau, khi bạn đã đổi trọng số ba lần, cột này vẫn cho bạn biết cặp đó được gợi ý vì lý do gì theo bộ trọng số nào — và đó là dữ liệu để mục 24.11 làm việc.

### Câu chuyện: `created.length > 0`

Bản đầu tiên của chỗ gọi thông báo viết thế này:

```ts
// KHÔNG dùng — bản đầu tiên, để đối chiếu
  const { suggestions, created } = await runMatching(item.id)

  if (created.length > 0) {
    for (const suggestion of suggestions) {
      await notify({ /* … */ })
    }
  }
```

Đọc lướt thì hợp lý: chỉ gửi thông báo khi có cặp mới. Nhưng đọc kỹ thì điều kiện và vòng lặp nói về hai thứ khác nhau. Điều kiện hỏi *"có cặp mới nào không"*, còn vòng lặp chạy trên **mọi** gợi ý.

Hậu quả xảy ra như sau. Linh đăng tin báo mất bình nước hôm thứ Ba, hệ thống tìm ra cặp với tin của Đức, Đức nhận một thông báo. Thứ Năm, Linh sửa lại mô tả cho rõ hơn — thêm chữ "có sticker con mèo". Hàm `updateItemAction` gọi lại `runMatching`. Lần này engine tìm ra hai gợi ý: cặp cũ với Đức (đã tồn tại, chỉ được `update`) và một cặp mới với một tin khác. `created.length` bằng 1, điều kiện đúng, vòng lặp chạy trên cả hai — và Đức nhận thông báo lần thứ hai về đúng cặp mà Đức đã xem hai ngày trước.

Với một người dùng thì đó là phiền. Với một hệ thống có vài trăm tin và một nút "Quét lại" ở khu admin, đó là hàng trăm thông báo trùng bay ra cùng lúc, và người dùng tắt thông báo.

Bản đã sửa kiểm **từng cặp** thay vì kiểm tổng:

```ts
// src/server/actions/items.ts
  // Bao cho phia ben kia, nhung CHI voi nhung cap vua duoc tao lan dau.
  // Kiem theo tung cap chu khong kiem `created.length > 0`: neu chi kiem tong,
  // mot cap cu nam chung danh sach voi mot cap moi cung bi gui thong bao lai.
  const createdPairs = new Set(created.map((pair) => `${pair.lostItemId}:${pair.foundItemId}`))

  for (const suggestion of suggestions) {
    if (!createdPairs.has(`${suggestion.lostItemId}:${suggestion.foundItemId}`)) continue

    const counterpartReporterId = suggestion.counterpart.reporterId
    if (!counterpartReporterId || counterpartReporterId === user?.id) continue

    await notify({
      userId: counterpartReporterId,
      type: 'MATCH_SUGGESTED',
      title: 'Có thể đây là món đồ bạn đang tìm',
      body: `${scoreLabel(suggestion.result.score).label}: "${item.title}". ${
        suggestion.result.highlights[0] ?? ''
      }`.trim(),
      url: `/tin/${item.publicId}`,
      external: suggestion.result.score >= 0.7,
    })
  }
```

Dòng `const createdPairs = new Set(...)` dựng một tập khoá dạng `"lostId:foundId"` để tra bằng `has` với chi phí không đổi. Với tối đa tám gợi ý thì một vòng `find` cũng đủ nhanh, nhưng viết bằng `Set` diễn đạt đúng ý định hơn: đây là một phép hỏi thành viên, không phải một phép tìm kiếm.

Hai `continue` tiếp theo cũng là quyết định sản phẩm. Cái thứ nhất bỏ qua tin do người chưa đăng nhập đăng — không có `reporterId` thì không có ai để gửi. Cái thứ hai bỏ qua trường hợp cả hai tin cùng một người đăng, vì tự thông báo cho chính mình là vô nghĩa.

Dòng `external: suggestion.result.score >= 0.7` quyết định có gửi email hoặc Telegram hay chỉ hiện thông báo trong ứng dụng. Ngưỡng 0,7 cao hơn ngưỡng gợi ý 0,42: hiện trong ứng dụng thì rẻ, làm phiền hộp thư của người ta thì đắt hơn, nên nó đòi mức tin cậy cao hơn.

> **TỪ HỆ THỐNG THẬT.** Model `MatchCandidate` ở `prisma/schema.prisma` có một cột tên `notifiedAt` kiểu `DateTime?`. Ý định của cột rõ ràng — ghi lại thời điểm đã gửi thông báo cho cặp này, để chống trùng một cách chắc chắn hơn. Hiện chưa có dòng code nào ghi vào nó. Việc chống trùng đang dựa hoàn toàn vào mảng `created`, và cách đó đúng cho luồng hiện tại nhưng sẽ không đủ nếu sau này có thêm một đường gửi thông báo thứ hai. Đây là một món nợ kỹ thuật đã biết, và biết nợ ở đâu thì tốt hơn là tưởng mình không nợ.

Phần cuối của `runMatching` chuyển trạng thái tin:

```ts
// src/server/matching/engine.ts — trích phần cuối runMatching
  // Tin nào có gợi ý thì chuyển trạng thái để giao diện hiện đúng nhãn.
  if (suggestions.length > 0) {
    const ids = new Set<string>()
    for (const s of suggestions) {
      ids.add(s.lostItemId)
      ids.add(s.foundItemId)
    }
    await db.item.updateMany({
      where: { id: { in: [...ids] }, status: 'ACTIVE' },
      data: { status: 'MATCHED' },
    })
  }

  return { created, updated, suggestions }
```

Một lệnh `updateMany` duy nhất cho mọi tin liên quan, thay vì một lệnh `update` cho mỗi tin. Điều kiện `status: 'ACTIVE'` trong `where` là một chi tiết quan trọng: nó khiến lệnh chỉ đụng vào tin đang ở trạng thái `ACTIVE`, không kéo một tin đã `CLAIMED` hay `RETURNED` ngược về `MATCHED`.

---

## 24.8 `rescanAll` và `expireStaleMatches`

```ts
// src/server/matching/engine.ts
/**
 * Quét lại toàn bộ tin đang hoạt động. Dùng cho nút "Quét lại" ở khu admin và
 * cho cron job hằng đêm.
 *
 * Chạy tuần tự có chủ đích: quét lại là việc nền, không ai chờ nó, và chạy
 * song song hàng trăm query chỉ làm nghẽn connection pool của Postgres.
 */
export async function rescanAll(options: { limit?: number } = {}) {
  const items = await db.item.findMany({
    where: { kind: 'LOST', status: { in: ['ACTIVE', 'MATCHED'] } },
    select: { id: true },
    orderBy: { createdAt: 'desc' },
    take: options.limit ?? 500,
  })

  let created = 0
  let updated = 0
  for (const item of items) {
    const result = await runMatching(item.id)
    created += result.created.length
    updated += result.updated.length
  }

  return { scanned: items.length, created, updated }
}
```

Hai điểm đáng học.

**Chỉ quét phía `LOST`.** Ghép nối là quan hệ hai chiều: chấm cặp (L, F) một lần là đủ, không cần chấm lại từ phía F. Quét cả hai phía sẽ nhân đôi công việc và cho ra đúng cùng kết quả, vì `@@unique` chặn dòng trùng.

**Chạy tuần tự có chủ đích.** Vòng `for` với `await` bên trong chạy từng tin một. Người mới học hay thấy đây là chỗ nên chuyển sang `Promise.all` để nhanh hơn. Chú thích trả lời trước: quét lại là việc nền, không ai đứng chờ nó, và chạy song song năm trăm query sẽ chiếm hết connection pool — khiến mọi request thật của người dùng phải xếp hàng.

Đây là một trường hợp mà **chậm hơn là đúng hơn**. Nếu bạn muốn nhanh hơn mà vẫn an toàn, cách đúng không phải `Promise.all` mà là chạy theo lô: mười tin một lượt, chờ xong lô rồi sang lô sau.

`rescanAction` ở khu admin gọi hàm này với `limit: 400`.

```ts
// src/server/matching/engine.ts
/**
 * Đánh dấu hết hạn những gợi ý cũ mà không ai đụng tới. Giữ danh sách gợi ý
 * ngắn và có ý nghĩa, thay vì để nó phình ra theo thời gian.
 */
export async function expireStaleMatches(olderThanDays = 45) {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 3_600_000)
  const result = await db.matchCandidate.updateMany({
    where: { status: 'SUGGESTED', createdAt: { lt: cutoff } },
    data: { status: 'EXPIRED' },
  })
  return result.count
}
```

Hàm này đã viết xong và **chưa có nơi nào gọi**. Chưa có cron job, chưa có nút ở admin. Nói ra chuyện đó thay vì để bạn tự phát hiện là một phần của việc đọc code trung thực: một hàm không được gọi thì không phải là một tính năng, dù nó viết đúng.

---

## 24.9 Chấm điểm tay cho ba cặp thật

Ba cặp dưới đây lấy dữ liệu từ `prisma/seed.ts`. **Điểm được tính bằng cách áp công thức trong `score.ts` vào dữ liệu đó**, không phải đọc từ database. Cách tính đi đúng đường mà hệ thống thật đi: `keywords` sinh bằng `keywordList(...)`, rồi truyền vào `scoreMatch`.

Một quy ước để con số lặp lại được: hàm `daysAgo()` trong seed đặt phút ngẫu nhiên nên `gapHours` thật dao động khoảng một giờ; bảng dưới đặt phút bằng 0, và sai lệch đó không đổi bậc nào trong `scoreTime` ở cả ba cặp.

### Cặp 1 — Máy tính Casio (L001 × F001)

| | Tin `LOST` | Tin `FOUND` |
|---|---|---|
| Tiêu đề | Máy tính Casio FX-580VN X | Máy tính cầm tay Casio có sticker |
| Category | `CALCULATOR` | `CALCULATOR` |
| Màu | `BLACK` | `BLACK` |
| Hãng | `Casio` | `Casio FX-580VN X` |
| Vị trí | `A203` (toà A, tầng 2) | `AHL2` (toà A, tầng 2) |
| Thời điểm | 6 ngày trước, 10:00 | 6 ngày trước, 12:00 |

Tập keyword của bên `LOST` có 46 phần tử, và `keyword_raw` bằng 0,4611. Cả sáu thành phần đều `applicable`, nên **không có chuẩn hoá lại** — trọng số giữ nguyên giá trị gốc.

| Thành phần | `raw` | `weight` | `contribution` | Vì sao |
|---|---|---|---|---|
| `category` | 1,0000 | 0,2200 | 0,2200 | Cùng `CALCULATOR` |
| `color` | 1,0000 | 0,1300 | 0,1300 | Cùng `BLACK` |
| `keyword` | 0,4611 | 0,3000 | 0,1383 | Trùng `may`, `tinh`, `casio`, `fx`, `580vn` |
| `location` | 0,7000 | 0,1500 | 0,1050 | Khác phòng, cùng toà A, cùng tầng 2 |
| `time` | 1,0000 | 0,1200 | 0,1200 | `gapHours = 2`, nằm trong khoảng 0–6 |
| `brand` | 0,7500 | 0,0800 | 0,0600 | `"casio fx 580vn x"` chứa `"casio"` |
| | | | **0,7733** | |

Không chốt chặn nào kích hoạt: `category.raw` bằng 1 nên chốt thứ nhất không đúng điều kiện, `time.raw` bằng 1 nên chốt thứ hai cũng không.

**Điểm cuối: 0,7733.** `scoreLabel` cho nhãn *"Rất có thể là món này"*, vì 0,7733 vượt ngưỡng 0,75.

`highlights` lấy ba thành phần `applicable` có `raw ≥ 0,5`, sắp theo `contribution` giảm dần: *"Cùng một loại đồ."*, *"Cùng màu."*, *"Nhặt được ngay trong vài giờ sau khi mất."*

Đáng chú ý: `keyword` có `contribution` 0,1383 — cao hơn `time` — nhưng không lọt vào highlights, vì `raw` của nó là 0,4611, dưới ngưỡng 0,5. Bộ lọc dùng `raw` để quyết định "có đáng khoe không", còn thứ tự sắp xếp dùng `contribution`. Hai đại lượng, hai công việc.

### Cặp 2 — Bình giữ nhiệt (L002 × F002)

Cặp này tồn tại trong seed để kiểm khả năng nhận synonym: *"bình nước"* phải khớp *"bình giữ nhiệt"*.

| | Tin `LOST` | Tin `FOUND` |
|---|---|---|
| Tiêu đề | Bình nước màu xanh | Bình giữ nhiệt xanh dương có sticker con mèo |
| Category | `BOTTLE` | `BOTTLE` |
| Màu | `BLUE` | `BLUE` |
| Hãng | *(trống)* | `Lock&Lock` |
| Vị trí | `CT` (căn tin) | `CT` (căn tin) |
| Thời điểm | 4 ngày trước, 12:00 | 4 ngày trước, 16:00 |

Tập keyword của bên `LOST` có 62 phần tử, và `keyword_raw` bằng 0,5812. Bên `LOST` không ghi hãng nên `brand` bị loại, `applicableWeight = 0,92`, và năm thành phần còn lại được nhân lên `1 / 0,92`.

| Thành phần | `raw` | Phép tính weight | `weight` | `contribution` |
|---|---|---|---|---|
| `category` | 1,0000 | 0,22 / 0,92 | 0,2391 | 0,2391 |
| `color` | 1,0000 | 0,13 / 0,92 | 0,1413 | 0,1413 |
| `keyword` | 0,5812 | 0,30 / 0,92 | 0,3261 | 0,1895 |
| `location` | 1,0000 | 0,15 / 0,92 | 0,1630 | 0,1630 |
| `time` | 1,0000 | 0,12 / 0,92 | 0,1304 | 0,1304 |
| `brand` | 0 | loại | 0 | 0 |
| | | | | **0,8633** |

**Điểm cuối: 0,8633** — nhãn *"Rất có thể là món này"*.

Cao hơn cặp 1 dù hai mô tả trùng ít từ hơn về mặt chữ nghĩa, vì hai lý do đáng nhớ. Thứ nhất, vị trí trùng khít: cùng một `Location` cho 1,0 thay vì 0,7. Thứ hai, trọng số được chia lại do thiếu hãng, nên bốn thành phần mạnh của cặp này đều được nhân lên gấp 1,087.

Chuẩn hoá lại trọng số ở đây làm đúng việc nó sinh ra để làm: Linh không biết hãng của cái bình mình được tặng, và đó không phải lỗi của Linh.

Đây cũng là cặp mà câu chuyện ở Chương 23 để lại dấu vết đo được. Trước khi sửa thứ tự chèn và nâng giới hạn, cặp này được **0,787**. Sau khi sửa, **0,863**. Chênh lệch 0,076 ấy đến hoàn toàn từ việc các synonym được sống sót trong cột `keywords`.

### Cặp 3 — Đối chứng âm: bình nước × dây sạc (L002 × F009)

Cặp này tồn tại để kiểm chốt chặn cứng.

| | Tin `LOST` | Tin `FOUND` |
|---|---|---|
| Tiêu đề | Bình nước màu xanh | Dây sạc điện thoại type-C |
| Category | `BOTTLE` | `ELECTRONICS` |
| Màu | `BLUE` | `WHITE` |
| Vị trí | `CT` (mapX 68, mapY 52) | `TIN1` (mapX 67, mapY 20) |
| Thời điểm | 4 ngày trước, 12:00 | 2 ngày trước, 11:00 |

Phép đo keyword cho `keyword_raw ≈ 0,061`. Chỉ hai token trùng nhau, và cả hai đều là trùng hợp: `tin` từ *"căn tin"* gặp `tin` từ *"Tin học"*, và `trang` từ *"con mèo trắng"* gặp *"dây sạc trắng"*.

Khoảng cách bản đồ: `hypot(68 − 67, 52 − 20) = hypot(1, 32) = 32,0156`, cho `location_raw = 0,45 × (1 − 32,0156/45) = 0,1298`.

`gapHours = 47` rơi vào khoảng 6 tới 48 nên `time_raw = 0,85`. Bên `LOST` không có hãng nên `brand` bị loại, `applicableWeight = 0,92`.

| Thành phần | `raw` | `weight` | `contribution` |
|---|---|---|---|
| `category` | 0 | 0,2391 | 0 |
| `color` | 0 | 0,1413 | 0 |
| `keyword` | 0,0612 | 0,3261 | 0,0200 |
| `location` | 0,1298 | 0,1630 | 0,0212 |
| `time` | 0,8500 | 0,1304 | 0,1109 |
| `brand` | 0 | 0 | 0 |
| Tổng trước chốt | | | **0,1521** |

Chốt thứ nhất kích hoạt: `category.raw` bằng 0 **và** `keyword.raw` bằng 0,0612, nhỏ hơn 0,25.

```text
0,1521 × 0,35 = 0,0532
```

**Điểm cuối: 0,0532** — dưới ngưỡng 0,42 rất xa. (Với pipeline đã sửa ở Chương 23, con số này nhích lên 0,0533; cặp đối chứng gần như không đổi vì hai mô tả vốn không có gì chung để synonym nối lại.)

Con số đáng suy nghĩ nhất của cả mục này: **73% điểm trước chốt đến từ một mình thành phần thời gian**. Không có chốt chặn, một cặp hoàn toàn không liên quan vẫn ăn được 0,15 điểm chỉ vì hai tin được đăng cách nhau hai ngày. Nhân thêm một chút màu trùng hoặc một vị trí gần hơn là nó lọt vào danh sách gợi ý. Đây chính xác là lý do chốt tồn tại.

> **DỪNG LẠI VÀ THỬ.** Mở `tests/score.test.ts`, chép hàm `makeItem` ra một file nháp, rồi dựng cặp 1 ở trên bằng object viết tay: hai `ScorableItem` với đúng `category`, `colorTag`, `brand`, `occurredAt` và `location` như bảng. Đừng truyền `keywords` — để `itemKeywords` tự tính từ text. Chạy `scoreMatch(lost, found)` rồi in `result.components` ra terminal và so từng dòng với bảng của cặp 1. Nếu `contribution` của bạn lệch, kiểm cột `weight` trước: lệch ở đó nghĩa là một thành phần nào đó đang `applicable: false` mà bạn không ngờ tới.

---

## 24.10 Đo chất lượng engine bằng số, không bằng cảm giác

Bạn đã có một bộ chấm điểm. Câu hỏi tiếp theo, và là câu hỏi mà phần lớn dự án bỏ qua: **làm sao biết nó đúng?**

Trang `/admin/matches` được viết để trả lời đúng câu hỏi đó, và chú thích đầu file nói rõ:

```tsx
// src/app/admin/matches/page.tsx — chú thích đầu file
/**
 * src/app/admin/matches/page.tsx — bảng theo dõi chất lượng ghép nối.
 *
 * Trang này không chỉ để duyệt gợi ý. Nó còn là **công cụ đo chính bộ chấm
 * điểm**: tỷ lệ gợi ý được xác nhận đúng trên tổng số gợi ý đã có người quyết
 * định cho biết trọng số hiện tại đang tốt tới đâu.
 *
 * Nếu tỷ lệ đó thấp, có hai khả năng: ngưỡng `MATCH_MIN_SCORE` đặt quá thấp
 * nên hệ thống gợi ý bừa, hoặc trọng số đang đặt sai chỗ. Cả hai đều sửa được
 * bằng biến môi trường, không cần sửa code.
 */
```

Phép tính nằm gọn trong bốn dòng:

```tsx
// src/app/admin/matches/page.tsx — trích
  const confirmed = byStatus.CONFIRMED ?? 0
  const rejected = byStatus.REJECTED ?? 0
  const decided = confirmed + rejected
  const precision = decided > 0 ? confirmed / decided : null
```

Chỉ số này là **precision** — độ chính xác — nghĩa là: trong số những gợi ý mà đã có người bấm quyết định, bao nhiêu phần trăm được xác nhận là đúng.

Mẫu số cố ý **không** phải tổng số gợi ý. Những gợi ý còn ở trạng thái `SUGGESTED` chưa ai đụng tới thì chưa biết đúng hay sai, và đưa chúng vào mẫu số sẽ kéo tỷ lệ xuống một cách vô nghĩa. Khi chưa ai quyết định gì, `precision` là `null` và trang hiện chữ "chưa đủ dữ liệu" thay vì hiện 0%.

Dữ liệu để tính đến từ đâu? Từ mỗi lần ai đó bấm "Đúng rồi" hoặc "Không phải": `decideMatchAction` ghi `status`, `decidedById` và `decidedAt` vào `MatchCandidate`, còn cột `breakdown` giữ nguyên điểm và sáu thành phần **tại thời điểm gợi ý**. Hệ thống ghi lại quyết định vừa để đóng luồng nghiệp vụ, vừa để sau này đo xem bộ chấm điểm đang đúng bao nhiêu phần trăm.

Trang còn hiển thị trọng số đang dùng, kèm một câu hướng dẫn chỉ thẳng vào file cần sửa:

```tsx
// src/app/admin/matches/page.tsx — trích
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          Sáu thành phần dưới đây cộng lại bằng 1. Sửa chúng trong{' '}
          <code className="font-mono text-xs">src/config/site.ts</code>, rồi bấm quét lại để áp dụng
          cho toàn bộ dữ liệu cũ.
        </p>
```

Đưa đường dẫn file vào giao diện quản trị là một quyết định lạ nếu bạn nghĩ về người dùng cuối, và hợp lý nếu bạn nghĩ về người vận hành hệ thống này — nhiều khả năng là một giáo viên tin học hoặc chính bạn, sáu tháng sau, khi đã quên mất trọng số nằm ở đâu.

### Ba mức đo, từ rẻ tới đắt

**Mức 1 — bộ cặp cố định trong seed.** `seed.ts` có 5 cặp được thiết kế để engine tìm ra, mỗi cặp nhắm một kiểu khớp, cộng 20 tin đơn lẻ đóng vai đối chứng âm. Chạy `npm run db:reset` rồi truy vấn:

```sql
-- chạy trong psql: docker compose exec db psql -U lostlink -d lostlink
SELECT l."publicId" AS lost, f."publicId" AS found, ROUND(m.score::numeric, 4) AS score
FROM match_candidates m
JOIN items l ON l.id = m."lostItemId"
JOIN items f ON f.id = m."foundItemId"
ORDER BY m.score DESC;
```

Hai con số cần theo dõi. **Recall trên 5 cặp thiết kế**: cả năm phải có mặt trong kết quả; mất một cặp là hồi quy. **Số cặp giả**: con số này không cần bằng 0 — một gợi ý sai mà người dùng bấm "Không phải" trong hai giây thì rẻ hơn nhiều so với một cặp đúng bị bỏ sót — nhưng nó không được tăng đột ngột sau khi bạn chỉnh gì đó.

**Mức 2 — dữ liệu quyết định thật.** Sau một học kỳ, câu truy vấn quan trọng nhất là câu này:

```sql
-- chạy trong psql: docker compose exec db psql -U lostlink -d lostlink
SELECT width_bucket(score, 0.4, 1.0, 6) AS bucket,
       COUNT(*) FILTER (WHERE status = 'CONFIRMED') AS dung,
       COUNT(*) FILTER (WHERE status = 'REJECTED')  AS sai
FROM match_candidates
WHERE status IN ('CONFIRMED', 'REJECTED')
GROUP BY 1 ORDER BY 1;
```

Nó trả lời câu hỏi cốt lõi: **điểm có tương quan với sự thật không**. Nếu bậc 0,8–0,9 có tỷ lệ đúng cao hơn hẳn bậc 0,4–0,5 thì bộ chấm điểm đang xếp hạng đúng, và việc còn lại chỉ là đặt ngưỡng. Nếu hai bậc ngang nhau thì trọng số đang sai, và không ngưỡng nào cứu được.

Hai con số nữa đáng theo dõi. **Tỷ lệ `EXPIRED`** — gợi ý không ai buồn quyết định; cao nghĩa là giao diện chưa đủ rõ hoặc gợi ý quá yếu để đáng bấm. **Số cặp bị bỏ sót**, đo bằng cách đối chiếu `Claim` đã `HANDED_OVER` với `MatchCandidate`: một món đồ về đúng tay chủ mà hệ thống chưa từng gợi ý cặp đó là một lần bỏ sót thật, và đó là loại sai đắt nhất.

**Mức 3 — quét lại toàn bộ và so hai lần chạy.** Sao lưu `match_candidates` sang một table tạm, đổi `MATCH_WEIGHTS`, bấm nút quét lại, rồi so hai bảng: cặp nào mới xuất hiện, cặp nào biến mất, cặp nào đổi thứ hạng.

Bước cuối là bước quan trọng nhất và cũng dễ quên nhất: **kiểm riêng những cặp đã `CONFIRMED` ở lần chạy cũ**. Đó là nhãn đúng do người thật gán. Nếu bộ trọng số mới đẩy một cặp như vậy xuống dưới ngưỡng thì đó là hồi quy rõ ràng, và phải hoàn tác.

---

## 24.11 Cách chỉnh trọng số

Sáu số, một chỗ, tổng bằng 1. Bốn tình huống thường gặp:

| Triệu chứng | Hướng chỉnh |
|---|---|
| Mọi cái bình nước được gợi ý cho nhau — cùng loại nhưng khác hẳn | Giảm `category` xuống 0,18, tăng `keyword` lên 0,34. Loại đồ đang được tin quá mức so với nội dung mô tả |
| Bỏ sót cặp đúng khi hai người dùng từ khác nhau | **Không** phải bài toán của trọng số mà của từ vựng: thêm nhóm vào `SYNONYM_GROUPS`, hoặc nâng `limit` của `keywordList` |
| Gợi ý những cặp cách xa nhau về thời gian | Tăng `time` lên 0,16, giảm `location` xuống 0,11. Hoặc siết `TIME_WINDOW_DAYS` từ 75 xuống 45 — rẻ hơn vì cắt ngay ở bước lọc thô |
| Cặp đúng bị chốt chặn giết oan vì người dùng hay chọn sai loại đồ | Nới điều kiện: `keywordPart.raw < 0.25` thành `< 0.15`, hoặc đổi hệ số 0,35 thành 0,5 |

Dòng thứ hai của bảng đáng nhấn mạnh, vì nó là lỗi chẩn đoán phổ biến nhất. Khi engine bỏ sót một cặp, phản xạ đầu tiên là chỉnh trọng số. Nhưng nếu nguyên nhân là hai người dùng hai từ khác nhau mà bảng synonym không nối được, thì tăng `keyword` từ 0,30 lên 0,40 chỉ làm cho một điểm số vốn đã thấp được nhân với một số lớn hơn — vẫn thấp. Chữa đúng bệnh là thêm một nhóm vào `SYNONYM_GROUPS`.

Ba việc bắt buộc sau khi chỉnh. Chạy lại `npm run db:reset` để seed sinh lại `MatchCandidate` với trọng số mới. Bấm nút quét lại ở khu admin nếu đang chạy trên dữ liệu thật. Và ghi lại con số cũ cùng con số mới ở đâu đó — trong commit message, trong một file `docs/`, ở đâu cũng được — vì sáu tháng sau sẽ có người hỏi vì sao `keyword` là 0,30 chứ không phải 0,25, và người đó nhiều khả năng là bạn.

> **GÕ GÌ, GÕ Ở ĐÂU.** Chuỗi lệnh đầy đủ sau khi đổi `MATCH_WEIGHTS`, chạy trong thư mục `lostlink-school/`: `npm run test -- score` để chắc rằng không test quan hệ nào đỏ; `npm run db:reset` để seed sinh lại toàn bộ dữ liệu và `MatchCandidate` theo trọng số mới; `npm run dev` rồi mở `http://localhost:3000/admin/matches` để nhìn bảng điểm mới. Nếu bạn đang chạy trên dữ liệu thật chứ không phải seed, **đừng** chạy `db:reset` — dùng nút "Quét lại" trên chính trang đó, nó gọi `rescanAll({ limit: 400 })`.

---

## 24.12 Triết lý test: kiểm quan hệ, không kiểm con số

Mở `tests/score.test.ts` và đọc phần chú thích trước khi đọc một `it` nào:

```ts
// tests/score.test.ts — chú thích đầu file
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
```

Đây là đoạn đáng đọc kỹ nhất của chương về mặt phương pháp.

Hãy tưởng tượng bạn viết test theo kiểu bám con số: `expect(scoreMatch(lost, found).score).toBe(0.8633)`. Test ấy xanh hôm nay. Ngày mai bạn đổi `category` từ 0,22 xuống 0,20 — một thay đổi hoàn toàn hợp lệ — và test đỏ. Bạn nhìn vào test, thấy nó đỏ vì lý do bạn đã biết trước, và bạn sửa con số trong test cho khớp.

Lần thứ hai cũng vậy. Lần thứ ba cũng vậy. Đến lần thứ tư, bạn sửa con số mà không đọc nữa. Và đúng lần đó, test đỏ vì một lý do khác — bạn vừa làm hỏng cơ chế chuẩn hoá trọng số — nhưng bạn đã học được thói quen sửa test cho khớp code thay vì đọc xem code sai gì.

**Một bộ test hay đỏ oan là một bộ test sẽ bị bỏ qua.**

Cách viết đúng là hỏi: tính chất nào của hàm này phải luôn đúng, bất kể trọng số là bao nhiêu? Bộ test thật trả lời bằng sáu nhóm.

**Cặp đúng phải cao hơn cặp sai:**

```ts
// tests/score.test.ts — trích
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
```

Không con số nào xuất hiện. Chỉ có một dấu lớn hơn. Test này đúng với mọi bộ trọng số hợp lý và chỉ đỏ khi bộ chấm điểm thật sự sai.

**Thành phần điểm phải giảm đơn điệu theo khoảng cách thời gian:**

```ts
// tests/score.test.ts — trích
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
```

Ba bất đẳng thức thay cho bảy con số. Nếu ai đó đảo nhầm hai bậc trong `scoreTime`, test đỏ ngay và tên nó nói đúng cái gì hỏng.

**Chốt chặn phải hoạt động, ngay cả khi mọi thứ khác hoàn hảo:**

```ts
// tests/score.test.ts — trích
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
```

Test này cố ý dựng tình huống xấu nhất: cùng một `Location`, cùng giờ. Hai tín hiệu ấy sẽ đóng góp rất cao. Và test khẳng định điểm cuối vẫn dưới ngưỡng.

Con số 0,42 có xuất hiện ở đây, và đó là một ngoại lệ có lý: nó không phải một điểm số tính ra được mà là **ngưỡng nghiệp vụ** — biên giới giữa "hiện ra cho người dùng" và "im lặng". Kiểm một quyết định nghiệp vụ bằng con số của chính quyết định đó là hợp lệ.

**Giá trị trả về luôn hợp lệ, với mọi đầu vào:**

```ts
// tests/score.test.ts — trích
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
```

Trường hợp thứ hai trong mảng là trường hợp đáng giá nhất: cả ba thành phần có thể bị loại đều bị loại cùng lúc, tức `applicableWeight` xuống mức thấp nhất là 0,64. Đây chính là chỗ dễ sinh ra `NaN` hoặc một điểm vượt 1 nếu bạn viết sai công thức chuẩn hoá.

Cuối cùng, hàm `makeItem` là kỹ thuật đáng chép sang mọi dự án khác:

```ts
// tests/score.test.ts — trích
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
```

Một object mặc định đầy đủ, cộng `...overrides` ở cuối để mỗi test chỉ khai đúng thứ nó quan tâm. Nhờ vậy `makeItem({ colorTag: 'PURPLE' })` đọc lên thành một câu rõ ràng: "giống mọi thứ, chỉ khác màu". Không có nó, mỗi test phải khai đủ mười field và người đọc không phân biệt được field nào là bối cảnh, field nào là điều đang được kiểm.

`occurredAt` là một ngày cố định viết cứng chứ không phải `new Date()`. Test dùng thời gian hiện tại là test sẽ đỏ vào một đêm nào đó khi ai đó chạy nó lúc nửa đêm giao thừa.

---

## 24.13 Tự kiểm tra

1. Kể tên sáu thành phần điểm cùng trọng số của chúng. Với mỗi cái, nói nó trả lời câu hỏi gì.
2. Vì sao `MATCH_WEIGHTS` nằm ở `src/config/site.ts` chứ không nằm trong `score.ts`? Kể một chỗ khác trong dự án cũng đọc hằng số này.
3. `scoreCategory` cho 0,5 khi cả hai bên đều là `OTHER`, thay vì cho 1. Giải thích lý do bằng một câu.
4. Danh sách `NEAR` trong `score.ts` và `NEAR_CATEGORY` trong `engine.ts` khác nhau. Nêu nguyên tắc phân biệt hai bảng, và cho biết bảng nào rộng hơn, vì sao.
5. Mô tả bằng số điều gì xảy ra nếu thành phần `brand` không chấm được mà ta tính nó là 0 thay vì loại nó ra. Dùng một tin bỏ trống cả `color`, `location` và `brand` làm ví dụ.
6. `applicableWeight` không bao giờ nhỏ hơn 0,64. Chứng minh con số đó, và nói hệ số phóng đại tối đa là bao nhiêu.
7. Vì sao hai chốt chặn nhân vào tổng thay vì được cài thành một trọng số âm hoặc một thành phần thứ bảy?
8. Chốt thứ nhất cần hai điều kiện đồng thời đúng. Cho một ví dụ mà chỉ một điều kiện đúng, và giải thích vì sao lúc đó không nên chặn.
9. `highlights` lọc theo `raw >= 0.5` nhưng sắp xếp theo `contribution`. Vì sao dùng hai đại lượng khác nhau cho hai việc?
10. Bốn lưới lọc trong `fetchCandidates` dùng những index nào? Lưới nào hiện chưa có index phù hợp?
11. Giải thích biểu thức `item.keywords.length > 0 ? { keywords: { hasSome: ... } } : { id: '' }`. Vì sao `{ id: '' }` là cách tắt nhánh này?
12. Chứng minh rằng chi phí `runMatching` cho một tin không tăng theo số tin trong database. Chỉ ra hai hằng số làm nên tính chất đó.
13. Kể lại lỗi `created.length > 0`: hiện tượng người dùng nhìn thấy là gì, nguyên nhân ở dòng nào, và bản sửa kiểm cái gì thay thế?
14. `rescanAll` chạy tuần tự có chủ đích. Nêu lý do, và nói cách làm nhanh hơn mà vẫn an toàn.
15. Với cặp 2 ở mục 24.9, tính lại `contribution` của `keyword` nếu bạn đổi `MATCH_WEIGHTS.keyword` từ 0,30 thành 0,34 (giữ nguyên các trọng số khác). Điểm cuối đổi bao nhiêu?
16. `precision` trên trang `/admin/matches` có mẫu số là gì? Vì sao không lấy tổng số gợi ý làm mẫu số?
17. Truy vấn `width_bucket` ở mục 24.10 trả lời câu hỏi gì? Kết quả thế nào thì bạn kết luận trọng số đang sai?
18. Nêu ba lý do vì sao một bộ test bám vào con số cụ thể là có hại. Cho một ví dụ về cách viết lại cùng ý đó thành test kiểm quan hệ.

---

## 24.14 Prompt cho chương này

### Prompt 1 — Viết bộ chấm điểm có chuẩn hoá lại trọng số

```text
# ROLE
Bạn là engineer viết bộ chấm điểm cho một hệ thống ghép nối, quen với việc
xử lý dữ liệu thiếu sao cho không phạt oan người dùng.

# CONTEXT
Dự án LostLink School — hệ thống báo mất và trả lại đồ thất lạc trong trường
học Việt Nam. TypeScript 5.9 strict. File đích: src/server/matching/score.ts.
File này phải là hàm thuần: không import db, không async, không đọc file.
Đã có sẵn:
  - MATCH_WEIGHTS từ '@/config/site' — object với 6 khoá:
    category 0.22, color 0.13, keyword 0.30, location 0.15, time 0.12, brand 0.08
  - coverage, jaccard, fuzzyCoverage, keywordSet, toSearchText từ '@/lib/text-vi'
  - type Category và ColorTag từ '@/generated/prisma/enums'
Đặc thù dữ liệu: người dùng thường bỏ trống ô màu, ô vị trí và ô hãng.
Một tin thiếu ba ô đó KHÔNG có nghĩa là tin đó kém khớp — nó chỉ có nghĩa là
người viết đang vội. Nếu tính các thành phần thiếu dữ liệu là 0 điểm, tin ấy
mất tới 0.36 điểm trước khi có bất kỳ phép so sánh nào, và gần như không bao
giờ vượt được ngưỡng gợi ý 0.42.

# GOAL
Viết hàm scoreMatch(lost: ScorableItem, found: ScorableItem): MatchScore
cùng sáu hàm chấm từng thành phần.
Kết quả cuối cùng là điểm luôn nằm trong [0, 1] với mọi tổ hợp dữ liệu thiếu,
và tổng trọng số của các thành phần chấm được luôn bằng 1 (sai số làm tròn).

# CONSTRAINTS
- Không import gì từ database hay từ '@/server/db'
- Không dùng async, không dùng await
- Không hard-code lại sáu con số trọng số; phải đọc từ MATCH_WEIGHTS
- Không trả về NaN trong bất kỳ trường hợp nào, kể cả khi mọi ô đều trống
- Không đổi tên hàm scoreMatch hay tên sáu khoá thành phần

# RULES
1. Dòng đầu của mỗi khối code là comment ghi đường dẫn file.
2. Mỗi hàm chấm thành phần trả về object { raw, applicable, reason }, trong đó
   raw là 0..1, applicable là boolean, và reason là MỘT câu tiếng Việt hoàn
   chỉnh giải thích vì sao ra con số đó.
3. Ba thành phần color, location, brand phải trả applicable: false khi một bên
   thiếu dữ liệu. Ba thành phần còn lại luôn applicable: true.
4. Trọng số cuối của mỗi thành phần = MATCH_WEIGHTS[key] chia cho tổng trọng
   số của các thành phần applicable. Thành phần không applicable có weight 0.
5. Làm tròn raw, weight và contribution về 4 chữ số thập phân trước khi trả về.
6. Kẹp điểm cuối về [0, 1] rồi làm tròn 4 chữ số.
7. Trả thêm mảng highlights: tối đa 3 reason của các thành phần applicable có
   raw >= 0.5, sắp theo contribution giảm dần.

# OUTPUT
Trả về đúng một khối code TypeScript chứa type ScorableItem, type
ScoreComponent, type MatchScore, sáu hàm chấm thành phần, và scoreMatch.
Không kèm lời dẫn, không giải thích ngoài code và comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có chuỗi 'db' hay 'prisma' nào trong phần import ngoài type
- [ ] applicableWeight được tính TRƯỚC khi map ra components
- [ ] Có nhánh phòng chia cho 0 khi applicableWeight bằng 0
- [ ] Sáu khoá thành phần đúng tên: category, color, keyword, location, time, brand
- [ ] Với hai item mà colorTag, brand và location đều null, hàm vẫn trả về
      một số hữu hạn trong [0, 1]
- [ ] Mọi reason đều là câu tiếng Việt có dấu chấm cuối câu
```

**Vì sao prompt này viết như vậy.** Đoạn dài nhất của CONTEXT là đoạn giải thích tại sao thiếu dữ liệu không được tính 0, và nó cố ý **kể hậu quả bằng số** (0,36 điểm, ngưỡng 0,42) thay vì phát biểu nguyên tắc. Mô hình xử lý một con số cụ thể chắc chắn hơn một nguyên tắc trừu tượng: nói "hãy công bằng với tin thiếu dữ liệu" thì nó gật đầu rồi vẫn viết `raw: 0`, còn nói "mất 0,36 điểm trên thang 1 và không bao giờ vượt 0,42" thì nó hiểu đây là một lỗi tính toán chứ không phải một sở thích. RULES số 3 liệt kê thẳng ba thành phần nào được `applicable: false` và ba thành phần nào không, vì mô hình rất hay cho `category` trả `false` khi hai bên khác loại — nhầm lẫn giữa "không có dữ liệu" và "có dữ liệu và nó nói không khớp". Hai khái niệm ấy phải tách bạch, và tách bạch bằng cách liệt kê là rẻ nhất. CONSTRAINTS "không hard-code lại sáu con số" chặn một thói quen tệ: mô hình hay chép giá trị trọng số vào thẳng công thức cho gọn, và khi đó việc chỉnh trọng số ở `site.ts` không còn tác dụng gì — một lỗi im lặng hoàn hảo. Mục cuối của EVALUATION mô tả một trường hợp kiểm cụ thể chứ không phải một tính chất chung, vì mô hình kiểm được cái cụ thể trong đầu còn cái chung thì chỉ gật đầu.

### Prompt 2 — Viết bước lọc thô và vòng ghi kết quả

```text
# ROLE
Bạn là backend engineer viết tầng truy vấn cho một matching engine, quen với
việc chặn chi phí bằng index và bằng hằng số thay vì hy vọng dữ liệu nhỏ.

# CONTEXT
Dự án LostLink School. Next.js 16 App Router, Prisma 7.10, PostgreSQL 17.
File đích: src/server/matching/engine.ts, có 'server-only' ở dòng import đầu.
Model Item có các cột: id, kind (enum LOST|FOUND), status (enum có ACTIVE,
MATCHED, CLAIMED, RETURNED, ARCHIVED, REJECTED, DRAFT), category (enum 14 giá
trị), occurredAt (DateTime), keywords (String[]), và quan hệ location.
Index đã có: [kind, status, createdAt desc], [category], [occurredAt],
[locationId], [reporterId].
Model MatchCandidate có @@unique([lostItemId, foundItemId]), cột score (Float),
breakdown (Json), status (enum SUGGESTED|CONFIRMED|REJECTED|EXPIRED).
Đã có sẵn scoreMatch(lost, found) từ './score' — hàm thuần, đồng bộ.
Quy mô mục tiêu: một trường học có thể tích luỹ 5.000 tin. Ghép nối chạy đồng
bộ ngay trong request khi người dùng bấm Gửi, nên chi phí một lần chạy phải
KHÔNG tăng theo số tin trong database.
Người dùng đã bấm "Không phải" cho một cặp thì hệ thống không được gợi ý lại
cặp đó, kể cả khi lần chấm điểm sau cho điểm cao hơn.

# GOAL
Viết ba hàm: fetchCandidates (lọc thô, không chấm điểm), findSuggestions
(chấm điểm và lọc theo ngưỡng, chưa ghi database), và runMatching (ghi kết
quả vào match_candidates).
Kết quả cuối cùng là runMatching trả về { created, updated, suggestions },
trong đó created chỉ chứa những cặp VỪA được tạo lần đầu.

# CONSTRAINTS
- Không dùng raw SQL; chỉ dùng Prisma Client API
- Không dùng Promise.all cho vòng lặp ghi database
- Không xoá hay tạo lại dòng MatchCandidate đã tồn tại; chỉ update
- Không đưa tin có status REJECTED hay ARCHIVED vào danh sách ứng viên
- Không để số ứng viên vượt quá một hằng số khai ở đầu file

# RULES
1. Dòng đầu của khối code là comment ghi đường dẫn file.
2. Khai hai hằng số ở đầu file: cửa sổ thời gian tính bằng ngày, và số ứng
   viên tối đa. Mỗi hằng số có một JSDoc một dòng.
3. fetchCandidates lọc bằng bốn điều kiện: kind ngược lại, status trong
   [ACTIVE, MATCHED], occurredAt trong cửa sổ hai chiều, và OR giữa
   "category thuộc tập gần" với "keywords giao nhau".
4. Khi tin không có keyword nào, nhánh OR thứ hai phải là một điều kiện không
   bao giờ đúng, viết inline bằng toán tử ba ngôi — không dựng where bằng if.
5. runMatching duyệt từng gợi ý: chưa có thì create và đẩy vào created; đã có
   và status là REJECTED thì bỏ qua hoàn toàn; còn lại thì update và đẩy id
   vào updated.
6. Sau vòng lặp, chuyển status của mọi tin có gợi ý từ ACTIVE sang MATCHED
   bằng ĐÚNG MỘT lệnh updateMany.
7. Mỗi hàm có JSDoc nêu vì sao nó tồn tại, không chỉ nêu nó làm gì.

# OUTPUT
Trả về đúng một khối code TypeScript. Sau khối code, thêm một bảng Markdown
ba cột: bước, chi phí theo O lớn, và hằng số nào chặn chi phí đó.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có 'server-only' ở dòng import đầu tiên
- [ ] take: được truyền vào findMany của fetchCandidates
- [ ] Nhánh OR thứ hai dùng toán tử ba ngôi, không dùng if
- [ ] Nhánh REJECTED dùng continue, không dùng update
- [ ] updateMany có điều kiện status: 'ACTIVE' trong where
- [ ] Bảng cuối có một dòng kết luận chi phí một lần chạy là O(1) theo số tin
```

**Vì sao prompt này viết như vậy.** Câu quan trọng nhất nằm ở cuối CONTEXT: *"chi phí một lần chạy phải KHÔNG tăng theo số tin trong database"*. Không có câu đó, mô hình sẽ viết một `findMany` không có `take` và một vòng lặp chấm điểm trên toàn bộ kết quả — code ấy đúng logic, chạy được với dữ liệu seed, và chậm dần theo từng tuần trên hệ thống thật. Đây là loại yêu cầu mà bạn phải phát biểu thành **tính chất** chứ không phải thành mệnh lệnh, vì mệnh lệnh "hãy giới hạn số ứng viên" thì mô hình đặt đại một con số, còn tính chất thì buộc nó suy ra chỗ nào cần chặn. Bảng ba cột trong OUTPUT phục vụ cùng mục đích: muốn điền được cột "hằng số nào chặn chi phí đó", mô hình phải rà lại từng bước và tự phát hiện bước nào chưa có gì chặn. RULES số 5 tách ba nhánh của vòng ghi thành ba câu riêng vì nhánh `REJECTED` là nhánh mô hình hay bỏ sót nhất — nó không phải một trường hợp kỹ thuật mà là một quyết định sản phẩm, và mô hình không đoán được quyết định sản phẩm. CONSTRAINTS "không dùng `Promise.all` cho vòng lặp ghi" đi ngược trực giác "song song thì nhanh hơn", nên nó phải đứng ở CONSTRAINTS chứ không phải RULES: đây là một điều cấm, và điều cấm đi ngược trực giác thì cần được nói thẳng.

### Prompt 3 — Viết bộ test kiểm quan hệ cho bộ chấm điểm

```text
# ROLE
Bạn là engineer viết test cho một hệ thống tính điểm mà các tham số sẽ còn
được tinh chỉnh nhiều lần, nên test phải sống sót qua các lần tinh chỉnh đó.

# CONTEXT
Dự án LostLink School. Vitest 4, alias '@' trỏ tới src.
File test đích: tests/score.test.ts.
Module cần test: src/server/matching/score.ts, export scoreMatch, scoreLabel,
itemKeywords, và type ScorableItem.
scoreMatch trả về { score, components, highlights }, trong đó components là
mảng 6 phần tử, mỗi phần tử có { key, raw, weight, contribution, reason,
applicable }.
Sáu key: category, color, keyword, location, time, brand.
Ngưỡng nghiệp vụ để một cặp được gợi ý là 0.42 — đây là hằng số nghiệp vụ,
không phải điểm số tính ra được.
Trọng số của sáu thành phần SẼ được chỉnh trong tương lai. Một bộ test khẳng
định điểm bằng đúng một con số thập phân sẽ đỏ mỗi lần chỉnh, và sau vài lần
đỏ oan thì người ta bắt đầu sửa test cho khớp code thay vì đọc xem code sai gì.

# GOAL
Viết file test đầy đủ cho scoreMatch.
Kết quả cuối cùng là bộ test xanh với bộ trọng số hiện tại, VÀ vẫn xanh nếu
ai đó đổi category từ 0.22 thành 0.20 và keyword từ 0.30 thành 0.32.

# CONSTRAINTS
- Chỉ dùng describe, it, expect từ vitest
- Không mock gì; scoreMatch là hàm thuần
- Không dùng new Date() không tham số ở bất kỳ đâu
- Không viết expect(...).toBe(<số thập phân nhiều chữ số>) cho điểm cuối
- Không dùng snapshot test

# RULES
1. Dòng đầu là comment ghi đường dẫn file, sau đó là JSDoc nêu chiến lược test
   của file: kiểm quan hệ chứ không kiểm con số cụ thể.
2. Có một hàm makeItem(overrides: Partial<ScorableItem> = {}) trả về một
   ScorableItem mặc định đầy đủ, với ...overrides ở cuối object.
3. Mọi mốc thời gian là ngày viết cứng có kèm offset múi giờ +07:00.
4. Với mỗi tính chất dưới đây, viết ít nhất một test:
   - cặp đúng được chấm cao hơn cặp sai
   - thành phần không đủ dữ liệu có applicable false và weight 0
   - tổng weight của mọi thành phần bằng 1 với sai số làm tròn
   - tin thiếu dữ liệu không bị phạt quá nặng so với tin đầy đủ
   - chốt chặn hoạt động dù vị trí và thời gian đều hoàn hảo
   - điểm thành phần thời gian giảm đơn điệu khi khoảng cách tăng
   - điểm cuối luôn trong [0, 1] kể cả khi mọi ô tuỳ chọn đều null
5. Ưu tiên toBeGreaterThan, toBeLessThan, toBeCloseTo. Chỉ dùng toBe cho giá
   trị rời rạc như true, false, 0, 1.
6. Được phép so với hằng số 0.42, vì đó là ngưỡng nghiệp vụ.
7. Tên mỗi it viết bằng tiếng Việt, mô tả hành vi, đọc lên thành câu hoàn chỉnh.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung file test.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có expect nào so sánh điểm cuối với một số có 3 chữ số thập phân
      trở lên, ngoại trừ hằng số 0.42
- [ ] makeItem có ...overrides ở CUỐI object, không phải đầu
- [ ] Không có new Date() rỗng tham số nào
- [ ] Test tổng weight dùng toBeCloseTo, không dùng toBe
- [ ] Có ít nhất một test dựng tình huống "mọi thứ hoàn hảo trừ hai điều kiện
      chốt chặn" và khẳng định điểm vẫn thấp
- [ ] Mọi tên it đọc lên thành câu tiếng Việt hoàn chỉnh
```

**Vì sao prompt này viết như vậy.** Câu định nghĩa GOAL ở đây khác thường và cố ý: nó không nói "bộ test phải xanh" mà nói "bộ test phải **vẫn** xanh sau khi đổi hai trọng số cụ thể". Phát biểu như vậy biến một yêu cầu về phong cách thành một tiêu chí kiểm được, và mô hình có thể tự đối chiếu từng `expect` với nó. Đoạn cuối CONTEXT kể hẳn hậu quả xã hội của test đỏ oan — người ta bắt đầu sửa test cho khớp code — vì đó là lý do thật khiến quy tắc này quan trọng, và một mô hình hiểu lý do sẽ áp dụng nhất quán hơn một mô hình chỉ nhận lệnh cấm. RULES số 6 cho phép một ngoại lệ và nói rõ vì sao: không có nó, mô hình sẽ hiểu "cấm mọi con số" và viết những test vòng vo để né hằng số 0,42, khiến chúng khó đọc hơn mà không an toàn hơn. Nêu rõ ranh giới của một điều cấm quan trọng ngang với chính điều cấm. RULES số 2 và mục EVALUATION tương ứng nhắc `...overrides` phải ở **cuối** object, vì đặt ở đầu là một lỗi âm thầm: code vẫn chạy, test vẫn xanh, nhưng mọi giá trị bạn truyền vào đều bị giá trị mặc định ghi đè, và bạn ngồi nhìn một test khẳng định điều nó không hề kiểm.

---

## 24.15 Nếu bị kẹt

**Điểm luôn bằng 0 dù mọi thành phần trông đúng.** Kiểm `applicableWeight`. Nếu bạn tính nó sau khi đã map ra `components`, mọi `weight` sẽ là 0 và mọi `contribution` cũng vậy. Thứ tự bắt buộc: tính tổng trọng số applicable trước, rồi mới map.

**Điểm là `NaN`.** Ba nguồn theo thứ tự phổ biến. Một: `applicableWeight` bằng 0 và bạn chia cho nó — nhánh `applicableWeight > 0` trong biểu thức tính `weight` tồn tại đúng để chặn chuyện này. Hai: `jaccard` hoặc `coverage` trả về `NaN` vì tập rỗng; xem lại Chương 23. Ba: `occurredAt` là một `Date` không hợp lệ, thường do chuỗi từ form không parse được — `new Date('invalid').getTime()` trả về `NaN` và nó lan ra toàn bộ phép tính.

**Tổng `weight` không bằng 1.** Nếu lệch nhiều thì bạn đang chia cho tổng của **mọi** thành phần thay vì tổng của thành phần applicable. Nếu chỉ lệch ở chữ số thứ tư thì đó là sai số làm tròn và nó bình thường — dùng `toBeCloseTo(1, 2)` trong test.

**Engine gợi ý toàn cặp vô lý.** Kiểm chốt thứ nhất theo hộp CHẾ ĐỘ HỎNG ở mục 24.4. Nếu chốt đúng mà vẫn vô lý, nhìn `MATCH_MIN_SCORE`: giá trị mặc định là 0,42, và nếu file `.env` của bạn đặt nó thành 0,2 thì hệ thống sẽ gợi ý gần như mọi thứ.

**Engine không tìm thấy cặp nào dù bạn biết cặp đó tồn tại.** Chẩn đoán theo thứ tự bốn lưới lọc. Một: hai tin có cùng `kind` không — một cặp LOST × LOST sẽ không bao giờ được xét. Hai: `status` của tin bên kia có nằm trong `[ACTIVE, MATCHED]` không — một tin đã `CLAIMED` bị loại ngay ở bước lọc thô. Ba: `occurredAt` có cách nhau quá 75 ngày không. Bốn: hai tin có cùng `category` hoặc `category` gần nhau, hoặc có ít nhất một keyword chung không. Nếu qua cả bốn lưới mà vẫn không thấy, in điểm ra bằng cách gọi `findSuggestions` trực tiếp — có thể cặp đó đang dưới ngưỡng 0,42.

**Người dùng nhận thông báo trùng.** Kiểm chỗ gọi `notify`: điều kiện phải là "cặp này có nằm trong `created` không", không phải "`created` có phần tử nào không". Đọc lại mục 24.7.

**Một cặp đã bị bác bỏ lại hiện ra.** Nhánh `if (existing.status === 'REJECTED') continue` bị thiếu, hoặc bạn viết `update` trước khi kiểm nhánh đó. Thứ tự trong `runMatching` là: tra, kiểm chưa tồn tại, kiểm `REJECTED`, rồi mới `update`.

**`npm run db:reset` xong mà `match_candidates` vẫn rỗng.** Seed có gọi hàm sinh `MatchCandidate` không? Nếu có mà vẫn rỗng, nhiều khả năng mọi cặp đều dưới ngưỡng. Kiểm bằng cách hạ tạm `MATCH_MIN_SCORE` xuống 0,1 rồi chạy lại — nếu lúc đó có dòng, vấn đề nằm ở bộ chấm điểm chứ không nằm ở luồng ghi.

**Điểm trong database khác điểm bạn tính tay.** Nhớ rằng `prisma/seed.ts` có một bản sao rút gọn của tokenizer — không có bước synonym, danh sách stopword ngắn hơn — vì `tsx` không hiểu alias `@/`. Dữ liệu do seed sinh ra không giống hệt dữ liệu do hệ thống thật sinh ra. Muốn con số đúng đường chạy thật, đăng một tin mới qua giao diện rồi so.

**Test đỏ sau khi bạn chỉnh trọng số.** Đọc tên test trước khi sửa gì. Nếu tên nó nói về một **quan hệ** (cặp đúng cao hơn cặp sai, điểm giảm dần theo thời gian) thì test đúng và bộ trọng số mới của bạn sai. Nếu tên nó nói về một con số cụ thể thì test viết sai ngay từ đầu — sửa test, và sửa theo hướng biến nó thành test quan hệ.

**Đọc thêm ở đâu.** Với các chỉ số đánh giá hệ thống xếp hạng — precision, recall, và vì sao hai cái này đánh đổi nhau — chương *Evaluation in information retrieval* trong *Introduction to Information Retrieval* của Manning là bản giải thích rõ nhất mà không cần nền toán nặng. Với `width_bucket` và các hàm thống kê của Postgres, `postgresql.org/docs/17/functions-conditional.html` có phần tham chiếu đầy đủ. Với Prisma, phần `Filtering and Sorting` trong tài liệu chính thức giải thích `hasSome` và các toán tử mảng, và nhớ kiểm thanh chọn version đang là 7.

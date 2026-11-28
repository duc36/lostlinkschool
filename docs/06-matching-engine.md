# 06 — Matching engine

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Làm sao máy nhận ra "bình nước màu xanh" và "bình giữ nhiệt xanh dương có sticker con mèo" là cùng một món |
| Dành cho ai đọc | Người sắp chỉnh trọng số, sắp thêm một thành phần điểm, hoặc đang tìm hiểu vì sao một cặp được gợi ý |
| Nguồn số liệu | `src/lib/text-vi.ts`, `src/server/matching/score.ts`, `src/server/matching/engine.ts`, `src/config/site.ts`, `src/config/server-rules.ts`, `tests/text-vi.test.ts`, `tests/score.test.ts` |
| Mốc thời gian của bản chụp | 28/08/2026 — bản rà lại sau khi code hoàn thành, mọi con số đo lại trên code hiện tại |

---

## 1. Bài toán

Hai người mô tả cùng một món đồ bằng hai bộ từ khác nhau, và không bộ nào sai. Người mất viết *"Bình nước màu xanh"* — ngắn, vì họ đang vội và vì trong đầu họ cái bình đó chỉ có một. Người nhặt viết *"Bình giữ nhiệt xanh dương có sticker con mèo"* — dài hơn, vì họ đang cầm cái bình trên tay.

Máy phải nhận ra hai câu này nói về một thứ. Bốn rào cản đứng chắn giữa.

**Rào thứ nhất, dấu tiếng Việt.** `"Bình"` và `"binh"` là hai chuỗi khác nhau với máy nhưng cùng một từ với người. Unicode còn cho phép viết `"ề"` bằng một code point hoặc bằng `"e"` cộng hai dấu — nhìn giống hệt trên màn hình mà không bằng nhau khi so sánh.

**Rào thứ hai, từ đồng nghĩa.** *"bình giữ nhiệt"* là *"bình nước"*; *"máy tính"* là *"casio"* trong ngữ cảnh trường học; *"cặp"* là *"balo"*. Không cặp nào trùng nhau về mặt ký tự.

**Rào thứ ba, độ dài lệch nhau.** Người nhặt luôn mô tả chi tiết hơn người mất vì họ đang nhìn thấy món đồ. Một phép đo phạt sự chênh lệch đó sẽ phạt oan mọi cặp đúng.

**Rào thứ tư, lỗi gõ.** *"casiio"*, *"binh nươc"*, *"sitcker"* — gõ tiếng Việt có dấu trên điện thoại, giữa giờ ra chơi.

Cộng thêm một ràng buộc vật lý mà không phép đo văn bản nào biết: **người ta chỉ nhặt được món đồ sau khi nó bị đánh rơi**. Một tin nhặt được ghi thời điểm sớm hơn tin mất thì gần như chắc chắn không phải cùng một món, dù mô tả trùng đến đâu.

## 2. Pipeline bốn bước xử lý tiếng Việt

Toàn bộ nằm ở `src/lib/text-vi.ts`. File này là hàm thuần: không đọc database, không gọi mạng, nên test được bằng Vitest mà không cần dựng gì.

### Bước 1 — `normalize`

```typescript
export function normalize(input: string): string {
  return input.normalize('NFC').toLowerCase().trim()
}
```

`NFC` là Normalization Form C — dạng chuẩn hoá gộp ký tự và dấu thành một code point duy nhất. Không có bước này thì `"ề"` gõ từ Telex và `"ề"` copy từ một trang web có thể không bằng nhau.

### Bước 2 — `deaccent`

Bảng tra `VN_CHAR_MAP` với 67 ánh xạ ký tự về ASCII. Comment giải thích vì sao dùng bảng tra thay vì cách phổ biến `normalize('NFD').replace(/\p{Diacritic}/gu, '')`: cách kia **không xử lý được chữ đ**, và chậm hơn trên chuỗi dài. Chữ `đ` không phải `d` cộng dấu mà là một chữ cái riêng trong Unicode, nên bỏ dấu bằng regex sẽ để nó nguyên vẹn và `"đen"` không bao giờ khớp `"den"`.

Đi kèm là `stripPunctuation` bỏ mọi ký tự không phải chữ, số hoặc khoảng trắng rồi gộp khoảng trắng thừa. Hai bước ghép lại thành `toSearchText` — chính là giá trị lưu vào `Item.searchText`.

### Bước 3 — `tokenize`

Cắt theo khoảng trắng, bỏ token dưới 2 ký tự, bỏ stopword. `STOPWORDS` có 61 từ và danh sách đó **ngắn có chủ đích**: comment ghi rằng bỏ quá nhiều từ sẽ xoá mất tín hiệu thật — *"cái"* trong *"cái kẹp tóc"* là rác, nhưng *"nước"* trong *"bình nước"* thì không. Danh sách vì vậy chỉ có đại từ, giới từ, lượng từ, vài động từ quá phổ biến (`mat`, `nhat`, `quen`), và mười từ tiếng Anh hay lẫn vào (`the`, `of`, `and`, `or`, `with`, `for`, `in`, `on`, `at`, `is`).

### Bước 4 — `expandTokens`

Đây là bước làm nên khác biệt.

```typescript
export function expandTokens(tokens: string[]): Set<string> {
  const out = new Set(tokens)                              // 1. unigram

  const bigrams: string[] = []
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`)
  }

  for (const token of [...tokens, ...bigrams]) {           // 2. synonym
    const synonyms = SYNONYM_INDEX.get(token)
    if (synonyms) for (const s of synonyms) out.add(s)
  }

  for (const bigram of bigrams) out.add(bigram)            // 3. bigram

  return out
}
```

Ba việc, và **thứ tự giữa chúng là một quyết định thiết kế, không phải chuyện ngẫu nhiên**. Nhận nguyên tập token đơn; dựng bigram — cụm hai từ liền nhau — vì nhiều nhóm synonym được định nghĩa theo cụm chứ không phải từ đơn (`"binh nuoc"`, `"may tinh"`, `"dien thoai"`); tra bảng synonym cho cả unigram lẫn bigram và **chèn kết quả trước**; chỉ sau đó mới chèn chính các bigram.

Lý do của thứ tự đó nằm ở `keywordList`, hàm cắt tập kết quả để lưu vào database. `Set` của JavaScript giữ nguyên thứ tự chèn, nên cắt tập tức là cắt phần chèn sau cùng. Bigram nhiều hơn synonym rất nhiều (một mô tả n token sinh ra n−1 bigram) và mang ít tín hiệu hơn hẳn, nên nếu chèn bigram trước thì chính bước synonym — bước duy nhất giải quyết được rào thứ hai ở mục 1 — sẽ là thứ bị cắt mất. Mục 8 có số đo của cả hai thứ tự.

`SYNONYM_GROUPS` có 30 nhóm: 19 nhóm cho loại vật (bình nước, máy tính, điện thoại, tai nghe, áo, cặp, bút, thước, thẻ, chìa khoá, USB, ví, kính, sách, đồng hồ, ô, giày, nón, sticker) và 11 nhóm cho màu, để `"xanh duong"` khớp cả `"blue"` lẫn `"xanh da troi"`. `SYNONYM_INDEX` là index ngược dựng một lần khi module được nạp, nên tra một token là O(1). Hàm trả về `Set` chứ không phải mảng, để phép giao ở tầng scoring chạy O(n) thay vì O(n·m).

### `keywordList` và giới hạn 64

`keywordList(input, limit = 64)` lấy `[...keywordSet(input)].slice(0, limit)`. Giới hạn tồn tại để row không phình ra vô hạn với mô tả dài; 64 là con số đo trên dữ liệu seed, nơi mô tả dài nhất sinh ra 62 phần tử sau khi mở rộng.

**Ghi chú lịch sử.** Bản đầu tiên đặt `limit = 40` và chèn theo thứ tự unigram → bigram → synonym. Hai lựa chọn đó cộng lại làm bước synonym gần như vô hiệu: với tin *"Bình nước màu xanh"*, 40 chỗ đầy trước khi tới synonym thứ ba, và với cặp máy tính Casio thì **không synonym nào sống sót**. Sửa bằng hai thay đổi cùng lúc — đảo thứ tự chèn (mục trên) và nâng giới hạn lên 64 — nên tập keyword của mọi tin trong seed nay được giữ trọn vẹn. Số đo trước và sau ở mục 8.

## 3. Ba phép đo văn bản

`scoreKeyword` dùng ba phép đo rồi lấy trung bình có trọng số, vì mỗi phép trả lời một câu hỏi khác nhau.

**`coverage(needle, haystack)`** — bao nhiêu phần trăm token của bên A có mặt ở bên B. Phép đo **bất đối xứng**, và comment giải thích vì sao nó mới là chỉ số công bằng: người nhặt thường viết chi tiết hơn người mất, nên không được phạt khi một bên dài hơn hẳn.

**`jaccard(a, b)`** — `|giao| / |hợp|`, đối xứng, phạt cả hai chiều. Dùng khi hai mô tả có độ dài tương đương.

**`fuzzyCoverage(needle, haystack)`** — như `coverage` nhưng token không khớp chính xác vẫn được **0,7 điểm** nếu tìm được một token gần giống bên kia. "Gần giống" định nghĩa ở `isFuzzyEqual`: dưới 4 ký tự phải khớp tuyệt đối, 4–6 ký tự cho sai 1, trên 6 ký tự cho sai 2. Khoảng cách đo bằng `levenshtein` có cắt sớm — thoát ngay khi hàng hiện tại vượt ngưỡng, thay vì tính hết ma trận.

Công thức gộp:

```
keyword_raw = min(1, coverage × 0.5 + jaccard × 0.2 + fuzzy × 0.3)
```

Coverage nặng nhất vì nó trả lời đúng câu hỏi cần hỏi; jaccard nhẹ nhất vì nó phạt sự chênh lệch độ dài, thứ vốn bình thường ở đây; fuzzy đứng giữa — lỗi gõ có thật, nhưng không được nặng hơn khớp chính xác.

## 4. Sáu thành phần điểm

Trọng số nằm ở `MATCH_WEIGHTS` trong `src/config/site.ts`, tổng đúng bằng 1:

| Thành phần | Trọng số | Trả lời câu hỏi |
|---|---|---|
| `keyword` | **0.30** | Hai mô tả có nói về cùng một thứ không |
| `category` | **0.22** | Có cùng loại đồ không |
| `location` | **0.15** | Nơi mất và nơi nhặt có gần nhau không |
| `color` | **0.13** | Có cùng màu không |
| `time` | **0.12** | Thứ tự thời gian có hợp lý không |
| `brand` | **0.08** | Có cùng hãng không |

`keyword` nặng nhất vì mang nhiều thông tin nhất — comment ở đầu `score.ts` gọi nó là "nặng nhất, và cũng khó nhất". `brand` nhẹ nhất vì phần lớn người dùng bỏ trống ô đó.

### 4.1 `category` — 0.22

| Điều kiện | `raw` |
|---|---|
| Cùng loại, và loại đó không phải `OTHER` | 1 |
| Cùng loại, cả hai đều là `OTHER` | 0.5 |
| Khác loại nhưng nằm trong danh sách `NEAR` | 0.45 |
| Một bên là `OTHER` | 0.3 |
| Khác loại hẳn | 0 |

Danh sách `NEAR` có năm cặp: `ELECTRONICS`↔`CALCULATOR`, `STATIONERY`↔`BOOK`, `BAG`↔`CLOTHING`, `CARD_ID`↔`WALLET`, `JEWELRY`↔`ELECTRONICS` — "Vài cặp loại đồ hay bị khai nhầm lẫn nhau", như comment gọi đúng bản chất. Một cái máy tính Casio được người này xếp vào `CALCULATOR`, người kia xếp vào `ELECTRONICS`, và cả hai đều không sai.

Trường hợp cả hai cùng `OTHER` được 0.5 chứ không phải 1: hai người cùng không phân loại thì không nói lên điều gì.

### 4.2 `color` — 0.13

| Điều kiện | `raw` | `applicable` |
|---|---|---|
| Một bên không ghi màu | 0 | **false** |
| Cùng màu | 1 | true |
| Một bên ghi `MULTICOLOR` | 0.55 | true |
| Cặp màu dễ nhìn nhầm | 0.4 | true |
| Khác hẳn | 0 | true |

Tám cặp trong `CONFUSABLE`: `BLUE`↔`PURPLE`, `BLUE`↔`GREEN`, `GRAY`↔`BLACK`, `GRAY`↔`WHITE`, `RED`↔`PINK`, `RED`↔`ORANGE`, `ORANGE`↔`YELLOW`, `BROWN`↔`BLACK`. Comment ghi ngữ cảnh: *"Những cặp màu người ta hay gọi lẫn nhau dưới ánh đèn phòng học."* — đèn huỳnh quang trắng lạnh khiến xanh dương ngả tím và nâu thành đen.

### 4.3 `keyword` — 0.30

Đã mô tả ở mục 3. Chỉ `applicable: false` khi một trong hai tập token rỗng, tức mô tả quá ngắn để so sánh.

`itemKeywords` có một nhánh quyết định kết quả: `if (item.keywords && item.keywords.length > 0) return new Set(item.keywords)`. Tin đã có `keywords` lưu sẵn thì dùng luôn, không tính lại — và trong luồng chạy thật thì mọi tin đều có, vì `createItemRecord` gọi `buildSearchFields`. Nhánh tính lại từ text chỉ dùng khi chấm điểm một object chưa lưu vào database. Hai nhánh này từng **không cho cùng kết quả**, vì nhánh lưu sẵn bị `keywordList` cắt còn 40 phần tử. Với giới hạn 64 hiện tại thì mọi tin trong seed đều nằm gọn dưới ngưỡng (tập dài nhất có 62 phần tử), nên hai nhánh cho cùng một điểm. Chúng chỉ lệch nhau lại khi có mô tả đủ dài để vượt 64; mục 8 có số cụ thể.

### 4.4 `location` — 0.15

| Điều kiện | `raw` |
|---|---|
| Một bên chưa chọn vị trí | 0, `applicable: false` |
| Cùng một `Location` | 1 |
| Cùng toà, cùng tầng | 0.7 |
| Cùng toà, khác tầng | 0.5 |
| Khác toà, có toạ độ cả hai bên | `max(0, 0.45 × (1 − d / 45))` |
| Khác toà, không có toạ độ | 0.1 |

Mức 0.5 cho "cùng toà, khác tầng" có lý do trong comment: *"đồ rơi ở cầu thang là chuyện thường"*. Công thức khoảng cách dùng `Math.hypot` trên toạ độ phần trăm khung bản đồ (0–100), nên đường chéo tối đa khoảng 141; mẫu số 45 nghĩa là điểm về 0 khi hai vị trí cách nhau 45 đơn vị, gần nửa chiều rộng sân trường.

Có một chỗ nhãn không khớp số: ngưỡng chọn câu giải thích là `raw > 0.1`, tương ứng khoảng cách dưới 35 đơn vị — vẫn là một phần ba chiều rộng bản đồ. Cặp 3 ở mục 8 nhận `raw = 0.1298` ở khoảng cách 32 đơn vị và được mô tả là *"Hai vị trí nằm gần nhau trên bản đồ trường."*, trong khi đó là quãng từ căn tin sang phòng Tin học. Điểm số đúng; câu chữ hơi rộng tay.

### 4.5 `time` — 0.12

Thành phần duy nhất mã hoá một ràng buộc vật lý chứ không phải một phép đo tương đồng. `gapHours = (found.occurredAt − lost.occurredAt) / 3.600.000`, và dấu của nó quan trọng hơn độ lớn.

| `gapHours` | `raw` | Nghĩa |
|---|---|---|
| < −24 | **0** | Nhặt được trước khi mất hơn một ngày — kích hoạt chốt chặn cứng thứ hai |
| −24 … 0 | 0.35 | Lệch giờ khai, có thể do nhớ nhầm |
| 0 … 6 | 1 | Nhặt được ngay trong vài giờ |
| 6 … 48 | 0.85 | Trong vòng hai ngày |
| 48 … 336 (14 ngày) | 0.55 | Dưới hai tuần |
| 336 … 1440 (60 ngày) | 0.25 | Khá lâu |
| > 1440 | 0.05 | Hơn hai tháng |

Dung sai âm 24 giờ là thứ phân biệt một mô hình dùng được với một mô hình đúng trên giấy. Học sinh khai *"mất hôm qua"* và chọn 8 giờ sáng trong khi thật ra là 4 giờ chiều hôm kia; người nhặt cũng ước lượng tương tự. Phạt thẳng tay mọi giá trị âm sẽ giết phần lớn cặp đúng. Chú ý `raw` không bao giờ bằng 0 trừ khi `gapHours < -24` — sàn là 0.05 — nên chốt chặn thứ hai chỉ kích hoạt đúng ở trường hợp cần.

### 4.6 `brand` — 0.08

| Điều kiện | `raw` |
|---|---|
| Một bên không ghi hãng | 0, `applicable: false` |
| Bằng nhau sau `toSearchText` | 1 |
| Một chuỗi chứa chuỗi kia | 0.75 |
| Có từ chung | `jaccard` của hai tập từ |
| Không có gì chung | 0 |

Mức 0.75 cho quan hệ chứa nhau xử lý đúng trường hợp phổ biến nhất — người mất ghi `"Casio"`, người nhặt ghi `"Casio FX-580VN X"` — và đó chính xác là cặp 1 trong seed.

## 5. Chuẩn hoá lại trọng số

Đây là cơ chế tinh tế nhất trong `score.ts`, và comment ở đầu file giải thích vì sao nó cần thiết:

> Khi một thành phần không đủ dữ liệu để chấm (ví dụ cả hai bên đều bỏ trống ô màu), nó không bị tính 0 — trọng số của nó được chia lại cho các thành phần còn lại. Nếu không làm vậy, một tin viết sơ sài sẽ bị phạt hai lần: một lần vì thiếu thông tin, một lần nữa vì điểm bị kéo xuống.

Cách làm: `applicableWeight` là tổng trọng số của những thành phần chấm được, rồi mỗi thành phần lấy `MATCH_WEIGHTS[key] / applicableWeight`. Ví dụ: cả hai bên đều không ghi hãng. `brand` có `applicable: false`, nên `applicableWeight = 0.92` và năm thành phần còn lại được nhân lên `1 / 0.92 ≈ 1.087`:

| Thành phần | Trọng số gốc | Sau chuẩn hoá |
|---|---|---|
| `category` | 0.22 | 0.2391 |
| `color` | 0.13 | 0.1413 |
| `keyword` | 0.30 | 0.3261 |
| `location` | 0.15 | 0.1630 |
| `time` | 0.12 | 0.1304 |
| `brand` | 0.08 | 0 (bị loại) |
| **Tổng** | 1.00 | **0.9999** |

Chỉ ba thành phần có thể bị loại: `color`, `location`, `brand`. Ba cái còn lại luôn `applicable: true` — `category` vì có mặc định `OTHER`, `time` vì `occurredAt` bắt buộc, `keyword` vì mô tả tối thiểu 10 ký tự. Nghĩa là `applicableWeight` không bao giờ nhỏ hơn 0.64, và hệ số phóng đại tối đa là `1/0.64 ≈ 1.5625`.

## 6. Hai chốt chặn cứng

Sau khi cộng có trọng số, hai điều kiện nhân thẳng vào tổng. Chúng đứng ngoài phép cộng vì đây là những trường hợp mà "trung bình có trọng số" cho ra kết quả sai về mặt logic.

**Chốt thứ nhất — khác loại và không trùng chữ**: `if (categoryPart.raw === 0 && keywordPart.raw < 0.25) score *= 0.35`. Comment ghi lý do: khác loại đồ hẳn và mô tả cũng không trùng gì thì dù vị trí và thời gian có đẹp đến mấy cũng không nên gợi ý. Không có chốt này, một cái ô và một cái ví cùng mất ở căn tin cùng buổi trưa sẽ ăn trọn 0.163 điểm vị trí cộng 0.13 điểm thời gian — đủ để lọt vào danh sách gợi ý.

**Chốt thứ hai — nhặt được trước khi mất**: `if (timePart.raw === 0) score *= 0.4`. Chỉ kích hoạt khi `gapHours < -24`. Nhân 0.4 chứ không phải 0 vì vẫn phải chừa chỗ cho trường hợp cả hai bên đều khai sai ngày: một cặp có mọi thành phần khác hoàn hảo (khoảng 0.88) sau chốt này còn khoảng 0.35 — dưới ngưỡng 0.42, nhưng vẫn nhìn thấy được nếu ai đó hạ ngưỡng để rà lại.

Hai chốt có thể cộng dồn (`0.35 × 0.4 = 0.14`). Cuối cùng điểm được kẹp về `[0, 1]` và làm tròn 4 chữ số.

## 7. Bước lọc thô bằng SQL

Bài toán mà `engine.ts` giải, ghi ngay ở đầu file: nếu trường có 5.000 tin thì so hết là 5.000 phép chấm điểm cho mỗi lần đăng tin — quá nhiều cho một request đồng bộ. Giải pháp là lọc thô bằng SQL và index trước, chấm điểm kỹ sau. Bốn lưới trong `fetchCandidates`:

```typescript
where: {
  kind: oppositeKind,                              // 1
  status: { in: ['ACTIVE', 'MATCHED'] },           // 2
  occurredAt: { gte: t - 75 ngày, lte: t + 75 ngày },  // 4
  OR: [
    { category: { in: categories } },              // 3a
    { keywords: { hasSome: item.keywords.slice(0, 20) } },  // 3b
  ],
},
take: 120,
```

Lưới 1 và 2 dùng `items_kind_status_createdAt_idx`. Lưới 3a dùng `items_category_idx` và bảng `NEAR_CATEGORY` — rộng hơn `NEAR` trong `score.ts` một cách cố ý, vì ở bước lọc thô thà lấy dư còn hơn bỏ sót. Lưới 3b bắt trường hợp người dùng chọn sai category nhưng mô tả vẫn trùng từ khoá; nó dùng `items_keywords_gin_idx`, GIN index trên cột mảng `keywords` được khai bằng SQL tay trong migration `20260828080031_claims_composite_index` vì Prisma chưa khai được kiểu index này qua `@@index`. Lưới 4 dùng `items_occurredAt_idx`.

`TIME_WINDOW_DAYS = 75` không ngẫu nhiên: `scoreTime` cho 0.25 tới mốc 60 ngày và 0.05 sau đó, nên lấy ứng viên xa hơn 75 ngày là lấy về những cặp gần như chắc chắn dưới ngưỡng.

Một chi tiết cú pháp đáng nhìn kỹ: `item.keywords.length > 0 ? { keywords: { hasSome: ... } } : { id: '' }`. Khi tin không có keyword nào, nhánh `OR` thứ hai trở thành `{ id: '' }` — điều kiện không bao giờ đúng, vì cuid không bao giờ là chuỗi rỗng. Đây là cách viết "nhánh này tắt" mà vẫn giữ mảng `OR` đúng hình dạng, thay vì dựng `where` bằng nhiều nhánh `if`.

### Độ phức tạp

| Bước | Chi phí | Ghi chú |
|---|---|---|
| `fetchCandidates` | Một truy vấn, ≤ 120 row | Chặn trên cứng bởi `CANDIDATE_LIMIT` |
| `scoreMatch` × N | O(N × T), N ≤ 120, T ≤ 64 | T bị `keywordList` chặn ở 64 |
| `fuzzyCoverage` | O(T² × L) xấu nhất | Chỉ chạy trên token chưa khớp chính xác; `levenshtein` cắt sớm |
| Ghi kết quả | ≤ 8 lần `findUnique` + ghi | Chặn bởi `matchMaxSuggestions` |
| **Tổng cho một tin** | **O(1) theo kích thước database** | |

Đây là tính chất quan trọng nhất của thiết kế: chi phí ghép nối một tin **không tăng theo số tin trong hệ thống**. Trường có 500 tin hay 50.000 tin, `runMatching` vẫn chấm tối đa 120 cặp. `rescanAll` thì khác — O(M) với M là số tin `LOST` đang hoạt động, mặc định giới hạn 500 — và comment ghi rõ nó chạy **tuần tự có chủ đích**: quét lại là việc nền, không ai chờ nó, và chạy song song hàng trăm query chỉ làm nghẽn connection pool của Postgres.

### Ghi kết quả

`runMatching` xử lý ba trường hợp. Cặp chưa tồn tại thì `create` và thêm vào `created`. Cặp đã bị người dùng bác bỏ (`status === 'REJECTED'`) thì **bỏ qua hoàn toàn** — comment ghi "không hồi sinh nó", vì người dùng đã nói không thì máy không được hỏi lại. Cặp còn lại thì `update` điểm và `breakdown`, thêm vào `updated`, và **không** gửi thông báo lại. Sau cùng, mọi tin có gợi ý và đang ở `ACTIVE` chuyển sang `MATCHED` bằng một lệnh `updateMany` duy nhất.

`expireStaleMatches(olderThanDays = 45)` chuyển gợi ý `SUGGESTED` cũ sang `EXPIRED`. Hàm đã viết nhưng **chưa có nơi gọi** — chưa có cron job, chưa có nút ở admin.

## 8. Bảng chấm điểm cho ba cặp thật

Ba cặp dưới đây lấy dữ liệu từ `prisma/seed.ts`. Con số trong bảng **không phải tính tay**: chúng được đọc ra bằng cách nạp đúng ba cặp tin đó từ database rồi gọi `scoreMatch`, nên chúng chính là con số hệ thống thật dùng. Cột `keywords` trong database do `createItemRecord` sinh bằng `keywordList(...)`, cùng một đường mà `engine.ts` đi.

Muốn tự kiểm lại, viết một file `prisma/_check.ts` nạp hai tin theo `publicId` rồi in `scoreMatch(lost, found)` ra màn hình. Đó đúng là cách bảng này được dựng.

Nhắc lại công thức của thành phần `keyword`, vì nó xuất hiện ở cả ba cặp:

```
keyword_raw = min(1, coverage × 0.5 + jaccard × 0.2 + fuzzy × 0.3)
```

### Cặp 1 — Máy tính Casio (L001 × F001)

| | Tin `LOST` | Tin `FOUND` |
|---|---|---|
| Tiêu đề | Máy tính Casio FX-580VN X | Máy tính cầm tay Casio có sticker |
| Category | `CALCULATOR` | `CALCULATOR` |
| Màu | `BLACK` | `BLACK` |
| Hãng | `Casio` | `Casio FX-580VN X` |
| Vị trí | `A203` (toà A, tầng 2) | `AHL2` (toà A, tầng 2) |
| Thời điểm | 6 ngày trước, 10:00 | 6 ngày trước, 12:00 |

Phép đo: `|A| = 46`, `|B| = 49`, `|A ∩ B| = 22`. `coverage = 0.4783`, `jaccard = 0.3014`, `fuzzy = 0.5391`, nên `keyword_raw = 0.2392 + 0.0603 + 0.1617 = 0.4611`. Cả sáu thành phần đều `applicable`, nên **không có chuẩn hoá lại** — trọng số giữ nguyên giá trị gốc.

| Thành phần | `raw` | `weight` | `contribution` | Vì sao |
|---|---|---|---|---|
| `category` | 1.0000 | 0.2200 | 0.2200 | Cùng `CALCULATOR` |
| `color` | 1.0000 | 0.1300 | 0.1300 | Cùng `BLACK` |
| `keyword` | 0.4611 | 0.3000 | 0.1383 | Trùng `may`, `tinh`, `casio`, `fx`, `580vn` và 17 từ nữa |
| `location` | 0.7000 | 0.1500 | 0.1050 | Cùng toà A, cùng tầng 2 |
| `time` | 1.0000 | 0.1200 | 0.1200 | `gapHours = 2`, nằm trong khoảng 0–6 |
| `brand` | 0.7500 | 0.0800 | 0.0600 | `"casio fx 580vn x"` chứa `"casio"` |
| | | | **0.7733** | |

Không chốt chặn nào kích hoạt. **Điểm cuối: 0.7733** — vượt ngưỡng 0.75 nên `scoreLabel` cho nhãn *"Rất có thể là món này"* với `tone: 'high'`. Highlights (ba thành phần `applicable` có `raw ≥ 0.5`, sắp theo `contribution` giảm dần): *"Cùng một loại đồ."*, *"Cùng màu."*, *"Nhặt được ngay trong vài giờ sau khi mất."*

### Cặp 2 — Bình giữ nhiệt (L002 × F002)

Cặp kiểm tra khả năng nhận synonym: *"bình nước"* phải khớp *"bình giữ nhiệt"*.

| | Tin `LOST` | Tin `FOUND` |
|---|---|---|
| Tiêu đề | Bình nước màu xanh | Bình giữ nhiệt xanh dương có sticker con mèo |
| Category | `BOTTLE` | `BOTTLE` |
| Màu | `BLUE` | `BLUE` |
| Hãng | *(không ghi)* | *(không ghi)* |
| Vị trí | Căng tin | Căng tin |
| Thời điểm | 3 ngày trước, 11:00 | 3 ngày trước, 14:00 |

Phép đo: `|A| = 62`, `|B| = 57`, `|A ∩ B| = 37`. `coverage = 0.5968`, `jaccard = 0.4512`, `fuzzy = 0.6419`, nên `keyword_raw = 0.2984 + 0.0902 + 0.1926 = 0.5812`.

Không bên nào ghi hãng, nên `brand` bị loại. `applicableWeight = 1 − 0.08 = 0.92`, và năm thành phần còn lại được chia lại: `0.22/0.92 = 0.2391`, `0.13/0.92 = 0.1413`, `0.30/0.92 = 0.3261`, `0.15/0.92 = 0.1630`, `0.12/0.92 = 0.1304`.

| Thành phần | `raw` | `weight` | `contribution` | Vì sao |
|---|---|---|---|---|
| `category` | 1.0000 | 0.2391 | 0.2391 | Cùng `BOTTLE` |
| `color` | 1.0000 | 0.1413 | 0.1413 | Cùng `BLUE` |
| `keyword` | 0.5812 | 0.3261 | 0.1895 | Trùng `binh`, `nuoc`, `mau`, `xanh`, `duong` và 32 từ nữa, trong đó có `chai` và `ly` do bước synonym sinh ra |
| `location` | 1.0000 | 0.1630 | 0.1630 | Cùng một vị trí |
| `time` | 1.0000 | 0.1304 | 0.1304 | `gapHours = 3` |
| `brand` | — | 0 | 0 | Cả hai bên đều không ghi |
| | | | **0.8633** | |

**Điểm cuối: 0.8633** — nhãn *"Rất có thể là món này"*. Cao hơn cặp 1 dù không bên nào ghi hãng, vì ba lý do đáng nhớ: vị trí trùng khít (1.0 thay vì 0.7), `keyword_raw` cao hơn nhờ bước synonym nối *"bình nước"* với *"bình giữ nhiệt"*, và trọng số được chia lại do thiếu hãng. Chuẩn hoá lại trọng số ở đây làm đúng việc nó sinh ra để làm — người mất không biết hãng của cái bình không phải là lỗi của họ, và hệ thống không được phạt họ vì điều đó.

### Cặp 3 — Đối chứng âm: bình nước × máy tính (L002 × F009)

Cặp này tồn tại để kiểm chốt chặn cứng. Hai món khác hẳn nhau, nhưng **cùng màu xanh**, nên nó là phép thử tốt: một hệ thống chấm điểm ngây thơ sẽ cho cặp này điểm không nhỏ.

| | Tin `LOST` | Tin `FOUND` |
|---|---|---|
| Tiêu đề | Bình nước màu xanh | Máy tính Vinacal màu xanh |
| Category | `BOTTLE` | `CALCULATOR` |
| Màu | `BLUE` | `BLUE` |
| Vị trí | Căng tin | Khác toà, cách xa trên bản đồ |
| Thời điểm | 3 ngày trước | Trước khi mất hơn một ngày |

Phép đo: `|A| = 62`, `|B| = 37`, `|A ∩ B| = 14` — phần trùng gần như toàn bộ đến từ nhóm synonym của màu xanh: `xanh`, `duong`, `biec`, `bien`, `blue`, `da troi`, `la cay`, `green`. `coverage = 0.2258`, `jaccard = 0.1647`, `fuzzy = 0.2710`, nên `keyword_raw = 0.1129 + 0.0329 + 0.0813 = 0.2271`.

`brand` bị loại ở cả hai bên, nên `applicableWeight = 0.92` và trọng số được chia lại giống cặp 2.

| Thành phần | `raw` | `weight` | `contribution` |
|---|---|---|---|
| `category` | 0.0000 | 0.2391 | 0.0000 |
| `color` | 1.0000 | 0.1413 | 0.1413 |
| `keyword` | 0.2271 | 0.3261 | 0.0741 |
| `location` | 0.1046 | 0.1630 | 0.0171 |
| `time` | 0.0000 | 0.1304 | 0.0000 |
| `brand` | — | 0 | 0 |
| Tổng trước chốt | | | **0.2325** |

Cả hai chốt cùng kích hoạt, và thứ tự áp dụng là thứ tự viết trong code:

- **Chốt 1** — `category.raw = 0` **và** `keyword.raw = 0.2271 < 0.25`. `0.2325 × 0.35 = 0.0814`
- **Chốt 2** — `time.raw = 0`, vì tin nhặt được có thời điểm trước tin mất hơn một ngày. `0.0814 × 0.4 = 0.0326`

**Điểm cuối: 0.0326** — dưới ngưỡng `MATCH_MIN_SCORE` 0.42 rất xa, nên cặp này không bao giờ được lưu thành `MatchCandidate`.

Chỗ đáng dừng lại: **61% điểm trước chốt đến từ một mình thành phần `color`**. Hai vật thể hoàn toàn không liên quan ăn được 0,23 điểm chỉ vì cùng màu xanh, và bước synonym — thứ giúp cặp 2 ghi điểm — ở đây lại đang làm hại, vì nó nhân bản màu xanh thành tám từ khoá trùng nhau. Đây chính xác là lý do hai chốt chặn tồn tại: chúng không sửa công thức, chúng chỉ nói rằng một cặp khác loại đồ và gần như không trùng từ khoá thì không đáng tin, dù cộng điểm ra bao nhiêu.

### Ghi chú lịch sử: giới hạn 40 phần tử

Bảng trên là số của code hiện tại. Bản đầu tiên cho ra số khác, và chênh lệch đủ lớn để đáng ghi lại.

Khi ấy `keywordList` có `limit = 40` và `expandTokens` chèn theo thứ tự unigram → bigram → synonym. Hai lựa chọn đó cộng lại làm bước synonym gần như vô hiệu: bigram nhiều gấp đôi unigram nên chúng lấp đầy 40 chỗ trước khi tới synonym thứ ba, và với cặp máy tính Casio thì **không synonym nào sống sót**. Bước quan trọng nhất của pipeline tiếng Việt bị vô hiệu hoá bởi một hằng số mặc định.

Cách sửa gồm hai thay đổi cùng lúc: đảo thứ tự chèn thành unigram → synonym → bigram, và nâng giới hạn từ 40 lên 64.

| Cặp | Trước khi sửa | Sau khi sửa | Chênh |
|---|---|---|---|
| 1 — Casio | 0.7451 (`keyword_raw` 0.3672, `\|A\|` 40) | 0.7733 (`keyword_raw` 0.4611, `\|A\|` 46) | +0.0282 |
| 2 — Bình nước | 0.8030 (`keyword_raw` 0.3962, `\|A\|` 40) | 0.8633 (`keyword_raw` 0.5812, `\|A\|` 62) | +0.0603 |

Cặp 1 đi từ *"Khá giống"* lên *"Rất có thể là món này"* — đúng cái bậc quyết định gợi ý được hiện lên đầu danh sách hay không. Cặp 2 hưởng lợi nhiều hơn vì nó là cặp phụ thuộc vào synonym nhiều nhất: không có `chai` và `ly`, *"bình nước"* và *"bình giữ nhiệt"* chỉ trùng đúng chữ `binh`.

Bài học rút ra không phải "64 tốt hơn 40". Nó là: **một hằng số cắt danh sách sẽ cắt theo thứ tự chèn, và thứ tự chèn hiếm khi được ai viết ra thành tài liệu.** Comment trong `expandTokens` giờ nói rõ thứ tự đó và nói rõ vì sao nó quan trọng, vì người đọc code tiếp theo không có cách nào đoán ra.

Một điểm phụ nhưng cần biết: `prisma/seed.ts` từng có bản sao rút gọn của tokenizer — không có bước synonym, danh sách stopword ngắn hơn — vì `tsx` không hiểu alias `@/`. Hệ quả là dữ liệu seed sinh ra không giống dữ liệu hệ thống thật sinh ra, và mọi phép đo chạy trên seed đều lệch. Nay seed `import` thẳng `../src/lib/text-vi.ts` bằng đường dẫn tương đối, nên chỉ còn **một** bản tokenizer trong toàn dự án. Nguyên tắc rút ra đáng mang sang chỗ khác: khi một hàm cần chạy ở cả hai nơi, hãy sửa đường import, đừng chép hàm.


## 9. Cách chỉnh trọng số

Trọng số nằm ở một chỗ duy nhất: `MATCH_WEIGHTS` trong `src/config/site.ts`. Sáu số, tổng phải bằng 1. Tổng khác 1 thì code vẫn chạy — `applicableWeight` chuẩn hoá lại theo tổng thực tế — nhưng ngưỡng `MATCH_MIN_SCORE` sẽ mang ý nghĩa khác, nên giữ tổng bằng 1 là quy ước cần tuân thủ.

Bốn tình huống thường gặp:

| Triệu chứng | Hướng chỉnh |
|---|---|
| Mọi cái bình nước được gợi ý cho nhau — cùng loại nhưng khác hẳn | Giảm `category` xuống 0.18, tăng `keyword` lên 0.34. Loại đồ đang được tin quá mức so với nội dung mô tả |
| Bỏ sót cặp đúng khi hai người dùng từ khác nhau | **Không** phải bài toán của trọng số mà của từ vựng: thêm nhóm vào `SYNONYM_GROUPS`, hoặc nâng `limit` của `keywordList` |
| Gợi ý những cặp cách xa nhau về thời gian | Tăng `time` lên 0.16, giảm `location` xuống 0.11. Hoặc siết `TIME_WINDOW_DAYS` từ 75 xuống 45 — rẻ hơn vì cắt ngay ở bước lọc thô |
| Cặp đúng bị chốt chặn giết oan (người dùng hay chọn sai category) | Nới điều kiện: `keywordPart.raw < 0.25` thành `< 0.15`, hoặc đổi hệ số 0.35 thành 0.5 |

Ba việc bắt buộc sau khi chỉnh: chạy lại `npm run db:reset` để seed sinh lại `MatchCandidate` với trọng số mới; bấm nút quét lại ở khu admin (`rescanAction`, giới hạn 400 tin) nếu đang chạy trên dữ liệu thật; và ghi lại con số cũ cùng con số mới ở đâu đó, vì sáu tháng sau sẽ có người hỏi vì sao `keyword` là 0.30 chứ không phải 0.25.

## 10. Cách đo xem chỉnh có tốt hơn không

Không đo thì chỉnh trọng số chỉ là đổi cảm giác này lấy cảm giác khác. Ba mức, từ rẻ tới đắt.

### Mức 1 — Bộ cặp cố định trong seed

`seed.ts` có **5 cặp được thiết kế để engine tìm ra**, mỗi cặp nhắm một kiểu khớp: cặp 1 khớp gần như mọi thành phần, cặp 2 khớp qua synonym, cặp 3 đã trả xong, cặp 4 là giấy tờ nhạy cảm, cặp 5 thiếu hãng ở một bên. Cộng 19 tin đơn lẻ viết tay đóng vai đối chứng âm, và khoảng 33 tin sinh máy rải trên 60 ngày.

Phép đo rẻ nhất, chạy được ngay sau `npm run db:reset`:

```sql
SELECT l."publicId" AS lost, f."publicId" AS found, ROUND(m.score::numeric, 4) AS score
FROM match_candidates m
JOIN items l ON l.id = m."lostItemId"
JOIN items f ON f.id = m."foundItemId"
ORDER BY m.score DESC;
```

Hai con số cần theo dõi. **Recall trên 5 cặp thiết kế**: cả năm phải có mặt, mất một cặp là hồi quy. **Số cặp giả**: con số này không cần bằng 0 — một gợi ý sai mà người dùng bấm "Không phải" trong hai giây thì rẻ hơn nhiều so với một cặp đúng bị bỏ sót — nhưng nó không được tăng đột ngột sau khi chỉnh.

Bài kiểm tra hồi quy đó nay đã tồn tại dưới dạng test Vitest. `tests/score.test.ts` có **20 test** dựng object đầu vào bằng tay đúng như mục 8 — không cần database, vì `scoreMatch` là hàm thuần — và phủ cả sáu thành phần, cả hai chốt chặn cứng, cơ chế chuẩn hoá lại trọng số, và bất biến "cặp đúng luôn được chấm cao hơn cặp sai". Pipeline tiếng Việt có bộ riêng ở `tests/text-vi.test.ts` với **31 test**, trong đó có một test giữ đúng thứ tự chèn của `expandTokens` để lỗi cắt mất synonym không quay lại.

### Mức 2 — Dữ liệu quyết định thật của người dùng

Đây là nguồn tốt nhất và nó đã có sẵn. Mỗi lần ai đó bấm "Đúng rồi" hoặc "Không phải", `decideMatchAction` ghi `status`, `decidedById`, `decidedAt` vào `MatchCandidate`, còn cột `breakdown` giữ nguyên điểm và sáu thành phần **tại thời điểm gợi ý**. Comment ở đầu `actions/matches.ts` nói đúng mục đích: hệ thống ghi lại quyết định "vừa để đóng luồng nghiệp vụ, vừa để sau này đo xem bộ chấm điểm đang đúng bao nhiêu phần trăm."

Sau một học kỳ, dữ liệu đó cho ra ba con số. Con số thứ nhất là độ chính xác theo bậc điểm:

```sql
SELECT width_bucket(score, 0.4, 1.0, 6) AS bucket,
       COUNT(*) FILTER (WHERE status = 'CONFIRMED') AS dung,
       COUNT(*) FILTER (WHERE status = 'REJECTED')  AS sai
FROM match_candidates
WHERE status IN ('CONFIRMED', 'REJECTED')
GROUP BY 1 ORDER BY 1;
```

Nó trả lời câu hỏi quan trọng nhất: **điểm có tương quan với sự thật không**. Nếu bậc 0.8–0.9 có tỷ lệ đúng cao hơn hẳn bậc 0.4–0.5 thì bộ chấm điểm đang xếp hạng đúng, và việc còn lại chỉ là đặt ngưỡng. Nếu hai bậc ngang nhau thì trọng số đang sai, và không ngưỡng nào cứu được.

Con số thứ hai là tỷ lệ `EXPIRED` — gợi ý không ai buồn quyết định; cao nghĩa là giao diện chưa đủ rõ hoặc gợi ý quá yếu để đáng bấm. Con số thứ ba, đắt hơn nhưng đáng: **số cặp bị bỏ sót**, đo bằng cách đối chiếu `Claim` đã `HANDED_OVER` với `MatchCandidate` — một món đồ về đúng tay chủ mà hệ thống chưa từng gợi ý cặp đó là một lần bỏ sót thật.

### Mức 3 — Quét lại toàn bộ và so hai lần chạy

Khi đổi trọng số: sao lưu `match_candidates` sang một bảng tạm, đổi `MATCH_WEIGHTS`, chạy `rescanAction`, rồi so hai bảng xem cặp nào mới xuất hiện, cặp nào biến mất, cặp nào đổi thứ hạng.

Bước cuối là bước quan trọng nhất và cũng dễ bỏ quên nhất: **kiểm riêng những cặp đã `CONFIRMED` ở lần chạy cũ**. Đó là nhãn đúng do người thật gán; nếu bộ trọng số mới đẩy một cặp như vậy xuống dưới ngưỡng thì đó là hồi quy rõ ràng và phải hoàn tác.

## 11. Nợ kỹ thuật đã biết

Sáu mục, xếp theo mức độ ảnh hưởng.

**Giới hạn 40 cắt mất synonym.** Đo được ở mục 8: mất 0.03–0.06 điểm ở cặp đúng. Cách rẻ nhất là đổi thứ tự chèn trong `expandTokens` — thêm synonym trước bigram, vì synonym mang nhiều tín hiệu hơn cụm hai từ liền kề. Cách thứ hai là nâng `limit` lên 60. Cách tốt nhất về lâu dài là lưu hai cột: `keywords` cho `hasSome` ở bước lọc thô (giữ 40, ưu tiên unigram để index gọn) và một cột đầy đủ cho bước chấm điểm.

**Chưa có GIN index cho `keywords`.** Toán tử `&&` mà `hasSome` sinh ra cần GIN, mà `@@index` của Prisma chưa khai được kiểu đó — phải thêm bằng SQL tay trong một migration riêng.

**Đã có test.** `score.ts` là hàm thuần, không async, không chạm database — file dễ test nhất trong toàn dự án. `tests/score.test.ts` có 20 test, và bảng ở mục 8 chính là bộ dữ liệu cho những test đầu tiên trong đó: ba cặp thật, ba điểm kỳ vọng, cộng với test cho hai chốt chặn cứng và test cho việc chuẩn hoá lại trọng số khi một thành phần không áp dụng được.

**Bản sao tokenizer trong seed.** Hai bản có thể trôi xa nhau mà không ai nhận ra. Sửa bằng cách thêm `vite-tsconfig-paths` cho `tsx`, hoặc cho seed import `text-vi.ts` bằng đường dẫn tương đối thay vì chép lại.

**`notifiedAt` vẫn chưa được ghi.** Ý định của field rõ — tránh gửi thông báo trùng — nhưng chưa có code nào set. Việc chống trùng hiện dựa vào tập cặp vừa tạo: `runMatching` trả `created` là mảng `{ id, lostItemId, foundItemId }`, và `createItemAction` dựng một `Set` khoá `lostItemId:foundItemId` để chỉ báo cho đúng những cặp mới. Bản đầu kiểm bằng `created.length === 0` cho cả lô, nghĩa là một cặp mới trong lô mười cặp cũ vẫn khiến cả mười cùng được báo lại; chỗ đó đã sửa. Ghi `notifiedAt` vẫn là cách đúng hơn về lâu dài, vì nó sống sót qua cả lần chạy lại engine.

**Ngưỡng cố định cho mọi loại đồ.** Một cái bình nước và một cái thẻ học sinh không nên chung ngưỡng: thẻ có tên chủ in trên đó nên khớp dễ hơn nhiều, còn bình nước thì trường nào cũng có hàng trăm cái giống nhau. Ngưỡng theo `Category` sẽ chính xác hơn, và chỗ để nó là model `SystemSetting` — đang có sẵn trong schema và chưa dùng.

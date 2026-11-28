# Chương 49 — Vì sao prompt lại quan trọng

> **Sau chương này bạn làm được gì**
>
> - Nói ra được ba cách dùng AI để viết code, và nhận ra mình đang ở cách nào
> - Chỉ ra được vì sao một prompt tồi cho ra code chạy được nhưng sai
> - Tự kiểm tra được câu hỏi "mình có thật sự hiểu đoạn code này không"
> - Biết ranh giới giữa dùng AI để học và dùng AI để tự lừa mình
>
> **Bạn cần có trước:** đã đọc qua Phần 1 tới Phần 6, hoặc ít nhất đã tự tay dựng được một phần của hệ thống.
> **Thời gian ước lượng:** 45 phút

Có hai bạn cùng nộp một bài tập lập trình. Cả hai đều dùng AI. Cả hai đều nộp
code chạy được. Ba tháng sau, một bạn dựng được một hệ thống mới từ đầu, còn bạn
kia vẫn không sửa nổi một dòng trong chính bài mình đã nộp.

Khác biệt không nằm ở việc có dùng AI hay không. Nó nằm ở chỗ mỗi bạn đã hỏi gì,
và làm gì với câu trả lời.

Phần này của cuốn sách nói về chuyện đó. Nó không dạy bạn "mẹo" để AI nghe lời.
Nó dạy bạn cách diễn đạt một yêu cầu kỹ thuật đủ chính xác để người khác — dù là
người hay máy — làm đúng thứ bạn cần. Kỹ năng ấy có tên gọi mới là **prompt
engineering**, nhưng phần lõi của nó cũ hơn nhiều: đó là kỹ năng viết đặc tả.

---

## 49.1 AI viết code giỏi tới đâu

Hãy công bằng với công cụ trước khi phê bình nó.

Một mô hình ngôn ngữ hiện nay viết được những thứ mà năm năm trước phải mất hàng
giờ: một hàm sắp xếp có xử lý biên, một component React đúng cú pháp, một truy
vấn SQL với ba phép `JOIN`, một đoạn regex khớp số điện thoại Việt Nam. Nó nhớ
tên hàm trong hàng trăm thư viện mà bạn phải tra tài liệu mới biết. Nó đọc một
thông báo lỗi dài ba mươi dòng và chỉ ra dòng đáng quan tâm nhanh hơn bạn.

Trong quá trình dựng LostLink School, phần lớn code trong cuốn sách này được viết
với sự trợ giúp của AI. Điều đó không có gì phải giấu, và cũng không có gì đáng
xấu hổ — cũng như không ai xấu hổ vì dùng máy tính cầm tay thay cho tính nhẩm.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy hình dung một người thợ mộc rất khéo tay,
> đã nhìn qua vài triệu bản vẽ đồ gỗ, và có thể đóng gần như bất cứ thứ gì bạn mô
> tả — nhanh, đẹp, đúng kỹ thuật. Nhưng người thợ ấy chưa từng bước vào nhà bạn.
> Ông ta không biết cửa phòng bạn rộng bao nhiêu, không biết bạn đã có sẵn cái tủ
> nào, và không biết bà bạn sẽ là người dùng cái ghế này. Ông ta sẽ đóng đúng thứ
> bạn *nói*, không phải thứ bạn *cần*. Toàn bộ nghệ thuật viết prompt nằm ở khoảng
> cách giữa hai chữ đó.

---

## 49.2 AI dở ở đâu

Bốn chỗ, và cả bốn đều đã xảy ra thật trong lúc dựng hệ thống này.

**Thứ nhất: nó không biết dự án của bạn.** Nó không biết bạn đã có sẵn hàm
`toSearchText`, nên nó sẽ viết cho bạn một hàm bỏ dấu tiếng Việt thứ hai. Nó
không biết quy ước "mọi Server Action trả về `ActionState`", nên nó trả về
`{ success: true }`. Nó không biết bạn đang dùng Prisma 7, nên nó viết
`datasource db { url = env("DATABASE_URL") }` — cú pháp đã bị bỏ.

**Thứ hai: nó tự tin ngay cả khi sai.** Đây là chỗ nguy hiểm nhất. Một người
đồng nghiệp không chắc chắn sẽ nói "hình như là…". Mô hình thì viết ra một hàm
không tồn tại với giọng điệu y hệt lúc nó viết một hàm có thật.

**Thứ ba: nó tối ưu cho "chạy được", không cho "đúng".** Yêu cầu "viết hàm kiểm
tra URL ảnh", nó sẽ cho bạn `z.string().url()`. Hàm đó chạy. Hàm đó cũng cho
`javascript:alert(1)` đi lọt — vì đó là một URL đúng cú pháp. Chuyện này đã xảy
ra thật trong dự án, và bạn đọc lại ở mục 21.6.

**Thứ tư: nó không biết cái giá phải trả.** Nó sẽ vui vẻ thêm một thư viện 300 KB
để giải quyết một việc mà mười dòng code tự viết cũng xong. Nó không cân đo, vì
bạn không bảo nó cân đo.

> **CHẾ ĐỘ HỎNG.** Dấu hiệu bạn vừa nhận một câu trả lời sai mà không nhận ra:
> code chạy ngay lần đầu, bạn không hiểu vài dòng trong đó, và bạn quyết định bỏ
> qua vì "dù sao nó cũng chạy". Ba điều kiện đó cùng xuất hiện là lúc phải dừng
> lại đọc kỹ, chứ không phải lúc ăn mừng.

---

## 49.3 Ba cách dùng AI

Cùng một công cụ, ba cách dùng, ba kết quả rất khác nhau.

### Cách một — chép mù

Hỏi, nhận code, dán vào, chạy. Không đọc. Chạy được thì đi tiếp.

Nghe có vẻ tiết kiệm thời gian, và đúng là tiết kiệm thật — trong ba ngày đầu.
Sau đó bạn gặp lỗi đầu tiên trong đoạn code mình không hiểu, và bạn không có cách
nào sửa ngoài việc dán lỗi vào hỏi tiếp. Nếu lần này AI cũng không sửa được, bạn
hết đường.

Điều tệ hơn: bạn không tích luỹ được gì. Sau một dự án, bạn vẫn đứng ở chỗ cũ.

### Cách hai — đọc rồi sửa

Hỏi, nhận code, **đọc từng dòng**, sửa những chỗ không hợp với dự án, rồi mới
dùng. Chỗ nào không hiểu thì hỏi lại: "dòng 12 làm gì, và nếu bỏ nó đi thì sao?"

Cách này chậm hơn cách một khoảng ba mươi phần trăm, và nó là mức tối thiểu chấp
nhận được. Bạn vẫn đi nhanh hơn tự viết, và bạn vẫn học được.

### Cách ba — dùng AI như một đồng nghiệp để bàn

Đây là cách cho kết quả tốt nhất, và cũng là cách ít người dùng nhất.

Thay vì hỏi "viết cho tôi hàm X", bạn mô tả bài toán rồi hỏi **hai câu**:

1. "Có mấy cách làm việc này? Nêu ưu nhược của từng cách."
2. "Với ràng buộc A, B, C của dự án tôi, bạn chọn cách nào và vì sao?"

Đọc câu trả lời, phản biện lại chỗ bạn thấy không ổn, rồi mới yêu cầu viết code.

Cách này chậm nhất trong ba cách. Nó cũng là cách duy nhất trong đó bạn thật sự
là người quyết định kiến trúc, còn AI là người viết.

> **DỪNG LẠI VÀ THỬ.** Mở một trợ lý AI bất kỳ. Hỏi hai lần cùng một việc:
>
> Lần một: *"Viết cho tôi hàm bỏ dấu tiếng Việt trong JavaScript."*
> Lần hai: *"Tôi cần bỏ dấu tiếng Việt để so khớp mô tả đồ thất lạc. Có mấy cách
> làm việc này trong JavaScript? Nêu ưu nhược từng cách, đặc biệt là cách xử lý
> chữ đ và tốc độ khi chạy trên chuỗi vài trăm ký tự."*
>
> So hai câu trả lời. Lần hai gần như chắc chắn sẽ nhắc tới chuyện `normalize('NFD')`
> không xử lý được chữ đ — thứ mà lần một bỏ qua, và cũng là lý do
> `src/lib/text-vi.ts` dùng bảng tra thay vì regex.

---

## 49.4 Một prompt tồi và một prompt tốt, cùng một yêu cầu

Đây là ví dụ thật, lấy từ lúc dựng bộ chấm điểm ghép nối.

### Prompt tồi

```text
Viết hàm so sánh hai món đồ thất lạc xem có phải cùng một món không.
```

Kết quả AI trả về, rút gọn:

```js
// Kết quả từ một prompt thiếu ngữ cảnh — KHÔNG dùng được trong dự án này.
function isSameItem(itemA, itemB) {
  return (
    itemA.name.toLowerCase() === itemB.name.toLowerCase() &&
    itemA.color === itemB.color &&
    itemA.location === itemB.location
  )
}
```

Hàm này chạy. Nó cũng vô dụng, vì bốn lý do:

- Nó trả về `true` hoặc `false`, trong khi bài toán cần một **điểm số** để xếp
  hạng gợi ý.
- Nó so tên bằng dấu bằng, nên "bình nước" và "bình giữ nhiệt" là hai món khác
  nhau — đúng cái ca mà hệ thống sinh ra để giải quyết.
- Nó bắt cả ba điều kiện cùng đúng, nên chỉ cần một bên quên ghi màu là hỏng.
- Nó không giải thích được gì, nên người dùng không có cơ sở để tin hay không tin.

### Prompt tốt

```text
# ROLE
Bạn là kỹ sư phần mềm đang xây một hệ thống tìm đồ thất lạc cho trường phổ thông
Việt Nam. Bạn viết TypeScript, và bạn ưu tiên code đọc được hơn code ngắn.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16, TypeScript 5.9 strict, Prisma 7.
Đã có sẵn `src/lib/text-vi.ts` với các hàm thuần: `toSearchText`, `tokenize`,
`keywordSet`, `jaccard(a: Set, b: Set)`, `coverage(needle: Set, haystack: Set)`,
`fuzzyCoverage`. ĐỪNG viết lại chúng.

Bài toán: người mất đồ viết "bình nước màu xanh", người nhặt được viết "Bình giữ
nhiệt xanh dương có sticker con mèo". Hai mô tả này phải nhận ra nhau. Đồng thời
"bình nước màu xanh" và "sách giáo khoa Vật lý 12" thì không được nhận ra nhau,
kể cả khi hai tin cùng vị trí và cùng thời điểm.

Dữ liệu mỗi tin có: title, description, distinguishingMarks, category (enum 14
giá trị), colorTag (enum 12 giá trị, có thể null), brand (có thể null),
occurredAt (Date), location (có thể null, có building/floor/mapX/mapY).

# GOAL
Viết hàm `scoreMatch(lost, found)` trả về `{ score, components, highlights }`:
- `score`: số thực 0..1
- `components`: mảng sáu thành phần, mỗi thành phần có điểm thô, trọng số, phần
  đóng góp, và một câu tiếng Việt giải thích vì sao ra con số đó
- `highlights`: tối đa ba câu tóm tắt để hiện lên card gợi ý

# CONSTRAINTS
- Hàm phải THUẦN: không đọc database, không async, không đọc đồng hồ hệ thống.
- Không thêm thư viện mới.
- Không dùng `any`.
- Khi một thành phần không đủ dữ liệu để chấm (ví dụ cả hai bên đều không ghi
  màu), KHÔNG được tính nó là 0 điểm. Trọng số của nó phải được chia lại cho các
  thành phần còn lại — nếu không, một tin viết sơ sài bị phạt hai lần.

# RULES
1. Sáu thành phần và trọng số: keyword 0,30 · category 0,22 · location 0,15 ·
   color 0,13 · time 0,12 · brand 0,08. Tổng đúng bằng 1.
2. Thành phần time phải tôn trọng ràng buộc vật lý: người ta chỉ nhặt được món đồ
   SAU khi nó bị đánh rơi. Tin nhặt được ghi thời điểm sớm hơn tin mất quá 24 giờ
   thì gần như chắc chắn không phải cùng món.
3. Phải có hai chốt chặn cứng đứng ngoài phép cộng có trọng số, cho hai trường
   hợp: khác hẳn loại đồ mà mô tả cũng không trùng gì; và tin nhặt được ghi thời
   điểm quá sớm.
4. Mọi câu giải thích viết bằng tiếng Việt tự nhiên, đọc lên được cho học sinh
   lớp 10 hiểu.

# OUTPUT
Trả về nội dung đầy đủ của file `src/server/matching/score.ts`, kèm comment tiếng
Việt giải thích mọi quyết định không hiển nhiên. Không kèm lời dẫn trước hay sau
khối code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Hàm có thuần không? Có chỗ nào gọi `Date.now()` hoặc `Math.random()` không?
- [ ] Cặp "bình nước màu xanh" ↔ "bình giữ nhiệt xanh dương có sticker con mèo"
      có được điểm cao hơn 0,7 không?
- [ ] Cặp "bình nước" ↔ "sách giáo khoa Vật lý 12" cùng vị trí cùng thời điểm có
      bị chặn xuống dưới 0,42 không?
- [ ] Khi cả hai bên đều không ghi hãng, tổng trọng số của năm thành phần còn lại
      có bằng 1 không?
- [ ] Mỗi thành phần có kèm câu giải thích tiếng Việt không?
```

Kết quả từ prompt này là bản đầu tiên của `src/server/matching/score.ts` — file
mà bạn đã đọc ở Chương 24. Nó không hoàn hảo ngay lần đầu, nhưng nó ở đúng hình
dạng cần thiết, và phần còn lại chỉ là tinh chỉnh.

> **ĐÁNH ĐỔI.** Prompt tốt dài hơn prompt tồi khoảng bốn mươi lần. Viết nó mất
> mười lăm phút. Nhưng mười lăm phút đó thay cho hai tiếng sửa đi sửa lại một
> bản code sai hình dạng — và quan trọng hơn, nó buộc bạn nghĩ cho rõ bài toán
> trước khi mở trình soạn thảo. Phần lớn giá trị của một prompt tốt nằm ở chỗ đó,
> chứ không ở câu trả lời.

---

## 49.5 Vì sao prompt tồi cho ra code chạy được nhưng sai

Đây là điểm mấu chốt của cả phần này, nên nói cho kỹ.

Khi bạn yêu cầu mơ hồ, mô hình vẫn phải trả lời. Nó không có cách nào hỏi lại
trừ khi bạn cho phép. Vì vậy nó **tự điền vào chỗ trống** bằng giả định phổ biến
nhất trong dữ liệu nó đã học.

"So sánh hai món đồ" → giả định phổ biến nhất là so bằng dấu bằng.
"Kiểm tra URL" → giả định phổ biến nhất là kiểm cú pháp.
"Lưu file người dùng tải lên" → giả định phổ biến nhất là tin phần mở rộng.

Mỗi giả định ấy đúng trong đa số bài tập trên mạng, và sai trong dự án của bạn.
Code chạy được vì giả định nội bộ nhất quán. Code sai vì giả định không khớp với
thực tế mà chỉ bạn biết.

> **TỪ HỆ THỐNG THẬT.** Ba lỗi trong `docs/07-bao-mat.md` đều thuộc loại này:
> `z.string().url()` chấp nhận `javascript:`; `previewMatchesAction` không kiểm
> quyền vì "nó chỉ đọc thôi"; và `canSeeContact` chỉ hỏi "tin này có cặp nào đã
> xác nhận không" thay vì "người đang xem có phải một bên trong cặp đó không".
> Cả ba đều là code chạy được. Cả ba đều sai. Và cả ba đều bắt nguồn từ một yêu
> cầu không nói rõ ràng buộc.

---

## 49.6 Ranh giới: học và tự lừa mình

Đây là phần khó nói nhất, nên nói thẳng.

Nộp một bài tập gồm code mà bạn không hiểu là gian lận với chính mình, kể cả khi
thầy cô không phát hiện ra. Không phải vì "dùng AI là sai" — mà vì mục đích của
bài tập là làm bạn giỏi lên, và một bài tập bạn không hiểu thì không làm được
việc đó. Bạn trả tiền bằng thời gian và nhận về không.

Với một cuộc thi như STEM, ranh giới rõ hơn nữa: ban giám khảo sẽ hỏi. Câu hỏi
kinh điển là "vì sao em chọn cách này?" và "chỗ này nếu bỏ đi thì sao?". Không ai
trả lời được hai câu đó bằng code mình chưa đọc.

### Phép thử ba câu

Trước khi coi một đoạn code là "của mình", tự hỏi:

1. **Giải thích được không?** Thử nói to đoạn code đó cho một người không biết
   lập trình nghe, bằng tiếng Việt, không đọc lại màn hình. Chỗ nào bạn ấp úng là
   chỗ bạn chưa hiểu.
2. **Đoán trước được không?** Chọn một dòng, tưởng tượng bạn xoá nó đi, và **viết
   ra giấy** điều gì sẽ hỏng. Rồi xoá thật và chạy. Đoán sai nghĩa là mô hình
   trong đầu bạn về đoạn code này còn sai.
3. **Sửa được không?** Thêm một yêu cầu nhỏ — ví dụ "thêm một nhóm synonym mới"
   — và tự làm, không hỏi AI. Làm được là hiểu. Không làm được là chưa.

> **DỪNG LẠI VÀ THỬ.** Mở `src/lib/text-vi.ts`, tìm hàm `expandTokens`. Áp dụng
> phép thử thứ hai: xoá dòng `for (const bigram of bigrams) out.add(bigram)` đi,
> đoán xem cái gì hỏng, rồi chạy `npm test` để kiểm. Nếu bạn đoán đúng test nào
> đỏ, bạn đã thật sự hiểu chương 23.

---

## 49.7 Prompt cũng là tài liệu

Có một tác dụng phụ ít người để ý.

Một prompt viết đầy đủ bảy phần — nhất là phần CONTEXT và CONSTRAINTS — chính là
một bản đặc tả ngắn gọn của công việc. Lưu lại nó, và sáu tháng sau khi bạn quay
lại tự hỏi "vì sao chỗ này lại làm thế", câu trả lời đã nằm sẵn trong prompt cũ.

Đó là lý do cuốn sách này để một mục "Prompt cho chương này" ở cuối mỗi chương,
và dành hẳn Chương 51 làm thư viện tra cứu. Chúng không phải phần trang trí.
Chúng là tài liệu thiết kế viết ở dạng có thể chạy lại được.

---

## 49.8 Tự kiểm tra

Trả lời không mở lại chương:

1. Nêu bốn chỗ AI hay sai khi viết code cho một dự án có sẵn.
2. Ba cách dùng AI khác nhau ở điểm nào? Bạn đang ở cách nào?
3. Vì sao một prompt mơ hồ vẫn cho ra code chạy được?
4. Kể một lỗi thật trong LostLink School bắt nguồn từ yêu cầu không nói rõ ràng buộc.
5. Ba câu của phép thử "code này có phải của mình không" là gì?
6. Vì sao nên lưu lại prompt sau khi đã có code?

---

## 49.9 Prompt cho chương này

### Prompt 1 — Bắt AI nêu phương án trước khi viết code

```text
# ROLE
Bạn là một kỹ sư phần mềm giàu kinh nghiệm đang tư vấn cho một bạn học sinh lớp
12 đang tự dựng dự án đầu tiên. Bạn giải thích rõ ràng, không dùng thuật ngữ mà
không chú giải, và bạn luôn nêu cái giá phải trả của mỗi lựa chọn.

# CONTEXT
Dự án: hệ thống tìm đồ thất lạc trong trường học.
Stack: Next.js 16 App Router, TypeScript strict, Prisma 7, PostgreSQL 17,
Tailwind CSS 4, Auth.js v5. Không dùng thư viện state management ngoài.
Bài toán tôi đang gặp: <MÔ TẢ BÀI TOÁN CỦA BẠN Ở ĐÂY, 3–5 câu>

# GOAL
Giúp tôi CHỌN cách làm, chưa cần viết code. Tôi cần hiểu đủ để tự quyết định.

# CONSTRAINTS
- KHÔNG viết code ở câu trả lời này. Nếu bạn viết code, tôi sẽ phải hỏi lại.
- Không đề xuất thêm thư viện mới trừ khi bạn chỉ ra rõ vì sao tự viết là tệ hơn.
- Nếu thiếu thông tin để chọn, hãy HỎI TÔI thay vì tự giả định.

# RULES
1. Nêu 2–4 cách làm khác nhau.
2. Mỗi cách: nó hoạt động ra sao (3–4 câu), khi nào nó là lựa chọn đúng, và cái
   giá phải trả.
3. Nêu rõ mỗi cách hỏng như thế nào ở trường hợp xấu nhất.
4. Cuối cùng đưa ra khuyến nghị của bạn kèm lý do, và nói rõ khuyến nghị đó sẽ
   đổi nếu ràng buộc nào của tôi đổi.

# OUTPUT
Văn xuôi tiếng Việt, thuật ngữ giữ nguyên tiếng Anh. Có một bảng so sánh ngắn ở
cuối. Không quá 900 từ.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi có nêu ít nhất 2 cách không?
- [ ] Mỗi cách có kèm cái giá phải trả không, hay tôi chỉ khen?
- [ ] Tôi có viết code không? (Nếu có, xoá đi.)
- [ ] Có chỗ nào tôi đang giả định thay vì hỏi không?
```

**Vì sao prompt này viết như vậy.** Phần CONSTRAINTS có một câu bất thường:
*"KHÔNG viết code ở câu trả lời này"*. Nó tồn tại vì mô hình có xu hướng rất mạnh
là nhảy thẳng vào code — và một khi code đã hiện ra trên màn hình, bạn sẽ đọc code
thay vì nghĩ về lựa chọn. Cấm code là cách ép cả hai bên ở lại tầng quyết định
thêm một lượt nữa. Câu *"nếu thiếu thông tin, hãy HỎI TÔI thay vì tự giả định"*
xử lý đúng nguyên nhân gốc đã nói ở mục 49.5. Và mục EVALUATION có một dòng tự
kiểm rất cụ thể — *"Tôi có viết code không? Nếu có, xoá đi"* — vì một checklist
chung chung kiểu "kiểm tra lại câu trả lời" gần như không có tác dụng.

### Prompt 2 — Bắt AI giải thích code cho tới khi bạn thật sự hiểu

```text
# ROLE
Bạn là một anh khoá trên đã đi làm, đang ngồi cạnh giải thích code cho một bạn
mới học. Bạn kiên nhẫn, không lên lớp, và bạn kiểm tra xem người nghe có theo kịp
không thay vì nói một mạch.

# CONTEXT
Đây là đoạn code trong dự án của tôi:

<DÁN ĐOẠN CODE VÀO ĐÂY, KÈM ĐƯỜNG DẪN FILE>

Tôi đã hiểu: <LIỆT KÊ NHỮNG GÌ BẠN ĐÃ HIỂU>
Tôi chưa hiểu: <LIỆT KÊ CỤ THỂ DÒNG NÀO, KHÁI NIỆM NÀO>

# GOAL
Giải thích để tôi hiểu tới mức tự sửa được đoạn này, không phải tới mức gật đầu.

# CONSTRAINTS
- Không viết lại đoạn code theo cách khác. Tôi cần hiểu bản này.
- Không giải thích những phần tôi đã nói là đã hiểu.
- Mỗi thuật ngữ tiếng Anh chú giải ngắn ở lần đầu xuất hiện.

# RULES
1. Giải thích theo cụm dòng, không theo từng dòng máy móc.
2. Với mỗi quyết định không hiển nhiên, nói rõ: nếu làm cách khác thì hỏng ở đâu.
3. Nêu ít nhất một trường hợp biên mà đoạn code này xử lý, và một trường hợp nó
   KHÔNG xử lý.
4. Kết thúc bằng ba câu hỏi kiểm tra để tôi tự trả lời, kèm đáp án giấu ở cuối.

# OUTPUT
Văn xuôi tiếng Việt. Không viết lại code trừ khi cần trích một dòng để chỉ vào.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi có giải thích lại thứ người hỏi đã nói là đã hiểu không?
- [ ] Tôi có nói được "nếu bỏ dòng này đi thì sao" cho ít nhất hai chỗ không?
- [ ] Ba câu hỏi kiểm tra của tôi có trả lời được chỉ bằng đoạn code này không?
```

**Vì sao prompt này viết như vậy.** Hai dòng *"Tôi đã hiểu"* và *"Tôi chưa hiểu"*
là phần quan trọng nhất. Không có chúng, AI sẽ giải thích lại từ đầu — kể cả
những thứ bạn đã nắm — và bạn sẽ đọc lướt, rồi bỏ qua đúng chỗ mình cần. Quy tắc
số 3 buộc câu trả lời chạm tới trường hợp biên, nơi mà hiểu thật và hiểu giả khác
nhau rõ nhất. Quy tắc số 4 biến buổi giải thích thành một bài kiểm tra nhỏ, và
đó là điểm khác biệt giữa "nghe xong thấy dễ" với "làm được".

### Prompt 3 — Bắt AI phản biện chính nó

```text
# ROLE
Bạn là một reviewer khó tính trong một buổi code review. Việc của bạn là tìm chỗ
sai, không phải khen. Bạn đọc code với giả định "chỗ này có bug, mình chưa thấy
thôi".

# CONTEXT
Dự án: LostLink School, Next.js 16 + Prisma 7 + TypeScript strict.
Quy ước: mọi Server Action trả về `ActionState`; mọi kiểm quyền qua
`requireUser`/`requireRole` trong `src/server/session.ts`; validate đầu vào bằng
Zod ở `src/lib/validation.ts`; không dùng `any`.

Đoạn code cần review:

<DÁN CODE VÀO ĐÂY>

# GOAL
Liệt kê mọi vấn đề bạn tìm được, xếp theo mức nghiêm trọng.

# CONSTRAINTS
- Không viết lại toàn bộ file. Chỉ trích dòng có vấn đề và nêu cách sửa.
- Không nêu vấn đề về phong cách (đặt tên, thụt lề) trừ khi nó gây hiểu nhầm thật.
- Nếu không tìm được vấn đề nghiêm trọng nào, hãy nói thẳng thay vì bịa ra.

# RULES
1. Với mỗi vấn đề: mô tả nó, nêu một tình huống cụ thể khiến nó gây hại, rồi mới
   nêu cách sửa.
2. Kiểm riêng bốn nhóm: bảo mật (ai gọi được hàm này, dữ liệu nào rò ra),
   trường hợp biên (null, mảng rỗng, số 0, chuỗi rất dài),
   quy ước dự án, và hiệu năng (có truy vấn N+1 không).
3. Xếp theo mức: NGHIÊM TRỌNG / ĐÁNG SỬA / GÓP Ý.

# OUTPUT
Danh sách có đánh số. Mỗi mục tối đa 5 câu. Tiếng Việt.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi vấn đề tôi nêu có kèm một tình huống cụ thể gây hại không, hay chỉ là
      lo xa chung chung?
- [ ] Tôi đã kiểm đủ bốn nhóm chưa?
- [ ] Có mục nào tôi thêm vào chỉ để danh sách dài hơn không?
```

**Vì sao prompt này viết như vậy.** Mô hình mặc định có xu hướng đồng thuận và
khen. Câu *"đọc code với giả định chỗ này có bug"* trong ROLE đảo ngược xu hướng
đó. Quy tắc số 1 — *nêu một tình huống cụ thể gây hại* — là bộ lọc mạnh nhất
trong cả prompt: một vấn đề bịa ra sẽ không kể được tình huống, nên yêu cầu này
tự loại phần lớn góp ý rỗng. Và câu *"nếu không tìm được vấn đề nghiêm trọng nào,
hãy nói thẳng"* cho phép mô hình trả lời "không có" — không có câu đó, nó sẽ luôn
tìm ra một điều gì đó để nói, kể cả khi không có gì.

---

## 49.10 Nếu bị kẹt

**AI trả lời chung chung, không dùng được.** Prompt của bạn thiếu CONTEXT. Thêm
stack và version, thêm những gì đã có sẵn trong dự án, thêm một ví dụ dữ liệu thật.

**AI viết lại cả file trong khi bạn chỉ muốn sửa một chỗ.** Thêm vào CONSTRAINTS:
*"Chỉ trả về những dòng thay đổi, kèm 3 dòng ngữ cảnh trước và sau. Không viết lại
phần còn lại của file."*

**AI dùng cú pháp của phiên bản cũ.** Đây là lỗi phổ biến nhất với stack này. Ghi
version vào CONTEXT ngay từ đầu, kèm một dòng nhắc: *"Prisma 7 KHÔNG còn `url`
trong khối `datasource`; Next.js 16 dùng `proxy.ts` chứ không `middleware.ts`;
Tailwind 4 KHÔNG còn `tailwind.config.js`."* Chương 52 nói kỹ về nhóm lỗi này.

**Bạn không biết mình chưa hiểu gì.** Áp dụng phép thử ba câu ở mục 49.6. Câu thứ
hai — đoán trước hậu quả của việc xoá một dòng — là câu phát hiện ra nhiều lỗ
hổng nhất.

**Bạn thấy dùng AI là "ăn gian".** Không phải. Ăn gian là nộp thứ mình không hiểu.
Dùng một công cụ để đi nhanh hơn, rồi đọc kỹ và tự chịu trách nhiệm về từng dòng,
là cách mọi kỹ sư đang làm việc hiện nay.

# Chương 50 — Bảy phần của một prompt tốt

> **Sau chương này bạn làm được gì**
>
> - Viết được một prompt đủ bảy phần cho bất kỳ việc lập trình nào
> - Nhận ra phần nào đang thiếu khi một prompt cho kết quả tệ
> - Dùng được bốn kỹ thuật nâng cao: few-shot, chia nhỏ, bắt hỏi lại, bắt viết test trước
> - Tự đánh giá một prompt trước khi gửi đi
>
> **Bạn cần có trước:** Chương 49.
> **Thời gian ước lượng:** 60 phút

Ở Chương 49 bạn đã thấy hai prompt cho cùng một yêu cầu, và hai kết quả khác hẳn
nhau. Chương này mổ xẻ prompt tốt ấy ra thành từng phần, và giải thích mỗi phần
cứu bạn khỏi chuyện gì.

Bảy phần: **ROLE, CONTEXT, GOAL, CONSTRAINTS, RULES, OUTPUT, EVALUATION.**

Không phải prompt nào cũng cần đủ bảy. Hỏi "hàm `slice` của mảng có sửa mảng gốc
không" thì một câu là đủ. Nhưng khi việc đủ lớn để bạn phải dán code vào, thì
thiếu phần nào là hỏng theo một kiểu riêng của phần đó — và đó chính là nội dung
chương này.

---

## 50.1 ROLE — bạn đang nói chuyện với ai

Phần này nói cho mô hình biết nó nên đóng vai gì.

```text
# ROLE
Bạn là kỹ sư phần mềm đang xây một hệ thống tìm đồ thất lạc cho trường phổ thông
Việt Nam. Bạn viết TypeScript, và bạn ưu tiên code đọc được hơn code ngắn.
```

Câu cuối làm nhiều việc hơn vẻ ngoài của nó. "Ưu tiên code đọc được hơn code
ngắn" thay đổi hàng chục quyết định nhỏ trong câu trả lời: nó sẽ viết `if` nhiều
dòng thay vì toán tử ba ngôi lồng nhau, đặt tên biến dài hơn, và tách hàm phụ
thay vì nhồi mọi thứ vào một chỗ.

### ROLE có tác dụng khi nào

Khi nó chứa một **thiên hướng** — một chiều ưu tiên mà mô hình phải chọn giữa hai
đường đều hợp lệ.

| ROLE yếu | ROLE mạnh |
|---|---|
| "Bạn là lập trình viên." | "Bạn là kỹ sư đang bảo trì một hệ thống người khác viết, nên bạn ưu tiên thay đổi nhỏ và có thể hoàn tác." |
| "Bạn là chuyên gia bảo mật." | "Bạn là người phải trả lời trước hiệu trưởng nếu dữ liệu học sinh bị rò, nên bạn giả định mọi đầu vào đều là ác ý." |
| "Bạn là giáo viên." | "Bạn là anh khoá trên ngồi cạnh giải thích, không lên lớp, và bạn kiểm tra xem người nghe có theo kịp không." |

### ROLE vô dụng khi nào

Khi nó chỉ là một cái nhãn oai. *"Bạn là chuyên gia lập trình đẳng cấp thế giới
với hai mươi năm kinh nghiệm"* không thay đổi gì cả, vì nó không nói lên mô hình
phải chọn gì khi có hai lựa chọn.

> **DỪNG LẠI VÀ THỬ.** Lấy một prompt bạn từng dùng. Xoá phần ROLE đi và chạy
> lại. Nếu kết quả không đổi, ROLE của bạn đang là cái nhãn oai. Viết lại nó
> thành một câu bắt đầu bằng "Bạn ưu tiên… hơn…".

---

## 50.2 CONTEXT — thứ mô hình không thể tự biết

Đây là phần dài nhất, và cũng là phần quyết định nhiều nhất tới chất lượng.

Mô hình biết TypeScript. Nó không biết **dự án của bạn**. Ba nhóm thông tin dưới
đây không có cách nào đoán ra:

**Nhóm một — version và stack.** Không có nó, mô hình dùng phiên bản phổ biến
nhất trong dữ liệu nó học, tức là phiên bản của một hai năm trước.

```text
Stack: Next.js 16 App Router, React 19, TypeScript 5.9 strict, Prisma 7,
PostgreSQL 17, Tailwind CSS 4, Auth.js v5 (next-auth@beta), Zod 4.

Ba điểm khác biệt so với các phiên bản trước mà mọi hướng dẫn cũ sẽ làm sai:
- Prisma 7: KHÔNG còn `url` trong khối `datasource`; nó chuyển sang
  `prisma.config.ts`, và client cần driver adapter `@prisma/adapter-pg`.
- Next.js 16: quy ước `middleware.ts` đổi tên thành `proxy.ts`; `params` và
  `searchParams` là Promise và phải `await`.
- Tailwind 4: KHÔNG còn `tailwind.config.js`; cấu hình nằm trong khối `@theme`
  của file CSS.
```

**Nhóm hai — những gì đã có sẵn.** Không có nó, bạn sẽ nhận về bản thứ hai của
một hàm mình đã viết.

```text
Đã có sẵn trong `src/lib/text-vi.ts` (hàm thuần, không async):
`normalize`, `deaccent`, `toSearchText`, `tokenize`, `keywordSet`, `keywordList`,
`jaccard(a: Set, b: Set)`, `coverage(needle: Set, haystack: Set)`,
`fuzzyCoverage`, `levenshtein`. ĐỪNG viết lại chúng.
```

**Nhóm ba — quy ước của dự án.** Không có nó, code đúng nhưng lạc lõng.

```text
Quy ước bắt buộc:
- Mọi Server Action trả về kiểu `ActionState` ở `src/server/actions/types.ts`.
- Mọi kiểm quyền đi qua `requireUser`/`requireRole` ở `src/server/session.ts`,
  KHÔNG BAO GIỜ nhận `userId` qua tham số.
- Mọi dữ liệu vào được validate bằng Zod ở `src/lib/validation.ts`.
- Comment viết bằng tiếng Việt, thuật ngữ giữ nguyên tiếng Anh.
- Không dùng `any`.
```

> **CHẾ ĐỘ HỎNG.** Thiếu CONTEXT thì câu trả lời trông đúng và chạy sai. Dấu
> hiệu: code dùng một API mà bạn tra tài liệu không thấy; hoặc nó import một file
> không tồn tại; hoặc nó viết một hàm mà bạn nhớ mang máng là đã có ở đâu đó.
> Cả ba đều là triệu chứng của cùng một bệnh.

---

## 50.3 GOAL — mô tả kết quả, không mô tả cách làm

Một câu sai lầm phổ biến: bạn vừa nghĩ ra cách làm, và bạn viết cách làm đó vào
GOAL thay vì viết kết quả cần đạt.

| GOAL mô tả cách làm (hạn chế) | GOAL mô tả kết quả (mở) |
|---|---|
| "Viết một vòng `for` duyệt qua mảng tin và so từng cái." | "Cho một tin, trả về tối đa 8 tin ở phía bên kia có khả năng là cùng món, xếp theo điểm giảm dần." |
| "Dùng `useEffect` để đóng menu khi đổi trang." | "Menu mobile phải tự đóng khi người dùng bấm một mục và chuyển sang trang khác, không được nháy một cái." |

Cột phải mở đường cho mô hình đề xuất cách tốt hơn cách bạn nghĩ ra. Với ví dụ
thứ hai, cách tốt hơn thật sự tồn tại — và nó là cách `src/components/layout/site-header.tsx`
đang dùng: suy ra trạng thái trong lúc render thay vì dùng effect.

GOAL tốt trả lời được câu hỏi: **làm sao biết là xong?**

---

## 50.4 CONSTRAINTS — phần bị bỏ quên nhiều nhất

Nếu chỉ được giữ lại một phần ngoài CONTEXT, hãy giữ phần này.

CONSTRAINTS là danh sách những gì **không được làm**. Nó tồn tại vì mô hình luôn
đi theo đường phổ biến nhất, và đường phổ biến nhất thường sai trong dự án của
bạn.

```text
# CONSTRAINTS
- Hàm phải THUẦN: không đọc database, không async, không đọc đồng hồ hệ thống.
- Không thêm thư viện mới.
- Không dùng `any`.
- Không sửa file nào ngoài file được yêu cầu.
- Khi một thành phần không đủ dữ liệu để chấm, KHÔNG được tính nó là 0 điểm.
```

Ràng buộc cuối cùng ấy là ràng buộc quý nhất trong cả prompt ở Chương 49, vì nó
mã hoá một hiểu biết mà chỉ người làm sản phẩm mới có: **một tin viết sơ sài
không được bị phạt hai lần.** Không có câu đó, mô hình sẽ tính thành phần thiếu
dữ liệu là 0, và toàn bộ hệ thống ghép nối sẽ ưu ái người viết dài — tức là ưu ái
sai nhóm người.

### Cách tìm ra ràng buộc của mình

Ba câu hỏi:

1. **Điều gì sẽ khiến tôi phải viết lại từ đầu?** → thành ràng buộc.
2. **Cách làm hiển nhiên nhất là gì, và nó sai ở đâu?** → thành ràng buộc.
3. **Có thứ gì trong dự án mà người ngoài không đoán được không?** → thành ràng buộc.

> **TỪ HỆ THỐNG THẬT.** Ràng buộc *"không thêm thư viện mới"* đã giữ cho dự án
> này không cài `@vercel/blob` chỉ để gọi đúng một endpoint HTTP — đoạn thay thế
> nằm ở `src/server/services/upload.ts`, hàm `uploadToBlob`, dài ba mươi dòng và
> đọc được từ đầu đến cuối.

---

## 50.5 RULES — quy tắc kiểm được

CONSTRAINTS nói "đừng làm gì". RULES nói "làm thế nào". Khác biệt quan trọng:
**RULES phải kiểm được**, tức là đọc câu trả lời xong bạn nói được đúng hay sai.

```text
# RULES
1. Sáu thành phần và trọng số: keyword 0,30 · category 0,22 · location 0,15 ·
   color 0,13 · time 0,12 · brand 0,08. Tổng đúng bằng 1.
2. Mọi câu giải thích viết bằng tiếng Việt tự nhiên, đọc lên được cho học sinh
   lớp 10 hiểu.
3. Mỗi khối code kèm comment giải thích quyết định không hiển nhiên.
```

Quy tắc 1 kiểm được: cộng lại xem có bằng 1 không. Quy tắc 3 kiểm được: nhìn có
comment hay không.

Một quy tắc như *"viết code chất lượng cao"* thì không kiểm được, nên nó không
phải quy tắc — nó là lời chúc.

Đánh số các quy tắc. Khi câu trả lời sai, bạn nói được "quy tắc số 2 chưa đạt,
làm lại" thay vì phải mô tả lại từ đầu.

---

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bảy phần này nghe như một biểu mẫu hành chính,
> nhưng chúng chỉ là bảy thứ bạn vẫn nói khi nhờ ai đó làm giúp một việc trong đời
> thường. Nhờ em họ đi mua đồ: bạn nói em là người đi mua (ROLE), nhà đang cần gì
> và tủ lạnh còn gì (CONTEXT), mua để nấu bữa tối cho bốn người (GOAL), đừng mua
> quá hai trăm nghìn và đừng mua đồ đông lạnh (CONSTRAINTS), mua rau ở hàng cô Tư
> vì rau hàng đó tươi hơn (RULES), nhớ giữ hoá đơn (OUTPUT), và về nhà mình kiểm
> lại xem đủ món chưa (EVALUATION). Bạn làm việc này cả đời rồi. Điều khác biệt
> duy nhất khi nói với máy là bạn phải **viết ra**, vì nó không đoán được từ nét
> mặt bạn.

## 50.6 OUTPUT — hình dạng của câu trả lời

Phần ngắn nhất, và tiết kiệm nhiều thời gian nhất.

```text
# OUTPUT
Trả về nội dung đầy đủ của file `src/server/matching/score.ts`, kèm comment tiếng
Việt. Không kèm lời dẫn trước hay sau khối code.
```

Ba thứ nên có trong OUTPUT:

- **Định dạng.** Một file đầy đủ? Chỉ phần thay đổi? Một bảng? Văn xuôi?
- **Đường dẫn file.** Để bạn biết dán vào đâu, và để mô hình đặt import cho đúng.
- **Câu "không kèm lời dẫn".** Nó cắt bỏ đoạn *"Chắc chắn rồi! Đây là hàm bạn
  cần…"* và đoạn *"Hy vọng điều này giúp ích! Bạn có muốn tôi giải thích thêm
  không?"*. Với một câu trả lời bạn sắp chép vào file, hai đoạn đó là rác.

Khi sửa code có sẵn, ràng buộc phạm vi đầu ra là thứ cứu bạn nhiều nhất:

```text
# OUTPUT
Chỉ trả về những dòng thay đổi, kèm 3 dòng ngữ cảnh trước và sau mỗi chỗ sửa.
KHÔNG viết lại phần còn lại của file.
```

---

## 50.7 EVALUATION — phần làm chất lượng nhảy vọt

Đây là phần ít người dùng nhất, và là phần đổi được nhiều nhất trên mỗi dòng
bạn bỏ ra viết.

Ý tưởng đơn giản: **bắt mô hình tự kiểm câu trả lời trước khi đưa cho bạn.**

```text
# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Hàm có thuần không? Có chỗ nào gọi `Date.now()` hoặc `Math.random()` không?
- [ ] Cặp "bình nước màu xanh" ↔ "bình giữ nhiệt xanh dương có sticker con mèo"
      có được điểm cao hơn 0,7 không?
- [ ] Khi cả hai bên đều không ghi hãng, tổng trọng số của năm thành phần còn lại
      có bằng 1 không?
- [ ] Mỗi thành phần có kèm câu giải thích tiếng Việt không?
```

Vì sao nó có tác dụng: mô hình sinh chữ theo từng bước, và mỗi bước dựa vào những
gì đã sinh ra trước đó. Một checklist đặt ở cuối prompt khiến nó phải "nghĩ" qua
từng mục trước khi kết thúc — và trong lúc đó, nó phát hiện ra chính lỗi của mình.

### Checklist tốt và checklist rỗng

| Rỗng | Tốt |
|---|---|
| "Kiểm tra lại code trước khi trả lời." | "Có chỗ nào gọi `Date.now()` trong thân hàm không?" |
| "Đảm bảo code chất lượng." | "Với đầu vào là mảng rỗng, hàm trả về gì? Có ném lỗi không?" |
| "Xem lại yêu cầu." | "Tôi có sửa file nào ngoài file được yêu cầu không?" |

Checklist tốt luôn là **câu hỏi có/không về một chi tiết cụ thể**.

> **DỪNG LẠI VÀ THỬ.** Lấy một prompt bạn đã dùng, thêm vào cuối bốn dòng
> EVALUATION cụ thể, rồi chạy lại. So hai kết quả. Trong phần lớn trường hợp, bản
> có EVALUATION sẽ xử lý thêm ít nhất một trường hợp biên mà bản kia bỏ qua.

---

## 50.8 Bốn kỹ thuật đáng biết thêm

### Few-shot — cho ví dụ thay vì mô tả

Khi một yêu cầu khó mô tả bằng lời, hãy đưa ví dụ vào–ra.

```text
# RULES
Chuẩn hoá tên lớp theo các ví dụ sau:
  "12a1"     -> "12A1"
  " 10 B2 "  -> "10B2"
  "6/3"      -> "6/3"
  "lop 12a1" -> null (không hợp lệ)
  "13A1"     -> null (không có khối 13)
```

Năm dòng ví dụ nói rõ hơn một đoạn văn ba trăm chữ, và chúng còn dùng lại được
làm test case.

### Chia nhỏ — một prompt, một việc

Yêu cầu "viết cho tôi trang chi tiết tin" là quá lớn. Chia thành:

1. Viết truy vấn lấy dữ liệu, kèm type.
2. Viết logic quyết định ai được xem thông tin liên hệ.
3. Viết phần JSX hiển thị.

Mỗi bước bạn kiểm được trước khi đi tiếp, và khi sai thì biết ngay sai ở bước nào.

### Bắt hỏi lại — chống giả định thầm lặng

```text
# CONSTRAINTS
- Nếu thiếu thông tin để làm đúng, hãy DỪNG LẠI VÀ HỎI TÔI thay vì tự giả định.
  Liệt kê những gì bạn cần biết, rồi chờ tôi trả lời.
```

Câu này xử lý đúng nguyên nhân gốc đã nói ở mục 49.5. Nó cũng thường cho bạn biết
những chỗ chính bạn chưa nghĩ tới.

### Bắt viết test trước — buộc phải nghĩ về hành vi

```text
# RULES
1. Trước khi viết hàm, hãy viết 5 test case cho nó dưới dạng bảng: đầu vào,
   đầu ra mong đợi, và lý do case đó đáng test.
2. Sau đó mới viết hàm sao cho qua cả 5 case.
```

Kỹ thuật này ép cả hai bên nghĩ về **hành vi** trước khi nghĩ về **cách cài đặt**,
và nó lộ ra những trường hợp biên mà một mô tả bằng lời hay bỏ sót.

---

> **GÕ GÌ, GÕ Ở ĐÂU.** Đừng viết prompt dài trong ô chat. Ô chat không có chỗ
> xem lại toàn cảnh, không sửa được đoạn ở giữa mà không cuộn qua lại, và mất
> sạch khi bạn đóng tab. Tạo một thư mục `prompts/` trong dự án, mỗi prompt một
> file `.md`, rồi chép vào ô chat khi cần. Ba lợi ích tới ngay: bạn sửa được
> prompt như sửa code, bạn giữ được lịch sử qua Git, và lần thứ hai cần đúng việc
> đó bạn không phải viết lại từ đầu. Chương 51 chính là thư mục đó, đã viết sẵn.

## 50.9 Bảng tra nhanh: kết quả tệ kiểu này thì thiếu phần nào

| Triệu chứng | Phần đang thiếu |
|---|---|
| Code dùng API của phiên bản cũ | CONTEXT (version) |
| Viết lại một hàm đã có trong dự án | CONTEXT (những gì đã có sẵn) |
| Code đúng nhưng không giống phần còn lại của dự án | CONTEXT (quy ước) |
| Viết lại cả file khi bạn chỉ muốn sửa một dòng | OUTPUT (phạm vi) |
| Thêm thư viện không cần thiết | CONSTRAINTS |
| Bỏ qua trường hợp biên | EVALUATION |
| Câu trả lời dài dòng, nhiều lời dẫn | OUTPUT |
| Chọn cách làm ngây thơ nhất | ROLE (thiên hướng) + CONSTRAINTS |
| Tự tin khẳng định một điều sai | EVALUATION + "hãy hỏi lại nếu thiếu thông tin" |
| Không biết khi nào thì xong | GOAL |

---

## 50.10 Tự kiểm tra

1. Kể tên bảy phần theo đúng thứ tự.
2. ROLE thế nào là mạnh, thế nào là cái nhãn oai?
3. Ba nhóm thông tin nào bắt buộc phải có trong CONTEXT?
4. Khác biệt giữa CONSTRAINTS và RULES là gì?
5. Vì sao EVALUATION làm chất lượng câu trả lời tăng lên?
6. Viết một checklist EVALUATION bốn dòng cho việc "thêm một cột mới vào bảng `items`".
7. Code trả về dùng cú pháp Prisma 6 — bạn thêm gì vào prompt?

---

## 50.11 Prompt cho chương này

### Prompt 1 — Nhờ AI viết prompt cho bạn

```text
# ROLE
Bạn là người viết đặc tả kỹ thuật. Bạn giỏi biến một yêu cầu mơ hồ thành một bản
mô tả đủ chính xác để người khác làm đúng ngay lần đầu.

# CONTEXT
Tôi đang học cách viết prompt cho việc lập trình. Dự án của tôi:
LostLink School — hệ thống tìm đồ thất lạc trong trường học.
Stack: Next.js 16 App Router, React 19, TypeScript 5.9 strict, Prisma 7,
PostgreSQL 17, Tailwind CSS 4, Auth.js v5, Zod 4.
Quy ước: Server Action trả về `ActionState`; kiểm quyền qua `requireUser`/
`requireRole`; validate bằng Zod; comment tiếng Việt; không dùng `any`.

Việc tôi muốn làm: <MÔ TẢ BẰNG NGÔN NGỮ THƯỜNG, 2–4 câu>

# GOAL
Viết giúp tôi một prompt hoàn chỉnh đủ bảy phần (ROLE, CONTEXT, GOAL,
CONSTRAINTS, RULES, OUTPUT, EVALUATION) cho việc trên.

# CONSTRAINTS
- KHÔNG làm việc đó. Chỉ viết prompt.
- Nếu mô tả của tôi thiếu thông tin, hãy liệt kê những gì bạn cần biết TRƯỚC khi
  viết prompt, rồi chờ tôi trả lời.
- Phần EVALUATION phải là câu hỏi có/không về chi tiết cụ thể, không được chung chung.

# RULES
1. Giữ đúng bảy nhãn viết hoa, đúng thứ tự.
2. CONTEXT phải nêu version và những gì đã có sẵn.
3. CONSTRAINTS ít nhất 4 dòng, mỗi dòng là một điều KHÔNG được làm.
4. EVALUATION ít nhất 4 dòng, mỗi dòng kiểm được bằng cách nhìn vào câu trả lời.

# OUTPUT
Một khối ```text``` chứa prompt hoàn chỉnh. Sau đó một đoạn ngắn (dưới 150 từ)
giải thích hai lựa chọn quan trọng nhất bạn đã làm khi viết prompt đó.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Prompt của tôi có đủ bảy nhãn đúng thứ tự không?
- [ ] Có dòng EVALUATION nào chung chung kiểu "kiểm tra lại" không?
- [ ] Tôi có vô tình làm luôn công việc thay vì viết prompt không?
- [ ] CONTEXT có nêu version không?
```

**Vì sao prompt này viết như vậy.** Đây là một prompt để sinh ra prompt, và cái
bẫy lớn nhất của nó là mô hình sẽ bỏ qua việc viết prompt rồi lao vào làm luôn
công việc. Vì thế dòng đầu của CONSTRAINTS viết hoa chữ KHÔNG, và mục EVALUATION
có hẳn một dòng hỏi lại đúng chuyện đó. Ràng buộc *"EVALUATION phải là câu hỏi
có/không"* xử lý bệnh phổ biến thứ hai: checklist rỗng nghĩa, thứ nhìn có vẻ
nghiêm túc mà không lọc được gì.

### Prompt 2 — Chấm điểm một prompt bạn đã viết

```text
# ROLE
Bạn là người review đặc tả. Bạn tìm chỗ mơ hồ, chỗ thiếu, và chỗ có thể hiểu theo
hai cách. Bạn không khen.

# CONTEXT
Dưới đây là một prompt tôi định gửi cho một trợ lý AI để nhờ viết code cho dự án
LostLink School (Next.js 16, Prisma 7, TypeScript strict).

<DÁN PROMPT CỦA BẠN VÀO ĐÂY>

# GOAL
Chỉ ra prompt này sẽ cho kết quả tệ ở đâu, và vì sao.

# CONSTRAINTS
- Không viết lại prompt hộ tôi ở phần đầu. Tôi cần hiểu chỗ sai trước.
- Không nêu vấn đề về cách hành văn trừ khi nó gây hiểu nhầm thật.

# RULES
1. Đi qua đủ bảy phần. Với mỗi phần: có / thiếu / có nhưng yếu.
2. Với mỗi chỗ yếu, viết ra MỘT câu trả lời sai mà prompt này cho phép — tức là
   một cách hiểu hợp lệ nhưng không phải điều tôi muốn.
3. Xếp các vấn đề theo mức thiệt hại: sẽ phải làm lại từ đầu / mất một buổi sửa /
   khó chịu nhưng chấp nhận được.
4. Chỉ SAU KHI liệt kê xong, mới đưa ra bản prompt đã sửa.

# OUTPUT
Phần một: bảng bảy dòng, mỗi dòng một phần, cột "trạng thái" và cột "nếu để
nguyên thì hỏng thế nào".
Phần hai: danh sách vấn đề xếp theo mức thiệt hại.
Phần ba: prompt đã sửa, trong một khối ```text```.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Với mỗi chỗ tôi chê, tôi có nêu được một cách hiểu sai cụ thể không?
- [ ] Tôi có đi đủ bảy phần không, kể cả những phần đã tốt?
- [ ] Tôi có viết bản sửa trước khi liệt kê vấn đề không? (Nếu có, đảo lại.)
```

**Vì sao prompt này viết như vậy.** Quy tắc số 2 là trái tim của prompt: bắt
người review **chứng minh** một chỗ mơ hồ bằng cách nêu một cách hiểu sai cụ thể.
Không có nó, câu trả lời sẽ đầy những nhận xét kiểu "phần CONTEXT có thể chi tiết
hơn" — đúng nhưng vô dụng. Quy tắc số 4 buộc thứ tự phân tích trước, giải pháp
sau; đảo ngược thứ tự đó thì bạn sẽ đọc bản sửa và bỏ qua phần giải thích, tức là
không học được gì.

### Prompt 3 — Bắt viết test trước rồi mới viết code

```text
# ROLE
Bạn là kỹ sư làm việc theo lối test-driven. Bạn luôn viết ra hành vi mong đợi
trước, rồi mới viết code cho khớp.

# CONTEXT
Dự án LostLink School. Stack: TypeScript 5.9 strict, Vitest 4.
Bộ test hiện có nằm ở `tests/`, dùng `describe`/`it`/`expect` của Vitest, và tên
`it()` được viết thành một câu tiếng Việt hoàn chỉnh.
Triết lý test của dự án: kiểm QUAN HỆ chứ không kiểm con số cụ thể, vì con số đổi
mỗi lần chỉnh tham số và một bộ test bám vào con số sẽ đỏ mỗi lần tinh chỉnh.

Hàm cần viết: <MÔ TẢ HÀM, ĐẦU VÀO, ĐẦU RA>

# GOAL
Có một hàm đúng, kèm bộ test chứng minh nó đúng.

# CONSTRAINTS
- Không viết code hàm trước khi viết xong bảng test case.
- Không dùng `any`.
- Không thêm thư viện.
- Test không được phụ thuộc vào thời điểm chạy hay thứ tự chạy.

# RULES
1. Bước một: bảng test case, các cột là "đầu vào", "đầu ra mong đợi", "vì sao case
   này đáng test". Ít nhất 6 dòng, trong đó ít nhất 2 dòng là trường hợp biên
   (rỗng, null, giá trị cực lớn, ký tự đặc biệt).
2. Bước hai: viết file test theo bảng đó.
3. Bước ba: viết hàm.
4. Tên mỗi `it()` là một câu tiếng Việt hoàn chỉnh mô tả hành vi.

# OUTPUT
Ba phần theo đúng thứ tự trên, mỗi phần có tiêu đề rõ. File test và file code ghi
kèm đường dẫn ở dòng comment đầu tiên.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi có viết hàm trước bảng test không? (Nếu có, làm lại.)
- [ ] Bảng của tôi có đủ 2 trường hợp biên không?
- [ ] Có test nào sẽ đỏ vào một giờ khác trong ngày không?
- [ ] Tên `it()` của tôi đọc lên có thành câu tiếng Việt hoàn chỉnh không?
```

**Vì sao prompt này viết như vậy.** Ràng buộc *"không viết code hàm trước khi
viết xong bảng test case"* đảo ngược trình tự tự nhiên của mô hình, và đó chính
là mục đích: viết test sau khi có code thì test chỉ mô tả lại những gì code đã
làm, kể cả chỗ code làm sai. Yêu cầu cột *"vì sao case này đáng test"* loại bỏ
những case thêm vào cho đủ số lượng. Và dòng EVALUATION *"có test nào sẽ đỏ vào
một giờ khác trong ngày không"* nhắm đúng vào lỗi test bấp bênh phổ biến nhất —
lỗi mà `tests/format.test.ts` của dự án này phòng bằng cách truyền tham số `now`.

---

## 50.12 Nếu bị kẹt

**Prompt dài quá, bạn ngại viết.** Bắt đầu bằng ba phần: CONTEXT, GOAL,
CONSTRAINTS. Ba phần này đã cho khoảng tám mươi phần trăm giá trị. Thêm dần các
phần còn lại khi bạn thấy thiếu.

**Bạn không biết viết gì vào CONSTRAINTS.** Nhớ lại lần gần nhất bạn phải sửa lại
code AI viết. Điều bạn đã phải sửa chính là một ràng buộc bị thiếu.

**AI vẫn bỏ qua ràng buộc.** Chuyển ràng buộc quan trọng nhất lên đầu danh sách,
viết hoa động từ phủ định (KHÔNG), và thêm một dòng tương ứng vào EVALUATION.
Một ràng buộc xuất hiện hai lần ở hai chỗ khác nhau có tỷ lệ được tôn trọng cao
hơn hẳn.

**Câu trả lời quá dài.** Thêm giới hạn số từ vào OUTPUT, và thêm *"không kèm lời
dẫn"*.

**Bạn phải hỏi lại nhiều lần cho một việc.** Đó là dấu hiệu việc đó quá lớn cho
một prompt. Chia nhỏ theo mục 50.8.

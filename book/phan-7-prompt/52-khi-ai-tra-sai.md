# Chương 52 — Khi AI trả sai

> **Sau chương này bạn làm được gì**
>
> - Nhận ra sáu kiểu sai hay gặp chỉ bằng cách nhìn câu trả lời
> - Sửa prompt cho từng kiểu, thay vì hỏi lại cùng một câu
> - Phòng năm trong sáu kiểu ngay từ prompt đầu tiên
> - Biết lúc nào nên bỏ AI xuống và tự viết
>
> **Bạn cần có trước:** Chương 49 và 50.
> **Thời gian ước lượng:** 50 phút

Chương 50 nói về prompt tốt. Chương này nói về chuyện xảy ra khi prompt đã tốt mà
câu trả lời vẫn sai — vì đó là chuyện sẽ xảy ra, thường xuyên.

Điểm quan trọng: **hỏi lại cùng một câu không giúp gì cả.** Mô hình sẽ đi lại
đúng con đường cũ. Muốn kết quả khác, phải đổi đầu vào. Sáu mục dưới đây là sáu
cách đổi, mỗi cách cho một kiểu sai.

---

## 52.1 Kiểu một — dùng API của phiên bản cũ

Kiểu sai phổ biến nhất với stack của dự án này, và cũng là kiểu dễ phòng nhất.

### Dấu hiệu

Code trông hợp lý, nhưng khi chạy thì lỗi ở một dòng cấu hình. Vài ví dụ thật đã
gặp trong lúc dựng LostLink School:

```prisma
// Prisma trả về lỗi P1012 cho khối này.
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")   // ← Prisma 7 đã bỏ
}
```

```js
// tailwind.config.js — Tailwind 4 không đọc file này nữa.
module.exports = { theme: { extend: { colors: { brand: '#4f46e5' } } } }
```

```ts
// src/app/tin/[id]/page.tsx
export default function Page({ params }: { params: { id: string } }) {
  const item = getItem(params.id)   // ← Next 16: params là Promise, phải await
}
```

### Vì sao nó xảy ra

Mô hình học từ hàng triệu dòng code viết trong nhiều năm. Phiên bản cũ có nhiều
dữ liệu hơn phiên bản mới, đơn giản vì nó tồn tại lâu hơn. Khi bạn không nói rõ
version, mô hình chọn cái phổ biến nhất — tức là cái cũ.

### Cách sửa

Đừng hỏi lại "code này lỗi, sửa giúp". Hãy đưa hai thứ vào prompt: **version** và
**điều đã đổi**.

```text
# CONTEXT
Stack: Next.js 16.3, React 19.2, Prisma 7.10, Tailwind CSS 4.3, Zod 4, Auth.js v5.

Bốn điểm khác biệt so với phiên bản trước mà mọi hướng dẫn cũ trên mạng sẽ làm sai:
- Prisma 7: KHÔNG còn `url` trong khối `datasource`. Chuỗi kết nối chuyển sang
  `prisma.config.ts`, generator là `prisma-client` (không phải `prisma-client-js`)
  và bắt buộc có `output`, client cần driver adapter `@prisma/adapter-pg`.
  `prisma.config.ts` KHÔNG tự nạp `.env`, phải `import 'dotenv/config'`.
- Next.js 16: quy ước `middleware.ts` đổi tên thành `proxy.ts`. `params` và
  `searchParams` là Promise, phải `await`.
- Tailwind 4: KHÔNG còn `tailwind.config.js`. Cấu hình nằm trong khối `@theme`
  của file CSS, và plugin PostCSS là `@tailwindcss/postcss`.
- Vitest 4: KHÔNG còn `environmentMatchGlobs`. Thay bằng `projects`.

Nếu bạn không chắc một API có tồn tại ở phiên bản này không, hãy NÓI RA thay vì
đoán.
```

### Cách phòng

Giữ sẵn khối CONTEXT ấy trong một file và dán vào mọi prompt. Bạn viết nó một
lần, dùng cả dự án. Phụ lục B của cuốn sách này có bản đầy đủ.

> **CHẾ ĐỘ HỎNG.** Kiểu sai này nguy hiểm hơn vẻ ngoài vì nó thường **chạy được
> một phần**. `tailwind.config.js` không gây lỗi gì cả — nó chỉ im lặng không có
> tác dụng, và bạn ngồi tự hỏi vì sao màu `brand` không ra.

---

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Vì sao một cái máy biết rất nhiều lại nói sai
> một cách tự tin như vậy? Vì nó không tra cứu, nó **đoán chữ tiếp theo**. Hình
> dung một người đọc thuộc lòng vài triệu cuốn sách hướng dẫn nhưng không nhớ
> cuốn nào xuất bản năm nào. Hỏi họ một câu, họ trả lời trôi chảy bằng thứ hay
> gặp nhất trong đống sách đó — và thứ hay gặp nhất là thứ đã được viết nhiều
> nhất, tức là phiên bản **cũ**, vì nó có nhiều năm để người ta viết về nó. Hiểu
> điều này thì sáu kiểu sai trong chương đều mất vẻ bí ẩn, và bạn biết phải kiểm
> ở đâu: chỗ nào mới, chỗ nào hiếm, chỗ nào chỉ đúng riêng trong dự án của bạn.

## 52.2 Kiểu hai — bịa tên hàm và tên thư viện

### Dấu hiệu

Import một package bạn chưa từng cài. Gọi một method không có trong tài liệu.
Đặc trưng nhất: tên nghe rất hợp lý, đúng kiểu tên mà thư viện đó *đáng lẽ* nên
có.

```ts
// Không có hàm nào tên như vậy trong dự án.
import { normalizeVietnamese } from '@/lib/text-utils'

// zod không có `.vietnamesePhone()`.
const phone = z.string().vietnamesePhone()

// Prisma Client không có `findManyPaginated`.
const items = await db.item.findManyPaginated({ page: 2 })
```

### Vì sao nó xảy ra

Mô hình sinh chữ theo xác suất. Sau `z.string().` thì một tên method là chuỗi có
xác suất cao, và nó chọn tên nghe hợp lý nhất — bất kể tên đó có thật hay không.

### Cách sửa

Ràng buộc mô hình vào **danh sách đóng** những gì thật sự tồn tại.

```text
# CONSTRAINTS
- Chỉ dùng các package có trong `package.json` dưới đây. KHÔNG import gì khác:
  next, react, @prisma/client, next-auth, zod, motion, lucide-react, radix-ui,
  recharts, sonner, qrcode, @zxing/browser, bcryptjs, date-fns, nanoid, clsx,
  tailwind-merge, class-variance-authority, next-themes, nodemailer, sharp.
- Chỉ dùng các hàm sau từ `src/lib/text-vi.ts`, không có hàm nào khác:
  normalize, deaccent, stripPunctuation, toSearchText, tokenize, expandTokens,
  keywordSet, keywordList, jaccard, coverage, levenshtein, isFuzzyEqual,
  fuzzyCoverage, truncate, slugify.
- Nếu bạn cần một hàm không có trong danh sách, hãy VIẾT NÓ RA, đừng import.

# EVALUATION
- [ ] Mọi import của tôi có nằm trong danh sách trên không?
- [ ] Tôi có gọi method nào mà tôi không chắc chắn tồn tại không?
```

### Cách phòng

Trước khi hỏi, dán **chữ ký** của những gì đã có. Không cần dán cả file — chỉ tên
hàm và kiểu là đủ:

```text
Đã có sẵn (chữ ký đầy đủ):
  toSearchText(input: string): string
  keywordSet(input: string): Set<string>
  jaccard(a: Set<string>, b: Set<string>): number
  coverage(needle: Set<string>, haystack: Set<string>): number
```

---

## 52.3 Kiểu ba — viết lại cả file khi bạn chỉ muốn sửa một dòng

### Dấu hiệu

Bạn hỏi "thêm ô số điện thoại vào form", và nhận về 400 dòng — trong đó 397 dòng
giống hệt bản cũ, còn 3 dòng thì khác theo cách bạn không kịp nhận ra.

### Vì sao nó nguy hiểm

Không phải vì tốn thời gian. Vì **những thay đổi bạn không yêu cầu sẽ lẫn vào**.
Một comment bị xoá, một `?? null` biến mất, một thứ tự thuộc tính đổi. Bạn dán
đè, mọi thứ vẫn chạy, và ba tuần sau có một bug không ai giải thích được.

### Cách sửa

Ràng buộc phạm vi ở cả CONSTRAINTS lẫn OUTPUT.

```text
# CONSTRAINTS
- KHÔNG viết lại cả file. Chỉ đưa ra phần thay đổi.
- KHÔNG sửa bất cứ dòng nào tôi không yêu cầu, kể cả khi bạn thấy nó có thể tốt hơn.
  Nếu bạn thấy một vấn đề khác, hãy GHI CHÚ ở cuối, đừng tự sửa.
- KHÔNG đổi tên biến, không đổi thứ tự import, không xoá comment.

# OUTPUT
Với mỗi chỗ sửa, đưa ra:
1. Đường dẫn file
2. Ba dòng ngữ cảnh phía trên (không đổi)
3. Phần thay đổi
4. Ba dòng ngữ cảnh phía dưới (không đổi)

# EVALUATION
- [ ] Tôi có đưa ra dòng nào không nằm trong yêu cầu không?
- [ ] Có comment nào của người viết trước bị tôi xoá không?
```

### Cách phòng

Với file dài, đừng dán cả file. Dán **đúng hàm** cần sửa, kèm một câu mô tả phần
còn lại. Mô hình không sửa được thứ nó không nhìn thấy.

> **DỪNG LẠI VÀ THỬ.** Lần tới khi nhận một file viết lại, đừng dán đè ngay. Dùng
> `git diff` sau khi dán để xem đúng những gì đã đổi. Chín trên mười lần bạn sẽ
> thấy ít nhất một thay đổi mình không yêu cầu.

---

## 52.4 Kiểu bốn — code chạy được nhưng phá vỡ quy ước dự án

### Dấu hiệu

Không có lỗi. Test không đỏ. Nhưng đoạn code mới đọc như thể của một dự án khác.

Ví dụ thật:

```ts
// Sai quy ước: Server Action của dự án luôn trả về `ActionState`.
export async function createItemAction(formData: FormData) {
  const userId = formData.get('userId')            // ← không bao giờ tin userId từ client
  if (!userId) return { success: false, error: 'Chưa đăng nhập' }
  // ...
}
```

Ba lỗi quy ước trong bốn dòng: hình dạng trả về sai, nhận `userId` qua tham số
thay vì đọc từ session, và thông báo lỗi không đi qua kiểu chung.

### Vì sao nó nguy hiểm

Nó không gây lỗi ngay. Nó gây lỗi ở lần thứ hai — khi ai đó (kể cả bạn, ba tháng
sau) đọc file này, tưởng đây là quy ước của dự án, và làm theo.

Và trường hợp `userId` ở trên không chỉ là chuyện phong cách: nó là một lỗ hổng.
Bất kỳ ai cũng gửi được `userId` của người khác.

### Cách sửa

Đưa quy ước vào CONTEXT dưới dạng **ví dụ**, không phải mô tả.

```text
# CONTEXT
Mọi Server Action trong dự án này theo đúng khuôn sau. Hãy bám theo nó:

```ts
'use server'

export async function tenAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<KieuDuLieuTraVe>> {
  // 1. Quyền — LUÔN đọc từ session, không bao giờ nhận qua tham số
  let user
  try {
    user = await requireUser()
    await enforceRateLimit('tenHanhDong', `u:${user.id}`, rules.rateLimit.tenHanhDong)
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }

  // 2. Validate bằng Zod
  const parsed = schemaTuongUng.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Kiểm tra lại thông tin.', zodFieldErrors(parsed.error))

  // 3. Gọi service (nghiệp vụ nằm ở src/server/services/, không nằm ở đây)
  const ketQua = await serviceTuongUng(parsed.data)

  // 4. Ghi nhật ký
  await audit({ actorId: user.id, action: 'x.y', entity: 'Z', entityId: ketQua.id })

  // 5. Làm mới cache của những trang bị ảnh hưởng
  revalidatePath('/duong-dan')

  return succeed('Thông báo tiếng Việt cho người dùng.', ketQua)
}
```
```

Một ví dụ như trên nói được nhiều hơn mười dòng mô tả quy ước, vì mô hình bắt chước
hình dạng rất giỏi.

### Cách phòng

Giữ một file `_meta/quy-uoc.md` chứa đúng khuôn mẫu ấy cho ba loại file hay viết
nhất: Server Action, Server Component có truy vấn, và Client Component có form.
Dán khuôn tương ứng vào mỗi lần hỏi.

---

## 52.5 Kiểu năm — bỏ qua trường hợp biên

### Dấu hiệu

Code chạy đúng với dữ liệu đẹp và hỏng với dữ liệu thật.

```ts
// Hỏng khi `parts` rỗng, và hỏng khác đi khi tên chỉ có một chữ.
function initials(name: string) {
  const parts = name.split(' ')
  return parts[0][0] + parts[parts.length - 1][0]
}
```

```ts
// Chia cho 0 khi chưa có tin nào.
const returnRate = returned / total
```

```ts
// `new URL()` ném lỗi với chuỗi không phải URL, và không ai bắt nó.
const host = new URL(item.imageUrl).host
```

### Vì sao nó xảy ra

Mô hình tối ưu cho "trả lời được câu hỏi". Câu hỏi của bạn là "viết hàm lấy chữ
cái đầu", không phải "viết hàm lấy chữ cái đầu chịu được tên rỗng, tên một chữ,
và tên có hai khoảng trắng liền nhau".

### Cách sửa

Liệt kê trường hợp biên **trong prompt**, và bắt tự kiểm trong EVALUATION.

```text
# RULES
Hàm phải xử lý đúng cả các trường hợp sau, không được ném lỗi:
- chuỗi rỗng và chuỗi chỉ có khoảng trắng
- `null` và `undefined`
- tên chỉ có một chữ ("Đức")
- tên có nhiều khoảng trắng liền nhau ("Trần   Minh   Đức")
- mảng rỗng, và mảng chỉ có một phần tử
- số 0 ở mẫu số
- chuỗi rất dài (10.000 ký tự)
- ký tự tiếng Việt có dấu và chữ đ

# EVALUATION
- [ ] Với đầu vào rỗng, hàm trả về gì? Có ném lỗi không?
- [ ] Có phép chia nào mà mẫu số có thể bằng 0 không?
- [ ] Có chỗ nào truy cập `arr[0]` mà không kiểm mảng rỗng không?
```

### Cách phòng

Dùng kỹ thuật "viết test trước" ở mục 50.8. Khi mô hình phải liệt kê test case
trước, các trường hợp biên tự nổi lên.

> **TỪ HỆ THỐNG THẬT.** Hàm `initials` trong `src/lib/utils.ts` xử lý đúng cả ba
> trường hợp trên. Nhưng `Avatar` trong `src/components/ui/primitives.tsx` từng
> có một bản sao của nó — và bản sao đó xử lý tên một chữ khác đi, cho ra "Đ" thay
> vì "ĐỨ". Cùng một người, hai avatar khác nhau tuỳ chỗ hiển thị. Chỉ tới khi
> `tests/components/ui.test.tsx` kiểm cả hai trường hợp thì chuyện mới lộ ra.

---

## 52.6 Kiểu sáu — tự tin khẳng định một điều sai

### Dấu hiệu

Khó nhất trong sáu kiểu, vì **không có dấu hiệu nào cả**. Câu trả lời sai được
viết bằng đúng giọng điệu của câu trả lời đúng.

Ví dụ đã gặp: *"`z.string().url()` sẽ từ chối các URL không an toàn."* Câu này
sai. `z.string().url()` chỉ kiểm cú pháp, và `javascript:alert(1)` là URL đúng cú
pháp.

### Cách sửa

Ba cách, dùng kèm nhau.

**Một — bắt nêu độ chắc chắn.**

```text
# RULES
Với mỗi khẳng định về hành vi của một thư viện, ghi rõ mức chắc chắn của bạn:
[CHẮC CHẮN] — bạn biết chắc và nêu được cách tôi tự kiểm
[KHÁ CHẮC]  — bạn tin là đúng nhưng nên kiểm lại
[KHÔNG CHẮC] — bạn đang suy đoán từ những thư viện tương tự
```

Mô hình dùng nhãn này khá thành thật, và ba chữ [KHÔNG CHẮC] tiết kiệm cho bạn
nhiều giờ.

**Hai — bắt nêu cách tự kiểm.**

```text
# RULES
Với mỗi khẳng định quan trọng, cho tôi một cách kiểm trong 30 giây: một dòng
`node -e "..."`, một test case, hoặc một đường dẫn tài liệu cụ thể.
```

**Ba — hỏi ngược lại.** Sau khi nhận câu trả lời, hỏi thêm một câu:

```text
Hãy đóng vai người phản biện chính câu trả lời vừa rồi của bạn. Tìm ba chỗ có thể
sai, xếp theo khả năng sai từ cao xuống thấp. Nếu bạn cho rằng không có chỗ nào
sai, hãy nêu ba giả định mà câu trả lời của bạn đang dựa vào.
```

Câu cuối quan trọng: nó cho mô hình một lối ra không phải bịa lỗi, và những "giả
định" nó nêu ra thường chính là chỗ yếu.

### Cách phòng

Với bất cứ khẳng định nào ảnh hưởng tới bảo mật hoặc dữ liệu, **tự kiểm bằng
code**, đừng tin lời. Kiểm `z.string().url()` mất đúng một dòng:

```bash
# chạy trong thư mục lostlink-school/
node -e "const {z}=require('zod'); console.log(z.string().url().safeParse('javascript:alert(1)').success)"
```

In ra `true`. Xong, bạn biết sự thật.

---

## 52.7 Bảng tra nhanh

| Triệu chứng | Kiểu | Sửa bằng |
|---|---|---|
| Lỗi ở dòng cấu hình, hoặc cấu hình im lặng không tác dụng | 1 | CONTEXT có version + danh sách điều đã đổi |
| `Cannot find module` / method không tồn tại | 2 | CONSTRAINTS có danh sách đóng package và hàm |
| Nhận về 400 dòng cho một yêu cầu nhỏ | 3 | OUTPUT giới hạn phạm vi + CONSTRAINTS cấm sửa ngoài yêu cầu |
| Code chạy nhưng đọc như của dự án khác | 4 | CONTEXT có khuôn mẫu bằng ví dụ |
| Chạy đúng lúc dev, hỏng với dữ liệu thật | 5 | RULES liệt kê trường hợp biên + EVALUATION |
| Không có triệu chứng gì, nhưng khẳng định sai | 6 | Bắt nêu độ chắc chắn + tự kiểm bằng code |

---

## 52.8 Khi nào nên bỏ AI xuống và tự viết

Không phải mọi việc đều đáng hỏi. Bốn trường hợp nên tự làm:

**Khi việc nhỏ hơn cái prompt.** Đổi một chuỗi, thêm một thuộc tính CSS, sửa một
lỗi chính tả. Viết prompt lâu hơn tự làm.

**Khi bạn đang học chính thứ đó.** Nếu mục tiêu của buổi hôm nay là hiểu
`useEffect`, thì để AI viết `useEffect` hộ là đánh đổi sai. Viết sai vài lần rồi
tự sửa là cách học nhanh nhất — chậm hôm nay, nhanh cả năm sau.

**Khi bạn đã hỏi ba lần mà vẫn chưa đúng.** Ba lần sai liên tiếp gần như luôn có
nghĩa là bài toán chưa được định nghĩa rõ — kể cả trong đầu bạn. Đóng trình duyệt,
lấy giấy, viết ra bằng tiếng Việt: đầu vào là gì, đầu ra là gì, và trường hợp nào
là khó nhất. Thường thì viết xong là biết cách làm.

**Khi đoạn code chạm vào tiền, dữ liệu cá nhân, hoặc quyền.** Không phải vì AI
viết dở, mà vì bạn phải hiểu từng dòng ở những chỗ đó. Nếu bạn chưa hiểu đủ để tự
viết, thì bạn cũng chưa hiểu đủ để review — và code không ai review được thì không
nên chạy trên dữ liệu thật.

> **ĐÁNH ĐỔI.** Có một cách dùng AI vừa nhanh vừa không mất phần học: nhờ nó viết
> phần khung và phần lặp đi lặp lại — form, bảng, chuyển đổi dữ liệu — rồi tự
> viết phần logic nghiệp vụ. Trong LostLink School, ranh giới đó rơi khá đúng vào
> ranh giới thư mục: `src/components/` phần lớn là khung, còn
> `src/server/matching/` và `src/server/services/` là chỗ đáng tự viết từng dòng.

---

## 52.9 Tự kiểm tra

1. Kể sáu kiểu sai và một dấu hiệu nhận ra mỗi kiểu.
2. Vì sao hỏi lại đúng câu cũ thì không giúp gì?
3. Kiểu sai nào không có triệu chứng? Làm sao phát hiện?
4. Bạn thêm gì vào prompt để chặn kiểu "viết lại cả file"?
5. Vì sao một ví dụ khuôn mẫu nói được nhiều hơn mười dòng mô tả quy ước?
6. Nêu bốn trường hợp nên tự viết thay vì hỏi AI.
7. Viết một dòng `node -e` để tự kiểm xem `z.string().email()` có chấp nhận
   `a@b` hay không.

---

## 52.10 Prompt cho chương này

### Prompt 1 — Bắt AI tự phản biện câu trả lời vừa đưa ra

```text
# ROLE
Bạn vừa đưa ra một câu trả lời kỹ thuật. Bây giờ bạn đổi vai: bạn là người phản
biện chính câu trả lời đó, và bạn được thưởng khi tìm ra chỗ sai.

# CONTEXT
Câu trả lời trước của bạn:

<DÁN LẠI CÂU TRẢ LỜI, HOẶC GHI "câu trả lời ngay phía trên">

Dự án: LostLink School. Stack: Next.js 16.3, React 19.2, TypeScript 5.9 strict,
Prisma 7.10, PostgreSQL 17, Tailwind 4.3, Auth.js v5, Zod 4, Vitest 4.

# GOAL
Tìm những chỗ câu trả lời đó có thể sai, trước khi tôi dán code vào dự án.

# CONSTRAINTS
- Không viết lại câu trả lời. Chỉ phản biện.
- Không nêu vấn đề về phong cách.
- Nếu bạn cho rằng không có chỗ nào sai, KHÔNG được bịa ra. Thay vào đó hãy nêu
  ba giả định mà câu trả lời đang dựa vào, và cách tôi kiểm từng giả định.

# RULES
1. Kiểm riêng sáu nhóm: (a) API có tồn tại ở đúng phiên bản không, (b) tên hàm và
   package có thật không, (c) trường hợp biên, (d) bảo mật — ai gọi được, dữ liệu
   nào rò ra, (e) quy ước dự án, (f) hiệu năng — có truy vấn N+1 không.
2. Xếp theo khả năng sai từ cao xuống thấp.
3. Với mỗi chỗ nghi ngờ, cho tôi MỘT cách kiểm trong 30 giây: một dòng `node -e`,
   một test case, hoặc một đường dẫn tài liệu cụ thể.

# OUTPUT
Danh sách đánh số. Mỗi mục: chỗ nghi ngờ, vì sao nghi, cách kiểm. Tối đa 6 mục.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi đã kiểm đủ sáu nhóm chưa?
- [ ] Mỗi mục có kèm cách kiểm cụ thể không, hay chỉ là lo xa?
- [ ] Tôi có bịa ra vấn đề để danh sách dài hơn không?
```

**Vì sao prompt này viết như vậy.** Câu *"nếu không có chỗ nào sai, KHÔNG được
bịa ra"* kèm lối thoát *"hãy nêu ba giả định"* là phần quan trọng nhất. Không có
lối thoát ấy, mô hình sẽ luôn tìm ra một điều gì đó để chê, kể cả khi câu trả lời
đúng — và bạn sẽ mất niềm tin vào chính kỹ thuật này. Yêu cầu *"cách kiểm trong
30 giây"* biến mỗi nghi ngờ thành một việc làm được ngay, thay vì một nỗi lo mơ hồ.

### Prompt 2 — Sửa một chỗ, không đụng phần còn lại

```text
# ROLE
Bạn là kỹ sư đang sửa một dòng trong hệ thống đang chạy có người dùng thật. Mọi
thay đổi ngoài phạm vi đều là rủi ro không cần thiết.

# CONTEXT
Dự án LostLink School. Stack: Next.js 16.3, Prisma 7.10, TypeScript strict.
File cần sửa: <ĐƯỜNG DẪN>

Đoạn liên quan (phần còn lại của file KHÔNG được đụng tới):

<DÁN ĐÚNG HÀM CẦN SỬA>

# GOAL
<MÔ TẢ ĐÚNG MỘT THAY ĐỔI CẦN LÀM>

# CONSTRAINTS
- KHÔNG viết lại cả file.
- KHÔNG sửa dòng nào ngoài yêu cầu, kể cả khi bạn thấy nó có thể tốt hơn.
- KHÔNG đổi tên biến, không đổi thứ tự import, không xoá hay sửa comment có sẵn.
- KHÔNG thêm package mới.
- Nếu bạn thấy một vấn đề khác đáng sửa, GHI CHÚ ở cuối, đừng tự sửa.

# RULES
1. Nếu thay đổi này làm hỏng một test đang có, nói ra tên test đó.
2. Nếu thay đổi này cần sửa thêm ở file khác, liệt kê ra, đừng tự viết.

# OUTPUT
Với mỗi chỗ sửa: đường dẫn file, 3 dòng ngữ cảnh trên, phần thay đổi, 3 dòng ngữ
cảnh dưới. Sau đó một dòng tóm tắt: "Đã đổi N dòng ở M file."

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Số dòng tôi đưa ra có tương xứng với yêu cầu không?
- [ ] Có comment nào của người viết trước bị tôi xoá hoặc sửa không?
- [ ] Tôi có tự ý sửa thứ nằm ngoài GOAL không?
```

**Vì sao prompt này viết như vậy.** ROLE đặt bối cảnh "hệ thống đang chạy có người
dùng thật" để mô hình chuyển sang chế độ thận trọng — cùng một yêu cầu, cùng một
mô hình, nhưng ROLE này cho ra thay đổi nhỏ hơn hẳn so với ROLE "bạn là lập trình
viên". Câu *"nếu thấy vấn đề khác thì GHI CHÚ, đừng tự sửa"* cho mô hình một chỗ
để nói ra thứ nó muốn nói, nên nó không lén sửa. Và dòng tóm tắt cuối
*"Đã đổi N dòng ở M file"* là một cái phanh: mô hình phải đếm, và việc đếm khiến
nó tự thấy khi mình đi quá xa.

### Prompt 3 — Chẩn đoán một lỗi bạn không hiểu

```text
# ROLE
Bạn là người gỡ lỗi có kỷ luật. Bạn không đoán. Bạn khoanh vùng bằng cách loại
trừ, và bạn luôn đề xuất phép thử rẻ nhất trước.

# CONTEXT
Dự án LostLink School. Stack: Next.js 16.3 App Router, React 19.2, Prisma 7.10,
PostgreSQL 17 chạy trong Docker, TypeScript 5.9 strict, Auth.js v5.
Chạy trên Windows 11, Node 24.

Thông báo lỗi nguyên văn:
<DÁN NGUYÊN VĂN, ĐỦ CẢ STACK TRACE>

Tôi đang làm gì lúc lỗi xảy ra: <MÔ TẢ>
Tôi đã thử: <LIỆT KÊ, KỂ CẢ NHỮNG THỨ KHÔNG ĂN THUA>
Lần cuối nó còn chạy được: <MÔ TẢ, VÍ DỤ "trước khi tôi sửa file X">

# GOAL
Tìm ra nguyên nhân, không phải làm cho lỗi biến mất.

# CONSTRAINTS
- KHÔNG đề xuất "xoá node_modules và cài lại" ở bước đầu tiên. Đó là cách cuối cùng.
- KHÔNG đề xuất sửa nhiều chỗ cùng lúc. Mỗi bước một thay đổi, để tôi biết cái
  nào có tác dụng.
- Nếu thông tin tôi đưa chưa đủ để khoanh vùng, hãy HỎI TÔI lệnh cần chạy để lấy
  thêm, thay vì đoán.

# RULES
1. Bắt đầu bằng cách đọc thông báo lỗi: dòng nào là dòng đáng quan tâm, và nó
   thật sự nói gì.
2. Liệt kê 3–5 nguyên nhân có thể, xếp theo xác suất.
3. Với mỗi nguyên nhân, đưa ra MỘT phép thử loại trừ nó — càng rẻ càng xếp trước.
4. Chỉ sau khi tôi báo kết quả phép thử, mới đề xuất cách sửa.

# OUTPUT
Phần một: giải nghĩa thông báo lỗi.
Phần hai: bảng nguyên nhân — phép thử — kết quả mong đợi nếu đúng.
Phần ba: câu hỏi bạn cần tôi trả lời để đi tiếp.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi có đưa ra cách sửa trước khi biết nguyên nhân không?
- [ ] Phép thử đầu tiên của tôi có mất dưới một phút không?
- [ ] Tôi có tính tới chuyện lỗi này do thay đổi gần nhất của người hỏi gây ra không?
```

**Vì sao prompt này viết như vậy.** Dòng *"Lần cuối nó còn chạy được"* là thông
tin có giá trị chẩn đoán cao nhất và cũng là thông tin người mới hay quên cung
cấp — biết được thay đổi gần nhất thường thu hẹp vùng nghi ngờ xuống còn một hai
file. Ràng buộc cấm "xoá node_modules cài lại" chặn câu trả lời phản xạ vô điều
kiện, thứ đôi khi làm lỗi biến mất mà không ai học được gì. Quy tắc *"mỗi bước
một thay đổi"* giữ cho quá trình gỡ lỗi vẫn là một thí nghiệm có kiểm soát, chứ
không thành một cuộc thử mò.

---

## 52.11 Nếu bị kẹt

**Bạn đã sửa prompt ba lần mà vẫn sai.** Dừng lại. Viết ra bằng tiếng Việt trên
giấy: đầu vào là gì, đầu ra là gì, trường hợp nào khó nhất. Vấn đề gần như luôn
nằm ở chỗ chính bạn cũng chưa rõ.

**Bạn không phân biệt được câu trả lời đúng và sai.** Đó là dấu hiệu bạn đang ở
ngoài vùng hiểu biết của mình. Lùi lại một bước: đọc tài liệu chính thức của thư
viện đó trong hai mươi phút, rồi quay lại. Hai mươi phút ấy rẻ hơn một ngày đi
theo một câu trả lời sai.

**AI cứ đề xuất thêm thư viện.** Thêm vào CONSTRAINTS: *"KHÔNG thêm package mới.
Nếu bạn cho rằng bắt buộc phải thêm, hãy nêu lý do và ước lượng số dòng code cần
viết nếu tự làm — rồi để tôi quyết định."*

**Bạn thấy mình chỉ đang chép.** Áp dụng phép thử ba câu ở mục 49.6 cho đoạn code
gần nhất. Nếu không qua, dừng viết tính năng mới và dành một buổi đọc lại đúng
đoạn đó.

# Chương 32 — Trang chi tiết: quyền xem quyết định ở server

> **Sau chương này bạn làm được gì**
> - Viết được `generateMetadata` động cho một route có `[id]`, và giải thích được vì sao nó khác `export const metadata`
> - Đặt được quyết định "ai được xem thông tin liên hệ" ở server, và chứng minh bằng HTML thô rằng dữ liệu không xuống máy người lạ
> - Nhận ra một lỗi IDOR trong code của chính mình, và sửa nó bằng một điều kiện `OR` hai chiều
> - Phân biệt được **che** dữ liệu và **chặn** dữ liệu, và biết cái nào là bảo mật
> - Trình bày được điểm số của một hệ thống chấm điểm sao cho người dùng hiểu được, kể cả phần bị bỏ qua
> - Vẽ được một vòng tròn tiến trình bằng SVG với `strokeDasharray`, không cần thư viện
> - Dựng được một dialog đúng chuẩn bằng Radix mà không tự viết focus trap
> - Sinh được bộ câu hỏi xác minh từ dữ liệu của tin, cố ý tránh mọi thứ đã hiện công khai trên trang
>
> **Bạn cần có trước:** Chương 16 (bảo mật), Chương 28 (layout gốc và `not-found.tsx`), Chương 30 (feed), Chương 31 (form nhiều bước). Dự án chạy được bằng `npm run dev`.   **Thời gian ước lượng:** 200 phút

Một buổi chiều thứ Sáu, Minh mở LostLink trên điện thoại và thấy tin `F014`: "Nhặt được ví da nâu ở hành lang tầng 3". Ví của Minh mất từ hôm thứ Tư. Trong ví có thẻ học sinh, hơn hai trăm nghìn, và một tấm ảnh chụp cùng bà nội mà Minh không muốn mất. Minh bấm vào tin, kéo xuống, và nhìn thấy dòng chữ ở cột phải: `0912***678`.

Ba chấm ở giữa là chủ đề của cả chương này.

Người nhặt được ví — gọi là Hà — đã điền số điện thoại vào form khi đăng tin, vì hệ thống cần liên lạc được với Hà lúc trả đồ. Nhưng Hà không đăng số của mình lên bảng thông báo của trường. Nếu ai mở tin cũng đọc được số ấy, thì đến tối Hà sẽ nhận mười cuộc gọi từ mười người khác nhau, mỗi người đều nói cái ví đó là của mình, và Hà sẽ không bao giờ đăng tin lần thứ hai. Một hệ thống làm người tử tế phải trả giá thì hệ thống đó tự giết mình.

Cho nên trang chi tiết của LostLink phải trả lời một câu hỏi trước khi vẽ một pixel nào: **ai được thấy cái gì**. Và câu hỏi thứ hai, khó hơn, quan trọng hơn: *quyết định đó nằm ở đâu*. Nằm trong JavaScript chạy trên máy người dùng, hay nằm trong code chạy ở server trước khi HTML được gửi đi? Hai lựa chọn ấy trông giống hệt nhau trên màn hình, và khác nhau hoàn toàn về hậu quả.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng bạn viết số điện thoại của mình lên bảng lớp bằng phấn, rồi lấy một tờ giấy A4 dán đè lên chỗ đó. Nhìn từ cuối lớp thì không thấy gì. Nhưng ai đi lên bảng và nhấc tờ giấy ra thì đọc được ngay, và họ chẳng cần kỹ năng gì đặc biệt — chỉ cần đưa tay ra. Che bằng cách này gọi là "ẩn ở phía người xem". Cách đúng là ngay từ đầu đừng viết số lên bảng: người không có quyền biết thì không có gì để nhấc lên cả. Cả chương này nói về sự khác nhau giữa nhấc được tờ giấy và không có gì để nhấc.

---

## 32.1 Ba nhóm người mở cùng một trang

Trước khi đọc code, hãy đếm xem có bao nhiêu kiểu người mở URL `/tin/F014`.

Người thứ nhất là Hà, tác giả của tin. Hà cần thấy đúng những gì mình đã điền, cần sửa được tin, và tất nhiên thấy số điện thoại của chính mình. Người thứ hai là cô giám thị. Cô cần thấy mọi thứ, kể cả dấu hiệu nhận dạng của giấy tờ tuỳ thân mà học sinh không được thấy, vì cô là người đối chiếu khi có ai tới nhận đồ. Người thứ ba là Minh — một học sinh bình thường, chưa liên quan gì tới tin này. Người thứ tư là một người chưa đăng nhập, mở link từ nhóm chat của lớp.

Bốn kiểu người, một URL, một component. Nếu bạn viết bốn trang riêng thì sẽ có bốn chỗ để quên cập nhật. Nếu bạn viết một trang và rẽ nhánh bằng `if` ngay trong đó, bạn chỉ có một chỗ — và chỗ đó nằm ở server.

Có một kiểu người thứ năm, xuất hiện sau khi hai bên đã xác nhận với nhau: Minh sau khi bấm "Đúng là món này" trên gợi ý ghép nối và Hà cũng bấm xác nhận. Lúc đó Minh không còn là người lạ nữa. Hai người cần gọi được cho nhau để hẹn giờ trả đồ, và hệ thống phải mở số điện thoại ra cho đúng hai người ấy, không mở cho ai khác.

Toàn bộ chương này là câu chuyện về cách một file duy nhất, `src/app/(app)/tin/[id]/page.tsx`, phục vụ năm kiểu người đó mà không rò rỉ gì.

Đầu file có một khối comment nói thẳng ý định:

```tsx
// src/app/(app)/tin/[id]/page.tsx
/**
 * src/app/(app)/tin/[id]/page.tsx — trang chi tiết một tin.
 *
 * `[id]` nhận cả cuid lẫn publicId ("L001"), nên link ngắn đọc qua loa được
 * vẫn mở đúng trang.
 *
 * Quyền xem thông tin liên hệ được quyết định ở **server**, trong chính file
 * này. Không gửi số điện thoại xuống rồi ẩn bằng CSS — ai mở DevTools cũng
 * đọc được. Dữ liệu không được phép thấy thì không rời khỏi server.
 */
```

Comment kiểu này đáng viết. Sáu tháng nữa bạn quay lại file, thấy một điều kiện `count` trông thừa thãi trong một trang hiển thị, và bạn sẽ muốn xoá nó cho gọn. Khối comment ở trên là thứ ngăn bạn lại.

---

## 32.2 `generateMetadata`: tiêu đề tab sinh ở server, cho từng tin

Ở Chương 28 bạn đã đặt metadata tĩnh cho layout gốc bằng `export const metadata`. Cách đó hoạt động khi mọi trang dùng chung một tiêu đề. Trang chi tiết thì không: mỗi tin có tiêu đề riêng, mô tả riêng, ảnh riêng. Next.js cho một hàm thay cho hằng số.

```tsx
// src/app/(app)/tin/[id]/page.tsx
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const item = await getItem(id)
  if (!item) return { title: 'Không tìm thấy tin' }
  return {
    title: `${item.publicId} · ${item.title}`,
    description: item.description.slice(0, 160),
    openGraph: {
      title: item.title,
      description: item.description.slice(0, 160),
      images: item.images[0] ? [{ url: item.images[0].url }] : undefined,
    },
  }
}
```

Sáu dòng đầu khai báo hàm. Khác biệt đầu tiên với `export const metadata`: đây là một hàm `async` chạy ở server cho *từng request*, không phải một object tính sẵn lúc build. Khác biệt thứ hai nằm ở type của `params`: nó là `Promise<{ id: string }>`, nên phải `await` mới lấy được `id`. Đây là thay đổi của App Router ở các version gần đây — trước kia `params` là object thường. Nếu bạn đọc một bài blog cũ và viết `params.id` thẳng, TypeScript sẽ báo `Property 'id' does not exist on type 'Promise<...>'`, và đó là lời nhắc rằng bài blog ấy nói về version khác.

Dòng `if (!item) return { title: 'Không tìm thấy tin' }` là nhánh không tìm thấy. Khi `getItem` trả `null`, hàm trả về đúng một tiêu đề rồi dừng. Nhánh này không gọi `notFound()` — trả 404 là việc của component chính ở dưới. `generateMetadata` chỉ lo phần thẻ `<head>`, và một trang 404 vẫn cần một tiêu đề tử tế trên tab trình duyệt.

Phần còn lại dựng object metadata. `title` ghép mã tin với tiêu đề: `F014 · Nhặt được ví da nâu`. Người dùng mở mười tab cùng lúc vẫn phân biệt được nhờ mã ở đầu. Layout gốc ở Chương 28 khai `template: '%s · LostLink School'`, nên chuỗi cuối cùng hiện trên tab sẽ là `F014 · Nhặt được ví da nâu · LostLink School`. Bạn không phải viết tên sản phẩm ở đây, và cũng không nên — viết vào thì nó xuất hiện hai lần.

`description: item.description.slice(0, 160)` cắt mô tả còn 160 ký tự. Con số 160 là **quy ước**, không phải giới hạn kỹ thuật. Không có tiêu chuẩn nào cấm bạn viết 400 ký tự; chỉ là Google và phần lớn công cụ tìm kiếm thường cắt phần hiển thị quanh khoảng đó, nên chữ vượt quá gần như không ai đọc. Cắt sẵn ở server còn có một lợi ích phụ: thẻ `<meta>` không phình lên vì một người dùng dán cả bài văn vào ô mô tả.

Khối `openGraph` lo phần thẻ xem trước. Khi Minh dán link `/tin/F014` vào nhóm Zalo hoặc Messenger, ứng dụng chat sẽ đi lấy trang đó và đọc các thẻ `og:*` để dựng ô xem trước có ảnh. `images: item.images[0] ? [{ url: item.images[0].url }] : undefined` lấy ảnh đầu tiên của tin nếu có, và trả `undefined` nếu tin không có ảnh nào. Trả `undefined` chứ không trả mảng rỗng: mảng rỗng vẫn sinh ra thẻ, còn `undefined` thì Next.js bỏ hẳn khoá đó đi và ứng dụng chat rơi về ảnh mặc định của site.

Bây giờ tới phần khó chịu, và tôi sẽ nói thẳng thay vì giấu. **Hàm này gọi `getItem(id)`, và component chính ở dưới cũng gọi `getItem(id)` một lần nữa.** Hai lời gọi, hai lượt đi xuống Postgres, cho cùng một tin, trong cùng một request.

Với `fetch`, Next.js tự gộp hai lời gọi giống hệt nhau thành một. Nhưng `getItem` không dùng `fetch` — nó gọi Prisma. Cách chuẩn để gộp trong trường hợp này là bọc hàm trong `cache` của React, và tôi đã mở `src/server/services/items.ts` ra kiểm tra: **file đó không dùng `cache`**. `getItem` là một hàm `async` thường, gọi `db.item.findFirst` và trả kết quả. Nghĩa là truy vấn chạy thật hai lần.

Có đáng sửa không? Ở quy mô một trường học, một truy vấn `findFirst` theo primary key hoặc theo cột có `@unique` là chuyện vài mili giây, và trang này không phải trang nóng nhất hệ thống. Nhưng đây là một chỗ có thể cải thiện bằng bốn dòng code, và nếu bạn muốn tự tay làm, đó là bài tập tốt: `import { cache } from 'react'` rồi đổi `export async function getItem` thành `export const getItem = cache(async (...) => ...)`. Tôi để nguyên trong sách vì sách phải khớp với code thật, không phải với code lẽ ra nên có.

> **ĐÁNH ĐỔI.** `generateMetadata` chạy trước khi component render, và Next.js chờ nó xong mới bắt đầu phần thân trang. Một truy vấn chậm trong hàm này làm chậm cả trang, kể cả khi phần thân đã sẵn sàng. Đổi lại, bạn có tiêu đề và thẻ xem trước đúng cho từng tin — thứ mà một trang chỉ dùng metadata tĩnh không bao giờ có. Khi nào không nên dùng: trang không ai chia sẻ link và không cần SEO, ví dụ màn hình trong khu quản trị. Ở đó đặt một `export const metadata` tĩnh là đủ và rẻ hơn.

---

## 32.3 `[id]` nhận cả cuid lẫn publicId, và `notFound()`

Trong database, mỗi `Item` có hai thứ để nhận dạng. Một là `id` — một chuỗi cuid dài kiểu `cmf3k9x0000abc123`, do Prisma sinh, không ai đọc được. Hai là `publicId` — `L001`, `F014`, mã ngắn hiển thị khắp nơi trên giao diện.

Comment ở đầu file nói lý do phải nhận cả hai: *link ngắn đọc qua loa được vẫn mở đúng trang*. Nghe lạ cho tới khi bạn tưởng tượng cảnh thật: cô giám thị cầm micro ở sân trường, đọc "bạn nào mất ví thì vào LostLink xem tin ép không mười bốn". Không ai đọc cuid qua loa được. Còn dán mã lên tờ giấy A4 treo ở bảng tin, hay in lên nhãn dán ở hộp đồ thất lạc, thì `F014` là thứ duy nhất dùng được.

`getItem` xử lý cả hai kiểu:

```ts
// src/server/services/items.ts
/** Tìm tin theo cuid hoặc theo publicId ("L001"). */
export async function getItem(idOrPublicId: string): Promise<ItemDetail | null> {
  const byPublicId = /^[LF]\d{3,}$/i.test(idOrPublicId)
  return db.item.findFirst({
    where: byPublicId ? { publicId: idOrPublicId.toUpperCase() } : { id: idOrPublicId },
    select: itemDetailSelect,
  })
}
```

Regex `/^[LF]\d{3,}$/i` đọc là: bắt đầu bằng chữ `L` hoặc `F`, theo sau là ít nhất ba chữ số, rồi hết chuỗi. Cờ `i` cho phép chữ thường, nên `f014` cũng khớp. Nếu khớp thì tra theo `publicId` sau khi viết hoa; nếu không khớp thì coi chuỗi là cuid và tra theo `id`.

Hai chi tiết đáng chú ý ở đây. Thứ nhất, `{3,}` chứ không phải `{3}` — mã có thể dài ra thành `F1024` khi trường dùng lâu, và một regex khoá cứng ba số sẽ âm thầm hỏng vào đúng tin thứ một nghìn. Thứ hai, `.toUpperCase()` là bắt buộc vì cột `publicId` trong database lưu chữ hoa; thiếu nó thì `f014` khớp regex, đi vào nhánh `publicId`, và không tìm thấy gì. Một lỗi rất khó chịu vì nó chỉ xuất hiện khi ai đó gõ tay URL bằng chữ thường.

Cả hàm chọn `findFirst` chứ không phải `findUnique`. Lý do: `findUnique` chỉ nhận đúng một field có `@unique`, còn ở đây `where` được dựng động và có thể là `id` hoặc `publicId` tuỳ nhánh. `findFirst` linh hoạt hơn và ở đây không đắt hơn, vì cả hai cột đều có index.

Trong component, kết quả `null` được xử lý bằng một dòng:

```tsx
// src/app/(app)/tin/[id]/page.tsx
  const item = await getItem(id)
  if (!item) notFound()
```

`notFound()` là một hàm của `next/navigation` làm hai việc cùng lúc: dừng render component ngay tại đó, và bảo Next.js trả về HTTP 404 kèm nội dung của `app/not-found.tsx`. Trang 404 ấy bạn đã dựng ở Chương 28 — nó có ba lối ra và một dòng nhắc rằng người dùng có thể đang tìm một mã tin dạng `L001`. Dòng nhắc đó không phải trang trí: nguyên nhân phổ biến nhất khiến người ta rơi vào 404 ở LostLink là gõ nhầm mã, và trang 404 nói đúng thứ họ cần nghe.

TypeScript hiểu `notFound()` trả về `never`, nghĩa là code sau nó không bao giờ chạy. Nhờ vậy mọi dòng phía dưới coi `item` là `ItemDetail` chứ không phải `ItemDetail | null`, và bạn không phải viết `item?.title` ở bốn chục chỗ. Một hàm vừa lo hành vi runtime vừa lo type — hiếm gặp và rất tiện.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal ở thư mục `lostlink-school/`, chạy `npm run dev`, rồi thử bốn URL trong trình duyệt: `/tin/F001`, `/tin/f001`, `/tin/F999` và `/tin/khong-ton-tai`. Hai URL đầu phải ra cùng một trang, hai URL sau phải ra trang 404 của Chương 28. Nếu `/tin/f001` ra 404 còn `/tin/F001` thì không, bạn đã xoá mất `.toUpperCase()` trong `getItem`. Tiếp theo, mở tab Network của DevTools, bấm vào request đầu tiên của trang và xem tab Response — đó là HTML thô mà server gửi xuống, và mục 32.4 sẽ bảo bạn tìm gì trong đó.

---

## 32.4 Che và chặn là hai chuyện khác nhau

Đây là mục quan trọng nhất chương về mặt nguyên tắc, và nó bắt đầu bằng một cách làm sai mà rất nhiều dự án thật đang dùng.

Cách sai trông như thế này, và tôi viết nó ra để bạn nhận diện được khi gặp:

```tsx
// KHÔNG dùng cách này. Viết ra để đối chiếu.
'use client'

export function ContactBox({ phone, canSee }: { phone: string; canSee: boolean }) {
  return (
    <p className={canSee ? '' : 'blur-sm select-none'}>
      {phone}
    </p>
  )
}
```

Trên màn hình, đoạn đó cho ra đúng cái người ta muốn: số điện thoại bị làm mờ với người không có quyền. Nhưng `phone` đã được truyền xuống trình duyệt như một prop. Nó nằm trong bundle JavaScript, nằm trong payload mà React dùng để dựng lại cây, và nằm trong HTML nếu component được render sẵn ở server.

Muốn đọc nó, người dùng không cần biết lập trình. Ba cách, cách nào cũng mất chưa tới mười giây: nhấn `Ctrl+U` để xem mã nguồn trang rồi `Ctrl+F` tìm chữ số; mở DevTools, chọn phần tử, xoá class `blur-sm` khỏi ô Styles; hoặc chỉ cần bôi đen dòng đó rồi dán vào ô ghi chú (`select-none` chỉ chặn chuột, không chặn `Ctrl+A`).

Ba biến thể khác của cùng một sai lầm: `display: none` trong CSS, `hidden` trên thẻ HTML, và `{canSee && <span>{phone}</span>}` trong JSX của một Client Component. Cả ba đều là "ẩn ở phía người xem", và cả ba đều là tờ giấy A4 dán lên bảng lớp.

Nguyên tắc thì gọn: **dữ liệu người dùng không được phép thấy thì không được rời khỏi server.** Không phải "gửi xuống rồi ẩn". Không phải "gửi xuống rồi làm mờ". Không gửi.

Trang chi tiết của LostLink làm đúng như vậy, và đây là toàn bộ chỗ hiển thị số điện thoại:

```tsx
// src/app/(app)/tin/[id]/page.tsx
              {item.contactPhone && (
                <p className="flex items-center gap-2 text-[var(--fg-muted)]">
                  <Phone className="size-3.5 shrink-0" />
                  {canSeeContact ? (
                    <a href={`tel:${item.contactPhone}`} className="hover:underline">
                      {item.contactPhone}
                    </a>
                  ) : (
                    <span className="font-mono">{maskPhone(item.contactPhone)}</span>
                  )}
                </p>
              )}
```

Chỗ này nằm trong `page.tsx`, và `page.tsx` là Server Component. Toán tử ba ngôi chạy ở server. Khi `canSeeContact` là `false`, nhánh đầu không bao giờ được đánh giá, và chuỗi `item.contactPhone` không bao giờ được ghi vào HTML. Thứ đi xuống trình duyệt là kết quả của `maskPhone(...)` — chuỗi `0912***678` — và không có gì để nhấc lên cả.

> **DỪNG LẠI VÀ THỬ.** Mở `/tin/F001` bằng một tài khoản học sinh không liên quan tới tin đó. Bấm `Ctrl+U` để xem mã nguồn trang (không phải DevTools — `Ctrl+U` cho bạn đúng chuỗi HTML server gửi xuống). Bấm `Ctrl+F` và tìm bốn chữ số cuối của số điện thoại thật trong database. Bạn phải không tìm thấy gì. Bây giờ tìm chuỗi `***` — bạn sẽ thấy đúng một kết quả. Đó là bằng chứng, và nó là loại bằng chứng duy nhất đáng tin trong chuyện này: không phải "tôi nhìn màn hình thấy nó bị che", mà "tôi đọc hết những gì server gửi và không có số nào ở đó".

Một hệ quả đáng nói của cách làm này: khi `canSeeContact` là `true`, số điện thoại được bọc trong `<a href={`tel:...`}>`. Trên điện thoại, chạm vào nó là mở luôn ứng dụng gọi với số đã điền sẵn. Đó là chi tiết nhỏ nhưng đúng ngữ cảnh — hai người vừa xác nhận ghép nối với nhau đang cần gọi cho nhau ngay, không cần chép tay mười chữ số.

---

## 32.5 Lỗi thật: IDOR ở `canSeeContact`

Đây là câu chuyện quan trọng nhất của chương, và nó là một lỗi thật đã tồn tại trong dự án này.

Câu hỏi cần trả lời: *ai được xem số điện thoại đầy đủ?* Ba câu trả lời đúng đã có từ đầu — chính người đăng tin, giám thị trở lên, và người ở phía bên kia của một cặp ghép nối đã xác nhận. Bản đầu tiên cài đặt điều kiện thứ ba như sau:

```tsx
// BẢN CŨ — CÓ LỖI IDOR. Không chép vào dự án.
const hasConfirmedMatch =
  (await db.matchCandidate.count({
    where: {
      status: 'CONFIRMED',
      OR: [{ lostItemId: item.id }, { foundItemId: item.id }],
    },
  })) > 0

const canSeeContact = Boolean(isOwner || isStaff || (user && hasConfirmedMatch))
```

Đọc câu truy vấn đó ra tiếng Việt: "tin này có tham gia một cặp ghép nối nào đã được xác nhận không?" Nếu có, và nếu người đang xem đã đăng nhập, thì mở số điện thoại.

Nhìn thoáng qua thì hợp lý. Ghép nối đã xác nhận nghĩa là hai bên đã tìm thấy nhau, nghĩa là đến lúc trao đổi liên lạc.

Nhưng đọc lại thật kỹ điều kiện: **nó không hỏi người đang xem là ai.** Nó chỉ hỏi về trạng thái của cái tin. Nghĩa là ngay khi Hà và Minh xác nhận với nhau về cái ví `F014`, thì *mọi tài khoản đã đăng nhập trong toàn trường* mở `/tin/F014` đều thấy số điện thoại đầy đủ của Hà. Bảy trăm học sinh. Người vừa vào trường hôm qua. Tài khoản của một người đã ra trường mà chưa bị khoá.

Tệ hơn nữa: điều kiện đó vô tình biến việc hoàn tất một giao dịch thành *nguyên nhân* rò rỉ. Hệ thống càng chạy tốt, càng nhiều cặp được xác nhận, thì càng nhiều số điện thoại bị mở ra cho người lạ.

### IDOR là gì

Lỗi này có tên riêng: **IDOR (Insecure Direct Object Reference)** — tham chiếu trực tiếp tới một đối tượng mà không kiểm quyền. Tên nghe rất kỹ thuật, nhưng ý thì đơn giản.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Trường có một dãy tủ đựng đồ ngoài hành lang, mỗi tủ có một số. Quy định của trường là "tủ nào đã có người đăng ký thì mở được". Nghe hợp lý cho tới khi bạn đọc kỹ: quy định nói *tủ* đã có người đăng ký, không nói *bạn* là người đăng ký nó. Nghĩa là hễ tủ số 12 có chủ, thì bất kỳ ai đi ngang cũng mở được tủ số 12, chính vì nó có chủ. Bác bảo vệ kiểm tra đúng thứ mình được dặn kiểm tra, và câu dặn thì thiếu mất một nửa: *bạn có phải chủ của nó không*. IDOR là loại lỗi đó — hệ thống kiểm tra tình trạng của món đồ mà quên hỏi người đang đứng trước nó là ai.

Ba đặc điểm khiến IDOR nguy hiểm hơn vẻ ngoài của nó.

**Thứ nhất, nó không có triệu chứng.** Không có exception, không có dòng log đỏ, không có test nào tự nhiên thất bại. Trang hiện ra bình thường và mọi thứ trông như đang chạy đúng. Cách duy nhất phát hiện là ai đó ngồi đọc lại điều kiện và tự hỏi "điều kiện này đang kiểm cái gì".

**Thứ hai, nó thường nằm trong code trông rất hợp lý.** Không ai viết `if (true) showPhone()`. Người ta viết một câu truy vấn nghe rất có lý, và nó thiếu đúng một mệnh đề.

**Thứ ba, nó là lỗi phổ biến nhất trong nhóm lỗi phân quyền.** Nguyên nhân gần như luôn là cùng một kiểu nhầm lẫn: lẫn giữa *"thứ này ở trạng thái nào"* và *"bạn có quan hệ gì với thứ này"*. Câu thứ nhất nói về đối tượng; câu thứ hai nói về quan hệ giữa đối tượng và người đang yêu cầu. Phân quyền luôn là câu thứ hai.

### Bản đã sửa

```tsx
// src/app/(app)/tin/[id]/page.tsx
  /**
   * Ai được xem thông tin liên hệ đầy đủ:
   *   - chính người đăng tin
   *   - giám thị trở lên
   *   - người đăng tin ở PHÍA BÊN KIA của một cặp ghép nối đã xác nhận
   *
   * Chú ý điều kiện thứ ba. Bản đầu tiên chỉ kiểm "tin này có cặp nào
   * CONFIRMED không", nghĩa là mọi người đã đăng nhập đều thấy số điện thoại
   * đầy đủ ngay khi hai người khác xác nhận với nhau. Đây là một lỗi IDOR
   * (Insecure Direct Object Reference) — truy cập dữ liệu không thuộc về mình
   * chỉ vì hệ thống quên hỏi "bạn có liên quan không".
   */
  const isMatchedParty = user
    ? (await db.matchCandidate.count({
        where: {
          status: 'CONFIRMED',
          OR: [
            { lostItemId: item.id, foundItem: { reporterId: user.id } },
            { foundItemId: item.id, lostItem: { reporterId: user.id } },
          ],
        },
      })) > 0
    : false

  const canSeeContact = Boolean(isOwner || isStaff || isMatchedParty)
```

Khác biệt nằm trong mảng `OR`, và nó chỉ dài thêm vài chữ. So từng nhánh:

| | Bản cũ | Bản mới |
|---|---|---|
| Nhánh 1 | `{ lostItemId: item.id }` | `{ lostItemId: item.id, foundItem: { reporterId: user.id } }` |
| Nhánh 2 | `{ foundItemId: item.id }` | `{ foundItemId: item.id, lastItem thay bằng lostItem: { reporterId: user.id } }` |

Mỗi nhánh bây giờ có hai mệnh đề thay vì một, và chúng nối bằng `AND` ngầm (Prisma coi nhiều khoá trong cùng một object là `AND`). Đọc nhánh thứ nhất ra tiếng Việt: "có một cặp CONFIRMED mà tin này đứng ở vai *tin báo mất*, **và** tin ở vai *tin nhặt được* là do chính bạn đăng". Nhánh thứ hai đối xứng: tin này ở vai tin nhặt được, và tin ở vai tin báo mất là của bạn.

Vì sao phải hai nhánh? Vì `/tin/F014` có thể là tin nhặt được (như trong câu chuyện đầu chương), nhưng cùng một component cũng phục vụ `/tin/L020` là tin báo mất. Một cặp ghép nối luôn có một tin ở mỗi vai, và tin đang mở có thể ở vai nào cũng được. Thiếu một nhánh thì một nửa số trường hợp bị từ chối oan — và đó là loại lỗi mà người dùng báo cáo bằng câu "sao bạn tao thấy số của tao mà tao không thấy số của nó".

Cú pháp `foundItem: { reporterId: user.id }` là **lọc theo quan hệ** của Prisma: nó nói "đi theo quan hệ `foundItem` sang bảng `items`, và ở đó `reporterId` phải bằng giá trị này". Prisma dịch nó thành một `JOIN` với điều kiện, chứ không phải hai truy vấn.

Cả biểu thức nằm trong `user ? ... : false`. Người chưa đăng nhập không có `user.id` nào để so, nên toàn bộ điều kiện thứ ba tắt hẳn và không có truy vấn nào chạy. Đây cũng là một chi tiết đúng về mặt hiệu năng: người chưa đăng nhập là nhóm truy cập đông nhất, và họ không tốn thêm một truy vấn nào.

Dòng cuối, `Boolean(isOwner || isStaff || isMatchedParty)`, gom ba đường vào một biến. Từ đây trở xuống, phần render chỉ đọc `canSeeContact` và không cần biết vì sao. Đó là cách đúng để tổ chức: **quyết định phân quyền tập trung ở một chỗ, phần hiển thị chỉ đọc kết quả.** Nếu ba điều kiện đó rải rác trong JSX ở bốn chỗ khác nhau, thì lần thêm điều kiện thứ tư bạn sẽ sửa được ba chỗ và quên một.

> **CHẾ ĐỘ HỎNG.** Nghi có IDOR trong một đoạn code phân quyền? Làm bốn bước, theo thứ tự. Một, đọc câu truy vấn ra tiếng Việt và nghe xem nó có nhắc tới người đang xem không — nếu mọi mệnh đề đều nói về đối tượng thì gần như chắc chắn có lỗi. Hai, tự hỏi "một người lạ hoàn toàn, đã đăng nhập, mở URL này thì thấy gì" và trả lời bằng cách *thử thật* với một tài khoản test. Ba, tìm mọi lời gọi `count`, `findFirst`, `findMany` trong file phân quyền và kiểm xem `where` có chứa `userId`, `reporterId`, hay một field danh tính nào không. Bốn, viết một test end-to-end đăng nhập bằng tài khoản thứ ba rồi khẳng định trang không chứa chuỗi nhạy cảm — test đó là thứ duy nhất chặn lỗi quay lại sau này.

> **TỪ HỆ THỐNG THẬT.** Lỗi này là mục số 2 trong danh sách mười lỗi thật của dự án, và nó được tìm ra trong một lượt đọc lại code chứ không phải bởi một công cụ. Không có linter nào bắt được nó, vì về mặt cú pháp thì cả hai bản đều đúng hoàn hảo; khác biệt nằm ở *ý nghĩa* của điều kiện. Đó là lý do khối comment mười một dòng ngay trên đoạn code hiện tại đáng giá hơn vẻ ngoài của nó: nó ghi lại một bài học mà cú pháp không ghi lại được, và nó đứng đó để chặn người tiếp theo "dọn dẹp" điều kiện cho gọn.

---

## 32.6 `maskPhone` và `maskEmail`: che bao nhiêu là vừa

Khi đã quyết định không cho xem đầy đủ, câu hỏi tiếp theo là hiện gì thay vào đó. Ba lựa chọn: không hiện gì, hiện chuỗi `***`, hoặc hiện một phần.

Dự án chọn cách thứ ba:

```ts
// src/lib/format.ts
/** Che số điện thoại khi hiển thị công khai: "0912345678" -> "0912***678". */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7) return '***'
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`
}

/** Che email: "duc.tran@gmail.com" -> "du***@gmail.com". */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return ''
  const [local, domain] = email.split('@')
  if (!domain || !local) return '***'
  return `${local.slice(0, 2)}***@${domain}`
}
```

**Vì sao hiện một phần chứ không giấu hẳn.** Bốn số đầu và ba số cuối của một số điện thoại đủ để chính chủ nhận ra số của mình, và đủ để một người đang chờ cuộc gọi đối chiếu với số vừa gọi tới. Nhưng chúng không đủ để gọi. Người ngoài nhìn `0912***678` không biết ba chữ số ở giữa, và mười nghìn khả năng thì không ai thử.

Với email thì lý do còn rõ hơn: `du***@gmail.com` giữ nguyên tên miền, nên Minh nhìn thấy ngay là người kia dùng Gmail chứ không phải mail của trường. Thông tin đó vô hại và đôi khi có ích.

**`phone.replace(/\D/g, '')` chuẩn hoá trước khi cắt.** `\D` là mọi ký tự *không phải* chữ số, và `g` là thay tất cả. Người dùng gõ `0912 345 678` hay `+84 912 345 678` hay `0912-345-678` đều cho ra cùng một chuỗi số. Không có bước này, `slice(0, 4)` của chuỗi `0912 345 678` cho ra `0912` (may mắn đúng) nhưng của `+84 912...` cho ra `+84 ` (sai hẳn), và bạn có hai kiểu hiển thị khác nhau cho hai người dùng chỉ vì họ gõ khác nhau.

**`if (digits.length < 7) return '***'` là chốt chặn.** Một chuỗi năm chữ số mà đem `slice(0, 4)` cộng `slice(-3)` sẽ cho ra bảy ký tự từ một chuỗi năm ký tự — hai chữ số bị lặp lại, và tệ hơn, phần "che" nhỏ hơn phần lộ. Với chuỗi quá ngắn thì cách duy nhất an toàn là không lộ gì.

**Cả hai hàm trả về chuỗi rỗng cho `null` và `undefined`, không trả về `'***'`.** Khác biệt có ý nghĩa: chuỗi rỗng nghĩa là "không có dữ liệu", còn `'***'` nghĩa là "có dữ liệu nhưng bạn không được xem". Ở giao diện, `item.contactPhone && (...)` bên ngoài đã lọc trường hợp không có số, nên hàm gần như không bao giờ gặp `null`. Nhưng hai hàm này còn được dùng ở khu admin và trong email thông báo, và ở đó phân biệt trên là thật.

Và giao diện nói thẳng ra chuyện gì đang xảy ra, thay vì để người dùng đoán:

```tsx
// src/app/(app)/tin/[id]/page.tsx
            {!canSeeContact && (item.contactPhone || item.contactEmail) && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
                Số điện thoại được che bớt để tránh bị làm phiền. Nó hiện đầy đủ khi hai bên đã xác
                nhận ghép nối, hoặc khi giám thị mở tin này.
              </p>
            )}
```

Hai câu này làm ba việc. Chúng nói *vì sao* bị che — để tránh làm phiền, không phải vì hệ thống nghi ngờ bạn. Chúng nói *khi nào* sẽ mở — để người dùng biết đường đi tiếp thay vì bỏ cuộc. Và chúng chỉ hiện khi thật sự có gì đó bị che, nhờ điều kiện `(item.contactPhone || item.contactEmail)`; một dòng giải thích về thứ không tồn tại là dòng gây bối rối.

---

## 32.7 `MatchList`: một hệ thống chấm điểm phải giải thích được

Phần giữa trang là danh sách gợi ý ghép nối. Comment đầu file nói ra nguyên tắc, và nguyên tắc đó áp cho mọi hệ thống chấm điểm chứ không riêng cái này:

```tsx
// src/components/item/match-list.tsx
'use client'

/**
 * src/components/item/match-list.tsx — danh sách gợi ý ghép nối của một tin.
 *
 * Điểm thiết kế quan trọng: hệ thống **giải thích được** vì sao nó gợi ý.
 * Người dùng bấm "Vì sao?" và thấy đúng sáu thành phần điểm cùng lý do bằng
 * tiếng Việt. Một hệ thống chấm điểm mà không giải thích được thì người dùng
 * hoặc tin mù quáng, hoặc không tin gì cả — cả hai đều tệ.
 */
```

Câu cuối đáng đọc chậm. Hai kiểu phản ứng nó nêu ra đều là hỏng, và hỏng theo hai hướng ngược nhau.

**Tin mù quáng.** Hệ thống hiện "88%", người dùng bấm xác nhận, và món đồ được trao cho người sai. Điểm 88% không phải lời hứa; nó là kết quả của một phép cộng có trọng số dựa trên từ khoá trùng nhau. Hai cái bình giữ nhiệt xanh cùng hãng mua ở cùng cửa hàng sẽ được 88% dù chúng là hai vật khác nhau. Người dùng cần biết điểm đó đến từ đâu để tự quyết định phần mà máy không quyết được.

**Không tin gì cả.** Hệ thống hiện "88%" mà không nói gì thêm, người dùng nghĩ "máy đoán bừa", bỏ qua gợi ý, rồi tự đi lướt hai trăm tin bằng tay. Toàn bộ giá trị của bộ ghép nối biến mất, và họ đúng khi không tin — một con số không giải thích được thì không có lý do gì để tin.

Đoạn mở đầu của danh sách nói thẳng ranh giới đó:

```tsx
// src/components/item/match-list.tsx
      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
        Đây là gợi ý của máy, không phải kết luận. Mở từng tin ra xem ảnh và mô tả, rồi xác nhận nếu
        đúng. Nếu không phải, bấm &ldquo;Không phải&rdquo; để hệ thống không hỏi lại.
      </p>
```

*Gợi ý của máy, không phải kết luận.* Sáu chữ, và chúng đặt lại đúng vai trò của hai bên: máy thu hẹp từ hai trăm tin xuống ba tin, con người quyết định trong ba tin đó.

### Ba tầng giải thích

Giao diện giải thích điểm số ở ba mức độ chi tiết tăng dần, và người dùng tự chọn mức nào.

**Tầng một — một nhãn bằng tiếng Việt.** Con số 88 vô nghĩa với người chưa từng thấy thang điểm này. Nhãn thì có nghĩa ngay:

```ts
// src/server/matching/score.ts
export function scoreLabel(score: number): { label: string; tone: 'high' | 'medium' | 'low' } {
  if (score >= 0.75) return { label: 'Rất có thể là món này', tone: 'high' }
  if (score >= 0.55) return { label: 'Khá giống', tone: 'medium' }
  return { label: 'Có vài điểm trùng', tone: 'low' }
}
```

Ba mức, ba câu tiếng Việt, ba màu. Chú ý cách viết ba câu đó: không câu nào khẳng định. "Rất có thể", "khá giống", "có vài điểm trùng" — chúng mô tả mức độ tự tin của máy chứ không thay người dùng kết luận. Hàm trả về cả `tone` để giao diện chọn màu từ cùng một nguồn, thay vì mỗi chỗ tự viết một ngưỡng riêng rồi lệch nhau.

**Tầng hai — ba câu tóm tắt trên thẻ.**

```tsx
// src/components/item/match-list.tsx
          {match.breakdown.highlights && match.breakdown.highlights.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {match.breakdown.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="rounded-md bg-[var(--card-hover)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)]"
                >
                  {highlight}
                </li>
              ))}
            </ul>
          )}
```

`highlights` là ba câu ngắn do engine sinh ra lúc chấm điểm, hiện luôn trên thẻ mà không cần bấm gì. Người dùng lướt qua ba thẻ gợi ý và thấy ngay cái nào trùng vì lý do gì.

**Tầng ba — bảng sáu thành phần, mở ra khi bấm.**

```tsx
// src/components/item/match-list.tsx
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
          aria-expanded={expanded}
        >
          Vì sao hệ thống nghĩ hai tin này khớp nhau?
          <ChevronDown className={cn('size-3.5 transition-transform', expanded && 'rotate-180')} />
        </button>
```

Nhãn của nút là một câu hỏi đầy đủ, không phải chữ "Chi tiết". Người dùng biết chính xác mình sắp thấy gì. `aria-expanded={expanded}` nói cho screen reader biết trạng thái đóng mở — nút bấm mà không có thuộc tính này thì người dùng bàn phím không biết có gì vừa mở ra.

Nội dung bên trong:

```tsx
// src/components/item/match-list.tsx
            <div className="space-y-2.5 bg-[var(--bg-sunken)]/40 p-4">
              {(match.breakdown.components ?? []).map((component) => (
                <div key={component.key} className="flex items-center gap-3">
                  <span
                    className={cn(
                      'w-40 shrink-0 text-xs',
                      component.applicable
                        ? 'text-[var(--fg-muted)]'
                        : 'text-[var(--fg-subtle)] line-through',
                    )}
                  >
                    {MATCH_WEIGHT_LABELS[component.key]}
                  </span>
                  <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        component.applicable
                          ? 'from-brand-500 to-aqua-400 bg-gradient-to-r'
                          : 'bg-[var(--border-strong)]',
                      )}
                      style={{ width: `${component.raw * 100}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 font-mono text-[11px] text-[var(--fg-subtle)] tabular-nums">
                    {component.applicable ? component.raw.toFixed(2) : '—'}
                  </span>
                  <span className="min-w-0 flex-1 text-[11px] leading-snug text-[var(--fg-subtle)]">
                    {component.reason}
                  </span>
                </div>
              ))}
              <p className="border-t border-[var(--border)] pt-2.5 text-[11px] leading-relaxed text-[var(--fg-subtle)]">
                Điểm cuối là tổng có trọng số của các thành phần chấm được. Thành phần bị gạch không
                đủ dữ liệu để chấm, nên trọng số của nó được chia lại cho những thành phần còn lại
                thay vì tính là 0.
              </p>
            </div>
```

Mỗi dòng có bốn cột: tên thành phần, thanh tỉ lệ, con số, và **một câu lý do bằng tiếng Việt**. Cột cuối là cột quan trọng nhất, và nó đến từ engine chứ không phải từ giao diện — `component.reason` được `scoreMatch` sinh ra ngay lúc chấm và lưu xuống database cùng điểm số. Nghĩa là lý do bạn đọc hôm nay đúng với thuật toán *lúc chấm*, không phải với thuật toán hiện tại. Nếu ai đó đổi trọng số vào tuần sau, những gợi ý cũ vẫn giải thích được bằng logic đã sinh ra chúng.

`MATCH_WEIGHT_LABELS` là bảng dịch từ khoá kỹ thuật sang tiếng Việt:

```ts
// src/config/site.ts
export const MATCH_WEIGHT_LABELS: Record<keyof typeof MATCH_WEIGHTS, string> = {
  category: 'Cùng loại đồ',
  color: 'Cùng màu',
  keyword: 'Mô tả trùng từ khoá',
  location: 'Vị trí gần nhau',
  time: 'Thời gian hợp lý',
  brand: 'Cùng hãng, cùng model',
}
```

Type `Record<keyof typeof MATCH_WEIGHTS, string>` là chi tiết đáng học. Nó ép bảng nhãn phải có đúng những khoá mà bảng trọng số có — không thừa, không thiếu. Thêm một thành phần điểm mới vào `MATCH_WEIGHTS` mà quên thêm nhãn thì TypeScript báo lỗi ngay lúc gõ. Không có ràng buộc này, giao diện sẽ hiện `undefined` ở cột tên cho thành phần mới, và không ai phát hiện cho tới khi có người dùng bấm mở bảng.

**Thành phần bị gạch, và đoạn giải thích cuối bảng.** Đây là chỗ mà mục 29.8 mới chạm tới và ở đây được nói đủ. Khi cả hai bên đều không ghi hãng, thành phần `brand` không có dữ liệu để chấm. Giao diện gạch ngang tên nó, tô thanh màu xám, và hiện dấu gạch thay cho con số. Rồi đoạn chữ cuối bảng nói ra luật: trọng số của thành phần bị gạch được **chia lại** cho những thành phần còn lại, không tính là 0 điểm.

Ba tín hiệu thị giác cho cùng một thông tin — gạch ngang, màu xám, dấu gạch thay số — là cố ý. Người mù màu không phân biệt được xám với gradient, nên chỉ dùng màu là không đủ. Cùng nguyên tắc accessibility mà Chương 26 đã dựng cho `Badge`.

---

## 32.8 `ScoreRing`: vẽ vòng tròn tiến trình bằng SVG

Con số điểm được hiện trong một vòng tròn có phần cung tô màu theo tỉ lệ. Thư viện biểu đồ làm được, nhưng thêm cả một thư viện cho một hình tròn là không đáng.

```tsx
// src/components/item/match-list.tsx
/** Vòng tròn tiến trình hiển thị điểm khớp. Vẽ bằng SVG, không cần thư viện. */
function ScoreRing({ score }: { score: number }) {
  const radius = 24
  const circumference = 2 * Math.PI * radius
  const tone = score >= 0.75 ? '#34d399' : score >= 0.55 ? '#fbbf24' : '#94a3b8'

  return (
    <div className="relative size-16">
      <svg viewBox="0 0 60 60" className="size-full -rotate-90">
        <circle cx="30" cy="30" r={radius} fill="none" stroke="var(--border)" strokeWidth="5" />
        <motion.circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - score) }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold tabular-nums">
        {Math.round(score * 100)}
        <span className="text-[10px]">%</span>
      </span>
    </div>
  )
}
```

Kỹ thuật này dựa trên hai thuộc tính SVG mà tên gọi không gợi ra công dụng thật của chúng.

**`strokeDasharray` định nghĩa một mẫu nét đứt.** Đặt giá trị `10` nghĩa là "vẽ 10 đơn vị, nghỉ 10 đơn vị, lặp lại". Ở đây giá trị được đặt bằng đúng **chu vi** của hình tròn, tức `2πr`. Nghĩa là mẫu nét đứt có một đoạn vẽ dài bằng cả đường tròn và một đoạn nghỉ cũng dài bằng cả đường tròn. Kết quả: chỉ có đúng một nét vẽ liền, và nó phủ trọn vòng.

**`strokeDashoffset` dịch điểm bắt đầu của mẫu đó.** Đặt bằng 0 thì nét vẽ bắt đầu ngay từ điểm gốc và phủ 100% vòng tròn. Đặt bằng cả chu vi thì nét vẽ bị đẩy hết ra ngoài và bạn thấy 0%. Đặt bằng `circumference * (1 - score)` thì phần hiện ra đúng bằng `score`. Với `score = 0.88`, offset bằng 12% chu vi, và 88% vòng tròn được tô.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một sợi dây thừng dài đúng bằng chu vi cái vòng, quấn quanh vòng đó. Bạn cầm một đầu dây rồi kéo dần ra khỏi vòng. Kéo 12% chiều dài ra thì còn 88% dây nằm trên vòng. `strokeDashoffset` chính là số phân dây bạn đã kéo ra, và cái mắt thấy là phần dây còn lại.

**`className="-rotate-90"` trên thẻ `<svg>`.** SVG bắt đầu vẽ đường tròn từ điểm ba giờ, tức mép phải. Người ta quen đọc tiến trình từ mười hai giờ. Xoay cả thẻ 90 độ ngược chiều kim đồng hồ đưa điểm bắt đầu lên đỉnh. Một class, và không cần tính lại toạ độ nào.

**Hai thẻ `<circle>` chồng nhau.** Cái thứ nhất là vòng nền màu `var(--border)`, luôn phủ trọn. Cái thứ hai là vòng tiến trình. Không có vòng nền, phần chưa đạt điểm là khoảng trống và mắt khó ước lượng tỉ lệ.

**`strokeLinecap="round"`** bo tròn hai đầu nét vẽ. Chi tiết thẩm mỹ thuần tuý, nhưng nó khớp với ngôn ngữ bo tròn của cả sản phẩm mà Chương 25 đã chốt.

**`motion.circle` với `initial` và `animate`.** Vòng tròn chạy từ 0 tới điểm thật trong 1,1 giây. Đây là hiệu ứng thuộc nhóm "trang trí" theo bốn câu hỏi ở Chương 27, nhưng nó được cho phép vì nó cũng làm một việc thật: nó kéo mắt về con số, và chuyển động từ 0 lên cho người xem cảm nhận được độ lớn tương đối thay vì chỉ đọc một con số tĩnh.

**Con số ở giữa là HTML thật, không phải `<text>` trong SVG.** Thẻ `<span>` được đặt chồng lên bằng `absolute inset-0`. Chọn như vậy vì text trong SVG khó căn giữa, không thừa hưởng font của trang, và không dùng được `tabular-nums` — class làm mọi chữ số rộng bằng nhau, đã nói ở Chương 27. Chia việc: SVG vẽ hình, HTML lo chữ.

**`viewBox="0 0 60 60"` và bán kính 24.** Vòng tròn tâm ở `(30, 30)` với bán kính 24 để lại 6 đơn vị lề mỗi bên, vừa đủ cho `strokeWidth="5"` không bị cắt ở mép. `viewBox` là hệ toạ độ nội bộ; kích thước thật do class `size-16` quyết định. Nhờ vậy đổi kích thước hiển thị không phải tính lại một con số nào bên trong.

---

## 32.9 `ClaimDialog`: vì sao không tự viết dialog

Nút "Đây là đồ của tôi" mở một hộp thoại. Viết một hộp thoại nghe rất dễ: một `<div>` phủ nền đen, một `<div>` ở giữa, một `useState` để đóng mở. Ba mươi dòng.

Ba mươi dòng đó thiếu ít nhất sáu thứ, và mỗi thứ là một người dùng bị bỏ lại.

**Bẫy focus.** Khi dialog mở, phím Tab phải chỉ đi vòng trong dialog. Không có bẫy focus, Tab đi ra ngoài và người dùng bàn phím thấy con trỏ biến mất vào một trang họ không nhìn thấy — vì dialog đang che. Họ gõ, nhưng không biết mình đang gõ vào đâu.

**Phím Escape.** Người dùng bàn phím trông đợi Escape đóng dialog. Đó là quy ước ba mươi năm tuổi của mọi hệ điều hành.

**Trả focus về đúng chỗ.** Khi dialog đóng, focus phải quay về đúng cái nút đã mở nó. Không có bước này, focus rơi về đầu trang và người dùng phải Tab lại từ đầu.

**Khoá cuộn nền.** Dialog mở mà cuộn chuột thì trang phía sau cuộn, và nội dung dialog đứng im trên một nền đang trôi.

**Thông báo cho screen reader.** Dialog phải mang `role="dialog"` và `aria-modal="true"`, phải có `aria-labelledby` trỏ tới tiêu đề và `aria-describedby` trỏ tới mô tả. Thiếu, thì người dùng screen reader không được báo rằng có gì vừa mở ra.

**Chặn tương tác với nền.** Nội dung phía sau phải được đánh dấu `inert` hoặc `aria-hidden`, không thì screen reader vẫn đọc xuyên qua và người dùng nghe hai màn hình lẫn nhau.

Sáu thứ đó là lý do dự án dùng Radix:

```tsx
// src/components/item/claim-dialog.tsx
'use client'

import { useActionState, useState } from 'react'
import { Dialog } from 'radix-ui'
import { AnimatePresence, motion } from 'motion/react'
```

Radix là thư viện **không có style** — nó cung cấp hành vi và accessibility, còn hình dáng thì bạn tự viết bằng Tailwind. Đó chính là lý do nó hợp với một dự án đã có design system riêng: bạn nhận sáu thứ ở trên miễn phí mà không phải chấp nhận vẻ ngoài của thư viện.

```tsx
// src/components/item/claim-dialog.tsx
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="from-brand-600 to-aqua-500 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
        >
          <HandHeart className="size-4.5" />
          Đây là đồ của tôi
        </button>
      </Dialog.Trigger>
```

**`asChild` là ý tưởng hay nhất của Radix.** Mặc định, `Dialog.Trigger` sẽ render ra một thẻ `<button>` của riêng nó, và nút của bạn nằm bên trong — thành ra một `<button>` lồng trong một `<button>`, là HTML không hợp lệ. `asChild` nói: đừng render thẻ nào cả, hãy gắn mọi thuộc tính và event handler của bạn vào phần tử con mà tôi đưa. Kết quả là đúng một thẻ `<button>` trong DOM, mang cả class của bạn lẫn hành vi của Radix. Cùng cơ chế đó được dùng lại ở `Dialog.Overlay`, `Dialog.Content` và `Dialog.Close` trong file này.

**`forceMount` và `AnimatePresence` phối hợp với nhau.**

```tsx
// src/components/item/claim-dialog.tsx
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-70 bg-black/65 backdrop-blur-sm"
              />
            </Dialog.Overlay>
```

Bình thường Radix tự gỡ dialog khỏi DOM khi `open` thành `false`, và gỡ ngay lập tức — không kịp chạy animation `exit`. `forceMount` bảo Radix: đừng tự gỡ, để tôi quyết định. Việc gỡ khi đó do `AnimatePresence` lo, và nó chỉ gỡ sau khi animation `exit` chạy xong. Đây là pattern chuẩn khi ghép Radix với một thư viện animation, và nó áp cho mọi component Radix có trạng thái đóng mở.

`Dialog.Portal` đưa nội dung dialog ra ngoài cây DOM của component, gắn thẳng vào `<body>`. Cần thiết vì nếu dialog nằm bên trong một khối có `overflow: hidden` hoặc có `z-index` thấp, nó sẽ bị cắt hoặc bị đè bởi thứ khác. Portal đưa nó lên tầng cao nhất.

**`Dialog.Title` và `Dialog.Description` không phải trang trí.**

```tsx
// src/components/item/claim-dialog.tsx
                    <Dialog.Title className="text-xl font-bold">Xác minh chủ sở hữu</Dialog.Title>
                    <Dialog.Description className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                      Trả lời vài câu để giám thị đối chiếu với món đồ đang giữ. Đây là bước bảo vệ
                      chính bạn: nếu ai đó nhận nhầm đồ của bạn, họ cũng phải qua đúng bước này.
                    </Dialog.Description>
```

Hai component này tự sinh `id` và tự nối vào `aria-labelledby` cùng `aria-describedby` của dialog. Dùng `<h2>` và `<p>` thường thì trông giống hệt nhưng mất hẳn phần liên kết đó, và Radix in ra một cảnh báo trong console để nhắc bạn. Nếu bạn không muốn tiêu đề hiện lên màn hình, vẫn phải có `Dialog.Title` và bọc nó bằng class `sr-only` — thứ chỉ screen reader đọc được.

Câu trong `Dialog.Description` cũng đáng đọc về mặt sản phẩm: *"Đây là bước bảo vệ chính bạn: nếu ai đó nhận nhầm đồ của bạn, họ cũng phải qua đúng bước này."* Một bước xác minh luôn gây khó chịu, và cách giảm khó chịu không phải là làm nó dễ hơn mà là giải thích nó phục vụ ai.

Ngay dưới đó là một hộp cảnh báo:

```tsx
// src/components/item/claim-dialog.tsx
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3">
                  <ShieldQuestion className="mt-0.5 size-4.5 shrink-0 text-amber-400" />
                  <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                    Trả lời sai sự thật để lấy đồ của người khác là hành vi gian dối. Mọi yêu cầu
                    đều được ghi lại kèm tên, lớp và thời gian.
                  </p>
                </div>
```

Câu thứ hai — "mọi yêu cầu đều được ghi lại kèm tên, lớp và thời gian" — là một câu đúng sự thật, vì `AuditLog` trong database thật sự ghi lại. Nó không doạ suông. Với một hệ thống dùng trong trường học, biết rằng hành vi của mình được ghi lại là thứ ngăn phần lớn ý định thử vận may, và nó rẻ hơn mọi biện pháp kỹ thuật.

---

## 32.10 Câu hỏi xác minh sinh từ dữ liệu, và cố ý tránh thứ đã công khai

Đây là phần logic khó nhất của cả luồng nhận đồ, và nó chỉ có hai mươi dòng.

Vấn đề: ai cũng bấm được nút "Đây là đồ của tôi". Thứ chặn kẻ gian không phải mật khẩu — kẻ gian có tài khoản thật của chính họ. Thứ chặn được là những câu hỏi mà chỉ chủ thật trả lời được.

```ts
// src/server/services/items.ts
/**
 * Câu hỏi xác minh khi có người nhận là chủ món đồ.
 *
 * Sinh từ chính dữ liệu của tin: hỏi những thứ chỉ chủ thật mới trả lời được,
 * và cố ý **không** hỏi những thứ đã hiện công khai trên trang.
 */
export function buildVerificationQuestions(item: {
  category: Category
  colorTag: ColorTag | null
  brand: string | null
  isSensitive: boolean
}): string[] {
  const questions = [
    'Mô tả một đặc điểm riêng của món đồ mà người khác nhìn qua sẽ không thấy (vết xước, hình dán, chữ viết bên trong…).',
    'Bạn mất món đồ này vào lúc nào và ở đâu?',
  ]

  if (!item.colorTag) questions.push('Món đồ có màu gì?')
  if (!item.brand && (item.category === 'CALCULATOR' || item.category === 'ELECTRONICS')) {
    questions.push('Món đồ thuộc hãng nào, model gì?')
  }
  if (item.category === 'BAG') questions.push('Trong cặp/túi có những gì?')
  if (item.category === 'WALLET' || item.category === 'CARD_ID') {
    questions.push('Trong ví/giấy tờ có tên ai, số thẻ mấy số cuối?')
  }
  if (item.category === 'BOTTLE') questions.push('Bình có nắp kiểu gì, còn nước bên trong không?')

  return questions
}
```

**Hai câu hỏi luôn có.** Câu đầu hỏi một đặc điểm mà người khác *nhìn qua sẽ không thấy*, và mấy chữ đó là toàn bộ điểm mấu chốt. Người nhặt được cái ví nhìn thấy màu nâu, thấy chất liệu da, thấy nó cũ hay mới. Họ không thấy vết xước ở mặt trong, không thấy tên viết bằng bút bi ở ngăn nhỏ, không thấy tấm ảnh chụp cùng bà nội. Câu hỏi được thiết kế để nhắm vào đúng phần không quan sát được từ bên ngoài. Câu thứ hai hỏi thời điểm và nơi mất — thông tin mà kẻ gian phải đoán, và đoán trật thì lộ ngay.

**Ba dấu hỏi trong `if (!item.colorTag)` và `if (!item.brand ...)`.** Đây là chỗ dạy được nhiều nhất trong cả hàm, và nó giữ đúng lời hứa ghi trong comment: *cố ý không hỏi những thứ đã hiện công khai trên trang.*

Nếu tin đã ghi rõ màu xanh, và trang chi tiết đang hiện một cái badge "Xanh dương" cho ai cũng đọc được, thì hỏi "món đồ có màu gì" là hỏi một câu mà kẻ gian chỉ cần cuộn lên đọc. Câu hỏi đó không lọc được ai; nó chỉ làm chủ thật mất thêm mười giây.

Nhưng nếu người nhặt được *không* điền màu — và họ hay không điền, vì form không bắt buộc — thì màu trở thành thông tin chỉ có ở món đồ thật, không có trên trang. Lúc đó câu hỏi mới có giá trị. Cùng logic áp cho hãng máy tính: hỏi hãng chỉ đáng khi tin không ghi hãng.

Nguyên tắc rút ra được, và nó áp cho mọi bài toán xác minh: **một câu hỏi xác minh chỉ có giá trị khi câu trả lời không nằm ở chỗ người hỏi vừa đọc.** Nghe hiển nhiên, nhưng đây là lỗi phổ biến nhất trong các hệ thống câu hỏi bảo mật thật ngoài đời — "trường cấp ba của bạn tên gì" là câu hỏi vô dụng với người có Facebook công khai.

**Bốn câu theo loại đồ.** Cặp thì hỏi bên trong có gì. Ví và giấy tờ thì hỏi tên và mấy số cuối của thẻ. Bình nước thì hỏi kiểu nắp và còn nước không. Mỗi câu nhắm vào thứ mà chỉ người sở hữu mới mô tả được, và mỗi câu gắn với đúng loại đồ nên chủ thật trả lời được ngay.

Kết quả được truyền thẳng vào dialog:

```tsx
// src/app/(app)/tin/[id]/page.tsx
                <ClaimDialog
                  itemId={item.id}
                  itemTitle={item.title}
                  questions={buildVerificationQuestions(item)}
                  disabled={isOwner}
                  disabledReason="Bạn là người đăng tin này nên không cần gửi yêu cầu nhận."
                />
```

Hàm được gọi ở server, và kết quả là một mảng chuỗi — serialize được, nên truyền qua biên giới sang Client Component không vấn đề gì.

Chi tiết `disabled={isOwner}` cùng `disabledReason` là một cách đối xử với người dùng đáng học. Người đăng tin bấm nút "Đây là đồ của tôi" là chuyện vô nghĩa, nhưng thay vì ẩn nút đi cho khuất mắt, giao diện hiện một dòng giải thích:

```tsx
// src/components/item/claim-dialog.tsx
  if (disabled) {
    return (
      <div className="rounded-xl border border-[var(--border-strong)] px-5 py-4 text-sm text-[var(--fg-muted)]">
        {disabledReason}
      </div>
    )
  }
```

Ẩn một nút làm người dùng tự hỏi "sao mình không thấy cái nút mà bạn mình thấy". Hiện một câu giải thích thì họ biết ngay.

### Và câu trả lời không được so tự động

Comment đầu file `claim-dialog.tsx` chốt một quyết định quan trọng:

```tsx
// src/components/item/claim-dialog.tsx
/**
 * src/components/item/claim-dialog.tsx — hộp thoại "Đây là đồ của tôi".
 *
 * Đây là chỗ hệ thống phải cẩn thận nhất. Ai cũng có thể bấm nút này và nói
 * món đồ là của mình. Thứ chặn được chuyện đó không phải là mật khẩu, mà là
 * những câu hỏi mà chỉ chủ thật mới trả lời được — và những câu hỏi ấy được
 * sinh ra từ chính dữ liệu của tin, cố ý tránh những gì đã hiện công khai.
 *
 * Câu trả lời không được so tự động. Giám thị đọc và quyết định. Máy không đủ
 * hiểu tiếng Việt để phân biệt "vết xước ở góc phải" với "vết xước ở góc trái",
 * và nhầm ở đây nghĩa là trao đồ cho nhầm người.
 */
```

Câu cuối là ranh giới của cả sản phẩm. Bộ ghép nối ở Phần 3 chấm điểm bằng máy, và nó chấm được vì kết quả sai chỉ dẫn tới một gợi ý bị bỏ qua. Ở đây kết quả sai dẫn tới trao đồ cho nhầm người, và cái giá không đối xứng: một lần nhầm phá huỷ niềm tin của cả hệ thống.

Máy so chuỗi rất giỏi và hiểu nghĩa rất kém. "Vết xước ở góc phải" và "vết xước ở góc trái" giống nhau tới 90% về mặt ký tự và trái ngược nhau hoàn toàn về mặt sự thật. Cho một thuật toán quyết định chuyện đó là đặt một bài toán không giải được lên vai nó.

Nên hệ thống làm phần nó giỏi — thu thập câu trả lời, gắn với tên và lớp, ghi lại thời gian, đẩy vào hàng chờ của giám thị — và để phần cần hiểu nghĩa cho con người. Đó là một quyết định thiết kế đáng nhớ hơn bất cứ dòng code nào trong chương này.

---

## 32.11 `JustPostedBanner`: khoảnh khắc lo lắng và pháo giấy tự vẽ

Chi tiết cuối cùng của trang là một băng chúc mừng chỉ hiện trong một tình huống: người dùng vừa đăng tin xong và được chuyển tới đây.

```tsx
// src/app/(app)/tin/[id]/page.tsx
      {query['vua-dang'] && (
        <JustPostedBanner matchCount={matches.length} publicId={item.publicId} />
      )}
```

Điều kiện là một tham số trên URL: `/tin/F014?vua-dang=1`. Server Action tạo tin redirect tới địa chỉ đó, và trang đọc tham số để biết mình đang ở ngay sau một lần đăng thành công. Cách này rẻ và đúng tinh thần của Chương 30: trạng thái nằm trên URL, không nằm trong một biến toàn cục nào.

Comment đầu file nói vì sao khối này đáng làm:

```tsx
// src/components/item/just-posted-banner.tsx
'use client'

/**
 * src/components/item/just-posted-banner.tsx
 *
 * Băng chúc mừng hiện ngay sau khi đăng tin thành công, kèm pháo giấy nhẹ.
 *
 * Vì sao đáng làm: khoảnh khắc ngay sau khi gửi form là lúc người dùng lo nhất
 * — "gửi được chưa, có ai thấy không". Một phản hồi rõ ràng ở đúng lúc đó làm
 * giảm hẳn số người gửi lại tin lần hai vì tưởng lần đầu hỏng.
 *
 * Pháo giấy vẽ bằng div và transform, không dùng thư viện: 40 phần tử chạy
 * trong một giây rồi biến mất, không đáng để thêm một dependency.
 */
```

Câu "giảm hẳn số người gửi lại tin lần hai vì tưởng lần đầu hỏng" mô tả một vấn đề thật. Người dùng bấm gửi, trang chuyển, và họ thấy một trang chi tiết bình thường. Không có gì nói "xong rồi". Với người chưa quen máy tính, phản xạ là quay lại và gửi lần nữa — và bạn có hai tin trùng nhau trong database.

Nội dung băng đổi theo kết quả ghép nối:

```tsx
// src/components/item/just-posted-banner.tsx
          <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
            {matchCount > 0 ? (
              <>
                Hệ thống tìm thấy <strong>{matchCount} tin</strong> có thể là cùng một món. Kéo
                xuống phần &ldquo;gợi ý ghép nối&rdquo; để xem và xác nhận.
              </>
            ) : (
              <>
                Chưa có tin nào khớp lúc này. Hệ thống vẫn quét lại mỗi khi có tin mới, và sẽ báo
                cho bạn ngay khi tìm ra.
              </>
            )}
          </p>
```

Hai nhánh, và cả hai đều cho người dùng một việc để làm tiếp hoặc một lý do để yên tâm. Nhánh có kết quả chỉ đường xuống phần gợi ý. Nhánh không có kết quả nói rõ hệ thống *vẫn đang chạy* — vì "không tìm thấy gì" rất dễ bị hiểu thành "hệ thống không hoạt động", và một dòng nói rõ sẽ quét lại là đủ để người dùng không bỏ đi.

**Tự ẩn sau 12 giây.**

```tsx
// src/components/item/just-posted-banner.tsx
  // Tự ẩn sau 12 giây để nó không nằm mãi trên trang.
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 12_000)
    return () => clearTimeout(timer)
  }, [])
```

Băng chúc mừng có ích trong mấy giây đầu và trở thành rác sau đó. Mười hai giây đủ để đọc hai câu, và hết thời gian đó băng biến mất mà không cần ai bấm. Nút X vẫn còn để đóng sớm. `return () => clearTimeout(timer)` là cùng quy tắc cleanup đã dùng ở Chương 27 và Chương 29 — hẹn giờ 12 giây mà người dùng rời trang ở giây thứ hai thì vẫn phải huỷ.

**Pháo giấy tự vẽ.**

```tsx
// src/components/item/just-posted-banner.tsx
const COLORS = ['#6366f1', '#22d3ee', '#f472b6', '#34d399', '#fbbf24']

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 40 }, (_, i) => {
        const left = (i * 37) % 100
        const delay = (i % 10) * 0.08
        const color = COLORS[i % COLORS.length]!
        return (
          <motion.span
            key={i}
            className="absolute top-0 size-1.5 rounded-[2px]"
            style={{ left: `${left}%`, background: color }}
            initial={{ y: -20, opacity: 1, rotate: 0 }}
            animate={{ y: 140, opacity: 0, rotate: 420 }}
            transition={{ duration: 1.6, delay, ease: 'easeIn' }}
          />
        )
      })}
      <Sparkles className="absolute top-3 right-14 size-4 text-emerald-300/50" />
    </div>
  )
}
```

**`const left = (i * 37) % 100` là mẹo đáng học.** Cần 40 mảnh giấy rải đều theo chiều ngang mà trông ngẫu nhiên. Cách hiển nhiên là `Math.random() * 100`, và nó sai vì hai lý do: kết quả khác nhau giữa server và client nên gây hydration mismatch (đúng cái bẫy ở Chương 27), và `Math.random()` thật sự hay cho ra cụm — vài mảnh dồn một chỗ, một khoảng trống bên cạnh.

Nhân với 37 rồi lấy dư 100 cho ra dãy `0, 37, 74, 11, 48, 85, 22, ...`: nhảy khắp khoảng 0–100 mà không lặp lại sớm, và phủ đều. Con số 37 được chọn vì nó là số nguyên tố và không có ước chung với 100, nên dãy chỉ quay lại điểm xuất phát sau 100 bước. Quan trọng nhất: kết quả **tất định** — server và client tính ra cùng một dãy, nên không có mismatch nào.

`const delay = (i % 10) * 0.08` cho mười nhóm lệch nhau 80 mili giây, nên pháo giấy rơi thành từng đợt thay vì rơi cùng lúc như một tấm rèm. `COLORS[i % COLORS.length]!` xoay vòng năm màu.

**`animate={{ y: 140, opacity: 0, rotate: 420 }}`** cho mỗi mảnh rơi xuống 140 pixel, mờ dần về 0, và xoay 420 độ — hơn một vòng, nên mắt thấy nó lật qua lật lại. `ease: 'easeIn'` nghĩa là bắt đầu chậm rồi nhanh dần, đúng như vật rơi có gia tốc. Chọn `easeOut` thì mảnh giấy trông như bị ai đó hạ xuống bằng dây.

**`{!prefersReduced && <Confetti />}`** ở component cha. Người bật giảm chuyển động không thấy pháo giấy nào, và họ vẫn thấy nguyên nội dung băng — thông tin không bị mất, chỉ hiệu ứng bị bỏ. Đây là tầng phòng thủ thứ ba trong ba tầng ở mục 27.13, áp đúng cho một hiệu ứng mà "chạy tức thì" không có nghĩa gì.

**`aria-hidden` trên khối `Confetti`.** Bốn mươi thẻ `<span>` rỗng không mang thông tin nào. Không có `aria-hidden`, screen reader duyệt qua chúng và người dùng nghe bốn mươi khoảng lặng trước khi tới được nội dung thật.

> **ĐÁNH ĐỔI.** Có những thư viện confetti làm đẹp hơn hẳn: vật lý thật, mảnh giấy có độ dày, va chạm với mép màn hình. Chúng nặng vài chục kilobyte và có cả một canvas engine bên trong. Với một hiệu ứng chạy 1,6 giây trong một tình huống mà người dùng gặp một hoặc hai lần, cái giá đó không đáng — và mỗi dependency là một thứ phải cập nhật, phải kiểm tra bảo mật, phải giải thích cho người sau. Nguyên tắc của dự án, ghi trong `PROJECT_BRIEF.md`: không thêm dependency nếu platform đã làm được. Bốn mươi thẻ `<span>` với `transform` là đủ. Ngược lại, nếu bạn cần confetti tương tác được, phản ứng theo chuột, và chạy liên tục, thì tự viết sẽ tốn hơn nhiều so với cài một gói.

---

## 32.12 Một lỗi thật nữa, ở `formatDateTime`

Trang này gọi `formatDateTime(item.occurredAt)` để hiện thời điểm mất hoặc nhặt được. Hàm đó nằm trong `src/lib/format.ts`, và nó mang một bài học nhỏ nhưng đáng nhớ.

```ts
// src/lib/format.ts
/**
 * "10/08/2026 14:35"
 *
 * Ghép tay từ `formatDate` và `formatTime` thay vì đưa cả hai vào một lần gọi
 * `Intl.DateTimeFormat`. Lý do: với locale `vi-VN`, gọi một lần cho ra
 * "14:35 10/08/2026" — giờ đứng trước ngày. Đó là thứ tự của chuẩn CLDR, nhưng
 * không phải thứ tự người Việt viết trong một dòng nhật ký hay một bảng dữ liệu.
 */
export function formatDateTime(date: Date | string | number): string {
  const value = new Date(date)
  return `${formatDate(value)} ${formatTime(value)}`
}
```

Bản đầu tiên viết cách hiển nhiên: một lần gọi `Intl.DateTimeFormat('vi-VN', { day, month, year, hour, minute })`. Kết quả là `14:35 10/08/2026`. Không sai theo chuẩn — CLDR, bộ dữ liệu locale mà mọi trình duyệt dùng, thật sự quy định thứ tự đó cho tiếng Việt. Nhưng nó không phải thứ người Việt viết khi ghi một dòng nhật ký hay một ô trong bảng, và mắt đọc bị vấp mỗi lần gặp.

Cách sửa là ghép tay hai hàm nhỏ. Mất thêm một dòng và cho ra thứ tự đúng với thói quen đọc.

Bài học không phải về ngày tháng mà về quan hệ giữa chuẩn và người dùng: **một chuẩn quốc tế mô tả cái phổ biến, không phải cái đúng cho từng ngữ cảnh.** Khi hai thứ đó lệch nhau, người dùng thắng — nhưng bạn phải ghi lại lý do lệch chuẩn, không thì người sau sẽ "sửa" nó về đúng chuẩn và vòng lặp lặp lại. Khối comment tám dòng trên chính là cái ghi lại đó.

Cả file `format.ts` còn một quyết định chung, viết ở đầu file: mọi hàm đều truyền `locale` và `timeZone` tường minh. `const TZ = 'Asia/Ho_Chi_Minh'` được dùng ở cả `formatDate` lẫn `formatTime`. Lý do đã nói ở Chương 27 với `Counter`: server chạy ở múi giờ UTC, trình duyệt của học sinh chạy ở múi giờ Việt Nam, và một `Date` không có múi giờ tường minh sẽ cho ra hai chuỗi khác nhau ở hai nơi. Với thời gian thì hậu quả nặng hơn số: `23:30 09/08` ở UTC là `06:30 10/08` ở Việt Nam, tức lệch cả ngày.

---

## 32.13 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào bạn phải mở sách mới trả lời được thì đọc lại cả mục đó.

1. Kể năm kiểu người mở URL `/tin/F014`. Kiểu thứ năm khác kiểu thứ ba ở chỗ nào?
2. `generateMetadata` khác `export const metadata` ở ba chỗ. Kể cả ba.
3. Vì sao `params` là `Promise`? Lỗi TypeScript nào cho bạn biết mình đang đọc tài liệu của version cũ?
4. Vì sao `openGraph.images` trả `undefined` chứ không trả mảng rỗng khi tin không có ảnh?
5. `getItem` được gọi hai lần trong một request. Vì sao Next.js không tự gộp, và cách sửa là gì?
6. Regex `/^[LF]\d{3,}$/i` — giải thích từng phần. Vì sao `{3,}` chứ không phải `{3}`?
7. `notFound()` làm hai việc cùng lúc. Kể cả hai, và nói TypeScript được lợi gì từ kiểu trả về `never`.
8. Nêu ba cách một người dùng bình thường đọc được dữ liệu đã bị `blur-sm` che. Cách nào không cần mở DevTools?
9. Phát biểu nguyên tắc phân biệt "che" và "chặn" bằng một câu. Vì sao `{canSee && <span>{phone}</span>}` trong Client Component vẫn là "che"?
10. Đọc câu truy vấn của bản `canSeeContact` cũ ra tiếng Việt. Nó thiếu mệnh đề nào?
11. IDOR là gì? Giải thích bằng hình ảnh tủ đồ, rồi nói lại bằng thuật ngữ.
12. Nêu ba đặc điểm khiến IDOR khó phát hiện. Đặc điểm nào giải thích vì sao linter không bắt được?
13. Vì sao mảng `OR` trong bản đã sửa phải có hai nhánh chứ không phải một?
14. `foundItem: { reporterId: user.id }` là cú pháp gì của Prisma? Nó dịch thành SQL kiểu nào?
15. Vì sao toàn bộ điều kiện thứ ba nằm trong `user ? ... : false`? Nêu cả lý do đúng đắn lẫn lý do hiệu năng.
16. Vì sao ba điều kiện được gom vào một biến `canSeeContact` thay vì rải trong JSX?
17. `maskPhone` giữ lại bốn số đầu và ba số cuối. Vì sao không giấu hẳn, và vì sao không giấu ít hơn?
18. Dòng `phone.replace(/\D/g, '')` chặn vấn đề gì? Cho một ví dụ cụ thể về hai người dùng gõ khác nhau.
19. Vì sao `maskPhone(null)` trả chuỗi rỗng chứ không trả `'***'`?
20. "Tin mù quáng" và "không tin gì cả" — hai kiểu hỏng đó khác nhau thế nào, và vì sao cả hai đều là hỏng?
21. Kể ba tầng giải thích điểm số trong `MatchList`, từ ít chi tiết nhất tới nhiều nhất.
22. `component.reason` được sinh ở đâu và lưu ở đâu? Vì sao chuyện đó quan trọng khi trọng số bị đổi về sau?
23. `Record<keyof typeof MATCH_WEIGHTS, string>` chặn lỗi gì? Mô tả triệu chứng nếu không có ràng buộc đó.
24. `strokeDasharray` và `strokeDashoffset` — mỗi cái làm gì? Vì sao `strokeDasharray` được đặt bằng chu vi?
25. Vì sao thẻ `<svg>` có class `-rotate-90`?
26. Vì sao con số ở giữa `ScoreRing` là `<span>` HTML chứ không phải `<text>` của SVG? Nêu ba lý do.
27. Kể sáu thứ mà một dialog tự viết thường thiếu. Thứ nào ảnh hưởng tới người dùng bàn phím?
28. `asChild` của Radix giải quyết vấn đề HTML gì?
29. `forceMount` phối hợp với `AnimatePresence` thế nào? Bỏ `forceMount` đi thì hiệu ứng nào biến mất?
30. Vì sao `Dialog.Title` không thể thay bằng `<h2>` thường, kể cả khi trông giống hệt?
31. `buildVerificationQuestions` chỉ hỏi màu khi `!item.colorTag`. Phát biểu nguyên tắc chung đằng sau lựa chọn đó.
32. Vì sao câu trả lời xác minh không được so tự động? Nêu cái giá không đối xứng.
33. `const left = (i * 37) % 100` thay cho `Math.random() * 100` vì hai lý do. Kể cả hai.
34. Vì sao `Confetti` có `aria-hidden`, và vì sao nó không render khi `prefersReduced`?
35. `formatDateTime` ghép tay hai hàm thay vì gọi `Intl.DateTimeFormat` một lần. Lý do là gì, và bài học chung rút ra được là gì?

---

## 32.14 Prompt cho chương này

### Prompt 1 — Rà soát rò rỉ dữ liệu qua biên giới server–client

```text
# ROLE
Bạn là kỹ sư bảo mật ứng dụng rà soát một codebase Next.js App Router.
Bạn chỉ báo cáo thứ đọc được trực tiếp từ code đã dán, không suy đoán về file
không có, không đề xuất đổi thiết kế giao diện, không đề xuất thêm thư viện.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và nhặt được đồ trong trường.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7.10, Auth.js v5.
Nguyên tắc bảo mật số một của dự án, chép nguyên từ comment đầu
src/app/(app)/tin/[id]/page.tsx:
  "Quyền xem thông tin liên hệ được quyết định ở server. Không gửi số điện thoại
   xuống rồi ẩn bằng CSS — ai mở DevTools cũng đọc được. Dữ liệu không được phép
   thấy thì không rời khỏi server."
Trường dữ liệu nhạy cảm trong model Item: contactPhone, contactEmail, contactName,
contactClass, holderContact, distinguishingMarks (khi isSensitive là true).
Trường nhạy cảm trong model User: email, phone, hashedPassword.
Trường nhạy cảm trong model Claim: answers (câu trả lời xác minh), handoverCode.
Luật của App Router cần nhớ:
  - 'use client' đánh dấu cả FILE, không đánh dấu từng hàm
  - mọi prop truyền từ Server Component sang Client Component đều nằm trong payload
    gửi xuống trình duyệt và đọc được bằng View Source
  - một điều kiện chạy trong Server Component thì nhánh không được chọn không bao giờ
    xuất hiện trong HTML; cùng điều kiện đó chạy trong Client Component thì cả hai
    nhánh đều có mặt trong bundle
Thư mục cần rà: (dán nguyên văn các file ở cuối prompt này).

# GOAL
Tìm mọi chỗ dữ liệu nhạy cảm rời khỏi server dù người xem không có quyền thấy nó.
Bốn dạng cần tìm: (a) trường nhạy cảm truyền làm prop xuống Client Component rồi mới
lọc; (b) dữ liệu được ẩn bằng CSS, class hidden, hoặc điều kiện trong Client Component;
(c) select của Prisma lấy nhiều trường hơn mức trang cần; (d) điều kiện phân quyền chỉ
kiểm trạng thái của đối tượng mà không kiểm quan hệ với người đang xem (IDOR).
Kết quả cuối cùng là một bảng vấn đề và một patch cho mỗi vấn đề.

# CONSTRAINTS
- Chỉ báo cáo vấn đề nhìn thấy được trong code đã dán
- Không đề xuất đổi tên component, tên prop, hay tên cột database
- Không đề xuất thêm thư viện phân quyền
- Không refactor cấu trúc; patch phải là thay đổi tại chỗ nhỏ nhất có thể
- Không báo cáo vấn đề về CSS, đặt tên, hay thứ tự import
- Không coi dữ liệu công khai có chủ đích (title, description, category, location)
  là rò rỉ

# RULES
1. Bảng có đúng năm cột: File và dòng | Dạng (a/b/c/d) | Trường bị lộ | Ai đọc được | Cách sửa một câu.
2. Cột "Ai đọc được" phải nói ra một vai cụ thể — "người lạ đã đăng nhập", "người
   chưa đăng nhập", "mọi người có link" — không được viết "người dùng không có quyền".
3. Với dạng (d), viết ra câu truy vấn đang có bằng tiếng Việt, rồi chỉ ra mệnh đề còn thiếu.
4. Với dạng (c), nêu đích danh những trường thừa trong select và trang có thật sự dùng
   chúng hay không.
5. Sau bảng, với mỗi vấn đề đưa một patch dạng diff ngắn: dòng cũ dấu trừ, dòng mới
   dấu cộng, tối đa mười hai dòng mỗi patch.
6. Nếu một file không có vấn đề nào, ghi tên file đó vào một dòng riêng dưới bảng.
7. Không báo cáo lại những chỗ đã đúng, kể cả khi bạn thấy có cách viết hay hơn.

# OUTPUT
Trả về theo đúng thứ tự: (1) bảng Markdown năm cột; (2) danh sách patch dạng khối code
diff; (3) một dòng cuối ghi tổng số file đã rà, tổng số vấn đề, và số vấn đề dạng (d).
Không kèm lời dẫn, không tóm tắt mở đầu.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi dòng bảng trỏ tới một số dòng cụ thể trong code đã dán
- [ ] Mọi ô "Ai đọc được" đều nêu một vai cụ thể, không viết chung chung
- [ ] Mọi vấn đề dạng (d) đều có câu truy vấn dịch ra tiếng Việt và mệnh đề còn thiếu
- [ ] Số patch bằng đúng số dòng của bảng
- [ ] Không có patch nào dài quá mười hai dòng
- [ ] Tổng số file đã rà khớp với số file thật sự được dán
```

**Vì sao prompt này viết như vậy.** Danh sách trường nhạy cảm được liệt kê đích danh trong CONTEXT thay vì để mô hình tự phán đoán "cái gì là nhạy cảm", vì phán đoán đó phụ thuộc ngữ cảnh mà mô hình không có: `contactClass` là lớp học, nghe vô hại, nhưng ghép với tên thì đủ để tìm ra một học sinh cụ thể trong trường. Ba luật App Router được chép nguyên vì mô hình rất hay nhầm rằng một điều kiện `&&` trong JSX là đủ để chặn dữ liệu — luật thứ ba nói thẳng rằng điều đó chỉ đúng ở Server Component. RULES số 2 cấm cột "ai đọc được" viết chung chung, vì "người dùng không có quyền" là câu vô nghĩa với một báo cáo bảo mật: bạn cần biết đó là bảy trăm học sinh hay là cả Internet, và hai con số đó dẫn tới hai mức ưu tiên khác nhau. RULES số 3 buộc dịch câu truy vấn ra tiếng Việt, và đó chính xác là bước đã tìm ra lỗi IDOR ở mục 32.5 — đọc điều kiện thành lời là cách rẻ nhất để nghe ra chỗ thiếu. Dòng EVALUATION đếm riêng số vấn đề dạng (d) vì nhóm đó nặng nhất và dễ bị chìm trong một danh sách phẳng.

### Prompt 2 — Sinh bộ câu hỏi xác minh cho một loại đồ mới

```text
# ROLE
Bạn là engineer thiết kế luồng xác minh chủ sở hữu cho một hệ thống đồ thất lạc
dùng trong trường phổ thông Việt Nam. Bạn viết code tối thiểu và ưu tiên câu hỏi
mà chỉ chủ thật trả lời được.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3, React 19.2, TypeScript 5.9 strict, Prisma 7.10.
File cần sửa: src/server/services/items.ts, hàm buildVerificationQuestions
(dán nguyên văn ở cuối prompt này).
Hàm này nhận một object có bốn trường: category, colorTag, brand, isSensitive.
Nó trả về một mảng chuỗi tiếng Việt, và mảng đó được truyền thẳng vào ClaimDialog.
Enum Category có 14 giá trị: PHONE, WALLET, CARD_ID, KEYS, BOTTLE, BAG, BOOK,
CLOTHING, CALCULATOR, ELECTRONICS, JEWELRY, GLASSES, UMBRELLA, OTHER.
Trang chi tiết tin HIỆN CÔNG KHAI cho mọi người xem: tiêu đề, mô tả, loại đồ,
màu (khi có), hãng (khi có), địa điểm, thời gian, và ảnh.
Trang KHÔNG hiện công khai: dấu hiệu riêng khi isSensitive là true.
Nguyên tắc số một của hàm này, chép từ comment: sinh câu hỏi từ chính dữ liệu của tin,
hỏi những thứ chỉ chủ thật mới trả lời được, và cố ý KHÔNG hỏi những thứ đã hiện
công khai trên trang.

# GOAL
Thêm câu hỏi xác minh cho ba loại đồ đang chưa có câu riêng: PHONE, KEYS, GLASSES.
Kết quả cuối cùng là phần thân hàm buildVerificationQuestions đã sửa.

# CONSTRAINTS
- Cấm đổi chữ ký hàm và cấm đổi kiểu trả về
- Cấm thêm trường mới vào tham số của hàm
- Cấm hỏi bất cứ thứ gì đã hiện công khai trên trang (xem danh sách ở CONTEXT)
- Cấm hỏi thông tin định danh cá nhân đầy đủ: cấm hỏi số điện thoại đầy đủ,
  số căn cước đầy đủ, mật khẩu, mã mở khoá
- Mỗi loại đồ tối đa hai câu hỏi mới
- Câu hỏi viết bằng tiếng Việt, xưng hô trung tính, dưới 140 ký tự mỗi câu
- Cấm thêm dependency

# RULES
1. Mỗi câu hỏi mới phải nhắm vào thứ KHÔNG quan sát được từ bên ngoài món đồ.
2. Với PHONE, tuyệt đối không hỏi mã mở khoá hay mật khẩu; hỏi thứ khác chứng minh
   được quyền sở hữu mà không tạo rủi ro nếu câu trả lời bị lộ.
3. Câu hỏi có điều kiện phải viết cùng dạng với các câu đang có: một if kiểm category
   rồi questions.push(...).
4. Giữ nguyên thứ tự và nội dung của hai câu hỏi mặc định ở đầu mảng.
5. Nếu một câu hỏi chỉ đáng hỏi khi một trường đang trống (giống cách colorTag và
   brand đang làm), viết điều kiện đó ra thay vì hỏi vô điều kiện.
6. Nếu bạn cho rằng một loại đồ nào đó cần thêm trường dữ liệu mới trong schema để
   hỏi cho tốt, nói rõ ở một dòng trước khối code thay vì tự đổi chữ ký hàm.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ hàm buildVerificationQuestions sau
khi sửa, có dòng comment đường dẫn ở đầu. Sau khối code, một bảng Markdown ba cột
liệt kê từng câu hỏi mới: Loại đồ | Câu hỏi | Vì sao kẻ gian không trả lời được.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Chữ ký hàm không đổi một ký tự nào
- [ ] Hai câu hỏi mặc định ở đầu mảng giữ nguyên thứ tự và nội dung
- [ ] Không có câu hỏi nào hỏi màu, hãng, địa điểm hay thời gian một cách vô điều kiện
- [ ] Không có câu hỏi nào hỏi mã mở khoá, mật khẩu, hay số định danh đầy đủ
- [ ] Mỗi loại đồ mới có tối đa hai câu hỏi
- [ ] Mọi câu hỏi dưới 140 ký tự
```

**Vì sao prompt này viết như vậy.** Danh sách "trang hiện công khai gì" và "không hiện gì" trong CONTEXT là phần cứu bạn nhiều nhất, vì nếu không có nó thì mô hình sẽ sinh ra câu "Điện thoại của bạn màu gì?" — một câu hỏi nghe rất hợp lý và hoàn toàn vô dụng, bởi màu đang được hiện trên một cái badge ngay phía trên. CONSTRAINTS cấm hỏi mã mở khoá cùng RULES số 2 là hai vòng cho cùng một mối lo, và nó cần thiết vì "hỏi mật khẩu điện thoại để chứng minh là chủ" là một ý tưởng mà mô hình đưa ra rất tự nhiên; nó vừa không hợp pháp về quyền riêng tư vừa tạo ra một kho mật khẩu trong database. RULES số 5 dạy mô hình bắt chước đúng cái pattern có điều kiện của `colorTag` và `brand` thay vì thêm câu hỏi vô điều kiện — đây là phần tinh tế nhất của hàm gốc và cũng là phần dễ bị bỏ qua nhất. Bảng ba cột ở OUTPUT, đặc biệt cột "vì sao kẻ gian không trả lời được", buộc mô hình phải tự kiểm từng câu bằng đúng tiêu chí của bài toán; một câu hỏi mà cột đó viết ra được lý do yếu thì bạn nhìn ra ngay mà không cần đọc code.

### Prompt 3 — Dựng một dialog mới đúng chuẩn accessibility

```text
# ROLE
Bạn là frontend engineer dựng component tương tác cho một dự án đã có design system.
Bạn không tự viết lại hành vi mà thư viện đã cung cấp đúng, và bạn luôn kiểm
accessibility trước khi kiểm thẩm mỹ.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4.3. Thư viện: radix-ui (import dạng `import { Dialog } from 'radix-ui'`),
gói chuyển động "motion" 13.1.1 (import từ 'motion/react', KHÔNG phải 'framer-motion'),
sonner cho toast.
Component mẫu đã có: src/components/item/claim-dialog.tsx (dán nguyên văn ở cuối prompt).
Đọc nó để lấy đúng khuôn, gồm sáu điểm:
  - Dialog.Root với state open do useState quản lý
  - Dialog.Trigger asChild bọc quanh nút thật, để không sinh button lồng button
  - AnimatePresence bọc ngoài, Dialog.Portal có forceMount, Overlay và Content dùng asChild
    với motion.div bên trong
  - Dialog.Title và Dialog.Description bắt buộc có, kể cả khi phải dùng class sr-only
  - form dùng useActionState với một Server Action, và useActionResult từ '@/hooks/use-action-result'
    để hiện toast
  - lỗi hiển thị bằng thẻ p có role="alert"
Component nhập liệu dùng chung: Input, Textarea, Select từ '@/components/ui/field'.
Token CSS: --fg, --fg-muted, --fg-subtle, --bg-sunken, --card-hover, --border, --border-strong.

# GOAL
Viết một component mới tên ReportAbuseDialog tại src/components/item/report-abuse-dialog.tsx:
hộp thoại báo cáo một tin có nội dung không phù hợp. Người dùng chọn một lý do trong danh
sách cho sẵn, viết thêm mô tả không bắt buộc, rồi gửi. Kết quả cuối cùng là nội dung file mới.

# CONSTRAINTS
- Bắt buộc 'use client' ở dòng đầu tiên, trước cả khối comment
- Cấm import từ 'framer-motion'
- Cấm tự viết focus trap, cấm tự bắt phím Escape, cấm tự khoá cuộn body:
  Radix đã lo cả ba
- Cấm dùng thẻ h2 hoặc p thường thay cho Dialog.Title và Dialog.Description
- Cấm gọi database hoặc import bất cứ thứ gì từ '@/server/db'
- Cấm dùng màu hex hoặc rgb viết trực tiếp
- Cấm thêm dependency mới
- Mọi lời gọi hook phải nằm ở thân component, không nằm sau if hay sau &&

# RULES
1. Mở đầu file bằng khối comment cùng dạng với claim-dialog.tsx: đường dẫn, component
   làm gì, và một câu nói rõ vì sao dùng Radix thay vì tự viết dialog.
2. Danh sách lý do khai thành một hằng số mảng ở đầu file, mỗi phần tử có value và label;
   cấm gõ tay các option trong JSX.
3. Ô chọn lý do bắt buộc phải có nhãn gắn bằng htmlFor và id; placeholder không tính là nhãn.
4. Giả định đã có Server Action tên reportItemAction trong '@/server/actions/reports'
   với chữ ký giống createClaimAction; chỉ import và dùng, không viết nó.
5. Nút gửi phải có trạng thái đang gửi, cùng kiểu với nút trong claim-dialog.tsx.
6. Nếu bạn cho rằng cần một Server Action với chữ ký khác, nói rõ chữ ký đề xuất ở một
   dòng trước khối code thay vì tự viết file action mới.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ nội dung file mới, có dòng comment
đường dẫn ở đầu. Sau khối code, đúng một dòng ghi cú pháp đặt component vào
src/app/(app)/tin/[id]/page.tsx. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Dòng đầu tiên của file là 'use client'
- [ ] Không có chuỗi 'framer-motion' trong file
- [ ] Có cả Dialog.Title lẫn Dialog.Description
- [ ] Dialog.Trigger có asChild và bọc đúng một thẻ button
- [ ] Dialog.Portal có forceMount và AnimatePresence bọc bên ngoài
- [ ] Không có addEventListener nào cho phím Escape
- [ ] Ô chọn lý do có nhãn gắn bằng htmlFor và id
- [ ] Không có mã màu hex hoặc rgb( trong file
```

**Vì sao prompt này viết như vậy.** Ba lệnh cấm trong CONSTRAINTS — không tự viết focus trap, không tự bắt Escape, không tự khoá cuộn — chặn đúng ba thứ mà mô hình rất thích thêm vào "cho chắc". Chúng không chỉ thừa mà còn có hại: một `addEventListener('keydown')` tự viết chạy song song với cơ chế của Radix sẽ đóng dialog hai lần hoặc đóng cả dialog cha nếu có lồng nhau. Sáu điểm của khuôn mẫu được liệt kê thành gạch đầu dòng thay vì nói "làm giống claim-dialog.tsx", vì cặp `forceMount` cộng `AnimatePresence` là chi tiết mà mô hình gần như luôn bỏ sót khi chỉ được bảo "làm giống" — và bỏ sót nó thì hiệu ứng đóng biến mất mà không có lỗi nào. RULES số 2 chặn thói quen gõ tay `<option>` trong JSX, thứ dẫn tới việc thêm một lý do mới phải sửa hai chỗ. RULES số 4 dựng sẵn một giả định về Server Action để mô hình không viết lan sang thư mục khác, còn RULES số 6 mở đường cho nó báo cáo nếu giả định đó không đủ — cùng kỹ thuật đã dùng ở mọi prompt trong sách này.

---

## 32.15 Nếu bị kẹt

**`Property 'id' does not exist on type 'Promise<{ id: string }>'`.** Bạn đang đọc `params.id` thẳng. Trong App Router bản hiện tại, `params` là Promise: viết `const { id } = await params`. Cùng chuyện đó áp cho `searchParams`.

**Trang chi tiết ra 404 với `/tin/f001` nhưng đúng với `/tin/F001`.** Thiếu `.toUpperCase()` trong `getItem`. Xem mục 32.3.

**Số điện thoại vẫn xuất hiện trong View Source dù giao diện đang che.** Điều kiện phân quyền đang chạy ở Client Component, hoặc số được truyền làm prop xuống Client Component. Đưa quyết định lên `page.tsx` và chỉ truyền xuống chuỗi đã che. Mục 32.4 giải thích vì sao.

**Người lạ đã đăng nhập vẫn thấy số điện thoại đầy đủ.** Đọc điều kiện `canSeeContact` ra tiếng Việt và nghe xem nó có nhắc tới người đang xem không. Đây là lỗi IDOR ở mục 32.5, và cách sửa là thêm mệnh đề lọc theo quan hệ.

**`maskPhone` cho ra chuỗi lạ với số có dấu cách hoặc `+84`.** Thiếu bước `phone.replace(/\D/g, '')` chuẩn hoá trước khi cắt.

**Radix in cảnh báo `DialogContent requires a DialogTitle`.** Dialog thiếu `Dialog.Title`. Nếu bạn không muốn tiêu đề hiện lên, vẫn phải có nó và bọc bằng class `sr-only`.

**Dialog đóng không có hiệu ứng, biến mất đột ngột.** Thiếu `forceMount` trên `Dialog.Portal`, hoặc `AnimatePresence` đang nằm trong chứ không nằm ngoài `{open && ...}`. Xem mục 32.9.

**Nút mở dialog báo lỗi `<button> cannot appear as a descendant of <button>`.** Thiếu `asChild` trên `Dialog.Trigger`.

**`ScoreRing` hiện một vòng tròn đầy 100% ở mọi điểm số.** `strokeDashoffset` đang là 0 hoặc `strokeDasharray` không bằng chu vi. Kiểm tra `circumference = 2 * Math.PI * radius` dùng đúng biến `radius` mà thẻ `<circle>` đang dùng.

**Vòng tròn bắt đầu tô từ mép phải thay vì từ đỉnh.** Thiếu class `-rotate-90` trên thẻ `<svg>`.

**Bảng giải thích điểm hiện `undefined` ở cột tên thành phần.** Ai đó thêm một khoá vào `MATCH_WEIGHTS` mà quên thêm nhãn tương ứng vào `MATCH_WEIGHT_LABELS`. Nếu TypeScript không báo, kiểm tra type của bảng nhãn có còn là `Record<keyof typeof MATCH_WEIGHTS, string>` không.

**Confetti gây `Hydration failed`.** Bạn đang dùng `Math.random()` để rải vị trí. Thay bằng một công thức tất định như `(i * 37) % 100`.

**Thời gian hiện ra `14:35 10/08/2026` với giờ đứng trước ngày.** Ai đó đã "sửa" `formatDateTime` thành một lần gọi `Intl.DateTimeFormat`. Xem mục 32.12 và khôi phục cách ghép tay.

**Thời gian lệch bảy tiếng giữa máy dev và bản deploy.** Thiếu `timeZone: 'Asia/Ho_Chi_Minh'` ở một hàm trong `src/lib/format.ts`. Server chạy UTC, máy bạn chạy giờ Việt Nam.

**Đọc thêm ở đâu.** Về IDOR, trang "Broken Access Control" trong OWASP Top 10 là nguồn chuẩn và đọc hết trong nửa tiếng — phần "Insecure Direct Object References" mô tả đúng lỗi ở mục 32.5. Về Radix, tài liệu của `Dialog` tại `radix-ui.com` có một mục riêng tên "Accessibility" liệt kê đủ những gì component lo hộ bạn; đọc nó để biết mình đang nhận gì. Về `strokeDasharray`, trang cùng tên trên MDN có ví dụ tương tác đáng chơi mười phút. Về `generateMetadata`, trang "Metadata and OG images" trong tài liệu Next.js phủ cả phần Open Graph. Chương 33 làm phần upload ảnh mà `next/image` ở chương này đang hiển thị; Chương 34 dựng luồng claim từ phía giám thị, tức là phần tiếp theo của câu chuyện mà `ClaimDialog` mới chỉ bắt đầu.

# Chương 30 — Feed, bộ lọc và tìm kiếm: state nằm trên URL

> **Sau chương này bạn làm được gì**
> - Đặt toàn bộ điều kiện lọc lên URL bằng `useSearchParams` và `router.replace`, để một cái link mang theo đúng thứ người gửi đang nhìn
> - Validate query string bằng Zod trước khi đưa xuống database, và giải thích được vì sao bước này không bỏ được
> - Viết debounce cho ô tìm kiếm mà không làm ô input bị trễ khi gõ
> - Dựng phân trang bằng cursor thay cho `OFFSET`, và chỉ ra đúng hai chỗ mà `OFFSET` hỏng
> - Làm cuộn vô hạn bằng `IntersectionObserver` với sentinel, guard chống gọi chồng và khử trùng theo id
> - Giải thích `key` như một cơ chế của React, và dùng nó thay cho một effect đồng bộ state theo props
> - Đặt `Suspense` đúng chỗ để `npm run build` không từ chối trang
>
> **Bạn cần có trước:** Chương 21 (Server Actions và Zod), Chương 25 (Tailwind và token), Chương 27 (motion primitives). Database đã có seed và `npm run dev` chạy được.   **Thời gian ước lượng:** 150 phút

Đức mở trang `/tin`, bấm tab "Đồ nhặt được", mở panel bộ lọc, chọn màu xanh dương, chọn vị trí "Căn tin". Danh sách rút từ hơn trăm tin xuống còn bốn. Tin thứ hai đúng là cái bình giữ nhiệt mà Linh đánh mất hôm thứ Ba. Đức copy đường dẫn trên thanh địa chỉ, dán vào tin nhắn, gõ thêm "coi cái này nè".

Linh bấm vào link và thấy toàn bộ danh sách chưa lọc. Hơn trăm tin, đủ loại, xếp theo thời gian. Không có màu xanh nào, không có căn tin nào. Linh nhắn lại: "cái nào?"

Chuyện xảy ra vì bộ lọc của Đức không nằm trong đường dẫn. Nó nằm trong `useState` của một component trên máy Đức, và `useState` là một biến trong bộ nhớ của đúng một tab trình duyệt. Tab đó đóng lại là biến mất. Bấm F5 cũng biến mất. Bấm nút Back thì trình duyệt quay về trang trước đó chứ không quay về bộ lọc trước đó, vì với trình duyệt thì mọi bộ lọc của Đức chỉ là một trang duy nhất tên `/tin`.

Chương này dựng trang danh sách của LostLink theo hướng ngược lại: mọi điều kiện lọc được viết thẳng vào URL, và giao diện chỉ là hàm đọc URL đó. Cách làm này kéo theo một chuỗi quyết định — validate query string, debounce ô tìm kiếm, ranh giới `Suspense`, phân trang bằng cursor, cuộn vô hạn — và mỗi quyết định đều có cái giá riêng. Ta đi lần lượt.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới cách bạn chỉ đường cho một người tới nhà mình. Cách thứ nhất: "cứ tới đầu hẻm rồi gọi tao ra đón". Người đó không tự tới được, và nếu bạn không nghe máy thì họ đứng ngoài hẻm. Cách thứ hai: đưa hẳn số nhà, tên đường, tên phường. Ai cầm mẩu giấy đó cũng tới đúng chỗ, kể cả người bạn chưa từng gặp, kể cả ba năm sau. Đặt bộ lọc lên đường dẫn của trang chính là chuyển từ cách thứ nhất sang cách thứ hai: cái link tự nó mang đủ thông tin để dựng lại đúng màn hình bạn đang nhìn.

---

## 30.1 Bộ lọc nằm trên URL, không nằm trong `useState`

Mở file bộ lọc ra, đọc phần chú thích ở đầu trước khi đọc code. Đây là chỗ quyết định thiết kế được ghi lại, và người viết đã cố ý ghi nó ở đầu file chứ không giấu trong commit message.

```tsx
// src/components/item/item-filters.tsx
'use client'

/**
 * src/components/item/item-filters.tsx — thanh lọc của trang danh sách.
 *
 * Toàn bộ trạng thái lọc nằm trên **URL**, không nằm trong `useState`. Đây là
 * quyết định thiết kế quan trọng nhất của trang này, và nó cho ba thứ miễn phí:
 *
 *   1. gửi link cho bạn bè thì họ thấy đúng bộ lọc đó
 *   2. nút Back của trình duyệt quay lại bộ lọc trước
 *   3. tải lại trang không mất bộ lọc
 *
 * Ô tìm kiếm dùng `useDeferredValue` cộng debounce: gõ tới đâu hiện tới đó,
 * nhưng chỉ gọi server khi người dùng đã ngừng gõ 350 mili giây.
 */
```

Ba lợi ích ghi trong comment đúng là ba tình huống đời thường. Lợi ích thứ nhất giải quyết đúng chuyện của Đức và Linh: link gửi đi mang theo bộ lọc, người nhận mở ra thấy đúng bốn tin chứ không phải một trăm tin. Lợi ích thứ hai trả nút Back về đúng nghĩa của nó — mỗi lần đổi bộ lọc, trình duyệt có một mục lịch sử, và Back đưa người dùng lùi lại một bước lọc. Lợi ích thứ ba là chuyện F5: người dùng lỡ tay tải lại trang thì màn hình dựng lại y nguyên, vì mọi thứ cần thiết đã nằm trên thanh địa chỉ.

Có một lợi ích thứ tư mà comment không viết ra, và nó mới là lý do kỹ thuật nặng ký nhất: URL trở thành **nguồn sự thật duy nhất** của bộ lọc. Trang `/tin` được render ở server, và server đọc bộ lọc từ đâu? Từ URL. Client hiển thị tab nào đang sáng, đọc từ đâu? Cũng từ URL. Hai bên đọc chung một chỗ nên không có cách nào lệch nhau. Nếu bộ lọc nằm trong `useState`, bạn sẽ phải dựng một cơ chế đồng bộ hai chiều giữa state của client và tham số của server, và mọi cơ chế đồng bộ hai chiều đều có một khoảnh khắc trung gian mà hai bên đang bất đồng. Bỏ hẳn một bên đi thì bất đồng không tồn tại.

Cái giá thì có thật, và nên nói ra thẳng. Thứ nhất: mỗi lần đổi filter là một lần điều hướng. Không phải một lần `setState` chạy gọn trong đầu trình duyệt, mà một lần Next phải render lại cây server component và stream kết quả về. Chậm hơn `useState` rõ rệt, và đó là lý do mục 30.4 phải dùng tới `useTransition`. Thứ hai: URL dài ra. Một bộ lọc đầy đủ trông như `/tin?kind=FOUND&category=BOTTLE&color=BLUE&locationId=clx8f2k...&status=ACTIVE&q=binh` — không đẹp, và người dùng thỉnh thoảng nhìn thấy nó.

> **ĐÁNH ĐỔI.** Đặt state lên URL không phải mặc định tốt cho mọi loại state. Phép thử là câu hỏi: *người dùng có bao giờ muốn gửi cái này cho người khác, hoặc quay lại nó sau khi tải lại trang không?* Bộ lọc danh sách: có. Tab đang mở trong trang chi tiết: thường là có. Ô "panel bộ lọc nâng cao đang mở hay đóng": không — đó là chuyện thẩm mỹ tức thời, đưa lên URL chỉ làm URL bẩn và thêm một mục lịch sử vô nghĩa. Nội dung người dùng đang gõ dở trong một form nhiều bước: không, vì URL có giới hạn độ dài và vì bạn không muốn nội dung riêng tư nằm trong log của mọi proxy trên đường đi. Trong `item-filters.tsx`, `advancedOpen` cố ý là `useState` thường, còn `category` thì không.

---

## 30.2 `searchParams` là một Promise, và dấu ngoặc quanh `(app)`

Trang danh sách nằm ở `src/app/(app)/tin/page.tsx`. Hai chi tiết trong đường dẫn ấy đáng dừng lại.

```tsx
// src/app/(app)/tin/page.tsx
/**
 * src/app/(app)/tin/page.tsx — danh sách toàn bộ tin.
 *
 * `(app)` là route group: dấu ngoặc làm thư mục này biến mất khỏi URL. Đường
 * dẫn thật vẫn là `/tin`. Nhóm này tồn tại để những trang bên trong dùng chung
 * một layout riêng mà không phải đổi URL.
 *
 * Trong Next 16, `searchParams` là một Promise, phải `await`. Lý do: Next cần
 * bắt đầu render trang trước khi biết tham số, để phần tĩnh của trang được
 * stream xuống sớm.
 */
```

**Route group** — một thư mục có tên đặt trong ngoặc tròn — là cách App Router cho phép bạn nhóm file lại mà không ảnh hưởng tới đường dẫn. Thư mục `(app)` chứa feed, trang báo mất, trang báo nhặt, bản đồ, thống kê; tất cả dùng chung một `layout.tsx` có thanh điều hướng dành cho người đã đăng nhập. Thư mục `(marketing)` bên cạnh chứa landing page với layout khác hẳn. Nếu không có dấu ngoặc, đường dẫn sẽ thành `/app/tin` và `/marketing/`, mà không ai muốn hai chữ đó xuất hiện trước mắt người dùng. Dấu ngoặc xoá đúng một tầng khỏi URL, không hơn.

Chi tiết thứ hai đáng chú ý hơn với người đã quen Next đời cũ. Chữ ký của trang:

```tsx
// src/app/(app)/tin/page.tsx
export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const filter = itemFilterSchema.parse(raw)
```

`searchParams` không còn là một object đọc thẳng được. Nó là một `Promise`, và bạn phải `await` nó. Lý do nằm ở cách Next 16 stream trang xuống trình duyệt: server muốn bắt đầu gửi phần HTML *không phụ thuộc tham số* — thanh điều hướng, tiêu đề trang, khung layout — ngay lập tức, trước khi phải chờ bất cứ thứ gì. Nếu `searchParams` là object thường thì mọi component trong cây đều có thể đọc nó bất cứ lúc nào, nên Next buộc phải biết giá trị của nó trước khi render dòng đầu tiên. Gói nó vào một Promise là cách nói với framework: phần nào cần tham số thì phải `await`, và chỗ `await` chính là ranh giới để framework tạm dừng rồi stream phần trước đó đi.

Kiểu `Record<string, string | string[] | undefined>` cũng nói lên một chuyện. Giá trị của một tham số có thể là `string`, nhưng cũng có thể là `string[]` khi người dùng gõ `?color=BLUE&color=RED`, và có thể là `undefined` khi tham số không tồn tại. TypeScript ép bạn nhìn thấy cả ba khả năng đó ngay tại chỗ khai báo. Ép nhìn thấy, chứ chưa xử lý giúp — xử lý là việc của mục sau.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal ở thư mục `lostlink-school/`, chạy `npm run dev`, rồi mở trình duyệt tới `http://localhost:3000/tin?kind=FOUND&color=BLUE`. Bạn sẽ thấy tab "Đồ nhặt được" đang sáng và nút bộ lọc có huy hiệu số 1, dù bạn chưa bấm một cái nút nào — giao diện đang đọc URL chứ không nhớ gì cả. Bây giờ sửa thanh địa chỉ thành `?kind=FOUNDD&color=BLUE` rồi Enter, và xem chuyện gì xảy ra. Giữ tab đó lại, mục 30.3 nói về đúng cái bạn vừa thấy.

---

## 30.3 Query string là thứ người dùng gõ được, nên nó không đáng tin

Sau `await searchParams`, dòng tiếp theo không phải là dùng dữ liệu mà là kiểm dữ liệu:

```tsx
// src/app/(app)/tin/page.tsx
  const raw = await searchParams
  const filter = itemFilterSchema.parse(raw)
```

Lý do rất đơn giản và rất dễ quên: **query string là ô nhập liệu công khai nhất trong toàn bộ ứng dụng**. Người dùng gõ thẳng vào thanh địa chỉ được. Một cái link cũ trong tin nhắn có thể trỏ tới tham số của phiên bản trước. Một con bot quét web sẽ thử `?take=999999` chỉ để xem chuyện gì xảy ra. Không có bước kiểm, mọi giá trị đó đi thẳng xuống Prisma và xuống Postgres.

Schema nằm ở `src/lib/validation.ts`:

```ts
// src/lib/validation.ts
export const itemFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  kind: enumOf(ItemKind).optional(),
  status: enumOf(ItemStatus).optional(),
  category: enumOf(Category).optional(),
  color: enumOf(ColorTag).optional(),
  locationId: z.string().optional(),
  building: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  sort: z.enum(['newest', 'oldest', 'relevance']).default('newest'),
  cursor: z.string().optional(),
  take: z.coerce.number().int().min(1).max(48).default(18),
})

export type ItemFilter = z.infer<typeof itemFilterSchema>
```

Mười ba dòng này xử lý ba nhóm tình huống, và đọc theo nhóm thì rõ hơn đọc theo dòng.

**Giá trị thiếu.** Gần hết các field đều có `.optional()`, nghĩa là URL trống `/tin` vẫn parse thành công và trả về một object gần như rỗng. Hai field không optional là `sort` và `take`, và chúng có `.default(...)`: không truyền thì Zod tự điền `'newest'` và `18`. Nhờ vậy tầng dưới — hàm `listItems` — không bao giờ phải viết `filter.take ?? 18`. Giá trị mặc định được chốt đúng một chỗ, tại schema.

**Giá trị sai kiểu.** `enumOf(ItemKind)` chỉ nhận đúng `'LOST'` hoặc `'FOUND'`. Gõ `?kind=FOUNDD` như bạn vừa thử ở hộp trên thì `parse` ném lỗi, và trang trả về màn hình lỗi thay vì âm thầm bỏ qua tham số. Cách xử lý này cứng, và nó là lựa chọn có chủ ý cho một trang: người dùng thật gần như không bao giờ tạo ra URL sai, nên URL sai thường nghĩa là có ai đó đang thăm dò, và im lặng bỏ qua sẽ che mất chuyện đó. Ở route handler thì lựa chọn ngược lại, mục 30.9 sẽ nói.

**Giá trị vượt giới hạn.** `take: z.coerce.number().int().min(1).max(48).default(18)` là dòng đáng đọc kỹ nhất. `z.coerce.number()` đổi chuỗi `"20"` thành số `20`, vì mọi thứ đến từ query string đều là chuỗi. `.int()` chặn `?take=2.5`. `.min(1)` chặn `?take=0` và `?take=-5`. `.max(48)` là chỗ quan trọng nhất: không có nó, `?take=100000` sẽ khiến Postgres đọc một trăm nghìn row và Next serialize từng đó object xuống trình duyệt. Một dòng, chặn được một cách làm sập server rẻ tiền. `q` cũng có `.max(120)` với cùng tinh thần — không ai tìm kiếm bằng một chuỗi hai mươi nghìn ký tự.

Có một chi tiết nhỏ mà bạn sẽ thấy khắp file `validation.ts`. `enumOf` là một helper nội bộ:

```ts
// src/lib/validation.ts
const enumOf = <T extends Record<string, string>>(e: T) => z.enum(e)
```

Zod 4 nhận thẳng object hằng mà Prisma sinh ra cho mỗi enum, nên type suy ra là union chữ (`'LOST' | 'FOUND'`) chứ không phải `string`. Kết quả: `ItemFilter` — type suy ra từ schema bằng `z.infer` — cắm thẳng vào Prisma Client được, không cần ép kiểu ở giữa. Chương 21 đã dựng nguyên tắc "một schema, hai công dụng" cho Server Actions; trang danh sách chỉ đang áp dụng lại nó ở một biên khác.

> **TỪ HỆ THỐNG THẬT.** Cùng một `itemFilterSchema` được dùng ở hai nơi với hai cách gọi khác nhau, và khác biệt đó có chủ ý. Ở `src/app/(app)/tin/page.tsx` là `itemFilterSchema.parse(raw)` — ném lỗi khi dữ liệu sai. Ở `src/app/api/items/route.ts` là `itemFilterSchema.safeParse(Object.fromEntries(url.searchParams))`, rồi kiểm `parsed.success` và trả về `400` kèm câu tiếng Việt "Tham số lọc không hợp lệ.". Lý do: một trang phải hiện được thứ gì đó cho người đọc, còn một API phải trả về mã lỗi đúng cho máy đang gọi nó. Cùng một luật, khác cách báo.

---

## 30.4 `setParam`: một hàm để ghi vào URL

Phía client, mọi thao tác lọc đều đi qua đúng một hàm:

```tsx
// src/components/item/item-filters.tsx
export function ItemFilters({ locations }: { locations: LocationOption[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      // Đổi bộ lọc là đổi trang 1, nên bỏ cursor cũ đi.
      params.delete('cursor')
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })
      })
    },
    [pathname, router, searchParams],
  )
```

Đọc theo cụm.

**Ba hook đọc URL.** `useSearchParams()` trả về một object chỉ đọc chứa các tham số hiện tại. `usePathname()` trả về phần đường dẫn không có query, ở đây luôn là `/tin`. `useRouter()` trả về đối tượng để điều hướng. Ba hook này là toàn bộ giao diện giữa React và thanh địa chỉ.

**Sao chép rồi sửa, không sửa tại chỗ.** `new URLSearchParams(searchParams.toString())` tạo một bản sao ghi được, vì bản gốc từ `useSearchParams` là chỉ đọc. Đây là một quy tắc chung của React mà bạn sẽ gặp lại nhiều lần: đừng sửa thứ bạn nhận được, hãy tạo bản mới. Sửa trực tiếp thì React không nhận ra có gì đổi, vì tham chiếu vẫn là tham chiếu cũ.

**`if (value) ... else params.delete(key)`.** Truyền `null` hoặc chuỗi rỗng thì tham số bị xoá hẳn khỏi URL, không phải đặt thành rỗng. Khác biệt lộ ra trên thanh địa chỉ: `/tin?kind=` trông như một lỗi, còn `/tin` thì sạch. Đây cũng là lý do mọi chỗ gọi đều viết `setParam('kind', tab.value || null)` — chuỗi rỗng của tab "Tất cả" được đổi thành `null` để tham số biến mất.

**`params.delete('cursor')` và comment đi kèm.** Dòng này ngắn nhưng chặn một lỗi thật khó chịu. `cursor` là con trỏ phân trang trỏ vào một row cụ thể trong kết quả *của bộ lọc cũ*. Đổi bộ lọc mà giữ cursor cũ thì bạn yêu cầu database "lấy tiếp từ sau row X" trong một tập kết quả không còn chứa row X nữa. Kết quả không phải lỗi mà là một danh sách trống hoặc thiếu đầu — loại lỗi mà người dùng báo cáo bằng câu "nó lúc được lúc không".

**`router.replace` chứ không phải `router.push`.** Đây là quyết định về lịch sử duyệt web. `push` thêm một mục mới vào lịch sử; `replace` thay mục hiện tại. Nếu dùng `push`, người dùng gõ mười ký tự vào ô tìm kiếm sẽ tạo ra một chuỗi mục lịch sử, và bấm Back mười lần mới thoát khỏi trang. Với `replace`, mỗi trạng thái lọc chỉ chiếm một mục, và nút Back đưa họ về trang trước đó.

Ở đây có một sự thoả hiệp cần nói thẳng: lợi ích số 2 trong comment đầu file — "nút Back quay lại bộ lọc trước" — chỉ đúng một phần khi dùng `replace`. Trình duyệt vẫn ghi lại thay đổi URL trong một số trường hợp, nhưng bạn không có chuỗi Back đi ngược từng bước lọc. Đó là cái giá đổi lấy việc không làm ngập lịch sử bằng từng ký tự người dùng gõ, và với một ô tìm kiếm có debounce thì đổi như vậy là đáng.

**`{ scroll: false }`.** Mặc định, Next cuộn trang lên đầu sau mỗi lần điều hướng. Hành vi đó đúng khi chuyển sang trang khác và sai hoàn toàn ở đây: người dùng đang cuộn ở giữa danh sách, bấm đổi một bộ lọc, và bị ném về đầu trang. Một tuỳ chọn, một vấn đề biến mất.

**`useTransition` và biến `pending`.** Đây là phần đáng học nhất của cả hàm. `router.replace` khởi động một lượt render ở server, và lượt đó mất thời gian — có thể một phần mười giây, có thể nửa giây trên mạng chậm. Không có gì đánh dấu, giao diện đứng im trong khoảng đó và người dùng không biết máy có nhận thao tác của mình hay chưa.

`useTransition` trả về một cặp: một boolean `pending` và một hàm `startTransition`. Mọi cập nhật state gọi bên trong `startTransition` được React đánh dấu là "không khẩn cấp": React được phép giữ giao diện cũ hiển thị trong lúc chuẩn bị giao diện mới, thay vì thay ngay bằng một khung trống. Và trong suốt khoảng đó, `pending` là `true`.

```tsx
// src/components/item/item-filters.tsx
          <AnimatePresence>
            {pending && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute top-1/2 right-4 -translate-y-1/2"
              >
                <Loader2 className="text-brand-400 size-4 animate-spin" />
              </motion.span>
            )}
          </AnimatePresence>
```

Vòng xoay nhỏ ở góc phải ô tìm kiếm là toàn bộ phần hiển thị của `pending`. `AnimatePresence` bọc quanh để nó mờ vào và mờ ra thay vì nhấp nháy — Chương 27 đã giải thích cơ chế. Đây đúng là câu hỏi thứ ba trong bốn câu hỏi ở Chương 27: *nó đang bận?*

---

## 30.5 Debounce ô tìm kiếm: gõ mượt mà không gọi server mỗi phím

Ô tìm kiếm là chỗ duy nhất trong file có `useState` cho một thứ *cũng* nằm trên URL. Nghe như mâu thuẫn với mục 30.1, nhưng nó có lý do.

```tsx
// src/components/item/item-filters.tsx
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  // Debounce ô tìm kiếm.
  useEffect(() => {
    const current = searchParams.get('q') ?? ''
    if (query === current) return
    const timer = setTimeout(() => setParam('q', query || null), 350)
    return () => clearTimeout(timer)
  }, [query, searchParams, setParam])
```

Vấn đề như sau. Nếu ô input đọc thẳng giá trị từ URL và mỗi phím gõ đều gọi `setParam`, thì gõ chữ "bình" là bốn lần điều hướng, bốn lượt render server, bốn truy vấn database — và tệ hơn, ô input bị trễ theo mạng, vì chữ chỉ hiện lên sau khi vòng điều hướng xong. Gõ vào một ô bị trễ là trải nghiệm khó chịu nhất mà một form có thể có.

Cách xử lý tách làm hai tầng. Tầng hiển thị dùng `useState`: mỗi phím gõ cập nhật `query` ngay lập tức, và ô input hiện chữ tức thì vì không có gì phải chờ. Tầng dữ liệu dùng URL, nhưng chỉ được cập nhật khi người dùng đã ngừng gõ.

**Cơ chế debounce trong bốn dòng.** Mỗi lần `query` đổi, effect chạy lại. Nó đặt một hẹn giờ 350 mili giây. Nhưng trước khi chạy lần mới, React gọi hàm cleanup của lần trước — `clearTimeout(timer)` — và hẹn giờ cũ bị huỷ. Kết quả: gõ liên tục thì hẹn giờ liên tục bị huỷ rồi đặt lại, và không lần nào tới hạn. Chỉ khi bạn dừng tay 350 mili giây, hẹn giờ mới sống đủ lâu để nổ và gọi `setParam`.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Cửa thang máy có một cái cảm biến. Cửa bắt đầu đếm ngược ba giây rồi đóng. Có người bước vào thì nó đếm lại từ ba. Thêm một người nữa thì lại đếm lại. Cửa chỉ thật sự đóng khi ba giây trôi qua mà không ai bước vào thêm. Nếu thang máy đóng cửa ngay mỗi lần có người bước vào, nó sẽ kẹp người liên tục. Debounce là đúng cái cảm biến đó, áp cho việc gọi máy chủ.

**Dòng `if (query === current) return` chặn một vòng lặp.** Không có nó, chuyện xảy ra như sau: người dùng gõ, effect gọi `setParam`, URL đổi, `searchParams` đổi, effect chạy lại (vì `searchParams` nằm trong dependency array), và nó lại đặt một hẹn giờ nữa để ghi đúng giá trị vừa ghi. Vòng lặp đó không vô hạn nhưng nó tạo ra một lần điều hướng thừa cho mỗi lần tìm kiếm. So sánh giá trị trong state với giá trị trên URL, thấy giống nhau thì thoát sớm — hai dòng, hết chuyện.

**Vì sao 350 mili giây.** Con số này là quy ước, và nó nằm ở giữa hai vùng hỏng. Quá ngắn — 100 mili giây chẳng hạn — thì người gõ chậm vẫn kích hoạt một truy vấn cho gần như mỗi ký tự. Quá dài — 1 giây — thì người gõ xong ngồi chờ và tưởng trang bị treo. Khoảng 250 tới 400 mili giây là vùng mà người dùng cảm thấy "vừa gõ xong thì nó chạy". Tôi chọn 350 và không có phép đo nào chứng minh nó hơn 300; điều đáng nói là con số này phải được chọn có ý thức chứ không phải để mặc định của một thư viện nào đó quyết định.

**`setParam` phải nằm trong `useCallback`.** Nó có mặt trong dependency array của effect. Nếu `setParam` được định nghĩa lại ở mỗi lần render — tức là một hàm mới, một tham chiếu mới — thì effect chạy lại ở mỗi lần render, hẹn giờ bị huỷ liên tục, và debounce không bao giờ tới hạn. `useCallback` giữ nguyên tham chiếu chừng nào ba dependency của nó không đổi. Đây là một trong số ít trường hợp mà `useCallback` không phải tối ưu hoá thừa mà là điều kiện để code chạy đúng.

> **CHẾ ĐỘ HỎNG.** Ô tìm kiếm gọi server ở mỗi phím gõ, hoặc ngược lại, không bao giờ gọi. Sửa theo thứ tự. Một, kiểm tra effect có `return () => clearTimeout(timer)` không — thiếu dòng đó thì mọi hẹn giờ đều nổ và debounce vô tác dụng. Hai, kiểm tra `setParam` có bọc `useCallback` không, và dependency array của nó có đúng ba phần tử `[pathname, router, searchParams]` không. Ba, nếu ngược lại là không bao giờ gọi, kiểm tra dòng `if (query === current) return` — điều kiện viết ngược thì nó thoát sớm ở mọi lần. Bốn, mở tab Network của DevTools, lọc theo `Fetch/XHR`, rồi gõ một từ năm ký tự: bạn phải thấy đúng một request sau khi dừng tay, không phải năm.

---

## 30.6 `Suspense` là bắt buộc quanh component dùng `useSearchParams`

Đây là chỗ mà `npm run dev` chạy ngon lành còn `npm run build` từ chối, và thông báo lỗi thì không nói rõ phải làm gì.

```tsx
// src/app/(app)/tin/page.tsx
      <div className="mt-10">
        {/* Suspense là bắt buộc quanh component dùng useSearchParams, nếu không
            Next sẽ từ chối build trang tĩnh. */}
        <Suspense fallback={<div className="skeleton h-32 rounded-2xl" />}>
          <ItemFilters locations={locations} />
        </Suspense>
```

Cơ chế như sau. Next cố gắng dựng sẵn HTML cho mọi trang lúc build, càng nhiều càng tốt. Nhưng `useSearchParams` đọc query string, mà query string chỉ tồn tại khi có một request thật. Lúc build không có request nào, nên Next không có gì để trả về cho hook đó.

Nếu component dùng `useSearchParams` không được bọc trong `Suspense`, Next phải kết luận rằng *toàn bộ trang* phụ thuộc vào query string, và nó bỏ hẳn việc dựng sẵn. Thông báo lỗi đại ý *"useSearchParams() should be wrapped in a suspense boundary"* kèm gợi ý đọc tài liệu.

Bọc trong `Suspense` là cách nói với framework: phần này chờ tham số, phần ngoài thì không. Next dựng sẵn phần ngoài, để lại một chỗ trống cho phần trong, và điền chỗ trống đó khi request thật tới. Nội dung `fallback` là thứ hiện ở chỗ trống trong lúc chờ. Ở đây là `<div className="skeleton h-32 rounded-2xl" />` — một khối xám cao đúng bằng thanh lọc thật, để trang không nhảy khi nội dung thật thay chỗ nó.

Ranh giới `Suspense` thứ hai bọc quanh feed, và nó có thêm một thứ:

```tsx
// src/app/(app)/tin/page.tsx
        <Suspense
          key={JSON.stringify(raw)}
          fallback={
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <ItemCardSkeleton key={i} />
              ))}
            </div>
          }
        >
          {/* `key` gắn với bộ lọc: đổi bộ lọc thì React dựng lại ItemFeed từ
              đầu thay vì đồng bộ state cũ theo props mới. */}
          <ItemFeed key={JSON.stringify(raw)} initialItems={items} initialCursor={nextCursor} />
        </Suspense>
```

`fallback` ở đây là tám `ItemCardSkeleton` xếp đúng lưới của thẻ thật. Chương 26 đã dựng component đó và nói rõ luật: khung chờ phải giữ đúng kích thước của nội dung thật, để trang không nhảy khi nội dung tới. Một `<p>Đang tải…</p>` cao hai mươi pixel rồi bị thay bằng một lưới cao tám trăm pixel là cách chắc chắn để đẩy nút bấm ra khỏi ngón tay người dùng đúng lúc họ chạm vào.

Còn `key={JSON.stringify(raw)}` — đó là mục 30.11, và nó xứng đáng có một mục riêng.

---

## 30.7 Tab loại tin, và panel nâng cao mở ra bằng chiều cao

Hai chi tiết giao diện đáng đọc, vì mỗi cái đóng một cái bẫy.

**Tab loại tin dùng `layoutId`.**

```tsx
// src/components/item/item-filters.tsx
      {/* Tab loại tin — khối sáng trượt theo tab đang chọn. */}
      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-[var(--bg-sunken)]/60 p-1">
        {KIND_TABS.map((tab) => {
          const active = kind === tab.value
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => setParam('kind', tab.value || null)}
              className={cn(
                'relative flex-1 rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
                active ? 'text-white' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
              )}
              aria-pressed={active}
            >
              {active && (
                <motion.span
                  layoutId="kind-tab"
                  className="from-brand-600 to-aqua-500 absolute inset-0 rounded-lg bg-gradient-to-r"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative">{tab.label}</span>
            </button>
          )
        })}
      </div>
```

Cơ chế `layoutId` đã nói ở mục 27.14 và không lặp lại ở đây. Ba chi tiết mới đáng chú ý.

`const active = kind === tab.value` — biến `kind` đọc từ URL ở phía trên hàm, không từ state. Tab nào sáng là hệ quả trực tiếp của thanh địa chỉ. Điều đó có nghĩa: sửa URL bằng tay thì tab sáng theo, và không có cách nào để tab sáng lệch với dữ liệu đang hiển thị.

`key={tab.value || 'all'}` — tab đầu tiên có `value` là chuỗi rỗng, và chuỗi rỗng là một `key` hợp lệ nhưng gây rối. `|| 'all'` cho nó một khoá đọc được.

`aria-pressed={active}` — ba cái này là `<button>`, không phải link, vì chúng đổi nội dung tại chỗ chứ không dẫn sang trang khác. Với screen reader, khối sáng gradient không tồn tại; `aria-pressed` là thứ nói ra "nút này đang được nhấn". Cùng nguyên tắc với `aria-current` ở thanh nav trong Chương 27.

**Panel nâng cao chạy chiều cao từ 0 tới `auto`.**

```tsx
// src/components/item/item-filters.tsx
      <AnimatePresence initial={false}>
        {advancedOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
```

Chuyển động `height` từ `0` tới `auto` là thứ CSS thuần **không làm được**: `auto` không phải một con số, nên trình duyệt không biết nội suy về đâu. Cách xử lý bằng CSS thuần là ước lượng một `max-height` đủ lớn, và cách đó luôn cho ra thời gian mở lệch với thời gian đóng.

`motion` giải quyết bằng cách đo: nó tạm đặt phần tử ở chiều cao tự nhiên, đọc số pixel thật, rồi chạy animation tới con số đó. `overflow-hidden` là bắt buộc — không có nó, nội dung tràn ra ngoài khung đang co lại và bạn thấy chữ đè lên phần dưới trong suốt quãng đường.

`initial={false}` trên `AnimatePresence` nói: đừng chạy animation ở lần render đầu tiên. Không có nó, panel sẽ "mở ra" một lần lúc trang vừa tải dù nó đang đóng, vì `AnimatePresence` coi trạng thái ban đầu là một lần xuất hiện.

Và một chi tiết mà mục 30.1 đã hứa: `advancedOpen` là `useState` thường, không nằm trên URL. "Panel đang mở hay đóng" không phải thứ ai muốn gửi cho bạn bè, và đưa nó lên URL chỉ thêm rác.

---

## 30.8 Cursor pagination: vì sao `skip: 2000` vẫn bắt Postgres đọc 2000 row

Đây là mục có nội dung kỹ thuật nặng nhất chương, và nó trả lời một câu hỏi mà nhiều người viết web nhiều năm vẫn chưa gặp.

Hàm truy vấn danh sách nằm ở tầng service, và comment đầu hàm nói thẳng lý do:

```ts
// src/server/services/items.ts
/**
 * Danh sách tin có lọc và phân trang bằng cursor.
 *
 * Vì sao cursor mà không phải offset: với `skip: 2000`, Postgres vẫn phải đọc
 * và bỏ đi 2000 row. Cursor dùng index trên `createdAt` nên chi phí không đổi
 * theo độ sâu trang. Đổi lại, cursor không nhảy thẳng tới "trang 47" được —
 * điều mà giao diện cuộn vô hạn của trang feed không cần.
 */
export async function listItems(filter: ItemFilter) {
```

**Cách offset hoạt động, và vì sao nó chậm dần.** Câu lệnh `SELECT ... ORDER BY "createdAt" DESC LIMIT 18 OFFSET 2000` yêu cầu database bỏ qua 2000 row đầu rồi lấy 18 row tiếp. Chữ "bỏ qua" nghe như database nhảy thẳng tới row thứ 2001, nhưng nó không làm được như vậy. Để biết row nào là row thứ 2001 *theo thứ tự đã sắp*, nó phải đi qua 2000 row trước đó. Đọc chúng, sắp chúng, rồi vứt chúng đi. Công việc bị vứt bỏ tăng tuyến tính theo độ sâu trang: trang 2 rẻ, trang 50 đắt gấp năm mươi lần, và trang 500 thì người dùng ngồi chờ.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn cần đọc trang 300 của một cuốn sách không đánh số trang. Cách thứ nhất: mở từ trang đầu, lật từng tờ, đếm tới 300. Muốn đọc trang 301 hôm sau, bạn lại đếm từ đầu. Cách thứ hai: kẹp một mẩu giấy vào đúng chỗ đang đọc. Hôm sau mở ngay chỗ kẹp và đọc tiếp. Cách thứ hai nhanh như nhau dù bạn đang ở trang 3 hay trang 3000. Đổi lại, nó chỉ cho bạn *đọc tiếp*, không cho bạn nhảy thẳng tới trang 700 mà chưa bao giờ đọc tới đó. Mẩu giấy kẹp là cursor.

**Còn một vấn đề nữa của offset, và nó tệ hơn chuyện chậm.** Giả sử người dùng đang xem trang 1 gồm 18 tin mới nhất. Trong lúc họ đọc, có ba người đăng tin mới. Người dùng bấm sang trang 2, tức là `OFFSET 18`. Nhưng 18 row đầu bây giờ là ba tin mới cộng 15 tin cũ, nên `OFFSET 18` bắt đầu từ tin thứ 16 của trang 1 cũ. Người dùng nhìn thấy ba tin lặp lại. Nếu thay vì đăng thêm mà có ba tin bị xoá, họ sẽ *mất* ba tin mà không bao giờ biết. Trong một feed sắp theo thời gian và có người ghi liên tục, offset không chỉ chậm mà còn cho kết quả sai.

Cursor không có vấn đề đó, vì nó không đếm vị trí. Nó nói "lấy các row đứng sau row có id này theo thứ tự đã sắp". Row đó vẫn ở đúng chỗ của nó dù có bao nhiêu row mới được chèn vào phía trước.

**Cài đặt trong Prisma.**

```ts
// src/server/services/items.ts
  const take = filter.take
  const rows = await db.item.findMany({
    where,
    select: itemCardSelect,
    orderBy: filter.sort === 'oldest' ? { createdAt: 'asc' } : { createdAt: 'desc' },
    take: take + 1,
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
  })

  const hasMore = rows.length > take
  return {
    items: hasMore ? rows.slice(0, take) : rows,
    nextCursor: hasMore ? rows[take - 1]!.id : null,
  }
```

**`take: take + 1` — mẹo lấy dư một row.** Trang cần 18 tin, nhưng truy vấn lấy 19. Row thứ 19 không bao giờ được hiển thị; nó chỉ để trả lời câu hỏi "còn nữa không". Nếu database trả về đủ 19 row thì chắc chắn còn ít nhất một row nữa ở phía sau. Nếu nó chỉ trả về 15 thì đây là trang cuối. Cách này rẻ hơn hẳn so với chạy thêm một câu `COUNT(*)` để đếm tổng — mà một `COUNT(*)` trên bảng lớn với điều kiện lọc cũng chính là loại truy vấn phải quét nhiều row.

**`cursor: { id: filter.cursor }, skip: 1`.** Prisma nhận `cursor` là row *bắt đầu từ đó*, tính cả chính nó. Ta đã hiển thị row đó ở trang trước rồi, nên `skip: 1` bỏ nó đi. Đây là chỗ duy nhất trong dự án dùng `skip`, và nó luôn là 1 — khác hẳn `skip: 2000` của offset pagination.

**Cú pháp `...(filter.cursor ? {...} : {})`.** Toán tử ba ngôi trả về một object rồi trải nó vào object cha. Khi `filter.cursor` là `undefined` thì object rỗng được trải vào và không thêm thuộc tính nào. Cách này gọn hơn việc dựng một object rồi gán thuộc tính có điều kiện, và nó giữ được toàn bộ lời gọi trong một biểu thức duy nhất.

**`rows[take - 1]!.id` là cursor cho lần gọi sau.** Chú ý chỉ số: `take - 1` là row cuối cùng *được hiển thị*, không phải row thứ 19 lấy dư. Lấy nhầm row 19 làm cursor thì trang sau bắt đầu từ row 20 và bạn mất đúng một tin ở mỗi ranh giới trang — loại lỗi mà không ai phát hiện cho tới khi có người tìm mãi không thấy tin của mình.

**Điều kiện tiên quyết mà mọi người quên.** Cursor pagination chỉ đúng khi thứ tự sắp xếp là **ổn định và duy nhất**. Ở đây sắp theo `createdAt`, và về lý thuyết hai tin có thể được tạo trong cùng một mili giây. Khi đó thứ tự giữa hai tin ấy không xác định, và cursor có thể nhảy qua một trong hai. Với một trường học thì xác suất đó gần bằng không; với một hệ thống ghi hàng nghìn row mỗi giây thì cách xử lý đúng là sắp theo cặp `[{ createdAt: 'desc' }, { id: 'desc' }]` để phá thế hoà.

> **ĐÁNH ĐỔI.** Cursor pagination đổi khả năng nhảy trang lấy chi phí không đổi. Bạn không dựng được thanh "1 2 3 … 47" với cursor, vì để biết trang 47 bắt đầu ở đâu thì phải đi qua 46 trang trước. Giao diện cuộn vô hạn của feed không cần điều đó, nên đổi như vậy là lãi ròng. Nhưng khu admin thì khác: ở đó người quản trị cần nhảy tới đúng một trang, cần biết tổng số bản ghi, và số row thì nhỏ hơn nhiều. Đó là lý do bảng trong `src/components/admin/` dùng offset — không phải vì ai đó quên, mà vì bài toán khác.

---

## 30.9 `/api/items`: vì sao chỗ này là Route Handler chứ không phải Server Action

Cả dự án dùng Server Actions cho mọi thao tác ghi. Trang này là ngoại lệ, và comment đầu file nói rõ vì sao:

```ts
// src/app/api/items/route.ts
/**
 * src/app/api/items/route.ts
 *
 * Route Handler trả JSON cho phần cuộn vô hạn ở trang danh sách.
 *
 * Vì sao chỗ này dùng Route Handler chứ không dùng Server Action như mọi chỗ
 * khác: Server Action là POST và không cache được. Danh sách tin là dữ liệu
 * đọc, gọi rất nhiều lần, và cùng một bộ lọc luôn cho cùng kết quả trong vài
 * giây — đúng thứ mà GET có cache sinh ra để phục vụ.
 */
```

Lập luận nằm ở bản chất của hai phương thức HTTP. `POST` mang nghĩa "tôi muốn thay đổi thứ gì đó", và không tầng hạ tầng nào — trình duyệt, CDN, proxy — được phép cache một `POST`, vì cache một thao tác thay đổi là chuyện vô nghĩa. `GET` mang nghĩa "cho tôi xem", và mọi tầng đều được phép giữ bản sao.

Lấy trang tiếp theo của một danh sách là đọc thuần tuý. Cùng một bộ lọc, cùng một cursor, trong vài giây, luôn cho cùng kết quả. Đưa nó qua `POST` là tự tay vứt đi một tầng tối ưu miễn phí.

```ts
// src/app/api/items/route.ts
  const result = await listItems(parsed.data)

  return NextResponse.json(result, {
    headers: {
      // Cho phép CDN giữ bản sao 15 giây, và phục vụ bản cũ thêm 60 giây nữa
      // trong lúc lấy bản mới. Người dùng không bao giờ phải chờ.
      'cache-control': 'public, s-maxage=15, stale-while-revalidate=60',
    },
  })
```

Ba phần của header đó, mỗi phần một việc. `public` cho phép cả tầng chia sẻ — CDN, proxy — giữ bản sao, không chỉ trình duyệt của một người. `s-maxage=15` nói với CDN: bản sao này tươi trong 15 giây, cứ trả nó cho mọi người hỏi. `stale-while-revalidate=60` là phần hay nhất: sau khi hết 15 giây, CDN vẫn được phép trả bản cũ thêm 60 giây nữa, *đồng thời* âm thầm đi lấy bản mới ở nền. Người dùng không bao giờ phải chờ một lần làm mới cache. Đây chính là cơ chế mà `revalidate = 30` ở Chương 29 dùng, chỉ khác là nói bằng ngôn ngữ HTTP thay vì bằng cấu hình Next.

Hai chi tiết còn lại của file:

```ts
// src/app/api/items/route.ts
  const limit = await checkRateLimit('search', `ip:${ip}`, rules.rateLimit.search)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Bạn tìm kiếm hơi nhanh. Thử lại sau một chút.' },
      {
        status: 429,
        headers: { 'retry-after': String(Math.ceil((limit.resetAt - Date.now()) / 1000)) },
      },
    )
  }
```

Rate limit chặn một người gọi endpoint này quá nhiều lần. Mã `429 Too Many Requests` là mã đúng, và header `retry-after` nói cho phía gọi biết chờ bao nhiêu giây — thông tin mà một client viết đàng hoàng sẽ dùng thay vì thử lại ngay. Câu thông báo viết bằng tiếng Việt vì nó có thể hiện lên trước mắt người dùng.

Rate limit cũng là chỗ của lỗi thật số 5 trong danh sách của dự án, dù ở một endpoint khác: giới hạn 8 lần đăng nhập trong 15 phút là con số đúng với người thật và sai với máy — bộ test end-to-end đăng nhập hàng chục lần trong vài phút và bị chính hệ thống chặn. Bài học chung: mọi ngưỡng đặt theo hành vi người thật đều phải có đường thoát cho môi trường test.

Và phần validate, dùng `safeParse` thay vì `parse` như ở trang:

```ts
// src/app/api/items/route.ts
  const parsed = itemFilterSchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Tham số lọc không hợp lệ.' }, { status: 400 })
  }
```

`Object.fromEntries(url.searchParams)` đổi đối tượng tham số thành một object thường để Zod đọc được. `safeParse` không ném lỗi mà trả về một object có `success`, nên bạn kiểm được rồi trả `400` với một thông báo đọc được — đúng thứ một API nên làm.

---

## 30.10 `IntersectionObserver`, và vì sao không dùng sự kiện `scroll`

Cuộn tới đáy thì tải thêm. Cách làm mà ai cũng nghĩ tới đầu tiên là nghe sự kiện `scroll` rồi đo xem đã gần đáy chưa. Comment đầu `item-feed.tsx` nói vì sao dự án không làm vậy:

```tsx
// src/components/item/item-feed.tsx
'use client'

/**
 * src/components/item/item-feed.tsx — lưới thẻ kèm cuộn vô hạn.
 *
 * Trang đầu tiên được render ở server (đọc thẳng database), rồi component này
 * nhận nó qua props và chỉ gọi `/api/items` cho các trang sau. Nhờ vậy lần vào
 * trang đầu tiên vẫn có nội dung ngay trong HTML, tốt cho cả tốc độ lẫn SEO.
 *
 * "Cuộn tới đâu tải tới đó" được làm bằng `IntersectionObserver` chứ không phải
 * bằng sự kiện `scroll`. Khác biệt: sự kiện scroll bắn hàng trăm lần mỗi giây
 * và mỗi lần đều phải hỏi trình duyệt xem phần tử ở đâu — một phép đo buộc
 * trình duyệt tính lại layout. IntersectionObserver báo đúng một lần, khi phần
 * tử thật sự đi vào tầm nhìn.
 */
```

Vấn đề của `scroll` không phải là số lần nó bắn, mà là **thứ bạn buộc phải làm trong mỗi lần bắn**. Để biết đã gần đáy chưa, bạn phải gọi `getBoundingClientRect()` hoặc đọc `offsetTop`. Những phép đo đó buộc trình duyệt phải tính lại bố cục ngay tại chỗ, vì nó không được phép trả về một con số cũ. Hiện tượng đó có tên: *layout thrashing* — đọc và ghi bố cục xen kẽ nhau khiến trình duyệt phải tính lại liên tục. Trên một trang có bốn mươi thẻ, mỗi lần tính lại là một khoảng thời gian mà khung hình không được vẽ, và người dùng thấy trang giật đúng lúc họ đang cuộn.

`IntersectionObserver` đảo ngược quan hệ. Bạn không hỏi trình duyệt; bạn đăng ký một phần tử và một điều kiện, rồi trình duyệt gọi bạn khi điều kiện xảy ra. Phép kiểm được làm ở tầng dưới, nơi trình duyệt đã có sẵn thông tin bố cục và không phải tính thêm gì.

```tsx
// src/components/item/item-feed.tsx
  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !cursor) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore()
      },
      // Bắt đầu tải khi còn cách đáy 600px, để người dùng không nhìn thấy
      // khoảng trống chờ.
      { rootMargin: '600px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [cursor, loadMore])
```

**Sentinel là một phần tử rỗng.** Nó nằm ở cuối danh sách:

```tsx
// src/components/item/item-feed.tsx
      <div ref={sentinelRef} className="h-px" aria-hidden />
```

Cao đúng một pixel, không có nội dung, có `aria-hidden` để screen reader bỏ qua. Vai trò duy nhất của nó là một cái mốc để quan sát. Kỹ thuật này gọn hơn hẳn việc quan sát chính thẻ cuối cùng, vì thẻ cuối cùng thay đổi mỗi lần tải thêm, còn sentinel thì đứng yên.

**`rootMargin: '600px'` là chi tiết dễ bỏ qua nhất và quan trọng nhất về mặt trải nghiệm.** Nó nới vùng quan sát ra thêm 600 pixel về mọi phía. Nghĩa là observer bắn khi sentinel còn cách mép dưới màn hình 600 pixel — tức là trước khi người dùng nhìn thấy nó. Đến lúc họ cuộn tới nơi thì lô tin mới đã về. Đặt `rootMargin: '0px'` thì việc tải chỉ bắt đầu khi người dùng đã chạm đáy, và họ nhìn thấy một khoảng trống kèm vòng xoay ở mỗi lô — đúng thứ khiến cuộn vô hạn bị chê là giật cục.

**`if (!node || !cursor) return`.** Khi `cursor` là `null` thì không còn trang nào để tải, nên effect thoát sớm và không đăng ký observer nào. Không có dòng này, observer vẫn bắn ở đáy trang, `loadMore` vẫn được gọi, và nó thoát ngay ở dòng đầu — chạy đúng nhưng phí.

**`return () => observer.disconnect()`.** Cùng quy tắc cleanup của Chương 27 và Chương 29. `IntersectionObserver` giữ tham chiếu tới cả node DOM lẫn hàm callback; không ngắt kết nối thì cả hai không được thu hồi.

Hàm `loadMore` có hai chi tiết đáng học:

```tsx
// src/components/item/item-feed.tsx
  const loadMore = useCallback(async () => {
    if (!cursor || loading) return
    setLoading(true)
    try {
      const params = new URLSearchParams(searchParams.toString())
      params.set('cursor', cursor)
      const response = await fetch(`/api/items?${params.toString()}`)
      if (!response.ok) return
      const data = (await response.json()) as { items: ItemCardData[]; nextCursor: string | null }
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id))
        return [...prev, ...data.items.filter((i) => !seen.has(i.id))]
      })
      setCursor(data.nextCursor)
    } finally {
      setLoading(false)
    }
  }, [cursor, loading, searchParams])
```

**`if (!cursor || loading) return` là guard chống gọi chồng.** Observer có thể bắn hai lần rất gần nhau — người dùng cuộn nhanh rồi cuộn lại, hoặc trang bị resize. Không có guard, hai `fetch` cùng cursor chạy song song và cùng một lô tin được thêm hai lần.

**Khử trùng bằng `Set` là lớp bảo vệ thứ hai.** Ngay cả khi guard bị lọt — chẳng hạn vì có ai đó vừa xoá một tin, làm cursor trỏ vào giữa một tập kết quả đã đổi — thì phép lọc theo `id` đã thấy vẫn chặn được thẻ lặp. Hai lớp cho cùng một vấn đề, và cả hai đều rẻ. Với một danh sách hiển thị, thẻ lặp không phải lỗi nghiêm trọng, nhưng React sẽ cảnh báo về `key` trùng và người dùng sẽ nghĩ hệ thống hỏng.

**`setItems((prev) => ...)` dùng dạng hàm.** Nếu viết `setItems([...items, ...data.items])`, biến `items` là giá trị đã bị "đóng băng" tại thời điểm hàm `loadMore` được tạo ra, và với hai lời gọi gần nhau thì lời gọi thứ hai ghi đè kết quả của lời gọi thứ nhất. Dạng hàm luôn nhận giá trị mới nhất.

**`finally` thay vì đặt `setLoading(false)` ở cuối `try`.** Nếu `fetch` ném lỗi mạng, khối `try` thoát ngay và `loading` kẹt ở `true` vĩnh viễn — nghĩa là cuộn vô hạn chết hẳn cho tới khi tải lại trang. `finally` chạy dù có lỗi hay không.

---

## 30.11 Câu chuyện thật: effect đồng bộ state theo props, và `key` như một cơ chế

Đây là mục quan trọng nhất chương về mặt cách nghĩ, và nó bắt đầu từ một câu hỏi rất tự nhiên.

`ItemFeed` nhận `initialItems` qua props và cất vào state:

```tsx
// src/components/item/item-feed.tsx
  const [items, setItems] = useState(initialItems)
  const [cursor, setCursor] = useState(initialCursor)
```

Nó phải cất vào state, vì cuộn vô hạn sẽ thêm tin vào danh sách đó. Nhưng bây giờ có vấn đề: khi người dùng đổi bộ lọc, server trả về một trang đầu *khác*, và `initialItems` đổi. `useState` chỉ dùng tham số của nó ở lần render đầu tiên, nên `items` vẫn giữ danh sách cũ. Giao diện hiện tin của bộ lọc cũ dưới một bộ lọc mới.

Cách sửa mà ai cũng nghĩ ra đầu tiên, và bản đầu của file này đúng là đã viết như vậy:

```tsx
// BẢN CŨ — không dùng. Viết ra để đối chiếu.
useEffect(() => {
  setItems(initialItems)
  setCursor(initialCursor)
}, [initialItems, initialCursor])
```

Đoạn đó chạy. Nó không gây lỗi nào bạn nhìn thấy được ngay. Và nó có ba vấn đề.

**Vấn đề thứ nhất: một lần vẽ thừa với dữ liệu sai.** React render component với props mới nhưng state cũ, vẽ ra màn hình, *rồi* mới chạy effect, rồi vẽ lại. Trong một frame, người dùng nhìn thấy tin của bộ lọc cũ. Trên máy nhanh thì đó là một cái nháy; trên điện thoại tầm trung thì đó là một cái nháy nhìn thấy được.

**Vấn đề thứ hai: nó chỉ đồng bộ những gì bạn nhớ liệt kê.** `ItemFeed` có bốn thứ trong state: `items`, `cursor`, `loading`, và cái `sentinelRef`. Effect ở trên đồng bộ hai cái đầu. Còn `loading`? Nếu người dùng đổi bộ lọc đúng lúc một lô đang tải, `loading` vẫn là `true` và vòng xoay ở đáy trang không bao giờ tắt. Mỗi lần bạn thêm một state mới vào component, bạn phải nhớ thêm nó vào effect đồng bộ — và cái phải-nhớ đó là chỗ mọi lỗi sinh ra.

**Vấn đề thứ ba, sâu nhất: nó mô tả sai chuyện đang xảy ra.** Khi bộ lọc đổi, đây không phải "cùng một danh sách với nội dung mới". Đây là một danh sách khác hẳn: khác dữ liệu, khác cursor, khác trạng thái tải. Cái duy nhất giống nhau là nó vẫn trông như một cái lưới thẻ. Đồng bộ từng field là cách vá víu để một vật cũ giả vờ thành một vật mới.

Cách của bản hiện tại được ghi thẳng vào chỗ mà lẽ ra effect từng nằm — một comment đứng thay cho code:

```tsx
// src/components/item/item-feed.tsx
  /*
   * Không có effect nào để "đồng bộ state theo props" ở đây, và đó là chủ đích.
   *
   * Khi bộ lọc đổi, server trả về một trang đầu khác, nên `items` và `cursor`
   * phải quay về giá trị mới. Cách hiển nhiên là một effect gọi `setItems`.
   * Cách đúng hơn là **cho component chết đi rồi sinh lại**: trang gọi nó
   * truyền `key` gắn với bộ lọc (xem `src/app/(app)/tin/page.tsx`), và React
   * tự dựng lại component với state khởi tạo mới.
   *
   * Ít code hơn, không có render thừa, và không có khoảnh khắc nào state cũ
   * còn nằm cạnh props mới.
   */
```

Và ở phía trang:

```tsx
// src/app/(app)/tin/page.tsx
          {/* `key` gắn với bộ lọc: đổi bộ lọc thì React dựng lại ItemFeed từ
              đầu thay vì đồng bộ state cũ theo props mới. */}
          <ItemFeed key={JSON.stringify(raw)} initialItems={items} initialCursor={nextCursor} />
```

### `key` là một cơ chế, không phải một mẹo

Phần lớn tài liệu giới thiệu `key` trong ngữ cảnh danh sách: "khi `map` qua một mảng, nhớ thêm `key`". Cách giới thiệu đó khiến người ta tưởng `key` là một yêu cầu hình thức của việc render danh sách. Nó không phải.

`key` là câu trả lời cho một câu hỏi mà React phải đặt ra ở mỗi lần render: **phần tử này ở lần render mới có phải cùng một vật với phần tử ở lần render cũ không?**

Câu hỏi đó quan trọng vì câu trả lời quyết định số phận của state. Nếu là cùng một vật, React giữ nguyên node DOM, giữ nguyên mọi `useState`, mọi `useRef`, mọi effect đang chạy, và chỉ cập nhật những props đã đổi. Nếu là vật khác, React tháo hẳn cái cũ — chạy mọi hàm cleanup, vứt bỏ mọi state — rồi dựng cái mới từ đầu.

Không có `key`, React trả lời câu hỏi đó bằng **vị trí trong cây**: cùng một chỗ, cùng một loại component, thì coi là cùng một vật. Với `key`, chính bạn trả lời: cùng `key` thì cùng vật, khác `key` thì khác vật, bất kể vị trí.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Một lớp học có bảng phân công trực nhật treo trên tường, ghi theo vị trí chỗ ngồi: bàn một, bàn hai, bàn ba. Nếu học sinh đổi chỗ, bảng phân công không đổi theo người mà đổi theo bàn — bạn ngồi vào bàn hai thì nhận việc của bàn hai, kể cả khi hôm qua bạn ngồi bàn năm. Bây giờ đổi cách ghi: bảng ghi theo tên học sinh. Ai ngồi đâu cũng mang theo phần việc của mình. `key` chính là việc chuyển từ "ghi theo chỗ ngồi" sang "ghi theo tên". Và ở đây ta dùng nó theo hướng ngược lại: đổi tên đi để mọi người hiểu rằng đây là một học sinh khác, cần một bảng phân công mới hoàn toàn.

**`key={JSON.stringify(raw)}` làm gì.** `raw` là object tham số đã `await` từ `searchParams`. `JSON.stringify` biến nó thành một chuỗi. Bộ lọc không đổi thì chuỗi không đổi, React coi là cùng component, và mọi tin đã cuộn tới được giữ nguyên. Bộ lọc đổi thì chuỗi đổi, React tháo `ItemFeed` cũ — hàm cleanup của `IntersectionObserver` chạy, observer ngắt kết nối — rồi dựng một `ItemFeed` mới với `useState(initialItems)` nhận đúng danh sách mới. Không có render trung gian nào có state cũ.

Cùng một `key` cũng được đặt trên `Suspense` bao ngoài, để khung chờ hiện lại khi bộ lọc đổi thay vì giữ nội dung cũ trên màn hình.

**Giới hạn của kỹ thuật này, nói thẳng.** `JSON.stringify` của một object phụ thuộc thứ tự khoá. Hai URL `?kind=LOST&color=BLUE` và `?color=BLUE&kind=LOST` cho ra hai chuỗi khác nhau, nên React dựng lại component dù bộ lọc thực chất giống hệt. Hậu quả là một lần dựng lại thừa trong một trường hợp mà người dùng thật gần như không tạo ra. Nếu chuyện đó thành vấn đề, cách sửa là sắp khoá trước khi stringify. Ở đây dự án chấp nhận, và ghi nhận rằng mình đang chấp nhận.

**Khi nào effect đồng bộ state theo props là đúng?** Gần như không bao giờ. Ba hướng nên thử trước, theo thứ tự. Một: tính giá trị đó trong lúc render thay vì lưu vào state — đúng cái mà `Counter` ở Chương 27 làm với biến `shown`. Hai: dùng `key` để dựng lại component, như ở đây. Ba: nâng state lên component cha, để chỉ có một nguồn sự thật thay vì hai bản sao cần đồng bộ. Chỉ khi cả ba đều không dùng được thì effect mới là câu trả lời, và khi đó bạn nên viết một comment giải thích vì sao.

> **DỪNG LẠI VÀ THỬ.** Mở `src/app/(app)/tin/page.tsx`, xoá `key={JSON.stringify(raw)}` khỏi thẻ `<ItemFeed>` (giữ nguyên cái trên `<Suspense>`). Lưu, mở `/tin`, cuộn xuống cho tải thêm vài lô, rồi bấm tab "Đồ bị mất". Bạn sẽ thấy danh sách cũ vẫn nằm nguyên đó — kể cả những tin không thuộc bộ lọc mới — vì `useState(initialItems)` chỉ chạy một lần và không ai bảo React dựng lại. Bây giờ trả `key` về, thử lại. Năm phút này dạy `key` tốt hơn bất cứ đoạn giải thích nào, kể cả đoạn ở trên.

---

## 30.12 `ItemCard` là Server Component, và số học của quyết định đó

Thẻ hiển thị một tin là component được render nhiều nhất trong cả sản phẩm. Comment đầu file nói rõ nó được thiết kế quanh đúng sự thật đó:

```tsx
// src/components/item/item-card.tsx
/**
 * src/components/item/item-card.tsx — thẻ hiển thị một tin trong danh sách.
 *
 * Đây là component được render nhiều nhất trong cả sản phẩm, nên nó cố ý là
 * **Server Component**: không `'use client'`, không state, không hook. Một
 * trang 18 thẻ vì vậy không gửi thêm một dòng JavaScript nào xuống trình duyệt.
 *
 * Hiệu ứng hover được làm bằng CSS thuần (`glass-hover`, `border-glow` trong
 * globals.css) chứ không bằng Framer Motion — cùng kết quả, không tốn JS.
 */
```

Nhưng khoan — `ItemFeed` là Client Component, và nó render `ItemCard` bên trong. Vậy `ItemCard` có bị kéo sang phía client không?

Có, trong trường hợp này. Đây là chỗ cần chính xác, vì có hai tình huống khác nhau và người ta hay lẫn.

Tình huống thứ nhất, ở trang chủ Chương 29: `<StaggerItem><ItemCard item={item} /></StaggerItem>`. Ở đây `ItemCard` được render bởi một Server Component (`page.tsx`) rồi truyền vào Client Component dưới dạng `children`. Nó vẫn render ở server, và chỉ kết quả đã dựng mới đi xuống.

Tình huống thứ hai, trong `ItemFeed`: `items.map(...)` chạy *bên trong* Client Component, nên `ItemCard` bị import vào bundle client và render ở đó. Không có cách nào khác, vì danh sách chỉ tồn tại sau khi `fetch` trả về ở trình duyệt.

Vậy quyết định "không `'use client'`" còn ý nghĩa gì? Còn, và nhiều hơn bạn tưởng.

**Thứ nhất, nó giữ được lối vào ở trang chủ.** Nếu `item-card.tsx` có `'use client'`, thì cả tám thẻ trên trang chủ cũng bị kéo sang client, dù ở đó không cần một dòng JavaScript nào.

**Thứ hai, nó ép mọi hiệu ứng phải làm bằng CSS.** Một component không có hook thì không thể có `onMouseEnter` để đổi state hover. Nhìn cách thẻ xử lý hover:

```tsx
// src/components/item/item-card.tsx
          <Image
            src={image.url}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
            placeholder={image.blurDataUrl ? 'blur' : 'empty'}
            blurDataURL={image.blurDataUrl ?? undefined}
          />
```

`group-hover:scale-[1.06]` phóng ảnh lên 6% khi chuột vào thẻ cha mang class `group`. Toàn bộ do CSS, không có state, không có event handler. Cùng kết quả với một `useState(false)` cộng `onMouseEnter` cộng `onMouseLeave`, nhưng không tốn một byte JavaScript và không tốn một lần render nào. Với mười tám thẻ trên màn hình, khác biệt là mười tám component không phải render lại mỗi lần chuột đi qua.

**Thứ ba, nó chặn được sự trôi dạt.** Một file không có `'use client'` là một lời cam kết mà lần thêm hook đầu tiên sẽ phá vỡ, và người phá vỡ sẽ phải gõ thêm một dòng directive — đủ để họ dừng lại và tự hỏi có cách nào khác không.

Ba chi tiết khác trong thẻ đáng nhắc.

`sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"` nói cho trình duyệt biết thẻ này sẽ rộng bao nhiêu ở từng cỡ màn hình, để nó chọn đúng biến thể ảnh trong `srcset` mà `next/image` sinh ra. Thiếu thuộc tính này, trình duyệt giả định ảnh rộng bằng cả màn hình và tải bản lớn nhất — trên điện thoại, đó là tải thừa gấp nhiều lần cho mười tám thẻ.

`placeholder={image.blurDataUrl ? 'blur' : 'empty'}` hiện một phiên bản mờ 16 pixel trong lúc ảnh thật tải. Ảnh mờ đó được sinh sẵn lúc upload và lưu trong database, nên nó có mặt ngay trong HTML đầu tiên. Chương 33 nói về khâu sinh nó.

`className="stretched-link"` trên thẻ `<Link>` bọc tiêu đề là một class tự viết làm vùng bấm phủ kín cả thẻ. Nhờ vậy người dùng bấm vào bất cứ đâu trên thẻ cũng mở được tin, nhưng thứ thật sự nhận focus khi đi bằng phím Tab vẫn là một link duy nhất có nội dung đọc được — thay vì cả thẻ trở thành một vùng bấm không tên.

> **TỪ HỆ THỐNG THẬT.** `ItemCardSkeleton` nằm cùng file ở cuối `src/components/item/item-card.tsx`, và comment của nó ghi: *"Giữ đúng kích thước thẻ thật để trang không nhảy."* Nó dùng `aspect-[4/3]` cho khối ảnh, đúng bằng tỉ lệ của thẻ thật, và số dòng chữ giả cũng khớp. Đặt hai component cạnh nhau trong một file là có chủ đích: khi ai đó đổi bố cục thẻ thật, khung chờ nằm ngay dưới mắt và khả năng bị quên giảm hẳn. Cùng một lý do khiến `Badge` và `Skeleton` ở chung `primitives.tsx` trong Chương 26.

---

## 30.13 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào bạn phải mở sách mới trả lời được thì đọc lại cả mục đó.

1. Nêu ba lợi ích của việc đặt bộ lọc lên URL. Lợi ích thứ tư không ghi trong comment là gì, và vì sao nó là lý do kỹ thuật nặng nhất?
2. `advancedOpen` là `useState` còn `category` thì nằm trên URL. Nêu phép thử để phân biệt hai loại state này.
3. Thư mục `(app)` ảnh hưởng gì tới URL? Nó tồn tại để làm gì?
4. Vì sao `searchParams` trong Next 16 là một Promise? Framework được lợi gì từ thay đổi đó?
5. `itemFilterSchema` chặn ba nhóm tình huống. Kể tên từng nhóm và cho một ví dụ URL cụ thể cho mỗi nhóm.
6. `take: z.coerce.number().int().min(1).max(48).default(18)` — mỗi mắt xích chặn gì? Bỏ `.max(48)` thì chuyện gì xảy ra?
7. Vì sao trang dùng `parse` còn route handler dùng `safeParse`?
8. Trong `setParam`, `params.delete('cursor')` chặn lỗi gì? Mô tả triệu chứng người dùng gặp nếu thiếu nó.
9. `router.replace` khác `router.push` ở chỗ nào? Nêu hậu quả cụ thể nếu ô tìm kiếm dùng `push`.
10. `{ scroll: false }` sửa hành vi gì? Vì sao mặc định của Next lại là cuộn lên đầu?
11. `useTransition` cho bạn thứ gì mà `useState` không cho? Giá trị `pending` được dùng vào việc gì trong file này?
12. Giải thích cơ chế debounce bằng hai dòng `setTimeout` và `clearTimeout`. Vì sao hẹn giờ không bao giờ nổ khi người dùng đang gõ liên tục?
13. Dòng `if (query === current) return` chặn vòng lặp nào? Vẽ lại vòng lặp đó bằng lời.
14. Vì sao `setParam` phải nằm trong `useCallback`? Bỏ `useCallback` đi thì debounce hỏng thế nào?
15. Vì sao `useSearchParams` bắt buộc phải nằm trong `Suspense`? Lỗi xuất hiện ở lệnh nào — `dev` hay `build`?
16. `OFFSET 2000` bắt Postgres làm gì? Nêu vấn đề thứ hai của offset, cái tệ hơn chuyện chậm.
17. `take: take + 1` để làm gì? Vì sao cách này rẻ hơn chạy thêm một `COUNT(*)`?
18. Cursor pagination cần điều kiện tiên quyết nào về thứ tự sắp xếp? Chuyện gì xảy ra nếu điều kiện đó không thoả?
19. Vì sao `/api/items` là `GET` chứ không phải Server Action? Giải thích ba phần của header `cache-control` trong file đó.
20. Sự kiện `scroll` gây ra vấn đề gì mà `IntersectionObserver` không gây ra? Tên của hiện tượng đó là gì?
21. `rootMargin: '600px'` cải thiện trải nghiệm thế nào? Đặt `'0px'` thì người dùng thấy gì?
22. `loadMore` có hai lớp chống thẻ lặp. Kể cả hai, và nói lớp nào bắt được trường hợp nào.
23. Nêu ba vấn đề của effect đồng bộ state theo props. Vấn đề nào là vấn đề về cách nghĩ chứ không phải về hiệu năng?
24. `key` trả lời câu hỏi gì của React? Không có `key` thì React trả lời câu hỏi đó bằng gì?
25. Nêu giới hạn của `key={JSON.stringify(raw)}`. Trong tình huống nào nó dựng lại component một cách thừa thãi?
26. `ItemCard` không có `'use client'`, nhưng khi nằm trong `ItemFeed` nó vẫn chạy ở client. Vậy quyết định đó còn ý nghĩa gì? Nêu ba lý do.
27. `sizes` trên `next/image` để làm gì? Bỏ nó đi thì người dùng điện thoại chịu thiệt thế nào?

---

## 30.14 Prompt cho chương này

### Prompt 1 — Thêm một bộ lọc mới, giữ nguyên quy ước state-trên-URL

```text
# ROLE
Bạn là frontend engineer làm việc với Next.js App Router và Zod.
Bạn sửa code tối thiểu, không refactor những phần không được yêu cầu,
và luôn giữ nguyên quy ước state nằm trên URL của dự án.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và nhặt được đồ trong trường.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7.10,
PostgreSQL 17, Zod 4, Tailwind CSS 4.3, gói chuyển động "motion" 13.1.1
(import từ 'motion/react', KHÔNG phải 'framer-motion').
Ba file liên quan, dán nguyên văn ở cuối prompt này:
  src/lib/validation.ts             chứa itemFilterSchema và type ItemFilter
  src/server/services/items.ts      chứa listItems(filter) dựng Prisma.ItemWhereInput
  src/components/item/item-filters.tsx  thanh lọc phía client
Quy ước bắt buộc của trang này:
  - MỌI điều kiện lọc nằm trên URL, đọc bằng useSearchParams, ghi bằng router.replace
  - hàm setParam đã có sẵn trong item-filters.tsx: setParam(key, value | null),
    nó tự xoá tham số khi value rỗng và tự xoá cursor
  - mọi tham số phải đi qua itemFilterSchema trước khi tới Prisma
  - giá trị mặc định khai bằng .default() trong schema, không viết ?? ở tầng dưới
Model Item trong Prisma có các trường: id, publicId, kind, status, title, description,
category, colorTag, brand, approximateValue, isSensitive, locationId, occurredAt,
createdAt, expiresAt, viewCount, storageState.

# GOAL
Thêm một bộ lọc mới tên "hasImage" cho phép lọc chỉ những tin có ảnh đính kèm.
Kết quả cuối cùng là ba file đã sửa: schema có field mới, listItems dựng thêm điều
kiện where, và thanh lọc có một ô chọn mới trong panel nâng cao.

# CONSTRAINTS
- Cấm thêm useState cho giá trị bộ lọc mới; nó phải đọc từ useSearchParams
- Cấm gọi router.push; chỉ dùng setParam đã có
- Cấm sửa chữ ký hàm listItems và cấm đổi tên bất kỳ field nào đang có trong schema
- Cấm thêm dependency mới
- Cấm ghép chuỗi class Tailwind bằng template string
- Cấm dùng z.boolean() trực tiếp cho query string: giá trị đến từ URL luôn là chuỗi

# RULES
1. Field mới trong schema phải xử lý được ba trường hợp: không có tham số, có tham số
   hợp lệ, có tham số rác. Nói rõ bạn chọn cách nào và vì sao trong một comment.
2. Điều kiện Prisma phải dùng quan hệ images đã có trong schema, không thêm cột mới
   vào database và không viết migration.
3. Ô chọn mới đặt trong panel nâng cao, dùng component Select từ '@/components/ui/field',
   cùng khuôn với bốn ô đang có.
4. Biến activeCount đếm số bộ lọc đang bật phải tính cả bộ lọc mới.
5. Không đụng tới phần cursor pagination trong listItems.
6. Nếu bạn cho rằng cần một migration Prisma, dừng lại và nói rõ ở một dòng trước khối
   code thay vì tự viết migration.

# OUTPUT
Trả về đúng ba khối code TypeScript, mỗi khối có dòng comment đường dẫn ở đầu, và mỗi
khối chỉ chứa PHẦN ĐÃ SỬA của file đó chứ không chứa toàn bộ file. Sau ba khối, đúng
một dòng ghi URL ví dụ dùng bộ lọc mới. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có useState mới nào trong item-filters.tsx
- [ ] Không có router.push trong code trả về
- [ ] Field mới trong schema xử lý được cả ba trường hợp ở RULES số 1
- [ ] activeCount có tính bộ lọc mới
- [ ] Không có template string nào sinh ra class Tailwind
- [ ] Không có file migration nào trong câu trả lời
```

**Vì sao prompt này viết như vậy.** CONSTRAINTS "cấm thêm useState cho giá trị bộ lọc mới" là dòng quan trọng nhất, vì phản xạ mặc định của mô hình khi nghe "thêm một bộ lọc" là `const [hasImage, setHasImage] = useState(false)` — cách viết phổ biến nhất trên Internet và cũng chính là cách gây ra chuyện của Đức và Linh ở đầu chương. Dòng cấm `z.boolean()` chặn một lỗi cụ thể mà mô hình mắc gần như chắc chắn: `z.boolean()` gặp chuỗi `"true"` từ query string sẽ báo lỗi kiểu, và triệu chứng là cả trang trả về màn hình lỗi ngay khi bật bộ lọc. Việc chép nguyên chữ ký `setParam(key, value | null)` cùng mô tả hành vi của nó vào CONTEXT tiết kiệm cho bạn một vòng sửa, vì nếu chỉ nói "đã có hàm setParam" thì mô hình sẽ đoán chữ ký và thường đoán ra một hàm nhận cả object. RULES số 1 buộc mô hình nêu lựa chọn thành lời thay vì âm thầm chọn — và ba trường hợp đó chính là ba nhóm ở mục 30.3. RULES số 6 chặn một hành vi tốn kém: mô hình rất sẵn sàng viết migration thêm cột `hasImage` vào bảng, trong khi quan hệ `images` đã có sẵn câu trả lời.

### Prompt 2 — Rà soát effect đồng bộ state theo props

```text
# ROLE
Bạn là reviewer chuyên rà lỗi quản lý state trong React 19.
Bạn chỉ báo cáo thứ đọc được trực tiếp từ code đã dán, không suy đoán về file không có,
không đề xuất đổi thiết kế giao diện, không đề xuất thêm thư viện.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9.
Thư mục cần rà: (dán nguyên văn các file ở cuối prompt này).
Bốn mẫu lỗi cần tìm, chép nguyên để không phải nhớ:
  A. useEffect gọi setState để đồng bộ state theo props
     dấu hiệu: dependency array chứa một prop, thân effect chỉ gọi setState
  B. useEffect tính một giá trị suy được từ props và state hiện có, rồi lưu vào state
     dấu hiệu: giá trị có thể tính thẳng trong thân component
  C. useEffect đăng ký thứ gì đó mà không huỷ trong hàm trả về
     đối tượng cần huỷ: setTimeout, setInterval, addEventListener, IntersectionObserver,
     ResizeObserver, MutationObserver, requestAnimationFrame, EventSource, AbortController
  D. setState dạng giá trị (setX([...x, y])) ở chỗ lẽ ra phải dùng dạng hàm
     (setX(prev => [...prev, y])), tức là bên trong một async function hoặc callback
Bốn cách sửa được xếp theo thứ tự ưu tiên của dự án:
  1. tính giá trị trong lúc render, bỏ hẳn state
  2. dùng prop key để dựng lại component thay vì đồng bộ từng field
  3. nâng state lên component cha để chỉ còn một nguồn sự thật
  4. giữ effect nhưng viết comment giải thích vì sao ba cách trên không dùng được

# GOAL
Rà toàn bộ file được dán, tìm mọi trường hợp thuộc bốn mẫu A, B, C, D.
Kết quả cuối cùng là một bảng vi phạm và một patch nhỏ cho mỗi vi phạm.

# CONSTRAINTS
- Chỉ báo cáo vi phạm nhìn thấy được trong code đã dán
- Không đề xuất đổi tên component, tên prop, hay tên biến đang có
- Không đề xuất thêm thư viện quản lý state
- Không refactor cấu trúc; patch phải là thay đổi tại chỗ nhỏ nhất có thể
- Không báo cáo vấn đề về CSS, đặt tên, hay thứ tự import
- Không coi useEffect gọi API là vi phạm mẫu A hay B

# RULES
1. Bảng có đúng năm cột: File và dòng | Mẫu (A/B/C/D) | Vì sao là lỗi | Cách sửa số mấy | Patch một câu.
2. Cột "Vì sao là lỗi" phải nói ra hậu quả người dùng hoặc lập trình viên thật sự gặp,
   không được viết chung chung kiểu "không tối ưu".
3. Với mẫu A, luôn cân nhắc cách sửa số 2 trước cách sửa số 4, và nói rõ prop key
   nên gắn giá trị gì.
4. Với mẫu C, nêu đích danh đối tượng nào không được huỷ.
5. Sau bảng, với mỗi vi phạm đưa một patch dạng diff ngắn: dòng cũ dấu trừ, dòng mới
   dấu cộng, tối đa mười dòng mỗi patch.
6. Nếu một file không có vi phạm nào, ghi tên file đó vào một dòng riêng dưới bảng.
7. Không báo cáo lại những chỗ đã đúng, kể cả khi bạn thấy có cách viết hay hơn.

# OUTPUT
Trả về theo đúng thứ tự: (1) bảng Markdown năm cột; (2) danh sách patch dạng khối code
diff; (3) một dòng cuối ghi tổng số useEffect đã rà và tổng số vi phạm.
Không kèm lời dẫn, không tóm tắt mở đầu.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi dòng bảng trỏ tới một số dòng cụ thể trong code đã dán
- [ ] Không có ô "Vì sao là lỗi" nào viết chung chung
- [ ] Mọi vi phạm mẫu C đều nêu đích danh đối tượng không được huỷ
- [ ] Số patch bằng đúng số dòng của bảng
- [ ] Không có patch nào dài quá mười dòng
- [ ] Tổng số useEffect đã rà khớp với số đếm được trong code đã dán
```

**Vì sao prompt này viết như vậy.** Bốn mẫu lỗi được mô tả kèm *dấu hiệu nhận biết* chứ không chỉ tên gọi, vì "effect đồng bộ state theo props" là một khái niệm mà mô hình biết tên nhưng nhận diện không chắc tay; câu "dependency array chứa một prop, thân effect chỉ gọi setState" thì máy móc và không có chỗ cho suy diễn. Bốn cách sửa được xếp thứ tự ưu tiên ngay trong CONTEXT, và RULES số 3 nhắc lại thứ tự đó, vì nếu không nói thì mô hình chọn cách số 4 gần như mọi lần — giữ nguyên effect và thêm một comment là câu trả lời ít rủi ro nhất cho nó, và cũng là câu trả lời vô dụng nhất cho bạn. CONSTRAINTS "không coi useEffect gọi API là vi phạm" chặn một loại báo cáo nhiễu: một effect gọi `fetch` rồi `setState` thoạt nhìn khớp mẫu A, nhưng nó không đồng bộ theo props mà đang nạp dữ liệu, và một danh sách toàn báo cáo sai loại đó sẽ khiến bạn bỏ qua cả những cái đúng. Dòng EVALUATION đếm tổng số `useEffect` là phép kiểm rẻ nhất để phát hiện mô hình đã bỏ sót một file trong đống bạn dán vào.

### Prompt 3 — Viết một hook cuộn vô hạn dùng lại được

```text
# ROLE
Bạn là frontend engineer viết hook dùng chung cho một dự án React 19.
Bạn ưu tiên hook nhỏ, ít tham số, và luôn dọn dẹp mọi thứ đã đăng ký.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict.
Thư mục đích: src/hooks/. Hai hook đang có trong thư mục này:
  use-mounted.ts        dùng useSyncExternalStore để biết đã chạy ở client chưa
  use-action-result.ts  xử lý kết quả Server Action, thay cho 9 bản sao của một effect
Quy ước của thư mục:
  - mọi file bắt đầu bằng 'use client' ở dòng đầu tiên
  - mọi file có khối comment đầu file nói hook làm gì và khi nào KHÔNG nên dùng
  - tên file dạng use-xxx.ts, tên hàm export dạng useXxx
  - mọi thứ đăng ký trong useEffect phải được huỷ trong hàm trả về
Component src/components/item/item-feed.tsx hiện đang tự viết logic cuộn vô hạn:
nó có một sentinel <div ref={sentinelRef} className="h-px" aria-hidden />, một
IntersectionObserver với rootMargin '600px', một guard chống gọi chồng, và một
hàm loadMore async. Dán nguyên văn file đó ở cuối prompt này.

# GOAL
Tách phần cuộn vô hạn của item-feed.tsx thành một hook dùng lại được tên
useInfiniteScroll, đặt tại src/hooks/use-infinite-scroll.ts. Hook nhận vào một hàm
tải thêm và một cờ cho biết còn dữ liệu hay không, trả về một ref để gắn vào sentinel
cùng trạng thái đang tải. Kết quả cuối cùng là nội dung file hook mới.

# CONSTRAINTS
- Bắt buộc 'use client' ở dòng đầu tiên, trước cả khối comment
- Cấm dùng sự kiện scroll; chỉ dùng IntersectionObserver
- Cấm thêm dependency mới
- Cấm để hook tự gọi fetch: việc gọi mạng thuộc về hàm mà người dùng hook truyền vào
- Cấm bỏ guard chống gọi chồng
- Hook không quá bảy mươi dòng, không kể comment
- Mọi lời gọi hook phải nằm ở thân hàm, không nằm sau if hay sau &&

# RULES
1. Mở đầu file bằng khối comment cùng dạng với use-mounted.ts: đường dẫn, hook làm gì,
   một câu nói vì sao dùng IntersectionObserver chứ không dùng sự kiện scroll,
   và một câu nói khi nào KHÔNG nên dùng hook này.
2. Tham số rootMargin phải mở ra được nhưng có giá trị mặc định '600px', và comment
   phải nói rõ con số đó phục vụ việc gì.
3. useEffect phải huỷ observer trong hàm trả về, và phải thoát sớm khi không còn dữ liệu.
4. Trạng thái đang tải do hook tự quản lý, và phải trở về false kể cả khi hàm tải thêm
   ném lỗi.
5. Viết type tường minh cho tham số và cho giá trị trả về; cấm dùng any.
6. Nếu bạn cho rằng nên trả về một callback ref thay vì một object ref, nói rõ lý do
   ở một dòng trước khối code thay vì tự đổi.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ nội dung file hook mới, có dòng
comment đường dẫn ở đầu. Sau khối code, đúng một khối code ngắn cho thấy item-feed.tsx
sẽ gọi hook này thế nào, tối đa mười dòng. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Dòng đầu tiên của file là 'use client'
- [ ] Không có chuỗi 'scroll' nào dùng làm tên sự kiện trong file
- [ ] Không có fetch trong hook
- [ ] observer.disconnect() xuất hiện trong hàm trả về của useEffect
- [ ] Có khối try/finally hoặc tương đương để trạng thái đang tải luôn trở về false
- [ ] Không có any trong file
- [ ] Hook dưới bảy mươi dòng không kể comment
```

**Vì sao prompt này viết như vậy.** CONSTRAINTS "cấm để hook tự gọi fetch" chốt đúng ranh giới trách nhiệm mà mô hình hay vượt: nếu không nói, bạn nhận về một hook nhận URL rồi tự gọi mạng, và nó chỉ dùng được cho đúng một endpoint. Hook nhận một hàm thì dùng được ở mọi chỗ. Dòng "cấm dùng sự kiện scroll" cùng dòng EVALUATION tương ứng là hai vòng cho cùng một luật, và chúng cần thiết vì hầu hết ví dụ cuộn vô hạn mà mô hình học được đều dùng `window.addEventListener('scroll', ...)` — đó là cách phổ biến nhất, và nó là cách gây ra layout thrashing ở mục 30.10. RULES số 4 cùng gạch đầu dòng `try/finally` trong EVALUATION chặn lỗi kẹt trạng thái đang tải khi mạng lỗi, thứ mà mã mẫu trên Internet hầu như không xử lý. RULES số 2 buộc mô hình vừa mở tham số ra vừa giải thích con số mặc định, nên người đọc code sau này không phải đoán vì sao lại là 600. RULES số 6, như ở hai prompt trước, buộc mô hình đặt câu hỏi thay vì tự quyết một chuyện thuộc về API công khai của hook.

---

## 30.15 Nếu bị kẹt

**`npm run build` báo `useSearchParams() should be wrapped in a suspense boundary`.** Component dùng `useSearchParams` chưa được bọc `Suspense`. Bọc nó ở phía trang, không phải bên trong chính component đó — bọc bên trong không có tác dụng vì ranh giới phải nằm ngoài.

**Ô tìm kiếm gọi server ở mỗi phím gõ.** Effect thiếu `return () => clearTimeout(timer)`, hoặc `setParam` không bọc `useCallback` nên tham chiếu đổi mỗi lần render. Kiểm tra bằng tab Network của DevTools: gõ một từ năm ký tự phải cho đúng một request.

**Gõ vào ô tìm kiếm thấy chữ hiện trễ.** Ô đang đọc giá trị thẳng từ URL thay vì từ `useState`. Tách hai tầng: `useState` cho hiển thị, URL cho dữ liệu, và debounce ở giữa.

**Đổi bộ lọc nhưng danh sách vẫn là danh sách cũ.** `ItemFeed` thiếu `key` gắn với bộ lọc. Mục 30.11 giải thích cơ chế.

**Danh sách hiện thẻ lặp sau khi cuộn thêm.** Kiểm tra guard `if (!cursor || loading) return` ở đầu `loadMore`, rồi kiểm tra phép khử trùng bằng `Set` trong `setItems`. Nếu React đang cảnh báo về `key` trùng thì đó là triệu chứng của cùng một chuyện.

**Cuộn tới đáy nhưng không tải thêm.** Ba chỗ theo thứ tự. Một, `cursor` có phải `null` không — nếu có thì đúng là hết dữ liệu thật. Hai, sentinel có được gắn `ref` không, và nó có nằm trong DOM không (một `<div>` cao 0 pixel trong một khối `display: none` thì không bao giờ giao nhau với khung nhìn). Ba, `rootMargin` có bị gõ thiếu đơn vị không — `'600'` không hợp lệ, phải là `'600px'`.

**Vòng xoay ở đáy trang không bao giờ tắt.** `setLoading(false)` không nằm trong `finally`, và một lỗi mạng đã làm khối `try` thoát sớm.

**Danh sách thiếu đúng một tin ở mỗi ranh giới trang.** Cursor đang lấy nhầm row. Phải là `rows[take - 1]!.id` — row cuối cùng được hiển thị, không phải row thứ `take + 1` lấy dư.

**Trang trả về màn hình lỗi khi bật một bộ lọc.** Zod `parse` đang ném lỗi vì giá trị không khớp schema. Mở URL ra đọc, so từng tham số với `itemFilterSchema`. Lỗi hay gặp nhất là gửi `"true"`/`"false"` cho một field khai bằng `z.boolean()`.

**Bấm đổi bộ lọc thì trang nhảy lên đầu.** Thiếu `{ scroll: false }` trong lời gọi `router.replace`.

**URL đầy tham số rỗng kiểu `?kind=&color=`.** `setParam` đang nhận chuỗi rỗng thay vì `null`. Ở chỗ gọi, viết `value || null`.

**Đọc thêm ở đâu.** Trang "Linking and Navigating" cùng trang "Loading UI and Streaming" trong tài liệu Next.js phủ phần `Suspense` và `useTransition` của chương này. Về cursor pagination, phần "Pagination" trong tài liệu Prisma có ví dụ đầy đủ cho cả hai kiểu, và bài "Pagination" trong tài liệu PostgreSQL giải thích vì sao `OFFSET` đắt. Về `key`, trang "You Might Not Need an Effect" trong tài liệu React là nguồn chuẩn cho toàn bộ mục 30.11 — đọc kỹ phần "Resetting all state when a prop changes". Chương 31 dựng form nhiều bước và Server Actions; Chương 32 mở một tin cụ thể và gặp lỗi bảo mật thật đáng nhớ nhất của cả dự án.

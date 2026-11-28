# Chương 29 — Trang chủ: thuyết phục trong ba giây

> **Sau chương này bạn làm được gì**
> - Viết được một trang Server Component đọc thẳng database, không đi qua tầng API nào
> - Gộp nhiều truy vấn độc lập vào một `Promise.all` và giải thích được khi nào không được phép gộp
> - Chọn được giá trị `revalidate` cho một trang có số liệu sống, và nói được cái giá của lựa chọn đó
> - Đặt ranh giới client/server hẹp đúng chỗ cần tương tác, không rộng hơn một file nào
> - Dựng được một demo minh hoạ chạy theo nhịp bằng `useInView` cộng `setTimeout`, có cleanup đúng
> - Chỉ ra được vì sao một demo cho người xem *nhìn thấy* cơ chế thì thuyết phục hơn một đoạn văn mô tả cùng cơ chế đó
>
> **Bạn cần có trước:** Chương 25 (Tailwind và token), Chương 26 (bộ component nền), Chương 27 (motion primitive), Chương 28 (layout và dark mode). Dự án chạy được `npm run dev` và database đã có dữ liệu seed.   **Thời gian ước lượng:** 150 phút

Một bạn lớp 10 làm rơi bình nước ở căn tin. Trưa hôm sau, đứa bạn cùng bàn gửi cho một cái link kèm đúng bốn chữ: "vào đây thử xem". Bạn ấy đang đứng ở hành lang, mạng 4G, pin còn 18%, và trống tiết chỉ còn ba phút nữa là hết.

Trong hoàn cảnh đó, trang chủ của chúng ta có khoảng ba giây. Không phải ba giây để tải xong — ba giây để bạn ấy quyết định có nên bấm tiếp hay đóng tab. Nếu trong ba giây đó màn hình còn trắng, hoặc đầy chữ giới thiệu về "hệ thống quản lý tài sản thất lạc", hoặc hiện ra mấy con số tròn trịa kiểu "10.000+ người dùng" mà ai cũng biết là bịa, thì tab đó đóng. Không có lần thứ hai.

Vậy trang chủ phải làm gì? Không phải kể tính năng. Không phải khoe kiến trúc. Trang chủ chỉ cần trả lời đúng một câu hỏi đang nằm trong đầu bạn học sinh kia: *hệ thống này có tìm được đồ cho tôi không?* Mọi thứ trên trang — từ con số ở badge đầu trang, tới demo ghép nối ở giữa, tới danh sách tin vừa đăng — đều là các cách trả lời khác nhau cho đúng câu hỏi đó. Cái nào không trả lời được câu đó thì không có lý do tồn tại.

Chương này dựng trang chủ của LostLink từ đầu tới cuối, và ở mỗi chỗ tôi sẽ chỉ ra thứ mà người mới hay bỏ qua: không phải "làm sao cho đẹp", mà "vì sao đoạn code này nằm ở phía server chứ không phải phía client", "vì sao con số này là số thật chứ không phải số trang trí", "vì sao demo tính sẵn thay vì gọi server". Đó mới là phần khó.

---

## 29.1 Trang chủ là một Server Component gọi thẳng database

Mở file trang chủ ra. Dòng đầu tiên không phải code — nó là một khối comment nói rõ ý định của cả file:

```tsx
// src/app/page.tsx
/**
 * src/app/page.tsx — trang chủ.
 *
 * Đây là Server Component: nó gọi thẳng vào database, không đi qua API nào cả.
 * Toàn bộ HTML được dựng ở server rồi gửi xuống, nên trang hiện nội dung thật
 * ngay ở lần vẽ đầu tiên — không có khoảnh khắc trang trắng chờ JavaScript.
 *
 * Những phần cần tương tác (hero có parallax, demo ghép nối) được tách ra
 * thành Client Component riêng. Ranh giới nằm đúng ở chỗ cần tương tác, không
 * rộng hơn một dòng nào.
 */
```

Ba ý trong khối comment đó là ba quyết định kiến trúc, và cả chương này là phần khai triển của chúng.

**Ý thứ nhất: không có tầng API ở giữa.** Trong App Router của Next.js 16, một file `page.tsx` mặc định là Server Component — component chạy trên máy chủ, không bao giờ được gửi xuống trình duyệt. Vì chạy trên máy chủ, nó có quyền làm mọi thứ mà code server làm được: đọc biến môi trường, mở kết nối database, gọi Prisma. Không cần viết một `route handler` — hàm xử lý một đường dẫn API — rồi ở phía trình duyệt gọi `fetch` tới đường dẫn đó rồi đợi kết quả. Hàm render *là* nơi truy vấn chạy.

Đây là chỗ khác biệt lớn nhất so với cách viết React mà bạn đã quen ở Chương 8. Ở đó, muốn có dữ liệu thì component phải gọi `fetch` trong `useEffect`, và người dùng nhìn thấy một khoảnh khắc trống trước khi dữ liệu về. Ở đây không có khoảnh khắc đó, vì lúc HTML rời khỏi máy chủ thì dữ liệu đã nằm sẵn trong HTML rồi.

**Ý thứ hai: HTML gửi xuống đã có nội dung thật.** Hệ quả thực tế thì đo được. Người dùng mạng chậm nhìn thấy chữ và số ngay từ gói HTML đầu tiên, không phải chờ tải xong bundle JavaScript rồi chờ thêm một vòng gọi mạng nữa. Con bot của Google đọc trang thì thấy nội dung, không thấy một cái `<div id="root"></div>` rỗng. Cả tốc độ cảm nhận lẫn SEO — khả năng máy tìm kiếm đọc và xếp hạng trang — đều được lợi từ cùng một quyết định.

**Ý thứ ba: ranh giới client/server nằm đúng chỗ cần tương tác.** Nhìn khối import:

```tsx
// src/app/page.tsx
import Link from 'next/link'
import { ArrowRight, MapPin, Trophy } from 'lucide-react'
import { db } from '@/server/db'
import { getHotspots, getStats, itemCardSelect } from '@/server/services/items'
import { getLeaderboard } from '@/server/services/gamification'
import { Container, SectionHeading, Badge, Avatar } from '@/components/ui/primitives'
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal'
import { Hero, Marquee } from '@/components/home/hero'
import { HowItWorks, QuickActions } from '@/components/home/how-it-works'
import { ItemCard } from '@/components/item/item-card'
import { LOCATION_TYPE_META } from '@/config/taxonomy'
```

Dòng `import { db } from '@/server/db'` nằm cùng file với `import { Hero }`. Chuyện đó chỉ hợp lệ vì `page.tsx` là Server Component: nó import Prisma client cho chính nó dùng, và import `Hero` để đặt vào cây JSX. Bản thân `Hero` là Client Component — file `hero.tsx` mở đầu bằng `'use client'` — nhưng directive đó chỉ đánh dấu *file kia*, không lan ngược lên `page.tsx`.

Nói cách khác, `'use client'` không phải một công tắc bật cho cả nhánh cây từ trên xuống. Nó đánh dấu một biên giới. Mọi thứ *bên dưới* biên giới ấy trong chuỗi import sẽ đi xuống trình duyệt; mọi thứ ở trên vẫn ở lại server. Trong trang chủ này, đúng hai file nằm dưới biên giới: `hero.tsx` (vì cần `useScroll` để làm parallax) và `how-it-works.tsx` (vì cần `useState` để chạy demo theo nhịp). Phần còn lại — tin mới nhất, điểm nóng, bảng vàng — không có một dòng JavaScript nào được gửi xuống máy người dùng.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal ở thư mục `lostlink-school/` rồi chạy `npm run dev`, sau đó mở `http://localhost:3000`. Bây giờ làm một thí nghiệm để tự nhìn thấy ý thứ hai ở trên: bấm F12 mở DevTools, vào tab Network, bấm biểu tượng bánh răng ở góc phải, tìm ô "Disable JavaScript" và tích vào, rồi tải lại trang. Chữ tiêu đề, danh sách tin mới nhất, cột điểm nóng, bảng vàng — tất cả vẫn còn nguyên. Thứ biến mất là chuyển động: chữ không bay vào nữa, số không chạy từ 0 lên, demo ghép nối đứng im ở phase đầu. Nhớ bỏ tích trước khi làm tiếp, không thì bạn sẽ debug nhầm chỗ suốt buổi chiều.

---

## 29.2 `Promise.all`: bốn truy vấn cùng một lúc

Thân hàm trang chủ bắt đầu bằng đúng một câu lệnh:

```tsx
// src/app/page.tsx
export default async function HomePage() {
  const [stats, recent, hotspots, leaderboard] = await Promise.all([
    getStats(),
    db.item.findMany({
      where: { status: { in: ['ACTIVE', 'MATCHED'] } },
      select: itemCardSelect,
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    getHotspots(6),
    getLeaderboard(5),
  ])
```

Bốn thứ được lấy về: số liệu tổng hợp cho hero, tám tin mới nhất cho lưới card, sáu điểm nóng cho cột trái, năm người dẫn đầu bảng vàng cho cột phải. Dòng `const [stats, recent, hotspots, leaderboard] =` là **destructuring** một mảng — tách bốn phần tử của mảng kết quả ra bốn biến, theo đúng thứ tự đã viết trong `Promise.all`. Đảo thứ tự hai dòng trong mảng mà quên đảo hai tên biến là một lỗi im lặng rất khó chịu, vì TypeScript vẫn chấp nhận nếu hai kiểu tình cờ giống nhau.

Điểm đáng nói không phải cú pháp mà là cái giá thời gian. Bốn truy vấn này độc lập với nhau: không cái nào cần kết quả của cái nào. Viết theo cách quen tay thì thành ra thế này — và đây là bản *không* nên dùng, tôi viết ra chỉ để đối chiếu:

```tsx
// KHÔNG dùng bản này — viết ra để so sánh
const stats = await getStats()
const recent = await db.item.findMany({ /* … */ })
const hotspots = await getHotspots(6)
const leaderboard = await getLeaderboard(5)
```

Mỗi chữ `await` là một lời hứa với JavaScript rằng "dừng ở đây cho tới khi xong". Bốn `await` xếp dọc nghĩa là truy vấn thứ hai chỉ được gửi đi sau khi truy vấn thứ nhất đã trả lời xong. Tổng thời gian là tổng của bốn. Với `Promise.all`, cả bốn được gửi đi gần như cùng lúc, rồi hàm chờ tại một điểm duy nhất; tổng thời gian là thời gian của cái lâu nhất.

```text
Tuần tự (bốn await):
  getStats        |########|
  findMany                 |##############|
  getHotspots                             |######|
  getLeaderboard                                 |#####|
  --------------------------------------------------------> thời gian
                                                      xong ở đây

Song song (Promise.all):
  getStats        |########|
  findMany        |##############|
  getHotspots     |######|
  getLeaderboard  |#####|
  ------------------------------> thời gian
                        xong ở đây
```

*Bốn truy vấn không phụ thuộc nhau thì thời gian chờ được quyết định bởi cái chậm nhất, không phải bởi tổng của cả bốn. Đó là toàn bộ lý do tồn tại của `Promise.all` ở đây.*

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn cần bốn món ở bốn quầy khác nhau trong căng tin: một suất cơm, một chai nước, một hộp sữa, một cái bánh. Cách thứ nhất là bạn tự đi: xếp hàng quầy cơm, lấy xong mới sang quầy nước, lấy xong mới sang quầy sữa. Bốn lần xếp hàng cộng lại. Cách thứ hai là bốn đứa bạn mỗi đứa đi một quầy cùng lúc, rồi cả nhóm gặp nhau ở bàn. Lúc đó bạn chỉ phải chờ đúng bằng thời gian của đứa xếp hàng lâu nhất. Cách thứ hai chỉ dùng được khi bốn món không phụ thuộc nhau — nếu quầy nước yêu cầu xuất trình hoá đơn của quầy cơm thì bắt buộc phải đi lần lượt.

Mệnh đề cuối trong hộp trên là chỗ hay bị bỏ quên khi viết code. **`Promise.all` chỉ hợp lệ khi các truy vấn không phụ thuộc nhau.** Nếu truy vấn thứ hai cần `stats.total` để tính tham số, bạn không có lựa chọn nào ngoài chờ truy vấn thứ nhất xong trước. Một cách nhận ra rất nhanh: nếu bên trong mảng của `Promise.all` bạn phải viết tên một biến đang được khai ở chính `const` đó, thì nó phụ thuộc, và code sẽ không compile.

Còn một tính chất nữa phải biết trước khi dùng: `Promise.all` là kiểu tất cả hoặc không gì cả. Chỉ cần một promise trong mảng bị reject, cả `Promise.all` reject ngay, và ba kết quả kia bị bỏ đi dù chúng đã về tới nơi. Trong trang chủ này đó lại là hành vi đúng — thiếu số liệu hero thì trang chủ không còn tác dụng gì, hiện một trang nửa vời còn tệ hơn hiện trang lỗi. Nhưng không phải chỗ nào cũng vậy. Khi bạn muốn "cái nào hỏng thì bỏ cái đó, còn lại vẫn hiện", có `Promise.allSettled`: nó luôn thành công và trả về một mảng các object có `status` là `'fulfilled'` hoặc `'rejected'`, để bạn tự quyết định với từng cái. Đổi lại, bạn phải viết code xử lý từng nhánh, và giao diện phải có chỗ hiển thị cho trường hợp thiếu dữ liệu.

Một chi tiết nữa đáng chú ý, vì nó cho thấy kỹ thuật này lặp lại ở nhiều tầng: bản thân `getStats()` bên trong cũng dùng đúng cái mẫu đó.

```ts
// src/server/services/items.ts
export async function getStats() {
  const now = new Date()
  const monthAgo = new Date(now.getTime() - 30 * 24 * 3_600_000)

  const [totalLost, totalFound, returned, activeSearching, thisMonth, avgHours] = await Promise.all(
    [
      db.item.count({ where: { kind: 'LOST' } }),
      db.item.count({ where: { kind: 'FOUND' } }),
      db.item.count({ where: { status: 'RETURNED' } }),
      db.item.count({ where: { status: { in: ['ACTIVE', 'MATCHED'] } } }),
      db.item.count({ where: { createdAt: { gte: monthAgo } } }),
      db.$queryRaw<Array<{ avg: number | null }>>`
      SELECT AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600)::float AS avg
      FROM items
      WHERE "resolvedAt" IS NOT NULL
    `,
    ],
  )

  const total = totalLost + totalFound
  return {
    totalLost,
    totalFound,
    total,
    returned,
    activeSearching,
    thisMonth,
    returnRate: total > 0 ? returned / total : 0,
    averageResolveHours: avgHours[0]?.avg ?? null,
  }
}
```

Sáu truy vấn nữa, cũng song song, trong đó có một câu SQL thô tính trung bình số giờ từ lúc đăng tin tới lúc món đồ về tay chủ. Nghĩa là một lượt render trang chủ, ở đáy, đang mở khoảng chín truy vấn song song thay vì chín truy vấn nối đuôi. Đó là lý do vì sao mục tiếp theo — cache — lại đáng giá đến vậy.

Hai chi tiết nhỏ trong hàm trên đáng học riêng. Dòng `returnRate: total > 0 ? returned / total : 0` chặn phép chia cho 0 ở ngày đầu tiên khi database còn rỗng; không có nó thì badge tỉ lệ hiện chữ `NaN`, và `NaN` trên trang chủ là thứ giết chết mọi niềm tin nhanh nhất. Dòng `averageResolveHours: avgHours[0]?.avg ?? null` trả về `null` khi chưa có món nào được trả — không phải số 0, vì 0 giờ nghĩa là "trả ngay lập tức" còn `null` nghĩa là "chưa có dữ liệu", và hai chuyện đó khác hẳn nhau. Chương này sẽ quay lại chỗ đó ở mục 29.5, khi xem giao diện hiển thị `null` thế nào.

> **CHẾ ĐỘ HỎNG.** Database chưa chạy, hoặc `DATABASE_URL` sai, thì `Promise.all` reject và cả trang chủ trả về màn hình lỗi của Next.js với dòng đại loại `PrismaClientInitializationError: Can't reach database server at localhost:5432`. Không có nội dung nào hiện ra, kể cả những phần không cần database. Sửa theo thứ tự: kiểm tra container Postgres còn sống không bằng `docker compose ps`; nếu đã dừng thì `docker compose up -d`; nếu đang chạy thì đối chiếu `DATABASE_URL` trong `.env` với cổng mà container đang mở; cuối cùng chạy `npx prisma migrate dev` phòng trường hợp schema chưa được áp. Một cái bẫy phụ: lỗi chỉ hiện lúc chạy chứ không lúc build, nên `npm run build` xanh không có nghĩa là trang chạy được.

---

## 29.3 `export const revalidate = 30`

Ngay trên hàm `HomePage` có hai dòng ngắn, và chúng quyết định trang này được cache thế nào:

```tsx
// src/app/page.tsx
/** Trang chủ đọc số liệu sống, nên không cache tĩnh. */
export const revalidate = 30
```

Đây là **ISR (Incremental Static Regeneration)** — cơ chế cho phép Next.js dựng sẵn HTML rồi tự dựng lại theo chu kỳ. Với `revalidate = 30`, Next.js giữ lại bản HTML đã dựng và trả nguyên bản đó cho mọi lượt truy cập trong vòng 30 giây. Lượt truy cập đầu tiên sau khi hết 30 giây vẫn nhận bản cũ, nhưng đồng thời kích hoạt một lượt dựng lại ở nền; lượt tiếp theo nhận bản mới.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bác bảo vệ ở cổng trường được hỏi mỗi ngày mấy trăm lần cùng một câu: "hôm nay có bao nhiêu món đồ đang chờ nhận?". Cách thứ nhất là mỗi lần có người hỏi, bác mở sổ ra đếm lại từ đầu. Đếm rất chính xác, nhưng mất công và người sau phải chờ người trước. Cách thứ hai là bác đếm một lần rồi viết con số lên tấm bảng treo ở cổng, và cứ nửa phút lại đếm lại một lần để cập nhật bảng. Ai đi qua cũng đọc được ngay, không phải chờ. Đổi lại, con số trên bảng có thể cũ hơn thực tế tới nửa phút. Với câu hỏi này thì nửa phút chẳng ai nhận ra, nên cách thứ hai đúng hơn.

Vì sao lại là 30 giây chứ không phải 5 hay 300? Lập luận có hai vế. Vế thứ nhất: số liệu trên trang chủ là số sống, không phải văn bản tĩnh — có tin mới đăng thì `activeSearching` tăng, có món về tay chủ thì `returned` tăng. Để `revalidate = false` (cache vĩnh viễn) thì badge "Đang tìm 47 món đồ ngay lúc này" sẽ đứng im ở con số của lần build cuối, và chữ "ngay lúc này" trở thành một lời nói dối. Vế thứ hai: lệch 30 giây thì không ai phát hiện được. Không có học sinh nào ngồi đếm tay số tin đang mở rồi so với badge trên trang chủ. Đổi lại cho khoảng lệch không ai thấy ấy, mỗi lượt truy cập trong cửa sổ 30 giây được miễn hẳn chín truy vấn database.

Tôi muốn nói thẳng một chuyện: **30 là con số chọn tuỳ, không phải chân lý.** Không có công thức nào cho ra 30. Nó là kết quả của một câu hỏi rất đời: "nếu số này trễ bao lâu thì bắt đầu có người khó chịu?". Với trang chủ của một trường học, câu trả lời nằm đâu đó quanh nửa phút, và tôi chọn con số tròn ở đầu khoảng đó. Với một trang đấu giá đang đếm ngược, câu trả lời sẽ là 0.

Khi nào phải để `revalidate = 0`? Khi nội dung phụ thuộc vào *ai đang xem*. Trang "Đồ của tôi", trang chi tiết một yêu cầu nhận đồ, khu admin — những trang đó mà bị cache thì người này có thể nhìn thấy dữ liệu dựng cho người kia, và đó không phải lỗi hiển thị, đó là lỗ hổng bảo mật. Trang chủ thì ngược lại: mọi khách đều nhìn thấy đúng một nội dung, nên cache được. Quy tắc thô mà dùng được: cache theo thời gian chỉ dành cho trang mà nội dung không đổi theo danh tính người xem.

> **ĐÁNH ĐỔI.** `revalidate = 30` mua tốc độ bằng độ tươi của dữ liệu. Một bạn vừa bấm "Đăng tin" xong, quay về trang chủ trong vòng nửa phút, sẽ không thấy con số tăng lên và có thể tưởng tin của mình chưa được lưu. Đó là một trải nghiệm gây hoang mang thật sự, không phải chuyện nhỏ. Cách xử lý không phải hạ `revalidate` xuống 0 cho cả trang — làm thế thì mọi khách lạ đều phải trả giá cho một trường hợp hiếm — mà là gọi `revalidatePath('/')` ngay trong Server Action tạo tin, để đúng thao tác đó làm mới cache. Nếu bạn chưa muốn phức tạp hoá, chấp nhận nửa phút trễ cũng là một lựa chọn hợp lệ, miễn là bạn biết mình đang chấp nhận cái gì.

---

## 29.4 `hero.tsx`: chỗ duy nhất được phép phô diễn

File hero cũng mở đầu bằng một khối comment, và khối này đáng đọc kỹ vì nó tự đặt giới hạn cho chính mình:

```tsx
// src/components/home/hero.tsx
'use client'

/**
 * src/components/home/hero.tsx — phần đầu trang chủ.
 *
 * Đây là chỗ duy nhất trong sản phẩm được phép "phô diễn": aurora trôi, hạt
 * sáng nối nhau, chữ bay vào từng từ, nút bị hút theo con trỏ. Lý do cho phép
 * là mục tiêu của trang này — thuyết phục một học sinh lớp 10 rằng hệ thống
 * đáng dùng, trong ba giây đầu.
 *
 * Ở mọi trang khác, chuyển động phải phục vụ việc hiểu chứ không phải gây ấn
 * tượng. Đó là ranh giới, và nó được giữ nghiêm.
 */
```

Chú ý thứ tự hai dòng đầu: `'use client'` đứng trước cả comment. Directive phải là câu lệnh đầu tiên của file, và một khối comment đặt trước nó sẽ làm Next.js không nhận ra directive nữa. Lỗi đó rất khó thấy, vì file vẫn compile — nó chỉ âm thầm bị coi là Server Component, rồi báo một lỗi khác hẳn ở chỗ gọi `useRef`.

### Parallax bằng `useScroll` và `useTransform`

Ba dòng đầu thân component dựng toàn bộ hiệu ứng cuộn:

```tsx
// src/components/home/hero.tsx
  const ref = useRef<HTMLElement>(null)
  const prefersReduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })

  // Hiệu ứng parallax: nội dung trôi chậm hơn trang khi cuộn, và mờ dần đi.
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', prefersReduced ? '0%' : '22%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, prefersReduced ? 1 : 0])
```

`useScroll` trả về một giá trị chạy từ 0 tới 1 theo tiến độ cuộn. Câu hỏi duy nhất cần trả lời là: *0 ứng với lúc nào, và 1 ứng với lúc nào?* Đó chính là việc của `offset`.

Cặp `offset: ['start start', 'end start']` gồm hai mốc, mỗi mốc là một cặp chữ. Chữ thứ nhất trong mỗi mốc nói về **phần tử** đang theo dõi (ở đây là thẻ `<section>` của hero, gắn qua `ref`). Chữ thứ hai nói về **khung nhìn** — vùng màn hình đang nhìn thấy. Đọc mốc thứ nhất `'start start'`: khi *mép trên của phần tử* chạm *mép trên của khung nhìn*, `scrollYProgress` bằng 0. Đọc mốc thứ hai `'end start'`: khi *mép dưới của phần tử* chạm *mép trên của khung nhìn* — tức lúc hero vừa trôi hết lên trên — giá trị bằng 1. Giữa hai thời điểm đó, giá trị tăng dần đều theo số pixel đã cuộn.

`useTransform` là cái phễu ánh xạ, đúng như ở Chương 27. `useTransform(scrollYProgress, [0, 1], ['0%', '22%'])` đọc là: khi nguồn đi từ 0 tới 1, kết quả đi từ `'0%'` tới `'22%'`. Kết quả đó được gắn vào `style={{ y: contentY }}`, nên khối nội dung dịch xuống dần trong lúc trang cuộn lên — trôi chậm hơn phần nền, và mắt đọc ra thành chiều sâu. Dòng thứ hai dùng đúng cơ chế ấy cho độ mờ, nhưng dải nguồn chỉ tới `0.75`: nội dung mờ hẳn khi hero mới trôi được ba phần tư, để chữ không còn chồng lên section tiếp theo.

Chi tiết quan trọng nhất của cả đoạn nằm ở hai chỗ có dấu hỏi chấm. `prefersReduced ? '0%' : '22%'` nghĩa là: nếu người dùng đã bật tuỳ chọn giảm chuyển động trong hệ điều hành, đích của phép ánh xạ trở thành `'0%'` — bằng đúng điểm xuất phát, nên không có dịch chuyển nào cả. Tương tự, độ mờ đi từ 1 tới 1, tức đứng yên. Hiệu ứng không bị làm nhẹ đi, nó tắt hẳn. Với người bị chóng mặt vì chuyển động thị giác, một hiệu ứng "nhẹ hơn" vẫn gây khó chịu; chỉ có tắt hẳn mới là câu trả lời đúng.

Cách viết này còn tránh được một cái bẫy mà Chương 27 đã dạy. Điều kiện `prefersReduced` nằm *bên trong* tham số của `useTransform`, không nằm bao quanh lời gọi. Nếu ai đó viết `const contentY = prefersReduced ? null : useTransform(...)` cho gọn hơn, đó lại đúng là một hook bị gọi có điều kiện, và mọi thứ ở mục 27.8 sẽ lặp lại ở đây. Hook luôn chạy; chỉ có tham số của nó thay đổi.

### `SplitText` và tiêu đề hai dòng

```tsx
// src/components/home/hero.tsx
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            <SplitText text="Mất đồ hôm nay," />
            <br />
            <span className="text-gradient">
              <SplitText text="tìm thấy ngay ngày mai." delay={0.3} />
            </span>
          </h1>
```

`SplitText` là primitive dựng ở Chương 27: nó cắt câu thành từng từ rồi cho các từ hiện ra lần lượt. Ở đây nó được dùng hai lần cho hai dòng tiêu đề, và dòng thứ hai có `delay={0.3}` để nó bắt đầu sau khi dòng thứ nhất đã chạy được một đoạn. Câu tiêu đề gồm một vế điều kiện và một vế kết quả — "Mất đồ hôm nay," rồi "tìm thấy ngay ngày mai." — nên nhịp trễ 0,3 giây làm người đọc nghe được đúng chỗ ngắt câu. Class `text-gradient` chỉ đặt cho vế sau, để mắt bám vào lời hứa chứ không bám vào vế mô tả rủi ro.

Thẻ bọc ngoài là `<h1>`, và trang chủ chỉ có đúng một `<h1>`. Chuyện đó không phải quy ước phong cách. Bộ test end-to-end của dự án tìm phần tử theo vai trò chứ không theo class, và chính nó đã bắt được lỗi thật số 4 trong danh sách của dự án: bảy trang không có `<h1>` nào. Mắt thường không phát hiện ra vì các trang đó vẫn có chữ to đậm ở trên cùng; thứ thiếu là cấu trúc tài liệu mà screen reader dựa vào để đọc ra "tiêu đề cấp một: Mất đồ hôm nay, tìm thấy ngay ngày mai".

### Magnetic CTA

Hai nút chính đều được bọc bằng `Magnetic`:

```tsx
// src/components/home/hero.tsx
            <Magnetic>
              <Link
                href="/bao-mat"
                className="from-brand-600 via-brand-500 to-aqua-500 group inline-flex h-14 items-center gap-2.5 rounded-2xl bg-gradient-to-r px-8 text-base font-semibold text-white shadow-[0_16px_44px_-14px_oklch(0.54_0.22_271/1)] transition-[filter,box-shadow] hover:brightness-110"
              >
                <SearchX className="size-5" />
                Tôi bị mất đồ
                <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </Magnetic>
```

Hai nút, hai hướng đi, và chúng cố tình không cân bằng về mặt thị giác. "Tôi bị mất đồ" có nền gradient đặc và bóng đổ; "Tôi nhặt được đồ" chỉ có nền kính mờ. Người đang mất đồ là người sốt ruột nhất, nên đường của họ được làm rõ nhất.

`Magnetic` là hiệu ứng hút theo con trỏ chuột, cũng dựng ở Chương 27. Cảnh báo đã nói ở chương đó vẫn còn nguyên giá trị ở đây: trên điện thoại không có con trỏ chuột, nên hiệu ứng không xảy ra và nút chỉ là một nút bình thường. Không được để bất kỳ thông tin hay khả năng bấm nào phụ thuộc vào việc hiệu ứng đó có chạy hay không. Ở đây thì đúng như vậy — bỏ `Magnetic` đi thì hai nút vẫn hoạt động y hệt.

Chú ý thêm: bên trong `Magnetic` là một `<Link>`, không phải `<Button>`. Đây đúng là quy tắc đã nói ở Chương 26 — thứ dẫn người dùng sang một trang khác phải là link, để chuột phải mở tab mới được, để `Ctrl` cộng bấm hoạt động, và để screen reader đọc ra "liên kết" chứ không phải "nút bấm". Trông giống nút là chuyện của class; là link hay là nút là chuyện của ngữ nghĩa, và hai chuyện đó không được lẫn.

---

## 29.5 Số liệu sống: từ database tới con số trên màn hình

Trang chủ hiện năm con số, và cả năm đều đến từ database. Bắt đầu từ badge ngay trên tiêu đề:

```tsx
// src/components/home/hero.tsx
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="glass mb-8 inline-flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2.5 text-sm"
          >
            <LiveDot />
            <span className="text-[var(--fg-muted)]">
              Đang tìm{' '}
              <strong className="text-[var(--fg)] tabular-nums">
                <Counter value={stats.activeSearching} />
              </strong>{' '}
              món đồ ngay lúc này
            </span>
          </motion.div>
```

Câu "Đang tìm N món đồ ngay lúc này" làm được một việc mà mọi câu quảng cáo không làm được: nó kiểm chứng được. Bạn học sinh kia có thể bấm sang trang feed và đếm. Nếu con số khớp, hệ thống vừa tự chứng minh mình đang chạy thật. Nếu con số là một số tròn kiểu `10.000+` thì không ai buồn kiểm tra, vì ai cũng biết nó được gõ tay vào code.

`LiveDot` là một chấm xanh nhấp nháy dựng ở Chương 26, và nó nói một câu mà chữ không nói được: *đây là số đang chạy, không phải số chụp lại*. `Counter` thì cho con số đếm từ 0 lên — Chương 27 đã kể chi tiết, kể cả cái bẫy `toLocaleString()`.

Bốn con số còn lại nằm ở dải thống kê cuối hero:

```tsx
// src/components/home/hero.tsx
            <HeroStat label="Đã trả về chủ" value={<Counter value={stats.returned} />} />
            <HeroStat label="Đang tìm" value={<Counter value={stats.activeSearching} />} />
            <HeroStat
              label="Tỷ lệ tìm lại"
              value={<Counter value={Math.round(stats.returnRate * 100)} suffix="%" />}
            />
            <HeroStat
              label="Thời gian trung bình"
              value={
                stats.averageResolveHours != null ? (
                  <Counter value={Math.round(stats.averageResolveHours)} suffix=" giờ" />
                ) : (
                  <span className="text-[var(--fg-subtle)]">—</span>
                )
              }
            />
```

Ô cuối cùng là chỗ đáng học nhất trong cả đoạn. `stats.averageResolveHours` có thể là `null` khi chưa có món nào được trả về chủ — ngày đầu tiên chạy hệ thống thì đúng là như vậy. Ba cách xử lý khả dĩ, và chỉ một cách đúng.

Cách thứ nhất là hiện số 0. Sai, vì "0 giờ" đọc ra thành "trả lại ngay lập tức", một lời khoe không có thật. Cách thứ hai là ẩn hẳn ô đó đi. Cũng không tốt: bốn ô thành ba, lưới lệch, và bố cục trang đổi tuỳ theo dữ liệu — thứ khiến bạn không bao giờ chụp được hai ảnh màn hình giống nhau. Cách thứ ba, đang dùng, là hiện một dấu gạch ngang với màu chữ nhạt: ô vẫn giữ chỗ, và dấu gạch nói đúng ý "chưa có dữ liệu". Người đọc hiểu ngay mà không cần chú thích.

Toán tử `!=` với hai dấu bằng ở đây là cố ý, không phải gõ thiếu. `x != null` bắt cả `null` lẫn `undefined` trong một phép so sánh, còn `x !== null` chỉ bắt `null` và để lọt `undefined`. Đây là ngoại lệ duy nhất mà dự án cho phép dùng `!=`; mọi chỗ khác đều dùng `!==`. Quy ước đó cũng chính là quy ước mặc định của ESLint với luật `eqeqeq` bật chế độ `smart`.

`HeroStat` bên dưới ngắn nhưng có một chi tiết đáng nhắc:

```tsx
// src/components/home/hero.tsx
function HeroStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl px-4 py-5">
      <dd className="text-gradient text-2xl font-bold tabular-nums sm:text-3xl">{value}</dd>
      <dt className="mt-1 text-xs text-[var(--fg-subtle)]">{label}</dt>
    </div>
  )
}
```

Thẻ bọc bốn ô này là `<motion.dl>`, và mỗi ô dùng `<dd>` cho giá trị với `<dt>` cho nhãn. Bộ ba `dl`/`dt`/`dd` là cấu trúc HTML cho danh sách mô tả — mỗi mục gồm một tên và một giá trị. Dùng `<div>` cho cả hai thì trông y hệt trên màn hình, nhưng screen reader mất hẳn mối liên hệ giữa nhãn và số, và người khiếm thị nghe được bốn con số rời rạc không biết số nào của cái gì.

> **TỪ HỆ THỐNG THẬT.** `stats` được tính ở `src/server/services/items.ts` trong hàm `getStats()`, truyền xuống `page.tsx`, rồi truyền tiếp vào `Hero` qua prop `stats`. Đường đi đó là một chiều và không có bước nào gọi mạng: dữ liệu đi từ database, qua Server Component, được nhúng thẳng vào HTML, rồi Client Component nhận nó như một prop bình thường. Một giá trị vượt biên giới server sang client theo cách này phải serialize được — biến thành JSON rồi dựng lại. `stats` là object toàn số nên không sao. Nếu bạn thử truyền một `Date`, một `Map`, hay một hàm qua biên giới đó, Next.js sẽ báo lỗi rõ ràng ngay lúc build.

---

## 29.6 `Marquee`: dải chữ chạy, và mẹo nhân đôi mảng

Ngay dưới hero là một dải chữ chạy ngang liệt kê những món hay bị mất. Nó nhỏ, nhưng nó làm một việc cụ thể: trả lời câu hỏi "hệ thống này dành cho loại đồ nào" bằng ví dụ thay vì bằng định nghĩa.

```tsx
// src/components/home/hero.tsx
/** Dải chữ chạy ngang, liệt kê những món hay bị mất nhất. */
export function Marquee({ words }: { words: string[] }) {
  const doubled = [...words, ...words]
  return (
    <div className="mask-fade-x relative overflow-hidden border-y border-[var(--border)] py-4">
      <div className="animate-marquee flex w-max gap-8">
        {doubled.map((word, index) => (
          <span
            key={`${word}-${index}`}
            className="flex items-center gap-8 text-sm font-medium tracking-wide whitespace-nowrap text-[var(--fg-subtle)] uppercase"
          >
            {word}
            <Sparkles className="text-brand-500/50 size-3.5" />
          </span>
        ))}
      </div>
    </div>
  )
}
```

**`const doubled = [...words, ...words]` là toàn bộ mẹo.** Animation CSS chỉ dịch dải chữ sang trái đúng một nửa chiều rộng của nó rồi lặp lại:

```css
/* src/app/globals.css (trích) */
  --animate-marquee: marquee 32s linear infinite;

@keyframes marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
```

Vì danh sách được nhân đôi, nửa sau giống hệt nửa đầu. Khi animation chạy hết 50% và nhảy về 0, thứ đang ở vị trí đó là bản sao của thứ vừa biến mất, nên mắt không thấy điểm nối. Không nhân đôi thì cứ 32 giây một lần bạn thấy dải chữ giật về đầu và một khoảng trắng quét qua màn hình.

**`key={`${word}-${index}`}` chứ không phải `key={word}`.** Vì mảng đã nhân đôi, mỗi từ xuất hiện đúng hai lần, và hai phần tử cùng `key` trong một danh sách React là lỗi. Ghép thêm `index` cho mỗi phần tử một khoá riêng.

**`w-max` và `whitespace-nowrap`.** `w-max` cho khối trong rộng bằng đúng nội dung của nó thay vì bị bó vào bề rộng của khối cha; `whitespace-nowrap` cấm chữ xuống dòng. Thiếu một trong hai thì dải chữ tự gãy thành nhiều hàng và animation trượt ngang không còn nghĩa gì.

**`mask-fade-x`** là class tự viết trong `globals.css` làm hai đầu dải mờ dần vào nền, để chữ không bị cắt cụt ở mép màn hình. Cùng kỹ thuật `mask-image` mà `GridField` dùng ở Chương 27.

Danh sách từ được truyền từ `page.tsx`, và nó là dữ liệu gõ tay chứ không đọc từ database — mười một món hay mất nhất trong một trường THCS. Đó là một quyết định có ý thức: danh sách này để *minh hoạ phạm vi*, không phải để báo cáo số liệu, nên nó không cần đúng theo từng ngày và không đáng tốn một truy vấn.

---

## 29.7 `how-it-works.tsx`: bốn bước, kể bằng dữ liệu chứ không bằng JSX

Khối thứ hai của trang chủ trả lời câu "rồi sau đó thì sao". Bốn bước, từ lúc mất tới lúc cầm lại trên tay.

```tsx
// src/components/home/how-it-works.tsx
const STEPS = [
  {
    icon: SearchX,
    title: 'Báo mất',
    body: 'Mô tả món đồ, chọn nơi nghi làm rơi, đính một tấm ảnh nếu có. Mất khoảng một phút.',
    accent: 'from-rose-500/20 to-rose-500/5 text-rose-300',
  },
  {
    icon: HandHeart,
    title: 'Báo nhặt được',
    body: 'Người nhặt chụp ảnh, quét mã QR dán trên tường để hệ thống tự điền địa điểm, rồi nộp văn phòng.',
    accent: 'from-emerald-500/20 to-emerald-500/5 text-emerald-300',
  },
  {
    icon: ScanSearch,
    title: 'Hệ thống so khớp',
    body: 'Máy so mô tả hai bên theo từ khoá, màu, loại đồ, vị trí và thời gian, rồi chấm một điểm giống nhau.',
    accent: 'from-brand-500/20 to-brand-500/5 text-brand-300',
  },
  {
    icon: Bell,
    title: 'Nhận thông báo',
    body: 'Khi điểm đủ cao, cả hai bên nhận thông báo. Giám thị xác minh rồi bàn giao bằng một mã sáu số.',
    accent: 'from-aqua-500/20 to-aqua-500/5 text-aqua-300',
  },
]
```

Bốn bước được viết thành **dữ liệu**, không viết thành bốn khối JSX chép lại nhau. Khác biệt lộ ra khi có yêu cầu sửa. Thêm bước thứ năm là thêm một object vào mảng, không phải chép hai mươi dòng JSX rồi sửa từng chỗ. Đổi kiểu bo góc của tất cả các thẻ là sửa một chỗ trong `map`, không phải bốn chỗ. Và quan trọng nhất: bốn thẻ *không thể* lệch nhau, vì chúng đi qua cùng một khuôn.

Trường `icon: SearchX` lưu chính component icon chứ không lưu tên của nó dưới dạng chuỗi. Nhờ vậy chỗ dùng viết được `<step.icon className="size-6" />`, và nếu bạn gõ sai tên icon thì TypeScript báo ngay lúc gõ chứ không đợi tới lúc chạy mới hiện ra một ô trống.

Trường `accent` lưu **chuỗi class viết đủ**, không phải một mảnh chuỗi để ghép. Đây là cái bẫy Tailwind mà Chương 25 đã nói kỹ: Tailwind quét file source bằng cách tìm chuỗi ký tự khớp mẫu, nên `from-rose-500/20` viết đủ thì được sinh CSS, còn `` `from-${color}-500/20` `` thì không có chuỗi nào để quét và class biến mất khỏi bản build. Lỗi này chỉ lộ ra sau `npm run build`, không lộ khi `npm run dev`.

Phần render đọc rất thẳng:

```tsx
// src/components/home/how-it-works.tsx
        <Stagger className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <StaggerItem key={step.title}>
              <div className="glass glass-hover border-glow group relative h-full overflow-hidden rounded-2xl p-6">
                <span className="absolute top-5 right-5 font-mono text-4xl font-bold text-[var(--fg)]/5">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div
                  className={cn(
                    'flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br',
                    step.accent,
                  )}
                >
                  <step.icon className="size-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">{step.body}</p>

                {index < STEPS.length - 1 && (
                  <ArrowRight
                    aria-hidden
                    className="absolute top-1/2 -right-6 hidden size-5 -translate-y-1/2 text-[var(--fg-subtle)]/40 lg:block"
                  />
                )}
              </div>
            </StaggerItem>
          ))}
        </Stagger>
```

`String(index + 1).padStart(2, '0')` cho ra `01`, `02`, `03`, `04` — số thứ tự mờ ở góc mỗi thẻ, đủ để mắt biết thứ tự mà không cạnh tranh với tiêu đề. Độ mờ `text-[var(--fg)]/5` nghĩa là 5% độ đục; con số gần như là một dấu chìm.

Mũi tên nối giữa các thẻ chỉ hiện với `index < STEPS.length - 1`, tức là ba mũi tên cho bốn thẻ — không có mũi tên chỉ ra khoảng không sau thẻ cuối. Nó cũng có `hidden ... lg:block`, chỉ hiện khi lưới xếp thành một hàng ngang; ở màn hình nhỏ, bốn thẻ xếp dọc và một mũi tên chỉ sang phải sẽ chỉ vào lề trang. Và nó mang `aria-hidden`, vì thứ tự đã được nói bằng số `01`–`04` rồi, screen reader không cần nghe thêm bốn lần "hình mũi tên".

> **DỪNG LẠI VÀ THỬ.** Mở `how-it-works.tsx`, thêm một object thứ năm vào mảng `STEPS` với `icon: QrCode`, tiêu đề "Nhận lại đồ" và một câu mô tả bất kỳ. Lưu, mở trang chủ. Bạn sẽ thấy năm thẻ hiện ra đúng khuôn, số thứ tự tự chạy tới `05`, và mũi tên tự thêm một cái. Bạn không sửa một dòng JSX nào. Bây giờ thử ngược lại: xoá `accent` khỏi object mới rồi lưu — TypeScript gạch đỏ ngay, vì kiểu của mảng được suy ra từ phần tử đầu tiên. Nhớ hoàn tác trước khi commit.

---

## 29.8 `MatchingDemo`: cho người xem *nhìn thấy* máy đang so từ khoá

Đây là khối quan trọng nhất của trang chủ, và cũng là chỗ đáng học nhất về mặt thiết kế sản phẩm.

Vấn đề đặt ra như sau. Thứ đặc biệt của LostLink là bộ ghép nối: nó tự so mô tả của người mất với mô tả của người nhặt, chấm điểm, và báo khi điểm đủ cao. Nhưng nói câu đó ra thì nghe như mọi câu quảng cáo phần mềm khác. Bạn học sinh lớp 10 đang cầm điện thoại không có lý do gì để tin.

Cách giải quyết là một đoạn văn giải thích cơ chế. Cách đó *cũng* không ăn thua, và lý do rất đơn giản: không ai đọc. Một đoạn văn tám mươi chữ về "chuẩn hoá tiếng Việt, tách token, mở rộng synonym, chấm điểm sáu thành phần" là thứ bị lướt qua trong nửa giây.

Cách của dự án là cho người xem *nhìn thấy* quá trình đó xảy ra. Comment ở đầu file nói thẳng ý đồ:

```tsx
// src/components/home/how-it-works.tsx
'use client'

/**
 * src/components/home/how-it-works.tsx — bốn bước, và một demo ghép nối chạy thật.
 *
 * Phần demo là điểm nhấn của cả trang chủ. Nó không gọi server: hai mô tả và
 * kết quả chấm điểm đã được tính sẵn ở tầng trên rồi truyền xuống. Việc của
 * component này chỉ là kể lại quá trình đó theo nhịp — token sáng lên lần lượt,
 * thanh điểm chạy dần, rồi kết luận hiện ra.
 *
 * Cách kể ấy làm được thứ mà một đoạn văn giải thích không làm được: người xem
 * *nhìn thấy* máy đang so từ khoá, thay vì phải tin lời ta nói.
 */
```

Câu cuối là toàn bộ lập luận. Khi hai thẻ mô tả hiện lên cạnh nhau, các từ khoá trùng nhau sáng lên màu tím, sáu thanh điểm chạy dần từ trái sang phải, rồi con số 88% hiện ra kèm dòng "Rất có thể là món này" — người xem không cần tin ai cả. Họ vừa nhìn thấy nó xảy ra.

### Dữ liệu tính sẵn, không gọi server

```tsx
// src/components/home/how-it-works.tsx
const LOST_TOKENS = ['bình', 'nước', 'màu', 'xanh', 'sticker', 'con mèo']
const FOUND_TOKENS = ['bình', 'giữ nhiệt', 'xanh dương', 'sticker', 'con mèo', 'căn tin']
/** Những token khớp nhau sau khi chuẩn hoá và mở rộng synonym. */
const MATCHED = new Set(['bình', 'nước', 'giữ nhiệt', 'xanh', 'xanh dương', 'sticker', 'con mèo'])

const COMPONENTS = [
  { label: 'Cùng loại đồ', value: 1.0, weight: 0.22 },
  { label: 'Cùng màu', value: 1.0, weight: 0.13 },
  { label: 'Mô tả trùng từ khoá', value: 0.78, weight: 0.3 },
  { label: 'Vị trí gần nhau', value: 1.0, weight: 0.15 },
  { label: 'Thời gian hợp lý', value: 1.0, weight: 0.12 },
  { label: 'Cùng hãng', value: 0, weight: 0.08, skipped: true },
]
```

Bốn hằng số này là toàn bộ dữ liệu của demo, và chúng nằm ngay trong file. Không có `fetch` nào, không có Server Action nào, không có truy vấn nào. Đây là quyết định đáng bàn, vì phản xạ đầu tiên của nhiều người sẽ là "gọi bộ ghép nối thật cho nó chân thực".

Bốn lý do để không làm vậy. Thứ nhất là tốc độ: demo phải chạy ngay khi người dùng cuộn tới, không được có một khoảnh khắc chờ mạng — mà chờ mạng đúng lúc muốn gây ấn tượng thì mọi ấn tượng biến mất. Thứ hai là tính ổn định: dữ liệu tính sẵn cho ra đúng một kết quả mỗi lần, nên demo không bao giờ "hỏng" trước mặt khách. Thứ ba là chi phí: trang chủ là trang bị truy cập nhiều nhất, và một lượt chạy bộ ghép nối cho mỗi lượt xem là chi phí thuần tuý lãng phí. Thứ tư, và quan trọng nhất về mặt trung thực: **những con số này là kết quả thật của cặp L002 và F002 trong dữ liệu seed.** Chúng được tính một lần bằng chính engine ở `src/server/matching/`, rồi chép vào đây. Demo là một bản ghi lại, không phải một bản dựng.

Đường ranh giới đạo đức nằm đúng ở chỗ đó. Chép lại kết quả thật để kể lại là trung thực. Bịa ra một bộ số đẹp hơn thực tế thì không, dù người xem không có cách nào biết.

Cặp `LOST_TOKENS` và `FOUND_TOKENS` cũng chính là ví dụ trung tâm của Phần 3. Người mất viết "bình nước màu xanh"; người nhặt viết "bình giữ nhiệt xanh dương có sticker con mèo". Hai người mô tả cùng một vật bằng hai bộ từ gần như không giao nhau. `MATCHED` chứa những token vẫn khớp *sau khi* pipeline tiếng Việt chạy xong — chú ý `'nước'` khớp với `'giữ nhiệt'` và `'xanh'` khớp với `'xanh dương'`, hai cặp chỉ khớp được nhờ bảng synonym. Đó cũng chính là bước từng bị vô hiệu hoá bởi lỗi thật số 1 của dự án, khi hằng số giới hạn 40 phần tử của `keywordList` cắt mất toàn bộ synonym ở những mô tả dài. Sửa xong hằng số đó, điểm của cặp L002↔F002 tăng từ 0,787 lên 0,863.

`COMPONENTS` mô tả sáu thành phần chấm điểm, mỗi thành phần có `value` (điểm thành phần, từ 0 tới 1) và `weight` (trọng số). Thành phần cuối có thêm `skipped: true`, và nó là chi tiết dạy được nhiều nhất trong cả bảng.

### Trọng số chia lại, không tính là 0 điểm

```tsx
// src/components/home/how-it-works.tsx
  const total = COMPONENTS.filter((c) => !c.skipped).reduce((sum, c) => sum + c.weight, 0)
  const score = COMPONENTS.filter((c) => !c.skipped).reduce(
    (sum, c) => sum + (c.value * c.weight) / total,
    0,
  )
```

Hai dòng này là công thức chấm điểm, rút gọn từ engine thật. Đọc theo thứ tự: `total` cộng trọng số của những thành phần *không* bị bỏ qua — năm thành phần, tổng 0,92 chứ không phải 1,00. `score` cộng `value × weight ÷ total` của cùng năm thành phần đó.

Vì sao phải chia lại thay vì tính thành phần thiếu là 0 điểm? Giao diện đã trả lời hộ, bằng đúng một câu:

```tsx
// src/components/home/how-it-works.tsx
            <p className="pt-2 text-xs leading-relaxed text-[var(--fg-subtle)]">
              Thành phần &ldquo;Cùng hãng&rdquo; bị gạch vì cả hai bên đều không ghi hãng. Trọng số
              0,08 của nó được chia lại cho năm thành phần còn lại, thay vì bị tính là 0 điểm.
            </p>
```

Hai bên đều không ghi hãng. Đó không phải bằng chứng rằng hai món khác hãng — đó là *không có thông tin*. Tính nó thành 0 điểm nghĩa là phạt một cặp chỉ vì người dùng để trống một ô không bắt buộc, và hệ quả là mọi mô tả sơ sài đều bị điểm thấp một cách oan uổng. Chia lại trọng số nghĩa là: câu hỏi nào không trả lời được thì bỏ khỏi bài thi, và chấm trên số câu còn lại.

Đây là một nguyên tắc dùng được ở mọi hệ thống chấm điểm, không riêng gì bài toán này: **phân biệt "điểm 0" với "không có dữ liệu".** Hai chuyện đó trông giống nhau trong một ô số nhưng khác hẳn nhau về ý nghĩa, và gộp chúng lại là cách nhanh nhất để một hệ thống chấm điểm cho ra kết quả vô lý.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bài kiểm tra mười câu, thang điểm mười. Cô giáo phát hiện câu số bảy in nhoè, cả lớp không ai đọc được đề. Có hai cách xử lý. Cách thứ nhất: ai cũng bị 0 điểm câu bảy, và cả lớp cao nhất được 9. Cách thứ hai: bỏ câu bảy ra khỏi bài, chấm trên chín câu còn lại rồi quy về thang mười. Cách thứ hai công bằng hơn, vì lỗi không nằm ở học sinh. Hệ thống chấm điểm ghép nối làm đúng cách thứ hai với những thông tin mà cả hai bên đều không cung cấp.

---

## 29.9 Demo chạy theo nhịp: `useInView`, `setTimeout`, và cleanup

Phần còn lại của `MatchingDemo` là cơ chế kể chuyện theo nhịp.

```tsx
// src/components/home/how-it-works.tsx
function MatchingDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!inView) return
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2700),
    ]
    return () => timers.forEach(clearTimeout)
  }, [inView])
```

**Bốn phase, ba mốc thời gian.** Phase 0 là trạng thái nghỉ: hai thẻ mô tả có mặt nhưng token chưa hiện, thanh điểm ở 0, ô kết luận trong suốt. Phase 1 ở giây 0,5: token của hai bên hiện lên lần lượt, những token khớp nhau sáng màu tím. Phase 2 ở giây 1,5: icon quét sáng lên và nảy một nhịp, sáu thanh điểm chạy dần. Phase 3 ở giây 2,7: ô kết luận hiện ra với con số phần trăm.

Tổng thời gian câu chuyện là khoảng ba giây rưỡi. Đó là ngân sách có chủ đích: đủ chậm để mắt bám được từng bước, đủ nhanh để không ai bỏ đi giữa chừng.

**`useInView` chặn demo chạy khi chưa ai nhìn.** Nếu bỏ hook này và cho chuỗi `setTimeout` chạy ngay lúc mount, thì demo đã diễn xong từ lâu trước khi người dùng cuộn tới, và cái họ thấy chỉ là trạng thái cuối. `amount: 0.4` nghĩa là chờ 40% khối lọt vào khung nhìn — cao hơn `Reveal` vì demo cao và cần người dùng thật sự đang nhìn về phía đó. `once: true` giữ cho nó chỉ chạy một lần; cuộn lên cuộn xuống mà demo diễn lại mỗi lần thì trang trở nên khó chịu.

**`return () => timers.forEach(clearTimeout)` là dòng dễ quên nhất và cũng là dòng quan trọng nhất.** Ba `setTimeout` đã được lên lịch trong trình duyệt. Nếu người dùng bấm sang trang khác ở giây thứ nhất, React gỡ component khỏi cây, nhưng ba cái hẹn giờ kia vẫn còn nguyên lịch. Đến giây 1,5 và 2,7, chúng vẫn gọi `setPhase` trên một component không còn tồn tại. Trong React 19, hậu quả không phải một tiếng nổ mà là một cảnh báo và một chút bộ nhớ bị giữ lại; nhưng cùng lỗi đó ở một component nặng hơn — chẳng hạn một cái đang mở kết nối SSE — thì thành rò rỉ thật.

Quy tắc rút ra: **mọi thứ bạn đăng ký trong `useEffect` đều phải được huỷ trong hàm trả về.** `setTimeout` đi với `clearTimeout`, `setInterval` đi với `clearInterval`, `addEventListener` đi với `removeEventListener`, `IntersectionObserver` đi với `disconnect()`, `requestAnimationFrame` đi với `cancelAnimationFrame`. Chương 27 đã áp đúng quy tắc này ở `Counter` và ở `Particles`; Chương 30 sẽ áp lại ở `IntersectionObserver` của feed.

**Vì sao ba `setTimeout` chứ không phải ba `setTimeout` lồng nhau.** Cách lồng nhau — hẹn giờ thứ nhất xong thì đặt hẹn giờ thứ hai — cũng chạy đúng, nhưng cleanup khó hơn hẳn: bạn phải giữ ID của cái đang chạy trong một `ref` và huỷ đúng cái đó. Ba hẹn giờ độc lập, đặt cùng lúc với ba mốc tuyệt đối, cho một mảng ba ID và một dòng cleanup duy nhất.

### Trạng thái điều khiển giao diện

Biến `phase` được đọc ở bốn chỗ, và mỗi chỗ dùng một kỹ thuật khác nhau:

```tsx
// src/components/home/how-it-works.tsx
          <DemoCard
            kind="lost"
            title="L002 · Bình nước màu xanh"
            note="Mất tại Căn tin, 12:00 hôm nay"
            tokens={LOST_TOKENS}
            active={phase >= 1}
          />
```

Ở đây `phase >= 1` được rút thành một boolean rồi truyền xuống làm prop `active`. `DemoCard` không biết gì về phase, nó chỉ biết "đã tới lúc hiện token chưa". Đây là cách chia trách nhiệm đúng: component con không nên biết về máy trạng thái của cha.

```tsx
// src/components/home/how-it-works.tsx
            <motion.div
              animate={phase >= 2 ? { scale: [1, 1.14, 1] } : {}}
              transition={{ duration: 0.6 }}
              className={cn(
                'flex size-14 items-center justify-center rounded-2xl transition-colors duration-500',
                phase >= 2
                  ? 'from-brand-600 to-aqua-500 bg-gradient-to-br text-white'
                  : 'bg-[var(--card-hover)] text-[var(--fg-subtle)]',
              )}
            >
              <ScanSearch className="size-6" />
            </motion.div>
```

Icon quét ở giữa hai thẻ dùng `phase` theo hai cách cùng lúc. `animate={{ scale: [1, 1.14, 1] }}` là một **keyframe array**: giá trị chạy qua ba mốc theo thứ tự, cho ra một nhịp phồng lên rồi xẹp về. Còn `cn(...)` đổi màu nền từ xám sang gradient — và phần đổi màu đó do CSS lo qua `transition-colors duration-500`, không phải do thư viện. Nguyên tắc quen thuộc: cái gì CSS làm được thì để CSS làm.

```tsx
// src/components/home/how-it-works.tsx
                  <motion.div
                    className={cn(
                      'h-full rounded-full',
                      component.skipped
                        ? 'bg-[var(--border-strong)]'
                        : 'from-brand-500 to-aqua-400 bg-gradient-to-r',
                    )}
                    initial={{ width: 0 }}
                    animate={phase >= 2 ? { width: `${component.value * 100}%` } : { width: 0 }}
                    transition={{ duration: 0.8, delay: index * 0.09, ease: [0.16, 1, 0.3, 1] }}
                  />
```

Sáu thanh điểm chạy từ `width: 0` tới độ rộng tương ứng với `value`, lệch nhau `index * 0.09` giây. Thanh của thành phần bị bỏ qua có `value: 0` nên nó đứng nguyên ở 0, và màu của nó cũng khác — xám thay vì gradient — nên mắt phân biệt được ngay "cái này không tính" với "cái này tính nhưng điểm thấp".

Cuối cùng, ô kết luận:

```tsx
// src/components/home/how-it-works.tsx
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={phase >= 3 ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-6 text-center"
          >
            <CheckCircle2 className="size-9 text-emerald-400" />
            <p className="mt-3 font-mono text-4xl font-bold text-emerald-300 tabular-nums">
              {(score * 100).toFixed(0)}%
            </p>
            <p className="mt-1 text-sm font-semibold">Rất có thể là món này</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
              Vượt ngưỡng 42%, nên hệ thống gửi thông báo cho cả hai bên và chờ người xác nhận.
            </p>
          </motion.div>
```

Ba dòng chữ trong ô này làm ba việc khác nhau, và không dòng nào thừa. Con số là kết quả. "Rất có thể là món này" là bản dịch con số sang tiếng người — vì `88%` tự nó không nói cho học sinh lớp 10 biết nên làm gì tiếp. Dòng cuối nói ra ngưỡng và hành động kế tiếp, tức là hệ thống tự giải thích quyết định của nó. Chủ đề "hệ thống chấm điểm phải giải thích được" sẽ trở lại đầy đủ ở Chương 32, khi trang chi tiết phải trình bày cùng thông tin đó cho một người đang thật sự chờ đồ của mình.

> **TỪ HỆ THỐNG THẬT.** `MatchingDemo` nằm ở `src/components/home/how-it-works.tsx` dòng 124–251, và nó là component duy nhất trong `src/components/home/` có state. `HowItWorks` và `QuickActions` ở cùng file không có state nào, nhưng chúng vẫn nằm sau `'use client'` ở dòng đầu — directive đánh dấu cả file chứ không đánh dấu từng hàm. Đó là một cái giá nhỏ đã được chấp nhận có ý thức: tách `MatchingDemo` ra file riêng sẽ tiết kiệm được vài kilobyte, đổi lại là một file nữa để mở. Với ba component ngắn dùng chung một bộ import thì cân bằng nghiêng về phía để chung.

---

## 29.10 Ba khối cuối, và vì sao chúng không cần một dòng JavaScript

Nửa dưới trang chủ gồm ba khối, và cả ba đều render hoàn toàn ở server.

**Tin mới nhất.** Tám thẻ, dữ liệu từ `recent`, bọc trong `Stagger`:

```tsx
// src/app/page.tsx
          <Stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((item) => (
              <StaggerItem key={item.id}>
                <ItemCard item={item} className="h-full" />
              </StaggerItem>
            ))}
          </Stagger>
```

`Stagger` và `StaggerItem` là Client Component, nhưng `ItemCard` bên trong thì không. Pattern này đáng nhớ và Chương 30 sẽ nói kỹ: một Client Component *có thể* nhận Server Component làm `children`. Cái đi xuống trình duyệt là mã của `Stagger`, không phải mã của `ItemCard` — nội dung thẻ đã được render sẵn thành HTML ở server rồi truyền xuống như một phần tử đã dựng.

**Điểm nóng thất lạc.** Sáu địa điểm mất đồ nhiều nhất, mỗi cái kèm một thanh tỉ lệ:

```tsx
// src/app/page.tsx
                <ol className="mt-7 space-y-2.5">
                  {hotspots.map((spot, index) => {
                    const max = hotspots[0]?.count ?? 1
                    return (
                      <li key={spot.id} className="flex items-center gap-3.5">
```

`const max = hotspots[0]?.count ?? 1` lấy số của địa điểm đứng đầu làm mốc 100%, vì mảng đã được `getHotspots` sắp giảm dần. Toán tử `?.` chặn trường hợp mảng rỗng, và `?? 1` chặn phép chia cho 0 — hai lớp bảo vệ trong một dòng, cho một trường hợp chỉ xảy ra ở ngày đầu tiên chạy hệ thống.

Thanh tỉ lệ được vẽ bằng `style={{ width: `${(spot.count / max) * 100}%` }}`, tức là giá trị tính lúc chạy đi qua `style` chứ không qua class Tailwind. Đây đúng là quy tắc phân biệt ở Chương 26: giá trị nào biết trước lúc viết code thì dùng class, giá trị nào chỉ biết lúc chạy thì dùng `style`.

Đoạn mô tả của khối này đáng đọc, vì nó nói ra lý do khối tồn tại: *"Con số này không chỉ để xem cho biết. Nhà trường dùng nó để quyết định đặt tủ đồ thất lạc ở đâu, và dán mã QR ở chỗ nào trước."* Một số liệu có người dùng thật thì đáng hiện; một số liệu chỉ để trang trí thì không.

**Bảng vàng trung thực.** Năm người trả lại nhiều đồ nhất, cũng render thẳng ở server. Câu mô tả của khối này chốt một luật sản phẩm: *"Điểm chỉ được cộng khi món đồ thật sự về tay chủ, không phải khi đăng tin."* Nếu điểm cộng theo số tin đăng, hệ thống sẽ tự dạy người ta đăng thật nhiều tin. Điểm chỉ cộng khi đồ về tay chủ thì thứ được thưởng là kết quả, không phải hoạt động.

Cả ba khối này cộng lại không gửi xuống trình duyệt một byte JavaScript nào của riêng chúng. Chúng dùng `Reveal` và `Stagger` — hai Client Component đã có sẵn trong bundle vì hero cũng dùng — nhưng bản thân nội dung là HTML tĩnh. Với một trang mà đích đến là người dùng 4G pin 18%, đó không phải chi tiết nhỏ.

---

## 29.11 Ranh giới Server/Client: bảng tổng kết và cách tự kiểm

Cả trang chủ có mười thành phần. Bảng dưới đây là bảng tra khi bạn phải quyết định một component mới thuộc phía nào:

| Thành phần | File | Phía | Vì sao |
|---|---|---|---|
| `HomePage` | `src/app/page.tsx` | server | gọi Prisma trực tiếp |
| `Hero` | `components/home/hero.tsx` | client | `useScroll`, `useRef`, `useReducedMotion` |
| `Marquee` | `components/home/hero.tsx` | client | cùng file với `Hero` |
| `HowItWorks` | `components/home/how-it-works.tsx` | client | cùng file với `MatchingDemo` |
| `MatchingDemo` | `components/home/how-it-works.tsx` | client | `useState`, `useEffect`, `useInView` |
| `QuickActions` | `components/home/how-it-works.tsx` | client | cùng file |
| `Reveal` / `Stagger` | `components/motion/reveal.tsx` | client | dùng `motion` |
| `ItemCard` | `components/item/item-card.tsx` | server | chỉ hiển thị, hover bằng CSS |
| `Container` / `Badge` / `Avatar` | `components/ui/primitives.tsx` | server | không state, không event |
| Khối điểm nóng, bảng vàng | viết thẳng trong `page.tsx` | server | chỉ hiển thị dữ liệu |

Ba dòng "cùng file" trong bảng nói lên một chuyện quan trọng: `'use client'` đánh dấu **file**, không đánh dấu hàm. `Marquee` không có state nào và về nguyên tắc có thể là Server Component, nhưng nó nằm cùng file với `Hero` nên nó đi xuống trình duyệt cùng. Nếu một ngày `hero.tsx` phình lên và chi phí đó thành đáng kể, cách sửa là tách file, không phải xoá directive.

Quy tắc quyết định, gọn thành ba câu hỏi. Component này có `useState`, `useEffect`, hay bất kỳ hook nào không? Nó có `onClick`, `onChange`, `onMouseMove`, hay bất kỳ event handler nào không? Nó có gọi `window`, `document`, `localStorage` không? Có một câu trả lời "có" thì nó phải là Client Component. Cả ba đều "không" thì để nó ở server, và bạn tiết kiệm được đúng phần JavaScript đó.

Nguyên tắc bổ sung, và đây mới là phần khó làm đúng: **đẩy biên giới xuống càng sâu càng tốt.** Một trang mà bạn dán `'use client'` lên chính `page.tsx` thì mọi thứ bên dưới đều thành client, kể cả tám thẻ tin và hai cột số liệu. Trang chủ này làm ngược: `page.tsx` ở server, và biên giới được đẩy xuống đúng hai file lá.

> **DỪNG LẠI VÀ THỬ.** Chạy `npm run build` rồi đọc bảng kết quả in ra terminal. Cột "First Load JS" của dòng `/` là tổng số JavaScript mà trình duyệt phải tải để trang chủ chạy được đầy đủ. Ghi con số đó ra giấy. Bây giờ mở `src/app/page.tsx`, thêm `'use client'` vào dòng đầu tiên — build sẽ hỏng vì Server Component không import được `db`, nên thay vào đó hãy làm thí nghiệm ngược lại: mở `src/components/item/item-card.tsx`, thêm `'use client'` vào dòng đầu, rồi build lại. So hai con số. Bạn vừa đo được cái giá của một directive đặt nhầm chỗ. Nhớ hoàn tác.

---

## 29.12 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào bạn phải mở sách mới trả lời được thì đọc lại cả mục đó.

1. Vì sao `page.tsx` gọi được `db.item.findMany` trực tiếp, còn `hero.tsx` thì không? Nêu cơ chế, không chỉ nêu quy tắc.
2. `'use client'` trong `hero.tsx` có làm `page.tsx` thành Client Component không? Giải thích chữ "biên giới".
3. Bốn truy vấn trong `Promise.all` mất bao lâu so với bốn `await` xếp dọc? Vẽ lại sơ đồ bằng lời.
4. Khi nào **không** được gộp truy vấn vào `Promise.all`? Cho một ví dụ cụ thể trong LostLink.
5. `Promise.all` và `Promise.allSettled` khác nhau ở chỗ nào? Trang chủ chọn cái nào và vì sao đó là lựa chọn đúng ở đây?
6. `revalidate = 30` nghĩa là gì với lượt truy cập thứ nhất sau khi hết 30 giây? Người đó nhận bản mới hay bản cũ?
7. Trang nào trong LostLink bắt buộc phải để `revalidate = 0`? Nêu hậu quả cụ thể nếu cache một trang như vậy.
8. `offset: ['start start', 'end start']` — mốc thứ nhất ứng với thời điểm nào, mốc thứ hai ứng với thời điểm nào?
9. `prefersReduced ? '0%' : '22%'` đặt bên trong `useTransform` chứ không bọc quanh nó. Vì sao cách bọc quanh là sai?
10. Ô "Thời gian trung bình" hiện dấu gạch ngang khi chưa có dữ liệu. Nêu hai cách xử lý khác và nói mỗi cách hỏng ở đâu.
11. Vì sao `getStats()` trả `null` cho `averageResolveHours` chứ không trả 0?
12. `const doubled = [...words, ...words]` giải quyết vấn đề gì? Bỏ nó đi thì người dùng thấy gì sau 32 giây?
13. Vì sao `accent` trong `STEPS` lưu chuỗi class viết đủ chứ không ghép bằng template string? Lỗi lộ ra ở lệnh nào?
14. Nêu bốn lý do `MatchingDemo` dùng dữ liệu tính sẵn thay vì gọi bộ ghép nối thật. Lý do nào là lý do về mặt trung thực?
15. Giải thích công thức chia lại trọng số. Vì sao "không có dữ liệu" không được tính là 0 điểm?
16. `useInView` với `once: true` chặn chuyện gì? Bỏ hook đó đi thì người dùng cuộn tới sẽ thấy gì?
17. `return () => timers.forEach(clearTimeout)` chặn chuyện gì? Mô tả tình huống cụ thể khi thiếu nó.
18. `animate={{ scale: [1, 1.14, 1] }}` là cú pháp gì, và nó khác `animate={{ scale: 1.14 }}` thế nào?
19. `ItemCard` là Server Component nhưng nằm bên trong `StaggerItem` là Client Component. Cái gì được gửi xuống trình duyệt trong trường hợp này?
20. Nêu ba câu hỏi để quyết định một component thuộc phía server hay phía client. `Marquee` trả lời "không" cả ba, vậy vì sao nó vẫn ở phía client?

---

## 29.13 Prompt cho chương này

### Prompt 1 — Thêm một khối số liệu mới vào trang chủ

```text
# ROLE
Bạn là fullstack engineer làm việc với Next.js App Router và Prisma.
Bạn sửa code tối thiểu, không refactor những phần không được yêu cầu,
và luôn giữ ranh giới Server Component / Client Component đúng chỗ nó đang nằm.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và nhặt được đồ trong trường.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7.10,
PostgreSQL 17, Tailwind CSS 4.3, thư viện chuyển động là gói "motion" 13.1.1
(import từ 'motion/react', KHÔNG phải 'framer-motion').
File cần sửa: src/app/page.tsx (dán nguyên văn ở cuối prompt này).
File này là Server Component, không có 'use client', và mở đầu thân hàm bằng một
Promise.all lấy bốn thứ: getStats(), db.item.findMany(...), getHotspots(6),
getLeaderboard(5). Nó có dòng export const revalidate = 30.
Service đã có sẵn trong src/server/services/items.ts, dùng được ngay:
  getStats()            trả về { totalLost, totalFound, total, returned,
                          activeSearching, thisMonth, returnRate, averageResolveHours }
  getCategoryStats()    trả về Array<{ category, kind, count }>
  getHotspots(limit)    trả về địa điểm kèm count, đã sắp giảm dần
  getDailyTrend(days)   trả về Array<{ day, kind, count }>
Component nền dùng được: Container, SectionHeading, Badge, Avatar từ
'@/components/ui/primitives'; Reveal, Stagger, StaggerItem từ '@/components/motion/reveal'.
Token CSS: --fg, --fg-muted, --fg-subtle, --bg-sunken, --card-hover, --border, --border-strong.

# GOAL
Thêm một section mới vào trang chủ, đặt ngay sau khối "Tin mới nhất": bảng xếp hạng
năm loại đồ hay bị mất nhất, mỗi dòng có tên loại, số tin, và một thanh tỉ lệ.
Kết quả cuối cùng là file page.tsx đã sửa, chạy được ngay bằng npm run dev.

# CONSTRAINTS
- page.tsx phải VẪN LÀ Server Component: cấm thêm 'use client', cấm thêm hook,
  cấm thêm event handler
- Truy vấn mới phải được gộp vào Promise.all đang có, không thêm await riêng
- Cấm sửa export const revalidate
- Cấm sửa hoặc thêm hàm trong src/server/services/items.ts; chỉ dùng hàm đã liệt kê
- Cấm thêm dependency mới
- Cấm ghép chuỗi class Tailwind bằng template string; mọi class phải viết đủ
- Giá trị tính lúc chạy (bề rộng thanh tỉ lệ) phải đi qua thuộc tính style, không qua class

# RULES
1. Đặt lời gọi service mới vào đúng mảng của Promise.all và thêm tên biến vào
   destructuring, giữ nguyên thứ tự bốn phần tử cũ.
2. Chặn chia cho 0: mảng có thể rỗng ở ngày đầu chạy hệ thống.
3. Dùng thẻ danh sách có ngữ nghĩa đúng cho bảng xếp hạng, không dùng div lồng div.
4. Bọc section mới bằng Reveal, không tự viết motion.div.
5. Tên loại đồ lấy từ bảng meta trong '@/config/taxonomy', không gõ tay tiếng Việt.
6. Nếu bạn cho rằng cần một hàm service mới, ghi rõ chữ ký hàm đề xuất trong một
   comment thay vì tự thêm vào file service.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file page.tsx sau khi sửa, có dòng
comment đường dẫn ở đầu. Sau khối code, đúng một dòng ghi tên hàm service đã dùng thêm.
Không kèm lời dẫn, không giải thích dài.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] File không có 'use client', không có useState, useEffect, onClick
- [ ] Chỉ có đúng một Promise.all trong file, và nó chứa cả truy vấn mới
- [ ] export const revalidate = 30 không đổi một ký tự nào
- [ ] Không có template string nào sinh ra class Tailwind
- [ ] Có ít nhất một phép chặn chia cho 0 trong đoạn thêm mới
```

**Vì sao prompt này viết như vậy.** Dòng CONSTRAINTS đầu tiên — "page.tsx phải VẪN LÀ Server Component" — là dòng cứu bạn nhiều nhất, vì nó chặn phản xạ mạnh nhất của mô hình: gần như mọi ví dụ React mà nó học được đều bắt đầu bằng `'use client'`, và nếu directive đó lọt vào `page.tsx` thì dòng `import { db }` lập tức thành lỗi build với một thông báo không nói rõ nguyên nhân. Việc liệt kê đủ chữ ký bốn hàm service trong CONTEXT chặn một thói quen khác: mô hình sẽ bịa ra `getTopCategories()` nghe rất hợp lý nhưng không tồn tại, và bạn chỉ phát hiện lúc chạy. RULES số 1 nói rõ "giữ nguyên thứ tự bốn phần tử cũ" vì destructuring theo vị trí — đảo thứ tự trong mảng mà quên đảo tên biến là một lỗi im lặng mà TypeScript có thể không bắt được nếu hai kiểu tình cờ giống nhau. RULES số 2 và dòng EVALUATION cuối cùng là cùng một mối lo viết hai lần: mô hình gần như không bao giờ tự nghĩ tới trường hợp database rỗng, vì nó chưa từng phải chạy code của mình vào ngày đầu tiên. RULES số 6 dạy mô hình báo cáo thay vì tự mở rộng phạm vi sang file khác.

### Prompt 2 — Kiểm tra ranh giới Server/Client của một trang

```text
# ROLE
Bạn là reviewer chuyên rà ranh giới Server Component / Client Component trong
Next.js App Router. Bạn chỉ báo cáo thứ đọc được trực tiếp từ code đã dán,
không suy đoán về file không có, không đề xuất đổi thiết kế giao diện.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9.
Luật của Next.js App Router, chép nguyên để không phải nhớ:
  1. File trong src/app/ mặc định là Server Component
  2. 'use client' đánh dấu cả FILE, không đánh dấu từng hàm trong file
  3. Directive phải là câu lệnh đầu tiên của file; đặt sau import là mất hiệu lực
  4. Mọi file được import từ một file có 'use client' cũng đi xuống trình duyệt
  5. Server Component có thể truyền Server Component làm children cho Client Component;
     khi đó phần children vẫn render ở server
  6. Prop truyền qua biên giới server→client phải serialize được: cấm hàm, cấm Map,
     cấm Set, cấm class instance; Date được Next.js xử lý riêng nhưng nên tránh
Dự án có quy ước riêng: đẩy biên giới 'use client' xuống càng sâu càng tốt, và
src/components/ui/ phải luôn là Server Component.
Thư mục cần rà: (dán nguyên văn các file ở cuối prompt này).

# GOAL
Rà toàn bộ file được dán và tìm bốn loại vấn đề: (a) 'use client' đặt cao hơn mức
cần thiết, kéo theo component lẽ ra ở server; (b) directive đặt sai vị trí nên mất
hiệu lực; (c) prop không serialize được truyền qua biên giới server→client;
(d) file trong src/components/ui/ có 'use client'.
Kết quả cuối cùng là một bảng vấn đề và một đề xuất sửa cho mỗi vấn đề.

# CONSTRAINTS
- Chỉ báo cáo vấn đề nhìn thấy được trong code đã dán
- Không đề xuất đổi tên component, tên prop, hay cấu trúc thư mục
- Không đề xuất thêm thư viện state management
- Không báo cáo vấn đề về CSS, đặt tên, hay thứ tự import
- Không đề xuất tách file khi component đó dưới ba mươi dòng

# RULES
1. Bảng có đúng bốn cột: File và dòng | Loại vấn đề (a/b/c/d) | Hậu quả cụ thể | Cách sửa một câu.
2. Cột "Hậu quả cụ thể" phải nói ra thứ người dùng hoặc lập trình viên thật sự gặp,
   không được viết chung chung kiểu "ảnh hưởng hiệu năng".
3. Với loại (a), nói rõ component nào lẽ ra ở server và ước lượng nó chiếm bao nhiêu
   phần trăm số dòng của file.
4. Với loại (c), chỉ đích danh prop nào và kiểu dữ liệu nào không serialize được.
5. Nếu một file không có vấn đề nào, ghi tên file đó vào một dòng riêng dưới bảng.
6. Không báo cáo lại những chỗ đã đúng, kể cả khi bạn thấy có cách viết hay hơn.

# OUTPUT
Trả về theo đúng thứ tự: (1) bảng Markdown bốn cột; (2) với mỗi dòng bảng, một đoạn
tối đa ba câu mô tả cách sửa; (3) một dòng cuối ghi tổng số file đã rà và tổng số vấn đề.
Không kèm lời dẫn, không tóm tắt mở đầu.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi dòng bảng trỏ tới một số dòng cụ thể trong code đã dán
- [ ] Không có ô "Hậu quả cụ thể" nào viết chung chung
- [ ] Mọi vấn đề loại (c) đều nêu đích danh tên prop và kiểu dữ liệu
- [ ] Tổng số file đã rà khớp với số file thật sự được dán
- [ ] Không có đề xuất nào nằm ngoài bốn loại a, b, c, d
```

**Vì sao prompt này viết như vậy.** Sáu luật của App Router được chép nguyên vào CONTEXT vì đây là vùng kiến thức mà mô hình rất dễ trả lời theo bản cũ: Pages Router có mô hình hoàn toàn khác, và tài liệu về nó nhiều hơn hẳn trên Internet. Luật số 5 — Server Component làm `children` của Client Component — là luật bị hiểu sai nhiều nhất; không chép nó vào thì mô hình sẽ báo nhầm mọi `<Stagger><ItemCard /></Stagger>` là vi phạm. RULES số 2 cấm cột hậu quả viết chung chung, vì "ảnh hưởng hiệu năng" là câu trả lời mặc định khi mô hình không thật sự hiểu chuyện gì xảy ra, và một báo cáo toàn câu đó thì không dùng được để quyết định sửa cái nào trước. RULES số 3 buộc nêu tỉ lệ số dòng, cho bạn một tiêu chí xếp thứ tự ưu tiên thay vì một danh sách phẳng. CONSTRAINTS "không đề xuất tách file khi component dưới ba mươi dòng" chốt đúng cái đánh đổi đã bàn ở mục 29.11: tách file có giá của nó, và một reviewer máy móc sẽ đề xuất tách mọi thứ.

### Prompt 3 — Viết một demo minh hoạ chạy theo nhịp

```text
# ROLE
Bạn là frontend engineer viết component minh hoạ cho trang chủ một sản phẩm.
Bạn ưu tiên thứ chạy được ngay, không phụ thuộc mạng, và tôn trọng cài đặt
trợ năng của người dùng.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4.3. Thư viện chuyển động: gói "motion" 13.1.1, import từ 'motion/react'
(KHÔNG phải 'framer-motion').
Trang chủ đã có một demo cùng loại tên MatchingDemo trong
src/components/home/how-it-works.tsx, và component mới phải theo đúng khuôn của nó:
  - dữ liệu minh hoạ là hằng số khai ngay trong file, KHÔNG gọi server, KHÔNG fetch
  - dùng useInView(ref, { once: true, amount: 0.4 }) để chỉ chạy khi cuộn tới
  - dùng một biến state tên phase kiểu number, tăng dần qua các mốc thời gian
  - đặt các setTimeout trong một useEffect, và huỷ tất cả trong hàm cleanup
  - đường cong chuyển động dùng chung là mảng [0.16, 1, 0.3, 1]
  - class gộp bằng hàm cn từ '@/lib/utils'
Token CSS có sẵn: --fg, --fg-muted, --fg-subtle, --bg-sunken, --card-hover,
--border, --border-strong. Ngoài ra có thang màu brand-*, aqua-*, và các màu Tailwind.

# GOAL
Viết một component mới tên QrFlowDemo minh hoạ luồng quét mã QR: người nhặt được đồ
đứng tại chỗ, quét mã dán trên tường, hệ thống tự điền địa điểm vào form. Ba giai đoạn:
(1) hiện mã QR và điện thoại, (2) tia quét chạy qua mã, (3) form hiện ra với ô địa
điểm đã điền sẵn và sáng lên. Kết quả cuối cùng là nội dung một file mới
src/components/home/qr-flow-demo.tsx.

# CONSTRAINTS
- Bắt buộc 'use client' ở dòng đầu tiên, trước cả khối comment
- Cấm import từ 'framer-motion'
- Cấm gọi fetch, cấm gọi Server Action, cấm import bất cứ thứ gì từ '@/server/'
- Cấm thêm dependency; icon chỉ lấy từ 'lucide-react'
- Cấm dùng màu hex hoặc rgb viết trực tiếp
- Tổng thời gian ba giai đoạn không quá 4 giây
- Mọi lời gọi hook phải nằm ở thân component, không nằm sau if hay sau &&

# RULES
1. Mở đầu file bằng khối comment cùng dạng với how-it-works.tsx: đường dẫn, component
   làm gì, và một câu nói rõ vì sao dữ liệu được tính sẵn thay vì gọi server.
2. Mọi setTimeout phải được gom vào một mảng và huỷ hết trong hàm cleanup của useEffect.
3. Chữ hiển thị trên màn hình viết bằng tiếng Việt; tên biến và comment trong code
   viết bằng tiếng Anh trừ khi đang giải thích quyết định thiết kế.
4. Phần trang trí thuần tuý (tia quét, hình mã QR) phải có aria-hidden.
5. Không tự viết animation vòng lặp bằng requestAnimationFrame; dùng motion hoặc CSS.
6. Nếu bạn cho rằng demo này nên gộp vào how-it-works.tsx thay vì tạo file mới, nói rõ
   ở một dòng trước khối code thay vì tự quyết định.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ nội dung file mới, có dòng comment
đường dẫn ở đầu. Sau khối code, đúng một dòng ghi cú pháp đặt component vào page.tsx.
Không kèm lời dẫn, không giải thích dài.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Dòng đầu tiên của file là 'use client', đứng trước khối comment
- [ ] Không có chuỗi 'framer-motion', không có fetch, không có import từ '@/server/'
- [ ] Mọi setTimeout đều xuất hiện trong hàm cleanup của useEffect
- [ ] Có useInView với once: true
- [ ] Không có mã màu hex hoặc rgb( trong file
- [ ] Tổng các mốc thời gian trong useEffect không vượt quá 4000
```

**Vì sao prompt này viết như vậy.** CONTEXT mô tả khuôn của `MatchingDemo` thành sáu gạch đầu dòng cụ thể thay vì nói "làm giống file kia", vì "giống" là một chỉ dẫn mà mỗi mô hình hiểu một kiểu, còn `useInView(ref, { once: true, amount: 0.4 })` thì chỉ có một cách hiểu. Ba lệnh cấm trong CONSTRAINTS — không `fetch`, không Server Action, không import từ `@/server/` — là ba cách diễn đạt của cùng một luật, và chúng cần cả ba vì mô hình rất muốn làm demo "chân thực" bằng cách gọi dữ liệu thật; đây chính là quyết định đã bàn ở mục 29.8, và nó đủ phản trực giác để cần nói ba lần. RULES số 2 cùng dòng EVALUATION tương ứng chặn lỗi rò rỉ ở mục 29.9 — mô hình viết `setTimeout` rất tự nhiên nhưng quên `clearTimeout` cũng rất tự nhiên. RULES số 5 chặn một hướng đi tốn kém: mô hình đôi khi tự viết vòng lặp `requestAnimationFrame` cho tia quét, và bạn nhận về sáu mươi dòng code làm thứ mà một `@keyframes` bốn dòng đã làm được. RULES số 6, như ở hai prompt trước, buộc mô hình đặt câu hỏi thay vì tự quyết một chuyện thuộc về kiến trúc thư mục.

---

## 29.14 Nếu bị kẹt

**`PrismaClientInitializationError: Can't reach database server`.** Container Postgres chưa chạy. `docker compose ps` để xem, `docker compose up -d` để bật, rồi đối chiếu `DATABASE_URL` trong `.env` với cổng container đang mở. Nếu vẫn lỗi, chạy `npx prisma migrate dev`.

**`You're importing a component that needs useRef` khi mở trang chủ.** Một file dùng hook nhưng thiếu `'use client'`, hoặc directive bị đặt sau một `import` nên mất hiệu lực. Mở file được nêu tên và kiểm tra dòng đầu tiên thật sự của nó.

**`Error: Functions cannot be passed directly to Client Components`.** Bạn đang truyền một hàm qua biên giới server sang client. Prop truyền qua biên giới đó phải serialize được. Cách sửa: hoặc chuyển hàm đó vào chính Client Component, hoặc dùng Server Action — Chương 31 nói kỹ.

**Trang chủ hiện `NaN%` ở ô tỉ lệ.** Database rỗng, và `total` bằng 0. Kiểm tra `getStats()` có dòng `total > 0 ? returned / total : 0` không. Cùng loại lỗi đó cũng có thể xảy ra ở thanh tỉ lệ điểm nóng nếu thiếu `?? 1`.

**Số trên badge không đổi dù vừa đăng tin mới.** Cache ISR còn hiệu lực. Chờ hết 30 giây rồi tải lại hai lần — lần thứ nhất kích hoạt dựng lại, lần thứ hai mới nhận bản mới. Nếu bạn muốn nó cập nhật ngay sau khi đăng tin, thêm `revalidatePath('/')` vào Server Action tạo tin.

**Dải chữ chạy bị giật về đầu sau mỗi vòng.** Thiếu `[...words, ...words]`, hoặc keyframe đang dịch `-100%` thay vì `-50%`. Hai thứ đó phải khớp nhau: nhân đôi mảng thì dịch một nửa.

**Màu nền của thẻ trong `STEPS` biến mất sau `npm run build` nhưng vẫn đúng lúc `npm run dev`.** Bạn đang ghép chuỗi class Tailwind ở đâu đó. Tìm dấu backtick và ký hiệu `${` trong file. Chương 25 nói kỹ về cơ chế quét file của Tailwind.

**Demo ghép nối đã chạy xong trước khi bạn cuộn tới.** Thiếu `useInView`, hoặc `amount` đặt quá thấp. Kiểm tra `useInView(ref, { once: true, amount: 0.4 })` và kiểm tra `ref` có thật sự được gắn vào thẻ ngoài cùng của demo không.

**Console cảnh báo về cập nhật state trên component đã unmount.** Thiếu cleanup trong `useEffect`. Tìm mọi `setTimeout`, `setInterval`, `addEventListener` trong file và kiểm tra hàm trả về của effect có huỷ hết chúng không.

**`npm run build` xanh nhưng trang chủ lỗi lúc chạy.** Lỗi database không xuất hiện lúc build vì build không kết nối database cho một trang có `revalidate` là số. Chạy `npm run start` sau khi build và mở trang thật để kiểm tra.

**Đọc thêm ở đâu.** Trang "Server and Client Components" trong tài liệu Next.js là nguồn chuẩn cho mục 29.1 và 29.11, đọc kỹ phần "Interleaving Server and Client Components". Trang "Caching" của Next.js giải thích ISR chi tiết hơn mục 29.3, đáng đọc khi bạn phải chọn `revalidate` cho một trang khác. Về `Promise.all` và các anh em của nó, tài liệu MDN của `Promise` ngắn và đủ. Chương 30 dựng trang feed với cursor pagination và cuộn vô hạn; Chương 32 quay lại chủ đề "hệ thống chấm điểm phải giải thích được" mà mục 29.8 mới chỉ chạm tới.

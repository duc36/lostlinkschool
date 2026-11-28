# Chương 28 — Layout gốc, header và dark mode

> **Sau chương này bạn làm được gì**
> - Viết được `src/app/layout.tsx` có font tự host, metadata đầy đủ và `viewport` khai thành export riêng
> - Dựng được dark mode không loé một nhịp nền sáng ở lần tải đầu tiên
> - Giải thích được vì sao nút đổi theme phải chờ `mounted` rồi mới vẽ icon, và vì sao ô trống thay thế phải đúng kích thước
> - Dựng được header sticky đổi nền theo vị trí cuộn mà không render lại theo từng pixel
> - Nối được một chuông thông báo realtime bằng `EventSource` có sẵn của trình duyệt, không thêm một dependency nào
>
> **Bạn cần có trước:** Chương 25 (token Tailwind), Chương 26 (bộ component nền), Chương 27 (motion primitive). Dự án chạy được bằng `npm run dev`.   **Thời gian ước lượng:** 150 phút

Mười một giờ đêm, Đức tắt đèn phòng, mở laptop, gõ địa chỉ dự án của mình. Màn hình loé trắng một nhịp rồi mới chuyển sang nền tối. Một nhịp thôi — chưa tới một phần tư giây — nhưng trong bóng tối thì một phần tư giây ánh sáng trắng đủ làm mắt nhức, và Đức phải chớp mắt mấy cái mới đọc được chữ.

Đức thử lại. Vẫn thế. Tải lại lần nữa, vẫn loé. Đức mở DevTools, xem cây DOM, thấy thẻ `<html>` có class `dark` đúng như mong đợi. Vậy tại sao vẫn trắng? Câu trả lời nằm ở chữ "khi nào": class `dark` được gắn đúng, nhưng gắn hơi muộn — muộn hơn khoảnh khắc trình duyệt vẽ khung hình đầu tiên lên màn hình. Trong khoảng thời gian giữa hai mốc đó, trang vẫn dùng bộ màu mặc định, và bộ màu mặc định là nền sáng.

Lỗi này có tên riêng trong nghề: **flash of wrong theme** — cú loé sai theme. Nó không làm trang hỏng, không có thông báo lỗi nào, không có test nào bắt được. Nó chỉ làm người dùng khó chịu mỗi lần mở trang, và người dùng thường không mô tả được chính xác họ khó chịu vì cái gì.

Chương này giải bài toán đó, nhưng không dừng ở đó. Cú loé sai theme chỉ là một triệu chứng của một câu hỏi lớn hơn: **những thứ chỉ được phép có đúng một lần trong cả trang web thì đặt ở đâu, và đặt vào lúc nào?** Thẻ `<html>`, font, provider của theme, thanh toast, metadata, header, footer — tất cả đều thuộc nhóm đó. Chỗ của chúng là layout gốc, và cách layout gốc hoạt động có vài đặc tính đáng ngạc nhiên mà nếu không biết thì bạn sẽ viết ra đúng cú loé của Đức.

---

## 28.1 Layout gốc là gì, và vì sao nó không render lại

Trong Next.js App Router, file `src/app/layout.tsx` là **layout gốc** — cái khung bọc mọi trang trong ứng dụng. Nó là file duy nhất được phép chứa thẻ `<html>` và `<body>`; mọi layout con nằm sâu hơn trong cây thư mục chỉ được trả về những thẻ bình thường. Đây không phải quy ước phong cách mà là quy tắc của framework: thiếu layout gốc thì `next build` báo lỗi ngay.

Đầu file trong LostLink ghi rõ vai trò của nó:

```tsx
// src/app/layout.tsx
/**
 * src/app/layout.tsx — layout gốc, bọc mọi trang trong ứng dụng.
 *
 * Đây là nơi đặt những thứ chỉ nên có đúng một lần trong cả trang web: thẻ
 * `<html>`, font, provider của theme, thanh thông báo toast, và metadata mặc
 * định. Layout gốc **không bao giờ** render lại khi chuyển trang, nên state
 * nằm ở đây (ví dụ menu đang mở) sẽ được giữ nguyên.
 */
```

Câu quan trọng nhất là câu cuối, và nó đáng được nói kỹ hơn một chút. Khi người dùng bấm một `<Link>` để đi từ `/tin` sang `/ban-do`, Next.js không tải lại cả trang. Nó chỉ thay phần nội dung nằm bên trong layout, giữ nguyên phần khung. Về mặt React, cây component của layout gốc không bị unmount rồi mount lại — nó đứng yên tại chỗ.

Hệ quả có hai chiều, và cả hai đều dùng được.

Chiều thứ nhất: **state đặt ở đây được giữ nguyên qua các lần chuyển trang.** Menu mobile đang mở thì vẫn mở. Kết nối SSE của chuông thông báo đã mở thì vẫn mở, không bị đóng rồi mở lại mỗi lần đổi trang. Vị trí cuộn của một sidebar dài vẫn ở chỗ cũ. Nếu bạn đặt cùng những thứ đó vào trong `page.tsx` thì mỗi lần chuyển trang chúng sẽ bị dựng lại từ đầu.

Chiều thứ hai: **những việc đắt tiền chỉ chạy đúng một lần.** Trong LostLink, layout gốc gọi `getCurrentUser()` để đọc session — một truy vấn tới database. Đặt lời gọi đó ở layout gốc nghĩa là nó chạy một lần cho mỗi lần tải trang đầy đủ, chứ không phải mỗi lần người dùng bấm sang trang khác.

Cái giá của chiều thứ hai là bạn phải nhớ rằng dữ liệu ở layout gốc **không tự làm mới**. Người dùng đăng nhập ở tab này rồi quay lại tab kia, header vẫn hiện nút "Đăng nhập" cho tới khi tải lại trang. Đó là đánh đổi có chủ ý, không phải bug — và khi cần làm mới, Server Action gọi `revalidatePath('/', 'layout')` là cách xử lý.

> **TỪ HỆ THỐNG THẬT.** Layout gốc của LostLink nằm ở `src/app/layout.tsx`, dài 122 dòng. Cấu trúc của nó rất đều: dòng 10–18 là import, dòng 20–40 khai font, dòng 42–71 là `metadata`, dòng 73–81 là `viewport`, và dòng 83–122 là component `RootLayout`. Nếu bạn mở file ra mà thấy nó dài hơn nhiều, gần như chắc chắn có thứ đang nằm nhầm chỗ — logic nghiệp vụ, hoặc một component lẽ ra phải nằm trong `src/components/layout/`.

---

## 28.2 `next/font`: tải font lúc build rồi tự phục vụ

Cách quen thuộc nhất để dùng font Google là dán một thẻ `<link>` vào `<head>`, trỏ tới `fonts.googleapis.com`. Cách đó chạy được, và trên hầu hết các bài hướng dẫn trên mạng nó vẫn là cách được dạy. LostLink không dùng nó, vì hai lý do.

Lý do thứ nhất là thời gian. Trước khi một chữ nào hiện ra bằng đúng font bạn chọn, trình duyệt phải: tra DNS cho `fonts.googleapis.com`, mở một kết nối TLS tới đó, tải về file CSS, đọc file CSS để biết địa chỉ file font thật (nằm ở `fonts.gstatic.com`, một tên miền khác), tra DNS lần nữa, mở kết nối TLS lần nữa, rồi mới tải font. Hai vòng bắt tay mạng trước khi bắt đầu tải thứ mình cần.

Lý do thứ hai là quyền riêng tư, và với LostLink thì nó nặng hơn lý do thứ nhất. Mỗi lượt tải font là một lần địa chỉ IP của người dùng đi sang máy chủ của một công ty khác, kèm theo `Referer` cho biết họ đang mở trang nào. Người dùng của LostLink là học sinh cấp ba. Gửi dấu vết truy cập của các em sang bên thứ ba, chỉ để lấy một bộ chữ, là cái giá không đáng trả khi có cách khác.

`next/font` là cách khác đó. Nó tải font về **lúc build**, đặt file font vào thư mục static của dự án, rồi sinh ra CSS `@font-face` trỏ vào chính domain của bạn. Trình duyệt của người dùng không bao giờ biết Google tồn tại trong câu chuyện này.

```tsx
// src/app/layout.tsx
/**
 * `next/font` tải font lúc build rồi tự host, nên trình duyệt không phải gọi
 * sang Google. Bớt một DNS lookup, một kết nối TLS, và bớt luôn chuyện dữ liệu
 * người dùng bị gửi sang bên thứ ba.
 *
 * `display: 'swap'` nghĩa là: hiện chữ bằng font hệ thống trước, đổi sang font
 * thật khi tải xong. Người đọc thấy chữ ngay thay vì thấy khoảng trắng.
 */
const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
})
```

Bốn option ở đây, mỗi cái giải một bài toán khác nhau.

**`subsets: ['latin', 'vietnamese']`** quyết định phần nào của font được tải về. Một file font đầy đủ chứa hàng nghìn glyph cho hàng chục hệ chữ viết; bạn chỉ cần hai. Chữ `vietnamese` ở đây không phải để trang trí: thiếu nó thì các ký tự có dấu — `ệ`, `ỗ`, `ườ` — không có trong font, trình duyệt lặng lẽ lấy chúng từ font dự phòng của hệ thống, và bạn nhận về một câu mà chữ có dấu cao thấp lệch khỏi chữ không dấu. Lỗi này không báo gì cả, chỉ nhìn hơi kỳ, và người mới thường mất rất lâu mới nhận ra nguyên nhân.

**`weight`** liệt kê các độ đậm được tải. Mỗi độ đậm là một file riêng, nên liệt kê thừa là bắt người dùng tải thừa. Sáu độ đậm cho font chữ thường nghe nhiều, nhưng design system ở Chương 25 dùng đủ cả sáu: 300 cho chú thích mờ, 400 cho thân bài, 500–600 cho nhãn và nút, 700–800 cho tiêu đề lớn.

**`display: 'swap'`** là chỗ đáng nói nhất. Khi font chưa tải xong, trình duyệt phải chọn một trong hai cách xấu. Cách thứ nhất là **FOIT (Flash of Invisible Text)** — giấu chữ đi, để khoảng trống, chờ font về rồi mới hiện. Người dùng nhìn thấy một trang có ảnh, có khung, có nút, nhưng không có chữ nào. Cách thứ hai là **FOUT (Flash of Unstyled Text)** — hiện chữ ngay bằng font hệ thống, rồi tráo sang font thật khi tải xong. Người dùng đọc được ngay, nhưng thấy chữ nhảy một nhịp khi tráo.

Cả hai đều xấu. LostLink chọn FOUT, tức `display: 'swap'`, vì một lý do đơn giản: người vào trang này thường đang tìm một món đồ vừa mất và đang vội. Cho họ đọc được ngay bằng font xấu hơn tốt hơn là bắt họ nhìn khoảng trắng vài trăm mili giây. Đây là một lựa chọn, không phải một chân lý — trang bìa tạp chí, nơi chữ là hình, có thể chọn ngược lại.

**`variable: '--font-be-vietnam'`** là mắt xích nối phần này với Chương 25. Thay vì áp font trực tiếp bằng một class, `next/font` khai một CSS custom property mang tên bạn đặt. Chương 25 khai trong `@theme`:

```css
/* src/app/globals.css */
@theme {
  /* ── Chữ ─────────────────────────────────────────────── */
  --font-sans: var(--font-be-vietnam), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains), ui-monospace, 'Cascadia Code', monospace;
```

Và layout gốc gắn cả hai biến vào thẻ `<html>`:

```tsx
// src/app/layout.tsx
<html lang="vi" suppressHydrationWarning className={`${beVietnam.variable} ${jetbrains.variable}`}>
```

Chuỗi mắt xích chạy như sau: `className` gắn hai class do `next/font` sinh ra lên `<html>`; hai class đó định nghĩa `--font-be-vietnam` và `--font-jetbrains`; `@theme` nối chúng vào `--font-sans` và `--font-mono`; `@layer base` đặt `font-family: var(--font-sans)` cho `body`; và utility `font-mono` của Tailwind dùng `--font-mono`. Bốn tầng, nhưng mỗi tầng chỉ biết đúng tầng kề nó, nên đổi font sau này chỉ phải sửa một chỗ duy nhất là lời gọi `Be_Vietnam_Pro(...)`.

> **CHẾ ĐỘ HỎNG.** Chữ tiếng Việt hiện ra nhưng dấu nhìn "rời" khỏi chữ, hoặc chữ có dấu trông đậm hơn chữ không dấu trong cùng một câu. Nguyên nhân gần như luôn là thiếu `'vietnamese'` trong mảng `subsets`. Kiểm tra theo thứ tự: mở DevTools, chọn một chữ có dấu, xem tab Computed rồi kéo xuống mục "Rendered Fonts" — nếu tên font ở đó không phải Be Vietnam Pro thì đúng là font dự phòng đang được dùng. Thêm `'vietnamese'` vào `subsets`, dừng `npm run dev` rồi chạy lại, vì font được tải lúc build chứ không phải lúc chạy.

---

## 28.3 Metadata: tấm danh thiếp của một đường link

Khi Đức dán link `lostlink.school/item/abc` vào nhóm Zalo của lớp, thứ hiện ra không phải một dòng chữ xanh trống trơn mà là một khối có ảnh, tiêu đề và một dòng mô tả. Khối đó là **tấm danh thiếp của đường link**: Zalo, Facebook, Messenger và Telegram đều gửi một request tới địa chỉ đó, đọc mấy thẻ `<meta>` trong `<head>`, rồi dựng khối xem trước từ những gì đọc được. Không có thẻ, không có danh thiếp — chỉ còn dòng chữ xanh.

Next.js không bắt bạn viết tay các thẻ đó. Bạn khai một object, framework dịch thành thẻ.

```tsx
// src/app/layout.tsx
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — Tìm đồ thất lạc trong trường học`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: ['đồ thất lạc', 'tìm đồ', 'trường học', 'lost and found', 'QR', 'học sinh'],
  authors: [{ name: siteConfig.school }],
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
  robots: { index: true, follow: true },
}
```

Dòng 43 khai `metadataBase`, và đây là dòng hay bị bỏ quên nhất. Các mạng xã hội yêu cầu địa chỉ ảnh trong thẻ Open Graph phải là **địa chỉ tuyệt đối** — có `https://`, có tên miền. Nhưng trong code bạn muốn viết `/og/item-abc.png` cho gọn. `metadataBase` là gốc để Next.js ghép hai thứ đó lại: mọi đường dẫn tương đối trong metadata sẽ được nối vào sau nó. Thiếu dòng này, Next.js in một cảnh báo lúc build và tự đoán một gốc, mà đoán sai thì ảnh xem trước không hiện.

Dòng 44–47 là cặp `default` và `template`. `default` là tiêu đề dùng khi một trang không tự khai gì. `template` là khuôn: mỗi trang con khai `title: 'Bản đồ trường'` sẽ nhận về `Bản đồ trường · LostLink School`, vì `%s` được thay bằng phần trang con khai. Quy ước này giúp người dùng mở mười tab vẫn phân biệt được tab nào là tab nào — phần riêng nằm ở đầu, phần chung nằm ở cuối, và tab bị thu hẹp thì phần bị cắt là phần chung.

Dòng 53–60 là khối `openGraph` — bộ thẻ mà Facebook, Zalo và phần lớn ứng dụng nhắn tin đọc. `locale: 'vi_VN'` cho chúng biết nội dung là tiếng Việt. `type: 'website'` phân biệt trang web với bài báo hay video. Dòng 61–65 là `twitter`, một bộ thẻ song song vì X dùng chuẩn riêng; `card: 'summary_large_image'` yêu cầu hiển thị ảnh lớn nằm trên chữ thay vì ảnh vuông nhỏ bên trái.

Ba dòng cuối lo ba việc nhỏ hơn. `manifest: '/manifest.webmanifest'` trỏ tới file do `src/app/manifest.ts` sinh ra — file cho phép người dùng "Thêm vào màn hình chính" và mở LostLink như một app, không còn thanh địa chỉ. `icons` khai favicon dạng SVG cùng một ảnh PNG riêng cho iOS. `robots: { index: true, follow: true }` cho phép công cụ tìm kiếm lập chỉ mục; với khu `/admin` thì trang con khai ngược lại.

> **TỪ HỆ THỐNG THẬT.** `siteConfig` nằm ở `src/config/site.ts`, dòng 6–16. Chú ý dòng 12–13: `school` và `url` đọc từ `process.env.NEXT_PUBLIC_SCHOOL_NAME` và `NEXT_PUBLIC_APP_URL`, có giá trị mặc định phía sau. Tiền tố `NEXT_PUBLIC_` là bắt buộc ở đây, vì file này được import từ cả Server Component lẫn Client Component. Comment ở dòng 41–54 của cùng file giải thích rất kỹ vì sao: biến môi trường không có tiền tố đó sẽ thành `undefined` trong bundle gửi xuống trình duyệt, và bạn nhận về một giá trị đúng ở server, im lặng sai ở client.

---

## 28.4 `viewport` là một export riêng, không nằm trong `metadata`

Từ Next.js 14, một nhóm thiết lập đã bị tách khỏi `metadata` thành một export riêng tên `viewport`. Nếu bạn đọc một bài hướng dẫn viết trước mốc đó và thấy `themeColor` nằm bên trong `metadata`, đó là code cũ; Next.js hiện in cảnh báo và bỏ qua nó.

```tsx
// src/app/layout.tsx
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8fc' },
    { media: '(prefers-color-scheme: dark)', color: '#080b14' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}
```

`themeColor` quyết định màu của thanh địa chỉ trên trình duyệt điện thoại. Khai hai nhánh theo `prefers-color-scheme` nghĩa là: máy đang đặt chế độ sáng thì thanh địa chỉ lấy màu `#f7f8fc`, đang đặt chế độ tối thì lấy `#080b14`. Hai giá trị này trùng đúng với `--bg` của `:root` và của `.dark` trong `globals.css`, nên phần khung của trình duyệt và phần nội dung của trang trông như một khối duy nhất. Lệch hai màu đó là một trong những chi tiết khiến một web app trông "giống web" thay vì "giống app".

`width: 'device-width'` và `initialScale: 1` là cặp thiết lập cổ điển, và ý nghĩa của chúng dễ hiểu nhất qua lịch sử. Điện thoại đời đầu giả vờ màn hình rộng 980px rồi thu nhỏ cả trang lại cho vừa, vì hồi đó gần như không trang nào có bản cho màn hình hẹp. Cặp thiết lập này nói: đừng giả vờ nữa, dùng đúng chiều rộng thật, và đừng thu nhỏ. Thiếu chúng thì mọi breakpoint responsive bạn viết ở Chương 25 đều vô nghĩa trên điện thoại.

`viewportFit: 'cover'` dành cho máy có tai thỏ hoặc góc bo tròn. Mặc định, trình duyệt giữ nội dung nằm trong vùng hình chữ nhật an toàn, chừa hai bên tai thỏ trống. Với `cover`, nội dung được phép tràn ra tận mép, và bạn tự chịu trách nhiệm chừa lề bằng các biến `env(safe-area-inset-*)` của CSS ở những chỗ cần. Nền gradient chạy hết mép máy trông đẹp hơn hẳn nền bị đóng khung, nên đánh đổi này đáng.

> **GÕ GÌ, GÕ Ở ĐÂU.** Chương này cần hai package. Mở terminal ở thư mục `lostlink-school/` — chính là thư mục có `package.json` — rồi chạy `npm i next-themes sonner`. Sau khi cài xong, dừng `npm run dev` bằng Ctrl+C rồi chạy lại: Next.js cần khởi động lại để nhận package mới, và nếu không làm bước này bạn sẽ gặp lỗi `Module not found: Can't resolve 'next-themes'` dù `node_modules` đã có nó. Kiểm tra bằng `npm ls next-themes sonner`, hai dòng in ra phải khớp version trong `package.json`.

---

## 28.5 Skip link: hai dòng HTML cứu người dùng bàn phím

Trước khi tới phần dark mode, có một chi tiết nhỏ nằm ngay đầu `<body>` mà nếu không nói ra thì gần như không ai tự nghĩ tới.

```tsx
// src/app/layout.tsx
{/* Link nhảy thẳng tới nội dung, hiện ra khi người dùng nhấn Tab.
    Người dùng bàn phím không phải Tab qua toàn bộ menu mỗi trang. */}
<a
  href="#noi-dung"
  className="focus:bg-brand-600 sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-lg focus:px-4 focus:py-2 focus:text-white"
>
  Bỏ qua phần đầu trang
</a>
```

Hình dung tình huống. Một bạn học sinh không dùng được chuột — có thể vì tay yếu, có thể vì đang dùng máy có bàn phím mà chuột hỏng — điều hướng trang bằng phím Tab. Mỗi lần nhấn Tab, ô focus nhảy sang phần tử tương tác kế tiếp. Header của LostLink có logo, năm mục menu, nút quét QR, nút đổi theme, chuông thông báo, hai nút hành động, avatar. Mười hai lần Tab trước khi tới được nội dung. Và vì header có mặt ở mọi trang, bạn ấy phải nhấn mười hai lần Tab đó lại từ đầu **ở mỗi trang**.

Thẻ `<a>` ở trên là phần tử tương tác **đầu tiên** trong `<body>`, nên nó nhận focus ở lần nhấn Tab thứ nhất. Nhấn Enter là nhảy thẳng tới `<main id="noi-dung">`. Một lần Tab thay cho mười hai.

Cơ chế ẩn hiện nằm ở cặp class `sr-only` và `focus:not-sr-only`. `sr-only` là một utility của Tailwind gom vài thuộc tính CSS lại để đạt đúng một mục tiêu: phần tử **biến mất khỏi mắt nhưng vẫn nằm trong luồng đọc của screen reader và vẫn nằm trong luồng Tab**. Đây là chỗ nhiều người làm sai: `display: none` hay `visibility: hidden` cũng làm phần tử biến mất, nhưng chúng gỡ phần tử khỏi cả hai luồng kia, và khi đó skip link vô dụng. `sr-only` thay vào đó thu phần tử về một điểm ảnh, cắt hết phần tràn, và đẩy ra ngoài vùng nhìn thấy — vẫn tồn tại, chỉ không nhìn thấy.

`focus:not-sr-only` đảo ngược toàn bộ chuyện đó khi phần tử được focus. Cộng thêm `focus:fixed focus:top-4 focus:left-4 focus:z-100`, nó hiện ra thành một khối màu tím ở góc trên trái, nằm trên mọi thứ khác. Người dùng chuột không bao giờ thấy nó. Người dùng bàn phím thấy nó ngay ở lần Tab đầu tiên.

Đích nhảy nằm ở dòng 101 của cùng file:

```tsx
// src/app/layout.tsx
<div className="relative flex min-h-dvh flex-col">
  <SiteHeader user={user} />
  <main id="noi-dung" className="flex-1">
    {children}
  </main>
  <SiteFooter />
</div>
```

`id="noi-dung"` là thứ mà `href="#noi-dung"` trỏ tới. Hai chuỗi này phải khớp từng ký tự; sai một chữ thì link vẫn bấm được, vẫn không báo lỗi, và vẫn không đi đâu cả.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng một cuốn sách mà mỗi chương đều bắt đầu bằng mười hai trang mục lục giống hệt nhau. Người đọc bình thường liếc qua rồi lật tiếp. Nhưng có người chỉ lật được từng trang một, theo đúng thứ tự, không nhảy cóc được — với họ, mười hai trang đó là mười hai lần lật trước khi tới nội dung, lặp lại ở mỗi chương. Cái chúng ta vừa thêm giống một mảnh giấy nhỏ kẹp ở đầu mỗi chương, ghi "bấm vào đây để tới thẳng nội dung". Người lật nhanh không để ý tới nó. Người lật từng trang thì nó tiết kiệm cho họ cả trăm động tác mỗi ngày.

> **DỪNG LẠI VÀ THỬ.** Mở `http://localhost:3000`, bấm chuột vào một khoảng trống trên trang để bỏ focus, rồi nhấn Tab đúng một lần. Một khối màu tím có chữ "Bỏ qua phần đầu trang" phải hiện ra ở góc trên bên trái. Nhấn Enter, rồi nhấn Tab tiếp — ô focus bây giờ phải nằm trong phần nội dung chứ không quay lại menu. Sau đó thử phá nó: sửa `href="#noi-dung"` thành `href="#noidung"` rồi lặp lại. Link vẫn hiện, vẫn bấm được, và không có gì xảy ra. Đó chính là lý do lỗi này sống rất lâu trong các dự án thật.

---

## 28.6 `suppressHydrationWarning`: một cái van, không phải thuốc chữa

Quay lại thẻ `<html>`, chú ý thuộc tính nằm giữa:

```tsx
// src/app/layout.tsx
<html lang="vi" suppressHydrationWarning className={`${beVietnam.variable} ${jetbrains.variable}`}>
```

Để hiểu vì sao nó cần thiết, phải nhớ lại **hydration** — bước React nối code JavaScript vào phần HTML mà server đã dựng sẵn. React lấy HTML server gửi xuống, render lại cây component ở phía client, rồi so hai bên. Khớp thì nó gắn event handler vào và mọi thứ chạy tiếp. Lệch thì nó cảnh báo, vì lệch thường có nghĩa là code của bạn có chỗ không xác định.

Chuyện xảy ra với dark mode là thế này. Server dựng HTML, và server không biết người dùng chọn theme gì — thông tin đó nằm trong `localStorage` của trình duyệt, mà server thì không với tới được. Nên server gửi xuống `<html lang="vi" class="be-vietnam-xxx jetbrains-xxx">`, không có `dark`. Ngay sau đó, một script nhỏ do `next-themes` chèn vào `<head>` chạy, đọc `localStorage`, và gắn thêm class `dark` vào `<html>`. Rồi React mới bắt đầu hydrate — và nó thấy `<html>` ở client có một class mà bản của server không có.

Đây là lệch **có chủ đích**. Ta biết trước nó sẽ xảy ra, ta muốn nó xảy ra, và nó chỉ xảy ra ở đúng thẻ `<html>`. `suppressHydrationWarning` nói với React: ở thẻ này, đừng cảnh báo về chênh lệch thuộc tính.

Hai giới hạn cần nhớ rõ. Thứ nhất, thuộc tính này **chỉ có tác dụng một tầng** — nó bỏ qua chênh lệch ở chính thẻ mang nó, không lan xuống thẻ con. Đó là lý do đặt được nó ở `<html>` mà không sợ nó che mất lỗi thật ở đâu đó sâu bên trong. Thứ hai, và quan trọng hơn: **đây không phải cách chữa hydration mismatch nói chung.** Nếu bạn thấy cảnh báo hydration ở một component nào khác và phản xạ đầu tiên là rắc `suppressHydrationWarning` vào đó, bạn đang tắt đèn báo cháy thay vì dập lửa. Mismatch thật gần như luôn có nguyên nhân cụ thể: `new Date()` gọi ở cả hai phía, `Math.random()`, đọc `window` trong thân component, hoặc HTML lồng nhau không hợp lệ. Mỗi nguyên nhân có cách sửa riêng, và mục 28.8 sẽ cho một ví dụ.

---

## 28.7 `ThemeProvider` và cuộc đua với khung hình đầu tiên

Bây giờ tới mục trung tâm của chương. Bài toán nghe rất đơn giản: đọc lựa chọn theme của người dùng, gắn class `dark` vào `<html>` nếu cần. Ba dòng code. Vì sao lại phải cài một thư viện?

Vì bài toán khó không nằm ở chỗ "đổi class". Nó nằm ở chỗ **đổi class trước khi trình duyệt vẽ khung hình đầu tiên**.

Thử cách tự viết để thấy vấn đề. Phản xạ tự nhiên của người mới học React là dùng `useEffect`:

```tsx
// KHÔNG dùng cách này — chỉ để thấy vì sao nó hỏng
useEffect(() => {
  const saved = localStorage.getItem('theme')
  if (saved === 'dark') document.documentElement.classList.add('dark')
}, [])
```

Code này chạy đúng. Class được gắn, nền chuyển tối, mọi thứ hoạt động. Vấn đề là **thời điểm**. `useEffect` chạy sau khi React commit thay đổi lên DOM, mà React chỉ chạy được sau khi bundle JavaScript đã tải xong và hydration đã bắt đầu. Trong khi đó, trình duyệt đã nhận HTML từ trước đó rất lâu và đã vẽ khung hình đầu tiên — bằng bộ màu của `:root`, tức nền sáng.

Trình tự thật, theo thứ tự thời gian: HTML về → CSS về → trình duyệt vẽ khung đầu (nền sáng) → JavaScript tải xong → React hydrate → `useEffect` chạy → class `dark` được gắn → trình duyệt vẽ lại (nền tối). Khoảng cách giữa khung thứ nhất và khung cuối chính là cú loé mà Đức nhìn thấy lúc mười một giờ đêm.

`next-themes` giải bài toán bằng cách chen vào sớm hơn nhiều: nó chèn một thẻ `<script>` chạy **đồng bộ** ngay trong `<head>`, trước cả `<body>`. Script đồng bộ nghĩa là trình duyệt dừng việc dựng trang lại, chạy xong script rồi mới đi tiếp. Script đó đọc `localStorage`, đọc `prefers-color-scheme` nếu cần, và gắn class ngay lúc đó — trước khi có bất kỳ nội dung nào được vẽ. Khi khung hình đầu tiên xuất hiện, class `dark` đã ở đúng chỗ.

Component bọc thư viện đó rất ngắn:

```tsx
// src/components/layout/theme-provider.tsx
'use client'

/**
 * src/components/layout/theme-provider.tsx
 *
 * Bọc `next-themes` để bật chế độ sáng/tối.
 *
 * Vì sao cần một thư viện cho việc tưởng như đơn giản này: bài toán khó không
 * phải là đổi class, mà là tránh "flash" — khoảnh khắc trang hiện nền sáng
 * rồi mới nhảy sang nền tối. `next-themes` chèn một đoạn script chạy **trước**
 * khi trình duyệt vẽ frame đầu tiên, đọc localStorage và gắn class ngay lúc đó.
 */

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ReactNode } from 'react'

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
      storageKey="lostlink-theme"
    >
      {children}
    </NextThemesProvider>
  )
}
```

Năm prop, mỗi cái có lý do riêng.

`attribute="class"` bảo thư viện đánh dấu theme bằng một class trên `<html>` chứ không phải một thuộc tính `data-theme`. Lựa chọn này phải khớp với dòng 16 của `globals.css` từ Chương 25: `@custom-variant dark (&:where(.dark, .dark *));`. Dòng đó dạy Tailwind rằng mọi utility có tiền tố `dark:` chỉ áp dụng bên trong một phần tử mang class `dark`. Đặt `attribute="data-theme"` mà quên sửa `@custom-variant` thì theme đổi, biến CSS đổi, nhưng mọi class `dark:...` im lặng không có tác dụng.

`defaultTheme="dark"` là lựa chọn khi người dùng chưa từng chọn gì và hệ thống cũng không nói gì. LostLink chọn tối làm mặc định vì bảng màu ở Chương 25 được thiết kế cho nền tối trước.

`enableSystem` cho phép giá trị thứ ba ngoài `light` và `dark`: giá trị `system`, nghĩa là "theo cài đặt của máy". Khi bật, thư viện lắng nghe media query `prefers-color-scheme` và đổi theo ngay khi người dùng đổi cài đặt trong hệ điều hành, không cần tải lại trang.

`disableTransitionOnChange` là prop dễ bỏ qua nhất và cũng dễ hối tiếc nhất. Chương 25 đặt `transition-colors` lên rất nhiều thành phần để hover mượt. Không có prop này thì khoảnh khắc bấm nút đổi theme, **mọi** màu trên trang cùng chạy transition một lượt: nền, chữ, viền, icon, bóng đổ, tất cả đồng loạt chuyển màu trong 150 mili giây. Kết quả trông không mượt mà giống trang bị lỗi hiển thị. Prop này tạm chèn một quy tắc CSS tắt hết transition, đổi class, rồi gỡ quy tắc ra. Chuyển theme trở thành tức thời, và tức thời ở đây đúng hơn mượt.

`storageKey="lostlink-theme"` đặt tên cho khoá trong `localStorage`. Mặc định của thư viện là `"theme"`, một cái tên chung tới mức nếu bạn chạy hai dự án cùng trên `localhost:3000` thì chúng ghi đè lựa chọn của nhau. Đặt tên riêng là một dòng gõ thêm, đổi lấy việc không bao giờ phải đi tìm nguyên nhân của một bug rất khó hiểu.

Còn một mắt xích nữa, nằm ở phía CSS. Đổi class là đổi được màu của những thứ **bạn** vẽ. Nhưng thanh cuộn, con trỏ nhấp nháy trong ô input, và bộ chọn ngày mặc định của trình duyệt thì không do bạn vẽ. Hai dòng này lo phần đó:

```css
/* src/app/globals.css */
:root {
  /* … */
  color-scheme: light;
}

.dark {
  /* … */
  color-scheme: dark;
}
```

`color-scheme` là cách nói với trình duyệt "khu vực này đang ở chế độ sáng/tối, hãy vẽ các thành phần của bạn cho hợp". Thiếu nó, bạn sẽ có một trang nền đen với một thanh cuộn trắng toát bên phải — chi tiết nhỏ nhưng phá vỡ ấn tượng nhanh hơn bất cứ thứ gì khác.

> **ĐÁNH ĐỔI.** `next-themes` không miễn phí. Nó chèn một script chặn render vào `<head>` — script phải chạy xong trình duyệt mới dựng tiếp. Script rất nhỏ, khoảng một kilobyte và không có request mạng nào, nhưng nó có thật và nó nằm trên đường đi tới khung hình đầu tiên. Đổi lại, bạn không bao giờ thấy cú loé sai theme. Nếu trang của bạn chỉ có một theme duy nhất, hoặc theme được lưu ở cookie và đọc được ngay từ server, thì đừng cài thư viện này — cả hai trường hợp đó đều có cách rẻ hơn.

---

## 28.8 Nút đổi theme: vì sao phải chờ `mounted`

Nút chuyển sáng/tối trông rất đơn giản: đọc theme hiện tại, hiện mặt trăng hoặc mặt trời. Nhưng chính chỗ "đọc theme hiện tại" là chỗ có bẫy.

```tsx
// src/components/layout/theme-toggle.tsx
'use client'

/**
 * src/components/layout/theme-toggle.tsx — nút đổi sáng/tối.
 *
 * Chi tiết bắt buộc: trước khi component "mounted", ta không biết theme thật
 * là gì (nó nằm trong localStorage của trình duyệt, server không đọc được).
 * Render icon dựa trên giá trị chưa biết đó sẽ gây hydration mismatch. Vì vậy
 * lần render đầu ta trả về một ô trống cùng kích thước — không nhảy layout.
 */

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { AnimatePresence, motion } from 'motion/react'
import { Moon, Sun } from 'lucide-react'

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="size-10" aria-hidden />

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="relative flex size-10 items-center justify-center overflow-hidden rounded-xl text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
      aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'moon' : 'sun'}
          initial={{ y: -18, opacity: 0, rotate: -70 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: 18, opacity: 0, rotate: 70 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="absolute"
        >
          {isDark ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
```

Dòng 18–23 là phần đáng học nhất của cả file. `useTheme()` trả về `resolvedTheme` — theme thật sau khi đã tính cả `system` — nhưng ở lần render đầu tiên, cả trên server lẫn trong lượt hydrate đầu ở client, giá trị đó là `undefined`. Server không đọc được `localStorage`, nên nó không thể biết. Nếu ta cứ vẽ icon dựa vào giá trị chưa biết đó, server sẽ vẽ `<Sun />` (vì `resolvedTheme !== 'dark'`), còn client sau khi đọc `localStorage` sẽ muốn vẽ `<Moon />`. Hai bên lệch, và React ném đúng cảnh báo hydration mismatch.

Cách sửa là ba dòng: một `mounted` khởi tạo `false`, một `useEffect` rỗng đặt nó thành `true`, và một `return` sớm khi nó còn `false`. Trên server, `useEffect` không bao giờ chạy, nên `mounted` là `false` và component trả về ô trống. Ở lần hydrate đầu tại client, `mounted` cũng là `false` — hai bên khớp nhau, không có cảnh báo. Ngay sau đó `useEffect` chạy, `mounted` thành `true`, component render lại và lần này nó biết chắc theme là gì vì đã ở trong trình duyệt rồi.

Chương 8 nói khá gay gắt về `useEffect` bị lạm dụng, nên cần nói rõ: đây là **một trong số rất ít trường hợp `useEffect` với mảng dependency rỗng là cách đúng.** Lý do là mục đích của effect này không phải lấy dữ liệu hay đồng bộ state, mà là *phát hiện ra rằng ta đang chạy ở trình duyệt*. Không có cách nào khác biểu đạt được ý đó, vì bản chất của nó là "sau khi mount lần đầu" — đúng nghĩa đen của effect rỗng.

Chi tiết nhỏ nhưng đáng chép lại: `<div className="size-10" aria-hidden />`. Ô thay thế phải có **cùng kích thước** với nút thật, tức 40×40 pixel. Trả về `null` cũng chạy, nhưng khi đó nút xuất hiện muộn hơn một nhịp và mọi thứ bên phải nó bị đẩy sang ngang một cái — hiện tượng gọi là layout shift, và nó vừa khó chịu vừa bị Lighthouse trừ điểm. `aria-hidden` giấu ô trống khỏi screen reader, vì một ô rỗng không mang thông tin gì.

Phần còn lại là chuyển động, dựa trên bộ primitive ở Chương 27. `AnimatePresence` với `mode="wait"` bảo: icon cũ phải chạy xong animation `exit` rồi icon mới mới bắt đầu vào. Không có `mode="wait"` thì hai icon chồng lên nhau giữa chừng. `initial={false}` tắt animation ở lần render đầu tiên — không có nó, icon sẽ bay vào từ trên xuống ngay khi trang vừa tải, một chuyển động không ai yêu cầu.

`key={isDark ? 'moon' : 'sun'}` là thứ quyết định "cái nào là cái mới". `AnimatePresence` theo dõi `key` của các phần tử con: `key` đổi nghĩa là phần tử cũ đã ra đi và phần tử mới đã tới, nên nó chạy `exit` cho cái cũ và `initial` → `animate` cho cái mới. Bỏ `key` đi thì React coi hai icon là cùng một phần tử chỉ đổi nội dung, và không có animation nào chạy cả.

Cuối cùng, `aria-label` đổi theo trạng thái: "Chuyển sang giao diện sáng" khi đang tối, và ngược lại. Nút này không có chữ, chỉ có icon, nên nhãn cho screen reader là thứ duy nhất mô tả nó — và mô tả đúng phải là *hành động sẽ xảy ra*, không phải *trạng thái hiện tại*.

> **CHẾ ĐỘ HỎNG.** Console hiện `Hydration failed because the server rendered HTML didn't match the client` hoặc `Text content did not match`, và React chỉ vào đúng nút đổi theme. Nguyên nhân là thiếu cơ chế `mounted`. Sửa theo thứ tự: một, kiểm tra file có `const [mounted, setMounted] = useState(false)` không; hai, kiểm tra `useEffect(() => setMounted(true), [])` có mảng dependency rỗng không — thiếu mảng thì effect chạy mỗi lần render và bạn có vòng lặp vô hạn; ba, kiểm tra `if (!mounted) return ...` nằm **trước** mọi chỗ đọc `resolvedTheme`. Đừng chữa bằng `suppressHydrationWarning` — cảnh báo biến mất nhưng icon vẫn có thể hiện sai một nhịp.

> **DỪNG LẠI VÀ THỬ.** Mở `src/components/layout/theme-toggle.tsx`, xoá dòng `if (!mounted) return <div className="size-10" aria-hidden />`. Lưu file. Vào trình duyệt, đổi sang chế độ sáng, mở tab Console của DevTools rồi tải lại trang bằng Ctrl+Shift+R. Đọc kỹ thông báo lỗi React in ra — nó chỉ ra đúng chỗ lệch, và nó nói bên server render gì, bên client render gì. Nhìn kỹ nút đổi theme trong một hai nhịp đầu, bạn sẽ thấy icon nhảy một cái. Khôi phục lại dòng vừa xoá rồi lặp lại thí nghiệm để so sánh.

---

## 28.9 Header: nền đổi khi cuộn, mà không render lại theo từng pixel

`site-header.tsx` là file dài nhất trong `src/components/layout/`, 282 dòng. Comment đầu file chia nó thành ba hành vi:

```tsx
// src/components/layout/site-header.tsx
/**
 * src/components/layout/site-header.tsx — thanh điều hướng trên cùng.
 *
 * Ba hành vi đáng chú ý:
 *   1. Nền chuyển từ trong suốt sang mờ khi cuộn xuống — để logo luôn đọc được
 *      dù nội dung phía dưới có màu gì.
 *   2. Một khối sáng trượt theo mục đang chọn (`layoutId`), thay vì mỗi mục tự
 *      đổi màu. Chuyển động liên tục giúp mắt bám được vị trí hiện tại.
 *   3. Menu mobile là một tấm phủ toàn màn hình, khoá cuộn nền khi mở.
 */
```

Hành vi thứ nhất bắt đầu từ bốn dòng này:

```tsx
// src/components/layout/site-header.tsx
const pathname = usePathname()
const [scrolled, setScrolled] = useState(false)
const [menuOpen, setMenuOpen] = useState(false)
const { scrollY } = useScroll()

useMotionValueEvent(scrollY, 'change', (latest) => {
  setScrolled(latest > 24)
})
```

Cách viết mà người mới hay chọn là gắn một listener `scroll` rồi `setScrollY(window.scrollY)` trong đó. Cách ấy hỏng theo một kiểu rất cụ thể: sự kiện `scroll` bắn ra hàng chục lần mỗi giây, mỗi lần gọi `setState` với một số khác, và mỗi lần đổi state là một lần React render lại toàn bộ header. Cuộn từ đầu trang xuống cuối trang có thể là hàng trăm lần render, mỗi lần đều dựng lại năm mục menu và toàn bộ khối nút bên phải.

`useScroll()` của thư viện `motion` trả về `scrollY` dưới dạng **motion value** — một giá trị nằm ngoài hệ thống state của React, cập nhật liên tục mà không kích hoạt render. Chương 27 đã dựng nền cho chuyện này. `useMotionValueEvent` đăng ký một callback chạy mỗi khi giá trị đó đổi, nhưng callback này chạy ngoài React.

Mấu chốt nằm ở dòng trong callback: `setScrolled(latest > 24)`. Cái được đưa vào state không phải một số mà là một **boolean**. React bỏ qua lời gọi `setState` khi giá trị mới bằng giá trị cũ, nên trong suốt hành trình cuộn từ 0 tới 5000 pixel, `scrolled` chỉ đổi đúng một lần — tại mốc 24. Cuộn ngược lên đổi lần nữa. Hai lần render cho cả một trang dài, thay vì hàng trăm.

Ngưỡng 24 pixel là quy ước tuỳ ý, không phải con số có cơ sở lý thuyết. Nó đủ lớn để cuộn nhẹ do chạm màn hình không làm nền nhấp nháy, đủ nhỏ để người dùng cảm thấy header phản ứng ngay. Bạn đổi thành 16 hay 40 cũng được.

State `scrolled` được dùng ở đúng một chỗ:

```tsx
// src/components/layout/site-header.tsx
<header
  className={cn(
    'sticky top-0 z-50 w-full transition-all duration-500',
    scrolled
      ? 'border-b border-[var(--border)] bg-[var(--bg)]/72 backdrop-blur-xl'
      : 'border-b border-transparent',
  )}
>
```

`sticky top-0 z-50` giữ header dính ở mép trên khi cuộn. Ở trạng thái chưa cuộn, header trong suốt hoàn toàn và chỉ có một viền dưới vô hình — chữ và logo nằm trực tiếp trên nền của trang, trông như một phần của thiết kế chứ không phải một thanh riêng. Khi đã cuộn qua mốc, nó nhận nền `--bg` với độ mờ 72% cộng `backdrop-blur-xl`, tức làm nhoè mọi thứ nằm phía sau. Cặp này quan trọng vì nội dung phía dưới có thể là ảnh sáng, gradient, hay bản đồ nhiều màu; không có nền mờ thì có lúc logo trắng nằm trên ảnh trắng.

Chú ý `border-b border-transparent` ở nhánh chưa cuộn. Nếu nhánh đó không khai viền, phần tử sẽ cao thêm một pixel đúng lúc đổi trạng thái, và cả trang giật một nhịp. Khai viền trong suốt giữ nguyên chiều cao ở cả hai trạng thái.

---

## 28.10 Thanh tiến trình cuộn: nối thẳng, không qua state

Ngay dưới header có một sợi gradient mảnh cho biết còn bao nhiêu trang nữa. Component của nó dài chín dòng:

```tsx
// src/components/layout/site-header.tsx
function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.div
      aria-hidden
      className="from-brand-500 to-aqua-400 absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r"
      style={{ scaleX: scrollYProgress }}
    />
  )
}
```

So sánh với mục trước để thấy sự khác biệt. Ở đó, giá trị liên tục được ép thành boolean rồi mới đưa vào state, vì thứ cần đổi là một cặp class. Ở đây, giá trị liên tục được nối **thẳng** vào `style`, không qua state một chút nào.

`scrollYProgress` là một motion value chạy từ 0 ở đầu trang tới 1 ở cuối trang. `style={{ scaleX: scrollYProgress }}` giao nó cho thư viện `motion`, và thư viện cập nhật thuộc tính `transform` của phần tử ngoài chu kỳ render của React. Component `ScrollProgress` render đúng một lần trong cả vòng đời của trang. Số lần React chạy lại vì việc cuộn: không lần nào.

`origin-left` là chi tiết dễ quên. Mặc định, `scaleX` co giãn từ tâm, nên thanh sẽ mọc ra hai phía từ giữa màn hình. `origin-left` đổi gốc về mép trái, và thanh chạy từ trái sang phải như người ta mong đợi. `h-px` giữ nó mảnh đúng một pixel — đủ để thấy nếu để ý, không đủ để làm phiền nếu không.

`aria-hidden` giấu nó khỏi screen reader. Thông tin "bạn đang ở 43% chiều dài trang" hoàn toàn là thị giác; đọc nó lên chỉ gây nhiễu.

> **TỪ HỆ THỐNG THẬT.** Ba cách xử lý giá trị cuộn nằm trong cùng một file `src/components/layout/site-header.tsx`. Dòng 42–46 dùng `useScroll` + `useMotionValueEvent` + boolean cho nền header. Dòng 182–191 nối `scrollYProgress` thẳng vào `style` cho thanh tiến trình. Và dòng 99–103 dùng `layoutId="nav-active"` cho khối sáng trượt giữa các mục menu. Ba cơ chế khác nhau cho ba loại nhu cầu khác nhau, đặt cạnh nhau trong một file — đây là chỗ tốt nhất trong dự án để so sánh chúng.

---

## 28.11 `layoutId`, `aria-current`, và menu mobile khoá cuộn nền

Khối sáng chạy theo mục đang chọn là một ứng dụng trực tiếp của thứ Chương 27 dựng:

```tsx
// src/components/layout/site-header.tsx
{active && (
  <motion.span
    layoutId="nav-active"
    className="absolute inset-0 rounded-lg bg-[var(--card-hover)] ring-1 ring-[var(--border-strong)]"
    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
  />
)}
```

Chỉ mục đang active mới render khối này. Khi người dùng chuyển trang, khối biến mất ở mục cũ và xuất hiện ở mục mới — nhưng vì cả hai mang cùng `layoutId="nav-active"`, thư viện `motion` hiểu đó là *một* phần tử di chuyển chứ không phải hai phần tử khác nhau, và nó tự nội suy vị trí giữa hai chỗ. Mắt người bám theo được một khối trượt; nó không bám theo được hai khối tắt bật.

Bên cạnh phần nhìn là phần nghĩa:

```tsx
// src/components/layout/site-header.tsx
<Link
  key={item.href}
  href={item.href}
  aria-current={active ? 'page' : undefined}
```

`aria-current="page"` báo cho screen reader biết đây là mục ứng với trang đang mở. Khối sáng chỉ nói được điều đó với người nhìn thấy nó. Chú ý cách viết `undefined` thay vì `'false'` ở nhánh còn lại: React bỏ hẳn thuộc tính khi giá trị là `undefined`, còn chuỗi `'false'` sẽ được ghi vào DOM và một số screen reader hiểu nhầm.

Menu trên điện thoại là một tấm phủ toàn màn hình, và nó cần hai effect:

```tsx
// src/components/layout/site-header.tsx
// Đóng menu khi chuyển trang, và khoá cuộn nền khi menu đang mở.
useEffect(() => setMenuOpen(false), [pathname])
useEffect(() => {
  document.body.style.overflow = menuOpen ? 'hidden' : ''
  return () => {
    document.body.style.overflow = ''
  }
}, [menuOpen])
```

Effect thứ nhất giải một vấn đề rất cụ thể. Layout gốc không render lại khi chuyển trang, nên `SiteHeader` cũng không, nên state `menuOpen` được giữ nguyên — chính là đặc tính đã nói ở mục 28.1. Người dùng mở menu, bấm một mục, trang đổi, và menu vẫn phủ kín màn hình che mất nội dung mới. Effect này theo dõi `pathname` và đóng menu mỗi khi đường dẫn đổi.

Effect thứ hai là khoá cuộn. Không có nó, khi tấm phủ đang mở mà người dùng vuốt để cuộn danh sách menu, sự kiện cuộn xuyên qua tấm phủ và cuộn luôn trang phía sau. Người dùng đóng menu ra và thấy mình đang ở giữa trang, không hiểu vì sao. Đặt `document.body.style.overflow = 'hidden'` làm phần nền đứng yên.

Hàm cleanup ở dòng 52–54 quan trọng hơn vẻ ngoài của nó. Effect chạy lại mỗi khi `menuOpen` đổi, và React luôn gọi cleanup của lần trước trước khi chạy lần mới — nên trong hoạt động bình thường, cleanup và nhánh `: ''` làm cùng một việc, hơi thừa. Cleanup chỉ trở nên thiết yếu ở một tình huống: khi component bị unmount **trong lúc menu đang mở**. Chuyện đó xảy ra khi người dùng đăng xuất, hoặc khi một layout khác thay chỗ header, hoặc trong React Strict Mode lúc dev. Không có cleanup, `overflow: hidden` nằm lại trên `<body>` vĩnh viễn và cả trang không cuộn được nữa — mà không có lỗi nào, không có dấu vết nào trong code React, chỉ có một thuộc tính CSS mồ côi trên thẻ `body`.

Tấm phủ được bọc trong `AnimatePresence` để nó mờ dần khi đóng thay vì biến mất đột ngột:

```tsx
// src/components/layout/site-header.tsx
<AnimatePresence>
  {menuOpen && <MobileMenu pathname={pathname} isAdminArea={isAdminArea} user={user} />}
</AnimatePresence>
```

Không có `AnimatePresence`, React gỡ `MobileMenu` khỏi DOM ngay khi `menuOpen` thành `false`, và animation `exit` khai trong `MobileMenu` không có cơ hội chạy. `AnimatePresence` giữ phần tử lại trong DOM đủ lâu để animation kết thúc rồi mới gỡ. Chương 27 nói kỹ về cơ chế này.

---

## 28.12 Một chi tiết HTML hợp lệ: đừng lồng thẻ tương tác

Trong khối nút bên phải header có một comment ngắn, và nó đáng được đọc kỹ vì lỗi mà nó ngăn chặn rất phổ biến:

```tsx
// src/components/layout/site-header.tsx
{/* Dùng thẳng <Link> chứ không bọc <Link> trong <Button>: một thẻ
    tương tác lồng trong một thẻ tương tác khác là HTML không hợp
    lệ và làm rối trình đọc màn hình. */}
<Link
  href="/bao-mat"
  className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
>
  <SearchX className="size-4" />
  Tôi bị mất đồ
</Link>
```

Cách viết bị chặn ở đây trông rất tự nhiên: `<Button><Link href="/bao-mat">Tôi bị mất đồ</Link></Button>`. Bạn đã có một `Button` đẹp từ Chương 26, bạn muốn một link trông như nút, nên bạn bọc cái này vào cái kia. Nhưng `Button` render ra thẻ `<button>`, còn `Link` render ra thẻ `<a>`, và một `<a>` nằm trong một `<button>` là HTML không hợp lệ theo đúng đặc tả.

Hậu quả không phải là trang vỡ mà là hành vi trở nên khó đoán. Screen reader thông báo hai phần tử tương tác lồng nhau và người dùng không biết mình đang ở đâu. Bàn phím dừng lại hai lần thay vì một lần. Một số trình duyệt tự "sửa" HTML sai bằng cách kéo thẻ `<a>` ra ngoài thẻ `<button>` khi dựng cây DOM, làm cấu trúc thật khác hẳn cấu trúc bạn viết, và CSS của bạn không còn ăn nữa.

Cách xử lý ở LostLink là dùng thẳng `<Link>` rồi chép class hình thức của nút lên nó. Hơi lặp, nhưng đúng. Cách gọn hơn là dùng prop `asChild` — Chương 26 có nói tới — để `Button` mượn thẻ của con thay vì render thẻ của riêng nó. Cả hai đều chấp nhận được; cách bị loại chỉ có một, và đó là lồng thật sự.

> **GÕ GÌ, GÕ Ở ĐÂU.** Kiểm tra những lỗi loại này bằng Lighthouse, có sẵn trong Chrome. Mở trang cần kiểm, nhấn F12, chọn tab Lighthouse, bỏ chọn hết chỉ giữ lại mục Accessibility, rồi bấm "Analyze page load". Báo cáo trả về danh sách vấn đề kèm đúng thẻ HTML gây ra chúng. Chạy nó ở cả chế độ sáng lẫn chế độ tối — độ tương phản màu chữ trên nền là thứ dễ đạt ở theme này và trượt ở theme kia, và Lighthouse kiểm đúng cái nó nhìn thấy lúc chạy.

---

## 28.13 Footer: một Server Component không tốn byte JavaScript nào

Sau header là một file dễ chịu hơn nhiều:

```tsx
// src/components/layout/site-footer.tsx
/**
 * src/components/layout/site-footer.tsx — chân trang.
 *
 * Server Component: không có state, không có event handler, nên không tốn
 * một byte JavaScript nào ở phía trình duyệt.
 */
```

Không có `'use client'` ở đầu file, nên đây là Server Component. Nó chạy trên server, sinh ra HTML, và HTML đó đi xuống trình duyệt như một đoạn markup tĩnh. Không có component nào phải hydrate, không có JavaScript nào phải tải để footer chạy được. Với một khối có mười sáu link và ba cột, đó là một khoản tiết kiệm không nhỏ mà bạn nhận được chỉ bằng cách *không* thêm một dòng.

Dữ liệu của footer khai ở phạm vi module, ngoài thân component:

```tsx
// src/components/layout/site-footer.tsx
const columns = [
  {
    title: 'Bắt đầu',
    links: [
      { href: '/bao-mat', label: 'Báo mất đồ' },
      { href: '/bao-nhat', label: 'Báo nhặt được đồ' },
      { href: '/quet-qr', label: 'Quét mã QR tại chỗ' },
      { href: '/tin', label: 'Danh sách đồ đang tìm' },
    ],
  },
  // …
]
```

Đặt ở phạm vi module nghĩa là mảng này được tạo đúng một lần khi module được nạp, không phải mỗi lần component render. Với Server Component thì khác biệt nhỏ, nhưng đây là thói quen nên có: mọi hằng số không phụ thuộc props đều nên nằm ngoài thân component. Ở Client Component, một object tạo lại mỗi lần render sẽ có danh tính mới mỗi lần, và danh tính mới làm hỏng mọi so sánh trong `useMemo`, `useEffect` hay `React.memo`.

Có một chi tiết ở cuối file đáng dừng lại:

```tsx
// src/components/layout/site-footer.tsx
<p className="text-xs text-[var(--fg-subtle)]">
  © {new Date().getFullYear()} {siteConfig.name}. Mã nguồn mở phục vụ giáo dục.
</p>
```

`new Date()` trong một Client Component là nguồn kinh điển của hydration mismatch, vì server và client gọi nó ở hai thời điểm khác nhau và với hai múi giờ có thể khác nhau. Ở đây thì không, vì lời gọi này chỉ chạy trên server. Kết quả được nướng thẳng vào HTML, client không tính lại gì cả, và không có gì để lệch. Nếu một ngày bạn thêm `'use client'` vào đầu file này — chẳng hạn vì muốn thêm một nút — thì dòng này sẽ trở thành một quả mìn nằm sẵn, phát nổ đúng đêm giao thừa.

---

## 28.14 Chuông thông báo: SSE bằng `EventSource` có sẵn của trình duyệt

Phần cuối chương là thứ thú vị nhất trong `src/components/layout/`: một chuông nhận thông báo realtime mà không cần một dependency nào.

Trước khi đọc code, cần hình dung đúng cơ chế. Cách gọi HTTP thông thường giống gửi thư: bạn hỏi, server trả lời, hết. Muốn biết có gì mới thì phải hỏi lại. **Server-Sent Events (SSE)** thì khác: trình duyệt mở một kết nối rồi giữ nó mở, và server đẩy dữ liệu xuống bất cứ lúc nào nó muốn. Kết nối chỉ chảy **một chiều** — từ server xuống trình duyệt. Muốn gửi ngược lên thì vẫn dùng cách thông thường.

So với WebSocket, thứ mà nhiều người nghĩ tới đầu tiên khi nghe chữ realtime, SSE làm được ít hơn: một chiều thay vì hai chiều, chỉ truyền text chứ không truyền dữ liệu nhị phân. Đổi lại, nó chạy trên HTTP bình thường, đi qua được mọi proxy, không cần một server riêng, và trình duyệt đã có sẵn tất cả những gì cần để dùng nó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Cách gọi dữ liệu thông thường giống gọi điện hỏi bác bảo vệ "có ai nhặt được cái ví của cháu chưa ạ?" — hỏi một lần, nghe một câu trả lời, cúp máy. Muốn biết tin mới thì gọi lại. Cái chúng ta dùng ở đây giống một chiếc radio: bạn bật lên, để đó, và khi có thông báo thì loa tự phát. Bạn không hỏi gì cả, cũng không nói được gì vào radio — nó chỉ phát một chiều. Muốn trả lời thì vẫn phải nhấc điện thoại lên gọi như cũ. Chiếc radio này có thêm một tính năng: mất sóng thì nó tự dò lại, bạn không phải làm gì.

Comment đầu file nói đúng ba việc thư viện chuẩn của trình duyệt lo hộ:

```tsx
// src/components/layout/notification-bell.tsx
/**
 * src/components/layout/notification-bell.tsx — chuông thông báo realtime.
 *
 * Kết nối SSE (Server-Sent Events) tới `/api/notifications/stream`. Trình duyệt
 * có sẵn `EventSource` để làm việc này, không cần thư viện.
 *
 * Ba việc `EventSource` lo hộ mà nếu tự viết bằng `fetch` sẽ phải tự làm:
 * tự kết nối lại khi rớt mạng, cắt đúng ranh giới từng message, và dừng khi
 * tab bị đóng.
 *
 * Có thêm một vòng poll 60 giây làm lưới an toàn: khi ứng dụng chạy trên nhiều
 * instance, thông báo phát ở instance khác sẽ không tới qua SSE, nhưng vẫn tới
 * chậm hơn một phút qua vòng poll này.
 */
```

Ba việc đó đáng được nói rõ, vì chúng chính là câu trả lời cho câu hỏi "sao không tự viết bằng `fetch` cho gọn?".

Việc thứ nhất là **tự kết nối lại**. Wi-Fi trường học rớt là chuyện thường ngày. Khi kết nối đứt, `EventSource` chờ một khoảng rồi tự mở lại, và nó còn gửi kèm header `Last-Event-ID` để server biết gửi tiếp từ đâu. Server thậm chí điều khiển được khoảng chờ: dòng `write('retry: 5000\n\n')` ở phía server bảo trình duyệt đợi năm giây trước khi thử lại. Tự viết bằng `fetch` thì bạn phải tự dựng vòng thử lại, tự tính backoff, tự xử lý trường hợp mạng chập chờn liên tục.

Việc thứ hai là **cắt đúng ranh giới từng message**. Định dạng SSE là text theo dòng, một message kết thúc bằng một dòng trống. Nhưng dữ liệu qua mạng tới theo từng gói, và một gói có thể chứa hai message rưỡi. `EventSource` gom và cắt đúng chỗ. Với `fetch` thì bạn nhận về một `ReadableStream` byte thô và phải tự đệm, tự tìm dòng trống, tự xử lý ký tự UTF-8 bị cắt giữa hai gói.

Việc thứ ba là **dừng khi tab đóng**. Trình duyệt tự đóng kết nối, server nhận tín hiệu `abort` và dọn dẹp phía nó.

Nguyên tắc của dự án ghi ở PROJECT_BRIEF nói ngắn gọn: không thêm dependency nếu platform đã làm được. SSE thay cho Socket.io là một ví dụ trực tiếp của nguyên tắc đó.

Đây là toàn bộ effect:

```tsx
// src/components/layout/notification-bell.tsx
const load = useCallback(async () => {
  const data = await fetchNotifications()
  setItems(data.items)
  setUnread(data.unreadCount)
}, [])

useEffect(() => {
  void load()

  const source = new EventSource('/api/notifications/stream')

  source.addEventListener('notification', (event) => {
    const payload = JSON.parse((event as MessageEvent).data) as {
      id: string
      title: string
      body: string
      url?: string | null
      createdAt: string
      unreadCount: number
    }
    setUnread(payload.unreadCount)
    setItems((prev) => [
      { ...payload, url: payload.url ?? null, type: 'SYSTEM', isRead: false },
      ...prev.filter((i) => i.id !== payload.id),
    ])
    setPulse(true)
    setTimeout(() => setPulse(false), 1600)
    toast(payload.title, {
      description: payload.body,
      action: payload.url
        ? { label: 'Xem', onClick: () => { window.location.href = payload.url! } }
        : undefined,
    })
  })

  // EventSource tự kết nối lại; ta chỉ cần không làm gì ở đây để nó tự lo.
  source.onerror = () => {}

  const interval = setInterval(load, 60_000)
  return () => {
    source.close()
    clearInterval(interval)
  }
}, [load])
```

Dòng đầu tiên trong effect, `void load()`, lấy danh sách hiện có ngay khi component mount. SSE chỉ đẩy xuống những thông báo **mới từ lúc kết nối**; nó không biết gì về những thông báo đã tồn tại từ trước. Chữ `void` ở đây là cách nói với TypeScript và với người đọc rằng ta cố ý bỏ qua Promise trả về, không phải quên `await`.

Dòng `new EventSource('/api/notifications/stream')` mở kết nối. Đường dẫn tương đối, nên nó đi tới chính domain của trang — cookie session đi kèm tự động, và route handler phía server gọi `getCurrentUser()` để biết ai đang nghe.

`source.addEventListener('notification', ...)` là chỗ có một chi tiết dễ sai. Sự kiện này có **tên**, và tên phải khớp với chuỗi server ghi ra ở dòng `event: notification`. Server của LostLink viết `write(\`event: notification\ndata: ${JSON.stringify(payload)}\n\n\`)`. Nếu bạn dùng `source.onmessage` thay vì `addEventListener('notification', ...)` thì sẽ không nhận được gì, vì `onmessage` chỉ bắt những message **không** có tên. Đây là lỗi mất nhiều thời gian nhất khi làm quen với SSE: kết nối mở thành công, DevTools thấy dữ liệu chạy về, mà callback không bao giờ được gọi.

Bên trong callback, `event.data` là một chuỗi, luôn luôn là chuỗi, nên phải `JSON.parse`. Sau đó ba việc xảy ra song song: cập nhật số đếm, chèn thông báo mới vào đầu danh sách, và bật `pulse` trong 1600 mili giây để chuông lắc một cái. Chú ý `prev.filter((i) => i.id !== payload.id)` — nó xoá bản cũ cùng `id` trước khi chèn bản mới, phòng trường hợp cùng một thông báo tới hai lần (rất có thể xảy ra khi kết nối vừa được nối lại và cả vòng poll cũng vừa chạy). Cuối cùng, `toast(...)` bật một thanh thông báo góc màn hình bằng `sonner`, đúng component `<Toaster />` đã đặt ở layout gốc.

Dòng đáng nói nhất chỉ có bốn ký tự nội dung:

```tsx
// src/components/layout/notification-bell.tsx
// EventSource tự kết nối lại; ta chỉ cần không làm gì ở đây để nó tự lo.
source.onerror = () => {}
```

Hàm rỗng này **cố ý** rỗng, và comment ở trên là lý do. Phản xạ tự nhiên khi thấy một handler lỗi là viết gì đó vào, và thứ hay được viết nhất là `source.close()`. Đừng. `onerror` của `EventSource` bắn ra mỗi khi kết nối rớt — kể cả rớt tạm thời, kể cả khi trình duyệt đang chuẩn bị tự nối lại. Gọi `close()` ở đây là tự tay tắt cơ chế nối lại: lần đầu mất mạng, chuông ngừng nhận thông báo vĩnh viễn, và người dùng chỉ biết khi tải lại trang. Nếu muốn ghi log để debug thì viết `console.debug` cũng được, nhưng đừng đóng.

Gán một hàm rỗng thay vì bỏ hẳn dòng này là một lựa chọn có chủ ý: nó biến "chúng tôi đã nghĩ về trường hợp lỗi và quyết định không làm gì" thành một thứ nhìn thấy được trong code, thay vì một khoảng trống mà người đọc sau không biết là cố ý hay bỏ sót.

---

## 28.15 Vòng poll 60 giây: chấp nhận một cơ chế kém hơn làm dự phòng

Hai dòng còn lại của effect có vẻ mâu thuẫn với tất cả những gì vừa nói. Ta vừa dựng xong một kênh realtime, sao lại còn hỏi lại server mỗi phút?

```tsx
// src/components/layout/notification-bell.tsx
const interval = setInterval(load, 60_000)
return () => {
  source.close()
  clearInterval(interval)
}
```

Câu trả lời nằm ở cách hệ thống được deploy. Bus thông báo phía server của LostLink là một bus **trong bộ nhớ** — comment ở `src/app/api/notifications/stream/route.ts` nói rõ điều đó, và đó cũng là lý do file khai `runtime = 'nodejs'`. Bus trong bộ nhớ chạy tốt khi có đúng một tiến trình server. Nhưng khi ứng dụng được deploy lên Vercel và nhận đủ lưu lượng để chạy trên nhiều instance, chuyện sau xảy ra: kết nối SSE của bạn nằm ở instance A, còn Server Action tạo thông báo cho bạn lại được xử lý ở instance B. Bus của B phát sự kiện, nhưng A không nghe thấy, và chuông của bạn im lặng.

Cách giải triệt để là chuyển bus sang Redis pub/sub hoặc một dịch vụ realtime bên ngoài. Cả hai đều thêm một thành phần hạ tầng phải cài, phải trả tiền, phải theo dõi. Với một dự án của học sinh, đó là cái giá không tương xứng.

Vòng poll 60 giây là cách giải khác. Nó gọi lại `load()` mỗi phút, và `load()` đọc thẳng từ database — nơi thông báo chắc chắn đã được ghi bất kể instance nào xử lý. Khi SSE hoạt động, thông báo tới trong vòng một giây và vòng poll chỉ xác nhận lại thứ đã biết. Khi SSE không tới được, thông báo vẫn tới, chậm hơn tối đa một phút.

Đây là một mẫu đáng nhớ, và nó xuất hiện ở rất nhiều chỗ khác trong nghề: **chấp nhận một cơ chế kém hơn làm phương án dự phòng, thay vì làm cơ chế chính hoàn hảo.** Cơ chế nhanh xử lý trường hợp thường gặp; cơ chế chậm bảo đảm không có gì bị mất hẳn. Người dùng nhận được trải nghiệm tốt trong đa số trường hợp và trải nghiệm chấp nhận được trong phần còn lại, còn bạn không phải dựng thêm hạ tầng.

Hàm cleanup phải dọn **cả hai** thứ. `source.close()` đóng kết nối SSE; thiếu nó, mỗi lần component mount lại là thêm một kết nối treo, và trình duyệt chỉ cho phép sáu kết nối HTTP/1.1 đồng thời tới một domain — chạm trần thì mọi request khác của trang bị chặn. `clearInterval(interval)` dừng vòng poll; thiếu nó, các interval chồng lên nhau và một phút có hai, ba, rồi mười truy vấn.

> **ĐÁNH ĐỔI.** Vòng poll này tốn một truy vấn database mỗi phút cho mỗi tab đang mở. Ba mươi học sinh mở hai tab mỗi người là sáu mươi truy vấn mỗi phút, chạy suốt giờ học, kể cả khi không có thông báo nào. Với Postgres và một truy vấn đọc có index thì con số đó không đáng kể, nhưng nó không phải số không, và nó tăng tuyến tính theo số tab chứ không theo số người. Nếu một ngày bạn thấy nó thành vấn đề, hai cách rẻ nhất là: nâng chu kỳ lên 120 giây, hoặc dừng vòng poll khi tab bị ẩn bằng `document.visibilityState`.

> **ĐÁNH ĐỔI.** SSE chỉ chảy một chiều. Mọi hành động của người dùng — đánh dấu đã đọc, xoá thông báo, đổi cài đặt — vẫn phải đi qua Server Action như bình thường; kênh SSE không nhận gì ngược lên được. Nếu ứng dụng của bạn cần trao đổi hai chiều với tần suất cao, chẳng hạn một khung chat hay một bảng vẽ nhiều người cùng sửa, thì WebSocket mới đúng công cụ và SSE sẽ khiến bạn phải chắp vá. Với thông báo một chiều thì ngược lại: WebSocket là thừa, và cái thừa đó là một server riêng phải chạy và phải theo dõi.

Hai hàm xử lý còn lại minh hoạ **cập nhật lạc quan** — sửa giao diện trước, gọi server sau:

```tsx
// src/components/layout/notification-bell.tsx
async function handleOpen(item: Item) {
  if (!item.isRead) {
    setUnread((n) => Math.max(0, n - 1))
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)))
    await markNotificationRead(item.id)
  }
}

async function handleMarkAll() {
  setUnread(0)
  setItems((prev) => prev.map((i) => ({ ...i, isRead: true })))
  await markAllNotificationsRead()
}
```

Thứ tự trong `handleOpen` là cố ý: hai lời gọi `setState` đứng **trước** `await`. Người dùng bấm vào một thông báo, chấm xanh biến mất và số đếm giảm ngay lập tức, không chờ mạng. Server Action chạy sau, ở nền.

Cách này đúng ở đây vì hai lý do. Thứ nhất, thao tác gần như không thể thất bại — đánh dấu một dòng là đã đọc không có điều kiện nghiệp vụ nào để từ chối. Thứ hai, nếu có thất bại thật thì hậu quả nhẹ: vòng poll sau đó tối đa một phút sẽ đọc lại từ database và sửa số đếm về đúng. So sánh với một thao tác như "xác nhận đã nhận đồ" thì ngược hẳn — thao tác đó có thể bị từ chối, hậu quả của việc hiển thị sai là nghiêm trọng, và ở đó bạn phải chờ server trả lời rồi mới đổi giao diện.

`Math.max(0, n - 1)` là một chi tiết nhỏ nhưng nên có. Nếu vì lý do nào đó số đếm đã là 0 mà hàm vẫn chạy, phép trừ cho ra `-1` và giao diện hiện một huy hiệu "-1". Kẹp sàn ở 0 làm lỗi hiển thị đó không xảy ra được.

Phía server của kênh này — cách dựng `ReadableStream`, ba header bắt buộc, nhịp heartbeat 25 giây, và bus trong bộ nhớ — là nội dung của Chương 36. Ở đây chỉ cần biết endpoint tồn tại và nó phát ra sự kiện tên `notification`.

> **GÕ GÌ, GÕ Ở ĐÂU.** Xem kết nối SSE bằng mắt: mở trang khi đã đăng nhập, nhấn F12, vào tab Network, và trong ô lọc chọn loại `EventStream` (ở một số phiên bản Chrome nút này ghi là `Other`, hãy gõ `stream` vào ô tìm kiếm). Bấm vào dòng `stream`, chọn tab EventStream bên phải — bạn sẽ thấy các message tới theo thời gian thực, kể cả dòng `: ping` mà server gửi mỗi 25 giây. Cột Time của request này không bao giờ dừng lại, vì kết nối vẫn đang mở. Đó là cách nhanh nhất để phân biệt "server không gửi gì" với "client không nghe đúng tên sự kiện".

> **CHẾ ĐỘ HỎNG.** Chuông không nhận được thông báo nào, dù đã đăng nhập. Kiểm tra theo thứ tự này. Một, mở tab Network xem request tới `/api/notifications/stream` có trạng thái `200` và ở tình trạng pending không — nếu nó trả `401` thì session chưa tới được server. Hai, xem response header có `content-type: text/event-stream` không; thiếu header này thì trình duyệt xử lý response như file thường và `EventSource` báo lỗi ngay. Ba, kiểm tra tên sự kiện ở client khớp với chuỗi sau `event:` ở server. Bốn, nếu kết nối tự đóng đúng sau vài chục giây một cách đều đặn, gần như chắc chắn có proxy hoặc CDN cắt kết nối rảnh rỗi — heartbeat mỗi 25 giây và header `x-accel-buffering: no` là hai thứ chống lại chuyện đó.

---

## 28.16 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào phải mở sách mới trả lời được thì đọc lại cả mục.

1. Layout gốc không render lại khi chuyển trang. Nêu một lợi ích và một cái bẫy trực tiếp của đặc tính đó, cả hai đều có trong chương này.
2. Vì sao LostLink không dán thẻ `<link>` tới `fonts.googleapis.com`? Nêu hai lý do khác nhau về bản chất.
3. FOIT và FOUT khác nhau ở chỗ nào? `display: 'swap'` chọn cái nào, và vì sao LostLink chọn như vậy?
4. Thiếu `'vietnamese'` trong `subsets` thì người dùng nhìn thấy gì? Vì sao lỗi này khó phát hiện?
5. `metadataBase` giải quyết vấn đề gì? Bỏ nó đi thì hỏng ở đâu?
6. Mô tả bằng lời con đường mà một trang con dùng để có tiêu đề `Bản đồ trường · LostLink School`.
7. `sr-only` khác `display: none` ở điểm nào, và vì sao khác biệt đó làm skip link chạy được?
8. Vì sao `suppressHydrationWarning` cần ở `<html>` mà không nên rắc vào các component khác?
9. Mô tả theo thứ tự thời gian điều gì xảy ra nếu đọc `localStorage` trong `useEffect` để đặt theme. Cú loé xuất hiện ở khoảng nào?
10. Bốn prop của `NextThemesProvider` ngoài `storageKey` lần lượt lo việc gì? Bỏ `disableTransitionOnChange` thì người dùng thấy gì?
11. Vì sao `theme-toggle.tsx` trả về `<div className="size-10" />` chứ không trả về `null` khi chưa `mounted`?
12. Nền header và thanh tiến trình cuộn cùng dùng `useScroll()`, nhưng một cái đi qua `useState` còn cái kia thì không. Nêu tiêu chí phân biệt hai trường hợp.
13. Không có cleanup ở effect khoá cuộn thì hỏng trong tình huống cụ thể nào? Vì sao lỗi đó khó tìm?
14. Vì sao `source.onerror` được gán một hàm rỗng thay vì gọi `source.close()`?
15. Vòng poll 60 giây tồn tại để chống lại tình huống nào? Nêu cách giải triệt để và lý do LostLink không chọn nó.

---

## 28.17 Prompt cho chương này

### Prompt 1 — Layout cho một route group mới

```text
# ROLE
Bạn là Next.js engineer đã làm nhiều dự án App Router, quen với việc chia route group
và với sự khác biệt giữa layout gốc và layout lồng.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và báo nhặt được đồ trong trường.
Stack: Next.js 16.3.3 (App Router, Turbopack), React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4.3 (cấu hình CSS-first bằng @theme trong src/app/globals.css).
Alias "@/" trỏ tới src/.
Đã có layout gốc tại src/app/layout.tsx. Layout gốc đó:
  - khai <html lang="vi" suppressHydrationWarning> và <body>
  - khai metadata với title.template = "%s · LostLink School"
  - bọc mọi thứ trong <ThemeProvider> từ @/components/layout/theme-provider
  - render <SiteHeader user={user} />, <main id="noi-dung">, <SiteFooter />
Cần thêm layout cho route group (auth), chứa các trang dang-nhap, dang-ky, onboarding.

# GOAL
Tạo file src/app/(auth)/layout.tsx. Các trang đăng nhập cần một khung riêng: căn giữa
màn hình, tối đa 28rem chiều rộng, có logo phía trên và một link "Về trang chủ" phía dưới,
KHÔNG có header và footer chung của site. Kết quả cuối cùng là một file compile được.

# CONSTRAINTS
- Next.js 16 App Router, không dùng Pages Router
- TUYỆT ĐỐI không khai lại thẻ <html> hay <body> trong file này; chỉ layout gốc được phép
- Không thêm "use client"; layout này phải là Server Component
- Không import ThemeProvider lần nữa — nó đã có ở layout gốc, lồng hai lần sẽ hỏng
- Không dùng dependency ngoài danh sách đã cài; icon lấy từ lucide-react
- Không đặt màu bằng hex viết thẳng; chỉ dùng var(--bg), var(--fg), var(--fg-muted),
  var(--border) và các utility brand-* / aqua-* đã khai trong @theme

# RULES
1. Dòng đầu file là comment ghi đúng đường dẫn: // src/app/(auth)/layout.tsx
2. Export một named export `metadata` với title.template = "%s · Tài khoản" để các trang
   con kế thừa, và KHÔNG khai lại metadataBase (nó kế thừa từ layout gốc).
3. Component mặc định nhận đúng một prop: { children }: { children: React.ReactNode }
4. Không tự thêm bất kỳ state hay event handler nào.
5. Link về trang chủ dùng <Link> của next/link, không dùng thẻ <a> thường.
6. Phần tử bọc ngoài cùng phải có min-h-dvh để trang không bị hụt chiều cao.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file, có comment đường dẫn ở dòng đầu.
Không kèm lời dẫn, không giải thích, không tóm tắt sau code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Trong file không có chuỗi "<html" và không có chuỗi "<body"
- [ ] Không có "use client" ở đầu file
- [ ] Không import ThemeProvider
- [ ] metadata có title.template và KHÔNG có metadataBase
- [ ] Mọi màu đều đi qua var(--…) hoặc utility brand-*/aqua-*, không có mã hex nào
```

**Vì sao prompt này viết như vậy.** Phần CONSTRAINTS chặn ba lỗi mà mô hình mắc gần như mỗi lần khi được yêu cầu "viết một layout". Lỗi nặng nhất là khai lại `<html>` và `<body>`: trong Pages Router và trong rất nhiều bài hướng dẫn cũ, mọi layout đều có hai thẻ đó, nên mô hình đã học rất nhiều ví dụ như vậy; ở App Router thì chỉ layout gốc được phép, và lồng thêm một cặp nữa làm HTML không hợp lệ theo cách trình duyệt tự "sửa" rất khó đoán. Lỗi thứ hai là bọc thêm một `ThemeProvider`: mô hình thấy chữ theme trong CONTEXT và phản xạ thêm provider, kết quả là hai provider lồng nhau tranh nhau ghi `localStorage`. Lỗi thứ ba là rắc `"use client"` lên đầu file cho chắc — một layout không có state thì không cần, và thêm vào là kéo cả cây con sang phía client. Quy tắc số 2 nói rõ "kế thừa `metadataBase`" vì nếu không, mô hình sẽ chép lại toàn bộ khối metadata của layout gốc và bạn có hai nguồn sự thật cho cùng một cấu hình. Dòng đầu của EVALUATION cố tình viết dưới dạng tìm chuỗi, vì đó là phép kiểm mà mô hình thật sự chạy được trên văn bản nó vừa sinh ra.

### Prompt 2 — Thêm một mục vào menu chính

```text
# ROLE
Bạn là frontend engineer đang bảo trì một codebase Next.js có sẵn. Bạn sửa tối thiểu,
không refactor những phần không được yêu cầu, và bám đúng quy ước sẵn có của dự án.

# CONTEXT
Dự án LostLink School. Next.js 16.3.3 App Router, React 19.2, TypeScript 5.9 strict,
motion 13.1 (import từ 'motion/react'), lucide-react 1.34.
Menu chính khai ở src/config/site.ts:
  export const mainNav = [
    { href: '/', label: 'Trang chủ', labelEn: 'Home', icon: 'Home' },
    { href: '/tin', label: 'Danh sách đồ', labelEn: 'Items', icon: 'LayoutGrid' },
    { href: '/ban-do', label: 'Bản đồ', labelEn: 'Map', icon: 'Map' },
    { href: '/thong-ke', label: 'Thống kê', labelEn: 'Statistics', icon: 'BarChart3' },
    { href: '/bang-vang', label: 'Bảng vàng', labelEn: 'Honor board', icon: 'Trophy' },
  ] as const
Header ở src/components/layout/site-header.tsx đọc mainNav và map ra <Link>. File đó có
một object NAV_ICONS: Record<string, typeof LayoutGrid> ánh xạ href sang component icon,
và có <motion.span layoutId="nav-active"> làm khối sáng trượt theo mục đang chọn.
Header render cùng danh sách này hai lần: nav desktop và component MobileMenu.

# GOAL
Thêm mục "Hướng dẫn" trỏ tới /huong-dan vào menu chính, hiển thị đúng ở cả nav desktop
lẫn menu mobile, có icon riêng, và giữ nguyên hiệu ứng khối sáng trượt.

# CONSTRAINTS
- Mục mới PHẢI được thêm vào mảng mainNav trong src/config/site.ts, tuyệt đối không
  hardcode thẻ <Link> mới trong site-header.tsx
- Giữ nguyên `as const` ở cuối mảng mainNav
- Phải thêm một entry '/huong-dan' vào NAV_ICONS và import icon tương ứng từ lucide-react;
  không được để nó rơi về icon mặc định LayoutGrid
- Không đổi chuỗi layoutId="nav-active" và không thêm layoutId thứ hai
- Không đổi logic tính biến `active`
- Không đụng vào file nào ngoài src/config/site.ts và src/components/layout/site-header.tsx

# RULES
1. Mục mới chèn vào cuối mảng mainNav, có đủ bốn field: href, label, labelEn, icon.
2. Field icon trong mainNav là một chuỗi trùng tên component lucide-react được dùng.
3. Import icon mới vào đúng khối import đang có sẵn, giữ nguyên thứ tự alphabet của khối đó.
4. Nếu một thay đổi làm menu mobile khác menu desktop, đó là sai — cả hai đọc chung mainNav.
5. Trả về diff dạng before/after cho từng đoạn sửa, không trả về nguyên hai file.

# OUTPUT
Trả về đúng hai phần, theo thứ tự: (1) đoạn sửa trong src/config/site.ts; (2) các đoạn sửa
trong src/components/layout/site-header.tsx. Mỗi đoạn ghi rõ đường dẫn file và số dòng ước
lượng. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] mainNav có đúng 6 phần tử và vẫn kết thúc bằng `as const`
- [ ] NAV_ICONS có key '/huong-dan' trỏ tới một component đã được import
- [ ] Chuỗi "layoutId" xuất hiện đúng một lần trong site-header.tsx, giá trị vẫn là "nav-active"
- [ ] Không có thẻ <Link href="/huong-dan"> nào viết thẳng trong site-header.tsx
- [ ] Không có file thứ ba bị sửa
```

**Vì sao prompt này viết như vậy.** Ràng buộc đầu tiên là ràng buộc quan trọng nhất, và nó chống lại phản xạ mạnh nhất của mô hình khi nghe "thêm một mục vào menu": mở file header ra và viết thêm một thẻ `<Link>`. Cách đó chạy trên desktop rồi hỏng trên mobile, vì `MobileMenu` map từ `mainNav` chứ không đọc phần bạn vừa viết tay — một bug chỉ lộ ra khi thu nhỏ cửa sổ, và thường lộ ra sau khi đã merge. Ràng buộc về `NAV_ICONS` tồn tại vì code có dòng `NAV_ICONS[item.href] ?? LayoutGrid`: quên thêm icon thì không có lỗi nào cả, mục mới chỉ lặng lẽ dùng chung icon với mục "Danh sách đồ" và bạn có hai icon giống hệt nhau cạnh nhau. Ràng buộc "không thêm `layoutId` thứ hai" chặn một lỗi tinh vi hơn: hai phần tử mang `layoutId` khác nhau thì thư viện coi chúng là hai vật thể rời, khối sáng ngừng trượt và bắt đầu nhấp nháy. Quy tắc số 5 yêu cầu diff thay vì nguyên file vì khi mô hình in lại toàn bộ một file 282 dòng, nó gần như luôn "sửa" thêm vài chỗ không ai yêu cầu, và bạn phải đọc cả file để phát hiện.

### Prompt 3 — Một client component đăng ký `EventSource` an toàn

```text
# ROLE
Bạn là React engineer quen với Server-Sent Events và với các bẫy vòng đời của useEffect
trong React 19 Strict Mode.

# CONTEXT
Dự án LostLink School. React 19.2, Next.js 16.3.3 App Router, TypeScript 5.9 strict.
Nguyên tắc của dự án: không thêm dependency nếu platform đã làm được.
Đã có endpoint SSE tại /api/notifications/stream. Nó trả header
'content-type: text/event-stream', gửi ': ping' mỗi 25 giây, và phát sự kiện CÓ TÊN
theo định dạng:
  event: match-found
  data: {"itemId":"...","score":0.82,"title":"..."}
Đã có Server Action `fetchMatchCount(): Promise<number>` ở src/server/actions/matching.ts.

# GOAL
Tạo src/components/item/match-watcher.tsx: một Client Component hiển thị số gợi ý ghép nối
đang chờ xác nhận, cập nhật realtime qua SSE và có lưới an toàn bằng poll định kỳ.
Kết quả cuối cùng là một file compile được với strict mode.

# CONSTRAINTS
- Không cài và không import bất kỳ thư viện SSE nào (không eventsource, không sse.js,
  không @microsoft/fetch-event-source); chỉ dùng EventSource có sẵn của trình duyệt
- Không dùng fetch để tự đọc stream
- Không gọi source.close() bên trong onerror — EventSource tự kết nối lại, đóng ở đó
  là phá cơ chế đó
- Không dùng any; payload phải được khai type tường minh trước khi dùng
- Không thêm dependency nào vào package.json

# RULES
1. Dòng đầu là "use client", dòng thứ hai là comment ghi đường dẫn file.
2. Đăng ký sự kiện bằng source.addEventListener('match-found', ...), KHÔNG dùng onmessage.
3. Hàm cleanup của useEffect phải gọi CẢ source.close() LẪN clearInterval.
4. Phải có một setInterval gọi lại fetchMatchCount mỗi 60_000 ms làm phương án dự phòng.
5. Gọi fetchMatchCount một lần ngay khi mount, trước khi mở EventSource.
6. source.onerror gán một hàm rỗng, kèm một dòng comment tiếng Việt nói rõ vì sao để trống.
7. Mảng dependency của useEffect phải đầy đủ; hàm load bọc trong useCallback với deps rỗng.
8. event.data luôn là chuỗi — phải JSON.parse trước khi đọc field.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có import nào ngoài 'react', 'next/link' và Server Action của dự án
- [ ] Chuỗi "onmessage" không xuất hiện trong file
- [ ] Trong thân onerror không có chuỗi "close"
- [ ] Hàm cleanup chứa cả "source.close()" và "clearInterval"
- [ ] Không có chữ any nào trong file
- [ ] Có đúng một setInterval và đúng một EventSource được tạo
```

**Vì sao prompt này viết như vậy.** Ràng buộc cấm thư viện được viết ra kèm tên cụ thể của ba package, chứ không viết chung chung là "không dùng thư viện ngoài" — mô hình rất hay đề xuất `@microsoft/fetch-event-source` vì nó phổ biến trong các bài viết về SSE, và một lệnh cấm chung chung thường bị nó diễn giải thành "trừ cái này ra vì cái này gần như là chuẩn". Ràng buộc về `onerror` là ràng buộc cứu bạn khỏi bug tốn nhiều thời gian nhất trong cả nhóm này: viết `source.close()` trong `onerror` là gợi ý mà phần lớn mô hình đưa ra, code trông rất "cẩn thận", chạy hoàn hảo trong mọi lần test ở máy local, rồi hỏng đúng lần đầu người dùng thật đi qua chỗ sóng yếu — và hỏng vĩnh viễn cho tới khi họ tải lại trang. Quy tắc số 2 chống một lỗi im lặng: `onmessage` chỉ bắt message không có tên, nên dùng nó với một endpoint phát sự kiện có tên sẽ cho ra một component không bao giờ nhận được gì mà cũng không báo lỗi gì. Quy tắc số 3 và dòng tương ứng ở EVALUATION đi thành cặp vì mô hình thường nhớ đóng `EventSource` mà quên `clearInterval`, và hậu quả — các vòng poll chồng lên nhau sau mỗi lần mount lại — chỉ lộ ra khi bạn nhìn tab Network và thấy tần suất truy vấn tăng dần theo thời gian.

---

## 28.18 Nếu bị kẹt

**Trang loé nền sáng một nhịp rồi mới chuyển tối.** Kiểm tra ba thứ theo thứ tự. Một, `<html>` có `suppressHydrationWarning` không. Hai, `<ThemeProvider>` có bọc ở ngay trong `<body>` của layout gốc không — đặt nó sâu hơn, chẳng hạn trong một layout con, thì script của `next-themes` không được chèn vào `<head>` và cơ chế mất tác dụng. Ba, bạn có tự viết một `useEffect` đọc `localStorage` ở đâu đó song song với thư viện không; hai cơ chế cùng chạy sẽ tranh nhau.

**`Hydration failed` hoặc `Text content did not match`, React chỉ vào nút đổi theme.** Thiếu cơ chế `mounted`. Đọc lại mục 28.8. Đừng chữa bằng `suppressHydrationWarning` — cảnh báo tắt nhưng icon vẫn hiện sai một nhịp, và bạn đã tắt mất đèn báo cho những lỗi thật sau này.

**Đóng menu mobile rồi mà trang vẫn không cuộn được.** Mở DevTools, chọn thẻ `<body>`, xem thuộc tính `style` — nếu còn `overflow: hidden` thì hàm cleanup của effect khoá cuộn không chạy, hoặc bạn đã sửa effect và làm mất `return () => { ... }`. Xoá tay thuộc tính đó trong DevTools để xác nhận nguyên nhân, rồi sửa cleanup.

**Chữ tiếng Việt có dấu nhìn lệch chân so với chữ không dấu.** Font dự phòng đang được dùng cho các ký tự có dấu. Thêm `'vietnamese'` vào mảng `subsets`, dừng dev server rồi chạy lại. Xác nhận bằng DevTools ở tab Computed, mục "Rendered Fonts".

**Ảnh xem trước không hiện khi dán link vào Zalo hoặc Facebook.** Kiểm tra `metadataBase` đã khai chưa và biến môi trường `NEXT_PUBLIC_APP_URL` có trỏ đúng domain production không — `localhost` thì các mạng xã hội không với tới được. Sau khi sửa, dùng công cụ debug của từng nền tảng để buộc chúng đọc lại; chúng cache kết quả cũ khá lâu.

**Chuông thông báo không nhận gì cả.** Đi theo bốn bước ở hộp CHẾ ĐỘ HỎNG của mục 28.15. Nếu request `/api/notifications/stream` trả `401`, vấn đề nằm ở session chứ không phải SSE. Nếu nó `200` và pending mà callback không chạy, gần như chắc chắn bạn đang dùng `onmessage` thay vì `addEventListener` với đúng tên sự kiện.

**Trang chậm hẳn khi cuộn, quạt laptop kêu to.** Mở React DevTools, bật "Highlight updates when components render", rồi cuộn. Nếu header nhấp nháy liên tục thì có chỗ đang đưa giá trị cuộn thô vào state. Đọc lại mục 28.9 và mục 28.10 để chọn đúng một trong hai cách xử lý.

**Skip link không hiện khi nhấn Tab.** Kiểm tra thứ tự: thẻ `<a>` phải là phần tử tương tác đầu tiên trong `<body>`, trước cả `<SiteHeader>`. Nếu bạn đặt nó sau header thì nó vẫn hoạt động nhưng phải Tab qua cả menu mới tới — tức mất hết ý nghĩa. Kiểm tra tiếp `focus:not-sr-only` có trong danh sách class không, và `focus:z-100` có đủ lớn để nó nằm trên header `z-50` không.

**Đọc thêm ở đâu.** Tài liệu Next.js về `metadata` và `viewport` là nguồn duy nhất đáng tin cho phần 28.3 và 28.4, vì API này đổi giữa các bản major và phần lớn bài viết trên mạng vẫn nói về bản cũ. Với SSE, trang MDN về `EventSource` và về "Using server-sent events" là hai trang ngắn, đọc hết trong hai mươi phút, và chúng nói rõ hơn bất kỳ bài blog nào về cơ chế tự kết nối lại. Khi tìm trên mạng, thêm chữ `app router` vào truy vấn — thiếu nó, bạn sẽ nhận về hướng dẫn cho Pages Router, nơi `_app.tsx` và `_document.tsx` làm đúng việc mà `layout.tsx` làm ở đây, nhưng bằng những API hoàn toàn khác.

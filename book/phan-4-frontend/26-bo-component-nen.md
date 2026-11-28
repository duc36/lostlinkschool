# Chương 26 — Bộ component nền: một nút, một thẻ, một ô nhập

> **Sau chương này bạn làm được gì**
> - Đọc và sửa được `buttonVariants` viết bằng `cva`, thêm một biến thể mới mà không phá biến thể cũ
> - Giải thích được vì sao `cn()` phải là `twMerge(clsx(...))` chứ không phải chỉ `clsx`
> - Dựng được một primitive mới theo đúng quy ước của dự án và biết khi nào thì không nên dựng
> - Viết được một ô nhập có nhãn, có hint, có lỗi, và được screen reader đọc đúng
> - Đọc được pattern render prop của `<Field>` và nói ra được nó chặn lỗi gì
>
> **Bạn cần có trước:** Chương 8 (React), Chương 25 (Tailwind và token). Dự án đã chạy được `npm run dev`.   **Thời gian ước lượng:** 150 phút

Ba trang trong LostLink cùng có một nút "Gửi". Trang báo mất đồ có nút gửi ở cuối form nhiều bước. Trang yêu cầu nhận đồ có nút gửi dưới câu hỏi xác minh. Trang khảo sát có nút gửi ở đáy màn hình. Ba trang này do ba người viết, trong ba tuần khác nhau, và cả ba đều viết nút bằng `className` gõ thẳng tại chỗ.

Người thứ nhất viết `h-11 px-5 rounded-xl bg-indigo-600 text-white text-sm font-medium`. Người thứ hai nhớ mang máng nút trông thế nào nên viết `h-10 px-6 rounded-lg bg-indigo-500 text-white text-sm`. Người thứ ba copy từ trang của người thứ hai rồi sửa `rounded-lg` thành `rounded-xl` vì thấy góc quá vuông. Không ai làm gì sai. Không có commit nào bị reject. Nhưng sau ba tháng, dự án có mười một kiểu nút hơi khác nhau, và khi designer hỏi "nút chính của mình cao bao nhiêu" thì không ai trả lời được.

Chuyện tệ hơn xảy ra khi có yêu cầu sửa: đổi màu nhấn của sản phẩm từ tím sang xanh. Sửa ở đâu? Không có "ở đâu". Có mười một chỗ, nằm rải trong mười một file, và bạn phải tìm chúng bằng cách grep `bg-indigo` rồi cầu mong không ai viết `bg-[#4f46e5]`.

Chương này dựng thứ chặn tình huống đó: một bộ component nền, đặt ở `src/components/ui/`, mỗi loại giao diện có đúng một định nghĩa. Comment ở đầu `src/components/ui/button.tsx` nói thẳng lý do:

```tsx
// src/components/ui/button.tsx
/**
 * src/components/ui/button.tsx
 *
 * Một component nút duy nhất cho cả sản phẩm, với các biến thể được liệt kê
 * tường minh bằng `cva` (class-variance-authority).
 *
 * Vì sao không để mỗi trang tự viết `className` cho nút của mình: sau ba
 * tháng sẽ có mười một kiểu nút hơi khác nhau, và không ai biết kiểu nào là
 * kiểu đúng. Liệt kê biến thể ở một chỗ khiến câu hỏi "nút này trông thế nào"
 * có đúng một câu trả lời.
 *
 * Đây là Server Component: nó không có state, không có event handler. Chỉ khi
 * nút cần `onClick` thì file gọi nó mới phải là Client Component.
 */
```

Câu cuối của đoạn giữa là toàn bộ mục tiêu của chương: *câu hỏi "nút này trông thế nào" có đúng một câu trả lời*. Phần còn lại chỉ là kỹ thuật để đạt tới đó.

---

## 26.1 Vì sao cần một bộ component riêng thay vì viết `className` mỗi chỗ

Trước hết phải nói rõ một chuyện, vì nó hay bị hiểu nhầm: React không bắt bạn làm như vậy. Tailwind cũng không. Bạn hoàn toàn được phép viết `<button className="...">` ở khắp nơi và ứng dụng vẫn chạy đúng. Bộ component nền là **quy ước của dự án**, không phải luật của thư viện, và như mọi quy ước thì nó có lý do và có cái giá.

Lý do thứ nhất là nhất quán thị giác. Người dùng không đọc code, nhưng mắt họ nhận ra ngay khi hai nút cạnh nhau lệch nhau hai pixel chiều cao hoặc lệch nhau một nấc bo góc. Khi mọi nút đi qua cùng một hàm sinh class, hai nút không thể lệch nhau trừ khi ai đó cố tình truyền `className` để đè.

Lý do thứ hai là sửa một chỗ. Yêu cầu "đổi màu nhấn" ở đầu chương trở thành một lần sửa trong `buttonVariants`, cộng thêm một lần sửa token màu trong `globals.css` mà Chương 25 đã dựng. Số file phải mở là hai, không phải mười một. Cùng logic đó áp cho việc chỉnh bóng đổ, chỉnh thời lượng transition, hay thêm hiệu ứng khi bấm.

Lý do thứ ba ít người nghĩ tới nhưng lại là lý do bền nhất: bộ component là chỗ duy nhất **ép được** luật accessibility. Một quy tắc như "mọi ô nhập phải có nhãn gắn với nó" nếu chỉ nằm trong tài liệu nội bộ thì sẽ bị quên, vì người viết form đang bận nghĩ về nghiệp vụ chứ không nghĩ về screen reader — phần mềm đọc màn hình cho người khiếm thị. Nhưng nếu `<Field>` là thứ duy nhất trong dự án biết cách dựng một ô nhập, và bản thân `<Field>` bắt buộc có prop `label`, thì luật đó tự động đúng ở mọi form. Mục 26.12 và 26.14 nói kỹ về cơ chế này.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một trường có đồng phục. Cách thứ nhất: phát cho mỗi lớp một tờ mô tả — áo trắng, quần xanh, có logo trường bên ngực trái — rồi để phụ huynh tự đi may. Sau một học kỳ, sân trường có bốn mươi sắc trắng và logo to nhỏ khác nhau. Cách thứ hai: trường đặt một xưởng may duy nhất, ai cần áo thì lấy ở đó, và muốn đổi mẫu thì đổi ở xưởng. Bộ component nền là xưởng may. Tờ mô tả là tài liệu design system, và bản thân tài liệu chưa bao giờ đủ.

> **ĐÁNH ĐỔI.** Bộ component riêng tốn công lúc đầu, và nó thêm một tầng trung gian giữa bạn và HTML. Khi cần sửa nhanh một chi tiết chỉ xuất hiện ở một chỗ, bạn phải quyết định: thêm một variant vào file dùng chung, hay truyền `className` để đè tại chỗ, hay chấp nhận nó hơi khác một chút. Với một trang landing ba màn hình và bốn cái nút, cả ba lựa chọn đó đều tốn thời gian hơn là gõ thẳng class. Bộ component nền bắt đầu có lãi khi cùng một loại giao diện xuất hiện ở từ năm chỗ trở lên, và khi có hơn một người sửa code. LostLink có gần bốn mươi màn hình, nên nó nằm hẳn ở phía có lãi.

---

## 26.2 `cva`: liệt kê biến thể ở đúng một chỗ

Ba thư viện nhỏ làm nền cho cả chương: `class-variance-authority` phiên bản `0.7.1`, `clsx` phiên bản `2.1.1`, và `tailwind-merge` phiên bản `3.6.0` — số phiên bản chép từ `package.json` của dự án. Cả ba đều nhỏ, đều không phụ thuộc gì khác, và đều làm đúng một việc.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal ở thư mục `lostlink-school/` — thư mục có `package.json` — rồi chạy `npm i class-variance-authority clsx tailwind-merge`. Sau đó tạo thư mục chứa bộ component: `mkdir -p src/components/ui`. Nếu bạn đã chạy `npm install` ở Chương 20 với `package.json` đầy đủ thì ba gói này đã có sẵn, lệnh `npm i` ở trên chỉ xác nhận lại và không hỏng gì. Kiểm tra bằng `npm ls clsx tailwind-merge class-variance-authority`; ba dòng in ra phải khớp ba số phiên bản ở đoạn trên.

`cva` — viết tắt của *class variance authority* — giải quyết đúng một bài toán: một component có nhiều biến thể, mỗi biến thể là một bộ class khác nhau, và bạn muốn liệt kê chúng thành bảng thay vì viết một chuỗi `if` dài.

Hình dung một tiệm áo có bảng treo trên tường. Cột dọc là kiểu áo: áo thun, áo sơ mi, áo khoác. Cột ngang là cỡ: S, M, L, XL. Mỗi ô trong bảng ghi sẵn mã vải và số đo. Khách nói "áo thun cỡ M", nhân viên tra đúng một ô và lấy ra đúng một sản phẩm. Không ai phải nhớ số đo, không ai tự nghĩ ra cỡ mới ngay tại quầy, và khi cần đổi vải cho toàn bộ áo thun thì sửa một hàng trong bảng.

`cva` là cách viết cái bảng đó bằng TypeScript. Bạn gọi nó với hai tham số: một là bộ class **luôn luôn có** ở mọi biến thể, hai là một object mô tả các trục biến thể. Kết quả trả về là một hàm; gọi hàm đó với `{ variant: 'primary', size: 'md' }` thì nó trả về chuỗi class tương ứng.

Ba khái niệm cần nắm trước khi đọc code thật:

**Base class** là phần chung. Mọi nút đều là `inline-flex`, đều có `transition`, đều mờ đi khi `disabled`. Những class đó không phụ thuộc biến thể nào nên nằm ở tham số thứ nhất.

**`variants`** là các trục. Nút của LostLink có ba trục: `variant` (kiểu — chính, phụ, viền, chìm, nguy hiểm, thành công, dạng link), `size` (cỡ), và `full` (có chiếm hết chiều ngang hay không). Ba trục độc lập với nhau, nên số tổ hợp là tích của ba, nhưng số dòng bạn phải viết chỉ là tổng.

**`defaultVariants`** là giá trị dùng khi người gọi không nói gì. Viết `<Button>Gửi</Button>` không truyền gì cả thì vẫn ra một nút primary cỡ md, vì mặc định đã khai ở đó.

Còn một thứ thứ tư, và đây là chỗ `cva` hơn hẳn một object thường: `VariantProps<typeof buttonVariants>` sinh ra **type** — mô tả kiểu dữ liệu cho TypeScript — trực tiếp từ cái bảng bạn vừa viết. Bạn không phải khai lại `variant?: 'primary' | 'secondary' | ...` ở chỗ khác. Thêm một biến thể vào bảng thì type tự rộng ra; gõ sai tên biến thể thì TypeScript báo lỗi ngay trong editor, trước khi trang kịp chạy.

---

## 26.3 Đọc `buttonVariants` theo cụm dòng

Đây là toàn bộ phần khai báo biến thể, chép nguyên văn:

```tsx
// src/components/ui/button.tsx
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  [
    'relative inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'font-medium select-none',
    'transition-[transform,background-color,border-color,box-shadow,color] duration-200',
    'active:scale-[0.975]',
    'disabled:pointer-events-none disabled:opacity-50',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
    '[&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: [
          'text-white shadow-[0_10px_30px_-12px_oklch(0.54_0.22_271/0.9)]',
          'bg-gradient-to-r from-brand-600 via-brand-500 to-aqua-500',
          'hover:shadow-[0_16px_44px_-14px_oklch(0.54_0.22_271/1)] hover:brightness-110',
        ],
        secondary: [
          'glass text-[var(--fg)]',
          'hover:border-[var(--border-strong)] hover:bg-[var(--card-hover)]',
        ],
        outline: [
          'border border-[var(--border-strong)] bg-transparent text-[var(--fg)]',
          'hover:bg-[var(--card-hover)]',
        ],
        ghost: 'bg-transparent text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)]',
        danger: 'bg-red-500/90 text-white hover:bg-red-500',
        success: 'bg-emerald-500/90 text-white hover:bg-emerald-500',
        link: 'text-brand-400 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 rounded-lg px-3.5 text-sm [&_svg]:size-4',
        md: 'h-11 rounded-xl px-5 text-sm [&_svg]:size-4',
        lg: 'h-13 rounded-2xl px-7 text-base [&_svg]:size-5',
        xl: 'h-15 rounded-2xl px-9 text-lg [&_svg]:size-5',
        icon: 'size-10 rounded-xl [&_svg]:size-4.5',
        'icon-sm': 'size-8 rounded-lg [&_svg]:size-4',
      },
      full: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', full: false },
  },
)
```

**Dòng 21–29 — mảng base.** Bảy phần tử của mảng này là bảy nhóm quyết định độc lập, và mỗi phần tử trả lời một câu hỏi. `relative inline-flex items-center justify-center gap-2 whitespace-nowrap` quyết định cách nội dung bên trong nút xếp hàng: nằm ngang, căn giữa cả hai chiều, cách nhau `gap-2`, và không xuống dòng dù chữ dài. `font-medium select-none` quyết định chữ: đậm vừa, và không cho bôi đen bằng chuột — bôi đen chữ trên một cái nút là hành vi không ai muốn. `active:scale-[0.975]` là phản hồi khi bấm: nút thu lại 2,5%, đủ để tay cảm nhận được, không đủ để mắt thấy giật. `disabled:pointer-events-none disabled:opacity-50` xử lý nút bị khoá: mờ đi và không nhận chuột. Dòng `focus-visible:` vẽ viền khi người dùng đi tới nút bằng phím Tab — bỏ dòng này thì người dùng bàn phím mất dấu con trỏ, và đó là lỗi accessibility nặng.

**Bảy biến thể `variant`.** Chúng khác nhau ở đúng một chuyện: mức độ "to tiếng" về mặt thị giác. `primary` là gradient màu nhấn cộng bóng đổ màu, dùng cho hành động chính của màn hình, và mỗi màn hình chỉ nên có một. `secondary` dùng class `glass` — một class tự viết trong `globals.css` ở Chương 25 — nghĩa là nền mờ có viền, đứng cạnh primary mà không cạnh tranh với nó. `outline` chỉ có viền, nền trong suốt. `ghost` không có cả viền, chỉ hiện nền khi rê chuột; dùng cho những nút phụ nằm dày trong thanh công cụ. `danger` và `success` mang nghĩa ngữ nghĩa chứ không phải thẩm mỹ: đỏ cho hành động xoá hoặc từ chối, xanh lá cho hành động xác nhận. `link` là nút trông như một đường link, dùng khi cần hành vi của `<button>` nhưng ngữ cảnh đòi hình dạng của link.

**Sáu cỡ `size`.** Bốn cỡ đầu là nút có chữ, tăng dần cả chiều cao (`h-9` tới `h-15`), padding ngang, cỡ chữ, và độ bo góc. Chú ý là bo góc tăng theo cỡ — `rounded-lg` cho `sm`, `rounded-2xl` cho `lg` và `xl` — vì một nút cao 60 pixel mà bo 8 pixel trông cứng. Hai cỡ cuối, `icon` và `icon-sm`, dành cho nút chỉ có một icon và không có chữ: chúng dùng `size-10` và `size-8`, tức đặt chiều rộng bằng chiều cao, cho ra một ô vuông. Không có padding ngang ở hai cỡ này vì không có chữ để chừa chỗ. Tên `'icon-sm'` phải viết trong dấu nháy vì có dấu gạch ngang, và dấu gạch ngang không hợp lệ trong tên thuộc tính JavaScript viết trần.

**`full: { true: 'w-full', false: '' }` — biến thể kiểu boolean.** Hai trục trên nhận chuỗi, trục này nhận `true` hoặc `false`. Cách viết vẫn là một object với hai khoá, chỉ khác là khoá mang tên `true` và `false`. Nhánh `false` cố tình để chuỗi rỗng chứ không bỏ đi, vì `cva` cần cả hai nhánh để `VariantProps` suy ra được type là `boolean | null | undefined`. Kết quả là bạn viết được `<Button full>Gửi</Button>` — cú pháp quen thuộc của một thuộc tính boolean trong JSX — và nút chiếm hết chiều ngang của khối cha, thường dùng ở form trên điện thoại.

**`defaultVariants`** ở dòng cuối chốt ba mặc định. Đây là một quyết định thiết kế chứ không phải kỹ thuật: mặc định là `primary` nghĩa là dự án chấp nhận rủi ro có hơi nhiều nút primary hơn cần thiết, đổi lại người viết code không phải gõ gì thêm cho trường hợp hay gặp nhất.

> **TỪ HỆ THỐNG THẬT.** `buttonVariants` nằm ở `src/components/ui/button.tsx` dòng 20 tới 63, và được export ở dòng 71 dưới dạng một giá trị riêng, tách khỏi component `Button`. Lý do của việc export riêng nằm ở `src/components/layout/site-header.tsx`: có những chỗ cần một thẻ `<Link>` trông giống nút, và bọc `<Link>` trong `<Button>` là HTML không hợp lệ — comment ở dòng 128 của file đó nói rõ vì sao. Xuất `buttonVariants` cho phép viết `<Link className={buttonVariants({ variant: 'ghost' })}>` mà không sinh ra một thẻ tương tác lồng trong một thẻ tương tác khác.

---

## 26.4 Vì sao base class viết thành mảng chuỗi

`cva` nhận cả một chuỗi dài lẫn một mảng chuỗi ở tham số thứ nhất; kết quả sinh ra giống hệt nhau vì thư viện nối mảng lại bằng dấu cách. Dự án chọn mảng, và lựa chọn đó có hai lý do thực dụng.

Lý do thứ nhất là đọc được. Bảy phần tử của mảng base là bảy nhóm quyết định, và tách dòng làm cho nhóm hiện ra bằng mắt. So sánh với bản viết liền: `'relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none transition-... active:scale-[0.975] disabled:pointer-events-none ...'`. Chuỗi đó dài hơn hai trăm ký tự, tràn ra ngoài màn hình, và muốn tìm xem nút có xử lý `disabled` chưa thì phải đọc quét ngang.

Lý do thứ hai là diff Git. Khi bạn thêm một class vào nhóm `focus-visible`, bản mảng cho ra một diff đúng một dòng: dòng đó đỏ, dòng mới xanh. Bản chuỗi liền cho ra một diff cũng một dòng, nhưng dòng đó dài hai trăm ký tự và người review phải tự đi tìm ký tự nào đổi. Trong một pull request có ba mươi file, khác biệt này quyết định việc review có phát hiện được lỗi hay không.

Hai class trong mảng base đáng dừng lại lâu hơn.

**`transition-[transform,background-color,border-color,box-shadow,color] duration-200`** liệt kê tường minh năm thuộc tính CSS được animate, thay vì viết `transition-all`. Cú pháp ngoặc vuông là *arbitrary value* của Tailwind, tức là "tôi tự viết giá trị, đừng tra bảng". Vì sao không dùng `transition-all` cho gọn: `all` nghĩa là trình duyệt phải theo dõi mọi thuộc tính có thể đổi, kể cả `height`, `width`, `top`, `left` — những thuộc tính khi đổi thì trình duyệt phải tính lại bố cục của cả trang. Khi một nút nằm trong danh sách bốn mươi phần tử, chi phí đó hiện ra thành khung hình giật lúc rê chuột. Năm thuộc tính được liệt kê ở đây đều thuộc nhóm chỉ cần vẽ lại chứ không cần tính lại bố cục, nên chúng chạy mượt kể cả trên điện thoại cũ. Cái giá là khi bạn thêm một hiệu ứng mới, ví dụ đổi `opacity` khi hover, bạn phải nhớ thêm `opacity` vào danh sách; quên thì hiệu ứng nhảy tức thì thay vì chuyển dần.

**`'[&_svg]:shrink-0'`** là một *arbitrary variant*: phần trong ngoặc vuông là một selector CSS, và `&` là chính phần tử đang được gán class. Đọc ra tiếng Việt: "mọi thẻ `svg` nằm bên trong nút này, ở bất kỳ độ sâu nào, nhận class `shrink-0`". Dấu gạch dưới thay cho dấu cách, vì class không chứa được dấu cách. Vì sao cần: icon trong dự án là các component của `lucide-react` render ra `<svg>`, và trong một `flex` container thì `<svg>` có thể bị co lại khi chữ dài. Kết quả là icon méo. `shrink-0` cấm co. Cùng pattern đó xuất hiện lại trong `size`: `[&_svg]:size-4` đặt icon 16 pixel cho nút nhỏ, `[&_svg]:size-5` đặt 20 pixel cho nút lớn — nghĩa là cỡ icon đi theo cỡ nút một cách tự động, và người gọi không phải nhớ.

> **DỪNG LẠI VÀ THỬ.** Mở `src/components/ui/button.tsx`, thêm một biến thể mới vào object `variant`, ngay dưới dòng `success`: `warning: 'bg-amber-500/90 text-white hover:bg-amber-500',`. Lưu file. Sang một file bất kỳ đang là Client Component, viết `<Button variant="warning">Cảnh báo</Button>` và mở trang trên trình duyệt. Nút phải ra màu hổ phách. Bây giờ đổi thành `<Button variant="warnign">` — cố tình gõ sai — và nhìn vào editor: TypeScript gạch đỏ ngay dòng đó, kèm danh sách tám giá trị hợp lệ. Không có dòng nào trong dự án khai danh sách đó bằng tay; `VariantProps` suy ra nó từ chính bảng bạn vừa sửa.

---

## 26.5 `cn()`: gộp class, và xử lý xung đột

Mọi component trong `src/components/ui/` đều gọi một hàm tên `cn`. Toàn bộ định nghĩa của nó chỉ có ba dòng:

```ts
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Gộp class Tailwind và xử lý xung đột.
 * `cn('p-2', condition && 'p-4')` -> `'p-4'` chứ không phải `'p-2 p-4'`.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

Ba dòng, hai thư viện, hai việc hoàn toàn khác nhau. Tách chúng ra thì mọi thứ sáng.

### Việc thứ nhất: `clsx` gộp điều kiện thành một chuỗi

`clsx` nhận vào bất cứ thứ gì và trả về một chuỗi class. Nó chấp nhận chuỗi, mảng lồng nhau, object, `false`, `null`, `undefined`, và bỏ qua mọi giá trị falsy. Nhờ vậy bạn viết được `cn('rounded-xl', isActive && 'bg-brand-500', className)` mà không cần một cái `if` nào, cũng không sợ chuỗi kết quả có chữ `false` lạc vào giữa.

Trong `primitives.tsx` bạn thấy đúng pattern đó ở `Card`:

```tsx
// src/components/ui/primitives.tsx
export function Card({
  className,
  glow = false,
  ...props
}: ComponentProps<'div'> & { glow?: boolean }) {
  return (
    <div
      className={cn(
        'glass relative overflow-hidden rounded-2xl',
        glow && 'border-glow',
        className,
      )}
      {...props}
    />
  )
}
```

Ba tham số truyền vào `cn`: một chuỗi luôn có, một biểu thức có thể là `'border-glow'` hoặc `false`, và `className` của người gọi có thể là `undefined`. `clsx` xử lý cả ba dạng và trả về một chuỗi hợp lệ.

### Việc thứ hai: `twMerge` xử lý xung đột — và đây mới là phần khó

Giả sử `clsx` đã trả về chuỗi `"p-2 p-4"`. Trong CSS thuần, chuyện gì xảy ra?

Câu trả lời làm nhiều người ngạc nhiên: **thứ tự các class trong thuộc tính `class` của HTML không quyết định gì cả.** Trình duyệt không đọc `class="p-2 p-4"` từ trái sang phải rồi lấy cái cuối. Nó tra trong file CSS xem `.p-2` và `.p-4` định nghĩa ở đâu, thấy hai selector có độ đặc hiệu bằng nhau, và áp dụng luật cuối cùng của CSS: cái nào **viết sau trong file CSS** thì thắng. Nếu Tailwind sinh `.p-2` sau `.p-4` trong stylesheet, thì `p-2` thắng, dù bạn viết nó trước trong HTML.

Hậu quả rất cụ thể. Component `Button` đặt sẵn `px-5` cho cỡ `md`. Bạn muốn một chỗ đặc biệt có padding rộng hơn nên viết `<Button className="px-10">`. Kết quả: chuỗi class chứa cả `px-5` lẫn `px-10`, và cái nào thắng phụ thuộc vào thứ tự trong file CSS mà bạn không kiểm soát được. Nút có thể vẫn giữ `px-5`, và bạn ngồi nhìn màn hình tự hỏi vì sao `className` của mình không có tác dụng.

`twMerge` giải bài này bằng cách hiểu ngữ nghĩa của Tailwind. Nó biết `p-2` và `p-4` cùng thuộc nhóm "padding tất cả các phía", biết `px-5` và `px-10` cùng nhóm "padding ngang", biết `bg-red-500` và `bg-blue-500` cùng nhóm "màu nền". Gặp hai class cùng nhóm, nó **giữ cái đứng sau và bỏ cái đứng trước**. Vậy `twMerge('p-2 p-4')` trả về `'p-4'`, đúng như comment trong `utils.ts` ghi.

Vì `className` của người gọi luôn được truyền vào `cn` ở vị trí **cuối cùng**, quy tắc "sau thắng trước" biến thành một hợp đồng dễ nhớ: *class người gọi truyền vào luôn đè được class mặc định của component*. Hai ví dụ có thật trong dự án: `<Button variant="primary" className="w-full" />` chiếm hết chiều ngang dù `buttonVariants` không sinh `w-full`, và một thẻ trong lưới viết `<ItemCard className="h-full" />` để mọi thẻ trong cùng hàng cao bằng nhau dù `ItemCard` không tự đặt chiều cao.

Bỏ `twMerge` đi thì cả hợp đồng đó sụp. Đây là lỗi phổ biến nhất của người mới dựng bộ component: viết `cn` chỉ bằng `clsx`, thấy nó chạy đúng trong ba trường hợp đầu (vì ba trường hợp đó không có class nào xung đột), rồi một tuần sau gặp một chỗ `className` truyền vào mà không có tác dụng, và ngồi tìm nguyên nhân ở chỗ hoàn toàn khác.

> **CHẾ ĐỘ HỎNG.** Triệu chứng: `<Button className="bg-red-500">Xoá</Button>` vẫn ra nút gradient tím. Không có thông báo lỗi nào, không có cảnh báo trong console, chỉ là màu sai. Sửa theo thứ tự. Một, mở DevTools, chọn phần tử nút, nhìn thuộc tính `class` trong tab Elements: nếu thấy cả `bg-gradient-to-r` lẫn `bg-red-500` cùng có mặt thì `twMerge` chưa chạy. Hai, mở `src/lib/utils.ts` kiểm tra `cn` có gọi `twMerge` không, hay ai đó đã rút gọn thành `return clsx(inputs)`. Ba, kiểm tra thứ tự tham số trong component: `cn(buttonVariants({...}), className)` là đúng, `cn(className, buttonVariants({...}))` là sai và cho hành vi ngược lại. Bốn, nếu class của bạn là arbitrary value dạng `bg-[#ff0000]` thì `twMerge` vẫn nhận ra nhóm, nhưng class tự viết như `glass` thì không — hai class tự viết xung đột nhau phải tự xử lý.

> **DỪNG LẠI VÀ THỬ.** Sửa tạm `src/lib/utils.ts` thành `export function cn(...inputs: ClassValue[]) { return clsx(inputs) }`. Lưu, rồi mở một trang có nút và viết `<Button className="bg-red-500 px-16">Thử</Button>`. Nút vẫn giữ gradient tím và padding cũ. Mở DevTools, xem thuộc tính `class`, đếm xem có bao nhiêu class cùng nhóm nền đang chen nhau. Rồi khôi phục lại `twMerge` và thử lại. Năm phút này dạy bạn một thứ mà đọc mười trang tài liệu không dạy được: vì sao một hàm ba dòng lại đáng có tên riêng.

---

## 26.6 Ba dòng cuối của `button.tsx`

Sau bốn mươi dòng khai báo bảng biến thể, component thật chỉ dài đúng ba dòng:

```tsx
// src/components/ui/button.tsx
export type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>

export function Button({ className, variant, size, full, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size, full }), className)} {...props} />
}

export { buttonVariants }
```

Dòng type là chỗ đáng đọc kỹ nhất. `ComponentProps<'button'>` là một type có sẵn của React, và nó cho bạn **toàn bộ** thuộc tính hợp lệ của thẻ `<button>` trong HTML, miễn phí và luôn đúng: `disabled`, `type`, `onClick`, `name`, `value`, `form`, `autoFocus`, mọi thuộc tính `aria-*`, mọi thuộc tính `data-*`, và cả `ref`. Bạn không phải liệt kê chúng, không phải cập nhật khi React thêm thuộc tính mới, và bạn không thể liệt kê thiếu.

Dấu `&` nối type đó với `VariantProps<typeof buttonVariants>` — ba prop `variant`, `size`, `full` sinh ra từ bảng ở mục 26.3. Kết quả là `ButtonProps` vừa có tất cả thuộc tính HTML thật, vừa có ba prop riêng của dự án, và cả hai nhóm đều được editor gợi ý khi bạn gõ.

Trong thân hàm, cú pháp `{ className, variant, size, full, ...props }` tách bốn prop mà `Button` tự xử lý ra khỏi phần còn lại. Bốn cái đó bị "tiêu thụ" tại chỗ: `variant`, `size`, `full` đi vào `buttonVariants`, còn `className` đi vào `cn` ở vị trí cuối. Tất cả những gì còn lại nằm trong `props` và được rải thẳng xuống thẻ `<button>` bằng `{...props}`. Nhờ vậy `<Button type="submit" disabled aria-label="Gửi tin">` hoạt động đúng như một `<button>` thường, không cần `Button` biết trước ba thuộc tính đó tồn tại.

Một điểm dễ vấp nếu bạn tra Google và gặp bài viết cũ: **React 19 không cần `forwardRef` nữa**. Trong React 18 trở về trước, muốn component của bạn nhận được `ref` — con trỏ tới phần tử DOM thật, dùng để gọi `.focus()` chẳng hạn — bạn phải bọc component trong `forwardRef(...)`, và mọi ví dụ về design system trên Internet đều làm vậy. Từ React 19, `ref` là một prop bình thường: nó nằm sẵn trong `ComponentProps<'button'>`, nó chảy qua `{...props}` như mọi prop khác, và `<Button ref={myRef}>` chạy đúng mà không cần thêm dòng nào. Dự án dùng React `19.2.8`, nên không có `forwardRef` ở bất kỳ file nào trong `src/components/ui/`. Nếu một trợ lý AI sinh ra code có `forwardRef`, đó là dấu hiệu nó đang trả lời theo tài liệu React 18.

---

## 26.7 `Button` là Server Component, và vì sao chuyện đó quan trọng

Nhìn lại toàn bộ `button.tsx`: không có `'use client'` ở dòng đầu, không có `useState`, không có `onClick` được định nghĩa bên trong. Comment đầu file nói thẳng điều này: *"Đây là Server Component: nó không có state, không có event handler. Chỉ khi nút cần `onClick` thì file gọi nó mới phải là Client Component."*

Cơ chế đằng sau: trong Next.js App Router, một file không có `'use client'` sẽ chạy trên server và **không gửi JavaScript của nó xuống trình duyệt**. `Button` render ra một thẻ `<button>` với một chuỗi class; chuỗi đó nằm sẵn trong HTML mà server trả về. Toàn bộ `buttonVariants`, toàn bộ `cva`, toàn bộ logic gộp class chạy một lần trên server rồi biến mất.

Chỗ hay bị hiểu ngược: nhiều người nghĩ rằng vì `Button` là Server Component nên không thể bấm được. Sai. Thẻ `<button>` luôn bấm được — nó là HTML. Chuyện cần Client Component chỉ phát sinh khi bạn muốn gắn một hàm JavaScript vào sự kiện bấm. Và khi đó, file cần `'use client'` là **file gọi** `Button`, không phải `button.tsx`. Ví dụ: `src/components/item/item-filters.tsx` có `'use client'` ở dòng đầu vì nó dùng `useState` và `onChange`; nó import `Input` và `Select` từ `src/components/ui/field.tsx`, và `field.tsx` vẫn không có `'use client'`.

Quy tắc thực dụng rút ra: đặt `'use client'` ở càng gần lá càng tốt, và tuyệt đối không đặt nó vào file trong `src/components/ui/`. Comment đầu `primitives.tsx` nhắc lại đúng luật đó: *"Tất cả đều là Server Component. Không có `'use client'` ở đầu file, nghĩa là chúng không gửi một byte JavaScript nào xuống trình duyệt."*

> **CHẾ ĐỘ HỎNG.** Có một cách làm hỏng chuyện này mà không ai cảnh báo bạn. Nếu ai đó thêm `'use client'` vào `src/components/ui/button.tsx` — thường là để "cho chắc" sau khi gặp một lỗi không liên quan — thì mọi component import `Button` cũng bị kéo sang phía client, kể cả những trang tĩnh không có tương tác nào. Triệu chứng không phải là lỗi mà là bundle phình ra và trang chậm dần. Cách phát hiện: chạy `npm run build` rồi đọc bảng kích thước Next.js in ra; cột "First Load JS" của các trang tĩnh tăng đột ngột là dấu hiệu. Cách sửa theo thứ tự: một, grep `"use client"` trong `src/components/ui/` — kết quả đúng phải là rỗng; hai, nếu một primitive thật sự cần state, tách riêng phần cần state thành file mới thay vì đánh dấu cả file dùng chung.

---

## 26.8 `primitives.tsx`: `Card` và lối composition

File `src/components/ui/primitives.tsx` chứa những khối dựng hình ngắn. Comment đầu file giải thích cả lý do gom lại lẫn điều kiện tách ra:

```tsx
// src/components/ui/primitives.tsx
/**
 * src/components/ui/primitives.tsx — những khối dựng hình cơ bản.
 *
 * Gom vào một file vì chúng ngắn và luôn được dùng cùng nhau. Khi một trong
 * số này dài quá năm mươi dòng, tách nó ra file riêng.
 *
 * Tất cả đều là Server Component. Không có `'use client'` ở đầu file, nghĩa là
 * chúng không gửi một byte JavaScript nào xuống trình duyệt.
 */
```

`Card` là primitive đầu tiên, và nó minh hoạ một quyết định thiết kế lặp lại khắp file: **composition thay vì một component nhận mười props**.

Cách làm ngược lại — và cách mà người mới thường chọn — là viết một `Card` nhận đủ mọi thứ: `title`, `description`, `icon`, `footer`, `headerAction`, `padding`, `bordered`, `showDivider`. Kiểu đó dễ dùng trong ba tuần đầu và không dùng được từ tuần thứ tư, khi có một chỗ cần tiêu đề nằm bên phải icon thay vì bên trái. Bạn thêm prop `titlePosition`. Rồi có chỗ cần hai nút ở footer thay vì một. Bạn đổi `footer` thành `ReactNode`. Sau sáu tháng, `Card` có mười bảy prop và không ai đọc nổi.

Lối composition chia `Card` thành sáu component nhỏ, mỗi cái chỉ biết một việc:

```tsx
// src/components/ui/primitives.tsx
export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1.5 p-5 sm:p-6', className)} {...props} />
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return <h3 className={cn('text-lg font-semibold tracking-tight', className)} {...props} />
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-sm text-[var(--fg-muted)]', className)} {...props} />
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5 pt-0 sm:p-6 sm:pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex items-center gap-3 border-t border-[var(--border)] p-5 sm:p-6', className)}
      {...props}
    />
  )
}
```

Năm hàm này giống nhau tới mức gần như là một khuôn: nhận `className` và phần còn lại, gọi `cn` với một chuỗi mặc định cộng `className`, rồi rải `{...props}` xuống thẻ. Khác biệt duy nhất là thẻ HTML và chuỗi class. Sự lặp lại đó không phải là thiếu sót — nó là dấu hiệu bạn đã tìm ra đúng mức trừu tượng: mỗi component đủ nhỏ để đọc trong ba giây, và người dùng ghép chúng theo bất kỳ thứ tự nào mà không cần xin thêm prop.

Prop riêng duy nhất của `Card` là `glow`, một boolean bật class `border-glow` — hiệu ứng viền phát sáng khi rê chuột, định nghĩa trong `globals.css` ở Chương 25. Vì sao nó là prop chứ không phải để người gọi tự truyền `className="border-glow"`: vì `glow` là một quyết định thị giác có tên trong design system, còn `border-glow` là chi tiết cài đặt. Đặt tên cho quyết định làm cho code gọi nó đọc được, và cho phép sau này đổi cách cài đặt mà không sửa chỗ gọi.

---

## 26.9 `Badge` và `Skeleton`

`Badge` là nhãn nhỏ hình viên thuốc, dùng để hiển thị vai trò người dùng, trạng thái món đồ, hay số lượng. Nó cũng dùng `cva`, với hai trục: `tone` và `size`.

```tsx
// src/components/ui/primitives.tsx
const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full font-medium ring-1 ring-inset whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'bg-[var(--card-hover)] text-[var(--fg-muted)] ring-[var(--border-strong)]',
        brand: 'bg-brand-500/15 text-brand-300 ring-brand-500/30',
        aqua: 'bg-aqua-500/15 text-aqua-300 ring-aqua-500/30',
        success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
        warning: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
        danger: 'bg-red-500/15 text-red-300 ring-red-500/30',
      },
      size: {
        sm: 'px-2 py-0.5 text-[11px] [&_svg]:size-3',
        md: 'px-2.5 py-1 text-xs [&_svg]:size-3.5',
        lg: 'px-3 py-1.5 text-sm [&_svg]:size-4',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'md' },
  },
)

export function Badge({
  className,
  tone,
  size,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone, size }), className)} {...props} />
}
```

Mỗi `tone` gồm ba class cùng một họ màu: nền ở độ mờ 15%, chữ ở sắc độ 300, và viền `ring` ở độ mờ 30%. Công thức lặp lại đúng như vậy cho cả sáu tone, và sự lặp lại đó là cố tình. Nó nối trực tiếp với cái bẫy đã gặp ở Chương 25: **class Tailwind phải được viết đủ chuỗi trong mã nguồn**. Bạn không được rút gọn sáu dòng trên thành một hàm sinh chuỗi kiểu `` `bg-${tone}-500/15 text-${tone}-300` ``, vì Tailwind tìm class bằng cách quét văn bản của file. Chuỗi `bg-brand-500/15` phải tồn tại nguyên vẹn ở đâu đó trong mã nguồn thì Tailwind mới sinh ra luật CSS tương ứng. Ghép chuỗi lúc chạy thì Tailwind không thấy gì, và badge hiện ra không có màu.

`Skeleton` thì ngược lại về độ phức tạp — đúng một dòng thân hàm:

```tsx
// src/components/ui/primitives.tsx
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('skeleton rounded-lg', className)} {...props} />
}
```

Một component một dòng nghe như thừa. Nó không thừa, vì hai lý do. Thứ nhất, `skeleton` là một class tự viết trong `globals.css` — nó chứa animation quét sáng — và tên class đó là chi tiết cài đặt. Khi mọi chỗ đều gọi `<Skeleton />`, đổi cách làm hiệu ứng chờ là sửa một dòng. Thứ hai, nó đặt sẵn `rounded-lg`, nghĩa là khung chờ nào cũng bo góc giống nhau mà không ai phải nhớ.

Chỗ dùng rõ nhất là `src/app/loading.tsx`, khung chờ mặc định cho mọi trang:

```tsx
// src/app/loading.tsx
import { Container, Skeleton } from '@/components/ui/primitives'

export default function Loading() {
  return (
    <Container size="wide" className="py-12 sm:py-16">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-full max-w-2xl" />
        <Skeleton className="h-4 w-4/5 max-w-xl" />
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="glass overflow-hidden rounded-2xl">
            <Skeleton className="aspect-[4/3] rounded-none" />
            <div className="space-y-3 p-4">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </Container>
  )
}
```

Chú ý cách `className` được dùng ở đây: mỗi `<Skeleton>` nhận một cặp chiều cao và chiều rộng khác nhau để mô phỏng đúng hình dạng của nội dung thật — một dòng `h-3 w-24` cho nhãn nhỏ, một dòng `h-9 w-2/3` cho tiêu đề lớn, bốn dòng trong thẻ cho badge và ba dòng chữ. Dòng `<Skeleton className="aspect-[4/3] rounded-none" />` đè `rounded-lg` mặc định thành không bo góc, vì khung ảnh nằm sát mép thẻ. Đó chính là hợp đồng "class người gọi đè được class mặc định" ở mục 26.5, đang chạy thật.

---

## 26.10 `Avatar`: khi kích thước phải đi qua `style` chứ không qua class

`Avatar` hiển thị ảnh đại diện, và khi không có ảnh thì hiển thị chữ cái đầu của tên trên nền gradient.

```tsx
// src/components/ui/primitives.tsx
export function Avatar({
  name,
  src,
  size = 40,
  className,
}: {
  name?: string | null
  src?: string | null
  size?: number
  className?: string
}) {
  const letters = (name ?? '?')
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
  const initials =
    letters.length >= 2
      ? `${letters[0]}${letters[letters.length - 1]}`.toUpperCase()
      : (letters[0] ?? '?').toUpperCase()

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        'from-brand-600 to-aqua-500 bg-gradient-to-br font-semibold text-white',
        'ring-1 ring-[var(--border-strong)]',
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ?? ''} className="size-full object-cover" loading="lazy" />
      ) : (
        initials
      )}
    </span>
  )
}
```

**Đoạn tính `initials`** chạy qua bốn bước. `(name ?? '?')` thay tên rỗng bằng dấu hỏi, để những bước sau không phải kiểm tra `null`. `.trim().split(/\s+/)` tách tên thành các phần theo khoảng trắng, và biểu thức chính quy `\s+` gộp nhiều khoảng trắng liên tiếp thành một dấu tách — cần thiết vì tên do người dùng gõ hay có hai dấu cách lọt vào giữa. `.map((part) => part[0])` lấy chữ cái đầu của từng phần. `.filter(Boolean)` bỏ những giá trị `undefined` sinh ra khi một phần rỗng.

Sau đó là quy tắc chọn: từ hai chữ trở lên thì lấy **chữ đầu và chữ cuối**, dưới hai thì lấy chữ duy nhất. Với tên Việt Nam, luật này cho kết quả đúng với thói quen gọi tên: "Trần Minh Đức" thành `TĐ`, không phải `TM`. Người Việt gọi nhau bằng tên chứ không bằng họ, nên bỏ chữ đệm là lựa chọn đúng ngữ cảnh — và đây là ví dụ của việc một quyết định kỹ thuật nhỏ phải bám theo văn hoá của người dùng.

**Vì sao kích thước đi qua `style` chứ không qua class Tailwind.** `size` là một con số nhận lúc chạy, có thể là `36` ở nút mở menu, `40` ở đầu dropdown, và một giá trị khác ở trang cá nhân. Nếu viết `` className={`size-[${size}px]`} `` thì Tailwind lại rơi vào đúng cái bẫy ở mục 26.9: nó quét mã nguồn và không thấy chuỗi `size-[36px]` ở đâu cả, nên không sinh ra luật CSS, nên avatar không có kích thước. Thuộc tính `style` của React thì đi thẳng vào thuộc tính `style` của phần tử DOM, không qua bước dựng CSS nào, nên nó nhận được giá trị tuỳ ý. Quy tắc rút ra: **giá trị biết trước lúc viết code thì dùng class; giá trị chỉ biết lúc chạy thì dùng `style`.** Dòng `fontSize: size * 0.38` là hệ quả tự nhiên của cùng quy tắc — cỡ chữ tỉ lệ với đường kính, tính bằng một phép nhân, không có class nào biểu diễn được.

**Dòng `eslint-disable`** ngay trên thẻ `<img>` tắt luật `@next/next/no-img-element`. Luật đó tồn tại vì Next.js muốn bạn dùng `next/image`, thứ tự động resize, đổi định dạng, và chèn kích thước để trang không nhảy. Với avatar thì cái giá không đáng: ảnh chỉ 36 tới 40 pixel, và `src` đến từ Google OAuth — một domain bên ngoài mà nếu muốn `next/image` xử lý thì phải khai vào `next.config`. Dòng `eslint-disable-next-line` là cách nói rõ "tôi biết luật này, tôi cố tình bỏ qua ở đúng dòng này", khác hẳn với việc tắt luật cho cả file hoặc cả dự án.

> **TỪ HỆ THỐNG THẬT.** `Avatar` và `Badge` gặp nhau ở `src/components/layout/user-menu.tsx`. Dòng 31 dùng `<Avatar name={user.name} src={user.image} size={36} />` làm nút mở menu; dòng 42 dùng lại đúng component đó với `size={40}` bên trong menu đã mở. Dòng 50 hiển thị vai trò bằng `<Badge tone={isStaff ? 'brand' : 'neutral'} size="sm">` — giá trị `tone` được chọn bằng một biểu thức ba ngôi, nhưng cả hai nhánh đều là chuỗi viết đủ, nên Tailwind vẫn thấy được cả `brand` lẫn `neutral` khi quét file.

---

## 26.11 `EmptyState`: trạng thái rỗng là một màn hình thật

Danh sách rỗng là màn hình bị bỏ quên nhiều nhất. Người viết code test với dữ liệu seed đầy đủ, thấy mọi thứ đẹp, rồi người dùng thật mở bộ lọc hẹp và nhận về một khoảng trắng không giải thích gì.

`EmptyState` biến khoảng trắng đó thành một màn hình có nội dung:

```tsx
// src/components/ui/primitives.tsx
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed',
        'border-[var(--border-strong)] px-6 py-16 text-center',
        className,
      )}
    >
      {icon && (
        <div className="text-brand-400/70 flex size-14 items-center justify-center rounded-2xl bg-[var(--card-hover)] [&_svg]:size-7">
          {icon}
        </div>
      )}
      <div className="space-y-1.5">
        <p className="font-semibold">{title}</p>
        {description && (
          <p className="mx-auto max-w-md text-sm text-[var(--fg-muted)]">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}
```

Bốn prop nội dung, ba trong số đó có kiểu `ReactNode` — kiểu chỉ bất cứ thứ gì React render được: một chuỗi, một phần tử JSX, một mảng, hoặc `null`. Chọn `ReactNode` thay vì `string` cho `icon` và `action` là quyết định có chủ đích: người gọi truyền vào cả một component icon hoặc cả một cụm gồm hai nút, và `EmptyState` không cần biết gì về chúng. `title` giữ kiểu `string` vì nó bắt buộc và luôn là một dòng chữ; ép kiểu hẹp ở đây chặn được việc ai đó nhét cả một khối JSX vào chỗ đáng lẽ là tiêu đề.

Ba nhánh điều kiện trong JSX — `{icon && ...}`, `{description && ...}` — làm cho những phần không được truyền biến mất hoàn toàn khỏi DOM, thay vì để lại một `<div>` rỗng chiếm khoảng trống. Còn `{action}` không cần bọc điều kiện, vì `undefined` render ra không có gì.

Chỗ dùng thật nằm ở `src/components/item/item-feed.tsx`, khi bộ lọc không khớp món nào:

```tsx
// src/components/item/item-feed.tsx
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<PackageSearch />}
        title="Không có tin nào khớp bộ lọc"
        description="Thử bỏ bớt điều kiện lọc, hoặc tìm bằng một từ khoá ngắn hơn. Ví dụ tìm 'bình' thay vì 'bình giữ nhiệt Lock&Lock màu xanh'."
        className="mt-8"
      />
    )
  }
```

Đọc câu `description` và chú ý nó không nói "Không tìm thấy kết quả". Nó nói cho người dùng **việc tiếp theo phải làm**, kèm một ví dụ cụ thể lấy từ chính miền dữ liệu của LostLink. Một trạng thái rỗng tốt trả lời ba câu hỏi: chuyện gì đã xảy ra, vì sao, và bây giờ tôi bấm gì. Prop `action` tồn tại để trả lời câu thứ ba bằng một cái nút khi cần.

---

## 26.12 `Container`, `SectionHeading`, `Divider`, `LiveDot`

Bốn primitive còn lại của file, mỗi cái một việc.

`Container` giữ nội dung không tràn quá rộng trên màn hình lớn và có lề an toàn trên điện thoại. Nó có bốn cỡ, và cách khai bốn cỡ này khác `cva`:

```tsx
// src/components/ui/primitives.tsx
export function Container({
  className,
  size = 'default',
  ...props
}: ComponentProps<'div'> & { size?: 'narrow' | 'default' | 'wide' | 'full' }) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        size === 'narrow' && 'max-w-3xl',
        size === 'default' && 'max-w-6xl',
        size === 'wide' && 'max-w-[88rem]',
        size === 'full' && 'max-w-none',
        className,
      )}
      {...props}
    />
  )
}
```

Bốn dòng so sánh liên tiếp làm đúng việc mà `cva` làm, chỉ khác cú pháp. Với một trục duy nhất và bốn giá trị, cách này ngắn hơn và không cần import thêm gì. Quy tắc thực dụng của dự án: từ hai trục trở lên thì dùng `cva`, một trục thì viết thẳng. Lề ngang `px-4 sm:px-6 lg:px-8` tăng dần theo bề rộng màn hình, nên trên điện thoại nội dung không dính mép còn trên desktop nó có chỗ thở.

`SectionHeading` là cụm tiêu đề dùng lại ở mọi mục của landing page: một dòng chữ nhỏ in hoa dãn chữ ở trên (`eyebrow`), một tiêu đề lớn, một đoạn mô tả, và một trục căn lề trái hoặc giữa. `title` và `description` nhận `ReactNode` chứ không phải `string`, vì tiêu đề trên landing thường có một cụm được tô gradient, và cụm đó là một thẻ `<span>` chứ không phải chữ thường.

`Divider` là ví dụ ngắn nhất trong file về việc **hai nhánh return đơn giản hơn một nhánh có điều kiện**:

```tsx
// src/components/ui/primitives.tsx
/** Đường kẻ ngang có chữ ở giữa. */
export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn('border-[var(--border)]', className)} />
  return (
    <div className={cn('flex items-center gap-4', className)}>
      <div className="h-px flex-1 bg-[var(--border)]" />
      <span className="text-xs tracking-wide text-[var(--fg-subtle)] uppercase">{label}</span>
      <div className="h-px flex-1 bg-[var(--border)]" />
    </div>
  )
}
```

Không có `label` thì kết quả là một thẻ `<hr>` thật — thẻ HTML mang sẵn ngữ nghĩa "chuyển chủ đề", và screen reader biết cách thông báo nó. Có `label` thì cấu trúc hoàn toàn khác: một `flex` ba phần, hai đường kẻ co giãn ở hai bên và chữ ở giữa. Ép hai hình dạng đó vào một khối JSX bằng toán tử ba ngôi lồng nhau sẽ cho ra thứ khó đọc hơn nhiều. Một `return` sớm ở dòng đầu là cách gọn nhất.

`LiveDot` là chấm nhấp nháy báo "đang hoạt động", dùng ở nơi hiển thị số liệu realtime. Comment trong code nói thẳng bẫy mà nó tránh:

```tsx
// src/components/ui/primitives.tsx
/**
 * Chấm tròn nhấp nháy báo "đang hoạt động".
 *
 * Chú ý: class Tailwind phải viết đầy đủ, không ghép chuỗi. Tailwind quét mã
 * nguồn bằng cách tìm chuỗi ký tự, nên `` `bg-${tone}-500` `` sẽ không được
 * sinh ra và chấm sẽ không có màu.
 */
const DOT_TONES = {
  emerald: ['bg-emerald-400', 'bg-emerald-500'],
  brand: ['bg-brand-400', 'bg-brand-500'],
  amber: ['bg-amber-400', 'bg-amber-500'],
  red: ['bg-red-400', 'bg-red-500'],
} as const

export function LiveDot({
  className,
  tone = 'emerald',
}: {
  className?: string
  tone?: keyof typeof DOT_TONES
}) {
  const [ping, solid] = DOT_TONES[tone]
  return (
    <span className={cn('relative flex size-2', className)}>
      <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', ping)} />
      <span className={cn('relative inline-flex size-2 rounded-full', solid)} />
    </span>
  )
}
```

Bảng `DOT_TONES` viết đủ tám chuỗi class, và `as const` ở cuối làm hai việc: nó khoá object lại thành chỉ đọc, và nó cho phép `keyof typeof DOT_TONES` sinh ra type `'emerald' | 'brand' | 'amber' | 'red'`. Đây là cách khai type từ dữ liệu — cùng tinh thần với `VariantProps` ở mục 26.2, chỉ khác là không cần thư viện. Chương 25 đã nói kỹ về vì sao Tailwind không thấy class ghép chuỗi; ở đây chỉ cần nhớ rằng mọi bảng tra màu trong dự án đều phải viết đủ chuỗi như vậy.

---

## 26.13 `field.tsx`: ba luật accessibility, ép ngay ở component

Đây là file quan trọng nhất chương, và lý do nằm ngay ở comment đầu file:

```tsx
// src/components/ui/field.tsx
/**
 * src/components/ui/field.tsx — ô nhập liệu và nhãn.
 *
 * Ba luật đi kèm mọi ô nhập trong dự án này, và chúng được ép ngay ở component
 * chứ không để người dùng component tự nhớ:
 *
 *   1. Mọi ô đều có `<label>` gắn với nó qua `htmlFor`/`id`. Không có nhãn thì
 *      trình đọc màn hình chỉ đọc được "ô nhập, trống".
 *   2. Lỗi được nối vào ô bằng `aria-describedby`, và ô được đánh dấu
 *      `aria-invalid`. Nhờ vậy người dùng bàn phím nghe được lỗi ngay.
 *   3. Ô bắt buộc hiện dấu sao **và** thuộc tính `required`, không chỉ hiện
 *      dấu sao cho đẹp.
 */
```

Cụm từ đáng chú ý là *"chứ không để người dùng component tự nhớ"*. Ba luật này không mới; chúng nằm trong tiêu chuẩn WCAG và trong mọi bài viết về form accessibility. Vấn đề là chúng đòi kỷ luật ở mỗi lần viết form, mà form trong LostLink có hàng chục ô. Chuyển chúng vào component là cách duy nhất khiến chúng đúng ở mọi ô mà không cần ai nhớ gì.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng bạn phải điền một tờ khai mà mắt bị bịt lại, và có một người ngồi cạnh đọc to từng ô cho bạn nghe. Nếu tờ khai được in cẩn thận, người đó đọc: "ô Họ và tên, bắt buộc, đang trống". Bạn biết phải viết gì. Nhưng nếu người thiết kế tờ khai chỉ vẽ một cái khung và ghi chữ mờ *bên trong* khung, thì khi bạn bắt đầu viết, chữ mờ đó biến mất và người đọc chỉ còn nói được: "một cái ô, đang có chữ". Bạn không còn cách nào biết ô đó hỏi gì. Nhãn nằm ngoài ô là dòng chữ in cẩn thận. Chữ mờ trong ô — cái mà lập trình viên gọi là placeholder — không thay thế được nó, và đó là lỗi phổ biến nhất trên các form đẹp.

**Luật 1: `<label htmlFor>` gắn với `id` của ô.** Trong HTML, thuộc tính `for` của thẻ `<label>` chứa `id` của ô mà nhãn đó mô tả; trong JSX nó viết là `htmlFor` vì `for` là từ khoá JavaScript. Khi hai giá trị khớp nhau, trình duyệt tạo một liên kết thật: bấm vào nhãn thì con trỏ nhảy vào ô, và screen reader đọc nhãn mỗi khi ô nhận focus. Không có liên kết đó, screen reader chỉ còn thông báo được loại phần tử và trạng thái của nó.

Placeholder không thay được label vì ba lý do độc lập: nó biến mất ngay khi người dùng gõ ký tự đầu tiên, nó có độ tương phản màu thấp nên người mắt kém đọc không ra, và phần lớn screen reader hoặc bỏ qua nó hoặc đọc nó lẫn với nội dung ô. Trong `field.tsx`, `Label` là một component riêng và `Field` luôn render nó — không có đường nào tạo ra một ô không nhãn.

**Luật 2: `aria-describedby` và `aria-invalid`.** Nhãn trả lời "ô này hỏi gì". Hai thuộc tính này trả lời "ô này có thêm chú thích gì" và "ô này có đang sai không". `aria-describedby` nhận vào một hoặc nhiều `id`, cách nhau bằng dấu cách, và screen reader sẽ đọc nội dung của những phần tử mang các `id` đó sau khi đọc nhãn. Dòng tính giá trị đó nằm ở dòng 115 tới 117 của file:

```tsx
// src/components/ui/field.tsx
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')
```

Ba bước, mỗi bước một mục đích. Mảng hai phần tử chứa `id` của hint và `id` của lỗi, nhưng mỗi phần tử chỉ có giá trị khi thứ tương ứng thật sự tồn tại; không có hint thì phần tử đầu là `null`. `.filter(Boolean)` loại các `null` đó ra. `.join(' ')` nối phần còn lại bằng dấu cách — đúng định dạng mà `aria-describedby` yêu cầu.

Bước thứ tư nằm ở chỗ dùng, dòng 127: `'aria-describedby': describedBy || undefined`. Khi cả hint lẫn error đều vắng, `describedBy` là chuỗi rỗng. Truyền chuỗi rỗng vào JSX thì React vẫn sinh ra `aria-describedby=""` trong HTML, và một thuộc tính ARIA rỗng làm một số screen reader bối rối — nó tuyên bố "có mô tả" rồi trỏ tới không đâu cả. Toán tử `||` đổi chuỗi rỗng thành `undefined`, và React bỏ hẳn thuộc tính khi giá trị là `undefined`. Một ký tự `|` nhân đôi, và nó là khác biệt giữa HTML đúng và HTML gần đúng.

`aria-invalid` thì đơn giản hơn: `Boolean(error)`. Nó nói cho phần mềm hỗ trợ biết ô này đang chứa giá trị không hợp lệ, độc lập với chuyện màu viền đỏ mà mắt nhìn thấy.

**Luật 3: dấu sao và thuộc tính `required` phải đi cùng nhau.**

```tsx
// src/components/ui/field.tsx
export function Label({
  className,
  required,
  children,
  ...props
}: ComponentProps<'label'> & { required?: boolean }) {
  return (
    <label className={cn('flex items-center gap-1 text-sm font-medium', className)} {...props}>
      {children}
      {required && (
        <span className="text-red-400" aria-hidden>
          *
        </span>
      )}
    </label>
  )
}
```

Dấu sao đỏ có `aria-hidden`, nghĩa là screen reader bỏ qua nó hoàn toàn. Nghe ngược đời — chẳng phải người khiếm thị cũng cần biết ô nào bắt buộc sao? Có, nhưng họ nhận thông tin đó từ thuộc tính `required` của chính ô nhập, thứ mà `Field` truyền xuống ở mục sau. Dấu sao là **cách biểu đạt dành cho mắt** của cùng một sự thật. Nếu không đặt `aria-hidden`, screen reader sẽ đọc "Họ và tên sao, bắt buộc" — một chữ "sao" thừa và gây rối. Nguyên tắc chung: mọi thứ chỉ tồn tại để nhìn thì phải ẩn khỏi phần mềm đọc, và mọi sự thật phải được mô tả đúng một lần cho mỗi giác quan.

**Bổ sung: `role="alert"` ở thẻ lỗi.** Thẻ `<p>` chứa thông báo lỗi mang `role="alert"`. Thuộc tính này nói với trình duyệt: khi phần tử này xuất hiện hoặc đổi nội dung, hãy đọc nó ngay lập tức, cắt ngang những gì đang đọc dở. Không có nó, người dùng gửi form, form bị chặn vì lỗi, và họ không biết chuyện gì xảy ra cho tới khi tự Tab qua từng ô để dò. Với `role="alert"`, thông báo được đọc ngay khi nó hiện ra.

---

## 26.14 `fieldBase` và ba ô nhập

Ba ô nhập của dự án — `Input`, `Textarea`, `Select` — chia chung một mảng class:

```tsx
// src/components/ui/field.tsx
const fieldBase = [
  'w-full rounded-xl px-4 text-[15px]',
  'bg-[var(--bg-sunken)]/60 text-[var(--fg)]',
  'border border-[var(--border-strong)]',
  'placeholder:text-[var(--fg-subtle)]',
  'transition-[border-color,box-shadow,background-color] duration-200',
  'hover:border-[var(--fg-subtle)]',
  'focus:border-brand-500 focus:bg-[var(--bg-sunken)] focus:outline-none',
  'focus:ring-4 focus:ring-brand-500/15',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15',
]

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(fieldBase, 'h-12', className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(fieldBase, 'min-h-28 resize-y py-3 leading-relaxed', className)} {...props} />
}
```

Ba ô dùng chung mười nhóm class và chỉ khác nhau ở phần cuối: `Input` cao cố định `h-12`, `Textarea` cao tối thiểu `min-h-28` và cho người dùng kéo giãn theo chiều dọc bằng `resize-y`. Cách truyền `fieldBase` — một mảng — thẳng vào `cn` hoạt động được vì `clsx` nhận mảng lồng nhau như đã nói ở mục 26.5.

Dòng đáng nói nhất là dòng cuối của mảng: `'aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15'`. Cú pháp `aria-[...]` là một variant của Tailwind nhắm vào thuộc tính ARIA: class chỉ có tác dụng khi phần tử đang mang `aria-invalid="true"`. Hệ quả rất gọn: bạn không cần truyền thêm một prop `hasError` nào để làm viền đỏ. Chỉ cần `aria-invalid` đúng — thứ mà `Field` đã tính sẵn — thì cả hai kênh cùng chạy: screen reader đọc "không hợp lệ", và mắt thấy viền đỏ. **Trạng thái sai được mô tả đúng một lần, cho cả máy lẫn mắt.** Nếu ai đó quên `aria-invalid`, cả hai kênh cùng hỏng, và cái hỏng thị giác giúp phát hiện cái hỏng vô hình.

`Select` phức tạp hơn hai ô kia vì mũi tên mặc định của trình duyệt không thể tạo kiểu được:

```tsx
// src/components/ui/field.tsx
export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select
        className={cn(
          fieldBase,
          'h-12 appearance-none pr-11',
          // Trên iOS, select không kế thừa màu nền nên phải ép màu chữ của option.
          '[&>option]:bg-[var(--bg-elevated)] [&>option]:text-[var(--fg)]',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-[var(--fg-subtle)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M5 7.5 10 12.5 15 7.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
```

`appearance-none` xoá giao diện mặc định của hệ điều hành, kể cả mũi tên. Mũi tên được vẽ lại bằng một `<svg>` ba đoạn thẳng, đặt tuyệt đối ở bên phải, và mang hai thuộc tính bắt buộc: `aria-hidden` để screen reader bỏ qua nó (bản thân `<select>` đã tự thông báo là ô chọn), và `pointer-events-none` để chuột đi xuyên qua nó xuống `<select>` bên dưới — thiếu dòng này thì bấm đúng chỗ mũi tên sẽ không mở được danh sách. `pr-11` chừa chỗ cho mũi tên khỏi đè lên chữ.

Comment ở giữa khối giải thích một chi tiết chỉ hiện ra khi thử trên máy thật: `[&>option]:bg-[var(--bg-elevated)] [&>option]:text-[var(--fg)]`. Trên iOS, các thẻ `<option>` được hệ điều hành vẽ trong một bộ chọn riêng và không kế thừa màu từ `<select>`, nên ở dark mode chúng ra chữ đen trên nền đen. Ép màu cho từng `option` bằng arbitrary variant `[&>option]` là cách sửa. Đây là loại chi tiết không có trong tài liệu và chỉ tìm ra bằng cách mở trang trên một chiếc iPhone thật.

> **TỪ HỆ THỐNG THẬT.** `Input` và `Select` được dùng ngoài `Field` ở `src/components/item/item-filters.tsx`. Dòng 75 tới 82 là ô tìm kiếm: một `<Input type="search">` có `className="pr-11 pl-12"` chừa chỗ cho icon kính lúp bên trái và spinner bên phải, cộng `aria-label="Tìm kiếm đồ thất lạc"` thay cho nhãn nhìn thấy được — hợp lệ vì đây là ô tìm kiếm có icon rõ nghĩa. Bốn `<Select>` ở dòng 156 tới 198 nằm trong thẻ `<label>` bọc ngoài, một cách khác để nối nhãn với ô mà không cần `id`. Cả hai kiểu đều đúng; `Field` được dùng khi ô cần thêm hint và lỗi.

---

## 26.15 `<Field>` và render prop: vì sao `children` là một hàm

Đây là chỗ lạ nhất trong cả bộ component, và cũng là chỗ đáng học nhất.

```tsx
// src/components/ui/field.tsx
export function Field({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  className?: string
  children: (props: {
    id: string
    'aria-invalid': boolean
    'aria-describedby': string | undefined
    required?: boolean
  }) => ReactNode
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
        required,
      })}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-[var(--fg-subtle)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-xs text-red-400">
          {/* … icon cảnh báo … */}
          {error}
        </p>
      )}
    </div>
  )
}
```

Chú ý type của `children`: nó không phải `ReactNode` như mọi component khác, mà là **một hàm** nhận vào một object bốn thuộc tính và trả về `ReactNode`. Trong thân component, `children` không được đặt vào JSX như một giá trị mà được **gọi** như một hàm, với đúng bốn thuộc tính đã tính sẵn. Cách này gọi là *render prop*.

Vì sao chọn nó thì phải so với hai lựa chọn kia.

**Cách (a): `Field` tự render ô nhập.** Bạn viết `<Field id="title" label="Tên đồ" type="text" />` và `Field` tự dựng một `<input>` bên trong. Nghe gọn nhất, và hỏng nhanh nhất. Vì có chỗ cần `<textarea>` nên phải thêm prop `as="textarea"`. Có chỗ cần `<select>` nên phải thêm prop `options`. Có chỗ cần icon đồng hồ nằm bên trong ô — đúng như ô ngày giờ trong `report-form.tsx` — nên phải thêm prop `leadingIcon`. Sau mười lần như vậy, `Field` có hai mươi prop và một nửa số đó chỉ dùng ở một chỗ duy nhất.

**Cách (b): `Field` bọc children thường.** Bạn viết `<Field id="title" label="Tên đồ"><Input name="title" /></Field>`. Linh hoạt, quen thuộc, và có đúng một lỗ hổng chí mạng: `Field` không có cách nào truyền `id` và các thuộc tính ARIA xuống cái `<Input>` đó. Người viết form phải tự nhớ gõ `<Input id="title" aria-describedby="title-error" aria-invalid={...} />`. Quên một cái thì nhãn không còn gắn với ô, hoặc lỗi không còn được đọc, và **không có gì báo cho bạn biết**. Không lỗi TypeScript, không cảnh báo runtime, giao diện vẫn đẹp. Đây chính xác là nhóm lỗi accessibility phổ biến nhất trong form, và comment ở dòng 89 tới 91 của file gọi tên nó.

**Cách (c): render prop.** `Field` tính đủ bốn thuộc tính rồi **trao** chúng cho con qua tham số của hàm. Người viết form nhận được một object và chỉ việc rải nó xuống ô nhập bằng `{...props}`. Không có gì để nhớ, vì thứ cần gắn đã nằm sẵn trong tay. Và nếu ai đó quên rải, thì có một tín hiệu nhìn thấy được: tham số của hàm không được dùng, ESLint cảnh báo, và ngay cả khi không có ESLint thì một hàm nhận tham số rồi bỏ đi cũng đủ lạ để người review dừng lại hỏi.

Đây là cách dùng thật, chép từ `src/components/forms/report-form.tsx`:

```tsx
// src/components/forms/report-form.tsx
      <Field
        id="title"
        label={isLost ? 'Bạn mất món gì?' : 'Bạn nhặt được món gì?'}
        required
        error={errors?.title}
        hint="Viết như đang kể cho bạn cùng lớp. Ví dụ: Máy tính Casio FX-580VN X màu đen."
      >
        {(props) => (
          <Input
            {...props}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isLost ? 'Máy tính Casio FX-580VN X' : 'Máy tính cầm tay Casio có sticker'}
            maxLength={120}
            autoComplete="off"
          />
        )}
      </Field>
```

Đọc theo thứ tự: `Field` nhận `id`, nhãn, cờ bắt buộc, lỗi (có thể `undefined`), và hint. Nó tự dựng `<Label htmlFor="title" required>`, tự tính `aria-describedby="title-hint"` khi không có lỗi hoặc `"title-hint title-error"` khi có cả hai, tự đặt `aria-invalid`. Rồi nó gọi hàm con với bốn giá trị đó. Hàm con rải chúng vào `<Input>` ở dòng đầu tiên — `{...props}` phải đứng **trước** các prop khác để những prop viết sau đè được lên nếu cần — rồi thêm phần riêng của ô này: `name`, `value`, `onChange`, `placeholder`, giới hạn ký tự.

Một ví dụ ngắn hơn ở cùng file cho thấy pattern này không dài dòng khi ô đơn giản:

```tsx
// src/components/forms/report-form.tsx
        <Field id="brand" label="Hãng hoặc model" error={errors?.brand} hint="Bỏ trống nếu không nhớ.">
          {(props) => <Input {...props} name="brand" placeholder="Casio, Lock&Lock, Mikkor…" maxLength={80} />}
        </Field>
```

Hai dòng, và cả ba luật accessibility đều đúng.

**Cái giá phải trả, nói thẳng.** Render prop dài dòng hơn cách (b) đúng một cặp `{(props) => (` và `)}`. Người mới nhìn vào thấy lạ, vì phần lớn ví dụ React trên Internet dùng `children` như một giá trị. Editor cũng khó tự động định dạng đẹp khối này hơn. Và nếu bạn muốn lồng hai `Field` vào nhau — chuyện hiếm nhưng có — thì hai tham số cùng tên `props` sẽ che nhau và bạn phải đổi tên một cái.

**Lựa chọn thay thế đã cân nhắc: Context.** `Field` có thể tạo một React Context chứa `id` và các thuộc tính ARIA, rồi `Input` tự đọc Context đó bằng một hook. Cách này cho cú pháp đẹp nhất: `<Field id="title" label="…"><Input name="title" /></Field>` mà vẫn không quên được gì. Dự án không chọn nó vì hai lý do. Thứ nhất, Context yêu cầu component đọc nó phải là Client Component, và như mục 26.7 đã nói, `src/components/ui/` giữ nguyên trạng thái Server Component. Thứ hai, Context làm luồng dữ liệu **vô hình**: đọc `<Input name="title" />` trong form, bạn không có manh mối nào rằng nó đang nhận `id` từ đâu, và khi có gì sai bạn phải biết trước rằng có một Context tồn tại thì mới biết đường tìm. Render prop thì phơi bày mọi thứ ra ngay tại chỗ gọi. Với một đội có người mới vào, cú pháp xấu hơn nhưng đọc được là đánh đổi đúng.

> **CHẾ ĐỘ HỎNG.** Triệu chứng: form hiện lỗi màu đỏ dưới ô, mắt thấy rõ, nhưng screen reader không đọc gì khi người dùng Tab vào ô đó. Nguyên nhân gần như luôn là quên rải `{...props}` vào ô nhập, hoặc rải nhưng đặt sau một prop trùng tên nên bị đè. Sửa theo thứ tự. Một, mở DevTools, chọn thẻ `<input>`, kiểm tra ba thuộc tính: `id` phải có, `aria-describedby` phải trỏ tới một `id` tồn tại trên trang, `aria-invalid` phải là `"true"` khi có lỗi. Hai, nếu `aria-describedby` trỏ tới `id` không tồn tại, kiểm tra xem thẻ `<p>` lỗi có được render không — nhớ rằng hint bị ẩn khi có lỗi, theo điều kiện `hint && !error`. Ba, nếu mọi thuộc tính đều đúng mà vẫn không nghe thấy gì, kiểm tra thẻ lỗi có `role="alert"` không. Bốn, thử lại bằng công cụ thật: trên Windows dùng NVDA, trên macOS bật VoiceOver bằng Cmd+F5.

---

## 26.16 `OptionCard`: khi ô chọn cần vùng bấm lớn

Radio button mặc định của trình duyệt là một vòng tròn khoảng 13 pixel. Trên điện thoại, ngón tay che mất nó, và người dùng phải bấm chính xác vào một mục tiêu nhỏ hơn khuyến nghị của mọi hướng dẫn thiết kế cảm ứng. Khi danh sách lựa chọn có mười bốn mục — đúng số loại đồ trong LostLink — chuyện đó thành một trải nghiệm khó chịu thật sự.

`OptionCard` đổi hình dạng của lựa chọn thành một cái thẻ:

```tsx
// src/components/ui/field.tsx
/** Ô chọn dạng thẻ, dùng thay cho radio khi cần hình ảnh lớn hơn. */
export function OptionCard({
  className,
  checked,
  children,
  ...props
}: ComponentProps<'label'> & { checked?: boolean }) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-all duration-200',
        'hover:border-[var(--fg-subtle)]',
        checked
          ? 'border-brand-500 bg-brand-500/10 ring-brand-500/20 ring-4'
          : 'border-[var(--border-strong)] bg-[var(--bg-sunken)]/40',
        className,
      )}
      {...props}
    >
      {children}
    </label>
  )
}
```

Điểm quyết định nằm ở thẻ gốc: nó là `<label>`, không phải `<div>`. Nhờ vậy toàn bộ diện tích thẻ trở thành vùng bấm của ô radio thật nằm bên trong, và mọi hành vi bàn phím vẫn nguyên vẹn — Tab tới nhóm, mũi tên chuyển giữa các lựa chọn, Space để chọn. Cách dùng ở `src/components/forms/report-form.tsx` cho thấy phần còn lại:

```tsx
// src/components/forms/report-form.tsx
            <OptionCard key={value} checked={category === value} className="items-start py-3">
              <input
                type="radio"
                name="category"
                value={value}
                checked={category === value}
                onChange={() => setCategory(value)}
                className="sr-only"
              />
              <span className="text-sm font-medium">
                {CATEGORY_META[value].short ?? CATEGORY_META[value].label}
              </span>
```

Ô radio thật vẫn có mặt, chỉ mang class `sr-only` — một class ẩn phần tử khỏi mắt nhưng giữ nó trong cây accessibility, để screen reader và bàn phím vẫn thấy. Trạng thái được chọn hiện ra bằng viền và nền của thẻ, thông qua prop `checked` mà `OptionCard` nhận. Chú ý là `checked` ở đây chỉ dùng cho phần thị giác; sự thật về việc lựa chọn nào đang được chọn vẫn nằm ở thuộc tính `checked` của thẻ `<input>`. Nếu bạn chỉ tô màu thẻ mà bỏ `<input>` đi, form sẽ không gửi gì lên server và người dùng bàn phím không chọn được gì.

---

## 26.17 Khi nào KHÔNG nên tạo component

Bộ component nền có một mặt trái ít được nói tới: nó dễ phình. Mỗi lần gặp một mảnh giao diện lặp lại hai lần, phản xạ tự nhiên là tách nó thành primitive mới. Sau sáu tháng, `src/components/ui/` có bốn mươi file, một nửa trong số đó chỉ được dùng ở đúng một chỗ, và không ai dám xoá vì không chắc chỗ nào còn dùng.

Dự án chốt hai quy tắc, và cả hai nằm ngay trong comment đầu `primitives.tsx`: *"Gom vào một file vì chúng ngắn và luôn được dùng cùng nhau. Khi một trong số này dài quá năm mươi dòng, tách nó ra file riêng."*

Quy tắc thứ nhất là điều kiện để **vào** `primitives.tsx`: ngắn, và luôn được dùng cùng nhau. `Card` gần như luôn xuất hiện cùng `CardHeader`; `SectionHeading` gần như luôn xuất hiện cùng `Container`. Gom chúng lại cho một dòng import thay vì sáu, và mở một file thay vì sáu khi cần đọc. Thứ dài, hoặc thứ chỉ dùng một mình, không thuộc về đây — đó là lý do `Button` có file riêng dù nó là primitive điển hình nhất.

Quy tắc thứ hai là ngưỡng **ra**: năm mươi dòng. Con số này tuỳ ý, và nói thẳng ra là không có gì thiêng liêng ở con số năm mươi. Giá trị của nó nằm ở chỗ nó là một con số, nên khi hai người tranh luận "cái này có nên tách file không" thì họ đếm dòng thay vì tranh cãi về cảm giác.

Còn một câu hỏi đứng trước cả hai quy tắc trên: mảnh giao diện này có nên là component không? Ba dấu hiệu cho câu trả lời "chưa". Một, nó mới chỉ xuất hiện hai lần và bạn chưa biết lần thứ ba sẽ khác chỗ nào — tách sớm thường cho ra một trừu tượng sai, và sửa một trừu tượng sai tốn hơn là chép thêm một lần. Hai, hai chỗ dùng nó trông giống nhau nhưng **thay đổi vì lý do khác nhau**; ví dụ thẻ hiển thị món đồ trong feed và thẻ hiển thị món đồ trong kết quả ghép nối trông tương tự hôm nay, nhưng chúng sẽ tách ra ngay khi có yêu cầu riêng. Ba, để dùng chung được bạn phải thêm hơn hai prop dạng cờ bật tắt — đó là dấu hiệu bạn đang gộp hai thứ khác nhau thành một.

> **ĐÁNH ĐỔI.** Mỗi component trong `src/components/ui/` là một cam kết dài hạn: nó phải được đặt tên tốt, phải có API ổn định, và mọi thay đổi trong nó ảnh hưởng tới mọi nơi dùng nó. Với thứ chỉ xuất hiện ở một trang, cam kết đó không đáng — một hàm nhỏ đặt ngay trong file của trang đó, không export, sẽ rẻ hơn và xoá đi cũng không sợ. Ngược lại, khi một mảnh đã xuất hiện ở năm chỗ và bạn phải sửa cả năm mỗi lần đổi thiết kế, cái giá đã đảo chiều. Đừng dựng bộ component vì nó "đúng chuẩn"; dựng nó khi số lần bạn phải sửa lặp lại đã đủ đau.

---

## 26.18 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào bạn phải mở sách mới trả lời được thì đọc lại cả mục đó.

1. Nêu ba lý do dự án dùng bộ component riêng thay vì viết `className` tại chỗ. Lý do nào trong ba cái không thể thay bằng tài liệu nội bộ?
2. `cva` nhận hai tham số. Mỗi tham số chứa gì, và `defaultVariants` khác `variants` ở chỗ nào?
3. `VariantProps<typeof buttonVariants>` cho bạn thứ gì mà một object thường không cho? Nếu thêm `variant: 'warning'` thì phải sửa mấy chỗ?
4. Vì sao `full` được khai là `{ true: 'w-full', false: '' }` chứ không phải chỉ `{ true: 'w-full' }`?
5. Base class của `Button` viết thành mảng bảy phần tử. Nêu hai lợi ích, và nói rõ kết quả sinh ra có khác gì so với viết một chuỗi dài không.
6. Trong CSS thuần, `class="p-2 p-4"` thì class nào thắng, và thứ tự nào quyết định? `twMerge` thay đổi câu trả lời đó thế nào?
7. Nếu ai đó rút gọn `cn` thành `return clsx(inputs)`, triệu chứng đầu tiên bạn gặp là gì, và vì sao nó không xuất hiện ngay trong tuần đầu?
8. `ComponentProps<'button'>` cho `ButtonProps` những thuộc tính nào? Kể năm cái, và nói vì sao không nên liệt kê chúng bằng tay.
9. `button.tsx` không có `'use client'`. Vậy làm sao một nút có `onClick` chạy được? File nào phải là Client Component?
10. Vì sao `Avatar` đặt kích thước qua `style` mà không qua class Tailwind? Nêu quy tắc chung phân biệt hai trường hợp.
11. Dòng `describedBy || undefined` giải quyết vấn đề gì? Chuyện gì xảy ra nếu bỏ `|| undefined`?
12. Dấu sao của ô bắt buộc có `aria-hidden`. Giải thích vì sao đó không phải là bỏ rơi người dùng screen reader.
13. So sánh ba cách thiết kế `<Field>` ở mục 26.15. Cách (b) hỏng ở đâu, và vì sao cái hỏng đó khó phát hiện?
14. Dự án không chọn Context cho `Field` vì hai lý do. Nêu cả hai, và nói lý do nào sẽ mất hiệu lực nếu `src/components/ui/` được phép là Client Component.
15. Ba dấu hiệu cho thấy một mảnh giao diện **chưa** nên tách thành component là gì?

---

## 26.19 Prompt cho chương này

Ba prompt dưới đây dùng được ngay với bất kỳ trợ lý AI nào. Điểm chung của chúng là không để chỗ nào cho AI tự suy đoán về quy ước dự án, về version, hay về những thứ đã có sẵn.

### Prompt 1 — Thêm một biến thể mới vào `buttonVariants`

```text
# ROLE
Bạn là frontend engineer đã làm nhiều năm với Tailwind CSS v4 và class-variance-authority.
Bạn sửa code tối thiểu, không refactor những phần không được yêu cầu.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và nhặt được đồ trong trường.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3.
Thư viện đã cài: class-variance-authority 0.7.1, clsx 2.1.1, tailwind-merge 3.6.0.
File cần sửa: src/components/ui/button.tsx (dán nguyên văn ở cuối prompt này).
File này khai buttonVariants bằng cva với ba trục: variant (primary, secondary, outline,
ghost, danger, success, link), size (sm, md, lg, xl, icon, icon-sm), full (true/false).
Token màu ngữ nghĩa đã có trong src/app/globals.css dưới dạng biến CSS:
--fg, --fg-muted, --fg-subtle, --bg, --bg-sunken, --bg-elevated, --card-hover,
--border, --border-strong, --ring. Ngoài ra có thang màu brand-* và aqua-* của Tailwind.

# GOAL
Thêm đúng một biến thể mới tên "warning" vào trục variant của buttonVariants.
Biến thể này dùng cho hành động cần người dùng cân nhắc nhưng chưa phải phá huỷ dữ liệu,
ví dụ "Gỡ tin khỏi feed". Kết quả cuối cùng là file button.tsx đã sửa, chạy được ngay.

# CONSTRAINTS
- Giữ nguyên từng ký tự tên của bảy biến thể variant đã có, không đổi thứ tự của chúng
- Giữ nguyên toàn bộ trục size và trục full
- Cấm sửa defaultVariants
- Cấm dùng màu hex, rgb, hoặc oklch viết trực tiếp trong class mới
- Chỉ dùng thang màu Tailwind có sẵn (amber-*, red-*, emerald-*) hoặc biến CSS đã liệt kê
- Không thêm dependency nào
- Không đổi chữ ký của ButtonProps hay của hàm Button

# RULES
1. Biến thể mới viết cùng dạng với danger và success: một chuỗi hoặc một mảng chuỗi,
   không phải một hàm sinh chuỗi.
2. Mọi class Tailwind phải viết đủ chuỗi, không ghép bằng template string.
3. Biến thể mới phải có trạng thái hover, cùng kiểu với danger và success.
4. Không thêm class transition hay focus riêng: những thứ đó đã nằm ở mảng base.
5. Nếu bạn cho rằng cần thêm token CSS mới vào globals.css, ghi rõ tên token và giá trị
   đề xuất trong một comment, đừng tự sửa file globals.css.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file button.tsx sau khi sửa, có dòng
comment đường dẫn ở đầu. Sau khối code, một dòng duy nhất ghi cú pháp dùng biến thể mới.
Không kèm lời dẫn, không giải thích dài.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Trục variant có đúng tám khoá, bảy khoá cũ giữ nguyên tên và thứ tự
- [ ] defaultVariants không đổi một ký tự nào
- [ ] Không có chuỗi bắt đầu bằng # hoặc rgb( hoặc oklch( trong class mới
- [ ] Không có template string nào trong file
- [ ] File vẫn không có 'use client' ở đầu

<dán nguyên văn file button.tsx tại đây>
```

**Vì sao prompt này viết như vậy.** Phần CONTEXT liệt kê đủ mười token CSS thay vì nói "dự án có biến CSS", vì nếu không liệt kê thì mô hình sẽ bịa ra những tên nghe hợp lý như `--warning-bg` và cho ra code không chạy. CONSTRAINTS "giữ nguyên từng ký tự tên của bảy biến thể" nghe thừa nhưng cứu bạn khỏi một thói quen thật: mô hình rất hay "dọn dẹp" trong lúc sửa, đổi `danger` thành `destructive` cho giống thư viện nó đã học nhiều, và mọi chỗ gọi `variant="danger"` trong dự án lập tức sai type. Lệnh cấm sửa `defaultVariants` chặn một biến thể khác của cùng thói quen đó. RULES số 2 chặn đúng cái bẫy đã gặp ở Chương 25 và ở mục 26.9 của chương này. RULES số 4 quan trọng hơn vẻ ngoài của nó: mô hình thường thêm `transition-colors focus:ring-2` vào biến thể mới cho "đầy đủ", và những class đó xung đột với mảng base, khiến nút mới chuyển động khác bảy nút kia mà không ai hiểu vì sao. RULES số 5 dạy mô hình cách báo cáo thay vì tự tiện sửa file khác — một thói quen đáng ép ở mọi prompt sửa code.

### Prompt 2 — Viết một primitive mới theo đúng quy ước dự án

```text
# ROLE
Bạn là frontend engineer viết component cho một design system nội bộ.
Bạn ưu tiên component nhỏ, không state, và API ít prop.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4.3. File đích: src/components/ui/primitives.tsx (dán nguyên văn ở cuối prompt).
Quy ước của file này, chép từ comment đầu file:
  - gom các primitive ngắn và luôn dùng cùng nhau vào một file
  - cái nào dài quá năm mươi dòng thì tách ra file riêng
  - tất cả đều là Server Component, không có 'use client'
Hàm cn đã có tại src/lib/utils.ts: export function cn(...inputs: ClassValue[]) —
nó là twMerge(clsx(inputs)) và luôn nhận className của người gọi ở vị trí cuối.
Token CSS có sẵn: --fg, --fg-muted, --fg-subtle, --bg-sunken, --bg-elevated,
--card-hover, --border, --border-strong.

# GOAL
Thêm một primitive tên Stat vào primitives.tsx: một ô hiển thị số liệu gồm nhãn nhỏ
ở trên, con số lớn ở giữa, và một dòng phụ tuỳ chọn ở dưới. Dùng ở trang thống kê và
ở landing page. Kết quả cuối cùng là file primitives.tsx đã thêm một section mới.

# CONSTRAINTS
- Bắt buộc là Server Component: không 'use client', không hook, không event handler
- Props phải mở rộng ComponentProps<'div'> để nhận được mọi thuộc tính div thật
- Mọi class phải gộp qua cn, và className của người gọi luôn là tham số cuối cùng
- Không dùng cva cho component này nếu nó chỉ có một trục biến thể
- Không dùng màu hex; chỉ dùng token CSS đã liệt kê hoặc thang màu brand-*/aqua-*
- Thân component không được vượt quá năm mươi dòng
- Không thêm dependency, không import icon

# RULES
1. Đặt component vào một section mới có dòng phân cách cùng kiểu với các section đang có
   trong file, ví dụ: /* ── Stat ─────────────── */
2. Prop nội dung nhận ReactNode, không nhận string, trừ khi giá trị chắc chắn là một dòng chữ.
3. Con số dùng thẻ có ngữ nghĩa đúng; nhãn không được là thẻ heading.
4. Nếu cần biến thể căn lề, viết bằng so sánh trực tiếp trong cn giống hàm Container
   đang có trong file, không dùng cva.
5. Nếu bạn cho rằng Stat nên nằm ở file riêng theo luật năm mươi dòng, nói rõ điều đó
   ở một dòng trước khối code thay vì tự tạo file mới.

# OUTPUT
Trả về đúng một khối code TypeScript chứa nguyên văn phần thêm mới (section Stat), kèm
dòng comment đường dẫn file ở đầu khối. Không trả về toàn bộ file. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có 'use client', không có useState, useEffect, onClick trong code trả về
- [ ] Props mở rộng ComponentProps<'div'> và có rest spread {...props}
- [ ] className của người gọi là tham số cuối cùng của mọi lời gọi cn
- [ ] Không có cva, không có màu hex
- [ ] Thân component dưới năm mươi dòng
```

**Vì sao prompt này viết như vậy.** CONTEXT chép nguyên ba dòng quy ước từ comment đầu file thay vì diễn giải, vì quy ước diễn giải lại thì mô hình sẽ hiểu theo cách phổ biến nhất nó từng thấy — mà cách phổ biến nhất trên Internet là mỗi component một file, đúng ngược với dự án này. CONSTRAINTS "bắt buộc là Server Component" cộng với dòng EVALUATION kiểm `'use client'` chặn một phản xạ rất mạnh: gần như mọi ví dụ design system mà mô hình học được đều mở đầu bằng `'use client'`, và nếu dòng đó lọt vào `primitives.tsx` thì mọi trang import `Container` cũng bị kéo sang phía client. Ràng buộc "className luôn là tham số cuối" là cách viết ra thành luật cái hợp đồng ở mục 26.5; không nói thì mô hình đôi khi đặt `className` lên đầu và người dùng component mất khả năng đè class. RULES số 4 chỉ đích danh `Container` làm mẫu, nên mô hình không phải đoán phong cách. RULES số 5 lại là cùng một kỹ thuật với prompt trước: buộc mô hình báo cáo thay vì tự tạo file mới ngoài phạm vi được giao.

### Prompt 3 — Audit accessibility cho toàn bộ form

```text
# ROLE
Bạn là chuyên gia accessibility rà soát form của một ứng dụng web tiếng Việt.
Bạn chỉ báo cáo thứ đọc được trực tiếp từ code, không suy đoán, không đề xuất
thay đổi thiết kế thị giác.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3, React 19.2, TypeScript 5.9 strict.
Thư mục cần rà: src/components/forms/ (dán nguyên văn từng file ở cuối prompt này).
Bộ component nền tại src/components/ui/field.tsx cung cấp:
  - Label({ htmlFor, required, children })  — tự render dấu sao có aria-hidden
  - Input / Textarea / Select — nhận mọi thuộc tính HTML thật qua rest spread
  - Field({ id, label, hint, error, required, children }) — children LÀ MỘT HÀM,
    nhận { id, 'aria-invalid', 'aria-describedby', required } và phải rải vào ô nhập
  - OptionCard — thẻ label bọc một input radio mang class sr-only
Ba luật bắt buộc của dự án:
  1. mọi ô nhập có nhãn gắn bằng htmlFor/id, hoặc có aria-label khi nhãn là icon
  2. lỗi nối vào ô bằng aria-describedby, ô sai mang aria-invalid
  3. ô bắt buộc có cả dấu sao lẫn thuộc tính required

# GOAL
Rà toàn bộ file được dán, tìm mọi ô nhập vi phạm một trong ba luật trên, cộng thêm
trường hợp thẻ hiển thị lỗi thiếu role="alert". Kết quả cuối cùng là một bảng liệt kê
vi phạm và các patch nhỏ để sửa từng vi phạm.

# CONSTRAINTS
- Chỉ báo cáo vi phạm nhìn thấy được trong code đã dán; không đoán về file không có
- Không đề xuất đổi text tiếng Việt hiển thị trên màn hình
- Không đề xuất thêm thư viện form hay thư viện accessibility
- Không refactor cấu trúc component; patch phải là thay đổi tại chỗ nhỏ nhất có thể
- Không đổi tên prop, tên biến, hay tên hàm đang có
- Placeholder không được tính là nhãn hợp lệ trong mọi trường hợp

# RULES
1. Bảng có đúng bốn cột: File và dòng | Ô nhập | Luật bị vi phạm | Cách sửa một câu.
2. Mỗi dòng bảng ứng với đúng một ô nhập, không gộp nhiều ô vào một dòng.
3. Sau bảng, với mỗi vi phạm đưa một patch dạng diff ngắn: dòng cũ có dấu trừ,
   dòng mới có dấu cộng, tối đa sáu dòng mỗi patch.
4. Một ô nhập dùng <Field> nhưng không rải {...props} vào ô con phải bị tính là vi phạm
   cả luật 1 lẫn luật 2.
5. Nếu một file không có vi phạm nào, ghi tên file đó vào một dòng riêng dưới bảng.
6. Không đề xuất sửa những chỗ đã đúng, kể cả khi bạn thấy có cách viết hay hơn.

# OUTPUT
Trả về theo đúng thứ tự: (1) bảng Markdown bốn cột như RULES số 1; (2) danh sách patch
dạng khối code diff; (3) một dòng cuối ghi tổng số ô nhập đã rà và tổng số vi phạm.
Không kèm lời dẫn, không tóm tắt mở đầu.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi dòng bảng trỏ tới một số dòng cụ thể trong file đã dán
- [ ] Số patch bằng đúng số dòng của bảng
- [ ] Không có patch nào đổi text tiếng Việt hiển thị
- [ ] Không có patch nào dài quá sáu dòng
- [ ] Tổng số ô nhập đã rà khớp với số ô đếm được trong code đã dán

<dán nguyên văn các file trong src/components/forms/ tại đây>
```

**Vì sao prompt này viết như vậy.** CONTEXT mô tả API của `Field` kèm dòng viết hoa `children LÀ MỘT HÀM`, vì nếu không nói thì mô hình sẽ giả định `Field` bọc children thường — cách (b) ở mục 26.15 — và bỏ sót đúng nhóm lỗi mà bạn đang đi tìm. Ba luật được chép nguyên vào prompt thay vì để mô hình tự nhớ tiêu chuẩn WCAG, vì WCAG có hàng trăm điều khoản và một audit không giới hạn sẽ trả về ba trăm dòng, phần lớn không liên quan. CONSTRAINTS "không refactor cấu trúc" cộng RULES số 3 giới hạn patch sáu dòng là hai vòng ràng buộc cho cùng một mục đích: giữ cho kết quả review được, vì một patch bốn mươi dòng thì không ai đọc và bạn sẽ merge theo cảm tính. RULES số 4 định nghĩa chính xác một trường hợp biên mà mô hình hay bỏ qua, còn RULES số 6 chặn xu hướng thêm việc: không nói thì bạn nhận về một danh sách gồm mười vi phạm thật lẫn với ba mươi gợi ý phong cách. Dòng cuối EVALUATION — đếm số ô nhập — là phép kiểm rẻ nhất để phát hiện mô hình đã bỏ sót nguyên một file.

---

## 26.20 Nếu bị kẹt

**`className` truyền vào không có tác dụng, nút vẫn giữ màu và cỡ cũ.** Mở `src/lib/utils.ts` và kiểm tra `cn` có gọi `twMerge` không. Nếu có, kiểm tra thứ tự tham số trong component: `cn(buttonVariants({...}), className)` là đúng, đảo lại là sai. Nếu class của bạn là class tự viết như `glass` thì `twMerge` không biết nó thuộc nhóm nào, và hai class tự viết xung đột phải tự xử lý bằng cách bỏ bớt một cái.

**Badge hoặc `LiveDot` hiện ra không có màu.** Bạn đang ghép chuỗi class ở đâu đó. Tìm dấu backtick và ký hiệu `${` trong file, tìm cả những chỗ nhận tên màu từ database rồi nối vào class. Cách sửa là một bảng tra viết đủ chuỗi, đúng như `DOT_TONES` ở mục 26.12. Chương 25 nói kỹ về cơ chế quét file của Tailwind.

**Lỗi TypeScript `Type 'string' is not assignable to type '"primary" | "secondary" | ...'`.** Bạn đang truyền một biến kiểu `string` vào prop `variant`. Cách sửa gọn nhất là khai biến đó với `as const` hoặc gán type tường minh bằng `VariantProps<typeof buttonVariants>['variant']`. Đừng ép kiểu bằng `as any` — nó tắt đúng cái đang bảo vệ bạn.

**Lỗi `Functions are not valid as a React child`.** Bạn dùng `<Field>` nhưng truyền children là JSX thường thay vì một hàm. Đổi `<Field ...><Input /></Field>` thành `<Field ...>{(props) => <Input {...props} />}</Field>`. Thông báo lỗi này cũng xuất hiện khi bạn viết `{(props) => ...}` cho một component *không* dùng render prop, nên đọc kỹ tên component trong stack trace.

**Form hiện lỗi đỏ nhưng screen reader không đọc.** Kiểm tra ba thứ theo thứ tự: ô nhập có nhận `{...props}` từ `Field` không, thẻ `<p>` lỗi có `role="alert"` không, và `aria-describedby` có trỏ tới một `id` thật sự tồn tại trên trang không. Nhớ rằng hint bị ẩn khi có lỗi, nên `aria-describedby` lúc đó chỉ còn trỏ tới `id` của lỗi.

**`npm run build` báo lỗi kiểu `useState is not a function` hoặc `Attempted to import ... from a Server Component`.** Một file trong `src/components/ui/` đã bị thêm hook hoặc event handler mà không có `'use client'`, hoặc ngược lại, một file có `'use client'` đang được import vào chỗ chỉ chạy trên server. Chạy `grep -rn "use client" src/components/ui/` — kết quả đúng phải là rỗng.

**Bundle phình lên sau khi thêm một component.** Chạy `npm run build`, đọc cột "First Load JS". Nếu một trang tĩnh tăng vài chục kilobyte, gần như chắc chắn có `'use client'` mới lọt vào một file dùng chung. Đi ngược cây import từ trang đó cho tới khi tìm ra file mang directive.

**Trên iPhone, ô `<select>` ra chữ đen trên nền đen ở dark mode.** Đây là hành vi của iOS, không phải lỗi của bạn. Cách sửa đã có sẵn trong `Select`: hai class `[&>option]:bg-...` và `[&>option]:text-...`. Nếu bạn tự viết một `<select>` khác mà không qua component này, chép hai class đó sang.

**Đọc thêm ở đâu.** Tài liệu của `class-variance-authority` tại `cva.style` ngắn và đọc hết trong hai mươi phút. Phần "Merging classes" trong README của `tailwind-merge` giải thích chi tiết cách nó phân nhóm class, đáng đọc khi bạn gặp một xung đột nó xử lý không như mong đợi. Về accessibility của form, trang "ARIA Authoring Practices Guide" của W3C là nguồn chuẩn; đọc phần về `aria-describedby` và `role="alert"` trước, hai phần đó phủ gần hết những gì `field.tsx` đang làm. Chương 27 dựng bộ motion primitive nằm cạnh bộ component này, và Chương 31 dùng lại `<Field>` cho form nhiều bước.

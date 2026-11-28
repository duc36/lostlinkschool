# Chương 27 — Motion primitives: chuyển động phục vụ việc hiểu

> **Sau chương này bạn làm được gì**
> - Dựng được bộ primitive chuyển động của LostLink (`Reveal`, `Stagger`, `SplitText`, `Magnetic`, `TiltCard`, `Spotlight`, `Counter`) và giải thích được từng tham số trong đó
> - Chỉ ra được vì sao vị trí con trỏ chuột không bao giờ được lưu bằng `useState`, và viết lại một component đang mắc lỗi đó bằng `useMotionValue`
> - Phát hiện được một hook bị gọi có điều kiện, nói ra được React hỏng ở đâu khi chuyện đó xảy ra, và sửa bằng cách kéo hook lên thân component
> - Nhận ra và sửa được lỗi hydration mismatch do `toLocaleString()` không tham số
> - Dùng `layoutId` để một khối sáng trượt giữa các mục nav thay vì nhảy, và `AnimatePresence` để phần tử bị gỡ khỏi DOM vẫn kịp chạy hiệu ứng biến mất
> - Cài đủ ba tầng phòng thủ cho người bật "giảm chuyển động", và tự kiểm bằng cách bật thật trên máy mình
>
> **Bạn cần có trước:** Chương 8 (React), Chương 25 (Tailwind và token), Chương 26 (bộ component nền). Dự án `lostlink-school` chạy được bằng `npm run dev`.   **Thời gian ước lượng:** 200 phút

Đức vừa thêm nút xoá vào trang danh sách tin của mình. Nút chạy đúng: bấm một cái, món đồ biến mất khỏi danh sách, số đếm ở trên giảm đi một. Đức thử ba lần, thấy không có lỗi nào trong console, và coi như xong.

Hôm sau bạn cùng lớp thử. Bạn ấy bấm xoá một dòng ở giữa danh sách, rồi khựng lại một nhịp, rồi kéo mắt lên đầu danh sách để dò lại từ trên xuống. Đức hỏi sao thế. Bạn ấy nói: "Tao không chắc nó xoá đúng cái tao chọn." Danh sách trước khi bấm có mười hai dòng, sau khi bấm có mười một, và mọi dòng phía dưới đã nhích lên một bậc. Mắt người không có cách nào bám được sự kiện đó — nó xảy ra trong một frame, và thứ duy nhất còn lại là một tấm hình mới khác tấm hình cũ ở chỗ nào đó.

Bây giờ hình dung phiên bản thứ hai. Bấm xoá, dòng đó co lại về chiều cao 0 và mờ đi trong ba trăm mili giây, những dòng dưới trượt lên theo chứ không nhảy. Bạn cùng lớp không phải dò lại. Mắt bám được cả quá trình, và câu hỏi "nó xoá cái nào" không bao giờ xuất hiện. Ba trăm mili giây đó không phải trang trí. Nó là thông tin: nó nói *cái vừa mất là cái này*.

Đối lập với nó là kiểu chuyển động mà bạn gặp nhiều hơn trên Internet: chữ nảy tưng tưng lúc vào trang, thẻ xoay một vòng rồi mới đứng yên, con số đếm ngược từ chín mươi chín. Những thứ đó không trả lời câu hỏi nào cả. Chúng chỉ bắt người đọc chờ thêm nửa giây trước khi được đọc. Chương này dựng bộ primitive chuyển động của LostLink, và mọi quyết định trong đó đều xoay quanh ranh giới giữa hai kiểu vừa nói.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một người tráo bài. Nếu người đó úp ba quân bài xuống bàn rồi giấu tay dưới gầm bàn một giây rồi lại đưa lên, bạn không còn biết quân át nằm ở đâu. Nếu người đó trượt từng quân trên mặt bàn thật chậm, mắt bạn bám theo được suốt đường đi và bạn luôn biết quân át đang ở ô nào. Giao diện máy tính cũng vậy: thứ nhảy cóc từ chỗ này sang chỗ kia làm người ta mất dấu, còn thứ trượt liên tục thì không. Chuyển động trong phần mềm tồn tại để mắt người không bị mất dấu, chứ không phải để trông cho vui.

---

## 27.1 Bốn câu hỏi mà một chuyển động phải trả lời được

Trước khi gõ dòng code nào, chốt một luật, vì luật này quyết định phần lớn những gì còn lại của chương. Một chuyển động chỉ được phép tồn tại trong LostLink nếu nó trả lời được ít nhất một trong bốn câu:

1. **Thứ này từ đâu tới?** Một thẻ mới xuất hiện trong feed nên trượt vào từ hướng nó sẽ nằm, chứ không nên hiện ra đột ngột giữa hai thẻ cũ.
2. **Nó đi đâu?** Một dòng bị xoá nên co lại rồi mờ đi tại đúng chỗ nó đang đứng.
3. **Nó đang bận?** Một nút vừa được bấm nên có dấu hiệu cho biết yêu cầu đã được nhận, trước khi kết quả về.
4. **Nó vừa đổi?** Khối sáng đánh dấu mục đang chọn nên trượt sang mục mới, để mắt biết vị trí hiện tại đã dời.

Chuyển động nào không nằm trong bốn câu đó là trang trí. Trang trí không bị cấm tuyệt đối, nhưng nó bị giới hạn ở đúng một chỗ: trang chủ. Lý do được viết thẳng vào đầu file `hero.tsx`, và tôi chép nguyên ở đây vì đó là ranh giới quan trọng nhất của cả Phần 4.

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

Chỗ này đáng dừng lại một chút, vì nó là một quyết định sản phẩm chứ không phải một quyết định kỹ thuật. Trang chủ của LostLink có một việc duy nhất: thuyết phục một học sinh lớp 10 đang lướt qua rằng cái web này không phải bài tập nộp thầy. Người đó chưa có tài khoản, chưa mất đồ, và chưa có lý do gì để ở lại. Với một trang như thế, ấn tượng thị giác *là* nội dung. Ba giây đầu quyết định tất cả.

Trang feed thì ngược lại hoàn toàn. Người vào feed đang mất một cái thẻ học sinh và cần tìm nó. Mỗi mili giây họ phải chờ một hiệu ứng chạy xong là một mili giây họ không được đọc. Ở đó, chuyển động chỉ còn được phép làm đúng việc của bốn câu hỏi phía trên.

Ranh giới này không phải chân lý phổ quát — có sản phẩm chọn khác, và có sản phẩm chọn không có hiệu ứng nào cả. Điểm quan trọng là dự án phải chọn *một* ranh giới rồi giữ nó, vì thứ khiến giao diện trở nên rối là sự không nhất quán chứ không phải bản thân hiệu ứng.

> **ĐÁNH ĐỔI.** Mọi thứ trong chương này đều tốn byte tải về và tốn thời gian CPU của máy người dùng. Gói `motion` thêm vài chục kilobyte vào bundle client, và mỗi component gọi nó buộc phải là Client Component, tức là không render sẵn hoàn toàn ở server nữa. Với một trang tĩnh chỉ có chữ, cái giá đó không đáng. LostLink chấp nhận trả vì trang chủ cần thuyết phục và feed cần cho mắt bám theo thay đổi. Nếu bạn đang dựng một trang nội bộ mà mười người dùng đều đã quen đường đi nước bước, hãy cân nhắc bỏ hẳn chương này và dùng vài `transition` của CSS thuần.

---

## 27.2 Gói tên là `motion`, không phải `framer-motion`

Thư viện chuyển động dùng trong LostLink từng có tên là Framer Motion. Từ phiên bản 11 trở đi, tác giả tách nó khỏi công ty Framer và đổi tên gói trên npm thành `motion`. Đường import cũng đổi theo: `motion/react` thay cho `framer-motion`.

Chi tiết nhỏ này gây phiền nhiều hơn bạn tưởng, vì gần như mọi bài hướng dẫn trên Internet — và gần như mọi thứ mà một trợ lý AI học được — vẫn viết `import { motion } from 'framer-motion'`. Chép nguyên vào dự án này thì `npm run dev` báo module không tồn tại, và bạn mất mười phút tìm nguyên nhân cho một lỗi chỉ là đổi tên.

```json
// package.json (trích)
    "lucide-react": "1.34.0",
    "motion": "13.1.1",
```

Phiên bản chốt của LostLink là `motion` 13.1.1. Mọi API trong chương này đúng với bản đó. Khi tra tài liệu, vào `motion.dev` chứ đừng vào các trang lưu bản cũ, và khi tìm trên mạng thì thêm chữ `motion react` vào truy vấn thay vì `framer motion`.

Luật thứ hai, không có ngoại lệ: **mọi file dùng `motion` phải có `'use client'` ở dòng đầu tiên.** Lý do nằm ở bản chất của thư viện. Nó gọi hook — `useRef`, `useMotionValue`, `useInView` — và hook, tức những hàm React chỉ chạy được bên trong một component có vòng đời ở trình duyệt. Thư viện cũng đọc kích thước phần tử bằng `getBoundingClientRect()`, đăng ký `requestAnimationFrame`, và ghi thẳng vào thuộc tính `style` của node DOM. Không thứ nào trong số đó tồn tại ở server, nơi Next.js chỉ dựng ra một chuỗi HTML rồi gửi đi.

Quên `'use client'` thì Next.js báo lỗi khá rõ ràng, đại ý *"You're importing a component that needs `useRef`. This React hook only works in a client component"*, kèm gợi ý thêm directive. Đó là một trong số ít lỗi mà thông báo nói đúng cách sửa.

Nhìn vào cấu trúc thư mục, toàn bộ chương này sống trong bốn file:

```text
src/components/motion/
├── reveal.tsx        Reveal · Stagger · StaggerItem · SplitText
├── interactive.tsx   Magnetic · TiltCard · Spotlight
├── counter.tsx       Counter · OdometerNumber
└── backdrop.tsx      Aurora · GridField · Particles · ScanLine
```

Cách chia này theo *loại câu hỏi mà hiệu ứng trả lời*, không theo loại API của thư viện: `reveal.tsx` trả lời "thứ này từ đâu tới", `interactive.tsx` trả lời "hệ thống có nghe thấy con trỏ của bạn", `counter.tsx` trả lời "con số này có thật và đang lớn lên", `backdrop.tsx` không trả lời câu nào cả — đó là lớp trang trí, và nó chỉ được dùng ở trang chủ, trang lỗi và trang đăng nhập.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal, `cd` vào thư mục `lostlink-school/` (thư mục có `package.json`), rồi chạy `npm i motion`. Nếu bạn đã theo Chương 23 thì gói này có sẵn rồi, kiểm tra bằng `npm ls motion` — kết quả phải in ra `motion@13.1.1`. Sau đó tạo thư mục cho chương này bằng `mkdir -p src/components/motion`. Đừng cài `framer-motion` song song: hai gói cùng đăng ký một hệ thống layout animation, và khi cả hai cùng chạy thì `layoutId` ở mục 27.14 sẽ có hành vi không đoán trước được.

---

## 27.3 `Reveal`: hiệu ứng dùng nhiều nhất, nên viết một lần

Hiệu ứng đầu tiên cũng là hiệu ứng chiếm phần lớn số lần dùng trong cả sản phẩm: nội dung cuộn vào tầm mắt thì hiện lên, kèm một chút dịch chuyển theo hướng nó sẽ nằm. Vì dùng nhiều như vậy, nó được viết một lần rồi gọi lại, thay vì chép `initial` và `whileInView` ở từng trang.

```tsx
// src/components/motion/reveal.tsx
'use client'

/**
 * src/components/motion/reveal.tsx
 *
 * Hiện nội dung khi nó cuộn vào tầm mắt.
 *
 * Đây là hiệu ứng dùng nhiều nhất trong cả sản phẩm, nên nó được viết một lần
 * ở đây thay vì chép lại ở từng trang. Ba lựa chọn: hướng đi vào, độ trễ, và
 * khoảng cách dịch chuyển.
 *
 * `whileInView` + `viewport={{ once: true }}` nghĩa là: chạy khi phần tử vào
 * khung nhìn, và chỉ chạy một lần. Không dùng `once: false` cho nội dung dài,
 * vì nội dung nhấp nháy lại mỗi lần cuộn qua sẽ gây mệt mắt.
 */

import { motion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Direction = 'up' | 'down' | 'left' | 'right' | 'scale' | 'blur'

const OFFSET: Record<Direction, { x?: number; y?: number; scale?: number; filter?: string }> = {
  up: { y: 28 },
  down: { y: -28 },
  left: { x: 32 },
  right: { x: -32 },
  scale: { scale: 0.94 },
  blur: { y: 16, filter: 'blur(10px)' },
}

export function Reveal({
  children,
  className,
  direction = 'up',
  delay = 0,
  duration = 0.7,
  once = true,
  amount = 0.25,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  direction?: Direction
  delay?: number
  duration?: number
  once?: boolean
  amount?: number
  as?: 'div' | 'section' | 'li' | 'article' | 'span'
}) {
  const Component = motion[as]
  const from = OFFSET[direction]

  return (
    <Component
      className={className}
      initial={{ opacity: 0, ...from }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once, amount }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </Component>
  )
}
```

**Bảng `OFFSET`.** Sáu hướng, mỗi hướng là điểm xuất phát của phần tử trước khi nó về đúng chỗ. `up: { y: 28 }` nghĩa là phần tử bắt đầu ở vị trí thấp hơn chỗ cuối cùng 28 pixel rồi trượt lên — nên tên `up` mô tả *hướng đi*, không mô tả toạ độ ban đầu. Hai giá trị cuối bảng đặc biệt: `scale: 0.94` cho phần tử phóng to nhẹ từ 94% lên 100%, và `blur` kết hợp dịch 16 pixel với một lớp mờ 10 pixel tan dần. Các con số 28, 32, 16 là quy ước của dự án chứ không phải chân lý; chúng đủ lớn để mắt nhận ra có chuyển động, đủ nhỏ để không ai phải chờ.

**`const Component = motion[as]`.** Thư viện xuất ra một object `motion` mà mỗi thẻ HTML là một thuộc tính: `motion.div`, `motion.section`, `motion.li`. Truy cập bằng ngoặc vuông cho phép chọn thẻ lúc chạy, nên `Reveal` giữ được đúng một API mà vẫn sinh ra đúng thẻ HTML về mặt ngữ nghĩa. Đây không phải chuyện làm màu: một danh sách phải là `<li>` bên trong `<ul>` thì screen reader — phần mềm đọc màn hình cho người khiếm thị — mới đọc thành "danh sách bảy mục". Bọc mọi thứ trong `<div>` cho tiện là cách nhanh nhất để phá cấu trúc tài liệu.

**Cặp `initial` và `whileInView`.** `initial` là hình dáng trước khi hiệu ứng chạy, `whileInView` là hình dáng khi phần tử đã vào khung nhìn. Chú ý `whileInView` liệt kê đủ `x`, `y`, `scale`, `filter` dù mỗi hướng chỉ đổi một hai thuộc tính. Cách viết đó có chủ đích: đích đến luôn giống nhau bất kể hướng vào là gì, nên không có hướng nào bị quên reset một thuộc tính.

**`viewport={{ once, amount }}`.** `amount: 0.25` nghĩa là hiệu ứng chạy khi 25% diện tích phần tử đã lọt vào khung nhìn. Đặt `amount: 0` thì chỉ cần một pixel chạm mép dưới màn hình là chạy — với thẻ cao, người dùng sẽ thấy nó hiện xong trước khi kịp nhìn thấy nội dung. Đặt `amount: 1` thì phần tử phải lọt trọn vẹn, và với thẻ cao hơn màn hình thì hiệu ứng không bao giờ chạy. Con số một phần tư là điểm cân bằng: đủ để tin rằng người dùng đã nhìn về phía đó, chưa đủ để họ kịp đọc.

**`once: true` và vì sao không dùng `once: false`.** Comment ở đầu file nói thẳng: *"Không dùng `once: false` cho nội dung dài, vì nội dung nhấp nháy lại mỗi lần cuộn qua sẽ gây mệt mắt."* Với `once: false`, mỗi lần bạn cuộn xuống rồi cuộn lên, mọi khối đã đọc lại mờ đi rồi hiện lại. Trên một trang thống kê dài, người dùng cuộn lên cuộn xuống để so hai con số sẽ thấy toàn bộ trang chớp liên tục. Prop `once` vẫn được để mở cho trường hợp hiếm, nhưng mặc định là `true` và nên giữ nguyên.

**`ease: [0.16, 1, 0.3, 1]`.** Bốn số này mô tả một đường cong Bézier: chuyển động lao rất nhanh lúc đầu rồi chậm dần về cuối, giống một vật trượt trên mặt bàn có ma sát. Cùng đường cong đó cũng nằm trong `globals.css`:

```css
/* src/app/globals.css (trích khối @theme) */
  /* ── Nhịp chuyển động ─────────────────────────────────── */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
```

Đây là một chỗ trùng lặp, và nó có ý thức. Lý do là hai hệ thống không đọc được của nhau: CSS cần một chuỗi `cubic-bezier(...)`, còn `motion` cần một mảng bốn số trong JavaScript. Bạn có thể khai một hằng số TypeScript rồi dùng chung, nhưng CSS vẫn không đọc được hằng số đó, nên phần trùng vẫn còn nguyên. Cách xử lý của dự án là chấp nhận trùng và ghi rõ vào tài liệu: đổi một chỗ thì phải đổi chỗ kia. Bốn con số `0.16, 1, 0.3, 1` xuất hiện ở vài file trong `src/`, và `grep -rn "0.16, 1, 0.3, 1" src/` tìm ra hết trong một giây.

> **TỪ HỆ THỐNG THẬT.** `Reveal` được import ở sáu chỗ, trong đó có `src/app/page.tsx` (trang chủ), `src/app/(app)/thong-ke/page.tsx` và `src/app/q/[code]/page.tsx` — trang mà người quét mã QR rơi vào. Không có chỗ nào trong `src/components/item/` dùng nó, và đó không phải sơ suất: feed đã có hiệu ứng vào riêng ở `src/components/item/item-feed.tsx` dòng 99–118 (mục 27.15), thêm một lớp `Reveal` nữa sẽ thành hai hiệu ứng chồng lên cùng một thẻ.

> **DỪNG LẠI VÀ THỬ.** Mở `src/components/motion/reveal.tsx`, đổi `amount = 0.25` thành `amount = 0.9`, lưu, rồi mở trang `/thong-ke` và cuộn chậm từ trên xuống. Bạn sẽ thấy các khối chỉ hiện lên khi đã gần chạm mép trên màn hình, và cảm giác là trang đuối theo sau chuột. Đổi tiếp thành `0`, cuộn lại: bây giờ mọi thứ đã hiện xong trước khi bạn nhìn tới, và hiệu ứng gần như vô hình. Trả về `0.25`, cuộn lần thứ ba. Bài tập này mất năm phút và dạy nhiều hơn bất cứ đoạn giải thích nào về việc con số đó thật sự làm gì.

---

## 27.4 `Stagger` và `StaggerItem`: variants truyền từ cha xuống con

Bốn thẻ cùng hiện lên một lúc thì mắt không biết nhìn đâu trước. Bốn thẻ hiện lần lượt cách nhau bảy phần trăm giây thì mắt tự đi từ trái sang phải, và bạn vừa gợi ý được thứ tự đọc mà không cần đánh số. Hiệu ứng đó gọi là stagger, và nó là chỗ đầu tiên trong chương bạn gặp một cơ chế thật sự của thư viện chứ không chỉ là vài prop.

```tsx
// src/components/motion/reveal.tsx (tiếp)
/**
 * Hiện lần lượt từng phần tử con.
 *
 * Cách dùng: bọc danh sách bằng `<Stagger>`, và bọc mỗi phần tử bằng
 * `<StaggerItem>`. Framer Motion truyền variant từ cha xuống con tự động, nên
 * con không cần khai báo `initial`/`animate` nữa.
 */
const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(6px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
}

export function Stagger({
  children,
  className,
  amount = 0.15,
  once = true,
}: {
  children: ReactNode
  className?: string
  amount?: number
  once?: boolean
}) {
  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'li' | 'article'
}) {
  const Component = motion[as]
  return (
    <Component className={className} variants={itemVariants}>
      {children}
    </Component>
  )
}
```

**Variants là một bảng tra.** Đây là khái niệm cần nắm chắc, vì phần còn lại của mục dựa hết vào nó. Một object `Variants` ánh xạ *tên trạng thái* sang *bộ giá trị style*. `itemVariants` có hai khoá `hidden` và `show`; tên khoá là do bạn đặt, thư viện không hiểu nghĩa của chúng. Khi bạn viết `animate="show"` thay vì `animate={{ opacity: 1 }}`, bạn đang nói: tra bảng, tìm khoá `show`, dùng giá trị ở đó.

**Chuỗi truyền tên trạng thái.** Chỗ này là cơ chế thật. Ở `Stagger`, thẻ cha khai `initial="hidden"` và `whileInView="show"`. Khi khối cha vào khung nhìn, thư viện đổi trạng thái của cha từ `hidden` sang `show`, rồi **truyền cái tên đó xuống mọi `motion` element nằm bên dưới nó trong cây React**. Mỗi con nhận được chuỗi `"show"`, tra vào bảng variants *của riêng nó*, và chạy tới giá trị tương ứng. Vì vậy `StaggerItem` chỉ cần một dòng `variants={itemVariants}`; nó không khai `initial`, không khai `animate`, không khai `whileInView`.

Cơ chế truyền này giải thích luôn vì sao `hidden: {}` ở `containerVariants` là một object rỗng, và rỗng có chủ đích. Thẻ cha không cần đổi hình dáng gì cả — nó không mờ đi, không dịch chuyển. Vai trò duy nhất của nó là *có một trạng thái tên `hidden`* để chuỗi truyền có chỗ bắt đầu. Xoá dòng đó đi thì thư viện không tìm thấy khoá `hidden` ở cha, chuỗi truyền không khởi động, và các con đứng nguyên ở trạng thái mặc định.

**`staggerChildren` và `delayChildren` nằm ở đâu.** Hai tham số này nằm trong `transition` của trạng thái `show`, và nằm ở cha, không phải ở con. `delayChildren: 0.05` là khoảng chờ trước khi con đầu tiên bắt đầu — năm phần trăm giây, đủ để khối cha kịp ổn định vị trí. `staggerChildren: 0.07` là khoảng cách giữa hai con liên tiếp. Với sáu thẻ, con cuối cùng bắt đầu ở giây thứ 0,40 và vì mỗi con chạy trong 0,6 giây nên toàn bộ chuỗi xong quanh giây thứ nhất. Đó là ngân sách hợp lý cho một khối sáu thẻ. Với hai mươi thẻ thì con cuối bắt đầu ở giây thứ 1,38 — quá lâu, và đó là lý do `Stagger` chỉ được dùng cho những khối ngắn trên trang chủ và trang bảng vàng, không dùng cho feed.

Chế độ hỏng quan trọng nhất của mục này đáng được nói riêng, vì nó là loại lỗi không có thông báo.

> **CHẾ ĐỘ HỎNG.** `Stagger` không chạy, các con hiện luôn không hiệu ứng, console im lặng hoàn toàn. Nguyên nhân gần như luôn là: bạn bọc các `StaggerItem` trong một `<div>` thường để chia lưới. Chuỗi truyền variants đi từ cha xuống con qua các `motion` element; một `<div>` thường ở giữa cắt đứt chuỗi đó, và mọi thứ bên dưới không bao giờ nhận được chữ `"show"`. Sửa theo thứ tự: một, mở React DevTools và kiểm tra cây xem có thẻ HTML thường nào chen giữa `Stagger` và `StaggerItem` không. Hai, nếu cần chia lưới thì đưa `className="grid gap-5 sm:grid-cols-3"` thẳng lên `<Stagger>` chứ đừng thêm một tầng bọc. Ba, nếu bắt buộc phải có tầng giữa, đổi nó thành một `motion.div` mang bảng variants rỗng — một `motion` element vẫn dẫn tên trạng thái đi tiếp.

> **DỪNG LẠI VÀ THỬ.** Mở `reveal.tsx`, đổi `staggerChildren: 0.07` thành `0.3`, lưu, mở trang chủ và cuộn tới khối "Cách hoạt động". Bảy phần trăm giây cho cảm giác cả nhóm cùng đến, chỉ hơi lệch nhau như một làn sóng. Ba phần mười giây cho cảm giác từng thẻ được đếm ra một, hai, ba — chậm tới mức bạn bắt đầu sốt ruột chờ thẻ cuối. Không có con số nào đúng tuyệt đối, nhưng sau khi thử bạn sẽ hiểu vì sao dự án chọn phía nhanh. Nhớ trả lại `0.07` trước khi commit.

---

## 27.5 `SplitText`: tách câu thành từng từ, và cái bẫy dấu tiếng Việt

Trên trang chủ, câu tiêu đề không hiện cả khối. Từng từ trượt lên từ dưới một đường bao vô hình, cách nhau năm mươi lăm phần nghìn giây, tạo cảm giác câu đang được viết ra chứ không phải được dán vào.

```tsx
// src/components/motion/reveal.tsx (tiếp)
/**
 * Tách một câu thành từng chữ rồi cho chúng bay vào lần lượt.
 * Chỉ dùng cho tiêu đề lớn — dùng cho đoạn văn dài sẽ khiến người đọc phải
 * chờ mới đọc được, tức là hiệu ứng đang cản trở nội dung.
 */
export function SplitText({
  text,
  className,
  wordClassName,
  delay = 0,
}: {
  text: string
  className?: string
  wordClassName?: string
  delay?: number
}) {
  const words = text.split(' ')

  return (
    <span className={cn('inline-block', className)}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden pb-[0.12em] align-bottom"
        >
          <motion.span
            className={cn('inline-block', wordClassName)}
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.85,
              delay: delay + index * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
            {index < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
```

**Cấu trúc hai lớp span.** Lớp ngoài có `overflow-hidden`: nó là một cái khung, và thứ gì nằm ngoài khung thì không được vẽ. Lớp trong là `motion.span` bắt đầu ở `y: '110%'`, tức là bị đẩy xuống dưới 110% chiều cao của chính nó — nằm hẳn ngoài khung, nên vô hình. Khi hiệu ứng chạy, lớp trong trượt về `y: '0%'` và chữ như mọc lên từ đường bao dưới. Đây là lý do phải có hai lớp: nếu chỉ có một, chữ sẽ trượt lên từ chỗ nó đè lên dòng bên dưới, và bạn nhìn thấy nó suốt quãng đường.

**`pb-[0.12em]` và dấu tiếng Việt.** Chi tiết này chỉ xuất hiện khi bạn làm sản phẩm tiếng Việt, và nó tốn của tôi một buổi tối. `overflow-hidden` cắt mọi thứ nằm ngoài hộp của lớp ngoài. Hộp đó cao bằng chiều cao dòng của font, mà chiều cao dòng mặc định thường vừa đủ cho chữ Latin không dấu. Chữ tiếng Việt có dấu nằm *dưới* đường cơ sở — nét móc của "ạ", "ọ", "ụ", "ậ", "ợ" — và những nét đó bị cắt cụt. Câu "Mất đồ hôm nay" thì chưa lộ, nhưng bất cứ chữ nào mang dấu nặng đều bị xén đáy, và người đọc chỉ thấy chữ trông "sai sai" mà không chỉ ra được sai ở đâu. Thêm `padding-bottom` bằng 0,12 lần cỡ chữ nới hộp xuống một chút, đủ cho nét móc, rồi cặp với `align-bottom` để phần nới đó không đẩy dòng chữ lệch khỏi hàng.

Đơn vị `em` ở đây quan trọng: `0.12em` nghĩa là 12% cỡ chữ hiện tại, nên nó tự co giãn theo. Tiêu đề 60 pixel được nới 7,2 pixel; tiêu đề phụ 24 pixel được nới 2,9 pixel. Viết `pb-[7px]` thì đúng ở một cỡ chữ và sai ở mọi cỡ còn lại.

**Delay tăng dần.** `delay: delay + index * 0.055` cho từ thứ `n` bắt đầu muộn hơn từ đầu 55 mili giây nhân `n`. Prop `delay` bên ngoài dùng để nối hai dòng tiêu đề: ở `hero.tsx`, dòng thứ hai được gọi với một `delay` lớn hơn để nó bắt đầu sau khi dòng thứ nhất gần xong, thay vì hai dòng chạy chồng lên nhau thành một đám chữ bay loạn.

**Giới hạn dùng.** Comment ở đầu hàm nói rõ: chỉ dùng cho tiêu đề lớn. Lý do là số học đơn giản. Một câu tiêu đề bảy từ mất khoảng 1,18 giây để hiện xong. Một đoạn văn tám mươi từ mất hơn năm giây, và trong năm giây đó người đọc ngồi nhìn chữ bò ra thay vì đọc. Ở tình huống đó hiệu ứng không còn trung tính nữa — nó đang chủ động cản trở nội dung.

**Cái giá về accessibility, nói thẳng.** Có một điểm tốt và một giới hạn cần biết. Điểm tốt: toàn bộ chữ vẫn nằm trong DOM dưới dạng text thật, nên screen reader đọc được bình thường và công cụ tìm kiếm cũng đọc được. Giới hạn: cách tách này an toàn vì nó tách theo *từ*. Nếu bạn tách theo từng ký tự — kiểu hiệu ứng chữ cái bay từng con — thì mỗi ký tự thành một `<span>` riêng, và một số screen reader sẽ đọc rời rạc từng chữ cái thay vì đọc thành từ. Đó là lý do dòng đầu hàm viết `text.split(' ')` chứ không phải `text.split('')`, và đó là ranh giới không nên vượt.

> **ĐÁNH ĐỔI.** `SplitText` biến một chuỗi thành nhiều cặp `<span>` lồng nhau. Câu tiêu đề mười từ sinh ra hai mươi phần tử DOM thay vì một node text. Với hai câu trên trang chủ thì không đáng kể. Với một danh sách hai mươi tiêu đề tin, bạn tạo ra bốn trăm phần tử DOM cho một hiệu ứng mà người dùng chỉ nhìn một lần. Luật của dự án: `SplitText` chỉ được gọi trong `hero.tsx`, và mỗi trang tối đa hai lần. Ở mọi chỗ khác, dùng `Reveal` với `direction="up"` — rẻ hơn nhiều và trả lời cùng một câu hỏi.

---

## 27.6 Vì sao vị trí con trỏ không bao giờ được lưu bằng `useState`

Ba component trong `interactive.tsx` đều phản ứng theo con trỏ chuột. Trước khi đọc code của chúng, phải hiểu một quyết định chung, vì đây là chỗ người mới sai nhiều nhất và là chỗ mà hậu quả không hiện ra ngay.

Cách viết mà ai cũng nghĩ tới đầu tiên trông như thế này:

```tsx
// KHÔNG dùng cách này — viết ra đây để đối chiếu
const [pos, setPos] = useState({ x: 0, y: 0 })

function handleMove(event: React.MouseEvent) {
  setPos({ x: event.clientX, y: event.clientY })
}

return <div onMouseMove={handleMove} style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }} />
```

Đoạn trên chạy. Trên máy của bạn, với một cái thẻ, nó chạy rất mượt. Vấn đề nằm ở thứ bạn không thấy: sự kiện `mousemove` bắn ra mỗi khi chuột dịch một pixel, và trên màn hình 120Hz với chuột gaming, đó là vài trăm lần mỗi giây. Mỗi lần `setPos` được gọi, React đánh dấu component là bẩn, chạy lại hàm component, dựng lại cây phần tử ảo, so với cây cũ, rồi mới ghi vào DOM. Với một `<div>` rỗng thì chuỗi việc đó rẻ. Với một thẻ có ảnh, có badge, có ba dòng chữ và một `<svg>` — tức là một thẻ thật trong LostLink — chuỗi việc đó không còn rẻ nữa, và nó lặp lại vài trăm lần mỗi giây.

Comment ở đầu file nói đúng bản chất:

```tsx
// src/components/motion/interactive.tsx
'use client'

/**
 * src/components/motion/interactive.tsx — những thành phần phản ứng với con trỏ.
 *
 * Ba thứ ở đây đều dùng `useMotionValue` + `useSpring` thay vì `useState`.
 * Khác biệt quan trọng: `useState` làm React render lại toàn bộ component ở
 * mỗi lần chuột dịch một pixel — nghĩa là hàng trăm lần render mỗi giây.
 * `useMotionValue` ghi thẳng vào style của phần tử DOM, bỏ qua React hoàn toàn.
 */

import { useRef, type ReactNode } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { cn } from '@/lib/utils'
```

**`useMotionValue` là gì.** Hình dung một cái bảng trắng gắn trên tường phòng bảo vệ, ghi số phòng đang có người trực. Cách thứ nhất: mỗi lần số đổi, bác bảo vệ họp cả toà nhà lại, thông báo, rồi mọi người tự cập nhật sổ của mình. Cách thứ hai: bác chỉ xoá số cũ và viết số mới lên bảng; ai cần biết thì nhìn bảng. `useState` là cách thứ nhất — React phải "họp" bằng một lần render. `useMotionValue` là cách thứ hai: nó tạo ra một ô chứa giá trị nằm *ngoài* hệ thống state của React. Gọi `x.set(120)` thì thư viện ghi thẳng giá trị mới vào thuộc tính `style.transform` của node DOM tương ứng, ở frame kế tiếp. React không biết chuyện gì vừa xảy ra, và đó chính là điều ta muốn.

**`useSpring` là gì.** Nếu gán giá trị thô vào style, thẻ sẽ bám dính con trỏ chính xác từng pixel — chuyển động chân thật nhưng khô cứng, và nếu chuột giật một cái thì thẻ cũng giật theo. `useSpring` nhận một motion value làm đầu vào và trả về một motion value khác chạy đuổi theo nó theo mô hình lò xo vật lý: có độ cứng, có giảm chấn, có khối lượng. Kết quả là thẻ đuổi theo con trỏ với một chút trễ mềm, và khi con trỏ dừng thì thẻ trượt thêm một chút rồi ổn định.

Ba tham số cần hiểu, vì bạn sẽ phải chỉnh chúng:

| Tham số | Ý nghĩa | Tăng lên thì |
|---|---|---|
| `stiffness` | độ cứng của lò xo | đuổi theo nhanh hơn, gắt hơn |
| `damping` | lực cản, chống dao động | ít nảy hơn, dừng dứt khoát hơn |
| `mass` | khối lượng vật được kéo | ì hơn, trễ nhiều hơn |

`Magnetic` dùng `{ stiffness: 260, damping: 18, mass: 0.5 }`. Đọc bộ ba đó ra tiếng Việt: một vật nhẹ, lò xo khá cứng, cản vừa phải — nghĩa là phản ứng nhanh, có nảy nhẹ, giống một nút bấm có sức sống. `TiltCard` dùng `{ stiffness: 200, damping: 20 }`, mềm hơn và ít nảy hơn, vì một tấm thẻ lớn nảy tưng tưng trông như hỏng chứ không như sống.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Tưởng tượng một lớp học nơi mỗi lần thầy sửa một chữ trên bảng, cả lớp phải chép lại toàn bộ trang vở. Nếu thầy sửa hai trăm chữ trong một phút, cả lớp không làm được gì khác ngoài chép. Cách thứ hai: thầy dán một mảnh giấy nhỏ đè lên đúng chữ cần sửa, và học sinh chỉ liếc mảnh giấy đó. Cùng một lượng thông tin được truyền đi, nhưng công sức chênh nhau hàng trăm lần. Máy tính chạy giao diện cũng gặp đúng lựa chọn đó, mỗi lần bạn di chuột.

---

## 27.7 `Magnetic`: đọc theo cụm dòng

`Magnetic` là hiệu ứng nút bị hút nhẹ về phía con trỏ khi chuột lại gần. Nó dùng trên nút chính của trang chủ, và không dùng ở đâu khác.

```tsx
// src/components/motion/interactive.tsx
/**
 * Nút bị "hút" nhẹ về phía con trỏ khi chuột lại gần.
 * Không dùng cho nút quan trọng trên mobile — ở đó không có con trỏ, và hiệu
 * ứng này biến mất, nên đừng để nó là dấu hiệu duy nhất báo "đây là nút bấm".
 */
export function Magnetic({
  children,
  className,
  strength = 0.32,
}: {
  children: ReactNode
  className?: string
  strength?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const prefersReduced = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 260, damping: 18, mass: 0.5 })
  const springY = useSpring(y, { stiffness: 260, damping: 18, mass: 0.5 })

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength)
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength)
  }

  function reset() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      ref={ref}
      className={cn('inline-block', className)}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {children}
    </motion.div>
  )
}
```

**Bốn dòng khai motion value.** `x` và `y` là hai ô chứa giá trị thô, cập nhật mỗi lần chuột dịch. `springX` và `springY` là hai giá trị đã được làm mềm, và chỉ hai giá trị này mới được gắn vào `style`. Cách tách này quan trọng: bạn ghi vào giá trị thô, thư viện đọc giá trị mềm, và không có lúc nào React phải render lại.

**Ba dòng trong `handleMove` — phép toán trọng tâm.** `rect.left + rect.width / 2` là toạ độ X của tâm phần tử trên màn hình. `event.clientX` là toạ độ X của con trỏ trên màn hình. Hiệu của hai số là khoảng cách ngang từ tâm tới con trỏ: âm khi chuột ở bên trái, dương khi ở bên phải, bằng 0 khi chuột đúng tâm. Nhân với `strength = 0.32` cho ra độ dịch thật sự — một phần ba khoảng cách. Nghĩa là con trỏ ở cách tâm 60 pixel thì nút dịch 19 pixel về phía đó. Đặt `strength = 1` thì nút dính chặt vào con trỏ và không còn cảm giác "bị hút" mà thành "bị kéo lê".

**`if (!rect) return`.** `ref.current` có thể là `null` — ví dụ trong khoảnh khắc component đang bị gỡ khỏi cây. Không có dòng này thì bạn nhận `TypeError: Cannot read properties of null`, và lỗi đó chỉ xuất hiện lúc chuyển trang nhanh nên rất khó tái hiện.

**`reset` gắn với `onMouseLeave`.** Chuột rời khỏi nút thì hai giá trị thô về 0, và `useSpring` lo phần trượt về. Không có dòng này thì nút đứng nguyên ở vị trí lệch cuối cùng, và trang trông như bị hỏng.

**`if (prefersReduced) return` ở đầu `handleMove`.** Đây là tầng phòng thủ đầu tiên trong ba tầng ở mục 27.13. Người bật "giảm chuyển động" vẫn di chuột được, nhưng giá trị không bao giờ được ghi, nên nút đứng yên tuyệt đối.

> **TỪ HỆ THỐNG THẬT.** `Magnetic` chỉ được dùng ở `src/components/home/hero.tsx`, bọc nút "Báo mất đồ" — hành động chính của trang chủ. Nó không xuất hiện ở bất kỳ file nào trong `src/components/item/` hay `src/app/(app)/`. Comment ngay trên hàm giải thích vì sao: trên điện thoại không có con trỏ nên hiệu ứng biến mất hoàn toàn, và một dấu hiệu chỉ tồn tại trên một nửa số thiết bị thì không được phép là dấu hiệu duy nhất cho biết "đây là nút bấm". Nút bên trong vẫn là `<Button variant="primary">` với đủ gradient, bóng đổ và `focus-visible` của Chương 26; `Magnetic` chỉ là lớp thêm.

---

## 27.8 `TiltCard` và một hook bị gọi có điều kiện

Đây là mục quan trọng nhất của chương, không phải vì hiệu ứng nghiêng thẻ, mà vì một lỗi thật đã nằm trong file này và đã được sửa. Lỗi đó thuộc loại mà TypeScript không bắt được, trình duyệt không báo, và trang vẫn chạy đúng trong phần lớn thời gian.

Trước hết là bản đang chạy, chép nguyên văn:

```tsx
// src/components/motion/interactive.tsx
/**
 * Thẻ nghiêng theo vị trí con trỏ, kèm một vệt sáng chạy theo.
 * Dùng cho card nội dung lớn, không dùng cho danh sách hàng chục thẻ — nghiêng
 * đồng loạt sẽ thành nhiễu chứ không còn là điểm nhấn.
 */
export function TiltCard({
  children,
  className,
  max = 8,
  glare = true,
}: {
  children: ReactNode
  className?: string
  max?: number
  glare?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const prefersReduced = useReducedMotion()

  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)

  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), {
    stiffness: 200,
    damping: 20,
  })
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), {
    stiffness: 200,
    damping: 20,
  })
  const glareX = useTransform(px, (v) => `${v * 100}%`)
  const glareY = useTransform(py, (v) => `${v * 100}%`)

  // Tinh o day, khong tinh trong JSX. Ban dau `useTransform` nay nam ngay trong
  // thuoc tinh `style` cua khoi `{glare && ...}` — tuc la mot hook chi duoc goi
  // khi dieu kien dung. React yeu cau moi hook phai duoc goi dung so lan va
  // dung thu tu o MOI lan render; goi co dieu kien la mot loi that, khong phai
  // chuyen phong cach.
  const glareBackground = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(320px circle at ${gx} ${gy}, oklch(1 0 0 / 0.12), transparent 65%)`,
  )

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    px.set((event.clientX - rect.left) / rect.width)
    py.set((event.clientY - rect.top) / rect.height)
  }

  function reset() {
    px.set(0.5)
    py.set(0.5)
  }

  return (
    <motion.div
      ref={ref}
      className={cn('preserve-3d relative', className)}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {children}
      {glare && !prefersReduced && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glareBackground }}
        />
      )}
    </motion.div>
  )
}
```

### `useTransform`: một cái máy đổi đơn vị

`px` và `py` chứa vị trí con trỏ đã được chuẩn hoá về khoảng từ 0 đến 1: `0` là mép trái (hoặc mép trên), `1` là mép phải (hoặc mép dưới), `0.5` là chính giữa. Đó là hai con số thô, và không con số nào trong hai cái đó là thứ CSS cần.

`useTransform` là cái máy đổi từ giá trị thô sang giá trị dùng được. Nó có hai dạng gọi, và file này dùng cả hai.

Dạng thứ nhất là ánh xạ khoảng: `useTransform(py, [0, 1], [max, -max])`. Đọc ra tiếng Việt: khi `py` chạy từ 0 tới 1 thì kết quả chạy từ `max` tới `-max`, nội suy tuyến tính ở giữa. Với `max = 8`, chuột ở mép trên cho `rotateX = 8` độ, chuột ở mép dưới cho `-8` độ. Dấu bị đảo có chủ đích: chuột ở phía trên thì mép trên của thẻ phải nghiêng *về phía người xem*, và trong hệ toạ độ 3D của CSS thì đó là góc dương.

Dạng thứ hai là hàm biến đổi, dòng `const glareX = useTransform(px, ...)` trong file. Nó nhận số 0,42 và trả về chuỗi `"42%"`. CSS không hiểu số 0,42, nó hiểu `42%`.

Dạng thứ ba xuất hiện ở `glareBackground`: đầu vào là *một mảng* motion value, và hàm nhận vào một mảng giá trị. Kết quả là một chuỗi `radial-gradient(...)` hoàn chỉnh, dựng lại mỗi khi một trong hai đầu vào đổi. Vệt sáng vì thế bám theo con trỏ.

### Lỗi thật: hook nằm trong nhánh điều kiện

Bản đầu tiên của file này không có biến `glareBackground`. Thay vào đó, `useTransform` được gọi thẳng trong thuộc tính `style` của khối JSX có điều kiện, đại ý như sau:

```tsx
// BẢN CŨ — có lỗi. Không chép vào dự án.
      {glare && !prefersReduced && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] ..."
          style={{
            background: useTransform(
              [glareX, glareY],
              ([gx, gy]) => `radial-gradient(320px circle at ${gx} ${gy}, ...)`,
            ),
          }}
        />
      )}
```

Nhìn thì hợp lý: tính ngay tại chỗ dùng, không tạo biến trung gian, ít dòng hơn. Nhưng `useTransform` là một hook, và dòng đó chỉ chạy khi `glare && !prefersReduced` đúng. Khi biểu thức đó sai, JavaScript dừng ngay ở toán tử `&&` và không bao giờ vào phần JSX bên phải — nghĩa là hook không được gọi ở lần render đó.

**Vì sao chuyện đó là lỗi.** React không hề lưu tên hook. Nó chỉ đếm. Ở mỗi lần render của một component, React duyệt các lời gọi hook theo đúng thứ tự xuất hiện và cất kết quả vào một danh sách theo số thứ tự: hook thứ nhất, hook thứ hai, hook thứ ba. Lần render sau, nó đọc lại danh sách đó cũng theo số thứ tự. Toàn bộ cơ chế dựa trên một giả định duy nhất: **số lượng và thứ tự các lời gọi hook giống hệt nhau ở mọi lần render.**

Hình ảnh đời thường cho chuyện này là dãy tủ gửi đồ ở siêu thị không có khoá, chỉ có số. Bạn vào cửa, nhân viên đưa tủ số 1 cho cái cặp, tủ số 2 cho cái mũ, tủ số 3 cho túi sách. Ra về, bạn lấy theo số. Bây giờ giả sử lần thứ hai bạn vào, bạn không mang cái mũ. Nhân viên vẫn phát số theo thứ tự: tủ 1 cho cặp, tủ 2 cho **túi sách**. Lúc lấy đồ, hệ thống đưa cho bạn thứ nằm ở tủ 2 — cái mũ của lần trước — trong khi bạn đang chờ túi sách. Không ai nói dối, không ai làm sai quy trình, nhưng mọi thứ lệch đi một ô kể từ chỗ bạn bỏ qua một món.

React hỏng đúng theo cách đó. Khi `glare` là `false` ở một lần render và `true` ở lần sau, số lời gọi hook đổi, và mọi hook đứng sau vị trí đó nhận nhầm ô nhớ của hook khác. Triệu chứng không phải là một thông báo lỗi rõ ràng mà là những chuyện vô lý: một `useSpring` bỗng trả về giá trị của một `useTransform`, thẻ đứng im trong khi vệt sáng vẫn chạy, hoặc React ném ra `Rendered fewer hooks than expected` ở giữa một tương tác.

**Vì sao lỗi này khó thấy.** Trong LostLink, `glare` mặc định là `true` và `prefersReduced` gần như luôn là `false` trên máy dev. Điều kiện đúng ở mọi lần render, số hook không đổi, và trang chạy hoàn hảo. Lỗi chỉ lộ ra ở đúng hai tình huống: khi ai đó gọi `<TiltCard glare={false}>`, và khi người dùng bật "giảm chuyển động" — tức là nhóm người dùng mà cả cơ chế này sinh ra để phục vụ.

**Cách sửa.** Kéo lời gọi hook lên thân component, nơi nó chạy vô điều kiện ở mọi lần render, rồi ở JSX chỉ còn đọc biến. Đó chính xác là những gì bản hiện tại làm: `glareBackground` được tính ở dòng 101–105, và khối `{glare && !prefersReduced && ...}` chỉ dùng lại nó. Hook luôn chạy; thứ có điều kiện chỉ còn là việc *có vẽ ra cái div hay không*. Một giá trị được tính mà không được dùng thì chi phí gần bằng không, còn một hook bị bỏ qua thì phá cả component.

> **CHẾ ĐỘ HỎNG.** Bạn gặp `React has detected a change in the order of Hooks called by TiltCard` hoặc `Rendered fewer hooks than expected`. Sửa theo thứ tự: một, mở file bị nêu tên trong thông báo và tìm mọi chữ `use...` nằm sau một `if`, sau một `&&`, sau một `? :`, bên trong một `for`, hoặc bên trong một hàm callback. Hai, kéo từng lời gọi đó lên đầu thân component, gán vào một biến. Ba, nếu bạn cần một hook chỉ khi có điều kiện, hãy tách phần đó thành một component con riêng — component con thì được phép render có điều kiện, chỉ hook thì không. Bốn, bật quy tắc `react-hooks/rules-of-hooks` trong ESLint; nó bắt gần hết loại lỗi này ngay lúc gõ. Dự án đã bật, và chính nó là thứ đã tìm ra lỗi ở file này.

> **DỪNG LẠI VÀ THỬ.** Mở `interactive.tsx`, tạm thời đưa lời gọi `useTransform` của `glareBackground` xuống trong khối `{glare && ...}` như bản cũ ở trên. Chạy `npm run lint`. ESLint in ra `React Hook "useTransform" is called conditionally. React Hooks must be called in the exact same order in every component render.` Đọc kỹ câu đó — nó mô tả chính xác cơ chế tủ gửi đồ vừa nói. Rồi hoàn tác, chạy lại `npm run lint` để thấy nó im. Năm phút này đáng hơn một chương lý thuyết về hook.

---

## 27.9 `Spotlight`: khi nào chọn hiệu ứng rẻ hơn

`Spotlight` làm một việc nghe gần giống `TiltCard`: một vệt sáng đi theo con trỏ bên trong thẻ. Khác biệt nằm ở thứ nó *không* làm.

```tsx
// src/components/motion/interactive.tsx
/**
 * Vệt sáng đi theo con trỏ bên trong một thẻ. Nhẹ hơn TiltCard vì không
 * đụng tới transform, nên dùng được cho cả danh sách dài.
 */
export function Spotlight({
  children,
  className,
  size = 380,
}: {
  children: ReactNode
  className?: string
  size?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(-9999)
  const y = useMotionValue(-9999)

  const background = useTransform(
    [x, y],
    ([mx, my]) =>
      `radial-gradient(${size}px circle at ${mx}px ${my}px, oklch(0.62 0.2 272 / 0.16), transparent 72%)`,
  )

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    x.set(event.clientX - rect.left)
    y.set(event.clientY - rect.top)
  }

  return (
    <div
      ref={ref}
      className={cn('group relative', className)}
      onMouseMove={handleMove}
      onMouseLeave={() => {
        x.set(-9999)
        y.set(-9999)
      }}
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      {children}
    </div>
  )
}
```

**Giá trị khởi tạo `-9999`.** Con số đó không có nghĩa gì ngoài "ở rất xa, ngoài màn hình". Nếu khởi tạo bằng 0 thì vệt sáng nằm sẵn ở góc trên bên trái và loé lên một nhịp khi lớp phủ chuyển sang `opacity-100`. Cùng giá trị đó được dùng lại ở `onMouseLeave` để đẩy vệt sáng ra ngoài khi chuột rời đi. Một hằng số thô như vậy đáng bị nghi ngờ trong code nghiệp vụ, nhưng ở đây nó rõ ràng và không gây hiểu nhầm.

**Thẻ ngoài là `<div>` thường, không phải `motion.div`.** Chi tiết dễ bỏ qua nhưng nói lên toàn bộ ý đồ. Thẻ ngoài không có thuộc tính nào cần animate, nên nó không cần thư viện quản lý. Chỉ lớp phủ bên trong mới là `motion.div`, và thứ duy nhất thay đổi trên nó là `background`.

**Vì sao rẻ hơn `TiltCard`.** `TiltCard` đổi `rotateX` và `rotateY`, tức là đổi `transform` của cả khối. Trình duyệt phải tính lại phép biến đổi 3D cho khối đó cùng mọi thứ bên trong nó, mỗi frame. `Spotlight` chỉ đổi `background` của một lớp phủ trong suốt nằm đè lên trên — không có phần tử nào bị dịch chuyển, không có phép chiếu 3D nào. Với một thẻ thì khác biệt không đo được. Với một danh sách ba mươi thẻ mà chuột đang lướt qua, khác biệt là giữa mượt và giật.

**Cặp `group` và `group-hover:opacity-100`.** Lớp phủ luôn tồn tại trong DOM với `opacity-0`. Khi chuột vào thẻ cha mang class `group`, Tailwind bật `opacity-100` cho lớp phủ, và `transition-opacity duration-300` lo phần chuyển dần. Vệt sáng vì thế mờ vào rồi mờ ra thay vì bật tắt. Toàn bộ phần này do CSS lo, không tốn một dòng JavaScript nào — đúng nguyên tắc của Chương 25: cái gì CSS làm được thì đừng đưa cho JavaScript.

---

## 27.10 `Counter`: `animate()`, và cái bẫy hydration mismatch

Trang chủ có bốn con số đọc thẳng từ database: số món đồ đã trả, số tin đang mở, số người tham gia, tỉ lệ trả thành công. Chúng chạy từ 0 lên giá trị thật khi cuộn tới.

```tsx
// src/components/motion/counter.tsx
'use client'

/**
 * src/components/motion/counter.tsx — số chạy từ 0 lên giá trị thật.
 *
 * Dùng cho các con số trên trang chủ. Con số nhảy lên có tác dụng thật: nó
 * kéo mắt về đúng chỗ ta muốn người đọc nhìn. Nhưng nó chỉ nên chạy **một lần**
 * khi cuộn tới, không lặp lại, và phải xong trong khoảng một giây rưỡi.
 *
 * Chi tiết dễ bỏ sót: chuỗi hiển thị được định dạng theo `vi-VN` (dấu chấm
 * ngăn nghìn). Nếu để `toLocaleString()` không tham số, server và client có thể
 * chọn locale khác nhau và React sẽ báo hydration mismatch.
 */

import { useEffect, useRef, useState } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export function Counter({
  value,
  className,
  duration = 1.4,
  decimals = 0,
  suffix = '',
  prefix = '',
}: {
  value: number
  className?: string
  duration?: number
  decimals?: number
  suffix?: string
  prefix?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const prefersReduced = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    // Người bật "giảm chuyển động" không chạy animation nào cả, nên effect này
    // không có việc gì để làm — giá trị đã được lấy thẳng lúc render bên dưới.
    if (!inView || prefersReduced) return

    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest),
    })
    return () => controls.stop()
  }, [inView, value, duration, prefersReduced])

  // Giá trị hiển thị được tính trong lúc render, không gán bằng setState trong
  // effect. Nhờ vậy bản không-animation hiện đúng số ngay ở lần vẽ đầu tiên,
  // thay vì hiện 0 rồi mới nhảy.
  const shown = prefersReduced || !inView ? (prefersReduced ? value : display) : display

  const formatted = new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(shown)

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
```

**`useInView` khác gì `whileInView`.** `whileInView` là một prop của `motion` element và nó tự chạy animation. `useInView` là hook trả về một giá trị boolean: phần tử gắn `ref` này đã vào khung nhìn chưa. Ở đây ta cần boolean, vì thứ phải chạy không phải là style mà là một con số trong state. `amount: 0.6` nghĩa là phải thấy 60% con số mới bắt đầu đếm — cao hơn `0.25` của `Reveal`, vì một con số đang chạy mà người dùng chưa nhìn tới là một hiệu ứng bị phí.

**`animate(0, value, {...})` là hàm, không phải hook.** Nó không gắn vào một phần tử DOM nào cả; nó chỉ chạy một giá trị số từ 0 tới `value` theo thời gian và gọi `onUpdate` ở mỗi frame. Đây là chỗ hiếm hoi trong chương mà `setState` được gọi liên tục theo frame, và nó được chấp nhận vì component này chỉ chứa vài node text, không phải một cái thẻ có ảnh.

**`return () => controls.stop()`.** Hàm dọn dẹp của effect. Nếu người dùng rời trang giữa chừng, `animate` vẫn còn lịch chạy và vẫn gọi `setDisplay` trên một component đã bị gỡ. Gọi `stop()` cắt đứt chuyện đó. Bỏ dòng này thì bạn rò rỉ một vòng lặp animation mỗi lần vào ra trang, và trên một phiên duyệt web dài, chúng cộng dồn.

**Vì sao giá trị hiển thị được tính trong lúc render.** Comment ở dòng 52–54 nói thẳng: *"Giá trị hiển thị được tính trong lúc render, không gán bằng setState trong effect."* Cách sai mà ai cũng nghĩ ra là thêm một effect kiểu `if (prefersReduced) setDisplay(value)`. Cách đó chạy đúng nhưng tốn một lần vẽ thừa: React vẽ lần đầu với `display = 0` — người dùng thấy số 0 — rồi effect chạy, rồi vẽ lại với số thật. Trên máy chậm, con số nháy một cái từ 0 sang giá trị thật, và với người đã yêu cầu giảm chuyển động thì cú nháy đó chính là thứ họ muốn tránh. Dòng `const shown = ...` giải quyết bằng cách suy ra giá trị ngay trong thân hàm component: nếu người dùng giảm chuyển động thì lấy thẳng `value`, còn lại thì lấy `display`. Không có render thừa, và lần vẽ đầu tiên đã đúng.

Quy tắc chung rút ra được, và nó vượt xa component này: **thứ gì suy được từ props và state hiện có thì tính trong lúc render, đừng lưu thành state rồi đồng bộ bằng effect.** Bạn sẽ gặp lại đúng quy tắc này ở mục 30.9, dưới một dạng khác và với hậu quả lớn hơn.

### Cái bẫy `toLocaleString()`

Đây là lỗi thật, và nó thuộc loại chỉ hiện ra trên máy người khác.

Cách viết ngắn nhất để định dạng số có dấu ngăn nghìn là `value.toLocaleString()`. Không tham số, nghĩa là "dùng locale mặc định của môi trường". Và đó chính là vấn đề: LostLink có hai môi trường chạy cùng một đoạn code.

Server Node.js dựng ra HTML đầu tiên. Locale mặc định của nó phụ thuộc biến môi trường của máy chủ — trên Vercel thường là `en-US`, cho ra `1,284`. Trình duyệt của người dùng dựng lại cây React từ HTML đó, và locale mặc định của nó là ngôn ngữ hệ điều hành — một học sinh Việt Nam thường có `vi-VN`, cho ra `1.284`. Hai chuỗi khác nhau ở đúng một ký tự.

React so HTML nhận từ server với cây nó vừa dựng, thấy lệch, và báo hydration mismatch — quá trình "gắn" logic React vào HTML có sẵn thất bại. Trong Next.js, hậu quả là React vứt HTML của server đi và dựng lại toàn bộ nhánh đó ở client, kèm một cảnh báo đỏ trong console. Trang vẫn hiện đúng, nên rất dễ bỏ qua; thứ mất đi là lợi ích của việc render sẵn ở server.

Cách sửa nằm ngay trong code: `new Intl.NumberFormat('vi-VN', {...})`. Truyền locale tường minh thì hai môi trường cho ra cùng một chuỗi, vì không còn chỗ nào để chúng khác nhau. Cùng lý do đó, `formatDateTime` trong `src/lib/format.ts` cũng truyền `'vi-VN'` tường minh — Chương 32 kể một lỗi khác của chính hàm đó.

**`tabular-nums`.** Class Tailwind bật tính năng `font-variant-numeric: tabular-nums` của font: mọi chữ số chiếm cùng một bề rộng. Không có nó, số `1` hẹp hơn số `8`, và khi con số đang chạy thì bề rộng cả cụm co giãn liên tục, kéo theo mọi thứ bên cạnh nhấp nhô. Một class, một vấn đề biến mất.

> **CHẾ ĐỘ HỎNG.** Console hiện `Hydration failed because the server rendered text didn't match the client` hoặc `Text content did not match. Server: "1,284" Client: "1.284"`. Sửa theo thứ tự. Một, đọc chính thông báo — Next.js in ra cả chuỗi của server lẫn chuỗi của client, và cặp đó thường chỉ ra ngay thủ phạm. Hai, tìm trong file mọi lời gọi `toLocaleString()`, `toLocaleDateString()`, `Intl.*` không có tham số locale, và truyền `'vi-VN'` vào. Ba, tìm `new Date()`, `Date.now()`, `Math.random()` dùng thẳng lúc render — chúng cho kết quả khác nhau ở hai môi trường theo cùng một kiểu. Bốn, nếu giá trị thật sự chỉ biết được ở trình duyệt (theme trong `localStorage`, chẳng hạn), dùng `useMounted` ở mục 27.11 thay vì cố ép hai bên bằng nhau.

---

## 27.11 `useMounted`: hỏi "đã ở trình duyệt chưa" cho đúng cách

Có một nhóm giá trị mà server không thể biết trước: theme người dùng chọn nằm trong `localStorage`, kích thước cửa sổ, múi giờ thật của máy. Render thẳng theo những giá trị đó chắc chắn gây hydration mismatch, vì server chỉ có thể đoán.

Cách xử lý phổ biến là vẽ một bản trung tính ở lần render đầu, rồi đổi sang bản thật sau khi component đã chạy ở trình duyệt. Dự án gói cách đó thành một hook:

```ts
// src/hooks/use-mounted.ts
'use client'

/**
 * src/hooks/use-mounted.ts — "component đã chạy ở trình duyệt chưa?"
 *
 * Cần cho những chỗ mà server không thể biết trước kết quả: theme người dùng
 * chọn nằm trong `localStorage`, và biểu đồ phải đổi bảng màu theo theme đó.
 * Render thẳng theo giá trị chưa biết sẽ gây hydration mismatch — HTML server
 * gửi xuống khác HTML React dựng lại ở trình duyệt.
 *
 * ── Vì sao không dùng `useState(false)` + `useEffect(() => setMounted(true))` ──
 * Cách đó chạy đúng, và là cách phổ biến nhất trên mạng. Nhưng nó gọi setState
 * ngay trong thân effect, tức là ép React render lần thứ hai ngay sau lần đầu.
 * `useSyncExternalStore` diễn đạt đúng ý hơn: "giá trị này đến từ bên ngoài
 * React, và server với client có hai câu trả lời khác nhau cho nó".
 *
 * Tham số thứ hai là snapshot ở client, tham số thứ ba là snapshot ở server.
 * Store không bao giờ phát tín hiệu thay đổi, nên `subscribe` trả về một hàm
 * huỷ rỗng.
 */

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
}
```

Ba dòng hằng số ở giữa là toàn bộ nội dung, và mỗi dòng trả lời một câu hỏi mà `useSyncExternalStore` đặt ra. `subscribe` là "làm sao báo cho tôi khi giá trị đổi" — ở đây giá trị không bao giờ đổi, nên hàm đăng ký không làm gì và trả về một hàm huỷ rỗng. `getClientSnapshot` là "giá trị hiện tại ở trình duyệt là gì" — luôn là `true`. `getServerSnapshot` là "giá trị lúc render ở server là gì" — luôn là `false`.

Kết quả: lần render đầu tiên, ở cả server lẫn ở bước hydration của client, hook trả về `false`, nên hai bên dựng ra cùng một HTML và không có mismatch. Ngay sau khi hydration xong, React đọc lại snapshot phía client, thấy `true`, và render lại phần phụ thuộc vào nó.

Cách viết `useState(false)` cộng `useEffect` cho kết quả giống hệt về mặt hành vi. Chọn `useSyncExternalStore` là chọn cách *diễn đạt* đúng hơn: bạn đang khai báo rằng giá trị này đến từ bên ngoài React và hai môi trường có hai câu trả lời, chứ không phải bạn đang ép React render lần hai vì lý do gì đó. Với React 19 và cơ chế render đồng thời, cách khai báo đúng cũng cho React nhiều thông tin hơn để lập lịch.

> **TỪ HỆ THỐNG THẬT.** `useMounted` được dùng ở các component biểu đồ trong `src/components/admin/` và ở chỗ đọc theme, chính xác vì lý do comment nêu: bảng màu của `recharts` phải đổi theo dark mode, mà theme lại nằm trong `localStorage` — thứ server không đọc được. Đây là hook thứ hai trong `src/hooks/` được viết ra để thay cho một pattern effect lặp lại; hook còn lại là `use-action-result.ts`, thay cho chín bản sao của cùng một effect xử lý kết quả Server Action, và Chương 31 nói kỹ về nó.

---

## 27.12 `backdrop.tsx`: canvas 2D thay vì DOM, và vì sao

Nền động của trang chủ có ba lớp chồng lên nhau, và chúng dùng hai kỹ thuật hoàn toàn khác nhau. Hiểu vì sao chúng khác nhau là mục đích của mục này.

```tsx
// src/components/motion/backdrop.tsx
'use client'

/**
 * src/components/motion/backdrop.tsx — nền động của trang.
 *
 * Ba lớp chồng lên nhau, mỗi lớp làm một việc:
 *   Aurora    ba khối màu mờ trôi chậm — tạo chiều sâu
 *   GridField lưới kỹ thuật mờ dần ở rìa — tạo cảm giác bản đồ
 *   Particles các chấm sáng nối nhau khi ở gần — tạo cảm giác "hệ thống đang chạy"
 *
 * Particles vẽ bằng canvas 2D thay vì DOM. Lý do: 60 phần tử DOM cùng dịch
 * chuyển mỗi frame sẽ khiến trình duyệt phải tính lại layout liên tục. Canvas
 * chỉ vẽ pixel, không đụng tới DOM, nên chạy mượt cả trên điện thoại tầm trung.
 */

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export function Aurora({ className, intensity = 1 }: { className?: string; intensity?: number }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ opacity: intensity }}
    >
      <div
        className="animate-aurora absolute -top-[30%] -left-[15%] h-[70vh] w-[70vh] rounded-full blur-[120px]"
        style={{ background: 'var(--aurora-1)' }}
      />
      <div
        className="animate-aurora absolute top-[10%] right-[-20%] h-[60vh] w-[60vh] rounded-full blur-[120px]"
        style={{ background: 'var(--aurora-2)', animationDelay: '-9s' }}
      />
      <div
        className="animate-aurora absolute bottom-[-25%] left-[25%] h-[55vh] w-[55vh] rounded-full blur-[130px]"
        style={{ background: 'var(--aurora-3)', animationDelay: '-17s' }}
      />
    </div>
  )
}
```

**`Aurora` không dùng `motion` chút nào.** Ba khối tròn mờ chỉ mang class `animate-aurora`, và toàn bộ chuyển động do CSS lo:

```css
/* src/app/globals.css (trích) */
  --animate-aurora: aurora 26s ease-in-out infinite;

@keyframes aurora {
  0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.55; }
  33% { transform: translate3d(6%, -5%, 0) scale(1.12); opacity: 0.8; }
  66% { transform: translate3d(-5%, 4%, 0) scale(0.94); opacity: 0.45; }
}
```

Đây là lựa chọn có chủ ý và nó nên là mặc định của bạn. Một animation CSS chạy vòng lặp vô hạn được trình duyệt đưa xuống compositor — tầng chỉ lo dịch chuyển và pha trộn các lớp đã vẽ sẵn — và nó chạy được cả khi luồng JavaScript đang bận. Cùng hiệu ứng đó viết bằng JavaScript sẽ khựng mỗi lần có tác vụ nặng. Cả `translate3d` lẫn `opacity` đều thuộc nhóm compositor xử lý được, nên không có phép tính lại bố cục nào.

**`animationDelay: '-9s'` — số âm.** Ba khối dùng chung một keyframe 26 giây. Nếu cùng bắt đầu ở giây 0, chúng trôi đồng bộ như ba cái đèn nháy cùng nhịp, và mắt nhận ra ngay đó là hiệu ứng máy móc. Delay âm nghĩa là "coi như animation đã chạy được 9 giây rồi" — nó bắt đầu ngay lập tức nhưng ở giữa chu kỳ. Ba khối lệch pha nhau, và tổng thể trông như chuyển động tự nhiên. Delay dương thì ngược lại: khối thứ hai đứng im 9 giây rồi mới bắt đầu, và 9 giây đầu tiên của trang chủ trông như bị hỏng.

**`GridField` không có JavaScript nào cả.**

```tsx
// src/components/motion/backdrop.tsx (tiếp)
export function GridField({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_35%,transparent_100%)]',
        className,
      )}
    />
  )
}
```

`bg-grid` là một class tự viết trong `globals.css` vẽ lưới bằng hai `linear-gradient` chồng nhau. `mask-image` là phần đáng học: nó dùng một gradient làm mặt nạ, chỗ nào trong gradient là đen thì nội dung hiện rõ, chỗ nào trong suốt thì nội dung bị che. Kết quả là lưới đậm ở phía trên giữa và tan dần về các rìa, nên nó không cắt ngang chữ ở cuối màn hình. Không có mặt nạ, lưới chạy đều tới mép và giao diện trông như giấy kẻ ô.

### `Particles`: vì sao canvas

`Particles` vẽ 56 chấm sáng trôi chậm, nối chúng bằng đường mờ khi ở gần nhau, và cho chúng né con trỏ. Nếu làm bằng DOM, mỗi chấm là một `<div>`, và mỗi frame bạn phải ghi `style.transform` cho 56 phần tử cộng với vẽ hàng trăm đường nối — thứ mà DOM gần như không làm được. Trình duyệt phải kiểm tra lại vị trí, vùng phủ và thứ tự chồng của 56 phần tử, sáu mươi lần mỗi giây.

Canvas đảo ngược mô hình đó. Bạn có một tấm toan duy nhất — đúng một phần tử DOM — và bạn ra lệnh vẽ pixel lên nó. Trình duyệt không cần biết có bao nhiêu chấm; với nó, cả tấm toan chỉ là một hình ảnh.

```tsx
// src/components/motion/backdrop.tsx (trích phần vẽ)
    function draw() {
      ctx!.clearRect(0, 0, width, height)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1

        // Hạt né con trỏ chuột. Chi tiết nhỏ nhưng làm trang "có phản ứng".
        const dx = p.x - pointer.x
        const dy = p.y - pointer.y
        const distance = Math.hypot(dx, dy)
        if (distance < 90 && distance > 0.001) {
          p.x += (dx / distance) * 0.9
          p.y += (dy / distance) * 0.9
        }

        ctx!.beginPath()
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx!.fillStyle = `rgba(${color}, 0.55)`
        ctx!.fill()
      }

      // Nối hai hạt ở gần nhau bằng một đường mờ dần theo khoảng cách.
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]!
          const b = particles[j]!
          const distance = Math.hypot(a.x - b.x, a.y - b.y)
          if (distance > linkDistance) continue
          ctx!.beginPath()
          ctx!.moveTo(a.x, a.y)
          ctx!.lineTo(b.x, b.y)
          ctx!.strokeStyle = `rgba(${color}, ${0.16 * (1 - distance / linkDistance)})`
          ctx!.lineWidth = 1
          ctx!.stroke()
        }
      }

      frame = requestAnimationFrame(draw)
    }
```

**Vòng lặp thứ nhất — cập nhật và vẽ từng hạt.** `p.x += p.vx` dịch hạt theo vận tốc của nó. Hai dòng `if` sau đó là phép bật tường: chạm mép thì đổi dấu vận tốc, nên hạt nảy ngược lại thay vì đi mất. Khối `if (distance < 90)` đẩy hạt ra xa con trỏ theo đúng hướng nối tâm, với `dx / distance` là vector đơn vị. `distance > 0.001` chặn phép chia cho 0 khi con trỏ trùng đúng tâm hạt.

**Vòng lặp thứ hai — nối các cặp gần nhau.** Hai vòng `for` lồng nhau với `j = i + 1` duyệt mỗi cặp đúng một lần. Với 56 hạt, đó là 1.540 cặp mỗi frame; phần lớn bị `continue` loại ngay sau một phép `Math.hypot`. Độ mờ của đường nối tỉ lệ nghịch với khoảng cách: `0.16 * (1 - distance / linkDistance)` cho đường đậm nhất khi hai hạt sát nhau và tan hẳn khi vừa chạm ngưỡng, nên không có đường nào bật tắt đột ngột.

**`requestAnimationFrame(draw)` ở cuối hàm.** Đây là cách trình duyệt cho phép bạn đăng ký "gọi tôi ngay trước lần vẽ màn hình tiếp theo". Nó tự đồng bộ với tần số quét màn hình, và quan trọng hơn, nó *dừng* khi tab bị ẩn — nghĩa là hiệu ứng không ăn pin khi người dùng chuyển sang tab khác. `setInterval(draw, 16)` thì không có tính chất đó.

**Ba chi tiết nhỏ đáng để ý ở phần còn lại của file.** Thứ nhất, `const dpr = Math.min(window.devicePixelRatio || 1, 2)`: màn hình Retina có mật độ điểm ảnh gấp đôi hoặc gấp ba, nên canvas phải lớn hơn theo tỉ lệ đó rồi mới co lại bằng CSS, không thì hình bị vỡ. Chặn ở 2 vì gấp ba chỉ tốn thêm 125% số pixel phải vẽ mà mắt gần như không phân biệt được. Thứ hai, trong hàm `seed`, dòng comment *"Giảm số hạt trên màn hình nhỏ: điện thoại vừa yếu hơn vừa ít chỗ hơn"* cắt số hạt còn 45% khi bề rộng dưới 640 pixel. Thứ ba, hàm dọn dẹp của effect gọi `cancelAnimationFrame`, `observer.disconnect()` và gỡ hai listener trên `window`; thiếu bất kỳ dòng nào trong đó là một rò rỉ, và rò rỉ vòng lặp animation thì cộng dồn qua mỗi lần chuyển trang.

> **ĐÁNH ĐỔI.** Canvas rẻ về hiệu năng nhưng đắt về mọi thứ khác. Nội dung trên canvas không tồn tại trong DOM, nên screen reader không đọc được, công cụ tìm kiếm không thấy, người dùng không bôi đen được, và bạn không thể kiểm tra nó bằng test tìm phần tử theo vai trò. Với `Particles` thì cái giá đó bằng không, vì nó là trang trí thuần tuý và đã được gắn `aria-hidden`. Nhưng đừng vẽ biểu đồ thống kê hay bản đồ trường bằng canvas theo cùng lý lẽ — LostLink vẽ bản đồ bằng SVG chính vì mỗi phòng phải là một phần tử bấm được, có nhãn, và đọc được bằng bàn phím.

---

## 27.13 `useReducedMotion`: ba tầng phòng thủ, không phải một

Trong cài đặt của Windows, macOS, iOS và Android đều có một công tắc tên đại ý "Giảm chuyển động". Người bật nó thường có lý do y tế: rối loạn tiền đình, chứng đau nửa đầu, hoặc mẫn cảm với chuyển động thị giác. Với họ, một khối màu trôi ngang màn hình không phải là hiệu ứng đẹp mà là nguyên nhân gây buồn nôn.

Trình duyệt phơi bày công tắc đó ra cho web qua media query `prefers-reduced-motion: reduce`. LostLink tôn trọng nó ở ba tầng độc lập, và ba tầng đó không thừa — mỗi tầng bắt một loại chuyển động mà hai tầng kia không với tới.

**Tầng một — CSS, chặn mọi animation khai bằng CSS.**

```css
/* src/app/globals.css (trích) */
  /**
   * Người bật "giảm chuyển động" trong cài đặt hệ điều hành thường có lý do
   * y tế: chuyển động lớn gây chóng mặt hoặc buồn nôn. Tắt gần như toàn bộ
   * animation cho họ, và giữ lại phần đổi màu vì nó không gây hại.
   */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
```

Khối này phủ lên mọi phần tử, kể cả những phần tử do thư viện bên thứ ba sinh ra. Chú ý cách viết: thời lượng bị ép về 0,01 mili giây chứ không phải `animation: none`. Khác biệt tinh tế nhưng thật — đặt `none` thì một số animation không bao giờ đạt tới trạng thái cuối và phần tử kẹt ở hình dáng ban đầu, có khi là `opacity: 0`, tức là vô hình. Ép thời lượng về gần 0 thì animation vẫn chạy tới đích, chỉ là tức thì.

Tầng này bắt được `Aurora`, `ScanLine`, `OdometerNumber` và mọi `transition-*` của Tailwind. Nó không bắt được thứ gì do JavaScript ghi thẳng vào `style`.

**Tầng hai — `useReducedMotion()` ở đầu handler.** Trong `Magnetic` và `TiltCard`, dòng `if (prefersReduced) return` đứng ngay đầu `handleMove`. Sự kiện vẫn bắn, hàm vẫn chạy, nhưng không giá trị nào được ghi. Cần tầng này vì `useMotionValue` bỏ qua cả React lẫn CSS: nó ghi trực tiếp vào `element.style.transform`, và inline style thì `!important` của tầng một không với tới theo cách bạn mong đợi.

**Tầng ba — không render gì cả.** `Particles` có `if (prefersReduced) return null` ở dòng 185, ngay trước phần JSX. Không có thẻ `<canvas>` nào được tạo ra, `useEffect` cũng thoát sớm ở dòng 72, và không có vòng lặp `requestAnimationFrame` nào chạy. Đây là tầng mạnh nhất và nó dành cho thứ mà việc "chạy tức thì" không có nghĩa gì: một hệ hạt trôi liên tục thì không có trạng thái cuối để nhảy tới, nên cách duy nhất đúng là không có nó.

Bảng dưới đây là bảng tra khi bạn thêm một hiệu ứng mới và phải quyết định dùng tầng nào:

| Loại hiệu ứng | Ví dụ trong dự án | Tầng phòng thủ |
|---|---|---|
| Animation/transition khai bằng CSS | `Aurora`, `ScanLine`, hover của `Button` | Tầng một, tự động |
| `motion` element có `initial`/`animate` | `Reveal`, `Stagger`, `layoutId` | Thư viện tự đọc, cộng tầng một |
| JavaScript ghi thẳng vào style | `Magnetic`, `TiltCard` | Tầng hai, viết tay |
| Vòng lặp vẽ liên tục | `Particles` | Tầng ba, không render |

> **DỪNG LẠI VÀ THỬ.** Bật thật công tắc đó lên, đừng chỉ đọc. Trên Windows: Settings → Accessibility → Visual effects → tắt "Animation effects". Trên macOS: System Settings → Accessibility → Display → bật "Reduce motion". Nếu không muốn đổi cài đặt máy, mở DevTools của Chrome, nhấn `Ctrl+Shift+P`, gõ `reduced motion`, chọn "Emulate CSS prefers-reduced-motion: reduce". Rồi tải lại trang chủ. Bạn phải thấy: nền tĩnh hoàn toàn, không có chấm sáng nào, nút "Báo mất đồ" không nhúc nhích khi rê chuột, các con số hiện ra đúng giá trị ngay lập tức thay vì đếm lên, và mọi khối nội dung đã hiển thị sẵn thay vì chờ cuộn tới. Nếu còn một thứ nào chuyển động, bạn vừa tìm ra một chỗ thiếu tầng phòng thủ.

---

## 27.14 `layoutId`: khối sáng trượt giữa các mục nav

Đây là câu hỏi thứ tư trong bốn câu ở mục 27.1 — *nó vừa đổi?* — và cơ chế giải quyết nó là thứ ấn tượng nhất mà thư viện cung cấp.

Thanh nav trên cùng đánh dấu mục đang mở bằng một khối nền sáng có viền. Cách hiển nhiên là cho mục đang chọn thêm class `bg-[var(--card-hover)]`. Cách đó chạy đúng, và nó tạo ra đúng vấn đề của cô bạn cùng lớp ở đầu chương: khối sáng biến mất ở chỗ này và xuất hiện ở chỗ kia trong cùng một frame.

```tsx
// src/components/layout/site-header.tsx (trích)
          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
            {mainNav.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              const Icon = NAV_ICONS[item.href] ?? LayoutGrid
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    active ? 'text-[var(--fg)]' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg bg-[var(--card-hover)] ring-1 ring-[var(--border-strong)]"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    <Icon className="size-4" />
                    {item.label}
                  </span>
                </Link>
              )
            })}
          </nav>
```

**Cơ chế `layoutId`.** Chỉ có đúng một `motion.span` tồn tại tại một thời điểm — nó nằm bên trong mục đang `active`. Khi người dùng bấm sang mục khác, React gỡ span đó khỏi mục cũ và tạo một span mới trong mục mới. Bình thường đó là hai phần tử không liên quan gì tới nhau.

`layoutId="nav-active"` nói với thư viện: hai phần tử mang cùng một `layoutId` là *cùng một vật* đã dời chỗ. Thư viện ghi lại vị trí và kích thước của phần tử cũ ngay trước khi nó bị gỡ, đo vị trí và kích thước của phần tử mới ngay sau khi nó xuất hiện, rồi chạy một `transform` đưa phần tử mới đi từ chỗ cũ tới chỗ mới. Mắt thấy một khối sáng trượt ngang, dù về mặt DOM thì đó là hai node khác nhau ở hai chỗ khác nhau trong cây.

Kỹ thuật này có tên riêng: FLIP, viết tắt của First, Last, Invert, Play — đo vị trí đầu, đo vị trí cuối, dùng `transform` đảo phần tử về chỗ cũ, rồi thả cho nó chạy về không. Điểm mấu chốt là chỉ `transform` thay đổi, còn bố cục thật thì đã đúng ngay từ frame đầu; nhờ vậy chuyển động chạy trên compositor và không tốn một lần tính lại layout nào.

**`transition={{ type: 'spring', stiffness: 380, damping: 32 }}`.** Chuyển động lò xo chứ không phải theo đường cong thời gian cố định. Lý do là quãng đường không cố định: nhảy từ "Feed" sang "Bản đồ" là hai trăm pixel, nhảy từ "Feed" sang "Bảng vàng" là sáu trăm. Với `duration` cố định, quãng đường dài buộc phải chạy nhanh gấp ba, và mắt thấy hai chuyển động có tính chất khác hẳn nhau. Lò xo tự điều chỉnh: quãng dài mất nhiều thời gian hơn một chút, nhưng gia tốc và cảm giác vật lý giống nhau ở cả hai.

**`aria-current={active ? 'page' : undefined}`.** Khối sáng là dấu hiệu cho mắt. Người dùng screen reader không thấy nó, nên trạng thái "đang ở trang này" phải được nói ra bằng một thuộc tính. Chú ý `undefined` thay vì `false`: React bỏ hẳn thuộc tính khi giá trị là `undefined`, còn `aria-current="false"` là một chuỗi hợp lệ và một số screen reader sẽ diễn giải nó theo cách bạn không muốn. Đây là cùng một pattern với `describedBy || undefined` ở Chương 26.

**Cùng cơ chế, hai chỗ khác.** `layoutId` xuất hiện đúng ba lần trong dự án: `"nav-active"` ở header, `"admin-nav-active"` ở `src/components/admin/admin-nav.tsx`, và `"kind-tab"` ở `src/components/item/item-filters.tsx` dòng 133 — khối trượt giữa hai tab "Mất" và "Nhặt được" của trang feed, mà Chương 30 sẽ đọc kỹ. Ba chuỗi này phải khác nhau: hai phần tử ở hai chỗ không liên quan mà trùng `layoutId` sẽ được thư viện coi là cùng một vật, và bạn được xem một khối sáng bay chéo qua màn hình từ nav xuống bộ lọc.

---

## 27.15 `AnimatePresence`: cho phần tử sắp bị xoá kịp nói lời tạm biệt

Còn một mảnh cuối, và nó đóng lại đúng câu chuyện mở đầu chương. Cho tới giờ, mọi hiệu ứng đều là hiệu ứng *vào*. Hiệu ứng *ra* khó hơn hẳn về nguyên lý: khi React quyết định gỡ một phần tử, nó gỡ ngay lập tức, và một phần tử không còn trong DOM thì không còn gì để animate.

`AnimatePresence` chèn vào giữa. Nó giữ lại phần tử đã bị React loại khỏi danh sách con, chạy animation `exit` của phần tử đó, rồi mới thật sự gỡ khỏi DOM.

```tsx
// src/components/item/item-feed.tsx (trích)
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {items.map((item, index) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{
                duration: 0.45,
                // Chỉ trễ theo bậc thang cho 12 thẻ đầu. Từ thẻ thứ 13 trở đi
                // người dùng đã cuộn tới nơi rồi, trễ thêm chỉ gây khó chịu.
                delay: index < 12 ? (index % 12) * 0.04 : 0,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <ItemCard item={item} className="h-full" />
            </motion.div>
          ))}
        </AnimatePresence>
```

**`key={item.id}` là bắt buộc, không phải khuyến nghị.** `AnimatePresence` nhận ra "phần tử này vừa biến mất" bằng cách so danh sách `key` giữa hai lần render. Dùng `key={index}` thì khi xoá phần tử thứ ba, các key không hề biến mất — chúng chỉ dồn lại, và phần tử cuối cùng là cái bị coi là mất. Kết quả là thẻ sai chạy hiệu ứng biến mất. Chương 30 quay lại chủ đề `key` ở một góc khác và quan trọng hơn nhiều.

**`layout` không có giá trị.** Viết trần như vậy nghĩa là `layout={true}`. Nó bật cùng cơ chế FLIP ở mục trước, nhưng cho chính phần tử này: khi vị trí của nó trong lưới đổi vì một thẻ khác bị gỡ, nó *trượt* sang chỗ mới thay vì nhảy. Đây chính là ba trăm mili giây mà cô bạn của Đức cần ở đầu chương.

**`mode="popLayout"`.** Ba chế độ có thể chọn. `sync` là mặc định: phần tử đang ra và phần tử đang vào chạy cùng lúc, và phần tử đang ra vẫn chiếm chỗ trong lưới nên các thẻ khác không dồn lên được cho tới khi nó biến mất hẳn. `wait` chờ hẳn phần tử cũ ra xong rồi mới cho phần tử mới vào — hợp cho chuyển trang, quá chậm cho danh sách. `popLayout` tách phần tử đang ra khỏi dòng bố cục ngay lập tức, để những thẻ còn lại dồn lên được trong khi nó vẫn đang mờ dần. Với một lưới thẻ thì đó là chế độ duy nhất cho cảm giác đúng.

**`delay: index < 12 ? (index % 12) * 0.04 : 0`.** Comment giải thích rõ hơn bất cứ diễn giải nào: mười hai thẻ đầu vào theo bậc thang cách nhau bốn phần trăm giây, từ thẻ thứ mười ba trở đi thì không trễ nữa. Lý do thuộc về ngữ cảnh sử dụng: mười hai thẻ đầu là thứ người dùng thấy ngay khi trang mở, và bậc thang giúp mắt biết bắt đầu từ đâu. Thẻ thứ ba mươi chỉ xuất hiện khi người dùng đã cuộn xuống và đang chờ nội dung — thêm trễ ở đó là bắt người đang chờ phải chờ thêm.

> **TỪ HỆ THỐNG THẬT.** Toàn bộ khối trên nằm ở `src/components/item/item-feed.tsx` dòng 99–118. Chú ý một chuyện: `ItemCard` bên trong `motion.div` là một Server Component thuần, không có `'use client'`, không có JavaScript nào đi kèm. Lớp `motion.div` bọc ngoài chỉ lo chuyển động, còn nội dung thẻ vẫn được render ở server. Đây là pattern đáng nhớ: khi cần thêm hiệu ứng cho một thứ vốn tĩnh, hãy bọc nó bằng một Client Component mỏng thay vì biến chính nó thành Client Component. Chương 30 mục 30.11 nói kỹ vì sao chi tiết đó tiết kiệm được đáng kể.

---

## 27.16 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào bạn phải mở sách mới trả lời được thì đọc lại cả mục đó.

1. Nêu bốn câu hỏi mà một chuyển động phải trả lời được. Hiệu ứng "chữ nảy tưng tưng khi vào trang" trả lời câu nào, và vì sao nó vẫn được cho phép ở trang chủ?
2. Vì sao mọi file trong `src/components/motion/` đều bắt đầu bằng `'use client'`? Nêu ba thứ thư viện làm mà server không làm được.
3. Trong bảng `OFFSET`, `up: { y: 28 }` đặt phần tử ở đâu trước khi hiệu ứng chạy? Tên `up` mô tả cái gì?
4. `viewport={{ amount: 0.25 }}` nghĩa là gì? Chuyện gì xảy ra với `amount: 1` khi phần tử cao hơn màn hình?
5. Giải thích chuỗi truyền tên trạng thái từ `Stagger` xuống `StaggerItem`. Vì sao `hidden: {}` ở `containerVariants` không được xoá dù nó rỗng?
6. `SplitText` có `pb-[0.12em]`. Bỏ nó đi thì chữ nào bị hỏng, và vì sao dùng `em` chứ không dùng `px`?
7. Nếu lưu vị trí chuột bằng `useState`, chuyện gì xảy ra ở mỗi lần chuột dịch một pixel? Vì sao bạn không thấy vấn đề trên máy dev của mình?
8. `useMotionValue` và `useSpring` khác nhau ở chỗ nào? Tăng `damping` thì chuyển động đổi thế nào?
9. Kể ba dạng gọi `useTransform` xuất hiện trong `interactive.tsx`, mỗi dạng một ví dụ.
10. Mô tả cơ chế đếm hook của React bằng hình ảnh tủ gửi đồ. Vì sao gọi `useTransform` bên trong `{glare && ...}` phá cơ chế đó?
11. Lỗi hook ở câu 10 khó thấy vì lý do gì trên máy dev? Nhóm người dùng nào gặp nó đầu tiên?
12. `Counter` tính `shown` trong lúc render thay vì gán bằng setState trong effect. Nêu lợi ích cụ thể, và nói ai là người thấy khác biệt.
13. `toLocaleString()` không tham số gây hydration mismatch thế nào? Viết ra hai chuỗi mà server và client sinh ra cho cùng số 1284.
14. `useMounted` trả về gì ở server và gì ở client? Vì sao dự án chọn `useSyncExternalStore` thay vì `useState` cộng `useEffect`?
15. Vì sao `Particles` dùng canvas còn bản đồ trường lại dùng SVG? Nêu ba thứ canvas đánh mất.
16. `animationDelay: '-9s'` khác `'9s'` ở chỗ nào, và chuyện gì xảy ra trong 9 giây đầu nếu dùng số dương?
17. Kể ba tầng phòng thủ cho `prefers-reduced-motion`. Vì sao tầng CSS không đủ cho `Magnetic`?
18. Vì sao khối CSS đó ép `animation-duration: 0.01ms` chứ không đặt `animation: none`?
19. `layoutId` làm gì khi hai phần tử ở hai chỗ khác nhau mang cùng một chuỗi? Chuyện gì xảy ra nếu nav và bộ lọc dùng trùng chuỗi?
20. `AnimatePresence` với `mode="popLayout"` khác `mode="sync"` ở chỗ nào? Vì sao `key={index}` phá hiệu ứng `exit`?

---

## 27.17 Prompt cho chương này

Ba prompt dưới đây dùng được ngay với bất kỳ trợ lý AI nào. Điểm chung: chúng không để chỗ nào cho mô hình suy đoán về tên gói, về version, hay về quy ước của dự án.

### Prompt 1 — Thêm một hướng mới vào `Reveal`

```text
# ROLE
Bạn là frontend engineer đã làm nhiều năm với React và thư viện motion (Framer Motion).
Bạn sửa code tối thiểu, không refactor những phần không được yêu cầu.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và nhặt được đồ trong trường.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3.
Thư viện chuyển động: gói npm tên "motion" phiên bản 13.1.1, import từ 'motion/react'.
Gói KHÔNG tên là 'framer-motion' và đường import 'framer-motion' sẽ báo lỗi module.
File cần sửa: src/components/motion/reveal.tsx (dán nguyên văn ở cuối prompt này).
File này export bốn thứ: Reveal, Stagger, StaggerItem, SplitText. Reveal có một bảng
OFFSET kiểu Record<Direction, { x?: number; y?: number; scale?: number; filter?: string }>
với sáu hướng: up, down, left, right, scale, blur.
Đường cong chuyển động dùng chung của dự án là mảng [0.16, 1, 0.3, 1].

# GOAL
Thêm đúng một hướng mới tên "rotate" vào type Direction và vào bảng OFFSET: phần tử
bắt đầu ở góc xoay nhẹ rồi về 0 độ, kèm dịch lên như hướng up. Kết quả cuối cùng là
file reveal.tsx đã sửa, chạy được ngay bằng npm run dev.

# CONSTRAINTS
- Giữ nguyên từng ký tự tên của sáu hướng đã có và thứ tự của chúng trong bảng OFFSET
- Giữ nguyên toàn bộ Stagger, StaggerItem, SplitText — không đụng tới
- Cấm đổi chữ ký của hàm Reveal và cấm đổi giá trị mặc định của bất kỳ prop nào
- Cấm import từ 'framer-motion'
- Cấm thêm dependency mới
- Góc xoay tối đa không quá 6 độ: hướng này dùng cho khối nội dung, không phải trang trí

# RULES
1. Mở rộng type Direction bằng cách thêm chuỗi vào union, không đổi tên type.
2. Mở rộng type của bảng OFFSET nếu cần thuộc tính mới, và nói rõ bạn đã đổi dòng nào.
3. Object whileInView phải reset mọi thuộc tính mà OFFSET có thể đặt, kể cả thuộc tính
   mới — nếu không, hướng khác sẽ kế thừa giá trị sót lại.
4. Không thêm transition riêng cho hướng mới; dùng chung transition đã có ở cuối hàm.
5. Nếu bạn cho rằng hướng mới cần một tham số prop mới, ghi đề xuất đó thành một dòng
   comment thay vì tự thêm prop.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ hàm Reveal cùng type Direction và bảng
OFFSET sau khi sửa, có dòng comment đường dẫn file ở đầu khối. Không trả về cả file.
Sau khối code, đúng một dòng ghi cú pháp dùng hướng mới. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Type Direction có đúng bảy giá trị, sáu giá trị cũ giữ nguyên tên và thứ tự
- [ ] Bảng OFFSET có đúng bảy khoá
- [ ] Object whileInView reset đủ mọi thuộc tính mà OFFSET có thể đặt
- [ ] Không có chuỗi 'framer-motion' trong code trả về
- [ ] Chữ ký hàm Reveal và mọi giá trị mặc định không đổi một ký tự nào
```

**Vì sao prompt này viết như vậy.** Ba dòng trong CONTEXT nói về tên gói là ba dòng cứu bạn nhiều nhất. Mô hình đã đọc hàng chục nghìn ví dụ viết `from 'framer-motion'` và sẽ mặc định viết như vậy nếu bạn không chặn; đây là loại lỗi mà bạn mất mười phút mới hiểu vì thông báo chỉ nói "module not found". RULES số 3 chặn một cái bẫy tinh vi hơn: nếu hướng mới thêm thuộc tính `rotate` mà `whileInView` không reset nó, thì mọi hướng khác vẫn chạy đúng ngày hôm nay và hỏng vào ngày ai đó dùng hai hướng liên tiếp trên cùng một phần tử. CONSTRAINTS "cấm đổi giá trị mặc định của bất kỳ prop nào" chặn thói quen "dọn dẹp" của mô hình — nó rất hay đổi `duration = 0.7` thành `0.5` cho "nhanh hơn", và sáu chỗ đang gọi `Reveal` trong dự án bỗng chạy khác đi mà không ai sửa gì. RULES số 5 dạy mô hình báo cáo thay vì tự mở rộng API, thói quen đáng ép ở mọi prompt sửa code.

### Prompt 2 — Rà soát vi phạm quy tắc hook

```text
# ROLE
Bạn là reviewer chuyên rà lỗi React hook. Bạn chỉ báo cáo thứ đọc được trực tiếp
từ code đã dán, không suy đoán về file không có, không đề xuất đổi thiết kế.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9.
Thư viện chuyển động: gói "motion" 13.1.1, import từ 'motion/react'.
Các hook của thư viện này cũng là hook React thật và chịu đúng mọi quy tắc hook:
useMotionValue, useSpring, useTransform, useInView, useScroll, useReducedMotion,
useMotionValueEvent, useAnimate.
Thư mục cần rà: src/components/motion/ và src/components/home/ (dán nguyên văn ở cuối).
Quy tắc hook của React, chép nguyên để không phải nhớ:
  1. Hook chỉ được gọi ở thân component hoặc trong một hook khác
  2. Số lần gọi và thứ tự gọi phải giống hệt nhau ở MỌI lần render
  3. Cấm gọi hook sau if, sau &&, trong toán tử ba ngôi, trong vòng lặp,
     trong callback, hoặc sau một câu lệnh return sớm
Dự án đã từng có một lỗi đúng loại này: useTransform bị gọi trong thuộc tính style
của một khối JSX có điều kiện {glare && ...} trong TiltCard.

# GOAL
Rà toàn bộ file được dán, tìm mọi lời gọi hook vi phạm một trong ba quy tắc trên,
cộng thêm mọi useEffect thiếu hàm dọn dẹp cho requestAnimationFrame, setInterval,
addEventListener, IntersectionObserver hoặc ResizeObserver. Kết quả cuối cùng là một
bảng vi phạm và một patch nhỏ cho mỗi vi phạm.

# CONSTRAINTS
- Chỉ báo cáo vi phạm nhìn thấy được trong code đã dán
- Không đề xuất đổi tên component, tên prop hay tên biến đang có
- Không đề xuất thay thư viện, không đề xuất thêm dependency
- Không refactor cấu trúc; patch phải là thay đổi tại chỗ nhỏ nhất có thể
- Không báo cáo vấn đề phong cách, đặt tên, hay thứ tự import

# RULES
1. Bảng có đúng bốn cột: File và dòng | Hook | Quy tắc bị vi phạm | Cách sửa một câu.
2. Mỗi dòng bảng ứng với đúng một lời gọi hook, không gộp.
3. Sau bảng, với mỗi vi phạm đưa một patch dạng diff ngắn: dòng cũ dấu trừ, dòng mới
   dấu cộng, tối đa tám dòng mỗi patch.
4. Cách sửa mặc định cho hook gọi có điều kiện là kéo nó lên thân component và gán vào
   một biến; chỉ đề xuất tách component con khi cách thứ nhất không dùng được, và khi
   đó phải nói rõ vì sao.
5. Nếu một file không có vi phạm nào, ghi tên file đó vào một dòng riêng dưới bảng.
6. Không báo cáo lại những chỗ đã đúng, kể cả khi bạn thấy có cách viết hay hơn.

# OUTPUT
Trả về theo đúng thứ tự: (1) bảng Markdown bốn cột; (2) danh sách patch dạng khối code
diff; (3) một dòng cuối ghi tổng số lời gọi hook đã rà và tổng số vi phạm.
Không kèm lời dẫn, không tóm tắt mở đầu.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi dòng bảng trỏ tới một số dòng cụ thể trong code đã dán
- [ ] Số patch bằng đúng số dòng của bảng
- [ ] Không có patch nào dài quá tám dòng
- [ ] Không có patch nào đổi tên biến, tên prop hay tên component
- [ ] Tổng số lời gọi hook đã rà khớp với số đếm được trong code đã dán
```

**Vì sao prompt này viết như vậy.** Danh sách tám hook của thư viện được chép tường minh vào CONTEXT, vì mô hình biết rất rõ `useState` và `useEffect` là hook nhưng thường không coi `useTransform` hay `useMotionValueEvent` là hook — chúng trông như hàm tiện ích của một thư viện bên ngoài, và bỏ sót chúng nghĩa là bỏ sót đúng nhóm lỗi bạn đang đi tìm. Ba quy tắc hook được chép nguyên thay vì để mô hình tự nhớ, vì "quy tắc hook" trong đầu mô hình là một khối kiến thức mờ và một audit không giới hạn sẽ trả về cả những thứ không phải vi phạm. Câu kể về lỗi `TiltCard` đã có thật là một ví dụ mẫu — nó dạy mô hình chính xác loại vi phạm nào đáng tìm, ăn hơn ba câu mô tả trừu tượng. RULES số 4 chốt cách sửa mặc định, vì nếu không nói thì mô hình rất hay đề xuất tách năm component con cho năm vi phạm, và bạn nhận về một pull request bốn trăm dòng cho một lỗi ba dòng. Dòng EVALUATION đếm số hook là phép kiểm rẻ nhất để phát hiện mô hình đã bỏ qua nguyên một file.

### Prompt 3 — Dựng một motion primitive mới đúng quy ước dự án

```text
# ROLE
Bạn là frontend engineer viết component chuyển động cho một design system nội bộ.
Bạn ưu tiên component nhỏ, ít prop, và luôn tôn trọng cài đặt trợ năng của người dùng.

# CONTEXT
Dự án: LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4.3. Thư viện chuyển động: gói "motion" 13.1.1, import từ 'motion/react'.
Thư mục đích: src/components/motion/. Bốn file đang có:
  reveal.tsx      Reveal · Stagger · StaggerItem · SplitText
  interactive.tsx Magnetic · TiltCard · Spotlight
  counter.tsx     Counter · OdometerNumber
  backdrop.tsx    Aurora · GridField · Particles · ScanLine
Quy ước của thư mục này:
  - mọi file bắt đầu bằng 'use client' ở dòng đầu tiên
  - mọi file có một khối comment đầu file nói component làm gì và khi nào KHÔNG nên dùng
  - đường cong chuyển động dùng chung là mảng [0.16, 1, 0.3, 1]
  - class được gộp bằng hàm cn từ '@/lib/utils'
  - vị trí con trỏ KHÔNG BAO GIỜ lưu bằng useState; dùng useMotionValue + useSpring
  - mọi hiệu ứng phải tôn trọng useReducedMotion(); hiệu ứng chạy vòng lặp liên tục thì
    trả về null khi người dùng bật giảm chuyển động
Token CSS có sẵn: --fg, --fg-muted, --fg-subtle, --bg, --bg-elevated, --card-hover,
--border, --border-strong, --ring. Ngoài ra có thang màu brand-* và aqua-* của Tailwind.

# GOAL
Viết một primitive mới tên Ripple: khi người dùng bấm vào vùng bọc, một vòng tròn sáng
lan ra từ đúng điểm bấm rồi mờ dần. Dùng cho các thẻ bấm được trong feed. Kết quả cuối
cùng là nội dung một file mới src/components/motion/ripple.tsx.

# CONSTRAINTS
- Bắt buộc 'use client' ở dòng đầu tiên
- Cấm import từ 'framer-motion'
- Cấm dùng useState để lưu toạ độ điểm bấm
- Cấm thêm dependency, cấm import icon
- Cấm dùng màu hex hoặc rgb viết trực tiếp; chỉ dùng token CSS đã liệt kê hoặc oklch
- Thân component không quá sáu mươi dòng, không kể comment
- Không đổi hay import bất cứ thứ gì từ bốn file đang có

# RULES
1. Mở đầu file bằng khối comment cùng dạng với ba file kia: đường dẫn, component làm gì,
   và một câu nói rõ khi nào KHÔNG nên dùng.
2. Gọi useReducedMotion() ở thân component và trả về children nguyên vẹn không hiệu ứng
   khi người dùng bật giảm chuyển động.
3. Mọi lời gọi hook phải nằm ở thân component, không nằm sau if, sau &&, hay trong JSX
   có điều kiện.
4. Vòng tròn lan ra phải có aria-hidden và pointer-events-none.
5. Dùng transition với ease [0.16, 1, 0.3, 1] cho nhất quán với phần còn lại của dự án.
6. Nếu bạn cho rằng hiệu ứng này nên gộp vào interactive.tsx thay vì tạo file mới, nói rõ
   ở một dòng trước khối code thay vì tự quyết định.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ nội dung file mới, có dòng comment
đường dẫn ở đầu. Sau khối code, đúng một dòng ghi cú pháp dùng component.
Không kèm lời dẫn, không giải thích dài.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Dòng đầu tiên của file là 'use client'
- [ ] Không có chuỗi 'framer-motion' và không có useState nào trong file
- [ ] Có gọi useReducedMotion và có nhánh trả về children không hiệu ứng
- [ ] Mọi lời gọi hook nằm ở thân component, không nằm sau if hay sau &&
- [ ] Không có mã màu hex hoặc rgb( trong file
- [ ] Thân component dưới sáu mươi dòng không kể comment
```

**Vì sao prompt này viết như vậy.** CONTEXT liệt kê đủ tên bốn file và những gì mỗi file chứa, không phải để khoe cấu trúc mà để mô hình không đặt component mới trùng tên với thứ đã có — `Ripple` đặt vào `interactive.tsx` mà file đó đã có một hàm cùng tên thì bạn nhận về một file không compile. Hai dòng quy ước về `useMotionValue` và `useReducedMotion` được viết như luật chứ không như gợi ý, vì đó chính là hai thứ mô hình bỏ qua nhiều nhất: gần như mọi ví dụ hiệu ứng ripple trên Internet đều dùng `useState` để lưu điểm bấm, và gần như không ví dụ nào nhắc tới giảm chuyển động. RULES số 3 nhắc lại quy tắc hook ngay trong prompt sinh code mới, không chỉ trong prompt rà soát — chặn lỗi lúc viết rẻ hơn tìm nó lúc review. RULES số 6 lại là cùng một kỹ thuật với hai prompt trước: buộc mô hình đặt câu hỏi thay vì tự ý quyết định một chuyện thuộc về kiến trúc thư mục. Và dòng EVALUATION cuối cùng — đếm dòng — cho bạn một tiêu chí khách quan để từ chối một câu trả lời dài dòng, thay vì phải tranh luận về "đơn giản" nghĩa là gì.

---

## 27.18 Nếu bị kẹt

**`Module not found: Can't resolve 'framer-motion'`.** Bạn vừa chép code từ Internet hoặc từ một trợ lý AI. Đổi mọi `from 'framer-motion'` thành `from 'motion/react'`. Kiểm tra không còn sót bằng `grep -rn "framer-motion" src/` — kết quả đúng phải rỗng.

**`You're importing a component that needs useRef. This React hook only works in a client component`.** File dùng `motion` mà thiếu `'use client'` ở dòng đầu. Thêm vào, và nhớ nó phải là dòng đầu tiên thật sự — trước cả comment đầu file thì không sao, nhưng sau một `import` thì directive mất hiệu lực.

**`Stagger` không chạy, các con hiện luôn, console im lặng.** Có một thẻ HTML thường chen giữa `Stagger` và `StaggerItem`, cắt đứt chuỗi truyền variants. Đọc lại hộp CHẾ ĐỘ HỎNG ở mục 27.4.

**`React has detected a change in the order of Hooks` hoặc `Rendered fewer hooks than expected`.** Một hook đang bị gọi có điều kiện. Tìm mọi chữ `use...` nằm sau `if`, sau `&&`, trong toán tử ba ngôi, trong `for`, hoặc trong callback. Kéo chúng lên thân component. Chạy `npm run lint` để ESLint chỉ đích danh dòng. Mục 27.8 kể chi tiết một trường hợp thật.

**`Hydration failed` hoặc `Text content did not match`.** Đọc cặp chuỗi mà Next.js in ra — thường lộ ngay thủ phạm. Tìm `toLocaleString()`, `toLocaleDateString()`, `Intl.*` thiếu tham số locale, `new Date()`, `Date.now()`, `Math.random()` dùng thẳng lúc render. Nếu giá trị thật sự chỉ biết được ở trình duyệt, dùng `useMounted` ở mục 27.11.

**Trang giật khi rê chuột qua danh sách thẻ.** Bạn đang dùng `TiltCard` cho danh sách. Đổi sang `Spotlight` — nó không đụng tới `transform` nên không buộc trình duyệt tính lại phép chiếu 3D cho từng thẻ. Nếu vẫn giật, kiểm tra xem có `useState` nào đang lưu vị trí chuột không: mở React DevTools, bật "Highlight updates when components render", rồi rê chuột. Component nào nháy viền liên tục là component đang render mỗi frame.

**Nút `Magnetic` kẹt ở vị trí lệch sau khi chuột rời đi.** Thiếu `onMouseLeave={reset}`, hoặc `reset` không đặt cả `x` lẫn `y` về 0. Cũng kiểm tra xem `Magnetic` có bị bọc trong một khối bị gỡ đột ngột không — chuột rời khỏi phần tử đã biến mất thì sự kiện không bao giờ bắn.

**Khối sáng ở nav bay chéo qua màn hình.** Hai `layoutId` trùng chuỗi ở hai chỗ không liên quan. Chạy `grep -rn "layoutId" src/` và kiểm tra ba chuỗi phải khác nhau: `nav-active`, `admin-nav-active`, `kind-tab`.

**Bật "giảm chuyển động" mà vẫn còn thứ chuyển động.** Xác định hiệu ứng đó thuộc loại nào theo bảng ở mục 27.13, rồi thêm đúng tầng phòng thủ tương ứng. Hiệu ứng do JavaScript ghi thẳng vào `style` không bao giờ bị tầng CSS chặn.

**Bundle của trang chủ phình lên bất thường.** Chạy `npm run build` và đọc cột "First Load JS". Nếu một trang lẽ ra tĩnh mà nặng thêm vài chục kilobyte, gần như chắc chắn có một import từ `src/components/motion/` lọt vào một file dùng chung. Đi ngược cây import từ trang đó cho tới khi tìm ra file mang `'use client'`.

**Đọc thêm ở đâu.** Tài liệu chính thức tại `motion.dev` — đọc trang "Gestures", trang "Layout animations" và trang "Accessibility" trước, ba trang đó phủ gần hết những gì chương này dùng. Về quy tắc hook, trang "Rules of Hooks" trong tài liệu React giải thích cơ chế đếm chi tiết hơn hình ảnh tủ gửi đồ ở mục 27.8. Về `prefers-reduced-motion`, bài của WebKit tên "Responsive Design for Motion" là nguồn gốc của cả tính năng này và đáng đọc hết trong hai mươi phút. Chương 28 dùng lại `Aurora` và `GridField` cho layout chung và dark mode; Chương 29 ghép `SplitText`, `Magnetic` và `Counter` thành trang chủ hoàn chỉnh; Chương 30 quay lại `AnimatePresence` trong ngữ cảnh feed và cursor pagination.

# Chương 15 — Design system

> **Sau chương này bạn làm được gì**
> - Đọc được khối `@theme` trong `globals.css` và nói được mỗi token sinh ra những lớp utility nào
> - Giải thích được vì sao màu viết bằng `oklch` chứ không phải `hex`, và nêu được điều `hex` không làm được
> - Áp dụng luật "component chỉ dùng biến ngữ nghĩa" khi viết một component mới, và nhận ra chỗ vi phạm luật ấy
> - Chọn đúng thuộc tính để animate, và nói được vì sao animate `width` khác hẳn animate `transform`
> - Chọn màu cho một biểu đồ mới sao cho người mù màu đỏ–lục vẫn đọc được, và kiểm chứng lựa chọn ấy
> - Chỉ ra bốn chỗ trong `components/ui/` nơi accessibility được ép ở tầng component thay vì phó mặc người dùng
>
> **Bạn cần có trước:** Chương 7 (CSS và Tailwind cơ bản), Chương 12 (Server và Client Component). Mở sẵn `app/src/app/globals.css` bên cạnh khi đọc.   **Thời gian ước lượng:** 200 phút

Đức vẽ xong màn hình đầu tiên trong ba tiếng. Nút "Đăng tin" màu `#4f46e5`, bo góc `12px`, chữ trắng, khoảng cách giữa các khối là `24px`. Trông ổn.

Màn hình thứ hai được vẽ hai ngày sau. Đức không nhớ chính xác mã màu cũ nên gõ `#4f47e0` — lệch một chút, mắt không thấy. Bo góc lần này là `10px` vì trông có vẻ hợp hơn. Khoảng cách là `20px`.

Tới màn hình thứ bảy, trong dự án có bốn sắc tím khác nhau, năm giá trị bo góc, và chín khoảng cách. Không có màn hình nào sai; nhưng đặt cạnh nhau, chúng trông như bảy sản phẩm khác nhau. Và khi trường yêu cầu đổi màu chủ đạo sang xanh, Đức phải mở từng file để tìm và sửa — rồi bỏ sót ba chỗ.

**Design system** — hệ thống thiết kế — là câu trả lời cho vấn đề đó. Nó không phải một thư viện, không phải một bộ component đẹp tải về từ đâu đó. Nó là **một tập quyết định được viết ra một lần, ở một chỗ, dưới dạng máy đọc được**, để mọi màn hình sau đó không phải quyết định lại.

Chương này đi qua toàn bộ tập quyết định ấy trong LostLink: bảy mươi mấy token trong `globals.css`, một bảng màu riêng cho biểu đồ, và ba file component primitive nơi những luật khó nhớ nhất được ép bằng code thay vì bằng tài liệu.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Nghĩ tới bộ đồng phục của một trường học. Không ai quyết định lại mỗi sáng xem áo màu gì, cổ áo kiểu nào, phù hiệu đặt ở đâu — có một mẫu chung, và mọi người mặc theo mẫu ấy. Lợi ích không phải là "đẹp hơn", vì một chiếc áo tự chọn có thể đẹp hơn đồng phục. Lợi ích là: nhìn vào là biết học sinh trường nào, may thêm áo mới không phải nghĩ, và khi trường muốn đổi màu áo thì chỉ cần đổi một bản mẫu chứ không phải hỏi từng người. Design system là bản mẫu đó, viết cho phần mềm.

---

## 15.1 Vì sao phải quyết trước khi vẽ màn hình đầu tiên

Câu hỏi tự nhiên: sao không vẽ vài màn hình rồi mới rút ra hệ thống từ đó? Nghe hợp lý hơn — bạn biết mình cần gì rồi mới quyết.

Vấn đề là **chi phí sửa tăng theo số màn hình đã vẽ**. Quyết định "màu chủ đạo là gì" khi có 0 màn hình tốn năm phút. Cùng quyết định ấy khi có 30 màn hình tốn hai ngày, và bạn sẽ bỏ sót chỗ. Đó là một dạng của cùng nguyên tắc đã gặp ở Chương 13 với database: những thứ có nhiều chỗ phụ thuộc vào chúng thì phải quyết sớm.

Có một cách nhìn thứ hai, thực dụng hơn. Khi bạn ngồi vẽ màn hình thứ mười hai và phải quyết định "khoảng cách giữa hai khối này là bao nhiêu", bạn đang tiêu năng lượng vào một câu hỏi **không có câu trả lời đúng**. Bốn pixel hay tám pixel đều được. Cái duy nhất quan trọng là nó giống với mười một màn hình kia. Một design system chuyển câu hỏi ấy từ "chọn cái gì" thành "tra cái nào" — và tra thì nhanh hơn chọn rất nhiều.

Trong LostLink, gần như toàn bộ tập quyết định ấy nằm trong một file duy nhất, và comment đầu file nói rõ nó là gì:

```css
/* src/app/globals.css */
/**
 * src/app/globals.css — design token và style nền của toàn hệ thống.
 *
 * Tailwind v4 bỏ file `tailwind.config.js`. Cấu hình bây giờ nằm ngay trong
 * CSS, ở khối `@theme`: mỗi biến khai báo ở đó vừa là CSS custom property
 * dùng được ở mọi nơi, vừa sinh ra một lớp utility tương ứng. Khai báo
 * `--color-brand-500` thì tự có `bg-brand-500`, `text-brand-500`, `ring-brand-500`.
 *
 * Màu viết bằng `oklch` chứ không phải `hex`. Lý do: oklch tách riêng độ sáng
 * (L) khỏi sắc độ, nên hai màu cùng L nhìn sáng ngang nhau thật — điều mà hex
 * không làm được. Nhờ vậy dải màu chuyển mượt và text luôn đủ tương phản.
 */
```

**Design token** — token thiết kế — là tên gọi cho một quyết định đơn lẻ đã được đặt tên: một màu, một khoảng cách, một độ bo góc, một đường cong chuyển động. Điều làm nó khác một giá trị viết thẳng trong code là **cái tên**: `--color-brand-500` mang nghĩa "màu thương hiệu, mức đậm 500", còn `#6949e8` chỉ mang nghĩa "một mã màu nào đó".

---

## 15.2 Khối `@theme` của Tailwind 4

Tailwind phiên bản 3 và trước đó có một file `tailwind.config.js` viết bằng JavaScript. Bạn khai màu ở đó, và Tailwind sinh ra các lớp tương ứng lúc build. Cách ấy chạy được nhưng có một chỗ khó chịu: cấu hình nằm trong JavaScript còn kết quả nằm trong CSS, nên bạn không dùng được giá trị đã khai ở bất kỳ đoạn CSS viết tay nào.

Tailwind 4 bỏ file config và chuyển cấu hình vào chính CSS:

```css
/* src/app/globals.css */
@import 'tailwindcss';

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  /* ── Chữ ─────────────────────────────────────────────── */
  --font-sans: var(--font-be-vietnam), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains), ui-monospace, 'Cascadia Code', monospace;
  --font-display: var(--font-be-vietnam), ui-sans-serif, system-ui, sans-serif;
```

Mỗi dòng trong khối `@theme` làm **hai việc cùng lúc**, và hiểu điều này là hiểu toàn bộ Tailwind 4. Thứ nhất, nó khai một CSS custom property thật, dùng được ở bất kỳ đâu bằng `var(--font-sans)`. Thứ hai, tuỳ theo tiền tố của tên biến, Tailwind sinh ra một họ lớp utility: `--color-*` sinh ra `bg-*`, `text-*`, `border-*`, `ring-*`; `--font-*` sinh ra `font-*`; `--radius-*` sinh ra `rounded-*`; `--shadow-*` sinh ra `shadow-*`; `--animate-*` sinh ra `animate-*`.

Nghĩa là dòng `--color-brand-500: oklch(0.62 0.2 272)` một mình sinh ra `bg-brand-500`, `text-brand-500`, `border-brand-500`, `ring-brand-500`, `from-brand-500`, `to-brand-500` và vài lớp nữa. Bạn không viết một dòng nào cho chúng.

Dòng `@custom-variant dark (&:where(.dark, .dark *))` khai cách dark mode hoạt động: lớp `dark:` áp dụng khi phần tử nằm trong một cây có class `.dark`. Chi tiết `:where(...)` không phải trang trí — nó giữ **specificity** — độ ưu tiên của selector — bằng 0, nên một lớp `dark:bg-x` không tự nhiên thắng một lớp thường mà bạn muốn ưu tiên hơn.

Ba token font trỏ tới `var(--font-be-vietnam)` và `var(--font-jetbrains)`, hai biến không được khai ở đây. Chúng do `next/font` sinh ra trong `layout.tsx` và gắn vào thẻ `<html>`. Cách nối này giữ cho font được tối ưu bởi Next.js — tải cùng lúc với HTML, không có bước nhấp nháy khi font thật thay font hệ thống — mà vẫn được gọi tên qua design token.

Chú ý `--font-display` hiện đang trỏ tới cùng một font với `--font-sans`. Có thể coi đó là thừa. Nhưng nó là một **chỗ chờ có tên**: nếu ngày mai trường muốn tiêu đề dùng một font riêng, bạn sửa đúng một dòng, và mọi `h1` tới `h4` trong hệ thống đổi theo — vì `@layer base` đã khai `font-family: var(--font-display)` cho chúng.

---

## 15.3 `oklch`: vì sao không phải hex

Đây là quyết định kỹ thuật đáng giải thích kỹ nhất trong chương, vì nó ngược với thói quen của gần như mọi người mới học.

Mã hex như `#6949e8` mô tả một màu bằng ba con số: bao nhiêu đỏ, bao nhiêu lục, bao nhiêu lam. Cách mô tả ấy đúng với cách màn hình phát sáng — mỗi điểm ảnh có ba đèn nhỏ — nhưng nó **không đúng với cách mắt người nhìn**.

Thử một ví dụ cụ thể. Lấy `#0000ff` (lam thuần) và `#ffff00` (vàng thuần). Cả hai đều dùng giá trị cực đại ở các kênh của mình, nên theo hex chúng "mạnh ngang nhau". Đặt hai màu ấy cạnh nhau trên màn hình và bạn thấy ngay: vàng chói mắt, lam tối om. Nếu bạn đặt chữ trắng lên cả hai, chữ trên nền lam đọc được còn chữ trên nền vàng gần như biến mất.

Vấn đề là hex không có một con số nào đại diện cho **độ sáng cảm nhận được**. Muốn biết một màu sáng tới đâu, bạn phải tính từ cả ba kênh bằng một công thức không hiển nhiên.

`oklch` mô tả màu bằng ba con số khác hẳn:

- **L (Lightness)** — độ sáng cảm nhận được, từ 0 (đen) tới 1 (trắng)
- **C (Chroma)** — độ rực, 0 là xám hoàn toàn, càng lớn càng rực
- **H (Hue)** — sắc độ, một góc từ 0 tới 360 độ trên vòng màu

Điểm quyết định nằm ở chữ "cảm nhận được" trong định nghĩa của L. Hai màu có cùng giá trị L thì mắt người thấy chúng **sáng ngang nhau thật**, dù chúng khác hẳn nhau về sắc độ. Đó chính là điều comment trong file nói: *oklch tách riêng độ sáng (L) khỏi sắc độ, nên hai màu cùng L nhìn sáng ngang nhau thật — điều mà hex không làm được*.

Ba hệ quả rơi ra từ tính chất đó, và cả ba đều nhìn thấy trong LostLink.

**Một, làm được một thang màu đều.** Nhìn thang màu thương hiệu:

```css
/* src/app/globals.css */
  /* ── Màu thương hiệu: indigo → cyan ───────────────────── */
  --color-brand-50: oklch(0.97 0.02 275);
  --color-brand-100: oklch(0.94 0.04 275);
  --color-brand-200: oklch(0.89 0.07 275);
  --color-brand-300: oklch(0.81 0.11 274);
  --color-brand-400: oklch(0.71 0.16 273);
  --color-brand-500: oklch(0.62 0.2 272);
  --color-brand-600: oklch(0.54 0.22 271);
  --color-brand-700: oklch(0.46 0.2 271);
  --color-brand-800: oklch(0.39 0.16 271);
  --color-brand-900: oklch(0.33 0.12 272);
  --color-brand-950: oklch(0.22 0.09 273);
```

Đọc cột thứ nhất từ trên xuống: `0.97`, `0.94`, `0.89`, `0.81`, `0.71`, `0.62`, `0.54`, `0.46`, `0.39`, `0.33`, `0.22`. Các bước gần đều nhau, và vì L là độ sáng cảm nhận được nên mắt cũng thấy chúng cách đều. Với hex, một thang như vậy phải chỉnh bằng mắt qua nhiều vòng, và kết quả vẫn có chỗ nhảy.

Đọc cột thứ hai — chroma — bạn thấy một hình cung: `0.02`, `0.04`, `0.07`, `0.11`, `0.16`, `0.2`, `0.22`, rồi giảm dần về `0.09`. Đó không phải sơ suất mà là vật lý: một màu rất sáng hoặc rất tối thì không thể rực được. Một màu tím có L bằng `0.97` mà chroma bằng `0.22` đơn giản là không tồn tại trên màn hình.

Đọc cột thứ ba — hue — bạn thấy nó gần như đứng yên quanh 271 tới 275. Đó là điều làm mười một màu này trông như **cùng một màu ở mười một độ đậm** thay vì mười một màu khác nhau.

**Hai, đoán trước được tương phản.** Vì L là độ sáng cảm nhận được, bạn ước lượng được rất nhanh: chữ trắng đọc được trên nền có L dưới khoảng `0.55`, chữ đen đọc được trên nền có L trên khoảng `0.7`. Không phải một công thức chính xác thay cho công cụ đo, nhưng đủ để tránh chọn sai ngay từ đầu.

**Ba, gradient không bị xám ở giữa.** Khi trình duyệt nội suy giữa hai màu hex, nó đi qua vùng RGB và thường xuyên rơi vào một khoảng xám đục ở quãng giữa. Nội suy trong không gian oklch đi theo đường cong khác và giữ được độ rực suốt dải.

Bốn thang màu của hệ thống được đặt tên theo vai trò, không theo màu:

```css
/* src/app/globals.css */
  --color-aqua-300: oklch(0.86 0.11 205);
  --color-aqua-400: oklch(0.79 0.14 202);
  --color-aqua-500: oklch(0.72 0.15 200);
  --color-aqua-600: oklch(0.63 0.14 199);

  --color-magenta-400: oklch(0.72 0.2 330);
  --color-magenta-500: oklch(0.64 0.24 329);

  /* ── Nền tối: xanh mực, không phải xám ────────────────── */
  --color-ink-50: oklch(0.97 0.007 265);
```

Dòng comment trên thang `ink` đáng dừng lại: *xanh mực, không phải xám*. Nhìn con số chroma của thang đó — `0.007` tới `0.032` — nó không phải 0. Một nền xám thuần có chroma bằng 0. Ở đây mỗi mức được pha một lượng xanh rất nhỏ, đủ để mắt cảm thấy "ấm" hơn xám trung tính mà không đủ để gọi tên được là màu xanh. Đó là kiểu quyết định thiết kế mà oklch làm cho dễ: bạn chỉnh đúng một con số và biết chính xác mình đang chỉnh cái gì.

> **ĐÁNH ĐỔI.** `oklch` có ba cái giá phải biết. Thứ nhất, nó khó đọc bằng mắt: nhìn `#6949e8` thì một người quen việc đoán được đó là tím, nhìn `oklch(0.62 0.2 272)` thì phải mở công cụ. Thứ hai, gần như mọi công cụ thiết kế và mọi bảng màu trên mạng đều cho bạn hex, nên bạn luôn phải chuyển đổi. Thứ ba, các trình duyệt rất cũ không hiểu `oklch` và sẽ không vẽ màu gì cả — không phải vẽ sai màu, mà là không có màu. Khi nào **không** nên dùng: khi bạn phải hỗ trợ trình duyệt đời cũ mà không có bước dự phòng, hoặc khi cả nhóm làm việc bằng hex và bạn là người duy nhất đọc được oklch. Trong LostLink, người dùng là học sinh với điện thoại vài năm đổ lại, và mọi trình duyệt trong nhóm đó đều hiểu oklch từ 2023.

---

## 15.4 Biến ngữ nghĩa, và luật quan trọng nhất của chương

Bây giờ tới phần mà nếu chỉ nhớ được một điều từ cả chương thì nên nhớ điều này.

Thang màu ở mục trước trả lời câu hỏi *"những màu nào tồn tại trong hệ thống"*. Nó không trả lời câu hỏi *"màu nền của một thẻ là màu nào"*. Hai câu hỏi ấy phải tách nhau, và chỗ tách nằm ngay dưới khối `@theme`:

```css
/* src/app/globals.css */
/* ─────────────────────────────────────────────────────────────
 * Biến ngữ nghĩa. Component chỉ dùng những biến ở đây, không gọi
 * thẳng thang màu, để đổi theme chỉ phải sửa một chỗ.
 * ───────────────────────────────────────────────────────────── */

:root {
  --bg: var(--color-ink-50);
  --bg-elevated: #ffffff;
  --bg-sunken: oklch(0.95 0.01 265);
  --fg: var(--color-ink-950);
  --fg-muted: var(--color-ink-500);
  --fg-subtle: var(--color-ink-400);
  --border: oklch(0.13 0.024 269 / 0.1);
  --border-strong: oklch(0.13 0.024 269 / 0.18);
  --card: #ffffff;
  --card-hover: oklch(0.98 0.008 265);
  --ring: var(--color-brand-500);

  --grid-line: oklch(0.13 0.024 269 / 0.05);
  --aurora-1: oklch(0.62 0.2 272 / 0.28);
  --aurora-2: oklch(0.72 0.15 200 / 0.24);
  --aurora-3: oklch(0.64 0.24 329 / 0.16);

  color-scheme: light;
}
```

Khác biệt giữa hai nhóm biến nằm ở **cái tên nói về gì**. `--color-ink-50` nói về một màu. `--bg` nói về một vai trò trong giao diện. Một cái là nguyên liệu, cái kia là cách dùng nguyên liệu.

Luật viết trong comment gọn tới mức dễ bị đọc lướt: **component chỉ dùng những biến ở đây, không gọi thẳng thang màu**.

Hãy xem luật ấy mua cho bạn cái gì. Nhìn xuống hai mươi dòng dưới:

```css
/* src/app/globals.css */
.dark {
  --bg: var(--color-ink-1000);
  --bg-elevated: var(--color-ink-900);
  --bg-sunken: oklch(0.08 0.02 270);
  --fg: var(--color-ink-50);
  --fg-muted: var(--color-ink-300);
  --fg-subtle: var(--color-ink-400);
  --border: oklch(0.97 0.007 265 / 0.1);
  --border-strong: oklch(0.97 0.007 265 / 0.18);
  --card: oklch(0.17 0.026 268 / 0.72);
  --card-hover: oklch(0.21 0.028 267 / 0.85);
  --ring: var(--color-brand-400);

  --grid-line: oklch(0.97 0.007 265 / 0.045);
  --aurora-1: oklch(0.62 0.2 272 / 0.4);
  --aurora-2: oklch(0.72 0.15 200 / 0.32);
  --aurora-3: oklch(0.64 0.24 329 / 0.24);

  color-scheme: dark;
}
```

Cùng mười lăm cái tên, mười lăm giá trị khác. Một component viết `bg-[var(--card)]` không biết gì về dark mode và không cần biết — nó nói "cho tôi màu nền của thẻ", và trình duyệt tìm giá trị đúng theo ngữ cảnh.

Bây giờ hình dung điều ngược lại. Nếu một component viết thẳng `bg-white`, thì ở dark mode nó vẫn trắng, và bạn phải thêm `dark:bg-ink-900`. Hai lớp cho một vai trò. Rồi component thứ hai viết `dark:bg-ink-850` vì tác giả nhớ nhầm. Rồi tới lúc muốn chỉnh nền tối cho sáng lên một chút, bạn phải tìm tất cả và không tìm hết được.

`--fg` và hai biến anh em của nó minh hoạ một chiều khác của cùng ý tưởng: **phân cấp**. Chữ chính dùng `--fg`, chữ phụ dùng `--fg-muted`, chữ mờ nhất dùng `--fg-subtle`. Ba mức, đặt tên theo vai trò trong phân cấp thông tin chứ không theo màu. Nhờ vậy khi bạn viết một component mới và tự hỏi "chú thích này nên màu gì", câu hỏi đổi thành "chú thích này quan trọng tới mức nào" — và câu hỏi thứ hai có câu trả lời đúng.

Ba biến `--border`, `--border-strong` và `--card` dùng một kỹ thuật đáng học: chúng là **màu có độ trong suốt**. Cú pháp `oklch(0.13 0.024 269 / 0.1)` nghĩa là màu ấy với alpha 10%. Viền không phải một màu xám cố định mà là "màu chữ, mờ 10%" — nên nó tự hoà vào bất cứ nền nào bên dưới. Kỹ thuật này là lý do một hệ thống có hai theme mà không cần hai bộ màu viền riêng.

Dòng cuối mỗi khối, `color-scheme: light` và `color-scheme: dark`, là dòng dễ bỏ sót nhất. Nó nói cho trình duyệt biết trang này đang ở chế độ nào, và trình duyệt dùng thông tin đó để vẽ những thứ **bạn không kiểm soát được bằng CSS**: thanh cuộn mặc định, hộp chọn ngày, menu của thẻ `<select>` trên một số hệ điều hành. Thiếu dòng đó, bạn có một trang tối hoàn hảo với một hộp chọn ngày trắng lóa.

> **CHẾ ĐỘ HỎNG.** Lỗi phổ biến nhất khi mới làm việc với hệ thống này: viết `text-white` cho chữ trên một thẻ. Ở dark mode trông đúng. Ở light mode, chữ trắng trên nền trắng — và bạn không phát hiện ra vì bạn đang làm việc ở dark mode, vốn là mặc định của dự án. Triệu chứng là một vùng trống trên trang mà bôi đen bằng chuột thì thấy chữ hiện ra. Cách sửa: đổi thành `text-[var(--fg)]`. Cách phòng: mỗi khi viết xong một component, bấm nút chuyển theme và nhìn lại. Ba giây, và nó bắt được loại lỗi mà không bộ test tự động nào bắt hộ bạn.

---

## 15.5 Dark mode: ba mảnh ghép

Dark mode trong LostLink là mặc định chứ không phải tuỳ chọn phụ, và nó được lắp từ ba mảnh nằm ở ba chỗ khác nhau.

Mảnh thứ nhất là khối `.dark` trong CSS, vừa xem ở mục trên.

Mảnh thứ hai là thứ gắn class `.dark` vào thẻ `<html>`:

```tsx
// src/components/layout/theme-provider.tsx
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
```

Câu giải thích ở đây đáng đọc kỹ vì nó là một bài học về ranh giới server–client. Lựa chọn theme của người dùng nằm trong `localStorage` của trình duyệt. Server không đọc được `localStorage` — nó nằm trên máy người dùng, và HTML được sinh ra trước khi trình duyệt kịp mở nó. Nên HTML gửi đi không thể biết trang này nên sáng hay tối.

Nếu bạn đọc `localStorage` trong một `useEffect` rồi gắn class, thì trình tự là: HTML tới, trình duyệt vẽ trang sáng, JavaScript chạy, class được gắn, trang nhảy sang tối. Khoảng thời gian ấy ngắn nhưng nhìn thấy được, và với người dùng thì nó là một cú chớp trắng vào mắt. `next-themes` giải bằng cách chèn một script chạy đồng bộ ngay trong `<head>`, trước cả khi trình duyệt vẽ frame đầu tiên.

Mảnh thứ ba là nút chuyển, và nó chứa một chi tiết cùng họ:

```tsx
// src/components/layout/theme-toggle.tsx
/**
 * src/components/layout/theme-toggle.tsx — nút đổi sáng/tối.
 *
 * Chi tiết bắt buộc: trước khi component "mounted", ta không biết theme thật
 * là gì (nó nằm trong localStorage của trình duyệt, server không đọc được).
 * Render icon dựa trên giá trị chưa biết đó sẽ gây hydration mismatch. Vì vậy
 * lần render đầu ta trả về một ô trống cùng kích thước — không nhảy layout.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()

  if (!mounted) return <div className="size-10" aria-hidden />
```

**Hydration mismatch** — lệch giữa HTML server sinh ra và HTML client dựng lại — xảy ra khi hai bên render ra kết quả khác nhau. Server không biết theme nên nó phải đoán; client biết nên nó vẽ đúng; hai kết quả lệch và React cảnh báo.

Cách chữa là **không render gì phụ thuộc vào theme cho tới khi biết chắc**. Ba chữ trong comment nói lên toàn bộ chất lượng của cách chữa này: *cùng kích thước*. Nếu trả về `null`, nút biến mất rồi xuất hiện, và mọi thứ bên cạnh nó nhảy sang trái rồi nhảy về. Trả về một ô trống `size-10` giữ đúng chỗ, nên không có gì nhảy. Thuộc tính `aria-hidden` nói với trình đọc màn hình rằng ô trống này không có nội dung gì để đọc.

Cấu hình của provider cũng đáng đọc:

```tsx
// src/components/layout/theme-provider.tsx
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
      storageKey="lostlink-theme"
    >
```

`enableSystem` nghĩa là nếu người dùng chưa chọn gì, hệ thống theo cài đặt của máy họ. `disableTransitionOnChange` tắt mọi transition trong khoảnh khắc đổi theme — không có nó, hàng trăm phần tử cùng chuyển màu trong 240 mili giây và trang trông như bị nhoè.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn biết luật "chỉ dùng biến ngữ nghĩa" có bị vi phạm ở đâu không, chạy trong thư mục `lostlink-school/`: `grep -rn "bg-white\|text-white\|bg-slate-\|text-gray-\|bg-zinc-" src/components/`. Mỗi dòng kết quả là một chỗ đáng nhìn lại. Không phải mọi kết quả đều là lỗi — `text-white` trên một nút có nền gradient đậm cố định là hợp lệ, vì nền ấy không đổi theo theme, và `Button` biến thể `primary` đúng là một trường hợp như vậy. Nhưng mỗi kết quả đều đòi bạn trả lời một câu: nền phía sau chữ này có đổi theo theme không? Nếu có, đây là lỗi. Chạy lệnh này trước khi gửi một loạt component mới thì rẻ hơn nhiều so với đi tìm nó sau khi người dùng báo lại.

---

## 15.6 Khoảng cách, bo góc, đổ bóng

Ba nhóm token còn lại nhỏ hơn nhóm màu nhiều, và lý do đáng nói.

**Thang khoảng cách** không xuất hiện trong `globals.css`, vì LostLink dùng nguyên thang mặc định của Tailwind: `1` là `0.25rem` tức 4 pixel, `2` là 8, `4` là 16, `6` là 24, và cứ thế. Đây là một quyết định có ý thức chứ không phải bỏ sót — thang bốn pixel đã được dùng ở hàng triệu dự án, mọi người trong nhóm đã quen, và tự định nghĩa lại một thang riêng chỉ mua thêm việc phải nhớ.

Nguyên tắc thật sự quan trọng về khoảng cách không nằm ở con số mà ở cách dùng: **luôn lấy từ thang, không bao giờ viết giá trị tuỳ ý**. `p-5` thì được, `p-[19px]` thì không. Lý do không phải là quy tắc cho có: khi mọi khoảng cách đều là bội của 4, mắt cảm nhận được một nhịp, và các khối tự căn thẳng hàng mà không ai phải chỉnh.

**Bo góc** chỉ thêm hai token so với mặc định:

```css
/* src/app/globals.css */
  /* ── Bo góc và đổ bóng ────────────────────────────────── */
  --radius-4xl: 2rem;
  --radius-5xl: 2.5rem;
```

Tailwind mặc định dừng ở `rounded-3xl` là 1.5rem. LostLink cần hai mức lớn hơn cho những khối hero trên trang chủ, nên thêm hai dòng. Cách mở rộng này là mẫu chuẩn: **giữ mặc định, chỉ thêm cái thiếu**, thay vì viết lại cả thang.

Cách bo góc được dùng trong `Button` cho thấy một quy tắc ngầm:

```tsx
// src/components/ui/button.tsx
      size: {
        sm: 'h-9 rounded-lg px-3.5 text-sm [&_svg]:size-4',
        md: 'h-11 rounded-xl px-5 text-sm [&_svg]:size-4',
        lg: 'h-13 rounded-2xl px-7 text-base [&_svg]:size-5',
        xl: 'h-15 rounded-2xl px-9 text-lg [&_svg]:size-5',
        icon: 'size-10 rounded-xl [&_svg]:size-4.5',
        'icon-sm': 'size-8 rounded-lg [&_svg]:size-4',
      },
```

Phần tử càng lớn thì bo góc càng lớn: `h-9` đi với `rounded-lg`, `h-11` đi với `rounded-xl`, `h-13` đi với `rounded-2xl`. Đây không phải sở thích — một bo góc nhỏ trên một khối lớn trông cứng, và một bo góc lớn trên một khối nhỏ biến nó thành viên thuốc. Cặp đôi kích thước–bo góc được khai sẵn ở đây nghĩa là người dùng component không phải nghĩ về nó.

**Đổ bóng** là nhóm được thiết kế riêng nhiều nhất:

```css
/* src/app/globals.css */
  --shadow-glow: 0 0 0 1px oklch(0.62 0.2 272 / 0.28), 0 8px 40px -12px oklch(0.62 0.2 272 / 0.55);
  --shadow-glow-aqua: 0 0 0 1px oklch(0.72 0.15 200 / 0.3), 0 8px 40px -12px oklch(0.72 0.15 200 / 0.5);
  --shadow-lift: 0 24px 60px -28px oklch(0.13 0.024 269 / 0.75);
```

Ba token, ba việc khác nhau. `--shadow-glow` không phải bóng đổ theo nghĩa vật lý — nó là một vầng sáng màu thương hiệu quanh phần tử, dùng cho những thứ cần nổi bật. `--shadow-lift` mới là bóng thật: một khối đổ bóng xuống dưới với độ mờ lớn, tạo cảm giác phần tử được nhấc lên khỏi mặt phẳng.

Chi tiết kỹ thuật đáng học nằm ở con số âm thứ tư. Cú pháp `box-shadow` là `x y blur spread color`, và `-28px` ở vị trí spread nghĩa là bóng bị **co lại** 28 pixel trước khi được làm mờ. Kết hợp với `24px` ở trục y, kết quả là một bóng nằm hẳn phía dưới phần tử và không thò ra hai bên. Đó là cách bóng thật hoạt động khi nguồn sáng ở trên cao — và cũng là khác biệt giữa một bóng trông tự nhiên và một bóng trông như vệt bẩn quanh khối.

Cả ba token đều dùng màu có alpha thấp thay vì đen đặc. Bóng đen tuyền là dấu hiệu rõ nhất của một giao diện chưa được chỉnh: trong thực tế, bóng mang màu của môi trường xung quanh, không bao giờ là đen thuần.

> **ĐÁNH ĐỔI.** Liệt kê biến thể tường minh bằng `cva` có một cái giá thật: mỗi lần cần một kiểu nút hơi khác, bạn phải mở `button.tsx` và thêm một biến thể, thay vì gõ vài class ngay tại chỗ. Với một nhóm nhiều người, đó là một bước chậm hơn và một lần review thêm. Cái giá thứ hai ít ai nghĩ tới: số biến thể có xu hướng phình ra, và một `cva` với mười bốn biến thể thì cũng khó tra như không có gì. Phép thử để quyết định thêm hay không: kiểu nút này sẽ xuất hiện ở bao nhiêu chỗ? Một chỗ thì dùng `className` phụ — `Button` nhận và gộp nó qua `cn`. Ba chỗ trở lên thì thêm biến thể. Khi nào **không** nên dùng mẫu này chút nào: với những thành phần chỉ có đúng một hình dạng, ví dụ `Skeleton` — ở đó `cva` chỉ thêm một lớp gián tiếp không mua được gì.

---

## 15.7 Chuyển động: hai thuộc tính, và một luật bắt buộc

Trình duyệt vẽ một khung hình qua bốn bước: tính xem mỗi phần tử nằm ở đâu và to bao nhiêu (layout), vẽ pixel cho từng phần tử (paint), ghép các lớp lại (composite), và đưa lên màn hình. Bốn bước ấy đắt dần theo chiều ngược lại — layout là bước đắt nhất.

Điều quyết định: **animate một thuộc tính khác nhau thì trình duyệt phải chạy lại từ bước khác nhau**.

Animate `width` hay `height` hay `top` buộc trình duyệt chạy lại layout ở **mọi khung hình**, và không chỉ cho phần tử ấy — đổi chiều rộng một khối có thể đẩy mọi thứ quanh nó dịch đi, nên trình duyệt phải tính lại vị trí của cả một vùng. Sáu mươi khung hình mỗi giây, mỗi khung một lượt tính lại.

Animate `transform` và `opacity` thì khác hẳn. Hai thuộc tính ấy không đổi vị trí thật của phần tử trong luồng bố cục — chúng chỉ đổi cách phần tử được vẽ lên khi ghép lớp. Trình duyệt bỏ qua cả layout lẫn paint, và với hầu hết thiết bị thì phần việc còn lại được giao cho GPU.

Luật rút ra: **chỉ animate `transform` và `opacity`**. Muốn phần tử trượt lên thì dùng `translateY`, không dùng `top`. Muốn nó to ra thì dùng `scale`, không dùng `width`. Muốn nó mờ đi thì dùng `opacity`, không dùng `visibility`.

Mọi keyframe trong LostLink tuân thủ luật đó:

```css
/* src/app/globals.css */
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}

@keyframes pulse-ring {
  0% { transform: scale(0.7); opacity: 0.85; }
  80%, 100% { transform: scale(2.4); opacity: 0; }
}

@keyframes tick {
  0% { transform: translateY(45%) scale(0.9); opacity: 0; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}
```

Ba animation, và trong cả ba chỉ xuất hiện đúng hai thuộc tính. `pulse-ring` — vòng tròn lan ra từ chuông thông báo — dùng `scale` chứ không dùng `width`, và đó là khác biệt giữa một hiệu ứng chạy mượt trên điện thoại cũ và một hiệu ứng làm cả trang giật.

Hai đường cong chuyển động được đặt tên:

```css
/* src/app/globals.css */
  /* ── Nhịp chuyển động ─────────────────────────────────── */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
```

`--ease-out-expo` bắt đầu rất nhanh rồi chậm dần về cuối, giống một vật có quán tính đang dừng lại. Nó là đường cong mặc định cho gần như mọi chuyển động trong hệ thống, vì nó cho cảm giác nhanh mà vẫn êm.

`--ease-spring` có con số `1.56` vượt quá 1, nghĩa là giá trị **vượt qua đích rồi quay lại** — một cú nảy nhẹ. Nó chỉ được dùng ở `--animate-tick`, hiệu ứng con số nhảy lên khi bộ đếm đổi giá trị. Dùng đường cong nảy cho mọi thứ sẽ khiến giao diện trông như đồ chơi; dùng đúng một chỗ cho một con số vừa tăng thì nó nói được điều cần nói.

Bây giờ tới phần bắt buộc, không phải phần tuỳ chọn:

```css
/* src/app/globals.css */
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

`prefers-reduced-motion` là một tín hiệu từ hệ điều hành. Người dùng bật nó trong phần cài đặt trợ năng của máy, và trình duyệt chuyển tín hiệu ấy vào CSS.

Điều quan trọng nhất về tính năng này nằm ở câu đầu comment: người bật nó **thường có lý do y tế**. Rối loạn tiền đình khiến chuyển động lớn trên màn hình gây chóng mặt thật, buồn nôn thật, và với một số người là đau đầu kéo dài hàng giờ. Một hiệu ứng trượt mà bạn thấy tinh tế có thể khiến ai đó phải đóng tab.

Nên đây không phải một tính năng "làm cho tử tế". Nó cùng loại với việc có lối lên cho xe lăn ở cửa trường: một tỷ lệ nhỏ người dùng không dùng được sản phẩm nếu thiếu nó.

Cách hiện thực đáng học ở hai chỗ. Thứ nhất, nó dùng `*` để phủ mọi phần tử — kể cả những animation trong thư viện bên thứ ba mà bạn không sửa được. Thứ hai, nó đặt `0.01ms` chứ không đặt `0`. Khác biệt tinh vi: với `0`, một số trình duyệt không phát sự kiện `animationend`, và code JavaScript đang chờ sự kiện ấy sẽ treo mãi. Với `0.01ms`, animation kết thúc ngay lập tức nhưng vẫn phát sự kiện.

Ở phía JavaScript, cùng tín hiệu được đọc qua một hook:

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
```

Câu thứ hai trong comment là một nguyên tắc rộng hơn chuyện chuyển động: **một hiệu ứng không được là dấu hiệu duy nhất của bất cứ điều gì**. Hiệu ứng hút theo con trỏ không tồn tại trên điện thoại vì không có con trỏ; nó không tồn tại với người bật giảm chuyển động; nó không tồn tại với người dùng bàn phím. Nếu nó là cách duy nhất để biết một thứ bấm được, thì ba nhóm người ấy không biết.

Cùng file còn một bài học về hiệu năng:

```tsx
// src/components/motion/interactive.tsx
/**
 * src/components/motion/interactive.tsx — những thành phần phản ứng với con trỏ.
 *
 * Ba thứ ở đây đều dùng `useMotionValue` + `useSpring` thay vì `useState`.
 * Khác biệt quan trọng: `useState` làm React render lại toàn bộ component ở
 * mỗi lần chuột dịch một pixel — nghĩa là hàng trăm lần render mỗi giây.
 * `useMotionValue` ghi thẳng vào style của phần tử DOM, bỏ qua React hoàn toàn.
 */
```

> **DỪNG LẠI VÀ THỬ.** Bật `prefers-reduced-motion` trên máy mình rồi mở lại LostLink. Trên Windows: Settings, Accessibility, Visual effects, tắt Animation effects. Trên macOS: System Settings, Accessibility, Display, bật Reduce motion. Rồi mở trang chủ và cuộn xuống. Bạn sẽ thấy nội dung hiện ra ngay thay vì trượt lên, và các khối sáng nền không còn chuyển động. Câu hỏi để tự trả lời: có chỗ nào trên trang **mất nghĩa** khi hiệu ứng biến mất không? Nếu có, đó là chỗ đang dùng chuyển động làm dấu hiệu duy nhất, và nó cần sửa.

---

## 15.8 Bảng màu riêng cho biểu đồ

Đây là mục có nội dung đáng nhớ nhất chương, và nó bắt đầu bằng một câu hỏi nghe như tự mâu thuẫn: nếu đã có một hệ thống màu, sao biểu đồ lại cần bảng màu khác?

Câu trả lời nằm nguyên trong comment đầu file:

```ts
// src/config/chart-palette.ts
/**
 * src/config/chart-palette.ts — bảng màu dành riêng cho biểu đồ.
 *
 * Vì sao biểu đồ có bảng màu riêng, không dùng chung màu thương hiệu:
 *
 * Màu thương hiệu được chọn để nhìn đẹp. Màu biểu đồ phải được chọn để **phân
 * biệt được**, kể cả với người mù màu — khoảng 8% nam giới, tức khoảng một
 * bạn trong mỗi lớp. Cặp đỏ–xanh lá mà giao diện đang dùng cho "mất" và "nhặt
 * được" là cặp tệ nhất có thể với người mù màu đỏ–lục: hai màu đó gần như
 * trùng nhau trong mắt họ.
 */
```

Hai câu đầu là toàn bộ lý luận, và chúng đáng thuộc lòng. **Màu thương hiệu tối ưu cho "đẹp và nhận ra được". Màu biểu đồ tối ưu cho "phân biệt được".** Hai mục tiêu khác nhau, và một bảng màu không phục vụ tốt được cả hai.

Bây giờ tới con số. Khoảng 8% nam giới có một dạng mù màu, và dạng phổ biến nhất là mù màu đỏ–lục. Con số ấy nghe nhỏ cho tới khi bạn đặt nó vào ngữ cảnh của một trường học: một lớp 40 học sinh có khoảng 20 nam, và 8% của 20 là khoảng một bạn rưỡi. Nghĩa là **gần như mọi lớp đều có ít nhất một học sinh không phân biệt được đỏ với xanh lá**.

Và đỏ với xanh lá chính là cặp màu mà mọi giao diện đều dùng theo phản xạ: đỏ cho xấu, xanh lá cho tốt. Trong LostLink, đỏ cho "đồ bị mất" và xanh lá cho "đồ nhặt được". Với người mù màu đỏ–lục, hai màu ấy không chỉ giống nhau — chúng gần như là một màu.

Comment nói tiếp về cách chọn bảng thay thế:

```ts
// src/config/chart-palette.ts
 * Bảng dưới đây đã được kiểm bằng công cụ đo, không phải chọn bằng mắt. Kết
 * quả đo trên nền tối #131826, khoảng cách nhỏ nhất giữa hai màu liền kề:
 *
 *   deuteranopia (mù lục)  ΔE 9.4   — ngưỡng cần đạt là 8
 *   thị lực thường          ΔE 26.5  — ngưỡng cần đạt là 15
 *   tương phản với nền      đều ≥ 3:1
 *
 * Ở chế độ sáng, hai màu aqua và vàng tụt xuống dưới 3:1 so với nền trắng. Khi
 * đó quy tắc bù trừ được áp dụng: mọi biểu đồ dùng chúng đều **hiện số trực
 * tiếp trên mark** và có nút chuyển sang bảng số. Màu không bao giờ là dấu
 * hiệu duy nhất.
 */
```

Câu "đã được kiểm bằng công cụ đo, không phải chọn bằng mắt" là ranh giới giữa một quyết định thiết kế và một sở thích.

**ΔE (Delta E)** là số đo khoảng cách giữa hai màu theo cảm nhận của mắt người. Càng lớn thì hai màu càng dễ phân biệt. Cách kiểm là mô phỏng: lấy bảng màu, chạy qua một mô hình mô phỏng thị giác của người mù lục, rồi đo lại khoảng cách giữa các màu sau khi mô phỏng.

Ba dòng số nói ba điều khác nhau. `deuteranopia ΔE 9.4` — với người mù lục, hai màu gần nhau nhất trong bảng vẫn cách nhau 9.4, trên ngưỡng 8. `thị lực thường ΔE 26.5` — với người thấy màu bình thường thì khoảng cách rộng hơn nhiều, đúng như mong đợi. `tương phản với nền đều ≥ 3:1` — mỗi màu đủ nổi trên nền để nhìn thấy được, không chỉ đủ để phân biệt với nhau.

Chú ý là các ngưỡng được ghi ra bên cạnh kết quả. Một con số không có ngưỡng thì không nói gì; "ΔE 9.4" tự nó có thể là tốt hoặc tệ. Ghi cả hai nghĩa là người đọc sau kiểm được, và người sửa sau biết mình phải giữ cái gì.

Đoạn cuối là đoạn quan trọng nhất, vì nó thừa nhận một chỗ **không đạt**. Ở chế độ sáng, hai màu tụt xuống dưới ngưỡng tương phản với nền trắng. Đây là loại tình huống mà một tài liệu tồi sẽ im lặng. Ở đây nó được ghi ra kèm cách bù: biểu đồ dùng chúng thì hiện số trực tiếp trên mark và có nút chuyển sang bảng số.

Nguyên tắc bên dưới cách bù ấy là nguyên tắc quan trọng nhất của toàn bộ accessibility, và nó rộng hơn chuyện màu sắc rất nhiều: **màu không bao giờ là dấu hiệu duy nhất**. Nếu thông tin "cột này là đồ bị mất" chỉ được truyền bằng màu, thì một người không phân biệt được màu đó không đọc được biểu đồ. Thêm số, thêm nhãn, thêm bảng — mỗi cái là một đường thứ hai tới cùng thông tin.

Bảng màu thật:

```ts
// src/config/chart-palette.ts
export const CHART_COLORS = {
  light: {
    series: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'],
    grid: 'rgba(15, 23, 42, 0.08)',
    axis: 'rgba(15, 23, 42, 0.45)',
    surface: '#ffffff',
  },
  dark: {
    series: ['#3987e5', '#d95926', '#199e70', '#c98500'],
    grid: 'rgba(226, 232, 240, 0.08)',
    axis: 'rgba(226, 232, 240, 0.42)',
    surface: '#131826',
  },
} as const
```

Bốn màu: xanh dương, cam, xanh lá, vàng. Chú ý cặp đầu tiên là **xanh dương và cam**, không phải đỏ và xanh lá. Xanh dương và cam nằm ở hai phía đối nhau trên trục màu mà mọi dạng mù màu phổ biến đều còn phân biệt được — đó là lý do cặp này xuất hiện trong hầu hết bảng màu được thiết kế cho khả năng tiếp cận.

Một chi tiết nữa: bảng này viết bằng **hex** chứ không phải oklch, trái với toàn bộ phần còn lại của hệ thống. Không phải quên. Thư viện biểu đồ nhận màu dưới dạng chuỗi và truyền thẳng vào thuộc tính SVG, và ở đó hex là dạng chắc chắn hoạt động ở mọi nơi. Đây là một ví dụ về việc **một quy ước nội bộ nhường chỗ cho một ràng buộc kỹ thuật**, và cách xử lý đúng là chấp nhận rồi ghi lý do, không phải cố ép cho nhất quán.

Phần thứ hai của file giải quyết một vấn đề khác, tinh vi hơn:

```ts
// src/config/chart-palette.ts
/**
 * Gán màu theo **thực thể**, không theo thứ hạng.
 *
 * Quy tắc: "Đồ bị mất" luôn là slot 1, "Đồ nhặt được" luôn là slot 2, dù bộ
 * lọc có làm một trong hai biến mất. Nếu gán theo thứ hạng thì bỏ một series
 * đi sẽ khiến series còn lại đổi màu — và người đọc tưởng dữ liệu đã đổi.
 */
export const SERIES_SLOT = {
  LOST: 0,
  FOUND: 1,
  RETURNED: 2,
  OTHER: 3,
} as const
```

Hình dung tình huống. Trang thống kê hiện hai đường: đồ bị mất màu xanh dương, đồ nhặt được màu cam. Thầy cô bấm bộ lọc để chỉ xem đồ nhặt được. Nếu màu được gán theo thứ tự — series thứ nhất lấy màu thứ nhất — thì bây giờ đồ nhặt được là series duy nhất, nên nó **đổi từ cam sang xanh dương**.

Không có dữ liệu nào đổi. Nhưng người đang nhìn màn hình thấy đường cam biến mất và một đường xanh xuất hiện, và kết luận tự nhiên là dữ liệu đã đổi. Đây là loại lỗi không ai báo cáo, vì nó không làm hỏng gì — nó chỉ làm người đọc hiểu sai.

Cách chữa gọn: gán màu theo **cái nó biểu diễn**, không theo vị trí của nó trong danh sách. `LOST` luôn là slot 0, dù nó có mặt hay không.

> **TỪ HỆ THỐNG THẬT.** File này chỉ có 54 dòng, và 22 dòng trong số đó là comment. Tỷ lệ ấy không phải thừa: bốn mã màu hex tự chúng không nói được vì sao chúng được chọn, và người mở file này sáu tháng sau — có thể là bạn — sẽ rất muốn đổi một màu cho "hợp với thương hiệu hơn". Khối comment với ba con số đo và hai ngưỡng là thứ duy nhất chặn được việc đó. Quy tắc chung: **một hằng số được chọn qua đo đạc phải mang theo kết quả đo**, nếu không thì lần sau nó sẽ bị đổi bằng cảm tính.

---

## 15.9 Component primitive: nơi luật được ép bằng code

Design token trả lời câu hỏi "dùng giá trị nào". Component primitive trả lời câu hỏi khó hơn: **làm sao để không ai quên một luật?**

Thư mục `src/components/ui/` có ba file, và cả ba đều có một đặc điểm chung: chúng không biết gì về đồ thất lạc. `Button` không biết `ItemStatus` là gì; `Card` không biết `MatchCandidate` là gì. Nhờ vậy chúng dùng lại được ở mọi chỗ, và quan trọng hơn — chúng có đúng một lý do để thay đổi.

Comment đầu `button.tsx` nói vì sao một nút cần một component riêng:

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

Đoạn cuối nối lại với Chương 12 và đáng nhấn: `Button` **không** có `'use client'`. Một component không có state và không có event handler thì không cần chạy ở client, và giữ nó ở server nghĩa là code của nó không được gửi xuống trình duyệt. Nút chỉ trở thành client khi component **gọi** nó cần `onClick` — và lúc đó chỉ component gọi bị đánh dấu, không phải `Button`.

`cva` liệt kê bảy biến thể và sáu kích thước:

```tsx
// src/components/ui/button.tsx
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
```

Bảy dòng trong mảng đầu là những thứ áp cho **mọi** nút, dù biến thể nào. Ba dòng trong số đó đáng chỉ tên.

Dòng `transition-[transform,background-color,border-color,box-shadow,color]` liệt kê tường minh những thuộc tính được transition, thay vì viết `transition-all`. Khác biệt: `transition-all` bảo trình duyệt theo dõi **mọi** thuộc tính có thể đổi, kể cả những thuộc tính đắt như `width` và `height`, và một thay đổi vô tình sẽ trở thành một animation không ai muốn.

Dòng `active:scale-[0.975]` là phản hồi khi bấm — nút hơi co lại. Nó dùng `scale`, đúng theo luật ở mục 15.7.

Dòng `focus-visible:outline-2 ... outline-[var(--ring)]` là dòng bảo vệ người dùng bàn phím, và nó dùng biến ngữ nghĩa `--ring` chứ không dùng màu cụ thể — nên vòng focus tự đổi màu theo theme.

`field.tsx` đi xa hơn: nó không chỉ liệt kê kiểu dáng mà **ép ba luật accessibility** ngay ở tầng component:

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

Cụm "chứ không để người dùng component tự nhớ" là cả một triết lý thiết kế. Ba luật này đều dễ hiểu và đều dễ quên. Viết chúng vào tài liệu thì lần thứ ba mươi tạo một form, ai đó sẽ quên. Ép chúng vào component thì không quên được.

Cách ép của `Field` khá đặc biệt và đáng xem:

```tsx
// src/components/ui/field.tsx
/**
 * Bọc nhãn, ô nhập, gợi ý và lỗi thành một khối.
 *
 * Nhận `children` là một hàm để trẻ con biết id và các thuộc tính aria cần gắn.
 * Cách này dài dòng hơn một chút nhưng loại hẳn được nhóm lỗi "quên nối lỗi
 * vào ô", vốn là lỗi accessibility phổ biến nhất trong form.
 */
```

`children` không phải JSX mà là một **hàm** nhận vào một object thuộc tính. Component tự tính `id`, `aria-invalid`, `aria-describedby` rồi đưa xuống, và bạn chỉ việc rải chúng lên ô nhập. Bạn không thể quên nối lỗi vào ô, vì bạn không phải nhớ làm việc đó.

Phần tính `aria-describedby` cho thấy công việc mà component đang gánh hộ bạn:

```tsx
// src/components/ui/field.tsx
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')
```

Một ô có thể có gợi ý, có lỗi, có cả hai, hoặc không có gì. `aria-describedby` nhận một danh sách id cách nhau bằng khoảng trắng. Bốn trường hợp, và viết tay bốn trường hợp ở hai mươi form là bốn mươi cơ hội sai. Ở đây nó được viết một lần.

Component `OptionCard` chứa một bài học khác, về việc **đừng thay thế phần tử HTML thật**:

```tsx
// src/components/ui/field.tsx
/**
 * Ô chọn dạng thẻ, dùng thay cho radio khi cần hình ảnh lớn hơn.
 *
 * Bên trong là một `<input type="radio">` thật, chỉ bị ẩn khỏi mắt bằng
 * `sr-only`. Giữ input thật là bắt buộc: nó cho phép di chuyển bằng phím mũi
 * tên trong nhóm, cho phép trình đọc màn hình đọc đúng "đã chọn / chưa chọn",
 * và cho phép form gửi dữ liệu mà không cần một dòng JavaScript nào.
 *
 * `focus-within` là phần bù cho việc ẩn input: khi input vô hình nhận focus,
 * cái thẻ bao quanh nó phải sáng lên. Không có dòng đó, người dùng bàn phím
 * nhấn Tab vào nhóm này và không thấy con trỏ đang ở đâu.
 */
```

Cách làm sai mà rất nhiều người chọn: dựng một cái `<div>` trông giống ô chọn, gắn `onClick`, và tự quản lý trạng thái. Kết quả là một thứ nhìn giống radio nhưng không di chuyển được bằng phím mũi tên, không đọc được bằng trình đọc màn hình, và không gửi được nếu JavaScript chưa tải. Cách đúng là giữ phần tử thật, ẩn nó khỏi mắt, và vẽ giao diện quanh nó.

Cuối cùng, `Avatar` trong `primitives.tsx` mang một câu chuyện thật:

```tsx
// src/components/ui/primitives.tsx
/**
 * Ảnh đại diện, hoặc chữ cái đầu khi người dùng chưa có ảnh.
 *
 * Phần lấy chữ cái đầu dùng lại `initials()` ở `src/lib/utils.ts` thay vì tự
 * viết. Bản đầu tiên có một bản sao ngay trong file này, và hai bản đã lệch
 * nhau: bản ở đây cho tên một chữ ra một ký tự ("Đức" -> "Đ"), bản kia cho ra
 * hai ("ĐỨ"). Cùng một người, hai avatar khác nhau tuỳ chỗ hiển thị.
 */
```

Hàm gốc chỉ có sáu dòng:

```ts
// src/lib/utils.ts
/** Lấy chữ cái đầu của tên để làm avatar chữ. "Trần Minh Đức" -> "TĐ". */
export function initials(name: string | null | undefined): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}
```

Sáu dòng, và chép chúng sang một file khác nghe hoàn toàn vô hại. Nhưng hai bản sao không bao giờ đứng yên: một bản được sửa để xử lý tên một chữ, bản kia không, và từ lúc đó cùng một người có hai avatar khác nhau tuỳ chỗ hiển thị. Bài học không phải là "đừng bao giờ chép code" — đôi khi chép là đúng. Bài học là: **khi một hàm quyết định thứ người dùng nhìn thấy, hai bản sao của nó sẽ tạo ra hai sự thật khác nhau.**

> **CHẾ ĐỘ HỎNG.** Có một cách dùng sai `Field` mà TypeScript không bắt được: nhận object thuộc tính rồi chỉ rải một phần của nó. Viết `{({ id }) => <Input id={id} />}` thì code biên dịch sạch, chạy đúng, nhìn đúng — và ô nhập ấy mất cả `aria-invalid` lẫn `aria-describedby`. Người dùng chuột không thấy khác biệt gì; người dùng trình đọc màn hình nghe một ô hợp lệ trong khi bên dưới nó có một dòng chữ đỏ. Triệu chứng đúng của lỗi này là: có lỗi hiển thị trên màn hình nhưng công cụ Lighthouse hoặc axe không báo gì, vì cả hai chỉ kiểm cấu trúc chứ không kiểm ý định. Cách phòng duy nhất đáng tin là rải toàn bộ object: `{(field) => <Input {...field} />}`. Khi cần đặt thêm thuộc tính riêng, đặt chúng **sau** phần rải, đừng thay nó.

---

## 15.10 Accessibility ở tầng thiết kế

Accessibility — khả năng tiếp cận — thường bị coi là một danh sách việc phải làm cuối dự án. Cách nhìn ấy sai ở chỗ: phần lớn vấn đề accessibility được **quyết định lúc chọn màu và chọn kích thước**, tức là trước khi có màn hình đầu tiên. Sửa chúng sau nghĩa là sửa lại thiết kế.

**Tương phản.** Chuẩn WCAG mức AA — mức mà `docs/01` đặt làm mục tiêu — yêu cầu chữ thường có tương phản ít nhất 4.5:1 với nền, chữ lớn ít nhất 3:1, và phần tử giao diện như đường viền hay biểu tượng ít nhất 3:1. Đây là lúc `oklch` trả công: vì L là độ sáng cảm nhận được, bạn ước lượng được ngay khi viết. `--fg` ở light mode là `--color-ink-950` với L bằng `0.13`, đặt trên `--bg` có L bằng `0.97` — khoảng cách rất rộng. `--fg-subtle` với L bằng `0.6` là mức thấp nhất được dùng, và nó chỉ dành cho chữ phụ chứ không cho nội dung chính.

**Focus ring.** Đây là thứ dễ bị xoá nhất trong mọi dự án, vì nó "làm xấu giao diện". Trong LostLink nó được khai ở tầng base cho mọi phần tử:

```css
/* src/app/globals.css */
  /* Vòng focus phải nhìn thấy rõ. Đây là điều kiện để dùng được bằng bàn phím. */
  :focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
    border-radius: 6px;
  }
```

Chú ý `:focus-visible` chứ không phải `:focus`. Khác biệt: `:focus` áp cả khi bạn bấm chuột vào một nút, và vòng sáng hiện lên sau mỗi cú bấm trông thừa. `:focus-visible` chỉ áp khi trình duyệt đoán rằng người dùng đang dùng bàn phím. Đây là cách có được cả hai: giao diện sạch khi dùng chuột, và định hướng rõ khi dùng bàn phím.

`outline-offset: 2px` đẩy vòng sáng ra ngoài phần tử một chút, để nó không đè lên viền và vẫn thấy rõ trên nền tối.

Câu trong comment — *đây là điều kiện để dùng được bằng bàn phím* — đáng hiểu đúng nghĩa đen. Một người dùng bàn phím di chuyển bằng phím Tab, và vòng focus là **thứ duy nhất** cho họ biết mình đang ở đâu. Xoá nó đi thì việc dùng trang giống như dùng chuột với con trỏ vô hình.

**Vùng chạm.** Ngón tay không chính xác như con trỏ chuột. Hướng dẫn của cả Apple lẫn Google đều đặt ngưỡng khoảng 44 pixel cho một mục tiêu chạm. Nhìn lại thang kích thước của `Button`: `sm` là `h-9` tức 36 pixel, `md` là `h-11` tức đúng 44, `lg` là `h-13` tức 52. Kích thước **mặc định là `md`**, và mặc định ấy đạt ngưỡng — đó là cách một thiết kế bảo vệ bạn: bạn phải cố ý chọn `sm` mới xuống dưới ngưỡng.

Có một chỗ cần nói thẳng thay vì bỏ qua: biến thể `icon` là `size-10`, tức 40 pixel, và nút chuyển theme cũng dùng đúng kích thước ấy. Nó dưới ngưỡng 44. Với một nút phụ trên thanh điều hướng, nằm cách xa các mục tiêu chạm khác, khoảng cách ấy chấp nhận được trong thực tế — nhưng nó là một khoảng cách so với chuẩn, và biết nó tồn tại tốt hơn là tin rằng mọi thứ đều đạt.

**Cấu trúc tiêu đề.** Mục cuối, và nó là câu chuyện đáng nhớ nhất của chương:

```tsx
// src/components/ui/primitives.tsx
/**
 * Tiêu đề của một khối nội dung.
 *
 * `level` mặc định là 2, nhưng **tiêu đề chính của mỗi trang phải truyền
 * `level={1}`**. Một trang chỉ được có đúng một `<h1>`, và nó phải nói ra trang
 * này là trang gì. Không có `<h1>`, trình đọc màn hình đọc trang ra như một
 * danh sách khối rời rạc, và công cụ tìm kiếm cũng không biết trang nói về gì.
 *
 * Đây là loại lỗi không ai nhìn thấy bằng mắt — bản đầu tiên của bảy trang
 * trong dự án này đều thiếu `<h1>`, và chỉ bị phát hiện khi bộ test e2e tìm
 * phần tử theo vai trò thay vì theo class.
 */
```

Bảy trang. Không phải một trang bị bỏ sót — bảy.

Điều làm lỗi này đáng kể không phải là số lượng mà là **cách nó tồn tại**. Bảy trang ấy trông hoàn toàn bình thường. Tiêu đề to, đậm, ở đúng chỗ. Không ai nhìn vào màn hình mà thấy có gì sai, vì trên màn hình không có gì sai — chữ vẫn to, vẫn đậm, vẫn ở đầu trang.

Cái sai nằm ở tầng dưới. Một trình đọc màn hình không nhìn thấy chữ to; nó đọc cấu trúc. Người dùng mù duyệt một trang bằng cách nhảy giữa các tiêu đề, và bước đầu tiên luôn là nhảy tới `<h1>` để biết trang này là trang gì. Không có `<h1>`, họ nhận được một danh sách khối rời rạc không có gốc.

Lỗi lọt qua vì cách kiểm sai. Nhìn bằng mắt thì không thấy. Kiểm bằng cách tìm phần tử theo class — `.text-3xl.font-bold` — cũng không thấy, vì class ấy vẫn có. Cái phát hiện ra nó là một bộ test tìm phần tử **theo vai trò**: `getByRole('heading', { level: 1 })`. Câu hỏi mà test ấy đặt ra không phải "có chữ to không" mà "có một thứ đóng vai trò tiêu đề chính không" — và đó đúng là câu hỏi mà trình đọc màn hình đặt ra.

Bài học rộng hơn một lỗi: **kiểm accessibility bằng cách hỏi cùng câu hỏi mà công nghệ trợ giúp hỏi**. Không phải hỏi trang trông thế nào, mà hỏi trang **là gì**.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn tự kiểm cấu trúc tiêu đề của một trang mà không cần bộ test, làm hai bước. Bước một: mở trang trong Chrome, mở DevTools, sang tab Elements, và gõ `$$('h1, h2, h3, h4')` vào tab Console. Bạn nhận về danh sách mọi tiêu đề theo đúng thứ tự trong DOM — nếu danh sách không bắt đầu bằng đúng một `h1`, trang có vấn đề. Bước hai: mở tab Lighthouse trong cùng DevTools, chọn mục Accessibility, bấm "Analyze page load". Công cụ này bắt được khoảng một nửa số vấn đề accessibility phổ biến, kể cả tương phản màu không đạt. Nửa còn lại — thứ tự Tab có hợp lý không, nhãn có nói đúng nội dung không — thì không máy nào kiểm hộ được, và cách kiểm duy nhất là cất chuột đi rồi dùng trang bằng bàn phím trong năm phút.

---

## 15.11 Tự kiểm tra

1. Vì sao chi phí sửa một quyết định thiết kế tăng theo số màn hình đã vẽ?
2. Design token khác một giá trị viết thẳng trong code ở chỗ nào?
3. Một dòng trong khối `@theme` làm hai việc. Hai việc ấy là gì?
4. `--color-brand-500` sinh ra những lớp utility nào?
5. Vì sao `@custom-variant dark` dùng `:where(...)`?
6. Ba con số trong `oklch(0.62 0.2 272)` nghĩa là gì?
7. Nêu một cặp màu hex "mạnh ngang nhau" mà mắt thấy khác hẳn về độ sáng. Vì sao hex không diễn tả được điều đó?
8. Đọc cột chroma của thang `brand` từ 50 tới 950. Vì sao nó tăng rồi giảm chứ không tăng đều?
9. Vì sao hue của cả mười một mức trong thang `brand` gần như không đổi?
10. Nêu ba cái giá của việc dùng `oklch` thay cho hex.
11. Thang `ink` có chroma khác 0. Ý nghĩa của quyết định đó là gì?
12. Khác biệt giữa `--color-ink-50` và `--bg` là gì? Cái tên nói về gì trong mỗi trường hợp?
13. Phát biểu luật "component chỉ dùng biến ngữ nghĩa" và nêu điều gì hỏng khi vi phạm.
14. Vì sao `--border` được khai bằng một màu có alpha thay vì một màu xám cố định?
15. `color-scheme: dark` làm gì? Thiếu nó thì cái gì trông sai?
16. Vì sao dark mode cần một script chạy trước khi trình duyệt vẽ frame đầu tiên?
17. `ThemeToggle` trả về một ô trống ở lần render đầu. Vì sao ô trống chứ không phải `null`?
18. `disableTransitionOnChange` giải quyết vấn đề gì?
19. Vì sao LostLink không định nghĩa lại thang khoảng cách của Tailwind?
20. Vì sao `h-9` đi với `rounded-lg` còn `h-13` đi với `rounded-2xl`?
21. Trong `--shadow-lift`, con số `-28px` ở vị trí nào và làm gì?
22. Trình duyệt vẽ một khung hình qua bốn bước. Animate `width` buộc chạy lại từ bước nào, còn animate `transform` thì sao?
23. Phát biểu luật về thuộc tính được phép animate. Muốn một khối to ra thì dùng gì?
24. `--ease-spring` có một con số vượt quá 1. Nó tạo hiệu ứng gì, và vì sao chỉ dùng ở một chỗ?
25. Vì sao khối `prefers-reduced-motion` đặt `0.01ms` chứ không đặt `0`?
26. Vì sao khối ấy dùng selector `*` thay vì liệt kê các class của dự án?
27. Vì sao hiệu ứng `Magnetic` không được là dấu hiệu duy nhất báo "đây là nút bấm"?
28. Vì sao `useMotionValue` được dùng thay cho `useState` cho vị trí con trỏ?
29. Phát biểu bằng một câu vì sao biểu đồ cần bảng màu riêng.
30. Vì sao cặp đỏ–xanh lá là cặp tệ nhất với người mù màu đỏ–lục? Con số 8% có ý nghĩa gì trong bối cảnh một lớp học?
31. Ba dòng số đo trong `chart-palette.ts` nói ba điều gì? Vì sao mỗi con số đi kèm một ngưỡng?
32. Ở chế độ sáng có một chỗ không đạt ngưỡng. Cách bù trừ là gì, và nguyên tắc bên dưới nó?
33. Vì sao `SERIES_SLOT` gán màu theo thực thể chứ không theo thứ hạng? Kịch bản hỏng là gì?
34. Vì sao `chart-palette.ts` viết bằng hex trong khi cả hệ thống dùng oklch?
35. Vì sao `Button` không có `'use client'`? Khi nào một nút trở thành client?
36. Vì sao `transition-[transform,background-color,...]` tốt hơn `transition-all`?
37. Ba luật mà `field.tsx` ép ở tầng component là gì?
38. `Field` nhận `children` là một hàm. Cách đó loại được nhóm lỗi nào?
39. Vì sao `OptionCard` giữ một `<input type="radio">` thật thay vì dựng một `<div>` trông giống?
40. Vì sao `focus-within` là bắt buộc trong `OptionCard`?
41. Kể lại chuyện hai bản `initials` lệch nhau. Bài học rút ra là gì?
42. `:focus-visible` khác `:focus` ở chỗ nào? Vì sao khác biệt đó quan trọng?
43. Ngưỡng vùng chạm là bao nhiêu? Kích thước mặc định của `Button` có đạt không, còn biến thể `icon` thì sao?
44. Vì sao lỗi bảy trang thiếu `<h1>` không phát hiện được bằng mắt và cũng không phát hiện được bằng cách tìm theo class?
45. Phát biểu nguyên tắc kiểm accessibility rút ra từ câu chuyện đó.

---

## 15.12 Prompt cho chương này

### Prompt 1 — Rà soát một component có tuân thủ design system không

```text
# ROLE
Bạn là kỹ sư frontend giữ design system của một sản phẩm, và bạn quan tâm tới
việc component có dùng đúng token đã có hay không, hơn là tới việc nó có đẹp
không.

# CONTEXT
Dự án LostLink School — web trong trường THPT. Stack: Next.js 16.3 App Router,
React 19.2, TypeScript 5.9, Tailwind CSS 4.3 (cấu hình bằng khối @theme trong
CSS, không có tailwind.config.js).
Design system đã chốt, khai ở src/app/globals.css:
- Thang màu trong @theme: --color-brand-50..950, --color-aqua-300..600,
  --color-magenta-400..500, --color-ink-50..1000.
- Biến ngữ nghĩa ở :root và .dark: --bg, --bg-elevated, --bg-sunken, --fg,
  --fg-muted, --fg-subtle, --border, --border-strong, --card, --card-hover,
  --ring.
- LUẬT: component chỉ được dùng biến ngữ nghĩa, không gọi thẳng thang màu và
  không dùng màu mặc định của Tailwind (slate, gray, zinc...).
- Khoảng cách lấy từ thang mặc định Tailwind, không dùng giá trị tuỳ ý dạng
  p-[19px].
- Chỉ animate transform và opacity. Không transition-all.
- Vòng focus dùng outline màu var(--ring), không được xoá.
- Vùng chạm tối thiểu 44px cho mục tiêu chạm chính.
- Màu không bao giờ là dấu hiệu duy nhất truyền một thông tin.
Component cần soát được dán nguyên văn ở cuối prompt, có đánh số dòng.

# GOAL
Tìm mọi chỗ component này lệch khỏi design system, và với mỗi chỗ, đưa ra đoạn
thay thế. Kết quả là một bảng phát hiện cộng một danh sách sửa.

# CONSTRAINTS
- Không đề xuất thêm token mới vào @theme trừ khi không có token nào phù hợp;
  nếu đề xuất thì phải nói rõ vì sao token hiện có không dùng được
- Không đề xuất thư viện UI nào
- Không bình luận về đặt tên biến hay về cấu trúc file
- Mỗi phát hiện trích tối đa 2 dòng code

# RULES
1. Bảng bốn cột: dòng, luật bị vi phạm, hậu quả nhìn thấy được, đoạn thay thế.
2. Cột "hậu quả" phải mô tả người dùng nào thấy gì sai, ở theme nào, trên thiết
   bị nào — không viết "không nhất quán".
3. Với vi phạm về màu, nói rõ nó hỏng ở light mode, dark mode, hay cả hai.
4. Với vi phạm về chuyển động, nói rõ thuộc tính nào đang buộc trình duyệt tính
   lại layout.
5. Nếu một chỗ trông như vi phạm nhưng đúng vì lý do kỹ thuật (ví dụ thư viện
   ngoài chỉ nhận hex), ghi "hợp lệ — có lý do" và không đề xuất sửa.

# OUTPUT
Trả về một bảng bốn cột, rồi một danh sách sửa đánh số theo mức nghiêm trọng
giảm dần. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi phát hiện có số dòng cụ thể
- [ ] Mọi vi phạm về màu nói rõ hỏng ở theme nào
- [ ] Không đề xuất token mới mà không giải thích
- [ ] Có ít nhất một dòng được đánh giá "hợp lệ — có lý do" nếu component có
      chỗ như vậy
- [ ] Không bình luận về đặt tên hay cấu trúc file
```

**Vì sao prompt này viết như vậy.** Danh sách token được liệt kê **đầy đủ tên** trong CONTEXT, không tóm tắt thành "các biến ngữ nghĩa". Lý do rất thực dụng: nếu mô hình không biết `--fg-subtle` tồn tại, nó sẽ đề xuất thêm một token mới cho chữ mờ, và bạn nhận về một design system phình ra thay vì một component được sửa. RULES số 2 chống lại câu trả lời mà bạn sẽ nhận được nhiều nhất nếu không có nó: "không nhất quán với design system". Câu đó đúng và vô dụng. "Ở light mode, chữ này trắng trên nền trắng nên biến mất hoàn toàn" thì đọc xong là biết mức độ khẩn. RULES số 5 tồn tại vì trong chính LostLink có một chỗ như vậy — bảng màu biểu đồ viết bằng hex vì thư viện chỉ nhận hex — và một bản rà soát coi đó là lỗi sẽ khiến bạn mất thời gian giải thích lại một quyết định đã có lý do ghi trong file.

### Prompt 2 — Chọn bảng màu cho một biểu đồ mới

```text
# ROLE
Bạn là người thiết kế trực quan hoá dữ liệu, và bạn chọn màu bằng số đo chứ
không bằng cảm giác.

# CONTEXT
Dự án LostLink School — hệ thống trong trường THPT Việt Nam, người dùng là học
sinh 12–18 tuổi và giáo viên.
Ràng buộc đã chốt:
- Khoảng 8% nam giới có một dạng mù màu, phổ biến nhất là mù màu đỏ–lục. Ở quy
  mô một lớp 40 học sinh, đó là khoảng một bạn.
- Bảng màu hiện có 4 màu cho 4 series: #3987e5, #d95926, #199e70, #c98500 trên
  nền tối #131826.
- Bảng hiện có đã đo: deuteranopia ΔE nhỏ nhất 9.4 (ngưỡng 8), thị lực thường
  ΔE nhỏ nhất 26.5 (ngưỡng 15), tương phản với nền đều ≥ 3:1.
- Màu được gán theo thực thể, không theo thứ hạng: LOST=0, FOUND=1,
  RETURNED=2, OTHER=3.
- Nguyên tắc cứng: màu không bao giờ là dấu hiệu duy nhất truyền một thông tin.
Yêu cầu mới: một biểu đồ cột chồng hiển thị số tin theo 7 loại đồ phổ biến
nhất, xem được ở cả nền tối #131826 và nền sáng #ffffff.

# GOAL
Đề xuất bảng màu 7 màu cho biểu đồ này, kèm cách kiểm chứng và kèm phương án
bù trừ cho những chỗ không đạt ngưỡng. Kết quả là một bảng màu, một bảng đo dự
kiến, và một danh sách quy tắc hiển thị đi kèm.

# CONSTRAINTS
- Đúng 7 màu, viết dưới dạng hex
- Không dùng cặp đỏ và xanh lá làm hai màu liền kề trong thứ tự series
- Mỗi màu phải đạt tương phản ≥ 3:1 với ít nhất một trong hai nền; nếu chỉ đạt
  một nền thì phải nêu phương án bù
- Không đề xuất thư viện biểu đồ khác
- Không đề xuất dùng lại thang màu thương hiệu

# RULES
1. Với mỗi màu, ghi: hex, tên gọi ngắn, và thực thể nó biểu diễn.
2. Nêu rõ cách kiểm chứng: dùng mô phỏng dạng mù màu nào, đo bằng chỉ số nào,
   ngưỡng bao nhiêu.
3. Nói thẳng nếu 7 màu là quá nhiều để phân biệt tin cậy được, và đề xuất
   phương án thay thế thay vì cố nhồi đủ 7.
4. Danh sách quy tắc hiển thị phải có ít nhất hai đường truyền thông tin ngoài
   màu.
5. Với biểu đồ cột chồng, nói rõ thứ tự chồng và vì sao thứ tự đó.

# OUTPUT
Trả về ba phần có nhãn: "Bảng màu" (bảng 3 cột), "Kiểm chứng" (bảng ngưỡng và
kết quả dự kiến), "Quy tắc hiển thị" (danh sách đánh số). Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đúng 7 màu, mỗi màu có thực thể tương ứng
- [ ] Có nêu rõ dạng mù màu được mô phỏng và chỉ số đo
- [ ] Có ít nhất hai đường truyền thông tin ngoài màu
- [ ] Đã nói thẳng về giới hạn của việc dùng 7 màu
- [ ] Mọi màu không đạt 3:1 ở một nền đều có phương án bù
```

**Vì sao prompt này viết như vậy.** Bảng màu hiện có được đưa vào CONTEXT **kèm kết quả đo**, và đó là chi tiết làm prompt này khác hẳn một prompt hỏi màu thông thường. Nó đặt ra một chuẩn: câu trả lời phải nói được cách kiểm chứng ở cùng mức cụ thể, chứ không được nói "bảng màu này thân thiện với người mù màu". RULES số 3 là dòng quan trọng nhất và cũng là dòng ít trực giác nhất — nó cho phép mô hình **từ chối yêu cầu**. Bảy màu phân biệt được tin cậy là một bài toán khó, và với người mù màu thì gần như không giải được; một câu trả lời cố nhồi đủ bảy sẽ có vài cặp gần nhau tới mức vô dụng, mà bạn không biết cặp nào. Cho phép nói "bảy là quá nhiều, hãy gộp bốn loại ít gặp thành nhóm Khác" là mở đường tới câu trả lời đúng. RULES số 4 và số 5 kéo bài toán ra khỏi vùng màu sắc: với biểu đồ cột chồng, thứ tự chồng ảnh hưởng tới khả năng đọc nhiều hơn màu, vì chỉ có lớp dưới cùng nằm trên một đường cơ sở thẳng.

### Prompt 3 — Viết một component primitive mới ép sẵn luật accessibility

```text
# ROLE
Bạn là kỹ sư viết component dùng chung, và bạn thiết kế API của component sao
cho người dùng nó khó làm sai hơn là làm đúng.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, React 19.2, TypeScript 5.9
strict, Tailwind CSS 4.3.
Quy ước của thư mục src/components/ui/ đã chốt:
- Component ở đây không biết gì về nghiệp vụ đồ thất lạc; chúng dùng lại được
  ở dự án khác.
- Mặc định là Server Component. Chỉ thêm 'use client' khi thật sự cần state,
  effect, hoặc event handler của trình duyệt.
- Biến thể được liệt kê tường minh bằng cva (class-variance-authority), không
  để chỗ gọi tự ghép className.
- Chỉ dùng biến ngữ nghĩa: --bg, --bg-elevated, --bg-sunken, --fg, --fg-muted,
  --fg-subtle, --border, --border-strong, --card, --card-hover, --ring.
- Vòng focus dùng outline màu var(--ring) qua focus-visible, không được xoá.
- Chỉ animate transform và opacity.
- Mọi luật accessibility phải được ép ở tầng component, không để người dùng
  component tự nhớ. Mẫu tham chiếu: component Field nhận children là một hàm
  và tự đưa xuống id, aria-invalid, aria-describedby.
- Khi cần một phần tử tương tác, giữ phần tử HTML thật (input, button) và ẩn
  nó bằng sr-only nếu cần vẽ giao diện khác, thay vì dựng div gắn onClick.

Việc cần làm: viết component `Tabs` — nhóm thẻ chuyển nội dung, dùng ở trang
thống kê để chuyển giữa "Theo ngày", "Theo loại đồ", "Theo vị trí".

# GOAL
Viết component Tabs kèm kiểu TypeScript của nó, sao cho mọi luật accessibility
của mẫu tab được ép sẵn. Kết quả cuối cùng là một khối code kèm đường dẫn file,
và một danh sách những luật đã được ép.

# CONSTRAINTS
- TypeScript strict, không dùng any
- Không thêm dependency mới ngoài những thứ đã có: cva, lucide-react, motion
- Không dùng div gắn onClick thay cho button
- Không xoá vòng focus, không dùng outline: none ở bất kỳ đâu
- Vùng chạm của mỗi tab tối thiểu 44px chiều cao

# RULES
1. Mỗi tab phải là một <button> thật với role="tab", và nhóm phải có
   role="tablist"; panel tương ứng có role="tabpanel".
2. Di chuyển giữa các tab bằng phím mũi tên trái/phải phải hoạt động, và chỉ
   tab đang chọn mới nằm trong thứ tự Tab của trang.
3. Trạng thái đang chọn phải được truyền bằng ít nhất hai dấu hiệu, một trong
   đó không phải màu.
4. Nếu một luật không ép được ở tầng component mà phải phụ thuộc chỗ gọi, nói
   rõ luật nào và vì sao.
5. Gạch đầu dòng cuối cùng phải nêu điều gì vẫn có thể làm sai dù đã có
   component này.

# OUTPUT
Trả về đúng một khối code bắt đầu bằng dòng comment ghi đường dẫn file, rồi
tới một danh sách đánh số tối đa 8 mục nêu những luật đã ép. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi tab là <button>, không phải div
- [ ] Có xử lý phím mũi tên trái/phải
- [ ] Chỉ tab đang chọn có tabIndex 0
- [ ] Trạng thái đang chọn có ít nhất một dấu hiệu không phải màu
- [ ] Chiều cao mỗi tab ít nhất 44px
- [ ] Có nêu điều vẫn có thể làm sai
```

**Vì sao prompt này viết như vậy.** RULES số 1 và số 2 liệt kê **luật của mẫu tab theo chuẩn ARIA** thay vì nói chung chung "phải accessible". Đây là điểm mấu chốt: một mô hình được bảo "làm cho accessible" sẽ rắc vài thuộc tính `aria-label` vào và dừng ở đó, vì đó là thứ dễ nhất và trông giống việc đã làm. Liệt kê ba vai trò cụ thể cộng hành vi phím mũi tên cộng quy tắc `tabIndex` biến yêu cầu mơ hồ thành sáu thứ kiểm được. RULES số 4 và số 5 phục vụ một mục đích chung mà ít prompt nào có: buộc câu trả lời **thừa nhận giới hạn của chính nó**. Một component tab không ép được việc chỗ gọi đặt tên tab cho có nghĩa, và không ép được việc nội dung trong panel có cấu trúc tiêu đề đúng. Biết trước hai chỗ ấy thì bạn kiểm chúng bằng mắt; không biết thì bạn tin rằng dùng component là đủ, và đó chính là cách bảy trang cùng thiếu `<h1>` mà không ai phát hiện.

---

## 15.13 Nếu bị kẹt

**Một lớp Tailwind không có tác dụng gì.** Kiểm ba thứ theo thứ tự. Một, token tương ứng đã khai trong `@theme` chưa — `bg-brand-500` chỉ tồn tại nếu có `--color-brand-500`. Hai, tên lớp có được viết đầy đủ trong file không: Tailwind quét mã nguồn để tìm tên lớp, nên `` className={`bg-brand-${level}`} `` không bao giờ hoạt động, phải viết đủ tên trong một chuỗi. Ba, có lớp nào khác đang thắng không — mở DevTools, chọn phần tử, xem tab Styles và tìm dòng bị gạch ngang.

**Trang nhấp nháy trắng rồi mới sang tối khi tải.** Script của `next-themes` không chạy trước khi trình duyệt vẽ. Kiểm `ThemeProvider` có bọc đúng ở `src/app/layout.tsx` không, và thẻ `<html>` có `suppressHydrationWarning` không — thiếu thuộc tính đó thì React cảnh báo về class do script gắn vào.

**Chữ biến mất ở một trong hai theme.** Bạn đang dùng một màu cố định thay vì biến ngữ nghĩa. Tìm trong component những lớp như `text-white`, `text-black`, `bg-white`, `bg-slate-900` và đổi chúng thành `text-[var(--fg)]`, `bg-[var(--card)]` và tương tự. Cách kiểm nhanh cả trang: bấm nút chuyển theme rồi cuộn từ đầu tới cuối.

**Animation giật trên điện thoại.** Gần như luôn là đang animate một thuộc tính buộc tính lại layout. Mở DevTools, tab Performance, ghi lại vài giây trong lúc hiệu ứng chạy, rồi tìm những vệt màu tím ghi "Layout" hoặc "Recalculate Style" lặp lại đều đặn. Cách sửa: đổi sang `transform` và `opacity`. Nếu đang animate `width` để làm thanh tiến trình, dùng `transform: scaleX()` với `transform-origin: left`.

**Vòng focus không thấy trên một component.** Kiểm xem có `outline: none` hoặc `focus:outline-none` ở đâu đó trong chuỗi class không. Nếu bạn cố ý bỏ outline mặc định để vẽ vòng riêng, hãy chắc là vòng riêng ấy có mặt ở trạng thái `focus-visible` và tương phản đủ với cả hai nền. Nếu phần tử tương tác được ẩn bằng `sr-only`, phần tử bao ngoài phải có `focus-within` — như `OptionCard` làm.

**Không biết chọn màu nào cho một trạng thái mới.** Hỏi hai câu. Một, trạng thái này thuộc nhóm nào trong sáu tone đã có của `Badge`: `neutral`, `brand`, `aqua`, `success`, `warning`, `danger`? Gần như luôn có một cái vừa. Hai, nếu thật sự không vừa, thì màu có phải là cách duy nhất bạn định truyền trạng thái ấy không — nếu đúng vậy thì thiết kế đang có vấn đề lớn hơn chuyện chọn màu.

**Muốn đọc thêm.** Tài liệu Tailwind CSS v4 là nguồn chuẩn cho khối `@theme`, nhưng khi tra trên mạng hãy thêm chữ `v4` vào truy vấn — phần lớn bài viết vẫn nói về `tailwind.config.js`, thứ không còn tồn tại. Với `oklch`, trang `oklch.com` cho bạn một công cụ chọn màu trực quan và chuyển đổi qua lại với hex. Với accessibility, tài liệu WAI-ARIA Authoring Practices mô tả từng mẫu giao diện — tab, dialog, combobox — kèm đúng những phím phải hoạt động; đó là nguồn nên mở mỗi khi bạn định tự dựng một component tương tác thay vì dùng phần tử HTML có sẵn.

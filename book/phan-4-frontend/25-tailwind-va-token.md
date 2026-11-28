# Chương 25 — Tailwind 4 và hệ thống token màu

> **Sau chương này bạn làm được gì**
> - Đọc hiểu trọn vẹn `src/app/globals.css` của LostLink, khối này qua khối khác
> - Thêm được một thang màu `oklch` mới vào `@theme` và dùng nó ngay bằng utility class
> - Phân biệt token gốc với biến ngữ nghĩa, và biết component chỉ được phép chạm vào loại nào
> - Viết được một class riêng đặt đúng `@layer`, có bản dark, không cần tới `!important`
> - Chỉ ra được vì sao `bg-${tone}-500` không bao giờ chạy, và sửa nó theo đúng cách dự án đang làm
>
> **Bạn cần có trước:** Chương 5 (CSS) và Chương 9 (khởi tạo dự án). Dự án chạy được `npm run dev`.   **Thời gian ước lượng:** 150 phút

Hình dung một nhóm ba người làm cùng một trang web. Tuần đầu, người thứ nhất viết nút "Đăng tin" màu xanh tím, chép mã màu từ file thiết kế. Tuần thứ hai, người thứ hai làm trang khác, cần một nút giống hệt, nhưng không tìm thấy chỗ khai báo màu nên mở ảnh chụp màn hình ra, dùng công cụ hút màu, và được một mã lệch đi hai đơn vị. Tuần thứ ba, người thứ nhất thấy nút hơi tối, chỉnh sáng lên một chút — ở đúng một trong hai chỗ. Tuần thứ tư, người thứ ba vào dự án, nhìn hai nút hơi khác nhau, và chọn đại một cái để chép.

Ba tháng sau, tìm chuỗi `#4f46e5` trong repository thì ra một kết quả, nhưng tìm mọi thứ trông na ná xanh tím thì ra mười một sắc. Không ai cố tình. Mỗi lần chỉ lệch một chút, và không có chỗ nào để lệch đó bị chặn lại. Đến lúc khách hàng bảo "đổi màu thương hiệu sang xanh biển", câu trả lời trung thực là: không ai biết phải sửa bao nhiêu chỗ.

Cách chữa nghe đơn giản đến mức dễ bị coi thường: **một chỗ khai báo, mọi nơi dùng**. Màu xanh tím của thương hiệu được đặt tên, đặt ở một file, và mọi component gọi nó bằng tên chứ không bằng mã màu. Cái tên ấy gọi là **design token** — một giá trị thiết kế được đặt tên để dùng lại. Đổi màu thương hiệu khi đó là sửa một dòng.

Chương này đọc trọn file `src/app/globals.css` của LostLink, dòng nào cũng có lý do. Nó dài, nhưng nó là file mà tám chương còn lại của Phần 4 đều dựa vào: Chương 26 dựng bộ component nền trên đúng những biến ở đây, Chương 28 bật tắt dark mode bằng đúng cái class được khai ở dòng 16.

---

## 25.1 Tailwind 4 bỏ `tailwind.config.js`

Nếu bạn từng tìm trên mạng câu "how to add custom color tailwind", gần như chắc chắn bạn sẽ gặp một đoạn hướng dẫn mở file `tailwind.config.js` rồi thêm vào `theme.extend.colors`. Trong dự án này, file đó không tồn tại. Không phải ai đó quên tạo — Tailwind 4 bỏ hẳn nó.

Trước hết, xác nhận version bằng file thật:

```json
/* package.json — trích phần devDependencies */
    "@tailwindcss/postcss": "4.3.3",
    "prettier-plugin-tailwindcss": "0.8.1",
    "tailwindcss": "4.3.3",
```

Bốn chấm ba. Mọi tài liệu bạn tìm thấy nói về `tailwind.config.js`, về `content: []`, về `purge`, đều thuộc về Tailwind 3 hoặc cũ hơn. Chúng không sai vào thời điểm chúng được viết; chúng chỉ không còn áp dụng được. Đây là lý do tài liệu trên mạng hay lệch với thứ bạn nhìn thấy trong repository này, và cũng là lý do khi hỏi một trợ lý AI, bạn phải nói rõ version — phần lớn dữ liệu huấn luyện của chúng thuộc thời v3.

Cấu hình bây giờ nằm ngay trong CSS. Ba dòng đầu tiên có ý nghĩa của `globals.css`:

```css
/* src/app/globals.css */
@import 'tailwindcss';

@custom-variant dark (&:where(.dark, .dark *));

@theme {
```

Dòng `@import 'tailwindcss'` thay thế cho ba directive của v3 mà bạn có thể đã thấy ở đâu đó:

```css
/* Cách của Tailwind 3 — KHÔNG dùng trong dự án này */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Ba dòng cũ nói với công cụ build: "chèn phần reset vào đây, chèn phần component vào đây, chèn phần utility vào đây". Một dòng mới nói gọn hơn: "kéo cả Tailwind vào". Thứ tự bên trong do Tailwind tự quản bằng cascade layer, và mục 25.6 sẽ nói kỹ về chuyện đó.

Khối `@theme` là chỗ thay thế cho toàn bộ `tailwind.config.js`. Mỗi biến khai trong đó làm hai việc cùng lúc, và cái "hai việc" này là ý tưởng trung tâm của Tailwind 4. Comment ở đầu file thật đã ghi rõ:

```css
/* src/app/globals.css — comment đầu file */
/**
 * src/app/globals.css — design token và style nền của toàn hệ thống.
 *
 * Tailwind v4 bỏ file `tailwind.config.js`. Cấu hình bây giờ nằm ngay trong
 * CSS, ở khối `@theme`: mỗi biến khai báo ở đó vừa là CSS custom property
 * dùng được ở mọi nơi, vừa sinh ra một lớp utility tương ứng. Khai báo
 * `--color-brand-500` thì tự có `bg-brand-500`, `text-brand-500`, `ring-brand-500`.
 */
```

Đọc lại câu cuối cho kỹ. Bạn viết đúng một dòng `--color-brand-500: oklch(0.62 0.2 272);` và nhận về hai thứ. Thứ nhất là một CSS custom property — một biến CSS thật — nên ở bất kỳ đâu bạn cũng viết được `background: var(--color-brand-500)`, kể cả trong một file CSS không liên quan gì tới Tailwind. Thứ hai là một họ utility class được sinh tự động: `bg-brand-500`, `text-brand-500`, `border-brand-500`, `ring-brand-500`, `from-brand-500`, `fill-brand-500`, và tất cả những biến thể có `/` để chỉnh độ mờ như `bg-brand-500/15`.

Quy ước đặt tên là thứ khiến chuyện đó chạy được. Tiền tố `--color-*` báo cho Tailwind biết "đây là màu, hãy sinh các utility về màu". Tương tự, `--font-*` sinh ra `font-sans`, `--radius-*` sinh ra `rounded-4xl`, `--shadow-*` sinh ra `shadow-glow`, `--animate-*` sinh ra `animate-aurora`, `--ease-*` sinh ra `ease-out-expo`. Đặt sai tiền tố thì bạn vẫn có một biến CSS dùng được, nhưng không có utility class nào cả — và đó là một trong những chỗ khó hiểu nhất với người mới, vì không có thông báo lỗi nào.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal ở thư mục `lostlink-school/` và chạy `npm run dev`. Trong lúc nó chạy, mở file `src/app/globals.css` bằng editor. Cả chương này bạn sẽ đi lại giữa hai cửa sổ đó: sửa CSS ở editor, xem kết quả ở trình duyệt tại `http://localhost:3000`. Mở thêm DevTools bằng `F12`, chọn một phần tử bất kỳ, rồi sang tab **Computed** và gõ `--` vào ô lọc ở trên. Bạn sẽ thấy danh sách mọi custom property đang có hiệu lực trên phần tử đó cùng giá trị đã tính ra. Đây là cách kiểm tra nhanh nhất xem một token có thật sự tới nơi hay không.

---

## 25.2 `oklch`: ba con số thay cho sáu ký tự hex

Mọi màu trong file này viết bằng `oklch`, không có lấy một mã hex nào trong phần thang màu. Trước khi giải thích cơ chế, cần một hình ảnh.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Tưởng tượng hai hộp màu nước. Hộp thứ nhất chỉ có ba cái đèn: đỏ, lục, lam. Muốn ra một màu, bạn vặn ba núm sáng tối của ba cái đèn rồi nhìn xem chúng trộn ra cái gì. Muốn màu vừa rồi sáng hơn một chút mà vẫn đúng tông, bạn phải vặn cả ba núm, đoán mò, và thường thì màu bị lệch tông. Hộp thứ hai có ba núm khác hẳn: núm thứ nhất chỉnh riêng độ sáng, núm thứ hai chỉnh riêng độ đậm của màu, núm thứ ba xoay quanh vòng tròn cầu vồng để chọn tông. Muốn sáng hơn mà giữ nguyên tông, bạn chỉ vặn đúng núm thứ nhất. Hộp thứ nhất là cách viết màu bằng hex. Hộp thứ hai là `oklch`.

Ba con số trong `oklch(0.62 0.2 272)` chính là ba cái núm ấy.

**L (Lightness) — độ sáng**, chạy từ `0` (đen tuyệt đối) tới `1` (trắng tuyệt đối). Điểm quan trọng: L của `oklch` được thiết kế để khớp với cảm nhận của mắt người, chứ không phải với công suất ánh sáng. Hai màu cùng `L: 0.62` thì mắt bạn thấy chúng sáng ngang nhau thật, dù một cái xanh tím còn một cái vàng.

**C (Chroma) — độ đậm của màu**, bắt đầu từ `0` là xám hoàn toàn và tăng dần cho tới khi màu bão hoà. Khác với "saturation" trong HSL, C không có mốc trần cố định là 100; giới hạn thực tế phụ thuộc vào L và H, và phụ thuộc vào màn hình.

**H (Hue) — góc màu**, tính bằng độ trên một vòng tròn 360 độ. Khoảng 30 là cam, 145 là xanh lá, 200 là xanh lơ, 270 là xanh tím, 330 là hồng cánh sen.

Vì sao chuyện tách rời này đáng để đổi cả một dự án sang cách viết mới? Câu trả lời nằm ở ba chỗ.

Chỗ thứ nhất là **dải màu chuyển mượt**. Một thang màu từ nhạt tới đậm, viết bằng hex, thường có vài bậc bị "hụt" — nhìn thì thấy bậc 400 và bậc 500 gần như giống nhau còn bậc 600 lại tối sầm. Với `oklch`, bạn cho L giảm đều thì các bậc cách nhau đều thật.

Chỗ thứ hai là **text luôn đủ tương phản**. Tiêu chuẩn a11y — accessibility, khả năng dùng được với người khiếm thị hoặc mắt kém — yêu cầu chữ và nền phải chênh nhau đủ nhiều. Khi độ sáng là một con số riêng, bạn kiểm soát được chênh lệch đó bằng cách đọc L, thay vì phải chạy công cụ đo cho từng cặp màu.

Chỗ thứ ba là **gam màu rộng hơn sRGB**. Hex chỉ mô tả được những màu nằm trong sRGB, chuẩn màu của màn hình đời cũ. Màn hình laptop và điện thoại đời mới hiển thị được nhiều hơn thế, và `oklch` mô tả được cả phần dư đó. Trình duyệt tự lo phần còn lại: máy nào hiển thị được thì hiển thị đầy đủ, máy nào không thì tự quy về màu gần nhất.

Bây giờ nhìn thang màu thật của LostLink:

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

Đọc theo cột. Cột L đi từ `0.97` xuống `0.22`, và bước giảm khá đều: `0.03`, `0.05`, `0.08`, `0.10`, `0.09`, `0.08`, `0.08`, `0.07`, `0.06`, `0.11`. Không phải một cấp số cộng hoàn hảo — bậc giữa thang được nới rộng hơn một chút vì đó là vùng mắt phân biệt tốt nhất — nhưng nó đi một chiều, không có bậc nào nhảy ngược.

Cột H gần như đứng yên: `275, 275, 275, 274, 273, 272, 271, 271, 271, 272, 273`. Biên độ dao động đúng bốn độ trên ba trăm sáu mươi độ. Nghĩa là toàn thang là cùng một màu, chỉ khác sáng tối và đậm nhạt. Bốn độ lệch nhỏ ấy là cố ý: màu rất nhạt và màu rất tối cần xoay tông một chút thì mắt mới thấy chúng cùng họ, một mẹo lâu đời của người pha màu.

Cột C thì có hình quả trám: từ `0.02` tăng lên đỉnh `0.22` ở bậc 600 rồi giảm về `0.09`. Chuyện này bắt buộc phải như vậy chứ không phải lựa chọn thẩm mỹ. Màu gần trắng thì không thể đậm — đậm nữa là hết trắng. Màu gần đen cũng vậy. Đỉnh chroma luôn nằm ở khoảng giữa thang.

> **DỪNG LẠI VÀ THỬ.** Mở `src/app/globals.css`, tìm dòng `--color-brand-500: oklch(0.62 0.2 272);` và đổi số cuối thành `20` — góc màu của đỏ cam. Lưu file, nhìn sang trình duyệt. Đếm xem có bao nhiêu chỗ trên trang đổi màu theo: nút chính, vòng focus khi bấm phím Tab, màu bôi đen khi chọn chữ, viền phát sáng khi rê chuột lên thẻ, một nhánh của chữ chuyển màu ở tiêu đề landing. Đó là những chỗ đang gọi tới đúng một token. Sau đó đổi cả thang từ `50` tới `950` sang `20` và xem trang trông thế nào khi thương hiệu là màu cam. Nhớ hoàn tác trước khi commit.

---

## 25.3 Ba thang màu và một nền xanh mực

Ngoài `brand`, dự án còn hai thang màu phụ và một thang trung tính.

```css
/* src/app/globals.css */
  --color-aqua-300: oklch(0.86 0.11 205);
  --color-aqua-400: oklch(0.79 0.14 202);
  --color-aqua-500: oklch(0.72 0.15 200);
  --color-aqua-600: oklch(0.63 0.14 199);

  --color-magenta-400: oklch(0.72 0.2 330);
  --color-magenta-500: oklch(0.64 0.24 329);
```

`aqua` chỉ có bốn bậc, `magenta` chỉ có hai. Không phải làm dở dang — đó là chuyện cố ý. Hai thang này chỉ xuất hiện ở đầu gradient và ở vài điểm nhấn, nên khai đủ bậc dùng tới là được. Khai mười một bậc cho một màu chỉ dùng hai bậc chỉ làm file dài thêm và cho người sau nhiều lựa chọn sai hơn.

Thang thứ tư mới là thang được dùng nhiều nhất, và tên của nó nói ra một quyết định thiết kế:

```css
/* src/app/globals.css */
  /* ── Nền tối: xanh mực, không phải xám ────────────────── */
  --color-ink-50: oklch(0.97 0.007 265);
  --color-ink-100: oklch(0.93 0.01 265);
  --color-ink-200: oklch(0.86 0.014 265);
  --color-ink-300: oklch(0.74 0.02 265);
  --color-ink-400: oklch(0.6 0.026 265);
  --color-ink-500: oklch(0.49 0.03 265);
  --color-ink-600: oklch(0.4 0.032 265);
  --color-ink-700: oklch(0.32 0.032 266);
  --color-ink-800: oklch(0.25 0.03 267);
  --color-ink-850: oklch(0.21 0.028 267);
  --color-ink-900: oklch(0.17 0.026 268);
  --color-ink-950: oklch(0.13 0.024 269);
  --color-ink-1000: oklch(0.1 0.022 270);
```

Nhìn cột C: không bậc nào bằng `0`. Giá trị nhỏ nhất là `0.007`, lớn nhất là `0.032`. Một màu xám thật thì `C = 0`. Thang này giữ lại một chút chroma ở góc `265`–`270`, tức là hơi ngả xanh tím — cùng họ với `brand`.

Vì sao không dùng xám thật? Vì nền xám trung tính trên màn hình lớn nhìn phẳng và thiếu chiều sâu, nhất là ở dark mode khi diện tích nền chiếm gần hết màn hình. Mắt người rất giỏi phát hiện màu, và một mặt phẳng hoàn toàn vô sắc bị đọc là "không có gì" chứ không phải "một mặt tối". Thêm một chút chroma vào — ít tới mức không ai gọi được tên màu — thì cùng độ sáng đó lại được đọc là một vật thể có bề mặt. Đó là lý do gần như mọi giao diện tối được chăm chút đều dùng nền hơi ngả xanh hoặc hơi ngả tím, chứ không dùng `#1a1a1a`.

Chú ý hai bậc lạ trong thang: `ink-850` và `ink-1000`. Tailwind mặc định không có hai bậc này. Chúng có mặt vì dark mode cần một bậc nằm giữa `800` và `900`, và cần một bậc tối hơn `950` để làm nền ngoài cùng. Khi cấu hình nằm trong CSS, thêm một bậc chỉ là thêm một dòng — không phải mở rộng một object JavaScript và cầu cho công cụ hiểu đúng.

> **TỪ HỆ THỐNG THẬT.** Bốn thang màu nằm ở `src/app/globals.css`, dòng 24 tới dòng 58. Comment tiếng Việt trong file ghi rõ ý đồ của từng nhóm: dòng 24 ghi "Màu thương hiệu: indigo → cyan", dòng 45 ghi "Nền tối: xanh mực, không phải xám". Những comment đó không trang trí. Chúng là chỗ người viết sau đọc để biết được phép thêm gì và không được phép thêm gì. Một thang màu không có comment giải thích ý đồ sẽ bị người sau thêm bậc bừa bãi trong vòng vài tháng.

---

## 25.4 Biến ngữ nghĩa: một lớp tên gọi nằm giữa

Đến đây bạn có bốn thang màu và khoảng ba mươi token. Nếu dừng ở đây và cho component gọi thẳng, dự án vẫn chạy — nhưng nó sẽ hỏng theo một kiểu chậm và khó chữa.

Giả sử `ItemCard` viết `bg-ink-900` cho nền thẻ. Trang chạy đẹp ở dark mode. Rồi tới lúc làm light mode: nền thẻ phải là trắng. Bây giờ mỗi component có nền đều phải viết `bg-ink-900 dark:bg-ink-900 bg-white` kiểu gì đó, và bạn phải nhớ làm điều ấy ở cả bốn mươi file. Bỏ sót một file thì có một thẻ đen sì giữa trang trắng. Sáu tháng sau ai đó muốn thêm chế độ tương phản cao, và câu chuyện lặp lại lần thứ ba.

Cách chữa là chèn thêm một lớp tên gọi ở giữa. Thang màu trả lời câu hỏi "màu này là màu gì". Lớp ở giữa trả lời câu hỏi khác hẳn: "cái nền của thẻ là màu nào". Câu hỏi thứ hai có câu trả lời khác nhau tuỳ theme; câu hỏi thứ nhất thì không.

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

Mười bốn cái tên, chia thành năm nhóm. Nhóm nền có ba bậc: `--bg` là nền trang, `--bg-elevated` là mặt phẳng nổi lên trên nó, `--bg-sunken` là mặt phẳng chìm xuống dưới — ô input, khung ảnh chưa tải. Nhóm chữ cũng ba bậc: `--fg` cho chữ chính, `--fg-muted` cho chữ phụ, `--fg-subtle` cho chữ mờ nhất như dòng thời gian dưới thẻ. Nhóm viền có hai mức đậm nhạt. Nhóm thẻ có màu thường và màu khi rê chuột. Còn `--ring` là màu vòng focus.

Ba biến `--aurora-*` và `--grid-line` phục vụ nền trang trí, và chúng viết bằng cú pháp có dấu gạch chéo: `oklch(0.62 0.2 272 / 0.28)`. Số sau dấu gạch chéo là alpha — độ mờ đục, `1` là đặc hoàn toàn, `0` là trong suốt. Đây cũng là một điểm gọn của `oklch` so với hex: không cần đổi sang dạng tám ký tự hay dùng hàm `rgba()` riêng.

Đọc kỹ ba dòng dùng `var()`: `--bg` trỏ tới `--color-ink-50`, `--fg` trỏ tới `--color-ink-950`, `--ring` trỏ tới `--color-brand-500`. Đây là chỗ hai lớp nối vào nhau. Còn `--card: #ffffff` thì viết thẳng mã hex, vì trắng tinh không nằm trong thang nào cả.

Bản dark thay đúng những giá trị đó và không thay gì khác:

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
  /* … */
  color-scheme: dark;
}
```

So sánh hai khối theo từng dòng thì thấy đúng một quy luật: `--bg` và `--fg` đổi chỗ cho nhau ở hai đầu thang `ink`; `--border` chuyển từ đen mờ sang trắng mờ với cùng độ alpha `0.1` và `0.18`; `--ring` xuống một bậc từ `brand-500` sang `brand-400` vì trên nền tối màu sáng hơn mới nhìn rõ. Nhớ rằng đây là toàn bộ những gì phải viết cho dark mode. Không có component nào phải biết đang ở theme nào.

Dòng cuối mỗi khối, `color-scheme`, làm một việc mà nhiều người bỏ qua rồi thắc mắc. Nó nói với trình duyệt: trang này đang ở chế độ sáng hay tối. Trình duyệt dùng thông tin đó để vẽ những thứ **không thuộc quyền của CSS bạn viết** — thanh scrollbar mặc định, ô `<input type="date">` với cái lịch bật ra, ô `<select>` với danh sách xổ xuống, và nền mặc định của trang trước khi CSS kịp tải. Quên `color-scheme: dark` thì bạn sẽ có một trang tối rất đẹp với một thanh scrollbar trắng chói bên phải, và cái lịch chọn ngày trong form báo mất đồ thì trắng toát.

### Luật của dự án

Từ đó ra một luật, và nó là luật cứng: **component chỉ được dùng biến ngữ nghĩa, không gọi thẳng thang màu.** Bằng chứng nằm ngay trong code.

```tsx
// src/components/ui/button.tsx — trích phần variants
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
```

Ba variant `secondary`, `outline`, `ghost` không có lấy một tên màu nào. Chúng nói bằng vai trò: chữ là `var(--fg)`, nền khi rê chuột là `var(--card-hover)`, viền là `var(--border-strong)`. Cú pháp `text-[var(--fg)]` với cặp ngoặc vuông là **arbitrary value** — cách nhét một giá trị tuỳ ý vào utility class của Tailwind. Ba variant đó tự động đúng ở cả hai theme, không cần một dòng `dark:` nào.

Variant `primary` thì có `from-brand-600 via-brand-500 to-aqua-500`. Đây là ngoại lệ có lý do: nút chính mang màu thương hiệu, và màu thương hiệu thì giống nhau ở mọi theme. Ngoại lệ như vậy được phép, miễn là bạn trả lời được câu hỏi "nếu đổi theme thì cái này có phải đổi không". Nếu câu trả lời là "không", gọi thẳng thang màu là đúng.

Trong `ItemCard` cũng vậy:

```tsx
// src/components/item/item-card.tsx
      <div className="bg-[var(--bg-sunken)] relative aspect-[4/3] overflow-hidden">
```

và dòng chữ phụ dưới thẻ:

```tsx
// src/components/item/item-card.tsx
        <p className="line-clamp-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          {item.description}
        </p>
```

Nếu ngày mai trường muốn một theme màu nâu ấm cho dịp lễ, bạn thêm một class `.warm` với mười bốn dòng như `.dark`, và cả bốn mươi component đi theo mà không ai phải mở chúng ra.

> **TỪ HỆ THỐNG THẬT.** Khối `:root` nằm ở `src/app/globals.css` dòng 124–143, khối `.dark` ở dòng 145–164. Hai khối này cố ý viết cùng thứ tự biến, dòng nào ở đây thì có dòng tương ứng ở kia. Khi thêm một biến ngữ nghĩa mới, thêm ở cả hai chỗ và giữ đúng vị trí — như vậy đặt hai khối cạnh nhau là so được bằng mắt. Một biến chỉ có ở `:root` mà thiếu ở `.dark` sẽ dùng giá trị của light mode ngay giữa dark mode, và kiểu lỗi đó không có thông báo.

---

## 25.5 `@custom-variant dark`: dark mode theo class, không theo hệ điều hành

Dòng 16 của file quyết định dark mode bật bằng cách nào:

```css
/* src/app/globals.css */
@custom-variant dark (&:where(.dark, .dark *));
```

Câu này nói với Tailwind: khi thấy một class có tiền tố `dark:` — ví dụ `dark:bg-ink-900` — hãy sinh ra CSS chỉ áp dụng khi phần tử đó **là** `.dark` hoặc **nằm trong** `.dark`.

Cách còn lại, và cũng là cách mặc định của nhiều dự án, là dựa vào `@media (prefers-color-scheme: dark)` — tức là hỏi hệ điều hành. Dự án này không chọn cách đó, vì một lý do đơn giản: người dùng phải tự chọn được. Một học sinh để máy ở chế độ sáng vì lớp học sáng, nhưng lại thích giao diện tối cho ứng dụng này thì sao? Với `prefers-color-scheme`, bạn không cho họ lựa chọn nào ngoài việc đổi cài đặt của cả máy. Với class, bạn có một cái nút, và Chương 28 sẽ dựng cái nút đó bằng `next-themes`, thư viện đã nằm sẵn trong `package.json` ở dòng `"next-themes": "0.4.6"`.

Phần khó hiểu của dòng trên là `:where()`. Bạn viết được `&:is(.dark, .dark *)` và selector sẽ chọn đúng những phần tử ấy. Khác biệt nằm ở specificity — độ ưu tiên khi hai quy tắc CSS cùng nhắm vào một phần tử. Bình thường, thêm một class vào selector làm nó nặng thêm; selector nặng hơn thì thắng. `:where()` là ngoại lệ được thiết kế riêng: mọi thứ đặt trong nó có specificity bằng **không**.

Hệ quả rất thiết thực. Với `:where()`, class `dark:bg-ink-900` nặng đúng bằng class `bg-white` thường, nên thứ tự trong file quyết định cái nào thắng — và Tailwind kiểm soát được thứ tự đó. Không có `:where()`, mọi utility có `dark:` đều nặng hơn utility thường một bậc, và bạn rơi vào cuộc leo thang quen thuộc: viết thêm một class không đè được, phải thêm `!important`, rồi cái `!important` ấy chặn luôn thứ khác. Toàn bộ Tailwind được xây trên nguyên tắc "mọi utility nặng ngang nhau, ai đứng sau thì thắng", và `:where()` là thứ giữ nguyên tắc đó không bị vỡ khi có dark mode.

---

## 25.6 Ba cascade layer và luật thắng thua

CSS có một cơ chế tương đối mới tên là **cascade layer** — nhóm các quy tắc thành từng tầng có thứ tự ưu tiên định trước. Ý tưởng: thay vì để specificity quyết định ai thắng, bạn khai báo trước rằng tầng này luôn thua tầng kia, bất kể selector nặng nhẹ ra sao.

Tailwind định nghĩa sẵn ba tầng, xếp theo thứ tự thắng dần: `base` thua `components`, `components` thua `utilities`. Một quy tắc trong `utilities` luôn đè quy tắc trong `components` kể cả khi selector của nó nhẹ hơn.

Luật đó cho bạn một tiêu chí rõ ràng để xếp class tự viết vào đúng chỗ.

**`@layer base`** dành cho những thứ áp lên thẻ HTML trần, không cần class nào. Đây là chỗ đặt reset, font mặc định, màu nền `body`, kiểu chữ của `h1`–`h4`, vòng focus.

```css
/* src/app/globals.css */
@layer base {
  * {
    border-color: var(--border);
  }

  html {
    scroll-behavior: smooth;
    -webkit-tap-highlight-color: transparent;
  }

  body {
    background-color: var(--bg);
    color: var(--fg);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
    overflow-x: hidden;
  }

  /* Vòng focus phải nhìn thấy rõ. Đây là điều kiện để dùng được bằng bàn phím. */
  :focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
    border-radius: 6px;
  }
```

Khối `*` ở đầu đặt màu viền mặc định cho mọi phần tử, nên trong component bạn chỉ cần viết `border` hay `border-t` là có ngay viền đúng màu theme, không phải viết thêm `border-[var(--border)]` mỗi lần. `-webkit-tap-highlight-color: transparent` bỏ cái ô xanh nhấp nháy khi chạm vào link trên điện thoại. `overflow-x: hidden` chặn cuộn ngang, cần thiết vì trang có mấy khối trang trí tràn ra ngoài mép.

Khối `:focus-visible` đáng đọc kỹ. `:focus-visible` khác `:focus` ở chỗ nó chỉ kích hoạt khi trình duyệt cho rằng người dùng đang dùng bàn phím, chứ không phải khi họ vừa bấm chuột. Nhờ vậy bạn giữ được vòng focus rõ ràng cho người điều hướng bằng phím Tab mà không làm mọi nút nhấp nháy khi bấm chuột. Comment trong file gọi đây là "điều kiện để dùng được bằng bàn phím", và đó không phải nói quá: xoá vòng focus đi là khoá cửa với một nhóm người dùng.

**`@layer components`** dành cho những class có tên, gói nhiều thuộc tính lại thành một khái niệm — `.glass`, `.skeleton`, `.border-glow`. Đặt ở tầng này vì bạn muốn utility đè được chúng: viết `<div className="glass bg-red-500">` thì nền đỏ phải thắng nền của `.glass`. Nếu `.glass` nằm ở `utilities`, hai bên ngang hàng và kết quả phụ thuộc vào thứ tự sinh ra — một chuyện bạn không kiểm soát được.

**`@layer utilities`** dành cho những class làm đúng một việc nhỏ và bạn muốn nó thắng mọi thứ khác.

```css
/* src/app/globals.css */
@layer utilities {
  .mask-fade-b {
    -webkit-mask-image: linear-gradient(to bottom, #000 60%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 60%, transparent 100%);
  }
  .mask-fade-x {
    -webkit-mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
    mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
  }
  .perspective {
    perspective: 1200px;
  }
  .preserve-3d {
    transform-style: preserve-3d;
  }
}
```

Bốn class này mỗi cái đặt đúng một thuộc tính. `.mask-fade-b` làm mép dưới của một khối mờ dần thành trong suốt — dùng cho danh sách dài bị cắt ngang. `.mask-fade-x` làm mờ hai mép trái phải, dùng cho hàng chip lọc cuộn ngang. Chúng thuộc `utilities` vì tính chất của chúng đúng là tính chất của utility: một việc, tên nói lên việc đó, và khi bạn viết nó cạnh một class khác thì bạn muốn nó có tác dụng.

Phép thử để xếp một class mới: *class này là một khái niệm hay một thuộc tính?* "Thẻ kính" là khái niệm — `components`. "Làm mờ mép dưới" là thuộc tính — `utilities`.

---

## 25.7 Đọc từng class tự viết

Phần này là ruột của file. Bảy class trong `@layer components`, mỗi cái giải quyết một chuyện cụ thể.

### `.bg-grid` và `.bg-grid-sm` — vẽ lưới bằng gradient

```css
/* src/app/globals.css */
  /* Nền lưới mờ, gợi cảm giác bản đồ kỹ thuật. */
  .bg-grid {
    background-image:
      linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
    background-size: 56px 56px;
  }

  .bg-grid-sm {
    background-image:
      linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
    background-size: 20px 20px;
  }
```

Mẹo ở đây nằm ở chỗ một `linear-gradient` không nhất thiết phải chuyển màu dần dần. Viết `linear-gradient(to right, var(--grid-line) 1px, transparent 1px)` nghĩa là: từ mép trái tới vị trí 1px thì màu là `--grid-line`, và cũng tại vị trí 1px đã là `transparent`. Hai mốc trùng nhau nên không có vùng chuyển tiếp nào — bạn được một vạch dọc sắc nét rộng 1px, phần còn lại trong suốt.

`background-size: 56px 56px` bắt hình nền lặp lại mỗi 56 pixel. Vạch dọc lặp 56px một lần cho ra các đường kẻ dọc. Gradient thứ hai làm y hệt theo chiều dọc, cho ra các đường kẻ ngang. Hai lớp chồng lên nhau thành lưới ô vuông.

Vì sao không dùng một file ảnh PNG lưới rồi `background-repeat`? Ba lý do. Ảnh phải tải về, tức thêm một request và vài kilobyte. Ảnh có màu cố định, nên bạn cần hai file cho hai theme, còn ở đây `var(--grid-line)` tự đổi theo `.dark`. Và ảnh có độ phân giải cố định, nên trên màn hình Retina nó bị mờ, còn gradient thì trình duyệt vẽ lại đúng độ nét ở mọi mật độ điểm ảnh. `ItemCard` dùng `.bg-grid-sm` làm nền cho ô ảnh khi món đồ không có ảnh, ở dòng 47 của `item-card.tsx`.

### `.glass` — làm mờ thứ nằm sau

```css
/* src/app/globals.css */
  /* Thẻ kính: nền mờ, viền sáng một cạnh. */
  .glass {
    background: var(--card);
    backdrop-filter: blur(18px) saturate(140%);
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    border: 1px solid var(--border);
  }
```

Điểm cần phân biệt cho rõ: `filter` và `backdrop-filter` nghe giống nhau nhưng làm hai việc khác hẳn. `filter: blur(18px)` làm mờ **chính phần tử đó** — chữ trong thẻ nhoè đi, không đọc được. `backdrop-filter: blur(18px)` làm mờ **mọi thứ nằm phía sau phần tử**, nhìn qua phần trong suốt của nó, còn nội dung bên trong vẫn sắc nét. Đó là hiệu ứng kính mờ mà bạn thấy ở thanh điều khiển của điện thoại.

Để hiệu ứng có tác dụng, nền của phần tử phải có phần trong suốt. Nhìn lại `--card` ở dark mode: `oklch(0.17 0.026 268 / 0.72)` — alpha `0.72`, tức là 28% trong suốt. Ở light mode `--card` là `#ffffff` đặc hoàn toàn, nên `backdrop-filter` gần như không có tác dụng gì. Đó là chuyện có tính toán: hiệu ứng kính đẹp ở nền tối có aurora chuyển động phía sau, còn ở nền sáng thì nó chỉ làm chữ khó đọc.

`saturate(140%)` tăng độ đậm màu của phần nền phía sau lên 1,4 lần. Không có nó, hình nền bị blur trông nhợt nhạt vì blur trộn các màu lại với nhau và kéo tất cả về xám.

Dòng `-webkit-backdrop-filter` viết y hệt dòng trên là tiền tố dành cho Safari. Safari trên iOS vẫn cần tiền tố này ở một số version còn đang được dùng; thiếu nó thì trên iPhone hiệu ứng kính biến mất hoàn toàn mà trên máy bạn thì vẫn đẹp. Quy tắc chung: dòng có tiền tố viết **trước** dòng không tiền tố, để trình duyệt hiểu bản chuẩn thì bản chuẩn ghi đè. Ở đây file viết ngược lại, không tiền tố trước rồi mới tiền tố — với `backdrop-filter` thì không hại gì vì hai giá trị giống hệt nhau, nhưng thói quen an toàn hơn là viết theo thứ tự chuẩn.

> **ĐÁNH ĐỔI.** `backdrop-filter` là một trong vài thuộc tính CSS tốn kém nhất. Với mỗi phần tử có nó, trình duyệt phải chụp lại vùng nền phía sau, làm mờ trên GPU, rồi vẽ đè lên — mỗi khung hình, mỗi lần cuộn. Một trang feed 24 thẻ, thẻ nào cũng `.glass`, là 24 lần như vậy. Trên laptop đời mới bạn không nhận ra; trên điện thoại tầm trung của học sinh, cuộn trang bắt đầu giật. Đừng đặt `.glass` lên phần tử có diện tích rất lớn, đừng lồng `.glass` trong `.glass`, và khi làm một danh sách dài thì cân nhắc dùng nền đặc cho từng thẻ và chỉ để kính ở header. Chương 30 sẽ đo lại chuyện này khi dựng feed thật.

### `.glass-hover` — liệt kê từng property thay vì `all`

```css
/* src/app/globals.css */
  .glass-hover {
    transition: background-color 240ms var(--ease-out-expo),
      border-color 240ms var(--ease-out-expo),
      transform 320ms var(--ease-out-expo),
      box-shadow 320ms var(--ease-out-expo);
  }
  .glass-hover:hover {
    background: var(--card-hover);
    border-color: var(--border-strong);
    transform: translateY(-3px);
    box-shadow: var(--shadow-lift);
  }
```

Viết `transition: all 240ms` ngắn hơn bốn dòng và cám dỗ hơn nhiều. Đừng.

Lý do thứ nhất là hiệu năng. `all` bảo trình duyệt theo dõi **mọi** thuộc tính có thể animate được, kể cả những thuộc tính bắt nó tính lại layout của cả trang như `width`, `height`, `padding`, `top`. Bạn không định animate chúng, nhưng nếu một class khác vô tình đổi một trong số đó lúc hover, bạn có một animation không ai muốn và rất khó truy ra nguồn gốc.

Lý do thứ hai là kiểm soát thời lượng. Ở đây màu chạy trong `240ms` còn dịch chuyển và đổ bóng chạy trong `320ms`. Con số lệch nhau là cố ý: màu đổi nhanh cho cảm giác phản hồi tức thì, còn chuyển động chậm hơn một chút cho cảm giác vật thể có khối lượng. Với `all` bạn chỉ có một con số cho tất cả.

Lý do thứ ba là tránh những thứ không nên animate. Chuyển `display` hay `visibility` bằng transition cho ra kết quả lạ. Liệt kê tường minh thì bạn biết chính xác cái gì đang chuyển động.

`ItemCard` gắn cả ba class cùng lúc:

```tsx
// src/components/item/item-card.tsx
    <article
      className={cn(
        'glass glass-hover border-glow group relative flex flex-col overflow-hidden rounded-2xl',
        className,
      )}
    >
```

Comment ở đầu file đó nói rõ lý do chọn CSS thay vì thư viện animation: "Hiệu ứng hover được làm bằng CSS thuần (`glass-hover`, `border-glow` trong globals.css) chứ không bằng Framer Motion — cùng kết quả, không tốn JS." Thẻ item là component được render nhiều nhất trong sản phẩm, và giữ nó là Server Component nghĩa là một trang 18 thẻ không gửi thêm dòng JavaScript nào.

### `.text-gradient` — chữ mang màu của hình nền

```css
/* src/app/globals.css */
  /* Chữ chuyển màu. Dùng rất tiết chế — mỗi trang một cụm là đủ. */
  .text-gradient {
    background: linear-gradient(
      100deg,
      var(--color-brand-400) 0%,
      var(--color-aqua-400) 48%,
      var(--color-magenta-400) 100%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
```

Cơ chế gồm ba bước, và cả ba phải có đủ. Bước một: đặt một gradient làm hình nền của phần tử. Bước hai: `background-clip: text` bảo trình duyệt chỉ vẽ hình nền ở **trong phạm vi hình dạng của chữ**, phần còn lại bỏ đi. Bước ba: `color: transparent` làm màu chữ trong suốt, để nhìn xuyên qua chữ thấy được hình nền đã bị cắt theo hình chữ.

Thiếu bước ba thì chữ màu đen che kín gradient và bạn không thấy gì khác thường. Thiếu bước hai thì bạn được một khối chữ vô hình trên một nền gradient hình chữ nhật.

> **ĐÁNH ĐỔI.** Chữ chuyển màu bắt mắt đúng một lần. Dùng cho tiêu đề hero của landing page thì nó là điểm nhấn; dùng cho ba tiêu đề mục và hai con số thống kê trên cùng một trang thì mắt hết chỗ nghỉ và cả trang trông rẻ tiền. Comment trong file viết "mỗi trang một cụm là đủ", và đó là con số nên giữ. Còn một cái giá nữa: `color: transparent` khiến công cụ kiểm tra tương phản tự động không đo được, và nếu một nhánh của gradient rơi vào vùng gần giống màu nền thì đoạn chữ đó tụt tương phản mà không ai phát hiện. Đừng đặt `.text-gradient` lên chữ nhỏ, đừng đặt lên đoạn văn, và luôn kiểm tra bằng mắt ở cả light lẫn dark mode trước khi chốt.

### `.border-glow` — khoét ruột một hình chữ nhật gradient

Đây là chỗ khó nhất của cả chương. Đọc chậm.

```css
/* src/app/globals.css */
  /* Viền phát sáng chạy quanh thẻ khi hover. */
  .border-glow {
    position: relative;
    isolation: isolate;
  }
  .border-glow::before {
    content: '';
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    padding: 1px;
    background: linear-gradient(
      130deg,
      transparent 20%,
      var(--color-brand-500) 45%,
      var(--color-aqua-400) 60%,
      transparent 80%
    );
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    opacity: 0;
    transition: opacity 320ms var(--ease-out-expo);
    z-index: -1;
  }
  .border-glow:hover::before,
  .border-glow:focus-within::before {
    opacity: 1;
  }
```

Bài toán: vẽ một đường viền 1px mang màu gradient chạy quanh thẻ. CSS không cho `border-color` nhận gradient — `border` chỉ nhận màu đơn. Nên phải làm vòng.

**Bước 1 — dựng một tấm gradient phủ kín thẻ.** `::before` là một phần tử giả, không có trong HTML nhưng trình duyệt vẫn vẽ. `position: absolute` cộng `inset: -1px` đặt nó trùm lên thẻ và thò ra ngoài 1px mỗi cạnh. `border-radius: inherit` cho nó bo góc giống hệt thẻ cha, nên nó không bị lòi góc vuông ra ngoài. `background: linear-gradient(...)` tô cả tấm.

Tới đây bạn có một hình chữ nhật gradient đặc ruột nằm trùm lên thẻ. Bây giờ phải khoét ruột nó đi, chỉ chừa lại đúng đường viền 1px.

**Bước 2 — hai tấm bìa và phép trừ.** Đây là chỗ `mask` vào cuộc. Một mask trong CSS là một tấm khuôn: chỗ nào của khuôn có màu đen đặc thì phần tử hiện ra ở đó, chỗ nào trong suốt thì phần tử bị giấu.

Dòng `mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);` khai hai tấm khuôn cùng lúc, ngăn nhau bằng dấu phẩy. Cả hai đều là `linear-gradient(#000 0 0)` — cách viết ngắn cho "một mảng đen đặc, không chuyển màu gì cả", tức một tấm bìa đen kín.

Khác biệt duy nhất giữa hai tấm là chữ `content-box` ở tấm thứ nhất. Đó là **mask-origin**: tấm bìa thứ nhất chỉ trải trên vùng content box, tức là phần bên trong sau khi trừ `padding`. Mà `padding: 1px` đã được đặt ở trên. Vậy tấm thứ nhất nhỏ hơn tấm thứ hai đúng 1px mỗi cạnh. Tấm thứ hai không ghi gì nên dùng mặc định là `border-box`, tức phủ kín cả phần tử.

Hình dung bằng giấy: bạn có một tấm bìa to bằng cả thẻ, và một tấm bìa nhỏ hơn nó đúng 1 milimét mỗi cạnh, đặt chồng lên giữa. Phần chênh lệch giữa hai tấm là một cái khung viền 1 milimét chạy quanh.

**Bước 3 — lấy phần chênh lệch.** `mask-composite: exclude` nói: kết quả cuối cùng là phần thuộc về **một trong hai** tấm nhưng không thuộc về cả hai. Chỗ nào chỉ có tấm to phủ mà tấm nhỏ không phủ — chính là cái khung 1px — thì giữ lại. Chỗ nào cả hai tấm cùng phủ, tức toàn bộ ruột, thì bị loại. Kết quả: gradient chỉ hiện ra ở đúng đường viền 1px.

Dòng `-webkit-mask-composite: xor` ngay trên đó là bản cũ của cùng một phép toán, dành cho những trình duyệt nền WebKit chưa hiểu tên chuẩn. Hai tên khác nhau nhưng cùng nghĩa, và bạn cần cả hai. Đây là một trong những chỗ dễ sai nhất: viết `-webkit-mask-composite: exclude` sẽ không chạy vì bản cũ không có giá trị tên đó, còn viết `mask-composite: xor` cũng không chạy vì bản chuẩn không có `xor`.

**Bước 4 — xếp lớp cho đúng.** `z-index: -1` đẩy `::before` ra sau nội dung của thẻ, để chữ và ảnh không bị viền đè lên. Nhưng `z-index: -1` có một tác dụng phụ nguy hiểm: nó có thể đẩy phần tử ra sau cả nền của tổ tiên, làm viền biến mất hoàn toàn. `isolation: isolate` trên phần tử cha ngăn chuyện đó, bằng cách tạo một **stacking context** mới — một không gian xếp lớp riêng mà `z-index` bên trong không thoát ra khỏi được. Hai dòng `position: relative` và `isolation: isolate` ở khối `.border-glow` chính là để phục vụ chuyện này.

**Bước 5 — bật tắt.** `opacity: 0` mặc định, `opacity: 1` khi `:hover` hoặc `:focus-within`. Có `:focus-within` là chi tiết a11y đáng học: `:focus-within` đúng khi bất kỳ phần tử con nào bên trong đang được focus. Người dùng bàn phím bấm Tab tới cái link trong thẻ sẽ thấy đúng hiệu ứng mà người dùng chuột thấy khi rê lên.

> **CHẾ ĐỘ HỎNG.** Viền `.border-glow` không hiện. Kiểm tra theo đúng thứ tự sau. Một: phần tử cha có `position: relative` chưa — thiếu nó thì `::before` với `position: absolute` sẽ neo vào một tổ tiên xa hơn và bay đi đâu đó. Hai: có `content: ''` trong `::before` chưa — thiếu `content` thì pseudo-element không tồn tại, đây là lỗi phổ biến nhất và không có cảnh báo nào. Ba: tên giá trị mask-composite có đúng cặp không — `mask-composite: exclude` đi với `-webkit-mask-composite: xor`, đảo hay trộn hai tên là hỏng. Bốn: mở DevTools, chọn phần tử, tick tạm `opacity: 1` trong panel Styles để xem viền có ở đó mà chỉ đang trong suốt hay không. Năm: nếu viền hiện nhưng đặc ruột, `padding: 1px` đã bị một class khác ghi đè — `.border-glow` phụ thuộc vào `padding` để tính tấm mask nhỏ.

### `.skeleton` — vệt sáng chạy qua khung chờ

```css
/* src/app/globals.css */
  /* Khối skeleton lúc chờ dữ liệu. */
  .skeleton {
    background: linear-gradient(
      90deg,
      var(--bg-sunken) 25%,
      var(--card-hover) 50%,
      var(--bg-sunken) 75%
    );
    background-size: 200% 100%;
    animation: var(--animate-shimmer);
  }
```

Gradient có ba mốc: tối ở 25%, sáng ở 50%, tối lại ở 75%. Đó là một vệt sáng nằm giữa một dải tối.

`background-size: 200% 100%` làm hình nền rộng gấp đôi phần tử. Nghĩa là tại một thời điểm, phần tử chỉ nhìn thấy một nửa của gradient — nếu vệt sáng đang ở nửa kia thì bạn thấy toàn màu tối.

```css
/* src/app/globals.css */
@keyframes shimmer {
  from { background-position: -200% 0; }
  to { background-position: 200% 0; }
}
```

Animation kéo hình nền từ vị trí `-200%` sang `200%`, làm vệt sáng trôi từ trái sang phải qua khối. Chú ý là nó dịch chuyển `background-position` chứ không dịch chuyển phần tử — không có phần tử nào phải vẽ lại vị trí, nên trình duyệt xử lý rất rẻ dù có tám mươi khối skeleton trên màn hình.

`animation: var(--animate-shimmer)` gọi tới token đã khai trong `@theme`: `shimmer 2.4s linear infinite`. Component nào cần chỉ việc gắn class:

```tsx
// src/components/ui/primitives.tsx
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('skeleton rounded-lg', className)} {...props} />
}
```

Và trang chờ mặc định dựng khung bằng đúng component đó:

```tsx
// src/app/loading.tsx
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
```

Comment đầu `loading.tsx` giải thích vì sao khung chờ phải có hình dạng giống nội dung thật: "Một vòng xoay ở giữa màn hình không cho biết gì; một khung xám đúng chỗ tiêu đề và đúng chỗ lưới thẻ thì cho biết trang sắp hiện ra trông thế nào, và trang không bị nhảy khi dữ liệu về."

### `.no-scrollbar` và `.stretched-link`

```css
/* src/app/globals.css */
  /* Ẩn thanh cuộn nhưng vẫn cuộn được — dùng cho hàng chip lọc. */
  .no-scrollbar {
    scrollbar-width: none;
    -ms-overflow-style: none;
  }
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }

  /* Link phủ toàn bộ thẻ mà vẫn giữ được các nút bên trong bấm được. */
  .stretched-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
  }
```

`.no-scrollbar` cần ba dòng vì ba dòng đó nói với ba nhóm trình duyệt khác nhau: `scrollbar-width` là chuẩn và Firefox hiểu, `-ms-overflow-style` dành cho Edge đời cũ, `::-webkit-scrollbar { display: none }` dành cho Chrome và Safari. Cần nhớ rằng ẩn scrollbar không phải chuyện vô hại — người dùng mất tín hiệu thị giác báo rằng vùng này cuộn được. Chỉ dùng cho hàng chip lọc ngang, nơi các chip bị cắt ở mép phải đã tự nói lên rằng còn nữa.

`.stretched-link` giải quyết một bài toán quen: cả thẻ nên bấm được, nhưng không thể bọc cả thẻ trong một thẻ `<a>` vì bên trong thẻ còn nút và link khác, mà HTML cấm lồng link trong link.

Cách làm: gắn `.stretched-link` vào **một** link thật bên trong thẻ, thường là tiêu đề. Pseudo-element `::after` của link đó được `position: absolute` với `inset: 0`, tức căng ra phủ kín phần tử định vị gần nhất. Phần tử định vị gần nhất chính là thẻ cha, vì thẻ cha có `position: relative`. Kết quả: một tấm phủ vô hình che kín cả thẻ, và bấm vào chỗ nào trên tấm phủ đó cũng là bấm vào link.

`z-index: 1` nâng tấm phủ lên trên nền và ảnh. Nhưng bất kỳ phần tử nào bên trong có `position` riêng và `z-index` cao hơn — hoặc chỉ cần có `position: relative` và đứng sau trong DOM — vẫn nằm trên tấm phủ và vẫn bấm được bình thường. Nhờ vậy nút "Lưu tin" ở góc thẻ không bị tấm phủ nuốt mất.

Trong `ItemCard`, tiêu đề là chỗ mang class đó:

```tsx
// src/components/item/item-card.tsx
        <h3 className="line-clamp-2 leading-snug font-semibold">
          <Link href={`/tin/${item.publicId}`} className="stretched-link">
            {item.title}
          </Link>
        </h3>
```

Cách này còn có một cái lợi về a11y mà bọc `<div onClick>` không có: người dùng bàn phím vẫn Tab tới đúng một link có text rõ ràng, và trình đọc màn hình đọc ra tên món đồ chứ không đọc "clickable div".

---

## 25.8 `@theme` còn khai gì nữa

Màu không phải thứ duy nhất đáng đặt tên.

```css
/* src/app/globals.css */
  /* ── Bo góc và đổ bóng ────────────────────────────────── */
  --radius-4xl: 2rem;
  --radius-5xl: 2.5rem;

  --shadow-glow: 0 0 0 1px oklch(0.62 0.2 272 / 0.28), 0 8px 40px -12px oklch(0.62 0.2 272 / 0.55);
  --shadow-glow-aqua: 0 0 0 1px oklch(0.72 0.15 200 / 0.3), 0 8px 40px -12px oklch(0.72 0.15 200 / 0.5);
  --shadow-lift: 0 24px 60px -28px oklch(0.13 0.024 269 / 0.75);

  /* ── Nhịp chuyển động ─────────────────────────────────── */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

  --animate-aurora: aurora 26s ease-in-out infinite;
  --animate-float: float 7s ease-in-out infinite;
  --animate-shimmer: shimmer 2.4s linear infinite;
  --animate-scan: scan 3.6s linear infinite;
  --animate-pulse-ring: pulse-ring 2.6s ease-out infinite;
  --animate-marquee: marquee 32s linear infinite;
  --animate-tick: tick 0.6s var(--ease-spring);
```

Hai token `--radius-*` bổ sung hai bậc bo góc lớn hơn mức Tailwind cho sẵn, dùng được ngay bằng `rounded-4xl` và `rounded-5xl`.

Ba token đổ bóng có cấu trúc đáng đọc. `--shadow-glow` gồm hai bóng ngăn nhau bằng dấu phẩy: bóng thứ nhất `0 0 0 1px` không lệch, không mờ, chỉ nở ra 1px — đó thực chất là một đường viền màu; bóng thứ hai `0 8px 40px -12px` lệch xuống 8px, mờ 40px, co lại 12px, cho ra một quầng sáng đổ xuống dưới. Cặp "viền mảnh cộng quầng khuếch tán" là công thức làm ra cảm giác phát sáng.

Hai token easing cần một hình ảnh. **Easing** là cách một chuyển động phân bổ thời gian: nó nhanh dần, chậm dần, hay đều? `cubic-bezier` mô tả điều đó bằng một đường cong kéo bởi hai tay nắm, mỗi tay nắm hai con số.

Với `--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)`, con số `1` ở vị trí thứ hai kéo đường cong dựng đứng lên ngay từ đầu: chuyển động bung ra rất nhanh ở khoảnh khắc đầu tiên rồi giảm tốc dài và mượt về đích. Tưởng tượng một cánh cửa tủ có giảm chấn: bạn đẩy, nó bật ra nhanh, rồi từ từ khép lại đúng vị trí. Đây là easing dùng cho gần như mọi chuyển động của giao diện, vì mắt người thấy phản hồi ngay lập tức nhưng không thấy cú dừng đột ngột.

Với `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`, con số `1.56` lớn hơn `1` — nghĩa là đường cong vọt qua khỏi đích rồi quay lại. Chuyển động đi hơi quá vị trí cuối rồi nảy về, giống một cái lò xo. Dùng cho những thứ cần cảm giác vui và có sức sống, như con số đếm nhảy lên khi có tin mới. Đừng dùng cho menu hay dialog: một hộp thoại nảy qua nảy lại trông rẻ tiền và làm chậm thao tác.

Bảy token `--animate-*` mỗi cái sinh ra một utility: `animate-aurora`, `animate-float`, `animate-shimmer`, `animate-scan`, `animate-pulse-ring`, `animate-marquee`, `animate-tick`. Giá trị của chúng là chuỗi shorthand của thuộc tính `animation`: tên keyframes, thời lượng, easing, số lần lặp. Các khối `@keyframes` tương ứng nằm ngay dưới `@theme`, từ dòng 81 tới dòng 117. Chương 27 sẽ dùng lại chúng khi dựng bộ motion primitive.

---

## 25.9 `prefers-reduced-motion`: hộp cuối trong `@layer base`

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Có người ngồi xe khách phải nhìn thẳng ra phía trước, vì liếc sang cửa sổ thấy cảnh vật trôi qua là buồn nôn. Chuyện tương tự xảy ra với màn hình: với một số người, những thứ trượt vào, phóng to, xoay tròn trên trang web gây chóng mặt thật, có người phải nằm nghỉ. Hệ điều hành có một công tắc để họ báo trước điều đó — trong Windows là "Hiệu ứng hoạt ảnh", trong iPhone là "Giảm chuyển động". Trang web đọc được công tắc ấy và tự bớt chuyển động đi. Đây không phải chuyện lịch sự, mà là chuyện có người dùng được trang của bạn hay phải đóng nó lại.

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

Chi tiết đáng học nhất ở đây là con số `0.01ms` thay vì `animation: none`.

Đặt `none` thì animation không chạy — nghe có vẻ đúng hơn. Nhưng một animation không chạy thì cũng không bao giờ kết thúc, và mọi đoạn code đang chờ sự kiện `animationend` sẽ chờ mãi. Trong thực tế, kiểu code đó rất phổ biến: một dialog chờ animation đóng xong rồi mới gỡ khỏi DOM, một toast chờ animation trôi ra rồi mới tự xoá. Với `animation: none`, dialog không bao giờ được gỡ và người dùng nhìn thấy một hộp thoại đứng im không tắt được. Với `0.01ms`, animation vẫn chạy — chỉ là chạy xong trong một phần trăm nghìn giây, mắt không kịp thấy — nên `animationend` vẫn bắn, và mọi thứ phụ thuộc vào nó vẫn hoạt động.

`animation-iteration-count: 1` cần thiết vì `infinite` cộng với `0.01ms` sẽ thành một animation lặp vô hạn với tốc độ điên rồ, tốn CPU mà không ai thấy. Ép về một lần là dứt điểm.

`scroll-behavior: auto` huỷ cái `scroll-behavior: smooth` đã đặt cho `html` ở trên. Cuộn mượt khi bấm vào mục lục là một chuyển động lớn chạy suốt màn hình, và nó nằm đúng trong nhóm gây khó chịu nhất.

Còn thứ **không** bị tắt: `color`, `background-color`, `border-color` và `opacity` vẫn chuyển đổi bình thường trong `0.01ms`... thật ra chúng cũng bị `transition-duration: 0.01ms` chạm tới, nên chúng đổi ngay lập tức chứ không mượt. Điểm quan trọng là chúng **vẫn xảy ra**: nút vẫn đổi màu khi rê chuột, viền vẫn sáng lên khi focus. Người bật giảm chuyển động không mất tín hiệu phản hồi nào, họ chỉ mất phần chuyển động. Đó là ranh giới đúng: bỏ đi thứ gây chóng mặt, giữ lại thứ mang thông tin.

Dấu `!important` ở cả bốn dòng là hợp lý. Đây là quy tắc phải thắng mọi thứ, kể cả animation viết bằng style inline do một thư viện JavaScript đặt vào. Đây là một trong hai chỗ duy nhất trong file dùng `!important`, và chỗ còn lại cũng có cùng tính chất.

---

## 25.10 `@media print`: trang QR phải in ra được

LostLink sinh mã QR cho từng vị trí trong trường, và giám thị sẽ in chúng ra dán lên tường. Trang in mà giữ nguyên nền tối thì máy in ngốn hết một hộp mực để in ra một tờ giấy đen.

```css
/* src/app/globals.css */
/* Khi in trang QR: bỏ nền tối, bỏ mọi thứ không phải nội dung. */
@media print {
  .no-print {
    display: none !important;
  }
  body {
    background: #fff !important;
    color: #000 !important;
  }
  .glass {
    background: #fff !important;
    backdrop-filter: none !important;
    border: 1px solid #ddd !important;
  }
}
```

Khối này chỉ có hiệu lực khi trình duyệt đang chuẩn bị trang in — bấm `Ctrl + P` hoặc gọi `window.print()`. Ba quy tắc tương ứng với ba việc.

`.no-print` là một class bạn tự gắn vào những thứ không nên có trên giấy: thanh header, nút, menu, footer, khu bình luận. Trang in QR chỉ nên còn lại mã QR và tên vị trí.

Khối `body` ép nền trắng chữ đen bất kể đang ở theme nào. Trên giấy không có dark mode.

Khối `.glass` tắt hiệu ứng kính. Máy in không hiểu `backdrop-filter`, và một nền `oklch(... / 0.72)` in ra thành một mảng xám nhem nhuốc. Thay bằng nền trắng và một đường viền xám nhạt `#ddd` để vẫn thấy được ranh giới của thẻ.

Vì sao `!important` là đúng ở đây? Vì mục tiêu của khối này đúng là "đè lên tất cả". Bạn không biết trước component nào sẽ có mặt trên trang in, và bạn không muốn phải viết selector đủ nặng để thắng từng cái một. `!important` trong một khối `@media print` là một trong số ít trường hợp mà ý định của người viết trùng khớp hoàn toàn với ý nghĩa của từ khoá: quy tắc này thắng, không bàn.

Đối chiếu với một cách dùng sai: đặt `!important` vào một class component để đè một class khác cũng của mình. Chỗ đó bạn có quyền sửa cả hai bên, nên phải sửa nguyên nhân chứ đừng ép bằng vũ lực. Một khi `!important` xuất hiện ở tầng component, chỗ tiếp theo cần đè nó sẽ phải dùng `!important` nữa, và cuộc leo thang bắt đầu.

---

## 25.11 Bẫy lớn nhất: class ghép động

Đây là lỗi mà mọi người mới học Tailwind đều mắc đúng một lần, và mất một buổi chiều để hiểu.

```tsx
// SAI — sẽ không có màu, và không có thông báo lỗi nào
function Dot({ tone }: { tone: 'emerald' | 'brand' | 'amber' }) {
  return <span className={`size-2 rounded-full bg-${tone}-500`} />
}
```

Code chạy. React render ra `<span class="size-2 rounded-full bg-emerald-500">`. Mở DevTools thì thấy class `bg-emerald-500` nằm đúng chỗ trên phần tử. Nhưng chấm không có màu.

Nguyên nhân nằm ở cách Tailwind tạo ra CSS. Tailwind **không chạy code của bạn**. Nó không render component, không suy luận giá trị của biến `tone`, không biết `tone` có thể là ba giá trị nào. Việc nó làm là đọc file source như đọc một khối văn bản thô, dò tìm những chuỗi ký tự trông giống tên utility, rồi sinh CSS cho đúng những chuỗi tìm được. Trong file trên, chuỗi mà nó tìm thấy là `bg-` và `-500` nằm hai bên một biểu thức mà nó không hiểu. Không có chuỗi `bg-emerald-500` nguyên vẹn nào trong file, nên không có quy tắc `.bg-emerald-500` nào được sinh ra. Class có trên phần tử nhưng không tồn tại trong CSS.

Cách hiểu ngắn gọn: **Tailwind quét chuỗi, không chạy chương trình.** Mọi tên class phải xuất hiện nguyên vẹn ở đâu đó trong source, đủ để tìm được bằng `Ctrl + F`.

Cách sửa của dự án là một bảng tra: viết đủ mọi khả năng ra thành chuỗi hoàn chỉnh, rồi tra bảng bằng key.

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

Tám chuỗi class trong `DOT_TONES` đều viết đủ, nên Tailwind tìm thấy cả tám và sinh CSS cho cả tám. Dòng `const [ping, solid] = DOT_TONES[tone]` lấy ra cặp class tương ứng bằng destructuring.

Cách viết này còn được một thứ miễn phí: `tone?: keyof typeof DOT_TONES` khiến TypeScript chỉ chấp nhận bốn giá trị có thật trong bảng. Gõ `<LiveDot tone="purple" />` là lỗi compile ngay lúc gõ, chứ không phải một chấm không màu phát hiện được ba tuần sau.

Cùng cách xử lý đó xuất hiện ở hai chỗ nữa trong dự án.

Trong `badgeVariants`, thư viện `cva` giữ mọi tổ hợp dưới dạng chuỗi đầy đủ:

```tsx
// src/components/ui/primitives.tsx
      tone: {
        neutral: 'bg-[var(--card-hover)] text-[var(--fg-muted)] ring-[var(--border-strong)]',
        brand: 'bg-brand-500/15 text-brand-300 ring-brand-500/30',
        aqua: 'bg-aqua-500/15 text-aqua-300 ring-aqua-500/30',
        success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
        warning: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
        danger: 'bg-red-500/15 text-red-300 ring-red-500/30',
      },
```

Sáu tone, mỗi tone ba class, tất cả viết ra hết. `cva` — class-variance-authority — chỉ là một hàm chọn chuỗi theo variant; nó không sinh chuỗi mới, và đó chính là lý do nó an toàn với Tailwind.

Trong `src/config/taxonomy.ts`, mỗi loại đồ vật mang sẵn class của nó, và comment ở type ghi rõ lý do:

```ts
// src/config/taxonomy.ts
export type Meta = {
  label: string
  short?: string
  description?: string
  icon: string
  /** Class Tailwind cho badge. Viết sẵn để tránh class động bị purge. */
  className: string
}

export const CATEGORY_META: Record<Category, Meta> = {
  CALCULATOR: {
    label: 'Máy tính cầm tay',
    short: 'Máy tính',
    icon: 'Calculator',
    className: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  },
  ELECTRONICS: {
    label: 'Thiết bị điện tử',
    short: 'Điện tử',
    icon: 'Smartphone',
    className: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
  },
  /* … mười hai loại còn lại, cùng dạng … */
}
```

Mười bốn loại đồ vật, mười bốn chuỗi class viết đủ. `ItemCard` chỉ việc đọc ra và gắn vào:

```tsx
// src/components/item/item-card.tsx
          <Badge size="sm" className={categoryMeta.className}>
            {categoryMeta.short ?? categoryMeta.label}
          </Badge>
```

Chú ý một chi tiết: `icon: 'Calculator'` cũng là một chuỗi tên chứ không phải component icon. Cùng một tinh thần — dữ liệu cấu hình giữ tên, tầng hiển thị tra tên ra thứ thật.

> **CHẾ ĐỘ HỎNG.** Một chấm `LiveDot`, một badge, hay một nút hiện ra đúng vị trí, đúng kích thước, nhưng không có màu nền. Không có lỗi trong console, không có cảnh báo lúc build. Chẩn đoán theo ba bước. Bước một: mở DevTools, chọn phần tử, đọc danh sách class trong tab Elements — nếu class có ở đó nhưng panel Styles không hiện quy tắc nào cho nó, bạn đã tìm ra bệnh. Bước hai: mở source, tìm chuỗi class đó bằng `Ctrl + F` — không thấy nguyên vẹn nghĩa là nó đang được ghép động. Bước ba: sửa bằng bảng tra như `DOT_TONES`, đừng sửa bằng `safelist` — Tailwind 4 vẫn có cơ chế đó nhưng dùng nó là giấu vấn đề đi thay vì chữa, và bảng tra còn cho bạn thêm kiểm tra của TypeScript.

> **CHẾ ĐỘ HỎNG.** Sửa `@theme` xong mà trình duyệt không đổi gì. Kiểm tra theo thứ tự: một, đã lưu file chưa — nghe buồn cười nhưng đây là nguyên nhân thật sự phổ biến nhất. Hai, terminal chạy `npm run dev` có báo lỗi CSS nào không — một dấu ngoặc nhọn thiếu ở giữa file làm mọi thứ phía sau bị bỏ qua. Ba, tên biến có đúng tiền tố không — `--brand-500` không sinh ra utility nào, phải là `--color-brand-500`. Bốn, thử tải lại trang bằng `Ctrl + Shift + R` để bỏ qua cache. Năm, dừng dev server bằng `Ctrl + C` rồi chạy lại `npm run dev`: đổi cấu hình `@theme` đôi khi cần khởi động lại, khác với đổi class trong component vốn cập nhật ngay.

---

## 25.12 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào phải mở sách mới trả lời được thì đọc lại cả mục.

1. Khai `--color-brand-500` trong `@theme` cho bạn hai thứ. Hai thứ đó là gì, và cái nào sẽ mất nếu bạn đổi tên biến thành `--brand-500`?
2. Ba con số trong `oklch(0.62 0.2 272)` lần lượt là gì? Muốn có một màu cùng tông nhưng sáng hơn thì sửa con số nào?
3. Trong thang `--color-brand-*`, vì sao chroma tăng rồi giảm chứ không tăng đều từ đầu tới cuối?
4. Nền tối của dự án là `ink` chứ không phải xám thật. Nêu lý do, và chỉ ra con số nào trong file chứng minh nó không phải xám.
5. Một component cần nền thẻ. Nó nên viết `bg-ink-900` hay `bg-[var(--card)]`? Nêu phép thử để quyết định trong trường hợp tổng quát.
6. `color-scheme: dark` ảnh hưởng tới những thứ nào mà CSS thường của bạn không chạm tới được?
7. Vì sao `@custom-variant dark` dùng `:where()` chứ không dùng `:is()`? Chuyện gì xảy ra nếu bỏ `:where()` đi?
8. `.glass` nằm ở `@layer components` còn `.mask-fade-b` nằm ở `@layer utilities`. Nêu tiêu chí phân loại, rồi xếp một class `.card-outline` mới vào đúng tầng.
9. `filter: blur()` khác `backdrop-filter: blur()` ở chỗ nào? Nếu `--card` có alpha bằng `1` thì `backdrop-filter` còn tác dụng không?
10. Mô tả bằng lời cơ chế của `.border-glow`, từ tấm gradient tới hai mask và `mask-composite`. Vì sao cần cả `mask-composite: exclude` lẫn `-webkit-mask-composite: xor`?
11. Trong khối `prefers-reduced-motion`, vì sao đặt `0.01ms` chứ không đặt `none`? Nêu một tình huống hỏng cụ thể nếu đặt `none`.
12. `` className={`bg-${tone}-500`} `` sai ở đâu? Giải thích bằng cơ chế của Tailwind, không chỉ nói "nó không chạy".

---

## 25.13 Prompt cho chương này

Ba prompt dưới đây dùng được với bất kỳ trợ lý AI nào. Điểm chung: không để chỗ nào cho AI tự suy đoán về version Tailwind, về quy ước màu, hay về những gì đã có sẵn trong file.

### Prompt 1 — Thêm một thang màu cảnh báo vào `@theme`

```text
# ROLE
Bạn là một design system engineer chuyên về color science và Tailwind CSS 4.
Bạn viết màu bằng oklch, kiểm soát được độ sáng cảm nhận, và không thêm token thừa.

# CONTEXT
Dự án: LostLink School — web giúp học sinh trường THPT báo mất đồ và báo nhặt được đồ.
Stack: Next.js 16.3, React 19.2, Tailwind CSS 4.3.3 (CSS-first, KHÔNG có tailwind.config.js).
File cần sửa: src/app/globals.css. Cấu hình nằm trong khối @theme của file này.
Thang màu đã có, chép nguyên văn:
  --color-brand-500: oklch(0.62 0.2 272);
  --color-brand-600: oklch(0.54 0.22 271);
  --color-aqua-500: oklch(0.72 0.15 200);
  --color-magenta-500: oklch(0.64 0.24 329);
  --color-ink-900: oklch(0.17 0.026 268);
Thang brand có 11 bậc từ 50 tới 950, L giảm từ 0.97 xuống 0.22, H dao động trong 271–275.

# GOAL
Thêm một thang màu mới tên "warn" dùng cho trạng thái cảnh báo (tin sắp hết hạn,
claim quá hạn duyệt). Thang phải hoà được với brand/aqua/magenta đã có.
Kết quả cuối cùng là một khối CSS chèn được thẳng vào @theme.

# CONSTRAINTS
- Tailwind 4.3.3, cấu hình CSS-first: tuyệt đối không nhắc tới tailwind.config.js
- Mọi màu viết bằng oklch, cấm hex, cấm rgb(), cấm hsl()
- Đúng 11 bậc: 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950
- L phải giảm đơn điệu từ bậc 50 tới bậc 950, không có bậc nào nhảy ngược
- H dao động tối đa 6 độ trên cả thang
- C phải có dạng quả trám: nhỏ ở hai đầu, đạt đỉnh ở bậc 500 hoặc 600
- Tên biến theo đúng dạng --color-warn-NNN, không đặt tên khác

# RULES
1. Bậc 500 phải có L nằm trong khoảng 0.60–0.72 để đặt được chữ trắng lên trên.
2. Chọn H trong khoảng 60–90 (vàng cam) và giữ nguyên tinh thần đó cho cả thang.
3. Ghi rõ trong comment tiếng Việt một dòng ở đầu khối: thang này dùng cho việc gì.
4. Không đụng tới bất kỳ token nào đang có trong file.
5. Không thêm biến ngữ nghĩa; chương này chỉ thêm thang màu gốc.
6. Kèm một bảng ba cột L, C, H để người đọc kiểm tra được quy luật bằng mắt.

# OUTPUT
Trả về theo thứ tự: (1) một khối CSS duy nhất chứa 11 dòng token cộng dòng comment,
ghi rõ chèn vào sau dòng nào của globals.css; (2) bảng ba cột L, C, H.
Không kèm lời dẫn, không giải thích thêm.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có ký tự # nào trong phần giá trị màu
- [ ] Đọc cột L từ trên xuống, dãy số giảm đơn điệu, không có ngoại lệ
- [ ] Hiệu số giữa H lớn nhất và H nhỏ nhất không quá 6
- [ ] Cột C có đúng một đỉnh, và đỉnh nằm ở bậc 500 hoặc 600
- [ ] Đủ 11 bậc, đúng tên --color-warn-NNN
- [ ] Không có dòng nào sửa token cũ
```

**Vì sao prompt này viết như vậy.** Dòng đầu của CONSTRAINTS nói thẳng "tuyệt đối không nhắc tới `tailwind.config.js`", vì đó là phản xạ mạnh nhất mà mô hình có với từ khoá Tailwind: phần lớn tài liệu mà nó học thuộc thời v3, và không chặn thì bạn nhận về một object JavaScript vô dụng với dự án này. CONTEXT chép nguyên văn năm dòng token có thật thay vì mô tả "dự án dùng màu indigo và cyan" — có số cụ thể thì mô hình mới căn được thang mới cho hoà với thang cũ. Ba ràng buộc về L đơn điệu, H dao động dưới 6 độ, và C hình quả trám là ba quy luật bạn đọc ra được từ mục 25.2; viết chúng thành ràng buộc biến một yêu cầu thẩm mỹ mơ hồ thành thứ kiểm tra được bằng mắt trong ba mươi giây. RULES số 1 chặn một lỗi rất hay gặp: mô hình chọn bậc 500 quá sáng, chữ trắng đặt lên không đọc được. Yêu cầu bảng L, C, H ở OUTPUT không phải để trang trí — nó ép mô hình bày ra ba cột số cạnh nhau, và một quy luật bị vi phạm sẽ lộ ra ngay ở đó thay vì nằm ẩn trong mười một dòng CSS.

### Prompt 2 — Viết một class component mới trong `@layer components`

```text
# ROLE
Bạn là frontend engineer của dự án LostLink School, quen với Tailwind CSS 4
cấu hình bằng @theme trong CSS và với quy ước token của dự án này.

# CONTEXT
File: src/app/globals.css (Tailwind 4.3.3, CSS-first).
File đã có ba cascade layer: @layer base, @layer components, @layer utilities.
Trong @layer components đã có: .bg-grid, .bg-grid-sm, .glass, .glass-hover,
.text-gradient, .border-glow, .skeleton, .no-scrollbar, .stretched-link.
Biến ngữ nghĩa có sẵn, dùng được ngay, khai ở :root và ghi đè ở .dark:
  --bg, --bg-elevated, --bg-sunken, --fg, --fg-muted, --fg-subtle,
  --border, --border-strong, --card, --card-hover, --ring
Token easing có sẵn: --ease-out-expo, --ease-spring.
Dark mode bật bằng class .dark trên thẻ html, khai bằng:
  @custom-variant dark (&:where(.dark, .dark *));

# GOAL
Thêm một class .card-outline vào @layer components: thẻ viền nét đứt, nền trong suốt,
dùng cho khối "kéo thả ảnh vào đây" ở form báo mất đồ. Khi rê chuột hoặc khi có phần tử
con đang focus thì viền chuyển sang màu nhấn và nền sáng lên rất nhẹ.
Kết quả cuối cùng là một khối CSS chèn được thẳng vào @layer components.

# CONSTRAINTS
- Chỉ dùng biến ngữ nghĩa; CẤM gọi thẳng --color-brand-*, --color-ink-*, --color-aqua-*
- Cấm hex, cấm rgb(), cấm hsl() trong mọi giá trị màu
- Cấm !important
- Cấm transition: all — phải liệt kê từng property
- Không sửa, không xoá bất kỳ class nào đang có
- Không thêm token mới vào @theme

# RULES
1. Đặt class trong @layer components, không đặt ở utilities và không đặt ngoài layer.
2. Phải chạy đúng ở cả light mode và dark mode mà KHÔNG cần viết selector .dark riêng;
   nếu bắt buộc phải có bản dark, viết bằng .dark .card-outline và giải thích vì sao cần.
3. Thời lượng transition dùng easing --ease-out-expo, không hardcode cubic-bezier.
4. Trạng thái hover và focus-within phải cùng hiệu ứng, viết chung một selector.
5. Viền dùng border-style: dashed, độ dày 1px hoặc 2px, không dùng outline.
6. Comment tiếng Việt một dòng ở trên class, nói class dùng cho việc gì.

# OUTPUT
Trả về đúng một khối CSS, dòng đầu là comment ghi src/app/globals.css, kèm một dòng
nói rõ chèn vào sau class nào trong @layer components. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tìm chuỗi "--color-" trong kết quả: không có kết quả nào
- [ ] Tìm ký tự "#" trong kết quả: không có kết quả nào
- [ ] Không có chữ !important
- [ ] Không có chuỗi "transition: all"
- [ ] Có cả :hover và :focus-within
- [ ] Class nằm bên trong @layer components
```

**Vì sao prompt này viết như vậy.** CONTEXT liệt kê đủ tên mười một biến ngữ nghĩa, vì nếu chỉ nói "dùng biến của dự án" thì mô hình sẽ bịa ra những cái tên nghe hợp lý như `--surface` hay `--text-secondary` và bạn nhận về CSS trỏ vào hư không — kiểu lỗi không báo gì, chỉ ra màu trong suốt. Lệnh cấm ba dòng trong CONSTRAINTS nhắm đúng ba thói quen: gọi thẳng thang màu (làm hỏng dark mode), viết hex (phá quy ước oklch của file), và `!important` (mở đầu cuộc leo thang specificity). RULES số 2 là phần đắt nhất: nó không cấm bản dark, mà bắt mô hình phải giải thích nếu cần — và trong chín trên mười trường hợp, khi bị bắt giải thích thì mô hình nhận ra biến ngữ nghĩa đã lo hết rồi. RULES số 4 chặn một thiếu sót a11y rất hay gặp: viết `:hover` mà quên `:focus-within`, khiến người dùng bàn phím không thấy phản hồi nào. Phần EVALUATION cố ý viết dưới dạng thao tác tìm chuỗi cụ thể — "tìm `--color-`", "tìm `#`" — vì một checklist mô tả trừu tượng thì mô hình tự chấm là đạt, còn một phép tìm chuỗi thì hoặc có kết quả hoặc không.

### Prompt 3 — Rà soát toàn bộ `src/components/`

```text
# ROLE
Bạn là reviewer của dự án LostLink School, chuyên rà quy ước design token.
Bạn chỉ báo cáo thứ nhìn thấy trong code được cung cấp, không suy đoán, không tự sửa.

# CONTEXT
Dự án LostLink School. Tailwind CSS 4.3.3, cấu hình CSS-first trong src/app/globals.css.
Hai quy ước bắt buộc của dự án:
  (A) Component chỉ dùng biến ngữ nghĩa — var(--bg), var(--fg), var(--fg-muted),
      var(--border), var(--border-strong), var(--card), var(--card-hover), var(--ring) —
      và KHÔNG gọi thẳng thang màu brand-*, aqua-*, magenta-*, ink-*.
      Ngoại lệ hợp lệ: màu thương hiệu trên nút chính và trên gradient trang trí,
      vì chúng giống nhau ở mọi theme.
  (B) Mọi tên class Tailwind phải viết nguyên vẹn trong source. Ghép chuỗi kiểu
      `bg-${tone}-500` hoặc "text-" + color sẽ không được sinh CSS.
      Cách đúng của dự án: bảng tra viết đủ chuỗi, xem DOT_TONES trong
      src/components/ui/primitives.tsx và CATEGORY_META trong src/config/taxonomy.ts.
Toàn bộ nội dung thư mục src/components/ được dán ở cuối prompt, mỗi file mở đầu bằng
một dòng "=== đường/dẫn/file ===".

# GOAL
Liệt kê mọi vi phạm hai quy ước trên. Kết quả cuối cùng là một bảng Markdown ba cột,
sắp xếp theo mức nghiêm trọng giảm dần.

# CONSTRAINTS
- Không viết lại code, không đề xuất refactor lớn
- Không báo cáo file nằm ngoài src/components/
- Không tính là vi phạm: class trong chuỗi cva viết đủ, arbitrary value var(--...)
- Không tính là vi phạm: brand-*/aqua-* trên nút variant primary và trên gradient trang trí
- Nếu không chắc một chỗ có vi phạm hay không, xếp vào mức "cần người xem lại"
  thay vì bỏ qua hoặc khẳng định

# RULES
1. Bảng đúng ba cột: "Vị trí" (đường dẫn file + số dòng), "Vi phạm" (A hoặc B, kèm
   chuỗi class đang sai), "Cách sửa" (một câu, nêu đúng biến hoặc bảng tra nên dùng).
2. Mỗi dòng bảng là một chỗ cụ thể, không gộp nhiều file vào một dòng.
3. Sắp xếp: vi phạm B trước (class không có màu là bug nhìn thấy được),
   rồi tới vi phạm A, cuối cùng là các mục "cần người xem lại".
4. Nếu không tìm thấy vi phạm nào, trả về đúng một dòng: "Không tìm thấy vi phạm."
5. Không thêm cột, không thêm phần tóm tắt trước hoặc sau bảng.

# OUTPUT
Đúng một bảng Markdown ba cột. Không lời dẫn, không kết luận, không gợi ý bước tiếp theo.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi dòng đều có số dòng cụ thể, không có dòng nào ghi "nhiều chỗ"
- [ ] Không có dòng nào trỏ tới file ngoài src/components/
- [ ] Các ngoại lệ ở CONSTRAINTS không xuất hiện trong bảng
- [ ] Cột "Cách sửa" mỗi ô đúng một câu, có nêu tên biến hoặc tên bảng tra cụ thể
- [ ] Thứ tự sắp xếp đúng: B, rồi A, rồi "cần người xem lại"
```

**Vì sao prompt này viết như vậy.** Phần khó nhất của một prompt rà soát không phải là mô tả cái sai, mà là mô tả cái **không** sai — nếu thiếu, mô hình sẽ báo cáo hàng chục dòng `from-brand-600` trên nút chính và bạn phải đọc hết để loại thủ công. Vì vậy CONTEXT ghi ngoại lệ ngay trong quy ước (A), và CONSTRAINTS nhắc lại lần nữa dưới dạng "không tính là vi phạm". CONTEXT chỉ đích danh `DOT_TONES` và `CATEGORY_META` làm mẫu đúng, nên cột "Cách sửa" trỏ vào một khuôn có thật trong repository thay vì một lời khuyên chung chung. RULES số 3 xếp vi phạm B lên trước vì mức nghiêm trọng khác hẳn: class ghép động là một bug nhìn thấy trên màn hình, còn gọi thẳng thang màu chỉ là món nợ sẽ đòi vào ngày làm theme mới. CONSTRAINTS về "cần người xem lại" cho mô hình một chỗ đặt những trường hợp mập mờ, thay vì buộc nó chọn giữa im lặng và khẳng định sai — mà cả hai đều tệ hơn một dòng ghi rõ là chưa chắc.

---

## 25.14 Nếu bị kẹt

**Sửa `@theme` xong mà trang không đổi gì.** Theo thứ tự: lưu file; đọc terminal xem `npm run dev` có báo lỗi cú pháp CSS không; kiểm tra tên biến có đúng tiền tố (`--color-`, `--radius-`, `--shadow-`, `--animate-`, `--ease-`, `--font-`); tải lại trang bằng `Ctrl + Shift + R`; cuối cùng dừng dev server bằng `Ctrl + C` rồi chạy lại.

**Class có trên phần tử trong DevTools nhưng không có quy tắc CSS nào.** Class đang được ghép động ở đâu đó. Tìm chuỗi class đó bằng `Ctrl + F` trong source; không thấy nguyên vẹn thì đúng là nó. Sửa bằng bảng tra như `DOT_TONES` trong `src/components/ui/primitives.tsx`.

**Một component đen sì giữa trang sáng, hoặc trắng toát giữa trang tối.** Component đang gọi thẳng thang màu thay vì biến ngữ nghĩa. Tìm `bg-ink-` và `text-ink-` trong file đó, thay bằng `bg-[var(--card)]`, `text-[var(--fg)]`, `text-[var(--fg-muted)]` tuỳ vai trò.

**Thanh scrollbar trắng chói ở dark mode, hoặc ô chọn ngày trắng toát.** Thiếu `color-scheme: dark` trong khối `.dark`, hoặc class `.dark` chưa được gắn lên thẻ `html`. Kiểm tra bằng DevTools tab Elements, xem thẻ `<html>` có `class="dark"` không.

**`.border-glow` không hiện viền.** Kiểm tra theo thứ tự ở hộp "Chế độ hỏng" mục 25.7: `position: relative` ở cha, `content: ''` trong `::before`, cặp tên `mask-composite: exclude` với `-webkit-mask-composite: xor`, và `padding: 1px` không bị class khác ghi đè.

**Hiệu ứng kính mất trên iPhone nhưng vẫn đẹp trên máy tính.** Thiếu dòng `-webkit-backdrop-filter`. Cả hai dòng phải có, giá trị giống hệt nhau.

**Cuộn trang giật trên điện thoại tầm trung.** Đếm số phần tử có `.glass` đang hiện trên màn hình cùng lúc. Nếu nhiều hơn khoảng một tá, thay `.glass` bằng nền đặc cho phần lớn chúng và chỉ giữ kính ở header hoặc ở một hai khối nổi bật.

**Chữ `.text-gradient` biến mất hoàn toàn.** Bạn có `color: transparent` nhưng thiếu `background-clip: text`, nên chữ trong suốt trên một nền gradient chữ nhật. Kiểm tra cả hai dòng, và nhớ dòng `-webkit-background-clip` đi kèm.

**Trang in ra toàn nền đen.** Trang đang được in không nằm trong phạm vi `globals.css`, hoặc phần tử có nền tối không phải `body` cũng không phải `.glass`. Thêm class `.no-print` cho những khối không cần in, và cân nhắc thêm một quy tắc riêng cho khối nền đó trong `@media print`.

**Đọc thêm ở đâu.** Tài liệu chính thức tại `tailwindcss.com` là nguồn tốt nhất, nhưng khi tìm trên mạng luôn thêm chữ `tailwind v4` vào truy vấn — phần lớn bài viết hiện có nói về v3 và sẽ mâu thuẫn trực tiếp với mục 25.1. Với `oklch`, trang `oklch.com` cho bạn một bộ chọn màu trực quan để thử ba con số L, C, H và nhìn ngay kết quả. Với `mask-composite`, trang tương ứng trên MDN có hình minh hoạ từng phép toán, đáng xem trước khi tự viết một biến thể của `.border-glow`.

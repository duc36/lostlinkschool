# Chương 41 — Cài được lên điện thoại, và dùng được bởi tất cả mọi người

> **Sau chương này bạn làm được gì**
> - Kiểm accessibility cho một trang bất kỳ trong mười phút, chỉ bằng bàn phím và mắt, không cần cài công cụ nào
> - Viết `manifest.ts` để LostLink cài được lên màn hình chính điện thoại như một app thật
> - Làm đủ bộ sáu file icon, và biết `maskable` khác `any` ở chỗ nào
> - Giải thích được vì sao dự án này cố ý **không** có service worker
> - Đọc `prefers-reduced-motion` và biết animation nào phải tắt cho ai
>
> **Bạn cần có trước:** Chương 25 tới 33 (toàn bộ phần giao diện), một điện thoại Android hoặc iPhone có kết nối cùng mạng Wi-Fi với máy tính.   **Thời gian ước lượng:** 150 phút

Có một cái ghế trong phòng học mà không ai ngồi vì nó kê sát bức tường, và muốn tới đó phải lách qua ba dãy bàn. Cái ghế không hỏng. Nó chỉ không tới được.

Phần lớn phần mềm hỏng theo đúng kiểu đó. Không có lỗi nào hiện lên, không có màn hình đỏ, `npm run build` chạy sạch. Chỉ là có những người không tới được. Bạn học ngồi xe lăn không tới được vì nút bấm quá nhỏ. Bạn bị cận nặng không tới được vì chữ xám trên nền xám. Bạn bị rối loạn tiền đình không tới được vì cái hiệu ứng trôi mượt mà bạn mất hai ngày làm khiến bạn ấy chóng mặt. Thầy giáo chỉ dùng bàn phím vì chuột hỏng không tới được vì bạn xoá mất vòng focus cho nó "đỡ xấu".

Chương này gom ba việc thường bị đẩy xuống cuối danh sách: accessibility, PWA, và đa ngôn ngữ. Chúng bị đẩy xuống cuối vì không việc nào trong ba việc đó làm hệ thống có thêm tính năng mới. Chúng chỉ làm những tính năng đã có tới được nhiều người hơn. Và đó là lý do chúng đáng làm — đặc biệt với một phần mềm cho trường học, nơi mọi người đều buộc phải dùng nó, không ai được chọn phần mềm khác.

Ta sẽ làm accessibility trước, vì nó khó nhất và ít lấp lánh nhất. PWA sau, vì nó cho bạn một kết quả nhìn thấy được ngay trên điện thoại — phần thưởng cho công đoạn trước. Rồi kết chương bằng đa ngôn ngữ, phần duy nhất trong cuốn sách này mà câu trả lời đúng là "chưa làm, và đây là lý do".

---

## 41.1 Accessibility không phải là danh sách việc phải làm

Từ tiếng Anh là *accessibility*, thường viết tắt là **a11y** — chữ a, mười một ký tự, chữ y. Tiếng Việt hay dịch là "khả năng tiếp cận". Cuốn sách này dùng nguyên từ tiếng Anh, vì bản dịch nghe như một khái niệm pháp lý, còn thứ ta đang nói tới rất cụ thể: một người thật, ngồi trước một cái máy thật, có mở được trang của bạn ra và làm được việc mình cần hay không.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một toà nhà. Nó có cầu thang, và ai đi được thì vào được. Thêm một cái dốc thoải bên cạnh cầu thang thì người ngồi xe lăn cũng vào được — nhưng không chỉ họ: người đẩy xe hàng, người mẹ đẩy xe nôi, người vừa bó bột chân, và cả bạn hôm bạn xách một thùng đồ nặng. Cái dốc đó là accessibility. Nó được xây cho một nhóm nhỏ, rồi hoá ra nhiều người dùng nó hơn hẳn dự tính. Trên web cũng vậy: phụ đề làm cho người khiếm thính, nhưng người xem video trên xe buýt lúc quên tai nghe cũng dùng. Chữ to rõ làm cho người thị lực kém, nhưng người đọc ngoài nắng cũng được lợi.

Điều đầu tiên cần bỏ đi là ý nghĩ rằng accessibility là một danh sách việc phải làm cuối dự án. Nó không phải. Nếu bạn dựng một trang bằng `<div>` và bắt chúng hành xử như nút bấm bằng JavaScript, thì không có danh sách nào cứu được bạn — bạn phải viết lại. Ngược lại, nếu bạn dùng đúng thẻ HTML từ đầu như Chương 4 dạy, thì phần lớn accessibility đến miễn phí, và cái danh sách chỉ còn là bước kiểm.

Đó là điều đáng nhớ nhất trong chương này: **HTML ngữ nghĩa làm sẵn 80% việc.** Một `<button>` thật đã bấm được bằng phím `Space` và `Enter`, đã có vòng focus, đã được trình đọc màn hình gọi là "nút". Một `<div onClick>` không có gì trong số đó, và bạn phải viết lại từng thứ một, mỗi thứ là một cơ hội để sai.

### Bốn nguyên tắc, gọi tắt là POUR

Tiêu chuẩn quốc tế cho việc này tên là WCAG, và nó dài hàng trăm trang. Nhưng toàn bộ nó dựng trên bốn nguyên tắc, viết tắt thành POUR:

| Chữ | Tiếng Anh | Nghĩa | Câu hỏi tự đặt |
|---|---|---|---|
| **P** | Perceivable | Cảm nhận được | Người không nhìn thấy có nhận được thông tin này không? |
| **O** | Operable | Thao tác được | Người không dùng chuột có bấm được cái này không? |
| **U** | Understandable | Hiểu được | Người đọc chậm, người không rành công nghệ có hiểu không? |
| **R** | Robust | Bền | Trình đọc màn hình, trình duyệt cũ, phần mềm phóng to có đọc đúng không? |

Bốn câu hỏi đó đủ cho toàn bộ chương này. Mỗi mục dưới đây là một cách trả lời "có" cho một trong bốn câu.

---

## 41.2 Vòng focus: thứ dễ nhất, và bị xoá nhiều nhất

Bấm phím `Tab` trên bất kỳ trang web nào. Sẽ có một khung viền chạy từ liên kết này sang liên kết khác. Khung đó gọi là **vòng focus**, và nó cho biết bàn phím đang trỏ vào đâu.

Trình duyệt tự vẽ vòng đó, miễn phí, không cần bạn làm gì. Vấn đề là nó thường xấu — một đường chấm màu xanh mặc định — nên có một dòng CSS rất phổ biến trên mạng:

```css
/* KHÔNG BAO GIỜ viết dòng này. */
*:focus { outline: none; }
```

Dòng đó xoá sạch vòng focus trên toàn trang. Trang trông sạch hơn, và người dùng bàn phím lập tức mất phương hướng hoàn toàn — họ bấm `Tab` và không biết mình đang ở đâu, giống như dùng chuột mà con trỏ vô hình.

Cách đúng không phải là xoá nó, mà là **vẽ lại nó cho đẹp**:

```css
/* src/app/globals.css */

/* Vòng focus phải nhìn thấy rõ. Đây là điều kiện để dùng được bằng bàn phím. */
:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
  border-radius: 6px;
}
```

Ba dòng, và chú ý chữ `-visible` trong `:focus-visible`. Đây là điểm tinh tế đáng học.

`:focus` khớp với mọi phần tử đang được focus, kể cả khi bạn vừa **bấm chuột** vào nó. Kết quả là bấm chuột vào một nút cũng hiện vòng viền, trông thừa. `:focus-visible` thì thông minh hơn: trình duyệt tự quyết định vòng focus có *cần* hiện không, dựa trên cách người dùng vừa tương tác. Đến bằng phím `Tab` thì hiện. Đến bằng chuột thì không. Bạn được cả hai thứ mà không phải viết một dòng JavaScript nào.

`outline-offset: 2px` đẩy vòng viền ra xa phần tử 2 pixel, để nó không dính vào viền có sẵn và trở nên khó thấy.

> **DỪNG LẠI VÀ THỬ.** Mở `http://localhost:3000`, đặt tay khỏi chuột, và chỉ dùng bàn phím: `Tab` để đi tới, `Shift + Tab` để lùi, `Enter` để bấm. Thử đi từ đầu trang tới nút "Báo mất đồ" và bấm vào. Đếm xem mất bao nhiêu lần `Tab`. Nếu quá mười lăm lần, đó là lý do mục 41.4 tồn tại. Nếu có bước nào bạn không thấy vòng focus ở đâu, ghi lại — đó là một lỗi thật.

---

## 41.3 Một `<h1>` cho mỗi trang, và câu chuyện bảy trang thiếu nó

Người dùng trình đọc màn hình không đọc trang từ trên xuống. Họ nhảy theo tiêu đề, y như bạn lướt mục lục một cuốn sách. Phần mềm đọc màn hình có phím tắt để "nhảy tới tiêu đề tiếp theo", và người dùng thành thạo dùng nó liên tục.

Điều đó dẫn tới hai quy tắc:

1. **Mỗi trang có đúng một `<h1>`**, và nó nói ra trang này là trang gì.
2. **Các tiêu đề không được nhảy bậc**: sau `<h2>` là `<h3>`, không phải `<h4>`.

Quy tắc thứ hai dễ vi phạm vì lý do thẩm mỹ: `<h4>` chữ nhỏ hơn, trông vừa mắt hơn. Nhưng bậc tiêu đề là **cấu trúc**, không phải cỡ chữ. Muốn chữ nhỏ thì đổi CSS, đừng đổi thẻ.

Trong dự án này, tiêu đề trang được dựng bằng một component chung:

```tsx
// src/components/ui/primitives.tsx

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  level = 2,
  className,
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  level?: 1 | 2 | 3
  className?: string
}) {
  const Heading = `h${level}` as 'h1' | 'h2' | 'h3'
  ...
}
```

Dòng `const Heading = \`h${level}\`` là một mẹo của React đáng biết: một biến **viết hoa chữ đầu** chứa một chuỗi tên thẻ có thể dùng thẳng làm component — `<Heading>` sẽ render ra `<h1>`, `<h2>` hoặc `<h3>` tuỳ giá trị. Nếu bạn đặt tên biến là `heading` viết thường, React sẽ hiểu đó là thẻ HTML tên `heading` và render ra `<heading>` — một thẻ không tồn tại. Chữ hoa đầu tiên là ranh giới giữa "component" và "thẻ HTML" trong JSX.

Còn đây là phần đáng kể nhất của câu chuyện. Comment ngay phía trên component đó ghi:

```
 * Đây là loại lỗi không ai nhìn thấy bằng mắt — bản đầu tiên của bảy trang
 * trong dự án này đều thiếu <h1>, và chỉ bị phát hiện khi bộ test e2e tìm
 * phần tử theo vai trò thay vì theo class.
```

Chuyện đã xảy ra đúng như vậy. Bảy trang trong LostLink từng không có `<h1>` nào — mọi tiêu đề đều là `<h2>` vì mặc định của `SectionHeading` là `level = 2` và không ai truyền `level={1}`. Bằng mắt thường thì không thấy gì cả: chữ vẫn to, vẫn đậm, vẫn ở đúng chỗ. Lỗi chỉ lộ ra khi Chương 43 viết test end-to-end và dùng câu lệnh này:

```ts
// e2e/01-cong-khai.spec.ts
await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
```

Test tìm phần tử theo **vai trò** — thứ trình đọc màn hình thấy — chứ không theo class CSS. Bảy trang trượt cùng lúc.

> **TỪ HỆ THỐNG THẬT.** Prop `level` được thêm vào `src/components/ui/primitives.tsx` chỉ vì lỗi này. Trước đó component không có tham số nào để đổi bậc tiêu đề, nên "sửa lỗi" cũng đồng nghĩa với "thêm một khả năng mà thiết kế ban đầu quên". Đây là kiểu công việc rất hay gặp: một lỗi accessibility không sửa được bằng một dòng, vì nguyên nhân nằm ở chỗ component không cho phép làm đúng.

> **CHẾ ĐỘ HỎNG.** Trang có hai `<h1>` cũng sai, không chỉ trang có không. Trình đọc màn hình sẽ thông báo hai lần "tiêu đề cấp một", và người dùng hiểu là mình đã sang trang khác. Chuyện này hay xảy ra khi một component dùng lại ở hai chỗ: ở trang chi tiết nó là tiêu đề chính, ở trang danh sách nó chỉ là một thẻ trong danh sách. Cách sửa là truyền `level` từ ngoài vào — đúng như `SectionHeading` làm — chứ không hardcode bên trong component.

---

## 41.4 Link "bỏ qua phần đầu trang"

Bài tập ở mục 41.2 có một kết luận khó chịu: để tới được nội dung chính, người dùng bàn phím phải `Tab` qua toàn bộ thanh menu, ở **mọi trang**, **mỗi lần**. Với LostLink, thanh menu có chín liên kết. Đọc năm trang là bốn mươi lăm lần `Tab` chỉ để đi qua cùng một cái menu.

Cách chữa là một liên kết đặc biệt, đặt ở vị trí đầu tiên trong DOM, bình thường vô hình, và hiện ra ngay khi nhận focus:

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

Chuỗi class dài nhưng đọc được nếu tách làm hai nhóm.

Nhóm một là `sr-only`. Đây là một class của Tailwind, viết tắt của *screen reader only* — chỉ dành cho trình đọc màn hình. Nó không dùng `display: none`, vì `display: none` sẽ giấu phần tử khỏi **cả** trình đọc màn hình. Thay vào đó nó co phần tử về một pixel, cắt sạch phần nhìn thấy, và đẩy ra ngoài vùng hiển thị. Kết quả: mắt không thấy, trình đọc màn hình vẫn đọc, bàn phím vẫn `Tab` tới được.

Nhóm hai là tất cả những class bắt đầu bằng `focus:`. Chúng chỉ áp dụng khi phần tử đang được focus. `focus:not-sr-only` đảo ngược `sr-only`, và bốn class còn lại đặt liên kết thành một cái nhãn nổi ở góc trên bên trái, nền xanh chữ trắng, không thể không thấy.

Đích của liên kết là `#noi-dung`, và trong layout có:

```tsx
<main id="noi-dung" className="flex-1">
  {children}
</main>
```

Một dòng `id`, một liên kết mười dòng, và chín lần `Tab` mỗi trang biến thành một.

> **DỪNG LẠI VÀ THỬ.** Mở trang chủ, bấm chuột vào một chỗ trống, rồi bấm `Tab` **đúng một lần**. Cái nhãn xanh phải hiện ra ở góc trên bên trái. Bấm `Enter`. Con trỏ phải nhảy xuống nội dung chính. Nếu bấm `Tab` lần nữa mà nó vẫn còn ở menu, kiểm lại xem `<a>` đó có đúng là phần tử đầu tiên trong `<body>` không — thứ tự trong DOM quyết định thứ tự `Tab`.

---

## 41.5 Giấu input mà vẫn dùng được: `sr-only` cộng `focus-within`

Form báo mất đồ trong LostLink có những ô chọn dạng thẻ lớn, có ảnh và mô tả, thay vì nút radio tròn nhỏ xíu. Đây là chuyện thẩm mỹ thường thấy, và nó chứa một cái bẫy accessibility kinh điển.

Cách sai là bỏ hẳn `<input type="radio">` đi và dùng `<div onClick>` để tự quản lý trạng thái chọn. Làm vậy bạn mất: di chuyển bằng phím mũi tên trong nhóm, thông báo "đã chọn / chưa chọn" của trình đọc màn hình, và khả năng gửi form không cần JavaScript.

Cách đúng là **giữ input thật, chỉ giấu nó khỏi mắt**:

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
export function OptionCard({ className, checked, children, ...props }: ...) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-all duration-200',
        'hover:border-[var(--fg-subtle)]',
        'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]',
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

Chỗ đáng học nằm ở dòng `focus-within:`. Bình thường `:focus` áp lên chính phần tử đang được focus. Nhưng ở đây phần tử đó là cái input **vô hình** — vẽ vòng viền quanh một thứ rộng một pixel thì cũng như không vẽ. `:focus-within` giải quyết đúng chuyện đó: nó khớp với phần tử cha khi **bất kỳ phần tử con nào bên trong** đang được focus. Input vô hình nhận focus, cái thẻ bao quanh nó sáng lên.

Bản đầu tiên của `OptionCard` trong dự án này thiếu đúng dòng đó. Bằng chuột thì mọi thứ hoàn hảo. Bằng bàn phím thì `Tab` vào nhóm và không có gì thay đổi trên màn hình — bạn đang chọn một cái gì đó, nhưng không biết là cái nào.

> **ĐÁNH ĐỔI.** `sr-only` mạnh nhưng dễ bị lạm dụng. Có một cám dỗ là giấu mọi thứ khó làm đẹp rồi mô tả nó bằng chữ cho trình đọc màn hình — và thế là bạn xây hai giao diện, một cho người nhìn thấy và một cho người không. Hai giao diện thì sẽ lệch nhau, và cái giao diện không ai kiểm bằng mắt sẽ lệch trước. Dùng `sr-only` cho **một phần tử điều khiển vẫn đang hoạt động** như trường hợp trên thì đúng. Dùng nó để viết một bản mô tả song song cho cả trang thì gần như luôn sai.

---

## 41.6 `prefers-reduced-motion`: khi hiệu ứng đẹp làm người ta buồn nôn

LostLink là một hệ thống nhiều chuyển động — đó là chủ đích, vì người dùng là học sinh cấp ba và một trang bất động trông như phần mềm của phòng hành chính. Nhưng chuyển động không phải chuyện thẩm mỹ thuần tuý.

Với một số người mắc rối loạn tiền đình, chứng đau nửa đầu, hoặc rối loạn xử lý cảm giác, hiệu ứng thị giác lớn — thứ gì đó trôi ngang màn hình, phóng to đột ngột, hoặc parallax khi cuộn — gây chóng mặt và buồn nôn thật sự, không phải khó chịu nhẹ. Tỷ lệ không nhỏ: trong một trường một nghìn học sinh, đây là vài chục người.

Vì vậy mọi hệ điều hành đều có một công tắc "giảm chuyển động" trong phần trợ năng, và trình duyệt cho CSS đọc được công tắc đó:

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

Bốn dòng bên trong đáng giải thích từng cái.

`animation-duration: 0.01ms` không tắt animation mà rút nó xuống gần bằng không. Khác biệt quan trọng: tắt hẳn bằng `animation: none` có thể làm phần tử kẹt lại ở trạng thái đầu — một thứ đáng lẽ hiện ra bằng cách mờ dần sẽ ở nguyên trạng thái trong suốt và không bao giờ hiện. Rút xuống 0,01 mili giây thì animation vẫn chạy hết, chỉ là mắt không kịp thấy, nên trạng thái cuối vẫn đúng.

`animation-iteration-count: 1` chặn những animation lặp vô hạn — con trỏ nhấp nháy, vòng tròn xoay — vốn là loại gây khó chịu nhất vì nó không bao giờ dừng.

`transition-duration: 0.01ms` xử lý các hiệu ứng chuyển tiếp, thứ khác animation ở chỗ nó chạy khi một thuộc tính đổi giá trị.

`scroll-behavior: auto` tắt cuộn mượt. Với người nhạy cảm với chuyển động, trang tự trôi khi bấm vào một liên kết trong trang là một trong những thứ tệ nhất.

Còn `!important` ở cả bốn dòng thì sao? Trong CSS thường ngày, `!important` là dấu hiệu bạn đã thua cuộc chiến độ ưu tiên. Đây là ngoại lệ hiếm hoi mà nó đúng: quy tắc này phải thắng **mọi** khai báo khác trong dự án, kể cả những class Tailwind sinh ra sau, kể cả style viết trực tiếp trên phần tử. Nó không phải một lựa chọn thẩm mỹ đang cạnh tranh với các lựa chọn khác; nó là một chỉ thị y tế từ người dùng.

> **GÕ GÌ, GÕ Ở ĐÂU.** Bật thử công tắc để tự kiểm. Trên Windows 11: `Settings` → `Accessibility` → `Visual effects` → tắt `Animation effects`. Trên macOS: `System Settings` → `Accessibility` → `Display` → bật `Reduce motion`. Rồi tải lại `http://localhost:3000`. Trang phải vẫn dùng được hoàn toàn, chỉ là mọi thứ xuất hiện ngay lập tức thay vì trôi vào. Nếu có phần tử nào biến mất luôn, bạn vừa tìm ra một animation đang giữ trạng thái cuối bằng `opacity` — sửa bằng cách đặt trạng thái cuối làm giá trị mặc định của CSS, rồi để animation chỉ lo phần chuyển tiếp.

Với những animation viết bằng JavaScript qua thư viện `motion`, CSS ở trên không với tới được. Trường hợp đó dùng hook có sẵn của thư viện:

```tsx
import { useReducedMotion } from 'motion/react'

const shouldReduceMotion = useReducedMotion()
const distance = shouldReduceMotion ? 0 : 40
```

Nguyên tắc là **giảm biên độ, không xoá hiệu ứng**. Một phần tử mờ dần từ trong suốt sang rõ thì vô hại — nó không di chuyển. Một phần tử bay từ dưới lên bốn mươi pixel thì có hại. Đặt quãng đường về 0 và giữ lại phần mờ dần là cách xử lý đúng cho gần như mọi trường hợp.

---

## 41.7 Nhãn cho những thứ chỉ có hình

Nút nào chỉ có icon mà không có chữ thì với trình đọc màn hình nó là một cái nút không tên. Người dùng nghe thấy "nút", hết. Cách chữa là thuộc tính `aria-label`:

```tsx
// src/components/layout/site-header.tsx

<button aria-label="Quét mã QR">
  <QrCode className="size-5" />
</button>

<button aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}>
  ...
</button>
```

Cái thứ hai đáng chú ý: nhãn **đổi theo trạng thái**. Một nút luôn ghi "Mở menu" trong khi menu đang mở là thông tin sai, và thông tin sai còn tệ hơn không có thông tin.

Cùng nguyên tắc đó áp cho các vùng điều hướng. Một trang có hai `<nav>` — một cho máy tính, một cho điện thoại — thì trình đọc màn hình thông báo "vùng điều hướng" hai lần và người dùng không biết cái nào là cái nào:

```tsx
<nav aria-label="Điều hướng chính">...</nav>
<nav aria-label="Điều hướng trên điện thoại">...</nav>
```

Quy tắc chọn giữa `aria-label` và chữ thật rất đơn giản: **nếu viết được chữ thật thì viết chữ thật.** `aria-label` chỉ dành cho trường hợp thiết kế bắt buộc phải chỉ có hình. Lý do là chữ thật thì ai cũng đọc được, còn `aria-label` chỉ trình đọc màn hình thấy — nghĩa là bạn lại đang xây hai giao diện, và chỉ một cái được kiểm.

---

## 41.8 Tự kiểm accessibility trong mười phút

Không cần công cụ nào. Sáu bước, làm được trên bất kỳ trang nào.

**Bước 1 — Rút chuột ra.** Theo nghĩa đen: rút dây chuột, hoặc tắt touchpad. Rồi làm trọn một việc thật, ví dụ đăng một tin báo mất đồ từ đầu tới cuối. Nếu có bước nào không làm được, đó là lỗi nghiêm trọng nhất trong danh sách này.

**Bước 2 — `Tab` qua cả trang và nhìn.** Vòng focus phải luôn nhìn thấy được, và thứ tự phải đi theo thứ tự đọc: trên xuống dưới, trái sang phải. Thứ tự nhảy lung tung thường có nghĩa là ai đó đã dùng CSS để đảo vị trí hiển thị mà không đảo vị trí trong DOM.

**Bước 3 — Phóng to 200%.** `Ctrl + +` bốn lần trên Windows. Trang phải vẫn đọc được, không có chữ nào bị cắt, không có thanh cuộn ngang. Bước này bắt được rất nhiều lỗi vì nó tương đương với việc dùng trên màn hình nhỏ.

**Bước 4 — Bỏ CSS đi.** Trong DevTools, tab `Elements`, chọn thẻ `<style>` hoặc `<link rel="stylesheet">` rồi xoá tạm. Trang sẽ xấu khủng khiếp, và đó không phải điều đang kiểm. Điều đang kiểm là: **thứ tự nội dung có còn hợp lý không?** Đó gần đúng là thứ trình đọc màn hình thấy.

**Bước 5 — Đếm `<h1>`.** Trong console của DevTools:

```js
document.querySelectorAll('h1').length
```

Kết quả phải là đúng `1`. Và kiểm luôn bậc tiêu đề:

```js
[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => h.tagName + ' ' + h.textContent.slice(0, 40))
```

Đọc danh sách in ra và tìm chỗ nhảy bậc.

**Bước 6 — Kiểm ảnh và ô nhập.**

```js
[...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt'))
[...document.querySelectorAll('input,select,textarea')].filter(i => !i.labels?.length && !i.getAttribute('aria-label'))
```

Cả hai mảng phải rỗng.

> **DỪNG LẠI VÀ THỬ.** Chạy đủ sáu bước trên trang `/tin` và ghi lại mọi thứ tìm được vào một file `a11y-notes.md`. Rồi làm lại trên `/bao-mat`. Trang có form luôn ra nhiều lỗi hơn trang chỉ hiển thị — đó là quy luật, không phải bạn làm ẩu.

Sau khi làm tay đủ vài lần và hiểu mình đang tìm gì, mới đáng dùng công cụ. Tab `Lighthouse` trong Chrome DevTools chạy được một bộ kiểm tự động và cho điểm accessibility. Nhưng phải biết giới hạn của nó: **công cụ tự động bắt được khoảng một phần ba số lỗi.** Nó phát hiện được ảnh thiếu `alt`, nhưng không biết `alt="hình ảnh"` là vô nghĩa. Nó đếm được số `<h1>`, nhưng không biết tiêu đề có mô tả đúng nội dung không. Điểm 100 trên Lighthouse không có nghĩa là trang dùng được; nó chỉ có nghĩa là trang không mắc những lỗi máy phát hiện được.

---

## 41.9 PWA: cài lên điện thoại mà không cần cửa hàng ứng dụng

Chuyển sang phần thứ hai của chương, và phần này cho kết quả nhìn thấy được ngay.

**PWA** viết tắt của *Progressive Web App*. Nói ngắn: một trang web khai báo thêm vài thông tin để trình duyệt trên điện thoại cho phép "Thêm vào màn hình chính". Sau khi thêm, nó có icon riêng như mọi app khác, mở ra không còn thanh địa chỉ, và trong danh sách app đang chạy nó xuất hiện như một app độc lập.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bình thường muốn có một app trên điện thoại, bạn phải viết riêng cho Android, viết riêng cho iPhone, rồi nộp cả hai cho hai cửa hàng ứng dụng, chờ họ duyệt, và mỗi lần sửa một lỗi nhỏ lại chờ duyệt lần nữa. PWA là con đường khác: bạn vẫn chỉ có một trang web, nhưng nói cho điện thoại biết vài thứ — tên app, icon, màu nền — và điện thoại tự tạo một biểu tượng trên màn hình chính. Người dùng bấm vào đó thì mở ra toàn màn hình, không thấy thanh địa chỉ, và họ dùng nó như một app. Với một dự án của trường, đây gần như luôn là lựa chọn đúng: không mất phí nhà phát triển, không chờ duyệt, và mỗi lần bạn sửa gì thì mọi người có bản mới ngay lần mở tiếp theo.

Thứ khai báo những thông tin đó gọi là **web app manifest**. Next.js cho phép viết nó bằng TypeScript, và tự biến thành file `/manifest.webmanifest` khi build:

```ts
// src/app/manifest.ts

import type { MetadataRoute } from 'next'
import { siteConfig } from '@/config/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — Tìm đồ thất lạc trong trường`,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#080b14',
    theme_color: '#080b14',
    lang: 'vi',
    categories: ['education', 'utilities'],
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Báo mất đồ', short_name: 'Mất đồ', description: 'Đăng tin báo mất một món đồ', url: '/bao-mat' },
      { name: 'Báo nhặt được đồ', short_name: 'Nhặt được', description: 'Đăng tin về món đồ bạn nhặt được', url: '/bao-nhat' },
      { name: 'Quét mã QR', short_name: 'Quét QR', description: 'Quét mã QR dán tại phòng học', url: '/quet-qr' },
    ],
  }
}
```

Viết manifest bằng TypeScript thay vì bằng file JSON tĩnh có một lợi ích cụ thể: `siteConfig.name` được dùng lại. Tên trường đổi thì sửa một chỗ, và manifest theo cùng. Với file JSON thì đó là chỗ thứ hai phải nhớ sửa, và chỗ thứ hai luôn là chỗ bị quên.

Từng field đáng biết:

| Field | Nghĩa | Vì sao chọn giá trị này |
|---|---|---|
| `name` | Tên đầy đủ, hiện lúc cài | Có cả mô tả, vì màn hình cài đặt có chỗ |
| `short_name` | Tên dưới icon | Phải ngắn — điện thoại cắt sau khoảng 12 ký tự |
| `start_url` | Mở ra trang nào | `/` — trang chủ |
| `scope` | Phạm vi coi là "trong app" | `/` — toàn bộ site; ra ngoài phạm vi thì mở trình duyệt |
| `display` | Kiểu hiển thị | `standalone` — có thanh trạng thái, không có thanh địa chỉ |
| `orientation` | Hướng màn hình | `portrait` — không ai dùng app tìm đồ nằm ngang |
| `background_color` | Màn hình chờ lúc mở | Đúng bằng nền tối của app, để không chớp trắng |
| `theme_color` | Màu thanh trạng thái | Cùng màu, để viền hoà vào giao diện |
| `lang` | Ngôn ngữ | `vi` |

`display` có bốn giá trị, và chọn sai thì trải nghiệm hỏng theo cách khó chịu:

- `browser` — mở như tab thường, coi như không cài
- `minimal-ui` — có nút quay lại và tải lại
- `standalone` — **lựa chọn của dự án này**, trông như app gốc
- `fullscreen` — che cả thanh trạng thái, hợp game, không hợp app dùng hằng ngày

Còn `shortcuts` là phần dễ bị bỏ qua nhưng đáng làm nhất. Người dùng nhấn giữ icon trên màn hình chính, một menu bật ra với ba lối tắt: báo mất, báo nhặt, quét QR. Học sinh vừa mất đồ đi thẳng tới form trong hai lần chạm thay vì bốn. Chi phí: mười lăm dòng.

> **ĐÁNH ĐỔI.** PWA rẻ hơn app gốc rất nhiều, nhưng không phải miễn phí về khả năng. Nó không dùng được những thứ chỉ app gốc có: chạy nền liên tục, đọc danh bạ, tích hợp sâu với hệ điều hành. Trên iPhone, thông báo đẩy chỉ hoạt động từ iOS 16.4 trở lên và chỉ sau khi người dùng đã thêm vào màn hình chính. Với LostLink thì không sao — hệ thống này báo bằng thông báo trong ứng dụng và email, hai thứ chạy được ở mọi nơi. Nhưng nếu một ngày yêu cầu đổi thành "phải rung điện thoại ngay khi có gợi ý ghép nối", thì đó là lúc phải cân lại lựa chọn này.

---

## 41.10 Bộ icon: sáu file, và `maskable` là gì

Manifest trỏ tới bốn file icon, và metadata trong `layout.tsx` trỏ thêm hai file nữa. Sáu file trong `public/`:

```
public/
├── icon.svg                  vector, dùng cho tab trình duyệt
├── icon-192.png              192×192, Android
├── icon-512.png              512×512, Android, màn hình chờ
├── icon-maskable-512.png     512×512, có vùng lề an toàn
├── apple-icon.png            180×180, iPhone và iPad
└── favicon.png               dự phòng cho trình duyệt cũ
```

Cái đáng nói là `purpose: 'maskable'`.

Android không hiện icon của bạn nguyên vẹn. Tuỳ hãng máy và tuỳ theme, hệ điều hành cắt icon thành hình tròn, hình vuông bo góc, hình giọt nước, hoặc hình vuông cạnh cong. Nếu icon của bạn có chữ hoặc chi tiết chạm sát mép, nó sẽ bị cắt mất.

Icon `maskable` giải quyết bằng một quy ước: **toàn bộ nội dung quan trọng phải nằm trong một vòng tròn chiếm 80% ở giữa**, và 20% ngoài rìa chỉ là nền, chấp nhận bị cắt. Với ảnh 512 pixel, vùng an toàn là vòng tròn đường kính khoảng 410 pixel ở tâm.

Đó là lý do phải có **hai** file 512 pixel. `icon-512.png` là bản bình thường, dùng ở màn hình chờ và những chỗ hiện nguyên khung vuông. `icon-maskable-512.png` là bản có lề rộng, dùng khi hệ điều hành cắt. Cùng một logo, hai cách đóng khung.

> **CHẾ ĐỘ HỎNG.** Chỉ khai một icon `purpose: 'any'` rồi để Android tự cắt là lỗi hay gặp nhất. Kết quả trên máy thật: logo bị cắt mất viền, hoặc tệ hơn, Android thấy icon không phải maskable nên tự thu nhỏ nó lại rồi đặt vào giữa một hình vuông trắng — icon của bạn thành một cái tem nhỏ trên nền trắng, giữa một màn hình đầy icon bo tròn đẹp đẽ. Nhận ra bằng cách cài thử lên một máy Android thật; giả lập trên máy tính không tái hiện được vì nó không áp mặt nạ của hãng máy.

---

## 41.11 Cài thử lên điện thoại thật

Đây là bước duy nhất trong chương phải làm trên phần cứng thật.

> **GÕ GÌ, GÕ Ở ĐÂU.** Trong thư mục `lostlink-school/app/`, chạy dev server cho phép máy khác trong mạng truy cập:
>
> ```bash
> npm run dev -- --hostname 0.0.0.0
> ```
>
> Rồi tìm địa chỉ IP của máy tính. Trên PowerShell:
>
> ```powershell
> ipconfig | Select-String "IPv4"
> ```
>
> Kết quả sẽ có dạng `192.168.1.15`. Trên điện thoại — **cùng mạng Wi-Fi** — mở trình duyệt và vào `http://192.168.1.15:3000`.

Trên Android với Chrome: menu ba chấm → `Thêm vào Màn hình chính` hoặc `Cài đặt ứng dụng`. Trên iPhone với Safari: nút chia sẻ → `Thêm vào MH chính`. Lưu ý là **chỉ Safari làm được** trên iPhone; Chrome trên iOS không có mục đó, vì nó dùng lõi của Safari nhưng không được phép cài PWA.

Sau khi cài, ba thứ phải đúng:
1. Icon trên màn hình chính là logo LostLink, không phải ảnh chụp màn hình mờ.
2. Mở ra không có thanh địa chỉ.
3. Nhấn giữ icon thì hiện ba lối tắt.

Nếu thứ nhất sai, vấn đề ở bộ icon. Nếu thứ hai sai, `display` chưa phải `standalone` hoặc manifest chưa được tải. Nếu thứ ba sai, phần `shortcuts` có lỗi cú pháp — trình duyệt bỏ qua toàn bộ mảng khi một phần tử sai chứ không báo lỗi.

> **CHẾ ĐỘ HỎNG.** Điện thoại không thấy máy tính, trình duyệt báo `ERR_CONNECTION_TIMED_OUT`. Sửa theo thứ tự: (1) kiểm hai máy có đúng cùng một mạng Wi-Fi không — điện thoại rất hay tự chuyển sang 4G khi Wi-Fi yếu; (2) tắt tường lửa Windows tạm thời, hoặc thêm ngoại lệ cho cổng 3000; (3) kiểm lại đã có `--hostname 0.0.0.0` chưa, vì mặc định Next chỉ nghe trên `localhost` và không máy nào khác vào được; (4) một số router bật "AP isolation" chặn các thiết bị nhìn thấy nhau — trường hợp này thì phát Wi-Fi từ điện thoại rồi cho máy tính nối vào.

Cần biết một giới hạn nữa: qua `http://` chứ không phải `https://`, một số trình duyệt sẽ **không** mời cài PWA, vì manifest và service worker yêu cầu kết nối bảo mật. Ngoại lệ duy nhất là `localhost`. Để thử đầy đủ trên điện thoại, hoặc deploy lên Vercel (Chương 46, có HTTPS sẵn), hoặc dùng một công cụ tạo đường hầm như `ngrok`. Với mục đích kiểm icon và bố cục thì `http://` là đủ.

---

## 41.12 Vì sao dự án này cố ý không có service worker

Đọc bất kỳ hướng dẫn PWA nào cũng sẽ gặp **service worker** — một đoạn JavaScript chạy nền, đứng giữa trang web và mạng, và có thể trả lời request bằng dữ liệu đã lưu sẵn. Nó là thứ cho phép một PWA chạy được khi mất mạng.

LostLink không có service worker. Đây là lựa chọn, không phải thiếu sót, và lý do đáng hiểu vì nó dạy một cách suy nghĩ dùng được ở nhiều chỗ khác.

Service worker giải quyết bài toán "dữ liệu cũ vẫn dùng được khi mất mạng". Nhưng LostLink là một hệ thống mà **dữ liệu cũ gây hại**. Một học sinh mở app trong lúc mạng chập chờn, thấy tin "Máy tính Casio — chưa có ai nhận", chạy xuống phòng giám thị, và món đồ đã được trả cho chủ từ hôm qua. Danh sách được lưu sẵn vừa làm em ấy đi một chuyến vô ích. Tệ hơn nữa là gợi ý ghép nối cũ: hệ thống nói "có 87% khả năng đây là đồ của bạn" trong khi ở máy chủ cặp đó đã bị người khác nhận rồi.

> **ĐÁNH ĐỔI.** Đây là đánh đổi trung tâm của chương. Không có service worker thì mất mạng là mất trang, và người dùng thấy màn hình lỗi của trình duyệt. Có service worker thì họ thấy dữ liệu, nhưng không có cách nào để họ biết dữ liệu đó cũ bao lâu. Với hệ thống này, **hỏng rõ ràng tốt hơn hỏng âm thầm**: một thông báo "không có mạng" khiến người ta thử lại, còn một danh sách sai khiến người ta hành động sai. Nếu một ngày ai đó thêm service worker vào, việc đầu tiên phải làm là quyết định chính sách cache cho từng loại dữ liệu — tài nguyên tĩnh như font và icon thì lưu thoải mái, còn mọi thứ đọc từ database thì không bao giờ.

Có một cách trung dung, và nếu làm tiếp thì nên làm theo hướng đó: dùng chiến lược `network-first` cho dữ liệu, tức là luôn thử gọi mạng trước, chỉ dùng bản lưu sẵn khi mạng thất bại, **và** hiện một dải màu ở đầu trang ghi rõ "Đang xem dữ liệu lúc 14:32, chưa cập nhật". Cái dải màu đó mới là phần quan trọng, không phải cái cache.

---

## 41.13 Đa ngôn ngữ: phần chuẩn bị đã xong, phần dịch thì chưa

Phần cuối chương là phần ngắn nhất, và nó trung thực về một chỗ chưa làm.

`siteConfig` đã khai hai ngôn ngữ, `User` đã có cột `locale` mặc định `"vi"`, thư mục `src/i18n/` đã tạo và đang rỗng. Nghĩa là phần hạ tầng dữ liệu có sẵn, còn phần dịch thì chưa viết dòng nào. Toàn bộ chữ trong LostLink hiện nằm thẳng trong JSX bằng tiếng Việt.

Đây là quyết định có chủ đích ở bản MVP, và lý do rất cụ thể: **một trường học Việt Nam có 100% người dùng đọc được tiếng Việt.** Bản tiếng Anh không phục vụ ai đang thật sự dùng hệ thống; nó chỉ có ích nếu dự án đem đi thi quốc tế hoặc chia sẻ cho trường ở nước khác. Bỏ hai tuần dịch mọi chuỗi chữ trước khi có người dùng đầu tiên là bỏ hai tuần cho một khách hàng chưa tồn tại.

Nhưng lựa chọn đó có cái giá, và cái giá đó nên biết trước:

> **ĐÁNH ĐỔI.** Thêm i18n vào sau đắt hơn làm từ đầu **rất nhiều**. Làm từ đầu nghĩa là mỗi lần viết một dòng chữ bạn viết `t('item.title')` thay vì viết thẳng — chi phí gần bằng không. Thêm vào sau nghĩa là mở từng file trong số hơn một trăm file, tìm mọi chuỗi tiếng Việt, đặt tên khoá cho từng cái, và không được bỏ sót cái nào. Với LostLink, số chuỗi phải xử lý vào khoảng vài nghìn. Nếu bạn **biết chắc** sẽ cần đa ngôn ngữ, hãy làm từ ngày đầu. Nếu bạn chỉ đang nghĩ "có thể sau này cần", thì hoãn là đúng — và ghi lại quyết định này ở đâu đó, đúng như mục này đang làm.

Khi thật sự cần làm, hình dạng của nó như sau. Thư viện phổ biến nhất cho App Router là `next-intl`. Ba việc phải làm: bọc đường dẫn bằng một segment ngôn ngữ để có `/vi/tin` và `/en/tin`; chuyển mọi chuỗi vào file JSON theo từng ngôn ngữ; và thay mọi chuỗi trong JSX bằng lời gọi hàm dịch.

Ba cái bẫy đã biết trước, đáng ghi ra để người làm sau không tự phát hiện lại:

**Số nhiều.** Tiếng Anh có "1 item" và "2 items"; tiếng Việt không đổi dạng từ. Nếu bạn viết code theo lối tiếng Việt — nối chuỗi đơn giản — thì bản tiếng Anh sẽ sai ngữ pháp ở khắp nơi. Thư viện dịch nào cũng có cơ chế xử lý số nhiều, và phải dùng nó ngay từ chuỗi đầu tiên.

**Thứ tự ngày tháng.** `formatDate` trong dự án này ghép tay ngày trước tháng sau, đúng thói quen Việt Nam. Bản tiếng Anh cần tháng trước. Đây là lý do mọi chỗ định dạng ngày phải đi qua một hàm chung — Chương 28 đã đặt nền cho việc đó, và giờ mới thấy nó trả công.

**Chữ dài ra.** Tiếng Anh thường dài hơn tiếng Việt 15–30%. Nút "Lưu" thành "Save" thì ngắn hơn, nhưng "Gửi yêu cầu nhận đồ" thành "Submit item claim request" thì dài hơn nhiều. Mọi nút có chiều rộng cố định sẽ vỡ. Cách phòng: đừng đặt chiều rộng cố định cho thứ chứa chữ.

> **TỪ HỆ THỐNG THẬT.** Cột `locale` trong model `User` (`app/prisma/schema.prisma`) hiện **chưa có dòng code nào đọc**. Đây là một ví dụ tốt về việc chuẩn bị chỗ trước mà không xây gì lên đó: thêm một cột vào database khi bảng còn nhỏ thì rẻ, còn thêm khi đã có mười nghìn dòng thì phải tính tới thời gian khoá bảng. Nhưng ranh giới rất mảnh — chuẩn bị quá nhiều chỗ cho những thứ không bao giờ tới thì database đầy cột chết. Quy tắc dùng được: chuẩn bị chỗ khi bạn biết **hình dạng** của thứ sắp tới, đừng chuẩn bị khi bạn chỉ đoán nó sẽ tới.

---

## 41.14 Tự kiểm tra

Trả lời bằng lời trước, rồi mở file ra đối chiếu.

1. Vì sao dùng `:focus-visible` chứ không phải `:focus`? Điều gì xảy ra khác nhau khi bạn bấm chuột vào một nút?
2. `sr-only` khác `display: none` ở điểm nào, và vì sao khác biệt đó lại quyết định?
3. Một trang có hai thẻ `<h1>` thì sai chỗ nào? Mô tả điều người dùng trình đọc màn hình nghe thấy.
4. `focus-within` giải quyết vấn đề gì mà `focus` không giải quyết được? Đưa ví dụ có thật trong dự án.
5. Vì sao khối `prefers-reduced-motion` đặt `animation-duration: 0.01ms` thay vì `animation: none`?
6. Vì sao khối đó dùng `!important` trong khi phần còn lại của dự án tránh nó?
7. `purpose: 'maskable'` khác `purpose: 'any'` ở chỗ nào? Vì sao cần hai file 512 pixel?
8. `display: 'standalone'` khác `display: 'fullscreen'` ở chỗ nào? Vì sao dự án này chọn cái thứ nhất?
9. Nêu hai lý do khiến service worker có thể **làm hại** LostLink.
10. Vì sao dự án hoãn i18n, và cái giá của việc hoãn là gì?

Bài tập thực hành:

**Bài 1.** Chạy đủ sáu bước ở mục 41.8 trên ba trang `/`, `/tin`, `/bao-mat`. Ghi mọi thứ tìm được vào `a11y-notes.md`. Với mỗi mục, ghi thêm một cột "sửa thế nào".

**Bài 2.** Thêm một lối tắt thứ tư vào `manifest.ts`, trỏ tới `/bang-vang` với tên ngắn "Bảng vàng". Build lại, cài lại lên điện thoại, và kiểm nó hiện ra. Chú ý: phải **gỡ cài đặt rồi cài lại** — điện thoại lưu manifest và không tự cập nhật shortcuts.

**Bài 3.** Tìm trong `src/components/` một nút chỉ có icon mà **thiếu** `aria-label`. Nếu không tìm thấy cái nào, hãy tự tạo một cái sai: xoá `aria-label` khỏi nút quét QR trong `site-header.tsx`, mở trình đọc màn hình của hệ điều hành (Windows: `Ctrl + Win + Enter` bật Narrator), `Tab` tới nút đó và nghe nó đọc gì. Rồi khôi phục lại.

**Bài 4.** Bật "giảm chuyển động" trong cài đặt hệ điều hành, rồi đi qua toàn bộ luồng đăng tin báo mất từ đầu tới cuối. Ghi lại mọi chỗ giao diện trông sai — phần tử biến mất, phần tử kẹt nửa chừng, hoặc chỗ nào bạn không biết đã bấm thành công chưa.

---

## 41.15 Prompt cho chương này

### Prompt 1 — Soát accessibility cho một component React

```text
# ROLE
Bạn là người soát accessibility. Bạn chỉ ra lỗi trong code tôi đưa, bạn không
viết lại component.

# CONTEXT
Dự án Next.js 16 với React 19, Tailwind CSS 4, TypeScript strict.
Quy ước accessibility của dự án:
- Mỗi trang đúng một <h1>; các heading không nhảy bậc.
- Mọi input có <label> gắn bằng htmlFor và id, không dùng placeholder thay label.
- Mọi <img> có alt; ảnh trang trí thì alt="".
- Nút chỉ có icon phải có aria-label; nhãn đổi theo trạng thái nếu nút đổi trạng thái.
- Không bao giờ outline: none; vòng focus vẽ lại bằng :focus-visible.
- Input bị ẩn bằng sr-only thì phần tử bao ngoài phải có focus-within.
- Không dùng <div onClick>; dùng <button> hoặc <a> thật.
Component cần soát:

<<<
[dán nguyên file .tsx vào đây]
>>>

# GOAL
Có danh sách lỗi accessibility trong file này, xếp theo mức nghiêm trọng, mỗi
lỗi kèm cách sửa nhỏ nhất.

# CONSTRAINTS
- Không viết lại cả component. Chỉ chỉ ra dòng cần đổi và đổi thành gì.
- Không đề xuất thêm thư viện. Không đề xuất chuyển sang Radix hay headlessui.
- Không đề xuất thêm thuộc tính ARIA khi HTML ngữ nghĩa làm được việc đó. Nếu
  bạn đề xuất một thuộc tính aria-*, phải giải thích vì sao không có thẻ HTML
  nào thay được.
- Nếu một chỗ bạn nghi là lỗi nhưng phải nhìn component cha mới kết luận được,
  xếp riêng vào mục "cần xem thêm", đừng đoán.

# RULES
1. Xếp lỗi theo ba mức: CHẶN (người dùng bàn phím hoặc trình đọc màn hình không
   làm được việc), NẶNG (làm được nhưng rất khó), NHẸ (khó chịu).
2. Mỗi lỗi viết đúng bốn dòng: số dòng, cái sai, ai chịu hậu quả, cách sửa.
3. Ở dòng "ai chịu hậu quả", nói về một người cụ thể đang làm một việc cụ thể,
   không nói chung chung kiểu "người khuyết tật".
4. Nếu file không có lỗi nào ở một mức, ghi "không có" thay vì bỏ mục đó.
5. Không khen. Không mở đầu bằng lời dẫn.

# OUTPUT
Ba mục CHẶN / NẶNG / NHẸ. Mỗi lỗi bốn dòng như quy tắc 2. Cuối cùng một mục
"Cần xem thêm", kể cả khi rỗng.

# EVALUATION
- [ ] Mọi lỗi đều trỏ tới một số dòng có thật trong file tôi dán
- [ ] Không có đề xuất nào cần thêm thư viện
- [ ] Mọi thuộc tính aria-* được đề xuất đều kèm lý do vì sao HTML không đủ
- [ ] Mỗi lỗi có một người cụ thể đang làm một việc cụ thể
- [ ] Cách sửa không quá ba dòng cho mỗi lỗi
```

**Vì sao prompt này viết như vậy.** Ràng buộc mạnh nhất ở đây là "không đề xuất thêm thuộc tính ARIA khi HTML ngữ nghĩa làm được". Hỏi AI về accessibility thì thứ hay nhận về nhất là một loạt `role="button"`, `aria-pressed`, `aria-live` rắc rối — nghe rất chuyên nghiệp, và phần lớn là sai hướng. Quy tắc số một của ARIA, ghi thẳng trong tài liệu chính thức, là **đừng dùng ARIA nếu có thẻ HTML làm được việc đó**, vì một `<button>` thật luôn đúng hơn một `<div role="button">` mà bạn phải tự thêm sự kiện bàn phím. Câu "phải giải thích vì sao không có thẻ HTML nào thay được" buộc mô hình đi qua đúng bước kiểm tra đó.

Quy tắc số 3 là phần dạy nhiều nhất cho chính bạn. Bắt viết "ai chịu hậu quả" bằng một người cụ thể đang làm một việc cụ thể — *"bạn học dùng bàn phím vì tay phải đang bó bột, đang chọn loại đồ ở bước 2 của form"* — thay vì *"ảnh hưởng tới người khuyết tật"* biến một danh sách kỹ thuật thành thứ bạn nhớ được. Và nó có tác dụng phụ tốt: khi mô hình không viết nổi câu đó, thường là vì "lỗi" ấy không phải lỗi thật.

Ba mức CHẶN / NẶNG / NHẸ tồn tại vì thời gian có hạn. Một bản soát trả về hai mươi mục không xếp hạng thì bạn sửa từ trên xuống và hết giờ ở mục thứ tám, mà mục thứ mười lăm mới là cái khiến không ai đăng tin được bằng bàn phím.

### Prompt 2 — Sinh manifest PWA và danh sách icon cần có

```text
# ROLE
Bạn là người cấu hình PWA. Bạn viết manifest và liệt kê file cần có; bạn không
vẽ icon.

# CONTEXT
Dự án Next.js 16 App Router, TypeScript. Manifest viết bằng `src/app/manifest.ts`
export default một hàm trả về `MetadataRoute.Manifest` — không dùng file JSON tĩnh.
Dự án có sẵn `src/config/site.ts` export `siteConfig` với các field: name,
shortName, description, url, tagline, school.
Thông tin ứng dụng:
- Tên đầy đủ: [điền]
- Tên ngắn (tối đa 12 ký tự): [điền]
- Màu nền tối của app (hex): [điền]
- Ba việc người dùng hay làm nhất, kèm đường dẫn: [điền]
- Ứng dụng dùng dọc hay ngang: [điền]

# GOAL
Có file `manifest.ts` hoàn chỉnh và một danh sách chính xác các file icon phải
tạo, kèm kích thước và quy tắc vẽ cho từng file.

# CONSTRAINTS
- Mọi field lấy được từ `siteConfig` phải tham chiếu tới nó, không viết lại
  chuỗi cứng. Nếu một field không có trong siteConfig, nói rõ là phải thêm.
- Không đề xuất service worker, không đề xuất next-pwa hay workbox. Chương này
  cố ý không dùng chúng.
- Không bịa field không có trong chuẩn Web App Manifest. Nếu một field chỉ chạy
  trên một trình duyệt, ghi rõ trình duyệt nào.
- Danh sách icon không được quá sáu file.

# RULES
1. Xuất code trước, giải thích sau.
2. Với mỗi field trong manifest, một dòng giải thích: nó điều khiển cái gì mà
   người dùng nhìn thấy.
3. Với icon maskable, nói rõ vùng an toàn tính bằng pixel cho ảnh 512.
4. Nêu rõ ba thứ phải kiểm trên điện thoại thật sau khi cài, và cách nhận ra
   từng thứ hỏng.
5. Nếu thông tin tôi cung cấp thiếu chỗ nào, liệt kê ở cuối thay vì tự điền.

# OUTPUT
Một code block TypeScript đầy đủ cho `src/app/manifest.ts`. Rồi một bảng field —
giải thích. Rồi một bảng file icon — kích thước — quy tắc vẽ. Rồi mục "Kiểm trên
máy thật" ba gạch đầu dòng. Rồi mục "Thiếu thông tin", kể cả khi rỗng.

# EVALUATION
- [ ] File TypeScript compile được với `MetadataRoute.Manifest`
- [ ] Không có chuỗi cứng nào lặp lại thứ đã có trong siteConfig
- [ ] Danh sách icon từ bốn tới sáu file, có đúng một file maskable
- [ ] Vùng an toàn của maskable nêu bằng con số pixel cụ thể
- [ ] Không nhắc tới service worker ở bất kỳ đâu
```

**Vì sao prompt này viết như vậy.** Câu chặn service worker là phần quan trọng nhất và cũng là phần dễ bỏ quên nhất. Hỏi bất kỳ mô hình nào về PWA thì service worker gần như chắc chắn xuất hiện, vì trong toàn bộ tài liệu về PWA trên mạng, hai thứ đó luôn đi cùng nhau. Nếu bạn không chặn, bạn sẽ nhận về một file `sw.js` cộng lời khuyên cài `next-pwa`, và bạn sẽ thêm vào dự án một tầng cache mà mục 41.12 đã giải thích là có hại ở đây. Đây là một ví dụ tốt cho nguyên tắc chung: **prompt phải nói cả điều bạn không muốn**, đặc biệt khi điều bạn không muốn lại là điều mặc định của cả ngành.

Ràng buộc "mọi field lấy được từ `siteConfig` phải tham chiếu tới nó" chống một kiểu nợ kỹ thuật rất khó phát hiện. Một manifest chép cứng tên trường sẽ chạy đúng ngay hôm nay và sai lặng lẽ vào ngày ai đó đổi tên trường trong `site.ts` — không lỗi, không cảnh báo, chỉ là icon trên màn hình chính của tất cả mọi người mang một cái tên cũ.

Quy tắc số 4 kéo câu trả lời ra khỏi vùng lý thuyết. Một manifest đúng cú pháp vẫn có thể cho ra icon xấu trên máy Android thật, và cách duy nhất biết là cài thử. Bắt mô hình liệt kê "ba thứ phải kiểm và cách nhận ra từng thứ hỏng" biến câu trả lời thành một quy trình nghiệm thu chứ không chỉ một đoạn code.

### Prompt 3 — Lập kế hoạch thêm i18n vào một dự án đã viết xong

```text
# ROLE
Bạn là người lập kế hoạch chuyển đổi. Bạn chia việc thành các bước làm được và
kiểm được, bạn không viết code cho từng bước.

# CONTEXT
Dự án Next.js 16 App Router, TypeScript strict, khoảng 137 file mã nguồn, 36
đường dẫn. Toàn bộ chữ hiển thị hiện viết thẳng bằng tiếng Việt trong JSX.
Đã có sẵn:
- `siteConfig.locales = ['vi', 'en']` trong `src/config/site.ts`
- Cột `locale` mặc định `"vi"` trong model User, chưa có code nào đọc
- Thư mục `src/i18n/` đang rỗng
- Hàm định dạng ngày giờ tập trung ở `src/lib/format.ts`
- 142 test đơn vị và 28 test e2e đang xanh
Mục tiêu: thêm tiếng Anh, giữ tiếng Việt làm mặc định, không làm gãy test.

# GOAL
Có một kế hoạch chia thành các giai đoạn, mỗi giai đoạn tự nó chạy được và
kiểm được, để làm dần trong nhiều tuần mà không có lúc nào hệ thống ở trạng
thái nửa vời.

# CONSTRAINTS
- Không đề xuất "viết lại từ đầu" ở bất kỳ mức nào.
- Không có giai đoạn nào để hệ thống ở trạng thái không deploy được.
- Không đề xuất dịch máy toàn bộ rồi sửa sau. Kế hoạch phải nói rõ chuỗi nào
  cần người dịch.
- Mỗi giai đoạn phải làm xong được trong tối đa một tuần bởi một người.
- Nếu một bước có nguy cơ làm gãy test hiện có, phải nói rõ test nào và vì sao.

# RULES
1. Đánh số giai đoạn. Mỗi giai đoạn có: mục tiêu một câu, danh sách việc, cách
   kiểm đã xong, và rủi ro đã biết.
2. Giai đoạn 1 phải là giai đoạn không đụng tới một chuỗi hiển thị nào — chỉ
   dựng hạ tầng.
3. Nêu rõ ba cái bẫy: số nhiều, định dạng ngày tháng, chữ tiếng Anh dài hơn.
   Nói mỗi cái được xử lý ở giai đoạn nào.
4. Ước lượng số chuỗi phải dịch bằng một lệnh terminal chạy được, đừng đoán số.
5. Kết thúc bằng phần "Khi nào nên dừng lại và không làm tiếp" — các dấu hiệu
   cho thấy việc này không đáng.

# OUTPUT
Các giai đoạn đánh số, mỗi giai đoạn bốn mục như quy tắc 1. Rồi một bảng ba cái
bẫy — giai đoạn xử lý — cách xử lý. Rồi mục "Khi nào nên dừng".

# EVALUATION
- [ ] Giai đoạn 1 không đụng chuỗi hiển thị nào
- [ ] Mỗi giai đoạn có cách kiểm chạy được, không phải "kiểm bằng mắt"
- [ ] Có một lệnh terminal cụ thể để đếm số chuỗi cần dịch
- [ ] Ba cái bẫy đều được gán vào một giai đoạn cụ thể
- [ ] Mục "Khi nào nên dừng" có ít nhất ba dấu hiệu cụ thể
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không có giai đoạn nào để hệ thống ở trạng thái không deploy được" là thứ phân biệt một kế hoạch dùng được với một kế hoạch trông đẹp. Cách chia việc tự nhiên nhất khi thêm i18n là "giai đoạn 1: rút hết chuỗi ra file JSON" — và trong suốt giai đoạn đó, tuần thứ nhất và tuần thứ hai, hệ thống nửa dịch nửa không, không dám deploy, và mọi lỗi phát sinh trong thời gian đó đều dồn lại. Bắt mỗi giai đoạn phải deploy được ép kế hoạch phải chia theo *trang* hoặc theo *tính năng*, không chia theo *loại việc*.

Quy tắc số 4 — "ước lượng bằng một lệnh terminal chạy được, đừng đoán số" — chống một thói quen rất hại: mô hình sẽ vui vẻ nói "khoảng 500 chuỗi" mà không có cơ sở nào, và bạn lập kế hoạch cho hai tuần trong khi con số thật là hai nghìn. Một lệnh `grep` với biểu thức tìm chữ có dấu tiếng Việt trong file `.tsx` cho bạn con số thật trong ba giây.

Còn mục "Khi nào nên dừng lại và không làm tiếp" là phần bất thường nhất của prompt này, và đáng có ở nhiều prompt hơn. Mô hình được huấn luyện để giúp bạn làm việc bạn xin làm; nó gần như không bao giờ tự nói "việc này có thể không đáng". Bắt nó viết ra các dấu hiệu dừng buộc nó phải nghĩ về chi phí, và bạn nhận về một kế hoạch kèm cả điều kiện huỷ kế hoạch — thứ mà mục 41.13 của chương này đã chọn khi quyết định hoãn.

---

## 41.16 Nếu bị kẹt

**"Tôi mở trang trên điện thoại nhưng không thấy mục Thêm vào màn hình chính."** Kiểm theo thứ tự. Một, trên iPhone bạn phải dùng **Safari** — Chrome và Firefox trên iOS không có mục đó. Hai, mở `http://địa-chỉ:3000/manifest.webmanifest` thẳng trên điện thoại; nếu ra lỗi 404 thì `manifest.ts` chưa được Next nhận, thường do đặt sai chỗ (phải là `src/app/manifest.ts`, không phải trong thư mục con). Ba, qua `http://` thì một số trình duyệt không mời cài; deploy lên Vercel rồi thử lại trên `https://`.

**"Icon hiện lên nhưng là một chữ cái trên nền xám, không phải logo của tôi."** Trình duyệt không tải được file icon nào nên nó tự sinh. Mở DevTools trên máy tính, tab `Application` → `Manifest`, xem phần Icons — nó liệt kê từng file và báo cái nào tải hỏng. Nguyên nhân hay gặp nhất là đường dẫn thiếu dấu `/` ở đầu: `icon-192.png` được hiểu là tương đối so với trang hiện tại, còn `/icon-192.png` mới là từ gốc site.

**"Tôi sửa manifest nhưng điện thoại vẫn hiện bản cũ."** Manifest được lưu lại lúc cài và không tự cập nhật. Phải gỡ ứng dụng khỏi màn hình chính rồi cài lại. Trên máy tính, trong DevTools tab `Application`, nút `Clear site data` làm việc tương tự.

**"Lighthouse cho điểm accessibility 100 nhưng tôi vẫn thấy trang khó dùng bằng bàn phím."** Đó là hành vi đúng của công cụ, không phải trục trặc. Kiểm tra tự động bắt được khoảng một phần ba số lỗi — nó biết đếm `<h1>` và biết ảnh có `alt` không, nhưng không biết thứ tự `Tab` có hợp lý không, không biết `alt="hình"` là vô nghĩa, và không biết một cái modal mở ra có nhốt được focus bên trong không. Sáu bước ở mục 41.8 bắt được phần còn lại.

**"Tôi bật giảm chuyển động và một số phần tử biến mất hẳn."** Đây là chế độ hỏng đã mô tả ở mục 41.6. Nguyên nhân: phần tử đó bắt đầu ở `opacity: 0` và chỉ hiện ra nhờ animation; rút animation xuống 0,01 mili giây thì đáng lẽ nó vẫn chạy hết và kết thúc ở `opacity: 1` — trừ khi animation dùng `animation-fill-mode` sai hoặc phần tử được điều khiển bằng JavaScript chứ không phải CSS. Cách sửa chắc chắn nhất: đặt trạng thái **cuối** làm giá trị mặc định trong CSS, rồi để animation chỉ lo phần đi từ trạng thái đầu tới đó. Làm vậy thì animation bị tắt hoàn toàn cũng không sao — phần tử vẫn hiện đúng.

**"Vòng focus của tôi bị cắt mất một nửa, phần trên bị che."** Phần tử cha có `overflow: hidden`, và vòng focus vẽ ra ngoài biên phần tử nên bị cắt theo. Ba cách xử lý, theo thứ tự nên thử: đổi `outline-offset` thành số âm để vòng viền vẽ vào trong; bỏ `overflow: hidden` ở cha nếu nó không thật sự cần; hoặc thay `outline` bằng `box-shadow` với bán kính 0, thứ cũng bị cắt nhưng thường ở vị trí đỡ tệ hơn. Cách thứ nhất đúng trong đa số trường hợp.

**"Trình đọc màn hình đọc nút của tôi hai lần."** Nút vừa có chữ bên trong vừa có `aria-label`. `aria-label` **ghi đè** nội dung bên trong chứ không cộng thêm, nhưng một số cấu hình trình đọc màn hình vẫn đọc cả hai. Quy tắc: nút có chữ thì đừng thêm `aria-label`; `aria-label` chỉ dành cho nút chỉ có icon.

**"Tôi không biết bắt đầu i18n từ đâu và nó có vẻ quá lớn."** Đó là cảm giác đúng, và câu trả lời đúng cho một dự án ở giai đoạn này thường là: đừng bắt đầu. Đọc lại mục 41.13. Nếu vẫn cần làm, đừng bắt đầu bằng việc rút chuỗi ra — hãy bắt đầu bằng việc dựng hạ tầng và dịch **đúng một trang**, trang nhỏ nhất bạn có. Làm trọn một trang cho bạn biết con số thật về thời gian mỗi trang tốn bao lâu, và nhân lên là có kế hoạch. Đoán trước khi làm thử một cái thì con số luôn nhỏ hơn sự thật vài lần.

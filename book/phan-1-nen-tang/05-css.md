# Chương 5 — CSS

> **Sau chương này bạn làm được gì**
> - Tìm ra vì sao một rule CSS bạn vừa viết không có tác dụng, và sửa nó mà không phải rắc `!important`
> - Xếp bố cục một chiều bằng Flexbox và hai chiều bằng Grid, chọn đúng cái cho đúng việc
> - Viết giao diện mobile-first chạy đúng từ điện thoại 360 pixel tới màn hình 27 inch
> - Dùng custom property để đổi cả bảng màu — kể cả dark mode — bằng một chỗ duy nhất
> - Thêm chuyển động không làm trang giật, và tắt chuyển động cho người cần tắt
> - Biến trang `bao-mat.html` thô ở Chương 4 thành một giao diện có card, có hover, có dark mode
>
> **Bạn cần có trước:** Chương 4 (file `prototype/bao-mat.html` đã chạy được), VS Code, một trình duyệt hiện đại.  **Thời gian ước lượng:** 240 phút

Trang `bao-mat.html` bạn dựng ở chương trước có đầy đủ mọi thứ cần thiết, và nó xấu. Chữ dồn sát lề trái, các ô nhập chen nhau, cái bảng cuối trang chỉ có mấy đường kẻ mảnh mặc định. Đưa cho một học sinh lớp 11 xem, phản ứng đầu tiên sẽ không phải là "cấu trúc HTML tốt đấy".

Đó không phải lỗi của bạn, và cũng không phải lỗi của HTML. HTML mô tả ý nghĩa; trình duyệt tự bịa ra một bộ hình thức mặc định để nội dung ít nhất đọc được. Bộ mặc định đó có từ những năm chín mươi và chưa bao giờ được thiết kế cho đẹp — nó chỉ được thiết kế để không sai.

**CSS (Cascading Style Sheets)** là ngôn ngữ nhận lại toàn bộ phần hình thức. Bạn viết những câu có dạng "mọi phần tử khớp mô tả này thì có màu nền như thế kia, khoảng cách chừng này, xếp theo chiều này". Trình duyệt thu thập hết các câu đó, giải quyết những chỗ mâu thuẫn theo một bộ luật cố định, rồi vẽ ra màn hình.

Chữ đầu tiên trong cái tên — *Cascading*, nghĩa là chảy tầng, đổ dồn — chính là chỗ khó nhất của CSS và cũng là chỗ ta bắt đầu. Phần lớn thời gian một người mới mất với CSS không phải để nghĩ ra hiệu ứng đẹp, mà để trả lời một câu hỏi bực bội: *tôi vừa viết rõ ràng là màu đỏ, sao nó vẫn xanh?*

## 5.1 Nối CSS vào HTML, và cách mô tả "những phần tử nào"

Có ba cách đưa CSS vào một trang, và chỉ một cách nên dùng.

Cách thứ nhất là thuộc tính `style` gắn thẳng vào thẻ: `<p style="color: red">`. Cách này gọi là **inline style**, chỉ áp cho đúng một phần tử, có độ ưu tiên rất cao (mục 5.2 sẽ giải thích vì sao đó là vấn đề), và không tái sử dụng được. Dùng nó khi giá trị được tính ra lúc chạy, hiếm khi khác.

Cách thứ hai là thẻ `<style>` đặt trong `<head>`. Tiện khi thử nghiệm nhanh, nhưng CSS đó chỉ thuộc về một trang, và bạn sẽ chép đi chép lại.

Cách thứ ba, và là cách bạn dùng: một file `.css` riêng, nối vào bằng thẻ `<link>`.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bao mat do — LostLink School</title>
  <link rel="stylesheet" href="style.css" />
</head>
```

Một file, nhiều trang dùng chung, trình duyệt cache lại nên lần thứ hai không phải tải nữa. Tạo file `style.css` cạnh `bao-mat.html` trong thư mục `prototype/`.

Cú pháp một rule gồm ba phần:

```css
/* lostlink-school/prototype/style.css */
h1 {
  color: #0f172a;
  font-size: 2rem;
}
```

`h1` là **selector** — mô tả những phần tử nào bị ảnh hưởng. Phần trong ngoặc nhọn là khối khai báo, mỗi dòng là một cặp **property** và **value** ngăn bằng dấu hai chấm, kết thúc bằng dấu chấm phẩy.

Selector là thứ bạn dùng nhiều nhất, và bảy loại dưới đây đủ cho chín mươi phần trăm công việc.

| Selector | Khớp với | Ví dụ dùng |
|---|---|---|
| `p` | Mọi thẻ `<p>` | Đặt cỡ chữ chung cho đoạn văn |
| `.the-card` | Mọi phần tử có `class="the-card"` | Loại selector bạn dùng nhiều nhất |
| `#noi-dung` | Phần tử có `id="noi-dung"` | Hiếm khi cần trong CSS |
| `main p` | Mọi `<p>` nằm **bên trong** `<main>`, sâu bao nhiêu cũng được | Giới hạn phạm vi |
| `.the-card > h3` | `<h3>` là **con trực tiếp** của `.the-card` | Tránh ảnh hưởng tới cấp sâu hơn |
| `input[type="tel"]` | `<input>` có thuộc tính khớp | Phân biệt các loại input |
| `a:hover` | `<a>` khi con trỏ chuột đang ở trên | Trạng thái tương tác |

Nhóm cuối đáng nói thêm. Những thứ bắt đầu bằng dấu hai chấm gọi là **pseudo-class** — trạng thái tạm thời của phần tử. Bốn cái bạn cần từ hôm nay: `:hover` khi rê chuột lên, `:focus-visible` khi phần tử được chọn bằng bàn phím, `:disabled` khi bị vô hiệu hoá, và `:invalid` khi giá trị không qua validation của trình duyệt.

`:focus-visible` đáng dừng lại. Trình duyệt vẽ một viền quanh phần tử đang được focus, và rất nhiều người thấy viền đó xấu nên viết `outline: none` để xoá. Làm vậy là cắt đứt hoàn toàn khả năng dùng trang bằng bàn phím — người dùng `Tab` mà không nhìn thấy mình đang ở đâu. Nếu không thích viền mặc định, hãy **thay** nó bằng viền của bạn, đừng xoá.

```css
/* lostlink-school/prototype/style.css */
:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}
```

Khác biệt giữa `:focus` và `:focus-visible`: cái đầu kích hoạt cả khi bấm chuột, cái sau chỉ khi trình duyệt cho rằng người dùng cần thấy chỉ dấu — tức là khi họ dùng bàn phím. Dùng `:focus-visible` cho viền, bạn được cả hai: người dùng bàn phím thấy rõ, người dùng chuột không bị viền nhảy ra mỗi lần bấm.

## 5.2 Cascade và specificity: vì sao rule của bạn không có tác dụng

Tình huống này sẽ xảy ra với bạn trong tuần đầu. Bạn viết một rule cho cái nút, lưu, tải lại, và không có gì đổi. Bạn viết lại rõ ràng hơn, vẫn không đổi. Bạn thêm `!important`, nó đổi. Bạn đi tiếp và không bao giờ hiểu chuyện gì đã xảy ra.

Nguyên nhân luôn nằm trong cùng một cơ chế. Một phần tử thường bị nhiều rule cùng nhắm tới, và khi hai rule đặt cùng một property với hai giá trị khác nhau, trình duyệt phải chọn một. Bộ luật chọn ấy là **cascade**, và nó chạy qua bốn vòng, theo đúng thứ tự, dừng ngay khi có kết quả.

Vòng một là **origin** — nguồn của rule. CSS của tác giả trang thắng CSS mặc định của trình duyệt. Vòng này gần như luôn nghiêng về phía bạn, nên hiếm khi là nguyên nhân.

Vòng hai là **importance**. Một khai báo có `!important` thắng mọi khai báo không có, bất kể mọi thứ khác.

Vòng ba là **specificity** — độ cụ thể của selector. Đây là vòng quyết định trong hầu hết trường hợp thực tế, và cũng là chỗ cần hiểu kỹ.

Vòng bốn là **source order**. Khi mọi thứ trên bằng nhau, rule viết sau thắng.

Specificity là một bộ ba số, đọc từ trái sang phải như so sánh điểm thi: cột đầu hơn thì thắng luôn, bằng mới xét cột sau.

```text
  (A, B, C)
   |  |  |
   |  |  +-- so luong selector kieu the: p, h1, div, input, va pseudo-element ::before
   |  +----- so luong class, thuoc tinh, pseudo-class: .card, [type="tel"], :hover
   +-------- so luong id: #noi-dung

  vi du:
  p                        -> (0, 0, 1)
  .the-card                -> (0, 1, 0)
  .the-card p              -> (0, 1, 1)
  .the-card p:hover        -> (0, 2, 1)
  #noi-dung p              -> (1, 0, 1)
  <p style="...">          -> inline, thang moi selector khong co !important
```

*Một id đánh bại mọi tổ hợp class, dù bạn viết hai mươi class. So sánh theo cột, không cộng dồn thành một số.*

Bây giờ tình huống ban đầu có lời giải. Bạn viết `.nut { background: red; }` — độ cụ thể `(0, 1, 0)`. Ở đâu đó trong file có sẵn `header nav .nut { background: blue; }` — độ cụ thể `(0, 1, 2)`. Cột đầu bằng nhau, cột hai bằng nhau, cột ba là 2 so với 0. Rule kia thắng, và nó thắng dù bạn viết rule của mình ở cuối file.

Cách tìm ra sự thật mất mười giây và bạn nên tập phản xạ này ngay: nhấp phải vào phần tử, chọn *Inspect*, nhìn khung *Styles* bên phải. Chrome liệt kê mọi rule đang nhắm tới phần tử đó, xếp theo thứ tự thắng thua, và **gạch ngang** những khai báo bị thua. Bạn thấy ngay rule nào đang thắng và nó nằm ở dòng nào của file nào.

Về `!important`: nó hoạt động, và đó là vấn đề. Khi bạn dùng nó, bạn đã tự đặt mình vào một cuộc chạy đua mà bước tiếp theo chỉ có thể là một `!important` nữa với specificity cao hơn. Sau ba tháng, file CSS thành một mớ mà không ai dám sửa dòng nào. Chỉ có hai trường hợp `!important` là hợp lý: ghi đè CSS của một thư viện bên thứ ba mà bạn không sửa được, và các utility class kiểu `.hidden { display: none !important; }` nơi ý định "luôn luôn thắng" là chủ ý thiết kế.

Cách đúng để tránh cuộc đua đó là giữ specificity thấp và đều. Dùng class cho gần như mọi thứ, tránh dùng `id` trong CSS, và tránh selector lồng sâu quá ba cấp. Một file CSS mà mọi rule đều là `(0, 1, 0)` thì thứ tự viết quyết định tất cả, và thứ tự viết là thứ bạn kiểm soát được dễ dàng.

Một điểm nữa hay gây bất ngờ: nhiều property tự **kế thừa** xuống các phần tử con — `color`, `font-family`, `font-size`, `line-height` là những cái chính. Đặt `font-family` một lần trên `body` là cả trang đổi. Nhưng `background`, `border`, `padding`, `margin` thì không kế thừa; đặt trên `body` không lan xuống đâu cả.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một trường có nhiều tầng nội quy. Bộ Giáo dục ra quy định chung, nhà trường ra nội quy riêng, giáo viên chủ nhiệm dặn thêm cho lớp mình, và thầy dạy môn dặn riêng cho tiết học của thầy. Khi bốn nguồn nói khác nhau về cùng một chuyện, học sinh theo cái **cụ thể nhất cho hoàn cảnh của mình** — lời thầy dặn riêng cho tiết Toán thắng nội quy chung của trường. CSS xử lý mâu thuẫn theo đúng cách đó, chỉ khác là luật của nó viết ra được thành công thức, và bạn tra được ai đang thắng ai.

> **CHẾ ĐỘ HỎNG.** Bạn sửa CSS, lưu, tải lại, không có gì đổi. Kiểm tra theo đúng thứ tự này, đừng đảo. Một, mở *Inspect* xem rule của bạn có xuất hiện trong khung *Styles* không — nếu không xuất hiện, selector không khớp phần tử nào, thường vì sai tên class hoặc thiếu dấu chấm. Hai, nếu xuất hiện nhưng bị gạch ngang, đó là thua specificity, xem rule nào đang thắng ở dòng ngay trên. Ba, nếu không xuất hiện và selector chắc chắn đúng, kiểm tra thẻ `<link>` có trỏ đúng đường dẫn không — mở tab *Network*, tải lại, tìm `style.css`, nếu nó có status 404 thì đường dẫn sai. Bốn, nếu vẫn không thấy, tìm dấu ngoặc nhọn thiếu ở rule **phía trên** trong file — một dấu `}` bị quên làm hỏng toàn bộ phần còn lại của file, và trình duyệt không báo lỗi gì.

## 5.3 Box model: một hộp chiếm bao nhiêu chỗ

Mọi phần tử HTML, khi được vẽ ra, là một hình chữ nhật. Hình chữ nhật ấy có bốn lớp lồng vào nhau.

```text
   ┌─────────────────── margin ───────────────────┐
   │   khoang cach voi cac phan tu khac (trong suot) │
   │  ┌───────────────── border ────────────────┐ │
   │  │   duong vien                             │ │
   │  │  ┌─────────────── padding ────────────┐ │ │
   │  │  │  khoang dem ben trong, an mau nen  │ │ │
   │  │  │  ┌────────── content ───────────┐  │ │ │
   │  │  │  │   chu va anh nam o day       │  │ │ │
   │  │  │  └──────────────────────────────┘  │ │ │
   │  │  └────────────────────────────────────┘ │ │
   │  └──────────────────────────────────────────┘ │
   └────────────────────────────────────────────────┘
```

*`padding` nằm trong đường viền và ăn màu nền; `margin` nằm ngoài và luôn trong suốt. Nhớ đúng chỗ này là hết một nửa số lỗi khoảng cách.*

Bốn lớp từ trong ra: **content** là vùng chứa nội dung thật; **padding** là khoảng đệm giữa nội dung và đường viền, và nó ăn màu nền của phần tử; **border** là đường viền; **margin** là khoảng cách giữa phần tử này với phần tử khác, luôn trong suốt.

Phép thử để nhớ: bạn muốn chữ trong một cái nút cách viền nút ra một chút thì dùng `padding`. Bạn muốn hai cái nút cách nhau thì dùng `margin` — hoặc tốt hơn là `gap` ở phần tử cha, sẽ nói ở mục 5.7.

Bây giờ tới chỗ gây bực nhất trong CSS cổ điển. Mặc định, `width: 300px` chỉ đặt chiều rộng của **vùng content**, còn padding và border cộng thêm vào bên ngoài. Một hộp `width: 300px; padding: 20px; border: 2px solid` thật ra chiếm `300 + 20 + 20 + 2 + 2 = 344` pixel. Cứ mỗi lần bạn thêm padding, cái hộp lại phình ra và phá vỡ bố cục.

Cách sửa nằm ở property `box-sizing`, và mọi dự án hiện đại đều đặt nó ở dòng đầu tiên của file CSS:

```css
/* lostlink-school/prototype/style.css */
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

`border-box` đổi nghĩa của `width` thành "tổng chiều rộng tính cả padding và border". Từ giờ `width: 300px` nghĩa là hộp rộng đúng 300 pixel, và thêm padding chỉ làm vùng content hẹp lại chứ không làm hộp to ra. Dấu `*` là selector khớp mọi phần tử; hai dòng dưới bao thêm hai pseudo-element mà `*` không với tới.

Về `margin`, có một hành vi lạ tên là **margin collapse** — gộp margin. Khi margin dưới của phần tử này chạm margin trên của phần tử kế tiếp, chúng không cộng lại mà **gộp thành cái lớn hơn**. Hai đoạn văn, mỗi đoạn `margin: 20px 0`, thì khoảng cách giữa chúng là 20 pixel chứ không phải 40. Quy tắc này chỉ áp cho margin theo chiều dọc, và không xảy ra bên trong flex container hay grid container. Đây cũng là một lý do nữa để dùng `gap` thay cho `margin` khi xếp bố cục: `gap` không bao giờ gộp.

Cuối cùng là ba giá trị của `display` bạn cần phân biệt ngay. `block` chiếm trọn chiều rộng có sẵn và luôn xuống dòng — `<div>`, `<p>`, `<h1>` mặc định như vậy. `inline` chỉ chiếm đúng chiều rộng nội dung, nằm trong dòng chữ, và **không nhận `width`, `height`, hay margin dọc** — `<a>`, `<span>`, `<strong>` mặc định như vậy, và việc chúng phớt lờ `width` là nguồn của rất nhiều phút bối rối. `inline-block` là dạng lai: nằm trong dòng như `inline` nhưng nhận đủ kích thước như `block`.

## 5.4 Đơn vị: năm cái đủ dùng, và khi nào dùng cái nào

CSS có hơn hai chục đơn vị đo. Bạn cần năm.

**`px`** là đơn vị tuyệt đối, không đổi theo bất cứ thứ gì. Một điểm cần nói rõ: một CSS pixel không phải một điểm ảnh vật lý trên màn hình — trên màn hình mật độ cao, một CSS pixel có thể là hai hoặc ba điểm ảnh thật; trình duyệt lo phần quy đổi. Dùng `px` cho những thứ thật sự nên cố định: độ dày đường viền, bán kính bo góc nhỏ, độ mờ của bóng.

**`rem`** là bội số của cỡ chữ gốc, tức cỡ chữ của thẻ `<html>`. Mặc định trên mọi trình duyệt là 16px, nên `1rem = 16px`, `1.5rem = 24px`, `0.5rem = 8px`. Vì sao đây là đơn vị mặc định của bạn thay vì `px`? Vì người dùng có quyền đổi cỡ chữ mặc định trong cài đặt trình duyệt — người mắt kém đặt 20px hoặc 24px — và mọi kích thước tính bằng `rem` sẽ nở theo, trong khi kích thước tính bằng `px` đứng yên và làm chữ tràn khỏi hộp. Dùng `rem` cho cỡ chữ, padding, margin, khoảng cách, và cả breakpoint.

**`em`** là bội số của cỡ chữ của **chính phần tử đó**. Nó cộng dồn khi lồng nhau: một `<li>` đặt `font-size: 0.9em` nằm trong một `<li>` khác cũng `0.9em` sẽ ra `0.81em`, và ba cấp là `0.729em`. Tính chất cộng dồn ấy khiến `em` khó kiểm soát ở phạm vi rộng, nhưng lại rất hợp cho một trường hợp: khi bạn muốn một thứ **tỉ lệ theo chữ của chính nó**. Padding của một cái nút đặt bằng `em` sẽ tự lớn lên khi nút đó dùng cỡ chữ lớn.

**`%`** là phần trăm — nhưng phần trăm của cái gì thì tuỳ property, và đây là chỗ bẫy. `width: 50%` là 50% chiều rộng phần tử cha. `padding-top: 50%` cũng tính theo **chiều rộng** cha, không phải chiều cao (một mẹo cũ để giữ tỉ lệ khung ảnh dựa vào chính đặc điểm này). `height: 100%` chỉ có tác dụng khi phần tử cha có chiều cao xác định, nếu không nó bị bỏ qua lặng lẽ.

**`vh`, `vw`** là phần trăm chiều cao và chiều rộng của **viewport** — vùng nhìn thấy của cửa sổ trình duyệt. `100vh` là đúng một màn hình cao. Có một cái bẫy trên điện thoại: thanh địa chỉ của trình duyệt di động ẩn hiện khi cuộn, nên `100vh` hoặc bị cắt mất một khúc, hoặc gây một cú nhảy khó chịu. Cách sửa hiện đại là dùng `100dvh` — `dvh` là *dynamic viewport height*, tự cập nhật theo thanh địa chỉ.

**`ch`** là chiều rộng của ký tự `0` trong font đang dùng, và nó có đúng một công dụng nhưng rất đáng: giới hạn độ dài dòng chữ. Nghiên cứu về khả năng đọc cho khoảng 45 đến 75 ký tự một dòng là dễ đọc nhất; quá dài thì mắt lạc dòng khi xuống hàng. Viết `max-width: 65ch` cho khối văn bản là cách đặt giới hạn ấy trực tiếp bằng đúng đơn vị của vấn đề.

Còn một hàm đáng biết sớm vì nó thay thế được rất nhiều media query: `clamp(min, uu-tien, max)`.

```css
/* lostlink-school/prototype/style.css */
h1 {
  font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem);
}
```

Đọc là: cỡ chữ mong muốn là `1.2rem + 2.5vw` — tức co giãn theo chiều rộng màn hình — nhưng không bao giờ nhỏ hơn `1.75rem` và không bao giờ lớn hơn `3rem`. Trên điện thoại chữ ở mức sàn, trên laptop nó lớn dần, trên màn hình rất rộng nó dừng lại ở mức trần. Một dòng thay cho ba media query.

> **ĐÁNH ĐỔI.** Dùng `rem` khắp nơi cho bạn một trang tôn trọng cài đặt cỡ chữ của người dùng, và đó là yêu cầu của WCAG mức AA mà LostLink cam kết. Cái giá là bạn phải tính nhẩm: `padding: 0.75rem` không tự nhiên bằng `padding: 12px`. Cái giá thứ hai đáng cân nhắc hơn: nếu người dùng đặt cỡ chữ gốc thành 24px, mọi khoảng cách trong trang cũng nở theo một lần rưỡi, và một bố cục chật có thể vỡ. Với `px` thì không có rủi ro đó, đổi lại người mắt kém không phóng to được gì. Lựa chọn của cuốn sách này là `rem` cho mọi thứ liên quan tới chữ và khoảng cách, `px` cho viền và bóng — và luôn thử một lần với cỡ chữ trình duyệt đặt ở 20px trước khi coi một trang là xong.

## 5.5 Màu: từ hex tới oklch

Có bốn cách viết màu trong CSS, và chúng không chỉ khác nhau về cú pháp.

**Hex** là cách bạn gặp nhiều nhất: `#2563eb`. Sáu chữ số hệ mười sáu, chia làm ba cặp cho đỏ, lục, lam, mỗi cặp từ `00` tới `ff`. Thêm hai chữ số nữa là độ trong suốt: `#2563eb80` là màu đó ở khoảng 50% đục. Hex ngắn gọn, nhưng nhìn vào `#2563eb` bạn không đoán được nó là màu gì, và không biết phải sửa thế nào để nó sáng hơn một chút.

**`rgb()`** là cùng thông tin ấy viết bằng số thập phân: `rgb(37 99 235)`. Dễ đọc hơn chút, vẫn không giúp gì cho việc chỉnh màu.

**`hsl()`** đổi cách mô tả sang ba trục con người nghĩ được: **hue** — sắc màu, tính bằng độ trên vòng tròn màu; **saturation** — độ bão hoà; **lightness** — độ sáng. `hsl(221 83% 53%)` là cùng màu xanh trên. Bây giờ muốn màu nhạt hơn, chỉ cần nâng số cuối. Đây là bước tiến lớn về khả năng làm việc.

Nhưng `hsl` có một khiếm khuyết mà bạn sẽ đụng phải ngay khi làm bảng màu. Cùng một giá trị lightness không cho cảm giác sáng như nhau ở các hue khác nhau: `hsl(60 100% 50%)` — vàng — trông chói loà, còn `hsl(240 100% 50%)` — xanh dương — trông tối om, dù cả hai đều ghi 50%. Hậu quả cụ thể: bạn dựng một bộ màu cho nút, mỗi màu một hue, cùng lightness, và kết quả là nút vàng khiến chữ trắng trên nó không đọc nổi trong khi nút xanh thì ổn.

**`oklch()`** sinh ra để sửa đúng chỗ đó. Nó cũng có ba trục, nhưng được xây trên một mô hình mô tả cảm nhận thị giác của con người:

```css
/* lostlink-school/prototype/style.css */
.vi-du {
  color: oklch(0.55 0.22 264);
  /*          L    C    H
     L: do sang cam nhan duoc, tu 0 (den) toi 1 (trang)
     C: chroma — do ruc, 0 la xam, khoang 0.37 la ruc nhat hien thi duoc
     H: hue — sac mau tinh bang do, 0-360, giong hsl */
}
```

Giá trị `L` trong oklch là **độ sáng cảm nhận được**. Hai màu cùng `L` thì trông sáng ngang nhau, dù hue khác hẳn. Nghĩa là bạn dựng được một thang màu cho toàn hệ thống — `L` giảm dần từ 0.98 xuống 0.15 — và mọi màu ở cùng bậc đều có độ tương phản tương đương với nền, không cần thử từng cái một.

`oklch` còn hai lợi thế nữa. Nó mô tả được cả những màu nằm ngoài không gian màu cũ, nên trên màn hình hiện đại các màu rực hiện đúng thay vì bị kéo về màu nhạt hơn. Và khi chuyển dần từ màu này sang màu khác — trong một gradient hay một transition — đường chuyển của oklch đi qua những màu trung gian trông tự nhiên, trong khi `hsl` hay tạo ra một vệt xám bẩn ở giữa.

Cả bốn trình duyệt lớn đều hỗ trợ `oklch` từ năm 2023. Tailwind CSS 4 — thứ LostLink dùng — mô tả toàn bộ bảng màu mặc định của nó bằng `oklch`. Vì vậy sách này dùng `oklch` cho bảng màu ngay từ chương này, để khi tới Chương 25 bạn không phải học lại.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink School, bảng màu không nằm rải rác trong các file component mà tập trung ở một chỗ: `src/app/globals.css`, trong khối `@theme` của Tailwind 4 — đây chính là điểm khác lớn nhất giữa Tailwind 4 và các bản trước, khi cấu hình chuyển từ file JavaScript sang chính CSS (xem bảng stack ở `_meta/PROJECT_BRIEF.md`, mục 2). Mỗi màu được khai báo bằng `oklch`, và mỗi token màu có hai giá trị: một cho light mode, một cho dark mode. Chương 15 sẽ dựng toàn bộ design token của dự án, và Chương 25 nối chúng vào Tailwind. Cái bạn viết bằng tay ở chương này là đúng cơ chế nằm dưới, chỉ khác vỏ.

## 5.6 Custom property: biến thật, chạy lúc trang đang chạy

Giả sử bạn dùng màu xanh chủ đạo ở hai mươi chỗ trong file CSS. Sếp đổi ý, muốn xanh đậm hơn. Bạn tìm và thay hai mươi chỗ, sót một chỗ, và ba tuần sau có người phát hiện một cái nút màu lệch.

**Custom property** — còn gọi là CSS variable — giải quyết việc đó. Khai báo bằng hai dấu gạch ngang, dùng bằng hàm `var()`:

```css
/* lostlink-school/prototype/style.css */
:root {
  --mau-chinh: oklch(0.55 0.22 264);
  --mau-chinh-dam: oklch(0.45 0.2 264);
  --mau-nen: oklch(0.99 0.005 264);
  --mau-chu: oklch(0.22 0.03 264);
  --khoang-cach: 1rem;
  --bo-goc: 0.75rem;
}

.nut-chinh {
  background: var(--mau-chinh);
  color: white;
  padding: var(--khoang-cach);
  border-radius: var(--bo-goc);
}

.nut-chinh:hover {
  background: var(--mau-chinh-dam);
}
```

`:root` là selector khớp thẻ `<html>`, tức phần tử ngoài cùng. Khai báo biến ở đó nghĩa là mọi phần tử trong trang đều thấy được.

Chữ "thật" trong tiêu đề mục này có ý nghĩa cụ thể, và nó phân biệt custom property với biến của Sass hay Less — những công cụ ra đời trước. Biến của Sass tồn tại **lúc build**: một chương trình đọc file của bạn, thay mọi biến bằng giá trị của chúng, rồi xuất ra CSS thường. Trình duyệt không bao giờ biết có biến nào cả, và bạn không đổi được giá trị sau khi trang đã tải.

Custom property thì sống trong trình duyệt suốt thời gian trang chạy. Ba hệ quả, và cả ba đều dùng được ngay.

Thứ nhất, chúng **kế thừa** như mọi property khác. Khai báo lại một biến trong một selector con là đổi giá trị của nó cho toàn bộ nhánh đó:

```css
/* lostlink-school/prototype/style.css */
.the-card {
  --khoang-cach: 1.5rem;   /* chi trong .the-card va con chau cua no */
  padding: var(--khoang-cach);
}
```

Thứ hai, chúng đổi được bằng media query, và đây là toàn bộ bí quyết của dark mode ở mục 5.12.

Thứ ba, chúng đọc và ghi được bằng JavaScript lúc trang đang chạy, nên một nút "đổi màu chủ đạo" chỉ cần một dòng code chứ không phải tải lại bộ CSS khác.

Hàm `var()` nhận tham số thứ hai làm giá trị dự phòng: `var(--mau-vien, #ccc)` nghĩa là "dùng `--mau-vien`, nếu chưa được khai báo thì dùng `#ccc`". Thói quen tốt khi viết component dùng lại nhiều nơi.

> **DỪNG LẠI VÀ THỬ.** Năm phút. Thêm khối `:root` ở trên vào đầu `style.css`, rồi mở trang trong Chrome, nhấn `F12`, chọn thẻ `<html>` trong tab *Elements*. Ở khung *Styles*, tìm dòng `--mau-chinh` và bấm vào ô màu bên cạnh, kéo chọn màu khác. Toàn bộ trang đổi màu ngay lập tức, không cần lưu file, không cần tải lại. Bạn vừa chứng kiến sự khác nhau giữa biến chạy lúc trang chạy và biến chỉ tồn tại lúc build.

## 5.7 Flexbox: sắp theo một chiều

Trước năm 2015, xếp ba cái hộp nằm ngang cạnh nhau và cao bằng nhau là một bài toán khó thật sự, giải bằng `float` kèm một loạt mẹo. **Flexbox** biến nó thành ba dòng.

Ý tưởng: bạn khai báo một phần tử là **flex container** bằng `display: flex`, và mọi con trực tiếp của nó thành **flex item**, tự xếp theo một chiều — hoặc hàng ngang, hoặc cột dọc.

```css
/* lostlink-school/prototype/style.css */
.thanh-dieu-huong {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
```

Khái niệm nền tảng phải nắm trước mọi thứ khác là **hai trục**. **Main axis** — trục chính — là chiều các item xếp theo, do `flex-direction` quyết định. **Cross axis** — trục ngang vuông góc — là chiều còn lại. Với `flex-direction: row`, trục chính nằm ngang và trục ngang chạy dọc; với `column` thì ngược lại hoàn toàn.

Điều này quan trọng vì `justify-content` luôn làm việc trên **trục chính**, còn `align-items` luôn làm việc trên **trục ngang**. Người mới thường nhớ máy móc "justify là ngang, align là dọc" và rồi bối rối khi đổi sang `flex-direction: column` thì hai cái đảo vai. Nhớ theo trục thì không bao giờ sai.

Năm property đặt trên container:

`flex-direction` nhận `row` (mặc định, trái sang phải), `column` (trên xuống dưới), và hai biến thể ngược `row-reverse`, `column-reverse`.

`justify-content` phân bố item dọc trục chính: `flex-start` dồn về đầu, `center` giữa, `flex-end` cuối, `space-between` đẩy hai item ngoài cùng ra sát mép và chia đều khoảng trống ở giữa, `space-around` và `space-evenly` là hai biến thể chia khoảng khác.

`align-items` căn item trên trục ngang: `stretch` (mặc định — mọi item cao bằng item cao nhất), `center`, `flex-start`, `flex-end`, và `baseline` căn theo đường chân chữ.

`gap` đặt khoảng cách giữa các item. Trước khi có `gap`, người ta dùng `margin` cho từng item rồi phải xoá margin của item cuối bằng một selector riêng. `gap` xoá hẳn cả lớp vấn đề đó — dùng nó, đừng dùng margin.

`flex-wrap` mặc định là `nowrap`, nghĩa là mọi item cố chen vào một hàng dù phải co lại tới mức chữ vỡ. Đặt `wrap` cho phép xuống hàng khi hết chỗ, và với gần như mọi bố cục responsive bạn muốn `wrap`.

Trên từng item, property đáng nhớ nhất là `flex`, viết tắt của ba thứ:

```css
/* lostlink-school/prototype/style.css */
.item-co-gian { flex: 1; }        /* = flex: 1 1 0%   — chia deu phan trong */
.item-co-dinh { flex: 0 0 12rem; } /* khong gian, khong co, rong dung 12rem */
.item-tu-nhien { flex: 0 1 auto; } /* mac dinh: khong gian, co duoc, rong theo noi dung */
```

Ba số lần lượt là `flex-grow` (được phép nở ra chiếm chỗ trống hay không, và theo tỉ lệ nào), `flex-shrink` (được phép co lại khi thiếu chỗ hay không), và `flex-basis` (kích thước xuất phát trước khi nở hay co).

Có một cái bẫy nổi tiếng đáng biết trước khi bạn mất một buổi vì nó. Mặc định, một flex item không co nhỏ hơn nội dung của chính nó — quy tắc `min-width: auto`. Nếu bên trong item có một chuỗi dài không dấu cách, ví dụ một địa chỉ URL, item đó sẽ đẩy toàn bộ bố cục tràn ra ngoài màn hình và bạn thấy thanh cuộn ngang xuất hiện trên điện thoại. Cách sửa:

```css
/* lostlink-school/prototype/style.css */
.item-co-chu-dai {
  min-width: 0;
  overflow-wrap: break-word;
}
```

Khi nào dùng Flexbox? Khi bạn xếp mọi thứ theo **một chiều** và muốn kích thước từng phần tử được quyết định bởi nội dung của nó: thanh điều hướng, một hàng nút, một dòng có ảnh đại diện bên trái và chữ bên phải, một thẻ có phần thân co giãn và phần chân dính đáy.

## 5.8 Grid: sắp theo hai chiều

Flexbox xếp theo một chiều; muốn có hàng **và** cột thẳng hàng nhau đồng thời, bạn cần **CSS Grid**.

```css
/* lostlink-school/prototype/style.css */
.luoi-the {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1.25rem;
}
```

Ba dòng này là công thức bạn sẽ dùng đi dùng lại, và nó đáng được mổ ra từng phần.

`1fr` là một đơn vị chỉ Grid mới có: **fraction** — một phần của khoảng trống còn lại. `grid-template-columns: 1fr 2fr` tạo hai cột, cột sau rộng gấp đôi cột trước, và chúng cùng nhau chiếm trọn chiều ngang. Khác `%` ở chỗ `fr` tự trừ đi phần `gap` đã chiếm, nên không bao giờ tràn.

`repeat(3, 1fr)` là cách viết gọn của `1fr 1fr 1fr`.

`minmax(16rem, 1fr)` nói mỗi cột rộng tối thiểu 16rem, tối đa là một phần chia đều.

`auto-fit` thay cho con số lặp lại: "hãy tạo bao nhiêu cột vừa được". Ghép cả ba lại, dòng trên có nghĩa là *xếp các thẻ thành cột rộng ít nhất 16rem, nhét được bao nhiêu cột thì nhét, và chia đều chỗ thừa cho chúng*. Trên điện thoại rộng 360 pixel, kết quả là một cột. Trên tablet, hai cột. Trên laptop, bốn hoặc năm. Không có media query nào cả — bố cục tự thích ứng vì bạn đã mô tả **ý định** thay vì mô tả từng trường hợp.

Cách thứ hai để dùng Grid rõ ràng hơn nhiều với bố cục toàn trang: đặt tên cho các vùng.

```css
/* lostlink-school/prototype/style.css */
.bo-cuc-trang {
  display: grid;
  grid-template-areas:
    "dau     dau"
    "chinh   ben"
    "chan    chan";
  grid-template-columns: 1fr 18rem;
  grid-template-rows: auto 1fr auto;
  gap: 1.5rem;
  min-height: 100dvh;
}

.bo-cuc-trang > header { grid-area: dau; }
.bo-cuc-trang > main   { grid-area: chinh; }
.bo-cuc-trang > aside  { grid-area: ben; }
.bo-cuc-trang > footer { grid-area: chan; }
```

Khối `grid-template-areas` là một bức tranh bằng chữ của chính bố cục, và ai đọc file CSS này cũng hiểu ngay trang trông ra sao. Một tên xuất hiện ở hai ô liền nhau nghĩa là vùng đó trải qua cả hai ô. Muốn đổi bố cục trên màn hình nhỏ, bạn chỉ cần vẽ lại bức tranh ấy trong một media query — không phải đổi một dòng HTML nào.

Đặt một phần tử trải nhiều cột bằng `grid-column`:

```css
/* lostlink-school/prototype/style.css */
.the-noi-bat  { grid-column: span 2; }      /* chiem 2 cot */
.the-toan-hang { grid-column: 1 / -1; }     /* tu duong ke dau toi duong ke cuoi */
```

Cú pháp `1 / -1` đọc là "từ đường kẻ thứ nhất tới đường kẻ cuối cùng", và nó là cách gọn nhất để bắt một phần tử chiếm trọn chiều ngang bất kể lưới có mấy cột.

Vậy chọn Flexbox hay Grid? Câu hỏi phân biệt nhanh nhất: **ai quyết định kích thước?** Nếu kích thước do nội dung quyết định và bạn chỉ muốn xếp chúng cạnh nhau, dùng Flexbox. Nếu bạn muốn áp một khung có sẵn lên nội dung — các thẻ phải thẳng hàng cả ngang lẫn dọc dù nội dung dài ngắn khác nhau — dùng Grid. Trong thực tế bạn dùng cả hai trong cùng một trang, và thường là Grid cho bố cục lớn, Flexbox cho từng thành phần nhỏ bên trong.

## 5.9 Position: năm giá trị, và cái bẫy stacking context

`position` quyết định một phần tử được đặt ở đâu, và nó có năm giá trị.

**`static`** là mặc định: phần tử nằm đúng chỗ dòng chảy tự nhiên đưa nó tới. Các property `top`, `left`, `right`, `bottom` và `z-index` **không có tác dụng** với `position: static`, và đó là nguyên nhân của không ít phút bối rối.

**`relative`** giữ phần tử ở nguyên chỗ cũ trong dòng chảy — các phần tử khác vẫn chừa chỗ cho nó như cũ — nhưng dịch nó đi so với vị trí đó bằng `top`/`left`. Công dụng thường gặp hơn nhiều: làm **mốc neo** cho một phần tử con dùng `absolute`.

**`absolute`** đưa phần tử ra khỏi dòng chảy hoàn toàn; các phần tử khác không còn chừa chỗ, coi như nó không tồn tại. Vị trí của nó tính theo tổ tiên gần nhất có `position` khác `static`. Nếu không có tổ tiên nào như vậy, nó neo vào cả tài liệu — và đó là lý do một cái huy hiệu bạn định đặt ở góc thẻ lại bay lên góc trên bên trái của cả trang. Cặp `relative` ở cha và `absolute` ở con là mẫu bạn sẽ viết hàng trăm lần:

```css
/* lostlink-school/prototype/style.css */
.the-card { position: relative; }

.the-card .huy-hieu {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
}
```

**`fixed`** neo vào viewport, không cuộn theo trang. Dùng cho thanh điều hướng luôn hiện, nút quay lên đầu trang, lớp phủ của hộp thoại.

**`sticky`** là dạng lai: phần tử hành xử như `relative` cho tới khi cuộn tới ngưỡng bạn đặt, rồi dính lại như `fixed`. Nó cần hai thứ mới hoạt động, và thiếu một trong hai là nó im lặng không làm gì: phải có ít nhất một trong `top`/`bottom`/`left`/`right` với giá trị cụ thể, và phần tử cha **không được** có `overflow: hidden` hay `overflow: auto`.

```css
/* lostlink-school/prototype/style.css */
.thanh-loc {
  position: sticky;
  top: 0;
  background: var(--mau-nen);
  z-index: 10;
}
```

Bây giờ tới cái bẫy, và đây là thứ khiến người có kinh nghiệm cũng mất thời gian.

Khi hai phần tử chồng lên nhau, `z-index` quyết định cái nào ở trên. Số lớn hơn nằm trên. Nghe đơn giản, cho tới lúc bạn đặt `z-index: 9999` cho hộp thoại của mình mà nó vẫn bị một thanh menu `z-index: 10` che mất.

Nguyên nhân là **stacking context** — ngữ cảnh xếp lớp. Trang không phải một chồng phẳng duy nhất mà là nhiều chồng lồng nhau. Bên trong một stacking context, các phần tử con so `z-index` với nhau; nhưng cả cái context ấy, khi so với thế giới bên ngoài, được coi như **một phần tử duy nhất** với `z-index` của chính nó. Một thẻ bài `z-index: 9999` nằm trong một cỗ bài `z-index: 1` thì cả cỗ bài đó vẫn nằm dưới cỗ bài `z-index: 2`, dù thẻ bài kia mang số lớn tới đâu.

Danh sách những thứ tạo ra một stacking context mới dài hơn người ta tưởng, và phần lớn không hiển nhiên chút nào:

```text
tao stacking context moi khi phan tu co:
  - position khac static VA z-index khac auto
  - position: fixed hoac position: sticky   (luon luon, khong can z-index)
  - opacity nho hon 1
  - transform, filter, backdrop-filter, perspective khac none
  - will-change tro toi mot property thuoc nhom tren
  - isolation: isolate
  - la con truc tiep cua mot flex/grid container VA co z-index khac auto
```

*Ba dòng giữa là nguồn của phần lớn sự cố: chỉ cần một `opacity: 0.99` hay một `transform` dùng cho hiệu ứng hover ở đâu đó phía trên, `z-index` của con bị nhốt lại.*

Cách gỡ trong thực tế gồm ba bước, theo thứ tự. Một, mở *Inspect*, chọn phần tử bị che, rồi lần ngược lên từng tổ tiên tìm cái đầu tiên có `transform`, `opacity`, `filter`, hoặc `position: fixed` — đó là kẻ nhốt bạn. Hai, nếu tổ tiên ấy sửa được, nâng `z-index` của **chính nó** thay vì của phần tử con. Ba, nếu không sửa được, đưa phần tử ra khỏi cây đó hẳn — trong HTML thuần nghĩa là chuyển nó lên làm con trực tiếp của `<body>`; trong React đây chính là công dụng của portal, thứ bạn sẽ gặp lại ở Chương 26 khi dựng component Dialog.

Một lời khuyên về thang `z-index`: đừng dùng những con số ngẫu nhiên như 9999. Đặt ra một thang cố định ngay từ đầu và ghi vào custom property — chẳng hạn 10 cho thanh dính, 20 cho menu thả xuống, 30 cho lớp phủ, 40 cho hộp thoại, 50 cho thông báo — rồi tuân theo nó. Một dự án có thang rõ ràng thì việc gỡ lớp chồng chỉ mất vài phút.

## 5.10 Responsive: viết cho màn hình nhỏ trước

Học sinh mở LostLink chủ yếu bằng điện thoại. Vì vậy điện thoại không phải "trường hợp cần xử lý thêm", mà là trường hợp mặc định.

**Mobile-first** nghĩa là CSS bạn viết ngoài mọi media query dành cho màn hình hẹp nhất, rồi bạn *thêm vào* cho màn hình rộng hơn bằng các query `min-width`.

```css
/* lostlink-school/prototype/style.css */

/* mac dinh: dien thoai */
.luoi-the {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

/* tablet tro len */
@media (min-width: 48rem) {
  .luoi-the {
    grid-template-columns: repeat(2, 1fr);
    gap: 1.25rem;
  }
}

/* laptop tro len */
@media (min-width: 64rem) {
  .luoi-the {
    grid-template-columns: repeat(3, 1fr);
    gap: 1.5rem;
  }
}
```

Vì sao đi từ nhỏ lên lớn chứ không ngược lại? Ba lý do đều thực tế. Bố cục một cột đơn giản hơn, nên bắt đầu từ đó thì mỗi bước sau chỉ là thêm vào, không phải gỡ ra. Điện thoại thường là thiết bị yếu hơn và mạng chậm hơn, nên nó nhận bộ rule ngắn nhất. Và một trang chưa kịp áp media query nào — vì CSS đang tải dở — vẫn dùng được ở dạng một cột, trong khi chiều ngược lại cho ra một bố cục ba cột bị nén trên màn hình 360 pixel.

Về breakpoint, không có bộ số nào là chân lý. Đây là quy ước tuỳ ý, và bộ dưới đây bám theo Tailwind để bạn không phải học lại ở Chương 25: `40rem` (640px) cho điện thoại lớn, `48rem` (768px) cho tablet, `64rem` (1024px) cho laptop, `80rem` (1280px) cho màn hình rộng. Dùng `rem` thay `px` cho breakpoint để chúng cũng tôn trọng cài đặt cỡ chữ của người dùng.

Media query đọc được nhiều thứ hơn chiều rộng, và ba cái sau đáng biết: `@media (prefers-color-scheme: dark)` cho dark mode, `@media (prefers-reduced-motion: reduce)` cho người muốn ít chuyển động, và `@media print` cho bản in — trang in QR code ở Chương 35 sẽ dùng tới.

Bây giờ tới một thứ mới hơn và giải quyết đúng một hạn chế cố hữu của media query. Media query chỉ biết **cửa sổ trình duyệt** rộng bao nhiêu. Nhưng một component không quan tâm cửa sổ rộng bao nhiêu; nó quan tâm **chỗ dành cho chính nó** rộng bao nhiêu. Cùng một thẻ item, đặt trong cột chính thì rộng 40rem, đặt trong thanh bên thì rộng 16rem — cửa sổ vẫn thế, mà thẻ cần bố cục khác hẳn.

**Container query** trả lời đúng câu hỏi đó:

```css
/* lostlink-school/prototype/style.css */
.luoi-the {
  container-type: inline-size;
  container-name: khu-the;
}

@container khu-the (min-width: 30rem) {
  .the-card {
    display: grid;
    grid-template-columns: 8rem 1fr;
    gap: 1rem;
  }
}
```

`container-type: inline-size` khai báo phần tử này là một container mà con cháu của nó đo được chiều rộng. Khối `@container` áp rule khi container ấy rộng ít nhất 30rem — bất kể cửa sổ rộng bao nhiêu. Kết quả là `.the-card` tự đổi từ bố cục dọc sang bố cục ảnh-bên-trái tuỳ chỗ nó được đặt, và bạn viết component một lần, dùng ở mọi nơi.

Container query được hỗ trợ ở mọi trình duyệt lớn từ 2023. Với những component dùng lại ở nhiều vị trí, nó là công cụ đúng; media query vẫn là công cụ đúng cho bố cục toàn trang.

> **ĐÁNH ĐỔI.** Container query cho bạn component thật sự độc lập với ngữ cảnh, và đó là điều media query không bao giờ làm được. Cái giá gồm hai phần. Thứ nhất, một phần tử có `container-type: inline-size` bị cắt đứt một số cơ chế tính kích thước từ nội dung, nên trong vài trường hợp bố cục bên trong hành xử khác dự kiến — đặt `container-type` lên phần tử bọc ngoài, đừng đặt lên chính component. Thứ hai, bạn không thể dùng container query để đổi bố cục của **chính** phần tử đang là container, chỉ đổi được con cháu của nó; muốn vậy phải thêm một lớp bọc, tức thêm một tầng DOM. Với bố cục toàn trang, media query đơn giản hơn và vẫn là lựa chọn đúng.

## 5.11 Transition, animation, và vì sao chỉ nên động `transform` với `opacity`

Chuyển động trong giao diện không phải để trang trí. Nó có một công dụng cụ thể: cho người dùng thấy **mối liên hệ giữa hai trạng thái**. Một hộp thoại hiện ra đột ngột buộc mắt phải tìm lại xem chuyện gì vừa xảy ra; cũng hộp thoại ấy trượt lên trong 200 mili giây thì mắt bám theo được và hiểu ngay nó từ đâu tới.

**`transition`** là cách rẻ nhất: bảo trình duyệt rằng khi một property đổi giá trị, đừng đổi ngay mà chuyển dần.

```css
/* lostlink-school/prototype/style.css */
.the-card {
  transform: translateY(0);
  box-shadow: 0 1px 2px oklch(0.2 0.02 264 / 0.08);
  transition: transform 180ms ease-out, box-shadow 180ms ease-out;
}

.the-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px oklch(0.2 0.02 264 / 0.16);
}
```

Cú pháp `transition` gồm bốn phần theo thứ tự: property nào, kéo dài bao lâu, đường cong tốc độ nào, và chờ bao lâu trước khi bắt đầu. Về thời lượng, dải 150 đến 300 mili giây là chỗ phần lớn chuyển động giao diện nên nằm; dưới 100ms mắt gần như không kịp thấy, trên 400ms bắt đầu cho cảm giác chậm chạp. Về đường cong, `ease-out` nhanh lúc đầu chậm lúc cuối, hợp với thứ đang xuất hiện; `ease-in` ngược lại, hợp với thứ đang biến mất.

Đáng chú ý ở khối trên: `transition` được viết cho từng property cụ thể chứ không phải `transition: all`. Dùng `all` khiến trình duyệt phải theo dõi mọi property và làm chuyển động những thứ bạn không định, ví dụ chiều cao khi nội dung thay đổi.

**`transform`** dịch chuyển, xoay, phóng to một phần tử mà không đụng tới bố cục:

```css
/* lostlink-school/prototype/style.css */
.vi-du-transform {
  transform: translateY(-4px);          /* dich len 4px */
  transform: scale(1.03);               /* phong to 3% */
  transform: rotate(2deg);              /* xoay 2 do */
  transform: translateY(-4px) scale(1.02);  /* ket hop, ap tu phai sang trai */
}
```

Bây giờ tới phần quan trọng nhất của mục này, và cũng là thứ phân biệt một giao diện mượt với một giao diện giật trên điện thoại tầm trung.

Để vẽ một khung hình, trình duyệt đi qua ba bước. **Layout** tính vị trí và kích thước của mọi phần tử. **Paint** tô màu, chữ, viền, bóng lên các lớp. **Composite** ghép các lớp lại thành hình cuối rồi đưa ra màn hình. Bước đầu tốn nhất, bước cuối rẻ nhất và chạy được trên GPU.

Vấn đề: mỗi property khi đổi giá trị lại kích hoạt một điểm khác nhau trong dây chuyền đó.

```text
  property doi          layout   paint   composite    chi phi
  ------------------------------------------------------------
  width, height, top,     x        x         x        cao nhat
  left, margin, padding
  color, background,      -        x         x        trung binh
  box-shadow, border
  transform, opacity      -        -         x        thap nhat
```

*Chỉ `transform` và `opacity` bỏ qua được cả layout lẫn paint. Đó là lý do duy nhất và đủ để chọn chúng khi làm chuyển động.*

Màn hình cần 60 khung hình mỗi giây, tức mỗi khung có khoảng 16 mili giây để xong việc. Làm chuyển động `width` nghĩa là bắt trình duyệt tính lại bố cục của **cả trang** sáu mươi lần một giây — vì đổi chiều rộng một phần tử có thể đẩy mọi thứ xung quanh nó. Trên laptop của bạn nó vẫn trôi. Trên điện thoại Android tầm trung mà học sinh dùng, nó giật thấy rõ.

Vì vậy quy tắc thực hành: **muốn dịch chuyển thì dùng `transform: translate()`, đừng dùng `top`/`left`; muốn phóng to thì `transform: scale()`, đừng đổi `width`/`height`; muốn ẩn hiện thì `opacity`, đừng đổi `display`**. Riêng `box-shadow` là ngoại lệ được chấp nhận rộng rãi — nó chỉ tốn ở bước paint, và hiệu ứng nâng thẻ khi hover gần như luôn cần nó.

**`@keyframes`** dành cho chuyển động phức tạp hơn hai trạng thái:

```css
/* lostlink-school/prototype/style.css */
@keyframes hien-len {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.the-card {
  animation: hien-len 240ms ease-out both;
}
```

Từ khoá `both` ở cuối nghĩa là giữ trạng thái `from` trước khi chạy và trạng thái `to` sau khi xong — thiếu nó, phần tử nháy về trạng thái gốc ngay khi animation kết thúc.

Còn một việc bắt buộc phải làm, và nó không phải tuỳ chọn.

Với một số người, chuyển động trên màn hình gây chóng mặt, buồn nôn, hoặc kích hoạt cơn đau nửa đầu — tình trạng gọi chung là rối loạn tiền đình. Với người rối loạn tiền đình, một trang đầy hiệu ứng trượt và phóng to không phải là "hơi khó chịu", mà là không dùng được. Vì vậy mọi hệ điều hành đều có một công tắc "giảm chuyển động" trong phần cài đặt trợ năng, và trình duyệt chuyển công tắc đó tới CSS.

```css
/* lostlink-school/prototype/style.css */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Khối này nên có mặt trong mọi dự án, và đây là một trong hai chỗ hiếm hoi mà `!important` đúng chỗ — ý định "luôn thắng" ở đây là chủ ý. Chọn `0.01ms` thay vì `0s` vì một số hiệu ứng dựa vào sự kiện báo animation kết thúc; đặt về 0 tuyệt đối có thể khiến sự kiện đó không bao giờ bắn ra.

Cách kiểm tra trên Windows 11: mở *Settings*, vào *Accessibility*, chọn *Visual effects*, tắt *Animation effects*. Tải lại trang — mọi chuyển động phải biến mất trong khi trang vẫn dùng được bình thường.

> **CHẾ ĐỘ HỎNG.** Hiệu ứng hover của bạn chạy mượt trên laptop nhưng giật trên điện thoại. Dấu hiệu: chuyển động nhảy từng nấc thay vì trôi, và cuộn trang trong lúc đó thì càng tệ. Kiểm tra theo thứ tự. Một, mở *Inspect*, tab *Performance*, bật *Screenshots*, ghi lại vài giây trong lúc hover — nếu thấy các thanh màu tím dày (Layout) hay xanh lá (Paint), bạn đang làm chuyển động property sai. Hai, tìm trong CSS mọi `transition` đặt trên `width`, `height`, `top`, `left`, `margin`, `padding` và thay bằng `transform`. Ba, kiểm tra có `transition: all` ở đâu không, đổi thành danh sách property cụ thể. Bốn, nếu vẫn giật, đếm số phần tử đang chuyển động cùng lúc — hơn vài chục thứ động đồng thời thì thiết bị yếu không theo kịp dù property có rẻ tới đâu.

## 5.12 Dark mode bằng custom property

Với custom property đã có ở mục 5.6, dark mode gọn tới mức đáng ngạc nhiên. Nguyên tắc: **không màu nào được viết thẳng vào rule**; mọi màu đều đi qua một biến, và dark mode chỉ đổi giá trị của các biến ấy.

```css
/* lostlink-school/prototype/style.css */
:root {
  color-scheme: light dark;

  --mau-nen:        oklch(0.99 0.004 264);
  --mau-nen-the:    oklch(1 0 0);
  --mau-chu:        oklch(0.22 0.03 264);
  --mau-chu-nhat:   oklch(0.52 0.02 264);
  --mau-vien:       oklch(0.9 0.008 264);
  --mau-chinh:      oklch(0.55 0.22 264);
  --mau-chinh-dam:  oklch(0.47 0.2 264);
  --mau-chu-tren-chinh: oklch(0.99 0 0);
  --bong-the:       0 1px 2px oklch(0.2 0.02 264 / 0.08);
  --bong-the-hover: 0 8px 24px oklch(0.2 0.02 264 / 0.16);
}

@media (prefers-color-scheme: dark) {
  :root {
    --mau-nen:        oklch(0.17 0.02 264);
    --mau-nen-the:    oklch(0.22 0.02 264);
    --mau-chu:        oklch(0.95 0.01 264);
    --mau-chu-nhat:   oklch(0.72 0.02 264);
    --mau-vien:       oklch(0.32 0.02 264);
    --mau-chinh:      oklch(0.7 0.17 264);
    --mau-chinh-dam:  oklch(0.78 0.15 264);
    --mau-chu-tren-chinh: oklch(0.18 0.03 264);
    --bong-the:       0 1px 2px oklch(0 0 0 / 0.4);
    --bong-the-hover: 0 8px 24px oklch(0 0 0 / 0.55);
  }
}
```

Toàn bộ phần còn lại của file CSS không cần biết dark mode tồn tại — nó chỉ dùng `var(--mau-nen)` và các biến khác.

Bốn chi tiết đáng nói. Dòng `color-scheme: light dark` báo cho trình duyệt biết trang hỗ trợ cả hai chế độ, để nó tự đổi màu những thứ do nó vẽ mà CSS của bạn không với tới: thanh cuộn, ô nhập mặc định, lịch chọn ngày. Thiếu dòng này bạn sẽ có một trang nền tối với thanh cuộn trắng chói.

Trong dark mode, `--mau-chinh` được đặt **sáng hơn** chứ không tối hơn. Một màu xanh đậm đọc tốt trên nền trắng sẽ chìm nghỉm trên nền đen; nguyên tắc chung là nghịch đảo trục `L` chứ không giữ nguyên màu.

Bóng đổ trong dark mode gần như vô dụng nếu chỉ làm đen hơn, vì nền đã tối. Cách thường dùng là tăng độ đục của bóng và đồng thời làm nền thẻ **sáng hơn** nền trang — `--mau-nen-the` là `0.22` trong khi `--mau-nen` là `0.17` — để thẻ nổi lên bằng chênh lệch độ sáng thay vì bằng bóng.

Và điểm cuối, `prefers-color-scheme` đọc cài đặt của hệ điều hành, nên trang tự theo chế độ người dùng đã chọn cho cả máy. Muốn thêm một nút cho người dùng tự bật tắt trong trang, cách làm là thêm một selector nữa dùng thuộc tính trên thẻ `<html>` — chẳng hạn `[data-theme="dark"] { ... }` với cùng bộ biến — rồi dùng JavaScript đặt thuộc tính đó. Chương 28 sẽ dựng đầy đủ phần này cho LostLink, gồm cả việc nhớ lựa chọn của người dùng.

> **GÕ GÌ, GÕ Ở ĐÂU.** Thử dark mode không cần đổi cài đặt cả máy. Mở trang trong Chrome, nhấn `F12`, rồi nhấn `Ctrl+Shift+P` để mở ô lệnh của DevTools. Gõ `rendering`, chọn *Show Rendering*. Trong khung vừa hiện ra, kéo xuống tìm mục *Emulate CSS media feature prefers-color-scheme* và chọn `dark`. Trang đổi ngay. Cũng trong khung đó có *Emulate CSS media feature prefers-reduced-motion* để kiểm phần chuyển động ở mục 5.11 — hai công tắc này bạn sẽ dùng thường xuyên.

## 5.13 Ghép lại: trang báo mất đồ có card và hover

Đến lúc đắp toàn bộ những thứ trên lên trang của Chương 4. Trước hết, thêm một khối HTML nhỏ vào `<main>` để có card mà style — một danh sách đồ đang được giữ tại phòng giám thị, đặt ngay trước thẻ `<section>` cũ:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<section class="khu-the" aria-labelledby="tieu-de-dang-giu">
  <h2 id="tieu-de-dang-giu">Dang giu tai phong giam thi</h2>

  <ul class="luoi-the">
    <li class="the-card">
      <span class="huy-hieu">Da ghep noi</span>
      <h3 class="the-card__ten">Ao khoac gio mau xanh navy</h3>
      <p class="the-card__mo-ta">
        Co theu chu D o tui nguc trai, khoa keo bi ket mot doan.
      </p>
      <p class="the-card__meta">
        Nha xe khu B ·
        <time datetime="2026-03-22">22/03</time>
      </p>
      <a class="the-card__link" href="item-1.html">Xem chi tiet</a>
    </li>

    <li class="the-card">
      <span class="huy-hieu huy-hieu--cho">Cho chu nhan</span>
      <h3 class="the-card__ten">May tinh Casio fx-580VN X</h3>
      <p class="the-card__mo-ta">
        Mat sau dan sticker hinh meo, goc phai duoi bi xuoc.
      </p>
      <p class="the-card__meta">
        Thu vien tang 2 ·
        <time datetime="2026-03-25">25/03</time>
      </p>
      <a class="the-card__link" href="item-2.html">Xem chi tiet</a>
    </li>

    <li class="the-card">
      <span class="huy-hieu huy-hieu--cho">Cho chu nhan</span>
      <h3 class="the-card__ten">Chum chia khoa 3 chiec</h3>
      <p class="the-card__mo-ta">
        Moc khoa hinh ngoi sao, mot chia mau dong, hai chia mau bac.
      </p>
      <p class="the-card__meta">
        San truong ·
        <time datetime="2026-03-26">26/03</time>
      </p>
      <a class="the-card__link" href="item-3.html">Xem chi tiet</a>
    </li>
  </ul>
</section>
```

Tên class ở đây theo một quy ước đặt tên tên là **BEM (Block Element Modifier)**: `the-card` là khối, `the-card__ten` là một thành phần bên trong khối, `huy-hieu--cho` là một biến thể của khối. Hai gạch dưới cho thành phần, hai gạch ngang cho biến thể. Quy ước này tuỳ ý, không phải luật của CSS, nhưng nó giữ specificity phẳng — mọi selector đều là một class duy nhất — và tránh trùng tên giữa các component.

Bây giờ là toàn bộ file CSS.

```css
/* lostlink-school/prototype/style.css */

/* ---------- 1. Reset toi thieu ---------- */
*,
*::before,
*::after {
  box-sizing: border-box;
}

body,
h1, h2, h3, p, ul, figure {
  margin: 0;
}

ul {
  padding: 0;
  list-style: none;
}

img {
  max-width: 100%;
  display: block;
}

/* ---------- 2. Token ---------- */
:root {
  color-scheme: light dark;

  --mau-nen:        oklch(0.99 0.004 264);
  --mau-nen-the:    oklch(1 0 0);
  --mau-nen-nhe:    oklch(0.96 0.008 264);
  --mau-chu:        oklch(0.22 0.03 264);
  --mau-chu-nhat:   oklch(0.52 0.02 264);
  --mau-vien:       oklch(0.9 0.008 264);
  --mau-chinh:      oklch(0.55 0.22 264);
  --mau-chinh-dam:  oklch(0.47 0.2 264);
  --mau-chu-tren-chinh: oklch(0.99 0 0);
  --bong-the:       0 1px 2px oklch(0.2 0.02 264 / 0.08);
  --bong-the-hover: 0 8px 24px oklch(0.2 0.02 264 / 0.16);

  --khoang-1: 0.5rem;
  --khoang-2: 1rem;
  --khoang-3: 1.5rem;
  --khoang-4: 2.5rem;
  --bo-goc:   0.75rem;
  --rong-toi-da: 72rem;

  --chu: system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

@media (prefers-color-scheme: dark) {
  :root {
    --mau-nen:        oklch(0.17 0.02 264);
    --mau-nen-the:    oklch(0.22 0.02 264);
    --mau-nen-nhe:    oklch(0.26 0.02 264);
    --mau-chu:        oklch(0.95 0.01 264);
    --mau-chu-nhat:   oklch(0.72 0.02 264);
    --mau-vien:       oklch(0.32 0.02 264);
    --mau-chinh:      oklch(0.7 0.17 264);
    --mau-chinh-dam:  oklch(0.78 0.15 264);
    --mau-chu-tren-chinh: oklch(0.18 0.03 264);
    --bong-the:       0 1px 2px oklch(0 0 0 / 0.4);
    --bong-the-hover: 0 8px 24px oklch(0 0 0 / 0.55);
  }
}

/* ---------- 3. Nen chung ---------- */
body {
  font-family: var(--chu);
  line-height: 1.6;
  color: var(--mau-chu);
  background: var(--mau-nen);
  padding: var(--khoang-2);
}

h1, h2, h3 {
  line-height: 1.2;
  text-wrap: balance;
}

h1 { font-size: clamp(1.75rem, 1.2rem + 2.5vw, 2.75rem); }
h2 { font-size: clamp(1.35rem, 1.1rem + 1vw, 1.75rem); }
h3 { font-size: 1.1rem; }

main {
  max-width: var(--rong-toi-da);
  margin-inline: auto;
}

main > * + * {
  margin-top: var(--khoang-4);
}

p {
  max-width: 65ch;
}

:focus-visible {
  outline: 3px solid var(--mau-chinh);
  outline-offset: 2px;
  border-radius: 4px;
}

/* ---------- 4. Skip link ---------- */
.skip-link {
  position: absolute;
  left: -9999px;
  background: var(--mau-chinh);
  color: var(--mau-chu-tren-chinh);
  padding: var(--khoang-1) var(--khoang-2);
  border-radius: var(--bo-goc);
  z-index: 50;
}

.skip-link:focus-visible {
  left: var(--khoang-2);
  top: var(--khoang-2);
}

/* ---------- 5. Header va nav ---------- */
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--khoang-2);
  max-width: var(--rong-toi-da);
  margin-inline: auto;
  padding-bottom: var(--khoang-2);
  border-bottom: 1px solid var(--mau-vien);
}

.thuong-hieu {
  font-weight: 700;
  letter-spacing: -0.01em;
}

nav ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--khoang-2);
}

nav a {
  color: var(--mau-chu-nhat);
  text-decoration: none;
  padding: 0.25rem 0;
  border-bottom: 2px solid transparent;
  transition: color 150ms ease-out, border-color 150ms ease-out;
}

nav a:hover {
  color: var(--mau-chu);
}

nav a[aria-current="page"] {
  color: var(--mau-chinh);
  border-bottom-color: var(--mau-chinh);
}

/* ---------- 6. Form ---------- */
form {
  background: var(--mau-nen-the);
  border: 1px solid var(--mau-vien);
  border-radius: var(--bo-goc);
  padding: var(--khoang-3);
  box-shadow: var(--bong-the);
}

fieldset {
  border: none;
  padding: 0;
  margin: 0 0 var(--khoang-3);
}

legend {
  font-weight: 600;
  padding: 0;
  margin-bottom: var(--khoang-2);
}

form p {
  margin-bottom: var(--khoang-2);
  max-width: none;
}

label {
  display: inline-block;
  margin-bottom: 0.25rem;
  color: var(--mau-chu-nhat);
  font-size: 0.925rem;
}

input[type="text"],
input[type="tel"],
input[type="datetime-local"],
input[type="file"],
select,
textarea {
  width: 100%;
  max-width: 32rem;
  font: inherit;
  color: var(--mau-chu);
  background: var(--mau-nen);
  border: 1px solid var(--mau-vien);
  border-radius: 0.5rem;
  padding: 0.6rem 0.75rem;
  transition: border-color 150ms ease-out, box-shadow 150ms ease-out;
}

input:hover,
select:hover,
textarea:hover {
  border-color: var(--mau-chu-nhat);
}

input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  border-color: var(--mau-chinh);
  outline: none;
  box-shadow: 0 0 0 3px oklch(0.55 0.22 264 / 0.25);
}

input:user-invalid,
textarea:user-invalid {
  border-color: oklch(0.58 0.2 25);
}

button {
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 0.5rem;
  padding: 0.65rem 1.25rem;
  transition: background 150ms ease-out, transform 120ms ease-out;
}

button[type="submit"] {
  background: var(--mau-chinh);
  color: var(--mau-chu-tren-chinh);
}

button[type="submit"]:hover {
  background: var(--mau-chinh-dam);
}

button:active {
  transform: translateY(1px);
}

button[type="reset"] {
  background: transparent;
  color: var(--mau-chu-nhat);
  border-color: var(--mau-vien);
}

/* ---------- 7. Luoi the ---------- */
.luoi-the {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--khoang-2);
  margin-top: var(--khoang-3);
}

@media (min-width: 48rem) {
  .luoi-the { grid-template-columns: repeat(2, 1fr); }
}

@media (min-width: 64rem) {
  .luoi-the { grid-template-columns: repeat(3, 1fr); }
}

/* ---------- 8. The card ---------- */
.the-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--khoang-1);
  background: var(--mau-nen-the);
  border: 1px solid var(--mau-vien);
  border-radius: var(--bo-goc);
  padding: var(--khoang-3) var(--khoang-2) var(--khoang-2);
  box-shadow: var(--bong-the);
  transform: translateY(0);
  transition:
    transform 180ms ease-out,
    box-shadow 180ms ease-out,
    border-color 180ms ease-out;
}

.the-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--bong-the-hover);
  border-color: var(--mau-chinh);
}

.the-card:focus-within {
  border-color: var(--mau-chinh);
  box-shadow: var(--bong-the-hover);
}

.huy-hieu {
  position: absolute;
  top: calc(var(--khoang-1) * -1);
  right: var(--khoang-2);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  background: var(--mau-chinh);
  color: var(--mau-chu-tren-chinh);
}

.huy-hieu--cho {
  background: var(--mau-nen-nhe);
  color: var(--mau-chu-nhat);
  border: 1px solid var(--mau-vien);
}

.the-card__mo-ta {
  color: var(--mau-chu-nhat);
  font-size: 0.95rem;
  max-width: none;
}

.the-card__meta {
  color: var(--mau-chu-nhat);
  font-size: 0.85rem;
  margin-top: auto;
  padding-top: var(--khoang-1);
  max-width: none;
}

.the-card__link {
  color: var(--mau-chinh);
  font-weight: 600;
  text-decoration: none;
}

.the-card__link::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: var(--bo-goc);
}

.the-card__link:hover {
  text-decoration: underline;
}

/* ---------- 9. Bang ---------- */
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: var(--khoang-2);
}

caption {
  text-align: left;
  color: var(--mau-chu-nhat);
  font-size: 0.9rem;
  padding-bottom: var(--khoang-1);
}

th, td {
  text-align: left;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid var(--mau-vien);
}

thead th {
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--mau-chu-nhat);
}

tbody tr:hover {
  background: var(--mau-nen-nhe);
}

/* ---------- 10. Footer ---------- */
footer {
  max-width: var(--rong-toi-da);
  margin: var(--khoang-4) auto 0;
  padding-top: var(--khoang-2);
  border-top: 1px solid var(--mau-vien);
  color: var(--mau-chu-nhat);
  font-size: 0.9rem;
}

/* ---------- 11. Ton trong lua chon giam chuyen dong ---------- */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Đọc theo cụm, mười một khối được đánh số trong file.

Khối 1 là reset tối thiểu: `border-box` cho mọi phần tử, xoá margin mặc định của các thẻ chữ để bạn tự đặt khoảng cách, bỏ dấu chấm đầu dòng của `<ul>` vì ta dùng nó làm lưới thẻ.

Khối 2 và khối cùng cặp ngay dưới là toàn bộ hệ token: màu, khoảng cách, bo góc, font. Đây là chỗ duy nhất trong file có giá trị màu viết thẳng; mọi rule phía dưới chỉ dùng `var()`. Nhờ vậy khối `@media (prefers-color-scheme: dark)` chỉ cần khai báo lại mười giá trị là cả trang đổi sang dark mode.

Khối 3 đặt nền chung. Đáng chú ý ba dòng: `main > * + *` là selector "mọi con của `main` trừ con đầu tiên", một cách đặt khoảng cách dọc đều đặn mà không phải đụng tới từng phần tử; `p { max-width: 65ch }` áp giới hạn độ dài dòng đã nói ở mục 5.4; và `:focus-visible` đặt một lần cho toàn trang, giữ cam kết ở mục 5.1.

Khối 4 làm skip link biến mất khỏi tầm mắt bằng cách đẩy nó ra ngoài màn hình, rồi kéo về khi nó nhận focus. Đây là cách chuẩn — chú ý là ta **không** dùng `display: none`, vì phần tử ẩn theo cách đó cũng biến mất khỏi thứ tự `Tab` và skip link sẽ vô dụng.

Khối 5 dùng Flexbox cho header: `justify-content: space-between` đẩy tên thương hiệu sang trái và menu sang phải, `flex-wrap: wrap` cho phép menu xuống hàng trên điện thoại. Link của trang hiện tại được chọn bằng `nav a[aria-current="page"]` — selector bám vào chính thuộc tính accessibility bạn đã viết ở Chương 4, nên không cần thêm class nào.

Khối 6 biến form thành một tấm thẻ trắng có viền và bóng nhẹ. Chỗ đáng học nhất là `input:focus-visible`: ta bỏ `outline` mặc định nhưng **thay ngay** bằng một vòng sáng bằng `box-shadow` cộng đổi màu viền, nên chỉ dấu focus vẫn rõ. Selector `:user-invalid` chỉ tô viền đỏ **sau khi** người dùng đã tương tác với ô rồi bỏ đi — khác `:invalid` vốn tô đỏ ngay từ lúc trang vừa tải, khi người ta còn chưa kịp gõ gì.

Khối 7 là lưới thẻ mobile-first: một cột mặc định, hai cột từ 48rem, ba cột từ 64rem.

Khối 8 là phần chính của chương. `.the-card` dùng Flexbox theo chiều dọc với `margin-top: auto` trên dòng meta, nên dòng đó luôn bị đẩy xuống đáy thẻ và mọi thẻ trong hàng có phần chân thẳng nhau dù mô tả dài ngắn khác nhau. Hiệu ứng hover chỉ động `transform` và `box-shadow` đúng như kết luận ở mục 5.11. `position: relative` trên thẻ làm mốc neo cho `.huy-hieu` dùng `absolute`, đúng mẫu ở mục 5.9, và `calc(var(--khoang-1) * -1)` đẩy huy hiệu nhô lên khỏi mép trên một chút.

Hai chi tiết trong khối 8 đáng dừng lâu hơn. `.the-card:focus-within` áp cùng hiệu ứng như hover khi **bất kỳ phần tử nào bên trong thẻ** nhận focus — nghĩa là người dùng bàn phím `Tab` tới link trong thẻ cũng thấy thẻ sáng lên, không bị bỏ lại phía sau người dùng chuột. Và `.the-card__link::after` với `position: absolute; inset: 0` phủ một lớp trong suốt lên toàn bộ thẻ, biến cả tấm thẻ thành vùng bấm được — trong khi phần tử thật sự nhận sự kiện vẫn là một thẻ `<a>` đúng chuẩn, nên bấm giữa chuột vẫn mở tab mới và trình đọc màn hình vẫn thông báo đúng. Mẫu này thường gọi là *stretched link*, và nó là cách làm "cả thẻ bấm được" mà không hy sinh accessibility.

Khối 9 và 10 xử lý bảng và footer. Khối 11 là phần bắt buộc về `prefers-reduced-motion`.

Lưu cả hai file, mở `bao-mat.html`, và thử bốn việc: rê chuột lên một thẻ; nhấn `Tab` từ đầu trang xem skip link có hiện ra ở góc trên trái không; thu hẹp cửa sổ trình duyệt xem lưới ba cột chuyển thành hai rồi một; và bật giả lập dark mode theo hộp "GÕ GÌ, GÕ Ở ĐÂU" ở mục 5.12.

> **DỪNG LẠI VÀ THỬ.** Năm phút. Trong `style.css`, đổi một dòng duy nhất: `--mau-chinh: oklch(0.55 0.22 264)` thành `oklch(0.62 0.19 150)`. Lưu, tải lại. Nút gửi, viền focus, huy hiệu, link trong thẻ, gạch chân của mục menu đang mở — tất cả đổi sang xanh lá cùng lúc. Sau đó thử đổi chỉ số đầu tiên, `0.62` thành `0.45`: cùng một sắc màu, chỉ tối đi, và mọi chỗ vẫn giữ đúng quan hệ tương phản với nhau. Đó là lý do mục 5.5 chọn oklch, và lý do mục 5.6 nói custom property đáng học sớm.

## 5.14 Tailwind sẽ thay chỗ này ra sao

File CSS bạn vừa viết dài khoảng ba trăm dòng cho một trang. LostLink hoàn chỉnh có hơn năm mươi trang. Viết CSS tay cho ngần ấy trang gặp ba vấn đề đã được biết rõ.

Vấn đề đặt tên. Mỗi khối cần một tên class, và sau vài trăm class bạn sẽ có `card`, `card-new`, `card-v2`, `item-card`, và không ai nhớ cái nào dùng ở đâu.

Vấn đề khoảng cách giữa hai file. Sửa giao diện nghĩa là mở HTML tìm tên class, rồi mở CSS tìm rule, rồi nhớ ngữ cảnh của cả hai. Với một component dùng ở mười chỗ, bạn còn phải kiểm xem sửa ở đây có làm hỏng chín chỗ kia không.

Vấn đề code chết. Không ai dám xoá một rule CSS vì không chắc còn chỗ nào dùng, nên file chỉ có phình ra.

**Tailwind CSS** chọn một cách khác: thay vì bạn đặt tên cho từng khối rồi mô tả nó trong file riêng, Tailwind cho sẵn một tập class nhỏ, mỗi class làm đúng một việc, và bạn ghép chúng ngay trên thẻ HTML.

```html
<!-- so sanh: cung mot the card, hai cach viet -->

<!-- cach cua chuong nay -->
<li class="the-card">...</li>

<!-- cach cua Tailwind -->
<li class="relative flex flex-col gap-2 rounded-xl border border-slate-200
           bg-white p-4 shadow-sm transition
           hover:-translate-y-1 hover:shadow-lg dark:border-slate-700
           dark:bg-slate-800">...</li>
```

Dòng class trông dài và lần đầu nhìn khá khó chịu — phản ứng đó là bình thường và gần như ai cũng có. Cái được đổi lại: bạn không đặt tên gì cả, mọi thứ về hình thức nằm ngay chỗ nó được dùng, xoá thẻ HTML là xoá luôn toàn bộ CSS của nó, và tiền tố `dark:` cùng `hover:` cho bạn các trạng thái ngay tại chỗ.

Hai điều nên nhớ ngay bây giờ. Thứ nhất, Tailwind **không thay thế kiến thức trong chương này**, nó chỉ đổi cách viết. `flex flex-col gap-2` chính là `display: flex; flex-direction: column; gap: 0.5rem`. Ai không hiểu Flexbox thì dùng Tailwind cũng không xếp nổi bố cục. Thứ hai, Tailwind 4 — bản LostLink dùng — cấu hình bằng chính CSS qua khối `@theme`, và các token màu mặc định của nó viết bằng `oklch`. Nghĩa là mục 5.5 và 5.6 của chương này không phải kiến thức nền chung chung, mà là đúng cơ chế bạn sẽ chạm vào ở Chương 25.

Chương 25 sẽ cài Tailwind, dựng bộ token của LostLink, và viết lại chính tấm thẻ này bằng utility class.

## 5.15 Tự kiểm tra

Trả lời không nhìn lại sách.

Bạn viết `.nut { color: red; }` ở cuối file mà chữ vẫn xanh. Nêu bốn nguyên nhân có thể, xếp theo thứ tự bạn sẽ kiểm tra, và nói rõ mở công cụ nào để kiểm.

Tính specificity của ba selector sau và cho biết cái nào thắng: `.the-card p`, `main .the-card p:hover`, `#noi-dung p`.

Một hộp có `width: 300px; padding: 24px; border: 2px solid`. Nó chiếm bao nhiêu pixel chiều ngang trong hai trường hợp `box-sizing: content-box` và `border-box`?

Khi nào dùng `rem` và khi nào dùng `px`? Nêu một hậu quả cụ thể của việc đặt cỡ chữ bằng `px` với người dùng đã tăng cỡ chữ mặc định trong trình duyệt.

`hsl(60 100% 50%)` và `hsl(240 100% 50%)` cùng ghi lightness 50% nhưng trông không sáng bằng nhau. `oklch` sửa vấn đề đó ra sao, và ba số trong `oklch(0.55 0.22 264)` lần lượt là gì?

Nêu khác biệt cốt lõi giữa custom property của CSS và biến của Sass. Khác biệt đó cho bạn làm được việc gì mà biến Sass không làm được?

Với `flex-direction: column`, `justify-content: center` căn theo chiều nào? Trả lời bằng khái niệm trục, không bằng "ngang" hay "dọc".

Giải thích `grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr))` bằng một câu tiếng Việt, và nói xem nó thay được bao nhiêu media query.

Bạn đặt `z-index: 9999` cho hộp thoại mà nó vẫn bị che. Nêu ba thứ ở phần tử tổ tiên có thể tạo ra stacking context và nhốt hộp thoại lại.

Vì sao làm chuyển động `width` tốn hơn `transform: scale()`? Trả lời bằng ba bước layout, paint, composite.

Khối `@media (prefers-reduced-motion: reduce)` phục vụ ai, và vì sao mục 5.11 nói đây là một trong hai chỗ `!important` đúng chỗ?

Trong file CSS ở mục 5.13, `.the-card:focus-within` giải quyết vấn đề gì mà `.the-card:hover` một mình không giải quyết được?

## 5.16 Prompt cho chương này

### Prompt 1 — Soát và sửa một file CSS

```text
# ROLE
Ban la frontend engineer nhieu kinh nghiem ve CSS hien dai va ve
hieu nang render cua trinh duyet tren thiet bi di dong tam trung.

# CONTEXT
Du an LostLink School — web app bao mat do cho truong THPT.
Nguoi dung chinh: hoc sinh 15-18 tuoi, phan lon dung dien thoai Android
tam trung. Du an cam ket dat WCAG muc AA va ho tro dark mode.
Toi dang o giai doan hoc CSS thuan, CHUA dung Tailwind, CHUA dung
preprocessor. File duoi day la style.css cua toi, dung cho trang
prototype/bao-mat.html (co header, nav, form, luoi the, bang, footer):

<<<DAN TOAN BO FILE style.css VAO DAY>>>

# GOAL
Chi ra moi van de trong file tren va dua ra doan CSS thay the cho tung
van de. Uu tien theo thu tu: (1) loi lam nguoi dung khong dung duoc,
(2) loi hieu nang, (3) loi kho bao tri.

# CONSTRAINTS
- CSS thuan. Khong de xuat Tailwind, Sass, PostCSS hay bat ky cong cu build nao.
- Khong de xuat them thu vien, khong de xuat font tai tu ben ngoai.
- Khong doi ten class dang co (HTML dang dung chung).
- Khong dung !important, TRU trong khoi prefers-reduced-motion.
- Moi mau moi phai viet bang oklch(), khong dung hex hay hsl.

# RULES
1. Moi van de trinh bay theo 4 dong: TEN VAN DE, DONG hoac SELECTOR lien quan,
   HAU QUA cu the voi nguoi dung hoac thiet bi, DOAN CSS SUA.
2. Voi moi transition hoac animation, kiem tra property duoc animate co thuoc
   nhom chi kich hoat composite (transform, opacity) khong. Neu khong, noi ro
   no kich hoat layout hay paint.
3. Neu mot phan da viet dung, KHONG nhac lai.
4. Neu file khong co van de o muc (1), noi ro dieu do thay vi bia them.
5. Moi gia tri mau de xuat phai kem mot cau danh gia tuong phan uoc luong
   voi nen tuong ung, va noi ro day la uoc luong can kiem lai bang cong cu do.

# OUTPUT
Mot bang tom tat so van de theo 3 muc uu tien, sau do cac muc chi tiet.
Moi doan CSS sua nam trong khoi code rieng, dong dau la comment
"/* lostlink-school/prototype/style.css */".
Khong giai thich CSS la gi, khong chep lai nguyen file.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Co transition/animation nao dat tren width, height, top, left, margin,
      padding con sot lai khong?
- [ ] Co outline: none nao ma khong co chi dau focus thay the khong?
- [ ] Khoi prefers-reduced-motion co ton tai va co bao du animation lan
      transition khong?
- [ ] Moi mau trong dark mode co bien tuong ung trong light mode khong?
- [ ] Co de xuat nao dung !important ngoai khoi prefers-reduced-motion khong?
```

**Vì sao prompt này viết như vậy.** Phần CONTEXT nêu rõ "chưa dùng Tailwind, chưa dùng preprocessor", vì nếu không nói, mô hình gần như chắc chắn sẽ trả lời "chuyển sang Tailwind đi" hoặc đề xuất mixin của Sass — hai thứ đúng về lâu dài nhưng vô dụng với việc bạn đang làm hôm nay. Quy tắc số 2 buộc mô hình kiểm từng transition theo đúng khung layout/paint/composite ở mục 5.11; không có quy tắc này, phần lớn câu trả lời chỉ nhận xét chung chung là "nên tối giản animation". Ba mức ưu tiên ở GOAL biến một danh sách hai mươi mục thành thứ tự làm việc: lỗi chặn người dùng sửa trước, lỗi khó bảo trì để cuối. Quy tắc số 5 là chỗ đáng chú ý nhất về prompt engineering: mô hình ngôn ngữ **không đo được** tỉ số tương phản, nó chỉ ước lượng; buộc nó ghi rõ "đây là ước lượng cần kiểm lại bằng công cụ đo" là cách ngăn bạn tin vào một con số bịa. Và quy tắc số 4 cho mô hình quyền nói "không có lỗi nghiêm trọng", vì nếu không, nó sẽ luôn tìm ra thứ gì đó để đáp ứng kỳ vọng.

### Prompt 2 — Dựng một bảng màu oklch có dark mode

```text
# ROLE
Ban la design engineer chuyen ve he mau va accessibility, quen lam viec
voi khong gian mau OKLCH.

# CONTEXT
Du an LostLink School — web app bao mat do cho truong hoc Viet Nam.
Tinh cach thuong hieu: dang tin cay, than thien, khong tre con.
Toi da co cau truc token trong file prototype/style.css nhu sau, khai bao
o :root va ghi de trong @media (prefers-color-scheme: dark):

--mau-nen, --mau-nen-the, --mau-nen-nhe, --mau-chu, --mau-chu-nhat,
--mau-vien, --mau-chinh, --mau-chinh-dam, --mau-chu-tren-chinh

Ngoai ra toi can them 3 mau trang thai cho item: dang tim (LOST),
da ghep noi (MATCHED), da tra lai (RETURNED).
Du an cam ket WCAG muc AA: chu thuong can ty so tuong phan toi thieu 4.5:1,
chu lon va thanh phan giao dien toi thieu 3:1.

# GOAL
Sinh day du 2 khoi token — mot cho light mode o :root, mot cho dark mode
trong @media (prefers-color-scheme: dark) — gom ca 9 bien dang co va
3 mau trang thai moi.

# CONSTRAINTS
- Moi gia tri mau PHAI viet bang oklch(), khong hex, khong hsl, khong rgb.
- Giu nguyen 9 ten bien dang co, khong doi ten, khong bo bien nao.
- 3 mau trang thai dat ten theo dung mau --mau-trang-thai-<ten>.
- Khong dung mau do thuan cho trang thai LOST (do thuan doc la loi,
  khong phai la trang thai binh thuong).
- Ba mau trang thai phai phan biet duoc ca khi in trang den trang,
  tuc khong duoc chi khac nhau o hue.

# RULES
1. Trong dark mode, --mau-chinh phai co gia tri L CAO hon light mode,
   khong duoc thap hon.
2. Cac mau cung vai tro o hai che do phai giu quan he tuong phan tuong duong.
3. Voi moi cap (mau chu, mau nen tuong ung), ghi mot dong uoc luong ty so
   tuong phan va noi ro day la uoc luong, can kiem lai bang cong cu do.
4. Neu mot mau khong dat nguong AA, sua L cho toi khi dat, dung giu roi
   ghi chu la "gan dat".

# OUTPUT
Hai khoi code CSS lien tiep, dong dau khoi thu nhat la comment
"/* lostlink-school/prototype/style.css */".
Sau hai khoi, mot bang 3 cot: TEN BIEN | VAI TRO MOT DONG | TY SO UOC LUONG.
Khong giai thich OKLCH la gi.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Du 12 bien o CA HAI khoi chua?
- [ ] Con gia tri hex, hsl hay rgb nao sot lai khong?
- [ ] --mau-chinh trong dark mode co L cao hon trong light mode khong?
- [ ] Ba mau trang thai co khac nhau ve L, khong chi khac ve H, khong?
- [ ] Co cap nao duoc ghi chu la "gan dat AA" thay vi sua cho dat khong?
```

**Vì sao prompt này viết như vậy.** Prompt này minh hoạ một nguyên tắc khác hẳn prompt trước: **mô tả ràng buộc của bài toán thay vì mô tả kết quả mong muốn**. Nếu bạn chỉ viết "cho tôi một bảng màu đẹp", bạn nhận về một bảng màu và không có cách nào biết nó tốt hay xấu. Ở đây mọi yêu cầu đều kiểm được: đúng chín tên biến cũ, đúng ba tên biến mới theo mẫu, ngưỡng 4.5:1 và 3:1 ghi rõ, và quy tắc số 1 nêu thẳng cái bẫy nghịch đảo `L` trong dark mode mà mục 5.12 đã nói. Ràng buộc "ba màu trạng thái phải phân biệt được cả khi in đen trắng" thực chất là yêu cầu accessibility về mù màu, phát biểu dưới dạng một phép thử dễ kiểm — và đây là kỹ thuật đáng học: biến một nguyên tắc trừu tượng thành một điều kiện kiểm được. Ràng buộc không dùng đỏ thuần cho `LOST` là kiến thức nghiệp vụ mà mô hình không thể tự biết: trong LostLink, "đang tìm" là trạng thái bình thường của mọi item vừa được đăng, còn đỏ trong giao diện đã có nghĩa "lỗi". Cuối cùng, quy tắc số 4 chặn một hành vi rất hay gặp — mô hình đưa ra giá trị không đạt chuẩn rồi tự ghi chú "gần đạt" và coi như xong; ép nó sửa cho tới khi đạt là cách biến một gợi ý thành một kết quả dùng được.

### Prompt 3 — Chẩn đoán một phần tử không nằm đúng chỗ

```text
# ROLE
Bạn là người chẩn đoán layout CSS. Bạn tìm nguyên nhân trước, sửa sau. Bạn không
đưa ra một khối CSS mới để tôi dán đè.

# CONTEXT
Tôi đang học CSS. Tôi đã biết: box model, display, position, flexbox, grid,
đơn vị rem/em/%/vh, custom property, media query, và cách dùng DevTools để xem
CSS đang áp lên một phần tử.

HTML của phần đang lỗi:
<<<
[dán đoạn HTML, gồm cả phần tử cha]
>>>

CSS đang áp:
<<<
[dán mọi rule chạm tới các phần tử trên, gồm cả rule kế thừa từ cha]
>>>

Tôi muốn nó trông thế này: [mô tả bằng lời]
Nó đang trông thế này: [mô tả bằng lời]
Trình duyệt: [tên và phiên bản] · Kích thước cửa sổ: [rộng x cao]

# GOAL
Biết chính xác thuộc tính nào gây ra chỗ lệch, và sửa bằng thay đổi nhỏ nhất có
thể.

# CONSTRAINTS
- Không viết lại cả khối CSS. Chỉ chỉ ra dòng cần đổi, và đổi thành gì.
- Không dùng `!important`. Nếu bạn nghĩ nó cần, tức là nguyên nhân nằm ở chỗ
  khác — hãy tìm tiếp.
- Không đề nghị đổi từ flexbox sang grid hay ngược lại, trừ khi bạn chứng minh
  được cách hiện tại không làm được việc tôi muốn.
- Không thêm thư viện, không thêm framework.
- Nếu tôi dán thiếu rule nào cần thiết để kết luận, nói rõ bạn cần rule của
  selector nào và dừng lại.

# RULES
1. Bắt đầu bằng một câu duy nhất nói tên thuộc tính gây lỗi.
2. Sau đó giải thích cơ chế: thuộc tính đó khiến trình duyệt tính toán ra sao,
   và vì sao kết quả thành cái tôi đang thấy.
3. Rồi đưa cách sửa: dòng cũ, dòng mới, mỗi thứ một dòng.
4. Rồi đưa đúng một cách để tôi tự kiểm chứng trong DevTools trước khi sửa file.
5. Nếu có nhiều nguyên nhân, xếp theo thứ tự khả năng và xử lý cái nhiều khả
   năng nhất trước, mỗi cái theo đủ bốn bước trên.

# OUTPUT
Một câu kết luận, một đoạn giải thích cơ chế, một code block chứa dòng cũ và
dòng mới, một bước kiểm chứng trong DevTools. Không kèm bản CSS đầy đủ.

# EVALUATION
- [ ] Kết luận trỏ vào đúng một thuộc tính có tên cụ thể
- [ ] Phần giải thích nói được vì sao ra kết quả sai, không chỉ nói cách sửa
- [ ] Cách sửa thay đổi không quá hai dòng
- [ ] Không có `!important`
- [ ] Bước kiểm chứng làm được hoàn toàn trong DevTools, không cần sửa file
```

**Vì sao prompt này viết như vậy.** Hỏi AI "CSS của tôi bị lỗi, sửa giúp" thì thứ bạn nhận về gần như luôn là một khối CSS mới để dán đè. Nó thường chạy, và bạn không học được gì — tệ hơn, nó mang theo bốn thuộc tính bạn không cần, và ba tuần sau bạn không dám xoá dòng nào vì không biết dòng nào đang giữ trang đứng vững. Ràng buộc "chỉ chỉ ra dòng cần đổi" và tiêu chí "thay đổi không quá hai dòng" cùng nhắm vào chuyện đó. Lệnh cấm `!important` đáng nói riêng: nó gần như luôn là dấu hiệu bạn chưa hiểu vì sao rule kia thắng, và câu "nếu bạn nghĩ nó cần, tức là nguyên nhân nằm ở chỗ khác" đẩy mô hình đi tìm tiếp thay vì kết thúc sớm bằng một miếng vá. Việc bắt dán cả phần tử cha vào `CONTEXT` xuất phát từ thực tế của CSS: nguyên nhân của một phần tử nằm sai chỗ hầu như luôn nằm ở cha nó — một `display: flex`, một `position: relative`, một `overflow: hidden` — chứ không nằm ở chính nó. Còn quy tắc số 4, bắt đưa một cách kiểm chứng trong DevTools trước khi sửa file, dạy bạn thói quen quan trọng nhất của người làm CSS: thử trong trình duyệt, thấy nó đúng, rồi mới chép vào file.

## 5.17 Nếu bị kẹt

CSS không có tác dụng gì cả, trang vẫn thô như Chương 4. Kiểm ba thứ theo thứ tự: thẻ `<link rel="stylesheet" href="style.css" />` đã có trong `<head>` chưa; hai file có nằm cùng thư mục `prototype/` không; và mở tab *Network* trong DevTools, tải lại, tìm dòng `style.css` — nếu nó màu đỏ với status 404 thì đường dẫn sai.

Một phần CSS chạy, phần còn lại thì không, và ranh giới nằm ở một chỗ nhất định trong file. Gần như chắc chắn là một dấu `}` bị thiếu ở rule ngay trước chỗ đó. Trình duyệt gặp cú pháp sai thì bỏ qua phần còn lại của khối và không báo gì. VS Code thường tô màu khác đi từ chỗ hỏng — nhìn theo màu để định vị nhanh.

Rule của bạn hiện trong khung *Styles* nhưng bị gạch ngang. Bạn đang thua specificity. Nhìn ngay phía trên xem rule nào thắng, rồi hoặc nâng độ cụ thể của selector, hoặc — tốt hơn — hạ độ cụ thể của rule đang thắng.

Xuất hiện thanh cuộn ngang trên điện thoại. Ba nguyên nhân thường gặp: một phần tử đặt `width` cố định lớn hơn màn hình; một chuỗi dài không dấu cách trong flex item thiếu `min-width: 0`; hoặc một phần tử `position: absolute` bị đẩy ra ngoài mép phải. Cách tìm nhanh: dán tạm `* { outline: 1px solid red }` vào cuối file, tải lại, và cuộn sang phải xem hộp nào thò ra.

`height: 100%` không có tác dụng. Phần tử cha chưa có chiều cao xác định. Với bố cục toàn trang, dùng `min-height: 100dvh` trên phần tử ngoài cùng thay vì chuỗi `height: 100%` lồng nhau.

`position: sticky` không dính. Hai nguyên nhân, kiểm cả hai: bạn quên đặt giá trị cho `top`, hoặc một phần tử tổ tiên có `overflow: hidden`, `overflow: auto`, hay `overflow: scroll`. Nguyên nhân thứ hai khó tìm hơn và bạn phải lần ngược từng cấp lên.

Dark mode không kích hoạt dù đã viết `@media (prefers-color-scheme: dark)`. Windows đang ở chế độ sáng — dùng cách giả lập trong DevTools ở hộp "GÕ GÌ, GÕ Ở ĐÂU" mục 5.12 để thử mà không phải đổi cài đặt cả máy.

Màu `oklch` hiện ra khác hẳn dự kiến, quá rực hoặc bị xám. Kiểm hai số đầu: `L` chạy từ 0 tới 1, không phải 0 tới 100 — viết `oklch(55 0.22 264)` là đặt độ sáng 55 lần mức trắng và bạn sẽ nhận về màu trắng. `C` thường nằm trong khoảng 0 tới 0.37; đặt cao hơn thì trình duyệt kéo về giá trị gần nhất hiển thị được.

Hiệu ứng hover chạy trên máy nhưng trên điện thoại thẻ bị "dính" trạng thái hover sau khi chạm. Màn hình cảm ứng không có khái niệm rê chuột, nên trình duyệt giữ trạng thái hover tới lần chạm tiếp theo. Nếu chuyện này gây khó chịu, bọc rule hover trong `@media (hover: hover)` để nó chỉ áp cho thiết bị thật sự có con trỏ.

Nếu vẫn kẹt, hãy thu nhỏ bài toán. Tạo một file HTML mới chỉ chứa đúng phần đang hỏng và một file CSS chỉ chứa các rule liên quan. Chín trên mười lần, đến lúc chép xong bạn đã tìm ra thứ mình bỏ sót — và trong một trên mười lần còn lại, bạn có một ví dụ nhỏ gọn để dán vào prompt hỏi AI, thay vì ba trăm dòng CSS mà mô hình phải đoán.

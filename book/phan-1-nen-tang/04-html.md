# Chương 4 — HTML

> **Sau chương này bạn làm được gì**
> - Viết một file `.html` từ con số không và mở nó chạy được trong trình duyệt, không cần cài thêm gì
> - Giải thích được từng dòng trong khối boilerplate mà ai cũng chép nhưng ít người đọc
> - Chọn đúng thẻ semantic thay vì rải `div` khắp nơi, và nói được vì sao lựa chọn đó có hậu quả thật
> - Dựng một form báo mất đồ có label, có validation của trình duyệt, và gửi được dữ liệu đúng tên
> - Kiểm tra trang của mình theo bốn nguyên tắc POUR và bảy việc cụ thể về accessibility
> - Viết metadata và Open Graph để khi dán link vào Zalo hay Messenger, nó hiện ra tử tế
>
> **Bạn cần có trước:** Chương 1 (file, thư mục, đường dẫn), Chương 2 (HTTP, client và server), VS Code đã cài.  **Thời gian ước lượng:** 180 phút

Trước cửa phòng giám thị trường bạn có một tấm bảng gỗ, và trên đó là những mẩu giấy ghim bằng đinh mũ. "Nhặt được chìa khoá xe đạp ở sân sau, ai mất liên hệ phòng giám thị." "Mất áo khoác xanh có thêu tên Đức lớp 11A2, xin ai nhặt được trả giúp." Mỗi mẩu giấy nói một việc, và người đi ngang đọc trong ba giây là hiểu.

Nếu nhìn kỹ, mấy mẩu giấy đó có cấu trúc. Ai cũng viết theo cùng một trật tự dù chẳng ai bảo: một dòng đầu to hơn nói mất gì hay nhặt gì, rồi mô tả, rồi thời gian, rồi chỗ liên hệ. Cỡ chữ, màu bút, giấy kẻ ô hay giấy trắng — những thứ đó thay đổi tuỳ người, và không ai bận tâm. Cái quyết định mẩu giấy có dùng được không là **thông tin nào nằm ở vai trò nào**, chứ không phải nó trông thế nào.

HTML là cách nói với máy tính đúng những vai trò đó. **HTML (HyperText Markup Language)** là ngôn ngữ đánh dấu — bạn bọc từng phần nội dung vào một cặp thẻ, và cặp thẻ ấy tuyên bố phần nội dung này *là gì*: đây là tiêu đề chính, đây là một đoạn văn, đây là một danh sách, đây là một ô nhập số điện thoại. Trình duyệt đọc những tuyên bố đó rồi tự quyết định vẽ ra sao. Trình đọc màn hình dành cho người khiếm thị cũng đọc chúng, và đọc theo cách khác. Google đọc chúng theo cách khác nữa.

Chương này bạn sẽ dựng một trang "báo mất đồ" thô sơ cho LostLink School: một file duy nhất, mở bằng cách nhấp đúp trong File Explorer, không cần server, không cần cài gì. Trang ấy chưa đẹp — làm nó đẹp là việc của Chương 5. Nhưng nó sẽ đúng về cấu trúc, và đúng ở tầng này là thứ khó sửa nhất về sau.

## 4.1 HTML mô tả ý nghĩa, không mô tả hình thức

Đây là câu quan trọng nhất trong cả chương, và cũng là câu người mới hay hiểu ngược.

Nhìn hai đoạn sau. Trên trình duyệt, cả hai hiện ra dòng chữ đậm cỡ lớn, gần như không phân biệt được bằng mắt:

```html
<!-- lostlink-school/prototype/vi-du-1.html -->
<h1>Bao mat do</h1>

<div style="font-size: 32px; font-weight: bold;">Bao mat do</div>
```

Nhưng chúng khác nhau hoàn toàn ở mọi chỗ không phải màn hình. Thẻ `<h1>` tuyên bố "đây là tiêu đề cấp một của trang". Trình đọc màn hình cho phép người dùng nhảy giữa các tiêu đề bằng một phím tắt, nên với `<h1>` họ tìm thấy nội dung chính trong một giây. Google dùng nó để hiểu trang nói về cái gì. Chế độ đọc của trình duyệt dùng nó để dựng lại bố cục. Cái `<div>` ở dòng dưới không nói gì cả — với mọi công cụ không phải mắt người, nó chỉ là một khối vô danh có chữ bên trong.

Ngược lại, HTML không nên mô tả hình thức. Hồi những năm chín mươi có các thẻ như `<font color="red">` và `<center>`; chúng vẫn chạy nhưng đã bị loại khỏi chuẩn từ lâu, vì trộn hình thức vào cấu trúc khiến mọi thay đổi giao diện phải sửa từng dòng nội dung. Công việc "trông thế nào" thuộc về CSS, và Chương 5 sẽ nhận lại toàn bộ phần đó.

Có một phép thử đơn giản để biết mình đang chọn thẻ đúng hay sai. Tắt hết CSS đi — trong Chrome bấm `F12`, vào tab *Elements*, chọn thẻ `<link>` của CSS rồi xoá nó. Trang trở về dạng thô: chữ đen trên nền trắng, không màu, không bố cục. Nếu ở dạng thô ấy trang vẫn đọc được từ trên xuống và người lạ vẫn hiểu thứ tự thông tin, cấu trúc HTML của bạn ổn. Nếu nó biến thành một mớ chữ không phân biệt được đâu là tiêu đề đâu là chú thích, bạn đang dùng CSS để bù cho HTML sai.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một lá đơn xin nghỉ học viết tay. Có chỗ ghi "Kính gửi", có chỗ ghi tên người viết, có phần lý do, có chữ ký cuối. Bạn viết bằng bút bi hay bút máy, chữ to hay nhỏ — không đổi việc lá đơn ấy vẫn là lá đơn, và bác văn thư vẫn biết tìm tên người viết ở đâu. HTML là phần "chỗ này là kính gửi, chỗ này là lý do, chỗ này là chữ ký". Cỡ chữ và màu mực là chuyện khác, và có một công cụ riêng lo việc đó.

## 4.2 Cấu trúc một tài liệu, và những dòng ai cũng chép mà không hiểu

Mọi trang HTML đều bắt đầu bằng cùng một khối. VS Code sinh ra nó cho bạn khi gõ `!` rồi nhấn `Tab`, và chính vì tiện như vậy nên phần lớn người viết chưa từng đọc nó. Ta đọc từng dòng.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Bao mat do — LostLink School</title>
  </head>
  <body>
    <h1>Bao mat do</h1>
  </body>
</html>
```

`<!doctype html>` không phải một thẻ HTML, mà là một tuyên bố gửi cho trình duyệt: "hãy đọc file này theo chuẩn HTML hiện hành". Thiếu nó, trình duyệt rơi vào **quirks mode** — chế độ giả lập hành vi của trình duyệt những năm hai nghìn để các trang cũ không vỡ. Trong quirks mode, cách tính kích thước một cái hộp khác đi, và bạn sẽ mất cả buổi tìm hiểu vì sao CSS của mình cho kết quả lệch. Bảy ký tự này miễn phí và tránh được một loại lỗi rất khó đoán.

`<html lang="vi">` là thẻ gốc bọc toàn bộ tài liệu. Thuộc tính `lang` khai báo ngôn ngữ của nội dung. Nghe như thủ tục, nhưng nó có ba hậu quả cụ thể: trình đọc màn hình chọn giọng đọc tiếng Việt thay vì đọc tiếng Việt bằng phát âm tiếng Anh; trình duyệt gợi ý dịch trang cho người nước ngoài; và các quy tắc ngắt dòng, dấu ngoặc kép của trình duyệt chuyển sang chuẩn tiếng Việt. Với LostLink, `lang="vi"` là mặc định, và khi làm i18n ở Chương 41 giá trị này sẽ đổi theo ngôn ngữ người dùng chọn.

`<head>` chứa mọi thứ **không hiện ra** trong vùng nội dung: tên trang, mô tả, đường dẫn tới file CSS, icon. `<body>` chứa mọi thứ hiện ra. Hai vùng này không lồng nhau và không hoán đổi cho nhau.

`<meta charset="utf-8" />` khai báo cách các byte trong file được diễn giải thành ký tự. **UTF-8** là bảng mã bao trọn mọi ký tự của mọi ngôn ngữ, gồm cả chữ có dấu tiếng Việt. Thiếu dòng này, trình duyệt đoán bảng mã, và khi đoán sai bạn sẽ thấy `Bá»‹ máº¥t Ä‘á»“` thay cho `Bị mất đồ`. Dòng này phải nằm trong 1024 byte đầu của file, nên hãy luôn đặt nó ngay sau `<head>`.

`<meta name="viewport" content="width=device-width, initial-scale=1" />` là dòng bí ẩn nhất với người mới, và nó chỉ có nghĩa trên điện thoại. Khi web mới lên di động, các trang đều được thiết kế cho màn hình máy tính, nên trình duyệt điện thoại tự nhận mình rộng 980 pixel rồi thu nhỏ cả trang lại cho vừa — kết quả là chữ bé li ti và người dùng phải chụm ngón tay để phóng. Dòng meta này nói: "đừng giả vờ nữa, hãy dùng đúng chiều rộng thật của thiết bị, và mở trang ở tỉ lệ một trên một". Thiếu nó, mọi công sức responsive ở Chương 5 sẽ không có tác dụng nào trên điện thoại.

`<title>` là chữ hiện trên tab trình duyệt, trong lịch sử duyệt web, và trong kết quả tìm kiếm Google. Viết cho người đang có mười lăm tab mở: đặt phần riêng biệt lên trước, tên hệ thống ra sau.

Về cú pháp chung: một thẻ mở `<p>` phải có thẻ đóng `</p>`, và nội dung nằm giữa. Một vài thẻ không có nội dung nên tự đóng, như `<meta>`, `<img>`, `<br>`, `<input>`; viết `<img ...>` hay `<img ... />` đều được. Thẻ có thể lồng nhau nhưng **không được cắt chéo**: `<p><strong>chu dam</strong></p>` là đúng, `<p><strong>chu dam</p></strong>` là sai, và trình duyệt sẽ tự sửa theo cách bạn không đoán được.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở VS Code, chọn *File > Open Folder*, trỏ vào `D:\PROJECTS\lostlink-school`. Trong khung Explorer bên trái, tạo thư mục `prototype`, rồi tạo file `bao-mat.html` bên trong. Gõ dấu `!` rồi nhấn `Tab` để VS Code sinh boilerplate, sau đó sửa lại cho khớp khối trên. Lưu bằng `Ctrl+S`. Để xem kết quả: nhấp chuột phải vào file trong Explorer của VS Code, chọn *Reveal in File Explorer*, rồi nhấp đúp vào file. Trình duyệt mở lên với địa chỉ bắt đầu bằng `file:///D:/PROJECTS/...` — không có server nào ở đây, trình duyệt đang đọc thẳng từ ổ đĩa. Mỗi lần sửa file, nhấn `Ctrl+S` rồi `F5` ở trình duyệt để xem lại.

## 4.3 Thẻ semantic: bảng tra thay cho `div`

`<div>` là thẻ không mang ý nghĩa gì. Nó tồn tại để bạn gom vài thứ lại thành một nhóm khi cần định dạng bằng CSS, và chỉ vậy. Vấn đề là `<div>` dùng được ở mọi chỗ, nên rất dễ dùng nó ở mọi chỗ — và một trang toàn `div` thì mọi công cụ không phải mắt người đều mù.

HTML có sẵn một bộ thẻ mang ý nghĩa cho những vai trò lặp đi lặp lại trên mọi trang web. Bảng dưới đây là bảng tra: cột trái là thứ bạn định viết, cột giữa là thứ nên viết, cột phải là cái bạn được thêm miễn phí khi viết đúng.

| Thay vì | Dùng | Vì được thêm |
|---|---|---|
| `<div class="header">` | `<header>` | Trình đọc màn hình gọi là "banner", nhảy tới được bằng phím tắt |
| `<div class="nav">` | `<nav>` | Được liệt kê trong danh sách vùng điều hướng của trang |
| `<div class="main">` | `<main>` | Chức năng "bỏ qua phần đầu, vào thẳng nội dung" hoạt động |
| `<div class="footer">` | `<footer>` | Được nhận là "contentinfo", tách khỏi nội dung chính |
| `<div class="post">` | `<article>` | Đơn vị nội dung độc lập, đứng riêng vẫn có nghĩa |
| `<div class="section">` | `<section>` | Một phần của trang, nên có tiêu đề riêng đi kèm |
| `<div class="sidebar">` | `<aside>` | Nội dung phụ, công cụ đọc có thể bỏ qua |
| `<div class="title">` | `<h1>` … `<h6>` | Cấu trúc mục lục của trang, dùng để điều hướng nhanh |
| `<div onclick="...">` | `<button>` | Bấm được bằng phím `Enter` và `Space`, tới được bằng `Tab` |
| `<span onclick="chuyen trang">` | `<a href="...">` | Mở tab mới được, copy link được, Google đi theo được |
| `<div class="list">` với các `<div>` con | `<ul>` và `<li>` | Trình đọc thông báo "danh sách, năm mục" trước khi đọc |
| `<div class="date">2026-03-15</div>` | `<time datetime="2026-03-15">` | Máy đọc được ngày ở dạng chuẩn, không phải đoán |
| `<div class="quote">` | `<blockquote>` | Được nhận là trích dẫn, có thể kèm nguồn bằng `cite` |
| `<div class="form">` | `<form>` | Nhấn `Enter` trong ô nhập là gửi, validation của trình duyệt bật |

Hai dòng đáng dừng lại lâu hơn. Dòng `<div onclick>` so với `<button>`: một `div` gắn sự kiện click chỉ hoạt động với chuột. Người dùng bàn phím không `Tab` tới nó được, nhấn `Enter` không kích hoạt, trình đọc màn hình không thông báo đó là thứ bấm được. Để `div` hành xử như `button`, bạn phải tự thêm `tabindex`, `role="button"`, và bắt cả hai phím `Enter` lẫn `Space` — bốn thứ mà `<button>` cho bạn miễn phí. Dòng `<span onclick>` so với `<a href>` cũng vậy: một link thật thì bấm giữa chuột mở tab mới được, chuột phải copy địa chỉ được, và Google đi theo được.

Khi nào `div` là đúng? Khi bạn thật sự chỉ cần một cái hộp để CSS bám vào, và không có thẻ semantic nào mô tả đúng vai trò của nó. Chuyện đó xảy ra thường xuyên và hoàn toàn bình thường. Sai lầm không phải là dùng `div`, mà là dùng `div` **trong khi có sẵn thẻ đúng**.

Về `<h1>` tới `<h6>`: chúng là mục lục của trang, không phải sáu cỡ chữ. Một trang nên có đúng một `<h1>`, và các cấp dưới không được nhảy cóc — sau `<h2>` là `<h3>`, không nhảy thẳng xuống `<h4>` chỉ vì `<h4>` trông nhỏ hơn cho vừa mắt. Muốn chữ nhỏ hơn, chỉnh bằng CSS.

> **DỪNG LẠI VÀ THỬ.** Năm phút. Mở một trang web tiếng Việt bất kỳ mà bạn hay vào. Nhấn `F12`, vào tab *Elements*, rồi dùng `Ctrl+F` trong khung đó tìm lần lượt `<main`, `<nav`, `<header`, `<article`. Đếm xem trang ấy dùng bao nhiêu thẻ semantic và bao nhiêu `div`. Sau đó thử nhấn `Tab` liên tục từ đầu trang: những chỗ có viền sáng hiện ra là những chỗ người dùng bàn phím tới được. Nếu bạn `Tab` mãi mà cái nút to đùng ở giữa trang không bao giờ được chọn, bạn vừa tìm thấy một `div onclick`.

## 4.4 Chữ, link, và ảnh

Phần nội dung của một trang phần lớn là ba thứ này.

Về chữ, `<p>` là một đoạn văn và là thẻ bạn dùng nhiều nhất. `<strong>` đánh dấu nội dung quan trọng, `<em>` đánh dấu nhấn giọng; chúng khác `<b>` và `<i>` ở chỗ hai thẻ sau chỉ nói "in đậm" và "in nghiêng" mà không nói vì sao, nên trình đọc màn hình không đổi ngữ điệu. `<ul>` là danh sách không thứ tự, `<ol>` là danh sách có thứ tự, và cả hai chỉ được chứa `<li>` làm con trực tiếp. `<br>` xuống dòng — dùng cho địa chỉ và thơ, không dùng để tạo khoảng cách giữa các đoạn, vì khoảng cách là việc của CSS.

Về link, `<a href="...">` là thứ làm nên chữ "HyperText" trong tên HTML.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<a href="/feed">Xem danh sach do that lac</a>
<a href="bao-nhat.html">Toi nhat duoc do</a>
<a href="https://github.com/lostlink/school" target="_blank" rel="noopener">Ma nguon</a>
<a href="tel:0901234567">Goi phong giam thi</a>
<a href="#lien-he">Nhay toi phan lien he</a>
```

Đường dẫn bắt đầu bằng `/` là **absolute path** — tính từ gốc website. Không có dấu `/` ở đầu là **relative path** — tính từ vị trí file hiện tại. `target="_blank"` mở tab mới, và khi dùng nó phải kèm `rel="noopener"` vì lý do bảo mật: thiếu thuộc tính này, trang được mở có thể can thiệp vào tab gốc qua đối tượng `window.opener`.

Có một lỗi về link rất phổ biến và đáng sửa ngay từ hôm nay: chữ hiển thị của link phải nói được nó dẫn tới đâu **khi đọc tách khỏi câu**. Trình đọc màn hình có chức năng liệt kê mọi link trên trang thành một danh sách; một danh sách gồm mười dòng "bấm vào đây" thì vô dụng hoàn toàn. Viết "Xem huong dan bao mat do" thay vì "Bam vao day de xem huong dan".

Về ảnh, `<img>` cần tối thiểu ba thuộc tính:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<img src="/images/ao-khoac-xanh.jpg"
     alt="Ao khoac gio mau xanh navy, co theu chu D o tui nguc trai"
     width="400" height="300" />
```

`src` là đường dẫn tới file ảnh. `width` và `height` là kích thước thật tính bằng pixel; chúng không khoá cứng kích thước hiển thị — CSS vẫn đổi được — nhưng cho trình duyệt biết trước tỉ lệ khung để chừa đúng chỗ trống trong lúc ảnh đang tải. Thiếu chúng, nội dung bên dưới bị đẩy xuống đột ngột khi ảnh tải xong, và người đang đọc mất dòng.

`alt` là **văn bản thay thế**, và nó bắt buộc. Bốn lý do, xếp theo mức độ quan trọng.

Thứ nhất, người khiếm thị dùng trình đọc màn hình không nhìn thấy ảnh; `alt` là toàn bộ những gì họ nhận được. Với LostLink, nơi ảnh chính là bằng chứng nhận dạng món đồ, một `alt` rỗng nghĩa là người khiếm thị không dùng được sản phẩm. Thứ hai, khi ảnh tải thất bại — mạng trường yếu, đường dẫn sai — trình duyệt hiện `alt` thay chỗ. Thứ ba, Google không nhìn được ảnh và dùng `alt` để hiểu ảnh chụp gì. Thứ tư, người dùng gói cước tiết kiệm có thể tắt ảnh hoàn toàn.

Viết `alt` cho đúng là một kỹ năng riêng. Mô tả **nội dung ảnh**, không mô tả rằng đó là ảnh: viết `alt="Ao khoac gio mau xanh navy"`, không viết `alt="Anh ao khoac"` — trình đọc màn hình đã tự nói chữ "hình ảnh" trước khi đọc `alt` rồi. Độ dài hợp lý là một câu. Và có đúng một trường hợp `alt` được để rỗng: khi ảnh thuần trang trí, không mang thông tin nào, ví dụ một hoạ tiết ở góc. Lúc đó viết `alt=""` — rỗng nhưng **phải có mặt** — để trình đọc màn hình bỏ qua hẳn. Xoá hẳn thuộc tính `alt` thì ngược lại: một số trình đọc sẽ đọc tên file, và người dùng nghe "i-em-gi gạch dưới hai không hai sáu chấm jay-peg".

## 4.5 Form: nơi tập trung nhiều lỗi nhất

Form là chỗ dữ liệu đi từ người dùng vào hệ thống, nên cũng là chỗ mọi sai sót đều đắt. Ta dựng dần form báo mất đồ của LostLink.

Khối nhỏ nhất là một cặp `<label>` và `<input>`:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<div class="truong">
  <label for="ten-do">Ten mon do</label>
  <input type="text" id="ten-do" name="tenDo" required
         maxlength="120" placeholder="Vi du: ao khoac gio mau xanh" />
</div>
```

Bốn thuộc tính đáng nhớ, mỗi cái làm một việc khác hẳn nhau.

`id` là định danh duy nhất của phần tử trong trang. `for` của `<label>` phải trùng với `id` này — đó là sợi dây nối nhãn với ô nhập. Khi nối đúng, bấm vào chữ "Ten mon do" sẽ đưa con trỏ vào ô nhập, và trình đọc màn hình đọc nhãn khi người dùng `Tab` tới ô. Nối sai hoặc không nối, người dùng bàn phím nghe thấy "ô nhập văn bản, trống" mà không biết phải nhập gì.

`name` là tên trường khi dữ liệu được gửi đi. `id` dành cho trình duyệt, `name` dành cho server — hai thứ khác nhau, và người mới hay đặt trùng rồi tưởng chúng là một. Trường nào không có `name` thì **không được gửi**, kể cả khi người dùng đã điền đầy đủ. Đây là một trong những lỗi im lặng khó chịu nhất với người mới: form gửi thành công, server nhận được, nhưng thiếu đúng một trường.

`required` bật validation của trình duyệt. `placeholder` là chữ mờ gợi ý bên trong ô, và nó **không thay thế được `<label>`** — chữ này biến mất ngay khi người dùng gõ chữ đầu tiên, nên ai bị phân tâm giữa chừng sẽ không còn biết ô này là ô gì. Dùng cả hai, hoặc chỉ dùng label.

Thuộc tính `type` của `<input>` quyết định rất nhiều thứ, đặc biệt trên điện thoại nơi mỗi type mở ra một bàn phím khác nhau.

| `type` | Dùng cho | Trình duyệt tự làm gì |
|---|---|---|
| `text` | Chữ ngắn bất kỳ | Không kiểm tra gì |
| `email` | Địa chỉ email | Kiểm tra có `@`, bàn phím điện thoại có sẵn `@` |
| `tel` | Số điện thoại | Mở bàn phím số, không tự kiểm tra định dạng |
| `number` | Số lượng, tuổi | Chỉ nhận số, có nút tăng giảm, dùng `min`/`max`/`step` |
| `date` | Ngày | Hiện lịch chọn ngày của hệ điều hành |
| `datetime-local` | Ngày và giờ | Hiện lịch kèm giờ, không kèm múi giờ |
| `url` | Địa chỉ web | Kiểm tra có dạng giao thức, bàn phím có `.com` |
| `password` | Mật khẩu | Che ký tự bằng dấu chấm |
| `search` | Ô tìm kiếm | Hiện nút xoá nhanh, bàn phím có phím "Tìm" |
| `file` | Tải ảnh lên | Mở hộp chọn file, lọc bằng `accept="image/*"` |
| `checkbox` | Chọn nhiều | Chỉ gửi khi được tích |
| `radio` | Chọn một trong nhiều | Các lựa chọn phải cùng `name` mới loại trừ nhau |

Ba loại điều khiển không phải `<input>` mà bạn cũng cần: `<textarea>` cho đoạn văn dài, `<select>` với các `<option>` bên trong cho danh sách chọn, và `<button>` cho nút bấm.

Nhóm các trường liên quan nhau bằng `<fieldset>` và `<legend>`:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<fieldset>
  <legend>Ban muon bao gi?</legend>
  <label><input type="radio" name="loai" value="LOST" checked /> Toi bi mat do</label>
  <label><input type="radio" name="loai" value="FOUND" /> Toi nhat duoc do</label>
</fieldset>
```

`<legend>` là tiêu đề của nhóm, và trình đọc màn hình đọc nó trước mỗi lựa chọn — nên người dùng nghe "Ban muon bao gi, toi bi mat do, nút chọn, một trong hai". Không có `<fieldset>`, họ chỉ nghe hai lựa chọn rời rạc không biết thuộc câu hỏi nào. Lưu ý ở đây `<label>` bọc luôn `<input>` bên trong, đó là cách nối thứ hai được chuẩn cho phép và tiện hơn với checkbox và radio.

Về validation của trình duyệt: chỉ với các thuộc tính `required`, `minlength`, `maxlength`, `min`, `max`, `pattern`, `type`, trình duyệt tự chặn việc gửi form và hiện bong bóng báo lỗi bằng tiếng Việt, không cần một dòng JavaScript nào.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<input type="tel" id="sdt" name="soDienThoai"
       pattern="0[0-9]{9}" required
       title="So dien thoai gom 10 chu so, bat dau bang 0" />
```

`pattern` nhận một biểu thức chính quy; ở đây nghĩa là "số 0, theo sau là đúng chín chữ số". `title` là thông báo hiện kèm khi không khớp — thiếu nó, người dùng chỉ nhận được câu chung chung "Vui lòng khớp với định dạng được yêu cầu" và không biết phải sửa gì.

> **CHẾ ĐỘ HỎNG.** Bạn điền form, bấm gửi, server nhận được nhưng thiếu đúng một trường. Dấu hiệu: các trường khác đều có giá trị, riêng một trường luôn rỗng hoặc không tồn tại. Kiểm tra theo thứ tự này. Một, trường đó có thuộc tính `name` không — thiếu `name` thì không bao giờ được gửi. Hai, nó có nằm **bên trong** cặp thẻ `<form>` không; một `<input>` đặt ngoài form trông giống hệt nhưng không thuộc form nào. Ba, nếu là `checkbox` thì nhớ rằng checkbox không tích sẽ không xuất hiện trong dữ liệu gửi đi — server phải hiểu "không có mặt" nghĩa là "không tích". Bốn, nếu là `radio` thì cả nhóm phải cùng một `name`; đặt khác `name` thì chúng không loại trừ nhau và bạn sẽ gửi đi nhiều giá trị.

> **ĐÁNH ĐỔI.** Validation của trình duyệt miễn phí, chạy tức thì, không cần JavaScript, và hoạt động ngay cả khi mạng chậm. Nhưng nó **không phải bảo mật**. Bất kỳ ai mở `F12` cũng xoá được thuộc tính `required` trong hai giây, hoặc gửi thẳng request tới server mà không đi qua trang của bạn. Vì vậy mọi dữ liệu vẫn phải được kiểm tra lại ở server — với LostLink, việc đó do Zod đảm nhiệm ở Chương 21. Cách nghĩ đúng: validation ở trình duyệt phục vụ **trải nghiệm** (báo lỗi ngay, đỡ một vòng gửi đi gửi lại), validation ở server phục vụ **tính đúng đắn**. Bỏ cái nào cũng được, nhưng bỏ cái thứ hai thì hệ thống của bạn không có gì bảo vệ.

## 4.6 Bảng: dùng cho dữ liệu, và chỉ cho dữ liệu

Có một thời người ta dựng cả bố cục trang web bằng `<table>`, vì đó là cách duy nhất xếp được nội dung thành cột. Thời đó đã qua từ lâu — Chương 5 sẽ cho bạn Flexbox và Grid. Bảng bây giờ chỉ dùng cho đúng một việc: dữ liệu hai chiều, tức là thứ có hàng và có cột, mà mỗi ô chỉ có nghĩa khi biết nó thuộc hàng nào cột nào.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<table>
  <caption>Do that lac da duoc tra lai trong thang 3</caption>
  <thead>
    <tr>
      <th scope="col">Mon do</th>
      <th scope="col">Noi nhat duoc</th>
      <th scope="col">Ngay tra</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">The hoc sinh</th>
      <td>San bong</td>
      <td><time datetime="2026-03-04">04/03</time></td>
    </tr>
    <tr>
      <th scope="row">Chia khoa xe dap</th>
      <td>Nha xe khu B</td>
      <td><time datetime="2026-03-11">11/03</time></td>
    </tr>
  </tbody>
</table>
```

Bốn chi tiết làm nên khác biệt giữa một bảng dùng được và một lưới ô vô nghĩa. `<caption>` là tiêu đề của bảng, đọc lên trước tiên để người dùng biết có nên nghe tiếp không. `<thead>` và `<tbody>` tách hàng tiêu đề khỏi hàng dữ liệu. `<th>` là ô tiêu đề, khác `<td>` là ô dữ liệu thường. Và `scope` nói tiêu đề ấy áp cho cả cột (`scope="col"`) hay cả hàng (`scope="row"`).

Vì sao `scope` đáng quan tâm? Vì người sáng mắt nhìn một ô ghi "04/03" là tự động liếc lên đầu cột thấy "Ngay tra" và liếc sang trái thấy "The hoc sinh". Trình đọc màn hình không liếc được; nó đọc tuần tự. Có `scope` đúng, nó đọc "The hoc sinh, Ngay tra, 04 tháng 3" — đủ ngữ cảnh trong một câu. Không có `scope`, người dùng nghe một chuỗi con số rời rạc.

## 4.7 Accessibility: bốn nguyên tắc POUR và bảy việc cụ thể

**Accessibility** — thường viết tắt là **a11y**, vì giữa chữ `a` và chữ `y` có mười một ký tự — là việc làm cho sản phẩm dùng được với người khuyết tật. Với LostLink School, đây không phải một mục cho đẹp hồ sơ. Một trường cấp ba vài nghìn học sinh gần như chắc chắn có học sinh khiếm thị, khiếm thính, hoặc có khó khăn vận động, và họ cũng mất đồ như mọi người khác.

Chuẩn quốc tế cho phần này là **WCAG (Web Content Accessibility Guidelines)**, và nó tổ chức quanh bốn nguyên tắc viết tắt thành **POUR**.

**Perceivable** — nhận biết được. Mọi thông tin phải tới được người dùng qua ít nhất một giác quan khả dụng. Ảnh cần `alt` cho người không nhìn được; video cần phụ đề cho người không nghe được; thông tin không được truyền tải **chỉ bằng màu sắc**, vì khoảng tám phần trăm nam giới bị mù màu ở mức nào đó. Một cái chấm đỏ nghĩa là "chưa tìm thấy" và chấm xanh nghĩa là "đã trả" thì với họ là hai chấm xám giống nhau; phải kèm chữ hoặc kèm hình dạng khác nhau.

**Operable** — thao tác được. Mọi việc làm được bằng chuột phải làm được bằng bàn phím. Người bị run tay, người dùng máy tính bằng công tắc, và cả người dùng bình thường nhưng chuột hết pin đều phụ thuộc vào điều này. Kèm theo là không được có bẫy bàn phím — chỗ mà `Tab` vào được nhưng không ra được — và không được có nội dung tự động chuyển động không tắt được.

**Understandable** — hiểu được. Ngôn ngữ trang được khai báo bằng `lang`. Nhãn nói rõ ô nhập cần gì. Thông báo lỗi nói rõ sai chỗ nào và sửa thế nào, không phải "Đã có lỗi xảy ra". Và giao diện hành xử nhất quán — cái nút ở góc phải trên luôn làm cùng một việc trên mọi trang.

**Robust** — bền vững. HTML đúng chuẩn để các công nghệ hỗ trợ hiện tại và tương lai đọc được. Đây chính là lý do sâu xa của toàn bộ mục 4.3: dùng thẻ semantic là cách rẻ nhất để đạt nguyên tắc này.

Bốn nguyên tắc trên trừu tượng. Bảy việc dưới đây thì không, và bạn làm được ngay hôm nay trên chính trang `bao-mat.html`.

Một, đặt `lang="vi"` trên thẻ `<html>`. Một dòng, không tốn gì, và nó quyết định giọng đọc của trình đọc màn hình.

Hai, mỗi `<img>` mang thông tin phải có `alt` mô tả nội dung; ảnh trang trí thì `alt=""` chứ không bỏ trống thuộc tính.

Ba, mỗi ô nhập phải có `<label>` nối bằng cặp `for` và `id`. Không dùng `placeholder` thay label.

Bốn, dùng đúng thẻ cho việc tương tác: `<button>` để làm gì đó, `<a href>` để đi đâu đó. Không gắn `onclick` vào `div`.

Năm, giữ thứ bậc heading không nhảy cóc, và mỗi trang có đúng một `<h1>`.

Sáu, thêm một **skip link** ở ngay đầu `<body>` — một link ẩn dẫn thẳng tới nội dung chính, để người dùng bàn phím không phải `Tab` qua hai mươi mục menu ở mỗi trang:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<a class="skip-link" href="#noi-dung">Bo qua, vao thang noi dung chinh</a>
```

Bảy, tự kiểm bằng bàn phím. Bỏ tay khỏi chuột, nhấn `Tab` từ đầu trang tới cuối. Ba câu hỏi: bạn có luôn **nhìn thấy** mình đang ở đâu không; thứ tự di chuyển có khớp với thứ tự đọc bằng mắt không; và mọi thứ bấm được bằng chuột có tới được bằng bàn phím không. Bài kiểm này mất hai phút và bắt được phần lớn lỗi a11y nghiêm trọng.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink School, thuộc tính `lang` không nằm trong một file `.html` viết tay mà nằm ở `src/app/layout.tsx` — file layout gốc của Next.js App Router, nơi có thẻ `<html>` duy nhất bọc toàn bộ ứng dụng (cây thư mục ở `_meta/PROJECT_BRIEF.md`, mục 3). Khi làm i18n ở Chương 41, giá trị đó chuyển thành `vi` hoặc `en` tuỳ ngôn ngữ người dùng chọn. Skip link cũng đặt trong file này, ngay đầu `<body>`, vì nó phải là phần tử đầu tiên nhận focus trên **mọi** trang. Cả `PROJECT_BRIEF.md` mục 5 lẫn danh sách definition of done đều ghi rõ "a11y AA" — tức mức AA của WCAG — là yêu cầu bắt buộc của dự án, không phải mục tuỳ chọn.

## 4.8 Metadata và Open Graph: những gì máy đọc được từ trang của bạn

Phần `<head>` chứa thông tin dành cho máy. Ba nhóm đáng biết.

Nhóm thứ nhất là metadata cơ bản cho công cụ tìm kiếm:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<title>Bao mat do — LostLink School</title>
<meta name="description"
      content="Bao mat do that lac tai truong. Dien mo ta, chon vi tri, he thong tu ghep noi voi nguoi nhat duoc." />
<link rel="canonical" href="https://lostlink.school/bao-mat" />
```

`<meta name="description">` là đoạn chữ Google hiện dưới tiêu đề trong kết quả tìm kiếm. Google không bắt buộc dùng nó, nhưng viết tử tế thì thường nó dùng. Độ dài hợp lý khoảng một trăm năm mươi ký tự. `<link rel="canonical">` khai báo địa chỉ chính thức của trang, dùng khi cùng một nội dung tới được bằng nhiều đường dẫn — nó nói với Google "đừng coi đây là nội dung trùng lặp, bản chính là địa chỉ này".

Nhóm thứ hai là **Open Graph** — bộ thuộc tính do Facebook đề xuất và giờ được gần như mọi ứng dụng nhắn tin dùng chung. Khi bạn dán một link vào Zalo, Messenger, Discord hay Slack, ứng dụng đó gửi một request tới địa chỉ ấy, đọc các thẻ `og:` trong `<head>`, và dựng ra khung xem trước.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<meta property="og:type" content="website" />
<meta property="og:url" content="https://lostlink.school/bao-mat" />
<meta property="og:title" content="Bao mat do — LostLink School" />
<meta property="og:description"
      content="Nhat duoc khong con la chuyen may man. Tra lai tro thanh dieu de dang." />
<meta property="og:image" content="https://lostlink.school/og/bao-mat.png" />
<meta property="og:locale" content="vi_VN" />
<meta name="twitter:card" content="summary_large_image" />
```

Ba điểm dễ sai. `og:image` **phải là địa chỉ tuyệt đối đầy đủ**, bắt đầu bằng `https://` — đường dẫn tương đối kiểu `/og/bao-mat.png` không hoạt động, vì máy chủ của Zalo không biết nó tương đối so với đâu. Kích thước ảnh nên là 1200×630 pixel, tỉ lệ mà phần lớn nền tảng cắt gọn. Và các nền tảng đều **cache** kết quả đọc được — bản sao giữ lại để lần sau không phải đọc lại — nên sau khi sửa thẻ `og:`, khung xem trước vẫn hiện bản cũ; muốn cập nhật ngay phải dùng công cụ debug của nền tảng đó.

Nhóm thứ ba là icon và theme:

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="theme-color" content="#0f172a" />
```

`theme-color` đổi màu thanh trạng thái trên trình duyệt di động, một chi tiết nhỏ nhưng làm trang trông như một ứng dụng thật thay vì một trang web mở trong khung trình duyệt.

## 4.9 Ghép lại: trang báo mất đồ hoàn chỉnh

Dưới đây là toàn bộ file, chạy được bằng cách lưu rồi nhấp đúp. Chưa có CSS nên nó trông thô — đó là chủ ý, để bạn thấy đúng thứ HTML một mình làm được. Chương 5 sẽ đắp giao diện lên chính file này.

```html
<!-- lostlink-school/prototype/bao-mat.html -->
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Bao mat do — LostLink School</title>
    <meta name="description"
          content="Bao mat do that lac tai truong. Dien mo ta, chon vi tri, he thong tu ghep noi voi nguoi nhat duoc." />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://lostlink.school/bao-mat" />
    <meta property="og:title" content="Bao mat do — LostLink School" />
    <meta property="og:description"
          content="Nhat duoc khong con la chuyen may man. Tra lai tro thanh dieu de dang." />
    <meta property="og:image" content="https://lostlink.school/og/bao-mat.png" />
    <meta property="og:locale" content="vi_VN" />
    <meta name="theme-color" content="#0f172a" />
  </head>

  <body>
    <a class="skip-link" href="#noi-dung">Bo qua, vao thang noi dung chinh</a>

    <header>
      <p class="thuong-hieu">LostLink School</p>
      <nav aria-label="Dieu huong chinh">
        <ul>
          <li><a href="index.html">Trang chu</a></li>
          <li><a href="feed.html">Do that lac</a></li>
          <li><a href="bao-mat.html" aria-current="page">Bao mat do</a></li>
          <li><a href="bao-nhat.html">Bao nhat duoc</a></li>
        </ul>
      </nav>
    </header>

    <main id="noi-dung">
      <h1>Bao mat do</h1>
      <p>
        Dien cang chi tiet cang de tim lai. He thong se tu doi chieu mo ta cua ban
        voi nhung mon do dang duoc giu tai phong giam thi.
      </p>

      <form action="/api/items" method="post" enctype="multipart/form-data">
        <fieldset>
          <legend>Thong tin mon do</legend>

          <p>
            <label for="ten-do">Ten mon do</label><br />
            <input type="text" id="ten-do" name="tenDo" required
                   maxlength="120" placeholder="Vi du: ao khoac gio mau xanh" />
          </p>

          <p>
            <label for="mo-ta">Mo ta chi tiet</label><br />
            <textarea id="mo-ta" name="moTa" rows="4" required minlength="20"
                      placeholder="Dac diem rieng: vet xuoc, hinh dan, chu ky, do cu moi..."></textarea>
          </p>

          <p>
            <label for="danh-muc">Danh muc</label><br />
            <select id="danh-muc" name="danhMuc" required>
              <option value="">-- Chon danh muc --</option>
              <option value="DOCUMENT">Giay to, the hoc sinh</option>
              <option value="ELECTRONICS">Thiet bi dien tu</option>
              <option value="CLOTHING">Quan ao, mu non</option>
              <option value="STATIONERY">Do dung hoc tap</option>
              <option value="KEY">Chia khoa</option>
              <option value="OTHER">Khac</option>
            </select>
          </p>

          <p>
            <label for="mau">Mau chu dao</label><br />
            <input type="color" id="mau" name="mau" value="#1e3a8a" />
          </p>
        </fieldset>

        <fieldset>
          <legend>Mat o dau, luc nao</legend>

          <p>
            <label for="vi-tri">Vi tri</label><br />
            <select id="vi-tri" name="viTri" required>
              <option value="">-- Chon vi tri --</option>
              <option value="SAN-TRUONG">San truong</option>
              <option value="NHA-XE-A">Nha xe khu A</option>
              <option value="NHA-XE-B">Nha xe khu B</option>
              <option value="THU-VIEN">Thu vien</option>
              <option value="CANTEEN">Can tin</option>
              <option value="PHONG-HOC">Phong hoc</option>
            </select>
          </p>

          <p>
            <label for="thoi-diem">Thoi diem mat (uoc luong)</label><br />
            <input type="datetime-local" id="thoi-diem" name="thoiDiem" required />
          </p>
        </fieldset>

        <fieldset>
          <legend>Lien he</legend>

          <p>
            <label for="ho-ten">Ho va ten</label><br />
            <input type="text" id="ho-ten" name="hoTen" required
                   autocomplete="name" />
          </p>

          <p>
            <label for="lop">Lop</label><br />
            <input type="text" id="lop" name="lop" required
                   pattern="[0-9]{2}[A-Z][0-9]{1,2}"
                   title="Vi du: 11A2" placeholder="11A2" />
          </p>

          <p>
            <label for="sdt">So dien thoai</label><br />
            <input type="tel" id="sdt" name="soDienThoai" required
                   pattern="0[0-9]{9}" autocomplete="tel"
                   title="So dien thoai gom 10 chu so, bat dau bang 0" />
          </p>

          <p>
            <label for="anh">Anh mon do (neu co)</label><br />
            <input type="file" id="anh" name="anh" accept="image/*" multiple />
          </p>

          <p>
            <label>
              <input type="checkbox" name="dongY" value="co" required />
              Toi dong y cho phep hien thong tin lien he voi nguoi nhat duoc mon do nay
            </label>
          </p>
        </fieldset>

        <p>
          <button type="submit">Gui bao mat do</button>
          <button type="reset">Xoa het</button>
        </p>
      </form>

      <section aria-labelledby="tieu-de-gan-day">
        <h2 id="tieu-de-gan-day">Da tra lai gan day</h2>
        <table>
          <caption>Nhung mon do da ve dung chu trong thang 3</caption>
          <thead>
            <tr>
              <th scope="col">Mon do</th>
              <th scope="col">Noi nhat duoc</th>
              <th scope="col">Ngay tra</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">The hoc sinh</th>
              <td>San bong</td>
              <td><time datetime="2026-03-04">04/03</time></td>
            </tr>
            <tr>
              <th scope="row">Chia khoa xe dap</th>
              <td>Nha xe khu B</td>
              <td><time datetime="2026-03-11">11/03</time></td>
            </tr>
            <tr>
              <th scope="row">May tinh Casio fx-580</th>
              <td>Thu vien tang 2</td>
              <td><time datetime="2026-03-19">19/03</time></td>
            </tr>
          </tbody>
        </table>
      </section>
    </main>

    <footer id="lien-he">
      <p>Phong giam thi — day nha A, tang tret. Dien thoai noi bo 102.</p>
      <p>
        <small>LostLink School — du an hoc tap. Ma nguon dat tren GitHub.</small>
      </p>
    </footer>
  </body>
</html>
```

Đọc theo cụm. Phần `<head>` là toàn bộ mục 4.2 và 4.8 gộp lại: khai báo bảng mã, viewport, tiêu đề, mô tả, và bộ Open Graph để link dán vào Zalo hiện tử tế.

Dòng skip link ngay sau `<body>` là phần tử đầu tiên nhận focus khi người dùng nhấn `Tab`, đúng theo việc thứ sáu ở mục 4.7. Bây giờ nó hiện rõ ràng và hơi xấu; Chương 5 sẽ giấu nó đi và chỉ cho hiện khi được focus.

Khối `<header>` chứa `<nav>` với thuộc tính `aria-label="Dieu huong chinh"` — nhãn này giúp phân biệt khi một trang có nhiều vùng `<nav>`. Link tới trang hiện tại mang `aria-current="page"`, để trình đọc màn hình thông báo "trang hiện tại" thay vì để người dùng bấm vào chính chỗ họ đang đứng.

Phần `<form>` chia làm ba `<fieldset>` theo ba nhóm câu hỏi. Thuộc tính `method="post"` nghĩa là dữ liệu đi trong thân request chứ không nằm trên thanh địa chỉ — bắt buộc với dữ liệu cá nhân. `enctype="multipart/form-data"` là bắt buộc khi form có `<input type="file">`; thiếu nó, trình duyệt chỉ gửi **tên file** chứ không gửi nội dung ảnh, và đây là một lỗi rất hay gặp mà thông báo lỗi không hề gợi ý.

Trong nhóm liên hệ, `autocomplete="name"` và `autocomplete="tel"` cho phép trình duyệt điền sẵn từ thông tin đã lưu — một tiện ích nhỏ tiết kiệm nhiều thao tác trên điện thoại. Ô lớp dùng `pattern` để buộc đúng định dạng kiểu `11A2`, kèm `title` giải thích khi sai.

Phần `<section>` cuối dùng `aria-labelledby` trỏ tới `id` của thẻ `<h2>` bên trong, nên trình đọc màn hình biết vùng này tên là "Da tra lai gan day". Đây là cách chuẩn để đặt tên cho một `<section>` mà không phải viết nhãn hai lần.

Lưu file, nhấp đúp, và thử ba việc: bấm vào chữ "Ten mon do" xem con trỏ có nhảy vào ô nhập không; bấm nút gửi khi form còn trống xem bong bóng báo lỗi hiện ở đâu; gõ `123` vào ô số điện thoại rồi bấm gửi xem thông báo trong `title` có hiện không. Ba việc đó là toàn bộ mục 4.5 đang chạy trước mắt bạn, không cần một dòng JavaScript nào.

> **DỪNG LẠI VÀ THỬ.** Năm phút. Trong file vừa lưu, xoá thuộc tính `for="ten-do"` ở thẻ `<label>` đầu tiên, lưu, tải lại trang, rồi bấm vào chữ "Ten mon do". Con trỏ không nhảy vào ô nữa. Khôi phục lại, rồi thử xoá `enctype="multipart/form-data"` khỏi thẻ `<form>` — giao diện không đổi gì cả, và đó chính là lý do lỗi này khó tìm. Cuối cùng, đổi `type="tel"` thành `type="text"` rồi mở trang trên điện thoại (hoặc bật chế độ giả lập điện thoại bằng `F12` rồi `Ctrl+Shift+M`): bàn phím số biến mất.

## 4.10 Tự kiểm tra

Trả lời không nhìn lại sách.

Giải thích bằng một câu vì sao `<h1>Bao mat do</h1>` và một `<div>` có CSS làm chữ to đậm là hai thứ khác nhau, dù trên màn hình chúng giống hệt.

Nêu chính xác hậu quả của việc bỏ ba dòng sau, mỗi dòng một hậu quả: `<!doctype html>`, `<meta charset="utf-8">`, `<meta name="viewport" ...>`.

`id` và `name` của một `<input>` phục vụ hai đối tượng khác nhau. Đối tượng nào dùng cái nào, và điều gì xảy ra nếu quên `name`?

Bạn có một ảnh hoa văn trang trí ở góc trang, không mang thông tin gì. Viết `alt` thế nào là đúng, và vì sao xoá hẳn thuộc tính `alt` lại tệ hơn?

Kể tên bốn nguyên tắc POUR và cho mỗi nguyên tắc một ví dụ vi phạm cụ thể trong một trang báo mất đồ.

Vì sao `<div onclick="...">` là lựa chọn kém so với `<button>`? Liệt kê ba thứ `<button>` cho bạn miễn phí.

Form của bạn có `<input type="file">` nhưng server chỉ nhận được tên file, không có nội dung ảnh. Thiếu thuộc tính gì, ở thẻ nào?

Trình duyệt đã chặn form khi thiếu trường `required` rồi. Vì sao vẫn phải kiểm tra lại ở server? Nêu một cách cụ thể để vượt qua validation của trình duyệt.

Trong một bảng dữ liệu, `scope="col"` và `scope="row"` khác nhau ra sao, và ai là người được lợi từ chúng?

Bạn dán link trang báo mất đồ vào Zalo nhưng khung xem trước không có ảnh. Nêu hai nguyên nhân thường gặp nhất.

## 4.11 Prompt cho chương này

### Prompt 1 — Soát accessibility cho một file HTML

```text
# ROLE
Ban la chuyen gia accessibility, quen thuoc voi WCAG 2.2 muc AA va cach
trinh doc man hinh NVDA doc mot trang HTML.

# CONTEXT
Du an: LostLink School — web app bao mat do cho truong THPT Viet Nam,
nguoi dung chinh la hoc sinh 15-18 tuoi, phan lon truy cap bang dien thoai
Android tam trung, mang wifi truong khong on dinh.
Yeu cau du an ghi ro: dat WCAG muc AA.
Duoi day la toan bo noi dung file prototype/bao-mat.html cua toi:

<<<DAN TOAN BO FILE HTML VAO DAY>>>

# GOAL
Liet ke moi loi accessibility trong file tren, xep theo muc do nghiem trong,
va voi moi loi dua ra doan HTML da sua de toi thay the truc tiep.

# CONSTRAINTS
- Chi sua HTML. KHONG de xuat them JavaScript, khong de xuat thu vien ngoai.
- Khong doi cau truc trang, khong doi ten class, khong doi thu tu cac section.
- Khong de xuat dung thuoc tinh ARIA khi da co the HTML gốc lam duoc viec do.
- Bo qua moi van de thuoc ve mau sac va tuong phan (file nay chua co CSS).

# RULES
1. Moi loi trinh bay theo dung 4 dong: VI TRI (so dong hoac ten the),
   TIEU CHI WCAG bi vi pham, HAU QUA voi nguoi dung cu the, CACH SUA.
2. Xep theo 3 muc: CHAN (nguoi dung khong hoan thanh duoc tac vu),
   CAN TRO (hoan thanh duoc nhung rat kho), NEN SUA.
3. Neu mot the da dung dung roi, KHONG liet ke no ra.
4. Neu khong tim thay loi nao o muc CHAN, noi ro dieu do thay vi bia them loi.

# OUTPUT
Mot bang tom tat so loi theo tung muc, sau do cac muc chi tiet.
Moi doan HTML sua nam trong khoi code rieng, dong dau la comment
"<!-- lostlink-school/prototype/bao-mat.html -->".
Khong giai thich WCAG la gi, khong ke lai noi dung file.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Moi <img> co alt phu hop voi vai tro (noi dung hay trang tri) chua?
- [ ] Moi input/select/textarea co label noi bang for/id chua?
- [ ] Thu bac heading co nhay coc khong, co dung mot h1 khong?
- [ ] Co the tuong tac nao chi dung duoc bang chuot khong?
- [ ] Co de xuat nao dung ARIA de thay cho the HTML gốc san co khong?
```

**Vì sao prompt này viết như vậy.** Chỗ `<<<DAN TOAN BO FILE HTML VAO DAY>>>` là bắt buộc: nếu bạn chỉ mô tả "trang tôi có một form báo mất đồ", mô hình sẽ liệt kê những lỗi accessibility phổ biến nói chung, phần lớn không có trong file bạn — và bạn mất thời gian đi tìm lỗi không tồn tại. Dòng "khong de xuat dung ARIA khi da co the HTML gốc lam duoc" chặn đúng một thói quen sai lệch rất phổ biến: rắc `role="button"` và `aria-label` lên khắp nơi trong khi chỉ cần đổi `div` thành `button`; nguyên tắc đầu tiên của chuẩn ARIA là "không dùng ARIA còn hơn dùng sai". Dòng bỏ qua màu sắc là cách khoanh phạm vi cho khớp thực tế — file chưa có CSS, nên mọi nhận xét về tương phản đều là suy đoán. Quy tắc số 4 cho mô hình quyền nói "không có lỗi nghiêm trọng nào", vì nếu không, mô hình có xu hướng luôn tìm ra thứ gì đó để đáp ứng kỳ vọng, kể cả phải phóng đại. Và ba mức phân loại ở quy tắc số 2 biến một danh sách hai mươi mục thành một thứ tự làm việc: sửa mức CHAN trước, mức NEN SUA để cuối.

### Prompt 2 — Sinh khung HTML cho một trang mới của LostLink

```text
# ROLE
Ban la frontend engineer viet HTML semantic, khong dung framework,
uu tien tinh nang san co cua trinh duyet hon la JavaScript.

# CONTEXT
Du an LostLink School. Toi da co file prototype/bao-mat.html (trang bao
mat do) voi cau truc: skip link, header chua nav, main, footer.
Bay gio toi can trang thu hai: prototype/bao-nhat.html — danh cho nguoi
NHAT DUOC do, khong phai nguoi mat do.
Khac biet nghiep vu: nguoi nhat duoc phai khai bao them tinh trang luu giu
mon do, gom 3 lua chon — dang giu tai cho (WITH_FINDER), da nop phong
giam thi (AT_OFFICE), da tra cho chu (RETURNED).
Chua co CSS. File phai mo duoc bang cach nhay doi trong File Explorer.

# GOAL
Tao toan bo noi dung file prototype/bao-nhat.html, cau truc song song voi
bao-mat.html de sau nay dung chung mot file CSS.

# CONSTRAINTS
- HTML thuan, khong CSS inline, khong the <style>, khong the <script>.
- Moi chu tieng Viet trong file viet KHONG DAU (terminal va editor cua toi
  chua cau hinh xong font).
- Khong dung the <div> khi co the semantic tuong duong.
- Khong dung placeholder de thay cho <label>.
- Giu nguyen ten cac muc trong nav va cau truc header/main/footer nhu
  bao-mat.html.

# RULES
1. Truong tinh trang luu giu dung <fieldset> + <legend> + radio cung name,
   value dung dung 3 chuoi WITH_FINDER, AT_OFFICE, RETURNED.
2. Moi input phai co: id, name, label noi bang for, va thuoc tinh validation
   phu hop (required / pattern / maxlength / accept).
3. Form dung method="post" va enctype="multipart/form-data".
4. Co skip link o dau body, tro toi id cua the main.
5. Dung mot the h1 duy nhat.

# OUTPUT
Mot khoi code duy nhat chua toan bo file, dong dau tien la comment
"<!-- lostlink-school/prototype/bao-nhat.html -->".
Sau khoi code, liet ke toi da 5 dong ghi chu ve nhung cho khac
bao-mat.html. Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] File co mo truc tiep bang trinh duyet ma khong can server khong?
- [ ] Co the <div> nao co the thay bang the semantic khong?
- [ ] 3 radio tinh trang co cung thuoc tinh name khong?
- [ ] Co con chu tieng Viet co dau nao sot lai khong?
- [ ] Cau truc header/main/footer co khop voi bao-mat.html khong?
```

**Vì sao prompt này viết như vậy.** Phần CONTEXT nói rõ trang mới phải **song song về cấu trúc** với trang đã có, vì mục tiêu thật không phải là có thêm một file mà là hai file dùng chung được một bộ CSS ở Chương 5; nếu không nói, mô hình sẽ tự sáng tác một cấu trúc khác và bạn sẽ phải viết CSS hai lần. Ba giá trị `WITH_FINDER`, `AT_OFFICE`, `RETURNED` được ghi nguyên văn vì chúng khớp với enum `StorageState` trong domain model của dự án; để mô hình tự đặt tên là gieo sẵn một lần sửa tay ở Chương 13. Ràng buộc "khong the `<script>`" giữ chương này đúng phạm vi — Đức chưa học JavaScript, và một file trả về đầy JavaScript sẽ khiến bạn dán vào rồi không hiểu nổi một nửa. Dòng "viet KHONG DAU" là ràng buộc về môi trường thật của bạn, và nó minh hoạ một điều đáng nhớ về prompt: mô hình không biết máy bạn cấu hình ra sao, mọi giới hạn của môi trường đều phải nói ra. Cuối cùng, mục EVALUATION lặp lại đúng những ràng buộc dễ bị bỏ quên nhất giữa chừng một câu trả lời dài — mô hình càng viết dài càng dễ quên yêu cầu ở đầu, và checklist đặt ở cuối là cách kéo nó quay lại.

### Prompt 3 — Chọn thẻ HTML đúng cho một mô tả giao diện

```text
# ROLE
Bạn là người chọn thẻ HTML. Bạn chọn theo ý nghĩa của nội dung, không chọn theo
hình dáng nó sẽ hiện ra.

# CONTEXT
Tôi đang học HTML ngữ nghĩa. Tôi đã biết: cấu trúc một trang, các thẻ block và
inline, header/nav/main/section/article/aside/footer, heading theo bậc, danh
sách, bảng, form và label, thuộc tính alt, bốn nguyên tắc POUR.
Tôi đang dựng một trang cho LostLink School và mô tả giao diện bằng lời như sau:

<<<
[mô tả từng khối trên trang, từ trên xuống, bằng tiếng Việt bình thường]
>>>

# GOAL
Có một khung HTML dùng đúng thẻ cho từng khối, đọc được bằng trình đọc màn hình,
và tôi hiểu vì sao mỗi thẻ được chọn.

# CONSTRAINTS
- Không dùng `<div>` hay `<span>` khi có thẻ ngữ nghĩa phù hợp. Nếu buộc phải
  dùng `<div>`, giải thích tại sao không có thẻ nào khác hợp.
- Không viết CSS. Không thêm class trang trí. Chỉ HTML.
- Đúng một `<h1>` trên trang. Các heading còn lại không được nhảy bậc.
- Mỗi ô nhập liệu phải có `<label>` gắn bằng `for` và `id`. Không dùng
  placeholder thay cho label.
- Mỗi `<img>` phải có `alt`. Nếu ảnh chỉ để trang trí thì `alt=""`, và nói rõ vì
  sao bạn coi nó là trang trí.

# RULES
1. Xuất HTML trước, giải thích sau. Không xen giải thích vào giữa code.
2. Trong code, mỗi khối lớn mở đầu bằng một comment HTML ghi tên khối theo đúng
   chữ tôi dùng trong mô tả.
3. Phần giải thích viết thành bảng ba cột: khối, thẻ đã chọn, lý do trong một câu.
4. Nếu mô tả của tôi mơ hồ ở chỗ nào, liệt kê chỗ đó ở cuối và nói bạn đã hiểu
   theo nghĩa nào.
5. Không thêm khối nào tôi không nhắc tới, kể cả khi trang trông sẽ thiếu.

# OUTPUT
Một code block HTML hoàn chỉnh từ `<!doctype html>` tới `</html>`. Sau đó một
bảng ba cột. Sau đó một mục "Chỗ tôi phải tự hiểu", kể cả khi nó rỗng.

# EVALUATION
- [ ] Chỉ có đúng một `<h1>`
- [ ] Không heading nào nhảy bậc, ví dụ h2 rồi tới h4
- [ ] Mọi input đều có label gắn đúng bằng for và id
- [ ] Mọi img đều có alt
- [ ] Số khối trong HTML bằng số khối trong mô tả của tôi, không thừa
- [ ] Mỗi `<div>` còn lại đều có lý do đi kèm
```

**Vì sao prompt này viết như vậy.** Câu mở đầu ở `ROLE` — "chọn theo ý nghĩa của nội dung, không chọn theo hình dáng" — là toàn bộ nội dung Chương 4 nén lại một dòng, và nó cần nằm ngay đầu prompt vì thói quen mặc định của mô hình khi sinh HTML là bọc mọi thứ trong `<div>` rồi để CSS lo phần còn lại. Ràng buộc "nếu buộc phải dùng `<div>`, giải thích tại sao" không cấm `<div>` — có những chỗ nó đúng — mà bắt mỗi lần dùng phải là một quyết định chứ không phải phản xạ. Quy tắc số 5, "không thêm khối nào tôi không nhắc tới", chặn một hành vi rất hay gặp: bạn xin một form, nhận về cả một trang có header, footer, phần giới thiệu và ba nút mạng xã hội, và giờ bạn phải đọc hết để tìm phần mình cần. Mục "Chỗ tôi phải tự hiểu" ở cuối biến sự mơ hồ trong mô tả của bạn thành thứ nhìn thấy được — đó cũng chính là cách bạn học viết mô tả rõ hơn ở lần sau. Còn danh sách `EVALUATION` chép đúng những lỗi accessibility phổ biến nhất, nên bạn tự chấm được trong ba mươi giây mà không cần chạy công cụ nào.

## 4.12 Nếu bị kẹt

Mở file bằng nhấp đúp nhưng trình duyệt hiện toàn bộ mã nguồn thay vì trang web. File đang có phần mở rộng sai, thường là `bao-mat.html.txt` vì Windows ẩn phần mở rộng thật. Trong File Explorer, vào tab *View*, tích ô *File name extensions*, rồi đổi tên file lại cho đúng.

Chữ tiếng Việt hiện thành `Báº¡n` hoặc một dãy dấu hỏi. Hai nguyên nhân. Một, thiếu `<meta charset="utf-8" />` — thêm vào ngay sau `<head>`. Hai, file được lưu bằng bảng mã khác; trong VS Code nhìn góc dưới bên phải thanh trạng thái, nếu không phải `UTF-8` thì bấm vào đó, chọn *Save with Encoding*, chọn *UTF-8*.

Sửa file, lưu, nhưng trình duyệt không đổi gì. Bạn quên nhấn `Ctrl+S`, hoặc trình duyệt đang dùng bản cache. Nhấn `Ctrl+F5` để tải lại bỏ qua cache.

Bấm nút gửi form mà không thấy gì xảy ra, hoặc trang báo lỗi không tìm thấy địa chỉ. Đúng như dự kiến: `action="/api/items"` trỏ tới một server chưa tồn tại. Ở chương này bạn chỉ cần form hiện đúng và validation chạy đúng; phần nhận dữ liệu sẽ có ở Chương 21.

Bố cục trang lệch hẳn so với hình trong sách, mọi thứ dồn về bên trái và chữ rất nhỏ. Chưa có CSS thì trang trông như vậy là đúng. Chương 5 lo phần này.

Trình đọc màn hình đọc "ô nhập văn bản, trống" mà không đọc tên trường. `for` của `<label>` không khớp `id` của `<input>`. Kiểm tra từng cặp — sai chính tả một ký tự là đủ để mất liên kết, và trình duyệt không báo lỗi gì.

Một thẻ mở mà quên đóng khiến phần còn lại của trang biến mất hoặc thụt vào lạ lùng. Trong VS Code, đặt con trỏ vào một thẻ và nhấn `Ctrl+Shift+P` rồi gõ `Fold`, hoặc nhìn cột thụt lề bên trái — chỗ thụt lề đột ngột sai thường là chỗ thiếu thẻ đóng. Cách chắc chắn hơn là dán file vào trình kiểm tra tại `validator.w3.org`, nó chỉ đúng dòng.

Ảnh không hiện, chỉ thấy một khung vỡ kèm chữ. Đường dẫn trong `src` sai. Nhớ rằng đường dẫn tính từ vị trí file HTML, và Windows không phân biệt hoa thường trong tên file nhưng máy chủ Linux thì có — `Ao-Khoac.jpg` và `ao-khoac.jpg` chạy trên máy bạn nhưng hỏng sau khi deploy ở Chương 46.

Nếu vẫn kẹt, hãy làm một việc hơi phản trực giác: tạo một file HTML mới trống, chép vào đúng khối boilerplate ở mục 4.2, kiểm tra nó chạy, rồi chép dần từng phần của file cũ sang. Chín trên mười lần bạn sẽ tìm ra chỗ hỏng trước khi chép xong.

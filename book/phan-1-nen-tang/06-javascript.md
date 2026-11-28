# Chương 6 — JavaScript: ngôn ngữ làm cho trang web biết cử động

> **Sau chương này bạn làm được gì**
> - Chạy được JavaScript ở ba nơi khác nhau: Console của trình duyệt, một file `.js` nhúng vào trang HTML, và Node trên máy bạn.
> - Viết được hàm nhận vào một mảng đồ thất lạc và trả về đúng những món khớp với ô tìm kiếm.
> - Dùng thành thạo mười hai method của mảng để lọc, sắp xếp, đếm và gom nhóm dữ liệu mà không cần viết vòng lặp thủ công.
> - Gọi một API thật bằng `fetch`, chờ kết quả bằng `async/await`, và xử lý khi API trả về lỗi.
> - Nối JavaScript vào trang HTML đã dựng ở Chương 4–5: gõ vào ô tìm kiếm thì danh sách trên trang đổi theo.
> - Đọc được một stack trace và chỉ đúng dòng code gây lỗi.
>
> **Bạn cần có trước:** Chương 1 (terminal), Chương 4 (HTML), Chương 5 (CSS), Node đã cài theo Chương 03 của phần Mở đầu.   **Thời gian ước lượng:** 300–420 phút, chia làm ba buổi.

Ở hành lang tầng một trường Đức có một tấm bảng gỗ. Trên đó dán những mẩu giấy viết tay: "Nhặt được một chiếc chìa khoá xe đạp ở sân sau, ai mất liên hệ lớp 11A3". Tấm bảng làm đúng một việc — hiển thị. Nó không biết sắp xếp mẩu giấy mới lên trên, không biết gom những mẩu nói về chìa khoá vào một chỗ, và tuyệt đối không biết trả lời câu hỏi "có mẩu nào nhắc tới thư viện không".

Muốn làm được ba việc đó, phải có một người đứng cạnh tấm bảng. Người ấy đọc từng mẩu giấy, hiểu nội dung, rồi gỡ ra dán lại theo yêu cầu của người đến hỏi. Trang HTML bạn viết ở Chương 4 là tấm bảng gỗ. CSS ở Chương 5 quyết định mẩu giấy to nhỏ ra sao, màu gì, xếp thành mấy cột. Còn JavaScript chính là người đứng cạnh bảng.

Đây là chương đầu tiên trong sách bạn gặp một ngôn ngữ lập trình thật sự, nên hai mục đầu sẽ đi rất chậm. Chậm không phải vì nội dung khó, mà vì nếu bỏ qua một mắt xích ở đây thì mọi chương sau đều lung lay. HTML và CSS là ngôn ngữ mô tả: bạn nói "tôi muốn cái này màu xanh" và trình duyệt làm theo. JavaScript là ngôn ngữ ra lệnh: bạn nói "lấy danh sách này, bỏ những món đã trả rồi, sắp theo thời gian, rồi vẽ mười món đầu lên trang". Khác biệt giữa mô tả và ra lệnh là khác biệt lớn nhất bạn sẽ vượt qua trong cả Phần 1.

Ví dụ xuyên suốt chương này là một mảng dữ liệu đồ thất lạc của LostLink School. Bắt đầu từ tám món đồ viết tay, kết thúc bằng một trang web gõ vào là lọc được. Mọi thứ ở giữa — biến, hàm, mảng, bất đồng bộ — đều phục vụ đúng mục tiêu đó.

---

## 6.1 Ba nơi chạy JavaScript, và vì sao phải biết cả ba

JavaScript ra đời năm 1995 để chạy trong trình duyệt. Hai mươi năm sau nó chạy được cả ngoài trình duyệt, trên máy chủ, trong công cụ dòng lệnh, thậm chí trên vi điều khiển. Với bạn lúc này, ba nơi sau là đủ, và mỗi nơi phục vụ một mục đích khác nhau.

### Nơi thứ nhất — Console của trình duyệt

Mở Microsoft Edge hoặc Google Chrome, nhấn phím `F12`. Một khung công cụ hiện lên. Chọn tab **Console**. Bạn sẽ thấy một dấu nhắc `>`. Gõ vào đó:

```js
// gõ trực tiếp vào Console của trình duyệt, không lưu thành file
2 + 3
```

Nhấn `Enter`. Console in ra `5`.

Console là chỗ thử một dòng lệnh nhanh nhất mà loài người từng làm ra. Không cần tạo file, không cần lưu, không cần cài gì. Bạn gõ, nó chạy, nó in kết quả ngay dòng dưới. Suốt chương này, mỗi khi gặp một đoạn code ngắn không nói rõ file, bạn cứ dán thẳng vào Console.

Có một điểm dễ gây bối rối ở lần đầu. Console in ra hai loại thứ: **giá trị trả về** của dòng bạn vừa gõ, và **thứ bạn chủ động in ra** bằng `console.log`. Thử gõ hai dòng sau:

```js
// gõ trực tiếp vào Console của trình duyệt
console.log('xin chào')
```

Console hiện `xin chào`, rồi hiện thêm một dòng `undefined` màu nhạt hơn. Dòng nhạt đó là giá trị trả về của `console.log` — hàm này in ra màn hình chứ không trả về gì, và "không trả về gì" trong JavaScript có tên riêng là `undefined`. Đừng hoảng khi thấy nó.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở trình duyệt, nhấn `F12`, chọn tab Console. Nếu khung công cụ mở ra nhưng không thấy tab Console, nhấn `Esc` một lần hoặc tìm dấu `>>` ở cuối hàng tab. Muốn xoá hết màn hình Console, gõ `clear()` rồi `Enter`, hoặc nhấn `Ctrl` + `L`.

### Nơi thứ hai — một file `.js` gắn vào trang HTML

Console tiện cho một dòng, nhưng bạn không thể xây một trang web bằng cách gõ lại mọi thứ mỗi lần mở máy. Code thật sống trong file.

Ở Chương 4 và 5 bạn đã có thư mục `hoc-web/` chứa `index.html` và `style.css`. Bây giờ thêm một file thứ ba.

```html
<!-- hoc-web/index.html — chỉ trích phần cuối của thẻ body -->
    <script src="app.js"></script>
  </body>
</html>
```

```js
// hoc-web/app.js
console.log('File app.js đã chạy');
```

Mở `index.html` bằng trình duyệt, nhấn `F12`, sang tab Console. Bạn thấy dòng `File app.js đã chạy`. Trình duyệt đã đọc file HTML từ trên xuống, gặp thẻ `<script>`, tải file `app.js` về và chạy nó.

Thẻ `<script>` đặt ngay trước `</body>` chứ không đặt trên `<head>`. Lý do rất cụ thể: trình duyệt đọc HTML theo thứ tự từ trên xuống, và khi nó gặp `<script>` thì nó dừng việc dựng trang lại để chạy đoạn code đó. Nếu code của bạn muốn tìm một thẻ `<ul>` nằm phía dưới mà thẻ đó chưa được dựng, code sẽ không tìm thấy gì. Đặt script ở cuối là cách đơn giản nhất để tránh chuyện đó. Ở mục 6.14 bạn sẽ gặp một cách khác gọn hơn.

### Nơi thứ ba — Node trên máy bạn

Node là một chương trình chạy JavaScript mà không cần trình duyệt. Bạn đã cài nó ở Chương 03 phần Mở đầu. Mở PowerShell, đi vào thư mục `hoc-web`, rồi gõ:

```powershell
# chạy trong thư mục hoc-web/
node app.js
```

Terminal in ra `File app.js đã chạy`. Cùng một file, cùng một dòng code, nhưng lần này không có trình duyệt nào tham gia.

Vì sao cần Node khi đã có trình duyệt? Vì từ Chương 9 trở đi, phần lớn code của LostLink School sẽ chạy trên máy chủ chứ không chạy trên máy học sinh. Máy chủ không có cửa sổ, không có tab, không có Console. Nó chỉ có Node. Tập chạy code bằng Node từ bây giờ là tập đúng thói quen về sau.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng một công thức nấu ăn viết trên giấy. Công thức tự nó không nấu được gì — phải có một người cầm nó lên và làm theo. Trình duyệt là một người đầu bếp, Node là một người đầu bếp khác. Cùng đọc một công thức, nhưng người thứ nhất đứng trong bếp của khách còn người thứ hai đứng trong bếp của nhà hàng. Cùng công thức, khác căn bếp, nên có vài nguyên liệu chỉ bếp này có mà bếp kia không.

Ba nơi này khác nhau ở chỗ nào? Trình duyệt cho bạn truy cập vào trang web đang mở — các thẻ HTML, thanh địa chỉ, bàn phím, chuột. Node cho bạn truy cập vào máy tính — file trên ổ đĩa, kết nối mạng, biến môi trường. Phần lõi của ngôn ngữ thì giống hệt nhau ở cả ba: biến, hàm, mảng, vòng lặp. Chín mươi phần trăm chương này chạy được ở cả ba nơi.

---

## 6.2 Biến: đặt tên cho một giá trị

Một biến là một cái tên gắn vào một giá trị. Giống như bác bảo vệ dán mẩu giấy "Ngăn 12 — kính cận gọng đen" lên một ngăn tủ: sau đó chỉ cần nói "ngăn 12" là cả trường hiểu đang nói tới cái gì.

Trong JavaScript hiện đại có hai từ khoá để tạo biến: `const` và `let`. Có một từ khoá thứ ba tên là `var`, và bạn sẽ không dùng nó.

```js
// hoc-web/bien.js
const tenTruong = 'THPT Nguyễn Du';
let soDoDangMat = 12;

soDoDangMat = 13;
console.log(tenTruong, soDoDangMat);
```

Chạy `node bien.js`, terminal in ra `THPT Nguyễn Du 13`.

Khác biệt giữa hai từ khoá nằm ở một câu: **`const` không cho gán lại, `let` thì cho.** Thử thêm dòng này vào cuối file:

```js
// hoc-web/bien.js — dòng gây lỗi có chủ đích
tenTruong = 'THPT Lê Quý Đôn';
```

Node dừng lại và in `TypeError: Assignment to constant variable.` — gán lại vào một biến hằng. Trình chạy từ chối, và đó chính là điều bạn muốn. Nếu một cái tên chỉ nên trỏ tới một giá trị duy nhất từ đầu tới cuối chương trình, hãy để máy giữ lời hứa đó thay bạn.

Quy ước làm việc trong LostLink School, và cũng là quy ước của phần lớn dự án JavaScript hiện nay: **mặc định dùng `const`, chỉ đổi sang `let` khi bạn thật sự cần gán lại giá trị.** Không phải vì `const` nhanh hơn — hai cái nhanh như nhau. Lý do là khi đọc lại code sau ba tuần, thấy `const` bạn biết ngay giá trị này không đổi ở đâu nữa, và bớt được một thứ phải theo dõi trong đầu.

Có một hiểu nhầm rất phổ biến cần dọn ngay. `const` khoá **cái tên**, không khoá **nội dung**. Với một object hay một mảng, bạn vẫn sửa được bên trong:

```js
// hoc-web/bien.js
const doNhatDuoc = { title: 'Chìa khoá xe đạp', location: 'Sân sau' };
doNhatDuoc.location = 'Phòng giám thị';   // hợp lệ, sửa bên trong
console.log(doNhatDuoc.location);          // Phòng giám thị

// doNhatDuoc = {};                        // không hợp lệ, gán lại cái tên
```

Nghĩ theo hình ảnh cái tủ: `const` hàn chặt tấm biển tên vào cánh tủ, nhưng không khoá cửa tủ. Bạn vẫn bỏ thêm đồ vào và lấy đồ ra được.

Còn `var`? `var` là cách khai báo biến của JavaScript đời đầu, và nó có hai hành vi lạ mà mục 6.7 sẽ mổ xẻ: nó không tôn trọng ranh giới của khối `{ }`, và nó cho phép khai báo lại cùng một tên hai lần mà không báo lỗi. Cả hai đều là nguồn của những lỗi rất khó tìm. Từ năm 2015 ngôn ngữ đã có `let` và `const` để thay thế. Bạn sẽ vẫn gặp `var` trong code cũ trên Internet, nên cần nhận ra mặt nó, nhưng đừng viết thêm dòng `var` nào nữa.

> **ĐÁNH ĐỔI.** Quy tắc "mặc định `const`" đôi khi làm code dài hơn một chút. Khi cộng dồn một con số qua nhiều bước, bạn buộc phải dùng `let` và ai đó sẽ thấy phiền. Cái giá phải trả nhỏ hơn cái được: mỗi biến `let` trong file là một lời nhắc rằng giá trị này có thể đã bị đổi ở dòng nào đó phía dưới, và người đọc phải đi tìm. Càng ít `let`, càng ít thứ phải đi tìm. Trường hợp duy nhất nên dùng `let` mà không do dự là biến đếm trong vòng lặp và biến tích luỹ kết quả.

Về cách đặt tên: JavaScript quy ước viết theo kiểu `camelCase` — chữ đầu thường, mỗi từ tiếp theo viết hoa chữ cái đầu, không dấu cách, không gạch dưới. `soDoDangMat` đúng, `so_do_dang_mat` sai quy ước, `SoDoDangMat` dành cho một thứ khác bạn sẽ gặp sau. Tên biến trong LostLink School viết bằng tiếng Anh — `lostItems`, `foundAt`, `reporterId` — vì đó là quy ước ghi trong Project Brief. Trong chương này tôi dùng lẫn tiếng Việt ở vài chỗ để bạn đọc dễ hơn, nhưng từ Chương 17 khi bắt đầu dựng dự án thật thì mọi tên đều là tiếng Anh.

---

## 6.3 Kiểu dữ liệu: bảy loại giá trị đơn và một loại gộp

Mỗi giá trị trong JavaScript thuộc về một kiểu. Kiểu quyết định giá trị đó làm được gì: cộng được hay không, có `.length` hay không, so sánh ra sao.

Có hai nhóm lớn. Nhóm thứ nhất gọi là **primitive** — giá trị đơn, không tách nhỏ ra được nữa. Nhóm thứ hai là **object** — gói nhiều giá trị lại thành một.

Bảy kiểu primitive, kèm ví dụ lấy từ dữ liệu đồ thất lạc:

| Kiểu | Ví dụ | Dùng cho gì trong LostLink |
|---|---|---|
| `string` | `'Áo khoác đồng phục'` | Tiêu đề món đồ, mô tả, tên vị trí |
| `number` | `12`, `3.5`, `-1` | Số điểm khớp, số lượt xem |
| `boolean` | `true`, `false` | Món đồ đã có ảnh chưa, đã được duyệt chưa |
| `null` | `null` | Chỗ này cố ý để trống — chưa ai nhận món đồ |
| `undefined` | `undefined` | Chưa từng được gán giá trị nào |
| `bigint` | `9007199254740993n` | Số nguyên rất lớn, bạn hầu như không cần |
| `symbol` | `Symbol('id')` | Khoá đặc biệt, bạn hầu như không cần |

Năm kiểu đầu là toàn bộ những gì bạn dùng trong chín mươi chín phần trăm trường hợp. Hai kiểu cuối liệt kê ở đây để bạn không giật mình khi gặp tên chúng ở tài liệu.

Muốn biết một giá trị thuộc kiểu nào, dùng `typeof`:

```js
// hoc-web/kieu.js
console.log(typeof 'Chìa khoá xe đạp');  // string
console.log(typeof 12);                   // number
console.log(typeof true);                 // boolean
console.log(typeof undefined);            // undefined
console.log(typeof null);                 // object  ← sai, nhưng không sửa được
```

Dòng cuối là một lỗi có từ phiên bản JavaScript đầu tiên năm 1995. `null` không phải object, nhưng `typeof null` trả về `'object'`. Người ta đã định sửa nhiều lần rồi thôi, vì sửa sẽ làm hỏng vô số trang web đang chạy. Bạn chỉ cần nhớ nó là một ngoại lệ và đi tiếp.

Khác biệt giữa `null` và `undefined` gây bối rối cho hầu hết người mới, nên phân biệt cho rõ. `undefined` nghĩa là *chưa ai đụng vào chỗ này*. `null` nghĩa là *có người đã đặt vào đây một cái trống có chủ ý*. Trong LostLink School, một món đồ vừa được đăng có `claimedBy` là `null` — chưa ai nhận, và đó là trạng thái bình thường. Còn nếu bạn gõ nhầm `item.clamedBy` thì kết quả là `undefined` — không có trường nào tên như vậy cả. Phân biệt được hai thứ này giúp bạn đọc lỗi nhanh hơn nhiều.

### Chuỗi và ba cách viết

```js
// hoc-web/chuoi.js
const a = 'Chìa khoá xe đạp';
const b = "Chìa khoá xe đạp";
const c = `Chìa khoá xe đạp`;
```

Ba dòng cho ra kết quả giống nhau. Nháy đơn và nháy kép tương đương, chọn một kiểu rồi giữ nguyên trong cả dự án. LostLink School dùng nháy đơn.

Loại thứ ba, dùng dấu backtick, gọi là **template literal** — chuỗi cho phép nhúng giá trị vào giữa. Đây là loại bạn sẽ dùng nhiều nhất:

```js
// hoc-web/chuoi.js
const title = 'Chìa khoá xe đạp';
const location = 'Sân sau';
const dong = `Nhặt được ${title} ở ${location}`;
console.log(dong);   // Nhặt được Chìa khoá xe đạp ở Sân sau
```

Mọi thứ nằm trong `${ }` được tính ra trước rồi mới ghép vào chuỗi. Bên trong `${ }` viết được cả biểu thức, không chỉ tên biến: `${soLuot + 1}` hoàn toàn hợp lệ. Template literal còn xuống dòng được mà không cần ký tự đặc biệt nào, nên nó là công cụ chính khi bạn dựng một đoạn HTML bằng JavaScript ở mục 6.13.

Một chuỗi có sẵn rất nhiều method. Bốn cái dùng hằng ngày:

```js
// hoc-web/chuoi.js
const s = '  Chìa Khoá Xe Đạp  ';
console.log(s.trim());               // 'Chìa Khoá Xe Đạp' — cắt khoảng trắng hai đầu
console.log(s.trim().toLowerCase()); // 'chìa khoá xe đạp'
console.log(s.includes('Khoá'));     // true — có chứa không
console.log(s.trim().split(' '));    // [ 'Chìa', 'Khoá', 'Xe', 'Đạp' ]
```

Chú ý một điểm quan trọng: `s.trim()` **không sửa** biến `s`. Nó trả về một chuỗi mới. Chuỗi trong JavaScript là bất biến, mọi method đều trả bản mới chứ không đổi bản gốc. Muốn giữ kết quả thì phải gán vào một biến.

> **TỪ HỆ THỐNG THẬT.** Chuỗi tiếng Việt là nguồn rắc rối lớn nhất của matching engine trong LostLink School. "Chìa khoá", "chìa khóa" và "CHIA KHOA" là ba chuỗi khác nhau với máy, dù người đọc thấy như một. File `app/src/lib/text-vi.ts` tồn tại đúng để giải quyết chuyện đó: nó hạ chữ thường, bỏ dấu, chuẩn hoá khoảng trắng trước khi so sánh. Chương 23 sẽ viết file đó từng dòng một.

---

## 6.4 Toán tử, và cái bẫy nổi tiếng nhất của JavaScript

Toán tử số học không có gì bất ngờ: `+` cộng, `-` trừ, `*` nhân, `/` chia, `%` lấy phần dư. Toán tử `%` hữu ích hơn vẻ ngoài của nó — `i % 2 === 0` là cách kiểm tra một số có chẵn hay không, dùng để tô màu xen kẽ các dòng trong bảng.

Có một chỗ dễ vấp: dấu `+` làm hai việc khác nhau tuỳ theo hai bên là gì.

```js
// hoc-web/toantu.js
console.log(3 + 4);       // 7    — cộng số
console.log('3' + '4');   // '34' — nối chuỗi
console.log('3' + 4);     // '34' — có một bên là chuỗi, JavaScript nối chuỗi
console.log('3' - 4);     // -1   — dấu trừ không nối chuỗi được, nên nó đổi '3' thành số
```

Bốn dòng này gói gọn toàn bộ vấn đề mà JavaScript nổi tiếng: **ép kiểu ngầm** — khi hai bên khác kiểu, ngôn ngữ tự đổi một bên rồi mới tính. Đôi khi nó đoán đúng ý bạn. Nhiều lần nó đoán sai, và bạn mất một buổi tối.

### `==` và `===`

JavaScript có hai toán tử so sánh bằng nhau, và khác biệt giữa chúng là thứ bạn phải nhớ suốt đời.

Toán tử `===` so sánh **nghiêm ngặt**: hai giá trị bằng nhau khi và chỉ khi cùng kiểu và cùng nội dung. Toán tử `==` so sánh **lỏng**: nếu hai bên khác kiểu, nó ép một bên sang kiểu của bên kia rồi mới so.

Bảng sau là kết quả thật, tự bạn dán vào Console kiểm tra được từng dòng:

| Biểu thức | `==` | `===` |
|---|---|---|
| `0 == '0'` | `true` | `false` |
| `0 == ''` | `true` | `false` |
| `0 == false` | `true` | `false` |
| `'0' == ''` | `false` | `false` |
| `null == undefined` | `true` | `false` |
| `null == 0` | `false` | `false` |
| `NaN == NaN` | `false` | `false` |
| `[] == false` | `true` | `false` |
| `[] == ''` | `true` | `false` |
| `[1] == 1` | `true` | `false` |

Nhìn cột giữa. `0 == ''` cho `true` và `0 == '0'` cũng cho `true`, nhưng `'0' == ''` lại cho `false`. Một quan hệ bằng nhau bình thường phải có tính bắc cầu: nếu a bằng b và a bằng c thì b bằng c. Toán tử `==` phá vỡ tính bắc cầu ấy. Không có cách nào ghi nhớ luật của nó bằng trực giác, chỉ có cách tra bảng.

Vì thế quy tắc rất ngắn: **luôn dùng `===` và `!==`, không bao giờ dùng `==` và `!=`.** Ngoại lệ duy nhất mà một số dự án chấp nhận là `x == null`, vì nó bắt cả `null` lẫn `undefined` trong một lần viết. LostLink School không dùng cả ngoại lệ đó — nó viết rõ `x === null || x === undefined`, hoặc dùng `??` mà mục 6.9 sẽ giới thiệu.

Hai dòng đáng chú ý thêm. `NaN == NaN` cho `false`. `NaN` là kết quả của một phép tính số không ra số, ví dụ `Number('abc')`. Nó không bằng chính nó, nên muốn kiểm tra thì dùng `Number.isNaN(x)`. Và `[] == false` cho `true` là một chuỗi ép kiểu ba bước mà không ai nên phải đi qua trong đầu.

### Toán tử logic

`&&` là "và", `||` là "hoặc", `!` là "phủ định". Điều đáng nói không phải ý nghĩa mà là giá trị chúng trả về.

```js
// hoc-web/toantu.js
console.log(true && 'xong');   // 'xong'  — không phải true
console.log(false && 'xong');  // false
console.log('' || 'mặc định'); // 'mặc định'
console.log('abc' || 'mặc định'); // 'abc'
```

`&&` trả về vế trái nếu vế trái là falsy, ngược lại trả vế phải. `||` làm điều ngược lại. Chúng trả về **một trong hai giá trị**, không phải `true`/`false`. Tính chất này được dùng khắp nơi để đặt giá trị mặc định, và mục 6.13 sẽ dùng nó để chỉ vẽ một phần giao diện khi có dữ liệu.

Từ **falsy** cần định nghĩa. Khi JavaScript cần một giá trị đúng-sai mà bạn đưa cho nó thứ khác, nó quy về `true` hoặc `false`. Có đúng tám giá trị được quy về `false`: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Mọi thứ còn lại là truthy — kể cả `'0'`, kể cả `[]`, kể cả `{}`. Mảng rỗng là truthy, đây là chỗ vấp thường xuyên: `if (danhSach)` luôn đúng kể cả khi danh sách rỗng. Muốn kiểm tra rỗng phải viết `if (danhSach.length > 0)`.

> **DỪNG LẠI VÀ THỬ.** Mở Console, dán từng dòng trong bảng `==` ở trên vào và tự kiểm chứng. Sau đó thử đoán trước rồi mới chạy sáu biểu thức này: `'' == 0`, `'  ' == 0`, `[] == 0`, `[0] == false`, `null >= 0`, `null > 0`. Hai dòng cuối cho kết quả trái ngược nhau và đó là một trong những chỗ kỳ lạ nhất của ngôn ngữ. Năm phút thử trực tiếp có giá trị hơn mười phút đọc giải thích.

---

## 6.5 Câu điều kiện và vòng lặp

### `if` / `else if` / `else`

```js
// hoc-web/dieukien.js
const status = 'MATCHED';

if (status === 'RETURNED') {
  console.log('Món đồ đã về với chủ.');
} else if (status === 'MATCHED') {
  console.log('Hệ thống tìm thấy một món khớp, chờ xác nhận.');
} else if (status === 'ACTIVE') {
  console.log('Đang tìm chủ.');
} else {
  console.log('Trạng thái khác: ' + status);
}
```

Máy kiểm tra từng nhánh theo thứ tự từ trên xuống, chạy nhánh đầu tiên đúng, rồi bỏ qua toàn bộ phần còn lại. Nhánh `else` cuối cùng là lưới an toàn cho những trường hợp bạn chưa nghĩ tới, và nên có mặt gần như mọi lúc.

Có một cách viết ngắn cho trường hợp chỉ chọn giữa hai giá trị, gọi là **toán tử ba ngôi**:

```js
// hoc-web/dieukien.js
const kind = 'LOST';
const nhan = kind === 'LOST' ? 'Đồ bị mất' : 'Đồ nhặt được';
console.log(nhan);   // Đồ bị mất
```

Đọc là: nếu điều kiện trước dấu `?` đúng thì lấy giá trị trước dấu `:`, sai thì lấy giá trị sau. Dùng cho những lựa chọn ngắn gọn như trên thì rất tốt. Đừng lồng ba tầng ba ngôi vào nhau — lúc đó `if` dễ đọc hơn nhiều.

### `for...of` — vòng lặp bạn dùng nhiều nhất

```js
// hoc-web/vonglap.js
const viTri = ['Sân sau', 'Thư viện', 'Căng tin', 'Phòng thể chất'];

for (const noi of viTri) {
  console.log('Đang kiểm tra:', noi);
}
```

Đọc thành lời: "với mỗi phần tử trong mảng `viTri`, gọi nó là `noi`, rồi làm việc bên trong khối". Không cần biến đếm, không cần lo chạy quá giới hạn mảng.

Vẫn còn một dạng vòng lặp cổ điển bạn sẽ gặp trong code cũ:

```js
// hoc-web/vonglap.js
for (let i = 0; i < viTri.length; i++) {
  console.log(i, viTri[i]);
}
```

Ba phần trong ngoặc: khởi tạo biến đếm, điều kiện tiếp tục, cách tăng sau mỗi vòng. Dạng này chỉ nên dùng khi bạn thật sự cần chỉ số `i`. Chú ý phần tử đầu tiên có chỉ số `0` chứ không phải `1` — đây là quy ước của gần như mọi ngôn ngữ lập trình, và nó gây nhầm lẫn đúng một tuần rồi thành phản xạ.

Hai từ khoá điều khiển vòng lặp: `break` thoát hẳn khỏi vòng, `continue` bỏ qua lượt hiện tại và sang lượt kế tiếp.

```js
// hoc-web/vonglap.js
for (const noi of viTri) {
  if (noi === 'Căng tin') continue;   // bỏ qua căng tin
  if (noi === 'Phòng thể chất') break; // gặp phòng thể chất thì dừng hẳn
  console.log(noi);
}
// in ra: Sân sau, Thư viện
```

Thực tế, từ mục 6.8 trở đi bạn sẽ viết rất ít vòng lặp thủ công. Các method của mảng làm cùng việc đó với code ngắn hơn và ít chỗ sai hơn. Vòng lặp `for` vẫn cần khi bạn phải dừng giữa chừng hoặc khi công việc mỗi vòng có tác động ra bên ngoài.

---

## 6.6 Hàm: đóng gói một việc và đặt tên cho nó

Một hàm là một đoạn code có tên, nhận vào vài giá trị, làm một việc, rồi trả ra kết quả. Hình ảnh gần nhất là cái máy xay sinh tố ở căng tin: bỏ hoa quả vào, bấm nút, lấy ly nước ra. Bạn không cần biết bên trong lưỡi dao quay thế nào.

### Bốn cách viết, và hai cách bạn thật sự dùng

```js
// hoc-web/ham.js

// Cách 1 — function declaration
function tinhSoNgay(reportedAt) {
  const moc = new Date(reportedAt).getTime();
  const bayGio = Date.now();
  return Math.floor((bayGio - moc) / (1000 * 60 * 60 * 24));
}

// Cách 2 — arrow function gán vào const
const tinhSoNgay2 = (reportedAt) => {
  const moc = new Date(reportedAt).getTime();
  return Math.floor((Date.now() - moc) / 86400000);
};

// Cách 3 — arrow function một dòng, trả về ngầm
const gapDoi = (n) => n * 2;

// Cách 4 — arrow function trả về object, phải bọc ngoặc tròn
const taoTom = (item) => ({ id: item.id, title: item.title });

console.log(gapDoi(21));                       // 42
console.log(taoTom({ id: 'itm_1', title: 'Ô', color: 'ĐEN' }));
```

Cách 1 và cách 2 làm cùng một việc và trong chương này bạn coi chúng như nhau. Có một khác biệt về `this` mà bạn chưa cần tới, và một khác biệt về hoisting mà mục 6.7 sẽ nói.

Cách 3 đáng chú ý: khi thân hàm chỉ có một biểu thức, bỏ được cả cặp `{ }` lẫn từ khoá `return`. Giá trị của biểu thức tự động trở thành giá trị trả về. Cách viết này làm cho code dùng `map` và `filter` ở mục 6.8 ngắn đi rất nhiều.

Cách 4 là một cái bẫy. Nếu bạn viết `(item) => { id: item.id }` thì JavaScript hiểu cặp `{ }` là thân hàm chứ không phải object, và hàm trả về `undefined`. Bọc object trong ngoặc tròn là cách nói "đây là một giá trị, không phải một khối lệnh".

Quy ước của LostLink School: dùng arrow function cho hàm ngắn truyền vào method của mảng, dùng `function` cho hàm ở cấp cao nhất của file có tên rõ ràng. Đây là quy ước tuỳ ý, không phải chân lý. Chọn một kiểu và giữ nhất quán quan trọng hơn chọn kiểu nào.

### Tham số mặc định

```js
// hoc-web/ham.js
function motTa(item, doDaiToiDa = 60) {
  if (item.title.length <= doDaiToiDa) return item.title;
  return item.title.slice(0, doDaiToiDa - 1) + '…';
}

console.log(motTa({ title: 'Áo khoác đồng phục size M màu xanh than' }));
console.log(motTa({ title: 'Áo khoác đồng phục size M màu xanh than' }, 15));
```

Nếu người gọi không truyền tham số thứ hai, `doDaiToiDa` nhận giá trị `60`. Tham số mặc định chỉ có tác dụng khi giá trị truyền vào là `undefined` — truyền `null` vào thì nó vẫn là `null`, không rơi về mặc định. Chi tiết nhỏ này gây bối rối một lần rồi thôi.

### Rest và spread — cùng ba dấu chấm, hai việc ngược nhau

```js
// hoc-web/ham.js

// rest: gom nhiều tham số rời thành một mảng
function ghepNhan(...phanNhan) {
  return phanNhan.filter(Boolean).join(' · ');
}
console.log(ghepNhan('Áo khoác', 'XANH', 'Sân sau'));  // Áo khoác · XANH · Sân sau

// spread: rải một mảng ra thành nhiều giá trị rời
const cu = ['Sân sau', 'Thư viện'];
const moi = [...cu, 'Căng tin'];
console.log(moi);   // [ 'Sân sau', 'Thư viện', 'Căng tin' ]

// spread với object: sao chép rồi ghi đè vài trường
const item = { id: 'itm_1', title: 'Ô gấp', status: 'ACTIVE' };
const daTra = { ...item, status: 'RETURNED' };
console.log(daTra); // { id: 'itm_1', title: 'Ô gấp', status: 'RETURNED' }
console.log(item.status); // ACTIVE — bản gốc không đổi
```

Ba dấu chấm nằm ở **danh sách tham số của hàm** là rest: gom lại. Ba dấu chấm nằm **trong một mảng hoặc object đang được dựng** là spread: rải ra. Cùng một ký hiệu, vị trí quyết định ý nghĩa.

Bốn dòng cuối của ví dụ trên là một pattern bạn sẽ viết hàng trăm lần từ Chương 8 trở đi. React yêu cầu không sửa trực tiếp dữ liệu cũ mà phải tạo bản mới, và `{ ...item, status: 'RETURNED' }` chính là cách tạo bản mới ngắn gọn nhất.

---

## 6.7 Scope, hoisting và closure

Ba khái niệm này trả lời cùng một câu hỏi: **một cái tên có nghĩa ở những chỗ nào trong chương trình.**

### Scope — vùng nhìn thấy được

```js
// hoc-web/scope.js
const tenTruong = 'THPT Nguyễn Du';   // scope của cả file

function inBaoCao() {
  const dong = `Báo cáo của ${tenTruong}`;   // nhìn thấy tenTruong
  console.log(dong);
}

inBaoCao();
// console.log(dong);   // ReferenceError: dong is not defined
```

Biến khai báo bằng `let` hoặc `const` chỉ sống trong cặp `{ }` gần nhất bao quanh nó. Bên trong nhìn ra được ngoài, bên ngoài không nhìn vào được trong. Giống như trong một phòng học nhìn ra hành lang thì thấy, đứng ngoài hành lang nhìn vào ngăn bàn thì không.

Đây chính là chỗ `var` khác `let`. Biến `var` không tôn trọng khối `{ }` của `if` hay `for`, nó chỉ tôn trọng ranh giới của hàm:

```js
// hoc-web/scope.js
if (true) {
  var a = 1;
  let b = 2;
}
console.log(a);   // 1        — var rò ra ngoài khối
// console.log(b); // ReferenceError — let ở lại trong khối
```

Một biến rò ra ngoài chỗ nó thuộc về là mầm của những lỗi mà bạn tìm cả buổi không ra. Đó là lý do thứ nhất để bỏ `var`.

### Hoisting — chuyện gì xảy ra trước khi dòng đầu tiên chạy

Trước khi chạy một file, JavaScript quét qua toàn bộ file một lượt và ghi nhận mọi khai báo. Cơ chế này tên là **hoisting**, và nó tạo ra ba hành vi khác nhau:

```js
// hoc-web/hoisting.js
console.log(typeof themItem);   // 'function' — dùng được trước khi khai báo
function themItem() { }

console.log(x);   // undefined  — biết có x, nhưng chưa có giá trị
var x = 1;

console.log(y);   // ReferenceError: Cannot access 'y' before initialization
let y = 1;
```

Function declaration được nâng lên trọn vẹn: gọi được trước dòng khai báo. Biến `var` được nâng tên lên nhưng giá trị thì không, nên đọc ra `undefined` — một giá trị sai mà không báo lỗi, đây là kiểu bug tệ nhất. Biến `let` và `const` cũng được nâng tên nhưng ngôn ngữ chủ động chặn mọi truy cập trước dòng khai báo và ném lỗi ngay. Vùng cấm đó có tên là temporal dead zone.

Lỗi to tiếng luôn tốt hơn giá trị sai im lặng. Đó là lý do thứ hai để bỏ `var`.

### Closure — hàm mang theo cuốn sổ của nơi nó sinh ra

Trước khi gọi tên, hãy nhìn một cảnh quen thuộc.

Bác bảo vệ giao cho bạn một cuốn sổ nhỏ, bìa đã ghi sẵn "Sân sau", rồi dặn: mỗi lần có người báo mất đồ ở đó thì gạch thêm một vạch. Bạn cầm cuốn sổ ra khỏi phòng bảo vệ, đi khắp trường, ba tháng sau vẫn gạch vào đúng cuốn sổ đó. Phòng bảo vệ có thể đã đóng cửa, bác bảo vệ có thể đã nghỉ hưu, nhưng cuốn sổ vẫn ghi "Sân sau" và vẫn giữ nguyên số vạch bạn đã gạch.

Một **closure** là hàm cầm theo cuốn sổ ấy. Khi một hàm được tạo ra bên trong một hàm khác, nó giữ luôn quyền truy cập vào các biến của hàm cha, kể cả sau khi hàm cha đã chạy xong và kết thúc.

```js
// hoc-web/closure.js
function taoBoDem(tenViTri) {
  let soLuot = 0;                    // cuốn sổ

  return function ghiNhan() {
    soLuot += 1;
    return `${tenViTri}: ${soLuot} lượt báo`;
  };
}

const demSanSau = taoBoDem('Sân sau');
const demThuVien = taoBoDem('Thư viện');

console.log(demSanSau());    // Sân sau: 1 lượt báo
console.log(demSanSau());    // Sân sau: 2 lượt báo
console.log(demThuVien());   // Thư viện: 1 lượt báo
console.log(demSanSau());    // Sân sau: 3 lượt báo
```

Dòng 3 tạo biến `soLuot` bên trong `taoBoDem`. Dòng 5–8 trả về một hàm mới có nhắc tới `soLuot` và `tenViTri`. Đến dòng 11, `taoBoDem('Sân sau')` chạy xong và kết thúc — nhưng biến `soLuot` của lần chạy đó không biến mất, vì hàm `ghiNhan` vừa được trả ra vẫn còn nắm nó.

Điểm quan trọng nhất nằm ở dòng 11 và 12: hai lần gọi `taoBoDem` tạo ra **hai cuốn sổ riêng biệt**. `demSanSau` đếm tới 3 mà `demThuVien` vẫn ở 1. Mỗi lần gọi hàm cha là một lần cấp phát một bộ biến mới.

Closure nghe trừu tượng nhưng bạn dùng nó liên tục mà không để ý. Mỗi khi bạn viết một hàm xử lý sự kiện có nhắc tới một biến bên ngoài, bạn đang tạo closure. Từ Chương 8, mọi `useState` trong React đều dựa trên cơ chế này.

> **CHẾ ĐỘ HỎNG.** Closure giữ biến sống lâu hơn bạn tưởng, và đó vừa là công dụng vừa là bẫy. Nếu bạn tạo một closure nắm giữ một mảng mười nghìn phần tử rồi gắn closure đó vào một sự kiện không bao giờ gỡ, mảng ấy không được giải phóng — hiện tượng gọi là memory leak. Dấu hiệu: trang web dùng lâu càng lúc càng chậm, tab chiếm bộ nhớ tăng dần. Cách xử lý theo thứ tự: mở tab Memory trong khung `F12`, chụp một heap snapshot lúc mới mở trang và một lúc sau vài phút thao tác, so sánh xem đối tượng nào tăng số lượng. Bạn chưa cần làm việc này bây giờ, nhưng cần biết dấu hiệu.

---

## 6.8 Mảng và mười hai method đáng thuộc

Từ đây trở đi mọi ví dụ dùng chung một bộ dữ liệu. Tạo file sau và giữ nó lại, các mục sau sẽ nhập nó vào.

```js
// hoc-web/du-lieu.js
export const items = [
  { id: 'itm_001', kind: 'LOST',  title: 'Áo khoác đồng phục size M', category: 'CLOTHING', color: 'NAVY',  location: 'Sân sau',       status: 'ACTIVE',   reportedAt: '2026-03-02T07:15:00+07:00', anh: 2, tags: ['áo khoác', 'đồng phục'] },
  { id: 'itm_002', kind: 'FOUND', title: 'Chìa khoá xe đạp có móc gấu', category: 'KEY',      color: 'SILVER', location: 'Sân sau',      status: 'ACTIVE',   reportedAt: '2026-03-02T11:40:00+07:00', anh: 1, tags: ['chìa khoá', 'xe đạp'] },
  { id: 'itm_003', kind: 'LOST',  title: 'Kính cận gọng đen',          category: 'GLASSES',  color: 'BLACK',  location: 'Thư viện',      status: 'MATCHED',  reportedAt: '2026-03-01T14:05:00+07:00', anh: 1, tags: ['kính', 'cận'] },
  { id: 'itm_004', kind: 'FOUND', title: 'Bình nước inox 500ml',       category: 'BOTTLE',   color: 'SILVER', location: 'Phòng thể chất', status: 'ACTIVE',  reportedAt: '2026-03-03T09:20:00+07:00', anh: 3, tags: ['bình nước', 'inox'] },
  { id: 'itm_005', kind: 'LOST',  title: 'Thẻ học sinh lớp 11A3',      category: 'ID_CARD',  color: 'WHITE',  location: 'Căng tin',      status: 'RETURNED', reportedAt: '2026-02-27T12:00:00+07:00', anh: 0, tags: ['thẻ', 'học sinh'] },
  { id: 'itm_006', kind: 'FOUND', title: 'Ô gấp cán xanh',             category: 'OTHER',    color: 'GREEN',  location: 'Thư viện',      status: 'ACTIVE',   reportedAt: '2026-03-03T16:45:00+07:00', anh: 1, tags: ['ô', 'dù'] },
  { id: 'itm_007', kind: 'LOST',  title: 'Máy tính Casio fx-580',      category: 'DEVICE',   color: 'BLACK',  location: 'Phòng 11A3',    status: 'ACTIVE',   reportedAt: '2026-03-04T08:00:00+07:00', anh: 2, tags: ['máy tính', 'casio'] },
  { id: 'itm_008', kind: 'FOUND', title: 'Kính cận gọng đen có hộp',   category: 'GLASSES',  color: 'BLACK',  location: 'Thư viện',      status: 'MATCHED',  reportedAt: '2026-03-01T17:30:00+07:00', anh: 2, tags: ['kính', 'cận', 'hộp'] }
];
```

Tám món đồ, mỗi món là một object. Trường `kind` chỉ nhận `'LOST'` hoặc `'FOUND'` — đây là hai giá trị của enum `ItemKind` trong LostLink School. Trường `status` lấy từ enum `ItemStatus`; ở dữ liệu mẫu này tôi chỉ dùng ba giá trị `ACTIVE`, `MATCHED`, `RETURNED` cho gọn, còn danh sách đầy đủ bảy giá trị nằm ở Chương 13.

Mười hai method dưới đây chia làm ba nhóm theo thứ bạn muốn nhận về: một mảng mới, một giá trị đơn, hay không nhận gì.

### `forEach` — đi qua từng phần tử, không trả về gì

```js
// hoc-web/mang.js
import { items } from './du-lieu.js';

items.forEach((item, i) => {
  console.log(`${i + 1}. [${item.kind}] ${item.title} — ${item.location}`);
});
```

Hàm bạn truyền vào nhận hai tham số: phần tử hiện tại và chỉ số của nó. `forEach` luôn trả về `undefined`, nên đừng gán kết quả của nó vào biến. Dùng nó khi mục đích là gây tác động ra bên ngoài — in ra màn hình, gắn thêm một thẻ vào trang.

### `map` — biến mỗi phần tử thành một thứ khác

```js
// hoc-web/mang.js
const dongTomTat = items.map((item) => `${item.title} (${item.location})`);
console.log(dongTomTat.length);   // 8 — luôn bằng độ dài mảng gốc
console.log(dongTomTat[0]);       // Áo khoác đồng phục size M (Sân sau)
```

`map` chạy hàm của bạn trên từng phần tử và gom kết quả thành mảng mới. Mảng mới **luôn dài đúng bằng** mảng cũ — đây là điểm phân biệt nó với `filter`. Đây là method bạn dùng nhiều nhất trong cả cuốn sách, vì việc "biến một mảng dữ liệu thành một mảng thẻ HTML" chính là công việc chính của giao diện.

### `filter` — giữ lại những phần tử thoả điều kiện

```js
// hoc-web/mang.js
const doBiMat = items.filter((item) => item.kind === 'LOST');
console.log(doBiMat.length);   // 4

const dangTim = items.filter((item) => item.status === 'ACTIVE' && item.anh > 0);
console.log(dangTim.map((i) => i.id));   // [ 'itm_001', 'itm_002', 'itm_004', 'itm_006', 'itm_007' ]
```

Hàm truyền vào phải trả về `true` hoặc `false`. Trả `true` thì phần tử được giữ. Mảng kết quả ngắn hơn hoặc bằng mảng gốc, và mảng gốc không bị đụng tới.

### `find` — lấy phần tử đầu tiên khớp

```js
// hoc-web/mang.js
const mot = items.find((item) => item.id === 'itm_003');
console.log(mot.title);   // Kính cận gọng đen

const khongCo = items.find((item) => item.location === 'Sân thượng');
console.log(khongCo);     // undefined
```

Khác `filter` ở hai chỗ: `find` trả về **một phần tử** chứ không phải mảng, và nó dừng ngay khi gặp phần tử đầu tiên khớp. Khi không tìm thấy, nó trả `undefined` — và đây là nguồn của lỗi `Cannot read properties of undefined` mà mục 6.15 sẽ mổ xẻ.

### `some` — có ít nhất một phần tử khớp không

```js
// hoc-web/mang.js
const coDoOThuVien = items.some((item) => item.location === 'Thư viện');
console.log(coDoOThuVien);   // true
```

Trả về `true` hoặc `false`. Dừng ngay khi gặp phần tử đầu tiên khớp, nên nó nhanh hơn `filter(...).length > 0` trên mảng lớn.

### `every` — mọi phần tử đều khớp chứ

```js
// hoc-web/mang.js
const taCaDeuCoAnh = items.every((item) => item.anh > 0);
console.log(taCaDeuCoAnh);   // false — itm_005 có anh = 0
```

Có một hành vi cần biết: `every` trên mảng rỗng luôn trả `true`. Nghe vô lý nhưng đó là quy ước toán học chuẩn, và nó gây bất ngờ đúng một lần trong đời mỗi lập trình viên.

### `reduce` — gộp cả mảng thành một giá trị

Đây là method khó nhất trong mười hai cái, nên đi chậm.

```js
// hoc-web/mang.js
const demTheoViTri = items.reduce((tong, item) => {
  tong[item.location] = (tong[item.location] ?? 0) + 1;
  return tong;
}, {});

console.log(demTheoViTri);
// { 'Sân sau': 2, 'Thư viện': 3, 'Phòng thể chất': 1, 'Căng tin': 1, 'Phòng 11A3': 1 }
```

`reduce` nhận hai thứ: một hàm gộp, và một giá trị khởi đầu — ở đây là object rỗng `{}`. Nó đi qua từng phần tử, mỗi lần đưa cho hàm gộp hai thứ: kết quả tích luỹ tới lúc này (`tong`) và phần tử hiện tại (`item`). Thứ hàm gộp trả về sẽ trở thành `tong` của lượt sau.

Hình dung như đếm phiếu bầu: bạn cầm một tờ giấy trắng, bốc từng lá phiếu lên, gạch thêm một vạch vào đúng dòng, rồi đặt phiếu xuống. Tờ giấy là `tong`, lá phiếu là `item`, tờ giấy trắng ban đầu là giá trị khởi đầu.

Hai lỗi kinh điển với `reduce`: quên `return tong` ở cuối hàm gộp — lượt sau nhận `undefined` và mọi thứ sụp; và quên giá trị khởi đầu — khi đó phần tử đầu tiên bị dùng làm `tong` và kết quả sai hoàn toàn. Luôn viết giá trị khởi đầu, kể cả khi nó là `0`.

Một ví dụ đơn giản hơn để đối chiếu:

```js
// hoc-web/mang.js
const tongSoAnh = items.reduce((tong, item) => tong + item.anh, 0);
console.log(tongSoAnh);   // 12
```

### `sort` — sắp xếp, và ba cái bẫy

```js
// hoc-web/mang.js
const moiNhatTruoc = [...items].sort(
  (a, b) => new Date(b.reportedAt) - new Date(a.reportedAt)
);
console.log(moiNhatTruoc[0].id);   // itm_007
```

Hàm so sánh nhận hai phần tử và phải trả về một số: âm nghĩa là `a` đứng trước, dương nghĩa là `b` đứng trước, `0` nghĩa là giữ nguyên thứ tự tương đối.

Bẫy thứ nhất: **`sort` sửa trực tiếp mảng gốc.** Đó là lý do tôi viết `[...items].sort(...)` chứ không viết `items.sort(...)` — dấu ba chấm tạo một bản sao trước, để mảng `items` gốc không bị xáo trộn. Quên chi tiết này là nguồn của những bug rất khó tin.

Bẫy thứ hai: gọi `sort()` không tham số thì JavaScript đổi mọi phần tử thành chuỗi rồi so theo bảng chữ cái. `[10, 9, 100].sort()` cho ra `[10, 100, 9]`. Luôn truyền hàm so sánh khi sắp số.

Bẫy thứ ba: sắp chuỗi tiếng Việt theo bảng mã thì "Ô" đứng sau "Z". Dùng `localeCompare` với ngôn ngữ `'vi'`:

```js
// hoc-web/mang.js
const theoTen = [...items].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
console.log(theoTen.map((i) => i.title[0]).join(' '));
```

### `slice` — cắt một khúc, không đụng bản gốc

```js
// hoc-web/mang.js
const baMonMoiNhat = moiNhatTruoc.slice(0, 3);
console.log(baMonMoiNhat.map((i) => i.id));   // [ 'itm_007', 'itm_006', 'itm_004' ]

console.log(items.slice(-2).map((i) => i.id)); // [ 'itm_007', 'itm_008' ] — hai món cuối
```

`slice(batDau, ketThucKhongLay)` trả về mảng mới. Chỉ số kết thúc **không được lấy** — `slice(0, 3)` cho ba phần tử ở vị trí 0, 1, 2. Số âm đếm ngược từ cuối. Đây là method bạn dùng để phân trang.

### `splice` — cắt bỏ hoặc chèn vào, có sửa bản gốc

```js
// hoc-web/mang.js
const tam = [...items];
const daGo = tam.splice(2, 1);            // từ vị trí 2, gỡ 1 phần tử
console.log(daGo[0].id);                  // itm_003
console.log(tam.length);                  // 7 — mảng tam đã ngắn đi

tam.splice(2, 0, { id: 'itm_009', title: 'Bút máy' });  // chèn vào vị trí 2, không gỡ gì
console.log(tam.length);                  // 8
```

Tên gần giống `slice` nhưng hành vi ngược hẳn: `splice` **sửa mảng gốc** và trả về mảng chứa những phần tử vừa bị gỡ. Ba tham số là vị trí bắt đầu, số phần tử cần gỡ, rồi những phần tử muốn chèn vào.

Trong LostLink School, `splice` gần như không xuất hiện. Lý do là React yêu cầu tạo mảng mới thay vì sửa mảng cũ, nên `filter` và spread luôn được chọn thay. Bạn cần biết `splice` để đọc code người khác, và cần biết vì sao mình không dùng nó.

### `includes` — có chứa giá trị này không

```js
// hoc-web/mang.js
console.log(items[2].tags.includes('kính'));   // true
console.log(items[2].tags.includes('Kính'));   // false — phân biệt hoa thường

const trangThaiConTim = ['ACTIVE', 'MATCHED'];
const conTim = items.filter((item) => trangThaiConTim.includes(item.status));
console.log(conTim.length);   // 7
```

`includes` so sánh theo kiểu `===`, nên nó phân biệt chữ hoa chữ thường và không tìm được object theo nội dung. Cách dùng ở ví dụ thứ hai — kiểm tra một giá trị có nằm trong danh sách cho phép không — là pattern gặp liên tục khi lọc theo nhiều trạng thái.

### `flatMap` — vừa biến đổi vừa trải phẳng

```js
// hoc-web/mang.js
const moiTag = items.flatMap((item) => item.tags);
console.log(moiTag.length);   // 17

const tagDuyNhat = [...new Set(moiTag)].sort((a, b) => a.localeCompare(b, 'vi'));
console.log(tagDuyNhat);
```

Nếu dùng `map` thay cho `flatMap`, bạn nhận về một mảng gồm tám mảng con lồng nhau. `flatMap` mở một tầng lồng đó ra, cho ra một mảng phẳng gồm mười bảy chuỗi. Dòng cuối dùng thêm `Set` — một cấu trúc chỉ chứa giá trị duy nhất — rồi trải lại thành mảng, đây là cách loại trùng ngắn nhất trong JavaScript.

`flatMap` còn một công dụng ít người biết: trả về mảng rỗng để loại bỏ phần tử. `items.flatMap((i) => i.anh > 0 ? [i.id] : [])` vừa lọc vừa biến đổi trong một lượt.

> **DỪNG LẠI VÀ THỬ.** Với bộ dữ liệu tám món ở trên, viết ba dòng trả lời ba câu hỏi sau, mỗi câu một method: vị trí nào có nhiều đồ nhất; có món nào thuộc `category` `'GLASSES'` mà chưa có ảnh không; danh sách `id` của mọi món `FOUND` sắp theo thời gian mới nhất trước. Làm xong hãy so với đáp án của chính bạn ở mục Tự kiểm tra.

---

## 6.9 Object: đọc dữ liệu lồng nhau mà không sập

Một object gói nhiều cặp khoá–giá trị lại. Bạn đã dùng nó suốt từ mục 6.8, giờ nói cho rõ.

```js
// hoc-web/object.js
const item = {
  id: 'itm_002',
  title: 'Chìa khoá xe đạp có móc gấu',
  location: { name: 'Sân sau', floor: 0, block: 'A' },
  reporter: { name: 'Trần Minh Đức', className: '11A3' },
  claimedBy: null
};

console.log(item.title);              // dấu chấm — cách thường dùng
console.log(item['title']);           // dấu ngoặc vuông — khi tên khoá nằm trong biến
console.log(item.location.name);      // Sân sau — lồng bao nhiêu tầng cũng được

const truong = 'location';
console.log(item[truong].floor);      // 0
```

### Destructuring — rút vài trường ra thành biến rời

```js
// hoc-web/object.js
const { title, location, claimedBy } = item;
console.log(title, location.name);

// đổi tên khi rút ra, và đặt giá trị mặc định
const { title: tenMon, reward = 0 } = item;
console.log(tenMon, reward);   // Chìa khoá xe đạp có móc gấu 0

// destructuring lồng
const { location: { name: tenViTri, block } } = item;
console.log(tenViTri, block);  // Sân sau A

// destructuring cho mảng — theo vị trí, không theo tên
const [dau, thuHai] = ['Sân sau', 'Thư viện', 'Căng tin'];
console.log(dau, thuHai);
```

Destructuring dùng được cả ở danh sách tham số của hàm, và đây là chỗ nó có giá trị nhất:

```js
// hoc-web/object.js
function veTheItem({ title, location, anh = 0 }) {
  return `${title} — ${location.name} — ${anh} ảnh`;
}
console.log(veTheItem(item));
```

Người đọc hàm này biết ngay nó cần ba trường nào từ object truyền vào, không phải đọc hết thân hàm mới biết.

### Optional chaining `?.`

Giả sử vài món đồ chưa có `location` vì người báo chưa chọn vị trí:

```js
// hoc-web/object.js
const itemThieu = { id: 'itm_010', title: 'Sách giáo khoa Toán 11' };

// console.log(itemThieu.location.name);
// TypeError: Cannot read properties of undefined (reading 'name')

console.log(itemThieu.location?.name);   // undefined — không lỗi
```

Dấu `?.` nói: nếu vế trái là `null` hoặc `undefined` thì dừng lại và trả về `undefined`, đừng cố đi tiếp. Không có nó, chương trình ném lỗi và dừng hẳn. Có nó, bạn nhận về `undefined` và tự quyết định làm gì tiếp.

Dùng được cả với gọi hàm và với chỉ số mảng:

```js
// hoc-web/object.js
const doiTuong = { chao: () => 'xin chào' };
console.log(doiTuong.chao?.());      // xin chào
console.log(doiTuong.tamBiet?.());   // undefined — không có hàm đó, không sao
console.log(item.tags?.[0]);         // undefined
```

Cảnh báo: đừng rắc `?.` khắp nơi. Mỗi dấu `?.` là một lời thừa nhận "chỗ này có thể trống", và nếu bạn viết `a?.b?.c?.d` thì thật ra bạn không còn biết dữ liệu của mình có hình dạng gì. Chương 7 và Zod sẽ giải quyết gốc rễ vấn đề đó.

### Nullish coalescing `??`

```js
// hoc-web/object.js
const soAnh = itemThieu.anh ?? 0;
console.log(soAnh);   // 0

const cu = itemThieu.anh || 0;   // cũng ra 0, nhưng vì lý do khác
```

`??` trả về vế phải **chỉ khi** vế trái là `null` hoặc `undefined`. `||` trả về vế phải khi vế trái là bất kỳ giá trị falsy nào — kể cả `0`, kể cả chuỗi rỗng.

Khác biệt này quan trọng thật sự:

```js
// hoc-web/object.js
const soLuotXem = 0;
console.log(soLuotXem || 'chưa có dữ liệu');   // 'chưa có dữ liệu' — sai ý bạn
console.log(soLuotXem ?? 'chưa có dữ liệu');   // 0 — đúng ý bạn
```

Một món đồ có `0` lượt xem là một sự thật, không phải dữ liệu thiếu. Dùng `||` ở đây là bịa ra dữ liệu không có thật. Quy tắc: khi giá trị hợp lệ có thể là `0` hoặc chuỗi rỗng, luôn dùng `??`.

---

## 6.10 JSON: cách dữ liệu đi qua đường dây

Khi trình duyệt của Đức gửi một món đồ vừa nhặt được lên máy chủ, nó không thể gửi nguyên một object JavaScript đi. Đường truyền chỉ chuyển được văn bản. Vậy phải có cách biến object thành văn bản và ngược lại — cách đó tên là **JSON (JavaScript Object Notation)**.

```js
// hoc-web/json.js
const item = { id: 'itm_002', title: 'Chìa khoá xe đạp', anh: 1, claimedBy: null };

const chuoi = JSON.stringify(item);
console.log(chuoi);
// {"id":"itm_002","title":"Chìa khoá xe đạp","anh":1,"claimedBy":null}
console.log(typeof chuoi);   // string

const lai = JSON.parse(chuoi);
console.log(lai.title);      // Chìa khoá xe đạp
console.log(typeof lai);     // object
```

`JSON.stringify` gói object thành chuỗi, `JSON.parse` mở chuỗi trở lại thành object. Thêm hai tham số nữa nếu muốn chuỗi dễ đọc khi in ra để kiểm tra:

```js
// hoc-web/json.js
console.log(JSON.stringify(item, null, 2));
```

Số `2` là số dấu cách thụt đầu dòng. Tham số `null` ở giữa dành cho một tính năng lọc trường mà bạn chưa cần.

JSON không giữ được mọi thứ. Bốn điều cần nhớ: hàm bị bỏ đi hoàn toàn; `undefined` bị bỏ đi khi nằm trong object và biến thành `null` khi nằm trong mảng; `Date` bị đổi thành chuỗi và **không tự đổi ngược lại** khi `parse`; và nếu object tham chiếu vòng vào chính nó thì `stringify` ném lỗi.

Điểm thứ ba đáng cảnh giác:

```js
// hoc-web/json.js
const co = { luc: new Date('2026-03-02T07:15:00+07:00') };
const sau = JSON.parse(JSON.stringify(co));
console.log(typeof co.luc);        // object — vẫn là Date
console.log(typeof sau.luc);       // string — đã thành chuỗi
// sau.luc.getFullYear();          // TypeError
```

Mỗi lần dữ liệu đi qua mạng, mọi `Date` đều trở về dạng chuỗi. Đây là lý do trong bộ dữ liệu ở mục 6.8 tôi ghi `reportedAt` là chuỗi chứ không phải `Date`, và đây cũng là một trong những nguồn bug phổ biến nhất khi làm việc với API.

> **CHẾ ĐỘ HỎNG.** `JSON.parse` ném lỗi khi chuỗi đưa vào không đúng cú pháp JSON. Thông báo trông như `SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON`. Chữ `<!DOCTYPE` trong thông báo là dấu hiệu rất cụ thể: máy chủ đã trả về một trang HTML báo lỗi thay vì dữ liệu JSON bạn mong đợi. Sửa theo thứ tự: một, kiểm tra lại đường dẫn API có gõ đúng không; hai, mở tab Network trong `F12` xem status code trả về là bao nhiêu; ba, nếu là 404 thì sai đường dẫn, nếu là 500 thì lỗi nằm ở máy chủ chứ không phải ở code của bạn.

---

## 6.11 Bất đồng bộ: một thread, và một hàng chờ

Đây là mục khó nhất chương. Đọc chậm, và nếu cần thì đọc hai lần.

### Vấn đề

JavaScript chạy trên **một thread duy nhất** — một mạch thi hành, tại mỗi thời điểm chỉ làm được một việc. Hình dung một quầy tiếp nhận đồ thất lạc chỉ có một nhân viên. Nếu nhân viên đó nhận một yêu cầu rồi ngồi im chờ điện thoại của phòng giám thị đổ chuông, cả hàng người phía sau đứng chôn chân.

Việc gọi lên máy chủ mất từ vài chục mili giây tới vài giây. Nếu JavaScript ngồi chờ, trang web đứng hình: không cuộn được, nút bấm không phản hồi, chữ không gõ được. Không chấp nhận được.

Cách giải quyết là: nhân viên không ngồi chờ. Anh ta ghi yêu cầu vào một tờ phiếu, dán lên bảng "đang chờ", rồi phục vụ người tiếp theo. Khi phòng giám thị gọi lại, tờ phiếu được chuyển sang **hàng chờ việc xong**, và nhân viên xử lý nó ngay khi rảnh tay.

Cơ chế ấy tên là **event loop** — vòng lặp sự kiện. Nó liên tục kiểm tra: còn việc nào đang chạy dở không, nếu không thì lấy tờ phiếu đầu tiên trong hàng chờ ra làm.

```text
       code của bạn                  hàng chờ việc đã xong
  ┌─────────────────────┐         ┌─────────────────────────┐
  │ dòng 1              │         │ kết quả fetch #1        │
  │ dòng 2  ── gửi ──►  │         │ kết quả setTimeout      │
  │ dòng 3              │  ◄──────┤ kết quả fetch #2        │
  └─────────────────────┘  lấy ra └─────────────────────────┘
        (một thread)         khi thread rảnh
```

*Rút ra: thread chính không bao giờ đứng chờ; nó gửi việc đi rồi chạy tiếp, và chỉ quay lại xử lý kết quả khi đã hết việc trước mắt.*

Một hệ quả trực tiếp mà bạn phải nhớ: **nếu code của bạn có một vòng lặp chạy ba giây thì cả trang đứng ba giây.** Bất đồng bộ giải quyết việc chờ bên ngoài, không giải quyết việc tính toán nặng của chính bạn.

### Ba thế hệ cách viết

Cùng một việc — chờ nửa giây rồi lấy danh sách item — viết theo ba thế hệ:

```js
// hoc-web/bat-dong-bo.js

// Thế hệ 1 — callback
function layItemsCallback(callback) {
  setTimeout(() => callback(null, ['itm_001', 'itm_002']), 500);
}
layItemsCallback((loi, ds) => {
  if (loi) return console.error(loi);
  console.log('callback:', ds);
});

// Thế hệ 2 — Promise
function layItemsPromise() {
  return new Promise((resolve) => {
    setTimeout(() => resolve(['itm_001', 'itm_002']), 500);
  });
}
layItemsPromise().then((ds) => console.log('promise:', ds));

// Thế hệ 3 — async/await
async function chay() {
  const ds = await layItemsPromise();
  console.log('await:', ds);
}
chay();
```

Thế hệ 1 hoạt động, nhưng khi cần ba việc nối tiếp nhau thì code thụt vào ba tầng, và bốn việc thì bốn tầng. Người ta gọi hình dạng ấy là callback hell. Bạn sẽ gặp nó trong code cũ.

Thế hệ 2 đưa ra **Promise** — một object đại diện cho "kết quả sẽ có, nhưng chưa có ngay". Đúng như tờ phiếu dán lên bảng chờ ở ví dụ trên. Một Promise ở một trong ba trạng thái: `pending` đang chờ, `fulfilled` đã có kết quả, `rejected` đã thất bại. Nối bằng `.then()` thì code không thụt sâu thêm nữa.

Thế hệ 3 là cách bạn sẽ viết. Từ khoá `await` nói: dừng hàm này lại ở đây cho tới khi Promise có kết quả, rồi lấy kết quả ra gán vào biến. Trong lúc dừng, thread vẫn rảnh để làm việc khác.

Hai luật cứng về `async/await`:

Luật một, `await` chỉ dùng được bên trong hàm có từ khoá `async` phía trước. Viết `await` ở giữa file thường sẽ nhận lỗi `SyntaxError: await is only valid in async functions`. Có một ngoại lệ trong module ES mà mục 6.14 nhắc tới.

Luật hai, **một hàm `async` luôn trả về Promise**, kể cả khi bên trong bạn `return` một số. Muốn lấy giá trị đó ra thì phải `await` nó hoặc `.then()` nó.

```js
// hoc-web/bat-dong-bo.js
async function traVeSo() { return 42; }
console.log(traVeSo());          // Promise { 42 } — không phải 42
traVeSo().then((n) => console.log(n));   // 42
```

Quên `await` là lỗi phổ biến nhất của người mới. Dấu hiệu nhận ra: bạn `console.log` ra và thấy `Promise { <pending> }` thay vì dữ liệu.

### `try/catch` — bắt lỗi

```js
// hoc-web/bat-dong-bo.js
async function layChiTiet(id) {
  try {
    const res = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`);
    if (!res.ok) {
      throw new Error(`Máy chủ trả về ${res.status}`);
    }
    const data = await res.json();
    return data;
  } catch (loi) {
    console.error('Không lấy được chi tiết:', loi.message);
    return null;
  } finally {
    console.log('Đã xong lượt gọi cho id', id);
  }
}

layChiTiet(1).then((d) => console.log(d?.title));
layChiTiet(999999).then((d) => console.log(d));
```

Khối `try` chứa code có thể thất bại. Khi có lỗi ném ra ở bất kỳ dòng nào trong đó, thi hành nhảy thẳng sang `catch`, mang theo object lỗi. Khối `finally` chạy trong cả hai trường hợp, dùng để dọn dẹp — tắt trạng thái đang tải, đóng kết nối.

Dòng `if (!res.ok) throw ...` rất đáng chú ý và mục 6.12 sẽ giải thích vì sao nó bắt buộc phải có.

### `Promise.all` — làm nhiều việc cùng lúc

```js
// hoc-web/bat-dong-bo.js
async function laySong() {
  const ids = [1, 2, 3];
  const ketQua = await Promise.all(
    ids.map((id) => fetch(`https://jsonplaceholder.typicode.com/todos/${id}`).then((r) => r.json()))
  );
  console.log(ketQua.map((t) => t.title));
}
laySong();
```

Nếu viết ba lệnh `await` nối tiếp, tổng thời gian là tổng ba lần chờ. `Promise.all` gửi cả ba đi cùng lúc và tổng thời gian chỉ bằng lần chờ lâu nhất.

Cái giá: `Promise.all` thất bại toàn bộ nếu **bất kỳ** Promise nào trong đó thất bại. Khi bạn muốn "cái nào lấy được thì lấy", dùng `Promise.allSettled` — nó luôn chờ hết và trả về một mảng, mỗi phần tử ghi rõ `status` là `'fulfilled'` hay `'rejected'`.

> **ĐÁNH ĐỔI.** `Promise.all` nhanh hơn nhưng gửi mọi request đi cùng lúc. Với ba request thì không sao. Với hai trăm request tới cùng một máy chủ, bạn đang tự tấn công hệ thống của chính mình và nhiều khả năng bị chặn vì vượt rate limit. Khi số lượng lớn, phải chia theo lô hoặc giới hạn số request chạy song song. LostLink School gặp đúng bài toán này ở Chương 24 khi matching engine phải chấm điểm một món đồ mới với hàng trăm món đang mở.

---

## 6.12 `fetch`: gọi một API thật

`fetch` là hàm có sẵn trong cả trình duyệt lẫn Node phiên bản 18 trở lên. Nó gửi một HTTP request đi và trả về một Promise.

```js
// hoc-web/goi-api.js
async function layDanhSach() {
  const res = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5');

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  return data;
}

layDanhSach()
  .then((ds) => {
    ds.forEach((t) => console.log(t.id, '-', t.title));
  })
  .catch((loi) => console.error('Thất bại:', loi.message));
```

```powershell
# chạy trong thư mục hoc-web/
node goi-api.js
```

Dòng 3 gửi request và chờ **header** của response về. Chú ý là lúc này thân dữ liệu chưa được đọc xong. Dòng 5–7 kiểm tra status code. Dòng 9 đọc nốt thân dữ liệu và chuyển từ JSON sang object — bước này cũng bất đồng bộ nên cũng cần `await`.

Có một hành vi của `fetch` gây bất ngờ cho gần như tất cả người mới: **`fetch` không ném lỗi khi máy chủ trả về 404 hoặc 500.** Với `fetch`, "máy chủ trả lời rằng không tìm thấy" vẫn là một lần trao đổi thành công — nó chỉ ném lỗi khi không kết nối được, khi mất mạng, hoặc khi bị CORS chặn.

Hệ quả rất cụ thể: nếu bạn bỏ đoạn `if (!res.ok)`, code sẽ chạy tiếp và cố `res.json()` trên một trang HTML báo lỗi, rồi bạn nhận về đúng cái `SyntaxError: Unexpected token '<'` đã gặp ở mục 6.10 — một thông báo lỗi hoàn toàn không liên quan tới nguyên nhân thật. Ba dòng kiểm tra `res.ok` tiết kiệm cho bạn rất nhiều thời gian về sau.

Gửi dữ liệu lên thì thêm tham số thứ hai:

```js
// hoc-web/goi-api.js
async function dangItem(item) {
  const res = await fetch('https://jsonplaceholder.typicode.com/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item)
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

dangItem({ title: 'Chìa khoá xe đạp', kind: 'FOUND' })
  .then((kq) => console.log('Máy chủ ghi nhận với id', kq.id))
  .catch((loi) => console.error(loi.message));
```

Ba trường trong object cấu hình: `method` là loại request theo đúng bảng HTTP method ở Chương 2; `headers` khai báo định dạng dữ liệu đang gửi; `body` là dữ liệu, và nó phải là **chuỗi**, nên phải gói qua `JSON.stringify` chứ không truyền thẳng object.

`jsonplaceholder.typicode.com` là một API công khai dùng để tập, nó nhận dữ liệu và trả lời như thật nhưng không lưu gì. Từ Chương 21, LostLink School sẽ có API của riêng nó và bạn gọi vào đó.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink School, phần lớn thao tác ghi dữ liệu không đi qua `fetch` mà đi qua Server Action — một cơ chế của Next.js cho phép gọi hàm chạy trên máy chủ như gọi hàm bình thường, code nằm ở `app/src/server/actions/`. `fetch` vẫn được dùng cho những chỗ cần gọi từ trình duyệt như tìm kiếm gợi ý và tải thêm trang trong feed. Bạn cần hiểu `fetch` trước, vì Server Action bên dưới cũng chỉ là `fetch` được gói lại.

---

## 6.13 DOM: nối JavaScript vào trang HTML ở Chương 4–5

Khi trình duyệt đọc xong file HTML, nó dựng trong bộ nhớ một cây các đối tượng, mỗi thẻ HTML thành một node. Cây ấy tên là **DOM (Document Object Model)**. JavaScript không sửa file HTML — nó sửa cái cây này, và trình duyệt vẽ lại theo.

Ta sẽ nối vào trang đã có từ Chương 4. Thêm ba thứ vào `index.html`:

```html
<!-- hoc-web/index.html -->
<section class="tim-kiem">
  <label for="o-tim">Tìm đồ thất lạc</label>
  <input id="o-tim" type="search" placeholder="ví dụ: chìa khoá" />
  <p id="so-ket-qua" class="so-ket-qua"></p>
</section>

<ul id="danh-sach" class="danh-sach"></ul>

<script type="module" src="app.js"></script>
```

### Tìm phần tử

```js
// hoc-web/app.js
const oTim = document.querySelector('#o-tim');
const danhSach = document.querySelector('#danh-sach');
const soKetQua = document.querySelector('#so-ket-qua');

const moiThe = document.querySelectorAll('.danh-sach li');
```

`querySelector` nhận vào một CSS selector giống hệt cái bạn viết trong file `style.css` ở Chương 5, và trả về **phần tử đầu tiên** khớp, hoặc `null` nếu không có. `querySelectorAll` trả về **tất cả** phần tử khớp, dưới dạng một `NodeList`.

`NodeList` trông giống mảng nhưng không phải mảng. Nó có `forEach` nhưng không có `map` hay `filter`. Muốn dùng đủ mười hai method ở mục 6.8 thì đổi nó thành mảng thật bằng `[...moiThe]`.

### Tạo phần tử và gắn vào cây

Có hai cách dựng nội dung. Cách thứ nhất ngắn hơn:

```js
// hoc-web/app.js
function veDanhSach(ds) {
  danhSach.innerHTML = ds
    .map(
      (item) => `
        <li class="the-item" data-id="${item.id}">
          <span class="nhan nhan--${item.kind.toLowerCase()}">
            ${item.kind === 'LOST' ? 'Mất' : 'Nhặt được'}
          </span>
          <h3>${item.title}</h3>
          <p>${item.location} · ${item.anh} ảnh</p>
        </li>`
    )
    .join('');

  soKetQua.textContent = `${ds.length} kết quả`;
}
```

Dòng 3–13 dùng `map` biến mỗi item thành một chuỗi HTML, rồi `join('')` nối cả mảng thành một chuỗi dài, rồi gán vào `innerHTML`. Trình duyệt phân tích chuỗi đó và dựng lại toàn bộ phần bên trong thẻ `<ul>`.

Cách này gọn nhưng có một rủi ro thật sự. Nếu `item.title` chứa mã HTML — chẳng hạn ai đó cố ý đặt tên món đồ là `<img src=x onerror=alert(1)>` — thì mã đó được trình duyệt chạy. Lỗ hổng này tên là **XSS (Cross-Site Scripting)**, và nó là một trong những vulnerability phổ biến nhất trên web. Chương 16 sẽ bàn kỹ.

Cách thứ hai an toàn hơn vì nó không bao giờ phân tích chuỗi thành HTML:

```js
// hoc-web/app.js
function taoThe(item) {
  const li = document.createElement('li');
  li.className = 'the-item';
  li.dataset.id = item.id;

  const h3 = document.createElement('h3');
  h3.textContent = item.title;          // textContent, không phải innerHTML

  const p = document.createElement('p');
  p.textContent = `${item.location} · ${item.anh} ảnh`;

  li.append(h3, p);
  return li;
}

function veDanhSachAnToan(ds) {
  danhSach.replaceChildren(...ds.map(taoThe));
  soKetQua.textContent = `${ds.length} kết quả`;
}
```

`textContent` đặt chữ thuần, mọi ký tự `<` và `>` được hiển thị đúng như chữ chứ không được hiểu là thẻ. Quy tắc rất đáng nhớ: **dữ liệu do người dùng nhập vào thì luôn đi qua `textContent`, không bao giờ đi qua `innerHTML`.**

### Lắng nghe sự kiện

```js
// hoc-web/app.js
import { items } from './du-lieu.js';

function loc(tuKhoa) {
  const tu = tuKhoa.trim().toLowerCase();
  if (tu === '') return items;
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(tu) ||
      item.location.toLowerCase().includes(tu) ||
      item.tags.some((t) => t.toLowerCase().includes(tu))
  );
}

oTim.addEventListener('input', (su) => {
  veDanhSachAnToan(loc(su.target.value));
});

veDanhSachAnToan(items);
```

`addEventListener` nhận hai thứ: tên sự kiện và hàm sẽ chạy khi sự kiện xảy ra. Hàm đó nhận vào một object mô tả sự kiện, trong đó `su.target` là phần tử đã sinh ra sự kiện.

Sự kiện `input` bắn ra sau mỗi ký tự gõ vào. Còn `change` chỉ bắn khi ô mất focus. Với ô tìm kiếm lọc tại chỗ, bạn muốn `input`.

Mở `index.html` trong trình duyệt, gõ chữ "kính" vào ô tìm kiếm. Danh sách rút xuống còn hai món và dòng đếm hiện "2 kết quả". Đây là lần đầu ba chương HTML, CSS, JavaScript nối lại thành một thứ chạy được.

> **GÕ GÌ, GÕ Ở ĐÂU.** Vì file `app.js` bây giờ dùng `import`, mở trực tiếp `index.html` bằng cách nhấp đúp sẽ báo lỗi CORS. Phải chạy qua một máy chủ cục bộ. Mở PowerShell trong thư mục `hoc-web/` và gõ `npx serve .` rồi mở địa chỉ mà nó in ra, thường là `http://localhost:3000`. Lần đầu chạy `npx` sẽ hỏi có tải gói về không, gõ `y`.

### Event bubbling và `preventDefault`

Khi bạn bấm vào thẻ `<h3>` nằm trong `<li>` nằm trong `<ul>`, trình duyệt không chỉ báo cho `<h3>`. Sự kiện đi ngược lên từng tầng cha, lần lượt `h3` rồi `li` rồi `ul` rồi `body`. Cơ chế đó tên là **bubbling** — nổi lên như bọt khí.

Nghe như một chi tiết kỹ thuật vụn vặt, nhưng nó cho bạn một kỹ thuật rất hữu ích: thay vì gắn tám listener vào tám thẻ `<li>`, gắn **một** listener vào thẻ `<ul>` cha.

```js
// hoc-web/app.js
danhSach.addEventListener('click', (su) => {
  const the = su.target.closest('.the-item');
  if (!the) return;
  console.log('Bạn vừa bấm vào item', the.dataset.id);
});
```

`su.target` là phần tử sâu nhất bị bấm, có thể là `<h3>` hoặc `<p>`. `closest('.the-item')` đi ngược lên tìm tổ tiên gần nhất có class đó. Nếu bấm vào chỗ trống không thuộc thẻ nào, `closest` trả `null` và ta thoát sớm.

Kỹ thuật này tên là event delegation, và nó có một lợi ích lớn: những thẻ `<li>` được tạo ra sau này cũng tự động hoạt động, vì listener nằm ở thẻ cha chứ không nằm ở chúng.

Còn `preventDefault` dùng để chặn hành vi mặc định của trình duyệt:

```js
// hoc-web/app.js
const form = document.querySelector('#form-bao-mat');

form?.addEventListener('submit', (su) => {
  su.preventDefault();          // chặn trình duyệt tải lại trang
  const duLieu = new FormData(form);
  console.log('Tiêu đề:', duLieu.get('title'));
});
```

Mặc định, submit một form sẽ khiến trình duyệt tải lại trang và gửi dữ liệu đi. Trong một ứng dụng gửi dữ liệu bằng `fetch`, bạn không muốn trang tải lại. `su.preventDefault()` chặn đúng hành vi đó, và mọi form trong LostLink School đều bắt đầu bằng dòng này.

---

## 6.14 Module: chia code ra nhiều file

Một file `app.js` dài tám trăm dòng là thứ không ai muốn mở. Module cho phép cắt nó ra và nối lại rõ ràng.

```js
// hoc-web/lib/loc.js
export function chuanHoa(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function locTheoTuKhoa(items, tuKhoa) {
  const tu = chuanHoa(tuKhoa);
  if (tu === '') return items;
  return items.filter((item) => chuanHoa(item.title).includes(tu));
}

export default locTheoTuKhoa;
```

```js
// hoc-web/app.js
import locTheoTuKhoa, { chuanHoa } from './lib/loc.js';
import { items } from './du-lieu.js';

console.log(chuanHoa('Chìa Khoá Xe Đạp'));       // chia khoa xe dap
console.log(locTheoTuKhoa(items, 'chia khoa').length);  // 1
```

Có hai kiểu export. **Named export** dùng `export` trước khai báo, và bên nhập phải viết đúng tên trong cặp ngoặc nhọn. **Default export** dùng `export default`, mỗi file tối đa một cái, và bên nhập đặt tên tuỳ ý.

Quy ước của LostLink School: dùng named export cho mọi thứ. Lý do là khi tên bị viết sai, named export báo lỗi ngay còn default export thì im lặng nhận cái tên bạn đặt bừa. Ngoại lệ duy nhất là các file page và layout của Next.js, vì framework bắt buộc như vậy.

Hàm `chuanHoa` ở trên đáng để dừng lại một chút. Dòng `normalize('NFD')` tách chữ "ì" thành "i" cộng với một dấu huyền riêng biệt, rồi dòng tiếp theo xoá mọi dấu ấy đi bằng một **regular expression** — mẫu mô tả tập ký tự cần tìm. Chữ "đ" không tách được nên phải thay riêng. Kết quả: "Chìa Khoá" và "chia khoa" trở thành cùng một chuỗi, và người dùng gõ không dấu vẫn tìm ra đồ.

Ba điều cần nhớ khi dùng module trong trình duyệt: thẻ script phải có `type="module"`; đường dẫn import phải bắt đầu bằng `./` hoặc `../` và phải ghi cả đuôi `.js`; và file module phải được phục vụ qua HTTP chứ không mở trực tiếp từ ổ đĩa.

Trong module ES, `await` dùng được ở cấp cao nhất của file mà không cần bọc trong hàm `async`. Tính năng ấy tên là top-level await và bạn sẽ gặp nó trong file seed dữ liệu ở Chương 19.

Bạn sẽ còn gặp một cú pháp khác: `const x = require('./loc.js')` và `module.exports = ...`. Đó là CommonJS, hệ module cũ của Node. Hai hệ không trộn tự do với nhau được. LostLink School dùng ES module toàn bộ, và bạn nên làm như vậy trong mọi file mới.

---

## 6.15 Lỗi, và cách đọc một stack trace

Bạn sẽ gặp lỗi nhiều hơn gặp code chạy đúng, ít nhất trong ba tháng đầu. Kỹ năng đọc lỗi vì thế đáng giá hơn kỹ năng viết code.

Hãy cố ý làm hỏng một thứ. Sửa file `app.js` thành:

```js
// hoc-web/loi.js
import { items } from './du-lieu.js';

function timDo(danhSach, tuKhoa) {
  const tu = tuKhoa.toLowerCase();
  return danhSach.filter((it) => it.title.toLowerCase().includes(tu));
}

const themMot = { id: 'itm_009', location: 'Sân sau' };   // thiếu title
const day = [...items, themMot];

console.log(timDo(day, 'kính').length);
```

```powershell
# chạy trong thư mục hoc-web/
node loi.js
```

Node in ra:

```text
D:\hoc-web\loi.js:5
  return danhSach.filter((it) => it.title.toLowerCase().includes(tu));
                                          ^

TypeError: Cannot read properties of undefined (reading 'toLowerCase')
    at D:\hoc-web\loi.js:5:43
    at Array.filter (<anonymous>)
    at timDo (D:\hoc-web\loi.js:5:19)
    at file:///D:/hoc-web/loi.js:11:13
```

Đọc theo bốn bước, và luôn theo đúng thứ tự này.

**Bước một, đọc dòng có tên lỗi.** Ở đây là `TypeError: Cannot read properties of undefined (reading 'toLowerCase')`. Dịch ra tiếng người: "tôi đang cố gọi `.toLowerCase()` trên một thứ, mà thứ đó là `undefined`". Đây là thông báo lỗi bạn sẽ gặp nhiều nhất trong đời viết JavaScript, và nó gần như luôn có nghĩa là một trường dữ liệu bạn tưởng có nhưng không có.

**Bước hai, đọc dòng đầu tiên của stack trace có tên file của bạn.** `at D:\hoc-web\loi.js:5:43` — file `loi.js`, dòng 5, cột 43. Các dòng phía dưới là đường đi đã dẫn tới đó: hàm `timDo` được gọi từ dòng 11. Những dòng có `<anonymous>` hoặc `node:internal` là code của Node và của ngôn ngữ, bạn bỏ qua.

**Bước ba, mở đúng dòng đó và hỏi: cái gì đang là `undefined`?** Ở dòng 5 có `it.title.toLowerCase()`. Chỉ có hai khả năng: `it` là `undefined`, hoặc `it.title` là `undefined`. Thông báo nói lỗi xảy ra khi đọc `toLowerCase`, tức là thứ ngay trước dấu chấm đó — `it.title` — mới là `undefined`.

**Bước bốn, đi ngược lên tìm nguồn.** `it` đến từ mảng `day`, mảng `day` ghép từ `items` và `themMot`. Nhìn dòng 9: `themMot` không có trường `title`. Tìm ra thủ phạm.

Sửa thì có hai hướng, và chọn hướng nào là một quyết định thật sự chứ không phải chuyện gõ phím. Hướng thứ nhất là vá tại chỗ dùng: `(it.title ?? '').toLowerCase()`. Hướng thứ hai là chặn từ nguồn: không cho một object thiếu `title` lọt vào mảng ngay từ đầu. Hướng thứ nhất nhanh, nhưng nếu dữ liệu thiếu `title` thì hai mươi chỗ khác trong ứng dụng cũng sẽ gặp vấn đề, và bạn sẽ vá hai mươi lần. Hướng thứ hai là điều Chương 7 nói tới.

Bốn loại lỗi hay gặp nhất, kèm nguyên nhân thật:

| Thông báo | Nguyên nhân thường gặp nhất |
|---|---|
| `Cannot read properties of undefined (reading 'x')` | Truy cập một trường trên thứ không tồn tại — thường là kết quả của `find` không tìm thấy |
| `x is not a function` | Gõ sai tên method, hoặc `x` là mảng mà bạn gọi method của chuỗi |
| `x is not defined` | Gõ sai tên biến, quên `import`, hoặc dùng biến trước dòng khai báo |
| `Unexpected token '<'` khi parse JSON | Máy chủ trả HTML báo lỗi thay vì JSON — kiểm tra đường dẫn API và status code |

Một mẹo cuối. Khi bí, đừng đoán. Chèn `console.log` ngay trước dòng lỗi và in ra chính cái biến đang nghi ngờ:

```js
// hoc-web/loi.js
return danhSach.filter((it) => {
  console.log('đang xét:', it);
  return it.title.toLowerCase().includes(tu);
});
```

Chạy lại, nhìn dòng cuối cùng được in ra trước khi lỗi xuất hiện. Đó chính là dữ liệu gây lỗi. Kỹ thuật thô sơ này giải quyết được phần lớn bug mà bạn gặp trong năm đầu.

---

## 6.16 Tự kiểm tra

Trả lời không nhìn lại sách. Nếu có câu nào ngập ngừng, quay lại đúng mục tương ứng.

1. Ba nơi chạy được JavaScript là gì, và mỗi nơi cho bạn truy cập vào thứ gì mà hai nơi kia không có?
2. `const doAn = { ten: 'Ô' }` rồi `doAn.ten = 'Dù'` — dòng thứ hai có lỗi không? Vì sao?
3. `0 == ''` cho kết quả gì, `0 === ''` cho kết quả gì, và vì sao quy tắc là luôn dùng `===`?
4. Kể tám giá trị falsy. Mảng rỗng `[]` có nằm trong đó không?
5. Khác biệt giữa `map` và `filter` về độ dài mảng trả về?
6. Hai lỗi kinh điển khi dùng `reduce` là gì?
7. Vì sao trong sách này tôi luôn viết `[...items].sort(...)` chứ không viết `items.sort(...)`?
8. `soLuot ?? 0` và `soLuot || 0` khác nhau ở trường hợp nào?
9. Một hàm có từ khoá `async` trả về kiểu gì, kể cả khi bên trong nó `return 42`?
10. Vì sao `fetch` không tự ném lỗi khi máy chủ trả về 404, và bạn phải viết thêm dòng nào?
11. Vì sao nên dùng `textContent` thay cho `innerHTML` khi hiển thị tiêu đề món đồ do học sinh nhập?
12. Event delegation là gì, và nó dựa trên cơ chế nào của trình duyệt?
13. Trong stack trace, bạn đọc dòng nào trước, và bỏ qua những dòng nào?

**Ba bài làm tay.** Dùng bộ dữ liệu `du-lieu.js` ở mục 6.8.

Bài một: viết hàm `thongKeTheoVitri(items)` trả về một mảng object dạng `{ location, soLuong }`, sắp giảm dần theo `soLuong`. Gợi ý: `reduce` rồi `Object.entries` rồi `map` rồi `sort`.

Bài hai: viết hàm `capNhatTrangThai(items, id, trangThaiMoi)` trả về **mảng mới** trong đó đúng một món đổi `status`, mọi món khác giữ nguyên, và mảng gốc không bị sửa. Gợi ý: `map` kết hợp toán tử ba ngôi và spread.

Bài ba: nối vào trang HTML một ô `<select>` cho phép lọc theo `kind` là `LOST`, `FOUND` hoặc tất cả, chạy song song với ô tìm kiếm chữ. Hai bộ lọc phải cộng dồn với nhau chứ không ghi đè nhau.

---

## 6.17 Prompt cho chương này

Ba prompt dưới đây dùng khi bạn bí. Chép nguyên vào Claude hoặc ChatGPT, sửa phần trong ngoặc vuông cho khớp tình huống của bạn.

### Prompt 1 — Nhờ giải thích một đoạn code JavaScript bạn không hiểu

```text
# ROLE
Bạn là một senior JavaScript engineer đang kèm một học sinh lớp 12 chưa từng lập trình
trước chương này. Bạn giải thích chậm, đi từ hình ảnh đời thường trước khi gọi tên khái niệm.

# CONTEXT
Tôi đang học Chương 6 của cuốn "Dựng LostLink School từ số không".
Tôi đã học: biến let/const, kiểu dữ liệu, hàm, arrow function, if/for.
Tôi CHƯA học: React, TypeScript, class, this, prototype.
Đoạn code tôi không hiểu, nằm ở file hoc-web/app.js:

[dán đoạn code vào đây, tối đa 25 dòng]

# GOAL
Giải thích đoạn code này để tôi hiểu nó làm gì và vì sao nó được viết như vậy,
đủ để tôi tự sửa nó khi yêu cầu thay đổi.

# CONSTRAINTS
- Viết bằng tiếng Việt, giữ nguyên mọi thuật ngữ kỹ thuật bằng tiếng Anh.
- Không dùng bất kỳ khái niệm nào trong danh sách "CHƯA học" ở trên.
- Không viết lại đoạn code theo cách khác trừ khi tôi hỏi.
- Không dùng emoji.

# RULES
1. Bắt đầu bằng một câu duy nhất tóm tắt đoạn code làm gì.
2. Giải thích theo cụm dòng, không theo từng dòng. Ghi rõ "Dòng 3-7 làm việc gì".
3. Với mỗi method của mảng xuất hiện, nói rõ nó trả về kiểu gì và có sửa mảng gốc không.
4. Chỉ ra đúng một chỗ trong đoạn code dễ gây lỗi nhất và mô tả lỗi đó trông ra sao.
5. Kết thúc bằng một câu hỏi kiểm tra để tôi tự trả lời.

# OUTPUT
Trả về văn bản thuần, không quá 500 từ, chia thành các đoạn văn ngắn.
Không kèm lời dẫn, không kèm lời chào.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đã tránh hết mọi khái niệm trong danh sách CHƯA học chưa?
- [ ] Mỗi cụm dòng đã ghi rõ số dòng chưa?
- [ ] Đã chỉ ra đúng MỘT chỗ dễ gây lỗi, không phải liệt kê năm chỗ?
- [ ] Có câu hỏi kiểm tra ở cuối chưa?
```

**Vì sao prompt này viết như vậy.** Phần quyết định là danh sách "CHƯA học" trong `# CONTEXT`. Không có nó, mô hình sẽ giải thích `filter` bằng cách nhắc tới `this` hoặc so sánh với React, và bạn lại có thêm ba khái niệm chưa biết cần đi tra. Ràng buộc "không viết lại đoạn code theo cách khác" cứu bạn khỏi một thói quen rất hay gặp của mô hình: thay vì giải thích code của bạn, nó đưa ra một phiên bản "tốt hơn" mà bạn cũng không hiểu nốt. Quy tắc số 3 nhắm thẳng vào hai thứ gây bug nhiều nhất ở mục 6.8 — kiểu trả về và việc có sửa mảng gốc hay không. Và mục `# EVALUATION` không phải trang trí: nó buộc mô hình đọc lại câu trả lời một lượt trước khi gửi, và trong thực tế nó loại được khoảng một nửa số lần trả lời lạc đề.

### Prompt 2 — Nhờ tìm nguyên nhân một lỗi runtime

```text
# ROLE
Bạn là một engineer chuyên debug JavaScript. Bạn không đoán mò; bạn suy luận từ
stack trace và từ dữ liệu, và bạn nói rõ khi thông tin chưa đủ để kết luận.

# CONTEXT
Dự án: trang HTML tĩnh trong thư mục hoc-web/, chạy bằng `npx serve .`.
Không dùng framework. ES module, file nạp qua <script type="module" src="app.js">.
Node version: [gõ `node -v` rồi dán kết quả vào đây].

File app.js, phần liên quan:
[dán code]

Dữ liệu đầu vào, file du-lieu.js:
[dán 2-3 phần tử đầu của mảng items]

Thông báo lỗi đầy đủ, chép nguyên từ terminal hoặc Console:
[dán stack trace]

# GOAL
Xác định nguyên nhân gốc của lỗi và đưa ra bản sửa nhỏ nhất làm code chạy đúng.

# CONSTRAINTS
- Không đề xuất cài thêm thư viện.
- Không viết lại kiến trúc, không đổi tên biến đang có.
- Bản sửa không được vượt quá 10 dòng thay đổi.
- Giữ nguyên ES module, không đổi sang CommonJS.

# RULES
1. Trước hết, nêu nguyên nhân gốc trong đúng một câu.
2. Trích đúng dòng trong stack trace dẫn tới kết luận đó, và giải thích cách đọc nó.
3. Đưa ra bản sửa dưới dạng diff, mỗi khối code ghi đường dẫn file ở dòng comment đầu tiên.
4. Nói rõ vì sao bản sửa này là "sửa từ nguồn" hay chỉ là "vá tại chỗ dùng".
5. Nếu stack trace tôi dán chưa đủ để kết luận, hỏi tôi đúng một câu thay vì đoán.

# OUTPUT
Trả về theo đúng bốn phần, có tiêu đề: NGUYÊN NHÂN / BẰNG CHỨNG / BẢN SỬA / CẢNH BÁO.
Code trong khối ```js. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Nguyên nhân đã được nêu trong một câu duy nhất chưa?
- [ ] Có trích dòng cụ thể của stack trace làm bằng chứng chưa?
- [ ] Bản sửa có dưới 10 dòng thay đổi không?
- [ ] Đã nói rõ đây là sửa từ nguồn hay vá tại chỗ chưa?
```

**Vì sao prompt này viết như vậy.** Ba khối dữ liệu trong `# CONTEXT` — code, dữ liệu đầu vào, stack trace — là ba thứ mà thiếu bất kỳ cái nào thì mô hình sẽ đoán. Kinh nghiệm rất cụ thể: nếu chỉ dán code mà không dán dữ liệu, mô hình gần như luôn trả lời "có thể `item` bị `undefined`" mà không nói được vì sao. Ràng buộc "không quá 10 dòng thay đổi" ngăn một hành vi phiền phức khác: mô hình viết lại toàn bộ file theo phong cách nó thích, và bạn mất hẳn khả năng đối chiếu với bản cũ. Quy tắc số 4 là thứ bạn học được ở mục 6.15 — phân biệt vá tại chỗ và sửa từ nguồn — và ép mô hình nói ra giúp bạn tự quyết định thay vì dán bừa bản sửa vào.

### Prompt 3 — Nhờ viết một hàm lọc mới theo đúng ràng buộc của bạn

```text
# ROLE
Bạn là một engineer viết JavaScript thuần, không framework, cho một dự án web
của học sinh trung học. Bạn viết code ngắn, đọc được, không dùng tính năng mới hơn ES2022.

# CONTEXT
Dự án LostLink School, thư mục học tập hoc-web/.
File du-lieu.js export một mảng `items`, mỗi phần tử có các trường:
id (string), kind ('LOST' | 'FOUND'), title (string), category (string),
color (string), location (string), status ('ACTIVE' | 'MATCHED' | 'RETURNED'),
reportedAt (chuỗi ISO 8601), anh (number), tags (mảng string).
Đã có sẵn hàm `chuanHoa(s)` trong hoc-web/lib/loc.js, bỏ dấu tiếng Việt và hạ chữ thường.

# GOAL
Viết hàm `locItems(items, boLoc)` trả về mảng item đã lọc và đã sắp xếp,
dùng được ngay trong hàm veDanhSachAnToan ở app.js.
`boLoc` là object có thể có các trường: tuKhoa, kind, status, sapXep.

# CONSTRAINTS
- JavaScript thuần, ES module, không cài thêm thư viện.
- KHÔNG sửa mảng items gốc dưới bất kỳ hình thức nào.
- Mọi trường trong boLoc đều tuỳ chọn; thiếu trường nào thì bỏ qua tiêu chí đó.
- Dùng chuanHoa cho mọi so sánh chữ, để gõ không dấu vẫn tìm ra.
- sapXep chỉ nhận 'moi-nhat' hoặc 'ten-az'; giá trị khác thì giữ nguyên thứ tự.

# RULES
1. Một hàm duy nhất được export, tên đúng `locItems`.
2. Tìm theo tuKhoa phải quét cả title, location và tags.
3. Sắp theo tên dùng localeCompare với locale 'vi'.
4. Ghi đường dẫn file ở dòng comment đầu tiên của khối code.
5. Kèm 4 dòng gọi thử ở cuối, mỗi dòng một bộ lọc khác nhau, có comment ghi kết quả mong đợi.

# OUTPUT
Trả về đúng một khối code ```js, không quá 45 dòng, kể cả 4 dòng gọi thử.
Không kèm lời giải thích trước hay sau khối code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có chỗ nào gọi .sort() hay .splice() trực tiếp lên items gốc không?
- [ ] Bộ lọc rỗng {} có trả về đủ toàn bộ items không?
- [ ] Gõ 'chia khoa' không dấu có tìm ra 'Chìa khoá xe đạp' không?
- [ ] Có dùng tính năng nào mới hơn ES2022 không?
```

**Vì sao prompt này viết như vậy.** Khối mô tả mười trường dữ liệu trong `# CONTEXT` là phần tốn công nhất và cũng đáng giá nhất. Không có nó, mô hình sẽ tự bịa ra tên trường — `name` thay cho `title`, `place` thay cho `location` — và bạn nhận về một hàm không chạy được với dữ liệu thật của mình. Ràng buộc "KHÔNG sửa mảng items gốc" viết hoa có chủ ý, vì đây đúng là chỗ mô hình hay sai nhất: `sort` mặc định sửa tại chỗ, và câu hỏi đầu tiên trong `# EVALUATION` tồn tại chỉ để bắt lỗi đó. Yêu cầu bốn dòng gọi thử kèm kết quả mong đợi biến câu trả lời thành thứ bạn kiểm chứng được trong ba mươi giây, thay vì phải đọc hiểu toàn bộ rồi mới biết nó đúng hay sai. Giới hạn 45 dòng ngăn mô hình thêm bảy tầng xử lý ngoại lệ mà bạn chưa cần.

---

## 6.18 Nếu bị kẹt

**Trang trắng, không có gì hiện ra.** Nhấn `F12`, sang tab Console, tìm dòng chữ đỏ. Chín trong mười trường hợp là lỗi cú pháp làm cả file dừng ngay dòng đầu. Nếu Console trống trơn thì kiểm tra thẻ `<script>`: đường dẫn `src` có đúng không, tên file có đúng chữ hoa chữ thường không.

**`Failed to load module script` hoặc lỗi CORS khi mở file HTML.** Bạn đang mở file bằng cách nhấp đúp, tức là qua địa chỉ `file:///`. Module không chạy được như vậy. Chạy `npx serve .` trong thư mục `hoc-web/` rồi mở địa chỉ `http://localhost:...`.

**`Cannot use import statement outside a module`.** Chạy bằng Node mà file chưa được coi là ES module. Hai cách sửa: đổi đuôi file thành `.mjs`, hoặc tạo file `hoc-web/package.json` với nội dung `{ "type": "module" }`.

**`console.log` in ra `Promise { <pending> }`.** Bạn quên `await`. Kiểm tra hàm gọi có `async` ở đầu chưa, và dòng gọi có `await` chưa.

**Hàm chạy nhưng luôn trả về `undefined`.** Ba khả năng theo thứ tự phổ biến: quên `return`; dùng arrow function nhiều dòng mà quên `return`; hoặc dùng `forEach` ở chỗ đáng lẽ phải dùng `map`.

**Bộ lọc luôn trả về mảng rỗng.** In `console.log(tuKhoa, items.length)` ngay đầu hàm lọc. Thường là do so sánh chữ hoa với chữ thường, hoặc do khoảng trắng thừa mà `trim()` chưa cắt.

**Danh sách trên trang không đổi khi gõ.** Kiểm tra ba chỗ theo thứ tự: `querySelector` có tìm thấy phần tử không, in ra xem có `null` không; tên sự kiện có đúng `'input'` không; hàm vẽ lại có thật sự được gọi bên trong listener không.

**Vẫn không ra.** Rút gọn về ví dụ nhỏ nhất còn tái hiện được lỗi: một file mới, ba dòng, dữ liệu cứng viết thẳng vào. Nếu ba dòng đó chạy đúng, thêm dần từng phần cho tới khi lỗi xuất hiện. Phần vừa thêm chính là thủ phạm. Kỹ thuật này chậm nhưng chưa bao giờ thất bại.

Chương sau giải quyết đúng loại bug đã làm bạn mất thời gian nhất trong chương này: gõ sai tên một trường, và không ai báo cho tới lúc trang trắng xoá.

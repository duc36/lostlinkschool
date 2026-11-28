# Chương 0B — Cách đọc sách này

> **Sau chương này bạn làm được gì**
> - Đọc đúng mọi ký hiệu trong sách: chữ trong nền xám, chữ in đậm, tên phím, đường dẫn file
> - Nhận ra sáu loại hộp và biết hộp nào được phép đọc lướt, hộp nào không
> - Nhìn một khối code và biết ngay nó thuộc file nào, phải lưu vào đâu
> - Nhìn một khối lệnh terminal và biết phải mở cửa sổ nào, đứng ở thư mục nào, gõ phần nào
> - Áp dụng quy tắc 20 phút khi bị kẹt, thay vì ngồi thử ngẫu nhiên hai tiếng
>
> **Bạn cần có trước:** đã đọc Chương 0A.   **Thời gian ước lượng:** 30 phút

Một cuốn sách kỹ thuật khác một cuốn tiểu thuyết ở chỗ nó không được đọc từ đầu tới cuối với cùng một tốc độ. Có những đoạn bạn phải đọc chậm hơn tốc độ nói, mỗi câu một lần, tay đặt trên bàn phím. Có những đoạn bạn được phép lướt qua trong mười giây và quay lại khi cần. Nếu bạn đọc cả hai loại với cùng một tốc độ, bạn sẽ vừa mệt vừa nhớ ít.

Chương này là bản hướng dẫn sử dụng cho 51 chương còn lại. Nó ngắn, và nó tiết kiệm cho bạn nhiều giờ. Đọc hết một lượt bây giờ, rồi quay lại tra khi quên.

## 0B.1 Quy ước ký hiệu

Sách dùng đúng sáu quy ước hình thức, và mỗi quy ước mang một nghĩa cố định. Không có quy ước nào chỉ để cho đẹp.

`Chữ nằm trong nền xám` là thứ máy tính đọc: tên lệnh, tên file, tên thư mục, tên biến, tên hàm, giá trị, đường dẫn. Nguyên tắc để nhớ: nếu một cụm nằm trong nền xám, bạn gõ nó **đúng từng ký tự**, kể cả chữ hoa chữ thường, kể cả dấu gạch ngang và dấu chấm. `ItemStatus` khác `itemstatus`. `text-vi.ts` khác `text_vi.ts`. Máy tính không đoán ý bạn.

**Chữ in đậm** dùng cho hai việc, và chỉ hai việc. Một là gọi tên một thuật ngữ ở lần đầu nó xuất hiện trong chương, ví dụ **matching engine** ở chương trước. Hai là nhấn một mệnh đề mà bạn không được phép bỏ sót — mỗi mục nhiều nhất một mệnh đề như vậy. Nếu bạn thấy in đậm, hãy đọc chậm lại.

*Chữ nghiêng* dùng cho từ tiếng Anh chưa phải thuật ngữ chính thức, hoặc cho một cụm đang được nhắc đến như một cái tên chứ không như một khái niệm — kiểu *tutorial hell* ở chương trước.

Tên phím bấm viết trong nền xám và nối bằng dấu cộng: `Ctrl + C`, `Windows + R`, `Enter`. Khi sách viết `Ctrl + C`, nghĩa là giữ phím `Ctrl` rồi bấm `C`, không phải gõ ba ký tự.

Đường dẫn file luôn viết đầy đủ từ gốc dự án, dùng dấu gạch chéo xuôi: `app/src/lib/text-vi.ts`. Windows hiển thị đường dẫn bằng gạch chéo ngược `\`, nhưng mọi công cụ lập trình bạn sắp dùng đều chấp nhận gạch xuôi, và gạch xuôi thì giống nhau trên mọi hệ điều hành. Sách thống nhất dùng gạch xuôi trừ khi đang nói về đường dẫn Windows thật, ví dụ `C:\Users\Duc`.

Dấu mũi tên `→` dùng để mô tả một chuỗi thao tác trên giao diện: "VS Code → menu File → Open Folder" nghĩa là mở VS Code, bấm menu File, chọn mục Open Folder.

## 0B.2 Sáu loại hộp

Rải suốt sách là những khối chữ thụt vào, có một nhãn viết hoa ở đầu. Mỗi nhãn là một loại hộp, và sáu loại này phục vụ sáu mục đích khác nhau. Biết loại nào đang đọc thì bạn biết nên đọc nhanh hay chậm.

**Hộp thứ nhất — NÓI CHO NGƯỜI NGOÀI NGÀNH.** Giải thích một khái niệm mà không dùng một chữ kỹ thuật nào. Hộp này luôn xuất hiện *trước* phần giải thích kỹ thuật, không phải sau. Nếu bạn đọc hộp này mà không hình dung ra, đừng đọc tiếp phần kỹ thuật — hãy đọc lại hộp cho tới khi hình dung ra, vì phần kỹ thuật xây trên nền hình dung đó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Một database giống cuốn sổ ghi đồ thất lạc của bác bảo vệ, nhưng là cuốn sổ mà mười người ghi cùng lúc được, tìm một dòng trong ba mươi nghìn dòng chỉ mất một phần nghìn giây, và không bao giờ bị ai xé mất trang.

**Hộp thứ hai — GÕ GÌ, GÕ Ở ĐÂU.** Chỉ rõ cửa sổ nào, thư mục nào, và trạng thái nào của máy. Đây là hộp mà người mới học hay bỏ qua nhất và trả giá đắt nhất. Rất nhiều giờ bị mất vì gõ đúng lệnh ở sai thư mục.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở PowerShell, không phải Command Prompt. Đưa nó về thư mục `lostlink-school/app` bằng lệnh `cd`. Kiểm tra bằng cách gõ `pwd` — dòng trả về phải kết thúc bằng `\lostlink-school\app`. Nếu không phải, mọi lệnh sau đó sẽ báo lỗi không tìm thấy file.

**Hộp thứ ba — ĐÁNH ĐỔI.** Nói cái giá của một lựa chọn, và nói rõ khi nào thì *không* nên dùng. Hộp này tồn tại vì phần lớn tài liệu kỹ thuật chỉ dạy bạn cách dùng một thứ, không dạy bạn khi nào nên tránh nó. Đọc hộp này chậm — đây là chỗ phân biệt người biết dùng công cụ với người hiểu công cụ.

> **ĐÁNH ĐỔI.** Lưu ảnh dưới dạng chuỗi base64 ngay trong database làm mọi thứ đơn giản hơn: không cần dịch vụ lưu trữ ngoài, không cần khoá truy cập, backup database là backup luôn ảnh. Cái giá là mỗi ảnh phình lên khoảng 33% so với file gốc, mọi query đọc item đều kéo theo ảnh dù giao diện không cần, và tới khoảng vài nghìn ảnh thì database chậm thấy rõ. Đừng dùng cách này khi ảnh do người dùng upload và số lượng không có trần.

**Hộp thứ tư — CHẾ ĐỘ HỎNG.** Mô tả một cách hỏng cụ thể: nó hỏng thế nào, thông báo lỗi trông ra sao, và sửa theo thứ tự nào. Hộp này là thứ đáng giá nhất khi bạn đang bí lúc mười một giờ đêm. Khi bạn gặp lỗi, việc đầu tiên nên làm là quay lại chương đang đọc và tìm hộp đỏ này.

> **CHẾ ĐỘ HỎNG.** Nếu terminal hiện `'node' is not recognized as an internal or external command`, nghĩa là Windows không tìm thấy chương trình tên `node`. Nguyên nhân theo thứ tự khả năng: (1) bạn chưa cài Node.js; (2) đã cài nhưng chưa mở lại cửa sổ terminal sau khi cài, nên biến `PATH` trong cửa sổ cũ vẫn là bản cũ; (3) đã cài nhưng trình cài đặt không thêm vào `PATH`. Sửa theo thứ tự: đóng terminal, mở cửa sổ mới, gõ lại. Vẫn lỗi thì cài lại. Vẫn lỗi thì xem mục 0D.10.

**Hộp thứ năm — TỪ HỆ THỐNG THẬT.** Trỏ tới chỗ mà khái niệm vừa nói xuất hiện trong chính LostLink School: file nào, thư mục nào, model nào. Hộp này biến một khái niệm trừu tượng thành một địa chỉ bạn mở ra xem được.

> **TỪ HỆ THỐNG THẬT.** Quy tắc chuẩn hoá tiếng Việt được nhắc ở đây nằm trong `app/src/lib/text-vi.ts`, và nó được matching engine ở `app/src/server/matching/` gọi tới trước mọi phép so sánh mô tả. Chương 23 mở file này ra và đọc từng hàm.

**Hộp thứ sáu — DỪNG LẠI VÀ THỬ.** Một bài tập nhỏ, khoảng năm phút, làm ngay tại chỗ. Đây là loại hộp duy nhất mà bạn *không được* đọc lướt. Sách đặt nó ở đúng chỗ mà việc tự tay làm sẽ khoá kiến thức lại; đọc qua rồi đi tiếp thì đoạn sau sẽ mờ dần.

> **DỪNG LẠI VÀ THỬ.** Mở trình duyệt, vào một trang bất kỳ, bấm `F12` để mở DevTools, chọn tab Network, rồi bấm `F5` để tải lại trang. Đếm xem có bao nhiêu dòng hiện ra trong danh sách. Con số đó là số file mà trình duyệt của bạn vừa tải về chỉ để hiển thị một trang. Ghi con số đó ra giấy; Chương 2 sẽ giải thích từng cột trong bảng ấy.

## 0B.3 Cách đọc một khối code

Mọi khối code trong sách đều có **dòng đầu tiên là một comment ghi đường dẫn file**. Comment là dòng chú thích mà máy bỏ qua khi chạy; ở đây sách mượn nó để nói cho bạn biết đoạn code này thuộc về file nào.

```ts
// app/src/lib/text-vi.ts
export function normalizeVi(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
```

Dòng đầu — `// app/src/lib/text-vi.ts` — không phải một phần của chương trình. Nó nói: nội dung bên dưới thuộc file `text-vi.ts`, nằm trong thư mục `lib`, nằm trong `src`, nằm trong `app`, tính từ thư mục gốc của dự án. Khi bạn gõ lại đoạn này, bạn **không gõ dòng comment đó** — bạn tạo đúng file ở đúng đường dẫn đó rồi gõ từ dòng thứ hai trở xuống. Ký hiệu comment thay đổi theo loại file: `//` cho JavaScript và TypeScript, `<!-- -->` cho HTML, `/* */` cho CSS, `#` cho file cấu hình và script shell. Đoạn `normalizeVi` ở trên là bản bạn sẽ tự viết ở Chương 23; ở đây nó chỉ đóng vai một khối code mẫu để bạn tập đọc.

Với mọi khối code dài hơn mười dòng, ngay bên dưới sẽ có một đoạn giải thích **theo cụm dòng**, không phải từng dòng một. Ví dụ cho đoạn trên: dòng 4 hạ mọi chữ về chữ thường; dòng 5 và 6 tách dấu tiếng Việt ra khỏi chữ cái rồi xoá dấu, biến "ba lô" và "bà lỗ" thành cùng một chuỗi; dòng 7 xử lý riêng chữ `đ` vì nó không tách dấu được như các chữ khác; dòng 8 đến 10 bỏ mọi ký tự không phải chữ và số, gộp nhiều khoảng trắng thành một, rồi cắt khoảng trắng thừa ở hai đầu.

Có ba mức khối code, và cách xử lý khác nhau:

| Dấu hiệu | Nghĩa là gì | Bạn phải làm gì |
|---|---|---|
| Có đường dẫn file ở dòng đầu | Code thật, sẽ nằm trong dự án | Tạo file đúng đường dẫn, gõ vào, lưu lại |
| Có ghi chú `// minh hoạ, không gõ` | Ví dụ để hiểu khái niệm | Đọc, hiểu, không tạo file |
| Có ghi chú `// bản sai — đừng dùng` | Một lỗi thường gặp được trưng ra | Đọc kỹ, nhớ hình dạng của nó, không gõ |

Một quy tắc cứng: **code trong sách khớp từng ký tự với code thật trong thư mục `app/`**. Nếu bạn gõ đúng mà máy báo lỗi, khả năng cao là bạn gõ thiếu một dấu, chứ không phải sách sai. Đọc lại thật chậm, so từng dòng, đặc biệt là dấu ngoặc và dấu chấm phẩy.

## 0B.4 Cách đọc một khối lệnh terminal

Khối lệnh terminal khác khối code ở chỗ nó không tạo ra file — nó bảo máy tính làm một việc ngay lập tức. Mọi khối lệnh trong sách đều có **dòng đầu là comment ghi rõ chạy ở đâu**.

```bash
# chạy trong thư mục lostlink-school/app
npm install
npm run dev
```

Dòng đầu bắt đầu bằng `#`, và bạn không gõ nó. Dòng đó nói: trước khi gõ hai lệnh bên dưới, terminal của bạn phải đang đứng ở thư mục `lostlink-school/app`. Chương 1 dạy bạn cách đưa terminal về đúng thư mục và cách kiểm tra xem nó đang đứng ở đâu.

Bạn cũng sẽ gặp những dòng bắt đầu bằng ký hiệu nhắc lệnh của terminal. Trong sách này, khi cần chỉ rõ terminal nào, ký hiệu được viết ra và **bạn không gõ nó**:

```text
PS C:\Users\Duc\lostlink-school\app> node -v
v24.9.0
```

Dòng thứ nhất: `PS C:\Users\Duc\lostlink-school\app>` là phần máy tự in ra, cho biết bạn đang dùng PowerShell và đang đứng ở thư mục nào. Phần bạn gõ chỉ là `node -v`. Dòng thứ hai, `v24.9.0`, là thứ máy trả về. Sách in cả hai để bạn đối chiếu: nếu máy bạn trả về một dòng bắt đầu bằng `v24.` thì đúng, còn nếu trả về `v18.` hay một câu tiếng Anh nói không tìm thấy lệnh, thì có chuyện cần sửa.

Khi một lệnh dài quá một dòng, sách xuống dòng bằng dấu gạch chéo ngược ở cuối dòng trước. Bạn gõ liền một hơi cũng được, hoặc gõ đúng như in cũng được — cả hai cách đều chạy.

> **GÕ GÌ, GÕ Ở ĐÂU.** Có ba loại cửa sổ dòng lệnh trên Windows 11 và sách phân biệt rõ ba loại. `PowerShell` là loại mặc định, dùng cho hầu hết mọi việc. `Git Bash` là loại đi kèm khi cài Git, dùng khi một lệnh viết theo kiểu Linux mà PowerShell không hiểu. `Command Prompt` — cửa sổ đen chữ trắng kiểu cũ — sách không dùng, và nếu bạn lỡ mở nó thì nhiều lệnh sẽ báo lỗi khó hiểu. Chương 0D mục 0D.8 giải thích cách phân biệt ba cửa sổ này chỉ bằng cách nhìn dòng đầu tiên.

## 0B.5 Đọc một mục theo trình tự nào

Gần như mọi mục kỹ thuật trong sách được dựng theo cùng một trình tự, và biết trước trình tự đó giúp bạn đọc nhanh hơn. Bảng dưới đây là bản đồ của một mục điển hình.

| Thứ tự | Thành phần | Trả lời câu hỏi gì | Đọc thế nào |
|---|---|---|---|
| 1 | Hộp NÓI CHO NGƯỜI NGOÀI NGÀNH | Hình dung được không? | Chậm. Không hình dung được thì đừng đi tiếp |
| 2 | Một hoặc hai đoạn văn | Nó thật sự là gì, cơ chế bên dưới ra sao | Tốc độ bình thường |
| 3 | Khối code hoặc khối lệnh | Gõ gì, vào đâu | Rất chậm, tay đặt trên bàn phím |
| 4 | Giải thích theo cụm dòng | Từng nhóm dòng làm việc gì | Chậm, đối chiếu với khối phía trên |
| 5 | Hình ASCII hoặc sơ đồ | Thứ tự, phân tầng, hoặc trục thời gian | Nhìn, không đọc |
| 6 | Hộp TỪ HỆ THỐNG THẬT | Chỗ này nằm ở file nào trong dự án | Lướt, ghi lại đường dẫn |
| 7 | Hộp ĐÁNH ĐỔI | Cái giá là gì, khi nào không nên dùng | Chậm |
| 8 | Hộp CHẾ ĐỘ HỎNG | Nó hỏng ra sao, sửa theo thứ tự nào | Lướt lần đầu, quay lại khi gặp lỗi |
| 9 | Hộp DỪNG LẠI VÀ THỬ | Bạn có thật sự làm được không | Làm, không đọc |

Trình tự này không phải luật cứng — có mục thiếu vài thành phần, có mục đảo hai bước. Nhưng bốn thành phần đầu gần như luôn xuất hiện theo đúng thứ tự ấy.

Một lời khuyên về nhịp đọc. Với mỗi chương, hãy đọc một lượt nhanh từ đầu tới cuối, không gõ gì, chỉ để biết chương này sẽ dẫn tới đâu. Lượt đầu mất khoảng mười lăm phút. Sau đó quay lại đọc lượt hai và gõ theo. Lượt hai mất gấp bốn lần lượt một, và nó dễ hơn nhiều so với việc gõ ngay từ lượt đầu, vì bạn đã biết trước đoạn code đang viết dở sẽ dùng vào việc gì.

## 0B.6 Cách đánh số chương và mục

Bốn chương mở đầu đánh số bằng chữ: 0A là lời nói đầu, 0B là chương bạn đang đọc, 0C là bản đồ 12 tuần, 0D là phần cài đặt máy tính. Từ Chương 1 tới Chương 52 đánh số bằng số thường. Phụ lục đánh chữ A tới E.

Mục bên trong một chương mang số chương ở đầu: mục thứ ba của chương 23 là `23.3`. Cách đánh số này để khi sách viết "xem mục 24.5" thì bạn biết ngay phải giở tới chương nào mà không cần tra mục lục.

Ba mục cuối của mọi chương luôn cố định về vai trò, dù số của chúng thay đổi theo độ dài chương:

**Tự kiểm tra** là bảy tới mười câu hỏi. Đừng trả lời trong đầu — hãy trả lời thành lời, hoặc viết ra. Có một khoảng cách rất lớn giữa "tôi thấy quen quen" và "tôi nói ra được", và bài tự kiểm tra tồn tại để đo đúng khoảng cách đó.

**Prompt cho chương này** là ít nhất hai prompt hoàn chỉnh, kèm giải thích. Mục 0B.7 nói kỹ hơn.

**Nếu bị kẹt** liệt kê những chỗ mà người học thường tắc trong chính chương đó, kèm cách gỡ theo thứ tự. Khi bạn tắc, đây là chỗ mở ra đầu tiên, trước cả Google.

## 0B.7 Mục "Prompt cho chương này" và vì sao nó tồn tại

Bảy phần bắt buộc của một prompt trong sách này là `ROLE`, `CONTEXT`, `GOAL`, `CONSTRAINTS`, `RULES`, `OUTPUT`, `EVALUATION`, viết đúng thứ tự đó, viết hoa đúng như vậy, mỗi phần bắt đầu bằng một dòng `#`.

Cấu trúc này không phải nghi lễ. Mỗi phần chặn một kiểu sai cụ thể, và bạn nhìn thấy điều đó rõ nhất khi bỏ một phần đi.

`ROLE` đặt mô hình vào một vai. Bỏ nó đi, mô hình chọn vai mặc định, thường là một trợ lý viết cho người đã biết nghề, và bạn nhận về câu trả lời dày đặc thuật ngữ không chú giải.

`CONTEXT` mô tả dự án, stack, version, và những file đã có. Đây là phần dài nhất và quan trọng nhất. Thiếu version, mô hình sẽ viết code cho version phổ biến nhất trong dữ liệu huấn luyện của nó, thường là bản cũ hơn bản bạn đang dùng, và bạn nhận về code gọi những hàm đã bị bỏ.

`GOAL` nói kết quả cuối cùng trông thế nào. Một `GOAL` viết tốt luôn có mệnh đề "kết quả cuối cùng là…", vì nếu bạn không viết nổi mệnh đề đó thì chính bạn cũng chưa biết mình muốn gì.

`CONSTRAINTS` là danh sách những thứ bị cấm: không được dùng thư viện ngoài, không được sửa file nào, phải giữ nguyên tên hàm nào. Người mới học hay bỏ qua phần này và sau đó ngạc nhiên khi mô hình cài thêm bốn package không cần thiết.

`RULES` là các quy tắc về cách làm, đánh số. Khác `CONSTRAINTS` ở chỗ `CONSTRAINTS` nói *không được*, còn `RULES` nói *phải theo trình tự nào*.

`OUTPUT` mô tả hình dạng câu trả lời: trả về file gì, đặt ở đâu, có kèm lời dẫn không. Câu "Không kèm lời dẫn" tiết kiệm cho bạn rất nhiều thao tác xoá tay.

`EVALUATION` là danh sách kiểm mà mô hình phải tự chạy qua trước khi trả lời. Đây là phần lạ nhất với người mới, và cũng là phần có tác dụng đo được nhất: một prompt có `EVALUATION` trả về kết quả đúng yêu cầu thường xuyên hơn hẳn cùng prompt đó bỏ phần này đi.

Mục "Prompt cho chương này" tồn tại vì hai lý do. Lý do thứ nhất mang tính thực dụng: bạn sẽ dùng AI, nên tốt hơn là bạn dùng bản prompt đã được viết cẩn thận thay vì gõ "viết cho tôi cái form báo mất đồ". Lý do thứ hai quan trọng hơn: viết được một prompt bảy phần cho một chương nghĩa là bạn đã nắm được nội dung chương đó. Phần `CONTEXT` buộc bạn nhớ lại stack, phần `CONSTRAINTS` buộc bạn nhớ lại những chỗ dễ sai, phần `EVALUATION` buộc bạn nghĩ ra tiêu chí đúng sai. Prompt là một bài tập trá hình.

> **DỪNG LẠI VÀ THỬ.** Giở lại mục 0A.7 ở chương trước, đọc prompt thứ nhất, rồi che phần `EVALUATION` đi và tự viết lại phần đó bằng lời của bạn. Bạn sẽ nghĩ ra được bao nhiêu gạch đầu dòng? Nếu ít hơn ba, hãy đọc lại mục 0B.7 một lần nữa. Bài tập này mất năm phút và nó là lần đầu tiên bạn viết prompt.

## 0B.8 Khi bị kẹt

Bạn sẽ bị kẹt. Không phải nếu, mà là bao nhiêu lần. Có một cách xử lý tốt và một cách xử lý tệ, và khác biệt giữa chúng đo được bằng giờ.

Cách tệ là thử ngẫu nhiên. Sửa một chỗ, chạy lại, vẫn lỗi, sửa chỗ khác, chạy lại, vẫn lỗi, đổi lại chỗ đầu, chạy lại. Sau hai tiếng bạn không biết mình đã thử gì và code đã bị sửa thành hình dạng nào. Đây là cách mất thời gian nhất, và gần như ai cũng làm ít nhất một lần.

Cách tốt bắt đầu bằng một quy tắc đơn giản: **quy tắc 20 phút**. Khi gặp lỗi, bạn có 20 phút để tự gỡ. Trong 20 phút đó, làm theo thứ tự này.

Bước một, đọc thông báo lỗi. Đọc thật, không liếc. Thông báo lỗi thường dài và trông đáng sợ, nhưng dòng có ích thường là dòng đầu tiên và dòng có chứa tên file của bạn. Chương 1 mục 1.8 dạy cách bóc một thông báo lỗi ra thành ba phần.

Bước hai, tìm hộp CHẾ ĐỘ HỎNG trong chương đang đọc. Nếu lỗi bạn gặp là lỗi thường gặp, nó nằm ở đó.

Bước ba, kiểm tra ba thứ mà tám mươi phần trăm lỗi của người mới học rơi vào: bạn có đang đứng đúng thư mục không, bạn có lưu file chưa, và bạn có gõ đúng chữ hoa chữ thường không.

Bước bốn, thu nhỏ vấn đề. Nếu một trang không chạy, hãy xoá dần từng phần cho tới khi nó chạy lại, rồi thêm ngược từng phần vào cho tới khi nó hỏng. Phần vừa thêm vào là thủ phạm. Kỹ thuật này tên là *bisect*, và nó tìm ra nguyên nhân nhanh hơn mọi cách đoán.

Hết 20 phút mà chưa xong, dừng lại và **viết câu hỏi ra giấy theo bốn dòng**: tôi đang cố làm gì, tôi đã thử gì, tôi thấy gì trên màn hình, tôi mong thấy gì. Viết xong bốn dòng này, một tỷ lệ đáng kể trường hợp bạn sẽ tự nhìn ra câu trả lời — vì viết ra buộc bạn phải cụ thể. Nếu vẫn chưa ra, dán đúng bốn dòng đó vào Google, vào một diễn đàn, hoặc vào một mô hình AI. Bốn dòng đó là định dạng câu hỏi mà ai cũng trả lời được.

Còn nếu đã quá bốn mươi phút và bạn đang cáu, hãy đứng dậy đi uống nước. Nghe như lời khuyên rỗng, nhưng nó là một kỹ thuật gỡ lỗi có thật: bộ não bạn đang mắc kẹt trong một giả định sai, và nó chỉ nhả giả định đó ra khi bạn ngừng nhìn màn hình.

## 0B.9 Tự kiểm tra

1. Khi thấy một cụm chữ trong nền xám, bạn phải gõ nó như thế nào?
2. Sáu loại hộp là gì? Loại nào bạn không được phép đọc lướt, và vì sao?
3. Dòng đầu tiên của một khối code trong sách chứa thông tin gì, và bạn có gõ nó không?
4. Dòng đầu tiên của một khối lệnh terminal chứa thông tin gì, và vì sao thông tin đó quan trọng?
5. Trong khối `PS C:\Users\Duc\app> node -v`, phần nào là do bạn gõ, phần nào là do máy in ra?
6. Kể tên bảy phần của một prompt theo đúng thứ tự.
7. Phần `CONSTRAINTS` khác phần `RULES` ở điểm nào?
8. Quy tắc 20 phút gồm bốn bước. Kể ra ít nhất ba bước.
9. Bốn dòng của một câu hỏi viết tốt là gì?
10. Sách khuyên đọc mỗi chương mấy lượt, và lượt đầu làm gì?

## 0B.10 Prompt cho chương này

```text
# ROLE
Bạn là một biên tập viên sách kỹ thuật tiếng Việt. Bạn kiểm tra bản thảo theo một bộ quy
tắc cho trước và báo cáo vi phạm, không viết lại nội dung giúp tác giả.

# CONTEXT
Tôi đang viết ghi chú học tập theo khuôn của một cuốn sách kỹ thuật. Khuôn đó quy định:
mọi khối code phải có dòng đầu là comment ghi đường dẫn file; mọi khối lệnh terminal phải
có dòng đầu là comment ghi rõ chạy trong thư mục nào; thuật ngữ kỹ thuật giữ nguyên tiếng
Anh và chú giải ngắn ở lần đầu xuất hiện; không dùng các từ đệm rỗng nghĩa (thực hiện,
tiến hành, đảm bảo, toàn diện, mạnh mẽ, liền mạch).
Tôi sẽ dán ghi chú của tôi ngay sau prompt này.

# GOAL
Tìm mọi chỗ ghi chú của tôi vi phạm khuôn trên. Kết quả cuối cùng là một danh sách vi phạm
mà tôi sửa được từng cái một, không phải một bản viết lại.

# CONSTRAINTS
- Không sửa hộ tôi. Chỉ chỉ ra chỗ sai và nêu quy tắc bị vi phạm.
- Không nhận xét về nội dung kỹ thuật đúng hay sai. Chỉ xét khuôn trình bày.
- Nếu ghi chú không vi phạm gì, trả lời đúng một dòng: "Không phát hiện vi phạm."
- Tiếng Việt.

# RULES
1. Mỗi vi phạm là một dòng, theo định dạng: <số dòng> | <quy tắc bị vi phạm> | <trích 8 từ>
2. Sắp xếp theo số dòng tăng dần.
3. Nếu một dòng vi phạm hai quy tắc, ghi thành hai dòng riêng.
4. Không gộp nhiều vi phạm giống nhau thành "và các chỗ tương tự".

# OUTPUT
Trả về một bảng ba cột, không kèm lời dẫn, không kèm lời kết. Sau bảng, thêm đúng một dòng
ghi tổng số vi phạm.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi dòng trong bảng đều có số dòng cụ thể, không có chữ "khoảng"
- [ ] Tôi không viết lại nội dung nào giúp tác giả
- [ ] Tôi không nhận xét đúng sai về kỹ thuật
- [ ] Số dòng trong bảng khớp với con số tổng ở cuối
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không sửa hộ tôi" là phần làm nên toàn bộ giá trị học tập của prompt này. Không có nó, mô hình sẽ trả về một bản viết lại đẹp đẽ, bạn dán vào, và bạn không học được gì về khuôn trình bày. Định dạng ba cột trong `RULES` biến câu trả lời thành thứ đếm được, nên bạn phát hiện ngay nếu mô hình bỏ sót. Quy tắc số 4 chặn một thói quen rất phổ biến của mô hình: liệt kê ba lỗi rồi viết "và các chỗ tương tự", khiến bạn phải tự dò lại từ đầu. Và câu "Nếu không vi phạm gì, trả lời đúng một dòng" trong `CONSTRAINTS` chặn kiểu trả lời lấy lòng — mô hình có xu hướng tìm ra lỗi kể cả khi không có, chỉ để trông có ích.

```text
# ROLE
Bạn là người ra đề kiểm tra. Bạn không giảng bài, bạn chỉ hỏi.

# CONTEXT
Tôi vừa đọc xong một chương nói về quy ước trình bày của một cuốn sách kỹ thuật: sáu loại
hộp callout (nói cho người ngoài ngành, gõ gì gõ ở đâu, đánh đổi, chế độ hỏng, từ hệ thống
thật, dừng lại và thử); quy tắc dòng đầu khối code là đường dẫn file; quy tắc dòng đầu khối
lệnh là thư mục chạy; bảy phần của một prompt (ROLE, CONTEXT, GOAL, CONSTRAINTS, RULES,
OUTPUT, EVALUATION); và quy tắc 20 phút khi bị kẹt.
Tôi chưa từng lập trình.

# GOAL
Ra cho tôi một đề kiểm tra 10 câu để xem tôi có nhớ đúng các quy ước trên không. Kết quả
cuối cùng là tôi biết chính xác mình quên mục nào.

# CONSTRAINTS
- Không câu nào có đáp án nằm sẵn trong chính câu hỏi.
- Ít nhất 4 câu phải là câu tình huống ("bạn thấy X trên màn hình, bạn làm gì"), không phải
  câu học thuộc.
- Không dùng câu hỏi trắc nghiệm.
- Tiếng Việt.

# RULES
1. Đánh số câu từ 1 đến 10.
2. Mỗi câu tối đa 2 dòng.
3. Sau khi ra đủ 10 câu, dừng lại và chờ tôi trả lời. Không đưa đáp án.
4. Khi tôi trả lời, chấm từng câu theo ba mức: đúng, thiếu ý, sai. Với mức "thiếu ý" và
   "sai", ghi rõ ý còn thiếu trong một câu.

# OUTPUT
Lượt đầu: chỉ 10 câu hỏi, không lời dẫn, không đáp án.
Lượt sau: bảng chấm 10 dòng, cột câu / mức / ý còn thiếu.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đủ 10 câu, đánh số liên tục
- [ ] Ít nhất 4 câu là câu tình huống
- [ ] Không câu nào tự chứa đáp án
- [ ] Tôi chưa đưa đáp án ở lượt này
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không câu nào có đáp án nằm sẵn trong chính câu hỏi" chặn một lỗi rất hay gặp khi nhờ mô hình ra đề: nó viết ra những câu kiểu "Hộp CHẾ ĐỘ HỎNG dùng để mô tả cách hỏng, đúng không?", tức là hỏi và trả lời cùng lúc. Yêu cầu ít nhất bốn câu tình huống là chỗ tách giữa nhớ và hiểu — học thuộc sáu tên hộp thì dễ, còn nhìn một màn hình lỗi và biết phải mở hộp nào ra đọc thì mới là thứ dùng được. Quy tắc số 3 tách phiên làm việc thành hai lượt, giữ cho bài kiểm tra vẫn là bài kiểm tra. Và phần `OUTPUT` mô tả riêng cho từng lượt, vì nếu chỉ mô tả một hình dạng thì mô hình sẽ lẫn hai lượt vào nhau.

## 0B.11 Nếu bị kẹt

**"Tôi không nhớ nổi sáu loại hộp."** Không cần nhớ. Nhãn của hộp được viết hoa ở ngay đầu, nên bạn đọc là biết. Thứ đáng nhớ chỉ có hai điều: hộp DỪNG LẠI VÀ THỬ thì phải làm chứ không đọc, và hộp CHẾ ĐỘ HỎNG là chỗ mở ra đầu tiên khi gặp lỗi.

**"Tôi chưa hiểu comment là gì mà sách đã dùng."** Comment là một dòng chú thích trong file code mà máy tính bỏ qua khi chạy chương trình; nó tồn tại chỉ để người đọc hiểu. Trong TypeScript, một dòng bắt đầu bằng hai dấu gạch chéo `//` là comment. Chương 6 nói kỹ. Bây giờ chỉ cần biết: dòng đầu của khối code là comment, và bạn không gõ nó.

**"Bảy phần của prompt nhiều quá, tôi có bắt buộc dùng đủ không."** Trong sách này thì có, vì mục đích là để bạn tập. Ngoài đời, với những việc nhỏ, hai phần `GOAL` và `CONTEXT` đã đủ. Nhưng với những việc mà kết quả sai làm hỏng dự án — sửa schema database, viết migration, đụng vào phần xác thực người dùng — thì đủ bảy phần là mức tối thiểu, không phải mức cầu toàn. Chương 50 phân tích từng phần một cách kỹ hơn.

**"Tôi muốn đọc trước một chương ở giữa sách để xem có hợp không."** Mở Chương 23, phần chuẩn hoá tiếng Việt cho matching engine. Đó là chương thể hiện rõ nhất giọng và nhịp của cả cuốn, và nó đứng độc lập tương đối tốt. Nếu bạn đọc chương đó và thấy thích thú dù chưa hiểu hết, cuốn sách này hợp với bạn.

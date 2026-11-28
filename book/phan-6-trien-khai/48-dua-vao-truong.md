# Chương 48 — Đưa vào trường: phần khó nhất không phải code

> **Sau chương này bạn làm được gì**
> - Trình bày dự án với ban giám hiệu bằng một cuộc nói chuyện mười phút và một tờ giấy
> - Chạy khảo sát trước khi làm gì khác, và dùng số của chính trường mình thay vì số bịa
> - Tập huấn giám thị trong hai mươi phút để họ dùng được mà không cần gọi bạn
> - Ra mắt theo ba giai đoạn thay vì mở toang cho cả trường trong một ngày
> - Đo xem hệ thống có thật sự được dùng không, bằng bốn con số lấy từ chính database
>
> **Bạn cần có trước:** Chương 46 và 47 — hệ thống chạy thật, có tên miền, và bạn biết cách vận hành nó.   **Thời gian ước lượng:** đọc 90 phút; làm thì trải trong sáu tuần

Có một phần mềm quản lý thư viện chạy trên máy tính ở phòng thư viện trường bạn. Nó được viết cách đây tám năm, nó hoạt động, và cô thủ thư không dùng nó. Cô ghi sổ tay.

Hỏi vì sao, cô sẽ nói một câu gì đó kiểu "nó lằng nhằng lắm em". Người viết phần mềm đó chắc chắn đã kiểm rất kỹ, chắc chắn đã sửa hết lỗi, và chắc chắn tin rằng mình đã hoàn thành công việc. Nhưng tám năm nay nó chưa từng lưu một quyển sách nào, và một sổ tay giấy đang làm tốt hơn nó.

Đó là kết cục mặc định của phần mềm trong trường học. Không phải vì code sai. Vì không ai làm phần việc sau khi code xong.

Chương này là phần việc đó. Nó không có một dòng code nào, và nó là chương quyết định liệu bốn mươi bảy chương trước có ý nghĩa gì không. Bạn đã dựng được một hệ thống chạy được; giờ phải làm cho nó **được dùng**. Hai việc khác nhau, và việc thứ hai khó hơn.

---

## 48.1 Khảo sát trước, xin phép sau

Bản năng đầu tiên là đi gặp thầy hiệu trưởng và giới thiệu hệ thống. Đừng. Bạn sẽ vào cuộc nói chuyện đó với một thứ để khoe và không có gì để chứng minh, và câu hỏi đầu tiên bạn nhận được sẽ là *"trường mình có vấn đề đó thật không em?"* — mà bạn không trả lời được.

Làm khảo sát trước. Hệ thống đã có sẵn trang `/khao-sat` cho đúng việc này, và nó **không bắt đăng nhập** — một quyết định thiết kế có chủ đích, vì học sinh trả lời thật hơn khi biết không ai truy được về mình.

Phiếu hỏi sáu thứ, và mỗi thứ có lý do:

| Hỏi gì | Dùng để làm gì |
|---|---|
| Bạn học lớp nào, khối mấy | Biết vấn đề tập trung ở khối nào |
| Năm nay bạn mất bao nhiêu món đồ | Con số cho câu "trường mình có vấn đề không" |
| Tìm lại được mấy món | Tỷ lệ tìm lại được — con số quan trọng nhất |
| Thường mất loại đồ gì | Quyết định danh mục nào cần ưu tiên |
| Thường mất ở đâu | Quyết định dán mã QR ở đâu trước |
| Bạn muốn nhà trường làm gì | Ý tưởng, và những câu trích dẫn được |

Con số quan trọng nhất là **tỷ lệ tìm lại được**: lấy tổng `recoveredCount` chia tổng `lostCount`. Nếu nó là 20%, bạn có một câu mở đầu rất mạnh cho cuộc nói chuyện với ban giám hiệu, bằng số liệu của chính trường này. Nếu nó là 85%, bạn vừa phát hiện ra trường mình không có vấn đề đó — và đó cũng là một kết quả có giá trị, vì nó cứu bạn khỏi sáu tháng làm một thứ không ai cần.

> **GÕ GÌ, GÕ Ở ĐÂU.** Cách phát khảo sát rẻ nhất và thu về nhiều phiếu nhất: xin thầy cô chủ nhiệm dán một mã QR trỏ tới `/khao-sat` lên bảng lớp, hoặc chiếu nó lên máy chiếu trong năm phút đầu tiết sinh hoạt. Nhắm 150–200 phiếu — đủ để con số có ý nghĩa, và đủ nhỏ để làm xong trong một tuần. Đọc kết quả ở `/admin/survey`.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Vì sao không làm hệ thống trước rồi hỏi sau? Vì hai lý do. Thứ nhất, bạn đang đoán về một vấn đề bạn nghĩ là có; khảo sát cho bạn biết nó có thật không và lớn tới đâu. Thứ hai, và quan trọng hơn: một cuộc nói chuyện bắt đầu bằng *"em có làm một phần mềm, thầy xem giúp em"* đặt bạn vào thế xin xỏ, còn một cuộc nói chuyện bắt đầu bằng *"em vừa hỏi 180 bạn, và 4 trên 5 món đồ mất ở trường mình không bao giờ về lại chủ"* đặt bạn vào thế mang đến một thông tin. Cùng một dự án, hai vị thế hoàn toàn khác nhau.

> **DỪNG LẠI VÀ THỬ.** Trước khi phát cho cả trường, đưa phiếu cho năm bạn cùng lớp và ngồi cạnh xem họ điền. Không giải thích gì, chỉ nhìn. Chỗ nào họ ngập ngừng, chỗ nào họ hỏi lại "câu này hỏi gì vậy", chỗ nào họ điền sai ý bạn — đó là chỗ câu hỏi viết chưa rõ. Sửa rồi mới phát rộng. Mười lăm phút này tiết kiệm cho bạn một bộ dữ liệu vô dụng.

---

## 48.2 Mười phút với ban giám hiệu

Bạn sẽ có ít thời gian hơn bạn nghĩ. Chuẩn bị cho mười phút, và chuẩn bị để mất năm phút đầu vào việc nói cho một người chưa biết gì hiểu đây là cái gì.

**Một tờ giấy A4, in ra, cầm theo.** Không phải slide. Slide cần máy chiếu, cần thời gian dựng, và không để lại được gì trên bàn. Một tờ A4 thì thầy cô giữ lại được, đưa cho người khác được, và đọc lại được sau khi bạn đã về.

Trên tờ giấy đó, năm phần, theo đúng thứ tự này:

**1. Vấn đề, bằng số của trường mình.** *"Khảo sát 180 học sinh: trung bình mỗi bạn mất 3,2 món đồ một năm học. Chỉ 21% tìm lại được."* Một dòng. Con số của chính trường này, không phải con số trên mạng.

**2. Việc đang được làm hiện nay và chỗ nó tắc.** *"Đồ nhặt được đang gom ở phòng giám thị. Người mất phải nhớ đến hỏi, và phải hỏi đúng lúc có người trực. Không ai biết trong tủ đang có gì."*

**3. Đề xuất, ba câu.** *"Một trang web mà học sinh báo mất và báo nhặt được. Máy tự đối chiếu hai bên và gợi ý các cặp có thể khớp. Giám thị duyệt trước khi trao đồ."*

**4. Trường phải bỏ ra gì.** Đây là phần thầy cô thật sự quan tâm, và là phần học sinh hay bỏ qua. Trả lời thẳng, bằng con số:

| Khoản | Con số |
|---|---|
| Tiền | Tên miền khoảng 300.000đ/năm. Phần còn lại dùng gói miễn phí |
| Thời gian của giám thị | Khoảng 10 phút mỗi ngày để duyệt yêu cầu |
| Thiết bị | Không cần gì mới. Chạy trên điện thoại và máy tính sẵn có |
| Người quản trị | Em, trong năm nay. Kế hoạch bàn giao ở mục cuối tờ này |

**5. Đề nghị cụ thể, nhỏ.** Không xin duyệt cả dự án. Xin **một lớp, trong hai tuần**. Câu kết nên là: *"Em xin thử ở lớp 11A3 trong hai tuần. Nếu không chạy được, em dừng và không ai mất gì."*

Đề nghị nhỏ dễ được đồng ý hơn đề nghị lớn, và một lần thử thành công là lý lẽ mạnh hơn mọi lời hứa.

> **ĐÁNH ĐỔI.** Có một cám dỗ lớn là hứa nhiều để dễ được duyệt: *"hệ thống sẽ tự động thông báo, tự động ghép nối, và sẽ giảm 80% số đồ thất lạc."* Đừng. Cái giá phải trả tới rất sớm và rất đau: sáu tuần sau, khi con số không đạt, bạn mất uy tín cho mọi thứ bạn làm về sau ở trường này. Hứa **ít hơn** khả năng thật, rồi để kết quả nói. Câu an toàn và trung thực nhất bạn có thể nói là: *"Em không chắc học sinh có dùng không. Đó là lý do em xin thử một lớp trước."*

Ba câu hỏi bạn gần như chắc chắn sẽ bị hỏi. Chuẩn bị trước:

**"Dữ liệu học sinh có an toàn không?"** Trả lời thật, và có cấu trúc: mật khẩu được mã hoá một chiều nên kể cả em cũng không đọc được; số điện thoại chỉ hiện cho hai người trong một cặp ghép nối đã được xác nhận, không phải cho tất cả mọi người; toàn bộ hoạt động của người quản trị được ghi nhật ký. Rồi nói thêm chỗ yếu: dữ liệu để trên máy chủ của một công ty nước ngoài, và trường cần biết điều đó.

**"Nếu em đi học đại học thì ai làm?"** Đây là câu hỏi nghiêm túc nhất, và nếu bạn không có câu trả lời thì bạn nên hoãn cuộc gặp lại một tuần để chuẩn bị nó. Câu trả lời tốt gồm ba phần: có tài liệu bàn giao (Chương 47 mục 10), có kế hoạch tìm hai người khoá dưới từ học kỳ hai, và nếu không ai tiếp quản được thì hệ thống dừng theo cách có kiểm soát chứ không sập giữa năm.

**"Có ai dùng nó không?"** Trả lời bằng con số khảo sát và bằng lời hứa đo lường: *"Em không biết chắc. Sau hai tuần thử, em sẽ báo lại thầy bốn con số cụ thể, và nếu chúng thấp thì em dừng."*

---

## 48.3 Ba giai đoạn, sáu tuần

Đừng mở cho cả trường trong một ngày. Đó là cách chắc chắn nhất để một lỗi nhỏ thành một thất bại công khai mà bạn không sửa kịp.

### Giai đoạn 1 — Một lớp, hai tuần

Chọn lớp của bạn hoặc một lớp có thầy cô chủ nhiệm ủng hộ. Khoảng 40 người. Đủ để có tin thật, đủ nhỏ để bạn nói chuyện được với từng người.

Việc phải làm trước ngày đầu:
- Tạo tài khoản cho một giám thị và tập huấn họ (mục 48.4)
- In và dán mã QR ở 3–5 chỗ trong khu vực lớp đó
- Nói chuyện với lớp trong 10 phút vào tiết sinh hoạt

Mục tiêu không phải là số tin. Mục tiêu là **một món đồ về đúng tay chủ qua hệ thống**. Một lần thôi. Nếu điều đó xảy ra, bạn có một câu chuyện thật để kể ở giai đoạn 2, và một câu chuyện thật mạnh hơn mọi bảng số liệu.

Trong hai tuần này, đọc `/admin` mỗi ngày. Không phải để quản lý — để thấy chỗ nào người ta bị tắc. Ai đó đăng tin rồi bỏ dở ở bước 3? Bước 3 của form có vấn đề. Ai đó đăng tin nhưng mô tả chỉ có ba chữ? Ô mô tả chưa gợi ý đủ.

### Giai đoạn 2 — Một khối, hai tuần

Mở cho cả khối 11, khoảng 400 người. Đây là lúc những thứ ở quy mô nhỏ không lộ ra sẽ lộ ra: giám thị bắt đầu thấy nhiều yêu cầu hơn khả năng duyệt, danh sách tin bắt đầu dài, và bạn phát hiện ra vài chỗ chậm.

Việc thêm ở giai đoạn này:
- Tập huấn thêm 2 giám thị nữa, để không phụ thuộc một người
- Dán mã QR ở toàn bộ khu vực khối 11
- Bắt đầu ghi bốn con số ở mục 48.6 mỗi tuần

### Giai đoạn 3 — Cả trường

Sau bốn tuần bạn đã biết hệ thống chịu được gì và người dùng vấp ở đâu. Giờ mới mở rộng, và mở rộng bằng một sự kiện chứ không bằng một thông báo — mục 48.5.

> **ĐÁNH ĐỔI.** Ba giai đoạn tốn sáu tuần, và bạn sẽ rất muốn nhảy thẳng tới giai đoạn 3 vì mọi thứ có vẻ chạy tốt. Cái giá của việc nhảy cóc: một lỗi ở quy mô 40 người là một tin nhắn cho bạn; cùng lỗi đó ở quy mô 1.500 người là một buổi chiều bạn không thể trả lời hết tin nhắn, cộng với việc cả trường vừa hình thành ấn tượng "cái đó hỏng suốt". Ấn tượng đầu tiên rất khó sửa — người ta thử một lần, thấy hỏng, và không bao giờ thử lại kể cả khi bạn đã sửa xong.

---

## 48.4 Tập huấn giám thị: hai mươi phút, một tờ giấy

Giám thị là người dùng quan trọng nhất của hệ thống này, và cũng là người dễ bị bỏ quên nhất. Học sinh không dùng thì hệ thống trống; **giám thị không dùng thì hệ thống chết**, vì mọi món đồ đều dừng lại ở bước duyệt.

Họ cũng là người có ít thời gian nhất và ít lý do nhất để học một phần mềm mới. Vì vậy buổi tập huấn phải ngắn, phải cụ thể, và phải kết thúc bằng việc họ tự tay làm được.

**Cấu trúc hai mươi phút:**

*Phút 1–3 — Vì sao có cái này.* Đừng bắt đầu bằng tính năng. Bắt đầu bằng việc của họ: *"Mỗi tuần thầy nhận mấy chục món đồ, và không có cách nào biết ai đang tìm cái gì. Cái này để học sinh tự tìm, thầy chỉ duyệt lần cuối."*

*Phút 4–10 — Xem một lần trọn vẹn.* Bạn làm, họ xem. Một học sinh báo nhặt được cái ví; một học sinh khác báo mất cái ví; hệ thống gợi ý cặp đó; người mất gửi yêu cầu nhận kèm câu trả lời xác minh; giám thị duyệt; mã bàn giao hiện ra; nhập mã; xong. Làm chậm, nói ra từng bước.

*Phút 11–17 — Họ làm, bạn ngồi im.* Đây là phần quan trọng nhất và là phần hay bị cắt nhất. Đưa máy cho họ, dựng sẵn một yêu cầu thử, và để họ tự duyệt từ đầu tới cuối. **Không mách.** Chỗ nào họ dừng lại là chỗ giao diện chưa rõ — ghi lại, đó là danh sách việc sửa của bạn.

*Phút 18–20 — Đưa tờ giấy.* Một tờ A5, in màu nếu được, dán được lên tường cạnh bàn làm việc.

Trên tờ đó:

```
LOSTLINK — VIỆC CỦA GIÁM THỊ

Vào: lostlink.tenTruong.edu.vn  →  Đăng nhập  →  Quản trị

MỖI NGÀY, 10 PHÚT:
1. Mở mục "Yêu cầu nhận đồ"
2. Với mỗi yêu cầu: đọc câu trả lời xác minh của người xin nhận
   - Trả lời đúng đặc điểm mà người khác không thể biết  → Duyệt
   - Trả lời chung chung, ai cũng nói được               → Từ chối
3. Duyệt xong, hệ thống hiện MÃ 6 SỐ
4. Khi học sinh tới lấy đồ, hỏi họ đọc mã đó. Nhập vào. Xong.

KHÔNG BAO GIỜ:
- Trao đồ trước khi nhập mã
- Đọc mã cho học sinh nghe (họ phải tự đọc cho thầy/cô)

KẸT THÌ GỌI: [tên bạn] — [số điện thoại]
```

Hai dòng ở mục "KHÔNG BAO GIỜ" là hai dòng quan trọng nhất trên tờ giấy. Toàn bộ cơ chế bảo vệ của luồng bàn giao nằm ở chỗ **người nhận đọc mã cho giám thị nghe**, chứ không phải ngược lại. Nếu giám thị đọc mã ra trước, bất kỳ ai đứng đó cũng nhận được đồ. Chương 34 đã giải thích cơ chế; tờ giấy này là chỗ nó gặp thế giới thật.

> **CHẾ ĐỘ HỎNG.** Chế độ hỏng phổ biến nhất của cả hệ thống không phải lỗi kỹ thuật — nó là **giám thị quên vào duyệt**. Yêu cầu chất đống ba ngày, học sinh nghĩ hệ thống hỏng, và họ quay lại cách cũ là xuống hỏi trực tiếp. Ba cách chống, xếp theo thứ tự ăn thua: đặt việc mở trang admin vào một thói quen đã có sẵn của họ (ví dụ ngay sau khi điểm danh buổi sáng); bật thông báo email cho tài khoản giám thị; và bạn tự kiểm mục "yêu cầu treo quá 3 ngày" trong lần kiểm hằng tuần ở Chương 47, rồi nhắc nhẹ. Cách thứ nhất ăn hơn hai cách sau cộng lại.

> **DỪNG LẠI VÀ THỬ.** Sau buổi tập huấn một tuần, quay lại và nhờ giám thị duyệt một yêu cầu trong khi bạn đứng xem. Đừng nhắc. Nếu họ làm được mà không nhìn tờ giấy, buổi tập huấn đạt. Nếu họ phải nhìn tờ giấy, tờ giấy đang làm việc của nó — cũng đạt. Nếu họ nhìn tờ giấy mà vẫn không làm được, tờ giấy viết chưa đủ rõ, và đó là lỗi của bạn chứ không phải của họ.

---

## 48.5 Mã QR, và ngày ra mắt

### Dán mã QR ở đâu

Hệ thống có trang `/admin/qr/in` in mã QR ra giấy A4, hai mã một tờ, mỗi mã kèm tên vị trí. Quét mã đó thì mở thẳng form báo tin với vị trí đã điền sẵn — bớt được một bước ở đúng lúc người ta vội nhất.

Chỗ dán quyết định bởi dữ liệu khảo sát: câu hỏi "thường mất ở đâu" cho bạn danh sách xếp hạng sẵn. Với phần lớn trường, thứ tự thường là căng tin, sân thể dục, thư viện, hành lang các dãy phòng học, phòng máy tính.

Ba điều thực tế về việc dán:

**Ngang tầm mắt, không phải trên cao.** Người quét bằng điện thoại phải giơ tay lên, và ảnh sẽ rung.

**Ép plastic hoặc dán băng dính trong.** Giấy thường ở hành lang trường sống được khoảng hai tuần trong mùa mưa.

**Xin phép trước khi dán.** Đây là chỗ hay bị bỏ qua và hay gây khó chịu nhất. Một tờ giấy dán lên tường mà không ai duyệt sẽ bị gỡ bởi lao công vào sáng hôm sau, và bạn sẽ không bao giờ biết vì sao mã đó không ai quét.

### Ngày ra mắt

Một thông báo trong nhóm lớp có tỷ lệ đọc thấp và tỷ lệ hành động gần bằng không. Một sự kiện thì khác.

Cách rẻ và ăn thua: xin mười phút trong buổi chào cờ, và làm **một buổi trình diễn trực tiếp** thay vì một bài giới thiệu.

Kịch bản mười phút:

*Phút 1–2.* Một câu chuyện có thật, ngắn. *"Tuần trước bạn Minh lớp 11A2 mất cái máy tính Casio ngay trước hôm kiểm tra Toán. Cái máy đó nằm trong tủ phòng giám thị suốt bốn ngày. Không ai biết."*

*Phút 3–7.* Trình diễn thật, trên máy chiếu. Mượn một món đồ của ai đó dưới sân — một cái bình nước là tốt nhất, vì ai cũng có. Một bạn lên "báo nhặt được", một bạn khác "báo mất", và cả trường nhìn thấy hệ thống gợi ý ra cặp đó với điểm số. Khoảnh khắc đó là toàn bộ bài giới thiệu của bạn; không có slide nào thay được nó.

*Phút 8–9.* Chiếu mã QR lớn lên máy chiếu và nói: *"Bây giờ, các bạn lấy điện thoại ra quét."* Đợi. Ba trăm người quét cùng lúc là ba trăm người vừa cài xong hệ thống của bạn.

*Phút 10.* Nói ba chỗ dán mã QR gần nhất và tên hai bạn phụ trách hỗ trợ.

> **GÕ GÌ, GÕ Ở ĐÂU.** Trước buổi chào cờ, phải kiểm ba thứ, và kiểm bằng chính thiết bị sẽ dùng hôm đó. Một, mở trang trên **mạng 4G**, không phải Wi-Fi trường — nếu Wi-Fi trường chặn tên miền lạ thì bạn phải biết trước chứ không phải phát hiện lúc đang đứng trên sân khấu. Hai, đăng nhập bằng một tài khoản học sinh thường, không phải tài khoản admin của bạn — giao diện khác nhau, và bạn cần thấy đúng cái mọi người sẽ thấy. Ba, quét thử mã QR sẽ chiếu lên, bằng một điện thoại đứng cách máy chiếu mười mét.

> **CHẾ ĐỘ HỎNG.** Ba trăm người quét cùng lúc và Neon đang ngủ — request đầu tiên mất năm giây, và trong năm giây đó vài chục người đã bấm lại nhiều lần. Cách phòng đơn giản: mở trang trên máy của bạn khoảng hai phút trước khi chiếu mã lên, để database thức dậy. Đây là mẹo nhỏ nhưng nó cứu đúng cái khoảnh khắc quan trọng nhất trong cả dự án.

---

## 48.6 Bốn con số, và điều duy nhất chúng đo

Sau khi ra mắt, câu hỏi không còn là "hệ thống có chạy không" mà là "hệ thống có được dùng không". Bốn con số, ghi mỗi tuần:

| Con số | Lấy ở đâu | Ngưỡng đáng lo |
|---|---|---|
| Số tin mới trong tuần | `/admin` tổng quan | Giảm ba tuần liên tiếp |
| Tỷ lệ tin có ảnh | So số tin và số tin có ảnh | Dưới 40% |
| Số món đã về đúng chủ | Đếm tin trạng thái `RETURNED` | Bằng 0 trong hai tuần |
| Thời gian trung bình từ lúc gửi yêu cầu tới lúc duyệt | `/admin` mục yêu cầu | Quá 48 giờ |

Con số thứ ba là con số duy nhất thật sự quan trọng. Ba con số kia đo hoạt động; con số này đo **kết quả**. Một hệ thống có bốn trăm tin mỗi tuần và không món nào về được tay chủ là một hệ thống thất bại có vẻ ngoài rất bận rộn.

Con số thứ tư đo giám thị, không đo học sinh. Nếu nó tăng, vấn đề nằm ở quy trình của trường chứ không ở phần mềm, và cách sửa là nói chuyện chứ không phải viết code.

> **TỪ HỆ THỐNG THẬT.** Trang `/thong-ke` đã hiển thị phần lớn những con số này dưới dạng biểu đồ, và `/admin` mục tổng quan cho các số thô. Nhưng vẫn nên chép tay bốn con số vào một file mỗi tuần. Lý do: biểu đồ trên trang chỉ cho thấy tháng gần nhất, còn thứ bạn cần khi ngồi trước ban giám hiệu vào cuối năm là một bảng bốn cột chạy từ tuần một tới tuần ba mươi. Dữ liệu để làm bảng đó thì database có sẵn, nhưng một dòng chép mỗi tuần rẻ hơn nhiều so với việc cuối năm mới đi viết truy vấn.

Bên cạnh bốn con số, thu một thứ nữa mà không con số nào thay được: **câu chuyện**. Mỗi lần một món đồ về đúng tay chủ, hỏi hai câu — bạn mất nó thế nào, và bạn thấy sao khi nhận lại. Ghi lại. Sau một học kỳ bạn có mười câu chuyện, và mười câu chuyện đó là thứ thuyết phục được người mà bảng số liệu không thuyết phục nổi.

---

## 48.7 Bốn thứ sẽ xảy ra, và cách xử lý

Bốn chuyện này gần như chắc chắn xảy ra. Biết trước thì chúng là tình huống; không biết trước thì chúng là khủng hoảng.

**Có người đăng tin đùa.** Sẽ có. *"Nhặt được một con khủng long ở sân bóng."* Cách xử lý: xoá tin, và **không** làm gì thêm ở lần đầu. Nhật ký hệ thống ghi ai đăng, nên nếu tái diễn thì bạn có bằng chứng để nói chuyện với thầy cô chủ nhiệm. Đừng khoá tài khoản ngay lần đầu — phản ứng quá mạnh với một trò đùa sẽ tạo ra một cuộc thi xem ai chọc tức được hệ thống, và đó là cuộc thi bạn không thắng được.

**Có người nhận đồ không phải của mình.** Đây là chuyện nghiêm trọng nhất có thể xảy ra, và cơ chế câu hỏi xác minh cộng mã bàn giao được thiết kế để chặn nó. Nếu vẫn xảy ra, nghĩa là giám thị đã duyệt một câu trả lời chung chung. Xử lý theo thứ tự: xem nhật ký để biết chính xác chuyện gì đã xảy ra và ai duyệt; nói chuyện riêng với giám thị đó về tiêu chí duyệt, không đổ lỗi công khai; và xem lại câu hỏi xác minh của loại đồ đó — nếu câu hỏi dễ đoán thì lỗi nằm ở thiết kế, không phải ở người duyệt.

**Học sinh dùng hai tuần rồi thôi.** Đây là kết cục phổ biến nhất, và nó ít kịch tính nhất nên dễ bị bỏ qua. Nguyên nhân thường không phải "hệ thống dở" mà là **không có gì nhắc họ nhớ tới nó**. Ba cách chống: nhắc lại ngắn ở buổi chào cờ mỗi tháng một lần, với một câu chuyện mới; giữ mã QR còn nguyên và còn đọc được ở những chỗ đông người; và làm cho bảng vàng có ý nghĩa thật — một lời tuyên dương tên trong buổi chào cờ có sức nặng hơn mọi huy hiệu trên màn hình.

**Ai đó hỏi xin toàn bộ dữ liệu.** Có thể là một thầy cô muốn làm báo cáo, có thể là một bạn muốn "nghiên cứu". Câu trả lời mặc định là **không**, và nó không cần dài dòng: dữ liệu này có tên, email và số điện thoại của học sinh dưới 18 tuổi. Nếu mục đích là thống kê, bạn xuất cho họ bản đã bỏ hết thông tin cá nhân — trang `/api/export` xuất CSV, và bạn bỏ cột tên và liên lạc trước khi đưa. Nếu là yêu cầu từ ban giám hiệu, vẫn làm đúng như vậy, và giải thích vì sao.

---

## 48.8 Nếu nó không được dùng

Phần trung thực nhất của chương này.

Có khả năng thật là sau sáu tuần, bốn con số đều thấp và không ai dùng. Điều đó xảy ra với phần lớn phần mềm, kể cả phần mềm do người lớn được trả lương viết. Nó không có nghĩa là bạn làm dở.

Khi đó, việc đúng là tìm ra **vì sao**, và có bốn nguyên nhân thường gặp, mỗi cái cần một cách xử lý khác hẳn:

**Không ai biết nó tồn tại.** Dấu hiệu: hỏi mười người trong trường thì bảy người chưa nghe. Cách sửa là truyền thông, không phải sửa code. Đây là nguyên nhân phổ biến nhất và dễ sửa nhất.

**Biết nhưng thấy phiền hơn cách cũ.** Dấu hiệu: người ta thử một lần rồi thôi. Ngồi cạnh ba người và xem họ dùng — bạn sẽ tìm ra chỗ tắc trong mười lăm phút. Thường là một bước thừa trong form, hoặc bắt đăng nhập ở chỗ không cần.

**Dùng nhưng không có kết quả.** Dấu hiệu: nhiều tin, không món nào về chủ. Vấn đề nằm ở khâu bàn giao, tức ở giám thị, tức ở quy trình của trường. Code không sửa được cái này.

**Trường không thật sự có vấn đề này.** Dấu hiệu: khảo sát cho tỷ lệ tìm lại được đã cao sẵn. Đây là kết luận khó chấp nhận nhất, và nếu nó đúng thì việc đúng là dừng lại.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Trong ngành phần mềm, phần lớn sản phẩm thất bại không phải vì viết sai mà vì **giải quyết một vấn đề không đủ đau**. Người ta chịu đựng được vấn đề đó, hoặc đã có cách xoay xở quen thuộc, và một giải pháp tốt hơn vẫn không đủ tốt để họ đổi thói quen. Nhận ra điều này sớm và dừng lại là một kỹ năng, không phải một thất bại — nó tiết kiệm nhiều tháng cho việc khác. Người làm nghề lâu năm nói về những dự án họ đã dừng cũng nhiều như nói về những dự án họ đã hoàn thành.

Và kể cả trong trường hợp xấu nhất, bạn không mất gì. Bạn đã dựng một hệ thống hoàn chỉnh từ số không: database, xác thực, một bộ ghép nối tiếng Việt tự viết, giao diện, kiểm thử, triển khai, vận hành. Đó là thứ bạn mang theo, và nó không phụ thuộc vào việc trường bạn có dùng hay không.

---

## 48.9 Tự kiểm tra

1. Vì sao làm khảo sát **trước** khi gặp ban giám hiệu, chứ không phải sau?
2. Con số nào trong khảo sát là con số quan trọng nhất, và tính thế nào?
3. Vì sao xin thử một lớp trong hai tuần thay vì xin duyệt cả dự án?
4. Trong buổi tập huấn giám thị hai mươi phút, phần nào là phần quan trọng nhất và vì sao?
5. Vì sao giám thị **không được** đọc mã bàn giao cho học sinh nghe?
6. Chế độ hỏng phổ biến nhất của cả hệ thống là gì? Nó không phải lỗi kỹ thuật — vậy nó là gì?
7. Trong bốn con số đo hằng tuần, con số nào đo kết quả chứ không đo hoạt động?
8. Vì sao nên mở trang trước hai phút khi sắp chiếu mã QR cho cả trường quét?
9. Có người xin toàn bộ dữ liệu để làm báo cáo. Bạn trả lời thế nào?
10. Nêu bốn nguyên nhân khiến một hệ thống không được dùng, và cách phân biệt chúng.

Bài tập:

**Bài 1.** Viết tờ A4 cho ban giám hiệu theo năm phần ở mục 48.2. Điền con số thật từ khảo sát của trường bạn. Đưa cho một người lớn không làm kỹ thuật đọc, và hỏi họ hiểu được gì.

**Bài 2.** In tờ A5 cho giám thị ở mục 48.4. Đưa cho một bạn chưa từng dùng hệ thống, và nhờ họ duyệt một yêu cầu chỉ bằng tờ giấy đó. Ghi lại mọi chỗ họ kẹt.

**Bài 3.** Đưa `/khao-sat` cho năm người điền trong lúc bạn ngồi xem. Sửa những câu hỏi họ hiểu sai.

**Bài 4.** Viết kịch bản mười phút cho buổi chào cờ, tính giờ từng phần, và tập một lần với một người bạn bấm giờ.

**Bài 5.** Tạo file `docs/do-luong.md` với bảng bốn cột theo mục 48.6, và điền dòng đầu tiên ngay tuần này — kể cả khi cả bốn số đều bằng 0.

---

## 48.10 Prompt cho chương này

### Prompt 1 — Soạn tờ trình một trang cho ban giám hiệu

```text
# ROLE
Bạn là người viết tờ trình cho lãnh đạo nhà trường. Bạn viết cho người không
làm kỹ thuật, có mười phút, và quan tâm tới rủi ro nhiều hơn tính năng.

# CONTEXT
Tôi là học sinh lớp 12. Tôi đã xây một hệ thống web giúp học sinh tìm lại đồ
thất lạc trong trường, và hệ thống đã chạy thật.
Kết quả khảo sát của trường tôi:
- Số phiếu: [điền]
- Trung bình mỗi học sinh mất bao nhiêu món một năm: [điền]
- Tỷ lệ tìm lại được: [điền]%
- Ba loại đồ mất nhiều nhất: [điền]
- Ba nơi mất nhiều nhất: [điền]
Cách trường đang xử lý hiện nay: [mô tả 2-3 câu]
Chi phí thật của hệ thống: tên miền khoảng 300.000đ/năm, phần còn lại dùng gói
miễn phí của Vercel và Neon.
Người vận hành: tôi, và tôi rời trường sau 9 tháng.

# GOAL
Có một tờ A4 in ra được, để lại được trên bàn thầy cô, đọc trong ba phút là
hiểu, và kết thúc bằng một đề nghị đủ nhỏ để dễ đồng ý.

# CONSTRAINTS
- Không dùng từ kỹ thuật nào. Nếu buộc phải dùng, giải thích ngay trong ngoặc
  bằng một cụm từ đời thường.
- Không hứa con số kết quả mà tôi chưa đo được. Không viết "sẽ giảm X%".
- Không viết quá một trang A4.
- Phần chi phí phải có con số cụ thể, kể cả khi con số đó là 0.
- Đề nghị cuối cùng phải là một thử nghiệm giới hạn, không phải xin duyệt cả dự án.

# RULES
1. Năm phần theo đúng thứ tự: vấn đề bằng số của trường này; cách làm hiện nay
   và chỗ tắc; đề xuất trong ba câu; trường phải bỏ ra gì; đề nghị cụ thể.
2. Phần "trường phải bỏ ra gì" viết thành bảng bốn dòng: tiền, thời gian của
   giáo viên, thiết bị, người quản trị.
3. Nêu thẳng ba rủi ro, mỗi rủi ro kèm cách tôi đã xử lý. Không giấu rủi ro nào.
4. Chuẩn bị sẵn câu trả lời cho ba câu hỏi tôi chắc chắn bị hỏi: dữ liệu học
   sinh có an toàn không; ai làm khi tôi đi học đại học; có ai dùng không.
5. Giọng văn: học sinh nói chuyện với thầy cô. Không trang trọng quá, không suồng sã.

# OUTPUT
Nội dung tờ A4 với năm phần có tiêu đề. Rồi một mục riêng "Ba câu hỏi sẽ bị hỏi"
với câu trả lời gợi ý cho từng câu — mục này không in vào tờ A4, nó để tôi chuẩn bị.

# EVALUATION
- [ ] Đọc hết trong ba phút, không quá một trang A4
- [ ] Không có từ kỹ thuật nào không kèm giải thích đời thường
- [ ] Không có lời hứa về con số kết quả chưa đo được
- [ ] Bảng chi phí đủ bốn dòng, mỗi dòng có con số
- [ ] Ba rủi ro được nêu thẳng, mỗi cái kèm cách xử lý
- [ ] Đề nghị cuối là một thử nghiệm giới hạn về phạm vi và thời gian
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không hứa con số kết quả mà tôi chưa đo được" là ràng buộc quan trọng nhất, và nó đi ngược lại bản năng của cả bạn lẫn mô hình. Một tờ trình có câu *"dự kiến giảm 60% số đồ thất lạc không tìm lại được"* nghe thuyết phục hơn hẳn một tờ trình không có câu đó — và nó là một tấm séc bạn ký bằng uy tín của mình, thanh toán vào tháng thứ ba. Ban giám hiệu nhớ con số bạn hứa, và nếu thực tế không đạt thì mọi thứ bạn nói sau đó đều bị chiết khấu.

Quy tắc số 3 — nêu thẳng ba rủi ro — nghe như tự bắn vào chân, và nó có tác dụng ngược lại. Người có kinh nghiệm quản lý biết chắc dự án nào cũng có rủi ro; một bản đề xuất không nhắc rủi ro nào chỉ chứng minh người viết chưa nghĩ tới, hoặc đang giấu. Nêu ra trước, kèm cách xử lý, biến rủi ro từ điểm yếu của bạn thành bằng chứng rằng bạn đã suy nghĩ nghiêm túc.

Còn phần "ba câu hỏi sẽ bị hỏi" nằm ngoài tờ A4 là một mẹo về cấu trúc đầu ra đáng dùng lại: bạn xin **hai** thứ trong một prompt — thứ để đưa cho người khác, và thứ để chuẩn bị cho bản thân. Chúng có người đọc khác nhau nên phải tách hẳn, và nói rõ điều đó trong `OUTPUT` là cách duy nhất mô hình biết mà tách.

### Prompt 2 — Soạn tài liệu tập huấn cho người dùng không rành công nghệ

```text
# ROLE
Bạn là người viết hướng dẫn sử dụng cho người không rành công nghệ và không có
thời gian. Bạn viết ít nhất có thể, không viết đầy đủ nhất có thể.

# CONTEXT
Người dùng: giám thị trường trung học, khoảng 45 tuổi, dùng điện thoại thành
thạo nhưng ít dùng máy tính, không có hứng thú với phần mềm mới, và có khoảng
10 phút mỗi ngày cho việc này.
Việc họ phải làm trong hệ thống:
1. Mở khu quản trị, vào mục "Yêu cầu nhận đồ"
2. Đọc câu trả lời xác minh của người xin nhận, quyết định duyệt hay từ chối
3. Sau khi duyệt, hệ thống hiện một mã 6 số
4. Khi học sinh tới lấy đồ, học sinh đọc mã đó cho giám thị, giám thị nhập vào
Quy tắc an toàn tuyệt đối: giám thị KHÔNG BAO GIỜ được đọc mã cho học sinh nghe,
và KHÔNG BAO GIỜ trao đồ trước khi nhập mã.

# GOAL
Có một tờ A5 dán được lên tường cạnh bàn làm việc, đủ để họ tự làm được mà
không cần gọi tôi.

# CONSTRAINTS
- Không quá 200 chữ. Đây là giới hạn cứng.
- Không giải thích hệ thống hoạt động thế nào. Chỉ nói họ phải làm gì.
- Không dùng từ kỹ thuật. Không có từ nào trong: đăng nhập vào hệ thống quản
  trị, xác thực, phiên làm việc, trạng thái, bản ghi.
- Hai quy tắc an toàn phải nổi bật hơn mọi thứ khác trên tờ giấy.
- Không có bước nào yêu cầu nhớ thuộc lòng.

# RULES
1. Bắt đầu bằng đường dẫn và cách vào, đúng một dòng.
2. Rồi các bước, đánh số, mỗi bước một dòng, mỗi dòng bắt đầu bằng một động từ.
3. Ở bước quyết định duyệt hay từ chối, cho một tiêu chí cụ thể để phân biệt,
   không viết "xem xét kỹ".
4. Hai quy tắc an toàn đặt trong một khối riêng có tiêu đề "KHÔNG BAO GIỜ".
5. Kết thúc bằng một dòng: kẹt thì gọi ai.

# OUTPUT
Nội dung tờ A5, dạng văn bản thuần, không markdown phức tạp. Đếm số chữ và ghi
ra ở cuối.

# EVALUATION
- [ ] Không quá 200 chữ, có số đếm ở cuối
- [ ] Không có từ nào trong danh sách cấm
- [ ] Tiêu chí duyệt hay từ chối là một điều quan sát được, không phải "xem xét kỹ"
- [ ] Khối KHÔNG BAO GIỜ nổi bật rõ ràng
- [ ] Mỗi bước bắt đầu bằng một động từ
```

**Vì sao prompt này viết như vậy.** Giới hạn 200 chữ là thứ làm nên toàn bộ giá trị của prompt này. Không có nó, bạn nhận về một tài liệu ba trang đầy đủ, chính xác, và không ai đọc — và một tài liệu không ai đọc thì bằng không có tài liệu. Ép xuống 200 chữ buộc phải chọn: cái gì thật sự cần có mặt, cái gì chỉ là bạn muốn giải thích. Đây là kỹ thuật dùng được ở mọi prompt viết cho người dùng cuối: **giới hạn độ dài là công cụ ưu tiên mạnh nhất bạn có.**

Câu chặn "không giải thích hệ thống hoạt động thế nào" chống một phản xạ của người viết code. Bạn hiểu vì sao mã bàn giao gồm sáu số, vì sao nó phải do người nhận đọc, và bạn muốn kể. Người đọc tờ giấy này không cần biết — họ cần biết bấm gì. Giải thích cơ chế làm tờ giấy dài gấp ba và không thêm một hành động đúng nào.

Quy tắc số 3 đáng chú ý riêng. "Xem xét kỹ câu trả lời" là một hướng dẫn vô nghĩa: nó nghe như một chỉ dẫn nhưng không nói được điều gì phân biệt trường hợp này với trường hợp kia. Bắt đưa **một điều quan sát được** — như "trả lời nêu được đặc điểm mà người ngoài không thể biết" đối lập với "trả lời chung chung ai cũng nói được" — biến một lời khuyên thành một quy tắc dùng được. Mỗi lần bạn định viết "kiểm tra kỹ", "cẩn thận", "chắc chắn rằng", hãy dừng lại và tự hỏi *quan sát cái gì*.

### Prompt 3 — Chẩn đoán vì sao không ai dùng hệ thống

```text
# ROLE
Bạn là người phân tích việc áp dụng phần mềm. Bạn tìm nguyên nhân từ dữ liệu,
và bạn sẵn sàng kết luận rằng nên dừng dự án nếu dữ liệu nói vậy.

# CONTEXT
Hệ thống tìm đồ thất lạc cho trường trung học, đã chạy thật [số] tuần.
Quy mô trường: [số] học sinh.
Dữ liệu bốn tuần gần nhất:
- Số tin mới mỗi tuần: [tuần 1] / [tuần 2] / [tuần 3] / [tuần 4]
- Tỷ lệ tin có ảnh: [%]
- Số món đã về đúng chủ, cộng dồn: [số]
- Thời gian trung bình từ lúc gửi yêu cầu nhận tới lúc giám thị duyệt: [giờ]
- Số tài khoản đã tạo: [số]
- Số tài khoản đăng nhập ít nhất một lần trong tuần vừa qua: [số]
Khảo sát ban đầu cho biết tỷ lệ tìm lại được đồ trước khi có hệ thống là [%].
Những gì đã làm để truyền thông: [liệt kê]

# GOAL
Biết nguyên nhân chính khiến hệ thống chưa được dùng như mong đợi, và biết việc
tiếp theo nên làm — kể cả khi việc đó là dừng lại.

# CONSTRAINTS
- Không đề xuất thêm tính năng mới như cách tăng lượng người dùng. Nếu bạn cho
  rằng thiếu tính năng là nguyên nhân, phải chỉ ra dữ liệu nào cho thấy điều đó.
- Không an ủi. Không mở đầu bằng lời khen dự án.
- Nếu dữ liệu tôi đưa chưa đủ để kết luận, nói rõ cần đo thêm gì và đo bằng
  cách nào, thay vì đoán.
- Mỗi nguyên nhân phải đi kèm một cách phân biệt nó với các nguyên nhân khác,
  dựa trên dữ liệu quan sát được, không dựa trên cảm nhận.

# RULES
1. Bắt đầu bằng một câu: hệ thống đang ở tình trạng nào, nói bằng dữ liệu.
2. Xếp bốn nguyên nhân theo khả năng: không ai biết nó tồn tại; biết nhưng thấy
   phiền hơn cách cũ; dùng nhưng không ra kết quả; trường không thật sự có vấn
   đề này. Với mỗi cái, nói dữ liệu nào ủng hộ và dữ liệu nào phản bác.
3. Chọn một nguyên nhân khả năng cao nhất và đề xuất đúng một việc để thử trong
   hai tuần tới. Một việc, không phải danh sách.
4. Nêu rõ con số nào sẽ cho biết việc thử đó có tác dụng, và ngưỡng là bao nhiêu.
5. Nói thẳng: nếu sau hai tuần con số đó không đạt ngưỡng, có nên dừng dự án
   không, và vì sao.

# OUTPUT
Một câu tình trạng. Bốn nguyên nhân, mỗi cái ba dòng. Một việc để thử. Một con
số và một ngưỡng. Một câu về việc có nên dừng hay không. Không kết luận động viên.

# EVALUATION
- [ ] Mỗi nguyên nhân có dữ liệu ủng hộ và dữ liệu phản bác được nêu tên
- [ ] Đề xuất đúng một việc, không phải danh sách việc
- [ ] Có một con số và một ngưỡng cụ thể để đánh giá sau hai tuần
- [ ] Câu về việc dừng dự án là một câu trả lời rõ, không lấp lửng
- [ ] Không có tính năng mới nào được đề xuất mà không có dữ liệu chống lưng
```

**Vì sao prompt này viết như vậy.** Câu ở `ROLE` — "bạn sẵn sàng kết luận rằng nên dừng dự án nếu dữ liệu nói vậy" — là câu quan trọng nhất trong cả prompt. Mô hình được huấn luyện để hữu ích và khích lệ; hỏi nó "vì sao không ai dùng sản phẩm của tôi" thì gần như chắc chắn nhận về một danh sách cách cải thiện, kèm một câu động viên. Nhưng đôi khi câu trả lời đúng là "dự án này không nên tiếp tục", và bạn cần một prompt cho phép câu trả lời đó tồn tại. Nếu bạn không viết ra, nó sẽ không bao giờ xuất hiện.

Ràng buộc "không đề xuất thêm tính năng mới như cách tăng lượng người dùng" chặn phản xạ mặc định của cả ngành phần mềm. Sản phẩm ít người dùng thì đề xuất tự nhiên nhất là thêm tính năng, và nó gần như luôn sai: nếu không ai dùng những gì đã có, thêm thứ mới chỉ tạo thêm thứ không ai dùng. Nguyên nhân thật thường nằm ở chỗ người ta không biết, hoặc thấy phiền, hoặc không có vấn đề đó — ba thứ mà tính năng mới không chạm tới.

Quy tắc số 3 — "đề xuất đúng một việc, không phải danh sách" — có hai lý do. Thực tế: bạn là một học sinh có vài giờ mỗi tuần, và một danh sách năm việc nghĩa là năm việc làm dở. Khoa học: nếu bạn đổi năm thứ cùng lúc và số liệu cải thiện, bạn không biết thứ nào có tác dụng, nên bạn không học được gì cho lần sau. Một thay đổi, một phép đo, một kết luận.

---

## 48.11 Nếu bị kẹt

**"Ban giám hiệu nói sẽ xem xét rồi không thấy hồi âm."** Đây là câu trả lời phổ biến nhất và thường không có nghĩa là từ chối — nó có nghĩa là việc này đang xếp sau ba mươi việc khác. Cách xử lý: chờ một tuần, rồi nhắn một tin ngắn nhắc lại **đề nghị nhỏ nhất**: *"Thầy cho em thử ở lớp em trong hai tuần được không ạ, không cần gì từ nhà trường cả."* Một đề nghị không đòi hỏi gì thì không cần quyết định gì, và nó dễ được gật đầu hơn nhiều. Sau hai tuần bạn quay lại với kết quả thật, và cuộc nói chuyện thứ hai khác hẳn cuộc nói chuyện thứ nhất.

**"Giám thị nói không có thời gian."** Đừng phản bác bằng lập luận. Hỏi ngược lại: *"Mỗi tuần thầy mất bao lâu để trả lời học sinh xuống hỏi đồ ạ?"* Câu trả lời thường là vài chục phút rải rác cả tuần — nhiều hơn mười phút tập trung mỗi ngày. Nếu câu trả lời là "không mất bao lâu" thì bạn vừa biết một điều quan trọng: ở trường này việc đó không phải gánh nặng, nên hệ thống của bạn không giải quyết vấn đề của họ, và bạn cần tìm giá trị ở chỗ khác.

**"Học sinh đăng tin nhưng mô tả quá sơ sài nên không ghép được."** Đây là vấn đề thiết kế, không phải vấn đề người dùng. Ba cách sửa, theo thứ tự rẻ nhất: đổi placeholder trong ô mô tả thành một câu mẫu thật (*"Bình nước màu xanh dương, có sticker hình con mèo ở nắp"*); thêm một dòng nhắc dưới ô đó nói rõ mô tả càng chi tiết thì càng dễ tìm; và nếu vẫn không đủ, thêm bước hỏi riêng về đặc điểm nhận dạng. Đừng bắt đầu bằng cách thứ ba.

**"Có người tạo tài khoản giả để nghịch."** Kiểm nhật ký để xem mức độ. Nếu là một hai người, xử lý riêng qua thầy cô chủ nhiệm. Nếu là hiện tượng, cách chặn ít làm phiền người dùng thật nhất là giới hạn đăng ký theo tên miền email của trường — nếu trường có Google Workspace thì bật đăng nhập Google và tắt đăng ký bằng mật khẩu. Đừng thêm captcha; nó chặn người thật nhiều hơn chặn người nghịch.

**"Tôi ra mắt rồi nhưng chỉ được 5 tin trong tuần đầu."** Con số đó bình thường hơn bạn nghĩ. Tuần đầu luôn thấp, vì người ta chỉ đăng tin khi thật sự mất đồ, và không phải ai cũng mất đồ trong bảy ngày. Đừng đánh giá trước bốn tuần. Thứ đáng lo trong tuần đầu không phải số tin mà là **tỷ lệ người vào xem** — nếu ba trăm người quét mã ở buổi chào cờ và chỉ ba mươi người đăng nhập, vấn đề nằm ở bước đăng ký chứ không ở nhu cầu.

**"Một món đồ về đúng tay chủ rồi, nhưng không ai biết chuyện đó."** Đây là cơ hội bạn đang bỏ lỡ. Xin phép hai bạn liên quan, chụp một tấm ảnh, và xin thầy cô một phút ở buổi chào cờ để kể. Một câu chuyện có thật với tên người thật làm được nhiều hơn mọi tờ rơi. Và nếu họ không muốn lên trước trường, chỉ cần kể lại chuyện đó cũng đủ.

**"Tôi làm hết mọi thứ trong chương này mà vẫn không ai dùng."** Đọc lại mục 48.8 và trung thực với bốn nguyên nhân. Nếu nguyên nhân là cái thứ tư — trường không thật sự có vấn đề này — thì việc đúng là dừng, viết lại những gì đã học, và đem hệ thống này đi chỗ khác: một trường khác, một cuộc thi khoa học kỹ thuật, hoặc một hồ sơ đại học. Phụ lục E của cuốn sách này viết riêng cho việc đó. Một hệ thống hoàn chỉnh mà trường bạn không cần vẫn là một hệ thống hoàn chỉnh, và bạn là người đã dựng nên nó từ số không.

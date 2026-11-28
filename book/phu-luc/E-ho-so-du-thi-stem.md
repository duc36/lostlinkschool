# Phụ lục E — Hồ sơ dự thi STEM

Phụ lục này là bộ hồ sơ hoàn chỉnh để mang LostLink School đi thi. Nó gồm bản
thuyết minh theo mẫu, bài nói một phút và năm phút, gợi ý slide và poster, mười
lăm câu hỏi ban giám khảo hay hỏi kèm gợi ý trả lời, và một checklist cho ngày thi.

Mọi con số trong đây phải được **thay bằng số thật của trường bạn** trước khi
nộp. Chỗ nào cần điền được đánh dấu `<…>`.

---

## E.1 Bản thuyết minh dự án

### Tên dự án

**LOSTLINK SCHOOL — Hệ thống kết nối người mất đồ và người nhặt được đồ trong
trường học**

Khẩu hiệu: *Nhặt được không còn là chuyện may mắn — Trả lại trở thành điều dễ dàng.*

### Nhóm làm dự án

| Họ tên | Lớp | Vai trò |
|---|---|---|
| `<…>` | `<…>` | Trưởng nhóm, thiết kế hệ thống |
| `<…>` | `<…>` | Lập trình giao diện |
| `<…>` | `<…>` | Khảo sát và triển khai |

Giáo viên hướng dẫn: `<…>`

### Vấn đề thực tiễn

Mỗi tuần trong trường có hàng chục món đồ đổi chỗ mà không ai muốn: máy tính cầm
tay bỏ quên trên bàn sau tiết Toán, áo khoác treo ở lan can, bình nước để lại ở
căn tin, thẻ học sinh rơi ở nhà xe.

Phần lớn trong số đó **không mất hẳn**. Chúng đang nằm trong cặp của một bạn
khác, hoặc trong ngăn kéo văn phòng giám thị. Thứ thiếu không phải lòng tốt:
người nhặt được thường muốn trả lại nhưng không biết trả cho ai; người mất đồ thì
đi hỏi vòng quanh rồi bỏ cuộc sau hai ngày.

Khảo sát tại `<TÊN TRƯỜNG>` với `<N>` học sinh cho thấy:

| Chỉ số | Kết quả |
|---|---|
| Số món đồ trung bình mỗi học sinh mất trong một năm học | `<…>` |
| Tỷ lệ tìm lại được bằng cách hiện tại | `<…>%` |
| Ba loại đồ mất nhiều nhất | `<…>` |
| Ba nơi mất nhiều nhất | `<…>` |
| Thời gian trung bình để tìm lại được (nếu tìm được) | `<…>` ngày |

*(Số liệu lấy từ trang `/admin/survey` sau khi phát phiếu khảo sát ở `/khao-sat`.)*

### Hậu quả

Học sinh tốn tiền mua lại đồ dùng. Mất thời gian đi tìm. Ảnh hưởng tâm lý và việc
học, nhất là khi mất máy tính cầm tay ngay trước kỳ kiểm tra. Nhà trường không có
số liệu để biết nên đặt tủ đồ thất lạc ở đâu, vì cuốn sổ giấy ở văn phòng chỉ ghi
lại một phần rất nhỏ và không tra cứu được.

### Giải pháp

Một website kèm hệ thống mã QR dán tại từng vị trí trong trường, làm ba việc:

1. **Ghi lại.** Người mất đồ đăng tin mô tả món đồ. Người nhặt được chụp ảnh và
   đăng tin, hoặc quét mã QR tại chỗ để hệ thống tự điền địa điểm.
2. **Tự ghép nối.** Hệ thống chuẩn hoá tiếng Việt, so mô tả hai bên theo từ khoá,
   loại đồ, màu sắc, vị trí và thời gian, rồi chấm một điểm giống nhau. Khi điểm
   vượt ngưỡng, cả hai bên nhận thông báo.
3. **Bàn giao có kiểm soát.** Người nhận trả lời các câu hỏi xác minh, giám thị
   duyệt, hệ thống sinh một mã sáu số. Chỉ khi giám thị nhập đúng mã đó thì món
   đồ mới được đánh dấu là đã trả.

### Tính mới

Bốn điểm phân biệt dự án này với một trang đăng tin thông thường:

**Một — bộ ghép nối hiểu được cách nói tiếng Việt.** Người mất viết *"bình nước
màu xanh"*, người nhặt viết *"bình giữ nhiệt xanh dương có sticker con mèo"*. Hai
câu ấy không có một từ nào trùng nhau hoàn toàn, nhưng hệ thống nhận ra chúng là
một món, nhờ bốn bước xử lý: chuẩn hoá, bỏ dấu, cắt token, và mở rộng bằng bảng
từ đồng nghĩa.

**Hai — hệ thống giải thích được điểm số của nó.** Mỗi gợi ý kèm sáu thành phần
điểm và một câu tiếng Việt cho từng thành phần. Người dùng thấy *vì sao* máy nghĩ
hai tin này khớp nhau, nên họ có cơ sở để đồng ý hoặc bác bỏ.

**Ba — máy gợi ý, người quyết định.** Hệ thống không bao giờ tự trao đồ cho ai.
Mã bàn giao sáu số do người nhận đọc và giám thị gõ — thứ tự đó là chủ đích, và
nó ngăn được cả trường hợp người đứng cạnh nghe lỏm.

**Bốn — dữ liệu quay lại giúp nhà trường.** Bản đồ điểm nóng cho biết nên đặt tủ
đồ thất lạc ở đâu. Thống kê theo loại đồ cho biết nên nhắc gì trong buổi sinh
hoạt đầu tuần. Cả hai đều thay cho phán đoán cảm tính.

### Tính ứng dụng

Hệ thống đã chạy được đầy đủ, không phải bản mô phỏng:

| Hạng mục | Con số |
|---|---|
| Dòng mã nguồn | ~22.700 |
| File mã nguồn | 137 |
| Bảng dữ liệu | 18 |
| Test tự động | 140 test đơn vị + 28 test end-to-end, tất cả đều xanh |
| Trang giao diện | 36 đường dẫn |
| Chi phí vận hành ở quy mô một trường | 0 đồng với gói miễn phí |

Cài đặt cho một trường mới mất khoảng `<…>` giờ: nhập danh sách phòng học, sinh
mã QR, in và dán, tập huấn giám thị mười lăm phút.

### Kết quả thử nghiệm

*(Điền sau hai tuần thử nghiệm — xem Chương 48.)*

| Chỉ số | Trước | Sau 2 tuần |
|---|---|---|
| Số tin được ghi lại | `<…>` | `<…>` |
| Tỷ lệ đồ về đúng tay chủ | `<…>%` | `<…>%` |
| Thời gian xử lý trung bình | `<…>` | `<…>` |
| Số học sinh sử dụng | 0 | `<…>` |

### Khả năng mở rộng

Nhận diện hình ảnh bằng AI để so ảnh thay vì so chữ. Quét mã vạch trên thẻ học
sinh. Ứng dụng Android riêng. Kết nối camera hành lang để xác định vị trí cuối
cùng món đồ xuất hiện. Thống kê theo tháng, học kỳ, năm học. Mở rộng cho nhiều
trường trong cùng một quận.

---

## E.2 Bốn yếu tố STEM

Đây là bảng ban giám khảo sẽ tìm. Viết cho rõ ràng, và chuẩn bị một ví dụ cụ thể
cho mỗi ô.

| Yếu tố | Trong dự án này | Ví dụ cụ thể để nói |
|---|---|---|
| **S — Science** | Khảo sát định lượng, phân tích dữ liệu, và kiểm chứng giả thuyết bằng số đo | Giả thuyết ban đầu là "học sinh mất bút nhiều nhất". Khảo sát `<N>` phiếu cho thấy thực tế là `<…>`. Chúng em đã sửa lại thiết kế theo số liệu, không theo phỏng đoán. |
| **T — Technology** | Web application, cơ sở dữ liệu quan hệ, mã QR, thông báo thời gian thực | Hệ thống dùng PostgreSQL với hai loại index đặc biệt (GIN cho mảng từ khoá và trigram cho tìm chuỗi), nên tìm kiếm vẫn nhanh khi số tin tăng lên hàng nghìn. |
| **E — Engineering** | Thiết kế quy trình, đánh đổi có cân nhắc, và kiểm thử tự động | Bộ chấm điểm có cơ chế chia lại trọng số khi thiếu dữ liệu, để tin viết sơ sài không bị phạt hai lần. Và toàn bộ hệ thống có 168 test tự động chạy trước mỗi lần thay đổi. |
| **M — Mathematics** | Mô hình chấm điểm có trọng số, các độ đo tương đồng, và thống kê mô tả | Điểm ghép nối là tổng có trọng số của sáu thành phần. Độ giống nhau của hai mô tả đo bằng hệ số Jaccard và độ phủ; lỗi gõ xử lý bằng khoảng cách Levenshtein có giới hạn trên. |

---

## E.3 Bài thuyết trình một phút

Học thuộc. Nói chậm. Đúng một phút.

> Trong trường em, mỗi tuần có hàng chục món đồ bị bỏ quên. Phần lớn không mất
> hẳn — chúng đang nằm trong cặp của một bạn khác. Thứ thiếu không phải lòng tốt,
> mà là một chỗ để hai bên tìm thấy nhau.
>
> Nhóm em xây LostLink School. Bạn mất đồ thì mô tả món đồ. Bạn nhặt được thì
> chụp ảnh, quét mã QR dán trên tường để hệ thống tự điền địa điểm. Máy so hai mô
> tả theo từ khoá, màu, loại đồ, vị trí và thời gian, rồi báo cho cả hai bên khi
> nó nghĩ đây là cùng một món.
>
> Điểm khó nhất là tiếng Việt. Một bạn viết "bình nước màu xanh", bạn kia viết
> "bình giữ nhiệt xanh dương có sticker con mèo" — không một từ nào trùng nhau
> hoàn toàn. Hệ thống của em bỏ dấu, cắt câu thành từ khoá, rồi mở rộng bằng bảng
> từ đồng nghĩa, nên nó nhận ra hai câu đó là một món, với độ khớp `<86>` phần trăm.
>
> Máy chỉ gợi ý. Giám thị mới là người quyết định, và món đồ chỉ được trao khi
> người nhận đọc đúng một mã sáu số.
>
> Hệ thống đã chạy thật, có `<N>` tin và `<M>` món đã về đúng tay chủ. Dữ liệu
> của nó còn cho nhà trường biết nên đặt tủ đồ thất lạc ở đâu.

---

## E.4 Bài thuyết trình năm phút

| Phút | Nội dung | Điều phải làm được |
|---|---|---|
| 0:00–0:45 | **Vấn đề.** Kể một câu chuyện thật: một bạn mất máy tính trước kỳ kiểm tra. Rồi đưa số liệu khảo sát. | Ban giám khảo gật đầu vì họ cũng từng mất đồ |
| 0:45–1:30 | **Giải pháp, nhìn từ người dùng.** Demo trực tiếp: quét một mã QR, đăng một tin nhặt được, và cho thấy hệ thống lập tức gợi ý một tin báo mất | Thấy nó chạy thật, không phải slide |
| 1:30–2:45 | **Bên trong bộ ghép nối.** Mở phần demo trên trang chủ, chỉ vào các token sáng lên và sáu thanh điểm | Hiểu đây là kỹ thuật, không phải phép màu |
| 2:45–3:30 | **An toàn.** Luồng xác minh và mã bàn giao sáu số. Nhấn mạnh: máy gợi ý, người quyết định | Yên tâm rằng đồ không bị trao nhầm |
| 3:30–4:15 | **Dữ liệu quay lại giúp trường.** Mở bản đồ điểm nóng và trang thống kê | Thấy giá trị vượt ra ngoài từng vụ mất đồ |
| 4:15–5:00 | **Kết quả và bước tiếp theo.** Số liệu hai tuần thử nghiệm, chi phí, và kế hoạch mở rộng | Tin rằng dự án sống được sau cuộc thi |

> **Lời khuyên.** Dành ít nhất một phút cho demo trực tiếp trên máy thật. Một
> màn hình đang chạy thuyết phục hơn mười slide. Nhưng phải chuẩn bị sẵn video
> quay màn hình phòng khi mạng ở hội trường không vào được.

---

## E.5 Gợi ý slide

Mười slide. Mỗi slide một ý. Chữ to, ít.

| # | Tiêu đề | Nội dung |
|---|---|---|
| 1 | LostLink School | Tên, khẩu hiệu, tên nhóm và trường. Một ảnh chụp trang chủ làm nền |
| 2 | Mỗi tuần, hàng chục món đồ đổi chỗ | Ảnh thật chụp ngăn kéo đồ thất lạc ở văn phòng trường |
| 3 | Khảo sát `<N>` học sinh | Ba con số lớn, không phải bảng dày đặc |
| 4 | Bốn bước | Báo mất → Báo nhặt → Hệ thống so khớp → Nhận thông báo |
| 5 | Điểm khó: tiếng Việt | Hai mô tả cạnh nhau, các từ khoá trùng được tô sáng |
| 6 | Sáu thành phần điểm | Sáu thanh ngang kèm trọng số |
| 7 | Máy gợi ý, người quyết định | Sơ đồ luồng bàn giao, nhấn vào mã sáu số |
| 8 | Dữ liệu giúp nhà trường | Ảnh chụp bản đồ điểm nóng |
| 9 | Kết quả hai tuần | Bảng trước và sau |
| 10 | Bước tiếp theo | Ba gạch đầu dòng, và một dòng "cảm ơn" |

Ba lỗi slide hay gặp cần tránh: chữ nhỏ hơn 24pt, một slide nhiều hơn một ý, và
đọc nguyên slide thành lời.

---

## E.6 Mười lăm câu hỏi ban giám khảo hay hỏi

### Về vấn đề và giải pháp

**1. Vì sao không dùng một nhóm Zalo hay Facebook của trường?**

Nhóm chat có ba vấn đề. Tin trôi đi sau vài giờ nên người mất đồ ba ngày sau
không tìm lại được. Không tìm kiếm được theo loại đồ hay theo vị trí. Và không ai
xác minh chủ sở hữu — ai nhận trước thì được. Hệ thống của em giữ tin lại, tìm
kiếm được, tự ghép nối, và có bước xác minh.

**2. Nếu học sinh không chịu dùng thì sao?**

Đây là rủi ro lớn nhất, và nhóm em xử lý bằng ba cách. Thứ nhất, giảm ma sát:
báo mất không cần đăng nhập, và quét QR để khỏi phải gõ địa điểm. Thứ hai, cho
người ta lý do: điểm việc tốt và Bảng vàng trung thực, có thể tính vào thi đua
lớp. Thứ ba, đi qua giám thị: khi mọi món đồ nộp văn phòng đều được nhập vào hệ
thống, thì hệ thống có dữ liệu ngay cả khi học sinh chưa chủ động dùng.

**3. Nếu có người nhận bừa đồ của người khác thì sao?**

Ba lớp chặn. Một, câu hỏi xác minh sinh ra từ dữ liệu của tin và cố ý tránh những
gì đã hiện công khai — người nhận phải mô tả được đặc điểm mà tin không nói. Hai,
giám thị đọc câu trả lời và quyết định, máy không tự duyệt. Ba, mã bàn giao sáu số
do người nhận đọc và giám thị gõ vào; không có mã thì không có bàn giao. Ngoài ra
mọi thao tác đều được ghi vào nhật ký kèm tên, lớp và thời gian.

### Về kỹ thuật

**4. Hệ thống so khớp bằng cách nào? Có dùng AI không?**

Không dùng mô hình AI. Nó là một thuật toán viết tay, và nhóm em chọn vậy có lý
do: thuật toán này **giải thích được** từng điểm số, còn một mô hình học máy thì
không. Bốn bước xử lý tiếng Việt — chuẩn hoá, bỏ dấu, cắt token, mở rộng đồng
nghĩa — rồi chấm sáu thành phần có trọng số. Em có thể chỉ vào màn hình và nói
"cặp này được 86% vì trùng năm từ khoá, cùng loại đồ, cùng màu, cùng vị trí".

**5. Sáu thành phần đó là gì, và trọng số lấy ở đâu ra?**

Từ khoá 0,30 · loại đồ 0,22 · vị trí 0,15 · màu 0,13 · thời gian 0,12 · hãng
0,08. Trọng số ban đầu đặt theo phán đoán, rồi chỉnh dựa trên dữ liệu thử: nhóm
em dựng năm cặp mất–nhặt đã biết trước là đúng, và điều chỉnh cho tới khi cả năm
cặp đều nằm trong nhóm điểm cao nhất. Trang quản trị hiển thị tỷ lệ gợi ý được
người dùng xác nhận đúng, nên trọng số còn tiếp tục chỉnh được theo dữ liệu thật.

**6. Nếu một tin không ghi màu, không ghi hãng thì sao?**

Đây là chi tiết nhóm em mất nhiều thời gian nhất. Cách hiển nhiên là tính thành
phần thiếu dữ liệu bằng 0 điểm. Nhưng như vậy một tin viết sơ sài bị phạt hai
lần: một lần vì thiếu thông tin, một lần nữa vì điểm bị kéo xuống. Nên hệ thống
**loại** thành phần đó ra khỏi phép tính và chia lại trọng số của nó cho các
thành phần còn lại.

**7. Làm sao hệ thống nhanh khi có hàng nghìn tin?**

Hai bước. Bước lọc thô chạy bằng SQL và index: chỉ lấy những tin ở phía bên kia,
còn hiệu lực, cùng nhóm loại đồ hoặc trùng ít nhất một từ khoá, và trong cửa sổ
thời gian hợp lý — tối đa 120 ứng viên. Chỉ những tin qua được lưới đó mới được
chấm điểm kỹ. Database có hai index đặc biệt cho việc này: GIN cho cột mảng từ
khoá, và GIN trigram cho tìm chuỗi.

**8. Dữ liệu học sinh có an toàn không?**

Số điện thoại và email luôn hiện dạng che bớt trên trang công khai, và việc che
được làm ở máy chủ chứ không bằng CSS — dữ liệu không được phép thấy thì không
rời khỏi máy chủ. Chỉ ba nhóm thấy được đầy đủ: chính người đăng, giám thị trở
lên, và người ở phía bên kia của một cặp đã xác nhận. Giấy tờ tuỳ thân và ví tiền
được đánh dấu nhạy cảm, phần đặc điểm nhận dạng bị ẩn hoàn toàn khỏi trang công
khai. Mật khẩu băm bằng bcrypt. Ảnh tải lên được kiểm nội dung thật và giải mã
lại để gỡ metadata GPS.

**9. Các em tự viết hay lấy sẵn ở đâu?**

Nhóm em tự thiết kế và tự viết, có dùng AI hỗ trợ ở phần khung và phần lặp lại —
giống như dùng máy tính cầm tay cho phép nhân. Phần logic nghiệp vụ, đặc biệt là
bộ ghép nối tiếng Việt và luồng bàn giao, nhóm em tự viết và hiểu từng dòng. Em
có thể mở bất kỳ file nào ra và giải thích. *(Chuẩn bị trước một file để mở, và
tập giải thích nó trong hai phút.)*

**10. Nếu server hỏng thì đồ đạc có mất không?**

Không. Món đồ thật vẫn ở văn phòng giám thị; hệ thống chỉ là sổ ghi. Database có
sao lưu tự động theo thời điểm, khôi phục lại được về bất kỳ lúc nào trong bảy
ngày gần nhất. Nhóm em đã thử khôi phục một lần để chắc chắn quy trình chạy được.

### Về triển khai

**11. Chi phí bao nhiêu?**

Ở quy mô một trường, gói miễn phí của các dịch vụ là đủ: 0 đồng. Nếu trường muốn
tên miền riêng thì thêm khoảng vài trăm nghìn một năm. Chi phí thật nằm ở giấy in
mã QR và thời gian dán.

**12. Ai vận hành sau khi các em ra trường?**

Đây là câu nhóm em chuẩn bị trước. Có tài liệu bàn giao đầy đủ, mã nguồn mở, và
một cuốn hướng dẫn dựng lại toàn bộ hệ thống từ số không. Kế hoạch là bàn giao
cho câu lạc bộ Tin học và tập huấn cho khoá sau vào cuối năm.

**13. Đã có ai dùng thật chưa?**

*(Đây là câu quan trọng nhất. Phải trả lời được bằng số.)*
Rồi. Hệ thống chạy thử `<N>` tuần ở khối `<…>`, có `<N>` học sinh dùng, `<M>` tin
được đăng, và `<K>` món đã về đúng tay chủ.

**14. Điểm yếu lớn nhất của dự án là gì?**

*(Đừng né. Ban giám khảo đánh giá cao sự thành thật, và câu trả lời né tránh
luôn lộ ra.)*
Hệ thống phụ thuộc vào việc học sinh chịu đăng tin. Nếu chỉ có người mất đồ đăng
mà không ai đăng tin nhặt được, thì không có gì để ghép nối. Vì vậy nhóm em đặt
phần thưởng lớn nhất ở phía người trả lại, và làm cho việc báo nhặt được nhanh
hơn báo mất — quét QR là điền sẵn địa điểm. Nhưng đây vẫn là rủi ro thật, và hai
tuần thử nghiệm là để đo chính điều đó.

**15. Nếu được làm lại, các em sẽ làm khác điều gì?**

*(Chuẩn bị một câu trả lời cụ thể, không chung chung.)*
Nhóm em sẽ khảo sát trước khi thiết kế database. Bản đầu tiên thiếu ô "dấu hiệu
riêng", trong khi đó lại chính là ô giám thị dùng nhiều nhất khi xác minh. Phải
sửa lại cả schema lẫn form sau khi đã viết xong.

---

## E.7 Gợi ý bố cục poster

Khổ A0 dọc. Đọc được từ cách hai mét.

```
┌──────────────────────────────────────────┐
│  LOSTLINK SCHOOL                         │  ← tên, cỡ chữ lớn nhất
│  Nhặt được không còn là chuyện may mắn   │  ← khẩu hiệu
│  <Tên trường> · <Tên nhóm>               │
├────────────────────┬─────────────────────┤
│  VẤN ĐỀ            │  BA CON SỐ          │  ← số to, chữ ít
│  3–4 câu           │  <N> phiếu khảo sát │
│                    │  <X>% không tìm lại │
│                    │  <Y> ngày trung bình│
├────────────────────┴─────────────────────┤
│  BỐN BƯỚC — sơ đồ ngang, có icon         │
│  Báo mất → Báo nhặt → So khớp → Thông báo│
├──────────────────────────────────────────┤
│  BÊN TRONG BỘ GHÉP NỐI                   │
│  Hai mô tả cạnh nhau, từ khoá trùng tô   │
│  sáng, và sáu thanh điểm                 │
├────────────────────┬─────────────────────┤
│  ẢNH GIAO DIỆN     │  BẢN ĐỒ ĐIỂM NÓNG   │
│  Trang chủ + điện  │  Ảnh chụp trang     │
│  thoại quét QR     │  /ban-do            │
├────────────────────┴─────────────────────┤
│  KẾT QUẢ THỬ NGHIỆM — bảng trước và sau  │
├──────────────────────────────────────────┤
│  [Mã QR mở thẳng hệ thống]  STEM: S T E M│  ← giám khảo quét thử được
└──────────────────────────────────────────┘
```

> **Chi tiết đáng làm.** In một mã QR ở góc poster, quét vào là mở thẳng hệ thống
> đang chạy. Ban giám khảo tự quét bằng điện thoại của họ, và đó là lúc dự án
> thuyết phục nhất — vì nó chứng minh hệ thống có thật, ngay trước mặt.

---

## E.8 Checklist ngày thi

### Chuẩn bị trước một tuần

- [ ] Hệ thống đang chạy trên tên miền thật, không phải localhost
- [ ] Dữ liệu demo sạch: không có tin thử nghiệm kiểu "aaa", "test 123"
- [ ] Tài khoản demo cho ban giám khảo, mật khẩu dán sẵn lên poster hoặc thẻ nhỏ
- [ ] Video quay màn hình 2 phút, dùng khi mạng hội trường không vào được
- [ ] Bản in thuyết minh, ba bản
- [ ] Poster đã in và đã kiểm chính tả
- [ ] Bài nói một phút đã học thuộc, tập trước gương ít nhất năm lần
- [ ] Tập trả lời mười lăm câu hỏi ở mục E.6, có người đóng vai giám khảo

### Mang theo ngày thi

- [ ] Laptop đã sạc đầy, kèm sạc
- [ ] Điện thoại có mã QR sẵn để demo quét
- [ ] Bản in vài mã QR để dán lên bàn trưng bày
- [ ] Cục phát wifi hoặc điện thoại phát 4G dự phòng
- [ ] Dây chuyển đổi màn hình (HDMI, USB-C) phòng khi phải chiếu
- [ ] Vài món đồ thật để diễn cảnh nhặt được: một bình nước, một máy tính cầm tay
- [ ] Sổ và bút ghi lại góp ý của ban giám khảo

### Ba mươi phút trước khi trình bày

- [ ] Mở sẵn bốn tab: trang chủ, `/tin`, `/ban-do`, `/admin/claims`
- [ ] Đăng nhập sẵn bằng tài khoản giám thị ở một cửa sổ riêng
- [ ] Tắt thông báo hệ thống trên laptop
- [ ] Kiểm mạng, mở thử một trang
- [ ] Uống nước. Nói chậm hơn bạn nghĩ là cần.

---

## E.9 Một lời cuối

Ban giám khảo đã xem rất nhiều dự án hứa hẹn nhiều và chạy được ít. Thứ phân biệt
dự án của bạn không phải là danh sách tính năng, mà là **ba điều**:

Nó chạy thật, và bạn dám mở ra bấm trước mặt họ.

Bạn hiểu từng phần, và bạn trả lời được câu "vì sao chỗ này lại làm thế".

Bạn biết điểm yếu của nó, và bạn nói ra trước khi họ hỏi.

Ba điều đó không cần thêm một dòng code nào. Chúng chỉ cần bạn đã thật sự làm ra
thứ mình mang đi thi.

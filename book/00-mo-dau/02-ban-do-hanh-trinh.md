# Chương 0C — Bản đồ hành trình: 12 tuần và những mốc phải chạm

> **Sau chương này bạn làm được gì**
> - Nói được tuần thứ N của bạn phải kết thúc bằng cái gì chạy được trên màn hình
> - Tra được một tuần bất kỳ ra danh sách chương phải đọc, bằng bảng ánh xạ tuần → chương
> - Tự đánh giá mình đang đúng kế hoạch hay đã tụt, và tụt bao nhiêu
> - Chọn được một trong ba cách xử lý khi tụt, thay vì bỏ dở
> - Dựng xong một bản MVP chạy được trong hai ngày, nếu bạn chỉ có hai ngày
>
> **Bạn cần có trước:** đã đọc Chương 0A và 0B.   **Thời gian ước lượng:** 35 phút

Một người leo núi lần đầu thường hỏi sai câu. Họ hỏi "đỉnh cao bao nhiêu mét", trong khi câu quyết định họ có lên tới nơi hay không là "hôm nay tôi phải tới được cái lán nào trước khi trời tối". Đỉnh núi là thứ để nhìn; cái lán là thứ để đi.

Chương này chia 52 chương thành 12 cái lán. Mỗi lán là một mốc cụ thể, kiểm tra được bằng mắt: cuối tuần đó, trên màn hình máy bạn phải có một thứ chạy được mà tuần trước chưa có. Nếu bạn chạm mốc, bạn đi đúng. Nếu không chạm, bạn biết ngay từ cuối tuần chứ không phải tới tuần thứ chín mới phát hiện.

## 0C.1 Giả định về thời gian

Kế hoạch 12 tuần dưới đây được dựng trên một giả định cụ thể, và bạn nên đối chiếu nó với đời thật của mình trước khi tin vào bất kỳ con số nào.

Giả định là **khoảng 12 giờ mỗi tuần**: hai giờ mỗi ngày trong năm ngày đi học, cộng thêm hai buổi ba giờ vào cuối tuần. Con số này đủ để một người chưa từng lập trình vừa đọc vừa gõ vừa vấp, mà không phải bỏ hết mọi việc khác.

Nếu bạn có nhiều hơn — nghỉ hè, hoặc dành hẳn thời gian cho dự án này — bạn nén được xuống 6 tới 8 tuần. Đừng nén xuống dưới 6 tuần dù bạn có 40 giờ một tuần, vì có một giới hạn không nằm ở số giờ: bộ não cần thời gian giữa các buổi để sắp xếp lại thứ vừa học, và học 10 giờ liên tục trong một ngày cho kết quả kém hơn 2 giờ mỗi ngày trong năm ngày.

Nếu bạn có ít hơn — khoảng 6 giờ một tuần — hãy nhân đôi lịch thành 24 tuần chứ đừng cắt nội dung. Một dự án làm chậm mà xong vẫn hơn một dự án làm nhanh mà dở dang.

> **ĐÁNH ĐỔI.** Kế hoạch 12 tuần này ưu tiên việc có một hệ thống chạy được sớm, nên nó dạy vừa đủ ở mỗi công nghệ rồi đi tiếp, thay vì học kỹ từng thứ một. Cái giá là ở tuần thứ tám bạn sẽ viết React thành thạo hơn hiểu React — bạn làm được nhiều thứ hơn số thứ bạn giải thích được. Sách chấp nhận khoảng cách đó và trả nợ dần ở Phần 5 và Phần 6. Nếu bạn cần hiểu tận gốc trước khi dùng, hãy giãn lịch ra 20 tuần và đọc thêm tài liệu chính thức của mỗi công nghệ ở cuối mỗi tuần.

## 0C.2 Mười hai tuần, mười hai cái lán

**Tuần 1 — Máy tính của bạn thành một chỗ làm việc được.** Bạn cài Node.js, Git, VS Code, Docker Desktop. Bạn học file, thư mục, đường dẫn, terminal, và 25 lệnh dòng lệnh. Bạn học chuyện gì xảy ra khi gõ một địa chỉ vào trình duyệt, và bạn mở DevTools ra nhìn thấy request thật.

*Mốc cuối tuần 1:* mở PowerShell, gõ `node -v` thấy một dòng bắt đầu bằng `v24.`, gõ `git --version` thấy một dòng có số version, và tự tay tạo được một cây thư mục ba tầng bằng lệnh `mkdir` mà không dùng chuột.

**Tuần 2 — Bạn viết được một trang web tĩnh và lưu nó vào lịch sử.** Git và GitHub, HTML, CSS. Bạn hiểu commit là gì, branch là gì, và vì sao chúng cứu bạn khi làm hỏng code.

*Mốc cuối tuần 2:* một trang HTML có form báo mất đồ, trình bày bằng CSS, chạy trong trình duyệt của bạn, và toàn bộ nằm trong một repository trên GitHub với ít nhất năm commit có thông điệp rõ nghĩa.

**Tuần 3 — Trang web của bạn biết phản ứng.** JavaScript và TypeScript. Đây là tuần nặng nhất của Phần 1, vì hai chương này là hai chương dài nhất và cũng là nền của mọi thứ phía sau.

*Mốc cuối tuần 3:* trang của tuần 2 giờ có JavaScript chạy được — bấm nút thì có chuyện xảy ra, form kiểm tra dữ liệu trước khi gửi, và bạn viết được một hàm TypeScript có kiểu đầy đủ mà trình biên dịch không kêu ca.

**Tuần 4 — Bạn dựng được giao diện bằng component và đọc được database.** React, Next.js, database và Prisma. Cuối tuần này bạn đã đi hết Phần 1.

*Mốc cuối tuần 4:* một ứng dụng Next.js chạy ở `http://localhost:3000`, có ít nhất hai trang, và bạn viết được một Prisma schema mô tả `Item` với năm trường rồi chạy migration thành công.

**Tuần 5 — Bạn thiết kế trước khi xây.** Cả Phần 2: đọc đề bài thành đặc tả, vẽ kiến trúc, thiết kế 18 model của database, thiết kế API, dựng design system, và dựng threat model. Tuần này gõ ít, nghĩ nhiều, và nhiều người bị cám dỗ bỏ qua nó.

*Mốc cuối tuần 5:* một file đặc tả có ít nhất 12 user story, một sơ đồ kiến trúc bạn tự vẽ, và một file `schema.prisma` hoàn chỉnh mô tả đủ 18 model kèm quan hệ giữa chúng.

**Tuần 6 — Backend có nền móng.** Khởi tạo dự án thật, chạy PostgreSQL trong Docker, nối Prisma vào, seed dữ liệu mẫu, và dựng xong đăng nhập với bốn role.

*Mốc cuối tuần 6:* bạn đăng nhập được bằng Google vào ứng dụng của mình, và trang `/toi` hiện đúng tên và email của bạn. Trong database đã có sẵn dữ liệu mẫu: các location của trường, vài chục item giả, và bốn tài khoản với bốn role khác nhau.

**Tuần 7 — Trái tim của hệ thống đập.** Server Actions và validation bằng Zod, upload ảnh, rồi hai chương matching engine.

*Mốc cuối tuần 7:* bạn tạo một item báo mất "ba lô đen" và một item báo nhặt "balo màu đen", chạy matching engine, và nhìn thấy một `MatchCandidate` được sinh ra với điểm số cùng phần giải thích vì sao điểm cao. Đây là mốc quan trọng nhất trong cả 12 tuần.

**Tuần 8 — Hệ thống có mặt.** Tailwind và design token, bộ component nền, motion primitives, layout và dark mode.

*Mốc cuối tuần 8:* ứng dụng có một layout thống nhất, có chuyển được giữa sáng và tối, và bạn có ít nhất tám component dùng lại được trong `src/components/ui/`.

**Tuần 9 — Người dùng có chỗ để bấm.** Landing page, feed và tìm kiếm, form nhiều bước, trang chi tiết item, bản đồ trường.

*Mốc cuối tuần 9:* một người lạ mở được landing page, bấm vào nút báo mất đồ, điền hết form bốn bước kèm ảnh và vị trí trên bản đồ, gửi đi, rồi nhìn thấy tin của mình trên feed và tìm lại được nó bằng ô tìm kiếm.

**Tuần 10 — Vòng đời của một món đồ khép kín.** Luồng claim và bàn giao, QR code, thông báo realtime bằng SSE, email và Telegram.

*Mốc cuối tuần 10:* một món đồ đi hết vòng đời — có người báo mất, có người báo nhặt, hệ thống ghép, người mất bấm nhận, trả lời câu xác minh, giám thị duyệt, mã bàn giao sáu số hiện ra, và trạng thái chuyển thành `RETURNED`. Trong lúc đó, thông báo hiện lên ở góc màn hình mà không cần tải lại trang.

**Tuần 11 — Nhà trường có thứ để dùng.** Gamification, thống kê và biểu đồ, khu admin, i18n và PWA và accessibility.

*Mốc cuối tuần 11:* giáo viên đăng nhập vào `/admin`, duyệt được một item, khoá được một tài khoản, xem được biểu đồ số item theo tuần, và xuất được file CSV. Giao diện chuyển được sang tiếng Anh và cài được lên màn hình chính điện thoại.

**Tuần 12 — Lên sóng.** Test bằng Vitest và Playwright, chạy thử toàn hệ thống, tính chi phí, deploy lên Vercel và Neon, và chuẩn bị đưa vào trường.

*Mốc cuối tuần 12:* một địa chỉ công khai dạng `lostlink-school.vercel.app` mà bạn gửi được cho bất kỳ ai, mở được trên điện thoại, đăng nhập được, và ba bài test end-to-end chạy xanh.

Bốn chương Phần 7 về prompt engineering không có tuần riêng. Đọc rải: Chương 49 và 50 vào cuối tuần 1, Chương 51 vào cuối tuần 7 khi bạn đã có đủ ngữ cảnh, Chương 52 vào cuối tuần 12.

## 0C.3 Bảng ánh xạ tuần → chương

| Tuần | Chương | Chủ đề | Nặng về |
|---|---|---|---|
| 1 | 0A–0D, 1, 2 | Chuẩn bị máy, terminal, web hoạt động ra sao | Gõ lệnh |
| 2 | 3, 4, 5 | Git và GitHub, HTML, CSS | Gõ code |
| 3 | 6, 7 | JavaScript, TypeScript | Gõ code, nặng nhất Phần 1 |
| 4 | 8, 9, 10 | React, Next.js, database và Prisma | Gõ code |
| 5 | 11–16 | Đặc tả, kiến trúc, thiết kế database, API, design system, bảo mật | Đọc và vẽ |
| 6 | 17–20 | Khởi tạo, Docker và Postgres, seed, auth và phân quyền | Gõ code |
| 7 | 21–24 | Server Actions và Zod, upload ảnh, matching 1 và 2 | Gõ code, khó nhất |
| 8 | 25–28 | Tailwind, component nền, motion, layout và dark mode | Gõ code |
| 9 | 29–33 | Landing, feed, form nhiều bước, chi tiết item, bản đồ | Gõ code, nhiều nhất |
| 10 | 34–37 | Claim, QR, SSE, email và Telegram | Gõ code |
| 11 | 38–41 | Gamification, thống kê, admin, i18n và PWA và a11y | Gõ code |
| 12 | 42–48 | Test unit, test e2e, chạy thử, chi phí, deploy, vận hành, đưa vào trường | Gõ lệnh và kiểm |
| rải | 49–52 | Prompt engineering | Đọc |

Hai tuần đáng để bạn dồn sức nhất là **tuần 3 và tuần 7**. Tuần 3 vì JavaScript và TypeScript là nền của mọi dòng code còn lại, và hổng ở đây thì mọi tuần sau đều tốn gấp đôi. Tuần 7 vì matching engine là phần logic khó nhất trong cả dự án, và cũng là phần duy nhất không có sẵn thư viện làm hộ.

Hai tuần dễ bị coi thường là **tuần 5 và tuần 12**. Tuần 5 gõ ít nên bạn dễ tưởng nó nhẹ, nhưng bỏ qua nó thì tuần 6 tới tuần 11 bạn sẽ vừa xây vừa thiết kế lại, và mỗi lần thiết kế lại là một lần đập đi phần đã xây. Tuần 12 dễ bị bỏ vì lúc đó hệ thống đã chạy trên máy bạn và cảm giác "xong rồi" rất mạnh; nhưng chạy trên máy bạn và chạy trên Internet là hai chuyện khác nhau, và phần lớn thứ vỡ ra chỉ vỡ ở chuyện thứ hai.

## 0C.4 Đo xem bạn có đang đúng kế hoạch không

Cuối mỗi tuần, dành mười phút cho ba câu hỏi. Đừng bỏ mười phút này; nó là hệ thống cảnh báo sớm duy nhất bạn có.

Câu thứ nhất: **mốc của tuần này có chạy được không?** Không phải "tôi đã đọc hết chương chưa", mà "trên màn hình tôi có nhìn thấy thứ mà mục 0C.2 mô tả không". Chỉ có đúng hai câu trả lời, có hoặc không. Nếu bạn thấy mình muốn trả lời "gần được rồi", thì câu trả lời là không.

Câu thứ hai: **tôi có hiểu thứ tôi vừa gõ không?** Phép thử nhanh: mở một file bạn viết trong tuần, chọn ngẫu nhiên một hàm, che phần thân đi, và tự nói ra hàm đó nhận vào gì, trả về gì, và hỏng khi nào. Làm với ba hàm. Nói được cả ba là ổn. Nói được một là bạn đang tích một khoản nợ.

Câu thứ ba: **tuần này tôi mất thời gian nhất vào chuyện gì?** Ghi ra một dòng. Sau bốn tuần bạn sẽ thấy một khuôn mẫu lặp lại, và khuôn mẫu đó thường sửa được bằng một thói quen chứ không phải bằng cách cố gắng nhiều hơn. Người mất thời gian vì gõ sai tên file cần một cách đặt tên nhất quán, không cần cẩn thận hơn.

## 0C.5 Khi bạn tụt kế hoạch

Bạn sẽ tụt. Đây không phải dấu hiệu bạn không hợp với nghề này; đây là chuyện xảy ra với mọi dự án phần mềm từng tồn tại, kể cả dự án do những đội giỏi nhất làm. Thứ phân biệt người đi tới đích với người bỏ dở không phải là có tụt hay không, mà là xử lý thế nào khi tụt.

Có đúng ba cách xử lý, và chọn sai cách là nguyên nhân bỏ dở phổ biến nhất.

**Cách một — giãn lịch, giữ nguyên phạm vi.** Bạn quyết định dự án này mất 16 tuần chứ không phải 12, và bạn viết con số 16 đó xuống. Dùng cách này khi lý do tụt là bạn có ít thời gian hơn dự tính, chứ không phải vì nội dung khó. Đây là cách tốt nhất trong đa số trường hợp, và cũng là cách bị bỏ qua nhiều nhất vì nó thừa nhận một chuyện không dễ chịu.

**Cách hai — giữ lịch, cắt phạm vi.** Bạn giữ mốc 12 tuần và bỏ bớt tính năng. Dùng cách này khi bạn có một hạn chót thật, ví dụ hạn nộp hồ sơ dự thi. Thứ tự cắt, từ cắt trước tới cắt sau: Telegram ở chương 37, huy hiệu và bảng vàng ở chương 38, biểu đồ ở chương 39 (giữ lại phần xuất CSV), i18n tiếng Anh ở chương 41, bản đồ trường ở chương 33 (thay bằng một ô chọn vị trí dạng danh sách). Năm thứ đó cắt đi thì hệ thống vẫn làm đúng việc chính của nó. Đừng cắt matching engine, đừng cắt luồng claim, đừng cắt test — cắt ba thứ đó thì cái còn lại không còn là LostLink School nữa.

**Cách ba — dừng và trả nợ.** Bạn tạm dừng tiến độ một tuần, quay lại làm lại phần đã hiểu mơ hồ. Dùng cách này khi câu hỏi thứ hai ở mục 0C.4 cho kết quả xấu ba tuần liên tiếp. Nghe như lùi, nhưng nó thường là cách nhanh nhất: một tuần trả nợ ở tuần 5 tiết kiệm ba tuần vật lộn ở tuần 9.

Cách sai duy nhất là **giữ nguyên cả lịch lẫn phạm vi rồi tự hứa sẽ cố hơn**. Lời hứa đó không đổi được bất cứ biến số nào, và tuần sau bạn sẽ tụt thêm, rồi tuần sau nữa khoảng cách đủ lớn để bạn thấy vô vọng và bỏ. Khoảng cách càng lớn thì càng khó thừa nhận, nên hãy thừa nhận sớm.

> **DỪNG LẠI VÀ THỬ.** Mở lịch trên điện thoại, đặt một sự kiện lặp lại hằng tuần vào một khung giờ cố định, đặt tên là "Kiểm tra mốc tuần", kéo dài 15 phút. Đặt nó vào tối Chủ nhật hoặc sáng thứ Hai — chọn thời điểm mà bạn thật sự rảnh, không phải thời điểm mà bạn muốn mình rảnh. Mười lăm phút mỗi tuần là toàn bộ chi phí của việc biết mình đang ở đâu.

## 0C.6 Đường tắt cho người chỉ có hai ngày

Có một tình huống rất thật: bạn cần một bản chạy được để nộp bài, để đưa thầy cô xem, hoặc để tự thuyết phục mình rằng chuyện này khả thi — và bạn chỉ có một cuối tuần.

Được. Có một đường tắt, và nó cho ra một hệ thống thật, chỉ là hẹp hơn. Bản MVP — *Minimum Viable Product*, bản nhỏ nhất mà vẫn dùng được — gồm đúng bốn thứ: báo mất đồ, báo nhặt được, một feed hiện tất cả, và một phiên bản matching engine rút gọn chỉ so danh mục với màu.

Bản MVP **không có**: đăng nhập, upload ảnh, QR, bản đồ, thông báo, admin, thống kê, test, và deploy. Bỏ hết. Nó chạy ở `localhost` trên máy bạn, và như thế là đủ cho mục đích của hai ngày.

**Ngày thứ nhất, buổi sáng** — khoảng 4 giờ. Đọc và làm Chương 0D, cài Node.js và VS Code. Bỏ qua phần Docker trong chương đó; bản MVP dùng SQLite, một database nằm gọn trong một file, không cần cài gì thêm. Đọc lướt Chương 1 lấy phần lệnh terminal, và đọc lướt Chương 2 lấy phần client và server.

**Ngày thứ nhất, buổi chiều** — khoảng 4 giờ. Đọc Chương 17 và khởi tạo dự án Next.js. Đọc Chương 10 phần Prisma, viết một `schema.prisma` chỉ có đúng một model `Item` với các trường `id`, `kind`, `title`, `category`, `color`, `description`, `createdAt`. Chạy migration. Chương 18 bạn chỉ đọc phần Prisma và bỏ qua toàn bộ phần Docker.

**Ngày thứ hai, buổi sáng** — khoảng 4 giờ. Đọc Chương 9 phần Server Component và Chương 21 phần Server Actions. Dựng hai trang: `/bao-mat` và `/bao-nhat`, mỗi trang một form đơn giản ghi thẳng vào database. Dựng trang `/feed` đọc ra và hiện danh sách. Giao diện để mộc, chưa cần Tailwind.

**Ngày thứ hai, buổi chiều** — khoảng 4 giờ. Đọc Chương 23 phần chuẩn hoá tiếng Việt và viết hàm `normalizeVi`. Viết một hàm chấm điểm rút gọn: cùng `category` thì cộng 50 điểm, cùng `color` cộng 30, có từ chung trong mô tả sau khi chuẩn hoá thì cộng 20. Hiện danh sách gợi ý trên trang chi tiết item. Nếu còn thời gian, đọc Chương 25 và thêm Tailwind cho đỡ mộc.

*Mốc cuối hai ngày:* bạn tạo một item báo mất và một item báo nhặt cùng danh mục cùng màu, mở trang chi tiết của item báo mất, và nhìn thấy item kia hiện lên trong phần gợi ý kèm điểm số.

> **ĐÁNH ĐỔI.** Bản MVP hai ngày đánh đổi độ chắc lấy tốc độ, và bạn nên biết mình đang mượn gì. Nó dùng SQLite thay PostgreSQL, nên khi nào bạn muốn deploy thật sẽ phải đổi database và một phần schema. Nó không có validation, nên dữ liệu rác vào thẳng database. Nó không có auth, nên ai cũng sửa được mọi thứ. Ba khoản nợ này trả được, nhưng phải trả — đừng dựng tiếp mười tính năng lên trên một cái nền như vậy. Nếu sau hai ngày bạn quyết định đi tiếp, hãy quay về tuần 1 và bắt đầu lại từ đầu, dùng bản MVP như một bản nháp để tham khảo chứ không phải như nền móng.

## 0C.7 Ba cách dùng cuốn sách này

Kế hoạch 12 tuần là cách dùng mặc định, nhưng không phải cách duy nhất.

**Đường dài, 12 tuần**, dành cho người muốn có cả hệ thống lẫn nền tảng. Đọc tuần tự, gõ hết, làm hết bài tập. Đây là cách cho kết quả tốt nhất và cũng là cách cuốn sách được thiết kế cho.

**Đường ngắn, hai ngày**, đã mô tả ở mục 0C.6. Dành cho người cần một bản chạy gấp, hoặc cần thử xem mình có thích không trước khi cam kết.

**Đường tra cứu**, dành cho người đã biết lập trình. Bỏ qua Phần 1, đọc Phần 2 để nắm thiết kế, rồi nhảy thẳng tới chương nào bạn cần. Bốn chương đáng đọc nhất theo cách này là 23 và 24 về matching engine, 34 về luồng claim, và 36 về Server-Sent Events. Chúng chứa phần logic riêng của dự án, thứ không tra được ở tài liệu chính thức của bất kỳ công nghệ nào.

## 0C.8 Tự kiểm tra

1. Kế hoạch 12 tuần giả định bạn có bao nhiêu giờ mỗi tuần, chia ra thế nào?
2. Vì sao sách khuyên không nén xuống dưới 6 tuần kể cả khi bạn rảnh cả ngày?
3. Mốc cuối tuần 3 là gì? Nói cụ thể thứ phải hiện trên màn hình.
4. Mốc cuối tuần 7 là gì, và vì sao sách gọi nó là mốc quan trọng nhất?
5. Hai tuần nào đáng dồn sức nhất, và vì sao?
6. Hai tuần nào dễ bị coi thường, và hậu quả của việc coi thường mỗi tuần là gì?
7. Ba câu hỏi kiểm tra cuối tuần là gì?
8. Ba cách xử lý khi tụt kế hoạch là gì? Cách nào dùng khi bạn có hạn chót thật?
9. Nếu phải cắt phạm vi, năm thứ được cắt trước là gì, và ba thứ không được cắt là gì?
10. Bản MVP hai ngày có bốn tính năng nào, và nó mượn ba khoản nợ nào?

## 0C.9 Prompt cho chương này

```text
# ROLE
Bạn là một quản lý dự án phần mềm. Bạn lập lịch dựa trên số giờ có thật, không dựa trên
mong muốn, và bạn luôn nói ra giả định của mình trước khi đưa con số.

# CONTEXT
Tôi là học sinh lớp 12, chưa từng lập trình. Tôi sẽ dựng một web application tên LostLink
School trong 12 tuần, theo một cuốn sách 52 chương chia thành 7 phần.
Lịch chuẩn của sách giả định 12 giờ mỗi tuần: 2 giờ mỗi ngày từ thứ Hai đến thứ Sáu, cộng
2 buổi 3 giờ cuối tuần.
Thực tế của tôi: <viết ra đây số giờ thật của bạn từng ngày trong tuần, kể cả ngày bằng 0>.
Tôi có một hạn chót cứng: <ghi ngày, hoặc ghi "không có">.

# GOAL
Chuyển lịch chuẩn 12 tuần thành lịch riêng cho tôi, dựa trên số giờ thật ở trên. Kết quả
cuối cùng là một bảng ghi rõ tuần nào tôi làm chương nào, và mốc kiểm tra cuối mỗi tuần.

# CONSTRAINTS
- Không đổi thứ tự các chương. Thứ tự trong sách là thứ tự phụ thuộc, đảo là hỏng.
- Nếu tổng số giờ của tôi không đủ cho 12 tuần, hãy nói thẳng con số tuần thật sự cần,
  đừng nén cho vừa.
- Không giả định tôi sẽ học nhanh dần lên theo thời gian.
- Tiếng Việt.

# RULES
1. Nêu giả định của bạn ở 3 dòng đầu tiên, trước bảng.
2. Bảng có 4 cột: tuần / chương / số giờ ước tính / mốc kiểm tra cuối tuần.
3. Mốc kiểm tra phải là thứ nhìn thấy được trên màn hình, không phải "hiểu được X".
4. Nếu một tuần của tôi có ít hơn 6 giờ, hãy tách nội dung tuần đó ra làm hai tuần.
5. Ở cuối, ghi đúng 3 dòng: rủi ro lớn nhất của lịch này, dấu hiệu sớm nhất cho thấy tôi
   đang tụt, và việc nên cắt đầu tiên nếu phải cắt.

# OUTPUT
Trả về: 3 dòng giả định, một bảng 4 cột, rồi 3 dòng cảnh báo. Không kèm lời dẫn, không
kèm lời động viên.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tổng số giờ trong cột 3 khớp với số giờ thật tôi khai trong CONTEXT
- [ ] Thứ tự chương không bị đảo
- [ ] Mọi mốc ở cột 4 đều là thứ nhìn thấy được, không có mốc nào bắt đầu bằng "hiểu"
- [ ] Tôi đã nói thẳng nếu số tuần cần nhiều hơn 12
```

**Vì sao prompt này viết như vậy.** Ràng buộc "nếu không đủ giờ thì nói thẳng, đừng nén cho vừa" chặn đúng cái phản xạ nguy hiểm nhất của mô hình ngôn ngữ: nó có xu hướng chiều theo con số bạn đưa ra. Bạn nói 12 tuần thì nó sẽ dựng ra một lịch 12 tuần, kể cả khi số giờ bạn khai chỉ đủ cho 20 tuần, và bạn tin vào lịch đó rồi thất bại theo lịch. Quy tắc số 3 — mốc phải nhìn thấy được — chuyển kế hoạch từ thứ tự đánh giá cảm tính sang thứ kiểm tra được, và đó cũng chính là nguyên tắc của cả chương này. Quy tắc số 4 tự động xử lý những tuần bạn bận. Và câu "không kèm lời động viên" trong `OUTPUT` không phải để tỏ ra lạnh lùng: một bản kế hoạch kèm lời cổ vũ đọc dễ chịu hơn nhưng làm mờ đúng cái phần bạn cần nhìn rõ, là chỗ nó không khả thi.

```text
# ROLE
Bạn là một kỹ sư đang review phạm vi dự án. Bạn giỏi nhất ở việc chỉ ra thứ nào cắt được
mà hệ thống vẫn còn ý nghĩa, và thứ nào cắt là hỏng cả hệ thống.

# CONTEXT
Dự án: LostLink School, web app cho trường THPT, giúp học sinh báo mất đồ và báo nhặt được
đồ, hệ thống tự ghép nối.
15 nhóm tính năng đã lên kế hoạch: landing page có số liệu thật; đăng nhập Google và
email/password với 4 role; báo mất đồ; báo nhặt được; matching engine chấm điểm 6 thành
phần; feed có tìm kiếm và filter; trang chi tiết item; luồng claim có câu hỏi xác minh và
mã bàn giao; QR theo vị trí; thông báo realtime SSE và email; bản đồ trường SVG; thống kê
và xuất CSV; bảng vàng và huy hiệu; khu admin; i18n và dark mode và PWA và accessibility.
Tôi đang ở tuần 9 trên 12 và mới xong tới nhóm thứ 8.

# GOAL
Cho tôi một thứ tự cắt: nhóm nào bỏ trước, nhóm nào bỏ sau, nhóm nào không được bỏ.
Kết quả cuối cùng là tôi biết cắt tới đâu thì dừng.

# CONSTRAINTS
- Không đề xuất "làm nhanh hơn" hay "học hiệu quả hơn". Chỉ xét cắt hay giữ.
- Không đề xuất thêm công cụ, thư viện hay dịch vụ nào.
- Với mỗi nhóm bị đề xuất cắt, phải nêu cái mất đi là gì, bằng một câu.
- Tiếng Việt.

# RULES
1. Chia 15 nhóm thành đúng 3 tầng: CẮT ĐƯỢC NGAY, CẮT NẾU BUỘC PHẢI, KHÔNG ĐƯỢC CẮT.
2. Trong tầng CẮT ĐƯỢC NGAY, sắp theo thứ tự cắt trước cắt sau.
3. Với tầng KHÔNG ĐƯỢC CẮT, nêu lý do bằng một câu bắt đầu bằng "Nếu bỏ, hệ thống sẽ...".
4. Tổng số nhóm ở ba tầng phải đúng bằng 15.

# OUTPUT
Ba danh sách có tiêu đề đúng như ba tên tầng ở RULES. Không kèm lời dẫn. Cuối cùng thêm
một dòng: số tuần ước tính tiết kiệm được nếu cắt hết tầng một.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đếm lại: ba tầng cộng lại đúng 15 nhóm, không trùng, không sót
- [ ] Mỗi nhóm bị cắt đều có một câu nêu cái mất đi
- [ ] Tầng KHÔNG ĐƯỢC CẮT có ít nhất 3 nhóm và nhiều nhất 5 nhóm
- [ ] Tôi không đề xuất công cụ hay thư viện nào
```

**Vì sao prompt này viết như vậy.** Việc liệt kê đủ 15 nhóm tính năng trong `CONTEXT` thay vì viết "các tính năng của dự án" là chỗ quyết định chất lượng câu trả lời — mô hình không đọc được dự án của bạn, nên mọi thứ bạn không viết ra, nó sẽ bịa. Ràng buộc "không đề xuất làm nhanh hơn" chặn kiểu trả lời né tránh: khi bị hỏi về cắt phạm vi, mô hình rất hay chuyển hướng sang những lời khuyên chung về năng suất, và bạn kết thúc phiên làm việc mà không có quyết định nào. Quy tắc số 4 và gạch đầu dòng đầu tiên trong `EVALUATION` cùng phục vụ một việc: bắt mô hình đếm lại, vì phân loại 15 mục vào ba nhóm là đúng loại việc mà mô hình hay làm rơi mất một hai mục. Và giới hạn "nhiều nhất 5 nhóm" cho tầng không được cắt là cách ép mô hình phải chọn thật, thay vì tuyên bố mọi thứ đều thiết yếu.

## 0C.10 Nếu bị kẹt

**"Tôi không biết mình có bao nhiêu giờ một tuần."** Đừng ước lượng, hãy đo. Trong bảy ngày tới, mỗi tối ghi lại một con số: hôm nay tôi thật sự ngồi vào bàn học được bao nhiêu phút cho việc gì đó không bắt buộc. Cuối tuần cộng lại. Con số đo được thường bằng khoảng một nửa con số ước lượng, và lập lịch trên con số thật là khác biệt giữa một kế hoạch và một mong muốn.

**"Tôi đang ở tuần 6 mà mốc tuần 4 vẫn chưa chạm được."** Dừng tiến độ ngay, đừng đọc tiếp. Quay lại làm cho xong mốc tuần 4, vì tuần 6 xây trực tiếp lên nó và bạn sẽ không hiểu gì. Đây là ca dùng cách ba ở mục 0C.5. Việc bạn đã đọc chương 17 tới 20 không mất đi đâu cả; lần đọc lại sẽ nhanh hơn nhiều.

**"Tôi chạm được mốc nhưng chỉ vì chép code từ sách, tôi không hiểu."** Bình thường ở bốn tuần đầu, đáng lo từ tuần 5 trở đi. Cách chữa rẻ nhất: sau khi chép xong và chạy được, đóng sách lại và gõ lại từ đầu vào một file mới, không nhìn. Bạn sẽ kẹt ở đâu đó, và đúng chỗ kẹt là chỗ bạn chưa hiểu. Mở sách ra đọc riêng đoạn đó. Kỹ thuật này chậm nhưng nó là kỹ thuật duy nhất tôi biết mà luôn có tác dụng.

**"Tôi đã cắt hết những thứ cắt được mà vẫn không kịp."** Vậy thì hạn chót của bạn không thực tế, và bạn có hai lựa chọn thật: dời hạn chót, hoặc nộp một bản chạy được nhưng hẹp. Lựa chọn thứ hai gần như luôn tốt hơn lựa chọn thứ ba là nộp một bản đầy đủ tính năng nhưng lỗi. Một hệ thống làm được bốn việc và làm đúng cả bốn thì thuyết phục hơn một hệ thống hứa mười lăm việc và vỡ ở việc thứ hai khi người chấm bấm thử.

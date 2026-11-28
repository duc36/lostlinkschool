# Chương 0A — Lời nói đầu: cuốn sách này hứa gì

> **Sau chương này bạn làm được gì**
> - Nói được trong ba câu cuốn sách này dẫn bạn tới đâu, và không dẫn bạn tới đâu
> - Giải thích được vì sao xây một hệ thống thật lại giữ kiến thức lâu hơn học từng bài rời rạc
> - Mô tả được LostLink School là gì, phục vụ ai, và giải quyết vấn đề nào của một trường học
> - Phân biệt được hai cách dùng AI để viết code: một cách làm bạn giỏi lên, một cách làm bạn tưởng mình giỏi lên
> - Tự trả lời được câu hỏi "tôi có nên đọc cuốn này không" trước khi bỏ ra 12 tuần
>
> **Bạn cần có trước:** không cần gì. Đây là trang đầu tiên.   **Thời gian ước lượng:** 20 phút

Trong phòng bảo vệ của gần như mọi trường cấp ba ở Việt Nam có một cái thùng carton. Trên thùng dán một tờ giấy A4 viết tay: "ĐỒ THẤT LẠC". Bên trong là mười tám cái ô, bốn cái áo khoác đồng phục không tên, một hộp bút, hai cái chìa khoá xe, và một chiếc máy tính Casio có dán sticker hình mèo. Cạnh thùng là một cuốn sổ kẻ ngang, cột ngày, cột "đồ gì", cột "ai nhặt", cột "đã trả chưa". Chữ trong sổ thuộc về bốn người khác nhau, vì trong ba năm qua trường đã thay bốn bác bảo vệ.

Chiếc máy tính Casio ấy nằm trong thùng đã hai mươi ngày. Chủ của nó, một bạn lớp 11, đã đi hỏi ba nơi: lớp cũ, phòng y tế, và nhóm chat của lớp. Bạn ấy không hỏi phòng bảo vệ, vì bạn ấy không biết ở đó có cái thùng. Người nhặt được cũng đã làm đúng mọi thứ trong khả năng: nhặt lên, mang xuống, ghi vào sổ. Hai người này ở cách nhau bốn mươi mét, cùng một ngôi trường, cùng một buổi sáng. Thứ duy nhất thiếu là một cách để hai dòng thông tin ấy gặp nhau.

Cuốn sách này dạy bạn xây cái thứ còn thiếu đó. Không phải bằng cách đọc về nó, mà bằng cách gõ từng dòng code, chạy nó trên máy của bạn, rồi đưa nó lên Internet ở một địa chỉ mà bạn cùng lớp mở được bằng điện thoại. Hệ thống đó tên là **LostLink School**.

## 0A.1 Cuốn sách hứa gì, và không hứa gì

Sau 52 chương, nếu bạn gõ hết, bạn sẽ có ba thứ.

Thứ nhất là một hệ thống chạy thật. Không phải một bản demo có ba nút bấm. Một web application có đăng nhập bằng Google, có database thật, có mã QR dán ở từng vị trí trong trường, có thuật toán tự ghép nối tin báo mất với tin báo nhặt, có quy trình xác minh chủ sở hữu, có thông báo đẩy về theo thời gian thực, có bản đồ trường, có trang thống kê, và có khu quản trị cho giáo viên. Địa chỉ của nó sẽ có dạng `lostlink-school.vercel.app`, và bạn gửi được cho thầy cô.

Thứ hai là nền tảng để đọc hiểu code của người khác. Bạn sẽ biết HTML, CSS, JavaScript, TypeScript, React, Next.js, SQL và Prisma — không phải ở mức thuộc lòng syntax, mà ở mức nhìn một đoạn code lạ và đoán được nó đang cố làm gì. Khoảng cách giữa hai mức đó lớn hơn nhiều người tưởng.

Thứ ba, và đây là thứ ít sách nào nói ra, là một cách làm việc với AI mà không bị AI làm cho lười nghĩ đi. Chúng ta sẽ quay lại chuyện này ở mục 0A.4, vì nó đáng một mục riêng.

Còn đây là những gì cuốn sách không hứa. Sách không biến bạn thành kỹ sư đi làm được sau 12 tuần — 12 tuần đủ để bạn dựng xong một hệ thống, không đủ để bạn dựng xong mười hệ thống khác nhau, mà năng lực nghề nghiệp đo bằng con số thứ hai. Sách không dạy bạn mọi thứ về từng công nghệ; mỗi công nghệ trong danh sách trên đều có sách riêng dày hơn cuốn này. Và sách không thay thế việc bạn tự vấp. Bạn sẽ gõ sai chính tả tên biến rồi mất bốn mươi phút để tìm ra, ít nhất một lần. Chuyện đó nằm trong kế hoạch.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng bạn muốn học nghề mộc. Có hai cách. Cách một: học lý thuyết về gỗ, về cưa, về đục, về sơn, mỗi thứ một buổi, trong sáu tháng, không đụng vào cái gì thật. Cách hai: đóng một cái ghế. Trong lúc đóng cái ghế đó, bạn buộc phải học về gỗ khi chọn gỗ, học về cưa khi cưa lệch, học về đục khi mộng không khít, và học về sơn khi lớp sơn đầu bị rộp. Cuốn sách này là cách hai. Cái ghế của chúng ta là một trang web giúp học sinh tìm lại đồ bị mất.

## 0A.2 Vì sao xây một hệ thống thật lại giữ được kiến thức lâu hơn

Có một kiểu bế tắc quen thuộc với người tự học lập trình đến mức nó có tên riêng trong cộng đồng: *tutorial hell*. Bạn xem xong một khoá học sáu tiếng về React, gật gù suốt, hiểu từng phút một. Rồi bạn mở một file trắng và không biết gõ dòng đầu tiên. Cảm giác lúc đó rất tệ, và thứ tệ hơn là bạn kết luận sai về nguyên nhân — bạn nghĩ mình chưa xem đủ, nên bạn đi tìm khoá học thứ hai.

Nguyên nhân thật nằm ở chỗ khác. Kiến thức rời rạc không có chỗ để bám. Khi bạn học `useState` — một cách để một mảnh giao diện nhớ được giá trị nào đó giữa các lần vẽ lại — trong một ví dụ đếm số lần bấm nút, bộ não bạn ghi nhận nó như một sự kiện: "có một hàm tên useState". Khi bạn học chính `useState` đó vì form báo mất đồ của bạn cần nhớ rằng người dùng đang ở bước 2 trong 4 bước và đã chọn danh mục "Đồ điện tử", bộ não ghi nhận nó như một lời giải cho một vấn đề bạn thật sự đang có. Hai cách ghi nhận này khác nhau về độ bền, và khoảng cách không nhỏ.

Có một lý do thứ hai, thực dụng hơn. Một hệ thống thật ép bạn học những thứ mà không khoá học nào ép được, vì chúng chỉ xuất hiện khi các mảnh phải ghép vào nhau. Một bài học về form không bao giờ dạy bạn xử lý chuyện người dùng bấm nút gửi hai lần trong nửa giây. Một bài học về database không dạy bạn phải làm gì khi ảnh upload lên nặng 12 megabyte trong khi giới hạn là 4. Một bài học về đăng nhập không nhắc rằng học sinh sẽ đăng nhập bằng Google, trên điện thoại, ở chế độ ẩn danh, với mạng 3G chập chờn. Những chỗ ghép là nơi nghề nghiệp thật sự nằm.

Lý do thứ ba mang tính con người. Một cái ghế đóng xong thì đứng được, và bạn nhìn thấy nó. Một hệ thống chạy được thì bạn gửi link cho bạn cùng lớp, và bạn ấy tìm lại được cái ô. Động lực từ chuyện đó bền hơn động lực từ việc hoàn thành 100% một khoá học, và trong 12 tuần thì độ bền của động lực là biến số quyết định.

Đổi lại, cách học này có cái giá của nó, và nói ra thì công bằng hơn.

> **ĐÁNH ĐỔI.** Học bằng cách xây một hệ thống nghĩa là bạn học mọi thứ theo thứ tự mà dự án cần, không theo thứ tự mà giáo trình muốn. Có những chương bạn sẽ dùng một thứ trước khi hiểu hết nó — ở chương 8 bạn viết React component trước khi nắm hết cơ chế render. Sách sẽ nói rõ mỗi lần như vậy và hẹn trả nợ ở chương nào. Nếu bạn thuộc kiểu người không chịu nổi chuyện dùng một thứ mình chưa hiểu tận gốc, cách học này sẽ làm bạn khó chịu, và một cuốn giáo trình tuần tự sẽ hợp với bạn hơn.

## 0A.3 LostLink School là gì

LostLink School là một hệ thống web kết hợp mã QR, dùng trong trường THCS và THPT, để nối hai phía của cùng một sự việc: một bên vừa mất đồ, một bên vừa nhặt được đồ. Slogan của nó — *"Nhặt được không còn là chuyện may mắn, trả lại trở thành điều dễ dàng"* — mô tả đúng thứ nó thay đổi. Trước đó, chuyện đồ về đúng chủ phụ thuộc vào việc hai người tình cờ hỏi đúng chỗ đúng lúc. Sau đó, chuyện ấy phụ thuộc vào một thuật toán chạy lại mỗi lần có tin mới.

Hệ thống có năm phần việc chính, và bạn sẽ xây chúng theo đúng thứ tự này.

Phần thứ nhất là **hai luồng nhập tin**. Người mất đồ điền một form nhiều bước: đồ gì, màu gì, mất ở đâu trên bản đồ trường, khoảng thời gian nào, có đặc điểm riêng gì. Người nhặt được điền một form tương tự, cộng thêm một thứ quan trọng: hiện đồ đang ở đâu — người nhặt giữ, đã nộp văn phòng, hay đã trả rồi.

Phần thứ hai là **matching engine** — bộ máy tự ghép nối. Đây là trái tim của hệ thống và cũng là phần thú vị nhất về mặt kỹ thuật. Nó lấy từng tin báo mất, so với từng tin báo nhặt, rồi chấm một điểm số gồm sáu thành phần: danh mục có khớp không, màu có gần nhau không, mô tả có từ khoá chung nào không, vị trí cách nhau bao xa, thời gian có chồng lấn không, và một vài tín hiệu phụ. Riêng phần so mô tả phải xử lý được tiếng Việt: "ba lô", "balo", "BALÔ" và "ba-lô" phải được coi là một, còn "áo khoác đen" và "áo khoát đen" cũng vậy. Chương 23 và 24 dành trọn cho phần này.

Phần thứ ba là **luồng claim** — quy trình nhận lại đồ. Không thể để ai bấm vào cũng nhận được đồ, nên hệ thống hỏi người nhận vài câu xác minh mà chỉ chủ thật trả lời được, rồi chuyển cho giám thị duyệt, rồi sinh một mã bàn giao sáu số để hai bên đối chiếu lúc trao tay.

Phần thứ tư là **mã QR theo vị trí**. Mỗi vị trí trong trường — cổng chính, sân bóng, thư viện, phòng 11A3, nhà xe — có một mã QR riêng, in ra dán lên tường. Ai nhặt được đồ ở đó chỉ cần quét mã bằng camera điện thoại, và form báo nhặt tự điền sẵn ô vị trí. Bớt được một bước, và bước bị bớt thường đúng là bước khiến người ta bỏ cuộc.

Phần thứ năm là **phần dành cho nhà trường**: thông báo theo thời gian thực, bản đồ trường có đánh dấu điểm hay mất đồ, trang thống kê xuất được ra file CSV để báo cáo, bảng vàng ghi nhận những bạn trả lại đồ nhiều nhất, và khu quản trị cho giáo viên duyệt tin.

> **TỪ HỆ THỐNG THẬT.** Toàn bộ cấu trúc thư mục của dự án đã được chốt trước trong `_meta/PROJECT_BRIEF.md`, mục 3. Matching engine sẽ nằm ở `app/src/server/matching/`, phần chuẩn hoá tiếng Việt ở `app/src/lib/text-vi.ts`, và mô hình dữ liệu ở `app/prisma/schema.prisma` với 18 model. Mỗi khi sách nhắc tới một file, đường dẫn đó là đường dẫn thật trong repository, không phải một cái tên minh hoạ.

## 0A.4 Nói thẳng về chuyện dùng AI để viết code

Bạn đang học lập trình vào một thời điểm kỳ lạ. Một mô hình ngôn ngữ viết ra được toàn bộ form báo mất đồ trong bốn mươi giây, và bản nó viết tốt hơn bản đầu tiên bạn tự viết. Câu hỏi "có nên dùng không" đã cũ; câu trả lời là có, và mọi kỹ sư đang đi làm đều dùng. Câu hỏi còn giá trị là câu khác: **dùng thế nào thì bạn giỏi lên, và dùng thế nào thì bạn chỉ tưởng là mình giỏi lên.**

Ranh giới nằm ở một chỗ rất cụ thể, và nó không nằm ở chỗ bạn có gõ tay hay không.

Bạn đang học, khi bạn viết được cái prompt. Muốn viết một prompt đủ tốt để nhận về đoạn code dùng được, bạn phải nói ra được: dự án đang dùng version nào, dữ liệu vào có hình dạng ra sao, kết quả trả về phải khớp với cái gì đã có, được phép sửa file nào và không được đụng vào file nào. Ai nói ra được từng ấy thứ thì đã hiểu bài toán rồi. Cái prompt chỉ là bằng chứng.

Bạn đang học, khi bạn đọc được code trả về và chỉ ra được một chỗ sai. Mô hình sẽ trả về code sai — không phải thỉnh thoảng, mà thường xuyên, và cái sai của nó nguy hiểm ở chỗ trông rất tự tin và rất đúng syntax. Nó sẽ gọi một hàm không tồn tại trong version bạn đang dùng. Nó sẽ quên kiểm tra quyền của người gọi. Nó sẽ viết một query chạy tốt với 20 dòng dữ liệu và chậm tới mức không dùng được với 20.000 dòng. Người phát hiện ra là bạn, hoặc không ai cả.

Bạn đang tự lừa mình, khi bạn dán code vào project mà không đọc. Cụ thể hơn — và đây là phép thử tôi muốn bạn giữ suốt cuốn sách:

> **DỪNG LẠI VÀ THỬ.** Phép thử ba câu hỏi. Mỗi lần bạn định dán một đoạn code do AI viết vào dự án, dừng lại và tự trả lời ba câu, thành lời, không được trả lời trong đầu: (1) Đoạn này nhận vào cái gì và trả về cái gì? (2) Nếu tôi xoá dòng thứ ba, chỗ nào hỏng? (3) Nếu dữ liệu vào rỗng hoặc `null`, đoạn này chạy ra sao? Trả lời được cả ba thì dán. Không trả lời được câu nào thì hỏi lại AI *chính câu đó* trước khi dán. Mất thêm hai phút, và hai phút này là toàn bộ khác biệt giữa hai cách học.

Có một dấu hiệu cảnh báo dễ nhận ra. Nếu dự án của bạn đang chạy, rồi một hôm nó hỏng, và bạn không có ý tưởng nào về chỗ cần mở ra xem — thì phần code bạn đang sở hữu không phải của bạn. Bạn đang thuê nó. Lúc đó cách chữa không phải là hỏi AI thêm, mà là quay lại đọc từng file cho tới khi bạn vẽ lại được đường đi của dữ liệu, từ lúc người dùng bấm nút tới lúc dòng dữ liệu được ghi xuống.

Vì lý do đó, mỗi chương trong sách này kết thúc bằng một mục tên **"Prompt cho chương này"**, chứa ít nhất hai prompt viết đầy đủ theo bảy phần, kèm một đoạn giải thích vì sao từng phần lại có mặt. Bạn không cần dùng chúng nếu bạn muốn tự gõ hết. Nhưng nếu bạn dùng AI — và bạn sẽ dùng — thì hãy dùng bản đã được viết cẩn thận, và hãy đọc phần giải thích. Bốn chương cuối sách, Phần 7, quay lại chủ đề này một cách bài bản.

## 0A.5 Cuốn sách này viết cho ai

Nhân vật chính của cuốn sách tên Đức, 18 tuổi, chưa từng viết một dòng code nào. Đức có một chiếc laptop chạy Windows 11, có Internet, và không có ai ngồi cạnh để hỏi. Mọi câu trong sách được viết với giả định đó: khi sách bảo gõ một lệnh, sách nói rõ gõ ở cửa sổ nào, đang đứng ở thư mục nào, và màn hình sẽ hiện ra cái gì nếu đúng.

Nếu bạn đã biết lập trình, Phần 1 sẽ hơi chậm với bạn — hãy đọc lướt mục lục từng chương, gõ phần bài tập, rồi nhảy sang Phần 2. Nếu bạn là giáo viên đang tìm một dự án cho câu lạc bộ tin học hoặc một hồ sơ dự thi khoa học kỹ thuật, phụ lục E viết riêng cho việc đó.

Còn nếu bạn giống Đức, hãy lật sang chương tiếp theo và đọc hết nó trước khi cài bất cứ thứ gì. Chương đó dạy bạn cách đọc chính cuốn sách này, và nó tiết kiệm cho bạn nhiều giờ hơn bất kỳ chương nào khác.

## 0A.6 Tự kiểm tra

Trả lời thành lời, không phải trong đầu. Chỗ nào ấp úng thì đọc lại mục tương ứng.

1. Cuốn sách này hứa cho bạn ba thứ. Kể ra cả ba, và nói thứ nào bạn cho là khó đạt nhất với bản thân.
2. *Tutorial hell* là gì, và theo mục 0A.2 thì nguyên nhân thật của nó nằm ở đâu?
3. LostLink School có năm phần việc chính. Kể tên ít nhất bốn phần, và nói phần nào bạn thấy khó nhất về mặt kỹ thuật.
4. Matching engine chấm điểm dựa trên sáu thành phần. Kể ra ít nhất ba thành phần.
5. Phép thử ba câu hỏi trước khi dán code do AI viết gồm những câu nào?
6. Nêu một dấu hiệu cho thấy bạn đang "thuê" code chứ không sở hữu nó.
7. Cuốn sách nói rõ nó *không* hứa gì? Kể ra ít nhất hai điều.

## 0A.7 Prompt cho chương này

Chương này chưa có code, nên hai prompt dưới đây phục vụ việc chuẩn bị đầu óc chứ không phải việc gõ. Đọc kỹ cấu trúc bảy phần, vì mọi prompt trong 51 chương còn lại đều theo đúng khuôn này.

```text
# ROLE
Bạn là một kỹ sư phần mềm có 10 năm kinh nghiệm, đang kèm một học sinh lớp 12 chưa từng
lập trình. Bạn giải thích bằng tiếng Việt, giữ nguyên thuật ngữ tiếng Anh, và không bao giờ
giả định người học đã biết một khái niệm mà bạn chưa nói ra.

# CONTEXT
Người học sắp bắt đầu một dự án 12 tuần: xây một web application tên LostLink School, giúp
học sinh báo mất đồ và báo nhặt được đồ, hệ thống tự ghép nối hai bên.
Stack đã chốt: Next.js 16 (App Router), React 19, TypeScript 5.9 (strict), Tailwind CSS 4,
Prisma 7, PostgreSQL 17, Auth.js v5, Zod 4, Vitest 4, deploy lên Vercel + Neon.
Người học chạy Windows 11, chưa cài bất cứ công cụ lập trình nào.

# GOAL
Viết cho tôi một bản mô tả 400-600 từ trả lời đúng một câu hỏi: trong stack trên, mỗi công
nghệ giải quyết vấn đề gì mà nếu thiếu nó thì tôi phải tự làm bằng tay. Kết quả cuối cùng là
một văn bản tôi đọc xong thì biết vì sao danh sách này có 10 mục chứ không phải 3 mục.

# CONSTRAINTS
- Tiếng Việt. Thuật ngữ kỹ thuật giữ nguyên tiếng Anh, chú giải ngắn trong câu ở lần đầu.
- Không so sánh với công nghệ khác (không viết "Next.js tốt hơn Remix").
- Không dùng tính từ quảng cáo: nhanh chóng, tối ưu, hiện đại, mạnh mẽ.
- Mỗi công nghệ tối đa 3 câu.

# RULES
1. Với mỗi công nghệ, câu đầu nói nó thay tôi làm việc gì.
2. Câu thứ hai nói nếu không có nó thì tôi phải tự làm gì bằng tay.
3. Không nhắc tới công nghệ nào ngoài 10 mục trong CONTEXT.
4. Nếu bạn không chắc một version cụ thể có tính năng nào đó, hãy nói rõ là không chắc,
   thay vì đoán.

# OUTPUT
Trả về một danh sách 10 mục, mỗi mục bắt đầu bằng tên công nghệ in đậm. Không kèm lời dẫn
mở đầu, không kèm lời chúc ở cuối.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đủ 10 mục, đúng 10 công nghệ trong CONTEXT, không thừa không thiếu
- [ ] Mỗi mục không quá 3 câu
- [ ] Không có từ nào trong danh sách cấm ở CONSTRAINTS
- [ ] Mỗi mục đều trả lời được "nếu thiếu thì tôi phải tự làm gì"
```

**Vì sao prompt này viết như vậy.** Phần ROLE ghim trình độ người nghe, và đó là thứ quyết định độ khó của câu trả lời — bỏ ROLE đi, mô hình mặc định viết cho một kỹ sư đã biết nghề, và bạn nhận về một đoạn dày đặc từ chuyên môn không chú giải. Phần CONTEXT liệt kê version cụ thể, vì Next.js 16 và Next.js 13 khác nhau đủ nhiều để một câu trả lời chung chung trở thành sai; đây là lỗi số một khi hỏi AI về framework. Phần CONSTRAINTS cấm so sánh, vì nếu không cấm thì mô hình sẽ trượt sang kiểu bài "top 5 framework tốt nhất", một dạng nội dung có rất nhiều trên Internet nên mô hình rất dễ rơi vào. Phần RULES quy định cấu trúc từng mục, biến một câu hỏi mở thành một khuôn chấm điểm được. Và phần EVALUATION là chỗ cứu bạn nhiều nhất: nó bắt mô hình tự đếm lại trước khi trả lời, nên bạn ít khi nhận về 7 mục sau khi đã yêu cầu 10.

```text
# ROLE
Bạn là một mentor kỹ thuật khó tính. Nhiệm vụ của bạn không phải là khen, mà là tìm chỗ
người học chưa hiểu và hỏi cho tới khi lộ ra.

# CONTEXT
Tôi vừa đọc xong lời nói đầu của một cuốn sách dạy dựng web application từ số không.
Sách nói hai điều: xây một hệ thống thật giúp giữ kiến thức lâu hơn học từng bài rời rạc;
và có hai cách dùng AI để viết code, một cách làm mình giỏi lên, một cách làm mình tưởng
là giỏi lên. Tôi chưa từng lập trình. Tôi sẽ dành 12 tuần cho dự án này.

# GOAL
Kiểm tra xem tôi có thật sự hiểu hai luận điểm trên không, hay chỉ đang đồng ý theo quán
tính. Kết quả cuối cùng là tôi nhận ra ít nhất một chỗ mình đang hiểu mơ hồ.

# CONSTRAINTS
- Hỏi từng câu một, chờ tôi trả lời rồi mới hỏi câu tiếp theo.
- Không đưa đáp án trước khi tôi trả lời.
- Tối đa 6 câu hỏi cho cả phiên làm việc.
- Tiếng Việt.

# RULES
1. Câu 1 và 2 hỏi về luận điểm "học bằng dự án thật".
2. Câu 3 và 4 hỏi về ranh giới giữa dùng AI để học và dùng AI để né học.
3. Câu 5 và 6 là câu tình huống: đặt tôi vào một ca cụ thể và hỏi tôi sẽ làm gì.
4. Sau mỗi câu trả lời của tôi, chỉ ra đúng một chỗ yếu nhất trong câu trả lời đó, ngắn gọn.
5. Nếu tôi trả lời chung chung, hỏi lại "cụ thể là gì" thay vì chuyển sang câu tiếp theo.

# OUTPUT
Bắt đầu ngay bằng câu hỏi số 1. Không kèm lời dẫn. Sau câu hỏi thứ 6, tổng kết trong 5 dòng:
tôi nắm chắc chỗ nào, mơ hồ chỗ nào, và nên đọc lại mục nào.

# EVALUATION
Tự kiểm trước mỗi lượt trả lời:
- [ ] Tôi chỉ hỏi một câu trong lượt này
- [ ] Tôi chưa tiết lộ đáp án
- [ ] Nhận xét của tôi chỉ ra một chỗ yếu cụ thể, không phải lời khen chung
- [ ] Tôi chưa vượt quá 6 câu hỏi
```

**Vì sao prompt này viết như vậy.** Ràng buộc "hỏi từng câu một, chờ tôi trả lời" là phần quan trọng nhất và cũng là phần hay bị quên nhất. Không có nó, mô hình sẽ trả về cả sáu câu hỏi cùng lúc kèm sáu đáp án, và bài kiểm tra biến thành bài đọc. Quy tắc số 5 chặn đường thoát của bạn: người mới học rất hay trả lời bằng những câu đúng nhưng rỗng, và nếu mô hình không được lệnh truy tiếp thì nó sẽ gật đầu cho qua. Nhãn ROLE "khó tính" nghe có vẻ thừa nhưng có tác dụng đo được — mô hình mặc định thiên về khích lệ, và với một bài kiểm tra thì khích lệ là thứ làm hỏng phép đo.

## 0A.8 Nếu bị kẹt

Chương này không có gì để chạy, nên chỗ kẹt duy nhất là kẹt về quyết định. Ba tình huống thường gặp:

**"Tôi không chắc mình có đủ sức đi hết 12 tuần."** Không ai chắc, kể cả người viết cuốn này. Cách xử lý là đừng cam kết 12 tuần; hãy cam kết một tuần. Đọc hết Phần 0, làm xong chương 0D — cài đặt máy tính — rồi gõ hết Chương 1 và Chương 2. Nếu sau tuần đầu bạn vẫn còn muốn tiếp, xác suất bạn đi hết là rất cao. Nếu không, bạn đã mất một tuần và biết được một điều thật về bản thân; đó không phải là thua lỗ.

**"Tôi muốn làm dự án khác, không phải LostLink School."** Được, và nên. Nhưng hãy làm LostLink trước cho tới hết Phần 3, rồi mới rẽ. Lý do: ba phần đầu dạy bạn cách *quyết định*, và bạn cần một ví dụ đã được quyết định sẵn để nhìn thấy hình dạng của một quyết định tốt. Rẽ sớm quá thì bạn vừa phải học công nghệ vừa phải tự thiết kế, và hai việc đó cùng lúc là quá nhiều cho tuần thứ nhất.

**"Máy tôi yếu, liệu có chạy nổi không."** Cấu hình tối thiểu thực tế là 8GB RAM và 20GB trống trên ổ đĩa. Nếu máy bạn có 4GB RAM, phần Docker ở chương 0D và chương 18 sẽ nặng; chương 18 có ghi một đường vòng dùng database trên Neon thay cho database chạy trong Docker ở máy. Đọc tới đó rồi quyết định, đừng bỏ cuộc từ bây giờ.

Nếu bí ở một chỗ không nằm trong ba tình huống trên, hãy viết câu hỏi của bạn ra giấy theo đúng khuôn: *tôi đang cố làm gì, tôi đã thử gì, tôi thấy gì trên màn hình, và tôi mong thấy gì.* Bốn dòng đó là định dạng câu hỏi mà bất kỳ diễn đàn, thầy cô, hay mô hình AI nào cũng trả lời được tử tế. Câu hỏi "code em không chạy" thì không ai trả lời được.

# Chương 45 — Mua gì, tốn bao nhiêu

> **Sau chương này bạn làm được gì**
> - Dựng được bảng chi phí ba mức cho LostLink School và biết mức nào phù hợp với hoàn cảnh của mình
> - Với mỗi dịch vụ, nói được nó làm gì, gói free giới hạn ở đâu, và dấu hiệu nào cho biết bạn sắp chạm giới hạn đó
> - Mua một tên miền và trỏ DNS về Vercel, không cần ai làm hộ
> - Biết `.edu.vn` cần giấy tờ gì và ai trong trường ký được
> - Chọn được chỗ lưu ảnh và chỗ gửi email, dựa trên đánh đổi chứ không dựa trên quảng cáo
> - Nhận ra bốn thứ trông free mà không free, trước khi chúng thành hoá đơn
>
> **Bạn cần có trước:** Chương 44 (hệ thống đã chạy được trên máy), một tài khoản GitHub, một thẻ ngân hàng có thể thanh toán quốc tế nếu bạn định lên mức trả tiền.  **Thời gian ước lượng:** 90 phút

Có một cuộc đối thoại xảy ra ở mọi trường, và nó thường diễn ra ở hành lang, khoảng ba phút sau khi bạn demo xong.

"Em làm cái này hay đấy. Thế một năm tốn bao nhiêu?"

Nếu bạn trả lời "dạ chắc cũng không nhiều đâu ạ", cuộc trò chuyện kết thúc ở đó và dự án không đi tiếp. Người vừa hỏi không phải đang thử thách bạn; họ đang cố hình dung xem có phải xin duyệt kinh phí không, và nếu có thì xin ai. Một câu trả lời mơ hồ nghĩa là họ phải tự đi tìm hiểu, và không ai có thời gian làm việc đó thay bạn.

Câu trả lời tốt nghe như thế này: "Mức tối thiểu là không đồng, chạy được ngay, địa chỉ có đuôi vercel.app. Nếu trường muốn có tên miền riêng thì khoảng vài trăm nghìn một năm, em trả được. Còn nếu sau này dùng cho cả trường và cần sao lưu dữ liệu tự động thì tầm vài triệu một năm, lúc đó mới cần nhà trường."

Ba con số, ba mức, và mỗi mức gắn với một quyết định cụ thể. Chương này giúp bạn dựng ra ba con số ấy cho hoàn cảnh của mình.

> **Một lưu ý bắt buộc đọc trước.** Mọi con số trong chương này là **ước lượng tại thời điểm viết**, ghi dưới dạng khoảng chứ không phải giá chính xác. Giá dịch vụ đám mây thay đổi vài lần một năm, và các gói free bị thu hẹp thường xuyên hơn là được nới rộng. Trước khi đưa bất kỳ con số nào vào một tờ trình gửi nhà trường, hãy mở trang giá của chính nhà cung cấp và kiểm lại. Chương này dạy bạn **cách nghĩ** về chi phí và **chỗ nào cần nhìn**; nó không thay được việc tự kiểm.

## 45.1 Ba mức, nhìn từ trên xuống

Một hệ thống web cần đúng năm thứ để tồn tại, và mỗi thứ là một dòng trong bảng chi phí.

Thứ nhất là **hosting** — nơi code chạy. Với Next.js, đó là một máy chủ nhận request, chạy Server Component và Server Action, rồi trả HTML về.

Thứ hai là **database** — nơi dữ liệu nằm. Postgres, trong trường hợp này.

Thứ ba là **tên miền** — địa chỉ mà người dùng gõ vào. Không có nó, hệ thống vẫn chạy nhưng địa chỉ trông như một mã sản phẩm.

Thứ tư là **chỗ lưu ảnh**. Ảnh do học sinh chụp và tải lên phải nằm ở đâu đó, và chỗ đó không thể là ổ đĩa của máy chủ vì máy chủ trên nền tảng serverless không giữ file giữa các lần chạy.

Thứ năm là **đường gửi email**. Hệ thống gửi thông báo khi có gợi ý ghép nối, khi yêu cầu được duyệt. Gửi email từ code không đơn giản như gọi một hàm; bạn cần một dịch vụ đứng ra gửi hộ, nếu không thư sẽ rơi vào hộp spam.

Đây là ba mức, với năm dòng ấy:

| | Mức 0 đồng | Mức có tên miền | Mức trường trả tiền |
|---|---|---|---|
| Hosting | Vercel Hobby, 0đ | Vercel Hobby, 0đ | Vercel Pro, khoảng 20 USD/tháng/người |
| Database | Neon free, 0đ | Neon free, 0đ | Neon gói trả tiền, từ khoảng 19 USD/tháng |
| Tên miền | `ten-du-an.vercel.app`, 0đ | `.com` hoặc `.vn`, vài trăm nghìn tới hơn một triệu/năm | như cột giữa, hoặc `.edu.vn` |
| Lưu ảnh | Vercel Blob gói free | Vercel Blob gói free | Vercel Blob trả theo dung lượng, hoặc Cloudinary |
| Email | Console log, không gửi thật | SMTP của Gmail, 0đ nhưng có hạn mức | Dịch vụ gửi email chuyên dụng, có gói free rộng |
| **Tổng một năm** | **0đ** | **vài trăm nghìn tới ~1,5 triệu** | **vài triệu tới trên chục triệu** |

Ba điều cần nhớ khi đọc bảng này.

**Mức 0 đồng là mức thật sự dùng được.** Nó không phải bản dùng thử ba mươi ngày. Bạn deploy hôm nay, học sinh dùng ngày mai, và không có hoá đơn nào. Đây là lý do một dự án học sinh năm 2026 làm được thứ mà năm 2010 cần cả một phòng máy chủ.

**Mức giữa là mức mà một học sinh tự trả được.** Vài trăm nghìn một năm là tiền một học sinh cấp ba tự lo được, và quan trọng hơn, nó không cần ai duyệt gì cả. Đây thường là mức đúng cho giai đoạn thử nghiệm với một khối lớp.

**Mức ba chỉ nên chạm tới khi có lý do cụ thể.** Không phải "cho chắc" mà là "vì hệ thống đã chạm giới hạn X, và chạm giới hạn ấy gây hậu quả Y". Mục 45.7 sẽ nói rõ những giới hạn ấy nằm ở đâu.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung việc mở một quán cà phê nhỏ. Hosting là tiền thuê mặt bằng. Database là cái kho phía sau. Tên miền là tấm biển hiệu ngoài cửa. Chỗ lưu ảnh là cái tủ đựng đồ khách gửi. Email là điện thoại bàn để gọi cho khách. Điểm khác biệt với quán cà phê là ở đây có những nhà cung cấp cho bạn dùng miễn phí phần nhỏ của tất cả những thứ đó, vì họ tính rằng trong một nghìn người dùng miễn phí sẽ có vài người lớn lên thành khách trả tiền. Bạn hoàn toàn có quyền là một trong chín trăm chín mươi sáu người còn lại.

## 45.2 Vercel — nơi code chạy

**Vercel** là nền tảng hosting do chính nhóm làm ra Next.js vận hành. Chọn nó không phải vì nó là lựa chọn duy nhất mà vì nó là lựa chọn ít ma sát nhất: bạn nối tài khoản GitHub, chọn repository, và nó tự nhận ra đây là dự án Next.js, tự chạy `npm run build`, tự deploy. Không có file cấu hình nào phải viết.

**Gói Hobby giới hạn ở đâu.** Ba giới hạn đáng quan tâm, và một điều khoản quan trọng hơn cả ba.

Giới hạn thứ nhất là **băng thông**, tức tổng dung lượng dữ liệu gửi ra cho người dùng mỗi tháng. Gói Hobby cho một hạn mức tính bằng trăm gigabyte. Nghe thì lớn, và với LostLink School nó thật sự lớn: một lần mở trang danh sách tin, kể cả ảnh, tốn cỡ vài trăm kilobyte. Trường 1.500 học sinh, mỗi em mở mười lần một tháng, tổng cỡ vài gigabyte — cách xa hạn mức.

Giới hạn thứ hai là **thời gian chạy hàm**. Mỗi request chạy Server Component hay Server Action đều tính vào một quỹ thời gian tính bằng giờ-CPU mỗi tháng. Với hệ thống này, phần lớn request là truy vấn database rồi render HTML, tốn vài chục tới vài trăm mili giây. Chỗ tốn nhất là quét lại ghép nối cho toàn bộ tin — một thao tác admin chạy tay, và nếu chạy nó ba mươi lần một ngày bạn sẽ thấy con số nhích lên.

Giới hạn thứ ba là **số lần build**. Mỗi lần bạn push code lên GitHub, Vercel dựng lại bản mới. Gói Hobby giới hạn số lần dựng mỗi ngày. Con số ấy đủ rộng cho một người làm việc bình thường, và chỉ chạm tới nếu bạn push liên tục vài chục lần trong một buổi.

Còn điều khoản quan trọng hơn cả ba: **gói Hobby dành cho mục đích phi thương mại**. Một dự án học sinh dùng trong trường, không thu tiền của ai, nằm gọn trong phạm vi ấy. Nhưng nếu một ngày nào đó nhà trường muốn thu phí, hoặc muốn bán hệ thống cho trường khác, bạn phải chuyển sang gói trả tiền. Đây là điều nên đọc kỹ trước khi đưa hệ thống vào một hồ sơ có yếu tố thương mại.

**Khi nào cần lên Pro.** Bốn dấu hiệu, và chỉ bốn:

Bạn cần **nhiều người cùng quản lý dự án** trên Vercel. Gói Hobby chỉ cho một tài khoản. Khi bạn ra trường và bàn giao cho khoá sau, đây là giới hạn đầu tiên đụng phải — và Chương 47 sẽ bàn kỹ cách xử lý.

Bạn cần **log giữ lâu hơn**. Gói Hobby giữ log runtime trong một khoảng ngắn tính bằng giờ. Khi ai đó báo lỗi xảy ra hôm qua, log đã trôi mất. Với một hệ thống có người dùng thật, đây là giới hạn khó chịu nhất.

Bạn cần **password bảo vệ bản preview**. Mỗi pull request sinh ra một địa chỉ preview công khai; ai có link đều xem được. Với dữ liệu thật thì đó là vấn đề.

Hoặc bạn đã **chạm hạn mức băng thông hoặc thời gian chạy**. Vercel gửi email cảnh báo trước khi cắt, nên bạn có thời gian phản ứng.

> **ĐÁNH ĐỔI.** Vercel dễ đến mức bạn không cần biết gì về máy chủ, và đó vừa là điểm mạnh vừa là cái giá. Điểm mạnh: một học sinh lớp 12 đưa được một ứng dụng Next.js lên Internet trong mười lăm phút. Cái giá: hệ thống của bạn gắn chặt vào một nhà cung cấp. Nếu Vercel đổi giá hoặc đổi điều khoản, việc chuyển sang chỗ khác không phải chuyện copy file — Server Action, ISR, image optimization của Next.js đều chạy tốt nhất trên hạ tầng của họ. Có cách chạy Next.js trên một máy chủ tự thuê bằng Docker, và cách ấy cho bạn tự do hoàn toàn với cái giá là bạn phải tự lo HTTPS, tự lo cập nhật hệ điều hành, tự lo khi máy chủ chết lúc hai giờ sáng. Với một dự án học sinh, đánh đổi đúng là chọn sự dễ dàng — nhưng hãy chọn nó một cách có ý thức, không phải vì không biết còn lựa chọn nào khác.

## 45.3 Neon — nơi dữ liệu nằm

**Neon** là dịch vụ cung cấp Postgres chạy trên đám mây. Bạn không cài gì, không quản trị gì; bạn nhận về một chuỗi kết nối và dùng nó thay cho `localhost:5433` trong file `.env`.

Điểm khiến Neon hợp với dự án này là kiến trúc tách rời phần lưu trữ và phần tính toán. Khi không ai truy cập, phần tính toán tự ngủ và bạn không tốn gì; khi có request, nó thức dậy. Đây đúng là hình dạng tải của một hệ thống trong trường học: rất bận vào giờ ra chơi, gần như không ai dùng từ mười giờ tối tới sáu giờ sáng, và im lặng hoàn toàn trong ba tháng hè.

**Gói free giới hạn ở đâu.** Ba con số đáng nhớ.

**Dung lượng lưu trữ** tính bằng nửa gigabyte tới vài gigabyte tuỳ thời điểm. Với LostLink School, câu hỏi là dữ liệu chiếm bao nhiêu. Một tin báo mất gồm vài trường text ngắn, một mô tả vài trăm ký tự, và một mảng từ khoá — tổng cộng khoảng một tới hai kilobyte. Nghìn tin là một tới hai megabyte. Ảnh **không** nằm trong database mà nằm ở chỗ lưu ảnh, nên chúng không tính vào đây. Nói cách khác, một trường học phải chạy hệ thống này rất nhiều năm mới chạm nửa gigabyte.

**Thời gian tính toán** đo bằng giờ, và đây mới là giới hạn thật sự. Mỗi giây database thức và xử lý query đều tính vào quỹ này. Vì database tự ngủ khi không ai dùng, con số thực tế phụ thuộc vào việc có bao nhiêu request rải ra trong ngày chứ không phải tổng số request.

Và đây là chỗ có một cái bẫy đáng nói: **nếu bạn để một tab admin mở suốt ngày và trang đó tự làm mới mỗi mười giây, database không bao giờ được ngủ**. Nó thức 24 giờ mỗi ngày và đốt quỹ tính toán nhanh gấp nhiều lần dự tính. Cùng chuyện đó xảy ra nếu bạn dựng một cron job gọi vào hệ thống mỗi phút để "giữ cho nó ấm". Cách nghĩ đúng ở đây ngược với thói quen: bạn muốn database ngủ càng nhiều càng tốt.

**Số project** trên gói free thường giới hạn ở một hoặc vài. Điều này đáng lưu ý vì bạn sẽ muốn hai database: một cho production và một cho môi trường thử. Neon có tính năng branch cho database — tạo một nhánh dữ liệu như tạo một branch Git — và nó giải bài toán này gọn hơn là tạo hai project.

**Khi nào cần trả tiền.** Khi bạn cần **point-in-time restore với cửa sổ dài hơn**. Gói free cho phép khôi phục về một thời điểm trong quá khứ gần; gói trả tiền kéo cửa sổ ấy ra vài chục ngày. Với một hệ thống giữ dữ liệu của học sinh, đây là lý do chính đáng nhất để trả tiền, và Chương 47 sẽ dành hẳn một mục cho việc sao lưu và khôi phục.

> **TỪ HỆ THỐNG THẬT.** Kích thước database của LostLink School phụ thuộc chủ yếu vào hai cột được đánh index GIN trong `app/prisma/migrations/20260828080031_claims_composite_index/migration.sql`: `keywords` và `searchText`. Chính file migration ấy ghi rõ cái giá: *"mỗi index làm chậm thao tác ghi và tốn thêm dung lượng. Với hệ thống này, tỷ lệ đọc trên ghi vào khoảng vài trăm trên một, nên đánh đổi đó rõ ràng có lợi."* Khi ước lượng dung lượng, nhớ rằng index chiếm chỗ thêm ngoài dữ liệu gốc — với hai index GIN trên cùng một table, phần thêm ấy không nhỏ so với chính dữ liệu.

## 45.4 Tên miền: mua ở đâu, trỏ thế nào

Sau khi deploy, Vercel cấp cho bạn một địa chỉ dạng `lostlink-school-abc123.vercel.app`. Nó hoạt động đầy đủ, có HTTPS, và không tốn gì.

Nó cũng có ba vấn đề. Học sinh không nhớ được. Người lớn nhìn vào thấy nó tạm bợ. Và khi bạn in nó lên tờ giấy dán tường cạnh mã QR, dòng chữ ấy dài và xấu.

**Mua ở đâu.** Có hai nhóm nhà cung cấp, và sự khác biệt không nằm ở giá.

Nhóm quốc tế — Namecheap, Cloudflare Registrar, Porkbun và những cái tên tương tự — bán các đuôi như `.com`, `.org`, `.dev`, `.app`. Thanh toán bằng thẻ quốc tế. Giao diện quản lý DNS hiện đại, và việc trỏ tên miền về Vercel mất khoảng ba phút. Giá `.com` thường nằm trong khoảng vài trăm nghìn đồng một năm quy đổi, và điều cần chú ý là **giá năm đầu thường thấp hơn giá gia hạn** — nhiều nơi giảm mạnh năm đầu rồi tính giá đủ từ năm thứ hai.

Nhóm trong nước — các nhà đăng ký được Trung tâm Internet Việt Nam cấp phép — bán các đuôi `.vn`, `.com.vn`, `.edu.vn`. Thanh toán bằng chuyển khoản nội địa. Đuôi `.vn` đắt hơn `.com` đáng kể, thường gấp vài lần, và có thêm phí duy trì hằng năm tách khỏi phí đăng ký.

Với một dự án học sinh, `.com` hoặc `.org` là lựa chọn thực dụng nhất: rẻ, mua trong năm phút, không cần giấy tờ. Đuôi `.vn` đẹp hơn trên hồ sơ dự thi nhưng đắt hơn và rườm rà hơn.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** DNS là cuốn danh bạ của Internet. Máy tính không tìm nhau bằng tên mà bằng một dãy số, và cuốn danh bạ này làm đúng một việc: tra tên ra số. Khi bạn mua một tên miền, bạn được quyền ghi vào cuốn danh bạ ấy dòng của mình. Ba điều cần nhớ về nó. Cuốn danh bạ này được sao chép ra hàng triệu bản khắp thế giới, nên sửa một dòng thì các bản sao mất từ vài phút tới một ngày mới nhận được — đó là lý do phải chờ. Nhà nơi bạn mua tên miền không nhất thiết là nhà giữ cuốn danh bạ của bạn; bạn có thể mua một chỗ và nhờ chỗ khác giữ. Và nếu bạn quên gia hạn, dòng của bạn bị xoá khỏi danh bạ, không phải bị đánh dấu là hết hạn — người khác đăng ký lại được, và họ sẽ có toàn bộ địa chỉ mà bạn đã in lên tường trường.

**Trỏ DNS về Vercel.** Sau khi mua, bạn cần nói cho hệ thống tên miền toàn cầu biết rằng tên miền này trỏ về máy chủ của Vercel. Quy trình gồm ba bước, và Vercel hướng dẫn từng bước ngay trên giao diện.

Bước một: vào project trên Vercel, mục Settings, mục Domains, gõ tên miền bạn vừa mua, bấm Add.

Bước hai: Vercel hiện ra các bản ghi DNS cần tạo. Với tên miền gốc như `lostlink.com`, nó thường yêu cầu một bản ghi `A` trỏ về một địa chỉ IP cụ thể. Với subdomain như `www.lostlink.com`, nó yêu cầu một bản ghi `CNAME` trỏ về một tên miền của Vercel. Chép chính xác những giá trị Vercel hiện ra — đừng chép từ một hướng dẫn trên mạng, vì các giá trị này thay đổi theo thời gian.

Bước ba: vào trang quản lý DNS của nhà đăng ký, tạo đúng các bản ghi ấy, lưu.

Rồi chờ. Thay đổi DNS lan ra toàn cầu không tức thì; nó mất từ vài phút tới vài giờ, đôi khi tới một ngày. Trong lúc chờ, Vercel hiện trạng thái đang xác minh. Khi xong, nó tự cấp chứng chỉ HTTPS — bạn không phải làm gì cho phần đó.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn kiểm xem DNS đã lan tới máy bạn chưa, mở **PowerShell** ở bất kỳ thư mục nào và gõ `nslookup lostlink.com` với tên miền của bạn. Nếu nó trả về đúng địa chỉ IP mà Vercel yêu cầu, DNS đã xong ở phía bạn. Nếu nó báo không tìm thấy, hoặc trả về địa chỉ cũ, hãy chờ thêm. Một mẹo khi sốt ruột: `ipconfig /flushdns` xoá cache DNS trên máy bạn, đôi khi đủ để thấy thay đổi sớm hơn.

**`.edu.vn` cần giấy tờ gì.** Đây là câu hỏi hay được hỏi vì đuôi ấy trông rất thuyết phục trên một hồ sơ dự thi. Câu trả lời ngắn: bạn không tự đăng ký được.

Tên miền `.edu.vn` dành cho các cơ sở giáo dục, và nhà đăng ký sẽ yêu cầu hồ sơ chứng minh tư cách ấy. Bộ hồ sơ điển hình gồm bản khai đăng ký tên miền do đại diện đơn vị ký và đóng dấu, bản sao quyết định thành lập trường hoặc giấy tờ pháp lý tương đương, và thông tin người chịu trách nhiệm quản lý tên miền — thường là một cán bộ của trường, không phải học sinh.

Nghĩa là con đường duy nhất tới `.edu.vn` đi qua nhà trường: bạn trình bày, nhà trường đồng ý đứng tên, phòng hành chính chuẩn bị hồ sơ. Điều đó không xấu — ngược lại, một tên miền do trường đứng tên là dấu hiệu rõ nhất cho thấy dự án đã được nhà trường tiếp nhận, và nó giải quyết luôn câu hỏi "khi Đức ra trường thì tên miền thuộc về ai". Nhưng nó là việc của Giai đoạn 3 chứ không phải việc bạn làm trong tuần này. Chương 48 sẽ nói cụ thể cách trình bày với nhà trường.

## 45.5 Lưu ảnh: ba lựa chọn

Học sinh chụp ảnh món đồ nhặt được và tải lên. Ảnh ấy đi đâu?

Trên máy của bạn, câu trả lời là thư mục `public/uploads/`. Code đang làm đúng như vậy:

```ts
// lostlink-school/src/server/services/upload.ts
  const dir = path.join(process.cwd(), 'public', 'uploads')
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, filename), processed)
```

Cách này **không hoạt động trên Vercel**, và lý do đáng hiểu rõ vì nó là một đặc điểm nền tảng chứ không phải một hạn chế tuỳ tiện. Trên nền tảng serverless, mỗi request có thể được xử lý bởi một tiến trình khác nhau, và hệ thống file của tiến trình ấy là tạm thời — nó biến mất khi tiến trình kết thúc. Bạn ghi một file lúc mười giờ, tới mười giờ một phút file đó không còn ở đâu cả. Tệ hơn, nó có thể vẫn còn với một số người dùng và đã mất với những người khác, tuỳ request của họ rơi vào tiến trình nào.

Vì vậy code có hai đường, chọn theo biến môi trường:

```ts
// lostlink-school/src/server/services/upload.ts
  if (process.env.UPLOAD_DRIVER === 'blob') {
    const uploaded = await uploadToBlob(filename, processed, 'image/webp')
    return { ...uploaded, width, height, blurDataUrl }
  }
```

**Lựa chọn một: Vercel Blob.** Dịch vụ lưu file của chính Vercel. Ưu điểm lớn nhất là nó nằm cùng chỗ với mọi thứ khác: một tài khoản, một bảng điều khiển, một hoá đơn. Gói free cho một hạn mức dung lượng và băng thông đủ rộng cho quy mô một trường. Cách tính tiền khi vượt là theo gigabyte lưu trữ mỗi tháng cộng với gigabyte truyền đi.

Điều đáng nói là dự án này gọi Vercel Blob **không qua SDK**:

```ts
// lostlink-school/src/server/services/upload.ts
/**
 * Đẩy lên Vercel Blob bằng REST API thay vì SDK.
 *
 * Lý do không cài `@vercel/blob`: một dependency nữa chỉ để gọi đúng một
 * endpoint HTTP. Đoạn dưới đây làm đúng việc đó và đọc được từ đầu đến cuối.
 */
```

Quyết định ấy có một tác dụng phụ về chi phí mà lúc viết chưa ai nghĩ tới: vì code chỉ gọi một endpoint HTTP bằng `fetch`, việc đổi sang một dịch vụ lưu trữ khác — bất kỳ dịch vụ nào nói giao thức tương tự — là sửa một hàm chứ không phải gỡ một thư viện ra khỏi mười chỗ.

**Lựa chọn hai: Cloudinary.** Dịch vụ chuyên về ảnh, và nó làm nhiều hơn là lưu. Nó tự đổi kích thước, tự chọn định dạng phù hợp với trình duyệt, tự nén. Bạn tải lên một ảnh, rồi lấy về mười phiên bản khác nhau chỉ bằng cách đổi tham số trong URL. Gói free tính theo một đơn vị gộp cả dung lượng lẫn băng thông lẫn số lần biến đổi.

Với LostLink School, phần lớn giá trị ấy đã được làm ở nơi khác rồi: `src/server/services/upload.ts` dùng `sharp` để nén và đổi sang WebP ngay khi nhận file, còn `next/image` lo phần chọn kích thước phù hợp với màn hình. Nên Cloudinary sẽ trùng lặp với thứ đã có.

**Lựa chọn ba: tự host.** Thuê một máy chủ nhỏ, cài một máy chủ web, lưu file vào ổ đĩa. Rẻ nhất tính theo gigabyte, và bạn kiểm soát hoàn toàn. Cái giá là bạn phải tự lo mọi thứ: HTTPS, sao lưu, ổ đĩa đầy, và cái đêm máy chủ không phản hồi.

**Chọn cái nào.** Với dự án này, Vercel Blob là lựa chọn đúng, vì hai lý do độc lập nhau. Thứ nhất, phần xử lý ảnh đã làm xong ở server nên tính năng biến đổi của Cloudinary không thêm gì. Thứ hai, một dịch vụ ít hơn là một tài khoản ít hơn phải bàn giao cho khoá sau — và ở Chương 47 bạn sẽ thấy rằng số tài khoản phải bàn giao là một chi phí thật, chỉ không tính bằng tiền.

## 45.6 Email: bốn lựa chọn và một cảnh báo

Hệ thống gửi email khi có gợi ý ghép nối mới, khi yêu cầu nhận đồ được duyệt, khi món đồ đã được bàn giao. Cấu hình nằm ở năm biến trong `.env.example`:

```bash
# lostlink-school/.env.example — trích phần SMTP
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
SMTP_FROM="LostLink School <no-reply@lostlink.school>"
```

Và `README.md` ghi rõ hành vi khi để trống:

| Biến | Bắt buộc | Dùng để làm gì |
|---|---|---|
| `SMTP_*` | không | Gửi email. Bỏ trống thì email in ra console |

**Lựa chọn một: không gửi gì cả.** Để trống, email in ra log. Với giai đoạn thử nghiệm trong lớp, đây là lựa chọn hoàn toàn hợp lý — thông báo in-app qua SSE đã hoạt động, và học sinh ở trong trường thì mở web nhanh hơn mở email. Chi phí: 0.

**Lựa chọn hai: SMTP của Gmail.** Dùng một tài khoản Gmail và một App Password để gửi qua máy chủ SMTP của Google. Miễn phí, cấu hình trong mười phút.

Ba nhược điểm cần biết trước. Gmail có **hạn mức gửi mỗi ngày** khá thấp so với nhu cầu của một hệ thống — con số cụ thể khác nhau giữa tài khoản cá nhân và tài khoản Workspace, và Google không công bố ổn định. Thứ hai, địa chỉ người gửi sẽ là địa chỉ Gmail của bạn chứ không phải một địa chỉ của trường. Thứ ba, và đáng lo nhất, nếu Google cho rằng tài khoản đang gửi thư hàng loạt bất thường, họ khoá tài khoản — và đó là tài khoản cá nhân của bạn.

**Lựa chọn ba: dịch vụ gửi email chuyên dụng.** Resend, SendGrid, Mailgun, Amazon SES và những cái tên tương tự. Chúng tồn tại để làm đúng một việc: đưa email vào hộp thư đến chứ không phải hộp spam. Phần lớn có gói free tính theo số email mỗi tháng, và hạn mức ấy thường rộng hơn nhiều so với nhu cầu của một trường.

Chúng cũng giải quyết một vấn đề mà Gmail không giải quyết được: **xác thực tên miền**. Bạn thêm vài bản ghi DNS vào tên miền của mình, và từ đó thư gửi từ `no-reply@lostlink.com` được các nhà cung cấp email tin là thật sự đến từ bạn. Không có bước này, tỷ lệ thư rơi vào spam cao đến mức tính năng email gần như vô dụng.

**Lựa chọn bốn: email của trường.** Nếu trường đã có hệ thống email riêng, phòng công nghệ thông tin có thể cấp cho bạn một tài khoản để gửi. Đây là lựa chọn tốt nhất về mặt tin cậy — thư đến từ tên miền của trường thì không ai nghi ngờ — và tệ nhất về mặt thời gian, vì nó phụ thuộc vào một quy trình hành chính.

> **ĐÁNH ĐỔI.** Chọn dịch vụ email chuyên dụng đổi lấy tỷ lệ thư vào hộp thư đến cao hơn hẳn, và cái giá là một tài khoản nữa phải quản lý, một bộ bản ghi DNS nữa phải giữ đúng, và một chỗ nữa có thể hỏng vào lúc bạn không có mặt. Với một hệ thống mà thông báo in-app đã hoạt động qua SSE và người dùng đều ở trong cùng một toà nhà, email là kênh phụ chứ không phải kênh chính — nên đánh đổi hợp lý cho giai đoạn đầu là **không có email**. Chỉ thêm nó khi có một lý do cụ thể: học sinh không mở web trong ngày nghỉ, hoặc giám thị cần biết có yêu cầu mới mà không phải mở trang admin.

**Cảnh báo.** Đừng để bước email chặn việc đưa hệ thống vào dùng. Thứ tự đúng là: deploy trước với email tắt, để hệ thống chạy bằng thông báo in-app, rồi thêm email khi đã có tên miền riêng. Làm ngược lại — cố cấu hình email cho hoàn hảo trước khi deploy — là cách phổ biến để một dự án đứng yên ba tuần.

## 45.7 Ước lượng cho một trường 1.500 học sinh

Giờ ghép mọi thứ lại thành một con số cụ thể. Các giả định dưới đây cần được nói rõ, vì kết quả chỉ đúng khi giả định đúng.

**Giả định về quy mô.** Trường có 1.500 học sinh. Theo số liệu khảo sát của chính dự án — thứ bạn sẽ tự thu thập ở Chương 48 — mỗi học sinh mất khoảng vài món đồ mỗi năm học. Giả sử một phần tư số vụ được báo lên hệ thống, ta có khoảng 1.500 tới 2.000 tin mỗi năm, chia đều cho tin mất và tin nhặt được.

**Dung lượng database.** Mỗi tin khoảng một tới hai kilobyte kể cả từ khoá. Hai nghìn tin là khoảng bốn megabyte. Cộng thêm 1.500 user, vài nghìn dòng nhật ký thao tác, vài nghìn thông báo, và phần index GIN chiếm chỗ thêm — con số hợp lý là **vài chục megabyte một năm**. Gói free của Neon tính bằng trăm megabyte tới gigabyte, nên database không phải chỗ bạn cần lo trong nhiều năm.

**Dung lượng ảnh.** Đây mới là dòng lớn nhất. Mỗi tin có tối đa năm ảnh:

```ts
// lostlink-school/src/config/site.ts — trích khối rules
  /** Số ảnh tối đa cho một tin. */
  maxImagesPerItem: 5,
  /** Kích thước ảnh tối đa, byte. */
  maxImageBytes: 6 * 1024 * 1024,
```

Sáu megabyte là giới hạn cho file **tải lên**. File **lưu lại** nhỏ hơn nhiều, vì `sharp` nén và đổi sang WebP trước khi ghi. Một ảnh chụp món đồ sau khi xử lý thường nằm trong khoảng vài chục tới vài trăm kilobyte.

Giả sử trung bình hai ảnh mỗi tin, mỗi ảnh 150 kilobyte: hai nghìn tin cho khoảng **600 megabyte một năm**. Con số này nằm trong hoặc sát gói free của Vercel Blob, và nó tăng đều mỗi năm nếu không bao giờ xoá gì.

**Băng thông.** 1.500 học sinh, mỗi em mở hệ thống khoảng mười lần một tháng, mỗi lần tải khoảng 500 kilobyte kể cả ảnh: khoảng bảy tới tám gigabyte một tháng. Xa hạn mức của gói Hobby.

**Kết luận.** Một trường 1.500 học sinh chạy LostLink School **nằm gọn trong các gói free** cho ít nhất năm đầu tiên, và có khả năng cho vài năm nữa. Dòng đầu tiên chạm giới hạn sẽ là dung lượng ảnh, và nó chạm sau khoảng hai tới ba năm nếu không dọn.

Điều đó dẫn tới một kết luận thực tế hơn: **chi phí thật của hệ thống này không phải tiền dịch vụ mà là dung lượng ảnh tích luỹ theo thời gian**, và cách xử lý rẻ nhất không phải trả tiền mà là dọn. Một món đồ đã trả xong sáu tháng trước không cần giữ ảnh nữa. Chương 47 sẽ nói cụ thể về việc dọn dữ liệu cũ, và giờ bạn biết vì sao mục đó tồn tại.

> **DỪNG LẠI VÀ THỬ.** Tự làm lại phép ước lượng này cho trường của bạn, với số học sinh thật. Mở `/khao-sat` trên hệ thống đang chạy ở máy, điền vài phiếu giả với số liệu bạn đoán, rồi vào `/admin/survey` xem trang đó tính ra gì. Sau đó nhân lên theo số lớp thật. Ghi kết quả vào một file — bạn sẽ cần đúng con số ấy khi viết tờ trình ở Chương 48, và một tờ trình có con số cụ thể thuyết phục hơn hẳn một tờ trình nói "chi phí không đáng kể".

## 45.8 Bốn thứ trông free mà không free

**Thứ nhất: bản dùng thử được trình bày như gói free.** Nhiều dịch vụ có một trang giá với cột đầu tiên ghi "Free" và một dòng chữ nhỏ bên dưới ghi "trong 14 ngày". Cách phân biệt: tìm chữ *trial*, tìm câu hỏi có yêu cầu thẻ tín dụng khi đăng ký không. Một gói free thật sự không hỏi thẻ. Nếu nó hỏi thẻ, hãy đặt lịch nhắc trước ngày hết hạn ba ngày.

**Thứ hai: giá năm đầu của tên miền.** Đuôi `.com` mua với giá rất thấp năm đầu là chuyện bình thường; giá gia hạn từ năm thứ hai thường cao hơn nhiều lần. Trước khi mua, tìm chữ *renewal price* trên trang của nhà đăng ký. Với một hệ thống bạn định để nó sống nhiều năm, giá gia hạn mới là con số đáng đưa vào bảng chi phí.

**Thứ ba: hạn mức tính theo tháng nhưng tiêu hết trong một ngày.** Một gói free cho 100 gigabyte băng thông mỗi tháng nghe rất rộng, cho tới hôm một video về hệ thống của bạn được chia sẻ trong một nhóm lớn và ba nghìn người vào xem trong hai giờ. Cách phòng: bật cảnh báo sử dụng ngay khi tạo tài khoản, đặt ngưỡng ở khoảng một nửa hạn mức. Vercel và Neon đều có mục này trong phần cài đặt thông báo.

**Thứ tư, và nguy hiểm nhất: tự động chuyển sang trả tiền khi vượt hạn mức.** Có hai kiểu xử lý khi bạn vượt giới hạn của gói free. Kiểu thứ nhất là **chặn**: dịch vụ ngừng phục vụ cho tới đầu tháng sau. Khó chịu nhưng không tốn tiền. Kiểu thứ hai là **tính tiền theo mức dùng thêm**: dịch vụ vẫn chạy và gửi bạn một hoá đơn. Với một tài khoản đã liên kết thẻ, hoá đơn ấy được trừ tự động.

Trước khi đưa hệ thống vào dùng thật, hãy tìm câu trả lời cho đúng một câu hỏi ở mỗi dịch vụ: **khi tôi vượt hạn mức, chuyện gì xảy ra?** Nếu câu trả lời là "tính tiền", hãy đặt một giới hạn chi tiêu nếu dịch vụ cho phép, và đừng liên kết thẻ nếu bạn không định trả tiền.

> **CHẾ ĐỘ HỎNG.** Ba dấu hiệu bạn sắp chạm giới hạn, và cách nhận ra sớm. Dấu hiệu thứ nhất: một email từ nhà cung cấp với tiêu đề chứa chữ *usage* hoặc *limit* — đừng lướt qua, đây là cảnh báo duy nhất bạn nhận được. Dấu hiệu thứ hai: hệ thống bỗng chậm hẳn vào giờ cao điểm mà code không đổi gì — thường là database bị bóp lại vì hết quỹ tính toán. Dấu hiệu thứ ba: ảnh mới tải lên không hiện, ảnh cũ vẫn hiện — chỗ lưu ảnh đã hết dung lượng và từ chối ghi thêm. Cả ba đều xem được ở bảng điều khiển của dịch vụ tương ứng, và cả ba đều nên được kiểm mỗi tuần một lần trong tháng đầu tiên, đúng như Chương 47 đề nghị.

## 45.9 Tự kiểm tra

Trả lời không nhìn lại sách. Câu nào phải mở lại, đọc lại đúng mục đó.

Kể tên năm thứ mà một hệ thống web cần để tồn tại, và với mỗi thứ nói dịch vụ nào trong bảng ba mức đang đảm nhiệm nó.

Gói Hobby của Vercel có một điều khoản quan trọng hơn cả ba giới hạn kỹ thuật. Điều khoản đó là gì, và tình huống nào của LostLink School sẽ vi phạm nó?

Database của Neon tự ngủ khi không ai dùng. Nêu hai việc bạn có thể vô tình làm khiến nó không bao giờ ngủ, và giải thích hậu quả về chi phí.

Vì sao ghi ảnh vào `public/uploads/` chạy được trên máy bạn nhưng không chạy trên Vercel? Trả lời bằng một câu về kiến trúc serverless.

So sánh Vercel Blob và Cloudinary cho dự án này. Nêu lý do cụ thể trong code khiến phần lớn giá trị của Cloudinary bị trùng lặp.

Gửi email bằng SMTP của Gmail có ba nhược điểm. Kể ba nhược điểm ấy, và nói cái nào ảnh hưởng tới bạn về mặt cá nhân chứ không chỉ tới hệ thống.

Một dịch vụ email chuyên dụng giải quyết được một vấn đề mà Gmail không giải quyết được. Vấn đề đó là gì, và bạn phải làm gì với tên miền để giải quyết nó?

Trong ước lượng cho trường 1.500 học sinh, dòng nào chạm giới hạn trước tiên và sau khoảng bao lâu? Nêu cách xử lý rẻ nhất, và nói vì sao nó rẻ hơn trả tiền.

`.edu.vn` cần những giấy tờ gì, và ai trong trường là người ký được? Giải thích vì sao việc trường đứng tên tên miền lại giải quyết luôn một vấn đề của Chương 47.

Kể bốn thứ trông free mà không free. Với mỗi thứ, nêu một câu hỏi cụ thể bạn phải tìm câu trả lời trước khi đăng ký.

## 45.10 Prompt cho chương này

### Prompt 1 — Dựng bảng chi phí ba mức từ đặc tả hệ thống

```text
# ROLE
Ban la mot solution architect chuyen uoc luong chi phi ha tang cho cac
du an web nho, quen voi cac goi free cua nen tang dam may.

# CONTEXT
He thong: LostLink School, web app bao mat do cho truong THPT Viet Nam.
Stack: Next.js 16 App Router, React 19, Prisma 7 + PostgreSQL 17,
Auth.js v5, anh duoc nen sang WebP bang sharp ngay khi upload.
Deploy: Vercel + Neon + Vercel Blob.
Rang buoc trong code: toi da 5 anh moi tin, file upload toi da 6 MB,
anh sau khi nen thuong 50-200 KB.
Quy mo du kien: 1500 hoc sinh, khoang 2000 tin moi nam hoc,
trung binh 2 anh moi tin, moi hoc sinh mo he thong khoang 10 lan/thang.
Muc tieu: du an hoc sinh, phi thuong mai, phai song duoc sau khi
nguoi lam ra tot nghiep.

# GOAL
Dung mot bang chi phi ba muc (0 dong / co ten mien / truong tra tien)
cho nam dong: hosting, database, ten mien, luu anh, email.
Ket qua cuoi cung la mot bang dan duoc vao to trinh gui nha truong.

# CONSTRAINTS
- TUYET DOI khong bia gia chinh xac. Moi con so phai la mot KHOANG,
  va phai ghi ro "uoc luong tai thoi diem viet, can tu kiem lai tren
  trang cua nha cung cap".
- Neu ban khong chac ve mot han muc cu the cua goi free, ghi
  "can kiem tren trang nha cung cap" thay vi doan mot con so.
- Khong de xuat dich vu doi hoi the tin dung quoc te neu co lua chon
  thanh toan noi dia tuong duong.
- Khong de xuat them dich vu ngoai nam dong da neu.

# RULES
1. Voi moi o trong bang, ghi ngan gon: ten dich vu + khoang gia + don vi
   thoi gian.
2. Sau bang, voi MOI dich vu viet 2-3 dong: no lam gi, goi free gioi han
   o dau, dau hieu nao cho biet sap cham gioi han.
3. Neu mot dong co the giu o muc 0 dong ngay ca khi cac dong khac len
   muc cao hon, noi ro dieu do.
4. Cuoi cung, mot doan 3 dong tra loi cau hoi "mot nam tot bao nhieu"
   bang ngon ngu ma mot thay hieu truong hieu duoc.

# OUTPUT
Mot bang Markdown bon cot, sau do la phan giai thich theo RULES 2-4.
Toi da 40 dong tong cong. Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Co con so nao duoc ghi nhu mot gia chinh xac thay vi mot khoang khong?
- [ ] Moi con so co kem canh bao "can tu kiem lai" khong?
- [ ] Co han muc nao toi doan thay vi ghi "can kiem" khong?
- [ ] Doan cuoi co doc duoc voi nguoi khong lam ky thuat khong?
- [ ] Toi co de xuat dich vu nao ngoai nam dong khong?
```

**Vì sao prompt này viết như vậy.** Dòng đầu của CONSTRAINTS là dòng quan trọng nhất trong cả prompt, và nó viết bằng chữ in hoa vì đây là chỗ mô hình ngôn ngữ sai một cách nguy hiểm nhất: nó biết giá của các dịch vụ này ở thời điểm nó được huấn luyện, và nó sẽ đưa ra những con số nghe rất cụ thể — "20 USD/tháng", "0,15 USD/GB" — mà không có cách nào biết chúng còn đúng không. Một con số cụ thể sai trong tờ trình gửi nhà trường tệ hơn hẳn một khoảng đúng, vì nó tạo niềm tin sai. Dòng thứ hai cho mô hình một lối thoát hợp lệ — "cần kiểm trên trang nhà cung cấp" — thay vì buộc nó phải chọn giữa bịa và im lặng. RULES số 3 nhắm vào một hiểu lầm phổ biến của người đọc bảng giá: họ tưởng ba mức là ba gói trọn bộ phải chọn cả cụm, trong khi thực tế bạn hoàn toàn có thể mua tên miền mà vẫn để bốn dòng còn lại ở mức free. Và RULES số 4 tồn tại vì người quyết định cuối cùng không đọc bảng — họ đọc đúng ba dòng cuối.

### Prompt 2 — Rà soát điều khoản của một gói free

```text
# ROLE
Ban la nguoi doc dieu khoan dich vu giup cac nhom nho tranh hoa don
bat ngo. Ban khong phai luat su; ban chi doc va chi ra rui ro thuc te.

# CONTEXT
Boi canh: mot du an web phi thuong mai cua hoc sinh, chay trong mot
truong THPT, khoang 1500 nguoi dung, khong thu tien cua ai.
Nguoi chiu trach nhiem la mot hoc sinh lop 12, se tot nghiep trong
vong mot nam va ban giao lai cho khoa sau.
Ngan sach: uu tien 0 dong; neu phai tra thi toi da vai tram nghin
mot nam va do hoc sinh tu tra.

Duoi day la noi dung trang gia va dieu khoan cua dich vu toi dinh dung:

<<<DAN NOI DUNG TRANG GIA / DIEU KHOAN VAO DAY>>>

# GOAL
Chi ra moi dieu khoan co the gay bat ngo cho boi canh tren, xep theo
muc do rui ro. Ket qua cuoi cung la mot danh sach viec can lam truoc
khi dang ky.

# CONSTRAINTS
- Chi noi ve noi dung duoc dan; khong nho lai tu kien thuc cu ve
  dich vu nay, vi gia va dieu khoan doi thuong xuyen.
- Neu noi dung dan khong tra loi duoc mot cau hoi quan trong, ghi ro
  cau hoi do va noi phai tim o dau.
- Khong so sanh voi dich vu khac; chi danh gia dich vu nay.

# RULES
1. Bat buoc tra loi ro bon cau hoi sau, hoac ghi "khong tim thay":
   - Goi free nay co phai trial co thoi han khong?
   - Khi vuot han muc thi bi CHAN hay bi TINH TIEN?
   - Co bat buoc lien ket the tin dung khi dang ky khong?
   - Dieu khoan co cam su dung thuong mai khong, va "thuong mai"
     duoc dinh nghia the nao?
2. Xep phat hien theo ba muc: CO THE PHAT SINH HOA DON,
   CO THE BI NGUNG DICH VU, va NHO.
3. Voi moi phat hien, trich nguyen van cau trong dieu khoan lam bang chung.
4. Neu dieu khoan khong co van de gi voi boi canh nay, noi thang.

# OUTPUT
Bon cau tra loi cho RULES 1 truoc, moi cau toi da 2 dong.
Sau do danh sach phat hien co danh so, moi muc toi da 4 dong.
Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Toi co dung kien thuc cu ve dich vu nay thay vi noi dung duoc dan khong?
- [ ] Bon cau hoi bat buoc da duoc tra loi het chua?
- [ ] Moi phat hien co trich dan nguyen van khong?
- [ ] Toi co xet den viec nguoi chiu trach nhiem se tot nghiep khong?
```

**Vì sao prompt này viết như vậy.** Dòng đầu CONSTRAINTS chặn đúng cái bẫy mà chương này cảnh báo: mô hình nhớ giá cũ và nói ra với giọng chắc chắn. Yêu cầu chỉ đọc nội dung được dán biến prompt từ một câu hỏi trí nhớ thành một bài đọc hiểu — và bài đọc hiểu thì mô hình làm tốt. Bốn câu hỏi bắt buộc ở RULES số 1 chính là bốn cái bẫy ở mục 45.8, viết lại thành câu hỏi để không bao giờ bị bỏ sót; đặc biệt câu thứ hai — chặn hay tính tiền — là câu quyết định giữa "khó chịu một tuần" và "một hoá đơn bất ngờ". Yêu cầu trích nguyên văn ở RULES số 3 là lớp bảo vệ cuối cùng: nếu mô hình không tìm được câu nào để trích, gần như chắc chắn nó đang suy diễn. Và dòng cuối EVALUATION nhắc tới việc tốt nghiệp vì đó là ràng buộc mà không ai nghĩ tới khi đọc điều khoản dịch vụ — một tài khoản gắn với email cá nhân của một người sắp rời trường là một rủi ro vận hành thật, và Chương 47 sẽ quay lại đúng chuyện đó.

### Prompt 3 — Ước lượng dung lượng và băng thông từ schema thật

```text
# ROLE
Ban la mot database engineer chuyen uoc luong dung luong tu schema
va tu du kien luu luong.

# CONTEXT
He thong LostLink School, PostgreSQL 17 qua Prisma 7.
Anh KHONG luu trong database; chung nam o mot dich vu luu file rieng
va database chi giu URL.
Hai index GIN duoc tao bang SQL viet tay: mot tren cot mang `keywords`,
mot tren `searchText` dung pg_trgm.
Du kien: 1500 hoc sinh, 2000 tin moi nam hoc, moi tin trung binh
2 anh, moi hoc sinh mo he thong 10 lan/thang, moi lan tai khoang 500 KB.
He thong duoc ky vong song it nhat 5 nam qua nhieu khoa hoc sinh.

Duoi day la schema that:

<<<DAN NOI DUNG prisma/schema.prisma VAO DAY>>>

# GOAL
Uoc luong dung luong database sau 1 nam, 3 nam va 5 nam; dung luong
anh trong cung cac moc; va bang thong moi thang.
Ket qua cuoi cung la mot bang so lieu kem gia dinh da dung.

# CONSTRAINTS
- Moi con so phai kem GIA DINH da dung de ra no. Khong duoc dua ra
  con so ma khong noi ro tinh tu dau.
- Phai tinh rieng phan du lieu va phan index; khong gop lam mot.
- Khong bia han muc cua bat ky nha cung cap nao; chi tinh dung luong.
- Neu mot model trong schema co the phinh nhanh bat thuong, noi ro
  model do va co che phinh.

# RULES
1. Trinh bay theo ba phan: gia dinh, phep tinh, ket qua.
2. Voi moi model co the phinh nhanh, de xuat mot chinh sach don du lieu
   cu kem thoi han cu the.
3. Neu mot cot trong schema luu du lieu lon (text dai, mang), noi ro
   va uoc luong rieng cho no.
4. Neu thieu thong tin de uoc luong mot phan, ghi ro can do gi tren
   he thong that.

# OUTPUT
Ba phan theo RULES 1, sau do mot bang ba cot (moc thoi gian |
dung luong database | dung luong anh).
Toi da 35 dong. Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Moi con so co kem gia dinh khong?
- [ ] Phan index co duoc tinh rieng khong?
- [ ] Toi co bia han muc cua nha cung cap nao khong?
- [ ] Co model nao phinh nhanh ma toi bo qua khong?
- [ ] Chinh sach don du lieu co kem thoi han cu the khong?
```

**Vì sao prompt này viết như vậy.** Việc dán schema thật thay vì mô tả bằng lời là điều kiện cần: dung lượng phụ thuộc vào từng cột, từng kiểu dữ liệu, từng index, và không mô tả nào bằng lời giữ đủ chi tiết ấy. Yêu cầu tách riêng phần dữ liệu và phần index ở CONSTRAINTS đến từ một sự thật hay bị quên — hai index GIN trên cùng một table có thể chiếm chỗ đáng kể so với chính dữ liệu, và một ước lượng bỏ qua chúng sẽ thấp hơn thực tế nhiều. RULES số 2 là phần biến prompt này từ một bài toán số học thành một công cụ ra quyết định: mỗi model phình nhanh phải kèm một chính sách dọn có thời hạn, và đó chính là đầu vào cho mục "dọn dữ liệu cũ" ở Chương 47. Cuối cùng, yêu cầu mọi con số phải kèm giả định làm cho kết quả kiểm chứng được: khi số liệu thật khác dự đoán, bạn tìm ra giả định nào sai thay vì phải làm lại từ đầu.

## 45.11 Nếu bị kẹt

Bạn không có thẻ thanh toán quốc tế. Vercel và Neon đều cho đăng ký gói free mà không cần thẻ, nên bạn dựng được toàn bộ mức 0 đồng. Với tên miền, các nhà đăng ký trong nước nhận chuyển khoản nội địa — đắt hơn `.com` nhưng không cần thẻ. Một lựa chọn nữa: nhờ người lớn trong nhà mua hộ bằng thẻ của họ và chuyển tiền lại, nhưng lúc đó tên miền đứng tên họ, và bạn nên ghi rõ chuyện đó vào tài liệu bàn giao.

Tên miền đã trỏ nhưng trang vẫn không mở được sau nhiều giờ. Kiểm ba thứ theo thứ tự: bản ghi DNS bạn tạo có đúng loại không — `A` cho tên miền gốc, `CNAME` cho subdomain; giá trị có chép đúng từ màn hình Vercel không, kể cả dấu chấm cuối nếu nhà đăng ký yêu cầu; và nhà đăng ký có đang dùng một máy chủ DNS khác không — nhiều nơi mặc định trỏ về DNS riêng của họ, và bạn phải đổi sang chế độ tự quản lý trước khi các bản ghi có hiệu lực.

Vercel báo tên miền đã được dùng bởi một project khác. Bạn hoặc ai đó đã thêm tên miền này vào một project trước đó. Vào project cũ, gỡ tên miền ra, rồi thêm lại ở project mới.

HTTPS không tự bật sau khi DNS đã đúng. Vercel cấp chứng chỉ tự động nhưng nó cần DNS ổn định trước. Chờ thêm, và kiểm xem tên miền có bản ghi `CAA` nào đang chặn không — bản ghi này giới hạn nhà cấp chứng chỉ nào được phép cấp cho tên miền của bạn, và nếu nó tồn tại mà không liệt kê nhà cấp mà Vercel dùng thì chứng chỉ không cấp được.

Ảnh tải lên báo lỗi sau khi deploy. Kiểm `UPLOAD_DRIVER` đã đặt thành `blob` chưa, và `BLOB_READ_WRITE_TOKEN` đã có giá trị chưa. Code ném ra thông báo rõ ràng cho trường hợp thiếu token: `Chưa cấu hình BLOB_READ_WRITE_TOKEN.` Nếu bạn thấy đúng câu ấy trong log, bạn đã biết phải làm gì.

Email không tới hộp thư đến mà vào spam. Bạn đang gửi từ một tên miền chưa được xác thực. Không có cách sửa nào ở phía code; phải thêm các bản ghi DNS mà dịch vụ email yêu cầu vào tên miền của bạn. Nếu chưa có tên miền riêng, hãy chấp nhận và dùng thông báo in-app cho tới khi có.

Bạn nhận email cảnh báo sắp vượt hạn mức. Đừng nâng gói ngay. Trước hết vào bảng điều khiển xem dòng nào tăng bất thường. Trong chín trên mười trường hợp với hệ thống này, thủ phạm là một tab để mở tự làm mới, một script bạn viết để thử nghiệm mà quên tắt, hoặc một bot quét web. Cả ba đều sửa được bằng cách tắt thứ đang gây ra, và không tốn đồng nào.

Nếu vẫn phân vân giữa hai lựa chọn, có một phép thử luôn cho câu trả lời: chọn lựa chọn nào **ít tài khoản hơn** và **dễ bàn giao hơn**. Chi phí lớn nhất của một dự án học sinh không phải tiền dịch vụ mà là việc nó chết sau khi người làm ra tốt nghiệp, và mỗi tài khoản gắn với một email cá nhân là một chỗ có thể chết.

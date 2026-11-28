# Chương 11 — Từ đề bài tới đặc tả

> **Sau chương này bạn làm được gì**
> - Đọc một mô tả sản phẩm viết bằng lời thường và chỉ ra được chỗ nào chưa đủ để bắt tay vào code
> - Viết user story dạng "Là… tôi muốn… để…" cho cả bốn role của LostLink, mỗi story kèm một tiêu chí nghiệm thu
> - Viết một use case chính ra từng bước, kèm luồng phụ và luồng lỗi, đủ chi tiết để người khác dựng được màn hình từ đó
> - Vẽ được đường cắt giữa MVP và bản đầy đủ, và bảo vệ được đường cắt đó trước câu hỏi "sao không làm luôn"
> - Chuyển mọi tiêu chí kiểu "giao diện đẹp" thành một câu đo được bằng máy hoặc bằng đồng hồ bấm giây
> - Viết ra danh sách những thứ **cố ý không làm**, kèm lý do, để sáu tháng sau bạn không phải tranh luận lại
>
> **Bạn cần có trước:** Chương 2 (Internet và web) để hiểu client và server là gì. Không cần viết một dòng code nào trong chương này.   **Thời gian ước lượng:** 150 phút

Thầy hiệu phó gửi cho Đức một file Word ba trang, tên là `LOSTLINK SCHOOL.docx`. Trong đó có một đoạn thế này: *"Hệ thống giúp học sinh báo mất đồ, người nhặt được đăng đồ lên, và hệ thống tự động ghép nối hai bên để đưa đồ về đúng chủ."* Đọc xong Đức thấy rõ ràng quá — ai cũng hiểu ngay hệ thống làm gì.

Rồi Đức mở VS Code lên, tạo một file trống, và ngồi nhìn nó mười lăm phút.

Vấn đề không phải Đức chưa biết code. Vấn đề là một câu tiếng Việt như câu trên chứa khoảng mười hai quyết định chưa được ai đưa ra, và mỗi quyết định ấy dẫn tới một hệ thống khác nhau. "Tự động ghép nối" nghĩa là máy tự quyết định luôn, hay máy gợi ý rồi người xác nhận? "Đưa đồ về đúng chủ" — ai kiểm tra xem người tới nhận có thật là chủ không, và kiểm bằng cách nào? "Học sinh báo mất đồ" — có phải đăng nhập không, và nếu bắt đăng nhập thì em học sinh lớp 6 vừa mất thẻ xe có tài khoản chưa?

Khoảng cách giữa file Word ba trang và thư mục `app/` mà bạn sẽ dựng trong Phần 3 chính là nội dung của chương này. Khoảng cách ấy có tên: **đặc tả** — bản mô tả hệ thống đủ chi tiết để hai người khác nhau đọc xong và dựng ra cùng một thứ. Không ai bắt đầu code từ file Word. Người có nghề bắt đầu từ đặc tả, và họ tự viết ra nó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Giống như xây nhà. Chủ nhà nói "tôi muốn một căn nhà ba tầng, sáng sủa, có chỗ để xe". Câu đó đúng, và không một người thợ nào bắt đầu xây được từ nó. Phải có bản vẽ: tầng một cao bao nhiêu mét, cửa sổ hướng nào, cột chịu lực đặt ở đâu, đường ống nước đi ra sao. Bản vẽ không thay thế mong muốn của chủ nhà — nó dịch mong muốn ấy sang thứ ngôn ngữ mà người thợ làm được. Đặc tả phần mềm là bản vẽ đó.

---

## 11.1 Đọc đề bài: ba loại câu và cách xử lý từng loại

Mở lại đề bài gốc và đọc từng câu một. Bạn sẽ thấy mọi câu trong đó rơi vào đúng ba nhóm, và mỗi nhóm cần một cách xử lý khác hẳn.

**Nhóm thứ nhất là sự thật về thế giới.** Ví dụ: *"Người dùng gồm học sinh, giáo viên chủ nhiệm, giám thị, văn phòng đoàn–đội, ban quản lý cơ sở vật chất."* Câu này mô tả một thứ có thật trong trường, không phải mong muốn của ai. Bạn không được phép sửa nó. Bạn chỉ được phép hỏi thêm cho rõ: giáo viên chủ nhiệm và giám thị có làm những việc khác nhau trong hệ thống này không? Nếu có thì đó là hai role; nếu không thì gộp làm một.

Trong LostLink, câu trả lời cuối cùng là bốn role chứ không phải năm nhóm người như đề bài liệt kê. Văn phòng đoàn–đội và ban quản lý cơ sở vật chất đều làm đúng một việc trong hệ thống: nhận đồ, xác minh, bàn giao. Cùng một việc thì cùng một role. Ngược lại, giáo viên chủ nhiệm không duyệt yêu cầu nhận đồ nhưng cần xem được tình hình lớp mình, nên họ nằm giữa học sinh và giám thị.

**Nhóm thứ hai là mong muốn.** Ví dụ: *"hệ thống tự động ghép nối hai bên"*. Đây là chỗ bạn phải làm việc nhiều nhất, vì mong muốn luôn được viết bằng ngôn ngữ của kết quả chứ không phải của cơ chế. Người viết đề bài hình dung ra cảm giác "mình đăng tin xong thì hệ thống tìm hộ", và họ diễn đạt cảm giác ấy bằng chữ "tự động". Chữ đó không nói cho bạn biết máy được phép quyết định tới đâu.

**Nhóm thứ ba là ràng buộc ẩn** — thứ không được viết ra vì với người viết đề bài nó hiển nhiên. Đề bài không hề nói "hệ thống phải chạy được trên điện thoại", nhưng học sinh cấp ba không mang laptop tới trường, và người vừa nhặt được cái bình nước đang đứng ở hành lang. Đề bài cũng không nói "không được lộ số điện thoại của học sinh cho người lạ", nhưng đây là dữ liệu của trẻ vị thành niên và nhà trường chịu trách nhiệm về nó.

Ràng buộc ẩn là loại nguy hiểm nhất, vì bạn chỉ phát hiện ra khi đã code xong và có người hỏi "thế ai cũng xem được số điện thoại của em à?". Cách duy nhất để bắt được chúng sớm là đi hỏi người sẽ dùng thật, và tự đặt cho mình vài câu hỏi cố định: dữ liệu này thuộc về ai, ai được xem, ai được sửa, chuyện gì xảy ra nếu người dùng làm sai, và người dùng đang đứng ở đâu khi họ mở trang này.

> **TỪ HỆ THỐNG THẬT.** Ràng buộc ẩn "người dùng đang đứng giữa hành lang với mạng 3G" đã đi thẳng vào code và để lại dấu vết đọc được. Mở `src/app/q/[code]/page.tsx`, phần comment đầu file giải thích vì sao trang đích của mã QR nằm **ngoài** route group `(app)`: để nó không phải tải theo layout chung, vì người vừa quét xong đang cần một trang nhẹ. Một ràng buộc không ai viết ra trong đề bài, cuối cùng lại quyết định cấu trúc thư mục.

### Đề bài LostLink nói gì

Gói lại thành một đoạn, đề bài gốc đưa ra bốn thứ. Sản phẩm là một hệ thống web kết hợp mã QR, dùng trong trường trung học Việt Nam, giúp người mất đồ và người nhặt được đồ tìm thấy nhau. Người dùng là học sinh và các bộ phận trong trường. Có mười lăm nhóm tính năng bắt buộc, từ trang landing tới khu quản trị. Và có một câu slogan: *"Nhặt được không còn là chuyện may mắn — Trả lại trở thành điều dễ dàng."*

Câu slogan ấy đáng đọc kỹ hơn vẻ ngoài của nó, vì nó chứa mục tiêu thật của dự án. "Không còn là chuyện may mắn" nghĩa là hệ thống phải làm giảm vai trò của sự tình cờ — hôm nay việc tìm lại được đồ phụ thuộc vào chuyện bạn có tình cờ đi ngang bảng tin đúng lúc hay không. "Trả lại trở thành điều dễ dàng" nghĩa là ma sát nằm ở phía người nhặt được, không phải phía người mất. Người mất đồ có động lực rất mạnh, họ sẽ làm bất cứ thứ gì bạn bắt họ làm. Người nhặt được thì không: họ đang vội, họ không mất gì cả, và mỗi bước bạn thêm vào là một cơ hội để họ bỏ cuộc và để món đồ lại trên bậc thang.

Từ nhận xét đó rút ra một nguyên tắc thiết kế xuyên suốt cả hệ thống, và nó sẽ quay lại ở Chương 12, 14 và 31: **luồng báo nhặt được phải ngắn hơn luồng báo mất**. Nguyên tắc này không có trong đề bài. Nó là thứ bạn suy ra được từ đề bài, và nó là lý do tồn tại của mã QR dán tường.

---

## 11.2 Ba câu hỏi biến một câu mơ hồ thành một đặc tả

Có một quy trình rất ngắn để xử lý bất kỳ câu mong muốn nào. Ba câu hỏi, hỏi theo đúng thứ tự này.

**Câu hỏi thứ nhất: ai làm việc này?** Không phải "hệ thống", vì hệ thống không tự nghĩ ra việc để làm. Luôn có một con người bấm một cái gì đó, hoặc một mốc thời gian trôi qua. Nếu bạn không chỉ ra được ai bấm, nghĩa là câu mong muốn ấy đang giấu một bước mà bạn chưa nhìn thấy.

**Câu hỏi thứ hai: sau khi làm xong, cái gì thay đổi trong dữ liệu?** Đây là câu hỏi phân biệt người viết đặc tả có nghề với người viết đặc tả theo cảm giác. Mọi hành động trong một hệ thống thông tin cuối cùng đều quy về việc thêm một row, sửa một field, hoặc cả hai. Nếu bạn mô tả một hành động mà không nói được nó đổi gì trong database, thì đó không phải một hành động — đó là một cảm giác.

**Câu hỏi thứ ba: làm sao biết là đã đúng?** Phải trả lời bằng một câu có thể kiểm tra được, bởi một người khác, mà không cần hỏi lại bạn.

Áp ba câu hỏi ấy vào cụm *"hệ thống tự động ghép nối hai bên"*:

*Ai làm?* Không ai bấm nút "ghép nối" cả. Việc này chạy ngay sau khi có người đăng một tin mới — nghĩa là hành động thật là "đăng tin", còn ghép nối là hệ quả của nó. Phát hiện này đổi hẳn thiết kế: ghép nối không phải một màn hình, nó là một bước nằm bên trong luồng đăng tin.

*Đổi gì trong dữ liệu?* Sinh ra những row mới trong một table riêng, mỗi row là một **cặp ứng viên** gồm một tin báo mất, một tin báo nhặt được, một điểm số, và một trạng thái. Từ đây suy ra ngay một model trong schema, và Chương 13 sẽ gọi nó là `MatchCandidate`.

*Làm sao biết đúng?* Đây là chỗ chữ "tự động" vỡ ra. Máy không biết được nó đúng hay sai — chỉ hai người trong cuộc mới biết cái bình nước ấy có phải cái bình nước kia không. Vậy nên máy không được quyết định. Máy gợi ý, người xác nhận, và hệ thống ghi lại quyết định của người để sau này đo xem máy đang đoán đúng bao nhiêu phần trăm.

Ba câu trả lời trên đã biến một cụm bốn chữ thành một đặc tả có ba thành phần: một bước trong luồng đăng tin, một model dữ liệu mới có trạng thái, và một quy tắc phân quyền về việc ai được bấm xác nhận. Đó là tất cả những gì "biến mô tả mơ hồ thành đặc tả" có nghĩa.

> **ĐÁNH ĐỔI.** Để máy quyết định thay người thì nhanh hơn hẳn: không cần màn hình xác nhận, không cần thông báo, không cần lo hai bên không ai bấm. Cái giá là khi máy đoán sai, món đồ đi tới tay người không phải chủ, và hệ thống không có cách nào biết điều đó đã xảy ra. Với một hệ thống gợi ý phim thì đoán sai chỉ tốn của người dùng vài phút. Với một hệ thống giữ đồ của người khác thì đoán sai là mất đồ. Quy tắc chung rút ra: **mức tự động cho phép tỉ lệ nghịch với thiệt hại khi sai**, và bạn phải quyết định điều này ở giai đoạn đặc tả chứ không phải lúc đang code.

Chữ "gợi ý chứ không quyết định" ấy để lại dấu vết rất rõ trong code. Ngưỡng điểm tối thiểu để hệ thống dám mở miệng gợi ý là một tham số có tên, có giá trị mặc định, và đọc được từ biến môi trường:

```ts
// src/config/site.ts
/** Tham số nghiệp vụ, đọc từ env để chỉnh được mà không cần build lại. */
export const rules = {
  /** Điểm tối thiểu để hệ thống dám gợi ý một cặp ghép nối. */
  matchMinScore: Number(process.env.MATCH_MIN_SCORE ?? 0.42),
  /** Số gợi ý tối đa lưu cho mỗi tin. Nhiều hơn thế chỉ làm người dùng rối. */
  matchMaxSuggestions: Number(process.env.MATCH_MAX_SUGGESTIONS ?? 8),
  /** Tin quá hạn này mà chưa xử lý sẽ được chuyển sang ARCHIVED. */
  itemTtlDays: 90,
  /** Số ảnh tối đa cho một tin. */
  maxImagesPerItem: 5,
  /** Kích thước ảnh tối đa, byte. */
  maxImageBytes: 6 * 1024 * 1024,
  // … (rút gọn, xem file đầy đủ)
} as const
```

Đọc bốn con số đầu tiên ấy như đọc bốn câu trong đặc tả. `matchMinScore: 0.42` là câu "dưới ngưỡng này thì im lặng còn hơn nói bừa". `matchMaxSuggestions: 8` là câu "tám gợi ý là giới hạn của thứ một người chịu đọc hết". `itemTtlDays: 90` là câu "tin để quá một học kỳ mà không ai đụng tới thì coi như xong". `maxImagesPerItem: 5` là câu "năm ảnh đủ để nhận ra một món đồ".

Không con số nào trong đó là chân lý. Chúng là **quyết định**, và điểm quan trọng là chúng nằm ở một chỗ có tên, có comment giải thích lý do, chứ không rải rác trong code dưới dạng số 8 nằm giữa một hàm nào đó. Sáu tháng nữa khi thầy giám thị nói "tám gợi ý nhiều quá em ơi", bạn sửa một dòng.

---

## 11.3 Bốn role, và user story cho từng vai

Trước khi viết story, phải chốt danh sách vai. LostLink có bốn, và chúng không phải bốn nhóm rời rạc mà là một **thang**: quyền của vai trên bao trùm quyền của vai dưới.

```ts
// src/config/taxonomy.ts
export const ROLE_META: Record<Role, Meta> = {
  STUDENT: { label: 'Học sinh', icon: 'GraduationCap', className: '' },
  TEACHER: { label: 'Giáo viên', icon: 'UserCog', className: '' },
  SUPERVISOR: { label: 'Giám thị', icon: 'ShieldCheck', className: '' },
  ADMIN: { label: 'Quản trị', icon: 'Crown', className: '' },
}

/** Thứ hạng quyền. Số lớn hơn bao hàm mọi quyền của số nhỏ hơn. */
export const ROLE_RANK: Record<Role, number> = {
  STUDENT: 0,
  TEACHER: 1,
  SUPERVISOR: 2,
  ADMIN: 3,
}
```

Chọn thang thay vì tập hợp quyền rời rạc là một quyết định có đánh đổi thật. Thang thì kiểm tra rất gọn — chỉ cần so sánh hai số, và cả hệ thống chỉ có một hàm `requireRole(minimum)` như bạn sẽ thấy ở Chương 16. Tập hợp rời rạc thì linh hoạt hơn: bạn có thể có một người được duyệt claim nhưng không được đổi role của người khác. Với một trường học, sự linh hoạt ấy chưa cần tới, và cái giá của nó là một bảng phân quyền mà không ai đọc nổi. Nếu về sau trường cần một vai "thủ thư chỉ quản lý đồ ở thư viện", thang bốn bậc sẽ không diễn đạt được, và lúc đó bạn phải đổi sang mô hình khác. Biết trước giới hạn của lựa chọn mình đang dùng là một phần của việc thiết kế.

### User story: công thức và hạn mức

Một user story viết theo công thức **"Là *vai*, tôi muốn *việc*, để *lợi ích*"**. Ba mảnh, và mảnh thứ ba là mảnh hay bị bỏ nhất, cũng là mảnh quan trọng nhất — vì nó cho bạn biết khi nào được phép làm khác đi. Nếu lợi ích là "để tôi biết ngay khi có người nhặt được đồ của mình", thì bạn có quyền chọn giữa thông báo trong ứng dụng, email, hay Telegram; cả ba đều đạt lợi ích ấy. Nếu story chỉ viết "tôi muốn nhận email", bạn bị khoá vào một cách làm mà không biết vì sao.

Mỗi story cần thêm ít nhất một **tiêu chí nghiệm thu** — câu trả lời cho câu hỏi thứ ba ở mục 11.2. Bảng dưới là bộ story lõi của LostLink, đã bỏ những story hiển nhiên.

| # | Vai | Tôi muốn | Để | Nghiệm thu |
|---|---|---|---|---|
| S1 | Học sinh | báo món đồ mình vừa mất | người nhặt được nhìn thấy và liên hệ | Điền form xong, tin hiện trong danh sách công khai dưới 3 giây, và có mã tin đọc được như `L001` |
| S2 | Học sinh | báo món đồ mình vừa nhặt được | trả nó về đúng chủ mà không phải tự đi tìm | Từ lúc quét mã QR ở hành lang tới lúc tin được đăng, không quá 5 thao tác gõ |
| S3 | Học sinh | được hệ thống chỉ cho những tin có thể là món đồ của mình | không phải đọc hết cả danh sách | Sau khi đăng tin, màn hình kế tiếp hiện tối đa 8 gợi ý, mỗi gợi ý kèm lý do bằng tiếng Việt |
| S4 | Học sinh | gửi yêu cầu nhận lại một món đồ | chứng minh nó là của mình mà không cần gặp mặt trước | Form hỏi ít nhất 2 câu xác minh sinh từ chính dữ liệu của tin; không trả lời đủ thì không gửi được |
| S5 | Học sinh | biết yêu cầu của mình đang ở bước nào | không phải hỏi giám thị mỗi ngày | Trang chi tiết tin hiện đúng một trong sáu trạng thái của yêu cầu, kèm câu giải thích bước kế tiếp |
| S6 | Học sinh | không bị lộ số điện thoại cho người lạ | không bị làm phiền | Người chưa được xác nhận ghép nối chỉ thấy dạng che, và bản đầy đủ không có trong HTML gửi xuống |
| S7 | Học sinh | thấy việc tốt của mình được ghi nhận | có động lực trả lại lần sau | Điểm chỉ cộng khi món đồ **đã bàn giao**, không cộng khi mới đăng tin |
| S8 | Giáo viên | xem tình hình đồ thất lạc của lớp mình | nhắc học sinh trong giờ sinh hoạt | Xem được danh sách và thống kê, không thấy nút duyệt yêu cầu |
| S9 | Giám thị | xem toàn bộ yêu cầu nhận đồ đang chờ | xử lý theo thứ tự | Danh sách sắp theo trạng thái rồi tới thời gian, mở được chi tiết từng yêu cầu |
| S10 | Giám thị | duyệt hoặc từ chối một yêu cầu, có ghi lý do | người gửi hiểu vì sao | Duyệt xong sinh mã bàn giao 6 số; từ chối thì lý do đi kèm vào thông báo gửi cho người gửi |
| S11 | Giám thị | xác nhận đã trao đồ tận tay | hệ thống đóng đúng tin và cộng đúng điểm | Chỉ nhập đúng mã 6 số mới đóng được; nhập sai thì báo lỗi và không đổi gì |
| S12 | Giám thị | in mã QR cho từng vị trí trong trường | dán lên tường | Trang in ra A4, mỗi mã kèm tên phòng, in trên nền trắng dù giao diện đang ở dark mode |
| S13 | Giám thị | xuất dữ liệu ra file mở được bằng Excel | đưa vào báo cáo cuối kỳ | File CSV mở bằng Excel trên Windows hiện đúng tiếng Việt có dấu |
| S14 | Quản trị | đổi quyền của một tài khoản | giao việc cho giám thị mới | Không tự đổi quyền của chính mình được; mọi lần đổi để lại một dòng nhật ký |
| S15 | Quản trị | xem lại ai đã làm gì với một món đồ | trả lời được khi có tranh chấp | Tra được theo món đồ, theo người, và mỗi dòng có thời điểm, IP và trình duyệt |

Mười lăm story, và bạn để ý là chúng không phân bố đều: chín story thuộc về học sinh. Đó không phải ngẫu nhiên mà là hệ quả của việc đọc slogan ở mục 11.1. Một hệ thống mà phần lớn story thuộc về admin là một hệ thống được thiết kế từ góc nhìn của người vận hành, và những hệ thống như vậy thường có một khu quản trị rất tốt cùng một trang người dùng mà không ai muốn dùng.

> **DỪNG LẠI VÀ THỬ.** Chọn ba story bất kỳ trong bảng trên và tự viết thêm tiêu chí nghiệm thu thứ hai cho mỗi story — một tiêu chí nói về **trường hợp xấu** chứ không phải trường hợp thuận lợi. Ví dụ với S4: "gửi yêu cầu cho chính tin mình đăng thì hệ thống từ chối, kèm câu giải thích". Bài tập này mất năm phút và nó dạy bạn thứ mà việc đọc không dạy được: phần lớn công sức code nằm ở nhánh xấu, nên phần lớn công sức đặc tả cũng phải nằm ở đó.

---

## 11.4 Use case: viết ra từng bước

User story nói **cái gì** và **vì sao**. Use case nói **theo thứ tự nào**. Bạn cần cả hai, và use case là thứ bạn mở ra khi ngồi vẽ màn hình.

Một use case đầy đủ có sáu phần: tên, actor, điều kiện trước, luồng chính đánh số, luồng phụ, và luồng lỗi. Dưới đây là hai use case lõi của LostLink, viết đủ để bạn dựng được màn hình từ chúng.

### UC-01 — Báo nhặt được đồ bằng mã QR

**Actor:** học sinh vừa nhặt được một món đồ, đang đứng tại chỗ nhặt được.
**Điều kiện trước:** vị trí đó đã có một mã QR đang hoạt động dán trên tường.

Luồng chính:

1. Học sinh mở camera điện thoại và quét mã QR dán ở hành lang.
2. Trình duyệt mở `https://…/q/<mã>`.
3. Hệ thống tra mã, tìm ra vị trí tương ứng, và tăng bộ đếm số lần quét của mã đó.
4. Hệ thống hiện tên vị trí, hai nút lớn — "Tôi nhặt được đồ ở đây" và "Tôi mất đồ ở đây" — cùng danh sách tối đa bốn tin gần đây gắn với chính vị trí này.
5. Học sinh bấm "Tôi nhặt được đồ ở đây".
6. Hệ thống mở form báo nhặt được, ô địa điểm đã điền sẵn.
7. Học sinh chụp ảnh món đồ, gõ tên món đồ và một câu mô tả, chọn "tôi đang giữ" hoặc "đã nộp văn phòng".
8. Học sinh bấm gửi.
9. Hệ thống kiểm tra hạn mức số lần đăng tin, lưu ảnh, kiểm tra dữ liệu, sinh mã tin dạng `F042`, ghi tin vào database.
10. Hệ thống chạy ghép nối ngay lập tức, so tin mới với các tin báo mất còn hiệu lực.
11. Hệ thống cộng điểm việc tốt cho người đăng, và gửi thông báo cho chủ của những tin được ghép nối.
12. Học sinh thấy màn hình xác nhận kèm mã tin và số gợi ý tìm được.

Luồng phụ:

- **2a.** Mã QR không tồn tại hoặc đã bị tắt: hiện trang "không tìm thấy", kèm link về trang chủ. Không được để trang trắng.
- **4a.** Học sinh bấm "Tôi mất đồ ở đây" thay vì nút kia: chuyển sang UC báo mất, cũng đã điền sẵn địa điểm.
- **7a.** Học sinh không chụp ảnh: vẫn gửi được. Ảnh là thứ nên có, không phải thứ bắt buộc — bắt buộc chụp ảnh sẽ mất đúng nhóm người ngại thao tác mà ta cần nhất.
- **10a.** Không tìm được gợi ý nào: màn hình xác nhận nói "hệ thống sẽ báo cho bạn ngay khi có tin khớp" thay vì để trống.

Luồng lỗi:

- **9a.** Ảnh nặng quá giới hạn: báo lỗi ngay ở bước tải ảnh, nói rõ giới hạn bao nhiêu MB và gợi ý chụp lại ở chất lượng thấp hơn. Không được để người dùng chờ hết rồi mới báo.
- **9b.** File tải lên không phải ảnh: từ chối. Kiểm tra bằng nội dung thật của file chứ không bằng phần mở rộng — Chương 16 nói kỹ chỗ này.
- **9c.** Vượt hạn mức số tin trong một giờ: báo còn bao lâu nữa thì gửi lại được.
- **9d.** Vị trí bị giám thị tắt trong lúc học sinh đang điền form: báo lỗi trên đúng ô địa điểm và yêu cầu chọn lại.

Mười hai bước cho luồng chính, bốn luồng phụ, bốn luồng lỗi. Bạn viết chừng này ra trước khi code, và bạn tiết kiệm được nhiều ngày. Riêng bước 9d là ví dụ điển hình cho thứ chỉ hiện ra khi ngồi viết use case: nó là một cuộc đua giữa hai người dùng, và nó có thật.

> **CHẾ ĐỘ HỎNG.** Bước 3 — tăng bộ đếm số lần quét — là chỗ dễ hỏng theo một kiểu rất khó chịu. Nếu bạn viết code chờ ghi xong bộ đếm rồi mới render trang, thì mỗi lần database chậm là mỗi lần học sinh nhìn màn hình trắng, dù bộ đếm ấy chẳng ai cần gấp. Trong LostLink, `resolveQrCode` trong `src/server/services/qr.ts` gọi `update` rồi gắn `.catch(() => {})` phía sau: ghi hỏng cũng không sao, trang vẫn hiện. Nguyên tắc rút ra: tách rõ thứ **phải đúng** khỏi thứ **nên có**, và đừng để thứ nên có chặn đường thứ phải đúng.

### UC-02 — Nhận lại đồ

**Actor chính:** học sinh cho rằng một tin nhặt được là món đồ của mình. **Actor phụ:** giám thị.
**Điều kiện trước:** học sinh đã đăng nhập; tin thuộc loại nhặt được và chưa ở trạng thái đã trả.

Luồng chính:

1. Học sinh mở trang chi tiết của tin.
2. Hệ thống sinh danh sách câu hỏi xác minh từ chính dữ liệu của tin — hỏi những thứ chỉ chủ thật mới trả lời được, và cố ý không hỏi những thứ đã hiện công khai trên trang.
3. Học sinh bấm "Đây là đồ của tôi", trả lời các câu hỏi, gửi.
4. Hệ thống kiểm tra: người gửi không phải người đăng tin, và người này chưa có yêu cầu nào đang xử lý cho cùng món đồ.
5. Hệ thống tạo yêu cầu ở trạng thái chờ tiếp nhận, và chuyển tin sang trạng thái đang xác minh.
6. Hệ thống gửi thông báo cho toàn bộ giám thị và cho người đăng tin.
7. Giám thị mở yêu cầu ra xem; trạng thái chuyển sang đang xác minh.
8. Giám thị đối chiếu câu trả lời với món đồ thật đang cầm trên tay.
9. Giám thị bấm duyệt.
10. Hệ thống sinh mã bàn giao gồm 6 chữ số, gửi cho người gửi yêu cầu qua thông báo và email.
11. Hệ thống từ chối mọi yêu cầu khác đang chờ cho cùng món đồ, kèm lý do "một yêu cầu khác đã được duyệt".
12. Học sinh tới văn phòng, đọc mã 6 số cho giám thị.
13. Giám thị gõ mã vào hệ thống. Đúng mã thì tin chuyển sang đã trả, người nhặt được cộng điểm, và tin báo mất tương ứng — nếu đã được xác nhận ghép nối — cũng đóng theo.

Luồng phụ:

- **9a.** Giám thị từ chối: yêu cầu chuyển sang bị từ chối kèm lý do. Nếu không còn yêu cầu nào đang chờ, tin quay về trạng thái đang tìm.
- **12a.** Học sinh đổi ý và tự huỷ yêu cầu của mình: tin cũng quay về đang tìm nếu không còn yêu cầu nào khác.

Luồng lỗi:

- **13a.** Nhập sai mã: báo lỗi, không đổi bất cứ thứ gì, và yêu cầu người nhận đọc lại mã trong thông báo.
- **4a.** Người gửi chính là người đăng tin: từ chối kèm câu giải thích, ngay ở giao diện lẫn ở server.

Đọc mười ba bước ấy rồi nhìn lại: có đúng **năm** trạng thái mà một yêu cầu đi qua, cộng thêm một trạng thái huỷ. Đó không phải trùng hợp — use case viết cẩn thận sẽ tự lộ ra máy trạng thái nằm bên dưới nó. Trong LostLink, máy trạng thái ấy được vẽ thẳng vào comment đầu file service, và được viết lại thành dữ liệu ngay bên dưới:

```ts
// src/server/services/claims.ts
/** Những chuyển trạng thái được phép. Mọi bước khác bị chặn. */
const ALLOWED_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  PENDING: ['VERIFYING', 'APPROVED', 'REJECTED', 'CANCELLED'],
  VERIFYING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['HANDED_OVER', 'CANCELLED'],
  REJECTED: [],
  HANDED_OVER: [],
  CANCELLED: [],
}

function assertTransition(from: ClaimStatus, to: ClaimStatus) {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new ClaimError(`Không thể chuyển yêu cầu từ trạng thái ${from} sang ${to}.`)
  }
}
```

Ba dòng cuối của bảng — `REJECTED`, `HANDED_OVER`, `CANCELLED` đều là mảng rỗng — là cách viết ra câu "đây là trạng thái cuối, không đi đâu được nữa". Không có bảng này thì quy tắc ấy nằm rải rác trong sáu hàm khác nhau dưới dạng các câu `if`, và chỉ cần một hàm quên kiểm tra là một yêu cầu đã bàn giao có thể bị duyệt lại.

---

## 11.5 MVP và bản đầy đủ: cắt ở đâu, và vì sao

**MVP (Minimum Viable Product)** là phiên bản nhỏ nhất mà vẫn dùng được thật. Hai chữ dễ hiểu sai là "nhỏ nhất" và "dùng được thật", và người mới thường chỉ nhớ chữ đầu.

Phép thử tôi thấy hữu ích nhất: **MVP là phiên bản mà một người dùng thật đi hết được một vòng khép kín và nhận được giá trị**. Với LostLink, vòng khép kín là: có người nhặt được đồ → đăng lên → chủ nhân tìm thấy → nhận lại được. Bất cứ thứ gì nằm ngoài vòng đó, dù hay tới đâu, cũng không thuộc MVP.

Áp phép thử ấy vào danh sách mười lăm nhóm tính năng của đề bài, ta có đường cắt:

| Thuộc MVP | Không thuộc MVP | Vì sao cắt |
|---|---|---|
| Đăng tin báo mất và báo nhặt được | Form nhiều bước có hiệu ứng | Một form một trang đã đủ khép vòng |
| Danh sách tin có tìm kiếm và lọc | Cuộn vô hạn | Nút "xem thêm" khép vòng được |
| Trang chi tiết tin | Bản đồ trường tương tác | Tên vị trí bằng chữ đã đủ để tìm ra chỗ |
| Ghép nối và hiển thị gợi ý | Giải thích điểm số theo 6 thành phần | Gợi ý đúng thứ tự là đủ; giải thích làm sau |
| Luồng nhận lại đồ có mã bàn giao | Bảng vàng, điểm việc tốt, huy hiệu | Không có gamification thì đồ vẫn về tay chủ |
| Đăng nhập và 4 role | Đăng nhập bằng Google | Email và mật khẩu khép vòng được |
| Thông báo trong ứng dụng | Realtime bằng SSE, email, Telegram | Mở trang là thấy thông báo; realtime là tiện, không phải cần |
| Khu quản trị cho giám thị | Nhật ký thao tác, khảo sát, xuất CSV | Ba thứ này phục vụ vận hành, không phục vụ vòng khép kín |
| — | Mã QR dán tường | Cắt được, nhưng xem ghi chú bên dưới |

Cột thứ ba là cột quan trọng nhất, và nó là lý do bảng này tồn tại. Nếu bạn chỉ liệt kê hai cột đầu, bạn đang xếp hạng theo cảm giác. Khi có lý do viết ra, mỗi dòng trở thành một quyết định bảo vệ được — và cũng lật lại được, khi lý do không còn đúng.

Mã QR là ví dụ cho việc lật lại. Theo phép thử vòng khép kín, nó bị cắt: không có QR thì người ta vẫn gõ tên phòng vào form được. Nhưng quay lại nguyên tắc rút ra ở mục 11.1 — ma sát nằm ở phía người nhặt được — thì mã QR chính là thứ làm giảm ma sát ấy nhiều nhất, và nếu người nhặt được bỏ cuộc thì vòng khép kín không bao giờ bắt đầu. Vậy nên trong LostLink, QR được kéo ngược vào MVP. Đây là chỗ phép thử phải nhường cho phán đoán, và điều đáng học không phải là kết luận mà là việc **bạn nêu ra được phép thử, thấy nó cho kết quả sai, và nói được vì sao**.

Hệ thống bạn đang có trong tay ở thư mục `app/` không phải MVP — nó là bản đầy đủ, có đủ mười lăm nhóm tính năng. Nhưng nó được dựng theo đúng thứ tự trong bảng, và Phần 3 tới Phần 5 của cuốn sách này đi theo đúng thứ tự đó.

> **ĐÁNH ĐỔI.** Cắt xuống MVP có một cái giá ít ai nói: bản MVP nhìn nghèo nàn, và người đầu tiên xem nó thường thất vọng. Nếu bạn mang bản MVP đi thi hoặc đi thuyết phục thầy cô, bạn sẽ thua một bản demo đẹp mà không chạy. Cách xử lý không phải là bỏ MVP, mà là **chọn đúng thứ để làm đẹp trước**: một màn hình duy nhất — trang chi tiết tin hoặc trang chủ — làm tới nơi, còn lại để mộc. Một màn hình đẹp giữa những màn hình mộc đọc ra là "đang làm dở"; mọi màn hình đều mộc đọc ra là "chưa biết làm".

---

## 11.6 Tiêu chí nghiệm thu phải đo được

"Giao diện đẹp" không phải tiêu chí. Nó là ý kiến, và hai người sẽ có hai ý kiến khác nhau về cùng một màn hình, và không ai sai. Tiêu chí nghiệm thu là câu mà hai người bất kỳ, kiểm tra độc lập, sẽ cho ra cùng một kết luận.

Phép thử nhanh: **câu này kiểm được bằng máy, bằng đồng hồ bấm giây, hay bằng cách đếm không?** Nếu không thuộc ba loại đó, viết lại.

| Viết như thế này thì không đo được | Viết lại thành |
|---|---|
| Trang chủ tải nhanh | Trang chủ hiện xong nội dung chính dưới 2 giây trên kết nối 3G mô phỏng, đo bằng tab Network của trình duyệt với chế độ throttling "Slow 3G" |
| Giao diện đẹp | Mọi cặp chữ và nền đạt tỉ lệ tương phản tối thiểu 4,5:1; mọi nút bấm có vùng chạm tối thiểu 44×44 điểm ảnh |
| Tìm kiếm chính xác | Với bộ 30 cặp tin mẫu đã gắn nhãn sẵn, tin đúng nằm trong 3 gợi ý đầu ở ít nhất 24 cặp |
| Hệ thống an toàn | Người chưa đăng nhập mở thẳng `/admin` bị chuyển sang trang đăng nhập; gọi thẳng Server Action bằng công cụ dòng lệnh cũng bị từ chối |
| Không lộ thông tin cá nhân | Xem mã nguồn trang của một tin bằng "View Source" khi chưa đăng nhập, không tìm thấy chuỗi số điện thoại đầy đủ |
| Dùng được trên điện thoại | Ở khung nhìn rộng 360 điểm ảnh, không trang nào cuộn ngang được |
| Thông báo tới ngay | Từ lúc giám thị bấm duyệt tới lúc chuông trên máy học sinh đổi số, dưới 3 giây khi cả hai cùng nối vào một instance |
| Xuất file được | File CSV tải về mở bằng Excel trên Windows hiện đúng chữ "Bình nước" chứ không phải "BÃ¬nh nÆ°á»›c" |

Dòng cuối cùng đáng nói thêm, vì nó minh hoạ một điểm chung của những tiêu chí tốt: chúng thường được viết ra **sau khi ai đó đã gặp lỗi ấy một lần**. Không ai tự nhiên nghĩ ra chuyện phải kiểm tra tiếng Việt trong Excel. Người ta nghĩ ra sau khi gửi file cho thầy giáo và thầy gửi lại một ảnh chụp màn hình đầy ký tự lạ. Trong LostLink, bài học đó nằm ngay ở đầu file xuất CSV:

```ts
// src/app/api/export/route.ts
/**
 * Hai chi tiết dễ sai với tiếng Việt trong Excel:
 *   1. Phải thêm BOM (Byte Order Mark) ở đầu file, nếu không Excel trên Windows
 *      đọc UTF-8 thành ký tự rác: "Bình nước" thành "BÃ¬nh nÆ°á»›c".
 *   2. Trường có chứa dấu phẩy, dấu ngoặc kép hoặc xuống dòng phải được bọc
 *      trong dấu ngoặc kép, và dấu ngoặc kép bên trong phải nhân đôi.
 */
```

Vì vậy hãy coi danh sách tiêu chí nghiệm thu là một tài liệu **sống**. Mỗi lần một lỗi lọt tới người dùng thật, bạn thêm một dòng vào đó. Sau một năm, danh sách ấy là thứ giá trị nhất trong toàn bộ hồ sơ dự án — nó là trí nhớ của nhóm, viết dưới dạng máy kiểm được.

> **GÕ GÌ, GÕ Ở ĐÂU.** Để tự đo tiêu chí "dưới 2 giây trên 3G": mở trang cần đo trong Chrome, nhấn `F12` để mở DevTools, chọn tab `Network`, ở ô chọn tốc độ mạng chọn `Slow 3G`, rồi nhấn `Ctrl + Shift + R` để tải lại bỏ qua cache. Con số cần nhìn nằm ở dòng cuối cùng của tab đó, mục `DOMContentLoaded`. Làm ba lần và lấy số lớn nhất, đừng lấy số nhỏ nhất — người dùng của bạn cũng không được chọn lần tải may mắn.

### Tiêu chí phi chức năng

Ngoài tiêu chí cho từng tính năng, cần một nhóm tiêu chí áp cho toàn hệ thống. Đây là nhóm hay bị quên vì nó không thuộc về màn hình nào cả.

Về hiệu năng: trang danh sách trả về tối đa 48 tin một lần — con số này có thật trong `itemFilterSchema` — và mọi truy vấn cho một trang phải nằm trong số lần gọi database đếm được, không có vòng lặp gọi database.

Về khả năng dùng: mọi chức năng chính đi được bằng bàn phím, và vòng focus phải nhìn thấy rõ. Về ngôn ngữ: mọi câu hiện ra cho người dùng viết bằng tiếng Việt tự nhiên, không có chuỗi tiếng Anh lọt ra, và không có thông báo lỗi kiểu `Error: P2002`.

Về bảo mật: mọi thao tác thay đổi dữ liệu đều kiểm tra quyền ở server, và mọi thao tác quan trọng để lại một dòng nhật ký. Về dữ liệu: không xoá cứng những bản ghi có giá trị lịch sử — trong LostLink, một tin đã bàn giao xong thì không xoá được, chỉ lưu trữ được, và quy tắc ấy nằm ngay trong `deleteItemAction`.

---

## 11.7 Những thứ cố ý không làm

Đây là mục mà phần lớn tài liệu đặc tả bỏ qua, và là mục có giá trị lâu nhất. Lý do rất thực dụng: sáu tháng nữa sẽ có người — có khi là chính bạn — hỏi "sao không làm chức năng chat trong app cho tiện?". Nếu không có danh sách này, cuộc tranh luận ấy sẽ diễn ra lại từ đầu, và lần này không còn ai nhớ các lập luận cũ.

**Không có chat riêng giữa hai người dùng.** Lý do không phải là khó làm. Một hệ thống chat trong trường học là một hệ thống cần kiểm duyệt nội dung, cần cơ chế báo cáo quấy rối, và cần người ngồi xử lý báo cáo đó. Nhà trường không có người làm việc ấy. Thay vào đó, hai bên liên hệ qua số điện thoại — chỉ hiện sau khi đã xác nhận ghép nối — hoặc gặp nhau ở văn phòng giám thị. Đây là quyết định về **trách nhiệm vận hành**, không phải về kỹ thuật.

**Không có tiền thưởng cho người trả lại đồ.** Ý tưởng này nghe hợp lý và nó phá hỏng đúng thứ dự án muốn xây. Khi trả lại đồ có giá tiền, người ta bắt đầu tính toán món nào đáng trả; và tệ hơn, xuất hiện động cơ để "nhặt được" những món chưa thật sự bị mất. Hệ thống điểm việc tốt trong LostLink cố tình không quy đổi được ra bất cứ thứ gì có giá.

**Không đăng nhập bằng số điện thoại và mã OTP.** Về mặt trải nghiệm thì đây là cách hợp với học sinh nhất. Về mặt vận hành, mỗi tin nhắn OTP tốn tiền thật, và ngân sách của dự án này là con số không. Chương 45 sẽ nói kỹ về chuyện tiền.

**Không làm ứng dụng cài đặt cho điện thoại.** Một web app cài được lên màn hình chính đã giải quyết chín mươi phần trăm nhu cầu, còn một ứng dụng thật phải qua kiểm duyệt của hai cửa hàng, cần tài khoản nhà phát triển trả phí hằng năm, và mỗi lần sửa lỗi phải chờ duyệt.

**Không tìm kiếm bằng ảnh.** So khớp hai bức ảnh để biết có phải cùng một cái bình nước hay không là bài toán nặng và không đáng tin ở điều kiện ánh sáng hành lang. Ghép nối trong LostLink chạy bằng chữ, và Chương 23 với 24 sẽ cho thấy chữ đi được xa tới đâu khi xử lý tiếng Việt cho tử tế.

**Không phục vụ nhiều trường trong cùng một hệ thống.** Mỗi trường dựng một bản riêng. Làm hệ thống nhiều trường nghĩa là mọi truy vấn đều phải kèm điều kiện lọc theo trường, và chỉ cần quên một chỗ là dữ liệu trường này lọt sang trường kia. Rủi ro ấy không đáng đánh đổi với một tính năng chưa ai cần.

**Không làm realtime đúng nghĩa trên nhiều instance.** Đây là giới hạn được chấp nhận có ý thức, và nó được ghi thẳng vào code chứ không giấu đi:

```ts
// src/server/notifications/bus.ts
/**
 * GIỚI HẠN cần nói rõ: bus nằm trong RAM của một tiến trình. Trên Vercel với
 * nhiều instance, một thông báo phát ở instance A không tới được client đang
 * nối vào instance B. Client vẫn nhận được nhờ cơ chế poll dự phòng ở
 * `useNotifications`, chỉ là chậm hơn vài giây. Muốn realtime thật ở nhiều
 * instance thì thay bus này bằng Redis pub/sub.
 */
```

Đoạn comment ấy là mẫu mực của cách ghi một giới hạn: nói rõ nó là gì, nói rõ hậu quả người dùng cảm nhận được, và nói rõ đường đi khi cần sửa. Người đọc code sau bạn không phải đoán xem đây là thiếu sót hay là lựa chọn.

> **TỪ HỆ THỐNG THẬT.** Cùng một giới hạn được thừa nhận hai lần, ở hai đầu của hệ thống: một lần ở server trong `src/server/notifications/bus.ts`, một lần ở client trong `src/components/layout/notification-bell.tsx`, nơi có thêm một vòng poll sáu mươi giây làm lưới an toàn. Đó là hình dạng thật của một quyết định thiết kế tốt: nó không chỉ được viết trong tài liệu, nó để lại vết ở cả hai phía của ranh giới mà nó ảnh hưởng tới.

---

## 11.8 Đặc tả sống ở đâu sau khi viết xong

Một đặc tả nằm trong file Word sẽ lệch khỏi code sau đúng hai tuần. Không phải vì ai đó lười, mà vì code thay đổi mỗi ngày còn file Word thì không.

Cách xử lý trong dự án này gồm hai tầng. Tầng thứ nhất là một file duy nhất giữ vai trò nguồn sự thật cho những quyết định lớn — trong repository của LostLink, đó là `_meta/PROJECT_BRIEF.md`, và nó mở đầu bằng đúng một câu: *"Mọi lane phải bám vào file này. Nếu file khác mâu thuẫn với file này, file này thắng."* Một câu như vậy nghe thừa cho tới lần đầu tiên hai tài liệu nói hai điều khác nhau và không ai biết theo cái nào.

Tầng thứ hai là đưa những phần đặc tả **định lượng được** vào thẳng trong code, ở một chỗ có tên. Trọng số của sáu thành phần điểm ghép nối là một đặc tả nghiệp vụ hoàn chỉnh, và nó sống trong code:

```ts
// src/config/site.ts
/** Trọng số của sáu thành phần điểm ghép nối. Tổng đúng bằng 1. */
export const MATCH_WEIGHTS = {
  category: 0.22,
  color: 0.13,
  keyword: 0.3,
  location: 0.15,
  time: 0.12,
  brand: 0.08,
} as const

export const MATCH_WEIGHT_LABELS: Record<keyof typeof MATCH_WEIGHTS, string> = {
  category: 'Cùng loại đồ',
  color: 'Cùng màu',
  keyword: 'Mô tả trùng từ khoá',
  location: 'Vị trí gần nhau',
  time: 'Thời gian hợp lý',
  brand: 'Cùng hãng, cùng model',
}
```

Sáu con số ở khối trên là câu trả lời cho câu hỏi "hệ thống coi trọng điều gì khi đoán hai tin là cùng một món đồ". Từ khoá trong mô tả nặng nhất với 0,3; loại đồ đứng thứ hai với 0,22; hãng sản xuất nhẹ nhất với 0,08 vì phần lớn món đồ trong trường không có hãng. Bảng nhãn ngay bên dưới tồn tại vì một lý do thuộc về đặc tả chứ không thuộc về kỹ thuật: giao diện phải giải thích được cho học sinh vì sao hệ thống nghĩ hai tin này khớp nhau, và giải thích ấy phải bằng tiếng Việt, chứ không phải bằng chữ `keyword: 0.3`.

Hai tầng ấy cộng lại cho một tính chất đáng quý: khi đặc tả đổi, có đúng một chỗ phải sửa, và chỗ đó nằm trong Git nên nó có lịch sử. Bạn tra được ai đổi ngưỡng gợi ý từ 0,5 xuống 0,42, đổi vào ngày nào, và commit ấy nói gì.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng một nhà hàng có công thức món ăn dán trên tường bếp thay vì cất trong đầu bếp trưởng. Ai vào bếp cũng nấu ra cùng một vị. Khi cần chỉnh mặn nhạt, người ta sửa tờ giấy trên tường và mọi người đều thấy. Còn nếu công thức chỉ nằm trong đầu một người, thì hôm bếp trưởng nghỉ ốm, nhà hàng nấu ra một món khác — mà không ai biết là nó đã khác.

---

## 11.9 Tự kiểm tra

1. Ba nhóm câu trong một đề bài là gì? Nêu một câu thuộc mỗi nhóm, lấy từ đề bài LostLink.
2. Ràng buộc ẩn là gì, và vì sao nó nguy hiểm hơn hai loại kia? Kể hai ràng buộc ẩn của LostLink.
3. Ba câu hỏi biến một mong muốn thành đặc tả là gì, và vì sao phải hỏi theo đúng thứ tự đó?
4. Áp ba câu hỏi ấy vào câu "hệ thống gửi thông báo cho người dùng". Viết ra câu trả lời của bạn.
5. Vì sao trong LostLink máy chỉ gợi ý ghép nối chứ không tự quyết định? Nêu nguyên tắc chung rút ra được.
6. Một user story gồm ba mảnh. Mảnh nào hay bị bỏ nhất, và bỏ nó thì bạn mất khả năng gì?
7. Vì sao bảng story của LostLink có tới chín story thuộc về học sinh? Nếu bảng ấy đảo ngược thì hệ thống sẽ ra sao?
8. `ROLE_RANK` là thang chứ không phải tập quyền rời rạc. Nêu một yêu cầu mà thang này không diễn đạt được.
9. Một use case đầy đủ gồm sáu phần. Phần nào chiếm nhiều công viết nhất, và vì sao?
10. Trong UC-01, bước 9d nói về chuyện gì? Vì sao bước ấy chỉ hiện ra khi ngồi viết use case?
11. Vì sao mảng rỗng ở ba dòng cuối của `ALLOWED_TRANSITIONS` lại quan trọng?
12. Phép thử "vòng khép kín" của MVP là gì? Áp nó vào tính năng bảng vàng và giải thích kết quả.
13. Mã QR bị phép thử MVP cắt nhưng cuối cùng vẫn được giữ. Lập luận nào lật lại quyết định đó?
14. Viết lại ba tiêu chí sau cho đo được: "thông báo hoạt động tốt", "form dễ dùng", "hệ thống ổn định".
15. Vì sao danh sách tiêu chí nghiệm thu phải là tài liệu sống? Điều gì kích hoạt việc thêm một dòng mới?
16. Kể ba thứ LostLink cố ý không làm, và với mỗi thứ nêu lý do thuộc loại nào: kỹ thuật, vận hành, hay ngân sách?
17. Vì sao đưa `MATCH_WEIGHTS` vào code lại là một cách giữ đặc tả tốt hơn để nó trong file Word?

---

## 11.10 Prompt cho chương này

### Prompt 1 — Biến một đoạn mô tả thành bảng user story có nghiệm thu

```text
# ROLE
Bạn là business analyst đã làm nhiều dự án phần mềm cho trường học Việt Nam,
quen viết đặc tả cho lập trình viên mới vào nghề đọc và làm theo được ngay.

# CONTEXT
Dự án: LostLink School — web + QR giúp học sinh báo mất đồ, người nhặt được
đăng đồ, hệ thống ghép nối hai bên và đưa đồ về đúng chủ. Dùng trong trường
THCS/THPT Việt Nam.
Hệ thống có đúng bốn role, xếp theo thang quyền tăng dần:
STUDENT < TEACHER < SUPERVISOR < ADMIN. Vai trên có mọi quyền của vai dưới.
Người dùng chính là học sinh 12–18 tuổi, dùng điện thoại, mạng chậm.
Máy chỉ gợi ý ghép nối; người xác nhận. Giám thị là người duyệt việc trao đồ.

# GOAL
Viết bảng user story cho toàn hệ thống. Kết quả cuối cùng là một bảng Markdown
có 5 cột: mã story, vai, "tôi muốn", "để", và tiêu chí nghiệm thu.

# CONSTRAINTS
- Đúng 16 story, trong đó ít nhất 8 story thuộc vai STUDENT
- Mỗi vai phải có ít nhất 1 story
- Không viết story cho tính năng chat riêng, tiền thưởng, hay ứng dụng cài đặt
  trên điện thoại — ba thứ này đã bị loại khỏi phạm vi dự án
- Tiêu chí nghiệm thu không được chứa các từ: đẹp, nhanh, tiện, dễ dùng, ổn định
- Toàn bộ nội dung bằng tiếng Việt; thuật ngữ kỹ thuật giữ nguyên tiếng Anh

# RULES
1. Cột "tôi muốn" viết bằng động từ chỉ hành động của người dùng, không phải
   hành động của hệ thống.
2. Cột "để" phải nói lợi ích của người dùng, không được lặp lại cột "tôi muốn".
3. Mỗi tiêu chí nghiệm thu phải kiểm được bằng một trong ba cách: đo bằng máy,
   bấm đồng hồ, hoặc đếm. Ghi rõ cách kiểm ngay trong câu.
4. Ít nhất 4 tiêu chí nghiệm thu phải mô tả trường hợp xấu (người dùng làm sai,
   dữ liệu thiếu, hoặc thao tác bị từ chối), không phải trường hợp thuận lợi.
5. Mã story đánh từ S1 tới S16, không nhảy số.

# OUTPUT
Trả về đúng một bảng Markdown 5 cột, không kèm lời dẫn, không kèm phần giải
thích trước hay sau bảng. Không dùng emoji.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đếm lại: đúng 16 dòng, mã từ S1 tới S16
- [ ] Đếm lại số story của vai STUDENT, phải từ 8 trở lên
- [ ] Mỗi vai trong bốn vai đều xuất hiện ít nhất một lần
- [ ] Không có từ nào trong danh sách cấm ở cột nghiệm thu
- [ ] Đếm được ít nhất 4 tiêu chí mô tả trường hợp xấu
- [ ] Không có story nào thuộc ba tính năng đã bị loại khỏi phạm vi
```

**Vì sao prompt này viết như vậy.** Dòng "ít nhất 8 story thuộc vai STUDENT" là dòng đắt nhất trong CONSTRAINTS, và lý do nằm ở một thói quen rất bền của mô hình: khi được yêu cầu viết story cho một hệ thống có admin, nó phân bố đều cho các vai, thường ra bốn story mỗi vai. Kết quả đọc thì cân đối mà lại mô tả sai trọng tâm sản phẩm. Ba từ bị cấm ở cột nghiệm thu — đẹp, nhanh, tiện — được liệt kê thẳng ra thay vì nói chung chung "phải đo được", vì một chỉ dẫn trừu tượng dễ bị hiểu là gợi ý còn một danh sách từ cấm thì kiểm được từng chữ, và gạch kiểm tương ứng trong EVALUATION biến nó thành việc soát chứ không phải việc nhớ. RULES số 4 tồn tại vì nhánh xấu là chỗ tốn công code nhất mà lại là chỗ mô hình bỏ qua đầu tiên; đặt hạn mức bốn dòng buộc nó phải nghĩ về chuyện người dùng làm sai. Cuối cùng, việc nêu tên ba tính năng **không** làm là cách chặn trước một kiểu trả lời rất hay gặp: mô hình thấy đây là hệ thống kết nối hai người nên tự thêm chức năng nhắn tin, và bạn nhận về một bảng story cho một sản phẩm khác.

### Prompt 2 — Viết use case đầy đủ cho một luồng nhiều bước

```text
# ROLE
Bạn là kỹ sư phần mềm chuyên viết đặc tả luồng nghiệp vụ, cẩn thận với nhánh
lỗi và với các trạng thái trung gian.

# CONTEXT
Dự án LostLink School. Luồng cần đặc tả: học sinh nhận lại một món đồ mà người
khác đã nhặt được và đăng lên hệ thống.
Dữ kiện đã chốt, không được đổi:
- Một tin nhặt được có thể có nhiều người cùng nhận là chủ.
- Giám thị là người duyệt. Máy không tự duyệt trong bất kỳ trường hợp nào.
- Sau khi duyệt, hệ thống sinh một mã bàn giao gồm 6 chữ số. Giám thị chỉ trao
  đồ sau khi gõ đúng mã mà người nhận đọc cho.
- Một yêu cầu đi qua các trạng thái: PENDING, VERIFYING, APPROVED, REJECTED,
  HANDED_OVER, CANCELLED. Ba trạng thái cuối là trạng thái kết thúc.
- Khi một yêu cầu được duyệt, mọi yêu cầu khác cho cùng món đồ bị từ chối.
- Người đăng tin không được gửi yêu cầu nhận cho chính tin của mình.
- Hai giám thị có thể cùng mở một yêu cầu và cùng bấm duyệt gần như đồng thời.

# GOAL
Viết use case UC-02 đầy đủ, đủ chi tiết để một người khác dựng được đủ các màn
hình và các thông báo từ nó mà không phải hỏi lại.

# CONSTRAINTS
- Cấu trúc đúng sáu phần, đúng thứ tự: Tên · Actor · Điều kiện trước ·
  Luồng chính · Luồng phụ · Luồng lỗi
- Luồng chính đánh số liên tục từ 1, mỗi bước đúng một câu
- Luồng phụ và luồng lỗi đánh số theo bước gốc, dạng 4a, 9b
- Không mô tả giao diện (màu sắc, vị trí nút); chỉ mô tả hành vi
- Không nhắc tên bảng database hay tên hàm; đây là tài liệu nghiệp vụ
- Tiếng Việt, thuật ngữ kỹ thuật giữ nguyên tiếng Anh

# RULES
1. Mỗi bước phải chỉ rõ ai làm: học sinh, giám thị, hay hệ thống.
2. Mỗi bước do hệ thống làm phải nói rõ cái gì thay đổi về trạng thái.
3. Phải có ít nhất 5 nhánh ở luồng lỗi, trong đó bắt buộc có nhánh cho:
   nhập sai mã bàn giao, người đăng tin tự gửi yêu cầu, và hai giám thị cùng
   duyệt một yêu cầu.
4. Mỗi nhánh lỗi phải nói rõ hệ thống trả lời gì cho người dùng và trạng thái
   nào được giữ nguyên.
5. Sau phần luồng lỗi, thêm một bảng hai cột liệt kê mọi chuyển trạng thái hợp
   lệ: từ trạng thái nào sang trạng thái nào.

# OUTPUT
Trả về đúng một tài liệu Markdown theo sáu phần đã nêu, cộng bảng chuyển trạng
thái ở cuối. Không kèm lời dẫn, không kèm phần tóm tắt.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đủ sáu phần, đúng thứ tự
- [ ] Mọi bước đều chỉ rõ chủ thể hành động
- [ ] Đếm lại: luồng lỗi có ít nhất 5 nhánh, và có đủ 3 nhánh bắt buộc
- [ ] Bảng chuyển trạng thái không cho phép đi ra khỏi REJECTED, HANDED_OVER,
      CANCELLED
- [ ] Không có câu nào mô tả màu sắc, vị trí nút, hay tên hàm
```

**Vì sao prompt này viết như vậy.** Câu "hai giám thị có thể cùng mở một yêu cầu và cùng bấm duyệt gần như đồng thời" nằm trong CONTEXT chứ không nằm trong RULES là có chủ ý: nó là một **dữ kiện về thế giới**, và đặt nó ở CONTEXT buộc mô hình phải tự suy ra hệ quả thay vì chép lại một yêu cầu. Nếu bỏ câu ấy đi, bạn nhận về một use case sạch sẽ mô tả đúng trường hợp mọi thứ diễn ra tuần tự — và đó chính là use case dẫn tới một hệ thống trao nhầm đồ. Việc cấm nhắc tên bảng database và tên hàm giữ cho tài liệu này ở đúng tầng của nó: giám thị và thầy hiệu phó phải đọc được và nói được "chỗ này sai rồi", mà họ không đọc được `db.claim.updateMany`. RULES số 5 yêu cầu một bảng chuyển trạng thái ở cuối vì đó là chỗ mâu thuẫn lộ ra: nếu luồng chính và bảng không khớp nhau, bạn nhìn thấy ngay, còn nếu chỉ có văn xuôi thì mâu thuẫn nằm im tới lúc code.

### Prompt 3 — Viết lại tiêu chí nghiệm thu cho đo được

```text
# ROLE
Bạn là QA lead khó tính, có thói quen từ chối mọi tiêu chí nghiệm thu mà hai
người kiểm độc lập có thể cho ra hai kết luận khác nhau.

# CONTEXT
Dự án LostLink School — web app Next.js chạy trên điện thoại là chính, người
dùng là học sinh trung học ở Việt Nam, mạng thường chậm.
Ràng buộc đã biết của hệ thống:
- Trang danh sách trả tối đa 48 tin mỗi lần gọi.
- Hệ thống hiển thị tối đa 8 gợi ý ghép nối cho mỗi tin.
- Ảnh tải lên tối đa 6 MB, tối đa 5 ảnh cho một tin.
- Số điện thoại chỉ hiện đầy đủ cho người đăng tin, cho giám thị trở lên, và
  cho người đã được xác nhận ghép nối.
Dưới đây là danh sách tiêu chí do một bạn mới viết, tất cả đều chưa đo được:
1. Trang chủ tải nhanh
2. Giao diện đẹp và hiện đại
3. Tìm kiếm cho kết quả chính xác
4. Hệ thống bảo mật
5. Không lộ thông tin cá nhân
6. Dùng được trên điện thoại
7. Thông báo tới ngay lập tức
8. Xuất file Excel được
9. Form báo mất đồ dễ dùng
10. Hệ thống chạy ổn định

# GOAL
Viết lại cả 10 tiêu chí thành dạng đo được. Kết quả cuối cùng là một bảng ba
cột: tiêu chí gốc, tiêu chí viết lại, cách kiểm.

# CONSTRAINTS
- Giữ nguyên thứ tự 10 dòng, không gộp, không bỏ dòng nào
- Mỗi tiêu chí viết lại phải chứa ít nhất một con số cụ thể
- Không được dùng các từ: đẹp, nhanh, tiện, hiện đại, ổn định, mượt, tốt
- Không bịa ra con số về quy mô người dùng, doanh thu hay hiệu năng production
- Cột "cách kiểm" phải là thao tác một người làm được trong dưới 5 phút

# RULES
1. Con số trong tiêu chí phải lấy từ ràng buộc đã cho ở CONTEXT khi có thể;
   chỉ đặt số mới khi CONTEXT không nói tới.
2. Cột "cách kiểm" phải nêu công cụ cụ thể: tên tab của DevTools, tên lệnh
   terminal, hoặc thao tác thủ công mô tả từng bước.
3. Tiêu chí về bảo mật và về thông tin cá nhân phải kiểm được từ phía người
   dùng bên ngoài, không được giả định người kiểm có quyền admin.
4. Với tiêu chí liên quan tới tiếng Việt, phải nêu một chuỗi ví dụ cụ thể để
   so sánh trước và sau.
5. Nếu một tiêu chí gốc thật ra chứa hai yêu cầu khác nhau, tách thành hai câu
   trong cùng một ô, đánh dấu (a) và (b).

# OUTPUT
Trả về đúng một bảng Markdown ba cột và đúng 10 dòng. Không kèm lời dẫn, không
kèm ghi chú cuối bảng.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đúng 10 dòng, đúng thứ tự tiêu chí gốc
- [ ] Mỗi ô ở cột 2 đều có ít nhất một con số
- [ ] Không còn từ nào trong danh sách cấm
- [ ] Mọi con số hoặc lấy từ CONTEXT, hoặc là ngưỡng kiểm được, không phải số
      bịa về quy mô
- [ ] Cột 3 nêu được công cụ hoặc thao tác cụ thể, không viết chung chung
      "kiểm tra lại"
```

**Vì sao prompt này viết như vậy.** Điểm mấu chốt của prompt này là dán **cả bốn ràng buộc đã biết** vào CONTEXT trước khi giao việc. Không có chúng, mô hình sẽ tự nghĩ ra con số — "tải dưới 1 giây", "hỗ trợ 10.000 người dùng đồng thời" — và bạn nhận về một bảng tiêu chí trông rất chuyên nghiệp mà không dính gì tới hệ thống thật; RULES số 1 nói thẳng "lấy từ CONTEXT khi có thể" để đóng đúng lỗ hổng đó. Ràng buộc "không bịa số về quy mô, doanh thu hay hiệu năng production" viết ra vì đây là kiểu bịa khó phát hiện nhất: con số nghe hợp lý, không ai kiểm, và nó đi thẳng vào báo cáo dự thi của bạn. RULES số 3 buộc góc nhìn của người kiểm phải là người ngoài, vì một tiêu chí bảo mật kiểm bằng tài khoản admin thì luôn đạt và không nói lên điều gì. Và RULES số 5 xử lý một chuyện rất hay xảy ra khi viết lại tiêu chí: câu "không lộ thông tin cá nhân" thật ra chứa hai yêu cầu tách rời — không hiện trên màn hình, và không có trong dữ liệu gửi xuống trình duyệt — mà nếu gộp làm một thì bạn sẽ chỉ kiểm cái đầu tiên.

---

## 11.11 Nếu bị kẹt

**Không biết bắt đầu từ đâu khi cầm một đề bài mới.** Bắt đầu bằng việc đếm actor. Viết ra danh sách những người khác nhau sẽ chạm vào hệ thống, gộp những người làm cùng một việc, và bạn có danh sách role. Từ role suy ra story, từ story suy ra use case. Thứ tự này không bao giờ sai.

**Viết story mãi mà thấy nó cứ giống mô tả tính năng.** Dấu hiệu là cột "tôi muốn" đang chứa hành động của hệ thống chứ không phải của người. "Tôi muốn hệ thống gửi email" là mô tả tính năng; "tôi muốn biết ngay khi có người nhặt được đồ của mình" mới là story. Phép thử: bỏ chữ "hệ thống" ra khỏi câu, nếu câu vô nghĩa thì bạn đang viết nhầm loại.

**Không phân biệt được đâu là MVP đâu là không.** Vẽ vòng khép kín ra giấy: người dùng bắt đầu từ đâu, đi qua những bước nào, kết thúc ở đâu với giá trị gì. Mọi tính năng không nằm trên vòng ấy đều bị cắt trong lần cắt đầu tiên. Rồi mới xét lại từng cái bị cắt xem nó có làm vòng không bắt đầu được hay không — đó là bài học của mã QR ở mục 11.5.

**Đặc tả viết xong rồi mà mỗi người trong nhóm hiểu một kiểu.** Gần như luôn là do thiếu tiêu chí nghiệm thu. Lấy đúng cái câu đang bị hiểu hai kiểu và hỏi: hai người kiểm độc lập có ra cùng kết luận không? Nếu không, viết lại theo mục 11.6.

**Người dùng thật nói một đằng, đề bài nói một nẻo.** Người dùng thật thắng, nhưng bạn không được tự ý sửa đề bài. Ghi lại mâu thuẫn thành một dòng, mang đi hỏi người viết đề bài, và cập nhật nguồn sự thật sau khi có câu trả lời. Sửa lặng lẽ là cách chắc chắn nhất để hai tháng sau có hai phiên bản đặc tả cùng tồn tại.

**Danh sách "cố ý không làm" bị nhóm phản đối.** Đó là dấu hiệu tốt, không phải dấu hiệu xấu — nghĩa là mọi người đang đọc nó. Yêu cầu người phản đối viết ra lợi ích cụ thể và chi phí cụ thể của tính năng đó. Phần lớn cuộc tranh luận kết thúc ngay ở bước viết chi phí ra.

**Muốn đọc thêm.** Hai cuốn đáng đọc khi bạn đã dựng xong bản đầu tiên chứ không phải trước đó: *User Story Mapping* của Jeff Patton cho phần story, và *Writing Effective Use Cases* của Alistair Cockburn cho phần use case. Đọc trước khi có dự án thật thì chúng chỉ là lý thuyết; đọc sau khi đã bị một đặc tả mơ hồ hành cho một lần thì mỗi trang đều có chỗ để so.

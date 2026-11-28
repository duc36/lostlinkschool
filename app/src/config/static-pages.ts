/**
 * src/config/static-pages.ts — nội dung của các trang tĩnh.
 *
 * Bốn trang giới thiệu, hướng dẫn, quy định và quyền riêng tư có cùng một bố
 * cục và chỉ khác nội dung. Thay vì bốn file `.tsx` gần giống nhau — thứ dẫn
 * tới chuyện sửa một trang quên ba trang kia — nội dung nằm ở đây dưới dạng
 * dữ liệu, và một file page duy nhất render chúng.
 *
 * Đánh đổi cần nói rõ: cách này chỉ hợp khi các trang thật sự cùng bố cục. Khi
 * một trang cần thêm biểu đồ hay form riêng, hãy tách nó ra file riêng thay vì
 * nhồi thêm trường vào cấu trúc dưới đây.
 */

export type StaticSection = {
  heading: string
  paragraphs?: string[]
  list?: string[]
  numbered?: string[]
  callout?: { tone: 'info' | 'warn' | 'good'; text: string }
}

export type StaticPage = {
  slug: string
  title: string
  eyebrow: string
  lead: string
  updatedAt: string
  sections: StaticSection[]
}

export const STATIC_PAGES: StaticPage[] = [
  {
    slug: 'gioi-thieu',
    title: 'LostLink School là gì',
    eyebrow: 'Giới thiệu',
    lead: 'Một hệ thống nhỏ giải quyết một vấn đề rất cụ thể: trong trường, người mất đồ và người nhặt được đồ không tìm thấy nhau.',
    updatedAt: '2026-08-28',
    sections: [
      {
        heading: 'Vấn đề bắt đầu từ đâu',
        paragraphs: [
          'Mỗi tuần trong trường có hàng chục món đồ đổi chỗ mà không ai muốn: cái máy tính bỏ quên trên bàn cuối tiết, chiếc áo khoác treo ở lan can, bình nước để lại ở căn tin. Phần lớn trong số đó không mất hẳn — chúng đang nằm trong cặp của một bạn khác, hoặc trong ngăn kéo văn phòng giám thị.',
          'Thứ thiếu không phải lòng tốt. Người nhặt được thường muốn trả lại, nhưng không biết trả cho ai. Người mất đồ thì đi hỏi vòng quanh, dán giấy lên bảng tin, rồi bỏ cuộc sau hai ngày. Cuốn sổ ghi đồ thất lạc ở văn phòng chỉ có bác bảo vệ đọc được, và chỉ khi có người tới hỏi đúng lúc.',
          'LostLink School lấp đúng khoảng trống đó: một chỗ chung để cả hai bên cùng ghi lại, và một cơ chế tự động nối họ với nhau.',
        ],
      },
      {
        heading: 'Hệ thống làm gì, và không làm gì',
        paragraphs: [
          'Hệ thống nhận mô tả từ hai phía, chuẩn hoá tiếng Việt, so khớp theo từ khoá, loại đồ, màu sắc, vị trí và thời gian, rồi chấm một điểm giống nhau. Khi điểm vượt ngưỡng, cả hai bên nhận thông báo.',
          'Hệ thống không tự quyết định trao đồ cho ai. Máy chỉ gợi ý; giám thị đọc câu trả lời xác minh và quyết định. Bước bàn giao cuối cùng cần một mã sáu số mà chỉ người được duyệt mới có.',
        ],
        callout: {
          tone: 'info',
          text: 'Nguyên tắc xuyên suốt: máy làm việc đối chiếu, người làm việc quyết định. Đảo ngược hai vai trò đó là cách nhanh nhất để một hệ thống tốt gây ra hậu quả xấu.',
        },
      },
      {
        heading: 'Bốn mục tiêu ban đầu',
        list: [
          'Giảm số món đồ không bao giờ tìm lại được.',
          'Rút thời gian xử lý xuống dưới 48 giờ kể từ lúc đăng tin.',
          'Thay cuốn sổ giấy ở văn phòng bằng dữ liệu tra cứu được.',
          'Làm cho việc trả lại đồ nhặt được trở thành một thứ nhìn thấy được, thay vì một việc tử tế thầm lặng.',
        ],
      },
      {
        heading: 'Ai dùng, và dùng như thế nào',
        paragraphs: [
          'Học sinh là người dùng chính: báo mất, báo nhặt được, quét mã QR ở nơi mình đang đứng. Giáo viên chủ nhiệm theo dõi tình hình lớp mình. Giám thị xử lý yêu cầu nhận đồ và giữ kho đồ thất lạc. Ban quản lý cơ sở vật chất đọc bản đồ điểm nóng để quyết định đặt tủ ở đâu.',
          'Không ai bắt buộc phải có tài khoản mới đăng tin được. Nhưng có tài khoản thì mới nhận được thông báo, mới gửi yêu cầu nhận đồ, và tên mới lên được Bảng vàng trung thực.',
        ],
      },
    ],
  },
  {
    slug: 'huong-dan',
    title: 'Hướng dẫn sử dụng',
    eyebrow: 'Hướng dẫn',
    lead: 'Ba việc hay làm nhất, mỗi việc chưa tới hai phút.',
    updatedAt: '2026-08-28',
    sections: [
      {
        heading: 'Khi bạn mất đồ',
        numbered: [
          'Mở trang "Tôi bị mất đồ" từ thanh menu, hoặc bấm nút lớn ở trang chủ.',
          'Đặt tên món đồ như đang kể cho bạn cùng lớp. "Máy tính Casio FX-580VN X" tốt hơn "máy tính".',
          'Mô tả kỹ phần người khác nhìn thấy được: màu, kích thước, hình dán, vết xước. Càng chi tiết, hệ thống càng dễ nhận ra.',
          'Ghi riêng một dấu hiệu chỉ bạn mới biết vào ô "Dấu hiệu riêng". Đây là ô giám thị dùng để xác minh sau này.',
          'Chọn nơi bạn nghi làm rơi và thời điểm gần đúng. Không nhớ chính xác cũng không sao, hệ thống có tính tới sai số.',
          'Gửi tin. Nếu có tin nhặt được nào khớp, bạn thấy ngay ở màn hình kế tiếp.',
        ],
      },
      {
        heading: 'Khi bạn nhặt được đồ',
        numbered: [
          'Nếu đang đứng ngay tại chỗ, tìm tờ giấy dán tường có mã QR và quét nó. Địa điểm sẽ được điền sẵn.',
          'Chụp một tấm ảnh món đồ. Ảnh giúp chủ nhân nhận ra ngay, nhanh hơn mọi lời mô tả.',
          'Mô tả ngắn, và cho biết bạn đang giữ hay đã nộp văn phòng.',
          'Nộp văn phòng giám thị là cách an toàn nhất. Bạn cũng được cộng gấp đôi điểm việc tốt.',
        ],
        callout: {
          tone: 'good',
          text: 'Đừng ngại đăng những món có vẻ không đáng giá. Cái thước kẻ có ghi tên với bạn là chuyện nhỏ, nhưng với chủ nhân của nó thì đó là món quà của một người đã mất.',
        },
      },
      {
        heading: 'Khi bạn thấy món đồ của mình trong danh sách',
        numbered: [
          'Mở tin đó ra, xem kỹ ảnh và mô tả trước khi làm gì.',
          'Bấm "Đây là đồ của tôi" và trả lời các câu xác minh. Trả lời cụ thể, nhất là câu hỏi về dấu hiệu riêng.',
          'Chờ giám thị duyệt. Bạn nhận được thông báo, kèm một mã bàn giao gồm sáu chữ số.',
          'Mang mã đó tới văn phòng. Đọc mã cho giám thị, giám thị nhập vào hệ thống rồi trao đồ cho bạn.',
        ],
        callout: {
          tone: 'warn',
          text: 'Đừng đọc mã bàn giao cho người khác, và đừng chụp màn hình gửi cho ai. Mã đó là thứ duy nhất chứng minh bạn là người đã được duyệt.',
        },
      },
      {
        heading: 'Mẹo giúp tìm lại đồ nhanh hơn',
        list: [
          'Viết cả tên thường gọi lẫn tên hãng: "bình giữ nhiệt" và "Lock&Lock" đều nên có trong mô tả.',
          'Nhắc tới màu bằng từ hay dùng nhất. Hệ thống hiểu "xanh dương" và "xanh nước biển" là một.',
          'Đăng sớm. Tin đăng trong ngày có tỷ lệ ghép nối cao hơn hẳn tin đăng sau một tuần.',
          'Dán một mẩu băng dính có tên và lớp vào mặt sau máy tính, bình nước, hộp bút. Việc này mất mười giây và giải quyết được phần lớn trường hợp.',
        ],
      },
    ],
  },
  {
    slug: 'quy-dinh',
    title: 'Quy định nhận lại đồ',
    eyebrow: 'Quy định',
    lead: 'Những quy tắc này tồn tại để món đồ về đúng tay chủ, chứ không phải để gây khó cho ai.',
    updatedAt: '2026-08-28',
    sections: [
      {
        heading: 'Ai được nhận lại đồ',
        paragraphs: [
          'Người chứng minh được mình là chủ sở hữu. Cách chứng minh là trả lời đúng những câu hỏi về đặc điểm mà tin công khai không nhắc tới — một vết xước ở góc nào, chữ ký ở trang nào, trong cặp có những gì.',
          'Giám thị là người đọc câu trả lời và quyết định. Hệ thống không tự duyệt bất kỳ yêu cầu nào.',
        ],
      },
      {
        heading: 'Quy trình bàn giao',
        numbered: [
          'Yêu cầu được gửi qua hệ thống, kèm câu trả lời xác minh.',
          'Giám thị mở yêu cầu, đối chiếu với món đồ đang giữ.',
          'Nếu khớp, giám thị duyệt và hệ thống sinh một mã bàn giao sáu số, gửi riêng cho người xin nhận.',
          'Người nhận tới văn phòng, đọc mã cho giám thị. Giám thị nhập mã vào hệ thống.',
          'Chỉ sau khi mã được nhập đúng, món đồ mới được đánh dấu là đã trả.',
        ],
        callout: {
          tone: 'info',
          text: 'Mỗi bước đều để lại một dòng trong nhật ký hệ thống: ai làm, lúc nào. Khi có tranh chấp, đó là căn cứ duy nhất được dùng.',
        },
      },
      {
        heading: 'Khi có nhiều người cùng nhận một món',
        paragraphs: [
          'Giám thị đọc hết mọi yêu cầu trước khi quyết định. Duyệt một yêu cầu sẽ tự động từ chối những yêu cầu còn lại cho cùng món đồ.',
          'Nếu hai người trả lời đều hợp lý, giám thị mời cả hai lên đối chiếu trực tiếp. Hệ thống không được dùng để thay thế cuộc gặp đó.',
        ],
      },
      {
        heading: 'Giấy tờ và tài sản có giá trị',
        paragraphs: [
          'Thẻ học sinh, giấy tờ tuỳ thân và ví tiền được đánh dấu là nhạy cảm. Trang công khai ẩn bớt chi tiết của chúng, và chúng luôn phải được nộp về văn phòng giám thị chứ không giữ cá nhân.',
          'Đồ có giá trị lớn (điện thoại, máy tính bảng, đồng hồ thông minh) cũng phải nộp văn phòng. Giữ hộ một món đồ đắt tiền là đặt chính bạn vào thế khó nếu sau này có tranh chấp.',
        ],
        callout: {
          tone: 'warn',
          text: 'Trả lời sai sự thật để nhận đồ của người khác là hành vi gian dối. Tài khoản sẽ bị khoá và sự việc được báo về giáo viên chủ nhiệm.',
        },
      },
      {
        heading: 'Đồ không có người nhận',
        paragraphs: [
          'Tin không có ai nhận sau 90 ngày sẽ được chuyển sang trạng thái lưu trữ. Món đồ thật vẫn được giữ ở kho đồ thất lạc theo quy định của nhà trường.',
          'Cuối mỗi học kỳ, nhà trường xử lý số đồ tồn theo hướng dẫn riêng — thường là quyên góp hoặc thanh lý, sau khi đã thông báo công khai ít nhất hai tuần.',
        ],
      },
    ],
  },
  {
    slug: 'rieng-tu',
    title: 'Dữ liệu và quyền riêng tư',
    eyebrow: 'Quyền riêng tư',
    lead: 'Hệ thống này phục vụ học sinh, phần lớn là trẻ vị thành niên. Vì vậy nguyên tắc là thu thập càng ít càng tốt, và hiện ra càng ít càng tốt.',
    updatedAt: '2026-08-28',
    sections: [
      {
        heading: 'Hệ thống lưu những gì',
        list: [
          'Họ tên, lớp, email, và số điện thoại nếu bạn tự điền. Số điện thoại không bắt buộc.',
          'Nội dung tin bạn đăng, gồm mô tả, ảnh, vị trí và thời điểm.',
          'Yêu cầu nhận đồ và câu trả lời xác minh của bạn.',
          'Nhật ký thao tác: bạn đã làm gì trên hệ thống, lúc nào, từ địa chỉ IP nào.',
        ],
      },
      {
        heading: 'Ai nhìn thấy gì',
        paragraphs: [
          'Trang công khai chỉ hiện tên, lớp và nội dung tin. Số điện thoại luôn hiện dưới dạng che bớt (0912***678), email cũng vậy.',
          'Số điện thoại đầy đủ chỉ hiện với ba nhóm: chính bạn, giám thị trở lên, và người đã được xác nhận ghép nối với tin của bạn.',
          'Câu trả lời xác minh chỉ giám thị đọc được. Chúng không bao giờ xuất hiện ở trang công khai.',
        ],
        callout: {
          tone: 'info',
          text: 'Việc che số điện thoại được làm ở server, không phải bằng CSS. Dữ liệu bạn không được phép thấy thì không rời khỏi máy chủ.',
        },
      },
      {
        heading: 'Giấy tờ tuỳ thân',
        paragraphs: [
          'Tin thuộc nhóm thẻ học sinh, giấy tờ và ví tiền được tự động đánh dấu nhạy cảm. Phần "dấu hiệu riêng" của chúng bị ẩn hoàn toàn khỏi trang công khai, chỉ giám thị xem được để đối chiếu.',
          'Đừng đăng ảnh chụp rõ mặt trước thẻ học sinh hay giấy tờ. Mô tả bằng chữ là đủ để chủ nhân nhận ra, và không tạo ra một bản sao giấy tờ trôi nổi trên Internet.',
        ],
      },
      {
        heading: 'Ảnh bạn tải lên',
        paragraphs: [
          'Ảnh được lưu trên máy chủ của nhà trường (hoặc trên dịch vụ lưu trữ mà nhà trường thuê). Hệ thống kiểm tra nội dung thật của file chứ không tin phần mở rộng, và chỉ nhận JPG, PNG, WebP và GIF.',
          'Tên file bạn tải lên bị bỏ đi và thay bằng một tên ngẫu nhiên. Điều đó tránh được cả việc lộ thông tin qua tên file lẫn một nhóm lỗi bảo mật liên quan tới đường dẫn.',
        ],
      },
      {
        heading: 'Xoá dữ liệu của bạn',
        paragraphs: [
          'Bạn xoá được tin mình đăng khi nó chưa hoàn tất bàn giao. Tin đã bàn giao xong thì được giữ lại, vì nó là bằng chứng cho việc món đồ đã về đúng tay ai.',
          'Muốn xoá hẳn tài khoản, liên hệ giám thị hoặc thầy cô phụ trách hệ thống. Nhật ký thao tác vẫn được giữ, nhưng phần định danh sẽ được gỡ khỏi các dòng đó.',
        ],
      },
    ],
  },
]

export function getStaticPage(slug: string) {
  return STATIC_PAGES.find((page) => page.slug === slug) ?? null
}

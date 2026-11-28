# Chương 37 — Email và Telegram: kênh phụ không được làm hỏng việc chính

> **Sau chương này bạn làm được gì**
> - Nói được vì sao một kênh thông báo hỏng tuyệt đối không được phép làm hỏng nghiệp vụ đã hoàn tất, và viết code theo nguyên tắc đó
> - Đọc và giải thích được ba tầng phòng thủ trong `notify.ts`: không `await`, không ném lỗi, và trả về `boolean` thay vì `throw`
> - Cấu hình Nodemailer với SMTP, và hiểu vì sao có một transport giả chỉ ghi ra console khi dev
> - Viết HTML email chạy được ở Gmail, Outlook và Zalo Mail — bằng `<table>` và inline style, và giải thích được vì sao không dùng flexbox
> - Escape HTML đúng bốn ký tự trước khi nhét dữ liệu người dùng vào email hay tin nhắn
> - Tạo một bot Telegram bằng BotFather, lấy `chatId`, và giải thích cho người dùng vì sao họ phải nhắn `/start` trước
> - Dùng `AbortSignal.timeout` để một API ngoài chậm không kéo theo tiến trình của bạn
> - Ghi lại `channelsSent` và dùng nó để trả lời câu hỏi "sao em không nhận được gì"
>
> **Bạn cần có trước:** Chương 33 (bảng `notifications`), Chương 36 (SSE và hàm `notify`), một tài khoản Gmail hoặc một hộp thư có SMTP.   **Thời gian ước lượng:** 160 phút

Một chiều thứ Sáu, phòng giám thị. Một bạn học sinh vừa nhận lại chiếc máy tính Casio làm mất từ đầu tuần. Thầy giám thị nhập mã bàn giao sáu số, bấm "Đã trao đồ", và trên màn hình hiện lên vòng quay chờ.

Vòng quay đó quay mãi. Bảy giây. Mười giây. Học sinh đã cầm máy tính đi rồi, thầy vẫn đang nhìn màn hình. Rồi trang hiện lỗi đỏ: *Đã có lỗi xảy ra, vui lòng thử lại.*

Thầy bấm lại. Lần này báo "Mã bàn giao đã được sử dụng." Bây giờ thì trong database, món đồ đó vẫn ở trạng thái đang chờ trao, dù nó đang nằm trong cặp của học sinh, cách đó ba mươi mét.

Nguyên nhân: máy chủ SMTP của nhà trường hôm đó chậm. Hàm gửi email chờ hai mươi giây rồi timeout, ném ra một lỗi, lỗi đó bay lên qua Server Action, và Prisma rollback toàn bộ transaction đang mở — kể cả cái phần đã ghi rằng món đồ đã được trả.

Món đồ đã về tay chủ. Thế giới thật đã xảy ra. Nhưng vì một cái email không gửi được, hệ thống quyết định coi như chưa có gì xảy ra cả.

Chương này nói về cách làm cho tình huống đó không thể xảy ra.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một cửa hàng. Khách trả tiền, nhận hàng, ra về — giao dịch đã xong. Sau đó nhân viên mới in hoá đơn gửi email cho khách. Bây giờ máy in hỏng. Không ai lại vì máy in hỏng mà chạy theo khách đòi lại hàng và trả lại tiền. Việc chính đã xong rồi; cái hoá đơn là việc phụ, và việc phụ hỏng thì sửa việc phụ. Phần mềm cũng phải cư xử đúng như vậy, nhưng nó chỉ cư xử đúng nếu người viết code cố ý bắt nó làm thế.

---

## 37.1 Nguyên tắc, viết ngay ở đầu file

Comment mở đầu `channels.ts` không giải thích kỹ thuật gì. Nó phát biểu một luật:

```ts
// src/server/notifications/channels.ts
/**
 * src/server/notifications/channels.ts
 *
 * Ba kênh gửi thông báo ra ngoài: email, Telegram, và log ra console khi dev.
 *
 * Mọi hàm ở đây đều **không được ném lỗi ra ngoài**. Một thông báo gửi hỏng
 * không được phép làm hỏng cả nghiệp vụ đang chạy: người dùng đã trả đồ xong
 * rồi thì việc SMTP timeout không thể làm rollback giao dịch đó.
 */
```

Câu thứ hai là toàn bộ chương này viết thành một dòng.

Đằng sau nó là một cách phân loại đáng nhớ, dùng được cho mọi hệ thống bạn sẽ viết sau này: **chia mọi việc trong một luồng nghiệp vụ thành việc bắt buộc và việc kèm theo.**

Việc bắt buộc là thứ mà nếu nó hỏng thì cả thao tác coi như không xảy ra. Ghi vào database rằng món đồ đã được trả là việc bắt buộc. Trừ điểm, cộng điểm, đổi trạng thái — bắt buộc. Những việc này phải chạy trong cùng một transaction, và một cái hỏng thì tất cả phải rollback, vì một nửa sự thật còn tệ hơn không có sự thật nào.

Việc kèm theo là thứ làm cho trải nghiệm tốt hơn nhưng không định nghĩa kết quả. Gửi email báo tin. Nhắn Telegram. Đẩy thông báo qua SSE. Nếu chúng hỏng, người dùng vẫn có món đồ trong tay và vẫn thấy đúng trạng thái khi mở lại trang.

Sai lầm phổ biến là viết cả hai loại việc bằng cùng một kiểu code — cùng `await`, cùng nằm trong một `try` chung, cùng để lỗi bay lên. Khi đó bạn đã ngầm tuyên bố rằng gửi email cũng quan trọng ngang với việc trả đồ. Và code sẽ cư xử đúng theo tuyên bố đó, vào đúng cái ngày SMTP chậm.

> **ĐÁNH ĐỔI.** Nguyên tắc này có giá của nó, và giá đó nên nói thẳng: **một email không gửi được sẽ im lặng.** Người dùng không biết, và bạn cũng không biết trừ khi đi xem log. Với thông báo trong LostLink thì đánh đổi này đúng — chậm biết một tin còn hơn mất một món đồ khỏi hệ thống. Với một hệ thống mà email *là* nghiệp vụ, chẳng hạn gửi mã xác thực hai lớp hay gửi hoá đơn có giá trị pháp lý, thì cách này sai hoàn toàn. Ở những hệ thống đó, việc gửi phải được xếp hàng vào một queue có retry và dead-letter queue, và trạng thái "đã gửi" phải là một phần của dữ liệu chứ không phải một dòng log.

---

## 37.2 Một cửa duy nhất: `notify()`

Tầng nghiệp vụ không nói chuyện trực tiếp với email hay Telegram. Nó gọi đúng một hàm:

```ts
// src/server/notifications/notify.ts
/**
 * src/server/notifications/notify.ts
 *
 * Một cửa duy nhất để gửi thông báo. Tầng nghiệp vụ gọi `notify(...)` và
 * không cần biết có bao nhiêu kênh, kênh nào bật, kênh nào tắt.
 *
 * Thứ tự công việc:
 *   1. ghi vào bảng `notifications` — đây là nguồn sự thật, luôn thành công
 *   2. đẩy qua SSE cho tab đang mở — tức thì
 *   3. gửi email và Telegram — chậm, không chờ, không làm hỏng bước 1
 */
```

Ba bước đó xếp theo thứ tự chắc chắn giảm dần, và đó không phải ngẫu nhiên.

**Bước 1 là nguồn sự thật.** Ghi một dòng vào database là thao tác nhanh, đáng tin, và nằm cùng chỗ với mọi dữ liệu khác. Sau bước này, thông báo *tồn tại*. Người dùng mở trang `/thong-bao` là thấy, dù mọi kênh khác đều hỏng.

**Bước 2 là tức thì nhưng không chắc.** SSE chỉ tới được tab đang mở, và ở nhiều instance thì có thể trượt như Chương 36 đã mô tả. Nó chạy đồng bộ vì nó chỉ là một vòng lặp trong RAM, mất vài micro giây.

**Bước 3 là chậm và không chắc.** SMTP có thể mất vài giây. API của Telegram nằm ở nước ngoài. Cả hai đều có thể timeout.

Code theo đúng thứ tự đó:

```ts
// src/server/notifications/notify.ts
export async function notify(input: NotifyInput) {
  const notification = await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      url: input.url ?? null,
      meta: input.meta,
    },
    select: { id: true, type: true, title: true, body: true, url: true, createdAt: true },
  })

  const unreadCount = await db.notification.count({
    where: { userId: input.userId, isRead: false },
  })

  publish(input.userId, {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    url: notification.url,
    createdAt: notification.createdAt.toISOString(),
    unreadCount,
  })

  if (input.external) {
    // Không await: kênh ngoài chậm và có thể timeout. Người dùng không phải
    // chờ SMTP để thấy trang phản hồi.
    void deliverExternal(input.userId, notification.id, {
      title: input.title,
      body: input.body,
      url: input.url,
    })
  }

  return notification
}
```

**Dòng 2–12** ghi thông báo và lấy về đúng những cột cần dùng. Đây là lời gọi duy nhất trong hàm có `await` mà lỗi được phép bay lên — vì nếu không ghi được vào database thì thông báo này thật sự không tồn tại, và người gọi cần biết.

**Dòng 14–16** đếm số chưa đọc. Con số này đi kèm sự kiện SSE để client cập nhật ngay chấm đỏ trên chuông mà không cần gọi thêm request.

**Dòng 18–26** đẩy qua bus. Không có `await` vì `publish` là hàm đồng bộ, và không có `try/catch` vì bản thân `publish` đã tự bắt lỗi bên trong.

**Dòng 28–36** là chỗ đáng học nhất trong cả file.

Cần chú ý cả `external` nữa. Trường này mặc định tắt:

```ts
// src/server/notifications/notify.ts
  /** Bật để gửi cả email và Telegram. Mặc định chỉ in-app cho đỡ ồn. */
  external?: boolean
```

Nếu mọi thông báo đều gửi email thì học sinh nhận ba mươi email một tuần và sau đó lọc hết vào thư rác — lúc đó cái email thật sự quan trọng cũng chung số phận. Kênh ngoài được bật cho những việc đáng làm phiền người ta: có tin khớp với đồ đã mất, yêu cầu nhận đồ được duyệt, đồ đã sẵn sàng để lấy. Còn những tin như "tin của bạn sắp hết hạn" thì chỉ hiện trong ứng dụng.

---

## 37.3 `void` trước một lời gọi async: một từ có nghĩa

```ts
// src/server/notifications/notify.ts
    void deliverExternal(input.userId, notification.id, { … })
```

Ba chi tiết trong một dòng.

**Không có `await`.** Hàm `deliverExternal` là `async`, nên gọi nó trả về ngay một `Promise` và phần thân chạy tiếp ở lần lượt sau của event loop. Hàm `notify` không chờ, `return notification` chạy ngay, Server Action trả về, và trang phản hồi trong vài chục mili giây. Trong lúc đó SMTP mới đang bắt tay với server mail.

**Từ khoá `void`.** Nếu chỉ viết `deliverExternal(...)` không có gì đứng trước, ESLint sẽ báo lỗi `no-floating-promises` — một quy tắc rất đáng có, vì Promise bị bỏ quên là nguồn của cả một họ bug: lỗi bên trong không ai bắt, thứ tự chạy không xác định, và ở một số môi trường thì tiến trình có thể kết thúc trước khi Promise chạy xong. Viết `void` trước là cách nói với công cụ và với người đọc code sau này: *tôi biết đây là Promise, tôi cố ý không chờ nó.* Đó là một tuyên bố ý định, không phải một mẹo để tắt cảnh báo.

**Comment hai dòng ngay trên.** Không có nó, người sửa code sáu tháng sau sẽ thấy một Promise không được await, tưởng là quên, và thêm `await` vào — rồi tình huống ở đầu chương quay lại.

Còn lớp phòng thủ thứ hai nằm bên trong chính `deliverExternal`:

```ts
// src/server/notifications/notify.ts
async function deliverExternal(
  userId: string,
  notificationId: string,
  message: { title: string; body: string; url?: string | null },
) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, telegramChatId: true },
    })
    if (!user) return

    const sent: string[] = ['IN_APP']
    if (user.email && (await sendEmail(user.email, message))) sent.push('EMAIL')
    if (user.telegramChatId && (await sendTelegram(user.telegramChatId, message)))
      sent.push('TELEGRAM')

    await db.notification.update({
      where: { id: notificationId },
      data: { channelsSent: sent },
    })
  } catch (error) {
    console.error('[notify] kênh ngoài lỗi:', error)
  }
}
```

Toàn bộ thân hàm nằm trong một `try`, và `catch` chỉ ghi log. Cần lớp này vì không `await` mà lỗi vẫn xảy ra thì đó là một **unhandled rejection** — Promise bị từ chối mà không ai bắt — và Node ghi một cảnh báo lớn ra log, ở một số cấu hình thì kết thúc luôn tiến trình. Bọc `try/catch` bên trong làm cho Promise đó không bao giờ bị từ chối.

Vậy là ba tầng, và mỗi tầng chặn một cách hỏng khác nhau: `sendEmail` và `sendTelegram` tự bắt lỗi và trả `false`; `deliverExternal` bọc mọi thứ trong `try/catch`; và `notify` không `await` nên kể cả khi hai tầng kia thủng thì lỗi vẫn không đi vào luồng nghiệp vụ.

Nghe như thừa. Nhưng mỗi tầng bảo vệ một thứ khác: tầng trong cùng cho phép biết kênh nào thành công, tầng giữa chặn unhandled rejection, tầng ngoài cùng chặn độ trễ.

> **CHẾ ĐỘ HỎNG.** Bạn thêm một kênh mới, chẳng hạn Zalo, và viết `await sendZalo(...)` thẳng trong `notify` thay vì trong `deliverExternal`. Triệu chứng: mọi thao tác sinh thông báo bỗng chậm thêm hai giây, và thỉnh thoảng một thao tác thất bại với lỗi không liên quan gì tới nghiệp vụ. Cách sửa: mọi kênh ngoài phải nằm trong `deliverExternal`, không có ngoại lệ. Phép thử một dòng: *nếu kênh này chết hẳn, thao tác của người dùng có còn đúng không?* Câu trả lời phải là có.

---

## 37.4 Nodemailer và SMTP

**SMTP (Simple Mail Transfer Protocol)** là giao thức mà mọi email trên thế giới đi qua. Bạn không tự nói SMTP; bạn đưa email cho một máy chủ SMTP và nó lo phần còn lại. Nodemailer là thư viện Node làm cầu nối đó.

```ts
// src/server/notifications/channels.ts
const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER)

let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (!hasSmtp) return null
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASSWORD! },
  })
  return transporter
}
```

**Dòng 1** quyết định cả hệ thống có SMTP hay không, dựa trên hai biến môi trường. Tính một lần lúc module được nạp, không tính lại mỗi lần gửi.

**Dòng 3–5** khai một biến giữ transporter và trả về `null` khi không có cấu hình. Kiểu `Transporter | null` bắt người gọi phải xử lý trường hợp không có — TypeScript không cho quên.

**Dòng 6** dùng toán tử `??=`, gán khi và chỉ khi vế trái là `null` hoặc `undefined`. Đây là mẫu **lazy singleton** — tạo một lần, dùng mãi. Cần nó vì `createTransport` mở một pool kết nối tới máy chủ mail, và tạo lại pool đó cho mỗi email là cách vừa chậm vừa dễ bị chính máy chủ mail chặn vì mở quá nhiều kết nối.

**Dòng 8–9** là chỗ có một bẫy đáng nhớ. Port và chế độ bảo mật của SMTP không độc lập với nhau; chúng đi thành cặp cố định:

| Port | `secure` | Cách hoạt động |
|---|---|---|
| 465 | `true` | Kết nối được mã hoá ngay từ byte đầu tiên (SMTPS) |
| 587 | `false` | Kết nối bắt đầu ở dạng thường rồi nâng cấp lên mã hoá bằng lệnh `STARTTLS` |
| 25 | `false` | Cổng gốc, ngày nay hầu hết nhà mạng chặn để chống spam |

Dòng `secure: Number(...) === 465` sinh ra đúng cặp đó tự động. Đặt sai cặp — chẳng hạn port 587 với `secure: true` — cho ra một lỗi rất khó đọc kiểu `wrong version number`, vì client đang chờ bắt tay TLS trong khi server đang gửi text thường.

Còn dấu chấm than trong `process.env.SMTP_USER!` là **non-null assertion** — lời hứa với TypeScript rằng giá trị này chắc chắn không rỗng. Ở đây lời hứa giữ được, vì dòng `if (!hasSmtp) return null` phía trên đã lọc mất trường hợp thiếu.

> **GÕ GÌ, GÕ Ở ĐÂU.** Để thử email thật bằng Gmail, mở `.env` trong thư mục `lostlink-school/` và điền: `SMTP_HOST="smtp.gmail.com"`, `SMTP_PORT="587"`, `SMTP_USER` là địa chỉ Gmail của bạn, còn `SMTP_PASSWORD` **không phải mật khẩu Gmail**. Google chặn đăng nhập bằng mật khẩu thường từ ứng dụng bên ngoài. Bạn cần bật xác thực hai lớp cho tài khoản, rồi vào phần bảo mật tạo một "App password" — một chuỗi mười sáu chữ cái Google sinh riêng cho ứng dụng này. Dán chuỗi đó vào `SMTP_PASSWORD`, khởi động lại `npm run dev`, và thử một thao tác sinh thông báo có `external: true`.

---

## 37.5 Console transport: kênh thứ ba mà không ai gọi tên

```ts
// src/server/notifications/channels.ts
/** Gửi email. Trả về true nếu đã gửi thật, false nếu chỉ log ra console. */
export async function sendEmail(to: string, message: OutboundMessage): Promise<boolean> {
  const mailer = getTransporter()
  if (!mailer) {
    console.info(`[email → ${to}] ${message.title} — ${message.body}`)
    return false
  }
  try {
    await mailer.sendMail({
      from: process.env.SMTP_FROM ?? `${siteConfig.name} <no-reply@lostlink.school>`,
      to,
      subject: message.title,
      text: `${message.body}\n\n${message.url ? siteConfig.url + message.url : siteConfig.url}`,
      html: renderEmail(message),
    })
    return true
  } catch (error) {
    console.error('[email] gửi thất bại:', error)
    return false
  }
}
```

**Dòng 4–7** là nhánh dev. Không có SMTP thì hàm không báo lỗi, không ném exception, không trả về `undefined` — nó in ra terminal một dòng có định dạng cố định rồi trả `false`.

Nhánh này giải quyết một vấn đề thực tế của người mới học. Không ai muốn phải có tài khoản SMTP mới chạy được dự án lần đầu. Bạn `git clone`, `npm install`, `npm run dev`, và mọi thứ chạy — chỉ là email hiện ở terminal thay vì trong hộp thư. Bạn vẫn kiểm được nội dung, tiêu đề, và ai là người nhận.

Cần chú ý kiểu trả về. Hàm trả `boolean` chứ không phải `void`, và ba nhánh cho ba kết quả: `false` khi chỉ log, `true` khi gửi thật thành công, `false` khi gửi thật thất bại. Người gọi ở `deliverExternal` dùng đúng giá trị đó để ghi `channelsSent`.

Cách này gọi là **trả lỗi bằng giá trị thay vì bằng exception**. Nó đúng ở đây vì "email không gửi được" không phải chuyện bất thường — với người dùng chưa có email, hoặc với môi trường dev không cấu hình SMTP, đó là trạng thái bình thường và hàng ngày. Exception nên dành cho chuyện thật sự bất thường. Dùng exception cho một tình huống chạy mười lần một ngày là biến `try/catch` thành luồng điều khiển chính, và code đọc rất tệ.

Hai chi tiết nhỏ trong lời gọi `sendMail` đáng nói. Trường `from` có `??` dự phòng, nên thiếu `SMTP_FROM` thì email vẫn gửi được với một tên mặc định thay vì lỗi. Và có cả `text` lẫn `html` — bản chữ thuần là bắt buộc, vì bộ lọc thư rác chấm điểm xấu cho email chỉ có HTML, và một số người đọc thư bằng công cụ chỉ hiển thị chữ.

---

## 37.6 HTML email: quay về năm 2005 mỗi lần bạn viết một cái

Đây là chỗ gây bất ngờ nhất cho người mới. Bạn vừa học Tailwind CSS 4, flexbox, grid, biến CSS. Rồi bạn viết email, và phải bỏ hết.

Lý do là **không có "trình duyệt email"**. Có Gmail trên web, Gmail trên Android, Gmail trên iOS, Outlook trên Windows, Outlook trên web, Apple Mail, Zalo Mail, Thunderbird — mỗi cái là một bộ hiển thị riêng, và không cái nào chạy engine của Chrome. Outlook trên Windows dùng bộ hiển thị của Microsoft Word. Đọc lại câu vừa rồi: HTML của bạn được vẽ bằng phần mềm soạn thảo văn bản.

Ba hậu quả cụ thể.

**Không có file CSS ngoài.** Client email tước bỏ thẻ `<link>`, và nhiều client tước cả `<style>` trong `<head>`. Mọi thuộc tính phải viết inline, thẳng trong thuộc tính `style` của từng thẻ.

**Không có flexbox, không có grid.** Hỗ trợ rời rạc tới mức không dùng được. Cách bố cục duy nhất chạy ở mọi nơi là thứ người ta dùng năm 2005: lồng các thẻ `<table>` vào nhau.

**Không có biến CSS, không có `rem`, không có media query đáng tin.** Màu viết thẳng bằng mã hex, kích thước viết bằng `px`.

Đó là lý do `renderEmail` trông như dưới đây, và vì sao nó **không sai**:

```ts
// src/server/notifications/channels.ts
/** HTML email tối giản, đọc được cả ở client không hỗ trợ CSS. */
function renderEmail(message: OutboundMessage) {
  const link = message.url ? `${siteConfig.url}${message.url}` : siteConfig.url
  return `<!doctype html>
<html lang="vi"><body style="margin:0;background:#0b1020;padding:32px 16px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#111a33;border-radius:16px;overflow:hidden">
        <tr><td style="padding:24px 28px;background:linear-gradient(135deg,#4f46e5,#06b6d4)">
          <div style="color:#fff;font-size:18px;font-weight:700;letter-spacing:.3px">${siteConfig.name}</div>
          <div style="color:rgba(255,255,255,.82);font-size:13px;margin-top:2px">${siteConfig.school}</div>
        </td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 12px;color:#f1f5f9;font-size:20px;line-height:1.35">${escapeHtml(message.title)}</h1>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;line-height:1.65">${escapeHtml(message.body)}</p>
          <a href="${link}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:14px;font-weight:600">Mở LostLink School</a>
        </td></tr>
        <tr><td style="padding:18px 28px;border-top:1px solid rgba(255,255,255,.08);color:#64748b;font-size:12px;line-height:1.6">
          Bạn nhận được email này vì tài khoản của bạn có hoạt động trên hệ thống tìm đồ thất lạc của trường.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}
```

**Dòng 3** dựng link tuyệt đối. Trong một trang web, `href="/tin/abc"` là đủ. Trong email thì không — không có trang gốc nào để tính đường dẫn tương đối, nên mọi link phải bắt đầu bằng `https://`.

**Dòng 5–6** là bảng ngoài cùng với `width="100%"` và một ô căn giữa. Đây là cách căn giữa hoạt động ở mọi client. `margin: 0 auto` thì không.

**Dòng 7** là bảng trong với `max-width:520px`. Chiều rộng đó là quy ước, và nó xuất phát từ việc pane đọc thư của Outlook trên màn hình laptop rộng khoảng 600px.

**Dòng 8–11** là phần header có nền gradient. Cần biết: `linear-gradient` không chạy ở Outlook trên Windows — ở đó khối này hiện ra không nền. Vì chữ bên trong màu trắng trên nền tối của `<body>`, kết quả xấu hơn nhưng vẫn đọc được. Đó là **graceful degradation**: chọn cách hỏng ít gây hại nhất thay vì cố làm cho mọi nơi giống nhau.

**Dòng 15** dùng `display:inline-block` với `padding` để làm nút thay vì một thẻ `<button>`. Nút HTML thật không bấm được trong email; chỉ có thẻ `<a>` mới đi tới đâu.

**Dòng 17–19** là chân email giải thích *vì sao bạn nhận được thư này*. Câu đó không phải trang trí. Bộ lọc thư rác chấm điểm cao hơn cho email nói rõ lý do gửi, và người nhận không hiểu vì sao có thư thường bấm "báo cáo thư rác" — và đủ nhiều lượt như vậy thì domain của trường vào danh sách đen, kéo theo mọi email sau đó của mọi người.

Cuối cùng, `role="presentation"` trên mỗi `<table>` nói với trình đọc màn hình rằng bảng này dùng để bố cục chứ không chứa dữ liệu, nên đừng đọc "bảng ba hàng hai cột". Bố cục bằng table là chuyện bắt buộc ở email; để trình đọc màn hình phải chịu hậu quả của nó thì không.

> **DỪNG LẠI VÀ THỬ.** Copy toàn bộ chuỗi HTML trong `renderEmail`, thay ba chỗ nội suy bằng chữ bất kỳ, lưu thành `test.html` và mở bằng trình duyệt. Bạn thấy nó đẹp. Bây giờ tự gửi cho mình một email chứa đúng HTML đó — Gmail cho phép dán HTML bằng cách soạn thư ở chế độ nguồn, hoặc dùng chính hệ thống với SMTP đã cấu hình. Mở thư đó trên điện thoại, rồi trên Gmail web, rồi nếu có thể là trên Outlook. Ghi lại chỗ nào khác nhau. Mười phút này giải thích mục 37.6 tốt hơn mọi đoạn văn.

---

## 37.7 Escape HTML: bốn ký tự, và vì sao đúng bốn

```ts
// src/server/notifications/channels.ts
function escapeHtml(input: string) {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
```

Bảy dòng, và chúng đứng giữa hệ thống với một lớp lỗ hổng.

Tiêu đề và nội dung thông báo không phải lúc nào cũng do lập trình viên viết. Nhiều thông báo nhúng dữ liệu do người dùng nhập: tên món đồ, mô tả, tên người. Một học sinh có thể đặt tên món đồ là:

```text
Máy tính Casio </p><script>alert(1)</script><p>
```

Không escape thì chuỗi đó được nhét thẳng vào HTML email và trở thành thẻ thật. Ở phần lớn client email, `<script>` bị tước bỏ nên hậu quả nhẹ. Nhưng "phần lớn" không phải "tất cả", và ngay cả khi script không chạy thì một thẻ `</p>` đặt sai chỗ cũng đủ làm vỡ toàn bộ bố cục email cho mọi người nhận.

Vì sao đúng bốn ký tự này?

**`&`** phải đi đầu, và thứ tự đó không đổi được. Escape nghĩa là thay ký tự bằng một chuỗi bắt đầu bằng `&`. Nếu bạn thay `<` thành `&lt;` trước rồi mới xử lý `&`, bước sau sẽ biến `&lt;` thành `&amp;lt;` và người nhận đọc được chữ `&lt;` hiện nguyên hình trong email. Đây là lỗi **double-escaping**, và nó luôn xuất phát từ việc đặt `&` sai vị trí.

**`<` và `>`** ngăn mọi thẻ HTML.

**`"`** ngăn thoát ra khỏi một thuộc tính. Nếu dữ liệu người dùng được đặt trong `title="..."` thì một dấu nháy kép đóng thuộc tính sớm và cho phép thêm thuộc tính mới, chẳng hạn `onmouseover`.

Còn dấu nháy đơn `'` thì sao? Nó không có trong danh sách vì trong file này, mọi thuộc tính HTML đều dùng nháy kép. Nếu sau này có ai viết `title='...'` với nháy đơn thì hàm này không còn đủ. Đó là một giả định, và giả định thì nên biết mình đang có.

Chữ `g` trong `/&/g` là cờ global — thay mọi lần xuất hiện. Thiếu nó thì chỉ ký tự đầu tiên được thay, và đó là một lỗ hổng chỉ cần hai dấu `<` là qua mặt.

Cùng hàm này được dùng lại cho Telegram ở mục 37.11, vì Telegram cũng nhận HTML.

> **TỪ HỆ THỐNG THẬT.** `escapeHtml` nằm ở `src/server/notifications/channels.ts`, dòng 62–68, và được gọi ở đúng bốn chỗ: hai lần trong `renderEmail` cho `title` và `body`, hai lần trong `sendTelegram`. Chú ý một chỗ *không* được escape: biến `link`. Không phải sơ suất — `link` được dựng từ `siteConfig.url` cộng `message.url`, và `message.url` do code sinh ra chứ không do người dùng nhập. Nếu sau này có tính năng cho phép người dùng nhập URL, chỗ đó phải được xem lại. Ghi nhớ trường hợp `z.string().url()` cho `javascript:alert(1)` đi lọt ở Chương 22 — cú pháp đúng không có nghĩa là an toàn.

---

## 37.8 Telegram bot: từ BotFather tới dòng code đầu tiên

Vì sao Telegram chứ không phải Zalo hay Messenger? Ba lý do thực tế: API mở và miễn phí, không cần duyệt ứng dụng, và tin nhắn tới điện thoại ngay lập tức. Với một hệ thống trường học không có ngân sách, đó là con đường ngắn nhất tới một kênh thông báo có tỷ lệ đọc cao hơn email nhiều lần.

Tạo bot mất chừng ba phút.

**Bước 1.** Mở Telegram, tìm tài khoản tên `BotFather` — có dấu tích xanh. Đây là một bot do chính Telegram vận hành, và nó là cách duy nhất để tạo bot.

**Bước 2.** Nhắn `/newbot`.

**Bước 3.** BotFather hỏi tên hiển thị. Gõ một cái tên người đọc được, ví dụ `LostLink Trường THPT Nguyễn Trãi`.

**Bước 4.** BotFather hỏi username. Chuỗi này phải là duy nhất trên toàn Telegram và bắt buộc kết thúc bằng `bot`, ví dụ `lostlink_nguyentrai_bot`.

**Bước 5.** BotFather trả về một token dạng `7123456789:AAH...`. Đây là **credential** — thông tin xác thực — của bot, và ai có nó thì điều khiển được bot hoàn toàn. Dán vào `.env`:

```bash
# chạy trong thư mục lostlink-school/, sửa file .env
TELEGRAM_BOT_TOKEN="7123456789:AAH-thay-bang-token-that-cua-ban"
```

**Bước 6.** Khởi động lại `npm run dev`. Biến môi trường chỉ được đọc lúc tiến trình khởi động; sửa `.env` mà không khởi động lại thì không có gì đổi.

Token này không bao giờ được commit vào Git. File `.env` đã nằm trong `.gitignore` từ Chương 8, và `.env.example` chỉ chứa dòng `TELEGRAM_BOT_TOKEN=""` rỗng làm mẫu. Nếu lỡ commit token, cách sửa duy nhất là quay lại BotFather nhắn `/revoke` để huỷ token cũ và lấy token mới — sửa file rồi commit đè không cứu được gì, vì token cũ vẫn nằm trong lịch sử Git.

---

## 37.9 Vì sao bot không nhắn được cho người chưa nhắn cho nó

Có bot rồi, bạn muốn nó nhắn cho học sinh. Bạn tìm API, thấy `sendMessage` cần một `chat_id`, và bạn hỏi: lấy `chat_id` của một người ở đâu?

Câu trả lời là bạn không lấy được. Không có API nào tra `chat_id` từ số điện thoại hay username. Và đó là cố ý.

Comment đầu file form nói rất rõ:

```tsx
// src/components/forms/telegram-link-form.tsx
/**
 * src/components/forms/telegram-link-form.tsx — nối tài khoản với bot Telegram.
 *
 * Telegram không cho phép bot chủ động nhắn tin cho một người chưa từng nhắn
 * cho nó. Vì vậy luồng bắt buộc phải là: người dùng nhắn `/start` cho bot
 * trước, bot trả về `chatId`, người dùng dán mã đó vào đây.
 *
 * Đây là một ràng buộc chống spam của Telegram, không phải thiếu sót của thiết
 * kế — và giải thích nó cho người dùng ngay tại chỗ sẽ đỡ được rất nhiều câu
 * hỏi "sao em làm mãi không được".
 */
```

Hãy nghĩ thử điều gì xảy ra nếu Telegram cho phép chiều ngược lại. Bất kỳ ai tạo được bot trong ba phút cũng có thể nhắn tin cho bất kỳ ai — và Telegram sẽ ngập quảng cáo trong một tuần. Quy tắc "người dùng phải nhắn trước" biến mỗi cuộc hội thoại thành một hành động có sự đồng ý rõ ràng: bạn nhắn cho bot nghĩa là bạn cho phép bot nhắn lại.

Sự đồng ý đó có thể rút lại bất cứ lúc nào bằng nút Block trong Telegram, và khi đó API trả về lỗi `403 Forbidden` chứ không âm thầm nuốt tin.

Hiểu đúng chỗ này quan trọng vì hai lý do. Thứ nhất, bạn sẽ không phí một buổi tối đi tìm cái API không tồn tại. Thứ hai — và đây là bài học lớn hơn — **khi một nền tảng bắt bạn làm một việc có vẻ phiền, hãy tìm hiểu lý do trước khi tìm cách đi vòng.** Phần lớn ràng buộc kiểu này tồn tại vì ai đó đã lạm dụng chiều còn lại. Và nếu bạn tìm được cách đi vòng, thường thì cách đó sẽ bị vá, hoặc tài khoản của bạn bị khoá.

Cùng một mẫu xuất hiện ở nhiều nơi: trình duyệt bắt phải có hành động của người dùng mới cho phát âm thanh, iOS bắt phải xin quyền mới cho gửi push, WhatsApp Business chỉ cho nhắn trong hai mươi bốn giờ sau tin nhắn cuối của khách. Ba ràng buộc, một logic.

---

## 37.10 Lấy `chatId`, và một form giải thích thay vì bắt đoán

Vì Telegram bắt người dùng nhắn trước, giao diện phải dẫn họ qua đúng ba bước đó — và dẫn ngay tại chỗ, không giấu vào một trang trợ giúp:

```tsx
// src/components/forms/telegram-link-form.tsx
      <ol className="space-y-2 text-xs leading-relaxed text-[var(--fg-muted)]">
        <li>
          <strong className="text-[var(--fg)]">1.</strong> Mở Telegram, tìm bot của trường và nhắn{' '}
          <code className="rounded bg-[var(--bg-sunken)] px-1.5 py-0.5 font-mono">/start</code>.
        </li>
        <li>
          <strong className="text-[var(--fg)]">2.</strong> Bot trả lại một dãy số — đó là Chat ID
          của bạn.
        </li>
        <li>
          <strong className="text-[var(--fg)]">3.</strong> Dán dãy số đó vào ô dưới đây.
        </li>
      </ol>
```

Ba bước, mỗi bước một dòng, đặt **ngay trên** ô nhập. Đây là một quyết định thiết kế nhỏ mà đáng nói: hướng dẫn phải nằm ở nơi người ta cần nó, không nằm sau một nút "Xem hướng dẫn". Người cần hướng dẫn nhất là người ít có khả năng đi tìm nó nhất.

Ô nhập cũng nói lên vài điều:

```tsx
// src/components/forms/telegram-link-form.tsx
        <Input
          name="chatId"
          placeholder="123456789"
          inputMode="numeric"
          className="font-mono"
          aria-label="Chat ID Telegram"
        />
```

`inputMode="numeric"` bật bàn phím số trên điện thoại — một dòng, và người dùng đỡ phải chuyển bàn phím. `font-mono` làm dãy số dễ đối chiếu vì mọi chữ số rộng bằng nhau. `aria-label` cho trình đọc màn hình biết ô này là gì, vì nhãn hiển thị nằm ở component cha.

Phía server kiểm định dạng trước khi lưu:

```ts
// src/server/actions/notifications.ts
/** Lưu chatId Telegram để nhận thông báo qua bot. */
export async function linkTelegramAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser()
    const chatId = String(formData.get('chatId') ?? '').trim()
    if (!/^-?\d{5,20}$/.test(chatId)) {
      return fail('Chat ID gồm 5–20 chữ số. Nhắn /start cho bot để lấy mã này.')
    }
    await db.user.update({ where: { id: user.id }, data: { telegramChatId: chatId } })
    revalidatePath('/toi')
    return succeed('Đã nối tài khoản Telegram. Từ giờ bạn nhận được thông báo qua bot.')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }
}
```

Biểu thức `/^-?\d{5,20}$/` đáng đọc kỹ. Dấu `-?` cho phép một dấu trừ đứng đầu, và đó không phải chuyện thừa: `chat_id` của một người là số dương, nhưng của một group hay channel là số âm. Nếu sau này trường muốn bot đẩy thông báo vào một nhóm của ban giám thị, cùng ô nhập này dùng được.

Khoảng `{5,20}` là một kiểm tra rộng chứ không chặt. Không có cách nào kiểm một `chat_id` là thật mà không gọi API Telegram, và gọi API ngay lúc lưu sẽ làm form chậm cộng thêm một nhánh lỗi mới. Chọn kiểm rộng ở đây là đúng: nó bắt được lỗi thường gặp nhất — dán nhầm username hoặc dán cả câu văn — và để phần còn lại cho lần gửi đầu tiên.

Câu báo lỗi cũng là chỗ đáng học. Nó không chỉ nói cái gì sai, nó nói **làm gì tiếp**: *"Nhắn /start cho bot để lấy mã này."* Một thông báo lỗi chỉ nói "Chat ID không hợp lệ" để người dùng đứng đúng chỗ họ đang kẹt.

---

## 37.11 Gửi tin Telegram, và `AbortSignal.timeout`

```ts
// src/server/notifications/channels.ts
export async function sendTelegram(chatId: string, message: OutboundMessage): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) {
    console.info(`[telegram → ${chatId}] ${message.title}`)
    return false
  }
  try {
    const link = message.url ? `${siteConfig.url}${message.url}` : siteConfig.url
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>${escapeHtml(message.title)}</b>\n${escapeHtml(message.body)}\n\n${link}`,
        disable_web_page_preview: false,
      }),
      signal: AbortSignal.timeout(8000),
    })
    return response.ok
  } catch (error) {
    console.error('[telegram] gửi thất bại:', error)
    return false
  }
}
```

Cấu trúc giống hệt `sendEmail`: nhánh dev in ra console, thân chính bọc `try/catch`, trả về `boolean`. Sự đối xứng đó không ngẫu nhiên — hai hàm cùng ký hiệu nên người gọi ở `deliverExternal` xử lý chúng bằng đúng một kiểu code, và thêm kênh thứ ba sau này chỉ là viết thêm một hàm cùng hình dạng.

**Dòng 9** dựng URL API. Token nằm ngay trong đường dẫn — cách thiết kế lạ nhưng đó là quy ước của Telegram. Hệ quả: cẩn thận với log. Ghi cả URL này ra log là ghi token ra log.

**Dòng 13** đặt `parse_mode: 'HTML'`. Telegram hỗ trợ một tập thẻ HTML rất nhỏ — `<b>`, `<i>`, `<a>`, `<code>` và vài thẻ nữa. Vì có HTML là có escape, và đó là lý do `escapeHtml` xuất hiện lại ở dòng 15. Không escape thì một món đồ tên `<b>test` sẽ làm cả tin nhắn từ đó trở đi in đậm, hoặc bị Telegram từ chối với lỗi `can't parse entities`.

**Dòng 15** cho ra một tin nhắn ba phần: tiêu đề in đậm, nội dung, và link. Ngăn cách bằng ký tự xuống dòng thật chứ không phải thẻ `<br>` — Telegram giữ nguyên xuống dòng trong text.

**Dòng 16** để `disable_web_page_preview: false`, tức là **bật** xem trước. Telegram sẽ tải trang ở link và hiện thẻ xem trước có ảnh và tiêu đề. Với LostLink thì đó là điều mong muốn: người nhận thấy luôn ảnh món đồ ngay trong Telegram mà không cần bấm vào.

**Dòng 18** là dòng đáng học nhất.

`AbortSignal.timeout(8000)` tạo ra một tín hiệu tự bắn `abort` sau tám giây. Truyền nó vào `fetch` nghĩa là: nếu sau tám giây chưa có phản hồi, huỷ request và ném lỗi.

Vì sao cần? `fetch` mặc định **không có timeout**. Không phải timeout dài, mà là không có. Nếu API Telegram không phản hồi — mạng trường có sự cố, tuyến quốc tế nghẽn, Telegram bị chặn — thì lời gọi này chờ mãi. Mỗi thông báo là một Promise treo, mỗi Promise treo giữ một kết nối và một mảnh bộ nhớ. Sau vài giờ, tiến trình hết tài nguyên và chết vì một lý do không liên quan gì tới lỗi gốc.

Tám giây là quy ước chứ không phải chân lý. Nó đủ rộng cho một mạng chậm ở Việt Nam gọi ra server nước ngoài, và đủ hẹp để một sự cố không tích luỹ thành đống.

Trước khi có `AbortSignal.timeout`, viết cùng ý này cần khoảng bảy dòng: tạo `AbortController`, đặt `setTimeout` gọi `abort`, truyền `controller.signal`, rồi nhớ `clearTimeout` trong khối `finally` — và quên bước cuối là một memory leak nhỏ ở mỗi lời gọi. Một dòng thay cho bảy, và không có bước nào để quên.

> **CHẾ ĐỘ HỎNG.** Telegram trả về `400 Bad Request` với `chat not found`: `chatId` sai, hoặc người dùng dán nhầm số. Trả về `403 Forbidden` với `bot was blocked by the user`: người dùng đã chặn bot — cách xử lý đúng là xoá `telegramChatId` khỏi record của họ để không gọi lại vô ích, và LostLink hiện chưa làm bước đó. Trả về `429 Too Many Requests`: gửi quá nhanh, và phản hồi có kèm `retry_after` tính bằng giây. Lỗi `TimeoutError` từ `AbortSignal`: mạng không tới được `api.telegram.org` — thử `curl https://api.telegram.org` từ chính máy chủ trước khi nghi ngờ code.

---

## 37.12 `channelsSent`: trả lời được câu hỏi "sao em không nhận được gì"

```ts
// src/server/notifications/notify.ts
    const sent: string[] = ['IN_APP']
    if (user.email && (await sendEmail(user.email, message))) sent.push('EMAIL')
    if (user.telegramChatId && (await sendTelegram(user.telegramChatId, message)))
      sent.push('TELEGRAM')

    await db.notification.update({
      where: { id: notificationId },
      data: { channelsSent: sent },
    })
```

Mảng bắt đầu bằng `'IN_APP'` vì kênh đó luôn thành công — dòng đã nằm trong database trước khi hàm này chạy.

Hai dòng sau dùng một mẫu đáng chú ý: điều kiện và hành động gộp làm một. `user.email && (await sendEmail(...))` chỉ gọi `sendEmail` khi người dùng có email, nhờ tính chất **short-circuit** của toán tử `&&` — vế phải không chạy nếu vế trái đã sai. Và vì `sendEmail` trả `boolean`, giá trị đó quyết định luôn có `push` hay không. Ba việc trong một dòng: kiểm điều kiện, gọi hàm, ghi nhận kết quả.

Kết quả là một mảng như `['IN_APP', 'TELEGRAM']` — đọc ra được ngay: thông báo này đã vào database, đã tới Telegram, và không tới email.

Vì sao đáng lưu? Vì câu hỏi hay gặp nhất từ người dùng một hệ thống thông báo là *"sao em không nhận được gì"*, và không có dữ liệu này thì bạn chỉ đoán được.

Với `channelsSent`, mở record ra là biết. Không thấy `EMAIL` mà người dùng có email nghĩa là `sendEmail` trả `false` — kiểm cấu hình SMTP hoặc log lỗi. Có `EMAIL` nghĩa là máy chủ mail đã nhận, và vấn đề nằm ở phía sau: thư rác, hộp thư đầy, hoặc người dùng nhìn nhầm chỗ. Chỉ có `IN_APP` mà người dùng chưa nối Telegram và chưa có email thì mọi thứ đúng như thiết kế.

Cần thấy rõ giới hạn của con số này: `EMAIL` trong `channelsSent` nghĩa là **máy chủ SMTP đã nhận email**, không phải người nhận đã đọc. Giữa hai chuyện đó còn bộ lọc thư rác, quy tắc chuyển tiếp, và cả việc người ta có mở hộp thư hay không. Một dữ liệu đo được nhưng bị hiểu quá nghĩa còn nguy hiểm hơn không có dữ liệu, vì bạn sẽ đóng nhầm phiếu hỗ trợ với kết luận "hệ thống đã gửi rồi".

> **TỪ HỆ THỐNG THẬT.** Cột `channelsSent` được khai trong `prisma/schema.prisma` ở model `Notification` và được ghi ở `src/server/notifications/notify.ts`, dòng 83–91. Lời gọi `update` này nằm **sau** khi thông báo đã được tạo, nên nó là lần ghi thứ hai vào cùng một record. Có thể gộp thành một lần ghi không? Không — lúc tạo record thì chưa biết kênh nào thành công, vì việc gửi chưa xảy ra. Hai lần ghi ở đây là hệ quả tất yếu của việc gửi không đồng bộ, và đó là cái giá đã biết trước khi chọn.

---

## 37.13 Tự kiểm tra

1. Kể lại tình huống mở đầu chương bằng lời của bạn. Chỗ nào trong code sinh ra hậu quả đó?
2. Phân biệt "việc bắt buộc" và "việc kèm theo" trong một luồng nghiệp vụ. Nêu phép thử một câu để xếp một việc vào đúng loại.
3. Nêu một loại hệ thống mà nguyên tắc "kênh hỏng không làm hỏng nghiệp vụ" **sai**, và nói cách làm đúng ở đó.
4. Ba bước trong `notify` xếp theo thứ tự nào, và tiêu chí sắp xếp là gì?
5. Vì sao `external` mặc định tắt? Chuyện gì xảy ra nếu bật cho mọi thông báo?
6. Từ khoá `void` trước `deliverExternal(...)` làm gì? Bỏ nó đi thì công cụ nào báo gì?
7. Kể ba tầng phòng thủ chống lỗi kênh ngoài và nói mỗi tầng chặn cách hỏng nào.
8. Vì sao `getTransporter` dùng `??=` thay vì tạo transporter mới mỗi lần gửi?
9. Điền bảng: port 465 thì `secure` bằng gì, port 587 thì bằng gì, và đặt sai thì lỗi trông ra sao?
10. Vì sao `sendEmail` trả `boolean` chứ không `void` hay `throw`? Ba nhánh trả về ứng với ba tình huống nào?
11. Console transport giải quyết vấn đề gì cho người chạy dự án lần đầu?
12. Kể ba thứ CSS hiện đại không dùng được trong HTML email và nêu lý do chung.
13. Vì sao bố cục email dùng `<table>` lồng nhau? Vì sao mỗi bảng có `role="presentation"`?
14. `linear-gradient` không chạy ở Outlook trên Windows. Vì sao đó vẫn là lựa chọn chấp nhận được ở đây?
15. Câu chân email "Bạn nhận được email này vì..." phục vụ hai mục đích. Kể cả hai.
16. `escapeHtml` thay bốn ký tự. Vì sao `&` phải đứng đầu, và chuyện gì xảy ra nếu đặt nó cuối?
17. Vì sao dấu nháy đơn không có trong danh sách? Khi nào giả định đó không còn đúng?
18. Biến `link` không được escape. Đó là lỗi hay quyết định? Khi nào nó trở thành lỗi?
19. Liệt kê sáu bước tạo bot bằng BotFather.
20. Lỡ commit `TELEGRAM_BOT_TOKEN` lên GitHub. Vì sao sửa file rồi commit đè không cứu được, và phải làm gì?
21. Vì sao bot không nhắn được cho người chưa nhắn cho nó? Kể hai ràng buộc tương tự ở nền tảng khác.
22. Biểu thức `/^-?\d{5,20}$/` cho phép dấu trừ. Vì sao?
23. Vì sao không gọi API Telegram để kiểm `chatId` ngay lúc lưu?
24. `fetch` mặc định không có timeout. Mô tả chuỗi hậu quả nếu bỏ `AbortSignal.timeout(8000)`.
25. Viết lại `AbortSignal.timeout(8000)` bằng `AbortController`. Bước nào dễ quên nhất?
26. `channelsSent = ['IN_APP', 'TELEGRAM']` nói lên điều gì? Nó **không** nói lên điều gì?
27. Vì sao `channelsSent` phải ghi bằng một lần `update` thứ hai chứ không gộp vào lúc tạo record?

---

## 37.14 Prompt cho chương này

### Prompt 1 — Module ba kênh gửi thông báo ra ngoài

```text
# ROLE
Bạn là backend engineer viết tầng hạ tầng cho Next.js 16 App Router, TypeScript 5.9 strict,
có kinh nghiệm với SMTP và với HTML email chạy được trên nhiều client email khác nhau.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3, TypeScript 5.9 strict, Nodemailer 7.
Đã có sẵn:
  - src/config/site.ts export siteConfig { name, school, url }
  - Biến môi trường: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM,
    TELEGRAM_BOT_TOKEN — tất cả đều có thể rỗng
Thực tế cần biết:
  - Hàm ở file này được gọi SAU KHI nghiệp vụ đã hoàn tất. Người dùng có thể đã cầm
    món đồ trong tay. Một lỗi gửi thư không được phép làm rollback bất cứ thứ gì.
  - Người chạy dự án lần đầu KHÔNG có tài khoản SMTP và vẫn phải chạy được mọi tính năng.
  - Outlook trên Windows hiển thị HTML bằng bộ hiển thị của Microsoft Word: không có
    flexbox, không có grid, không có CSS ngoài, gradient không chạy.
  - fetch trong Node KHÔNG có timeout mặc định.
  - Tiêu đề và nội dung thông báo có thể chứa dữ liệu do người dùng nhập.

# GOAL
Tạo file src/server/notifications/channels.ts export sendEmail(to, message) và
sendTelegram(chatId, message), cùng type OutboundMessage { title, body, url? }.
Kết quả cuối cùng là module mà mọi lỗi gửi đều dừng lại bên trong nó.

# CONSTRAINTS
- import 'server-only' ngay sau comment header
- KHÔNG hàm nào được ném lỗi ra ngoài, kể cả khi thiếu cấu hình
- Cả hai hàm trả về Promise<boolean>: true khi gửi thật thành công, false ở mọi trường
  hợp còn lại
- Không dùng any
- Không thêm dependency nào ngoài nodemailer
- HTML email chỉ dùng thẻ table và inline style; không flexbox, không grid, không thẻ style

# RULES
1. Comment đầu file phải phát biểu rõ luật: mọi hàm ở đây không được ném lỗi ra ngoài,
   kèm một câu ví dụ cụ thể về hậu quả nếu vi phạm.
2. Tính hasSmtp một lần ở cấp module. getTransporter trả null khi thiếu cấu hình và dùng
   ??= để tạo transporter đúng một lần.
3. secure phải là true khi và chỉ khi port bằng 465.
4. Khi thiếu cấu hình, hàm gửi ghi một dòng console.info theo định dạng cố định rồi
   trả false — không ném lỗi, không trả undefined.
5. renderEmail dựng HTML bằng table lồng nhau, mỗi table có role="presentation", bảng
   trong có max-width 520px, và có một dòng chân giải thích vì sao người nhận nhận được thư.
6. escapeHtml thay bốn ký tự & < > " theo đúng thứ tự đó, mọi replace đều có cờ g. Gọi nó
   cho mọi chuỗi do người dùng nhập, ở cả email lẫn Telegram.
7. sendMail gửi cả text lẫn html.
8. sendTelegram gọi https://api.telegram.org/bot<token>/sendMessage với parse_mode 'HTML'
   và signal: AbortSignal.timeout(8000). Trả về response.ok.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không hướng dẫn
cấu hình, không ví dụ cách dùng.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có đường thoát nào mà lỗi bay ra khỏi hàm — mọi await đều trong try/catch
- [ ] Cả hai hàm chạy được và trả false khi biến môi trường rỗng
- [ ] escapeHtml xử lý & TRƯỚC ba ký tự còn lại
- [ ] Không có flexbox, grid, thẻ style hay class trong HTML email
- [ ] fetch tới Telegram có signal timeout
- [ ] secure === (port === 465)
```

**Vì sao prompt này viết như vậy.** Sự thật đầu tiên trong "Thực tế cần biết" — "người dùng có thể đã cầm món đồ trong tay" — là một hình ảnh vật lý, không phải một yêu cầu kỹ thuật, và mô hình tuân thủ hình ảnh vật lý tốt hơn hẳn mệnh lệnh trừu tượng. Viết "hàm không được throw" thì mô hình vẫn hay để sót một `await` ngoài `try`; viết thêm câu về món đồ đã nằm trong tay học sinh thì nó tự bọc mọi thứ. Sự thật về Outlook dùng bộ hiển thị của Word là chỗ cứu RULES số 5 — không có nó, mô hình luôn viết email bằng `<div>` và flexbox, vì đó là thứ nó thấy nhiều nhất trong dữ liệu huấn luyện, và kết quả trông hoàn hảo trên trình duyệt rồi vỡ ở Outlook. RULES số 6 nhấn mạnh **thứ tự** của bốn ký tự chứ không chỉ liệt kê chúng, vì sai thứ tự cho ra double-escaping — một lỗi vẫn "chạy được" nên không ai phát hiện cho tới khi người dùng thấy `&lt;` trong email. Gạch cuối EVALUATION viết `secure === (port === 465)` dưới dạng một biểu thức kiểm được thay vì một câu mô tả, vì cặp port–secure là chỗ mô hình hay đặt sai và một biểu thức thì không diễn giải lệch được.

### Prompt 2 — Hàm `notify` một cửa

```text
# ROLE
Bạn là backend engineer thiết kế tầng thông báo cho một ứng dụng Next.js 16, quen với
việc phân biệt thao tác bắt buộc và thao tác kèm theo trong một luồng nghiệp vụ.

# CONTEXT
Dự án LostLink School. Next.js 16.3, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const db
  - src/server/notifications/bus.ts export function publish(userId, event) — đồng bộ,
    tự bắt lỗi bên trong, đẩy qua SSE cho tab đang mở
  - src/server/notifications/channels.ts export sendEmail(to, message): Promise<boolean>
    và sendTelegram(chatId, message): Promise<boolean> — cả hai không bao giờ throw
  - model Notification: id, userId, type, title, body, url, meta, isRead, channelsSent
    (String[]), createdAt
  - model User: id, email, telegramChatId
Thực tế cần biết:
  - Ghi vào bảng notifications là NGUỒN SỰ THẬT: người dùng mở trang /thong-bao là thấy,
    kể cả khi mọi kênh khác hỏng.
  - SMTP có thể mất nhiều giây. API Telegram nằm ở nước ngoài.
  - Một Promise bị từ chối mà không ai bắt sẽ sinh unhandled rejection, và ở một số cấu
    hình Node thì tiến trình kết thúc.
  - Nếu mọi thông báo đều gửi email, người dùng sẽ lọc hết vào thư rác.

# GOAL
Tạo file src/server/notifications/notify.ts export async function notify(input) và
notifyMany(userIds, input), cùng helper staffUserIds().
Kết quả cuối cùng là một cửa duy nhất mà tầng nghiệp vụ gọi, không cần biết có bao nhiêu kênh.

# CONSTRAINTS
- import 'server-only'
- Kênh ngoài KHÔNG được await trong notify
- notify chỉ được để lỗi bay lên ở đúng một chỗ: lời gọi ghi vào database
- Không dùng any
- Mặc định KHÔNG gửi email và Telegram

# RULES
1. NotifyInput gồm userId, type, title, body, url tuỳ chọn, meta tuỳ chọn, và external
   tuỳ chọn. Trường external có comment nói rõ mặc định chỉ gửi in-app cho đỡ ồn.
2. Thứ tự trong notify: tạo record, đếm số chưa đọc, publish qua SSE, rồi mới tới kênh ngoài.
3. Số chưa đọc phải đi kèm sự kiện SSE để client cập nhật ngay mà không cần request thêm.
4. Kênh ngoài gọi qua một hàm riêng deliverExternal, và lời gọi phải có từ khoá void
   đứng trước kèm comment giải thích vì sao không await.
5. Toàn bộ thân deliverExternal nằm trong try/catch; khối catch chỉ console.error.
6. deliverExternal dựng mảng channelsSent bắt đầu bằng 'IN_APP', thêm 'EMAIL' và
   'TELEGRAM' chỉ khi hàm gửi tương ứng trả về true, rồi update record.
7. Comment đầu file liệt kê ba bước theo thứ tự kèm đặc tính của từng bước.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có await nào trước một hàm gửi kênh ngoài bên trong notify
- [ ] Lời gọi deliverExternal có void và có comment giải thích
- [ ] deliverExternal không thể ném lỗi ra ngoài trong bất kỳ nhánh nào
- [ ] channelsSent chỉ thêm kênh khi hàm gửi trả về true
- [ ] external mặc định tắt
- [ ] Comment đầu file nói rõ bước nào luôn thành công
```

**Vì sao prompt này viết như vậy.** CONSTRAINTS viết "notify chỉ được để lỗi bay lên ở đúng một chỗ" thay vì "notify không được throw", và sự khác biệt là quan trọng: một hàm nuốt hết mọi lỗi kể cả lỗi ghi database là một hàm nói dối người gọi. Định vị chính xác *một chỗ* được phép ném lỗi dạy mô hình sự phân biệt mà cả chương này đang nói tới. Sự thật về unhandled rejection trong CONTEXT là thứ làm cho RULES số 5 có nghĩa — không có nó, mô hình thấy `try/catch` bọc quanh một hàm mà mọi thứ bên trong đã không throw và coi đó là code thừa cần dọn. RULES số 4 yêu cầu **cả** `void` **lẫn** comment vì `void` một mình trông giống một mẹo tắt lint, và người sửa code sau này sẽ xoá nó rồi thêm `await` vào. RULES số 6 mô tả `channelsSent` bằng logic điều kiện chứ không bằng danh sách kênh, vì mô hình rất hay ghi cả ba kênh vào mảng bất kể kết quả — và khi đó dữ liệu chẩn đoán duy nhất bạn có trở thành dữ liệu nói dối.

### Prompt 3 — Form nối tài khoản Telegram

```text
# ROLE
Bạn là frontend engineer viết Client Component cho Next.js 16 App Router, React 19,
và bạn coi việc giải thích một ràng buộc của nền tảng cho người dùng là một phần của
công việc thiết kế.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3,
lucide-react, sonner.
Đã có sẵn:
  - src/server/actions/notifications.ts export linkTelegramAction(prevState, formData)
    trả về ActionState
  - src/server/actions/types.ts export idleState
  - src/hooks/use-action-result.ts export useActionResult(state, { onSuccess, onError })
  - src/components/ui/field.tsx export Input
Thực tế cần biết:
  - Telegram KHÔNG cho phép bot chủ động nhắn cho một người chưa từng nhắn cho nó. Đây là
    ràng buộc chống spam của nền tảng, không sửa được, và không có API nào tra chatId từ
    số điện thoại hay username.
  - Vì vậy luồng bắt buộc là: người dùng nhắn /start cho bot, bot trả về một dãy số, người
    dùng dán dãy số đó vào form.
  - Người dùng là học sinh cấp ba, phần lớn chưa từng nghe chữ "chat ID".
  - chatId của một người là số dương; của một group là số âm.

# GOAL
Tạo file src/components/forms/telegram-link-form.tsx nhận prop current: string | null và
render hai trạng thái: đã nối (hiện chatId, cho đổi) và chưa nối (hướng dẫn ba bước rồi
tới ô nhập).
Kết quả cuối cùng là một form mà học sinh chưa từng dùng bot Telegram vẫn tự làm được
mà không cần hỏi ai.

# CONSTRAINTS
- "use client" ở dòng đầu tiên tuyệt đối
- Dùng useActionState với linkTelegramAction; không dùng thư viện form nào
- Hướng dẫn ba bước phải hiện ngay trên ô nhập, KHÔNG giấu sau nút "Xem hướng dẫn"
- Mọi chuỗi hiển thị bằng tiếng Việt
- Nút submit phải disabled khi đang gửi

# RULES
1. Comment đầu file giải thích ràng buộc của Telegram và nói rõ đó KHÔNG phải thiếu sót
   của thiết kế, kèm lý do vì sao nên nói điều đó với người dùng ngay tại chỗ.
2. Khi current khác null: hiện một dòng xác nhận đã nối, hiện chatId bằng font mono, và
   một form đổi với defaultValue là current.
3. Khi current là null: một danh sách ba bước đánh số, mỗi bước một câu, chữ /start hiện
   trong thẻ code.
4. Ô nhập có name="chatId", inputMode="numeric", font mono, và aria-label riêng vì nhãn
   hiển thị nằm ở component cha.
5. Dùng useActionResult để hiện toast thành công hoặc lỗi; không tự viết useEffect theo dõi
   state.
6. Có một link mở Telegram với target="_blank" và rel="noreferrer noopener".
7. Trong lúc pending, nút hiện icon xoay thay cho chữ.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không hướng dẫn
tạo bot, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Hướng dẫn ba bước hiện thẳng trên trang, không sau nút nào
- [ ] Comment đầu file nói rõ đây là ràng buộc chống spam của Telegram
- [ ] Hai trạng thái đã nối và chưa nối đều render đủ
- [ ] inputMode="numeric" và aria-label có mặt
- [ ] Dùng useActionResult, không có useEffect tự viết
- [ ] rel="noreferrer noopener" trên link ra ngoài
```

**Vì sao prompt này viết như vậy.** Sự thật "không có API nào tra chatId từ số điện thoại" đứng ở CONTEXT là để chặn trước một hành vi rất hay gặp: mô hình sẽ thiết kế một form nhập username Telegram rồi viết một hàm server giả định có API tra cứu, và code đó trông hợp lý cho tới khi bạn chạy thử. Nói thẳng rằng API đó không tồn tại tiết kiệm cho bạn một vòng sửa. Câu "học sinh cấp ba, phần lớn chưa từng nghe chữ chat ID" là thứ định giọng cho ba bước hướng dẫn — không có nó, mô hình viết "Nhập Chat ID của bạn" và coi như xong. CONSTRAINTS cấm giấu hướng dẫn sau một nút chống lại một thói quen thiết kế phổ biến và sai ở đúng chỗ này: người cần hướng dẫn nhất là người ít chịu đi tìm nó nhất. RULES số 5 chỉ đích danh `useActionResult` vì nếu không, mô hình viết lại một `useEffect` theo dõi `state` — đúng cái effect đã bị nhân bản chín lần trong dự án trước khi được gom thành một hook chung ở Chương 21.

---

## 37.15 Nếu bị kẹt

**Terminal in ra `[email → ...]` thay vì gửi thư thật.** Đúng như thiết kế: `hasSmtp` đang là `false`. Kiểm `.env` có cả `SMTP_HOST` lẫn `SMTP_USER` không — thiếu một trong hai là đủ để rơi vào nhánh console. Và nhớ khởi động lại `npm run dev` sau khi sửa `.env`.

**`Error: Invalid login: 535-5.7.8 Username and Password not accepted`.** Bạn đang dùng mật khẩu Gmail thường. Google chặn cách đó. Bật xác thực hai lớp rồi tạo App password, dán chuỗi mười sáu ký tự đó vào `SMTP_PASSWORD`.

**`Error: 140... wrong version number`.** Cặp port và `secure` đặt sai. Port 587 thì `secure` phải là `false`, port 465 thì `true`. Kiểm `SMTP_PORT` trong `.env` có đúng là số bạn nghĩ không — một khoảng trắng thừa cũng đủ làm `Number()` trả `NaN`.

**Email gửi được nhưng vào thư rác.** Ba nguyên nhân theo thứ tự khả năng. Một: `SMTP_FROM` khác domain với `SMTP_USER` — nhiều nhà cung cấp coi đó là giả mạo. Hai: chỉ có `html` mà thiếu `text`. Ba: domain gửi chưa có bản ghi SPF và DKIM ở DNS — đây là việc của người quản trị domain, không sửa được bằng code.

**Email hiện đúng ở Gmail và vỡ ở Outlook.** Gần như chắc chắn bạn đã thêm CSS ngoài phạm vi cho phép. Mở lại mục 37.6 và kiểm: mọi style có inline không, có thẻ `<div>` nào đang dùng flexbox không, có `<style>` trong `<head>` không.

**Người nhận thấy `&lt;` hoặc `&amp;` trong nội dung email.** Double-escaping. Dữ liệu đã được escape một lần ở đâu đó trước khi tới `renderEmail`, hoặc thứ tự bốn `replace` bị đảo và `&` không còn đứng đầu.

**Telegram trả `chat not found`.** `chatId` sai. Nhờ người dùng nhắn lại `/start` cho bot và đọc lại dãy số. Kiểm cả việc có dán nhầm username `@tenban` vào ô số không — biểu thức kiểm ở Server Action sẽ chặn, nhưng nếu dữ liệu cũ đã lưu trước khi có biểu thức đó thì nó vẫn nằm trong database.

**Telegram trả `bot was blocked by the user`.** Người dùng đã chặn bot. Không có cách nào gửi tiếp cho tới khi họ bỏ chặn. Cách xử lý đúng là xoá `telegramChatId` của họ để hệ thống ngừng gọi vô ích.

**Telegram trả `can't parse entities`.** Nội dung chứa ký tự HTML chưa escape. Kiểm `escapeHtml` có được gọi cho cả `title` lẫn `body` trong `sendTelegram` không.

**Mọi thứ chạy ở máy bạn, im lặng trên server.** Biến môi trường chưa được đặt ở nơi deploy. Trên Vercel, `.env` ở máy bạn không tự lên; phải vào phần Environment Variables của dự án và đặt lại từng biến, rồi deploy lại — đặt biến xong mà không deploy lại thì bản đang chạy vẫn dùng giá trị cũ.

**Thao tác của người dùng chậm hẳn từ khi thêm kênh mới.** Ai đó đã `await` một hàm gửi trong `notify` thay vì trong `deliverExternal`. Tìm mọi lời gọi `send*` và kiểm chúng nằm ở đâu.

**Muốn xem email trông thế nào mà không cần SMTP thật.** Có những dịch vụ SMTP dùng cho thử nghiệm: chúng nhận email và hiện trong một hộp thư trên web thay vì gửi đi thật, và cho bạn xem bản dựng trên nhiều client email khác nhau. Chúng nhận cấu hình SMTP đúng như một máy chủ thường, nên chỉ cần đổi bốn biến trong `.env`.

**Đọc thêm ở đâu.** Tài liệu Nodemailer ở `nodemailer.com` ngắn và có ví dụ chạy được — đọc mục "SMTP transport" và mục "Message configuration". Với Telegram, `core.telegram.org/bots/api` là nguồn chính xác duy nhất; tìm tới mục `sendMessage` và mục "Formatting options" để biết đúng những thẻ HTML nào được phép. Tránh các bài blog dạy nhúng CSS hiện đại vào email — chúng thường thử trên Gmail web rồi kết luận là chạy được.

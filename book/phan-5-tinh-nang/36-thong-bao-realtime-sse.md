# Chương 36 — Thông báo realtime: server nói trước bằng SSE

> **Sau chương này bạn làm được gì**
> - Giải thích được vì sao LostLink chọn Server-Sent Events chứ không phải WebSocket, và nói được trường hợp nào thì lựa chọn đó sai
> - Viết ra định dạng SSE thô bằng tay, từng dòng một, và biết dòng trống có ý nghĩa gì
> - Dựng một Route Handler trả về `ReadableStream` giữ mở lâu, với ba header bắt buộc cộng `X-Accel-Buffering`
> - Dọn tài nguyên đúng chỗ bằng `request.signal.addEventListener('abort', …)` để kết nối chết không tích lại trong RAM
> - Giải thích được vì sao có heartbeat 25 giây, và chuyện gì xảy ra nếu bỏ nó đi
> - Nói đúng giới hạn của một bus nằm trong RAM khi ứng dụng chạy nhiều instance, và vì sao vẫn cần vòng poll 60 giây bên cạnh SSE
> - Nối `EventSource` ở phía trình duyệt và biết ba việc nó tự làm hộ
>
> **Bạn cần có trước:** Chương 9 (Next.js, Route Handler), Chương 20 (Server Actions), Chương 33 (bảng `notifications` và luồng gửi thông báo).   **Thời gian ước lượng:** 180 phút

Buổi trưa thứ Ba, một bạn học sinh làm mất cái máy tính Casio trong giờ ra chơi. Bạn ấy vào LostLink, báo mất, rồi cất điện thoại đi học tiếp.

Từ giờ tới lúc có người nhặt được và đăng tin, có thể là mười phút, có thể là hai ngày. Bạn ấy không biết. Nên bạn ấy làm cái việc mà ai cũng làm: cứ vài phút lại mở trang ra, kéo xuống, tải lại. Không có gì. Tải lại. Không có gì.

Đó là một cách dùng phần mềm rất tệ, và lỗi không nằm ở người dùng. Lỗi nằm ở chỗ trình duyệt và server đang nói chuyện theo một kiểu chỉ cho phép **trình duyệt hỏi trước**. Server biết tin vui từ ba mươi giây trước rồi, nhưng nó không có cách nào gọi cho ai. Nó phải chờ có người bấm F5.

Chương này gỡ đúng cái nút đó: làm sao để server nói trước.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới cách gửi thư giấy. Bình thường bạn viết thư hỏi bưu điện "có gì cho tôi không", họ trả lời "không", bạn lại viết thư hỏi tiếp — mệt và chậm. Cách khác: bạn tới bưu điện, mở sẵn một đường dây điện thoại, và cứ để đó. Khi nào có thư tới, người ở bưu điện nhấc máy nói luôn. Bạn không phải hỏi lần nào nữa. Đường dây mở sẵn đó chính là thứ chương này dựng.

---

## 36.1 Vì sao HTTP thường không làm được

HTTP — giao thức mà mọi trang web chạy trên đó — có một hình dạng cố định: client gửi một request, server trả một response, kết nối đóng. Xong. Muốn biết tin mới, client phải gửi request tiếp.

Cách ngây thơ nhất để có cảm giác realtime là **polling**: cứ năm giây gửi một request hỏi "có gì mới không". Cách này chạy được và rất dễ viết, nhưng hãy đếm chi phí. Một trường có bốn trăm học sinh đang mở trang. Mỗi người hỏi mỗi năm giây là tám mươi request mỗi giây tới server, hai mươi bốn giờ một ngày, và **gần như toàn bộ đều trả lời "không có gì"**. Đó là tám mươi lần mở kết nối, tám mươi lần xác thực session, tám mươi truy vấn database mỗi giây để nói không.

Bạn có thể tăng chu kỳ lên ba mươi giây cho đỡ tốn. Nhưng khi đó người dùng chờ trung bình mười lăm giây mới thấy thông báo, và cái cảm giác "hệ thống này sống" biến mất.

Đây là một đánh đổi không có điểm ngọt: giảm tải thì chậm, muốn nhanh thì tốn. Cách thoát ra không nằm ở việc chọn con số tốt hơn, mà ở chỗ đổi hình dạng cuộc trò chuyện — **giữ một kết nối mở, và để server ghi vào đó khi nào nó muốn.**

Có ba công nghệ làm được việc đó, và chúng khác nhau ở chỗ ai được nói.

**WebSocket** mở một kênh hai chiều. Sau một bước bắt tay, kết nối HTTP được nâng cấp thành một giao thức khác hẳn, và từ đó hai bên gửi tin cho nhau bất cứ lúc nào. Đây là thứ Google Docs hay một phòng chat cần.

**Long polling** là polling nhưng server cố tình không trả lời ngay: nó giữ request treo tới ba mươi giây, có tin thì trả về, không có tin thì trả về rỗng và client hỏi lại. Đây là cách người ta làm trước khi có lựa chọn tốt hơn.

**Server-Sent Events (SSE)** mở một kết nối HTTP thường, nhưng response không bao giờ kết thúc. Server cứ ghi thêm text vào đó, mỗi lần một mẩu, và trình duyệt đọc từng mẩu ngay khi tới. Một chiều: chỉ server nói xuống được.

---

## 36.2 Vì sao LostLink chọn SSE

Comment đầu file `bus.ts` nói thẳng lý do, và đáng đọc trước khi đọc code:

```ts
// src/server/notifications/bus.ts
/**
 * src/server/notifications/bus.ts
 *
 * Kênh phát thông báo realtime trong tiến trình.
 *
 * Cách hoạt động: trình duyệt mở một kết nối SSE (Server-Sent Events) tới
 * `/api/notifications/stream` và giữ nó mở. Khi có thông báo mới, tầng nghiệp
 * vụ gọi `publish(userId, payload)`, bus tìm mọi kết nối đang mở của người đó
 * rồi đẩy dữ liệu xuống.
 *
 * Vì sao SSE mà không phải WebSocket: thông báo chỉ đi một chiều từ server
 * xuống client. SSE là HTTP thường, tự động kết nối lại khi rớt mạng, không
 * cần thư viện nào ở cả hai đầu. WebSocket giải quyết bài toán hai chiều —
 * ở đây không có bài toán đó.
 */
```

Câu cuối là câu quan trọng nhất: *ở đây không có bài toán đó*. Bốn lý do cụ thể đứng sau nó.

**Thông báo chỉ đi một chiều.** Server báo "có người nhặt được đồ giống của bạn". Trình duyệt không cần gửi gì ngược lên qua kênh này — mọi hành động của người dùng, kể cả đánh dấu đã đọc, đi qua Server Action như mọi thao tác khác trong ứng dụng. Chọn WebSocket cho một bài toán một chiều là mua một chiếc xe bảy chỗ để chở một người.

**SSE là HTTP thường.** Không nâng cấp giao thức, không bắt tay riêng. Nghĩa là mọi thứ trên đường đi đều hiểu nó: proxy của trường, tường lửa, CDN, và quan trọng nhất là hạ tầng của Vercel nơi ứng dụng chạy. WebSocket cần hỗ trợ riêng ở từng chặng, và trên nhiều nền tảng serverless nó không được hỗ trợ hoặc tính tiền theo cách khác hẳn.

**SSE tự kết nối lại.** Học sinh đi từ sân trường vào phòng thí nghiệm, wifi rớt mất bốn giây rồi nối lại. Trình duyệt tự mở lại kết nối SSE mà không cần một dòng code nào. Với WebSocket, việc kết nối lại là chuyện bạn phải tự viết — và tự viết cho đúng thì phải có exponential backoff, phải phân biệt lỗi tạm với lỗi vĩnh viễn, phải xử lý trường hợp tab bị treo trong nền. Đó là lý do gần như ai dùng WebSocket cũng kéo theo một thư viện.

**Không cần thư viện ở cả hai đầu.** Server ghi text ra một stream. Trình duyệt có sẵn class `EventSource` từ hơn mười năm nay. Không thêm dependency nào vào `package.json`, không thêm kilobyte nào vào bundle gửi xuống điện thoại học sinh.

> **ĐÁNH ĐỔI.** SSE mất gì? Ba thứ. Thứ nhất, không gửi ngược lên được — nếu sau này LostLink có tính năng chat giữa người mất và người nhặt thì SSE không đủ, phải thêm WebSocket cho riêng phần đó. Thứ hai, dữ liệu chỉ là text UTF-8; muốn gửi binary phải mã hoá base64, tốn thêm một phần ba dung lượng. Thứ ba, trình duyệt giới hạn số kết nối HTTP/1.1 tới cùng một domain ở khoảng sáu — mở bảy tab LostLink cùng lúc trên HTTP/1.1 thì tab thứ bảy treo chờ. Trên HTTP/2 giới hạn này biến mất, và mọi deploy production ngày nay đều là HTTP/2, nên trong thực tế đây là vấn đề của môi trường dev.

---

## 36.3 Định dạng SSE thô: đọc được bằng mắt

Điều làm SSE dễ chịu là bạn không cần thư viện để hiểu nó. Định dạng chỉ là text theo dòng, và comment đầu file route viết ra nguyên hình dạng đó:

```ts
// src/app/api/notifications/stream/route.ts
/**
 * src/app/api/notifications/stream/route.ts
 *
 * Endpoint SSE (Server-Sent Events). Trình duyệt mở kết nối này một lần rồi
 * giữ mở; server đẩy dữ liệu xuống bất cứ lúc nào có thông báo mới.
 *
 * Định dạng SSE rất đơn giản — chỉ là text theo dòng:
 *
 *     event: notification
 *     data: {"id":"...","title":"..."}
 *     <dòng trống kết thúc một message>
 *
 * Ba header bắt buộc:
 *   Content-Type: text/event-stream   — báo cho trình duyệt đây là SSE
 *   Cache-Control: no-store           — không được cache, đây là dòng chảy liên tục
 *   X-Accel-Buffering: no             — bảo proxy (nginx) đừng gom buffer rồi mới gửi
 *
 * `runtime = 'nodejs'` là bắt buộc: handler này giữ kết nối lâu và chạm vào
 * bus trong bộ nhớ, hai thứ Edge Runtime không làm được.
 */
```

Bốn loại dòng, mỗi loại một chữ đứng trước dấu hai chấm.

**`data:`** là dòng duy nhất bắt buộc. Nội dung sau dấu hai chấm là thứ tới tay client. Muốn gửi nhiều dòng thì viết nhiều dòng `data:` liên tiếp, và trình duyệt nối chúng lại bằng ký tự xuống dòng. LostLink không dùng cách đó — nó gửi một chuỗi JSON trên một dòng, vì JSON không bao giờ chứa ký tự xuống dòng thô nếu bạn dùng `JSON.stringify`.

**`event:`** đặt tên cho message. Không có dòng này, message tới client dưới tên mặc định `message`. Có nó, client nghe bằng `addEventListener('notification', …)` — và đó là cách một stream duy nhất phục vụ được nhiều loại tin khác nhau về sau mà không phải thêm endpoint.

**`retry:`** nói cho trình duyệt biết chờ bao lâu trước khi tự nối lại sau khi đứt. Đơn vị là mili giây.

**Dòng bắt đầu bằng dấu hai chấm mà không có tên** là comment. Trình duyệt đọc nó rồi bỏ đi. Nghe vô dụng, nhưng đây là công cụ chính để giữ kết nối sống — quay lại ở mục 36.8.

Và luật quan trọng nhất: **một dòng trống kết thúc một message.** Không có dòng trống, trình duyệt vẫn đang chờ phần còn lại và không giao gì cho code của bạn. Đây là lỗi số một khi tự viết SSE, vì nó im lặng: server ghi, mạng chuyển, không có lỗi nào ở đâu cả, chỉ là callback không bao giờ chạy. Trong code, dòng trống đó là ký tự `\n` thứ hai ở cuối mỗi chuỗi:

```ts
// src/app/api/notifications/stream/route.ts
        write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`)
```

Đọc kỹ: `\n` đầu tiên kết thúc dòng `event:`, dòng `data:` bắt đầu và kết thúc bằng `\n` thứ hai, rồi `\n` thứ ba tạo ra dòng trống. Ba ký tự xuống dòng cho một message hai dòng.

> **DỪNG LẠI VÀ THỬ.** Mở terminal, chạy `curl -N http://localhost:3000/api/notifications/stream` khi chưa đăng nhập. Bạn sẽ thấy "Chưa đăng nhập." Bây giờ mở DevTools ở tab đã đăng nhập, sang thẻ Network, tìm request `stream`, bấm vào nó rồi mở thẻ EventStream. Để đó và làm một thao tác sinh thông báo ở tab khác. Bạn sẽ thấy từng dòng chảy xuống theo thời gian thật. Cờ `-N` của `curl` nghĩa là không gom buffer — thiếu nó bạn sẽ ngồi nhìn màn hình trống dù dữ liệu vẫn đang tới.

---

## 36.4 Ba header, và cái thứ tư không có trong chuẩn

```ts
// src/app/api/notifications/stream/route.ts
  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    },
  })
```

**`content-type: text/event-stream`** là thứ bật toàn bộ cơ chế. `EventSource` ở client sẽ từ chối và bắn lỗi nếu response trả về `text/plain` hay `application/json`. Phần `charset=utf-8` không thừa: thông báo tiếng Việt có dấu, và một stream không khai charset có thể bị đọc thành `Đã tìm thấy` hiện ra dạng ký tự vỡ.

**`cache-control: no-store, no-transform`** làm hai việc khác nhau. `no-store` cấm mọi tầng trên đường đi lưu lại response — mà một response không bao giờ kết thúc thì việc lưu nó lại chỉ có thể dẫn tới treo. `no-transform` cấm proxy tự ý nén hoặc biến đổi nội dung; gzip trên một stream là công thức chuẩn để dữ liệu bị giữ trong buffer nén cho tới khi đủ một khối.

**`connection: keep-alive`** là tàn tích của HTTP/1.1, nơi mặc định là đóng kết nối sau mỗi response. Trên HTTP/2 header này bị bỏ qua, nhưng để lại thì không hại gì và giúp môi trường dev chạy HTTP/1.1 cư xử đúng.

Header thứ tư là thứ tốn nhiều giờ debug nhất của người mới.

**`x-accel-buffering: no`** không nằm trong bất kỳ chuẩn nào. Đây là một quy ước riêng mà nginx hiểu. Mặc định nginx làm một việc rất hợp lý cho trang web thường: nó gom output của ứng dụng vào buffer, chờ đầy vài kilobyte hoặc chờ response kết thúc, rồi mới gửi cho client một thể. Với một trang HTML, cách đó giảm số gói tin và nhanh hơn.

Với SSE, cách đó giết chết tính năng. Một message thông báo dài chừng hai trăm byte. Nginx nhận nó, thấy chưa đầy buffer, và đợi. Đợi tin thứ hai. Rồi tin thứ ba. Người dùng ngồi trước màn hình không thấy gì trong khi server đã gửi từ mười phút trước. Triệu chứng đặc trưng của lỗi này: **mọi thứ chạy hoàn hảo ở localhost và im lặng ở production.**

Header đó bảo nginx tắt buffer cho riêng response này. Cần nói rõ: Vercel không dùng nginx, nên trong bản deploy hiện tại của LostLink header này không đổi gì. Nó ở đó vì hai lý do — nếu ai đó tự host sau lưng nginx thì hệ thống vẫn chạy, và vì nó vô hại ở nơi không ai đọc tới.

> **CHẾ ĐỘ HỎNG.** Chạy dev thì thông báo hiện tức thì; deploy lên server công ty thì thông báo tới thành cụm, mười lăm giây một lần hoặc lâu hơn, đôi khi ba cái cùng lúc. Không có lỗi trong console, không có lỗi trong log server. Đây gần như chắc chắn là buffer ở tầng proxy. Kiểm theo thứ tự: một, mở DevTools thẻ Network xem request `stream` có `x-accel-buffering: no` trong response headers không; hai, xem có tầng CDN nào trước proxy không, vì một số CDN nén mọi thứ trừ khi có `no-transform`; ba, nếu tự cấu hình nginx thì thêm `proxy_buffering off;` cho location đó. Đừng sửa code trước khi kiểm ba thứ này — code không sai.

---

## 36.5 `runtime = 'nodejs'`, và vì sao Edge không dùng được

Hai dòng ngắn ngay dưới phần import quyết định handler này chạy ở đâu:

```ts
// src/app/api/notifications/stream/route.ts
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
```

Next.js chạy code server được ở hai môi trường. **Node.js runtime** là Node đầy đủ với mọi API quen thuộc. **Edge Runtime** là một môi trường JavaScript rút gọn, giống Web Worker hơn giống Node, chạy được ở hàng trăm điểm gần người dùng nên khởi động cực nhanh và độ trễ mạng thấp.

Edge nghe hấp dẫn, và với phần lớn API đọc dữ liệu thì nó là lựa chọn tốt. Với handler này thì không, vì hai lý do được ghi trong comment đầu file: *giữ kết nối lâu* và *chạm vào bus trong bộ nhớ*.

**Lý do thứ nhất là thời gian sống.** Một hàm Edge được thiết kế cho việc chạy vài chục mili giây rồi kết thúc. Nền tảng giới hạn thời gian nó được phép chạy, và giới hạn đó tính bằng giây. SSE của LostLink muốn giữ kết nối hàng giờ. Hai thứ đó không tương thích về bản chất, không phải về cấu hình.

**Lý do thứ hai sâu hơn và đáng nhớ hơn.** Bus của LostLink là một `Set` nằm trong RAM của tiến trình. Nó chỉ hoạt động khi hàm gọi `publish` và hàm gọi `subscribe` **cùng sống trong một tiến trình, và tiến trình đó còn sống giữa hai lời gọi**. Edge Runtime không cho bạn giả định điều đó: mỗi request có thể rơi vào một isolate khác, ở một thành phố khác, và isolate bị dọn đi bất cứ lúc nào. Một `Set` toàn cục ở Edge là một `Set` có thể trống rỗng ở request kế tiếp mà không báo gì.

Còn `dynamic = 'force-dynamic'` giải quyết một chuyện khác: nó cấm Next.js coi route này là tĩnh và dựng sẵn kết quả lúc build. Một stream vô tận mà bị đem đi dựng sẵn thì quá trình build sẽ treo, hoặc tệ hơn, mọi người dùng nhận cùng một bản chụp đông cứng.

> **TỪ HỆ THỐNG THẬT.** Hai dòng `export const` này nằm ở `src/app/api/notifications/stream/route.ts`, dòng 25 và 26, ngay sau phần import. Trong toàn bộ LostLink chỉ có vài route cần chúng, và mỗi lần chúng xuất hiện đều là vì cùng một loại lý do: route đó đụng tới thứ gì đó phải sống lâu hơn một request.

---

## 36.6 `ReadableStream`: viết vào một response chưa kết thúc

Mọi Route Handler bạn viết cho tới giờ đều trả về một `Response` với nội dung đã có sẵn — một chuỗi JSON, một đoạn HTML, một file SVG. Ở đây nội dung chưa tồn tại lúc trả về, và phần lớn nó sẽ được sinh ra sau đó nhiều giờ.

Web Streams API cho phép chính xác việc đó. `Response` nhận vào một `ReadableStream`, và stream đó là một cái vòi mà bạn giữ tay điều khiển:

```ts
// src/app/api/notifications/stream/route.ts
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return new Response('Chưa đăng nhập.', { status: 401 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      let closed = false

      function write(chunk: string) {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(chunk))
        } catch {
          closed = true
        }
      }
```

**Dòng 2–5** kiểm quyền trước khi làm bất cứ gì khác. Đây là một stream cá nhân — mỗi người chỉ nhận thông báo của chính mình — nên không có người dùng thì trả về 401 ngay, không mở stream nào cả. Chú ý thứ tự: nếu mở stream trước rồi mới kiểm, bạn sẽ có một kết nối treo lơ lửng chờ được dọn.

**Dòng 7** tạo một `TextEncoder`. Stream làm việc với byte, không với chuỗi, nên mọi thứ ghi ra phải qua bước chuyển chuỗi thành `Uint8Array`. Tạo một lần ở ngoài chứ không tạo lại mỗi lần ghi.

**Dòng 9–11** là chỗ Next.js gọi vào khi trình duyệt bắt đầu đọc stream. Hàm `start` nhận một `controller`, và `controller.enqueue(bytes)` là động tác đẩy dữ liệu xuống.

**Dòng 12 tới hết** bọc `enqueue` trong một hàm `write` có hai lớp bảo vệ. Cờ `closed` chặn mọi lần ghi sau khi đã dọn. Khối `try/catch` bắt trường hợp còn khó chịu hơn: client đóng tab **giữa lúc** một lời gọi `enqueue` đang chạy. Khi đó `enqueue` ném lỗi vì controller đã đóng, và nếu không bắt thì lỗi đó nổi lên trong một `setInterval` — nơi không có ai bắt được nó và tiến trình có thể chết theo.

Cách viết này là một mẫu đáng nhớ: **khi một hàm chạy trong callback định kỳ và tài nguyên nó đụng tới có thể biến mất bất cứ lúc nào, hãy để lỗi chết ngay tại chỗ chứ đừng để nó bay lên.** Khối `catch` rỗng ở đây không phải sự cẩu thả, nó là quyết định — và cờ `closed = true` bên trong nói rõ ý định: không phải bỏ qua lỗi, mà là ghi nhận rằng kết nối đã chết rồi.

Hai dòng đầu tiên được ghi vào stream có công dụng riêng:

```ts
// src/app/api/notifications/stream/route.ts
      // Dòng comment SSE (bắt đầu bằng dấu hai chấm) để mở kết nối ngay lập tức.
      write(': ket noi mo\n\n')
      write('retry: 5000\n\n')
```

Byte đầu tiên là thứ khiến trình duyệt coi kết nối là "đã mở" và bắn sự kiện `open`. Không có nó, trình duyệt vẫn ở trạng thái đang kết nối cho tới khi có thông báo đầu tiên — có thể là hai ngày sau. Nội dung `ket noi mo` không dấu là có chủ ý nhỏ: đây là byte chạy trước khi bất cứ ai kịp kiểm tra encoding.

Dòng `retry: 5000` đặt thời gian chờ trước khi trình duyệt tự nối lại, năm giây. Mặc định của phần lớn trình duyệt là ba giây; năm giây giảm bớt số lần gõ cửa khi server đang khởi động lại sau một lần deploy.

---

## 36.7 Dọn dẹp: `abort` là tín hiệu duy nhất bạn có

Một kết nối SSE kết thúc theo cách không giống bất cứ request nào khác. Không có ai gọi hàm nào để báo. Người dùng đóng tab, hoặc chuyển sang trang khác, hoặc đi vào thang máy mất sóng — và phía server chỉ đơn giản là không còn ai ở đầu dây bên kia.

Nếu bạn không phát hiện ra chuyện đó, mỗi lần một người mở trang là một `Subscriber` được thêm vào `Set` và không bao giờ được lấy ra. Sau một tuần, `Set` chứa hàng chục nghìn subscriber trỏ tới những controller đã chết, và mỗi lần `publish` chạy là một vòng lặp qua toàn bộ đống đó. Đây là **memory leak** — rò rỉ bộ nhớ — ở dạng kinh điển nhất của nó.

Tín hiệu bạn có là `request.signal`:

```ts
// src/app/api/notifications/stream/route.ts
      function cleanup() {
        if (closed) return
        closed = true
        clearInterval(heartbeat)
        unsubscribe()
        try {
          controller.close()
        } catch {
          // Đã đóng từ phía client rồi.
        }
      }

      request.signal.addEventListener('abort', cleanup)
```

`request.signal` là một `AbortSignal` — cùng loại object bạn dùng để huỷ một `fetch`. Runtime bắn sự kiện `abort` trên nó khi client biến mất, và đó là móc duy nhất bạn có.

Hàm `cleanup` làm bốn việc theo đúng thứ tự đó, và thứ tự có ý nghĩa.

**`if (closed) return`** làm cho hàm này gọi bao nhiêu lần cũng được. Trong ngôn ngữ chung, một hàm như vậy gọi là **idempotent** — chạy nhiều lần cho cùng kết quả như chạy một lần. Cần tính chất này vì `abort` có thể bắn hai lần trong một số tình huống, và vì `cleanup` cũng có thể được gọi từ nhánh lỗi.

**`clearInterval(heartbeat)`** dừng bộ đếm. Bỏ dòng này thì cứ hai mươi lăm giây lại có một hàm cố ghi vào một stream đã chết, mãi mãi, cho mọi kết nối từng tồn tại.

**`unsubscribe()`** gỡ subscriber khỏi `Set`. Đây là dòng chống rò rỉ.

**`controller.close()`** đóng stream từ phía server, bọc trong `try/catch` vì nếu client đã đóng trước thì controller đã ở trạng thái đóng và lời gọi này ném lỗi. Comment trong khối `catch` nói đúng chuyện gì đang xảy ra thay vì để một khối rỗng bí ẩn.

> **DỪNG LẠI VÀ THỬ.** Thêm tạm `console.log('mở', connectionCount())` sau `subscribe(...)` và `console.log('đóng', connectionCount())` trong `cleanup`. Chạy dev, mở ba tab, xem số đếm lên 1, 2, 3. Đóng từng tab và xem nó xuống. Bây giờ comment dòng `request.signal.addEventListener('abort', cleanup)` lại, chạy lại, và đóng tab: số đếm không xuống. Bạn vừa tự tạo ra một memory leak và tự nhìn thấy nó — nhanh hơn đọc mười trang lý thuyết.

---

## 36.8 Heartbeat 25 giây

Có một sự thật khó chịu về mạng: **một kết nối im lặng là một kết nối bị coi là chết.**

Giữa trình duyệt và ứng dụng của bạn có nhiều thiết bị. Router wifi của trường, tường lửa, load balancer, có thể một CDN. Mỗi thiết bị đó giữ một bảng kết nối đang mở, và bảng thì có giới hạn, nên chúng đều có một quy tắc: kết nối nào không có dữ liệu chạy qua trong N giây thì dọn đi. N thường nằm giữa ba mươi và một trăm hai mươi giây. Load balancer của nhiều nhà cung cấp mặc định sáu mươi giây.

Kết nối SSE của LostLink có thể im lặng hàng giờ — vì không có thông báo nào là chuyện bình thường. Nhìn từ router, một kết nối như vậy không phân biệt được với một kết nối đã chết.

Cách sửa là gửi một thứ vô nghĩa, đều đặn:

```ts
// src/app/api/notifications/stream/route.ts
/** Gửi ping mỗi 25 giây để proxy và trình duyệt không tự đóng kết nối rảnh rỗi. */
const HEARTBEAT_MS = 25_000
```

```ts
// src/app/api/notifications/stream/route.ts
      const heartbeat = setInterval(() => write(': ping\n\n'), HEARTBEAT_MS)
```

Đây là chỗ dòng comment SSE trở nên có ích. Chuỗi `: ping\n\n` là một message hợp lệ về mặt giao thức, đúng chín byte, và `EventSource` ở client đọc nó rồi bỏ đi không gọi callback nào. Nhưng với mọi thiết bị trên đường đi thì đó là dữ liệu — kết nối này đang sống, đừng dọn nó.

Vì sao hai mươi lăm giây chứ không phải ba mươi hay sáu mươi? Vì con số nguy hiểm phổ biến nhất là sáu mươi, và bạn muốn ping ít nhất hai lần trong mỗi cửa sổ đó để một lần bị mất không đủ giết kết nối. Hai mươi lăm giây cho bạn hai lần ping trong năm mươi giây, còn dư mười giây phòng hờ mạng chậm. Chi phí: mỗi kết nối tốn chín byte mỗi hai mươi lăm giây, tức khoảng ba mươi kilobyte một ngày cho bốn trăm người dùng cùng online. Không đáng để bàn.

> **CHẾ ĐỘ HỎNG.** Triệu chứng: thông báo chạy tốt trong nửa phút đầu, rồi cứ đúng chừng một phút lại thấy trong Network một request `stream` mới thay cho request cũ, và người dùng thỉnh thoảng mất một thông báo. Nguyên nhân gần như chắc chắn là heartbeat quá thưa hoặc bị bỏ. Kiểm `HEARTBEAT_MS` trước; nếu nó đã là 25 giây mà vẫn đứt, hạ xuống 15 và xem có hết không — nếu hết thì hạ tầng của bạn có timeout dưới ba mươi giây và đó là con số cần biết.

---

## 36.9 Bus: một `Set` trong RAM

Route Handler biết cách ghi vào stream. Tầng nghiệp vụ biết khi nào có thông báo mới. Hai bên cần một chỗ gặp nhau, và chỗ đó là bus.

```ts
// src/server/notifications/bus.ts
export type NotificationEvent = {
  id: string
  type: string
  title: string
  body: string
  url?: string | null
  createdAt: string
  unreadCount: number
}

type Subscriber = {
  userId: string
  send: (event: NotificationEvent | { type: 'ping' }) => void
}

const globalForBus = globalThis as unknown as { notificationBus?: Set<Subscriber> }
const subscribers: Set<Subscriber> = globalForBus.notificationBus ?? new Set()
if (process.env.NODE_ENV !== 'production') globalForBus.notificationBus = subscribers
```

`NotificationEvent` là hình dạng dữ liệu đi xuống client. Trường `createdAt` là `string` chứ không phải `Date` vì nó sẽ đi qua `JSON.stringify`, và một `Date` qua đó biến thành chuỗi ISO — khai đúng kiểu ngay từ đầu thì TypeScript không nói dối về thứ client nhận được.

Trường `unreadCount` đi kèm mỗi sự kiện là một quyết định nhỏ mà đáng: client cập nhật con số trên chuông ngay lập tức mà không cần gọi thêm một request để đếm.

Ba dòng cuối là mẫu quen thuộc với ai đã đọc Chương 12 về `db.ts`. Trong chế độ dev, Next.js nạp lại module mỗi lần bạn sửa file. Nạp lại nghĩa là `new Set()` chạy lại, và mọi subscriber đang mở biến mất khỏi bus trong khi kết nối SSE của chúng vẫn sống — sau một lần sửa code, thông báo im lặng cho tới khi người dùng tự tải lại trang. Gắn `Set` vào `globalThis` làm nó sống sót qua các lần nạp lại. Ở production không cần vì không có hot reload, và câu lệnh `if` để nguyên biến toàn cục sạch.

Hai hàm chính ngắn tới mức gần như không cần giải thích:

```ts
// src/server/notifications/bus.ts
/** Đăng ký một kết nối. Trả về hàm huỷ đăng ký — nhớ gọi khi client ngắt. */
export function subscribe(userId: string, send: Subscriber['send']): () => void {
  const subscriber: Subscriber = { userId, send }
  subscribers.add(subscriber)
  return () => {
    subscribers.delete(subscriber)
  }
}

/** Đẩy một thông báo tới mọi tab đang mở của một người. */
export function publish(userId: string, event: NotificationEvent) {
  for (const subscriber of subscribers) {
    if (subscriber.userId !== userId) continue
    try {
      subscriber.send(event)
    } catch {
      // Kết nối đã chết mà chưa kịp gọi unsubscribe. Bỏ nó ra khỏi tập.
      subscribers.delete(subscriber)
    }
  }
}
```

Hai chi tiết đáng chú ý.

**`subscribe` trả về hàm huỷ chứ không trả về một id.** Người gọi không cần biết gì về cấu trúc bên trong bus — họ nhận một hàm, gọi nó khi xong. Mẫu này giống hệt cách `useEffect` của React trả về hàm cleanup, và nó tránh được cả một lớp bug: không có id nào để lưu nhầm, không có id nào để gọi huỷ hai lần với hậu quả khác nhau.

**`publish` xoá subscriber ngay trong khối `catch`.** Đây là lớp phòng thủ thứ hai sau `cleanup`. Có những cách chết mà `abort` không bắn — tiến trình bị đình lại rồi tỉnh dậy, một lỗi ở tầng dưới — và khi đó lời gọi `send` ném lỗi. Xoá tại chỗ nghĩa là bus tự lành lại thay vì tích rác. Xoá phần tử khỏi một `Set` trong lúc đang lặp qua chính nó là hợp lệ trong JavaScript, và đó không phải chuyện đúng với mọi cấu trúc dữ liệu trong mọi ngôn ngữ.

Còn một hàm thứ ba, ba dòng, phục vụ một mục đích không hiển nhiên:

```ts
// src/server/notifications/bus.ts
/** Số kết nối đang mở — dùng cho trang chẩn đoán của admin. */
export function connectionCount(): number {
  return subscribers.size
}
```

Một hệ thống realtime mà không đo được số kết nối đang mở là một hệ thống bạn chỉ có thể đoán về nó. Con số này xuất hiện ở trang chẩn đoán của khu admin, và khi ai đó báo "em không nhận được thông báo", câu hỏi đầu tiên trả lời được ngay là: máy này có đang có kết nối nào không.

---

## 36.10 Giới hạn thật của bus, và vòng poll 60 giây

Đây là mục quan trọng nhất chương, vì nó nói về chỗ thiết kế này không đủ — và một cuốn sách chỉ khoe chỗ đúng thì không dạy được gì.

Comment đầu file viết nó ra bằng chữ in hoa:

```ts
// src/server/notifications/bus.ts
 * GIỚI HẠN cần nói rõ: bus nằm trong RAM của một tiến trình. Trên Vercel với
 * nhiều instance, một thông báo phát ở instance A không tới được client đang
 * nối vào instance B. Client vẫn nhận được nhờ cơ chế poll dự phòng ở
 * `useNotifications`, chỉ là chậm hơn vài giây. Muốn realtime thật ở nhiều
 * instance thì thay bus này bằng Redis pub/sub.
```

Hình dung cụ thể. Ứng dụng đang chạy hai instance sau một load balancer. Học sinh A mở trang, request SSE của bạn ấy được chuyển tới instance 1, và một `Subscriber` được thêm vào `Set` nằm trong RAM của instance 1. Bây giờ học sinh B đăng một tin nhặt được. Request đó là một request khác, và load balancer có thể chuyển nó tới instance 2. Server Action chạy ở instance 2, tìm ra tin khớp, gọi `notify(...)`, và `notify` gọi `publish(userId_A, …)`.

Hàm `publish` đó chạy ở instance 2. Nó lặp qua `Set` của instance 2. `Set` đó không chứa subscriber của A — subscriber của A nằm ở instance 1, và hai tiến trình không chia sẻ RAM với nhau. Vòng lặp chạy hết mà không gửi gì. Không có lỗi. Không có log. Thông báo đơn giản là không tới.

Cần nói rõ thứ **không** bị mất: thông báo vẫn được ghi vào bảng `notifications` trước khi `publish` được gọi. Database là một, dùng chung cho mọi instance. Cái mất ở đây chỉ là **tính tức thì**, không phải dữ liệu.

Và đó là lý do có lưới an toàn ở client:

```tsx
// src/components/layout/notification-bell.tsx
 * Có thêm một vòng poll 60 giây làm lưới an toàn: khi ứng dụng chạy trên nhiều
 * instance, thông báo phát ở instance khác sẽ không tới qua SSE, nhưng vẫn tới
 * chậm hơn một phút qua vòng poll này.
```

```tsx
// src/components/layout/notification-bell.tsx
    const interval = setInterval(load, 60_000)
```

Mỗi phút, client gọi lại `fetchNotifications()` và đồng bộ lại danh sách từ database. Nếu SSE đã đưa thông báo tới rồi thì lần đọc này không đổi gì. Nếu SSE trượt vì lý do ở trên, thông báo xuất hiện muộn nhất sau sáu mươi giây.

Đây là một mẫu thiết kế đáng học, và nó có tên: **đường nhanh và đường chắc.** SSE là đường nhanh — thường tức thì, đôi khi trượt. Poll là đường chắc — luôn tới, không bao giờ nhanh. Kết hợp cả hai cho bạn trải nghiệm của đường nhanh với sự tin cậy của đường chắc, đổi lại một chút phức tạp và một request mỗi phút cho mỗi tab đang mở.

So sánh chi phí với polling thuần ở mục 36.1 để thấy khác biệt: polling năm giây là mười hai request mỗi phút cho mỗi người. Ở đây là một. Chậm gấp mười hai lần trong trường hợp xấu nhất, và trong trường hợp thường gặp thì nhanh hơn polling năm giây.

> **ĐÁNH ĐỔI.** Vì sao không bỏ hẳn SSE và chỉ giữ poll 60 giây cho gọn? Vì một phút là quá lâu ở đúng lúc quan trọng nhất. Khi học sinh vừa bấm "Xác nhận đây là đồ của tôi", phía bên kia cần thấy phản hồi trong vài giây, không phải một phút. Còn vì sao không bỏ poll và chỉ giữ SSE? Vì như vậy trên nhiều instance sẽ có những thông báo không bao giờ tới cho tới lần tải lại trang tiếp theo — và một hệ thống thông báo mất tin một cách im lặng thì tệ hơn không có hệ thống thông báo, bởi người dùng đã học cách tin nó.

---

## 36.11 `EventSource` ở phía trình duyệt

Toàn bộ phía client gọn tới mức đáng ngạc nhiên, và comment đầu file nói vì sao:

```tsx
// src/components/layout/notification-bell.tsx
/**
 * src/components/layout/notification-bell.tsx — chuông thông báo realtime.
 *
 * Kết nối SSE (Server-Sent Events) tới `/api/notifications/stream`. Trình duyệt
 * có sẵn `EventSource` để làm việc này, không cần thư viện.
 *
 * Ba việc `EventSource` lo hộ mà nếu tự viết bằng `fetch` sẽ phải tự làm:
 * tự kết nối lại khi rớt mạng, cắt đúng ranh giới từng message, và dừng khi
 * tab bị đóng.
 */
```

Ba việc đó đáng dừng lại một chút, vì chúng là toàn bộ lý do không tự viết.

**Tự kết nối lại.** Khi kết nối đứt, `EventSource` chờ đúng số mili giây mà server đã nói trong dòng `retry:` rồi mở lại. Tự làm bằng `fetch` nghĩa là bạn phải viết vòng lặp đó, và viết đúng thì phải xử lý cả trường hợp server trả 401 — nối lại vô hạn với một session đã hết hạn là cách tự tạo ra một cuộc tấn công vào chính server của mình.

**Cắt đúng ranh giới message.** Dữ liệu tới qua mạng theo từng gói tin, và ranh giới gói tin không trùng ranh giới message. Một message có thể tới thành ba mảnh, hoặc ba message tới trong một mảnh. `EventSource` giữ buffer, tìm dòng trống, và chỉ gọi callback khi đã có một message trọn vẹn. Tự làm việc này bằng `fetch` và `ReadableStream` là chừng ba mươi dòng code mà bạn sẽ phải viết đúng.

**Dừng khi tab đóng.** Trình duyệt tự đóng kết nối, và đó là thứ khiến `request.signal` ở server bắn `abort`.

Phần nối vào nằm trong một `useEffect`:

```tsx
// src/components/layout/notification-bell.tsx
  useEffect(() => {
    // Nạp danh sách lần đầu. `load` gọi setState, và quy tắc
    // `set-state-in-effect` cảnh báo mọi trường hợp như vậy — nhưng đây đúng là
    // công dụng của effect: lấy dữ liệu từ một hệ thống bên ngoài React khi
    // component xuất hiện. Không có cách nào tính sẵn nó trong lúc render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()

    const source = new EventSource('/api/notifications/stream')

    source.addEventListener('notification', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as {
        id: string
        title: string
        body: string
        url?: string | null
        createdAt: string
        unreadCount: number
      }
      setUnread(payload.unreadCount)
      setItems((prev) => [
        { ...payload, url: payload.url ?? null, type: 'SYSTEM', isRead: false },
        ...prev.filter((i) => i.id !== payload.id),
      ])
      setPulse(true)
      setTimeout(() => setPulse(false), 1600)
      toast(payload.title, {
        description: payload.body,
        action: payload.url
          ? {
              label: 'Xem',
              onClick: () => {
                window.location.href = payload.url!
              },
            }
          : undefined,
      })
    })

    // EventSource tự kết nối lại; ta chỉ cần không làm gì ở đây để nó tự lo.
    source.onerror = () => {}

    const interval = setInterval(load, 60_000)
    return () => {
      source.close()
      clearInterval(interval)
    }
  }, [load])
```

**Dòng 1–7** nạp danh sách lần đầu, kèm một comment giải thích vì sao tắt cảnh báo lint. Quy tắc `set-state-in-effect` tồn tại để bắt những effect chỉ tính toán lại từ props — thứ nên tính thẳng trong lúc render. Trường hợp này khác: dữ liệu đến từ server, không tính sẵn được. Tắt một quy tắc lint mà kèm bốn dòng giải thích là cách làm đúng; tắt nó không giải thích là cách một quy tắc lint mất hết ý nghĩa.

**Dòng 9** là toàn bộ việc mở kết nối. Một dòng.

**Dòng 11–19** đăng ký listener cho sự kiện tên `notification` — đúng cái tên server ghi trong dòng `event:`. Dữ liệu tới ở dạng chuỗi trong `event.data` và phải tự `JSON.parse`, vì SSE không biết gì về JSON, nó chỉ chuyển text.

**Dòng 20–25** cập nhật state. Đáng chú ý là `prev.filter((i) => i.id !== payload.id)` — lọc bỏ item cùng id trước khi chèn bản mới lên đầu. Đây là phòng thủ trước việc nhận trùng, và nhận trùng là chuyện có thật: sau khi `EventSource` nối lại, hoặc khi vòng poll và SSE cùng mang về một thông báo, cùng một id có thể tới hai lần. Không có dòng lọc đó thì danh sách xuất hiện hai dòng giống hệt nhau, và React cảnh báo trùng `key`.

**Dòng 26–27** bật hiệu ứng rung chuông trong 1,6 giây rồi tắt.

**Dòng 28–40** hiện một toast. Chi tiết nhỏ nhưng đúng: nút "Xem" chỉ xuất hiện khi thông báo có `url`. Một nút bấm vào không đi đâu còn tệ hơn không có nút.

**Dòng 42–43** là một dòng trống rỗng có chủ ý. `EventSource` bắn sự kiện `error` mỗi lần kết nối đứt, kể cả khi nó sắp tự nối lại thành công sau năm giây. Phản xạ tự nhiên là hiện một toast "Mất kết nối" — và kết quả là người dùng thấy toast đỏ mỗi lần wifi chớp, trong khi hệ thống đang tự sửa. Comment ở đó để lần sau không ai "sửa" cái hàm rỗng này.

**Dòng 45–49** là cleanup. `source.close()` đóng kết nối, và đó là hành động khiến server chạy `cleanup` ở mục 36.7. Chuỗi nhân quả này đáng nhớ: React unmount component → `close()` ở client → `abort` ở server → `unsubscribe()` → subscriber rời khỏi `Set`. Thiếu một mắt xích nào trong đó là có rò rỉ.

> **TỪ HỆ THỐNG THẬT.** Con số `1600` cho hiệu ứng rung và `60_000` cho vòng poll nằm ở `src/components/layout/notification-bell.tsx`, dòng 78 và 95. Cả hai là quy ước tuỳ ý, không phải chân lý — 1,6 giây là đủ để mắt bắt được chuyển động mà chưa kịp thấy phiền, và 60 giây là con số cân bằng giữa tải server với thời gian chờ xấu nhất. Đổi chúng không làm hỏng gì.

---

## 36.12 Khi cần thật sự nhiều instance: Redis pub/sub

Giả sử LostLink được nhân rộng ra cả một sở giáo dục và bắt buộc phải chạy nhiều instance với realtime thật. Đường nâng cấp có sẵn, và điều dễ chịu là **không có file nào ngoài `bus.ts` phải sửa**.

Ý tưởng: thay chỗ chứa subscriber từ RAM của một tiến trình sang một dịch vụ mà mọi instance đều nói chuyện được. Redis pub/sub là lựa chọn phổ biến vì nó làm đúng một việc này và làm rất nhanh.

Hình dạng mới của bus:

```text
publish(userId, event)
  └─ redis.publish('notif:' + userId, JSON.stringify(event))
        │
        └─ Redis phát cho MỌI instance đang subscribe kênh đó
              ├─ instance 1: có subscriber của userId → ghi vào stream
              └─ instance 2: không có → bỏ qua
```

*Chỗ đổi duy nhất là ai giữ danh sách người nghe: RAM của một tiến trình, hay một dịch vụ mà mọi tiến trình cùng nhìn thấy.*

Hàm `subscribe` vẫn thêm subscriber vào `Set` cục bộ như cũ — mỗi instance vẫn phải biết những kết nối nào đang mở ở chính nó. Cái đổi là instance nào cũng mở một kết nối tới Redis và lắng nghe, rồi khi nhận được message thì gọi vào `Set` cục bộ. Hàm `publish` không đụng vào `Set` nữa mà gửi lên Redis.

Chữ ký của cả hai hàm không đổi. Toàn bộ tầng nghiệp vụ gọi `publish(userId, event)` và không biết gì đã xảy ra bên dưới. Đây là lợi ích của việc để bus sau một cửa hẹp ngay từ đầu, và là lý do nên tách một module như vậy ra kể cả khi bản đầu tiên chỉ có mười dòng.

Khi nào nên nâng cấp? Khi có bằng chứng, không phải khi có linh cảm. Bằng chứng cụ thể: bạn đo được tỷ lệ thông báo tới qua poll thay vì qua SSE, và tỷ lệ đó đủ cao để người dùng phàn nàn. Trước lúc đó, thêm Redis là thêm một dịch vụ phải cài, phải trả tiền, phải theo dõi, phải có kế hoạch khi nó chết — đổi lấy một cải thiện chưa ai yêu cầu.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn tự nhìn thấy vấn đề nhiều instance mà không cần deploy? Trong thư mục `lostlink-school/`, mở hai terminal. Terminal thứ nhất: `PORT=3000 npm run dev`. Terminal thứ hai: `PORT=3001 npm run dev`. Hai tiến trình, cùng một database, RAM riêng. Mở tab A vào `localhost:3000` bằng tài khoản học sinh, tab B vào `localhost:3001` bằng tài khoản khác, rồi từ tab B làm một thao tác sinh thông báo cho người ở tab A. Thông báo sẽ không hiện ngay ở tab A — nó hiện sau tối đa sáu mươi giây, khi vòng poll chạy. Đó chính xác là hiện tượng ở mục 36.10, tái tạo được trên máy bạn trong ba phút.

---

## 36.13 Tự kiểm tra

1. Vì sao polling năm giây không phải giải pháp chấp nhận được cho bốn trăm người dùng? Tính ra số request mỗi giây.
2. Kể bốn lý do LostLink chọn SSE thay vì WebSocket. Nêu một tính năng tương lai sẽ làm lựa chọn đó trở thành sai.
3. Viết ra bằng tay một message SSE có tên sự kiện `notification` và nội dung `{"a":1}`, đúng từng ký tự xuống dòng.
4. Chuyện gì xảy ra nếu bạn quên dòng trống ở cuối một message? Người dùng nhìn thấy triệu chứng gì?
5. Ba header bắt buộc là gì, và mỗi cái ngăn chuyện gì?
6. `X-Accel-Buffering: no` không có trong chuẩn nào. Vậy vì sao nó có mặt, và trên Vercel nó có tác dụng gì không?
7. Nêu hai lý do handler này không chạy được trên Edge Runtime. Lý do nào trong hai lý do đó vẫn đúng kể cả khi Edge bỏ giới hạn thời gian?
8. `dynamic = 'force-dynamic'` ngăn chuyện gì?
9. Vì sao hàm `write` bọc `controller.enqueue` trong `try/catch` với khối `catch` rỗng? Khối rỗng đó có phải sự cẩu thả không?
10. Hai dòng đầu tiên ghi vào stream là gì, và mỗi dòng phục vụ mục đích gì?
11. Mô tả memory leak xảy ra nếu bỏ `request.signal.addEventListener('abort', cleanup)`. Sau một tuần thì `Set` chứa gì?
12. Vì sao `cleanup` bắt đầu bằng `if (closed) return`? Gọi nó hai lần mà không có dòng đó thì sao?
13. Heartbeat 25 giây chống lại cái gì? Vì sao 25 chứ không phải 60?
14. Vì sao `: ping\n\n` không làm client chạy callback nào?
15. Vì sao ba dòng gắn `Set` vào `globalThis` chỉ chạy khi `NODE_ENV !== 'production'`?
16. Mô tả đường đi của một thông báo bị trượt khi ứng dụng chạy hai instance. Thông báo đó có bị mất không?
17. Vòng poll 60 giây bù cho cái gì? Vì sao không bỏ hẳn SSE và chỉ giữ poll?
18. Kể ba việc `EventSource` làm hộ mà `fetch` bắt bạn tự viết.
19. Vì sao `source.onerror` là một hàm rỗng, và chuyện gì xảy ra nếu bạn cho nó hiện toast?
20. Dòng `prev.filter((i) => i.id !== payload.id)` chống lại tình huống nào?
21. Vẽ chuỗi nhân quả từ lúc người dùng đóng tab tới lúc subscriber rời khỏi `Set` ở server.
22. Nếu nâng cấp sang Redis pub/sub, những file nào phải sửa? Vì sao ít như vậy?

---

## 36.14 Prompt cho chương này

### Prompt 1 — Bus phát thông báo trong tiến trình

```text
# ROLE
Bạn là backend engineer viết module hạ tầng cho Next.js 16 App Router, TypeScript 5.9
strict, và có kinh nghiệm với vòng đời tiến trình Node trong môi trường serverless.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3, React 19.2, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const db
  - model Notification: id, userId, type, title, body, url, isRead, channelsSent, createdAt
Thực tế cần biết:
  - Thông báo chỉ đi MỘT CHIỀU từ server xuống trình duyệt. Không có tính năng nào cần
    trình duyệt gửi ngược lên qua kênh này.
  - Ứng dụng deploy lên Vercel và có thể chạy nhiều instance cùng lúc. Hai instance
    không chia sẻ bộ nhớ.
  - Trong chế độ dev, Next.js nạp lại module mỗi lần sửa file, và mọi biến cấp module
    được khởi tạo lại.
  - Một kết nối realtime có thể chết mà không có sự kiện nào báo trước.

# GOAL
Tạo file src/server/notifications/bus.ts: một kênh phát thông báo trong tiến trình với
ba hàm subscribe, publish, connectionCount. Kết quả cuối cùng là module mà tầng nghiệp
vụ gọi publish(userId, event) và mọi tab đang mở của người đó nhận được ngay.

# CONSTRAINTS
- Dòng đầu sau comment header là import 'server-only'
- Không thêm dependency nào; chỉ dùng API có sẵn của JavaScript
- Không dùng any
- publish không được ném lỗi ra ngoài trong bất kỳ trường hợp nào
- Không dùng EventEmitter của Node

# RULES
1. Export type NotificationEvent gồm id, type, title, body, url tuỳ chọn, createdAt kiểu
   string, và unreadCount kiểu number. createdAt là string vì nó sẽ qua JSON.stringify.
2. Giữ subscriber trong một Set. Gắn Set đó vào globalThis CHỈ khi NODE_ENV khác
   'production', để nó sống sót qua hot reload trong dev.
3. subscribe(userId, send) trả về một hàm huỷ đăng ký, không trả về id.
4. publish(userId, event) lặp qua Set, bỏ qua subscriber khác userId, và nếu send ném lỗi
   thì xoá subscriber đó khỏi Set ngay trong khối catch.
5. connectionCount() trả về subscribers.size, kèm comment nói nó dùng cho trang chẩn đoán.
6. Comment đầu file phải: giải thích cách hoạt động, nói rõ VÌ SAO chọn SSE chứ không
   WebSocket, và nêu GIỚI HẠN khi chạy nhiều instance kèm hướng nâng cấp sang Redis pub/sub.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không ví dụ
cách dùng, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Comment đầu file có nói rõ giới hạn nhiều instance, không giấu nó đi
- [ ] subscribe trả về hàm, không trả về id hay số thứ tự
- [ ] publish có try/catch và xoá subscriber chết ngay tại chỗ
- [ ] Dòng gắn globalThis có điều kiện NODE_ENV
- [ ] Không có any, không có dependency mới
- [ ] createdAt khai kiểu string chứ không phải Date
```

**Vì sao prompt này viết như vậy.** Khối "Thực tế cần biết" trong CONTEXT là bốn sự thật về môi trường chứ không phải bốn yêu cầu, và đặt chúng ở CONTEXT là có chủ ý: mô hình thiết kế xung quanh sự thật, còn với yêu cầu thì nó chỉ đánh dấu tick. Sự thật "hai instance không chia sẻ bộ nhớ" là thứ dẫn tới RULES số 6 — không có nó, mô hình sẽ viết một bus hoàn hảo rồi im lặng về giới hạn, và người đọc code sáu tháng sau sẽ tưởng realtime luôn hoạt động. RULES số 3 nói rõ "trả về hàm huỷ, không trả về id" vì mặc định mô hình viết `subscribe` trả về một chuỗi id rồi thêm `unsubscribe(id)`, và cách đó mở ra bug gọi huỷ nhầm id. CONSTRAINTS cấm `EventEmitter` vì nó là lựa chọn phản xạ của mọi mô hình khi nghe chữ "bus" — `EventEmitter` chạy được, nhưng nó thêm một lớp API không cần thiết và cảnh báo khi vượt mười listener, đúng lúc bạn có mười một người dùng online.

### Prompt 2 — Route Handler SSE

```text
# ROLE
Bạn là backend engineer viết Route Handler cho Next.js 16 App Router, quen với Web Streams
API và cẩn thận về việc dọn tài nguyên của kết nối sống lâu.

# CONTEXT
Dự án LostLink School. Next.js 16.3, TypeScript 5.9 strict.
Đã có sẵn:
  - src/server/session.ts export async function getCurrentUser(): Promise<{ id: string } | null>
  - src/server/notifications/bus.ts export function subscribe(userId, send): () => void
    và export type NotificationEvent
  - Hàm send của subscriber nhận vào NotificationEvent hoặc { type: 'ping' }
Thực tế cần biết:
  - Giữa trình duyệt và server có proxy và load balancer; kết nối không có dữ liệu chạy
    qua trong khoảng 60 giây thường bị dọn.
  - nginx mặc định gom output vào buffer trước khi gửi, làm SSE tới thành cụm.
  - Kết nối SSE kết thúc mà không có lời gọi hàm nào báo; tín hiệu duy nhất là sự kiện
    abort trên request.signal.
  - Handler này giữ kết nối hàng giờ và chạm vào một Set nằm trong RAM tiến trình.

# GOAL
Tạo file src/app/api/notifications/stream/route.ts: một endpoint GET trả về stream SSE
đẩy thông báo realtime cho người đang đăng nhập. Kết quả cuối cùng là endpoint mà
EventSource ở trình duyệt nối vào được và không rò rỉ subscriber khi client biến mất.

# CONSTRAINTS
- Khai runtime 'nodejs' và dynamic 'force-dynamic', kèm lý do trong comment đầu file
- Không thêm dependency nào; dùng ReadableStream và TextEncoder có sẵn
- Không dùng any
- Không được để một lời gọi enqueue trên stream đã đóng làm chết tiến trình
- Kiểm đăng nhập TRƯỚC khi tạo stream

# RULES
1. Chưa đăng nhập thì trả Response 401 với body tiếng Việt, không mở stream.
2. Trong ReadableStream.start, khai một cờ closed và một hàm write(chunk) bọc
   controller.enqueue trong try/catch, đặt closed = true khi lỗi.
3. Ghi ngay hai dòng khởi động: một dòng comment SSE để mở kết nối, và một dòng
   retry: 5000.
4. Gọi subscribe và giữ hàm huỷ. Nếu event là { type: 'ping' } thì ghi dòng comment;
   ngược lại ghi `event: notification` kèm `data:` là JSON, kết thúc bằng dòng trống.
5. setInterval ghi một dòng comment SSE mỗi 25 giây, đặt hằng số HEARTBEAT_MS kèm
   comment nói vì sao cần nó.
6. Hàm cleanup phải idempotent, clearInterval, gọi hàm huỷ đăng ký, và controller.close()
   bọc trong try/catch. Đăng ký nó vào request.signal qua sự kiện 'abort'.
7. Response trả về đủ bốn header: content-type text/event-stream kèm charset utf-8,
   cache-control no-store no-transform, connection keep-alive, x-accel-buffering no.
8. Comment đầu file phải vẽ ra định dạng SSE thô và liệt kê ba header bắt buộc kèm
   công dụng từng cái.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không hướng
dẫn test, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi chuỗi ghi ra stream kết thúc bằng đúng hai ký tự xuống dòng
- [ ] Có cờ closed và mọi lời ghi đều đi qua hàm write
- [ ] cleanup được đăng ký vào request.signal và gọi cả clearInterval lẫn unsubscribe
- [ ] cleanup gọi hai lần không gây lỗi
- [ ] Đủ bốn header, viết thường
- [ ] Kiểm getCurrentUser trước khi tạo ReadableStream
```

**Vì sao prompt này viết như vậy.** RULES số 4 mô tả tận ký tự xuống dòng vì thiếu dòng trống là lỗi im lặng — không có exception, không có log, chỉ là callback không chạy, và mô hình rất hay viết `data: ...\n` với một ký tự. Gạch đầu tiên của EVALUATION kiểm lại đúng chuyện đó lần thứ hai. Khối "Thực tế cần biết" giải thích *vì sao* cần heartbeat và *vì sao* cần `x-accel-buffering` thay vì chỉ ra lệnh, và khác biệt rất rõ trong kết quả: khi được cho biết proxy dọn kết nối rảnh sau 60 giây, mô hình tự chọn một chu kỳ dưới 30 giây và tự viết comment giải thích; khi chỉ được lệnh "thêm heartbeat", nó hay chọn 60 giây — đúng bằng con số nguy hiểm. RULES số 6 dùng từ "idempotent" chứ không mô tả dài dòng vì đó là một từ mô hình hiểu chính xác, và một từ đúng tiết kiệm được ba dòng mô tả dễ hiểu sai. CONSTRAINTS "kiểm đăng nhập TRƯỚC khi tạo stream" chống một thứ tự sai mà mô hình hay viết: mở stream rồi kiểm quyền bên trong `start`, để lại một kết nối phải tự dọn.

### Prompt 3 — Chuông thông báo ở client

```text
# ROLE
Bạn là frontend engineer viết Client Component cho Next.js 16, React 19, quen với
EventSource và cẩn thận về cleanup trong useEffect.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3,
motion 13, radix-ui, lucide-react, sonner.
Đã có sẵn:
  - GET /api/notifications/stream — endpoint SSE, gửi sự kiện tên 'notification' với
    data là JSON gồm id, title, body, url tuỳ chọn, createdAt, unreadCount
  - src/server/actions/notifications.ts export fetchNotifications(), markNotificationRead(id),
    markAllNotificationsRead()
  - src/lib/format.ts export formatRelative(iso: string): string
  - src/lib/utils.ts export cn(...)
Thực tế cần biết:
  - Ứng dụng có thể chạy nhiều instance; một thông báo phát ở instance khác sẽ KHÔNG
    tới qua SSE.
  - EventSource tự kết nối lại khi mạng rớt, và bắn sự kiện error mỗi lần đứt kể cả khi
    nó sắp nối lại thành công.
  - Cùng một thông báo có thể tới hai lần: một qua SSE, một qua lần đọc lại danh sách.

# GOAL
Tạo file src/components/layout/notification-bell.tsx: nút chuông ở header, hiện số chưa
đọc, mở dropdown danh sách, và nhận thông báo mới theo thời gian thật.
Kết quả cuối cùng là component không bao giờ để người dùng bỏ lỡ một thông báo, kể cả
khi SSE trượt.

# CONSTRAINTS
- "use client" ở dòng đầu tiên tuyệt đối
- Không thêm thư viện SSE nào; dùng EventSource có sẵn của trình duyệt
- Không dùng any cho dữ liệu nhận từ stream — khai kiểu tường minh khi JSON.parse
- Mọi chuỗi hiển thị bằng tiếng Việt
- Nút chuông phải có aria-label mô tả số thông báo chưa đọc

# RULES
1. Một useEffect duy nhất lo cả ba việc: nạp danh sách lần đầu, mở EventSource, và đặt
   một setInterval đọc lại danh sách mỗi 60 giây làm lưới an toàn khi SSE trượt.
2. Cleanup của effect phải gọi source.close() và clearInterval.
3. Khi nhận sự kiện 'notification': cập nhật số chưa đọc từ payload.unreadCount, chèn
   item lên đầu danh sách SAU KHI lọc bỏ item trùng id, bật hiệu ứng rung 1,6 giây, và
   hiện một toast có nút "Xem" chỉ khi payload.url khác null.
4. source.onerror là một hàm rỗng, kèm comment nói rõ vì sao không hiện thông báo lỗi.
5. Bấm vào một thông báo chưa đọc thì cập nhật giao diện trước rồi mới gọi Server Action.
6. Comment đầu file liệt kê ba việc EventSource làm hộ, và giải thích vòng poll 60 giây
   tồn tại để làm gì.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không hướng dẫn
cài đặt, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Cleanup gọi cả source.close() lẫn clearInterval
- [ ] Có bước lọc trùng id trước khi chèn item mới
- [ ] onerror rỗng và có comment giải thích
- [ ] Toast chỉ có nút "Xem" khi url khác null
- [ ] aria-label đổi theo số chưa đọc
- [ ] Không có any ở chỗ JSON.parse
```

**Vì sao prompt này viết như vậy.** Câu "EventSource bắn sự kiện error mỗi lần đứt kể cả khi nó sắp nối lại thành công" trong CONTEXT là câu cứu RULES số 4 khỏi bị mô hình bỏ qua. Không có nó, mô hình luôn viết `onerror` thành `toast.error('Mất kết nối')` — một phản xạ hoàn toàn hợp lý nếu không biết sự thật kia, và một phiền toái thật cho người dùng đi qua vùng sóng yếu. Sự thật thứ ba trong khối đó, "cùng một thông báo có thể tới hai lần", dẫn thẳng tới bước lọc trùng ở RULES số 3; mô tả tình huống hỏng luôn hiệu nghiệm hơn ra lệnh "nhớ lọc trùng", vì mô hình sẽ tự lọc ở đúng chỗ thay vì thêm một hàm `dedupe` ở nơi khác. RULES số 5 mô tả **thứ tự** — cập nhật giao diện trước, gọi Server Action sau — vì đó là khác biệt giữa một chuông phản hồi tức thì và một chuông đứng im nửa giây mỗi lần bấm. GOAL viết "không bao giờ để người dùng bỏ lỡ một thông báo, kể cả khi SSE trượt" chứ không viết "hiện thông báo realtime", và câu đó là thứ khiến mô hình giữ lại vòng poll thay vì coi nó là code thừa cần dọn.

---

## 36.15 Nếu bị kẹt

**Không có gì hiện ra, DevTools báo request `stream` trả 401.** Session hết hạn hoặc cookie không được gửi kèm. `EventSource` gửi cookie cùng origin theo mặc định, nên vấn đề gần như luôn là session — đăng nhập lại và thử lại. Nếu bạn đang gọi stream từ một domain khác thì cần `new EventSource(url, { withCredentials: true })` cộng với header CORS ở server.

**Request `stream` ở trạng thái pending mãi mãi và thẻ EventStream trống.** Server đã mở stream nhưng chưa ghi byte nào. Kiểm hai dòng khởi động ở mục 36.6 — thiếu chúng thì trình duyệt vẫn ở trạng thái connecting cho tới thông báo đầu tiên, và nhìn từ ngoài không phân biệt được với treo.

**Thẻ EventStream có dữ liệu nhưng callback không chạy.** Hai nghi phạm theo thứ tự. Một: thiếu dòng trống cuối message, tức chuỗi kết thúc bằng `\n` thay vì `\n\n`. Hai: tên sự kiện ở server và ở `addEventListener` không khớp — server ghi `event: notification` thì client phải nghe đúng chữ `notification`, và nếu server không ghi dòng `event:` nào thì client phải nghe `message`.

**Thông báo tới thành cụm chứ không tới ngay, chỉ ở production.** Buffer ở tầng proxy. Xem lại hộp CHẾ ĐỘ HỎNG ở mục 36.4 và kiểm theo đúng thứ tự ba bước ở đó. Đừng sửa code.

**Kết nối tự đứt và nối lại đều đặn khoảng một phút.** Timeout kết nối rảnh ở đâu đó trên đường. Hạ `HEARTBEAT_MS` xuống 15 giây và xem có hết không. Nếu hết, bạn vừa biết được hạ tầng của mình có giới hạn dưới ba mươi giây — ghi con số đó vào tài liệu vận hành.

**Sửa một file rồi thông báo im lặng cho tới khi tải lại trang, chỉ xảy ra ở dev.** Hot reload đã tạo lại `Set` trong khi kết nối SSE cũ vẫn sống. Kiểm ba dòng `globalForBus` trong `bus.ts` còn nguyên không.

**Console báo `Warning: Each child in a list should have a unique "key"`** ở danh sách thông báo. Đang có hai item cùng id. Kiểm dòng `prev.filter((i) => i.id !== payload.id)` còn nguyên trong handler `notification` không.

**Số trên chuông không khớp với số dòng chưa đọc trong danh sách.** Hai nguồn số đang lệch nhau. Con số trên chuông đến từ `payload.unreadCount` do server tính; danh sách đến từ state cục bộ. Sau một lần đánh dấu đã đọc thất bại vì mất mạng, hai bên lệch. Cách sửa nhanh cho người dùng là chờ vòng poll 60 giây đồng bộ lại; cách sửa đúng là hoàn lại state cục bộ khi Server Action trả về lỗi.

**Đèn Network cho thấy hai request `stream` cùng lúc từ một tab.** `useEffect` đang chạy hai lần. Ở dev với React Strict Mode thì đó là hành vi cố ý — React mount, unmount rồi mount lại để phát hiện effect thiếu cleanup. Nếu cleanup của bạn đúng thì kết nối thừa được đóng ngay và không có gì phải sửa. Nếu bạn thấy hai kết nối cùng sống lâu, chính cleanup mới là chỗ hỏng.

**Muốn đo xem SSE đang trượt bao nhiêu.** Thêm một trường đánh dấu nguồn vào state — thông báo tới qua SSE thì gán `via: 'sse'`, tới qua vòng poll thì `via: 'poll'` — rồi đếm. Đây là cách duy nhất biết được có nên đổi sang Redis chưa mà không phải đoán.

**Đọc thêm ở đâu.** Trang MDN về "Using server-sent events" là tài liệu tốt nhất cho phần giao thức, và nó ngắn — đọc hết trong hai mươi phút. Với `ReadableStream`, đọc mục "Streams API concepts" cũng ở MDN, phần nói về backpressure. Tránh các bài blog dựng SSE bằng `res.write` kiểu Express: cách đó vẫn đúng về giao thức nhưng không dịch được sang Route Handler của App Router, nơi bạn trả về một `Response` chứ không cầm object `res`.

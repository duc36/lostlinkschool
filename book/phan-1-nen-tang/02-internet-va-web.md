# Chương 2 — Internet và web

> **Sau chương này bạn làm được gì**
> - Kể lại bảy chặng xảy ra giữa lúc bạn bấm `Enter` và lúc trang hiện ra, theo đúng thứ tự
> - Đọc một HTTP request và một HTTP response ở dạng thô, chỉ ra method, đường dẫn, status code, header
> - Tra bảng và nói được `404`, `401`, `403`, `500` khác nhau ở chỗ nào, và lỗi nào là lỗi của bạn
> - Viết và đọc một khối JSON đúng syntax, và chỉ ra ba lỗi JSON hay gặp nhất
> - Mở DevTools tab Network, chọn một dòng, và đọc được request đó gửi gì và nhận về gì
> - Giải thích được vì sao `http://localhost:3000` chỉ mình bạn mở được, và số `3000` nghĩa là gì
>
> **Bạn cần có trước:** đã làm xong Chương 1, và có một trình duyệt Chrome hoặc Edge.   **Thời gian ước lượng:** 180 phút

Bạn gõ `lostlink-school.vercel.app` vào thanh địa chỉ và bấm `Enter`. Khoảng ba trăm mili giây sau, trang hiện ra. Trong khoảng thời gian ngắn hơn một cái chớp mắt ấy, máy tính của bạn đã hỏi ít nhất hai máy khác nằm ở hai quốc gia khác nhau, mở vài kết nối, trao đổi khoá mã hoá, tải về khoảng ba chục file, và dựng lại toàn bộ giao diện từ chữ.

Chương này mổ ba trăm mili giây đó ra. Không phải để bạn thuộc lòng, mà vì một lý do rất thực tế: trong mười tuần tới, khi một trang không hiện ra hoặc hiện sai, câu hỏi đầu tiên bạn phải trả lời là *chặng nào hỏng*. Người không biết bảy chặng sẽ sửa mò ở cả bảy chỗ. Người biết sẽ loại được năm chặng trong ba mươi giây.

## 2.1 Bảy chặng của một lần mở trang

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn muốn gửi một lá thư cho một người bạn chỉ biết tên chứ không biết địa chỉ. Bạn tra danh bạ để ra số nhà. Bạn mang thư ra bưu điện. Bưu điện chuyển thư đi, người kia nhận, viết thư trả lời, và thư trả lời quay về tay bạn. Mở một trang web là đúng chuỗi việc đó, chỉ khác là nó xảy ra vài chục lần cho mỗi trang và mỗi lần mất vài phần trăm giây.

**Chặng một — trình duyệt bóc địa chỉ ra thành các phần.** Một địa chỉ web đầy đủ, gọi là **URL (Uniform Resource Locator)**, có cấu trúc cố định:

```text
https://lostlink-school.vercel.app/item/42?tab=match#anh
└─┬──┘  └──────────┬───────────────┘└──┬───┘└───┬───┘└┬┘
scheme          hostname            path     query  fragment
```

`scheme` là giao thức, ở đây là `https`. `hostname` là tên của máy chủ cần hỏi. `path` là đường dẫn tới thứ bạn muốn trên máy đó. `query` là các tham số phụ, bắt đầu bằng `?` và nối nhau bằng `&`. `fragment` bắt đầu bằng `#` và là phần duy nhất **không bao giờ được gửi tới server** — nó chỉ nói cho trình duyệt biết cuộn xuống đâu sau khi trang đã tải xong.

**Chặng hai — tra tên ra số.** Máy tính không gửi được gì tới cái tên `lostlink-school.vercel.app`; nó cần một con số. Trình duyệt hỏi hệ thống DNS, và nhận về một địa chỉ dạng `76.76.21.21`. Mục 2.2 nói kỹ.

**Chặng ba — mở kết nối.** Máy bạn gọi tới địa chỉ số vừa nhận, ở một cổng cụ thể — 443 với `https`, 80 với `http`. Bên kia trả lời, hai bên xác nhận qua lại vài lần, và một đường ống hai chiều được dựng lên. Cơ chế này tên là **TCP (Transmission Control Protocol)**, và việc của nó là bảo đảm dữ liệu tới nơi đủ và đúng thứ tự.

**Chặng bốn — bắt tay mã hoá.** Vì giao thức là `https`, hai bên trao đổi chứng chỉ và thoả thuận một khoá chung trước khi gửi bất kỳ nội dung thật nào. Mục 2.9 giải thích ba việc mà bước này làm.

**Chặng năm — gửi request.** Trình duyệt soạn một đoạn văn bản theo đúng khuôn của HTTP và đẩy qua đường ống. Nó nói: tôi muốn `GET` đường dẫn `/item/42`, tôi là loại trình duyệt này, tôi chấp nhận nhận về những định dạng kia.

**Chặng sáu — server xử lý và trả lời.** Máy bên kia đọc request, chạy code, thường là hỏi database, rồi soạn một đoạn văn bản trả lời gồm một mã số ba chữ số, một loạt thông tin phụ, và phần nội dung.

**Chặng bảy — trình duyệt dựng trang, rồi lặp lại.** Trình duyệt đọc phần nội dung, thường là HTML, và trong lúc đọc nó phát hiện ra trang này còn cần thêm một file CSS, bốn file JavaScript, mười hai tấm ảnh, hai font chữ. Với mỗi thứ đó, nó quay lại chặng hai và làm lại toàn bộ chuỗi. Một trang trông đơn giản thường tốn ba mươi tới một trăm lượt như vậy.

```text
Bạn bấm Enter
     │
     ├─ 1. Bóc URL thành scheme / hostname / path / query
     ├─ 2. DNS: tên  ──────────►  số IP
     ├─ 3. TCP: mở đường ống tới IP đó, cổng 443
     ├─ 4. TLS: trao chứng chỉ, thoả thuận khoá
     ├─ 5. Gửi HTTP request
     ├─ 6. Server xử lý, trả HTTP response
     └─ 7. Dựng trang ──┐
                        └─► phát hiện cần thêm file → quay lại chặng 2
```

*Chặng bảy quay ngược về chặng hai, nên một trang không phải một lần trao đổi mà là hàng chục lần — và đó là lý do một trang chậm thường không chậm ở một chỗ, mà chậm vì có quá nhiều lượt.*

## 2.2 DNS: cuốn danh bạ của Internet

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn nhớ được tên của ba mươi người bạn, nhưng không nhớ nổi số điện thoại của ai. Danh bạ trong máy giải quyết chuyện đó: bạn tra tên, máy đưa ra số, và bạn gọi. Internet cũng vậy — người nhớ tên, máy dùng số, và có một hệ thống ở giữa để đổi tên thành số.

**DNS (Domain Name System)** là hệ thống đổi tên miền thành địa chỉ IP. Cái tên `lostlink-school.vercel.app` là để cho người đọc; con số `76.76.21.21` là thứ mạng máy tính thật sự dùng để định tuyến.

DNS không phải một cuốn danh bạ duy nhất nằm ở một chỗ. Nó là một hệ thống phân tán nhiều tầng, và một lần tra thường đi qua bốn nơi, dừng lại ở nơi đầu tiên có câu trả lời.

Nơi thứ nhất là **cache trong chính trình duyệt** — bản ghi nhớ tạm của những tên vừa tra gần đây. Nơi thứ hai là cache của hệ điều hành trên máy bạn. Nơi thứ ba là **DNS resolver** của nhà mạng bạn đang dùng, hoặc một dịch vụ công cộng như `8.8.8.8` của Google. Nơi thứ tư, nếu ba nơi trên đều không biết, là chuỗi máy chủ có thẩm quyền: một máy biết ai quản lý đuôi `.app`, máy đó chỉ sang máy quản lý `vercel.app`, và máy cuối cùng trả về con số thật.

Mỗi bản ghi DNS đi kèm một khoảng thời gian sống, gọi là **TTL (Time To Live)**, tính bằng giây. Trong khoảng đó, các cache dọc đường được phép trả lời mà không hỏi lại. Đây là lý do khi bạn đổi địa chỉ một website, có người thấy bản mới ngay còn có người vẫn thấy bản cũ vài giờ sau.

Thử ngay trên máy bạn:

```powershell
# chạy ở bất kỳ thư mục nào
nslookup vercel.com
```

```text
Server:  UnKnown
Address:  192.168.1.1

Non-authoritative answer:
Name:    vercel.com
Addresses:  76.76.21.98
          76.76.21.164
```

Dòng `Server` là nơi máy bạn đi hỏi. Dòng `Addresses` là câu trả lời, và ở đây có hai số — nhiều website lớn trỏ một tên tới nhiều máy để chia tải. Chữ `Non-authoritative` nghĩa là câu trả lời này lấy từ cache chứ không phải từ máy chủ có thẩm quyền cuối cùng; đó là chuyện bình thường.

> **CHẾ ĐỘ HỎNG.** Nếu trình duyệt báo `DNS_PROBE_FINISHED_NXDOMAIN`, nghĩa là DNS trả lời "tên này không tồn tại". Nguyên nhân theo thứ tự: (1) gõ sai tên miền, kiểm tra lại từng ký tự; (2) tên miền thật sự chưa tồn tại hoặc vừa hết hạn; (3) DNS của nhà mạng đang lỗi — thử `nslookup ten-mien 8.8.8.8` để hỏi thẳng Google, nếu Google trả lời được thì vấn đề nằm ở nhà mạng. Lỗi này khác hẳn `ERR_CONNECTION_REFUSED`: cái sau nghĩa là tra tên thành công nhưng máy đích từ chối kết nối, tức bạn đã đi tới chặng ba.

## 2.3 Client và server

Hai vai trò này xuất hiện trong mọi câu còn lại của cuốn sách, nên đáng định nghĩa cho chặt.

**Client** là bên chủ động hỏi. Trình duyệt trên máy bạn là client. Ứng dụng trên điện thoại là client. Một chương trình bạn viết để gọi tới một dịch vụ khác, trong lúc gọi, cũng là client.

**Server** là bên chờ và trả lời. Nó không bao giờ chủ động gọi tới client trước — mô hình cơ bản của web là client hỏi, server đáp, và không có chiều ngược lại. Chương 36 nói về Server-Sent Events, một cơ chế giúp server đẩy dữ liệu về, nhưng ngay cả ở đó thì client vẫn là bên mở kết nối trước.

Điểm dễ nhầm nhất: **client và server là vai trò, không phải loại máy.** Cùng một máy tính có thể vừa là server cho việc này vừa là client cho việc khác. Khi bạn chạy `npm run dev` ở Chương 17, máy tính của bạn trở thành server, và trình duyệt cũng trên máy đó trở thành client. Hai vai trò, một cái máy.

Sự phân chia này quyết định một chuyện rất thực tế mà Chương 8 và 9 sẽ đào sâu: **code chạy ở phía client thì người dùng đọc được và sửa được, code chạy ở phía server thì không.** Vì thế mọi kiểm tra quan trọng — người này có quyền xoá item không, mã bàn giao có đúng không — bắt buộc phải nằm ở server. Kiểm tra ở client chỉ để giao diện thân thiện hơn, không bao giờ để bảo vệ.

## 2.4 HTTP: nhìn ở dạng thô

**HTTP (HyperText Transfer Protocol)** là bộ quy tắc quy định client và server viết thư cho nhau theo khuôn nào. Điều làm nhiều người ngạc nhiên khi lần đầu nhìn thấy: nó là văn bản thuần, đọc bằng mắt được.

Đây là một request thật:

```text
GET /item/42 HTTP/1.1
Host: lostlink-school.vercel.app
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
Accept: text/html,application/xhtml+xml
Accept-Language: vi,en;q=0.9
Cookie: authjs.session-token=eyJhbGciOiJkaXIi...
```

Dòng đầu tiên là dòng quan trọng nhất và có đúng ba phần: **method** (`GET`), **path** (`/item/42`), và version của giao thức. Ba phần cách nhau bằng khoảng trắng.

Từ dòng thứ hai trở đi là các **header**, mỗi dòng một cặp tên và giá trị cách nhau bằng dấu hai chấm. `Host` nói bạn muốn nói chuyện với tên miền nào — cần thiết vì một máy chủ thường phục vụ nhiều tên miền. `User-Agent` mô tả trình duyệt. `Accept` nói client chấp nhận nhận về định dạng nào. `Cookie` mang theo thứ định danh phiên đăng nhập, và mục 2.9 giải thích.

Và đây là response trả về:

```text
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Length: 18342
Cache-Control: private, no-store
Date: Mon, 15 Sep 2025 03:12:44 GMT

<!DOCTYPE html>
<html lang="vi">
...
```

Dòng đầu có version, **status code** (`200`), và một câu mô tả ngắn cho người đọc (`OK`). Sau đó là các header. Rồi **một dòng trống** — dòng trống này là dấu phân cách bắt buộc — và cuối cùng là **body**, phần nội dung thật.

Cấu trúc "dòng đầu, các header, dòng trống, body" là chung cho cả request lẫn response. Nắm được nó thì bạn đọc được mọi thứ hiện ra trong tab Network ở mục 2.12.

Một tính chất của HTTP đáng nhớ ngay từ bây giờ: **nó không nhớ gì cả.** Mỗi request là một sự kiện độc lập, và server không tự biết request này với request trước có phải cùng một người hay không. Tính chất đó gọi là *stateless*, và nó là lý do cookie tồn tại.

## 2.5 Method: bạn đang muốn làm gì

Method là động từ của request, nói cho server biết ý định của bạn. Có chín method, nhưng năm cái dưới đây chiếm gần hết những gì bạn dùng.

| Method | Ý nghĩa | Có body không | An toàn | Lặp lại nhiều lần có sao không |
|---|---|---|---|---|
| `GET` | Lấy một thứ về, không đổi gì trên server | Không | Có | Không sao |
| `POST` | Tạo mới, hoặc gửi đi một hành động | Có | Không | **Có sao** — tạo trùng |
| `PUT` | Thay thế toàn bộ một thứ đã có | Có | Không | Không sao |
| `PATCH` | Sửa một phần của một thứ đã có | Có | Không | Tuỳ cách viết |
| `DELETE` | Xoá một thứ | Thường không | Không | Không sao |

Hai cột cuối đáng giải thích, vì chúng là nơi hai lỗi kinh điển sinh ra.

**An toàn** — *safe* — nghĩa là method này không làm thay đổi dữ liệu trên server. Chỉ `GET` là an toàn. Hệ quả thực tế: đừng bao giờ viết một đường dẫn kiểu `GET /item/42/delete`. Trình duyệt và các dịch vụ trung gian được phép gọi trước một `GET` để tải sẵn cho nhanh, và nếu `GET` đó xoá dữ liệu thì dữ liệu biến mất mà không ai bấm gì.

**Lặp lại nhiều lần có sao không** — tính chất này tên là *idempotent*. Gọi `DELETE /item/42` năm lần cho kết quả giống hệt gọi một lần: item đó không còn. Nhưng gọi `POST /item` năm lần thì tạo ra năm item. Đây chính là lý do khi người dùng bấm nút gửi hai lần nhanh, bạn có hai tin báo mất đồ giống nhau — và Chương 21 xử lý chuyện đó.

> **TỪ HỆ THỐNG THẬT.** LostLink School dùng rất ít route handler thủ công. Phần lớn thao tác thay đổi dữ liệu đi qua **Server Actions** — cơ chế của Next.js cho phép gọi một hàm chạy trên server ngay từ giao diện — và chúng nằm ở `app/src/server/actions/`. Bên dưới, mỗi lần gọi Server Action vẫn là một request `POST` thật, và bạn nhìn thấy nó trong tab Network. Những gì còn lại nằm ở `app/src/app/api/` dưới dạng route handler, chủ yếu cho luồng thông báo realtime. Chương 14 giải thích cách chọn giữa hai kiểu.

## 2.6 Status code: server trả lời bằng ba chữ số

Chữ số đầu tiên phân loại, và nhớ được năm nhóm này là đã đọc được tám mươi phần trăm ý nghĩa.

Nhóm `1xx` là thông tin trung gian, bạn hiếm khi gặp. Nhóm `2xx` là thành công. Nhóm `3xx` là chuyển hướng, tức "thứ bạn tìm nằm ở chỗ khác". Nhóm `4xx` là **client sai** — request của bạn có vấn đề. Nhóm `5xx` là **server sai** — request hợp lệ nhưng server hỏng khi xử lý.

Ranh giới giữa `4xx` và `5xx` là thứ đáng nhớ nhất trong cả mục này. Thấy `4xx`, đi sửa phía gọi. Thấy `5xx`, đi đọc log của server. Nhầm chỗ này là mất một buổi.

| Mã | Tên | Nghĩa thật | Bạn sửa ở đâu |
|---|---|---|---|
| `200` | OK | Thành công, nội dung nằm trong body | — |
| `201` | Created | Đã tạo mới xong | — |
| `204` | No Content | Thành công, và cố ý không trả về gì | — |
| `301` | Moved Permanently | Đã chuyển hẳn sang địa chỉ khác | Sửa link của bạn |
| `302` | Found | Chuyển tạm thời sang địa chỉ khác | — |
| `304` | Not Modified | Bản bạn đang có vẫn còn mới, dùng lại đi | — |
| `400` | Bad Request | Dữ liệu gửi lên sai định dạng | Phía client |
| `401` | Unauthorized | Chưa đăng nhập, hoặc token hết hạn | Phía client |
| `403` | Forbidden | Đã biết bạn là ai, nhưng bạn không có quyền | Phía client |
| `404` | Not Found | Đường dẫn này không tồn tại | Phía client |
| `409` | Conflict | Xung đột với trạng thái hiện tại của dữ liệu | Phía client |
| `422` | Unprocessable Entity | Định dạng đúng nhưng nội dung không hợp lệ | Phía client |
| `429` | Too Many Requests | Gửi quá nhiều, quá nhanh | Phía client |
| `500` | Internal Server Error | Code trên server văng lỗi | Phía server |
| `502` | Bad Gateway | Máy trung gian không nhận được trả lời hợp lệ | Phía server |
| `503` | Service Unavailable | Server đang quá tải hoặc đang bảo trì | Phía server |
| `504` | Gateway Timeout | Máy trung gian chờ quá lâu và bỏ cuộc | Phía server |

Ba cặp hay bị nhầm, đáng phân biệt kỹ.

`401` và `403` khác nhau ở chỗ server đã biết bạn là ai hay chưa. `401` nghĩa là "bạn chưa nói cho tôi biết bạn là ai" — cách xử lý là đăng nhập. `403` nghĩa là "tôi biết bạn là ai rồi, và bạn không được phép" — đăng nhập lại không giúp gì. Trong LostLink School, một học sinh chưa đăng nhập mà mở trang `/admin` sẽ nhận `401`; một học sinh đã đăng nhập mà mở cùng trang đó sẽ nhận `403`.

`400` và `422` khác nhau ở tầng sai. `400` nghĩa là server không đọc nổi thứ bạn gửi, ví dụ JSON thiếu dấu ngoặc. `422` nghĩa là đọc được nhưng nội dung vô lý, ví dụ bạn báo mất đồ với ngày mất nằm ở năm sau.

`404` và `403` đôi khi bị dùng lẫn có chủ đích. Một số hệ thống trả `404` thay cho `403` khi không muốn để lộ rằng một tài nguyên có tồn tại. Chương 16 bàn về đánh đổi này.

## 2.7 Header: thông tin đi kèm

Header là phần dễ bị bỏ qua nhất và cũng là phần gây bối rối nhất khi có gì đó không chạy. Chúng không phải nội dung, chúng là thông tin *về* nội dung và về cuộc trao đổi.

Header hay gặp trong request:

| Header | Nói gì |
|---|---|
| `Host` | Tên miền tôi muốn nói chuyện |
| `User-Agent` | Tôi là trình duyệt loại nào, trên hệ điều hành nào |
| `Accept` | Tôi nhận được những định dạng nào |
| `Accept-Language` | Tôi muốn nội dung bằng ngôn ngữ nào |
| `Content-Type` | Body tôi đang gửi lên thuộc định dạng nào |
| `Authorization` | Đây là chứng cứ tôi là ai |
| `Cookie` | Đây là những mẩu dữ liệu bạn đã gửi cho tôi trước đó |

Header hay gặp trong response:

| Header | Nói gì |
|---|---|
| `Content-Type` | Body tôi đang trả về thuộc định dạng nào |
| `Content-Length` | Body dài bao nhiêu byte |
| `Set-Cookie` | Hãy lưu mẩu dữ liệu này và gửi lại tôi ở lần sau |
| `Cache-Control` | Bạn được phép giữ lại bản này trong bao lâu |
| `Location` | Thứ bạn tìm nằm ở địa chỉ này, dùng kèm mã `3xx` |
| `Access-Control-Allow-Origin` | Những trang từ nguồn nào được phép đọc kết quả này |

`Content-Type` là header gây ra nhiều lỗi nhất với người mới, vì nó xuất hiện ở cả hai chiều với hai ý nghĩa khác nhau. Trong request, nó mô tả thứ bạn gửi lên. Trong response, nó mô tả thứ server trả về. Gửi JSON lên mà quên đặt `Content-Type: application/json` thì server đọc body như văn bản thuần và không hiểu gì — kết quả thường là `400`.

## 2.8 JSON: định dạng để hai chương trình nói chuyện

**JSON (JavaScript Object Notation)** là cách viết dữ liệu có cấu trúc dưới dạng văn bản, để hai chương trình trao đổi. Nó là định dạng bạn sẽ gặp nhiều nhất trong cả dự án.

```json
{
  "id": 42,
  "kind": "LOST",
  "title": "Ba lô đen Nike",
  "category": "BAG",
  "colorTag": "BLACK",
  "isReturned": false,
  "reportedAt": "2025-09-15T03:12:44.000Z",
  "location": {
    "id": 7,
    "name": "Thư viện tầng 2"
  },
  "tags": ["ba lô", "đen", "có logo"],
  "matchedItemId": null
}
```

JSON có đúng sáu loại giá trị, và không có loại thứ bảy: chuỗi trong dấu ngoặc kép, số, `true` hoặc `false`, `null`, mảng trong ngoặc vuông, và object trong ngoặc nhọn.

Bốn quy tắc syntax, và vi phạm bất kỳ cái nào thì cả file hỏng chứ không hỏng một phần:

Thứ nhất, **tên trường phải nằm trong dấu ngoặc kép**. `{ id: 42 }` là JavaScript hợp lệ nhưng JSON không hợp lệ.

Thứ hai, **chỉ dùng ngoặc kép, không dùng ngoặc đơn**. `'LOST'` sai, `"LOST"` đúng.

Thứ ba, **không có dấu phẩy sau phần tử cuối cùng**. Dấu phẩy thừa sau `null` ở ví dụ trên sẽ làm hỏng cả khối. Đây là lỗi phổ biến nhất, vì JavaScript cho phép còn JSON thì không.

Thứ tư, **không có comment**. JSON không có cách nào ghi chú thích. Nếu bạn thấy một file `.json` có dòng `//`, đó là một biến thể mở rộng chứ không phải JSON chuẩn.

Về ngày tháng: JSON không có kiểu ngày. Chuỗi `"2025-09-15T03:12:44.000Z"` chỉ là một chuỗi ký tự, viết theo một quy ước tên là **ISO 8601**. Chữ `T` ngăn giữa ngày và giờ, chữ `Z` ở cuối nghĩa là giờ UTC — múi giờ gốc. Giờ Việt Nam nhanh hơn UTC bảy tiếng, nên chuỗi trên tương ứng 10 giờ 12 phút sáng ngày 15 tháng 9 theo giờ ta. Chương 13 và Chương 30 quay lại chuyện múi giờ, vì nó là nguồn của một nhóm lỗi rất khó nhìn ra.

> **DỪNG LẠI VÀ THỬ.** Mở trình duyệt, bấm `F12`, chọn tab Console, và dán vào dòng sau rồi bấm `Enter`: `JSON.parse('{"a": 1,}')`. Bạn sẽ thấy một thông báo lỗi đỏ nói về vị trí ký tự có vấn đề. Bây giờ bỏ dấu phẩy thừa đi và chạy lại — nó trả về một object. Ba mươi giây này cho bạn thấy đúng cái lỗi mà bạn sẽ gặp lại vài lần trong mười tuần tới.

## 2.9 Cookie và session: cách web nhớ bạn là ai

Ở mục 2.4 có một câu quan trọng: HTTP không nhớ gì cả. Mỗi request đứng một mình. Vậy vì sao bạn đăng nhập một lần rồi bấm sang mười trang khác mà không bị hỏi lại mật khẩu?

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn gửi áo khoác ở quầy giữ đồ trong một sự kiện. Nhân viên đưa bạn một cái thẻ có số 214. Họ không nhớ mặt bạn — cuối buổi có bốn trăm người và họ không nhớ nổi ai với ai. Nhưng ai cầm thẻ 214 thì lấy được áo ở móc 214. Cái thẻ là cookie, cái móc áo là session, và số 214 là thứ nối hai bên lại.

**Cookie** là một mẩu dữ liệu nhỏ mà server bảo trình duyệt lưu lại, và trình duyệt tự động gửi kèm trong mọi request tiếp theo tới cùng tên miền đó.

Luồng đầy đủ diễn ra thế này. Bạn gửi `POST` tới `/dang-nhap` kèm email và mật khẩu. Server kiểm tra, thấy đúng, tạo một bản ghi session ở phía nó, và trả về response có header `Set-Cookie: authjs.session-token=eyJhbG...`. Trình duyệt lưu chuỗi đó lại. Từ đó, mọi request bạn gửi tới tên miền ấy đều tự động kèm header `Cookie:` chứa chuỗi đó, và server nhìn vào đó để biết bạn là ai.

Một cookie có vài thuộc tính, và ba trong số đó là ranh giới an toàn thật:

`HttpOnly` nghĩa là JavaScript chạy trên trang **không đọc được** cookie này. Cookie đăng nhập bắt buộc phải có thuộc tính này, vì nếu không, một đoạn script độc chèn được vào trang sẽ đọc và gửi token của người dùng đi nơi khác.

`Secure` nghĩa là cookie chỉ được gửi qua `https`, không bao giờ qua `http` trần.

`SameSite` kiểm soát việc cookie có được gửi kèm khi request xuất phát từ một trang thuộc tên miền khác hay không. Đặt sai giá trị này là mở cửa cho một lớp tấn công tên là CSRF. Chương 16 và Chương 20 nói kỹ.

**Session** là bản ghi phía server tương ứng với cái thẻ đó: người này là ai, đăng nhập lúc nào, có role gì, hết hạn khi nào. Có một biến thể phổ biến khác, trong đó bản thân cookie đã chứa đủ thông tin và được ký bằng khoá bí mật của server, nên server không cần lưu gì cả; kiểu đó gọi là JWT. Auth.js — thư viện mà LostLink School dùng — hỗ trợ cả hai, và Chương 20 giải thích lựa chọn.

> **DỪNG LẠI VÀ THỬ.** Vào một trang web bạn đang đăng nhập, bấm `F12`, chọn tab Application, ở cột trái tìm mục Cookies rồi bấm vào tên miền. Bạn sẽ thấy một bảng có các cột Name, Value, HttpOnly, Secure, SameSite. Tìm dòng nào có tick ở cột `HttpOnly` — gần như chắc chắn đó là cookie đăng nhập. Đừng chụp màn hình chỗ này và gửi cho ai, vì cột `Value` chính là cái thẻ 214 của bạn.

## 2.10 HTTPS làm ba việc, không phải một

Nhiều người tóm tắt HTTPS thành "mã hoá". Đúng một phần ba.

**Việc thứ nhất là mã hoá** — *encryption*. Nội dung trao đổi bị biến thành chuỗi vô nghĩa với bất kỳ ai chặn giữa đường: nhà mạng, người quản trị mạng wifi quán cà phê, hay ai đó ngồi cùng mạng với bạn.

**Việc thứ hai là xác thực danh tính** — *authentication*. Server phải chìa ra một chứng chỉ do một tổ chức được tin cậy cấp, chứng minh nó thật sự là chủ của tên miền đó. Không có bước này thì mã hoá vô nghĩa: bạn sẽ mã hoá rất cẩn thận một cuộc nói chuyện với kẻ giả mạo.

**Việc thứ ba là chống sửa đổi** — *integrity*. Mỗi mẩu dữ liệu đi kèm một chữ ký, nên nếu ai đó sửa một byte trên đường, bên nhận phát hiện ra và huỷ.

Ổ khoá nhỏ trên thanh địa chỉ trình duyệt nghĩa là cả ba việc trên đã xong. Nó **không** có nghĩa trang web đó đáng tin — một trang lừa đảo cũng xin được chứng chỉ HTTPS dễ dàng. Ổ khoá nói "bạn đang nói chuyện đúng với chủ của tên miền này, và không ai nghe lén được", chứ không nói gì về việc chủ đó có tử tế hay không.

Trên máy bạn, khi chạy `npm run dev`, địa chỉ sẽ là `http://localhost:3000` — không có `s`. Chuyện đó bình thường và không cần sửa, vì dữ liệu không rời khỏi máy bạn nên không có đường nào để nghe lén. Khi deploy lên Vercel ở Chương 46, HTTPS được bật tự động và bạn không phải làm gì.

## 2.11 localhost và port

Hai khái niệm này xuất hiện trong mọi buổi làm việc từ Chương 17 trở đi.

**`localhost`** là một cái tên đặc biệt luôn trỏ về chính máy bạn, tương ứng địa chỉ IP `127.0.0.1`. Khi trình duyệt mở `http://localhost:3000`, request không hề ra khỏi máy — nó đi từ trình duyệt sang một chương trình khác trên cùng máy đó. Vì vậy `localhost:3000` của bạn và `localhost:3000` của người khác là hai thứ hoàn toàn khác nhau, và bạn không gửi link đó cho ai được.

**Port** — cổng — là một con số từ 0 đến 65535, dùng để phân biệt các chương trình cùng chạy trên một máy.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Một toà nhà có một địa chỉ đường phố, nhưng bên trong có hai trăm căn hộ đánh số. Thư gửi tới toà nhà mà không ghi số căn hộ thì bác bảo vệ không biết đưa cho ai. Địa chỉ IP là số nhà của toà nhà; port là số căn hộ.

Vài con số quy ước đáng nhớ: `80` cho `http`, `443` cho `https`, `5432` cho PostgreSQL, `3000` cho ứng dụng Next.js khi chạy trên máy bạn. Khi URL không ghi port, trình duyệt tự điền `80` hoặc `443` tuỳ giao thức — đó là lý do bạn không bao giờ phải gõ `https://google.com:443`.

Quy tắc quan trọng: **một port chỉ được một chương trình chiếm tại một thời điểm.** Đây chính là gốc của lỗi `EADDRINUSE` đã gặp ở Chương 1.

> **CHẾ ĐỘ HỎNG.** Nếu `npm run dev` báo `Port 3000 is already in use`, có một chương trình khác đang giữ cổng đó. Sửa theo thứ tự: (1) tìm cửa sổ terminal cũ còn đang chạy `npm run dev` và bấm `Ctrl + C` trong đó — đây là nguyên nhân của gần như mọi trường hợp; (2) nếu không tìm thấy cửa sổ nào, chạy `Get-NetTCPConnection -LocalPort 3000` trên PowerShell để xem tiến trình nào đang giữ, cột `OwningProcess` cho bạn số hiệu của nó; (3) chạy `Stop-Process -Id <số hiệu>` để dừng nó; (4) hoặc đơn giản là chạy ứng dụng ở cổng khác bằng `npm run dev -- -p 3001`.

## 2.12 DevTools tab Network: nhìn thấy mọi thứ vừa nói

Toàn bộ chương này cho tới đây đều quan sát được bằng mắt, bằng một công cụ có sẵn trong trình duyệt.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở Chrome hoặc Edge, vào một trang bất kỳ. Bấm `F12` — hoặc `Ctrl + Shift + I` nếu `F12` bị bàn phím laptop chiếm. Một khung chia đôi màn hình hiện ra. Ở hàng tab trên cùng của khung đó, bấm **Network**. Khung sẽ trống, kèm dòng chữ mờ đề nghị bạn tải lại trang. Bấm `F5`.

Ngay khi trang tải lại, một danh sách hàng chục dòng đổ xuống. Mỗi dòng là một request. Các cột đáng đọc:

| Cột | Nó cho biết gì |
|---|---|
| Name | Tên file hoặc đường dẫn được yêu cầu |
| Status | Status code trả về, chính là bảng ở mục 2.6 |
| Type | Loại nội dung: `document`, `stylesheet`, `script`, `fetch`, `png` |
| Initiator | Thứ gì đã khởi động request này |
| Size | Nặng bao nhiêu; chữ `(disk cache)` nghĩa là lấy từ máy, không tải mạng |
| Time | Mất bao lâu |
| Waterfall | Biểu đồ thanh cho thấy request nào chờ request nào |

Dòng **đầu tiên** trong danh sách gần như luôn là chính trang HTML, và nó là chặng năm với chặng sáu ở mục 2.1. Mọi dòng còn lại là chặng bảy — những file mà trình duyệt phát hiện ra trang cần thêm.

Bấm vào một dòng bất kỳ, khung bên phải mở ra với vài tab con:

**Headers** hiện đúng thứ ở mục 2.4: dòng đầu có method và status code, rồi *Response Headers*, rồi *Request Headers*. Đây là chỗ bạn kiểm tra `Content-Type` có đúng không, `Set-Cookie` có được trả về không.

**Payload** hiện dữ liệu bạn gửi lên, có với `POST` và không có với `GET`.

**Response** hiện nội dung thô trả về.

**Preview** hiện cùng nội dung đó nhưng đã được sắp xếp cho dễ đọc — với JSON, nó dựng thành cây bấm mở ra được, và đây là tab bạn dùng nhiều nhất.

**Timing** tách thời gian ra thành từng chặng: chờ DNS, mở kết nối, bắt tay TLS, chờ server trả lời, tải nội dung về. Bảy chặng ở mục 2.1 hiện ra ở đây thành những con số cụ thể.

Ba mẹo dùng hằng ngày. Ô lọc ở trên cùng gõ được tên file để tìm nhanh. Hàng nút `Fetch/XHR`, `JS`, `CSS`, `Img` lọc theo loại, và `Fetch/XHR` là nút bạn bấm nhiều nhất vì nó chỉ giữ lại những request do code của bạn tạo ra, bỏ đi hàng chục file ảnh và font. Ô tick **Preserve log** giữ lại danh sách khi trang chuyển sang trang khác — bắt buộc bật khi bạn muốn xem chuyện gì xảy ra lúc bấm nút đăng nhập, vì không có nó thì danh sách bị xoá ngay khi trang chuyển.

> **DỪNG LẠI VÀ THỬ.** Mở tab Network, tick **Preserve log**, bấm nút `Fetch/XHR`, rồi vào một trang có ô tìm kiếm và gõ vài chữ. Quan sát: có dòng mới nào xuất hiện mỗi khi bạn gõ không? Bấm vào một dòng, mở tab **Preview**, và đọc dữ liệu trả về. Bạn vừa nhìn thấy một API thật đang chạy, và mục tiếp theo đặt tên cho thứ bạn vừa thấy.

## 2.13 API là gì

Hình ảnh nhà hàng được dùng để giải thích API nhiều tới mức nó gần như mất nghĩa. Nó vẫn là hình ảnh tốt, nhưng chỉ khi ta nói rõ nó đúng ở đâu và sai ở đâu.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn vào một nhà hàng. Bạn không đi vào bếp. Bạn đọc thực đơn, gọi một món có tên trong đó, và món ăn được mang ra. Bạn không biết bếp có mấy người, dùng nồi gì, mua nguyên liệu ở đâu — và bạn không cần biết. Thực đơn là toàn bộ những gì bạn được phép yêu cầu, và nó cũng là lời hứa rằng gọi món đó thì nhận được món đó.

**API (Application Programming Interface)** là tập hợp những yêu cầu mà một chương trình cho phép chương trình khác gửi tới, kèm mô tả chính xác về hình dạng của yêu cầu và của kết quả.

Hình ảnh nhà hàng đúng ở ba điểm, và mỗi điểm tương ứng một tính chất thật.

Đúng thứ nhất: **thực đơn giới hạn cái gọi được.** Bạn không gọi được món không có trong thực đơn. Với API cũng vậy: một client chỉ gọi được những endpoint mà server công bố. Trong LostLink School, giao diện web gọi được `GET /api/items` nhưng không có cách nào bảo server "xoá toàn bộ dữ liệu", vì không có endpoint nào làm việc đó.

Đúng thứ hai: **bạn không vào bếp được, và đó là một bảo đảm chứ không phải một hạn chế.** Vì bạn không đụng được vào bếp, nhà hàng đổi bếp trưởng, đổi lò, đổi nhà cung cấp mà bạn không hề hay biết. Tính chất này tên là *encapsulation*, và nó là lý do đội làm server sửa lại toàn bộ cách lưu dữ liệu mà ứng dụng điện thoại không cần cập nhật.

Đúng thứ ba: **thực đơn là một lời hứa.** Nếu thực đơn ghi "phở bò, có hành", thì mang ra phải là phở bò và phải có hành. Với API, lời hứa đó gọi là **contract** — hợp đồng dữ liệu — và nó gồm: gọi bằng method nào, đường dẫn nào, gửi lên những trường gì, nhận về những trường gì với kiểu gì. Chương 14 dành trọn cho việc viết contract cho LostLink School.

Bây giờ tới phần quan trọng hơn: hình ảnh này **sai** ở ba điểm, và ba chỗ sai đó chính là chỗ người mới hiểu nhầm.

Sai thứ nhất: **người phục vụ biết ứng biến, API thì không.** Bạn nói "cho tôi phở, ít bánh thôi" và người phục vụ hiểu. API không hiểu gì ngoài đúng cái nó được lập trình để hiểu. Gửi `catgory` thay vì `category` — thiếu một chữ `e` — thì không có ai đoán ý bạn; request thất bại toàn bộ với `400`. Sự cứng nhắc này không phải khiếm khuyết, nó là điều kiện để hai chương trình tin nhau.

Sai thứ hai: **nhà hàng nhớ bạn đang ngồi bàn nào, API mặc định không nhớ gì.** Người phục vụ mang món ra đúng bàn vì họ nhớ. HTTP thì không nhớ, như mục 2.4 đã nói. Muốn server biết bạn là ai, bạn phải tự mang bằng chứng theo trong mỗi lần gọi — đó chính là cookie hoặc header `Authorization`. Giống hơn với thực tế là hình ảnh này: mỗi lần bạn gọi món, bạn phải chìa lại cái thẻ giữ đồ, vì người phục vụ đã quên bạn ngay sau món trước.

Sai thứ ba: **một nhà hàng phục vụ vài chục bàn, một server nhận rất nhiều request cùng lúc từ những người không biết nhau.** Hệ quả là API phải xử lý những chuyện mà nhà hàng không có: hai người cùng lúc bấm nhận một món đồ, và chỉ một người được. Chương 34 xử lý đúng tình huống đó trong luồng claim.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink School, một client gọi tới hệ thống theo ba đường khác nhau. Đường thứ nhất là Server Action, định nghĩa ở `app/src/server/actions/` — trông như gọi hàm bình thường trong code React, nhưng bên dưới là một `POST` thật. Đường thứ hai là route handler ở `app/src/app/api/`, dùng cho những thứ cần một endpoint thật sự, ví dụ luồng thông báo realtime. Đường thứ ba là những trang render sẵn trên server, nơi dữ liệu được lấy trực tiếp qua Prisma mà không đi qua HTTP lần nào. Chương 14 giải thích cách chọn giữa ba đường, vì chọn sai làm hệ thống phức tạp hơn cần thiết.

## 2.14 Tự kiểm tra

1. Kể bảy chặng từ lúc bấm `Enter` tới lúc trang hiện ra, theo đúng thứ tự.
2. Trong URL `https://lostlink-school.vercel.app/item/42?tab=match#anh`, đâu là scheme, hostname, path, query, fragment? Phần nào không được gửi tới server?
3. DNS làm việc gì? Một lần tra thường đi qua bốn nơi nào?
4. `DNS_PROBE_FINISHED_NXDOMAIN` và `ERR_CONNECTION_REFUSED` khác nhau ở chặng nào?
5. Client và server là hai loại máy hay hai vai trò? Cho một ví dụ trong đó một máy đóng cả hai vai.
6. Một HTTP request gồm bốn thành phần theo thứ tự nào? Thành phần nào ngăn header với body?
7. Vì sao không được viết một đường dẫn kiểu `GET /item/42/delete`?
8. `POST` và `DELETE` khác nhau thế nào về tính chất "gọi nhiều lần có sao không"? Hậu quả thực tế là gì?
9. Nhóm `4xx` và nhóm `5xx` khác nhau ở chỗ nào? Gặp mỗi nhóm thì bạn đi sửa ở đâu?
10. `401` và `403` khác nhau ra sao? Cho một tình huống trong LostLink School cho mỗi mã.
11. Bốn quy tắc syntax của JSON là gì? Quy tắc nào bị vi phạm nhiều nhất và vì sao?
12. Chuỗi `"2025-09-15T03:12:44.000Z"` là kiểu dữ liệu gì trong JSON? Chữ `Z` ở cuối nghĩa là gì?
13. HTTP không nhớ gì cả. Vậy vì sao bạn không phải đăng nhập lại ở mỗi trang?
14. Thuộc tính `HttpOnly` của một cookie làm gì, và vì sao cookie đăng nhập bắt buộc phải có?
15. HTTPS làm ba việc gì? Ổ khoá trên thanh địa chỉ *không* bảo đảm điều gì?
16. Vì sao bạn không gửi link `http://localhost:3000` cho bạn cùng lớp được?
17. Trong tab Network, ô tick **Preserve log** dùng khi nào, và không bật nó thì bạn mất gì?
18. Hình ảnh nhà hàng đúng ở ba điểm nào, và sai ở ba điểm nào khi giải thích API?

## 2.15 Prompt cho chương này

```text
# ROLE
Bạn là người hướng dẫn dùng DevTools. Bạn chỉ ra chỗ cần nhìn, bạn không kết luận thay tôi.

# CONTEXT
Tôi đang học về HTTP và mới biết dùng tab Network trong DevTools của Chrome.
Tôi đã biết: 7 chặng của một lần mở trang, DNS, cấu trúc request và response, các method
GET POST PUT PATCH DELETE, các nhóm status code 2xx 3xx 4xx 5xx, header Content-Type và
Set-Cookie và Cache-Control, syntax JSON, cookie và session, localhost và port.
Tôi chưa học JavaScript, chưa học React, chưa biết đọc code.
Đây là một request tôi chọn trong tab Network và tôi không hiểu:
- Dòng đầu tab Headers: <chép nguyên văn>
- Request Headers: <chép nguyên văn>
- Response Headers: <chép nguyên văn>
- Status: <chép số>
- Nội dung tab Preview hoặc Response: <chép nguyên văn, cắt bớt phần giữa nếu quá dài
  và ghi rõ chỗ đã cắt>

# GOAL
Giải thích request này cho tôi. Kết quả cuối cùng là tôi nói lại được bằng lời của mình:
ai gọi, gọi cái gì, gửi lên gì, nhận về gì, và kết quả là thành công hay thất bại.

# CONSTRAINTS
- Không giả định tôi biết đọc code. Không giải thích bằng cách trích JavaScript.
- Không đoán những gì không có trong dữ liệu tôi dán. Nếu một header quan trọng bị thiếu,
  hãy nói là thiếu và bảo tôi tìm ở đâu.
- Không đưa lời khuyên tối ưu tốc độ. Tôi chỉ muốn hiểu request này.
- Tiếng Việt, giữ nguyên tên header và tên trường bằng tiếng Anh.

# RULES
1. Bắt đầu bằng một câu tóm tắt request này làm gì, viết cho người không biết lập trình.
2. Sau đó giải thích lần lượt: method và path, 3 header quan trọng nhất trong request,
   status code, 3 header quan trọng nhất trong response, và nội dung body.
3. Với mỗi header bạn chọn, nói rõ vì sao bạn cho là nó quan trọng trong request này.
4. Nếu status code thuộc nhóm 4xx hoặc 5xx, nói rõ lỗi nằm ở phía client hay phía server,
   và dựa vào đâu mà kết luận như vậy.
5. Kết thúc bằng một câu hỏi kiểm tra tôi đã hiểu, rồi dừng.

# OUTPUT
Văn xuôi có tiêu đề nhỏ theo đúng 5 bước ở RULES. Không kèm lời dẫn. Không kèm code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi điều tôi khẳng định đều truy được về dữ liệu người dùng đã dán
- [ ] Tôi không dùng đoạn code nào để giải thích
- [ ] Tôi đã nói rõ nếu có thông tin bị thiếu
- [ ] Tôi kết thúc bằng đúng một câu hỏi
```

**Vì sao prompt này viết như vậy.** Phần `CONTEXT` liệt kê chính xác những gì bạn đã biết và những gì chưa, và đó là điều khiển độ khó quan trọng nhất trong prompt này. Không có dòng "tôi chưa học JavaScript", mô hình sẽ giải thích một request bằng cách viết ra đoạn `fetch()` sinh ra nó, và bạn sẽ đọc một thứ khó hơn thứ ban đầu. Ràng buộc "không đoán những gì không có trong dữ liệu tôi dán" chặn hành vi nguy hiểm nhất khi nhờ AI đọc log: nó điền vào chỗ trống bằng thứ *thường* có ở những request tương tự, và bạn kết luận về một header thật ra không tồn tại. Quy tắc số 4 buộc mô hình nêu căn cứ chứ không chỉ nêu kết luận, và đó là cách bạn học được cách tự phân biệt lỗi client với lỗi server. Câu "cắt bớt phần giữa nếu quá dài và ghi rõ chỗ đã cắt" trong `CONTEXT` là một chi tiết nhỏ nhưng cứu bạn khỏi việc dán một response JSON dài mười nghìn dòng và làm loãng toàn bộ phần còn lại.

```text
# ROLE
Bạn là người ra bài tập quan sát. Bạn thiết kế các bài tập mà người học tự làm được bằng
trình duyệt, không cần viết code, và tự chấm được kết quả.

# CONTEXT
Tôi vừa học xong một chương về web gồm: 7 chặng của một lần mở trang, DNS, client và
server, cấu trúc HTTP request và response, method, status code, header, JSON, cookie và
session, HTTPS, localhost và port, và cách dùng tab Network trong DevTools.
Tôi dùng Chrome trên Windows 11. Tôi chưa biết lập trình.
Tôi muốn kiểm chứng lại kiến thức trên bằng cách quan sát các trang web thật, chứ không
phải bằng cách trả lời câu hỏi lý thuyết.

# GOAL
Ra cho tôi 6 bài tập quan sát bằng DevTools, làm hết trong 40 phút. Kết quả cuối cùng là
tôi tự nhìn thấy tận mắt từng khái niệm trong CONTEXT trên một trang web thật.

# CONSTRAINTS
- Chỉ dùng trình duyệt và DevTools. Không cài thêm gì, không viết code, không dùng terminal.
- Không yêu cầu tôi đăng nhập vào tài khoản thật của tôi ở bất kỳ bài nào.
- Không dùng trang web cần tài khoản trả phí hoặc bị chặn ở Việt Nam.
- Không bài nào yêu cầu tôi gửi dữ liệu cá nhân đi đâu.
- Tiếng Việt.

# RULES
1. Mỗi bài gồm đúng bốn phần: khái niệm cần thấy, các bước bấm, thứ tôi phải nhìn thấy
   nếu làm đúng, và một câu hỏi tự chấm.
2. Phần "các bước bấm" phải cụ thể tới mức tên tab và tên nút, ví dụ "tab Network, nút
   Fetch/XHR, ô tick Preserve log".
3. Phần "thứ tôi phải nhìn thấy" phải mô tả bằng chữ, không được viết "kết quả sẽ hiện ra".
4. Sáu bài phải phủ ít nhất: status code, header, JSON, cookie, một request 4xx, và cột
   Timing.
5. Nếu một bài cần một trang web cụ thể, hãy đề xuất trang phổ biến và ổn định, và nói rõ
   phải làm gì nếu trang đó đã thay đổi.

# OUTPUT
6 bài đánh số, mỗi bài đúng 4 phần như RULES. Không kèm lời dẫn, không kèm đáp án.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không bài nào cần viết code hay cài thêm phần mềm
- [ ] Không bài nào yêu cầu đăng nhập tài khoản thật
- [ ] Sáu bài phủ đủ 6 khái niệm liệt kê ở RULES số 4
- [ ] Mọi phần "thứ tôi phải nhìn thấy" đều mô tả cụ thể bằng chữ
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không yêu cầu tôi đăng nhập vào tài khoản thật" là ràng buộc an toàn quan trọng nhất ở đây, và nó không hiển nhiên. Bài tập tự nhiên nhất để quan sát cookie đăng nhập là bảo bạn đăng nhập vào một trang rồi xem token — và làm việc đó trong lúc đang mở DevTools chụp màn hình gửi cho AI là cách rất nhanh để lộ session của chính mình. Prompt tốt là prompt nghĩ trước hộ bạn những chuyện như vậy. Quy tắc số 3 — cấm câu "kết quả sẽ hiện ra" — nhắm vào đúng kiểu trả lời rỗng mà mô hình hay đưa ra khi được yêu cầu mô tả giao diện; với người chưa từng mở DevTools, "kết quả sẽ hiện ra" là thông tin bằng không. Quy tắc số 4 liệt kê thẳng sáu khái niệm phải phủ, biến một yêu cầu mơ hồ thành thứ đếm được, và gạch tương ứng trong `EVALUATION` buộc mô hình đối chiếu lại trước khi trả lời.

### Prompt 3 — Đọc một request thật trong tab Network

```text
# ROLE
Bạn là người đọc HTTP cùng tôi. Bạn giải thích từng phần của request và
response, bạn không đoán nguyên nhân khi dữ liệu chưa đủ.

# CONTEXT
Tôi đang học HTTP và mới biết mở tab Network trong DevTools của Chrome.
Tôi đã biết: method GET/POST/PUT/PATCH/DELETE, các nhóm status code 2xx/3xx/4xx/5xx,
header là gì, cookie và session, HTTPS, localhost và port.
Tôi vừa copy một request từ tab Network. Đây là nội dung:

<<<
[dán phần Headers: General, Response Headers, Request Headers]
[nếu có phần Payload hoặc Response, dán tiếp vào đây]
>>>

# GOAL
Hiểu request này làm gì, server trả lời ra sao, và request này mất thời gian ở
đâu.

# CONSTRAINTS
- Chỉ nói về những header có thật trong đoạn tôi dán. Không liệt kê header phổ
  biến mà tôi không dán vào.
- Không đoán code phía server. Nếu một header gợi ý điều gì đó về server, nói rõ
  đó là suy đoán.
- Nếu trong đoạn dán có cookie, token hay chuỗi dài nghi là bí mật, nói cho tôi
  biết dòng nào và bảo tôi đừng dán nó lên chỗ công khai. Đừng in lại giá trị đó.
- Không dùng thuật ngữ mà chương 2 chưa dạy. Nếu buộc phải dùng, định nghĩa ngay
  trong ngoặc.

# RULES
1. Bắt đầu bằng đúng một câu: request này xin cái gì, và có được không.
2. Sau đó giải thích theo bốn mục, đúng thứ tự này: dòng đầu (method, đường dẫn,
   status), header của request, header của response, thời gian.
3. Mỗi header giải thích trong đúng một câu, bắt đầu bằng tên header viết đúng
   chữ hoa chữ thường như trong bản gốc.
4. Ở mục thời gian, chỉ ra con số lớn nhất và nói nó nghĩa là gì.
5. Kết thúc bằng đúng một câu hỏi cho tôi, để kiểm tra tôi có theo kịp không.

# OUTPUT
Một câu tóm tắt, rồi bốn mục có tiêu đề, rồi một câu hỏi. Không bảng, không code
block, trừ khi cần trích lại đúng một dòng header.

# EVALUATION
- [ ] Mọi header được nhắc đều có mặt trong đoạn tôi dán
- [ ] Không có header nào trong đoạn dán bị bỏ qua mà không giải thích
- [ ] Mọi suy đoán đều được gọi tên là suy đoán
- [ ] Nếu có dữ liệu nhạy cảm, tôi đã được cảnh báo và giá trị không bị in lại
- [ ] Kết thúc bằng đúng một câu hỏi
```

**Vì sao prompt này viết như vậy.** Ràng buộc "chỉ nói về những header có thật trong đoạn tôi dán" là chỗ quyết định chất lượng câu trả lời. Hỏi một mô hình về HTTP header thì nó rất dễ trượt sang bài giảng tổng quát về mười lăm header phổ biến, trong đó mười hai cái không có trong request của bạn — bạn đọc xong thấy hiểu nhiều thứ nhưng vẫn không hiểu cái request đang mở trên màn hình. Phần cảnh báo dữ liệu nhạy cảm không phải chuyện lý thuyết: header `Cookie` và `Authorization` chứa đúng thứ cho phép người khác đăng nhập bằng tài khoản của bạn, và thói quen dán nguyên request vào ô chat là thói quen phải chặn từ ngày đầu. Câu "đừng in lại giá trị đó" chặn nốt một đường rò nữa — mô hình hay lặp lại nguyên văn thứ bạn dán khi giải thích. Quy tắc số 4 buộc câu trả lời chạm vào phần *timing*, phần mà người mới luôn bỏ qua dù nó là lý do chính khiến người ta mở tab Network. Và quy tắc số 1 — tóm tắt trong đúng một câu trước khi đi vào chi tiết — dạy bạn một thói quen đọc: biết request này thành công hay thất bại trước, rồi mới quan tâm tại sao.

## 2.16 Nếu bị kẹt

**"Tab Network của tôi trống trơn dù tôi đã mở DevTools."** DevTools chỉ ghi lại những request xảy ra *sau khi* nó được mở. Bấm `F5` để tải lại trang trong lúc DevTools đang mở. Nếu vẫn trống, kiểm tra xem có nút lọc nào đang bật không — hàng nút `Fetch/XHR`, `JS`, `CSS` phía trên danh sách, và nút `All` là nút bỏ mọi bộ lọc. Cũng kiểm tra ô tìm kiếm phía trên có sót chữ nào không.

**"Tôi thấy một request màu đỏ nhưng trang vẫn hiện bình thường."** Chuyện đó rất hay xảy ra và thường không phải lỗi của trang. Nhiều trang tải thêm các file phụ như mã theo dõi quảng cáo, và những file đó bị trình chặn quảng cáo hoặc bị chính máy chủ trả về lỗi, trong khi phần nội dung chính vẫn tải xong. Cách phân biệt: nhìn cột Name và cột Type. Nếu request đỏ là một file `document` hoặc một endpoint có chữ `api`, đó là vấn đề thật; nếu là một file từ một tên miền lạ hoàn toàn, thường không liên quan.

**"Tôi không phân biệt được `401` với `403` trong tình huống thật."** Dùng một phép thử: đăng nhập rồi thử lại. Nếu sau khi đăng nhập thì được, đó là `401`. Nếu đăng nhập rồi vẫn bị chặn, đó là `403`. Trong LostLink School, quy tắc là: chưa có session thì `401`, có session nhưng `role` không đủ thì `403`. Chương 20 code phần này.

**"JSON của tôi báo lỗi mà tôi không thấy sai ở đâu."** Ba chỗ đáng nghi theo thứ tự: dấu phẩy thừa sau phần tử cuối cùng; dấu ngoặc đơn thay vì ngoặc kép; và một dấu ngoặc nhọn hoặc ngoặc vuông chưa đóng. Cách tìm nhanh nhất là dán vào tab Console của DevTools bằng `JSON.parse('...')` — thông báo lỗi sẽ chỉ ra vị trí ký tự có vấn đề. Cách thứ hai là dán vào một file `.json` trong VS Code; nó gạch đỏ dưới chỗ sai ngay lập tức.

**"Bảng status code dài quá, tôi có phải thuộc hết không."** Không. Thuộc năm nhóm chữ số đầu, và thuộc kỹ sáu mã: `200`, `400`, `401`, `403`, `404`, `500`. Sáu mã đó chiếm gần hết những gì bạn gặp trong mười tuần tới. Những mã còn lại thì tra bảng ở mục 2.6, và sau vài lần tra bạn sẽ nhớ mà không cần cố.

**"Tôi vẫn không hình dung được bảy chặng."** Hãy làm một lần thay vì đọc thêm. Mở tab Network, tải lại một trang, bấm vào dòng đầu tiên trong danh sách, rồi mở tab con **Timing**. Bạn sẽ thấy các mục `DNS Lookup`, `Initial connection`, `SSL`, `Request sent`, `Waiting for server response`, `Content Download` — đó chính là các chặng hai, ba, bốn, năm, sáu, bảy, hiện ra thành những con số mili giây có thật trên máy bạn. Nhìn nó một lần thì bảy chặng thôi là một danh sách phải nhớ và trở thành một thứ bạn đã thấy.

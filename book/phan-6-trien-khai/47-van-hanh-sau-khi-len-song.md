# Chương 47 — Vận hành: ngày thứ hai và mọi ngày sau đó

> **Sau chương này bạn làm được gì**
> - Trả lời ba câu hỏi "hệ thống có sống không, ai đang gặp lỗi, dữ liệu còn không" trong dưới hai phút
> - Đọc log trên Vercel và tìm được đúng request gây lỗi mà một người vừa báo
> - Tự tay tạo và khôi phục một bản sao lưu database, và biết Neon giữ hộ bạn được bao lâu
> - Chạy được ba việc định kỳ: kiểm hằng tuần, nâng thư viện hằng tháng, dọn dữ liệu mỗi học kỳ
> - Viết một tài liệu bàn giao để người sau bạn tiếp quản được mà không cần hỏi bạn
>
> **Bạn cần có trước:** Chương 46 — hệ thống đã chạy thật trên Vercel với database Neon và tên miền riêng.   **Thời gian ước lượng:** 180 phút, chia làm nhiều buổi

Ngày ra mắt là ngày dễ nhất.

Hôm đó bạn ngồi trước máy, mọi thứ vừa được kiểm, bạn nhớ rõ từng dòng code mình vừa viết, và nếu có gì hỏng thì bạn sửa trong mười phút. Cả trường vào xem, đăng vài tin, và bạn thấy con số tăng lên trong bảng thống kê. Đó là một ngày vui.

Ngày thứ bốn mươi thì khác. Bạn đang trong tiết Hoá. Điện thoại rung. Một tin nhắn từ thầy giám thị: *"Em ơi trang không vào được."* Bạn không có máy tính trong tay, không nhớ mình đã sửa gì hai tuần trước, và không biết "không vào được" nghĩa là trang trắng, là báo lỗi 500, hay là thầy gõ nhầm địa chỉ. Ba trăm học sinh đang dùng một thứ mà chỉ mình bạn hiểu.

Đó là **vận hành**, và nó là phần của nghề mà không khoá học nào dạy, vì nó không tạo ra thứ gì mới để đem khoe. Nhưng nó là phần quyết định phần mềm của bạn sống được ba tháng hay ba năm.

Chương này không nói về code. Nó nói về những việc bạn làm **sau khi** code đã chạy: nhìn vào đâu, hỏi gì, sửa theo thứ tự nào, và làm gì mỗi tuần để ngày thứ bốn mươi không thành một buổi chiều hoảng loạn.

---

## 47.1 Ba câu hỏi, và thứ tự trả lời chúng

Khi có người báo "hệ thống hỏng", điều tệ nhất bạn có thể làm là mở code ra đọc. Bạn đang tìm nguyên nhân trước khi biết triệu chứng.

Có ba câu hỏi, phải trả lời đúng thứ tự này:

1. **Hệ thống có sống không?** — trang có mở được từ máy của bạn không?
2. **Ai đang gặp lỗi, và ở đâu?** — một người hay tất cả, một trang hay mọi trang?
3. **Dữ liệu còn nguyên không?** — database còn đó chứ?

Thứ tự này không tuỳ tiện. Nếu câu 1 trả lời "có" thì phạm vi vấn đề nhỏ đi rất nhiều — có thể chỉ là mạng của một người. Nếu câu 3 trả lời "không" thì mọi thứ khác không còn quan trọng, và bạn nhảy thẳng xuống mục 47.4.

> **GÕ GÌ, GÕ Ở ĐÂU.** Ba câu trên trả lời được hết trong hai phút, ngay cả trên điện thoại.
>
> Câu 1: mở `https://tên-miền-của-bạn` trong tab ẩn danh. Tab ẩn danh quan trọng — nó loại trừ cache và cookie cũ của riêng bạn.
>
> Câu 2: vào `vercel.com` → chọn dự án → tab `Logs`. Đặt bộ lọc `Status` thành `Error`. Nếu danh sách rỗng trong mười lăm phút vừa qua, không ai gặp lỗi phía máy chủ cả.
>
> Câu 3: vào `console.neon.tech` → chọn dự án → tab `Monitoring`. Nhìn đồ thị số kết nối. Nếu nó bằng 0 phẳng lì trong khi trang vẫn có người vào, database đang không nhận kết nối.

Ba tab đó nên được lưu bookmark ngay hôm nay, trước khi cần tới chúng. Lúc đang hoảng thì không ai nhớ nổi địa chỉ trang quản trị của Neon.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung hệ thống như một quán ăn. Câu hỏi 1 là "quán có mở cửa không" — đứng ngoài nhìn vào là biết. Câu hỏi 2 là "khách nào đang phàn nàn, và về món nào" — hỏi nhân viên phục vụ, tức là đọc log. Câu hỏi 3 là "kho còn thực phẩm không" — vào kho kiểm, tức là kiểm database. Sai lầm phổ biến của người mới là chạy thẳng vào bếp lục nồi khi mới nghe một tiếng kêu; người có kinh nghiệm đi từ ngoài vào trong, và thường vấn đề dừng lại ở ngoài.

---

## 47.2 Đọc log trên Vercel

Log là nhật ký mọi thứ xảy ra trên máy chủ. Mỗi lần ai đó mở một trang, Vercel ghi lại một dòng: lúc mấy giờ, đường dẫn nào, mã trạng thái bao nhiêu, mất bao lâu.

Vào tab `Logs` của dự án, bạn sẽ thấy một dòng chảy liên tục. Không đọc từ trên xuống — sẽ không bao giờ hết. Cách dùng đúng là **lọc**.

Bốn bộ lọc đáng dùng nhất:

| Muốn biết | Đặt bộ lọc |
|---|---|
| Có lỗi máy chủ không | `Status` = `Error`, hoặc gõ `500` vào ô tìm |
| Một người cụ thể gặp gì | Gõ đường dẫn họ báo, ví dụ `/tin/F042` |
| Trang nào chậm | Sắp theo `Duration` giảm dần |
| Có ai đang dò tìm không | Gõ `404` và xem có ai thử hàng loạt đường dẫn lạ |

Một dòng log lỗi trông như sau:

```
Aug 28 14:32:07.221  ERROR  POST  /bao-mat  500  1284ms
PrismaClientKnownRequestError: Unique constraint failed on the fields: (`publicId`)
    at ai.handleRequestError (/var/task/.../runtime/library.js:121:6789)
```

Đọc nó theo bốn phần. Thời điểm cho bạn biết chuyện xảy ra lúc nào — đối chiếu với lúc người kia báo. Method và đường dẫn cho bạn biết họ đang làm gì: `POST /bao-mat` là đang gửi form báo mất đồ. Mã `500` nghĩa là lỗi từ phía máy chủ, không phải lỗi người dùng. Và dòng cuối là **nguyên nhân thật**: một ràng buộc unique bị vi phạm ở cột `publicId`, tức là hệ thống đang cố tạo hai tin cùng mã.

> **TỪ HỆ THỐNG THẬT.** `publicId` được sinh trong `app/src/lib/ids.ts` và có dạng `L001`, `F042` — chữ cái chỉ loại tin, ba chữ số tăng dần. Cách sinh đó có một điểm yếu đã biết: hai request gửi lên **cùng lúc** có thể cùng đọc ra số lớn nhất hiện tại rồi cùng cộng một. Với một trường vài trăm người thì xác suất rất thấp, nhưng nó không bằng không, và dòng log trên là hình dạng nó lộ ra. Ghi ra đây để khi bạn gặp nó lần đầu, bạn không mất một buổi tối tìm nguyên nhân.

Ba nhóm mã trạng thái đáng phân biệt, vì cách xử lý khác hẳn nhau:

- **4xx** — lỗi phía người dùng. `404` là đường dẫn không tồn tại, `403` là không đủ quyền, `429` là bị rate limit chặn. Những cái này **bình thường** và không cần sửa, trừ khi số lượng bất thường.
- **5xx** — lỗi phía bạn. Luôn phải xem. Mỗi cái là một người vừa không làm được việc họ định làm.
- **Timeout** — hàm chạy quá lâu và bị cắt. Trên gói miễn phí của Vercel giới hạn là 10 giây. Thường do một truy vấn database chậm hoặc một vòng lặp gọi database trong vòng lặp.

> **CHẾ ĐỘ HỎNG.** Log trống rỗng trong khi người dùng vẫn báo lỗi. Ba nguyên nhân, theo thứ tự khả năng. Một, lỗi xảy ra ở phía trình duyệt chứ không phải máy chủ — JavaScript lỗi trong Client Component không bao giờ tới log của Vercel; bạn phải hỏi người dùng mở DevTools tab `Console` và chụp màn hình. Hai, bạn đang xem log của môi trường khác — Vercel tách `Production` và `Preview`, và người dùng đang ở `Production`. Ba, khoảng thời gian lọc quá hẹp; gói miễn phí chỉ giữ log **một giờ**, nên chuyện xảy ra sáng nay thì chiều nay đã mất.

Điểm cuối đáng nhấn mạnh: **log trên gói miễn phí biến mất sau một giờ.** Điều đó có một hệ quả thực tế rất lớn — khi ai đó báo lỗi, việc đầu tiên bạn làm là *chụp màn hình log lại*, trước khi đi tìm nguyên nhân. Nhiều người mất cả buổi phân tích rồi quay lại tìm dòng log gốc thì nó đã bốc hơi.

---

## 47.3 Sao lưu: Neon giữ hộ bạn được bao lâu, và vì sao thế chưa đủ

Đây là mục quan trọng nhất chương. Mọi thứ khác trong hệ thống đều dựng lại được từ code trên GitHub. Dữ liệu thì không.

Neon có một cơ chế tên là **point-in-time restore**: nó cho phép quay database về trạng thái tại một thời điểm bất kỳ trong quá khứ gần. Trên gói miễn phí, "quá khứ gần" là **24 giờ**. Trên gói trả phí, thường là 7 ngày.

Nghe có vẻ đủ. Nó không đủ, vì hai lý do:

**Lý do thứ nhất — 24 giờ ngắn hơn bạn tưởng.** Một học sinh xoá nhầm mười tin vào chiều thứ Sáu. Bạn phát hiện ra sáng thứ Hai. Đã qua 60 giờ. Cửa sổ khôi phục đóng lại từ lâu.

**Lý do thứ hai — khôi phục theo thời điểm là tất-cả-hoặc-không-gì.** Quay database về lúc 14:00 hôm qua nghĩa là mọi thứ xảy ra sau 14:00 cũng biến mất — kể cả những tin đúng mà người khác đã đăng. Bạn cứu được mười tin và mất tám mươi tin khác.

Vì vậy cần bản sao của riêng bạn, và cần nó ở dạng file bạn cầm được.

> **GÕ GÌ, GÕ Ở ĐÂU.** Chạy trong thư mục `lostlink-school/` trên máy của bạn. Cần cài `pg_dump`, đi kèm PostgreSQL — nếu chưa có, cách nhanh nhất là dùng chính container Docker của dự án.
>
> ```bash
> # Lấy chuỗi kết nối production từ Neon, dán vào biến
> export DB_URL="postgresql://user:pass@ep-xxx.neon.tech/lostlink?sslmode=require"
>
> # Xuất toàn bộ database ra một file
> docker run --rm postgres:17-alpine pg_dump "$DB_URL" > backup-2026-08-28.sql
>
> # Kiểm file có nội dung thật, không phải file rỗng
> wc -l backup-2026-08-28.sql
> head -30 backup-2026-08-28.sql
> ```
>
> File `.sql` này là toàn bộ database ở dạng văn bản: các lệnh `CREATE TABLE` và `INSERT` để dựng lại y hệt.

Đặt tên file theo ngày, và giữ chúng ở **hai chỗ khác nhau** — ví dụ một thư mục trên máy và một thư mục trên Google Drive của bạn. Một bản sao lưu nằm cùng chỗ với thứ nó sao lưu thì không phải bản sao lưu.

> **ĐÁNH ĐỔI.** File `.sql` chứa **toàn bộ dữ liệu thật**: họ tên học sinh, email, số điện thoại, mọi tin đã đăng. Đây là dữ liệu cá nhân của trẻ vị thành niên. Đừng đẩy nó lên GitHub, đừng gửi qua chat nhóm, đừng để trong thư mục chia sẻ công khai. Nếu bạn cần đưa cho ai đó xem để nhờ giúp, hãy xuất riêng phần cấu trúc bằng `pg_dump --schema-only` — nó có đủ bảng và cột nhưng không có một dòng dữ liệu nào. Câu hỏi tự đặt trước mỗi lần chia sẻ: *nếu file này lọt ra ngoài, ai bị ảnh hưởng?*

Và đây là phần mà hầu hết mọi người bỏ qua:

> **DỪNG LẠI VÀ THỬ.** Một bản sao lưu chưa thử khôi phục thì chưa phải bản sao lưu — nó chỉ là một file bạn *hy vọng* dùng được. Thử ngay bây giờ, trên máy của bạn, không đụng gì tới production:
>
> ```bash
> # Dựng một database rỗng trong Docker local
> docker exec -it lostlink-db psql -U lostlink -c "CREATE DATABASE thu_khoi_phuc;"
>
> # Nạp file backup vào đó
> docker exec -i lostlink-db psql -U lostlink -d thu_khoi_phuc < backup-2026-08-28.sql
>
> # Đếm xem có đúng số tin không
> docker exec -it lostlink-db psql -U lostlink -d thu_khoi_phuc -c "SELECT count(*) FROM items;"
> ```
>
> Con số phải khớp với số tin trên production. Nếu không khớp, bạn vừa phát hiện ra bản sao lưu của mình hỏng — vào một ngày mà điều đó không gây hại gì. Đó chính là lý do bài tập này tồn tại.

Nhịp sao lưu hợp lý cho một hệ thống trường học: **mỗi tuần một lần** trong thời gian bình thường, và **thêm một lần ngay trước** mỗi lần chạy migration hoặc deploy có thay đổi lớn. Migration là thao tác duy nhất trong toàn bộ hệ thống có thể xoá dữ liệu không lấy lại được.

---

## 47.4 Khi có người báo lỗi: sáu bước

"Trang không vào được" không phải một báo cáo lỗi. Nó là một cảm xúc. Việc của bạn là biến nó thành thông tin.

**Bước 1 — Hỏi ba câu, và chỉ ba câu.** Nhắn lại đúng ba câu này, đừng hỏi thêm:

> 1. Thầy/bạn đang ở trang nào? Gửi giúp em cái địa chỉ trên thanh trình duyệt.
> 2. Thầy/bạn vừa bấm gì thì nó hỏng?
> 3. Màn hình hiện ra cái gì? Chụp giúp em một tấm ạ.

Ba câu đó cho bạn đường dẫn, hành động, và triệu chứng — đủ để tìm trong log. Hỏi nhiều hơn thì người ta ngại trả lời và bạn nhận được ít hơn.

**Bước 2 — Tự thử lại.** Mở đúng đường dẫn đó trong tab ẩn danh. Ba khả năng: bạn cũng hỏng (vấn đề thật, mọi người gặp), bạn không hỏng (vấn đề của riêng họ — cache, mạng, hoặc tài khoản), hoặc bạn hỏng khác kiểu (có thể có hai vấn đề).

**Bước 3 — Chụp log lại ngay.** Trước khi phân tích bất cứ điều gì. Log chỉ sống một giờ.

**Bước 4 — Phân loại.** Ba nhóm, và cách xử lý khác hẳn nhau:

| Nhóm | Dấu hiệu | Làm gì |
|---|---|---|
| Chặn | Không ai đăng tin được, không ai đăng nhập được | Sửa ngay, hoặc rollback ngay |
| Nặng | Một tính năng hỏng, có cách vòng qua | Sửa trong tuần, báo lại người dùng cách vòng qua |
| Nhẹ | Hiển thị sai, chữ lệch, thiếu một dòng | Ghi vào danh sách, sửa cùng lần tới |

**Bước 5 — Với nhóm Chặn: rollback trước, tìm nguyên nhân sau.** Đây là bản năng khó rèn nhất. Bạn muốn sửa, vì bạn nghĩ mình biết lỗi ở đâu và chỉ mất mười phút. Nhưng mười phút đó là mười phút cả trường không dùng được, và bốn lần trong năm bạn sẽ sai và mất bốn mươi phút. Chương 46 mục 11 đã chỉ cách quay về bản trước trong ba mươi giây; dùng nó. Hệ thống trở lại bình thường, rồi bạn tìm nguyên nhân trong yên tĩnh.

**Bước 6 — Nhắn lại cho người báo.** Kể cả khi chưa sửa xong. Một câu *"Em thấy rồi ạ, do lỗi khi lưu ảnh. Em sửa trong tối nay, thầy tạm đăng tin không kèm ảnh giúp em."* giữ được lòng tin. Im lặng thì lần sau họ không báo nữa, họ chỉ ngừng dùng.

> **DỪNG LẠI VÀ THỬ.** Tạo một lỗi giả để tập quy trình. Trong `src/app/(app)/bang-vang/page.tsx`, thêm dòng `throw new Error('Lỗi thử nghiệm')` ở đầu component. Deploy lên môi trường **Preview**, không phải Production. Rồi đi qua đủ sáu bước như thể có người vừa báo: mở trang, tìm dòng log tương ứng, phân loại, rollback. Toàn bộ nên mất dưới mười phút. Làm một lần lúc bình yên thì lần thật bạn không phải nghĩ.

---

## 47.5 Nhật ký hệ thống: bạn của người vận hành

Log của Vercel cho biết **máy** làm gì. Nhật ký hệ thống — bảng `audit_logs` — cho biết **người** làm gì.

Hai thứ này trả lời hai loại câu hỏi khác nhau, và bạn sẽ cần cả hai:

| Câu hỏi | Nhìn vào đâu |
|---|---|
| Vì sao trang báo lỗi 500? | Log Vercel |
| Ai đã duyệt yêu cầu nhận cái máy tính đó? | `/admin/audit` |
| Vì sao trang chậm lúc 14:00? | Log Vercel |
| Vì sao tin F042 bị xoá? | `/admin/audit` |
| Ai khoá tài khoản của bạn Minh? | `/admin/audit` |

Trang `/admin/audit` trong hệ thống hiển thị bảng đó: ai, làm gì, lên đối tượng nào, lúc nào, từ địa chỉ IP nào. Nó tồn tại chính xác cho một tình huống — khi có tranh chấp giữa người với người, và bạn cần một bản ghi khách quan.

Tình huống đó sẽ xảy ra. Ví dụ có thật của loại này: một học sinh khẳng định mình đã nộp yêu cầu nhận đồ và bị từ chối oan; giám thị khẳng định chưa từng thấy yêu cầu nào. Không có nhật ký thì đây là lời khai chọi lời khai, giữa một học sinh và một giáo viên, và bạn — người viết phần mềm — bị kéo vào giữa. Có nhật ký thì đây là một dòng dữ liệu.

> **ĐÁNH ĐỔI.** `audit_logs` ghi cả địa chỉ IP, và hiện **không có thời hạn xoá**. Bảng này lớn dần mãi mãi. Hai hệ quả. Về dung lượng: ở quy mô một trường thì nó không đáng kể trong nhiều năm, nên đây không phải vấn đề kỹ thuật. Về quyền riêng tư thì nó là vấn đề — bạn đang giữ vô thời hạn dấu vết hoạt động của trẻ vị thành niên. Một chính sách hợp lý là xoá bản ghi cũ hơn một năm học, và mục 47.8 có lệnh làm việc đó. Nếu trường bạn có quy định riêng về dữ liệu học sinh, quy định đó thắng.

---

## 47.6 Một giới hạn thật cần biết: rate limit chỉ nhớ trong một máy

Hệ thống có cơ chế chặn spam: mỗi IP chỉ được đăng 10 tin một giờ, thử đăng nhập 8 lần trong 15 phút, tải lên 30 ảnh một giờ. Cấu hình nằm ở `app/src/config/site.ts`:

```ts
// src/config/site.ts
rateLimit: {
  createItem: { limit: 10, windowMs: 60 * 60 * 1000 },
  createClaim: { limit: 15, windowMs: 60 * 60 * 1000 },
  search: { limit: 120, windowMs: 60 * 1000 },
  auth: { limit: 8, windowMs: 15 * 60 * 1000 },
  upload: { limit: 30, windowMs: 60 * 60 * 1000 },
},
```

Bộ đếm này nằm **trong bộ nhớ của tiến trình đang chạy**. Trên máy của bạn lúc phát triển thì chỉ có một tiến trình, nên nó chính xác tuyệt đối. Trên Vercel thì không: Vercel có thể chạy nhiều bản sao của ứng dụng cùng lúc, mỗi bản sao có bộ đếm riêng, và chúng không nói chuyện với nhau.

Hệ quả cụ thể: nếu Vercel đang chạy ba bản sao, một người kiên nhẫn có thể đăng tới 30 tin một giờ thay vì 10, vì mỗi lần request của họ rơi vào một bản sao khác nhau. Thêm nữa, bộ đếm reset về không mỗi lần Vercel khởi động lại một bản sao — chuyện xảy ra sau mỗi lần deploy và sau những khoảng không có ai truy cập.

> **TỪ HỆ THỐNG THẬT.** Điều này được ghi thẳng trong comment đầu file `app/src/lib/rate-limit.ts`, không giấu đi. Đó là cách viết code trung thực: một giới hạn được ghi ra thì người đọc sau biết ranh giới; một giới hạn giấu đi thì nó thành cái bẫy. Với LostLink ở quy mô một trường, giới hạn này chấp nhận được — mục tiêu là chặn bấm nhầm liên tục và spam vô ý, không phải chặn một người quyết tâm phá hoại. Nếu một ngày cần chặn thật, cách làm là chuyển bộ đếm sang Redis (Vercel KV hoặc Upstash), nơi mọi bản sao dùng chung một bộ nhớ. Chi phí: thêm một dịch vụ phải trông, và thêm một điểm có thể hỏng.

Cùng file đó có một cờ cần biết khi vận hành:

```ts
// src/lib/rate-limit.ts
function isDisabled() {
  return process.env.NODE_ENV !== 'production' && process.env.DISABLE_RATE_LIMIT === '1'
}
```

Cờ `DISABLE_RATE_LIMIT` tắt hoàn toàn rate limit — bộ test end-to-end cần nó, vì 28 test chạy liên tiếp sẽ đụng trần ngay. Chỗ đáng học là vế `process.env.NODE_ENV !== 'production'`: kể cả khi ai đó vô tình đặt biến này trên Vercel, nó **vẫn không có tác dụng** ở production. Một công tắc nguy hiểm thì phải tự nó từ chối bật ở nơi nguy hiểm, chứ không dựa vào việc không ai bật nhầm.

---

## 47.7 Ba việc định kỳ

Vận hành tốt là những việc nhỏ làm đều, chứ không phải những buổi cứu hoả anh hùng. Ba nhịp:

### Hằng tuần — mười phút, sáng thứ Hai

Mở bốn tab và nhìn. Không sửa gì, chỉ nhìn.

1. **Vercel → Logs**, lọc `Error`, khoảng thời gian 7 ngày. Có lỗi nào lặp lại nhiều lần không? Lỗi lặp lại quan trọng hơn lỗi nghiêm trọng-nhưng-một-lần.
2. **Vercel → Usage.** Đã dùng bao nhiêu phần trăm hạn mức tháng này? Nếu ngày mùng 10 mà đã dùng 60%, tháng này sẽ vượt.
3. **Neon → Monitoring.** Dung lượng database tăng bao nhiêu trong tuần? Ghi con số lại. Bạn cần một đường xu hướng, và đường xu hướng chỉ có được nếu bạn ghi đều.
4. **`/admin` của chính hệ thống.** Có yêu cầu nhận đồ nào treo quá ba ngày không? Đó không phải lỗi kỹ thuật, nhưng nó là dấu hiệu quy trình ở trường đang tắc — và mục 48 sẽ nói vì sao đó cũng là việc của bạn.

Ghi kết quả vào một file `van-hanh.md` trong repository, mỗi tuần một dòng. Sau ba tháng bạn có một bảng cho thấy hệ thống đang khoẻ lên hay yếu đi — thứ không cảm nhận được nếu chỉ nhìn từng tuần một.

### Hằng tháng — một giờ

**Sao lưu và thử khôi phục.** Đúng quy trình mục 47.3, kể cả phần thử khôi phục.

**Kiểm lỗ hổng thư viện:**

```bash
# chạy trong thư mục lostlink-school/app/
npm audit
```

Lệnh này đối chiếu mọi thư viện bạn dùng với một cơ sở dữ liệu lỗ hổng công khai. Đọc kết quả theo mức: `critical` và `high` thì xử lý trong tuần; `moderate` và `low` thì gom lại làm cùng lần nâng sau. Đừng chạy `npm audit fix --force` — cờ `--force` cho phép nó nâng version lớn, và nó sẽ làm gãy thứ mà bạn chưa kịp thử.

**Nâng thư viện, theo quy trình an toàn:**

```bash
# 1. Xem có gì mới
npm outdated

# 2. Tạo nhánh riêng — không bao giờ nâng thẳng trên main
git switch -c nang-thu-vien-2026-09

# 3. Nâng bản vá và bản nhỏ, không nâng bản lớn
npm update

# 4. Ba cửa kiểm, phải qua cả ba
npm run typecheck
npm run test
npm run e2e

# 5. Đẩy lên, xem bản preview, rồi mới merge
git push -u origin nang-thu-vien-2026-09
```

Bước 5 là bước hay bị bỏ. Vercel tự dựng một bản preview cho mỗi nhánh (Chương 46 mục 10) — mở nó ra, bấm thử vài luồng chính bằng tay. Test tự động bắt được rất nhiều nhưng không bắt được "cái nút này giờ nằm chồng lên chữ".

> **CHẾ ĐỘ HỎNG.** Nâng version lớn của một thư viện lõi — Next.js từ 16 lên 17, Prisma từ 7 lên 8, React từ 19 lên 20 — hầu như luôn làm gãy thứ gì đó, và thường không phải chỗ bạn đoán. Ba quy tắc: chỉ nâng một thư viện lớn mỗi lần; đọc trang "breaking changes" của bản đó **trước** khi gõ lệnh; và đừng bao giờ làm việc này vào tuần có sự kiện lớn ở trường. Nếu không có lý do cụ thể để nâng — một lỗ hổng bảo mật, một tính năng bạn cần — thì đừng nâng. "Cho nó mới" không phải lý do.

### Mỗi học kỳ — nửa ngày

**Dọn dữ liệu cũ.** Ba việc, và cả ba hiện đều phải làm bằng tay vì hệ thống chưa có cron job:

```sql
-- Chạy trong Neon SQL Editor. ĐỌC KỸ TRƯỚC KHI CHẠY.

-- 1. Tin quá hạn: cột expiresAt đặt 90 ngày kể từ lúc đăng (rules.itemTtlDays),
--    nhưng chưa có job nào quét. Chuyển sang ARCHIVED thay vì xoá.
UPDATE items SET status = 'ARCHIVED'
WHERE "expiresAt" < now() AND status IN ('ACTIVE', 'MATCHED');

-- 2. Gợi ý ghép nối cũ. Hàm expireStaleMatches() trong engine.ts làm đúng
--    việc này nhưng chưa có nơi gọi.
UPDATE match_candidates SET status = 'EXPIRED'
WHERE status = 'SUGGESTED' AND "createdAt" < now() - interval '45 days';

-- 3. Nhật ký cũ hơn một năm học.
DELETE FROM audit_logs WHERE "createdAt" < now() - interval '1 year';
```

> **GÕ GÌ, GÕ Ở ĐÂU.** Trước khi chạy bất kỳ lệnh nào ở trên: sao lưu (mục 47.3). Rồi đổi mỗi lệnh thành `SELECT count(*)` với **cùng mệnh đề `WHERE`** để xem nó sẽ chạm vào bao nhiêu dòng. Nếu con số làm bạn ngạc nhiên, dừng lại và tìm hiểu vì sao trước khi chạy lệnh thật. Một `UPDATE` không có `WHERE` đúng ý là cách nhanh nhất để hỏng cả bảng, và SQL không hỏi lại bạn lần nào.

**Xem lại tài khoản.** Học sinh lớp 12 ra trường, giáo viên chuyển công tác. Vào `/admin/users`, khoá tài khoản của những người không còn ở trường. Dùng nút khoá, đừng xoá — xoá một `User` sẽ kéo theo tin họ đã đăng, và lịch sử trả đồ của cả trường bị thủng lỗ chỗ.

**Đọc lại khảo sát.** Trang `/admin/survey` gom phản hồi từ `/khao-sat`. Đọc hết một lượt. Đây là nguồn ý tưởng tốt nhất cho học kỳ sau, và nó miễn phí.

---

## 47.8 Theo dõi chi phí trước khi hoá đơn tới

Chương 45 đã tính chi phí dự kiến. Vận hành là kiểm xem thực tế có khớp không.

Ba chỗ phải nhìn hằng tuần:

| Dịch vụ | Nhìn ở đâu | Ngưỡng đáng lo trên gói miễn phí |
|---|---|---|
| Vercel | `Usage` trong dashboard | Bandwidth qua 70% của 100 GB |
| Neon | `Monitoring` → `Storage` | Qua 0,4 GB trong 0,5 GB |
| Vercel Blob | `Storage` → chọn store | Qua 700 MB trong 1 GB |

Với LostLink, thứ tăng nhanh nhất gần như luôn là **ảnh**. Mỗi tin có tới 5 ảnh, mỗi ảnh sau khi `sharp` nén lại khoảng 150–300 KB. Một trường đăng 40 tin một tuần với trung bình 2 ảnh mỗi tin là khoảng 20 MB một tuần, tức gần 1 GB một năm. Vừa đúng bằng hạn mức miễn phí.

Ba cách xử lý khi tới ngưỡng, theo thứ tự nên thử:

1. **Xoá ảnh của tin đã đóng.** Tin ở trạng thái `RETURNED` quá 60 ngày thì ảnh không còn tác dụng gì. Đây là cách rẻ nhất và không mất gì.
2. **Giảm cạnh dài tối đa khi nén.** Trong `services/upload.ts`, con số hiện tại là 1600px. Hạ xuống 1200px tiết kiệm khoảng 40% dung lượng, và với ảnh chụp một cái bình nước thì mắt gần như không phân biệt được.
3. **Trả tiền.** Gói Blob trả phí rất rẻ so với thời gian bạn bỏ ra để tránh nó.

> **ĐÁNH ĐỔI.** Có một cám dỗ là tối ưu dung lượng ngay từ đầu — nén mạnh tay, giới hạn 2 ảnh mỗi tin, xoá tự động sau 30 ngày. Đừng. Ảnh là thứ làm cho việc nhận ra đồ của mình trở nên dễ dàng, và đó là toàn bộ lý do hệ thống này tồn tại. Tiết kiệm vài trăm nghìn đồng một năm bằng cách làm ảnh mờ đi là đổi sai thứ. Chỉ tối ưu khi bạn đã chạm ngưỡng thật, và tối ưu theo thứ tự trên.

---

## 47.9 Khi hệ thống thật sự sập

Hiếm, nhưng sẽ có. Quy trình khẩn cấp, năm bước, theo đúng thứ tự:

**1. Báo cho người dùng trước khi sửa.** Nghe ngược đời, nhưng nó là bước quan trọng nhất. Nhắn vào nhóm của trường: *"Hệ thống đang lỗi, em đang xử lý, sẽ báo lại trong 30 phút."* Một câu đó biến ba trăm người đang bực bội thành ba trăm người đang chờ. Không có nó, bạn vừa phải sửa vừa phải trả lời ba mươi tin nhắn.

**2. Rollback.** Vercel → `Deployments` → tìm bản chạy tốt gần nhất → `Promote to Production`. Ba mươi giây. Nếu hệ thống chạy lại được, bạn vừa mua cho mình toàn bộ thời gian cần thiết.

**3. Nếu rollback không cứu được, kiểm database.** Vào Neon, thử chạy `SELECT 1;` trong SQL Editor. Không chạy được nghĩa là vấn đề ở database, không phải ở code — và trong trường hợp đó rollback không bao giờ cứu được, đừng thử lần hai.

**4. Kiểm hạn mức.** Vào `Usage` của cả Vercel và Neon. Vượt hạn mức miễn phí là một trong những nguyên nhân sập hay gặp nhất, và nó có một dấu hiệu đặc trưng: mọi thứ đang chạy tốt rồi dừng đột ngột, không có deploy nào ở giữa.

**5. Khi đã ổn định, viết lại.** Một file ngắn trong `docs/su-co/2026-08-28.md`: chuyện gì xảy ra, phát hiện lúc nào, nguyên nhân là gì, đã sửa thế nào, và **làm gì để nó không xảy ra lần nữa**. Mục cuối là mục duy nhất thật sự quan trọng, và nó là thứ phân biệt người vận hành với người chữa cháy.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bệnh viện nào cũng có quy trình họp lại sau một ca mổ có biến chứng. Họ không họp để tìm người có lỗi — họ họp để tìm chỗ nào trong quy trình cho phép sai sót lọt qua. Ngành phần mềm mượn đúng ý đó và gọi là *postmortem*. Nguyên tắc quan trọng nhất là **không đổ lỗi cho người**: nếu kết luận là "bạn A bất cẩn" thì lần sau bạn A sẽ giấu lỗi thay vì báo. Kết luận đúng luôn có dạng "hệ thống cho phép chuyện này xảy ra mà không ai kịp phát hiện, và đây là cách bịt nó lại".

---

## 47.10 Bàn giao: viết gì cho người sau bạn

Bạn mười tám tuổi. Sang năm bạn vào đại học, có thể ở tỉnh khác. Hệ thống thì vẫn ở trường, và ai đó sẽ tiếp quản.

Đây là phần bị bỏ quên nhiều nhất trong các dự án học sinh, và cũng là phần quyết định dự án sống tiếp hay chết cùng khoá của bạn. Viết một file `docs/BAN-GIAO.md`, và viết nó **ngay bây giờ**, không phải tháng cuối — vì tháng cuối bạn sẽ bận và sẽ viết vội.

Sáu mục, không hơn:

**1. Tài khoản và mật khẩu.** Danh sách mọi dịch vụ: Vercel, Neon, GitHub, tên miền, email gửi thông báo. **Không viết mật khẩu vào file này.** Ghi tên dịch vụ, email đăng nhập, và ai đang giữ mật khẩu. Mật khẩu chuyển giao trực tiếp, hoặc qua một trình quản lý mật khẩu.

**2. Ba việc phải làm mỗi tuần.** Chép mục 47.7 vào, rút gọn thành danh sách gạch đầu dòng.

**3. Ba sự cố đã từng xảy ra và cách xử lý.** Cụ thể. Triệu chứng, nguyên nhân, cách sửa. Đây là phần giá trị nhất của cả file, vì nó là thứ duy nhất người sau bạn không thể tự suy ra từ code.

**4. Những chỗ đã biết là yếu.** Trung thực. Rate limit chỉ nhớ trong một máy. Chưa có cron job nên phải dọn dữ liệu bằng tay. `notifiedAt` chưa được ghi. `evidenceUrls` luôn rỗng vì luồng upload ảnh chứng minh chưa làm. Người sau bạn sẽ phát hiện ra những chỗ này bằng cách vấp phải chúng; viết ra trước là món quà.

**5. Ai liên hệ khi cần gì.** Thầy phụ trách, người quản trị mạng của trường, và cả số của bạn — kèm câu bạn thật sự sẵn sàng nói: *"nhắn được tới hết năm 2027, thường trả lời trong hai ngày"*.

**6. Đọc gì trước.** Trỏ tới `docs/` và tới cuốn sách này. Chương nào cho ai: người tiếp quản vận hành đọc chương 46, 47, 48; người sửa code đọc từ chương 17.

> **DỪNG LẠI VÀ THỬ.** Viết `docs/BAN-GIAO.md` ngay hôm nay theo sáu mục trên, dù bạn còn nguyên một năm nữa ở trường. Rồi làm bài kiểm này: đưa file cho một bạn **chưa từng đụng vào dự án**, và nhờ bạn ấy làm đúng một việc — chạy sao lưu database. Nếu bạn ấy làm được mà không hỏi bạn câu nào, file đạt. Nếu phải hỏi ba câu, sửa file ở ba chỗ đó. Đây là cách duy nhất kiểm được một tài liệu bàn giao, và nó chỉ mất mười lăm phút.

---

## 47.11 Tự kiểm tra

1. Ba câu hỏi phải trả lời khi có người báo lỗi là gì? Vì sao đúng thứ tự đó?
2. Log trên gói miễn phí của Vercel giữ được bao lâu? Hệ quả thực tế của con số đó với quy trình xử lý sự cố là gì?
3. Lỗi `404` và lỗi `500` khác nhau ở chỗ nào? Cái nào luôn phải xem?
4. Neon giữ hộ bạn bao nhiêu giờ dữ liệu trên gói miễn phí? Nêu **hai** lý do vì sao thế chưa đủ.
5. Vì sao một bản sao lưu chưa thử khôi phục thì chưa phải bản sao lưu?
6. Vì sao rate limit của hệ thống này không chính xác trên Vercel? Cần gì để nó chính xác?
7. Vì sao cờ `DISABLE_RATE_LIMIT` có thêm điều kiện `NODE_ENV !== 'production'`?
8. Với sự cố nhóm "Chặn", vì sao rollback trước rồi mới tìm nguyên nhân?
9. Nêu ba việc phải làm bằng tay mỗi học kỳ vì hệ thống chưa có cron job.
10. Vì sao nên khoá tài khoản học sinh đã ra trường thay vì xoá?

Bài tập:

**Bài 1.** Tạo bản sao lưu đầu tiên theo mục 47.3, và khôi phục nó vào một database local. So số dòng của bảng `items` giữa hai bên.

**Bài 2.** Tạo file `van-hanh.md` và ghi dòng đầu tiên của tuần này: bốn con số ở mục 47.7.

**Bài 3.** Deploy một lỗi cố ý lên môi trường Preview và đi qua đủ sáu bước ở mục 47.4. Bấm giờ.

**Bài 4.** Viết `docs/BAN-GIAO.md` và làm bài kiểm ở cuối mục 47.10.

**Bài 5.** Chạy `npm outdated` và `npm audit`. Với mỗi mục `high` hoặc `critical`, tra xem thư viện đó dùng ở đâu trong dự án và quyết định: nâng ngay, hay chờ.

---

## 47.12 Prompt cho chương này

### Prompt 1 — Chẩn đoán một sự cố production từ log

```text
# ROLE
Bạn là người chẩn đoán sự cố. Bạn đọc dữ liệu tôi đưa, xếp giả thuyết theo mức
khả năng, và nói rõ cần gì để loại từng giả thuyết. Bạn không đoán bừa và không
sửa code.

# CONTEXT
Hệ thống Next.js 16 App Router chạy trên Vercel, database PostgreSQL trên Neon
qua Prisma 7 với driver adapter. Xác thực bằng Auth.js v5, JWT. Ảnh lưu trên
Vercel Blob. Không có Redis, không có hàng đợi, không có cron job.
Rate limit là bộ đếm trong bộ nhớ tiến trình, nên không chính xác khi Vercel
chạy nhiều bản sao.

Người dùng báo: [chép nguyên văn lời họ nói, đừng diễn giải lại]
Thời điểm họ gặp: [giờ, phút]
Tôi thử lại thì: [tôi cũng gặp / tôi không gặp / tôi gặp lỗi khác]

Log Vercel trong khoảng đó:
<<<
[dán các dòng log, gồm cả dòng bình thường trước và sau dòng lỗi]
>>>

Lần deploy gần nhất trước sự cố: [ngày giờ] — nội dung: [một câu]

# GOAL
Biết nguyên nhân khả năng cao nhất, và biết việc tiếp theo phải làm để xác nhận
hoặc loại nó.

# CONSTRAINTS
- Không đề xuất sửa code cho tới khi nguyên nhân đã được xác nhận.
- Không đề xuất thêm dịch vụ mới (Redis, Sentry, hàng đợi) như cách khắc phục
  sự cố đang xảy ra. Nếu chúng giúp phòng ngừa lần sau, để riêng ở mục cuối.
- Nếu log tôi dán chưa đủ để kết luận, nói rõ cần thêm dữ liệu gì và lấy ở đâu.
  Đừng lấp chỗ trống bằng suy đoán.
- Mọi giả thuyết phải giải thích được **toàn bộ** triệu chứng, không chỉ một
  phần. Nếu một giả thuyết chỉ giải thích được một phần, ghi rõ phần nào còn thừa.

# RULES
1. Bắt đầu bằng một câu: triệu chứng là gì, nói bằng lời của kỹ thuật.
2. Rồi liệt kê tối đa bốn giả thuyết, xếp theo khả năng giảm dần. Mỗi giả
   thuyết có: nó là gì, nó giải thích triệu chứng ra sao, và một phép thử để
   loại nó.
3. Phép thử phải làm được trong dưới năm phút và không được thay đổi gì trên
   production.
4. Nói rõ có nên rollback ngay không, và vì sao có hoặc vì sao không.
5. Kết thúc bằng mục "Phòng lần sau", tách hẳn khỏi phần xử lý sự cố.

# OUTPUT
Một câu triệu chứng. Rồi bốn giả thuyết đánh số, mỗi cái ba dòng. Rồi một câu
về rollback. Rồi mục "Cần thêm dữ liệu" (kể cả khi rỗng). Rồi mục "Phòng lần sau".

# EVALUATION
- [ ] Mỗi giả thuyết có một phép thử cụ thể, làm được dưới năm phút
- [ ] Không phép thử nào thay đổi dữ liệu hay cấu hình production
- [ ] Câu trả lời về rollback là có hoặc không, không lấp lửng
- [ ] Mọi suy đoán vượt quá dữ liệu tôi dán đều được gọi tên là suy đoán
- [ ] Đề xuất thêm dịch vụ, nếu có, chỉ nằm ở mục "Phòng lần sau"
```

**Vì sao prompt này viết như vậy.** Ràng buộc mạnh nhất ở đây là "mọi giả thuyết phải giải thích được toàn bộ triệu chứng". Khi chẩn đoán, cả người lẫn mô hình đều có xu hướng dừng ở giả thuyết đầu tiên nghe hợp lý — và một giả thuyết giải thích được 80% triệu chứng thì rất thuyết phục, nhưng 20% còn lại thường chính là nguyên nhân thật. Bắt nêu rõ "phần nào còn thừa" buộc phải đối chiếu ngược lại toàn bộ dữ liệu.

Câu chặn "không đề xuất thêm dịch vụ mới như cách khắc phục sự cố đang xảy ra" chống một phản xạ rất phổ biến: bạn hỏi vì sao trang lỗi, và nhận về lời khuyên cài Sentry để lần sau dễ theo dõi hơn. Lời khuyên đó không sai, nhưng nó không giúp gì cho ba trăm người đang không dùng được hệ thống **lúc này**. Tách nó xuống mục "Phòng lần sau" giữ được giá trị của nó mà không làm loãng phần cần làm ngay.

Quy tắc số 3 — phép thử phải dưới năm phút và không đổi gì trên production — phản ánh một nguyên tắc vận hành: trong lúc sự cố, mỗi thay đổi bạn làm là một biến số mới, và ba thay đổi cùng lúc thì bạn không còn biết cái nào có tác dụng. Chẩn đoán phải là **đọc**, không phải **sửa**.

### Prompt 2 — Viết quy trình sao lưu và khôi phục cho một dự án cụ thể

```text
# ROLE
Bạn là người viết quy trình vận hành. Bạn viết cho một người mười tám tuổi làm
theo lúc đang hoảng, không viết cho một chuyên gia đọc lúc rảnh.

# CONTEXT
Dự án Next.js 16 + Prisma 7 + PostgreSQL 17 trên Neon (gói miễn phí, point-in-time
restore 24 giờ). Người vận hành là học sinh lớp 12, dùng Windows 11, có Docker
Desktop, chưa từng dùng pg_dump. Database chứa dữ liệu cá nhân của học sinh dưới
18 tuổi: họ tên, email, số điện thoại.
Máy phát triển có sẵn container Docker tên `lostlink-db` chạy `postgres:17-alpine`,
user `lostlink`, database `lostlink`, cổng 5433.

# GOAL
Có một quy trình sao lưu và khôi phục mà người này làm được một mình, lần đầu,
không cần tra thêm ở đâu, và không có bước nào có thể vô tình phá dữ liệu thật.

# CONSTRAINTS
- Mọi lệnh phải chạy được trên Windows 11. Nếu một lệnh cần Git Bash thay vì
  PowerShell, nói rõ mở cái nào.
- Không đề xuất cài thêm phần mềm ngoài thứ đã có (Docker Desktop, Git).
- Không có lệnh nào trong phần sao lưu được phép ghi vào database production.
- Phần khôi phục phải khôi phục vào một database **thử nghiệm** trước, không bao
  giờ trực tiếp vào production ở bước đầu.
- Không dùng từ chuyên môn mà không giải thích ngay lần đầu xuất hiện.

# RULES
1. Chia làm ba phần: sao lưu, kiểm bản sao lưu có dùng được, khôi phục.
2. Mỗi bước một lệnh, kèm một câu nói lệnh đó làm gì và một câu nói kết quả
   đúng trông ra sao.
3. Trước mỗi lệnh có thể phá dữ liệu, chèn một dòng cảnh báo và một lệnh kiểm
   chạy trước.
4. Nêu rõ file sao lưu chứa dữ liệu cá nhân, và ba chỗ tuyệt đối không được để nó.
5. Cuối cùng, một bảng "lịch sao lưu": làm gì, bao lâu một lần, mất bao lâu.

# OUTPUT
Ba phần có tiêu đề. Lệnh trong code block riêng, mỗi lệnh kèm comment. Rồi mục
"Dữ liệu cá nhân". Rồi bảng lịch sao lưu. Không lời mở đầu.

# EVALUATION
- [ ] Mọi lệnh chạy được trên Windows 11, và nói rõ chạy trong shell nào
- [ ] Phần khôi phục đi vào database thử nghiệm trước
- [ ] Mỗi lệnh nguy hiểm có một lệnh kiểm chạy trước nó
- [ ] Có một cách kiểm bản sao lưu bằng con số, không phải bằng cảm giác
- [ ] Mục dữ liệu cá nhân nêu đúng ba chỗ không được để file
```

**Vì sao prompt này viết như vậy.** Câu mở đầu ở `ROLE` — "viết cho một người mười tám tuổi làm theo lúc đang hoảng" — đổi hoàn toàn văn phong của kết quả. Không có nó, bạn nhận về một tài liệu đúng về kỹ thuật, viết cho người đã biết, với những câu kiểu "xuất dump rồi restore vào instance mới". Có nó, mỗi bước được viết ra thành lệnh gõ được. Đây là kỹ thuật dùng lại được ở mọi prompt viết tài liệu: **mô tả người đọc và hoàn cảnh họ đọc**, không chỉ chủ đề.

Ràng buộc "phần khôi phục phải vào database thử nghiệm trước" là ràng buộc an toàn quan trọng nhất. Quy trình khôi phục tự nhiên nhất là nạp thẳng file vào database thật — và nếu file hỏng, bạn vừa thay dữ liệu tốt bằng dữ liệu hỏng, ngay trong lúc đang xử lý sự cố. Bước trung gian tốn năm phút và loại bỏ hoàn toàn khả năng đó.

Tiêu chí "có một cách kiểm bản sao lưu bằng con số, không phải bằng cảm giác" tồn tại vì cách kiểm phổ biến nhất là mở file ra nhìn thấy có chữ. Một file `pg_dump` bị cắt giữa chừng vẫn mở ra thấy đầy chữ. Chỉ có đếm số dòng trong bảng và so với production mới là kiểm thật.

### Prompt 3 — Lập lịch vận hành cho một hệ thống nhỏ

```text
# ROLE
Bạn là người thiết kế quy trình vận hành. Bạn xếp việc theo nhịp và theo chi phí
thời gian thật, bạn không liệt kê mọi việc tốt có thể làm.

# CONTEXT
Hệ thống: Next.js 16 trên Vercel gói miễn phí, PostgreSQL trên Neon gói miễn phí,
ảnh trên Vercel Blob gói miễn phí. Khoảng 1.500 người dùng tiềm năng, thực tế
khoảng 200 người hoạt động mỗi tuần. Không có CI, không có cảnh báo tự động,
không có cron job. Log giữ một giờ.
Người vận hành: một học sinh lớp 12, có khoảng 30 phút mỗi tuần cho việc này,
và sẽ rời trường sau 9 tháng.
Những chỗ đã biết là yếu: rate limit chỉ nhớ trong một tiến trình; dữ liệu quá
hạn phải dọn bằng tay; nhật ký hệ thống không có thời hạn xoá.

# GOAL
Có một lịch vận hành mà người này thật sự làm được trong 30 phút mỗi tuần, và
một kế hoạch bàn giao trước khi họ rời trường.

# CONSTRAINTS
- Tổng thời gian việc hằng tuần không được quá 30 phút. Nếu một việc không vừa,
  đẩy nó sang nhịp tháng hoặc bỏ, và nói rõ đã bỏ gì.
- Không đề xuất công cụ trả phí. Không đề xuất dựng CI ở giai đoạn này.
- Mỗi việc phải có một dấu hiệu cụ thể để biết "bình thường" hay "cần xử lý",
  bằng con số hoặc bằng một thứ nhìn thấy được. Không viết "kiểm tra xem có ổn không".
- Không có việc nào yêu cầu nhớ thuộc lòng một quy trình dài.

# RULES
1. Chia làm ba nhịp: hằng tuần, hằng tháng, mỗi học kỳ.
2. Mỗi việc viết một dòng: làm gì, nhìn ở đâu, ngưỡng bình thường là bao nhiêu,
   quá ngưỡng thì làm gì.
3. Cộng thời gian từng nhịp và ghi tổng ra. Nếu vượt ngân sách, cắt và nói rõ.
4. Thêm một mục riêng cho bàn giao: bắt đầu từ tháng thứ mấy, gồm những gì.
5. Nêu rõ ba việc mà **không** làm cũng được, để người vận hành biết chỗ nào
   được phép bỏ khi bận.

# OUTPUT
Ba bảng theo ba nhịp, mỗi bảng bốn cột theo quy tắc 2. Rồi một dòng tổng thời
gian mỗi nhịp. Rồi mục "Bàn giao". Rồi mục "Ba việc bỏ được".

# EVALUATION
- [ ] Tổng thời gian hằng tuần ≤ 30 phút, có phép cộng ghi ra
- [ ] Mọi ngưỡng là con số hoặc thứ nhìn thấy được, không có "kiểm tra xem có ổn không"
- [ ] Không có công cụ trả phí nào trong danh sách
- [ ] Mục bàn giao nêu rõ bắt đầu từ tháng thứ mấy
- [ ] Mục "Ba việc bỏ được" có đúng ba việc, và giải thích vì sao bỏ được
```

**Vì sao prompt này viết như vậy.** Ngân sách thời gian ở `CONSTRAINTS` là phần làm nên giá trị của prompt này. Hỏi "nên vận hành hệ thống thế nào" mà không nêu ngân sách thì bạn nhận về một danh sách hai mươi việc, tất cả đều hợp lý, tổng cộng bốn tiếng một tuần — và bạn sẽ làm được đúng hai tuần rồi bỏ hẳn. Một lịch vận hành mà người ta bỏ giữa chừng còn tệ hơn không có lịch, vì nó tạo cảm giác đã có gì đó đang canh chừng trong khi không có. Nêu ngân sách buộc mô hình phải **ưu tiên**, và ưu tiên mới là thứ khó, không phải liệt kê.

Quy tắc số 5 — "ba việc không làm cũng được" — bất thường và đáng học. Danh sách việc phải làm nào cũng có ngày bạn không làm nổi: tuần thi, tuần ốm, tuần có chuyện nhà. Nếu mọi việc trong danh sách đều trông như bắt buộc, bạn sẽ bỏ ngẫu nhiên, và có thể bỏ đúng cái quan trọng nhất. Nói trước chỗ nào được phép bỏ nghĩa là bạn đã quyết định thứ tự ưu tiên **trước** lúc bận, thay vì quyết trong lúc bận.

Còn ràng buộc "mọi ngưỡng phải là con số, không viết kiểm tra xem có ổn không" nhắm vào chỗ hầu hết tài liệu vận hành thất bại. "Kiểm tra dung lượng database" là một việc vô nghĩa nếu bạn không biết bao nhiêu là nhiều. "Kiểm dung lượng; bình thường dưới 400 MB; quá thì chạy lệnh dọn ở mục 47.7" là một việc làm được.

---

## 47.13 Nếu bị kẹt

**"Trang lỗi nhưng log Vercel trống trơn."** Lỗi nằm ở phía trình duyệt, không phải máy chủ. Lỗi JavaScript trong Client Component không bao giờ tới log của Vercel. Nhờ người báo lỗi mở DevTools (`F12`), sang tab `Console`, chụp màn hình phần chữ đỏ. Nếu họ dùng điện thoại thì khó hơn — cách thực tế nhất là nhờ họ quay một đoạn video ngắn thao tác lại, rồi bạn tự làm lại y hệt trên máy mình.

**"Tôi rollback rồi mà vẫn lỗi."** Nghĩa là nguyên nhân không nằm trong code. Ba chỗ còn lại, theo thứ tự kiểm: database (chạy `SELECT 1;` trên Neon), hạn mức (tab `Usage` của cả hai dịch vụ), và biến môi trường (có ai vừa sửa gì trong `Settings` → `Environment Variables` không — Vercel có ghi lịch sử sửa ở đó).

**"`pg_dump` báo `version mismatch`."** Phiên bản `pg_dump` trên máy bạn cũ hơn PostgreSQL trên Neon. Cách chữa dùng đúng thứ đã có: chạy `pg_dump` **bên trong** một container Docker của cùng phiên bản, đúng như lệnh ở mục 47.3. Đừng cài PostgreSQL riêng lên Windows chỉ để có một công cụ.

**"File backup của tôi 0 byte."** `pg_dump` thất bại nhưng shell vẫn tạo file rỗng trước khi lệnh chạy — đó là cách chuyển hướng `>` hoạt động. Chạy lại **không** có phần `> file.sql` để nhìn thông báo lỗi thật. Nguyên nhân phổ biến nhất là chuỗi kết nối thiếu `?sslmode=require`, thứ mà Neon bắt buộc.

**"Database Neon của tôi ngủ và request đầu tiên mất năm giây."** Đó là hành vi đúng của gói miễn phí, không phải lỗi: Neon tự cho database ngủ sau vài phút không ai dùng, và đánh thức mất vài giây. Với một trường học thì nó chỉ ảnh hưởng người vào đầu tiên mỗi sáng. Nếu thật sự phiền, gói trả phí có tuỳ chọn không ngủ. Đừng chữa bằng cách viết một cái vòng lặp gọi vào database mỗi phút để giữ nó thức — bạn sẽ đốt hạn mức compute cho không cái gì.

**"Tôi không biết lỗi này có đáng sửa ngay không."** Hỏi đúng một câu: *có ai đang không làm được việc họ cần không?* Nếu có, và không có cách vòng qua, thì đó là nhóm Chặn — sửa ngay hoặc rollback ngay. Nếu có cách vòng qua, báo cho họ cách đó rồi sửa trong tuần. Nếu không ai bị ảnh hưởng ngoài cảm giác khó chịu, ghi vào danh sách. Đừng phân loại theo mức độ bạn khó chịu về sự tồn tại của lỗi.

**"Tôi sắp đi học đại học và chưa có ai tiếp quản."** Bắt đầu từ ba tháng trước khi đi, không phải ba tuần. Tìm hai người, không phải một — một người sẽ bận, sẽ đổi ý, hoặc sẽ không hợp. Cho họ làm cùng bạn các việc hằng tuần trong một tháng trước khi giao hẳn; đọc tài liệu bàn giao không thay được việc tự tay làm một lần. Và nếu thật sự không tìm được ai, hãy nói thẳng với thầy phụ trách sớm — một hệ thống được biết trước là sắp không có người trông thì trường còn kịp quyết định; một hệ thống hỏng vào tháng Mười khi không ai biết mật khẩu Vercel thì không.

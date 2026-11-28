# Chương 44 — Chạy thử toàn hệ thống trên máy mình

> **Sau chương này bạn làm được gì**
> - Dựng lại toàn bộ hệ thống từ số không bằng một lệnh, và biết `npm run setup` gộp những bước nào
> - Đóng đủ bốn vai — hai học sinh, một giám thị, một khách vãng lai — trong ba cửa sổ ẩn danh cùng lúc, và đi trọn vòng đời một món đồ từ lúc mất tới lúc về tay chủ
> - Đọc được bảng "thấy gì thì đúng, thấy gì thì sai" cho từng bước, để tự phán đoán thay vì đoán mò khi màn hình khác dự kiến
> - Kiểm cả hệ thống chỉ bằng bàn phím, không chạm chuột, và biết bốn dấu hiệu cho thấy một trang chưa dùng được bằng bàn phím
> - Mở hệ thống trên điện thoại thật qua mạng LAN, và xử lý được cái bẫy camera chỉ hoạt động dưới HTTPS
> - Kiểm dark mode và chế độ giảm chuyển động của hệ điều hành
>
> **Bạn cần có trước:** Chương 42 và 43 (bộ test đã chạy xanh), Docker Desktop đang chạy, một điện thoại có camera cùng mạng Wi-Fi với máy tính.  **Thời gian ước lượng:** 150 phút

Có một câu hỏi hợp lý ở đầu chương này: 140 test đơn vị và 28 test end-to-end đều xanh, vậy còn gì để kiểm bằng tay?

Còn rất nhiều, và chúng thuộc một loại khác hẳn. Bộ test trả lời câu hỏi "hệ thống có làm đúng thứ tôi đã mô tả không". Nó không trả lời được câu hỏi "thứ tôi mô tả có phải thứ người dùng cần không". Test e2e biết cách bấm qua năm bước của form báo mất đồ, nhưng nó không biết bước ba mất bốn giây để hiện bản đồ và trong bốn giây đó màn hình trống trơn khiến người dùng tưởng bị treo. Nó khẳng định nút "Tiếp tục" tồn tại và bấm được; nó không nhận ra rằng trên điện thoại, nút ấy nằm ngay dưới bàn phím ảo và người dùng phải cuộn xuống mới thấy.

Ngoài ra còn một lớp câu hỏi mà không bộ test nào chạm tới: hệ thống có dùng được bằng bàn phím không, có đọc được khi bật dark mode không, có làm chóng mặt người bật chế độ giảm chuyển động không, và camera quét QR có bật được trên điện thoại thật không. Bốn thứ ấy chỉ trả lời được bằng cách tự mình làm.

Chương này là một buổi thực hành chạy một mạch từ đầu tới cuối. Bạn sẽ dựng lại hệ thống từ trạng thái sạch, rồi đóng bốn vai lần lượt trong một kịch bản duy nhất: một cái bình giữ nhiệt bị bỏ quên ở căn tin, và hành trình của nó trở về đúng tay chủ. Đọc xong bạn sẽ biết hệ thống này thật sự hoạt động ra sao, ở mức mà đọc code không cho được.

## 44.1 Dựng lại từ số không

Bắt đầu bằng cách xoá hết và làm lại. Nghe phí thời gian, nhưng nó phục vụ hai mục đích. Thứ nhất, dữ liệu trong database dev của bạn lúc này đã lẫn hàng chục tin do bộ test e2e tạo ra, tên toàn dạng `Bình giữ nhiệt kiểm thử 481293`, và kiểm thử trên đống dữ liệu ấy sẽ rất khó nhìn. Thứ hai, đây là lần đầu bạn kiểm chứng rằng người khác cầm repository này về máy trống có dựng lại được không — câu hỏi sẽ trở nên rất quan trọng ở Chương 47, khi bạn bàn giao dự án cho khoá sau.

```bash
# chạy trong thư mục lostlink-school/
npm run db:reset
```

Lệnh này gọi hai việc, và định nghĩa của nó nằm ngay trong `package.json`:

```json
// lostlink-school/package.json — trích scripts
    "db:reset": "prisma migrate reset --force && npm run db:seed",
```

`prisma migrate reset --force` xoá toàn bộ database, chạy lại từng migration theo thứ tự, rồi `npm run db:seed` nạp lại dữ liệu mẫu. Cờ `--force` bỏ qua câu hỏi xác nhận — tiện khi bạn biết mình đang làm gì, và nguy hiểm nếu gõ nhầm ở terminal đang trỏ tới database thật. Đây là lệnh mà Chương 46 sẽ nhắc lại trong danh sách những thứ **không bao giờ** chạy trên production.

Nếu bạn muốn dựng từ trạng thái hoàn toàn trắng — máy chưa có gì, thư mục vừa `git clone` về — thì lệnh là:

```bash
# chạy trong thư mục lostlink-school/
cp .env.example .env      # 1. tạo file cấu hình
npm install               # 2. cài thư viện
npm run setup             # 3. dựng database, chạy migration, nạp dữ liệu mẫu
npm run dev               # 4. mở http://localhost:3000
```

`npm run setup` là một lệnh gộp, và đáng mở ra xem nó gồm những gì:

```json
// lostlink-school/package.json — trích scripts
    "setup": "npm install && npm run db:up && npm run db:generate && npm run db:migrate && npm run db:seed",
```

Năm việc, theo đúng thứ tự bắt buộc. `npm install` cài thư viện. `db:up` chạy `docker compose up -d`, bật một container Postgres 17 ở cổng 5433. `db:generate` sinh Prisma Client — bộ code TypeScript được tạo ra từ `schema.prisma`, và nếu thiếu bước này thì mọi lời gọi `db.item.findMany()` đều báo lỗi type. `db:migrate` áp các migration lên database vừa dựng. `db:seed` nạp dữ liệu mẫu.

Thứ tự không đảo được. Không có database thì migration chạy vào đâu; không có migration thì seed ghi vào table nào.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy hình dung bạn dọn vào một căn phòng trống để mở một thư viện nhỏ. `db:up` là dựng cái tủ. `db:migrate` là chia tủ thành các ngăn theo đúng bản vẽ — ngăn cho sách, ngăn cho phiếu mượn, ngăn cho thẻ độc giả. `db:seed` là xếp vào đó vài chục cuốn sách mẫu để bạn có thứ mà thử. Còn `db:reset` là dọn sạch tủ rồi làm lại cả ba bước từ đầu, dùng khi bạn muốn chắc chắn mình đang nhìn một cái tủ đúng như bản vẽ chứ không phải một cái tủ đã bị ai xê dịch.

Cổng 5433 chứ không phải 5432 là một chi tiết cố ý, và nó nằm trong `docker-compose.yml`:

```yaml
# lostlink-school/docker-compose.yml — trích phần ports
    ports:
      - "5433:5432"
```

Postgres bên trong container vẫn nghe ở cổng chuẩn 5432; máy của bạn thấy nó ở 5433. Lý do: rất nhiều máy đã có sẵn một Postgres cài trực tiếp đang chiếm cổng 5432, và hai thứ cùng đòi một cổng thì cái thứ hai không lên được. Dời sang 5433 xoá bỏ cả một lớp rắc rối mà người mới không có cách nào tự chẩn đoán.

Chạy xong `npm run db:seed`, terminal in ra danh sách tài khoản dùng thử. Đây là danh sách bạn sẽ dùng suốt chương:

| Email | Vai | Dùng để làm gì trong chương này |
|---|---|---|
| `duc@lostlink.school` | Học sinh | Học sinh A — người mất đồ |
| `hs02@lostlink.school` | Học sinh | Học sinh B — người nhặt được đồ |
| `giamthi@lostlink.school` | Giám thị | Người duyệt yêu cầu và bàn giao |
| `admin@lostlink.school` | Quản trị | Xem nhật ký thao tác ở cuối chương |

Mật khẩu chung cho cả bốn: `lostlink123`.

Giờ bật server:

```bash
# chạy trong thư mục lostlink-school/
npm run dev
```

Mở `http://localhost:3000`. Trang chủ hiện ra với một tiêu đề lớn và một dòng số liệu kiểu "Đang tìm 31 món đồ ngay lúc này" — con số ấy đọc thẳng từ database, nên nếu bạn thấy số 0 thì seed chưa chạy xong.

## 44.2 Ba tài khoản, ba cửa sổ, cùng một lúc

Kịch bản cần ba người đăng nhập đồng thời. Vấn đề: trình duyệt lưu session trong cookie, và cookie thì dùng chung cho cả trình duyệt. Đăng nhập tài khoản thứ hai sẽ đá tài khoản thứ nhất ra.

Cách xử lý đơn giản nhất là dùng ba ngữ cảnh trình duyệt tách biệt. Ba lựa chọn, xếp theo mức độ tiện:

**Cửa sổ ẩn danh.** Trên Chrome hoặc Edge, `Ctrl+Shift+N`. Mỗi cửa sổ ẩn danh có kho cookie riêng, tách khỏi cửa sổ thường. Nhược điểm: mở cửa sổ ẩn danh thứ hai thì nó **dùng chung** cookie với cửa sổ ẩn danh thứ nhất, nên cách này chỉ cho bạn hai ngữ cảnh chứ không phải ba.

**Ba trình duyệt khác nhau.** Chrome cho học sinh A, Edge cho học sinh B, Firefox cho giám thị. Chắc chắn tách biệt, không bao giờ nhầm.

**Profile của Chrome.** Bấm vào avatar góc trên bên phải, chọn "Thêm", tạo ba profile tên "HS A", "HS B", "Giam thi". Mỗi profile là một cửa sổ riêng với cookie riêng, và cửa sổ nào của profile nào thì nhìn avatar là biết.

> **CHẾ ĐỘ HỎNG.** `npm run setup` thất bại ở bước nào thì thông báo lỗi trông rất khác nhau, và nhận ra kiểu lỗi tiết kiệm cho bạn nửa tiếng. Nếu nó dừng ở `db:up` với `Cannot connect to the Docker daemon`: Docker Desktop chưa chạy — mở nó lên và chờ tới khi biểu tượng cá voi hết nhấp nháy. Nếu dừng ở `db:migrate` với `Can't reach database server at localhost:5433`: container đã bật nhưng Postgres bên trong chưa khởi động xong; chờ mười giây rồi chạy lại `npm run db:migrate` một mình. Nếu dừng ở `db:seed` với một lỗi type của Prisma: bước `db:generate` đã bị bỏ qua hoặc chạy trước khi migration kịp áp; chạy `npm run db:generate` rồi `npm run db:seed`. Còn nếu `db:up` báo `port is already allocated`: có một container Postgres khác đang giữ cổng 5433 — gõ `docker ps` để tìm và `docker stop <ten>` để tắt nó.

Cách thứ ba là cách nên dùng nếu bạn định làm việc này nhiều lần. Cách thứ nhất cộng thứ hai — một cửa sổ thường, một cửa sổ ẩn danh, một trình duyệt khác — đủ cho hôm nay.

> **GÕ GÌ, GÕ Ở ĐÂU.** Cả chương này cần **hai** cửa sổ terminal mở song song. Cửa sổ thứ nhất chạy `npm run dev` và để nguyên đó — nó in log của server, và bạn sẽ liếc sang xem mỗi khi có gì đó không như mong đợi. Cửa sổ thứ hai để gõ những lệnh lẻ như `npm run db:studio`. Cả hai đều đứng ở thư mục `lostlink-school/`. Trên Windows Terminal, `Ctrl+Shift+D` chia đôi cửa sổ hiện tại thay vì mở cửa sổ mới.

Trước khi bắt đầu, làm một việc nhỏ nhưng đáng: mở một tab thứ tư ở chế độ **chưa đăng nhập** và để nguyên đó. Nó là góc nhìn của khách vãng lai, và nó sẽ trả lời câu hỏi quan trọng nhất về quyền riêng tư — người ngoài thấy được gì.

## 44.3 Màn một — học sinh A báo mất đồ

Ở cửa sổ thứ nhất, vào `http://localhost:3000/dang-nhap`, đăng nhập bằng `duc@lostlink.school` / `lostlink123`.

Sau khi đăng nhập, header đổi: nút "Đăng nhập" biến mất, thay bằng một avatar tròn có chữ "TĐ" — chữ cái đầu và chữ cái cuối của "Trần Minh Đức", đúng như hàm `initials()` ở Chương 42 quy định. Nếu bạn thấy chữ khác, hoặc thấy một ô trống, đó là dấu hiệu đầu tiên đáng ghi lại.

Vào `/bao-mat`. Form hiện ra chia làm năm bước, có một thanh tiến trình ở đầu ghi "Bước 1 / 5", và một khối xem trước ở bên phải trên màn hình rộng.

**Bước 1 — món đồ gì.** Điền tên: `Bình giữ nhiệt Lock&Lock màu xanh`. Mô tả: `Bình giữ nhiệt màu xanh dương, nắp bật, thân có dán một sticker hình con mèo trắng. Em để quên ở bàn trong cùng của căn tin lúc ra chơi giữa buổi sáng.`

Vừa gõ, nhìn sang khối xem trước bên phải. Nó phải cập nhật theo từng chữ. Đây chính là hành vi mà test e2e ở Chương 43 kiểm bằng đoạn khoanh vùng vào `getByRole('complementary', { name: 'Xem trước tin' })` — giờ bạn thấy nó bằng mắt.

Bấm "Tiếp tục".

**Bước 2 — trông thế nào.** Chọn loại đồ `Bình nước`, màu `Xanh dương`, điền hãng `Lock&Lock`. Có ô upload ảnh; bỏ qua ở lần chạy này, ta sẽ quay lại nó ở màn hai.

**Bước 3 — ở đâu, lúc nào.** Đây là bước nặng nhất về giao diện: một bản đồ SVG của trường hiện ra với các khu vực bấm được, kèm danh sách vị trí ở bên cạnh. Chọn `Căn tin`. Đặt thời điểm về khoảng hai tiếng trước.

Bước này là chỗ đáng quan sát kỹ nhất trong cả form, vì nó là chỗ có nhiều thứ phải tải nhất. Đếm xem từ lúc bấm "Tiếp tục" ở bước hai tới lúc bản đồ hiện đầy đủ mất bao lâu. Nếu quá hai giây mà không có gì báo hiệu đang tải, đó là một vấn đề trải nghiệm thật — không phải lỗi, nhưng là thứ đáng ghi vào danh sách sửa.

**Bước 4 — liên hệ.** Ô "Họ và tên" phải đã được điền sẵn `Trần Minh Đức`, lấy từ tài khoản đang đăng nhập. Ô lớp cũng vậy. Đây là chi tiết nhỏ nhưng nó tiết kiệm cho mỗi học sinh hai lần gõ, và với vài trăm tin thì nó là vài trăm lần.

**Bước 5 — kiểm lại và gửi.** Toàn bộ thông tin hiện lại thành một bản tóm tắt. Đọc lại, rồi bấm "Gửi tin báo mất".

Trang chuyển sang địa chỉ dạng `/tin/L0xx?vua-dang=1`, hiện một băng chúc mừng và một toast ở góc màn hình. Mã tin bắt đầu bằng chữ `L` — viết tắt của `LOST`.

| Thấy gì thì đúng | Thấy gì thì sai, và nghĩa là gì |
|---|---|
| Thanh tiến trình đi từ "Bước 1 / 5" tới "Bước 5 / 5" | Bấm "Tiếp tục" mà số bước không đổi: form đang chặn vì thiếu dữ liệu bắt buộc. Cuộn lên tìm dòng chữ đỏ |
| Khối xem trước đổi theo từng chữ bạn gõ | Xem trước đứng yên: một `useState` không nối vào ô nhập, hoặc component xem trước không nhận props mới |
| URL sau khi gửi có dạng `/tin/L001?vua-dang=1` | Ở lại trang form và hiện lỗi: đọc log ở terminal chạy `npm run dev`, lỗi thật nằm ở đó |
| Tên và lớp điền sẵn ở bước 4 | Ô trống: session chưa nạp xong hồ sơ, hoặc tài khoản chưa hoàn tất onboarding |
| Avatar góc phải hiện "TĐ" | Hiện "T" hoặc trống: hàm `initials()` bị chép lại ở đâu đó — đúng lỗi mà Chương 42 kể |

## 44.4 Màn hai — học sinh B báo nhặt được, và hệ thống ghép nối

Chuyển sang cửa sổ thứ hai. Đăng nhập bằng `hs02@lostlink.school` / `lostlink123`.

Vào `/bao-nhat`. Form gần giống form báo mất, khác ở hai chỗ: chữ trên các ô đổi thành "Bạn nhặt được món gì?", và bước bốn có thêm một khối "Món đồ đang ở đâu?".

**Bước 1.** Tên: `Bình giữ nhiệt xanh dương có sticker con mèo`. Mô tả: `Nhặt được một bình giữ nhiệt màu xanh trên bàn trong cùng của căn tin sau giờ ra chơi. Trên thân bình có dán sticker hình con mèo trắng. Nắp còn nguyên.`

Chú ý cách viết này. Học sinh A viết "bình giữ nhiệt", học sinh B cũng viết "bình giữ nhiệt" — hai người dùng cùng một từ. Ở màn ba ta sẽ thử lại với hai từ khác nhau để thấy bộ xử lý tiếng Việt làm gì.

**Bước 2.** Loại `Bình nước`, màu `Xanh dương`. Ở đây hãy thử upload một ảnh: chụp bất kỳ thứ gì bằng điện thoại, gửi vào máy, rồi chọn nó. Ảnh được nén và đổi sang định dạng WebP ở server; sau khi tải xong bạn thấy một thumbnail nhỏ.

**Bước 3.** Chọn `Căn tin`, thời điểm khoảng một tiếng trước.

**Bước 4.** Ở khối "Món đồ đang ở đâu?", chọn `Đã nộp văn phòng`. Đây chính là ô radio mà test e2e phải bấm bằng selector `label:has(input[name="storageState"][value="AT_OFFICE"])`, vì ô radio thật bị ẩn bằng `sr-only` và thẻ `<label>` bao ngoài mới là thứ nhìn thấy được.

Thử một việc ngay tại đây: đưa chuột ra khỏi khối, bấm phím `Tab` cho tới khi viền sáng nhảy vào nhóm lựa chọn, rồi dùng phím mũi tên trái phải để đổi lựa chọn. Nếu nó hoạt động, cấu trúc `<label>` bọc `<input type="radio">` đang đúng. Nếu mũi tên không làm gì cả, ai đó đã thay ô radio thật bằng một `<div>` và bạn vừa tìm ra một lỗi accessibility.

**Bước 5.** Gửi. Trang chuyển sang `/tin/F0xx` — chữ `F` cho `FOUND`.

Giờ tới phần thú vị nhất của cả chương. Trên trang chi tiết của tin vừa đăng, cuộn xuống mục gợi ý ghép nối. Tin báo mất của học sinh A phải nằm ở đó, kèm một điểm phần trăm và một danh sách giải thích từng thành phần.

Bảng giải thích là thứ đáng đọc kỹ. Nó liệt kê sáu thành phần với trọng số lấy từ `src/config/site.ts`:

```ts
// lostlink-school/src/config/site.ts
/** Trọng số của sáu thành phần điểm ghép nối. Tổng đúng bằng 1. */
export const MATCH_WEIGHTS = {
  category: 0.22,
  color: 0.13,
  keyword: 0.3,
  location: 0.15,
  time: 0.12,
  brand: 0.08,
} as const
```

Với cặp bạn vừa tạo, năm trong sáu thành phần khớp gần như hoàn hảo: cùng loại `BOTTLE`, cùng màu `BLUE`, cùng vị trí căn tin, thời gian cách nhau một tiếng, mô tả trùng nhiều từ khoá. Thành phần duy nhất không khớp là hãng — học sinh A ghi `Lock&Lock`, học sinh B để trống. Và đây là chỗ để kiểm chứng một quyết định thiết kế: theo đúng cơ chế đã mô tả ở `README.md`, thành phần thiếu dữ liệu không bị tính 0 điểm mà bị **loại khỏi phép tính**, trọng số 0,08 của nó được chia lại cho năm thành phần còn lại. Nhìn vào bảng giải thích: dòng "Cùng hãng" phải hiện trạng thái không chấm được, chứ không phải 0%.

> **DỪNG LẠI VÀ THỬ.** Đăng thêm một tin báo mất thứ hai, lần này viết bằng từ khác hẳn: tên `Bình nước của em`, mô tả `Em mất cái bình nước màu xanh, có hình con mèo dán ở ngoài.` Không dùng chữ "giữ nhiệt" ở bất kỳ đâu. Xem hệ thống có ghép nó với tin nhặt được không, và điểm là bao nhiêu. Đây là bài kiểm trực tiếp cho bảng synonym ở `src/lib/text-vi.ts` — nhóm `['binh', 'chai', 'ly', 'coc', 'binh nuoc', 'giu nhiet', 'thermos', 'bidon']` là thứ nối hai cách gọi ấy lại. Nếu điểm quá thấp, mở `npm run db:studio` và xem cột `keywords` của hai tin để biết bước nào của pipeline đã mất tín hiệu.

| Thấy gì thì đúng | Thấy gì thì sai, và nghĩa là gì |
|---|---|
| Mục gợi ý hiện tin báo mất của học sinh A với điểm trên 70% | Không có gợi ý nào: điểm dưới ngưỡng `MATCH_MIN_SCORE=0.42`. Xem bảng giải thích của cặp đó ở trang admin để biết thành phần nào kéo xuống |
| Dòng "Cùng hãng" ghi không chấm được, không phải 0% | Ghi 0%: cơ chế chia lại trọng số đang không chạy — tin viết sơ sài bị phạt hai lần |
| Ảnh upload hiện thumbnail sau vài giây | Báo lỗi không đọc được ảnh: file không phải ảnh thật, hoặc `sharp` chưa cài đúng cho hệ điều hành này |
| Mã tin bắt đầu bằng `F` | Bắt đầu bằng `L`: bạn đang ở nhầm form, `/bao-mat` thay vì `/bao-nhat` |
| Phím mũi tên đổi được lựa chọn trong nhóm "Món đồ đang ở đâu?" | Mũi tên không làm gì: ô radio thật đã bị thay bằng `div`, lỗi accessibility |

> **TỪ HỆ THỐNG THẬT.** Bảng giải thích điểm mà bạn vừa đọc trên màn hình được dựng từ mảng `components` do `scoreMatch` trả về, ở `app/src/server/matching/score.ts`. Mỗi phần tử trong mảng ấy có một trường `reason` chứa sẵn một câu tiếng Việt, và có một test đơn vị canh gác đúng chuyện đó: `it('mỗi thành phần đều kèm một câu giải thích bằng tiếng Việt')` ở `app/tests/score.test.ts` khẳng định `component.reason.length` lớn hơn 5 cho mọi thành phần. Nói cách khác, việc hệ thống **giải thích được** điểm của nó không phải một tính năng phụ mà là một hợp đồng được test bảo vệ — nếu ai đó thêm một thành phần điểm thứ bảy mà quên viết câu giải thích, bộ test đỏ trước khi người dùng nhìn thấy một ô trống.

## 44.5 Màn ba — gửi yêu cầu nhận đồ

Quay lại cửa sổ của học sinh A. Vào trang chi tiết của tin nhặt được — địa chỉ `/tin/F0xx` mà bạn vừa tạo ở màn hai.

Điều đầu tiên cần quan sát: **số điện thoại của người nhặt được hiển thị thế nào**. Nó phải ở dạng che, kiểu `0933***578`. Đây là hàm `maskPhone` mà test đơn vị kiểm bằng dòng `expect(maskPhone('0912345678')).toBe('0912***678')`.

Giờ chuyển sang tab thứ tư — tab chưa đăng nhập — và mở cùng địa chỉ ấy. Ba thứ phải khác đi: số điện thoại vẫn che, nút "Đây là đồ của tôi" không có, và thay vào đó là lời mời đăng nhập. Đây chính là hai test trong `e2e/01-cong-khai.spec.ts`, và giờ bạn kiểm chứng chúng bằng mắt.

Quay lại cửa sổ học sinh A, bấm "Đây là đồ của tôi".

Một hộp thoại mở ra với tiêu đề "Xác minh chủ sở hữu" và vài câu hỏi. Số câu hỏi thay đổi theo loại đồ — đó là lý do test e2e phải đếm động thay vì viết cứng. Với một cái bình nước, câu hỏi thường xoay quanh đặc điểm nhận dạng mà chỉ chủ thật biết.

Trả lời cụ thể: `Bình có dán một sticker hình con mèo trắng ở mặt trước, gần đáy. Nắp bật màu trắng, mặt trong nắp có một vết xước.`

Đây là chỗ đáng dừng lại để hiểu thiết kế. Hệ thống **không** tự chấm câu trả lời. Nó chỉ ghi lại và đưa cho giám thị đọc. Lý do rất đơn giản: máy không có cách nào biết cái bình ấy có sticker con mèo hay không; chỉ người đang cầm cái bình mới biết. Vai trò của phần mềm ở đây là ghi lại có dấu thời gian và đưa đúng người xem, chứ không phải phán xử.

Bấm "Gửi yêu cầu". Hộp thoại đóng lại. Tải lại trang: nút "Đây là đồ của tôi" giờ được thay bằng dòng "Yêu cầu của bạn đang chờ" kèm một liên kết "Xem chi tiết yêu cầu".

Bấm vào liên kết ấy, bạn tới `/toi/yeu-cau/...`. Trang này hiện trạng thái yêu cầu, câu trả lời bạn đã gửi, và — quan trọng — **chưa có mã bàn giao nào**. Mã chỉ sinh ra sau khi giám thị duyệt.

| Thấy gì thì đúng | Thấy gì thì sai, và nghĩa là gì |
|---|---|
| Số điện thoại dạng `0933***578` với cả người đã và chưa đăng nhập | Hiện số đầy đủ: `canSeeContact` đang mở quá rộng — đúng lỗ hổng IDOR đã từng có trong dự án |
| Tab chưa đăng nhập không thấy nút "Đây là đồ của tôi" | Thấy nút: kiểm tra quyền đang làm ở client thay vì ở server |
| Hộp thoại xác minh có ít nhất một ô nhập | Không ô nào: bộ sinh câu hỏi không nhận ra loại đồ này, xem `src/server/services/claims.ts` |
| Sau khi gửi, trang đổi sang "Yêu cầu của bạn đang chờ" | Vẫn hiện nút gửi sau khi tải lại: yêu cầu chưa được ghi, đọc log terminal |
| Trang `/toi/yeu-cau/...` chưa hiện mã sáu số nào | Đã hiện mã: mã bị sinh quá sớm, người xin nhận biết mã trước khi được duyệt — lỗi bảo mật nghiêm trọng |

## 44.6 Màn bốn — giám thị duyệt và bàn giao

Chuyển sang cửa sổ thứ ba. Đăng nhập bằng `giamthi@lostlink.school` / `lostlink123`.

Vào `/admin`. Nếu bạn thử địa chỉ này ở tab chưa đăng nhập, nó phải chuyển hướng sang `/dang-nhap` kèm tham số `callbackUrl` — hành vi do `src/proxy.ts` quy định:

```ts
// lostlink-school/src/proxy.ts
  if (needsAuth && !isLoggedIn) {
    const signInUrl = new URL('/dang-nhap', nextUrl.origin)
    signInUrl.searchParams.set('callbackUrl', `${path}${nextUrl.search}`)
    return NextResponse.redirect(signInUrl)
  }
```

Tham số `callbackUrl` giữ lại chỗ bạn định đến, để sau khi đăng nhập xong hệ thống đưa bạn về đúng đó thay vì về trang chủ. Chi tiết nhỏ, và là thứ khiến một hệ thống dùng được dễ chịu hơn hẳn.

Vào `/admin/claims`. Danh sách yêu cầu nhận lại đồ hiện ra, yêu cầu của học sinh A ở trên cùng với trạng thái chờ. Bấm vào nó.

Trang chi tiết yêu cầu chia làm ba khối. Khối "MÓN ĐỒ ĐANG XÉT" cho biết tin nào. Khối "Câu trả lời của người xin nhận" hiện nguyên văn những gì học sinh A đã viết. Và khối cuối là hai nút quyết định.

Đọc câu trả lời và đối chiếu với mô tả của người nhặt được. Sticker con mèo trắng — khớp. Đây là toàn bộ cơ chế xác minh của hệ thống, và nó cố tình đơn giản: một con người đọc hai đoạn văn và quyết định.

Bấm "Duyệt và sinh mã bàn giao".

Một khối mã sáu số hiện ra, ví dụ `418302`. Ghi lại nó. Đây là mã mà học sinh A sẽ đọc cho giám thị khi đến nhận đồ.

Chuyển ngay sang cửa sổ học sinh A và tải lại trang `/toi/yeu-cau/...`. Mã sáu số giờ hiện ở đó, kèm hướng dẫn đọc mã cho giám thị. Hai màn hình, cùng một mã.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Mã sáu số ở đây hoạt động giống hệt cái vé giữ xe. Người gửi xe cầm một nửa, người trông xe cầm một nửa, và chỉ khi hai nửa khớp nhau thì xe mới được lấy ra. Cái khác là ở đây không có tờ giấy nào: nửa của học sinh nằm trên màn hình điện thoại của em ấy, nửa của giám thị nằm trên máy tính ở phòng giám thị. Việc đọc mã ra thành tiếng chính là lúc hai nửa gặp nhau, và nó buộc hai người phải đứng trước mặt nhau — điều mà một cái nút "đã trả" bấm một mình không làm được.

Quay lại cửa sổ giám thị. Ở ô "Nhập mã học sinh đọc cho bạn", thử một mã sai trước — ví dụ `000000`. Bấm "Xác nhận đã trao đồ". Hệ thống phải từ chối với thông báo "Mã bàn giao không đúng", và món đồ vẫn chưa được đánh dấu đã trả.

Giờ nhập mã đúng. Thông báo "Đã bàn giao xong" hiện ra.

Thử một việc nữa: nhập lại đúng mã ấy lần thứ hai. Hệ thống phải từ chối, vì yêu cầu đã ở trạng thái `HANDED_OVER` và không thể bàn giao hai lần. Nếu nó chấp nhận và cộng điểm lần nữa, bạn vừa tìm ra một lỗ hổng cho phép nhân điểm.

| Thấy gì thì đúng | Thấy gì thì sai, và nghĩa là gì |
|---|---|
| Tab chưa đăng nhập vào `/admin` bị đẩy sang `/dang-nhap?callbackUrl=...` | Vào thẳng được: `PROTECTED_PREFIXES` trong `auth.config.ts` thiếu `/admin` |
| Mã sáu số giống nhau trên cả hai màn hình | Khác nhau: mã đang được sinh lại mỗi lần render thay vì lưu vào database |
| Mã sai bị từ chối, món đồ vẫn chưa đánh dấu đã trả | Chấp nhận mã sai: so sánh mã đang dùng phép so lỏng, hoặc bỏ qua hẳn |
| Nhập lại mã đúng lần hai bị từ chối | Chấp nhận lần hai: máy trạng thái claim không kiểm trạng thái hiện tại trước khi chuyển |
| Đăng nhập bằng `duc@` rồi vào `/admin/claims` bị chặn | Vào được: role đang được kiểm ở client, hoặc `requireStaff()` bị quên ở trang này |

## 44.7 Màn năm — điểm việc tốt và bảng vàng

Chuyển sang cửa sổ học sinh B — người nhặt được đồ. Vào `/toi`.

Trang cá nhân phải hiện tổng điểm việc tốt đã tăng, và một dòng trong nhật ký ghi "Đồ đã về đúng tay chủ". Con số điểm lấy từ cấu hình:

```ts
// lostlink-school/src/config/site.ts — trích khối points
  /** Điểm việc tốt cho từng hành động. */
  points: {
    reportFound: 5,
    submitToOffice: 10,
    itemReturned: 25,
    confirmMatch: 3,
  },
```

Học sinh B đã làm ba việc trong kịch bản này: đăng tin nhặt được (5 điểm), chọn "Đã nộp văn phòng" (10 điểm), và món đồ về tay chủ (25 điểm). Tổng cộng 40 điểm cho lần này, cộng vào điểm sẵn có từ dữ liệu mẫu.

Tỷ lệ giữa bốn con số ấy là một quyết định thiết kế, và nó được giải thích ngay đầu file dịch vụ:

```ts
// lostlink-school/src/server/services/gamification.ts — phần mở đầu
 * Nguyên tắc thiết kế điểm: chỉ cộng điểm cho **hành vi đã được xác nhận**,
 * không cộng cho hành vi tự khai. Đăng một tin nhặt được thì được ít điểm;
 * món đồ về đúng tay chủ thì được nhiều. Nếu làm ngược lại, hệ thống sẽ sinh ra
 * một cuộc thi xem ai đăng nhiều tin nhất.
```

Đây là loại chi tiết mà chỉ chạy thử mới thấy hết ý nghĩa. Nếu `reportFound` là 25 và `itemReturned` là 5, hệ thống sẽ thưởng cho việc đăng tin — và học sinh sẽ đăng tin. Rất nhiều tin, phần lớn về những thứ không ai đến nhận. Con số quyết định hành vi, và bạn chỉ kiểm được nó bằng cách tự đóng vai người dùng và hỏi "nếu mình muốn điểm cao, mình sẽ làm gì?"

Giờ vào `/bang-vang`. Học sinh B phải xuất hiện trong bảng xếp hạng cá nhân, và lớp của bạn ấy phải có thêm điểm trong bảng xếp hạng lớp. Chú ý một dòng trong code trang này:

```tsx
// lostlink-school/src/app/(app)/bang-vang/page.tsx — trích một dòng
export const revalidate = 120
```

Trang bảng vàng được cache trong 120 giây. Nghĩa là điểm mới có thể mất tới hai phút mới hiện. Nếu bạn vừa bàn giao xong và bảng vàng chưa đổi, đừng vội kết luận là lỗi — chờ hai phút, hoặc tải lại bằng `Ctrl+F5`.

Cuối cùng, chuyển sang cửa sổ giám thị và vào `/admin/audit`. Toàn bộ những gì vừa xảy ra phải nằm ở đây: tạo tin, tạo yêu cầu, duyệt yêu cầu, bàn giao. Mỗi dòng ghi ai làm, làm gì, lúc nào, từ địa chỉ IP nào. Đây là thứ mà `src/server/services/audit.ts` sinh ra, và lý do nó tồn tại được ghi ngay đầu file:

```ts
// lostlink-school/src/server/services/audit.ts — phần mở đầu
 * Vì sao cần: hệ thống này giữ đồ của người khác. Khi có tranh chấp — "em nộp
 * cái máy tính rồi mà sao giờ không thấy" — thứ trả lời được câu hỏi đó không
 * phải trí nhớ của ai, mà là một dòng log có dấu thời gian.
```

## 44.8 Kiểm bằng bàn phím

Cất chuột đi. Không phải ẩn dụ — nếu bạn dùng laptop, hãy tắt touchpad hoặc đặt tay ra xa. Bài kiểm này chỉ có giá trị khi bạn thật sự không chạm được vào chuột.

Mở `http://localhost:3000` ở một tab mới, bấm vào thanh địa chỉ, rồi bấm `Tab` liên tục và quan sát.

Sáu điều cần quan sát, theo thứ tự bạn sẽ gặp chúng:

**Thứ nhất, có nhìn thấy mình đang ở đâu không.** Mỗi lần bấm `Tab`, phải có một viền sáng di chuyển tới phần tử tiếp theo. Nếu viền biến mất ở một chỗ nào đó và bạn không biết mình đang đứng ở đâu, đó là lỗi nặng nhất trong nhóm này — người dùng bàn phím lúc đó hoàn toàn mù. Nguyên nhân thường là ai đó viết `outline: none` trong CSS mà quên thay bằng một chỉ báo khác.

**Thứ hai, có nút bỏ qua điều hướng không.** Ở lần bấm `Tab` đầu tiên trên một trang, nhiều hệ thống hiện ra một liên kết "Tới nội dung chính" mà bình thường ẩn đi. Không có nó, người dùng bàn phím phải bấm `Tab` qua toàn bộ mười mấy liên kết của header trên **mỗi trang** trước khi tới nội dung.

**Thứ ba, thứ tự có hợp lý không.** Viền sáng phải đi theo thứ tự đọc: từ trái sang phải, từ trên xuống dưới. Nếu nó nhảy từ header xuống footer rồi ngược lên giữa trang, ai đó đã dùng `tabindex` với số dương — một thứ hầu như luôn là sai lầm.

**Thứ tư, mọi thứ bấm được có tới được không.** Đi qua trang chi tiết một tin: nút "Đây là đồ của tôi", các liên kết trong danh sách gợi ý, nút chia sẻ. Nếu có thứ gì bấm bằng chuột được mà `Tab` không tới được, đó là một `<div onClick>` đội lốt nút — chính loại lỗi mà quy tắc selector theo vai trò ở Chương 43 bắt được.

**Thứ năm, hộp thoại có giam được focus không.** Mở hộp thoại "Xác minh chủ sở hữu" bằng `Enter`, rồi bấm `Tab` liên tục. Viền sáng phải chạy vòng quanh **bên trong** hộp thoại và không bao giờ thoát ra sau lưng nó. Nếu nó thoát ra được, người dùng bàn phím sẽ lạc vào phần trang bị che mờ mà không hiểu vì sao không bấm được gì. Bấm `Escape` phải đóng hộp thoại và trả focus về đúng cái nút đã mở nó.

**Thứ sáu, form gửi được không.** Ở form đăng nhập, gõ email, `Tab`, gõ mật khẩu, `Enter`. Nó phải gửi. Rất nhiều form React quên xử lý `Enter` vì đã bắt sự kiện `onClick` của nút thay vì `onSubmit` của form.

> **DỪNG LẠI VÀ THỬ.** Làm trọn vòng đời của một tin báo mất chỉ bằng bàn phím, từ `/bao-mat` tới lúc gửi thành công. `Tab` để di chuyển, `Space` hoặc `Enter` để bấm, mũi tên để chọn trong nhóm radio, `Escape` để đóng. Ghi lại mọi chỗ bạn bị kẹt — mỗi chỗ kẹt là một lỗi thật với một nhóm người dùng thật. Bài này mất khoảng mười lăm phút và nó cho bạn nhiều thông tin hơn bất kỳ công cụ kiểm accessibility tự động nào.

## 44.9 Kiểm trên điện thoại thật, và cái bẫy camera

Chế độ giả lập điện thoại của Chrome — bấm `F12` rồi bấm biểu tượng điện thoại — hữu ích nhưng nó nói dối ở ba chỗ. Nó không có bàn phím ảo che mất nửa màn hình. Nó không có ngón tay to bằng một phần tư inch. Và nó không có camera thật.

Muốn kiểm thật, mở hệ thống trên điện thoại của bạn qua mạng LAN.

Trước hết tìm địa chỉ IP của máy tính trong mạng nội bộ:

```bash
# chạy ở bất kỳ thư mục nào, trong PowerShell
ipconfig
```

Tìm dòng `IPv4 Address` trong mục của card mạng đang dùng — thường có dạng `192.168.1.x`. Đó là địa chỉ của máy bạn trong mạng Wi-Fi nhà bạn.

Tiếp theo, cho Next.js lắng nghe trên mọi địa chỉ chứ không chỉ localhost. Dừng server đang chạy và bật lại bằng:

```bash
# chạy trong thư mục lostlink-school/
npx next dev --hostname 0.0.0.0
```

Giờ trên điện thoại — phải cùng mạng Wi-Fi — mở `http://192.168.1.x:3000` với `x` là số bạn vừa tìm được.

Nếu không vào được, thủ phạm gần như luôn là Windows Firewall. Nó chặn kết nối đến từ máy khác vào cổng 3000. Lần đầu bạn chạy `npm run dev`, Windows thường hiện một hộp thoại hỏi có cho phép Node.js qua firewall không; nếu bạn bấm "Huỷ" lúc đó thì giờ phải vào Windows Defender Firewall mở tay.

Bốn thứ cần kiểm trên điện thoại thật mà máy tính không nói cho bạn biết:

**Bàn phím ảo che mất gì.** Vào `/bao-mat`, chạm vào ô mô tả. Bàn phím bật lên chiếm khoảng nửa màn hình. Nút "Tiếp tục" còn nhìn thấy không? Nếu không, người dùng phải đóng bàn phím rồi mới bấm được — một thao tác thừa mà bạn không bao giờ phát hiện trên máy tính.

**Vùng chạm có đủ to không.** Ngón tay không chính xác như con trỏ chuột. Các nút nhỏ và các liên kết nằm sát nhau sẽ bị chạm nhầm. Đi qua danh sách tin và thử chạm vào các nút lọc; nếu bạn chạm nhầm quá một lần trong mười, chúng quá nhỏ hoặc quá sát nhau.

**Chữ có tràn không.** Tên đồ dài, tên phòng dài, tên người dài — chúng phải xuống dòng hoặc bị cắt bằng dấu ba chấm, không được đẩy layout ra ngoài màn hình. Dấu hiệu nhận biết: trang cuộn ngang được. Một trang cuộn ngang trên điện thoại gần như luôn là lỗi.

**Và camera.** Vào `/quet-qr`. Đây là chỗ bạn sẽ gặp cái bẫy.

Camera **không bật được**. Trang hiện một thông báo lỗi hoặc đơn giản là không có gì xảy ra.

Nguyên nhân không phải code sai. Trình duyệt hiện đại chỉ cho phép truy cập camera và microphone trong **secure context** — tức trang phải chạy qua HTTPS. Có đúng một ngoại lệ: `localhost` được coi là an toàn, vì nó không đi qua mạng. Còn `http://192.168.1.x:3000` thì không phải localhost và không phải HTTPS, nên trình duyệt từ chối.

Đây là một quy tắc bảo mật hợp lý — không ai muốn một trang bất kỳ trên mạng nội bộ bật được camera của bạn — nhưng nó khiến việc kiểm thử camera trên điện thoại thật trở nên phiền. Ba cách xử lý, từ nhanh tới tử tế:

**Cách một: dùng ngrok hoặc một tunnel tương tự.** Công cụ này tạo một địa chỉ HTTPS công khai trỏ về cổng 3000 trên máy bạn. Bạn mở địa chỉ ấy trên điện thoại và camera hoạt động. Nhanh, không cần cấu hình, nhưng địa chỉ ấy công khai trên Internet trong lúc bạn đang mở — đừng để chạy quá lâu.

**Cách hai: chứng chỉ tự ký.** Sinh một cặp chứng chỉ cho địa chỉ IP nội bộ và cho Next.js chạy HTTPS. Trình duyệt trên điện thoại sẽ cảnh báo là chứng chỉ không đáng tin, bạn bấm bỏ qua. Không tốn dịch vụ ngoài, nhưng mỗi thiết bị phải bỏ qua cảnh báo một lần.

**Cách ba: đợi tới khi deploy.** Chương 46 sẽ đưa hệ thống lên Vercel, nơi HTTPS được cấp sẵn. Camera hoạt động ngay. Nếu bạn không vội, đây là cách ít công nhất — chỉ cần nhớ rằng chức năng quét QR chưa được kiểm cho tới lúc đó, và ghi nó vào danh sách phải kiểm sau khi deploy.

> **CHẾ ĐỘ HỎNG.** Triệu chứng camera không bật, xếp theo nguyên nhân. Nếu trang không hỏi quyền gì cả và không có gì xảy ra: gần như chắc chắn là secure context — kiểm thanh địa chỉ xem có `https://` không. Nếu trang hỏi quyền và bạn bấm "Chặn": vào cài đặt trang trong trình duyệt để đặt lại quyền, vì sau lần chặn đầu tiên nó sẽ không hỏi lại. Nếu trang hỏi quyền, bạn cho phép, mà khung hình vẫn đen: một ứng dụng khác đang giữ camera — đóng ứng dụng camera và các tab khác đang dùng nó. Và nếu camera lên nhưng không đọc được mã: thử lùi xa hơn, chỉnh sáng, và kiểm xem mã in ra có đủ nét không — `@zxing/browser` cần độ tương phản khá tốt.

## 44.10 Dark mode và chế độ giảm chuyển động

Hai chế độ này là thứ dễ quên nhất khi kiểm thử, vì máy của bạn hiếm khi bật chúng.

**Dark mode.** Bấm vào nút chuyển chủ đề trong header — thường ở góc trên bên phải. Toàn bộ giao diện phải đổi sang nền tối. Rồi đi lại toàn bộ hành trình bạn vừa làm và tìm ba loại vấn đề.

Loại thứ nhất là chữ mất hút. Một dòng chữ được đặt màu cố định `text-gray-800` sẽ gần như vô hình trên nền tối. Loại này dễ thấy nếu bạn chịu khó nhìn kỹ từng khối.

Loại thứ hai là ảnh hoặc biểu đồ có nền trắng cứng. Một biểu đồ SVG với nền trắng nằm giữa một trang tối trông như một cái lỗ. Kiểm trang `/thong-ke` và `/ban-do` cho loại này.

Loại thứ ba, tinh vi nhất, là **một nháy sáng trắng khi tải trang**. Nếu trang được render ở server với chủ đề sáng rồi mới đổi sang tối ở client, người dùng thấy một chớp trắng chói mắt mỗi lần chuyển trang. Kiểm bằng cách bấm `Ctrl+Shift+R` nhiều lần và nhìn thật kỹ khoảnh khắc đầu tiên.

**Chế độ giảm chuyển động.** Hệ điều hành có một tuỳ chọn cho người bị chóng mặt hoặc buồn nôn khi thấy chuyển động lớn. Trên Windows 11: Settings, Accessibility, Visual effects, tắt "Animation effects". Trên Chrome bạn cũng giả lập được: `F12`, `Ctrl+Shift+P`, gõ `reduced motion`, chọn "Emulate CSS prefers-reduced-motion: reduce".

Bật lên rồi tải lại trang chủ. Mọi hiệu ứng phải gần như biến mất — chữ không còn hiện dần, các khối không còn trượt vào, hạt nền không còn bay. Cơ chế nằm ở `globals.css`:

```css
/* lostlink-school/src/app/globals.css */
  /**
   * Người bật "giảm chuyển động" trong cài đặt hệ điều hành thường có lý do
   * y tế: chuyển động lớn gây chóng mặt hoặc buồn nôn. Tắt gần như toàn bộ
   * animation cho họ, và giữ lại phần đổi màu vì nó không gây hại.
   */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
```

Chú ý một điểm: quy tắc này chỉ tắt được animation làm bằng CSS. Những hiệu ứng làm bằng JavaScript qua thư viện `motion` cần được xử lý riêng trong code component. Nên khi kiểm, đừng chỉ nhìn tổng thể — hãy tìm cụ thể xem còn thứ gì vẫn chuyển động. Nếu tiêu đề trang chủ vẫn hiện chữ từng từ, đó là một hiệu ứng JavaScript chưa tôn trọng cài đặt của người dùng.

> **ĐÁNH ĐỔI.** Việc dùng một quy tắc CSS quét toàn bộ với `!important` là cách thô nhất để tôn trọng `prefers-reduced-motion`, và nó có cái giá: những transition vô hại và thật sự hữu ích — như hiệu ứng làm mờ dần khi một thông báo biến mất — cũng bị tắt theo. Cách tinh tế hơn là xử lý từng hiệu ứng một, giữ lại những thứ không gây chóng mặt. Cách ấy đúng hơn nhưng đòi hỏi mọi người viết component đều nhớ, và "mọi người đều nhớ" là giả định thường sai. Với dự án này, một quy tắc thô mà chắc chắn có hiệu lực được chọn thay cho một quy tắc tinh mà dễ bị quên.

## 44.11 Tự kiểm tra

Trả lời không nhìn lại sách. Câu nào phải mở lại, đọc lại đúng mục đó.

`npm run setup` gộp năm lệnh. Kể tên năm lệnh đó theo đúng thứ tự, và giải thích vì sao không đảo được thứ tự giữa `db:migrate` và `db:seed`.

Vì sao `docker-compose.yml` ánh xạ cổng `5433:5432` thay vì `5432:5432`? Nêu triệu chứng cụ thể mà người dùng sẽ gặp nếu dùng 5432.

Bạn cần ba tài khoản đăng nhập cùng lúc. Giải thích vì sao mở hai cửa sổ ẩn danh không cho bạn hai session khác nhau, và nêu hai cách làm đúng.

Trong bảng giải thích điểm ghép nối, dòng "Cùng hãng" hiện "không chấm được" chứ không phải "0%". Giải thích cơ chế đằng sau, và nói rõ điều gì sẽ sai nếu nó hiện 0%.

Bốn mức điểm việc tốt là 5, 10, 25 và 3. Giải thích vì sao `itemReturned` cao gấp năm lần `reportFound`, và mô tả hành vi mà hệ thống sẽ khuyến khích nếu hai con số bị đảo.

Bạn vừa bàn giao xong nhưng `/bang-vang` chưa đổi. Nêu nguyên nhân có khả năng nhất và dòng code liên quan.

Ở màn bốn, bạn nhập lại mã bàn giao đúng lần thứ hai. Điều gì phải xảy ra, và nếu nó không xảy ra thì lỗ hổng là gì?

Kể sáu điều cần quan sát khi kiểm bằng bàn phím, và với mỗi điều nêu một triệu chứng cụ thể cho thấy nó đang hỏng.

Camera ở `/quet-qr` chạy được trên `localhost` nhưng không chạy trên `http://192.168.1.5:3000`. Giải thích nguyên nhân, và nêu ba cách xử lý kèm nhược điểm của từng cách.

Quy tắc `@media (prefers-reduced-motion: reduce)` trong `globals.css` không tắt được mọi chuyển động. Loại chuyển động nào lọt lưới, và bạn kiểm nó bằng cách nào?

Nêu ba loại vấn đề cần tìm khi kiểm dark mode, và nói loại nào chỉ phát hiện được vào đúng khoảnh khắc trang vừa tải.

## 44.12 Prompt cho chương này

### Prompt 1 — Sinh kịch bản kiểm thử thủ công từ mô tả tính năng

```text
# ROLE
Ban la mot QA engineer viet kich ban kiem thu thu cong cho san pham web,
quen voi viec kiem tra ca luong chinh lan luong hong.

# CONTEXT
San pham: LostLink School, he thong bao mat do trong truong THPT Viet Nam.
Nguoi dung: hoc sinh (STUDENT), giao vien (TEACHER), giam thi (SUPERVISOR),
quan tri (ADMIN).
Chay o local: http://localhost:3000, database Postgres qua Docker,
du lieu mau nap bang `npm run db:seed`.
Tai khoan thu, mat khau chung lostlink123:
  duc@lostlink.school       hoc sinh
  hs02@lostlink.school      hoc sinh
  giamthi@lostlink.school   giam thi
  admin@lostlink.school     quan tri

Tinh nang can viet kich ban: luong claim — hoc sinh gui yeu cau nhan lai
do, giam thi duyet va sinh ma ban giao sau so, giam thi nhap ma de hoan tat.
Trang thai claim: PENDING, VERIFYING, APPROVED, REJECTED, HANDED_OVER,
CANCELLED.

# GOAL
Viet mot kich ban kiem thu thu cong day du cho luong tren.
Ket qua cuoi cung la mot bang co the in ra va lam theo tung dong.

# CONSTRAINTS
- Moi buoc phai ghi ro: tai khoan nao, o cua so nao, duong dan nao,
  thao tac gi.
- Moi buoc phai co CA HAI cot: "thay gi thi dung" va "thay gi thi sai,
  va nghia la gi".
- Cot "sai" phai chi ra NGUYEN NHAN co the, khong chi mo ta trieu chung.
- Khong gia dinh tinh nang nao khong duoc neu trong CONTEXT.
- Khong viet test tu dong; day la kich ban lam bang tay.

# RULES
1. Bao gom it nhat ba buoc kiem LUONG HONG: ma sai, ban giao hai lan,
   va nguoi khong co quyen truy cap trang admin.
2. Bao gom it nhat mot buoc kiem quyen rieng tu: khach vang lai thay gi.
3. Neu mot buoc can du lieu tu buoc truoc (vi du ma sau so), ghi ro
   phai ghi lai gia tri nao.
4. Neu ban khong du thong tin de biet man hinh trong ra sao, ghi ro
   "can xac minh tren he thong that" thay vi mo ta bia.

# OUTPUT
Mot bang Markdown bon cot: Buoc | Tai khoan va duong dan | Thay gi thi dung |
Thay gi thi sai va nghia la gi. Toi da 20 dong.
Khong kem loi dan, khong giai thich claim la gi.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Moi dong co ghi ro tai khoan va duong dan khong?
- [ ] Cot "sai" co neu nguyen nhan chu khong chi trieu chung khong?
- [ ] Co du ba buoc kiem luong hong khong?
- [ ] Co buoc nao mo ta man hinh ma toi khong the biet chac khong?
- [ ] Co buoc nao dung du lieu tu buoc truoc ma quen ghi "ghi lai gia tri"?
```

**Vì sao prompt này viết như vậy.** Yêu cầu hai cột "đúng" và "sai" trong CONSTRAINTS là phần tạo ra giá trị thật của kịch bản. Một danh sách chỉ ghi "kết quả mong đợi" thì chỉ dùng được khi mọi thứ chạy đúng; đúng lúc bạn cần nó nhất — lúc màn hình khác dự kiến — nó im lặng. Dòng "phải chỉ ra NGUYÊN NHÂN có thể" đẩy thêm một bậc nữa: nó biến kịch bản kiểm thử thành một tài liệu chẩn đoán. RULES số 1 liệt kê thẳng ba luồng hỏng cụ thể, vì nếu chỉ viết "kiểm cả trường hợp lỗi" thì mô hình sẽ sinh ra những trường hợp lỗi hiển nhiên như "bỏ trống ô bắt buộc" và bỏ qua những thứ thật sự nguy hiểm như bàn giao hai lần. Và RULES số 4 cộng với dòng thứ tư của EVALUATION chống lại xu hướng mô tả màn hình một cách tự tin của mô hình ngôn ngữ — nó chưa bao giờ nhìn thấy giao diện này, nên mọi câu "một hộp thoại màu xanh hiện ra" đều là bịa, và một kịch bản kiểm thử chứa mô tả bịa còn tệ hơn không có kịch bản.

### Prompt 2 — Rà soát một trang bằng bàn phím

```text
# ROLE
Ban la nguoi ra soat kha nang su dung bang ban phim cho ung dung web.
Ban lam viec bang cach doc code React va suy ra hanh vi khi nguoi dung
chi co ban phim.

# CONTEXT
Du an LostLink School, Next.js 16 App Router, React 19, Tailwind CSS 4,
Radix UI cho dialog va dropdown.
Muc tieu: WCAG 2.1 muc AA.
Sau dieu da duoc chot la bat buoc voi moi trang:
  1. moi phan tu nhan focus deu co chi bao nhin thay duoc
  2. co lien ket "toi noi dung chinh" o dau trang
  3. thu tu Tab di theo thu tu doc
  4. moi thu bam duoc bang chuot deu Tab toi duoc
  5. dialog giam focus ben trong, Escape dong va tra focus ve nut da mo
  6. form gui duoc bang Enter

Duoi day la file can ra soat:

<<<DAN NOI DUNG FILE .tsx VAO DAY>>>

# GOAL
Chi ra moi cho file nay vi pham sau dieu tren, kem cach sua cu the.
Ket qua cuoi cung la danh sach viec can lam, xep theo muc do nghiem trong.

# CONSTRAINTS
- Chi noi ve file duoc dan.
- KHONG de xuat them tabindex duong (tabindex="1", "2"...) trong bat ky
  truong hop nao.
- KHONG de xuat them aria khi mot the HTML chuan da du.
- Giu nguyen class Tailwind; chi doi cau truc the va thuoc tinh.
- Neu file dung component Radix da xu ly san mot dieu nao do, noi ro
  thay vi bao cao nham.

# RULES
1. Moi phat hien gom: so dong, dieu bi vi pham (theo so 1-6),
   hau qua cu the, doan code sua.
2. Xep theo ba muc: CHAN SU DUNG, GAY NHAM LAN, NHO.
3. Voi moi phat hien, viet mot cau mo ta cach kiem lai bang tay
   ("bam Tab N lan tu dau trang, phai thay...").
4. Neu file khong vi pham dieu nao, noi thang.

# OUTPUT
Danh sach co danh so, moi muc toi da 6 dong ke ca code.
Khong tra ve toan bo file da sua.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Co de xuat tabindex duong nao khong?
- [ ] Toi co bao cao nham mot dieu ma Radix da xu ly san khong?
- [ ] Moi phat hien co kem cach kiem lai bang tay khong?
- [ ] Co doi class Tailwind nao khong (khong duoc phep)?
```

**Vì sao prompt này viết như vậy.** Sáu điều trong CONTEXT chính là sáu điều ở mục 44.8, viết lại thành một danh sách đánh số để mô hình tham chiếu bằng số thay vì diễn giải lại — cách này làm kết quả ngắn hơn và dễ đối chiếu hơn. Lệnh cấm `tabindex` dương là lệnh cấm tuyệt đối duy nhất trong prompt, và nó đáng được đối xử như vậy: đó là công cụ mà mô hình rất hay đề xuất để "sửa thứ tự Tab", trong khi nó gần như luôn làm mọi thứ tệ hơn — một phần tử có `tabindex="1"` sẽ nhảy lên trước toàn bộ các phần tử khác trên trang, kể cả những phần tử ở header. Dòng cuối CONSTRAINTS về Radix chống lại một loại báo cáo giả rất tốn thời gian: các component Radix đã tự xử lý việc giam focus và phím `Escape`, nên một mô hình chỉ đọc code JSX mà không biết điều đó sẽ báo cáo mọi `<Dialog>` là thiếu focus trap. Và RULES số 3 buộc mỗi phát hiện phải kèm một cách kiểm bằng tay, biến kết quả thành thứ bạn tự xác minh được thay vì phải tin.

### Prompt 3 — Chẩn đoán một khác biệt giữa máy tính và điện thoại

```text
# ROLE
Ban la mot front-end engineer chuyen chan doan loi chi xuat hien tren
thiet bi that, khong xuat hien trong che do gia lap cua trinh duyet.

# CONTEXT
Du an LostLink School, Next.js 16, React 19, Tailwind CSS 4.
Cach kiem thu hien tai: mo http://<IP-noi-bo>:3000 tren dien thoai that,
cung mang Wi-Fi voi may tinh, server chay `next dev --hostname 0.0.0.0`.
Nhung khac biet da biet giua gia lap va thiet bi that:
  - ban phim ao che khoang nua man hinh khi mot o nhap duoc focus
  - vung cham cua ngon tay lon hon con tro chuot nhieu lan
  - camera va microphone chi hoat dong trong secure context
    (https, hoac localhost — dia chi IP noi bo KHONG duoc tinh)
  - thanh dia chi cua trinh duyet mobile an hien khi cuon, lam doi
    chieu cao vung nhin thay
  - 100vh tren mot so trinh duyet mobile khong bang chieu cao thuc te

Trieu chung toi gap:

<<<MO TA TRIEU CHUNG: trang nao, thao tac gi, thay gi, tren thiet bi nao>>>

# GOAL
Xac dinh nguyen nhan co kha nang nhat, va de xuat cach kiem chung
truoc khi sua.

# CONSTRAINTS
- Chi dua tren trieu chung duoc mo ta; khong doan them tinh nang khong
  duoc neu.
- KHONG de xuat cai them thu vien detect thiet bi.
- Neu nguyen nhan la mot rang buoc cua trinh duyet (vi du secure context)
  chu khong phai loi code, noi thang dieu do va liet ke cac cach di vong
  kem nhuoc diem tung cach.
- Khong de xuat sua bang cach dat chieu cao co dinh theo pixel.

# RULES
1. Voi moi nguyen nhan, ghi ro: co che, cach kiem chung trong 2 phut,
   cach sua.
2. Danh dau moi nguyen nhan CHAC CHAN / CO THE / IT KHA NANG.
3. Neu trieu chung co the do nhieu nguyen nhan cong lai, noi ro thu tu
   nen loai tru.
4. Neu thong tin chua du, ghi ro can them gi (vi du: model dien thoai,
   trinh duyet, co dang o che do tiet kiem pin khong).

# OUTPUT
Danh sach co danh so, moi muc toi da 5 dong.
Neu co doan code sua, chi tra ve nhung dong doi, khong tra ve ca file.
Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Toi co phan biet duoc "loi code" voi "rang buoc cua trinh duyet" khong?
- [ ] Moi nguyen nhan co cach kiem chung trong 2 phut khong?
- [ ] Co de xuat nao dua tren tinh nang khong co trong CONTEXT khong?
- [ ] Co de xuat dat chieu cao co dinh theo pixel khong?
```

**Vì sao prompt này viết như vậy.** Năm khác biệt liệt kê trong CONTEXT là năm thứ mà một mô hình ngôn ngữ hoàn toàn có thể biết nhưng thường không nghĩ tới nếu không được nhắc — và chúng giải thích phần lớn các lỗi "chỉ xảy ra trên điện thoại". Đưa chúng vào trước biến prompt từ một câu hỏi mở thành một bài phân loại. Dòng thứ ba của CONSTRAINTS là dòng đáng giá nhất: nó dạy mô hình phân biệt lỗi code với ràng buộc của nền tảng, và cái bẫy camera ở mục 44.9 chính là ví dụ mẫu — nếu mô hình coi đó là lỗi code, nó sẽ đề xuất bạn sửa những thứ không sai và bạn mất cả buổi. Yêu cầu "cách kiểm chứng trong 2 phút" ở RULES số 1 ép mọi giả thuyết phải kèm một phép thử rẻ, thứ giữ cho quá trình chẩn đoán không biến thành một chuỗi sửa mò. Và lệnh cấm đặt chiều cao cố định theo pixel chặn cách sửa sai kinh điển cho vấn đề `100vh` trên mobile — nó làm triệu chứng biến mất trên đúng một model điện thoại và xuất hiện lại trên mọi model khác.

## 44.13 Nếu bị kẹt

`npm run db:reset` báo lỗi không kết nối được database. Docker Desktop chưa chạy, hoặc container đã dừng. Gõ `docker ps` xem có container tên `lostlink-db` không; nếu không, gõ `npm run db:up` rồi chờ khoảng mười giây cho Postgres khởi động xong trước khi chạy lại.

Seed chạy xong nhưng trang chủ hiện số 0. Seed ghi vào một database khác với database mà app đang đọc. Kiểm `DATABASE_URL` trong file `.env` — nó phải trỏ tới cổng 5433 đúng như `.env.example` ghi. Một nguyên nhân khác: bạn có cả `.env` và `.env.local`, và Next.js ưu tiên `.env.local`.

Đăng nhập được nhưng vào `/toi` thì bị đá về trang đăng nhập. Session được tạo nhưng cookie không được giữ. Kiểm `AUTH_URL` trong `.env` có khớp với địa chỉ bạn đang mở không — nếu `AUTH_URL` ghi `http://localhost:3000` mà bạn đang mở `http://127.0.0.1:3000`, trình duyệt coi đó là hai site khác nhau.

Hai cửa sổ ẩn danh dùng chung một tài khoản. Đó là hành vi đúng của trình duyệt: mọi cửa sổ ẩn danh trong cùng một lần mở đều chia sẻ session. Đóng hết cửa sổ ẩn danh rồi mở lại sẽ cho một session mới, nhưng vẫn chỉ một. Dùng profile Chrome hoặc trình duyệt khác cho ngữ cảnh thứ ba.

Ghép nối không hiện gợi ý nào dù hai tin rất giống nhau. Ba chỗ cần kiểm theo thứ tự. Thứ nhất, hai tin có phải một `LOST` và một `FOUND` không — hệ thống không ghép hai tin cùng loại. Thứ hai, mở `npm run db:studio`, xem cột `keywords` của cả hai tin; nếu một trong hai rỗng thì bước trích từ khoá đã hỏng. Thứ ba, điểm có thể đang nằm ngay dưới ngưỡng `MATCH_MIN_SCORE=0.42`; thử hạ tạm biến đó trong `.env` xuống `0.3` và khởi động lại server để xác nhận.

Điểm việc tốt không cộng sau khi bàn giao. Kiểm log ở terminal chạy `npm run dev` — hàm `awardPoints` chạy trong một transaction, và nếu transaction thất bại thì lỗi được in ra đó. Cũng kiểm xem bạn đang xem đúng trang cá nhân của **người nhặt được** chứ không phải của người mất đồ.

Trang trên điện thoại báo không kết nối được. Ba nguyên nhân theo thứ tự: server chưa chạy với `--hostname 0.0.0.0` nên chỉ nghe ở localhost; Windows Firewall chặn cổng 3000; hoặc điện thoại đang ở một mạng khác — kiểm xem nó có đang dùng 4G thay vì Wi-Fi không.

Camera không bật trên điện thoại. Đọc lại hộp CHẾ ĐỘ HỎNG ở mục 44.9. Trong chín trên mười trường hợp, nguyên nhân là secure context và không có cách sửa nào ở phía code — đây là ràng buộc của trình duyệt.

Dark mode nháy trắng mỗi lần tải trang. Script đọc chủ đề đang chạy sau khi trang đã render. Kiểm xem `next-themes` có được cấu hình để chèn script vào `<head>` không, và xem thẻ `<html>` có `suppressHydrationWarning` không.

Nếu vẫn không gỡ ra được, có một cách luôn đáng thử trước khi đi sâu: mở terminal đang chạy `npm run dev` và đọc ba mươi dòng cuối. Rất nhiều thứ trông như lỗi giao diện thật ra là một exception ở server đã được in ra ở đó từ trước, và không ai nghĩ tới việc nhìn sang cửa sổ bên cạnh.

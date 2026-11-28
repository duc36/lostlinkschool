# Chương 46 — Deploy lên Vercel và Neon

> **Sau chương này bạn làm được gì**
> - Đưa toàn bộ hệ thống từ máy bạn lên Internet, có HTTPS, ai cũng mở được bằng một địa chỉ
> - Phân biệt connection string pooled và direct của Neon, và biết vì sao `prisma migrate` bắt buộc phải dùng direct
> - Điền đúng và đủ mười tám biến môi trường trong `.env.example`, hiểu từng biến làm gì và biến nào bắt buộc
> - Cấu hình Google OAuth cho địa chỉ production mà không làm hỏng cấu hình đang chạy ở máy
> - Đọc build log của Vercel và tìm ra nguyên nhân khi bản dựng thất bại
> - Gắn tên miền riêng, dùng preview deployment cho mỗi pull request, và rollback về bản trước trong ba mươi giây
> - Chạy hết checklist bắt buộc trước khi mở cho người thật dùng
>
> **Bạn cần có trước:** Chương 44 (hệ thống chạy được trên máy), Chương 45 (đã quyết định mức chi phí), một tài khoản GitHub, repository đã có ít nhất một commit.  **Thời gian ước lượng:** 180 phút

Cho tới lúc này, LostLink School chỉ tồn tại ở một chỗ: máy tính của bạn. Địa chỉ `http://localhost:3000` có nghĩa là "máy này, cổng 3000", và nó không có nghĩa gì với bất kỳ máy nào khác trên thế giới. Bạn tắt máy, hệ thống biến mất.

Chương này đưa nó ra khỏi máy bạn. Sau khoảng hai tiếng nữa, sẽ có một địa chỉ mà bạn nhắn cho một người bạn và người ấy mở được từ điện thoại của họ, ở nhà họ, không cần biết gì về Docker hay Node.js.

Cần nói trước một điều để bạn không hoang mang giữa chừng: **deploy lần đầu hầu như không bao giờ chạy ngay lần thử thứ nhất**. Sẽ có ít nhất một bản dựng thất bại, thường vì thiếu một biến môi trường. Đó không phải dấu hiệu bạn làm sai; đó là quy trình bình thường. Điều phân biệt người biết làm với người mới không phải là dựng đúng ngay lần đầu mà là **đọc được log để biết lần này thiếu gì**, và mục 46.8 dành hẳn cho việc ấy.

Ta sẽ đi theo đúng thứ tự bắt buộc: code lên GitHub, database dựng trước, biến môi trường điền đủ, rồi mới deploy. Đảo thứ tự sẽ dẫn tới một chuỗi lỗi mà mỗi lỗi che mất lỗi tiếp theo.

## 46.1 Ba mảnh, và đường đi của một request

Trên máy bạn, mọi thứ nằm cùng một chỗ: Next.js chạy ở cổng 3000, Postgres chạy trong một container Docker ở cổng 5433, ảnh nằm trong `public/uploads/`. Cả ba cách nhau vài mili giây vì chúng ở cùng một máy.

Trên production, ba mảnh ấy tách ra ba nơi khác nhau, do ba dịch vụ khác nhau vận hành:

```text
      trình duyệt của học sinh
                │
                │  HTTPS
                ▼
     ┌──────────────────────┐
     │       VERCEL         │  chạy Next.js: Server Component,
     │  (code của bạn)      │  Server Action, Route Handler
     └───┬──────────────┬───┘
         │              │
         │ SQL          │ HTTP PUT
         ▼              ▼
   ┌───────────┐  ┌──────────────┐
   │   NEON    │  │ VERCEL BLOB  │
   │ Postgres  │  │  ảnh upload  │
   └───────────┘  └──────────────┘
```

*Ba mảnh, ba nhà cung cấp, và ba biến môi trường nối chúng lại. Mọi lỗi deploy đều là một trong ba sợi dây này chưa nối đúng.*

Sợi dây thứ nhất là `DATABASE_URL` — nó nói cho code biết Postgres nằm ở đâu và mật khẩu là gì. Sợi thứ hai là `BLOB_READ_WRITE_TOKEN` cộng với `UPLOAD_DRIVER=blob` — chúng nói cho code biết đẩy ảnh đi đâu. Sợi thứ ba là `AUTH_URL` và `AUTH_SECRET` — chúng nói cho Auth.js biết địa chỉ thật của trang và khoá dùng để ký session.

Nhớ ba sợi dây này là nhớ được cấu trúc của cả chương. Khi có gì hỏng, câu hỏi đầu tiên luôn là: sợi nào đứt?

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng bạn đang chuyển một cửa hàng nhỏ từ nhà mình ra mặt phố. Ở nhà, hàng hoá, sổ sách và ảnh chụp sản phẩm đều nằm trong cùng một phòng — bạn với tay là lấy được. Ra mặt phố, cửa hàng thuê ở một chỗ, kho hàng thuê ở chỗ khác, và tủ ảnh gửi ở chỗ thứ ba. Mỗi chỗ có một cái chìa khoá riêng, và nếu bạn quên một chiếc chìa nào đó ở nhà thì hôm khai trương sẽ có một phần cửa hàng không mở được. Ba cái chìa khoá ấy chính là ba dòng cấu hình mà chương này dạy bạn điền.

## 46.2 Bước một: đẩy code lên GitHub

Vercel không nhận file bạn tải lên. Nó nối vào một repository GitHub và tự lấy code từ đó. Nghĩa là bước đầu tiên là bảo đảm repository của bạn đã đầy đủ và đúng.

Ba việc kiểm trước khi push.

**Việc thứ nhất: `.env` không được nằm trong repository.** File này chứa mật khẩu database. Nếu nó bị commit, mật khẩu ấy công khai với mọi người đọc được repository — và với repository private thì nó vẫn nằm trong lịch sử Git mãi mãi. Kiểm bằng:

```bash
# chạy trong thư mục lostlink-school/
git status --ignored | grep .env
```

Bạn phải thấy `.env` nằm trong mục ignored, và `.env.example` nằm ngoài mục ấy — file mẫu **phải** được commit, vì nó là tài liệu cho người tiếp theo.

**Việc thứ hai: `prisma/migrations/` phải được commit.** Đây là thư mục mà rất nhiều `.gitignore` sinh tự động cắt nhầm. Không có nó, Vercel không có cách nào dựng lại cấu trúc database. Kiểm bằng `git ls-files prisma/migrations` — bạn phải thấy hai file `migration.sql` và một file `migration_lock.toml`.

**Việc thứ ba: bản dựng chạy được ở máy.** Chạy đúng lệnh mà Vercel sẽ chạy:

```bash
# chạy trong thư mục lostlink-school/
npm run build
```

Định nghĩa của nó là:

```json
// lostlink-school/package.json — trích scripts
    "build": "prisma generate && next build",
```

Nếu lệnh này đỏ ở máy bạn, nó cũng sẽ đỏ trên Vercel, và tìm lỗi trên máy nhanh hơn nhiều. Chú ý một chi tiết: `next build` nghiêm khắc hơn `next dev`. Những cảnh báo type mà chế độ dev cho qua sẽ thành lỗi chặn ở đây. Nếu bạn chưa bao giờ chạy `npm run build`, hãy chạy nó ngay bây giờ chứ đừng để Vercel là nơi phát hiện.

Sau ba việc ấy, đẩy lên:

```bash
# chạy trong thư mục lostlink-school/
git add .
git commit -m "chore: chuan bi deploy lan dau"
git push origin main
```

> **GÕ GÌ, GÕ Ở ĐÂU.** Mọi lệnh trong chương này gõ trong **PowerShell**, đứng ở thư mục gốc dự án `lostlink-school/`. Riêng phần thao tác trên Vercel, Neon và Google Cloud thì làm trên trình duyệt — bạn nên mở ba tab và giữ nguyên chúng suốt chương, vì bạn sẽ chuyển qua lại giữa chúng nhiều lần để chép giá trị từ chỗ này sang chỗ kia.

## 46.3 Bước hai: dựng database trên Neon

Vào `neon.com`, đăng ký bằng tài khoản GitHub. Đăng nhập xong, giao diện đưa bạn tới màn hình tạo project với ba ô cần điền: tên project, phiên bản Postgres, và vùng máy chủ.

Đặt tên `lostlink-school`. Chọn Postgres 17 để khớp với bản đang chạy trên máy — `docker-compose.yml` dùng `postgres:17-alpine`, và tuy Postgres rất ổn định giữa các phiên bản, khớp phiên bản loại bỏ hẳn một biến số.

Vùng máy chủ là lựa chọn đáng cân nhắc. Chọn vùng gần Việt Nam nhất trong danh sách — thường là Singapore. Lý do: mỗi truy vấn database phải đi từ máy chủ Vercel tới máy chủ Neon rồi quay về, và khoảng cách địa lý biến thành độ trễ. Chênh lệch giữa Singapore và một vùng ở Mỹ có thể là hơn một trăm mili giây mỗi truy vấn — và một trang gọi năm truy vấn thì đó là nửa giây người dùng phải chờ thêm, mỗi lần mở trang.

Bấm Create. Sau khoảng vài giây, Neon dựng xong và đưa bạn tới màn hình có chuỗi kết nối.

### Pooled và direct: hai chuỗi, hai công dụng

Đây là chỗ mà người deploy lần đầu hay sai, và cái sai ấy cho ra một thông báo lỗi hoàn toàn không gợi ý được nguyên nhân.

Neon cho bạn **hai** chuỗi kết nối cho cùng một database. Chúng khác nhau ở một đoạn trong tên máy chủ:

```text
# chuỗi POOLED — có "-pooler" trong tên host
postgresql://user:pass@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/lostlink?sslmode=require

# chuỗi DIRECT — không có "-pooler"
postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/lostlink?sslmode=require
```

Khác biệt nằm ở chỗ có một lớp trung gian hay không.

**Chuỗi pooled** đi qua một connection pooler — một chương trình đứng giữa, nhận nhiều kết nối từ ứng dụng rồi ghép chúng lại thành ít kết nối thật tới Postgres. Cần nó vì Postgres giới hạn số kết nối đồng thời, mà mỗi instance serverless của Vercel lại mở kết nối riêng. Khi có nhiều người dùng cùng lúc, số instance tăng lên và không có pooler thì database từ chối với lỗi `too many clients already`.

**Chuỗi direct** nối thẳng tới Postgres, không qua trung gian.

Và đây là quy tắc phải nhớ: **ứng dụng dùng pooled, migration dùng direct**.

Lý do nằm ở cách pooler hoạt động. Để ghép nhiều kết nối thành ít, pooler chạy ở chế độ transaction pooling: nó gán một kết nối thật cho một transaction, xong thì thu lại và đưa cho request khác. Cơ chế ấy làm hỏng bất cứ thứ gì cần giữ trạng thái qua nhiều câu lệnh — và migration thì đầy những thứ như vậy. `prisma migrate deploy` mở một session, khoá bảng migration lại để không ai chạy song song, chạy một loạt lệnh `CREATE TABLE`, `CREATE INDEX`, `CREATE EXTENSION`, rồi ghi lại kết quả. Qua pooler, chuỗi thao tác ấy có thể bị chia cho nhiều kết nối khác nhau, và kết quả là những lỗi rất khó hiểu: khoá không giải phóng được, hoặc migration báo thành công mà bảng không được tạo.

Đặc biệt với dự án này, migration thứ hai có một lệnh mà pooler gần như chắc chắn làm hỏng:

```sql
-- lostlink-school/prisma/migrations/20260828080031_claims_composite_index/migration.sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

Cài extension là thao tác ở mức database, cần quyền và cần một session ổn định.

**Chép cả hai chuỗi ra một file tạm ngay bây giờ.** Bạn sẽ cần chuỗi pooled ở mục 46.5 và chuỗi direct ở mục 46.7. Đừng lưu file ấy trong thư mục dự án — để nó ở Desktop rồi xoá sau khi xong.

> **CHẾ ĐỘ HỎNG.** Ba lỗi kết nối database hay gặp nhất khi deploy, và cách phân biệt chúng. `Can't reach database server`: chuỗi kết nối sai host, hoặc thiếu `?sslmode=require` ở cuối — Neon bắt buộc SSL và từ chối kết nối không mã hoá. `too many clients already` khi hệ thống đang chạy tốt rồi bỗng lỗi vào giờ cao điểm: bạn đang dùng chuỗi direct cho ứng dụng thay vì pooled; đổi `DATABASE_URL` trên Vercel sang chuỗi có `-pooler`. `prisma migrate deploy` treo hoặc báo lỗi khoá: bạn đang chạy migration qua chuỗi pooled; đổi sang chuỗi direct. Ba lỗi này chiếm phần lớn số lần deploy thất bại vì database, và cả ba đều sửa bằng cách đổi đúng một chuỗi.

## 46.4 Bước ba: import repository vào Vercel

Vào `vercel.com`, đăng ký bằng chính tài khoản GitHub đang chứa repository. Đăng nhập xong, bấm **Add New**, chọn **Project**.

Màn hình hiện danh sách repository của bạn. Nếu không thấy repository cần import, bấm dòng **Adjust GitHub App Permissions** và cấp quyền cho Vercel truy cập repository ấy — lần đầu, Vercel chỉ được cấp quyền cho các repository bạn chọn.

Tìm `lostlink-school`, bấm **Import**.

Màn hình cấu hình hiện ra với bốn phần. Ba phần đầu bạn để nguyên, phần thứ tư là phần quan trọng.

**Framework Preset** đã tự nhận là Next.js. Nếu nó hiện "Other", nghĩa là Vercel không tìm thấy `next` trong `package.json` — kiểm xem bạn có chọn đúng repository không.

**Root Directory** để nguyên dấu `./` nếu `package.json` nằm ngay gốc repository. Nếu dự án của bạn nằm trong một thư mục con, bấm Edit và chọn đúng thư mục ấy.

**Build and Output Settings** để nguyên. Vercel tự chạy `npm run build`, tức `prisma generate && next build`. Không cần ghi đè gì.

**Environment Variables** là phần bạn phải điền, và là phần chiếm phần lớn mục tiếp theo.

Đừng bấm Deploy vội. Điền hết biến môi trường trước — nếu deploy trước rồi mới điền, bản dựng đầu tiên chắc chắn thất bại và bạn phải dựng lại.

## 46.5 Bước bốn: mười tám biến môi trường

File `.env.example` là danh sách đầy đủ, và nó là nguồn sự thật:

```bash
# lostlink-school/.env.example
DATABASE_URL="postgresql://lostlink:lostlink@localhost:5433/lostlink?schema=public"
AUTH_SECRET="dev-only-secret-change-me-in-production-0123456789abcdef"
AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_SCHOOL_NAME="Trường THPT Nguyễn Trãi"
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""
UPLOAD_DRIVER="local"
BLOB_READ_WRITE_TOKEN=""
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
SMTP_FROM="LostLink School <no-reply@lostlink.school>"
TELEGRAM_BOT_TOKEN=""
MATCH_MIN_SCORE="0.42"
MATCH_MAX_SUGGESTIONS="8"
DISABLE_RATE_LIMIT=""
```

Đi từng biến một.

### `DATABASE_URL` — bắt buộc

Dán chuỗi **pooled** của Neon vào đây. Đây là chuỗi mà ứng dụng dùng mỗi lần đọc hay ghi dữ liệu.

Code đọc biến này ở một chỗ duy nhất, và nó có kiểm tra rõ ràng:

```ts
// lostlink-school/src/server/db.ts
const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(
    'Thiếu DATABASE_URL. Copy .env.example thành .env rồi điền chuỗi kết nối Postgres.',
  )
}
```

Nếu bạn thấy đúng câu tiếng Việt ấy trong log của Vercel, bạn đã biết chính xác vấn đề.

### `AUTH_SECRET` — bắt buộc, và không được dùng giá trị mẫu

Đây là khoá bí mật mà Auth.js dùng để ký session. Ai có khoá này tự ký được một session giả cho bất kỳ tài khoản nào, kể cả tài khoản admin.

Giá trị trong `.env.example` là `dev-only-secret-change-me-in-production-0123456789abcdef`. Nó nằm trong repository, nghĩa là nó công khai với mọi người đọc được code. Dùng nó trên production là mở cửa cho bất cứ ai đã xem repository.

Sinh một giá trị mới:

```bash
# chạy ở bất kỳ thư mục nào, cần Git Bash trên Windows
openssl rand -base64 32
```

Lệnh này sinh 32 byte ngẫu nhiên rồi mã hoá base64, cho ra một chuỗi khoảng 44 ký tự. Trên Windows, `openssl` đi kèm bộ cài Git — mở Git Bash thay vì PowerShell để có nó. Nếu không có, PowerShell cũng làm được:

```powershell
# chạy ở bất kỳ thư mục nào, trong PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

Chép chuỗi kết quả vào Vercel. Đừng lưu nó ở đâu khác ngoài Vercel và một chỗ an toàn của riêng bạn — và tuyệt đối đừng dán nó vào một tin nhắn, một đoạn chat với trợ lý AI, hay một issue trên GitHub.

### `AUTH_URL` — bắt buộc khi deploy

Địa chỉ thật của trang, bao gồm cả `https://`. Auth.js dùng nó để dựng các URL chuyển hướng trong luồng đăng nhập.

Vấn đề con-gà-quả-trứng: bạn chưa biết địa chỉ vì chưa deploy lần nào. Cách xử lý là để tạm một giá trị, deploy, lấy địa chỉ Vercel cấp, rồi quay lại sửa và deploy lại. Hoặc nếu bạn đã mua tên miền ở Chương 45, điền thẳng tên miền ấy — nó sẽ đúng ngay khi bạn gắn miền ở mục 46.10.

Sai biến này cho ra một triệu chứng rất đặc trưng: đăng nhập bằng Google xong bị đẩy về `localhost` và trang báo không kết nối được.

### `NEXT_PUBLIC_APP_URL` — bắt buộc khi deploy

Cũng là địa chỉ trang, nhưng dùng cho mục đích khác và ở tầng khác.

Tiền tố `NEXT_PUBLIC_` có một ý nghĩa cụ thể trong Next.js: biến này được nhúng vào JavaScript gửi xuống trình duyệt. Nghĩa là nó **công khai** — bất kỳ ai mở DevTools đều đọc được. Đó là lý do không bao giờ được đặt secret vào một biến có tiền tố này.

Trong dự án, nó được đọc ở `src/config/site.ts`:

```ts
// lostlink-school/src/config/site.ts — trích
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
```

Nó dùng để dựng nội dung mã QR và các link trong email. Nếu sai, mã QR bạn in ra và dán lên tường sẽ trỏ về `localhost` — và tờ giấy đã dán thì không sửa lại được bằng cách đổi một biến. Đây là biến đáng kiểm hai lần.

### `NEXT_PUBLIC_SCHOOL_NAME` — không bắt buộc

Tên trường hiện trên giao diện. Mặc định là `Trường THPT Nguyễn Trãi`. Đổi thành tên trường bạn.

### `AUTH_GOOGLE_ID` và `AUTH_GOOGLE_SECRET` — không bắt buộc

Bật đăng nhập bằng Google. Để trống thì nút đăng nhập Google không hoạt động nhưng đăng nhập bằng email và mật khẩu vẫn chạy bình thường. Mục 46.6 hướng dẫn lấy hai giá trị này.

### `UPLOAD_DRIVER` — phải đổi thành `blob`

Mặc định là `local`, tức ghi file vào `public/uploads/`. Như Chương 45 đã giải thích, cách ấy không hoạt động trên Vercel vì hệ thống file của serverless là tạm thời.

Đặt thành `blob`. Code rẽ nhánh tại đúng một dòng:

```ts
// lostlink-school/src/server/services/upload.ts
  if (process.env.UPLOAD_DRIVER === 'blob') {
    const uploaded = await uploadToBlob(filename, processed, 'image/webp')
    return { ...uploaded, width, height, blurDataUrl }
  }
```

### `BLOB_READ_WRITE_TOKEN` — bắt buộc khi dùng blob

Token để ghi vào Vercel Blob. Mục 46.7 hướng dẫn tạo store và lấy token.

Nếu quên, code ném ra một thông báo rõ ràng:

```ts
// lostlink-school/src/server/services/upload.ts
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) throw new UploadError('Chưa cấu hình BLOB_READ_WRITE_TOKEN.')
```

### Năm biến `SMTP_*` — không bắt buộc

Để trống hết cho lần deploy đầu. Như Chương 45 đã bàn, email là kênh phụ và không nên chặn việc đưa hệ thống vào dùng. Để trống thì email được in ra log thay vì gửi đi.

### `TELEGRAM_BOT_TOKEN` — không bắt buộc

Để trống.

### `MATCH_MIN_SCORE` và `MATCH_MAX_SUGGESTIONS` — không bắt buộc

Hai tham số của matching engine, đọc ở một file chỉ chạy được trên server:

```ts
// lostlink-school/src/config/server-rules.ts
export const serverRules = {
  /** Điểm tối thiểu để hệ thống dám gợi ý một cặp ghép nối. */
  matchMinScore: Number(process.env.MATCH_MIN_SCORE ?? 0.42),
  /** Số gợi ý tối đa lưu cho mỗi tin. Nhiều hơn thế chỉ làm người dùng rối. */
  matchMaxSuggestions: Number(process.env.MATCH_MAX_SUGGESTIONS ?? 8),
} as const
```

Để trống thì code dùng mặc định. Điền tường minh cũng được, và nó có một lợi ích thật: sau vài tháng chạy, khi bạn muốn thử hạ ngưỡng từ 0,42 xuống 0,38 để xem có nhiều gợi ý đúng hơn không, bạn đổi một biến trên Vercel và bấm redeploy — không phải sửa code, không phải chờ review.

### `DISABLE_RATE_LIMIT` — để trống, tuyệt đối

Cờ này chỉ dành cho test end-to-end. Để trống trên production.

Kể cả nếu ai đó lỡ tay đặt nó thành `1`, code vẫn an toàn nhờ điều kiện kép:

```ts
// lostlink-school/src/lib/rate-limit.ts
function isDisabled() {
  return process.env.NODE_ENV !== 'production' && process.env.DISABLE_RATE_LIMIT === '1'
}
```

Trên Vercel, `NODE_ENV` luôn là `production` ở bản deploy chính thức, nên vế đầu sai và cờ vô hiệu. Nhưng đừng dựa vào lớp bảo vệ ấy — cứ để trống.

> **ĐÁNH ĐỔI.** Vercel cho bạn đặt biến môi trường khác nhau cho ba môi trường: Production, Preview, và Development. Cách đơn giản nhất là đặt cùng một bộ giá trị cho cả ba, và nó có cái giá rõ ràng: mỗi bản preview của mỗi pull request sẽ ghi vào **database thật**. Một pull request thử nghiệm có thể tạo tin rác trong dữ liệu của trường, hoặc tệ hơn, xoá nhầm thứ gì đó. Cách đúng là tạo một Neon branch riêng cho môi trường Preview và trỏ `DATABASE_URL` của Preview về đó. Cách ấy tốn thêm mười phút cấu hình và một database nữa phải nhớ, đổi lại là bạn không bao giờ phải lo một nhánh code đang thử nghiệm chạm vào dữ liệu thật. Với một hệ thống có người dùng thật, mười phút ấy đáng.

## 46.6 Bước năm: Google OAuth cho production

Bỏ qua mục này nếu bạn chưa dùng đăng nhập Google. Quay lại sau cũng được.

Google OAuth hoạt động dựa trên một danh sách trắng: bạn khai báo trước những địa chỉ mà Google được phép chuyển hướng người dùng về sau khi họ đăng nhập. Nếu địa chỉ thật không nằm trong danh sách ấy, Google từ chối với một thông báo lỗi rất rõ ràng — `redirect_uri_mismatch`.

Vào Google Cloud Console, chọn project của bạn, vào mục APIs & Services, rồi Credentials. Nếu chưa có OAuth client nào, tạo mới với loại **Web application**.

Trong phần **Authorized redirect URIs**, bạn cần **hai** mục, không phải một:

```text
http://localhost:3000/api/auth/callback/google
https://<địa-chỉ-production-của-bạn>/api/auth/callback/google
```

Mục thứ nhất giữ cho việc phát triển ở máy vẫn chạy. Mục thứ hai cho production. Đây là chỗ người ta hay sai: họ sửa mục thứ nhất thành địa chỉ production thay vì thêm mục thứ hai, và từ hôm ấy đăng nhập Google không còn chạy được ở máy nữa.

Đường dẫn `/api/auth/callback/google` là quy ước của Auth.js, không phải thứ bạn tự chọn. Nó phải chép đúng từng ký tự, kể cả không có dấu gạch chéo ở cuối.

Sau khi lưu, Google cho bạn Client ID và Client Secret. Chép chúng vào `AUTH_GOOGLE_ID` và `AUTH_GOOGLE_SECRET` trên Vercel.

Một chi tiết trong cấu hình đáng biết:

```ts
// lostlink-school/src/server/auth.config.ts — trích khối providers
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
```

`allowDangerousEmailAccountLinking: true` cho phép một người đã đăng ký bằng email và mật khẩu sau đó đăng nhập bằng Google với cùng email ấy, và hai lối vào trỏ về cùng một tài khoản. Không có nó, cùng một học sinh sẽ có hai tài khoản riêng biệt tuỳ theo cách đăng nhập — điểm việc tốt bị chia đôi và không ai hiểu vì sao. Chữ `Dangerous` trong tên option là cảnh báo thật: nó chỉ an toàn khi nhà cung cấp OAuth đã xác thực email, và Google thì có làm điều đó.

## 46.7 Bước sáu: tạo Blob store, và chạy migration

### Blob store

Trên Vercel, vào project vừa import, chọn tab **Storage**, bấm **Create Database**, chọn **Blob**. Đặt tên và bấm tạo.

Vercel hỏi có muốn nối store này với project không — chọn có. Khi nối, Vercel **tự thêm** biến `BLOB_READ_WRITE_TOKEN` vào project, nên bạn không phải chép tay. Kiểm lại ở mục Settings, Environment Variables để chắc chắn biến ấy đã có mặt.

Một chi tiết đã được chuẩn bị sẵn trong code: URL của Vercel Blob nằm trên một tên miền riêng, và Next.js chỉ tối ưu ảnh từ những tên miền được khai báo trước:

```ts
// lostlink-school/next.config.ts — trích khối images
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: '**.public.blob.vercel-storage.com' },
    ],
  },
```

Mục thứ nhất cho ảnh đại diện Google; mục thứ hai cho ảnh từ Vercel Blob. Thiếu mục nào thì `next/image` từ chối hiển thị ảnh từ tên miền ấy và ném ra lỗi — một cơ chế bảo vệ, không phải phiền toái: nó ngăn ai đó dùng máy chủ của bạn để tối ưu ảnh cho trang của họ.

### Chạy migration lên database production

Database trên Neon lúc này hoàn toàn trống — không có table nào. Phải chạy migration để dựng cấu trúc.

Đây là thao tác bạn chạy **từ máy mình**, trỏ vào database production, và nó dùng chuỗi **direct** như mục 46.3 đã giải thích.

Cách an toàn nhất là đặt biến môi trường chỉ cho đúng lệnh ấy, không ghi vào file nào:

```bash
# chạy trong thư mục lostlink-school/, trong PowerShell
$env:DATABASE_URL = "postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/lostlink?sslmode=require"
npx prisma migrate deploy
```

Thay chuỗi bằng chuỗi direct của bạn. Biến `$env:` chỉ tồn tại trong cửa sổ PowerShell hiện tại và biến mất khi bạn đóng nó — nên không có nguy cơ nó lẫn vào file `.env` rồi bị commit.

Chú ý lệnh là `migrate deploy` chứ **không** phải `migrate dev`. Khác biệt rất quan trọng:

`prisma migrate dev` dành cho môi trường phát triển. Nó so sánh schema với database, tạo migration mới nếu cần, và — đây là phần nguy hiểm — nó có thể quyết định **xoá và dựng lại** database khi thấy lịch sử migration không khớp. Chạy nó trên production là cách mất toàn bộ dữ liệu trong ba giây.

`prisma migrate deploy` chỉ áp các migration đã có trong `prisma/migrations/`, theo thứ tự, không tạo mới, không xoá gì. Đây là lệnh duy nhất được phép chạm vào production.

Kết quả in ra:

```text
Applying migration `20260828063507_init`
Applying migration `20260828080031_claims_composite_index`

2 migrations applied.
```

Và có một điều **không** được làm: đừng chạy `npm run db:seed` lên database production. Lý do nằm trong chính danh sách kiểm bảo mật của dự án:

> **TỪ HỆ THỐNG THẬT.** Mục A2 trong bảng "Nhóm A — chặn deploy" ở `docs/07-bao-mat.md` ghi: *"Đổi mọi mật khẩu trong seed; không bao giờ chạy `db:seed` trên database thật"*, với lý do: *"`seed.ts` đặt `'lostlink123'` cho cả 24 tài khoản, gồm `admin@lostlink.school`"*. Chạy seed lên production nghĩa là tạo ra một tài khoản quản trị với mật khẩu được ghi công khai trong sách này và trong `README.md`. Database production phải bắt đầu từ trống, và tài khoản admin đầu tiên được tạo qua trang đăng ký rồi nâng quyền bằng tay.

Nhưng database trống hoàn toàn thì hệ thống chưa dùng được: chưa có vị trí nào để chọn khi báo mất đồ, chưa có lớp nào để chọn khi đăng ký. Cách xử lý là viết một script seed riêng cho production, chỉ chứa dữ liệu cấu hình chứ không chứa tài khoản: danh sách phòng học và khu vực thật của trường bạn, danh sách lớp thật. Đó là dữ liệu bạn thu thập được ở Giai đoạn 1 của Chương 48.

## 46.8 Bước bảy: deploy lần đầu và đọc build log

Quay lại màn hình Vercel, kiểm lại một lượt danh sách biến môi trường, rồi bấm **Deploy**.

Màn hình chuyển sang chế độ theo dõi, với một khối log cuộn dần. Bản dựng đi qua bốn giai đoạn, và biết chúng giúp bạn định vị lỗi ngay khi nó xảy ra.

**Giai đoạn một: Cloning repository.** Vercel lấy code từ GitHub. Mất vài giây. Hỏng ở đây nghĩa là vấn đề quyền truy cập repository.

**Giai đoạn hai: Installing dependencies.** Chạy `npm install`. Mất một tới ba phút lần đầu. Ở cuối giai đoạn này, script `postinstall` chạy:

```json
// lostlink-school/package.json — trích scripts
    "postinstall": "prisma generate",
```

Dòng này quan trọng hơn vẻ ngoài của nó. Prisma Client là code được sinh ra, không được commit vào repository, nên nó phải được sinh lại trên mọi máy dựng. Không có `postinstall`, mọi import từ `@/generated/prisma/client` đều thất bại.

**Giai đoạn ba: Building.** Chạy `npm run build`, tức `prisma generate && next build`. Đây là giai đoạn dài nhất và là nơi phần lớn lỗi xuất hiện. Next.js biên dịch TypeScript, dựng từng trang, và với các trang tĩnh thì render sẵn HTML ngay lúc dựng.

**Giai đoạn bốn: Deploying.** Đưa kết quả lên mạng phân phối. Nhanh, hiếm khi hỏng.

### Đọc log khi bản dựng thất bại

Nguyên tắc quan trọng nhất: **tìm lỗi đầu tiên, không phải lỗi cuối cùng**. Log build thường kết thúc bằng một dòng chung chung kiểu `Command "npm run build" exited with 1`, và dòng ấy không nói gì. Nguyên nhân thật nằm ở dòng lỗi đầu tiên, có thể cách đó hàng trăm dòng. Dùng chức năng tìm kiếm trong khối log, tìm chữ `Error` hoặc `Failed`, rồi cuộn lên chỗ đầu tiên.

Bốn lỗi thường gặp nhất ở lần deploy đầu, và cách nhận ra:

**`Type error: ...` kèm đường dẫn file và số dòng.** TypeScript báo lỗi type. Đây là lỗi mà `npm run dev` bỏ qua nhưng `next build` chặn. Sửa ở máy, chạy `npm run build` để xác nhận, rồi push lại. Đây là lý do mục 46.2 bảo bạn chạy build ở máy trước.

**`Thiếu DATABASE_URL. Copy .env.example thành .env rồi điền chuỗi kết nối Postgres.`** Chính câu tiếng Việt từ `src/server/db.ts`. Bạn quên biến `DATABASE_URL`, hoặc đặt nó cho môi trường Preview mà không đặt cho Production. Vào Settings, Environment Variables, kiểm ô đánh dấu môi trường.

**`Module not found: Can't resolve '@/generated/prisma/client'`.** `prisma generate` chưa chạy. Kiểm `postinstall` còn trong `package.json` không, và kiểm `prisma` có nằm trong `devDependencies` không — nếu Vercel chạy với cờ chỉ cài dependencies production, gói `prisma` sẽ vắng mặt.

**`Error: connect ETIMEDOUT` hoặc lỗi kết nối trong lúc dựng.** Một trang nào đó gọi database ngay lúc build. Với dự án này, một số trang cố ý làm vậy để render sẵn — ví dụ trang chủ đọc số liệu thật. Kiểm chuỗi kết nối, và kiểm xem migration đã chạy chưa: dựng một trang truy vấn vào table chưa tồn tại sẽ thất bại.

Khi bản dựng xanh, Vercel hiện một ảnh chụp trang và một địa chỉ dạng `lostlink-school-abc123.vercel.app`. Bấm vào. Nếu trang chủ hiện ra, ba sợi dây ở mục 46.1 đã nối được ít nhất hai.

> **DỪNG LẠI VÀ THỬ.** Ngay sau khi deploy thành công lần đầu, làm ba phép thử này theo thứ tự, mỗi phép kiểm một sợi dây. Một: mở trang chủ và xem dòng số liệu — nếu nó hiện một con số thay vì lỗi, sợi dây database đã nối. Hai: vào `/dang-ky`, tạo một tài khoản thật, đăng nhập — nếu vào được `/toi`, sợi dây `AUTH_SECRET` đã nối. Ba: đăng tin báo mất kèm một ảnh — nếu ảnh hiện lên sau khi gửi, sợi dây Blob đã nối. Ba phép thử mất năm phút và chúng phân biệt được "deploy thành công" với "thật sự chạy được", hai thứ không giống nhau.

## 46.9 Bước tám: gắn tên miền

Nếu bạn đã mua tên miền ở Chương 45, gắn nó bây giờ.

Vào project trên Vercel, Settings, **Domains**. Gõ tên miền, bấm **Add**.

Vercel hiện ra các bản ghi DNS cần tạo. Với tên miền gốc, thường là một bản ghi `A`. Với `www`, thường là `CNAME`. Chép **chính xác** giá trị Vercel hiện ra — không chép từ hướng dẫn trên mạng, vì các giá trị này thay đổi.

Vào trang quản lý DNS của nhà đăng ký, tạo đúng các bản ghi ấy, lưu, rồi chờ. Vercel tự kiểm lại định kỳ và chuyển trạng thái sang hợp lệ khi DNS đã lan tới. Chứng chỉ HTTPS được cấp tự động sau đó.

Ba việc **bắt buộc** làm sau khi tên miền hoạt động, và quên bất kỳ việc nào cũng gây một triệu chứng khó hiểu:

**Một, cập nhật `AUTH_URL`** thành `https://ten-mien-cua-ban`. Không cập nhật, luồng đăng nhập vẫn chuyển hướng về địa chỉ `.vercel.app` cũ.

**Hai, cập nhật `NEXT_PUBLIC_APP_URL`** thành cùng giá trị. Không cập nhật, mã QR sinh ra vẫn trỏ về địa chỉ cũ — và nếu bạn đã in chúng, đó là một chồng giấy phải in lại.

**Ba, thêm redirect URI mới vào Google Cloud Console:** `https://ten-mien-cua-ban/api/auth/callback/google`. Giữ lại cả URI `.vercel.app` cũ và URI `localhost` — danh sách này chứa được nhiều mục, và giữ hết thì mọi lối vào đều chạy.

Sau khi đổi hai biến môi trường, phải **redeploy** để chúng có hiệu lực. Biến môi trường được nhúng vào bản dựng, không đọc lại lúc chạy. Vào tab Deployments, bấm vào bản mới nhất, chọn menu ba chấm, **Redeploy**.

## 46.10 Preview deployment: mỗi pull request một bản riêng

Đây là tính năng khiến việc dùng Vercel đáng giá hơn hẳn một máy chủ tự thuê, và nó hoạt động mà bạn không phải cấu hình gì.

Cơ chế: mỗi lần bạn push một branch không phải `main`, Vercel dựng một bản riêng và cấp cho nó một địa chỉ riêng. Nếu branch ấy có pull request, Vercel tự bình luận vào pull request kèm link.

Thử ngay:

```bash
# chạy trong thư mục lostlink-school/
git checkout -b thu/doi-mau-nut
```

Sửa một thứ nhìn thấy được — đổi màu một cái nút chẳng hạn — rồi:

```bash
# chạy trong thư mục lostlink-school/
git add .
git commit -m "style: doi mau nut chinh o trang chu"
git push origin thu/doi-mau-nut
```

Vào GitHub, mở pull request. Sau một hai phút, Vercel bình luận vào pull request với một link preview. Mở link ấy: bạn thấy toàn bộ hệ thống với thay đổi của mình, chạy thật, trên Internet.

Giá trị thật của nó lộ ra khi có người khác tham gia. Bạn gửi link cho thầy giáo hướng dẫn hoặc cho bạn cùng nhóm, họ mở trên điện thoại của họ và nói "chỗ này chữ hơi nhỏ" — không cần cài gì, không cần Docker, không cần hiểu Git. Với một dự án phải trình bày cho người không làm kỹ thuật, đây là công cụ hữu ích nhất trong cả chương.

Hai điều cần biết về preview.

**Nó công khai.** Ai có link đều mở được. Gói Hobby không cho đặt mật khẩu bảo vệ preview. Đừng gửi link preview vào một nhóm chat lớn nếu bản ấy nối vào database thật.

**Nó dùng biến môi trường của môi trường Preview.** Nếu bạn để cùng giá trị với Production, preview ghi vào database thật. Đây là lý do hộp ĐÁNH ĐỔI ở mục 46.5 đề nghị tạo một Neon branch riêng.

## 46.11 Rollback: quay về bản trước trong ba mươi giây

Một ngày nào đó bạn sẽ deploy một thay đổi và phát hiện nó làm hỏng thứ gì đó quan trọng. Lúc ấy phản xạ sai là mở code ra sửa vội. Phản xạ đúng là **quay về bản trước trước đã**, rồi bình tĩnh sửa.

Vercel giữ mọi bản deploy trước đó, và mỗi bản vẫn còn sống ở địa chỉ riêng của nó. Rollback là chuyển tên miền production sang trỏ về một bản cũ:

Vào tab **Deployments**, tìm bản deploy cuối cùng còn tốt — cột thời gian và commit message giúp bạn nhận ra. Bấm menu ba chấm bên phải, chọn **Promote to Production** (ở một số giao diện là **Rollback**). Xác nhận.

Sau khoảng vài chục giây, địa chỉ production trỏ về bản cũ. Không cần dựng lại, vì bản ấy đã dựng xong từ trước.

Nhưng có một giới hạn rất quan trọng phải hiểu rõ: **rollback chỉ quay ngược code, không quay ngược database**.

Nếu bản deploy hỏng chỉ đổi giao diện hoặc logic, rollback giải quyết trọn vẹn. Nếu nó kèm một migration đã chạy — thêm một cột, đổi một kiểu dữ liệu, xoá một table — thì database vẫn ở cấu trúc mới trong khi code đã quay về bản cũ. Kết quả có thể tệ hơn cả lỗi ban đầu.

Từ đó ra một quy tắc đáng nhớ: **tách migration ra khỏi thay đổi code khi có thể**. Deploy migration trước, xác nhận hệ thống cũ vẫn chạy bình thường với cấu trúc mới, rồi mới deploy code dùng cấu trúc ấy. Cách này gọi là expand-and-contract, và nó biến mọi bản deploy thành bản rollback được.

## 46.12 Checklist trước khi mở cho người thật

Mọi thứ ở trên là kỹ thuật. Mục này là trách nhiệm.

Từ giây phút một học sinh thật đăng tin thật, hệ thống này giữ dữ liệu của một người chưa thành niên: họ tên, lớp, số điện thoại, ảnh đồ vật, và nhật ký ai đã xem gì. Danh sách dưới đây lấy từ mục "Danh sách bắt buộc trước khi chạy thật" trong `docs/07-bao-mat.md`, nhóm A — nhóm mà tài liệu ấy gọi là "chặn deploy".

| # | Việc | Vì sao chặn |
|---|---|---|
| A1 | Đổi `AUTH_SECRET`, sinh bằng `openssl rand -base64 32` | Giá trị trong `.env.example` là công khai với mọi người đọc repository |
| A2 | Đổi mọi mật khẩu trong seed; không bao giờ chạy `db:seed` trên database thật | `seed.ts` đặt `'lostlink123'` cho cả 24 tài khoản, gồm `admin@lostlink.school` |
| A3 | Viết `middleware.ts` | `PROTECTED_PREFIXES` và callback `authorized` đã sẵn sàng và chưa bao giờ chạy |
| A4 | Bật HTTPS và thêm `Strict-Transport-Security` | Session cookie đi qua HTTP thì mọi thứ ở trên vô nghĩa |
| A5 | Siết `canSeeContact`, rút gọn `contactName` | `hasConfirmedMatch` đang mở số điện thoại cho mọi người đã đăng nhập chứ không chỉ hai bên trong cặp |
| A6 | Kiểm quyền cho `previewMatchesAction` | Action duy nhất không có bước kiểm quyền nào |
| A7 | Thông báo cho phụ huynh và ban giám hiệu | Nêu rõ thu thập gì, ai xem được, giữ bao lâu, xoá thế nào |

Trạng thái hiện tại của bảy mục này trong bản code bạn đang có:

**A1 — bạn vừa làm ở mục 46.5.** Nếu bạn bỏ qua và dùng giá trị mẫu, quay lại làm ngay bây giờ.

**A2 — bạn vừa làm ở mục 46.7.** Database production bắt đầu từ trống.

**A3 đã xong, nhưng dưới một tên khác.** Tài liệu bảo mật viết trước khi Next.js 16 đổi quy ước, nên nó nói `middleware.ts`. File tương ứng trong code hiện tại là `src/proxy.ts`:

```ts
// lostlink-school/src/proxy.ts — phần mở đầu
/**
 * src/proxy.ts — lớp chạy trước mọi request.
 *
 * Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts`. Tên cũ vẫn chạy
 * nhưng kèm cảnh báo, nên dự án này dùng tên mới.
 */
```

Việc cần làm không phải viết lại nó mà là **kiểm chứng nó đang chạy trên production**: mở một cửa sổ ẩn danh, vào `https://ten-mien/admin`, và xác nhận bạn bị đẩy sang trang đăng nhập.

**A4 — Vercel bật HTTPS tự động**, nên nửa đầu đã xong. Nửa sau — header `Strict-Transport-Security` — chưa có trong `next.config.ts`. Bốn header đang được đặt là:

```ts
// lostlink-school/next.config.ts — trích khối headers
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(self), interest-cohort=()',
          },
        ],
```

Thêm `Strict-Transport-Security` vào danh sách này là một dòng, và nó bảo trình duyệt từ nay chỉ nói chuyện với tên miền của bạn qua HTTPS. Chỉ thêm sau khi tên miền đã chạy HTTPS ổn định, vì header này có hiệu lực kéo dài và khó rút lại.

**A5 và A6** là hai mục cần đọc lại code và sửa. Chúng nằm ngoài phạm vi chương này nhưng nằm trong phạm vi trách nhiệm của bạn — mở `docs/07-bao-mat.md` mục 9 và mục 3, làm theo, rồi chạy lại bộ e2e để xác nhận không hỏng gì.

**A7 là việc không viết được bằng code.** Chương 48 sẽ nói cụ thể cách trình bày với nhà trường, và mẫu tờ trình ở đó có sẵn phần này.

Ngoài bảy mục ấy, thêm ba phép kiểm cuối cùng ngay trên production trước khi gửi link cho ai:

Kiểm rằng **rate limit thật sự đang chạy**. Mở cửa sổ ẩn danh, thử đăng nhập sai mật khẩu chín lần liên tiếp. Từ lần thứ chín, hệ thống phải báo `Bạn thao tác hơi nhanh. Thử lại sau...`. Nếu nó không báo, biến `DISABLE_RATE_LIMIT` đã lọt lên production.

Kiểm rằng **số điện thoại được che với khách vãng lai**. Mở một trang chi tiết tin ở cửa sổ ẩn danh và tìm bằng mắt xem có chuỗi mười chữ số nào không. Đây chính là phép kiểm mà test e2e làm bằng dòng `expect(body).not.toMatch(/\b0\d{9}\b/)`.

Kiểm rằng **nhật ký thao tác đang ghi**. Tạo một tin thử, rồi vào `/admin/audit` xem có dòng mới không. Nếu không, `audit()` đang thất bại im lặng — nó cố ý bắt lỗi để không làm hỏng nghiệp vụ, nên nó không tự báo.

## 46.13 Tự kiểm tra

Trả lời không nhìn lại sách. Câu nào phải mở lại, đọc lại đúng mục đó.

Kể ba sợi dây nối ba mảnh của hệ thống trên production, và với mỗi sợi nói biến môi trường nào phụ trách nó.

Neon cho hai chuỗi kết nối cho cùng một database. Phân biệt chúng bằng dấu hiệu nào trong chuỗi, và giải thích vì sao `prisma migrate deploy` bắt buộc dùng chuỗi direct.

Vì sao `prisma/migrations/` phải được commit, còn `.env` thì không? Nêu hậu quả cụ thể của việc làm ngược lại với từng file.

`AUTH_SECRET` trong `.env.example` là một giá trị có thật, chạy được. Giải thích vì sao dùng nó trên production là một lỗ hổng, và mô tả chính xác kẻ tấn công làm được gì với nó.

Phân biệt `AUTH_URL` và `NEXT_PUBLIC_APP_URL`: chúng thường có cùng giá trị nhưng dùng cho hai việc khác nhau. Nêu triệu chứng riêng khi mỗi biến bị sai.

Tiền tố `NEXT_PUBLIC_` có nghĩa gì trong Next.js? Giải thích vì sao không bao giờ được đặt secret vào một biến có tiền tố ấy.

Trong Google Cloud Console, bạn cần hai redirect URI chứ không phải một. Kể hai URI đó, và nêu hậu quả của việc sửa URI cũ thay vì thêm URI mới.

Phân biệt `prisma migrate dev` và `prisma migrate deploy`. Cái nào được phép chạy trên production, và cái kia làm gì nguy hiểm?

Vì sao không được chạy `npm run db:seed` lên database production? Trích lý do từ tài liệu bảo mật của dự án, và nói database production nên bắt đầu bằng dữ liệu gì.

Bản dựng thất bại và dòng cuối log ghi `Command "npm run build" exited with 1`. Nêu nguyên tắc đọc log, và kể bốn lỗi thường gặp nhất ở lần deploy đầu kèm dấu hiệu nhận ra từng lỗi.

Rollback trên Vercel quay được code về bản cũ nhưng không quay được một thứ. Thứ đó là gì, và quy tắc nào giúp bạn tránh rơi vào tình huống rollback không cứu được?

Mục A3 trong checklist bảo mật nói "Viết `middleware.ts`" nhưng file đó không tồn tại trong code. Giải thích vì sao đây không phải một mục còn thiếu, và nói việc bạn thật sự cần làm cho mục này.

## 46.14 Prompt cho chương này

### Prompt 1 — Rà soát danh sách biến môi trường trước khi deploy

```text
# ROLE
Ban la mot DevOps engineer chuyen ra soat cau hinh truoc khi deploy,
tap trung vao nhung bien moi truong thieu hoac dat sai gia tri.

# CONTEXT
Du an: LostLink School, Next.js 16 App Router, Prisma 7 + PostgreSQL,
Auth.js v5. Deploy len Vercel, database o Neon, anh o Vercel Blob.
He thong giu du lieu ca nhan cua hoc sinh chua thanh nien:
ho ten, lop, so dien thoai, anh do vat.

Duoi day la file .env.example — danh sach day du cac bien:

<<<DAN NOI DUNG .env.example VAO DAY>>>

Duoi day la danh sach bien toi da dat tren Vercel (chi TEN bien va
mo ta ngan gia tri, KHONG dan gia tri that):

<<<DAN DANH SACH TEN BIEN DA DAT VAO DAY>>>

# GOAL
Chi ra bien nao con thieu, bien nao dat sai voi moi truong production,
va bien nao nguy hiem neu dat sai. Ket qua cuoi cung la mot danh sach
viec can lam truoc khi bam Deploy.

# CONSTRAINTS
- KHONG yeu cau toi dan gia tri that cua bat ky bien nao. Neu can biet
  gia tri, hoi mot cau CO/KHONG thay vi doi gia tri.
- Chi noi ve cac bien co trong .env.example; khong de xuat bien moi
  tru khi nen tang bat buoc.
- Khong de xuat cong cu quan ly secret nao khac.

# RULES
1. Chia phat hien thanh ba nhom: THIEU (deploy se hong),
   SAI VOI PRODUCTION (deploy chay nhung hanh vi sai),
   va NGUY HIEM (co lo hong bao mat).
2. Voi moi bien, ghi ro: hau qua neu de sai, va cach kiem chung sau
   khi deploy (mot thao tac cu the tren trinh duyet).
3. Voi bien co tien to NEXT_PUBLIC_, noi ro no duoc nhung vao
   JavaScript gui xuong trinh duyet va kiem xem co secret nao bi dat
   nham vao do khong.
4. Neu mot bien de trong la dung, noi ro thay vi bao cao la thieu.

# OUTPUT
Ba nhom theo RULES 1, moi phat hien toi da 3 dong.
Cuoi cung mot checklist ngan cac thao tac kiem chung sau deploy.
Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Toi co doi gia tri that cua bien nao khong?
- [ ] Toi co bao cao nham mot bien ma de trong la dung khong?
- [ ] Moi phat hien co kem cach kiem chung tren trinh duyet khong?
- [ ] Toi da kiem cac bien NEXT_PUBLIC_ xem co secret nao lot vao chua?
```

**Vì sao prompt này viết như vậy.** Dòng đầu CONSTRAINTS là dòng bảo vệ bạn, không phải bảo vệ mô hình: một trợ lý AI hỏi "cho tôi xem giá trị `AUTH_SECRET` của bạn để kiểm tra" nghe rất hợp lý trong ngữ cảnh, và dán nó vào là mất khoá ký session. Prompt được thiết kế để làm việc chỉ với **tên** biến, và điều đó đủ để phát hiện phần lớn vấn đề. RULES số 4 chống lại một chế độ hỏng cụ thể của mô hình khi rà soát cấu hình: nó thấy một ô trống và báo là thiếu, trong khi năm biến `SMTP_*` để trống là quyết định có chủ đích ở Chương 45. Không có dòng ấy, bạn nhận về một danh sách mười mục trong đó sáu mục là báo động giả, và một danh sách như vậy thì bạn sẽ lướt qua. RULES số 2 buộc mỗi phát hiện phải kèm một thao tác kiểm chứng trên trình duyệt, biến kết quả từ "hãy tin tôi" thành thứ bạn tự xác minh được trong ba mươi giây.

### Prompt 2 — Chẩn đoán một bản dựng thất bại

```text
# ROLE
Ban la nguoi doc build log cua Vercel va chi ra nguyen nhan goc.
Ban khong sua code ho; ban chi ra cho hong va cach sua.

# CONTEXT
Du an LostLink School. Next.js 16 App Router, React 19,
TypeScript 5.9 strict, Prisma 7 sinh client vao src/generated/prisma,
Tailwind CSS 4. Deploy tren Vercel, database Neon.
Lenh build: "prisma generate && next build".
Co script postinstall: "prisma generate".
Mot so trang truy van database ngay luc build de render san HTML.

Duoi day la toan bo build log:

<<<DAN BUILD LOG VAO DAY>>>

# GOAL
Xac dinh nguyen nhan goc lam ban dung that bai, va de xuat cach sua.

# CONSTRAINTS
- Phai bat dau tu dong loi DAU TIEN trong log, khong phai dong cuoi.
  Dong cuoi thuong chi la "exited with 1" va khong noi gi.
- Chi dua tren log duoc dan; khong doan them ve code khong xuat hien.
- KHONG de xuat tat kiem tra type hoac them "ignoreBuildErrors" de
  cho qua loi. Neu nghi toi da nghi den cach do, noi thang la khong nen.
- Khong de xuat doi nen tang deploy.

# RULES
1. Trinh bay theo thu tu: dong loi dau tien (trich nguyen van),
   nguyen nhan goc, cach sua, cach xac minh o may truoc khi push lai.
2. Neu log cho thay nhieu loi doc lap, xu ly tung loi rieng va noi ro
   loi nao che mat loi nao.
3. Neu nguyen nhan la mot bien moi truong, noi ro bien nao va moi truong
   nao (Production / Preview / Development).
4. Neu log khong du de ket luan, ghi ro can them gi.

# OUTPUT
Danh sach co danh so theo RULES 1, moi muc toi da 6 dong.
Neu can sua code, chi tra ve nhung dong doi.
Khong tom tat lai log.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Toi co bat dau tu dong loi dau tien khong?
- [ ] Toi co de xuat tat kiem tra type de cho qua khong?
- [ ] Moi cach sua co kem cach xac minh o may truoc khi push khong?
- [ ] Toi co doan ve code khong xuat hien trong log khong?
```

**Vì sao prompt này viết như vậy.** Dòng đầu CONSTRAINTS mã hoá đúng nguyên tắc đọc log ở mục 46.8, và nó cần thiết vì mô hình có xu hướng bám vào phần cuối của đoạn văn bản được đưa vào — mà phần cuối của build log lại là phần vô dụng nhất. Dòng thứ ba là dòng quan trọng nhất về mặt hậu quả lâu dài: khi gặp một lỗi type chặn build, cách sửa nhanh nhất là thêm `typescript: { ignoreBuildErrors: true }` vào `next.config.ts`, và mô hình rất hay đề xuất cách đó vì nó đúng là làm build xanh. Nó cũng vô hiệu hoá toàn bộ giá trị của TypeScript strict trong dự án, và từ hôm ấy mọi lỗi type đi thẳng lên production. Yêu cầu "cách xác minh ở máy trước khi push lại" ở RULES số 1 chống lại vòng lặp sửa mò: mỗi lần push để thử là bốn phút chờ build, còn chạy `npm run build` ở máy cho câu trả lời trong một phút.

### Prompt 3 — Sinh script seed cho database production

```text
# ROLE
Ban la mot backend engineer viet script khoi tao du lieu cau hinh cho
mot he thong sap chay that trong truong hoc.

# CONTEXT
Du an LostLink School. Prisma 7, PostgreSQL 17 tren Neon.
Database production hien dang TRONG hoan toan (chi co cau truc, khong
co du lieu). Khong duoc chay prisma/seed.ts co san, vi file do tao
24 tai khoan voi mat khau chung 'lostlink123', trong do co tai khoan
quan tri.

He thong can san mot so du lieu cau hinh moi dung duoc:
  - Location: cac phong hoc va khu vuc that cua truong
  - SchoolClass: cac lop that cua truong
  - Badge: danh sach huy hieu (chi tieu returned_count, found_count, points)

Enum LocationType: CLASSROOM, CORRIDOR, STAIRCASE, LAB, LIBRARY,
CANTEEN, GYM, YARD, OFFICE, TOILET, GATE, PARKING, OTHER.

Duoi day la schema that:

<<<DAN PHAN Location, SchoolClass, Badge TRONG schema.prisma VAO DAY>>>

Duoi day la danh sach phong va lop that cua truong toi:

<<<DAN DANH SACH PHONG VA LOP VAO DAY>>>

# GOAL
Viet mot script prisma/seed-production.ts chi tao du lieu cau hinh
tren, KHONG tao tai khoan nao.

# CONSTRAINTS
- TUYET DOI khong tao User, khong tao Account, khong tao mat khau nao.
- Script phai chay lai duoc nhieu lan ma khong tao ban ghi trung
  (dung upsert theo mot khoa duy nhat).
- Khong dung du lieu gia; chi dung danh sach that toi da dan.
- Khong xoa du lieu co san trong bat ky bang nao.
- TypeScript, chay bang tsx, dung PrismaClient voi adapter @prisma/adapter-pg
  giong src/server/db.ts.

# RULES
1. Dau file, mot comment tieng Viet giai thich file nay khac
   prisma/seed.ts o cho nao va vi sao ton tai.
2. Moi upsert dung mot khoa duy nhat co that trong schema; neu schema
   khong co khoa duy nhat phu hop, noi ro thay vi tu nghi ra.
3. In ra so ban ghi da tao va da cap nhat khi chay xong.
4. Neu danh sach toi dan thieu truong bat buoc theo schema, noi ro
   truong nao thieu thay vi dien gia tri mac dinh.

# OUTPUT
Mot khoi code TypeScript, dong dau tien la comment
"// lostlink-school/prisma/seed-production.ts".
Sau do toi da 5 dong ghi chu ve cach chay.
Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Script co tao User hoac mat khau nao khong?
- [ ] Chay hai lan lien tiep co tao ban ghi trung khong?
- [ ] Moi upsert co dung khoa duy nhat co that trong schema khong?
- [ ] Toi co tu bia du lieu nao khong co trong danh sach da dan khong?
- [ ] Co lenh xoa du lieu nao khong?
```

**Vì sao prompt này viết như vậy.** Dòng đầu CONSTRAINTS viết in hoa vì nó là toàn bộ lý do prompt này tồn tại: mục A2 của checklist bảo mật cấm chạy seed có tài khoản lên production, và một mô hình được yêu cầu "viết script seed" sẽ mặc định tạo cả tài khoản admin vì đó là thứ mọi script seed đều làm. Yêu cầu dùng `upsert` ở dòng thứ hai giải quyết một vấn đề vận hành thật: bạn sẽ chạy script này nhiều lần — lần đầu để khởi tạo, rồi mỗi lần trường có thêm phòng mới hoặc lớp mới — và một script chỉ dùng được một lần thì lần thứ hai bạn phải sửa tay. RULES số 2 chặn một lỗi tinh vi: mô hình có thể `upsert` theo một trường không có ràng buộc duy nhất, và Prisma sẽ báo lỗi type hoặc tệ hơn là tạo bản ghi trùng. Còn RULES số 4 cùng dòng thứ tư của EVALUATION chống lại thói quen điền giá trị mặc định cho những trường bạn không cung cấp — với dữ liệu vị trí của một trường học thật, một toạ độ bản đồ bịa ra sẽ đặt phòng A203 vào giữa sân bóng, và không ai phát hiện cho tới khi nhìn trang `/ban-do`.

## 46.15 Nếu bị kẹt

Vercel không thấy repository của bạn trong danh sách import. Bấm **Adjust GitHub App Permissions** và cấp quyền cho repository ấy. Nếu repository thuộc một organization, quản trị viên của organization phải phê duyệt trước.

Build thất bại ngay ở bước cài đặt với `npm ERR! ... peer dependency`. Bạn có `package-lock.json` không khớp với `package.json`. Ở máy, xoá `node_modules` và `package-lock.json`, chạy lại `npm install`, commit file lock mới.

`PrismaClientInitializationError` lúc build. Prisma không kết nối được database trong lúc dựng. Ba nguyên nhân: `DATABASE_URL` chưa đặt cho môi trường đang dựng, chuỗi thiếu `?sslmode=require`, hoặc migration chưa chạy nên table chưa tồn tại. Kiểm theo đúng thứ tự đó.

`prisma migrate deploy` báo `P3005: The database schema is not empty`. Database đã có table nhưng không có bảng lịch sử migration của Prisma. Xảy ra khi bạn đã dùng `prisma db push` trước đó. Cách xử lý sạch nhất với một database production còn trống: xoá schema và chạy lại `migrate deploy` từ đầu.

Đăng nhập Google trả về `redirect_uri_mismatch`. Địa chỉ bạn đang mở không nằm trong danh sách redirect URI. Đọc kỹ thông báo lỗi của Google — nó in ra chính xác URI mà nó nhận được. Chép nguyên chuỗi ấy vào Google Cloud Console.

Đăng nhập xong bị đẩy về `localhost:3000`. `AUTH_URL` vẫn còn giá trị cũ. Sửa trên Vercel rồi **redeploy** — chỉ sửa biến thôi thì chưa đủ.

Ảnh upload báo `Chưa cấu hình BLOB_READ_WRITE_TOKEN.` Blob store chưa được nối vào project, hoặc đã nối nhưng biến chỉ được đặt cho môi trường Preview. Vào Settings, Environment Variables, kiểm ô đánh dấu Production.

Ảnh tải lên thành công nhưng không hiện. `next/image` từ chối tên miền chưa khai báo. Kiểm `remotePatterns` trong `next.config.ts` có mục `**.public.blob.vercel-storage.com` không, và kiểm URL thật của ảnh trong DevTools có khớp mẫu ấy không.

Tên miền đã trỏ đúng nhưng Vercel vẫn báo Invalid Configuration. Nhà đăng ký của bạn đang dùng máy chủ DNS riêng chứ không dùng cái bạn vừa sửa. Kiểm mục nameserver trong trang quản lý tên miền.

Trang chạy được nhưng rất chậm, mỗi lần mở mất vài giây. Kiểm hai thứ: vùng máy chủ Neon có gần vùng của Vercel không, và bạn có đang dùng chuỗi direct thay vì pooled cho `DATABASE_URL` không. Cả hai đều cho ra cùng triệu chứng.

Nếu vẫn không gỡ ra được, có một cách thu hẹp luôn dùng được: vào tab Deployments, mở bản deploy đang lỗi, chuyển sang tab **Runtime Logs**, rồi thao tác lại trên trang. Log runtime hiện ra ngay theo thời gian thực, và trong phần lớn trường hợp exception thật đã nằm sẵn ở đó — với đúng thông báo tiếng Việt mà bạn đã viết trong code.

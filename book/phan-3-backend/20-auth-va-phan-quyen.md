# Chương 20 — Auth.js v5: biết bạn là ai, và biết bạn được làm gì

> **Sau chương này bạn làm được gì**
> - Phân biệt authentication và authorization, và chỉ ra trong LostLink chỗ nào làm việc nào
> - Giải thích vì sao cấu hình Auth.js bị tách làm hai file, và điều gì xảy ra nếu gộp lại
> - Lấy được Client ID và Client secret của Google OAuth từ Google Cloud Console, và điền chúng vào `.env`
> - Viết Credentials provider với bcrypt, và nói được vì sao nó bắt buộc `strategy: 'jwt'`
> - Chỉ ra dòng code chống timing attack trong `authorize`, và giải thích nó cho một người không biết code
> - Đọc và viết callback `jwt` và `session`, hiểu dữ liệu đi từ database vào token rồi ra `session.user` như thế nào
> - Dùng declaration merging trong `next-auth.d.ts` để `session.user.role` không còn là lỗi TypeScript
> - Gọi `requireUser`, `requireRole`, `hasRole`, `canEditItem` đúng chỗ trong Server Action và trong component
> - Nói được vì sao `proxy.ts` cố ý **không** kiểm tra role, và chỗ nào kiểm thay nó
>
> **Bạn cần có trước:** Chương 18 (database và Prisma chạy được), Chương 19 (đã có 24 tài khoản trong database), một tài khoản Google bất kỳ.   **Thời gian ước lượng:** 260 phút

Cổng trường có hai người đứng. Người thứ nhất nhìn thẻ học sinh và đối chiếu ảnh với mặt bạn — công việc của người này là trả lời một câu hỏi duy nhất: *bạn có đúng là người ghi trên thẻ không?* Người thứ hai đứng trước cửa phòng hội đồng, và câu hỏi của họ khác hẳn: *người này có được vào đây không?* Người thứ hai không cần kiểm lại ảnh; họ tin kết quả của người thứ nhất, và chỉ quan tâm tới dòng chữ "Học sinh" hay "Giáo viên" in dưới ảnh.

Hai câu hỏi ấy có hai cái tên. **Authentication** — xác thực — trả lời "bạn là ai". **Authorization** — phân quyền — trả lời "bạn được làm gì". Chúng hay bị gộp làm một khi nói chuyện, và tách chúng ra là việc đầu tiên phải làm khi viết code, vì chúng hỏng theo hai kiểu khác nhau và được sửa ở hai chỗ khác nhau.

Chương này dựng cả hai. Phần authentication dùng Auth.js phiên bản 5 — thư viện đăng nhập phổ biến nhất của hệ sinh thái Next.js, trước đây có tên NextAuth.js. Phần authorization là bốn hàm ngắn tự viết trong `src/server/session.ts`, và bốn hàm ấy được gọi ở đầu mọi Server Action trong dự án.

Có một cạm bẫy đáng nói ngay từ đầu. Auth.js v5 là bản viết lại khá nhiều so với v4, và cách cấu hình đổi hẳn: v4 đặt mọi thứ trong `pages/api/auth/[...nextauth].ts` và export một object; v5 gọi một hàm `NextAuth()` rồi lấy ra `handlers`, `auth`, `signIn`, `signOut`. Hầu hết bài hướng dẫn trên mạng vẫn viết cho v4, và mã AI sinh ra cũng vậy. Nếu bạn thấy một ví dụ có `getServerSession(authOptions)`, đó là v4 — đừng chép.

---

## 20.1 Ba file, và một sơ đồ để giữ trong đầu

Phần authentication của LostLink nằm ở ba file, cộng một file khai báo type và một file chạy trước mọi request.

```text
src/server/auth.config.ts   cấu hình KHÔNG chạm database  ── edge-safe
        ▲                                                      │
        │ import                                               │ import
        │                                                      ▼
src/server/auth.ts          cấu hình đầy đủ            src/proxy.ts
   + PrismaAdapter                                    chạy ở Edge Runtime
   + Credentials provider                             trước mọi request
        │
        │ export { handlers, auth, signIn, signOut }
        ▼
src/app/api/auth/[...nextauth]/route.ts   →  /api/auth/*
src/server/session.ts                     →  requireUser, requireRole, …
```

*Mũi tên đi từ file bị import tới file import nó. Chú ý `proxy.ts` chỉ với tới `auth.config.ts` chứ không chạm `auth.ts` — toàn bộ Mục 20.3 giải thích vì sao ranh giới ấy bắt buộc phải có.*

File cuối cùng trong chuỗi chỉ có hai dòng thật:

```ts
// src/app/api/auth/[...nextauth]/route.ts
import { handlers } from '@/server/auth'

export const { GET, POST } = handlers
```

`[...nextauth]` là catch-all segment — một quy ước đặt tên thư mục của Next.js khiến route khớp với mọi đường dẫn con phía sau. Nhờ vậy toàn bộ endpoint của Auth.js (`/api/auth/signin`, `/api/auth/callback/google`, `/api/auth/session`, `/api/auth/csrf`, `/api/auth/signout`) đều đi qua đúng file này. Bạn không phải viết một dòng nào cho chúng.

---

## 20.2 Vì sao cấu hình bị tách làm hai file

Đây là quyết định kiến trúc quan trọng nhất chương, và cũng là chỗ mà một người chép code từ hướng dẫn sẽ gộp lại rồi mất nửa ngày.

Next.js chạy code ở hai môi trường khác nhau. Phần lớn code chạy ở **Node runtime** — Node.js đầy đủ, có filesystem, có TCP socket, chạy được mọi package npm. Nhưng `middleware` (trong Next 16 đổi tên thành `proxy`) chạy ở **Edge Runtime**: một môi trường JavaScript rút gọn, thiết kế để khởi động trong vài mili giây và chạy ở máy chủ gần người dùng nhất về mặt địa lý. Cái giá của tốc độ ấy là Edge Runtime không có `fs`, không mở được TCP socket, và không chạy được mã máy biên dịch sẵn.

Prisma cần TCP socket để nói chuyện với PostgreSQL. `bcryptjs` là JavaScript thuần nhưng `PrismaAdapter` thì kéo theo cả Prisma Client. Kết quả: bất cứ file nào import `auth.ts` cũng kéo theo Prisma, và bất cứ file nào ở Edge Runtime import Prisma cũng thất bại lúc build.

Cách giải là tách phần cấu hình không chạm database ra một file riêng.

```ts
// src/server/auth.config.ts
/**
 * src/server/auth.config.ts
 *
 * Phần cấu hình Auth.js **không chạm database**. Tách ra vì middleware chạy
 * ở Edge Runtime, nơi không có `pg` và không có Prisma. Middleware import
 * file này; còn `auth.ts` (chạy ở Node) import lại nó rồi thêm adapter và
 * provider Credentials.
 */

import type { NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'
```

Chú ý `import type` ở dòng đầu: từ khoá `type` nói với TypeScript rằng chỉ lấy kiểu, không lấy giá trị, nên dòng ấy biến mất hoàn toàn sau khi biên dịch và không kéo theo gì vào bundle.

Google provider nằm được ở file này vì nó chỉ là một object mô tả: URL để chuyển hướng tới, URL nhận kết quả về, cách đọc profile Google trả về. Không có bước nào cần database. Credentials provider thì ngược lại — nó phải tra email trong table `users` — nên nó nằm ở `auth.ts`.

```ts
// src/server/auth.ts
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  providers: [
    ...authConfig.providers,
    Credentials({
```

Dòng `...authConfig` trải toàn bộ cấu hình edge-safe vào, rồi hai dòng sau thêm những thứ chỉ Node mới chạy được. `...authConfig.providers` giữ lại Google rồi nối Credentials vào sau — nếu viết `providers: [Credentials(...)]` thôi thì Google biến mất, và nút "Tiếp tục với tài khoản Google" sẽ báo lỗi provider không tồn tại.

> **CHẾ ĐỘ HỎNG.** Gộp hai file làm một rồi để `proxy.ts` import nó, bạn sẽ nhận một trong hai thông báo. Lúc build: `The edge runtime does not support Node.js 'crypto' module` hoặc một dòng dài nhắc tới `PrismaClient is unable to run in this browser environment`. Lúc chạy dev thì đôi khi tệ hơn — trang trắng, không lỗi trong terminal, và lỗi thật nằm trong console của trình duyệt. Thứ tự dò: (1) tìm mọi file mà `proxy.ts` import, trực tiếp lẫn gián tiếp; (2) trong số đó tìm file nào import `@/server/db`, `@prisma/client`, `bcryptjs`, hoặc `nodemailer`; (3) tách phần cần database ra khỏi đường đi đó. Đừng chữa bằng cách thêm `export const runtime = 'nodejs'` vào proxy — Next.js không cho phép, và kể cả cho phép thì bạn cũng vừa vứt bỏ lý do tồn tại của middleware.

Ranh giới giữa hai file có một hình ảnh đời thường khớp gần như hoàn toàn.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một quầy tiếp tân đặt ngay cửa toà nhà và một phòng hồ sơ nằm ở tầng hầm. Quầy tiếp tân phải trả lời khách trong ba giây, nên nó chỉ được giữ những gì cầm tay: một danh sách in sẵn, một con dấu. Phòng hồ sơ có đủ mọi tủ tài liệu nhưng đi xuống đó mất năm phút. Nếu bạn bắt quầy tiếp tân phải xuống hầm tra tủ mỗi lần có khách, cả toà nhà tắc lại. Cách chia của LostLink là: quầy tiếp tân chỉ kiểm tấm thẻ khách đang cầm; còn việc tra tủ hồ sơ để biết người này thuộc phòng ban nào thì để cho người ở tầng dưới làm.

---

## 20.3 Google OAuth: lấy Client ID và Client secret

OAuth là cơ chế cho phép người dùng đăng nhập vào ứng dụng của bạn bằng tài khoản ở nơi khác, mà không bao giờ đưa mật khẩu Google cho bạn. Luồng đại khái: người dùng bấm nút, trình duyệt chuyển sang trang của Google, Google hỏi "bạn có đồng ý cho LostLink School xem tên và email của bạn không", người dùng bấm đồng ý, Google chuyển ngược về ứng dụng kèm một mã, và ứng dụng đổi mã ấy lấy thông tin.

Để Google chịu làm việc đó với ứng dụng của bạn, nó cần biết ứng dụng là ai. Đó là hai chuỗi `Client ID` và `Client secret`.

Các bước, tính đến thời điểm viết sách:

**Bước 1 — tạo project.** Vào `console.cloud.google.com`, đăng nhập bằng tài khoản Google bất kỳ. Ở thanh trên cùng có một hộp chọn project; bấm vào đó rồi chọn **New Project**. Đặt tên `lostlink-school`, bấm **Create**, chờ vài giây rồi chọn project vừa tạo.

**Bước 2 — khai báo màn hình đồng ý.** Ở menu bên trái tìm **APIs & Services → OAuth consent screen**. Google hỏi loại người dùng: chọn **External** nếu bạn muốn bất kỳ tài khoản Google nào cũng đăng nhập được; chọn **Internal** nếu trường bạn có Google Workspace riêng và chỉ muốn tài khoản trong trường vào được. Với việc học, chọn **External**.

Điền ba ô bắt buộc: **App name** (`LostLink School`), **User support email** (email của bạn), **Developer contact email** (cũng email của bạn). Phần **Scopes** để nguyên — mặc định đã đủ tên, email và ảnh đại diện, và LostLink không cần gì hơn. Ở bước **Test users**, thêm chính email của bạn vào; khi ứng dụng còn ở chế độ Testing, chỉ những email trong danh sách này mới đăng nhập được.

**Bước 3 — tạo credential.** Vào **APIs & Services → Credentials**, bấm **Create Credentials → OAuth client ID**. Chọn **Application type: Web application**, đặt tên `LostLink local`.

Hai ô quan trọng nhất nằm ở đây, và điền sai một ký tự là hỏng:

- **Authorized JavaScript origins**: `http://localhost:3000`
- **Authorized redirect URIs**: `http://localhost:3000/api/auth/callback/google`

Đường dẫn callback không phải bạn tự đặt — Auth.js quy định nó theo công thức `{origin}/api/auth/callback/{tên provider}`. Tên provider ở đây là `google`, viết thường. Không có dấu `/` ở cuối.

**Bước 4 — chép hai chuỗi.** Bấm **Create**, Google hiện một hộp thoại chứa **Client ID** (kết thúc bằng `.apps.googleusercontent.com`) và **Client secret**. Chép cả hai vào `.env`:

```bash
# lostlink-school/.env
AUTH_GOOGLE_ID="123456789012-abcdefghijklmnop.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-xxxxxxxxxxxxxxxxxxxx"
```

Rồi khởi động lại `npm run dev`. Next.js đọc `.env` một lần lúc khởi động; sửa file mà không khởi động lại thì biến vẫn mang giá trị cũ.

> **GÕ GÌ, GÕ Ở ĐÂU.** File `.env` nằm ở thư mục gốc `lostlink-school/`, ngang hàng với `package.json` — không nằm trong `src/`. Nếu chưa có, chép từ mẫu: `cp .env.example .env` trên Git Bash, hoặc `Copy-Item .env.example .env` trên PowerShell. Kiểm tra `.gitignore` có dòng `.env` trước khi commit bất cứ thứ gì; Client secret lọt vào lịch sử Git là một sự cố phải xử lý bằng cách thu hồi secret ở Google Cloud Console chứ không phải bằng cách xoá commit.

Ba chi tiết trong đoạn cấu hình Google đáng nói:

```ts
// src/server/auth.config.ts
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  pages: {
    signIn: '/dang-nhap',
    error: '/dang-nhap',
    newUser: '/chao-mung',
  },
```

`allowDangerousEmailAccountLinking: true` giải quyết một tình huống rất hay gặp trong trường học: một bạn đăng ký bằng email và mật khẩu hôm nay, tháng sau quên mất và bấm "Tiếp tục với tài khoản Google" bằng đúng email đó. Mặc định Auth.js từ chối, vì nối hai cách đăng nhập vào cùng một tài khoản dựa trên email là rủi ro nếu nhà cung cấp OAuth không xác minh email. Google thì có xác minh, nên với riêng Google, bật cờ này là chấp nhận được — và không bật thì bạn học sinh kia bị kẹt hoàn toàn, không có đường nào vào tài khoản cũ. Chữ `Dangerous` trong tên là lời nhắc rằng bạn phải hiểu mình đang đánh đổi cái gì, không phải lệnh cấm.

`pages` chuyển hướng người dùng sang trang tiếng Việt của dự án thay vì trang mặc định của Auth.js. `newUser: '/chao-mung'` là chỗ người vừa đăng nhập Google lần đầu được đưa tới, vì Google không biết lớp của bạn ấy là gì — trang đó hỏi tên lớp rồi lưu vào database.

---

## 20.4 Credentials provider, và vì sao nó bắt buộc `strategy: 'jwt'`

Không phải trường nào cũng có Google Workspace cho học sinh, và tài khoản giám thị thì thường do nhà trường cấp chứ không gắn với Gmail cá nhân. Vì vậy LostLink có cách đăng nhập thứ hai: email và mật khẩu.

Auth.js gọi cách này là Credentials provider. Nó khác hẳn mọi provider khác ở một điểm: Auth.js không biết gì về mật khẩu của bạn, không lưu hộ, không kiểm hộ. Nó chỉ đưa dữ liệu người dùng gõ vào cho một hàm bạn viết — hàm `authorize` — và tin kết quả hàm ấy trả về. Trả về một object là đăng nhập thành công; trả về `null` là thất bại.

Kèm theo đó là một ràng buộc mà tài liệu Auth.js ghi rất ngắn và người mới hay bỏ qua:

```ts
// src/server/auth.ts
 * Session lưu ở JWT chứ không ở database. Lý do bắt buộc: provider Credentials
 * của Auth.js chỉ hoạt động với `strategy: 'jwt'`. Đổi lại, mỗi lần đổi role
 * cho một người, phải gọi `updateSession()` ở client hoặc chờ token hết hạn.
```

Hiểu ràng buộc này cần biết Auth.js có hai cách nhớ ai đang đăng nhập.

Cách thứ nhất là **database session**: mỗi lần đăng nhập, một dòng được ghi vào table `sessions` với một mã ngẫu nhiên, và trình duyệt giữ mã ấy trong cookie. Mỗi request, server tra mã trong database để biết người dùng là ai. Ưu điểm: muốn đăng xuất một người từ xa thì xoá dòng đó, có tác dụng ngay lập tức.

Cách thứ hai là **JWT** (JSON Web Token) — một chuỗi chứa sẵn thông tin người dùng, được ký bằng khoá bí mật của server. Server không cần tra database; nó chỉ kiểm chữ ký còn đúng không. Ưu điểm: nhanh, và chạy được ở Edge Runtime nơi không có database. Nhược điểm: thông tin trong token là ảnh chụp tại thời điểm đăng nhập, và nó không tự cập nhật.

Auth.js không hỗ trợ Credentials với database session, vì luồng xử lý của nó không tạo dòng session cho provider loại này. Chọn Credentials là chọn luôn JWT:

```ts
// src/server/auth.config.ts
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  trustHost: true,
```

`maxAge` tính bằng giây, nên `30 * 24 * 60 * 60` là ba mươi ngày. `trustHost: true` bảo Auth.js tin header `Host` của request khi dựng URL callback — cần thiết khi deploy sau một proxy như Vercel.

Hậu quả của JWT phải nói rõ vì nó ảnh hưởng tới cách vận hành: khi admin đổi role một người từ `STUDENT` lên `SUPERVISOR`, database đổi ngay nhưng token trong trình duyệt của người đó vẫn ghi `STUDENT` cho tới khi họ đăng nhập lại hoặc client gọi `updateSession()`. Chương 41 nói kỹ về màn hình quản lý người dùng và chỗ gọi hàm ấy.

> **ĐÁNH ĐỔI.** JWT đổi độ chính xác lấy tốc độ và khả năng chạy ở Edge. Chấp nhận được khi: thông tin trong token đổi hiếm (role của một học sinh gần như không đổi trong cả năm học), và mọi quyết định quan trọng đều được kiểm lại ở tầng đọc được database. **Không** chấp nhận được khi: bạn cần đăng xuất một tài khoản ngay lập tức từ xa, hoặc khi role đổi liên tục và mỗi lần đổi phải có tác dụng tức thì. Trong hai trường hợp đó, hoặc bỏ Credentials để dùng database session, hoặc giữ JWT nhưng thêm một bước tra database ở mỗi request — tức là mất đúng cái lợi đã đổi lấy.

---

## 20.5 `authorize`: bảy dòng quyết định ai vào được

Đây là hàm quan trọng nhất về mặt bảo mật trong cả chương. Đọc chậm.

```ts
// src/server/auth.ts
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw)
        if (!parsed.success) return null

        const user = await db.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            role: true,
            classId: true,
            points: true,
            passwordHash: true,
            isActive: true,
          },
        })

        // So sánh hash kể cả khi không tìm thấy user, để thời gian phản hồi
        // không tiết lộ email nào có trong hệ thống.
        const hash =
          user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin'
        const ok = await bcrypt.compare(parsed.data.password, hash)

        if (!user || !user.passwordHash || !user.isActive || !ok) return null

        await db.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          classId: user.classId,
          points: user.points,
        }
      },
```

Dòng 2–3 validate đầu vào bằng Zod trước khi làm gì khác. Tham số `raw` có kiểu `unknown` vì nó đến thẳng từ request HTTP — không có gì bảo đảm nó là object, càng không bảo đảm nó có field `email`. Schema nằm ngay trên:

```ts
// src/server/auth.ts
const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})
```

Dòng 5–18 tra database theo email đã hạ về chữ thường. Chuẩn hoá chữ hoa chữ thường quan trọng vì `Duc@lostlink.school` và `duc@lostlink.school` là cùng một hộp thư với mọi nhà cung cấp email thực tế, nhưng là hai chuỗi khác nhau với PostgreSQL. Không hạ chữ thì một người đăng ký bằng chữ hoa sẽ không đăng nhập được bằng chữ thường, và ngược lại.

`select` liệt kê từng column thay vì lấy cả row. Thói quen này có hai lợi ích: query nhẹ hơn, và quan trọng hơn — bạn nhìn thấy `passwordHash` được lấy ra một cách có chủ ý, ở đúng một chỗ trong toàn dự án.

Dòng 22–25 là chỗ đáng nói nhất, và Mục 20.6 dành riêng cho nó.

Dòng 27 gộp bốn điều kiện từ chối vào một câu. Đọc ngược lại: từ chối nếu không tìm thấy người dùng, **hoặc** người dùng không có mật khẩu (tài khoản tạo bằng Google, chưa từng đặt mật khẩu), **hoặc** tài khoản đã bị vô hiệu hoá, **hoặc** mật khẩu sai. Chỉ khi cả bốn đều qua mới đi tiếp.

Trả về `null` cho cả bốn trường hợp là cố ý. Auth.js biến `null` thành một lỗi chung, và tầng gọi ở `src/server/actions/auth.ts` biến lỗi chung ấy thành đúng một câu tiếng Việt:

```ts
// src/server/actions/auth.ts
  } catch (error) {
    if (error instanceof NextAuthError) {
      return fail('Email hoặc mật khẩu không đúng.')
    }
    throw error
  }
```

Comment ở đầu file nói lý do:

```ts
// src/server/actions/auth.ts
 * Điểm cần cẩn thận: thông báo lỗi khi đăng nhập sai **không được** nói rõ là
 * sai email hay sai mật khẩu. Nói rõ tức là cho người lạ một công cụ để dò
 * xem email nào đã có tài khoản trong trường.
```

Nếu hệ thống nói "email này chưa đăng ký", người lạ chỉ cần thử lần lượt `hs01@`, `hs02@`, `hs03@` là dựng được danh sách email có thật trong trường — thứ dùng để gửi thư lừa đảo nhắm đích. Thông báo mơ hồ khiến người dùng hợp lệ hơi khó chịu, và làm cả trò dò ấy vô dụng. Đánh đổi ấy được chấp nhận ở mọi hệ thống nghiêm túc.

Dòng 29 cập nhật `lastSeenAt`. Trường dữ liệu này phục vụ khu admin — biết ai còn dùng hệ thống, ai đã bỏ.

---

## 20.6 bcrypt cost 12, và bài toán timing attack

Hai chủ đề trong mục này đều xoay quanh **thời gian**, và cả hai đều phản trực giác.

### Vì sao hàm băm mật khẩu phải chậm

Mật khẩu không bao giờ được lưu nguyên văn. Nếu database bị lộ — chuyện xảy ra thường xuyên hơn ta muốn — thì một cột chứa mật khẩu nguyên văn là thảm hoạ cho cả những dịch vụ khác, vì người ta dùng lại mật khẩu ở nhiều nơi.

Thay vào đó, ta lưu **hash**: kết quả của một hàm một chiều. Từ mật khẩu tính ra hash thì dễ; từ hash tính ngược ra mật khẩu thì không có cách nào ngoài thử từng khả năng.

Và đây là chỗ tốc độ trở thành kẻ thù. Một hàm băm nhanh như SHA-256 chạy được hàng tỷ lần mỗi giây trên một card đồ hoạ. Với tốc độ ấy, thử hết mọi mật khẩu tám ký tự thường gặp là chuyện vài giờ.

bcrypt được thiết kế để chậm, và chậm bao nhiêu thì do bạn chọn qua tham số `cost`:

```ts
// src/server/auth.ts
/** Băm mật khẩu. Cost 12 là mức cân bằng giữa an toàn và tốc độ đăng nhập. */
export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12)
}
```

Cost là số mũ cơ số 2: cost 12 nghĩa là 2¹² = 4096 vòng lặp nội bộ. Tăng cost lên 13 là **gấp đôi** thời gian, không phải tăng 8%. Trên một máy tính thông thường, cost 12 mất khoảng một phần tư giây cho mỗi lần băm.

Một phần tư giây nghe như một khuyết điểm. Nó là tính năng. Với người dùng thật, thêm 250 mili giây vào một thao tác đăng nhập mỗi ngày là không cảm nhận được. Với người đang thử hàng triệu mật khẩu, 250 mili giây mỗi lần thử biến vài giờ thành vài chục năm.

Chọn cost là chọn một điểm trên đường cong: cost quá thấp thì bảo vệ yếu; cost quá cao thì trang đăng nhập chậm thấy rõ, và tệ hơn — server của bạn thành mục tiêu dễ, vì kẻ tấn công chỉ cần gửi vài trăm request đăng nhập là chiếm hết CPU. Con số 12 là khuyến nghị phổ biến hiện nay cho phần cứng thông thường.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một ổ khoá số. Ổ khoá thường thì xoay một vòng là biết đúng hay sai, nên một người kiên nhẫn thử hết một nghìn tổ hợp trong nửa tiếng. Bây giờ tưởng tượng một ổ khoá mà mỗi lần thử, bạn phải xoay đủ mười vòng thật chậm rồi mới biết kết quả. Với chủ nhà — người biết mã và chỉ mở một lần mỗi ngày — mười vòng ấy là chuyện nhỏ. Với người thử mò, một nghìn tổ hợp giờ mất cả tuần ngồi đó. Ổ khoá không hề khó hơn; nó chỉ chậm hơn, và chậm là đủ.

### Vì sao phải so sánh hash cả khi không tìm thấy người dùng

Đây là ba dòng dễ bị coi là thừa nhất trong cả file, và xoá chúng đi thì code vẫn chạy đúng hoàn toàn.

```ts
// src/server/auth.ts
        // So sánh hash kể cả khi không tìm thấy user, để thời gian phản hồi
        // không tiết lộ email nào có trong hệ thống.
        const hash =
          user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin'
        const ok = await bcrypt.compare(parsed.data.password, hash)
```

Hãy viết cách "hợp lý" trước để thấy vấn đề:

```ts
// cách viết thẳng — CHỨA LỖ HỔNG, không dùng
const user = await db.user.findUnique({ where: { email } })
if (!user) return null                                   // trả lời sau ~5 ms
const ok = await bcrypt.compare(password, user.passwordHash)
if (!ok) return null                                     // trả lời sau ~255 ms
```

Cách viết ấy đúng về mặt logic và rò rỉ thông tin về mặt thời gian. Email không tồn tại thì hàm thoát ngay sau một query — chừng năm mili giây. Email tồn tại nhưng mật khẩu sai thì hàm còn phải chạy `bcrypt.compare` — hai trăm năm mươi mili giây. Cùng một thông báo lỗi hiện ra, nhưng đồng hồ nói ra sự thật mà thông báo cố giấu.

Kiểu tấn công này gọi là **timing attack** — suy ra bí mật từ thời gian phản hồi. Nó nghe như chuyện lý thuyết, nhưng khoảng cách năm mươi lần thì đo được dễ dàng qua mạng, kể cả với nhiễu.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bạn tới một toà nhà và hỏi bảo vệ: "Anh Nam ở phòng 305 có nhà không?" Nếu anh Nam không tồn tại, bảo vệ đáp ngay "không có ai như vậy" trong một giây. Nếu anh Nam có thật, bảo vệ nhấc máy gọi lên phòng, chờ chuông reo, rồi mới đáp "không có nhà" — mất ba mươi giây. Bảo vệ chưa nói tên nào có thật, nhưng bạn chỉ cần bấm đồng hồ. Hỏi hai trăm cái tên, ghi lại cái nào khiến bảo vệ đi lâu, và bạn có danh sách cư dân. Cách chữa buồn cười mà hiệu nghiệm: bảo vệ **luôn** nhấc máy gọi, kể cả khi biết chắc không có ai tên đó, để lần nào cũng mất đúng ba mươi giây.

Chuỗi `'$2a$12$invalidinvalid…'` chính là cú điện thoại giả ấy. Nó có đúng định dạng của một hash bcrypt — `$2a$` là phiên bản thuật toán, `12` là cost, phần còn lại là salt và hash — nên `bcrypt.compare` chạy trọn vẹn 4096 vòng đúng như với hash thật, rồi trả về `false`. Không mật khẩu nào khớp được với nó, vì phần đuôi không phải hash hợp lệ của bất cứ chuỗi nào.

Kết quả: email có thật hay không, hàm cũng mất chừng ấy thời gian. Đồng hồ hết chuyện để kể.

Còn một chi tiết nữa dễ bỏ sót. Dòng kiểm tra cuối cùng gộp cả bốn điều kiện vào một `if` **sau khi** `bcrypt.compare` đã chạy xong, chứ không thoát sớm ở giữa. Viết `if (!user) return null` ngay sau query là xoá bỏ toàn bộ công sức của ba dòng trên.

> **TỪ HỆ THỐNG THẬT.** Đoạn chống timing attack nằm ở `src/server/auth.ts`, trong hàm `authorize` của Credentials provider — cụ thể là ba dòng ngay dưới lệnh `db.user.findUnique`. Cùng một tinh thần "không tiết lộ qua kênh phụ" xuất hiện lần thứ hai ở `src/server/actions/auth.ts`, nơi mọi lỗi đăng nhập được gộp thành một câu duy nhất. Hai chỗ ấy phải đi cùng nhau: chống rò rỉ qua thời gian mà vẫn để lộ qua thông báo lỗi thì không giải quyết được gì.

---

## 20.7 Callback `jwt` và `session`: dữ liệu đi từ database ra giao diện

Auth.js cho phép bạn xen vào hai điểm trong vòng đời của một session. Hiểu đúng thứ tự chạy của chúng là hiểu toàn bộ phần còn lại.

**Callback `jwt`** chạy mỗi khi token được tạo hoặc được cập nhật. Thứ nó trả về sẽ được ký và cất vào cookie.

**Callback `session`** chạy mỗi khi có code gọi `auth()` để hỏi "ai đang đăng nhập". Nó nhận token đã giải mã và trả về object `session` mà phần còn lại của ứng dụng nhìn thấy.

Nói ngắn: `jwt` viết vào token, `session` đọc từ token ra.

```ts
// src/server/auth.config.ts
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id as string
        token.role = (user as { role?: string }).role ?? 'STUDENT'
        token.classId = (user as { classId?: string | null }).classId ?? null
        token.points = (user as { points?: number }).points ?? 0
      }
      // Khi client gọi `updateSession()` sau lúc hoàn tất onboarding.
      if (trigger === 'update' && session) {
        const patch = session as { role?: string; classId?: string | null; name?: string }
        if (patch.role) token.role = patch.role
        if (patch.classId !== undefined) token.classId = patch.classId
        if (patch.name) token.name = patch.name
      }
      return token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as never
        session.user.classId = (token.classId as string | null) ?? null
        session.user.points = (token.points as number) ?? 0
      }
      return session
    },
```

Dòng 2–8: tham số `user` **chỉ có giá trị ở lần chạy đầu tiên**, ngay sau khi `authorize` hoặc provider OAuth trả về thành công. Ở mọi lần chạy sau, `user` là `undefined` và token đi qua nguyên vẹn. Vì vậy `if (user)` không phải là kiểm tra phòng thủ — nó là cách phân biệt "đây là lúc đăng nhập" với "đây là một request bình thường". Ai bỏ điều kiện ấy sẽ nhận `Cannot read properties of undefined`.

Giá trị mặc định `?? 'STUDENT'` và `?? 0` là lưới an toàn: nếu vì lý do gì đó `user` không mang role, token vẫn có role thấp nhất chứ không có `undefined`. Với phân quyền, `undefined` là trạng thái nguy hiểm nhất, vì mọi phép so sánh với nó đều cho kết quả khó đoán.

Dòng 10–16 xử lý `trigger === 'update'` — lúc client chủ động gọi `updateSession()` để đẩy dữ liệu mới vào token mà không bắt người dùng đăng nhập lại. Trong LostLink, chỗ dùng là sau khi một bạn hoàn tất trang `/chao-mung`: lớp vừa được lưu vào database, và token cần biết ngay để giao diện hiển thị đúng.

Chú ý `if (patch.classId !== undefined)` khác với `if (patch.classId)`. Cách thứ hai bỏ sót trường hợp đặt `classId` về `null` — một thao tác hợp lệ khi ai đó rời lớp — vì `null` là giá trị falsy. Đây là loại lỗi chỉ lộ ra khi có người dùng thật làm đúng thao tác ấy.

Callback `session` ngắn hơn vì nó chỉ chép từ token sang. Không có bước nào hỏi database ở đây, và đó là điểm mấu chốt: `auth()` được gọi ở gần như mọi trang, nên nếu nó tra database thì mỗi lần tải trang phải chờ thêm một query.

Callback `jwt` bị ghi đè một lần nữa ở `auth.ts`, và lý do rất cụ thể:

```ts
// src/server/auth.ts
    /**
     * Với Google OAuth, thông tin role/classId nằm ở database chứ không nằm
     * trong profile Google trả về. Nạp lại từ database ở lần đăng nhập đầu.
     */
    async jwt({ token, user, trigger, session, account }) {
      const next = authConfig.callbacks!.jwt!({ token, user, trigger, session, account } as never)
      const resolved = await next

      if (account && resolved.id) {
        const fresh = await db.user.findUnique({
          where: { id: resolved.id as string },
          select: { role: true, classId: true, points: true, isActive: true },
        })
        if (fresh) {
          resolved.role = fresh.role
          resolved.classId = fresh.classId
          resolved.points = fresh.points
        }
      }
      return resolved
    },
```

Google trả về tên, email, ảnh — và không gì khác. Nó không biết bạn là học sinh hay giám thị, không biết bạn lớp nào. Những thông tin ấy chỉ có trong database của LostLink.

Dòng 6–7 gọi lại callback ở `auth.config.ts` trước, để không chép lại logic đã viết. Dòng 9 kiểm `account` — tham số này cũng chỉ có giá trị ở lần đăng nhập đầu, giống `user`. Điều kiện ấy giữ cho query database chỉ chạy một lần trong ba mươi ngày, chứ không chạy ở mỗi request.

---

## 20.8 `next-auth.d.ts`: declaration merging

Sau khi viết xong hai callback trên, TypeScript sẽ gạch đỏ dưới `session.user.role`:

```text
Property 'role' does not exist on type '{ name?: string | null; email?: string | null; image?: string | null; }'
```

TypeScript không sai. Interface `Session` do package `next-auth` định nghĩa, và nó chỉ có ba field ấy. Bạn đã thêm `role` vào lúc chạy, nhưng type thì chưa biết.

Có ba cách xử lý, và hai cách đầu đều tệ. Cách một: ép kiểu `(session.user as any).role` ở mọi chỗ dùng — vứt bỏ toàn bộ lợi ích của TypeScript đúng ở nơi cần nó nhất. Cách hai: định nghĩa một type riêng rồi ép qua lại — mệt và dễ quên.

Cách thứ ba là **declaration merging**, một tính năng của TypeScript cho phép khai báo thêm field vào một interface đã tồn tại trong package khác. Hai khai báo cùng tên trong cùng một module được gộp lại thành một, chứ không cái nào ghi đè cái nào.

```ts
// src/types/next-auth.d.ts
import type { Role } from '@/generated/prisma/enums'
import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: Role
      classId: string | null
      points: number
    } & DefaultSession['user']
  }

  interface User {
    role?: Role
    classId?: string | null
    points?: number
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string
    role?: Role
    classId?: string | null
    points?: number
  }
}
```

`declare module 'next-auth'` nói: "những gì bên trong đây thuộc về module `next-auth`". Bên trong, `interface Session` không tạo interface mới mà **bổ sung** vào interface cùng tên đã có.

`& DefaultSession['user']` giữ lại ba field gốc `name`, `email`, `image`. Không có nó, `session.user.name` biến mất khỏi type và mọi chỗ hiển thị tên người dùng sẽ báo lỗi.

Ba interface được mở rộng vì dữ liệu đi qua ba hình dạng khác nhau: `User` là thứ `authorize` trả về, `JWT` là thứ nằm trong token, `Session` là thứ ứng dụng đọc. Bỏ sót một cái là gạch đỏ ở đúng chỗ đó.

Field ở `User` và `JWT` đều có dấu `?` — tuỳ chọn — còn ở `Session` thì bắt buộc. Cách đặt này phản ánh đúng thực tế: token có thể chưa có role ở một khoảnh khắc nào đó, nhưng khi ứng dụng đọc `session.user.role` thì callback `session` đã điền giá trị mặc định rồi.

File có đuôi `.d.ts` — declaration file, chỉ chứa khai báo type, không sinh ra một dòng JavaScript nào. TypeScript nạp nó tự động nhờ `include` trong `tsconfig.json`, không cần ai import.

> **CHẾ ĐỘ HỎNG.** Sửa `next-auth.d.ts` xong mà VS Code vẫn gạch đỏ: TypeScript server đang giữ bản cũ trong bộ nhớ. Mở Command Palette bằng Ctrl+Shift+P, gõ `TypeScript: Restart TS Server`, Enter. Nếu vẫn đỏ, kiểm tra hai thứ: file có nằm trong phạm vi `include` của `tsconfig.json` không (thư mục `src/` thường đã nằm sẵn), và tên module trong `declare module` có viết đúng chính tả không — `'next-auth'` chứ không phải `'nextauth'`, `'next-auth/jwt'` chứ không phải `'next-auth/JWT'`. Sai tên module thì TypeScript coi đó là một module mới hoàn toàn, không báo lỗi gì, và cũng không có tác dụng gì.

---

## 20.9 `session.ts`: bốn hàm gác cổng

Đến đây phần authentication đã xong: hệ thống biết bạn là ai. Phần còn lại của chương là authorization: hệ thống quyết định bạn được làm gì.

Toàn bộ nằm trong một file ngắn, và nguyên tắc của nó được viết ngay ở đầu:

```ts
// src/server/session.ts
/**
 * src/server/session.ts — cổng kiểm tra quyền dùng ở mọi Server Action.
 *
 * Nguyên tắc: **không bao giờ tin dữ liệu từ client**. Mọi Server Action đều
 * bắt đầu bằng một trong các hàm ở đây, chứ không nhận `userId` qua tham số.
 * Nếu nhận qua tham số thì bất kỳ ai cũng gửi được `userId` của người khác.
 */

import 'server-only'
```

Câu thứ hai đáng đọc hai lần. Server Action trông như một hàm gọi từ component, nhưng bên dưới nó là một HTTP endpoint mà bất kỳ ai cũng gửi request tới được — bằng `curl`, bằng script, không cần đi qua giao diện. Một hàm ký kiểu `deleteItem(itemId, userId)` thì tham số thứ hai hoàn toàn do người gọi đặt, và người gọi có thể là bất kỳ ai. Chương 21 nói kỹ hơn về cơ chế này.

`getCurrentUser` là hàm nền, và ba hàm còn lại dựng trên nó.

```ts
// src/server/session.ts
/** Bắt buộc phải đăng nhập. Ném AuthError nếu không. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new AuthError('Bạn cần đăng nhập để làm việc này.')
  return user
}

/** Bắt buộc có role từ `minimum` trở lên theo thang ROLE_RANK. */
export async function requireRole(minimum: Role): Promise<SessionUser> {
  const user = await requireUser()
  if (ROLE_RANK[user.role] < ROLE_RANK[minimum]) {
    throw new AuthError('Tài khoản của bạn không có quyền làm việc này.', 'FORBIDDEN')
  }
  return user
}
```

Khác biệt giữa hai hàm nằm ở mã lỗi: `UNAUTHENTICATED` nghĩa là "chưa đăng nhập, hãy đăng nhập rồi thử lại"; `FORBIDDEN` nghĩa là "đã đăng nhập nhưng không đủ quyền, đăng nhập lại cũng vô ích". Hai tình huống ấy cần hai câu trả lời khác nhau cho người dùng, và gộp chúng vào một thông báo là cách nhanh nhất khiến người ta bấm lại nút đăng nhập năm lần vô ích.

`requireRole` so sánh bằng một thang số thay vì liệt kê từng role:

```ts
// src/config/taxonomy.ts
export const ROLE_RANK: Record<Role, number> = {
  STUDENT: 0,
  TEACHER: 1,
  SUPERVISOR: 2,
  ADMIN: 3,
}
```

Nhờ thang này, `requireRole('SUPERVISOR')` cho phép cả `SUPERVISOR` lẫn `ADMIN` đi qua mà không phải viết ra. Nếu ngày mai trường thêm role `PRINCIPAL` với rank 4, mọi chỗ kiểm quyền hiện có vẫn đúng — không phải sửa một dòng nào.

Đánh đổi phải nói rõ: thang tuyến tính chỉ mô tả được quan hệ "cao hơn thì có nhiều quyền hơn". Nó không mô tả được một role có quyền mà role cao hơn không có, hoặc hai role ngang hàng với quyền khác nhau. Với một trường học thì quan hệ tuyến tính là đúng. Với một hệ thống phức tạp hơn, mô hình cần là permission rời rạc chứ không phải thứ hạng.

Hai hàm còn lại không ném lỗi:

```ts
// src/server/session.ts
/** Kiểm tra quyền mà không ném lỗi — dùng để ẩn/hiện nút trên giao diện. */
export function hasRole(user: { role: Role } | null | undefined, minimum: Role): boolean {
  if (!user) return false
  return ROLE_RANK[user.role] >= ROLE_RANK[minimum]
}

/**
 * Người này có được sửa tin kia không: chủ tin, hoặc giám thị trở lên.
 */
export function canEditItem(
  user: SessionUser | null,
  item: { reporterId: string | null },
): boolean {
  if (!user) return false
  if (hasRole(user, 'SUPERVISOR')) return true
  return item.reporterId === user.id
}
```

`hasRole` dùng để quyết định hiển thị: ẩn nút "Duyệt" khỏi giao diện của học sinh. Đây là chuyện trải nghiệm chứ không phải bảo mật — nút bị ẩn vẫn có thể bị gọi trực tiếp, nên Server Action phía sau nút đó vẫn phải gọi `requireRole`. Ẩn nút là để người dùng không bấm vào thứ họ không dùng được; `requireRole` mới là thứ chặn thật.

`canEditItem` mô tả một quy tắc mà thang role không diễn đạt được: quyền phụ thuộc vào **quan hệ giữa người và dữ liệu**, không chỉ vào chức danh. Một học sinh sửa được tin của chính mình dù rank bằng 0. Một giám thị sửa được mọi tin.

Loại quy tắc này có tên là **ownership check**, và bỏ sót nó dẫn tới lỗ hổng IDOR — Insecure Direct Object Reference, tức là ai cũng chạm được vào dữ liệu của người khác chỉ bằng cách đổi ID trên URL. Chương 29 kể một lỗi IDOR có thật trong dự án này, ở hàm quyết định ai được xem số điện thoại liên hệ.

> **DỪNG LẠI VÀ THỬ.** Chạy `npm run dev` và đăng nhập bằng `hs01@lostlink.school` với mật khẩu `lostlink123`. Vào một tin bất kỳ do người khác đăng — nút "Sửa tin" không hiện. Bây giờ mở tab mới và gõ thẳng `http://localhost:3000/admin`. Bạn bị đưa về trang chủ kèm `?loi=khong-du-quyen`. Đăng xuất, đăng nhập lại bằng `giamthi@lostlink.school`, và thử lại đúng hai việc đó. Mười phút, và bạn sẽ thấy `hasRole` với `requireRole` làm hai việc khác nhau ở hai chỗ khác nhau.

---

## 20.10 `proxy.ts`: chặn ở cửa, và cố ý không làm gì hơn

Next.js cho phép chạy một hàm trước mọi request, trước cả khi route được xác định. Trong các phiên bản trước, hàm ấy đặt ở `middleware.ts`. Next.js 16 đổi tên quy ước thành `proxy.ts`:

```ts
// src/proxy.ts
/**
 * src/proxy.ts — lớp chạy trước mọi request.
 *
 * Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts`. Tên cũ vẫn chạy
 * nhưng kèm cảnh báo, nên dự án này dùng tên mới.
 */
```

Nếu bạn đọc một hướng dẫn nói tới `middleware.ts`, nội dung bên trong vẫn dùng được — chỉ tên file là khác.

Proxy của LostLink làm hai việc:

```ts
// src/proxy.ts
export default auth((request) => {
  const { nextUrl } = request
  const path = nextUrl.pathname
  const isLoggedIn = Boolean(request.auth?.user)

  const needsAuth = PROTECTED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  )

  if (needsAuth && !isLoggedIn) {
    const signInUrl = new URL('/dang-nhap', nextUrl.origin)
    signInUrl.searchParams.set('callbackUrl', `${path}${nextUrl.search}`)
    return NextResponse.redirect(signInUrl)
  }

  const response = NextResponse.next()
```

Việc thứ nhất là chặn người chưa đăng nhập ở những đường dẫn cần đăng nhập. Điều kiện `path === prefix || path.startsWith(\`${prefix}/\`)` viết dài hơn một phép `startsWith` đơn giản, và lý do là để `/toi` khớp còn `/toi-uu` thì không. Chỉ so `startsWith('/toi')` sẽ bảo vệ nhầm mọi đường dẫn bắt đầu bằng bốn ký tự ấy.

`callbackUrl` giữ lại chỗ người dùng định tới. Không có nó, một bạn bấm vào link thông báo rồi bị đưa tới trang đăng nhập sẽ, sau khi đăng nhập xong, đứng ở trang chủ và phải tự đi tìm lại thông báo kia.

Việc thứ hai là gắn Content-Security-Policy, một header nói với trình duyệt được phép tải script và ảnh từ những nguồn nào. Header này đặt ở proxy chứ không ở `next.config.ts` vì nó tham chiếu tới `NODE_ENV` — ở chế độ dev cần `'unsafe-eval'` cho hot reload, ở production thì không.

Cuối file là `matcher`:

```ts
// src/proxy.ts
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|uploads|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
```

Biểu thức chính quy này nói: khớp với mọi đường dẫn **trừ** file tĩnh của Next.js, favicon, thư mục `uploads`, và mọi file có đuôi ảnh. Không có nó, mỗi file CSS và mỗi tấm ảnh trên trang đều làm proxy chạy một lần — tốn vô ích, và với ảnh trong `public/uploads/` thì còn có thể chặn nhầm.

### Vì sao proxy không kiểm role

Đây là quyết định đáng nói nhất của file, và nó được ghi bằng một khối comment nằm ở `auth.config.ts`, ngay chỗ lẽ ra người ta sẽ đặt danh sách đường dẫn dành cho giám thị:

```ts
// src/server/auth.config.ts
/*
 * Cố ý KHÔNG có danh sách "đường dẫn chỉ giám thị vào được" ở file này.
 *
 * `proxy.ts` chạy ở Edge Runtime, nơi không đọc được database, nên nó chỉ nhìn
 * thấy role đã đóng băng trong JWT — thứ có thể cũ hơn sự thật vài chục phút.
 * Kiểm tra role bằng dữ liệu cũ là một cảm giác an toàn giả. Việc đó được làm
 * ở `src/app/admin/layout.tsx` và ở từng Server Action, nơi đọc được database.
 */
```

Lập luận đi như sau. Proxy chỉ đọc được JWT. JWT chứa role tại thời điểm đăng nhập. Một người bị hạ role từ `SUPERVISOR` xuống `STUDENT` lúc chín giờ sáng vẫn mang token ghi `SUPERVISOR` cho tới khi họ đăng nhập lại — có thể là ba mươi ngày sau. Nếu proxy là chỗ duy nhất kiểm role, người ấy vẫn vào được khu quản trị suốt ba mươi ngày.

Điểm tinh tế: thêm kiểm tra role vào proxy không **làm hại** gì. Vấn đề là nó khiến người viết code tin rằng khu admin đã được bảo vệ, rồi bỏ qua bước kiểm ở tầng dưới. Một lớp bảo vệ không đáng tin mà lại tạo cảm giác đáng tin thì tệ hơn không có lớp nào.

Chỗ kiểm thật nằm ở layout của khu admin:

```ts
// src/app/admin/layout.tsx
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) redirect('/dang-nhap?callbackUrl=/admin')
  if (!hasRole(user, 'SUPERVISOR')) {
    redirect('/?loi=khong-du-quyen')
  }
```

Comment đầu file giải thích vì sao đặt ở layout chứ không ở từng trang:

```ts
// src/app/admin/layout.tsx
 * Kiểm tra quyền ở **layout**, không ở từng trang. Một trang mới thêm vào
 * `/admin/` sau này sẽ tự động được bảo vệ, không phụ thuộc vào việc người
 * viết trang đó có nhớ kiểm tra hay không.
```

Và lớp cuối cùng nằm ở mỗi Server Action, nơi `requireRole` đọc session thật. Ba lớp ấy không thừa: proxy lo trải nghiệm (chuyển hướng sớm, giữ `callbackUrl`), layout lo hiển thị (không render giao diện admin cho người không phận sự), Server Action lo bảo mật (chặn request gửi thẳng, không qua giao diện).

> **ĐÁNH ĐỔI.** Kiểm quyền nhiều lớp đổi sự gọn gàng lấy sự an toàn. Cái giá là thật: cùng một quy tắc được viết ở ba chỗ, và sửa quy tắc thì phải nhớ cả ba. LostLink giảm giá ấy bằng cách để cả ba lớp gọi chung `hasRole`/`requireRole` với cùng một hằng `ROLE_RANK`, nên phần *nội dung* quy tắc chỉ nằm một chỗ; ba lớp chỉ khác nhau ở phản ứng khi quy tắc bị vi phạm. Khi **không** nên làm nhiều lớp: một trang nội bộ không có dữ liệu nhạy cảm và không có Server Action nào — lúc đó kiểm ở layout là đủ, và thêm lớp chỉ làm code khó đọc.

---

## 20.11 Câu chuyện thật: `/bao-mat` bị đặt nhầm vào danh sách cần đăng nhập

Có một quyết định sản phẩm được ghi từ rất sớm trong dự án: **báo mất đồ không cần đăng nhập**.

Lập luận đằng sau nó không phải chuyện kỹ thuật. Người cần LostLink nhất là bạn học sinh vừa phát hiện mất máy tính, đang vội, có mười phút giữa hai tiết học, và chưa có tài khoản. Bắt bạn ấy tạo tài khoản trước khi cho báo mất là dựng một hàng rào đúng ở chỗ đông người nhất. Một hệ thống tìm đồ mà chặn người vừa mất đồ thì hỏng ngay ở mục đích tồn tại của nó.

Ở một vòng sửa code, `/bao-mat` và `/bao-nhat` được thêm vào `PROTECTED_PREFIXES`. Lý do nghe rất hợp lý lúc đó: hai trang này ghi dữ liệu vào database, mà trang ghi dữ liệu thì nên yêu cầu đăng nhập. Quy tắc chung ấy đúng trong đa số trường hợp, và sai trong trường hợp này.

Không có gì báo lỗi. Build sạch, typecheck sạch, mọi test đơn vị xanh. Trang `/bao-mat` vẫn mở được — với người đang đăng nhập, tức là với chính người đang sửa code. Từ ghế người viết, hệ thống trông hoàn toàn bình thường.

Thứ phát hiện ra là bộ test end-to-end. Một test trong `e2e/01-cong-khai.spec.ts` mở lần lượt danh sách những trang mà bất kỳ ai cũng phải vào được, và kiểm hai điều: HTTP trả về 200, và trang có đúng `<h1>` mong đợi.

```ts
// e2e/01-cong-khai.spec.ts
  for (const [route, headingPattern] of routes) {
    test(`${route} mở được và có tiêu đề đúng`, async ({ page }) => {
      const response = await page.goto(route)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(headingPattern)
    })
  }
```

Playwright chạy test trong một trình duyệt sạch, không cookie, không session — đúng tình cảnh của một bạn học sinh lần đầu mở link. Trang bị chuyển hướng sang `/dang-nhap`, và `<h1>` ở đó không khớp với mẫu mong đợi. Test đỏ, kèm một thông báo trỏ thẳng vào đường dẫn có vấn đề.

Cách sửa là xoá hai đường dẫn khỏi danh sách, và ghi lý do lại ngay chỗ vừa xoá để không ai thêm lại:

```ts
// src/server/auth.config.ts
/**
 * Đường dẫn chỉ người đã đăng nhập mới vào được.
 *
 * Chú ý `/bao-mat` và `/bao-nhat` KHÔNG nằm trong danh sách này, dù chúng là
 * hai trang ghi dữ liệu. Đó là một quyết định sản phẩm, không phải sơ suất:
 * bắt đăng nhập trước khi cho báo mất đồ sẽ chặn đúng nhóm người cần nó nhất —
 * bạn học sinh vừa mất máy tính, đang vội, và chưa có tài khoản.
 *
 * `createItemAction` xử lý được tin không có `reporterId`. Đổi lại, người đăng
 * ẩn danh không nhận được thông báo và không gửi được yêu cầu nhận đồ — hai
 * lý do đủ mạnh để họ tự tạo tài khoản sau đó.
 */
export const PROTECTED_PREFIXES = ['/toi', '/thong-bao', '/admin']
```

Ba đường dẫn còn lại đều thoả một phép thử đơn giản: **trang này có nghĩa gì khi không biết bạn là ai không?** `/toi` là trang cá nhân — không có người thì không có nội dung. `/thong-bao` là thông báo của riêng bạn. `/admin` là khu quản trị. Ba trang ấy không phải bị chặn vì nhạy cảm; chúng chỉ đơn giản là vô nghĩa với người ẩn danh.

Ba bài học từ chuyện này, và bài học thứ ba mới là bài học chính.

**Thứ nhất, một quy tắc đúng chung không thay thế được quyết định sản phẩm cụ thể.** "Trang ghi dữ liệu thì cần đăng nhập" là kinh nghiệm tốt. Áp dụng nó mà không hỏi lại thì bạn đã đổi hành vi sản phẩm bằng một suy luận chung chung.

**Thứ hai, lỗi phân quyền hay im lặng.** Chặn nhầm không gây exception, không gây trang trắng, không xuất hiện trong log. Nó chỉ tồn tại như một cánh cửa khoá mà người viết code không bao giờ đi qua, vì người viết code luôn đăng nhập sẵn.

**Thứ ba, test end-to-end chạy trong trình duyệt sạch là thứ duy nhất nhìn hệ thống bằng con mắt người lạ.** Test đơn vị gọi hàm trực tiếp và không đi qua proxy. Người viết code đã đăng nhập. Chỉ có Playwright mở một trình duyệt không có gì trong đó, và vì vậy chỉ có nó thấy được cánh cửa khoá.

> **TỪ HỆ THỐNG THẬT.** Danh sách `PROTECTED_PREFIXES` nằm ở `src/server/auth.config.ts` và được dùng ở đúng hai chỗ: callback `authorized` trong cùng file, và `src/proxy.ts`. Cả hai chỗ import chung một hằng chứ không viết lại danh sách — nếu viết lại, bạn có ngay bài toán "hai bản trôi xa nhau" mà Chương 19 đã kể, lần này với hậu quả là bảo mật chứ chỉ là dữ liệu lệch. Bộ test giữ cho danh sách ấy đúng nằm ở `e2e/01-cong-khai.spec.ts`, khối `test.describe('Các trang còn lại')`.

---

## 20.12 Tự kiểm tra

1. Phân biệt authentication và authorization bằng một ví dụ ngoài đời không dùng chữ kỹ thuật nào. Trong LostLink, file nào lo việc nào?
2. Vì sao `auth.config.ts` và `auth.ts` phải tách? Nêu chính xác thứ gì trong `auth.ts` không chạy được ở Edge Runtime.
3. `import type { NextAuthConfig }` khác `import { NextAuthConfig }` ở chỗ nào, và vì sao khác biệt đó liên quan tới mục này?
4. Đường dẫn redirect URI phải khai ở Google Cloud Console là gì? Công thức sinh ra nó là gì?
5. `allowDangerousEmailAccountLinking` giải quyết tình huống nào? Vì sao nó được coi là nguy hiểm, và vì sao với Google thì chấp nhận được?
6. Vì sao Credentials provider bắt buộc `strategy: 'jwt'`? Nêu một hậu quả vận hành của ràng buộc đó.
7. So sánh database session và JWT session theo ba tiêu chí: tốc độ, khả năng chạy ở Edge, và khả năng đăng xuất từ xa.
8. Cost 12 của bcrypt nghĩa là gì? Tăng lên 13 thì thời gian đổi thế nào? Vì sao không đặt cost 20 cho chắc?
9. Giải thích timing attack cho một người không biết code, rồi chỉ ra ba dòng trong `authorize` chống nó.
10. Vì sao câu `if (!user || !user.passwordHash || !user.isActive || !ok)` phải nằm **sau** lệnh `bcrypt.compare` chứ không tách ra thoát sớm?
11. Vì sao thông báo lỗi đăng nhập không nói rõ sai email hay sai mật khẩu?
12. Callback `jwt` và callback `session` chạy vào lúc nào, và cái nào ghi vào token, cái nào đọc ra?
13. Tham số `user` trong callback `jwt` chỉ có giá trị khi nào? Bỏ `if (user)` thì lỗi gì xảy ra?
14. Vì sao `if (patch.classId !== undefined)` khác `if (patch.classId)`? Trường hợp nào lộ ra khác biệt đó?
15. Vì sao callback `jwt` bị ghi đè lần nữa ở `auth.ts`, và điều kiện `if (account && resolved.id)` giữ cho query database chạy bao nhiêu lần?
16. Declaration merging là gì? Vì sao phải mở rộng cả ba interface `Session`, `User` và `JWT`?
17. `& DefaultSession['user']` làm gì? Bỏ nó đi thì hỏng ở đâu?
18. Phân biệt `requireRole` và `hasRole`: mỗi hàm dùng ở đâu, và vì sao dùng nhầm chỗ thì nguy hiểm?
19. `canEditItem` mô tả loại quy tắc nào mà `ROLE_RANK` không diễn đạt được? Bỏ sót nó dẫn tới lỗ hổng tên gì?
20. Vì sao `proxy.ts` cố ý không kiểm role? Nêu ba chỗ kiểm quyền trong LostLink và việc mà mỗi chỗ chịu trách nhiệm.
21. Trong `matcher` của proxy, vì sao phải loại trừ `uploads` và các đuôi ảnh?
22. Kể lại chuyện `/bao-mat`: quyết định sản phẩm là gì, lỗi xảy ra thế nào, vì sao không có gì báo lỗi, và thứ gì phát hiện ra?

---

## 20.13 Prompt cho chương này

### Prompt 1 — Tách cấu hình Auth.js thành hai file edge-safe

```text
# ROLE
Bạn là engineer thành thạo Auth.js v5 (next-auth 5.0.0-beta) trên Next.js
App Router, hiểu rõ giới hạn của Edge Runtime.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Next.js 16.3 App Router, TypeScript 5.9 strict, next-auth 5.0.0-beta.32,
@auth/prisma-adapter 2.11.3, Prisma 7.10 với PostgreSQL, bcryptjs 3.
Auth.js v5 khác v4: gọi NextAuth() rồi destructure { handlers, auth, signIn,
signOut }; KHÔNG có getServerSession, KHÔNG có authOptions export.
Next.js 16 đổi tên `middleware.ts` thành `proxy.ts`; proxy chạy ở Edge
Runtime, nơi không có Prisma, không có TCP socket, không chạy được mã máy.
Hai cách đăng nhập: Google OAuth, và email + mật khẩu (bcrypt).
Model User có các field: id, email, name, image, passwordHash (String?),
role (enum Role: STUDENT|TEACHER|SUPERVISOR|ADMIN), classId (String?),
points (Int), isActive (Boolean), lastSeenAt (DateTime?).

# GOAL
Viết hai file: src/server/auth.config.ts (edge-safe) và src/server/auth.ts
(Node runtime). Kết quả cuối cùng là src/proxy.ts import được auth.config.ts
mà `next build` không báo lỗi Edge Runtime.

# CONSTRAINTS
- auth.config.ts KHÔNG được import Prisma, @/server/db, bcryptjs, hay bất kỳ
  package nào cần Node runtime
- auth.config.ts chỉ được import kiểu bằng `import type`
- Không dùng getServerSession hay authOptions (đó là API của v4)
- Không đặt url hay secret dạng chuỗi cứng trong code; đọc từ process.env
- Không tự viết logic so sánh mật khẩu bằng `===`

# RULES
1. Mỗi file một khối code, dòng đầu là comment ghi đường dẫn.
2. auth.config.ts chứa: Google provider, pages, session strategy, và các
   callback không cần database.
3. auth.ts trải `...authConfig` vào rồi thêm PrismaAdapter và Credentials
   provider. Danh sách providers phải giữ lại Google bằng
   `...authConfig.providers`.
4. Xuất một hằng PROTECTED_PREFIXES từ auth.config.ts, và dùng chính nó trong
   callback `authorized`. Không viết lại danh sách ở chỗ thứ hai.
5. Kèm comment ngắn phía trên mỗi quyết định không hiển nhiên, nói VÌ SAO
   chứ không nói LÀM GÌ.
6. Nếu một yêu cầu buộc phải chọn giữa hai cách, nói rõ đã chọn cách nào và
   đánh đổi là gì, trong comment.

# OUTPUT
Trả về đúng hai khối code TypeScript. Không kèm lời dẫn, không giải thích
ngoài comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] auth.config.ts không có dòng import nào kéo theo Prisma hoặc bcryptjs
- [ ] Không có getServerSession hay authOptions ở bất kỳ đâu
- [ ] providers trong auth.ts có cả Google lẫn Credentials
- [ ] session.strategy là 'jwt'
- [ ] PROTECTED_PREFIXES chỉ được định nghĩa một lần
- [ ] Mọi giá trị bí mật đều đọc từ process.env
```

**Vì sao prompt này viết như vậy.** Bốn dòng CONTEXT mô tả khác biệt v5 với v4 là phần cứu bạn nhiều nhất. Auth.js v4 tồn tại nhiều năm và chiếm gần hết dữ liệu huấn luyện, nên nếu không nói rõ, xác suất nhận về `getServerSession(authOptions)` là rất cao — và code ấy không chạy, nhưng nó *trông* đúng, nên bạn sẽ mất một giờ dò trước khi nghi ngờ chính kiến trúc. Câu về Edge Runtime nằm ở CONTEXT chứ không ở CONSTRAINTS vì đó là **sự thật về nền tảng**, không phải sở thích của bạn; mô hình áp dụng sự thật nhất quán hơn áp dụng lệnh cấm. RULES số 4 chặn một lỗi bảo mật rất dễ xảy ra: danh sách đường dẫn cần bảo vệ bị chép ở hai chỗ rồi lệch nhau, và bản lệch thì không ai kiểm. RULES số 5 yêu cầu comment nói **vì sao** thay vì **làm gì** — comment kiểu "// tạo NextAuth instance" đặt trên dòng `NextAuth(...)` là rác, còn comment giải thích vì sao phải trải `...authConfig.providers` thì cứu người đọc tiếp theo.

### Prompt 2 — Viết hàm `authorize` an toàn cho Credentials provider

```text
# ROLE
Bạn là security engineer viết luồng xác thực bằng email và mật khẩu, quen với
các lỗi rò rỉ thông tin qua kênh phụ.

# CONTEXT
Dự án LostLink School. Auth.js v5 Credentials provider, Prisma 7, bcryptjs 3,
Zod 4. Hàm authorize nhận tham số kiểu unknown vì dữ liệu đến thẳng từ HTTP
request và không có gì bảo đảm hình dạng của nó.
Model User: id, email (unique), name, image, passwordHash (String? — null với
tài khoản tạo bằng Google OAuth), role, classId, points, isActive (Boolean),
lastSeenAt (DateTime?).
Client Prisma export sẵn ở `db` từ '@/server/db'.
Người dùng có thể nhập email viết hoa; PostgreSQL phân biệt hoa thường.
Hệ thống tuyệt đối không được để người ngoài dò ra email nào đã có tài khoản
trong trường, kể cả qua thời gian phản hồi.

# GOAL
Viết hàm `authorize` đầy đủ, trả về object user khi hợp lệ và null khi không.
Kết quả cuối cùng là đoạn code dán được vào Credentials({ ... }) trong
src/server/auth.ts.

# CONSTRAINTS
- Không so sánh mật khẩu bằng `===` hay bằng bất kỳ phép so sánh chuỗi nào
- Không trả về passwordHash trong object kết quả
- Không phân biệt thông báo lỗi giữa "email không tồn tại" và "mật khẩu sai"
- Không thoát sớm bằng `if (!user) return null` ngay sau truy vấn database
- Không dùng `any`

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Validate tham số đầu vào bằng Zod trước khi làm bất cứ việc gì khác.
3. Chuẩn hoá email về chữ thường trước khi truy vấn.
4. Dùng `select` liệt kê từng field thay vì lấy cả row.
5. Thời gian chạy của hàm phải xấp xỉ bằng nhau dù email có tồn tại hay
   không. Viết một comment ngắn ngay tại dòng làm được điều đó, giải thích lý
   do.
6. Gộp mọi điều kiện từ chối vào đúng MỘT câu lệnh điều kiện, đặt sau bước so
   sánh mật khẩu.
7. Tài khoản có passwordHash bằng null (đăng ký bằng Google) không được đăng
   nhập bằng mật khẩu.

# OUTPUT
Trả về đúng một khối code TypeScript chứa hàm authorize và schema Zod đi kèm.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có một hash giả đúng định dạng bcrypt dùng khi không tìm thấy user
- [ ] bcrypt.compare được gọi trên MỌI nhánh, kể cả nhánh email không tồn tại
- [ ] Chỉ có đúng một câu `return null` cho mọi lý do từ chối
- [ ] Object trả về không chứa passwordHash
- [ ] Email được hạ chữ thường trước khi truy vấn
- [ ] Có kiểm isActive và kiểm passwordHash khác null
```

**Vì sao prompt này viết như vậy.** CONSTRAINTS "không thoát sớm bằng `if (!user) return null` ngay sau truy vấn" là dòng quan trọng nhất, vì đó chính xác là thứ mọi mô hình sẽ viết nếu không bị cấm — nó sạch, nó đọc dễ, và nó rò rỉ thông tin qua thời gian. Cấm bằng cách chỉ ra **đoạn code cụ thể không được viết** hiệu nghiệm hơn nhiều so với yêu cầu chung chung "hãy chống timing attack", vì yêu cầu chung chung thường được đáp lại bằng một comment trấn an mà code thì không đổi. RULES số 5 mô tả tính chất cần đạt ("thời gian chạy xấp xỉ bằng nhau") thay vì ra lệnh dùng một kỹ thuật cụ thể, nên nếu mô hình biết một cách khác tốt hơn thì nó vẫn dùng được. RULES số 7 và mục EVALUATION tương ứng tồn tại vì đây là trường hợp biên rất dễ quên: tài khoản tạo bằng Google có `passwordHash` là `null`, và nếu code không kiểm thì `bcrypt.compare(password, null)` sẽ ném lỗi hoặc — tệ hơn tuỳ thư viện — trả về kết quả bất ngờ. Mục EVALUATION viết dưới dạng những thứ **đếm được và nhìn thấy được** trong code, không phải những tính từ như "an toàn"; mô hình tự kiểm được cái thứ nhất và không tự kiểm được cái thứ hai.

### Prompt 3 — Viết tầng phân quyền dùng chung

```text
# ROLE
Bạn là engineer thiết kế tầng kiểm tra quyền cho một ứng dụng Next.js App
Router có nhiều Server Action.

# CONTEXT
Dự án LostLink School. Next.js 16 App Router, TypeScript strict, Auth.js v5.
Hàm `auth()` từ '@/server/auth' trả về session hoặc null; session.user có
id, name, email, image, role, classId, points.
Bốn role xếp theo thứ hạng tăng dần: STUDENT < TEACHER < SUPERVISOR < ADMIN.
Đã có hằng ROLE_RANK: Record<Role, number> ở '@/config/taxonomy'.
Server Action trong Next.js là HTTP endpoint công khai: bất kỳ ai cũng gửi
request tới được mà không đi qua giao diện. Vì vậy KHÔNG bao giờ nhận userId
qua tham số của action.
Quy ước của dự án: Server Action không ném lỗi ra ngoài; lỗi nghiệp vụ được
biến thành { ok: false, message }. Vì vậy tầng này ném lỗi có kiểu riêng để
tầng action bắt lại được bằng instanceof.
Có tin (Item) do người dùng ẩn danh đăng, nên reporterId có kiểu String | null.

# GOAL
Viết file src/server/session.ts export: type SessionUser, class AuthError,
và các hàm getCurrentUser, requireUser, requireRole, requireStaff, hasRole,
canEditItem.
Kết quả cuối cùng là file mà mọi Server Action import và gọi ở dòng đầu tiên.

# CONSTRAINTS
- Không nhận userId, role hay bất kỳ thông tin danh tính nào qua tham số
- Không truy vấn database trong file này; chỉ đọc session
- Không dùng `any`, không dùng ép kiểu bằng `as` trừ khi bắt buộc
- Không liệt kê role bằng cách so sánh chuỗi kiểu
  `role === 'ADMIN' || role === 'SUPERVISOR'`
- File phải có `import 'server-only'` ở đầu

# RULES
1. Dòng đầu là comment ghi đường dẫn file, kèm một khối comment nêu nguyên
   tắc "không bao giờ tin dữ liệu từ client" và lý do.
2. AuthError phải mang một mã phân biệt được hai tình huống: chưa đăng nhập
   và đã đăng nhập nhưng không đủ quyền.
3. requireRole so sánh bằng ROLE_RANK, không liệt kê role.
4. hasRole và canEditItem KHÔNG ném lỗi, vì chúng được gọi trong lúc render
   để ẩn hiện nút.
5. canEditItem cho phép: chủ tin, hoặc người có role từ SUPERVISOR trở lên.
   Người chưa đăng nhập luôn bị từ chối, kể cả với tin có reporterId null.
6. Mọi thông báo lỗi viết bằng tiếng Việt tự nhiên, xưng hô với người dùng,
   không dùng thuật ngữ kỹ thuật.
7. Kèm comment một dòng phía trên mỗi hàm nói rõ khi nào dùng nó.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung file.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có `import 'server-only'` ở dòng import đầu tiên
- [ ] Không hàm nào nhận userId hay role qua tham số
- [ ] AuthError có hai mã phân biệt UNAUTHENTICATED và FORBIDDEN
- [ ] Không có phép so sánh role bằng chuỗi ở bất kỳ đâu
- [ ] hasRole và canEditItem trả về boolean và không ném lỗi
- [ ] canEditItem trả về false khi user là null, kể cả reporterId là null
- [ ] Không có `any`
```

**Vì sao prompt này viết như vậy.** Câu "Server Action trong Next.js là HTTP endpoint công khai" ở CONTEXT là câu quyết định cả file. Không có nó, mô hình sẽ viết `requireUser(userId: string)` — ký hiệu trông rất hợp lý với một hàm kiểm quyền, và là lỗ hổng nghiêm trọng nhất có thể có trong tầng này. Nói rõ **cơ chế** thay vì chỉ cấm giúp mô hình tự suy ra những chỗ tương tự mà bạn chưa liệt kê. RULES số 4 tách rõ hai nhóm hàm theo cách chúng báo lỗi: ném lỗi trong lúc render một Server Component sẽ làm cả cây component thất bại, nên hàm gọi lúc render bắt buộc phải trả boolean. Ai không biết ranh giới ấy sẽ viết cả sáu hàm cùng một kiểu rồi gặp một trang trắng khó hiểu. RULES số 5 mô tả `canEditItem` bằng **ba trường hợp cụ thể** thay vì một câu mô tả chung, vì trường hợp thứ ba — tin ẩn danh có `reporterId` là `null` gặp người dùng cũng là `null` — là chỗ một phép so sánh `item.reporterId === user?.id` sẽ cho `true` và mở cửa cho bất kỳ ai sửa mọi tin ẩn danh. Đó là loại lỗi mà đọc code không thấy, và chỉ lộ ra khi có người thử.

---

## 20.14 Nếu bị kẹt

**`MissingSecret: Please define a 'secret'`.** Chưa có `AUTH_SECRET` trong `.env`. Sinh một chuỗi ngẫu nhiên bằng `npx auth secret`, hoặc chép giá trị mẫu từ `.env.example` nếu chỉ đang học trên máy mình. Khởi động lại `npm run dev` sau khi sửa.

**`redirect_uri_mismatch` khi bấm nút Google.** Đường dẫn khai ở Google Cloud Console không khớp đúng từng ký tự với đường dẫn Auth.js gửi lên. Kiểm bốn thứ: giao thức (`http` khi chạy local, không phải `https`), cổng (`3000`), đường dẫn (`/api/auth/callback/google`, viết thường), và dấu `/` thừa ở cuối. Sau khi sửa trên Google Cloud Console, chờ khoảng một phút để thay đổi có tác dụng.

**`access_blocked` hoặc `App has not completed verification`.** Ứng dụng đang ở chế độ Testing và email bạn dùng chưa nằm trong danh sách Test users. Vào **OAuth consent screen → Test users → Add users**, thêm email đó vào.

**`The edge runtime does not support Node.js '...' module`.** Một file trong đường đi của `proxy.ts` đang kéo theo package chỉ chạy được ở Node. Xem hộp CHẾ ĐỘ HỎNG ở Mục 20.2. Dò bằng cách đọc ngược chuỗi import từ `proxy.ts`, tìm chỗ đầu tiên chạm tới `@/server/db` hoặc `@/server/auth`.

**Đăng nhập bằng email và mật khẩu luôn thất bại dù mật khẩu đúng.** Kiểm theo thứ tự: (1) database đã seed chưa — `npx prisma studio`, xem table `users` có dòng nào không; (2) `passwordHash` của dòng đó có phải chuỗi bắt đầu bằng `$2a$12$` không, nếu là chuỗi ngắn thì mật khẩu đang lưu nguyên văn; (3) email nhập vào có khoảng trắng thừa ở đầu hoặc cuối không — Zod schema ở đây không `trim`, nên `' duc@lostlink.school'` là một email khác; (4) `isActive` của dòng đó có phải `true` không.

**`Bạn thao tác hơi nhanh. Thử lại sau ... phút` khi đang thử đăng nhập.** Rate limit đã chặn. Hạn mức là 8 lần trong 15 phút tính theo địa chỉ IP. Chờ hết thời gian, hoặc đặt `DISABLE_RATE_LIMIT="1"` trong `.env` rồi khởi động lại — cờ này chỉ có tác dụng khi không phải production. Chương 21 nói kỹ về cơ chế đó.

**`session.user.role` báo lỗi type dù đã viết `next-auth.d.ts`.** Xem hộp CHẾ ĐỘ HỎNG ở Mục 20.8. Khởi động lại TypeScript server trước, rồi mới nghi ngờ nội dung file.

**Đổi role cho một người trong khu admin nhưng giao diện của họ không đổi.** Hành vi đúng của JWT session, không phải lỗi. Token của người đó vẫn ghi role cũ cho tới khi họ đăng nhập lại hoặc client gọi `updateSession()`. Xem Mục 20.4.

**Vào `/admin` thì bị đưa về trang chủ dù đã đăng nhập bằng tài khoản admin.** Kiểm role thật trong database bằng Prisma Studio — có phải `ADMIN` hay `SUPERVISOR` không. Nếu đúng mà vẫn bị chặn, đăng xuất rồi đăng nhập lại để token nạp role mới.

**Trang công khai bị chuyển hướng sang `/dang-nhap`.** Đường dẫn đó đang nằm trong `PROTECTED_PREFIXES`, hoặc nó trùng tiền tố với một đường dẫn trong danh sách. Xem Mục 20.11, và nhớ điều kiện `path === prefix || path.startsWith(\`${prefix}/\`)` tồn tại để chặn đúng trường hợp trùng tiền tố.

**Đọc thêm ở đâu.** `authjs.dev` là tài liệu chính thức; kiểm tra bạn đang đọc phần Auth.js v5 chứ không phải NextAuth.js v4 — hai bộ tài liệu nằm cùng một chỗ và trông rất giống nhau. Phần đáng đọc nhất là *Migrating to v5* và *Session strategies*. Với Google OAuth, `developers.google.com/identity/protocols/oauth2` giải thích luồng đầy đủ. Với bcrypt và việc chọn cost, tra "OWASP Password Storage Cheat Sheet" — tài liệu ấy được cập nhật theo phần cứng hiện hành, nên đáng tin hơn một con số cố định trong sách.

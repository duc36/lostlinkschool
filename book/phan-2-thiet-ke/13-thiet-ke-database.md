# Chương 13 — Thiết kế database

> **Sau chương này bạn làm được gì**
> - Đọc được file `schema.prisma` của LostLink từ đầu tới cuối và nói được mỗi model tồn tại vì việc gì
> - Quyết định được một field nên là enum hay chuỗi tự do, và nói được cái giá của mỗi lựa chọn
> - Chọn đúng giữa `onDelete: Cascade` và `onDelete: SetNull` cho một quan hệ mới, kèm ví dụ hậu quả nếu chọn sai
> - Nhìn một truy vấn và nói được nó cần index nào, rồi kiểm tra index đó đã có chưa
> - Giải thích được vì sao hai cột `searchText` và `keywords` cố ý lặp lại dữ liệu đã có ở chỗ khác
> - Thêm một migration mới mà không làm hỏng lịch sử migration đã chạy
>
> **Bạn cần có trước:** Chương 8 (SQL và PostgreSQL cơ bản), Chương 10 (Prisma), Chương 12 (kiến trúc). Mở sẵn `app/prisma/schema.prisma` bên cạnh khi đọc.   **Thời gian ước lượng:** 200 phút

Trước khi có LostLink, trường của Đức đã có một hệ thống quản lý đồ thất lạc. Nó là một cuốn sổ kẻ ô đặt ở phòng bảo vệ. Mỗi khi ai nhặt được gì, bác bảo vệ viết một dòng: ngày, món đồ, nhặt ở đâu, ai mang tới. Khi có người tới hỏi, bác lật sổ, dò bằng mắt, và trả lời.

Cuốn sổ ấy hoạt động. Nó cũng có đúng những vấn đề mà mọi cuốn sổ đều có. Có người viết "máy tính", người khác viết "máy tính bỏ túi", người thứ ba viết "casio" — ba dòng ấy nói về cùng một loại đồ nhưng không cách nào gom lại được. Có dòng ghi "hành lang tầng 2", mà trường có ba toà nhà. Muốn biết tháng trước mất bao nhiêu chiếc ô, phải lật từng trang và đếm. Và khi bác bảo vệ nghỉ hưu, mọi thứ bác nhớ trong đầu mà không viết ra sổ thì mất theo.

Thiết kế database là công việc biến cuốn sổ ấy thành một thứ máy đọc được. Không phải bằng cách chụp ảnh từng trang, mà bằng cách trả lời một loạt câu hỏi khó chịu trước khi viết dòng dữ liệu đầu tiên: một tin gồm những thông tin nào, thông tin nào bắt buộc phải có, thông tin nào chỉ được chọn từ một danh sách cho sẵn, hai tin liên quan tới nhau thì mối liên quan ấy được ghi ở đâu, và khi xoá một thứ thì những thứ nối vào nó đi đâu.

Chương này đi qua toàn bộ câu trả lời của LostLink — 18 model, 11 enum, 41 index, và hai index nữa phải viết tay bằng SQL. Với mỗi thứ, câu hỏi luôn là: **vì sao nó tồn tại, và điều gì hỏng nếu bỏ nó đi?**

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng bạn đang thiết kế mẫu phiếu cho cuốn sổ ấy — loại phiếu in sẵn, mỗi món đồ một tờ. Bạn phải quyết định trên tờ giấy có những ô nào, ô nào bắt buộc điền, ô nào là chọn một trong mười bốn lựa chọn có sẵn thay vì viết tự do, và mã số của tờ phiếu được đánh thế nào để tìm lại được. Bạn cũng phải quyết định trước một chuyện nghe rất khô: nếu một lớp học bị giải thể, những tờ phiếu ghi tên lớp đó thì xử lý ra sao — huỷ luôn, hay để trống ô lớp và giữ lại tờ phiếu? Thiết kế database chỉ là làm đúng việc đó, kỹ hơn, và cho một cái tủ hồ sơ có thể chứa hàng trăm nghìn tờ.

---

## 13.1 Vì sao phải quyết trước, và quyết ở đâu

Có một điều làm database khác mọi phần khác của hệ thống: **sửa code thì mất vài phút, sửa cấu trúc dữ liệu đang có dữ liệu thật thì mất vài ngày và có thể mất luôn dữ liệu**. Một component vẽ sai màu thì bạn sửa một dòng và deploy lại. Một cột đặt sai kiểu, sau ba tháng đã có mười nghìn row, thì việc đổi nó là một cuộc di dời có kế hoạch, có bước sao lưu, và có khả năng thất bại giữa chừng.

Vì vậy trong LostLink, mọi quyết định về dữ liệu tập trung vào đúng một file: `app/prisma/schema.prisma`, 543 dòng. Đó là **nguồn sự thật duy nhất** về hình dạng dữ liệu. Từ file đó, Prisma sinh ra hai thứ khác: các file SQL trong `prisma/migrations/` để tạo table thật trong PostgreSQL, và Prisma Client trong `src/generated/prisma/` để TypeScript biết mỗi row có những field nào. Bạn không sửa hai thứ sinh ra ấy; bạn sửa schema rồi bảo Prisma sinh lại.

Đầu file khai hai khối cấu hình, và cả hai đều đáng đọc:

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

Khối `generator` nói Prisma sinh client vào `src/generated/prisma` chứ không vào `node_modules` như mặc định cũ — đây là cách làm của Prisma 7, và lợi ích là client sinh ra nằm trong thư mục dự án nên TypeScript tìm thấy nó chắc chắn hơn. Khối `datasource` khai loại database. Chú ý là **không có dòng `url`** ở đây; chuỗi kết nối được đọc từ biến môi trường qua `prisma.config.ts`, để không ai vô tình commit mật khẩu database lên repository.

Phần còn lại của file chia làm sáu nhóm, ngăn nhau bằng những dòng comment kẻ ngang. Ba nhóm đầu là nền tảng — auth, người dùng, vị trí. Nhóm thứ tư là `Item` và ảnh của nó. Nhóm thứ năm là quá trình: ghép nối, nhận lại đồ, thông báo. Nhóm cuối là những thứ phục vụ vận hành: điểm việc tốt, huy hiệu, nhật ký, khảo sát.

---

## 13.2 Bản đồ toàn cảnh

Trước khi đi vào từng model, hãy nhìn hình dạng chung. Sơ đồ dưới đây là **ERD (Entity Relationship Diagram)** — sơ đồ quan hệ giữa các thực thể — cách vẽ chuẩn để thấy model nào nối với model nào.

```mermaid
erDiagram
    User ||--o{ Account : "accounts"
    User ||--o{ Session : "sessions"
    SchoolClass ||--o{ User : "ClassMembers"
    User ||--o{ SchoolClass : "Homeroom"

    Location ||--o{ QrCode : "qrCodes"
    Location ||--o{ Item : "ItemLocation"
    Location ||--o{ Item : "StorageLocation"
    User ||--o{ QrCode : "createdQrCodes"

    User ||--o{ Item : "Reporter"
    User ||--o{ Item : "ReturnedTo"
    Item ||--o{ ItemImage : "images"

    Item ||--o{ MatchCandidate : "LostSide"
    Item ||--o{ MatchCandidate : "FoundSide"
    User ||--o{ MatchCandidate : "MatchDecider"

    Item ||--o{ Claim : "claims"
    User ||--o{ Claim : "Claimant"
    User ||--o{ Claim : "ClaimReviewer"

    User ||--o{ Notification : "notifications"
    User ||--o{ GoodDeed : "goodDeeds"
    Item ||--o{ GoodDeed : "goodDeeds"
    User ||--o{ UserBadge : "badges"
    Badge ||--o{ UserBadge : "users"

    User ||--o{ AuditLog : "auditLogs"

    User {
        string id PK
        string email UK
        string passwordHash
        Role role
        int points
        string classId FK
    }
    Item {
        string id PK
        string publicId UK
        ItemKind kind
        ItemStatus status
        Category category
        ColorTag colorTag
        datetime occurredAt
        string searchText
        string_array keywords
        string locationId FK
        string reporterId FK
    }
    MatchCandidate {
        string id PK
        float score
        json breakdown
        MatchStatus status
        string lostItemId FK
        string foundItemId FK
    }
    Claim {
        string id PK
        ClaimStatus status
        json answers
        string handoverCode
        string itemId FK
        string claimantId FK
    }
```

*`Item` nối tới `Location` bằng hai đường khác nhau, tới `User` bằng hai đường khác nhau, và tới `MatchCandidate` bằng hai đường khác nhau — đó là lý do mọi quan hệ ở đây đều phải được đặt tên bằng tay.*

Ký hiệu `||--o{` đọc là "một-nhiều": một `User` có nhiều `Notification`, một `Notification` thuộc về đúng một `User`. Đây là dạng quan hệ chiếm phần lớn schema, và cũng là dạng dễ hiểu nhất.

Hai model không xuất hiện trong sơ đồ vì chúng không nối vào ai: `SurveyResponse` — dữ liệu khảo sát, cố ý ẩn danh nên không có foreign key tới `User` — và `SystemSetting`, một table khoá–giá trị hiện chưa có dòng code nào đọc hay ghi. Mục 13.12 nói kỹ về cả hai.

---

## 13.3 Mười một enum, và vì sao không dùng chuỗi tự do

Quay lại cuốn sổ của bác bảo vệ. Ba dòng "máy tính", "máy tính bỏ túi", "casio" là ba cách gọi cùng một thứ, và chúng làm hỏng mọi việc muốn làm với dữ liệu: không lọc được, không đếm được, không gom nhóm được. Cách chữa trong thế giới giấy tờ là in sẵn mười bốn ô vuông và bảo người ghi đánh dấu vào một ô. Cách chữa trong database có tên: **enum** — một type chỉ nhận đúng một tập giá trị đã liệt kê trước.

LostLink có 11 enum, và tất cả đều là type thật trong PostgreSQL chứ không phải chuỗi kèm một constraint kiểm tra:

```prisma
// prisma/schema.prisma
enum Role {
  STUDENT
  TEACHER
  SUPERVISOR
  ADMIN
}

enum ItemKind {
  LOST
  FOUND
}
```

Khi chạy migration, hai khối này biến thành `CREATE TYPE "Role" AS ENUM ('STUDENT', 'TEACHER', 'SUPERVISOR', 'ADMIN')` trong PostgreSQL. Từ lúc đó, một câu `INSERT` với `role = 'TEACHERR'` bị database từ chối thẳng, không cần một dòng code nào của bạn kiểm.

Danh sách đầy đủ, kèm điều đáng biết về từng cái:

| Enum | Giá trị | Ghi chú |
|---|---|---|
| `Role` | `STUDENT` `TEACHER` `SUPERVISOR` `ADMIN` | Thứ tự quyền nằm ở `ROLE_RANK` (0–3), không phải thứ tự khai báo |
| `ItemKind` | `LOST` `FOUND` | Quyết định chiều thời gian khi chấm điểm ghép nối |
| `ItemStatus` | `DRAFT` `ACTIVE` `MATCHED` `CLAIMED` `RETURNED` `ARCHIVED` `REJECTED` | `DRAFT` hiện chưa có code nào đặt |
| `Category` | 14 giá trị, từ `CALCULATOR` tới `OTHER` | Thứ tự hiển thị ở `CATEGORY_ORDER` |
| `ColorTag` | 12 màu, từ `BLACK` tới `MULTICOLOR` | |
| `LocationType` | 13 giá trị, từ `CLASSROOM` tới `OTHER` | |
| `MatchStatus` | `SUGGESTED` `CONFIRMED` `REJECTED` `EXPIRED` | `REJECTED` là vĩnh viễn — engine không hồi sinh cặp đã bị bác bỏ |
| `ClaimStatus` | `PENDING` `VERIFYING` `APPROVED` `REJECTED` `HANDED_OVER` `CANCELLED` | Chuyển trạng thái được kiểm ở `ALLOWED_TRANSITIONS` |
| `StorageState` | `WITH_FINDER` `AT_OFFICE` `RETURNED` | Chỉ có nghĩa với tin `FOUND` |
| `NotificationType` | 10 giá trị, từ `MATCH_SUGGESTED` tới `SYSTEM` | `ITEM_EXPIRING` và `SYSTEM` chưa có code nào gửi |
| `BadgeTier` | `BRONZE` `SILVER` `GOLD` `DIAMOND` | Chỉ để hiển thị |

Lợi ích của enum không chỉ nằm ở database. Prisma sinh ra một type TypeScript tương ứng cho từng enum, nên khi bạn gõ `status: 'ACTIV'` trong code, editor báo đỏ ngay lúc gõ. Một giá trị sai bị chặn ở ba chỗ độc lập: TypeScript lúc bạn viết, Zod lúc dữ liệu từ form đi vào, và PostgreSQL lúc ghi. Ba lớp cho cùng một quy tắc nghe như thừa, nhưng mỗi lớp bắt một loại sai khác nhau — lớp đầu bắt lỗi của bạn, lớp giữa bắt dữ liệu do người dùng gửi lên, lớp cuối bắt cả những đường ghi mà bạn không nghĩ tới, ví dụ một script chạy tay.

> **ĐÁNH ĐỔI.** Enum trong PostgreSQL có một tính chất phải biết trước khi dùng: **thêm giá trị thì dễ, xoá và đổi tên thì rất khó**. Câu `ALTER TYPE "Category" ADD VALUE 'HEADPHONE'` chạy được ngay và không khoá table lâu. Nhưng xoá một giá trị thì PostgreSQL không có lệnh trực tiếp — phải tạo một type mới không chứa giá trị đó, chuyển từng column đang dùng type cũ sang type mới, rồi bỏ type cũ, và toàn bộ chuỗi ấy chạy trong lúc ứng dụng vẫn đang phục vụ người dùng. Kết luận thực dụng: **mọi giá trị enum nên coi như vĩnh viễn**. Khi phân vân giữa "thêm giá trị này ngay" và "chờ xem có cần không", chọn chờ. Khi một tập giá trị có khả năng thay đổi thường xuyên — ví dụ danh sách các kênh gửi thông báo — đừng dùng enum; `channelsSent` trong `Notification` là `String[]` chính vì lý do đó, và mục 13.11 kể chi tiết.

Có một trường hợp thứ ba, nằm giữa enum và chuỗi tự do, và LostLink dùng nó ở hai chỗ. Cột `action` trong `AuditLog` khai kiểu `String`, nhưng ở tầng TypeScript có một type `AuditAction` liệt kê đúng 17 giá trị hợp lệ, và mọi chỗ gọi đều bị kiểm. Lý do chọn cách này: thêm một loại hành động mới không cần migration, mà vẫn không ai gõ sai được. Cái giá là database không tự bảo vệ được — một script chạy tay ghi thẳng vào table sẽ lọt. Với nhật ký thì đánh đổi ấy chấp nhận được; với `role` thì không.

---

## 13.4 Ba model của Auth.js, và luật không sửa

Ba model đầu tiên trong schema — `Account`, `Session`, `VerificationToken` — không phải do bạn thiết kế. Chúng do `@auth/prisma-adapter` quy định, và hình dạng của chúng là một hợp đồng: adapter đọc và ghi vào đúng những field ấy, với đúng những tên ấy.

```prisma
// prisma/schema.prisma
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@index([userId])
  @@map("accounts")
}
```

Một `Account` là một tài khoản bên ngoài mà người dùng đã nối vào — trong LostLink hiện chỉ có Google. Field `provider` chứa `"google"`, `providerAccountId` chứa id của người đó bên phía Google. Constraint `@@unique([provider, providerAccountId])` nói: cùng một tài khoản Google không được nối vào hai người dùng khác nhau.

Ba field token khai `String? @db.Text` thay vì `String` thường, và lý do rất cụ thể: Prisma ánh xạ `String` sang `VARCHAR(191)` ở một số database, còn token OAuth thì dài hơn thế nhiều. Chỉ thị `@db.Text` ép sang kiểu `TEXT` không giới hạn độ dài.

Chú ý là tên field ở đây viết kiểu `snake_case` — `refresh_token`, `expires_at` — trái hẳn với quy ước `camelCase` của toàn bộ phần còn lại của dự án. Không phải ai đó quên; Auth.js quy định đúng những tên ấy. Đây là một ví dụ về việc **hợp đồng với thư viện ngoài thắng quy ước nội bộ**, và cách xử lý đúng là chấp nhận rồi ghi comment, chứ không phải đổi tên rồi tự viết một lớp chuyển đổi.

`Session` gồm `id`, `sessionToken` unique, `userId`, `expires`. Với cấu hình hiện tại của LostLink — `strategy: 'jwt'`, Chương 16 sẽ giải thích — table này gần như luôn rỗng; nó tồn tại chỉ vì adapter cần nó tồn tại. `VerificationToken` gồm `identifier`, `token` unique, `expires`, và một `@@unique([identifier, token])`; nó không có primary key đơn, và chưa có luồng nào trong LostLink ghi vào nó.

> **TỪ HỆ THỐNG THẬT.** Chỉ thị `@@map("accounts")` ở cuối mỗi model làm một việc nhỏ mà nhất quán trong toàn schema: model tên `Account` viết hoa số ít trong code, còn table thật trong PostgreSQL tên `accounts` viết thường số nhiều. Mở `prisma/migrations/20260828063507_init/migration.sql` và bạn sẽ thấy `CREATE TABLE "accounts"`. Hai quy ước đặt tên khác nhau cho hai thế giới khác nhau, và `@@map` là cầu nối. Mọi model trong LostLink đều có một dòng `@@map`, kể cả những model tên không đổi mấy — `Item` thành `items`, `User` thành `users` — vì nhất quán ở đây rẻ hơn phải nhớ chỗ nào có chỗ nào không.

---

## 13.5 User và SchoolClass: người và lớp

Model `User` là chỗ hai thế giới gặp nhau: những field Auth.js cần, và những field LostLink cần.

```prisma
// prisma/schema.prisma
model User {
  id             String    @id @default(cuid())
  name           String?
  email          String?   @unique
  emailVerified  DateTime?
  image          String?
  passwordHash   String?
  role           Role      @default(STUDENT)
  studentCode    String?   @unique
  phone          String?
  telegramChatId String?
  locale         String    @default("vi")
  points         Int       @default(0)
  isActive       Boolean   @default(true)
  lastSeenAt     DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  classId String?
  class   SchoolClass? @relation("ClassMembers", fields: [classId], references: [id], onDelete: SetNull)
```

Dấu `?` sau kiểu nghĩa là **nullable** — field được phép trống. Quyết định cho phép trống hay không là một trong những quyết định thiết kế hay bị làm ẩu nhất, nên đáng đi qua từng field một.

`name` và `email` nullable vì Google về lý thuyết có thể không trả về chúng, và Auth.js khai như vậy. Nhưng `email` có thêm `@unique`, nghĩa là: được phép trống, mà đã có thì không được trùng. Hai quy tắc này không mâu thuẫn — PostgreSQL coi mỗi `NULL` là khác mọi `NULL` khác, nên nhiều row có email trống vẫn hợp lệ.

`passwordHash` nullable vì một tài khoản chỉ đăng nhập bằng Google thì không có mật khẩu. Đây là chỗ mà nullable mang nghĩa nghiệp vụ thật chứ không phải "chưa điền": hàm `authorize` trong `src/server/auth.ts` kiểm cả `!user.passwordHash` và từ chối đăng nhập bằng mật khẩu với những tài khoản như vậy.

`role` có `@default(STUDENT)`, và mặc định này là một quyết định bảo mật trá hình. Nếu mặc định là `ADMIN` thì mọi tài khoản tạo ra bằng bất kỳ đường nào cũng thành quản trị viên. Nguyên tắc chung: **giá trị mặc định của một field quyền phải là mức quyền thấp nhất**.

`points` lưu tổng điểm việc tốt, và ở đây có một điều đáng bàn. Điểm ấy hoàn toàn tính lại được bằng cách cộng cột `points` của mọi row trong `GoodDeed` thuộc về người này. Lưu sẵn một con số tính lại được là **denormalization** — phi chuẩn hoá — và nó là chủ đề của mục 13.9. Lý do ở đây rất cụ thể: bảng vàng sắp xếp người dùng theo điểm giảm dần, và sắp xếp theo một cột có sẵn index thì database làm được ngay, còn sắp xếp theo một tổng phải tính mỗi lần thì phải đọc toàn bộ `good_deeds` rồi mới sắp được.

`isActive` cho phép vô hiệu hoá một tài khoản mà không xoá nó. Xoá thì mất luôn lịch sử; đặt `isActive = false` thì `authorize` từ chối đăng nhập nhưng mọi tin cũ, mọi dòng nhật ký vẫn còn nguyên.

`studentCode` và `locale` là hai field khai sẵn cho tương lai và **hiện chưa có code nào đọc hay ghi**. Nói ra chuyện này quan trọng hơn vẻ ngoài của nó: khi bạn đọc một schema và thấy một field, phản xạ tự nhiên là tin rằng nó đang được dùng. Trong một dự án thật, luôn có vài field như vậy, và biết chúng là field chết giúp bạn không đi tìm code không tồn tại.

Ba index ở cuối model đều có lý do rõ:

```prisma
// prisma/schema.prisma
  @@index([role])
  @@index([classId])
  @@index([points(sort: Desc)])
  @@map("users")
```

`role` được index vì mỗi lần có yêu cầu nhận đồ mới, hệ thống gọi `staffUserIds()` để lấy mọi `SUPERVISOR` và `ADMIN` mà gửi thông báo. `classId` được index vì bảng vàng theo lớp gom điểm theo lớp. `points` được index kèm `sort: Desc` — đây là chi tiết tinh tế: một index thường lưu giá trị tăng dần, và khi truy vấn cần giảm dần thì database đọc ngược index, vẫn được nhưng chậm hơn một chút. Khai `sort: Desc` bảo PostgreSQL lưu sẵn theo chiều giảm, đúng chiều bảng vàng cần.

`SchoolClass` nhỏ hơn nhiều:

```prisma
// prisma/schema.prisma
model SchoolClass {
  id        String   @id @default(cuid())
  name      String   @unique
  grade     Int
  createdAt DateTime @default(now())

  homeroomTeacherId String?
  homeroomTeacher   User?   @relation("Homeroom", fields: [homeroomTeacherId], references: [id], onDelete: SetNull)

  members User[] @relation("ClassMembers")

  @@index([grade])
  @@map("school_classes")
}
```

Ở đây xuất hiện lần đầu một hình dạng sẽ lặp lại nhiều lần: **hai quan hệ khác nhau giữa cùng hai model**. `User` nối với `SchoolClass` theo hai cách — một học sinh thuộc về một lớp (`ClassMembers`), và một giáo viên chủ nhiệm một lớp (`Homeroom`). Prisma không tự đoán được đường nào nối với đường nào khi có nhiều hơn một, nên mỗi quan hệ phải mang một cái tên trong `@relation("...")`, và cái tên ấy phải khớp ở cả hai đầu.

`name @unique` không chỉ để tránh trùng. Nó là điều kiện để hai luồng đăng ký dùng được `upsert` — lệnh "có thì lấy, chưa có thì tạo" — theo tên lớp. Comment trong `signUpAction` giải thích quyết định sản phẩm bên dưới: trường nào cũng có lớp mới mỗi năm, và bắt admin tạo trước toàn bộ danh sách lớp sẽ chặn học sinh đăng ký ngay ngày đầu.

---

## 13.6 Location và QrCode: chỗ và mã

`Location` mô tả một chỗ trong trường. Điểm đáng chú ý là nó vừa là dữ liệu hành chính vừa là dữ liệu hình học:

```prisma
// prisma/schema.prisma
model Location {
  id          String       @id @default(cuid())
  code        String       @unique
  name        String
  type        LocationType @default(CLASSROOM)
  building    String?
  floor       Int?
  description String?
  mapX        Float?
  mapY        Float?
  isHotspot   Boolean      @default(false)
  isActive    Boolean      @default(true)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  qrCodes    QrCode[]
  items      Item[]   @relation("ItemLocation")
  storedHere Item[]   @relation("StorageLocation")

  @@index([type])
  @@index([building, floor])
  @@map("locations")
}
```

`code` là mã người đọc được — `"A203"`, `"CT"` cho căn tin, `"NX"` cho nhà xe. Nó unique vì con người dùng nó để chỉ chỗ. `building` và `floor` tách riêng khỏi `code` dù `"A203"` đã ngầm chứa cả hai; tách ra vì engine ghép nối cần so sánh "cùng toà nhà không" và "cách nhau mấy tầng", mà cắt chuỗi để lấy hai thông tin ấy là cách làm dễ hỏng.

`mapX` và `mapY` là toạ độ phần trăm trong khung bản đồ SVG, giá trị từ 0 tới 100. Chúng phục vụ hai việc: vẽ chấm lên bản đồ trường, và cho engine ghép nối tính khoảng cách khi hai vị trí khác toà nhà.

`isHotspot` là cờ đánh dấu tay, khác hẳn với hàm `getHotspots` tính điểm nóng từ số tin thật. Hai thứ cùng tên mà khác nghĩa trong một hệ thống là mầm gây nhầm; ở đây chúng được giữ vì phục vụ hai mục đích khác nhau — cờ tay để ban giám hiệu đánh dấu chỗ cần chú ý, con số tính được để phản ánh thực tế.

Index `@@index([building, floor])` là một **composite index** — index phức hợp trên nhiều cột — và thứ tự cột trong nó có nghĩa. Index này giúp được truy vấn lọc theo `building` rồi sắp theo `floor`, và cũng giúp được truy vấn chỉ lọc theo `building`. Nhưng nó **không** giúp truy vấn chỉ lọc theo `floor`, vì index sắp xếp theo cột đầu trước. Quy tắc dễ nhớ: composite index dùng được từ trái sang phải, dừng ở đâu cũng được, nhưng không bỏ qua cột đầu.

`QrCode` gắn một mã in ra giấy vào một vị trí:

```prisma
// prisma/schema.prisma
model QrCode {
  id            String    @id @default(cuid())
  code          String    @unique
  label         String?
  scanCount     Int       @default(0)
  lastScannedAt DateTime?
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())

  locationId String
  location   Location @relation(fields: [locationId], references: [id], onDelete: Cascade)

  createdById String?
  createdBy   User?   @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([locationId])
  @@map("qr_codes")
}
```

Hai quan hệ trong cùng một model, hai quy tắc `onDelete` khác nhau, và sự khác nhau ấy nói lên toàn bộ nguyên tắc của mục 13.14. `locationId` là `String` không có dấu `?` — bắt buộc phải có — và dùng `Cascade`: một mã QR dán ở phòng A203 mà phòng A203 bị xoá khỏi hệ thống thì mã ấy không còn nghĩa gì. `createdById` là `String?` và dùng `SetNull`: người tạo ra mã có thể chuyển trường, nhưng tờ giấy vẫn dán trên tường và vẫn quét được.

---

## 13.7 Item — model trung tâm

`Item` là model lớn nhất và quan trọng nhất: một row là một tin, dù là tin báo mất hay tin báo nhặt được. Ba mươi mốt field, chia thành sáu cụm rõ ràng.

**Cụm định danh và trạng thái.**

```prisma
// prisma/schema.prisma
model Item {
  id       String     @id @default(cuid())
  publicId String     @unique
  kind     ItemKind
  status   ItemStatus @default(ACTIVE)
```

`kind` không có `@default` — đây là quyết định có chủ đích. Một tin bắt buộc phải là `LOST` hoặc `FOUND`, và không có giá trị nào đúng hơn giá trị kia để làm mặc định. Khi một field không có mặc định hợp lý, đừng bịa ra một cái; bắt người gọi khai rõ. `status` thì ngược lại: mọi tin đăng qua giao diện đều bắt đầu ở `ACTIVE`, nên mặc định ấy đúng và tiết kiệm một dòng ở mọi chỗ tạo.

**Cụm mô tả món đồ.**

```prisma
// prisma/schema.prisma
  title               String
  category            Category  @default(OTHER)
  colorTag            ColorTag?
  brand               String?
  description         String
  distinguishingMarks String?
  approximateValue    Int?
  isSensitive         Boolean   @default(false)
```

`title` và `description` bắt buộc; mọi thứ còn lại tuỳ chọn. Đường chia ấy phản ánh một quyết định sản phẩm: form báo mất đồ không được dài tới mức người ta bỏ giữa chừng, nên chỉ hai ô là bắt buộc.

`category` mặc định `OTHER`, nhưng hệ thống không để nguyên như vậy — hàm `guessCategory` trong `src/server/services/items.ts` đọc tiêu đề và mô tả rồi đoán loại đồ khi người dùng để nguyên mặc định. Điều đáng học ở hàm này nằm trong comment của nó:

```ts
// src/server/services/items.ts
/**
 * Đoán loại đồ từ tiêu đề và mô tả. Dùng khi người dùng để nguyên "Khác".
 * Trả về null khi không đủ tự tin, để không đoán bừa.
 */
```

Trả về `null` khi không chắc là hành vi đúng của mọi hàm đoán. Đoán bừa một category sai còn tệ hơn để `OTHER`, vì `OTHER` nói thật rằng "chưa biết", còn một category sai nói dối một cách tự tin.

`distinguishingMarks` — đặc điểm riêng — có trọng số cao nhất trong engine ghép nối, và lý do là xác suất: hai chiếc máy tính Casio fx-580 màu đen thì rất nhiều, nhưng hai chiếc cùng có "vết xước hình chữ V ở góc dưới bên phải" thì gần như chắc chắn là một.

`isSensitive` được đặt tự động chứ không do người dùng chọn: `createItemRecord` bật cờ này khi `category` nằm trong `SENSITIVE_CATEGORIES`, hiện gồm `CARD_ID` và `WALLET`. Giấy tờ tuỳ thân và ví thì thông tin phải được che kỹ hơn, và **quyết định che không nên phụ thuộc vào việc người đăng có nhớ tích một ô hay không**.

**Cụm vị trí và thời điểm.**

```prisma
// prisma/schema.prisma
  locationId   String?
  location     Location? @relation("ItemLocation", fields: [locationId], references: [id], onDelete: SetNull)
  locationNote String?
  occurredAt   DateTime
```

`locationNote` tồn tại vì `location` không bao giờ đủ chi tiết. "Phòng A203" là một chỗ; "gần bàn cuối, dãy trái, phòng A203" là chỗ thật sự tìm thấy đồ. Một field chuỗi tự do bên cạnh một field có cấu trúc là mẫu rất hay gặp, và nó không phải thiết kế lười — nó thừa nhận rằng thực tế luôn có phần không nhét vừa vào danh sách chọn sẵn.

`occurredAt` là thời điểm mất hoặc nhặt được, khác với `createdAt` là thời điểm đăng tin. Hai thứ này rất hay bị gộp làm một, và gộp thì hỏng ngay: Đức mất đồ hôm thứ Hai nhưng tới thứ Năm mới đăng tin, còn người nhặt được đăng ngay chiều thứ Hai. Nếu chỉ có `createdAt`, engine ghép nối sẽ thấy hai tin cách nhau ba ngày; với `occurredAt`, nó thấy hai sự kiện xảy ra cùng ngày.

**Cụm người liên hệ.**

```prisma
// prisma/schema.prisma
  reporterId   String?
  reporter     User?   @relation("Reporter", fields: [reporterId], references: [id], onDelete: SetNull)
  contactName  String
  contactClass String?
  contactPhone String?
  contactEmail String?
```

Câu hỏi tự nhiên: đã có `reporter` nối tới `User` rồi, sao còn cần `contactName`? Hai lý do, và cả hai đều đến từ thực tế. Thứ nhất, `reporterId` nullable vì người chưa đăng nhập cũng đăng tin được. Thứ hai, và quan trọng hơn: người đăng không phải lúc nào cũng là người liên hệ. Đức đăng hộ bạn cùng lớp thì tài khoản là của Đức, nhưng số điện thoại và tên phải là của bạn kia. `contactName` là `String` bắt buộc chính vì lý do đó — một tin không có cách nào liên hệ là một tin vô dụng.

**Cụm lưu giữ.**

```prisma
// prisma/schema.prisma
  storageState      StorageState @default(WITH_FINDER)
  holderName        String?
  holderContact     String?
  storageLocationId String?
  storageLocation   Location?    @relation("StorageLocation", fields: [storageLocationId], references: [id], onDelete: SetNull)
  storageNote       String?
```

Đây là quan hệ **thứ hai** giữa `Item` và `Location`, và nó trả lời một câu hỏi khác hẳn quan hệ thứ nhất. `location` là *nơi món đồ bị mất hoặc được nhặt*; `storageLocation` là *nơi món đồ đang được cất*. Nhặt được ở sân bóng, cất ở phòng giám thị — hai chỗ khác nhau, hai cột khác nhau, hai tên quan hệ khác nhau.

Cụm này chỉ có nghĩa với tin `FOUND`. Với tin `LOST` thì không ai đang giữ món đồ cả, nên `createItemRecord` ép `storageState` về `WITH_FINDER` và bỏ qua phần còn lại. Đây là một dạng ràng buộc mà database không diễn đạt được — PostgreSQL không có cách nói "cột này chỉ được điền khi cột kia bằng `FOUND`" trừ khi viết một `CHECK` constraint phức tạp — nên nó được giữ ở tầng service. Biết chỗ nào ràng buộc nằm ngoài database là một phần của việc đọc schema.

**Cụm suy diễn và thống kê.**

```prisma
// prisma/schema.prisma
  searchText String   @default("")
  keywords   String[] @default([])

  viewCount    Int       @default(0)
  resolvedAt   DateTime?
  returnedToId String?
  returnedTo   User?     @relation("ReturnedTo", fields: [returnedToId], references: [id], onDelete: SetNull)
  expiresAt    DateTime?
```

`searchText` và `keywords` là chủ đề riêng của mục 13.9. `viewCount` được tăng bằng một hàm cố ý không `await` ở tầng page, để việc đếm lượt xem không làm chậm việc vẽ trang. `resolvedAt` là thời điểm tin được đóng, và nó tồn tại vì trang thống kê cần tính thời gian xử lý trung bình — một con số không tính được nếu chỉ có `status = 'RETURNED'` mà không biết lúc nào chuyển sang trạng thái ấy. `expiresAt` được đặt bằng `createdAt` cộng 90 ngày, nhưng **hiện chưa có job nào quét nó**; nó là chuẩn bị cho việc dọn tin cũ về sau.

> **DỪNG LẠI VÀ THỬ.** Mở `prisma/schema.prisma`, tìm model `Item`, và đếm xem có bao nhiêu field nullable. Rồi với từng field nullable, tự trả lời một câu: nếu ép nó thành bắt buộc, người dùng nào sẽ không đăng được tin nữa? Bạn sẽ thấy phần lớn dấu `?` trong model này không phải là sự lười biếng mà là một quyết định sản phẩm được viết ra bằng cú pháp database. Làm xong bài này rồi hãy đọc tiếp mục 13.14 — hai mục nói về cùng một thứ từ hai phía.

---

## 13.8 Hai loại id, và vì sao cần cả hai

Model `Item` có hai định danh: `id` và `publicId`. Nhìn qua thì thừa. Nhìn kỹ thì đó là hai thứ phục vụ hai loài khác nhau.

```ts
// src/lib/ids.ts
/**
 * src/lib/ids.ts — sinh mã cho người đọc.
 *
 * Phân biệt hai loại id:
 *   - `id` (cuid) do Prisma sinh: dùng trong URL, trong quan hệ, máy đọc.
 *   - `publicId` (L001, F042): dùng khi nói chuyện với nhau. Bác bảo vệ đọc
 *     "L001" qua loa được, chứ không đọc được "cm3x8q2p40000".
 */
```

`id` là **cuid** — một chuỗi ngẫu nhiên hai mươi mấy ký tự do Prisma sinh ra. Ưu điểm của nó là sinh được ở phía ứng dụng mà không cần hỏi database, gần như không bao giờ trùng, và không tiết lộ thứ tự. Điểm cuối đáng nói: nếu id là số tự tăng 1, 2, 3, thì bất kỳ ai cũng suy ra được hệ thống có bao nhiêu tin, và tin nào đăng trước tin nào — hai thông tin bạn không có lý do gì để cho không.

`publicId` là mã người đọc được, dạng `L001` cho tin mất và `F042` cho tin nhặt được. Nó tồn tại vì con người phải nói với nhau về một tin cụ thể: giám thị đọc mã qua loa, học sinh gõ mã vào ô tìm kiếm, thầy cô ghi mã lên tờ giấy dán vào món đồ.

```ts
// src/lib/ids.ts
/**
 * Mã tin cho người đọc: "L001" cho tin mất, "F001" cho tin nhặt được.
 * Số thứ tự do tầng gọi đưa vào (đếm từ database), hàm này chỉ định dạng.
 */
export function formatPublicId(kind: 'LOST' | 'FOUND', sequence: number): string {
  return `${kind === 'LOST' ? 'L' : 'F'}${String(sequence).padStart(3, '0')}`
}
```

Chú ý câu "số thứ tự do tầng gọi đưa vào". Hàm này thuần — cùng đầu vào luôn cho cùng đầu ra, không chạm database — nên nằm được ở `lib/` và test được trong vài mili giây. Phần chạm database nằm ở chỗ khác:

```ts
// src/server/services/items.ts
async function nextPublicId(kind: ItemKind): Promise<string> {
  const count = await db.item.count({ where: { kind } })
  return formatPublicId(kind, count + 1)
}
```

Cách sinh số thứ tự này có một điểm yếu cần nói thẳng, và nó là một bài học về đọc code có phê phán. Đếm rồi cộng một **không an toàn khi có hai người đăng tin cùng lúc**: cả hai đếm được 41, cả hai định tạo `F042`, và người thứ hai bị constraint `@unique` trên `publicId` từ chối. Ở quy mô một trường học, hai người đăng tin cùng loại trong cùng một phần nghìn giây là chuyện gần như không xảy ra, và khi xảy ra thì người dùng thấy một lỗi và bấm gửi lại. Cách chữa triệt để là dùng một `SEQUENCE` của PostgreSQL. Chỗ này là ví dụ tốt cho một thói quen: **nhận ra điểm yếu, ước lượng xác suất nó xảy ra, rồi quyết định có sửa hay không — thay vì không nhìn thấy nó**.

Cùng file còn hai hàm sinh mã nữa, và bảng chữ cái của chúng đáng để ý:

```ts
// src/lib/ids.ts
/**
 * Bảng chữ cái bỏ các ký tự dễ đọc nhầm: 0/O, 1/I/l.
 * Mã QR dán ở hành lang sẽ có người gõ tay khi camera hỏng.
 */
const UNAMBIGUOUS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
```

Ba mươi mốt ký tự thay vì ba mươi sáu, và năm ký tự bị loại là năm ký tự người ta hay nhìn nhầm. Đây là kiểu quyết định chỉ xuất hiện khi bạn nghĩ tới người dùng cuối đang đứng ở hành lang với một chiếc camera điện thoại bẩn.

---

## 13.9 `searchText` và `keywords`: phi chuẩn hoá có chủ đích

Có một nguyên tắc bạn sẽ gặp trong mọi sách về database: **normalization** — chuẩn hoá — nghĩa là mỗi dữ kiện chỉ được lưu ở đúng một chỗ. Lý do rất chắc: lưu hai chỗ thì sớm muộn hai chỗ lệch nhau, và khi lệch thì không biết chỗ nào đúng.

Hai cột `searchText` và `keywords` trong `Item` vi phạm nguyên tắc ấy một cách có ý thức. Cả hai đều được tính ra từ những cột đã có — `title`, `description`, `distinguishingMarks`, `brand`, `locationNote` — nên chúng không mang thông tin mới nào. Chúng chỉ mang cùng thông tin ấy ở một **hình dạng khác**.

```ts
// src/server/matching/engine.ts
/**
 * Sinh keyword và searchText cho một tin. Gọi ở mọi chỗ tạo hoặc sửa Item,
 * để cột `searchText` và `keywords` không bao giờ lệch với nội dung thật.
 */
export function buildSearchFields(input: {
  title: string
  description: string
  distinguishingMarks?: string | null
  brand?: string | null
  locationNote?: string | null
}) {
  const text = [
    input.title,
    input.description,
    input.distinguishingMarks,
    input.brand,
    input.locationNote,
  ]
    .filter(Boolean)
    .join(' ')
  return {
    searchText: toSearchText(text),
    keywords: keywordList(text),
  }
}
```

Dòng 12 tới 18 gộp năm field thành một chuỗi, bỏ những field trống. Dòng 21 biến chuỗi ấy thành `searchText` — chữ đã bỏ dấu tiếng Việt, bỏ dấu câu, viết thường. Dòng 22 biến nó thành `keywords` — một mảng các token đã mở rộng thêm từ đồng nghĩa.

Vì sao phải lưu sẵn thay vì tính khi cần? Vì tính lại mỗi lần truy vấn nghĩa là **tính cho từng row đang xét**. Khi Đức gõ "máy tính casio" vào ô tìm kiếm, nếu `searchText` không được lưu sẵn, PostgreSQL phải đọc từng row trong table `items`, gọi hàm bỏ dấu trên năm cột của row đó, nối lại, rồi mới so. Với vài nghìn row, đó là vài nghìn lần gọi hàm cho mỗi lần gõ phím. Lưu sẵn thì phép bỏ dấu chạy **một lần lúc ghi** thay vì hàng nghìn lần mỗi lúc đọc — và tỷ lệ đọc trên ghi của hệ thống này vào khoảng vài trăm trên một.

Đó là mặt được. Mặt mất là nguy cơ lệch: nếu ai đó sửa `title` mà quên tính lại `searchText`, thì tìm kiếm sẽ không tìm ra tin đó dù nội dung đã đổi. Cách LostLink chống lệch không phải là hy vọng lập trình viên nhớ, mà là **đặt phép tính vào đúng một hàm và gọi hàm ấy ở mọi đường ghi**: `buildSearchFields` được gọi trong cả `createItemRecord` lẫn `updateItemAction`. Comment ngay trên hàm nói thẳng luật đó, và câu ấy có mặt trong file chính là để người sửa code sau này đọc được.

> **ĐÁNH ĐỔI.** Phi chuẩn hoá luôn đổi ba thứ lấy một thứ. Bạn nhận về tốc độ đọc. Bạn trả bằng dung lượng lưu trữ, bằng thời gian ghi lâu hơn một chút, và bằng một nghĩa vụ mới: mọi đường ghi phải cập nhật dữ liệu suy diễn. Phép thử để quyết định có nên phi chuẩn hoá không gồm hai câu. Một, tỷ lệ đọc trên ghi có lớn không? Với `searchText` là vài trăm trên một, rất lớn. Hai, số đường ghi có ít và đếm được không? Với `Item` là hai đường, cả hai đều gọi chung một hàm. Nếu tỷ lệ đọc/ghi gần một, hoặc nếu có bảy chỗ trong code cùng ghi vào table đó, thì đừng phi chuẩn hoá — bạn sẽ nhận về ít lợi ích và một nguồn lỗi thường trực.

Cột `points` trong `User` là ví dụ thứ hai của cùng mẫu này, và cột `viewCount` trong `Item` là ví dụ thứ ba. Ba chỗ, một lý do: một con số được đọc rất nhiều lần và được ghi rất ít lần.

---

## 13.10 MatchCandidate và Claim: hai model mô tả một quá trình

Đa số model cho tới đây mô tả một **sự vật**: một người, một chỗ, một món đồ. Hai model tiếp theo mô tả một **quá trình** đang diễn ra, và quá trình thì có trạng thái, có người quyết định, có mốc thời gian.

```prisma
// prisma/schema.prisma
model MatchCandidate {
  id        String      @id @default(cuid())
  score     Float
  breakdown Json
  status    MatchStatus @default(SUGGESTED)

  lostItemId  String
  lostItem    Item   @relation("LostSide", fields: [lostItemId], references: [id], onDelete: Cascade)
  foundItemId String
  foundItem   Item   @relation("FoundSide", fields: [foundItemId], references: [id], onDelete: Cascade)

  decidedById String?
  decidedBy   User?     @relation("MatchDecider", fields: [decidedById], references: [id], onDelete: SetNull)
  decidedAt   DateTime?
  notifiedAt  DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([lostItemId, foundItemId])
  @@index([status, score(sort: Desc)])
  @@index([lostItemId])
  @@index([foundItemId])
  @@map("match_candidates")
}
```

Đây là chỗ hình dạng "hai quan hệ tới cùng một model" đạt tới dạng thuần nhất: một `MatchCandidate` nối tới `Item` hai lần, một lần ở vai tin mất và một lần ở vai tin nhặt được. Hai tên quan hệ `LostSide` và `FoundSide` là bắt buộc, và ở phía `Item` chúng xuất hiện lại thành `matchesAsLost` và `matchesAsFound`.

`score` là `Float` từ 0 tới 1, đã làm tròn bốn chữ số. `breakdown` là `Json` chứa toàn bộ lời giải thích: sáu thành phần điểm, mỗi thành phần kèm giá trị thô, trọng số, phần đóng góp và một câu tiếng Việt nói vì sao. Chọn `Json` thay vì sáu column riêng là một quyết định có ý thức, và cái giá của nó rõ ràng: cấu trúc bên trong đổi mỗi khi thêm hoặc bớt một thành phần điểm, mà đổi cấu trúc bên trong một cột `Json` thì không cần migration. Đổi lại, bạn không query được theo từng thành phần bằng SQL thường — muốn tìm "mọi cặp có điểm vị trí bằng 1" thì phải dùng toán tử JSON của PostgreSQL, và không index nào giúp.

Constraint `@@unique([lostItemId, foundItemId])` làm hai việc cùng lúc. Nó chặn tạo trùng một cặp — chạy lại engine ghép nối nhiều lần không sinh ra bản sao. Và nó cho phép tra một cặp bằng `findUnique` với khoá phức hợp, nhanh hơn `findFirst` với hai điều kiện.

`Claim` mô tả quá trình một người xin nhận lại món đồ:

```prisma
// prisma/schema.prisma
model Claim {
  id     String      @id @default(cuid())
  status ClaimStatus @default(PENDING)

  itemId String
  item   Item   @relation(fields: [itemId], references: [id], onDelete: Cascade)

  claimantId String
  claimant   User   @relation("Claimant", fields: [claimantId], references: [id], onDelete: Cascade)

  message      String?
  answers      Json     @default("[]")
  evidenceUrls String[] @default([])

  handoverCode    String?
  reviewedById    String?
  reviewedBy      User?     @relation("ClaimReviewer", fields: [reviewedById], references: [id], onDelete: SetNull)
  reviewedAt      DateTime?
  handedOverAt    DateTime?
  rejectionReason String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([itemId, status])
  @@index([claimantId])
  @@index([status])
  @@map("claims")
}
```

`claimantId` là `String` không nullable — phải đăng nhập mới gửi được yêu cầu nhận đồ, khác với việc đăng tin thì không bắt buộc. Đường chia ấy có lý do: đăng tin là cho đi thông tin, nhận đồ là lấy về một món đồ có giá trị, và việc thứ hai cần biết chắc ai đang đứng đó.

`answers` là `Json` chứa một mảng các cặp `{ question, answer }`, và điểm tinh tế nằm ở chỗ **câu hỏi được lưu kèm câu trả lời** thay vì chỉ lưu id câu hỏi. Bộ câu hỏi xác minh được sinh động từ dữ liệu của tin, nên nó thay đổi khi tin được sửa. Nếu chỉ lưu id, thì sáu tháng sau khi đọc lại một yêu cầu cũ, bạn thấy câu trả lời "màu xanh" mà không biết nó trả lời cho câu hỏi nào. Lưu cả câu hỏi làm dữ liệu lặp, nhưng nó là **bản chụp tại thời điểm** chứ không phải bản sao của một thứ đang sống — hai chuyện khác nhau, và loại thứ hai mới là loại nguy hiểm.

`handoverCode` là mã sáu chữ số sinh ra lúc duyệt. Chương 16 kể chi tiết về nó; ở đây chỉ cần thấy nó nullable, vì một yêu cầu chưa được duyệt thì chưa có mã.

Ba index của `Claim` là một câu chuyện nhỏ trong lịch sử dự án, và mục 13.16 sẽ kể.

---

## 13.11 Thông báo, gamification, và một quan hệ n–n thật

`Notification` đơn giản về cấu trúc nhưng có một field đáng bàn:

```prisma
// prisma/schema.prisma
model Notification {
  id     String           @id @default(cuid())
  userId String
  user   User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  type   NotificationType
  title  String
  body   String
  url    String?
  meta   Json?

  isRead       Boolean   @default(false)
  readAt       DateTime?
  channelsSent String[]  @default([])

  createdAt DateTime @default(now())

  @@index([userId, isRead, createdAt(sort: Desc)])
  @@map("notifications")
}
```

`channelsSent` là `String[]` chứa các giá trị `'IN_APP'`, `'EMAIL'`, `'TELEGRAM'`, ghi vào sau khi gửi xong từng kênh. Nhìn qua thì đây là ứng viên hoàn hảo cho một enum. Nhưng thêm một kênh gửi mới — Zalo, chẳng hạn — thì với enum phải chạy migration, còn với `String[]` thì chỉ cần sửa code. Với một danh sách được kỳ vọng sẽ dài ra, chuỗi tự do là lựa chọn đúng; với một danh sách được kỳ vọng đứng yên như `Role`, enum là lựa chọn đúng. **Phép thử: tập giá trị này thay đổi nhanh hơn hay chậm hơn cấu trúc database?**

Index `@@index([userId, isRead, createdAt(sort: Desc)])` là ví dụ đẹp nhất trong schema cho việc một index phục vụ nhiều truy vấn. Chuông thông báo cần ba thứ: danh sách thông báo của một người sắp mới nhất trước, số thông báo chưa đọc của người đó, và danh sách chỉ những cái chưa đọc. Cả ba đều bắt đầu bằng lọc `userId`, nên cột đầu đúng. Hai truy vấn sau lọc thêm `isRead`, nên cột thứ hai đúng. Cả ba đều sắp theo `createdAt` giảm dần, nên cột thứ ba đúng chiều. Ba cột, đúng thứ tự, ba truy vấn được phục vụ.

Nhóm gamification gồm ba model, và nó chứa quan hệ **n–n** duy nhất trong schema:

```prisma
// prisma/schema.prisma
model UserBadge {
  id       String   @id @default(cuid())
  userId   String
  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  badgeId  String
  badge    Badge    @relation(fields: [badgeId], references: [id], onDelete: Cascade)
  earnedAt DateTime @default(now())

  @@unique([userId, badgeId])
  @@index([userId])
  @@map("user_badges")
}
```

Một người có nhiều huy hiệu, và một huy hiệu thuộc về nhiều người. Quan hệ ấy không thể diễn đạt bằng một foreign key ở một trong hai phía — bạn không nhét được một danh sách vào một cột. Cách giải là một model thứ ba, gọi là **join table** — table nối — mà mỗi row là một cặp: người này, huy hiệu kia.

Prisma có cú pháp ngắn hơn cho n–n, viết `badges Badge[]` ở một phía và `users User[]` ở phía kia, rồi để Prisma tự tạo table nối ẩn. LostLink không dùng cách ấy, và lý do nằm ở field `earnedAt`. Một table nối ẩn chỉ chứa hai foreign key; khi quan hệ mang thêm thông tin của riêng nó — nhận huy hiệu lúc nào — thì bạn phải khai table nối tường minh. Quy tắc: **nếu quan hệ n–n có bất kỳ thuộc tính nào của riêng nó, khai table nối bằng tay**.

Constraint `@@unique([userId, badgeId])` chặn việc trao trùng một huy hiệu cho cùng một người. Và ở tầng code còn một lớp nữa: `checkBadges` bọc lệnh tạo trong `.catch(() => {})`, để nếu hai luồng chạy song song cùng cố trao một huy hiệu thì luồng thua cuộc bị constraint từ chối và lỗi ấy được nuốt, thay vì làm hỏng cả thao tác đang chạy. Đây là mẫu "để database làm trọng tài" — thay vì đọc trước rồi ghi, cứ ghi và xử lý trường hợp bị từ chối.

> **CHẾ ĐỘ HỎNG.** Model `Badge` có field `metric` kiểu `String` với mặc định `"returned_count"`, và hàm `checkBadges` chỉ hiểu đúng ba giá trị: `returned_count`, `found_count`, `points`. Nếu ai đó thêm một badge với `metric = "helped_count"`, code sẽ lấy `metrics[badge.metric] ?? 0`, luôn được 0, và badge ấy **không bao giờ được trao cho ai**. Không có lỗi nào hiện ra, không có dòng log nào được ghi — nó hỏng im lặng. Đây là cái giá của việc dùng chuỗi tự do ở chỗ lẽ ra nên là enum, và nó cho thấy quy tắc ở mục 13.3 có hai chiều: chuỗi tự do đúng khi tập giá trị hay đổi và **có người ngoài đọc**, sai khi tập giá trị được code diễn giải theo cách cứng. Cách phát hiện: sau khi thêm badge mới, kiểm tra xem đã có ai nhận được nó chưa sau vài ngày.

---

## 13.12 Nhật ký, và hai model đứng riêng

```prisma
// prisma/schema.prisma
model AuditLog {
  id        String  @id @default(cuid())
  actorId   String?
  actor     User?   @relation(fields: [actorId], references: [id], onDelete: SetNull)
  action    String
  entity    String
  entityId  String?
  before    Json?
  after     Json?
  ip        String?
  userAgent String?

  createdAt DateTime @default(now())

  @@index([entity, entityId])
  @@index([actorId, createdAt(sort: Desc)])
  @@map("audit_logs")
}
```

`AuditLog` ghi lại ai làm gì với cái gì. Ba field `entity`, `entityId`, `action` là chuỗi tự do vì table này phải ghi được về mọi loại đối tượng — hôm nay là `Item` và `Claim`, ngày mai có thể là một loại mới — và một enum sẽ bắt bạn chạy migration mỗi lần thêm.

Hai index phục vụ hai câu hỏi khác nhau mà người vận hành hay hỏi. `@@index([entity, entityId])` trả lời "tin L001 đã trải qua những gì". `@@index([actorId, createdAt(sort: Desc)])` trả lời "người này đã làm những gì, mới nhất trước".

Quy tắc `onDelete: SetNull` trên `actorId` là quy tắc quan trọng nhất trong toàn bộ schema, và mục 13.14 sẽ giải thích vì sao.

Hai model cuối đứng ngoài mọi quan hệ. `SurveyResponse` lưu kết quả khảo sát học sinh, và nó **cố ý không có foreign key tới `User`**:

```prisma
// prisma/schema.prisma
model SurveyResponse {
  id              String   @id @default(cuid())
  respondentClass String
  grade           Int
  lostCount       Int
  lostCategories  String[] @default([])
  lostLocations   String[] @default([])
  recoveredCount  Int      @default(0)
  comment         String?
  createdAt       DateTime @default(now())

  @@index([grade])
  @@map("survey_responses")
}
```

Không có `userId` nghĩa là không cách nào truy ngược một câu trả lời về một học sinh cụ thể. Đây không phải thiếu sót — đó là điều kiện để học sinh trả lời thật. Nếu có `userId`, thì dù bạn hứa không đọc, học sinh vẫn biết là đọc được, và ô "nhận xét" sẽ toàn những câu vô hại. Ẩn danh trong thiết kế dữ liệu chỉ có nghĩa khi **mối nối không tồn tại**, không phải khi nó tồn tại mà bạn hứa không dùng. Nhất quán với quyết định đó, `submitSurveyAction` cũng không gọi `requireUser()`.

`SystemSetting` là một table khoá–giá trị với `key` làm primary key kiểu `String` — model duy nhất trong schema không dùng cuid. Hiện **không có dòng code nào chạm tới nó**. Nó là chỗ dự phòng cho việc chỉnh tham số nghiệp vụ từ giao diện admin thay vì từ biến môi trường. Một model chưa dùng nằm trong schema là chuyện chấp nhận được nếu nó rẻ và có lý do; điều không chấp nhận được là không ai biết nó chưa dùng.

---

## 13.13 Quan hệ 1–n và n–n: cách Prisma diễn đạt

Gom lại phần cú pháp, vì nó lặp lại ở mọi model và hiểu một lần là xong.

Một quan hệ **1–n** trong Prisma luôn được viết ở hai phía. Phía "nhiều" giữ foreign key thật:

```prisma
// prisma/schema.prisma
model ItemImage {
  id          String   @id @default(cuid())
  itemId      String
  url         String
  width       Int?
  height      Int?
  blurDataUrl String?
  order       Int      @default(0)
  createdAt   DateTime @default(now())

  item Item @relation(fields: [itemId], references: [id], onDelete: Cascade)

  @@index([itemId])
  @@map("item_images")
}
```

Dòng `item Item @relation(fields: [itemId], references: [id], ...)` đọc là: field `item` trỏ tới một row của `Item`, mối nối được lưu trong cột `itemId` của table này, và nó trỏ tới cột `id` của table kia. Phía "một" chỉ có một dòng, không có `@relation` chi tiết: trong model `Item` là `images ItemImage[]`.

Điểm dễ nhầm cho người mới: **cột `itemId` là thật, field `item` là ảo**. Trong table `item_images` của PostgreSQL chỉ có cột `itemId`; `item` là thứ Prisma dựng ra để bạn viết `image.item.title` trong TypeScript. Cùng lý do, `images` trong model `Item` cũng không phải một cột — nó là câu truy vấn ngược mà Prisma chạy khi bạn yêu cầu.

Index `@@index([itemId])` gần như luôn cần cho phía "nhiều". Không có nó, câu "lấy mọi ảnh của tin này" phải quét toàn bộ table ảnh. PostgreSQL không tự tạo index cho foreign key — nó tạo cho primary key và cho unique constraint, nhưng foreign key thì không — nên bạn phải khai bằng tay. Đây là lỗi bỏ sót phổ biến nhất trong thiết kế database.

Còn n–n thì như mục trước đã nói: một model thứ ba, hai foreign key, và một `@@unique` trên cặp ấy.

`ItemImage` cũng chứa một chỗ lệch đáng biết. Trong file `prisma/seed-images.ts`, ảnh mẫu được sinh đủ cả `width`, `height`, `blurDataUrl`. Nhưng ở luồng chạy thật, `createItemRecord` **chỉ ghi `url` và `order`**. Nghĩa là ảnh do người dùng tải lên luôn có ba field ấy bằng `null`, và trang sẽ nhảy layout khi ảnh tải xong vì trình duyệt không biết trước kích thước. Bước sinh chúng cho ảnh thật chưa có, dự kiến đặt ở `services/upload.ts`. Ghi chỗ chưa hoàn thiện ra giấy trắng mực đen là một phần của tài liệu tốt.

---

## 13.14 `onDelete`: Cascade hay SetNull

Mỗi foreign key phải trả lời một câu hỏi: **khi row cha bị xoá thì row con đi đâu?** Trong LostLink chỉ có hai câu trả lời được dùng, và ranh giới giữa chúng là một nguyên tắc gọn:

> **`Cascade` khi row con không còn nghĩa nếu thiếu row cha. `SetNull` khi row con vẫn có nghĩa.**

`Cascade` nghĩa là xoá theo. `SetNull` nghĩa là giữ row con lại và đặt foreign key về `null` — nên field ấy bắt buộc phải nullable, và Prisma sẽ báo lỗi nếu bạn khai `SetNull` cho một field không có dấu `?`.

Bảng dưới đây liệt kê mọi quan hệ trong schema, gom theo quy tắc:

| Quan hệ | Quy tắc | Vì sao |
|---|---|---|
| `Account` → `User` | Cascade | Token OAuth của một người đã xoá là rác |
| `Session` → `User` | Cascade | Như trên |
| `QrCode` → `Location` | Cascade | Mã QR của một phòng không còn tồn tại thì vô nghĩa |
| `ItemImage` → `Item` | Cascade | Ảnh mồ côi không hiển thị ở đâu được |
| `MatchCandidate` → `Item` (cả hai phía) | Cascade | Một cặp cần đủ hai vế |
| `Claim` → `Item` | Cascade | Yêu cầu nhận một món đồ đã bị xoá thì không xử lý được |
| `Claim` → `User` (claimant) | Cascade | Yêu cầu không có người gửi thì không duyệt cho ai |
| `Notification` → `User` | Cascade | Thông báo không có người nhận |
| `GoodDeed` → `User` | Cascade | Điểm không thuộc về ai |
| `UserBadge` → `User` và → `Badge` | Cascade | Bản ghi nối, mất một đầu là hỏng |
| `User` → `SchoolClass` | SetNull | Xoá lớp không được xoá học sinh |
| `SchoolClass` → `User` (chủ nhiệm) | SetNull | Giáo viên nghỉ thì lớp vẫn còn |
| `Item` → `Location` (nơi xảy ra và nơi cất) | SetNull | Bỏ một phòng khỏi danh sách không được xoá lịch sử tin |
| `Item` → `User` (reporter, returnedTo) | SetNull | Học sinh ra trường, tin vẫn còn giá trị thống kê |
| `QrCode` → `User` (createdBy) | SetNull | Mã vẫn dùng được sau khi người tạo rời đi |
| `MatchCandidate` → `User` (decidedBy) | SetNull | Quyết định vẫn có hiệu lực |
| `Claim` → `User` (reviewedBy) | SetNull | Như trên |
| `GoodDeed` → `Item` | SetNull | Xoá tin không được xoá công của người nhặt |
| `AuditLog` → `User` | SetNull | Nhật ký phải sống lâu hơn tài khoản |

Bây giờ tới phần đáng nhớ nhất: **chọn sai thì hậu quả cụ thể là gì?**

**Nếu `AuditLog` → `User` là Cascade.** Đây là kịch bản nguy hiểm nhất trong danh sách. Một tài khoản làm việc mờ ám, ai đó phát hiện, và người đó bị xoá tài khoản. Với `Cascade`, mọi dòng nhật ký ghi lại hành vi của người đó biến mất cùng lúc — xoá tài khoản trở thành cách xoá bằng chứng, và nó xảy ra bằng một cú bấm nút mà người bấm có thể không hiểu hậu quả. Với `SetNull`, dòng nhật ký ở lại, cột `actorId` thành `null`, và bạn vẫn đọc được hành động gì đã xảy ra, lúc nào, từ IP nào.

**Nếu `Item` → `User` (reporter) là Cascade.** Cuối mỗi năm học có một khối ra trường. Nếu ai đó dọn dẹp tài khoản của khối đó, toàn bộ tin họ từng đăng biến mất, kéo theo mọi thống kê ba năm qua. Số liệu "trường này mất bao nhiêu đồ mỗi tháng" sụt một mảng lớn mà không ai hiểu vì sao. Với `SetNull`, tin ở lại, và `contactName` — nhớ là nó bắt buộc và độc lập với `reporter` — vẫn giữ tên người liên hệ.

**Nếu `Item` → `Location` là Cascade.** Trường sửa lại phòng học, admin xoá vị trí "Phòng A203" khỏi danh sách. Với `Cascade`, mọi tin từng ghi mất đồ ở A203 biến mất, kéo theo mọi `ItemImage`, mọi `MatchCandidate` và mọi `Claim` của những tin ấy — một thao tác quản trị nghe vô hại xoá hàng trăm row ở bốn table.

**Ngược lại, nếu `ItemImage` → `Item` là SetNull.** Xoá một tin để lại những row ảnh có `itemId = null`. Chúng không hiện ở đâu, không ai xoá chúng, và file ảnh tương ứng vẫn nằm trong kho lưu trữ mãi mãi. Đây là **orphan record** — row mồ côi — và cái hại của nó không phải là hỏng ngay mà là tích tụ: sau một năm, table ảnh có mấy nghìn row vô dụng, mỗi query đọc bảng đó chậm hơn một chút, và không ai biết chúng từ đâu ra.

> **ĐÁNH ĐỔI.** `Cascade` gọn nhưng nguy hiểm, vì hậu quả của nó lan xa hơn nơi bạn bấm nút. Xoá một `Item` trong LostLink kéo theo `ItemImage`, `MatchCandidate` và `Claim` — ba table, và `MatchCandidate` thì bị xoá cả từ phía kia của cặp, tức là một tin hoàn toàn khác cũng mất gợi ý ghép nối. Hệ thống xử lý chuyện này không phải bằng cách đổi sang `SetNull`, mà bằng cách chặn ở tầng nghiệp vụ: `deleteItemAction` từ chối xoá tin đã ở trạng thái `RETURNED`, với thông báo "Tin đã hoàn tất bàn giao thì không xoá được, để giữ lịch sử. Hãy lưu trữ nó." Nguyên tắc rộng hơn: **quy tắc `onDelete` là lưới an toàn cuối cùng, không phải chính sách nghiệp vụ**. Chính sách nghiệp vụ nằm ở tầng service, nơi nó nói được tiếng Việt với người dùng.

---

## 13.15 Index: từng cái, và truy vấn nó phục vụ

Index là một cấu trúc phụ mà database dựng thêm để tìm nhanh. So sánh quen thuộc là mục lục cuối sách: muốn tìm từ "cursor" xuất hiện ở trang nào, bạn tra mục lục thay vì lật từng trang. Cái giá của mục lục cũng giống nhau ở cả hai thế giới — nó chiếm thêm giấy, và mỗi lần sửa nội dung sách thì phải sửa mục lục theo.

Vì mỗi index làm chậm mọi thao tác ghi vào table đó, **mỗi index phải có một truy vấn cụ thể biện hộ cho nó**. Bảng dưới đây liệt kê toàn bộ 41 index trong migration đầu tiên, kèm truy vấn mà nó phục vụ.

| Index | Table | Truy vấn nó phục vụ |
|---|---|---|
| `items_kind_status_createdAt_idx` | `items` | Trang danh sách: lọc `kind`, lọc `status`, sắp `createdAt DESC`. Index quan trọng nhất trong hệ thống |
| `items_publicId_key` | `items` | Unique. Tra tin theo mã `"L001"` khi người dùng gõ vào ô tìm kiếm |
| `items_category_idx` | `items` | Bước lọc thô của engine ghép nối dùng `category IN (...)`; trang danh sách cũng lọc theo category |
| `items_colorTag_idx` | `items` | Lọc theo màu ở trang danh sách |
| `items_locationId_idx` | `items` | `getHotspots` gom theo `locationId`; trang bản đồ lọc theo một vị trí |
| `items_occurredAt_idx` | `items` | `fetchCandidates` giới hạn cửa sổ ±75 ngày quanh `occurredAt` — một range scan |
| `items_reporterId_idx` | `items` | "Tin của tôi" ở trang cá nhân; `checkBadges` đếm theo `reporterId` và `kind` |
| `match_candidates_status_score_idx` | `match_candidates` | Bảng ghép nối ở khu admin: lọc `status`, sắp `score DESC` |
| `match_candidates_lostItemId_foundItemId_key` | `match_candidates` | Unique. Chặn cặp trùng, và cho phép `findUnique` với khoá phức hợp |
| `match_candidates_lostItemId_idx` / `_foundItemId_idx` | `match_candidates` | `getItemMatches` dùng `OR: [{lostItemId}, {foundItemId}]` — PostgreSQL cần index riêng cho từng nhánh của `OR` |
| `claims_itemId_status_idx` | `claims` | Đếm yêu cầu còn lại của cùng món đồ theo trạng thái. Xem mục 13.16 |
| `claims_claimantId_idx` | `claims` | "Yêu cầu của tôi"; kiểm trùng theo `itemId` và `claimantId` |
| `claims_status_idx` | `claims` | `listClaims` lọc theo trạng thái ở khu admin |
| `notifications_userId_isRead_createdAt_idx` | `notifications` | Một index cho ba việc: danh sách, đếm chưa đọc, sắp mới nhất trước |
| `good_deeds_userId_createdAt_idx` | `good_deeds` | Lấy 30 việc tốt gần nhất của một người |
| `users_email_key` | `users` | Unique. `authorize` tra theo email mỗi lần đăng nhập |
| `users_studentCode_key` | `users` | Unique. Chưa dùng, nhưng constraint nên có từ đầu |
| `users_role_idx` | `users` | `staffUserIds()` lấy mọi `SUPERVISOR` và `ADMIN` mỗi lần có claim mới |
| `users_classId_idx` | `users` | Bảng vàng theo lớp gom điểm theo `classId` |
| `users_points_idx` (`DESC`) | `users` | Bảng vàng sắp theo `points DESC`, không cần sort lại |
| `school_classes_name_key` | `school_classes` | Unique. `upsert` theo tên lớp ở hai luồng đăng ký cần đúng constraint này |
| `school_classes_grade_idx` | `school_classes` | Lọc theo khối |
| `locations_code_key` | `locations` | Unique. Seed tra theo code; admin nhập code tay |
| `locations_type_idx` | `locations` | Lọc theo loại vị trí |
| `locations_building_floor_idx` | `locations` | Trang bản đồ gom theo toà rồi tầng; trang in QR sắp theo `building` rồi `code` |
| `qr_codes_code_key` | `qr_codes` | Unique. Tra mỗi lần quét — đường nóng nhất khi học sinh dùng điện thoại |
| `qr_codes_locationId_idx` | `qr_codes` | Kiểm vị trí nào đã có mã khi sinh mã hàng loạt |
| `item_images_itemId_idx` | `item_images` | Lấy ảnh của một tin |
| `badges_code_key` | `badges` | Unique |
| `user_badges_userId_badgeId_key` | `user_badges` | Unique — chặn trao trùng |
| `user_badges_userId_idx` | `user_badges` | Lấy huy hiệu của một người ở bảng vàng |
| `audit_logs_entity_entityId_idx` | `audit_logs` | "Lịch sử của tin L001" |
| `audit_logs_actorId_createdAt_idx` | `audit_logs` | "Người này đã làm gì" |
| `survey_responses_grade_idx` | `survey_responses` | Gom kết quả khảo sát theo khối |
| 6 index của Auth.js | `accounts`, `sessions`, `verification_tokens` | Do adapter quy định |

Trong bảng ấy, `items_kind_status_createdAt_idx` xứng đáng được nhìn kỹ vì nó minh hoạ quy tắc thiết kế composite index quan trọng nhất:

```prisma
// prisma/schema.prisma
  @@index([kind, status, createdAt(sort: Desc)])
```

Ba cột, đúng thứ tự, và thứ tự ấy theo quy tắc **equality trước, range và sort sau**. `kind` và `status` là điều kiện so bằng — `kind = 'FOUND'`, `status IN (...)` — nên chúng đứng trước. `createdAt` là cột dùng để sắp xếp, nên nó đứng cuối. Với thứ tự này, PostgreSQL nhảy thẳng tới vùng của index chứa đúng `kind` và `status` cần, rồi đọc tuần tự theo chiều `createdAt` giảm dần đã sắp sẵn — không cần một bước sort riêng nào.

Đảo thứ tự lại thành `[createdAt, kind, status]` thì index gần như vô dụng cho truy vấn này: nó sắp theo thời gian trước, nên các row cùng `kind` và `status` nằm rải khắp index.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn tự kiểm chứng một index có được dùng không, chạy trong thư mục `lostlink-school/`: `docker compose exec db psql -U postgres -d lostlink` để vào PostgreSQL, rồi gõ `EXPLAIN ANALYZE SELECT * FROM items WHERE kind = 'FOUND' AND status = 'ACTIVE' ORDER BY "createdAt" DESC LIMIT 20;`. Đọc dòng đầu của kết quả: nếu thấy `Index Scan using items_kind_status_createdAt_idx` thì index đang được dùng; nếu thấy `Seq Scan on items` thì PostgreSQL đang đọc toàn bộ table. Một lưu ý làm nhiều người bối rối lần đầu: với một table chỉ có vài trăm row, PostgreSQL **cố ý** chọn `Seq Scan` vì đọc hết còn nhanh hơn tra index rồi nhảy. Muốn thấy index thật sự được dùng, cần một table đủ lớn.

---

## 13.16 Hai index Prisma không khai được

Tài liệu thiết kế database viết ngày 28/08/2026 kết thúc mục về index bằng một đoạn thừa nhận ba chỗ còn thiếu: `items.searchText` chưa có index dù `listItems` dùng `contains` trên nó, `items.keywords` chưa có index dù dùng với `hasSome`, và `claims` chưa có index phức hợp `(itemId, status)` dù hai hàm đang dùng đúng cặp cột đó.

Migration thứ hai của dự án ra đời để sửa cả ba. Đây là một ví dụ tốt cho quy trình thật: tài liệu ghi lại điều đã biết là thiếu, rồi một thay đổi có tên đến sau và vá đúng những chỗ ấy.

Chỗ thứ ba dễ nhất, vì Prisma khai được:

```sql
-- prisma/migrations/20260828080031_claims_composite_index/migration.sql
-- DropIndex
DROP INDEX "claims_itemId_idx";

-- CreateIndex
CREATE INDEX "claims_itemId_status_idx" ON "claims"("itemId", "status");
```

Index cũ chỉ có một cột bị bỏ đi, thay bằng index hai cột. Bỏ được vì composite index dùng được từ trái sang: mọi truy vấn từng dùng `claims_itemId_idx` giờ dùng cột đầu của index mới. Giữ cả hai là trả tiền hai lần cho một việc.

Hai chỗ còn lại thì Prisma **không có cú pháp để khai**, và lý do đáng hiểu. Cú pháp `@@index([...])` của Prisma sinh ra index B-tree — loại mặc định của PostgreSQL, tốt cho so bằng, so lớn nhỏ, và sắp xếp. Nhưng hai truy vấn ở đây cần một loại index khác hẳn, tên là **GIN (Generalized Inverted Index)** — index đảo ngược tổng quát — và Prisma chưa hỗ trợ khai nó, cũng chưa hỗ trợ khai `CREATE EXTENSION`.

Cách giải là viết SQL thẳng vào file migration. Prisma vẫn chạy file ấy như mọi migration khác; nó chỉ không sinh ra được đoạn SQL đó cho bạn.

```sql
-- prisma/migrations/20260828080031_claims_composite_index/migration.sql
-- ─────────────────────────────────────────────────────────────
-- Hai index dưới đây không khai báo được trong schema.prisma vì Prisma chưa
-- hỗ trợ GIN index và extension. Chúng được viết tay bằng SQL, và Prisma vẫn
-- áp dụng chúng bình thường khi chạy migrate.
--
-- 1. GIN trên cột mảng `keywords`.
--    Truy vấn `keywords: { hasSome: [...] }` dịch ra SQL là `keywords && ARRAY[...]`.
--    Không có index, Postgres phải đọc từng row và so mảng — chi phí tăng
--    tuyến tính theo số tin. GIN đảo ngược quan hệ đó: nó lưu "từ khoá X có ở
--    những row nào", nên tìm theo từ khoá trở thành tra bảng.
--
-- 2. GIN trigram trên `searchText`.
--    Truy vấn `searchText: { contains: '...' }` dịch ra `LIKE '%...%'`. Dấu %
--    ở đầu khiến index B-tree thông thường vô dụng. Extension pg_trgm cắt chuỗi
--    thành các cụm ba ký tự và index chúng, nhờ vậy LIKE hai đầu vẫn dùng được
--    index. Nó cũng cho phép tìm gần đúng bằng toán tử `%` sau này.
--
-- ĐÁNH ĐỔI: mỗi index làm chậm thao tác ghi và tốn thêm dung lượng. Với hệ
-- thống này, tỷ lệ đọc trên ghi vào khoảng vài trăm trên một, nên đánh đổi đó
-- rõ ràng có lợi.
-- ─────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "items_keywords_gin_idx" ON "items" USING GIN ("keywords");

CREATE INDEX IF NOT EXISTS "items_search_text_trgm_idx"
  ON "items" USING GIN ("searchText" gin_trgm_ops);
```

Hai câu cuối là toàn bộ phần chạy được; hai mươi dòng phía trên là comment, và tỷ lệ ấy không phải là thừa. Một câu `CREATE INDEX ... USING GIN` đọc lên không tự nói được vì sao nó tồn tại, và người mở file này sáu tháng sau cần biết.

Hãy hiểu **inverted index** — index đảo ngược — bằng hình ảnh quen thuộc. Một cuốn sách bình thường sắp theo trang: trang 1 có những từ nào, trang 2 có những từ nào. Muốn tìm từ "cursor" thì phải lật hết. Mục lục cuối sách đảo ngược quan hệ ấy: từ "cursor" có ở những trang nào. GIN làm đúng việc đó cho một cột mảng — nó lưu, với mỗi từ khoá, danh sách các row chứa từ khoá ấy. Câu hỏi "tin nào có ít nhất một trong các từ khoá này" từ chỗ phải đọc mọi row trở thành tra một bảng.

Còn **trigram** là cách xử lý một bài toán khác. Truy vấn `searchText: { contains: 'casio' }` dịch ra `LIKE '%casio%'`, và dấu `%` ở đầu là thứ giết mọi index B-tree: B-tree sắp chuỗi theo thứ tự bảng chữ cái, nên nó tìm được "bắt đầu bằng casio" nhưng không tìm được "chứa casio ở đâu đó". Extension `pg_trgm` cắt mọi chuỗi thành các cụm ba ký tự liên tiếp — "casio" thành `cas`, `asi`, `sio` cộng vài cụm biên — rồi index các cụm ấy bằng GIN. Tìm chuỗi con trở thành tìm những row chứa đủ các cụm ba ký tự cần thiết.

Hai chỉ thị `IF NOT EXISTS` không phải trang trí. Chúng làm câu lệnh **idempotent** — chạy nhiều lần cho cùng kết quả — nên nếu migration bị chạy lại vì một lý do nào đó, nó không thất bại giữa chừng.

> **TỪ HỆ THỐNG THẬT.** Có một chi tiết vận hành cần biết trước khi deploy: `CREATE EXTENSION` cần quyền cao trên database. Trên PostgreSQL chạy bằng Docker ở máy bạn, tài khoản mặc định có quyền ấy nên không có vấn đề gì. Trên một dịch vụ database quản lý sẵn, extension `pg_trgm` thường nằm trong danh sách được phép, nhưng đó là thứ phải kiểm trước chứ không phải thứ giả định. Nếu nó không được phép, migration sẽ thất bại ngay câu `CREATE EXTENSION`, và hai index sau không được tạo — hệ thống vẫn chạy, chỉ là tìm kiếm chậm dần khi dữ liệu lớn lên.

---

## 13.17 Migration: lịch sử chỉ được thêm

Một **migration** là một file SQL mô tả cách chuyển database từ trạng thái này sang trạng thái kế tiếp. Prisma lưu chúng trong `prisma/migrations/`, mỗi cái một thư mục có tên bắt đầu bằng dấu thời gian: `20260828063507_init`, rồi `20260828080031_claims_composite_index`.

Trong database thật, PostgreSQL giữ một table tên `_prisma_migrations` ghi lại migration nào đã chạy, chạy lúc nào, và — điểm quan trọng — **checksum của nội dung file lúc chạy**. Đó là cơ chế bảo vệ đứng sau quy tắc quan trọng nhất của chương này.

**Một, không bao giờ sửa một file migration đã chạy ở đâu đó.** Bạn sửa file, Prisma tính lại checksum, thấy nó khác với checksum đã ghi, và `migrate deploy` từ chối chạy tiếp với thông báo rằng migration đã bị sửa. Cách chữa duy nhất là can thiệp tay vào table `_prisma_migrations` trên database production — một việc bạn không muốn làm lúc mười một giờ đêm.

Lý do sâu hơn cái checksum: **migration mô tả một sự kiện đã xảy ra, không phải một mong muốn**. File `20260828063507_init` nói "vào lúc ấy, những table này đã được tạo trên mọi database của dự án". Sửa nó là viết lại lịch sử, và lịch sử đã viết lại thì không còn khớp với thực tế của những database đã chạy nó. Muốn đổi gì, tạo migration mới. Đó chính là điều migration thứ hai đã làm: nó không sửa file init để thêm ba index, nó `DROP INDEX` rồi `CREATE INDEX` trong một file mới.

**Hai, thêm column `NOT NULL` vào table đã có dữ liệu phải đi ba bước.** Thêm ở dạng nullable, chạy `UPDATE` điền giá trị cho những row cũ, rồi mới `ALTER ... SET NOT NULL`. Làm một bước thì PostgreSQL từ chối, vì những row đang có sẽ vi phạm constraint ngay lập tức.

**Ba, đổi tên một column là hai thao tác chứ không phải một — với Prisma.** Bạn sửa tên field trong schema, Prisma so sánh và thấy "một field biến mất, một field mới xuất hiện", rồi sinh SQL `DROP COLUMN` cộng `ADD COLUMN`. Kết quả là dữ liệu trong cột cũ mất sạch. Cách làm đúng là để Prisma sinh file rồi **sửa file SQL trước khi chạy**, đổi hai câu ấy thành một câu `ALTER TABLE ... RENAME COLUMN`. Đây là một trong số rất ít trường hợp bạn được phép sửa file migration — vì nó chưa chạy ở đâu cả.

**Bốn, thêm giá trị enum thì được, bỏ thì không.** Đã nói ở mục 13.3.

Bốn lệnh trong `package.json` phục vụ bốn tình huống khác nhau, và dùng nhầm lệnh là cách phổ biến nhất để mất dữ liệu:

| Môi trường | Lệnh | Hành vi |
|---|---|---|
| Máy cá nhân, sửa schema | `npm run db:migrate` | `prisma migrate dev` — so schema với migration, sinh file SQL mới, chạy, rồi sinh lại client |
| Máy cá nhân, làm lại từ đầu | `npm run db:reset` | Xoá toàn bộ, chạy lại mọi migration, rồi seed |
| Production | `npm run db:deploy` | `prisma migrate deploy` — chỉ chạy migration chưa chạy, không bao giờ tự sinh, không bao giờ xoá |
| Thử nhanh khi đang thiết kế | `npm run db:push` | Đẩy schema thẳng xuống, **không sinh file migration** |

Hai lệnh cuối là hai lệnh dễ nhầm nhất. `db:deploy` là lệnh duy nhất được phép chạy trên production: nó không tự sinh gì, không hỏi gì, và không xoá gì. `db:push` thì ngược lại hoàn toàn — nó đẩy schema thẳng xuống database mà không để lại dấu vết nào trong `prisma/migrations/`, nên nó chỉ dùng được trên một database mà bạn sẵn sàng vứt đi. Chạy `db:push` trên production là cách nhanh nhất để có một database mà không ai biết nó đang ở trạng thái nào.

> **CHẾ ĐỘ HỎNG.** Lỗi hay gặp nhất khi mới làm việc với migration: bạn sửa schema, chạy `db:migrate`, và Prisma báo `We need to reset the database`. Nghĩa là nó thấy một thay đổi không làm được bằng cách thêm — thường là đổi kiểu một cột đang có dữ liệu không chuyển được, hoặc thêm một `@unique` lên cột đang có giá trị trùng. Trên máy cá nhân, đồng ý reset là chấp nhận được vì dữ liệu chỉ là seed. Phản xạ cần rèn: **trước khi gõ `y`, đọc kỹ câu Prisma vừa nói và tự hỏi câu này sẽ xảy ra thế nào trên production**. Nếu câu trả lời là "sẽ mất dữ liệu thật", thì thay đổi ấy cần một migration viết tay nhiều bước, không phải một lần reset.

Về seed: `prisma.config.ts` khai lệnh seed ở `migrations.seed`, và `seed.ts` xoá sạch dữ liệu trước khi tạo lại theo đúng thứ tự phụ thuộc ngược, nên chạy lại nhiều lần được. Có một chi tiết trong lịch sử dự án đáng nhắc ở đây, vì nó là bài học chứ không phải chuyện vặt: `seed.ts` từng chép lại một bản rút gọn của các hàm xử lý tiếng Việt trong `src/lib/text-vi.ts`, và hai bản dần trôi xa nhau. Kết quả là dữ liệu mẫu có `keywords` khác với dữ liệu thật sinh ra bởi cùng một mô tả — nên engine ghép nối chạy trên dữ liệu seed cho kết quả khác với khi chạy thật. Sao chép một hàm để "cho nhanh" luôn phải trả giá đúng bằng chỗ ấy.

---

## 13.18 Tự kiểm tra

1. Vì sao sửa cấu trúc database đắt hơn sửa code, và điều đó ảnh hưởng tới cách bạn thiết kế thế nào?
2. Từ `schema.prisma`, Prisma sinh ra hai thứ. Hai thứ ấy là gì, và vì sao không được sửa tay chúng?
3. Vì sao khối `datasource` không chứa dòng `url`?
4. Enum khác chuỗi tự do ở chỗ nào? Nêu ba tầng cùng kiểm một giá trị enum trong LostLink.
5. Vì sao "mọi giá trị enum nên coi như vĩnh viễn"? Chuyện gì xảy ra khi muốn xoá một giá trị?
6. `channelsSent` là `String[]` chứ không phải enum. Phép thử nào dẫn tới quyết định ấy?
7. Vì sao ba model của Auth.js dùng `snake_case` trái với quy ước của cả dự án?
8. `@@map("accounts")` làm gì, và vì sao mọi model đều có nó?
9. `email` vừa nullable vừa unique. Hai điều ấy có mâu thuẫn không, và vì sao?
10. Vì sao `role` mặc định là `STUDENT` chứ không phải một giá trị khác?
11. Vì sao `SchoolClass` và `User` cần đặt tên cho quan hệ, còn `ItemImage` và `Item` thì không?
12. `Item` nối tới `Location` hai lần. Hai quan hệ ấy trả lời hai câu hỏi gì khác nhau?
13. Vì sao `occurredAt` không gộp làm một với `createdAt`? Nêu một trường hợp cụ thể hỏng nếu gộp.
14. Vì sao `contactName` bắt buộc trong khi đã có `reporter` nối tới `User`?
15. Vì sao `isSensitive` được đặt tự động thay vì để người đăng tự tích?
16. `id` và `publicId` khác nhau ở chỗ nào? Nêu một lợi ích bảo mật của cuid so với số tự tăng.
17. `nextPublicId` có một điểm yếu. Điểm yếu ấy là gì, và vì sao dự án chấp nhận nó?
18. Vì sao bảng chữ cái sinh mã QR chỉ có 31 ký tự?
19. `searchText` và `keywords` vi phạm nguyên tắc normalization. Đổi lấy gì, và trả bằng gì?
20. Hai câu hỏi trong phép thử "có nên phi chuẩn hoá không" là gì? Áp dụng chúng cho cột `points`.
21. Vì sao `breakdown` là `Json` chứ không phải sáu column riêng? Cái giá là gì?
22. Vì sao `answers` lưu cả câu hỏi chứ không chỉ id câu hỏi?
23. Khi nào một quan hệ n–n phải khai table nối bằng tay thay vì để Prisma tự tạo?
24. Vì sao `SurveyResponse` cố ý không có foreign key tới `User`?
25. Trong `ItemImage`, cột nào là thật trong PostgreSQL và field nào là ảo do Prisma dựng?
26. Vì sao mọi foreign key gần như luôn cần một `@@index`? PostgreSQL có tự tạo không?
27. Phát biểu nguyên tắc chọn giữa `Cascade` và `SetNull` bằng một câu.
28. Nếu `AuditLog` → `User` là `Cascade` thì kịch bản xấu nhất là gì?
29. Nếu `ItemImage` → `Item` là `SetNull` thì cái hại tích tụ theo thời gian là gì?
30. Vì sao thứ tự cột trong `[kind, status, createdAt]` không đổi được? Đảo thành `[createdAt, kind, status]` thì sao?
31. GIN index khác B-tree ở chỗ nào? Vì sao `keywords` cần GIN?
32. Vì sao `LIKE '%casio%'` làm B-tree vô dụng, và `pg_trgm` chữa bằng cách nào?
33. Vì sao hai index ấy phải viết tay bằng SQL thay vì khai trong schema?
34. Vì sao không được sửa một file migration đã chạy? Cơ chế nào chặn bạn?
35. Đổi tên một column bằng Prisma mà không sửa file SQL thì mất gì? Cách làm đúng là gì?
36. `db:deploy` và `db:push` khác nhau thế nào? Chạy nhầm `db:push` trên production dẫn tới gì?

---

## 13.19 Prompt cho chương này

### Prompt 1 — Rà soát quy tắc `onDelete` của một schema

```text
# ROLE
Bạn là kỹ sư database đã từng dọn hậu quả của một lần xoá dây chuyền ngoài ý
muốn, nên bạn đọc mọi quan hệ theo hướng "nếu row cha biến mất thì sao".

# CONTEXT
Dự án LostLink School — hệ thống báo mất và trả lại đồ thất lạc trong trường
THPT. Stack: PostgreSQL 17, Prisma 7.10, Next.js 16.
Nguyên tắc đã chốt trong dự án:
- Cascade khi row con không còn nghĩa nếu thiếu row cha.
- SetNull khi row con vẫn có nghĩa mà không cần row cha.
- SetNull bắt buộc field foreign key phải nullable.
- Nhật ký (audit log) phải sống lâu hơn tài khoản người dùng.
- Dữ liệu thống kê nhiều năm không được biến mất khi học sinh ra trường.
- onDelete là lưới an toàn cuối cùng, không phải chính sách nghiệp vụ; chính
  sách nghiệp vụ nằm ở tầng service.
File schema.prisma được dán nguyên văn ở cuối prompt.

# GOAL
Với mỗi quan hệ có foreign key trong file, xác định quy tắc onDelete hiện tại,
đánh giá đúng hay sai, và nếu sai thì mô tả hậu quả cụ thể. Kết quả cuối cùng
là một bảng năm cột cộng một danh sách sửa.

# CONSTRAINTS
- Không đề xuất thêm model mới, không đề xuất đổi kiểu dữ liệu
- Chỉ xét onDelete; không bình luận về index, về đặt tên, về kiểu cột
- Mỗi hậu quả phải là một kịch bản cụ thể xảy ra trong trường học, không phải
  một câu mô tả chung
- Không đề xuất onDelete: Restrict hay NoAction trừ khi nêu được lý do riêng

# RULES
1. Bảng có năm cột: model con, model cha, tên quan hệ, quy tắc hiện tại, đánh
   giá (Đúng / Sai / Cần bàn).
2. Với mọi dòng đánh giá "Sai" hoặc "Cần bàn", viết thêm một kịch bản ba câu:
   ai làm gì, cái gì biến mất, hậu quả với người dùng nào.
3. Nếu một quan hệ dùng SetNull mà field không nullable, đánh dấu là lỗi cấu
   hình và nói rõ Prisma sẽ báo lỗi ở bước nào.
4. Quan hệ tới model nhật ký hoặc model thống kê phải được xét riêng và nói rõ
   vì sao chúng khác các quan hệ còn lại.
5. Nếu một quan hệ đúng nhưng có hệ quả lan xa (xoá một row kéo theo nhiều
   table), vẫn đánh giá "Đúng" nhưng ghi rõ chuỗi lan trong cột đánh giá.

# OUTPUT
Trả về một bảng Markdown năm cột liệt kê mọi quan hệ, rồi tới danh sách sửa
đánh số theo mức nghiêm trọng giảm dần. Không kèm lời dẫn, không kèm tóm tắt.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đã liệt kê đủ mọi quan hệ có foreign key, không bỏ sót quan hệ nào
- [ ] Mọi dòng "Sai" đều có kịch bản ba câu, có tên vai người dùng cụ thể
- [ ] Quan hệ tới audit log được xét riêng
- [ ] Có ít nhất một dòng "Đúng" nhưng ghi rõ chuỗi lan
- [ ] Không bình luận về index hay về đặt tên
```

**Vì sao prompt này viết như vậy.** Sáu dòng nguyên tắc trong CONTEXT là sáu dòng biến câu hỏi từ "quy tắc nào phổ biến hơn" thành "quy tắc nào đúng với dự án này". Không có chúng, mô hình sẽ trả lời theo mặc định của sách giáo khoa, và mặc định ấy thường là `Restrict` — an toàn về lý thuyết nhưng làm mọi thao tác xoá thất bại với một thông báo khó hiểu. RULES số 2 bắt viết kịch bản ba câu, vì đó là ranh giới giữa một bản rà soát dùng được và một bản chỉ liệt kê. "Có thể mất dữ liệu" thì đúng với mọi dòng và không giúp ai quyết định gì; "giám thị xoá vị trí Phòng A203, 47 tin cũ biến mất kèm ảnh và yêu cầu nhận đồ, thầy cô mất số liệu cả học kỳ" thì đọc xong là biết phải làm gì. RULES số 5 tồn tại để tránh một lỗi tinh vi: một bản rà soát chỉ đánh dấu đúng/sai sẽ bỏ qua những chỗ đúng mà nguy hiểm, mà `Item` với ba table cascade phía dưới chính là một chỗ như vậy.

### Prompt 2 — Đề xuất index cho một tập truy vấn

```text
# ROLE
Bạn là kỹ sư PostgreSQL quen đọc kế hoạch truy vấn, và bạn coi mỗi index là
một chi phí phải biện hộ chứ không phải một thứ thêm vào cho chắc.

# CONTEXT
Dự án LostLink School, PostgreSQL 17, Prisma 7.10.
Bối cảnh quy mô: một trường THPT khoảng 2000 học sinh; bảng items dự kiến vài
nghìn tới vài chục nghìn row; tỷ lệ đọc trên ghi khoảng vài trăm trên một.
Quy ước đã chốt:
- Composite index xếp cột theo thứ tự: equality trước, range và sort sau.
- Index chỉ được thêm khi có một truy vấn cụ thể trong code cần nó.
- Prisma khai được B-tree qua @@index; GIN và extension phải viết tay bằng SQL
  trong file migration.
- Cột mảng dùng với `hasSome` sinh ra toán tử && và cần GIN.
- `contains` sinh ra LIKE '%...%' và cần pg_trgm với GIN.
Danh sách truy vấn thật trong hệ thống được dán ở cuối prompt, mỗi truy vấn
kèm tần suất chạy ước lượng.

# GOAL
Với mỗi truy vấn, xác định index nào phục vụ nó. Chỉ ra truy vấn nào hiện chưa
có index phù hợp, và đề xuất index cần thêm. Kết quả là hai bảng.

# CONSTRAINTS
- Không đề xuất quá 4 index mới
- Không đề xuất chuyển sang một database khác, không đề xuất thêm search engine
- Mọi index đề xuất phải viết được dưới dạng dòng @@index của Prisma hoặc dưới
  dạng câu CREATE INDEX của PostgreSQL; ghi rõ dạng nào
- Không đề xuất index trên cột có ít giá trị phân biệt mà không nêu lý do riêng

# RULES
1. Bảng thứ nhất: truy vấn, index đang phục vụ nó (hoặc "chưa có"), lý do.
2. Bảng thứ hai: index đề xuất thêm, dạng khai báo, truy vấn nó phục vụ, chi
   phí ghi ước lượng bằng lời.
3. Với mọi composite index đề xuất, giải thích thứ tự cột bằng quy tắc
   equality-trước-range.
4. Nếu một index đang có trở thành thừa vì index mới bao trùm nó, nói rõ và đề
   xuất bỏ.
5. Nếu một truy vấn về bản chất không index nào giúp được, nói thẳng và đề xuất
   hướng khác không phải index.

# OUTPUT
Trả về đúng hai bảng Markdown theo thứ tự trên. Không kèm lời dẫn, không kèm
kết luận.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi truy vấn trong danh sách đều có một dòng ở bảng thứ nhất
- [ ] Không quá 4 index mới
- [ ] Mọi composite index đề xuất có giải thích thứ tự cột
- [ ] Có ít nhất một dòng nhận ra index thừa hoặc nhận ra truy vấn không index
      nào giúp được
- [ ] Không đề xuất đổi database hay thêm search engine
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không quá 4 index mới" là ràng buộc quan trọng nhất, và nó chống lại một xu hướng rất mạnh: hỏi một mô hình về index thì nó sẽ đề xuất index cho mọi cột xuất hiện trong mọi mệnh đề `WHERE`, và kết quả là một table ghi chậm gấp đôi để phục vụ những truy vấn chạy mỗi tháng một lần. Đặt một hạn mức buộc nó phải xếp thứ tự ưu tiên, và thứ tự ưu tiên mới là phần có giá trị. Dòng về quy mô — vài nghìn tới vài chục nghìn row — cũng cứu bạn khỏi một loại câu trả lời sai: không có nó, mô hình hay đề xuất partition table và materialized view, những thứ đúng ở quy mô triệu row và là gánh nặng ở quy mô này. RULES số 5 mở một lối thoát có chủ đích, vì trong LostLink có một truy vấn thật rơi vào trường hợp đó — câu tính thời gian xử lý trung bình phải đọc mọi row đã đóng, và cách chữa đúng là cache chứ không phải index. Một mô hình không được phép nói "không index nào giúp" sẽ bịa ra một index vô dụng để lấp chỗ trống.

### Prompt 3 — Viết migration cho một thay đổi có dữ liệu thật

```text
# ROLE
Bạn là kỹ sư đang chuẩn bị một migration sẽ chạy trên database production có
dữ liệu thật của học sinh, và bạn không có cửa sổ bảo trì để dừng hệ thống.

# CONTEXT
Dự án LostLink School. PostgreSQL 17, Prisma 7.10.
Trạng thái hiện tại: model Item có cột `contactPhone String?`. Yêu cầu mới là
tách số điện thoại thành hai cột `contactPhoneCountry String?` (mã quốc gia,
mặc định "+84") và `contactPhoneLocal String` (phần còn lại, bắt buộc).
Bảng items đang có khoảng 8000 row, trong đó khoảng 6200 row có contactPhone
khác null.
Quy ước đã chốt trong dự án:
- Không bao giờ sửa file migration đã chạy ở môi trường khác.
- Thêm column NOT NULL vào table đã có dữ liệu phải đi ba bước: thêm nullable,
  UPDATE điền dữ liệu, rồi SET NOT NULL.
- Đổi tên column phải dùng ALTER TABLE ... RENAME COLUMN, không được để Prisma
  sinh DROP + ADD.
- Ứng dụng vẫn chạy trong lúc migration chạy, nên phiên bản code cũ và mới có
  thể cùng tồn tại trong vài phút.

# GOAL
Viết kế hoạch migration nhiều bước cho thay đổi này, kèm nội dung SQL của từng
bước. Kết quả cuối cùng là danh sách các bước theo thứ tự, mỗi bước có SQL và
điều kiện để chuyển sang bước kế tiếp.

# CONSTRAINTS
- Ngôn ngữ SQL là PostgreSQL 17
- Không được có bước nào khiến ứng dụng đang chạy báo lỗi
- Không dùng lệnh nào khoá bảng items lâu hơn vài giây
- Không được xoá cột contactPhone trong cùng lần deploy với bước thêm cột mới
- Mọi câu lệnh phải chạy lại được nhiều lần mà không hỏng

# RULES
1. Mỗi bước ghi rõ: tên migration, SQL, thay đổi code đi kèm (nếu có), và điều
   kiện chuyển bước.
2. Nêu rõ bước nào phải deploy code trước, bước nào phải chạy SQL trước.
3. Với những row có contactPhone bằng null, nói rõ cách xử lý và vì sao cách đó
   không vi phạm ràng buộc NOT NULL của cột mới.
4. Nêu cách quay lui cho từng bước, hoặc nói rõ bước nào không quay lui được.
5. Không được gộp hai bước lại thành một để cho ngắn.

# OUTPUT
Trả về danh sách bước đánh số, mỗi bước gồm bốn phần có nhãn: SQL, Code, Điều
kiện chuyển bước, Quay lui. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có ít nhất bốn bước, và không bước nào gộp việc thêm cột với việc xoá cột
- [ ] Cột NOT NULL được tạo theo đúng ba bước đã nêu ở CONTEXT
- [ ] Đã xử lý rõ 1800 row có contactPhone bằng null
- [ ] Mọi câu SQL chạy lại được nhiều lần
- [ ] Mỗi bước có phần Quay lui, kể cả khi câu trả lời là "không quay lui được"
```

**Vì sao prompt này viết như vậy.** Con số cụ thể — 8000 row, 6200 có dữ liệu — làm được một việc mà mô tả chung không làm được: nó buộc mô hình phải xử lý 1800 row còn lại, và cách xử lý 1800 row ấy chính là phần khó nhất của bài toán. Không có con số, câu trả lời sẽ có một câu `UPDATE` giả định mọi row đều có dữ liệu, rồi `SET NOT NULL` thất bại lúc chạy thật. Dòng "ứng dụng vẫn chạy trong lúc migration chạy" là dòng đổi hẳn dạng câu trả lời: nó biến một migration thành một chuỗi bước có thứ tự deploy, và ép mô hình phải nghĩ tới chuyện code cũ và code mới cùng tồn tại — điều mà mọi migration thật trên hệ thống đang chạy đều phải nghĩ tới, và mọi bài học nhập môn đều bỏ qua. RULES số 5 cấm gộp bước vì đó là cám dỗ lớn nhất khi viết migration: gộp lại thì ngắn hơn, đẹp hơn, và mất khả năng dừng giữa chừng khi phát hiện sai.

---

## 13.20 Nếu bị kẹt

**`Error: P1001: Can't reach database server`.** Prisma không nối được tới PostgreSQL. Kiểm ba thứ theo thứ tự: container database có đang chạy không (`docker compose ps` trong thư mục `lostlink-school/`), biến `DATABASE_URL` trong `.env` có đúng cổng không, và cổng đó có bị một PostgreSQL khác cài sẵn trên máy chiếm không. Trường hợp thứ ba hay xảy ra trên máy đã từng cài PostgreSQL trực tiếp: cả hai cùng nghe cổng 5432, và bạn đang nối vào cái không có dữ liệu của mình.

**`The migration ... was modified after it was applied`.** Bạn đã sửa một file migration đã chạy. Nếu database ấy chỉ là database ở máy bạn và không có dữ liệu quý, cách nhanh nhất là `npm run db:reset`. Nếu nó là database dùng chung, đừng tự chữa — khôi phục file migration về đúng nội dung cũ (dùng `git checkout` trên file đó), rồi tạo một migration mới cho thay đổi bạn muốn.

**Prisma đòi reset database khi bạn chỉ thêm một field.** Đọc kỹ đoạn Prisma in ra trước câu hỏi. Nguyên nhân gần như luôn là một trong ba: bạn thêm một field bắt buộc mà không có `@default`, bạn thêm `@unique` lên một cột đang có giá trị trùng, hoặc bạn đổi kiểu một cột theo cách PostgreSQL không tự chuyển được. Cách chữa cho trường hợp đầu: cho field một `@default`, hoặc để nó nullable rồi điền dữ liệu bằng một migration riêng.

**Thêm index rồi mà truy vấn vẫn chậm.** Chạy `EXPLAIN ANALYZE` trên chính câu truy vấn ấy và đọc dòng đầu. Nếu thấy `Seq Scan` trong khi bạn mong `Index Scan`, có ba khả năng: table quá nhỏ nên PostgreSQL cố ý bỏ qua index, thứ tự cột trong composite index không khớp với truy vấn, hoặc truy vấn dùng một hàm lên cột được index — `WHERE lower(title) = ...` không dùng được index trên `title`. Muốn xem Prisma sinh ra SQL gì, bật log truy vấn trong `src/server/db.ts`.

**Không biết một field nên nullable hay không.** Hỏi một câu duy nhất: có tồn tại một trường hợp thật, xảy ra trong trường học, mà field này không có giá trị không? Nếu có, nullable. Nếu không, bắt buộc. Đừng để nullable "cho chắc" — mỗi field nullable là một dấu `?` bạn phải xử lý ở mọi chỗ đọc nó trong TypeScript, và sau ba mươi field như vậy thì code đầy những phép kiểm null không bao giờ đúng.

**Không biết một quan hệ nên `Cascade` hay `SetNull`.** Hỏi: nếu row cha biến mất, row con này còn nói được điều gì có ích không? Một dòng nhật ký không có người đứng tên vẫn nói được "lúc 14:32 có ai đó xoá tin L001 từ IP này" — còn ích, nên `SetNull`. Một row `UserBadge` không có người nhận thì không nói được gì — nên `Cascade`.

**Muốn đọc thêm.** Tài liệu Prisma ở `prisma.io/docs` là nguồn chuẩn cho cú pháp schema, nhưng phần index và phần kiểu dữ liệu thì nên đọc thẳng tài liệu PostgreSQL ở `postgresql.org/docs` — Prisma chỉ là lớp mỏng phía trên, và mọi giới hạn thật đều là giới hạn của PostgreSQL. Riêng với GIN và `pg_trgm`, chương "Indexes" và chương "Additional Supplied Modules" của tài liệu PostgreSQL nói kỹ hơn bất kỳ bài blog nào.

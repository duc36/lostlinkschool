# 04 — Thiết kế database

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Có những table nào, mỗi column nghĩa là gì, index nào tồn tại vì lý do gì, xoá một row thì kéo theo cái gì |
| Dành cho ai đọc | Người sắp thêm field, sắp viết query mới, hoặc đang tìm hiểu vì sao một truy vấn chậm |
| Nguồn số liệu | `app/prisma/schema.prisma` và `app/prisma/migrations/20260828063507_init/migration.sql` |
| Mốc thời gian của bản chụp | 28/08/2026 — một migration duy nhất, 510 dòng SQL |

---

## 1. Sơ đồ quan hệ

18 model chia làm sáu nhóm. Ba model đầu (`Account`, `Session`, `VerificationToken`) thuộc về Auth.js và không nên sửa tay.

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

Điều cần rút ra: `Item` là trung tâm. Nó nối tới `Location` bằng **hai** quan hệ khác nhau, tới `User` bằng **hai** quan hệ khác nhau, và tới `MatchCandidate` bằng **hai** quan hệ khác nhau. Đây là lý do schema phải đặt tên cho từng quan hệ (`@relation("ItemLocation")`, `@relation("StorageLocation")`) — Prisma không tự suy được khi có nhiều hơn một đường giữa cùng hai model.

Hai model đứng riêng, không nối vào ai: `SurveyResponse` (dữ liệu khảo sát, có chủ đích ẩn danh) và `SystemSetting` (khoá–giá trị, hiện **chưa có dòng code nào đọc hay ghi**).

## 2. Enum

11 enum, tất cả đều là type thật trong Postgres (`CREATE TYPE ... AS ENUM`), không phải chuỗi có ràng buộc.

| Enum | Giá trị | Ghi chú |
|---|---|---|
| `Role` | `STUDENT` `TEACHER` `SUPERVISOR` `ADMIN` | Thứ tự quyền ở `ROLE_RANK` (0–3), không phải thứ tự khai báo |
| `ItemKind` | `LOST` `FOUND` | Quyết định chiều thời gian khi chấm điểm |
| `ItemStatus` | `DRAFT` `ACTIVE` `MATCHED` `CLAIMED` `RETURNED` `ARCHIVED` `REJECTED` | `DRAFT` hiện chưa có code nào đặt |
| `Category` | `CALCULATOR` `ELECTRONICS` `STATIONERY` `BOOK` `CLOTHING` `BOTTLE` `BAG` `KEY` `CARD_ID` `WALLET` `JEWELRY` `SPORTS` `UMBRELLA` `OTHER` | 14 giá trị, thứ tự hiển thị ở `CATEGORY_ORDER` |
| `ColorTag` | `BLACK` `WHITE` `GRAY` `RED` `ORANGE` `YELLOW` `GREEN` `BLUE` `PURPLE` `PINK` `BROWN` `MULTICOLOR` | 12 giá trị |
| `LocationType` | `CLASSROOM` `CORRIDOR` `STAIRCASE` `LAB` `LIBRARY` `CANTEEN` `GYM` `YARD` `OFFICE` `TOILET` `GATE` `PARKING` `OTHER` | 13 giá trị |
| `MatchStatus` | `SUGGESTED` `CONFIRMED` `REJECTED` `EXPIRED` | `REJECTED` là vĩnh viễn — `runMatching` không hồi sinh cặp đã bị bác bỏ |
| `ClaimStatus` | `PENDING` `VERIFYING` `APPROVED` `REJECTED` `HANDED_OVER` `CANCELLED` | Chuyển trạng thái được kiểm ở `ALLOWED_TRANSITIONS` |
| `StorageState` | `WITH_FINDER` `AT_OFFICE` `RETURNED` | Chỉ có nghĩa với tin `FOUND` |
| `NotificationType` | `MATCH_SUGGESTED` `MATCH_CONFIRMED` `CLAIM_REQUESTED` `CLAIM_APPROVED` `CLAIM_REJECTED` `CLAIM_HANDED_OVER` `ITEM_RETURNED` `ITEM_EXPIRING` `BADGE_EARNED` `SYSTEM` | `ITEM_EXPIRING` và `SYSTEM` chưa có code nào gửi |
| `BadgeTier` | `BRONZE` `SILVER` `GOLD` `DIAMOND` | Chỉ để hiển thị |

Enum trong Postgres có một tính chất cần biết trước khi đụng vào: **thêm giá trị thì dễ, xoá và đổi tên thì rất khó**. `ALTER TYPE ... ADD VALUE` chạy được ngay; xoá một giá trị thì phải tạo type mới, chuyển từng column sang, rồi bỏ type cũ. Vì vậy mọi giá trị enum ở đây nên coi như vĩnh viễn.

## 3. Từng model, từng field

Ký hiệu: `?` sau kiểu nghĩa là nullable. Cột "Ý nghĩa" nói vì sao field tồn tại chứ không lặp lại tên nó.

### 3.1 Nhóm Auth.js — `accounts`, `sessions`, `verification_tokens`

Ba table này do `@auth/prisma-adapter` yêu cầu và hình dạng của chúng do Auth.js quy định. Đừng sửa.

**`Account`** (`accounts`) — một dòng cho mỗi tài khoản OAuth mà một người đã nối: `id`, `userId`, `type` (`"oauth"`), `provider` (`"google"`), `providerAccountId` (id bên phía Google), ba token `refresh_token`/`access_token`/`id_token` kiểu `String? @db.Text` vì chúng có thể rất dài, cộng `expires_at` (`Int?`, epoch giây), `token_type`, `scope`, `session_state`.

Tên field ở đây viết kiểu snake_case trái với quy ước camelCase của cả dự án, vì Auth.js quy định như vậy.

**`Session`** (`sessions`) — `id`, `sessionToken` (unique), `userId`, `expires`. Với `strategy: 'jwt'` thì table này gần như luôn rỗng; nó tồn tại chỉ vì adapter cần. **`VerificationToken`** (`verification_tokens`) — `identifier`, `token` (unique), `expires`, `@@unique([identifier, token])`, không có primary key đơn. Chưa có luồng nào ghi vào nó.

### 3.2 `User` (`users`)

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | `String` PK cuid | |
| `name` | `String?` | Google có thể không trả về |
| `email` | `String?` unique | Nullable vì lý thuyết OAuth có thể không cho email; unique nên hai tài khoản không trùng |
| `emailVerified` | `DateTime?` | Auth.js yêu cầu; hiện chưa có luồng nào set |
| `image` | `String?` | Avatar, thường là URL `lh3.googleusercontent.com` |
| `passwordHash` | `String?` | `null` với tài khoản chỉ dùng Google. `authorize` kiểm cả `!user.passwordHash` |
| `role` | `Role` mặc định `STUDENT` | |
| `studentCode` | `String?` unique | Mã học sinh do trường cấp — **chưa có code nào đọc hay ghi** |
| `phone` | `String?` | Do `completeOnboardingAction` ghi |
| `telegramChatId` | `String?` | Người dùng tự lấy bằng cách nhắn cho bot; `linkTelegramAction` kiểm `/^-?\d{5,20}$/` |
| `locale` | `String` mặc định `"vi"` | Chuẩn bị cho i18n — **chưa có code nào đọc** |
| `points` | `Int` mặc định `0` | Tổng điểm việc tốt. Cố ý lưu sẵn thay vì tính lại từ `GoodDeed` mỗi lần — xem mục 7 |
| `isActive` | `Boolean` mặc định `true` | `authorize` từ chối đăng nhập nếu `false` |
| `lastSeenAt` | `DateTime?` | Cập nhật ở `authorize` và ở event `signIn` |
| `createdAt` `updatedAt` | `DateTime` | `updatedAt` dùng làm tiebreak ở bảng vàng |
| `classId` | `String?` FK → `school_classes` | `onDelete: SetNull` |

### 3.3 `SchoolClass` (`school_classes`)

`id`, `name` (unique — nên `upsert` theo `name` chạy được), `grade` (`Int`), `createdAt`, `homeroomTeacherId` (`String?` FK → `users`, `onDelete: SetNull`).

`signUpAction` và `completeOnboardingAction` đều `upsert` lớp theo `name.toUpperCase()`, và suy `grade` từ hai ký tự số đầu của tên lớp với mặc định 10 nếu không khớp. Comment ghi lý do: trường nào cũng có lớp mới mỗi năm, bắt admin tạo trước sẽ chặn học sinh đăng ký.

### 3.4 `Location` (`locations`)

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | `String` PK cuid | |
| `code` | `String` unique | Mã người đọc: `"A203"`, `"CT"`, `"NX"`. `locationSchema` tự `.toUpperCase()` |
| `name` | `String` | `"Phòng A203"`, `"Căn tin"` |
| `type` | `LocationType` mặc định `CLASSROOM` | |
| `building` | `String?` | `"A"`, `"B"`. Dùng trực tiếp trong `scoreLocation` |
| `floor` | `Int?` | Cho phép `-1` (tầng hầm) tới `20` theo `locationSchema` |
| `description` | `String?` | **Chưa có code nào hiển thị** |
| `mapX` `mapY` | `Float?` | Toạ độ phần trăm khung bản đồ, 0–100. Dùng cho SVG và cho `scoreLocation` khi khác toà |
| `isHotspot` | `Boolean` mặc định `false` | Đánh dấu tay. Seed bật cho 7 vị trí. Khác với `getHotspots` — hàm đó tính từ số tin thật |
| `isActive` | `Boolean` mặc định `true` | `createItemAction` từ chối nếu vị trí không còn hoạt động |
| `createdAt` `updatedAt` | `DateTime` | |

### 3.5 `QrCode` (`qr_codes`)

`id`, `code` (unique, 8 ký tự từ bảng chữ cái không nhập nhằng), `label`, `scanCount`, `lastScannedAt`, `isActive`, `createdAt`, `locationId` (FK, `Cascade`), `createdById` (FK, `SetNull`). `resolveQrCode` cập nhật `scanCount` và `lastScannedAt` mỗi lần quét, trong một lệnh bọc `.catch(() => {})` — đếm hỏng không được làm hỏng việc mở form.

### 3.6 `Item` (`items`) — model trung tâm

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | `String` PK cuid | Dùng trong URL nội bộ và trong quan hệ |
| `publicId` | `String` unique | `"L001"`, `"F042"`. Mã người đọc được qua loa. Sinh bởi `nextPublicId` = `count(kind) + 1` |
| `kind` | `ItemKind` | Không có mặc định — phải khai rõ |
| `status` | `ItemStatus` mặc định `ACTIVE` | |
| `title` | `String` | 3–120 ký tự |
| `category` | `Category` mặc định `OTHER` | `createItemRecord` gọi `guessCategory` nếu người dùng để `OTHER` |
| `colorTag` | `ColorTag?` | `guessColor` đoán nếu bỏ trống |
| `brand` | `String?` | Tối đa 80 ký tự |
| `description` | `String` | 10–2000 ký tự |
| `distinguishingMarks` | `String?` | Đặc điểm riêng, tối đa 500. Trọng số cao trong ghép nối vì đây là thứ khó trùng ngẫu nhiên |
| `approximateValue` | `Int?` | VND, 0–100 triệu |
| `isSensitive` | `Boolean` mặc định `false` | Bật tự động khi `category` nằm trong `SENSITIVE_CATEGORIES` = `['CARD_ID','WALLET']` |
| `locationId` | `String?` FK | Nơi xảy ra. `onDelete: SetNull` |
| `locationNote` | `String?` | "gần bàn cuối, dãy trái" |
| `occurredAt` | `DateTime` | Thời điểm mất hoặc nhặt được. Không được ở tương lai, không quá 3 năm về trước |
| `reporterId` | `String?` FK | `null` với người chưa đăng nhập. `onDelete: SetNull` |
| `contactName` | `String` | Bắt buộc kể cả khi có `reporterId` — người đăng hộ bạn thì tên liên hệ khác tên tài khoản |
| `contactClass` `contactPhone` `contactEmail` | `String?` | Xem tài liệu `07` mục 8 về việc che bớt |
| `storageState` | `StorageState` mặc định `WITH_FINDER` | Chỉ có nghĩa với `FOUND`; `createItemRecord` ép về `WITH_FINDER` cho `LOST` |
| `holderName` `holderContact` | `String?` | Ai đang giữ, liên hệ thế nào |
| `storageLocationId` | `String?` FK → `locations` | Đang cất ở đâu. Quan hệ thứ hai tới `Location` |
| `storageNote` | `String?` | |
| `searchText` | `String` mặc định `""` | Toàn bộ mô tả đã bỏ dấu, bỏ dấu câu. Dùng cho `contains` |
| `keywords` | `String[]` mặc định `[]` | Token đã mở rộng synonym, tối đa 40. Dùng cho `hasSome` |
| `viewCount` | `Int` mặc định `0` | `bumpViewCount` được gọi từ trang chi tiết bằng `void` — cố ý không `await` để không chặn render |
| `resolvedAt` | `DateTime?` | Thời điểm đóng. `getStats` tính thời gian xử lý trung bình từ đây |
| `returnedToId` | `String?` FK | Trả cho ai. `onDelete: SetNull` |
| `expiresAt` | `DateTime?` | `createdAt + rules.itemTtlDays` (90 ngày). **Chưa có job nào quét** |
| `createdAt` `updatedAt` | `DateTime` | Cursor phân trang dùng `createdAt` |

Hai cột `searchText` và `keywords` là dữ liệu suy diễn, và bất kỳ dữ liệu suy diễn nào cũng có nguy cơ lệch với nguồn. Đây là lý do `buildSearchFields` nằm ở `engine.ts` và được gọi ở **cả** `createItemRecord` lẫn `updateItemAction`. Comment trong `engine.ts` ghi rõ: "Gọi ở mọi chỗ tạo hoặc sửa Item, để cột `searchText` và `keywords` không bao giờ lệch với nội dung thật."

### 3.7 `ItemImage` (`item_images`)

`id`, `itemId` (FK, `onDelete: Cascade`), `url`, `width`/`height` (`Int?`), `blurDataUrl` (`String?`), `order` (`Int` mặc định 0), `createdAt`.

`blurDataUrl` là ảnh mờ base64 để `next/image` hiện trước khi ảnh thật tải xong; `item-card.tsx` đọc field này và chuyển `placeholder` giữa `'blur'` và `'empty'` theo đó.

Chỗ lệch mà bản đầu tài liệu này ghi nhận — `seed-images.ts` sinh đủ `width`, `height`, `blurDataUrl` còn luồng chạy thật chỉ ghi `url` và `order` — nay đã hết. `services/upload.ts` giải mã lại mỗi ảnh bằng `sharp`, đọc ra kích thước thật sau khi xoay theo EXIF, rồi sinh một bản 16px làm `blurDataUrl`. Ba field đó nay có giá trị ở cả ảnh mẫu lẫn ảnh người dùng tải lên, nên `next/image` giữ được chỗ và trang không nhảy layout.

### 3.8 `MatchCandidate` (`match_candidates`)

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | `String` PK cuid | |
| `score` | `Float` | 0–1, đã làm tròn 4 chữ số ở `scoreMatch` |
| `breakdown` | `Json` | Nguyên cả object `MatchScore`: 6 `components` kèm `raw`, `weight`, `contribution`, `reason`, `applicable`, cộng `highlights` |
| `status` | `MatchStatus` mặc định `SUGGESTED` | |
| `lostItemId` `foundItemId` | `String` FK | Cả hai `onDelete: Cascade` |
| `decidedById` | `String?` FK | Ai bấm xác nhận hoặc bác bỏ. `onDelete: SetNull` |
| `decidedAt` | `DateTime?` | |
| `notifiedAt` | `DateTime?` | **Chưa có code nào ghi** — dự kiến để tránh gửi thông báo trùng |
| `createdAt` `updatedAt` | `DateTime` | `expireStaleMatches` so `createdAt` với mốc 45 ngày |

`breakdown` là `Json` chứ không phải sáu column riêng, và đó là lựa chọn có ý thức: cấu trúc của nó đổi mỗi khi thêm hoặc bớt một thành phần điểm, mà đổi cấu trúc `Json` thì không cần migration. Cái giá là không query được theo từng thành phần bằng SQL thường — muốn tìm "mọi cặp có `location.raw = 1`" thì phải dùng toán tử JSON của Postgres, và không có index nào giúp.

### 3.9 `Claim` (`claims`)

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | `String` PK cuid | |
| `status` | `ClaimStatus` mặc định `PENDING` | |
| `itemId` | `String` FK | `onDelete: Cascade` |
| `claimantId` | `String` FK | `onDelete: Cascade` — không nullable, phải đăng nhập mới gửi được |
| `message` | `String?` | Lời nhắn tự do, tối đa 1000 |
| `answers` | `Json` mặc định `"[]"` | Mảng `{ question, answer }`. Câu hỏi lưu kèm câu trả lời vì bộ câu hỏi có thể đổi theo thời gian |
| `evidenceUrls` | `String[]` mặc định `[]` | Ảnh chứng minh. Schema Zod cho tối đa 3, nhưng `createClaimAction` hiện **luôn truyền mảng rỗng** |
| `handoverCode` | `String?` | 6 chữ số, sinh khi duyệt. Xem tài liệu `07` mục 6 |
| `reviewedById` | `String?` FK | `onDelete: SetNull` |
| `reviewedAt` `handedOverAt` | `DateTime?` | |
| `rejectionReason` | `String?` | |
| `createdAt` `updatedAt` | `DateTime` | |

### 3.10 `Notification` (`notifications`)

`id`, `userId` (FK, `Cascade`), `type` (`NotificationType`), `title`, `body`, `url` (`String?`), `meta` (`Json?`), `isRead` (`Boolean` mặc định `false`), `readAt` (`DateTime?`), `channelsSent` (`String[]` mặc định `[]`), `createdAt`.

`channelsSent` chứa các chuỗi tự do `'IN_APP'`, `'EMAIL'`, `'TELEGRAM'` do `deliverExternal` ghi sau khi gửi xong. Nó không phải enum — cố ý, vì thêm một kênh mới không nên cần migration.

### 3.11 `GoodDeed`, `Badge`, `UserBadge`

**`GoodDeed`** (`good_deeds`) — `id`, `userId` (`Cascade`), `itemId` (`SetNull`), `points`, `reason`, `createdAt`. `reason` là chuỗi tiếng Việt lấy từ `REASON_LABEL` trong `gamification.ts`. Lưu nhãn thay vì lưu khoá là đánh đổi: đọc log dễ hơn, nhưng đổi nhãn về sau thì row cũ giữ nguyên chữ cũ.

**`Badge`** (`badges`) — `id`, `code` (unique), `name`, `description`, `icon`, `tier`, `threshold`, `metric`. `metric` là chuỗi tự do, và `checkBadges` chỉ hiểu ba giá trị: `returned_count`, `found_count`, `points`. Một badge khai metric khác sẽ lấy `metrics[badge.metric] ?? 0` và không bao giờ đạt ngưỡng — hỏng im lặng chứ không báo lỗi. Seed tạo 8 badge dùng đúng ba metric đó.

**`UserBadge`** (`user_badges`) — `id`, `userId`, `badgeId`, `earnedAt`, `@@unique([userId, badgeId])`. Constraint đó chặn trao trùng; `checkBadges` còn bọc `.catch(() => {})` quanh lệnh create để race condition không làm hỏng luồng đang chạy.

### 3.12 `AuditLog` (`audit_logs`)

`id`, `actorId` (`String?` FK `SetNull` — giữ log kể cả khi tài khoản bị xoá), `action` (`String`), `entity` (`String`), `entityId` (`String?`), `before`/`after` (`Json?`), `ip` (`String?`), `userAgent` (`String?`, cắt còn 300 ký tự), `createdAt`.

`action` là `String` chứ không phải enum, nhưng type `AuditAction` trong `services/audit.ts` liệt kê 17 giá trị hợp lệ và TypeScript kiểm ở chỗ gọi. Chọn `String` để thêm action mới không cần migration; kiểm ở tầng type để không ai gõ sai.

### 3.13 `SurveyResponse` và `SystemSetting`

**`SurveyResponse`** (`survey_responses`) — `id`, `respondentClass`, `grade`, `lostCount`, `lostCategories` (`String[]`), `lostLocations` (`String[]`), `recoveredCount`, `comment`, `createdAt`. **Không có FK tới `User`** — cố ý, để học sinh trả lời thật; `submitSurveyAction` cũng không gọi `requireUser()`.

**`SystemSetting`** (`system_settings`) — `key` (`String` PK), `value` (`Json`), `updatedAt`. Model duy nhất dùng `String` làm primary key. Hiện **không có dòng code nào chạm tới**; nó là chỗ dự phòng cho việc chỉnh tham số nghiệp vụ từ giao diện admin thay vì từ `.env`.

## 4. Index và lý do tồn tại

41 index trong `migration.sql`. Mỗi index là một cái giá phải trả ở mỗi lần ghi, nên cái nào cũng cần lý do.

| Index | Table | Vì sao có |
|---|---|---|
| `items_kind_status_createdAt_idx` | `items` | **Index quan trọng nhất.** Đúng hình dạng của trang danh sách: lọc `kind`, lọc `status`, sắp theo `createdAt DESC`. Thứ tự ba cột theo đúng quy tắc equality-trước-range: hai cột đầu là so bằng, cột cuối là sắp xếp |
| `items_publicId_key` | `items` | Unique. `getItem` tra `"L001"`; `listItems` cũng khớp `publicId` khi người dùng gõ mã vào ô tìm kiếm |
| `items_category_idx` | `items` | Bước lọc thô của matching engine dùng `category IN (...)`; trang danh sách cũng lọc theo category |
| `items_colorTag_idx` | `items` | Lọc theo màu ở trang danh sách |
| `items_locationId_idx` | `items` | `getHotspots` `GROUP BY locationId`; trang bản đồ lọc theo một vị trí |
| `items_occurredAt_idx` | `items` | `fetchCandidates` giới hạn cửa sổ ±75 ngày quanh `occurredAt` — đây là range scan, không có index thì phải quét toàn bảng |
| `items_reporterId_idx` | `items` | "Tin của tôi" ở trang cá nhân; `checkBadges` đếm `reporterId + kind` |
| `match_candidates_status_score_idx` | `match_candidates` | Bảng ghép nối ở khu admin: lọc `status`, sắp `score DESC`. Cùng dạng equality-trước-range |
| `match_candidates_lostItemId_foundItemId_key` | `match_candidates` | Unique. Chặn tạo trùng một cặp, và cho `runMatching` tra bằng `findUnique` với khoá phức hợp |
| `match_candidates_lostItemId_idx` / `_foundItemId_idx` | `match_candidates` | `getItemMatches` dùng `OR: [{lostItemId}, {foundItemId}]` — Postgres cần index riêng cho từng nhánh của `OR` để làm bitmap-or thay vì quét bảng |
| `claims_itemId_idx` | `claims` | `rejectClaim` và `cancelClaim` đếm yêu cầu còn lại của cùng món đồ |
| `claims_claimantId_idx` | `claims` | "Yêu cầu của tôi"; `createClaim` kiểm trùng theo `itemId + claimantId` |
| `claims_status_idx` | `claims` | `listClaims` lọc theo trạng thái ở khu admin |
| `notifications_userId_isRead_createdAt_idx` | `notifications` | Một index phục vụ ba việc: danh sách thông báo của một người, đếm chưa đọc, và sắp mới nhất trước. Ba cột đúng thứ tự cần |
| `good_deeds_userId_createdAt_idx` | `good_deeds` | `getGoodDeeds` lấy 30 việc tốt gần nhất của một người |
| `users_email_key` | `users` | Unique. `authorize` tra theo email mỗi lần đăng nhập |
| `users_studentCode_key` | `users` | Unique. Chưa dùng, nhưng unique constraint nên có từ đầu |
| `users_role_idx` | `users` | `staffUserIds()` lấy mọi `SUPERVISOR` và `ADMIN` mỗi lần có claim mới |
| `users_classId_idx` | `users` | `getClassLeaderboard` gom điểm theo lớp |
| `users_points_idx` (`DESC`) | `users` | Bảng vàng sắp theo `points DESC`. Index sắp sẵn giảm dần thì không phải sort lại |
| `school_classes_name_key` | `school_classes` | Unique. `upsert` theo `name` ở hai luồng đăng ký cần chính xác constraint này |
| `school_classes_grade_idx` | `school_classes` | Lọc theo khối |
| `locations_code_key` | `locations` | Unique. Seed tra theo code; admin nhập code tay |
| `locations_type_idx` | `locations` | Lọc theo loại vị trí |
| `locations_building_floor_idx` | `locations` | Trang bản đồ gom theo toà rồi theo tầng; `listQrCodesForPrint` sắp theo `building` rồi `code` |
| `qr_codes_code_key` | `qr_codes` | Unique. `resolveQrCode` tra mỗi lần quét — đây là đường nóng nhất khi học sinh dùng điện thoại |
| `qr_codes_locationId_idx` | `qr_codes` | `generateQrCodes` kiểm vị trí nào đã có mã |
| `item_images_itemId_idx` | `item_images` | Lấy ảnh của một tin; `itemCardSelect` chỉ lấy `take: 1` |
| `badges_code_key` | `badges` | Unique |
| `user_badges_userId_badgeId_key` | `user_badges` | Unique — chặn trao trùng |
| `user_badges_userId_idx` | `user_badges` | Lấy huy hiệu của một người ở bảng vàng |
| `audit_logs_entity_entityId_idx` | `audit_logs` | "Lịch sử của tin L001" |
| `audit_logs_actorId_createdAt_idx` | `audit_logs` | "Người này đã làm gì" |
| `survey_responses_grade_idx` | `survey_responses` | Gom kết quả theo khối |
| `accounts_provider_providerAccountId_key`, `accounts_userId_idx`, `sessions_sessionToken_key`, `sessions_userId_idx`, `verification_tokens_token_key`, `verification_tokens_identifier_token_key` | Auth.js | Do adapter quy định |

**Ba index từng thiếu, nay đã có, và cách thêm chúng đáng đọc.** `items.searchText` được `listItems` truy vấn bằng `contains` — với Postgres đó là `LIKE '%...%'`, và dấu `%` ở đầu khiến mọi index B-tree vô dụng. `items.keywords` dùng với `hasSome` sinh ra toán tử mảng `&&`, cần GIN. Còn `claims` cần index phức hợp `(itemId, status)` vì `rejectClaim` và `approveClaim` lọc đúng cặp cột đó.

Cả ba nằm trong migration thứ hai, `20260828080031_claims_composite_index`. Chỗ đáng học: Prisma chỉ sinh được dòng `DROP INDEX` và `CREATE INDEX` cho index phức hợp — nó **không** khai được GIN index hay extension bằng `@@index`. Ba câu lệnh còn lại được viết tay vào đúng file migration đó:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "items_keywords_gin_idx" ON "items" USING GIN ("keywords");
CREATE INDEX IF NOT EXISTS "items_search_text_trgm_idx"
  ON "items" USING GIN ("searchText" gin_trgm_ops);
```

Prisma áp dụng chúng bình thường khi chạy `migrate deploy`, và vì file migration là nguồn sự thật chứ không phải `schema.prisma`, ba index này sống sót qua mọi lần `migrate dev` về sau. Đánh đổi: mỗi index làm chậm thao tác ghi và tốn dung lượng. Với hệ thống này, tỷ lệ đọc trên ghi vào khoảng vài trăm trên một.

## 5. Quy tắc `onDelete`

Chỉ có hai giá trị được dùng, và ranh giới giữa chúng là một nguyên tắc rõ: **`Cascade` khi row con không có nghĩa nếu thiếu row cha; `SetNull` khi row con vẫn có nghĩa**.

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
| `User` → `SchoolClass` | **SetNull** | Xoá lớp không được xoá học sinh |
| `SchoolClass` → `User` (chủ nhiệm) | **SetNull** | Giáo viên nghỉ thì lớp vẫn còn |
| `Item` → `Location` (nơi xảy ra và nơi cất) | **SetNull** | Bỏ một phòng khỏi danh sách không được xoá lịch sử tin |
| `Item` → `User` (reporter, returnedTo) | **SetNull** | Học sinh ra trường, tin vẫn còn giá trị thống kê. `contactName` giữ lại tên |
| `QrCode` → `User` (createdBy) | **SetNull** | Mã vẫn dùng được sau khi người tạo rời đi |
| `MatchCandidate` → `User` (decidedBy) | **SetNull** | Quyết định vẫn có hiệu lực |
| `Claim` → `User` (reviewedBy) | **SetNull** | Như trên |
| `GoodDeed` → `Item` | **SetNull** | Xoá tin không được xoá công của người nhặt |
| `AuditLog` → `User` | **SetNull** | **Quan trọng nhất.** Nhật ký phải sống lâu hơn tài khoản, nếu không thì xoá tài khoản là xoá luôn bằng chứng |

Có một hệ quả cần biết trước khi bấm nút xoá: **xoá một `Item` sẽ cascade xoá cả `ItemImage`, `MatchCandidate` và `Claim` liên quan**. Đây là lý do `deleteItemAction` chặn xoá tin đã `RETURNED`, với thông báo "Tin đã hoàn tất bàn giao thì không xoá được, để giữ lịch sử. Hãy lưu trữ nó."

Cần lưu ý thêm: doc comment của `deleteItemAction` viết "Chỉ ADMIN", nhưng code gọi `requireStaff()`, tức `SUPERVISOR` trở lên. Comment và code lệch nhau; hành vi thật là quyền `SUPERVISOR`.

## 6. Chiến lược migration

Hiện có đúng một migration: `20260828063507_init` (510 dòng). `migration_lock.toml` khai `provider = "postgresql"`.

Quy trình theo môi trường:

| Môi trường | Lệnh | Hành vi |
|---|---|---|
| Máy cá nhân | `npm run db:migrate` | `prisma migrate dev` — so schema với migration, sinh file SQL mới, chạy, rồi `generate` |
| Máy cá nhân, làm lại từ đầu | `npm run db:reset` | Xoá toàn bộ, chạy lại mọi migration, rồi seed |
| Production | `npm run db:deploy` | `prisma migrate deploy` — chỉ chạy migration chưa chạy, không bao giờ tự sinh, không bao giờ xoá |
| Thử nhanh khi đang thiết kế | `npm run db:push` | Đẩy schema thẳng xuống, **không sinh file migration**. Chỉ dùng trên database vứt đi được |

Bốn quy tắc bắt buộc khi thêm migration:

**Một, không bao giờ sửa file migration đã chạy ở đâu đó.** Prisma lưu checksum; sửa file cũ làm `migrate deploy` thất bại, và cách chữa duy nhất là can thiệp tay vào bảng `_prisma_migrations`.

**Hai, thêm column `NOT NULL` vào table đã có dữ liệu phải đi ba bước.** Thêm ở dạng nullable, `UPDATE` điền giá trị cho row cũ, rồi mới `ALTER ... SET NOT NULL`.

**Ba, đổi tên column là hai thao tác chứ không phải một.** Prisma nhìn thấy "bỏ một column, thêm một column" và sinh SQL xoá rồi tạo — mất sạch dữ liệu. Phải sửa file SQL thành `ALTER TABLE ... RENAME COLUMN`.

**Bốn, thêm giá trị enum thì được, bỏ thì không.** Đã nói ở mục 2.

Về seed: `prisma.config.ts` khai lệnh ở `migrations.seed`, và `package.json` cũng còn khối `"prisma": { "seed": ... }` — hai chỗ khai cùng một lệnh. `main()` trong `seed.ts` xoá sạch trước khi tạo lại theo đúng thứ tự phụ thuộc ngược, nên chạy lại nhiều lần được.

## 7. Ba truy vấn nặng nhất

### 7.1 Bước lọc thô của matching engine

`fetchCandidates` trong `engine.ts`. Chạy mỗi lần có tin mới hoặc tin được sửa, tức là đường nóng nhất trong hệ thống.

```typescript
db.item.findMany({
  where: {
    kind: oppositeKind,
    status: { in: ['ACTIVE', 'MATCHED'] },
    occurredAt: { gte: ..., lte: ... },        // ±75 ngày
    OR: [
      { category: { in: categories } },
      { keywords: { hasSome: item.keywords.slice(0, 20) } },
    ],
  },
  select: scorableSelect,
  orderBy: { createdAt: 'desc' },
  take: 120,
})
```

Postgres có nhiều đường để chạy câu này. Đường tốt nhất là dùng `items_kind_status_createdAt_idx` cho ba điều kiện đầu: `kind` và `status` là so bằng nên khớp hai cột đầu của index, `createdAt DESC` khớp thứ tự sắp xếp nên không cần sort riêng, và `take: 120` cho phép dừng sớm sau khi đã đủ 120 row thoả.

Phần `OR` từng là chỗ yếu. Nhánh `category IN (...)` dùng được `items_category_idx`; nhánh `keywords hasSome` thì không, vì `text[] && text[]` cần GIN — và GIN đó nay đã có, tên `items_keywords_gin_idx`. Điều kiện `occurredAt` có `items_occurredAt_idx` nhưng planner thường không kết hợp được nó với index phức hợp kia; nó chọn một trong hai, và đó là hành vi bình thường của Postgres chứ không phải dấu hiệu sai.

Hai hằng số giữ chi phí có trần: `TIME_WINDOW_DAYS = 75` và `CANDIDATE_LIMIT = 120`. Dù trường có bao nhiêu tin, `scoreMatch` cũng chỉ chạy tối đa 120 lần cho một tin.

### 7.2 Danh sách tin có tìm kiếm

`listItems` trong `services/items.ts`. Chạy ở mọi lần cuộn trang danh sách, và qua `/api/items` thì mỗi lần cuộn là một request.

Khi không có từ khoá, câu này khớp gọn vào `items_kind_status_createdAt_idx` và cursor giữ chi phí không đổi theo độ sâu trang. Comment trong file giải thích lựa chọn cursor: với `skip: 2000`, Postgres vẫn phải đọc và bỏ đi 2000 row; cursor dùng index nên chi phí không đổi. Đổi lại, cursor không nhảy thẳng tới "trang 47" — điều mà giao diện cuộn vô hạn không cần.

Khi **có** từ khoá thì câu này trở thành truy vấn đắt nhất trong hệ thống:

```typescript
where.OR = [
  { searchText: { contains: normalized } },   // LIKE '%...%' — không index nào giúp
  { publicId: { equals: filter.q.toUpperCase() } },  // dùng unique index
  { keywords: { hasSome: tokens } },          // dùng items_keywords_gin_idx
]
```

Nhánh đầu là sequential scan trên toàn bảng `items`. Ở vài nghìn row thì đó vẫn là vài mili giây; ở vài chục nghìn thì phải thêm `pg_trgm` và một GIN index trên `searchText`. Bù lại một phần: `/api/items` đặt `cache-control: public, s-maxage=15, stale-while-revalidate=60`, nên CDN hấp thụ phần lớn request lặp.

### 7.3 Thời gian xử lý trung bình

Trong `getStats`, một trong sáu truy vấn chạy song song bằng `Promise.all`:

```sql
SELECT AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600)::float AS avg
FROM items
WHERE "resolvedAt" IS NOT NULL
```

Không index nào giúp được câu này, và đó là điều bình thường: nó đọc mọi row đã đóng để tính trung bình, nên bắt buộc phải quét. Một partial index trên `(resolvedAt) WHERE resolvedAt IS NOT NULL` sẽ giúp lọc nhưng vẫn phải đọc `createdAt` từ heap.

Câu này chạy ở trang thống kê và ở landing. Cách xử lý đúng khi nó bắt đầu chậm không phải là thêm index mà là **cache** — con số trung bình cả học kỳ không cần chính xác tới giây. Chỗ đó là `unstable_cache` của Next hoặc một row trong `SystemSetting` cập nhật hằng đêm; model đó đang có sẵn và chưa dùng.

Cùng nhóm còn `getDailyTrend`, cũng viết bằng `$queryRaw` với `date_trunc('day', "createdAt")` và `GROUP BY 1, 2`. Câu đó dùng được index cho phần lọc `createdAt` nhưng vẫn cần một bước gom vì `GROUP BY` chạy trên một biểu thức. Ở 30 ngày dữ liệu thì nó rẻ. Một chi tiết dễ vấp: `COUNT(*)` trả về `bigint`, và hàm phải tự `Number(r.count)` — Prisma ánh xạ `bigint` của Postgres sang `BigInt` của JavaScript, mà `BigInt` không `JSON.stringify` được.

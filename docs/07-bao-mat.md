# 07 — Bảo mật

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Hệ thống bảo vệ cái gì, khỏi ai, bằng cách nào, và còn thiếu gì trước khi chạy thật |
| Dành cho ai đọc | Người sắp deploy, người review code, và thầy cô chịu trách nhiệm về dữ liệu học sinh |
| Nguồn số liệu | `src/server/session.ts`, `src/server/auth.ts`, `src/lib/rate-limit.ts`, `src/server/services/upload.ts`, `src/server/services/audit.ts`, `next.config.ts` |
| Mốc thời gian của bản chụp | 28/08/2026 |

---

## 1. Threat model

### 1.1 Tài sản cần bảo vệ

Xếp theo mức thiệt hại nếu mất, chứ không theo mức khó tấn công.

**Tài sản hạng nhất — dữ liệu cá nhân của trẻ vị thành niên.** Người dùng của hệ thống này phần lớn dưới 18 tuổi. Trên mỗi tin có `contactName`, `contactClass`, `contactPhone`, `contactEmail`; trên mỗi tài khoản có tên thật, lớp, số điện thoại, ảnh đại diện. Ghép `contactName` với `contactClass` và một mốc thời gian là ra được một học sinh cụ thể, biết em đó học lớp nào và có mặt ở đâu vào lúc nào. Đây là loại dữ liệu mà một tập hợp vô hại lại nguy hiểm hơn từng mảnh riêng lẻ.

**Tài sản hạng nhất — quyền quyết định món đồ về tay ai.** `Claim` là chỗ có động cơ tấn công rõ ràng nhất. Một chiếc điện thoại hoặc một cái ví có tiền là thứ đáng để ai đó thử nói dối.

**Tài sản hạng hai — nội dung tin nhạy cảm.** `CARD_ID` và `WALLET` được đánh cờ `isSensitive`. Một tin *"Nhặt được thẻ học sinh dây đỏ ở nhà xe"* nếu hiện đầy đủ tên và số thẻ thì chính nó trở thành công cụ để người lạ đến nhận thay.

**Tài sản hạng hai — tính toàn vẹn của nhật ký.** `AuditLog` là thứ duy nhất trả lời được câu hỏi "ai đã làm gì" khi có tranh chấp. Comment ở đầu `services/audit.ts` nêu đúng tình huống: *"em nộp cái máy tính rồi mà sao giờ không thấy"* — thứ trả lời được không phải trí nhớ của ai, mà là một dòng log có dấu thời gian.

**Tài sản hạng ba — mật khẩu, và uy tín của bảng vàng.** Học sinh dùng lại mật khẩu ở nhiều nơi, nên một `passwordHash` bị lộ mà băm yếu là mở đường sang tài khoản khác của cùng em đó. Còn nếu điểm việc tốt gian lận được thì cả cơ chế giáo dục phía sau nó mất ý nghĩa.

### 1.2 Kẻ tấn công, trong bối cảnh một trường học

Đây không phải một hệ thống ngân hàng, và mô hình đe doạ phải phản ánh đúng thực tế. Kẻ tấn công thực tế nhất **không phải hacker** mà là một học sinh lớp 11 tò mò, ngồi cạnh bạn trong giờ Tin, biết mở DevTools.

| Kẻ tấn công | Động cơ | Năng lực | Mức ưu tiên |
|---|---|---|---|
| Học sinh cơ hội | Lấy món đồ không phải của mình | Mở DevTools, sửa URL, gửi lại form | **Cao** |
| Học sinh tò mò | Xem số điện thoại, xem tin của người khác | Như trên | **Cao** |
| Học sinh nghịch ngợm | Spam tin giả, phá bảng vàng | Viết script đơn giản | Trung bình |
| Người ngoài trường | Lấy danh sách học sinh và số điện thoại | Quét endpoint công khai | Trung bình |
| Tài khoản giám thị bị mượn | Duyệt claim cho bạn mình | Toàn bộ quyền `SUPERVISOR` | Trung bình |
| Bot quét lỗ hổng tự động | Không nhắm vào trường này, chỉ quét dải IP | Công cụ có sẵn | Thấp nhưng chắc chắn xảy ra |
| Kẻ tấn công có chủ đích, có kỹ năng | — | — | Ngoài phạm vi |

Hai điều rút ra từ bảng này. Thứ nhất, phần lớn tấn công sẽ đến từ **người đã đăng nhập hợp lệ** đang cố làm việc mà mình không có quyền — nghĩa là kiểm tra quyền theo từng bản ghi quan trọng hơn tường lửa. Thứ hai, kẻ tấn công **biết nạn nhân ngoài đời**: họ biết bạn cùng lớp mất cái gì, mất ở đâu, hình dáng ra sao. Điều đó khiến câu hỏi xác minh phải hỏi những thứ **không hiện trên trang công khai**.

## 2. OWASP Top 10, ánh xạ vào code này

### A01 — Broken Access Control

Đây là hạng mục quan trọng nhất với hệ thống này, vì nó khớp đúng với mô hình kẻ tấn công ở trên.

Ba lớp phòng thủ. Lớp một là `session.ts` với `requireUser`, `requireRole`, `requireStaff` — và nguyên tắc tuyệt đối ghi trong comment: *"không bao giờ tin dữ liệu từ client. Mọi Server Action đều bắt đầu bằng một trong các hàm ở đây, chứ không nhận `userId` qua tham số."* Lớp hai là kiểm tra theo bản ghi: `canEditItem`, và điều kiện `isParticipant` trong `decideMatchAction`. Lớp ba là các kiểm tra nghiệp vụ trong service: `cancelClaim` so `claim.claimantId !== userId`, `markNotificationRead` lồng `userId: user.id` vào chính mệnh đề `where`.

Chỗ từng khuyết, đã nêu ở tài liệu `02`, nay đã kín: `src/proxy.ts` tồn tại và gọi callback `authorized` với `PROTECTED_PREFIXES`. Đây từng là mục chặn deploy số một. Cần nhớ đúng vai trò của nó: proxy chạy ở Edge Runtime nên chỉ đọc được JWT, và JWT có thể cũ hơn database vài chục phút. Nó là lớp lọc thô cho người chưa đăng nhập, không phải nơi kiểm role. Kiểm role vẫn được làm lại ở `admin/layout.tsx` và ở từng Server Action — hai lớp, và lớp trong cùng là lớp đọc được sự thật.

Chỗ khuyết thứ hai: `previewMatchesAction` không kiểm quyền và nhận thẳng `itemId` từ client.

### A02 — Cryptographic Failures

Mật khẩu băm bằng bcrypt cost 12 (`hashPassword` trong `auth.ts`). Không có mật khẩu nào lưu ở dạng thô, và `passwordHash` không nằm trong bất kỳ `select` nào trả về client — kiểm được bằng cách đọc `itemDetailSelect`, `getLeaderboard`, `listClaims`: không select nào chạm tới nó ngoài `authorize`.

Mã bàn giao 6 chữ số sinh bằng `nanoid` với bảng `'0123456789'`. `nanoid` dùng nguồn ngẫu nhiên mã hoá được (`crypto.getRandomValues`), không phải `Math.random`. Mục 6 nói về không gian mã.

`AUTH_SECRET` trong `.env.example` là chuỗi `"dev-only-secret-change-me-in-production-0123456789abcdef"` — tên nó đã nói phải đổi. Mục 9 xếp đây vào danh sách bắt buộc.

Điểm cần lưu ý: **HTTPS không được ép ở tầng ứng dụng**. Không có header `Strict-Transport-Security` trong `next.config.ts`. Trên Vercel thì HTTPS mặc định, nhưng nếu deploy lên máy chủ của trường thì phải tự cấu hình.

### A03 — Injection

**SQL injection**: Prisma tham số hoá mọi truy vấn. Hai chỗ dùng `$queryRaw` (`getStats`, `getDailyTrend`) đều dùng tagged template, và cú pháp đó vẫn tham số hoá. Không có chỗ nào dùng `$queryRawUnsafe`.

**XSS**: React escape mọi giá trị trong JSX theo mặc định, và không đâu trong dự án dùng `dangerouslySetInnerHTML`. Có đúng một chỗ dựng HTML bằng tay — `renderEmail` trong `channels.ts` — và nó có hàm `escapeHtml` riêng, được gọi cho cả `title` lẫn `body`, dùng chung cho cả Telegram với `parse_mode: 'HTML'`. Việc này cần thiết vì tiêu đề tin do người dùng nhập xuất hiện trong nội dung email.

Giới hạn cần biết: `escapeHtml` chỉ escape bốn ký tự `&`, `<`, `>`, `"`, và biến `link` được nội suy thẳng vào thuộc tính `href` **không qua escape**. `link` hiện được dựng từ `siteConfig.url` cộng `message.url` do code sinh, nên an toàn; nếu có ngày một `url` đến từ input người dùng thì đây là chỗ hỏng.

**Path traversal**: `services/upload.ts` không bao giờ dùng tên file người dùng gửi lên; tên mới là `${YYYY-MM}-${randomUUID()}.${ext}` với `ext` lấy từ magic number.

### A04 — Insecure Design

Ba quyết định thiết kế đáng ghi nhận.

**Máy trạng thái claim được kiểm bằng bảng chứ không bằng chuỗi `if`.** `ALLOWED_TRANSITIONS` liệt kê tường minh mọi bước hợp lệ, và `assertTransition` ném lỗi cho mọi bước khác. Cách này khiến một chuyển trạng thái sai không thể xảy ra do quên viết một điều kiện.

**Duyệt và bàn giao là hai bước tách rời.** `APPROVED` chưa làm gì cả; chỉ `HANDED_OVER` mới đổi `Item.status` và cộng điểm. Giữa hai bước là mã 6 số.

**Điểm chỉ cộng cho hành vi đã được xác nhận.** Comment ở đầu `gamification.ts` nêu nguyên tắc và cả hậu quả nếu làm ngược: đăng tin nhặt được thì 5 điểm, món đồ về đúng tay chủ thì 25 điểm — *"nếu làm ngược lại, hệ thống sẽ đẻ ra một cuộc thi xem ai đăng nhiều tin nhất."*

### A05 — Security Misconfiguration

`next.config.ts` đặt bốn header cho mọi đường dẫn:

| Header | Giá trị | Chặn được gì |
|---|---|---|
| `X-Content-Type-Options` | `nosniff` | Trình duyệt đoán MIME và chạy một file ảnh như script |
| `X-Frame-Options` | `DENY` | Clickjacking — nhúng trang vào iframe của site khác |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Rò đường dẫn đầy đủ sang site ngoài |
| `Permissions-Policy` | `camera=(self), microphone=(), geolocation=(self), interest-cohort=()` | Tắt micro hoàn toàn; camera và định vị chỉ cho chính site |

`camera=(self)` cần thiết cho `components/qr/qr-scanner.tsx`; `microphone=()` tắt hẳn vì không tính năng nào cần. `poweredByHeader: false` bỏ `X-Powered-By`, và `remotePatterns` chỉ cho phép hai host cho `next/image` nên không ai nhét được URL ảnh tuỳ ý qua bộ tối ưu ảnh.

**Ba header còn thiếu**: `Content-Security-Policy`, `Strict-Transport-Security`, `X-DNS-Prefetch-Control`. CSP là cái thiếu đáng kể nhất — nó là lớp phòng thủ cuối cùng khi mọi lớp chống XSS phía trên thất bại.

### A06 — Vulnerable and Outdated Components

Mọi dependency đều ghim version chính xác (trừ năm gói hạ tầng dùng `^`) — dựng lại được y hệt, nhưng bản vá bảo mật không tự tới. Không có Dependabot, không có bước `npm audit` tự động, và không có CI. `next-auth` đang ở bản `5.0.0-beta.32`; chạy production trên một bản beta là rủi ro cần chấp nhận có ý thức. Việc cần làm định kỳ được ghi ở chương 47 của sách: chạy `npm audit` mỗi tháng và đọc changelog của `next-auth` trước mỗi lần nâng.

### A07 — Identification and Authentication Failures

**Không tiết lộ email nào tồn tại.** Hai lớp. Ở tầng action, `signInAction` chỉ trả đúng một câu *"Email hoặc mật khẩu không đúng."* Ở tầng `authorize`, có một chi tiết tinh tế hơn:

```typescript
const hash = user?.passwordHash ?? '$2a$12$invalidinvalidinvalid...'
const ok = await bcrypt.compare(parsed.data.password, hash)
if (!user || !user.passwordHash || !user.isActive || !ok) return null
```

`bcrypt.compare` được gọi **kể cả khi không tìm thấy user**, với một hash giả. Comment giải thích đúng mục đích: để thời gian phản hồi không tiết lộ email nào có trong hệ thống. Không có dòng này, email không tồn tại sẽ trả về sau vài mili giây còn email tồn tại phải chờ bcrypt cost 12 chạy xong — đủ để đo bằng script và dò cả danh sách email của trường.

**Yêu cầu mật khẩu** (`signUpSchema`): 8–72 ký tự, ít nhất một chữ thường và một chữ số. Không bắt chữ hoa và ký tự đặc biệt — lựa chọn có ý thức, vì quy tắc phức tạp khiến học sinh viết mật khẩu ra giấy dán lên bàn. **Rate limit** `auth`: 8 lần trong 15 phút theo IP, áp cho cả `signInAction` lẫn `signUpAction`. **Tài khoản bị khoá** không đăng nhập được nhờ `!user.isActive` trong điều kiện từ chối của `authorize` — nhưng người đang có token hợp lệ vẫn dùng được tới khi token hết hạn; xem mục 5.

### A08 — Software and Data Integrity Failures

`package-lock.json` được commit, không có script nào tải code từ Internet lúc chạy, và bốn gói được khai `serverExternalPackages` để bundler không viết lại chúng.

### A09 — Security Logging and Monitoring Failures

`AuditLog` ghi 17 loại hành động, mỗi dòng có `actorId`, `action`, `entity`, `entityId`, `before`, `after`, `ip`, `userAgent`, `createdAt`. `onDelete: SetNull` trên `actorId` giữ log sống sót khi tài khoản bị xoá — nếu là `Cascade` thì xoá tài khoản là xoá luôn bằng chứng.

Hai điểm đáng ghi nhận trong `audit.ts`: lệnh `create` nằm trong `try/catch` và chỉ `console.error` khi thất bại, vì ghi log không được làm hỏng nghiệp vụ; và `requestContext()` cũng bọc `try/catch` để gọi được từ ngoài ngữ cảnh request, ví dụ từ script seed.

**Chỗ còn khuyết.** Không có cảnh báo khi có 50 lần đăng nhập thất bại liên tiếp. Audit log nằm cùng database với dữ liệu thường, nên ai xoá được database thì xoá được cả log. Và **đăng nhập thất bại không được ghi lại** — không có giá trị `auth.failed` trong `AuditAction`, `authorize` chỉ `return null`.

### A10 — Server-Side Request Forgery

Hệ thống chỉ gọi ra ngoài tới hai URL cố định trong code: Vercel Blob và Telegram Bot API. Không endpoint nào nhận URL từ người dùng rồi đi fetch; `imageUrls` trong `itemSchema` được validate là URL nhưng chỉ để lưu và hiển thị.

## 3. RBAC và ma trận quyền

Bốn role trên một trục thẳng, định nghĩa ở `ROLE_RANK` trong `config/taxonomy.ts`:

```typescript
export const ROLE_RANK: Record<Role, number> = {
  STUDENT: 0, TEACHER: 1, SUPERVISOR: 2, ADMIN: 3,
}
```

`requireRole(minimum)` so `ROLE_RANK[user.role] < ROLE_RANK[minimum]` rồi ném `AuthError` với `code: 'FORBIDDEN'`. `hasRole` làm cùng phép so nhưng trả `boolean` để ẩn/hiện nút. Đây là một cặp có chủ đích: `hasRole` cho giao diện, `requireRole` cho hành động, và **giao diện không bao giờ là lớp bảo mật**.

| Hành động | Khách | `STUDENT` | `TEACHER` | `SUPERVISOR` | `ADMIN` |
|---|:---:|:---:|:---:|:---:|:---:|
| Xem danh sách tin, chi tiết, bản đồ, thống kê, bảng vàng | ✓ | ✓ | ✓ | ✓ | ✓ |
| Gửi phiếu khảo sát | ✓ | ✓ | ✓ | ✓ | ✓ |
| Đăng tin mất / nhặt được | ✓ | ✓ | ✓ | ✓ | ✓ |
| Sửa tin của chính mình | — | ✓ | ✓ | ✓ | ✓ |
| Sửa tin của người khác | — | — | — | ✓ | ✓ |
| Gửi yêu cầu nhận đồ | — | ✓ | ✓ | ✓ | ✓ |
| Huỷ yêu cầu của chính mình | — | ✓ | ✓ | ✓ | ✓ |
| Xác nhận / bác bỏ gợi ý của tin mình đăng | — | ✓ | ✓ | ✓ | ✓ |
| Xác nhận / bác bỏ gợi ý của tin người khác | — | — | — | ✓ | ✓ |
| Nối tài khoản Telegram | — | ✓ | ✓ | ✓ | ✓ |
| Duyệt / từ chối yêu cầu nhận đồ | — | — | — | ✓ | ✓ |
| Nhập mã bàn giao | — | — | — | ✓ | ✓ |
| Đổi trạng thái tin, xoá tin | — | — | — | ✓ | ✓ |
| Thêm / sửa vị trí, sinh mã QR | — | — | — | ✓ | ✓ |
| Quét lại toàn bộ ghép nối | — | — | — | ✓ | ✓ |
| Xuất CSV | — | — | — | ✓ | ✓ |
| Đổi role người khác | — | — | — | — | ✓ |
| Khoá / mở khoá tài khoản | — | — | — | — | ✓ |

Ba nhận xét về ma trận này.

`TEACHER` hiện **không có quyền gì hơn `STUDENT`**. Bậc 1 tồn tại trong thang nhưng không action nào yêu cầu đúng bậc đó. Đây là chỗ dành sẵn cho phân quyền theo lớp; tài liệu `01` mục 7 giải thích vì sao chưa làm.

Đăng tin **không cần đăng nhập** — có chủ đích, để hạ rào cản ở đúng khoảnh khắc mà người ta hay bỏ cuộc.

`ADMIN` không tự đổi được quyền hoặc khoá được tài khoản của chính mình. Đây là chống tự khoá, không phải chống leo thang quyền.

## 4. Xử lý mật khẩu

`bcrypt.hash(plain, 12)` — cost 12 nghĩa là 2¹² = 4096 vòng, và comment gọi đó là *"mức cân bằng giữa an toàn và tốc độ đăng nhập"*. Trên phần cứng phổ thông, một phép băm cost 12 mất khoảng 200–400 mili giây, đủ chậm để dò từ điển trở nên vô nghĩa và đủ nhanh để người dùng không thấy khó chịu.

bcrypt tự sinh salt và nhúng vào chuỗi kết quả, nên không có bảng salt riêng và không có nguy cơ dùng lại salt.

Giới hạn 72 ký tự trong `signUpSchema` là giới hạn của chính bcrypt — thuật toán chỉ đọc 72 byte đầu, và không giới hạn thì hai mật khẩu khác nhau từ ký tự thứ 73 sẽ băm ra cùng một kết quả. `passwordHash` nullable vì tài khoản chỉ dùng Google không có mật khẩu; `authorize` kiểm cả `!user.passwordHash` nên không ai vào được tài khoản Google bằng mật khẩu rỗng.

**Chưa có luồng đặt lại mật khẩu.** `newToken()` đã viết trong `ids.ts` và model `VerificationToken` đã có, nhưng chưa nối lại thành luồng. Hiện nếu học sinh quên mật khẩu thì phải nhờ admin — chấp nhận được ở MVP, không chấp nhận được lâu dài.

## 5. Session JWT và đánh đổi

`session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 }` — token sống 30 ngày.

Comment ở đầu `auth.ts` nói rõ đây là **ràng buộc kỹ thuật chứ không phải lựa chọn**: provider Credentials của Auth.js chỉ hoạt động với `strategy: 'jwt'`. Muốn session lưu ở database thì phải bỏ đăng nhập bằng mật khẩu.

Ba cái được: không phải tra database ở mỗi request để biết người dùng là ai — với một Server Component gọi `getCurrentUser()` ở mọi trang thì đây là khác biệt lớn; session sống sót qua deploy; và nó chạy được ở Edge Runtime, thứ cần thiết cho `middleware.ts` khi file đó ra đời.

Ba cái mất, và cả ba đều cần biết rõ:

**Đổi role không có hiệu lực ngay.** Token mang `role`, `classId`, `points` và được ký lúc đăng nhập. Admin bấm nâng một học sinh lên `SUPERVISOR` thì token của em đó vẫn ghi `STUDENT` cho tới khi hết hạn hoặc đăng nhập lại. Callback `jwt` có nhánh `trigger === 'update'` để nhận patch từ client, nhưng nhánh đó chỉ chạy khi chính client gọi `updateSession()` — nó không giúp gì cho việc admin đổi quyền của người khác.

**Khoá tài khoản không đá người đang đăng nhập ra ngoài.** `toggleUserActiveAction` đặt `isActive: false`. Người đó không đăng nhập lại được, nhưng token hiện tại vẫn được chấp nhận, vì `getCurrentUser()` chỉ đọc token chứ không tra database. Với một hệ thống trường học thì cửa sổ này chấp nhận được; nếu cần chặt hơn thì phải thêm một bước tra `isActive` trong `session.ts`, và đánh đổi lại chính là cái lợi lớn nhất của JWT.

**`points` trong token bị cũ.** Nó được ký lúc đăng nhập và không cập nhật khi người dùng nhận thêm điểm. Mọi chỗ hiển thị điểm nên đọc từ database thay vì từ session — `getLeaderboard` và `getGoodDeeds` đều làm đúng như vậy.

Cần lưu ý thêm: **token không thu hồi được**. Không có danh sách đen. Một token bị lộ dùng được tới 30 ngày. Cách duy nhất để vô hiệu hoá toàn bộ token đang lưu hành là đổi `AUTH_SECRET`, và điều đó đăng xuất tất cả mọi người.

## 6. Mã bàn giao

`newHandoverCode()` sinh 6 chữ số — không gian 1.000.000 giá trị. Mã được sinh khi duyệt, gửi cho người nhận qua thông báo có `external: true` (in-app, email, Telegram), và giám thị nhập lại khi trao đồ.

Comment ở `approveClaim` nói rõ mục đích: *"Không có mã thì không có bàn giao, kể cả khi đã duyệt — nhờ vậy một người đứng cạnh nghe lỏm tên món đồ cũng không nhận thay được."*

Đánh giá thật về mức bảo vệ của nó. **Không có giới hạn số lần thử** — `handOverAction` không gọi `enforceRateLimit`. Nhưng rủi ro nhỏ trong thực tế vì chỉ `SUPERVISOR` trở lên gọi được action đó, và người trao đồ đứng đối diện người nhận: tấn công này đòi hỏi giám thị đồng loã, mà giám thị đồng loã thì không cần đoán mã, họ chỉ việc trao đồ.

**Mã không hết hạn và không dùng một lần theo cách kiểm được.** `handoverCode` giữ nguyên trong row sau khi bàn giao. `assertTransition` chặn `HANDED_OVER → HANDED_OVER` nên không bàn giao hai lần được, nhưng mã cũ vẫn nằm trong database. Thông báo gửi cho người nhận nói *"Mã chỉ dùng được một lần"* — đúng về hiệu lực, không đúng về cách lưu.

Cải thiện đề xuất: thêm rate limit cho `handOverAction`, và xoá `handoverCode` (đặt `null`) sau khi bàn giao xong.

## 7. Rate limit

Bảng cấu hình ở `rules.rateLimit` trong `config/site.ts`:

| Hành động | Hạn mức | Cửa sổ | Áp ở đâu | Khoá |
|---|---|---|---|---|
| `createItem` | 10 | 60 phút | `createItemAction` | `u:<id>` hoặc `ip:<ip>` |
| `createClaim` | 15 | 60 phút | `createClaimAction` | `u:<id>` |
| `auth` | 8 | 15 phút | `signInAction`, `signUpAction` | `ip:<ip>` |
| `search` | 120 | 1 phút | `/api/items` | `ip:<ip>` |
| `upload` | 30 | 60 phút | **chưa áp ở đâu** | — |

Thuật toán là sliding window: mỗi khoá giữ một mảng timestamp, bỏ những cái đã ra ngoài cửa sổ rồi đếm phần còn lại. `sweep()` dọn khoá cũ mỗi 5 phút để `Map` không phình vô hạn.

Việc trộn `u:` và `ip:` vào cùng một không gian khoá là **cố ý**, và comment nói lý do: một người chưa đăng nhập không được mượn hạn mức của người đã đăng nhập và ngược lại.

**Giới hạn được ghi thẳng trong file, không giấu.** Bộ đếm nằm trong RAM của một tiến trình. Trên Vercel với nhiều instance, mỗi instance đếm riêng, nên hạn mức thực tế bằng hạn mức nhân số instance. Comment kết luận: với quy mô một trường học thì chấp nhận được, và nó chặn được đúng thứ cần chặn — *"một người bấm gửi form hai mươi lần"*.

Nó **không** chặn được một tấn công có tổ chức từ nhiều IP. Đó không phải mô hình đe doạ ở đây.

`upload` được cấu hình nhưng chưa áp ở đâu — upload hiện đi kèm `createItem` nên chịu chung hạn mức 10 lần/giờ, mỗi lần tối đa 5 ảnh. Trần thực tế là 50 ảnh mỗi giờ mỗi người.

Ba action thiếu rate limit mà nên có: `handOverAction` (đã nói ở mục 6), `decideMatchAction`, và `submitSurveyAction` — cái cuối không cần đăng nhập nên là chỗ dễ spam nhất trong hệ thống.

## 8. Upload file

`services/upload.ts` mở đầu bằng một câu đáng nhớ: *"Upload file là nơi tập trung nhiều vulnerability nhất trong một web app."* Ba việc bắt buộc, làm theo đúng thứ tự.

**Một, kiểm kích thước trước.** `file.size === 0` bị từ chối. `file.size > rules.maxImageBytes` (6 MB) bị từ chối kèm thông báo bằng tiếng Việt gợi ý cách khắc phục. Kiểm trước khi đọc nội dung vào bộ nhớ là điểm quan trọng: đọc rồi mới kiểm nghĩa là đã cho phép nạp 2 GB vào RAM.

**Hai, kiểm magic number.** Không tin phần mở rộng, cũng không tin `Content-Type` do trình duyệt khai.

```typescript
const buffer = Buffer.from(await file.arrayBuffer())
const signature = detectImage(buffer.subarray(0, 16))
if (!signature) throw new UploadError('File này không phải ảnh JPG, PNG, WebP hay GIF.')
```

Bốn chữ ký được kiểm:

| Định dạng | Byte đầu | Ghi chú |
|---|---|---|
| JPEG | `FF D8 FF` | |
| PNG | `89 50 4E 47` | `‰PNG` |
| WebP | `52 49 46 46` ở byte 0–3 **và** `57 45 42 50` ở byte 8–11 | RIFF container, phải kiểm cả hai đoạn |
| GIF | `47 49 46` | `GIF` |

WebP là chỗ dễ làm sai nhất: nó dùng container RIFF, và chỉ kiểm bốn byte đầu sẽ nhận nhầm mọi file RIFF khác, kể cả file AVI. Code kiểm cả hai đoạn.

**Ba, tự đặt tên file.** `${new Date().toISOString().slice(0, 7)}-${randomUUID()}.${signature.ext}` — ví dụ `2026-08-3f2a....jpg`. Tiền tố năm-tháng giúp con người duyệt thư mục dễ hơn. Phần mở rộng lấy từ magic number chứ không từ tên gốc. Comment nêu lý do bằng một ví dụ cụ thể: *"`../../.env` là một cái tên hợp lệ với hệ điều hành"*.

**Ba việc chưa làm.** Ảnh được ghi nguyên trạng, không resize và không strip metadata — nghĩa là **dữ liệu EXIF vẫn nằm trong file**, và EXIF ảnh chụp bằng điện thoại có thể chứa toạ độ GPS. Với driver `local`, file nằm trong `public/uploads` và ai biết URL đều xem được; tên có UUID nên khó đoán, nhưng đó là bảo mật bằng cách giấu. Và không có bước quét virus — một file JPEG hợp lệ vẫn có thể mang payload trong phần metadata.

## 9. Chống IDOR

IDOR — Insecure Direct Object Reference — là lỗi để người dùng đổi một id trong request và truy cập bản ghi không phải của mình. Đây là lỗi khớp đúng nhất với mô hình kẻ tấn công ở mục 1.2.

Bốn cơ chế phòng thủ đang có.

**Kiểm tra theo bản ghi, không theo id.** `canEditItem` so `item.reporterId === user.id`; `decideMatchAction` kiểm `isParticipant`; `cancelClaim` so `claim.claimantId !== userId` và trả *"Đây không phải yêu cầu của bạn."*

**Lồng điều kiện quyền vào chính mệnh đề `where`.** Cách này mạnh hơn kiểm rồi mới ghi, vì không có khoảng trống giữa hai bước:

```typescript
await db.notification.updateMany({
  where: { id, userId: user.id, isRead: false },
  data: { isRead: true, readAt: new Date() },
})
```

Gửi id thông báo của người khác thì `updateMany` khớp 0 row và không có gì xảy ra. Không cần một lệnh `findUnique` riêng để kiểm trước.

**Danh tính lấy từ session, không từ tham số**, và **id khó đoán** — cuid không phải số tăng dần.

**Chỗ còn hở.** `previewMatchesAction` nhận `itemId` bất kỳ và không kiểm gì. Nó trả `publicId`, `title`, `score` và `highlights` của các tin đối diện — dữ liệu vốn công khai ở trang chi tiết, nên chưa phải rò rỉ, nhưng nó phá quy ước và nên được sửa. `/api/qr/[code]` trả về SVG cho mọi mã đúng định dạng mà không tra database; không rò rỉ dữ liệu, nhưng cần biết để không hiểu nhầm.

## 10. Dữ liệu cá nhân của trẻ vị thành niên

Đây là phần đáng chú ý nhất trong toàn tài liệu, vì nó là chỗ mà một hệ thống "chạy tốt" vẫn có thể gây hại.

### Dữ liệu nào đang được thu thập

`users` giữ `name`, `email`, `phone`, `image`, `classId`, `studentCode`, `telegramChatId`, `lastSeenAt`. `items` giữ `contactName`, `contactClass`, `contactPhone`, `contactEmail`, cộng `occurredAt` và `locationId` — tức thời gian và địa điểm. `audit_logs` giữ `ip` và `userAgent`. Ghép ba nguồn đó lại là ra một hồ sơ: em này tên gì, học lớp nào, số điện thoại bao nhiêu, thường có mặt ở đâu vào lúc nào, và dùng thiết bị gì.

### Ba cơ chế che bớt đã có trong code

**Cờ `isSensitive`.** Bật tự động ở `createItemRecord`:

```typescript
isSensitive: SENSITIVE_CATEGORIES.includes(category)
```

với `SENSITIVE_CATEGORIES = ['CARD_ID', 'WALLET']`. Người dùng không phải nhớ tick ô nào; hệ thống suy từ loại đồ. `item-card.tsx` đã đọc cờ này và hiện một badge đỏ *"Giấy tờ"* với `title="Giấy tờ tuỳ thân — chi tiết được ẩn bớt"`. `CATEGORY_META.CARD_ID.description` cũng ghi *"Loại này được đánh dấu nhạy cảm, hệ thống ẩn bớt chi tiết ở trang công khai."*

Trang chi tiết `(app)/tin/[id]/page.tsx` đã dùng cờ này thật: `distinguishingMarks` chỉ hiện khi `!item.isSensitive`; với tin nhạy cảm nó bị thay bằng một khối giải thích — *"Đây là giấy tờ tuỳ thân nên dấu hiệu nhận dạng được giữ kín. Chỉ giám thị thấy được, và nó dùng để đối chiếu khi có người tới nhận."* Đúng nguyên tắc: đặc điểm riêng của một cái ví chính là câu trả lời cho câu hỏi xác minh, nên nó không được nằm trên trang công khai.

**`maskPhone`.** `"0912345678"` → `"0912***678"`. Giữ bốn số đầu (đủ để nhận ra nhà mạng và số của mình) và ba số cuối (đủ để chủ nhân xác nhận), che ba số giữa. Chuỗi dưới 7 chữ số trả về `"***"`.

**`maskEmail`.** `"duc.tran@gmail.com"` → `"du***@gmail.com"`. Giữ hai ký tự đầu và toàn bộ domain.

Cả hai được gọi ở `(app)/tin/[id]/page.tsx`, và điều kiện quyết định ai thấy bản đầy đủ nằm ở một dòng đáng đọc:

```typescript
const hasConfirmedMatch = matches.some((m) => m.status === 'CONFIRMED')
const canSeeContact = Boolean(isOwner || isStaff || (user && hasConfirmedMatch))
```

Ba nhóm thấy được số thật: chính người đăng, giám thị trở lên, và người đã đăng nhập khi tin này có một `MatchCandidate` đã được xác nhận. Còn lại chỉ thấy `0912***678`. Đây là cách phân quyền đúng — quyền suy ra từ **quan hệ** giữa người xem và bản ghi, không từ việc người đó có tài khoản hay không.

Cần lưu ý một chỗ nới rộng hơn ý định: `hasConfirmedMatch` đúng khi tin có bất kỳ cặp nào đã `CONFIRMED`, chứ không kiểm người xem có phải một trong hai bên của cặp đó. Nghĩa là sau khi một cặp được xác nhận, mọi người đã đăng nhập đều thấy số điện thoại đầy đủ. Nên siết lại thành "người xem là reporter của tin đối diện trong cặp đã xác nhận".

### Hai nguyên tắc còn lại

**Câu hỏi xác minh không được hỏi thứ đã hiện trên trang.** `buildVerificationQuestions` theo đúng nguyên tắc này: nó chỉ thêm câu *"Món đồ có màu gì?"* khi tin **không** có `colorTag`, và chỉ hỏi hãng khi tin **không** có `brand`. Câu đầu tiên luôn là câu không thể trả lời bằng cách đọc trang: *"Mô tả một đặc điểm riêng của món đồ mà người khác nhìn qua sẽ không thấy (vết xước, hình dán, chữ viết bên trong…)."*

**`contactName` vẫn đang hiện họ tên đầy đủ trên trang công khai.** *"Trần Minh Đức"* cộng *"12A1"* đã đủ để người ngoài lập hồ sơ. Rút gọn thành *"Trần Minh Đ."* vẫn đủ để bạn cùng trường nhận ra.

### Điều gì còn thiếu ở mức chính sách

Không có màn hình xin đồng ý, không có chính sách bảo mật, không có luồng xoá dữ liệu theo yêu cầu — `toggleUserActiveAction` khoá được tài khoản nhưng không xoá được gì. Cũng không có thời hạn giữ dữ liệu: `Item.expiresAt` được đặt 90 ngày nhưng chưa có job nào quét, và `audit_logs` giữ IP vô thời hạn.

Với người dùng là học sinh dưới 18 tuổi ở Việt Nam, ba việc là bắt buộc trước khi chạy thật: một văn bản thông báo cho phụ huynh về việc thu thập dữ liệu gì và giữ bao lâu, một cách để rút lại, và một thời hạn xoá tự động. Đây là yêu cầu của Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, áp dụng cho cả hệ thống nội bộ của trường.

## 11. Danh sách bắt buộc trước khi chạy thật

Nhóm A không được bỏ qua, nhóm B nên làm trong tháng đầu, nhóm C là cải thiện.

### Nhóm A — chặn deploy

| # | Việc | Vì sao chặn |
|---|---|---|
| A1 | Đổi `AUTH_SECRET`, sinh bằng `openssl rand -base64 32` | Giá trị trong `.env.example` là công khai với mọi người đọc repository |
| A2 | Đổi mọi mật khẩu trong seed; không bao giờ chạy `db:seed` trên database thật | `seed.ts` đặt `'lostlink123'` cho cả 24 tài khoản, gồm `admin@lostlink.school` |
| A3 | Viết `middleware.ts` | `PROTECTED_PREFIXES` và callback `authorized` đã sẵn sàng và chưa bao giờ chạy. Với 31 trang đã có, trong đó chín trang `admin/`, việc chặn phụ thuộc hoàn toàn vào từng trang tự gọi `requireStaff()` — một lớp phòng thủ duy nhất, và là lớp dễ quên nhất khi thêm trang |
| A4 | Bật HTTPS và thêm `Strict-Transport-Security` | Session cookie đi qua HTTP thì mọi thứ ở trên vô nghĩa |
| A5 | Siết `canSeeContact`, rút gọn `contactName` | `hasConfirmedMatch` đang mở số điện thoại cho mọi người đã đăng nhập chứ không chỉ hai bên trong cặp; `contactName` vẫn hiện họ tên đầy đủ cho khách vãng lai |
| A6 | Kiểm quyền cho `previewMatchesAction` | Action duy nhất không có bước kiểm quyền nào |
| A7 | Thông báo cho phụ huynh và ban giám hiệu | Nêu rõ thu thập gì, ai xem được, giữ bao lâu, xoá thế nào |

### Nhóm B — trong tháng đầu

| # | Việc | Ghi chú |
|---|---|---|
| B1 | Thêm Content-Security-Policy | Bắt đầu ở `report-only` để không vỡ giao diện, rồi siết dần |
| B2 | Ghi audit cho đăng nhập thất bại | Thêm `auth.failed` vào `AuditAction` |
| B3 | Rate limit cho `handOverAction`, `decideMatchAction`, `submitSurveyAction` | Cái cuối không cần đăng nhập nên là chỗ dễ spam nhất |
| B4 | Xoá `handoverCode` sau khi bàn giao | Đặt `null` trong cùng `$transaction` của `handOver` |
| B5 | Strip EXIF khi upload | Toạ độ GPS là dữ liệu không ai chủ động đồng ý chia sẻ |
| B6 | Cron dọn dữ liệu quá hạn | `Item.expiresAt` và `expireStaleMatches` đã có; thêm bước xoá `audit_logs` cũ hơn một năm |
| B7 | Sao lưu database, **và thử phục hồi một lần** | Một bản sao lưu chưa từng phục hồi thử không phải là một bản sao lưu |
| B8 | Dựng CI và chạy `npm audit` trong đó | Chưa có CI |

### Nhóm C — cải thiện

Luồng đặt lại mật khẩu (`newToken()` và `VerificationToken` đã có, chỉ chưa nối). Kiểm `isActive` ở `getCurrentUser` — đánh đổi một truy vấn mỗi request lấy khả năng khoá tài khoản có hiệu lực ngay. Xác thực hai yếu tố cho `ADMIN`, vì đó là ba đến năm tài khoản có tác động lớn nhất nếu bị chiếm. Chuyển rate limit sang Redis nếu chạy nhiều instance — `RateLimitStore` đã là interface nên không phải sửa chỗ gọi. Và bốn test bảo mật đầu tiên: người lạ không sửa được tin của người khác, không huỷ được claim của người khác, không đọc được thông báo của người khác, và file không phải ảnh bị từ chối.

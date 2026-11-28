# Chương 16 — Bảo mật từ bản thiết kế

> **Sau chương này bạn làm được gì**
> - Viết được threat model cho một hệ thống bạn đang làm: tài sản gì, kẻ tấn công nào, và ưu tiên ra sao
> - Ánh xạ được mười hạng mục OWASP Top 10 vào từng file cụ thể trong một codebase Next.js
> - Đặt đúng chỗ cho mỗi lớp kiểm quyền, và nói được vì sao layout đúng hơn từng page
> - Nhận ra một lỗi IDOR khi đọc code, và sửa nó bằng cách suy quyền từ quan hệ thay vì từ việc biết id
> - Viết một luồng nhận file upload an toàn theo bốn bước, và nói được mỗi bước chặn gì
> - Chạy qua checklist trước khi cho một hệ thống có dữ liệu học sinh chạy thật
>
> **Bạn cần có trước:** Chương 12 (trust boundary), Chương 13 (schema), Chương 14 (Server Action và session). Mở sẵn `app/src/server/` bên cạnh khi đọc.   **Thời gian ước lượng:** 220 phút

Có một câu hỏi rất hay được đặt sai. Câu hỏi sai là: *"Hệ thống này đã an toàn chưa?"* Nó sai vì không có câu trả lời — an toàn là một tính chất tương đối, và một hệ thống chỉ an toàn **trước một kẻ tấn công cụ thể, với một năng lực cụ thể, nhắm vào một thứ cụ thể**.

Câu hỏi đúng là ba câu: bảo vệ **cái gì**, khỏi **ai**, và trả giá bao nhiêu để làm việc đó. Trả lời được ba câu ấy thì mọi quyết định bảo mật còn lại trở thành việc suy ra. Không trả lời được thì bạn sẽ làm hai loại việc vô ích cùng lúc: dựng những lớp phòng thủ tinh vi chống lại thứ không bao giờ tới, và bỏ trống đúng cái cửa mà người ta sẽ đi vào.

Với LostLink, câu trả lời cho câu hỏi thứ hai không phải là một hacker mặc áo trùm đầu. Đó là một bạn lớp 11, ngồi trong giờ Tin, vừa phát hiện ra phím F12 mở được một cửa sổ lạ, và đang tò mò xem có gì trong đó.

Chương này đi qua toàn bộ tầng bảo mật của LostLink theo đúng thứ tự ấy: threat model trước, rồi từng lớp phòng thủ, rồi ba lỗi thật đã tìm ra và sửa, rồi danh sách việc phải làm trước khi cho một hệ thống có dữ liệu của trẻ vị thành niên chạy thật.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Nghĩ tới việc khoá cửa một ngôi nhà. Bạn không lắp cùng một loại khoá cho mọi cánh cửa: cửa chính có khoá tốt, cửa phòng ngủ có chốt, tủ đựng giấy tờ có khoá riêng, còn cửa nhà kho thì có khi chỉ cần một cái then. Bạn quyết định như vậy vì bạn biết mình đang giữ gì ở đâu, và biết ai có khả năng đi vào. Nếu ai đó bảo bạn lắp cửa chống đạn cho nhà kho, bạn sẽ hỏi lại rằng để làm gì — và câu hỏi đó chính là bước đầu tiên của bảo mật. Cái sai phổ biến nhất không phải là khoá kém; nó là khoá rất kỹ một cánh cửa trong khi cửa sổ bên cạnh vẫn mở.

---

## 16.1 Threat model: bảo vệ cái gì, khỏi ai

**Threat model** — mô hình đe doạ — là một tài liệu ngắn trả lời ba câu hỏi ở trên. Nó phải viết trước khi viết lớp bảo mật đầu tiên, vì nó là thứ quyết định lớp nào đáng viết.

**Tài sản hạng nhất: dữ liệu cá nhân của trẻ vị thành niên.** Người dùng của LostLink phần lớn dưới 18 tuổi. Trên mỗi tin có `contactName`, `contactClass`, `contactPhone`, `contactEmail`. Trên mỗi tài khoản có tên thật, lớp, số điện thoại, ảnh đại diện. Mỗi tin còn có `occurredAt` và `locationId` — thời gian và địa điểm.

Điều đáng sợ của tập dữ liệu này không nằm ở từng mảnh mà ở phép ghép. Một cái tên thì vô hại. Một cái tên cộng một tên lớp cộng một mốc thời gian cộng một vị trí thì cho ra một câu: *em này tên gì, học lớp nào, và có mặt ở chỗ nào vào lúc nào*. Với một người lạ có ý xấu, đó là đủ để tiếp cận một đứa trẻ và tỏ ra là người quen.

**Tài sản hạng nhất: quyền quyết định món đồ về tay ai.** Model `Claim` là chỗ có động cơ tấn công rõ ràng nhất trong toàn hệ thống. Một chiếc điện thoại hoặc một cái ví có tiền là thứ đủ đáng để một học sinh thử nói dối. Đây không phải một cuộc tấn công kỹ thuật — nó là gian lận, và lớp phòng thủ chính không phải mã hoá mà là câu hỏi xác minh cộng con người.

**Tài sản hạng hai: nội dung tin nhạy cảm.** Một tin *"Nhặt được thẻ học sinh dây đỏ ở nhà xe"* mà hiện đầy đủ tên và số thẻ thì chính nó trở thành công cụ để người lạ tới nhận thay. Đây là kiểu tài sản mà **việc hiển thị nó chính là lỗ hổng**.

**Tài sản hạng hai: tính toàn vẹn của nhật ký.** `AuditLog` là thứ duy nhất trả lời được câu hỏi "ai đã làm gì" khi có tranh chấp. Comment đầu `services/audit.ts` nêu đúng tình huống thật: *"em nộp cái máy tính rồi mà sao giờ không thấy"*. Thứ trả lời được câu ấy không phải trí nhớ của ai, mà là một dòng log có dấu thời gian.

Bây giờ tới câu hỏi thứ hai, và đây là chỗ threat model của một hệ thống trường học khác hẳn threat model của một ngân hàng:

| Kẻ tấn công | Động cơ | Năng lực | Mức ưu tiên |
|---|---|---|---|
| Học sinh cơ hội | Lấy món đồ không phải của mình | Mở DevTools, sửa URL, gửi lại form | **Cao** |
| Học sinh tò mò | Xem số điện thoại, xem tin của người khác | Như trên | **Cao** |
| Học sinh nghịch ngợm | Spam tin giả, phá bảng vàng | Viết script đơn giản | Trung bình |
| Người ngoài trường | Lấy danh sách học sinh và số điện thoại | Quét endpoint công khai | Trung bình |
| Tài khoản giám thị bị mượn | Duyệt yêu cầu nhận đồ cho bạn mình | Toàn bộ quyền `SUPERVISOR` | Trung bình |
| Bot quét lỗ hổng tự động | Không nhắm vào trường này, chỉ quét dải IP | Công cụ có sẵn | Thấp nhưng chắc chắn xảy ra |
| Kẻ tấn công có chủ đích, có kỹ năng | — | — | Ngoài phạm vi |

Hai điều rút ra từ bảng này, và cả hai định hình toàn bộ phần còn lại của chương.

**Một: phần lớn tấn công đến từ người đã đăng nhập hợp lệ.** Họ không cần vượt qua tường lửa, không cần bẻ mật khẩu, không cần khai thác một lỗ hổng nào. Họ có tài khoản thật, và họ đang cố làm một việc mà họ không có quyền làm. Hệ quả: **kiểm tra quyền theo từng bản ghi quan trọng hơn mọi lớp bảo vệ ở vòng ngoài**.

**Hai: kẻ tấn công biết nạn nhân ngoài đời.** Họ biết bạn cùng lớp mất cái gì, mất ở đâu, hình dáng ra sao. Điều đó phá vỡ một giả định ngầm của nhiều hệ thống xác minh: rằng chỉ chủ sở hữu mới biết chi tiết về món đồ. Hệ quả cụ thể: **câu hỏi xác minh phải hỏi những thứ không hiện trên trang công khai**, và mục 16.10 sẽ cho thấy nguyên tắc ấy được cài vào code như thế nào.

Dòng cuối bảng — kẻ tấn công có chủ đích, có kỹ năng — được ghi là **ngoài phạm vi**, và việc ghi ra chuyện đó quan trọng hơn vẻ ngoài của nó. Một threat model không tuyên bố giới hạn thì trở thành một danh sách vô tận, và một danh sách vô tận thì không ai làm hết được. Nói rõ "chúng tôi không cố chống một người có kỹ năng và có thời gian" là một quyết định trung thực, và nó cho phép dồn công sức vào bảy dòng còn lại.

---

## 16.2 OWASP Top 10, ánh xạ vào từng file

**OWASP Top 10** là danh sách mười nhóm lỗ hổng phổ biến nhất của ứng dụng web, cập nhật vài năm một lần. Giá trị của nó không nằm ở chỗ nó đầy đủ — nó không đầy đủ — mà ở chỗ nó cho bạn một danh sách kiểm có thứ tự để không bỏ sót nhóm nào.

Dưới đây là mười nhóm ấy, ánh xạ vào đúng file trong LostLink.

**A01 — Broken Access Control.** Kiểm quyền hỏng. Đây là hạng mục quan trọng nhất với hệ thống này, vì nó khớp chính xác với mô hình kẻ tấn công vừa dựng. Ba lớp phòng thủ: `src/server/session.ts` với `requireUser` và `requireRole`; kiểm theo bản ghi bằng `canEditItem` và điều kiện `isParticipant` trong `decideMatchAction`; và kiểm nghiệp vụ trong service. Mục 16.3 tới 16.5 nói kỹ về nhóm này, và hai trong ba lỗi ở mục 16.10 thuộc về nó.

**A02 — Cryptographic Failures.** Mật khẩu băm bằng bcrypt cost 12 trong `src/server/auth.ts`. `passwordHash` không nằm trong bất kỳ `select` nào trả về client — kiểm được bằng cách đọc `itemDetailSelect`, `getLeaderboard`, `listClaims`. Mã bàn giao sinh bằng `nanoid`, dùng nguồn ngẫu nhiên mã hoá được chứ không phải `Math.random`.

**A03 — Injection.** SQL injection được Prisma chặn bằng tham số hoá; hai chỗ dùng `$queryRaw` đều dùng tagged template, vốn vẫn tham số hoá, và không chỗ nào dùng `$queryRawUnsafe`. XSS được React chặn bằng cách escape mọi giá trị trong JSX, và không đâu trong dự án dùng `dangerouslySetInnerHTML`. Path traversal được chặn ở `src/server/services/upload.ts` bằng cách không bao giờ dùng tên file người dùng gửi lên.

**A04 — Insecure Design.** Thiết kế sai. Đây là nhóm không sửa được bằng cách vá code, vì lỗi nằm ở quyết định chứ không ở dòng lệnh. Ba quyết định trong LostLink thuộc nhóm này và đều đúng: máy trạng thái claim kiểm bằng bảng `ALLOWED_TRANSITIONS` chứ không bằng chuỗi `if`; duyệt và bàn giao là hai bước tách rời với một mã sáu số ở giữa; và điểm chỉ cộng cho hành vi đã được xác nhận.

**A05 — Security Misconfiguration.** Bốn header trong `next.config.ts` và Content-Security-Policy trong `src/proxy.ts`. Mục 16.6 nói về sự phân chia này.

**A06 — Vulnerable and Outdated Components.** Mọi dependency ghim version chính xác, nên dựng lại được y hệt — nhưng bản vá bảo mật không tự tới. `next-auth` đang ở một bản beta, và chạy production trên bản beta là một rủi ro cần chấp nhận có ý thức chứ không phải một chuyện tình cờ.

**A07 — Identification and Authentication Failures.** Mục 16.7 nói kỹ, kèm một chi tiết đáng học về timing attack.

**A08 — Software and Data Integrity Failures.** `package-lock.json` được commit, không có script nào tải code từ Internet lúc chạy.

**A09 — Security Logging and Monitoring Failures.** `AuditLog` ghi 17 loại hành động kèm `ip` và `userAgent`. Quy tắc `onDelete: SetNull` trên `actorId` — đã nói ở Chương 13 — là thứ giữ cho nhật ký sống lâu hơn tài khoản. Chỗ còn khuyết được ghi thẳng: **đăng nhập thất bại không được ghi lại**, vì `authorize` chỉ `return null` và không có giá trị `auth.failed` trong type `AuditAction`.

**A10 — Server-Side Request Forgery.** Hệ thống chỉ gọi ra ngoài tới hai URL cố định viết trong code: Vercel Blob và Telegram Bot API. Không endpoint nào nhận URL từ người dùng rồi đi fetch.

> **ĐÁNH ĐỔI.** OWASP Top 10 là một danh sách kiểm tốt và một chiến lược tồi. Nó tốt vì nó cho bạn mười ô để đánh dấu, và mười ô ấy đến từ dữ liệu thật về lỗi thật. Nó tồi khi bị dùng làm mục tiêu, vì nó **không biết gì về hệ thống của bạn**: nó xếp injection cao hơn IDOR trong nhiều bối cảnh, trong khi với LostLink thì ngược lại hoàn toàn — Prisma đã chặn injection gần như hoàn toàn, còn IDOR mới là chỗ hai trong ba lỗi thật đã xảy ra. Cách dùng đúng: **threat model quyết định thứ tự ưu tiên, OWASP dùng để kiểm xem có bỏ sót nhóm nào không**. Đảo hai vai trò ấy thì bạn sẽ dành một tuần cho SSRF ở một hệ thống không gọi ra ngoài, và bỏ qua chỗ mà người thật sẽ đi vào.

---

## 16.3 RBAC: bốn role trên một trục thẳng

**RBAC (Role-Based Access Control)** — kiểm soát truy cập theo vai trò — là mô hình phân quyền đơn giản nhất còn dùng được: mỗi người có một vai trò, mỗi vai trò có một tập quyền.

LostLink có bốn vai trò, và điều quan trọng là chúng nằm trên **một trục thẳng**:

```ts
// src/config/taxonomy.ts
/** Thứ hạng quyền. Số lớn hơn bao hàm mọi quyền của số nhỏ hơn. */
export const ROLE_RANK: Record<Role, number> = {
  STUDENT: 0,
  TEACHER: 1,
  SUPERVISOR: 2,
  ADMIN: 3,
}
```

Câu comment — *số lớn hơn bao hàm mọi quyền của số nhỏ hơn* — là một quyết định thiết kế, không phải một sự thật hiển nhiên. Nó có nghĩa: mọi việc học sinh làm được thì giám thị cũng làm được. Mô hình này gọn và dễ suy luận, nhưng nó không diễn tả được những hệ thống mà hai vai trò có quyền chồng chéo mà không bao nhau — ví dụ một kế toán và một kỹ thuật viên. Khi hệ thống của bạn có hình dạng ấy, một trục thẳng là mô hình sai và bạn cần một tập quyền rời rạc.

Kiểm quyền dựa trên trục ấy nằm ở một cặp hàm, và cặp này đáng nhìn kỹ:

```ts
// src/server/session.ts
/** Bắt buộc có role từ `minimum` trở lên theo thang ROLE_RANK. */
export async function requireRole(minimum: Role): Promise<SessionUser> {
  const user = await requireUser()
  if (ROLE_RANK[user.role] < ROLE_RANK[minimum]) {
    throw new AuthError('Tài khoản của bạn không có quyền làm việc này.', 'FORBIDDEN')
  }
  return user
}

/** Đường tắt hay dùng: giám thị trở lên. */
export function requireStaff() {
  return requireRole('SUPERVISOR')
}

/** Kiểm tra quyền mà không ném lỗi — dùng để ẩn/hiện nút trên giao diện. */
export function hasRole(user: { role: Role } | null | undefined, minimum: Role): boolean {
  if (!user) return false
  return ROLE_RANK[user.role] >= ROLE_RANK[minimum]
}
```

`requireRole` và `hasRole` làm **cùng một phép so sánh** nhưng phản ứng khác nhau: một cái ném lỗi, một cái trả `boolean`. Đây là một cặp có chủ đích, và ranh giới giữa chúng là ranh giới quan trọng nhất trong toàn bộ phân quyền:

> **`hasRole` dùng cho giao diện. `requireRole` dùng cho hành động. Giao diện không bao giờ là lớp bảo mật.**

Ẩn một cái nút bằng `hasRole` làm giao diện gọn hơn — người không có quyền không thấy nút mình không bấm được. Nhưng ẩn nút **không chặn được gì cả**: nút không tồn tại trong HTML vẫn không ngăn ai đó gọi thẳng Server Action bằng một POST. Lớp chặn thật là `requireRole` ở đầu action, và nó phải có mặt kể cả khi nút đã được ẩn.

Ma trận quyền đầy đủ:

| Hành động | Khách | `STUDENT` | `TEACHER` | `SUPERVISOR` | `ADMIN` |
|---|:---:|:---:|:---:|:---:|:---:|
| Xem danh sách tin, chi tiết, bản đồ, thống kê, bảng vàng | ✓ | ✓ | ✓ | ✓ | ✓ |
| Gửi phiếu khảo sát | ✓ | ✓ | ✓ | ✓ | ✓ |
| Đăng tin mất / nhặt được | ✓ | ✓ | ✓ | ✓ | ✓ |
| Sửa tin của chính mình | — | ✓ | ✓ | ✓ | ✓ |
| Sửa tin của người khác | — | — | — | ✓ | ✓ |
| Gửi yêu cầu nhận đồ | — | ✓ | ✓ | ✓ | ✓ |
| Huỷ yêu cầu của chính mình | — | ✓ | ✓ | ✓ | ✓ |
| Xác nhận hoặc bác bỏ gợi ý của tin mình đăng | — | ✓ | ✓ | ✓ | ✓ |
| Xác nhận hoặc bác bỏ gợi ý của tin người khác | — | — | — | ✓ | ✓ |
| Nối tài khoản Telegram | — | ✓ | ✓ | ✓ | ✓ |
| Duyệt hoặc từ chối yêu cầu nhận đồ | — | — | — | ✓ | ✓ |
| Nhập mã bàn giao | — | — | — | ✓ | ✓ |
| Đổi trạng thái tin, xoá tin | — | — | — | ✓ | ✓ |
| Thêm hoặc sửa vị trí, sinh mã QR | — | — | — | ✓ | ✓ |
| Quét lại toàn bộ ghép nối | — | — | — | ✓ | ✓ |
| Xuất CSV | — | — | — | ✓ | ✓ |
| Đổi role người khác | — | — | — | — | ✓ |
| Khoá hoặc mở khoá tài khoản | — | — | — | — | ✓ |

Ba nhận xét về ma trận này, và cả ba nói lên điều gì đó về thiết kế.

**`TEACHER` hiện không có quyền gì hơn `STUDENT`.** Bậc 1 tồn tại trong thang nhưng không action nào yêu cầu đúng bậc đó. Đây là một chỗ dành sẵn cho phân quyền theo lớp về sau. Nói ra chuyện này quan trọng, vì một người đọc ma trận mà không biết sẽ tưởng có một quyền nào đó bị bỏ sót.

**Đăng tin không cần đăng nhập.** Đây là quyết định sản phẩm, và nó được ghi rõ trong code:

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

Khối comment này đáng đọc như một mẫu về cách ghi lại một quyết định. Nó nói **không phải sơ suất**, nói **lý do**, và nói **cái giá**. Trong danh sách mười lỗi thật của dự án có một mục ghi rằng `/bao-mat` từng bị đặt nhầm vào danh sách cần đăng nhập, trái với quyết định sản phẩm đã ghi — và khối comment này chính là thứ khiến sai lệch ấy phát hiện được.

**`ADMIN` không tự đổi được quyền hoặc khoá được tài khoản của chính mình.** Đây không phải chống leo thang quyền — một admin đã có quyền cao nhất rồi. Nó là **chống tự khoá**: một người bấm nhầm và mất luôn đường vào hệ thống, và không còn ai để nhờ mở lại.

---

## 16.4 Vì sao kiểm quyền ở layout chứ không ở từng page

Khu quản trị của LostLink có chín trang. Câu hỏi thiết kế: đặt lệnh kiểm quyền ở đâu?

Cách trực giác là đặt ở đầu mỗi trang. Mỗi `page.tsx` gọi `requireStaff()` ở dòng đầu tiên. Chín trang, chín lệnh gọi, rõ ràng và tường minh.

Cách LostLink làm khác, và lý do được viết ngay đầu file:

```tsx
// src/app/admin/layout.tsx
/**
 * src/app/admin/layout.tsx — khung của khu quản trị.
 *
 * Kiểm tra quyền ở **layout**, không ở từng trang. Một trang mới thêm vào
 * `/admin/` sau này sẽ tự động được bảo vệ, không phụ thuộc vào việc người
 * viết trang đó có nhớ kiểm tra hay không.
 *
 * Đây là lý do `middleware`/`proxy` một mình không đủ: middleware chặn được
 * đường dẫn, nhưng layout mới là nơi đọc được role thật từ database.
 */
```

Câu quyết định là câu thứ hai: *không phụ thuộc vào việc người viết trang đó có nhớ kiểm tra hay không*.

Đây là một nguyên tắc rộng hơn bảo mật, và nó xuất hiện lại ở khắp nơi trong cuốn sách này: **một biện pháp bảo vệ phụ thuộc vào trí nhớ của con người sẽ thất bại**. Không phải hôm nay, không phải trang thứ mười. Nhưng ở trang thứ mười bốn, được thêm vào lúc mười một giờ đêm trước hạn nộp, bởi một người mới vào nhóm chưa đọc hết tài liệu — ở đó nó sẽ thất bại.

So sánh hai cách bằng câu hỏi *"chuyện gì xảy ra khi ai đó quên?"*. Với chín lệnh gọi ở chín trang: người thêm trang thứ mười quên gọi `requireStaff()`, và trang ấy mở cho mọi người. Với một lệnh gọi ở layout: người thêm trang thứ mười không phải nhớ gì cả, và trang ấy vẫn được bảo vệ. Trong Next.js App Router, mọi trang dưới `/admin/` đều render **bên trong** layout ấy, nên layout chạy trước.

Code kiểm quyền chỉ có bốn dòng:

```tsx
// src/app/admin/layout.tsx
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) redirect('/dang-nhap?callbackUrl=/admin')
  if (!hasRole(user, 'SUPERVISOR')) {
    redirect('/?loi=khong-du-quyen')
  }
```

Hai điều kiện, hai đích chuyển hướng khác nhau, và sự khác nhau ấy có nghĩa. Chưa đăng nhập thì đưa tới trang đăng nhập kèm `callbackUrl` để quay lại đúng chỗ sau khi đăng nhập. Đã đăng nhập mà không đủ quyền thì đưa về trang chủ — vì đưa họ tới trang đăng nhập là vô nghĩa, họ đã đăng nhập rồi, và làm vậy chỉ khiến người dùng bối rối.

Layout này cũng khai một dòng metadata đáng chú ý:

```tsx
// src/app/admin/layout.tsx
export const metadata: Metadata = {
  title: { default: 'Quản trị', template: '%s · Quản trị LostLink' },
  robots: { index: false, follow: false },
}
```

`robots: { index: false, follow: false }` nói với công cụ tìm kiếm đừng lập chỉ mục khu này. Đây **không phải** một biện pháp bảo mật — một bot xấu bỏ qua nó hoàn toàn — nhưng nó chặn một kịch bản có thật và khó chịu: nội dung quản trị bị Google lập chỉ mục và xuất hiện trong kết quả tìm kiếm công khai.

Cần nói rõ một điều để không hiểu nhầm: kiểm ở layout là lớp bảo vệ cho **trang**, không phải cho **hành động**. Một Server Action gọi từ khu quản trị vẫn phải tự kiểm quyền của nó, vì action là một endpoint riêng và không đi qua layout. Đây là lý do quy ước ở Chương 14 bắt mọi action mở đầu bằng một hàm kiểm quyền, kể cả khi nó chỉ được gọi từ một trang đã được bảo vệ.

---

## 16.5 Vì sao `proxy.ts` không kiểm role

Next.js có một chỗ chạy trước mọi request, và với Next.js 16 thì nó tên là `proxy.ts` — tên cũ là `middleware.ts`. Đây trông như chỗ hoàn hảo để đặt mọi lệnh kiểm quyền: một file, chặn được tất cả.

LostLink cố ý **không** làm vậy, và lý do được viết ở hai file:

```ts
// src/proxy.ts
/**
 * File này làm hai việc, và cố ý **chỉ** hai việc:
 *
 *   1. Chặn người chưa đăng nhập ở những đường dẫn cần đăng nhập, rồi chuyển
 *      họ sang trang đăng nhập kèm `callbackUrl` để quay lại đúng chỗ.
 *   2. Gắn vài security header mà `next.config.ts` không đặt được vì chúng phụ
 *      thuộc từng request.
 *
 * Việc **không** làm ở đây: kiểm tra role. Proxy chạy ở Edge Runtime, nơi
 * không có Prisma và không đọc được database. Nó chỉ thấy JWT, mà JWT thì có
 * thể cũ hơn dữ liệu thật vài chục phút. Kiểm tra role được làm lại ở
 * `src/app/admin/layout.tsx` và ở từng Server Action — nơi đọc được sự thật.
 */
```

Và lần nữa, ở file cấu hình:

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

Cụm "cảm giác an toàn giả" là chỗ đáng dừng lại lâu nhất trong chương này.

Hãy dựng lại kịch bản. Một tài khoản `SUPERVISOR` bị lạm dụng, và admin hạ nó xuống `STUDENT`. Trong database, role đã đổi ngay lập tức. Nhưng JWT trong trình duyệt của người đó vẫn ghi `SUPERVISOR`, và nó ghi như vậy cho tới khi hết hạn hoặc người đó đăng nhập lại — có thể là ba mươi ngày nữa.

Nếu `proxy.ts` kiểm role bằng JWT, nó sẽ cho người đó vào `/admin`. Và nếu bạn tin rằng proxy đã kiểm rồi nên bỏ lệnh kiểm ở layout, thì người đó vào được thật.

Bây giờ so với cách hiện tại. Proxy chỉ kiểm "đã đăng nhập chưa" — một câu hỏi mà JWT **trả lời đúng được**, vì token chỉ tồn tại khi người đó đã đăng nhập. Rồi layout đọc database và kiểm role bằng sự thật hiện tại, thấy `STUDENT`, và chuyển hướng.

Nguyên tắc rút ra, và nó áp dụng xa hơn Next.js: **đặt mỗi lệnh kiểm ở chỗ đọc được dữ liệu mà nó cần**. Một lệnh kiểm chạy trên dữ liệu cũ không phải là một lệnh kiểm yếu — nó tệ hơn thế, vì nó tạo ra niềm tin rằng việc đã được kiểm, và niềm tin ấy khiến người ta bỏ lớp kiểm thật.

Hai việc proxy thật sự làm:

```ts
// src/proxy.ts
  if (needsAuth && !isLoggedIn) {
    const signInUrl = new URL('/dang-nhap', nextUrl.origin)
    signInUrl.searchParams.set('callbackUrl', `${path}${nextUrl.search}`)
    return NextResponse.redirect(signInUrl)
  }

  const response = NextResponse.next()

  // Header không đặt được ở next.config vì nó tham chiếu tới origin của request.
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      // Next.js cần 'unsafe-inline' cho script khởi tạo, và 'unsafe-eval' ở
      // chế độ dev cho hot reload. Ở production chỉ còn 'unsafe-inline'.
      process.env.NODE_ENV === 'development'
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
        : "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://api.telegram.org",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  )
```

**Content-Security-Policy** là lớp phòng thủ cuối cùng chống XSS: nó nói với trình duyệt được phép tải script, style, ảnh từ đâu. Nếu mọi lớp chống XSS phía trên thất bại và một đoạn script lạ lọt vào trang, CSP là thứ chặn nó chạy.

Ba dòng đáng đọc kỹ. `connect-src 'self' https://api.telegram.org` liệt kê **đúng một** domain ngoài mà trang được phép gọi tới. Nghĩa là nếu một script lạ lọt vào và cố gửi dữ liệu về máy chủ của kẻ tấn công, trình duyệt chặn. `frame-ancestors 'none'` cấm mọi trang khác nhúng LostLink vào iframe — đây là lớp chống clickjacking, và nó mạnh hơn header `X-Frame-Options` cũ. `form-action 'self'` cấm mọi form trên trang gửi dữ liệu đi đâu khác ngoài chính site này.

Dòng `'unsafe-inline'` ở `script-src` là một điểm yếu thật, và nó được ghi ra kèm lý do thay vì giấu đi: Next.js cần script khởi tạo nhúng thẳng trong HTML. Cách chữa triệt để là dùng nonce cho từng request, và đó là việc chưa làm.

Cuối file có một dòng cấu hình dễ bỏ qua nhưng ảnh hưởng tới hiệu năng:

```ts
// src/proxy.ts
/**
 * `matcher` quyết định request nào đi qua proxy. Loại trừ file tĩnh và ảnh để
 * không tốn một lần chạy hàm cho mỗi file CSS.
 */
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|uploads|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
```

> **TỪ HỆ THỐNG THẬT.** Sự phân chia giữa `next.config.ts` và `proxy.ts` cho các security header có một quy tắc rõ: **header giống nhau ở mọi request nằm ở `next.config.ts`, header phụ thuộc từng request nằm ở `proxy.ts`**. Bốn header trong `next.config.ts` — `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` — là hằng số. CSP thì không, vì nó khác nhau giữa chế độ dev và production. Đặt CSP vào `next.config.ts` nghĩa là phải chọn một trong hai, và chọn bản dev thì production yếu hơn cần thiết, chọn bản production thì hot reload không chạy ở máy bạn.

---

## 16.6 Mật khẩu: bcrypt cost 12, và một phép so sánh với người không tồn tại

```ts
// src/server/auth.ts
/** Băm mật khẩu. Cost 12 là mức cân bằng giữa an toàn và tốc độ đăng nhập. */
export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12)
}
```

Một dòng, và ba thứ đáng hiểu trong đó.

**Vì sao băm chứ không mã hoá.** Mã hoá là phép biến đổi hai chiều — có khoá thì giải ra được. Băm là một chiều: từ mật khẩu ra hash thì được, từ hash ra mật khẩu thì không. Đây là điều bạn muốn, vì hệ thống **không bao giờ cần biết mật khẩu của ai**. Khi Đức đăng nhập, hệ thống băm chuỗi Đức vừa gõ rồi so với hash đã lưu. Nếu database bị lộ, kẻ lấy được nó có một đống hash chứ không có một đống mật khẩu.

**Vì sao bcrypt chứ không phải một hàm băm thường.** Các hàm băm như SHA-256 được thiết kế để **nhanh** — càng nhanh càng tốt, vì chúng dùng để kiểm tra tính toàn vẹn của file. Nhanh là đúng cho việc đó và sai hoàn toàn cho mật khẩu: một card đồ hoạ phổ thông tính được hàng tỷ hash SHA-256 mỗi giây, nên thử hết mọi mật khẩu tám ký tự chỉ mất vài giờ. bcrypt được thiết kế để **chậm có kiểm soát**.

**Cost 12 nghĩa là gì.** Đó là số mũ: 2¹² tức 4096 vòng lặp bên trong. Mỗi lần tăng cost lên 1 thì thời gian băm gấp đôi. Trên phần cứng phổ thông, cost 12 mất khoảng 200 tới 400 mili giây. Con số ấy đủ chậm để việc dò hàng triệu mật khẩu trở thành vô nghĩa, và đủ nhanh để người đăng nhập không thấy khó chịu. Đây là ý nghĩa thật của cụm "mức cân bằng" trong comment.

bcrypt còn tự sinh **salt** — một chuỗi ngẫu nhiên trộn vào trước khi băm — và nhúng nó vào chính chuỗi kết quả. Nhờ vậy hai người dùng cùng mật khẩu `123456789` có hai hash khác nhau, và một bảng tra sẵn không dùng được.

Bây giờ tới phần tinh tế nhất, và cũng là ví dụ đẹp nhất về một lớp phòng thủ mà không ai nhìn thấy:

```ts
// src/server/auth.ts
        // So sánh hash kể cả khi không tìm thấy user, để thời gian phản hồi
        // không tiết lộ email nào có trong hệ thống.
        const hash =
          user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin'
        const ok = await bcrypt.compare(parsed.data.password, hash)

        if (!user || !user.passwordHash || !user.isActive || !ok) return null
```

Cách viết trực giác sẽ là: tìm user, nếu không có thì `return null` ngay, còn có thì mới so mật khẩu. Ngắn hơn, rõ hơn, và **rò rỉ thông tin**.

Đây là một **timing attack** — tấn công dựa vào thời gian phản hồi. Hãy đo. Với email không tồn tại, cách trực giác trả về sau khoảng thời gian của một truy vấn database — vài mili giây. Với email tồn tại, nó phải chạy `bcrypt.compare` ở cost 12 trước — thêm khoảng 300 mili giây.

Chênh lệch ấy đo được. Một script gửi thử một nghìn email và ghi lại thời gian phản hồi của từng cái sẽ tách được hai nhóm rõ ràng: nhóm trả lời nhanh là email không có trong hệ thống, nhóm trả lời chậm là email có. Kẻ tấn công không cần đoán được mật khẩu nào — họ vừa lấy được **danh sách email của trường**, mà với một trường học thì email thường có dạng đoán được từ tên và mã học sinh.

Cách chữa đúng là làm cho hai nhánh mất thời gian như nhau. Khi không tìm thấy user, code vẫn gọi `bcrypt.compare` với một chuỗi hash giả — chuỗi ấy đúng định dạng bcrypt và bắt đầu bằng `$2a$12$`, nên thư viện vẫn chạy đủ 4096 vòng rồi mới trả về `false`. Hai nhánh, cùng chi phí, không đo được gì.

Lớp thứ hai chống cùng loại rò rỉ nằm ở tầng action: `signInAction` chỉ trả đúng một câu — *"Email hoặc mật khẩu không đúng."* — dù sai email hay sai mật khẩu. Nói rõ sai cái nào là tiện cho người dùng và là một công cụ dò danh sách cho người lạ.

Một chi tiết cuối về mật khẩu, và nó ngược với trực giác thông thường. Quy tắc mật khẩu của LostLink là 8 tới 72 ký tự, ít nhất một chữ thường và một chữ số. **Không** bắt chữ hoa, **không** bắt ký tự đặc biệt. Đây là lựa chọn có ý thức: quy tắc càng phức tạp thì học sinh càng có xu hướng viết mật khẩu ra giấy dán lên bàn hoặc dùng đúng một mật khẩu cho mọi thứ. Một mật khẩu dài mà nhớ được an toàn hơn một mật khẩu ngắn đầy ký tự lạ mà phải ghi ra.

Giới hạn 72 ký tự không phải tuỳ chọn — nó là giới hạn của chính bcrypt, vốn chỉ đọc 72 byte đầu. Không đặt giới hạn thì hai mật khẩu khác nhau từ ký tự thứ 73 sẽ băm ra cùng một kết quả, và người dùng không hề biết.

> **CHẾ ĐỘ HỎNG.** Có một cách làm hỏng phép chống timing attack ở trên mà rất khó phát hiện: thêm một `return` sớm vào giữa. Ví dụ ai đó sửa thành `if (!user) return null` đặt **trước** dòng `bcrypt.compare` để "cho gọn" — code vẫn chạy đúng, mọi test vẫn xanh, và lỗ hổng quay lại y nguyên. Triệu chứng: không có triệu chứng nào. Không lỗi, không cảnh báo, không thay đổi hành vi mà người dùng thấy được. Cách phòng duy nhất đáng tin là **một dòng comment ngay trên chỗ dễ sửa nhầm**, giải thích vì sao thứ tự các dòng ở đây không tuỳ tiện — và đó chính xác là điều dòng comment trong `auth.ts` đang làm. Khi viết một đoạn code mà tính đúng đắn của nó nằm ở **thứ tự** chứ ở nội dung, hãy viết lý do ngay cạnh nó.

---

## 16.7 Session JWT: ba cái được, ba cái mất

```ts
// src/server/auth.ts
/**
 * Session lưu ở JWT chứ không ở database. Lý do bắt buộc: provider Credentials
 * của Auth.js chỉ hoạt động với `strategy: 'jwt'`. Đổi lại, mỗi lần đổi role
 * cho một người, phải gọi `updateSession()` ở client hoặc chờ token hết hạn.
 */
```

Có hai cách lưu session. **Session ở database**: server sinh một chuỗi ngẫu nhiên, lưu vào một table, gửi chuỗi ấy về trình duyệt dưới dạng cookie. Mỗi request, server tra table để biết chuỗi ấy thuộc về ai. **Session ở JWT (JSON Web Token)**: server gói thông tin người dùng vào một chuỗi rồi **ký** nó bằng một khoá bí mật, và gửi cả gói về trình duyệt. Mỗi request, server chỉ cần kiểm chữ ký để biết gói ấy chưa bị sửa.

Khác biệt cốt lõi: với JWT, **server không lưu gì cả**. Thông tin nằm trong tay người dùng, và thứ chặn họ sửa nó là chữ ký.

Trong LostLink, lựa chọn này là **ràng buộc kỹ thuật chứ không phải sở thích** — comment nói rõ. Provider Credentials của Auth.js chỉ hoạt động với `strategy: 'jwt'`, nên muốn giữ cách đăng nhập bằng email và mật khẩu thì phải dùng JWT.

Ba cái được. Không phải tra database ở mỗi request để biết người dùng là ai — với một hệ thống mà mọi Server Component đều gọi `getCurrentUser()`, đó là một truy vấn được tiết kiệm ở mỗi trang. Session sống sót qua deploy. Và nó chạy được ở Edge Runtime, thứ cần thiết cho `proxy.ts`.

Ba cái mất, và cả ba đều cần biết rõ vì chúng là những chuyện sẽ xảy ra thật.

**Đổi role không có hiệu lực ngay.** Token mang `role`, `classId`, `points`, và được ký lúc đăng nhập. Admin nâng một học sinh lên `SUPERVISOR` thì token của em đó vẫn ghi `STUDENT` cho tới khi hết hạn hoặc đăng nhập lại. Callback `jwt` có một nhánh xử lý việc này:

```ts
// src/server/auth.config.ts
      // Khi client gọi `updateSession()` sau lúc hoàn tất onboarding.
      if (trigger === 'update' && session) {
        const patch = session as { role?: string; classId?: string | null; name?: string }
        if (patch.role) token.role = patch.role
        if (patch.classId !== undefined) token.classId = patch.classId
        if (patch.name) token.name = patch.name
      }
```

Nhưng nhánh này chỉ chạy khi **chính client** gọi `updateSession()`. Nó giúp được cho luồng onboarding — người dùng vừa điền xong lớp và muốn thấy thay đổi ngay. Nó không giúp gì cho việc admin đổi quyền của người khác, vì admin không chạm được vào trình duyệt của người đó.

**Khoá tài khoản không đá người đang đăng nhập ra ngoài.** `toggleUserActiveAction` đặt `isActive: false`. Người đó không đăng nhập lại được — `authorize` kiểm `!user.isActive`. Nhưng token hiện tại vẫn được chấp nhận, vì `getCurrentUser()` chỉ đọc token chứ không tra database. Với một hệ thống trường học, cửa sổ này chấp nhận được. Nếu cần chặt hơn thì phải thêm một bước tra `isActive` trong `session.ts` — và đánh đổi lại chính là cái lợi lớn nhất của JWT.

**Token không thu hồi được.** Không có danh sách đen. Một token bị lộ dùng được tới ba mươi ngày. Cách duy nhất để vô hiệu hoá toàn bộ token đang lưu hành là đổi `AUTH_SECRET`, và điều đó đăng xuất tất cả mọi người cùng lúc.

Có một cơ chế trong `auth.ts` đáng chỉ ra vì nó chống một loại lỗi rất phổ biến:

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
```

Google xác nhận được một chuyện, và chỉ một chuyện: người đang ngồi trước máy sở hữu địa chỉ email này. Google **không** biết người đó là học sinh hay giám thị, và không có lý do gì để biết. Nên sau khi Google xác nhận danh tính, hệ thống quay lại đọc database để lấy role thật.

Nguyên tắc chung, và nó là một trong những câu đáng nhớ nhất của chương: **danh tính có thể nhập từ bên ngoài, quyền thì không bao giờ**.

---

## 16.8 Upload: bốn bước, theo đúng thứ tự

```ts
// src/server/services/upload.ts
/**
 * src/server/services/upload.ts — nhận ảnh người dùng gửi lên.
 *
 * Upload file là nơi tập trung nhiều vulnerability nhất trong một web app.
 * Bốn việc bắt buộc, làm theo đúng thứ tự này:
 *
 *   1. kiểm tra kích thước  — chặn người ta bơm 2 GB vào ổ đĩa
 *   2. kiểm tra **nội dung thật** của file, không tin phần mở rộng và cũng
 *      không tin `Content-Type` do trình duyệt khai
 *   3. tự đặt tên file mới — không bao giờ dùng tên người dùng gửi lên,
 *      vì "../../.env" là một cái tên hợp lệ với hệ điều hành
 *   4. **giải mã lại và ghi lại ảnh** bằng `sharp`. Bước này vừa lấy được
 *      kích thước thật, vừa loại bỏ mọi thứ lẫn trong file mà không phải pixel:
 *      metadata EXIF (chứa toạ độ GPS chỗ chụp), và cả payload giấu trong phần
 *      đuôi của một file JPEG hợp lệ.
 */
```

Bốn bước, và **thứ tự là một phần của thiết kế**.

**Bước một: kiểm kích thước, trước khi đọc nội dung.** Chi tiết "trước khi đọc" là chi tiết quan trọng. Đọc file vào bộ nhớ rồi mới kiểm kích thước nghĩa là bạn đã cho phép nạp 2 GB vào RAM của server — và một người gửi mười file như vậy cùng lúc đã đủ làm server hết bộ nhớ mà không cần biết gì về lập trình.

**Bước hai: kiểm nội dung thật, không tin lời khai.** Trình duyệt gửi kèm một `Content-Type`, và tên file có phần mở rộng. Cả hai đều do phía client quyết định, nên cả hai đều là lời khai của kẻ đang được kiểm tra. Thứ đáng tin duy nhất là vài byte đầu của chính file:

```ts
// src/server/services/upload.ts
/**
 * Chữ ký nhận dạng định dạng ảnh (magic number) — vài byte đầu tiên của file.
 * Đây là thứ duy nhất đáng tin để biết một file thật sự là ảnh gì.
 */
const SIGNATURES: Array<{ ext: string; mime: string; test: (bytes: Uint8Array) => boolean }> = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    mime: 'image/png',
    test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    test: (b) =>
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
```

**Magic number** là vài byte cố định ở đầu mỗi định dạng file. File JPEG luôn bắt đầu bằng `FF D8 FF`. File PNG bắt đầu bằng `89 50 4E 47`, mà ba byte sau đọc ra là ký tự `PNG`.

WebP là chỗ dễ làm sai nhất, và code ở đây làm đúng. WebP dùng container RIFF, nên bốn byte đầu là `52 49 46 46` — đọc ra là `RIFF`. Nhưng **mọi file RIFF đều bắt đầu như vậy**, kể cả file AVI và file WAV. Chỉ kiểm bốn byte đầu là nhận nhầm mọi định dạng RIFF khác. Code kiểm thêm bốn byte ở vị trí 8 tới 11 — `57 45 42 50`, đọc ra là `WEBP`.

**Bước ba: tự đặt tên file.** Comment nêu lý do bằng một ví dụ cụ thể và đủ để nhớ mãi: *"`../../.env` là một cái tên hợp lệ với hệ điều hành"*. Nếu bạn ghép tên người dùng gửi lên vào một đường dẫn, họ gửi được một cái tên đưa file ra khỏi thư mục upload và ghi đè lên thứ khác. Đây là **path traversal**.

```ts
// src/server/services/upload.ts
  const filename = `${new Date().toISOString().slice(0, 7)}-${randomUUID()}.webp`
```

Tiền tố năm-tháng giúp con người duyệt thư mục dễ hơn. Phần còn lại là UUID ngẫu nhiên. Không một ký tự nào đến từ người dùng.

**Bước bốn: giải mã lại bằng `sharp`.** Đây là bước làm nhiều nhất và ít được hiểu nhất.

```ts
// src/server/services/upload.ts
  try {
    // `rotate()` không tham số nghĩa là: xoay theo thẻ EXIF Orientation rồi bỏ
    // thẻ đó đi. Không có nó, ảnh chụp dọc bằng iPhone sẽ nằm ngang.
    const pipeline = sharp(raw).rotate().resize({
      width: MAX_EDGE,
      height: MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })

    const output = await pipeline.webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
```

Điều `sharp` làm ở đây không phải là "xử lý ảnh cho nhẹ" — dù nó cũng làm việc đó. Nó **đọc file cũ ra thành các điểm ảnh, rồi ghi một file hoàn toàn mới từ những điểm ảnh ấy**. File ra không phải file vào đã được sửa; nó là một file khác.

Hệ quả là mọi thứ trong file cũ mà không phải điểm ảnh đều biến mất. Hai thứ trong số đó đáng nói riêng.

**EXIF.** Ảnh chụp bằng điện thoại mang theo một khối metadata gọi là EXIF, và nó chứa nhiều hơn bạn nghĩ: loại máy, thời điểm chụp, và — nếu người dùng bật định vị — **toạ độ GPS chính xác tới vài mét của chỗ chụp**. Một học sinh chụp món đồ nhặt được ngay tại lớp mình rồi đăng lên đã vô tình chia sẻ toạ độ lớp mình. Một học sinh chụp món đồ ở nhà thì chia sẻ toạ độ nhà mình. Đây là dữ liệu **không ai chủ động đồng ý cho đi**, và với người dùng là trẻ vị thành niên thì nó nghiêm trọng hơn nhiều so với một chi tiết kỹ thuật.

**Payload giấu trong file ảnh hợp lệ.** Một file JPEG có cấu trúc cho phép thêm dữ liệu tuỳ ý vào phần đuôi mà vẫn giữ nguyên tính hợp lệ. Trình xem ảnh bỏ qua phần thừa ấy; một hệ thống khác đọc cùng file có thể không bỏ qua. Giải mã lại rồi ghi mới thì phần thừa không có đường đi tiếp.

Chú ý cả khối `catch`:

```ts
// src/server/services/upload.ts
  } catch {
    // File qua được bước kiểm magic number nhưng sharp không giải mã nổi —
    // gần như chắc chắn là file hỏng hoặc file cố tình dựng sai cấu trúc.
    throw new UploadError('Không đọc được ảnh này. Thử chụp lại hoặc chọn ảnh khác.')
  }
```

Một file có ba byte đầu đúng chuẩn JPEG nhưng phần còn lại là rác sẽ qua được bước hai và chết ở bước bốn. Đây là **defense in depth** — phòng thủ theo chiều sâu: hai lớp kiểm độc lập, và thứ lọt qua lớp này bị lớp kia chặn. Thông báo lỗi trả về nói bằng tiếng Việt và gợi ý việc cần làm, chứ không phơi ra lỗi kỹ thuật của `sharp`.

---

## 16.9 Ba lỗi bảo mật thật

Ba lỗi dưới đây đã có mặt trong LostLink, đã được tìm ra, và đã được sửa. Chúng đáng kể lại từng cái như một câu chuyện — triệu chứng, vì sao lọt qua, và cách sửa — vì mỗi cái đại diện cho một cách mà lỗi bảo mật sinh ra.

### Lỗi thứ nhất: IDOR ở `canSeeContact`

**IDOR (Insecure Direct Object Reference)** là lỗi để người dùng truy cập một bản ghi không thuộc về mình, thường bằng cách đổi một id trong request. Nó là loại lỗi khớp chính xác nhất với threat model ở mục 16.1, vì nó không đòi kỹ năng gì ngoài sự tò mò.

**Bối cảnh.** Trang chi tiết một tin phải quyết định ai được xem số điện thoại đầy đủ. Quyết định ấy có ba nhóm được phép: chính người đăng, giám thị trở lên, và người ở phía bên kia của một cặp ghép nối đã được xác nhận. Nhóm thứ ba tồn tại vì lý do nghiệp vụ rõ ràng — khi hai bên đã xác nhận là cùng một món đồ, họ cần liên lạc với nhau.

**Bản đầu tiên** viết như sau:

```ts
// bản cũ của src/app/(app)/tin/[id]/page.tsx — đã bị thay, không còn trong repo
const hasConfirmedMatch = matches.some((m) => m.status === 'CONFIRMED')
const canSeeContact = Boolean(isOwner || isStaff || (user && hasConfirmedMatch))
```

Đọc lướt thì đúng. Đọc kỹ thì `hasConfirmedMatch` trả lời câu hỏi *"tin này có cặp nào đã được xác nhận không"* — một câu hỏi về **tin**, không phải về **người đang xem**.

**Triệu chứng.** Không có triệu chứng nào. Trang hiển thị bình thường, không có lỗi, không có cảnh báo, và với người đăng tin thì mọi thứ hoạt động đúng như mong đợi. Cách duy nhất phát hiện là đọc code và tự hỏi từng biến đang trả lời câu hỏi gì.

**Chuyện thật sự xảy ra.** Đức mất máy tính, đăng tin L001. Một bạn khác nhặt được, đăng tin F042. Hệ thống ghép nối, hai bên xác nhận. Từ khoảnh khắc ấy, `hasConfirmedMatch` của cả hai tin đều thành `true` — và điều kiện `user && hasConfirmedMatch` thoả với **bất kỳ ai đã đăng nhập**. Nghĩa là mọi học sinh trong trường, chỉ cần mở trang tin L001, đều thấy số điện thoại đầy đủ của Đức.

Đây là loại lỗ hổng không cần kỹ năng. Không cần DevTools, không cần sửa URL, không cần biết gì. Chỉ cần mở một trang công khai.

**Vì sao nó lọt qua.** Vì lệnh kiểm **đúng về hình thức**. Có một điều kiện, điều kiện ấy nói về trạng thái ghép nối, và trạng thái ghép nối đúng là thứ quyết định ai được liên lạc. Cái sai nằm ở chỗ nó kiểm quan hệ giữa **tin và cặp ghép nối**, trong khi câu hỏi cần trả lời là quan hệ giữa **người xem và cặp ghép nối**. Một biến tên `hasConfirmedMatch` đọc lên nghe hoàn toàn hợp lý, và chính cái tên hợp lý ấy che mất việc nó thiếu chủ ngữ.

**Bản đã sửa:**

```tsx
// src/app/(app)/tin/[id]/page.tsx
  /**
   * Ai được xem thông tin liên hệ đầy đủ:
   *   - chính người đăng tin
   *   - giám thị trở lên
   *   - người đăng tin ở PHÍA BÊN KIA của một cặp ghép nối đã xác nhận
   *
   * Chú ý điều kiện thứ ba. Bản đầu tiên chỉ kiểm "tin này có cặp nào
   * CONFIRMED không", nghĩa là mọi người đã đăng nhập đều thấy số điện thoại
   * đầy đủ ngay khi hai người khác xác nhận với nhau. Đây là một lỗi IDOR
   * (Insecure Direct Object Reference) — truy cập dữ liệu không thuộc về mình
   * chỉ vì hệ thống quên hỏi "bạn có liên quan không".
   */
  const isMatchedParty = user
    ? (await db.matchCandidate.count({
        where: {
          status: 'CONFIRMED',
          OR: [
            { lostItemId: item.id, foundItem: { reporterId: user.id } },
            { foundItemId: item.id, lostItem: { reporterId: user.id } },
          ],
        },
      })) > 0
    : false

  const canSeeContact = Boolean(isOwner || isStaff || isMatchedParty)
```

Đọc mệnh đề `where` để thấy câu hỏi đã đổi. Nó không hỏi "có cặp nào `CONFIRMED` không"; nó hỏi "có cặp nào `CONFIRMED` mà **tin đối diện do chính người đang xem đăng** không". Hai nhánh trong `OR` xử lý hai chiều: tin đang xem là phía mất và người xem đăng phía nhặt được, hoặc ngược lại.

Cái tên biến cũng đổi: `hasConfirmedMatch` thành `isMatchedParty`. Tên mới **có chủ ngữ** — nó nói về người xem, không về tin. Đây không phải chi tiết trang trí: một cái tên nói đúng chủ ngữ là thứ khiến người đọc code lần sau đặt đúng câu hỏi.

**Nguyên tắc rút ra:** *quyền phải suy từ **quan hệ** giữa người dùng và bản ghi, không từ trạng thái của bản ghi.* Câu hỏi luôn phải là "người này có liên quan tới bản ghi này không", chứ không phải "bản ghi này đang ở trạng thái nào".

### Lỗi thứ hai: `z.string().url()` cho `javascript:alert(1)` đi lọt

**Bối cảnh.** Schema Zod cho danh sách ảnh của một tin cần kiểm rằng mỗi phần tử là một URL hợp lệ. Zod có sẵn `z.string().url()` cho đúng việc đó, và bản đầu tiên dùng nó.

**Triệu chứng.** Cũng không có. Mọi ảnh thật đều qua, mọi chuỗi rác đều bị chặn, và bộ test — vốn chỉ thử với URL thật và với chuỗi rõ ràng không phải URL — đều xanh.

**Chuyện thật sự xảy ra.** Chuỗi `javascript:alert(1)` là một URL **đúng cú pháp**. Nó có scheme (`javascript:`), nó parse được, và mọi hàm kiểm URL theo chuẩn đều nói nó hợp lệ. Nên `z.string().url()` cho nó đi qua.

Chuỗi ấy được lưu vào database. Rồi nếu nó rơi vào một thuộc tính `src` hoặc `href` trong HTML, trình duyệt sẽ **chạy** đoạn JavaScript sau dấu hai chấm khi người dùng bấm vào. Đó là XSS — chạy được code lạ trong trang của bạn, dưới danh nghĩa người dùng đang đăng nhập.

**Vì sao nó lọt qua.** Đây là loại lỗi đáng học nhất trong ba lỗi, vì nó không đến từ sự cẩu thả. Nó đến từ việc **hàm kiểm sẵn có làm đúng thứ nó nói, mà thứ nó nói không phải thứ bạn cần**.

`z.string().url()` kiểm "đây có phải một URL đúng cú pháp không". Câu trả lời cho `javascript:alert(1)` là có, và hàm ấy không hề sai. Cái bạn cần kiểm là một câu khác hẳn: "đây có phải một URL **an toàn để đặt vào thuộc tính `src`** không". Hai câu hỏi trông giống nhau và có tập nghiệm khác nhau.

**Bản đã sửa** không kiểm cú pháp nữa mà chuyển sang **danh sách trắng**:

```ts
// src/lib/validation.ts
/**
 * URL của một ảnh.
 *
 * KHÔNG dùng `z.string().url()` cho việc này. Hàm đó chỉ kiểm cú pháp URL, và
 * `javascript:alert(1)` là một URL đúng cú pháp — nó sẽ đi lọt. Nếu chuỗi đó
 * sau này rơi vào một thuộc tính `src` hay `href`, ta có một lỗ XSS.
 *
 * Ở đây chỉ chấp nhận hai dạng, và không gì khác:
 *   - đường dẫn nội bộ bắt đầu bằng `/uploads/` (driver local)
 *   - URL tuyệt đối dùng giao thức https (Vercel Blob và các CDN khác)
 *
 * Trong `createItemAction`, danh sách ảnh do server tự dựng và ghi đè lên giá
 * trị client gửi lên, nên lớp kiểm này là phòng thủ theo chiều sâu chứ không
 * phải phòng thủ duy nhất. Đó chính là lý do nó đáng có.
 */
const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (value.startsWith('/uploads/')) return !value.includes('..')
    try {
      return new URL(value).protocol === 'https:'
    } catch {
      return false
    }
  }, 'Đường dẫn ảnh không hợp lệ.')
```

Khác biệt căn bản: bản cũ hỏi *"có gì sai không"* và cho qua nếu không tìm thấy gì sai. Bản mới hỏi *"đây có đúng là một trong hai dạng được phép không"* và chặn mọi thứ còn lại.

Đây là **allowlist thay cho denylist**, và nó là một trong những nguyên tắc bền nhất của bảo mật. Danh sách đen luôn thiếu, vì bạn phải nghĩ ra trước mọi cách tấn công — mà `javascript:` chỉ là một; còn `data:`, còn `vbscript:`, còn những scheme mà trình duyệt nào đó hỗ trợ mà bạn chưa nghe tên. Danh sách trắng thì đầy đủ theo định nghĩa: nếu không nằm trong hai dạng đã liệt kê, nó bị từ chối, kể cả những dạng chưa ai nghĩ ra.

Dòng `!value.includes('..')` ở nhánh đường dẫn nội bộ là lớp chống path traversal — `/uploads/../../.env` bắt đầu đúng bằng `/uploads/` nhưng đi ra khỏi thư mục ấy.

Và đoạn cuối comment đáng đọc lại: danh sách ảnh trong `createItemAction` do **server tự dựng** và ghi đè lên giá trị client gửi lên, nên lớp kiểm này không phải phòng thủ duy nhất. Câu kết — *"Đó chính là lý do nó đáng có"* — nghe ngược nhưng đúng: một lớp phòng thủ thừa hôm nay là lớp phòng thủ duy nhất vào ngày ai đó đổi luồng upload mà không nhớ hết mọi giả định.

### Lỗi thứ ba: `previewMatchesAction` thiếu kiểm quyền

**Bối cảnh.** Ở bước cuối của form đăng tin, người dùng thấy trước những tin có thể khớp với tin mình vừa mô tả. Tính năng ấy gọi một Server Action nhận `itemId` và trả về danh sách gợi ý.

**Bản đầu tiên** không có một dòng kiểm quyền nào. Nó nhận `itemId` từ client, gọi engine ghép nối, và trả về `publicId`, `title`, `score` và `highlights` của các tin đối diện.

**Vì sao nó lọt qua.** Vì nó là hàm **chỉ đọc**. Nó không ghi gì vào database, không đổi trạng thái gì, không gửi thông báo cho ai. Với một người đang viết code và cân nhắc xem có cần kiểm quyền không, "hàm này chỉ đọc thôi" là một lý do nghe rất hợp lý.

Lý do ấy sai theo hai cách.

**Cách thứ nhất:** đọc dữ liệu không thuộc về mình vẫn là một lỗ hổng. Dữ liệu trả về gồm tiêu đề của những tin đối diện — kể cả tin chưa công khai. Một người biết `itemId` của tin người khác — mà id ấy nằm ngay trong URL của trang chi tiết — liệt kê được mọi gợi ý của tin đó.

**Cách thứ hai, và đây là lý do sâu hơn:** *một hàm chỉ đọc hôm nay có thể thành hàm ghi sau ba tháng, và người sửa nó sẽ không nhớ kiểm tra lại quyền.* Câu này được viết thẳng vào comment đầu `src/server/actions/admin.ts` như một quy ước của dự án. Nó nói rằng lệnh kiểm quyền không chỉ bảo vệ hành vi hiện tại của hàm — nó bảo vệ mọi hành vi tương lai của hàm.

**Bản đã sửa** thêm ba lệnh kiểm:

```ts
// src/server/actions/items.ts
/**
 * Xem truoc goi y cua mot tin.
 *
 * Van phai kiem quyen du no "chi doc": ham nhan `itemId` tu client, va neu
 * khong kiem thi bat ky ai cung liet ke duoc goi y cua tin nguoi khac — trong
 * do co tieu de cua nhung tin chua cong khai.
 */
export async function previewMatchesAction(itemId: string) {
  const user = await getCurrentUser()
  if (!user) return { ok: false as const, items: [] }

  const item = await db.item.findUnique({ where: { id: itemId }, select: itemDetailSelect })
  if (!item) return { ok: false as const, items: [] }
  if (item.reporterId !== user.id && !hasRole(user, 'SUPERVISOR')) {
    return { ok: false as const, items: [] }
  }
```

Ba tầng, theo thứ tự từ rẻ tới đắt: phải đăng nhập, tin phải tồn tại, và người xem phải là chủ tin hoặc giám thị trở lên.

Chú ý cách xử lý khi bị từ chối: cả ba nhánh trả về **cùng một giá trị** `{ ok: false, items: [] }`. Điều này không phải lười. Nếu tin không tồn tại trả về một thông báo khác với tin tồn tại mà không có quyền, thì kẻ tấn công thử một loạt id và phân biệt được id nào có thật — cùng một dạng rò rỉ với timing attack ở mục 16.6, chỉ khác là rò qua nội dung phản hồi thay vì qua thời gian.

Ba lỗi, ba nguồn gốc khác nhau, và bảng dưới đây là thứ đáng nhớ nhất của mục này:

| Lỗi | Nguồn gốc | Nguyên tắc chống |
|---|---|---|
| IDOR ở `canSeeContact` | Kiểm đúng hình thức nhưng sai chủ ngữ | Quyền suy từ quan hệ giữa người và bản ghi |
| `z.string().url()` | Hàm sẵn có kiểm đúng thứ nó nói, không đúng thứ ta cần | Allowlist thay cho denylist |
| `previewMatchesAction` | "Chỉ đọc thì không cần kiểm" | Mọi action kiểm quyền, không có ngoại lệ |

> **DỪNG LẠI VÀ THỬ.** Mở `src/server/actions/` và đọc lướt cả sáu file. Với mỗi hàm export, tìm dòng kiểm quyền đầu tiên và ghi ra giấy: tên hàm, dòng kiểm, và quyền tối thiểu. Sẽ mất khoảng hai mươi phút cho hai mươi bảy hàm. Rồi so với bảng ở mục 14.10. Bài tập này dạy hai thứ mà đọc sách không dạy được: bạn sẽ thấy mẫu `try { requireX() } catch { ... }` lặp lại tới mức nhận ra ngay khi thiếu, và bạn sẽ hiểu vì sao một quy ước lặp lại đều đặn là một công cụ bảo mật — cái gì lặp lại hai mươi bảy lần thì lần thứ hai mươi tám thiếu sẽ đập vào mắt.

---

## 16.10 Dữ liệu của trẻ vị thành niên

Đây là mục mà một hệ thống "chạy tốt" vẫn có thể gây hại, và nó không thuộc bất kỳ hạng mục nào trong OWASP Top 10.

**Dữ liệu nào đang được thu thập.** Table `users` giữ `name`, `email`, `phone`, `image`, `classId`, `studentCode`, `telegramChatId`, `lastSeenAt`. Table `items` giữ `contactName`, `contactClass`, `contactPhone`, `contactEmail`, cộng `occurredAt` và `locationId`. Table `audit_logs` giữ `ip` và `userAgent`. Ghép ba nguồn lại là ra một hồ sơ khá đầy đủ về một đứa trẻ: tên gì, học lớp nào, số điện thoại bao nhiêu, thường có mặt ở đâu vào lúc nào, và dùng thiết bị gì.

Ba cơ chế che bớt đã có trong code, và cả ba đáng học vì chúng minh hoạ ba cách khác nhau để giảm hại.

**Cơ chế thứ nhất: cờ `isSensitive`, đặt tự động.** `createItemRecord` bật cờ này khi `category` nằm trong `SENSITIVE_CATEGORIES`, hiện gồm `CARD_ID` và `WALLET`. Người dùng không phải nhớ tick ô nào — hệ thống suy từ loại đồ. Điểm quan trọng nằm ở chữ "tự động": **một biện pháp bảo vệ phụ thuộc vào việc người dùng nhớ bật nó thì gần như không tồn tại**.

Trang chi tiết dùng cờ này để giấu `distinguishingMarks` với tin nhạy cảm, và thay nó bằng một câu giải thích. Lý do đằng sau nghe hơi ngược cho tới khi hiểu ra: đặc điểm riêng của một cái ví **chính là câu trả lời cho câu hỏi xác minh**. Đăng nó lên trang công khai nghĩa là phát đáp án cho mọi người trước khi thi.

**Cơ chế thứ hai: che một phần thay vì giấu hẳn.**

```ts
// src/lib/format.ts
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7) return '***'
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`
}

/** Che email: "duc.tran@gmail.com" -> "du***@gmail.com". */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return ''
  const [local, domain] = email.split('@')
  if (!domain || !local) return '***'
  return `${local.slice(0, 2)}***@${domain}`
}
```

`0912345678` thành `0912***678`. Cách chọn giữ phần nào đáng phân tích: bốn số đầu đủ để một người nhận ra nhà mạng và nhận ra số của chính mình; ba số cuối đủ để chủ nhân xác nhận "đúng là số của tôi"; ba số giữa bị che là phần khiến chuỗi còn lại không gọi được. Đây không phải che ngẫu nhiên — nó giữ đúng lượng thông tin cần cho việc nhận diện và bỏ đúng lượng thông tin cần cho việc liên lạc.

Điểm mấu chốt về mặt kỹ thuật, và nó nối lại với Chương 12: `maskPhone` được gọi trong một Server Component, **trước khi HTML rời khỏi server**. Nếu việc che làm ở client thì chuỗi đầy đủ đã nằm trong dữ liệu trình duyệt nhận được, và mở DevTools là thấy.

**Cơ chế thứ ba: câu hỏi xác minh không hỏi thứ đã hiện trên trang.** `buildVerificationQuestions` chỉ thêm câu "Món đồ có màu gì?" khi tin **không** có `colorTag`, và chỉ hỏi hãng khi tin **không** có `brand`. Câu đầu tiên luôn là câu không trả lời được bằng cách đọc trang: *"Mô tả một đặc điểm riêng của món đồ mà người khác nhìn qua sẽ không thấy (vết xước, hình dán, chữ viết bên trong…)."*

Nguyên tắc bên dưới: kẻ tấn công ở đây **biết nạn nhân ngoài đời và đọc được trang công khai**. Một câu hỏi xác minh mà đáp án nằm trên chính trang ấy không xác minh được gì.

Còn hai chỗ chưa xong, và nói ra thì trung thực hơn là im lặng. `contactName` vẫn hiện họ tên đầy đủ trên trang công khai — "Trần Minh Đức" cộng "12A1" đã đủ để người ngoài lập hồ sơ, trong khi "Trần Minh Đ." vẫn đủ để bạn cùng trường nhận ra. Và `Item.expiresAt` được đặt 90 ngày nhưng chưa có job nào quét, nên chưa có dữ liệu nào tự hết hạn.

> **ĐÁNH ĐỔI.** Che dữ liệu luôn đánh đổi giữa an toàn và tính dùng được, và cả hai đầu đều có chỗ hỏng. Che quá ít thì một người lạ lập được hồ sơ về một đứa trẻ. Che quá nhiều thì hệ thống mất chính công dụng của nó: nếu không ai thấy được cách liên lạc, thì không ai trả được đồ cho ai, và LostLink trở thành một cuốn sổ đẹp không giúp gì. Cách LostLink giải không phải chọn một điểm giữa cố định mà là **cho phép mở dần theo quan hệ**: khách thấy tin, người đã đăng nhập thấy số đã che, người đã được xác nhận ghép nối thấy số đầy đủ. Mỗi bước mở thêm đòi một bước xác nhận thêm. Khi nào cách này **không** dùng được: khi hệ thống không có khái niệm "quan hệ" giữa hai người dùng — lúc đó bạn chỉ còn hai lựa chọn là hiện hoặc không, và phải chọn không.

Cuối cùng là phần chính sách, và nó không phải phần kỹ thuật. Hiện chưa có màn hình xin đồng ý, chưa có chính sách bảo mật, chưa có luồng xoá dữ liệu theo yêu cầu, và chưa có thời hạn giữ dữ liệu. Với người dùng là học sinh dưới 18 tuổi ở Việt Nam, ba việc là bắt buộc trước khi chạy thật: một văn bản thông báo cho phụ huynh về việc thu thập dữ liệu gì và giữ bao lâu, một cách để rút lại, và một thời hạn xoá tự động. Đây là yêu cầu của Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, và nó áp dụng cho cả hệ thống nội bộ của trường.

---

## 16.11 Checklist trước khi chạy thật

Danh sách dưới đây chia ba nhóm theo mức khẩn. Nhóm A không được bỏ qua; nhóm B nên làm trong tháng đầu; nhóm C là cải thiện.

**Nhóm A — chặn deploy.**

| # | Việc | Vì sao chặn |
|---|---|---|
| A1 | Đổi `AUTH_SECRET`, sinh bằng `openssl rand -base64 32` | Giá trị trong `.env.example` công khai với mọi người đọc repository. Ai có nó thì ký được token giả với `role: 'ADMIN'` |
| A2 | Đổi mọi mật khẩu trong seed; không bao giờ chạy `db:seed` trên database thật | `seed.ts` đặt cùng một mật khẩu cho cả 24 tài khoản mẫu, gồm một tài khoản admin |
| A3 | Bật HTTPS và thêm `Strict-Transport-Security` | Session cookie đi qua HTTP thì mọi lớp phía trên vô nghĩa — ai ngồi cùng wifi đọc được token |
| A4 | Rút gọn `contactName` trên trang công khai | Họ tên đầy đủ cộng tên lớp là đủ để lập hồ sơ một đứa trẻ |
| A5 | Thông báo cho phụ huynh và ban giám hiệu | Nêu rõ thu thập gì, ai xem được, giữ bao lâu, xoá thế nào |

**Nhóm B — trong tháng đầu.**

| # | Việc | Ghi chú |
|---|---|---|
| B1 | Ghi audit cho đăng nhập thất bại | Thêm `auth.failed` vào type `AuditAction`; hiện `authorize` chỉ `return null` |
| B2 | Rate limit cho `handOverAction`, `decideMatchAction`, `submitSurveyAction` | Cái cuối không cần đăng nhập nên là chỗ dễ spam nhất hệ thống |
| B3 | Xoá `handoverCode` sau khi bàn giao | Đặt `null` trong cùng transaction của `handOver` |
| B4 | Cron dọn dữ liệu quá hạn | `Item.expiresAt` đã có; thêm bước xoá `audit_logs` cũ hơn một năm |
| B5 | Sao lưu database, **và thử phục hồi một lần** | Một bản sao lưu chưa từng phục hồi thử không phải là một bản sao lưu |
| B6 | Dựng CI và chạy `npm audit` trong đó | Dependency ghim version nên bản vá bảo mật không tự tới |
| B7 | Bỏ `'unsafe-inline'` khỏi `script-src` bằng cách dùng nonce | Điểm yếu duy nhất còn lại trong CSP |

**Nhóm C — cải thiện.**

Luồng đặt lại mật khẩu — `newToken()` và model `VerificationToken` đã có, chỉ chưa nối lại thành luồng; hiện học sinh quên mật khẩu phải nhờ admin. Kiểm `isActive` ở `getCurrentUser`, đánh đổi một truy vấn mỗi request lấy khả năng khoá tài khoản có hiệu lực ngay. Xác thực hai yếu tố cho `ADMIN`, vì đó là ba tới năm tài khoản có tác động lớn nhất nếu bị chiếm. Chuyển rate limit sang Redis nếu chạy nhiều instance — `RateLimitStore` đã là interface nên không phải sửa chỗ gọi.

Và bốn test bảo mật đầu tiên, nếu chỉ viết được bốn: người lạ không sửa được tin của người khác, không huỷ được yêu cầu nhận đồ của người khác, không đọc được thông báo của người khác, và file không phải ảnh bị từ chối. Bốn test ấy phủ đúng ba lỗi ở mục 16.9 cộng luồng upload.

> **GÕ GÌ, GÕ Ở ĐÂU.** Ba lệnh đáng chạy trước mỗi lần deploy, trong thư mục `lostlink-school/`. Một: `grep -rn "export async function" src/server/actions/ | wc -l` rồi `grep -rn "requireUser\|requireStaff\|requireRole\|getCurrentUser" src/server/actions/ | wc -l` — số thứ hai phải lớn hơn hoặc bằng số thứ nhất; nếu nhỏ hơn thì có action không kiểm quyền. Hai: `grep -rn "AUTH_SECRET" .env` và đối chiếu với giá trị trong `.env.example` — nếu giống nhau thì dừng lại ngay. Ba: `npm audit --production` để xem có dependency nào có lỗ hổng đã công bố. Ba lệnh này mất chưa tới một phút và bắt được ba loại lỗi nghiêm trọng nhất mà con người hay quên nhất.

---

## 16.12 Tự kiểm tra

1. Vì sao "hệ thống này đã an toàn chưa" là một câu hỏi sai? Ba câu hỏi đúng là gì?
2. Trong LostLink, hai tài sản hạng nhất là gì? Vì sao dữ liệu cá nhân nguy hiểm khi ghép lại hơn là từng mảnh riêng?
3. Kẻ tấn công có mức ưu tiên cao nhất trong threat model này là ai, và năng lực của họ là gì?
4. Hai hệ quả rút ra từ bảng kẻ tấn công là gì? Mỗi hệ quả dẫn tới quyết định thiết kế nào?
5. Vì sao ghi "kẻ tấn công có chủ đích, có kỹ năng — ngoài phạm vi" lại là một quyết định tốt?
6. Vì sao OWASP Top 10 là "một danh sách kiểm tốt và một chiến lược tồi"?
7. Với LostLink, hạng mục OWASP nào quan trọng nhất và vì sao?
8. `ROLE_RANK` xếp bốn role trên một trục thẳng. Mô hình này không diễn tả được loại hệ thống nào?
9. `requireRole` và `hasRole` làm cùng phép so sánh. Mỗi cái dùng ở đâu, và vì sao không được đổi chỗ?
10. Vì sao ẩn một cái nút bằng `hasRole` không chặn được gì?
11. Trong ma trận quyền, `TEACHER` không có quyền gì hơn `STUDENT`. Vì sao nói ra chuyện đó lại quan trọng?
12. Vì sao đăng tin không cần đăng nhập? Cái giá của quyết định ấy là gì?
13. Vì sao `ADMIN` không tự đổi được quyền của chính mình? Đó là chống gì?
14. Vì sao kiểm quyền ở layout tốt hơn kiểm ở từng page? Trả lời bằng câu hỏi "chuyện gì xảy ra khi ai đó quên".
15. Hai điều kiện trong `AdminLayout` chuyển hướng tới hai đích khác nhau. Vì sao?
16. `robots: { index: false }` có phải một biện pháp bảo mật không? Nó chặn kịch bản gì?
17. Kiểm quyền ở layout bảo vệ được gì và không bảo vệ được gì?
18. Vì sao `proxy.ts` không kiểm role? Dựng lại kịch bản cho thấy nó sẽ sai.
19. Cụm "cảm giác an toàn giả" nghĩa là gì? Vì sao một lệnh kiểm chạy trên dữ liệu cũ tệ hơn không có lệnh kiểm nào?
20. Phát biểu nguyên tắc về chỗ đặt mỗi lệnh kiểm.
21. Content-Security-Policy chặn được gì? Nêu ba directive trong CSP của LostLink và việc mỗi cái làm.
22. Vì sao CSP nằm ở `proxy.ts` còn bốn header kia nằm ở `next.config.ts`?
23. Vì sao mật khẩu được băm chứ không được mã hoá?
24. Vì sao không dùng SHA-256 cho mật khẩu? Tính chất nào của nó sai ở đây?
25. Cost 12 nghĩa là gì? Tăng lên 13 thì thời gian băm đổi thế nào?
26. Salt là gì, và bcrypt xử lý nó ra sao?
27. Giải thích timing attack ở `authorize`. Kẻ tấn công thu được gì mà không cần đoán đúng mật khẩu nào?
28. Cách chữa timing attack là gì? Vì sao chuỗi hash giả phải đúng định dạng bcrypt?
29. Vì sao quy tắc mật khẩu không bắt chữ hoa và ký tự đặc biệt?
30. Vì sao giới hạn 72 ký tự không phải tuỳ chọn?
31. Session ở database và session ở JWT khác nhau ở điểm cốt lõi nào?
32. Vì sao LostLink buộc phải dùng JWT?
33. Nêu ba cái được và ba cái mất của JWT session.
34. Vì sao nhánh `trigger === 'update'` không giúp gì khi admin đổi quyền của người khác?
35. Vì sao role phải đọc lại từ database sau khi Google xác nhận danh tính? Phát biểu nguyên tắc chung.
36. Bốn bước của luồng upload là gì? Vì sao bước kiểm kích thước phải đứng trước bước đọc nội dung?
37. Vì sao không tin `Content-Type` và không tin phần mở rộng?
38. Magic number của WebP có gì đặc biệt? Chỉ kiểm bốn byte đầu thì nhận nhầm cái gì?
39. Vì sao không bao giờ dùng tên file người dùng gửi lên? Cho ví dụ cụ thể.
40. Bước giải mã lại bằng `sharp` loại bỏ hai thứ. Hai thứ đó là gì, và vì sao EXIF nguy hiểm với học sinh?
41. Kể lại lỗi IDOR ở `canSeeContact`: triệu chứng, vì sao lọt qua, cách sửa.
42. Vì sao cái tên `hasConfirmedMatch` che mất lỗi? Tên mới `isMatchedParty` khác ở chỗ nào?
43. Phát biểu nguyên tắc rút ra từ lỗi thứ nhất.
44. Vì sao `javascript:alert(1)` qua được `z.string().url()`? Hàm ấy có sai không?
45. Allowlist khác denylist ở chỗ nào? Vì sao denylist luôn thiếu?
46. Vì sao `previewMatchesAction` lọt qua? Hai cách mà lý do "chỉ đọc thôi" sai là gì?
47. Vì sao ba nhánh từ chối trong `previewMatchesAction` trả về cùng một giá trị?
48. Vì sao cờ `isSensitive` được đặt tự động thay vì để người dùng tick?
49. Vì sao `distinguishingMarks` bị giấu với tin nhạy cảm?
50. `maskPhone` giữ bốn số đầu và ba số cuối. Mỗi phần giữ lại phục vụ việc gì?
51. Vì sao việc che phải làm ở Server Component chứ không ở client?
52. Vì sao câu hỏi xác minh không được hỏi thứ đã hiện trên trang?
53. Ba việc bắt buộc về mặt chính sách trước khi chạy thật là gì?
54. Vì sao A1 (đổi `AUTH_SECRET`) là mục chặn deploy? Ai có giá trị cũ thì làm được gì?
55. Vì sao "một bản sao lưu chưa từng phục hồi thử không phải là một bản sao lưu"?

---

## 16.13 Prompt cho chương này

### Prompt 1 — Viết threat model cho một hệ thống

```text
# ROLE
Bạn là kỹ sư bảo mật quen làm với hệ thống nhỏ trong tổ chức, và bạn viết
threat model để đội ngũ dùng được chứ không để nộp cho ai duyệt.

# CONTEXT
Hệ thống: LostLink School — web báo mất và trả lại đồ thất lạc trong một
trường THPT Việt Nam khoảng 2000 học sinh.
Stack: Next.js 16.3 App Router, PostgreSQL 17, Prisma 7.10, Auth.js v5 với
session JWT, deploy trên Vercel.
Sự thật về bối cảnh, đã xác minh:
- Người dùng phần lớn dưới 18 tuổi.
- Dữ liệu lưu gồm: tên thật, lớp, số điện thoại, email, ảnh đại diện, và với
  mỗi tin thì có thời gian và địa điểm xảy ra.
- Có bốn role trên một trục thẳng: STUDENT < TEACHER < SUPERVISOR < ADMIN.
- Đăng tin không cần đăng nhập; gửi yêu cầu nhận đồ thì cần.
- Một món đồ về đúng chủ qua bốn bước: gửi yêu cầu, trả lời câu hỏi xác minh,
  giám thị duyệt, giám thị nhập mã bàn giao 6 số.
- Hệ thống chạy trên wifi trường và trên 3G của học sinh.
- Không có đội ngũ vận hành chuyên trách; người bảo trì là một giáo viên Tin
  và vài học sinh khoá trên.

# GOAL
Viết threat model cho hệ thống này. Kết quả cuối cùng gồm ba phần: bảng tài
sản, bảng kẻ tấn công, và bảng kịch bản tấn công nối hai bảng trên.

# CONSTRAINTS
- Bảng tài sản tối đa 6 dòng, xếp theo mức thiệt hại nếu mất chứ không theo
  mức khó tấn công
- Bảng kẻ tấn công tối đa 7 dòng, mỗi dòng phải có mức ưu tiên
- Phải có ít nhất một dòng kẻ tấn công được đánh dấu "ngoài phạm vi" kèm lý do
- Không đề xuất giải pháp trong ba bảng này; threat model mô tả rủi ro, không
  mô tả cách chữa
- Không dùng thuật ngữ tiếng Anh mà không giải thích ngắn ở lần đầu

# RULES
1. Bảng tài sản có ba cột: tài sản, thiệt hại nếu mất, hạng (1/2/3).
2. Bảng kẻ tấn công có bốn cột: kẻ tấn công, động cơ, năng lực, mức ưu tiên.
   Năng lực phải mô tả bằng việc cụ thể họ làm được, không bằng tính từ.
3. Bảng kịch bản có bốn cột: kẻ tấn công, tài sản nhắm tới, các bước họ làm,
   thứ họ thu được. Tối đa 8 kịch bản.
4. Mỗi kịch bản phải khả thi với đúng năng lực đã ghi ở bảng hai; không được
   giả định năng lực cao hơn.
5. Ít nhất hai kịch bản phải xuất phát từ một người đã đăng nhập hợp lệ.

# OUTPUT
Trả về ba bảng Markdown theo thứ tự trên, mỗi bảng có một dòng tiêu đề dạng
"## Tên bảng". Không kèm lời dẫn, không kèm phần đề xuất.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Bảng tài sản xếp theo thiệt hại, không theo độ khó tấn công
- [ ] Có ít nhất một dòng "ngoài phạm vi" kèm lý do
- [ ] Mọi năng lực mô tả bằng việc cụ thể, không bằng tính từ
- [ ] Ít nhất hai kịch bản xuất phát từ người đã đăng nhập hợp lệ
- [ ] Không có dòng nào đề xuất cách chữa
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không đề xuất giải pháp" là ràng buộc quan trọng nhất và cũng khó chấp hành nhất — mọi mô hình đều muốn giúp, và giúp thì nghĩa là nói cách sửa. Nhưng threat model trộn lẫn rủi ro với giải pháp là một tài liệu không dùng được: bạn không còn tách được câu hỏi "chuyện gì có thể xảy ra" khỏi câu hỏi "ta đang làm gì về nó", nên không rà lại được cái nào đã che và cái nào chưa. Dòng bắt buộc có mục "ngoài phạm vi" phục vụ mục đích ngược lại nhưng cùng tinh thần: nó ép mô hình tuyên bố giới hạn, và một threat model không có giới hạn thì mọi mục đều thành "cao" và bảng ưu tiên mất nghĩa. RULES số 5 — ít nhất hai kịch bản từ người đã đăng nhập hợp lệ — kéo câu trả lời về đúng thực tế của hệ thống nội bộ; không có nó, mô hình viết về SQL injection và tấn công từ chối dịch vụ, hai thứ đúng về lý thuyết và gần như không liên quan ở đây.

### Prompt 2 — Soát một Server Action tìm lỗi kiểm quyền

```text
# ROLE
Bạn là security reviewer chuyên soát code Next.js, và bạn đọc mỗi hàm bằng câu
hỏi "nếu tôi gửi tham số này của người khác thì sao".

# CONTEXT
Dự án LostLink School — hệ thống trong trường THPT, người dùng là học sinh
12–18 tuổi, dữ liệu có số điện thoại và tên lớp của trẻ vị thành niên.
Kiến trúc đã chốt:
- Server Action nằm ở src/server/actions/*.ts, file mở đầu 'use server', nên
  MỌI hàm export là một endpoint HTTP công khai gọi được bằng POST.
- Session đọc bằng getCurrentUser / requireUser / requireStaff / requireRole ở
  @/server/session. Action không bao giờ nhận userId hay role qua tham số.
- Thang quyền một trục: STUDENT(0) < TEACHER(1) < SUPERVISOR(2) < ADMIN(3).
- Kiểm theo bản ghi khi cần: canEditItem so reporterId, cancelClaim so
  claimantId, decideMatchAction kiểm người trong cuộc.
- Quy ước: mọi action mở đầu bằng một hàm kiểm quyền, KỂ CẢ action chỉ đọc.
  Lý do đã ghi trong code: một hàm chỉ đọc hôm nay có thể thành hàm ghi sau ba
  tháng.
- Số điện thoại chỉ hiện đầy đủ cho người đăng tin, cho SUPERVISOR trở lên, và
  cho người đăng tin ở phía bên kia của một cặp ghép nối đã xác nhận.
File cần soát được dán nguyên văn ở cuối prompt, có đánh số dòng.

# GOAL
Tìm mọi chỗ trong file này mà một người dùng có thể truy cập hoặc sửa dữ liệu
không thuộc về mình. Kết quả là một bảng phát hiện cộng một danh sách sửa.

# CONSTRAINTS
- Kẻ tấn công mặc định là một học sinh có tài khoản hợp lệ, biết mở DevTools,
  và biết id của bản ghi người khác vì id nằm trong URL
- Không giả định kẻ tấn công có quyền SUPERVISOR trừ khi nói rõ đó là kịch bản
  tài khoản bị mượn
- Không đề xuất thêm thư viện bảo mật nào
- Không đề xuất đổi kiến trúc; chỉ sửa trong phạm vi file
- Trích tối đa 3 dòng code cho mỗi phát hiện

# RULES
1. Bảng năm cột: dòng, loại lỗi (IDOR / thiếu kiểm quyền / rò rỉ dữ liệu / lỗi
   khác), kịch bản khai thác, dữ liệu thu được, cách sửa.
2. Kịch bản khai thác phải viết theo từng bước một người thật làm được, không
   viết "kẻ tấn công có thể truy cập trái phép".
3. Với mỗi lệnh kiểm quyền đã có, xác định nó đang hỏi câu hỏi gì — về bản ghi
   hay về quan hệ giữa người dùng và bản ghi. Nếu nó hỏi về bản ghi trong khi
   cần hỏi về quan hệ, đó là một phát hiện.
4. Nếu nhiều nhánh từ chối trả về thông báo khác nhau, kiểm xem chênh lệch đó
   có tiết lộ sự tồn tại của bản ghi không.
5. Liệt kê cả những lệnh kiểm đã đúng, ghi "đã có", để bảng phản ánh đủ bức
   tranh và lần soát sau không phải đọc lại từ đầu.

# OUTPUT
Trả về một bảng năm cột, rồi một danh sách sửa đánh số từ nghiêm trọng nhất.
Xếp mức nghiêm trọng theo dữ liệu bị lộ hoặc bị sửa, không theo độ khó khai
thác. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi phát hiện có số dòng cụ thể
- [ ] Mọi kịch bản khai thác viết theo từng bước làm được
- [ ] Đã áp dụng luật số 3 cho từng lệnh kiểm quyền trong file
- [ ] Có liệt kê cả những lệnh kiểm đã đúng
- [ ] Mức nghiêm trọng xếp theo hậu quả, không theo độ khó
```

**Vì sao prompt này viết như vậy.** RULES số 3 là dòng đắt giá nhất trong prompt, và nó đến thẳng từ lỗi IDOR ở mục 16.9. Câu hỏi "lệnh kiểm này đang hỏi về bản ghi hay về quan hệ" là câu hỏi duy nhất bắt được loại lỗi ấy, vì lỗi ấy **không thiếu lệnh kiểm** — nó có một lệnh kiểm hỏi sai câu. Một reviewer chỉ tìm chỗ thiếu `requireUser()` sẽ đọc qua `hasConfirmedMatch` và thấy ổn. RULES số 4 nhắm vào một loại rò rỉ tinh vi hơn mà người mới hầu như không nghĩ tới: chênh lệch thông báo lỗi giữa "không tồn tại" và "không có quyền" đủ để dò xem id nào có thật. Dòng trong CONSTRAINTS về việc kẻ tấn công **biết id của bản ghi người khác vì id nằm trong URL** cắt một lối thoát mà mô hình rất hay dùng: "id là cuid nên khó đoán, rủi ro thấp". Đúng là khó đoán, nhưng không cần đoán khi nó hiện ngay trên thanh địa chỉ của một trang công khai.

### Prompt 3 — Thiết kế luồng nhận file an toàn

```text
# ROLE
Bạn là kỹ sư backend đã từng dọn hậu quả của một luồng upload viết ẩu, nên bạn
coi mọi file gửi lên là một file thù địch cho tới khi chứng minh ngược lại.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, TypeScript 5.9 strict, chạy ở
Node runtime, deploy trên Vercel (filesystem chỉ đọc).
Luồng ảnh hiện có ở src/server/services/upload.ts làm bốn bước: kiểm kích
thước trước khi đọc nội dung, kiểm magic number (JPEG/PNG/WebP/GIF), tự đặt
tên file bằng năm-tháng cộng UUID, và giải mã lại bằng sharp để loại EXIF và
mọi thứ không phải điểm ảnh.
Ràng buộc đã chốt:
- Giới hạn hiện tại: 6 MB mỗi file, tối đa 5 ảnh mỗi tin.
- Hai driver: local ghi vào public/uploads khi chạy ở máy mình, blob đẩy lên
  Vercel Blob khi deploy.
- Lỗi upload ném UploadError với thông báo tiếng Việt gợi ý việc cần làm.
- Người dùng là học sinh 12–18 tuổi; ảnh chụp bằng điện thoại có thể chứa toạ
  độ GPS.
- Kẻ tấn công mặc định là học sinh có tài khoản hợp lệ, biết mở DevTools.

Yêu cầu mới: cho phép học sinh đính kèm file PDF làm chứng cứ khi gửi yêu cầu
nhận đồ — ví dụ ảnh chụp hoá đơn mua hàng đã xuất thành PDF.

# GOAL
Thiết kế luồng nhận PDF an toàn cho yêu cầu này. Kết quả cuối cùng là một danh
sách bước có thứ tự, mỗi bước ghi rõ nó chặn được gì, cộng một bảng những mối
đe doạ vẫn còn sau khi làm hết các bước.

# CONSTRAINTS
- Không thêm dependency mới ngoài những gói đã có; nếu bắt buộc phải thêm, nêu
  rõ gói nào và vì sao không tránh được
- Không đề xuất quét virus bằng dịch vụ trả tiền
- PDF không được phục vụ từ cùng origin với ứng dụng nếu điều đó tạo rủi ro;
  nếu vậy phải nói rõ cách phục vụ thay thế
- Mọi thông báo lỗi bằng tiếng Việt, nói được việc người dùng cần làm tiếp
- Tối đa 8 bước

# RULES
1. Mỗi bước ghi ba phần: việc làm, thứ nó chặn, và chuyện gì xảy ra nếu bỏ bước
   đó.
2. Thứ tự các bước phải có lý do; nếu hai bước đổi chỗ được thì nói rõ.
3. PDF khác ảnh ở chỗ nó có thể chứa JavaScript và có thể chứa link ra ngoài.
   Phải xử lý cả hai, và nói rõ cách xử lý có làm hỏng file hợp lệ không.
4. Nêu rõ chỗ nào trong luồng này KHÔNG thể làm an toàn hoàn toàn, và đề xuất
   cách giảm hại thay vì giả vờ đã giải quyết.
5. Bảng mối đe doạ còn lại phải có ít nhất ba dòng; nếu bạn nghĩ ít hơn ba thì
   bạn đang bỏ sót.

# OUTPUT
Trả về hai phần có nhãn: "Luồng xử lý" (danh sách bước đánh số) và "Còn lại"
(bảng ba cột: mối đe doạ, khả năng xảy ra, cách giảm hại). Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tối đa 8 bước, mỗi bước có đủ ba phần
- [ ] Có nói rõ vì sao thứ tự các bước là như vậy
- [ ] Đã xử lý riêng chuyện PDF chứa JavaScript và chứa link ra ngoài
- [ ] Có ít nhất một chỗ được thừa nhận là không thể an toàn hoàn toàn
- [ ] Bảng "Còn lại" có ít nhất ba dòng
```

**Vì sao prompt này viết như vậy.** Yêu cầu mới được chọn có chủ đích: PDF **khó hơn ảnh rất nhiều**, và điểm khó nằm ở chỗ mẹo hay nhất của luồng ảnh không dùng lại được. Với ảnh, bước giải mã lại bằng `sharp` giải quyết gần như mọi thứ cùng lúc, vì một ảnh chỉ là một lưới điểm ảnh và mọi thứ khác đều vứt được. PDF thì không — nó là một định dạng tài liệu có thể chứa JavaScript, có thể chứa liên kết ngoài, và "giải mã lại" một PDF nghĩa là dựng lại một tài liệu, việc mà không có công cụ nhẹ nào làm sạch sẽ. RULES số 3 ép mô hình đối diện chỗ khó ấy thay vì trả lời bằng cách chép lại bốn bước của luồng ảnh. RULES số 4 và số 5 phục vụ cùng một mục đích và là phần đáng học nhất của prompt: chúng thưởng cho việc **thừa nhận giới hạn**. Một câu trả lời nói "luồng này an toàn" là một câu trả lời sai với mọi luồng upload từng tồn tại; một câu trả lời liệt kê ba mối đe doạ còn lại kèm cách giảm hại là thứ bạn dùng được để quyết định có triển khai tính năng này hay không.

---

## 16.14 Nếu bị kẹt

**Không biết một action đã kiểm đủ quyền chưa.** Hỏi bốn câu theo thứ tự. Một, hàm này có mở đầu bằng `requireUser`, `requireStaff`, `requireRole` hay `getCurrentUser` không? Hai, nếu nó nhận một id từ client, có chỗ nào kiểm rằng bản ghi ấy liên quan tới người đang gọi không? Ba, lệnh kiểm ấy đang hỏi về **bản ghi** hay về **quan hệ giữa người dùng và bản ghi**? Bốn, nếu bị từ chối vì hai lý do khác nhau, hai thông báo có giống nhau không?

**Nghi ngờ có IDOR mà không chắc.** Cách kiểm nhanh nhất: mở hai trình duyệt, đăng nhập hai tài khoản học sinh khác nhau, lấy id một bản ghi của tài khoản A, rồi gọi cùng action ấy từ tài khoản B với id đó. Nếu B nhận được dữ liệu hoặc sửa được, bạn vừa xác nhận một lỗ hổng. Bài kiểm này mất năm phút và bắt được đúng loại lỗi mà threat model của bạn xếp ưu tiên cao nhất.

**Không biết đặt lệnh kiểm ở đâu.** Hỏi: chỗ này có đọc được dữ liệu mà lệnh kiểm cần không? Kiểm "đã đăng nhập chưa" đọc được ở proxy, vì token đủ trả lời. Kiểm "role là gì" cần database, nên phải ở layout hoặc ở action. Kiểm "người này có phải chủ bản ghi không" cần chính bản ghi, nên phải ở chỗ đã tải bản ghi về.

**Upload nhận file lạ mà không rõ vì sao.** Kiểm ba thứ. Một, magic number có được kiểm không, hay chỉ kiểm phần mở rộng và `Content-Type`. Hai, với WebP thì có kiểm cả hai đoạn byte không. Ba, có bước giải mã lại không — nếu file được ghi nguyên trạng thì mọi thứ lẫn trong nó vẫn còn.

**Người dùng báo bị đăng xuất bất ngờ.** Với JWT session, nguyên nhân thường là một trong ba: token hết hạn sau ba mươi ngày, `AUTH_SECRET` vừa bị đổi trên server nên mọi token cũ không kiểm được chữ ký nữa, hoặc tài khoản bị đặt `isActive: false` và người đó vừa thử đăng nhập lại. Ba nguyên nhân, ba cách xử lý khác nhau, và cách phân biệt là hỏi họ có làm gì trước đó không.

**Admin đổi role rồi mà người kia vẫn không có quyền mới.** Đây không phải lỗi — đó là đánh đổi đã biết của JWT session ở mục 16.7. Cách xử lý ngay: bảo người đó đăng xuất rồi đăng nhập lại. Cách xử lý lâu dài: thêm bước tra `isActive` và `role` từ database trong `getCurrentUser`, chấp nhận một truy vấn mỗi request.

**Muốn học thêm về bảo mật web.** Ba nguồn theo thứ tự nên đọc. OWASP Top 10 cho bản đồ tổng quát; đọc nó một lần để biết mười nhóm là gì, đừng dùng nó làm kế hoạch. OWASP Cheat Sheet Series cho từng chủ đề cụ thể — trang về File Upload và trang về Authentication đều đáng đọc kỹ trước khi tự viết hai luồng ấy. Và cách học tốt nhất vẫn là đọc code thật rồi tự hỏi "nếu tôi gửi tham số này của người khác thì sao" ở từng hàm; ba lỗi ở mục 16.9 đều được tìm ra bằng đúng câu hỏi đó, không bằng công cụ nào.

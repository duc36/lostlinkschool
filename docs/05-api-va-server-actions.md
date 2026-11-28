# 05 — API và Server Action

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Có những Server Action nào, mỗi cái nhận gì trả gì, cần quyền gì, bị giới hạn thế nào, và làm mới cache của đường dẫn nào |
| Dành cho ai đọc | Người sắp gọi một action từ component, hoặc sắp viết action mới |
| Nguồn số liệu | `src/server/actions/*.ts` và `src/app/api/*` |
| Mốc thời gian của bản chụp | 28/08/2026 — 21 hàm export trong 6 file action, 5 Route Handler |

> Danh sách action ở mục 2 đã được đối chiếu lại với `grep "^export async function" src/server/actions/*.ts` ở thời điểm trên.

---

## 1. Hình dạng chung: `ActionState`

Mọi action đi kèm form đều trả về cùng một hình dạng, định nghĩa ở `src/server/actions/types.ts`:

```typescript
export type ActionState<T = unknown> = {
  ok: boolean
  message?: string                      // câu tiếng Việt cho người dùng
  errors?: Record<string, string>       // lỗi theo từng field
  data?: T                              // dữ liệu khi thành công
  nonce?: number                        // tăng mỗi lần chạy
}
```

Ba hàm dựng đi kèm: `idleState` (`{ ok: false, nonce: 0 }`), `fail<T>(message, errors?)` và `succeed<T>(message, data?)`. Cả hai hàm sau đặt `nonce: Date.now()`, và cả hai đều generic để `fail` trả về đúng `ActionState<T>` mà chữ ký action đã khai.

`nonce` tồn tại vì một lý do rất cụ thể. React so sánh state bằng tham chiếu; nếu người dùng bấm gửi hai lần và cả hai lần đều trả về cùng một thông báo lỗi, `useEffect` ở client sẽ không chạy lại vì object trông giống hệt. `nonce` khác nhau ở mỗi lần chạy khiến React coi đó là state mới, và toast hiện lại đúng như người dùng mong đợi.

Quy ước xử lý lỗi được ghi ngay trong comment đầu file và nó là quy ước cứng: **Server Action không ném lỗi ra ngoài.** Lỗi nghiệp vụ được biến thành `{ ok: false, message }`. Chỉ lỗi lập trình mới để nó nổ, vì lúc đó ta muốn nhìn thấy stack trace chứ không muốn nuốt nó đi.

Cách hiện thực quy ước đó lặp lại ở mọi action:

```typescript
try {
  user = await requireUser()
} catch (error) {
  if (error instanceof AuthError) return fail(error.message)
  throw error   // không phải AuthError thì để nó nổ
}
```

Bốn loại lỗi được bắt và chuyển thành thông báo, ba loại còn lại thì không:

| Lớp lỗi | Định nghĩa ở | Bắt hay để nổ |
|---|---|---|
| `AuthError` | `server/session.ts`, có `code: 'UNAUTHENTICATED' \| 'FORBIDDEN'` | Bắt |
| `RateLimitError` | `lib/rate-limit.ts`, có `resetAt` | Bắt |
| `ClaimError` | `services/claims.ts` | Bắt |
| `UploadError` | `services/upload.ts` | Bắt (qua `error instanceof Error`) |
| Lỗi Prisma `P2002` (unique) | Prisma | Bắt có chọn lọc — chỉ ở `createItemRecord` và `saveLocationAction` |
| Lỗi Prisma khác | Prisma | Để nổ |
| `TypeError`, `ReferenceError`… | Runtime | Để nổ |

`RateLimitError` tự sinh câu thông báo trong constructor và nó chuyển đơn vị theo độ dài: dưới 90 giây thì nói "Thử lại sau 45 giây", trên thì nói "Thử lại sau khoảng 3 phút". Người dùng không cần biết con số chính xác tới giây khi con số đó là ba phút.

## 2. Bảng tổng hợp

| Action | File | Quyền | Rate limit | Revalidate |
|---|---|---|---|---|
| `createItemAction` | `items.ts` | Không cần | `createItem` 10/1h | `/tin` `/` `/thong-ke` |
| `updateItemAction` | `items.ts` | Chủ tin hoặc `SUPERVISOR`+ | Không | `/tin/{publicId}` `/tin` |
| `setItemStatusAction` | `items.ts` | `SUPERVISOR`+ | Không | `/tin/{publicId}` `/admin/items` |
| `deleteItemAction` | `items.ts` | `SUPERVISOR`+ | Không | `/tin` `/admin/items` |
| `previewMatchesAction` | `items.ts` | `getCurrentUser` + chủ tin hoặc SUPERVISOR | Không | Không |
| `goToItem` | `items.ts` | Không cần | Không | Không |
| `createClaimAction` | `claims.ts` | Đăng nhập | `createClaim` 15/1h | `/tin/{publicId}` `/toi` `/admin/claims` |
| `startVerifyingAction` | `claims.ts` | `SUPERVISOR`+ | Không | `/admin/claims/{id}` `/admin/claims` |
| `decideClaimAction` | `claims.ts` | `SUPERVISOR`+ | Không | `/admin/claims/{id}` `/admin/claims` |
| `handOverAction` | `claims.ts` | `SUPERVISOR`+ | Không | `/admin/claims/{id}` `/admin/claims` `/tin` `/thong-ke` `/bang-vang` |
| `cancelClaimAction` | `claims.ts` | Chủ yêu cầu | Không | `/toi` |
| `decideMatchAction` | `matches.ts` | Người trong cuộc hoặc `SUPERVISOR`+ | Không | `/tin/{lost}` `/tin/{found}` `/admin/matches` |
| `rescanAction` | `matches.ts` | `SUPERVISOR`+ | Không | `/admin/matches` |
| `signUpAction` | `auth.ts` | Không cần | `auth` 8/15 phút | `/` |
| `signInAction` | `auth.ts` | Không cần | `auth` 8/15 phút | `/` |
| `signInWithGoogle` | `auth.ts` | Không cần | Không | Redirect |
| `signOutAction` | `auth.ts` | Không cần | Không | Redirect `/` |
| `completeOnboardingAction` | `auth.ts` | Đăng nhập | Không | `/toi` |
| `markNotificationRead` | `notifications.ts` | Đăng nhập | Không | `/thong-bao` |
| `markAllNotificationsRead` | `notifications.ts` | Đăng nhập | Không | `/thong-bao` |
| `fetchNotifications` | `notifications.ts` | Đăng nhập (trả rỗng nếu không) | Không | Không |
| `linkTelegramAction` | `notifications.ts` | Đăng nhập | Không | `/toi` |
| `saveLocationAction` | `admin.ts` | `SUPERVISOR`+ | Không | `/admin/locations` `/ban-do` |
| `generateQrAction` | `admin.ts` | `SUPERVISOR`+ | Không | `/admin/qr` |
| `setUserRoleAction` | `admin.ts` | `ADMIN` | Không | `/admin/users` |
| `toggleUserActiveAction` | `admin.ts` | `ADMIN` | Không | `/admin/users` |
| `submitSurveyAction` | `admin.ts` | **Không cần** | Không | `/admin/survey` |

Một dòng đáng chú ý, và một dòng từng đáng chú ý. `previewMatchesAction` ở bản đầu **không kiểm tra quyền gì cả** và nhận thẳng `itemId` từ client. Với dữ liệu vốn công khai ở trang chi tiết thì đó không phải rò rỉ, nhưng nó là ngoại lệ duy nhất so với nguyên tắc "mọi action đều mở đầu bằng một hàm kiểm quyền" — và một ngoại lệ trong bảng này là thứ người viết code tiếp theo sẽ coi là tiền lệ. Nay nó gọi `getCurrentUser()` rồi kiểm người gọi là chủ tin hoặc từ `SUPERVISOR` trở lên, nên bảng không còn ô trống nào. `submitSurveyAction` không cần đăng nhập là **có chủ đích** — doc comment ghi "Ai cũng gửi được, không cần đăng nhập", và mục đích là để học sinh trả lời thật thay vì trả lời cho vừa lòng.

Ba action đọc dữ liệu (`previewMatchesAction`, `fetchNotifications`, `goToItem`) không trả `ActionState`. Chúng trả hình dạng riêng vì không gắn với form.

## 3. Hợp đồng chi tiết

### 3.1 `createItemAction`

```
File     src/server/actions/items.ts
Chữ ký   (_prevState: ActionState, formData: FormData)
           => Promise<ActionState<{ publicId: string; matchCount: number }>>
Quyền    Không bắt buộc. getCurrentUser() có thể trả null
Limit    createItem — 10 lần / 60 phút, khoá theo "u:<id>" hoặc "ip:<ip>"
```

Field trong `FormData`, theo `itemSchema` (discriminated union trên `kind`):

| Field | Kiểu | Ràng buộc |
|---|---|---|
| `kind` | `"LOST"` hoặc `"FOUND"` | Bắt buộc, quyết định nhánh union |
| `title` | text | 3–120 ký tự sau `trim` |
| `description` | text | 10–2000 |
| `distinguishingMarks` | text | ≤ 500, cho phép rỗng |
| `category` | enum `Category` | Mặc định `OTHER` |
| `colorTag` | enum `ColorTag` | Cho phép trống |
| `brand` | text | ≤ 80 |
| `approximateValue` | số | 0 – 100.000.000 |
| `locationId` | cuid | Bắt buộc, phải là `Location` đang `isActive` |
| `locationNote` | text | ≤ 300 |
| `occurredAt` | `datetime-local` hoặc `Date` | Không ở tương lai (dung sai 60 giây), không quá 3 năm về trước |
| `contactName` | text | 2–80 |
| `contactClass` | text | ≤ 20 |
| `contactPhone` | text | Sau khi bỏ khoảng trắng, chấm, gạch và ngoặc, phải khớp `/^0\d{9}$/` hoặc rỗng |
| `contactEmail` | email | Cho phép rỗng — khi rỗng thì rơi về `user?.email` |
| `images` | `File[]` | Xử lý riêng trước Zod; tối đa 5 file, mỗi file ≤ 6 MB |
| `storageState` | enum, chỉ nhánh `FOUND` | Mặc định `WITH_FINDER` |
| `holderName` `holderContact` `storageLocationId` `storageNote` | chỉ nhánh `FOUND` | |

Trả về khi thành công: `data = { publicId, matchCount }`, và `message` đổi theo `matchCount`:

- có gợi ý: `"Đã đăng tin F011. Hệ thống tìm thấy 2 tin có thể khớp."`
- không có: `"Đã đăng tin F011. Hệ thống sẽ báo cho bạn ngay khi có tin khớp."`

Trả về khi hỏng: vượt hạn mức, upload lỗi (`fail` với message của `UploadError`), Zod lỗi (`"Vui lòng kiểm tra lại các ô được đánh dấu."` kèm `errors`), hoặc vị trí không còn hoạt động.

Tác dụng phụ, theo thứ tự: ghi `Item` và `ItemImage`, chạy `runMatching` (có thể ghi `MatchCandidate` và đổi `Item.status` sang `MATCHED`), cộng điểm nếu là `FOUND` và có đăng nhập, gửi thông báo cho phía bên kia, ghi `AuditLog` với action `item.create`.

**Một chỗ cần biết trong vòng gửi thông báo.** Comment của `runMatching` nói rằng chỉ cặp **mới được tạo** mới đáng gửi thông báo, để người dùng không nhận thông báo trùng mỗi lần sửa mô tả. Nhưng vòng lặp trong `createItemAction` duyệt qua **toàn bộ** `suggestions` và chỉ kiểm `if (created.length === 0) continue` — nghĩa là nếu có bất kỳ cặp nào mới thì mọi gợi ý đều được gửi thông báo, kể cả cặp cũ chỉ được cập nhật điểm. Với luồng đăng tin mới thì mọi cặp đều mới nên không thấy khác biệt; với luồng sửa tin thì đây là chỗ sẽ gửi trùng. `updateItemAction` gọi `runMatching` nhưng không có vòng gửi thông báo nào, nên hiện tượng chưa xảy ra.

Ngưỡng gửi email: `external: suggestion.result.score >= 0.7`. Gợi ý yếu chỉ hiện trong app, gợi ý mạnh mới gửi email.

### 3.2 `updateItemAction`

```
Chữ ký   (_prevState, formData) => Promise<ActionState>
Quyền    requireUser(), rồi canEditItem(user, item)
```

`canEditItem` trong `session.ts` trả `true` nếu người dùng có `SUPERVISOR` trở lên, hoặc `item.reporterId === user.id`.

Chỉ tám field được nhận, và danh sách này được duyệt tay chứ không qua Zod: `title`, `description`, `distinguishingMarks`, `brand`, `locationNote` (chỉ nhận nếu là `string`), cộng `category`, `colorTag`, `locationId` (chỉ nhận nếu là chuỗi không rỗng). Mọi field khác trong `FormData` bị bỏ qua — đây là cách chống mass assignment: người dùng gửi thêm `status: 'RETURNED'` hay `points: 9999` thì không có tác dụng.

Sau khi ghép patch, hàm gọi lại `buildSearchFields` để `searchText` và `keywords` khớp nội dung mới, rồi `runMatching(id)` để điểm được tính lại.

Chú ý: `buildSearchFields` ở đây được import động (`await import('@/server/matching/engine')`) chứ không import tĩnh ở đầu file, dù `runMatching` từ cùng module đã được import tĩnh. Không có lý do kỹ thuật cho việc đó; nó là một dòng thừa.

### 3.3 `setItemStatusAction` và `deleteItemAction`

Cả hai không nhận `FormData` mà nhận tham số trực tiếp — kiểu gọi này hợp với nút bấm hơn là form.

```
setItemStatusAction(itemId: string, status: 'ACTIVE'|'ARCHIVED'|'REJECTED'|'RETURNED')
deleteItemAction(itemId: string)
```

Cả hai mở đầu bằng `requireStaff()`. `setItemStatusAction` ghi thêm `resolvedAt: new Date()` khi status là `RETURNED`. `deleteItemAction` chặn xoá tin đã `RETURNED` với thông báo "Tin đã hoàn tất bàn giao thì không xoá được, để giữ lịch sử. Hãy lưu trữ nó." — cần nhớ rằng xoá một `Item` sẽ cascade xoá cả ảnh, mọi `MatchCandidate` và mọi `Claim` của nó.

### 3.4 `createClaimAction`

```
Chữ ký   (_prevState, formData) => Promise<ActionState<{ claimId: string }>>
Quyền    requireUser()
Limit    createClaim — 15 lần / 60 phút, khoá "u:<id>"
```

Cách form gửi câu trả lời xác minh đáng chú ý: hai mảng song song `question[]` và `answer[]`, ghép lại theo chỉ số:

```typescript
const questions = formData.getAll('question[]').map(String)
const answers = formData.getAll('answer[]').map(String)
answers: questions.map((question, index) => ({ question, answer: answers[index] ?? '' }))
```

Câu hỏi được gửi kèm chứ không chỉ gửi câu trả lời, vì `buildVerificationQuestions` sinh bộ câu hỏi khác nhau tuỳ `category` và tuỳ tin có `colorTag`/`brand` hay không. Lưu cả câu hỏi vào `Claim.answers` là để sáu tháng sau đọc lại vẫn hiểu người ta đang trả lời cái gì.

`evidenceUrls` được **hardcode thành mảng rỗng** trong action này, dù `claimSchema` cho phép tối đa 3 URL và model có sẵn column. Luồng upload ảnh chứng minh chưa làm — đây là một trong số ít chỗ hợp đồng rộng hơn code, và nó được ghi lại ở đây để lần mở rộng sau không phải đọc lại cả file mới nhận ra.

Service `createClaim` kiểm bốn điều kiện trước khi ghi: tin phải tồn tại, phải là `FOUND` ("Chỉ gửi yêu cầu nhận với tin nhặt được."), chưa `RETURNED`, và người gửi không phải người đăng tin ("Bạn là người đăng tin này nên không cần gửi yêu cầu nhận."). Rồi kiểm trùng: đã có claim nào của cùng người cho cùng món đang ở `PENDING`/`VERIFYING`/`APPROVED` chưa.

Tác dụng phụ: `Item.status` chuyển sang `CLAIMED`; thông báo tới toàn bộ `staffUserIds()` với link `/admin/claims/{id}`; thông báo tới người đăng tin nếu có; `AuditLog` action `claim.create`.

### 3.5 `decideClaimAction` và `handOverAction`

`decideClaimAction` nhận `claimId`, `decision` (`"APPROVE"` hoặc `"REJECT"`) và `reason` tuỳ chọn. Khi duyệt, `approveClaim` sinh mã 6 số và trả về; action đưa mã đó vào cả `message` lẫn `data`:

```
"Đã duyệt. Mã bàn giao là 483920. Yêu cầu học sinh đọc mã này khi tới nhận đồ."
```

Cùng lúc, thông báo gửi cho người nhận cũng chứa mã, và cờ `external: true` nên nó đi cả qua email và Telegram.

`handOverAction` nhận `claimId` và `code` phải khớp `/^\d{6}$/`. `handOver` so `claim.handoverCode !== code` và ném `ClaimError` nếu lệch. Đây là bước duy nhất làm `Item` chuyển sang `RETURNED`, và nó chạy ba lệnh trong một `$transaction`: cập nhật claim, cập nhật item nhặt được, và đóng luôn tin báo mất tương ứng nếu cặp đó đã được xác nhận (`matchesAsLost: { some: { foundItemId, status: 'CONFIRMED' } }`).

Sau transaction: `awardPoints(reporterId, 'itemReturned')` — 25 điểm, mức cao nhất — rồi thông báo cho cả hai bên, rồi `AuditLog` action `claim.handover`.

`handOverAction` revalidate năm đường dẫn, nhiều nhất trong toàn bộ hệ thống: trang claim, danh sách claim, `/tin`, `/thong-ke`, `/bang-vang`. Đúng vì một lần bàn giao đổi số liệu ở cả bốn nơi đó.

### 3.6 `decideMatchAction`

```
FormData  matchId: string, decision: "CONFIRM" | "REJECT"
Quyền     requireUser(), rồi kiểm là người trong cuộc hoặc SUPERVISOR+
```

Điều kiện quyền viết bằng ba dòng và đáng đọc kỹ:

```typescript
const isParticipant =
  match.lostItem.reporterId === user.id || match.foundItem.reporterId === user.id
if (!isParticipant && !hasRole(user, 'SUPERVISOR')) return fail(...)
```

Đây là chống IDOR ở dạng đúng: quyền được suy từ quan hệ giữa người dùng và bản ghi, chứ không từ việc người dùng có biết `matchId` hay không. Action còn kiểm `match.status !== 'SUGGESTED'` và trả "Gợi ý này đã được xử lý rồi." — chống bấm hai lần và chống replay.

Khi bác bỏ, action đếm lại số gợi ý còn sống của **cả hai** tin và trả tin về `ACTIVE` nếu không còn gì. Điều đó khiến trạng thái `MATCHED` luôn phản ánh sự thật thay vì thành một nhãn dính vĩnh viễn.

### 3.7 Nhóm auth

`signUpAction` có một chi tiết cần biết: nó `upsert` `SchoolClass` theo `className.toUpperCase()` và suy `grade` từ hai chữ số đầu, mặc định 10. Sau khi tạo user, nó gọi `signIn('credentials', ..., { redirect: false })` và nếu bước đó ném lỗi thì vẫn trả `succeed` với thông báo "Đã tạo tài khoản. Bạn đăng nhập lại giúp mình nhé." — tài khoản đã tạo xong, không có lý do gì báo thất bại.

`signInAction` chỉ trả đúng một câu khi sai: **"Email hoặc mật khẩu không đúng."** Comment đầu file giải thích: nói rõ sai cái nào tức là cho người lạ một công cụ để dò xem email nào đã có tài khoản trong trường.

`completeOnboardingAction` dùng `classNameSchema` chặt hơn `signUpAction` — bắt buộc khớp `/^(1[0-2]|[6-9])[A-Za-z]?\d{0,2}(\/\d{1,2})?$/`, tức chấp nhận `12A1`, `10B2`, `6/3`.

### 3.8 Nhóm admin

`saveLocationAction` xử lý cả tạo lẫn sửa qua sự có mặt của field `id`. Nó bắt riêng lỗi `P2002` và đổi thành thông báo về mã trùng thay vì để lỗi Prisma nổ ra. Checkbox `isActive` được ép về boolean bằng tay (`raw.isActive === 'on' || raw.isActive === 'true'`) vì HTML gửi `"on"` cho checkbox được tick và không gửi gì cả cho checkbox không tick.

`setUserRoleAction` và `toggleUserActiveAction` đều yêu cầu `ADMIN` và đều chặn thao tác lên chính mình: "Bạn không tự đổi quyền của chính mình được. Nhờ một quản trị khác làm giúp." Đây là chống tự khoá — một admin bấm nhầm và mất luôn quyền vào lại.

## 4. Route Handler

Năm file dưới `src/app/api/`. Tất cả đều đã có thật.

| Đường dẫn | Method | Quyền | Cache | Vì sao không dùng Server Action |
|---|---|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | — | — | Auth.js quy định |
| `/api/items` | GET | Không cần | `s-maxage=15, stale-while-revalidate=60` | Cần GET có cache cho cuộn vô hạn |
| `/api/export` | GET | `SUPERVISOR`+ | `no-store` | Cần header `content-disposition: attachment` |
| `/api/qr/[code]` | GET | Không cần | `max-age=31536000, immutable` | Trả `image/svg+xml`, dùng trong thẻ `<img>` |
| `/api/notifications/stream` | GET | Đăng nhập | `no-store, no-transform` | SSE cần một response mở lâu |

**`/api/auth/[...nextauth]/route.ts`** là hai dòng: `export { GET, POST } from '@/server/auth'`. Catch-all segment `[...nextauth]` gom mọi đường dẫn con — `/signin`, `/callback`, `/session`, `/csrf`, `/signout`.

**`/api/items`** kiểm rate limit trước tiên (`search`, 120 lần/phút theo IP) và trả 429 kèm header `retry-after` tính bằng giây. Rồi `itemFilterSchema.safeParse(Object.fromEntries(url.searchParams))`, trả 400 nếu sai. Trả về `{ items, nextCursor }` — đúng hình dạng của `listItems`.

**`/api/export`** nhận query `?kind=survey` hoặc mặc định là danh sách tin. Hai chi tiết đáng nhớ, cả hai được ghi trong comment đầu file. Thứ nhất, chuỗi CSV bắt đầu bằng ký tự BOM (`﻿`), nếu không thì Excel trên Windows đọc UTF-8 thành ký tự rác: "Bình nước" thành "BÃ¬nh nÆ°á»›c". Thứ hai, `csvCell` bọc trong nháy kép mọi giá trị chứa `"`, `,`, `\n`, `\r` hoặc `;`, và nhân đôi nháy kép bên trong. Dấu chấm phẩy có trong danh sách vì nhiều bản Excel tiếng Việt dùng nó làm dấu phân cách. Xuống dòng dùng `\r\n`. Giới hạn 5000 row.

**`/api/qr/[code]`** kiểm mã khớp `/^[0-9A-Z]{6,12}$/i` rồi gọi `renderQrSvg`. Cần lưu ý: hàm này **không tra database** — nó chỉ mã hoá URL `{siteConfig.url}/q/{code}` thành SVG. Nghĩa là endpoint trả về ảnh cho mọi mã đúng định dạng, kể cả mã không tồn tại. Không có dữ liệu nào rò rỉ, nhưng cần biết để không hiểu nhầm rằng có ảnh nghĩa là có mã.

Cache `max-age=31536000, immutable` đúng vì nội dung một mã QR không bao giờ đổi.

**`/api/notifications/stream`** đã phân tích ở tài liệu `02` mục 5. Điểm cần nhớ ở đây: userId lấy từ `getCurrentUser()` chứ không từ query, nên không nghe lén luồng của người khác được; và `request.signal.addEventListener('abort', cleanup)` là chỗ dọn subscriber khi tab đóng, không có nó thì `bus.ts` sẽ tích dần subscriber chết.

## 5. Gọi từ client

### 5.1 Form với `useActionState`

Đây là cách dùng chính, khớp với chữ ký `(prevState, formData)` của mọi action gắn form.

```tsx
'use client'

import { useActionState, useEffect } from 'react'
import { toast } from 'sonner'
import { createItemAction } from '@/server/actions/items'
import { idleState } from '@/server/actions/types'

export function FormBaoNhat() {
  const [state, formAction, pending] = useActionState(createItemAction, idleState)

  useEffect(() => {
    if (!state.nonce) return
    if (state.ok) toast.success(state.message)
    else if (state.message) toast.error(state.message)
  }, [state.nonce, state.ok, state.message])

  return (
    <form action={formAction} encType="multipart/form-data">
      <input name="kind" type="hidden" value="FOUND" />

      <label htmlFor="title">Tên đồ vật</label>
      <input id="title" name="title" required
             aria-invalid={Boolean(state.errors?.title)} />
      {state.errors?.title && (
        <p role="alert" className="text-red-400">{state.errors.title}</p>
      )}

      <input name="images" type="file" multiple accept="image/*" />

      <button type="submit" disabled={pending}>
        {pending ? 'Đang gửi…' : 'Đăng tin'}
      </button>
    </form>
  )
}
```

Bốn điểm cần nhớ. `idleState` là giá trị khởi tạo, không phải `null` — nhờ vậy không cần kiểm `state?.` ở mọi chỗ. `useEffect` phụ thuộc vào `state.nonce` chứ không vào `state`, để hai lần chạy cho cùng kết quả vẫn kích hoạt lại toast. `encType="multipart/form-data"` bắt buộc khi có input file. Và `state.errors` có khoá là tên field lấy từ `issue.path.join('.')` trong `zodFieldErrors`; lỗi ở cấp form (như "Hai mật khẩu không giống nhau" khi `path` rỗng) rơi vào khoá `_form`.

### 5.2 Nút bấm gọi action nhận tham số

Với những action nhận tham số trực tiếp thay vì `FormData`:

```tsx
'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { setItemStatusAction } from '@/server/actions/items'

export function NutLuuTru({ itemId }: { itemId: string }) {
  const [pending, startTransition] = useTransition()

  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setItemStatusAction(itemId, 'ARCHIVED')
          if (result.ok) toast.success(result.message)
          else toast.error(result.message ?? 'Có lỗi xảy ra.')
        })
      }
    >
      Lưu trữ tin này
    </button>
  )
}
```

`useTransition` giữ giao diện phản hồi trong lúc chờ và cho ta cờ `pending` để khoá nút — không có nó thì người dùng bấm được năm lần trước khi lần đầu xong.

### 5.3 Gọi Route Handler cho cuộn vô hạn

```tsx
const params = new URLSearchParams({ kind: 'FOUND', take: '18' })
if (cursor) params.set('cursor', cursor)

const res = await fetch(`/api/items?${params}`)
if (res.status === 429) {
  const retryAfter = res.headers.get('retry-after')
  toast.error(`Bạn tìm kiếm hơi nhanh. Thử lại sau ${retryAfter ?? 30} giây.`)
  return
}
const { items, nextCursor } = await res.json()
```

### 5.4 Nghe SSE

Mẫu thật nằm ở `src/components/layout/notification-bell.tsx`. Ba điểm cần giữ khi viết lại ở nơi khác: nghe đúng tên sự kiện `'notification'` (không phải `onmessage`, vì server gửi kèm dòng `event:`), để `onerror` rỗng vì `EventSource` tự nối lại, và luôn `source.close()` trong hàm cleanup của `useEffect` — không có dòng đó thì mỗi lần component remount sẽ mở thêm một kết nối.

## 6. Quy ước khi viết action mới

Sáu bước, theo đúng thứ tự, và thứ tự có lý do.

**Một, kiểm quyền trước tiên.** `requireUser()`, `requireStaff()` hoặc `requireRole('ADMIN')` trong khối `try`, bắt `AuthError` và trả `fail`. Không có ngoại lệ — comment đầu `actions/admin.ts` ghi rõ vì sao kể cả hàm chỉ đọc cũng phải kiểm: "một hàm chỉ đọc hôm nay có thể thành hàm ghi sau ba tháng, và người sửa nó sẽ không nhớ kiểm tra lại quyền."

**Hai, rate limit nếu action tạo dữ liệu hoặc chạm dịch vụ ngoài.** Thêm một mục vào `rules.rateLimit` ở `config/site.ts` thay vì viết số vào action.

**Ba, validate bằng Zod.** Schema đặt ở `lib/validation.ts`, không đặt trong file action. Dùng `safeParse` chứ không `parse` — `parse` ném lỗi và như vậy là vi phạm quy ước "không ném ra ngoài".

**Bốn, gọi service.** Nghiệp vụ không viết trong action. Nếu đoạn logic dài hơn mười dòng và không đụng tới `headers()` hay `revalidatePath()`, nó thuộc về `services/`.

**Năm, ghi audit nếu action đổi trạng thái quan trọng.** Thêm giá trị mới vào type `AuditAction` trước, TypeScript sẽ nhắc ở chỗ gọi.

**Sáu, revalidate mọi đường dẫn bị ảnh hưởng.** Sót một đường dẫn thì người dùng thấy dữ liệu cũ và tưởng thao tác thất bại. `handOverAction` với năm lần revalidate là mẫu tốt để đối chiếu.

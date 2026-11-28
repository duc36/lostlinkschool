# Chương 34 — Luồng claim và bàn giao: chỗ nhạy cảm nhất của hệ thống

> **Sau chương này bạn làm được gì**
> - Vẽ được máy trạng thái đầy đủ của một `Claim` và nói được vì sao mỗi mũi tên tồn tại
> - Viết bảng `ALLOWED_TRANSITIONS` cùng hàm chặn, để mọi bước đi sai bị từ chối ở server chứ không chỉ ở giao diện
> - Sinh câu hỏi xác minh từ chính dữ liệu của một item, và tránh hỏi những thứ đã hiện công khai
> - Cài đặt mã bàn giao 6 số, và nói đúng chiều đọc–gõ của nó
> - Gói nhiều thao tác database vào một `$transaction`, và chỉ ra hậu quả cụ thể nếu không gói
> - Dựng màn hình xét duyệt hai cột, đặt nút Từ chối ở nơi không gây bấm nhầm
>
> **Bạn cần có trước:** Chương 20 (auth và phân quyền), Chương 21 (Server Actions và Zod), Chương 13 (thiết kế database).   **Thời gian ước lượng:** 240 phút

Cô Hoa làm giám thị ở trường được chín năm. Trong phòng cô có một ngăn kéo gỗ, và trong ngăn kéo đó là khoảng bốn mươi món đồ: máy tính cầm tay, thẻ học sinh, chìa khoá xe, mấy cái tai nghe. Mỗi món có một mảnh giấy nhỏ ghi ngày nhặt được và tên người mang tới, nếu người đó chịu ghi.

Một buổi sáng thứ ba, hai học sinh lớp 11 cùng đứng trước bàn cô. Cả hai đều nói cái máy tính Casio màu đen trong ngăn kéo là của mình. Cả hai đều mô tả đúng: máy tính Casio, màu đen, mất tuần trước. Không ai nói dối một cách trắng trợn — rất có thể một trong hai bạn thật sự nghĩ đó là máy của mình, vì cả lớp dùng chung một model.

Cô Hoa mở nắp pin ra. Bên trong có một dòng chữ viết bằng bút bi: "12A1 - Nam". Cô hỏi cả hai: "Em có viết gì trong máy không?" Một bạn ngập ngừng, một bạn trả lời ngay: "Em viết tên em ở chỗ đậy pin ạ."

Chương này là câu chuyện đó, viết thành code. Nó là phần nhạy cảm nhất của LostLink School, vì nó quyết định món đồ về tay ai. Mọi phần khác của hệ thống hỏng thì gây phiền; phần này hỏng thì gây oan.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Khi bạn tới bưu điện nhận một gói hàng, người ta không đưa gói cho bất kỳ ai nói tên đúng. Bạn phải đưa chứng minh thư, ký vào sổ, và nhân viên phải đối chiếu. Ba bước đó không phải vì bưu điện nghi ngờ bạn — chúng là thứ bảo vệ chính bạn, ở lần sau, khi có người khác tới nhận gói của bạn. Chương này dựng lại đúng ba bước ấy trên máy tính.

---

## 34.1 Vì sao luồng này khác mọi luồng khác trong dự án

Trong ba mươi ba chương trước, mỗi tính năng đều có thể mô tả bằng một câu: người dùng bấm nút, dữ liệu thay đổi, màn hình cập nhật. Đăng tin, sửa tin, tìm kiếm, xem bản đồ — tất cả đều như vậy.

Luồng claim — yêu cầu nhận lại đồ — không như vậy, vì ba lý do.

**Lý do thứ nhất: có một tài sản thật đang bị chuyển giao.** Nếu hệ thống ghi sai một dòng trong bảng thống kê, không ai mất gì. Nếu hệ thống bàn giao nhầm một chiếc máy tính, một học sinh mất máy tính và một học sinh khác lấy được thứ không phải của mình. Không có nút Undo cho việc đó.

**Lý do thứ hai: quyết định không thuộc về máy.** Ở Chương 23 và 24, bộ matching chấm điểm hai tin giống nhau tới đâu. Máy làm việc đó rất tốt. Nhưng máy không đọc được câu "có vết xước ở góc phải" và biết chắc người viết đang nói thật. Trong LostLink, máy đối chiếu và ghi lại; con người quyết định. Đảo hai vai trò ấy là cách nhanh nhất để một hệ thống tốt gây ra hậu quả xấu.

**Lý do thứ ba: một món đồ chỉ có một chủ.** Nhiều người có thể cùng gửi yêu cầu cho một món. Khi một yêu cầu được duyệt, những yêu cầu còn lại phải đóng lại ngay lập tức, trong cùng một thao tác — không phải "một lúc sau", không phải "khi nào giám thị nhớ ra".

Ba lý do này dẫn tới ba quyết định kỹ thuật mà cả chương sẽ bàn: một **state machine** — máy trạng thái, tức bảng liệt kê những trạng thái hợp lệ và những đường đi được phép giữa chúng — chặn tường minh ở tầng server; một **transaction** gói nhiều thao tác thành một khối không thể tách rời; và một mã xác minh cuối cùng mà chỉ đúng người mới có.

---

## 34.2 Sáu trạng thái, và bản đồ đi lại giữa chúng

Một `Claim` trong LostLink có sáu trạng thái. Chúng được khai trong Prisma schema, và mọi phần còn lại của hệ thống đọc từ đúng một danh sách này.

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

  @@index([itemId])
  @@index([claimantId])
  @@index([status])
  @@map("claims")
}
```

Sáu giá trị của `ClaimStatus` là `PENDING`, `VERIFYING`, `APPROVED`, `REJECTED`, `HANDED_OVER`, `CANCELLED`. Đọc tên thôi chưa đủ; điều đáng nhớ là **ý nghĩa nghiệp vụ** của từng cái.

| Trạng thái | Nghĩa thật ngoài đời | Ai đưa nó tới đây |
|---|---|---|
| `PENDING` | Học sinh đã gửi yêu cầu, chưa ai mở ra xem | Học sinh |
| `VERIFYING` | Một giám thị đã mở ra và đang đối chiếu | Giám thị (tự động khi mở trang) |
| `APPROVED` | Giám thị tin đây là chủ thật, đã sinh mã bàn giao | Giám thị |
| `REJECTED` | Thông tin không khớp, hoặc một yêu cầu khác đã được duyệt | Giám thị, hoặc hệ thống |
| `HANDED_OVER` | Đồ đã ở trong tay chủ, mã đã được gõ đúng | Giám thị |
| `CANCELLED` | Người gửi tự rút lại | Chính người gửi |

Sơ đồ dưới đây nằm ngay trong file code thật, ở phần comment đầu file. Đặt nó ở đó chứ không ở một tài liệu riêng là có chủ đích: người sửa code sẽ đọc nó, người sửa tài liệu thì chưa chắc.

```ts
// src/server/services/claims.ts
/**
 * src/server/services/claims.ts — luồng nhận lại đồ.
 *
 * Đây là phần nhạy cảm nhất của hệ thống: nó quyết định món đồ về tay ai.
 * Vì vậy nó không tự động. Máy chỉ gợi ý và ghi lại; người quyết định là
 * giám thị, và mọi bước đều để lại dấu vết.
 *
 * Máy trạng thái:
 *
 *   PENDING ──(giám thị mở ra xem)──▶ VERIFYING
 *      │                                 │
 *      │                       ┌─────────┴─────────┐
 *      │                       ▼                   ▼
 *      │                   APPROVED             REJECTED
 *      │                       │
 *      │              (nhập đúng mã 6 số)
 *      │                       ▼
 *      └──(người nhận huỷ)──▶ CANCELLED    HANDED_OVER
 *
 * Chỉ HANDED_OVER mới làm Item chuyển sang RETURNED và mới cộng điểm.
 */
```

Cùng một bản đồ, vẽ lại bằng Mermaid cho dễ nhìn hơn:

```mermaid
stateDiagram-v2
    [*] --> PENDING: học sinh gửi yêu cầu
    PENDING --> VERIFYING: giám thị mở ra xem
    PENDING --> APPROVED: duyệt thẳng
    PENDING --> REJECTED: từ chối
    PENDING --> CANCELLED: người gửi rút lại
    VERIFYING --> APPROVED: câu trả lời khớp
    VERIFYING --> REJECTED: câu trả lời không khớp
    VERIFYING --> CANCELLED: người gửi rút lại
    APPROVED --> HANDED_OVER: gõ đúng mã 6 số
    APPROVED --> CANCELLED: người gửi rút lại
    REJECTED --> [*]
    HANDED_OVER --> [*]
    CANCELLED --> [*]
```

*Ba trạng thái ở cuối không có mũi tên đi ra. Một yêu cầu đã đóng thì đóng vĩnh viễn — muốn thử lại phải tạo yêu cầu mới, và yêu cầu mới đó có dấu thời gian riêng.*

Hai chi tiết trong bản đồ đáng dừng lại.

Thứ nhất, `PENDING` đi thẳng được tới `APPROVED` mà không cần qua `VERIFYING`. Nghe có vẻ lỏng lẻo, nhưng thực tế thì `VERIFYING` được đặt tự động khi giám thị mở trang chi tiết — nên trong đời thật gần như không bao giờ có đường đi tắt đó. Nó tồn tại để hệ thống không hỏng khi giám thị dùng một đường khác, ví dụ bấm duyệt ngay từ danh sách.

Thứ hai, `CANCELLED` nhận mũi tên từ cả ba trạng thái đang mở, kể cả `APPROVED`. Một học sinh đã được duyệt vẫn có quyền đổi ý — có thể bạn ấy tìm thấy món đồ thật của mình ở nhà. Không cho huỷ ở bước đó nghĩa là ép giám thị bàn giao một món đồ không ai muốn nhận.

> **TỪ HỆ THỐNG THẬT.** Sơ đồ ASCII bạn vừa đọc nằm ở `src/server/services/claims.ts`, dòng 1–21. Bảng trạng thái Prisma nằm ở `prisma/schema.prisma`, dòng 397–425. Khi bạn thêm một trạng thái mới, phải sửa cả hai chỗ — và nếu quên sửa comment, người sau bạn sẽ tin vào một bản đồ sai.

---

## 34.3 `ALLOWED_TRANSITIONS`: chặn tường minh thay vì tin vào giao diện

Đây là mười lăm dòng quan trọng nhất chương này.

```ts
// src/server/services/claims.ts
/** Những chuyển trạng thái được phép. Mọi bước khác bị chặn. */
const ALLOWED_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  PENDING: ['VERIFYING', 'APPROVED', 'REJECTED', 'CANCELLED'],
  VERIFYING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['HANDED_OVER', 'CANCELLED'],
  REJECTED: [],
  HANDED_OVER: [],
  CANCELLED: [],
}

function assertTransition(from: ClaimStatus, to: ClaimStatus) {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new ClaimError(`Không thể chuyển yêu cầu từ trạng thái ${from} sang ${to}.`)
  }
}
```

Kiểu `Record<ClaimStatus, ClaimStatus[]>` bắt TypeScript kiểm giúp một việc rất cụ thể: **mọi trạng thái đều phải có mặt làm key**. Thêm một trạng thái thứ bảy vào enum mà quên khai ở đây thì code không compile. Đó là loại lỗi bạn muốn gặp lúc build chứ không muốn gặp lúc một học sinh đang đứng chờ ở văn phòng.

Ba dòng cuối — `REJECTED: []`, `HANDED_OVER: []`, `CANCELLED: []` — đọc như thừa. Chúng không thừa. Một mảng rỗng là một câu khẳng định: *từ đây không đi đâu được nữa*, và câu khẳng định đó được viết ra chứ không để người đọc tự suy.

Câu hỏi thật sự là: đã có giao diện chỉ hiện đúng những nút hợp lệ rồi, sao còn phải chặn ở server?

Vì **giao diện không phải là hàng rào**. Server Action trong Next.js là một endpoint công khai. Bất kỳ ai đã đăng nhập cũng gọi thẳng được nó bằng một dòng lệnh, không cần đi qua trang web nào. Giao diện là nơi bạn giúp người dùng khỏi bấm nhầm; server là nơi bạn không cho ai làm sai. Hai việc khác nhau, và chỉ có việc thứ hai là bắt buộc.

Còn một tình huống nữa mà giao diện không cứu được, và nó xảy ra thường xuyên hơn người ta tưởng. Hai giám thị cùng mở một yêu cầu trên hai máy. Cả hai màn hình đều hiện nút "Duyệt", vì lúc tải trang thì trạng thái đúng là `VERIFYING` thật. Người thứ nhất bấm duyệt. Ba giây sau, người thứ hai bấm duyệt trên màn hình đã cũ. Nếu server không kiểm tra lại, yêu cầu bị duyệt hai lần và sinh ra hai mã bàn giao khác nhau — mã thứ hai ghi đè mã thứ nhất, còn học sinh thì đang cầm mã thứ nhất trong tay.

Với `assertTransition`, lần bấm thứ hai gặp trạng thái hiện tại là `APPROVED`, tra bảng thấy `APPROVED` không đi tới `APPROVED` được, và ném ra `ClaimError` với một câu tiếng Việt đọc được.

> **ĐÁNH ĐỔI.** Bảng transition tường minh khiến mỗi lần thêm một bước nghiệp vụ, bạn phải sửa bảng — có cảm giác phiền. Cái giá của cách ngược lại, tức để mỗi hàm tự kiểm tra `if (claim.status !== 'X') return`, là quy tắc bị rải khắp file và không ai đọc được toàn cảnh. Khi luồng chỉ có hai trạng thái, cách rải rác vẫn ổn. Từ bốn trạng thái trở lên, bảng tập trung rẻ hơn hẳn. LostLink có sáu.

> **CHẾ ĐỘ HỎNG.** Bạn thêm trạng thái `ON_HOLD` vào enum `ClaimStatus` trong `schema.prisma`, chạy migration, rồi chạy `npm run dev`. Terminal in ra: `Property 'ON_HOLD' is missing in type ... but required in type 'Record<ClaimStatus, ClaimStatus[]>'`. Đừng chữa bằng cách đổi `Record` thành `Partial<Record<...>>` — làm vậy là tắt đúng cái đèn báo bạn vừa lắp. Mở `claims.ts`, thêm dòng `ON_HOLD: [...]`, và quyết định rõ ràng nó đi được tới đâu.

---

## 34.4 `createClaim`: bảy bước, và mỗi bước chặn một kiểu sai

Hàm tạo yêu cầu dài hơn bạn tưởng, vì phần lớn thân hàm là kiểm tra chứ không phải ghi dữ liệu. Đọc từng cụm.

```ts
// src/server/services/claims.ts
/** Tạo yêu cầu nhận đồ. */
export async function createClaim(input: {
  itemId: string
  claimantId: string
  message?: string | null
  answers: Array<{ question: string; answer: string }>
  evidenceUrls?: string[]
}) {
  const item = await db.item.findUnique({
    where: { id: input.itemId },
    select: { id: true, publicId: true, title: true, kind: true, status: true, reporterId: true },
  })
  if (!item) throw new ClaimError('Không tìm thấy tin này.')
  if (item.kind !== 'FOUND') throw new ClaimError('Chỉ gửi yêu cầu nhận với tin nhặt được.')
  if (item.status === 'RETURNED') throw new ClaimError('Món đồ này đã được trả cho chủ.')
  if (item.reporterId === input.claimantId) {
    throw new ClaimError('Bạn là người đăng tin này nên không cần gửi yêu cầu nhận.')
  }

  const existing = await db.claim.findFirst({
    where: {
      itemId: input.itemId,
      claimantId: input.claimantId,
      status: { in: ['PENDING', 'VERIFYING', 'APPROVED'] },
    },
    select: { id: true },
  })
  if (existing) throw new ClaimError('Bạn đã gửi yêu cầu cho món đồ này và nó đang được xử lý.')

  const claim = await db.claim.create({
    data: {
      itemId: input.itemId,
      claimantId: input.claimantId,
      message: input.message || null,
      answers: input.answers,
      evidenceUrls: input.evidenceUrls ?? [],
    },
    select: { id: true, itemId: true },
  })

  await db.item.update({ where: { id: item.id }, data: { status: 'CLAIMED' } })
```

**Bốn dòng `if` đầu tiên** là bốn kiểu sai khác nhau, và mỗi câu lỗi được viết cho học sinh đọc chứ không cho lập trình viên debug. `item.kind !== 'FOUND'` chặn việc gửi yêu cầu nhận một tin *báo mất* — nghe vô lý nhưng người dùng bấm nhầm nút suốt, nhất là trên điện thoại. `item.reporterId === input.claimantId` chặn chính người đăng tin tự nhận đồ của mình; không phải vì nghi ngờ, mà vì luồng đó không có ý nghĩa và sẽ làm rối bảng thống kê.

**Truy vấn `existing`** chặn gửi trùng. Chú ý danh sách trạng thái: chỉ ba trạng thái đang mở mới tính. Một người từng bị từ chối vẫn được gửi lại — có thể lần này bạn ấy nhớ ra chi tiết còn thiếu. Nếu liệt kê cả `REJECTED` vào đây, một lần từ chối sẽ khoá vĩnh viễn, và đó là hình phạt nặng cho một câu trả lời viết vội.

**`db.claim.create`** ghi cả `answers` — một cột `Json` chứa mảng cặp câu hỏi–câu trả lời. Lưu cả câu hỏi cùng câu trả lời chứ không chỉ lưu câu trả lời, vì bộ câu hỏi được sinh động theo dữ liệu của item và có thể đổi sau này. Không lưu câu hỏi thì sáu tháng sau, đọc lại nhật ký, không ai biết học sinh đang trả lời cái gì.

**`db.item.update` đặt item sang `CLAIMED`** để nó rời khỏi feed công khai. Món đồ đang có người xin nhận thì không nên hiện như thứ còn đang chờ chủ.

Phần còn lại của hàm là thông báo và audit.

```ts
// src/server/services/claims.ts
  const claimant = await db.user.findUnique({
    where: { id: input.claimantId },
    select: { name: true, class: { select: { name: true } } },
  })

  await notifyMany(await staffUserIds(), {
    type: 'CLAIM_REQUESTED',
    title: 'Có yêu cầu nhận lại đồ mới',
    body: `${claimant?.name ?? 'Một học sinh'}${
      claimant?.class ? ` (${claimant.class.name})` : ''
    } cho rằng "${item.title}" (${item.publicId}) là của mình.`,
    url: `/admin/claims/${claim.id}`,
  })

  if (item.reporterId) {
    await notify({
      userId: item.reporterId,
      type: 'CLAIM_REQUESTED',
      title: 'Có người nhận là chủ món đồ bạn nhặt được',
      body: `Giám thị sẽ xác minh trước khi bàn giao "${item.title}".`,
      url: `/tin/${item.publicId}`,
    })
  }

  await audit({
    actorId: input.claimantId,
    action: 'claim.create',
    entity: 'Claim',
    entityId: claim.id,
    after: { itemId: item.id, itemPublicId: item.publicId },
  })

  return claim
}
```

Ba nhóm người được báo, và mỗi nhóm nhận một nội dung khác: giám thị nhận link tới màn hình xử lý; người nhặt được nhận một câu trấn an rằng sẽ có người kiểm tra trước khi trao. Người gửi yêu cầu không nhận thông báo ở bước này — họ vừa bấm nút xong, họ biết rồi.

`audit(...)` là dòng cuối, và nó không được phép làm hỏng gì. Chương 40 sẽ nói kỹ về nhật ký; ở đây chỉ cần biết rằng mọi bước trong luồng claim đều để lại một dòng có dấu thời gian, và đó là thứ trả lời được câu hỏi "ai duyệt cái này" sau ba tháng.

> **DỪNG LẠI VÀ THỬ.** Mở `src/server/services/claims.ts`, đổi tạm dòng `status: { in: ['PENDING', 'VERIFYING', 'APPROVED'] }` trong truy vấn `existing` thành `status: { in: ['PENDING'] }`. Chạy `npm run dev`, đăng nhập bằng tài khoản học sinh trong seed, gửi hai yêu cầu liên tiếp cho cùng một món đồ đã ở trạng thái `VERIFYING`. Bạn sẽ tạo được hai claim trùng. Nhìn màn hình admin lúc đó — hai dòng giống hệt nhau, cùng một người, cùng một món. Rồi trả lại code như cũ. Năm phút này đáng giá hơn một đoạn giải thích dài.

---

## 34.5 Câu hỏi xác minh sinh ra từ dữ liệu, không viết cứng

Cô Hoa mở nắp pin. Đó là câu hỏi hay, vì nó hỏi về thứ **không nhìn thấy từ bên ngoài**. Một danh sách câu hỏi viết cứng trong code không làm được việc đó, vì nó không biết món đồ đang xét là cái gì.

```ts
// src/server/services/items.ts
/**
 * Câu hỏi xác minh khi có người nhận là chủ món đồ.
 *
 * Sinh từ chính dữ liệu của tin: hỏi những thứ chỉ chủ thật mới trả lời được,
 * và cố ý **không** hỏi những thứ đã hiện công khai trên trang.
 */
export function buildVerificationQuestions(item: {
  category: Category
  colorTag: ColorTag | null
  brand: string | null
  isSensitive: boolean
}): string[] {
  const questions = [
    'Mô tả một đặc điểm riêng của món đồ mà người khác nhìn qua sẽ không thấy (vết xước, hình dán, chữ viết bên trong…).',
    'Bạn mất món đồ này vào lúc nào và ở đâu?',
  ]

  if (!item.colorTag) questions.push('Món đồ có màu gì?')
  if (!item.brand && (item.category === 'CALCULATOR' || item.category === 'ELECTRONICS')) {
    questions.push('Món đồ thuộc hãng nào, model gì?')
  }
  if (item.category === 'BAG') questions.push('Trong cặp/túi có những gì?')
  if (item.category === 'WALLET' || item.category === 'CARD_ID') {
    questions.push('Trong ví/giấy tờ có tên ai, số thẻ mấy số cuối?')
  }
  if (item.category === 'BOTTLE') questions.push('Bình có nắp kiểu gì, còn nước bên trong không?')

  return questions
}
```

Đọc kỹ bốn điều kiện `if`, bạn sẽ thấy một quy tắc chạy xuyên suốt: **chỉ hỏi khi thông tin đó chưa hiện công khai.**

`if (!item.colorTag)` — chỉ hỏi màu khi người đăng *chưa* chọn màu. Nếu tin đã ghi "màu đen" ngay trên trang, hỏi lại màu là tặng không câu trả lời cho bất kỳ ai đọc trang. Cùng logic với `!item.brand` cho máy tính và đồ điện tử.

Ba điều kiện còn lại đi theo hướng khác: chúng thêm câu hỏi *sâu hơn* cho những loại đồ mà bên trong khác bên ngoài. Cặp thì hỏi bên trong có gì. Ví và giấy tờ thì hỏi tên và mấy số cuối. Bình nước thì hỏi kiểu nắp — nghe buồn cười, nhưng ba mươi cái bình nước trong ngăn kéo giống hệt nhau ở mặt ngoài và khác nhau ở cái nắp.

Hai câu hỏi mở đầu luôn có mặt, và câu đầu tiên là câu quan trọng nhất: "một đặc điểm riêng mà người khác nhìn qua sẽ không thấy". Câu đó chính là nắp pin của cô Hoa.

Ở màn hình xét duyệt, giám thị được nhắc đúng cách đọc những câu trả lời này:

```tsx
// src/app/admin/claims/[id]/page.tsx
          <Card className="p-5">
            <h3 className="text-sm font-semibold">Câu trả lời của người xin nhận</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
              So từng câu với mô tả và với món đồ thật đang cầm trên tay. Một câu đúng chi tiết mà
              tin gốc không hề nhắc tới là bằng chứng mạnh nhất.
            </p>
```

Câu cuối là toàn bộ triết lý của bước xác minh, gói trong một dòng: bằng chứng mạnh nhất không phải là trả lời đúng thứ đã viết trên trang, mà là trả lời đúng thứ **không** có trên trang.

> **ĐÁNH ĐỔI.** Câu trả lời không được so tự động, và đó là lựa chọn có ý thức. Máy hoàn toàn so được chuỗi, thậm chí so được bằng mô hình ngôn ngữ. Nhưng "vết xước ở góc phải" và "vết xước ở góc trái" chỉ khác nhau một chữ, còn hậu quả thì khác nhau hoàn toàn. Cái giá của việc để người đọc là giám thị phải mất thêm ba mươi giây mỗi yêu cầu. Cái giá của việc để máy đọc là một ngày nào đó máy trao nhầm đồ và không ai giải thích được vì sao.

> **TỪ HỆ THỐNG THẬT.** Hộp thoại gửi yêu cầu nằm ở `src/components/item/claim-dialog.tsx`. Nó nhận `questions: string[]` từ trang chi tiết item (`src/app/(app)/tin/[id]/page.tsx`, dòng 344), render mỗi câu thành một cặp `input hidden name="question[]"` và một `Textarea name="answer[]"`. Hai mảng song song đó được ghép lại theo chỉ số ở Server Action — kỹ thuật sẽ nói ở mục 34.10.

---

## 34.6 Duyệt, và mã bàn giao 6 số

Đây là chỗ nhiều người học đặt câu hỏi đúng: đã duyệt rồi thì đưa đồ thôi, sinh thêm một mã sáu số để làm gì?

Đọc comment thật trong code trước:

```ts
// src/server/services/claims.ts
/**
 * Duyệt yêu cầu. Sinh mã bàn giao 6 số và gửi cho người nhận.
 *
 * Mã này là bước xác minh cuối: người nhận đọc mã cho giám thị, giám thị gõ
 * vào hệ thống. Không có mã thì không có bàn giao, kể cả khi đã duyệt — nhờ
 * vậy một người đứng cạnh nghe lỏm tên món đồ cũng không nhận thay được.
 */
```

Chiều đọc–gõ là điểm mấu chốt, và nó rất dễ làm ngược.

**Cách đúng:** hệ thống gửi mã cho học sinh qua thông báo. Học sinh tới văn phòng, **đọc mã** cho giám thị. Giám thị **gõ mã** vào máy. Nếu khớp, đồ được trao.

**Cách sai:** giám thị đọc mã trên màn hình lên, hỏi học sinh "mã của em có phải 481902 không?". Học sinh gật đầu. Xong.

Cách sai không xác minh được gì cả, vì người trả lời chỉ cần nói "vâng". Toàn bộ giá trị của mã nằm ở chỗ **thông tin đi từ phía cần chứng minh sang phía kiểm tra**, chứ không ngược lại. Chính vì thế giao diện có một dòng nhắc rất thẳng ngay trên ô nhập:

```tsx
// src/components/admin/claim-decision-panel.tsx
          <label htmlFor="handover-code" className="block text-sm font-medium">
            Nhập mã học sinh đọc cho bạn
          </label>
          <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
            Đừng đọc mã ra trước. Để học sinh đọc, bạn gõ vào đây. Đó là cả điểm của bước này.
          </p>
```

Mã được sinh bởi một hàm nhỏ trong `lib/ids.ts`:

```ts
// src/lib/ids.ts
const nanoHandover = customAlphabet('0123456789', 6)

/**
 * Mã bàn giao 6 chữ số. Người nhận đọc mã này cho giám thị để nhận đồ,
 * giám thị nhập vào hệ thống rồi mới trao đồ.
 */
export function newHandoverCode(): string {
  return nanoHandover()
}
```

Sáu chữ số, chỉ chữ số, không chữ cái. Lý do rất đời thường: mã này được **đọc thành tiếng** trong một hành lang ồn. Chữ số tiếng Việt đọc lên không lẫn vào nhau; chữ cái thì "B" và "P", "S" và "X" lẫn liên tục. Bàn phím điện thoại cũng bật được chế độ số, nên `inputMode="numeric"` cho ô nhập là bàn phím số to.

Một triệu tổ hợp cho sáu chữ số nghe không nhiều. Nó đủ, vì đây không phải mật khẩu chống tấn công tự động — nó là mã dùng một lần, trong một cửa sổ vài giờ, cho một món đồ cụ thể, và người đoán sai phải đứng trước mặt giám thị mà đoán.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Giống mã ngân hàng gửi về điện thoại khi bạn chuyển tiền. Ngân hàng đã biết bạn là ai, đã cho bạn đăng nhập rồi, vẫn gửi thêm sáu chữ số. Sáu chữ số ấy không chứng minh bạn là chủ tài khoản — nó chứng minh **người đang đứng đây** cầm đúng cái điện thoại của chủ tài khoản. Mã bàn giao ở LostLink làm y hệt: nó không chứng minh bạn mô tả đúng món đồ, nó chứng minh người đang đứng trước mặt giám thị chính là người đã được duyệt.

---

## 34.7 Duyệt một yêu cầu là từ chối những yêu cầu còn lại

Quay lại hai bạn học sinh đầu chương. Khi cô Hoa quyết định trao máy cho một người, yêu cầu của người kia phải đóng lại — ngay lúc đó, không phải sau đó.

```ts
// src/server/services/claims.ts
export async function approveClaim(claimId: string, staffId: string) {
  const claim = await db.claim.findUnique({
    where: { id: claimId },
    select: {
      id: true,
      status: true,
      claimantId: true,
      item: { select: { id: true, publicId: true, title: true, storageState: true } },
    },
  })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  assertTransition(claim.status, 'APPROVED')

  const code = newHandoverCode()

  await db.$transaction([
    db.claim.update({
      where: { id: claimId },
      data: {
        status: 'APPROVED',
        handoverCode: code,
        reviewedById: staffId,
        reviewedAt: new Date(),
      },
    }),
    // Mọi yêu cầu khác cho cùng món đồ bị từ chối: một món đồ chỉ có một chủ.
    db.claim.updateMany({
      where: {
        itemId: claim.item.id,
        id: { not: claimId },
        status: { in: ['PENDING', 'VERIFYING'] },
      },
      data: {
        status: 'REJECTED',
        rejectionReason: 'Một yêu cầu khác đã được duyệt cho món đồ này.',
        reviewedById: staffId,
        reviewedAt: new Date(),
      },
    }),
  ])
```

`db.$transaction([...])` nhận một mảng thao tác và chạy chúng như **một khối duy nhất**: hoặc tất cả cùng được ghi, hoặc không cái nào được ghi. Không có trạng thái ở giữa.

Hình dung điều gì xảy ra nếu viết hai lệnh rời nhau, và server bị ngắt giữa chừng — deploy mới, hết bộ nhớ, mất điện. Lệnh thứ nhất đã chạy: yêu cầu A thành `APPROVED` và có mã. Lệnh thứ hai chưa chạy: yêu cầu B vẫn là `VERIFYING`. Ngày hôm sau một giám thị khác mở B ra, thấy nó đang chờ, và duyệt nốt. Bây giờ có hai người cùng cầm hai mã hợp lệ cho một chiếc máy tính.

Với `$transaction`, tình huống đó không tồn tại. Server ngắt giữa chừng thì database quay về nguyên trạng, yêu cầu A cũng chưa được duyệt, và giám thị mở lại thấy đúng cảnh cũ.

Chú ý điều kiện lọc trong `updateMany`: chỉ những yêu cầu đang ở `PENDING` hoặc `VERIFYING` mới bị chuyển sang `REJECTED`. Một yêu cầu đã `CANCELLED` từ hôm qua không bị ghi đè lý do, và một yêu cầu đã `REJECTED` cũng vậy. Ghi đè trạng thái cuối của một bản ghi đã đóng là cách làm hỏng lịch sử.

Câu `rejectionReason` được viết sẵn — "Một yêu cầu khác đã được duyệt cho món đồ này." — vì học sinh bị từ chối sẽ đọc chính câu đó. Nó nói rõ *vì sao*, và nó không ám chỉ rằng bạn ấy nói dối.

Màn hình admin còn cảnh báo trước khi giám thị bấm, chứ không để họ phát hiện sau:

```tsx
// src/app/admin/claims/[id]/page.tsx
      {otherClaims > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/8 px-5 py-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-semibold">
              Còn {otherClaims} người nữa cũng nhận là chủ món đồ này
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
              Đọc hết các yêu cầu trước khi duyệt. Duyệt một yêu cầu sẽ tự động từ chối những yêu
              cầu còn lại cho cùng món đồ.
            </p>
          </div>
        </div>
      )}
```

Phần đuôi của `approveClaim` gửi mã cho học sinh và ghi nhật ký:

```ts
// src/server/services/claims.ts
  await notify({
    userId: claim.claimantId,
    type: 'CLAIM_APPROVED',
    title: 'Yêu cầu nhận đồ của bạn đã được duyệt',
    body: `Đọc mã ${code} cho giám thị để nhận "${claim.item.title}". Mã chỉ dùng được một lần.`,
    url: `/toi/yeu-cau/${claimId}`,
    external: true,
  })

  await audit({
    actorId: staffId,
    action: 'claim.approve',
    entity: 'Claim',
    entityId: claimId,
    after: { itemPublicId: claim.item.publicId },
  })

  return { code }
}
```

`external: true` bật thêm email và Telegram cho thông báo này — Chương 37 sẽ nói cờ đó làm gì. Ở đây chỉ cần thấy vì sao: mã bàn giao là thứ học sinh cần khi *không* đang mở trang web, nên nó phải tới được điện thoại của bạn ấy.

Câu "Mã chỉ dùng được một lần" nằm ngay trong nội dung thông báo. Nó vừa là hướng dẫn vừa là lời nhắc đừng gửi mã cho bạn bè nhận hộ.

---

## 34.8 Bàn giao: ba thao tác phải cùng thành công hoặc cùng thất bại

Hàm `handOver` là bước duy nhất làm món đồ đổi trạng thái sang "đã trả", và cũng là bước duy nhất cộng điểm. Nó gọn nhưng dày.

```ts
// src/server/services/claims.ts
/**
 * Bàn giao thật: giám thị nhập mã người nhận đọc. Đây là bước duy nhất làm
 * Item chuyển sang RETURNED và cộng điểm cho người nhặt được.
 */
export async function handOver(claimId: string, staffId: string, code: string) {
  const claim = await db.claim.findUnique({
    where: { id: claimId },
    select: {
      id: true,
      status: true,
      handoverCode: true,
      claimantId: true,
      item: { select: { id: true, publicId: true, title: true, reporterId: true } },
    },
  })
  if (!claim) throw new ClaimError('Không tìm thấy yêu cầu.')
  assertTransition(claim.status, 'HANDED_OVER')
  if (!claim.handoverCode || claim.handoverCode !== code) {
    throw new ClaimError('Mã bàn giao không đúng. Yêu cầu người nhận đọc lại mã trong thông báo.')
  }

  const now = new Date()

  await db.$transaction([
    db.claim.update({
      where: { id: claimId },
      data: { status: 'HANDED_OVER', handedOverAt: now, reviewedById: staffId },
    }),
    db.item.update({
      where: { id: claim.item.id },
      data: {
        status: 'RETURNED',
        storageState: 'RETURNED',
        resolvedAt: now,
        returnedToId: claim.claimantId,
      },
    }),
    // Tin báo mất tương ứng, nếu đã được xác nhận ghép nối, cũng đóng luôn.
    db.item.updateMany({
      where: {
        kind: 'LOST',
        status: { in: ['ACTIVE', 'MATCHED', 'CLAIMED'] },
        matchesAsLost: { some: { foundItemId: claim.item.id, status: 'CONFIRMED' } },
      },
      data: { status: 'RETURNED', resolvedAt: now, returnedToId: claim.claimantId },
    }),
  ])
```

Ba thao tác trong `$transaction`, và mỗi thao tác giữ một mảnh của cùng một sự thật ngoài đời: *món đồ đã về tay chủ lúc `now`*.

**Thao tác một** đóng chính yêu cầu và ghi thời điểm bàn giao.

**Thao tác hai** đóng tin nhặt được: `status` thành `RETURNED`, `storageState` thành `RETURNED` (không còn nằm trong ngăn kéo văn phòng nữa), `resolvedAt` ghi mốc thời gian mà trang thống kê dùng để tính thời gian xử lý trung bình, và `returnedToId` ghi đồ về tay ai.

**Thao tác ba** đóng cả **tin báo mất** ở phía bên kia, nếu hai tin đã được xác nhận là một cặp. Đây là chi tiết dễ bỏ sót nhất. Không có nó, học sinh mất máy tính đã nhận lại máy rồi mà tin báo mất của bạn ấy vẫn nằm trong feed, vẫn nhận gợi ý ghép nối, vẫn được đếm vào ô "đang tìm" ở trang thống kê.

Bây giờ thử tưởng tượng ba thao tác này chạy rời nhau và hỏng ở giữa. Hỏng sau thao tác một: claim đã đóng, nhưng item vẫn hiện là đang chờ chủ trong feed — và không còn yêu cầu nào mở để ai đó xử lý tiếp. Hỏng sau thao tác hai: item đã trả, tin báo mất vẫn đang tìm, hệ thống vẫn gửi gợi ý cho một cặp đã xong. Cả hai trạng thái nửa vời đó đều không có nút nào sửa được từ giao diện; phải vào database sửa tay.

Chỉ với ba dòng `db.$transaction([...])` bao quanh, tất cả biến mất. Đó là toàn bộ lý do transaction tồn tại: **giữ cho database không bao giờ ở giữa hai sự thật.**

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Chuyển tiền giữa hai tài khoản có hai việc: trừ ở tài khoản A, cộng vào tài khoản B. Nếu điện mất giữa hai việc đó và ngân hàng không có cơ chế gói chúng lại, tiền biến mất khỏi thế giới. Transaction là lời hứa của database rằng chuyện đó không xảy ra: hoặc cả hai cùng ghi, hoặc mọi thứ quay về như chưa từng bắt đầu.

> **CHẾ ĐỘ HỎNG.** Bạn gõ mã sai một chữ số. Server ném `ClaimError('Mã bàn giao không đúng...')`, Server Action bắt lại và trả về state lỗi, `sonner` hiện toast đỏ. Không có gì bị ghi vào database — đúng như mong đợi, vì `assertTransition` và phép so mã đều chạy **trước** `$transaction`. Nếu bạn thấy trạng thái thay đổi dù mã sai, nghĩa là ai đó đã chuyển phép so mã xuống sau khối transaction. Thứ tự trong hàm này không phải ngẫu nhiên: kiểm tra hết rồi mới ghi.

---

## 34.9 Cộng điểm chỉ ở bước cuối, và nói rõ vì sao

Ngay sau khối transaction:

```ts
// src/server/services/claims.ts
  if (claim.item.reporterId) {
    await awardPoints(claim.item.reporterId, 'itemReturned', claim.item.id)
    await notify({
      userId: claim.item.reporterId,
      type: 'ITEM_RETURNED',
      title: 'Món đồ bạn nhặt được đã về đúng tay chủ',
      body: `"${claim.item.title}" đã được bàn giao. Cảm ơn bạn — bạn vừa được cộng điểm việc tốt.`,
      url: `/tin/${claim.item.publicId}`,
      external: true,
    })
  }
```

Người được cộng điểm là `claim.item.reporterId` — **người nhặt được**, không phải người nhận lại. Nhận lại đồ của mình không phải việc tốt; nhặt được đồ của người khác và mang tới nơi trả lại thì là.

Và điểm được cộng ở **bước cuối**, không phải lúc đăng tin. Chương 38 sẽ bàn kỹ thang điểm; ở đây chỉ cần thấy hệ quả trong luồng: một người đăng mười tin nhặt được nhưng chưa món nào tới tay chủ thì vẫn chỉ có điểm đăng tin. Điểm lớn nằm ở chỗ khó, và chỗ khó là mang đồ tới văn phòng rồi chờ tới lúc bàn giao xong.

Chú ý `awardPoints` được gọi **ngoài** `$transaction`. Đó là lựa chọn có ý thức: nếu ghi điểm hỏng vì một lý do nào đó, việc trả đồ vẫn phải được ghi nhận. Món đồ đã ở trong tay chủ rồi — sự thật ngoài đời đã xảy ra, database không được phép giả vờ là chưa. Điểm thì sửa lại được sau; trạng thái bàn giao thì không.

---

## 34.10 Server Action chỉ làm ba việc

Nghiệp vụ nằm hết ở `services/claims.ts`. Tầng Server Action mỏng có chủ đích, và comment đầu file nói thẳng điều đó:

```ts
// src/server/actions/claims.ts
'use server'

/**
 * src/server/actions/claims.ts — Server Action cho luồng nhận lại đồ.
 *
 * Mọi hàm ở đây chỉ làm ba việc: kiểm tra quyền, gọi service, rồi revalidate
 * đường dẫn bị ảnh hưởng. Nghiệp vụ nằm hết ở `services/claims.ts`.
 */
```

Ba việc đó nhìn rõ nhất ở `handOverAction`:

```ts
// src/server/actions/claims.ts
/** Bàn giao: giám thị nhập mã 6 số. */
export async function handOverAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let staff
  try {
    staff = await requireStaff()
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }

  const parsed = handoverSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Mã bàn giao không hợp lệ.', zodFieldErrors(parsed.error))

  try {
    await handOver(parsed.data.claimId, staff.id, parsed.data.code)
    revalidatePath(`/admin/claims/${parsed.data.claimId}`)
    revalidatePath('/admin/claims')
    revalidatePath('/tin')
    revalidatePath('/thong-ke')
    revalidatePath('/bang-vang')
    return succeed('Đã bàn giao. Món đồ được đánh dấu là đã trả về đúng chủ.')
  } catch (error) {
    if (error instanceof ClaimError) return fail(error.message)
    throw error
  }
}
```

`requireStaff()` là câu lệnh đầu tiên của thân hàm, trước mọi thứ khác. Không phải sau khi đọc claim, không phải sau khi validate — đầu tiên. Đọc dữ liệu trước rồi mới kiểm quyền là đã để lộ thông tin cho người không có quyền, kể cả khi cuối cùng bạn từ chối họ.

`handoverSchema` là Zod schema, và nó bắt đúng hình dạng của mã:

```ts
// src/lib/validation.ts
export const handoverSchema = z.object({
  claimId: z.string().min(1),
  code: z.string().trim().regex(/^\d{6}$/, 'Mã bàn giao gồm đúng 6 chữ số.'),
})
```

Năm lời gọi `revalidatePath` ở cuối là danh sách những trang có số liệu vừa thay đổi: màn hình chi tiết, danh sách yêu cầu, feed tin, trang thống kê, và bảng vàng. Quên một trang nào trong số đó thì giám thị bàn giao xong, mở bảng vàng ra và thấy điểm cũ — rồi tưởng hệ thống hỏng.

Khối `try/catch` chỉ bắt đúng hai loại lỗi đã biết tên, `AuthError` và `ClaimError`, còn lại `throw error` để nguyên. Bắt hết mọi exception rồi trả `error.message` ra màn hình là thói quen nguy hiểm: thông báo lỗi của Prisma có thể chứa tên table và tên column, và đó là bản đồ miễn phí cho người muốn dò hệ thống.

Còn một chi tiết đáng học ở `createClaimAction` — cách ghép hai mảng song song từ form:

```ts
// src/server/actions/claims.ts
  const questions = formData.getAll('question[]').map(String)
  const answers = formData.getAll('answer[]').map(String)
  const raw = formDataToObject(formData)

  const parsed = claimSchema.safeParse({
    itemId: raw.itemId,
    message: raw.message,
    evidenceUrls: [],
    answers: questions.map((question, index) => ({
      question,
      answer: answers[index] ?? '',
    })),
  })
```

`formData.getAll('answer[]')` trả về **mọi** giá trị mang tên đó, theo đúng thứ tự chúng xuất hiện trong HTML. Cặp `question[]` và `answer[]` được render cạnh nhau trong cùng một vòng lặp, nên chỉ số thứ *i* của hai mảng luôn thuộc về nhau. Đây là kỹ thuật form thuần, không cần JavaScript, và nó chạy được cả khi trình duyệt tắt JavaScript.

---

## 34.11 Màn hình xét duyệt: bằng chứng bên trái, quyết định bên phải

Bố cục trang admin không phải chuyện thẩm mỹ. Nó là câu trả lời cho ba câu hỏi mà giám thị hỏi theo đúng thứ tự đó:

```tsx
// src/app/admin/claims/[id]/page.tsx
/**
 * src/app/admin/claims/[id]/page.tsx — màn hình xét duyệt một yêu cầu.
 *
 * Đây là màn hình quan trọng nhất của cả hệ thống với giám thị. Nó phải trả
 * lời được ba câu, theo đúng thứ tự đó, mà không phải cuộn đi cuộn lại:
 *
 *   1. Món đồ này trông thế nào, và người đăng đã mô tả những gì?
 *   2. Người xin nhận trả lời ra sao, có khớp không?
 *   3. Tôi bấm gì bây giờ?
 *
 * Vì vậy bố cục là hai cột: bên trái là **bằng chứng**, bên phải là **quyết
 * định**. Không trộn lẫn hai thứ đó vào nhau.
 */
```

Tỷ lệ hai cột được đặt trong một dòng Tailwind:

```tsx
// src/app/admin/claims/[id]/page.tsx
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
```

Cột trái rộng hơn cột phải, vì bằng chứng cần chỗ: ảnh món đồ, mô tả của người đăng, dấu hiệu riêng, vị trí, thời điểm, rồi tới câu trả lời xác minh. Cột phải là hồ sơ người xin nhận và bảng nút.

Cột phải còn `sticky`:

```tsx
// src/app/admin/claims/[id]/page.tsx
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
```

Giám thị cuộn cột trái để đọc hết bằng chứng; bảng nút đứng yên trong tầm mắt. Không có `sticky`, người ta đọc xong ở cuối trang rồi phải cuộn ngược lên để bấm — và trong lúc cuộn ngược, họ quên mất mình vừa đọc gì.

Một chi tiết đắt nữa nằm ở cột phải: hồ sơ người xin nhận có đếm số yêu cầu đã gửi, và một dòng cảnh báo được viết rất cẩn thận.

```tsx
// src/app/admin/claims/[id]/page.tsx
            {claim.claimant._count.claims > 5 && (
              <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
                Bạn này đã gửi khá nhiều yêu cầu. Không nhất thiết là dấu hiệu xấu, nhưng đáng xem
                lại lịch sử trước khi duyệt.
              </p>
            )}
```

"Không nhất thiết là dấu hiệu xấu" — sáu chữ đó là phần quan trọng nhất của cả khối. Một học sinh hay mất đồ cũng hay gửi yêu cầu. Nếu hệ thống chỉ hiện con số kèm màu vàng cảnh báo mà không nói câu này, giám thị sẽ đọc nó thành "hệ thống nghi bạn này", và một bạn hay quên sẽ bị đối xử như một người gian dối.

Cuối cùng, trang này còn tự động chuyển trạng thái ngay khi mở:

```tsx
// src/app/admin/claims/[id]/page.tsx
  // Mở trang này = tiếp nhận yêu cầu. Chuyển PENDING sang VERIFYING để người
  // khác biết đã có người đang xử lý, tránh hai giám thị làm trùng nhau.
  if (claim.status === 'PENDING') {
    await startVerifying(claim.id, staff.id).catch(() => {})
  }
```

`.catch(() => {})` nuốt lỗi có chủ đích: nếu hai giám thị cùng mở trang trong cùng một giây, một trong hai lời gọi sẽ gặp trạng thái đã đổi. Không sao — cả hai vẫn xem được trang. Một lỗi ở bước đánh dấu "đang xử lý" không đáng làm hỏng việc đọc.

---

## 34.12 Vì sao nút Từ chối không đặt cạnh nút Duyệt cùng cỡ

Đây là mục ngắn nhất chương và cũng là mục nhiều người bỏ qua nhất.

```tsx
// src/components/admin/claim-decision-panel.tsx
/**
 * src/components/admin/claim-decision-panel.tsx — ba nút quyết định của giám thị.
 *
 * Bố cục thay đổi theo trạng thái, và đó là chủ đích: ở mỗi thời điểm chỉ hiện
 * đúng những hành động hợp lệ. Máy trạng thái ở `services/claims.ts` cũng chặn
 * các bước sai, nhưng chặn ở giao diện thì người dùng không bao giờ gặp lỗi.
 *
 * Nút "Từ chối" cố ý không phải nút màu đỏ to đặt cạnh nút "Duyệt". Hai hành
 * động ngược nhau đặt sát nhau, cùng kích cỡ, là công thức gây bấm nhầm.
 */
```

Ở trạng thái `PENDING` hoặc `VERIFYING`, panel render như sau: một nút "Duyệt và sinh mã bàn giao" cao 48px, chiếm hết chiều ngang, nền gradient. Bên dưới nó là **một dòng chữ** — không phải nút:

```tsx
// src/components/admin/claim-decision-panel.tsx
          <motion.button
            key="reject-trigger"
            type="button"
            onClick={() => setRejecting(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full rounded-xl px-4 py-2.5 text-sm text-[var(--fg-muted)] transition-colors hover:bg-red-500/10 hover:text-red-300"
          >
            Thông tin không khớp — từ chối yêu cầu
          </motion.button>
```

Không nền, chữ xám, chỉ đỏ lên khi rê chuột. Bấm vào nó cũng chưa từ chối gì cả — nó mở ra một form yêu cầu nhập lý do, và nút "Từ chối" thật nằm trong form đó, sau khi người dùng đã gõ một câu.

Ba lớp cản đó — kích cỡ nhỏ hơn, màu nhạt hơn, thêm một bước nhập lý do — không phải để làm khó giám thị. Chúng đo bằng một câu hỏi: **hậu quả của hai hành động này có đối xứng không?** Bấm nhầm Duyệt thì còn cứu được, vì học sinh phải đọc mã mới nhận được đồ và giám thị vẫn nhìn thấy người thật trước mặt. Bấm nhầm Từ chối thì một học sinh nhận thông báo "yêu cầu chưa được duyệt" ngay lập tức, và trạng thái `REJECTED` không có đường quay lại trong bảng transition.

Hậu quả không đối xứng thì giao diện cũng không được đối xứng.

Form nhập lý do còn kèm một dòng hướng dẫn:

```tsx
// src/components/admin/claim-decision-panel.tsx
            <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
              Học sinh sẽ đọc được câu này. Viết cụ thể để bạn ấy biết cần bổ sung gì, thay vì chỉ
              biết mình bị từ chối.
            </p>
```

Và khi trạng thái là `APPROVED`, panel đổi hoàn toàn: không còn nút duyệt, thay bằng mã bàn giao hiển thị to kèm nút copy, và ô nhập mã. Khi trạng thái là `HANDED_OVER` thì không còn nút nào — chỉ một thẻ xanh báo đã xong. Mỗi thời điểm chỉ hiện đúng những gì hợp lệ, và bảng `ALLOWED_TRANSITIONS` ở server là lớp thứ hai đứng sau.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn xem cả luồng chạy thật, mở ba cửa sổ. Terminal 1: `npm run dev` trong thư mục `lostlink-school/`. Trình duyệt cửa sổ thường: đăng nhập bằng `hocsinh1@lostlink.school` (mật khẩu seed là `lostlink123`), mở một tin nhặt được, bấm "Đây là đồ của tôi". Trình duyệt cửa sổ ẩn danh: đăng nhập bằng `giamthi@lostlink.school`, vào `/admin/claims`. Đi hết luồng từ hai phía cùng lúc là cách duy nhất thấy được vì sao mã bàn giao có chiều đọc–gõ như vậy.

---

## 34.13 Từ chối và huỷ: đưa món đồ về lại danh sách đang tìm

Hai hàm còn lại ngắn nhưng có một chi tiết chung dễ quên.

```ts
// src/server/services/claims.ts
  // Không còn yêu cầu nào đang chờ thì đưa món đồ về lại danh sách đang tìm.
  const remaining = await db.claim.count({
    where: { itemId: claim.itemId, status: { in: ['PENDING', 'VERIFYING', 'APPROVED'] } },
  })
  if (remaining === 0) {
    await db.item.update({ where: { id: claim.itemId }, data: { status: 'ACTIVE' } })
  }
```

Đoạn này xuất hiện ở cả `rejectClaim` và `cancelClaim`. Nhớ lại mục 34.4: khi có người gửi yêu cầu, item chuyển sang `CLAIMED` và biến khỏi feed. Nếu yêu cầu đó bị từ chối hoặc bị huỷ mà không ai đưa item về `ACTIVE`, món đồ nằm im mãi mãi trong trạng thái `CLAIMED` — không ai tìm thấy nó, không ai gửi yêu cầu mới được.

Điều kiện `remaining === 0` là phần tinh tế: chỉ mở lại item khi **không còn yêu cầu nào đang mở**. Ba người cùng gửi yêu cầu, một người bị từ chối, hai người còn lại vẫn đang chờ — lúc đó item phải giữ nguyên `CLAIMED`.

`cancelClaim` có thêm một dòng kiểm tra quyền sở hữu:

```ts
// src/server/services/claims.ts
  if (claim.claimantId !== userId) throw new ClaimError('Đây không phải yêu cầu của bạn.')
```

Kiểm ở tầng service chứ không chỉ ở Server Action. Lý do đơn giản: service này có thể được gọi từ chỗ khác trong tương lai, và người viết chỗ khác đó chưa chắc nhớ kiểm.

---

## 34.14 Tự kiểm tra

1. Kể tên sáu trạng thái của `Claim` và mô tả mỗi trạng thái bằng một câu về việc đang xảy ra ngoài đời.
2. Vì sao ba dòng `REJECTED: []`, `HANDED_OVER: []`, `CANCELLED: []` không phải là dòng thừa?
3. Bảng `ALLOWED_TRANSITIONS` khai kiểu `Record<ClaimStatus, ClaimStatus[]>`. Nếu bạn thêm một trạng thái mới vào enum mà quên sửa bảng thì chuyện gì xảy ra, và xảy ra lúc nào?
4. Giao diện đã chỉ hiện đúng nút hợp lệ. Nêu **hai** tình huống cụ thể mà giao diện vẫn không thay được `assertTransition` ở server.
5. Trong `createClaim`, truy vấn `existing` chỉ lọc ba trạng thái `PENDING`, `VERIFYING`, `APPROVED`. Nếu thêm `REJECTED` vào danh sách đó thì hệ quả với người dùng là gì?
6. Vì sao `buildVerificationQuestions` hỏi màu chỉ khi `!item.colorTag`?
7. Mô tả đúng chiều đọc–gõ của mã bàn giao, và giải thích bằng một câu vì sao chiều ngược lại vô nghĩa.
8. Vì sao mã bàn giao dùng sáu chữ số chứ không dùng chữ cái?
9. `approveClaim` gói hai thao tác vào `$transaction`. Mô tả trạng thái database nếu server bị ngắt giữa hai thao tác đó khi *không* có transaction.
10. `handOver` gói ba thao tác. Thao tác thứ ba làm gì, và bỏ nó đi thì người dùng nhìn thấy điều gì bất thường?
11. Vì sao `awardPoints` được gọi **ngoài** khối `$transaction` của `handOver`?
12. Ai được cộng điểm khi bàn giao xong, và vì sao không phải người kia?
13. Trong `rejectClaim`, điều kiện `remaining === 0` bảo vệ tình huống nào?
14. Kể ba đặc điểm giao diện làm nút "Từ chối" khó bấm nhầm hơn nút "Duyệt", và nêu tiêu chí quyết định độ bất đối xứng đó.
15. `handOverAction` gọi `revalidatePath` năm lần. Nếu bỏ `revalidatePath('/bang-vang')` thì người dùng gặp hiện tượng gì?

---

## 34.15 Prompt cho chương này

### Prompt 1 — Viết máy trạng thái cho một luồng duyệt

```text
# ROLE
Bạn là backend engineer viết tầng service cho Next.js 16 App Router, quen dùng Prisma 7
và TypeScript strict, cẩn thận với những luồng nghiệp vụ có tranh chấp dữ liệu.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3, React 19.2, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const db (PrismaClient)
  - enum ClaimStatus: PENDING | VERIFYING | APPROVED | REJECTED | HANDED_OVER | CANCELLED
  - model Claim có field: id, itemId, claimantId, status, answers (Json), handoverCode,
    reviewedById, reviewedAt, handedOverAt, rejectionReason
  - src/lib/ids.ts export function newHandoverCode(): string — sinh 6 chữ số
Nhiều người có thể cùng gửi yêu cầu cho một món đồ. Hai giám thị có thể cùng mở một
yêu cầu trên hai máy khác nhau và cùng bấm duyệt.

# GOAL
Tạo file src/server/services/claims.ts chứa máy trạng thái và bốn hàm nghiệp vụ:
startVerifying, approveClaim, rejectClaim, handOver. Kết quả cuối cùng là một file
compile được, không có bước chuyển trạng thái sai nào lọt qua.

# CONSTRAINTS
- Dòng đầu là 'server-only', dòng thứ hai là comment ghi đường dẫn file
- Không dùng any, không dùng non-null assertion trừ khi có comment giải thích
- Không kiểm tra quyền trong file này — file này chỉ lo nghiệp vụ trạng thái
- Không dùng try/catch bao trọn hàm để nuốt lỗi
- Mọi thông báo lỗi là tiếng Việt, viết cho học sinh đọc, không lộ tên table hay column

# RULES
1. Khai một hằng ALLOWED_TRANSITIONS kiểu Record<ClaimStatus, ClaimStatus[]> liệt kê
   ĐỦ sáu trạng thái làm key, kể cả những trạng thái cuối có mảng rỗng.
2. Viết hàm assertTransition(from, to) ném ClaimError khi bước chuyển không nằm trong bảng.
3. Mọi hàm đổi trạng thái phải đọc trạng thái hiện tại từ database rồi gọi assertTransition,
   trước khi ghi bất cứ thứ gì.
4. approveClaim phải gói vào db.$transaction hai việc: cập nhật claim này thành APPROVED
   kèm handoverCode, và updateMany chuyển mọi claim khác của cùng itemId đang ở PENDING
   hoặc VERIFYING sang REJECTED kèm rejectionReason.
5. handOver phải so handoverCode trước khi ghi, và gói vào db.$transaction ba việc:
   đóng claim, đóng item nhặt được, đóng tin báo mất đã được xác nhận ghép nối.
6. Vẽ máy trạng thái bằng ASCII trong comment đầu file.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn,
không ví dụ cách dùng, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] ALLOWED_TRANSITIONS có đủ sáu key, ba trạng thái cuối là mảng rỗng
- [ ] Mọi hàm đổi trạng thái gọi assertTransition trước khi ghi
- [ ] approveClaim và handOver đều dùng db.$transaction, không dùng await tuần tự
- [ ] handOver so mã TRƯỚC transaction, không phải trong hay sau
- [ ] Không có any, không có message lỗi lộ chi tiết database
```

**Vì sao prompt này viết như vậy.** Câu "hai giám thị có thể cùng mở một yêu cầu và cùng bấm duyệt" nằm ở CONTEXT chứ không ở RULES, vì đó là mô tả thế giới thật chứ không phải một yêu cầu kỹ thuật — và không nói ra thì mô hình viết code cho thế giới một-người-dùng, nơi race condition không tồn tại. RULES số 1 yêu cầu liệt kê "ĐỦ sáu trạng thái, kể cả những trạng thái cuối có mảng rỗng" vì mô hình rất hay bỏ qua chúng cho gọn, và bỏ chúng đi là mất luôn phép kiểm của TypeScript khi thêm trạng thái mới. RULES số 3 nói rõ *thứ tự* — đọc trạng thái rồi kiểm rồi mới ghi — chứ không chỉ nói phải kiểm, vì một hàm kiểm sau khi ghi thì kiểm cũng như không. RULES số 5 tách riêng "so mã trước khi ghi" ra thành một câu độc lập, vì đây là chỗ mô hình hay gộp phép so vào trong khối transaction cho "gọn", và khi đó lỗi mã sai sẽ rollback thay vì trả về một câu tiếng Việt đọc được. CONSTRAINTS "không kiểm tra quyền trong file này" chống xu hướng nhét `getServerSession` vào giữa service — làm vậy thì hàm không test được bằng Vitest nữa, vì nó cần một request thật.

### Prompt 2 — Sinh câu hỏi xác minh từ dữ liệu

```text
# ROLE
Bạn là engineer viết tầng service thuần cho một hệ thống tìm đồ thất lạc, quen với
TypeScript strict và quen nghĩ về mặt an toàn thông tin của từng câu chữ hiển thị.

# CONTEXT
Dự án LostLink School. TypeScript 5.9 strict.
Có enum Category gồm 14 giá trị, trong đó có: CALCULATOR, ELECTRONICS, BAG, WALLET,
CARD_ID, BOTTLE, CLOTHING, BOOK, KEY, UMBRELLA.
Có enum ColorTag gồm 12 màu.
Model Item có các field liên quan: category, colorTag (nullable), brand (nullable),
isSensitive (boolean), description, distinguishingMarks.
Trang chi tiết item hiển thị công khai: title, description, category, colorTag, brand.
Trang KHÔNG hiển thị công khai: distinguishingMarks của tin nhạy cảm.
Người xấu đọc được toàn bộ trang công khai trước khi gửi yêu cầu nhận đồ.

# GOAL
Viết hàm buildVerificationQuestions(item) trả về string[] — danh sách câu hỏi xác minh
hiện trong hộp thoại "Đây là đồ của tôi". Kết quả cuối cùng là một hàm thuần, không
gọi database, test được bằng Vitest.

# CONSTRAINTS
- Hàm phải thuần: không async, không truy cập db, không đọc biến môi trường
- Tham số nhận đúng bốn field: category, colorTag, brand, isSensitive
- Câu hỏi bằng tiếng Việt, xưng hô với học sinh, không dùng từ chuyên ngành
- Không quá 6 câu hỏi trong mọi trường hợp
- Không hỏi lại bất cứ thông tin nào đã hiển thị công khai trên trang

# RULES
1. Luôn có hai câu mở đầu: một câu hỏi về đặc điểm riêng không nhìn thấy từ bên ngoài,
   một câu hỏi về thời điểm và nơi mất.
2. Chỉ thêm câu hỏi về màu khi colorTag là null.
3. Chỉ thêm câu hỏi về hãng và model khi brand là null VÀ category thuộc nhóm đồ
   điện tử hoặc máy tính cầm tay.
4. Thêm câu hỏi riêng cho từng nhóm mà bên trong khác bên ngoài: cặp túi, ví và giấy tờ,
   bình nước.
5. Viết một comment JSDoc phía trên hàm nói rõ nguyên tắc "không hỏi thứ đã công khai".
6. Mỗi câu hỏi là một câu hoàn chỉnh có dấu chấm hoặc dấu chấm hỏi, không phải một cụm từ.

# OUTPUT
Trả về hai khối code: (1) hàm trong src/server/services/items.ts, (2) file test
tests/verification-questions.test.ts dùng Vitest với ít nhất 5 case. Mỗi khối mở đầu
bằng comment ghi đường dẫn. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Hàm không async và không nhận tham số nào ngoài bốn field đã nêu
- [ ] Có case test cho colorTag null và colorTag khác null, kết quả khác nhau
- [ ] Không có câu hỏi nào hỏi lại thông tin đã hiển thị công khai
- [ ] Số câu hỏi tối đa trong mọi tổ hợp đầu vào không vượt quá 6
- [ ] Câu đầu tiên hỏi về đặc điểm KHÔNG nhìn thấy từ bên ngoài
```

**Vì sao prompt này viết như vậy.** Hai dòng CONTEXT liệt kê rõ trang nào hiển thị gì, và dòng "người xấu đọc được toàn bộ trang công khai" biến một yêu cầu mơ hồ thành một mô hình đe doạ cụ thể — không có nó, mô hình sinh ra bộ câu hỏi kiểu "món đồ màu gì, hãng gì" và toàn bộ đáp án nằm sẵn trên trang. CONSTRAINTS "hàm phải thuần" là ràng buộc kiến trúc: mô hình rất hay thêm một truy vấn Prisma vào để "lấy thêm dữ liệu cho phong phú", và một hàm như vậy không test được. RULES số 6 yêu cầu câu hoàn chỉnh vì mô hình mặc định trả về danh sách cụm từ ngắn kiểu "Màu sắc?", đọc như biểu mẫu hành chính chứ không như một người đang hỏi một học sinh. Gạch thứ tư của EVALUATION đặt trần số câu hỏi để chống hiện tượng cộng dồn: mỗi điều kiện `if` thêm một câu, và một chiếc ví màu chưa ghi của hãng chưa ghi có thể ra bảy câu — quá dài, người dùng bỏ dở giữa chừng.

### Prompt 3 — Panel quyết định với bố cục theo trạng thái

```text
# ROLE
Bạn là frontend engineer viết Client Component cho Next.js 16 App Router, dùng React 19,
quen useActionState, và có ý thức về thiết kế chống bấm nhầm.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4.3, motion 13, sonner 2, lucide-react.
Đã có sẵn:
  - src/server/actions/claims.ts export decideClaimAction và handOverAction,
    cả hai nhận (prevState, formData) và trả về ActionState
  - src/server/actions/types.ts export idleState và type ActionState
  - src/components/ui/field.tsx export Input và Textarea
  - enum ClaimStatus: PENDING | VERIFYING | APPROVED | REJECTED | HANDED_OVER | CANCELLED
decideClaimAction đọc field "decision" trong FormData với giá trị "APPROVE" hoặc "REJECT",
và field "reason" khi từ chối.
handOverAction đọc field "code" gồm đúng 6 chữ số.
Hậu quả của hai hành động KHÔNG đối xứng: bấm nhầm Duyệt còn cứu được vì học sinh phải
đọc mã mới nhận được đồ; bấm nhầm Từ chối thì trạng thái REJECTED không có đường quay lại.

# GOAL
Tạo file src/components/admin/claim-decision-panel.tsx nhận props claimId, status,
handoverCode và render đúng bộ điều khiển cho từng trạng thái. Kết quả cuối cùng là
một component chạy được, ở mỗi trạng thái chỉ hiện những hành động hợp lệ.

# CONSTRAINTS
- "use client" ở dòng đầu tiên tuyệt đối, comment đường dẫn ở dòng thứ ba
- Không dùng useEffect để lấy dữ liệu; useEffect chỉ dùng để hiện toast sau khi action xong
- Không dùng thư viện form nào; dùng thẻ form với thuộc tính action
- Không đặt nút Từ chối cùng kích cỡ và cùng hàng với nút Duyệt
- Mọi text hiển thị bằng tiếng Việt; tên biến và comment bằng tiếng Anh hoặc tiếng Việt
  nhất quán với phần còn lại của file

# RULES
1. status HANDED_OVER: không render nút nào, chỉ một thẻ báo đã xong.
2. status REJECTED hoặc CANCELLED: một câu "Yêu cầu này đã đóng", không nút.
3. status APPROVED: hiện mã bàn giao to kèm nút copy, và một form nhập mã 6 số kèm
   dòng hướng dẫn nói rõ để học sinh đọc mã, giám thị gõ vào.
4. status PENDING hoặc VERIFYING: nút Duyệt chiếm hết chiều ngang; hành động Từ chối
   là một dòng chữ nhạt, bấm vào mới mở form nhập lý do, nút Từ chối thật nằm trong form đó.
5. Ô nhập mã dùng inputMode="numeric" và maxLength 6.
6. Sau mỗi action thành công, gọi router.refresh() và hiện toast; sau action lỗi, hiện
   toast lỗi và giữ nguyên form.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không ví dụ cách dùng,
không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] "use client" là dòng đầu tiên, trước cả import
- [ ] Bốn nhánh trạng thái đều được xử lý, không nhánh nào rơi vào return chung
- [ ] Nút Từ chối không cùng hàng, không cùng kích cỡ với nút Duyệt
- [ ] Form nhập lý do bắt buộc xuất hiện trước khi từ chối được
- [ ] Ô nhập mã có inputMode="numeric" và maxLength={6}
- [ ] useEffect chỉ dùng cho toast, không dùng để fetch
```

**Vì sao prompt này viết như vậy.** Đoạn cuối CONTEXT giải thích *vì sao* hậu quả không đối xứng, chứ không chỉ ra lệnh "đặt nút Từ chối nhỏ hơn". Khác biệt này quan trọng: khi mô hình hiểu lý do, nó áp dụng nguyên tắc đó cả ở những chỗ bạn quên nhắc — ví dụ nó sẽ tự thêm bước xác nhận cho hành động đóng yêu cầu. Khi nó chỉ nhận mệnh lệnh, nó làm đúng chữ và sai tinh thần. RULES số 4 mô tả rất cụ thể ba tầng của luồng từ chối, vì "làm nút từ chối kín đáo hơn" là một câu quá mềm và mô hình sẽ diễn dịch thành "đổi màu từ đỏ sang cam". CONSTRAINTS "không dùng thư viện form nào" chặn phản xạ kéo react-hook-form vào một component chỉ có hai field — Server Action đã nhận `FormData` trực tiếp, thêm một tầng nữa là thêm một chỗ để lệch. Gạch thứ hai của EVALUATION — "không nhánh nào rơi vào return chung" — bắt đúng lỗi mô hình hay mắc: viết ba nhánh `if` rồi để `CANCELLED` rơi xuống khối cuối vốn dành cho `PENDING`, khiến một yêu cầu đã huỷ vẫn hiện nút Duyệt.

---

## 34.16 Nếu bị kẹt

**`Không thể chuyển yêu cầu từ trạng thái APPROVED sang APPROVED.`** Bạn bấm duyệt hai lần, hoặc hai người cùng duyệt. Đây là hệ thống chạy đúng chứ không phải lỗi. Tải lại trang, bạn sẽ thấy mã bàn giao đã được sinh ở lần bấm đầu.

**Bấm duyệt xong mà học sinh không nhận được thông báo.** Kiểm ba thứ theo thứ tự: `notify` có được gọi không (đặt `console.log` trong `approveClaim`); bảng `notifications` có dòng mới không (mở Prisma Studio bằng `npx prisma studio`); và kết nối SSE ở trình duyệt học sinh có mở không (tab Network, tìm request `stream` đang ở trạng thái pending). Chương 36 nói kỹ phần cuối.

**Mã bàn giao đúng mà vẫn báo sai.** Kiểm khoảng trắng. `handoverSchema` đã có `.trim()` nhưng nếu bạn copy mã từ một tin nhắn, có thể dính ký tự không nhìn thấy. Thử gõ tay sáu chữ số.

**Bàn giao xong nhưng trang thống kê vẫn hiện số cũ.** Thiếu `revalidatePath('/thong-ke')` trong `handOverAction`, hoặc trang thống kê đang dùng `export const revalidate = 120` — con số đó nghĩa là trang được dựng lại nhiều nhất mỗi 120 giây. Đợi hai phút rồi tải lại.

**Item vẫn ở trạng thái `CLAIMED` sau khi mọi yêu cầu đều bị từ chối.** Kiểm đoạn đếm `remaining` trong `rejectClaim`. Rất có thể danh sách trạng thái ở đó không khớp với danh sách trong `createClaim` — hai chỗ phải liệt kê cùng ba trạng thái đang mở.

**`Property 'X' is missing in type ... Record<ClaimStatus, ClaimStatus[]>`.** Bạn vừa thêm một giá trị vào enum `ClaimStatus`. Mở `claims.ts`, thêm key mới vào `ALLOWED_TRANSITIONS`, và quyết định rõ nó đi được tới đâu. Đừng đổi `Record` thành `Partial<Record<...>>`.

**Hai giám thị mở cùng một yêu cầu, một người thấy trạng thái `VERIFYING`, người kia vẫn thấy `PENDING`.** Trang chi tiết có `export const dynamic = 'force-dynamic'` nên nó không cache; nhưng danh sách `/admin/claims` thì người kia có thể đang xem bản đã tải từ trước. Tải lại danh sách là hết.

**Muốn viết test cho luồng này.** Bắt đầu từ `assertTransition` — nó là hàm thuần, test được trong ba dòng, và nó chứa nhiều quy tắc nhất trên mỗi dòng code. Sau đó tới `buildVerificationQuestions`. Hai hàm còn lại cần database thật; Chương 42 sẽ dựng môi trường cho chúng.

**Đọc thêm ở đâu.** Tài liệu Prisma về `$transaction` tại `prisma.io/docs` giải thích hai dạng: dạng mảng (dùng trong chương này) và dạng interactive nhận callback. Dạng mảng đủ cho mọi thứ ở đây và nhanh hơn, vì nó gửi một lần xuống database. Dạng interactive chỉ cần khi thao tác sau phụ thuộc vào kết quả của thao tác trước.

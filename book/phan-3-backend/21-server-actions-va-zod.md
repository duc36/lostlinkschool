# Chương 21 — Server Actions và Zod: nơi dữ liệu từ Internet đi vào hệ thống

> **Sau chương này bạn làm được gì**
> - Giải thích `'use server'` làm gì với một hàm export, và vì sao câu trả lời ấy đổi hẳn cách bạn viết hàm
> - Nói được vì sao Server Action không bao giờ được nhận `userId` qua tham số
> - Dùng kiểu `ActionState` chung cho mọi action, và giải thích vì sao `idleState` mang kiểu `ActionState<never>`
> - Nối một Server Action với form bằng `useActionState`, và hiển thị lỗi theo từng field
> - Viết hook `useActionResult`, và nói được vì sao cần `nonce` và vì sao ref phải gán trong effect
> - Đọc hiểu `validation.ts` thật: discriminated union theo `kind`, `z.enum` với object hằng của Prisma, `transform` và `refine`
> - Chỉ ra vì sao `z.string().url()` không đủ để kiểm một URL ảnh, và viết `imageUrlSchema` thay nó
> - Cài rate limit sliding window trong RAM, biết đánh đổi khi chạy nhiều instance, và biết vì sao cờ tắt chỉ có tác dụng ngoài production
> - Đi hết `createItemAction` từ dòng đầu tới dòng cuối và nói được mỗi khối làm gì
>
> **Bạn cần có trước:** Chương 18 và 19 (database có dữ liệu), Chương 20 (`session.ts` đã có `requireUser`, `requireRole`), Chương 14 (React state và form cơ bản).   **Thời gian ước lượng:** 280 phút

Có một quầy dịch vụ công với tấm kính chắn và một ô cửa nhỏ ở dưới. Bạn viết đơn ở bàn ngoài, luồn tờ giấy qua ô cửa, rồi ngồi chờ. Người bên trong không nhìn thấy bạn viết. Họ chỉ nhận được tờ giấy.

Cách làm việc của người bên trong quầy kính là mô hình đúng nhất để hiểu Server Action. Tờ giấy có thể do bạn viết cẩn thận theo mẫu dán trên tường. Nó cũng có thể do một người nào đó viết ở nhà, bỏ qua toàn bộ tờ mẫu, điền vào những ô mà tờ mẫu không có, và ghi ở dòng "chức vụ" là "hiệu trưởng". Người bên trong không có cách nào phân biệt. Vì vậy họ làm đúng một việc: **kiểm lại từ đầu mọi thứ trên tờ giấy**, không tin một dòng nào, kể cả những dòng mà tờ mẫu lẽ ra đã bắt điền đúng.

Chương trước dựng phần "bạn là ai". Chương này dựng phần nhận dữ liệu: mọi thứ người dùng gõ vào đều đi qua đây trước khi chạm tới database. Đó là biên giới của hệ thống, và biên giới là nơi đáng đầu tư nhất.

Ba thứ được dùng chung tay: **Server Actions** của Next.js để nhận dữ liệu, **Zod** để kiểm dữ liệu, và một tầng mỏng do dự án tự viết để mọi form nói chung một ngôn ngữ.

---

## 21.1 `'use server'` biến hàm export thành endpoint HTTP

Mở `src/server/actions/items.ts`. Dòng đầu tiên của file không phải là import:

```ts
// src/server/actions/items.ts
'use server'

/**
 * src/server/actions/items.ts — Server Action cho việc đăng và sửa tin.
 *
 * "use server" ở đầu file biến mọi hàm export trong file thành một endpoint
 * HTTP mà Next.js tự sinh ra. Client gọi hàm như gọi hàm thường; bên dưới nó
 * là một POST request. Vì vậy mọi hàm ở đây phải coi tham số đầu vào là dữ
 * liệu từ Internet: validate lại, kiểm tra quyền lại, không tin gì cả.
 */
```

Chuỗi `'use server'` là một chỉ thị — directive — chứ không phải câu lệnh. Đặt nó ở dòng đầu file, mọi hàm `export` trong file đó trở thành Server Action.

Cơ chế bên dưới đáng hiểu, vì hiểu nó là hiểu vì sao mọi quy tắc còn lại tồn tại. Khi bundler gặp một file có `'use server'`, nó làm ba việc. Thứ nhất, giữ nguyên phần thân hàm ở phía server, không gửi một dòng nào xuống trình duyệt. Thứ hai, sinh cho mỗi hàm export một mã định danh và đăng ký một route nội bộ nhận POST tới mã ấy. Thứ ba, ở phía client, thay lời gọi hàm bằng một hàm giả — hàm này đóng gói tham số, gửi POST, chờ, rồi trả về kết quả.

Kết quả là code phía client trông như đang gọi một hàm thường:

```ts
// src/components/forms/report-form.tsx
import { createItemAction } from '@/server/actions/items'
```

Còn thứ chạy thật là một request HTTP. Và một request HTTP thì bất kỳ ai cũng gửi được.

Đây là điểm mà người mới hay hiểu sai, nên nói thẳng: **một Server Action là endpoint công khai.** Không có gì che nó. Ai mở tab Network của trình duyệt cũng thấy được đường dẫn và hình dạng dữ liệu, rồi gửi lại request ấy bằng `curl` với nội dung tuỳ ý, bỏ qua hoàn toàn giao diện. Mọi kiểm tra bạn viết trong React — ô bắt buộc, độ dài tối thiểu, nút bị vô hiệu hoá — đều không tồn tại trên đường đi đó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một nhà hàng có chuông gọi món đặt trên bàn. Khách bấm chuông, bếp nhận được phiếu, làm món. Thực đơn trên bàn ghi rõ mỗi người tối đa hai phần tráng miệng. Bây giờ có người phát hiện ra cái chuông chỉ là một nút gửi tín hiệu, và họ tự nối một nút khác ở nhà mình, gửi thẳng phiếu "hai mươi phần tráng miệng, miễn phí" vào bếp. Thực đơn không ngăn được gì, vì thực đơn nằm trên bàn chứ không nằm trong bếp. Muốn ngăn, quy tắc phải nằm trong bếp — nơi phiếu thật sự được đọc.

Từ đó suy ra ba quy tắc chi phối toàn bộ chương này, và cả thư mục `src/server/actions/`.

**Validate lại mọi thứ, ở server.** Comment đầu `validation.ts` nói đúng ý đó:

```ts
// src/lib/validation.ts
 * Nguyên tắc: **kiểm tra ở server, luôn luôn**. Kiểm tra ở client chỉ để báo
 * lỗi cho đẹp; nó không phải là bảo mật, vì bất kỳ ai cũng gửi được request
 * thẳng tới server mà không đi qua form.
```

**Kiểm tra quyền lại, ở server.** Nút "Duyệt" bị ẩn khỏi giao diện học sinh không ngăn được ai gọi thẳng action phía sau nút đó.

**Không tin bất kỳ thông tin danh tính nào đến từ tham số.** Mục tiếp theo dành riêng cho quy tắc này.

---

## 21.2 Vì sao không bao giờ nhận `userId` qua tham số

Hãy viết ra một hàm trông rất hợp lý:

```ts
// KHÔNG viết như thế này — chứa lỗ hổng
'use server'
export async function deleteItemAction(itemId: string, userId: string) {
  const item = await db.item.findUnique({ where: { id: itemId } })
  if (item?.reporterId !== userId) return fail('Bạn không có quyền xoá tin này.')
  await db.item.delete({ where: { id: itemId } })
  return succeed('Đã xoá tin.')
}
```

Hàm có kiểm tra quyền. Nó so `reporterId` với `userId` và từ chối nếu không khớp. Nhìn qua thì chặt chẽ.

Nó vô dụng hoàn toàn, vì `userId` do **người gọi** đặt. Một người muốn xoá tin của người khác chỉ cần mở tin đó, đọc `reporterId` — thứ có thể lộ ra trong dữ liệu trang — rồi gửi một request với `userId` đúng bằng giá trị ấy. Phép kiểm so hai con số mà cả hai đều do kẻ tấn công cung cấp.

Vì vậy `src/server/session.ts` mở đầu bằng nguyên tắc này, viết ngay ở khối comment đầu file:

```ts
// src/server/session.ts
 * Nguyên tắc: **không bao giờ tin dữ liệu từ client**. Mọi Server Action đều
 * bắt đầu bằng một trong các hàm ở đây, chứ không nhận `userId` qua tham số.
 * Nếu nhận qua tham số thì bất kỳ ai cũng gửi được `userId` của người khác.
```

Cách viết đúng lấy danh tính từ cookie session — thứ được ký bằng khoá bí mật của server và không giả được:

```ts
// src/server/actions/notifications.ts
export async function markNotificationRead(id: string): Promise<ActionState> {
  try {
    const user = await requireUser()
    await db.notification.updateMany({
      where: { id, userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    })
    revalidatePath('/thong-bao')
    return succeed('')
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    throw error
  }
}
```

Chú ý điều kiện `where` gồm cả `id` lẫn `userId: user.id`. Không phải "tìm thông báo rồi kiểm chủ sở hữu" mà là "tìm thông báo **thuộc về tôi** có id này". Nếu id trỏ tới thông báo của người khác, `updateMany` khớp không dòng nào và trả về `count: 0` — không lỗi, không thay đổi, không rò rỉ thông tin về việc thông báo đó có tồn tại hay không.

Cách viết ấy đáng thành thói quen: **gộp điều kiện sở hữu vào chính câu query** thay vì tra rồi kiểm sau. Nó ngắn hơn, nó không có khoảng trống giữa lúc đọc và lúc ghi, và nó không thể quên được — quên nghĩa là câu query thiếu điều kiện, và thiếu điều kiện thì thường lộ ra khi test.

---

## 21.3 `ActionState`: một hình dạng cho mọi kết quả

Mỗi Server Action đều phải trả về gì đó cho form biết chuyện gì đã xảy ra. Nếu mỗi action tự nghĩ ra một hình dạng riêng, mỗi form phải viết riêng phần hiển thị lỗi, và dự án có hơn hai mươi form.

`src/server/actions/types.ts` thống nhất hình dạng ấy:

```ts
// src/server/actions/types.ts
export type ActionState<T = unknown> = {
  ok: boolean
  /** Thông báo hiển thị cho người dùng. Luôn viết bằng tiếng Việt tự nhiên. */
  message?: string
  /** Lỗi theo từng field, khoá là tên field trong form. */
  errors?: Record<string, string>
  /** Dữ liệu trả về khi thành công. */
  data?: T
  /** Tăng mỗi lần chạy, để useEffect ở client biết là có kết quả mới. */
  nonce?: number
}
```

Năm field, mỗi field một nhiệm vụ. `ok` cho biết thành công hay không. `message` là một câu tiếng Việt hiện thành toast. `errors` là bản đồ từ tên field sang câu lỗi, để form tô đỏ đúng ô. `data` mang kết quả khi cần — ví dụ `publicId` của tin vừa tạo, để chuyển hướng. `nonce` là con số đổi sau mỗi lần chạy, và Mục 21.5 dành riêng cho nó.

Quy ước đi kèm quan trọng không kém hình dạng:

```ts
// src/server/actions/types.ts
 * Quy ước: Server Action **không ném lỗi ra ngoài**. Lỗi nghiệp vụ được biến
 * thành `{ ok: false, message }`. Chỉ lỗi lập trình mới để nó nổ, vì lúc đó
 * ta muốn nhìn thấy stack trace chứ không muốn nuốt nó đi.
```

Ranh giới giữa hai loại lỗi đáng nói. "Email này đã có tài khoản" là lỗi nghiệp vụ — người dùng làm gì đó không hợp lệ, và họ cần một câu tiếng Việt để biết phải sửa gì. "Cannot read properties of undefined" là lỗi lập trình — người dùng không làm gì sai, code sai, và biến nó thành một thông báo lịch sự là che mất thứ bạn cần thấy.

Vì vậy mọi action có cùng một khung xử lý lỗi: bắt đúng loại lỗi đã biết, để mọi thứ khác nổ tiếp.

```ts
// src/server/actions/auth.ts
  try {
    await enforceRateLimit('auth', await clientIdentity(), rules.rateLimit.auth)
  } catch (error) {
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }
```

Dòng `throw error` ở cuối là dòng dễ quên nhất và quan trọng nhất. Không có nó, `catch` nuốt mọi lỗi — kể cả lỗi kết nối database — và người dùng nhận một thông báo về rate limit trong khi vấn đề thật nằm ở chỗ khác.

Hai hàm dựng kết quả nằm cuối file:

```ts
// src/server/actions/types.ts
export function fail<T = unknown>(
  message: string,
  errors?: Record<string, string>,
): ActionState<T> {
  return { ok: false, message, errors, nonce: Date.now() }
}

export function succeed<T>(message: string, data?: T): ActionState<T> {
  return { ok: true, message, data, nonce: Date.now() }
}
```

`nonce: Date.now()` được điền tự động ở cả hai, nên không action nào quên nó.

### Vì sao `idleState` có kiểu `ActionState<never>`

Còn một hằng nữa, và kiểu của nó là một chi tiết TypeScript đáng học:

```ts
// src/server/actions/types.ts
/**
 * State ban đầu của mọi form, trước khi action chạy lần nào.
 *
 * Kiểu là `ActionState<never>` chứ không phải `ActionState<unknown>`: `never`
 * gán được vào bất kỳ kiểu nào, nên cùng một hằng số này dùng được cho form trả
 * về `{ publicId }` lẫn form không trả về gì. Với `unknown` thì ngược lại —
 * TypeScript từ chối, và mỗi chỗ gọi phải tự ép kiểu.
 */
export const idleState: ActionState<never> = { ok: false, nonce: 0 }
```

`never` là kiểu "không có giá trị nào" trong TypeScript. Nghe vô dụng, nhưng đúng vì thế mà nó gán được vào mọi kiểu: một tập rỗng là tập con của mọi tập.

Đặt vào ngữ cảnh. `useActionState` cần một state ban đầu, và state ấy phải cùng kiểu với thứ action trả về. Một form trả về `ActionState<{ publicId: string }>`, form khác trả về `ActionState<void>`, form khác nữa trả về `ActionState<{ classId: string }>`. Nếu `idleState` mang kiểu `ActionState<unknown>` thì không gán được vào chỗ nào trong ba chỗ đó — `unknown` không gán được vào một kiểu cụ thể hơn. Mỗi form sẽ phải viết `idleState as ActionState<{ publicId: string }>`, và ép kiểu rải rác khắp dự án là thứ đáng tránh.

Với `never`, `ActionState<never>` gán được vào cả ba. Một hằng dùng chung cho mọi form.

Đánh đổi có thật, và nó lộ ra ở `report-form.tsx`:

```ts
// src/components/forms/report-form.tsx
  // Kiểu tường minh cho state: `idleState` là `ActionState<unknown>`, nên nếu
  // không nói rõ, TypeScript suy ra `data` là `unknown` và `data.publicId` báo lỗi.
  const [state, formAction, pending] = useActionState<
    ActionState<{ publicId: string; matchCount: number }>,
    FormData
  >(createItemAction, idleState)
```

Khi form cần đọc `state.data.publicId`, phải nói rõ kiểu ở chỗ gọi `useActionState` — vì TypeScript không suy ra được kiểu cụ thể từ một `never`. Đổi lại là không phải ép kiểu ở mọi form khác. Với hơn hai mươi form mà chỉ vài form cần đọc `data`, cán cân nghiêng rõ về phía `never`.

---

## 21.4 `useActionState`: nối form với action

React 19 có một hook chuyên cho việc này. Nó nhận một action và một state ban đầu, trả về ba thứ.

```ts
// src/components/forms/auth-forms.tsx
export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, idleState)
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/'
```

`state` là kết quả lần chạy gần nhất. `formAction` là hàm đưa vào thuộc tính `action` của thẻ `<form>`. `pending` là `true` trong lúc action đang chạy — dùng để vô hiệu hoá nút và hiện vòng quay.

Chữ ký của action phải khớp với thứ hook mong đợi: tham số đầu là state cũ, tham số thứ hai là `FormData`.

```ts
// src/server/actions/items.ts
/**
 * Đăng tin mới (cả báo mất lẫn báo nhặt được).
 *
 * Chữ ký `(prevState, formData)` là chữ ký mà `useActionState` yêu cầu.
 * Tham số đầu là state của lần chạy trước — ở đây không dùng, nhưng vẫn phải
 * khai báo đúng vị trí.
 */
export async function createItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ publicId: string; matchCount: number }>> {
```

Dấu gạch dưới ở đầu `_prevState` là quy ước nói với ESLint rằng tham số này cố ý không dùng — không có nó, linter cảnh báo biến thừa.

Phía JSX, form nối vào bằng đúng một thuộc tính:

```tsx
// src/components/forms/auth-forms.tsx
      <form action={formAction} className="space-y-4">
        <Field id="email" label="Email" required error={state.errors?.email}>
          {(props) => (
            <Input
              {...props}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="hs01@lostlink.school"
            />
          )}
        </Field>
```

`error={state.errors?.email}` là chỗ bản đồ lỗi theo field phát huy tác dụng: khoá `email` trong `errors` khớp với `name="email"` của input, nên câu lỗi hiện ngay dưới đúng ô.

Có một tính chất của cách nối này ít người để ý, và comment đầu `auth-forms.tsx` nói rõ:

```ts
// src/components/forms/auth-forms.tsx
 * Ba form gom vào một file vì chúng dùng chung bố cục và cùng một cách xử lý
 * lỗi. Mỗi form đều là một `<form action={...}>` bọc quanh một Server Action —
 * nghĩa là nó **vẫn gửi được khi JavaScript chưa tải xong**. Trình duyệt gửi
 * form theo cách cổ điển, server xử lý, rồi trả trang mới về.
 *
 * Đây không phải chi tiết lý thuyết. Học sinh vào trang bằng mạng 3G ở sân
 * trường thường bấm nút trước khi JavaScript kịp chạy.
```

Đây là lý do dùng `<form action={...}>` thay vì `onClick` gọi hàm. Cách thứ hai chỉ chạy khi JavaScript đã tải và đã chạy xong; cách thứ nhất chạy cả trước lúc đó, vì nó rơi về hành vi gửi form mặc định của trình duyệt.

> **DỪNG LẠI VÀ THỬ.** Mở `/dang-nhap` trong Chrome, bật DevTools, vào tab Network, chọn ô chặn JavaScript (biểu tượng bánh răng → Debugger → Disable JavaScript). Tải lại trang, điền email và mật khẩu, bấm Đăng nhập. Form vẫn gửi được và bạn vẫn đăng nhập được — chỉ khác là không có toast và không có vòng quay, vì hai thứ ấy cần JavaScript. Bật lại JavaScript rồi thử một form dùng `onClick` ở bất kỳ trang web nào khác để thấy sự khác biệt. Năm phút.

---

## 21.5 `useActionResult`: một effect thay cho chín bản sao

Sau khi action chạy xong, gần như form nào cũng phải làm cùng một chuỗi việc: hiện toast, có thể đóng hộp thoại, có thể chuyển trang, có thể gọi `router.refresh()`. Đoạn code làm việc ấy dài chừng mười dòng.

Nó từng được chép ở tám chỗ.

```ts
// src/hooks/use-action-result.ts
/**
 * src/hooks/use-action-result.ts — phản ứng khi một Server Action vừa chạy xong.
 *
 * Cùng một đoạn mười dòng này từng được chép ở tám component khác nhau: hiện
 * toast, đóng hộp thoại, chuyển trang, làm mới dữ liệu. Chép tám lần nghĩa là
 * tám cơ hội để một bản quên `router.refresh()` hoặc quên kiểm `nonce`.
 */
```

Chép code không sai vì nó dài. Nó sai vì mỗi bản sao là một chỗ có thể quên một dòng, và bản quên thì không báo lỗi — nó chỉ hơi khác các bản kia.

Hook gom lại thành một chỗ, với hai handler:

```ts
// src/hooks/use-action-result.ts
export type ActionResultHandlers<T> = {
  /** Chạy khi action trả về `ok: true`. */
  onSuccess?: (data: T | undefined, message: string | undefined) => void
  /** Chạy khi action trả về `ok: false` kèm thông báo. */
  onError?: (message: string, errors: Record<string, string> | undefined) => void
}
```

Chỗ dùng gọn lại còn một khối:

```ts
// src/components/forms/auth-forms.tsx
  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đăng nhập thành công.')
      router.push(callbackUrl)
      router.refresh()
    },
    onError: (message) => toast.error(message),
  })
```

### Vì sao cần `nonce`

Câu hỏi tự nhiên: sao không chỉ theo dõi `state.ok` là đủ?

```ts
// src/hooks/use-action-result.ts
 * ── Vì sao cần `nonce` ──
 * `useActionState` giữ nguyên object state cho tới lần chạy kế tiếp. Nếu chỉ
 * theo dõi `state.ok`, thì một action thất bại hai lần liên tiếp với cùng thông
 * báo sẽ không kích hoạt effect lần thứ hai — người dùng bấm nút, thấy không có
 * gì xảy ra, và bấm tiếp. `nonce` đổi sau **mỗi** lần chạy, kể cả khi kết quả
 * giống hệt lần trước.
```

Vấn đề nằm ở cách React quyết định chạy lại một effect: nó so sánh mảng dependency theo tham chiếu và theo giá trị nguyên thuỷ. Nếu action thất bại hai lần với cùng một thông báo, `state.ok` vẫn là `false` và `state.message` vẫn là cùng chuỗi ấy. Không có gì đổi, effect không chạy, toast không hiện lần thứ hai.

Người dùng nhìn thấy gì? Họ bấm "Gửi", một toast đỏ hiện ra rồi tắt. Họ sửa một chút, bấm lại, và **không thấy gì**. Với họ, nút vừa hỏng. Họ bấm thêm ba lần nữa.

`nonce = Date.now()` giải quyết bằng cách làm cho mọi lần chạy khác nhau về giá trị, dù nội dung giống hệt.

Effect vì thế chỉ so sánh một con số:

```ts
// src/hooks/use-action-result.ts
  const lastNonce = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!state.nonce || state.nonce === lastNonce.current) return
    lastNonce.current = state.nonce

    if (state.ok) {
      handlers.current.onSuccess?.(state.data, state.message)
    } else if (state.message) {
      handlers.current.onError?.(state.message, state.errors)
    }
  }, [state])
```

`lastNonce` chặn chạy trùng: React ở chế độ Strict Mode chạy effect hai lần trong môi trường dev để lộ ra tác dụng phụ không mong muốn, và không có bộ nhớ này thì mỗi toast hiện hai lần.

Điều kiện `!state.nonce` bỏ qua state ban đầu, vì `idleState` có `nonce: 0` và `0` là falsy — hàm ý: chưa chạy lần nào thì không có gì để phản ứng.

### Vì sao ref phải được gán trong effect

Đây là chi tiết React tinh tế nhất chương, và nó đáng một khối comment dài trong file thật:

```ts
// src/hooks/use-action-result.ts
  /*
   * Giữ handler trong ref để effect chỉ phụ thuộc vào `nonce`. Không có bước
   * này, một hàm inline viết trực tiếp ở chỗ gọi sẽ tạo tham chiếu mới ở mỗi
   * lần render và làm effect chạy lại liên tục.
   *
   * Việc gán phải nằm trong effect, không nằm thẳng trong thân hook. Ghi vào
   * `ref.current` giữa lúc render là một tác dụng phụ trong một hàm đáng lẽ
   * phải thuần — với chế độ render đồng thời của React, hàm render có thể bị
   * bỏ dở và chạy lại, khiến ref mang giá trị của một lần render không bao giờ
   * được dùng tới.
   *
   * Effect này khai báo trước effect xử lý `nonce` bên dưới, và React chạy
   * effect theo đúng thứ tự khai báo, nên handler luôn là bản mới nhất khi
   * effect kia đọc tới.
   */
  const handlers = useRef<ActionResultHandlers<T>>({ onSuccess, onError })

  useEffect(() => {
    handlers.current = { onSuccess, onError }
  })
```

Có hai vấn đề chồng lên nhau ở đây, và giải cái này lại mở ra cái kia.

Vấn đề thứ nhất: handler được viết inline ở chỗ gọi, nên mỗi lần component render lại, hai hàm mũi tên ấy là hai object mới. Nếu effect chính khai `[state, onSuccess, onError]` làm dependency thì nó chạy lại ở **mọi** lần render, và toast hiện liên tục. Giữ handler trong ref cắt đứt chuyện đó: ref giữ nguyên tham chiếu qua các lần render, nên effect chính chỉ cần phụ thuộc vào `state`.

Vấn đề thứ hai sinh ra từ cách giải trên: ref phải được cập nhật, nếu không effect chính sẽ gọi handler của lần render đầu tiên mãi mãi. Cách viết cám dỗ nhất là gán thẳng:

```ts
// cách viết sai — gán ref trong lúc render
const handlers = useRef({ onSuccess, onError })
handlers.current = { onSuccess, onError }   // ← nằm trong thân hàm render
```

Cách ấy chạy đúng trong hầu hết trường hợp, và React vẫn cảnh báo. Lý do: thân component phải là một hàm thuần — cho cùng props và cùng state thì cho cùng kết quả, và không đụng vào gì bên ngoài. Ghi vào `ref.current` là đụng vào thứ nằm ngoài.

Với chế độ render đồng thời của React 19, hàm render có thể bị bỏ dở giữa chừng, hoặc bị chạy đi chạy lại để chuẩn bị cho một cập nhật có mức ưu tiên khác. Một lần render bị bỏ dở vẫn kịp ghi vào ref, và giá trị nó ghi có thể là giá trị của một lần render mà React quyết định vứt đi. Ref lúc đó mang một handler thuộc về một thực tại không bao giờ tồn tại.

Cách đúng là gán trong một effect không có mảng dependency — nghĩa là chạy sau **mọi** lần render đã được React cam kết:

```ts
// src/hooks/use-action-result.ts
  useEffect(() => {
    handlers.current = { onSuccess, onError }
  })
```

Effect chỉ chạy trên những lần render thật sự được hiển thị, nên ref luôn mang bản mới nhất và không bao giờ mang bản bị vứt đi.

Chi tiết cuối trong khối comment: thứ tự khai báo. React chạy các effect theo đúng thứ tự chúng được khai trong component. Effect cập nhật ref đứng trước effect xử lý `nonce`, nên khi effect thứ hai đọc `handlers.current`, giá trị đã được cập nhật. Đảo thứ tự hai khối ấy là gọi handler cũ đúng một lần trễ.

> **CHẾ ĐỘ HỎNG.** Toast hiện hai lần cho mỗi thao tác. Nguyên nhân phổ biến nhất: `lastNonce` bị bỏ, và Strict Mode ở chế độ dev chạy effect hai lần. Kiểm nhanh bằng cách build production (`npm run build && npm start`) — nếu hết lặp thì đúng là Strict Mode, và cách chữa là thêm lại bộ nhớ nonce chứ không phải tắt Strict Mode. Nguyên nhân thứ hai: `useActionResult` bị gọi ở hai component cùng nhận một `state`. Nguyên nhân thứ ba: `toast.success` được gọi cả trong handler lẫn trong chính Server Action qua một đường khác.

Triệu chứng ngược lại có nguyên nhân ngược lại, và cũng đáng ghi ra.

> **CHẾ ĐỘ HỎNG.** Toast hiện liên tục không dừng, trang giật. Effect đang phụ thuộc vào một hàm inline. Mở component, tìm mảng dependency của `useEffect`, và tìm trong đó bất kỳ biến nào là hàm được định nghĩa ngay trong thân component. Cách chữa: đưa hàm vào ref theo đúng mẫu ở Mục này, hoặc bọc bằng `useCallback` với dependency ổn định. Đừng chữa bằng cách bỏ trống mảng dependency — làm vậy sẽ khoá cứng handler ở lần render đầu tiên và sinh ra một lớp lỗi khác khó dò hơn nhiều.

---

## 21.6 `formDataToObject` và `zodFieldErrors`: hai hàm nối hai thế giới

Server Action nhận `FormData`, còn Zod nhận object. `FormData` cũng không phải một cấu trúc đơn giản: nó cho phép nhiều giá trị cùng một khoá, và nó chứa cả `File`.

```ts
// src/lib/validation.ts
/**
 * Đọc FormData thành object phẳng, gộp các field trùng tên thành mảng.
 * Cần vì Server Action nhận FormData chứ không nhận JSON.
 */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) continue
    const clean = key.replace(/\[\]$/, '')
    const existing = out[clean]
    if (existing === undefined) {
      out[clean] = key.endsWith('[]') ? [value] : value
    } else if (Array.isArray(existing)) {
      existing.push(value)
    } else {
      out[clean] = [existing, value]
    }
  }
  return out
}
```

Dòng 8 bỏ qua mọi `File`. Ảnh được xử lý riêng bằng `saveImages`, và để chúng lọt vào object đưa cho Zod chỉ tạo ra lỗi khó hiểu.

Dòng 9 cắt hậu tố `[]` khỏi tên khoá. Quy ước này đến từ HTML: một form muốn gửi nhiều giá trị cho cùng một khái niệm thường đặt tên `answer[]` cho mọi input. Hàm bỏ dấu ngoặc và tự biết đây là mảng.

Dòng 10–17 xử lý ba trường hợp: khoá xuất hiện lần đầu, khoá đã là mảng, và khoá đã có một giá trị đơn giờ gặp giá trị thứ hai. Trường hợp thứ ba biến một giá trị đơn thành mảng hai phần tử — cần cho những form có nhiều checkbox cùng tên mà không đặt hậu tố `[]`.

Hàm thứ hai đi ngược chiều: biến lỗi Zod thành thứ form đọc được.

```ts
// src/lib/validation.ts
/** Biến lỗi Zod thành `{ field: 'thông báo' }` để form hiển thị thẳng. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const path = issue.path.join('.') || '_form'
    if (!out[path]) out[path] = issue.message
  }
  return out
}
```

Zod trả về một mảng `issues`, mỗi issue có `path` là mảng đường dẫn tới field lỗi. `path.join('.')` biến `['answers', 0, 'answer']` thành chuỗi `'answers.0.answer'` — khớp với cách form đặt tên field lồng nhau.

Khi `path` rỗng (lỗi ở mức toàn schema, ví dụ "hai mật khẩu không giống nhau" nếu không chỉ định `path`), khoá là `'_form'` — quy ước của dự án cho lỗi không thuộc ô nào.

`if (!out[path])` giữ lại **lỗi đầu tiên** của mỗi field và bỏ những lỗi sau. Một ô mật khẩu vi phạm ba quy tắc cùng lúc sẽ chỉ hiện một câu; hiện cả ba là đẩy người dùng vào một danh sách dài ngay dưới một ô nhập.

> **TỪ HỆ THỐNG THẬT.** Hai hàm này nằm ở cuối `src/lib/validation.ts`, dưới tiêu đề `/* ── Tiện ích ── */`. Chúng được gọi cạnh nhau ở mọi Server Action có form: `formDataToObject` ở dòng dựng `raw`, `zodFieldErrors` ở dòng `return fail(...)` khi `safeParse` thất bại. Tìm nhanh mọi chỗ dùng bằng `grep -rn "zodFieldErrors" src/server/actions/` — bạn sẽ thấy chúng xuất hiện theo đúng một mẫu ở `auth.ts`, `items.ts`, `claims.ts` và `admin.ts`. Sự lặp lại ấy là cố ý: mọi form trong dự án hỏng theo cùng một cách và hiển thị lỗi theo cùng một kiểu.

---

## 21.7 Đọc `validation.ts`: bốn kỹ thuật Zod đáng học

File này là nơi mọi schema của dự án sống chung, và nó minh hoạ bốn kỹ thuật đáng mang sang dự án khác.

### `z.enum` với object hằng của Prisma

```ts
// src/lib/validation.ts
/**
 * Zod 4 nhận thẳng một object hằng dạng `{ A: 'A', B: 'B' } as const` — đúng
 * hình dạng mà Prisma sinh ra cho enum. Nhờ vậy type suy ra là union chữ
 * ('LOST' | 'FOUND') chứ không phải `string`, và Prisma Client nhận được nó
 * mà không cần ép kiểu.
 */
const enumOf = <T extends Record<string, string>>(e: T) => z.enum(e)
```

Cách viết ngây thơ là liệt kê tay: `z.enum(['LOST', 'FOUND'])`. Nó chạy, và nó tạo ra một bản sao thứ hai của danh sách enum. Thêm một `Category` mới vào `schema.prisma` thì phải nhớ sửa cả đây — và quên thì Zod từ chối giá trị mới một cách im lặng, còn form thì hiện "giá trị không hợp lệ" mà không ai hiểu vì sao.

`enumOf(Category)` lấy thẳng object mà Prisma sinh ra. Một nguồn sự thật, và thêm enum mới thì mọi schema tự biết.

### `transform` và `refine`

Hai phương thức này khác nhau ở một điểm và người mới hay nhầm. `transform` **đổi giá trị**; `refine` **kiểm tra rồi giữ nguyên giá trị**.

```ts
// src/lib/validation.ts
/** Số điện thoại Việt Nam: 10 số, bắt đầu bằng 0. Cho phép khoảng trắng và dấu chấm. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.\-()]/g, ''))
  .refine(
    (v) => v === '' || /^0\d{9}$/.test(v),
    'Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.',
  )
```

Thứ tự ở đây có chủ ý. `transform` chạy trước, xoá mọi khoảng trắng, dấu chấm, gạch ngang và ngoặc. Nhờ vậy người dùng gõ `090 123 4567`, `090.123.4567` hay `(090) 123-4567` đều được chấp nhận, và thứ lưu vào database luôn là `0901234567`. `refine` chạy sau trên chuỗi đã sạch, nên biểu thức chính quy chỉ cần lo đúng một hình dạng.

Đảo thứ tự lại thì `refine` phải chấp nhận cả bốn cách gõ — biểu thức dài gấp ba và vẫn sót trường hợp.

Chuỗi rỗng được cho qua ở `refine` vì số điện thoại là tuỳ chọn trong LostLink. Người báo mất đồ có thể chỉ để lại email.

Cùng cặp kỹ thuật ấy dùng cho thời gian, và ở đây có tới ba `refine` nối tiếp:

```ts
// src/lib/validation.ts
/**
 * Ngày giờ xảy ra. Nhận cả Date lẫn chuỗi từ input[type=datetime-local].
 * Không cho phép ngày trong tương lai: không ai mất đồ vào tuần sau.
 */
export const occurredAtSchema = z
  .union([z.date(), z.string().min(1, 'Chọn thời gian.')])
  .transform((v) => (v instanceof Date ? v : new Date(v)))
  .refine((d) => !Number.isNaN(d.getTime()), 'Thời gian không hợp lệ.')
  .refine((d) => d.getTime() <= Date.now() + 60_000, 'Thời gian không thể ở tương lai.')
  .refine(
    (d) => d.getTime() > Date.now() - 3 * 365 * 24 * 3_600_000,
    'Thời gian quá xa trong quá khứ.',
  )
```

`z.union([z.date(), z.string()])` nhận cả hai kiểu vì cùng một schema phục vụ hai đường vào: form gửi chuỗi từ `input[type=datetime-local]`, còn code gọi trực tiếp thì đưa `Date`.

Ba `refine` tách rời thay vì gộp vào một điều kiện `&&` dài, và lý do là thông báo lỗi. Người dùng chọn nhầm năm 2027 cần nghe "Thời gian không thể ở tương lai", không phải "Thời gian không hợp lệ".

Con số `+ 60_000` cho phép lệch một phút. Đồng hồ máy người dùng và đồng hồ server hiếm khi khớp tuyệt đối, và từ chối một tin vì lệch ba giây là hành vi khó hiểu.

### Discriminated union theo `kind`

LostLink có hai loại tin: báo mất và báo nhặt. Chúng giống nhau ở mười lăm field và khác nhau ở năm field — tin nhặt được có thêm thông tin về nơi giữ đồ.

Cách xử lý là tách phần chung ra rồi mở rộng:

```ts
// src/lib/validation.ts
export const lostItemSchema = itemBase.extend({
  kind: z.literal(ItemKind.LOST),
})

export const foundItemSchema = itemBase.extend({
  kind: z.literal(ItemKind.FOUND),
  storageState: enumOf(StorageState).default(StorageState.WITH_FINDER),
  holderName: z.string().trim().max(80).optional().or(z.literal('')),
  holderContact: z.string().trim().max(120).optional().or(z.literal('')),
  storageLocationId: z.string().trim().optional().or(z.literal('')),
  storageNote: z.string().trim().max(300).optional().or(z.literal('')),
})

/**
 * Union phân biệt theo `kind`. Zod chọn nhánh đúng rồi mới validate, nên
 * thông báo lỗi trỏ đúng field thay vì liệt kê lỗi của cả hai nhánh.
 */
export const itemSchema = z.discriminatedUnion('kind', [lostItemSchema, foundItemSchema])
```

Khác biệt giữa `z.union` thường và `z.discriminatedUnion` nằm ở cách báo lỗi. Với union thường, Zod thử cả hai nhánh, cả hai đều thất bại, và nó trả về lỗi của cả hai — một danh sách dài trong đó một nửa nói về những field không tồn tại trong form người dùng đang điền.

Với discriminated union, Zod đọc field `kind` trước, chọn đúng một nhánh, rồi chỉ báo lỗi của nhánh ấy. Người dùng điền form báo mất mà thiếu tên món đồ sẽ nhận đúng một câu về tên món đồ.

Điều kiện để dùng được: phải có một field mà mọi nhánh đều có và giá trị của nó phân biệt các nhánh. Ở đây là `kind`, khai bằng `z.literal` chứ không phải `z.enum`.

`z.infer` sinh ra type TypeScript từ schema, khỏi viết hai lần:

```ts
// src/lib/validation.ts
export type LostItemInput = z.infer<typeof lostItemSchema>
export type FoundItemInput = z.infer<typeof foundItemSchema>
export type ItemInput = z.infer<typeof itemSchema>
```

Nhờ vậy khi bạn viết `if (input.kind === 'FOUND')`, TypeScript thu hẹp kiểu và cho phép truy cập `input.storageState` — thứ chỉ tồn tại ở nhánh đó. Sai nhánh là lỗi lúc biên dịch, không phải lúc chạy.

---

## 21.8 Câu chuyện thật: `javascript:alert(1)` là một URL đúng cú pháp

Form đăng tin cho phép đính ảnh, và mỗi ảnh được lưu bằng một URL. Schema đầu tiên cho field ấy viết theo cách hiển nhiên nhất:

```ts
// bản đầu tiên — CHỨA LỖ HỔNG, không dùng
imageUrls: z.array(z.string().url()).max(5)
```

`z.string().url()` là phương thức có sẵn của Zod, tên nó nói đúng việc nó làm, và mọi hướng dẫn đều dùng nó. Không có lý do gì để nghi ngờ.

Vấn đề nằm ở chỗ nó làm đúng thứ tên nó nói, và thứ ấy không phải thứ ta cần. `z.string().url()` kiểm **cú pháp** của một URL. Còn `javascript:alert(1)` là một URL đúng cú pháp: `javascript` là scheme hợp lệ, phần sau dấu hai chấm là nội dung. Trình phân tích URL của trình duyệt chấp nhận nó không một lời phàn nàn.

Bây giờ hình dung chuỗi ấy đi tiếp. Nó qua Zod. Nó vào database ở column `url` của `item_images`. Trang chi tiết đọc ra và đưa vào một thẻ ảnh hoặc một liên kết. Trình duyệt gặp `javascript:` trong `href` và **chạy** phần còn lại như code — trong ngữ cảnh trang của bạn, với cookie của người đang xem.

Đó là XSS: Cross-Site Scripting, chèn code chạy được vào trang của người khác. Từ đó, một dòng lệnh đọc được nội dung trang, gửi dữ liệu đi nơi khác, hoặc gọi một Server Action nhân danh người đang đăng nhập.

Cách chữa không phải là chặn riêng `javascript:`. Chặn theo danh sách đen là trò đuổi bắt không có hồi kết — còn `data:`, `vbscript:`, `blob:`, và những scheme chưa ai nghĩ tới. Cách đúng là **danh sách trắng**: chỉ chấp nhận đúng hai dạng mà hệ thống thật sự sinh ra, từ chối mọi thứ khác.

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

Nhánh thứ nhất nhận đường dẫn nội bộ, và kèm một điều kiện nữa: không được chứa `..`. Chuỗi `/uploads/../../etc/passwd` bắt đầu đúng bằng `/uploads/` nhưng trỏ ra ngoài thư mục cho phép — kiểu tấn công gọi là path traversal. Chương 22 nói kỹ hơn.

Nhánh thứ hai dùng `new URL(value)` để phân tích rồi kiểm `protocol === 'https:'`. Chỉ đúng chuỗi `'https:'` mới qua, nên `javascript:`, `data:`, và cả `http:` đều bị từ chối. `try/catch` bắt trường hợp chuỗi không phân tích được thành URL, và trả `false` — không phân tích được thì không hợp lệ.

Đoạn cuối của khối comment nói một điều đáng suy nghĩ. Trong `createItemAction`, danh sách `imageUrls` do chính server dựng ra từ kết quả upload rồi ghi đè lên giá trị client gửi lên. Nghĩa là lớp kiểm này, ở đường đi bình thường, **không bao giờ gặp dữ liệu độc**.

Vậy nó có thừa không? Không, và lý do là nguyên tắc **defense in depth** — phòng thủ theo chiều sâu. Một lớp bảo vệ không bao giờ được là lớp duy nhất, vì lớp duy nhất sẽ hỏng vào ngày ai đó sửa code ở chỗ khác. Nếu sáu tháng nữa có người thêm một đường vào mới — một API import hàng loạt, một Server Action khác cũng dùng `itemSchema` — thì lớp kiểm này đã đứng sẵn ở đó. Lớp bảo vệ đáng giá nhất là lớp bạn không cần tới, cho tới ngày cần.

> **TỪ HỆ THỐNG THẬT.** `imageUrlSchema` nằm ở `src/lib/validation.ts` và được dùng ở hai chỗ: `itemBase.imageUrls` cho ảnh của tin, và `claimSchema.evidenceUrls` cho ảnh bằng chứng khi ai đó nhận đồ. Chỗ thứ hai mới là chỗ nguy hiểm hơn, vì ảnh bằng chứng do người yêu cầu nhận đồ tải lên và được giám thị mở ra xem — đúng kịch bản mà một payload XSS mong đợi.

Cách chữa này không miễn phí, và phần thiệt nằm ở chỗ ít ai nghĩ tới.

> **ĐÁNH ĐỔI.** Danh sách trắng chặt hơn danh sách đen, và cái giá là nó cũng chặn cả những trường hợp hợp lệ mà bạn chưa nghĩ tới. `imageUrlSchema` từ chối `http://` — nếu ngày nào đó trường tự dựng một máy chủ ảnh trong mạng nội bộ chỉ chạy HTTP, ảnh từ đó sẽ bị từ chối và thông báo lỗi thì không nói vì sao. Khi **không** nên dùng danh sách trắng chặt: khi tập giá trị hợp lệ thật sự mở và không đoán trước được. Lúc đó cách đúng là chuẩn hoá và escape ở nơi hiển thị, chứ không phải nới lỏng chỗ nhận.

---

## 21.9 Rate limit: sliding window trong RAM

Validate chặn dữ liệu sai. Nó không chặn dữ liệu đúng gửi hai nghìn lần.

`src/lib/rate-limit.ts` cài một bộ đếm theo thuật toán sliding window — cửa sổ trượt. Ý tưởng một câu: mỗi khoá giữ một danh sách thời điểm; khi có request mới, bỏ những thời điểm đã ra ngoài cửa sổ rồi đếm phần còn lại.

```ts
// src/lib/rate-limit.ts
  async hit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now()
    this.sweep(now)

    const timestamps = this.buckets.get(key) ?? []
    const fresh = timestamps.filter((t) => now - t < windowMs)

    if (fresh.length >= limit) {
      this.buckets.set(key, fresh)
      return { ok: false, remaining: 0, resetAt: fresh[0]! + windowMs }
    }

    fresh.push(now)
    this.buckets.set(key, fresh)
    return { ok: true, remaining: limit - fresh.length, resetAt: now + windowMs }
  }
```

Dòng 6 lọc bỏ những mốc thời gian đã quá cũ. Dòng 8–11 từ chối nếu số mốc còn lại đã bằng hạn mức, và tính `resetAt` bằng mốc cũ nhất cộng độ dài cửa sổ — chính là lúc một suất được giải phóng. Dòng 13–15 ghi nhận lần gọi mới.

"Cửa sổ trượt" khác "cửa sổ cố định" ở chỗ nào? Cửa sổ cố định chia thời gian thành từng khối — mỗi 15 phút một khối — và đếm trong khối. Cách ấy đơn giản hơn và có một khe hở: gửi hết hạn mức vào cuối khối này, rồi gửi hết hạn mức nữa ngay đầu khối sau, và bạn vừa gửi gấp đôi hạn mức trong vài giây. Cửa sổ trượt không có khe hở đó vì nó luôn nhìn lại đúng `windowMs` mili giây tính từ hiện tại.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Một quán ăn phát phiếu ăn miễn phí, mỗi người tối đa ba phiếu một ngày. Cách đơn giản là kẻ một bảng theo ngày: sáng mai bảng được lau sạch, ai cũng có lại ba suất. Có người phát hiện ra chỗ hở: mười một giờ đêm lấy ba phiếu, mười hai giờ đêm lấy thêm ba phiếu nữa — sáu phiếu trong một tiếng, mà bảng vẫn ghi đúng luật. Cách chặt hơn là không lau bảng, mà mỗi lần có người tới thì nhìn lại đúng hai mươi tư giờ vừa qua kể từ giây phút này. Không có mốc nào để rình, vì không có cái bảng nào được lau cả.

Hạn mức của LostLink nằm ở `src/config/site.ts`:

```ts
// src/config/site.ts
  /** Số lần gọi tối đa trong một cửa sổ, theo tên hành động. */
  rateLimit: {
    createItem: { limit: 10, windowMs: 60 * 60 * 1000 },
    createClaim: { limit: 15, windowMs: 60 * 60 * 1000 },
    search: { limit: 120, windowMs: 60 * 1000 },
    auth: { limit: 8, windowMs: 15 * 60 * 1000 },
    upload: { limit: 30, windowMs: 60 * 60 * 1000 },
  },
```

Mỗi con số là một câu trả lời cho câu hỏi "người dùng bình thường nhất làm việc này bao nhiêu lần?", nhân thêm biên độ. Mười tin mỗi giờ là rất nhiều với một học sinh và rất ít với một script.

Khoá đếm ghép tên hành động với danh tính:

```ts
// src/lib/rate-limit.ts
/**
 * Kiểm tra hạn mức cho một hành động.
 *
 * `identity` nên là userId khi đã đăng nhập, và IP khi chưa. Trộn hai loại vào
 * cùng một không gian khoá là cố ý: một người chưa đăng nhập không được mượn
 * hạn mức của người đã đăng nhập và ngược lại.
 */
export async function checkRateLimit(
  action: string,
  identity: string,
  config: { limit: number; windowMs: number },
): Promise<RateLimitResult> {
  return rateLimitStore.hit(`${action}:${identity}`, config.limit, config.windowMs)
}
```

Phía gọi dựng `identity` theo đúng nguyên tắc ấy:

```ts
// src/server/actions/items.ts
/** Khoá dùng cho rate limit: userId khi đã đăng nhập, IP khi chưa. */
async function identity(userId?: string | null): Promise<string> {
  if (userId) return `u:${userId}`
  const h = await headers()
  return `ip:${h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'}`
}
```

Tiền tố `u:` và `ip:` giữ cho hai không gian khoá không đụng nhau. `x-forwarded-for` là header mà proxy điền vào với IP thật của người dùng; nó có thể chứa nhiều IP ngăn bằng dấu phẩy, và IP đầu tiên là của client.

### Đánh đổi phải nói rõ

Bộ đếm nằm trong RAM của một tiến trình, và comment đầu file không giấu chuyện đó:

```ts
// src/lib/rate-limit.ts
 * ĐÁNH ĐỔI cần nói rõ: bộ đếm nằm trong RAM của một tiến trình. Khi deploy
 * lên Vercel với nhiều instance, mỗi instance đếm riêng, nên hạn mức thực tế
 * bằng hạn mức nhân số instance. Với quy mô một trường học thì chấp nhận được,
 * và nó chặn được đúng thứ cần chặn: một người bấm gửi form hai mươi lần.
 *
 * Khi cần chặt hơn, thay `MemoryStore` bằng Redis (Upstash) mà không phải sửa
 * chỗ gọi — interface `RateLimitStore` giữ nguyên.
```

Với ba instance chạy song song, hạn mức tám lần đăng nhập trở thành hai mươi tư — vì mỗi instance có bộ đếm riêng và request được chia ngẫu nhiên giữa chúng. Con số ấy vẫn chặn được người bấm nút liên tục, và không chặn được một cuộc tấn công có tổ chức.

Cách viết code chuẩn bị sẵn đường thoát:

```ts
// src/lib/rate-limit.ts
export interface RateLimitStore {
  hit(key: string, limit: number, windowMs: number): Promise<RateLimitResult>
}
```

Interface chỉ có một phương thức, và `MemoryStore` là một cài đặt của nó. Đổi sang Redis nghĩa là viết một class khác cài cùng interface. Không một dòng nào ở tầng gọi phải sửa — đó là lý do phương thức được khai `async` dù bản trong RAM không cần chờ gì.

Còn một chi tiết nữa, và nó là cùng một mẫu với `db.ts` ở Chương 18:

```ts
// src/lib/rate-limit.ts
const globalForRateLimit = globalThis as unknown as { rateLimitStore?: RateLimitStore }
export const rateLimitStore: RateLimitStore = globalForRateLimit.rateLimitStore ?? new MemoryStore()
if (process.env.NODE_ENV !== 'production') globalForRateLimit.rateLimitStore = rateLimitStore
```

Ở chế độ dev, Next.js nạp lại module mỗi khi bạn sửa file. Không cache vào `globalThis` thì mỗi lần sửa code sinh ra một `MemoryStore` mới và mọi bộ đếm về 0 — rate limit trở nên vô hình trong lúc phát triển, rồi bất ngờ xuất hiện trên production.

### Cờ `DISABLE_RATE_LIMIT` và điều kiện quan trọng hơn cờ

```ts
// src/lib/rate-limit.ts
/**
 * Rate limit có bị tắt không.
 *
 * Bài toán thật gặp phải khi viết test end-to-end: bộ test đăng nhập hàng chục
 * lần trong vài phút, tất cả từ cùng một địa chỉ IP (`::1`). Hạn mức 8 lần / 15
 * phút — đúng cho người thật — làm mọi test sau lần thứ tám đỏ hết.
 *
 * Cách xử lý: một cờ môi trường tắt được rate limit, **và cờ đó chỉ có tác dụng
 * khi không phải production**. Điều kiện thứ hai quan trọng hơn cờ: nếu ai đó
 * lỡ tay đặt `DISABLE_RATE_LIMIT=1` trên server thật, nó vẫn không có tác dụng.
 *
 * Bản thân bộ đếm vẫn được test riêng ở `tests/rate-limit.test.ts`, nên tắt nó
 * ở e2e không làm mất phần kiểm tra hành vi này.
 */
function isDisabled() {
  return process.env.NODE_ENV !== 'production' && process.env.DISABLE_RATE_LIMIT === '1'
}
```

Hàm một dòng này minh hoạ một nguyên tắc thiết kế đáng mang theo: **một công tắc nguy hiểm nên có hai điều kiện, và điều kiện thứ hai không do con người đặt.**

Cờ `DISABLE_RATE_LIMIT` do người đặt, và người thì nhầm. Ai đó chép nguyên file `.env` từ máy mình lên server; ai đó bật cờ để dò một lỗi rồi quên tắt. `NODE_ENV !== 'production'` thì không do người đặt trong luồng bình thường — Next.js tự đặt nó thành `production` khi chạy `next build`. Ghép hai điều kiện bằng `&&`, sai lầm của con người không đủ để mở cửa.

Câu cuối khối comment cũng đáng học: tắt rate limit trong e2e không làm mất phần kiểm tra hành vi ấy, vì bộ đếm được test riêng ở tầng đơn vị. Đó là cách hợp lệ để hai loại test không giẫm chân nhau — mỗi loại kiểm một thứ, và không loại nào kiểm được cả hai.

---

## 21.10 `revalidatePath`: nói với Next.js rằng dữ liệu đã cũ

Next.js cache kết quả render của Server Component. Một trang danh sách được render một lần rồi phục vụ lại cho những request sau, cho tới khi có gì đó nói rằng dữ liệu đã đổi.

Sau khi một action ghi vào database, chính nó phải nói câu đó:

```ts
// src/server/actions/items.ts
  revalidatePath('/tin')
  revalidatePath('/')
  revalidatePath('/thong-ke')
```

Ba lời gọi ứng với ba trang bị ảnh hưởng khi có tin mới: danh sách tin, trang chủ (có số liệu chạy thật), và trang thống kê. Thiếu một trong ba thì trang đó hiển thị số cũ cho tới lần build sau — một lỗi khó dò, vì trên máy bạn ở chế độ dev, cache hoạt động khác và mọi thứ trông vẫn đúng.

Quy tắc thực dụng: sau mỗi lệnh ghi, tự hỏi *trang nào đang hiển thị dữ liệu vừa đổi?* rồi gọi `revalidatePath` cho từng trang. Gọi thừa thì mất một lần render; gọi thiếu thì người dùng nhìn thấy số sai.

`revalidatePath` chỉ đánh dấu cache là cũ, không render lại ngay. Lần request tiếp theo tới đường dẫn đó sẽ render lại. Cặp `router.push` và `router.refresh()` ở phía client bổ sung phần còn lại: `push` chuyển trang, `refresh` bắt Next.js lấy lại dữ liệu server cho trang hiện tại.

---

## 21.11 `createItemAction` từ đầu tới cuối

Đến đây mọi mảnh đã đủ. Action này là action phức tạp nhất dự án, và nó ghép tất cả những gì chương này nói.

**Khối 1 — danh tính và rate limit.**

```ts
// src/server/actions/items.ts
export async function createItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<{ publicId: string; matchCount: number }>> {
  const user = await getCurrentUser()

  try {
    await enforceRateLimit('createItem', await identity(user?.id), rules.rateLimit.createItem)
  } catch (error) {
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }
```

`getCurrentUser` chứ không phải `requireUser` — vì báo mất đồ không cần đăng nhập, theo quyết định sản phẩm ở Chương 20. `user` có thể là `null`, và phần còn lại của hàm phải xử lý được điều đó.

Rate limit chạy **trước** mọi việc khác. Đặt nó sau bước validate thì một kẻ tấn công vẫn buộc server chạy Zod hai nghìn lần.

**Khối 2 — ảnh.**

```ts
// src/server/actions/items.ts
  // Ảnh đi riêng vì FormData giữ chúng dưới dạng File, không phải chuỗi.
  const files = formData.getAll('images').filter((f): f is File => f instanceof File)
  let uploaded: Awaited<ReturnType<typeof saveImages>> = []

  if (files.some((file) => file.size > 0)) {
    try {
      await enforceRateLimit('upload', await identity(user?.id), rules.rateLimit.upload)
      uploaded = await saveImages(files)
    } catch (error) {
      if (error instanceof RateLimitError) return fail(error.message)
      return fail(error instanceof Error ? error.message : 'Không tải được ảnh lên.')
    }
  }
```

`(f): f is File => f instanceof File` là một type predicate — cách nói với TypeScript rằng sau bộ lọc này, mảng chỉ còn `File`. Không có nó, kiểu vẫn là `(File | string)[]`.

Upload có hạn mức riêng, chặt hơn nữa, vì nó tốn CPU và ổ đĩa chứ không chỉ một dòng database. Chương 22 dành cả chương cho `saveImages`.

**Khối 3 — validate.**

```ts
// src/server/actions/items.ts
  const imageUrls = uploaded.map((image) => image.url)
  const raw = { ...formDataToObject(formData), imageUrls }
  const parsed = itemSchema.safeParse(raw)
  if (!parsed.success) {
    return fail('Vui lòng kiểm tra lại các ô được đánh dấu.', zodFieldErrors(parsed.error))
  }

  const input = parsed.data
```

Dòng 2 là dòng đáng nhìn kỹ nhất trong cả hàm. Thứ tự trong object spread quyết định ai thắng: `imageUrls` viết **sau** nên nó ghi đè lên bất kỳ giá trị `imageUrls` nào client gửi lên. Nghĩa là danh sách ảnh cuối cùng luôn do server dựng từ kết quả upload thật, không bao giờ do client quyết định. Đảo thứ tự hai vế thì client tự đặt được URL ảnh — và `imageUrlSchema` ở Mục 21.8 trở thành lớp phòng thủ duy nhất thay vì lớp thứ hai.

`safeParse` trả về `{ success, data }` hoặc `{ success, error }` thay vì ném lỗi. Với Server Action thì đây là dạng cần dùng, vì lỗi validate là lỗi nghiệp vụ chứ không phải lỗi lập trình.

Sau dòng 7, `input` mang kiểu đã thu hẹp và mọi field đã đúng kiểu — `occurredAt` là `Date` thật, `category` là union chữ, `contactPhone` đã sạch dấu chấm.

**Khối 4 — kiểm tra nghiệp vụ mà Zod không kiểm được.**

```ts
// src/server/actions/items.ts
  const location = await db.location.findUnique({
    where: { id: input.locationId },
    select: { id: true, isActive: true },
  })
  if (!location?.isActive) {
    return fail('Vị trí này không còn dùng được. Chọn lại giúp mình.', {
      locationId: 'Chọn một vị trí trong danh sách.',
    })
  }
```

Zod kiểm được `locationId` là chuỗi không rỗng. Nó không kiểm được vị trí ấy có tồn tại trong database và có còn hoạt động không — kiểm tra đó cần một query.

Đây là ranh giới đáng nhớ: **Zod lo hình dạng, database lo sự tồn tại.** Nhét query vào một `refine` là làm schema trở nên async, chậm, và không test được nếu không dựng database.

Thông báo trả về có cả `message` chung lẫn `errors.locationId` — toast hiện câu đầu, và ô chọn vị trí được tô đỏ kèm câu thứ hai.

**Khối 5 — ghi và chạy matching.**

```ts
// src/server/actions/items.ts
  const item = await createItemRecord({
    kind: input.kind,
    title: input.title,
    description: input.description,
    distinguishingMarks: input.distinguishingMarks || null,
    // …
    reporterId: user?.id ?? null,
```

`reporterId: user?.id ?? null` là chỗ quyết định sản phẩm "báo mất không cần đăng nhập" biến thành code. Tin ẩn danh có `reporterId` là `null`, và mọi chỗ đọc field ấy về sau phải xử lý được `null` — kể cả `canEditItem` ở Chương 20.

Chuỗi `input.distinguishingMarks || null` dùng `||` chứ không `??`, và ở đây khác biệt có ý nghĩa: schema cho phép chuỗi rỗng, mà chuỗi rỗng nên được lưu thành `null` chứ không thành `''`. `??` chỉ thay `null` và `undefined`, không thay `''`.

```ts
// src/server/actions/items.ts
  // Ghép nối chạy ngay tại đây, không đẩy sang job nền: người vừa đăng tin
  // muốn thấy gợi ý ngay ở màn hình kế tiếp, và với quy mô một trường học thì
  // vài chục phép chấm điểm chỉ mất vài chục mili giây.
  const { suggestions, created } = await runMatching(item.id)
```

Quyết định chạy đồng bộ được giải thích ngay tại chỗ, kèm điều kiện khiến nó đúng: quy mô một trường học. Ở quy mô khác, câu trả lời khác.

**Khối 6 — thông báo cho phía bên kia.**

```ts
// src/server/actions/items.ts
  // Bao cho phia ben kia, nhung CHI voi nhung cap vua duoc tao lan dau.
  // Kiem theo tung cap chu khong kiem `created.length > 0`: neu chi kiem tong,
  // mot cap cu nam chung danh sach voi mot cap moi cung bi gui thong bao lai.
  const createdPairs = new Set(created.map((pair) => `${pair.lostItemId}:${pair.foundItemId}`))

  for (const suggestion of suggestions) {
    if (!createdPairs.has(`${suggestion.lostItemId}:${suggestion.foundItemId}`)) continue

    const counterpartReporterId = suggestion.counterpart.reporterId
    if (!counterpartReporterId || counterpartReporterId === user?.id) continue
```

Comment mô tả một lỗi cụ thể đã được nghĩ tới và tránh: `runMatching` trả về **mọi** gợi ý cho tin này, cả cũ lẫn mới, còn `created` chỉ chứa những cặp vừa được tạo. Kiểm tổng thay vì kiểm từng cặp sẽ gửi lại thông báo cho những cặp đã báo từ tuần trước.

`Set` dùng để tra nhanh, với khoá là hai id nối bằng dấu hai chấm.

Hai điều kiện `continue` cuối lọc tiếp: bỏ qua tin ẩn danh (không có ai để báo), và bỏ qua trường hợp cả hai tin đều của cùng một người — không ai muốn nhận thông báo về chính mình.

**Khối 7 — audit, revalidate, trả kết quả.**

```ts
// src/server/actions/items.ts
  await audit({
    actorId: user?.id,
    action: 'item.create',
    entity: 'Item',
    entityId: item.id,
    after: { publicId: item.publicId, kind: item.kind, title: item.title },
  })

  revalidatePath('/tin')
  revalidatePath('/')
  revalidatePath('/thong-ke')

  return succeed(
    suggestions.length > 0
      ? `Đã đăng tin ${item.publicId}. Hệ thống tìm thấy ${suggestions.length} tin có thể khớp.`
      : `Đã đăng tin ${item.publicId}. Hệ thống sẽ báo cho bạn ngay khi có tin khớp.`,
    { publicId: item.publicId, matchCount: suggestions.length },
  )
}
```

Thông báo trả về khác nhau theo kết quả, và cả hai đều nói cho người dùng biết **chuyện gì xảy ra tiếp theo**. Câu thứ hai đặc biệt đáng học: không tìm thấy gì là một kết quả bình thường, và nói "hệ thống sẽ báo cho bạn" biến một sự im lặng thành một lời hứa.

`data` mang `publicId` để form chuyển hướng tới trang chi tiết, và `matchCount` để trang đó biết có nên cuộn xuống phần gợi ý không.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn nhìn Server Action chạy thật: mở terminal ở `lostlink-school/`, chạy `npm run dev`, mở `http://localhost:3000/bao-mat`. Bật DevTools của trình duyệt, vào tab Network, lọc theo `Fetch/XHR`. Điền form rồi bấm Gửi — bạn sẽ thấy một request POST tới chính đường dẫn `/bao-mat`, với header `Next-Action` chứa mã định danh của action. Bấm vào request đó, xem tab Payload: đó chính là `FormData` mà `createItemAction` nhận được. Đây là bằng chứng cụ thể nhất cho câu "Server Action là một endpoint HTTP".

---

## 21.12 Tự kiểm tra

1. `'use server'` làm gì với một hàm export? Mô tả ba việc bundler làm khi gặp chỉ thị này.
2. Vì sao mọi kiểm tra viết trong React không tính là bảo mật? Nêu cách một người bỏ qua chúng.
3. Viết lại hàm `deleteItemAction(itemId, userId)` ở Mục 21.2 cho đúng, và giải thích vì sao bản mới không giả mạo được.
4. Vì sao gộp điều kiện sở hữu vào `where` của query tốt hơn tra rồi kiểm sau?
5. Năm field của `ActionState` mỗi field làm gì? Cái nào chỉ tồn tại vì phía client cần?
6. Phân biệt lỗi nghiệp vụ và lỗi lập trình. Với mỗi loại, Server Action phải làm gì?
7. Vì sao dòng `throw error` ở cuối mỗi khối `catch` là dòng quan trọng nhất trong khối đó?
8. Vì sao `idleState` mang kiểu `ActionState<never>` mà không phải `ActionState<unknown>`? Cái giá của lựa chọn đó lộ ra ở đâu?
9. `useActionState` trả về ba thứ. Mỗi thứ dùng vào việc gì trong JSX?
10. Vì sao `<form action={formAction}>` gửi được cả khi JavaScript chưa tải xong, còn `onClick` thì không?
11. Giải thích `nonce` bằng một tình huống người dùng cụ thể. Bỏ nó đi thì họ nhìn thấy gì?
12. Vì sao `lastNonce` cần thiết dù đã có `nonce`?
13. Vì sao ref chứa handler phải được gán trong `useEffect` chứ không gán thẳng trong thân hook? Chế độ render nào của React làm cách gán thẳng trở nên sai?
14. Vì sao effect cập nhật ref phải khai **trước** effect xử lý `nonce`?
15. `formDataToObject` xử lý ba trường hợp khi gặp khoá trùng tên. Kể ra và nói khi nào gặp mỗi trường hợp.
16. Vì sao `zodFieldErrors` chỉ giữ lỗi đầu tiên của mỗi field?
17. `enumOf(Category)` hơn `z.enum(['CALCULATOR', 'BOTTLE', ...])` ở chỗ nào? Điều gì xảy ra khi thêm một `Category` mới nếu viết theo cách thứ hai?
18. Phân biệt `transform` và `refine`. Trong `phoneSchema`, vì sao `transform` phải chạy trước?
19. Vì sao `occurredAtSchema` có ba `refine` tách rời thay vì một điều kiện gộp?
20. `z.discriminatedUnion` khác `z.union` ở chỗ nào về thông báo lỗi? Điều kiện để dùng được là gì?
21. Kể lại lỗi `z.string().url()`: chuỗi nào đi lọt, nó gây hại ở đâu, và vì sao chặn theo danh sách đen là sai hướng?
22. `imageUrlSchema` chấp nhận hai dạng. Với mỗi dạng, nói nó chặn được gì.
23. Nếu `createItemAction` đã ghi đè `imageUrls` bằng dữ liệu server thì `imageUrlSchema` có thừa không? Trả lời bằng nguyên tắc defense in depth.
24. Sliding window khác fixed window ở chỗ nào? Nêu khe hở của cách thứ hai.
25. Với ba instance chạy song song, hạn mức thật của rate limit trong RAM là bao nhiêu? Cách sửa nếu cần chặt hơn?
26. Vì sao `isDisabled()` có hai điều kiện, và vì sao điều kiện thứ hai quan trọng hơn cờ?
27. `revalidatePath` làm gì, và làm gì **không**? Gọi thiếu thì người dùng nhìn thấy gì?
28. Trong `const raw = { ...formDataToObject(formData), imageUrls }`, đảo thứ tự hai vế thì lỗ hổng gì mở ra?
29. Vì sao rate limit được gọi **trước** bước validate chứ không sau?
30. Vì sao khối gửi thông báo kiểm từng cặp thay vì kiểm `created.length > 0`?

---

## 21.13 Prompt cho chương này

### Prompt 1 — Viết một Server Action đầy đủ theo quy ước dự án

```text
# ROLE
Bạn là backend engineer viết Server Action cho Next.js 16 App Router, quen với
việc coi mọi tham số đầu vào là dữ liệu từ Internet.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7, Zod 4.
Server Action trong Next.js là HTTP endpoint công khai: bất kỳ ai cũng gửi
request tới được mà không đi qua giao diện. Vì vậy KHÔNG bao giờ nhận userId
hay role qua tham số.
Quy ước đã có sẵn trong dự án, dùng lại chứ không viết mới:
  - type ActionState<T> = { ok, message?, errors?, data?, nonce? }
    từ '@/server/actions/types', kèm hai hàm fail(message, errors?) và
    succeed(message, data?)
  - requireUser(), requireRole(minimum), AuthError (có field code là
    'UNAUTHENTICATED' | 'FORBIDDEN') từ '@/server/session'
  - formDataToObject(formData), zodFieldErrors(zodError) từ '@/lib/validation'
  - enforceRateLimit(action, identity, config) và RateLimitError
    từ '@/lib/rate-limit'; hạn mức đọc từ rules.rateLimit ở '@/config/site'
  - db từ '@/server/db'
Server Action KHÔNG ném lỗi ra ngoài: lỗi nghiệp vụ biến thành
{ ok: false, message }, còn lỗi lập trình thì để nó nổ.

# GOAL
Viết action `reportAbuseAction(prevState, formData)` cho phép người đã đăng
nhập báo cáo một tin có nội dung không phù hợp.
Kết quả cuối cùng là một hàm dán được vào src/server/actions/items.ts.

# CONSTRAINTS
- Không nhận userId qua tham số
- Không dùng `any`
- Không ném lỗi ra ngoài cho lỗi nghiệp vụ
- Không viết lại ActionState, fail, succeed hay bất kỳ tiện ích nào đã có
- Không dùng try/catch bọc cả hàm; chỉ bọc đúng chỗ có thể ném lỗi đã biết

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Thứ tự các bước bắt buộc: (a) lấy danh tính bằng requireUser;
   (b) rate limit; (c) validate bằng Zod; (d) kiểm tra nghiệp vụ cần
   database; (e) ghi; (f) revalidatePath; (g) trả succeed.
3. Rate limit phải chạy TRƯỚC bước validate, và giải thích lý do bằng một
   comment một dòng.
4. Mỗi khối try/catch phải kết thúc bằng `throw error` cho những lỗi không
   nhận ra.
5. Thông báo lỗi viết bằng tiếng Việt tự nhiên, xưng hô với người dùng, và
   không tiết lộ tin đó có tồn tại hay không khi người dùng không có quyền
   xem nó.
6. Viết cả schema Zod đi kèm, đặt trong cùng khối code, dùng z.enum với một
   object hằng chứ không liệt kê chuỗi.

# OUTPUT
Trả về đúng một khối code TypeScript chứa schema và hàm action.
Không kèm lời dẫn, không giải thích ngoài comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Hàm không có tham số nào mang danh tính người dùng
- [ ] enforceRateLimit được gọi trước safeParse
- [ ] Mọi catch đều có throw error ở nhánh cuối
- [ ] Dùng safeParse chứ không dùng parse
- [ ] Có ít nhất một revalidatePath
- [ ] Không có `any` và không tự định nghĩa lại ActionState
```

**Vì sao prompt này viết như vậy.** Khối liệt kê tiện ích sẵn có ở CONTEXT tồn tại vì thói quen tệ nhất của mô hình khi viết một hàm mới là **tự định nghĩa lại mọi thứ nó cần** — một `ActionState` riêng, một hàm `fail` riêng, một cách xử lý lỗi riêng. Kết quả là code chạy được và không khớp với phần còn lại của dự án, và bạn phát hiện ra ba tuần sau khi một form hiển thị lỗi khác kiểu mọi form kia. RULES số 2 liệt kê thứ tự bảy bước vì thứ tự ở đây là nội dung chứ không phải hình thức: rate limit sau validate là một lỗi thật, và mô hình không tự biết điều đó nếu không được nói. RULES số 4 chỉ đích danh `throw error` vì đó là dòng bị bỏ quên thường xuyên nhất, và bỏ quên nó biến mọi lỗi hệ thống thành một thông báo sai. RULES số 5 mô tả một yêu cầu bảo mật bằng **hành vi quan sát được** ("không tiết lộ tin đó có tồn tại hay không") thay vì bằng chữ "an toàn" — cách thứ nhất kiểm được, cách thứ hai không.

### Prompt 2 — Viết schema Zod cho một form có hai nhánh

```text
# ROLE
Bạn là engineer viết schema validation bằng Zod 4, quen với việc thiết kế
thông báo lỗi cho người dùng cuối chứ không cho lập trình viên.

# CONTEXT
Dự án LostLink School. Zod 4, TypeScript 5.9 strict.
Zod 4 nhận thẳng một object hằng dạng { A: 'A', B: 'B' } as const trong
z.enum — đúng hình dạng mà Prisma sinh ra cho enum. Dự án có sẵn helper:
  const enumOf = <T extends Record<string, string>>(e: T) => z.enum(e)
Các enum Prisma đã import sẵn: Category, ColorTag, ItemKind, StorageState.
Form gửi dữ liệu dưới dạng FormData, nên mọi giá trị số và boolean đến dưới
dạng chuỗi.
Người dùng là học sinh cấp ba, nhập liệu trên điện thoại, hay gõ thừa khoảng
trắng và hay bỏ trống ô không bắt buộc — ô bỏ trống đến server dưới dạng
chuỗi rỗng chứ không phải undefined.

# GOAL
Viết schema cho form "đăng ký nhận thông báo": người dùng chọn nhận thông báo
qua kênh nào, và tuỳ kênh mà phải điền thông tin khác nhau.
  - kênh EMAIL: bắt buộc có địa chỉ email
  - kênh TELEGRAM: bắt buộc có chat id gồm 6 tới 12 chữ số
Kết quả cuối cùng là schema mà safeParse trả về lỗi trỏ đúng field.

# CONSTRAINTS
- Không dùng z.union thường cho hai nhánh; phải dùng discriminatedUnion
- Không liệt kê giá trị enum bằng mảng chuỗi
- Không dùng z.string().url() cho bất kỳ field nào
- Không để chuỗi rỗng lọt qua như một giá trị hợp lệ ở field bắt buộc
- Không viết thông báo lỗi bằng tiếng Anh

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Field phân biệt hai nhánh phải khai bằng z.literal.
3. Mọi field chuỗi phải .trim() trước khi kiểm độ dài.
4. Field tuỳ chọn phải chấp nhận cả chuỗi rỗng, dùng mẫu
   .optional().or(z.literal('')).
5. Mỗi thông báo lỗi phải nói người dùng cần LÀM GÌ, không chỉ nói cái gì sai.
   Ví dụ đạt: "Nhập email để nhận thông báo." Ví dụ không đạt: "Invalid email".
6. Xuất cả type suy ra bằng z.infer.
7. Sau khối code, viết một bảng ba cột: input mẫu, kết quả mong đợi (pass hay
   fail), thông báo lỗi nếu fail. Bảng phải có ít nhất một dòng cho mỗi nhánh
   và một dòng cho trường hợp biên.

# OUTPUT
Trả về theo thứ tự: (1) một khối code TypeScript; (2) bảng Markdown ba cột.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Dùng z.discriminatedUnion, không dùng z.union
- [ ] Field phân biệt khai bằng z.literal ở cả hai nhánh
- [ ] Mọi field chuỗi có .trim()
- [ ] Không có thông báo lỗi nào bằng tiếng Anh
- [ ] Mọi thông báo lỗi đều chứa một động từ chỉ việc người dùng cần làm
- [ ] Bảng có ít nhất một dòng cho trường hợp biên
```

**Vì sao prompt này viết như vậy.** Câu ở CONTEXT về "ô bỏ trống đến server dưới dạng chuỗi rỗng chứ không phải undefined" là thứ quyết định phân nửa các quyết định trong file, và mô hình không tự biết nếu không được nói — nó sẽ viết `.optional()` cho field tuỳ chọn, và schema sẽ từ chối mọi form có ô trống với một lỗi khó hiểu. RULES số 5 định nghĩa chất lượng thông báo lỗi bằng **một phép thử kiểm được** (phải chứa một động từ chỉ việc cần làm) kèm một ví dụ đạt và một ví dụ không đạt; yêu cầu "viết thông báo lỗi thân thiện" thì mỗi mô hình hiểu một kiểu. RULES số 7 — bảng ca kiểm thử — là cách rẻ nhất để phát hiện schema sai: nếu bảng ghi một input mẫu là "pass" mà bạn đọc schema thấy nó phải fail, bạn có ngay chỗ để kiểm, và thường thì bảng đúng còn schema sai. CONSTRAINTS "không dùng z.string().url()" tồn tại vì Mục 21.8, và nó nằm ở đây chứ không ở RULES vì nó là lệnh cấm tuyệt đối chứ không phải hướng dẫn.

### Prompt 3 — Gom một effect lặp lại thành hook dùng chung

```text
# ROLE
Bạn là React engineer thành thạo React 19, quen với các quy tắc về hook và
với chế độ render đồng thời.

# CONTEXT
Dự án LostLink School. React 19.2, Next.js 16 App Router, TypeScript strict.
Mọi Server Action trả về cùng một hình dạng:
  type ActionState<T> = {
    ok: boolean
    message?: string
    errors?: Record<string, string>
    data?: T
    nonce?: number   // đổi sau MỖI lần chạy, kể cả khi kết quả giống hệt
  }
State ban đầu là { ok: false, nonce: 0 }.
Chín component đang chép cùng một đoạn useEffect để phản ứng khi action chạy
xong: hiện toast, đóng dialog, chuyển trang, gọi router.refresh().
Chỗ gọi luôn truyền handler dưới dạng hàm mũi tên viết inline, nên tham chiếu
của chúng đổi ở mỗi lần render.
React ở chế độ Strict Mode chạy effect hai lần trong môi trường dev.

# GOAL
Viết hook `useActionResult(state, { onSuccess, onError })` thay cho chín bản
sao đó. Kết quả cuối cùng là file src/hooks/use-action-result.ts.

# CONSTRAINTS
- Không dùng `any`
- Không để effect phụ thuộc vào onSuccess hay onError trực tiếp
- Không gán vào ref.current trong thân hook (chỉ được gán trong effect)
- Không dùng useCallback ở phía hook để "sửa" tham chiếu của handler — việc
  đó phải do hook tự xử lý, không đẩy trách nhiệm về chỗ gọi
- Không hiện gì khi state vẫn là state ban đầu

# RULES
1. Dòng đầu là 'use client', sau đó là comment ghi đường dẫn file.
2. Hook phải chạy handler đúng MỘT lần cho mỗi lần action chạy, kể cả khi
   Strict Mode chạy effect hai lần.
3. Hook phải chạy handler cả khi hai lần chạy liên tiếp cho kết quả giống hệt
   nhau. Giải thích cơ chế làm được điều đó bằng một comment.
4. Viết comment giải thích VÌ SAO việc gán ref phải nằm trong effect, nhắc
   tới chế độ render đồng thời.
5. Nếu thứ tự khai báo giữa các effect có ý nghĩa, nói rõ trong comment.
6. Hook phải generic theo kiểu của `data`.
7. Không gọi onError khi action thất bại mà không có message.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung file.
Không kèm lời dẫn, không giải thích ngoài comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mảng dependency của effect chính không chứa onSuccess hay onError
- [ ] Có một ref nhớ nonce đã xử lý, để Strict Mode không làm chạy hai lần
- [ ] Việc gán handler vào ref nằm trong một useEffect không có mảng dependency
- [ ] Effect gán ref được khai trước effect xử lý nonce
- [ ] state.nonce bằng 0 hoặc undefined thì không gọi handler nào
- [ ] Hook có tham số kiểu generic và không dùng `any`
```

**Vì sao prompt này viết như vậy.** Ba dòng CONTEXT về `nonce`, về handler inline, và về Strict Mode mô tả **ba lực đẩy nhau** tạo ra thiết kế cuối cùng; đưa cả ba vào là cách duy nhất để mô hình tìm ra lời giải có ref chứ không phải một `useEffect` ngây thơ. CONSTRAINTS "không dùng useCallback ở phía hook để sửa tham chiếu" chặn một lời giải sai mà nghe rất hợp lý: bảo chỗ gọi bọc handler bằng `useCallback`. Cách ấy đẩy gánh nặng về chín chỗ gọi, và chỉ cần một chỗ quên là hook chạy sai ở đúng chỗ đó — tức là quay lại đúng vấn đề mà hook sinh ra để giải. RULES số 4 yêu cầu comment nhắc tới chế độ render đồng thời, và đây không phải yêu cầu trang trí: nếu mô hình viết được câu giải thích ấy thì nó thật sự hiểu vì sao, còn nếu nó viết một câu chung chung thì bạn biết code có thể đúng vì may. RULES số 7 là trường hợp biên nhỏ mà thật — một action trả về `{ ok: false }` không kèm message (ví dụ khi chỉ muốn dừng lặng lẽ) sẽ khiến `onError(undefined)` được gọi, và toast hiện ra một dòng trống.

---

## 21.14 Nếu bị kẹt

**`Error: Functions cannot be passed directly to Client Components`.** Bạn đang truyền một hàm thường (không phải Server Action) từ Server Component xuống Client Component. Thêm `'use server'` ở đầu file chứa hàm đó, hoặc chuyển hàm sang một file trong `src/server/actions/`.

**`Only async functions are allowed to be exported in a "use server" file`.** Một file có `'use server'` chỉ được export hàm `async`. Nếu bạn cần export một hằng số hay một type, chuyển nó sang file khác — thường là `types.ts` hoặc `validation.ts`.

**Form gửi đi nhưng không có gì xảy ra, không lỗi, không toast.** Kiểm theo thứ tự: (1) `<form action={formAction}>` đã dùng `formAction` từ `useActionState` chưa, hay đang dùng thẳng tên action; (2) `useActionResult` đã được gọi chưa; (3) mở tab Network xem request POST có được gửi không — nếu không, nút Submit có thể đang nằm ngoài thẻ `<form>`.

**Lỗi hiện ở toast nhưng không hiện dưới ô input.** Khoá trong `errors` không khớp với `name` của input. Mở DevTools, `console.log(state.errors)` để xem khoá thật, rồi so với thuộc tính `name`. Với field lồng nhau, khoá có dạng `answers.0.answer`.

**Toast hiện hai lần.** Xem hộp CHẾ ĐỘ HỎNG thứ nhất ở Mục 21.5.

**Toast hiện liên tục, trang giật.** Xem hộp CHẾ ĐỘ HỎNG thứ hai ở Mục 21.5.

**`Cannot read properties of undefined (reading 'publicId')` trong handler `onSuccess`.** `data` là `T | undefined` theo kiểu, và action có thể trả về `succeed(message)` không kèm data ở một nhánh nào đó. Dùng `data?.publicId` và kiểm trước khi dùng.

**Zod báo lỗi ở một field mà form không có ô nào tên đó.** Thường là do `formDataToObject` bỏ qua `File` còn schema thì vẫn đòi field ấy, hoặc do tên input có hậu tố `[]` mà schema khai field không phải mảng. In `formDataToObject(formData)` ra console ở server để xem object thật trông thế nào.

**Giá trị số luôn bị Zod từ chối.** `FormData` chỉ chứa chuỗi. Dùng `z.coerce.number()` thay vì `z.number()`, như `approximateValue` và `take` trong `validation.ts`.

**Ô bỏ trống bị báo lỗi dù không bắt buộc.** Ô trống gửi lên chuỗi rỗng, không phải `undefined`, nên `.optional()` một mình không đủ. Dùng mẫu `.optional().or(z.literal(''))` như các field tuỳ chọn trong `itemBase`.

**`Bạn thao tác hơi nhanh. Thử lại sau ... giây.` khi đang phát triển.** Rate limit đã chặn. Đặt `DISABLE_RATE_LIMIT="1"` trong `.env` rồi khởi động lại `npm run dev`. Cờ này không có tác dụng khi `NODE_ENV` là `production`, nên nó an toàn để giữ trong `.env` của máy bạn.

**Trang danh sách vẫn hiện dữ liệu cũ sau khi đăng tin mới.** Thiếu `revalidatePath` cho đường dẫn đó, hoặc thiếu `router.refresh()` ở phía client sau khi chuyển trang. Xem Mục 21.10.

**Đọc thêm ở đâu.** Tài liệu Server Actions nằm ở `nextjs.org/docs/app/getting-started/updating-data`; phần *Security* trong đó ngắn nhưng đáng đọc kỹ. `react.dev/reference/react/useActionState` giải thích hook và có ví dụ đầy đủ. Với Zod, `zod.dev` là tài liệu chính thức — kiểm tra bạn đang đọc phần v4, vì v3 có API khác ở `z.enum` và ở cách báo lỗi. Với ý tưởng defense in depth, tra "OWASP Defense in Depth" để thấy nguyên tắc này áp dụng ở những tầng nào khác ngoài validation.

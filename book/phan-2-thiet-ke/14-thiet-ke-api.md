# Chương 14 — Thiết kế API

> **Sau chương này bạn làm được gì**
> - Viết được một Server Action mới đúng theo sáu bước quy ước của dự án, không sót bước nào
> - Giải thích được vì sao `idleState` có kiểu `ActionState<never>` chứ không phải `ActionState<unknown>`
> - Dùng `useActionState` cùng hook `useActionResult` để nối một form với một action, và nói được vì sao cần `nonce`
> - Phân biệt lỗi nghiệp vụ với lỗi lập trình, rồi quyết định bắt cái nào và để cái nào nổ
> - Chọn đúng giữa Server Action và Route Handler cho một việc cụ thể, kèm chính sách cache
> - Tra được bảng quyền của toàn bộ 27 Server Action và 5 Route Handler trong LostLink
>
> **Bạn cần có trước:** Chương 12 (kiến trúc, ranh giới client–server) và Chương 13 (database). Mở sẵn `app/src/server/actions/` bên cạnh khi đọc.   **Thời gian ước lượng:** 190 phút

Có một câu hỏi mà mọi hệ thống web đều phải trả lời, và câu trả lời của nó định hình phần lớn code bạn viết: **làm sao để một cú bấm nút trong trình duyệt biến thành một dòng mới trong database?**

Cách trả lời phổ biến trong mười lăm năm qua là dựng một tầng ở giữa gọi là API. Trình duyệt gói dữ liệu thành JSON, gửi tới một đường dẫn kiểu `POST /api/items`, một hàm ở server nhận, xử lý, rồi gửi JSON ngược lại. Cách đó hoạt động và vẫn đang chạy ở hàng triệu hệ thống. Cái giá của nó là bạn phải tự viết và tự giữ đúng cả hai đầu của một hợp đồng mà không có ai kiểm hộ.

LostLink trả lời khác. Với mọi thao tác ghi khởi phát từ giao diện của chính nó, không có tầng API nào cả — bạn gọi một hàm, và Next.js lo phần biến lời gọi ấy thành một request HTTP. Với năm trường hợp còn lại, có Route Handler thật, và mỗi trường hợp có một lý do cụ thể mà Server Action không đáp ứng được.

Chương này đi qua toàn bộ tầng ấy: hình dạng chung của mọi action, cách nối nó với form ở client, cách xử lý lỗi, cách chặn người bấm hai mươi lần, và bảng tra đầy đủ của mọi endpoint trong hệ thống kèm quyền cần có.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một văn phòng có quầy tiếp dân. Cách cũ là: bạn viết đơn theo mẫu, bỏ vào một ô có ghi số, và một lúc sau nhận được giấy trả lời — mẫu đơn phải đúng từng ô, sai một ô là bị trả lại, và không ai kiểm giúp bạn trước khi nộp. Cách mới là: bạn nói thẳng với người sau quầy điều bạn cần, và người đó biết ngay bạn nói thiếu gì, vì hai người dùng chung một danh sách việc. Đơn vẫn được viết ra, vẫn có ô có số, chỉ là bạn không phải tự viết. Điều không đổi giữa hai cách: người sau quầy vẫn phải kiểm giấy tờ của bạn, vẫn phải xem bạn có quyền xin cái đó không, và vẫn phải từ chối nếu bạn xin hai mươi lần trong một buổi sáng.

---

## 14.1 `'use server'`: một dòng biến hàm thành endpoint

Mở `src/server/actions/items.ts` và nhìn hai dòng đầu tiên:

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

Chỉ thị `'use server'` — chú ý là **không** phải `'use client'`, và hai thứ này không đối xứng nhau như tên gọi gợi ý — nói với trình biên dịch: mọi hàm `export` trong file này chạy trên server, và có thể được gọi từ client.

Điều thật sự xảy ra khi build đáng để hình dung rõ. Mỗi hàm được export nhận một **action id** — một chuỗi băm định danh. Trong bundle gửi xuống trình duyệt, thân hàm không có mặt; chỗ nó là một hàm giả gói action id ấy lại. Khi client gọi `createItemAction(prevState, formData)`, hàm giả gửi một POST tới chính URL đang mở, kèm action id trong header và tham số trong body. Ở server, Next.js đọc action id, tìm đúng hàm thật, gọi nó, rồi tuần tự hoá giá trị trả về gửi ngược xuống.

Ba hệ quả rơi thẳng ra từ cơ chế đó, và cả ba đều quan trọng.

**Một, tham số của action là dữ liệu từ Internet.** Chúng trông như tham số của một hàm bình thường, và đó chính là chỗ dễ nhầm nhất. Nhưng chúng đi qua mạng, và bất kỳ ai cũng gửi được một POST tới URL đó với action id đúng và body tuỳ ý — không cần mở giao diện, không cần dùng form của bạn. Comment đầu file nói đúng điều cần nhớ: *validate lại, kiểm tra quyền lại, không tin gì cả*.

**Hai, giá trị trả về phải tuần tự hoá được.** Bạn trả về được object, mảng, chuỗi, số, `Date`, `Map`, `Set`. Bạn không trả về được một hàm, một instance của class có method, hay một đối tượng Prisma còn giữ kết nối.

**Ba, mọi Server Action đều là POST.** Không có cách nào làm nó thành GET, nên nó không cache được, không đánh dấu trang được, không dùng lại được cho việc đọc lặp đi lặp lại. Mục 14.9 nói về hệ quả này.

> **TỪ HỆ THỐNG THẬT.** Có hai cách đặt `'use server'`, và LostLink chỉ dùng một. Cách thứ nhất là đặt ở đầu file, như sáu file trong `src/server/actions/`. Cách thứ hai là đặt ở đầu một hàm nằm ngay trong một Server Component, gọi là inline action. LostLink không dùng cách thứ hai, và lý do là ranh giới: một action nằm lẫn trong component thì rất dễ quên rằng nó là một endpoint công khai, còn một action nằm trong thư mục `actions/` thì cả sáu file đều mở đầu bằng cùng một khối comment nhắc điều đó. Đặt code theo cách khiến người sửa nó nhớ được luật là một dạng thiết kế.

---

## 14.2 `ActionState`: một hình dạng cho tất cả

Mỗi action đều phải trả về một cái gì đó. Nếu mỗi action tự chọn hình dạng riêng, thì mỗi form phải có code hiển thị lỗi riêng, và bạn sẽ viết cùng một đoạn logic hai mươi bảy lần theo hai mươi bảy cách hơi khác nhau.

LostLink thống nhất một hình dạng:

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

Năm field, mỗi field một việc. `ok` nói thành công hay không. `message` là câu tiếng Việt hiện cho người dùng — chú ý dòng comment: *luôn viết bằng tiếng Việt tự nhiên*, nghĩa là không phải mã lỗi, không phải tiếng Anh, không phải `"VALIDATION_FAILED"`. `errors` là lỗi theo từng ô của form, để giao diện tô đỏ đúng ô. `data` là dữ liệu trả về khi thành công, và nó generic nên mỗi action khai riêng kiểu của mình. `nonce` là chủ đề của mục 14.4.

Ba hàm dựng đi kèm, và một trong ba có một chi tiết kiểu đáng dừng lại:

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

Chuyện `ActionState<never>` là một trong những chi tiết TypeScript đáng hiểu kỹ, vì nó lặp lại ở nhiều chỗ khác.

`never` là type của **tập rỗng**: không giá trị nào thuộc kiểu `never`. Nghe vô dụng, nhưng nó có một tính chất rất hữu ích — vì không có giá trị nào thuộc `never`, nên một giá trị kiểu `never` gán được vào **bất kỳ** kiểu nào mà không mâu thuẫn. Nói theo cách dễ nhớ: một cái hộp rỗng vừa với mọi kệ.

Bây giờ nhìn chỗ dùng. `useActionState` cần một state khởi tạo, và state ấy phải cùng kiểu với giá trị action trả về. Form đăng tin có action trả `ActionState<{ publicId: string; matchCount: number }>`. Form bàn giao có action trả `ActionState<unknown>`. Form duyệt yêu cầu trả `ActionState<{ code?: string }>`.

Với `idleState: ActionState<never>`, cả ba chỗ dùng được cùng một hằng số, vì `ActionState<never>` gán được vào cả ba kiểu kia.

Nếu khai `idleState: ActionState<unknown>` thì ngược lại hoàn toàn: `unknown` là type của **mọi giá trị**, nên nó chỉ gán được vào `unknown`, không gán được vào `{ publicId: string }`. Mỗi form sẽ phải viết một hằng số riêng hoặc một dòng ép kiểu — hai mươi bảy chỗ, hai mươi bảy cơ hội gõ sai.

> **DỪNG LẠI VÀ THỬ.** Mở một file TypeScript trống và gõ ba dòng: `const a: never[] = []`, rồi `const b: string[] = a`, rồi `const c: number[] = a`. Cả hai dòng sau đều hợp lệ. Giờ đổi dòng đầu thành `const a: unknown[] = []` và xem editor báo đỏ ở đâu. Năm phút này dạy bạn nhiều về `never` hơn ba trang giải thích, và nó là lý do vì sao `idleState` được khai như vậy chứ không phải vì ai đó thích chữ `never`.

---

## 14.3 Nối vào client bằng `useActionState`

Ở phía trình duyệt, React 19 có một hook chuyên cho việc này:

```tsx
// src/components/item/claim-dialog.tsx
  const [state, formAction, pending] = useActionState(createClaimAction, idleState)
```

Ba giá trị trả về. `state` là kết quả của lần chạy gần nhất, bắt đầu bằng `idleState`. `formAction` là thứ bạn gắn vào thuộc tính `action` của thẻ `<form>` — nó không phải action gốc mà là bản đã được React bọc lại để quản lý state. `pending` là `true` trong lúc action đang chạy, dùng để khoá nút và đổi chữ trên nút.

Chữ ký `(prevState, formData)` của mọi action gắn form đến từ đúng hook này, và comment trong code nói rõ:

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

Dấu gạch dưới trước `_prevState` là quy ước nói với ESLint rằng tham số này cố ý không dùng. Nó vẫn phải có mặt, vì vị trí tham số là một phần của hợp đồng với hook.

Có một lợi ích của cách gắn action thẳng vào `<form>` mà rất dễ bỏ qua: **form vẫn gửi được khi JavaScript chưa tải xong**. Trình duyệt biết cách gửi một thẻ `<form>` từ trước khi JavaScript tồn tại, và Next.js dựng sẵn đường để nhận cú gửi cổ điển ấy. Với một học sinh đang dùng 3G ở sân trường, khoảng thời gian giữa lúc thấy nút và lúc JavaScript sẵn sàng là có thật.

---

## 14.4 Hook `useActionResult`, và vì sao cần `nonce`

Sau khi action chạy xong, bạn thường muốn làm vài việc: hiện một toast, đóng hộp thoại, chuyển trang, gọi `router.refresh()`. Cách tự nhiên là viết một `useEffect` theo dõi `state`.

Đoạn effect ấy từng được chép ở tám component khác nhau trong LostLink. Rồi nó được gom lại thành một hook, và comment đầu file kể lại toàn bộ lý do:

```ts
// src/hooks/use-action-result.ts
'use client'

/**
 * src/hooks/use-action-result.ts — phản ứng khi một Server Action vừa chạy xong.
 *
 * Cùng một đoạn mười dòng này từng được chép ở tám component khác nhau: hiện
 * toast, đóng hộp thoại, chuyển trang, làm mới dữ liệu. Chép tám lần nghĩa là
 * tám cơ hội để một bản quên `router.refresh()` hoặc quên kiểm `nonce`.
 *
 * ── Vì sao cần `nonce` ──
 * `useActionState` giữ nguyên object state cho tới lần chạy kế tiếp. Nếu chỉ
 * theo dõi `state.ok`, thì một action thất bại hai lần liên tiếp với cùng thông
 * báo sẽ không kích hoạt effect lần thứ hai — người dùng bấm nút, thấy không có
 * gì xảy ra, và bấm tiếp. `nonce` đổi sau **mỗi** lần chạy, kể cả khi kết quả
 * giống hệt lần trước.
 *
 * ── Vì sao đây là chỗ hợp lệ để dùng effect ──
 * React khuyên tránh `useEffect` chỉ để đồng bộ state với state. Ở đây thì
 * khác: kết quả của một action là một **sự kiện từ bên ngoài** vừa tới, và
 * phản ứng với nó là hiện toast, đổi URL, gọi lại server — những việc không
 * tính ra được trong lúc render. Đó đúng là công dụng của effect.
 */
```

Hãy dựng lại tình huống mà `nonce` sinh ra để giải quyết, vì nó là loại lỗi khó tìm nhất: lỗi mà "không có gì xảy ra".

Đức bấm nút gửi yêu cầu nhận đồ. Action chạy, thấy Đức chưa trả lời đủ câu xác minh, và trả về `{ ok: false, message: 'Bạn cần trả lời đủ các câu xác minh.' }`. Toast đỏ hiện lên. Đức đọc lướt, sửa một ô, bấm gửi lại. Vẫn thiếu một câu khác. Action trả về **đúng cùng một object có cùng nội dung**.

React so sánh state bằng tham chiếu để quyết định có chạy lại effect không. Nếu effect chỉ phụ thuộc vào `state.ok` và `state.message`, thì hai giá trị ấy không đổi, nên effect không chạy, nên toast không hiện. Từ phía Đức: bấm nút, không có gì xảy ra. Bấm nữa, vẫn không có gì. Đây là kiểu lỗi khiến người dùng nghĩ hệ thống hỏng, trong khi hệ thống đang trả lời đúng.

`nonce: Date.now()` trong `fail` và `succeed` sửa đúng chỗ đó: mỗi lần chạy sinh một con số khác, nên React luôn coi đây là state mới.

Phần còn lại của hook nhỏ nhưng có hai chỗ tinh tế, và cả hai đều được giải thích ngay trong code:

```ts
// src/hooks/use-action-result.ts
export function useActionResult<T>(
  state: ActionState<T>,
  { onSuccess, onError }: ActionResultHandlers<T>,
) {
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
}
```

Dòng 20 giữ hai hàm callback trong một `ref`. Dòng 22 tới 24 là effect cập nhật ref sau mỗi lần render — chú ý effect này **không có mảng phụ thuộc**, nghĩa là nó chạy sau mọi lần render. Dòng 26 giữ `nonce` của lần xử lý gần nhất. Dòng 28 tới 37 là effect chính: bỏ qua nếu chưa có `nonce` hoặc `nonce` chưa đổi, còn lại thì gọi đúng callback.

Vì sao phải qua `ref` mà không gọi thẳng `onSuccess`? Vì người dùng hook gần như luôn viết callback dưới dạng hàm inline:

```tsx
// src/components/item/claim-dialog.tsx
  useActionResult(state, {
    onSuccess: (_data, message) => {
      toast.success(message ?? 'Đã gửi yêu cầu.')
      setOpen(false)
    },
    onError: (message) => toast.error(message),
  })
```

Hai hàm mũi tên này là **hai object mới ở mỗi lần render**. Nếu effect chính khai chúng trong mảng phụ thuộc, nó sẽ chạy lại sau mọi lần render, kể cả khi action không chạy — và với `onSuccess` gọi `toast.success` thì kết quả là toast hiện lại liên tục. Cất callback vào `ref` cắt đứt phụ thuộc ấy, còn effect không phụ thuộc ở trên giữ cho `ref` luôn mang bản mới nhất.

> **CHẾ ĐỘ HỎNG.** Đây là mẫu chuẩn cho một loại lỗi bạn sẽ gặp nhiều: **một `useEffect` chạy vô hạn**. Triệu chứng là quạt máy tính chạy to, tab đơ, hoặc một toast hiện đi hiện lại. Nguyên nhân gần như luôn là một giá trị trong mảng phụ thuộc được tạo mới ở mỗi lần render — một object literal, một mảng, một hàm mũi tên. Cách kiểm: thêm `console.log` vào đầu effect, xem nó in ra bao nhiêu lần. Ba cách chữa theo thứ tự nên thử: bỏ giá trị đó ra khỏi mảng phụ thuộc nếu effect không thật sự cần nó, gói nó bằng `useCallback` hoặc `useMemo` ở chỗ gọi, hoặc — như hook này làm — cất nó vào `ref`. Cách thứ ba dùng khi bạn không kiểm soát được chỗ gọi, và một hook dùng chung thì đúng là như vậy.

---

## 14.5 Validate ở biên bằng Zod

Ba lớp bảo vệ trong LostLink chạy theo thứ tự cố định ở đầu mỗi action: kiểm quyền, kiểm hạn mức, rồi kiểm hình dạng dữ liệu. Lớp thứ ba dùng Zod.

**Zod** là thư viện kiểm dữ liệu ở runtime, và điểm làm nó khác các thư viện cùng loại nằm ngay trong comment đầu file schema:

```ts
// src/lib/validation.ts
/**
 * src/lib/validation.ts — mọi schema Zod của dự án.
 *
 * Một schema, hai công dụng:
 *   1. kiểm tra dữ liệu ở runtime, ngay tại biên nhận dữ liệu từ ngoài vào
 *   2. suy ra type TypeScript bằng `z.infer`, khỏi phải viết type hai lần
 *
 * Nguyên tắc: **kiểm tra ở server, luôn luôn**. Kiểm tra ở client chỉ để báo
 * lỗi cho đẹp; nó không phải là bảo mật, vì bất kỳ ai cũng gửi được request
 * thẳng tới server mà không đi qua form.
 */
```

Hai công dụng từ một khai báo là lý do chính để dùng Zod. TypeScript biến mất hoàn toàn khi code chạy — nó chỉ kiểm lúc bạn gõ. Nên một type TypeScript không bảo vệ được gì trước dữ liệu từ Internet. Zod chạy thật lúc runtime, và `z.infer` sinh ra type TypeScript từ chính schema ấy, nên hai thứ không bao giờ lệch nhau.

Câu quan trọng nhất trong khối comment là câu cuối. Kiểm ở client là **trải nghiệm người dùng**, không phải bảo mật. Bất kỳ ai cũng mở được DevTools, xem action id, rồi gửi một POST thẳng tới server với body tuỳ ý. Form của bạn không nằm giữa họ và server.

Mẫu dùng lặp lại ở mọi action:

```ts
// src/server/actions/claims.ts
  const parsed = claimSchema.safeParse({
    itemId: raw.itemId,
    message: raw.message,
    evidenceUrls: [],
    answers: questions.map((question, index) => ({
      question,
      answer: answers[index] ?? '',
    })),
  })

  if (!parsed.success) {
    return fail('Bạn cần trả lời đủ các câu xác minh.', zodFieldErrors(parsed.error))
  }
```

Chú ý `safeParse` chứ không phải `parse`. Hàm `parse` ném exception khi dữ liệu sai; `safeParse` trả về một object có `success` để bạn tự xử lý. Quy ước của dự án cấm ném lỗi ra ngoài một action, nên `safeParse` là lựa chọn duy nhất đúng ở đây.

Sau `safeParse`, `parsed.data` không chỉ hợp lệ mà còn **đã được ép kiểu đúng**. Đây là điểm hay bị bỏ qua: `FormData` chỉ chứa chuỗi, nên `take` từ URL là `"18"` chứ không phải `18`. Schema khai `z.coerce.number().int().min(1).max(48).default(18)` và Zod tự chuyển. Từ dòng sau `safeParse` trở đi, TypeScript biết `parsed.data.take` là `number`.

Hai hàm phụ trợ ở cuối `validation.ts` làm phần việc nối `FormData` với Zod:

```ts
// src/lib/validation.ts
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

Dòng 4 bỏ qua mọi giá trị là `File` — ảnh được xử lý riêng trước đó, vì `FormData` giữ chúng dưới một dạng mà object phẳng không diễn tả được. Dòng 5 tới 13 xử lý những field có nhiều giá trị cùng tên: HTML gửi hai ô cùng tên `answer[]` thành hai mục riêng, và hàm này gom chúng thành một mảng.

Trong `zodFieldErrors`, dòng `issue.path.join('.') || '_form'` đáng nhớ: khi lỗi không gắn với field nào — ví dụ "hai mật khẩu không giống nhau", một quy tắc so hai field với nhau — thì `path` rỗng và lỗi rơi vào khoá `_form`. Giao diện hiển thị khoá đó ở đầu form thay vì cạnh một ô.

Một schema trong file này đáng đọc riêng, vì nó là kết quả của một lỗ hổng thật:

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
```

Chương 16 kể câu chuyện đầy đủ của lỗi này. Ở đây chỉ cần rút ra một nguyên tắc chung về validate: **một hàm kiểm sẵn có kiểm đúng thứ nó nói, không phải thứ bạn muốn nó kiểm**. `z.string().url()` kiểm cú pháp URL và làm đúng việc đó. Cái bạn cần là "URL an toàn để đặt vào thuộc tính `src`", và đó là một câu hỏi khác.

---

## 14.6 Lỗi nghiệp vụ và lỗi lập trình

Đây là đường chia quan trọng nhất trong toàn bộ chương, vì làm sai nó dẫn tới hai kiểu hỏng ngược nhau mà đều tệ.

**Lỗi nghiệp vụ** là những chuyện có thể xảy ra khi hệ thống đang chạy đúng. Người dùng chưa đăng nhập. Người dùng không có quyền. Người dùng thao tác quá nhanh. Yêu cầu này đã được xử lý rồi. Mã bàn giao nhập sai. Không có gì hỏng cả — hệ thống vừa từ chối một việc mà nó đúng ra phải từ chối, và người dùng cần nghe một câu tiếng Việt giải thích.

**Lỗi lập trình** là những chuyện chỉ xảy ra khi code sai. Một biến bằng `undefined` ở chỗ đáng lẽ phải có giá trị. Một truy vấn Prisma sai cú pháp. Một hàm gọi với sai số tham số. Người dùng không làm gì sai, và họ cũng không sửa được gì.

Quy ước của LostLink viết thẳng trong comment đầu file `types.ts`:

```ts
// src/server/actions/types.ts
/**
 * Quy ước: Server Action **không ném lỗi ra ngoài**. Lỗi nghiệp vụ được biến
 * thành `{ ok: false, message }`. Chỉ lỗi lập trình mới để nó nổ, vì lúc đó
 * ta muốn nhìn thấy stack trace chứ không muốn nuốt nó đi.
 */
```

Cách hiện thực quy ước ấy lặp lại y hệt ở mọi action:

```ts
// src/server/actions/claims.ts
  let user
  try {
    user = await requireUser()
    await enforceRateLimit('createClaim', `u:${user.id}`, rules.rateLimit.createClaim)
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }
```

Ba dòng trong khối `catch` là toàn bộ nội dung của quy ước. Hai dòng đầu nhận diện hai loại lỗi nghiệp vụ đã biết và biến chúng thành giá trị trả về bình thường. Dòng thứ ba — `throw error` — là dòng quan trọng nhất và cũng là dòng dễ quên nhất: mọi lỗi khác được ném tiếp.

Vì sao không bắt hết cho gọn? Vì bắt hết là **nuốt lỗi**, và nuốt lỗi là cách chắc chắn nhất để một bug sống sót vài tháng. Nếu khối `catch` ấy viết `return fail('Có lỗi xảy ra.')` cho mọi loại lỗi, thì một lỗi Prisma do bạn viết sai truy vấn sẽ hiện ra với người dùng dưới dạng "Có lỗi xảy ra", không có dòng nào trong log server, không có stack trace, và không ai biết chỗ nào hỏng. Người dùng bấm lại, vẫn "Có lỗi xảy ra", và bạn nhận được một báo cáo lỗi không thể lần ra.

Ngược lại, nếu bạn **không** bắt `AuthError` mà để nó nổ, thì một người chưa đăng nhập bấm nút sẽ thấy trang lỗi trắng của Next.js thay vì một dòng chữ "Bạn cần đăng nhập để làm việc này." Cũng hỏng, theo chiều ngược lại.

Bảng phân loại đầy đủ của LostLink:

| Lớp lỗi | Định nghĩa ở | Bắt hay để nổ |
|---|---|---|
| `AuthError` | `server/session.ts`, có `code: 'UNAUTHENTICATED' \| 'FORBIDDEN'` | Bắt |
| `RateLimitError` | `lib/rate-limit.ts`, có `resetAt` | Bắt |
| `ClaimError` | `services/claims.ts` | Bắt |
| `UploadError` | `services/upload.ts` | Bắt qua `error instanceof Error` |
| Lỗi Prisma `P2002` (trùng unique) | Prisma | Bắt có chọn lọc — chỉ ở `createItemRecord` và `saveLocationAction` |
| Lỗi Prisma khác | Prisma | Để nổ |
| `TypeError`, `ReferenceError`, … | Runtime | Để nổ |

Điều làm cách này chạy được là mỗi loại lỗi nghiệp vụ có một **class riêng**. Nhìn `AuthError`:

```ts
// src/server/session.ts
/** Lỗi nghiệp vụ được các Server Action bắt lại và biến thành thông báo. */
export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN' = 'UNAUTHENTICATED',
  ) {
    super(message)
    this.name = 'AuthError'
  }
}
```

Nhờ nó là một class, `error instanceof AuthError` phân biệt được nó với mọi lỗi khác. Và nhờ `message` được viết sẵn bằng tiếng Việt tự nhiên ngay lúc ném — "Bạn cần đăng nhập để làm việc này." — action chỉ cần `return fail(error.message)` mà không phải dịch lại mã lỗi thành câu.

`RateLimitError` đẩy ý tưởng ấy đi xa hơn một bước: nó tự viết câu thông báo trong constructor, và đổi đơn vị theo độ dài thời gian chờ:

```ts
// src/lib/rate-limit.ts
/** Lỗi ném ra khi vượt hạn mức. Tầng action bắt lại và đổi thành thông báo. */
export class RateLimitError extends Error {
  constructor(readonly resetAt: number) {
    const seconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
    super(
      seconds > 90
        ? `Bạn thao tác hơi nhanh. Thử lại sau khoảng ${Math.ceil(seconds / 60)} phút.`
        : `Bạn thao tác hơi nhanh. Thử lại sau ${seconds} giây.`,
    )
    this.name = 'RateLimitError'
  }
}
```

Dưới 90 giây thì nói bằng giây; trên thì nói bằng phút và thêm chữ "khoảng". Không ai cần biết mình phải chờ 187 giây; "khoảng 4 phút" là câu người ta dùng được.

---

## 14.7 Rate limit, và một cờ chỉ chạy ngoài production

**Rate limit** — hạn mức số lần gọi — trả lời một câu hỏi mà mọi hệ thống công khai đều gặp: làm gì khi một người gọi cùng một thao tác hai mươi lần trong một phút?

LostLink dùng thuật toán **sliding window** — cửa sổ trượt. Mỗi khoá giữ một mảng dấu thời gian; khi có request mới, bỏ những dấu đã ra ngoài cửa sổ rồi đếm phần còn lại:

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

Cách chọn khoá được giải thích riêng, và nó là một quyết định bảo mật nhỏ:

```ts
// src/lib/rate-limit.ts
/**
 * Kiểm tra hạn mức cho một hành động.
 *
 * `identity` nên là userId khi đã đăng nhập, và IP khi chưa. Trộn hai loại vào
 * cùng một không gian khoá là cố ý: một người chưa đăng nhập không được mượn
 * hạn mức của người đã đăng nhập và ngược lại.
 */
```

Khoá thật có dạng `createItem:u:cm3x8q2p4` hoặc `createItem:ip:203.0.113.7`. Tiền tố `u:` và `ip:` chặn một trò rất đơn giản: nếu chỉ dùng chuỗi trần, một người chưa đăng nhập gửi lên một chuỗi trùng với userId của người khác sẽ tiêu hạn mức của người đó.

Năm hạn mức của hệ thống nằm tập trung ở một chỗ:

```ts
// src/config/site.ts
  rateLimit: {
    createItem: { limit: 10, windowMs: 60 * 60 * 1000 },
    createClaim: { limit: 15, windowMs: 60 * 60 * 1000 },
    search: { limit: 120, windowMs: 60 * 1000 },
    auth: { limit: 8, windowMs: 15 * 60 * 1000 },
    upload: { limit: 30, windowMs: 60 * 60 * 1000 },
  },
```

Đặt con số ở config chứ không viết thẳng vào action là một quy ước có lý do: khi cần chỉnh, bạn sửa một chỗ và thấy được cả năm con số cạnh nhau, thay vì đi tìm chúng trong sáu file.

Bây giờ tới phần thú vị nhất của mục này — một câu chuyện thật, và nó nằm trong danh sách mười lỗi đã tìm ra của dự án.

Hạn mức `auth` là 8 lần trong 15 phút. Con số ấy đúng với người thật: không ai gõ sai mật khẩu tám lần trong mười lăm phút trừ khi họ đang đoán mật khẩu của người khác. Rồi bộ test end-to-end được viết. Bộ test có 28 kịch bản, phần lớn bắt đầu bằng việc đăng nhập, tất cả chạy nối nhau trong vài phút, và tất cả đến từ cùng một địa chỉ IP — `::1`, tức localhost.

Từ test thứ chín trở đi, mọi test đều đỏ. Hệ thống chạy đúng; hạn mức làm đúng việc của nó; và bộ test không chạy được.

Cách chữa nằm trong file, kèm toàn bộ lý luận:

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

Hàm này chỉ có một dòng, và dòng ấy có hai điều kiện nối bằng `&&`. Điều kiện thứ hai là cái cờ. Điều kiện thứ nhất — `NODE_ENV !== 'production'` — là thứ làm cả thiết kế này an toàn.

Nguyên tắc chung đáng mang đi: **một công tắc tắt bảo vệ phải được khoá cứng ở môi trường mà bảo vệ ấy quan trọng nhất**. Nếu chỉ có cờ, thì một ngày nào đó nó sẽ lọt vào file cấu hình production — do chép nhầm một file `.env`, do một người mới không biết nó nghĩa là gì, do một script deploy chép biến môi trường từ máy CI sang. Với điều kiện `NODE_ENV`, mọi con đường ấy đều dẫn tới cùng một kết quả: cờ có mặt nhưng không có tác dụng.

Hai cách gọi, cho hai loại endpoint khác nhau. `enforceRateLimit` ném `RateLimitError` khi vượt, và action bắt lại thành thông báo. `checkRateLimit` trả về kết quả để bạn tự xử lý, và Route Handler dùng nó để trả mã HTTP đúng nghĩa:

```ts
// src/app/api/items/route.ts
  const limit = await checkRateLimit('search', `ip:${ip}`, rules.rateLimit.search)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Bạn tìm kiếm hơi nhanh. Thử lại sau một chút.' },
      {
        status: 429,
        headers: { 'retry-after': String(Math.ceil((limit.resetAt - Date.now()) / 1000)) },
      },
    )
  }
```

Mã 429 là "Too Many Requests", và header `retry-after` nói bằng giây khi nào được gọi lại. Đây là **giao diện lỗi** của một endpoint HTTP thật, khác hẳn giao diện lỗi của một Server Action. Cùng một quy tắc nghiệp vụ, hai cách diễn đạt, vì hai bên gọi khác nhau.

> **ĐÁNH ĐỔI.** Bộ đếm này nằm trong RAM của một tiến trình, và comment đầu file nói thẳng hệ quả: khi deploy lên nhiều instance, mỗi instance đếm riêng, nên hạn mức thực tế bằng hạn mức nhân số instance. Với một trường học thì chấp nhận được, vì thứ cần chặn là "một người bấm gửi form hai mươi lần", không phải một cuộc tấn công có tổ chức. Cái giá thứ hai ít người nghĩ tới: bộ đếm mất sạch mỗi lần deploy lại, nên ngay sau khi deploy thì mọi hạn mức được nạp lại. Khi nào **không** nên dùng cách này: khi hạn mức là biện pháp bảo vệ chính chống lại một thứ đắt tiền — ví dụ mỗi request gọi một API tính tiền theo lượt. Lúc đó cần một bộ đếm dùng chung, và interface `RateLimitStore` trong file được thiết kế sẵn để thay `MemoryStore` bằng Redis mà không phải sửa chỗ gọi.

---

## 14.8 `revalidatePath`: dọn cache sau khi ghi

Next.js render trước và cache lại nhiều trang. Khi một action vừa đổi dữ liệu, những bản cache ấy trở thành sai, và bạn phải nói cho Next.js biết.

```ts
// src/server/actions/claims.ts
    if (item) revalidatePath(`/tin/${item.publicId}`)
    revalidatePath('/toi')
    revalidatePath('/admin/claims')
```

Ba dòng này nằm cuối `createClaimAction`, và mỗi dòng tương ứng với một trang mà nội dung vừa đổi: trang chi tiết tin giờ hiện thêm một yêu cầu, trang cá nhân của người gửi giờ có thêm một mục, danh sách yêu cầu của giám thị giờ có thêm một dòng.

Bước này dễ quên nhất trong sáu bước viết một action, và triệu chứng khi quên rất dễ nhầm với một lỗi khác: người dùng bấm nút, thấy toast "Đã gửi yêu cầu", nhưng trang không đổi gì. Từ phía họ, thao tác có vẻ thất bại. Họ bấm lại, và lần này nhận được "Bạn đã gửi yêu cầu cho món đồ này rồi."

Cách tránh: sau khi viết xong một action, tự hỏi **trang nào đang hiển thị dữ liệu vừa đổi?** Trong LostLink, `handOverAction` giữ kỷ lục với năm lần gọi:

```ts
// src/server/actions/claims.ts
    revalidatePath(`/admin/claims/${parsed.data.claimId}`)
    revalidatePath('/admin/claims')
    revalidatePath('/tin')
    revalidatePath('/thong-ke')
    revalidatePath('/bang-vang')
    return succeed('Đã bàn giao. Món đồ được đánh dấu là đã trả về đúng chủ.')
```

Năm dòng ấy là một bản đồ về mức lan toả của một thao tác: bàn giao một món đồ đổi trạng thái yêu cầu, đổi danh sách yêu cầu, đổi trạng thái tin trong danh sách, đổi số liệu ở trang thống kê, và cộng điểm nên đổi cả bảng vàng. Đếm số `revalidatePath` của một action là cách nhanh nhất để đoán nó quan trọng tới đâu.

---

## 14.9 Cursor pagination, và vì sao không dùng offset

Trang danh sách của LostLink cuộn vô hạn: cuộn tới cuối thì tải thêm mười tám tin nữa. Có hai cách làm phần "tải thêm", và lựa chọn giữa chúng đáng nói kỹ.

Cách quen thuộc là **offset pagination**: `LIMIT 18 OFFSET 36` để lấy trang thứ ba. Cách còn lại là **cursor pagination**: nhớ id của phần tử cuối trang trước, rồi bảo database "cho tôi mười tám cái sau cái này".

Comment trong code giải thích lựa chọn:

```ts
// src/server/services/items.ts
/**
 * Danh sách tin có lọc và phân trang bằng cursor.
 *
 * Vì sao cursor mà không phải offset: với `skip: 2000`, Postgres vẫn phải đọc
 * và bỏ đi 2000 row. Cursor dùng index trên `createdAt` nên chi phí không đổi
 * theo độ sâu trang. Đổi lại, cursor không nhảy thẳng tới "trang 47" được —
 * điều mà giao diện cuộn vô hạn của trang feed không cần.
 */
```

Điểm cốt lõi nằm ở chữ "đọc và bỏ đi". `OFFSET 2000` nghe như "bỏ qua 2000 row", nhưng database không bỏ qua được — nó phải đọc đủ 2000 row rồi vứt đi, vì không có cách nào biết row thứ 2001 nằm ở đâu mà không đếm. Nghĩa là trang càng sâu càng chậm, theo đường thẳng. Với cursor, mỗi trang tốn đúng như nhau, vì database nhảy thẳng vào index tới đúng vị trí.

Còn một vấn đề thứ hai của offset, tinh vi hơn và khó tìm hơn: **kết quả bị lệch khi dữ liệu đổi giữa hai lần tải**. Đức đang xem trang 1, và trong lúc đó ai đó đăng một tin mới. Tin mới chen vào đầu danh sách, đẩy mọi thứ xuống một bậc. Đức cuộn tiếp và hệ thống lấy `OFFSET 18` — nhưng row thứ 19 bây giờ chính là row thứ 18 cũ, nên Đức thấy một tin xuất hiện hai lần. Với cursor, câu hỏi là "cho tôi những cái sau cái này", và câu trả lời không bị ảnh hưởng bởi thứ mới chen vào đầu.

Cách hiện thực trong LostLink:

```ts
// src/server/services/items.ts
  const take = filter.take
  const rows = await db.item.findMany({
    where,
    select: itemCardSelect,
    orderBy: filter.sort === 'oldest' ? { createdAt: 'asc' } : { createdAt: 'desc' },
    take: take + 1,
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
  })

  const hasMore = rows.length > take
  return {
    items: hasMore ? rows.slice(0, take) : rows,
    nextCursor: hasMore ? rows[take - 1]!.id : null,
  }
```

Ba chi tiết đáng học. `take: take + 1` lấy dư một row — không phải để hiển thị mà để **biết có còn nữa hay không**. Không có mẹo này, bạn phải chạy thêm một câu `COUNT` trên toàn bộ kết quả, và đó là một truy vấn đắt. `skip: 1` bỏ qua chính row cursor, vì nó đã hiện ở trang trước. Và `nextCursor` trả về `null` khi hết — client dùng đúng giá trị đó để ngừng gọi thêm.

Phía client, mẫu nhận kết quả có một chi tiết phòng thủ:

```tsx
// src/components/item/item-feed.tsx
      const response = await fetch(`/api/items?${params.toString()}`)
      if (!response.ok) return
      const data = (await response.json()) as { items: ItemCardData[]; nextCursor: string | null }
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id))
        return [...prev, ...data.items.filter((i) => !seen.has(i.id))]
      })
      setCursor(data.nextCursor)
```

Bộ lọc bằng `Set` ở dòng 5 tới 7 loại trùng theo `id`. Cursor đã chống được phần lớn trường hợp trùng, nhưng React có thể gọi `loadMore` hai lần trong chế độ phát triển nghiêm ngặt, và người dùng có thể cuộn nhanh tới mức hai request chồng nhau. Chèn trùng vào một danh sách React nghĩa là hai phần tử cùng `key`, và React sẽ cảnh báo rồi vẽ sai. Bảy dòng chống trùng ở client rẻ hơn nhiều so với việc đi tìm nguyên nhân sau này.

> **ĐÁNH ĐỔI.** Cursor pagination không cho bạn nhảy tới trang 47, không hiện được "trang 3 trên 12", và không đếm được tổng số kết quả mà không chạy thêm một truy vấn riêng. Ba thứ đó là những thứ một bảng dữ liệu trong khu quản trị thường cần. Quy tắc chọn: **cuộn vô hạn dùng cursor, bảng có số trang dùng offset**. LostLink dùng cursor ở trang danh sách công khai vì giao diện ở đó là cuộn vô hạn; nếu ngày mai khu quản trị cần một bảng có đánh số trang và ô "nhảy tới trang", thì offset ở đó là lựa chọn đúng, và hai cách cùng tồn tại trong một hệ thống là chuyện bình thường.

---

## 14.10 Bảng tra: mọi Server Action và quyền của nó

Hai mươi bảy hàm export trong sáu file. Bảng dưới đây là bản tra đầy đủ, và cột "Quyền" là cột bạn sẽ mở lại nhiều lần nhất.

| Action | File | Quyền | Rate limit | Revalidate |
|---|---|---|---|---|
| `createItemAction` | `items.ts` | Không cần | `createItem` 10/1h | `/tin` `/` `/thong-ke` |
| `updateItemAction` | `items.ts` | Chủ tin hoặc `SUPERVISOR`+ | Không | `/tin/{publicId}` `/tin` |
| `setItemStatusAction` | `items.ts` | `SUPERVISOR`+ | Không | `/tin/{publicId}` `/admin/items` |
| `deleteItemAction` | `items.ts` | `SUPERVISOR`+ | Không | `/tin` `/admin/items` |
| `previewMatchesAction` | `items.ts` | Chủ tin hoặc `SUPERVISOR`+ | Không | Không |
| `goToItem` | `items.ts` | Không cần | Không | Redirect |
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
| `submitSurveyAction` | `admin.ts` | Không cần | Không | `/admin/survey` |

Ba dòng trong bảng đáng bình luận riêng.

`createItemAction` **không cần đăng nhập**, và đó là quyết định sản phẩm chứ không phải thiếu sót: một học sinh nhặt được ví ở sân trường lúc tan học nên đăng được tin ngay, không phải tạo tài khoản trước. Cái giá là hạn mức phải khoá theo IP thay vì theo userId, và người đăng ẩn danh không nhận được thông báo trong app.

`submitSurveyAction` cũng không cần đăng nhập, và lý do gắn với thiết kế database ở Chương 13: model `SurveyResponse` cố ý không có foreign key tới `User`. Ẩn danh chỉ thật khi mối nối không tồn tại, nên hàm ghi vào nó cũng không được đòi biết ai đang gửi.

`previewMatchesAction` là dòng có lịch sử. Ở bản đầu, nó không kiểm quyền gì cả và nhận thẳng `itemId` từ client. Chương 16 kể lại câu chuyện; bản hiện tại kiểm đủ, và comment trong file nói rõ vì sao một hàm "chỉ đọc" vẫn phải kiểm:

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

Ba hàm ở cuối bảng — `previewMatchesAction`, `fetchNotifications`, `goToItem` — không trả `ActionState`. Chúng trả hình dạng riêng vì không gắn với form nào, nên không cần `nonce` và không cần `errors`. Quy ước chỉ áp cho action gắn form; áp nó cho mọi hàm chỉ vì nhất quán sẽ tạo ra những field luôn rỗng.

Bốn hàm kiểm quyền, dùng chung ở mọi nơi, nằm trong `src/server/session.ts`:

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

/** Đường tắt hay dùng: giám thị trở lên. */
export function requireStaff() {
  return requireRole('SUPERVISOR')
}
```

Chú ý là `requireRole` gọi `requireUser` trước, nên nó luôn kiểm đăng nhập rồi mới kiểm role. Nhờ vậy hai loại lỗi được phân biệt: chưa đăng nhập thì `code` là `UNAUTHENTICATED`, đăng nhập rồi mà không đủ quyền thì `FORBIDDEN`. Hai câu thông báo khác nhau, và người dùng biết mình nên làm gì tiếp.

---

## 14.11 Năm Route Handler, và điều Server Action không làm được

Chương 12 đã giới thiệu bốn Route Handler; chương này bổ sung cái thứ năm và nhìn kỹ hơn vào hợp đồng của từng cái.

| Đường dẫn | Method | Quyền | Cache | Điều Server Action không làm được |
|---|---|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | — | — | Nhận request từ Google, một hệ thống bên ngoài |
| `/api/items` | GET | Không cần | `s-maxage=15, stale-while-revalidate=60` | Là GET và cache được |
| `/api/export` | GET | `SUPERVISOR`+ | `no-store` | Đặt header buộc trình duyệt tải file về |
| `/api/qr/[code]` | GET | Không cần | `max-age=31536000, immutable` | Trả về ảnh, dùng được trong thẻ `<img>` |
| `/api/notifications/stream` | GET | Đăng nhập | `no-store, no-transform` | Giữ một response mở lâu |

**`/api/auth/[...nextauth]`** là file ngắn nhất trong dự án, và lý do tồn tại của nó khác hẳn bốn cái kia:

```ts
// src/app/api/auth/[...nextauth]/route.ts
/**
 * src/app/api/auth/[...nextauth]/route.ts
 *
 * Toàn bộ endpoint của Auth.js — /api/auth/signin, /callback, /session,
 * /csrf, /signout — đều đi qua đúng một file này. `[...nextauth]` là catch-all
 * segment: nó khớp với mọi đường dẫn con phía sau /api/auth/.
 *
 * File chỉ có hai dòng vì Auth.js đã đóng gói sẵn handler cho GET và POST.
 */

import { handlers } from '@/server/auth'

export const { GET, POST } = handlers
```

Sau khi Đức bấm "Đăng nhập bằng Google" và chọn tài khoản, **Google** gửi một request tới `/api/auth/callback/google`. Bên gọi không phải ứng dụng của bạn, nên nó không biết gì về action id và không gọi được Server Action. Đây là quy tắc chọn thứ năm: **khi bên gọi nằm ngoài hệ thống của bạn, phải có một URL thật**.

**`/api/items`** phục vụ cuộn vô hạn, và lý do được viết ngay đầu file:

```ts
// src/app/api/items/route.ts
/**
 * Vì sao chỗ này dùng Route Handler chứ không dùng Server Action như mọi chỗ
 * khác: Server Action là POST và không cache được. Danh sách tin là dữ liệu
 * đọc, gọi rất nhiều lần, và cùng một bộ lọc luôn cho cùng kết quả trong vài
 * giây — đúng thứ mà GET có cache sinh ra để phục vụ.
 */
```

`s-maxage=15` nói với CDN: giữ bản sao mười lăm giây. `stale-while-revalidate=60` nói tiếp: sau mười lăm giây, cứ đưa bản cũ ra trước rồi âm thầm lấy bản mới cho lần sau. Kết quả là hai mươi học sinh cùng cuộn tới cuối trang trong một phút tạo ra một truy vấn database, không phải hai mươi.

**`/api/export`** trả file CSV cho thầy cô, và nó không thể là Server Action vì Server Action trả giá trị JavaScript cho React dùng — nó không đặt được header `content-disposition: attachment` để trình duyệt hiện hộp thoại tải về. Hai chi tiết trong file này đáng nhớ vì chúng là bài học về tiếng Việt trong công cụ nước ngoài:

```ts
// src/app/api/export/route.ts
/**
 * Hai chi tiết dễ sai với tiếng Việt trong Excel:
 *   1. Phải thêm BOM (Byte Order Mark) ở đầu file, nếu không Excel trên Windows
 *      đọc UTF-8 thành ký tự rác: "Bình nước" thành "BÃ¬nh nÆ°á»›c".
 *   2. Trường có chứa dấu phẩy, dấu ngoặc kép hoặc xuống dòng phải được bọc
 *      trong dấu ngoặc kép, và dấu ngoặc kép bên trong phải nhân đôi.
 */
```

Endpoint này cũng là endpoint duy nhất trong nhóm cần quyền `SUPERVISOR`, và chính sách cache của nó — `no-store` — là hệ quả trực tiếp: dữ liệu riêng tư không bao giờ được để CDN giữ bản sao, vì CDN không biết ai là ai và sẽ đưa bản sao ấy cho người tiếp theo hỏi cùng URL.

**`/api/qr/[code]`** trả ảnh SVG, và nó minh hoạ chính sách cache thứ ba:

```ts
// src/app/api/qr/[code]/route.ts
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      // Nội dung của một mã QR không bao giờ đổi, nên cache được rất lâu.
      'cache-control': 'public, max-age=31536000, immutable',
    },
  })
```

Một năm, và `immutable` nghĩa là "đừng bao giờ hỏi lại". Đúng, vì mã `K7M2P9QW` luôn sinh ra đúng một ảnh. Có một chi tiết cần biết để không hiểu nhầm: handler này **không tra database**, nó chỉ mã hoá chuỗi URL thành SVG. Nghĩa là nó trả ảnh cho mọi mã đúng định dạng, kể cả mã không tồn tại. Không có dữ liệu nào rò rỉ, nhưng nếu bạn dùng nó để kiểm tra một mã có thật hay không thì bạn sẽ nhận câu trả lời sai.

**`/api/notifications/stream`** là cái duy nhất trong năm cái không thể mô phỏng bằng bất kỳ cách nào khác. Server Action là một request có đầu có cuối. SSE cần điều ngược lại:

```ts
// src/app/api/notifications/stream/route.ts
/**
 * Ba header bắt buộc:
 *   Content-Type: text/event-stream   — báo cho trình duyệt đây là SSE
 *   Cache-Control: no-store           — không được cache, đây là dòng chảy liên tục
 *   X-Accel-Buffering: no             — bảo proxy (nginx) đừng gom buffer rồi mới gửi
 *
 * `runtime = 'nodejs'` là bắt buộc: handler này giữ kết nối lâu và chạm vào
 * bus trong bộ nhớ, hai thứ Edge Runtime không làm được.
 */
```

Một chi tiết bảo mật trong handler này đáng chỉ rõ: `userId` lấy từ `getCurrentUser()` chứ **không** từ query string. Nếu nó nhận `?userId=...` thì bất kỳ ai cũng nghe được luồng thông báo của người khác chỉ bằng cách đổi một tham số trên thanh địa chỉ. Đây là cùng một nguyên tắc mà `session.ts` phát biểu cho Server Action, áp vào một loại endpoint khác.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn tự nhìn thấy một Server Action thật sự là một request HTTP, làm thế này. Chạy `npm run dev` trong thư mục `lostlink-school/`, mở trang báo nhặt được đồ, mở DevTools tab Network, tick ô "Preserve log", rồi điền form và bấm gửi. Bạn sẽ thấy một dòng POST tới chính URL của trang hiện tại — không phải tới `/api/gì cả`. Bấm vào nó, xem tab Headers, và tìm header có tên bắt đầu bằng `next-action`: giá trị của nó chính là action id. Bài này đáng làm một lần, vì sau khi nhìn thấy request ấy bằng mắt, câu "tham số của action là dữ liệu từ Internet" sẽ không còn là một câu lý thuyết nữa.

---

## 14.12 Sáu bước viết một action mới

Gói lại thành quy trình, theo đúng thứ tự, và thứ tự có lý do.

**Một, kiểm quyền trước tiên.** `requireUser()`, `requireStaff()` hoặc `requireRole('ADMIN')` trong khối `try`, bắt `AuthError` và trả `fail`. Không có ngoại lệ — kể cả hàm chỉ đọc. Comment đầu `actions/admin.ts` nói vì sao: *một hàm chỉ đọc hôm nay có thể thành hàm ghi sau ba tháng, và người sửa nó sẽ không nhớ kiểm tra lại quyền.*

**Hai, rate limit nếu action tạo dữ liệu hoặc chạm dịch vụ ngoài.** Thêm một mục vào `rules.rateLimit` ở `config/site.ts`, không viết số thẳng vào action.

**Ba, validate bằng Zod.** Schema đặt ở `lib/validation.ts`, không đặt trong file action. Dùng `safeParse`, không dùng `parse`.

**Bốn, gọi service.** Nghiệp vụ không viết trong action. Nếu đoạn logic dài hơn mười dòng và không chạm tới `headers()` hay `revalidatePath()`, nó thuộc về `services/`.

**Năm, ghi audit nếu action đổi trạng thái quan trọng.** Thêm giá trị mới vào type `AuditAction` trước; TypeScript sẽ nhắc bạn ở chỗ gọi.

**Sáu, revalidate mọi đường dẫn bị ảnh hưởng.**

Thứ tự ba bước đầu không tuỳ tiện. Kiểm quyền là phép kiểm rẻ nhất — nó chỉ đọc session đã có sẵn. Kiểm hạn mức là một phép tra trong bộ nhớ. Validate là bước tốn nhất, vì nó parse toàn bộ `FormData` và chạy hàng chục phép kiểm. Đặt bước đắt sau hai bước rẻ nghĩa là một người chưa đăng nhập bấm nút không làm server tốn công parse form của họ. Với một endpoint bị gọi liên tục, thứ tự này là khác biệt giữa "chậm một chút" và "không chịu nổi".

> **TỪ HỆ THỐNG THẬT.** Sáu file trong `src/server/actions/` mở đầu bằng một khối comment nói cùng một điều theo sáu cách khác nhau, và điều đó cố ý. `items.ts` nhắc rằng `'use server'` biến hàm thành endpoint. `claims.ts` nhắc ranh giới action–service: *"Mọi hàm ở đây chỉ làm ba việc: kiểm tra quyền, gọi service, rồi revalidate đường dẫn bị ảnh hưởng."* `admin.ts` nhắc vì sao hàm chỉ đọc cũng phải kiểm quyền. Đây là một kỹ thuật đáng học: khi một quy tắc quan trọng tới mức không được quên, đừng viết nó ở một chỗ rồi hy vọng người ta nhớ — viết nó ở **đúng chỗ người ta sẽ nhìn khi sắp vi phạm**.

---

## 14.13 Tự kiểm tra

1. `'use server'` làm gì với các hàm export trong file? Mô tả chuyện gì xảy ra khi client gọi một trong số chúng.
2. Ba hệ quả của việc Server Action thật ra là một POST là gì?
3. Vì sao tham số của một Server Action phải được coi là dữ liệu từ Internet dù nó trông như tham số hàm thường?
4. Năm field của `ActionState` là gì, mỗi field phục vụ việc gì?
5. Vì sao `idleState` có kiểu `ActionState<never>`? Chuyện gì xảy ra nếu khai `ActionState<unknown>`?
6. Phát biểu tính chất của type `never` khiến nó dùng được ở đây.
7. `useActionState` trả về ba giá trị. Mỗi giá trị dùng vào việc gì?
8. Vì sao chữ ký action gắn form phải là `(prevState, formData)` dù nhiều action không dùng tham số đầu?
9. Kể lại tình huống mà không có `nonce` thì người dùng bấm nút và "không có gì xảy ra".
10. Trong `useActionResult`, vì sao hai callback phải được cất vào `ref` thay vì đưa vào mảng phụ thuộc?
11. Vì sao việc gán vào `ref.current` phải nằm trong effect chứ không nằm thẳng trong thân hook?
12. Vì sao dùng `safeParse` chứ không dùng `parse` trong một Server Action?
13. Zod cho hai công dụng từ một khai báo. Hai công dụng ấy là gì?
14. Vì sao validate ở client không phải là bảo mật?
15. `formDataToObject` bỏ qua giá trị kiểu `File`. Vì sao?
16. Trong `zodFieldErrors`, khoá `_form` dùng khi nào?
17. Phân biệt lỗi nghiệp vụ với lỗi lập trình. Cho hai ví dụ mỗi loại từ LostLink.
18. Vì sao dòng `throw error` ở cuối khối `catch` là dòng quan trọng nhất?
19. Chuyện gì xảy ra nếu một action bắt hết mọi lỗi và trả `fail('Có lỗi xảy ra.')`?
20. Vì sao mỗi loại lỗi nghiệp vụ được khai thành một class riêng?
21. `RateLimitError` đổi đơn vị thời gian ở ngưỡng nào, và vì sao?
22. Thuật toán sliding window hoạt động thế nào? Mỗi khoá lưu gì?
23. Vì sao khoá rate limit có tiền tố `u:` và `ip:`?
24. Kể lại vì sao rate limit làm hỏng bộ test end-to-end, và cách chữa.
25. Hàm `isDisabled()` có hai điều kiện. Điều kiện nào quan trọng hơn và vì sao?
26. `enforceRateLimit` và `checkRateLimit` khác nhau thế nào? Mỗi cái dùng ở loại endpoint nào?
27. Điều gì xảy ra khi một action quên `revalidatePath`? Triệu chứng từ phía người dùng là gì?
28. Vì sao `handOverAction` gọi `revalidatePath` năm lần?
29. `OFFSET 2000` khiến database làm gì? Vì sao cursor không có vấn đề đó?
30. Nêu vấn đề thứ hai của offset khi dữ liệu đổi giữa hai lần tải.
31. Vì sao `listItems` lấy `take + 1` row? Cách thay thế là gì và vì sao nó đắt hơn?
32. Khi nào nên chọn offset thay vì cursor?
33. Vì sao `createItemAction` không cần đăng nhập? Cái giá là gì?
34. Vì sao `submitSurveyAction` không cần đăng nhập, và quyết định ấy nối với thiết kế database thế nào?
35. Vì sao `previewMatchesAction` phải kiểm quyền dù nó "chỉ đọc"?
36. Năm Route Handler là gì? Với mỗi cái, nêu điều Server Action không làm được.
37. Vì sao `/api/auth/[...nextauth]` bắt buộc phải là Route Handler?
38. Vì sao `/api/export` dùng `no-store` còn `/api/qr/[code]` dùng `max-age=31536000, immutable`?
39. Trong handler SSE, vì sao `userId` phải lấy từ session chứ không từ query string?
40. Sáu bước viết một action mới là gì? Vì sao ba bước đầu phải theo đúng thứ tự đó?

---

## 14.14 Prompt cho chương này

### Prompt 1 — Viết một Server Action mới theo quy ước dự án

```text
# ROLE
Bạn là kỹ sư Next.js đang làm trong một codebase đã có quy ước rõ, và bạn viết
code khớp với quy ước sẵn có thay vì mang thói quen từ dự án khác vào.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7.10,
Zod 4.
Quy ước đã chốt, không được đổi:
- Mọi Server Action nằm trong src/server/actions/*.ts, file mở đầu 'use server'.
- Action gắn form có chữ ký (_prevState: ActionState, formData: FormData) và
  trả Promise<ActionState<T>>.
- Kiểu ActionState = { ok, message?, errors?, data?, nonce? } ở
  @/server/actions/types, kèm ba hàm idleState, fail(message, errors?),
  succeed(message, data?).
- Action KHÔNG ném lỗi ra ngoài. Bắt AuthError, RateLimitError và các lỗi
  nghiệp vụ có class riêng; mọi lỗi khác `throw error` để nó nổ.
- Kiểm quyền bằng requireUser / requireRole / requireStaff ở @/server/session.
  Action không bao giờ nhận userId qua tham số.
- Rate limit qua enforceRateLimit ở @/lib/rate-limit, cấu hình đặt ở
  rules.rateLimit trong @/config/site.
- Validate bằng Zod, schema đặt ở @/lib/validation, dùng safeParse.
- Nghiệp vụ nằm ở src/server/services/, không viết trong action.
- Kết thúc bằng revalidatePath cho mọi đường dẫn bị ảnh hưởng.
- Message trả về luôn là tiếng Việt tự nhiên, không phải mã lỗi.

Việc cần làm: thêm chức năng "giám thị chuyển một món đồ từ chỗ người nhặt về
văn phòng". Thao tác đổi Item.storageState sang AT_OFFICE, ghi
storageLocationId và storageNote, gửi thông báo cho người đăng tin, và ghi
audit log.

# GOAL
Viết Server Action `moveToOfficeAction`, schema Zod đi kèm, và hàm service mà
nó gọi. Kết quả cuối cùng là ba khối code kèm đường dẫn file.

# CONSTRAINTS
- TypeScript strict, không dùng `any`, không dùng `as` để né lỗi kiểu
- Không thêm dependency mới
- Không viết truy vấn Prisma trong file action
- Không tự sáng tạo hình dạng trả về khác ActionState
- Không dùng try/catch bọc toàn bộ hàm rồi trả một message chung

# RULES
1. Thứ tự trong action đúng như quy ước: kiểm quyền, rate limit (nếu cần), Zod,
   gọi service, revalidate.
2. Mọi thông báo lỗi phải nói được người dùng nên làm gì tiếp, không chỉ nói
   rằng có lỗi.
3. Nếu một lỗi thuộc loại lập trình, để nó nổ và ghi rõ trong comment vì sao.
4. Nếu quyết định không cần rate limit cho action này, nói rõ lý do trong một
   dòng comment thay vì bỏ qua im lặng.
5. Service phải nhận dữ liệu đã sạch và không đọc session.

# OUTPUT
Trả về đúng ba khối code, mỗi khối bắt đầu bằng một dòng comment ghi đường dẫn
file. Sau ba khối, một danh sách tối đa 5 gạch đầu dòng nêu những chỗ bạn đã
phải quyết định thay tôi. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Action có đúng chữ ký (_prevState, formData) và trả ActionState
- [ ] Có ít nhất một chỗ `throw error` cho lỗi không nhận diện được
- [ ] Không có truy vấn Prisma nào trong file action
- [ ] Service không gọi bất kỳ hàm nào của @/server/session
- [ ] Có revalidatePath cho mọi trang hiển thị storageState
- [ ] Mọi message là câu tiếng Việt nói được việc cần làm tiếp
```

**Vì sao prompt này viết như vậy.** Khối CONTEXT dài bất thường, và độ dài ấy là toàn bộ giá trị của prompt. Mười một dòng quy ước là mười một câu trả lời sai bị chặn trước: không có dòng về `ActionState`, mô hình sẽ trả về `{ success: true, data }` theo thói quen chung; không có dòng về `throw error`, nó sẽ bọc cả hàm trong một `try/catch` và nuốt mọi lỗi; không có dòng cấm nhận `userId` qua tham số, nó sẽ viết `moveToOfficeAction(userId, itemId)` vì chữ ký đó gọn hơn. RULES số 4 là dòng đáng chú ý nhất: nó không bắt phải thêm rate limit, mà bắt phải **nói ra quyết định**. Một quyết định được viết ra thì bạn xem lại và bác được; một quyết định im lặng thì bạn không biết là nó đã được đưa ra. Mục "những chỗ bạn đã phải quyết định thay tôi" ở OUTPUT phục vụ đúng ý đó ở quy mô cả câu trả lời — nó biến những giả định ngầm thành một danh sách bạn đọc được trong ba mươi giây.

### Prompt 2 — Rà soát một tầng action đã có

```text
# ROLE
Bạn là reviewer đọc code của người khác, và bạn quan tâm tới chỗ code lệch
khỏi quy ước của chính nó hơn là tới sở thích cá nhân của bạn.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, TypeScript 5.9 strict.
Quy ước đã chốt cho tầng Server Action:
1. Mọi action mở đầu bằng một hàm kiểm quyền, kể cả action chỉ đọc.
2. Action không nhận userId hay role qua tham số; nó đọc từ session.
3. Action không ném lỗi ra ngoài: lỗi nghiệp vụ thành fail(message), lỗi khác
   `throw error`.
4. Validate bằng Zod safeParse, schema nằm ở @/lib/validation.
5. Nghiệp vụ nằm ở services/, action chỉ kiểm quyền, gọi service, revalidate.
6. Mọi đường dẫn hiển thị dữ liệu vừa đổi phải được revalidate.
7. Rate limit cho mọi action tạo dữ liệu hoặc chạm dịch vụ ngoài.
8. Message trả về là tiếng Việt tự nhiên, nói được việc cần làm tiếp.
Các file action được dán nguyên văn ở cuối prompt, có đánh số dòng.

# GOAL
Tìm mọi chỗ lệch khỏi tám quy ước trên, xếp theo mức nghiêm trọng. Kết quả là
một bảng phát hiện cộng một danh sách sửa.

# CONSTRAINTS
- Chỉ soát theo tám quy ước đã liệt kê; không bình luận về đặt tên biến, về
  định dạng code, hay về sở thích phong cách
- Mỗi phát hiện trỏ tới file và số dòng cụ thể
- Không đề xuất viết lại kiến trúc, không đề xuất thêm thư viện
- Trích tối đa 3 dòng code cho mỗi phát hiện

# RULES
1. Bảng bốn cột: file:dòng, quy ước bị vi phạm (số 1–8), hậu quả cụ thể, cách
   sửa trong một câu.
2. Hậu quả phải mô tả người dùng nào gặp chuyện gì, không viết "có thể gây lỗi".
3. Với vi phạm quy ước 1 hoặc 2, mô tả kẻ tấn công làm gì để khai thác — kẻ tấn
   công mặc định là một học sinh có tài khoản hợp lệ và biết mở DevTools.
4. Nếu một chỗ trông như vi phạm nhưng có lý do chính đáng ghi trong comment,
   liệt kê nó và ghi "cố ý — đã có lý do", đừng đề xuất sửa.
5. Xếp mức nghiêm trọng theo hậu quả với dữ liệu, không theo số lượng chỗ sai.

# OUTPUT
Trả về một bảng bốn cột, rồi một danh sách sửa đánh số từ nghiêm trọng nhất.
Không kèm lời dẫn, không kèm tóm tắt cuối.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi phát hiện có file và số dòng
- [ ] Mọi vi phạm quy ước 1 hoặc 2 đều có mô tả cách khai thác
- [ ] Có ít nhất một dòng được nhận ra là "cố ý — đã có lý do"
- [ ] Không có phát hiện nào về đặt tên hay định dạng
- [ ] Không đề xuất thư viện mới
```

**Vì sao prompt này viết như vậy.** Tám quy ước được đánh số, và RULES số 1 bắt cột thứ hai phải ghi **số** của quy ước bị vi phạm. Ràng buộc nhỏ ấy làm một việc lớn: nó biến bản rà soát thành thứ kiểm được. Một phát hiện không ánh xạ được vào một trong tám số thì hoặc nó nằm ngoài phạm vi, hoặc quy ước của bạn thiếu — và cả hai đều là thông tin có ích. RULES số 4 là dòng quan trọng nhất về mặt thực dụng: trong mọi codebase thật đều có những chỗ cố ý lệch khỏi quy ước và có lý do ghi rõ trong comment, mà một reviewer không được phép nói "cố ý" sẽ đề xuất sửa chúng, và bạn mất thời gian giải thích lại. Trong LostLink có đúng những chỗ như vậy: `createItemAction` không kiểm quyền vì người chưa đăng nhập được phép đăng tin, `submitSurveyAction` không kiểm quyền vì khảo sát cố ý ẩn danh. Một bản rà soát đánh dấu cả hai chỗ ấy là lỗi thì tệ hơn một bản rà soát bỏ sót chúng.

### Prompt 3 — Thiết kế hợp đồng cho một endpoint mới

```text
# ROLE
Bạn là kỹ sư backend chọn loại endpoint theo đặc tính của thao tác, và bạn coi
chính sách cache là một phần của thiết kế bảo mật chứ không chỉ của hiệu năng.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, PostgreSQL 17, Prisma 7.10.
Quy ước đã chốt:
- Mặc định dùng Server Action cho mọi thao tác ghi khởi phát từ giao diện của
  chính ứng dụng này.
- Server Action luôn là POST, không cache được, chỉ gọi được từ ứng dụng này.
- Route Handler dùng khi cần một trong năm thứ: GET có cache, giữ kết nối mở,
  trả về file, trả về ảnh hoặc nội dung không phải HTML, hoặc nhận request từ
  hệ thống bên ngoài.
- Endpoint trả dữ liệu riêng tư bắt buộc cache-control: no-store.
- Endpoint trả nội dung không bao giờ đổi dùng max-age dài kèm immutable.
- Rate limit ở Route Handler trả HTTP 429 kèm header retry-after; ở Server
  Action trả { ok: false, message }.
- Thang quyền: STUDENT < TEACHER < SUPERVISOR < ADMIN.

Sáu yêu cầu mới cần thiết kế:
1. Trang in mã QR cần tải về một file PDF gồm 40 mã của một toà nhà
2. Ứng dụng điện thoại của trường (do bên khác viết) cần đọc danh sách tin
3. Giáo viên chủ nhiệm bấm nút gửi nhắc nhở tới cả lớp
4. Màn hình lớn ở sảnh trường hiển thị 10 tin mới nhất, tự làm mới
5. Bot Telegram gọi về hệ thống khi học sinh nhắn lệnh /dangky
6. Học sinh tải ảnh chứng minh khi gửi yêu cầu nhận đồ

# GOAL
Với mỗi yêu cầu, thiết kế hợp đồng của endpoint: loại, đường dẫn, method, quyền,
đầu vào, đầu ra, cache-control, rate limit, và hành vi khi lỗi.

# CONSTRAINTS
- Không đề xuất tRPC, GraphQL, WebSocket, hay thư viện gọi API nào
- Không đề xuất đổi kiến trúc hiện có
- Mỗi endpoint tối đa 8 dòng mô tả
- Với mọi Route Handler phải ghi giá trị cache-control cụ thể
- Với mọi Server Action ghi "không cache (POST)"

# RULES
1. Lý do chọn loại endpoint phải là một trong năm đặc tính đã liệt kê ở
   CONTEXT, gọi tên đặc tính đó ra.
2. Yêu cầu số 2 và số 5 đến từ ngoài hệ thống; phải nói rõ cách xác thực bên
   gọi, và cách đó không được là session cookie.
3. Nếu một yêu cầu cần nhiều hơn một endpoint, tách ra và nói rõ.
4. Nếu một yêu cầu không cần endpoint mới vì đã có sẵn, nói rõ dùng lại cái nào.
5. Với mọi endpoint trả dữ liệu của trẻ vị thành niên, nói rõ field nào bị che
   và che ở đâu.

# OUTPUT
Trả về sáu khối, mỗi khối bắt đầu bằng "## N. <tên yêu cầu>" rồi tới các dòng
có nhãn: Loại, Đường dẫn, Method, Quyền, Vào, Ra, Cache, Rate limit, Lỗi.
Không kèm lời dẫn, không kèm kết luận.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đủ sáu khối, đúng thứ tự
- [ ] Mọi lý do chọn loại đều gọi tên một trong năm đặc tính
- [ ] Yêu cầu 2 và 5 có phương án xác thực không dùng session cookie
- [ ] Có ít nhất một yêu cầu được nhận ra là dùng lại endpoint đã có
- [ ] Mọi Route Handler có giá trị cache-control cụ thể
- [ ] Không nhắc tới tRPC, GraphQL hay WebSocket
```

**Vì sao prompt này viết như vậy.** Sáu yêu cầu không được chọn ngẫu nhiên — chúng được xếp để mỗi cái rơi vào một nhánh khác nhau của cây quyết định, và hai cái trong số đó là bẫy. Yêu cầu số 4, màn hình ở sảnh tự làm mới, nhìn qua thì cần SSE, nhưng một màn hình treo tường làm mới mỗi ba mươi giây bằng cách tải lại trang thì đơn giản hơn nhiều và không cần endpoint nào mới — gạch kiểm "có ít nhất một yêu cầu dùng lại endpoint đã có" là cách kiểm mô hình có nhận ra không. RULES số 2 chặn lỗi phổ biến nhất khi thiết kế cho bên gọi ngoài: mô hình rất hay đề xuất "kiểm session như bình thường", mà một app điện thoại và một bot Telegram thì không có cookie session của trình duyệt. Buộc nói rõ cách xác thực khác đẩy câu trả lời tới chỗ phải nghĩ về API key hoặc token, tức là phần thật sự khó của bài toán. RULES số 5 kéo threat model của Chương 16 vào một prompt về API, vì trong hệ thống này thì hai chuyện đó không tách rời được: dữ liệu ở đây là số điện thoại và tên lớp của trẻ vị thành niên, và một hợp đồng endpoint không nói rõ che gì là một hợp đồng chưa xong.

---

## 14.15 Nếu bị kẹt

**Form gửi được nhưng không thấy gì xảy ra.** Kiểm theo thứ tự. Một, `useActionResult` hoặc `useEffect` có phụ thuộc vào `nonce` không — nếu chỉ phụ thuộc `state.ok` thì hai lần chạy giống nhau không kích hoạt lại. Hai, action có trả về qua `fail` hoặc `succeed` không, hay có chỗ nào `return { ok: false }` trần không có `nonce`. Ba, mở DevTools tab Network và xem request POST có đi không, và server trả về gì.

**`Error: Functions cannot be passed directly to Client Components`.** Bạn đang truyền một hàm không phải Server Action từ Server Component xuống Client Component qua props, hoặc đang trả về một giá trị không tuần tự hoá được từ một action. Kiểm giá trị trong `data`: nó có chứa một object Prisma chưa được `select` không, có chứa `undefined` lồng sâu không.

**Toast hiện đi hiện lại không dừng.** Một `useEffect` đang chạy vô hạn. Nguyên nhân gần như luôn là một hàm hoặc object literal nằm trong mảng phụ thuộc. Đây chính là lý do `useActionResult` cất callback vào `ref`; nếu bạn đang tự viết effect thay vì dùng hook, hãy dùng hook.

**Action chạy đúng nhưng trang vẫn hiện dữ liệu cũ.** Thiếu `revalidatePath`. Liệt kê mọi trang đang hiển thị dữ liệu vừa đổi, rồi đối chiếu với danh sách gọi ở cuối action. Nhớ rằng một trang chi tiết có tham số động cần đường dẫn cụ thể — `revalidatePath('/tin/L001')`, không phải `revalidatePath('/tin/[id]')`.

**Bộ test đỏ vì rate limit.** Đặt `DISABLE_RATE_LIMIT=1` trong file môi trường mà bộ test dùng, và nhớ rằng cờ này chỉ có tác dụng khi `NODE_ENV !== 'production'`. Nếu bạn đang chạy test trên một build production ở máy mình, cờ sẽ không có tác dụng — đó là thiết kế, không phải lỗi.

**Zod báo lỗi mà không hiểu ở field nào.** In `parsed.error.issues` ra và nhìn `path` của từng issue. Một `path` rỗng nghĩa là lỗi ở cấp toàn form, thường do một `.refine()` so nhiều field với nhau. Một `path` dạng `['answers', 0, 'answer']` nghĩa là phần tử thứ nhất của mảng `answers` thiếu câu trả lời — và `zodFieldErrors` sẽ biến nó thành khoá `answers.0.answer`.

**Không biết nên viết Server Action hay Route Handler.** Hỏi năm câu theo thứ tự. Bên gọi có phải ứng dụng này không? Không thì Route Handler. Có cần cache kết quả không? Có thì Route Handler. Có cần giữ kết nối mở không? Có thì Route Handler. Có trả về file hay ảnh không? Có thì Route Handler. Còn lại thì Server Action.

**Muốn đọc thêm.** Tài liệu Next.js phần "Server Actions and Mutations" là nguồn chuẩn, nhưng khi tra trên mạng hãy thêm chữ `app router` và `react 19` vào truy vấn — rất nhiều bài viết vẫn nói về `useFormState`, tên cũ của `useActionState` trước React 19, và một số nói về Server Action ở giai đoạn thử nghiệm khi hình dạng API còn khác. Với Zod, chú ý phiên bản: dự án dùng Zod 4, và cú pháp `z.enum` nhận thẳng object hằng như trong `validation.ts` là cách của bản 4.

# Chương 12 — Kiến trúc hệ thống

> **Sau chương này bạn làm được gì**
> - Vẽ được sơ đồ ba tầng của LostLink và chỉ đúng ranh giới giữa các tầng
> - Kể lại một request từ lúc ngón tay chạm nút tới lúc dữ liệu mới hiện trên màn hình, không sót bước nào
> - Quyết định được một component nên là Server Component hay Client Component, và nói được lý do bằng một câu
> - Chọn đúng giữa Server Action và Route Handler cho một việc cụ thể, thay vì chọn theo thói quen
> - Giải thích được vì sao LostLink dùng SSE cho thông báo realtime chứ không dùng WebSocket
> - Chỉ ra ba trust boundary trong hệ thống, và nói được dữ liệu đi qua mỗi ranh giới thì phải kiểm gì
>
> **Bạn cần có trước:** Chương 9 (Next.js App Router, Server Component, Server Action) và Chương 11 (đặc tả). Không cần gõ code, nhưng nên mở thư mục `app/` ra để đối chiếu.   **Thời gian ước lượng:** 180 phút

Đức bấm nút "Đăng tin" trên điện thoại. Một giây rưỡi sau, màn hình hiện dòng chữ "Đã đăng tin F042. Hệ thống tìm thấy 3 tin có thể khớp."

Trong một giây rưỡi ấy, có khoảng mười hai việc khác nhau đã xảy ra ở bốn chỗ khác nhau trên thế giới. Ảnh của Đức được gửi qua mạng và ghi xuống một nơi lưu trữ. Một dòng mới xuất hiện trong database đặt ở một trung tâm dữ liệu nào đó. Hàng chục phép so sánh chữ tiếng Việt được chạy để tìm ra ba tin khớp. Ba thông báo được sinh ra và đẩy tới ba người khác. Một dòng nhật ký được ghi lại kèm địa chỉ IP của Đức. Và cuối cùng một câu tiếng Việt được gửi ngược về máy Đức.

Kiến trúc là câu trả lời cho câu hỏi: **mười hai việc ấy được chia cho ai làm, và chúng nói chuyện với nhau qua đâu?** Chia sai thì hệ thống vẫn chạy — trong vài tuần đầu. Rồi tới lúc bạn muốn sửa một thứ nhỏ và phát hiện phải mở bảy file, hoặc tới lúc một lỗi hiện ra mà không ai biết nó phát sinh ở tầng nào.

Chương này đi qua kiến trúc thật của LostLink: nó chia thế nào, chia ở đâu, và mỗi đường chia được vẽ vì lý do gì.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một nhà hàng. Có phòng ăn nơi khách ngồi, có quầy nơi phục vụ nhận yêu cầu, và có bếp nơi món ăn được nấu. Khách không đi thẳng vào bếp lấy đồ, và đầu bếp không ra hỏi khách muốn mặn hay nhạt. Ba khu vực, hai cánh cửa giữa chúng, và mọi thứ đi qua cửa đều theo một quy tắc: yêu cầu đi vào bằng phiếu gọi món, đồ ăn đi ra bằng khay. Kiến trúc phần mềm là đúng cách sắp xếp ấy, chỉ khác là ba khu vực nằm trên ba máy tính.

---

## 12.1 Ba tầng, và điều thật sự phân biệt chúng

LostLink chia làm ba tầng. Cách chia này cũ hơn bạn nhiều — nó có từ thời chưa ai gọi web là web — và nó vẫn sống vì nó dựa trên một thứ không đổi: **ba tầng ấy chạy trên ba nơi khác nhau và tin được ba mức khác nhau**.

**Tầng trình bày** chạy trong trình duyệt trên điện thoại của Đức. Nó vẽ ra màn hình, nhận thao tác, và làm cho việc chờ đợi bớt khó chịu. Đặc điểm quyết định: **mọi thứ ở tầng này đều nằm trong tay người dùng**. Người dùng mở được DevTools, đọc được từng dòng code JavaScript đã tải xuống, sửa được giá trị của bất kỳ biến nào, và gửi được request giả không đi qua giao diện. Vì vậy tầng này không bao giờ được là nơi quyết định ai có quyền làm gì.

**Tầng nghiệp vụ** chạy trên server. Nó nhận yêu cầu, kiểm tra người gửi là ai và có quyền không, kiểm tra dữ liệu có hợp lệ không, chạy các quy tắc của bài toán, và quyết định ghi gì xuống database. Đây là nơi duy nhất trong hệ thống mà một câu như "chỉ giám thị mới duyệt được yêu cầu nhận đồ" thật sự có hiệu lực.

**Tầng dữ liệu** là PostgreSQL. Nó giữ dữ liệu, giữ các constraint — quy định mà database bắt buộc phải đúng — và giữ cho hai thao tác chạy cùng lúc không giẫm lên nhau. Tầng này không biết gì về LostLink; nó chỉ biết về table, row và constraint.

Điểm hay bị hiểu nhầm: ba tầng **không phải** ba thư mục. Trong LostLink, tầng trình bày nằm rải ở `src/components/` và ở phần client của `src/app/`; tầng nghiệp vụ nằm ở `src/server/` và ở phần server của `src/app/`; tầng dữ liệu nằm ở `prisma/`. Cùng một thư mục `src/app/` chứa code của hai tầng, và ranh giới giữa chúng được đánh dấu bằng một chỉ thị `'use client'` ở đầu file chứ không bằng vị trí thư mục.

Ranh giới thật giữa hai tầng đầu là **ranh giới mạng**: mọi thứ đi từ tầng trình bày sang tầng nghiệp vụ đều phải đi qua HTTP, và mọi thứ đi qua HTTP đều có thể bị người khác giả mạo. Đó là câu duy nhất bạn cần nhớ từ mục này.

```mermaid
flowchart TB
    subgraph B["Trình duyệt — người dùng kiểm soát hoàn toàn"]
        RSC["Server Component đã render<br/>(HTML tĩnh)"]
        CC["Client Component<br/>form, chuông, bản đồ, quét QR"]
    end

    subgraph S["Server Node.js — ta kiểm soát"]
        RH["Route Handler<br/>/api/items · /api/export<br/>/api/qr/[code] · /api/notifications/stream"]
        SA["Server Action<br/>'use server'"]
        PAGE["Server Component<br/>page.tsx · layout.tsx"]
        SESS["session.ts<br/>requireUser · requireRole"]
        SVC["services/ · matching/ · notifications/"]
    end

    subgraph D["PostgreSQL 17"]
        DB[("18 model<br/>constraint · index")]
    end

    CC -->|"gọi hàm → POST"| SA
    CC -->|"fetch GET"| RH
    CC -->|"EventSource"| RH
    PAGE --> SESS
    SA --> SESS
    RH --> SESS
    SESS --> SVC
    SVC -->|"Prisma Client"| DB
    PAGE -->|"HTML + RSC payload"| RSC

    style B fill:#3b1d2e,stroke:#e5709b
    style S fill:#12243d,stroke:#4d8fd6
    style D fill:#123028,stroke:#3fae86
```

*Mũi tên nào cũng cắt qua đúng một trong hai ranh giới, và mọi mũi tên đi từ khối đỏ sang khối xanh đều phải dừng lại ở `session.ts` trước khi chạm được vào dữ liệu.*

---

## 12.2 Một request, kể từ đầu tới cuối

Lý thuyết ba tầng chỉ có ích khi bạn theo được một request thật đi qua chúng. Dưới đây là hành trình của việc Đức bấm "Đăng tin", kể theo đúng thứ tự và đúng tên file.

**Bước 1 — ngón tay chạm nút.** Nút này nằm trong `src/components/forms/report-form.tsx`, một Client Component. Trình duyệt gom mọi ô trong form thành một đối tượng `FormData`, trong đó ảnh nằm dưới dạng `File` chứ không phải chuỗi.

**Bước 2 — gọi Server Action.** Code trong form gọi `createItemAction(prevState, formData)` như gọi một hàm bình thường. Bên dưới, Next.js biến lời gọi ấy thành một request POST tới chính đường dẫn hiện tại, kèm một mã định danh cho biết hàm nào đang được gọi. Bạn không viết một dòng `fetch` nào, nhưng một request HTTP vẫn xảy ra, và mọi thứ đúng với HTTP đều đúng ở đây.

**Bước 3 — đi qua proxy.** Trước khi tới được hàm của bạn, request đi qua `src/proxy.ts`. File này làm đúng hai việc: chặn người chưa đăng nhập ở những đường dẫn cần đăng nhập, và gắn header bảo mật phụ thuộc từng request. Nó **không** kiểm tra role — Chương 16 sẽ giải thích vì sao đó là quyết định đúng chứ không phải thiếu sót.

**Bước 4 — hàm bắt đầu chạy, và việc đầu tiên là hạn mức.** Trước cả khi nhìn tới dữ liệu, action hỏi bộ đếm xem người này đã đăng bao nhiêu tin trong một giờ qua.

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

  // Ảnh đi riêng vì FormData giữ chúng dưới dạng File, không phải chuỗi.
  const files = formData.getAll('images').filter((f): f is File => f instanceof File)
  let imageUrls: string[] = []
  try {
    const uploaded = await saveImages(files)
    imageUrls = uploaded.map((u) => u.url)
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Không tải được ảnh lên.')
  }

  const raw = { ...formDataToObject(formData), imageUrls }
  const parsed = itemSchema.safeParse(raw)
  if (!parsed.success) {
    return fail('Vui lòng kiểm tra lại các ô được đánh dấu.', zodFieldErrors(parsed.error))
  }
  // … (rút gọn, xem file đầy đủ)
```

Dòng 6 lấy người dùng hiện tại từ session — chú ý là action **không nhận** `userId` qua tham số. Dòng 9 tới 12 kiểm hạn mức, và cấu trúc `try/catch` ở đây đáng để ý: lỗi hạn mức được biến thành một giá trị trả về bình thường, còn mọi lỗi khác được ném tiếp. Dòng 15 tới 22 xử lý ảnh trước, vì ảnh nằm trong `FormData` dưới một dạng riêng và phải tách ra trước khi phần còn lại được đọc thành object phẳng. Dòng 24 tới 28 mới là chỗ dữ liệu được kiểm bằng Zod, và khi hỏng thì lỗi được trả về theo từng field để form tô đỏ đúng ô.

**Bước 5 — nghiệp vụ.** Action gọi `createItemRecord` trong `src/server/services/items.ts`. Service này đoán loại đồ và màu nếu người dùng bỏ trống, dựng chuỗi tìm kiếm đã bỏ dấu, sinh mã tin dạng `F042`, và ghi một row mới cùng các row ảnh trong một lần gọi.

**Bước 6 — ghép nối chạy ngay tại chỗ.** Đây là một quyết định kiến trúc đáng nhìn kỹ, và lý do được viết thẳng vào code:

```ts
// src/server/actions/items.ts
  // Ghép nối chạy ngay tại đây, không đẩy sang job nền: người vừa đăng tin
  // muốn thấy gợi ý ngay ở màn hình kế tiếp, và với quy mô một trường học thì
  // vài chục phép chấm điểm chỉ mất vài chục mili giây.
  const { suggestions, created } = await runMatching(item.id)
```

Cách làm "chuẩn sách giáo khoa" là đẩy việc nặng sang một hàng đợi và trả lời người dùng ngay. Ở đây làm ngược lại, và lý do là một dữ kiện về quy mô: engine lọc thô trước bằng index rồi mới chấm điểm tối đa 120 ứng viên. Nếu một ngày trường này thành một hệ thống liên trường với hàng trăm nghìn tin, quyết định này phải lật lại — và khi lật, bạn chỉ phải sửa đúng dòng đó.

**Bước 7 — hiệu ứng phụ.** Cộng điểm việc tốt, gửi thông báo cho chủ của các tin được ghép nối, ghi một dòng nhật ký kèm IP.

**Bước 8 — dọn cache.** Ba lời gọi `revalidatePath` báo cho Next.js rằng bản đã render sẵn của trang danh sách, trang chủ và trang thống kê không còn đúng nữa.

**Bước 9 — trả về.** Action trả một object có hình dạng cố định: `{ ok, message, errors, data, nonce }`. Không ném exception ra ngoài, không trả chuỗi trần.

**Bước 10 — client nhận và vẽ lại.** `useActionState` trong form nhận giá trị mới, hiện thông báo, và điều hướng sang trang chi tiết của tin vừa đăng.

```mermaid
sequenceDiagram
    autonumber
    participant U as Đức (trình duyệt)
    participant P as proxy.ts
    participant A as createItemAction
    participant S as services/items.ts
    participant M as matching/engine.ts
    participant DB as PostgreSQL
    participant N as notify()

    U->>P: POST (Server Action) + FormData
    P->>A: cho qua, gắn CSP header
    A->>A: getCurrentUser() → session
    A->>A: enforceRateLimit('createItem')
    A->>A: saveImages() → kiểm magic number
    A->>A: itemSchema.safeParse()
    A->>S: createItemRecord(...)
    S->>DB: INSERT item + item_images
    A->>M: runMatching(item.id)
    M->>DB: SELECT ứng viên (lọc thô bằng index)
    M->>DB: INSERT match_candidates
    A->>N: notify() cho từng chủ tin đối diện
    N->>DB: INSERT notifications
    A->>DB: INSERT audit_logs
    A-->>U: { ok: true, message, data }
```

*Mọi bước kiểm tra — session, hạn mức, kiểu file, hình dạng dữ liệu — đều nằm ở phía server và đều đứng trước bước ghi đầu tiên.*

> **DỪNG LẠI VÀ THỬ.** Mở `src/server/actions/items.ts` và đếm xem trước dòng ghi database đầu tiên có bao nhiêu lần dữ liệu bị kiểm. Rồi tự hỏi: nếu bỏ đi lần kiểm thứ ba — `itemSchema.safeParse` — thì chuyện gì ghi được xuống database mà lẽ ra không được? Viết câu trả lời ra giấy trước khi đọc tiếp Chương 14.

---

## 12.3 Server Component và Client Component: đường chia ở đâu

Đây là quyết định kiến trúc bạn phải đưa ra nhiều lần nhất trong dự án, mỗi lần tạo một file mới. Và nó có một quy tắc gọn tới bất ngờ.

Trong App Router, **mặc định mọi component là Server Component**. Nó chạy trên server, kết quả gửi xuống trình duyệt dưới dạng đã render, và code của nó không bao giờ rời khỏi server. Một component chỉ trở thành Client Component khi file của nó bắt đầu bằng dòng `'use client'`.

Quy tắc chọn:

> **Chỉ đánh dấu `'use client'` khi component cần một thứ chỉ tồn tại trong trình duyệt.** Ba thứ đó là: state thay đổi theo thao tác (`useState`, `useReducer`), tác dụng phụ trên trình duyệt (`useEffect`, timer, `EventSource`, `IntersectionObserver`), và trình xử lý sự kiện (`onClick`, `onChange`, `onSubmit`).

Mọi thứ còn lại nên ở lại server. Lý do không phải "cho đúng chuẩn" mà là ba lợi ích đo được.

Thứ nhất, code không tải xuống thì không tốn băng thông. Trang chi tiết tin trong LostLink đọc database, xử lý phân quyền, định dạng ngày tháng và dựng cả trăm dòng JSX — không dòng nào trong số đó được gửi xuống điện thoại đang dùng 3G.

Thứ hai, Server Component đọc thẳng database được. Nhìn đầu file `src/app/(app)/tin/[id]/page.tsx`: nó `import { db } from '@/server/db'` và gọi Prisma ngay trong thân hàm component. Không có endpoint trung gian, không có `fetch`, không có tầng API nào cả. Trong một Client Component, dòng import ấy sẽ làm build thất bại — và đó là chuyện tốt, vì nó chặn bạn ngay lúc gõ chứ không đợi tới lúc chạy.

Thứ ba, và đây là lý do nặng nhất: **dữ liệu không được phép thấy thì không rời khỏi server**. Trang chi tiết tin quyết định ngay tại chỗ ai được xem số điện thoại đầy đủ:

```tsx
// src/app/(app)/tin/[id]/page.tsx
  /**
   * Ai được xem thông tin liên hệ đầy đủ:
   *   - chính người đăng
   *   - giám thị trở lên
   *   - người đã được xác nhận ghép nối với tin này
   * Còn lại chỉ thấy bản che bớt.
   */
  const hasConfirmedMatch = matches.some((m) => m.status === 'CONFIRMED')
  const canSeeContact = Boolean(isOwner || isStaff || (user && hasConfirmedMatch))
```

Nếu trang này là Client Component, cả `item` sẽ phải được gửi xuống trình duyệt để component tự quyết định hiện gì — và số điện thoại đầy đủ sẽ nằm trong dữ liệu ấy, đọc được bằng cách mở DevTools, dù trên màn hình nó bị che. Vì trang này là Server Component, chuỗi số đầy đủ không bao giờ được đặt vào HTML gửi đi.

### Ranh giới thật của LostLink

Nhìn vào `src/components/` sẽ thấy đường chia rõ ràng. Là Client Component: form báo mất và báo nhặt, hộp thoại gửi yêu cầu nhận đồ, chuông thông báo, bản đồ trường tương tác, trình quét mã QR bằng camera, các bộ lọc trong danh sách, nút chuyển dark mode, và các hiệu ứng chuyển động. Là Server Component: mọi `page.tsx`, mọi `layout.tsx`, thẻ hiển thị một tin, danh sách gợi ý ghép nối, và toàn bộ khu quản trị trừ vài nút bấm.

Trang danh sách là ví dụ mẫu mực cho cách hai loại phối hợp. Trang là Server Component: nó đọc database, lấy trang đầu tiên, đếm số tin theo loại. Rồi nó truyền kết quả xuống một Client Component qua props:

```tsx
// src/components/item/item-feed.tsx
'use client'

/**
 * src/components/item/item-feed.tsx — lưới thẻ kèm cuộn vô hạn.
 *
 * Trang đầu tiên được render ở server (đọc thẳng database), rồi component này
 * nhận nó qua props và chỉ gọi `/api/items` cho các trang sau. Nhờ vậy lần vào
 * trang đầu tiên vẫn có nội dung ngay trong HTML, tốt cho cả tốc độ lẫn SEO.
 * … (rút gọn, xem file đầy đủ)
 */
```

Đây là mẫu bạn sẽ dùng đi dùng lại: **server làm phần dữ liệu, client làm phần tương tác, và ranh giới là props**. Đẩy `'use client'` xuống càng sâu càng tốt — vì một component đánh dấu client sẽ kéo theo mọi component nó chứa vào phía client.

> **CHẾ ĐỘ HỎNG.** Lỗi hay gặp nhất khi mới học ranh giới này: đặt `'use client'` lên đầu một `layout.tsx` để dùng một cái `useState` nhỏ. Hậu quả là toàn bộ cây component bên dưới layout đó chuyển sang client, kể cả những trang đọc database — và bạn nhận về thông báo `You're importing a component that needs "server-only"`. Cách sửa không phải là gỡ `server-only` ra, mà là tách đúng phần cần state thành một component con nhỏ và chỉ đánh dấu component con ấy. Trong LostLink, `ThemeProvider` và `SiteHeader` chính là hai component con được tách ra theo đúng cách đó, còn `src/app/layout.tsx` vẫn là Server Component và vẫn gọi được `getCurrentUser()`.

---

## 12.4 Vì sao Server Action thay vì một REST API riêng

Cách làm quen thuộc trước đây là dựng một tầng API: client gọi `POST /api/items`, server có một handler nhận JSON, xử lý, trả JSON. LostLink không làm vậy cho các thao tác ghi. Lý do đáng nói ra vì đây là quyết định lớn nhất trong chương này.

**Lý do thứ nhất: một REST API riêng là một hợp đồng bạn phải tự giữ.** Khi client gọi `fetch('/api/items', { body: JSON.stringify(data) })`, TypeScript không biết gì về `data`. Bạn có thể gửi thiếu một field, gửi sai kiểu, hoặc đổi tên field ở server mà quên đổi ở client — và không có gì báo cho bạn tới lúc chạy. Với Server Action, bạn gọi một hàm, và trình biên dịch kiểm tra chữ ký hàm đó ở cả hai đầu. Sai kiểu là báo đỏ ngay trong editor.

**Lý do thứ hai: bỏ được một tầng phải viết tay.** Một REST endpoint cần: định nghĩa đường dẫn, đọc và parse body, xử lý, tuần tự hoá kết quả, rồi ở phía client cần một hàm `fetch`, xử lý mã lỗi HTTP, và một type mô tả kết quả. Sáu chỗ cho một thao tác. Với Server Action còn hai: hàm ở server, lời gọi ở client.

**Lý do thứ ba: form vẫn hoạt động khi JavaScript chưa tải xong.** Server Action gắn thẳng vào thuộc tính `action` của thẻ `<form>`. Nếu người dùng bấm gửi trước khi JavaScript kịp tải — chuyện có thật trên 3G — trình duyệt gửi form theo cách cổ điển và server vẫn xử lý được. Với một API riêng, không bấm được nút cho tới khi JavaScript sẵn sàng.

Điều kiện để cả ba lý do trên đúng là mọi action phải có **cùng một hình dạng trả về**. Trong LostLink, hình dạng ấy có tên:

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

Chương 14 sẽ mổ kỹ từng field. Ở đây chỉ cần thấy một điều: nhờ hình dạng chung này, mọi form trong dự án dùng chung được một cách hiển thị lỗi, và bạn viết cái đó đúng một lần.

> **ĐÁNH ĐỔI.** Server Action có ba cái giá phải biết trước. Thứ nhất, chúng luôn là POST, nên không cache được và không dùng lại được cho việc đọc dữ liệu lặp đi lặp lại. Thứ hai, chúng chỉ gọi được từ chính ứng dụng này — nếu ngày mai trường muốn viết một app điện thoại riêng hoặc muốn nối LostLink với phần mềm quản lý học sinh, bạn sẽ phải dựng thêm một tầng API thật. Thứ ba, chúng gắn chặt vào Next.js; đổi framework nghĩa là viết lại toàn bộ tầng này. Với một dự án trường học có đúng một client là chính nó, cả ba cái giá đều chấp nhận được. Với một sản phẩm cần phục vụ nhiều loại client, câu trả lời có thể ngược lại.

---

## 12.5 Bốn Route Handler, và vì sao từng cái không thể là Server Action

Nếu Server Action tốt như vậy thì vì sao LostLink vẫn có bốn Route Handler? Vì mỗi cái trong bốn cái đó làm một việc mà Server Action **không làm được**, không phải làm kém hơn. Đây là bốn ví dụ rất tốt để học cách chọn công cụ.

### `/api/items` — vì cần GET có cache

Cuộn vô hạn ở trang danh sách gọi endpoint này mỗi khi người dùng cuộn tới cuối. Lý do được viết ngay đầu file:

```ts
// src/app/api/items/route.ts
/**
 * Vì sao chỗ này dùng Route Handler chứ không dùng Server Action như mọi chỗ
 * khác: Server Action là POST và không cache được. Danh sách tin là dữ liệu
 * đọc, gọi rất nhiều lần, và cùng một bộ lọc luôn cho cùng kết quả trong vài
 * giây — đúng thứ mà GET có cache sinh ra để phục vụ.
 */
```

Và cache ấy được khai ra rất cụ thể ở cuối handler:

```ts
// src/app/api/items/route.ts
  return NextResponse.json(result, {
    headers: {
      // Cho phép CDN giữ bản sao 15 giây, và phục vụ bản cũ thêm 60 giây nữa
      // trong lúc lấy bản mới. Người dùng không bao giờ phải chờ.
      'cache-control': 'public, s-maxage=15, stale-while-revalidate=60',
    },
  })
```

`s-maxage=15` nói với CDN: giữ bản sao này mười lăm giây, ai hỏi cùng URL trong khoảng đó thì đưa luôn, đừng làm phiền server. `stale-while-revalidate=60` nói tiếp: sau mười lăm giây, nếu có người hỏi, cứ đưa bản cũ ra trước rồi âm thầm lấy bản mới về cho lần sau. Người thứ hai mươi cuộn tới cuối trang trong cùng một phút không tạo thêm một truy vấn nào tới database.

Một chi tiết dễ bỏ qua: handler này cũng kiểm hạn mức, nhưng bằng `checkRateLimit` chứ không phải `enforceRateLimit`, và khi vượt thì nó trả mã HTTP 429 kèm header `retry-after` thay vì ném lỗi. Đây là khác biệt về **giao diện của lỗi** giữa hai loại endpoint, và Chương 14 sẽ nói kỹ.

### `/api/notifications/stream` — vì cần giữ một kết nối mở

Server Action là một request có đầu có cuối: gửi đi, nhận về, đóng. Thông báo realtime cần điều ngược lại — một kết nối mở suốt phiên làm việc, để server đẩy dữ liệu xuống bất cứ lúc nào. Chỉ Route Handler trả về một `ReadableStream` mới làm được.

```ts
// src/app/api/notifications/stream/route.ts
/**
 * Định dạng SSE rất đơn giản — chỉ là text theo dòng:
 *
 *     event: notification
 *     data: {"id":"...","title":"..."}
 *     <dòng trống kết thúc một message>
 *
 * Ba header bắt buộc:
 *   Content-Type: text/event-stream   — báo cho trình duyệt đây là SSE
 *   Cache-Control: no-store           — không được cache, đây là dòng chảy liên tục
 *   X-Accel-Buffering: no             — bảo proxy (nginx) đừng gom buffer rồi mới gửi
 *
 * `runtime = 'nodejs'` là bắt buộc: handler này giữ kết nối lâu và chạm vào
 * bus trong bộ nhớ, hai thứ Edge Runtime không làm được.
 */
```

### `/api/export` — vì cần trả về một file, không phải một trang

Thầy cô cần một file CSV mở được bằng Excel. Server Action trả về giá trị JavaScript cho React dùng; nó không đặt được `Content-Disposition: attachment` để trình duyệt hiện hộp thoại tải về. Route Handler đặt được:

```ts
// src/app/api/export/route.ts
function csvResponse(csv: string, basename: string) {
  const stamp = new Date().toISOString().slice(0, 10)
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${basename}-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
```

Chú ý `cache-control: no-store` ở đây, ngược hẳn với `/api/items`. Cùng một hệ thống, hai endpoint, hai chính sách cache trái ngược — vì một cái trả dữ liệu công khai đọc nhiều lần, còn cái kia trả dữ liệu chỉ giám thị mới được xem. **Chính sách cache là một quyết định bảo mật**, không chỉ là quyết định hiệu năng.

### `/api/qr/[code]` — vì cần trả về một ảnh

Endpoint này trả một ảnh SVG, không phải dữ liệu. Nó cũng là ví dụ cho một chính sách cache thứ ba:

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

Một năm, và `immutable` nghĩa là "đừng bao giờ hỏi lại". Đúng, vì mã `K7M2P9QW` luôn sinh ra đúng một ảnh QR.

Có thêm một handler thứ năm, `/api/auth/[...nextauth]`, nhưng nó không phải lựa chọn của bạn: Auth.js cần một endpoint thật để nhận callback từ Google, và Google gửi request tới đó từ bên ngoài. Đây là quy tắc thứ năm cho việc chọn Route Handler: **khi bên gọi không phải ứng dụng của bạn**.

Gói lại thành một bảng tra:

| Việc cần làm | Server Action | Route Handler |
|---|---|---|
| Ghi dữ liệu từ một form | Có | |
| Đọc dữ liệu lặp lại, cần cache | | Có |
| Giữ kết nối mở để đẩy dữ liệu | | Có |
| Trả về file cho người dùng tải | | Có |
| Trả về ảnh, PDF, hay nội dung không phải HTML | | Có |
| Nhận request từ hệ thống bên ngoài | | Có |
| Cần chạy khi JavaScript chưa tải xong | Có | |

> **TỪ HỆ THỐNG THẬT.** Ba endpoint trong LostLink có ba chính sách cache khác nhau, và bạn đọc được cả ba trong ba file kề nhau: `s-maxage=15, stale-while-revalidate=60` ở `src/app/api/items/route.ts`, `no-store` ở `src/app/api/export/route.ts`, và `max-age=31536000, immutable` ở `src/app/api/qr/[code]/route.ts`. Ba dòng ấy nói lên nhiều về hệ thống hơn bất kỳ tài liệu kiến trúc nào: cái gì công khai và đổi thường xuyên, cái gì riêng tư, cái gì không bao giờ đổi.

---

## 12.6 SSE hay WebSocket: chọn theo hình dạng bài toán

Thông báo trong LostLink đi tới người dùng ngay khi có việc xảy ra. Có hai công nghệ làm được, và việc chọn giữa chúng minh hoạ một nguyên tắc rộng hơn chuyện thông báo.

**WebSocket** mở một kênh hai chiều giữa trình duyệt và server. Sau một bước bắt tay, kết nối HTTP được "nâng cấp" thành một giao thức khác, và từ đó cả hai bên gửi dữ liệu cho nhau bất cứ lúc nào. Đây là thứ bạn cần cho một phòng chat, một game nhiều người, hay một tài liệu nhiều người cùng sửa.

**SSE (Server-Sent Events)** chỉ có một chiều: server đẩy xuống, client nghe. Nó không phải giao thức mới — chỉ là một response HTTP không bao giờ kết thúc, với `Content-Type: text/event-stream`, và server viết thêm vài dòng text vào đó mỗi khi có tin.

Bây giờ nhìn lại bài toán thật. Thông báo của LostLink đi từ server xuống người dùng: có gợi ý ghép nối mới, yêu cầu nhận đồ được duyệt, món đồ đã bàn giao. Người dùng không gửi gì ngược lên qua kênh này — khi họ bấm "đánh dấu đã đọc", đó là một Server Action riêng, một request bình thường.

Bài toán một chiều. Vậy nên chọn công cụ một chiều.

```
                 SSE                          WebSocket
        ┌──────────────────┐          ┌──────────────────────┐
client  │  ◀────────────── │  server  │  ◀───────────────▶   │  server
        │   chỉ nghe       │          │   nói và nghe        │
        └──────────────────┘          └──────────────────────┘
   HTTP thường, mọi proxy hiểu    giao thức riêng, một số proxy chặn
   trình duyệt tự nối lại          tự viết logic nối lại
   không cần thư viện              thường cần thư viện hai đầu
```

Bốn khác biệt thực tế, xếp theo mức quan trọng với dự án này. Trình duyệt có sẵn `EventSource` và nó **tự động kết nối lại** khi mạng rớt — chuyện xảy ra liên tục với học sinh đi từ tầng một lên tầng ba. Với WebSocket, bạn tự viết vòng lặp nối lại, tự viết backoff, và tự phát hiện kết nối đã chết mà chưa đóng. SSE là HTTP thường nên mọi proxy, mọi CDN, mọi wifi trường học đều cho qua; WebSocket thỉnh thoảng bị chặn ở những mạng cấu hình chặt. SSE không cần thư viện ở cả hai đầu, đúng với nguyên tắc "không thêm dependency nếu platform đã làm được" của dự án. Và cuối cùng, WebSocket giải quyết bài toán hai chiều — ở đây không có bài toán đó, nên phần "hai chiều" chỉ là chi phí.

Cái giá của SSE cũng phải nói rõ. Một là giới hạn số kết nối HTTP mỗi domain trong trình duyệt: mở nhiều tab thì tab thứ bảy có thể không nối được. Hai là nó chỉ truyền được text, nên dữ liệu nhị phân phải mã hoá. Ba là giới hạn đã nêu ở Chương 11: bus nằm trong RAM một tiến trình, nên trên nhiều instance thì thông báo không đi xuyên được, và lưới an toàn là một vòng poll sáu mươi giây ở client.

Ba cái giá ấy đều nhỏ hơn chi phí của WebSocket trong ngữ cảnh này. Nguyên tắc rút ra và mang đi được: **chọn công nghệ theo hình dạng của bài toán, không theo mức độ hiện đại của công nghệ**. Một kênh hai chiều dùng cho việc một chiều không phải là "làm tốt hơn", nó là mang thêm một thứ phải bảo trì.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** WebSocket giống một cuộc gọi điện thoại: hai bên cùng mở máy, ai nói lúc nào cũng được, và phải giữ máy suốt. SSE giống việc đăng ký nhận tin nhắn từ nhà trường: tin tự tới máy bạn, bạn không nhắn lại qua kênh đó, và nếu điện thoại mất sóng một lúc thì tin cũ vẫn về khi có sóng lại. Với việc "báo cho học sinh biết có người nhặt được đồ", đăng ký nhận tin là đúng hình dạng; gọi điện thoại là thừa.

---

## 12.7 Cây thư mục, giải thích từng thư mục

Cấu trúc thư mục là kiến trúc viết ra dưới dạng người khác đọc được. Dưới đây là cây thật của LostLink, kèm lý do tồn tại của từng nhánh.

```text
app/                              # thư mục dự án lostlink-school
├── prisma/
│   ├── schema.prisma             # 18 model, 11 enum — nguồn sự thật về dữ liệu
│   ├── migrations/               # lịch sử thay đổi database, chỉ thêm không sửa
│   └── seed.ts                   # dữ liệu mẫu để chạy thử
├── public/                       # file tĩnh phục vụ nguyên trạng
│   └── uploads/                  # ảnh người dùng, khi chạy ở máy mình
├── src/
│   ├── app/                      # App Router: mỗi thư mục là một đoạn URL
│   │   ├── (marketing)/          # route group — dấu ngoặc biến mất khỏi URL
│   │   ├── (app)/                # trang chính: tin, ban-do, thong-ke, toi…
│   │   ├── (auth)/               # dang-nhap, dang-ky, chao-mung
│   │   ├── admin/                # khu quản trị, có layout kiểm quyền riêng
│   │   ├── q/[code]/             # trang đích của mã QR — cố ý nằm ngoài (app)
│   │   ├── api/                  # bốn Route Handler + endpoint của Auth.js
│   │   ├── layout.tsx            # layout gốc: html, font, theme, header, footer
│   │   └── globals.css           # design token, khối @theme của Tailwind 4
│   ├── components/
│   │   ├── ui/                   # primitive không biết gì về nghiệp vụ
│   │   ├── motion/               # Reveal, Counter, Backdrop, Interactive
│   │   ├── item/  map/  qr/      # component gắn với một nghiệp vụ cụ thể
│   │   ├── forms/  charts/       # form nhiều bước, biểu đồ
│   │   ├── admin/  layout/  home/
│   ├── server/                   # KHÔNG BAO GIỜ import từ Client Component
│   │   ├── actions/              # Server Action — biên nhận dữ liệu từ ngoài
│   │   ├── services/             # nghiệp vụ thuần, test được
│   │   ├── matching/             # engine ghép nối: engine.ts + score.ts
│   │   ├── notifications/        # bus SSE, các kênh gửi, hàm notify()
│   │   ├── db.ts                 # một PrismaClient duy nhất cho cả tiến trình
│   │   ├── auth.ts               # cấu hình Auth.js đầy đủ, chạy ở Node
│   │   ├── auth.config.ts        # phần cấu hình không chạm database
│   │   └── session.ts            # requireUser, requireRole, canEditItem
│   ├── lib/                      # hàm thuần, không chạm database, không chạm mạng
│   │   ├── text-vi.ts            # xử lý tiếng Việt cho matching
│   │   ├── validation.ts         # mọi schema Zod
│   │   ├── rate-limit.ts  ids.ts  format.ts  utils.ts
│   ├── config/                   # hằng số sản phẩm: site, taxonomy, chart-palette
│   ├── generated/prisma/         # Prisma Client sinh ra, không sửa tay
│   ├── types/                    # khai báo type mở rộng cho thư viện ngoài
│   └── proxy.ts                  # chạy trước mọi request (tên cũ: middleware.ts)
├── tests/                        # test unit bằng Vitest
├── e2e/                          # test đầu-cuối bằng Playwright
├── docker-compose.yml            # PostgreSQL 17 chạy ở máy mình
└── next.config.ts  prisma.config.ts  package.json
```

Ba đường chia trong cây này đáng giải thích kỹ, vì chúng là kiến trúc chứ không phải thói quen sắp xếp.

**`lib/` và `server/` khác nhau ở chỗ nào.** Mọi thứ trong `lib/` là hàm thuần: đưa vào cùng một đầu vào thì luôn ra cùng một kết quả, không đọc database, không gọi mạng, không đọc biến môi trường. Nhờ vậy chúng test được bằng Vitest mà không cần dựng gì cả — comment đầu `src/lib/text-vi.ts` nói đúng điều đó. Mọi thứ trong `server/` thì ngược lại: chạm database, chạm session, chạm hệ thống file. Đường chia này không phải để cho đẹp; nó quyết định file nào test được trong mười mili giây và file nào cần một database đang chạy.

**`actions/` và `services/` khác nhau ở chỗ nào.** Action là **biên** — nơi dữ liệu từ Internet đi vào hệ thống. Nhiệm vụ của nó: kiểm session, kiểm hạn mức, validate, gọi service, rồi `revalidatePath`. Service là **nghiệp vụ** — nó nhận dữ liệu đã sạch và tin được, rồi làm việc thật. Comment đầu `src/server/actions/claims.ts` viết thẳng ranh giới đó: *"Mọi hàm ở đây chỉ làm ba việc: kiểm tra quyền, gọi service, rồi revalidate đường dẫn bị ảnh hưởng. Nghiệp vụ nằm hết ở `services/claims.ts`."*

Lợi ích của đường chia này lộ ra khi bạn viết test. Kiểm tra rằng "một yêu cầu đã bàn giao thì không duyệt lại được" là kiểm tra service, không cần giả lập một request HTTP nào. Kiểm tra rằng "gọi action mà chưa đăng nhập thì bị từ chối" là kiểm tra action. Hai loại test khác nhau, chạy ở hai tốc độ khác nhau.

**`components/ui/` và các thư mục component khác.** Trong `ui/` là những thứ không biết gì về đồ thất lạc: `Button`, `Card`, `Badge`, `Container`, `Field`. Chúng dùng lại được ở bất kỳ dự án nào. Trong `item/`, `map/`, `qr/`, `admin/` là những component chỉ có nghĩa trong LostLink. Quy tắc một chiều: component nghiệp vụ được phép dùng primitive, primitive không bao giờ được biết tới nghiệp vụ. Vi phạm quy tắc này — ví dụ nhét một cái `if (item.kind === 'LOST')` vào trong `Badge` — là cách chắc chắn để sáu tháng sau không ai dám sửa `Badge` nữa.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn tự kiểm tra ranh giới `server/` có bị vi phạm không, chạy trong thư mục `lostlink-school/`: `npx tsc --noEmit`. Nếu một Client Component lỡ import từ `@/server/db`, TypeScript và gói `server-only` sẽ làm build thất bại với thông báo nhắc tới `server-only`. Đây là kiểu ranh giới tốt nhất — kiểu mà máy giữ hộ bạn, không phải kiểu ghi trong tài liệu rồi hy vọng mọi người nhớ.

---

## 12.8 Ba trust boundary

**Trust boundary** — ranh giới tin cậy — là chỗ dữ liệu đi từ một vùng bạn kiểm soát sang một vùng bạn không kiểm soát, hoặc ngược lại. Mọi lỗ hổng bảo mật nghiêm trọng đều nằm ở một trong những ranh giới này, và lý do luôn giống nhau: có người quên rằng mình đang đứng ở ranh giới.

LostLink có ba.

```mermaid
flowchart LR
    subgraph OUT["Không kiểm soát"]
        USER["Người dùng<br/>+ DevTools + curl"]
        GOOGLE["Google OAuth"]
        BLOB["Vercel Blob"]
        TG["Telegram · SMTP"]
    end

    subgraph MINE["Ta kiểm soát"]
        SERVER["Server Node.js"]
        PG[("PostgreSQL")]
    end

    USER ==>|"① mọi dữ liệu là thù địch<br/>validate + authz + rate limit"| SERVER
    GOOGLE ==>|"② profile chỉ nói danh tính<br/>role đọc lại từ DB"| SERVER
    SERVER ==>|"③ chỉ gửi thứ được phép thấy<br/>che ở server, không che bằng CSS"| USER
    SERVER --> PG
    SERVER --> BLOB
    SERVER --> TG

    style OUT fill:#3b1d2e,stroke:#e5709b
    style MINE fill:#12243d,stroke:#4d8fd6
```

*Ranh giới ② hay bị bỏ sót nhất, vì Google là bên đáng tin — nhưng thứ Google nói được chỉ là "email này là của người đang đăng nhập", không phải "người này là giám thị".*

### Ranh giới thứ nhất: từ trình duyệt vào server

Đây là ranh giới bạn nghĩ tới đầu tiên, và cũng là ranh giới có nhiều cách vi phạm nhất. Nguyên tắc: **mọi thứ đi qua đây đều là dữ liệu thù địch cho tới khi được chứng minh ngược lại.** Không chỉ nội dung form — cả `userId`, cả `role`, cả id của tin đang sửa, cả tên file ảnh, cả header.

Ba lớp bảo vệ ở ranh giới này, và chúng phải chạy theo đúng thứ tự. Xác thực và phân quyền trước: `getCurrentUser()` đọc session, `requireUser()` và `requireRole()` chặn ngay nếu không đủ. Chú ý là session **không** đến từ tham số — comment đầu `src/server/session.ts` giải thích rất gọn: *"Mọi Server Action đều bắt đầu bằng một trong các hàm ở đây, chứ không nhận `userId` qua tham số. Nếu nhận qua tham số thì bất kỳ ai cũng gửi được `userId` của người khác."* Rồi tới hạn mức, rồi tới validate bằng Zod.

Thứ tự này không tuỳ tiện. Validate là bước tốn nhiều tính toán nhất, nên đặt sau hai bước rẻ hơn — người bị chặn vì chưa đăng nhập không đáng để server tốn công parse form của họ.

### Ranh giới thứ hai: từ nhà cung cấp bên ngoài vào server

Khi Đức đăng nhập bằng Google, Google trả về một profile gồm email, tên và ảnh đại diện. Đây là dữ liệu đáng tin ở một khía cạnh rất hẹp: nó chứng minh người đang ngồi trước máy sở hữu email đó. Nó **không** nói gì về việc người đó là học sinh hay giám thị.

Vì vậy trong `src/server/auth.ts`, sau khi Google xác nhận danh tính, hệ thống quay lại đọc database để lấy role thật:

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
        // … (rút gọn, xem file đầy đủ)
```

Nguyên tắc chung: **danh tính có thể nhập từ bên ngoài, quyền thì không bao giờ**.

Ranh giới này còn một hướng nữa, hướng đi ra. Khi LostLink gửi email hay gọi API Telegram, nó đang đưa dữ liệu ra khỏi vùng kiểm soát. Vì vậy nội dung thông báo cố ý không chứa mã bàn giao ở dạng có thể dùng lại được cho việc khác, và không chứa số điện thoại của bên thứ ba. Danh sách domain được phép gọi cũng được khai ra tường minh trong Content-Security-Policy ở `src/proxy.ts`: `connect-src 'self' https://api.telegram.org`. Một domain, viết ra bằng tay.

### Ranh giới thứ ba: từ server ra trình duyệt

Ranh giới này ít được nhắc nhất và là chỗ rò rỉ dữ liệu hay xảy ra nhất, vì nó không có cảm giác nguy hiểm. Bạn chỉ đang hiển thị dữ liệu thôi mà.

Vấn đề là "hiển thị" và "gửi xuống" là hai việc khác nhau. Nếu bạn gửi cả object `item` xuống một Client Component rồi để component đó quyết định che số điện thoại, thì chuỗi số đầy đủ đã nằm trong dữ liệu trình duyệt nhận được. Che bằng CSS hay bằng một câu `if` trong JSX đều không thay đổi sự thật ấy.

Cách làm đúng, và là cách LostLink làm: quyết định ở server, và chỉ đặt vào response thứ người xem được phép thấy. Hàm `maskPhone` trong `src/lib/format.ts` biến `0912345678` thành `0912***678`, và nó được gọi trong Server Component, trước khi HTML rời khỏi máy chủ.

Cùng ranh giới này còn hai chỗ nữa. `itemCardSelect` và `itemDetailSelect` trong `src/server/services/items.ts` liệt kê tường minh từng field được lấy ra — không có `include` trần lấy tất cả, nên một field mới thêm vào schema sẽ không tự động lọt ra ngoài. Và trong `src/app/admin/layout.tsx`, khu quản trị khai `robots: { index: false, follow: false }` để nội dung quản trị không bị máy tìm kiếm lập chỉ mục.

> **ĐÁNH ĐỔI.** Liệt kê tường minh từng field có cái giá thật: mỗi lần thêm một field cần hiển thị, bạn phải sửa ở hai chỗ — schema và `select`. Cách nhanh hơn là dùng `include` để lấy hết rồi lọc ở tầng trên. Cái giá của cách nhanh ấy là một ngày nào đó ai đó thêm field `passwordHash` vào một `select` gián tiếp, và nó đi ra tới trình duyệt. Quy tắc chọn: ở những nơi dữ liệu **đi ra ngoài ranh giới tin cậy**, luôn dùng danh sách trắng, chấp nhận phải sửa hai chỗ.

---

## 12.9 Hai quyết định kiến trúc nhỏ nhưng để lại dấu khắp nơi

**Một PrismaClient duy nhất.** Nghe như chi tiết vụn vặt, nhưng nó là kiến trúc, vì làm sai thì hệ thống chết ở chế độ dev sau vài chục lần lưu file:

```ts
// src/server/db.ts
/**
 * Vì sao phải cache vào `globalThis`: ở chế độ dev, Next.js nạp lại module mỗi
 * lần bạn sửa file. Nếu tạo `new PrismaClient()` ở top level thì sau vài chục
 * lần lưu file sẽ có vài chục connection pool cùng mở, và Postgres từ chối
 * connection mới với lỗi "too many clients already".
 */
```

Cùng một mẫu ấy lặp lại ở hai chỗ khác trong hệ thống — bộ đếm hạn mức trong `src/lib/rate-limit.ts` và bus thông báo trong `src/server/notifications/bus.ts` đều cache vào `globalThis` theo đúng cách. Ba chỗ, một mẫu, và mẫu ấy nói lên một sự thật về môi trường: **ở chế độ dev, module bị nạp lại nhiều lần, nên bất cứ thứ gì cần sống lâu hơn một lần nạp module đều phải neo vào `globalThis`**.

**Header bảo mật chia làm hai chỗ.** Những header giống nhau ở mọi request nằm trong `next.config.ts`:

```ts
// next.config.ts
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(self), interest-cohort=()',
          },
        ],
      },
    ]
  },
```

Còn Content-Security-Policy, vì nó phụ thuộc vào môi trường chạy, nằm trong `src/proxy.ts`. Dòng `camera=(self)` ở trên là một quyết định nghiệp vụ trá hình: trang quét mã QR cần camera, nên camera được cho phép — nhưng chỉ cho chính trang này, không cho iframe nào khác. Micro thì đóng hẳn, vì không có tính năng nào cần tới.

---

## 12.10 Tự kiểm tra

1. Ba tầng của LostLink là gì? Điều gì thật sự phân biệt chúng — vị trí thư mục hay chỗ chúng chạy?
2. Vì sao "mọi thứ đi qua HTTP đều có thể bị giả mạo" lại là câu quan trọng nhất trong mục 12.1?
3. Kể lại mười bước của một lần đăng tin, không nhìn sách. Bước nào ghi database đầu tiên?
4. Trong `createItemAction`, vì sao ảnh phải được xử lý trước khi `formDataToObject` chạy?
5. Vì sao ghép nối chạy đồng bộ ngay trong action thay vì đẩy sang job nền? Khi nào quyết định này phải lật lại?
6. Quy tắc một câu để quyết định `'use client'` là gì? Nêu ba thứ chỉ tồn tại trong trình duyệt.
7. Nếu trang chi tiết tin là Client Component thì lỗ hổng nào xuất hiện? Giải thích bằng DevTools.
8. Vì sao đặt `'use client'` trên một `layout.tsx` lại là lỗi nặng hơn đặt nó trên một component nhỏ?
9. Nêu ba lý do LostLink dùng Server Action cho các thao tác ghi, và ba cái giá phải trả.
10. Bốn Route Handler của LostLink là gì? Với mỗi cái, nêu điều Server Action **không làm được**.
11. `s-maxage=15, stale-while-revalidate=60` nghĩa là gì? Người thứ hai mươi cuộn tới cuối trang trong cùng một phút tạo ra mấy truy vấn?
12. Vì sao `/api/export` dùng `no-store` còn `/api/qr/[code]` dùng `max-age=31536000, immutable`?
13. Bài toán thông báo của LostLink có hình dạng gì, và vì sao hình dạng ấy dẫn tới SSE?
14. Nêu ba cái giá của SSE. Cái giá nào được bù bằng vòng poll ở client?
15. `lib/` và `server/` khác nhau ở tiêu chí nào? Tiêu chí ấy ảnh hưởng tới việc test ra sao?
16. `actions/` và `services/` chia việc thế nào? Viết một test cho quy tắc "yêu cầu đã bàn giao không duyệt lại được" thì test tầng nào?
17. Ba trust boundary của LostLink là gì? Ranh giới nào hay bị bỏ sót nhất và vì sao?
18. Vì sao role không được đọc từ profile Google trả về?
19. Vì sao `itemCardSelect` liệt kê từng field thay vì dùng `include`? Cái giá là gì?
20. Vì sao ba chỗ trong hệ thống đều cache vào `globalThis`? Chúng có điểm chung gì?

---

## 12.11 Prompt cho chương này

### Prompt 1 — Quyết định Server Component hay Client Component cho một danh sách màn hình

```text
# ROLE
Bạn là kỹ sư frontend thành thạo Next.js App Router 16 và React 19, quen tối
giản lượng JavaScript gửi xuống trình duyệt.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7.10.
Quy ước dự án đã chốt:
- Mặc định mọi component là Server Component. Chỉ đánh dấu 'use client' khi
  component cần state, cần effect, hoặc cần trình xử lý sự kiện của trình duyệt.
- Mọi truy cập database đi qua `@/server/db`, và module đó có gắn `server-only`
  nên import nó từ Client Component sẽ làm build thất bại.
- Dữ liệu người dùng không được phép thấy thì không được gửi xuống trình duyệt,
  kể cả khi giao diện có che nó đi.
- Người dùng chủ yếu dùng điện thoại với mạng chậm.

Danh sách component cần quyết định:
1. Trang chi tiết một tin (đọc DB, quyết định ai xem được số điện thoại)
2. Thẻ hiển thị một tin trong danh sách (chỉ hiển thị, có link)
3. Lưới danh sách tin có cuộn vô hạn
4. Hàng chip lọc theo loại đồ và màu, đổi là cập nhật URL
5. Chuông thông báo nối SSE và hiện số chưa đọc
6. Form báo nhặt được đồ, nhiều bước, có upload ảnh
7. Layout của khu quản trị (kiểm quyền rồi mới render)
8. Bản đồ trường bằng SVG, hover hiện tooltip, bấm lọc theo vị trí
9. Bảng xếp hạng điểm việc tốt
10. Nút chuyển dark mode

# GOAL
Với mỗi component, quyết định Server hay Client, và nêu lý do. Kết quả cuối
cùng là một bảng bốn cột: số thứ tự, tên component, quyết định, lý do.

# CONSTRAINTS
- Đúng 10 dòng, giữ nguyên thứ tự đã cho
- Cột "quyết định" chỉ được chứa một trong ba giá trị: Server, Client,
  hoặc "Server + Client con"
- Cột "lý do" tối đa 2 câu
- Không đề xuất thêm thư viện nào
- Không đề xuất chuyển sang Pages Router

# RULES
1. Nếu một component phần lớn là hiển thị nhưng có một mẩu cần tương tác, chọn
   "Server + Client con" và nói rõ mẩu nào tách ra.
2. Với component chạm dữ liệu nhạy cảm, lý do phải nói rõ dữ liệu nào sẽ lọt ra
   trình duyệt nếu chọn sai.
3. Không được lấy lý do "để render nhanh hơn" một cách chung chung; phải nói cụ
   thể cái gì không phải tải xuống hoặc cái gì không phải gửi đi.
4. Với mọi component chọn Client, nêu đúng một API của trình duyệt mà nó cần.
5. Nếu một dòng có thể chọn cả hai cách tuỳ ngữ cảnh, chọn phương án tải ít
   JavaScript hơn và nói rõ đánh đổi trong lý do.

# OUTPUT
Trả về đúng một bảng Markdown bốn cột, 10 dòng. Không kèm lời dẫn, không kèm
kết luận sau bảng.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đúng 10 dòng, đúng thứ tự đã cho
- [ ] Mọi dòng chọn Client đều nêu được một API trình duyệt cụ thể
- [ ] Dòng 1 và dòng 7 nói rõ dữ liệu nào bị lộ nếu chọn sai
- [ ] Không có lý do nào chỉ nói chung chung "nhanh hơn"
- [ ] Không đề xuất thư viện mới
```

**Vì sao prompt này viết như vậy.** Ba dòng quy ước trong CONTEXT là ba dòng cứu bạn khỏi ba câu trả lời sai khác nhau. Dòng về `server-only` chặn kiểu trả lời "component này là Client và gọi API để lấy dữ liệu", vì mô hình rất hay tự thêm một tầng API không tồn tại. Dòng về dữ liệu không được gửi xuống là dòng biến câu hỏi từ "cái nào tiện hơn" thành "cái nào an toàn", và nó là lý do RULES số 2 bắt phải nói tên dữ liệu bị lộ — nói tên thì kiểm được, nói "có thể lộ dữ liệu nhạy cảm" thì không. Việc cho phép giá trị thứ ba "Server + Client con" quan trọng hơn vẻ ngoài của nó: ép chọn nhị phân sẽ đẩy mô hình vào thế phải chọn Client cho cả một trang chỉ vì trang đó có một cái nút, và đó chính là lỗi mà mục 12.3 mô tả. RULES số 3 cấm lý do chung chung vì "để render nhanh hơn" là câu đúng với mọi dòng và vì thế không giúp bạn học được gì.

### Prompt 2 — Chọn giữa Server Action và Route Handler

```text
# ROLE
Bạn là kỹ sư backend làm Next.js App Router, quen chọn đúng loại endpoint theo
đặc tính của từng thao tác chứ không theo thói quen.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, TypeScript 5.9 strict.
Quy ước đã chốt trong dự án:
- Mặc định dùng Server Action cho mọi thao tác ghi dữ liệu khởi phát từ giao
  diện của chính ứng dụng này.
- Server Action luôn là POST, không cache được, và chỉ gọi được từ chính ứng
  dụng này.
- Route Handler dùng khi cần một trong các thứ sau: phương thức GET có cache,
  giữ một kết nối mở, trả về file hoặc ảnh, hoặc nhận request từ bên ngoài.
- Mọi Server Action trả về cùng một hình dạng: { ok, message, errors, data,
  nonce }. Route Handler trả JSON kèm mã HTTP đúng nghĩa.
- Dự án cố ý không thêm dependency nếu nền tảng đã làm được.

Mười hai thao tác cần xếp loại:
1. Đăng một tin báo nhặt được đồ, có ảnh
2. Tải trang tiếp theo của danh sách tin khi người dùng cuộn
3. Giám thị duyệt một yêu cầu nhận đồ
4. Đẩy thông báo mới xuống trình duyệt ngay khi có
5. Xuất toàn bộ tin ra file CSV cho thầy cô
6. Trả về ảnh QR dạng SVG cho một mã
7. Nhận callback từ Google sau khi người dùng đăng nhập
8. Đánh dấu tất cả thông báo là đã đọc
9. Đổi role của một tài khoản
10. Lấy danh sách gợi ý ghép nối để xem trước, gọi từ bước cuối của form
11. Nhận webhook từ bot Telegram khi người dùng nhắn /start
12. Tăng bộ đếm số lần một mã QR được quét

# GOAL
Xếp mỗi thao tác vào Server Action hoặc Route Handler, nêu lý do và nêu chính
sách cache. Kết quả là bảng bốn cột: số, thao tác, loại, lý do + cache.

# CONSTRAINTS
- Đúng 12 dòng, giữ nguyên thứ tự
- Cột "loại" chỉ được chứa "Server Action" hoặc "Route Handler"
- Với mọi Route Handler, phải ghi rõ giá trị header cache-control đề xuất
- Với mọi Server Action, ghi "không cache (POST)" ở phần cache
- Không đề xuất tRPC, GraphQL, hay thư viện gọi API nào

# RULES
1. Lý do phải nêu đúng đặc tính quyết định, chọn từ đúng bốn đặc tính đã liệt
   kê ở CONTEXT; không viết lý do chung chung.
2. Nếu một thao tác không phải một endpoint riêng mà là hệ quả bên trong một
   thao tác khác, ghi rõ nó nằm bên trong thao tác nào và không tạo endpoint.
3. Với endpoint trả dữ liệu riêng tư, cache-control bắt buộc phải là no-store,
   và lý do phải nói rõ đây là quyết định bảo mật.
4. Với endpoint trả nội dung không bao giờ đổi, đề xuất cache dài kèm immutable.
5. Nếu hai thao tác trong danh sách thật ra dùng chung một endpoint, ghi rõ ở
   cả hai dòng.

# OUTPUT
Trả về đúng một bảng Markdown bốn cột, 12 dòng. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đúng 12 dòng, đúng thứ tự
- [ ] Mọi dòng Route Handler đều có giá trị cache-control cụ thể
- [ ] Dòng 5 dùng no-store và nói rõ lý do bảo mật
- [ ] Dòng 6 dùng cache dài kèm immutable
- [ ] Có ít nhất một dòng được nhận ra là không cần endpoint riêng
- [ ] Không nhắc tới tRPC, GraphQL, hay thư viện gọi API
```

**Vì sao prompt này viết như vậy.** Bốn đặc tính quyết định được liệt kê thẳng trong CONTEXT, và RULES số 1 bắt phải chọn lý do **từ đúng bốn đặc tính đó**. Không có ràng buộc ấy, mô hình sẽ viết những câu nghe hợp lý mà không kiểm được — "vì đây là thao tác đọc nên dùng Route Handler" đúng một nửa và bỏ mất phần thật sự quyết định là chuyện cache. RULES số 2 gài một cái bẫy có chủ ý: mục 12 trong danh sách — tăng bộ đếm quét QR — không phải endpoint nào cả, nó xảy ra bên trong `resolveQrCode` khi trang QR được render; gạch kiểm "có ít nhất một dòng không cần endpoint riêng" là cách kiểm xem mô hình có nhận ra bẫy không. RULES số 3 gắn cache với bảo mật thay vì với hiệu năng, vì đó là bài học chính của mục 12.5 và cũng là chỗ người mới hay sai nhất: đặt `public, max-age` lên một endpoint trả dữ liệu riêng tư thì CDN sẽ phục vụ dữ liệu của người này cho người khác.

### Prompt 3 — Rà soát trust boundary của một file

```text
# ROLE
Bạn là security reviewer chuyên soát code Next.js, tập trung vào ranh giới
giữa dữ liệu do người dùng kiểm soát và dữ liệu do server kiểm soát.

# CONTEXT
Dự án LostLink School — hệ thống trong trường học, người dùng là học sinh
12–18 tuổi, dữ liệu có số điện thoại và tên lớp của trẻ vị thành niên.
Kiến trúc đã chốt:
- Ba trust boundary: (1) trình duyệt → server, (2) nhà cung cấp bên ngoài →
  server, (3) server → trình duyệt.
- Session đọc bằng `getCurrentUser()` / `requireUser()` / `requireRole()` ở
  `@/server/session`. Server Action không bao giờ nhận userId qua tham số.
- Validate bằng Zod ở `@/lib/validation`, chạy tại biên nhận dữ liệu.
- Thang quyền: STUDENT < TEACHER < SUPERVISOR < ADMIN.
- Số điện thoại chỉ hiện đầy đủ cho người đăng tin, cho SUPERVISOR trở lên, và
  cho người đã được xác nhận ghép nối. Việc che phải làm ở server.
File cần soát được dán nguyên văn ở cuối prompt.

# GOAL
Liệt kê mọi chỗ trong file này mà dữ liệu đi qua một trust boundary, và với mỗi
chỗ, chỉ ra biện pháp bảo vệ đang có hoặc đang thiếu. Kết quả cuối cùng là một
bảng, cộng một danh sách sửa xếp theo mức nghiêm trọng.

# CONSTRAINTS
- Không viết lại toàn bộ file; chỉ trích tối đa 3 dòng cho mỗi phát hiện
- Không đề xuất thêm thư viện bảo mật nào
- Không đề xuất đổi kiến trúc; chỉ sửa trong phạm vi file
- Mỗi phát hiện phải trỏ tới số dòng cụ thể

# RULES
1. Bảng có bốn cột: dòng, ranh giới (1/2/3), rủi ro cụ thể, biện pháp.
2. Rủi ro phải mô tả kẻ tấn công làm gì và thu được gì, không viết chung chung
   "có thể bị tấn công".
3. Kẻ tấn công mặc định là một học sinh khác trong trường có tài khoản hợp lệ
   và biết mở DevTools — không phải một hacker chuyên nghiệp.
4. Xếp mức nghiêm trọng theo dữ liệu bị lộ hoặc bị sửa, không theo độ khó khai
   thác.
5. Nếu một biện pháp đã có và đúng, vẫn liệt kê nó ra và ghi "đã có", để bảng
   phản ánh đủ bức tranh.

# OUTPUT
Trả về một bảng bốn cột, rồi tới danh sách sửa đánh số từ nghiêm trọng nhất.
Không kèm lời dẫn, không kèm đoạn tóm tắt.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi phát hiện có số dòng cụ thể
- [ ] Mỗi rủi ro mô tả được hành động của kẻ tấn công và thứ họ thu được
- [ ] Có liệt kê cả những biện pháp đã có và đúng
- [ ] Không đề xuất thư viện mới, không đề xuất đổi kiến trúc
- [ ] Mức nghiêm trọng xếp theo hậu quả, không theo độ khó
```

**Vì sao prompt này viết như vậy.** RULES số 3 là dòng thay đổi toàn bộ chất lượng kết quả, và nó đến thẳng từ threat model ở Chương 16: nếu không nói rõ kẻ tấn công là ai, mô hình sẽ viết một báo cáo về SQL injection và về tấn công từ chối dịch vụ phân tán — những thứ đúng về lý thuyết mà không mô tả rủi ro thật của một hệ thống trong trường học. Đặt kẻ tấn công là "một học sinh có tài khoản hợp lệ và biết mở DevTools" kéo mọi phát hiện về đúng vùng đáng lo: IDOR, dữ liệu thừa gửi xuống client, và thiếu kiểm quyền ở một nhánh. RULES số 5 — liệt kê cả biện pháp đã đúng — nghe như làm dài báo cáo, nhưng nó phục vụ một mục đích thật: một bảng chỉ có lỗi không cho bạn biết chỗ nào đã được che, nên lần soát sau bạn lại phải đọc lại từ đầu. Còn ràng buộc "chỉ trích tối đa 3 dòng cho mỗi phát hiện" chặn kiểu trả lời chép lại nguyên file rồi rắc nhận xét vào giữa, một kiểu trả lời dài mà rất khó dùng.

---

## 12.12 Nếu bị kẹt

**`You're importing a component that needs "server-only"`.** Một Client Component đang import gián tiếp một module chỉ chạy được ở server, thường là qua `@/server/db` hoặc `@/server/session`. Lần theo chuỗi import từ file có `'use client'` xuống. Cách sửa gần như luôn là: đọc dữ liệu ở Server Component cha rồi truyền xuống qua props, không phải gỡ `server-only` ra.

**`useState is not defined` hoặc `You're importing a component that needs useState`.** Ngược lại của lỗi trên: một Server Component đang dùng hook. Thêm `'use client'` vào đúng file nhỏ nhất cần nó, đừng thêm vào layout.

**Server Action chạy nhưng giao diện không cập nhật.** Thiếu `revalidatePath` cho đường dẫn đang xem. Nhìn lại các action trong `src/server/actions/` và đếm xem một thao tác ảnh hưởng tới mấy trang — `handOverAction` gọi tới năm lần `revalidatePath` vì bàn giao một món đồ làm đổi nội dung của năm trang khác nhau.

**SSE nối được nhưng không nhận được thông báo nào.** Kiểm ba thứ theo thứ tự: người dùng đã đăng nhập chưa (handler trả 401 nếu chưa), thông báo có được tạo cho đúng `userId` không, và ứng dụng có đang chạy nhiều instance không. Ở chế độ dev một instance thì SSE phải hoạt động; nếu không, mở tab Network trong DevTools, lọc theo `stream`, và xem có thấy các dòng `: ping` đi xuống mỗi hai mươi lăm giây không.

**Kết nối SSE tự đóng sau vài chục giây.** Proxy đang gom buffer. Kiểm tra header `x-accel-buffering: no` có được gửi không, và kiểm tra heartbeat có chạy không — không có dữ liệu nào đi qua trong một khoảng dài là lý do phổ biến nhất khiến một kết nối rảnh rỗi bị cắt.

**Không biết đặt một hàm mới vào `lib/`, `services/` hay `actions/`.** Hỏi ba câu theo thứ tự. Hàm này có chạm database, session, hay mạng không? Không thì vào `lib/`. Có, nhưng nó nhận dữ liệu đã sạch và không đọc session? Vào `services/`. Nó là chỗ dữ liệu từ form đi vào? Vào `actions/`.

**Trang chậm mà không biết chậm ở tầng nào.** Mở DevTools, tab Network, xem thời gian của document request đầu tiên. Nếu con số đó lớn, chậm ở server — bật log truy vấn trong `src/server/db.ts` và đếm số câu SQL. Nếu con số đó nhỏ mà trang vẫn lâu hiện, chậm ở client — xem tab Network có bao nhiêu file JavaScript được tải và tổng dung lượng bao nhiêu, rồi tìm xem component nào đang bị đánh dấu `'use client'` mà không cần.

**Muốn đọc thêm.** Tài liệu Next.js ở `nextjs.org/docs` là nguồn chuẩn, nhưng khi tìm trên mạng hãy thêm chữ `app router` vào truy vấn — phần lớn bài viết về Next.js vẫn nói về Pages Router, nơi không có Server Component, không có Server Action, và cách chia tầng khác hẳn. Riêng với `proxy.ts`, biết rằng đây là tên mới của quy ước `middleware.ts` từ Next.js 16; mọi bài viết bạn tìm được sẽ dùng tên cũ.

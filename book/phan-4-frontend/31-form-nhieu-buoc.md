# Chương 31 — Form năm bước mà vẫn là một thẻ `<form>`

> **Sau chương này bạn làm được gì**
> - Chia một form dài thành nhiều bước mà không mất dữ liệu, không mất autofill, và không cần một dòng code đồng bộ state nào giữa các bước
> - Giải thích được vì sao ẩn bước bằng CSS khác hẳn với gỡ bước khỏi DOM, và chỉ ra đúng ba thứ bị hỏng nếu chọn cách kia
> - Nối một Server Action với giao diện bằng `useActionState`, rồi phản ứng với kết quả bằng hook `useActionResult` thay vì chép cùng một `useEffect` ở chín chỗ
> - Đưa người dùng về đúng bước đang có lỗi khi server trả lỗi, bằng một bảng ánh xạ field sang bước
> - Phân biệt được kiểm tra ở client (để báo lỗi đẹp) với validate ở server (để bảo mật), và nói được cái nào bỏ được cái nào không
> - Đính file vào form bằng `DataTransfer`, và giải thích được vì sao trình duyệt cấm gán thẳng `input.files`
> - Hiện xem trước ảnh bằng `URL.createObjectURL` mà không rò rỉ bộ nhớ
> - Bọc radio thật trong một thẻ đẹp mà vẫn dùng được bằng bàn phím, nhờ `sr-only` và `focus-within`
>
> **Bạn cần có trước:** Chương 8 (React, đặc biệt là `useState` và `useEffect`), Chương 21 (Server Actions và Zod), Chương 26 (bộ component nền), Chương 27 (motion primitives). Dự án chạy `npm run dev` được và database đã có seed.   **Thời gian ước lượng:** 230 phút

Bản nháp đầu tiên của trang báo mất đồ là một form duy nhất với mười bốn ô, xếp dọc từ trên xuống. Trên màn hình laptop nó trông gọn gàng. Trên điện thoại — thiết bị mà gần như toàn bộ học sinh dùng để mở LostLink — nó dài **bốn màn hình**.

Đức nhờ năm bạn trong lớp thử. Cả năm mở trang, gõ tên món đồ, gõ mô tả, chọn loại đồ, chọn màu. Rồi tới ô thứ sáu — "Giá trị ước tính" — và bốn trong năm bạn dừng lại. Một bạn hỏi "cái này bắt buộc hả?", một bạn kéo xuống xem còn bao nhiêu ô nữa rồi thoát ra, hai bạn còn lại vừa gõ vừa hỏi liệu có cần điền hết không.

Không ai trong số đó gặp lỗi kỹ thuật. Form chạy đúng. Validate đúng. Vấn đề nằm ở chỗ khác: **người dùng không biết mình còn phải làm bao nhiêu nữa, và không biết mình đang ở đâu**. Một thanh cuộn dài bốn màn hình là một lời hứa mơ hồ, và người ta bỏ dở những lời hứa mơ hồ.

Chương này dựng lại form ấy thành năm bước, mỗi bước hỏi đúng một câu hỏi. Nhưng phần thú vị không nằm ở chuyện chia bước — chuyện đó ai cũng nghĩ ra. Phần thú vị nằm ở cách chia: **năm bước, nhưng vẫn chỉ một thẻ `<form>` duy nhất**, và các bước không hiện được ẩn bằng CSS chứ không bị gỡ khỏi DOM. Lựa chọn đó kéo theo một chuỗi hệ quả — về autofill, về `FormData`, về cách test, về cách nhảy về bước có lỗi — và đó là nội dung chính của chương.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới sự khác nhau giữa một tờ khai bốn trang đưa cho bạn cùng lúc, và cùng tờ khai ấy nhưng người ta đưa từng trang một. Nội dung y hệt, số câu hỏi y hệt. Nhưng với tờ khai đưa cùng lúc, việc đầu tiên bạn làm là lật hết bốn trang để xem còn dài bao nhiêu, và cảm giác nặng nề bắt đầu từ đó. Với cách đưa từng trang, bạn chỉ nhìn thấy bốn câu hỏi trước mặt, làm xong thì lật sang. Chuyện quan trọng là: người ta vẫn giữ nguyên cả bốn trang trong tay chứ không xé bỏ những trang chưa tới. Đến cuối, họ nộp cả tập. Cả chương này nói về cách giữ nguyên cả tập trong khi chỉ cho người điền nhìn thấy một trang.

---

## 31.1 Năm bước, năm câu hỏi

Quyết định đầu tiên không phải là kỹ thuật mà là nội dung: chia mười bốn ô thành mấy nhóm, và nhóm theo tiêu chí gì.

Tiêu chí sai thường gặp là nhóm theo kiểu dữ liệu — ô chữ với ô chữ, ô chọn với ô chọn. Tiêu chí đúng là nhóm theo **câu hỏi trong đầu người dùng**. Mỗi màn hình nên trả lời đúng một câu hỏi, và câu hỏi ấy phải nói được thành một câu tiếng Việt ngắn.

```tsx
// src/components/forms/report-form.tsx
type Step = { id: string; title: string; hint: string }

const STEPS: Step[] = [
  { id: 'what', title: 'Món đồ gì', hint: 'Loại đồ và một câu mô tả' },
  { id: 'looks', title: 'Trông thế nào', hint: 'Màu, hãng, dấu hiệu riêng, ảnh' },
  { id: 'where', title: 'Ở đâu, lúc nào', hint: 'Vị trí và thời điểm' },
  { id: 'who', title: 'Liên hệ với ai', hint: 'Để người kia tìm được bạn' },
  { id: 'review', title: 'Kiểm lại', hint: 'Đọc một lượt rồi gửi' },
]
```

Lý do được ghi thẳng vào chú thích đầu file, và đây là loại chú thích đáng viết — nó lưu lại một quyết định mà sáu tháng sau không ai nhớ nữa:

```tsx
// src/components/forms/report-form.tsx — chú thích đầu file
/**
 * src/components/forms/report-form.tsx — form báo mất và báo nhặt được.
 *
 * Một component phục vụ cả hai luồng, khác nhau ở prop `kind`. Hai form này
 * giống nhau tới 80%; tách thành hai file sẽ dẫn tới chuyện sửa một bên quên
 * bên kia — lỗi đã xảy ra ở bản nháp đầu tiên.
 *
 * ── Vì sao chia thành nhiều bước ──
 * Bản đầu tiên là một form dài 14 ô. Đặt cạnh nhau trên điện thoại, nó dài
 * bốn màn hình và người dùng bỏ dở ở ô thứ sáu. Chia thành năm bước, mỗi bước
 * ba tới bốn ô, thì mỗi màn hình chỉ hỏi một câu hỏi: "cái gì", "trông ra sao",
 * "ở đâu, lúc nào", "liên hệ thế nào", "kiểm lại đã đúng chưa".
 *
 * ── Vì sao vẫn là MỘT thẻ <form> ──
 * Mọi bước nằm trong cùng một `<form>`; các bước không hiện được ẩn bằng CSS
 * chứ không bị gỡ khỏi DOM. Nhờ vậy khi bấm Gửi, FormData chứa đủ mọi field,
 * và trình duyệt vẫn tự điền (autofill) được như một form thường.
 */
```

Đoạn đầu nói một chuyện khác cũng đáng học: **một component phục vụ cả hai luồng**, phân biệt bằng prop `kind`. Trang báo mất và trang báo nhặt được giống nhau tới 80%; tách thành hai file thì mỗi lần sửa nhãn hay thêm ô, bạn phải nhớ sửa hai chỗ. Chú thích ghi rằng lỗi đó **đã xảy ra ở bản nháp đầu tiên** — không phải một lo xa mà một chuyện có thật.

Bước thứ năm không hỏi gì cả. Nó chỉ đọc lại. Đó là một bước đáng giữ dù nó không thu thập dữ liệu: nó cho người dùng cảm giác kiểm soát trước hành động không hoàn tác được, và nó cho họ một chỗ sửa mà không phải quay lui từng bước.

Thanh tiến trình ở đầu form nói bạn đang ở đâu:

```tsx
// src/components/forms/report-form.tsx — trích StepBar
      <p className="mt-4 text-sm text-[var(--fg-muted)]">
        Bước {current + 1} / {STEPS.length} — {STEPS[current]!.hint}
      </p>
```

Dòng chữ `Bước 3 / 5` nhỏ và tầm thường, nhưng nó trả lời đúng câu hỏi đã làm bốn trong năm bạn bỏ dở form cũ. Nó cũng là thứ mà bộ test e2e bám vào để biết mình đang ở bước nào — bạn sẽ thấy ở mục 31.12.

---

## 31.2 Vì sao vẫn là **một** thẻ `<form>`

Đây là quyết định kỹ thuật trung tâm của chương.

Cách làm mà phần lớn hướng dẫn trên mạng chỉ: mỗi bước là một component riêng, và chỉ component của bước hiện tại được render. Code trông thế này:

```tsx
// KHÔNG dùng — cách phổ biến trên mạng, để đối chiếu
{step === 0 && <StepWhat />}
{step === 1 && <StepLooks />}
{step === 2 && <StepWhere />}
```

Cách này ngắn hơn, và nó hỏng ở ba chỗ.

**Chỗ thứ nhất: `FormData` mất dữ liệu.** Khi người dùng bấm Gửi ở bước 5, bốn bước đầu đã bị gỡ khỏi DOM. Trình duyệt dựng `FormData` từ những `<input>` **đang có mặt trong DOM**, nên mọi thứ người dùng gõ ở bước 1 tới 4 không có trong đó. Muốn chữa, bạn phải giữ mọi giá trị trong `useState` rồi khi gửi thì dựng `FormData` bằng tay — tức là viết lại bằng JavaScript một việc mà trình duyệt vốn làm sẵn, và viết lại thì có chỗ để sai.

**Chỗ thứ hai: autofill chết.** Trình duyệt và trình quản lý mật khẩu điền tự động bằng cách quét toàn bộ form một lần, đọc thuộc tính `autoComplete` của từng ô. Nếu ô `contactName` và `contactPhone` chỉ tồn tại khi người dùng đã đi tới bước 4, trình duyệt không bao giờ thấy chúng lúc quét, và người dùng phải gõ tay tên và số điện thoại của chính mình.

**Chỗ thứ ba: state bị đặt sai chỗ.** Khi một component bị unmount, `useState` bên trong nó biến mất. Vậy state phải nâng lên component cha, và bạn kết thúc bằng mười bốn `useState` ở component cha cộng mười bốn cặp `value`/`onChange` truyền xuống — chỉ để phục vụ việc unmount mà chính bạn đã tạo ra.

Cách của LostLink: mọi bước đều được render, bước không hiện thì thêm class `hidden` của Tailwind, tức `display: none`.

```tsx
// src/components/forms/report-form.tsx — trích thân form
        <form ref={formRef} action={formAction} className="mt-8">
          <input type="hidden" name="kind" value={kind} />
          {images.map((image, index) => (
            <HiddenFile key={index} name="images" file={image.file} />
          ))}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={STEPS[step]!.id}
              initial={{ opacity: 0, x: 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -26 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Mọi bước đều được render; bước không hiện bị ẩn bằng CSS để
                  FormData vẫn chứa đủ field khi gửi. */}
              <div className={step === 0 ? '' : 'hidden'}>
                <StepWhat
                  kind={kind}
                  title={title}
                  setTitle={setTitle}
                  description={description}
                  setDescription={setDescription}
                  category={category}
                  setCategory={setCategory}
                  suggested={suggestedCategory}
                  errors={state.errors}
                />
              </div>

              <div className={step === 1 ? '' : 'hidden'}>
                <StepLooks
                  colorTag={colorTag}
                  setColorTag={setColorTag}
                  images={images}
                  addImages={addImages}
                  removeImage={removeImage}
                  errors={state.errors}
                />
              </div>
```

Biểu thức `step === 0 ? '' : 'hidden'` đọc thành: bước hiện tại thì không thêm class nào, bước khác thì thêm `hidden`.

Điểm mấu chốt: `display: none` **không** gỡ phần tử khỏi DOM. Ô input vẫn tồn tại, vẫn giữ giá trị người dùng đã gõ, vẫn được trình duyệt tính vào `FormData` khi submit, và vẫn được autofill quét thấy.

> **ĐÁNH ĐỔI.** Render mọi bước cùng lúc có giá của nó. Toàn bộ cây component của năm bước được dựng ngay từ lần render đầu, kể cả danh sách vị trí dài và mười bốn ô `OptionCard` cho loại đồ. Với form này thì chi phí ấy không đáng kể — vài trăm phần tử DOM — nhưng nếu một bước của bạn chứa một bảng nghìn dòng hoặc một bản đồ nặng, cân nhắc lại. Khi **không** nên dùng cách này: form có mười bước trở lên, hoặc một bước nào đó phải tải dữ liệu riêng mà chỉ cần khi người dùng tới nơi. Lúc đó, cách đúng là vẫn giữ một `<form>` nhưng chỉ lazy-load phần nội dung nặng, còn các `<input>` thì vẫn render đủ ngay từ đầu — giữ được `FormData` mà không trả giá.

`AnimatePresence` với `key={STEPS[step]!.id}` lo phần chuyển động: mỗi lần `step` đổi, `key` đổi, và `motion` chạy hoạt ảnh thoát cho nội dung cũ rồi hoạt ảnh vào cho nội dung mới. Chú ý `initial={false}` — nó tắt hoạt ảnh ở lần render đầu tiên, nếu không form sẽ trượt vào màn hình ngay khi trang mở, một hiệu ứng không ai yêu cầu.

Còn một hệ quả nữa của việc giữ mọi bước trong DOM, và nó xuất hiện ở chỗ bạn không ngờ: **bộ test e2e**. Bước "Kiểm lại" hiển thị lại tiêu đề món đồ, và bản xem trước bên cạnh form cũng vậy. Cả hai đều nằm trong DOM cùng lúc, nên một câu tìm theo chữ sẽ bắt trúng hai chỗ. Mục 31.10 và 31.12 nói cách xử lý.

---

## 31.3 `useActionState` và hook `useActionResult`

Form này gửi dữ liệu bằng Server Action chứ không bằng `fetch`. Chương 21 đã dựng `createItemAction`; ở đây ta nối nó với giao diện.

```tsx
// src/components/forms/report-form.tsx — trích
  const router = useRouter()
  // Kiểu tường minh cho state: `idleState` là `ActionState<unknown>`, nên nếu
  // không nói rõ, TypeScript suy ra `data` là `unknown` và `data.publicId` báo lỗi.
  const [state, formAction, pending] = useActionState<
    ActionState<{ publicId: string; matchCount: number }>,
    FormData
  >(createItemAction, idleState)
  const [step, setStep] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
```

`useActionState` là hook của React 19 nhận vào một action và một giá trị khởi tạo, trả về ba thứ: `state` là kết quả lần chạy gần nhất, `formAction` là hàm để gắn vào thuộc tính `action` của thẻ `<form>`, và `pending` là `true` trong lúc action đang chạy.

Hai tham số kiểu tường minh trong ngoặc nhọn là chi tiết đáng dừng lại, và comment giải thích đúng lý do: `idleState` có kiểu `ActionState<unknown>`, nên nếu để TypeScript tự suy, `state.data` sẽ mang kiểu `unknown` và mọi lần đọc `state.data.publicId` đều báo lỗi. Nói rõ kiểu ở đây là cách rẻ nhất để mọi chỗ đọc sau đó đều có gợi ý đúng.

Thuộc tính `pending` được dùng để khoá nút và đổi nhãn:

```tsx
// src/components/forms/report-form.tsx — trích nút gửi
              <button
                type="submit"
                disabled={pending}
                className="from-brand-600 to-aqua-500 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-7 text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60"
              >
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Đang gửi…
                  </>
                ) : (
                  <>
                    {isLost ? <SearchX className="size-4" /> : <HandHeart className="size-4" />}
                    {isLost ? 'Gửi tin báo mất' : 'Gửi tin nhặt được'}
                  </>
                )}
              </button>
```

`disabled={pending}` chặn việc bấm Gửi hai lần — một trong những nguồn tạo dữ liệu trùng phổ biến nhất trên web.

### Phản ứng với kết quả: vì sao cần một hook riêng

Sau khi action chạy xong, giao diện phải làm mấy việc: hiện toast, chuyển trang, đôi khi làm mới dữ liệu. Đoạn code làm việc đó dài khoảng mười dòng, và nó từng được chép ở tám component khác nhau.

```ts
// src/hooks/use-action-result.ts — chú thích đầu file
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

Ba đoạn chú thích, ba bài học.

Đoạn thứ nhất là lý do gộp code lặp thành một hook: không phải để code ngắn hơn, mà vì **tám bản sao là tám cơ hội để một bản khác đi**. Đây cũng là bài học của lỗi `Avatar` chép lại hàm `initials` mà bạn sẽ gặp ở Chương 26 — cùng một người, hai avatar khác nhau tuỳ chỗ hiển thị.

Đoạn thứ hai giải thích `nonce` — một số đổi sau mỗi lần action chạy. Không có nó, một action thất bại hai lần liên tiếp với cùng thông báo sẽ không kích hoạt effect lần thứ hai, vì object `state` trông giống hệt lần trước. Người dùng bấm nút, không thấy gì xảy ra, và bấm tiếp.

Đoạn thứ ba trả lời trước một câu hỏi mà người đọc kỹ sẽ hỏi: React khuyên hạn chế `useEffect`, sao ở đây lại dùng? Câu trả lời phân biệt hai loại việc: đồng bộ state với state thì không cần effect, còn phản ứng với một sự kiện vừa tới từ bên ngoài thì đúng là việc của effect.

```ts
// src/hooks/use-action-result.ts
export function useActionResult<T>(
  state: ActionState<T>,
  { onSuccess, onError }: ActionResultHandlers<T>,
) {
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

`handlers` giữ hai hàm callback trong một `ref` thay vì đưa chúng vào mảng phụ thuộc của effect. Lý do: chỗ gọi hook thường viết callback dạng hàm inline, và một hàm inline tạo tham chiếu mới ở mỗi lần render, khiến effect chạy lại liên tục.

Việc gán vào ref nằm trong một effect riêng chứ không nằm thẳng trong thân hook, và chú thích trong file giải thích vì sao: ghi vào `ref.current` giữa lúc render là một tác dụng phụ trong một hàm đáng lẽ phải thuần, và với chế độ render đồng thời của React, hàm render có thể bị bỏ dở rồi chạy lại — khiến ref mang giá trị của một lần render không bao giờ được dùng tới. Hai effect chạy theo đúng thứ tự khai báo, nên effect gán handler luôn chạy trước effect đọc `nonce`.

Chỗ gọi trong form ngắn gọn:

```tsx
// src/components/forms/report-form.tsx — trích
  useActionResult(state, {
    onSuccess: (data, message) => {
      toast.success(message ?? 'Đã đăng tin.')
      if (data?.publicId) router.push(`/tin/${data.publicId}?vua-dang=1`)
    },
    onError: (message, errors) => {
      toast.error(message)
      // Nhảy về bước đầu tiên có lỗi, để người dùng không phải tự đi tìm ô nào
      // đang đỏ trong năm bước.
      const steps = Object.keys(errors ?? {})
        .map((field) => STEP_OF_FIELD[field])
        .filter((step): step is number => step !== undefined)
      if (steps.length > 0) setStep(Math.min(...steps))
    },
  })
```

---

## 31.4 `STEP_OF_FIELD`: nhảy về đúng bước có lỗi

Đây là chi tiết nhỏ tạo ra khác biệt lớn về cảm giác dùng.

Server validate bằng Zod và trả lỗi theo **tên field**: `{ title: 'Tên món đồ quá ngắn', locationId: 'Chọn một vị trí' }`. Giao diện thì tổ chức theo **bước**. Cần một cái cầu.

```tsx
// src/components/forms/report-form.tsx
/**
 * Field nào thuộc bước nào.
 *
 * Server trả lỗi theo tên field; giao diện cần biết phải quay về bước mấy.
 * Bảng này để ngoài component vì nó là hằng số — đặt bên trong thì nó được dựng
 * lại ở mỗi lần render mà chẳng để làm gì.
 */
const STEP_OF_FIELD: Record<string, number> = {
  title: 0,
  description: 0,
  category: 0,
  colorTag: 1,
  brand: 1,
  distinguishingMarks: 1,
  imageUrls: 1,
  approximateValue: 1,
  locationId: 2,
  occurredAt: 2,
  locationNote: 2,
  contactName: 3,
  contactClass: 3,
  contactPhone: 3,
  contactEmail: 3,
  storageState: 3,
  holderName: 3,
  storageLocationId: 3,
  storageNote: 3,
}
```

Mười chín field, năm bước. Bước 4 không có field nào vì nó chỉ đọc lại.

Chú thích giải thích một chi tiết dễ bỏ qua: bảng này khai **ngoài** component. Đặt bên trong thì mỗi lần React render lại form — mà form này render lại sau mỗi ký tự người dùng gõ — JavaScript dựng lại một object mười chín khoá. Không gây lỗi, chỉ là công vô ích. Quy tắc chung: mọi hằng số không phụ thuộc props hay state đều nên nằm ngoài component.

Cách dùng nằm trong `onError` ở mục trước:

```tsx
// src/components/forms/report-form.tsx — trích onError
      const steps = Object.keys(errors ?? {})
        .map((field) => STEP_OF_FIELD[field])
        .filter((step): step is number => step !== undefined)
      if (steps.length > 0) setStep(Math.min(...steps))
```

Đọc theo cụm: lấy tên mọi field bị lỗi, tra bảng ra số bước, bỏ những field không có trong bảng, rồi nhảy về bước **nhỏ nhất**.

Chọn bước nhỏ nhất chứ không phải bước đầu tiên trong danh sách là quyết định đúng: nếu có lỗi ở cả bước 1 và bước 4, đưa người dùng về bước 1 để họ sửa theo thứ tự tự nhiên rồi đi tới. Đưa họ về bước 4 thì họ sửa xong lại phải quay lui.

Dòng `.filter((step): step is number => step !== undefined)` dùng **type predicate** — cú pháp `x is T` nói với TypeScript rằng sau bộ lọc này, mảng chỉ còn `number`. Không có nó, kiểu của `steps` vẫn là `(number | undefined)[]` và `Math.min(...steps)` báo lỗi.

Vì sao cần bộ lọc? Vì server có thể trả về một khoá lỗi không nằm trong bảng — một field mới thêm mà ai đó quên cập nhật `STEP_OF_FIELD`, hoặc một khoá lỗi chung không gắn với field nào. Bỏ qua nó im lặng là hành vi đúng ở đây: người dùng vẫn thấy toast báo lỗi, chỉ là không được nhảy bước tự động.

> **CHẾ ĐỘ HỎNG.** Nếu bạn thêm một ô mới vào form mà quên thêm nó vào `STEP_OF_FIELD`, sẽ không có lỗi nào xuất hiện. Build sạch, lint sạch, form chạy. Triệu chứng duy nhất: khi server trả lỗi cho đúng ô đó, người dùng thấy toast đỏ nhưng màn hình đứng nguyên ở bước 5, và họ phải tự bấm lui từng bước để tìm ô nào đang đỏ. Cách phòng: mỗi lần thêm một `name=` mới vào form, tìm chuỗi `STEP_OF_FIELD` trong file và thêm dòng tương ứng ngay trong cùng lần sửa. Cách phát hiện: submit một form cố ý thiếu ô mới đó và xem giao diện có nhảy bước không.

---

## 31.5 Kiểm tra ở client chỉ để báo lỗi đẹp, **không** phải bảo mật

```tsx
// src/components/forms/report-form.tsx
  /**
   * Kiểm tra tối thiểu ở client để không cho người dùng đi tiếp khi còn thiếu.
   * Đây **không phải** là bảo mật — server vẫn validate lại toàn bộ bằng Zod.
   * Nó chỉ để người dùng biết ngay, thay vì biết sau khi bấm Gửi.
   */
  function canAdvance(from: number): string | null {
    if (from === 0) {
      if (title.trim().length < 3) return 'Đặt tên món đồ, ít nhất 3 ký tự.'
      if (description.trim().length < 10) return 'Mô tả thêm một chút, ít nhất 10 ký tự.'
    }
    if (from === 2) {
      if (!locationId) return isLost ? 'Chọn nơi bạn nghi làm rơi.' : 'Chọn nơi bạn nhặt được.'
      if (!occurredAt) return 'Chọn thời điểm.'
    }
    return null
  }

  function next() {
    const problem = canAdvance(step)
    if (problem) {
      toast.error(problem)
      return
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }
```

Hàm trả về `string | null`: một câu tiếng Việt mô tả vấn đề, hoặc `null` nếu đi tiếp được. Kiểu trả về ấy khiến chỗ gọi đọc rất tự nhiên — `const problem = canAdvance(step)` rồi `if (problem)`.

Bây giờ tới điều quan trọng nhất của mục này, và nó là một trong những hiểu lầm phổ biến nhất của người mới làm web.

**Mọi kiểm tra chạy trên máy người dùng đều có thể bị bỏ qua.** Không phải "khó bỏ qua" — mà là bỏ qua được trong ba chục giây, bằng công cụ có sẵn trong mọi trình duyệt. Mở DevTools, vào tab Console, gọi thẳng hàm submit. Hoặc dùng `curl` gửi một request POST tới đúng endpoint mà không hề mở trang. Hoặc sửa thuộc tính `disabled` của nút bằng tay trong tab Elements.

Vì vậy `canAdvance` không có nhiệm vụ bảo vệ gì cả. Nhiệm vụ của nó là **rút ngắn vòng phản hồi**: người dùng biết mình thiếu gì ngay tại bước đó, thay vì gõ tiếp ba bước nữa rồi bấm Gửi rồi mới biết.

Thứ thật sự bảo vệ hệ thống nằm ở server, trong `createItemAction`, và nó chạy Zod trên toàn bộ `FormData` không quan tâm client đã kiểm gì. Chú ý là hai bên **không dùng chung** một schema trong dự án này: `canAdvance` kiểm bốn điều kiện đơn giản, Zod ở server kiểm mười chín field với đủ ràng buộc.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới cổng trường. Có một tấm biển ghi "Học sinh phải mặc đồng phục" — tấm biển đó hữu ích: nó nhắc bạn quay về thay áo trước khi đi thêm hai trăm mét vào tới lớp. Nhưng tấm biển không chặn được ai. Thứ chặn thật là bác bảo vệ đứng ở cổng và kiểm từng người. Nếu trường bỏ bác bảo vệ đi và chỉ để lại tấm biển, thì bất kỳ ai muốn vào cũng vào được. Kiểm tra trên máy người dùng là tấm biển. Validate ở server là bác bảo vệ. Có tấm biển thì tốt, nhưng bỏ bác bảo vệ thì hỏng — và điều ngược lại thì không đúng: chỉ có bác bảo vệ mà không có biển thì vẫn an toàn, chỉ hơi bất tiện.

Còn một lớp kiểm tra thứ ba nữa, và nó thuộc về trình duyệt. Các ô trong form khai `required`, `maxLength`, `type="email"`, `min`, `max`. Đây cũng không phải bảo mật, nhưng nó cho hai thứ miễn phí: bàn phím số tự bật trên điện thoại với `inputMode="numeric"`, và trình duyệt tự chặn khi người dùng gõ quá số ký tự cho phép.

---

## 31.6 `Field`: ba luật accessibility được ép ở component

Mọi ô nhập trong dự án đi qua ba component ở `src/components/ui/field.tsx`, và đầu file khai ba luật:

```tsx
// src/components/ui/field.tsx — chú thích đầu file
/**
 * src/components/ui/field.tsx — ô nhập liệu và nhãn.
 *
 * Ba luật đi kèm mọi ô nhập trong dự án này, và chúng được ép ngay ở component
 * chứ không để người dùng component tự nhớ:
 *
 *   1. Mọi ô đều có `<label>` gắn với nó qua `htmlFor`/`id`. Không có nhãn thì
 *      trình đọc màn hình chỉ đọc được "ô nhập, trống".
 *   2. Lỗi được nối vào ô bằng `aria-describedby`, và ô được đánh dấu
 *      `aria-invalid`. Nhờ vậy người dùng bàn phím nghe được lỗi ngay.
 *   3. Ô bắt buộc hiện dấu sao **và** thuộc tính `required`, không chỉ hiện
 *      dấu sao cho đẹp.
 */
```

Cụm *"được ép ngay ở component chứ không để người dùng component tự nhớ"* là nguyên tắc thiết kế đáng mang sang mọi dự án khác. Một quy tắc dựa vào trí nhớ sẽ bị vi phạm; một quy tắc được cài vào công cụ thì không.

Cách ép nằm ở chỗ `Field` nhận `children` là một **hàm** chứ không phải một node:

```tsx
// src/components/ui/field.tsx
/**
 * Bọc nhãn, ô nhập, gợi ý và lỗi thành một khối.
 *
 * Nhận `children` là một hàm để trẻ con biết id và các thuộc tính aria cần gắn.
 * Cách này dài dòng hơn một chút nhưng loại hẳn được nhóm lỗi "quên nối lỗi
 * vào ô", vốn là lỗi accessibility phổ biến nhất trong form.
 */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  className?: string
  children: (props: {
    id: string
    'aria-invalid': boolean
    'aria-describedby': string | undefined
    required?: boolean
  }) => ReactNode
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
        required,
      })}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-[var(--fg-subtle)]">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-xs text-red-400"
        >
```

Mẫu này gọi là **render prop**. `Field` tính ra bốn thuộc tính rồi đưa xuống cho hàm `children`, và chỗ gọi chỉ việc trải chúng vào ô nhập:

```tsx
// src/components/forms/report-form.tsx — trích StepWhat
      <Field
        id="title"
        label={isLost ? 'Bạn mất món gì?' : 'Bạn nhặt được món gì?'}
        required
        error={errors?.title}
        hint="Viết như đang kể cho bạn cùng lớp. Ví dụ: Máy tính Casio FX-580VN X màu đen."
      >
        {(props) => (
          <Input
            {...props}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isLost ? 'Máy tính Casio FX-580VN X' : 'Máy tính cầm tay Casio có sticker'}
            maxLength={120}
            autoComplete="off"
          />
        )}
      </Field>
```

`{...props}` là toàn bộ hợp đồng accessibility, gắn vào ô bằng một dòng. Quên `{...props}` thì ô mất `id`, mất `aria-invalid`, mất `aria-describedby` — nhưng quên `{...props}` cũng khó hơn nhiều so với việc quên viết tay bốn thuộc tính rời rạc, vì hàm `children` nhận tham số mà bạn không dùng là một thứ đập vào mắt.

Biến `describedBy` được dựng từ hai id có điều kiện rồi nối bằng dấu cách. `aria-describedby` chấp nhận nhiều id, và trình đọc màn hình sẽ đọc lần lượt. Nếu cả hai đều rỗng, `describedBy` là chuỗi rỗng và biểu thức `describedBy || undefined` biến nó thành `undefined` — React bỏ hẳn thuộc tính khỏi HTML thay vì render `aria-describedby=""`, một giá trị rỗng gây bối rối cho trình đọc màn hình.

Khối lỗi có `role="alert"`. Thuộc tính này khiến trình đọc màn hình đọc nội dung ngay khi nó xuất hiện, không cần người dùng di chuyển tới. Đó là hành vi đúng cho một thông báo lỗi vừa được server trả về.

---

## 31.7 `OptionCard`: radio thật, `sr-only`, và câu chuyện `focus-within`

Chọn loại đồ trong mười bốn giá trị bằng một thẻ `<select>` thì đúng về mặt kỹ thuật và tệ về mặt dùng: người dùng phải mở danh sách, cuộn, đọc từng dòng chữ nhỏ. Thiết kế của LostLink dùng lưới thẻ bấm được, mỗi thẻ một loại đồ kèm mô tả ngắn.

Cách sai là dựng thẻ bằng `<div onClick>` và tự quản state. Cách đúng là **bọc một radio thật**:

```tsx
// src/components/ui/field.tsx
/**
 * Ô chọn dạng thẻ, dùng thay cho radio khi cần hình ảnh lớn hơn.
 *
 * Bên trong là một `<input type="radio">` thật, chỉ bị ẩn khỏi mắt bằng
 * `sr-only`. Giữ input thật là bắt buộc: nó cho phép di chuyển bằng phím mũi
 * tên trong nhóm, cho phép trình đọc màn hình đọc đúng "đã chọn / chưa chọn",
 * và cho phép form gửi dữ liệu mà không cần một dòng JavaScript nào.
 *
 * `focus-within` là phần bù cho việc ẩn input: khi input vô hình nhận focus,
 * cái thẻ bao quanh nó phải sáng lên. Không có dòng đó, người dùng bàn phím
 * nhấn Tab vào nhóm này và không thấy con trỏ đang ở đâu.
 */
export function OptionCard({
  className,
  checked,
  children,
  ...props
}: ComponentProps<'label'> & { checked?: boolean }) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-all duration-200',
        'hover:border-[var(--fg-subtle)]',
        'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]',
        checked
          ? 'border-brand-500 bg-brand-500/10 ring-brand-500/20 ring-4'
          : 'border-[var(--border-strong)] bg-[var(--bg-sunken)]/40',
        className,
      )}
      {...props}
    >
      {children}
    </label>
  )
}
```

Component gốc là một thẻ `<label>`. Bấm vào bất kỳ đâu trong label sẽ kích hoạt input bên trong nó — hành vi có sẵn của HTML, không cần `onClick`.

Chỗ dùng đặt radio thật vào bên trong, kèm class `sr-only`:

```tsx
// src/components/forms/report-form.tsx — trích StepWhat
          {CATEGORY_ORDER.map((value) => (
            <OptionCard key={value} checked={category === value} className="items-start py-3">
              <input
                type="radio"
                name="category"
                value={value}
                checked={category === value}
                onChange={() => setCategory(value)}
                className="sr-only"
              />
              <span className="text-sm font-medium">
                {CATEGORY_META[value].short ?? CATEGORY_META[value].label}
              </span>
              {CATEGORY_META[value].description && (
                <span className="text-[11px] leading-snug text-[var(--fg-subtle)]">
                  {CATEGORY_META[value].description}
                </span>
              )}
            </OptionCard>
          ))}
```

`sr-only` là một class của Tailwind viết tắt của "screen reader only". Nó đặt phần tử ra ngoài tầm nhìn bằng một tổ hợp kích thước 1 pixel, `clip-path` và `overflow: hidden` — nhưng **không** dùng `display: none` hay `visibility: hidden`. Khác biệt ấy là toàn bộ vấn đề: hai thuộc tính kia gỡ phần tử khỏi cây accessibility và khỏi thứ tự Tab, còn `sr-only` giữ nguyên cả hai.

Giữ input thật cho ba thứ mà một `<div>` không bao giờ có:

**Điều hướng bằng phím mũi tên.** Trình duyệt coi mọi radio cùng `name` là một nhóm. Tab vào nhóm một lần, rồi mũi tên trái phải để chuyển giữa các lựa chọn. Đây là hành vi mà người dùng bàn phím đã quen, và tự viết lại bằng `onKeyDown` thì bạn phải xử lý cả vòng lại từ cuối về đầu, cả trường hợp nhóm bị vô hiệu hoá.

**Trình đọc màn hình đọc đúng.** Nó thông báo "radio button, đã chọn, 3 trên 14" — số thứ tự và tổng số đến từ việc trình duyệt hiểu đây là một nhóm radio thật.

**Form gửi được không cần JavaScript.** Radio có `name="category"` nên giá trị của nó vào `FormData` tự động.

### Câu chuyện: người dùng bàn phím lạc trong lưới mười bốn thẻ

Bản đầu tiên của `OptionCard` không có dòng `focus-within`.

Về mặt hiển thị, mọi thứ hoàn hảo: bấm chuột vào một thẻ, nó sáng lên viền xanh, radio bên trong được chọn, form hoạt động.

Về mặt bàn phím thì hỏng, và hỏng theo cách mà bạn không thấy nếu chỉ dùng chuột để thử.

Người dùng nhấn Tab tới lưới loại đồ. Focus vào radio đầu tiên. Radio ấy vô hình — `sr-only` đặt nó ngoài tầm nhìn — nên **vòng focus của trình duyệt cũng vô hình**. Người dùng nhấn mũi tên phải để chuyển sang lựa chọn kế tiếp, focus di chuyển, nhưng trên màn hình không có gì đổi. Mười bốn ô, không ô nào cho biết con trỏ đang ở đâu.

Với người dùng khiếm thị dùng trình đọc màn hình thì không sao — họ nghe được. Người bị ảnh hưởng nặng nhất là người **nhìn được nhưng dùng bàn phím**: người bị chấn thương cổ tay, người dùng bàn phím vì nhanh hơn, người đang dùng máy tính không có chuột. Họ nhìn màn hình, thấy mười bốn ô đứng yên, và không có cách nào biết mình đang chọn cái nào.

Bản sửa là một dòng class:

```text
focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]
```

`:focus-within` là một pseudo-class của CSS khớp khi **chính phần tử đó hoặc bất kỳ phần tử con nào** đang có focus. Radio vô hình nhận focus, và thẻ bao quanh nó sáng viền lên.

`outline` chứ không phải `border` là lựa chọn có tính toán: `outline` vẽ ra ngoài, không chiếm chỗ trong layout, nên thẻ không nhảy vị trí khi nhận focus. `outline-offset-2` đẩy nó ra thêm hai pixel để không lẫn với viền sẵn có của thẻ.

> **DỪNG LẠI VÀ THỬ.** Mở `/bao-mat` trên máy bạn, **cất chuột đi**, và điền toàn bộ form chỉ bằng bàn phím: Tab để di chuyển, mũi tên để chọn trong nhóm radio, Space để bấm nút, Enter để gửi. Ghi lại mọi chỗ bạn mất dấu focus. Rồi mở DevTools, tìm thẻ `label` của `OptionCard`, xoá bốn class `focus-within:*` đi và thử lại lưới loại đồ. Cảm giác lạc mất con trỏ trong mười bốn ô là thứ chỉ trải qua mới hiểu, và sau khi trải qua một lần bạn sẽ không bao giờ quên thêm `focus-within` khi ẩn một control bằng `sr-only`.

Nhóm chọn màu ở bước 2 dùng cùng kỹ thuật nhưng viết trực tiếp bằng `<label>` thay vì `OptionCard`, vì hình dạng khác hẳn — một chấm màu tròn cạnh tên màu:

```tsx
// src/components/forms/report-form.tsx — trích StepLooks
                <input
                  type="radio"
                  name="colorTag"
                  value={value}
                  checked={selected}
                  onChange={() => setColorTag(value)}
                  className="sr-only"
                />
                <span
                  className="size-4 rounded-full ring-1 ring-white/25"
                  style={{
                    background:
                      meta.swatch === 'conic'
                        ? 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444)'
                        : meta.swatch,
                  }}
                  aria-hidden
                />
                {meta.label}
```

Chấm màu có `aria-hidden` vì nó là trang trí: tên màu đã nằm ngay cạnh dưới dạng chữ. Không đánh dấu thì trình đọc màn hình sẽ đọc một phần tử rỗng ở giữa danh sách, gây nhiễu mà không thêm thông tin.

Giá trị `MULTICOLOR` dùng `conic-gradient` để vẽ một vòng tròn nhiều màu — một cách mô tả "nhiều màu" bằng hình thay vì bằng chữ.

---

## 31.8 `HiddenFile`: vì sao trình duyệt cấm gán `input.files`

Người dùng chọn ảnh ở bước 2. Nhưng cái `<input type="file">` mà họ bấm vào có class `sr-only` và không có `name` — nó chỉ là cửa để mở hộp thoại chọn file:

```tsx
// src/components/forms/report-form.tsx — trích vùng kéo thả
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="sr-only"
            onChange={(e) => {
              addImages(e.target.files)
              e.target.value = ''
            }}
          />
```

File được lấy ra và cất vào state React. Vậy khi bấm Gửi, làm sao chúng vào được `FormData`?

Ý tưởng đầu tiên ai cũng nghĩ tới: tạo một `<input type="file" name="images">` ẩn rồi gán `input.files = danhSachFile`. Ý tưởng ấy **không chạy**, và lý do là một trong những bài học bảo mật web đáng nhớ nhất.

```tsx
// src/components/forms/report-form.tsx
/**
 * Đưa một File đã chọn trở lại vào form.
 *
 * Bài toán: người dùng chọn ảnh ở bước 2, nhưng `<input type="file">` không
 * gán giá trị bằng JavaScript được (vì lý do bảo mật — nếu gán được thì một
 * trang web có thể tự đính file bất kỳ trên máy bạn). Cách hợp lệ duy nhất là
 * dựng một `DataTransfer` rồi gán `input.files` từ đó.
 */
function HiddenFile({ name, file }: { name: string; file: File }) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const transfer = new DataTransfer()
    transfer.items.add(file)
    ref.current.files = transfer.files
  }, [file])

  return <input ref={ref} type="file" name={name} className="hidden" tabIndex={-1} aria-hidden />
}
```

Hãy nghĩ kỹ về điều gì xảy ra nếu JavaScript gán được `input.value` cho một ô file. Một trang web bất kỳ có thể chạy `input.value = 'C:/Users/ban/Documents/anh-the.jpg'` rồi submit form ngầm, và nó vừa lấy được một file trên máy bạn mà bạn không hề bấm gì. Vì vậy mọi trình duyệt đều coi `value` của input file là **chỉ đọc** đối với JavaScript.

Nhưng có một cửa hợp lệ, và nó dựa trên một nguyên tắc rõ ràng: JavaScript **không được tự tạo ra** một `File` trỏ tới đĩa của người dùng, nhưng **được phép chuyển tiếp** một `File` mà người dùng đã tự nguyện chọn.

`DataTransfer` là object mà trình duyệt dùng cho thao tác kéo thả và copy-paste. Nó có một danh sách `files` kiểu `FileList` — đúng kiểu mà `input.files` cần. Vậy quy trình là: tạo một `DataTransfer` rỗng, thêm vào đó `File` mà người dùng đã chọn (một object hợp lệ, không phải một đường dẫn tự bịa), rồi gán `transfer.files` sang `input.files`.

Ba dòng ấy nằm trong `useEffect` với mảng phụ thuộc `[file]`, vì `ref.current` chỉ có giá trị sau khi React đã gắn phần tử vào DOM.

Component được render một lần cho mỗi ảnh, ngay đầu form:

```tsx
// src/components/forms/report-form.tsx — trích
          {images.map((image, index) => (
            <HiddenFile key={index} name="images" file={image.file} />
          ))}
```

Mọi input đều cùng `name="images"`, nên phía server đọc bằng `formData.getAll('images')` và nhận về một mảng.

Ba thuộc tính cuối của thẻ input đáng để ý. `className="hidden"` ẩn khỏi mắt. `tabIndex={-1}` gỡ khỏi thứ tự Tab. `aria-hidden` gỡ khỏi cây accessibility. Cả ba cùng nhau nói: phần tử này là chi tiết kỹ thuật, không phải thứ người dùng cần biết tới.

Chú ý sự khác nhau với `sr-only` ở mục trước, và nó không mâu thuẫn. `sr-only` dùng cho control mà người dùng **cần tương tác** nhưng ta muốn vẽ giao diện khác — giấu khỏi mắt, giữ cho bàn phím và trình đọc màn hình. `hidden` cộng `tabIndex={-1}` cộng `aria-hidden` dùng cho phần tử mà người dùng **không bao giờ tương tác** — giấu khỏi tất cả. Chọn nhầm một trong hai là nguồn của rất nhiều lỗi accessibility.

Dòng `e.target.value = ''` trong `onChange` của ô chọn file cũng đáng giải thích: nó xoá giá trị ngay sau khi đọc xong, để người dùng chọn lại **cùng một file** thì sự kiện `change` vẫn kích hoạt. Không có dòng đó, chọn ảnh A, xoá nó khỏi danh sách, rồi chọn lại ảnh A — trình duyệt thấy giá trị không đổi nên không báo gì, và người dùng tưởng ứng dụng hỏng.

---

## 31.9 Xem trước ảnh, và dọn sau khi dùng

```tsx
// src/components/forms/report-form.tsx
  function addImages(files: FileList | null) {
    if (!files) return
    const room = rules.maxImagesPerItem - images.length
    if (room <= 0) {
      toast.error(`Mỗi tin chỉ đính được tối đa ${rules.maxImagesPerItem} ảnh.`)
      return
    }
    const accepted: Array<{ file: File; preview: string }> = []
    for (const file of Array.from(files).slice(0, room)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" không phải ảnh.`)
        continue
      }
      if (file.size > rules.maxImageBytes) {
        toast.error(`"${file.name}" nặng quá ${Math.round(rules.maxImageBytes / 1024 / 1024)} MB.`)
        continue
      }
      accepted.push({ file, preview: URL.createObjectURL(file) })
    }
    setImages((prev) => [...prev, ...accepted])
  }
```

Đọc theo cụm. Dòng `room` tính còn bao nhiêu chỗ trống, và `slice(0, room)` chỉ nhận đúng số ảnh còn chỗ — người dùng kéo vào mười ảnh thì năm ảnh đầu được nhận, năm ảnh sau bị bỏ, chứ không phải toàn bộ bị từ chối. Hai điều kiện trong vòng lặp lọc theo kiểu file và kích thước, mỗi lần từ chối đều kèm một câu nói rõ **file nào** bị từ chối vì **lý do gì** — chứ không phải một câu chung chung "có ảnh không hợp lệ".

Cả hai giới hạn đọc từ `rules` trong `src/config/site.ts`, cùng chỗ mà server đọc. Đây lại là một kiểm tra ở client và nó cũng không phải bảo mật; server kiểm lại.

Phần đáng học nhất là `URL.createObjectURL(file)`.

Hàm này tạo ra một URL tạm dạng `blob:http://localhost:3000/a1b2c3...` trỏ tới file đang nằm trong bộ nhớ trình duyệt. Bạn gán nó vào `src` của một thẻ `<img>` và ảnh hiện ra ngay, không cần upload lên server, không cần đọc file thành base64.

Nhưng nó có một cái giá: **trình duyệt giữ file đó trong bộ nhớ cho tới khi bạn nói nó bỏ**, hoặc cho tới khi tab đóng. Với năm tấm ảnh 6 MB, đó là 30 MB không tự biến mất.

Vì vậy phải dọn, và có hai chỗ cần dọn.

Chỗ thứ nhất — khi người dùng xoá một ảnh:

```tsx
// src/components/forms/report-form.tsx
  function removeImage(index: number) {
    setImages((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.preview)
      return prev.filter((_, i) => i !== index)
    })
  }
```

Chỗ thứ hai — khi component bị gỡ khỏi màn hình:

```tsx
// src/components/forms/report-form.tsx
  // Dọn URL xem trước khi component bị gỡ, nếu không trình duyệt giữ blob
  // trong bộ nhớ tới khi đóng tab.
  useEffect(() => {
    return () => images.forEach((image) => URL.revokeObjectURL(image.preview))
  }, [images])
```

Hàm trả về từ `useEffect` là **hàm dọn dẹp** — React gọi nó trước khi chạy effect lần sau, và một lần cuối khi component unmount. Ở đây nó thu hồi mọi URL đang giữ.

Mảng phụ thuộc `[images]` khiến effect chạy lại mỗi lần danh sách ảnh đổi, và hàm dọn của lần trước chạy trước đó — thu hồi URL của danh sách cũ. Với `removeImage` đã thu hồi rồi thì đây là thu hồi lần thứ hai, và `revokeObjectURL` gọi hai lần trên cùng một URL là vô hại.

> **CHẾ ĐỘ HỎNG.** Nếu bạn quên `revokeObjectURL`, sẽ không có lỗi nào. Ảnh vẫn hiện, form vẫn gửi, test vẫn xanh. Triệu chứng chỉ lộ ra sau khi người dùng chọn rồi bỏ rồi chọn lại hai chục lượt ảnh: tab trình duyệt ăn vài trăm MB và điện thoại đời thấp bắt đầu giật. Cách phát hiện: mở Chrome DevTools, tab Memory, chụp một heap snapshot, chọn năm ảnh, xoá cả năm, chụp snapshot thứ hai và so. Nếu bộ nhớ không trả lại thì bạn đang giữ blob. Ngược lại, nếu bạn `revokeObjectURL` **quá sớm** — ngay sau khi gán vào `src` chẳng hạn — thì ảnh biến thành ô trống với biểu tượng ảnh hỏng, và lỗi này thì thấy ngay.

Ảnh xem trước được hiện bằng `next/image` với thuộc tính `unoptimized`:

```tsx
// src/components/forms/report-form.tsx — trích lưới ảnh
                <Image src={image.preview} alt="" fill className="object-cover" unoptimized />
```

`unoptimized` là bắt buộc ở đây. `next/image` bình thường gửi URL ảnh qua một endpoint tối ưu hoá của Next.js để đổi kích thước và định dạng — nhưng URL này là `blob:` và chỉ tồn tại trong trình duyệt của người dùng; server không truy cập được. Thiếu `unoptimized` thì ảnh không hiện và console báo lỗi tải.

`alt=""` là chuỗi rỗng có chủ đích. Ảnh xem trước không mang thông tin gì mà chữ xung quanh chưa nói — nó là ảnh trang trí trong ngữ cảnh này, và `alt=""` là cách đúng để nói với trình đọc màn hình "bỏ qua ảnh này". Đặt `alt="ảnh"` thì tệ hơn: trình đọc màn hình sẽ đọc "ảnh, ảnh, ảnh, ảnh, ảnh" cho năm tấm.

Nút xoá thì ngược lại, nó cần nhãn cụ thể:

```tsx
// src/components/forms/report-form.tsx — trích nút xoá ảnh
                  aria-label={`Xoá ảnh ${index + 1}`}
```

Nút chỉ có một biểu tượng thùng rác, không có chữ. Không có `aria-label` thì trình đọc màn hình đọc "nút" — và với năm nút giống nhau, người dùng không biết nút nào xoá ảnh nào.

---

## 31.10 Gợi ý loại đồ từ chữ người dùng gõ

```tsx
// src/components/forms/report-form.tsx
  /** Gợi ý loại đồ ngay khi người dùng gõ tiêu đề. */
  const suggestedCategory = useMemo(() => {
    if (category) return null
    const haystack = toSearchText(`${title} ${description}`)
    if (haystack.length < 3) return null
    for (const value of CATEGORY_ORDER) {
      const meta = CATEGORY_META[value]
      const key = toSearchText(meta.short ?? meta.label)
      if (key && haystack.includes(key)) return value
    }
    return null
  }, [title, description, category])
```

Hàm chạy hoàn toàn trên máy người dùng, không gọi server, và nó dùng lại `toSearchText` từ `src/lib/text-vi.ts` — chính hàm bạn viết ở Chương 23.

Đây là lý do file đó nằm ở `src/lib/` chứ không ở `src/server/`: nó là hàm thuần, không có `import 'server-only'`, nên Client Component import được. Cùng một logic bỏ dấu chạy ở hai nơi, và không có nguy cơ hai bên hiểu chữ "Bình" khác nhau.

Ba lần thoát sớm đáng đọc. `if (category) return null` — người dùng đã chọn rồi thì đừng gợi ý nữa; gợi ý cái người ta đã chọn là nhiễu. `if (haystack.length < 3) return null` — chưa gõ đủ chữ thì chưa đoán. Vòng lặp chạy theo `CATEGORY_ORDER`, tức thứ tự hiển thị, nên khi một mô tả khớp nhiều loại thì loại đứng trước thắng.

Kết quả hiện thành một nút gợi ý, không phải một hành động tự động:

```tsx
// src/components/forms/report-form.tsx — trích StepWhat
        {suggested && (
          <button
            type="button"
            onClick={() => setCategory(suggested)}
            className="border-brand-500/35 bg-brand-500/10 text-brand-300 flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm"
          >
            <Sparkles className="size-4 shrink-0" />
            Có vẻ đây là <strong>{CATEGORY_META[suggested].label}</strong>. Bấm để chọn.
          </button>
        )}
```

Đây là quyết định thiết kế đáng học: hệ thống đoán, nhưng **người quyết định**. Tự động chọn giúp được người dùng khi đoán đúng, và gây bực khi đoán sai — vì lúc đó họ phải nhận ra máy vừa đổi lựa chọn của mình rồi sửa lại. Một nút bấm thì luôn đúng: đoán trúng thì tiết kiệm được một thao tác, đoán trượt thì người dùng bỏ qua.

`type="button"` trên nút này là bắt buộc. Trong một thẻ `<form>`, thuộc tính `type` mặc định của `<button>` là `"submit"` — bấm vào nó sẽ gửi cả form. Đây là một trong những lỗi khó chịu nhất khi làm form: mọi thứ chạy đúng cho tới khi người dùng bấm một nút phụ và form gửi đi giữa chừng. Mọi nút phụ trong file này — Tiếp tục, Quay lại, Sửa, Xoá ảnh, chọn vị trí — đều khai `type="button"`.

Cùng kỹ thuật ấy được dùng cho ô tìm vị trí:

```tsx
// src/components/forms/report-form.tsx — trích StepWhere
  const filteredLocations = useMemo(() => {
    if (!locationQuery.trim()) return locations
    const needle = toSearchText(locationQuery)
    return locations.filter((l) =>
      toSearchText(`${l.code} ${l.name} ${l.building ?? ''}`).includes(needle),
    )
  }, [locationQuery, locations])
```

Người dùng gõ `"can tin"` không dấu vẫn tìm thấy `"Căn tin"`, vì cả hai bên đều đi qua `toSearchText`. Danh sách vị trí đã được server tải sẵn nên việc lọc chạy tức thì, không cần debounce, không cần gọi mạng.

---

## 31.11 Một lỗi mà `type="button"` không cứu được

Mục trước nói về lỗi nút phụ thiếu `type="button"`. Có một lỗi họ hàng với nó, tinh vi hơn nhiều, và nó đã xảy ra thật trong dự án này.

Nhìn lại chỗ hai nút ở cuối form:

```tsx
// src/components/forms/report-form.tsx
{step < STEPS.length - 1 ? (
  <button type="button" onClick={next}>
    Tiếp tục
  </button>
) : (
  <button type="submit" disabled={pending}>
    {isLost ? 'Gửi tin báo mất' : 'Gửi tin nhặt được'}
  </button>
)}
```

Đọc đoạn này thì mọi thứ đều đúng. Nút Tiếp tục khai `type="button"`. Nút Gửi khai `type="submit"`. Chúng loại trừ nhau, không bao giờ cùng hiện.

Nhưng có một triệu chứng lạ ở bộ test end-to-end: test đăng tin **thỉnh thoảng** đỏ, và chỉ đỏ khi chạy cùng cả bộ, không bao giờ đỏ khi chạy một mình. Ảnh chụp lúc lỗi cho thấy một chuyện khó tin hơn nữa — **tin đã được đăng thành công**, trình duyệt đang ở đúng trang chi tiết của tin vừa tạo. Test đỏ vì nó đang chờ một cái nút mà trang đã chuyển đi từ lâu.

### Nguyên nhân: React dùng lại node DOM

Khi `step` đổi từ 3 sang 4, React so cây cũ với cây mới ở từng vị trí. Ở vị trí này, cây cũ có một `<button>` và cây mới cũng có một `<button>`. React thấy **cùng loại thẻ ở cùng vị trí** nên nó kết luận đây là cùng một phần tử, và thay vì gỡ node cũ rồi tạo node mới, nó **giữ nguyên node DOM cũ** và chỉ sửa những thuộc tính khác nhau: đổi `type` từ `"button"` thành `"submit"`, đổi chữ bên trong, gỡ `onClick`.

Đó là hành vi cố ý của React và thường rất có lợi — giữ node nghĩa là giữ focus, giữ vị trí cuộn, giữ trạng thái của input. Nhưng ở đây nó tạo ra một khe hở.

Một cú bấm chuột không phải một sự kiện. Nó là ba: `mousedown`, `mouseup`, rồi `click`. Và giữa chúng, trình duyệt có thể nhường chỗ cho React chạy.

Chuỗi xảy ra như sau, và bạn phải đọc chậm mới thấy được:

| Thời điểm | Chuyện gì xảy ra |
|---|---|
| 1 | `mousedown` rơi vào nút, lúc này là "Tiếp tục", `type="button"` |
| 2 | `mouseup` rơi vào cùng node đó |
| 3 | React xử lý `onClick` của "Tiếp tục" → `setStep(4)` |
| 4 | React render lại, **dùng lại node cũ**, đổi nó thành `type="submit"` |
| 5 | Sự kiện `click` cuối cùng của cú bấm ấy rơi vào node — giờ là một nút submit |
| 6 | Trình duyệt gửi form |

Người dùng bấm "Tiếp tục" ở bước 4 và tin được đăng ngay, không kịp nhìn bước 5.

> **CHẾ ĐỘ HỎNG.** Lỗi này chỉ xuất hiện khi bước 4 giữa hai sự kiện chạy **chậm** hơn bình thường — máy yếu, nhiều tab đang mở, hoặc dev server đang biên dịch một route khác. Bấm bằng tay trên máy khoẻ thì gần như không bao giờ gặp. Đây là loại lỗi tệ nhất để tự tìm: nó có thật, nó gây hậu quả thật, nhưng bạn không tái hiện được theo ý muốn, nên rất dễ kết luận "chắc tại test flaky" rồi chạy lại cho tới lúc xanh. Nếu một test đỏ theo kiểu ngẫu nhiên, hãy giả định nó đang nói thật cho tới khi bạn chứng minh được ngược lại.

### Cách sửa: một chữ `key`

```tsx
// src/components/forms/report-form.tsx
{step < STEPS.length - 1 ? (
  <button key="next" type="button" onClick={next}>
    Tiếp tục
  </button>
) : (
  <button key="submit" type="submit" disabled={pending}>
    {isLost ? 'Gửi tin báo mất' : 'Gửi tin nhặt được'}
  </button>
)}
```

Hai `key` khác nhau nói với React: hai thứ này **không phải** cùng một phần tử, dù chúng cùng loại thẻ và cùng vị trí. React gỡ node cũ và tạo node mới. Chuỗi sự kiện của cú bấm cũ không còn node để chạy tiếp, nên bước 5 và 6 trong bảng trên không xảy ra được.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một quầy bán vé có hai người trực luân phiên: người bán vé thường và người bán vé VIP. Nếu họ đổi ca bằng cách người này đứng dậy và người kia ngồi vào **đúng cái ghế đó**, thì một người khách đang nói dở câu với người thứ nhất sẽ vô tình nói nốt câu ấy với người thứ hai — và mua nhầm loại vé. Cách chống là mỗi người một quầy riêng: khách đang nói với quầy A thì quầy A đóng lại, khách phải bắt đầu lại ở quầy B. Chữ `key` trong React chính là số hiệu quầy.

> **TỪ HỆ THỐNG THẬT.** Comment giải thích chuyện này nằm ngay trên hai nút đó trong `app/src/components/forms/report-form.tsx`, và nó dài hơn cả đoạn code nó giải thích. Đó là chủ đích: một chữ `key` trông như thừa, và người sửa file này sáu tháng nữa sẽ xoá nó đi trong một lần dọn dẹp — trừ khi có ai đó nói cho họ biết vì sao nó ở đấy.

> **DỪNG LẠI VÀ THỬ.** Tự tái hiện lỗi để tin là nó có thật. Xoá hai chữ `key` đi. Mở DevTools, sang tab `Performance`, bật `CPU: 6× slowdown` (hoặc `20×` nếu máy bạn khoẻ). Rồi đi tới bước 4 của form và bấm "Tiếp tục". Với đủ độ chậm, form sẽ gửi luôn thay vì sang bước 5. Đặt `key` lại và làm lại y hệt — lần này nó sang bước 5 đúng như phải thế. Bài tập này mất năm phút và nó dạy một điều đáng nhớ hơn cả bản thân lỗi: **làm chậm máy lại là một công cụ tìm lỗi**, vì phần lớn lỗi tranh chấp chỉ hiện ra khi có đủ thời gian để thứ tự sai xảy ra.

### Quy tắc rút ra

Khi hai nhánh của một ternary cùng render ra **cùng loại thẻ** ở **cùng vị trí**, mà chúng đóng vai khác nhau, hãy đặt `key` khác nhau cho hai nhánh. "Đóng vai khác nhau" nghĩa là: một cái submit form còn cái kia thì không, một cái điều hướng còn cái kia mở dialog, một cái xoá dữ liệu còn cái kia chỉ đóng cửa sổ.

Với hai nhánh chỉ khác nhau về chữ hiển thị hay màu sắc thì không cần — ở đó việc React giữ node lại đúng là thứ bạn muốn.

---

## 31.12 Bản xem trước là một landmark có tên

Bên phải form, trên màn hình rộng, là một thẻ hiển thị tin sẽ trông thế nào khi đăng. Nó cập nhật theo từng ký tự.

```tsx
// src/components/forms/report-form.tsx — trích
      {/* `aria-label` biến khối này thành một landmark có tên. Trình đọc màn
          hình nhảy thẳng tới được, và test e2e cũng khoanh vùng được nó thay vì
          bắt trúng chữ trùng tên ở bước "Kiểm lại" đang bị ẩn. */}
      <aside aria-label="Xem trước tin" className="lg:sticky lg:top-24 lg:self-start">
        <PreviewCard
          kind={kind}
          title={title}
          description={description}
          category={category}
          colorTag={colorTag}
          location={selectedLocation}
          image={images[0]?.preview}
        />
      </aside>
```

Thẻ `<aside>` mang **role** ngầm là `complementary` — một trong các landmark của HTML. Trình đọc màn hình có phím tắt để nhảy giữa các landmark, nên người dùng không phải Tab qua toàn bộ form mới tới được đây.

Nhưng một landmark không tên thì được đọc là "complementary" — không nói lên gì khi trang có nhiều landmark. `aria-label="Xem trước tin"` đặt tên cho nó, và trình đọc màn hình đọc "complementary, Xem trước tin".

Nửa sau của chú thích nói tới một lợi ích thứ hai, và nó là hệ quả trực tiếp của quyết định ở mục 31.2. Vì mọi bước đều nằm trong DOM, bước "Kiểm lại" cũng đang hiển thị tiêu đề món đồ — chỉ là bị ẩn bằng CSS. Một câu tìm theo chữ trong bộ test e2e sẽ bắt trúng cả hai chỗ và thất bại với thông báo "tìm thấy 2 phần tử". Đặt tên cho landmark cho bộ test một cách khoanh vùng chính xác:

```ts
// e2e/02-bao-tin.spec.ts — trích
    // Khoanh vùng vào đúng khối xem trước. Nếu tìm trên cả trang, chữ sẽ khớp
    // nhầm với bước "Kiểm lại" — bước đó vẫn nằm trong DOM, chỉ bị ẩn bằng CSS.
    const preview = page.getByRole('complementary', { name: 'Xem trước tin' })

    await expect(preview.getByText('Tên món đồ sẽ hiện ở đây')).toBeVisible()

    await page.getByLabel('Bạn mất món gì?').fill('Bình nước màu xanh')
    await expect(preview.getByText('Tên món đồ sẽ hiện ở đây')).toHaveCount(0)
    await expect(preview.getByText('Bình nước màu xanh')).toBeVisible()
```

> **TỪ HỆ THỐNG THẬT.** Đây là một ví dụ của một hiện tượng lặp đi lặp lại trong dự án này: **thứ làm cho trang dùng được bằng trình đọc màn hình cũng làm cho trang test được**. Playwright tìm phần tử theo vai trò và theo tên gọi — cùng thông tin mà trình đọc màn hình dùng. Một trang không có landmark có tên, không có nhãn gắn với ô nhập, không có `aria-label` trên nút chỉ có icon, thì vừa khó dùng vừa khó test. Bộ e2e của LostLink phát hiện ra bảy trang thiếu thẻ `<h1>` chỉ vì nó tìm theo `getByRole('heading', { level: 1 })`; mắt thường nhìn qua bảy trang đó thì thấy hoàn toàn bình thường, vì chữ tiêu đề vẫn to và đậm — chỉ là nó được viết bằng thẻ `<div>`.

Bản xem trước hiện chữ mờ khi ô còn trống, thay vì hiện một khoảng trắng:

```tsx
// src/components/forms/report-form.tsx — trích PreviewCard
          <p className={cn('font-semibold', !title && 'text-[var(--fg-subtle)]')}>
            {title || 'Tên món đồ sẽ hiện ở đây'}
          </p>
          <p className="line-clamp-3 text-sm leading-relaxed text-[var(--fg-muted)]">
            {description || 'Mô tả sẽ hiện ở đây khi bạn gõ.'}
          </p>
```

Chi tiết nhỏ: khối xem trước giữ nguyên hình dạng từ đầu tới cuối, không nhảy khi người dùng gõ chữ đầu tiên. Và một câu ở cuối thẻ nhắc một điều người dùng cần biết trước khi gửi:

```tsx
// src/components/forms/report-form.tsx — trích PreviewCard
      <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
        Đây là cách tin của bạn xuất hiện trong danh sách. Số điện thoại không hiện công khai.
      </p>
```

---

## 31.13 Trang bọc ngoài, và bộ test e2e

Form là Client Component vì nó có state. Trang chứa nó là Server Component, và nó làm phần việc mà client không nên làm: lấy dữ liệu.

```tsx
// src/app/(app)/bao-mat/page.tsx
/**
 * src/app/(app)/bao-mat/page.tsx — trang báo mất đồ.
 *
 * Server Component: nó lấy danh sách vị trí và thông tin người đang đăng nhập
 * rồi truyền xuống cho form. Form là Client Component vì nó có state nhiều bước.
 *
 * `searchParams.qr` cho phép trang này được mở từ một mã QR đã quét, với vị trí
 * điền sẵn — xem `src/app/q/[code]/page.tsx`.
 */
export default async function ReportLostPage({
  searchParams,
}: {
  searchParams: Promise<{ vitri?: string }>
}) {
  const { vitri } = await searchParams
  const [user, locations] = await Promise.all([
    getCurrentUser(),
    db.location.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, building: true, floor: true },
      orderBy: [{ building: 'asc' }, { floor: 'asc' }, { code: 'asc' }],
    }),
  ])

  const profile = user
    ? await db.user.findUnique({
        where: { id: user.id },
        select: { name: true, phone: true, email: true, class: { select: { name: true } } },
      })
    : null
```

`searchParams` là một `Promise` trong Next.js 16 — đây là một trong những thay đổi so với các bản trước, và là chỗ mà hướng dẫn cũ sẽ làm bạn sai. Phải `await` nó.

`Promise.all` chạy hai truy vấn song song thay vì nối tiếp, vì chúng độc lập. Truy vấn `profile` thì phải chờ `user` nên nó đứng riêng bên dưới.

Kết quả được truyền xuống form thành giá trị mặc định:

```tsx
// src/app/(app)/bao-mat/page.tsx — trích
      <ReportForm
        kind="LOST"
        locations={locations}
        prefillLocationId={vitri}
        defaults={{
          name: profile?.name ?? '',
          className: profile?.class?.name ?? '',
          phone: profile?.phone ?? '',
          email: profile?.email ?? '',
        }}
      />
```

Bốn giá trị mặc định ấy khiến bước 4 gần như tự điền xong với người đã đăng nhập. Chúng được gắn bằng `defaultValue` chứ không phải `value`:

```tsx
// src/components/forms/report-form.tsx — trích StepWho
          {(props) => (
            <Input
              {...props}
              name="contactName"
              defaultValue={defaults.name}
              maxLength={80}
              autoComplete="name"
            />
          )}
```

Khác biệt giữa `defaultValue` và `value` là khác biệt giữa **uncontrolled** và **controlled**. Với `value`, React quyết định nội dung ô ở mọi lúc, nên bạn buộc phải viết `onChange` để cập nhật state — thiếu nó thì ô không gõ được. Với `defaultValue`, React chỉ đặt giá trị ban đầu rồi để DOM tự giữ; giá trị vẫn vào `FormData` bình thường khi submit.

Ở đây `defaultValue` là lựa chọn đúng, vì form không cần biết người dùng gõ gì vào ô tên — nó chỉ cần giá trị đó có mặt lúc gửi. Ngược lại, ô `title` dùng `value` cộng `onChange` vì bản xem trước phải cập nhật theo từng ký tự.

### Bộ test e2e

```ts
// e2e/02-bao-tin.spec.ts — chú thích đầu file
/**
 * e2e/02-bao-tin.spec.ts — luồng đăng nhập rồi đăng tin báo mất.
 *
 * Đây là luồng quan trọng nhất của sản phẩm, nên nó được test end-to-end thật:
 * mở trình duyệt, gõ vào ô, bấm qua năm bước, gửi, và kiểm tin đã lên trang.
 *
 * Test dùng tài khoản seed (`duc@lostlink.school`). Nó tạo dữ liệu thật trong
 * database dev — đó là chủ đích. Muốn về trạng thái sạch thì chạy
 * `npm run db:reset`.
 */
```

Bài test chính đi hết năm bước:

```ts
// e2e/02-bao-tin.spec.ts — trích
    // ── Bước 1: món đồ gì ────────────────────────────────
    await page.getByLabel('Bạn mất món gì?').fill(title)
    await page
      .getByLabel('Mô tả chi tiết')
      .fill(
        `Máy tính Casio màu đen dùng cho bài test tự động số ${stamp}. Mặt sau có dán sticker ghi 12A1 và một vết xước dài ở góc phải.`,
      )
    await page.getByRole('button', { name: 'Tiếp tục' }).click()

    // ── Bước 2: trông thế nào ────────────────────────────
    await expect(page.getByText('Bước 2 / 5')).toBeVisible()
    await page.getByLabel('Hãng hoặc model').fill('Casio')
    await page.getByRole('button', { name: 'Tiếp tục' }).click()

    // ── Bước 3: ở đâu, lúc nào ───────────────────────────
    await expect(page.getByText('Bước 3 / 5')).toBeVisible()
    await page.getByRole('button', { name: /A203/ }).first().click()
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
```

Test tìm ô bằng `getByLabel('Bạn mất món gì?')` — tức tìm theo nhãn hiển thị, đúng cách một người dùng thật tìm ô đó. Cách này chỉ chạy được vì `Field` đã nối `<label htmlFor>` với `<input id>` ở mục 31.6. Nếu ô không có nhãn gắn đúng, Playwright không tìm thấy nó, và test đỏ — bộ test trở thành một máy kiểm accessibility mà bạn không phải viết riêng.

Câu `await expect(page.getByText('Bước 2 / 5')).toBeVisible()` giữa mỗi bước không phải để kiểm tra nội dung mà để **đồng bộ**: nó chờ tới khi giao diện đã chuyển bước xong rồi mới gõ tiếp. Không có nó, Playwright có thể gõ vào ô của bước 2 trong khi hoạt hình chuyển bước còn đang chạy.

Một biến `stamp` lấy sáu chữ số cuối của thời gian hiện tại được nhét vào tiêu đề, để mỗi lần chạy test tạo ra một tin khác nhau và không nhầm với tin của lần chạy trước.

Bài test thứ hai ngắn hơn nhưng kiểm đúng thứ ở mục 31.5:

```ts
// e2e/02-bao-tin.spec.ts — trích
  test('chặn đi tiếp khi chưa điền đủ ở bước một', async ({ page }) => {
    await signIn(page)
    await page.goto('/bao-mat')

    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    // Vẫn ở bước 1, và có thông báo lỗi.
    await expect(page.getByText('Bước 1 / 5')).toBeVisible()
  })
```

> **GÕ GÌ, GÕ Ở ĐÂU.** Bộ e2e cần cả database lẫn server đang chạy. Chuỗi lệnh trong thư mục `lostlink-school/`: `npm run db:up` để bật Postgres, `npm run db:reset` nếu bạn muốn dữ liệu về trạng thái đầu, rồi `npx playwright test e2e/02-bao-tin.spec.ts` — Playwright tự khởi động server dev theo cấu hình trong `playwright.config.ts`. Thêm `--headed` để xem trình duyệt chạy thật, và `--debug` để dừng từng bước. Nếu bạn chưa từng chạy Playwright trên máy này, gõ `npx playwright install` một lần để tải trình duyệt về.

---

## 31.14 Tự kiểm tra

1. Nêu tiêu chí chia mười bốn ô thành năm bước. Vì sao nhóm theo "câu hỏi trong đầu người dùng" tốt hơn nhóm theo kiểu dữ liệu?
2. Kể ba thứ bị hỏng nếu bạn render mỗi bước bằng `{step === 0 && <StepWhat />}` thay vì ẩn bằng CSS.
3. `display: none` và unmount khác nhau ở điểm nào về mặt DOM? Điểm khác biệt ấy ảnh hưởng tới `FormData` thế nào?
4. `useActionState` trả về ba giá trị. Kể tên và công dụng của từng cái, rồi nói `pending` được dùng ở đâu trong form này.
5. Vì sao `useActionResult` cần `nonce`? Mô tả tình huống người dùng gặp nếu bỏ nó đi.
6. Trong `useActionResult`, vì sao hai handler được giữ trong `useRef` thay vì đưa vào mảng phụ thuộc của effect? Và vì sao việc gán vào ref lại nằm trong một effect riêng?
7. `STEP_OF_FIELD` khai ngoài component. Nêu lý do, và nói quy tắc chung rút ra được.
8. Khi server trả nhiều lỗi ở nhiều bước, giao diện nhảy về bước nào? Vì sao chọn bước đó chứ không phải bước khác?
9. Giải thích `.filter((step): step is number => step !== undefined)`. Bỏ đoạn `: step is number` đi thì TypeScript báo gì?
10. `canAdvance` có phải là bảo mật không? Nêu hai cách bỏ qua nó trong ba mươi giây, và nói thứ gì thật sự bảo vệ hệ thống.
11. `Field` nhận `children` là một hàm. Lợi ích cụ thể là gì, và nhóm lỗi nào bị loại bỏ nhờ cách viết đó?
12. Vì sao `describedBy || undefined` chứ không để nguyên chuỗi rỗng?
13. `sr-only` khác `display: none` ở điểm nào? Nêu một trường hợp phải dùng `sr-only` và một trường hợp phải dùng `hidden` cộng `aria-hidden`.
14. Kể lại câu chuyện `focus-within`: ai là người bị ảnh hưởng nặng nhất, và vì sao lỗi này không lộ ra khi bạn thử bằng chuột?
15. Vì sao trình duyệt cấm gán `input.files` bằng JavaScript? Mô tả cuộc tấn công sẽ xảy ra nếu cho phép.
16. `DataTransfer` được phép làm gì mà phép gán trực tiếp không được? Nêu nguyên tắc phân biệt.
17. `URL.createObjectURL` phải đi kèm gì? Kể hai chỗ trong form này gọi hàm dọn, và nói vì sao cần cả hai.
18. Vì sao `next/image` cần `unoptimized` khi hiện ảnh xem trước? Chuyện gì xảy ra nếu thiếu?
19. Vì sao gợi ý loại đồ là một nút bấm chứ không phải một hành động tự động?
20. `aria-label="Xem trước tin"` mang lại hai lợi ích. Kể cả hai, và nói lợi ích thứ hai là hệ quả của quyết định thiết kế nào.
21. Phân biệt `value` và `defaultValue`. Trong form này, ô nào dùng cái nào, và vì sao?
22. Trong bộ e2e, câu `await expect(page.getByText('Bước 2 / 5')).toBeVisible()` phục vụ mục đích gì ngoài việc kiểm tra nội dung?

---

## 31.15 Prompt cho chương này

### Prompt 1 — Dựng khung form nhiều bước

```text
# ROLE
Bạn là frontend engineer làm form cho người dùng phổ thông trên điện thoại,
ưu tiên hành vi có sẵn của HTML hơn là viết lại bằng JavaScript.

# CONTEXT
Dự án LostLink School — hệ thống báo mất và trả lại đồ thất lạc trong trường
học Việt Nam. Next.js 16 App Router, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4, motion (Framer Motion) 13.
File đích: src/components/forms/report-form.tsx, là Client Component.
Form có 14 ô, gửi bằng Server Action createItemAction đã có sẵn.
Bản nháp trước là một form dài 14 ô xếp dọc; trên điện thoại nó dài bốn màn
hình và người dùng bỏ dở ở ô thứ sáu.
Ràng buộc quan trọng nhất: khi bấm Gửi, FormData phải chứa ĐỦ 14 field, và
trình duyệt phải autofill được các ô liên hệ (tên, điện thoại, email) ngay từ
lần render đầu tiên — kể cả khi người dùng chưa đi tới bước chứa các ô đó.

# GOAL
Viết khung component ReportForm chia form thành 5 bước.
Kết quả cuối cùng là một component mà khi bấm Gửi ở bước 5, mọi giá trị người
dùng đã gõ ở bước 1 tới 4 đều có mặt trong FormData mà không cần dựng
FormData bằng tay.

# CONSTRAINTS
- Chỉ được có ĐÚNG MỘT thẻ <form> trong toàn component
- Không được unmount bước nào; không dùng {step === n && <Step />}
- Không dựng FormData bằng tay, không gọi fetch, không preventDefault
- Không dùng thư viện form ngoài
- Không đặt hằng số hay bảng tra bên trong thân component

# RULES
1. Dòng đầu là comment ghi đường dẫn file, sau đó là 'use client', sau đó là
   khối JSDoc nêu HAI quyết định: vì sao chia bước, và vì sao vẫn một <form>.
2. Khai mảng STEPS ngoài component, mỗi bước có id, title, hint.
3. Bước không hiện được ẩn bằng class 'hidden' của Tailwind trên một div bọc
   ngoài, không bằng cách bỏ render.
4. Dùng useActionState để nối với Server Action; truyền kiểu tường minh cho
   tham số generic để state.data không mang kiểu unknown.
5. Nút Tiếp tục và nút Quay lại phải khai type="button". Chỉ nút cuối cùng
   mới là type="submit".
6. Có một thanh tiến trình hiện chữ dạng "Bước 3 / 5" kèm hint của bước đó.
7. Bọc phần nội dung bước trong AnimatePresence với key là id của bước, và
   truyền initial={false} để không chạy hoạt ảnh ở lần render đầu.

# OUTPUT
Trả về đúng một khối code TSX là khung component (không cần nội dung chi tiết
của từng bước — dùng component con rỗng có tên đúng).
Sau khối code, thêm một bảng Markdown hai cột: hệ quả, và điều gì hỏng nếu
bước không hiện bị unmount thay vì ẩn bằng CSS.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đếm số thẻ <form> trong output: phải đúng bằng 1
- [ ] Không có biểu thức dạng {step === n && ...} bọc quanh một bước
- [ ] Mọi nút không phải nút gửi đều có type="button"
- [ ] STEPS được khai ngoài component
- [ ] useActionState có hai tham số generic tường minh
- [ ] Bảng cuối có ít nhất ba dòng: FormData, autofill, và chỗ đặt state
```

**Vì sao prompt này viết như vậy.** Đoạn cuối CONTEXT là phần làm nên prompt này: nó phát biểu ràng buộc dưới dạng **hành vi quan sát được** ("FormData phải chứa đủ 14 field", "trình duyệt phải autofill được ngay từ lần render đầu") thay vì dưới dạng cách làm ("hãy ẩn bằng CSS"). Cách phát biểu ấy quan trọng vì mô hình đã học rất nhiều ví dụ form nhiều bước dùng render có điều kiện — đó là mẫu phổ biến nhất trên Internet — nên một lời cấm suông sẽ bị nó lách bằng cách khác. Khi ràng buộc là một hành vi, mô hình phải tự kiểm xem cách làm của mình có đạt hay không. CONSTRAINTS "không dựng FormData bằng tay" chặn lối thoát mà mô hình hay chọn khi bị dồn: nó sẽ giữ mọi thứ trong `useState` rồi tự lắp `FormData` lúc submit, một cách chạy được nhưng làm mất autofill và làm mất luôn lợi ích của Server Action. RULES số 5 nói về `type="button"` vì đây là lỗi số một khi viết form nhiều bước bằng AI: nút "Tiếp tục" mặc định là submit, và form gửi đi ở bước 1. Lỗi ấy dễ sửa nhưng khó chẩn đoán với người mới, vì triệu chứng ("bấm Tiếp tục thì trang tải lại") không gợi ý gì về nguyên nhân. Bảng ở OUTPUT buộc mô hình phát biểu lại ba hệ quả bằng lời của nó, và nếu nó điền được cả ba thì gần như chắc chắn nó đã hiểu đúng vấn đề.

### Prompt 2 — Viết component ô nhập ép sẵn accessibility

```text
# ROLE
Bạn là engineer xây design system, quen với việc ép quy tắc vào công cụ thay
vì trông cậy vào trí nhớ của người dùng công cụ.

# CONTEXT
Dự án LostLink School. React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.
File đích: src/components/ui/field.tsx.
Dự án phải đạt mức accessibility AA, và bộ test end-to-end dùng Playwright
tìm phần tử bằng getByLabel và getByRole — nghĩa là một ô không có nhãn gắn
đúng thì test không tìm thấy nó và bài test đỏ.
Ba lỗi accessibility đã gặp trong các bản nháp trước:
  - ô nhập không có <label> gắn qua htmlFor/id, trình đọc màn hình chỉ đọc
    được "ô nhập, trống"
  - thông báo lỗi hiện dưới ô nhưng không nối vào ô, nên người dùng bàn phím
    không nghe được lỗi khi focus vào ô
  - ô bắt buộc chỉ hiện dấu sao cho đẹp mà không có thuộc tính required
Ngoài ra dự án có nhóm lựa chọn dạng thẻ lớn, bên trong bọc một
<input type="radio"> thật bị ẩn bằng class sr-only.

# GOAL
Viết bốn export: Label, Input, Textarea và Field, cộng một export OptionCard.
Kết quả cuối cùng là mọi ô dùng qua Field đều tự động có id, aria-invalid,
aria-describedby và required — người dùng component không thể quên gắn chúng.

# CONSTRAINTS
- Không dùng thư viện UI ngoài, không dùng Radix
- Không dùng useState hay useEffect; đây là component không có state
- Không sinh id bằng useId; id do người gọi truyền vào để test bám được
- Không ẩn radio bằng display:none hay visibility:hidden
- Không đặt outline focus lên chính input bị ẩn

# RULES
1. Dòng đầu là comment ghi đường dẫn file, sau đó là JSDoc liệt kê ba luật
   accessibility mà file này ép.
2. Field nhận children là một HÀM nhận vào object gồm id, 'aria-invalid',
   'aria-describedby' và required, để chỗ gọi chỉ việc trải bằng {...props}.
3. aria-describedby ghép id của hint và id của error, cách nhau một dấu cách;
   khi cả hai đều không có thì phải là undefined chứ không phải chuỗi rỗng.
4. Khối lỗi có role="alert" để trình đọc màn hình đọc ngay khi nó xuất hiện.
5. Hint chỉ hiện khi KHÔNG có lỗi; có lỗi thì lỗi thay chỗ hint.
6. OptionCard là một thẻ <label> bọc nội dung, và phải có class focus-within
   vẽ outline — vì input bên trong bị ẩn bằng sr-only nên chính cái thẻ phải
   sáng lên khi input nhận focus.
7. Mỗi export có JSDoc ngắn; JSDoc của OptionCard phải nêu vì sao giữ radio
   thật và vì sao cần focus-within.

# OUTPUT
Trả về đúng một khối code TSX là toàn bộ nội dung file.
Không kèm lời dẫn, không giải thích ngoài code và comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Field truyền đủ bốn thuộc tính xuống hàm children
- [ ] aria-describedby là undefined khi không có hint và không có error
- [ ] Khối lỗi có role="alert"
- [ ] OptionCard có ít nhất một class bắt đầu bằng focus-within:
- [ ] Không có display:none hay visibility:hidden trong output
- [ ] Dấu sao của ô bắt buộc có aria-hidden, vì thông tin đó đã nằm ở
      thuộc tính required
```

**Vì sao prompt này viết như vậy.** Ba gạch đầu dòng "lỗi đã gặp trong các bản nháp trước" đặt ở CONTEXT chứ không ở RULES, và đó là lựa chọn có tính toán: chúng là **bằng chứng** chứ không phải mệnh lệnh, và bằng chứng khiến mô hình thiết kế để phòng lỗi thay vì chỉ đánh dấu vào ô kiểm. Câu về Playwright cũng vậy — nói rằng bộ test tìm phần tử bằng `getByLabel` biến accessibility từ một yêu cầu đạo đức thành một yêu cầu kỹ thuật có hậu quả đo được, và mô hình xử lý loại yêu cầu thứ hai nghiêm túc hơn. RULES số 2 mô tả mẫu render prop bằng đúng hình dạng dữ liệu cần truyền, vì nếu chỉ nói "dùng render prop" thì mô hình sẽ tự chọn một hình dạng khác và chỗ gọi phải viết dài. RULES số 6 nối hai sự thật lại thành một câu — radio bị ẩn bằng `sr-only`, nên thẻ bao ngoài phải sáng lên — vì `focus-within` là thứ mô hình gần như không bao giờ tự thêm; nó chỉ xuất hiện khi bạn nêu **hậu quả** của việc thiếu nó. CONSTRAINTS "không ẩn radio bằng `display:none`" tồn tại vì đó là cách ẩn mà mô hình chọn theo phản xạ, và nó phá huỷ toàn bộ ý nghĩa của việc giữ radio thật: phần tử bị gỡ khỏi thứ tự Tab và khỏi cây accessibility, nên bạn có một radio "thật" mà không ai dùng được bằng bàn phím.

### Prompt 3 — Đính file đã chọn vào form và dọn bộ nhớ xem trước

```text
# ROLE
Bạn là frontend engineer quen với các giới hạn bảo mật mà trình duyệt đặt lên
input file, và với việc quản lý vòng đời của object URL.

# CONTEXT
Dự án LostLink School. React 19.2, TypeScript 5.9 strict, Next.js 16 với
next/image. File đích: src/components/forms/report-form.tsx (Client Component).
Người dùng chọn ảnh ở bước 2 của một form năm bước. File được giữ trong state
React cùng một URL xem trước, dạng { file: File; preview: string }[].
Khi bấm Gửi ở bước 5, các file phải có mặt trong FormData dưới cùng một tên
field 'images', để server đọc bằng formData.getAll('images').
Hai sự thật về trình duyệt cần dựa vào:
  - JavaScript KHÔNG gán được input.value của một <input type="file">, vì nếu
    gán được thì một trang web có thể tự đính file bất kỳ trên máy người dùng
    rồi gửi đi mà người dùng không bấm gì. Cách hợp lệ duy nhất là dựng một
    DataTransfer, thêm File đã có vào đó, rồi gán input.files = transfer.files
  - URL.createObjectURL giữ file trong bộ nhớ trình duyệt tới khi được
    revoke hoặc tới khi đóng tab
Giới hạn nghiệp vụ đọc từ rules trong '@/config/site':
maxImagesPerItem là 5, maxImageBytes là 6 MB.

# GOAL
Viết ba thứ: component HiddenFile, hàm addImages, và hàm removeImage, cộng
effect dọn dẹp khi component unmount.
Kết quả cuối cùng là mọi file người dùng chọn đều vào FormData, và không có
object URL nào còn sống sau khi ảnh bị xoá hoặc form bị gỡ khỏi màn hình.

# CONSTRAINTS
- Không gán trực tiếp input.value hay tự tạo đối tượng File
- Không upload file lên server ở bước xem trước
- Không đọc file thành base64 hay data URL
- Không dùng thư viện upload ngoài
- Không để lọt file không phải ảnh hoặc file vượt giới hạn kích thước

# RULES
1. Dòng đầu của mỗi khối code là comment ghi đường dẫn file.
2. HiddenFile render một <input type="file"> có name, và ẩn nó khỏi CẢ BA:
   khỏi mắt, khỏi thứ tự Tab, và khỏi cây accessibility.
3. HiddenFile dựng DataTransfer trong useEffect với mảng phụ thuộc là [file],
   vì ref chỉ có giá trị sau khi phần tử đã gắn vào DOM.
4. addImages tính số chỗ còn trống trước, chỉ nhận đúng số file còn chỗ, và
   với mỗi file bị từ chối thì báo rõ TÊN FILE và LÝ DO.
5. removeImage revoke URL của ảnh bị xoá trước khi bỏ nó khỏi mảng.
6. Effect dọn dẹp trả về một hàm revoke mọi URL đang giữ.
7. Ảnh xem trước hiện bằng next/image phải có unoptimized, vì URL blob chỉ
   tồn tại trong trình duyệt và server không truy cập được. alt phải là chuỗi
   rỗng vì đây là ảnh trang trí.
8. Nút xoá ảnh chỉ có icon nên phải có aria-label nêu rõ ảnh thứ mấy.

# OUTPUT
Trả về ba khối code TSX riêng biệt theo thứ tự: HiddenFile, addImages kèm
removeImage, và effect dọn dẹp kèm đoạn JSX hiện lưới ảnh.
Sau đó thêm một đoạn văn ngắn giải thích vì sao DataTransfer là cách hợp lệ
duy nhất, dưới 120 chữ.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có phép gán nào vào input.value trong output
- [ ] HiddenFile có đủ ba cách ẩn: class ẩn, tabIndex={-1}, aria-hidden
- [ ] Có đúng hai chỗ gọi revokeObjectURL: trong removeImage và trong hàm
      dọn dẹp của effect
- [ ] Mỗi thông báo từ chối file có nhắc tên file
- [ ] next/image có unoptimized và alt là chuỗi rỗng
- [ ] Nút xoá có aria-label kèm số thứ tự ảnh
```

**Vì sao prompt này viết như vậy.** Hai gạch đầu dòng "sự thật về trình duyệt" là xương sống của prompt. Gạch thứ nhất kèm cả **lý do bảo mật** chứ không chỉ nêu điều cấm, vì mô hình cần hiểu ranh giới để tìm đúng cửa hợp lệ: nguyên tắc là "JavaScript không được tự tạo ra một File trỏ tới đĩa, nhưng được chuyển tiếp một File người dùng đã chọn", và chỉ khi nắm nguyên tắc ấy thì `DataTransfer` mới hiện ra như lời giải hiển nhiên. Không có đoạn đó, mô hình sẽ đề xuất một trong hai lối sai quen thuộc: đọc file thành base64 rồi gửi trong một ô text ẩn (chạy được, nhưng phình dữ liệu lên một phần ba và giết luôn khả năng stream ở server), hoặc upload ngay lúc chọn ảnh rồi gửi URL (thêm một endpoint, thêm rác khi người dùng bỏ dở form). Hai lối ấy được chặn thẳng ở CONSTRAINTS. Gạch thứ hai về `createObjectURL` cần thiết vì rò rỉ bộ nhớ là loại lỗi **không có triệu chứng lúc phát triển**: bạn thử với hai tấm ảnh trên máy 16 GB RAM thì không bao giờ thấy gì. EVALUATION đếm rõ "đúng hai chỗ gọi `revokeObjectURL`" vì mô hình rất hay viết một chỗ rồi coi là xong; nêu con số biến một yêu cầu mơ hồ thành một phép đếm. Yêu cầu đoạn văn dưới 120 chữ ở cuối OUTPUT phục vụ bạn: nếu mô hình giải thích được vì sao `DataTransfer` hợp lệ, nhiều khả năng nó viết đúng; nếu nó vòng vo, hãy đọc lại code cẩn thận.

---

## 31.16 Nếu bị kẹt

**Bấm "Tiếp tục" ở bước cuối thì form gửi luôn, thỉnh thoảng thôi.** Đây không phải lỗi `type` — đọc mục 31.11. Hai nhánh của ternary cùng render ra `<button>` nên React dùng lại node DOM, và sự kiện `click` của cú bấm cũ rơi vào nút đã đổi thành submit. Đặt `key` khác nhau cho hai nhánh.

**Bấm "Tiếp tục" thì trang tải lại.** Nút thiếu `type="button"`. Trong một thẻ `<form>`, mặc định của `<button>` là `type="submit"`. Tìm mọi thẻ `<button>` trong file và kiểm từng cái.

**Gửi form nhưng server báo thiếu field ở các bước đầu.** Bạn đang unmount các bước không hiện. Kiểm xem có biểu thức dạng `{step === 0 && <StepWhat />}` không, và đổi sang cách bọc bằng `<div className={step === 0 ? '' : 'hidden'}>`.

**Ảnh không vào `FormData`.** Ba khả năng theo thứ tự. Một: `HiddenFile` không được render vì mảng `images` rỗng — kiểm `addImages` có chạy không. Hai: thẻ input trong `HiddenFile` thiếu `name`. Ba: `useEffect` chạy trước khi ref được gắn — kiểm mảng phụ thuộc có `[file]` không.

**`Cannot set property files of #<HTMLInputElement>` hoặc gán `input.files` không có tác dụng.** Bạn đang gán một mảng hoặc một `File` đơn lẻ. `input.files` chỉ nhận đúng kiểu `FileList`, và cách duy nhất để có một `FileList` mới là qua `DataTransfer`.

**Ảnh xem trước hiện thành ô trống với biểu tượng ảnh hỏng.** Hai khả năng. Một: thiếu `unoptimized` trên `next/image` — server đang cố tải một URL `blob:` mà nó không thấy được. Hai: bạn đã gọi `revokeObjectURL` quá sớm, trước khi trình duyệt kịp vẽ ảnh.

**Chọn lại đúng tấm ảnh vừa xoá thì không có gì xảy ra.** Thiếu dòng `e.target.value = ''` trong `onChange` của ô chọn file. Trình duyệt thấy giá trị không đổi nên không phát sinh sự kiện `change`.

**Server trả lỗi nhưng giao diện đứng nguyên ở bước 5.** Field bị lỗi chưa có trong `STEP_OF_FIELD`. Mở console, in `state.errors` ra và đối chiếu tên khoá với bảng.

**Ô nhập không gõ được.** Bạn đang dùng `value` mà không có `onChange`. Hoặc dùng `value` khi đáng lẽ nên dùng `defaultValue` — nếu form không cần biết người dùng gõ gì, `defaultValue` là lựa chọn đúng và đơn giản hơn.

**Người dùng bàn phím không thấy con trỏ ở nhóm chọn loại đồ hoặc chọn màu.** Thiếu class `focus-within` trên thẻ bao ngoài. Xem lại mục 31.7.

**Trình đọc màn hình đọc "ô nhập, trống" thay vì tên ô.** `<label>` chưa gắn với `<input>`. Nếu bạn dùng `Field`, kiểm xem hàm `children` có trải `{...props}` vào ô không — thiếu dòng đó thì ô mất `id` và `htmlFor` của label trỏ vào hư không.

**Playwright báo `strict mode violation: resolved to 2 elements`.** Chữ bạn tìm xuất hiện ở hai chỗ, gần như chắc chắn một chỗ là bước "Kiểm lại" đang bị ẩn bằng CSS. Khoanh vùng bằng `page.getByRole('complementary', { name: 'Xem trước tin' })` rồi tìm bên trong, hoặc thêm `.first()` nếu cả hai đều đúng và bạn chỉ cần một.

**Playwright không tìm thấy ô bằng `getByLabel`.** Nhãn của ô không khớp từng ký tự với chuỗi bạn viết trong test, hoặc `<label>` chưa nối với ô. Chạy `--debug` rồi dùng bảng chọn phần tử của Playwright để xem tên gọi thật của ô là gì.

**Toast hiện hai lần cho một lần bấm.** Hook `useActionResult` đang chạy hai lần vì mảng phụ thuộc của effect chứa handler thay vì chỉ chứa `state`. Kiểm lại phần giữ handler trong `useRef`.

**Đọc thêm ở đâu.** Với `useActionState` và Server Actions, tài liệu React ở `react.dev/reference/react/useActionState` là nguồn chính, và nhớ rằng hook này chỉ có từ React 19 — bài viết cũ gọi nó là `useFormState`. Với `DataTransfer` và `FileList`, MDN có trang riêng cho từng cái, và phần "Using files from web applications" giải thích trọn vẹn mô hình bảo mật. Với accessibility của form, `w3.org/WAI/tutorials/forms` là tài liệu ngắn nhất mà đủ dùng, và phần về nhóm radio giải thích vì sao input thật quan trọng đến thế.

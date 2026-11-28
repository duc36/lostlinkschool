# Chương 42 — Test đơn vị với Vitest

> **Sau chương này bạn làm được gì**
> - Cài Vitest vào dự án, cấu hình hai môi trường chạy trong cùng một lần chạy, và biết vì sao `environmentMatchGlobs` trong mọi hướng dẫn cũ không còn dùng được
> - Viết một file test mà tên mỗi `it()` đọc lên thành một câu tiếng Việt hoàn chỉnh, để khi test đỏ bạn biết ngay cái gì hỏng mà không cần mở code
> - Phân biệt test bám vào con số và test bám vào quan hệ, và viết loại thứ hai cho một hàm chấm điểm còn đang được tinh chỉnh
> - Tua thời gian bằng `vi.useFakeTimers()` và thay biến môi trường bằng `vi.stubEnv()` để kiểm những hành vi mà chờ thật sẽ mất mười lăm phút
> - Test một React component trong jsdom theo cái người dùng thấy và cái screen reader đọc, chứ không theo tên class
> - Đọc báo cáo coverage và giải thích được vì sao con số 100% không phải mục tiêu
>
> **Bạn cần có trước:** Chương 7 (TypeScript), Chương 17 (khởi tạo dự án), Chương 21–22 (bộ xử lý tiếng Việt và matching engine), một thư mục `lostlink-school/` chạy được bằng `npm run dev`.  **Thời gian ước lượng:** 180 phút

Có một buổi tối như thế này trong đời mọi dự án. Bạn ngồi chỉnh trọng số của matching engine — bộ ghép nối tin mất đồ với tin nhặt được — vì thấy cặp bình nước ở căn tin bị chấm hơi thấp. Bạn nâng trọng số của thành phần từ khoá từ 0,28 lên 0,30, hạ thành phần màu xuống một chút, mở lại trang `/tin/L002`, và cặp đó lên đúng như ý. Bạn hài lòng, commit, đi ngủ.

Sáng hôm sau bạn phát hiện ba cặp khác đã tụt xuống dưới ngưỡng gợi ý. Chúng không hiện lỗi. Không có màn hình đỏ nào. Chỉ là ba tin mất đồ giờ không còn gợi ý nào, và bạn chỉ biết vì tình cờ mở đúng một trong ba tin ấy ra xem.

Đây là loại hỏng mà chữ "chạy được" không phát hiện được. Trang vẫn load, không có exception nào ném ra, database vẫn đúng cấu trúc. Thứ hỏng là **hành vi**, và hành vi thì không tự báo cáo. Muốn biết nó còn đúng hay không, phải có ai đó liên tục hỏi lại nó cùng một câu hỏi và so với câu trả lời cũ. Người đó không thể là bạn, vì bạn không thể mở đủ ba mươi tin mỗi lần sửa một dòng.

Chương này nói về việc viết ra người-hỏi-lại đó. Trong LostLink School, người ấy tên là **test đơn vị** — những đoạn code chỉ có một việc: gọi một hàm với đầu vào đã biết, và khẳng định đầu ra đúng như mong đợi. Hệ thống hiện có 140 test đơn vị, chạy hết trong vài giây, và chương này sẽ đọc từng file trong số đó.

## 42.1 Vì sao test, và vì sao không test mọi thứ

Câu hỏi đầu tiên hầu như ai cũng hỏi: viết test tốn thời gian gấp đôi, sao không dùng thời gian đó viết thêm tính năng?

Câu trả lời không nằm ở lần viết đầu tiên. Lần đầu, test đúng là tốn thêm. Nó có lãi từ lần sửa thứ hai trở đi, và một hệ thống sống được vài năm thì phần lớn thời gian của nó nằm ở "lần sửa thứ hai trở đi". Mỗi khi bạn sửa một dòng trong `src/lib/text-vi.ts`, có hai khả năng: bạn kiểm tay ba mươi trường hợp mất mười lăm phút, hoặc bạn gõ `npm test` và có câu trả lời sau bốn giây. Chỉ cần chuyện đó xảy ra hai mươi lần, khoản đầu tư đã hoàn vốn.

Có một lợi ích thứ hai ít được nói tới nhưng lớn hơn: test đổi cách bạn dám sửa code. Khi không có test, mỗi lần đụng vào một hàm cũ là một lần đánh cược, nên bạn sẽ chọn cách an toàn nhất — thêm một nhánh `if` mới bên cạnh thay vì sửa lại logic cho gọn. Sau một trăm lần như vậy, hàm đó thành một đống không ai dám động. Khi có test, bạn viết lại cả hàm rồi chạy `npm test`; xanh thì hành vi còn nguyên. **Test là thứ cho phép bạn dọn dẹp code, chứ không chỉ là thứ bắt lỗi.**

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một tiệm sửa xe đạp. Sau mỗi lần sửa, người thợ nâng bánh xe lên quay thử, bóp phanh, gạt líp qua hết các số. Việc đó mất một phút và không sửa gì thêm cả — nó chỉ trả lời câu hỏi "cái mình vừa làm có phá hỏng thứ gì khác không". Test đơn vị là đúng cái động tác quay thử ấy, chỉ khác ở chỗ nó được ghi lại thành một danh sách và máy tự làm giúp, mỗi lần vài trăm động tác trong bốn giây.

Nhưng đây là phần quan trọng không kém: **không test mọi thứ**. Một bộ test quá lớn có ba cái giá rất thật. Nó chạy chậm, và một bộ test chạy hai phút sẽ không được chạy thường xuyên nữa. Nó phải được bảo trì, vì mỗi lần đổi giao diện là một lần phải sửa test đi kèm. Và nguy hiểm nhất, nó tạo cảm giác an toàn giả: một dự án có 800 test kiểm những thứ không quan trọng vẫn hỏng đúng ở chỗ nó không kiểm.

Vậy test gì? Quy tắc dùng trong dự án này gồm ba câu hỏi, theo thứ tự:

Thứ nhất, **hàm này có logic không, hay chỉ nối dây?** Một hàm đọc database rồi trả nguyên kết quả về không có gì để kiểm ngoài việc Prisma còn hoạt động — mà Prisma thì đã có test của Prisma. Ngược lại, `scoreMatch` nhận hai object và tính ra một con số qua sáu bước; mỗi bước là một chỗ có thể sai.

Thứ hai, **nếu nó sai thì ai chịu?** `formatBytes` sai thì một dòng chữ hiển thị `1000 KB` thay vì `1 MB`, khó chịu nhưng không ai mất đồ. `canSeeContact` sai thì số điện thoại của một học sinh lớp 10 hiện ra cho toàn trường. Hai thứ đó không đáng được đối xử như nhau.

Thứ ba, **kiểm tay có tốn không?** Một hàm chỉ có ba nhánh và luôn thấy được ngay trên màn hình thì kiểm tay rẻ hơn viết test. Một bộ đếm rate limit với cửa sổ mười lăm phút thì kiểm tay nghĩa là ngồi chờ mười lăm phút, và không ai làm việc đó lần thứ hai.

## 42.2 Kim tự tháp test, và tỷ lệ thật của dự án này

Có một hình vẽ được nhắc tới trong mọi cuốn sách về testing, và nó vẫn đúng dù đã ba mươi tuổi.

```text
                   ┌──────────────┐
                   │   e2e  (28)  │   trình duyệt thật, chậm nhất,
                   │              │   kiểm được nhiều nhất mỗi test
                   ├──────────────┤
                   │              │
                   │  tích hợp    │   (dự án này gộp vào e2e)
                   │              │
              ┌────┴──────────────┴────┐
              │                        │
              │   đơn vị  (140)        │   hàm thuần, vài mili giây,
              │                        │   kiểm một thứ mỗi test
              └────────────────────────┘
```

*Số test giảm dần khi lên cao, nhưng phạm vi mỗi test lại tăng. Đảo ngược tỷ lệ này — nhiều e2e, ít đơn vị — cho ra một bộ test chạy hai mươi phút và chỉ báo "có gì đó hỏng" mà không nói ở đâu.*

Tỷ lệ 140 trên 28 của LostLink School không phải con số đẹp chọn trước. Nó là kết quả của việc áp ba câu hỏi ở mục trên vào từng phần của hệ thống. Toàn bộ 140 test đơn vị tập trung vào năm file trong `src/lib/` và `src/server/matching/` — những chỗ có logic thuần, không đọc database, không cần trình duyệt, và sai thì hậu quả lan rộng. Còn 28 test end-to-end phủ những luồng mà giá trị nằm ở chỗ các mảnh nối được với nhau: đăng nhập, đăng tin qua năm bước, gửi yêu cầu nhận đồ, giám thị duyệt, bàn giao bằng mã sáu số.

Chỗ giữa — test tích hợp, tức test gọi Server Action thật với database thật — dự án này cố ý bỏ trống. Đó là một quyết định có giá phải trả, và nói rõ ra thì trung thực hơn là giả vờ nó không tồn tại.

> **ĐÁNH ĐỔI.** Bỏ tầng test tích hợp tiết kiệm được việc dựng một database riêng cho test, dọn dữ liệu giữa các lần chạy, và chờ vài giây mỗi test. Cái giá: những lỗi nằm đúng ở chỗ nối giữa Server Action và Prisma — quên `await`, quên một trường bắt buộc, transaction không rollback đúng — chỉ bị bắt bởi e2e, mà e2e thì báo lỗi ở tầng giao diện nên khó lần ngược về nguyên nhân. Với một dự án của học sinh cuối cấp làm trong vài tháng, đánh đổi này chấp nhận được. Nếu hệ thống sống tiếp và có nhiều người cùng sửa, tầng giữa là thứ nên thêm đầu tiên.

## 42.3 Cài Vitest, và một chi tiết làm hỏng mọi hướng dẫn cũ

**Vitest** là test runner — chương trình đi tìm các file test, chạy chúng, rồi in kết quả. Dự án này chọn nó vì nó dùng chung cấu hình với Vite, hiểu thẳng TypeScript và JSX mà không cần bước biên dịch riêng, và chạy nhanh hơn hẳn những runner đời trước.

Các thư viện cần có đã nằm sẵn trong `package.json`:

```json
// lostlink-school/package.json — trích phần devDependencies liên quan tới test
    "@testing-library/jest-dom": "7.0.1",
    "@testing-library/react": "16.3.3",
    "@vitejs/plugin-react": "6.1.1",
    "@vitest/coverage-v8": "4.1.11",
    "jsdom": "30.0.1",
    "vitest": "4.1.11"
```

Và ba script chạy chúng:

```json
// lostlink-school/package.json — trích phần scripts
    "test": "vitest run",
    "test:watch": "vitest",
    "test:cov": "vitest run --coverage",
```

`vitest run` chạy một lượt rồi thoát — đây là thứ bạn gõ trước khi commit và thứ CI gõ. `vitest` không kèm `run` thì chạy ở chế độ watch: nó ngồi lại, theo dõi file, và mỗi lần bạn lưu một file thì chỉ chạy lại những test liên quan tới file đó. Chế độ watch là chế độ bạn dùng khi đang viết code; một lần chạy lại thường mất dưới một giây, đủ nhanh để nó nằm ở cửa sổ terminal bên cạnh và bạn liếc sang sau mỗi lần lưu.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mọi lệnh trong chương này gõ trong **PowerShell**, đứng ở thư mục gốc của dự án — thư mục có file `package.json`, tức `lostlink-school/`. Gõ `pwd` để kiểm tra trước khi gõ lệnh đầu tiên. Nếu bạn đang ở `lostlink-school/src` thì `npm test` vẫn chạy được (npm tự tìm ngược lên), nhưng đường dẫn trong thông báo lỗi sẽ khó đọc hơn.

Giờ tới file cấu hình. Đây là toàn bộ `vitest.config.ts` của dự án:

```ts
// lostlink-school/vitest.config.ts
/**
 * vitest.config.ts — cấu hình chạy test đơn vị.
 *
 * Hai môi trường trong cùng một lần chạy:
 *   node   cho hàm thuần (text-vi, score, validation) — nhanh nhất
 *   jsdom  cho component React, khi cần một DOM giả
 *
 * `environmentMatchGlobs` để mỗi file tự chọn môi trường theo đường dẫn, thay
 * vì bắt cả bộ test chạy trong jsdom — thứ chậm hơn node nhiều lần.
 */

import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Vite 7 hiểu thẳng `paths` trong tsconfig.json, không cần plugin ngoài nữa.
  resolve: { tsconfigPaths: true },
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',
    // Vitest 4 bo `environmentMatchGlobs`. Cach thay the: `projects`, moi
    // project mot moi truong. File test component nam trong tests/components.
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/*.test.ts'], environment: 'node' },
      },
      {
        extends: true,
        test: {
          name: 'components',
          include: ['tests/components/**/*.test.tsx'],
          environment: 'jsdom',
        },
      },
    ],
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/lib/**', 'src/server/matching/**', 'src/config/**'],
    },
  },
})
```

Đọc theo cụm dòng. Khối `resolve` và `plugins` lo phần dịch: `tsconfigPaths: true` cho phép test viết `import ... from '@/lib/text-vi'` đúng như code thật viết, thay vì phải đếm dấu `../` ngược lên; plugin react cho Vitest hiểu cú pháp JSX trong file `.tsx`. Khối `test` bắt đầu bằng `globals: true`, nghĩa là `describe`, `it`, `expect` dùng được thẳng mà không phải import — dù các file test trong dự án này vẫn import tường minh, vì đọc một file mà thấy rõ mọi thứ đến từ đâu thì dễ hơn.

Ba dòng cuối lo ba việc riêng: `setupFiles` chỉ ra file chạy trước mọi test, `coverage` cấu hình báo cáo độ phủ, và `projects` — phần đáng nói nhất — quyết định file nào chạy trong môi trường nào.

Và đây là chi tiết mà mọi hướng dẫn viết trước năm nay đều sai. Cho tới Vitest 3, cách chuẩn để một file test chạy trong jsdom còn file khác chạy trong node là `environmentMatchGlobs`:

```ts
// KHÔNG dùng được với Vitest 4 — chép lại đây để bạn nhận ra khi thấy nó
export default defineConfig({
  test: {
    environmentMatchGlobs: [
      ['tests/components/**', 'jsdom'],
      ['tests/**', 'node'],
    ],
  },
})
```

Vitest 4 đã bỏ hẳn option này. Nếu bạn để nguyên, Vitest không báo lỗi rõ ràng — nó bỏ qua option lạ, cho tất cả chạy trong `environment` mặc định là `node`, và file `tests/components/ui.test.tsx` sẽ đỏ với một thông báo dạng `document is not defined`. Bạn ngồi tìm lỗi trong code component suốt một tiếng trong khi component không sai gì cả.

Cách thay thế là `projects`. Mỗi phần tử trong mảng là một cấu hình con: `extends: true` nghĩa là kế thừa toàn bộ cấu hình cha (plugin, resolve, setupFiles), rồi ghi đè phần riêng của mình. Project `unit` bắt các file `tests/*.test.ts` — chỉ một tầng, không đệ quy — và chạy chúng trong `node`. Project `components` bắt `tests/components/**/*.test.tsx` và chạy trong `jsdom`. Hai project chạy trong cùng một lệnh `npm test`, và kết quả in ra kèm tên project để bạn biết dòng đỏ thuộc nhóm nào.

> **CHẾ ĐỘ HỎNG.** Triệu chứng: `ReferenceError: document is not defined` hoặc `ReferenceError: window is not defined` ở một file test component. Nguyên nhân theo thứ tự cần kiểm: (1) file test đặt sai chỗ — nó phải nằm trong `tests/components/` và có đuôi `.tsx`, vì pattern `include` của project `components` chỉ bắt đúng như vậy; (2) bạn đang dùng `environmentMatchGlobs` với Vitest 4; (3) thiếu `@vitejs/plugin-react` nên JSX không dịch được — trường hợp này thông báo sẽ khác, thường là lỗi cú pháp ngay tại dấu `<`. Kiểm điều đầu tiên trước, vì nó chiếm phần lớn số lần.

File setup rất ngắn, và ngắn là chủ đích:

```ts
// lostlink-school/tests/setup.ts
/**
 * tests/setup.ts — chạy trước mọi file test.
 *
 * Giữ mức tối thiểu: chỉ nạp matcher của jest-dom, và cố định múi giờ để test
 * định dạng ngày không đổi kết quả theo máy chạy nó.
 */

import '@testing-library/jest-dom/vitest'

process.env.TZ = 'Asia/Ho_Chi_Minh'
```

Dòng import nạp thêm một bộ matcher cho `expect` — `toBeInTheDocument`, `toBeRequired`, `toHaveAttribute` — những thứ chỉ có nghĩa khi đang nói về DOM. Dòng cuối cố định múi giờ về giờ Việt Nam. Không có dòng đó, test `formatDate` sẽ xanh trên máy bạn và đỏ trên một máy CI đặt ở múi giờ UTC, và loại lỗi đỏ-tuỳ-máy là loại tốn thời gian nhất để tìm ra.

## 42.4 Đặt tên test thành câu tiếng Việt hoàn chỉnh

Mở file test quan trọng nhất của dự án, `tests/text-vi.test.ts`, và nhìn vào phần đầu:

```ts
// lostlink-school/tests/text-vi.test.ts — phần mở đầu
/**
 * tests/text-vi.test.ts — test cho bộ xử lý tiếng Việt.
 *
 * Đây là file test quan trọng nhất của dự án, vì `text-vi.ts` là chỗ mà một
 * thay đổi nhỏ (thêm một từ vào bảng stopword) có thể làm hỏng ghép nối của
 * hàng trăm tin mà không ai nhận ra ngay.
 *
 * Cách viết test ở đây: mỗi `it` mô tả **một hành vi**, và tên của nó đọc lên
 * thành một câu tiếng Việt hoàn chỉnh. Khi test đỏ, người đọc biết ngay cái gì
 * hỏng mà không cần mở file ra xem.
 */
```

Quy ước đặt tên ấy nghe như chuyện nhỏ. Nó không nhỏ. So sánh hai cách:

```ts
// Cách hay gặp — tên test không nói gì
describe('deaccent', () => {
  it('works', () => { ... })
  it('test 2', () => { ... })
})
```

```ts
// lostlink-school/tests/text-vi.test.ts — cách dùng trong dự án
describe('deaccent — bỏ dấu tiếng Việt', () => {
  it('bỏ hết dấu thanh và dấu mũ', () => {
    expect(deaccent('Bình giữ nhiệt')).toBe('binh giu nhiet')
    expect(deaccent('Máy tính Casio')).toBe('may tinh casio')
    expect(deaccent('Áo khoác đồng phục')).toBe('ao khoac dong phuc')
  })

  it('xử lý được chữ đ, thứ mà cách dùng NFD không làm được', () => {
    expect(deaccent('đỏ')).toBe('do')
    expect(deaccent('Đức')).toBe('duc')
    expect(deaccent('đường')).toBe('duong')
  })

  it('giữ nguyên chữ và số không dấu', () => {
    expect(deaccent('FX-580VN X')).toBe('fx-580vn x')
    expect(deaccent('12A1')).toBe('12a1')
  })

  it('không đổi kết quả khi chuỗi đã ở dạng tổ hợp khác (NFD)', () => {
    const nfc = 'bình'
    const nfd = 'bình'.normalize('NFD')
    expect(deaccent(nfc)).toBe(deaccent(nfd))
  })
})
```

Khi bộ test đỏ, terminal in ra đúng chuỗi nằm trong `describe` và `it`. Với cách thứ nhất bạn đọc được `deaccent > test 2` và phải mở file ra mới biết chuyện gì. Với cách thứ hai bạn đọc được `deaccent — bỏ dấu tiếng Việt > xử lý được chữ đ, thứ mà cách dùng NFD không làm được`, và bạn đã biết vừa làm hỏng cái gì trước khi kịp mở file.

Có một tác dụng phụ nữa. Ghép toàn bộ tên `describe` và `it` của một file lại, bạn được một bản đặc tả hành vi bằng tiếng Việt của hàm đó — thứ tài liệu duy nhất chắc chắn không bị lỗi thời, vì nếu nó sai thì test đã đỏ. Trong dự án này, cách nhanh nhất để biết `text-vi.ts` làm được những gì không phải đọc `text-vi.ts`, mà là chạy `npm test` rồi đọc danh sách tên test in ra.

Bốn test ở trên còn minh hoạ một điều khác: mỗi test kiểm **một** hành vi, nhưng có thể kiểm nó bằng nhiều `expect`. Ba dòng `expect` trong test đầu đều nói cùng một chuyện — bỏ dấu thanh và dấu mũ — chỉ khác dữ liệu. Tách chúng thành ba test riêng sẽ làm danh sách dài ra mà không thêm thông tin. Ngược lại, chữ `đ` được tách thành một test riêng vì nó là một hành vi khác: `đ` không phải chữ `d` có dấu, nên cách chuẩn hoá Unicode thông thường không đụng tới nó, và đó là một cái bẫy riêng đáng có tên riêng.

> **DỪNG LẠI VÀ THỬ.** Mở PowerShell ở thư mục `lostlink-school/`, gõ `npm test -- text-vi`. Vitest chỉ chạy những file có tên khớp chuỗi đó. Đọc danh sách tên test in ra và thử trả lời: `tokenize` có bỏ từ "cái" không, và có bỏ từ "nước" không? Bạn trả lời được mà không cần mở `src/lib/text-vi.ts` — đó chính là điều mục này muốn chứng minh. Sau đó mở `src/lib/text-vi.ts`, thêm chuỗi `'nuoc'` vào bảng `STOPWORDS`, lưu, và xem test nào đỏ.

## 42.5 Test quan hệ, không test con số

Đây là mục quan trọng nhất chương, và là chỗ mà rất nhiều bộ test tự làm khổ mình.

Hàm `scoreMatch` nhận một tin mất và một tin nhặt được, rồi trả về một điểm từ 0 tới 1. Điểm đó được tính từ sáu thành phần có trọng số. Câu hỏi: viết test thế nào?

Cách bản năng là chạy hàm một lần, xem nó ra bao nhiêu, rồi viết con số đó vào test:

```ts
// KHÔNG viết thế này — chép lại để đối chiếu
it('chấm đúng điểm cho cặp bình nước', () => {
  expect(scoreMatch(lost, found).score).toBe(0.8634)
})
```

Test này xanh ngay lần đầu và trông rất chắc chắn. Nó cũng vô dụng, và tệ hơn vô dụng.

Vô dụng vì nó không nói gì về việc hàm có **đúng** không. Con số 0,8634 không đến từ một chân lý nào; nó đến từ chính lần chạy vừa rồi của chính cái hàm đang được kiểm. Nếu hàm sai, test này ghi lại cái sai đó và bảo vệ nó.

Tệ hơn vô dụng vì trọng số của matching engine còn đang được tinh chỉnh. Trong `README.md` của dự án, sáu trọng số hiện là 0,30 cho từ khoá, 0,22 cho loại đồ, 0,15 cho vị trí, 0,13 cho màu, 0,12 cho thời gian, 0,08 cho hãng. Mỗi lần bạn nhích một trong sáu con số ấy, mọi test bám vào điểm cụ thể sẽ đỏ hàng loạt — không phải vì có gì hỏng, mà vì bạn vừa làm đúng việc mình định làm. Sau ba lần như vậy, phản xạ của bạn sẽ là mở file test và sửa con số cho khớp. Từ giây phút đó, bộ test không còn bảo vệ gì nữa; nó chỉ còn là một danh sách con số bạn phải cập nhật.

Cách dự án này làm được ghi thẳng trong phần đầu file:

```ts
// lostlink-school/tests/score.test.ts — phần mở đầu
/**
 * tests/score.test.ts — test cho bộ chấm điểm ghép nối.
 *
 * `scoreMatch` là hàm thuần, nên test nó không cần database, không cần server,
 * và chạy trong vài mili giây. Đây chính là phần thưởng của việc tách nó ra
 * khỏi tầng truy vấn ngay từ đầu.
 *
 * Chiến lược test ở đây không phải là kiểm tra con số cụ thể — con số sẽ đổi
 * mỗi lần chỉnh trọng số, và một bộ test bám vào con số sẽ đỏ mỗi lần tinh
 * chỉnh. Thay vào đó ta kiểm tra **quan hệ**: cặp đúng phải cao hơn cặp sai,
 * thiếu dữ liệu phải bị loại khỏi phép tính chứ không bị tính 0, và hai chốt
 * chặn cứng phải hoạt động.
 */
```

Quan hệ nghĩa là gì, cụ thể? Đây là test cốt lõi của cả file:

```ts
// lostlink-school/tests/score.test.ts
  it('cặp đúng luôn được chấm cao hơn cặp sai', () => {
    const lost = makeItem()
    const right = makeItem({
      id: 'right',
      title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
      occurredAt: new Date('2026-08-20T16:00:00+07:00'),
    })
    const wrong = makeItem({
      id: 'wrong',
      title: 'Áo khoác đen',
      description: 'Áo khoác đồng phục màu đen bỏ quên ở thư viện.',
      category: 'CLOTHING',
      colorTag: 'BLACK',
    })

    expect(scoreMatch(lost, right).score).toBeGreaterThan(scoreMatch(lost, wrong).score)
  })
```

Không có một con số nào trong khẳng định cuối. Test này nói: dù bạn chỉnh trọng số thế nào, cặp bình nước–bình giữ nhiệt phải luôn được chấm cao hơn cặp bình nước–áo khoác. Đó là một phát biểu về ý nghĩa của hàm, không phải về cách cài đặt hiện tại của nó. Nó sống sót qua mọi lần tinh chỉnh, và nó đỏ đúng lúc bạn tinh chỉnh quá tay tới mức làm hỏng thứ tự.

Cùng ý tưởng, áp cho thành phần thời gian:

```ts
// lostlink-school/tests/score.test.ts
  it('giảm dần theo khoảng cách thời gian', () => {
    const lost = makeItem()
    const scoreAt = (hours: number) =>
      scoreMatch(
        lost,
        makeItem({ id: 'y', occurredAt: new Date(lost.occurredAt.getTime() + hours * HOURS) }),
      ).components.find((c) => c.key === 'time')!.raw

    expect(scoreAt(3)).toBeGreaterThan(scoreAt(30))
    expect(scoreAt(30)).toBeGreaterThan(scoreAt(24 * 10))
    expect(scoreAt(24 * 10)).toBeGreaterThan(scoreAt(24 * 90))
  })
```

Ba dòng cuối phát biểu một tính chất: điểm thời gian phải giảm đơn điệu khi khoảng cách tăng. Bạn có thể đổi hàm suy giảm từ tuyến tính sang mũ, đổi các mốc, đổi hệ số — test vẫn xanh, miễn là tính chất còn đúng.

Không phải mọi khẳng định đều tránh được con số. Ba loại con số vẫn được viết cứng trong file này, và cả ba đều có lý do:

**Giá trị biên tuyệt đối.** `expect(time.raw).toBe(1)` cho trường hợp nhặt được trong vài giờ, và `expect(color.raw).toBe(0)` cho hai màu khác hẳn. Số 0 và 1 không phải kết quả của một công thức có thể chỉnh; chúng là định nghĩa của hai đầu thang điểm.

**Ngưỡng đã chốt thành quyết định sản phẩm.** Con số `0.42` xuất hiện hai lần trong file, và nó chính là `MATCH_MIN_SCORE` trong `.env.example` — ngưỡng mà dưới đó hệ thống không dám gợi ý. Nó là một giá trị có ý nghĩa với người dùng, nên test nó là hợp lý.

**Bất biến toán học.** `expect(totalWeight).toBeCloseTo(1, 2)` khẳng định tổng trọng số sau khi chia lại luôn bằng 1. Đây là một tính chất phải đúng bất kể trọng số ban đầu là gì. Chú ý `toBeCloseTo` thay vì `toBe`: số thực trong máy tính có sai số làm tròn, và `0.30 + 0.22 + 0.15 + 0.13 + 0.12 + 0.08` không cho ra đúng `1` mà cho ra một chuỗi số lẻ ở cuối. Dùng `toBe` ở đây sẽ cho một test đỏ mà không ai hiểu vì sao.

> **TỪ HỆ THỐNG THẬT.** Cả file `app/tests/score.test.ts` không có một khẳng định nào dạng `toBe(0.86)`. Test duy nhất chạm tới một điểm tổng cụ thể là `expect(result.score).toBeGreaterThan(0.7)` cho cặp khớp hoàn hảo, và ngay cả nó cũng là một cận dưới rộng chứ không phải một giá trị. Ngưỡng `0.42` xuất hiện đúng hai lần, ở hai test kiểm chốt chặn cứng, và nó khớp với `MATCH_MIN_SCORE` ở `app/.env.example`.

Còn một nhóm test nữa đáng đọc, vì nó bảo vệ một quyết định thiết kế tinh tế:

```ts
// lostlink-school/tests/score.test.ts
describe('chuẩn hoá lại trọng số khi thiếu dữ liệu', () => {
  it('loại thành phần không chấm được thay vì tính nó là 0 điểm', () => {
    const lost = makeItem({ brand: null })
    const found = makeItem({ id: 'y', brand: null })

    const result = scoreMatch(lost, found)
    const brand = result.components.find((c) => c.key === 'brand')!

    expect(brand.applicable).toBe(false)
    expect(brand.weight).toBe(0)

    // Tổng trọng số của các thành phần còn lại phải bằng 1 (sai số làm tròn).
    const totalWeight = result.components.reduce((sum, c) => sum + c.weight, 0)
    expect(totalWeight).toBeCloseTo(1, 2)
  })
```

Hai tin đều không ghi hãng. Nếu tính thành phần hãng là 0 điểm, một học sinh viết mô tả sơ sài sẽ bị phạt: không ghi hãng nghĩa là mất 0,08 điểm, dù việc không ghi hãng chẳng nói lên điều gì về việc hai món đồ có phải một hay không. Cách đúng là loại thành phần ấy khỏi phép tính và chia lại 0,08 cho năm thành phần còn lại. Test này khoá quyết định đó lại.

## 42.6 Bốn câu chuyện: những lỗi test đã thật sự bắt được

Mọi thứ ở trên là lý thuyết cho tới khi có một lỗi thật. Dự án này có bốn lỗi mà test đơn vị bắt được trước khi người dùng gặp, và mỗi lỗi dạy một chuyện khác nhau.

### Câu chuyện thứ nhất: `z.string().url()` cho `javascript:alert(1)` đi lọt

Form báo mất đồ cho phép đính kèm tối đa năm ảnh. URL của ảnh được kiểm bằng Zod trước khi vào database. Bản đầu tiên viết đúng như mọi hướng dẫn:

```ts
// KHÔNG dùng cách này — chép lại để đối chiếu
imageUrls: z.array(z.string().url()).max(5)
```

Trông rất hợp lý. `z.string().url()` kiểm chuỗi có phải URL hợp lệ không. Vấn đề nằm ở chỗ **URL đúng cú pháp không có nghĩa là URL an toàn**. Chuỗi `javascript:alert(1)` là một URL hoàn toàn hợp lệ theo chuẩn: nó có scheme, có phần sau dấu hai chấm. `data:text/html,<script>` cũng vậy. Nếu chuỗi đó được lưu rồi sau này rơi vào thuộc tính `src` hoặc `href` của một thẻ nào đó, bạn vừa mở một lỗ hổng cross-site scripting.

Test bắt được nó:

```ts
// lostlink-school/tests/validation.test.ts
  it('từ chối URL ảnh dùng giao thức nguy hiểm', () => {
    // `z.string().url()` sẽ cho những chuỗi này đi lọt vì chúng đúng cú pháp
    // URL. Đó là lý do dự án dùng một schema riêng, chỉ nhận https và đường dẫn
    // nội bộ dưới /uploads/.
    for (const bad of ['javascript:alert(1)', 'data:text/html,<script>', 'http://x.test/a.png']) {
      expect(itemSchema.safeParse(lostInput({ imageUrls: [bad] })).success).toBe(false)
    }
  })

  it('nhận đường dẫn nội bộ và URL https', () => {
    for (const good of ['/uploads/2026-08-abc.webp', 'https://cdn.example.com/a.webp']) {
      expect(itemSchema.safeParse(lostInput({ imageUrls: [good] })).success).toBe(true)
    }
  })

  it('chặn đường dẫn nội bộ có ".." để không thoát ra khỏi thư mục uploads', () => {
    expect(itemSchema.safeParse(lostInput({ imageUrls: ['/uploads/../../.env'] })).success).toBe(
      false,
    )
  })
```

Ba test này minh hoạ một nguyên tắc viết test cho lớp validation: **kiểm cả đầu vào ác ý, không chỉ đầu vào sai vô tình**. Một người dùng gõ nhầm sẽ cho bạn `htp://anh.jpg`; một người muốn phá sẽ cho bạn `javascript:`. Loại thứ hai mới là loại đáng viết test, vì loại thứ nhất bạn sẽ nghĩ ra ngay còn loại thứ hai thì không.

Chú ý `http://x.test/a.png` cũng nằm trong danh sách bị từ chối. Nó là URL hợp lệ, không nguy hiểm về mặt script, nhưng nó dùng HTTP thay vì HTTPS — nhúng nó vào một trang HTTPS sẽ tạo mixed content, và trình duyệt chặn. Đây là loại chi tiết mà chỉ khi viết test bạn mới bị buộc phải quyết định dứt khoát.

### Câu chuyện thứ hai: `Avatar` chép lại `initials` rồi hai bản lệch nhau

Hàm lấy chữ cái đầu của tên để làm ảnh đại diện chữ nằm ở `src/lib/utils.ts`:

```ts
// lostlink-school/src/lib/utils.ts
/** Lấy chữ cái đầu của tên để làm avatar chữ. "Trần Minh Đức" -> "TĐ". */
export function initials(name: string | null | undefined): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}
```

Bản đầu tiên của component `Avatar` không import hàm này. Nó có một bản sao ngay trong file, viết lại từ trí nhớ, và bản sao ấy xử lý tên một chữ khác đi. Kết quả: cùng một người tên "Đức", avatar ở trang cá nhân hiện `Đ` còn avatar trong danh sách tin hiện `ĐỨ`. Không có lỗi nào ném ra. Không ai để ý trong nhiều tuần, vì hai avatar ấy không bao giờ xuất hiện cạnh nhau trên cùng một màn hình.

Comment hiện tại trong file ghi lại nguyên câu chuyện đó:

```tsx
// lostlink-school/src/components/ui/primitives.tsx
/**
 * Ảnh đại diện, hoặc chữ cái đầu khi người dùng chưa có ảnh.
 *
 * Phần lấy chữ cái đầu dùng lại `initials()` ở `src/lib/utils.ts` thay vì tự
 * viết. Bản đầu tiên có một bản sao ngay trong file này, và hai bản đã lệch
 * nhau: bản ở đây cho tên một chữ ra một ký tự ("Đức" -> "Đ"), bản kia cho ra
 * hai ("ĐỨ"). Cùng một người, hai avatar khác nhau tuỳ chỗ hiển thị.
 */
```

Và test khoá hành vi lại:

```tsx
// lostlink-school/tests/components/ui.test.tsx
describe('Avatar', () => {
  it('lấy chữ cái đầu và chữ cái cuối của tên khi không có ảnh', () => {
    render(<Avatar name="Trần Minh Đức" />)
    expect(screen.getByText('TĐ')).toBeInTheDocument()
  })

  it('tên một chữ thì lấy hai ký tự đầu', () => {
    render(<Avatar name="Đức" />)
    expect(screen.getByText('ĐỨ')).toBeInTheDocument()
  })

  it('không có tên cũng không nổ', () => {
    render(<Avatar name={null} />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })

  it('có ảnh thì dùng ảnh, và alt là tên người', () => {
    render(<Avatar name="Trần Minh Đức" src="/uploads/a.webp" />)
    expect(screen.getByAltText('Trần Minh Đức')).toBeInTheDocument()
  })
})
```

Bài học không phải "hãy test avatar". Bài học là: khi cùng một quy tắc được viết ở hai chỗ, hai chỗ đó sẽ trôi xa nhau, và test là thứ phát hiện ra lúc chúng bắt đầu trôi. Cùng lỗi này còn xảy ra một lần nữa trong dự án ở chỗ khác — `prisma/seed.ts` từng chép một bản rút gọn của `text-vi.ts`, và hai bản cũng lệch nhau.

### Câu chuyện thứ ba: `formatDateTime` đặt giờ trước ngày

Hàm ghép ngày và giờ thành một chuỗi. Bản đầu viết một dòng, dùng thẳng API chuẩn:

```ts
// KHÔNG dùng cách này — chép lại để đối chiếu
return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(d)
```

Với locale `vi-VN`, dòng đó cho ra `14:35 10/08/2026`. Giờ đứng trước ngày. Không sai về mặt kỹ thuật — đó là thứ tự mà bảng dữ liệu locale quy định — nhưng không ai ở Việt Nam viết như vậy trong một danh sách đồ thất lạc. Người đọc lướt qua một cột toàn `14:35 10/08` sẽ mất một nhịp mỗi dòng để hiểu đâu là ngày.

Bản hiện tại ghép tay, và ghép theo đúng thứ tự người Việt viết:

```ts
// lostlink-school/src/lib/format.ts
export function formatDateTime(date: Date | string | number): string {
  const value = new Date(date)
  return `${formatDate(value)} ${formatTime(value)}`
}
```

Test viết bằng một câu nói rõ vì sao:

```ts
// lostlink-school/tests/format.test.ts
  it('ngày giờ đầy đủ đặt ngày trước giờ, đúng cách người Việt viết', () => {
    expect(formatDateTime(SAMPLE)).toBe('10/08/2026 14:35')
  })
```

Đây là chỗ hiếm hoi mà test bám vào một chuỗi cụ thể, và nó đúng đắn: chuỗi `'10/08/2026 14:35'` chính là đặc tả. Nếu nó đổi, đó là một thay đổi người dùng nhìn thấy, và người dùng nhìn thấy thì đáng được một test đỏ để báo.

Cùng file còn một test nữa đáng chép ra, vì nó chống lại loại lỗi khó chịu nhất trong Next.js:

```ts
// lostlink-school/tests/format.test.ts
  it('quy về múi giờ Việt Nam, không theo múi giờ của máy chạy', () => {
    // 23:30 giờ UTC ngày 09/08 là 06:30 sáng ngày 10/08 ở Việt Nam.
    expect(formatDate('2026-08-09T23:30:00Z')).toBe('10/08/2026')
  })
```

Server render trên Vercel chạy ở múi giờ UTC. Trình duyệt của học sinh chạy ở giờ Việt Nam. Nếu hàm định dạng không tự ép múi giờ, hai bên cho ra hai chuỗi khác nhau, React so sánh và ném cảnh báo hydration mismatch đỏ lòm lên console. Test này khoá việc ép múi giờ lại.

### Câu chuyện thứ tư: test rate limit phải tồn tại vì e2e tắt nó đi

Chuyện này khác ba chuyện trên. Nó không phải một lỗi được bắt, mà là một lỗ hổng trong chính bộ test.

Hệ thống giới hạn số lần đăng nhập: tám lần trong mười lăm phút, tính theo IP. Con số ấy nằm ở `src/config/site.ts`:

```ts
// lostlink-school/src/config/site.ts — trích một dòng
    auth: { limit: 8, windowMs: 15 * 60 * 1000 },
```

Hạn mức đó đúng với người thật. Một học sinh quên mật khẩu sẽ thử ba, bốn lần rồi đi hỏi bạn. Tám lần là rộng rãi.

Nó sai với máy. Bộ test end-to-end đăng nhập trong gần như mọi test, tất cả trong vài phút, tất cả từ cùng một địa chỉ `::1`. Từ lần thứ chín trở đi, mọi test đỏ hết — không phải vì hệ thống hỏng, mà vì hệ thống đang làm đúng việc của nó.

Cách xử lý là một cờ môi trường, và cờ đó chỉ có tác dụng khi không phải production:

```ts
// lostlink-school/src/lib/rate-limit.ts
function isDisabled() {
  return process.env.NODE_ENV !== 'production' && process.env.DISABLE_RATE_LIMIT === '1'
}
```

Nhưng tắt một thứ ở e2e nghĩa là e2e không còn kiểm nó nữa. Nếu chỉ dừng ở đây, rate limit sẽ là phần duy nhất của hệ thống hoàn toàn không được test, và nó lại là phần bảo vệ trang đăng nhập khỏi việc bị dò mật khẩu. Đó là lý do `tests/rate-limit.test.ts` tồn tại, và lý do ấy được ghi ngay dòng đầu file:

```ts
// lostlink-school/tests/rate-limit.test.ts — phần mở đầu
/**
 * tests/rate-limit.test.ts — test cho bộ đếm hạn mức.
 *
 * Bộ đếm này bị **tắt** khi chạy test end-to-end (`DISABLE_RATE_LIMIT=1`), vì
 * hàng chục lần đăng nhập trong vài phút từ cùng một IP sẽ chạm hạn mức và làm
 * đỏ mọi test phía sau. Đổi lại, hành vi của nó phải được kiểm ở đây — nếu
 * không, tắt ở e2e đồng nghĩa với không ai kiểm nữa.
 */
```

Nguyên tắc rút ra đáng nhớ hơn bản thân câu chuyện: **mỗi khi bạn tắt một cơ chế để test chạy được, bạn nợ một test khác kiểm chính cơ chế đó**. Nếu không trả khoản nợ ấy, bạn vừa tạo ra một vùng mù mà bộ test không biết mình có.

## 42.7 Tua thời gian và thay biến môi trường

Hai kỹ thuật của Vitest xuất hiện trong file rate limit, và cả hai giải cùng một loại bài toán: hàm phụ thuộc vào thứ nằm ngoài tầm kiểm soát của test.

Thứ nhất là thời gian. Bộ đếm dùng cửa sổ trượt: nó giữ danh sách thời điểm của những lần gọi gần đây, và mỗi lần có request mới thì bỏ những thời điểm đã ra ngoài cửa sổ rồi đếm phần còn lại. Muốn kiểm "sau khi cửa sổ trôi qua thì mở lại", bạn phải chờ hết cửa sổ. Với cấu hình thật, đó là mười lăm phút.

`vi.useFakeTimers()` thay đồng hồ của môi trường chạy bằng một đồng hồ giả mà bạn quay tay được:

```ts
// lostlink-school/tests/rate-limit.test.ts
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-08-28T09:00:00+07:00'))
})

afterEach(() => {
  vi.useRealTimers()
})
```

`beforeEach` chạy trước mỗi test trong file, `afterEach` chạy sau. Cặp này đặt đồng hồ về một thời điểm cố định trước mỗi test và trả lại đồng hồ thật sau đó. Việc trả lại là bắt buộc: quên `useRealTimers` thì các file test chạy sau sẽ thừa hưởng một đồng hồ đứng yên, và triệu chứng của lỗi đó là một test hoàn toàn không liên quan bỗng nhiên treo.

Có đồng hồ giả rồi, mười lăm phút chỉ còn một dòng:

```ts
// lostlink-school/tests/rate-limit.test.ts
  it('mở lại sau khi cửa sổ thời gian trôi qua', async () => {
    const identity = freshIdentity()
    for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('test', identity, CONFIG)
    expect((await checkRateLimit('test', identity, CONFIG)).ok).toBe(false)

    // Tua qua đúng cửa sổ. Cửa sổ trượt nên các dấu thời gian cũ rơi ra ngoài.
    vi.advanceTimersByTime(CONFIG.windowMs + 1)

    expect((await checkRateLimit('test', identity, CONFIG)).ok).toBe(true)
  })
```

Test chạy trong khoảng một mili giây và kiểm được hành vi của một khoảng thời gian một phút — hay mười lăm phút, nếu `CONFIG` dùng giá trị thật.

Chỗ này có một chi tiết thiết kế đáng dừng lại. File test đặt cấu hình riêng ở đầu:

```ts
// lostlink-school/tests/rate-limit.test.ts
const CONFIG = { limit: 3, windowMs: 60_000 }
```

Test không dùng hạn mức thật là 8 lần / 15 phút. Nó dùng 3 lần / 1 phút. Làm được như vậy vì `checkRateLimit` nhận cấu hình qua tham số chứ không đọc thẳng hằng số từ `site.ts`. Đây là một quyết định thiết kế được đưa ra **vì** test: một hàm đọc hằng số toàn cục từ bên trong thì không test được với giá trị khác, còn một hàm nhận tham số thì test được với bất kỳ giá trị nào. Trong sách vở, tính chất này gọi là **dependency injection** — đưa thứ hàm cần vào từ bên ngoài thay vì để hàm tự đi lấy — và nó là thứ phân biệt code test được với code không test được rõ hơn bất cứ thứ gì khác.

Thứ hai là biến môi trường. `isDisabled()` đọc `process.env.NODE_ENV` và `process.env.DISABLE_RATE_LIMIT`. Muốn kiểm cả hai nhánh, test phải đổi được hai biến ấy — và phải trả lại nguyên trạng sau đó, nếu không test sau sẽ chạy trong một môi trường bị bẻ:

```ts
// lostlink-school/tests/rate-limit.test.ts
describe('cờ tắt rate limit khi phát triển', () => {
  it('bỏ qua hạn mức khi DISABLE_RATE_LIMIT=1 và không phải production', async () => {
    const identity = freshIdentity()
    vi.stubEnv('DISABLE_RATE_LIMIT', '1')
    vi.stubEnv('NODE_ENV', 'test')

    for (let i = 0; i < CONFIG.limit + 5; i++) {
      const result = await enforceRateLimit('test', identity, CONFIG)
      expect(result.ok).toBe(true)
    }

    vi.unstubAllEnvs()
  })

  it('KHÔNG bỏ qua hạn mức ở production, kể cả khi cờ được bật', async () => {
    const identity = freshIdentity()
    vi.stubEnv('DISABLE_RATE_LIMIT', '1')
    vi.stubEnv('NODE_ENV', 'production')

    for (let i = 0; i < CONFIG.limit; i++) await enforceRateLimit('test', identity, CONFIG)
    await expect(enforceRateLimit('test', identity, CONFIG)).rejects.toBeInstanceOf(RateLimitError)

    vi.unstubAllEnvs()
  })
})
```

Test thứ hai đáng chú ý hơn test thứ nhất. Nó kiểm một thứ **không** được xảy ra: dù cờ bật, ở production rate limit vẫn phải hoạt động. Đây là loại test bảo vệ bạn khỏi chính mình — cụ thể là khỏi cái đêm bạn copy `.env` từ máy dev lên server thật và quên xoá một dòng.

Còn một chi tiết nhỏ trong file mà người mới hay bỏ qua:

```ts
// lostlink-school/tests/rate-limit.test.ts
/** Mỗi test dùng một khoá riêng để không đụng vào bộ đếm của test khác. */
let counter = 0
function freshIdentity() {
  counter += 1
  return `test-identity-${counter}`
}
```

Bộ đếm rate limit sống trong một `Map` toàn cục, dùng chung cho cả file test. Nếu hai test cùng dùng khoá `'user-1'`, test chạy sau sẽ thừa hưởng số lần đếm của test chạy trước, và kết quả phụ thuộc vào thứ tự chạy. `freshIdentity()` cấp cho mỗi test một khoá riêng, và nhờ vậy thứ tự chạy không còn quan trọng. Nguyên tắc chung: **mỗi test phải chạy đúng dù chạy một mình, chạy cùng nhóm, hay chạy theo thứ tự ngẫu nhiên**.

## 42.8 Test component: cái người dùng thấy, cái screen reader nghe

Test một React component khác test một hàm thuần ở chỗ nó cần một DOM — cấu trúc mà trình duyệt dựng ra từ HTML. Trong môi trường `node` không có DOM. **jsdom** là một bản DOM viết bằng JavaScript, chạy được trong Node, đủ giống thật để render component và tìm phần tử.

Nguyên tắc viết test component của dự án nằm ngay đầu file:

```tsx
// lostlink-school/tests/components/ui.test.tsx — phần mở đầu
/**
 * tests/components/ui.test.tsx — test cho bộ component nền.
 *
 * Nguyên tắc: **test cái người dùng thấy và cái trình đọc màn hình nghe**,
 * không test cách component được viết bên trong. Không có một dòng nào ở đây
 * kiểm tên class Tailwind — đổi màu một cái nút không được làm đỏ bộ test.
 *
 * Những gì đáng test ở tầng component:
 *   - nhãn có nối đúng vào ô nhập không
 *   - lỗi có được đọc lên không
 *   - trạng thái vô hiệu hoá có thật sự chặn được không
 *
 * File này chạy trong môi trường jsdom (xem `projects` ở vitest.config.ts).
 */
```

Câu "không test tên class" đáng được giải thích kỹ, vì nó là ranh giới giữa một bộ test có ích và một bộ test làm phiền. Giả sử bạn viết `expect(button.className).toContain('bg-brand-600')`. Test ấy xanh hôm nay. Tuần sau bạn đổi màu chủ đạo từ `brand-600` sang `brand-500`, một thay đổi thuần thẩm mỹ mà mọi người đều đồng ý, và test đỏ. Bạn sửa test cho khớp. Lần sau lại thế. Sau ba lần, bạn học được rằng test này chỉ báo động giả, và bạn bắt đầu bỏ qua nó — kể cả những lần nó đúng.

Test bám vào vai trò và vào chữ thì không có vấn đề đó, vì vai trò và chữ chính là hợp đồng giữa component và người dùng. Nút vẫn là nút, chữ trên nút vẫn là "Gửi tin", dù màu đổi bao nhiêu lần.

Nhìn test đầu tiên của `Field`:

```tsx
// lostlink-school/tests/components/ui.test.tsx
  it('nối nhãn vào ô nhập, nên click vào nhãn là focus vào ô', () => {
    render(
      <Field id="ten-do" label="Tên đồ vật">
        {(props) => <Input {...props} name="title" />}
      </Field>,
    )
    // getByLabelText chỉ tìm thấy khi label và input đã được nối đúng.
    expect(screen.getByLabelText('Tên đồ vật')).toBeInTheDocument()
  })
```

Một dòng khẳng định duy nhất, và nó kiểm được nhiều hơn vẻ ngoài của nó. `getByLabelText` tìm một ô nhập thông qua nhãn của nó, và nó chỉ tìm thấy khi hai phần tử đã được nối đúng bằng `htmlFor` và `id`. Nếu bạn viết nhãn và ô nhập cạnh nhau mà quên nối, giao diện trông y hệt nhưng test đỏ. Và cái nối ấy chính là thứ làm cho việc bấm vào chữ "Tên đồ vật" đặt con trỏ vào ô — một tiện ích nhỏ mà người dùng chuột dùng liên tục mà không để ý — đồng thời là thứ làm cho screen reader đọc được "Tên đồ vật, ô nhập văn bản" thay vì chỉ "ô nhập văn bản".

Test tiếp theo đi xa hơn, vào phần accessibility:

```tsx
// lostlink-school/tests/components/ui.test.tsx
  it('đánh dấu aria-invalid và nối lỗi vào ô bằng aria-describedby', () => {
    render(
      <Field id="ten-do" label="Tên đồ vật" error="Tên quá ngắn.">
        {(props) => <Input {...props} name="title" />}
      </Field>,
    )

    const input = screen.getByLabelText('Tên đồ vật')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'ten-do-error')

    const error = screen.getByRole('alert')
    expect(error).toHaveTextContent('Tên quá ngắn.')
    expect(error).toHaveAttribute('id', 'ten-do-error')
  })
```

Với người nhìn được màn hình, một ô sai có viền đỏ và dòng chữ đỏ bên dưới — đủ để hiểu. Với người dùng screen reader, viền đỏ không tồn tại. Thứ tồn tại là `aria-invalid="true"`, khiến phần mềm đọc lên "không hợp lệ" khi con trỏ vào ô, và `aria-describedby` trỏ tới `id` của dòng lỗi, khiến nó đọc luôn nội dung lỗi. Test này khẳng định đúng hai thứ đó, và nó là cách duy nhất kiểm chúng tự động — bạn không nhìn thấy chúng bằng mắt.

Một test nữa, ngắn nhưng nói lên nhiều:

```tsx
// lostlink-school/tests/components/ui.test.tsx
  it('ô bắt buộc có cả dấu sao lẫn thuộc tính required, không chỉ dấu sao', () => {
    render(
      <Field id="ho-ten" label="Họ và tên" required>
        {(props) => <Input {...props} name="contactName" />}
      </Field>,
    )
    expect(screen.getByLabelText(/Họ và tên/)).toBeRequired()
  })
```

Dấu sao đỏ cạnh nhãn là quy ước thị giác. `required` là sự thật mà trình duyệt và screen reader hiểu được. Rất dễ có cái thứ nhất mà quên cái thứ hai, vì cái thứ nhất là thứ bạn nhìn thấy khi tự kiểm. Test bắt được đúng khoảng cách giữa hai thứ đó.

> **TỪ HỆ THỐNG THẬT.** Ba test dài nhất trong `app/tests/components/ui.test.tsx` đều nói về accessibility chứ không về hình thức: nối nhãn với ô nhập, gắn `aria-invalid` và `aria-describedby` khi có lỗi, và bảo đảm `OptionCard` bọc một `<input type="radio">` thật thay vì giả lập bằng `div` — nhờ đó nó vẫn chọn được bằng bàn phím và vẫn gửi được khi submit form.

## 42.9 Coverage: đọc thế nào, và vì sao 100% không phải mục tiêu

**Coverage** — độ phủ — đo xem chạy hết bộ test thì bao nhiêu phần trăm số dòng code đã được thực thi ít nhất một lần. Chạy nó bằng:

```bash
# chạy trong thư mục lostlink-school/
npm run test:cov
```

Cấu hình nằm ở cuối `vitest.config.ts`:

```ts
// lostlink-school/vitest.config.ts — trích khối coverage
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/lib/**', 'src/server/matching/**', 'src/config/**'],
    },
```

`reporter: ['text', 'html']` cho hai dạng đầu ra: một bảng in thẳng ra terminal, và một trang web trong `coverage/index.html` mà bạn mở bằng trình duyệt để xem từng file, từng dòng, dòng nào chưa bao giờ chạy được tô đỏ.

Dòng `include` là dòng đáng bàn nhất. Nó giới hạn phép đo vào ba thư mục: `src/lib/`, `src/server/matching/`, và `src/config/`. Toàn bộ `src/app/`, `src/components/`, `src/server/actions/` không được tính vào mẫu số.

Vì sao? Vì coverage chỉ có nghĩa khi nó đo đúng thứ bạn có ý định test. Nếu để mặc định, mẫu số sẽ gồm cả trăm file trang và component mà dự án cố ý không test đơn vị — chúng được phủ bởi e2e. Con số hiện ra sẽ là một thứ như 18%, và một con số 18% thì không nói gì cả: bạn không biết nó thấp vì bạn lười hay vì phép đo sai chỗ. Thu hẹp phạm vi lại, con số bắt đầu có nghĩa: nó trả lời câu hỏi "trong những phần tôi đã quyết định phải test kỹ, còn chỗ nào chưa đụng tới?"

Cách đọc báo cáo cũng ngược với trực giác. **Đừng nhìn con số tổng. Nhìn danh sách dòng chưa được phủ.** Con số tổng dùng để so với chính nó tuần trước, không phải để so với 100%. Còn danh sách dòng đỏ mới là thứ dùng được: mở `coverage/index.html`, vào file `text-vi.ts`, tìm những dòng nền đỏ, và với mỗi dòng hỏi một câu — "dòng này chưa bao giờ chạy trong test, vậy nó có quan trọng không?"

Câu trả lời thường rơi vào ba nhóm. Nhóm thứ nhất: dòng quan trọng và tôi quên mất — viết test ngay. Nhóm thứ hai: dòng xử lý một trường hợp gần như không xảy ra, ví dụ `catch` quanh một thao tác không bao giờ ném lỗi trong thực tế — ghi nhận và bỏ qua. Nhóm thứ ba, thú vị nhất: dòng này không bao giờ chạy được — tức là code chết, và nên xoá đi.

Vì sao 100% không phải mục tiêu? Ba lý do, xếp theo mức độ nghiêm trọng.

Thứ nhất, coverage đo **dòng đã chạy**, không đo **hành vi đã được khẳng định**. Một test gọi hàm rồi không viết `expect` nào vẫn cho coverage 100% cho hàm đó. Ngược lại, một hàm nhận hai tham số có thể có 100% dòng được phủ mà chưa bao giờ được kiểm với tổ hợp tham số gây lỗi. Coverage là điều kiện cần rất yếu, không phải điều kiện đủ.

Thứ hai, những phần trăm cuối cùng đắt một cách phi lý. Từ 0 lên 70% là viết test cho những luồng chính — rẻ và có giá trị cao. Từ 90 lên 100% là viết test cho các nhánh `catch` mà bạn phải dựng ra cả một tình huống giả để chạm tới. Thời gian đó gần như luôn có chỗ dùng tốt hơn.

Thứ ba, và nguy hiểm nhất: đặt 100% làm chỉ tiêu sẽ đổi hành vi của người viết test theo hướng xấu. Người ta sẽ viết những test dễ nhất để nâng con số, chứ không phải những test khó nhất có giá trị cao nhất. Một dự án 100% coverage toàn test rỗng thì kém an toàn hơn hẳn một dự án 65% coverage với những test đúng chỗ.

> **ĐÁNH ĐỔI.** Cấu hình `include` hẹp cho một con số dễ đọc và đúng trọng tâm, nhưng nó giấu đi một sự thật: các Server Action ở `src/server/actions/` hoàn toàn không có test đơn vị, và báo cáo coverage sẽ không bao giờ nhắc bạn về chuyện đó. Nếu bạn nhận dự án này và muốn tăng mức bảo vệ, chỗ đáng thêm đầu tiên chính là chỗ đang bị `include` cắt khỏi tầm nhìn. Một cấu hình có chủ đích vẫn là một cấu hình có điểm mù, và biết điểm mù của mình nằm ở đâu quan trọng hơn là không có điểm mù.

## 42.10 TDD qua một ví dụ nhỏ: thêm một nhóm synonym

**TDD (Test-Driven Development)** là cách làm việc trong đó bạn viết test trước, xem nó đỏ, rồi mới viết code cho nó xanh. Nghe ngược đời, và với phần lớn công việc hằng ngày thì đúng là không cần. Nhưng có một loại việc mà TDD hợp một cách tự nhiên: khi bạn biết chính xác hành vi mong muốn trước khi biết cách cài đặt. Thêm một nhóm synonym vào bộ xử lý tiếng Việt là đúng loại việc đó.

Tình huống: một học sinh báo mất "cây bút mực", một học sinh khác nhặt được và ghi "bút máy". Hai mô tả không có token chung nào ngoài "but", và hệ thống chấm cặp này thấp hơn mức đáng có. Bạn muốn dạy cho nó biết hai cách gọi ấy là một.

**Bước 1 — viết test đỏ trước.** Mở `tests/text-vi.test.ts` và thêm vào nhóm `expandTokens`:

```ts
// lostlink-school/tests/text-vi.test.ts — thêm mới, chưa có trong bản hiện tại
  it('nối được bút mực và bút máy như hai cách gọi của cùng một thứ', () => {
    const lost = expandTokens(tokenize('cây bút mực màu xanh'))
    const found = expandTokens(tokenize('nhặt được bút máy'))
    const shared = [...lost].filter((token) => found.has(token))
    expect(shared.length).toBeGreaterThan(1)
  })
```

Chú ý cách viết. Nó không khẳng định `expect(lost.has('but may')).toBe(true)` — tức không nói cài đặt phải trông thế nào. Nó khẳng định quan hệ: sau khi mở rộng, hai tập token phải giao nhau ở nhiều hơn một phần tử. Cách viết ấy để ngỏ cho bạn tự do chọn cách cài đặt, và đó là một trong những lý do TDD làm ra thiết kế tốt hơn: khi viết test trước, bạn buộc phải phát biểu **cái gì**, chưa được nghĩ tới **thế nào**.

**Bước 2 — chạy và xem nó đỏ.**

```bash
# chạy trong thư mục lostlink-school/
npm run test:watch -- text-vi
```

Terminal in ra một dòng đỏ với đúng câu tiếng Việt bạn vừa viết, kèm `expected 1 to be greater than 1` hoặc tương tự. Bước này quan trọng hơn vẻ ngoài của nó: một test chưa từng đỏ là một test bạn không biết nó có thật sự kiểm gì không. Rất nhiều test vô dụng ra đời vì được viết sau khi code đã chạy, và không ai kiểm xem chúng có xanh cả khi code sai hay không.

**Bước 3 — viết code tối thiểu cho nó xanh.** Mở `src/lib/text-vi.ts`, tìm mảng `SYNONYM_GROUPS`, và sửa đúng một dòng:

```ts
// lostlink-school/src/lib/text-vi.ts — dòng hiện tại
  ['but', 'viet', 'pen', 'bút bi', 'but bi', 'but chi', 'pencil'],
```

thành:

```ts
// lostlink-school/src/lib/text-vi.ts — sau khi thêm hai cách gọi
  ['but', 'viet', 'pen', 'bút bi', 'but bi', 'but chi', 'pencil', 'but muc', 'but may'],
```

Lưu file. Vitest ở chế độ watch tự chạy lại, và dòng đỏ chuyển xanh.

Cách bảng synonym hoạt động giải thích vì sao chỉ cần thêm vào cùng một nhóm là đủ:

```ts
// lostlink-school/src/lib/text-vi.ts
/** Index ngược: token -> nhóm synonym chứa nó. Dựng một lần khi load module. */
const SYNONYM_INDEX = new Map<string, Set<string>>()
for (const group of SYNONYM_GROUPS) {
  const set = new Set(group.flatMap((phrase) => phrase.split(' ')))
  for (const phrase of group) {
    SYNONYM_INDEX.set(phrase, set)
```

Mỗi nhóm được dựng thành một `Set` chứa mọi từ đơn xuất hiện trong nhóm, rồi mọi cụm trong nhóm đều trỏ về chung `Set` ấy. Thêm `'but muc'` vào nhóm nghĩa là từ nay tra `'but muc'` sẽ trả về toàn bộ họ hàng của nó, trong đó có `'may'` từ `'but may'`.

**Bước 4 — chạy toàn bộ bộ test.** Đây là bước hay bị bỏ qua nhất, và cũng là bước duy nhất trả lời câu hỏi "tôi vừa làm hỏng cái gì khác không":

```bash
# chạy trong thư mục lostlink-school/
npm test
```

Ở ví dụ này có một rủi ro thật. Từ `'may'` giờ nằm chung nhóm với `'but'`, mà `'may'` cũng là một nửa của `'may tinh'` ở nhóm máy tính Casio. Nếu chỉ số đảo ngược gộp nhầm hai nhóm, một tin báo mất "máy tính" có thể bắt đầu ghép với một tin nhặt được "bút". Đó chính là lý do bước 4 tồn tại, và là lý do file `score.test.ts` có test `'cho điểm thấp khi khác loại đồ và mô tả không trùng gì'` — nó đứng gác đúng loại tai nạn này.

**Bước 5 — dọn lại.** Nếu test đã xanh và bạn thấy code có chỗ viết gọn hơn được, sửa bây giờ. Bộ test đang xanh là tấm lưới bảo hiểm: sửa xong chạy lại, còn xanh thì hành vi còn nguyên. Đây là chu trình đỏ–xanh–dọn, và bước "dọn" là bước duy nhất mà không có test thì bạn không dám làm.

> **DỪNG LẠI VÀ THỬ.** Làm đúng năm bước trên với một nhóm synonym khác do bạn tự chọn — ví dụ nối `'cap sac'`, `'day sac'`, `'sac du phong'`, `'charger'` thành một nhóm mới. Bắt buộc phải thấy test đỏ ở bước 2 trước khi sửa `text-vi.ts`. Sau khi xanh, chạy `npm test` đầy đủ và đọc kỹ xem có test nào ở `score.test.ts` bị ảnh hưởng không. Cả bài mất khoảng mười lăm phút.

## 42.11 Tự kiểm tra

Trả lời không nhìn lại sách. Câu nào phải mở lại, đọc lại đúng mục đó chứ đừng đọc lại cả chương.

Dự án có 140 test đơn vị và 28 test e2e. Giải thích vì sao tỷ lệ ngược lại — 28 đơn vị và 140 e2e — sẽ là một bộ test tệ hơn, nêu ít nhất hai lý do cụ thể.

Vitest 4 bỏ `environmentMatchGlobs`. Nếu bạn chép một cấu hình cũ có option này vào dự án, triệu chứng đầu tiên bạn thấy là gì, và vì sao thông báo lỗi lại không nhắc gì tới `environmentMatchGlobs`?

Trong `vitest.config.ts`, hai project `unit` và `components` khác nhau ở hai chỗ. Kể tên hai chỗ đó và nói `extends: true` có tác dụng gì.

Viết lại test sau theo triết lý "test quan hệ chứ không test con số", và giải thích bản viết lại tốt hơn ở điểm nào: `expect(scoreMatch(lost, found).score).toBe(0.8634)`.

Ba loại con số vẫn được viết cứng trong `score.test.ts` dù triết lý là tránh con số. Kể tên ba loại đó, mỗi loại một ví dụ.

`z.string().url()` chấp nhận `javascript:alert(1)`. Giải thích vì sao đó không phải lỗi của Zod, và schema thay thế trong dự án chấp nhận đúng những dạng nào.

Vì sao `checkRateLimit` nhận `{ limit, windowMs }` qua tham số thay vì đọc thẳng từ `src/config/site.ts`? Trả lời bằng một câu về testing và một câu về thiết kế.

Test `'KHÔNG bỏ qua hạn mức ở production, kể cả khi cờ được bật'` kiểm một thứ không được xảy ra. Nêu một tình huống thật trong đời sống của dự án mà test này sẽ cứu bạn.

Trong `tests/components/ui.test.tsx` không có dòng nào kiểm tên class Tailwind. Nêu hai hậu quả cụ thể nếu ai đó thêm `expect(button.className).toContain('bg-brand-600')` vào file này.

`getByLabelText('Tên đồ vật')` kiểm được nhiều hơn "có chữ Tên đồ vật trên màn hình". Nó kiểm thêm cái gì, và cái đó ảnh hưởng tới ai?

Một dự án đạt 100% coverage vẫn có thể để lọt lỗi. Cho một ví dụ cụ thể về một hàm được phủ 100% dòng mà vẫn sai.

Kể lại năm bước của chu trình TDD áp cho việc thêm một nhóm synonym, và nói rõ bước nào là bước hay bị bỏ qua nhất cùng hậu quả của việc bỏ qua nó.

## 42.12 Prompt cho chương này

Ba prompt dưới đây viết theo cấu trúc bảy phần. Dán vào một trợ lý AI bất kỳ. Phần giải thích sau mỗi prompt mới là chỗ đáng học.

### Prompt 1 — Sinh bộ test cho một hàm thuần theo triết lý test quan hệ

```text
# ROLE
Ban la mot senior engineer viet test cho du an TypeScript, quen voi Vitest 4
va voi viec test cac ham cham diem con dang duoc tinh chinh.

# CONTEXT
Du an: LostLink School, he thong bao mat do trong truong hoc.
Stack: TypeScript 5.9 strict, Vitest 4.1, chay o moi truong node.
File can test: src/server/matching/score.ts, ham `scoreMatch(lost, found)`
tra ve { score: number (0..1), components: Array<{key, raw, weight,
applicable, reason}>, highlights: string[] }.
Sau thanh phan va trong so hien tai: keyword 0.30, category 0.22,
location 0.15, color 0.13, time 0.12, brand 0.08.
Nguong goi y MATCH_MIN_SCORE = 0.42.
Khi mot thanh phan thieu du lieu, trong so cua no duoc chia lai cho cac
thanh phan con lai thay vi tinh 0 diem.

Duoi day la noi dung day du cua file can test:

<<<DAN NOI DUNG src/server/matching/score.ts VAO DAY>>>

# GOAL
Viet them mot nhom test cho truong hop CHUA duoc phu: hai tin cung loai do
va cung mau nhung o hai toa nha khac nhau, cach nhau nhieu ngay.
Ket qua cuoi cung la mot khoi code dan duoc vao cuoi tests/score.test.ts.

# CONSTRAINTS
- Vitest 4, cu phap `import { describe, expect, it } from 'vitest'`.
- KHONG duoc viet cung bat ky diem tong cu the nao (vi du toBe(0.63)).
  Chi duoc khang dinh QUAN HE: lon hon, nho hon, giam dan, bang 0, bang 1.
- Ngoai le duy nhat: nguong 0.42 va hai gia tri bien 0 va 1.
- Phai dung ham `makeItem()` da co san trong file, khong tu dinh nghia lai.
- Khong dung snapshot test.

# RULES
1. Ten moi `it()` phai la mot cau tieng Viet hoan chinh, doc len hieu ngay
   hanh vi nao dang duoc kiem.
2. Moi `it()` kiem dung MOT hanh vi; duoc dung nhieu `expect` neu chung
   cung noi ve hanh vi do.
3. Voi moi test, them mot dong comment tieng Viet giai thich VI SAO hanh vi
   nay dang duoc bao ve.
4. Neu ban thay mot truong hop can test ma khong du thong tin trong file,
   ghi ro "can bo sung thong tin" thay vi doan.

# OUTPUT
Tra ve dung mot khoi code TypeScript, dong dau tien la comment
"// lostlink-school/tests/score.test.ts — them moi".
Sau khoi code, toi da 5 dong ghi chu ngan. Khong giai thich Vitest la gi.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Co khang dinh nao bam vao mot diem tong cu the khong?
- [ ] Moi ten `it()` co doc len thanh cau tieng Viet hoan chinh khong?
- [ ] Co dung `makeItem()` co san thay vi tu tao object khong?
- [ ] Cac test co con xanh neu toi doi trong so keyword tu 0.30 sang 0.32 khong?
- [ ] Co test nao kiem hai thu cung luc khong?
```

**Vì sao prompt này viết như vậy.** Phần CONTEXT liệt kê đủ sáu trọng số và ngưỡng 0,42 vì thiếu chúng, mô hình sẽ đoán ra một thang điểm khác và sinh ra những khẳng định không bao giờ xanh. Chỗ `<<<DAN NOI DUNG ... VAO DAY>>>` là điểm mấu chốt: bạn đưa **code thật** chứ không mô tả bằng lời, vì một mô tả bằng lời luôn thiếu đúng chi tiết mà test cần chạm tới. Hai dòng đầu CONSTRAINTS là toàn bộ nội dung mục 42.5 nén lại thành luật; không có chúng, mô hình sẽ chạy hàm trong đầu, đoán ra một con số, và viết `toBe(0.63)` — đúng loại test mà chương này dành nhiều trang để bác bỏ. Dòng thứ tư trong EVALUATION biến triết lý ấy thành một phép thử cụ thể mà mô hình tự chạy được: nếu đổi một trọng số mà test đỏ thì test viết sai. Cuối cùng, RULES số 4 cho mô hình một lối thoát hợp lệ khi thiếu thông tin, thay vì buộc nó phải bịa ra một hành vi không có trong code.

### Prompt 2 — Chuyển một cấu hình Vitest 3 sang Vitest 4

```text
# ROLE
Ban la nguoi bao tri build config cho cac du an Next.js + Vitest, nam ro
nhung thay doi pha vo tuong thich giua Vitest 3 va Vitest 4.

# CONTEXT
Du an LostLink School. Next.js 16, React 19, TypeScript 5.9 strict,
Vitest 4.1.11, @vitejs/plugin-react 6.1.1, jsdom 30.
Cau truc thu muc test:
  tests/*.test.ts                  ham thuan, can moi truong node
  tests/components/**/*.test.tsx   component React, can moi truong jsdom
  tests/setup.ts                   nap matcher jest-dom, dat TZ
Alias `@/` duoc khai bao trong tsconfig.json.

Duoi day la file cau hinh hien tai cua toi, viet cho Vitest 3:

<<<DAN NOI DUNG vitest.config.ts CU VAO DAY>>>

# GOAL
Chuyen file tren sang cu phap Vitest 4 chay duoc, giu nguyen y dinh:
file test component chay trong jsdom, moi file test khac chay trong node,
va CHI mot lenh `npm test` chay ca hai nhom.

# CONSTRAINTS
- Khong duoc dung `environmentMatchGlobs` (Vitest 4 da bo).
- Khong them dependency moi ngoai nhung thu da liet ke o CONTEXT.
- Khong dung plugin doc tsconfig paths tu ben ngoai; Vite 7 da ho tro san.
- Giu nguyen `setupFiles`, va setup phai ap dung cho CA HAI moi truong.
- Coverage chi do src/lib, src/server/matching, src/config.

# RULES
1. Moi khoi cau hinh co mot dong comment tieng Viet noi ro no lam gi.
2. Voi moi option bi doi ten hoac bi bo, them mot dong comment ghi ten cu
   va ten moi, de nguoi doc lai file sau nay hieu duoc.
3. Neu mot option trong file cu khong con tuong duong o Vitest 4, noi ro
   thay vi im lang bo di.

# OUTPUT
Tra ve dung mot khoi code TypeScript, dong dau tien la comment
"// lostlink-school/vitest.config.ts". Sau do la mot bang hai cot
liet ke "option cu -> cach thay the", toi da 6 dong.
Khong kem loi dan.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Con sot `environmentMatchGlobs` o dau khong?
- [ ] `setupFiles` co ap dung cho ca hai nhom test khong?
- [ ] Pattern include cua nhom node co vo tinh bat luon file .tsx khong?
- [ ] Co them dependency nao khong co trong CONTEXT khong?
- [ ] Chay `npm test` mot lan co chay ca hai nhom khong?
```

**Vì sao prompt này viết như vậy.** Đây là loại prompt mà kiến thức của mô hình nhiều khả năng đã cũ: phần lớn tài liệu Vitest trên Internet viết cho phiên bản 3, nên nếu bạn chỉ hỏi "cấu hình Vitest cho hai môi trường", câu trả lời gần như chắc chắn sẽ có `environmentMatchGlobs`. Dòng đầu CONSTRAINTS chặn thẳng thứ đó, và dòng đầu EVALUATION bắt mô hình tự soát lại lần cuối — hai lớp cho cùng một cái bẫy, vì đây là cái bẫy tốn nhiều thời gian nhất trong cả chương. RULES số 2 phục vụ người đọc file sau này chứ không phục vụ bạn hôm nay: sáu tháng nữa khi ai đó mở `vitest.config.ts` ra và thấy `projects`, dòng comment ghi "trước đây là `environmentMatchGlobs`" tiết kiệm cho họ đúng buổi chiều mà bạn vừa mất. Và dòng thứ ba của EVALUATION nhắm vào một lỗi rất dễ mắc: pattern `tests/**/*.test.*` sẽ bắt luôn file component và cho chúng chạy trong node, tái tạo đúng lỗi mà cả cấu hình này sinh ra để tránh.

### Prompt 3 — Rà soát một file test đã viết

```text
# ROLE
Ban la nguoi review test trong mot nhom nho. Ban khong viet test moi;
ban chi tim ra nhung test se lam kho nguoi bao tri ve sau.

# CONTEXT
Du an LostLink School. Vitest 4, TypeScript strict.
Triet ly test cua nhom, da duoc chot:
  1. Test QUAN HE, khong test con so cu the — tru gia tri bien (0, 1),
     nguong san pham da chot (0.42), va bat bien toan hoc.
  2. Ten moi `it()` la mot cau tieng Viet hoan chinh.
  3. Test component kiem cai nguoi dung thay va cai screen reader nghe;
     tuyet doi khong kiem ten class CSS.
  4. Moi test phai chay dung du chay mot minh hay chay cung nhom, khong
     phu thuoc thu tu.
  5. Moi co che bi tat de test chay duoc phai co mot test khac kiem chinh
     co che do.

Duoi day la file test can review:

<<<DAN NOI DUNG FILE TEST VAO DAY>>>

# GOAL
Liet ke moi cho file nay vi pham nam nguyen tac tren, kem cach sua cu the.
Ket qua cuoi cung la mot danh sach viec can lam, xep theo muc do nghiem trong.

# CONSTRAINTS
- Chi noi ve nhung gi co that trong file duoc dan; khong suy dien ve
  nhung file khac.
- Khong de xuat doi sang thu vien test khac.
- Khong de xuat them test moi; nhiem vu la ra soat cai dang co.
- Neu mot doan trong nhu vi pham nhung that ra hop le, noi ro vi sao no
  hop le thay vi bao cao nham.

# RULES
1. Moi phat hien gom ba phan: so dong, nguyen tac bi vi pham, cach sua.
2. Xep theo ba muc: SE HONG SOM (test se do khi code khong sai),
   KHO BAO TRI, va NHO.
3. Neu file khong vi pham nguyen tac nao, noi thang la khong tim thay,
   khong bia ra van de de co gi do de bao cao.

# OUTPUT
Tra ve mot danh sach co danh so, moi muc toi da 4 dong.
Khong tra ve toan bo file da sua.
Khong kem loi dan, khong tom tat lai file.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Moi phat hien co tro toi mot so dong co that trong file khong?
- [ ] Co phat hien nao thuc ra la so thich ca nhan chu khong phai vi pham
      nguyen tac da chot khong?
- [ ] Voi moi test bam vao con so, toi da kiem xem no co roi vao ba
      ngoai le duoc phep khong?
- [ ] Co de xuat nao vuot ra ngoai pham vi "ra soat" khong?
```

**Vì sao prompt này viết như vậy.** Prompt này khác hai prompt trên ở chỗ nó không sinh code mà đánh giá code, và loại việc đó có một chế độ hỏng riêng: mô hình ngôn ngữ rất ngại trả lời "không có vấn đề gì". Nếu bạn đưa cho nó một file hoàn hảo và hỏi "có gì sai không", nó sẽ tìm ra một thứ để nói, thường là một sở thích cá nhân được trình bày như một lỗi. RULES số 3 và dòng thứ hai của EVALUATION tồn tại đúng để chống lại xu hướng đó. Phần CONTEXT liệt kê năm nguyên tắc **kèm cả ba ngoại lệ** của nguyên tắc thứ nhất, vì nếu chỉ viết "không test con số", mô hình sẽ báo cáo `expect(time.raw).toBe(1)` là vi phạm trong khi đó là một khẳng định hoàn toàn đúng đắn. Việc xếp phát hiện thành ba mức, với mức cao nhất là "test sẽ đỏ khi code không sai", phản ánh đúng thứ tự ưu tiên thật: một test báo động giả gây hại nhanh hơn một test viết xấu, vì nó dạy cả nhóm thói quen bỏ qua màu đỏ.

## 42.13 Nếu bị kẹt

`ReferenceError: document is not defined`. File test component đang chạy trong môi trường `node`. Kiểm ba thứ theo thứ tự: file có nằm trong `tests/components/` không, tên file có đuôi `.tsx` không, và `vitest.config.ts` có khối `projects` với project `components` không. Pattern `include` của project ấy là `tests/components/**/*.test.tsx` và nó khớp đúng từng ký tự.

`Cannot find module '@/lib/text-vi'`. Alias `@/` chưa được hiểu. Kiểm `resolve: { tsconfigPaths: true }` còn trong `vitest.config.ts` không, và `paths` trong `tsconfig.json` có mục `"@/*": ["./src/*"]` không. Nếu bạn vừa chép một `vitest.config.ts` từ dự án khác về, đây là dòng hay bị mất nhất.

Một test đỏ khi chạy cả bộ nhưng xanh khi chạy riêng bằng `npm test -- ten-file`. Gần như chắc chắn là phụ thuộc trạng thái dùng chung giữa các test. Trong dự án này, nguồn hay gặp nhất là bộ đếm rate limit sống trong một `Map` toàn cục — đó là lý do `tests/rate-limit.test.ts` có hàm `freshIdentity()` cấp một khoá riêng cho mỗi test. Tìm xem test của bạn có ghi vào biến nào ở phạm vi module không.

Một test hoàn toàn không liên quan bỗng treo và Vitest báo timeout. Kiểm xem file nào đó có gọi `vi.useFakeTimers()` mà quên `vi.useRealTimers()` trong `afterEach` không. Đồng hồ giả rò rỉ sang file sau, và mọi thứ chờ thời gian sẽ đứng yên vĩnh viễn.

Test dùng `expect(...).rejects` không đỏ dù hàm ném lỗi. Thiếu `await` trước `expect`. Với hàm async, viết `await expect(fn()).rejects.toBeInstanceOf(RateLimitError)` — không có `await`, khẳng định trả về một Promise mà không ai chờ, và test kết thúc trước khi biết kết quả.

`npm run test:cov` báo lỗi thiếu `@vitest/coverage-v8`. Provider coverage là một gói riêng, không đi kèm Vitest. Cài bằng `npm i -D @vitest/coverage-v8`, và nhớ để version khớp với version Vitest — hai gói này phải cùng dòng phiên bản.

Test `format` xanh trên máy bạn, đỏ trên máy bạn cùng nhóm. Múi giờ khác nhau. Kiểm `tests/setup.ts` có dòng `process.env.TZ = 'Asia/Ho_Chi_Minh'` không, và `setupFiles` trong `vitest.config.ts` có trỏ tới đúng file đó không. Nếu bạn thêm project mới mà quên `extends: true`, project đó sẽ không nạp setup và mất luôn dòng cố định múi giờ.

Bạn sửa `SYNONYM_GROUPS` và bỗng nhiên bốn test ở `score.test.ts` đỏ. Đây là bộ test đang làm đúng việc của nó. Đọc tên test đỏ để biết cặp nào bị ảnh hưởng, rồi quyết định: hoặc nhóm synonym mới quá rộng và cần tách nhỏ, hoặc hành vi mới là đúng và test cũ cần cập nhật. Đừng sửa test trước khi hiểu vì sao nó đỏ — đó là lối mòn dẫn tới một bộ test không còn bảo vệ gì.

Nếu vẫn không gỡ ra được, có một cách luôn gỡ ra được: xoá bớt cho tới khi chạy được. Tạo một file `tests/tam.test.ts` chỉ có đúng một test `expect(1 + 1).toBe(2)`. Nếu nó cũng đỏ, vấn đề nằm ở cấu hình chứ không ở code của bạn, và bạn vừa thu hẹp phạm vi tìm kiếm từ cả dự án xuống còn một file.

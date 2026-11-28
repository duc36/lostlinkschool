# Chương 43 — Test end-to-end với Playwright

> **Sau chương này bạn làm được gì**
> - Cài Playwright vào dự án, tải trình duyệt về, và chạy 56 test end-to-end bằng một lệnh duy nhất từ máy trống
> - Đọc hiểu từng dòng `playwright.config.ts` thật, gồm cả lý do bộ test phải tắt rate limit và vì sao việc tắt đó an toàn
> - Viết selector theo vai trò và theo chữ người dùng đọc được, thay vì theo class — và hiểu vì sao cách đó bắt luôn lỗi accessibility
> - Nhận ra strict mode của Playwright đang báo gì khi nó nói một selector khớp nhiều phần tử, và sửa đúng cách thay vì dán `.first()` bừa
> - Dùng bốn kỹ thuật chống test bấp bênh, và biết `test.describe.serial` giải quyết loại kịch bản nào
> - Mở `--ui` để xem lại từng bước, và đọc trace của một test đỏ để tìm ra nó kẹt ở đâu
>
> **Bạn cần có trước:** Chương 42 (test đơn vị), một thư mục `lostlink-school/` chạy được bằng `npm run dev`, database đã có dữ liệu mẫu bằng `npm run db:seed`.  **Thời gian ước lượng:** 180 phút

Bộ test đơn vị ở chương trước xanh hết. 140 test, bốn giây, không một dòng đỏ. `text-vi.ts` cắt token đúng, `scoreMatch` chấm điểm đúng, `itemSchema` chặn đúng những URL cần chặn, `Field` nối nhãn vào ô nhập đúng.

Và trang `/bao-mat` vẫn không gửi được tin.

Không phải vì hàm nào sai. Vì nút "Tiếp tục" ở bước ba nằm dưới một khối bản đồ có `z-index` cao hơn, nên trên màn hình điện thoại nó bị che mất một nửa và bấm vào chỗ nhìn thấy thì trúng cái bản đồ. Mỗi mảnh của hệ thống đều đúng; chỗ hỏng nằm ở khoảng giữa các mảnh, và khoảng giữa thì không có hàm nào để test.

Đây là lý do tồn tại của **test end-to-end** — test mở một trình duyệt thật, bấm những nút thật, và kiểm cái người dùng thật nhìn thấy. Nó không biết gì về hàm của bạn. Nó chỉ biết mở `/bao-mat`, gõ vào ô có nhãn "Bạn mất món gì?", bấm "Tiếp tục" năm lần, và kiểm xem cuối cùng có tới được trang chi tiết của tin vừa đăng không. Nếu có thứ gì trên đường đi hỏng — Server Action, database, một dòng CSS, hay thứ tự các bước — nó đỏ.

Cái giá là tốc độ. Một test đơn vị chạy trong hai mili giây; một test end-to-end chạy trong vài giây tới vài chục giây. Chênh lệch cỡ một nghìn lần. Đó là lý do dự án này có 142 test đơn vị và chỉ 28 kịch bản end-to-end, và là lý do mỗi kịch bản trong số 28 ấy phải xứng đáng với chỗ nó chiếm. Con số Playwright in ra là **56**, vì mỗi kịch bản chạy hai lần: một lần trên trình duyệt máy tính, một lần trên màn hình điện thoại.

## 43.1 Cài Playwright và chạy lần đầu

**Playwright** là bộ công cụ điều khiển trình duyệt bằng code. Bạn viết `await page.getByRole('button', { name: 'Đăng nhập' }).click()`, nó mở Chrome thật, tìm cái nút thật, và bấm thật.

Gói đã có sẵn trong dự án:

```json
// lostlink-school/package.json — trích devDependencies
    "@playwright/test": "1.62.1",
```

Nhưng cài gói chưa đủ. Playwright cần bản trình duyệt riêng của nó — không dùng Chrome bạn đang mở, vì phiên bản Chrome trên máy bạn khác máy bạn cùng nhóm, và một bộ test đổi kết quả theo phiên bản trình duyệt của từng người là một bộ test không dùng được. Tải bản riêng ấy bằng:

```bash
# chạy trong thư mục lostlink-school/
npx playwright install chromium
```

Lệnh này tải về một bản Chromium khoảng vài trăm megabyte và đặt nó ở thư mục cache dùng chung của Playwright, ngoài dự án. Chạy một lần cho mỗi máy, không phải mỗi dự án. Nếu bạn muốn cả Firefox và Safari, bỏ chữ `chromium` đi và nó tải cả ba; dự án này chỉ dùng Chromium nên tải một cái là đủ.

> **GÕ GÌ, GÕ Ở ĐÂU.** Cả chương này gõ trong **PowerShell**, đứng ở thư mục gốc dự án `lostlink-school/` — thư mục có `package.json` và `playwright.config.ts`. Trước khi chạy `npm run e2e` lần đầu, phải có Docker Desktop đang chạy và database đã có dữ liệu mẫu: gõ `npm run db:up` rồi `npm run db:seed`. Bộ test dùng tài khoản trong dữ liệu mẫu, nên database trống thì mọi test đăng nhập đỏ hết.

Hai lệnh chạy test đã nằm sẵn trong `package.json`:

```json
// lostlink-school/package.json — trích scripts
    "e2e": "playwright test",
    "e2e:ui": "playwright test --ui",
```

Gõ `npm run e2e`. Nếu mọi thứ đúng, sau khoảng một tới hai phút bạn thấy một danh sách dài các dòng có dấu tích và một dòng tổng kết. Nếu có gì đỏ, đọc tiếp tới mục 43.10 rồi quay lại.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng bạn thuê một người đến cửa hàng của mình mỗi sáng và làm đúng một danh sách việc: mở cửa, bật đèn, thử máy tính tiền bằng một hoá đơn giả, gọi thử vào số điện thoại ghi trên biển hiệu, rồi ghi lại chỗ nào không như mong đợi. Người ấy không biết gì về cách bạn lắp điện hay cách bạn ghi sổ; họ chỉ đi lại và bấm thử đúng như một khách hàng. Playwright là người đó, và danh sách việc là những file trong thư mục `e2e/`.

## 43.2 Đọc `playwright.config.ts` thật

File cấu hình của dự án dài hơn một trang, và mỗi khối trong đó tương ứng với một bài học phải trả giá mới có. Đây là toàn bộ nó:

```ts
// lostlink-school/playwright.config.ts
/**
 * playwright.config.ts — cấu hình test end-to-end.
 *
 * Test e2e mở một trình duyệt thật, bấm những nút thật, và kiểm cái người dùng
 * thật nhìn thấy. Nó chậm hơn test đơn vị hàng trăm lần, nên số lượng phải ít
 * và mỗi test phải kiểm một luồng có giá trị.
 *
 * `webServer` bảo Playwright tự khởi động `npm run dev` trước khi chạy test,
 * và tự tắt sau khi xong. Nhờ vậy `npm run e2e` chạy được từ máy trống, không
 * cần nhớ mở server ở một cửa sổ khác.
 */

import { defineConfig, devices } from '@playwright/test'

const PORT = 3000
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  // Mỗi file test chạy song song với file khác, nhưng các test trong cùng file
  // chạy tuần tự — vì chúng dùng chung một database.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],

  use: {
    baseURL: BASE_URL,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    // Chỉ giữ lại dấu vết khi test đỏ. Giữ mọi lần chạy sẽ đầy ổ đĩa rất nhanh.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Một project mobile để bắt những lỗi chỉ xuất hiện ở màn hình nhỏ —
    // menu che nút, chữ tràn, vùng chạm quá bé.
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],

  webServer: {
    command: 'npm run dev',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      // Bộ test đăng nhập hàng chục lần trong vài phút từ cùng một IP. Hạn mức
      // 8 lần / 15 phút — đúng với người thật — sẽ làm đỏ mọi test sau lần thứ
      // tám. Cờ này chỉ có tác dụng khi NODE_ENV khác 'production'.
      DISABLE_RATE_LIMIT: '1',
    },
  },
})
```

### `webServer` — vì sao không cần nhớ mở server trước

Khối cuối cùng là khối làm thay đổi trải nghiệm nhiều nhất. Không có nó, quy trình chạy test là: mở một cửa sổ terminal, gõ `npm run dev`, chờ nó lên, mở cửa sổ thứ hai, gõ `npm run e2e`, và nhớ tắt cửa sổ thứ nhất khi xong. Bốn bước phải nhớ, và bước cuối thì ai cũng quên.

Với `webServer`, Playwright tự làm hết: nó chạy `npm run dev`, chờ tới khi `http://localhost:3000` trả lời, chạy test, rồi tắt server. Một lệnh, từ máy trống.

`reuseExistingServer: !process.env.CI` là một tiện ích nhỏ đáng giá, và cũng là một cái bẫy — mục dưới kể chuyện nó cắn thật. Trên máy bạn, nếu đã có server chạy sẵn ở cổng 3000, Playwright dùng luôn cái đó thay vì khởi động cái mới, tiết kiệm ba mươi giây mỗi lần chạy trong lúc bạn đang vừa sửa code vừa chạy test. Trên CI thì `process.env.CI` được đặt, nên nó luôn khởi động server mới, vì trên CI không có gì bảo chứng cái server đang chạy là bản code hiện tại.

`stdout: 'ignore'` và `stderr: 'pipe'` chia luồng log của Next.js: bỏ qua phần in bình thường (nếu không, mỗi lần chạy test bạn sẽ thấy hàng trăm dòng `GET /tin 200`), nhưng giữ lại phần lỗi. Khi server không lên được, dòng lỗi thật sẽ hiện ra thay vì một thông báo timeout trống rỗng.

### `DISABLE_RATE_LIMIT` — và vì sao tắt nó không phải gian lận

Đây là chi tiết mà nếu không giải thích, người đọc code sẽ nghi ngờ đúng chỗ.

Hệ thống giới hạn tám lần đăng nhập trong mười lăm phút, tính theo địa chỉ IP. Con số ấy đúng với người thật: một học sinh quên mật khẩu thử ba, bốn lần rồi đi hỏi bạn.

Bộ test thì khác hẳn. Ba file e2e đều bắt đầu bằng đăng nhập, và file thứ ba đăng nhập năm lần với ba tài khoản khác nhau. Cộng cả hai project chromium và mobile, tổng số lần đăng nhập trong một lần chạy `npm run e2e` vượt xa con số tám. Và tất cả đến từ cùng một địa chỉ: `::1`, tức localhost. Từ lần thứ chín trở đi, hệ thống làm đúng việc của nó và từ chối — rồi mọi test còn lại đỏ hết.

Cách xử lý là một cờ môi trường tắt được rate limit khi chạy test. Nhưng cách cài đặt của cờ ấy mới là phần quan trọng:

```ts
// lostlink-school/src/lib/rate-limit.ts
async function isDisabled() {
  if (process.env.NODE_ENV === 'production') return false
  if (process.env.DISABLE_RATE_LIMIT === '1') return true

  // `next/headers` chỉ tồn tại bên trong một request của Next. Import động và
  // bọc try/catch để hàm này vẫn gọi được từ test đơn vị chạy trên Node thuần.
  try {
    const { headers } = await import('next/headers')
    return (await headers()).get('x-e2e-no-rate-limit') === '1'
  } catch {
    return false
  }
}
```

Đọc từ trên xuống. Dòng đầu là dòng quan trọng nhất: ở production, hàm trả `false` ngay và không đọc gì thêm. Nghĩa là nếu ai đó lỡ tay copy cả file `.env` từ máy dev lên server thật, dòng `DISABLE_RATE_LIMIT=1` trong đó vẫn hoàn toàn vô hại — và người ngoài có gửi header kia lên cũng vậy. Một công tắc nguy hiểm phải **tự nó** từ chối bật ở nơi nguy hiểm, chứ không dựa vào việc không ai bật nhầm.

Hai dòng sau là hai đường tắt hạn mức, và đường thứ hai tồn tại vì đường thứ nhất có một lỗ đã cắn thật một lần. Câu chuyện đáng kể lại vì nó dạy một cách nghĩ dùng được ở nhiều chỗ khác.

Buổi chạy hôm ấy đỏ năm test, tất cả với cùng một thông báo: *không tìm thấy nút "Menu tài khoản"*. Nút đó nằm ở thanh đầu trang sau khi đăng nhập, nên thông báo nghĩa là đăng nhập thất bại — nhưng đăng nhập bằng tay thì bình thường, và đúng những test ấy chạy riêng lẻ cũng xanh. Nguyên nhân thật: lúc đó có sẵn một `npm run dev` mở ở cửa sổ terminal khác. `reuseExistingServer` làm đúng việc của nó và dùng luôn server ấy — mà server ấy được khởi động bằng tay, **không** kèm `DISABLE_RATE_LIMIT`. Biến môi trường trong `playwright.config.ts` chỉ tới được server nào do chính Playwright khởi động.

Cách chữa đầu tiên nghĩ ra là cho test chạy ở một cổng khác, 3100 chẳng hạn. Không được: Next.js 16 từ chối chạy hai dev server trong cùng một thư mục, và nó in ra hẳn số PID của server đang chạy kèm lệnh để tắt.

Cách chữa đúng nằm ở chỗ khác. Vấn đề là dấu hiệu "đang chạy test" được gắn vào **server**; nếu gắn nó vào **request** thì nó đúng bất kể server do ai khởi động. Playwright đặt một header cho mọi request nó gửi đi:

```ts
// lostlink-school/playwright.config.ts
  use: {
    // ...
    extraHTTPHeaders: { 'x-e2e-no-rate-limit': '1' },
  },
```

> **CHẾ ĐỘ HỎNG.** Loại lỗi này — triệu chứng ở chỗ A, nguyên nhân ở chỗ B, và cùng một test chạy riêng thì xanh — là loại tốn thời gian nhất. Có một câu hỏi cắt ngắn nó rất nhanh: *"cái gì khác nhau giữa lần chạy xanh và lần chạy đỏ?"* Ở đây câu trả lời không nằm trong code, không nằm trong test, mà nằm trong một cửa sổ terminal mở từ nửa tiếng trước. Khi hai lần chạy cùng một lệnh cho hai kết quả khác nhau, thứ khác nhau nằm ở **môi trường**, và đó là chỗ nên tìm trước.

Còn một nửa nữa của lập luận, đã nói ở Chương 42 nhưng đáng nhắc lại vì nó là nguyên tắc chung: tắt một cơ chế ở e2e nghĩa là e2e không kiểm nó nữa, nên phải có chỗ khác kiểm. Chỗ đó là `tests/rate-limit.test.ts` với mười hai test, trong đó có đúng một test kiểm điều kiện `NODE_ENV !== 'production'`:

```ts
// lostlink-school/tests/rate-limit.test.ts
  it('KHÔNG bỏ qua hạn mức ở production, kể cả khi cờ được bật', async () => {
    const identity = freshIdentity()
    vi.stubEnv('DISABLE_RATE_LIMIT', '1')
    vi.stubEnv('NODE_ENV', 'production')

    for (let i = 0; i < CONFIG.limit; i++) await enforceRateLimit('test', identity, CONFIG)
    await expect(enforceRateLimit('test', identity, CONFIG)).rejects.toBeInstanceOf(RateLimitError)

    vi.unstubAllEnvs()
  })
```

> **ĐÁNH ĐỔI.** Tắt rate limit ở e2e đổi lấy một bộ test chạy được, và cái giá là bộ e2e không còn kiểm được hành vi "chặn khi vượt hạn mức" trong ngữ cảnh thật của trang đăng nhập. Test đơn vị lấp được phần logic, nhưng không lấp được phần nối: nếu ai đó quên gọi `enforceRateLimit` trong `signInAction`, cả hai tầng test đều xanh. Muốn bịt hẳn khoảng trống ấy thì cần một test e2e riêng chạy với cờ tắt đi, ở một file riêng, với một tài khoản riêng — dự án này chưa làm, và đó là một khoảng trống có thật chứ không phải một chi tiết bị bỏ quên.

### `fullyParallel: false` và `workers: 1`

Mặc định Playwright chạy nhiều test cùng lúc để nhanh hơn. Dự án này tắt hẳn tính năng đó, và lý do nằm ở dòng comment ngay trên: các test dùng chung một database.

Hãy hình dung hai test chạy song song. Test A đăng một tin nhặt được rồi kiểm danh sách có bao nhiêu tin. Test B cũng đăng một tin. Con số mà test A đọc được phụ thuộc vào việc test B đã kịp ghi hay chưa — và điều đó thay đổi theo từng lần chạy. Kết quả là một test lúc xanh lúc đỏ mà không ai tìm ra nguyên nhân.

Có cách làm đúng hơn: mỗi worker một database riêng, dựng lại trước mỗi lần chạy. Cách ấy cho tốc độ cao và không đụng nhau. Nó cũng phức tạp hơn hẳn — phải sinh tên database động, chạy migration cho từng cái, dọn sau khi xong. Với 56 test chạy trong khoảng ba phút, đánh đổi hợp lý là chọn cách đơn giản và chấp nhận chậm.

### `timeout`, `retries` và ba dòng trong `use`

`timeout: 45_000` là hạn cho mỗi test: quá 45 giây mà chưa xong thì Playwright bỏ cuộc và báo đỏ. `expect: { timeout: 10_000 }` là hạn cho mỗi khẳng định: `await expect(x).toBeVisible()` sẽ thử đi thử lại trong tối đa mười giây trước khi kết luận là không thấy. Hai con số này lớn hơn mặc định vì Next.js ở chế độ dev biên dịch từng trang lần đầu có người mở, và lần biên dịch đầu tiên của một trang nặng có thể mất vài giây.

`retries: process.env.CI ? 1 : 0` cho mỗi test đỏ một lần chạy lại trên CI, không chạy lại trên máy bạn. Lý do phân biệt: trên máy bạn, một test đỏ là thứ bạn muốn thấy ngay để sửa; chạy lại tự động chỉ làm bạn mất thời gian chờ và có khi che mất vấn đề. Trên CI, mạng chập chờn và máy chia sẻ tài nguyên nên tỷ lệ đỏ ngẫu nhiên cao hơn, và một lần chạy lại lọc bớt nhiễu.

Ba dòng trong `use` cấu hình chính trình duyệt: `locale: 'vi-VN'` và `timezoneId: 'Asia/Ho_Chi_Minh'` làm trình duyệt trong test hành xử như trình duyệt của một học sinh Việt Nam. Không có hai dòng đó, `Intl.DateTimeFormat` trong trình duyệt sẽ dùng locale mặc định của hệ điều hành, và mọi test kiểm chuỗi ngày tháng sẽ đỏ trên máy cài Windows tiếng Anh.

`trace: 'on-first-retry'` là dòng bạn sẽ biết ơn ở mục 43.10. Trace là một bản ghi đầy đủ mọi thứ xảy ra trong test: từng thao tác, ảnh chụp DOM tại mỗi bước, log console, request mạng. Nó rất nặng, nên chỉ ghi khi test đỏ và được chạy lại — tức đúng lúc bạn cần nó.

### Hai project: chromium và mobile

```ts
// lostlink-school/playwright.config.ts — trích khối projects
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Một project mobile để bắt những lỗi chỉ xuất hiện ở màn hình nhỏ —
    // menu che nút, chữ tràn, vùng chạm quá bé.
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
```

Mỗi project chạy **toàn bộ** thư mục `e2e/` một lần. Với 28 test viết ra, con số thật sự chạy là 56 lần. `devices['Pixel 7']` là một bộ cấu hình sẵn: kích thước màn hình, tỷ lệ điểm ảnh, user agent, và quan trọng nhất là `isMobile: true` cùng `hasTouch: true` — hai cờ khiến trang render đúng như trên điện thoại.

Với LostLink School, project mobile không phải trang trí. Phần lớn học sinh mở hệ thống này bằng điện thoại, ngay tại chỗ vừa nhặt được đồ. Và giao diện mobile có một khác biệt cấu trúc mà test phải biết: thanh điều hướng gập lại sau một nút menu. Test viết cho desktop sẽ không tìm thấy liên kết "Bản đồ" trên mobile, vì nó nằm trong menu đang đóng. Cách xử lý nằm ngay trong file test:

```ts
// lostlink-school/e2e/01-cong-khai.spec.ts
  test('có đủ liên kết điều hướng chính', async ({ page, isMobile }) => {
    await page.goto('/')
    if (isMobile) {
      await page.getByRole('button', { name: 'Mở menu' }).click()
    }
    for (const label of ['Danh sách đồ', 'Bản đồ', 'Thống kê', 'Bảng vàng']) {
      await expect(page.getByRole('link', { name: label }).first()).toBeVisible()
    }
  })
```

`isMobile` là một biến Playwright đưa vào test, lấy từ cấu hình project đang chạy. Một test, hai hành vi, và cả hai đều đúng với người dùng tương ứng.

## 43.3 Selector theo vai trò, không theo class

Đây là quy tắc quan trọng nhất của cả chương, và nó được ghi ngay đầu file e2e đầu tiên:

```ts
// lostlink-school/e2e/01-cong-khai.spec.ts — phần mở đầu
/**
 * e2e/01-cong-khai.spec.ts — những trang ai cũng vào được.
 *
 * Quy tắc chọn selector trong toàn bộ bộ e2e: **tìm phần tử theo vai trò và
 * theo chữ người dùng đọc được**, không theo class hay id.
 *
 *   getByRole('link', { name: 'Bản đồ' })   -> bền, và mô tả đúng cái người dùng thấy
 *   locator('.glass-hover > a:nth-child(3)') -> hỏng ngay lần sửa CSS đầu tiên
 *
 * Cách thứ nhất còn có tác dụng phụ rất đáng giá: nếu không tìm được phần tử
 * theo vai trò, thường là vì phần tử đó cũng không dùng được bằng bàn phím
 * hoặc trình đọc màn hình. Test e2e viết đúng cách sẽ bắt luôn lỗi accessibility.
 */
```

**Selector** là cách bạn nói cho Playwright biết phần tử nào trên trang cần thao tác. Có nhiều cách nói, và chúng khác nhau về độ bền một cách rất rõ rệt.

Cách thứ nhất, theo cấu trúc CSS: `locator('.glass-hover > a:nth-child(3)')`. Nó nói "liên kết thứ ba nằm trong một khối có class `glass-hover`". Câu này đúng hôm nay và sai vào ngày bạn thêm một liên kết mới, đổi tên class, hay bọc thêm một `div` ở giữa. Không lần nào trong ba lần ấy là một thay đổi về hành vi, nhưng cả ba đều làm test đỏ.

Cách thứ hai, theo vai trò: `getByRole('link', { name: 'Bản đồ' })`. Nó nói "cái liên kết mà người dùng đọc thấy chữ Bản đồ". Câu này chỉ sai khi liên kết ấy thật sự biến mất hoặc đổi chữ — tức là đúng lúc hành vi thay đổi thật.

**Vai trò (role)** là khái niệm đến từ chuẩn accessibility: mỗi phần tử trên trang có một vai trò cho biết nó là loại thứ gì với người dùng — `button`, `link`, `heading`, `textbox`, `searchbox`, `alert`, `dialog`, `radio`, `option`. Thẻ HTML chuẩn tự có vai trò: `<button>` có role `button`, `<a href>` có role `link`, `<h1>` có role `heading` với `level: 1`. Đó chính là bộ từ vựng mà screen reader dùng để mô tả trang cho người khiếm thị.

Và đây là chỗ hai thứ tưởng như không liên quan gặp nhau. Nếu bạn dựng một cái nút bằng `<div onClick={...}>` với vài dòng CSS cho nó trông giống nút, mắt người thấy một cái nút, nhưng `getByRole('button')` không tìm thấy gì. Cùng lúc đó, screen reader cũng không thấy nút nào, và người dùng bàn phím không Tab tới được nó. **Test không tìm thấy phần tử theo vai trò gần như luôn đồng nghĩa với việc phần tử đó cũng không dùng được bằng bàn phím.**

Nói cách khác, bạn không phải chọn giữa viết test và làm accessibility. Viết test đúng cách buộc bạn làm accessibility, vì test chỉ chạy được khi trang đã dùng đúng thẻ và đúng nhãn.

> **TỪ HỆ THỐNG THẬT.** Chính quy tắc này đã phát hiện ra rằng **bảy trang trong dự án không có thẻ `<h1>` nào**. Không ai nhìn thấy bằng mắt, vì chúng đều có một dòng chữ to đậm ở đầu trang trông y hệt tiêu đề — chỉ là nó được viết bằng `<div>` với `text-3xl font-bold` thay vì `<h1>`. Test bắt được vì `page.getByRole('heading', { level: 1 })` không tìm thấy gì. Với người dùng screen reader, bảy trang đó không có tiêu đề: lệnh "nhảy tới tiêu đề chính" — thao tác đầu tiên mà hầu hết người dùng screen reader làm khi mở một trang lạ — không đi tới đâu cả. Đoạn code bắt được nó nằm ở `app/e2e/01-cong-khai.spec.ts`:

```ts
// lostlink-school/e2e/01-cong-khai.spec.ts
test.describe('Các trang còn lại', () => {
  const routes: Array<[string, RegExp]> = [
    ['/ban-do', /Đồ hay thất lạc ở đâu trong trường/],
    ['/thong-ke', /Con số thay cho cảm tính/],
    ['/bang-vang', /Trả lại đồ là một việc đáng được nhìn thấy/],
    ['/khao-sat', /Bạn hay mất gì ở trường/],
    ['/quet-qr', /Quét mã QR tại chỗ/],
    ['/gioi-thieu', /LostLink School là gì/],
    ['/huong-dan', /Hướng dẫn sử dụng/],
    ['/quy-dinh', /Quy định nhận lại đồ/],
    ['/rieng-tu', /Dữ liệu và quyền riêng tư/],
  ]

  for (const [route, headingPattern] of routes) {
    test(`${route} mở được và có tiêu đề đúng`, async ({ page }) => {
      const response = await page.goto(route)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(headingPattern)
    })
  }
})
```

Đoạn này đáng học vì hai lý do ngoài chuyện `<h1>`. Thứ nhất, nó dùng một vòng `for` để sinh chín test từ một bảng dữ liệu — chín test độc lập, mỗi test có tên riêng ghi rõ đường dẫn, nên khi một trang hỏng bạn biết ngay trang nào mà không phải đọc log. Viết chín khối `test(...)` gần giống hệt nhau sẽ dài gấp năm và khó thêm trang mới. Thứ hai, nó kiểm cả `response?.status()` — mã trạng thái HTTP. Một trang trả về 500 nhưng vẫn render được khung có thể qua mặt phép kiểm tiêu đề; kiểm mã trạng thái thì không.

## 43.4 Đọc file e2e đầu tiên: những trang ai cũng vào được

File `01-cong-khai.spec.ts` phủ phần hệ thống mà khách vãng lai thấy được. Nó không cần đăng nhập, nên nó chạy nhanh nhất và là chỗ tốt để làm quen với cấu trúc một file test.

```ts
// lostlink-school/e2e/01-cong-khai.spec.ts
test.describe('Trang chủ', () => {
  test('hiện tiêu đề, số liệu sống và hai nút hành động chính', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/LostLink School/)

    // Tiêu đề bị tách thành từng từ bởi hiệu ứng SplitText, nên kiểm theo
    // heading cấp 1 chứ không kiểm chuỗi liền.
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toContainText('Mất đồ hôm nay')

    await expect(page.getByRole('link', { name: /Tôi bị mất đồ/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Tôi nhặt được đồ/ }).first()).toBeVisible()

    // Số liệu phải là số thật đọc từ database, không phải chỗ trống.
    await expect(page.getByText(/Đang tìm\s+\d+\s+món đồ ngay lúc này/)).toBeVisible()
  })
})
```

Ba chi tiết đáng dừng lại.

Dòng comment về `SplitText` ghi lại một cái bẫy thật. Tiêu đề trang chủ có hiệu ứng chữ hiện dần từng từ, và cách cài đặt của hiệu ứng đó là bọc mỗi từ trong một `<span>` riêng. Nghĩa là trong DOM, câu "Mất đồ hôm nay" không tồn tại như một chuỗi liền — nó là bảy `<span>` cạnh nhau. `getByText('Mất đồ hôm nay')` sẽ không tìm thấy gì. Nhưng `getByRole('heading', { level: 1 })` tìm được cái `<h1>` bao ngoài, và `toContainText` gộp nội dung văn bản của mọi phần tử con lại trước khi so. Bài học: khi một selector theo chữ không tìm thấy thứ bạn nhìn rõ trên màn hình, nghi ngờ chuyện chữ đó bị tách nhỏ trong DOM.

Khẳng định cuối cùng dùng regex `/Đang tìm\s+\d+\s+món đồ ngay lúc này/`. Nó không kiểm con số cụ thể, vì con số ấy đọc từ database và thay đổi mỗi khi có tin mới. Nó kiểm rằng **có một con số ở đó**. Đây là biến thể của triết lý "test quan hệ, không test con số" ở Chương 42, áp cho tầng giao diện: cái đáng khẳng định là chỗ đó hiện một con số thật chứ không phải chuỗi rỗng hay chữ `NaN`.

Còn nhóm test về quyền riêng tư thì kiểm một thứ **không** được xuất hiện:

```ts
// lostlink-school/e2e/01-cong-khai.spec.ts
  test('che số điện thoại với người chưa đăng nhập', async ({ page }) => {
    await page.goto('/tin/F002')

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bình giữ nhiệt')

    // Số bị che có dạng 0933***578. Không được có số 10 chữ số liền nhau.
    const contact = page.getByText(/\*\*\*/).first()
    await expect(contact).toBeVisible()

    const body = await page.locator('body').innerText()
    expect(body).not.toMatch(/\b0\d{9}\b/)
  })
```

Hai dòng cuối là loại khẳng định mạnh nhất trong cả bộ test. Chúng lấy toàn bộ chữ trên trang và khẳng định không có chuỗi nào trông giống số điện thoại Việt Nam đầy đủ. Không phải "ô liên hệ đã che" mà là "không chỗ nào trên trang này lộ số". Nếu ai đó vô tình thêm một dòng debug in số điện thoại ở footer, hay một thuộc tính `title` chứa số đầy đủ, test này đỏ.

Kiểu khẳng định phủ định như vậy đắt hơn khẳng định khẳng định — nó quét cả trang thay vì một phần tử — nên chỉ nên dùng cho những thứ có hậu quả thật. Số điện thoại của học sinh là một trong số đó.

> **DỪNG LẠI VÀ THỬ.** Mở `src/app/(app)/tin/[publicId]/page.tsx`, tìm chỗ hiển thị số liên hệ, tạm thời bỏ hàm che đi để nó in ra số đầy đủ, rồi chạy `npx playwright test 01-cong-khai --project=chromium`. Đọc thông báo lỗi: nó cho bạn thấy chính xác chuỗi nào trên trang đã khớp mẫu số điện thoại. Sau đó hoàn tác thay đổi. Bài này mất năm phút và cho bạn cảm giác rất rõ về việc một lớp bảo vệ được canh gác như thế nào.

## 43.5 Strict mode: ba lần nó bắt được selector mơ hồ

Playwright có một quy tắc khiến người mới bực mình trong tuần đầu và biết ơn từ tháng thứ hai: nếu một selector khớp **nhiều hơn một** phần tử, thao tác trên nó là lỗi. Không phải "lấy cái đầu tiên", không phải cảnh báo — lỗi thẳng, kèm thông báo liệt kê tất cả các phần tử đã khớp.

Lý do rất thực dụng. Một selector khớp ba phần tử nghĩa là bạn không biết chắc mình đang thao tác lên cái nào. Nếu Playwright im lặng lấy cái đầu, test sẽ xanh hôm nay và một ngày nào đó thứ tự đổi, nó bấm nhầm cái khác, và bạn nhận về một lỗi hoàn toàn khó hiểu. Strict mode buộc bạn quyết định ngay từ lúc viết.

Trong dự án này, strict mode đã bắt được ba selector mơ hồ, và cả ba đều dạy một chuyện khác nhau.

### Lần thứ nhất: `getByRole('alert')` khớp cả phần tử của Next.js

Test kiểm rằng đăng nhập sai mật khẩu thì hiện thông báo lỗi. Bản đầu viết:

```ts
// KHÔNG dùng được — chép lại để đối chiếu
const alert = page.getByRole('alert')
await expect(alert).toContainText('Email hoặc mật khẩu không đúng')
```

Strict mode báo hai phần tử khớp. Phần tử thứ nhất là thẻ `<p role="alert">` của form — đúng thứ cần tìm. Phần tử thứ hai là `#__next-route-announcer__`, một `<div role="alert">` mà Next.js tự chèn vào mọi trang để thông báo cho screen reader biết vừa chuyển sang trang nào. Nó luôn có mặt, luôn rỗng hoặc chứa tên trang, và nó không phải thứ bạn quan tâm.

Cách sửa được ghi kèm nguyên nhân:

```ts
// lostlink-school/e2e/02-bao-tin.spec.ts
    // `getByRole('alert')` cũng khớp phần tử thông báo chuyển trang mà Next.js
    // tự chèn (`#__next-route-announcer__`). Thu hẹp về đúng thẻ <p> của form.
    const alert = page.locator('p[role="alert"]')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('Email hoặc mật khẩu không đúng')
    // Không được lộ thông tin "email này có tồn tại".
    await expect(alert).not.toContainText('không tồn tại')
```

Đây là một trong số ít chỗ trong bộ test dùng selector CSS thay vì vai trò, và nó hợp lý: vấn đề không phải vai trò sai, mà là vai trò `alert` bị dùng bởi hai thứ khác nhau trên cùng một trang, một trong hai nằm ngoài tầm kiểm soát của bạn. Thu hẹp bằng tên thẻ là cách ít mong manh nhất còn lại.

Chú ý dòng cuối: nó khẳng định thông báo lỗi **không** nói "email không tồn tại". Đây là một yêu cầu bảo mật, không phải yêu cầu giao diện. Nếu trang đăng nhập phân biệt "sai mật khẩu" với "email không tồn tại", ai đó có thể dùng chính trang ấy để dò xem những email nào đã đăng ký trong trường.

### Lần thứ hai: `getByText('Đã nộp văn phòng')` khớp cả đoạn dẫn

Ở bước bốn của form báo nhặt được có một khối chọn "Món đồ đang ở đâu?" với ba lựa chọn, trong đó có "Đã nộp văn phòng". Test cần bấm vào lựa chọn ấy. Bản đầu viết `page.getByText('Đã nộp văn phòng').click()`.

Strict mode báo nhiều phần tử khớp, vì cụm chữ ấy xuất hiện ở ba chỗ trên cùng trang: nhãn của lựa chọn, một đoạn dẫn giải thích bên trên nói học sinh nên nộp đồ về văn phòng, và bước "Kiểm lại" ở cuối form — bước này vẫn nằm trong DOM, chỉ bị ẩn bằng CSS.

Cách sửa trong file test đi theo hướng khác hẳn: thay vì tìm theo chữ, tìm theo cấu trúc dữ liệu của form.

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
    // Bước 4 của tin nhặt được có thêm khối "Món đồ đang ở đâu?".
    // Ô radio thật bị ẩn bằng `sr-only` để thẻ bao ngoài đóng vai nút bấm.
    // Bấm vào chính thẻ đó, đúng như người dùng làm.
    await page.locator('label:has(input[name="storageState"][value="AT_OFFICE"])').click()
```

Selector này nói: "cái `<label>` có chứa một `<input>` tên `storageState` giá trị `AT_OFFICE`". Nó bám vào tên field và giá trị enum — hai thứ là hợp đồng dữ liệu thật sự, ổn định hơn nhiều so với chữ hiển thị, vì đổi chữ trên giao diện là chuyện thường còn đổi giá trị enum thì kéo theo cả migration database.

Vì sao phải bấm vào `<label>` chứ không bấm vào chính `<input>`? Vì ô radio thật bị ẩn bằng class `sr-only` — nó vẫn tồn tại và vẫn nhận được focus bàn phím, nhưng không nhìn thấy được, và Playwright từ chối click vào phần tử không nhìn thấy. Thẻ `<label>` bao ngoài mới là thứ người dùng nhìn thấy và bấm vào. Cấu trúc ấy được test đơn vị bảo vệ ở tầng component:

```tsx
// lostlink-school/tests/components/ui.test.tsx
describe('OptionCard', () => {
  it('bọc một radio thật, nên vẫn chọn được bằng bàn phím và vẫn gửi được', () => {
    render(
      <OptionCard checked>
        <input
          type="radio"
          name="storageState"
          value="AT_OFFICE"
          defaultChecked
          className="sr-only"
        />
        <span>Đã nộp văn phòng</span>
      </OptionCard>,
    )
    const radio = screen.getByRole('radio')
    expect(radio).toBeChecked()
    expect(radio).toHaveAttribute('name', 'storageState')
  })
})
```

### Lần thứ ba: `getByText(/Đã đăng tin/)` khớp cả toast

Sau khi gửi tin thành công, hệ thống chuyển sang trang chi tiết và hiện lời chúc mừng ở hai chỗ: một băng chữ trên trang, và một toast — hộp thông báo nhỏ trượt ra ở góc màn hình rồi tự biến mất. Cả hai đều chứa chữ "Đã đăng tin".

Ở đây strict mode báo đúng nhưng cách sửa lại khác hai lần trước: không có phần tử nào sai cả. Cả hai đều là kết quả đúng của việc gửi tin, và test chỉ cần một trong hai để khẳng định việc gửi đã thành công.

```ts
// lostlink-school/e2e/02-bao-tin.spec.ts
    // `.first()` vì cùng câu này xuất hiện hai chỗ: băng chúc mừng trên trang,
    // và toast góc màn hình. Cả hai đều đúng, chỉ cần một cái để khẳng định.
    await expect(page.getByText(/Đã đăng tin/).first()).toBeVisible()
```

Ba lần, ba cách sửa khác nhau, và đó chính là điều đáng học. `.first()` là công cụ hợp lệ, nhưng chỉ khi bạn đã xác định được vì sao có nhiều phần tử và kết luận rằng lấy cái đầu là đúng. Dán `.first()` vào mọi selector đỏ để cho qua chuyện là cách nhanh nhất biến strict mode từ một tính năng thành một phiền toái — bạn giữ được màu xanh và mất đúng cái mà màu xanh đáng lẽ bảo đảm.

> **CHẾ ĐỘ HỎNG.** Thông báo `strict mode violation: locator(...) resolved to 3 elements` kèm danh sách ba phần tử và đoạn HTML của mỗi cái. Đọc danh sách đó trước khi làm bất cứ điều gì khác, vì nó nói chính xác vấn đề. Ba cách sửa theo thứ tự nên thử: (1) thu hẹp phạm vi tìm bằng cách tìm bên trong một vùng — `page.getByRole('dialog').getByRole('button', ...)`; (2) đổi sang một selector bám vào dữ liệu ổn định hơn, như tên field hoặc giá trị enum; (3) dùng `.first()` — chỉ khi bạn đã đọc danh sách và biết chắc mọi phần tử khớp đều tương đương.

## 43.6 Kịch bản nhiều bước và `test.describe.serial`

File `02-bao-tin.spec.ts` test luồng quan trọng nhất của sản phẩm: đăng nhập rồi đi hết năm bước của form báo mất đồ. Nó bắt đầu bằng một hàm dùng lại:

```ts
// lostlink-school/e2e/02-bao-tin.spec.ts
const ACCOUNT = { email: 'duc@lostlink.school', password: 'lostlink123' }

async function signIn(page: Page) {
  await page.goto('/dang-nhap')
  await page.getByLabel('Email').fill(ACCOUNT.email)
  await page.getByLabel('Mật khẩu').fill(ACCOUNT.password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  // Đăng nhập xong thì header đổi: nút đăng nhập biến mất, avatar hiện ra.
  await expect(page.getByRole('button', { name: 'Menu tài khoản' })).toBeVisible({
    timeout: 20_000,
  })
}
```

Dòng cuối là dòng quan trọng nhất và cũng là dòng người mới hay bỏ sót. Sau khi bấm "Đăng nhập", trình duyệt gửi request, server kiểm mật khẩu, đặt cookie, và chuyển trang. Quá trình đó mất từ vài trăm mili giây tới vài giây. Nếu hàm `signIn` trả về ngay sau `click()`, dòng lệnh tiếp theo trong test sẽ chạy khi trang còn chưa đăng nhập xong, và nó đỏ với một thông báo hoàn toàn không liên quan tới đăng nhập.

Cách chống lại là **chờ một dấu hiệu quan sát được rằng việc đã xong**. Ở đây dấu hiệu ấy là nút "Menu tài khoản" trên header — nút chỉ tồn tại khi đã đăng nhập. Đây là mẫu chung cho mọi thao tác bất đồng bộ trong e2e: sau mỗi hành động đổi trạng thái, chờ đúng thứ chứng minh trạng thái đã đổi.

`getByLabel('Email')` thì minh hoạ lại quy tắc mục 43.3 ở dạng khác: nó tìm ô nhập thông qua nhãn của nó, và chỉ tìm thấy khi nhãn đã được nối đúng vào ô. Chính selector này là thứ bảo đảm form đăng nhập dùng được với screen reader — và nó cũng là selector được test đơn vị `ui.test.tsx` bảo vệ ở tầng component.

Phần thân của test đi qua năm bước, và cách nó kiểm giữa các bước đáng chép ra:

```ts
// lostlink-school/e2e/02-bao-tin.spec.ts
    const stamp = Date.now().toString().slice(-6)
    const title = `Máy tính Casio kiểm thử ${stamp}`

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
```

Biến `stamp` lấy sáu chữ số cuối của thời điểm hiện tại và gắn vào tiêu đề. Mỗi lần chạy test tạo một tin với tiêu đề khác nhau. Điều này giải một bài toán rất thật: bộ test ghi vào database dev, và nếu mọi lần chạy đều tạo tin cùng tên, sau mười lần chạy bạn có mười tin trùng tên và mọi selector tìm theo tiêu đề đều rơi vào strict mode violation.

Dòng `await expect(page.getByText('Bước 2 / 5')).toBeVisible()` sau mỗi lần bấm là một khẳng định trung gian. Nó không kiểm kết quả cuối cùng; nó kiểm rằng ta đã tới đúng chỗ. Giá trị của nó lộ ra khi test đỏ, và lý do được ghi thẳng trong file thứ ba:

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
    // Khẳng định số bước sau mỗi lần bấm. Không có những dòng này, khi test đỏ
    // ta chỉ biết "nút cuối không bấm được" mà không biết nó kẹt ở bước nào.
```

Không có khẳng định trung gian, một test dài mười lăm thao tác chỉ cho bạn một thông tin khi đỏ: thao tác cuối cùng thất bại. Có chúng, bạn biết chính xác nó đi được tới bước ba rồi dừng.

### `test.describe.serial` cho kịch bản trải qua nhiều vai

File thứ ba là file dài nhất và chậm nhất, và nó test đúng thứ mà cả hệ thống tồn tại vì nó: một món đồ đi từ tay người nhặt về tay chủ.

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts — phần mở đầu
/**
 * e2e/03-quy-trinh-tra-do.spec.ts — luồng nhận lại đồ, từ đầu tới lúc bàn giao.
 *
 * Test này chạy qua bốn vai khác nhau trong một kịch bản:
 *
 *   1. học sinh B đăng tin nhặt được một món đồ
 *   2. học sinh A thấy tin, gửi yêu cầu nhận kèm câu trả lời xác minh
 *   3. giám thị mở yêu cầu, duyệt, và nhận được mã bàn giao sáu số
 *   4. giám thị nhập mã, hệ thống đánh dấu món đồ đã trả
 *
 * Đây là test dài nhất và chậm nhất trong bộ. Nó xứng đáng tồn tại vì nó là
 * đường đi mà nếu hỏng thì cả hệ thống mất lý do tồn tại — và vì nó đi qua
 * đúng những chỗ mà test đơn vị không với tới được: chuyển trang, session của
 * hai người khác nhau, và một máy trạng thái trải trên nhiều request.
 *
 * `test.describe.serial` bắt các test chạy đúng thứ tự và dừng cả nhóm khi một
 * bước hỏng — vì bước sau vô nghĩa nếu bước trước chưa xong.
 */
```

Câu hỏi thiết kế ở đây: viết kịch bản bốn vai này thành **một** test dài, hay thành **năm** test nối tiếp?

Một test dài thì đơn giản về mặt trạng thái nhưng khủng khiếp khi đỏ: bạn nhận về một dòng báo lỗi cho một test kéo dài bốn mươi giây và phải đọc trace để biết nó chết ở đâu.

Năm test riêng thì mỗi test có tên riêng, và khi đỏ bạn biết ngay giai đoạn nào hỏng. Nhưng chúng không độc lập: test thứ hai cần món đồ mà test thứ nhất vừa tạo. Playwright mặc định coi mỗi test là độc lập, có thể chạy riêng lẻ và theo thứ tự bất kỳ.

`test.describe.serial` là lối ra cho đúng tình huống này. Nó nói với Playwright: nhóm test này chạy theo thứ tự khai báo, dùng chung ngữ cảnh, và nếu một test đỏ thì bỏ qua toàn bộ các test còn lại trong nhóm. Vế cuối rất đáng giá: nếu bước đăng tin hỏng, bốn bước sau chắc chắn cũng hỏng, và bốn dòng đỏ thừa chỉ làm bạn khó tìm ra dòng đỏ thật.

Trạng thái được truyền giữa các test qua biến ở phạm vi nhóm:

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
test.describe.serial('Từ lúc nhặt được tới lúc trả xong', () => {
  let itemUrl = ''
  let claimUrl = ''
  let handoverCode = ''
```

Ba biến này được test thứ nhất ghi vào và các test sau đọc ra. `itemUrl` là đường dẫn của món đồ vừa đăng, `claimUrl` là đường dẫn yêu cầu nhận, `handoverCode` là mã sáu số mà hệ thống sinh ra khi giám thị duyệt.

Đoạn lấy mã bàn giao minh hoạ một kỹ thuật khác:

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
    await page.getByRole('button', { name: 'Duyệt và sinh mã bàn giao' }).click()

    const codeBox = page.getByText(/^\d{6}$/).first()
    await expect(codeBox).toBeVisible({ timeout: 20_000 })
    handoverCode = (await codeBox.innerText()).trim()
    expect(handoverCode).toMatch(/^\d{6}$/)
```

Test không biết trước mã là gì — nó được sinh ngẫu nhiên. Nên nó tìm phần tử theo **hình dạng** của nội dung: một phần tử mà toàn bộ chữ trong đó là đúng sáu chữ số. Regex có `^` và `$` nên nó không khớp một đoạn dài có chứa sáu chữ số ở giữa. Rồi nó đọc nội dung ra biến để test sau dùng.

Và test cuối cùng của nhóm kiểm cả nhánh sai lẫn nhánh đúng, theo đúng thứ tự đó:

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
    // Mã sai: hệ thống phải từ chối, và KHÔNG được đánh dấu đã trả.
    const wrongCode = handoverCode === '000000' ? '111111' : '000000'
    await codeInput.fill(wrongCode)
    await page.getByRole('button', { name: 'Xác nhận đã trao đồ' }).click()
    await expect(page.getByText(/Mã bàn giao không đúng/)).toBeVisible({ timeout: 20_000 })

    // Mã đúng: hoàn tất.
    await codeInput.fill(handoverCode)
    await page.getByRole('button', { name: 'Xác nhận đã trao đồ' }).click()
    await expect(page.getByText('Đã bàn giao xong')).toBeVisible({ timeout: 20_000 })
```

Dòng tính `wrongCode` trông thừa nhưng không thừa: nếu mã thật tình cờ là `000000` thì việc nhập `000000` làm "mã sai" sẽ khiến hệ thống chấp nhận, và test đỏ với một lý do không ai đoán ra được. Xác suất một phần triệu, mỗi lần chạy. Với một bộ test chạy vài trăm lần trong đời dự án, những xác suất kiểu này là nguồn gốc của những lần đỏ ngẫu nhiên khiến người ta mất niềm tin vào cả bộ test.

## 43.7 Bốn kỹ thuật chống test bấp bênh

**Test bấp bênh (flaky test)** là test lúc xanh lúc đỏ với cùng một bản code. Nó là loại test tệ nhất — tệ hơn cả không có test — vì nó dạy cả nhóm một thói quen chết người: thấy đỏ thì chạy lại. Sau vài tuần, không ai còn phân biệt được đỏ thật với đỏ nhiễu.

Nguyên nhân gốc gần như luôn là một: test và ứng dụng chạy trên hai đồng hồ khác nhau. Test gửi lệnh theo tốc độ của CPU; ứng dụng phản hồi theo tốc độ của mạng, database, và trình biên dịch. Bốn kỹ thuật dưới đây đều là các cách khác nhau để đồng bộ hai đồng hồ ấy.

**Thứ nhất: chờ điều kiện, không chờ thời gian.** Đây là kỹ thuật quan trọng nhất và cũng là chỗ Playwright làm tốt nhất. Mọi khẳng định dạng `await expect(x).toBeVisible()` đều **tự thử lại** cho tới khi đúng hoặc hết timeout. Nghĩa là bạn không bao giờ phải viết "chờ hai giây rồi kiểm".

```ts
// KHÔNG viết thế này
await page.waitForTimeout(2000)
await expect(page.getByText('Đã bàn giao xong')).toBeVisible()
```

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts — cách đúng
await expect(page.getByText('Đã bàn giao xong')).toBeVisible({ timeout: 20_000 })
```

Cách thứ nhất luôn tốn đúng hai giây, và vẫn đỏ khi máy chậm hơn hai giây. Cách thứ hai trả về ngay khi phần tử xuất hiện — thường sau vài trăm mili giây — và chỉ chờ tới hai mươi giây trong trường hợp xấu nhất. Nhanh hơn và chắc hơn cùng lúc. Trong toàn bộ ba file e2e của dự án không có một lời gọi `waitForTimeout` nào.

**Thứ hai: dữ liệu riêng cho mỗi lần chạy.** Kỹ thuật `stamp` ở mục trước. Mọi tin do test tạo ra đều mang sáu chữ số riêng, nên chúng không bao giờ đụng nhau và không bao giờ đụng dữ liệu mẫu:

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
const STAMP = Date.now().toString().slice(-6)
const ITEM_TITLE = `Bình giữ nhiệt kiểm thử ${STAMP}`
```

**Thứ ba: khoanh vùng tìm kiếm.** Khi một trang có nhiều khu vực giống nhau, tìm trong toàn trang là mời gọi rắc rối. Playwright cho phép tìm bên trong một phần tử, và test của form báo mất dùng đúng cách đó:

```ts
// lostlink-school/e2e/02-bao-tin.spec.ts
    // Khoanh vùng vào đúng khối xem trước. Nếu tìm trên cả trang, chữ sẽ khớp
    // nhầm với bước "Kiểm lại" — bước đó vẫn nằm trong DOM, chỉ bị ẩn bằng CSS.
    const preview = page.getByRole('complementary', { name: 'Xem trước tin' })

    await expect(preview.getByText('Tên món đồ sẽ hiện ở đây')).toBeVisible()

    await page.getByLabel('Bạn mất món gì?').fill('Bình nước màu xanh')
    await expect(preview.getByText('Tên món đồ sẽ hiện ở đây')).toHaveCount(0)
    await expect(preview.getByText('Bình nước màu xanh')).toBeVisible()
```

Dòng comment chỉ ra một cái bẫy mà ai làm form nhiều bước cũng gặp: các bước không hiển thị vẫn nằm trong DOM. Chúng bị ẩn bằng CSS, nên `getByText` tìm thấy chúng còn mắt người thì không. Khoanh vùng vào khối `complementary` — vai trò của thẻ `<aside>` — giải quyết dứt điểm.

Chú ý `toHaveCount(0)` thay vì `not.toBeVisible()`. Hai khẳng định này khác nhau: `toHaveCount(0)` nói phần tử không tồn tại, còn `not.toBeVisible()` nói nó có thể tồn tại nhưng bị ẩn. Ở đây chữ giữ chỗ bị thay hẳn chứ không bị ẩn, nên `toHaveCount(0)` mới là khẳng định đúng.

**Thứ tư: đếm động thay vì viết cứng số lượng.** Trong hộp thoại gửi yêu cầu nhận đồ, số câu hỏi xác minh thay đổi theo loại đồ. Test không đoán, nó đếm:

```ts
// lostlink-school/e2e/03-quy-trinh-tra-do.spec.ts
    // Trả lời hết các câu xác minh. Số câu thay đổi theo loại đồ, nên đếm
    // động thay vì viết cứng.
    const answers = dialog.getByRole('textbox')
    const count = await answers.count()
    for (let i = 0; i < count; i++) {
      await answers.nth(i).fill(`Câu trả lời kiểm thử số ${i + 1} cho phiên ${STAMP}.`)
    }
```

Viết cứng `for (let i = 0; i < 3; i++)` sẽ xanh cho tới ngày ai đó thêm một câu hỏi cho loại đồ này, và khi đó test đỏ với thông báo "nút Gửi yêu cầu bị disabled" — một triệu chứng cách xa nguyên nhân đủ để tốn nửa buổi.

> **ĐÁNH ĐỔI.** Bốn kỹ thuật trên đều đổi một chút tường minh lấy độ bền. Đếm động nghĩa là test không còn khẳng định "phải có đúng ba câu hỏi" — nếu một ngày nào đó lỗi khiến hệ thống sinh ra không câu hỏi nào, vòng lặp chạy không lần nào và test vẫn xanh. Muốn giữ cả hai, thêm một dòng `expect(count).toBeGreaterThan(0)` trước vòng lặp. Nguyên tắc chung: khi bạn nới lỏng một khẳng định để chống bấp bênh, hãy hỏi xem việc nới lỏng ấy có mở ra một cửa cho lỗi đi qua không.

## 43.8 Chạy `--ui`: xem lại từng bước

Đọc code test là một chuyện; nhìn nó chạy là chuyện khác. Playwright có một giao diện dành riêng cho việc đó:

```bash
# chạy trong thư mục lostlink-school/
npm run e2e:ui
```

Một cửa sổ mở ra, chia làm ba phần. Bên trái là cây thư mục test: ba file, các nhóm `describe`, từng test một, mỗi cái có một ô tích để chọn chạy. Ở giữa là danh sách các bước của test đang chọn — mỗi dòng là một thao tác, kèm thời gian nó tốn. Bên phải là ảnh chụp trang tại thời điểm của bước đang chọn.

Ba việc mà giao diện này làm tốt hơn hẳn dòng lệnh:

**Chạy đúng một test.** Bấm vào tên test, bấm nút chạy. Không phải nhớ cú pháp lọc, không phải chờ 55 test còn lại. Khi đang sửa một test đỏ, vòng lặp sửa–chạy–xem rút xuống còn vài giây.

**Đi ngược thời gian.** Bấm vào bất kỳ bước nào trong danh sách giữa, khung bên phải hiện trang **tại đúng thời điểm đó**. Đây không phải ảnh chụp màn hình mà là DOM thật được dựng lại — bạn mở được Inspector, xem được cấu trúc, tìm được phần tử. Với một test đỏ ở bước bảy, bạn bấm vào bước sáu và nhìn tận mắt trang lúc ấy trông thế nào.

**Chế độ watch.** Bật ô "Watch" ở góc, và mỗi lần bạn lưu file test, nó tự chạy lại. Kết hợp với việc chạy đúng một test, đây là cách viết test nhanh nhất.

Có một tính năng nữa đáng biết: **Pick locator**. Bấm nút ấy rồi rê chuột lên ảnh trang bên phải, Playwright hiện ra selector mà nó đề xuất cho phần tử dưới con trỏ. Nó gợi ý theo đúng thứ tự ưu tiên của mục 43.3 — vai trò trước, chữ sau, CSS cuối cùng. Khi bạn không biết gọi tên một phần tử thế nào, đây là chỗ hỏi.

> **DỪNG LẠI VÀ THỬ.** Chạy `npm run e2e:ui`. Trong cây bên trái, mở file `02-bao-tin.spec.ts`, chọn đúng test `'đi hết năm bước và tin xuất hiện trên trang chi tiết'`, và chạy nó. Khi xong, bấm lần lượt qua từng bước ở danh sách giữa và xem form biến đổi qua năm bước. Sau đó bật Pick locator, rê lên nút "Tiếp tục" ở bước ba, và so selector Playwright gợi ý với selector đang viết trong file. Mười phút, và bạn sẽ hiểu bộ test này rõ hơn đọc code nửa tiếng.

## 43.9 Đọc trace khi test đỏ

Trên máy bạn, `retries: 0` nên trace không được ghi. Muốn có nó cho một lần chạy, thêm cờ:

```bash
# chạy trong thư mục lostlink-school/
npx playwright test 03-quy-trinh-tra-do --project=chromium --trace on
```

Khi test đỏ, Playwright ghi một file `trace.zip` trong thư mục `test-results/` và in ra đường dẫn kèm lệnh mở nó:

```bash
# chạy trong thư mục lostlink-school/
npx playwright show-trace test-results/<ten-thu-muc>/trace.zip
```

Giao diện trace giống `--ui` nhưng dành cho một lần chạy đã kết thúc, và nó có thêm vài thứ. Trên cùng là một dải thời gian với ảnh chụp liên tiếp — kéo con trỏ qua đó bạn thấy trang biến đổi như xem một đoạn phim. Bên dưới là danh sách thao tác với bước đỏ được đánh dấu. Ba tab ở dưới cùng: Console cho log của trang, Network cho mọi request kèm mã trạng thái và nội dung, và Source cho dòng code test đang chạy.

Quy trình đọc trace khi gặp một test đỏ lạ, theo thứ tự:

Trước hết, tìm bước đỏ và nhìn ảnh chụp **ngay trước** nó. Trong phần lớn trường hợp, câu trả lời nằm ở đó: hộp thoại chưa mở, trang còn đang loading, một overlay che mất nút. Ảnh chụp trước bước đỏ trả lời câu hỏi "lúc đó trang đang ở trạng thái nào".

Nếu ảnh trông đúng như mong đợi, mở tab Console. Một exception JavaScript trong trang sẽ làm React ngừng cập nhật giao diện, và triệu chứng là "bấm nút mà không có gì xảy ra". Lỗi ấy không hiện trên màn hình nhưng hiện ở Console.

Nếu Console sạch, mở tab Network và tìm request tương ứng với thao tác vừa rồi. Một Server Action trả về 500 sẽ hiện ở đây kèm nội dung phản hồi, và nội dung đó thường chứa nguyên thông báo lỗi từ server — đôi khi là cả stack trace.

Cuối cùng, nếu ba bước trên đều không ra, đọc lại chính selector. Bấm vào bước đỏ, Playwright hiện selector đầy đủ và danh sách phần tử nó tìm thấy. Nếu danh sách rỗng, dùng Pick locator trên ảnh chụp để xem phần tử thật có selector nào.

> **CHẾ ĐỘ HỎNG.** Ba lỗi hay gặp nhất khi chạy `npm run e2e` lần đầu, kèm cách nhận ra. Thứ nhất, mọi test đỏ với `net::ERR_CONNECTION_REFUSED`: server không lên được. Xem dòng lỗi mà `stderr: 'pipe'` in ra — thường là cổng 3000 đang bị chiếm, hoặc `DATABASE_URL` sai nên Next.js chết lúc khởi động. Thứ hai, các test đăng nhập đỏ với `Email hoặc mật khẩu không đúng`: database chưa có dữ liệu mẫu. Chạy `npm run db:seed`. Thứ ba, `Executable doesn't exist at ...chromium...`: chưa chạy `npx playwright install chromium`, hoặc bạn vừa nâng version `@playwright/test` mà quên tải lại bản trình duyệt tương ứng — mỗi version Playwright đi với một version Chromium riêng.

## 43.10 Tự kiểm tra

Trả lời không nhìn lại sách. Câu nào phải mở lại, đọc lại đúng mục đó.

Nêu ba loại lỗi mà 140 test đơn vị ở Chương 42 không thể bắt được nhưng 28 test e2e bắt được. Với mỗi loại, cho một ví dụ cụ thể trong LostLink School.

Khối `webServer` trong `playwright.config.ts` làm gì? Giải thích `reuseExistingServer: !process.env.CI` bằng một câu cho máy của bạn và một câu cho CI.

Vì sao bộ e2e phải đặt `DISABLE_RATE_LIMIT: '1'`? Nêu con số hạn mức thật, và giải thích vì sao việc tắt cờ này ở e2e không tạo ra lỗ hổng ở production.

`fullyParallel: false` và `workers: 1` làm bộ test chạy chậm hơn. Nêu lý do dự án vẫn chọn cấu hình đó, và mô tả cách làm thay thế cho phép chạy song song.

So sánh `locator('.glass-hover > a:nth-child(3)')` với `getByRole('link', { name: 'Bản đồ' })` ở ba khía cạnh: cái gì làm chúng đỏ, chúng mô tả gì, và chúng phát hiện thêm được lỗi loại nào.

Bộ test phát hiện bảy trang không có `<h1>`. Giải thích cơ chế: dòng code nào bắt được, và vì sao mắt thường không thấy.

Kể ba lần strict mode bắt được selector mơ hồ trong dự án này, và nói rõ ba cách sửa khác nhau đã được dùng. Vì sao không sửa cả ba bằng `.first()`?

`await page.waitForTimeout(2000)` và `await expect(x).toBeVisible({ timeout: 20_000 })` — cái nào chậm hơn trong trường hợp bình thường, cái nào chắc chắn hơn khi máy chậm, và vì sao?

`test.describe.serial` khác gì `test.describe` thường? Nêu hai tính chất nó thêm vào, và giải thích vì sao file `03-quy-trinh-tra-do.spec.ts` cần cả hai.

Trong test bàn giao có dòng `const wrongCode = handoverCode === '000000' ? '111111' : '000000'`. Nêu tình huống chính xác mà dòng này cứu bạn, và ước lượng nó xảy ra với xác suất bao nhiêu.

Bạn nhận một test đỏ với thông báo "bấm nút Gửi yêu cầu nhưng hộp thoại không đóng". Kể bốn bước đọc trace theo đúng thứ tự, và nói mỗi bước trả lời câu hỏi gì.

## 43.11 Prompt cho chương này

### Prompt 1 — Viết một test e2e mới theo quy ước của dự án

```text
# ROLE
Ban la mot senior engineer viet test end-to-end bang Playwright, quen voi
viec chon selector theo vai tro va voi strict mode.

# CONTEXT
Du an: LostLink School, he thong bao mat do trong truong hoc.
Stack: Next.js 16 App Router, React 19, Playwright 1.62, TypeScript strict.
Cau hinh: baseURL http://localhost:3000, locale vi-VN,
hai project la chromium va mobile (Pixel 7), workers: 1.
Bien `isMobile` co san trong moi test.
Rate limit da duoc tat bang DISABLE_RATE_LIMIT=1 trong webServer.env.
Tai khoan seed: duc@lostlink.school / lostlink123 (hoc sinh),
giamthi@lostlink.school / lostlink123 (giam thi). Mat khau chung lostlink123.

Duoi day la mot file test da co trong du an, dung lam mau ve giong va
ve quy uoc:

<<<DAN NOI DUNG e2e/01-cong-khai.spec.ts VAO DAY>>>

Trang can test moi: /thong-ke — trang thong ke, co bieu do va nut
"Xuat CSV" tro toi /api/export. Trang nay AI CUNG VAO DUOC.

# GOAL
Viet mot file test moi e2e/04-thong-ke.spec.ts kiem: trang mo duoc,
co dung mot heading cap 1, bieu do render ra phan tu chu khong phai o trong,
va nut Xuat CSV ton tai va tro dung duong dan.

# CONSTRAINTS
- Chi dung getByRole, getByLabel, getByText. KHONG dung selector CSS
  tru khi da giai thich vi sao vai tro khong du.
- KHONG dung page.waitForTimeout o bat ky dau.
- Moi test phai chay dung tren CA HAI project chromium va mobile;
  neu giao dien khac nhau, dung bien `isMobile` de re nhanh.
- Khong tao du lieu moi trong database.
- Khong dung test.describe.serial vi cac test nay doc lap.

# RULES
1. Ten moi `test()` la mot cau tieng Viet hoan chinh mo ta hanh vi.
2. Voi moi selector co the roi vao strict mode violation, them mot dong
   comment tieng Viet noi ro vi sao ban thu hep nhu vay.
3. Neu mot khang dinh can cho doi, dung `await expect(...)` co timeout
   thay vi cho thoi gian cung.
4. Neu ban khong chac mot phan tu co vai tro nao, noi ro thay vi doan.

# OUTPUT
Tra ve dung mot khoi code TypeScript, dong dau tien la comment
"// lostlink-school/e2e/04-thong-ke.spec.ts".
Sau khoi code, toi da 5 dong ghi chu. Khong giai thich Playwright la gi.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Con selector CSS nao khong kem giai thich khong?
- [ ] Co waitForTimeout nao con sot lai khong?
- [ ] Test co chay duoc tren project mobile khong, hay gia dinh man hinh rong?
- [ ] Co selector nao co the khop nhieu phan tu ma chua duoc thu hep khong?
- [ ] Moi test co doc lap voi cac test khac khong?
```

**Vì sao prompt này viết như vậy.** Chỗ `<<<DAN NOI DUNG e2e/01-cong-khai.spec.ts VAO DAY>>>` làm nhiều việc cùng lúc: nó cho mô hình thấy quy ước đặt tên bằng tiếng Việt, cách viết comment giải thích, mức độ chi tiết của khẳng định, và cả những cái bẫy đã ghi trong file. Mô tả tất cả những thứ đó bằng lời sẽ dài gấp ba và vẫn thiếu. Dòng đầu CONSTRAINTS là quy tắc trung tâm của chương, và nó được viết dưới dạng cho phép ngoại lệ có điều kiện — "trừ khi đã giải thích vì sao vai trò không đủ" — vì cấm tuyệt đối sẽ khiến mô hình bịa ra một `getByRole` không tồn tại thay vì thừa nhận cần selector khác. Dòng thứ ba nhắm vào lỗi mà mọi bộ e2e đều mắc lần đầu: viết test cho màn hình rộng rồi ngạc nhiên khi project mobile đỏ hết. Và RULES số 4 cho mô hình quyền nói "tôi không chắc", điều đáng giá ở đây vì mô hình không nhìn thấy trang thật và mọi phỏng đoán về vai trò của một phần tử đều là phỏng đoán.

### Prompt 2 — Chẩn đoán một test bấp bênh

```text
# ROLE
Ban la nguoi chuyen chan doan test end-to-end bap benh. Ban khong viet lai
test tu dau; ban tim ra nguyen nhan cua su khong on dinh.

# CONTEXT
Du an LostLink School, Playwright 1.62, workers: 1, fullyParallel: false.
Cac test dung chung mot database Postgres o local, khong reset giua cac test.
timeout moi test 45s, timeout moi expect 10s.
Server chay `npm run dev`, tuc Next.js bien dich tung trang lan dau co
nguoi mo — lan mo dau tien cua mot trang nang co the mat vai giay.
Du lieu mau duoc nap bang `npm run db:seed`.

Bon nguyen nhan bap benh pho bien trong du an nay, da tung gap:
  1. cho thoi gian cung thay vi cho dieu kien
  2. test tao du lieu trung ten voi lan chay truoc
  3. selector tim tren ca trang thay vi trong mot vung
  4. viet cung so luong phan tu thay vi dem dong

Duoi day la test dang bap benh, va ket qua bay lan chay gan nhat
(4 xanh, 3 do), kem thong bao loi cua ba lan do:

<<<DAN NOI DUNG TEST VA LOG VAO DAY>>>

# GOAL
Chi ra nguyen nhan bap benh, xep theo do chac chan, va de xuat cach sua
cu the cho tung nguyen nhan.

# CONSTRAINTS
- Chi noi ve nhung gi co that trong test va log duoc dan.
- KHONG de xuat tang timeout nhu mot cach sua, tru khi da chung minh
  duoc rang nguyen nhan that su la thoi gian bien dich.
- KHONG de xuat them retries de che van de.
- Khong de xuat doi sang thu vien test khac.

# RULES
1. Moi nguyen nhan gom: so dong trong test, co che gay bap benh, cach sua.
2. Danh dau moi nguyen nhan bang CHAC CHAN / CO THE / IT KHA NANG.
3. Neu log khong du de ket luan, noi ro can them thong tin gi
   (vi du: chay lai voi --trace on va gui trace).
4. Neu test that ra dang bat mot loi that trong ung dung chu khong bap
   benh, noi thang dieu do.

# OUTPUT
Mot danh sach co danh so, moi muc toi da 5 dong.
Cuoi cung, mot khoi code chi chua nhung DONG da sua, kem so dong goc.
Khong tra ve toan bo file.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Co de xuat nao chi la tang timeout hoac them retries khong?
- [ ] Moi nguyen nhan co tro toi mot dong co that trong test khong?
- [ ] Toi da xet kha nang day la loi that cua ung dung chua?
- [ ] Cach sua de xuat co lam test yeu di (bot khang dinh) khong?
```

**Vì sao prompt này viết như vậy.** Hai dòng CONSTRAINTS ở giữa chặn đúng hai phản xạ sai phổ biến nhất khi gặp test bấp bênh: tăng timeout và thêm `retries`. Cả hai đều làm màu đỏ biến mất mà không sửa gì, và cả hai đều là thứ mà một mô hình ngôn ngữ sẽ đề xuất trước tiên vì chúng xuất hiện dày đặc trong các câu trả lời trên Internet. Việc liệt kê sẵn bốn nguyên nhân phổ biến trong CONTEXT cho mô hình một khung phân loại thay vì để nó tự nghĩ ra khung, và bốn nguyên nhân ấy lấy từ chính mục 43.7 — tức từ những thứ đã thật sự xảy ra trong dự án này. RULES số 4 là dòng quan trọng nhất và dễ bị bỏ sót nhất: một test "bấp bênh" đôi khi là một test đang trung thực báo cáo một race condition có thật trong ứng dụng, và biến nó thành ổn định chính là hành động che mất một lỗi thật. Cuối cùng, dòng cuối EVALUATION hỏi liệu cách sửa có làm test yếu đi không — đúng cái đánh đổi mà mục 43.7 nêu ra ở hộp ĐÁNH ĐỔI.

### Prompt 3 — Rà soát accessibility từ chính bộ e2e

```text
# ROLE
Ban la nguoi ra soat accessibility cho ung dung web, lam viec bang cach
doc code React va doc bo test end-to-end di kem.

# CONTEXT
Du an LostLink School, Next.js 16 App Router, React 19, Tailwind CSS 4.
Nguoi dung: hoc sinh THPT Viet Nam, phan lon dung dien thoai.
Muc tieu accessibility: WCAG 2.1 muc AA.
Bo e2e cua du an chon selector theo vai tro (getByRole, getByLabel),
va chinh nho vay da phat hien bay trang thieu the <h1>.

Duoi day la mot component / trang can ra soat:

<<<DAN NOI DUNG FILE .tsx VAO DAY>>>

# GOAL
Liet ke moi cho trong file nay ma mot selector theo vai tro se KHONG tim
thay, kem giai thich hau qua doi voi nguoi dung ban phim va nguoi dung
screen reader. Ket qua cuoi cung la danh sach viec can sua.

# CONSTRAINTS
- Chi noi ve file duoc dan, khong suy dien ve file khac.
- KHONG de xuat them thuoc tinh aria khi mot the HTML chuan da du.
  Vi du: dung <button> thay vi <div role="button" tabindex="0">.
- Khong de xuat cai dat thu vien accessibility nao.
- Giu nguyen moi class Tailwind; chi doi cau truc the va thuoc tinh.

# RULES
1. Moi phat hien gom: so dong, van de, hau qua cu the voi nguoi dung nao,
   va doan code sua.
2. Xep theo ba muc: CHAN SU DUNG (khong dung duoc bang ban phim),
   GAY NHAM LAN (screen reader doc sai hoac thieu), va NHO.
3. Voi moi phat hien muc CHAN SU DUNG, viet luon mot dong Playwright
   se bat duoc no, dang `await expect(page.getByRole(...)).toBeVisible()`.
4. Neu file khong co van de nao, noi thang.

# OUTPUT
Mot danh sach co danh so, moi muc toi da 6 dong ke ca doan code sua.
Khong tra ve toan bo file da sua. Khong tom tat lai file.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Co de xuat nao them aria trong khi mot the HTML chuan da du khong?
- [ ] Moi phat hien co noi ro hau qua voi mot nhom nguoi dung cu the khong?
- [ ] Cac dong Playwright de xuat co chay duoc that khong, hay chi la
      minh hoa?
- [ ] Toi co doi class Tailwind nao khong (khong duoc phep)?
```

**Vì sao prompt này viết như vậy.** Prompt này khai thác đúng luận điểm trung tâm của mục 43.3 — rằng selector theo vai trò và accessibility là hai mặt của cùng một thứ — và biến nó thành một công cụ dùng được. Dòng thứ hai của CONSTRAINTS chặn cái bẫy lớn nhất khi hỏi một mô hình về accessibility: nó sẽ rắc `role` và `aria-*` lên khắp nơi, trong khi cách sửa đúng gần như luôn là dùng đúng thẻ HTML ngay từ đầu. Một `<div role="button" tabindex="0" onKeyDown={...}>` cần bốn thứ để hoạt động đúng như một `<button>` vốn đã làm sẵn, và mỗi thứ trong bốn ấy là một chỗ có thể quên. RULES số 3 là phần khiến prompt này đáng dùng: nó buộc mỗi phát hiện phải kèm một dòng test cụ thể, nên kết quả không dừng ở một danh sách lời khuyên mà thành những dòng bạn dán thẳng vào `e2e/` để lỗi đó không quay lại. Dòng cuối CONSTRAINTS — giữ nguyên class Tailwind — thu hẹp phạm vi đúng chỗ: bạn muốn sửa cấu trúc, không muốn nhận về một file với giao diện đã đổi.

## 43.12 Nếu bị kẹt

`Executable doesn't exist at ...\ms-playwright\chromium-...`. Chưa tải trình duyệt. Chạy `npx playwright install chromium`. Nếu bạn vừa nâng version `@playwright/test`, chạy lại lệnh này — mỗi version Playwright đi kèm một version Chromium riêng và không dùng lại bản cũ.

Mọi test đỏ với `net::ERR_CONNECTION_REFUSED` hoặc `Timed out waiting 120000ms from config.webServer`. Server không lên được. Đọc phần lỗi mà Playwright in ra (nhờ `stderr: 'pipe'`). Ba nguyên nhân thường gặp theo thứ tự: cổng 3000 đang bị một tiến trình khác chiếm, Docker chưa chạy nên `DATABASE_URL` không kết nối được, hoặc bạn chưa chạy `npm install` sau khi đổi branch.

Các test đăng nhập đỏ với `Email hoặc mật khẩu không đúng`. Database chưa có dữ liệu mẫu. Chạy `npm run db:up` rồi `npm run db:seed`. Nếu vẫn vậy, chạy `npm run db:reset` để dựng lại từ đầu.

`strict mode violation: locator(...) resolved to N elements`. Đọc danh sách N phần tử mà Playwright in ra — nó nói chính xác vấn đề. Sửa theo thứ tự ưu tiên ở hộp CHẾ ĐỘ HỎNG mục 43.5: thu hẹp vùng tìm trước, đổi selector sau, `.first()` cuối cùng và chỉ khi mọi phần tử khớp đều tương đương.

`Timeout ... waiting for locator(...)` mà bạn nhìn màn hình thấy phần tử đó rõ ràng. Ba khả năng. Chữ bị tách nhỏ trong DOM bởi một hiệu ứng — trường hợp `SplitText` ở mục 43.4; đổi sang `getByRole` với `toContainText`. Phần tử nằm trong một `<dialog>` hoặc portal chưa mở xong; thêm một khẳng định chờ hộp thoại hiện trước. Hoặc trên project mobile phần tử nằm trong menu đang đóng; kiểm bằng cách chạy riêng `--project=chromium` xem có xanh không.

Test xanh trên `chromium`, đỏ trên `mobile`. Chạy `npx playwright test <ten-file> --project=mobile --headed` để xem trình duyệt thật đang làm gì. Nguyên nhân phổ biến nhất là thanh điều hướng gập lại sau nút "Mở menu"; cách xử lý nằm ở biến `isMobile` như test `'có đủ liên kết điều hướng chính'` đã làm.

Test tạo tin thành công nhưng lần chạy sau đỏ vì trùng tên. Bạn quên `stamp`. Mọi dữ liệu do test tạo phải mang một phần ngẫu nhiên hoặc theo thời gian. Nếu database dev đã đầy tin test, chạy `npm run db:reset` để dọn.

Một test trong `describe.serial` đỏ và mọi test sau nó bị đánh dấu `skipped`. Đó là hành vi đúng, không phải lỗi. Sửa test đỏ đầu tiên; các test sau sẽ chạy lại khi nó xanh.

`npm run e2e` chạy 56 test trong khi bạn chỉ viết 28. Mỗi test chạy một lần cho mỗi project. Muốn chạy một project thôi, thêm `--project=chromium`.

Nếu vẫn không gỡ ra được, dùng cách thu hẹp: chạy `npx playwright test <ten-file> --project=chromium --headed --debug`. Cờ `--headed` mở trình duyệt thật để bạn nhìn thấy, `--debug` dừng ở từng bước và cho bạn bấm chạy tiếp từng dòng một. Chậm, nhưng nó cho bạn thấy chính xác giây phút mọi thứ lệch khỏi mong đợi — và trong phần lớn trường hợp, nhìn thấy một lần là đủ.

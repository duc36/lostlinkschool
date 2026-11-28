# Phụ lục D — 41 lỗi thường gặp và cách sửa

Bốn mươi lỗi dưới đây đều là lỗi **thật**: chúng đã xảy ra trong lúc dựng
LostLink School, hoặc chúng là những lỗi mà stack này gây ra cho gần như mọi
người mới.

Cách dùng: `Ctrl+F` một đoạn trong thông báo lỗi của bạn.

Cách đọc mỗi mục: **thông báo → nghĩa là gì → nguyên nhân → cách sửa theo thứ tự
nên thử**.

---

## Nhóm 1 — Cài đặt và khởi động

### 1. `'npm' is not recognized as an internal or external command`

**Nghĩa.** Windows không tìm thấy `npm`.

**Nguyên nhân.** Node.js chưa cài, hoặc terminal mở từ trước lúc cài nên chưa
nhận biến `PATH` mới.

**Sửa.**
1. Đóng hẳn terminal rồi mở lại. Chín trên mười lần là xong.
2. `node -v` — nếu cũng lỗi thì Node chưa cài. Cài từ nodejs.org, chọn bản LTS.
3. Nếu vẫn lỗi, khởi động lại máy.

### 2. `npm ERR! code ERESOLVE` — `Conflicting peer dependency`

**Nghĩa.** Hai package yêu cầu hai version khác nhau của cùng một package thứ ba.

**Nguyên nhân.** Đã gặp thật trong dự án này: `nodemailer` 9 mới ra, còn
`next-auth@5.0.0-beta.32` chỉ chấp nhận `^7 || ^8`.

**Sửa.**
1. Đọc kỹ thông báo — nó nói rõ package nào cần version nào.
2. Hạ version của package gây xung đột xuống mức được chấp nhận. Trong dự án
   này: `nodemailer` 8.0.11.
3. `--legacy-peer-deps` là lối thoát cuối cùng, và nó giấu vấn đề chứ không sửa.

### 3. `npm ERR! notarget No matching version found for <package>@<version>`

**Nghĩa.** Version bạn ghi trong `package.json` không tồn tại.

**Sửa.** `npm view <package> version` để xem version mới nhất thật sự, rồi sửa
lại `package.json`.

### 4. `Error: Could not find Prisma Schema that is required for this command`

**Nghĩa.** Lệnh Prisma chạy từ sai thư mục, hoặc chưa có file schema.

**Sửa.**
1. `pwd` — bạn phải đứng ở thư mục `lostlink-school/`, không phải thư mục cha.
2. Kiểm `prisma/schema.prisma` có tồn tại không.
3. Kiểm `prisma.config.ts` có trỏ đúng `schema: 'prisma/schema.prisma'` không.

### 5. `Port 3000 is already in use`

**Nghĩa.** Một tiến trình khác đang giữ cổng 3000.

**Sửa.**
- Windows PowerShell:
  ```powershell
  Get-NetTCPConnection -LocalPort 3000 -State Listen |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object { Stop-Process -Id $_ -Force }
  ```
- Hoặc chạy ở cổng khác: `npx next dev -p 3001`.

---

## Nhóm 2 — Docker và PostgreSQL

### 6. `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`

**Nghĩa.** Docker Desktop chưa chạy.

**Sửa.** Mở Docker Desktop, chờ tới khi biểu tượng con cá voi ở khay hệ thống
ngừng động, rồi chạy lại lệnh.

### 7. `Bind for 0.0.0.0:5433 failed: port is already allocated`

**Nghĩa.** Cổng 5433 đã có thứ khác dùng.

**Sửa.**
1. `docker ps` — có thể chính container của bạn đang chạy rồi.
2. `docker compose down` rồi `docker compose up -d`.
3. Nếu vẫn bận, đổi cổng trong `docker-compose.yml` **và** trong `DATABASE_URL`.

### 8. `Can't reach database server at localhost:5433`

**Nghĩa.** Prisma không kết nối được tới Postgres.

**Sửa theo thứ tự.**
1. `docker compose ps` — container có đang chạy không?
2. `docker exec lostlink-db pg_isready -U lostlink -d lostlink` — database đã sẵn
   sàng chưa? Sau khi container khởi động, Postgres cần vài giây.
3. Kiểm `DATABASE_URL` trong `.env` — đúng cổng 5433 chưa?
4. `docker compose logs db` — xem Postgres báo gì.

### 9. `Timed out trying to acquire a postgres advisory lock`

**Nghĩa.** Một tiến trình khác đang giữ khoá migration của Prisma.

**Nguyên nhân.** Đã gặp thật: một lệnh `prisma migrate dev` trước đó bị ngắt giữa
chừng và để lại khoá.

**Sửa.**
```bash
docker exec lostlink-db psql -U lostlink -d lostlink -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='lostlink' AND pid <> pg_backend_pid();"
```
Rồi chạy lại. Chỉ làm việc này trên database dev, không bao giờ trên production.

### 10. `database "lostlink" does not exist`

**Nghĩa.** Container chạy nhưng database bên trong chưa được tạo.

**Nguyên nhân.** Thường do đổi `POSTGRES_DB` trong `docker-compose.yml` sau khi
volume đã tồn tại — biến đó chỉ có tác dụng ở lần khởi tạo đầu tiên.

**Sửa.** `docker compose down -v` (chữ `-v` xoá cả volume, tức xoá cả dữ liệu),
rồi `docker compose up -d`.

---

## Nhóm 3 — Prisma 7

Đây là nhóm gây khó khăn nhiều nhất, vì mọi hướng dẫn viết trước 2026 đều dùng
cú pháp cũ.

### 11. `error: The datasource property 'url' is no longer supported in schema files`

**Nghĩa.** Prisma 7 đã chuyển chuỗi kết nối ra khỏi `schema.prisma`.

**Sửa.** Xoá dòng `url = env("DATABASE_URL")` khỏi khối `datasource`, rồi tạo
`prisma.config.ts`:

```ts
// prisma.config.ts
import 'dotenv/config'
import { defineConfig, env } from '@prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: env('DATABASE_URL') },
})
```

### 12. `PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL`

**Nghĩa.** `prisma.config.ts` không thấy biến môi trường.

**Nguyên nhân.** Prisma 7 **không tự nạp** file `.env` nữa.

**Sửa.** Thêm `import 'dotenv/config'` vào dòng đầu `prisma.config.ts`, và kiểm
file `.env` có tồn tại không (`.env.example` không được đọc).

### 13. `Please provide an adapter to PrismaClient`

**Nghĩa.** Prisma 7 nói chuyện với database qua driver adapter, không còn qua
query engine mặc định.

**Sửa.**
```ts
// src/server/db.ts
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
export const db = new PrismaClient({ adapter })
```
Cần cài `@prisma/adapter-pg` và `pg`.

### 14. `Cannot find module '@prisma/client'` hoặc `@/generated/prisma/client`

**Nghĩa.** Client chưa được sinh ra.

**Sửa.** `npx prisma generate`. Nếu vẫn lỗi, kiểm generator trong schema:

```prisma
generator client {
  provider = "prisma-client"          // KHÔNG phải "prisma-client-js"
  output   = "../src/generated/prisma" // bắt buộc ở Prisma 7
}
```

### 15. `Error: too many clients already`

**Nghĩa.** Quá nhiều kết nối tới Postgres.

**Nguyên nhân.** Ở chế độ dev, Next.js nạp lại module mỗi lần bạn lưu file. Nếu
`new PrismaClient()` nằm ở top level thì mỗi lần nạp lại sinh một pool mới.

**Sửa.** Cache instance vào `globalThis` — xem `src/server/db.ts` và Chương 18.

### 16. `The table 'public.items' does not exist in the current database`

**Nghĩa.** Schema đã có model nhưng database chưa có bảng.

**Sửa.** `npx prisma migrate dev`. Nếu chỉ nghịch thử, `npx prisma db push` nhanh
hơn nhưng không sinh migration.

### 17. Prisma nhận `string` thay vì kiểu enum

**Nghĩa.** TypeScript báo `Type 'string' is not assignable to type 'Category'`.

**Nguyên nhân.** Schema Zod dùng `z.enum(Object.values(E))`, và cách đó làm mất
union chữ.

**Sửa.** Zod 4 nhận thẳng object hằng của Prisma:
```ts
const enumOf = <T extends Record<string, string>>(e: T) => z.enum(e)
```

---

## Nhóm 4 — Next.js 16

### 18. `You're importing a component that needs useState. It only works in a Client Component`

**Nghĩa.** Một hook chỉ chạy ở trình duyệt đang nằm trong Server Component.

**Sửa.**
1. Thêm `'use client'` vào **dòng đầu tiên** của file dùng hook.
2. Tốt hơn: tách phần cần tương tác thành component riêng, và giữ phần còn lại
   là Server Component. Đặt `'use client'` càng sâu càng tốt.

### 19. `params` là `undefined`, hoặc `Property 'id' does not exist on type 'Promise<...>'`

**Nghĩa.** Next 16 biến `params` và `searchParams` thành Promise.

**Sửa.**
```ts
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
}
```

### 20. Middleware không chạy

**Nghĩa.** File `middleware.ts` bị bỏ qua, hoặc chạy kèm cảnh báo.

**Nguyên nhân.** Next 16 đổi tên quy ước thành `proxy.ts`.

**Sửa.** Đổi tên `src/middleware.ts` thành `src/proxy.ts`. Nội dung giữ nguyên.

### 21. `useSearchParams() should be wrapped in a suspense boundary`

**Nghĩa.** Component dùng `useSearchParams` mà không có `<Suspense>` bao ngoài.

**Sửa.**
```tsx
<Suspense fallback={<div className="skeleton h-32 rounded-2xl" />}>
  <ItemFilters locations={locations} />
</Suspense>
```

### 22. `Error: Text content does not match server-rendered HTML` (hydration mismatch)

**Nghĩa.** HTML server gửi xuống khác HTML React dựng ở trình duyệt.

**Ba nguyên nhân phổ biến nhất.**
1. `new Date()` hoặc `Math.random()` trong lúc render.
2. `toLocaleString()` không truyền locale — server và client chọn locale khác nhau.
3. Đọc `localStorage` trong lúc render (theme, chẳng hạn).

**Sửa.**
1. Với ngày giờ: luôn truyền cả `locale` lẫn `timeZone`. Xem `src/lib/format.ts`.
2. Với giá trị chỉ client biết: dùng `useMounted()` ở `src/hooks/use-mounted.ts`.
3. Với giá trị thật sự ngẫu nhiên: tính ở server rồi truyền xuống qua props.

### 23. `Detected 'scroll-behavior: smooth' on the '<html>' element`

**Nghĩa.** Cảnh báo, không phải lỗi. Next hỏi bạn có cố ý không.

**Sửa.** Thêm `data-scroll-behavior="smooth"` vào thẻ `<html>` trong
`src/app/layout.tsx`.

### 24. `Error: Route "/tin/[id]" used 'headers()' inside a Server Component`

**Nghĩa.** Bạn gọi một API động ở chỗ Next đang cố dựng tĩnh.

**Sửa.** Thêm `export const dynamic = 'force-dynamic'` vào đầu file page, hoặc
bọc phần động trong `<Suspense>`.

---

## Nhóm 5 — Tailwind CSS 4

### 25. Class Tailwind không có tác dụng

**Nghĩa.** Class có trong HTML nhưng không có CSS tương ứng.

**Ba nguyên nhân.**
1. **Ghép chuỗi tên class.** Tailwind quét mã nguồn bằng cách tìm chuỗi ký tự,
   nên `` className={`bg-${tone}-500`} `` không bao giờ sinh ra CSS. Phải viết
   đầy đủ. Xem `LiveDot` trong `src/components/ui/primitives.tsx`.
2. **Vẫn dùng `tailwind.config.js`.** Tailwind 4 không đọc file đó. Cấu hình nằm
   trong khối `@theme` của `src/app/globals.css`.
3. **Quên `@import "tailwindcss"`** ở đầu file CSS.

### 26. `Cannot find module 'tailwindcss'` khi chạy PostCSS

**Nghĩa.** Plugin PostCSS sai tên.

**Sửa.** Tailwind 4 dùng package riêng:
```js
// postcss.config.mjs
const config = { plugins: { '@tailwindcss/postcss': {} } }
export default config
```

### 27. Dark mode không đổi khi bấm nút

**Nghĩa.** Class `dark` được gắn nhưng CSS không phản ứng.

**Sửa.** Tailwind 4 cần khai báo biến thể tường minh:
```css
@custom-variant dark (&:where(.dark, .dark *));
```

### 28. Trang nháy màu sáng một cái rồi mới sang tối

**Nghĩa.** Flash of wrong theme.

**Nguyên nhân.** Theme đọc từ `localStorage`, mà trình duyệt đã vẽ xong frame đầu
trước khi JavaScript chạy.

**Sửa.** Dùng `next-themes` — nó chèn một đoạn script chạy trước frame đầu tiên.
Và nhớ `suppressHydrationWarning` trên thẻ `<html>`.

---

## Nhóm 6 — TypeScript

### 29. `Object is possibly 'undefined'`

**Nghĩa.** TypeScript không chắc giá trị tồn tại.

**Sửa theo thứ tự ưu tiên.**
1. Kiểm tra tường minh: `if (!item) return`.
2. Optional chaining: `item?.location?.name`.
3. Giá trị mặc định: `item.location?.name ?? 'Chưa xác định'`.
4. `!` chỉ khi bạn **chứng minh được** nó tồn tại, và nên kèm comment nói vì sao.

### 30. `Type 'string' is not assignable to type '"LOST" | "FOUND"'`

**Nghĩa.** TypeScript chỉ biết đây là chuỗi, không biết đó là một trong hai giá trị.

**Sửa.**
- Dùng `as const` cho object hằng.
- Với dữ liệu từ ngoài vào, **validate bằng Zod** rồi lấy type từ `z.infer` —
  đó là cách đúng, và nó đồng thời kiểm được ở runtime.

### 31. `Cannot access refs during render` (react-hooks/refs)

**Nghĩa.** Bạn ghi vào `ref.current` ngay trong thân component.

**Nguyên nhân.** Đã gặp thật ở bản đầu của `src/hooks/use-action-result.ts`.

**Sửa.** Chuyển việc gán vào một effect:
```ts
const handlers = useRef({ onSuccess, onError })
useEffect(() => {
  handlers.current = { onSuccess, onError }
})
```

### 32. `React Hook "useTransform" is called conditionally`

**Nghĩa.** Một hook bị gọi trong nhánh có điều kiện.

**Nguyên nhân.** Đã gặp thật: `useTransform` nằm ngay trong thuộc tính `style`
của một khối `{glare && ...}` trong JSX.

**Sửa.** Chuyển mọi lời gọi hook lên đầu component, ngoài mọi nhánh và mọi JSX.

### 33. `Calling setState synchronously within an effect` (react-hooks/set-state-in-effect)

**Nghĩa.** React Compiler cảnh báo về một effect chỉ để đồng bộ state với state.

**Ba cách sửa, theo thứ tự nên thử.**
1. **Tính trong lúc render** thay vì gán bằng setState. Xem `Counter` ở
   `src/components/motion/counter.tsx`.
2. **Dùng `key` để dựng lại component** thay vì đồng bộ props vào state. Xem
   `ItemFeed` ở `src/components/item/item-feed.tsx`.
3. **Điều chỉnh state trong lúc render** với một giá trị so sánh. Xem menu mobile
   ở `src/components/layout/site-header.tsx`.

Nếu cả ba đều không hợp — ví dụ nạp dữ liệu lần đầu — thì effect là đúng; thêm
`eslint-disable-next-line` kèm một câu giải thích vì sao.

---

## Nhóm 7 — Auth.js

### 34. `[auth][error] MissingSecret`

**Nghĩa.** Thiếu `AUTH_SECRET`.

**Sửa.** Sinh một chuỗi ngẫu nhiên rồi thêm vào `.env`:
```bash
openssl rand -base64 32
```
Trên Windows không có `openssl`:
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))
```

### 35. `redirect_uri_mismatch` khi đăng nhập Google

**Nghĩa.** URL callback bạn khai ở Google Cloud Console không khớp URL thật.

**Sửa.** Vào Google Cloud Console → Credentials → OAuth client, thêm đúng cả hai:
```
http://localhost:3000/api/auth/callback/google
https://ten-mien-that.com/api/auth/callback/google
```
Sai một ký tự — kể cả dấu `/` thừa ở cuối — là không khớp.

### 36. Đăng nhập bằng mật khẩu luôn thất bại dù mật khẩu đúng

**Ba nguyên nhân thường gặp.**
1. Provider Credentials cần `session: { strategy: 'jwt' }`. Với `'database'` nó
   không hoạt động.
2. `authorize` trả về `null` khi validate thất bại — kiểm schema Zod của bạn.
3. `passwordHash` trong database là `null` (tài khoản tạo bằng Google OAuth).

### 37. `Bạn thao tác hơi nhanh. Thử lại sau khoảng 12 phút.` khi đang chạy test

**Nghĩa.** Rate limit chặn chính bộ test của bạn.

**Nguyên nhân.** Hạn mức đăng nhập là 8 lần / 15 phút cho mỗi IP, và cả bộ test
đến từ cùng một IP.

**Sửa.** Không phải làm gì — dự án đã xử lý sẵn, và cách xử lý đáng đọc vì lần
đầu nó làm sai. Bản đầu chỉ đặt `DISABLE_RATE_LIMIT: '1'` trong `webServer.env`
của `playwright.config.ts`. Cờ ấy chỉ tới được server nào **do chính Playwright
khởi động**; nếu bạn đang mở sẵn `npm run dev` ở cửa sổ khác thì
`reuseExistingServer` dùng luôn server đó và cờ biến mất. Triệu chứng khi ấy
không phải thông báo trên mà là *"không tìm thấy nút Menu tài khoản"* — vì đăng
nhập bị chặn nên thanh đầu trang không đổi.

Bản hiện tại gắn dấu hiệu vào **request** chứ không vào server: Playwright gửi
header `x-e2e-no-rate-limit: 1` với mọi request, và `enforceRateLimit` nghe theo
header đó khi `NODE_ENV` khác `'production'`. Cách này đúng bất kể server do ai
khởi động.

---

## Nhóm 8 — Test và công cụ

### 38. `Object literal may only specify known properties, and 'environmentMatchGlobs' does not exist`

**Nghĩa.** Vitest 4 đã bỏ tuỳ chọn đó.

**Sửa.** Dùng `projects`:
```ts
test: {
  projects: [
    { extends: true, test: { name: 'unit', include: ['tests/*.test.ts'], environment: 'node' } },
    { extends: true, test: { name: 'components', include: ['tests/components/**/*.test.tsx'], environment: 'jsdom' } },
  ],
}
```

### 39. `ESLint: TypeError: Converting circular structure to JSON`

**Nghĩa.** Lớp cầu `FlatCompat` không xử lý được config của `eslint-config-next` 16.

**Sửa.** Bỏ `FlatCompat`, import flat config thẳng:
```js
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'
const config = [ /* ignores */, ...nextCoreWebVitals, ...nextTypeScript, /* rules */ ]
export default config
```

### 40. `strict mode violation: getByRole('alert') resolved to 2 elements`

**Nghĩa.** Selector của Playwright khớp nhiều hơn một phần tử.

**Ba ca đã gặp thật trong dự án này.**
1. `getByRole('alert')` khớp cả `#__next-route-announcer__` mà Next tự chèn →
   thu hẹp thành `page.locator('p[role="alert"]')`.
2. `getByText('Đã nộp văn phòng')` khớp cả đoạn văn dẫn phía trên → chọn qua ô
   radio: `page.locator('label:has(input[value="AT_OFFICE"])')`.
3. `getByText(/Đã đăng tin/)` khớp cả băng thông báo lẫn toast → thêm `.first()`
   kèm comment giải thích vì sao có hai chỗ.

**Nguyên tắc chung.** Khoanh vùng bằng landmark (`getByRole('complementary',
{ name: '…' })`) tốt hơn dùng `.first()`. Chỉ dùng `.first()` khi cả hai phần tử
đều đúng và bạn chỉ cần một.

---

### 41. Test e2e đỏ ngẫu nhiên, chạy riêng thì xanh

**Nghĩa.** Có một cuộc đua thời gian ở đâu đó. "Flaky" là tên người ta hay gọi,
và cái tên ấy làm hại nhiều hơn giúp, vì nó gợi ý rằng lỗi không có thật.

**Ca đã gặp thật.** Test đăng tin đỏ với *"element was detached from the DOM,
retrying"*, và ảnh chụp lúc lỗi cho thấy **tin đã được đăng thành công** —
trình duyệt đang ở đúng trang chi tiết. Nghĩa là form được gửi sớm hơn một
bước. Nguyên nhân nằm trong `report-form.tsx`: React dùng lại node DOM giữa nút
"Tiếp tục" và nút "Gửi tin", nên sự kiện `click` của cú bấm "Tiếp tục" rơi vào
một nút đã đổi thành `type="submit"`. Chương 31 mục 11 kể đủ.

**Sửa.** Đừng chạy lại cho tới lúc xanh. Làm theo thứ tự:
1. Mở ảnh chụp và video trong `test-results/` trước khi đọc code. Chúng cho biết
   trang đang ở trạng thái nào lúc lỗi, và thường trạng thái ấy đủ để đoán ra.
2. Hỏi *"cái gì khác nhau giữa lần chạy xanh và lần chạy đỏ?"* — câu trả lời hay
   nằm ngoài code: một server khác, một thứ tự test khác, một máy đang bận hơn.
3. Tái hiện có chủ đích bằng cách làm chậm máy lại: DevTools → tab `Performance`
   → `CPU: 6× slowdown`. Phần lớn lỗi tranh chấp chỉ hiện ra khi có đủ thời gian
   để thứ tự sai xảy ra.

**Nguyên tắc.** Một test đỏ ngẫu nhiên đang nói thật cho tới khi bạn chứng minh
được ngược lại. Nó thấy một thứ mà người dùng chậm tay, máy yếu, hoặc mạng kém
cũng sẽ thấy.

---

## D.42 Khi lỗi của bạn không có trong danh sách

Bốn bước, theo thứ tự.

**Một — đọc đúng dòng.** Thông báo lỗi thường dài, nhưng dòng đáng quan tâm
thường là **dòng đầu tiên nhắc tới file trong `src/` của bạn**. Mọi dòng phía
trên nó là ruột của thư viện.

**Hai — nhớ lại thay đổi gần nhất.** Chín trên mười lần, lỗi đến từ thứ bạn vừa
sửa. `git diff` là công cụ chẩn đoán nhanh nhất.

**Ba — thu nhỏ.** Bỏ bớt cho tới khi lỗi biến mất. Chỗ nó biến mất là chỗ có vấn
đề.

**Bốn — hỏi cho đúng cách.** Dùng Prompt 3 ở Chương 52, và nhớ đưa đủ bốn thứ:
thông báo nguyên văn kèm stack trace, bạn đang làm gì lúc đó, bạn đã thử gì, và
**lần cuối nó còn chạy được là khi nào**. Thứ tư là thứ người mới hay quên nhất
và cũng có giá trị chẩn đoán cao nhất.

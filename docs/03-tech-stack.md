# 03 — Tech stack

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Dự án dùng công nghệ nào, version chính xác nào, mỗi lựa chọn giải bài toán gì, đã cân nhắc gì khác, và cái giá phải trả là gì |
| Dành cho ai đọc | Người sắp thêm hoặc thay một dependency, và người cần dựng lại môi trường |
| Nguồn số liệu | `app/package.json` — mọi version dưới đây đọc trực tiếp từ file đó |
| Mốc thời gian của bản chụp | 28/08/2026 |

---

## 1. Bảng version thật

Đọc từ `package.json`. Dấu `^` giữ nguyên như trong file — nó có nghĩa là npm được phép nâng lên bản minor mới hơn. Phần lớn dependency được ghim cứng không có `^`, đây là lựa chọn có chủ đích và mục 8 nói lý do.

### Dependencies

| Gói | Version trong `package.json` | Vai trò |
|---|---|---|
| `next` | `16.3.3` | Framework, App Router, Turbopack |
| `react` / `react-dom` | `19.2.8` | UI runtime, Server Component, `useActionState` |
| `@prisma/client` | `7.10.0` | Client được sinh từ schema |
| `@prisma/adapter-pg` | `^7.10.0` | Driver adapter — cầu nối Prisma với `pg` |
| `pg` | `^8.23.0` | Driver Postgres thật |
| `next-auth` | `5.0.0-beta.32` | Auth.js v5 |
| `@auth/prisma-adapter` | `2.11.3` | Ánh xạ model Auth.js sang Prisma |
| `bcryptjs` | `3.0.3` | Băm mật khẩu, cost 12 |
| `zod` | `4.4.3` | Validation và suy ra type |
| `react-hook-form` | `7.86.0` | Quản lý form phía client |
| `@hookform/resolvers` | `5.9.1` | Cầu nối Zod với react-hook-form |
| `motion` | `13.1.1` | Animation (Framer Motion đổi tên gói) |
| `lucide-react` | `1.34.0` | Icon |
| `radix-ui` | `1.6.7` | Primitive không style: DropdownMenu, Dialog |
| `next-themes` | `0.4.6` | Dark mode không nháy khi tải trang |
| `sonner` | `2.0.8` | Toast |
| `recharts` | `3.10.1` | Biểu đồ |
| `qrcode` | `1.5.4` | Sinh QR ở server, PNG data URI và SVG |
| `@zxing/browser` | `0.2.1` | Đọc QR bằng camera |
| `@zxing/library` | `0.23.0` | Nhân giải mã của ZXing |
| `nodemailer` | `8.0.11` | Gửi email qua SMTP |
| `nanoid` | `6.0.1` | Sinh mã ngẫu nhiên với bảng chữ cái tuỳ chọn |
| `date-fns` | `4.4.0` | Xử lý ngày tháng |
| `clsx` | `2.1.1` | Ghép class có điều kiện |
| `tailwind-merge` | `3.6.0` | Giải xung đột class Tailwind |
| `class-variance-authority` | `0.7.1` | Định nghĩa variant cho component |
| `server-only` | `0.0.1` | Hàng rào build-time cho code chỉ chạy ở server |
| `dotenv` | `^17.4.2` | Nạp `.env` cho `prisma.config.ts` và `seed.ts` |

### DevDependencies

| Gói | Version | Vai trò |
|---|---|---|
| `typescript` | `5.9.3` | Ngôn ngữ, chế độ `strict` |
| `prisma` | `7.10.0` | CLI: generate, migrate, studio |
| `tailwindcss` | `4.3.3` | Styling |
| `@tailwindcss/postcss` | `4.3.3` | Plugin PostCSS duy nhất |
| `vitest` | `4.1.11` | Test unit |
| `@vitest/coverage-v8` | `4.1.11` | Đo độ phủ |
| `@playwright/test` | `1.62.1` | Test e2e |
| `@testing-library/react` | `16.3.3` | Render component trong test |
| `@testing-library/jest-dom` | `7.0.1` | Matcher cho DOM |
| `jsdom` | `30.0.1` | DOM giả cho Vitest |
| `@vitejs/plugin-react` | `6.1.1` | Vitest hiểu JSX |
| `vite-tsconfig-paths` | `6.1.1` | Đã cài nhưng **không dùng** — `vitest.config.ts` đặt `resolve.tsconfigPaths: true` vì Vite 7 hiểu thẳng `paths` |
| `eslint` | `9.39.5` | Flat config |
| `eslint-config-next` | `16.3.3` | Rule của Next |
| `prettier` | `3.9.6` | Format |
| `prettier-plugin-tailwindcss` | `0.8.1` | Sắp lại thứ tự class Tailwind |
| `tsx` | `4.23.12` | Chạy TypeScript trực tiếp — dùng cho seed |
| `@types/node` | `24.10.1` | |
| `@types/react` / `@types/react-dom` | `19.2.18` / `19.2.5` | |
| `@types/pg` | `^8.23.1` | |
| `@types/qrcode` | `1.5.6` | |
| `@types/nodemailer` | `8.0.1` | |

`engines.node` là `>=20.9.0`.

## 2. Chỗ lệch so với brief

`_meta/PROJECT_BRIEF.md` chốt version ở dạng dải. Hai chỗ code đã đi xa hơn brief:

| Gói | Brief | `package.json` |
|---|---|---|
| `nodemailer` | 7.x | **8.0.11** |
| `@zxing/browser` | 0.1.x | **0.2.1** |

Ngoài ra brief không liệt kê tám gói đang được dùng thật: `radix-ui`, `next-themes`, `date-fns`, `nanoid`, `clsx`, `tailwind-merge`, `class-variance-authority`, `server-only`, cộng thêm `pg` và `dotenv` ở tầng hạ tầng. Không gói nào trong số đó phá nguyên tắc "không thêm dependency nếu platform đã làm được" — mục 5 và 6 giải thích từng cái — nhưng brief cần được cập nhật.

## 3. Next.js 16.3.3 và React 19.2.8

**Bài toán.** Một sản phẩm có ba loại trang rất khác nhau: landing gần như tĩnh, danh sách tin đọc nhiều ghi ít, và khu admin đầy form. Nếu chọn một SPA thuần thì landing phải chờ tải xong JavaScript mới hiện chữ. Nếu chọn server-render thuần thì mọi tương tác nhỏ đều phải nạp lại trang.

**Hai phương án đã cân nhắc.** *Vite + React SPA cộng một backend Express riêng*: kiểm soát tối đa, deploy được ở mọi nơi, nhưng phải tự dựng router, tự dựng tầng fetch, tự dựng cache, và mọi màn hình đều tải sau khi JavaScript chạy xong. *Remix hoặc React Router framework mode*: loader và action rất hợp với các form nhiều bước ở đây, nhưng không có Server Component, nên mỗi component đều tốn JavaScript ở client kể cả những component chỉ hiển thị.

**Vì sao chọn Next.js.** Server Component trả lời đúng bài toán ba loại trang: `ItemCard` — component được render nhiều nhất trong sản phẩm — không có `'use client'`, nên một trang 18 thẻ không gửi thêm dòng JavaScript nào xuống trình duyệt. Hiệu ứng hover của nó làm bằng CSS thuần (`glass-hover`, `border-glow`). Server Action bỏ hẳn tầng API cho mutation. Và `next/font` tải font lúc build rồi tự host, nên trình duyệt không gọi sang Google — bớt một DNS lookup, một kết nối TLS, và bớt luôn chuyện dữ liệu người dùng bị gửi sang bên thứ ba.

**Cái giá.** Ranh giới server/client là một khái niệm mới phải học, và học sai thì lỗi hiện ra ở dạng khó đọc. `params` trong Route Handler của Next 16 là một `Promise` phải `await` — `api/qr/[code]/route.ts` ghi chú đúng chỗ này. Ràng buộc chặt vào một framework: chuyển sang thứ khác sẽ phải viết lại tầng route và tầng action. Và Turbopack tuy nhanh nhưng vẫn còn một số plugin ecosystem chưa theo kịp.

## 4. Prisma 7.10.0 — bốn thứ khác hẳn Prisma 5 và 6

Đây là phần dễ vấp nhất khi ai đó quen Prisma cũ mở dự án này ra.

**Generator đổi tên và đổi đầu ra.** Trong `schema.prisma`:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

`provider` là `"prisma-client"` chứ không phải `"prisma-client-js"`, và `output` là bắt buộc. Client không còn được ghi vào `node_modules/.prisma/client` nữa. Hệ quả trực tiếp: mọi import trong dự án là `from '@/generated/prisma/client'` cho `PrismaClient` và `Prisma`, và `from '@/generated/prisma/enums'` cho `Category`, `Role`, `ItemStatus`. Không có chỗ nào import `from '@prisma/client'`.

Vì đầu ra nằm trong `src/` và `.gitignore` bỏ qua `/src/generated`, nên `package.json` có `"postinstall": "prisma generate"` và `"build": "prisma generate && next build"`. Không có hai dòng đó thì clone về là không build được.

**Không còn `url` trong block `datasource`.** Schema chỉ còn:

```prisma
datasource db {
  provider = "postgresql"
}
```

Chuỗi kết nối chuyển sang `prisma.config.ts` ở gốc dự án:

```typescript
import 'dotenv/config'
import { defineConfig, env } from '@prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: env('DATABASE_URL') },
})
```

Ba điểm cần nhớ. Thứ nhất, `import 'dotenv/config'` ở dòng đầu là bắt buộc — Prisma 7 không tự đọc `.env` nữa. Thứ hai, lệnh seed khai ở đây; `package.json` cũng còn khối `"prisma": { "seed": "tsx prisma/seed.ts" }` cho tương thích ngược, nên hiện có hai chỗ khai cùng một lệnh. Thứ ba, file này là TypeScript, nên có thể tính toán trong đó — ví dụ chọn chuỗi kết nối khác nhau theo `NODE_ENV`.

**Driver adapter thay cho query engine binary.** Prisma 7 bỏ query engine mặc định. Client nói chuyện với Postgres qua `@prisma/adapter-pg`, tức là qua đúng thư viện `pg` mà mọi ứng dụng Node khác vẫn dùng. Trong `db.ts`:

```typescript
const adapter = new PrismaPg({ connectionString })
return new PrismaClient({ adapter, log: [...] })
```

Ba hệ quả. Không còn binary vài chục MB phải tải về khi cài. Deploy lên serverless nhẹ hơn và khởi động nhanh hơn. Nhưng `pg` trở thành dependency trực tiếp phải tự khai, và `next.config.ts` phải liệt kê nó trong `serverExternalPackages` để bundler đừng đụng vào.

**Enum sinh ra ở file riêng.** `@/generated/prisma/enums` xuất ra cả giá trị runtime lẫn type. `validation.ts` tận dụng điều đó với một helper nhỏ:

```typescript
const enumOf = <T extends Record<string, string>>(e: T) =>
  z.enum(Object.values(e) as [string, ...string[]])
```

Nhờ vậy thêm một giá trị vào enum trong schema là mọi schema Zod tự có giá trị đó, không phải sửa hai chỗ.

**Hai phương án đã cân nhắc.** *Drizzle ORM*: nhẹ hơn, SQL sát hơn, không có bước generate. Nhưng migration của nó ở thời điểm chốt stack còn ít công cụ hơn, và không có thứ gì tương đương Prisma Studio — với một dự án học tập thì việc mở được database bằng giao diện là thứ tiết kiệm nhiều giờ. *Viết SQL thuần với `pg` và một thư viện migration*: kiểm soát tuyệt đối, không có tầng trừu tượng nào che mất truy vấn, nhưng phải tự viết type cho từng kết quả và mất hẳn tính năng suy ra type mà cả dự án này đang dựa vào.

**Cái giá của Prisma.** Bước `generate` phải chạy trước mọi thứ khác. Truy vấn phức tạp — như `getStats` với `AVG(EXTRACT(EPOCH FROM ...))` và `getDailyTrend` với `date_trunc` — vẫn phải viết bằng `$queryRaw`, và ở đó không còn type an toàn nữa; hai hàm đó tự khai type kết quả bằng generic. Và Prisma 7 còn mới đủ để một số hướng dẫn trên mạng vẫn nói theo cú pháp cũ.

## 5. Tailwind CSS 4.3.3 — không còn file config

**Thay đổi lớn nhất: không có `tailwind.config.js`.** Cấu hình nằm trong CSS, ở khối `@theme` trong `src/app/globals.css`. Mỗi biến khai ở đó vừa là CSS custom property dùng được mọi nơi, vừa sinh ra một lớp utility tương ứng — khai `--color-brand-500` thì tự có `bg-brand-500`, `text-brand-500`, `ring-brand-500`.

`postcss.config.mjs` cũng rút xuống còn đúng một plugin:

```javascript
const config = { plugins: { '@tailwindcss/postcss': {} } }
```

Không còn `autoprefixer`, không còn `postcss-import` — Tailwind 4 gộp cả hai vào trong.

**Màu viết bằng `oklch` chứ không phải hex.** Comment ở đầu `globals.css` giải thích: oklch tách riêng độ sáng khỏi sắc độ, nên hai màu cùng độ sáng nhìn sáng ngang nhau thật, điều mà hex không làm được. Nhờ vậy dải màu chuyển đều và text luôn đủ tương phản. Thang `brand` chạy từ `oklch(0.97 0.02 275)` tới `oklch(0.22 0.09 273)`.

**Hai tầng biến, và đây là chỗ dễ dùng sai.** Tầng dưới là thang màu thô trong `@theme` (`--color-ink-950`, `--color-brand-500`). Tầng trên là biến ngữ nghĩa trong `:root` và `.dark` (`--bg`, `--fg`, `--card`, `--border`, `--ring`). Comment ghi rõ quy tắc: component chỉ dùng biến ở tầng ngữ nghĩa, không gọi thẳng thang màu, để đổi theme chỉ phải sửa một chỗ. Đọc `item-card.tsx` sẽ thấy `text-[var(--fg-muted)]` và `bg-[var(--bg-sunken)]` chứ không thấy `text-ink-500`.

**Dark mode bằng custom variant.** `@custom-variant dark (&:where(.dark, .dark *))` cho phép `next-themes` chỉ cần gắn class `dark` lên `<html>`. `:where()` giữ độ đặc hiệu bằng 0 nên không phá thứ tự CSS.

**Hai phương án đã cân nhắc.** *CSS Modules*: phạm vi tách bạch hoàn toàn, không có class dài trong JSX, nhưng phải tự nghĩ tên cho mọi thứ và không có hệ thống spacing sẵn. *Styled-components hay Emotion*: viết CSS trong JS rất tiện cho style động, nhưng cả hai đều cần runtime ở client, mà một dự án dùng Server Component thì runtime CSS là thứ chống lại mục tiêu.

**Cái giá.** JSX dài. `item-card.tsx` có những dòng class hơn trăm ký tự, và nếu không có `prettier-plugin-tailwindcss` sắp lại thứ tự thì đọc rất mệt. Class động bị purge — đây là lý do `taxonomy.ts` viết sẵn nguyên chuỗi `'bg-sky-500/15 text-sky-300 ring-sky-500/30'` trong `CATEGORY_META` thay vì ghép `bg-${color}-500/15`, và comment trong file ghi đúng lý do đó. Và Tailwind 4 mới đủ để nhiều component library bên thứ ba còn viết theo cú pháp v3.

## 6. Auth.js 5.0.0-beta.32

**Bài toán.** Hai cách đăng nhập cho hai loại trường: trường đã có Google Workspace cho học sinh thì dùng Google OAuth; trường chưa có thì dùng email và mật khẩu. Tài khoản giám thị dùng cách thứ hai kể cả khi trường có Google.

**Vì sao chia thành hai file.** `auth.config.ts` chứa phần **không chạm database**, `auth.ts` chứa phần đầy đủ. Comment giải thích lý do: middleware chạy ở Edge Runtime, nơi không có `pg` và không có Prisma. Middleware sẽ import file config; `auth.ts` chạy ở Node import lại nó rồi thêm adapter và provider Credentials.

**Session lưu ở JWT, và đây là ràng buộc chứ không phải sở thích.** `auth.config.ts` đặt `session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 }`. Comment ở đầu `auth.ts` nói rõ đây là bắt buộc: provider Credentials của Auth.js chỉ hoạt động với `strategy: 'jwt'`.

Đánh đổi đi kèm được ghi ngay câu sau: mỗi lần đổi role cho một người, phải gọi `updateSession()` ở client hoặc chờ token hết hạn. Nghĩa là sau khi admin bấm đổi quyền một học sinh thành giám thị, người đó vẫn mang role cũ trong token cho tới tối đa 30 ngày nếu không đăng nhập lại. Callback `jwt` có nhánh `trigger === 'update'` để nhận patch từ client chính vì lý do này.

Điểm cần nhớ nữa: model `Session` trong schema vẫn tồn tại vì `@auth/prisma-adapter` yêu cầu, nhưng với chiến lược JWT thì bảng đó gần như luôn rỗng.

**Hai phương án đã cân nhắc.** *Lucia Auth*: rõ ràng hơn, ít phép màu hơn, nhưng phải tự viết toàn bộ luồng OAuth. *Clerk hoặc một dịch vụ ngoài*: dựng nhanh nhất, nhưng dữ liệu học sinh vị thành niên đi ra ngoài hệ thống của trường, và điều đó không chấp nhận được với một sản phẩm dùng trong trường học Việt Nam.

**Cái giá.** Bản beta — API còn có thể đổi giữa các bản beta. Type của Auth.js phải mở rộng thủ công qua declaration merging trong `src/types/next-auth.d.ts` để `session.user.role` không còn là lỗi TypeScript. Và tài liệu của v5 vẫn còn chỗ chưa theo kịp code.

## 7. Những lựa chọn nhỏ hơn nhưng có lý do

**Zod 4.4.3.** Một schema, hai công dụng: kiểm tra ở runtime và suy ra type bằng `z.infer`. `itemSchema` là `discriminatedUnion('kind', ...)` — Zod chọn nhánh đúng rồi mới validate, nên thông báo lỗi trỏ đúng field thay vì liệt kê lỗi của cả hai nhánh. Đã cân nhắc Valibot (nhẹ hơn nhiều) và Yup (cũ hơn, type kém hơn); Zod thắng vì hệ sinh thái, đặc biệt là `@hookform/resolvers`.

**bcryptjs 3.0.3 thay vì bcrypt hay argon2.** `bcryptjs` là JavaScript thuần, không có binding gốc, nên không phải biên dịch khi cài và chạy được trên mọi môi trường serverless. Cost 12 trong `hashPassword` — comment gọi đây là "mức cân bằng giữa an toàn và tốc độ đăng nhập". `argon2` an toàn hơn về lý thuyết nhưng cần binding gốc; ở mức rủi ro của một trường học, bcrypt cost 12 là đủ và đơn giản hơn hẳn.

**nanoid 6.0.1 thay vì `crypto.randomUUID`.** Cần bảng chữ cái tuỳ chọn, và `ids.ts` dùng ba bảng khác nhau: mã QR 8 ký tự từ `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (bỏ ký tự dễ đọc nhầm vì có người sẽ gõ tay), mã bàn giao 6 chữ số, token 21 ký tự chữ thường và số. `randomUUID` không làm được việc này.

**`clsx` + `tailwind-merge` gộp thành `cn`.** `cn('p-2', condition && 'p-4')` cho ra `'p-4'` chứ không phải `'p-2 p-4'`. Hai gói này rất nhỏ và thay thế được thứ mà nếu tự viết sẽ phải hiểu toàn bộ quy tắc xung đột của Tailwind.

**`radix-ui` 1.6.7.** Gói hợp nhất chứ không phải từng gói `@radix-ui/react-*` riêng lẻ. Comment ở đầu `user-menu.tsx` liệt kê sáu hành vi mà một dropdown đúng chuẩn phải có — bẫy focus, đóng bằng Escape, di chuyển bằng phím mũi tên, trả focus về nút khi đóng, tự lật lên trên khi hết chỗ — và kết luận rằng tự viết đủ sáu thứ tốn công hơn học một thư viện. Đây là chỗ duy nhất trong dự án mà nguyên tắc "không thêm dependency" bị đặt sau nguyên tắc accessibility, và có lý do.

**`server-only` 0.0.1.** Gói này rỗng về mặt chức năng; nó chỉ có một `package.json` khai `exports` sao cho việc import nó từ môi trường client làm bundler báo lỗi. Một dependency 0 KB đổi lấy một lớp bảo vệ ở build time — xem tài liệu `08` mục 5.

**`nodemailer` 8.0.11 thay vì Resend hay SendGrid.** SMTP là thứ mọi trường đều có sẵn, thường qua chính email của trường. Không cần đăng ký dịch vụ ngoài, không cần API key của bên thứ ba. `channels.ts` còn xử lý luôn trường hợp không có SMTP: `hasSmtp` là `false` thì `sendEmail` chỉ `console.info` và trả `false`, nên chạy dev không phải cấu hình gì.

**Không cài `@vercel/blob`.** `services/upload.ts` gọi thẳng REST API của Vercel Blob bằng `fetch`. Comment nói lý do: "một dependency nữa chỉ để gọi đúng một endpoint HTTP. Đoạn dưới đây làm đúng việc đó và đọc được từ đầu đến cuối."

## 8. Chính sách version

Phần lớn dependency được ghim cứng, không có `^`. Chỉ năm gói mang `^`: `@prisma/adapter-pg`, `pg`, `@types/pg`, `dotenv`, và chúng đều là hạ tầng ổn định ở tầng thấp.

Lý do ghim cứng: dự án này là tài liệu học tập, và một người đọc sách dựng lại môi trường sáu tháng sau phải nhận đúng bộ version mà tác giả đã chạy. `package-lock.json` đã đảm nhiệm phần đó, nhưng ghim trong `package.json` làm ý định rõ ra ngay khi mở file.

Cái giá: bản vá bảo mật không tự tới. Phải chạy `npm outdated` và `npm audit` định kỳ và nâng bằng tay. Với một hệ thống giữ dữ liệu cá nhân của trẻ vị thành niên thì đây là một việc phải có người chịu trách nhiệm, không phải một việc "khi nào rảnh".

## 9. Môi trường và biến

`.env.example` khai 17 biến. Bảng dưới nói rõ biến nào bắt buộc và điều gì xảy ra khi thiếu.

| Biến | Bắt buộc | Nếu thiếu thì sao |
|---|---|---|
| `DATABASE_URL` | Có | `db.ts` ném lỗi ngay lúc nạp module, kèm câu hướng dẫn copy `.env.example` |
| `AUTH_SECRET` | Có ở production | Auth.js không ký được JWT |
| `AUTH_URL` | Có | Callback OAuth trỏ sai |
| `NEXT_PUBLIC_APP_URL` | Nên có | `siteConfig.url` rơi về `http://localhost:3000`; link trong email và QR sẽ sai |
| `NEXT_PUBLIC_SCHOOL_NAME` | Không | Rơi về `'Trường THPT Nguyễn Trãi'` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Không | Nút Google có nhưng bấm vào sẽ lỗi |
| `UPLOAD_DRIVER` | Không | Khác `'blob'` thì ghi vào `public/uploads` |
| `BLOB_READ_WRITE_TOKEN` | Chỉ khi `UPLOAD_DRIVER=blob` | `UploadError` với thông báo tiếng Việt |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_PORT` / `SMTP_FROM` | Không | `sendEmail` log ra console và trả `false` |
| `TELEGRAM_BOT_TOKEN` | Không | `sendTelegram` log ra console và trả `false` |
| `MATCH_MIN_SCORE` | Không | Mặc định `0.42` |
| `MATCH_MAX_SUGGESTIONS` | Không | Mặc định `8` |

Cần chú ý: `MATCH_MIN_SCORE` và `MATCH_MAX_SUGGESTIONS` được đọc trong `config/site.ts`, một file cũng được import từ Client Component. Ở phía trình duyệt hai biến đó không tồn tại nên luôn rơi về mặc định. Chấm điểm chỉ chạy ở server nên không có sai lệch nghiệp vụ, nhưng đây là chỗ dễ hiểu nhầm.

`docker-compose.yml` dựng `postgres:17-alpine` ở cổng **5433**, khớp với `DATABASE_URL` trong `.env.example`. Cổng lệch chuẩn là có chủ đích: không đụng một Postgres khác đã cài sẵn trên máy. `POSTGRES_INITDB_ARGS` đặt locale ICU `vi-VN`, nên `ORDER BY` trên chuỗi tiếng Việt sắp đúng bảng chữ cái. Healthcheck chạy `pg_isready` mỗi 5 giây, tối đa 20 lần.

## 10. Script npm

| Lệnh | Làm gì |
|---|---|
| `npm run setup` | Chuỗi đầy đủ: install → docker up → generate → migrate → seed |
| `npm run dev` | `next dev` |
| `npm run build` | `prisma generate && next build` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `eslint .` |
| `npm run format` | `prettier --write .` |
| `npm run db:up` / `db:down` | Bật/tắt container Postgres |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` — dùng ở production |
| `npm run db:reset` | Xoá sạch, migrate lại, seed lại |
| `npm run db:seed` | `tsx prisma/seed.ts` |
| `npm run db:studio` | Mở Prisma Studio |
| `npm test` | `vitest run` — chạy được; mới một file `tests/text-vi.test.ts` |
| `npm run e2e` | `playwright test` — 28 test trong 3 spec; `playwright.config.ts` tự dựng dev server và đặt `DISABLE_RATE_LIMIT=1` |

`vitest.config.ts` đáng đọc vì nó dùng `projects` để mỗi nhóm test chạy trong môi trường riêng: `node` cho hàm thuần, `jsdom` chỉ cho `tests/components/**`. Comment trong file nói lý do — bắt cả bộ test chạy trong jsdom chậm hơn node nhiều lần. API này thay cho `environmentMatchGlobs` của Vitest 3, thứ đã bị bỏ ở Vitest 4; nếu tra tài liệu trên mạng mà thấy tên cũ, đó là tài liệu cho bản trước. Coverage chỉ tính `src/lib/**`, `src/server/matching/**`, `src/config/**`, tức đúng phần logic thuần. Chi tiết ở tài liệu `08` mục 8.

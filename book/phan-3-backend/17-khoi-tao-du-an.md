# Chương 17 — Khởi tạo dự án: dựng bộ khung mà bảy chương sau đứng lên

> **Sau chương này bạn làm được gì**
> - Tạo được dự án `lostlink-school` và cài đúng 52 package mà hệ thống thật đang dùng, đúng version
> - Đọc được từng dòng trong `package.json` và nói được mỗi script làm gì, chạy lúc nào
> - Giải thích được từng cờ trong `tsconfig.json`, kể cả hai cờ mà `create-next-app` không tự đặt
> - Viết `next.config.ts` có bốn security header và biết vì sao mỗi header tồn tại
> - Cấu hình ESLint theo flat config và nói được vì sao `src/generated` bị bỏ qua ở cả ESLint lẫn Git
> - Chạy `npm run dev` lần đầu, đọc hiểu từng dòng terminal in ra
>
> **Bạn cần có trước:** Chương 9 (Next.js), Chương 10 (Database và Prisma), Node 22 trở lên, Git đã cài.   **Thời gian ước lượng:** 150 phút

Đức đã đọc xong Phần 1 và Phần 2. Cậu biết App Router hoạt động ra sao, biết Prisma ánh xạ table thành object thế nào, và có một tập tài liệu thiết kế đủ để biết mình sắp dựng cái gì. Trong máy cậu còn một thư mục `lostlink-school` từ Chương 9 — thư mục do `create-next-app` sinh ra, dùng để thử vài trang, giờ đầy code nháp.

Chương này bắt đầu lại từ đầu, một cách có chủ ý.

Lý do không phải là code nháp kia xấu. Lý do là từ đây trở đi mọi thứ bạn gõ sẽ nằm trong hệ thống thật, và có những quyết định phải đặt đúng ngay từ file đầu tiên vì sửa sau rất tốn. Ba ví dụ: version của Prisma quyết định cú pháp schema bạn viết ở Chương 18; cờ `allowImportingTsExtensions` trong `tsconfig.json` quyết định script seed ở Chương 19 chạy được hay không; và `serverExternalPackages` trong `next.config.ts` quyết định `bcryptjs` có bị Turbopack đóng gói nhầm hay không. Ba thứ ấy đều nằm trong ba file cấu hình, và ba file ấy là toàn bộ nội dung chương này.

Hãy hình dung việc dựng nhà. Chương này không xây bức tường nào cả. Nó đổ móng, chôn ống nước, và kéo dây điện trong tường. Không ai chụp ảnh khoe cái móng, nhưng nếu ống nước chôn sai chỗ thì đục tường ra sửa là chuyện của hai tuần chứ không phải hai giờ.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Một tiệm bánh mới mở phải làm hai việc trước khi nướng chiếc bánh đầu tiên: viết ra danh sách nguyên liệu kèm nhãn hiệu và số lượng chính xác, và dán lên tường quy trình cho từng loại bánh — bột trộn bao lâu, lò bao nhiêu độ. Danh sách nguyên liệu là `package.json`. Quy trình dán tường là mục `scripts` trong đó. Người thợ mới đến chỉ cần đọc hai thứ đó là làm được đúng chiếc bánh mà tiệm vẫn bán, không cần hỏi ai.

---

## 17.1 Tạo dự án: một lệnh, rồi thay gần hết

Có hai cách khởi tạo. Cách thứ nhất là `npm init` rồi tự cài từng package, tự viết từng file cấu hình. Cách này dạy được nhiều nhất nhưng mất khoảng hai giờ và rất dễ bỏ sót một file, dẫn tới lỗi mà bạn chưa đủ kinh nghiệm để dò.

Cách thứ hai — cách chúng ta dùng — là để `create-next-app` dựng bộ khung tối thiểu, rồi thay từng file cấu hình bằng bản thật của LostLink và giải thích chỗ nào khác, khác vì sao. Bạn vẫn đọc và hiểu từng dòng, nhưng không mất thời gian gõ lại thứ máy gõ được.

```bash
# chạy trong thư mục cha của dự án, ví dụ D:\PROJECTS
npx create-next-app@latest lostlink-school
```

Trả lời các câu hỏi đúng như bảng ở Mục 9.2: TypeScript **Yes**, ESLint **Yes**, Tailwind CSS **Yes**, thư mục `src/` **Yes**, App Router **Yes**, Turbopack **Yes**, import alias giữ nguyên `@/*`.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở Windows Terminal, chọn tab PowerShell. Dùng `cd` để đi tới thư mục cha nơi bạn muốn chứa dự án — trong sách này là `D:\PROJECTS`. Sau khi `create-next-app` chạy xong, gõ `cd lostlink-school`. Từ mục 17.2 tới hết Chương 24, **mọi lệnh trong sách đều chạy tại thư mục `lostlink-school/`** — thư mục có file `package.json`. Muốn kiểm tra mình đang đứng đúng chỗ, gõ `ls` (PowerShell hiểu lệnh này) và tìm dòng `package.json` trong danh sách in ra.

Ngay sau khi tạo xong, khởi tạo Git. Đừng để việc này tới cuối tuần.

```bash
# chạy trong thư mục lostlink-school/
git init
git add -A
git commit -m "chore: khoi tao du an bang create-next-app"
```

Commit đầu tiên này là mốc để quay về. Trong ba mục tiếp theo bạn sẽ thay nhiều file; nếu có gì hỏng mà không hiểu vì sao, `git diff` cho bạn thấy chính xác mình đã đổi những gì.

---

## 17.2 `package.json`: bốn dòng đầu và một dòng dễ bỏ sót

Mở `package.json`. Bản do `create-next-app` sinh ra khá gọn. Bản thật của LostLink bắt đầu như sau.

```json
// package.json — phần đầu
{
  "name": "lostlink-school",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "LostLink School — hệ thống tìm đồ thất lạc trong trường học",
  "engines": {
    "node": ">=20.9.0"
  },
```

`name` và `version` là bắt buộc với mọi package Node. Với một ứng dụng không xuất bản lên npm thì hai giá trị này chỉ để nhận dạng, nhưng `version` sẽ có ích khi bạn muốn hiển thị số phiên bản trong khu admin.

`"private": true` chặn `npm publish` chạy nhầm. Không có dòng này, một lệnh gõ sai có thể đẩy toàn bộ code lên npm public. Đây là dòng rẻ nhất trong file.

`"type": "module"` là dòng dễ bỏ sót nhất và cũng là dòng đổi nhiều thứ nhất. Nó khai báo rằng mọi file `.js` trong dự án dùng cú pháp ESM — `import`/`export` — chứ không dùng `require()` kiểu CommonJS. Hệ quả trực tiếp: file cấu hình PostCSS phải tên `postcss.config.mjs` và dùng `export default`, không phải `module.exports`. Hệ quả thứ hai: `eslint.config.mjs` cũng vậy. Nếu bạn từng thấy lỗi `require is not defined in ES module scope`, đây là nguyên nhân.

`engines.node` không ép buộc gì cả — npm chỉ cảnh báo chứ không từ chối cài. Giá trị của nó là ở chỗ ghi lại một sự thật: Next 16 và Prisma 7 cần Node 20.9 trở lên. Người khác clone dự án về, chạy trên Node 18 và gặp lỗi khó hiểu, sẽ thấy dòng cảnh báo này trước.

---

## 17.3 Danh sách dependency: 52 package, và vì sao đúng 52 cái này

Đây là phần dài nhất của chương, và đáng đọc kỹ nhất. Mỗi package là một quyết định: bạn nhận về một chức năng, và nhận luôn code của người lạ chạy trong hệ thống của mình, cùng nghĩa vụ cập nhật nó khi có lỗ hổng bảo mật.

Nguyên tắc của dự án, đã chốt trong `_meta/PROJECT_BRIEF.md`: **không thêm dependency nếu platform đã làm được**. Vì vậy không có Socket.io (dùng Server-Sent Events có sẵn của trình duyệt), không có tRPC (dùng Server Actions), không có axios (dùng `fetch`), và không có `@vercel/blob` (gọi thẳng REST API của nó — bạn sẽ thấy ở Chương 22).

### Dependencies — 29 package chạy cả lúc production

```json
// package.json — mục "dependencies"
  "dependencies": {
    "@auth/prisma-adapter": "2.11.3",
    "@hookform/resolvers": "5.9.1",
    "@prisma/adapter-pg": "^7.10.0",
    "@prisma/client": "7.10.0",
    "@zxing/browser": "0.2.1",
    "@zxing/library": "0.23.0",
    "bcryptjs": "3.0.3",
    "class-variance-authority": "0.7.1",
    "clsx": "2.1.1",
    "date-fns": "4.4.0",
    "dotenv": "^17.4.2",
    "lucide-react": "1.34.0",
    "motion": "13.1.1",
    "nanoid": "6.0.1",
    "next": "16.3.3",
    "next-auth": "5.0.0-beta.32",
    "next-themes": "0.4.6",
    "nodemailer": "8.0.11",
    "pg": "^8.23.0",
    "qrcode": "1.5.4",
    "radix-ui": "1.6.7",
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "react-hook-form": "7.86.0",
    "recharts": "3.10.1",
    "server-only": "0.0.1",
    "sonner": "2.0.8",
    "tailwind-merge": "3.6.0",
    "zod": "4.4.3"
  },
```

Đọc theo nhóm sẽ dễ nhớ hơn đọc theo thứ tự chữ cái.

**Nền tảng.** `next`, `react`, `react-dom` — bộ ba không thể thiếu. Version của `react` và `react-dom` phải luôn giống hệt nhau; lệch một chữ số cuối cũng gây ra lỗi hydration khó dò.

**Database.** `@prisma/client` là thư viện truy vấn. `@prisma/adapter-pg` là driver adapter — cầu nối giữa Prisma và thư viện `pg`. `pg` là client PostgreSQL thuần của Node. Ba package này đi cùng nhau và Chương 18 sẽ giải thích vì sao Prisma 7 cần cả ba, trong khi Prisma 6 chỉ cần một.

**Auth.** `next-auth` ở bản `5.0.0-beta.32` — đây là Auth.js v5, và chữ `beta` là thật chứ không phải nhãn dán cho vui. `@auth/prisma-adapter` giúp Auth.js ghi user và account vào database của bạn. `bcryptjs` băm mật khẩu.

**Validation và form.** `zod` kiểm tra dữ liệu ở runtime. `react-hook-form` quản lý state của form phức tạp, `@hookform/resolvers` nối hai thứ đó lại với nhau.

**Giao diện.** `radix-ui` cung cấp các primitive không có sẵn giao diện — dialog, dropdown, tooltip — đã xử lý sẵn phần accessibility khó nhất. `lucide-react` là bộ icon. `motion` là thư viện animation, tên cũ là Framer Motion. `next-themes` xử lý dark mode. `sonner` hiện toast. `recharts` vẽ biểu đồ. `clsx` và `tailwind-merge` gộp class Tailwind — bạn đã thấy hàm `cn` dùng cả hai ở `src/lib/utils.ts`. `class-variance-authority` định nghĩa biến thể của component, ví dụ nút có ba cỡ và bốn màu.

**Chức năng riêng.** `qrcode` sinh ảnh QR. `@zxing/browser` và `@zxing/library` đọc QR từ camera. `nodemailer` gửi email. `nanoid` sinh mã ngẫu nhiên — `src/lib/ids.ts` dùng nó cho mã QR và mã bàn giao sáu số. `date-fns` định dạng ngày tháng tiếng Việt.

**Hai package nhỏ mà quan trọng.** `dotenv` nạp file `.env` — Chương 18 sẽ nói rõ vì sao Prisma 7 bắt buộc phải có nó. `server-only` là một package đúng một dòng code: nó ném lỗi lúc build nếu một file có `import 'server-only'` bị kéo vào bundle của trình duyệt. `src/server/db.ts`, `src/server/session.ts` và `src/server/services/*` đều mở đầu bằng dòng import ấy. Nó là cái chốt cửa: nếu một ngày nào đó bạn lỡ import `db.ts` vào một Client Component, build sẽ thất bại ngay thay vì lặng lẽ đưa chuỗi kết nối database ra trình duyệt.

> **TỪ HỆ THỐNG THẬT.** Mở `src/server/db.ts` và nhìn dòng đầu tiên sau khối comment: `import 'server-only'`. Rồi mở `src/lib/utils.ts` — file này **không** có dòng đó, và comment ở đầu file ghi rõ lý do: "Không import bất cứ thứ gì chạm database ở đây." Ranh giới giữa `src/lib/` và `src/server/` trong LostLink chính là ranh giới ấy: `lib` là hàm thuần, chạy được ở cả hai phía; `server` chạm database và chỉ chạy ở server.

### DevDependencies — 23 package chỉ cần lúc phát triển

```json
// package.json — mục "devDependencies"
  "devDependencies": {
    "@playwright/test": "1.62.1",
    "@tailwindcss/postcss": "4.3.3",
    "@testing-library/jest-dom": "7.0.1",
    "@testing-library/react": "16.3.3",
    "@types/node": "24.10.1",
    "@types/nodemailer": "8.0.1",
    "@types/pg": "^8.23.1",
    "@types/qrcode": "1.5.6",
    "@types/react": "19.2.18",
    "@types/react-dom": "19.2.5",
    "@vitejs/plugin-react": "6.1.1",
    "@vitest/coverage-v8": "4.1.11",
    "eslint": "9.39.5",
    "eslint-config-next": "16.3.3",
    "jsdom": "30.0.1",
    "prettier": "3.9.6",
    "prettier-plugin-tailwindcss": "0.8.1",
    "prisma": "7.10.0",
    "sharp": "^0.35.4",
    "tailwindcss": "4.3.3",
    "tsx": "4.23.12",
    "typescript": "5.9.3",
    "vitest": "4.1.11"
  }
```

Phân biệt `dependencies` và `devDependencies` rất đơn giản: thứ gì cần có mặt khi ứng dụng đang phục vụ người dùng thì vào nhóm đầu; thứ chỉ cần lúc bạn viết code hoặc lúc build thì vào nhóm sau. Khi deploy, Vercel cài cả hai để build, rồi chỉ giữ lại nhóm đầu trong bundle chạy thật.

`typescript` và toàn bộ `@types/*` chỉ tồn tại lúc kiểm type — sau khi dịch sang JavaScript, chúng biến mất hoàn toàn. `eslint` và `eslint-config-next` bắt lỗi. `prettier` và `prettier-plugin-tailwindcss` định dạng code, plugin thứ hai sắp xếp lại thứ tự class Tailwind theo một quy ước cố định để hai người viết ra cùng một chuỗi class.

`vitest`, `@vitest/coverage-v8`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `@vitejs/plugin-react` là bộ test unit; `@playwright/test` là bộ test end-to-end. Cả hai bộ nằm ở Phần 6.

`tsx` chạy file TypeScript trực tiếp mà không cần biên dịch trước — script seed ở Chương 19 dựa hoàn toàn vào nó. `prisma` là CLI, tức là công cụ dòng lệnh sinh client và chạy migration; nó khác `@prisma/client` ở chỗ CLI không có mặt lúc chạy thật.

`sharp` xử lý ảnh. Nó nằm ở `devDependencies` vì trong LostLink nó chỉ được `prisma/seed-images.ts` dùng, và file đó chỉ chạy lúc seed. `tailwindcss` và `@tailwindcss/postcss` là Tailwind 4 — kiến trúc mới, cấu hình bằng CSS chứ không bằng `tailwind.config.js`, và Chương 25 sẽ dựng lại từ đầu.

### Vì sao phần lớn version không có dấu `^`

Nhìn kỹ danh sách trên: chỉ có năm package mang dấu `^` (`@prisma/adapter-pg`, `dotenv`, `pg`, `@types/pg`, `sharp`), còn lại là số version trần.

Dấu `^` nghĩa là "bản này hoặc bất kỳ bản nào mới hơn nhưng chưa đổi số đầu". `"next": "^16.3.3"` cho phép npm cài 16.4.0 hay 16.9.2. Nghe thì tiện — tự động nhận bản vá lỗi. Nhưng nó có nghĩa là hai người cài cùng một dự án, cách nhau ba tuần, có thể nhận hai bộ thư viện khác nhau. Khi máy bạn chạy được mà máy bạn cùng nhóm thì lỗi, đây là nghi phạm đầu tiên.

Ghim version trần thì mọi người luôn nhận đúng một bộ. Cái giá là bạn phải tự nâng version, một cách có ý thức, và đọc changelog khi nâng. Với một dự án học và một dự án dự thi, cái giá ấy rẻ hơn nhiều so với một buổi tối dò lỗi không tái hiện được.

> **ĐÁNH ĐỔI.** Ghim version trần đổi sự tiện lợi lấy tính lặp lại được. Bạn không còn tự động nhận bản vá bảo mật, nên phải tự chạy `npm outdated` mỗi vài tuần và tự quyết định nâng gì. Với thư viện đông người dùng và thay đổi nhanh như Next.js, đó là việc thật chứ không phải thủ tục. Khi **không** nên ghim: thư viện nội bộ của chính nhóm bạn, nơi bạn kiểm soát được cả hai đầu và muốn bản vá lan ra ngay. File `package-lock.json` cũng ghim toàn bộ cây dependency, nhưng nó chỉ có tác dụng khi mọi người dùng `npm ci` thay vì `npm install` — mà thói quen gõ `npm install` thì khó bỏ.

Cài toàn bộ danh sách trên:

```bash
# chạy trong thư mục lostlink-school/
npm install
```

Lệnh này đọc `package.json`, tải về `node_modules/`, và ghi lại cây dependency đầy đủ vào `package-lock.json`. Commit `package-lock.json` vào Git — nó là ảnh chụp chính xác của những gì máy bạn đang chạy.

---

## 17.4 `scripts`: 22 lệnh, và lệnh nào gọi lệnh nào

Mục `scripts` là nơi bạn đặt tên cho những dãy lệnh dài. Gõ `npm run db:reset` dễ nhớ hơn nhiều so với `prisma migrate reset --force && tsx prisma/seed.ts`.

```json
// package.json — mục "scripts"
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "format": "prettier --write .",
    "db:up": "docker compose up -d",
    "db:down": "docker compose down",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:push": "prisma db push",
    "db:studio": "prisma studio",
    "db:seed": "tsx prisma/seed.ts",
    "db:reset": "prisma migrate reset --force && npm run db:seed",
    "setup": "npm install && npm run db:up && npm run db:generate && npm run db:migrate && npm run db:seed",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:cov": "vitest run --coverage",
    "e2e": "playwright test",
    "e2e:ui": "playwright test --ui",
    "postinstall": "prisma generate"
  },
```

Ba lệnh vòng đời của Next.js đứng đầu. `dev` chạy server phát triển với hot reload. `start` chạy bản đã build. `build` là chỗ đáng chú ý: nó không chỉ gọi `next build` mà gọi `prisma generate` trước. Lý do là Prisma Client được sinh ra vào `src/generated/prisma/` — thư mục nằm trong `.gitignore`, nên trên máy build của Vercel nó không tồn tại. Không sinh trước thì `next build` gặp `import { PrismaClient } from '@/generated/prisma/client'` và báo không tìm thấy module.

`lint` chạy ESLint trên toàn dự án. `typecheck` chạy `tsc --noEmit` — kiểm type mà không sinh file JavaScript nào, vì Next.js tự lo phần dịch. `format` chạy Prettier ghi đè.

Bảy lệnh `db:*` bọc quanh Prisma CLI và Docker. Chương 18 dùng gần hết chúng, nên ở đây chỉ cần biết `db:up` bật Postgres, `db:migrate` áp dụng thay đổi schema, `db:studio` mở giao diện xem dữ liệu.

Hai lệnh gọi lệnh khác đáng nhìn kỹ. `db:reset` xoá database, chạy lại toàn bộ migration, rồi seed lại — một lệnh về trạng thái sạch. `setup` là lệnh dành cho người mới clone dự án về: cài package, bật Docker, sinh client, chạy migration, seed. Năm bước, một dòng. Khi bạn viết README ở Chương 48, đây là lệnh duy nhất cần ghi.

`postinstall` là script đặc biệt: npm tự chạy nó sau mỗi lần `npm install` thành công, không cần ai gõ. Nó gọi `prisma generate`, nên vừa cài xong là Prisma Client đã có sẵn. Đây cũng là lý do `npm install` trong dự án này mất lâu hơn bình thường vài giây.

> **CHẾ ĐỘ HỎNG.** `postinstall` gọi `prisma generate`, mà `prisma generate` đọc `prisma.config.ts`, mà file đó đọc `DATABASE_URL` từ `.env`. Nếu bạn `npm install` khi chưa có file `.env`, lệnh này thất bại và toàn bộ `npm install` báo lỗi đỏ — dù package đã tải về xong hết. Thông báo trông như `Error: Environment variable not found: DATABASE_URL`. Sửa theo thứ tự: copy `.env.example` thành `.env`, kiểm tra dòng `DATABASE_URL` có giá trị, rồi chạy lại `npm install`. Đây là lỗi số một của người clone dự án về lần đầu, và Mục 17.9 sẽ đặt file `.env` vào đúng chỗ trước khi bạn kịp gặp nó.

Cuối cùng, `package.json` còn một mục nữa nằm ngoài `scripts`:

```json
// package.json — mục "prisma"
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  },
```

Mục này cho Prisma CLI biết chạy lệnh nào khi cần seed — cụ thể là sau `prisma migrate reset`. Nó lặp lại thông tin đã có trong `prisma.config.ts`, và Chương 18 sẽ giải thích vì sao ở giai đoạn chuyển tiếp của Prisma 7 thì khai cả hai chỗ là lựa chọn an toàn.

---

## 17.5 `tsconfig.json`: từng cờ, và hai cờ `create-next-app` không đặt

Đây là file cấu hình TypeScript. Bản do `create-next-app` sinh ra đã gần đúng; LostLink đổi ba chỗ.

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2023"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": false,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "verbatimModuleSyntax": false,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts"
  ],
  "exclude": ["node_modules", "e2e"]
}
```

*(Đã rút gọn cách xuống dòng của mảng `lib` và `paths` cho gọn; nội dung giống hệt file thật.)*

**`target: "ES2022"`** quyết định TypeScript dịch xuống phiên bản JavaScript nào. ES2022 có `Object.hasOwn`, có class field, có `await` ở top level của module. Mọi trình duyệt đang được hỗ trợ và mọi bản Node từ 18 trở lên đều hiểu.

**`lib`** khai báo những API mà TypeScript coi là có sẵn. `dom` và `dom.iterable` cho phép dùng `document`, `window`, `FormData`, và duyệt `NodeList` bằng `for...of`. `ES2023` mở thêm vài hàm mảng như `findLast` và `toSorted`. Lưu ý điểm dễ nhầm: khai `dom` không có nghĩa là code chạy được trên trình duyệt — nó chỉ nghĩa là TypeScript không gạch đỏ khi bạn gõ `document`. Việc canh cho code đụng `document` chỉ nằm trong Client Component là việc của bạn, không phải của TypeScript.

**`strict: true`** bật cả một nhóm cờ kiểm tra chặt, trong đó `strictNullChecks` là cờ quan trọng nhất: `string` và `string | null` trở thành hai type khác nhau, và bạn buộc phải xử lý trường hợp `null` trước khi dùng giá trị. Với một hệ thống có nhiều field tuỳ chọn như LostLink — `colorTag`, `brand`, `locationId` đều có thể trống — đây là thứ chặn được nguyên một họ bug.

**`noUncheckedIndexedAccess: false`** là cờ tắt có chủ ý và đáng nói. Nếu bật, `array[0]` sẽ có type `T | undefined` thay vì `T`, vì TypeScript không biết mảng có bao nhiêu phần tử. Về lý thuyết là đúng. Về thực tế, nó khiến mọi vòng lặp và mọi phép truy cập mảng phải thêm dấu `!` hoặc một lần kiểm tra. Trong `src/lib/text-vi.ts` bạn sẽ thấy vẫn có vài dấu `!` ở chỗ tác giả tự chịu trách nhiệm — đó là những chỗ đã kiểm tra biên bằng tay. Đây là một quyết định đánh đổi, không phải chân lý; nhiều dự án khác bật nó và chấp nhận viết dài hơn.

**`noEmit: true`** nghĩa là TypeScript không sinh file `.js` nào. Việc dịch do Turbopack của Next.js lo. TypeScript ở đây chỉ đóng vai người kiểm tra.

**`allowImportingTsExtensions: true`** là cờ đầu tiên `create-next-app` không tự đặt, và Chương 19 sẽ cần tới nó. Nó cho phép viết `import { scoreMatch } from '../src/server/matching/score.ts'` — có đuôi `.ts` trong đường dẫn. Bình thường TypeScript cấm điều đó vì file `.js` sinh ra sẽ trỏ tới một đuôi không tồn tại. Nhưng `noEmit` đang bật nên không có file nào sinh ra, và `tsx` — công cụ chạy script seed — lại thích đuôi tường minh. Mở `prisma/seed.ts` ra bạn sẽ thấy cả bốn dòng import nội bộ đều có đuôi `.ts`.

**`module: "esnext"` và `moduleResolution: "bundler"`** nói với TypeScript rằng có một bundler đứng sau lo phần phân giải đường dẫn, nên nó không cần bắt bạn viết đủ đuôi file như Node thuần yêu cầu.

**`isolatedModules: true`** ép mỗi file phải dịch được độc lập, không cần nhìn sang file khác. Hệ quả bạn sẽ gặp: khi import một type, phải viết `import type { Role } from '...'` chứ không viết `import { Role }`. Mở `src/server/session.ts` ra xem — dòng import `Role` có chữ `type`, còn dòng import `auth` thì không.

**`verbatimModuleSyntax: false`** nới lỏng quy tắc trên một chút, cho phép TypeScript tự loại bỏ những import chỉ chứa type. Với `true`, mọi import type đều bắt buộc phải viết chữ `type`, không có ngoại lệ.

**`jsx: "react-jsx"`** là cú pháp JSX của React 17 trở lên: không cần `import React from 'react'` ở đầu mỗi file component nữa.

**`plugins: [{ "name": "next" }]`** bật plugin của Next.js cho trình soạn thảo — thứ cho bạn gợi ý tự động về `metadata`, về quy ước file, và cảnh báo khi dùng hook trong Server Component.

**`paths`** định nghĩa alias `@/*` trỏ tới `./src/*`. Nhờ nó, `import { db } from '@/server/db'` chạy được từ bất kỳ đâu, thay vì `../../../server/db` đếm nhầm một dấu chấm là hỏng.

Cuối cùng, `exclude` liệt kê `node_modules` và `e2e`. Thư mục `e2e` chứa test Playwright, mà Playwright có bộ type riêng đôi khi xung đột với type của Vitest. Tách nó ra khỏi phạm vi kiểm type chính là cách tránh xung đột đó.

> **DỪNG LẠI VÀ THỬ.** Mở `tsconfig.json`, đổi `"strict": true` thành `"strict": false`, lưu lại, rồi chạy `npm run typecheck`. Ghi lại số lỗi (nhiều khả năng là 0, vì tắt kiểm tra thì không có gì để báo). Bây giờ bật lại `true` và thêm vào một file bất kỳ dòng `const x: string = null`. Chạy lại `npm run typecheck` và đọc thông báo. Nhớ mặt nó — `Type 'null' is not assignable to type 'string'` là thông báo bạn sẽ gặp nhiều nhất trong bảy chương tới, và mỗi lần gặp là một lần TypeScript vừa chặn một `TypeError` lúc chạy thật.

---

## 17.6 `next.config.ts`: bốn mục, trong đó một mục là bảo mật

File này do `create-next-app` sinh ra gần như rỗng. Bản của LostLink có bốn mục.

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@prisma/client', 'pg', 'bcryptjs', 'nodemailer'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: '**.public.blob.vercel-storage.com' },
    ],
  },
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
}

export default nextConfig
```

**Dòng 4 — `reactStrictMode: true`.** Ở chế độ dev, React gọi mỗi component hai lần và chạy mỗi `useEffect` hai lần rồi dọn dẹp giữa hai lần. Nghe như phá hoại, nhưng đó chính là mục đích: nếu component của bạn có state ẩn hoặc effect không dọn dẹp đúng, lỗi sẽ lộ ra ngay trên máy bạn thay vì lộ ra trên điện thoại người dùng. Ở production nó không chạy hai lần.

**Dòng 5 — `poweredByHeader: false`.** Mặc định Next.js gắn header `X-Powered-By: Next.js` vào mọi response. Đó là thông tin miễn phí cho người muốn dò hệ thống: biết framework thì biết luôn danh sách lỗ hổng đã công bố của framework ấy để thử. Tắt đi không làm hệ thống an toàn hơn về bản chất, nhưng nó bỏ đi một bậc thang.

**Dòng 6 — `serverExternalPackages`.** Bốn package trong danh sách này bị Turbopack loại khỏi quá trình đóng gói và để nguyên cho Node `require` lúc chạy. Lý do là cả bốn đều có phần code gốc hoặc phần đọc file mà bundler không xử lý đúng: `pg` mở socket TCP, `bcryptjs` có vòng lặp băm nặng, `@prisma/client` đọc file schema đã sinh, `nodemailer` đọc template. Bỏ dòng này ra, bạn sẽ gặp những thông báo lỗi rất khó hiểu kiểu `Module not found: Can't resolve 'pg-native'` — lỗi về một package không hề nằm trong danh sách dependency của bạn.

**Dòng 7–13 — `images`.** `next/image` tự chuyển ảnh sang định dạng nhẹ hơn khi trình duyệt hỗ trợ; thứ tự trong `formats` là thứ tự ưu tiên, AVIF trước WebP. `remotePatterns` là danh sách trắng tên miền được phép hiển thị ảnh. Hai mục ở đây tương ứng với hai nguồn ảnh thật: `lh3.googleusercontent.com` là ảnh đại diện của người đăng nhập bằng Google, còn `**.public.blob.vercel-storage.com` là nơi ảnh upload nằm khi deploy. Danh sách trắng này tồn tại vì nếu để mở, ai đó có thể ép server của bạn tải và xử lý ảnh khổng lồ từ một tên miền bất kỳ — tốn băng thông và tiền của bạn để phục vụ mục đích của họ.

**Dòng 14–29 — `headers()`.** Bốn header gắn vào mọi response.

`X-Content-Type-Options: nosniff` cấm trình duyệt tự đoán kiểu file. Không có nó, một file người dùng upload được server khai là `text/plain` vẫn có thể bị trình duyệt "đoán" thành HTML và chạy script bên trong.

`X-Frame-Options: DENY` cấm nhúng trang của bạn vào `<iframe>` của trang khác. Đây là lá chắn chống clickjacking — kỹ thuật đặt một iframe trong suốt lên trên trang giả, khiến người dùng tưởng đang bấm nút này mà thật ra bấm nút kia trong trang thật của bạn.

`Referrer-Policy: strict-origin-when-cross-origin` giới hạn thông tin gửi kèm khi người dùng bấm link đi sang trang khác. Với giá trị này, trang bên kia chỉ biết họ đến từ `lostlink.school`, không biết họ đến từ `/tin/L042` — một URL có thể để lộ thứ không cần lộ.

`Permissions-Policy` khai báo trang này dùng những khả năng nào của thiết bị. `camera=(self)` cho phép chính trang này mở camera — cần cho việc quét QR ở Chương 35. `microphone=()` là danh sách rỗng, tức cấm hoàn toàn. `geolocation=(self)` cho phép lấy vị trí. `interest-cohort=()` từ chối tham gia cơ chế theo dõi quảng cáo theo nhóm sở thích của trình duyệt.

Header thứ năm, Content-Security-Policy, không nằm ở đây mà nằm ở `src/proxy.ts`, vì giá trị của nó phụ thuộc vào `NODE_ENV` và vào origin của từng request. Chương 20 sẽ mở file đó ra.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Bốn dòng header ở trên giống bốn dòng nội quy dán ở cửa một phòng thí nghiệm: không được tự đoán chai nào đựng gì, không được cho người ngoài đứng che trước cửa, không kể cho người lạ biết bạn vừa từ phòng nào sang, và chỉ dùng đúng những thiết bị đã ghi trong danh sách. Không dòng nào ngăn được một người quyết tâm phá hoại. Chúng ngăn những tai nạn thường ngày, và số tai nạn thường ngày nhiều gấp hàng nghìn lần số vụ phá hoại có chủ đích.

---

## 17.7 `postcss.config.mjs` và `eslint.config.mjs`

Hai file nhỏ, nhưng cả hai đều liên quan tới dòng `"type": "module"` ở Mục 17.2.

```js
// postcss.config.mjs
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
export default config
```

PostCSS là công cụ chạy qua file CSS và biến đổi nó. Ở Tailwind 4, toàn bộ Tailwind gói gọn thành đúng một plugin PostCSS — khác hẳn Tailwind 3, vốn cần cả `tailwindcss`, `autoprefixer`, và một file `tailwind.config.js` liệt kê đường dẫn cần quét. Ở phiên bản 4, phần cấu hình chuyển vào chính file CSS bằng chỉ thị `@theme`, và Chương 25 sẽ viết nó.

Đuôi `.mjs` chứ không phải `.js` là bắt buộc ở đây. Với `"type": "module"`, file `.js` cũng được coi là ESM, nhưng nhiều công cụ vẫn dò tìm đúng tên `postcss.config.mjs`. Giữ đuôi `.mjs` là cách tránh một loại lỗi im lặng: file cấu hình tồn tại nhưng không được đọc, Tailwind không chạy, và bạn ngồi nhìn một trang web không có style nào mà không có thông báo lỗi nào.

```js
// eslint.config.mjs
import { FlatCompat } from '@eslint/eslintrc'

const compat = new FlatCompat({ baseDirectory: import.meta.dirname })

export default [
  { ignores: ['.next/**', 'node_modules/**', 'src/generated/**', 'coverage/**', 'playwright-report/**'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
]
```

ESLint 9 dùng **flat config** — cấu hình phẳng: file export ra một mảng, mỗi phần tử là một khối cấu hình, và các khối sau đè lên khối trước. Cách này thay cho `.eslintrc.json` với hệ thống `extends` lồng nhau của ESLint 8, vốn khó đoán thứ tự áp dụng.

`FlatCompat` là cầu nối: `eslint-config-next` vẫn được viết theo định dạng cũ, và `compat.extends()` dịch nó sang định dạng mới. Toán tử `...` trải kết quả ra thành các phần tử của mảng.

Khối đầu tiên chỉ có `ignores` — đây là quy ước của flat config: một khối chỉ chứa `ignores` sẽ áp dụng cho toàn bộ cấu hình. Năm mục trong danh sách đều là thư mục do máy sinh ra: `.next` là bản build, `coverage` là báo cáo test, `playwright-report` là báo cáo e2e, và `src/generated` là Prisma Client.

Khối cuối chỉnh hai rule. `no-unused-vars` hạ từ lỗi xuống cảnh báo, và bỏ qua những biến bắt đầu bằng dấu gạch dưới — nhờ vậy `_prevState` trong mọi Server Action không bị báo. Bạn sẽ thấy cách đặt tên này ở khắp `src/server/actions/` từ Chương 21. `no-explicit-any` cũng hạ xuống cảnh báo: dùng `any` vẫn là dấu hiệu xấu và vẫn hiện gạch vàng, nhưng nó không chặn được build ở những chỗ thật sự cần thoát type tạm thời.

> **TỪ HỆ THỐNG THẬT.** `eslint.config.mjs` import từ `@eslint/eslintrc`, nhưng package đó **không** có trong `devDependencies` của LostLink — nó đến gián tiếp qua `eslint`. Hiện tại chạy được, vì npm đặt package gián tiếp phẳng trong `node_modules`. Nhưng đó là một chỗ dựa mong manh: một bản `eslint` mới bỏ dependency ấy đi là lint hỏng ngay. Cách chắc chắn là thêm `"@eslint/eslintrc"` vào `devDependencies` với đúng version đang cài. Đây là loại chi tiết bạn sẽ bắt gặp khi đọc code thật, và biết cách phát hiện nó quan trọng hơn bản thân lỗi này.

---

## 17.8 `.gitignore`, và vì sao `src/generated` bị bỏ qua

```text
# .gitignore
node_modules
.next
out
build
.env
.env*.local
.DS_Store
*.pem
npm-debug.log*
.vercel
next-env.d.ts
/src/generated
/public/uploads/*
!/public/uploads/.gitkeep
/test-results
/playwright-report
/coverage
tsconfig.tsbuildinfo
```

Nguyên tắc chung: **Git chỉ giữ thứ con người viết ra.** Mọi thứ máy sinh lại được từ những thứ ấy đều nằm ngoài.

`node_modules` sinh lại được từ `package-lock.json`. `.next`, `out`, `build` sinh lại được từ code. `coverage`, `test-results`, `playwright-report` sinh lại được từ test. `tsconfig.tsbuildinfo` là cache của TypeScript. `next-env.d.ts` do Next.js viết lại mỗi lần chạy.

`.env` và `.env*.local` chứa secret. Đây là dòng quan trọng nhất trong file. Một `AUTH_SECRET` hay một `BLOB_READ_WRITE_TOKEN` lỡ commit lên GitHub public thì coi như đã lộ vĩnh viễn — xoá commit sau đó không cứu được, vì lịch sử Git giữ lại tất cả và các bot quét GitHub tìm secret chạy liên tục. Cách xử lý duy nhất đúng khi lỡ commit là thu hồi giá trị cũ và sinh giá trị mới ở nơi cấp nó. `*.pem` là file khoá riêng, cùng lý do.

Hai dòng về uploads là một cặp. `/public/uploads/*` bỏ qua mọi ảnh người dùng upload — chúng là dữ liệu, không phải code. Nhưng Git không lưu được thư mục rỗng, mà `src/server/services/upload.ts` lại cần thư mục ấy tồn tại. Dấu `!` ở dòng sau là phủ định: giữ lại đúng file `.gitkeep` bên trong. Đây là mẹo chuẩn để commit một thư mục rỗng.

**`/src/generated` là dòng đáng nói nhất.** Đây là nơi Prisma sinh ra client — vài nghìn dòng TypeScript được viết lại mỗi lần schema đổi.

Có ba lý do bỏ qua nó. Thứ nhất, nó là thứ máy sinh, và `prisma generate` chạy được ở bất cứ đâu có `schema.prisma`. Thứ hai, nó rất lớn và đổi toàn bộ mỗi lần bạn thêm một field, khiến mọi pull request có một diff hàng nghìn dòng mà không ai đọc — che mất phần thay đổi thật. Thứ ba, và đây là lý do kỹ thuật: client được sinh ra có thể phụ thuộc vào nền tảng, nên bản sinh trên Windows chưa chắc chạy đúng trên máy Linux của Vercel.

Đổi lại, mỗi người clone dự án về phải chạy `prisma generate` trước khi code chạy được. Đó chính là việc mà `postinstall` và `"build": "prisma generate && next build"` ở Mục 17.4 lo giúp bạn.

Dấu `/` ở đầu `/src/generated` có ý nghĩa: nó neo mẫu vào thư mục gốc của dự án. Không có dấu ấy, Git sẽ bỏ qua mọi thư mục tên `generated` ở mọi độ sâu.

---

## 17.9 `.env.example` và `.env`: hai file, một sự phân công

`.env` chứa giá trị thật và không bao giờ vào Git. Nhưng người mới clone dự án cần biết dự án cần những biến nào. Giải pháp là một file thứ hai chỉ chứa **tên biến và giá trị mẫu vô hại**, và file đó thì commit.

```bash
# .env.example
DATABASE_URL="postgresql://lostlink:lostlink@localhost:5433/lostlink?schema=public"
AUTH_SECRET="dev-only-secret-change-me-in-production-0123456789abcdef"
AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_SCHOOL_NAME="Trường THPT Nguyễn Trãi"
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""
UPLOAD_DRIVER="local"
BLOB_READ_WRITE_TOKEN=""
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
SMTP_FROM="LostLink School <no-reply@lostlink.school>"
TELEGRAM_BOT_TOKEN=""
MATCH_MIN_SCORE="0.42"
MATCH_MAX_SUGGESTIONS="8"
```

Chép nó thành `.env` ngay bây giờ:

```bash
# chạy trong thư mục lostlink-school/
cp .env.example .env
```

Trên PowerShell, `cp` là alias của `Copy-Item` nên lệnh trên chạy được nguyên văn.

Bốn biến đầu đủ để chạy tới hết Chương 19. `DATABASE_URL` trỏ tới Postgres chạy trong Docker — chú ý cổng `5433` chứ không phải `5432` mặc định, và Chương 18 sẽ giải thích vì sao. `AUTH_SECRET` là khoá ký JWT; giá trị mẫu trong file này chỉ dùng khi học, và Chương 20 sẽ chỉ cách sinh giá trị thật. `NEXT_PUBLIC_SCHOOL_NAME` xuất hiện trên giao diện — đây là chỗ đổi tên trường khi bạn triển khai cho trường mình.

Tiền tố `NEXT_PUBLIC_` có ý nghĩa cứng: chỉ những biến mang tiền tố này mới đọc được từ code chạy trong trình duyệt, và giá trị của chúng được nhúng thẳng vào JavaScript gửi xuống máy người dùng. Quy tắc rút ra: **thứ gì là secret thì tuyệt đối không được mang tiền tố ấy.** Nhìn lại danh sách trên — `AUTH_SECRET`, `AUTH_GOOGLE_SECRET`, `BLOB_READ_WRITE_TOKEN`, `SMTP_PASSWORD`, `TELEGRAM_BOT_TOKEN` đều không có, và đó không phải ngẫu nhiên.

Hai biến cuối, `MATCH_MIN_SCORE` và `MATCH_MAX_SUGGESTIONS`, là tham số của matching engine. `src/config/site.ts` đọc chúng ra:

```ts
// src/config/site.ts — trích mục `rules`
export const rules = {
  /** Điểm tối thiểu để hệ thống dám gợi ý một cặp ghép nối. */
  matchMinScore: Number(process.env.MATCH_MIN_SCORE ?? 0.42),
  /** Số gợi ý tối đa lưu cho mỗi tin. Nhiều hơn thế chỉ làm người dùng rối. */
  matchMaxSuggestions: Number(process.env.MATCH_MAX_SUGGESTIONS ?? 8),
```

Đưa hai con số này ra biến môi trường, thay vì viết cứng trong code, nghĩa là người vận hành chỉnh được độ nhạy của engine mà không cần build lại ứng dụng. Chương 24 sẽ dùng đúng cơ chế này để chỉnh ngưỡng theo dữ liệu thật của trường.

---

## 17.10 Chạy `npm run dev` lần đầu, và đọc những gì hiện ra

```bash
# chạy trong thư mục lostlink-school/
npm run dev
```

Terminal in ra đại ý như sau — con số và thời gian trên máy bạn sẽ khác:

```text
> lostlink-school@1.0.0 dev
> next dev

  ▲ Next.js 16.3.3 (Turbopack)
  - Local:        http://localhost:3000
  - Network:      http://192.168.1.12:3000
  - Environments: .env

 ✓ Starting...
 ✓ Ready in 1.4s
```

Đọc từng dòng, vì mỗi dòng xác nhận một thứ bạn vừa cấu hình.

Hai dòng đầu là npm nhắc lại nó đang chạy script nào. `▲ Next.js 16.3.3 (Turbopack)` xác nhận đúng version trong `package.json` và đúng bundler. `Local` là địa chỉ mở trên máy bạn. `Network` là địa chỉ mở được từ điện thoại cùng wifi — dòng này sẽ rất có ích ở Chương 35 khi bạn cần quét QR bằng camera thật.

`Environments: .env` là dòng đáng để ý nhất. Nó xác nhận Next.js đã tìm thấy và nạp file `.env` của bạn. Nếu dòng này không xuất hiện, file `.env` chưa tồn tại hoặc bị đặt sai chỗ, và mọi lỗi về sau sẽ bắt nguồn từ đó.

`Ready in 1.4s` là lúc server sẵn sàng. Lưu ý một hành vi của Turbopack dễ gây hiểu nhầm: nó **không** dựng trang nào cho tới khi có người mở trang đó. Vì vậy lần đầu bạn mở `http://localhost:3000` sẽ mất thêm một hai giây và terminal in thêm một dòng `✓ Compiled / in ...`. Lần sau vào lại thì tức thì. Đó là thiết kế, không phải chậm.

Mở trình duyệt vào `http://localhost:3000`, bạn thấy trang mẫu của Next.js. Nó chưa phải LostLink — Phần 4 mới dựng giao diện. Việc của chương này chỉ là làm cho bộ khung đứng vững.

Trước khi đóng chương, chạy hai lệnh kiểm tra:

```bash
# chạy trong thư mục lostlink-school/
npm run typecheck
npm run lint
```

Cả hai phải im lặng hoặc chỉ in vài cảnh báo vàng. Nếu có lỗi đỏ, đừng đi tiếp — mọi chương sau đều xây trên chỗ này.

Rồi commit:

```bash
# chạy trong thư mục lostlink-school/
git add -A
git commit -m "chore: cau hinh tsconfig, next.config, eslint, gitignore, env"
```

> **DỪNG LẠI VÀ THỬ.** Mở `next.config.ts`, tạm xoá dòng `poweredByHeader: false`, lưu, và khởi động lại `npm run dev` (file cấu hình không tự nạp lại). Mở trình duyệt, bấm F12, sang tab Network, tải lại trang, bấm vào request đầu tiên và tìm mục Response Headers. Bạn sẽ thấy `X-Powered-By: Next.js`. Bây giờ trả lại dòng đã xoá, khởi động lại, và kiểm tra lần nữa — header đó biến mất, còn bốn header ở mục `headers()` thì vẫn nằm nguyên đó. Năm phút này dạy bạn cách kiểm chứng mọi thứ trong Mục 17.6 bằng chính mắt mình, thay vì tin lời sách.

---

## 17.11 Tự kiểm tra

1. `"type": "module"` trong `package.json` ảnh hưởng tới hai file cấu hình nào, và ảnh hưởng thế nào?
2. Vì sao `"build"` phải là `prisma generate && next build` chứ không chỉ `next build`?
3. `postinstall` chạy lúc nào, và vì sao nó thất bại khi chưa có file `.env`?
4. Nêu ba khác biệt giữa `dependencies` và `devDependencies`. `sharp` nằm ở nhóm nào, vì sao?
5. Dấu `^` trước số version cho phép npm cài những bản nào? Nêu một tình huống cụ thể mà nó gây rắc rối.
6. Cờ `allowImportingTsExtensions` phục vụ file nào trong dự án? Vì sao bật được nó mà không gây lỗi?
7. `noUncheckedIndexedAccess: false` đánh đổi cái gì lấy cái gì?
8. Bốn package trong `serverExternalPackages` có điểm gì chung?
9. `remotePatterns` trong `images` tồn tại để chặn chuyện gì? Nếu để trống thì sao?
10. Với mỗi header trong `headers()`, nêu một cách tấn công cụ thể mà nó làm khó hơn.
11. Vì sao Content-Security-Policy không nằm trong `next.config.ts`?
12. Trong flat config của ESLint, một khối chỉ chứa `ignores` có tác dụng tới đâu?
13. Nêu ba lý do `src/generated` nằm trong `.gitignore`. Cái giá phải trả là gì, và ai trả?
14. Hai dòng `/public/uploads/*` và `!/public/uploads/.gitkeep` phối hợp với nhau ra sao?
15. Biến nào trong `.env.example` được phép mang tiền tố `NEXT_PUBLIC_`, biến nào tuyệt đối không? Nêu phép thử.

---

## 17.12 Prompt cho chương này

### Prompt 1 — Dựng `package.json` đúng version, không thêm gì

```text
# ROLE
Bạn là build engineer chuyên cấu hình dự án Next.js 16 với TypeScript strict,
Prisma 7 và PostgreSQL, quen với việc ghim version chính xác.

# CONTEXT
Dự án: LostLink School — web báo mất đồ và trả lại đồ thất lạc trong trường học.
Stack đã chốt: Next.js 16.3.3, React 19.2.8, TypeScript 5.9.3, Tailwind CSS 4.3.3,
Prisma 7.10.0, PostgreSQL 17, Auth.js (next-auth 5.0.0-beta.32), Zod 4.4.3,
Vitest 4.1.11, Playwright 1.62.1.
Dự án chạy Postgres bằng Docker Compose ở cổng 5433.
Script seed chạy bằng tsx, không biên dịch trước.
Nguyên tắc dự án: không thêm dependency nếu platform đã làm được.
Cụ thể: dùng Server-Sent Events thay Socket.io, Server Actions thay tRPC,
fetch thay axios, next/image thay thư viện ảnh.

# GOAL
Tạo file package.json hoàn chỉnh cho dự án. Kết quả cuối cùng là một file JSON
hợp lệ, chạy được `npm install` rồi `npm run dev` mà không thiếu package nào.

# CONSTRAINTS
- "type": "module" và "private": true bắt buộc có
- Ghim version trần, KHÔNG dùng dấu ^ hay ~ cho các package đã nêu version ở CONTEXT
- Không thêm: socket.io, trpc, axios, swr, tanstack-query, styled-components,
  moment, lodash, express
- Không thêm bất kỳ package nào không được dùng ở đâu trong dự án
- engines.node phải là ">=20.9.0"

# RULES
1. Mục scripts phải có đủ: dev, build, start, lint, typecheck, format,
   db:up, db:down, db:generate, db:migrate, db:deploy, db:push, db:studio,
   db:seed, db:reset, setup, test, test:watch, test:cov, e2e, e2e:ui, postinstall.
2. "build" phải chạy prisma generate trước next build.
3. "postinstall" chạy prisma generate.
4. "setup" gọi lần lượt: npm install, db:up, db:generate, db:migrate, db:seed.
5. Thêm mục "prisma" ở cấp cao nhất với { "seed": "tsx prisma/seed.ts" }.
6. typescript, prisma, tsx, vitest, playwright, eslint, prettier, tailwindcss,
   sharp và mọi @types/* phải nằm ở devDependencies, không nằm ở dependencies.

# OUTPUT
Trả về đúng một khối code JSON là toàn bộ nội dung package.json.
Không kèm lời dẫn, không giải thích, không comment trong JSON.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] JSON parse được, không có dấu phẩy thừa và không có comment
- [ ] Không có package nào trong danh sách cấm ở CONSTRAINTS
- [ ] Đủ 22 script, tên viết đúng từng ký tự
- [ ] build và postinstall đều gọi prisma generate
- [ ] Không có @types/* nào nằm nhầm ở dependencies
```

**Vì sao prompt này viết như vậy.** Bốn dòng cuối CONTEXT — "không thêm dependency nếu platform đã làm được", kèm bốn ví dụ cụ thể — là phần cứu bạn khỏi lỗi tốn kém nhất. Mô hình học từ hàng triệu dự án Next.js trên mạng, mà phần lớn trong số đó có `axios` và `swr`, nên nếu không cấm tường minh thì nó sẽ thêm vào theo phản xạ, và bạn sẽ có hai package chẳng bao giờ được import. CONSTRAINTS "ghim version trần" cần nói rõ vì mặc định của npm là thêm dấu `^`, và mô hình bắt chước mặc định ấy. RULES số 2 và số 3 nói riêng về `prisma generate` ở hai chỗ, vì đây là quy tắc riêng của Prisma 7 với generator có `output` — mô hình gần như không tự thêm. RULES số 6 liệt kê tên cụ thể thay vì nói chung chung "đặt đúng nhóm", vì ranh giới `dependencies`/`devDependencies` là chỗ mô hình đoán sai nhiều nhất, đặc biệt với `sharp` và `prisma`. Gạch đầu EVALUATION nhắc "không có comment trong JSON" vì mô hình rất hay chèn `//` để giải thích, và JSON thì không có comment — file sinh ra sẽ không parse được.

### Prompt 2 — Viết `next.config.ts` có security header

```text
# ROLE
Bạn là engineer chuyên cấu hình Next.js 16 App Router, chú trọng security header
và cấu hình ảnh.

# CONTEXT
Dự án LostLink School. Next.js 16.3.3 với Turbopack, TypeScript 5.9 strict.
Server dùng Prisma 7 với driver adapter, thư viện pg, bcryptjs để băm mật khẩu,
và nodemailer để gửi email — cả bốn đều có phần code gốc hoặc đọc file,
nên bundler không xử lý đúng.
Ảnh trong ứng dụng đến từ hai nguồn: avatar Google (lh3.googleusercontent.com)
và ảnh upload trên Vercel Blob (tên miền dạng *.public.blob.vercel-storage.com).
Ứng dụng có tính năng quét QR bằng camera và chọn vị trí bằng geolocation.
Ứng dụng KHÔNG dùng microphone.
Content-Security-Policy được đặt ở nơi khác (src/proxy.ts) vì nó phụ thuộc
NODE_ENV và origin của từng request — đừng đặt nó ở file này.

# GOAL
Tạo file next.config.ts hoàn chỉnh. Kết quả cuối cùng là một file TypeScript
có type đúng, chạy `npm run dev` không cảnh báo.

# CONSTRAINTS
- Dùng cú pháp TypeScript với `import type { NextConfig } from 'next'`
- Không dùng cú pháp CommonJS (module.exports)
- Không bật experimental flag nào
- Không thêm Content-Security-Policy vào file này
- Không dùng `domains` trong images (đã deprecated) — dùng `remotePatterns`

# RULES
1. Dòng đầu tiên là comment ghi đường dẫn file.
2. Bật reactStrictMode, tắt poweredByHeader.
3. Khai serverExternalPackages với đúng bốn package nêu ở CONTEXT.
4. images.formats ưu tiên avif trước webp.
5. Hàm headers() async, áp cho source '/:path*', gồm đúng bốn header:
   X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy.
6. Permissions-Policy phải cho phép camera và geolocation với self, cấm hẳn
   microphone, và từ chối interest-cohort.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung next.config.ts.
Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có Content-Security-Policy trong file
- [ ] serverExternalPackages có đúng bốn phần tử, không thừa không thiếu
- [ ] Đúng bốn header, tên viết chuẩn HTTP (gạch nối, viết hoa đầu từ)
- [ ] microphone=() là danh sách rỗng, không phải microphone=(self)
- [ ] File dùng export default và có type NextConfig
```

**Vì sao prompt này viết như vậy.** Câu "Content-Security-Policy được đặt ở nơi khác… đừng đặt nó ở file này" xuất hiện hai lần — một lần ở CONTEXT kèm lý do, một lần ở CONSTRAINTS dưới dạng lệnh cấm. Lặp lại có chủ ý: khi được yêu cầu viết security header, mô hình gần như luôn thêm CSP vì đó là header nổi tiếng nhất, và một CSP viết vội sẽ chặn mất script của chính Next.js, khiến trang trắng mà không có thông báo lỗi rõ ràng. Việc nêu **lý do** ở CONTEXT quan trọng hơn lệnh cấm ở CONSTRAINTS: mô hình tuân thủ tốt hơn khi hiểu vì sao. Đoạn giải thích về bốn package có "code gốc hoặc đọc file" giúp mô hình không tự ý thêm hay bớt package khác vào danh sách. Gạch thứ tư của EVALUATION nhắm vào một lỗi rất cụ thể: `microphone=()` và `microphone=(self)` trông gần giống nhau nhưng nghĩa ngược nhau, và mô hình hay điền `self` cho đều tay.

### Prompt 3 — Rà soát lại cấu hình đã có

```text
# ROLE
Bạn là reviewer đọc cấu hình dự án Next.js và chỉ ra những chỗ sai hoặc thiếu,
không viết lại toàn bộ.

# CONTEXT
Dự án LostLink School. Next.js 16.3.3, React 19.2.8, TypeScript 5.9.3 strict,
Prisma 7.10.0 (generator "prisma-client", output "../src/generated/prisma"),
Tailwind CSS 4.3.3, ESLint 9 flat config, package.json có "type": "module".
Script seed là prisma/seed.ts, chạy bằng tsx, và nó import các file trong src/
bằng đường dẫn tương đối CÓ đuôi .ts.
Prisma Client được sinh vào src/generated/ và thư mục đó không commit vào Git.
Nội dung bốn file cần rà: package.json, tsconfig.json, next.config.ts,
eslint.config.mjs — dán nguyên văn ở cuối prompt.

# GOAL
Tìm mọi chỗ trong bốn file làm cho một trong bốn lệnh sau thất bại:
npm install, npm run dev, npm run build, npm run db:seed.
Kết quả cuối cùng là một bảng các phát hiện, kèm bản vá tối thiểu cho từng cái.

# CONSTRAINTS
- Không viết lại nguyên file; chỉ nêu dòng cần sửa và nội dung mới của dòng đó
- Không đề xuất đổi version của bất kỳ package nào
- Không đề xuất thêm dependency mới, trừ khi có file đang import nó mà nó
  không có trong package.json
- Không đề xuất thay đổi thuộc về sở thích cá nhân (thứ tự key, cách đặt tên)

# RULES
1. Mỗi phát hiện phải nêu rõ: file, dòng hoặc key, lệnh nào sẽ thất bại,
   và thông báo lỗi dự kiến trông ra sao.
2. Kiểm riêng cờ allowImportingTsExtensions: script seed import có đuôi .ts,
   nên thiếu cờ này là lỗi.
3. Kiểm riêng: src/generated có nằm trong ignores của ESLint không.
4. Kiểm riêng: mọi package được import trong bốn file này có mặt trong
   package.json không, kể cả package đến gián tiếp.
5. Sắp xếp phát hiện theo mức nghiêm trọng: chặn lệnh chạy trước, cảnh báo sau.
6. Nếu một file không có vấn đề gì, ghi rõ "không phát hiện vấn đề" cho file đó.

# OUTPUT
Trả về một bảng Markdown năm cột: file, vị trí, mức nghiêm trọng, vấn đề,
bản vá. Sau bảng, không viết thêm gì.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi phát hiện đều gắn với một lệnh cụ thể sẽ thất bại, không phải ý kiến
- [ ] Không có đề xuất nào đổi version package
- [ ] Đã kiểm đủ bốn file, kể cả file không có vấn đề
- [ ] Bản vá là dòng cụ thể, không phải mô tả chung chung
- [ ] Không viết lại nguyên file nào
```

**Vì sao prompt này viết như vậy.** Prompt này khác hai prompt trên ở chỗ nó **không** yêu cầu tạo mới mà yêu cầu rà soát, và đó là loại prompt bạn sẽ dùng nhiều nhất sau này. Phần khó nhất của việc nhờ AI review là ngăn nó trả về một danh sách dài những góp ý vô thưởng vô phạt — "nên sắp xếp key theo thứ tự chữ cái", "nên thêm comment". CONSTRAINTS gạch cuối cấm thẳng loại đó, và RULES số 1 buộc mỗi phát hiện phải gắn với một lệnh cụ thể sẽ thất bại. Hai điều kiện ấy cùng nhau biến output từ "ý kiến" thành "sự kiện kiểm chứng được": bạn chạy lệnh đó, hoặc nó hỏng thật, hoặc mô hình sai. RULES số 2, 3, 4 chỉ đích danh ba chỗ khó thấy nhất trong dự án này — nếu chỉ nói "hãy rà kỹ", mô hình sẽ tập trung vào những chỗ dễ. Câu "kể cả package đến gián tiếp" ở RULES số 4 là câu bắt được đúng vấn đề `@eslint/eslintrc` đã nói ở Mục 17.7.

---

## 17.13 Nếu bị kẹt

**`npm install` báo lỗi ở bước `postinstall`.** Gần như luôn là do chưa có file `.env`. Chạy `cp .env.example .env` rồi cài lại. Nếu vẫn lỗi, chạy riêng `npx prisma generate` để đọc thông báo đầy đủ — thông báo lúc chạy trong `postinstall` thường bị cắt bớt.

**`npm không được nhận diện là lệnh`.** Node chưa cài hoặc chưa vào PATH. Đóng terminal, mở lại, gõ `node -v`. Nếu vẫn không ra, quay lại Chương 03 của phần Mở đầu.

**`ReferenceError: require is not defined in ES module scope`.** Một file cấu hình đang dùng `module.exports` trong khi `package.json` có `"type": "module"`. Đổi file đó sang `export default`, hoặc đổi đuôi thành `.cjs` nếu bạn thật sự cần CommonJS.

**`Cannot find module '@/generated/prisma/client'`.** Prisma Client chưa được sinh. Chạy `npx prisma generate`. Lỗi này xuất hiện mỗi lần bạn clone dự án về máy mới, và mỗi lần bạn xoá `node_modules`.

**`Module not found: Can't resolve 'pg-native'`.** Thiếu `serverExternalPackages` trong `next.config.ts`, hoặc thiếu `pg` trong danh sách ấy. Thêm vào rồi khởi động lại `npm run dev` — file cấu hình không tự nạp lại.

**Trang không có style nào, chữ đen trên nền trắng.** PostCSS chưa chạy. Kiểm tra ba thứ theo thứ tự: file có đúng tên `postcss.config.mjs` không (không phải `.js`); nội dung có đúng plugin `@tailwindcss/postcss` không; `src/app/globals.css` có dòng `@import "tailwindcss";` không.

**`npm run lint` báo `Cannot find package '@eslint/eslintrc'`.** Thêm `"@eslint/eslintrc"` vào `devDependencies` với version đang có trong `node_modules`, rồi cài lại. Xem lại hộp "TỪ HỆ THỐNG THẬT" ở Mục 17.7.

**Cổng 3000 đã bị chiếm.** Next.js sẽ tự nhảy sang 3001 và in ra địa chỉ mới. Nếu bạn cần đúng 3000, tìm tiến trình đang giữ nó: trên PowerShell gõ `Get-NetTCPConnection -LocalPort 3000`, lấy `OwningProcess`, rồi `Stop-Process -Id <số đó>`.

**`npm run typecheck` báo lỗi trong `node_modules`.** Thiếu `skipLibCheck: true` trong `tsconfig.json`. Cờ này bỏ qua việc kiểm type bên trong file `.d.ts` của thư viện — bạn không sửa được chúng, nên kiểm chúng chỉ tốn thời gian.

**Đọc thêm ở đâu.** `nextjs.org/docs/app/api-reference/config/next-config-js` liệt kê đầy đủ mọi khoá của `next.config.ts`. `typescriptlang.org/tsconfig` giải thích từng cờ của `tsconfig.json` kèm ví dụ bật và tắt. Với ESLint flat config, `eslint.org/docs/latest/use/configure/configuration-files` là nguồn duy nhất đáng tin — mọi bài viết nói về `.eslintrc.json` đều thuộc về ESLint 8, một định dạng khác hẳn.

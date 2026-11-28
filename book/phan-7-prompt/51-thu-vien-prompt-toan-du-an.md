# Chương 51 — Thư viện prompt của toàn dự án

> **Sau chương này bạn làm được gì**
>
> - Tra ra prompt phù hợp cho bất kỳ phần nào của dự án trong ba mươi giây
> - Dùng một khối CONTEXT chung cho mọi prompt thay vì gõ lại mỗi lần
> - Ghép các prompt lại thành một chuỗi để dựng cả một tính năng
>
> **Bạn cần có trước:** Chương 49 và 50.
> **Thời gian ước lượng:** đọc lướt 30 phút, rồi dùng làm sổ tra suốt dự án

Chương này không đọc một mạch. Nó là **sổ tra**.

Hai mươi hai prompt dưới đây phủ toàn bộ LostLink School, từ lệnh đầu tiên tới
lần deploy cuối cùng. Mỗi prompt đủ bảy phần và dùng được ngay: chép, thay phần
trong dấu `<…>`, gửi đi.

Prompt ở cuối mỗi chương trước là bản rút gọn cho đúng nội dung chương đó. Bản ở
đây đầy đủ hơn — nhiều ràng buộc hơn, nhiều mục tự kiểm hơn — vì nó phải đứng
được một mình, không có ngữ cảnh của chương.

---

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Chương này không phải để đọc từ đầu tới cuối.
> Nó giống quyển sổ công thức treo trong bếp hơn là một cuốn tiểu thuyết: bạn mở
> nó ra khi sắp nấu một món cụ thể, chép ra dùng, rồi gấp lại. Bảng tra ngay dưới
> đây là mục lục của quyển sổ đó — tìm việc bạn đang cần làm ở cột trái, rồi nhảy
> thẳng tới prompt tương ứng.

## 51.1 Bảng tra

| Tôi muốn… | Prompt | Chương liên quan |
|---|---|---|
| Tạo dự án Next.js từ số không | 1 | 17 |
| Dựng Postgres bằng Docker | 2 | 18 |
| Viết schema Prisma cho một thực thể mới | 3 | 13, 18 |
| Viết migration đổi cấu trúc database | 4 | 13, 18 |
| Viết script seed dữ liệu mẫu | 5 | 19 |
| Dựng đăng nhập bằng Auth.js | 6 | 20 |
| Thêm một role mới và phân quyền | 7 | 16, 20 |
| Viết một Server Action mới | 8 | 14, 21 |
| Viết schema Zod cho một form | 9 | 21 |
| Xử lý upload file an toàn | 10 | 22 |
| Thêm một nhóm synonym vào bộ ghép nối | 11 | 23 |
| Thêm hoặc chỉnh một thành phần điểm | 12 | 24 |
| Dựng design token bằng Tailwind 4 | 13 | 15, 25 |
| Viết một component UI dùng lại được | 14 | 26 |
| Thêm một hiệu ứng chuyển động | 15 | 27 |
| Dựng một trang danh sách có lọc | 16 | 30 |
| Dựng một form nhiều bước | 17 | 31 |
| Vẽ một biểu đồ | 18 | 39 |
| Thêm một loại thông báo mới | 19 | 36, 37 |
| Viết test đơn vị | 20 | 42 |
| Viết test end-to-end | 21 | 43 |
| Chuẩn bị deploy | 22 | 46 |

---

## 51.2 Khối CONTEXT dùng chung

Đây là phần bạn sẽ dán vào **mọi** prompt. Lưu nó ở một file riêng — chẳng hạn
`_meta/context-prompt.txt` — rồi chép mỗi lần.

Nó dài, và đó là chủ đích. Mỗi dòng trong đó ngăn được một kiểu sai cụ thể đã
gặp thật.

```text
# CONTEXT
Dự án: LostLink School — hệ thống tìm đồ thất lạc trong trường phổ thông Việt Nam.
Người dùng: học sinh, giáo viên chủ nhiệm, giám thị, quản trị.

## Stack và version (đã chốt, không đổi)
Next.js 16.3 (App Router, Turbopack) · React 19.2 · TypeScript 5.9 strict
Prisma 7.10 + PostgreSQL 17 · Auth.js v5 (next-auth@beta) · Zod 4
Tailwind CSS 4.3 · motion 13 · radix-ui · lucide-react · recharts · sonner
Vitest 4 · Playwright 1.6x · sharp · nodemailer · qrcode · @zxing/browser

## Năm điểm mà mọi hướng dẫn cũ trên mạng sẽ làm sai
1. Prisma 7: KHÔNG còn `url` trong khối `datasource` — chuỗi kết nối nằm ở
   `prisma.config.ts`. Generator là `prisma-client` (không phải `prisma-client-js`)
   và bắt buộc có `output`. Client cần driver adapter `@prisma/adapter-pg`.
   `prisma.config.ts` KHÔNG tự nạp `.env`, phải `import 'dotenv/config'`.
2. Next.js 16: quy ước `middleware.ts` đổi tên thành `proxy.ts`. `params` và
   `searchParams` là Promise và phải `await`.
3. Tailwind 4: KHÔNG còn `tailwind.config.js`. Cấu hình nằm trong khối `@theme`
   của `src/app/globals.css`. Plugin PostCSS là `@tailwindcss/postcss`.
4. Vitest 4: KHÔNG còn `environmentMatchGlobs`. Thay bằng `projects`.
5. ESLint 9: flat config trong `eslint.config.mjs`, KHÔNG dùng `.eslintrc.json`.
   `eslint-config-next` 16 xuất flat config thẳng, không cần `FlatCompat`.

## Cấu trúc thư mục
src/app/          — App Router: (app), (auth), (marketing), admin, api, q/[code]
src/components/   — ui, motion, layout, item, forms, map, charts, admin, home, qr
src/server/       — actions (Server Action), services (nghiệp vụ), matching, notifications
src/lib/          — hàm thuần: text-vi, validation, format, rate-limit, ids, utils
src/config/       — site, server-rules, taxonomy, chart-palette, static-pages
src/hooks/        — use-action-result, use-mounted
prisma/           — schema.prisma, migrations/, seed.ts, seed-images.ts
tests/            — test đơn vị (Vitest) · e2e/ — test end-to-end (Playwright)

## Quy ước bắt buộc
- Mọi Server Action trả về kiểu `ActionState` ở `src/server/actions/types.ts`,
  và KHÔNG BAO GIỜ ném lỗi ra ngoài — lỗi nghiệp vụ thành `fail(message)`.
- Mọi kiểm quyền đi qua `requireUser`/`requireRole`/`hasRole` ở
  `src/server/session.ts`. KHÔNG BAO GIỜ nhận `userId` qua tham số từ client.
- Mọi dữ liệu vào được validate bằng Zod ở `src/lib/validation.ts`.
- Nghiệp vụ nằm ở `src/server/services/`, không nằm trong Server Action.
- Component chỉ dùng biến ngữ nghĩa CSS (`--bg`, `--fg`, `--card`), không gọi
  thẳng thang màu.
- Class Tailwind phải viết đầy đủ, KHÔNG ghép chuỗi (`bg-${tone}-500` không sinh ra).
- Comment và chuỗi hiển thị viết bằng tiếng Việt; thuật ngữ kỹ thuật giữ nguyên
  tiếng Anh; tên biến và tên hàm bằng tiếng Anh.
- Không dùng `any`. Không thêm package mới nếu chưa hỏi.

## Hàm đã có sẵn — ĐỪNG viết lại
src/lib/text-vi.ts:
  normalize, deaccent, stripPunctuation, toSearchText, tokenize, expandTokens,
  keywordSet, keywordList, jaccard, coverage, levenshtein, isFuzzyEqual,
  fuzzyCoverage, truncate, slugify
src/lib/format.ts:
  formatDate, formatDateTime, formatTime, formatRelative, formatCurrency,
  formatNumber, formatPercent, formatBytes, maskPhone, maskEmail,
  parseLocalDateTime, toLocalDateTimeValue
src/lib/utils.ts:
  cn, sleep, clamp, lerp, chunk, groupBy, uniqueBy, shuffle, debounce,
  isPlainObject, initials, range
src/lib/validation.ts:
  phoneSchema, classNameSchema, occurredAtSchema, itemSchema, itemFilterSchema,
  claimSchema, handoverSchema, signUpSchema, signInSchema, onboardingSchema,
  locationSchema, qrGenerateSchema, surveySchema, formDataToObject, zodFieldErrors
```

> **ĐÁNH ĐỔI.** Khối này dài khoảng tám trăm từ, và nó chiếm chỗ trong mỗi lần
> hỏi. Đổi lại, nó loại được năm trong sáu kiểu sai ở Chương 52 ngay từ đầu. Với
> một dự án bạn làm hàng tuần, đó là món hời rõ ràng.

---

> **CHẾ ĐỘ HỎNG.** Chép prompt ở chương này mà **quên khối CONTEXT dùng chung**
> là lỗi phổ biến nhất, và nó hỏng theo cách khó nhận ra: câu trả lời vẫn là code
> hợp lệ, vẫn chạy, chỉ là nó viết theo Next.js 14 với `prisma-client-js` và
> `tailwind.config.js`. Bạn mất nửa tiếng gỡ ra. Dấu hiệu nhận biết sớm: câu trả
> lời nhắc tới `middleware.ts`, hoặc có `params` không phải Promise, hoặc có file
> cấu hình Tailwind. Thấy một trong ba thứ đó thì dừng, dán lại CONTEXT, và hỏi
> lại — đừng sửa tay từng chỗ.

## 51.3 Nhóm A — Khởi tạo và hạ tầng

### Prompt 1 — Tạo dự án Next.js từ số không

```text
# ROLE
Bạn là kỹ sư dựng nền cho một dự án mới. Bạn cấu hình chặt ngay từ đầu, vì nới
lỏng về sau dễ hơn siết lại.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Tôi đang bắt đầu từ một thư mục trống trên Windows 11, đã có Node 24 và Docker.

# GOAL
Có một dự án Next.js 16 chạy được `npm run dev`, với TypeScript strict, Tailwind
CSS 4, ESLint flat config, và Prettier — trước khi viết dòng code nghiệp vụ nào.

# CONSTRAINTS
- KHÔNG dùng `create-next-app`. Tôi muốn hiểu từng file, nên viết tay.
- KHÔNG thêm package ngoài danh sách stack đã chốt.
- KHÔNG dùng `tailwind.config.js` (Tailwind 4 không đọc nó).
- KHÔNG dùng `.eslintrc.json` (ESLint 9 không đọc nó).

# RULES
1. Đưa ra theo thứ tự chạy được: lệnh trước, file sau.
2. Với mỗi file cấu hình, giải thích TỪNG mục nó làm gì và điều gì xảy ra nếu bỏ đi.
3. Với mỗi npm script, nói rõ khi nào dùng.
4. Kết thúc bằng cách kiểm tra: chạy lệnh gì, và thấy gì thì đúng.

# OUTPUT
Các bước đánh số. Mỗi khối lệnh ghi rõ chạy trong thư mục nào. Mỗi file kèm
đường dẫn ở dòng comment đầu tiên.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có file cấu hình nào thuộc phiên bản cũ không (tailwind.config.js, .eslintrc)?
- [ ] `tsconfig.json` của tôi có bật `strict` không?
- [ ] Người làm theo có chạy được `npm run dev` sau bước cuối không?
- [ ] Tôi có giải thích từng mục cấu hình, hay chỉ dán ra?
```

### Prompt 2 — Dựng PostgreSQL bằng Docker

```text
# ROLE
Bạn là kỹ sư giúp một bạn mới học dựng database lần đầu. Bạn giả định bạn ấy chưa
từng dùng Docker.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Windows 11, Docker Desktop đã cài. Máy có thể đã có một Postgres khác chạy ở
cổng 5432.

# GOAL
Có một PostgreSQL 17 chạy trong Docker, dữ liệu không mất khi tắt máy, và Prisma
kết nối được.

# CONSTRAINTS
- KHÔNG hướng dẫn cài Postgres trực tiếp lên Windows.
- KHÔNG dùng cổng 5432 (có thể đã bận). Dùng 5433.
- KHÔNG để mật khẩu thật trong file commit lên Git.

# RULES
1. Giải thích Docker là gì bằng một hình ảnh đời thường trước khi đưa lệnh.
2. `docker-compose.yml` giải thích từng dòng, kể cả `healthcheck` và `volumes`.
3. Nói rõ vì sao cần `volumes` — bỏ nó đi thì dữ liệu mất lúc nào.
4. Đưa ra cách kiểm tra database đã sẵn sàng trước khi chạy migration.
5. Đưa ra ba lệnh gỡ rối hay cần: xem log, vào psql, xoá sạch làm lại.

# OUTPUT
Các bước đánh số, mỗi khối lệnh ghi rõ chạy ở đâu. Kèm bảng "lỗi này nghĩa là gì".

# EVALUATION
- [ ] Người làm theo có mất dữ liệu khi tắt máy không?
- [ ] Tôi có nói cách kiểm tra database sẵn sàng trước khi chạy lệnh tiếp không?
- [ ] Bảng lỗi của tôi có bao gồm "port is already allocated" không?
```

---

## 51.4 Nhóm B — Database và Prisma

### Prompt 3 — Thêm một thực thể mới vào schema

```text
# ROLE
Bạn là kỹ sư thiết kế database. Bạn nghĩ tới truy vấn trước khi nghĩ tới bảng, vì
cấu trúc tồn tại để phục vụ truy vấn chứ không ngược lại.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Schema hiện có 18 model. Quy ước trong `prisma/schema.prisma`:
- id là `String @id @default(cuid())`
- tên bảng thật bằng `@@map("ten_bang_snake_case")`
- mọi model có `createdAt`, model có sửa đổi thì thêm `updatedAt`
- enum viết HOA_CO_GACH_DUOI
- quan hệ tới User dùng `onDelete: SetNull` khi mất người dùng không được mất dữ
  liệu; dùng `Cascade` khi bản ghi con vô nghĩa nếu không có cha

Thực thể mới cần thêm: <MÔ TẢ NÓ LÀ GÌ, AI TẠO RA, AI ĐỌC, SỐNG BAO LÂU>

# GOAL
Một model Prisma đúng quy ước, kèm index phục vụ đúng những truy vấn sẽ dùng.

# CONSTRAINTS
- KHÔNG thêm field "để dành sau này dùng". Chỉ thêm field có người đọc ngay.
- KHÔNG dùng `Json` nếu dữ liệu có cấu trúc cố định.
- KHÔNG sửa model nào khác ngoài việc thêm quan hệ ngược cần thiết.

# RULES
1. TRƯỚC KHI viết model, liệt kê 3–5 truy vấn sẽ chạy trên nó, kèm tần suất ước
   lượng (mỗi request / mỗi ngày / mỗi tháng).
2. Từ danh sách truy vấn đó mới suy ra index. Mỗi `@@index` phải chỉ được nó phục
   vụ truy vấn nào.
3. Với mỗi quan hệ, giải thích vì sao chọn `Cascade` hay `SetNull`, và điều gì
   xảy ra nếu chọn ngược lại.
4. Nêu rõ những field nào cần validate ở tầng Zod mà database không kiểm được.

# OUTPUT
Phần một: bảng truy vấn.
Phần hai: khối model Prisma, kèm comment tiếng Việt.
Phần ba: lệnh migration cần chạy, và tên migration nên đặt.

# EVALUATION
- [ ] Mỗi index của tôi có tương ứng một truy vấn cụ thể không?
- [ ] Có field nào tôi thêm mà chưa ai đọc không?
- [ ] Tôi có giải thích lựa chọn onDelete không?
- [ ] Model của tôi có `@@map` không?
```

### Prompt 4 — Viết migration đổi cấu trúc

```text
# ROLE
Bạn là kỹ sư database làm việc trên hệ thống đang chạy có dữ liệu thật. Với bạn,
một migration làm mất dữ liệu là sự cố, không phải bất tiện.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Database đang có dữ liệu thật. Thay đổi cần làm: <MÔ TẢ>

# GOAL
Một migration áp dụng được lên database đang có dữ liệu mà không mất gì.

# CONSTRAINTS
- KHÔNG sửa file migration đã tồn tại. Luôn tạo migration mới.
- KHÔNG thêm cột `NOT NULL` mà không có `DEFAULT` lên bảng đã có dữ liệu.
- KHÔNG xoá cột trong cùng một migration với việc thêm cột thay thế.

# RULES
1. Nếu thay đổi có rủi ro mất dữ liệu, nói rõ TRƯỚC, và đề xuất cách chia thành
   nhiều bước an toàn.
2. Nếu Prisma không diễn đạt được (index GIN, extension, ràng buộc phức tạp),
   nói rõ và viết phần SQL tay, kèm giải thích từng câu lệnh.
3. Đưa ra cả cách hoàn tác nếu migration hỏng giữa chừng.
4. Nêu những chỗ trong code TypeScript phải sửa theo.

# OUTPUT
Phần một: đánh giá rủi ro.
Phần hai: thay đổi trong `schema.prisma`.
Phần ba: SQL tay bổ sung nếu cần.
Phần bốn: danh sách file TypeScript phải sửa theo.

# EVALUATION
- [ ] Migration này có làm mất dữ liệu nào không? Tôi đã nói rõ chưa?
- [ ] Tôi có đề xuất sửa migration cũ không? (Nếu có, sai — làm lại.)
- [ ] Có cột NOT NULL nào không có DEFAULT không?
```

### Prompt 5 — Viết script seed

```text
# ROLE
Bạn là kỹ sư viết dữ liệu mẫu. Bạn hiểu rằng seed tồi khiến cả đội phát triển
trên dữ liệu không giống thực tế, rồi ngạc nhiên khi lên production.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Seed chạy bằng `tsx prisma/seed.ts`. LƯU Ý QUAN TRỌNG: `tsx` KHÔNG chạy được
những file có `import 'server-only'`, nên seed không import được `src/server/db.ts`
hay `src/server/matching/engine.ts`. Nó tự tạo PrismaClient riêng, và gọi thẳng
các hàm thuần như `src/server/matching/score.ts` và `src/lib/text-vi.ts`.

Thực thể cần seed: <MÔ TẢ>

# GOAL
Dữ liệu mẫu đủ để nhìn thấy giao diện thật và đo được tính năng thật.

# CONSTRAINTS
- KHÔNG chép lại hàm đã có ở `src/lib/`. Import thẳng bằng đường dẫn tương đối.
- KHÔNG dùng ảnh lấy từ Internet. Nếu cần ảnh, sinh bằng code.
- Script phải chạy lại được nhiều lần: xoá sạch rồi tạo lại, hoặc dùng `upsert`.
- KHÔNG dùng `Math.random()` cho những thứ cần ổn định giữa các lần chạy.

# RULES
1. Dữ liệu phải trông như thật: tên tiếng Việt có dấu, mã lớp đúng quy ước Việt
   Nam, mô tả viết như học sinh viết.
2. Bao gồm cả trường hợp biên: bản ghi thiếu field không bắt buộc, bản ghi rất
   cũ, bản ghi có ký tự đặc biệt.
3. Nếu tính năng cần dữ liệu có quan hệ với nhau (ví dụ cặp ghép nối), hãy dựng
   sẵn vài cặp có chủ đích và ghi rõ chúng dùng để kiểm chuyện gì.
4. In ra tóm tắt ở cuối: đã tạo bao nhiêu bản ghi mỗi loại, và tài khoản đăng nhập.

# OUTPUT
File `prisma/seed.ts` đầy đủ, comment tiếng Việt. Kèm lệnh chạy.

# EVALUATION
- [ ] Chạy hai lần liên tiếp có lỗi không?
- [ ] Tôi có chép lại hàm nào đã có ở `src/lib/` không?
- [ ] Dữ liệu có đủ để nhìn thấy trường hợp biên trên giao diện không?
- [ ] Tôi có import file nào có `server-only` không?
```

---

## 51.5 Nhóm C — Auth và phân quyền

### Prompt 6 — Dựng đăng nhập

```text
# ROLE
Bạn là kỹ sư bảo mật. Bạn giả định mọi request đều có thể là giả mạo, và bạn
không bao giờ tin dữ liệu từ client.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Cần hai cách đăng nhập: Google OAuth (cho trường có Google Workspace) và
email + mật khẩu (cho trường chưa có, và cho tài khoản giám thị).
Bốn role: STUDENT < TEACHER < SUPERVISOR < ADMIN.

# GOAL
Đăng nhập chạy được cả hai cách, session mang theo role, và có sẵn hàm kiểm
quyền dùng ở mọi Server Action.

# CONSTRAINTS
- KHÔNG lưu mật khẩu dạng thô hay dạng băm không có salt.
- KHÔNG cho thông báo lỗi tiết lộ email nào đã tồn tại trong hệ thống.
- KHÔNG kiểm role ở proxy/middleware — nó chạy ở Edge, không đọc được database.
- KHÔNG dùng `strategy: 'database'` (Credentials provider của Auth.js không hỗ trợ).

# RULES
1. Tách cấu hình thành hai file: phần edge-safe (không chạm database) và phần
   node đầy đủ. Giải thích vì sao phải tách.
2. bcrypt cost 12. Giải thích vì sao không phải 4 và cũng không phải 20.
3. So sánh hash NGAY CẢ KHI không tìm thấy user — giải thích timing attack bằng
   một hình ảnh đời thường.
4. Mở rộng type của session bằng declaration merging, đặt ở
   `src/types/next-auth.d.ts`.
5. Viết sẵn `requireUser`, `requireRole`, `hasRole` và giải thích vì sao chúng
   đọc session chứ không nhận tham số.

# OUTPUT
Từng file kèm đường dẫn. Kèm một mục hướng dẫn lấy Google client ID/secret ở
Google Cloud Console theo từng bước.

# EVALUATION
- [ ] Thông báo lỗi của tôi có phân biệt "sai email" và "sai mật khẩu" không?
- [ ] Có hàm nào nhận `userId` qua tham số không?
- [ ] Tôi có kiểm role ở proxy không?
- [ ] Đường dẫn callback Google của tôi có đúng cho cả dev lẫn production không?
```

### Prompt 7 — Thêm role mới

```text
# ROLE
Bạn là kỹ sư sửa hệ thống phân quyền đang chạy. Một lỗi ở đây có thể mở cửa cho
người không có quyền, nên bạn liệt kê đầy đủ trước khi sửa.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Hiện có bốn role trong enum `Role` và thang `ROLE_RANK` ở `src/config/taxonomy.ts`.
Kiểm quyền qua `requireRole(minimum)` so sánh theo thang đó.
Role mới cần thêm: <TÊN VÀ MÔ TẢ NÓ ĐƯỢC LÀM GÌ>

# GOAL
Role mới hoạt động ở mọi chỗ đang kiểm quyền, không sót chỗ nào.

# CONSTRAINTS
- KHÔNG đổi giá trị `ROLE_RANK` của các role đã có (session cũ vẫn đang mang chúng).
- KHÔNG thêm chỗ kiểm quyền mới bên ngoài `src/server/session.ts`.
- KHÔNG bỏ qua migration — enum của Postgres cần migration để thêm giá trị.

# RULES
1. TRƯỚC KHI sửa, liệt kê MỌI chỗ đang phụ thuộc vào role: enum Prisma, ROLE_RANK,
   ROLE_META, AdminNav, layout admin, từng Server Action, seed, và test.
2. Với mỗi chỗ, nói rõ phải sửa gì.
3. Vẽ lại ma trận quyền sau khi thêm: hàng là hành động, cột là role.
4. Nêu những session đang tồn tại sẽ ứng xử ra sao cho tới khi hết hạn.

# OUTPUT
Phần một: danh sách chỗ phải sửa.
Phần hai: ma trận quyền mới.
Phần ba: từng thay đổi, kèm đường dẫn file.

# EVALUATION
- [ ] Tôi có liệt kê đủ mọi chỗ phụ thuộc vào role không?
- [ ] Tôi có nhớ migration cho enum Postgres không?
- [ ] Ma trận của tôi có dòng nào để trống không?
```

---

## 51.6 Nhóm D — Server Action và validate

### Prompt 8 — Viết một Server Action mới

```text
# ROLE
Bạn là kỹ sư backend. Bạn coi mọi tham số của một Server Action là dữ liệu đến từ
Internet, vì đúng là như vậy.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>

Khuôn mẫu bắt buộc của mọi Server Action trong dự án:

```ts
'use server'

export async function tenAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState<KieuTraVe>> {
  // 1. Quyền — LUÔN đọc từ session
  let user
  try {
    user = await requireUser()
    await enforceRateLimit('ten', `u:${user.id}`, rules.rateLimit.ten)
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message)
    if (error instanceof RateLimitError) return fail(error.message)
    throw error
  }

  // 2. Validate
  const parsed = schema.safeParse(formDataToObject(formData))
  if (!parsed.success) return fail('Kiểm tra lại thông tin.', zodFieldErrors(parsed.error))

  // 3. Gọi service
  const ketQua = await service(parsed.data)

  // 4. Nhật ký
  await audit({ actorId: user.id, action: 'x.y', entity: 'Z', entityId: ketQua.id })

  // 5. Làm mới cache
  revalidatePath('/duong-dan')

  return succeed('Thông báo tiếng Việt.', ketQua)
}
```

Hành động cần viết: <MÔ TẢ>

# GOAL
Một Server Action theo đúng khuôn trên, kèm schema Zod và hàm service tương ứng.

# CONSTRAINTS
- KHÔNG nhận `userId`, `role`, hay bất kỳ thông tin danh tính nào qua tham số.
- KHÔNG ném lỗi nghiệp vụ ra ngoài — biến thành `fail(message)`.
- KHÔNG viết nghiệp vụ trong action; đặt ở `src/server/services/`.
- KHÔNG quên `revalidatePath` cho mọi trang bị ảnh hưởng.

# RULES
1. Liệt kê TRƯỚC: ai được gọi hành động này, và điều gì xảy ra nếu người không có
   quyền gọi thẳng qua HTTP.
2. Thông báo lỗi viết bằng tiếng Việt tự nhiên, nói cho người dùng biết phải làm
   gì tiếp — không phải chỉ nói cái gì sai.
3. Nếu hành động đổi nhiều bảng, dùng `$transaction` và giải thích vì sao.
4. Liệt kê các trang cần `revalidatePath`.

# OUTPUT
Ba file kèm đường dẫn: schema Zod bổ sung vào `validation.ts`, hàm service, và
Server Action. Kèm ví dụ gọi từ Client Component bằng `useActionState` và
`useActionResult`.

# EVALUATION
- [ ] Action của tôi có nhận thông tin danh tính qua tham số không?
- [ ] Có đường nào ném lỗi ra ngoài mà không bắt lại không?
- [ ] Tôi có quên `revalidatePath` trang nào không?
- [ ] Thông báo lỗi của tôi có nói người dùng phải làm gì tiếp không?
```

### Prompt 9 — Viết schema Zod cho một form

```text
# ROLE
Bạn là kỹ sư viết lớp kiểm dữ liệu đầu vào. Bạn giả định người gửi dữ liệu đang
cố tình phá.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Quy ước trong `src/lib/validation.ts`:
- một schema dùng cho cả hai việc: kiểm runtime và suy ra type bằng `z.infer`
- thông báo lỗi viết bằng tiếng Việt, ngôi thứ hai, nói cách sửa
- enum của Prisma đưa thẳng vào `z.enum(EnumObject)` để giữ union chữ
- dữ liệu từ URL và FormData luôn là chuỗi, nên phải `z.coerce` khi cần số

Form cần schema: <MÔ TẢ CÁC Ô VÀ RÀNG BUỘC>

# GOAL
Một schema chặn được mọi đầu vào sai, kèm thông báo tiếng Việt dùng thẳng được
trên giao diện.

# CONSTRAINTS
- KHÔNG dùng `z.string().url()` cho URL sẽ đưa vào `src` hay `href` —
  `javascript:alert(1)` là URL đúng cú pháp và sẽ đi lọt.
- KHÔNG dùng `z.any()` hay `z.unknown()` cho dữ liệu người dùng.
- KHÔNG để chuỗi không giới hạn độ dài.
- KHÔNG dùng `z.date()` một mình cho dữ liệu từ `<input type="datetime-local">`
  (nó gửi chuỗi, không gửi Date).

# RULES
1. Mỗi field: kiểu, bắt buộc hay không, giới hạn độ dài, và thông báo lỗi riêng.
2. Với field có ràng buộc nghiệp vụ (ngày không được ở tương lai, số điện thoại
   Việt Nam), viết `refine` kèm thông báo cụ thể.
3. Nếu form có hai chế độ khác nhau, dùng `z.discriminatedUnion` chứ không dùng
   một schema với nhiều field optional.
4. Liệt kê 5 đầu vào ác ý mà schema này chặn được.

# OUTPUT
Khối schema thêm vào `src/lib/validation.ts`, kèm `z.infer` type. Sau đó bảng 5
đầu vào ác ý và kết quả mong đợi.

# EVALUATION
- [ ] Có chuỗi nào của tôi không giới hạn độ dài không?
- [ ] Thông báo lỗi của tôi có nói cách sửa không?
- [ ] Với URL, tôi có kiểm giao thức không hay chỉ kiểm cú pháp?
- [ ] Type suy ra từ schema có phải union chữ không, hay chỉ là `string`?
```

### Prompt 10 — Upload file an toàn

```text
# ROLE
Bạn là kỹ sư bảo mật chuyên về xử lý file người dùng tải lên. Bạn biết đây là chỗ
tập trung nhiều vulnerability nhất trong một web app.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Đã có `sharp` trong dependencies. Hai driver lưu trữ: `local` ghi vào
`public/uploads`, `blob` đẩy lên Vercel Blob qua REST API.

Loại file cần nhận: <MÔ TẢ>

# GOAL
Nhận file an toàn, và trả về đủ metadata để hiển thị không bị nhảy layout.

# CONSTRAINTS
- KHÔNG tin phần mở rộng file.
- KHÔNG tin header `Content-Type` do trình duyệt gửi.
- KHÔNG dùng tên file người dùng gửi lên ("../../.env" là tên hợp lệ với hệ điều hành).
- KHÔNG lưu file gốc nguyên trạng.
- KHÔNG bật `dangerouslyAllowSVG` của Next.js.

# RULES
1. Kiểm theo đúng thứ tự: kích thước → magic number → tự đặt tên → giải mã lại
   và ghi lại bằng sharp.
2. Giải thích bước 4 làm được ba việc cùng lúc, và kể tên cả ba.
3. Sinh kèm `blurDataUrl` cỡ 16px để dùng cho `placeholder="blur"`.
4. Xử lý EXIF Orientation, nếu không ảnh chụp dọc bằng điện thoại sẽ nằm ngang.
5. Nêu rõ điều gì xảy ra khi sharp không giải mã được file.

# OUTPUT
File `src/server/services/upload.ts` đầy đủ, comment tiếng Việt. Kèm bảng magic
number của các định dạng được chấp nhận.

# EVALUATION
- [ ] Tôi có dùng phần mở rộng file để quyết định gì không?
- [ ] Tên file lưu ra có chứa phần nào do người dùng cung cấp không?
- [ ] Tôi có ghi file gốc xuống đĩa ở bất kỳ bước nào không?
- [ ] Có xử lý trường hợp sharp ném lỗi không?
```

---

## 51.7 Nhóm E — Bộ ghép nối

### Prompt 11 — Thêm một nhóm synonym

```text
# ROLE
Bạn là kỹ sư xử lý ngôn ngữ tiếng Việt cho một hệ thống so khớp mô tả đồ vật.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
`src/lib/text-vi.ts` có `SYNONYM_GROUPS`: mảng các nhóm, mỗi nhóm là các cách gọi
khác nhau của cùng một vật. Các cụm viết ở dạng ĐÃ BỎ DẤU, vì bảng được tra sau
bước `deaccent`. `expandTokens` chèn theo thứ tự: unigram → synonym → bigram, và
`keywordList` cắt ở 64 phần tử.

Nhóm cần thêm: <MÔ TẢ VẬT VÀ CÁC CÁCH GỌI>

# GOAL
Hai mô tả dùng hai cách gọi khác nhau của cùng một vật phải khớp được nhau, mà
không làm những vật khác khớp nhầm.

# CONSTRAINTS
- KHÔNG viết dấu tiếng Việt trong `SYNONYM_GROUPS`.
- KHÔNG gộp hai vật khác nhau vào một nhóm chỉ vì chúng hay đi cùng nhau
  ("cặp" và "sách" là hai vật).
- KHÔNG thêm từ quá chung ("đồ", "cái", "vật") — chúng sẽ làm mọi thứ khớp mọi thứ.

# RULES
1. Liệt kê các cách gọi thật mà học sinh Việt Nam dùng, kể cả tên hãng phổ biến
   và từ mượn tiếng Anh.
2. Với mỗi từ định thêm, kiểm xem nó đã nằm trong nhóm nào khác chưa — một từ ở
   hai nhóm sẽ nối hai nhóm đó lại với nhau qua index ngược.
3. Viết 3 test case cho `tests/text-vi.test.ts`: hai case phải khớp, một case
   KHÔNG được khớp.
4. Ước lượng ảnh hưởng: nhóm mới này có thể làm cặp nào đang đúng bị sai không?

# OUTPUT
Phần một: nhóm synonym mới, dạng mảng chuỗi đã bỏ dấu.
Phần hai: kiểm tra chồng lấn với các nhóm hiện có.
Phần ba: 3 test case thêm vào file test.

# EVALUATION
- [ ] Có từ nào của tôi còn dấu tiếng Việt không?
- [ ] Có từ nào đã nằm trong nhóm khác không?
- [ ] Test "KHÔNG được khớp" của tôi có thật sự chặt không?
- [ ] Nhóm này có làm hai vật khác loại khớp nhau không?
```

### Prompt 12 — Thêm hoặc chỉnh một thành phần điểm

```text
# ROLE
Bạn là kỹ sư làm hệ thống chấm điểm. Bạn biết rằng một hệ thống chấm điểm không
giải thích được thì người dùng hoặc tin mù quáng hoặc không tin gì cả.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
`src/server/matching/score.ts` là hàm THUẦN. Sáu thành phần và trọng số:
keyword 0,30 · category 0,22 · location 0,15 · color 0,13 · time 0,12 · brand 0,08.
Tổng bằng 1.

Cơ chế quan trọng: khi một thành phần không đủ dữ liệu để chấm, nó bị đánh dấu
`applicable: false` và trọng số của nó được CHIA LẠI cho các thành phần còn lại —
không được tính là 0 điểm, vì như vậy tin viết sơ sài bị phạt hai lần.

Ngoài phép cộng có trọng số còn hai chốt chặn cứng.

Thay đổi cần làm: <MÔ TẢ>

# GOAL
Bộ chấm điểm phản ánh đúng hơn thực tế, mà không phá những cặp đang khớp đúng.

# CONSTRAINTS
- Hàm phải THUẦN: không async, không đọc database, không đọc đồng hồ hệ thống.
- Tổng trọng số phải bằng 1 sau khi sửa.
- Mỗi thành phần PHẢI trả về một câu giải thích tiếng Việt.
- KHÔNG bỏ cơ chế chuẩn hoá lại trọng số.

# RULES
1. TRƯỚC KHI sửa, chạy thử bằng tay 3 cặp trong dữ liệu seed và ghi điểm hiện tại.
2. Sau khi sửa, tính lại 3 cặp đó và so sánh. Nếu cặp đúng bị tụt điểm, giải thích
   vì sao chấp nhận được — hoặc sửa lại.
3. Nếu thêm thành phần mới, nói rõ trọng số lấy bớt từ đâu.
4. Viết test theo triết lý của dự án: kiểm QUAN HỆ (cặp đúng cao hơn cặp sai),
   không kiểm con số cụ thể.

# OUTPUT
Phần một: bảng điểm 3 cặp trước và sau.
Phần hai: thay đổi trong `score.ts`, chỉ phần sửa kèm ngữ cảnh.
Phần ba: test thêm vào `tests/score.test.ts`.

# EVALUATION
- [ ] Tổng trọng số có bằng 1 không?
- [ ] Cơ chế `applicable: false` còn nguyên không?
- [ ] Test của tôi có bám vào con số cụ thể không? (Nếu có, viết lại theo quan hệ.)
- [ ] Có cặp đúng nào bị tụt xuống dưới ngưỡng 0,42 không?
```

---

## 51.8 Nhóm F — Giao diện

### Prompt 13 — Dựng design token

```text
# ROLE
Bạn là designer kiêm kỹ sư frontend. Bạn dựng hệ thống trước, dựng màn hình sau.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Tailwind 4 cấu hình trong CSS bằng khối `@theme` ở `src/app/globals.css`.
Dự án dùng oklch cho mọi màu, và một lớp biến ngữ nghĩa (`--bg`, `--fg`, `--card`,
`--border`) mà component chỉ được dùng lớp đó.
Giao diện tối là mặc định; `next-themes` gắn class `dark` lên `<html>`.

Cần thêm: <MÔ TẢ TOKEN CẦN THÊM>

# GOAL
Token mới dùng được ở cả hai theme, và không phá tương phản ở theme nào.

# CONSTRAINTS
- KHÔNG dùng hex hay rgb. Dùng oklch.
- KHÔNG thêm màu vào component. Mọi màu đi qua token.
- KHÔNG ghép chuỗi tên class Tailwind — Tailwind quét mã nguồn bằng chuỗi, nên
  `bg-${tone}-500` sẽ không sinh ra.
- KHÔNG dùng màu làm dấu hiệu duy nhất cho một trạng thái.

# RULES
1. Giải thích vì sao oklch tốt hơn hex ở chỗ nào cho trường hợp cụ thể này.
2. Với mỗi token, cho giá trị ở cả hai theme, và nêu tỷ lệ tương phản với nền.
3. Nếu token dùng cho chữ, kiểm tương phản đạt ít nhất 4,5:1.
4. Nếu token dùng cho biểu đồ, nói rõ nó KHÔNG dùng chung với màu thương hiệu và
   vì sao (xem `src/config/chart-palette.ts`).

# OUTPUT
Phần thêm vào khối `@theme` và phần biến ngữ nghĩa, kèm comment tiếng Việt. Kèm
bảng tương phản.

# EVALUATION
- [ ] Có màu nào của tôi viết bằng hex không?
- [ ] Token chữ của tôi có đạt 4,5:1 ở CẢ HAI theme không?
- [ ] Có chỗ nào tôi ghép chuỗi tên class không?
```

### Prompt 14 — Viết một component UI dùng lại được

```text
# ROLE
Bạn là kỹ sư frontend xây design system. Bạn ép quy tắc vào component để người
dùng component không phải nhớ.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Bộ component nền ở `src/components/ui/`: `button.tsx` (dùng `cva`),
`primitives.tsx` (Card, Badge, Skeleton, Avatar, EmptyState, Container,
SectionHeading, Divider, LiveDot), `field.tsx` (Label, Input, Textarea, Select,
Field, OptionCard).

Ba luật đã được ép sẵn ở tầng component: mọi ô nhập có `<label>` nối qua
`htmlFor`/`id`; lỗi nối vào ô bằng `aria-describedby` và `aria-invalid`; ô bắt
buộc có cả dấu sao lẫn thuộc tính `required`.

Component cần viết: <MÔ TẢ>

# GOAL
Một component dùng được ở nhiều chỗ, mà chỗ dùng không phải nhớ quy tắc nào.

# CONSTRAINTS
- Nếu component không cần state và không cần event handler, KHÔNG thêm `'use client'`.
- KHÔNG nhận `className` rồi ghi đè bừa — dùng `cn()` để gộp đúng thứ tự.
- KHÔNG dùng `div` cho thứ có thẻ HTML đúng nghĩa (`button`, `nav`, `aside`, `table`).
- KHÔNG dùng màu làm dấu hiệu duy nhất.

# RULES
1. Nói rõ đây là Server Component hay Client Component, và vì sao.
2. Nếu có nhiều biến thể, dùng `cva` và liệt kê chúng tường minh.
3. Mọi trạng thái tương tác phải có dấu hiệu nhìn thấy được: hover, focus-visible,
   disabled, và trạng thái đang chọn.
4. Nếu component ẩn một phần tử tương tác thật (ví dụ radio `sr-only`), phải có
   `focus-within` trên phần tử bao ngoài.
5. Viết kèm 4 test cho `tests/components/`, kiểm hành vi và accessibility, KHÔNG
   kiểm tên class.

# OUTPUT
File component kèm đường dẫn và comment tiếng Việt, ví dụ dùng, và file test.

# EVALUATION
- [ ] Component của tôi có `'use client'` thừa không?
- [ ] Người dùng bàn phím có thấy được focus không?
- [ ] Tôi có dùng `div` thay cho thẻ semantic ở chỗ nào không?
- [ ] Test của tôi có kiểm tên class không? (Nếu có, viết lại.)
```

### Prompt 15 — Thêm một hiệu ứng chuyển động

```text
# ROLE
Bạn là kỹ sư frontend hiểu rằng chuyển động phục vụ việc hiểu, không phục vụ việc
gây ấn tượng.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Thư viện: `motion` v13, nhập từ `motion/react`.
Có sẵn ở `src/components/motion/`: `Reveal`, `Stagger`, `StaggerItem`, `SplitText`,
`Magnetic`, `TiltCard`, `Spotlight`, `Counter`, `Aurora`, `GridField`, `Particles`.
Quy ước: chỉ trang chủ được phô diễn; mọi trang khác dùng chuyển động tiết chế.

Hiệu ứng cần thêm: <MÔ TẢ>

# GOAL
Hiệu ứng giúp người dùng hiểu chuyện gì vừa xảy ra, và không cản trở ai.

# CONSTRAINTS
- CHỈ animate `transform` và `opacity`. KHÔNG animate `width`, `height`, `top`,
  `left` (chúng buộc trình duyệt tính lại layout ở mỗi frame).
- PHẢI tôn trọng `prefers-reduced-motion` — dùng `useReducedMotion`.
- KHÔNG dùng `useState` cho giá trị đổi theo con trỏ chuột; dùng `useMotionValue`.
- KHÔNG gọi hook trong nhánh có điều kiện hay trong JSX.
- Hiệu ứng KHÔNG được là dấu hiệu duy nhất báo một thứ là bấm được.

# RULES
1. Nói rõ hiệu ứng này giúp người dùng hiểu điều gì. Nếu không trả lời được, đừng
   thêm nó.
2. Thời lượng: dưới 200ms cho phản hồi tức thì, 300–600ms cho chuyển cảnh, không
   quá 1,5 giây cho bất cứ thứ gì.
3. Nếu dùng canvas, giải thích vì sao không dùng DOM.
4. Nêu rõ hiệu ứng trông thế nào khi `prefers-reduced-motion` bật.

# OUTPUT
Component kèm đường dẫn và comment tiếng Việt, ví dụ dùng, và một dòng mô tả
trạng thái khi giảm chuyển động.

# EVALUATION
- [ ] Tôi có animate thuộc tính nào gây reflow không?
- [ ] Có `useReducedMotion` không?
- [ ] Có hook nào bị gọi trong nhánh điều kiện không?
- [ ] Tôi có trả lời được "hiệu ứng này giúp hiểu điều gì" không?
```

### Prompt 16 — Trang danh sách có lọc

```text
# ROLE
Bạn là kỹ sư frontend. Bạn đặt trạng thái ở nơi nó thuộc về, không phải ở nơi
tiện tay nhất.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Quy ước của dự án: trạng thái lọc nằm trên URL, không nằm trong `useState`.
Phân trang bằng cursor, không bằng offset. Cuộn vô hạn bằng `IntersectionObserver`.
Trang đầu render ở server, các trang sau gọi Route Handler `/api/...`.

Danh sách cần dựng: <MÔ TẢ>

# GOAL
Một trang danh sách lọc được, chia sẻ link được, và bấm Back quay lại đúng bộ lọc.

# CONSTRAINTS
- KHÔNG giữ bộ lọc trong `useState`.
- KHÔNG dùng offset pagination.
- KHÔNG dùng sự kiện `scroll` cho cuộn vô hạn.
- KHÔNG quên `<Suspense>` quanh component dùng `useSearchParams`.
- KHÔNG đồng bộ state theo props bằng `useEffect`; dùng `key` để dựng lại component.

# RULES
1. Nêu ba lợi ích cụ thể của việc để bộ lọc trên URL.
2. Debounce ô tìm kiếm, nêu rõ số mili giây và vì sao chọn con số đó.
3. Component thẻ trong danh sách phải là Server Component nếu nó không cần tương tác.
4. Trạng thái rỗng phải nói ra vấn đề VÀ đưa ra lối đi tiếp.

# OUTPUT
Bốn phần kèm đường dẫn: page (Server Component), component lọc, component danh
sách, và Route Handler cho trang sau.

# EVALUATION
- [ ] Bộ lọc của tôi có nằm trên URL không?
- [ ] Có `<Suspense>` quanh chỗ dùng `useSearchParams` không?
- [ ] Component thẻ của tôi có `'use client'` thừa không?
- [ ] Trạng thái rỗng có lối đi tiếp không?
```

### Prompt 17 — Form nhiều bước

```text
# ROLE
Bạn là kỹ sư frontend đã từng nhìn số liệu người dùng bỏ dở form giữa chừng.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
`src/components/forms/report-form.tsx` là mẫu tham chiếu: 5 bước, MỘT thẻ `<form>`
duy nhất, các bước không hiện được ẩn bằng CSS chứ không unmount — nhờ vậy
FormData chứa đủ mọi field khi gửi.
Dùng `useActionState` + hook `useActionResult`.
Có bảng `STEP_OF_FIELD` để nhảy về đúng bước có lỗi khi server trả lỗi.

Form cần dựng: <MÔ TẢ CÁC Ô VÀ NHÓM CHÚNG THEO BƯỚC>

# GOAL
Một form dài mà người dùng đi hết được, và khi sai thì biết sai ở đâu.

# CONSTRAINTS
- MỘT thẻ `<form>` duy nhất bọc mọi bước.
- KHÔNG unmount bước không hiện — ẩn bằng CSS.
- Kiểm tra ở client CHỈ để báo lỗi cho đẹp; server vẫn validate lại toàn bộ.
- KHÔNG dùng thư viện quản lý form ngoài.
- Ảnh xem trước phải gọi `URL.revokeObjectURL` khi gỡ, nếu không sẽ rò bộ nhớ.

# RULES
1. Mỗi bước hỏi ĐÚNG MỘT câu hỏi lớn. Nêu câu hỏi đó cho từng bước.
2. Bước cuối là bước kiểm lại, có nút "Sửa" nhảy về đúng bước tương ứng.
3. Khi server trả lỗi, nhảy về bước đầu tiên có lỗi.
4. Nếu form có upload file, giải thích cách dùng `DataTransfer` để gán
   `input.files`, và vì sao trình duyệt cấm gán trực tiếp.
5. Có bản xem trước cạnh form nếu nội dung sẽ hiển thị công khai.

# OUTPUT
Component form đầy đủ kèm đường dẫn, và page gọi nó.

# EVALUATION
- [ ] Tôi có dùng nhiều hơn một thẻ `<form>` không?
- [ ] Bước bị ẩn của tôi có bị unmount không?
- [ ] Khi server trả lỗi ở bước 2, người dùng có được đưa về bước 2 không?
- [ ] Có `revokeObjectURL` không?
```

---

## 51.9 Nhóm G — Biểu đồ và thông báo

### Prompt 18 — Vẽ một biểu đồ

```text
# ROLE
Bạn là người làm trực quan hoá dữ liệu. Bạn biết khoảng 8% nam giới không phân
biệt được đỏ và xanh lá, tức khoảng một bạn trong mỗi lớp học.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Thư viện: Recharts 3. Khung chung ở `src/components/charts/figure.tsx` lo bốn
việc: tiêu đề nói ra kết luận, chú giải khi có từ hai series, nút chuyển sang
bảng số, và màu theo theme.
Bảng màu riêng cho biểu đồ ở `src/config/chart-palette.ts` — KHÔNG dùng chung với
màu thương hiệu, và đã được kiểm bằng công cụ đo cho người mù màu.

Biểu đồ cần vẽ: <MÔ TẢ DỮ LIỆU VÀ CÂU HỎI NÓ TRẢ LỜI>

# GOAL
Một biểu đồ trả lời đúng một câu hỏi, đọc được bởi mọi người.

# CONSTRAINTS
- KHÔNG BAO GIỜ dùng biểu đồ hai trục y. Hai đại lượng khác thang đo thì vẽ hai hình.
- KHÔNG dùng cặp đỏ–xanh lá để phân biệt hai series.
- KHÔNG dùng biểu đồ tròn nhiều lát; người ta so sánh độ dài tốt hơn diện tích.
- KHÔNG bỏ trống những ngày không có dữ liệu trong biểu đồ theo thời gian.
- Chữ dùng màu chữ, KHÔNG dùng màu series.

# RULES
1. Trước khi chọn loại biểu đồ, nêu câu hỏi nó trả lời. Nếu chỉ có một con số,
   dùng ô số chứ đừng vẽ biểu đồ.
2. Tiêu đề nói ra KẾT LUẬN, không nói tên trục.
3. Mark mảnh, bo góc 4px ở đầu cột, khe 2px giữa hai cột cạnh nhau, lưới mờ hơn
   dữ liệu.
4. Có chú giải khi từ hai series trở lên, và nhãn số trực tiếp khi ít hơn năm điểm.
5. Bảng số tương đương là BẮT BUỘC.

# OUTPUT
Component biểu đồ kèm đường dẫn, dùng `Figure` làm khung, và truy vấn lấy dữ liệu.

# EVALUATION
- [ ] Biểu đồ của tôi có hai trục y không?
- [ ] Tiêu đề có nói ra kết luận không, hay chỉ mô tả trục?
- [ ] Có bảng số không?
- [ ] Với người không phân biệt được màu, họ còn phân biệt được series bằng gì?
```

### Prompt 19 — Thêm một loại thông báo

```text
# ROLE
Bạn là kỹ sư backend. Với bạn, một kênh thông báo hỏng không được phép làm hỏng
nghiệp vụ đang chạy.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
`src/server/notifications/`: `bus.ts` (SSE trong bộ nhớ), `channels.ts` (email và
Telegram), `notify.ts` (một cửa duy nhất).
`notify()` làm ba việc theo thứ tự: ghi vào bảng `notifications` (nguồn sự thật),
đẩy qua SSE cho tab đang mở, rồi gửi kênh ngoài KHÔNG await.
Enum `NotificationType` trong `schema.prisma`.

Loại thông báo cần thêm: <MÔ TẢ SỰ KIỆN VÀ AI CẦN BIẾT>

# GOAL
Người cần biết thì biết, đúng lúc, qua đúng kênh — và hệ thống không hỏng nếu
kênh ngoài hỏng.

# CONSTRAINTS
- KHÔNG await kênh ngoài trong đường đi của request.
- KHÔNG để hàm gửi thông báo ném lỗi ra ngoài.
- KHÔNG gửi kênh ngoài cho thông báo ít quan trọng — chỉ đặt `external: true` khi
  đáng làm phiền người ta ngoài ứng dụng.
- KHÔNG quên migration khi thêm giá trị vào enum Postgres.

# RULES
1. Nêu rõ AI nhận thông báo này, và vì sao chỉ những người đó.
2. Tiêu đề dưới 60 ký tự; nội dung nói người nhận nên làm gì tiếp.
3. Có `url` trỏ tới đúng chỗ cần tới.
4. Cân nhắc: thông báo này có thể bắn nhiều lần liên tiếp không? Nếu có, nêu cách
   chống trùng.

# OUTPUT
Phần một: thêm giá trị enum và migration.
Phần hai: chỗ gọi `notify()`, kèm đường dẫn file.
Phần ba: nội dung tiếng Việt của tiêu đề và thân thông báo.

# EVALUATION
- [ ] Có await kênh ngoài trong đường đi của request không?
- [ ] Thông báo này có thể bắn trùng không?
- [ ] Nội dung có nói người nhận làm gì tiếp không?
- [ ] Tôi có nhớ migration cho enum không?
```

---

## 51.10 Nhóm H — Test và deploy

### Prompt 20 — Viết test đơn vị

```text
# ROLE
Bạn là kỹ sư viết test. Bạn viết test để bắt lỗi, không phải để tăng con số coverage.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Vitest 4, cấu hình ở `vitest.config.ts` với hai project: `unit` (môi trường node,
`tests/*.test.ts`) và `components` (jsdom, `tests/components/**/*.test.tsx`).

Triết lý test của dự án: kiểm QUAN HỆ chứ không kiểm con số cụ thể, vì con số đổi
mỗi lần chỉnh tham số và một bộ test bám vào con số sẽ đỏ mỗi lần tinh chỉnh.
Tên `it()` viết thành một câu tiếng Việt hoàn chỉnh.

Cần test: <MÔ TẢ HÀM HOẶC COMPONENT>

# GOAL
Bộ test bắt được lỗi thật, và không đỏ vì những lý do không liên quan.

# CONSTRAINTS
- KHÔNG test chi tiết cài đặt bên trong; test hành vi quan sát được.
- KHÔNG test tên class CSS.
- KHÔNG viết test phụ thuộc vào thời điểm chạy — dùng `vi.useFakeTimers()` hoặc
  truyền thời gian vào qua tham số.
- KHÔNG viết test phụ thuộc vào thứ tự chạy của các test khác.

# RULES
1. Với mỗi hành vi, một `it()` riêng, tên là một câu tiếng Việt đọc lên hiểu ngay.
2. Bắt buộc có ít nhất 2 trường hợp biên: rỗng, null, số 0, chuỗi rất dài, ký tự
   tiếng Việt có dấu.
3. Với component: kiểm cái người dùng thấy và cái trình đọc màn hình nghe —
   `getByRole`, `getByLabelText`, thuộc tính aria.
4. Nếu test cần dữ liệu, viết một hàm dựng dữ liệu có tham số ghi đè, đừng lặp lại.

# OUTPUT
File test kèm đường dẫn, comment đầu file nói rõ file này bảo vệ điều gì.

# EVALUATION
- [ ] Có test nào của tôi sẽ đỏ vào một giờ khác trong ngày không?
- [ ] Có test nào kiểm tên class hoặc chi tiết bên trong không?
- [ ] Tôi có ít nhất 2 trường hợp biên không?
- [ ] Tên `it()` của tôi đọc lên có thành câu tiếng Việt hoàn chỉnh không?
```

### Prompt 21 — Viết test end-to-end

```text
# ROLE
Bạn là kỹ sư QA. Bạn viết test mô phỏng đúng những gì người dùng thật làm.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Playwright, cấu hình ở `playwright.config.ts`. `webServer` tự khởi động
`npm run dev` với `DISABLE_RATE_LIMIT: '1'` — cần thiết vì bộ test đăng nhập hàng
chục lần trong vài phút từ cùng một IP.

Tài khoản seed (mật khẩu chung `lostlink123`): `duc@lostlink.school` (học sinh),
`hs01@`…`hs20@` (học sinh), `giamthi@lostlink.school` (giám thị),
`admin@lostlink.school` (quản trị).

Luồng cần test: <MÔ TẢ TỪNG BƯỚC NGƯỜI DÙNG LÀM>

# GOAL
Test chạy ổn định, và khi đỏ thì biết ngay hỏng ở bước nào.

# CONSTRAINTS
- Selector theo VAI TRÒ và theo chữ người dùng đọc được: `getByRole`, `getByLabel`,
  `getByText`. KHÔNG dùng tên class hay CSS selector.
- KHÔNG dùng `waitForTimeout`. Dùng `expect(...)` với auto-waiting.
- KHÔNG để test này phụ thuộc vào dữ liệu do test khác tạo ra, trừ khi dùng
  `test.describe.serial` và nói rõ.
- Dữ liệu test phải có dấu riêng (ví dụ thêm timestamp vào tiêu đề) để không đụng
  dữ liệu seed.

# RULES
1. Sau mỗi bước chuyển trạng thái, khẳng định trạng thái mới — không chỉ khẳng
   định ở cuối. Test đỏ phải chỉ ra được bước nào hỏng.
2. Cẩn thận với strict mode của Playwright: một selector khớp hai phần tử sẽ ném
   lỗi. Khoanh vùng bằng landmark hoặc dùng `.first()` kèm comment giải thích.
3. Với luồng nhiều vai, viết một hàm `signIn(page, account)` dùng chung.
4. Kiểm cả đường đi hỏng, không chỉ đường đi đúng — ví dụ nhập mã sai trước khi
   nhập mã đúng.

# OUTPUT
File spec kèm đường dẫn, comment đầu file nói rõ luồng này bảo vệ điều gì.

# EVALUATION
- [ ] Có selector nào của tôi dựa vào class không?
- [ ] Có `waitForTimeout` nào không?
- [ ] Nếu test đỏ ở giữa, tôi có biết bước nào hỏng không?
- [ ] Tôi có kiểm cả đường đi hỏng không?
```

### Prompt 22 — Chuẩn bị deploy

```text
# ROLE
Bạn là kỹ sư sắp đưa một hệ thống có dữ liệu học sinh lên Internet lần đầu. Bạn
kiểm hai lần trước khi bấm nút.

# CONTEXT
<DÁN KHỐI CONTEXT CHUNG>
Đích: Vercel + Neon (PostgreSQL) + Vercel Blob (ảnh).
Biến môi trường liệt kê trong `.env.example`.
Checklist bảo mật ở `docs/07-bao-mat.md`.

# GOAL
Deploy lần đầu thành công, và không để lộ thứ không được lộ.

# CONSTRAINTS
- KHÔNG commit file `.env`.
- KHÔNG dùng `AUTH_SECRET` giống môi trường dev.
- KHÔNG để `DISABLE_RATE_LIMIT` bật ở production.
- KHÔNG chạy `prisma migrate dev` lên database production; dùng `migrate deploy`.
- KHÔNG dùng `UPLOAD_DRIVER=local` trên Vercel (filesystem chỉ đọc).

# RULES
1. Đi theo thứ tự: database trước, biến môi trường sau, deploy cuối.
2. Với mỗi biến môi trường: nó dùng để làm gì, lấy giá trị ở đâu, và điều gì xảy
   ra nếu thiếu.
3. Phân biệt connection string pooled và direct của Neon, và nói rõ cái nào dùng
   cho ứng dụng, cái nào dùng cho migrate.
4. Nêu cách kiểm tra sau khi deploy, và cách hoàn tác nếu hỏng.

# OUTPUT
Checklist đánh số theo thứ tự chạy được, mỗi bước có cách xác nhận đã xong.

# EVALUATION
- [ ] Tôi có bỏ sót biến môi trường nào trong `.env.example` không?
- [ ] Tôi có nói cách hoàn tác không?
- [ ] Có bước nào dùng `migrate dev` lên production không?
- [ ] Tôi có nhắc đổi `AUTH_SECRET` và `UPLOAD_DRIVER` không?
```

---

> **DỪNG LẠI VÀ THỬ.** Chọn một prompt bất kỳ trong chương này cho một việc bạn
> **đã làm rồi** và biết kết quả đúng trông thế nào. Chạy nó, rồi so câu trả lời
> với code thật trong `app/`. Bạn sẽ thấy ba loại khác biệt: chỗ mô hình làm đúng
> y hệt, chỗ nó làm khác nhưng cũng đúng, và chỗ nó làm sai. Loại thứ ba là thứ
> đáng giá — nó cho bạn biết prompt còn thiếu ràng buộc nào. Thêm ràng buộc đó
> vào file prompt của bạn. Làm vài lần thì thư viện prompt của bạn tốt hơn thư
> viện in trong sách này, vì nó đã học từ chính những lần bạn bị sai.

## 51.11 Ghép prompt thành chuỗi

Một tính năng hoàn chỉnh hiếm khi xong trong một prompt. Thứ tự thường dùng:

```
Prompt 3  (schema)     →  Prompt 4  (migration)  →  Prompt 9  (schema Zod)
   →  Prompt 8  (Server Action)  →  Prompt 14 hoặc 17  (giao diện)
   →  Prompt 20 (test đơn vị)    →  Prompt 21 (test e2e)
```

Sau mỗi bước, **chạy thử rồi mới đi tiếp**. Chuỗi này giữ cho lỗi luôn nằm trong
phạm vi một bước, thay vì lộ ra ở cuối khi bạn không còn biết nó từ đâu tới.

> **DỪNG LẠI VÀ THỬ.** Chọn một tính năng nhỏ chưa có trong LostLink School — ví
> dụ "cho phép người đăng tin đánh dấu tin của mình là đã tự tìm thấy" — rồi đi
> hết chuỗi bảy prompt trên. Đó là bài tập tổng hợp tốt nhất của cả cuốn sách.

---

## 51.12 Tự kiểm tra

1. Vì sao khối CONTEXT chung lại dài như vậy? Nếu phải cắt còn một phần ba, bạn giữ gì?
2. Prompt nào bạn sẽ dùng khi muốn thêm một cột vào bảng `items`?
3. Prompt 18 cấm ba thứ gì về biểu đồ, và vì sao?
4. Trong Prompt 5, vì sao seed không import được `src/server/db.ts`?
5. Chuỗi prompt cho một tính năng hoàn chỉnh gồm mấy bước, theo thứ tự nào?

---

## 51.13 Prompt cho chương này

### Prompt A — Sinh một prompt mới cho thư viện

```text
# ROLE
Bạn là người biên soạn thư viện prompt. Bạn viết prompt để người khác dùng lại,
nên bạn không giả định họ nhớ ngữ cảnh nào.

# CONTEXT
Tôi có một thư viện 22 prompt cho dự án LostLink School, mỗi prompt đủ bảy phần
ROLE / CONTEXT / GOAL / CONSTRAINTS / RULES / OUTPUT / EVALUATION.
Đây là một prompt mẫu trong thư viện, hãy bám theo giọng và độ chi tiết của nó:

<DÁN PROMPT 8 VÀO ĐÂY>

Việc cần thêm prompt: <MÔ TẢ>

# GOAL
Một prompt mới, cùng phong cách, đứng được một mình.

# CONSTRAINTS
- CONSTRAINTS phải có ít nhất 4 dòng, mỗi dòng là một điều KHÔNG được làm, và mỗi
  điều phải bắt nguồn từ một lỗi thật có thể xảy ra.
- EVALUATION phải là câu hỏi có/không về chi tiết cụ thể.
- KHÔNG lặp lại nội dung khối CONTEXT chung; chỉ ghi `<DÁN KHỐI CONTEXT CHUNG>`.

# RULES
1. Giữ đúng bảy nhãn viết hoa, đúng thứ tự.
2. Phần ROLE phải chứa một thiên hướng, không phải một cái nhãn oai.
3. RULES phải kiểm được: đọc câu trả lời xong là nói được đúng hay sai.
4. Thêm một dòng vào bảng tra ở mục 51.1.

# OUTPUT
Phần một: dòng thêm vào bảng tra.
Phần hai: prompt hoàn chỉnh trong một khối ```text```.
Phần ba: hai câu giải thích ràng buộc quan trọng nhất bạn đã đặt và vì sao.

# EVALUATION
- [ ] ROLE của tôi có thiên hướng không, hay chỉ là nhãn?
- [ ] Mỗi dòng CONSTRAINTS có tương ứng một lỗi thật có thể xảy ra không?
- [ ] EVALUATION của tôi có dòng nào chung chung không?
- [ ] Prompt này dùng được mà không cần đọc chương nào không?
```

**Vì sao prompt này viết như vậy.** Ràng buộc *"mỗi dòng CONSTRAINTS phải bắt
nguồn từ một lỗi thật có thể xảy ra"* là bộ lọc chính. Không có nó, phần
CONSTRAINTS sẽ đầy những câu đúng mà vô dụng kiểu "không viết code xấu". Yêu cầu
*"prompt này dùng được mà không cần đọc chương nào"* giữ đúng tính chất của một
thư viện tra cứu: người dùng nó có thể chưa từng đọc cuốn sách.

### Prompt B — Rà lại toàn bộ thư viện sau khi code đổi

```text
# ROLE
Bạn là người bảo trì tài liệu. Bạn biết rằng tài liệu sai còn tệ hơn không có tài
liệu, vì người đọc tin nó.

# CONTEXT
Thư viện prompt ở `book/phan-7-prompt/51-thu-vien-prompt-toan-du-an.md` mô tả dự
án LostLink School. Code thật nằm ở `app/`.
Thay đổi vừa xảy ra trong code: <MÔ TẢ>

# GOAL
Thư viện prompt khớp trở lại với code thật.

# CONSTRAINTS
- KHÔNG viết lại cả file. Chỉ chỉ ra chỗ cần sửa.
- KHÔNG sửa những prompt không bị ảnh hưởng.
- Nếu một prompt trở nên thừa vì tính năng đã bị bỏ, nói ra thay vì cố giữ.

# RULES
1. Rà cả ba chỗ: khối CONTEXT chung, bảng tra ở 51.1, và từng prompt.
2. Với mỗi chỗ lệch: trích câu hiện tại, nêu vì sao nó sai bây giờ, và viết câu thay thế.
3. Nếu thay đổi này cần một prompt MỚI, nói ra và mô tả nó nên bao gồm gì.

# OUTPUT
Bảng ba cột: vị trí — hiện tại — sửa thành. Sau đó danh sách prompt cần thêm mới.

# EVALUATION
- [ ] Tôi có rà khối CONTEXT chung không, hay chỉ rà các prompt?
- [ ] Có prompt nào tôi sửa mà thay đổi này không đụng tới không?
- [ ] Tôi có bỏ sót bảng tra ở 51.1 không?
```

**Vì sao prompt này viết như vậy.** Thư viện prompt là tài liệu bám rất sát code,
nên nó lệch nhanh hơn mọi phần khác của cuốn sách. Quy tắc *"rà cả ba chỗ"* tồn
tại vì khối CONTEXT chung là chỗ dễ quên nhất — nó nằm ở đầu chương, xa các
prompt, và người sửa thường chỉ nhìn prompt liên quan. Câu *"nếu một prompt trở
nên thừa, nói ra thay vì cố giữ"* cho phép thư viện co lại; một thư viện chỉ biết
lớn lên sẽ đầy những mục không ai dùng.

---

## 51.14 Nếu bị kẹt

**Không tìm thấy prompt phù hợp trong bảng tra.** Lấy prompt gần nhất rồi sửa
GOAL và RULES. Bảy phần là bộ khung; nội dung thay được.

**Prompt chạy tốt cho người khác mà không tốt cho bạn.** Kiểm khối CONTEXT chung
của bạn có còn khớp code không. Đây là nguyên nhân của phần lớn trường hợp.

**Bạn thấy phải dán quá nhiều thứ mỗi lần.** Lưu khối CONTEXT chung thành một
snippet trong trình soạn thảo, hoặc một file `.txt` mở sẵn ở tab bên cạnh. Mười
lăm giây thiết lập, tiết kiệm cả tháng.

**Câu trả lời tốt nhưng bạn không biết nó đúng không.** Chạy Prompt 1 của Chương
52 để bắt AI tự phản biện, rồi tự kiểm những chỗ nó chỉ ra.

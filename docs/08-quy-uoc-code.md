# 08 — Quy ước code

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Đặt tên thế nào, file nằm ở đâu, khi nào dùng `'use client'` / `'use server'` / `import 'server-only'`, comment ra sao, commit ra sao, chạy kiểm tra bằng lệnh nào |
| Dành cho ai đọc | Bất kỳ ai sắp sửa một dòng code trong repository này |
| Nguồn số liệu | Toàn bộ `app/src/`, `.prettierrc.json`, `eslint.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `package.json` |
| Mốc thời gian của bản chụp | 28/08/2026 |

---

## 1. Ngôn ngữ

Ranh giới rõ và không có ngoại lệ.

**Tên biến, tên hàm, tên file, tên type: tiếng Anh.** `createItemRecord`, `buildVerificationQuestions`, `scorableSelect`, `item-card.tsx`. Không có `taoTinMoi` ở đâu cả.

**Comment trong code: tiếng Việt.** Đây là chỗ dự án này khác đa số dự án khác, và nó là lựa chọn có ý thức — code này đi kèm một cuốn sách tiếng Việt, và người đọc phải hiểu được lý do đằng sau từng quyết định mà không phải dịch.

**Chuỗi hiển thị cho người dùng: tiếng Việt.** Bao gồm cả thông báo lỗi trong Zod schema (*"Số điện thoại phải có 10 chữ số và bắt đầu bằng 0."*) và trong `ActionState.message`.

**Giá trị enum, khoá config, tên column: tiếng Anh viết hoa hoặc camelCase.** Nhãn tiếng Việt của enum nằm ở `config/taxonomy.ts`, tách hẳn khỏi schema. Comment ở đầu file đó giải thích: Prisma enum chỉ chứa được tên viết hoa không dấu, và toàn bộ phần hiển thị — nhãn, mô tả, icon, màu — là chuyện của tầng giao diện.

## 2. Đặt tên

| Loại | Quy ước | Ví dụ thật |
|---|---|---|
| File TypeScript thường | kebab-case | `text-vi.ts`, `rate-limit.ts`, `auth.config.ts` |
| File component | kebab-case | `item-card.tsx`, `notification-bell.tsx`, `site-header.tsx` |
| Component React | PascalCase | `ItemCard`, `NotificationBell`, `SiteHeader` |
| Hàm và biến | camelCase | `createItemRecord`, `applicableWeight` |
| Type và interface | PascalCase | `ActionState`, `ScorableItem`, `MatchSuggestion` |
| Hằng số ở cấp module | SCREAMING_SNAKE_CASE | `MATCH_WEIGHTS`, `CATEGORY_META`, `TIME_WINDOW_DAYS`, `VN_CHAR_MAP` |
| Object config đóng gói | camelCase | `siteConfig`, `rules`, `authConfig`, `mainNav` |
| Giá trị enum | SCREAMING_SNAKE_CASE | `CARD_ID`, `WITH_FINDER`, `MATCH_SUGGESTED` |
| Table trong database | snake_case số nhiều | `items`, `match_candidates`, `school_classes` |
| Model Prisma | PascalCase số ít | `Item`, `MatchCandidate`, `SchoolClass` |
| Đường dẫn URL | tiếng Việt không dấu | `/tin`, `/bao-mat`, `/bang-vang`, `/thong-ke` |

Bốn quy ước bổ sung, suy ra từ code hiện có:

**Server Action kết thúc bằng `Action`.** `createItemAction`, `decideClaimAction`, `rescanAction`. Ngoại lệ có lý do: `signInWithGoogle`, `signOutAction`, `goToItem`, `markNotificationRead`, `fetchNotifications`, `linkTelegramAction` — nhóm này hoặc chỉ redirect, hoặc chỉ đọc, hoặc không gắn với form nên không trả `ActionState`.

**Hàm kiểm quyền bắt đầu bằng `require` hoặc `can`/`has`.** `require*` ném lỗi, dùng ở tầng action; `can*`/`has*` trả `boolean`, dùng ở tầng giao diện. Ranh giới này quan trọng: một hàm `has` không bao giờ được dùng thay cho một hàm `require`.

**Đối tượng `select` của Prisma kết thúc bằng `Select`.** `itemCardSelect`, `itemDetailSelect`, `scorableSelect`. Tất cả đều dùng `satisfies Prisma.ItemSelect` để TypeScript kiểm mà không thu hẹp kiểu suy ra.

**Bảng ánh xạ enum sang giao diện kết thúc bằng `_META`.** `CATEGORY_META`, `COLOR_META`, `ROLE_META`. Bảng thứ tự hiển thị kết thúc bằng `_ORDER`. Bảng từ khoá gợi ý kết thúc bằng `_HINTS`.

## 3. Cấu trúc file

Mỗi file theo cùng một thứ tự:

```
1. 'use client' hoặc 'use server'   ← phải là dòng đầu tiên tuyệt đối
2. Block comment đầu file            ← đường dẫn, file này làm gì, quyết định đáng chú ý
3. import 'server-only'              ← nếu cần
4. import từ thư viện ngoài
5. import nội bộ, theo alias @/
6. Hằng số ở cấp module
7. Type và interface
8. Hàm nội bộ (không export)
9. Hàm export
```

Có một chi tiết dễ sai: `'use server'` và `'use client'` **phải đứng trước cả comment**. Đọc `actions/items.ts` sẽ thấy `'use server'` ở dòng 1, dòng trắng, rồi mới tới block comment từ dòng 3. Đảo ngược thứ tự thì Next.js không nhận ra directive và file trở thành module thường — hỏng im lặng, không có thông báo lỗi.

Ba nguyên tắc về ranh giới file:

**Một file, một trách nhiệm.** `score.ts` chấm điểm và không chạm database. `engine.ts` nối database với bộ chấm điểm. Tách như vậy vì lý do được ghi ngay trong `score.ts`: *"chấm điểm là phần dễ sai nhất và cũng là phần cần test nhiều nhất. Tách ra rồi thì `score.test.ts` chạy trong vài mili giây, không cần dựng Postgres."*

**Nhiều component nhỏ ở chung một file khi chúng đi liền nhau.** `primitives.tsx` chứa mười một component: `Card`, `CardHeader`, `CardTitle`, `Badge`, `Skeleton`, `Avatar`, `EmptyState`, `Container`, `SectionHeading`, `Divider`, `LiveDot`. Chúng luôn được dùng cùng nhau và tách ra mười một file chỉ làm import dài hơn.

**Component đủ lớn thì một file một component.** `item-card.tsx`, `notification-bell.tsx`, `site-header.tsx`.

## 4. `'use client'` và `'use server'`

### Khi nào `'use client'`

Chỉ khi component cần một trong bốn thứ sau, và không có cách nào đẩy nhu cầu đó xuống sâu hơn:

**Hook có state hoặc lifecycle**: `useState`, `useEffect`, `useTransition`, `useActionState`. Ví dụ: `site-header.tsx` cần `useState` cho trạng thái menu mở.

**Trình xử lý sự kiện của trình duyệt**: `onClick`, `onChange`, `onSubmit` viết bằng JavaScript. Lưu ý ngoại lệ quan trọng: một `<form action={serverAction}>` **không** cần `'use client'`.

**API của trình duyệt**: `EventSource` trong `notification-bell.tsx`, `window`, `document`, `localStorage`.

**Thư viện yêu cầu client**: `motion/react` trong bốn file `motion/`, `radix-ui` trong `user-menu.tsx`, `next-themes` trong `theme-provider.tsx`.

Khoảng ba chục file mang nhãn này, và mỗi cái rơi vào đúng một trong bốn lý do trên:

| File | Vì sao |
|---|---|
| `layout/site-header.tsx` | `useState`, `usePathname`, `useScroll` |
| `layout/notification-bell.tsx` | `EventSource`, `useState`, `useCallback` |
| `layout/user-menu.tsx`, `item/claim-dialog.tsx` | Radix cần state |
| `layout/theme-provider.tsx`, `theme-toggle.tsx` | `next-themes` |
| `motion/*` (4 file), `home/hero.tsx` | `motion/react` |
| `charts/figure.tsx`, `charts/stats-charts.tsx` | Recharts |
| `qr/qr-scanner.tsx` | Camera qua `@zxing/browser` |
| `forms/*` (3 file), `item/item-feed.tsx`, `item/item-filters.tsx` | `useActionState`, `useState` |
| `admin/*` (7 file), các nút `*-button.tsx` | Trình xử lý sự kiện gọi Server Action |

**Không một `page.tsx` nào trong 31 trang mang nhãn này.**

**Nguyên tắc: đẩy ranh giới xuống càng sâu càng tốt.** `layout.tsx` là Server Component và gọi được `getCurrentUser()` trực tiếp; nó truyền `user` xuống `SiteHeader` như một prop thay vì tự thành client. `site-footer.tsx` là Server Component và comment ghi rõ điều đó có nghĩa gì: *"không có state, không có event handler, nên không tốn một byte JavaScript nào ở phía trình duyệt."*

Ví dụ rõ nhất là `item-card.tsx` — component được render nhiều nhất trong sản phẩm. Comment đầu file nói thẳng lựa chọn: nó **cố ý** là Server Component, và toàn bộ hiệu ứng hover làm bằng CSS thuần (`glass-hover`, `border-glow` trong `globals.css`) chứ không bằng `motion`. Cùng kết quả, không tốn JavaScript. Một trang 18 thẻ vì vậy không gửi thêm dòng nào xuống trình duyệt.

Ba file trong `components/ui/` không có `'use client'` dù chứa `Input`, `Textarea`, `Select` — vì chúng chỉ nhận props và trải ra thẻ HTML, không giữ state. File nào bọc chúng bằng `useState` thì file đó mới mang nhãn client.

### Khi nào `'use server'`

Chỉ ở đầu file trong `src/server/actions/`. Năm điều bắt buộc phải nhớ:

**Một, mọi hàm export trong file trở thành endpoint HTTP.** Không có hàm nào là "chỉ dùng nội bộ" nếu nó được export. Hàm phụ trong file action phải để `private` bằng cách không export — như `identity()` trong `items.ts` và `clientIdentity()` trong `auth.ts`.

**Hai, mọi hàm phải là `async`.** Bắt buộc bởi framework.

**Ba, tham số và giá trị trả về phải serialize được.** Truyền được: string, number, boolean, `Date`, `FormData`, `File`, mảng, object thuần. Không truyền được: hàm, class instance, `Map`, `Set`, `Symbol`.

**Bốn, coi mọi tham số là dữ liệu từ Internet.** Comment đầu `actions/items.ts` viết đúng câu cần nhớ: *"Client gọi hàm như gọi hàm thường; bên dưới nó là một POST request. Vì vậy mọi hàm ở đây phải coi tham số đầu vào là dữ liệu từ Internet: validate lại, kiểm tra quyền lại, không tin gì cả."*

**Năm, không ném lỗi ra ngoài.** Lỗi nghiệp vụ thành `fail(message)`. Chỉ lỗi lập trình mới để nổ.

`actions/types.ts` **không** mang `'use server'` vì nó chỉ chứa type và ba hàm thuần đồng bộ. Nếu thêm directive vào đó, `fail` và `succeed` sẽ phải thành `async` và không dùng được trong cùng một biểu thức `return`.

## 5. `import 'server-only'` và vì sao seed không import được engine

### `server-only` làm gì

Gói `server-only` có kích thước gần bằng không. Nó chỉ có một `package.json` khai `exports` sao cho khi bundler cố gói nó cho môi trường trình duyệt thì việc build **thất bại** với một thông báo rõ ràng.

Nó không đổi cách chạy. Nó là một cái chốt cửa: nếu ai đó vô tình viết `import { db } from '@/server/db'` trong một Client Component, lỗi hiện ra lúc build chứ không lúc chạy, và thông báo nói đúng nguyên nhân thay vì một lỗi khó hiểu về module `fs` không tồn tại.

Không có nó, hậu quả tệ nhất là chuỗi kết nối database hoặc `SMTP_PASSWORD` bị gói vào bundle gửi xuống trình duyệt.

### Tám file mang nó

`server/db.ts`, `server/session.ts`, cả sáu file `server/services/*`, cả ba file `server/notifications/*`, và `server/matching/engine.ts`.

Quy tắc: **file nào chạm database, chạm secret, hoặc chạm filesystem thì mang `server-only`**.

### Ba file cố ý không mang nó

`matching/score.ts`, `lib/text-vi.ts`, `config/site.ts`. Cả ba là hàm thuần hoặc hằng số, và cả ba cần chạy được ở nhiều môi trường.

### Vì sao `seed.ts` không import được `engine.ts`

Đây là một hạn chế có thật và comment trong `seed.ts` ghi lại nguyên nhân:

> Gọi thẳng bộ chấm điểm thuần (`score.ts`) chứ không gọi `engine.ts`, vì engine import `db.ts` mà file đó có `import 'server-only'` — thứ chỉ chạy được bên trong bundler của Next, không chạy được dưới `tsx`.

Chuỗi phụ thuộc: `seed.ts` → `engine.ts` → `db.ts` → `server-only`. Mắt xích cuối là chỗ hỏng, vì `server-only` được thiết kế để chỉ giải nghĩa đúng bên trong bundler của Next; `tsx` không có cơ chế đó.

Có một hạn chế thứ hai, độc lập, và nó gây ra hậu quả rộng hơn. `tsx` **không đọc `paths` trong `tsconfig.json`** nếu không cấu hình thêm. Vì vậy `seed.ts` import bằng đường dẫn tương đối kèm đuôi `.ts`:

```typescript
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { scoreMatch } from '../src/server/matching/score.ts'
import { rules } from '../src/config/site.ts'
```

Đuôi `.ts` viết ra được nhờ `allowImportingTsExtensions: true` trong `tsconfig.json`.

Hạn chế này dẫn tới hệ quả đáng chú ý nhất: `seed.ts` **chép lại một bản rút gọn của `text-vi.ts`**. Comment ghi lý do — *"Với một hàm ngắn thế này, chép lại rẻ hơn là kéo cả hệ thống path alias vào script seed."*

Cần nhận rõ cái giá của lựa chọn đó. Bản sao trong seed **không có bước synonym** và dùng danh sách stopword ngắn hơn (29 từ thay vì 60). Nghĩa là dữ liệu seed sinh ra không giống hệt dữ liệu hệ thống thật sinh ra — tài liệu `06` mục 8 đo chênh lệch cụ thể. Hai bản có thể trôi xa nhau theo thời gian mà không ai nhận ra, vì không có test nào so chúng.

Cách sửa khi nào thấy đáng: thêm `vite-tsconfig-paths` cho `tsx` (gói đã có trong `devDependencies`), hoặc đơn giản hơn, đổi `seed.ts` sang import `text-vi.ts` bằng đường dẫn tương đối — file đó không có `server-only` nên import được ngay.

### Bảng quyết định

| Tình huống | Nhãn |
|---|---|
| Component có `useState` hoặc `useEffect` | `'use client'` |
| Component có `onClick` viết bằng JS | `'use client'` |
| Component chỉ có `<form action={serverAction}>` | không nhãn |
| Component chỉ nhận props và render | không nhãn |
| Hàm mutation gọi từ client | `'use server'` ở đầu file trong `actions/` |
| Module chạm `db`, secret, hoặc filesystem | `import 'server-only'` |
| Hàm thuần, cần chạy được cả ở seed và test | không nhãn |
| Hằng số config đọc từ cả hai phía | không nhãn, và **không chứa secret** |

## 6. Comment

Quy ước ở đây rõ hơn phần lớn dự án, và nó nhất quán trong toàn bộ codebase.

### Block comment ở đầu mỗi file

Bốn phần, theo thứ tự: đường dẫn file, file này làm gì, **quyết định thiết kế đáng chú ý và lý do**, và giới hạn đã biết.

Phần thứ ba là phần quan trọng nhất. Đây không phải chỗ mô tả code làm gì — code đã nói điều đó. Đây là chỗ ghi lại **vì sao** nó làm như vậy, thứ mà code không nói được.

Mẫu tốt nhất trong dự án là `lib/rate-limit.ts`. Sau khi mô tả thuật toán, nó dành một đoạn nguyên vẹn cho phần đánh đổi, viết hoa hai chữ "ĐÁNH ĐỔI" để không ai lướt qua:

> ĐÁNH ĐỔI cần nói rõ: bộ đếm nằm trong RAM của một tiến trình. Khi deploy lên Vercel với nhiều instance, mỗi instance đếm riêng, nên hạn mức thực tế bằng hạn mức nhân số instance. Với quy mô một trường học thì chấp nhận được, và nó chặn được đúng thứ cần chặn: một người bấm gửi form hai mươi lần.

`bus.ts` làm tương tự với chữ "GIỚI HẠN". Cách viết này khiến người đọc sáu tháng sau không phải tự khám phá lại một hạn chế đã biết, rồi tưởng đó là bug.

### Comment giữa code

Chỉ khi một dòng làm điều mà đọc thẳng không hiểu được. Ba mẫu tốt:

```typescript
// So sánh hash kể cả khi không tìm thấy user, để thời gian phản hồi
// không tiết lộ email nào có trong hệ thống.
const hash = user?.passwordHash ?? '$2a$12$invalid...'
```

```typescript
// Toạ độ lưu theo phần trăm khung bản đồ (0..100), nên khoảng cách tối đa
// trên đường chéo là khoảng 141.
const distance = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY)
```

```typescript
// Cặp đã bị người dùng bác bỏ thì không hồi sinh nó.
if (existing.status === 'REJECTED') continue
```

Cả ba đều trả lời câu hỏi "vì sao" chứ không lặp lại "cái gì".

### JSDoc một dòng

Mỗi hàm export có một dòng JSDoc mô tả mục đích. Ngắn — một câu là đủ:

```typescript
/** Bắt buộc có role từ `minimum` trở lên theo thang ROLE_RANK. */
export async function requireRole(minimum: Role): Promise<SessionUser> {
```

Với hàm phức tạp thì JSDoc dài hơn và giải thích cả ràng buộc. Ví dụ ở `scoreMatch`:

```typescript
/**
 * Chấm điểm một cặp (tin mất, tin nhặt được).
 *
 * Thứ tự tham số có ý nghĩa: `lost` phải là tin LOST và `found` phải là tin
 * FOUND, vì thành phần `time` giả định chiều thời gian đúng như vậy.
 */
```

Dòng thứ hai là thứ mà chữ ký hàm không nói được, và cũng là thứ mà một người gọi sai sẽ mất nửa giờ để tìm ra.

### Ba loại comment bị cấm

Không lặp lại code: `// tăng i lên 1`. Không comment code chết — xoá đi, git nhớ hộ. Không `// TODO` không có ngày và không có người chịu trách nhiệm; nợ kỹ thuật đã biết thì ghi vào block comment đầu file dưới mục "giới hạn", nơi người ta thật sự đọc.

## 7. Quy ước commit

Định dạng Conventional Commits:

```
<type>(<scope>): <mô tả ngắn bằng tiếng Việt, không viết hoa, không chấm cuối>

<thân bài, nếu cần: vì sao, không phải cái gì>
```

| Type | Dùng khi |
|---|---|
| `feat` | Thêm tính năng người dùng thấy được |
| `fix` | Sửa lỗi |
| `refactor` | Đổi cấu trúc, hành vi giữ nguyên |
| `perf` | Cải thiện tốc độ |
| `docs` | Chỉ đụng `docs/` hoặc comment |
| `test` | Thêm hoặc sửa test |
| `chore` | Dependency, cấu hình, script |
| `style` | Format, không đổi logic |
| `db` | Đổi schema hoặc migration |

`scope` là tên thư mục hoặc tên module: `matching`, `claims`, `auth`, `upload`, `schema`, `ui`.

Ví dụ:

```
feat(matching): thêm nhóm synonym cho đồ thể thao

fix(claims): chặn duyệt hai yêu cầu cho cùng một món đồ

Trước đây approveClaim chỉ cập nhật yêu cầu được duyệt, các yêu cầu
khác vẫn ở PENDING. Nếu giám thị mở tab khác và duyệt tiếp thì hai
người cùng có mã bàn giao cho một món.

db(schema): thêm index (itemId, status) cho claims
```

Bốn quy tắc bổ sung:

**Migration đi cùng thay đổi schema trong một commit.** Tách ra thì có một commit trong lịch sử mà `schema.prisma` không khớp `migrations/`, và ai checkout đúng commit đó sẽ không chạy được.

**Không commit `.env`.** `.gitignore` đã có, nhưng nhắc lại vì đây là lỗi tốn kém nhất khi xảy ra.

**Không commit `src/generated/`.** Nó được sinh ra bởi `postinstall`.

**Thân bài giải thích "vì sao", không giải thích "cái gì".** Cái gì đã nằm trong diff.

## 8. Chạy lint, typecheck, test

### Có sẵn và chạy được ngay

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # eslint .
npm run format        # prettier --write .
npm test              # vitest run
npm run test:cov      # vitest run --coverage
npm run build         # prisma generate && next build
```

`tsconfig.json` bật `strict: true`. Đáng chú ý là `noUncheckedIndexedAccess` đang để `false` — nghĩa là `array[0]` có kiểu `T` chứ không phải `T | undefined`. Đây là lý do code viết được `rows[take - 1]!.id` với dấu `!` mà TypeScript không phàn nàn. Đánh đổi: gọn hơn khi viết, nhưng mất một lớp bảo vệ chống truy cập ngoài mảng.

`eslint.config.mjs` dùng flat config, mở rộng từ `next/core-web-vitals` và `next/typescript`, bỏ qua `.next/`, `node_modules/`, `src/generated/`, `coverage/`, `playwright-report/`. Hai rule được nới thành `warn` thay vì `error`: `@typescript-eslint/no-unused-vars` (bỏ qua tên bắt đầu bằng `_`, nên `_prevState` trong mọi Server Action không bị báo) và `@typescript-eslint/no-explicit-any`.

Prettier: không dấu chấm phẩy, nháy đơn, 100 cột, dấu phẩy cuối ở mọi chỗ, và `prettier-plugin-tailwindcss` sắp lại thứ tự class Tailwind.

### Đã có gì, còn thiếu gì

`vitest.config.ts` và `tests/setup.ts` đã có. Hai chi tiết trong đó đáng học lại khi viết test mới. Thứ nhất, `projects` chia bộ test làm hai nhóm — nhóm `unit` chạy trong `node`, nhóm `components` chạy trong `jsdom` — nên chỉ component React mới trả giá cho môi trường DOM giả. Đây là API của Vitest 4; bản trước dùng `environmentMatchGlobs`, và đổi sang tên mới là một trong những việc phải làm khi nâng version. Thứ hai, `tests/setup.ts` đặt `process.env.TZ = 'Asia/Ho_Chi_Minh'`, để test định dạng ngày không đổi kết quả theo máy chạy nó.

Có **sáu** file test đơn vị với tổng 142 test — `text-vi` 31, `validation` 43, `score` 20, `format` 20, `rate-limit` 10, `components/ui` 21 — và **ba** file e2e với 28 test. `vitest.config.ts` dùng `projects` để chạy hàm thuần trên `node` và component trên `jsdom`; đây là API thay cho `environmentMatchGlobs` mà Vitest 4 đã bỏ.

### Ba file test nên viết tiếp

Xếp theo tỷ lệ giá trị trên công sức.

**`tests/score.test.ts` — quan trọng nhất, và đã viết.** `scoreMatch` là hàm thuần, đồng bộ, không chạm database. Bảng ở tài liệu `06` mục 8 cho sẵn các bộ dữ liệu vào và kết quả kỳ vọng, và chúng thành bộ kiểm tra hồi quy cho mọi lần chỉnh trọng số về sau — nếu một ngày ai đó đổi `MATCH_WEIGHTS` mà không hiểu hết hệ quả, những test này gãy trước khi người dùng thấy gì. File có 20 test, phủ cả hai chốt chặn cứng và cả việc chuẩn hoá lại trọng số khi một thành phần không áp dụng được.

**`tests/validation.test.ts`.** Kiểm `phoneSchema` chấp nhận `'0912 345 678'` sau khi bỏ khoảng trắng và từ chối `'091234567'`; `occurredAtSchema` từ chối ngày trong tương lai; `itemSchema` chọn đúng nhánh union theo `kind`; `zodFieldErrors` gom lỗi cấp form vào khoá `_form`.

**`tests/ids.test.ts`.** Kiểm `formatPublicId('LOST', 7)` ra `'L007'`; `parsePublicId` là phép nghịch của nó; và `newQrCode()` không bao giờ chứa `0`, `O`, `1`, `I` — bất biến quan trọng vì mã QR sẽ có người gõ tay.

Hai module còn lại đáng test nhưng cần dựng thêm: `rate-limit.ts` cần điều khiển được thời gian bằng `vi.useFakeTimers()`, và tầng service cần một database thật nên thuộc nhóm integration test. `format.ts` thì đã dễ hơn nhờ `TZ` cố định trong setup, cộng với việc `formatRelative` nhận tham số `now` — comment trong file ghi rõ *"không có nó thì test sẽ hỏng vào lúc nửa đêm"*.

### Chưa có CI

Không có `.github/workflows/`. Khi thêm, thứ tự chạy nên là `npm ci` → `npx prisma generate` → `npm run typecheck` → `npm run lint` → `npm test`. Bước `prisma generate` phải đứng trước typecheck, vì `src/generated/` không nằm trong git và không có nó thì hàng trăm lỗi import sẽ nổ ra.

## 9. Checklist trước khi mở pull request

Tám mục, và ba mục cuối là ba mục hay bị bỏ qua nhất.

**Một, `npm run typecheck` không lỗi.**

**Hai, `npm run lint` không lỗi.**

**Ba, `npm run format` đã chạy.**

**Bốn, nếu đụng `schema.prisma` thì đã có migration đi kèm trong cùng commit.**

**Năm, nếu thêm Server Action thì đã có kiểm quyền ở dòng đầu.** Không có ngoại lệ. Comment đầu `actions/admin.ts` giải thích lý do kể cả với hàm chỉ đọc: *"một hàm chỉ đọc hôm nay có thể thành hàm ghi sau ba tháng, và người sửa nó sẽ không nhớ kiểm tra lại quyền."*

**Sáu, nếu action đổi trạng thái quan trọng thì đã gọi `audit()` với một giá trị `AuditAction` hợp lệ.**

**Bảy, nếu action ghi dữ liệu thì đã `revalidatePath` mọi đường dẫn bị ảnh hưởng.** Sót một đường dẫn thì người dùng thấy dữ liệu cũ và tưởng thao tác thất bại. `handOverAction` với năm lần revalidate là mẫu để đối chiếu.

**Tám, nếu thêm chuỗi hiển thị thì nó là tiếng Việt tự nhiên, không phải bản dịch máy.** Đọc to lên. Câu *"Bạn thao tác hơi nhanh. Thử lại sau 45 giây."* nghe như người nói; câu *"Yêu cầu đã bị từ chối do vượt quá giới hạn tốc độ"* thì không.

# 01 — Tổng quan và yêu cầu

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | LostLink School giải quyết vấn đề gì, cho ai, làm được đến đâu ở bản MVP, và làm sao biết là đã xong |
| Dành cho ai đọc | Người mới vào dự án, thầy cô duyệt đề tài, và bất kỳ ai cần biết ranh giới phạm vi trước khi viết dòng code đầu tiên |
| Nguồn sự thật | `_meta/PROJECT_BRIEF.md` cho phạm vi, và cây file thật trong `app/src/` cho hiện trạng |
| Mốc thời gian của bản chụp | 28/08/2026, bản rà lại khi code đã hoàn thành — hai migration, 31 `page.tsx`, 5 Route Handler, 6 file test đơn vị (142 test) và 3 file test e2e (28 test) |

> Bản đầu của tài liệu này được soạn khi repository mới xong một nửa, nên cột "hiện trạng" ở mục 5 khi đó có nhiều dòng ghi "chưa có". Bản này đã rà lại từng dòng sau khi code hoàn thành: `npm run build` sạch, `tsc --noEmit` sạch, `eslint` sạch, 142 test đơn vị và 28 test e2e đều xanh. Kiểm lại bằng `find src/app -name "page.tsx" | wc -l` và `npx vitest run` trước khi dựa vào nó.

---

## 1. Vấn đề

Một buổi trưa ở căn tin, có người để quên cái bình nước trên bàn. Người dọn bàn thấy, mang xuống văn phòng giám thị, bỏ vào một cái thùng carton dưới gầm bàn. Chủ của cái bình đi tìm ba ngày, hỏi bạn cùng lớp, đăng lên nhóm Facebook của khối, rồi thôi. Cái bình nằm trong thùng carton thêm bốn tháng nữa trước khi bị bỏ đi cùng ba chục món đồ khác.

Không có bước nào trong chuỗi đó là lỗi của ai. Người nhặt được đã làm đúng. Giám thị đã nhận và cất. Người mất đã đi tìm. Vấn đề nằm ở chỗ không có kênh nào nối được ba người đó lại với nhau, và cái giá của việc không nối được là toàn bộ chuỗi hành vi tử tế phía trước trở thành vô ích.

Ba nguyên nhân cụ thể, quan sát được ở mọi trường THCS và THPT:

Thứ nhất, **thông tin nằm ở nơi không ai tra được**. Người nhặt biết mình đang giữ cái gì; người mất biết mình đang tìm cái gì. Hai mẩu thông tin đó nằm ở hai cái đầu khác nhau và không bao giờ gặp nhau, trừ khi có một người thứ ba tình cờ nghe được cả hai.

Thứ hai, **kênh hiện có không đáng tin**. Nhóm chat của lớp có tin nhắn báo mất, nhưng nó trôi sau nửa ngày. Bảng tin ở sảnh có giấy dán, nhưng chỉ ai đi ngang mới đọc. Loa phát thanh đọc một lần vào giờ ra chơi, nghe được thì nghe.

Thứ ba, **không có bước xác minh nào**. Ai cũng nhận được món đồ đang treo trên bảng tin, chỉ cần đến sớm và mô tả trúng cái mà tờ giấy đã ghi sẵn. Vì vậy nhiều giám thị chọn cách an toàn nhất: không công bố gì cả, để đồ trong thùng, ai hỏi thì lục.

LostLink School nhắm đúng ba nguyên nhân đó. Thông tin được đưa vào một chỗ có cấu trúc và tra được. Việc ghép nối do máy chủ động làm chứ không chờ con người tình cờ. Và bước trao đồ có một quy trình xác minh mà người ngoài không đi tắt qua được.

## 2. Đối tượng người dùng

Hệ thống có bốn role — vai trò, quyết định người đó thấy gì và làm được gì. Bốn giá trị này nằm ở enum `Role` trong `prisma/schema.prisma`, và thứ tự quyền của chúng được định nghĩa ở `ROLE_RANK` trong `src/config/taxonomy.ts`.

| Role | Ai | Thang quyền (`ROLE_RANK`) |
|---|---|---|
| `STUDENT` | Học sinh — chiếm gần hết số tài khoản | 0 |
| `TEACHER` | Giáo viên, giáo viên chủ nhiệm | 1 |
| `SUPERVISOR` | Giám thị, người trực tiếp giữ và trao đồ | 2 |
| `ADMIN` | Quản trị hệ thống, thường là một thầy cô phụ trách CNTT | 3 |

Thang quyền là bao hàm: `requireRole('SUPERVISOR')` trong `src/server/session.ts` cho `ADMIN` đi qua, vì `ROLE_RANK['ADMIN']` là 3 và lớn hơn 2. Cách này giúp không phải viết lại danh sách role ở mỗi chỗ kiểm tra, nhưng nó cũng có nghĩa là mọi quyền đều xếp trên một trục thẳng — hệ thống không mô tả được kiểu quyền "giáo viên chủ nhiệm lớp 12A1 xem được tin của lớp mình nhưng không xem được lớp khác". Đây là đánh đổi có chủ đích, và mục 6 nói rõ vì sao.

Một nhóm người dùng thứ năm không có tài khoản: **khách vãng lai**. Trang danh sách tin, trang chi tiết, trang bản đồ và phiếu khảo sát đều mở cho người chưa đăng nhập. `createItemAction` trong `src/server/actions/items.ts` gọi `getCurrentUser()` chứ không gọi `requireUser()`, nên đăng tin không bắt buộc phải có tài khoản; khi đó `reporterId` là `null` và rate limit tính theo IP thay vì theo userId. Ngược lại, `createClaimAction` mở đầu bằng `requireUser()` — muốn nhận lại đồ thì phải có danh tính.

## 3. User story

Bảng dưới đây là danh sách tra cứu, không phải danh sách việc cần làm. Cột cuối trỏ tới chỗ trong code đã hiện thực hoá story đó, hoặc ghi rõ phần còn thiếu.

| # | Là… | tôi muốn… | để… | Hiện trạng trong code |
|---|---|---|---|---|
| 1 | học sinh vừa mất đồ | mô tả món đồ bằng lời của mình, kèm ảnh và nơi mất | không phải nhớ đúng thuật ngữ nào cả | `lostItemSchema` trong `src/lib/validation.ts`, `createItemAction`, `(app)/bao-mat/page.tsx` |
| 2 | học sinh nhặt được đồ | báo lại trong dưới một phút, ngay tại chỗ | không phải đi bộ xuống văn phòng giữa giờ ra chơi | `foundItemSchema`, `(app)/bao-nhat/`, `q/[code]/page.tsx`, `components/qr/qr-scanner.tsx` |
| 3 | học sinh nhặt được đồ | ghi rõ mình đang giữ hay đã nộp văn phòng | người tìm biết phải đến đâu | `StorageState` (`WITH_FINDER` / `AT_OFFICE` / `RETURNED`), field `Item.storageState` |
| 4 | học sinh vừa mất đồ | được hệ thống báo khi có tin nhặt được giống món của mình | không phải mở web kiểm tra mỗi giờ | `runMatching` trong `engine.ts` gọi `notify` với type `MATCH_SUGGESTED` |
| 5 | học sinh vừa mất đồ | hiểu vì sao hệ thống nghĩ hai tin này là một | tin vào gợi ý thay vì bấm bừa | `MatchScore.components[].reason` và `highlights` trong `score.ts` |
| 6 | học sinh | tìm theo loại đồ, màu, nơi mất, khoảng thời gian | thu hẹp từ 200 tin xuống còn 5 | `itemFilterSchema` và `listItems` trong `services/items.ts` |
| 7 | học sinh | nhận lại đồ của mình mà không phải chứng minh bằng miệng | không bị người khác nhận mất | `createClaim` trong `services/claims.ts`, câu hỏi từ `buildVerificationQuestions` |
| 8 | giám thị | xem câu trả lời xác minh rồi mới duyệt | không trao nhầm đồ | `approveClaim` / `rejectClaim`, action `decideClaimAction` |
| 9 | giám thị | có một mã bàn giao mà chỉ người được duyệt biết | người đứng cạnh nghe lỏm không nhận thay được | `newHandoverCode()` (6 chữ số) và `handOver` |
| 10 | giám thị | dán mã QR ở mỗi phòng | học sinh quét là form tự điền nơi nhặt | `services/qr.ts`, `/api/qr/[code]/route.ts`, `q/[code]/page.tsx`, trang in `admin/qr/in` |
| 11 | giáo viên chủ nhiệm | biết lớp mình mất đồ ở đâu nhiều nhất | nhắc học sinh đúng chỗ | `getHotspots` trong `services/items.ts` |
| 12 | ban giám hiệu | có file Excel để đưa vào báo cáo học kỳ | không phải chép tay từ màn hình | `/api/export/route.ts`, có BOM cho Excel tiếng Việt |
| 13 | văn phòng Đoàn – Đội | có một bảng vàng ghi tên người trả lại đồ | biến việc tử tế thành thứ nhìn thấy được | `getLeaderboard` và `getClassLeaderboard` trong `services/gamification.ts` |
| 14 | quản trị | biết ai đã làm gì trên hệ thống | trả lời được khi có tranh chấp | `services/audit.ts`, model `AuditLog` |
| 15 | quản trị | đổi ngưỡng gợi ý mà không phải build lại | chỉnh cho hợp với dữ liệu thật của trường | `MATCH_MIN_SCORE` trong `.env`, đọc ở `rules.matchMinScore` |

## 4. Use case chính

Ba luồng dưới đây là xương sống. Mọi thứ còn lại đều phục vụ một trong ba.

### 4.1 Đăng tin và ghép nối tự động

Người dùng điền form, gửi lên. `createItemAction` chạy theo đúng thứ tự sau, và thứ tự này có lý do: rate limit trước tiên để một người bấm gửi hai mươi lần không tạo ra hai mươi lần đọc ghi ảnh; ảnh được lưu trước khi validate phần chữ vì `FormData` giữ file dưới dạng `File` chứ không phải chuỗi và phải tách ra trước khi đưa vào Zod; sau đó validate; sau đó kiểm tra `Location` còn `isActive` không; rồi mới ghi row.

Ngay sau khi ghi xong, `runMatching(item.id)` chạy **đồng bộ, trong cùng request**. Đây là một quyết định đáng chú ý và comment trong code nói thẳng lý do: người vừa đăng tin muốn thấy gợi ý ở màn hình kế tiếp, và với quy mô một trường học thì vài chục phép chấm điểm chỉ mất vài chục mili giây. Đổi lại, thời gian phản hồi của việc đăng tin gắn với chi phí ghép nối; nếu số tin lên tới hàng chục nghìn, chỗ này là thứ đầu tiên phải tách sang job nền.

### 4.2 Nhận lại đồ

Máy trạng thái nằm ở `ALLOWED_TRANSITIONS` trong `src/server/services/claims.ts`. Từ `PENDING`, một yêu cầu đi được sang `VERIFYING`, `APPROVED`, `REJECTED` hoặc `CANCELLED`. Từ `VERIFYING` bỏ mất `VERIFYING` (không quay lại chính nó). `APPROVED` chỉ đi được sang `HANDED_OVER` hoặc `CANCELLED`. Ba trạng thái `REJECTED`, `HANDED_OVER`, `CANCELLED` là điểm cuối, mảng của chúng rỗng.

Điểm cần nhớ: chỉ `HANDED_OVER` mới làm `Item` chuyển sang `RETURNED` và mới cộng điểm. Duyệt (`APPROVED`) chưa đủ. Giữa duyệt và bàn giao còn một bước nữa — mã 6 chữ số mà `approveClaim` sinh ra và gửi cho người nhận qua thông báo, người nhận đọc lại cho giám thị, giám thị gõ vào `handOverAction`. Nếu mã không khớp, `handOver` ném `ClaimError` và không có gì thay đổi.

`approveClaim` còn làm một việc trong cùng một `$transaction`: từ chối mọi yêu cầu khác đang `PENDING` hoặc `VERIFYING` cho cùng món đồ, với lý do ghi sẵn là "Một yêu cầu khác đã được duyệt cho món đồ này." Một món đồ chỉ có một chủ, và để hai yêu cầu cùng ở trạng thái đã duyệt là mở đường cho việc trao nhầm.

### 4.3 Quét QR tại chỗ

Mỗi `Location` có một hoặc nhiều `QrCode`. Mã là 8 ký tự lấy từ bảng chữ cái `23456789ABCDEFGHJKMNPQRSTUVWXYZ` trong `src/lib/ids.ts` — bỏ hẳn `0`, `O`, `1`, `I`, `l` vì tờ giấy dán tường sẽ có người gõ tay khi camera hỏng. Mã trỏ tới URL `{siteConfig.url}/q/{code}`, không nhúng dữ liệu vào chính mã: đổi tên phòng thì không phải in lại giấy.

`resolveQrCode` tăng `scanCount` và ghi `lastScannedAt` mỗi lần có người quét, nên sau một học kỳ nhà trường biết được mã nào thật sự được dùng và mã nào chỉ dán cho có.

## 5. Phạm vi MVP và bản đầy đủ

Tầng dữ liệu, tầng nghiệp vụ và tầng Server Action đã đủ, và tầng trang đã phủ gần hết: 31 `page.tsx`, trong đó chín trang thuộc khu admin. Bảng dưới nói rõ ranh giới còn lại, vì nhầm lẫn giữa "đã thiết kế" và "đã chạy được" là cách nhanh nhất để một dự án trượt tiến độ.

| Hạng mục | MVP | Bản đầy đủ | Hiện trạng ngày 28/08/2026 |
|---|---|---|---|
| Schema và migration | Có | Có | Xong — 18 model, 11 enum, migration `init` đã chạy |
| Seed dữ liệu | Có | Có | Xong — 30 vị trí, 12 lớp, 24 người dùng, 60 tin (29 viết tay + khoảng 33 sinh máy), 20 gợi ý ghép nối, 8 huy hiệu, ảnh minh hoạ sinh bằng `prisma/seed-images.ts` |
| Đăng nhập email/mật khẩu | Có | Có | Xong — `auth.ts` và `(auth)/dang-nhap`, `(auth)/dang-ky` |
| Đăng nhập Google | Có | Có | Cấu hình xong ở `server/auth.config.ts`; cần điền `AUTH_GOOGLE_ID` |
| Chặn route ở biên | Có | Có | Xong — `src/proxy.ts`. Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts`; file gọi `authorized` và đặt CSP theo từng request |
| Báo mất, báo nhặt | Có | Có | Xong — `(app)/bao-mat`, `(app)/bao-nhat`, `components/forms/report-form.tsx` |
| Upload ảnh | Có | Có | Xong — `services/upload.ts` kiểm kích thước, kiểm magic number, tự đặt tên, rồi giải mã lại bằng `sharp` để gỡ EXIF và sinh `blurDataUrl`. Driver `blob` chưa chạy thử trên Vercel |
| Matching engine | Có | Có | Xong — `score.ts` và `engine.ts` |
| Danh sách, tìm kiếm, cursor | Có | Có | Xong — `(app)/tin`, `item-feed.tsx`, `item-filters.tsx`, `/api/items` |
| Trang chi tiết + gợi ý | Có | Có | Xong — `(app)/tin/[id]`, `match-list.tsx` |
| Luồng claim | Có | Có | Xong — `claim-dialog.tsx`, `admin/claims/[id]`, `(app)/toi/yeu-cau/[id]` |
| QR sinh mã, quét, `/q/[code]` | Có | Có | Xong — `quet-qr`, `q/[code]`, `admin/qr`, và trang in `admin/qr/in` |
| Thông báo in-app + SSE | Có | Có | Xong — bus, notify, `/api/notifications/stream`, `NotificationBell`, `(app)/thong-bao` |
| Email | Có | Có | `channels.ts` xong; không cấu hình SMTP thì log ra console |
| Telegram | Không | Có | Code xong + `telegram-link-form.tsx`; chờ `TELEGRAM_BOT_TOKEN` |
| Bản đồ SVG + heatmap | Không | Có | Xong — `getHotspots`, `components/map/campus-map.tsx`, `(app)/ban-do` |
| Thống kê và biểu đồ | Không | Có | Xong — `(app)/thong-ke`, `components/charts/`, `config/chart-palette.ts` |
| Xuất CSV | Có | Có | `/api/export` xong, có BOM |
| Bảng vàng và huy hiệu | Không | Có | Xong — `(app)/bang-vang`, 8 badge trong seed |
| Khu admin | Một phần | Có | Xong — đủ chín mục của `adminNav`: tổng quan, items, matches, claims (+`[id]`), locations, qr (+`in`), users, survey, audit |
| i18n vi/en | Không | Có | **Chưa làm, có chủ đích.** `src/i18n/` là thư mục rỗng. `siteConfig.locales` đã khai `['vi','en']` và `User.locale` đã có trong schema, nên phần chuẩn bị đã xong; phần dịch thì chưa |
| Dark mode | Có | Có | Xong — `next-themes` + biến ngữ nghĩa trong `globals.css` |
| PWA | Không | Có | Xong — `src/app/manifest.ts` sinh manifest, và `public/` có đủ `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-icon.png`, `favicon.png` |
| Rate limit | Có | Có | Xong, bản in-memory. Xem mục 6 về giới hạn |
| Audit log | Có | Có | Xong — 17 giá trị `AuditAction`, trang đọc ở `admin/audit` |
| Test unit | Có | Có | Xong — 142 test trong 6 file: `text-vi` 31, `validation` 43, `score` 20, `format` 20, `rate-limit` 10, `components/ui` 21. `vitest.config.ts` dùng `projects` (Vitest 4 đã bỏ `environmentMatchGlobs`) để chạy hàm thuần trên `node` và component trên `jsdom` |
| Test e2e | Không | Có | Xong — 28 test trong 3 file: `01-cong-khai` cho trang công khai, `02-bao-tin` cho luồng đăng tin, `03-quy-trinh-tra-do` cho cả vòng đời trả đồ từ lúc báo nhặt tới lúc `RETURNED` |

## 6. Tiêu chí nghiệm thu

Một tiêu chí chỉ dùng được khi đo được bằng một phép thử cụ thể, cho ra một con số hoặc một câu trả lời có/không. Dưới đây là danh sách đó. Cột "cách đo" phải chạy được bởi người không viết code.

| # | Tiêu chí | Ngưỡng | Cách đo |
|---|---|---|---|
| 1 | Dựng lại từ đầu trên máy trống | Chạy được sau đúng một lệnh | `npm run setup` trên máy chưa từng chạy dự án, kết thúc bằng dòng "Seed xong." |
| 2 | Kiểm kiểu | Không lỗi | `npm run typecheck` trả về mã 0 |
| 3 | Lint | Không lỗi (warning được phép) | `npm run lint` |
| 4 | Ghép nối đúng với cặp đã thiết kế | 5/5 cặp trong `seed.ts` được sinh ra `MatchCandidate` với `score >= 0.42` | Sau `npm run db:seed`, đếm row trong `match_candidates` giữa các cặp đó |
| 5 | Điểm của cặp khớp cao | `>= 0.75` cho cặp 1 và cặp 2 | Tính lại bằng `scoreMatch` — xem tài liệu `06` mục 8 |
| 6 | Ghép nối không nhận nhầm | Cặp "bình nước" và "dây sạc type-C" phải dưới ngưỡng | `scoreMatch` cho ra `0.0533`, dưới `MATCH_MIN_SCORE` 0.42 |
| 7 | Chấm điểm giải thích được | Mỗi `MatchCandidate.breakdown` có đủ 6 `components`, mỗi cái có `reason` không rỗng | Đọc cột `breakdown` của một row bất kỳ |
| 8 | Không trao đồ được nếu thiếu mã | `handOver` với mã sai ném `ClaimError` | Gọi `handOverAction` với mã `000000` trên một claim đã duyệt |
| 9 | Một món đồ chỉ có một yêu cầu được duyệt | Sau `approveClaim`, mọi claim khác của cùng `itemId` chuyển sang `REJECTED` | Tạo hai claim, duyệt một, đọc lại trạng thái claim kia |
| 10 | Upload chặn được file giả dạng | File `.jpg` nhưng nội dung là text bị từ chối | Đổi tên một file `.txt` thành `.jpg` rồi gửi qua form |
| 11 | Rate limit chặn được | Lần gọi thứ 11 của `createItem` trong một giờ trả về `ok: false` | Gọi action 11 lần từ cùng một identity |
| 12 | Mọi hành động đổi trạng thái đều có log | 17 giá trị `AuditAction` đều xuất hiện được | Chạy qua các luồng, `SELECT DISTINCT action FROM audit_logs` |
| 13 | Thông báo tới được tab đang mở | Dưới 2 giây từ lúc `notify` tới lúc chuông rung | Mở hai trình duyệt, một bên tạo tin khớp |
| 14 | CSV mở được bằng Excel tiếng Việt | Không có ký tự rác | Tải `/api/export`, mở bằng Excel trên Windows |
| 15 | Tương phản màu | Đạt WCAG AA | Kiểm bằng axe DevTools trên trang bất kỳ khi đã có trang |
| 16 | Dùng được bằng bàn phím | Đi hết một luồng bằng Tab và Enter, vòng focus luôn nhìn thấy | Thử tay; `:focus-visible` đã khai ở `globals.css` |
| 17 | Tôn trọng cài đặt giảm chuyển động | Bật `prefers-reduced-motion` thì animation tắt | DevTools → Rendering → Emulate CSS media feature |

Bốn tiêu chí trong bảng — số 4, 5, 6 và 7 — chỉ đo được nhờ có `seed.ts`. Đây là lý do file seed không phải chuyện phụ: không có dữ liệu cố định thì không có phép thử nào cho matching engine, và một engine không đo được là một engine không sửa được.

## 7. Những gì đã cố ý bỏ ra ngoài

Mỗi mục dưới đây là một quyết định loại trừ, kèm lý do. Ghi lại chúng quan trọng ngang với ghi lại những gì đã làm, vì người đọc sau này sẽ hỏi "sao không làm luôn" và câu trả lời phải có sẵn.

**Không có phân quyền theo lớp.** `ROLE_RANK` là một trục thẳng bốn bậc. Giáo viên chủ nhiệm lớp 12A1 không có quyền riêng trên tin của lớp mình. Lý do: phân quyền theo phạm vi cần thêm một tầng kiểm tra ở mọi query đọc, và ở quy mô một trường thì lợi ích không bù được rủi ro viết sai. Model `SchoolClass` đã có field `homeroomTeacherId` nên khi cần thì dữ liệu đã sẵn; chỉ tầng kiểm tra là chưa có.

**Không có thư viện realtime.** SSE thay cho WebSocket. Thông báo chỉ đi một chiều từ server xuống client, mà WebSocket giải quyết bài toán hai chiều — ở đây không có bài toán đó. `bus.ts` nói rõ giới hạn của lựa chọn này: bus nằm trong RAM một tiến trình, nên trên Vercel nhiều instance thì thông báo phát ở instance A không tới client nối vào instance B. `NotificationBell` bù bằng một vòng poll 60 giây.

**Không có Redis.** `rate-limit.ts` đếm trong bộ nhớ. Hạn mức thực tế khi chạy nhiều instance bằng hạn mức nhân số instance. Interface `RateLimitStore` được để lại chính vì lý do này: thay `MemoryStore` bằng bản Redis không phải sửa chỗ gọi.

**Không có tRPC, không có REST API riêng cho mutation.** Server Action là mặc định. Chỉ hai chỗ dùng Route Handler và cả hai đều có lý do viết trong file: `/api/items` là GET có cache cho cuộn vô hạn, `/api/export` trả về file đính kèm — hai thứ mà Server Action, vốn luôn là POST và không cache được, không làm được.

**Không tự viết dropdown và dialog.** `radix-ui` lo phần bẫy focus, đóng bằng Escape, di chuyển bằng phím mũi tên, trả focus về nút khi đóng, tự lật khi hết chỗ. Comment ở đầu `user-menu.tsx` liệt kê đúng sáu hành vi đó và kết luận rằng tự viết đủ sáu thứ tốn công hơn học một thư viện.

**Không có thanh toán, không có tính phí, không có đăng ký từ ngoài trường.** Hệ thống chạy trong một trường, người dùng là người của trường đó.

**Không lưu ảnh gốc kích thước lớn.** `rules.maxImageBytes` là 6 MB và `rules.maxImagesPerItem` là 5. Chưa có bước resize phía server — ảnh được ghi nguyên trạng. Đây là nợ kỹ thuật đã biết, không phải là một quyết định loại trừ; xem mục 9 tài liệu `07`.

**Không có xác minh email khi đăng ký.** Model `VerificationToken` có sẵn theo yêu cầu của Auth.js adapter, và `newToken()` trong `ids.ts` đã viết, nhưng chưa có luồng nào gọi tới. Với môi trường trường học, nơi tài khoản do nhà trường phát hoặc do học sinh tự tạo bằng email của trường, bước này chưa cần thiết ở MVP.

**Không có xoá tài khoản theo yêu cầu người dùng.** `toggleUserActiveAction` khoá được tài khoản, nhưng không có luồng xoá dữ liệu cá nhân. Với dữ liệu của trẻ vị thành niên thì đây là một thiếu sót cần bù trước khi chạy thật; tài liệu `07` xếp nó vào danh sách bắt buộc.

## 8. Chỗ code và brief nói khác nhau

Phần này ghi lại những chỗ `_meta/PROJECT_BRIEF.md` và code thật không khớp. Theo quy ước ở đầu brief, brief thắng khi có mâu thuẫn — nhưng ở đây code đã chạy, nên chỗ cần sửa là brief.

Về **đường dẫn**: brief mô tả nhóm route `(app)/` chứa `feed` và `item`. Code dùng `/tin` cho cả hai (`mainNav` trong `site.ts`, `revalidatePath('/tin')` ở khắp các action, `href={/tin/${item.publicId}}` trong `item-card.tsx`). Brief ghi `onboarding`; code dùng `/chao-mung` (`authConfig.pages.newUser`). Brief không nhắc `/thong-bao` và `/quet-qr`, cả hai đều được link tới từ code.

Về **domain model**: brief liệt kê `Authenticator` trong nhóm Auth.js — schema không có model này. Ngược lại schema có `SystemSetting` mà brief không nhắc, và hiện chưa có dòng code nào đọc hay ghi model đó. Brief cũng không nhắc enum `BadgeTier`, đã có trong schema với bốn giá trị.

Về **vị trí file**: brief đặt `score` trong `src/lib/`. Code đặt nó ở `src/server/matching/score.ts`. Vị trí của code hợp lý hơn — `score.ts` import `MATCH_WEIGHTS` từ config và type `Category` từ Prisma client, nó thuộc về tầng nghiệp vụ chứ không phải tầng tiện ích thuần.

Về **version**: brief ghi Nodemailer 7.x, `package.json` cài 8.0.11. Brief ghi `@zxing/browser` 0.1.x, cài 0.2.1. Chi tiết đầy đủ ở tài liệu `03` mục 2.

Về **file gốc repository**: brief liệt kê `README.md` ở thư mục `app/`. File này đã có, cùng với một `README.md` ở gốc dự án trỏ sang `app/`, `docs/` và `book/`.

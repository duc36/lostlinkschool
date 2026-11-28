# LostLink School

Hệ thống kết nối người mất đồ và người nhặt được đồ trong trường học.
Báo mất, báo nhặt, quét mã QR tại chỗ, và để hệ thống tự ghép nối hai bên.

> *Nhặt được không còn là chuyện may mắn — Trả lại trở thành điều dễ dàng.*

---

## Chạy trên máy của bạn trong bốn lệnh

Cần có sẵn: **Node.js 20 trở lên**, **Docker Desktop** đang chạy, và **Git**.

```bash
# chạy trong thư mục lostlink-school/
cp .env.example .env      # 1. tạo file cấu hình
npm install               # 2. cài thư viện
npm run setup             # 3. dựng database, chạy migration, nạp dữ liệu mẫu
npm run dev               # 4. mở http://localhost:3000
```

`npm run setup` gộp bốn việc: bật Postgres bằng Docker, sinh Prisma Client, chạy
migration, rồi nạp dữ liệu mẫu. Chạy xong nó in ra danh sách tài khoản dùng thử.

### Tài khoản dùng thử

Mật khẩu chung: `lostlink123`

| Email | Quyền | Dùng để xem gì |
|---|---|---|
| `duc@lostlink.school` | Học sinh | Đăng tin, gửi yêu cầu nhận đồ, trang cá nhân |
| `hs01@lostlink.school` … `hs20@` | Học sinh | Nhiều tài khoản để thử luồng hai người |
| `gvcn@lostlink.school` | Giáo viên | Theo dõi lớp |
| `giamthi@lostlink.school` | Giám thị | Khu quản trị, duyệt yêu cầu, bàn giao đồ |
| `admin@lostlink.school` | Quản trị | Thêm cả phân quyền người dùng |

Dữ liệu mẫu có sẵn năm cặp mất–nhặt được thiết kế để matching engine tìm ra.
Mở `/tin/L002` để thấy một cặp khớp 86%.

---

## Hệ thống làm gì

| Nhóm | Tính năng |
|---|---|
| Cho học sinh | Báo mất, báo nhặt được, form năm bước có xem trước, upload ảnh, quét QR tại chỗ |
| Ghép nối | Chuẩn hoá tiếng Việt, chấm điểm sáu thành phần, giải thích được từng điểm |
| Nhận lại đồ | Câu hỏi xác minh sinh từ dữ liệu, giám thị duyệt, mã bàn giao sáu số |
| Thông báo | In-app realtime bằng SSE, email, Telegram bot |
| Khám phá | Danh sách có lọc và cuộn vô hạn, bản đồ điểm nóng, thống kê, bảng vàng trung thực |
| Quản trị | Quản lý tin, ghép nối, yêu cầu nhận đồ, vị trí, mã QR, người dùng, khảo sát, nhật ký |
| Nền tảng | Dark mode, PWA cài được, accessibility AA, rate limit, audit log, xuất CSV |

---

## Công nghệ

| Tầng | Công nghệ |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4, `motion`, Radix UI, lucide-react |
| Ngôn ngữ | TypeScript 5.9 ở chế độ `strict` |
| Database | PostgreSQL 17 qua Prisma 7 với driver adapter `@prisma/adapter-pg` |
| Auth | Auth.js v5 — Google OAuth và email/mật khẩu, bốn role |
| Validation | Zod 4 — một schema, vừa kiểm runtime vừa suy ra type |
| Biểu đồ | Recharts, với bảng màu đã kiểm cho người mù màu |
| Test | Vitest (142 test) và Playwright (28 kịch bản, chạy 56 lượt trên chromium và mobile) |

Ba lựa chọn đáng nói:

- **Server Action thay cho REST API riêng.** Form gọi thẳng hàm trên server, không
  cần viết endpoint rồi viết `fetch` gọi lại nó. Route Handler chỉ còn ở bốn chỗ
  thật sự cần một URL: danh sách JSON cho cuộn vô hạn, luồng SSE, ảnh QR, và xuất CSV.
- **SSE thay cho WebSocket.** Thông báo chỉ đi một chiều từ server xuống. SSE là
  HTTP thường, tự kết nối lại khi rớt mạng, và không cần thư viện ở cả hai đầu.
- **SVG viết tay thay cho thư viện bản đồ.** Đây là sơ đồ mặt bằng một ngôi
  trường, không phải bản đồ Trái Đất — không cần phép chiếu, không cần tile.

---

## Các lệnh

```bash
npm run dev            # chạy ở chế độ phát triển
npm run build          # dựng bản production
npm run start          # chạy bản đã dựng

npm run db:up          # bật Postgres bằng Docker
npm run db:migrate     # tạo và áp dụng migration mới
npm run db:seed        # nạp lại dữ liệu mẫu
npm run db:studio      # mở Prisma Studio để xem database bằng giao diện
npm run db:reset       # xoá sạch và dựng lại từ đầu

npm run typecheck      # kiểm type toàn dự án
npm run lint           # kiểm quy ước code
npm test               # test đơn vị
npm run test:cov       # test kèm báo cáo coverage
npm run e2e            # test end-to-end bằng trình duyệt thật
npm run e2e:ui         # mở giao diện xem lại từng bước test
```

---

## Cấu trúc thư mục

```
lostlink-school/
├── prisma/
│   ├── schema.prisma        18 model, 11 enum, toàn bộ index
│   ├── migrations/          lịch sử thay đổi cấu trúc database
│   ├── seed.ts              dữ liệu mẫu: 30 vị trí, 12 lớp, 24 người, ~62 tin
│   └── seed-images.ts       vẽ ảnh minh hoạ bằng code, không lấy từ mạng
├── src/
│   ├── app/                 Next.js App Router
│   │   ├── (app)/           trang chính: tin, báo mất, báo nhặt, bản đồ, thống kê…
│   │   ├── (auth)/          đăng nhập, đăng ký, hoàn tất hồ sơ
│   │   ├── (marketing)/     bốn trang nội dung tĩnh
│   │   ├── admin/           khu quản trị
│   │   ├── api/             Route Handler
│   │   └── q/[code]/        trang đích khi quét mã QR
│   ├── components/
│   │   ├── ui/              button, card, badge, field — bộ dựng hình cơ bản
│   │   ├── motion/          reveal, aurora, particles, magnetic, counter
│   │   ├── item/ map/ charts/ admin/ forms/ layout/ qr/ home/
│   ├── server/
│   │   ├── actions/         Server Action — nơi client gọi vào
│   │   ├── services/        nghiệp vụ thuần, test được
│   │   ├── matching/        engine ghép nối — score.ts là hàm thuần
│   │   ├── notifications/   bus SSE, email, Telegram
│   │   └── db.ts auth.ts session.ts
│   ├── lib/                 text-vi, validation, format, rate-limit, ids, utils
│   ├── config/              site, taxonomy, chart-palette, static-pages
│   └── proxy.ts             lớp chạy trước mọi request (Next 16 gọi tên này)
├── tests/                   test đơn vị (Vitest)
├── e2e/                     test end-to-end (Playwright)
└── docker-compose.yml
```

---

## Biến môi trường

Chép `.env.example` thành `.env` rồi điền. Chỉ hai biến đầu là bắt buộc.

| Biến | Bắt buộc | Dùng để làm gì |
|---|---|---|
| `DATABASE_URL` | có | Chuỗi kết nối Postgres |
| `AUTH_SECRET` | có | Ký JWT session. Sinh bằng `openssl rand -base64 32` |
| `AUTH_URL` | khi deploy | Địa chỉ thật của trang |
| `NEXT_PUBLIC_APP_URL` | khi deploy | Dùng trong mã QR và link trong email |
| `NEXT_PUBLIC_SCHOOL_NAME` | không | Tên trường hiện trên giao diện |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | không | Bật đăng nhập bằng Google |
| `UPLOAD_DRIVER` | không | `local` (mặc định) hoặc `blob` |
| `BLOB_READ_WRITE_TOKEN` | khi dùng blob | Token Vercel Blob |
| `SMTP_*` | không | Gửi email. Bỏ trống thì email in ra console |
| `TELEGRAM_BOT_TOKEN` | không | Gửi thông báo qua bot |
| `MATCH_MIN_SCORE` | không | Ngưỡng gợi ý ghép nối, mặc định `0.42` |
| `MATCH_MAX_SUGGESTIONS` | không | Số gợi ý tối đa mỗi tin, mặc định `8` |
| `DISABLE_RATE_LIMIT` | không | Chỉ dùng khi chạy test. Không có tác dụng ở production |

---

## Matching engine

Phần đáng đọc nhất của dự án. Bài toán: người mất viết *"bình nước màu xanh"*,
người nhặt viết *"Bình giữ nhiệt xanh dương có sticker con mèo"*. Hai câu đó
phải nhận ra nhau.

Đường đi gồm bốn bước xử lý tiếng Việt (`src/lib/text-vi.ts`) rồi tới bộ chấm
điểm sáu thành phần (`src/server/matching/score.ts`):

| Thành phần | Trọng số |
|---|---|
| Mô tả trùng từ khoá | 0,30 |
| Cùng loại đồ | 0,22 |
| Vị trí gần nhau | 0,15 |
| Cùng màu | 0,13 |
| Thời gian hợp lý | 0,12 |
| Cùng hãng | 0,08 |

Khi một thành phần không đủ dữ liệu để chấm, trọng số của nó **được chia lại**
cho các thành phần còn lại thay vì bị tính 0 điểm — nếu không, một tin viết sơ
sài sẽ bị phạt hai lần.

Toàn bộ bộ chấm điểm là hàm thuần: không đọc database, không async. Nhờ vậy nó
được kiểm bằng 20 test chạy trong vài mili giây.

Chi tiết đầy đủ ở `docs/06-matching-engine.md`.

---

## Tài liệu

| File | Nội dung |
|---|---|
| `docs/01-tong-quan-va-yeu-cau.md` | Vấn đề, user story, use case, tiêu chí nghiệm thu |
| `docs/02-kien-truc-he-thong.md` | Sơ đồ tầng, đường đi một request, trust boundary |
| `docs/03-tech-stack.md` | Từng lựa chọn công nghệ và cái giá của nó |
| `docs/04-thiet-ke-database.md` | ERD, từng model, từng index và lý do |
| `docs/05-api-va-server-actions.md` | Hợp đồng của mọi Server Action và Route Handler |
| `docs/06-matching-engine.md` | Bộ ghép nối, có bảng chấm điểm tay cho ba cặp thật |
| `docs/07-bao-mat.md` | Threat model, OWASP, RBAC, checklist trước khi chạy thật |
| `docs/08-quy-uoc-code.md` | Quy ước đặt tên, cấu trúc, comment, commit |

Cuốn sách hướng dẫn dựng lại toàn bộ hệ thống từ số không nằm ở thư mục `book/`.

---

## Giấy phép

Mã nguồn mở phục vụ mục đích giáo dục.

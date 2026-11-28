# LOSTLINK SCHOOL

Hệ thống kết nối người mất đồ và người nhặt được đồ trong trường học — kèm toàn
bộ tài liệu thiết kế và một cuốn sách hướng dẫn dựng lại nó từ số không.

> *Nhặt được không còn là chuyện may mắn — Trả lại trở thành điều dễ dàng.*

---

## Trong thư mục này có gì

| Thư mục | Nội dung |
|---|---|
| **`app/`** | Toàn bộ mã nguồn hệ thống. Chạy được. Xem `app/README.md` để bắt đầu |
| **`docs/`** | Tám tài liệu thiết kế: kiến trúc, database, API, bảo mật, quy ước code |
| **`book/`** | Cuốn sách 52 chương, ~632.000 từ, hướng dẫn dựng lại toàn bộ hệ thống từ số không |
| **`_meta/`** | Brief dự án, brief văn phong, dàn ý sách, ảnh chụp màn hình |

---

## Chạy hệ thống trong bốn lệnh

Cần có: **Node.js 20 trở lên**, **Docker Desktop** đang chạy, **Git**.

```bash
cd app
cp .env.example .env
npm install
npm run setup
npm run dev
```

Mở `http://localhost:3000`. Đăng nhập bằng `duc@lostlink.school` / `lostlink123`.

Chi tiết đầy đủ ở [`app/README.md`](app/README.md).

---

## Hệ thống làm gì

Trong trường, mỗi tuần có hàng chục món đồ đổi chỗ mà không ai muốn. Phần lớn
không mất hẳn — chúng đang nằm trong cặp của một bạn khác, hoặc trong ngăn kéo
văn phòng giám thị. Thứ thiếu không phải lòng tốt, mà là một chỗ để hai bên tìm
thấy nhau.

| Nhóm | Tính năng |
|---|---|
| Cho học sinh | Báo mất, báo nhặt được, form năm bước có xem trước, upload ảnh, quét QR tại chỗ |
| Ghép nối | Chuẩn hoá tiếng Việt, chấm điểm sáu thành phần, **giải thích được** từng điểm |
| Nhận lại đồ | Câu hỏi xác minh sinh từ dữ liệu, giám thị duyệt, mã bàn giao sáu số |
| Thông báo | In-app realtime bằng SSE, email, Telegram bot |
| Khám phá | Danh sách có lọc và cuộn vô hạn, bản đồ điểm nóng, thống kê, bảng vàng trung thực |
| Quản trị | Tin, ghép nối, yêu cầu nhận đồ, vị trí, mã QR, người dùng, khảo sát, nhật ký |
| Nền tảng | Dark mode, PWA cài được, accessibility AA, rate limit, audit log, xuất CSV |

### Quy mô

| Chỉ số | Con số |
|---|---|
| Dòng mã nguồn | ~23.400 |
| File mã nguồn | 133 |
| Đường dẫn | 36 |
| Model database | 18 |
| Test đơn vị | 142, tất cả xanh |
| Test end-to-end | 28 kịch bản × 2 trình duyệt = 56 lượt, tất cả xanh |
| Tài liệu thiết kế | 8 file, ~37.600 từ |
| Sách hướng dẫn | 62 file — 5 mở đầu, 52 chương, 5 phụ lục, ~632.000 từ |

---

## Tech stack

| Tầng | Công nghệ |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4, `motion`, Radix UI, lucide-react, Recharts |
| Ngôn ngữ | TypeScript 5.9, chế độ `strict` |
| Database | PostgreSQL 17 qua Prisma 7 với driver adapter |
| Auth | Auth.js v5 — Google OAuth và email/mật khẩu, bốn role |
| Validation | Zod 4 — một schema, vừa kiểm runtime vừa suy ra type |
| Test | Vitest 4, Playwright |
| Deploy | Vercel + Neon + Vercel Blob |

---

## Tài liệu thiết kế

| File | Trả lời câu hỏi gì |
|---|---|
| [`docs/01-tong-quan-va-yeu-cau.md`](docs/01-tong-quan-va-yeu-cau.md) | Vấn đề là gì, ai dùng, làm sao biết là xong |
| [`docs/02-kien-truc-he-thong.md`](docs/02-kien-truc-he-thong.md) | Hệ thống chia thành mấy tầng, một request đi qua đâu |
| [`docs/03-tech-stack.md`](docs/03-tech-stack.md) | Mỗi lựa chọn công nghệ và cái giá của nó |
| [`docs/04-thiet-ke-database.md`](docs/04-thiet-ke-database.md) | 18 model, từng field, từng index và lý do |
| [`docs/05-api-va-server-actions.md`](docs/05-api-va-server-actions.md) | Hợp đồng của mọi Server Action và Route Handler |
| [`docs/06-matching-engine.md`](docs/06-matching-engine.md) | Bộ ghép nối, kèm bảng chấm điểm tay cho ba cặp thật |
| [`docs/07-bao-mat.md`](docs/07-bao-mat.md) | Threat model, OWASP, RBAC, checklist trước khi chạy thật |
| [`docs/08-quy-uoc-code.md`](docs/08-quy-uoc-code.md) | Đặt tên, cấu trúc, comment, commit, lint |

---

## Cuốn sách

`book/` chứa **"Dựng LostLink School từ số không"** — 52 chương cộng năm phần
mở đầu và năm phụ lục, viết cho một bạn 18 tuổi chưa từng lập trình.

| Phần | Chương | Nội dung |
|---|---|---|
| Mở đầu | 5 file | Cuốn sách hứa gì, cách đọc, bản đồ 12 tuần, chuẩn bị máy, mục lục |
| **I — Nền tảng** | 1–10 | Terminal, web, Git, HTML, CSS, JavaScript, TypeScript, React, Next.js, database |
| **II — Thiết kế** | 11–16 | Từ đề bài tới đặc tả, kiến trúc, database, API, design system, bảo mật |
| **III — Backend** | 17–24 | Khởi tạo, Postgres, seed, auth, Server Action, upload, bộ ghép nối |
| **IV — Frontend** | 25–33 | Tailwind token, component, chuyển động, layout, landing, feed, form, bản đồ |
| **V — Tính năng** | 34–41 | Luồng trả đồ, QR, SSE, email, gamification, biểu đồ, admin, PWA và accessibility |
| **VI — Triển khai** | 42–48 | Test đơn vị, test e2e, chạy thử, chi phí, deploy, vận hành, đưa vào trường |
| **VII — Prompt** | 49–52 | Vì sao prompt quan trọng, bảy phần, thư viện 22 prompt, khi AI trả sai |
| Phụ lục | A–E | Từ điển thuật ngữ, lệnh terminal, cây thư mục, 41 lỗi thường gặp, hồ sơ STEM |

Mỗi chương mở đầu bằng "sau chương này bạn làm được gì", kết thúc bằng phần tự
kiểm tra, một mục prompt đầy đủ bảy phần, và một mục "nếu bị kẹt".

Mọi khối code trong sách được chép từ file thật trong `app/`, không viết lại từ
trí nhớ.

---

## Ba thứ đáng đọc trước

**Bộ ghép nối tiếng Việt** — `app/src/lib/text-vi.ts` và
`app/src/server/matching/score.ts`. Bài toán: người mất viết *"bình nước màu
xanh"*, người nhặt viết *"bình giữ nhiệt xanh dương có sticker con mèo"*. Hai câu
đó phải nhận ra nhau, và cặp đó được chấm 86%.

**Luồng bàn giao** — `app/src/server/services/claims.ts`. Máy trạng thái sáu bước,
với một mã sáu số mà người nhận đọc và giám thị gõ. Thứ tự đó là chủ đích.

**Bảng màu biểu đồ** — `app/src/config/chart-palette.ts`. Vì sao biểu đồ trong dự
án này không dùng cặp đỏ–xanh lá, và các con số đo được để chứng minh.

---

## Giấy phép

Mã nguồn mở phục vụ mục đích giáo dục.

# LOSTLINK SCHOOL — Project Brief (nguồn sự thật duy nhất)

Mọi lane (code, docs, book) phải bám vào file này. Nếu file khác mâu thuẫn với file này, file này thắng.

## 1. Sản phẩm

**LostLink School** — hệ thống web + QR giúp học sinh báo mất đồ, người nhặt được đăng đồ, hệ thống
tự động ghép nối (match) hai bên và đưa đồ về đúng chủ. Dùng trong trường THCS/THPT Việt Nam.

Slogan: *"Nhặt được không còn là chuyện may mắn — Trả lại trở thành điều dễ dàng."*

Người dùng: học sinh, giáo viên chủ nhiệm, giám thị, văn phòng đoàn–đội, ban quản lý cơ sở vật chất.

## 2. Tech stack (chốt)

| Tầng | Công nghệ | Version |
|---|---|---|
| Framework | Next.js (App Router, Turbopack) | 16.3.x |
| UI runtime | React | 19.2.x |
| Ngôn ngữ | TypeScript (strict) | 5.9.x |
| Styling | Tailwind CSS (CSS-first `@theme`) | 4.3.x |
| Animation | `motion` (Framer Motion) | 13.x |
| Icon | `lucide-react` | 1.x |
| ORM | Prisma | 7.10.x |
| Database | PostgreSQL | 17 (Docker local / Neon prod) |
| Auth | Auth.js (`next-auth@beta`) v5 | 5.0.0-beta.x |
| Validation | Zod | 4.x |
| Form | react-hook-form + `@hookform/resolvers` | 7.x / 5.x |
| Toast | `sonner` | 2.x |
| Chart | `recharts` | 3.x |
| QR encode | `qrcode` | 1.5.x |
| QR decode | `@zxing/browser` + `@zxing/library` | 0.1.x / 0.23.x |
| Password hash | `bcryptjs` | 3.x |
| Test unit | Vitest | 4.x |
| Test e2e | Playwright | 1.6x |
| Realtime | Server-Sent Events (native, không thư viện ngoài) | — |
| Email | Nodemailer (SMTP), console transport khi dev | 7.x |
| Deploy | Vercel + Neon + Vercel Blob | — |

Nguyên tắc: **không thêm dependency nếu platform đã làm được**. SSE thay cho Socket.io. Server Actions
thay cho tRPC. `next/image` thay cho thư viện ảnh.

## 3. Kiến trúc thư mục code (`app/` của repo này = thư mục dự án `lostlink-school`)

```
app/
├── prisma/schema.prisma, seed.ts, migrations/
├── public/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (marketing)/          # landing, gioi-thieu
│   │   ├── (app)/                # feed, bao-mat, bao-nhat, item, ban-do, thong-ke, bang-vang, toi
│   │   ├── (auth)/               # dang-nhap, dang-ky, onboarding
│   │   ├── admin/                # khu quản trị
│   │   ├── q/[code]/             # QR landing
│   │   ├── api/                  # route handlers
│   │   └── layout.tsx, globals.css
│   ├── components/
│   │   ├── ui/                   # primitive: Button, Card, Input, Dialog, ...
│   │   ├── motion/               # Reveal, Magnetic, Aurora, Particles, Counter, ...
│   │   ├── item/  map/  admin/  layout/
│   ├── server/
│   │   ├── actions/              # Server Actions (mutations)
│   │   ├── services/             # nghiệp vụ thuần, test được
│   │   ├── matching/             # engine ghép nối
│   │   ├── notifications/
│   │   └── db.ts, auth.ts, session.ts
│   ├── lib/                      # util thuần: text-vi, score, format, cn, rate-limit
│   ├── types/  hooks/  config/  i18n/
├── tests/  e2e/
└── docker-compose.yml, .env.example, README.md
```

## 4. Domain model (chốt tên)

`User` `SchoolClass` `Location` `QrCode` `Item` `ItemImage` `MatchCandidate` `Claim`
`Notification` `GoodDeed` `Badge` `UserBadge` `AuditLog` `SurveyResponse`
+ Auth.js: `Account` `Session` `VerificationToken` `Authenticator`

Enum: `Role` (STUDENT|TEACHER|SUPERVISOR|ADMIN) · `ItemKind` (LOST|FOUND) ·
`ItemStatus` (DRAFT|ACTIVE|MATCHED|CLAIMED|RETURNED|ARCHIVED|REJECTED) ·
`Category` (14 loại) · `ColorTag` (12 màu) · `LocationType` ·
`MatchStatus` (SUGGESTED|CONFIRMED|REJECTED|EXPIRED) ·
`ClaimStatus` (PENDING|VERIFYING|APPROVED|REJECTED|HANDED_OVER|CANCELLED) ·
`NotificationType` · `StorageState` (WITH_FINDER|AT_OFFICE|RETURNED)

## 5. Tính năng bắt buộc (definition of done)

1. Landing futuristic + số liệu chạy thật từ DB
2. Đăng nhập: Google OAuth + email/password, RBAC 4 role
3. Báo mất đồ — form nhiều bước, upload ảnh, chọn vị trí trên bản đồ
4. Báo nhặt được — như trên + trạng thái lưu giữ
5. **Matching engine** — chuẩn hoá tiếng Việt, chấm điểm 6 thành phần, giải thích được điểm
6. Feed + tìm kiếm + filter + phân trang cursor
7. Trang chi tiết item + gợi ý ghép nối
8. Luồng claim: yêu cầu nhận → câu hỏi xác minh → duyệt → mã bàn giao 6 số → đã trả
9. QR: sinh mã theo location, trang in, trang quét bằng camera, `/q/[code]` tự điền
10. Thông báo: in-app realtime (SSE) + email + Telegram (tuỳ chọn)
11. Bản đồ trường SVG tương tác + heatmap điểm nóng
12. Thống kê + biểu đồ + xuất CSV
13. Bảng vàng trung thực + điểm việc tốt + huy hiệu
14. Admin: item, user, location, QR, match, claim, audit log, khảo sát
15. i18n vi/en · dark mode · PWA · a11y AA · rate limit · audit log

## 6. Ngôn ngữ

- **Giao diện sản phẩm**: tiếng Việt (mặc định), tiếng Anh (phụ).
- **Code, tên biến, comment trong code**: tiếng Anh.
- **docs/**: tiếng Việt, thuật ngữ giữ nguyên tiếng Anh.
- **book/**: tiếng Việt, theo `_meta/BOOK_STYLE_BRIEF.md`.

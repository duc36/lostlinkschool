# Phụ lục C — Cây thư mục, giải thích từng file

Đây là bản đồ. Khi bạn quên "cái đó nằm ở đâu", mở phụ lục này ra tra.

Cây dưới đây đọc từ ổ đĩa thật, không phải viết theo trí nhớ. Nó không liệt kê
`node_modules/`, `.next/` và `src/generated/` — ba thư mục do máy sinh ra và
không ai sửa tay.

**Quy mô:** 137 file mã nguồn, khoảng 22.700 dòng TypeScript, TSX và CSS.

---

## C.1 Gốc dự án

```
lostlink-school/
├── package.json              Danh sách thư viện và mọi lệnh `npm run`
├── package-lock.json         Khoá version chính xác. Commit file này.
├── tsconfig.json             Cấu hình TypeScript, bật `strict`
├── next.config.ts            Cấu hình Next.js: ảnh, security header, package ngoài
├── postcss.config.mjs        Nạp plugin `@tailwindcss/postcss`
├── eslint.config.mjs         Flat config của ESLint 9
├── .prettierrc.json          Quy ước định dạng code
├── prisma.config.ts          Prisma 7: đường dẫn schema, migration, chuỗi kết nối
├── vitest.config.ts          Test đơn vị: hai project `unit` và `components`
├── playwright.config.ts      Test end-to-end: webServer, hai project trình duyệt
├── docker-compose.yml        PostgreSQL 17 chạy trong Docker
├── .env.example              Mẫu biến môi trường. Chép thành `.env` rồi điền.
├── .gitignore                Những gì KHÔNG đưa lên Git
└── README.md                 Hướng dẫn chạy dự án trong bốn lệnh
```

> **Vì sao `package-lock.json` phải commit.** Không có nó, hai người cài cùng một
> `package.json` có thể nhận hai bộ version khác nhau, và bug chỉ xuất hiện trên
> máy một người. File lock ghi lại chính xác version của mọi package, kể cả
> package của package.

---

## C.2 `prisma/` — database

```
prisma/
├── schema.prisma                          18 model, 11 enum, toàn bộ index
├── seed.ts                                Dữ liệu mẫu: 30 vị trí, 12 lớp, 24 người, ~62 tin
├── seed-images.ts                         Vẽ ảnh minh hoạ bằng sharp, không lấy từ mạng
└── migrations/
    ├── 20260828063507_init/
    │   └── migration.sql                  Toàn bộ bảng ban đầu
    └── 20260828080031_claims_composite_index/
        └── migration.sql                  Index phức hợp, GIN cho keywords, trigram cho searchText
```

Migration là lịch sử. Không bao giờ sửa một file migration đã chạy — luôn tạo cái
mới. Xem Chương 18.

---

## C.3 `src/app/` — trang và route

Next.js App Router lấy tên thư mục làm đường dẫn. Thư mục trong ngoặc — `(app)`,
`(auth)`, `(marketing)` — là **route group**: chúng biến mất khỏi URL và chỉ dùng
để nhóm các trang dùng chung một layout.

```
src/app/
├── layout.tsx                Layout gốc: font, theme, header, footer, toast
├── page.tsx                  Trang chủ
├── globals.css               Design token, biến ngữ nghĩa, class dùng chung
├── loading.tsx               Khung chờ mặc định cho mọi trang
├── error.tsx                 Error boundary toàn ứng dụng (Client Component)
├── not-found.tsx             Trang 404
├── manifest.ts               PWA manifest, sinh ra /manifest.webmanifest
│
├── (app)/                    ── Trang chính, URL không chứa "(app)"
│   ├── tin/page.tsx                        /tin — danh sách có lọc, cuộn vô hạn
│   ├── tin/[id]/page.tsx                   /tin/L001 — chi tiết một tin
│   ├── tin/[id]/sua/page.tsx               /tin/L001/sua — sửa tin
│   ├── bao-mat/page.tsx                    /bao-mat — form báo mất
│   ├── bao-nhat/page.tsx                   /bao-nhat — form báo nhặt được
│   ├── ban-do/page.tsx                     /ban-do — sơ đồ trường, điểm nóng
│   ├── thong-ke/page.tsx                   /thong-ke — bốn biểu đồ
│   ├── bang-vang/page.tsx                  /bang-vang — bảng vàng trung thực
│   ├── quet-qr/page.tsx                    /quet-qr — quét QR bằng camera
│   ├── khao-sat/page.tsx                   /khao-sat — phiếu khảo sát
│   ├── thong-bao/page.tsx                  /thong-bao — toàn bộ thông báo
│   ├── toi/page.tsx                        /toi — trang cá nhân
│   ├── toi/tin-cua-toi/page.tsx            /toi/tin-cua-toi
│   └── toi/yeu-cau/[id]/page.tsx           /toi/yeu-cau/… — chi tiết yêu cầu nhận đồ
│
├── (auth)/                   ── Đăng nhập, không có menu để đỡ phân tâm
│   ├── layout.tsx                          Khung riêng: aurora, một cột hẹp
│   ├── dang-nhap/page.tsx                  /dang-nhap
│   ├── dang-ky/page.tsx                    /dang-ky
│   └── chao-mung/page.tsx                  /chao-mung — hoàn tất hồ sơ
│
├── (marketing)/              ── Bốn trang nội dung tĩnh, một file phục vụ cả bốn
│   └── [slug]/page.tsx                     /gioi-thieu /huong-dan /quy-dinh /rieng-tu
│
├── admin/                    ── Khu quản trị, kiểm quyền ở layout
│   ├── layout.tsx                          Chặn người không phải giám thị trở lên
│   ├── page.tsx                            Bảng điều khiển
│   ├── items/page.tsx                      Quản lý tin
│   ├── matches/page.tsx                    Đo chất lượng ghép nối
│   ├── claims/page.tsx                     Danh sách yêu cầu nhận đồ
│   ├── claims/[id]/page.tsx                Màn hình xét duyệt
│   ├── locations/page.tsx                  Quản lý vị trí
│   ├── qr/page.tsx                         Quản lý mã QR
│   ├── qr/in/page.tsx                      Trang in QR ra giấy A4
│   ├── users/page.tsx                      Phân quyền (chỉ ADMIN)
│   ├── survey/page.tsx                     Kết quả khảo sát
│   └── audit/page.tsx                      Nhật ký thao tác
│
├── api/                      ── Route Handler, chỉ ở những chỗ cần một URL thật
│   ├── auth/[...nextauth]/route.ts         Mọi endpoint của Auth.js
│   ├── items/route.ts                      JSON cho cuộn vô hạn, có cache
│   ├── notifications/stream/route.ts       Luồng SSE giữ mở
│   ├── qr/[code]/route.ts                  Ảnh QR dạng SVG
│   └── export/route.ts                     Xuất CSV có BOM cho Excel
│
└── q/[code]/page.tsx         ── Trang đích khi quét QR. URL cố ý rất ngắn.
```

> **Vì sao `q/[code]` không nằm trong `(app)`.** Đường dẫn phải ngắn nhất có thể
> vì nó được nhúng vào mã QR in ra giấy — mã càng ít ký tự thì ô vuông càng to và
> càng dễ quét ở hành lang thiếu sáng.

---

## C.4 `src/components/` — giao diện

```
src/components/
├── ui/                       ── Khối dựng hình cơ bản, Server Component
│   ├── button.tsx                          Nút, biến thể khai báo bằng `cva`
│   ├── primitives.tsx                      Card, Badge, Skeleton, Avatar, EmptyState,
│   │                                       Container, SectionHeading, Divider, LiveDot
│   └── field.tsx                           Label, Input, Textarea, Select, Field, OptionCard
│
├── motion/                   ── Chuyển động, Client Component
│   ├── reveal.tsx                          Reveal, Stagger, StaggerItem, SplitText
│   ├── backdrop.tsx                        Aurora, GridField, Particles, ScanLine
│   ├── interactive.tsx                     Magnetic, TiltCard, Spotlight
│   └── counter.tsx                         Counter, OdometerNumber
│
├── layout/                   ── Khung trang
│   ├── site-header.tsx                     Thanh trên: menu, theme, chuông, avatar
│   ├── site-footer.tsx                     Chân trang (Server Component)
│   ├── theme-provider.tsx                  Bọc next-themes
│   ├── theme-toggle.tsx                    Nút sáng/tối
│   ├── user-menu.tsx                       Dropdown tài khoản
│   ├── notification-bell.tsx               Chuông + kết nối SSE
│   └── mark-all-read-button.tsx            Đánh dấu đã đọc hết
│
├── item/                     ── Mọi thứ quanh một tin
│   ├── item-card.tsx                       Thẻ trong danh sách (Server Component)
│   ├── item-filters.tsx                    Thanh lọc, trạng thái trên URL
│   ├── item-feed.tsx                       Lưới + cuộn vô hạn
│   ├── match-list.tsx                      Gợi ý ghép nối, có giải thích điểm
│   ├── claim-dialog.tsx                    Hộp thoại "Đây là đồ của tôi"
│   ├── cancel-claim-button.tsx             Huỷ yêu cầu
│   └── just-posted-banner.tsx              Băng chúc mừng + pháo giấy
│
├── forms/                    ── Form lớn
│   ├── report-form.tsx                     Form 5 bước, dùng cho cả báo mất và báo nhặt
│   ├── edit-item-form.tsx                  Form sửa tin, một trang phẳng
│   ├── auth-forms.tsx                      Đăng nhập, đăng ký, hoàn tất hồ sơ
│   ├── survey-form.tsx                     Phiếu khảo sát
│   └── telegram-link-form.tsx              Nối tài khoản Telegram
│
├── map/campus-map.tsx        ── Sơ đồ trường bằng SVG, có heatmap
├── qr/qr-scanner.tsx         ── Quét QR bằng camera qua @zxing/browser
│
├── charts/                   ── Biểu đồ
│   ├── figure.tsx                          Khung chung + nút chuyển sang bảng số
│   └── stats-charts.tsx                    Bốn biểu đồ của trang thống kê
│
├── home/                     ── Chỉ dùng ở trang chủ
│   ├── hero.tsx                            Phần đầu: parallax, aurora, hạt sáng
│   └── how-it-works.tsx                    Bốn bước + demo ghép nối chạy theo nhịp
│
└── admin/                    ── Chỉ dùng trong khu quản trị
    ├── admin-nav.tsx                       Menu dọc
    ├── claim-decision-panel.tsx            Duyệt, từ chối, bàn giao
    ├── item-status-menu.tsx                Đổi trạng thái tin
    ├── location-editor.tsx                 Thêm và sửa vị trí (một component, hai việc)
    ├── qr-generator.tsx                    Sinh mã QR hàng loạt
    ├── rescan-button.tsx                   Quét lại toàn bộ gợi ý
    └── user-role-menu.tsx                  Đổi quyền, khoá tài khoản
```

---

## C.5 `src/server/` — mọi thứ chạy trên máy chủ

```
src/server/
├── db.ts                     PrismaClient dùng chung, cache vào globalThis
├── auth.ts                   Cấu hình Auth.js đầy đủ (chạy ở Node)
├── auth.config.ts            Phần edge-safe, không chạm database
├── session.ts                requireUser, requireRole, hasRole, canEditItem
│
├── actions/                  ── Server Action: nơi client gọi vào
│   ├── types.ts                            Kiểu ActionState, fail(), succeed()
│   ├── items.ts                            Đăng tin, sửa, đổi trạng thái, xoá
│   ├── claims.ts                           Gửi yêu cầu, duyệt, từ chối, bàn giao
│   ├── matches.ts                          Xác nhận/bác bỏ gợi ý, quét lại
│   ├── auth.ts                             Đăng ký, đăng nhập, hoàn tất hồ sơ
│   ├── admin.ts                            Vị trí, mã QR, phân quyền, khảo sát
│   └── notifications.ts                    Đọc, đánh dấu đã đọc, nối Telegram
│
├── services/                 ── Nghiệp vụ. Test được mà không cần giả lập request.
│   ├── items.ts                            Truy vấn, tạo tin, thống kê, câu hỏi xác minh
│   ├── claims.ts                           Máy trạng thái nhận lại đồ
│   ├── gamification.ts                     Điểm việc tốt, huy hiệu, bảng vàng
│   ├── qr.ts                               Sinh, đọc, và vẽ mã QR
│   ├── upload.ts                           Nhận ảnh: magic number, sharp, blurDataUrl
│   └── audit.ts                            Ghi và đọc nhật ký thao tác
│
├── matching/                 ── Bộ ghép nối
│   ├── score.ts                            Hàm THUẦN chấm điểm sáu thành phần
│   └── engine.ts                           Lọc thô bằng SQL rồi gọi score.ts
│
└── notifications/
    ├── bus.ts                              Kênh SSE trong bộ nhớ
    ├── channels.ts                         Email (nodemailer) và Telegram
    └── notify.ts                           Một cửa duy nhất để gửi thông báo
```

> **Vì sao `score.ts` tách khỏi `engine.ts`.** `score.ts` không đọc database và
> không async, nên 20 test của nó chạy trong vài mili giây mà không cần dựng
> Postgres. Ranh giới ấy là lý do bộ ghép nối kiểm được. Xem Chương 24.

---

## C.6 `src/lib/`, `src/config/`, `src/hooks/`, `src/types/`

```
src/lib/                      ── Hàm thuần, không chạm database, không async
├── text-vi.ts                Xử lý tiếng Việt: bỏ dấu, token, synonym, Jaccard, Levenshtein
├── validation.ts             Mọi schema Zod. Một schema, hai công dụng.
├── format.ts                 Hiển thị cho người Việt đọc: ngày, số, tiền, che số điện thoại
├── rate-limit.ts             Bộ đếm sliding window trong RAM
├── ids.ts                    Sinh mã: publicId (L001), mã QR, mã bàn giao 6 số
└── utils.ts                  cn, groupBy, debounce, initials, và các tiện ích nhỏ

src/config/                   ── Hằng số cấu hình
├── site.ts                   Tên trường, menu, tham số nghiệp vụ, trọng số ghép nối
├── server-rules.ts           Tham số CHỈ đọc được ở server (có `import 'server-only'`)
├── taxonomy.ts               Nhãn tiếng Việt, icon, màu cho mọi enum
├── chart-palette.ts          Bảng màu biểu đồ, đã kiểm cho người mù màu
└── static-pages.ts           Nội dung bốn trang tĩnh, dạng dữ liệu

src/hooks/
├── use-action-result.ts      Phản ứng khi Server Action chạy xong. Thay 9 bản sao.
└── use-mounted.ts            "Đã chạy ở client chưa", bằng useSyncExternalStore

src/types/
└── next-auth.d.ts            Mở rộng type của Auth.js bằng declaration merging

src/proxy.ts                  Lớp chạy trước mọi request. Next 16 gọi tên này thay
                              cho middleware.ts.
```

---

## C.7 `tests/` và `e2e/`

```
tests/                        ── 140 test đơn vị, chạy bằng `npm test`
├── setup.ts                  Nạp jest-dom, cố định múi giờ
├── text-vi.test.ts           31 test cho bộ xử lý tiếng Việt
├── score.test.ts             20 test cho bộ chấm điểm
├── validation.test.ts        40 test cho lớp kiểm dữ liệu vào
├── rate-limit.test.ts        10 test cho bộ đếm hạn mức
├── format.test.ts            20 test cho lớp định dạng
└── components/ui.test.tsx    19 test cho bộ component nền (chạy trong jsdom)

e2e/                          ── 28 test end-to-end, chạy bằng `npm run e2e`
├── 01-cong-khai.spec.ts      18 test: trang công khai, 404, chặn khu admin
├── 02-bao-tin.spec.ts        5 test: đăng nhập và đăng tin qua 5 bước
└── 03-quy-trinh-tra-do.spec.ts  5 test: cả luồng từ nhặt được tới bàn giao
```

---

## C.8 `public/` — file phục vụ nguyên trạng

```
public/
├── icon.svg                  Logo, dùng làm favicon
├── icon-192.png              Icon PWA
├── icon-512.png              Icon PWA
├── icon-maskable-512.png     Icon PWA dạng maskable (Android cắt tròn)
├── apple-icon.png            Icon cho iOS
├── favicon.png
└── uploads/                  Ảnh người dùng tải lên (driver `local`)
    └── seed/                 Ảnh minh hoạ do `seed-images.ts` vẽ ra
```

Mọi thứ trong `public/` được phục vụ ở đường dẫn gốc: `public/icon.svg` mở được ở
`/icon.svg`.

---

## C.9 Ba câu hỏi hay gặp về cấu trúc

**"Tôi nên đặt file mới ở đâu?"** Trả lời bằng ba câu hỏi: nó có chạy ở trình
duyệt không (→ `components/`), nó có chạm database không (→ `server/`), nó có phải
hàm thuần không (→ `lib/`). Nếu cả ba đều không, nó thường là hằng số (→ `config/`).

**"Vì sao chia theo loại chứ không theo tính năng?"** Với dự án cỡ này — 137 file
— chia theo loại dễ tìm hơn. Khi số file vượt vài trăm, chia theo tính năng
(`features/item/`, `features/claim/`) thường tốt hơn. Ranh giới không có con số
chính xác; dấu hiệu là khi bạn phải mở năm thư mục để sửa một tính năng.

**"Vì sao `matching/` nằm trong `server/` mà không nằm trong `lib/`?"** Vì
`engine.ts` đọc database. `score.ts` thì thuần và về lý thuyết có thể ở `lib/`,
nhưng để hai file cạnh nhau giúp người đọc thấy ngay chúng là một cặp.

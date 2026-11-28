# 02 — Kiến trúc hệ thống

| Mục | Nội dung |
|---|---|
| Tài liệu này trả lời câu hỏi gì | Dữ liệu đi qua những tầng nào, ranh giới giữa server và client nằm ở đâu, và vì sao chọn Server Action thay REST, SSE thay WebSocket |
| Dành cho ai đọc | Người sắp thêm một trang hoặc một action mới và cần biết đặt file vào đâu |
| Đọc cùng | `03` cho version và lý do chọn công nghệ, `05` cho hợp đồng từng action |
| Mốc thời gian của bản chụp | 28/08/2026, bản rà lại khi code đã hoàn thành |

---

## 1. Bốn tầng

Hình dung một quầy tiếp dân. Người dân nói chuyện với nhân viên ở quầy; nhân viên ở quầy không tự quyết định gì, họ chuyển hồ sơ vào trong; bên trong có người xử lý theo quy định; và tận cùng là cái tủ hồ sơ. Bốn vai đó ánh xạ khá sát vào bốn tầng của hệ thống này.

```mermaid
flowchart TB
    subgraph BROWSER["Trình duyệt"]
        RSC["React Server Component<br/>đã render sẵn thành HTML"]
        CC["Client Component<br/>'use client'"]
        ES["EventSource<br/>giữ kết nối SSE"]
    end

    subgraph EDGE["Biên — Next.js"]
        MW["proxy.ts<br/>chặn route + CSP"]
        RH["Route Handler<br/>src/app/api/*"]
        SA["Server Action<br/>src/server/actions/*"]
        PAGE["page.tsx / layout.tsx<br/>Server Component"]
    end

    subgraph SERVER["Nghiệp vụ — Node runtime"]
        SESS["session.ts<br/>requireUser · requireRole"]
        VAL["lib/validation.ts<br/>schema Zod"]
        RL["lib/rate-limit.ts"]
        SVC["services/*<br/>items · claims · qr · upload<br/>gamification · audit"]
        MATCH["matching/<br/>engine.ts · score.ts"]
        NOTI["notifications/<br/>notify · bus · channels"]
    end

    subgraph DATA["Dữ liệu"]
        DB["db.ts<br/>PrismaClient + PrismaPg"]
        PG[("PostgreSQL 17")]
        FS["public/uploads<br/>hoặc Vercel Blob"]
    end

    CC -->|"POST tự sinh"| SA
    CC -->|"fetch GET"| RH
    ES -->|"text/event-stream"| RH
    RSC -.->|"render trên server"| PAGE

    SA --> SESS
    SA --> RL
    SA --> VAL
    SA --> SVC
    RH --> SESS
    RH --> SVC
    PAGE --> SVC

    SVC --> MATCH
    SVC --> NOTI
    SVC --> DB
    MATCH --> DB
    NOTI --> DB
    SVC --> FS
    DB --> PG

    NOTI -.->|"publish trong RAM"| RH
```

Điều cần rút ra từ hình: mọi đường vào tầng nghiệp vụ đều đi qua `session.ts` trước, và không có mũi tên nào từ trình duyệt chạy thẳng xuống `db.ts`.

Ranh giới giữa `actions/` và `services/` là chỗ dễ đặt sai file nhất, nên nói rõ. **Action lo chuyện của một request**: ai đang gọi, dữ liệu có hợp lệ không, người này có vượt hạn mức không, và sau khi xong thì cache của những đường dẫn nào phải bị đánh dấu cũ. **Service lo chuyện của nghiệp vụ**: một claim đi từ trạng thái nào sang trạng thái nào được, publicId kế tiếp là gì, ai được cộng bao nhiêu điểm. Phép thử: nếu một hàm cần `headers()` hoặc `revalidatePath()` thì nó thuộc về action; nếu nó chạy được từ một script CLI thì nó thuộc về service.

Comment ở đầu `src/server/actions/claims.ts` ghi đúng quy tắc đó: "Mọi hàm ở đây chỉ làm ba việc: kiểm tra quyền, gọi service, rồi revalidate đường dẫn bị ảnh hưởng."

## 2. Một request đi và về

Lấy ví dụ cụ thể nhất trong hệ thống: một học sinh bấm nút gửi ở form báo nhặt được đồ.

```text
 1  Trình duyệt
    Form submit. React đóng gói FormData và POST tới chính URL hiện tại,
    kèm header Next-Action: <id băm của hàm createItemAction>.
    Không có URL API nào lộ ra, không có JSON nào được viết tay.
      │
 2  Next.js server
    Đọc header Next-Action, tra ra hàm trong bundle server, giải mã FormData.
      │
 3  createItemAction  (src/server/actions/items.ts)
    getCurrentUser()      → đọc JWT trong cookie, có thể trả null
    identity(user?.id)    → "u:<id>" hoặc "ip:<x-forwarded-for đầu tiên>"
    enforceRateLimit      → 10 lần / 60 phút; vượt thì return fail(...)
      │
 4  saveImages            (src/server/services/upload.ts)
    Với mỗi File: kiểm size ≤ 6 MB, đọc 16 byte đầu, so magic number,
    đặt tên mới "2026-08-<uuid>.jpg", ghi ra public/uploads hoặc Vercel Blob.
      │
 5  itemSchema.safeParse  (src/lib/validation.ts)
    discriminatedUnion theo 'kind'. Sai thì return fail kèm zodFieldErrors,
    và form hiện lỗi ngay dưới từng ô. Không có exception nào bay ra.
      │
 6  Kiểm Location còn isActive không  →  db.location.findUnique
      │
 7  createItemRecord      (src/server/services/items.ts)
    guessCategory / guessColor nếu người dùng để trống
    buildSearchFields     → searchText + keywords (tối đa 40 phần tử)
    nextPublicId          → count(kind) + 1 → "F011"
    db.item.create        + images.create lồng bên trong
    Thử lại tối đa 3 lần nếu publicId đụng unique constraint (P2002).
      │
 8  runMatching           (src/server/matching/engine.ts)
    fetchCandidates       → SQL lọc thô, tối đa 120 row
    scoreMatch × N        → hàm thuần, không chạm database
    upsert vào match_candidates, đổi Item.status ACTIVE → MATCHED
      │
 9  awardPoints           (services/gamification.ts) nếu kind = FOUND
    ghi GoodDeed + tăng User.points trong một $transaction
    checkBadges → có thể sinh thêm UserBadge và một notification
      │
10  notify                (server/notifications/notify.ts)
    ghi row notifications  ← nguồn sự thật, luôn thành công
    publish(userId, ...)   ← đẩy vào bus trong RAM, tức thì
    deliverExternal(...)   ← email và Telegram, KHÔNG await
      │
11  audit                 (services/audit.ts)
    đọc x-forwarded-for và user-agent, ghi row audit_logs.
    Lỗi ở bước này bị nuốt và chỉ console.error — log hỏng không được
    làm hỏng nghiệp vụ.
      │
12  revalidatePath('/tin'), ('/'), ('/thong-ke')
      │
13  return succeed(message, { publicId, matchCount })
      │
14  Next.js gửi về một payload chứa ActionState + phần cây RSC đã đổi.
      │
15  useActionState ở client nhận state mới, form hiện thông báo.
    Nếu đã có tab khác mở, tab đó nhận sự kiện SSE và chuông rung.
```

Chiều ngược lại — đọc một trang — ngắn hơn nhiều. Server Component gọi thẳng service, service gọi Prisma, Prisma nói chuyện với Postgres qua `pg`. Không có bước fetch nào, không có endpoint nào ở giữa, và không có JSON nào được serialize rồi parse lại. Đây chính là thứ mà App Router đổi lại được so với kiến trúc SPA cộng REST.

## 3. Ranh giới Server và Client

Ba nhãn quyết định một file chạy ở đâu.

**`'use server'` ở dòng đầu file** biến mọi hàm export trong file đó thành một endpoint HTTP mà Next.js tự sinh. Sáu file trong `src/server/actions/` mang nhãn này; `types.ts` thì không, vì nó chỉ chứa type và ba hàm thuần đồng bộ. Comment ở đầu `actions/items.ts` nói đúng hệ quả cần nhớ: "mọi hàm ở đây phải coi tham số đầu vào là dữ liệu từ Internet: validate lại, kiểm tra quyền lại, không tin gì cả."

**`'use client'` ở dòng đầu file** đánh dấu điểm bắt đầu của cây client. Khoảng ba chục file mang nhãn này, và mỗi cái đều có một lý do thuộc đúng bốn nhóm: cần hook có state (`item-feed`, `item-filters`, `report-form`, `auth-forms`, `claim-dialog`), cần API của trình duyệt (`notification-bell` dùng `EventSource`, `qr-scanner` dùng camera), cần thư viện chỉ chạy ở client (`motion/react` ở bốn file `motion/` và ở `hero`, Radix ở `user-menu` và `claim-dialog`, Recharts ở `charts/`, `next-themes` ở `theme-provider`), hoặc cần trình xử lý sự kiện (`rescan-button`, `cancel-claim-button`, `mark-all-read-button`).

Không một `page.tsx` nào trong số 31 trang mang nhãn này — mọi trang đều là Server Component và đẩy phần tương tác xuống component con. Đây là quy ước quan trọng nhất của tầng giao diện: ranh giới client được đặt càng sâu càng tốt.

**`import 'server-only'`** là hàng rào ngược. Nó không đổi cách chạy, nó chỉ làm build **thất bại** nếu một file client vô tình import phải. 12 file mang nó: `db.ts`, `session.ts`, cả ba file trong `notifications/`, cả sáu file trong `services/`, và `matching/engine.ts`. Đáng chú ý là `matching/score.ts` **không** có `server-only` — vì nó là hàm thuần và cần chạy được cả ở `prisma/seed.ts` dưới `tsx`.

Ba file ở giữa, dùng được cả hai phía: `lib/utils.ts`, `lib/format.ts`, `lib/text-vi.ts` và `config/*`. Comment đầu `utils.ts` ghi thẳng ràng buộc: "Không import bất cứ thứ gì chạm database ở đây."

Có một cái bẫy ở `config/site.ts`. File này đọc `process.env.MATCH_MIN_SCORE` và `process.env.MATCH_MAX_SUGGESTIONS`, và nó được import bởi cả `score.ts` (server) lẫn `site-header.tsx` (client). Biến môi trường không có tiền tố `NEXT_PUBLIC_` thì không tồn tại trong bundle client, nên ở phía trình duyệt hai giá trị đó luôn rơi về mặc định 0.42 và 8. Điều này không gây sai lệch vì chấm điểm chỉ chạy ở server, nhưng nếu có ngày một component client hiển thị ngưỡng đó thì con số hiện ra có thể không phải con số đang dùng thật.

Sơ đồ ranh giới, đọc từ trên xuống theo hướng dữ liệu đi:

```text
┌─ trình duyệt ──────────────────────────────────────────────┐
│  layout.tsx (Server)                                       │
│    └─ SiteHeader ('use client')                            │
│         ├─ UserMenu ('use client')      Radix dropdown     │
│         └─ NotificationBell ('use client')  EventSource    │
│    └─ SiteFooter (Server — không tốn một byte JS)          │
│    └─ {children} → page.tsx (Server — cả 31 trang)         │
│         ├─ ItemCard (Server, hover bằng CSS thuần)         │
│         └─ ItemFeed / ClaimDialog ('use client')           │
└────────────────────────────────────────────────────────────┘
        │ POST Next-Action              │ GET fetch/EventSource
        ▼                               ▼
┌─ TRUST BOUNDARY ───────────────────────────────────────────┐
│  actions/*.ts ('use server')   api/*/route.ts              │
│    kiểm quyền · validate · rate limit                      │
└────────────────────────────────────────────────────────────┘
        ▼
┌─ server-only ──────────────────────────────────────────────┐
│  services/ · matching/engine.ts · notifications/ · db.ts   │
└────────────────────────────────────────────────────────────┘
        ▼
┌────────────────────  PostgreSQL 17  ───────────────────────┐
```

## 4. Vì sao Server Action thay vì REST API riêng

Nguyên tắc chốt ở brief là "không thêm dependency nếu platform đã làm được". Server Action là platform, và nó bỏ được bốn thứ mà một REST API riêng bắt phải viết.

Bỏ được **hai định nghĩa type cho cùng một hình dạng dữ liệu**. Với REST, phía server có một type cho request body, phía client có một type nữa, và hai cái đó lệch nhau lúc nào không ai biết cho tới khi chạy. Với Server Action, `createItemAction` có chữ ký `(prevState: ActionState, formData: FormData) => Promise<ActionState<{ publicId: string; matchCount: number }>>` và client thấy đúng chữ ký đó qua TypeScript.

Bỏ được **tầng serialize thủ công**. Không phải viết `JSON.stringify` ở một đầu và `await res.json()` ở đầu kia, không phải tự nghĩ ra mã lỗi HTTP cho từng loại lỗi nghiệp vụ.

Bỏ được **việc tự nghĩ ra URL**. Không có `/api/v1/items` để đặt tên, để version, để tài liệu hoá. Endpoint tồn tại nhưng nó là chi tiết cài đặt của framework.

Bỏ được **bước làm mới dữ liệu sau khi ghi**. `revalidatePath('/tin')` trong cùng hàm là đủ; không cần một thư viện cache phía client với `invalidateQueries`.

Cái giá phải trả, cần nói rõ vì nó có thật. Server Action **luôn là POST và không cache được** — đây là lý do `/api/items` tồn tại như một ngoại lệ, và comment trong file nói thẳng: "Danh sách tin là dữ liệu đọc, gọi rất nhiều lần, và cùng một bộ lọc luôn cho cùng kết quả trong vài giây — đúng thứ mà GET có cache sinh ra để phục vụ." Ngoại lệ thứ hai là `/api/export`, vì nó phải trả về header `content-disposition: attachment` để trình duyệt tải file xuống.

Cái giá thứ hai: **không có API cho bên thứ ba**. Nếu sau này nhà trường muốn một app di động riêng hoặc muốn nối vào phần mềm quản lý học sinh, phải viết thêm một tầng REST thật. Ở phạm vi hiện tại không có nhu cầu đó, và viết trước một API không ai gọi là viết code chết.

Cái giá thứ ba: **debug khó hơn một chút**. Một request Server Action trong tab Network hiện ra là POST tới chính URL trang, với body dạng nhị phân của React. Không đọc bằng mắt được như một payload JSON.

## 5. Vì sao SSE thay vì WebSocket

Thông báo trong hệ thống này đi đúng một chiều: server có tin mới thì đẩy xuống. Client không bao giờ gửi gì ngược lên qua kênh đó — đánh dấu đã đọc là một Server Action riêng (`markNotificationRead`), không phải một message trên socket.

WebSocket giải quyết bài toán hai chiều với độ trễ thấp ở cả hai chiều. Ở đây không có bài toán đó, và dùng WebSocket sẽ phải trả bốn cái giá không đổi lại được gì: một thư viện ở phía server, một thư viện ở phía client, tự viết logic kết nối lại khi rớt mạng, và một cơ chế heartbeat tự chế.

SSE — Server-Sent Events, một luồng text mà server ghi dần vào response và không đóng — làm đủ việc cần với `EventSource`, thứ đã có sẵn trong mọi trình duyệt. Comment ở đầu `notification-bell.tsx` liệt kê đúng ba việc `EventSource` lo hộ: tự kết nối lại khi rớt mạng, cắt đúng ranh giới từng message, và dừng khi tab bị đóng.

Định dạng đơn giản đến mức nhìn là hiểu. Trong `/api/notifications/stream/route.ts`:

```text
: ket noi mo

retry: 5000

event: notification
data: {"id":"cm...","title":"Có thể đây là món đồ bạn đang tìm",...}

: ping
```

Dòng bắt đầu bằng dấu hai chấm là comment, dùng để mở kết nối ngay và để giữ nhịp. `retry: 5000` bảo client chờ 5 giây trước khi nối lại. Mỗi message kết thúc bằng một dòng trống.

Ba header trong route handler đều có lý do, và file ghi lại cả ba: `content-type: text/event-stream` để trình duyệt hiểu, `cache-control: no-store, no-transform` vì đây là dòng chảy liên tục chứ không phải một tài liệu, và `x-accel-buffering: no` để nginx đừng gom buffer rồi mới gửi — không có dòng này thì trên một số reverse proxy, thông báo chỉ tới nơi sau khi đã dồn đủ vài KB.

`export const runtime = 'nodejs'` là bắt buộc và file nói rõ vì sao: handler giữ kết nối lâu và chạm vào bus trong bộ nhớ, hai thứ Edge Runtime không làm được.

Giới hạn của lựa chọn này được ghi thẳng ở đầu `bus.ts` chứ không giấu: subscriber nằm trong một `Set` trong RAM của một tiến trình. Trên Vercel nhiều instance, `publish` ở instance A không tới được client nối vào instance B. Lưới an toàn là vòng `setInterval(load, 60_000)` trong `NotificationBell` — chậm hơn tối đa một phút nhưng không mất tin. Muốn realtime thật ở nhiều instance thì thay `bus.ts` bằng Redis pub/sub, và chỉ file đó phải sửa vì `notify.ts` chỉ gọi `publish(userId, payload)`.

## 6. Cây thư mục thật

Đây là cây file có thật ngày 28/08/2026, đọc ra từ đĩa chứ không phải cây file dự kiến — 133 file mã nguồn (không tính thư mục `src/generated`, do Prisma sinh).

```text
app/
├── prisma/
│   ├── schema.prisma            18 model, 11 enum, generator "prisma-client"
│   ├── seed.ts                  chạy bằng tsx, không qua bundler của Next
│   ├── seed-images.ts           vẽ ảnh minh hoạ bằng code, không tải từ mạng
│   └── migrations/
│       ├── migration_lock.toml  provider = "postgresql"
│       └── 20260828063507_init/migration.sql   510 dòng
│
├── public/
│   └── uploads/                 nơi driver local ghi ảnh; .gitignore bỏ nội dung
│       └── seed/                ảnh mẫu do seed-images.ts vẽ ra
│   ├── icon.svg · icon-192.png · icon-512.png · icon-maskable-512.png
│   └── apple-icon.png · favicon.png   (manifest do src/app/manifest.ts sinh)
│
├── src/
│   ├── app/                     App Router — 31 page.tsx, 5 route.ts
│   │   ├── layout.tsx           layout gốc: font, ThemeProvider, header, footer, Toaster
│   │   ├── page.tsx             landing
│   │   ├── globals.css          382 dòng — @theme, biến ngữ nghĩa, @layer components
│   │   ├── (marketing)/[slug]/  trang nội dung tĩnh
│   │   ├── (app)/               tin · tin/[id] · tin/[id]/sua · bao-mat · bao-nhat
│   │   │                        ban-do · thong-ke · bang-vang · thong-bao · quet-qr
│   │   │                        khao-sat · toi · toi/tin-cua-toi · toi/yeu-cau/[id]
│   │   ├── (auth)/              layout.tsx · dang-nhap · dang-ky · chao-mung
│   │   ├── admin/               layout.tsx · page.tsx · items · matches · claims
│   │   │                        claims/[id] · locations · qr · qr/in · users
│   │   │                        survey · audit
│   │   ├── q/[code]/            QR landing
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts   hai dòng, re-export handlers của Auth.js
│   │       ├── items/route.ts                GET có cache cho cuộn vô hạn
│   │       ├── export/route.ts               CSV có BOM, chỉ SUPERVISOR trở lên
│   │       ├── qr/[code]/route.ts            SVG, cache immutable một năm
│   │       └── notifications/stream/route.ts SSE, runtime nodejs
│   │
│   ├── components/
│   │   ├── ui/                  button, field, primitives — không có 'use client'
│   │   ├── motion/              backdrop, counter, interactive, reveal — đều 'use client'
│   │   ├── layout/              site-header, site-footer, user-menu, notification-bell,
│   │   │                        theme-provider, theme-toggle, mark-all-read-button
│   │   ├── item/                item-card (Server Component), item-feed, item-filters,
│   │   │                        claim-dialog, match-list, cancel-claim-button,
│   │   │                        just-posted-banner
│   │   ├── forms/               report-form, auth-forms, telegram-link-form
│   │   ├── home/                hero, how-it-works
│   │   ├── charts/              figure, stats-charts
│   │   ├── map/                 campus-map
│   │   ├── qr/                  qr-scanner
│   │   └── admin/               admin-nav, rescan-button, claim-decision-panel,
│   │                            item-status-menu, location-editor, qr-generator,
│   │                            user-role-menu
│   │
│   ├── server/
│   │   ├── db.ts                PrismaClient duy nhất, cache vào globalThis
│   │   ├── auth.config.ts       phần không chạm database — dành cho Edge
│   │   ├── auth.ts              cấu hình đầy đủ: adapter + Credentials + hashPassword
│   │   ├── session.ts           requireUser · requireRole · hasRole · canEditItem
│   │   ├── actions/             6 file 'use server' + types.ts
│   │   ├── services/            items · claims · qr · upload · gamification · audit
│   │   ├── matching/            score.ts (thuần) · engine.ts (chạm database)
│   │   └── notifications/       notify.ts · bus.ts · channels.ts
│   │
│   ├── lib/                     text-vi · validation · rate-limit · ids · format · utils
│   ├── config/                  site.ts · taxonomy.ts · chart-palette.ts
│   ├── types/                   next-auth.d.ts
│   ├── generated/prisma/        Prisma 7 sinh ra đây; .gitignore bỏ qua
│   ├── hooks/                   use-action-result.ts · use-mounted.ts
│   └── i18n/                    THƯ MỤC RỖNG
│
├── vitest.config.ts             projects: node cho hàm thuần, jsdom cho component
├── tests/                       6 file, 142 test — text-vi · validation · score · format
│                                rate-limit · components/ui
├── e2e/                         3 spec, 28 test — công khai · báo tin · quy trình trả đồ
├── playwright.config.ts         webServer tự dựng, DISABLE_RATE_LIMIT=1
├── AGENTS.md · CLAUDE.md        hướng dẫn cho agent viết code trong repo này
├── docker-compose.yml           postgres:17-alpine, cổng 5433, locale ICU vi-VN
├── prisma.config.ts             Prisma 7: schema, migrations, datasource url
├── next.config.ts               serverExternalPackages, remotePatterns, 4 security header
├── eslint.config.mjs            flat config, bỏ qua src/generated
├── postcss.config.mjs           chỉ một plugin: @tailwindcss/postcss
├── tsconfig.json                strict, alias @/* → ./src/*
├── .prettierrc.json             không semicolon, nháy đơn, 100 cột
└── .env.example                 17 biến
├── src/proxy.ts                 chặn route chưa đăng nhập + CSP theo request
└── README.md                    cách chạy, cách test, cách deploy
```

Vài chỗ trong cây này đáng dừng lại.

`src/generated/prisma/` không nằm trong git — `.gitignore` có dòng `/src/generated`. Vì vậy `package.json` có `"postinstall": "prisma generate"` và script `build` cũng bắt đầu bằng `prisma generate`. Ai clone repository về mà chưa chạy `npm install` sẽ thấy hàng trăm lỗi TypeScript về module không tồn tại; đó là hành vi đúng, không phải hỏng.

`src/components/ui/` không có `'use client'` ở bất kỳ file nào, kể cả `field.tsx` chứa `Input` và `Textarea`. Đây là có chủ đích: những component đó chỉ nhận props và trải chúng ra thẻ HTML tương ứng, không giữ state. Component nào cần state thì file gọi nó mới mang nhãn client, và ranh giới được đẩy xuống càng sâu càng tốt.

`prisma/seed.ts` là file duy nhất chạy ngoài Next.js. Nó import bằng đường dẫn tương đối kèm đuôi `.ts` (`'../src/generated/prisma/client.ts'`) chứ không dùng alias `@/`, vì `tsx` không đọc `paths` của `tsconfig.json` nếu không cấu hình thêm. Hệ quả cụ thể là seed **không import được** `engine.ts`, và tài liệu `08` mục 5 phân tích chỗ này.

## 7. Trust boundary

Trust boundary — ranh giới tin cậy — là đường mà dữ liệu vượt qua để đi từ vùng không kiểm soát được sang vùng kiểm soát được. Hệ thống này có bốn đường như vậy.

**Đường thứ nhất, giữa trình duyệt và Server Action.** Đây là đường quan trọng nhất. Mọi thứ đi qua đây đều là dữ liệu từ Internet, kể cả khi giao diện đã kiểm tra trước. Comment ở đầu `validation.ts` nói rõ: kiểm tra ở client chỉ để báo lỗi cho đẹp; nó không phải là bảo mật, vì bất kỳ ai cũng gửi được request thẳng tới server mà không đi qua form. Ba lớp chắn ở đây là `session.ts` cho danh tính, Zod cho hình dạng, và `rate-limit.ts` cho tần suất.

Có một quy tắc phụ và nó tuyệt đối: **không có Server Action nào nhận `userId` qua tham số**. Comment đầu `session.ts` giải thích — "nếu nhận qua tham số thì bất kỳ ai cũng gửi được `userId` của người khác". Danh tính luôn được đọc từ session ở phía server.

**Đường thứ hai, giữa Route Handler và tầng nghiệp vụ.** `/api/export` mở đầu bằng `requireStaff()` trong khối `try` và trả 403 nếu ném lỗi. `/api/notifications/stream` gọi `getCurrentUser()` và trả 401 nếu null; quan trọng hơn, nó `subscribe(user.id, ...)` chứ không đọc userId từ query string, nên không ai nghe lén được luồng thông báo của người khác. `/api/items` không cần đăng nhập vì nó chỉ trả dữ liệu công khai, nhưng vẫn có rate limit theo IP.

**Đường thứ ba, giữa file người dùng gửi lên và filesystem.** `services/upload.ts` làm ba việc theo đúng thứ tự và file ghi rõ thứ tự đó: kiểm kích thước trước, kiểm nội dung thật bằng magic number sau, và tự đặt tên file cuối cùng. Câu giải thích cho bước ba đáng nhớ: "không bao giờ dùng tên người dùng gửi lên, vì `../../.env` là một cái tên hợp lệ với hệ điều hành".

**Đường thứ tư, giữa hệ thống và dịch vụ ngoài.** SMTP và Telegram nằm ngoài tầm kiểm soát và có thể chậm hoặc chết. `channels.ts` mở đầu bằng một quy tắc tuyệt đối: "Mọi hàm ở đây đều không được ném lỗi ra ngoài." Cả `sendEmail` lẫn `sendTelegram` đều bọc trong `try/catch` và trả `boolean`. `notify()` gọi `deliverExternal` bằng `void` chứ không `await`, nên người dùng không phải chờ SMTP để thấy trang phản hồi. Telegram còn có `AbortSignal.timeout(8000)`.

**Trust boundary thứ năm, ở biên, và câu chuyện nó suýt bị bỏ quên.** Bản đầu của tài liệu này ghi chỗ này là "lỗ hổng thật": `server/auth.config.ts` khai `PROTECTED_PREFIXES` và callback `authorized` trả `false` cho người chưa đăng nhập, nhưng callback đó chỉ chạy khi có một file ở biên gọi tới, và file đó chưa tồn tại. Việc chặn khi ấy phụ thuộc hoàn toàn vào từng trang tự gọi `requireStaff()` hoặc `requireUser()` — một lớp phòng thủ duy nhất, và là lớp dễ quên nhất khi thêm trang.

Giờ chỗ đó đã kín. `src/proxy.ts` tồn tại và làm đúng hai việc: chuyển người chưa đăng nhập sang `/dang-nhap` kèm `callbackUrl`, và gắn CSP theo từng request. Tên file là `proxy.ts` chứ không phải `middleware.ts` vì Next.js 16 đổi quy ước đặt tên; tên cũ vẫn chạy nhưng kèm cảnh báo.

Hai chi tiết đáng nhớ. Thứ nhất, `PROTECTED_PREFIXES` nay chỉ còn `['/toi', '/thong-bao', '/admin']` — `/bao-mat` và `/bao-nhat` đã được bỏ ra **có chủ đích**, vì bắt học sinh đăng nhập trước khi báo mất đồ là dựng một bức tường đúng chỗ người ta đang vội nhất. Hai trang đó tự kiểm quyền ở bước gửi form. Thứ hai, `STAFF_PREFIXES` đã bị xoá hẳn, thay bằng một comment giải thích vì sao proxy **không** kiểm role: proxy chạy ở Edge Runtime, nơi không có Prisma, nên nó chỉ thấy role đã đóng băng trong JWT — thứ có thể cũ hơn sự thật vài chục phút. Kiểm role bằng dữ liệu cũ là cảm giác an toàn giả; việc đó được làm lại ở `admin/layout.tsx` và ở từng Server Action.

## 8. Cấu hình chạy và giới hạn của nó

`next.config.ts` khai bốn thứ đáng nói. `serverExternalPackages: ['@prisma/client', 'pg', 'bcryptjs', 'nodemailer']` giữ bốn gói đó ở dạng CommonJS thay vì để bundler xử lý — cần thiết vì cả bốn đều có binding gốc hoặc đọc file lúc chạy. Bốn security header (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) áp cho mọi đường dẫn; tài liệu `07` phân tích từng cái. `remotePatterns` chỉ cho phép hai host cho `next/image`: `lh3.googleusercontent.com` cho avatar Google và `**.public.blob.vercel-storage.com` cho ảnh trên Vercel Blob. Và `poweredByHeader: false` bỏ header `X-Powered-By: Next.js`.

`docker-compose.yml` dựng Postgres 17 ở cổng **5433** chứ không phải 5432, để không đụng một Postgres khác đã cài trên máy. `POSTGRES_INITDB_ARGS` đặt locale ICU `vi-VN`, nên `ORDER BY` trên chuỗi tiếng Việt sắp đúng thứ tự bảng chữ cái — chi tiết nhỏ nhưng nếu quên thì "Đức" sẽ đứng sau "Emma".

`db.ts` cache `PrismaClient` vào `globalThis` khi không phải production. Comment giải thích cụ thể: ở chế độ dev, Next.js nạp lại module mỗi lần sửa file, và nếu tạo `new PrismaClient()` ở top level thì sau vài chục lần lưu sẽ có vài chục connection pool cùng mở, tới lúc Postgres từ chối với lỗi "too many clients already". Cùng một thủ thuật được dùng ở `rate-limit.ts` cho `rateLimitStore` và ở `bus.ts` cho `subscribers` — nếu không thì mỗi lần sửa file, bộ đếm rate limit bị reset và mọi kết nối SSE bị mồ côi.

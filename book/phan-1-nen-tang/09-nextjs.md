# Chương 9 — Next.js: quyết định render ở đâu và lúc nào

> **Sau chương này bạn làm được gì**
> - Tạo được một dự án Next.js 16 App Router và giải thích được từng thư mục trong `src/app`
> - Đặt đúng file cho một route mới: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
> - Nói được một component nên là Server Component hay Client Component, và vì sao
> - Lấy dữ liệu từ database ngay trong Server Component mà không viết một dòng `fetch` nào
> - Viết một form gửi dữ liệu lên server bằng Server Action, có trạng thái chờ và lỗi theo field
> - Chỉ ra được biến môi trường nào an toàn để lộ ra trình duyệt và biến nào thì không
>
> **Bạn cần có trước:** Chương 8 (React), Node 22 trở lên, và một terminal đã quen dùng.   **Thời gian ước lượng:** 200 phút

Cuối Chương 8, Đức có một `ItemList` chạy được với dữ liệu tĩnh viết cứng trong file. Câu hỏi tiếp theo tự nó xuất hiện: dữ liệu thật nằm ở đâu, và ai đi lấy nó?

Cách làm mà phần lớn tài liệu React dạy là như thế này. Trang tải về một file JavaScript rỗng, React chạy trong trình duyệt, một `useEffect` gọi `fetch("/api/items")`, server trả JSON, rồi danh sách mới hiện ra. Cách này chạy được. Nhưng thử đếm những gì xảy ra trước khi người dùng nhìn thấy món đồ đầu tiên: tải HTML rỗng, tải bundle JavaScript, chạy React, gửi thêm một request nữa qua mạng, chờ server truy vấn database, rồi mới vẽ. Trên máy tính của Đức nối wifi trường thì nhanh. Trên điện thoại Android đời cũ của một bạn học sinh, ở góc sân trường sóng yếu, đó là vài giây nhìn màn hình trắng.

Còn một vấn đề nữa, ít ai nói tới lúc mới học: cái `/api/items` kia là một endpoint công khai. Bạn phải tự viết nó, tự kiểm tra quyền truy cập ở đó, tự định nghĩa hình dạng JSON trả về, và tự giữ cho type ở hai đầu khớp nhau. Toàn bộ công việc ấy chỉ để đưa dữ liệu từ server sang một component mà, xét cho cùng, cũng đang chạy trên cùng một dự án.

Next.js đặt lại câu hỏi. Thay vì hỏi "làm sao lấy dữ liệu về trình duyệt", nó hỏi: **HTML này nên được dựng ở đâu, và vào lúc nào?** Có ba câu trả lời — dựng trên máy người dùng lúc họ mở trang, dựng trên server ngay khi có request, hoặc dựng sẵn từ lúc bạn deploy. Next.js cho bạn chọn từng câu trả lời cho từng phần của từng trang, và đó là toàn bộ giá trị của framework này.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Một quán ăn có ba cách phục vụ. Nấu sẵn từ sáng và hâm lại — nhanh nhất, nhưng món phải là món không đổi. Nấu ngay khi khách gọi — chậm hơn chút, nhưng đúng khẩu vị từng người. Hoặc đưa nguyên liệu cho khách tự nấu tại bàn — linh hoạt nhất, nhưng khách phải chờ lâu nhất và phải biết nấu. Một trang web cũng vậy. Next.js là cái bếp cho phép bạn chọn cách phục vụ riêng cho từng món trong cùng một bữa.

---

## 9.1 Ba nơi có thể dựng HTML, và cái giá của từng nơi

Trước khi gõ lệnh nào, cần nắm ba lựa chọn, vì mọi thứ còn lại trong chương đều là hệ quả của chúng.

**Dựng trên trình duyệt.** Server gửi về một file HTML gần như rỗng cộng một đống JavaScript. Trình duyệt chạy JavaScript đó, và JavaScript dựng ra giao diện. Ưu điểm là sau lần tải đầu, mọi thao tác đều rất nhanh vì không phải hỏi server nữa. Nhược điểm là lần tải đầu chậm, máy yếu thì càng chậm, và công cụ tìm kiếm nhìn vào chỉ thấy trang rỗng.

**Dựng trên server khi có request.** Server chạy code React, tạo ra HTML hoàn chỉnh, gửi về. Trình duyệt hiện nội dung ngay, không cần chờ JavaScript. Dữ liệu luôn mới. Cái giá là mỗi request tốn một chút thời gian xử lý ở server, và server phải đang chạy.

**Dựng sẵn lúc deploy.** Trang được tạo ra một lần lúc bạn đưa code lên, rồi nằm đó như một file tĩnh. Nhanh nhất, rẻ nhất. Cái giá là nội dung đứng yên cho tới lần deploy sau.

Trong LostLink, cả ba đều có chỗ dùng. Trang giới thiệu ở `(marketing)` không đổi mấy tháng một lần — dựng sẵn. Feed đồ thất lạc phải luôn mới — dựng trên server khi có request. Còn ô quét mã QR bằng camera thì bắt buộc chạy trên trình duyệt, vì camera nằm ở đó chứ không nằm ở server.

Điểm quan trọng nhất, và cũng là thứ tách Next.js App Router khỏi mọi thứ trước nó: **ba lựa chọn này không áp cho cả trang, mà áp cho từng phần của trang.** Một trang chi tiết item có thể có phần tiêu đề dựng sẵn, phần thông tin dựng trên server, và phần nút "Đây là đồ của tôi" chạy trên trình duyệt — cả ba nằm trong cùng một màn hình.

---

## 9.2 Tạo dự án

Mở terminal, đi tới thư mục bạn muốn chứa dự án, rồi chạy lệnh dưới đây.

```bash
# chạy trong thư mục cha của dự án, ví dụ D:\PROJECTS
npx create-next-app@latest lostlink-school
```

Công cụ hỏi một loạt câu. Với LostLink, trả lời như sau.

| Câu hỏi | Trả lời | Vì sao |
|---|---|---|
| Would you like to use TypeScript? | Yes | Chương 7 đã giải thích; toàn dự án dùng strict mode |
| Would you like to use ESLint? | Yes | Bắt lỗi trước khi chạy |
| Would you like to use Tailwind CSS? | Yes | Chương 25 sẽ dùng tới `@theme` của Tailwind 4 |
| Would you like your code inside a `src/` directory? | Yes | Tách code khỏi file cấu hình ở gốc |
| Would you like to use App Router? | Yes | Toàn bộ chương này nói về App Router |
| Would you like to use Turbopack? | Yes | Mặc định của Next 16, dựng nhanh hơn hẳn |
| Would you like to customize the import alias? | No (giữ `@/*`) | `@/` trỏ tới `src/`, dùng suốt cả sách |

Xong, vào thư mục và chạy thử.

```bash
# chạy trong thư mục lostlink-school/
npm run dev
```

Terminal in ra một địa chỉ, thường là `http://localhost:3000`. Mở trình duyệt vào đó, bạn thấy trang mẫu của Next.js. Từ đây trở đi, mọi file bạn sửa sẽ tự động hiện lên trình duyệt mà không cần tải lại trang.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mọi lệnh trong chương này chạy ở terminal, tại thư mục gốc của dự án — thư mục có file `package.json`. Trên Windows 11, dùng Windows Terminal với PowerShell là đủ; không cần cài Git Bash cho chương này. Nếu lệnh báo `npm không được nhận diện`, nghĩa là Node chưa được cài hoặc chưa vào PATH, quay lại Chương 03 của phần Mở đầu.

---

## 9.3 Cây thư mục, và một quy tắc duy nhất phải nhớ

Sau khi tạo xong, thư mục trông như thế này. Phần dưới đây đã lược bớt những file bạn chưa cần quan tâm.

```text
lostlink-school/
├── package.json          # danh sách dependency và các lệnh npm run
├── next.config.ts        # cấu hình của Next.js
├── tsconfig.json         # cấu hình TypeScript, chứa alias "@/*"
├── public/               # file tĩnh, truy cập bằng /ten-file.png
└── src/
    └── app/
        ├── layout.tsx    # khung bọc mọi trang, bắt buộc phải có
        ├── page.tsx      # trang tại địa chỉ /
        └── globals.css   # CSS toàn cục
```

Quy tắc duy nhất phải nhớ về App Router: **cấu trúc thư mục bên trong `src/app` chính là cấu trúc địa chỉ URL.** Không có file cấu hình route nào cả. Muốn có địa chỉ `/feed`, tạo thư mục `src/app/feed/` và đặt trong đó một file `page.tsx`.

Cấu trúc của LostLink sau khi dựng đủ sẽ như sau. Bạn chưa cần tạo hết ngay bây giờ, nhưng nhìn trước sẽ dễ hình dung phần còn lại của chương.

```text
src/app/
├── layout.tsx                  # khung gốc: html, body, font, provider
├── globals.css
├── (marketing)/                # route group — không xuất hiện trong URL
│   ├── layout.tsx              # header và footer riêng cho trang giới thiệu
│   ├── page.tsx                # địa chỉ /
│   └── gioi-thieu/page.tsx     # địa chỉ /gioi-thieu
├── (app)/                      # khu vực cần đăng nhập
│   ├── layout.tsx              # sidebar, thanh thông báo
│   ├── feed/page.tsx           # /feed
│   ├── bao-mat/page.tsx        # /bao-mat
│   ├── bao-nhat/page.tsx       # /bao-nhat
│   └── item/[id]/page.tsx      # /item/clx123...
├── (auth)/
│   ├── dang-nhap/page.tsx      # /dang-nhap
│   └── dang-ky/page.tsx        # /dang-ky
├── q/[code]/page.tsx           # /q/A7K2 — trang QR
└── api/
    └── stream/items/route.ts   # /api/stream/items — kênh SSE
```

---

## 9.4 Bảy tên file có ý nghĩa đặc biệt

Bên trong mỗi thư mục route, Next.js nhận ra một số tên file và gán cho chúng vai trò cố định. Đây là bảng đầy đủ những tên bạn sẽ dùng.

| Tên file | Vai trò | Chạy ở đâu |
|---|---|---|
| `page.tsx` | Nội dung của địa chỉ đó. Không có file này thì địa chỉ không tồn tại | Server (mặc định) |
| `layout.tsx` | Khung bọc `page.tsx` và mọi route con. **Không** vẽ lại khi chuyển giữa các route con | Server (mặc định) |
| `loading.tsx` | Hiện tự động trong lúc `page.tsx` đang chờ dữ liệu | Server |
| `error.tsx` | Hiện khi có exception trong nhánh đó. Nhận `error` và `reset` | Bắt buộc Client |
| `not-found.tsx` | Hiện khi code gọi `notFound()` hoặc địa chỉ không khớp route nào | Server |
| `route.ts` | Endpoint HTTP thay cho `page.tsx`. Không thể cùng thư mục với `page.tsx` | Server |
| `template.tsx` | Giống `layout.tsx` nhưng dựng lại từ đầu ở mỗi lần chuyển route | Server |

Khác biệt giữa `layout.tsx` và `template.tsx` đáng nói kỹ, vì nó là chỗ hay nhầm. Layout được dựng một lần và giữ nguyên state khi người dùng chuyển từ `/feed` sang `/bao-mat` — nhờ vậy vị trí cuộn của sidebar và trạng thái mở của menu không bị mất. Template thì ngược lại, mỗi lần chuyển route là một lần dựng mới. Bạn cần template khi muốn một hiệu ứng xuất hiện chạy lại ở mỗi trang, hoặc khi một effect phải chạy lại sau mỗi lần chuyển. Trong LostLink, tất cả đều là layout; không có template nào.

Đây là layout gốc, file bắt buộc phải có ở `src/app/`:

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "LostLink School",
    template: "%s · LostLink School",
  },
  description:
    "Hệ thống báo mất đồ và trả lại đồ thất lạc trong trường học.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
```

Dòng 5–12 khai báo metadata, mục 9.13 sẽ nói kỹ. Dòng 14–16 nhận `children` — chính là nội dung của route con đang được hiển thị. Dòng 18–22 là hai thẻ `<html>` và `<body>` duy nhất trong cả ứng dụng; không layout nào khác được viết lại hai thẻ này.

Còn đây là một trang lỗi, để ý dòng đầu tiên:

```tsx
// src/app/(app)/error.tsx
"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="error-panel">
      <h2>Có lỗi khi tải khu vực này</h2>
      <p>Mã tham chiếu: {error.digest ?? "không có"}</p>
      <button type="button" onClick={() => reset()}>
        Thử lại
      </button>
    </div>
  );
}
```

`error.tsx` bắt buộc là Client Component, vì nó phải gắn được `onClick` cho nút thử lại. Hàm `reset` bảo Next.js dựng lại nhánh route bị lỗi. Trường `digest` là mã băm của thông báo lỗi gốc — ở production, Next.js giấu chi tiết lỗi khỏi người dùng và chỉ để lại mã này, để bạn tra trong log server. Đó là một quyết định bảo mật, không phải sự bất tiện.

> **CHẾ ĐỘ HỎNG.** Tạo thư mục `src/app/thong-ke/` nhưng đặt file tên `Page.tsx` viết hoa, hoặc `index.tsx`, thì vào `/thong-ke` sẽ ra 404. Next.js chỉ nhận đúng tên `page.tsx` viết thường. Trên Windows, hệ thống file không phân biệt hoa thường nên trên máy bạn có thể vẫn chạy, rồi lên server Linux thì hỏng — kiểu lỗi mất nhiều giờ nhất để dò. Sửa theo thứ tự: kiểm tra tên file đúng từng ký tự, kiểm tra file có `export default` không, kiểm tra thư mục có nằm nhầm trong `pages/` không.

---

## 9.5 Route group, dynamic segment, catch-all

Ba quy ước đặt tên thư mục bổ sung, và cả ba đều dùng trong LostLink.

**Route group — dấu ngoặc tròn.** Thư mục có tên nằm trong ngoặc tròn không xuất hiện trong URL. Nó chỉ tồn tại để nhóm các route lại và cho chúng chung một layout.

```text
src/app/(marketing)/page.tsx        →  /
src/app/(marketing)/gioi-thieu/     →  /gioi-thieu
src/app/(app)/feed/page.tsx         →  /feed
```

Chữ `(marketing)` và `(app)` biến mất khỏi địa chỉ. Nhờ vậy trang chủ và trang giới thiệu dùng chung một layout có header quảng bá, còn feed và các trang bên trong dùng layout có sidebar và chuông thông báo — mà người dùng không thấy dấu vết nào của cách chia đó trên thanh địa chỉ.

**Dynamic segment — dấu ngoặc vuông.** Thư mục tên `[id]` khớp với bất kỳ đoạn nào ở vị trí đó, và giá trị được truyền vào trang qua `params`.

```tsx
// src/app/(app)/item/[id]/page.tsx
import { notFound } from "next/navigation";
import { getItemById } from "@/server/services/item";

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await getItemById(id);
  if (!item) notFound();

  return (
    <article>
      <h1>{item.title}</h1>
      <p>{item.description}</p>
    </article>
  );
}
```

Chú ý dòng 8: `params` là một **Promise**, không phải object thường. Đây là thay đổi của Next.js 15 còn giữ nguyên ở 16, và là nguồn của rất nhiều lỗi khi chép code cũ từ Internet. Phải `await` nó ở dòng 10 trước khi lấy `id`. Cùng quy tắc đó áp cho `searchParams`.

Dòng 12 gọi `notFound()`. Hàm này ném một exception đặc biệt, Next.js bắt lấy và hiển thị `not-found.tsx` gần nhất, đồng thời trả về mã HTTP 404 đúng chuẩn. Đừng tự trả về JSX "Không tìm thấy" — làm vậy thì trang vẫn trả mã 200, và công cụ tìm kiếm sẽ lập chỉ mục một trang rỗng.

**Catch-all — dấu ba chấm trong ngoặc vuông.** `[...slug]` khớp với mọi đoạn còn lại, và `params.slug` là một mảng.

```text
src/app/docs/[...slug]/page.tsx
  /docs/a          →  slug = ["a"]
  /docs/a/b/c      →  slug = ["a", "b", "c"]
  /docs            →  không khớp
```

Muốn khớp cả `/docs` thì dùng `[[...slug]]` với hai lớp ngoặc, gọi là optional catch-all. LostLink dùng catch-all đúng một chỗ: trang tài liệu hướng dẫn sử dụng, nơi cấu trúc mục lục do nội dung quyết định chứ không do code quyết định.

> **DỪNG LẠI VÀ THỬ.** Tạo `src/app/(app)/item/[id]/page.tsx` với nội dung tối giản: `export default async function P({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <p>Item: {id}</p>; }`. Chạy `npm run dev`, mở `/item/abc` rồi `/item/xin-chao`. Sau đó thử cố tình bỏ `await` đi và xem thông báo lỗi trông ra sao — nhớ mặt thông báo đó, bạn sẽ gặp lại nó nhiều lần.

---

## 9.6 Server Component và Client Component: ranh giới quan trọng nhất trong chương

Đây là khái niệm phân biệt App Router với mọi thứ bạn đã học ở Chương 8, và cũng là chỗ gây nhầm lẫn nhiều nhất.

Trong App Router, **mọi component mặc định là Server Component** — nó chạy trên server, một lần, và kết quả gửi về trình duyệt dưới dạng đã dựng sẵn. Code của nó không bao giờ được đóng gói vào bundle JavaScript gửi cho người dùng.

Hệ quả rất cụ thể. Một Server Component gọi thẳng được database, đọc được biến môi trường chứa mật khẩu, đọc được file trên đĩa server. Đổi lại, nó không có `useState`, không có `useEffect`, không gắn được `onClick`, không đụng được `window` — vì lúc nó chạy, chưa có trình duyệt nào tồn tại.

Khi cần những thứ đó, bạn đánh dấu file bằng directive `"use client"` ở dòng đầu tiên. Từ đó, component ấy và mọi thứ nó import trở thành Client Component: code được gửi về trình duyệt và chạy ở đó, đúng như React bạn học ở Chương 8.

| Bạn cần | Loại component |
|---|---|
| Truy vấn database, gọi ORM | Server |
| Đọc secret, API key, biến môi trường không có tiền tố `NEXT_PUBLIC_` | Server |
| Hiển thị nội dung đọc xong là xong | Server |
| Giảm dung lượng JavaScript gửi về máy người dùng | Server |
| `useState`, `useReducer`, `useEffect` | Client |
| `onClick`, `onChange`, `onSubmit` | Client |
| `window`, `localStorage`, `navigator`, camera, geolocation | Client |
| Thư viện chỉ chạy được trên trình duyệt (`@zxing/browser`, biểu đồ tương tác) | Client |
| Context provider, `useContext` | Client |

Quy tắc thực hành: **đẩy ranh giới `"use client"` xuống càng sâu càng tốt.** Đừng đánh dấu cả trang là client chỉ vì có một cái nút. Hãy tách riêng cái nút đó ra file của nó.

Xem một trang thật của LostLink để thấy ranh giới nằm ở đâu:

```tsx
// src/app/(app)/feed/page.tsx
import { Suspense } from "react";
import { listActiveItems } from "@/server/services/item";
import { ItemCard } from "@/components/item/ItemCard";
import { ItemFilterBar } from "@/components/item/ItemFilterBar";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; q?: string }>;
}) {
  const { kind, q } = await searchParams;
  const items = await listActiveItems({ kind, keyword: q });

  return (
    <main>
      <h1>Đồ thất lạc trong trường</h1>
      <Suspense fallback={<p>Đang tải bộ lọc...</p>}>
        <ItemFilterBar />
      </Suspense>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <ItemCard item={item} />
          </li>
        ))}
      </ul>
    </main>
  );
}
```

Trang này là Server Component — không có `"use client"`. Dòng 13 gọi thẳng hàm truy vấn database. `ItemCard` cũng là Server Component vì nó chỉ hiển thị dữ liệu. Chỉ `ItemFilterBar` có `"use client"`, vì nó chứa ô tìm kiếm và các nút lọc cần `useState`.

Kết quả: bundle JavaScript gửi về trình duyệt chỉ chứa `ItemFilterBar`, không chứa `FeedPage` và không chứa `ItemCard`. Danh sách hai trăm món đồ được dựng thành HTML ở server và gửi về dạng chữ.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ về một tờ báo giấy có kèm vài miếng dán tương tác. Phần lớn tờ báo là chữ in sẵn — đọc là hiểu, không cần thao tác gì. Vài chỗ có miếng dán mà bạn gạt qua gạt lại được. Nhà in không cần gửi kèm cả cái máy in cho từng độc giả chỉ vì có mấy miếng dán ấy; họ in chữ sẵn, và chỉ gắn cơ cấu tương tác vào đúng chỗ cần. Server Component là phần chữ in sẵn, Client Component là mấy miếng dán.

---

## 9.7 Lỗi kinh điển: "You're importing a component that needs useState"

Sớm hay muộn bạn cũng gặp thông báo này, và nó dài đến mức dễ hoảng:

```text
Error: You're importing a component that needs `useState`.
This React Hook only works in a Client Component.
To fix, mark the file (or its parent) with the `"use client"` directive.
```

Cơ chế phía sau rất đơn giản khi đã hiểu. Bạn viết một component dùng `useState`, quên đặt `"use client"`, rồi import nó vào một Server Component. Next.js cố dựng nó trên server, gặp `useState`, và dừng lại.

Ba cách sửa, và bạn phải chọn đúng cách chứ không phải cách nào cũng được.

**Cách một, thường đúng: thêm `"use client"` vào chính file có hook.** Đặt ở dòng đầu tiên tuyệt đối, trước cả `import`. Nếu component đó thật sự cần state, đây là câu trả lời.

**Cách hai, thường sai: thêm `"use client"` vào trang cha.** Chạy được ngay, nên rất hấp dẫn. Nhưng đánh dấu `page.tsx` là client sẽ kéo theo mọi thứ nó import cũng thành client, kể cả `ItemCard` vốn không cần. Bundle phình ra, và tệ hơn, trang không còn gọi được database nữa — bạn vừa phá mất thứ giá trị nhất của App Router.

**Cách ba, đúng khi cách một không áp dụng được: tách component.** Trường hợp hay gặp là một component vừa cần đọc database vừa cần một nút bấm. Tách làm hai: phần đọc dữ liệu ở lại server, phần tương tác ra một file riêng có `"use client"`, rồi truyền dữ liệu xuống bằng props.

Có một chi tiết cứu bạn khỏi rất nhiều lần tách file không cần thiết: **Server Component truyền được xuống Client Component qua `children`.**

```tsx
// src/components/layout/Collapsible.tsx
"use client";

import { useState, type ReactNode } from "react";

export function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button type="button" onClick={() => setOpen((v) => !v)}>
        {title} {open ? "▲" : "▼"}
      </button>
      {open && <div>{children}</div>}
    </section>
  );
}
```

Dùng nó từ một Server Component:

```tsx
// src/app/(app)/thong-ke/page.tsx
import { Collapsible } from "@/components/layout/Collapsible";
import { getWeeklyStats } from "@/server/services/stats";

export default async function StatsPage() {
  const stats = await getWeeklyStats();
  return (
    <Collapsible title="Chi tiết theo lớp">
      <ul>
        {stats.byClass.map((row) => (
          <li key={row.classId}>
            {row.className}: {row.returnedCount} món đã trả
          </li>
        ))}
      </ul>
    </Collapsible>
  );
}
```

`Collapsible` là Client Component, nhưng cái `<ul>` bên trong nó vẫn được dựng ở server. Lý do: `Collapsible` không *import* danh sách đó, nó chỉ nhận một mảnh đã dựng sẵn qua `children`. Ranh giới client bị chặn lại ở lời gọi `import`, không lan qua `children`.

> **CHẾ ĐỘ HỎNG.** Một biến thể của lỗi này là `Error: Event handlers cannot be passed to Client Component props`. Nó xuất hiện khi Server Component cố truyền một hàm xuống làm prop, kiểu `<Button onClick={() => ...} />`. Hàm không gửi qua mạng được, nên Next.js chặn. Sửa theo thứ tự: xác định thứ cần tương tác, tách nó thành một Client Component tự chứa handler của mình, rồi từ server chỉ truyền xuống dữ liệu thuần — chuỗi, số, object, mảng — chứ không truyền hàm.

---

## 9.8 Lấy dữ liệu ngay trong Server Component

Đây là chỗ App Router tiết kiệm nhiều công sức nhất. Vì Server Component chạy trên server, nó gọi thẳng được database. Không cần route `/api/items`, không cần `fetch`, không cần khai type cho JSON hai lần.

```ts
// src/server/services/item.ts
import { prisma } from "@/server/db";

export async function listActiveItems(opts: {
  kind?: string;
  keyword?: string;
}) {
  return prisma.item.findMany({
    where: {
      status: "ACTIVE",
      ...(opts.kind === "LOST" || opts.kind === "FOUND"
        ? { kind: opts.kind }
        : {}),
      ...(opts.keyword ? { searchText: { contains: opts.keyword } } : {}),
    },
    include: { location: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
}
```

Trang ở mục 9.6 chỉ cần `await listActiveItems(...)` là xong. Kiểu dữ liệu trả về được TypeScript suy ra tự động từ Prisma, nên nếu bạn đổi schema database thì trang báo lỗi đỏ ngay tại chỗ, trước khi chạy. Với cách viết `fetch` truyền thống, đổi schema xong trang vẫn compile và chỉ hỏng lúc chạy thật.

**Một component async là chuyện bình thường ở đây.** Server Component được phép khai `async` và `await` thẳng trong thân hàm. Client Component thì không — muốn đợi dữ liệu ở phía client, bạn dùng `use()` như mục 8.13 đã trình bày.

**Nhiều truy vấn độc lập thì chạy song song.** Viết tuần tự làm tổng thời gian cộng dồn một cách vô ích:

```tsx
// Chậm — hai truy vấn nối đuôi nhau
const item = await getItemById(id);
const suggestions = await getMatchSuggestions(id);

// Nhanh — hai truy vấn chạy cùng lúc
const [item, suggestions] = await Promise.all([
  getItemById(id),
  getMatchSuggestions(id),
]);
```

Chỉ dùng `Promise.all` khi hai truy vấn thật sự độc lập. Nếu truy vấn thứ hai cần kết quả của truy vấn thứ nhất thì buộc phải tuần tự, và lúc đó `<Suspense>` ở mục 9.12 mới là công cụ đúng.

> **TỪ HỆ THỐNG THẬT.** LostLink không có route `/api/items`. Mọi thao tác đọc dữ liệu đi qua các hàm ở `src/server/services/`, và Server Component gọi thẳng chúng. Thư mục `src/app/api/` chỉ chứa đúng ba thứ: kênh SSE cho thông báo realtime, callback của Auth.js, và endpoint xuất CSV. Mục 9.10 giải thích vì sao chỉ có ba.

---

## 9.9 Server Actions: form không cần một dòng `fetch` nào

Đọc dữ liệu đã gọn. Còn ghi dữ liệu — tạo item mới, duyệt một yêu cầu nhận đồ — thì sao?

**Server Action** là một hàm async chạy trên server nhưng gọi được từ client như một hàm thường. Bạn đánh dấu nó bằng directive `"use server"`. Next.js tự tạo endpoint phía sau, tự lo việc gửi dữ liệu, tự lo việc nhận kết quả về. Bạn không thấy endpoint đó, và không cần thấy.

```ts
// src/server/actions/item.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/server/db";
import { requireUser } from "@/server/session";

const CreateItemSchema = z.object({
  title: z.string().trim().min(3, "Tên món đồ cần ít nhất 3 ký tự"),
  description: z.string().trim().min(10, "Mô tả cần ít nhất 10 ký tự"),
  locationId: z.string().min(1, "Chọn vị trí"),
});

export type CreateItemState = {
  ok: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
};

export async function createFoundItem(
  _prev: CreateItemState,
  formData: FormData,
): Promise<CreateItemState> {
  const user = await requireUser();

  const parsed = CreateItemSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    locationId: formData.get("locationId"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { ok: false, error: null, fieldErrors };
  }

  const item = await prisma.item.create({
    data: {
      ...parsed.data,
      kind: "FOUND",
      status: "ACTIVE",
      happenedAt: new Date(),
      reporterId: user.id,
    },
  });

  revalidatePath("/feed");
  redirect(`/item/${item.id}`);
}
```

Dòng 2 đánh dấu cả file là code chỉ chạy trên server. Dòng 26 kiểm tra người dùng đã đăng nhập — **bước này bắt buộc**, và lý do nằm ở hộp cảnh báo bên dưới. Dòng 28–32 đọc dữ liệu từ `FormData` rồi kiểm tra bằng Zod. Dòng 34–40 gom lỗi theo từng field để giao diện hiển thị đúng chỗ. Dòng 42–51 ghi vào database. Dòng 53 báo cho Next.js rằng trang `/feed` đã cũ và cần dựng lại. Dòng 54 chuyển người dùng sang trang chi tiết của món vừa tạo.

Phía giao diện, form nối vào action bằng `useActionState` — đúng như bạn đã học ở mục 8.13:

```tsx
// src/components/item/ReportFoundForm.tsx
"use client";

import { useActionState } from "react";
import { createFoundItem, type CreateItemState } from "@/server/actions/item";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: CreateItemState = { ok: false, error: null, fieldErrors: {} };

export function ReportFoundForm({
  locations,
}: {
  locations: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(createFoundItem, initialState);

  return (
    <form action={formAction}>
      <label htmlFor="title">Tên món đồ</label>
      <input id="title" name="title" required />
      {state.fieldErrors.title && <p role="alert">{state.fieldErrors.title}</p>}

      <label htmlFor="description">Mô tả chi tiết</label>
      <textarea id="description" name="description" rows={4} />
      {state.fieldErrors.description && (
        <p role="alert">{state.fieldErrors.description}</p>
      )}

      <label htmlFor="locationId">Nhặt được ở đâu</label>
      <select id="locationId" name="locationId">
        {locations.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name}
          </option>
        ))}
      </select>

      <SubmitButton>Đăng tin nhặt được</SubmitButton>
    </form>
  );
}
```

Không có `onSubmit`. Không có `preventDefault`. Không có `fetch`. Không có `JSON.stringify`. Không có endpoint nào để đặt tên và bảo trì.

Một lợi ích ít được nhắc: form này gửi được **ngay cả khi JavaScript chưa tải xong**. Trình duyệt gửi form theo cách cổ điển, server xử lý, trả về trang mới. Khi JavaScript đã sẵn sàng, React tiếp quản và gửi bằng `fetch` ngầm để không phải tải lại trang. Với học sinh dùng mạng yếu ở sân trường, khác biệt này là thật.

> **CHẾ ĐỘ HỎNG.** Đây là sai lầm bảo mật nguy hiểm nhất của cả chương. Server Action *là* một endpoint công khai, dù bạn không nhìn thấy địa chỉ của nó. Bất kỳ ai cũng gửi request thẳng tới nó được, không cần đi qua giao diện của bạn. Vì vậy **mọi Server Action phải tự kiểm tra quyền ngay dòng đầu tiên** — không được tin rằng "chỉ admin mới thấy cái nút này nên chỉ admin mới gọi được". Trong LostLink, mọi action bắt đầu bằng `requireUser()` hoặc `requireRole("ADMIN")`, và Chương 16 sẽ dựng lại đầy đủ lớp bảo vệ đó.

---

## 9.10 Route Handler: khi nào thật sự cần

Nếu Server Action lo được việc ghi và Server Component lo được việc đọc, còn chỗ nào cho `route.ts`?

Một `route.ts` xuất ra các hàm mang tên method HTTP và trả về `Response` thô:

```ts
// src/app/api/stream/items/route.ts
import { requireUser } from "@/server/session";
import { subscribeToItemEvents } from "@/server/notifications/stream";

export async function GET(request: Request) {
  const user = await requireUser();

  const stream = new ReadableStream({
    start(controller) {
      const unsubscribe = subscribeToItemEvents(user.id, (event) => {
        controller.enqueue(`data: ${JSON.stringify(event)}\n\n`);
      });
      request.signal.addEventListener("abort", unsubscribe);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
```

Bốn tình huống thật sự cần Route Handler, và ngoài bốn tình huống này thì gần như không cần.

Thứ nhất, khi **bên gọi không phải trang web của bạn** — ứng dụng di động, script của người khác, hoặc một hệ thống khác trong trường. Server Action chỉ gọi được từ React trong cùng ứng dụng.

Thứ hai, khi bạn cần **kiểm soát response ở mức thô**: đặt header riêng, trả về một stream như ví dụ trên, hoặc trả về file nhị phân. Trong LostLink, endpoint xuất báo cáo CSV thuộc loại này, vì nó phải đặt `Content-Disposition` để trình duyệt tải file về.

Thứ ba, khi **hệ thống bên ngoài gọi vào** theo một giao thức đã định trước: callback OAuth của Auth.js, webhook từ dịch vụ email.

Thứ tư, khi cần một **endpoint kiểm tra sức khoẻ** cho công cụ giám sát — một `GET /api/health` trả về `{ ok: true }`.

| Cần làm gì | Dùng gì |
|---|---|
| Hiển thị dữ liệu trên một trang | Server Component gọi thẳng service |
| Người dùng gửi form, bấm nút để đổi dữ liệu | Server Action |
| App di động hoặc bên thứ ba cần dữ liệu | Route Handler |
| Stream, tải file, header đặc biệt | Route Handler |
| Webhook, callback OAuth | Route Handler |

Một ràng buộc kỹ thuật đáng nhớ: `route.ts` và `page.tsx` **không nằm chung một thư mục được**. Cả hai đều muốn xử lý cùng một địa chỉ, và Next.js không có cách nào phân xử.

---

## 9.11 Cache trong Next 16: `"use cache"` và `cacheLife`

Đây là phần thay đổi nhiều nhất giữa các phiên bản Next.js, nên hãy đọc kỹ và bỏ qua mọi bài viết cũ bạn tìm được trên mạng.

Ở Next.js 16, mặc định là **không cache**. Một truy vấn database trong Server Component sẽ chạy lại ở mỗi request. Đây là mặc định an toàn: dữ liệu luôn mới, và bạn không bị bất ngờ vì trang hiển thị thông tin cũ.

Muốn cache, bạn phải nói ra. Directive `"use cache"` đánh dấu một hàm, một file, hoặc một component là có thể cache được.

```ts
// src/server/services/location.ts
import { prisma } from "@/server/db";

export async function listLocations() {
  "use cache";
  return prisma.location.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
}
```

Danh sách vị trí trong trường thay đổi vài lần một năm, nên chạy lại truy vấn ở mỗi lần có người mở form báo mất đồ là lãng phí. Một dòng `"use cache"` là đủ.

Tính năng này bật bằng cấu hình:

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
};

export default nextConfig;
```

**`cacheLife` đặt thời gian sống của cache.** Không có nó, Next.js dùng mặc định. Có nó, bạn nói rõ dữ liệu này cũ bao lâu thì chấp nhận được:

```ts
// src/server/services/stats.ts
import { unstable_cacheLife as cacheLife } from "next/cache";
import { prisma } from "@/server/db";

export async function getPublicCounters() {
  "use cache";
  cacheLife("hours");

  const [total, returned] = await Promise.all([
    prisma.item.count(),
    prisma.item.count({ where: { status: "RETURNED" } }),
  ]);
  return { total, returned };
}
```

Các mức có sẵn là `"seconds"`, `"minutes"`, `"hours"`, `"days"`, `"weeks"`, `"max"`, và bạn khai được mức riêng trong `next.config.ts`. Con số đếm trên trang chủ LostLink cũ vài giờ thì không ai để ý, nhưng nó tiết kiệm được hai truy vấn `COUNT` trên mỗi lượt xem trang chủ.

**Xoá cache khi dữ liệu đổi.** Hai hàm làm việc này. `revalidatePath("/feed")` bảo Next.js rằng mọi thứ đã cache cho địa chỉ `/feed` không còn đúng nữa. `revalidateTag("items")` làm cùng việc đó nhưng theo nhãn, và nhãn được gắn bằng `cacheTag` bên trong hàm đã đánh dấu `"use cache"`. Dùng tag khi cùng một dữ liệu xuất hiện ở nhiều địa chỉ và bạn không muốn liệt kê hết chúng ra.

Điểm cần nhớ khi viết Server Action: sau khi ghi dữ liệu, **phải** gọi `revalidatePath` hoặc `revalidateTag`. Quên bước này thì database đã đúng mà màn hình vẫn hiện dữ liệu cũ, và bạn sẽ đi tìm bug ở nhầm chỗ rất lâu.

> **ĐÁNH ĐỔI.** Cache đổi độ tươi của dữ liệu lấy tốc độ và tiền hạ tầng. Đánh đổi đó có lãi với thứ ít đổi và ai cũng thấy giống nhau: danh sách vị trí, trang giới thiệu, số liệu tổng. Nó lỗ nặng với thứ riêng của từng người hoặc phải chính xác từng giây: danh sách thông báo, trạng thái yêu cầu nhận đồ, mã bàn giao sáu số. Nguyên tắc an toàn cho người mới: không cache gì cả cho tới khi đo được rằng có chỗ chậm thật, rồi mới cache đúng chỗ đó. Cache sai gây ra loại bug tệ nhất — bug chỉ xảy ra với một số người dùng, ở một số thời điểm.

---

## 9.12 Streaming với `<Suspense>` và `loading.tsx`

Có một tình huống hay gặp: trang chi tiết item cần hai thứ dữ liệu. Thông tin món đồ lấy rất nhanh. Danh sách gợi ý ghép nối thì chậm, vì matching engine phải chấm điểm hàng trăm ứng viên.

Viết theo cách thường, người dùng chờ cả hai rồi mới thấy gì:

```tsx
// Chậm — trang trắng cho tới khi phần chậm nhất xong
const item = await getItemById(id);
const suggestions = await getMatchSuggestions(id);
```

**Streaming** cho phép server gửi HTML về từng phần: phần nào xong trước gửi trước, phần chậm gửi sau, và trình duyệt tự chèn vào đúng chỗ khi nó tới.

```tsx
// src/app/(app)/item/[id]/page.tsx
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getItemById } from "@/server/services/item";
import { MatchSuggestionList } from "@/components/item/MatchSuggestionList";
import { SuggestionSkeleton } from "@/components/item/SuggestionSkeleton";

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await getItemById(id);
  if (!item) notFound();

  return (
    <article>
      <h1>{item.title}</h1>
      <p>{item.description}</p>

      <h2>Có thể là món này</h2>
      <Suspense fallback={<SuggestionSkeleton />}>
        <MatchSuggestionList itemId={item.id} />
      </Suspense>
    </article>
  );
}
```

Dòng 14 chờ dữ liệu nhanh — trang không hiện được gì trước khi có nó. Dòng 23–25 bọc phần chậm trong `<Suspense>`: Next.js gửi ngay phần tiêu đề và mô tả kèm khung xương chờ, rồi khi `MatchSuggestionList` truy vấn xong, phần đó được gửi bổ sung và thay chỗ khung xương.

`MatchSuggestionList` là một Server Component async bình thường, tự `await` dữ liệu của mình:

```tsx
// src/components/item/MatchSuggestionList.tsx
import { getMatchSuggestions } from "@/server/matching/suggest";

export async function MatchSuggestionList({ itemId }: { itemId: string }) {
  const suggestions = await getMatchSuggestions(itemId);
  if (suggestions.length === 0) return <p>Chưa có gợi ý nào.</p>;
  return (
    <ul>
      {suggestions.map((s) => (
        <li key={s.id}>
          {s.title} — khớp {Math.round(s.score * 100)}%
        </li>
      ))}
    </ul>
  );
}
```

**`loading.tsx` là `<Suspense>` cho cả trang.** Đặt một file `loading.tsx` cạnh `page.tsx` thì Next.js tự bọc trang đó trong Suspense với nội dung của `loading.tsx` làm fallback. Người dùng bấm vào một item, khung trang hiện ra ngay lập tức kèm khung xương, thay vì đứng yên ở trang cũ vài giây rồi mới nhảy.

```tsx
// src/app/(app)/item/[id]/loading.tsx
export default function Loading() {
  return (
    <div className="skeleton-page" aria-busy="true" aria-live="polite">
      <div className="skeleton-line skeleton-line--title" />
      <div className="skeleton-line" />
      <div className="skeleton-line" />
    </div>
  );
}
```

Hai thuộc tính `aria-busy` và `aria-live` không phải trang trí. Chúng báo cho trình đọc màn hình biết vùng này đang tải, và Chương 41 sẽ quay lại chủ đề accessibility đầy đủ.

> **DỪNG LẠI VÀ THỬ.** Thêm `await new Promise((r) => setTimeout(r, 3000));` vào đầu hàm `getMatchSuggestions` để giả lập một truy vấn chậm. Mở trang chi tiết item và quan sát: tiêu đề hiện ngay, phần gợi ý hiện sau ba giây. Rồi bỏ `<Suspense>` đi, `await` thẳng trong trang, và mở lại. Ba giây màn hình trắng ấy chính là thứ streaming loại bỏ.

---

## 9.13 Metadata: thứ máy đọc được từ trang của bạn

Khi ai đó dán link LostLink vào nhóm chat của lớp, ứng dụng chat sẽ đọc metadata của trang để hiện ảnh xem trước và dòng mô tả. Công cụ tìm kiếm cũng đọc chúng.

Với trang có nội dung cố định, khai một object `metadata`:

```tsx
// src/app/(marketing)/gioi-thieu/page.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description:
    "LostLink School giúp học sinh báo mất đồ, người nhặt được đăng tin, và hệ thống tự ghép nối hai bên.",
};

export default function AboutPage() {
  return <main>...</main>;
}
```

Nhờ `template: "%s · LostLink School"` khai ở layout gốc, tiêu đề tab hiện thành `Giới thiệu · LostLink School`. Bạn viết phần riêng, layout lo phần chung.

Với trang có nội dung phụ thuộc dữ liệu, dùng hàm `generateMetadata`:

```tsx
// src/app/(app)/item/[id]/page.tsx
import type { Metadata } from "next";
import { getItemById } from "@/server/services/item";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const item = await getItemById(id);
  if (!item) return { title: "Không tìm thấy món đồ" };

  return {
    title: item.title,
    description: `${item.kind === "LOST" ? "Đang tìm" : "Nhặt được"} tại ${
      item.location?.name ?? "trong trường"
    }.`,
    openGraph: {
      title: item.title,
      images: item.images[0] ? [item.images[0].url] : [],
    },
  };
}
```

Chi phí của truy vấn `getItemById` ở đây không bị nhân đôi: Next.js gộp hai lời gọi giống hệt nhau trong cùng một request thành một, nên `generateMetadata` và `page.tsx` chia nhau cùng một kết quả.

---

## 9.14 Ba component có sẵn đáng dùng ngay

Next.js gói sẵn ba component thay thế cho ba thẻ HTML, và cả ba đều giải quyết một vấn đề cụ thể đo được.

**`next/link` thay cho `<a>`.** Ngoài việc chuyển trang mà không tải lại toàn bộ, `<Link>` tự tải trước dữ liệu của trang đích khi link lọt vào tầm nhìn của người dùng. Bấm vào thì trang hiện gần như tức thì.

```tsx
// src/components/item/ItemCard.tsx
import Link from "next/link";

<Link href={`/item/${item.id}`}>{item.title}</Link>
```

Vẫn dùng `<a>` cho link ra ngoài miền của bạn — `<Link>` không mang lại lợi ích gì ở đó.

**`next/image` thay cho `<img>`.** Ảnh học sinh chụp bằng điện thoại thường nặng ba tới năm megabyte. Gửi nguyên bản về máy người xem là lãng phí đường truyền của họ.

```tsx
// src/components/item/ItemPhoto.tsx
import Image from "next/image";

export function ItemPhoto({ url, title }: { url: string; title: string }) {
  return (
    <Image
      src={url}
      alt={`Ảnh món đồ: ${title}`}
      width={640}
      height={480}
      sizes="(max-width: 768px) 100vw, 640px"
    />
  );
}
```

`<Image>` tự nén ảnh, tự đổi sang định dạng nhẹ hơn nếu trình duyệt hỗ trợ, tự gửi kích thước phù hợp với màn hình đang xem, và tự hoãn tải những ảnh chưa cuộn tới. Hai thuộc tính `width` và `height` là bắt buộc — không phải để đặt kích thước hiển thị, mà để trình duyệt biết trước tỷ lệ và chừa sẵn chỗ, tránh việc nội dung nhảy chồm lên khi ảnh tải xong.

Ảnh lấy từ tên miền khác phải được khai trước trong cấu hình, nếu không Next.js từ chối tải:

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
};

export default nextConfig;
```

**`next/font` thay cho thẻ `<link>` tới Google Fonts.** Cách thông thường bắt trình duyệt hỏi máy chủ của Google trước khi vẽ được chữ, và cũng để lộ địa chỉ IP người dùng cho bên thứ ba.

```tsx
// src/app/layout.tsx
import { Be_Vietnam_Pro } from "next/font/google";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body>{children}</body>
    </html>
  );
}
```

Font được tải về và phục vụ từ chính máy chủ của bạn, không có request nào đi ra ngoài. Chú ý `subsets` có `"vietnamese"` — thiếu nó thì chữ có dấu sẽ rơi về font dự phòng của hệ thống và trông lệch hẳn so với phần còn lại.

---

## 9.15 Middleware, và tên mới của nó ở Next 16

Có những việc phải làm cho *mọi* request trước khi nó tới trang: chặn người chưa đăng nhập khỏi khu vực `(app)`, đổi hướng theo ngôn ngữ, gắn một header bảo mật.

Ở Next.js 16, quy ước này mang tên `proxy.ts`. Tên cũ `middleware.ts` vẫn chạy được nhưng đã bị đánh dấu là sẽ bỏ, và bạn sẽ thấy cảnh báo trong terminal — đây là chi tiết mà mọi bài viết trước năm 2026 đều nói theo tên cũ.

```ts
// src/proxy.ts
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const sessionToken = request.cookies.get("authjs.session-token");

  if (!sessionToken) {
    const loginUrl = new URL("/dang-nhap", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/feed/:path*", "/bao-mat/:path*", "/bao-nhat/:path*", "/toi/:path*"],
};
```

Dòng 5 đọc cookie. Dòng 7–11 đổi hướng người chưa đăng nhập về trang đăng nhập, kèm địa chỉ ban đầu để sau khi đăng nhập xong quay lại đúng chỗ. Dòng 16–18 giới hạn phạm vi — không có `matcher`, hàm này chạy cho cả file ảnh và file CSS, gây chậm không cần thiết.

Một ràng buộc phải nhớ: code ở đây chạy trong môi trường hạn chế, trước khi request tới ứng dụng của bạn. Không truy vấn database được, không dùng được thư viện Node đầy đủ. Nó chỉ nên đọc cookie hoặc header rồi quyết định cho đi tiếp hay đổi hướng.

Và điểm quan trọng hơn cả: **middleware không phải lớp bảo mật.** Nó chỉ chặn việc điều hướng bằng trình duyệt. Quyền truy cập thật sự phải được kiểm ở nơi dữ liệu được đọc và ghi — trong service và trong Server Action, đúng như mục 9.9 đã nhấn mạnh.

---

## 9.16 Biến môi trường, và cái bẫy `NEXT_PUBLIC_`

Chuỗi kết nối database, khoá bí mật của Auth.js, mật khẩu SMTP — những thứ này không được nằm trong code. Chúng nằm ở file `.env.local`, và file đó không bao giờ được commit lên Git.

```bash
# .env.local — file này nằm trong .gitignore, không bao giờ commit
DATABASE_URL="postgresql://lostlink:lostlink@localhost:5432/lostlink?schema=public"
AUTH_SECRET="chuoi-ngau-nhien-dai-sinh-bang-openssl-rand"
SMTP_PASSWORD="mat-khau-thu-that"
NEXT_PUBLIC_SCHOOL_NAME="THPT Nguyễn Du"
```

Next.js chia biến môi trường làm hai loại theo đúng một quy tắc: **biến có tiền tố `NEXT_PUBLIC_` được nhúng thẳng vào JavaScript gửi về trình duyệt; biến không có tiền tố đó chỉ tồn tại trên server.**

```ts
// src/server/db.ts — chạy trên server, đọc được biến bí mật
const url = process.env.DATABASE_URL;

// src/components/layout/Footer.tsx — chạy trên trình duyệt
const schoolName = process.env.NEXT_PUBLIC_SCHOOL_NAME;
```

Cái bẫy nằm ở chỗ nó im lặng. Nếu bạn đọc `process.env.SMTP_PASSWORD` trong một Client Component, không có lỗi nào cả — giá trị chỉ là `undefined`, và bạn sẽ đi tìm nguyên nhân ở nhầm chỗ. Còn nếu bạn "sửa" bằng cách đổi tên thành `NEXT_PUBLIC_SMTP_PASSWORD`, code chạy được ngay, và mật khẩu thật của bạn vừa được in vào file JavaScript mà mọi người tải về máy.

Phép thử trước khi thêm tiền tố `NEXT_PUBLIC_` vào bất cứ biến nào: *tôi có sẵn sàng dán giá trị này lên bảng tin trước cửa lớp không?* Nếu không, đừng thêm tiền tố. Hãy chuyển đoạn code cần nó sang phía server.

> **CHẾ ĐỘ HỎNG.** Có hai chi tiết ít người biết. Thứ nhất, biến `NEXT_PUBLIC_` được thay thế lúc **build**, không phải lúc chạy — đổi giá trị trong `.env` rồi khởi động lại `next start` mà không build lại thì giá trị cũ vẫn còn nguyên. Thứ hai, một secret đã từng bị lộ ra bundle thì đổi tên biến không cứu được: giá trị ấy đã nằm trong file mà ai đó tải về, và trong lịch sử Git nếu bạn lỡ commit. Cách xử lý duy nhất đúng là thu hồi giá trị cũ và sinh giá trị mới ở nơi cấp nó.

---

## 9.17 `dev`, `build`, `start`: ba lệnh khác nhau thật sự

`package.json` có sẵn ba script, và hiểu sai khác biệt giữa chúng dẫn tới câu "máy em chạy được mà" quen thuộc.

```bash
# chạy trong thư mục lostlink-school/
npm run dev     # máy chủ phát triển, tự tải lại khi sửa file
npm run build   # dựng bản production vào thư mục .next/
npm run start   # chạy bản đã dựng ở trên
```

`npm run dev` ưu tiên tốc độ vòng lặp sửa — xem. Code được dịch khi cần tới, không được rút gọn, thông báo lỗi đầy đủ và có chỉ dẫn. Đổi lại, trang chậm hơn thật, và một số hành vi khác hẳn bản production. Đáng chú ý nhất: ở chế độ dev, React chạy mỗi component *hai lần* trong Strict Mode để lộ ra những effect thiếu hàm dọn dẹp. Thấy log in hai lần ở dev là bình thường, không phải bug.

`npm run build` dựng bản thật: dịch toàn bộ TypeScript, kiểm tra type một lượt, rút gọn JavaScript, chia nhỏ bundle, và dựng sẵn những trang dựng sẵn được. Ở Next 16, Turbopack là bộ dựng mặc định cho cả bước này. Kết thúc, bạn nhận một bảng tóm tắt liệt kê từng route kèm cách nó được dựng — đây là bảng đáng đọc mỗi lần build, vì nó cho biết trang nào tĩnh, trang nào động, và bundle nào phình bất thường.

`npm run start` chạy bản vừa dựng. Đây mới là thứ giống production. Trước khi kết luận một tính năng "đã xong", hãy chạy `npm run build` rồi `npm run start` một lần — rất nhiều lỗi chỉ xuất hiện ở đây: một component thiếu `"use client"`, một biến môi trường quên khai, một trang gọi `window` trong lúc dựng ở server.

Chạy `npm run start` mà chưa `npm run build` sẽ báo lỗi không tìm thấy thư mục `.next`. Đó là thứ tự bắt buộc, không phải gợi ý.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink, `npm run build` cũng là bước kiểm type của cả dự án — không có lệnh `tsc` riêng trong quy trình thường ngày. Vì vậy thói quen đúng là build ít nhất một lần trước mỗi lần commit lớn. Chương 46 sẽ nối bước này vào Vercel, nơi mỗi lần push lên Git sẽ tự chạy đúng lệnh đó và từ chối bản build thất bại.

---

## 9.18 Tự kiểm tra

1. Ba nơi có thể dựng HTML là gì? Với mỗi nơi, nêu một trang của LostLink phù hợp và giải thích lý do.
2. Muốn có địa chỉ `/thong-ke/theo-lop`, bạn tạo những thư mục và file nào?
3. `layout.tsx` khác `template.tsx` ở điểm nào? Nêu một tình huống bắt buộc dùng template.
4. Vì sao `error.tsx` bắt buộc phải là Client Component còn `loading.tsx` thì không?
5. Thư mục `(marketing)` ảnh hưởng gì tới URL? Nó tồn tại để làm gì?
6. `params` trong một dynamic route có kiểu gì ở Next 16, và điều đó bắt bạn viết thêm cú pháp nào?
7. Component nào cần `"use client"` trong ba component sau, và vì sao: một thẻ hiển thị thông tin item; một nút mở hộp thoại xác nhận; một hàm truy vấn danh sách vị trí?
8. Vì sao đặt `"use client"` lên `page.tsx` là cách sửa sai cho lỗi "You're importing a component that needs useState"? Nêu hai hậu quả cụ thể.
9. Cơ chế nào cho phép một Client Component hiển thị nội dung được dựng ở server?
10. Server Action có phải endpoint công khai không? Hệ quả bảo mật là gì, và bạn phải viết dòng nào ở đầu mỗi action?
11. Kể bốn tình huống thật sự cần `route.ts` thay vì Server Action.
12. Sau khi Server Action ghi dữ liệu mà quên gọi `revalidatePath`, người dùng nhìn thấy gì?
13. `<Suspense>` khác `loading.tsx` ở phạm vi áp dụng như thế nào?
14. Biến `NEXT_PUBLIC_API_KEY` có an toàn không? Trả lời kèm phép thử ở mục 9.16.
15. Vì sao phải chạy `npm run build` rồi `npm run start` trước khi kết luận một tính năng đã xong?

---

## 9.19 Prompt cho chương này

### Prompt 1 — Dựng một route mới đủ bốn file

```text
# ROLE
Bạn là Next.js engineer thành thạo App Router của Next.js 16, quen với Server Component
mặc định và quy ước file trong thư mục app.

# CONTEXT
Dự án: LostLink School — web báo mất đồ và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Cấu trúc đã có: src/app/(app)/layout.tsx, src/app/(app)/feed/page.tsx.
Alias "@/" trỏ tới src/.
Đã có sẵn service src/server/services/item.ts với hàm:
  export async function getItemById(id: string): Promise<ItemDetail | null>;
Trong Next 16, params và searchParams là Promise và phải await.

# GOAL
Tạo route /item/[id] gồm bốn file trong src/app/(app)/item/[id]/:
page.tsx, loading.tsx, error.tsx, not-found.tsx.
Kết quả cuối cùng là bốn file chạy được, trang hiện chi tiết item và trả HTTP 404 đúng
chuẩn khi id không tồn tại.

# CONSTRAINTS
- Next.js 16.3 App Router, không dùng Pages Router
- page.tsx phải là Server Component, tuyệt đối không có "use client"
- error.tsx phải có "use client" ở dòng đầu và nhận đúng hai props: error và reset
- Không dùng fetch, không dùng axios, không tạo route API — gọi thẳng getItemById
- Không dùng useEffect, không dùng useState trong page.tsx
- Text hiển thị bằng tiếng Việt, tên biến và comment tiếng Anh

# RULES
1. Mỗi file mở đầu bằng một dòng comment ghi đúng đường dẫn file.
2. params khai type là Promise<{ id: string }> và phải await trước khi dùng.
3. Khi getItemById trả null, gọi notFound() từ "next/navigation", không tự render JSX 404.
4. Bổ sung generateMetadata trong page.tsx, đặt title theo tên món đồ.
5. loading.tsx trả về khung xương tĩnh, có aria-busy="true", không dùng hook nào.
6. error.tsx hiển thị error.digest và một nút gọi reset().

# OUTPUT
Trả về đúng bốn khối code TypeScript, theo thứ tự page.tsx, loading.tsx, error.tsx,
not-found.tsx. Mỗi khối là toàn bộ nội dung một file. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] page.tsx không có "use client" và không có hook nào
- [ ] Mọi chỗ dùng params đều đã await
- [ ] notFound() được import từ "next/navigation" và được gọi khi item là null
- [ ] error.tsx có "use client" ở dòng đầu tiên tuyệt đối, trước cả import
- [ ] Đúng bốn file, không thừa file nào
```

**Vì sao prompt này viết như vậy.** Dòng "Trong Next 16, `params` và `searchParams` là Promise" nằm ở CONTEXT chứ không ở CONSTRAINTS, vì đó là một sự thật về môi trường chứ không phải một lựa chọn của bạn — và nếu không nói ra, mô hình gần như chắc chắn viết theo Next 13 hoặc 14, nơi `params` là object thường. Đây là lỗi phổ biến nhất khi nhờ AI viết code Next.js hiện nay. CONSTRAINTS "không tạo route API" chặn phản xạ đã ăn sâu từ hàng triệu dòng code Pages Router mà mô hình học được: tạo `/api/item/[id]` rồi `fetch` nó từ trang. RULES số 3 nói rõ phải gọi `notFound()` thay vì tự vẽ JSX, vì hai cách trông giống nhau trên màn hình nhưng khác nhau ở mã HTTP trả về — thứ mô hình không tự cân nhắc. RULES số 5 cấm hook trong `loading.tsx` để tránh việc mô hình thêm hiệu ứng động và vô tình biến file đó thành Client Component. Gạch cuối EVALUATION đếm số file, chống xu hướng thêm `layout.tsx` hoặc `route.ts` mà bạn không yêu cầu.

### Prompt 2 — Vẽ lại ranh giới Server và Client cho một trang đang sai

```text
# ROLE
Bạn là reviewer chuyên đi tìm những chỗ ranh giới Server Component và Client Component
bị đặt sai trong dự án Next.js App Router, và vẽ lại ranh giới đó cho đúng.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict.
File cần sửa: src/app/(app)/feed/page.tsx (dán nguyên văn ở cuối prompt).
Hiện tại file này có "use client" ở dòng đầu, dùng useEffect gọi fetch("/api/items"),
và giữ danh sách trong useState.
Đã có sẵn service src/server/services/item.ts:
  export async function listActiveItems(opts: { kind?: string; keyword?: string })
Dự án không có và không muốn có route /api/items.

# GOAL
Chuyển trang này sang mô hình đúng của App Router: phần đọc dữ liệu chạy trên server,
chỉ phần cần tương tác mới là Client Component. Kết quả cuối cùng là danh sách file mới
hoặc file đã sửa, kèm một bảng nêu mỗi file thuộc loại Server hay Client và lý do.

# CONSTRAINTS
- Giữ nguyên đường dẫn route /feed và mọi text tiếng Việt hiển thị trên màn hình
- Không tạo bất kỳ file nào trong src/app/api/
- Không dùng fetch, axios, SWR, hay TanStack Query
- Không dùng useEffect để lấy dữ liệu
- Số Client Component tạo mới không được quá hai

# RULES
1. page.tsx trở thành Server Component async, gọi thẳng listActiveItems.
2. Bộ lọc và ô tìm kiếm tách thành Client Component riêng, đọc và ghi trạng thái qua
   searchParams trên URL chứ không qua useState nội bộ.
3. Component chỉ hiển thị dữ liệu thì phải ở lại phía server.
4. searchParams khai type là Promise và phải await.
5. Mỗi file mở đầu bằng comment ghi đường dẫn; file client có "use client" ở dòng đầu tiên.
6. Bảng cuối có ba cột: đường dẫn file, Server hay Client, lý do trong một câu.

# OUTPUT
Trả về theo thứ tự: (1) các khối code, mỗi khối một file đầy đủ; (2) bảng Markdown ba cột
như RULES số 6. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] page.tsx không còn "use client" và không còn useState, useEffect
- [ ] Không có file nào trong src/app/api/ được tạo ra
- [ ] Không quá hai file mới có "use client"
- [ ] Trạng thái bộ lọc nằm trên URL, có thể copy link và mở lại ra đúng kết quả
- [ ] Mọi text hiển thị giữ nguyên từng ký tự so với bản gốc
```

**Vì sao prompt này viết như vậy.** Câu "dự án không có và không muốn có route `/api/items`" ở CONTEXT là bức tường chắn quan trọng nhất: mô hình rất hay "sửa" bằng cách giữ nguyên `fetch` rồi tạo thêm route API cho nó, tức là hợp thức hoá đúng cái sai bạn muốn bỏ. Giới hạn "không quá hai Client Component" ép mô hình phải suy nghĩ về ranh giới thay vì đánh dấu mọi file là client cho tiện — không có con số này, kết quả trả về thường là bốn năm file đều có `"use client"`. RULES số 2 chọn `searchParams` thay vì `useState` vì đó là quyết định kiến trúc mà mô hình không tự đưa ra: trạng thái bộ lọc nằm trên URL thì copy link gửi cho bạn bè vẫn ra đúng kết quả, còn nằm trong state thì mất khi tải lại trang. Gạch thứ tư của EVALUATION diễn đạt đúng lợi ích ấy dưới dạng một phép thử làm được bằng tay, nên nó vừa kiểm được mô hình vừa kiểm được chính bạn.

### Prompt 3 — Server Action có validation và phân quyền

```text
# ROLE
Bạn là backend engineer viết Server Action cho Next.js 16 App Router, cẩn thận về
phân quyền và validation, quen dùng Zod 4 và Prisma 7.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Prisma 7.10,
Zod 4, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const prisma
  - src/server/session.ts export async function requireUser(): Promise<{ id: string; role: Role }>
    và export async function requireRole(role: Role): Promise<{ id: string; role: Role }>
  - Enum ClaimStatus trong schema Prisma:
    PENDING | VERIFYING | APPROVED | REJECTED | HANDED_OVER | CANCELLED
  - Model Claim có các field: id, itemId, requesterId, status, answer, reviewerId, reviewedAt
Server Action là endpoint công khai: bất kỳ ai cũng gọi thẳng được, không qua giao diện.

# GOAL
Tạo file src/server/actions/claim.ts chứa một Server Action approveClaim, dùng cho
giám thị duyệt một yêu cầu nhận lại đồ. Action nhận prevState và FormData, trả về
một state object để useActionState dùng. Kết quả cuối cùng là file compile được và
an toàn khi bị gọi trực tiếp.

# CONSTRAINTS
- Directive "use server" ở dòng đầu tiên của file
- Chỉ role SUPERVISOR và ADMIN được duyệt; mọi role khác bị từ chối
- Chỉ claim đang ở trạng thái PENDING hoặc VERIFYING mới được duyệt
- Không dùng try/catch bao trọn cả hàm để nuốt lỗi
- Không trả về message lỗi chứa chi tiết kỹ thuật của database
- Không dùng any

# RULES
1. Dòng đầu là "use server", dòng thứ hai là comment ghi đường dẫn file.
2. Kiểm tra quyền bằng requireRole ngay câu lệnh đầu tiên của thân hàm, trước mọi
   thao tác đọc ghi dữ liệu.
3. Validate FormData bằng Zod, gom lỗi theo field vào fieldErrors.
4. Kiểm tra trạng thái hiện tại của claim trước khi cập nhật; nếu sai trạng thái, trả về
   state có error là một câu tiếng Việt cho người dùng đọc.
5. Sau khi cập nhật thành công, gọi revalidatePath cho cả "/admin/claim" và trang chi tiết
   item liên quan.
6. Export kèm type ApproveClaimState để component client import dùng chung.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không ví dụ
cách dùng, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] requireRole được gọi trước mọi truy vấn Prisma
- [ ] Trạng thái claim được kiểm tra trước khi update, không chỉ dựa vào giao diện
- [ ] Mọi thông báo lỗi trả về đều là tiếng Việt và không lộ chi tiết database
- [ ] revalidatePath được gọi đúng hai lần sau khi cập nhật thành công
- [ ] Không có any và không có try/catch bao trọn hàm
```

**Vì sao prompt này viết như vậy.** Câu cuối CONTEXT — "Server Action là endpoint công khai" — là câu đắt giá nhất trong cả prompt. Không có nó, mô hình thường viết action giả định rằng người gọi đã được giao diện lọc sẵn, và bỏ hẳn phần kiểm quyền. RULES số 2 nói rõ *vị trí* của lời gọi kiểm quyền chứ không chỉ nói phải có, vì đặt nó sau một truy vấn đọc dữ liệu là đã để lộ thông tin cho người không có quyền. RULES số 4 chống một lỗi race condition rất thật: hai giám thị cùng mở một yêu cầu và cùng bấm duyệt, nên trạng thái phải được kiểm tra ở server chứ không dựa vào việc nút đã bị vô hiệu hoá trên màn hình. CONSTRAINTS "không trả message chứa chi tiết database" chặn thói quen `catch (e) { return { error: e.message } }` — thông báo lỗi của Prisma có thể chứa tên table và tên column, và đó là thông tin miễn phí cho người muốn dò hệ thống. Yêu cầu export type ở RULES số 6 giữ cho client và server dùng chung một định nghĩa, thay vì mỗi bên khai một bản rồi lệch nhau sau vài lần sửa.

---

## 9.20 Nếu bị kẹt

**404 ở một địa chỉ bạn vừa tạo.** Kiểm tra ba thứ theo thứ tự: file có tên đúng `page.tsx` viết thường không; file có `export default` không; thư mục có nằm nhầm trong `src/pages/` thay vì `src/app/` không.

**`Error: A "use server" file can only export async functions`.** File có `"use server"` chỉ được export hàm async. Nếu bạn cần export cả type hay hằng số, hãy tách chúng sang file khác — hoặc dùng `export type` vốn biến mất sau khi dịch nên vẫn hợp lệ.

**`params should be awaited before using its properties`.** Bạn dùng `params.id` trực tiếp. Ở Next 16, `params` là Promise: viết `const { id } = await params;` trước.

**`window is not defined` hoặc `document is not defined`.** Code đang chạy trên server nhưng đụng tới API của trình duyệt. Thêm `"use client"` cho component đó, hoặc chuyển đoạn code ấy vào trong một `useEffect`.

**`Text content does not match server-rendered HTML`.** Server dựng ra một nội dung, trình duyệt dựng ra nội dung khác. Nguyên nhân gần như luôn là một trong ba: `new Date()` hiển thị thẳng, `Math.random()`, hoặc đọc `localStorage` trong lúc render. Cách sửa là để giá trị khác nhau đó xuất hiện sau lần render đầu, trong một effect.

**Sửa dữ liệu xong mà màn hình vẫn hiện số cũ.** Server Action thiếu `revalidatePath` hoặc `revalidateTag`. Nếu đã gọi rồi mà vẫn cũ, kiểm tra bạn có gọi đúng đường dẫn đang hiển thị không.

**Ảnh không hiện, log báo `hostname is not configured`.** Thêm tên miền vào `images.remotePatterns` trong `next.config.ts`, rồi khởi động lại `npm run dev` — file cấu hình không tự tải lại.

**Chạy dev thì tốt, build thì lỗi.** Đây là dấu hiệu tốt chứ không phải tin xấu: `npm run build` kiểm type nghiêm hơn dev. Đọc thông báo từ dòng đầu tiên, vì các lỗi phía sau thường là hệ quả của lỗi đầu.

**Biến môi trường đọc ra `undefined`.** Ba khả năng theo thứ tự phổ biến: file phải tên `.env.local` chứ không phải `.env.local.txt` (Windows hay giấu phần mở rộng); biến dùng ở phía client thì phải có tiền tố `NEXT_PUBLIC_`; và mọi thay đổi trong `.env.local` chỉ có tác dụng sau khi khởi động lại `npm run dev`.

**Đọc thêm ở đâu.** Tài liệu tại `nextjs.org/docs` là nguồn duy nhất đáng tin cho chương này. Khi tìm trên mạng, luôn kiểm tra ngày đăng của bài viết và tìm chữ "App Router" — mọi bài nói về `getServerSideProps`, `getStaticProps` hay thư mục `pages/` đều thuộc về Pages Router, một mô hình khác hẳn, và trộn hai mô hình là cách nhanh nhất để có một dự án không ai sửa được.

# Phụ lục A — Từ điển thuật ngữ

Cuốn sách này giữ nguyên mọi thuật ngữ kỹ thuật bằng tiếng Anh. Lý do không phải
sính ngoại: bạn sẽ tra tài liệu bằng tiếng Anh, sẽ gõ chúng vào terminal, và
nhiều bản dịch làm mất nghĩa — *consistency* trong ACID khác hẳn *consistency*
trong CAP, gộp cả hai thành "tính nhất quán" là xoá đúng cái cần phân biệt.

Phụ lục này là chỗ tra khi bạn gặp một từ chưa quen. Cột cuối chỉ tới chương giải
thích kỹ.

Sắp theo A–Z không phân biệt hoa thường.

---

## A

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **accessibility** | Làm sao để người khiếm thị, người dùng bàn phím, người mù màu vẫn dùng được. Viết tắt là a11y | 15, 41 |
| **ACID** | Bốn tính chất một transaction database phải có: nguyên tử, nhất quán, cô lập, bền vững | 10 |
| **adapter** *(Prisma)* | Lớp trung gian để Prisma nói chuyện với database qua driver thông thường | 18 |
| **App Router** | Cách tổ chức trang của Next.js dựa trên thư mục `app/`, thay cho `pages/` cũ | 9 |
| **argument** | Giá trị thật bạn truyền vào khi gọi hàm | 6 |
| **aria-label** | Thuộc tính HTML đặt tên cho một phần tử để trình đọc màn hình đọc được | 41 |
| **array** | Danh sách có thứ tự | 6 |
| **async / await** | Cách viết code bất đồng bộ trông như code tuần tự | 6 |
| **audit log** | Nhật ký ghi ai làm gì, lúc nào, trên bản ghi nào | 40 |
| **Auth.js** | Thư viện xử lý đăng nhập cho Next.js, tên cũ là NextAuth | 20 |
| **authentication** | Xác định "anh là ai" | 16, 20 |
| **authorization** | Xác định "anh được làm gì" | 16, 20 |

## B

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **backend** | Phần chạy trên máy chủ, người dùng không nhìn thấy | 12 |
| **bcrypt** | Thuật toán băm mật khẩu, cố ý chạy chậm để làm khó người dò | 20 |
| **bigram** | Cụm hai từ liền nhau, ví dụ "bình nước" | 23 |
| **blur placeholder** | Ảnh mờ rất nhỏ hiện tạm trong lúc ảnh thật đang tải | 22 |
| **BOM** *(Byte Order Mark)* | Vài byte ở đầu file text báo cho Excel biết đây là UTF-8 | 39 |
| **boolean** | Kiểu dữ liệu chỉ có `true` hoặc `false` | 6 |
| **branch** *(Git)* | Một nhánh lịch sử song song, để làm việc mà không đụng bản chính | 3 |
| **build** | Biến code nguồn thành bản chạy được ở production | 9, 46 |
| **bundle** | Gói JavaScript gộp lại để gửi xuống trình duyệt | 9 |

## C

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **cache** | Bản sao giữ sẵn ở chỗ gần để lấy lại cho nhanh | 9, 14 |
| **callback** | Hàm truyền vào một hàm khác để được gọi lại sau | 6 |
| **canvas** | Thẻ HTML để vẽ pixel bằng JavaScript, không tạo phần tử DOM | 27 |
| **cascade** *(onDelete)* | Xoá bản ghi cha thì bản ghi con bị xoá theo | 13 |
| **CDN** *(Content Delivery Network)* | Mạng máy chủ đặt gần người dùng để phục vụ file tĩnh nhanh hơn | 46 |
| **claim** *(trong dự án này)* | Một yêu cầu nhận lại đồ | 34 |
| **class** *(CSS)* | Nhãn gắn vào phần tử HTML để áp dụng kiểu dáng | 5 |
| **Client Component** | Component chạy ở trình duyệt, đánh dấu bằng `'use client'` | 9, 12 |
| **closure** | Hàm nhớ được các biến ở nơi nó được tạo ra | 6 |
| **commit** | Một lần ghi thay đổi vào lịch sử Git | 3 |
| **component** | Một mảnh giao diện dùng lại được | 8 |
| **constraint** *(database)* | Ràng buộc mà database tự bắt buộc, ví dụ `UNIQUE` | 13 |
| **cookie** | Mẩu dữ liệu trình duyệt lưu và gửi kèm mỗi request | 2 |
| **coverage** *(test)* | Tỷ lệ dòng code được test chạy qua | 42 |
| **coverage** *(matching)* | Tỷ lệ token của một mô tả xuất hiện trong mô tả kia | 23 |
| **CSP** *(Content Security Policy)* | Header nói cho trình duyệt biết được tải script từ đâu | 16 |
| **CSS** | Ngôn ngữ mô tả hình thức của trang | 5 |
| **cuid** | Chuỗi định danh ngẫu nhiên, sắp theo thời gian tạo | 13 |
| **cursor pagination** | Phân trang bằng "lấy tiếp từ bản ghi này", thay vì "bỏ qua N bản ghi" | 14, 30 |
| **CVD** *(Color Vision Deficiency)* | Khó khăn trong phân biệt màu, thường gọi là mù màu | 15, 39 |

## D

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **dark mode** | Giao diện nền tối | 15, 28 |
| **database** | Nơi lưu dữ liệu có cấu trúc, tra cứu được | 10 |
| **DataTransfer** | Object của trình duyệt dùng để gán file vào một `<input type="file">` | 22, 31 |
| **deaccent** | Bỏ dấu tiếng Việt: "bình" thành "binh" | 23 |
| **debounce** | Chờ người dùng ngừng gõ rồi mới gọi server | 30 |
| **declaration merging** | Cách TypeScript cho phép thêm field vào một interface đã có ở thư viện khác | 20 |
| **dependency** | Thư viện mà dự án của bạn cần để chạy | 17 |
| **deploy** | Đưa bản mới lên môi trường đang chạy | 46 |
| **discriminated union** | Union có một field cố định để phân biệt các nhánh, ví dụ `kind` | 7, 21 |
| **Docker** | Công cụ đóng gói phần mềm kèm mọi thứ nó cần để chạy | 18 |
| **DOM** *(Document Object Model)* | Cây phần tử mà trình duyệt dựng ra từ HTML | 6 |
| **driver adapter** | Xem *adapter* | 18 |

## E

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **e2e** *(end-to-end)* | Test chạy qua toàn bộ hệ thống bằng trình duyệt thật | 43 |
| **Edge Runtime** | Môi trường chạy nhẹ, gần người dùng, nhưng thiếu nhiều API của Node | 20, 36 |
| **effect** | Xem *useEffect* | 8 |
| **ESLint** | Công cụ kiểm quy ước và bắt lỗi trong code | 17 |
| **EventSource** | API sẵn có của trình duyệt để nhận luồng SSE | 36 |
| **EXIF** | Metadata nhúng trong ảnh, có thể chứa toạ độ GPS chỗ chụp | 22 |
| **enum** | Kiểu dữ liệu chỉ nhận một trong vài giá trị định trước | 13 |

## F

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **fetch** | Hàm gọi HTTP có sẵn trong trình duyệt và Node | 6 |
| **field** | Một ô dữ liệu trong một bản ghi, hoặc một ô nhập trong form | 13, 26 |
| **flat config** | Định dạng cấu hình mới của ESLint 9, viết bằng JavaScript | 17 |
| **flexbox** | Cách bố trí CSS theo một chiều | 5 |
| **focus-visible** | Trạng thái CSS khi một phần tử nhận focus bằng bàn phím | 15, 26 |
| **foreign key** | Cột trỏ tới khoá chính của bảng khác | 10, 13 |
| **FormData** | Object chứa dữ liệu của một form khi gửi đi | 21 |
| **frontend** | Phần chạy trên máy người dùng | 12 |
| **fuzzy matching** | So khớp chấp nhận sai lệch nhỏ, ví dụ lỗi gõ | 23 |

## G

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **gamification** | Đưa yếu tố trò chơi (điểm, huy hiệu, bảng xếp hạng) vào một việc không phải trò chơi | 38 |
| **generic** | Type nhận type khác làm tham số, ví dụ `Array<T>` | 7 |
| **GIN index** | Loại index của Postgres tối ưu cho mảng và tìm kiếm văn bản | 13 |
| **Git** | Hệ thống ghi lại lịch sử thay đổi của code | 3 |
| **GitHub** | Dịch vụ lưu trữ repository Git trên Internet | 3 |
| **grid** | Cách bố trí CSS theo hai chiều | 5 |

## H

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **handover code** | Mã sáu số dùng khi bàn giao đồ | 34 |
| **hash** | Biến một chuỗi thành một chuỗi khác không đảo ngược được | 20 |
| **header** *(HTTP)* | Dòng thông tin kèm theo mỗi request và response | 2 |
| **heatmap** | Hình vẽ dùng độ đậm nhạt để thể hiện mật độ | 33 |
| **hook** *(React)* | Hàm bắt đầu bằng `use` cho phép component dùng state và các tính năng của React | 8 |
| **hotspot** | Điểm nóng — nơi xảy ra nhiều sự việc nhất | 33 |
| **HTML** | Ngôn ngữ mô tả cấu trúc và ý nghĩa của một trang | 4 |
| **HTTP** | Giao thức trình duyệt và máy chủ dùng để nói chuyện | 2 |
| **HTTPS** | HTTP có mã hoá | 2, 35 |
| **hydration** | Bước React gắn JavaScript vào HTML mà server đã gửi xuống | 9, 28 |
| **hydration mismatch** | Lỗi khi HTML server dựng khác HTML client dựng | 27, 28 |

## I

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **IDOR** *(Insecure Direct Object Reference)* | Lỗ hổng cho phép truy cập dữ liệu không thuộc về mình chỉ vì hệ thống quên hỏi "bạn có liên quan không" | 16, 32 |
| **index** *(database)* | Cấu trúc phụ giúp tìm dữ liệu mà không phải đọc hết bảng | 10, 13 |
| **interface** *(TypeScript)* | Cách mô tả hình dạng của một object | 7 |
| **IntersectionObserver** | API báo khi một phần tử đi vào tầm nhìn | 30 |
| **ISR / revalidate** | Dựng lại trang tĩnh theo chu kỳ | 9 |

## J

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **Jaccard** | Cách đo độ giống nhau của hai tập: phần chung chia phần tổng | 23 |
| **JavaScript** | Ngôn ngữ chạy trên máy người dùng, và cả trên máy chủ qua Node | 6 |
| **JSON** | Định dạng văn bản để trao đổi dữ liệu | 2, 6 |
| **jsdom** | Bản mô phỏng DOM chạy trong Node, dùng để test component | 42 |
| **JSX** | Cú pháp giống HTML viết trong JavaScript | 8 |
| **JWT** *(JSON Web Token)* | Chuỗi có chữ ký chứa thông tin phiên đăng nhập | 20 |

## K

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **key** *(React)* | Thuộc tính giúp React biết phần tử nào trong danh sách là phần tử nào | 8, 30 |
| **keyword** | Từ khoá rút ra từ mô tả, dùng để so khớp | 23 |

## L

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **latency** | Độ trễ — thời gian từ lúc gửi tới lúc nhận | 12 |
| **layout** *(Next.js)* | Khung bọc quanh nhiều trang, không dựng lại khi chuyển trang | 9, 28 |
| **Levenshtein** | Số phép sửa tối thiểu để biến chuỗi này thành chuỗi kia | 23 |
| **linter** | Công cụ đọc code và chỉ ra chỗ sai quy ước | 17 |
| **localStorage** | Kho lưu trữ nhỏ trong trình duyệt, tồn tại qua các lần đóng mở | 28 |

## M

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **magic number** *(file)* | Vài byte đầu tiên cho biết file thật sự thuộc định dạng nào | 22 |
| **manifest** *(PWA)* | File mô tả ứng dụng để trình duyệt cho phép cài lên màn hình chính | 41 |
| **matching engine** | Bộ ghép nối tin mất đồ với tin nhặt được | 23, 24 |
| **middleware** | Lớp chạy trước mọi request. Next 16 gọi nó là proxy | 20 |
| **migration** | Một bước thay đổi cấu trúc database, được ghi lại thành file | 10, 13 |
| **model** *(Prisma)* | Mô tả một bảng trong database | 13 |
| **motion value** | Giá trị của thư viện motion, đổi được mà không làm React render lại | 27 |

## N

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **N+1 query** | Lỗi hiệu năng: gọi database một lần cho danh sách, rồi một lần nữa cho mỗi phần tử | 33, 39 |
| **Next.js** | Framework dựng trên React, lo phần render ở server và định tuyến | 9 |
| **NFC / NFD** | Hai cách chuẩn hoá ký tự Unicode có dấu | 23 |
| **Node.js** | Môi trường chạy JavaScript ngoài trình duyệt | 1 |
| **nonce** | Số đổi mỗi lần, dùng để biết một sự việc là mới hay cũ | 14, 21 |
| **npm** | Công cụ quản lý thư viện của Node | 17 |

## O

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **OAuth** | Cách đăng nhập bằng tài khoản của dịch vụ khác, ví dụ Google | 20 |
| **oklch** | Cách viết màu tách riêng độ sáng khỏi sắc độ | 15, 25 |
| **onDelete** | Quy tắc quyết định chuyện gì xảy ra với bản ghi con khi cha bị xoá | 13 |
| **ORM** *(Object-Relational Mapping)* | Lớp biến bảng database thành object trong code | 10 |
| **OWASP Top 10** | Danh sách mười nhóm lỗ hổng web phổ biến nhất | 16 |

## P

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **package.json** | File liệt kê thư viện và lệnh của một dự án Node | 17 |
| **parallax** | Hiệu ứng lớp gần trôi nhanh hơn lớp xa khi cuộn | 29 |
| **params** | Phần biến trong đường dẫn, ví dụ `id` trong `/tin/[id]` | 9 |
| **pg_trgm** | Extension Postgres cắt chuỗi thành cụm ba ký tự để tìm gần đúng | 13 |
| **pooled connection** | Kết nối database đi qua một bộ điều phối để dùng lại | 46 |
| **PostCSS** | Công cụ xử lý CSS, Tailwind chạy như một plugin của nó | 17 |
| **PostgreSQL** | Hệ quản trị database quan hệ dùng trong dự án này | 10, 18 |
| **prefers-reduced-motion** | Cài đặt hệ điều hành báo người dùng muốn ít chuyển động | 15, 27 |
| **primary key** | Cột định danh duy nhất mỗi bản ghi | 10 |
| **Prisma** | ORM dùng trong dự án này | 10, 18 |
| **production** | Môi trường thật đang phục vụ người dùng | 46 |
| **prompt engineering** | Kỹ năng viết yêu cầu cho AI đủ chính xác để nhận đúng thứ cần | 49–52 |
| **props** | Dữ liệu component cha truyền xuống component con | 8 |
| **proxy.ts** | Tên mới của middleware trong Next.js 16 | 20 |
| **PWA** *(Progressive Web App)* | Trang web cài được lên màn hình chính như một app | 41 |

## Q

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **QR code** | Mã vạch hai chiều, quét được bằng camera điện thoại | 35 |
| **query** | Một câu hỏi gửi tới database | 10 |

## R

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **Radix UI** | Bộ component không có kiểu dáng, lo phần accessibility | 26, 32 |
| **rate limit** | Giới hạn số lần gọi trong một khoảng thời gian | 16, 21 |
| **RBAC** *(Role-Based Access Control)* | Phân quyền theo vai trò | 16, 20 |
| **React** | Thư viện dựng giao diện bằng component | 8 |
| **re-render** | React chạy lại hàm component để tính giao diện mới | 8 |
| **Recharts** | Thư viện vẽ biểu đồ cho React | 39 |
| **ref** | Cái hộp giữ một giá trị mà không làm component render lại khi đổi | 27 |
| **relation** | Quan hệ giữa hai bảng | 10, 13 |
| **repository** | Kho chứa code kèm toàn bộ lịch sử thay đổi | 3 |
| **request** | Một lần trình duyệt hỏi máy chủ | 2 |
| **response** | Câu trả lời của máy chủ | 2 |
| **revalidatePath** | Lệnh bảo Next.js làm mới cache của một đường dẫn | 14 |
| **role** | Vai trò của người dùng, quyết định họ làm được gì | 16, 20 |
| **route group** | Thư mục trong ngoặc, nhóm trang mà không hiện trong URL | 9 |
| **Route Handler** | File `route.ts` xử lý một request HTTP thô | 9, 14 |

## S

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **salt** | Chuỗi ngẫu nhiên trộn vào mật khẩu trước khi băm | 20 |
| **schema** | Bản mô tả cấu trúc dữ liệu | 13, 21 |
| **seed** | Dữ liệu mẫu nạp vào database để phát triển và demo | 19 |
| **semantic HTML** | Dùng đúng thẻ mang đúng ý nghĩa, thay vì `div` cho mọi thứ | 4 |
| **Server Action** | Hàm chạy trên server mà client gọi được như gọi hàm thường | 9, 14, 21 |
| **Server Component** | Component chỉ chạy ở server, không gửi JavaScript xuống trình duyệt | 9, 12 |
| **server-only** | Package chặn một file bị import nhầm vào bundle client | 12, 19 |
| **session** | Trạng thái ghi nhớ người dùng đã đăng nhập | 20 |
| **sharp** | Thư viện xử lý ảnh phía server | 22 |
| **skeleton** | Khung xám hiện tạm trong lúc dữ liệu chưa về | 26 |
| **sliding window** | Cách đếm rate limit dựa trên một cửa sổ thời gian trượt | 21 |
| **SQL** | Ngôn ngữ hỏi database quan hệ | 10 |
| **SSE** *(Server-Sent Events)* | Cách server đẩy dữ liệu xuống trình duyệt qua một kết nối HTTP giữ mở | 36 |
| **staging area** | Vùng chờ trong Git, chứa những gì sẽ vào commit tiếp theo | 3 |
| **state** | Dữ liệu quyết định giao diện đang hiện gì | 8 |
| **stopword** | Từ xuất hiện ở gần như mọi câu nên không giúp phân biệt gì | 23 |
| **strict mode** *(TypeScript)* | Chế độ kiểm type chặt nhất | 7, 17 |
| **strict mode** *(Playwright)* | Chế độ báo lỗi khi một selector khớp nhiều phần tử | 43 |
| **Suspense** | Ranh giới cho phép React hiện khung chờ trong lúc phần bên trong tải | 9, 30 |
| **SVG** | Định dạng ảnh vector, viết bằng thẻ như HTML | 33, 35 |
| **synonym** | Từ đồng nghĩa, dùng để nối hai cách gọi khác nhau của cùng một vật | 23 |

## T

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **table** *(database)* | Bảng dữ liệu, gồm nhiều row và column | 10 |
| **Tailwind CSS** | Framework CSS viết kiểu dáng bằng class có sẵn | 25 |
| **Telegram bot** | Tài khoản tự động trên Telegram, gửi tin nhắn thay hệ thống | 37 |
| **theme** | Bộ màu và kiểu dáng, ví dụ sáng và tối | 28 |
| **timing attack** | Kiểu tấn công dựa vào thời gian phản hồi để đoán thông tin | 16, 20 |
| **token** *(text)* | Một từ sau khi cắt câu | 23 |
| **transaction** | Một nhóm thao tác database được xem như một thao tác duy nhất | 10, 34 |
| **trigram** | Cụm ba ký tự liên tiếp, dùng để tìm gần đúng trong Postgres | 13 |
| **trust boundary** | Ranh giới nơi dữ liệu đi từ vùng không tin được sang vùng tin được | 12, 16 |
| **TypeScript** | JavaScript có thêm hệ thống kiểu | 7 |

## U

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **union type** | Type nhận một trong nhiều khả năng, ví dụ `'LOST' \| 'FOUND'` | 7 |
| **unigram** | Một từ đơn | 23 |
| **upsert** | Có thì cập nhật, chưa có thì tạo mới | 10 |
| **URL** | Địa chỉ của một tài nguyên trên Internet | 2 |
| **useActionState** | Hook React giữ kết quả của lần chạy Server Action gần nhất | 21 |
| **useEffect** | Hook để đồng bộ với thứ bên ngoài React | 8 |
| **useMemo** | Hook nhớ lại kết quả một phép tính nặng | 8 |
| **useState** | Hook cho component nhớ một giá trị giữa các lần render | 8 |
| **useSyncExternalStore** | Hook đọc giá trị từ một nguồn ngoài React, có snapshot riêng cho server | 28 |
| **UTF-8** | Cách mã hoá ký tự hỗ trợ tiếng Việt có dấu | 39 |

## V

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **validation** | Kiểm dữ liệu vào có hợp lệ không | 21 |
| **variable** | Biến — cái tên gắn với một giá trị | 6 |
| **Vercel** | Nền tảng hosting cho Next.js | 46 |
| **version** | Số phiên bản của một thư viện | 17 |
| **viewBox** | Thuộc tính SVG định nghĩa hệ toạ độ bên trong hình | 33 |
| **Vitest** | Công cụ chạy test đơn vị | 42 |
| **volume** *(Docker)* | Vùng lưu trữ tồn tại qua các lần container khởi động lại | 18 |
| **vulnerability** | Lỗ hổng bảo mật | 16 |

## W

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **WCAG** | Bộ tiêu chuẩn quốc tế về accessibility cho web | 15 |
| **WebSocket** | Kênh hai chiều giữa trình duyệt và server | 36 |
| **whileInView** | Thuộc tính của motion, chạy animation khi phần tử vào tầm nhìn | 27 |
| **workflow** | Một quy trình gồm nhiều bước có thứ tự | 34 |

## X, Y, Z

| Thuật ngữ | Nghĩa một câu | Chương |
|---|---|---|
| **XSS** *(Cross-Site Scripting)* | Lỗ hổng cho phép kẻ tấn công chèn script chạy trên trình duyệt người khác | 16 |
| **YAML** | Định dạng file cấu hình dùng thụt lề thay dấu ngoặc | 18 |
| **Zod** | Thư viện kiểm dữ liệu vào và suy ra type TypeScript từ cùng một mô tả | 21 |

---

## A.2 Những từ tiếng Việt được dùng có chủ đích

Không phải mọi từ tiếng Việt đều là lỗi dịch. Bảng dưới đây liệt kê những chỗ
cuốn sách cố ý dùng tiếng Việt, và lý do.

| Từ tiếng Việt | Dùng cho | Vì sao không giữ tiếng Anh |
|---|---|---|
| phiên bản | version của phần mềm | Đã dùng ổn định trong tiếng Việt, không gây nhầm |
| bảng *(trong sách)* | table trình bày dữ liệu | Khác với `table` của database, và ngữ cảnh phân biệt được |
| thư mục | folder / directory | Không có sắc thái nào bị mất |
| ràng buộc *(nghĩa thông thường)* | giới hạn nói chung | Chỉ khi KHÔNG nói về `constraint` của database |
| trình duyệt | browser | Đã quen thuộc với mọi người dùng máy tính |
| máy chủ | server *(cái máy)* | Khi nói về phần cứng; còn "chạy ở server" thì giữ tiếng Anh |
| gợi ý ghép nối | match suggestion | Đây là tên tính năng trong sản phẩm, người dùng cuối phải hiểu |
| điểm việc tốt | good deed points | Tên hiển thị trên giao diện cho học sinh |
| bảng vàng trung thực | honor board | Tên hiển thị, và nó mang sắc thái văn hoá học đường Việt Nam |

Phép thử khi phân vân: **một kỹ sư Việt Nam trong buổi họp thiết kế sẽ nói từ
nào?** Nếu bạn ấy nói "cache" chứ không nói "bộ nhớ đệm", thì sách cũng viết
"cache".

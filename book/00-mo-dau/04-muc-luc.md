# Mục lục

**DỰNG LOSTLINK SCHOOL TỪ SỐ KHÔNG**

*Từ chưa biết lập trình tới một hệ thống chạy thật trong trường bạn*

---

## Cách dùng mục lục này

Ba cột bên phải mỗi chương: **thời gian ước lượng**, **bạn cần biết gì trước**,
và **sau chương này bạn làm được gì**. Nếu bạn đang tìm một thứ cụ thể, dùng
Phụ lục A (từ điển thuật ngữ) hoặc Phụ lục D (bốn mươi mốt lỗi thường gặp) sẽ nhanh hơn.

Nếu bạn chỉ có hai ngày, đọc mục "đường tắt" ở chương *Bản đồ hành trình*.

---

## Phần mở đầu

| | Chương | Thời gian |
|---|---|---|
| 0A | [Lời nói đầu](../00-mo-dau/00-loi-noi-dau.md) — cuốn sách này dành cho ai, và nó hứa gì | 30 phút |
| 0B | [Cách đọc sách này](../00-mo-dau/01-cach-doc-sach-nay.md) — quy ước, sáu loại hộp, cách chạy code | 40 phút |
| 0C | [Bản đồ hành trình](../00-mo-dau/02-ban-do-hanh-trinh.md) — kế hoạch 12 tuần và mốc kiểm tra | 40 phút |
| 0D | [Chuẩn bị máy tính](../00-mo-dau/03-chuan-bi-may-tinh.md) — cài Node, Git, VS Code, Docker, tài khoản | 2 giờ |

---

## Phần I — Nền tảng

*Mười chương này không nói về LostLink School. Chúng dạy những thứ bạn cần biết
trước khi bắt đầu xây bất cứ hệ thống nào.*

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 1 | [Máy tính và terminal](../phan-1-nen-tang/01-may-tinh-va-terminal.md) | Di chuyển, tạo, tìm file bằng dòng lệnh; đọc được thông báo lỗi |
| 2 | [Internet và web](../phan-1-nen-tang/02-internet-va-web.md) | Kể được bảy chặng của một request; đọc được tab Network |
| 3 | [Git và GitHub](../phan-1-nen-tang/03-git-va-github.md) | Commit, branch, merge, sửa conflict, đẩy lên GitHub |
| 4 | [HTML](../phan-1-nen-tang/04-html.md) | Viết một trang có cấu trúc đúng nghĩa và dùng được bằng bàn phím |
| 5 | [CSS](../phan-1-nen-tang/05-css.md) | Bố trí bằng flex và grid, responsive, custom property, animation |
| 6 | [JavaScript](../phan-1-nen-tang/06-javascript.md) | Viết hàm, xử lý mảng, gọi API, thao tác DOM, hiểu bất đồng bộ |
| 7 | [TypeScript](../phan-1-nen-tang/07-typescript.md) | Đặt type cho dữ liệu; đọc được thông báo lỗi dài của TypeScript |
| 8 | [React](../phan-1-nen-tang/08-react.md) | Dựng component, quản lý state, hiểu vì sao giao diện render lại |
| 9 | [Next.js](../phan-1-nen-tang/09-nextjs.md) | Định tuyến bằng thư mục; phân biệt Server và Client Component |
| 10 | [Database và Prisma](../phan-1-nen-tang/10-database-va-prisma.md) | Thiết kế bảng, viết truy vấn, chạy migration |

---

## Phần II — Thiết kế hệ thống

*Từ đây trở đi, mọi chương nói về LostLink School, và mọi khối code được chép từ
mã nguồn thật.*

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 11 | [Từ đề bài tới đặc tả](../phan-2-thiet-ke/11-tu-de-bai-toi-dac-ta.md) | Biến một mô tả mơ hồ thành user story và tiêu chí nghiệm thu đo được |
| 12 | [Kiến trúc hệ thống](../phan-2-thiet-ke/12-kien-truc-he-thong.md) | Vẽ được sơ đồ tầng; chỉ ra ranh giới Server và Client |
| 13 | [Thiết kế database](../phan-2-thiet-ke/13-thiet-ke-database.md) | Thiết kế 18 model, chọn đúng quan hệ và index |
| 14 | [Thiết kế API](../phan-2-thiet-ke/14-thiet-ke-api.md) | Viết hợp đồng cho một Server Action; biết khi nào cần Route Handler |
| 15 | [Design system](../phan-2-thiet-ke/15-design-system.md) | Dựng design token bằng Tailwind 4; chọn màu dùng được cho người mù màu |
| 16 | [Bảo mật từ bản thiết kế](../phan-2-thiet-ke/16-bao-mat-tu-ban-thiet-ke.md) | Lập threat model; ánh xạ OWASP vào code của mình |

---

## Phần III — Dựng backend

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 17 | [Khởi tạo dự án](../phan-3-backend/17-khoi-tao-du-an.md) | Có một dự án Next.js 16 chạy được, cấu hình chặt từ đầu |
| 18 | [Postgres, Docker và Prisma](../phan-3-backend/18-postgres-docker-prisma.md) | Database chạy trong Docker, schema và migration đầu tiên |
| 19 | [Seed dữ liệu](../phan-3-backend/19-seed-du-lieu.md) | Dữ liệu mẫu đủ để nhìn thấy giao diện thật và đo được tính năng |
| 20 | [Auth và phân quyền](../phan-3-backend/20-auth-va-phan-quyen.md) | Đăng nhập hai cách, bốn role, kiểm quyền ở đúng chỗ |
| 21 | [Server Action và Zod](../phan-3-backend/21-server-actions-va-zod.md) | Viết một Server Action an toàn từ đầu tới cuối |
| 22 | [Upload ảnh](../phan-3-backend/22-upload-anh.md) | Nhận file người dùng mà không mở cửa cho kẻ tấn công |
| 23 | [Ghép nối phần 1 — tiếng Việt](../phan-3-backend/23-matching-1-tieng-viet.md) | Chuẩn hoá, bỏ dấu, cắt token, mở rộng đồng nghĩa |
| 24 | [Ghép nối phần 2 — chấm điểm](../phan-3-backend/24-matching-2-cham-diem.md) | Sáu thành phần điểm, hai chốt chặn, và cách đo chất lượng |

---

## Phần IV — Dựng frontend

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 25 | [Tailwind và design token](../phan-4-frontend/25-tailwind-va-token.md) | Cấu hình Tailwind 4 trong CSS; hiểu oklch và biến ngữ nghĩa |
| 26 | [Bộ component nền](../phan-4-frontend/26-bo-component-nen.md) | Dựng component dùng lại được, ép accessibility ngay ở component |
| 27 | [Motion primitives](../phan-4-frontend/27-motion-primitives.md) | Chuyển động phục vụ việc hiểu, và tôn trọng người cần ít chuyển động |
| 28 | [Layout và dark mode](../phan-4-frontend/28-layout-va-dark-mode.md) | Layout gốc, font tự host, dark mode không nháy |
| 29 | [Trang chủ](../phan-4-frontend/29-landing-page.md) | Một trang chủ thuyết phục được người dùng trong ba giây đầu |
| 30 | [Danh sách và tìm kiếm](../phan-4-frontend/30-feed-va-tim-kiem.md) | Bộ lọc trên URL, cursor pagination, cuộn vô hạn |
| 31 | [Form nhiều bước](../phan-4-frontend/31-form-nhieu-buoc.md) | Một form dài mà người dùng đi hết được |
| 32 | [Trang chi tiết](../phan-4-frontend/32-trang-chi-tiet-item.md) | Quyết định quyền xem ở server; hiển thị điểm ghép nối có giải thích |
| 33 | [Bản đồ trường](../phan-4-frontend/33-ban-do-truong.md) | Sơ đồ SVG tương tác có heatmap, dùng được bằng bàn phím |

---

## Phần V — Tính năng nâng cao

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 34 | [Luồng claim và bàn giao](../phan-5-tinh-nang/34-luong-claim-va-ban-giao.md) | Máy trạng thái sáu bước; mã bàn giao sáu số |
| 35 | [Mã QR](../phan-5-tinh-nang/35-qr-code.md) | Sinh, in, và quét mã QR bằng camera điện thoại |
| 36 | [Thông báo realtime bằng SSE](../phan-5-tinh-nang/36-thong-bao-realtime-sse.md) | Server đẩy dữ liệu xuống trình duyệt mà không cần thư viện |
| 37 | [Email và Telegram](../phan-5-tinh-nang/37-email-va-telegram.md) | Gửi thông báo ra ngoài mà không làm hỏng nghiệp vụ khi nó lỗi |
| 38 | [Gamification](../phan-5-tinh-nang/38-gamification.md) | Thang điểm khuyến khích đúng hành vi, không khuyến khích spam |
| 39 | [Thống kê và biểu đồ](../phan-5-tinh-nang/39-thong-ke-va-bieu-do.md) | Vẽ biểu đồ đọc được bởi mọi người, kể cả người mù màu |
| 40 | [Khu admin](../phan-5-tinh-nang/40-khu-admin.md) | Bảng điều khiển trả lời câu hỏi "sáng nay tôi làm gì trước" |
| 41 | [i18n, PWA và accessibility](../phan-5-tinh-nang/41-i18n-pwa-a11y.md) | Ứng dụng cài được lên màn hình chính và dùng được bằng bàn phím |

---

## Phần VI — Kiểm thử, triển khai, vận hành

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 42 | [Test đơn vị với Vitest](../phan-6-trien-khai/42-test-unit-vitest.md) | Viết test bắt được lỗi thật, không đỏ vì lý do không liên quan |
| 43 | [Test e2e với Playwright](../phan-6-trien-khai/43-test-e2e-playwright.md) | Test chạy qua trình duyệt thật, ổn định, chỉ ra được bước hỏng |
| 44 | [Chạy thử toàn hệ thống](../phan-6-trien-khai/44-chay-thu-toan-he-thong.md) | Đóng cả bốn vai và đi hết luồng từ mất đồ tới nhận lại |
| 45 | [Mua gì, tốn bao nhiêu](../phan-6-trien-khai/45-mua-gi-ton-bao-nhieu.md) | Biết chi phí thật ở ba mức, và giới hạn của gói miễn phí |
| 46 | [Deploy lên Vercel và Neon](../phan-6-trien-khai/46-deploy-vercel-neon.md) | Đưa hệ thống lên Internet, có tên miền, có backup |
| 47 | [Vận hành sau khi lên sóng](../phan-6-trien-khai/47-van-hanh-sau-khi-len-song.md) | Đọc log, khôi phục dữ liệu, và bàn giao cho khoá sau |
| 48 | [Đưa vào trường](../phan-6-trien-khai/48-dua-vao-truong.md) | Khảo sát, xin phép, dán QR, thử nghiệm hai tuần và đo kết quả |

---

## Phần VII — Prompt engineering

| | Chương | Sau chương này bạn làm được gì |
|---|---|---|
| 49 | [Vì sao prompt quan trọng](../phan-7-prompt/49-vi-sao-prompt-quan-trong.md) | Phân biệt dùng AI để học và dùng AI để tự lừa mình |
| 50 | [Bảy phần của một prompt](../phan-7-prompt/50-bay-phan-cua-mot-prompt.md) | Viết prompt đủ bảy phần cho bất kỳ việc lập trình nào |
| 51 | [Thư viện prompt toàn dự án](../phan-7-prompt/51-thu-vien-prompt-toan-du-an.md) | Tra ra prompt phù hợp cho bất kỳ phần nào của dự án |
| 52 | [Khi AI trả sai](../phan-7-prompt/52-khi-ai-tra-sai.md) | Nhận ra sáu kiểu sai và sửa prompt cho từng kiểu |

---

## Phụ lục

| | Phụ lục | Dùng khi nào |
|---|---|---|
| A | [Từ điển thuật ngữ](../phu-luc/A-tu-dien-thuat-ngu.md) | Gặp một từ chưa quen |
| B | [Mọi lệnh terminal](../phu-luc/B-tat-ca-lenh-terminal.md) | Quên cú pháp một lệnh, hoặc quên chạy nó ở đâu |
| C | [Cây thư mục](../phu-luc/C-cay-thu-muc-giai-thich.md) | Quên một file nằm ở đâu, hoặc không biết đặt file mới vào đâu |
| D | [41 lỗi thường gặp](../phu-luc/D-40-loi-thuong-gap.md) | Gặp một thông báo lỗi |
| E | [Hồ sơ dự thi STEM](../phu-luc/E-ho-so-du-thi-stem.md) | Chuẩn bị mang dự án đi thi |

---

## Ba lối đọc

**Đọc thẳng từ đầu tới cuối.** Khoảng 12 tuần với nhịp mỗi ngày một tiếng rưỡi.
Đây là lối đọc cuốn sách được viết cho.

**Đã biết lập trình, muốn xem hệ thống này làm thế nào.** Bỏ Phần I. Bắt đầu từ
Chương 11, và đọc Chương 23–24 trước nếu bạn quan tâm phần thú vị nhất về mặt kỹ
thuật.

**Chỉ có hai ngày và cần một thứ để nộp.** Đọc Chương 0C mục "đường tắt", rồi
Chương 17, 18, 19 để có hệ thống chạy với dữ liệu mẫu, rồi Phụ lục E để chuẩn bị
hồ sơ. Bạn sẽ không hiểu hết, nhưng bạn sẽ có một thứ chạy được — và quay lại đọc
tiếp sau đó.

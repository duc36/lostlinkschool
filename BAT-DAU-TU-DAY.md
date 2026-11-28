# Bắt đầu từ đây

Chào Đức.

Trong thư mục này có một hệ thống phần mềm hoàn chỉnh đang chạy được, và một
cuốn sách dạy em dựng lại nó từ số không. Em chưa cần biết gì về lập trình.

Đọc hết trang này trước — mất khoảng năm phút — rồi làm theo thứ tự.

---

## 1. Mở cuốn sách

Cuốn sách nằm trong thư mục `book/`, có ba định dạng, cùng một nội dung:

| File | Khi nào dùng |
|---|---|
| `book/LostLink-School-Sach-Huong-Dan.pdf` | **Đọc là chính.** 1.600 trang, có mục lục bấm được ở lề trái |
| `book/LostLink-School-Sach-Huong-Dan.docx` | Khi em muốn ghi chú thêm vào sách bằng Word |
| `book/LostLink-School-Sach-Huong-Dan.html` | Mở bằng trình duyệt. Bấm `Ctrl + F` tìm chữ nhanh nhất |

> **Với bản Word:** lần đầu mở, bấm `Ctrl + A` rồi `F9`, chọn *Update entire
> table*. Word sẽ điền số trang vào mục lục. Chỉ phải làm một lần.

Các file `.md` trong `book/` là bản gốc của từng chương. Em không cần mở chúng,
trừ khi muốn xem trên điện thoại.

---

## 2. Đọc theo thứ tự này

Đừng nhảy vào code ngay. Bốn chương đầu ngắn và chúng quyết định phần còn lại
có dễ hay không.

1. **Chương 0A — Lời nói đầu.** Cuốn sách hứa gì với em, và không hứa gì.
2. **Chương 0B — Cách đọc sách này.** Sáu loại hộp màu trong sách nghĩa là gì.
3. **Chương 0C — Bản đồ hành trình.** Kế hoạch 12 tuần. Có cả đường tắt nếu em vội.
4. **Chương 0D — Chuẩn bị máy tính.** Cài Node, Git, VS Code, Docker, và tạo bốn
   tài khoản. Mục **0D.5** dạy dùng VS Code — đừng bỏ qua mục đó.

Sau đó đi tuần tự từ Chương 1. Mỗi chương mở đầu bằng "sau chương này bạn làm
được gì" và kết thúc bằng phần tự kiểm tra. Làm phần tự kiểm tra trước khi sang
chương sau.

---

## 3. Chạy thử hệ thống có sẵn, trước khi tự dựng lại

Trước khi viết dòng code đầu tiên, hãy chạy thử bản hoàn chỉnh cho biết đích
đến trông thế nào. Cần làm xong Chương 0D trước, vì bước này cần Node và Docker.

Mở thư mục `LostLink School` bằng VS Code (chuột phải vào thư mục → **Open with
Code**), rồi bấm `` Ctrl + ` `` để mở terminal và gõ:

```bash
cd app
cp .env.example .env
npm install
npm run setup
npm run dev
```

Mở trình duyệt vào `http://localhost:3000`.

Đăng nhập bằng `duc@lostlink.school`, mật khẩu `lostlink123`.

Vài tài khoản khác để thử các vai:

| Tài khoản | Mật khẩu | Vai |
|---|---|---|
| `duc@lostlink.school` | `lostlink123` | Học sinh |
| `giamthi@lostlink.school` | `lostlink123` | Giám thị — duyệt yêu cầu nhận đồ |
| `admin@lostlink.school` | `lostlink123` | Quản trị |

Nếu một lệnh nào đó báo lỗi, mở **Phụ lục D** trong sách — bốn mươi mốt lỗi
thường gặp, kèm cách sửa từng cái. Gần như chắc chắn lỗi của em nằm trong đó.

---

## 4. Trong thư mục này có gì

| Thư mục | Nội dung |
|---|---|
| `book/` | Cuốn sách — PDF, Word, HTML, và bản gốc Markdown từng chương |
| `app/` | Toàn bộ mã nguồn hệ thống. Chạy được |
| `docs/` | Tám tài liệu thiết kế: kiến trúc, database, API, bảo mật, quy ước code |
| `_meta/` | Ghi chú nội bộ của người viết sách. Em không cần đọc |

Hai thư mục **không có** trong bản gửi cho em, vì chúng do máy sinh ra và rất
nặng: `app/node_modules` và `app/.next`. Lệnh `npm install` ở mục 3 dựng lại
`node_modules`, và `npm run dev` dựng lại `.next`. Em không phải làm gì thêm.

File `app/.env` cũng không có, đúng như phải thế — nó chứa mật khẩu. Lệnh
`cp .env.example .env` ở mục 3 tạo ra nó từ file mẫu.

---

## 5. Ba điều nên biết trước

**Sách viết cho người chưa biết gì.** Mọi thuật ngữ đều được giải thích ở lần
đầu xuất hiện. Nếu gặp một chữ không hiểu, tra **Phụ lục A** — từ điển khoảng
hai trăm thuật ngữ, bằng tiếng Việt dễ hiểu.

**Mọi đoạn code trong sách đều chép từ file thật trong `app/`.** Không có đoạn
nào viết lại từ trí nhớ. Nếu sách nói một hàm nằm ở đâu, mở file đó ra là thấy.

**Không bắt buộc phải gõ tay từng dòng.** Mỗi chương có mục *"Prompt cho chương
này"* — những câu lệnh viết sẵn để nhờ AI làm giúp, kèm giải thích vì sao mỗi
prompt viết như vậy. Phần VII của sách dạy riêng về cách viết prompt. Nhưng đọc
hiểu code vẫn là việc của em; AI gõ hộ, không hiểu hộ.

---

Chúc em vui khi làm.

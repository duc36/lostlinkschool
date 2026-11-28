# BOOK STYLE BRIEF — "Dựng LostLink School từ số không"

Người đọc: **Đức, 18 tuổi, chưa từng lập trình.** Bạn của Đức cũng đọc cuốn này. Họ có một chiếc
laptop, kết nối Internet, và không có ai ngồi cạnh để hỏi. Cuốn sách phải thay được người ngồi cạnh đó.

## 0. Bắt buộc đọc trước

`D:\books\STYLE_GUIDE.md` là luật. Brief này chỉ bổ sung phần riêng của cuốn LostLink.

## 1. Năm luật không được vi phạm

1. **Thuật ngữ luôn giữ tiếng Anh** — cả danh từ lẫn động từ chuyên ngành: `cache`, `deploy`,
   `commit`, `state`, `component`, `endpoint`, `migration`, `type`, `props`, `hook`, `query`.
   Lần đầu xuất hiện trong chương: chú giải bằng **một cụm ngắn nằm giữa hai dấu gạch ngang**,
   ngay trong câu. Từ lần thứ hai: dùng thẳng.
2. **Dẫn bằng hình ảnh đời thường trước khi gọi tên khái niệm.** Ví dụ tốt: giải thích `database`
   bằng cuốn sổ ghi đồ thất lạc của bác bảo vệ trước khi nói chữ database.
3. **Chính xác hơn sinh động.** Một từ sai quan hệ tệ hơn một từ khô.
4. **Viết thành đoạn văn.** Danh sách chỉ khi các mục thật sự song song. Mỗi mục tối đa **hai** cụm
   in đậm giữa câu (in đậm mở đầu đoạn/gạch đầu dòng và nhãn callout không tính).
5. **Một khái niệm, một tên** trong toàn sách.

## 2. Danh sách cấm (trích)

Khẩu ngữ: `kéo nhau` `đẻ ra` `bịt` `vọt thẳng` `die` `ngon` `gãy` `ngồi fix` `sạch` (nghĩa "toàn bộ").
Từ đệm rỗng: `thực hiện` `tiến hành` `đảm bảo` `toàn diện` `mạnh mẽ` `liền mạch` `hiệu quả`
`vô cùng quan trọng` `đóng vai trò then chốt`.
Mở đầu câu bị lạm dụng (không quá 1 lần / 3 đoạn): `Điều này…` `Nó…` `Ngoài ra…` `Hơn nữa…` `Việc…`.
Không dịch ngược thuật ngữ: viết `cache` không viết "bộ nhớ đệm"; `session` không viết "phiên";
`constraint` không viết "ràng buộc" (khi nói database); `table` không viết "bảng" (khi nói database).

## 3. Cấu trúc một chương (bắt buộc)

```
# Chương N — Tiêu đề

> **Sau chương này bạn làm được gì**
> - gạch đầu dòng 3–5 ý, mỗi ý là một việc làm được, không phải một thứ "biết"
>
> **Bạn cần có trước:** …   **Thời gian ước lượng:** … phút

<mở đầu 2–4 đoạn: một cảnh đời thường dẫn vào vấn đề của chương>

## N.1 …
...
## N.x Tự kiểm tra
## N.y Prompt cho chương này
## N.z Nếu bị kẹt
```

## 4. Sáu loại hộp (callout) — dùng cú pháp blockquote Markdown

```
> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** <giải thích không dùng một chữ kỹ thuật nào>

> **GÕ GÌ, GÕ Ở ĐÂU.** <chỉ rõ terminal nào, thư mục nào>

> **ĐÁNH ĐỔI.** <cái giá phải trả, và khi nào KHÔNG nên dùng>

> **CHẾ ĐỘ HỎNG.** <nó hỏng thế nào, thông báo lỗi trông ra sao, sửa theo thứ tự nào>

> **TỪ HỆ THỐNG THẬT.** <chỗ này trong LostLink nằm ở file nào, dòng nào>

> **DỪNG LẠI VÀ THỬ.** <một bài tập nhỏ 5 phút>
```

## 5. Code trong sách

- Mọi khối code **phải ghi đường dẫn file ở dòng đầu** dưới dạng comment:
  `// src/lib/text-vi.ts` hoặc `<!-- src/app/page.tsx -->`.
- Mọi khối lệnh terminal phải ghi rõ chạy ở đâu: `# chạy trong thư mục lostlink-school/`.
- Code trong sách phải **khớp từng ký tự** với code thật trong `app/`. Không viết lại từ trí nhớ —
  mở file thật ra đọc rồi chép.
- Sau mỗi khối code dài hơn 10 dòng: giải thích theo cụm dòng (`Dòng 3–7 làm việc gì`), không
  giải thích từng dòng một cách máy móc.

## 6. Mục "Prompt cho chương này" — cấu trúc bắt buộc 7 phần

Mỗi prompt viết trong khối ```` ```text ```` và **phải có đủ bảy phần, đúng thứ tự, đúng nhãn**:

```text
# ROLE
Bạn là …

# CONTEXT
Dự án … Stack … Đã có sẵn … File liên quan …

# GOAL
Tạo/sửa … Kết quả cuối cùng là …

# CONSTRAINTS
- Ngôn ngữ/version bắt buộc
- Không được dùng …
- Phải giữ nguyên …

# RULES
1. …
2. …

# OUTPUT
Trả về … dưới dạng … Đường dẫn file … Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] …
- [ ] …
```

Sau mỗi prompt, thêm một đoạn ngắn **"Vì sao prompt này viết như vậy"** — chỉ ra phần nào cứu bạn
khỏi lỗi gì. Đây là chỗ Đức học prompt engineering, đừng bỏ qua.

## 7. Giọng

Giọng của một anh khoá trên đã đi làm, ngồi cạnh Đức, kiên nhẫn, không lên lớp, không nói kiểu
quảng cáo. Câu dài ngắn xen kẽ. Thừa nhận chỗ khó. Nói rõ khi một thứ là quy ước tuỳ ý chứ không
phải chân lý.

## 8. Định dạng file

- Một chương = một file `.md`, tên `NN-slug.md`.
- Không dùng emoji trong nội dung (trừ khi đang nói về emoji).
- Bảng dùng cho dữ liệu tra cứu, không dùng để né viết văn.
- Hình vẽ dùng ASCII art trong khối ```` ```text ```` hoặc Mermaid trong khối ```` ```mermaid ````.
- Caption của hình phải nói **điều cần rút ra**, không mô tả lại hình.

---

## 9. Cập nhật quan trọng — code đã hoàn thiện (28/08/2026)

Toàn bộ hệ thống đã được viết xong, chạy được, và đã qua kiểm thử:
build sạch, 142 test đơn vị, 28 kịch bản end-to-end (Playwright chạy 56 lượt vì có
hai project chromium và mobile), typecheck và lint không lỗi.

**Mọi chương từ Chương 11 trở đi PHẢI chép code từ file thật.** Mở file ra đọc
rồi chép, không viết lại từ trí nhớ và không suy đoán.

### Những thứ xuất hiện sau khi brief này được viết lần đầu

| Đường dẫn | Nội dung |
|---|---|
| `src/hooks/use-action-result.ts` | Hook chung xử lý kết quả Server Action, thay cho 9 bản sao của cùng một effect |
| `src/hooks/use-mounted.ts` | `useSyncExternalStore` thay cho cặp `useState` + `useEffect` để biết đã chạy ở client chưa |
| `src/config/server-rules.ts` | Tham số chỉ đọc được ở server (`import 'server-only'`) |
| `src/proxy.ts` | Next.js 16 đổi tên `middleware.ts` thành `proxy.ts` |
| `src/app/manifest.ts` | PWA manifest |
| `prisma/seed-images.ts` | Vẽ ảnh minh hoạ bằng `sharp`, không lấy ảnh từ mạng |
| `playwright.config.ts`, `e2e/*.spec.ts` | 28 kịch bản end-to-end, chạy 56 lượt trên hai project |
| `vitest.config.ts`, `tests/*.test.ts` | 142 test đơn vị trong 6 file |
| `README.md` | Hướng dẫn chạy |

### Những lỗi thật đã được tìm ra và sửa — dùng làm ví dụ dạy học

Đây là vàng cho cuốn sách. Mỗi lỗi dưới đây là một câu chuyện có thật.

1. **`keywordList` cắt mất toàn bộ synonym.** Giới hạn 40 phần tử cộng thứ tự
   chèn unigram → bigram → synonym khiến synonym không bao giờ sống sót ở mô tả
   dài. Bước quan trọng nhất của pipeline tiếng Việt bị vô hiệu hoá bởi một hằng
   số. Sửa xong, điểm cặp L002↔F002 tăng từ 0,787 lên 0,863.
2. **IDOR ở `canSeeContact`.** Bản đầu chỉ kiểm "tin này có cặp CONFIRMED nào
   không", nên mọi người đã đăng nhập đều thấy số điện thoại đầy đủ.
3. **`z.string().url()` cho `javascript:alert(1)` đi lọt.** URL đúng cú pháp
   không có nghĩa là URL an toàn.
4. **Bảy trang không có `<h1>`.** Bộ test e2e tìm phần tử theo vai trò đã phát
   hiện ra, còn mắt thường thì không.
5. **Rate limit chặn chính bộ test.** 8 lần đăng nhập / 15 phút là đúng với
   người thật và sai với máy.
6. **`Avatar` chép lại hàm `initials` rồi hai bản lệch nhau.** Cùng một người,
   hai avatar khác nhau tuỳ chỗ hiển thị.
7. **`useTransform` gọi trong JSX có điều kiện** — vi phạm quy tắc hook.
8. **`formatDateTime` với locale `vi-VN` cho ra "14:35 10/08/2026"** — giờ đứng
   trước ngày.
9. **`seed.ts` chép lại một bản rút gọn của `text-vi.ts`** và hai bản trôi xa nhau.
10. **`/bao-mat` bị đặt nhầm vào danh sách cần đăng nhập**, trái với quyết định
    sản phẩm đã ghi.

### Quy tắc bổ sung

- Khi một chương nói tới file đã đổi so với bản nháp, chép **bản hiện tại**.
- Hộp `TỪ HỆ THỐNG THẬT` phải trỏ tới đường dẫn có thật, và nói đúng nội dung.
- Hộp `CHẾ ĐỘ HỎNG` nên ưu tiên dùng mười lỗi thật ở trên khi chúng liên quan.

### Lỗi thứ mười một và mười hai, tìm ra ở lần chạy e2e cuối

Hai lỗi này tìm ra **sau** khi phần lớn sách đã viết xong. Chúng được kể lại ở
Chương 31 mục 11 và Chương 43, vì cả hai đều dạy một điều khó dạy bằng cách khác.

**11. React dùng lại node DOM giữa hai nhánh của một ternary.** Trong
`report-form.tsx`, nút "Tiếp tục" (`type="button"`) và nút "Gửi tin"
(`type="submit"`) là hai nhánh của cùng một ternary. React thấy cùng loại thẻ ở
cùng vị trí nên giữ nguyên node DOM và chỉ đổi thuộc tính — nên một cú bấm vật
lý có thể vừa chuyển sang bước 5 vừa gửi form, khi bước render chen được vào
giữa `mouseup` và `click`. Chỉ xảy ra khi máy chậm. Sửa bằng `key="next"` và
`key="submit"`.

**12. Cờ tắt rate limit gắn vào server thay vì gắn vào request.**
`playwright.config.ts` đặt `DISABLE_RATE_LIMIT` qua `webServer.env`, nhưng
`reuseExistingServer` khiến Playwright dùng luôn một `npm run dev` mở sẵn ở cửa
sổ khác — server đó không có cờ. Năm test đỏ với thông báo "không tìm thấy nút
Menu tài khoản", chẳng gợi gì về nguyên nhân. Đổi cổng không cứu được vì Next 16
từ chối chạy hai dev server trong cùng thư mục. Sửa bằng cách cho dấu hiệu đi
theo **request**: header `x-e2e-no-rate-limit`, chỉ được nghe theo khi
`NODE_ENV !== 'production'`.

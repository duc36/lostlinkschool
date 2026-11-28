# Chương 10 — Database và Prisma: chỗ dữ liệu thật sự sống

> **Sau chương này bạn làm được gì**
> - Giải thích được vì sao một file JSON không thay được database, bằng một tình huống cụ thể
> - Đọc hiểu một câu lệnh SQL có `JOIN`, `GROUP BY` và `ORDER BY` mà không cần tra cứu
> - Viết được `schema.prisma` cho model `Item` và `Location` của LostLink, có relation và index
> - Chạy được `prisma migrate dev` và giải thích được thư mục `migrations/` chứa gì
> - Viết được truy vấn Prisma Client có `include`, `select`, `where` lồng nhau và `$transaction`
> - Nhận ra vấn đề N+1 trong code của mình và viết lại thành một truy vấn duy nhất
>
> **Bạn cần có trước:** Chương 7 (TypeScript), Chương 9 (Next.js). Docker Desktop đã cài và đang chạy.   **Thời gian ước lượng:** 220 phút

Trước khi có LostLink, trường của Đức đã có một hệ thống quản lý đồ thất lạc. Đó là một cuốn sổ kẻ ô đặt trên bàn bác bảo vệ ở cổng trường. Ai nhặt được gì thì ghi vào một dòng: ngày, món đồ, nhặt ở đâu, tên người nhặt. Ai mất gì thì lật sổ tìm.

Cuốn sổ ấy hoạt động được suốt nhiều năm, và nó có đầy đủ mọi thứ mà một database có. Mỗi dòng là một bản ghi. Mỗi cột là một loại thông tin. Có thứ tự thời gian. Có cách tìm — dù cách tìm là lật từng trang. Cuốn sổ chỉ thua database ở ba chỗ: nó không tìm nhanh được khi dày lên, nó không cho hai người ghi cùng lúc, và nó không có cách nào phát hiện khi ai đó ghi sai.

Ba chỗ thua ấy chính là ba lý do database tồn tại. Chương này đi qua từng lý do, rồi dựng cấu trúc dữ liệu thật cho LostLink bằng PostgreSQL 17 và Prisma 7.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Nếu bạn từng dùng Excel, bạn đã hiểu tám mươi phần trăm chương này rồi. Một sheet Excel là một table. Một dòng là một row. Một cột là một column. Khác biệt là database làm được ba việc mà Excel không: nó từ chối ghi khi dữ liệu sai quy định, nó xử lý được hàng nghìn người mở cùng lúc, và nó tìm một dòng trong triệu dòng nhanh như tìm trong trăm dòng.

---

## 10.1 Vì sao không lưu vào một file JSON

Câu hỏi này đáng được trả lời nghiêm túc, vì lưu vào file JSON là giải pháp đầu tiên mọi người mới nghĩ tới, và với dự án nhỏ thì nó chạy được thật.

Hình dung LostLink lưu toàn bộ danh sách món đồ vào `data/items.json`. Thêm một món nghĩa là: đọc cả file, thêm một phần tử vào mảng, ghi cả file đè lên. Đơn giản, không cần cài gì.

Bây giờ giờ ra chơi. Hai học sinh cùng bấm nút đăng tin, cách nhau ba mươi mili giây.

```text
thời điểm   người A                        người B
  t0        đọc file, có 40 món
  t1                                       đọc file, có 40 món
  t2        thêm "Ô gấp đen" → 41 món
  t3        ghi đè file (41 món)
  t4                                       thêm "Thẻ xe" → 41 món
  t5                                       ghi đè file (41 món)
```

Sau `t5`, file có 41 món. Món "Ô gấp đen" của người A biến mất hoàn toàn. Không có lỗi nào được ghi ra. Người A vẫn thấy màn hình báo "Đăng tin thành công". Món đồ ấy chỉ đơn giản là không còn tồn tại, và không ai biết cho tới khi chủ nhân của nó tìm mãi không thấy.

Đây gọi là **lost update** — hai bên cùng đọc một giá trị, cùng sửa, và bên ghi sau xoá mất thay đổi của bên ghi trước. Với file JSON, không có cách nào ngăn chuyện này ngoài việc tự viết cơ chế khoá, mà tự viết khoá đúng thì khó hơn nhiều so với vẻ ngoài của nó.

Database giải quyết bài toán này ở tầng nền, cùng với bốn bài toán khác mà file JSON không chạm tới.

| Bài toán | File JSON | Database |
|---|---|---|
| Hai người ghi cùng lúc | Mất dữ liệu, im lặng | Xử lý bằng transaction và khoá |
| Tìm 1 trong 100.000 dòng | Đọc hết file mỗi lần | Dùng index, đọc vài chục dòng |
| Ghi sai kiểu dữ liệu | Không ai chặn | Từ chối ngay, báo lỗi rõ ràng |
| Mất điện giữa lúc ghi | File hỏng, mất tất cả | Ghi log trước, khôi phục được |
| Hai chỗ dữ liệu mâu thuẫn | Tự bạn phải giữ đúng | Foreign key constraint chặn |

Điểm chung của cả năm dòng: chúng đều là những thứ *bạn có thể tự viết*, và đều là những thứ *bạn sẽ viết sai*. PostgreSQL đã được hàng chục nghìn người sửa lỗi trong ba mươi năm cho đúng năm việc đó.

---

## 10.2 Table, row, column, primary key

Một **table** là một tập hợp dữ liệu cùng loại, có cấu trúc cố định. Trong LostLink có table cho món đồ, table cho vị trí trong trường, table cho người dùng.

Một **column** là một trường thông tin trong table, có tên và có kiểu dữ liệu cố định. Column `title` của table `items` chứa chữ; column `happened_at` chứa thời điểm. Kiểu dữ liệu là một constraint — quy định mà database bắt buộc phải giữ — và nó chặn ngay lúc ghi chứ không đợi tới lúc đọc.

Một **row** là một bản ghi cụ thể: một món đồ, một vị trí, một người.

```text
table: locations
┌──────────┬─────────────────────┬──────────────┬───────────┐
│ id       │ name                │ type         │ is_active │
├──────────┼─────────────────────┼──────────────┼───────────┤
│ loc_a1   │ Hành lang tầng 2    │ CORRIDOR     │ true      │
│ loc_b7   │ Sân bóng rổ         │ PLAYGROUND   │ true      │
│ loc_c3   │ Thư viện            │ LIBRARY      │ true      │
└──────────┴─────────────────────┴──────────────┴───────────┘
```

**Primary key** là column dùng để nhận ra duy nhất một row. Database bắt buộc nó không được trùng và không được rỗng. Trong ví dụ trên, `id` là primary key.

Chọn gì làm primary key là một quyết định có hậu quả lâu dài. Ba lựa chọn phổ biến:

| Cách | Ví dụ | Ưu | Nhược |
|---|---|---|---|
| Số tự tăng | 1, 2, 3 | Ngắn, sắp xếp tự nhiên | Lộ quy mô hệ thống, đoán được id của người khác |
| UUID | `f47ac10b-58cc-...` | Sinh được ở client, không đoán được | Dài 36 ký tự, thứ tự ngẫu nhiên làm index phình |
| CUID | `clx3k9f0000abc123` | Không đoán được, có thứ tự theo thời gian | Cũng dài, ít quen thuộc hơn UUID |

LostLink dùng CUID. Lý do rất cụ thể: mã QR dán ở các vị trí trong trường trỏ tới địa chỉ chứa id, và nếu id là số tự tăng thì bất kỳ ai cũng đổi số trên thanh địa chỉ để xem tuần tự mọi món đồ trong hệ thống, kể cả những món đang trong quá trình xác minh. Không đoán được id không phải là bảo mật đầy đủ, nhưng nó loại bỏ đúng một cách dò dữ liệu rất dễ.

> **ĐÁNH ĐỔI.** Id không đoán được có cái giá của nó: link dài và xấu, và người dùng không đọc được id qua điện thoại cho nhau. Với những thứ người thật phải đọc lên thành lời — mã bàn giao sáu số khi trả đồ, mã QR trên tấm dán — LostLink dùng một mã ngắn riêng bên cạnh id, chứ không dùng chính id. Hai mục đích khác nhau thì hai giá trị khác nhau; ép một giá trị làm cả hai việc luôn dẫn tới thoả hiệp tệ ở cả hai phía.

---

## 10.3 Foreign key và các loại relation

Mỗi món đồ được nhặt ở một vị trí nào đó. Cách sai là chép tên vị trí vào từng row của table `items`:

```text
items: | id | title              | location_name      |
       | i1 | Bình nước xanh     | Hành lang tầng 2   |
       | i2 | Thẻ học sinh       | Hành lang tầng 2   |
       | i3 | Ô gấp đen          | Hành lang tầng hai |
```

Ba vấn đề hiện ra ngay. Cùng một chỗ được ghi bằng hai cách khác nhau ở row `i3`, nên đếm theo vị trí sẽ ra kết quả sai. Đổi tên vị trí thì phải sửa mọi row có nhắc tới nó. Và không có gì ngăn ai đó ghi vào một vị trí không tồn tại.

Cách đúng là để tên vị trí sống ở một table riêng, còn `items` chỉ giữ id trỏ tới đó.

```text
locations: | id     | name             |
           | loc_a1 | Hành lang tầng 2 |

items:     | id | title          | location_id |
           | i1 | Bình nước xanh | loc_a1      |
           | i2 | Thẻ học sinh   | loc_a1      |
```

Column `location_id` gọi là **foreign key** — column trỏ tới primary key của một table khác. Khai nó ra không chỉ để cho có: database sẽ *từ chối* ghi một row `items` có `location_id` không tồn tại trong `locations`, và tuỳ cấu hình, sẽ chặn hoặc xử lý theo quy tắc khi bạn xoá một vị trí đang được tham chiếu.

**Relation một-nhiều (1-n)** là dạng vừa mô tả: một vị trí có nhiều món đồ, một món đồ thuộc một vị trí. Foreign key luôn nằm ở phía "nhiều". Đây là dạng phổ biến nhất, chiếm phần lớn quan hệ trong LostLink: một người dùng có nhiều item đã đăng, một item có nhiều ảnh, một item có nhiều yêu cầu nhận.

**Relation nhiều-nhiều (n-n)** là khi cả hai phía đều "nhiều". Trong LostLink, một người dùng có nhiều huy hiệu, và một loại huy hiệu thuộc về nhiều người dùng. Không có chỗ nào đặt foreign key được, vì đặt ở đâu cũng chỉ chứa được một giá trị.

Cách giải là dựng thêm một table ở giữa, gọi là **join table**, mỗi row của nó là một cặp:

```text
users:       | id     | name    |
             | u_101  | Đức     |

badges:      | id     | code            |
             | b_gold | HELPER_GOLD     |

user_badges: | user_id | badge_id | awarded_at          |
             | u_101   | b_gold   | 2026-03-12 15:20:00 |
```

Table ở giữa mang tên `UserBadge` trong danh sách model của LostLink. Nó không chỉ là chỗ nối: column `awarded_at` là thông tin chỉ có nghĩa với *cặp* người dùng và huy hiệu, không thuộc về bên nào riêng. Đây cũng là lý do nên tự khai join table thay vì để công cụ sinh ngầm — sớm muộn bạn cũng cần thêm một field vào đó.

**Relation một-một (1-1)** hiếm hơn, dùng khi muốn tách một nhóm field ít khi đọc tới ra khỏi table chính, hoặc khi nhóm field đó có quy tắc bảo mật riêng.

---

## 10.4 Kiểu dữ liệu Postgres hay dùng

PostgreSQL có hàng chục kiểu. Bảng dưới là những kiểu bạn thật sự dùng trong một ứng dụng web, kèm chỗ chúng xuất hiện trong LostLink.

| Kiểu Postgres | Dùng cho | Trong LostLink |
|---|---|---|
| `text` | Chuỗi độ dài bất kỳ | `title`, `description` |
| `varchar(n)` | Chuỗi có giới hạn cứng | Ít dùng — `text` gần như luôn đủ |
| `integer` | Số nguyên tới khoảng 2 tỷ | `floor`, `returned_count` |
| `bigint` | Số nguyên rất lớn | Bộ đếm sự kiện trong audit log |
| `boolean` | Đúng hoặc sai | `is_active` |
| `numeric(p,s)` | Số thập phân chính xác tuyệt đối | Tiền, nếu về sau có tính năng thu phí |
| `double precision` | Số thực gần đúng | `map_x`, `map_y` — toạ độ trên bản đồ SVG |
| `timestamptz` | Thời điểm kèm múi giờ | `created_at`, `happened_at` |
| `date` | Chỉ ngày, không giờ | Ngày sinh, nếu cần |
| `uuid` | Định danh chuẩn UUID | Không dùng — LostLink dùng CUID lưu dạng `text` |
| `jsonb` | Dữ liệu JSON có cấu trúc thay đổi | `meta` của item, `payload` của audit log |
| `enum` | Một tập giá trị cố định | `ItemStatus`, `Category`, `ColorTag` |
| mảng `type[]` | Nhiều giá trị cùng kiểu trong một column | `colors` của item |

Ba lời khuyên rút ra từ bảng này, và cả ba đều là chỗ người mới hay chọn sai.

**Luôn dùng `timestamptz`, không dùng `timestamp` trần.** Kiểu không có múi giờ lưu một con số mà không ai biết nó tính theo giờ nào. Ngày mai server chuyển sang máy đặt ở múi giờ khác, mọi thời điểm trong database lệch đi vài tiếng mà không có dấu vết. Quy ước lành mạnh: lưu mọi thời điểm theo UTC với `timestamptz`, và chỉ đổi sang giờ Việt Nam ở lớp hiển thị.

**Đừng dùng số thực cho tiền.** `double precision` là số gần đúng — `0.1 + 0.2` trong kiểu này không bằng đúng `0.3`. Với toạ độ trên bản đồ thì sai số ở chữ số thứ mười lăm không ai thấy. Với tiền thì nó thành lệch sổ.

**`jsonb` là công cụ tốt bị lạm dụng nhiều nhất.** Nó hợp với dữ liệu mà bạn không biết trước hình dạng: nội dung một sự kiện trong audit log, cấu hình riêng của từng trường. Nó không hợp với thứ bạn sẽ tìm kiếm hoặc lọc thường xuyên, vì mỗi field trong `jsonb` là một field không được kiểm kiểu và không được index theo cách thông thường. Phép thử: nếu bạn sẽ viết `WHERE` trên một field, hãy cho nó thành column thật.

---

## 10.5 SQL đủ để đọc hiểu

Prisma sẽ viết SQL thay bạn. Nhưng khi truy vấn chậm, khi log in ra một câu lệnh lạ, hoặc khi cần một phép tổng hợp mà Prisma không diễn đạt được, bạn phải đọc được SQL. Mục này gói phần tối thiểu ấy.

**Đọc dữ liệu.**

```sql
-- Lấy 20 món đồ đang hiển thị, mới nhất trước
SELECT id, title, kind, created_at
FROM items
WHERE status = 'ACTIVE'
ORDER BY created_at DESC
LIMIT 20;
```

`SELECT` chọn column muốn lấy. `FROM` chỉ table. `WHERE` lọc row. `ORDER BY ... DESC` sắp giảm dần. `LIMIT` giới hạn số row trả về.

Điều kiện trong `WHERE` ghép được bằng `AND`, `OR`, `NOT`, và có vài toán tử đáng nhớ: `IN ('LOST', 'FOUND')` cho danh sách giá trị, `BETWEEN` cho khoảng, `ILIKE '%bình nước%'` cho tìm chuỗi không phân biệt hoa thường, `IS NULL` cho giá trị trống — chú ý là `= NULL` luôn sai, phải viết `IS NULL`.

**Nối hai table bằng `JOIN`.**

```sql
-- Món đồ kèm tên vị trí nhặt được
SELECT i.title, i.kind, l.name AS location_name
FROM items i
JOIN locations l ON l.id = i.location_id
WHERE i.status = 'ACTIVE'
ORDER BY i.created_at DESC;
```

`JOIN ... ON` nói cho database biết ghép row của hai table theo điều kiện nào. Chữ `i` và `l` là bí danh, viết cho ngắn. `AS location_name` đặt lại tên column trong kết quả.

Có một khác biệt phải nhớ: `JOIN` thường (viết đủ là `INNER JOIN`) chỉ giữ những row *ghép được*. Món đồ chưa ghi vị trí sẽ biến mất khỏi kết quả. Muốn giữ chúng lại, dùng `LEFT JOIN` — nó giữ mọi row của table bên trái và điền `NULL` vào phần bên phải khi không ghép được. Rất nhiều báo cáo thiếu số liệu chỉ vì dùng nhầm `JOIN` ở chỗ đáng lẽ phải `LEFT JOIN`.

**Đếm và gom nhóm.**

```sql
-- Mỗi vị trí có bao nhiêu món đồ, chỉ lấy nơi có từ 5 món trở lên
SELECT l.name, COUNT(i.id) AS item_count
FROM locations l
LEFT JOIN items i ON i.location_id = l.id
GROUP BY l.id, l.name
HAVING COUNT(i.id) >= 5
ORDER BY item_count DESC;
```

`GROUP BY` gom các row có cùng giá trị thành một nhóm, rồi `COUNT` đếm số row trong mỗi nhóm. Ngoài `COUNT` còn có `SUM`, `AVG`, `MIN`, `MAX`. `HAVING` lọc *sau khi* đã gom nhóm, khác `WHERE` lọc *trước*. Nhầm hai cái này là lỗi kinh điển: `WHERE COUNT(...) >= 5` không chạy được, vì lúc `WHERE` chạy thì chưa có nhóm nào để đếm.

**Ghi dữ liệu.**

```sql
INSERT INTO locations (id, name, type, is_active)
VALUES ('loc_d9', 'Phòng thí nghiệm Hoá', 'LAB', true);

UPDATE items
SET status = 'RETURNED', updated_at = now()
WHERE id = 'i1';

DELETE FROM items
WHERE status = 'DRAFT' AND created_at < now() - interval '30 days';
```

Một thói quen đáng tập ngay từ hôm nay: **viết `WHERE` trước, viết `UPDATE` hoặc `DELETE` sau.** Gõ thiếu mệnh đề `WHERE` trong một câu `DELETE` sẽ xoá toàn bộ table, và trên database production thì không có nút hoàn tác. Cách an toàn là viết câu `SELECT` với đúng `WHERE` đó trước, nhìn kết quả trả về đúng những row mình định đụng tới, rồi mới đổi `SELECT` thành `DELETE`.

> **DỪNG LẠI VÀ THỬ.** Sau khi dựng xong database ở Chương 18, mở Prisma Studio hoặc một công cụ SQL bất kỳ và tự viết ba câu: đếm số item theo từng `status`; liệt kê năm vị trí có nhiều item nhất; tìm mọi item có `title` chứa chữ "thẻ" không phân biệt hoa thường. Ba câu này dùng đúng ba nhóm cú pháp vừa học, và tự viết một lần đáng giá hơn đọc lại ba lần.

---

## 10.6 Index: vì sao truy vấn chậm, và cái giá của việc chữa

Hình dung cuốn sổ của bác bảo vệ đã dày một nghìn trang. Có người tới hỏi "hôm nào có ai nhặt được thẻ học sinh không". Bác phải lật từng trang từ đầu tới cuối. Với một nghìn trang thì mất cả buổi.

Database làm y hệt như vậy khi không có index. Thao tác ấy gọi là **sequential scan** — đọc lần lượt toàn bộ row của table để tìm những row khớp điều kiện. Với một nghìn row thì không ai để ý. Với một trăm nghìn row thì mỗi lần mở trang feed là một lần chờ.

**Index** là một cấu trúc phụ mà database dựng sẵn, cho phép tìm tới đúng row cần mà không đọc hết table. Giống như phần mục lục tra cứu ở cuối một cuốn sách: từ khoá được sắp theo thứ tự, mỗi từ ghi kèm số trang. Bạn tra từ khoá trong vài giây thay vì lật cả cuốn.

```sql
-- Không có index: đọc hết 100.000 row để tìm 20 row khớp
SELECT * FROM items WHERE status = 'ACTIVE' ORDER BY created_at DESC LIMIT 20;

-- Tạo index cho đúng truy vấn trên
CREATE INDEX items_status_created_at_idx ON items (status, created_at DESC);
```

**Thứ tự column trong index không phải chuyện tuỳ ý.** Index `(status, created_at)` dùng được cho truy vấn lọc theo `status`, và cho truy vấn lọc theo `status` rồi sắp theo `created_at`. Nhưng nó gần như vô dụng với truy vấn chỉ sắp theo `created_at` mà không lọc `status`. Quy tắc: column dùng để lọc bằng dấu bằng đứng trước, column dùng để sắp xếp hoặc so sánh khoảng đứng sau.

**Index không miễn phí, và đây là phần người mới hay bỏ qua.** Mỗi index là một cấu trúc dữ liệu riêng nằm trên đĩa. Mỗi lần bạn `INSERT`, `UPDATE` hay `DELETE` một row, database phải cập nhật *tất cả* index của table đó. Một table có tám index thì mỗi lần ghi là chín lần ghi.

| Đặc điểm | Có index | Không index |
|---|---|---|
| Tốc độ đọc theo điều kiện đã index | Rất nhanh | Chậm dần theo số row |
| Tốc độ ghi | Chậm hơn, tỷ lệ với số index | Nhanh nhất |
| Dung lượng đĩa | Tốn thêm | Không tốn thêm |
| Công bảo trì | Phải rà lại khi truy vấn đổi | Không có |

Nguyên tắc thực hành cho LostLink: index cho column xuất hiện trong `WHERE` và `ORDER BY` của những truy vấn chạy thường xuyên; index cho mọi foreign key; và không index cho column mà bạn chỉ lọc một lần trong trang admin mỗi tháng.

Cách kiểm tra database có dùng index hay không là đặt `EXPLAIN ANALYZE` trước câu lệnh. Kết quả in ra kế hoạch thực thi. Thấy chữ `Seq Scan` trên một table lớn là dấu hiệu thiếu index; thấy `Index Scan` là index đang được dùng.

> **CHẾ ĐỘ HỎNG.** Có một cái bẫy khiến index đã tạo mà vẫn không được dùng: bọc column trong một hàm. Câu `WHERE lower(title) LIKE '%thẻ%'` không dùng được index thường trên `title`, vì index lưu giá trị gốc chứ không lưu giá trị đã qua hàm `lower`. Đây chính là lý do LostLink có column `search_text` lưu sẵn dạng đã chuẩn hoá — bỏ dấu, viết thường — và index trên chính column đó. Mục 10.8 sẽ giải thích quyết định này dưới góc nhìn chuẩn hoá dữ liệu.

---

## 10.7 Transaction và ACID, giải thích bằng chuyển tiền

Ví dụ kinh điển vì nó cho thấy đúng vấn đề. Chuyển 100 nghìn từ tài khoản A sang tài khoản B gồm hai thao tác: trừ 100 nghìn ở A, cộng 100 nghìn ở B.

Nếu server mất điện đúng giữa hai thao tác, 100 nghìn ấy biến mất khỏi hệ thống. Không phải chuyển nhầm chỗ — nó không còn tồn tại ở đâu cả.

**Transaction** là cách gói nhiều thao tác thành một đơn vị không chia cắt được: hoặc tất cả cùng thành công, hoặc tất cả cùng bị huỷ và database quay về đúng trạng thái trước đó.

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100000 WHERE id = 'A';
UPDATE accounts SET balance = balance + 100000 WHERE id = 'B';
COMMIT;
```

Mất điện trước `COMMIT` thì khi khởi động lại, database tự huỷ mọi thay đổi dở dang. Số dư của A trở về nguyên vẹn.

Bốn tính chất mà một transaction bảo đảm được gọi tắt là **ACID**.

**Atomicity** — nguyên tử — là tính chất vừa mô tả: không có trạng thái nửa chừng. Một transaction hoặc xảy ra trọn vẹn, hoặc coi như chưa từng xảy ra.

**Consistency** — nhất quán — nghĩa là database chuyển từ một trạng thái hợp lệ sang một trạng thái hợp lệ khác. Mọi constraint bạn khai đều còn đúng sau khi transaction xong. Nếu một thao tác trong transaction vi phạm foreign key, cả transaction bị huỷ.

**Isolation** — cô lập — nghĩa là hai transaction chạy cùng lúc không nhìn thấy trạng thái dở dang của nhau. Đây chính là thứ giải quyết bài toán lost update ở mục 10.1: hai học sinh cùng đăng tin thì database xử lý sao cho kết quả giống như hai thao tác diễn ra lần lượt.

**Durability** — bền vững — nghĩa là một khi `COMMIT` đã trả về thành công, dữ liệu đã nằm trên đĩa và không mất khi mất điện. PostgreSQL làm việc này bằng cách ghi ý định vào một file log trước khi sửa dữ liệu thật.

Trong LostLink, transaction cần cho mọi thao tác đụng tới nhiều table cùng lúc. Ví dụ rõ nhất là bước bàn giao đồ: đổi trạng thái item sang `RETURNED`, đổi trạng thái claim sang `HANDED_OVER`, cộng điểm việc tốt cho người nhặt, ghi một dòng vào audit log, và tạo một thông báo. Năm thao tác trên năm table. Nếu bước thứ ba thất bại mà hai bước đầu đã ghi, hệ thống rơi vào trạng thái mâu thuẫn: món đồ đã trả nhưng yêu cầu nhận vẫn treo.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Giống như thủ tục sang tên xe máy ở phòng công chứng. Hoặc bạn ra về với đầy đủ giấy tờ mang tên mình và bên kia có tiền, hoặc mọi thứ giữ nguyên như lúc chưa tới. Không có kết cục nào mà giấy tờ đã sang tên còn tiền thì chưa chuyển. Người ta thiết kế thủ tục như vậy không phải vì thích rườm rà, mà vì trạng thái nửa chừng là chỗ mọi tranh chấp sinh ra.

---

## 10.8 Chuẩn hoá tới 3NF, và khi nào cố tình đi ngược lại

**Chuẩn hoá** là quá trình sắp xếp dữ liệu sao cho mỗi sự thật chỉ được lưu ở đúng một chỗ. Mục đích không phải là đẹp về mặt lý thuyết, mà là loại bỏ một nhóm lỗi rất cụ thể: sửa một chỗ mà quên chỗ kia, rồi hai chỗ mâu thuẫn nhau.

Có nhiều mức, nhưng ba mức đầu giải quyết gần hết vấn đề thực tế.

**Dạng chuẩn 1 (1NF): mỗi ô chứa đúng một giá trị.** Vi phạm trông như thế này:

```text
| id | title       | colors                |
| i1 | Áo khoác    | "đen, xám, trắng"     |
```

Ba màu nhét vào một ô dạng chuỗi. Muốn tìm mọi món màu xám, bạn phải dò chuỗi, và sẽ khớp nhầm với "xám nhạt" hoặc bỏ sót vì khoảng trắng. Cách sửa là tách ra một table riêng, hoặc — như PostgreSQL cho phép — dùng column kiểu mảng có kiểu phần tử rõ ràng. LostLink chọn cách thứ hai với `colors ColorTag[]`, vì mỗi phần tử vẫn là một giá trị enum được kiểm, không phải chuỗi tự do.

**Dạng chuẩn 2 (2NF): mọi column phải phụ thuộc vào toàn bộ primary key, không phụ thuộc một phần.** Mức này chỉ có ý nghĩa khi primary key gồm nhiều column. Ví dụ table `user_badges` có primary key là cặp `(user_id, badge_id)`. Nếu bạn thêm vào đó column `badge_description`, nó vi phạm 2NF: mô tả của huy hiệu chỉ phụ thuộc `badge_id`, không liên quan gì tới `user_id`. Hậu quả là cùng một mô tả bị lặp lại ở mọi row của mọi người có huy hiệu đó, và sửa mô tả thì phải sửa hàng trăm row.

**Dạng chuẩn 3 (3NF): không có column nào phụ thuộc vào một column không phải key.** Ví dụ trong LostLink: nếu table `items` có cả `location_id` và `location_building`, thì `location_building` phụ thuộc vào `location_id` chứ không phụ thuộc vào `item`. Đổi toà nhà của một vị trí sẽ khiến mọi item cũ ghi sai. Toà nhà là thuộc tính của vị trí, nên nó phải sống ở table `locations`.

Quy tắc gọn để nhớ cả ba: **mỗi sự thật một chỗ, và chỗ đó là nơi sự thật ấy thật sự thuộc về.**

**Bây giờ tới phần thú vị: khi nào cố tình vi phạm.** Chuẩn hoá tối ưu cho việc ghi và cho tính đúng đắn. Nó đánh đổi bằng việc đọc — dữ liệu nằm rải ở nhiều table thì mỗi lần đọc phải `JOIN`. **Phi chuẩn hoá** là chấp nhận lưu trùng một cách có kiểm soát để đọc nhanh hơn.

LostLink phi chuẩn hoá ở đúng hai chỗ, và cả hai đều có lý do đo được.

Chỗ thứ nhất là column `search_text` trên table `items`. Giá trị của nó được tính từ `title`, `description`, `brand` và `category` — bỏ dấu tiếng Việt, viết thường, gộp lại. Về lý thuyết đây là dữ liệu trùng lặp hoàn toàn. Nhưng không có nó thì mỗi lần tìm kiếm, database phải chạy hàm chuẩn hoá lên từng row của cả table, và như hộp cảnh báo ở mục 10.6 đã nói, index không giúp gì được cho truy vấn kiểu đó.

Chỗ thứ hai là column `returned_count` trên table `users`, phục vụ bảng vàng trung thực. Đếm lại từ đầu mỗi lần mở trang là một phép `COUNT` có `JOIN` trên toàn bộ lịch sử. Giữ sẵn một con số và cộng thêm mỗi khi có món được trả thì đọc chỉ còn một lần truy cập.

Cái giá của cả hai chỗ là như nhau, và phải nói rõ: **dữ liệu trùng lặp có thể lệch.** Nếu code cập nhật `title` mà quên cập nhật `search_text`, tìm kiếm sẽ không thấy món đó. Nếu một món bị chuyển trạng thái mà `returned_count` không được cộng, bảng vàng sai. Vì vậy cả hai chỗ đều được cập nhật bên trong cùng một transaction với dữ liệu gốc, không bao giờ tách rời.

> **ĐÁNH ĐỔI.** Phi chuẩn hoá là một khoản vay: bạn mượn tốc độ đọc hôm nay và trả bằng công bảo trì mỗi ngày về sau. Chỉ vay khi đã đo được rằng bản chuẩn hoá thật sự chậm, và chỉ vay ở những chỗ ít điểm ghi. Người mới thường làm ngược — phi chuẩn hoá từ đầu "cho nhanh", rồi sáu tháng sau có ba chỗ ghi dữ liệu, hai chỗ nhớ cập nhật và một chỗ quên.

---

## 10.9 Prisma: ánh xạ table thành object

Bạn đã có một database chứa table và row. Ứng dụng Next.js của bạn làm việc với object TypeScript. Giữa hai thế giới ấy phải có một lớp dịch.

Cách thô sơ là tự viết SQL trong code rồi tự chuyển kết quả thành object. Chạy được, nhưng mọi câu lệnh chỉ là chuỗi ký tự — gõ sai tên column thì không ai báo cho tới lúc chạy, và không có gì bảo đảm type bạn khai trong TypeScript khớp với hình dạng thật của kết quả.

**Prisma** là một **ORM** — Object-Relational Mapper, lớp ánh xạ giữa table trong database và object trong ngôn ngữ lập trình. Bạn mô tả cấu trúc dữ liệu một lần trong file `schema.prisma`, và Prisma sinh ra từ đó hai thứ: các câu lệnh SQL để tạo table, và một thư viện TypeScript có type đầy đủ để truy vấn.

Kết quả cụ thể: gõ `prisma.item.findMany({ where: { statuz: "ACTIVE" } })` thì trình soạn thảo gạch đỏ ngay tại chỗ, vì không có field nào tên `statuz`. Đổi tên một column trong schema thì mọi chỗ trong code dùng tên cũ đều báo lỗi trước khi bạn kịp chạy.

Cài đặt và khởi tạo:

```bash
# chạy trong thư mục lostlink-school/
npm install prisma --save-dev
npm install @prisma/client
npx prisma init --datasource-provider postgresql
```

Lệnh cuối tạo ra `prisma/schema.prisma` và thêm dòng `DATABASE_URL` vào `.env`.

Prisma 7 dùng một file cấu hình riêng ở thư mục gốc:

```ts
// prisma.config.ts
import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
});
```

Dòng 2 đáng chú ý và là chỗ vấp phổ biến nhất khi chuyển sang Prisma 7: **file cấu hình không tự đọc `.env` nữa**. Bạn phải nạp nó ra một cách tường minh, nếu không `DATABASE_URL` sẽ là `undefined` và mọi lệnh Prisma báo lỗi thiếu chuỗi kết nối.

---

## 10.10 `schema.prisma`: cú pháp đầy đủ qua model của LostLink

Đây là schema thật cho hai model trung tâm. Đọc hết một lượt trước, phần giải thích nằm ngay bên dưới.

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum ItemKind {
  LOST
  FOUND
}

enum ItemStatus {
  DRAFT
  ACTIVE
  MATCHED
  CLAIMED
  RETURNED
  ARCHIVED
  REJECTED
}

enum Category {
  PHONE
  WALLET
  KEYS
  ID_CARD
  BOOK
  NOTEBOOK
  STATIONERY
  CLOTHING
  BAG
  BOTTLE
  UMBRELLA
  EARPHONES
  GLASSES
  OTHER
}

enum ColorTag {
  BLACK
  WHITE
  GRAY
  RED
  ORANGE
  YELLOW
  GREEN
  BLUE
  PURPLE
  PINK
  BROWN
  MULTI
}

enum LocationType {
  CLASSROOM
  CORRIDOR
  PLAYGROUND
  LIBRARY
  CANTEEN
  GYM
  LAB
  OFFICE
  GATE
  STAIRS
  TOILET
  OTHER
}

enum StorageState {
  WITH_FINDER
  AT_OFFICE
  RETURNED
}

model Location {
  id        String       @id @default(cuid())
  name      String
  slug      String       @unique
  type      LocationType
  building  String?
  floor     Int?
  mapX      Float?       @map("map_x")
  mapY      Float?       @map("map_y")
  isActive  Boolean      @default(true) @map("is_active")
  createdAt DateTime     @default(now()) @map("created_at")
  updatedAt DateTime     @updatedAt @map("updated_at")

  items   Item[]
  qrCodes QrCode[]

  @@index([type])
  @@index([isActive])
  @@map("locations")
}

model Item {
  id           String        @id @default(cuid())
  kind         ItemKind
  status       ItemStatus    @default(ACTIVE)
  title        String
  description  String
  category     Category
  colors       ColorTag[]
  brand        String?
  searchText   String        @map("search_text")
  happenedAt   DateTime      @map("happened_at")
  storageState StorageState? @map("storage_state")
  contactNote  String?       @map("contact_note")
  meta         Json?
  createdAt    DateTime      @default(now()) @map("created_at")
  updatedAt    DateTime      @updatedAt @map("updated_at")

  reporterId String @map("reporter_id")
  reporter   User   @relation(fields: [reporterId], references: [id], onDelete: Cascade)

  locationId String?   @map("location_id")
  location   Location? @relation(fields: [locationId], references: [id], onDelete: SetNull)

  images ItemImage[]

  @@index([kind, status, createdAt(sort: Desc)])
  @@index([locationId])
  @@index([category])
  @@index([searchText])
  @@map("items")
}
```

**Khối `generator`.** Prisma 7 dùng generator tên `prisma-client` — khác với `prisma-client-js` của các bản trước — và nó **bắt buộc** phải có `output` chỉ rõ thư mục xuất ra. Code sinh ra nằm trong dự án của bạn, không nằm ẩn trong `node_modules`, nên bạn mở ra đọc được và công cụ kiểm type nhìn thấy nó rõ ràng. Nhớ thêm `src/generated/` vào `.gitignore`: đó là sản phẩm sinh ra, không phải code viết tay.

**Khối `datasource`.** Khai loại database và chuỗi kết nối. `env("DATABASE_URL")` đọc từ biến môi trường thay vì viết cứng — chuỗi này chứa mật khẩu, và Chương 9 đã nói vì sao nó không được nằm trong code.

**Khối `enum`.** Sinh ra kiểu enum thật trong PostgreSQL, không phải chuỗi tự do. Database sẽ từ chối ghi một giá trị ngoài danh sách. So với việc dùng `String` rồi tự kiểm trong code, cách này chặn lỗi ở tầng thấp nhất, nơi không có đường vòng nào lách qua được.

**Field và kiểu.** Dấu `?` sau kiểu nghĩa là field cho phép `NULL`. Dấu `[]` nghĩa là mảng. `Json?` ánh xạ sang `jsonb`. `DateTime` ánh xạ sang `timestamptz`.

**Các attribute một dấu `@`** áp cho một field.

| Attribute | Việc nó làm |
|---|---|
| `@id` | Đánh dấu primary key |
| `@default(cuid())` | Sinh CUID khi tạo row mới |
| `@default(now())` | Lấy thời điểm hiện tại |
| `@default(ACTIVE)` | Giá trị mặc định là một thành viên của enum |
| `@unique` | Constraint không cho trùng |
| `@updatedAt` | Prisma tự cập nhật mỗi lần `update` |
| `@map("search_text")` | Tên column thật trong database, khác tên field trong code |
| `@relation(...)` | Khai foreign key và quy tắc khi xoá |

**Các attribute hai dấu `@@`** áp cho cả model: `@@index([...])` tạo index, `@@unique([...])` tạo constraint unique trên nhiều column, `@@map("items")` đặt tên table thật.

Vì sao cần `@map` và `@@map`? Vì hai thế giới có hai quy ước đặt tên khác nhau. TypeScript viết `searchText` kiểu camelCase; SQL viết `search_text` kiểu snake_case. Hai attribute này cho phép mỗi bên giữ quy ước của mình mà không bên nào phải nhượng bộ.

**Relation đọc thế nào.** Ở model `Item`, cặp `locationId` và `location` đi liền nhau: field thứ nhất là foreign key thật trong database, field thứ hai là lối đi trong code để lấy cả object `Location`. Phần `@relation(fields: [locationId], references: [id])` nối hai đầu lại. Ở phía `Location`, dòng `items Item[]` là chiều ngược lại — nó không tạo column nào trong database, chỉ tồn tại để bạn viết được `location.items` trong code.

**`onDelete` là một quyết định nghiệp vụ, không phải chi tiết kỹ thuật.** Item dùng `onDelete: Cascade` với người đăng: xoá tài khoản thì xoá luôn mọi tin người đó đã đăng. Nhưng với vị trí thì dùng `onDelete: SetNull`: gỡ bỏ một vị trí trong trường không được phép xoá mất lịch sử những món đồ từng nhặt được ở đó, chỉ đơn giản là chúng không còn gắn với vị trí nào. Chọn sai ở đây là mất dữ liệu vĩnh viễn, nên đây là dòng đáng dừng lại suy nghĩ lâu nhất trong cả file.

> **TỪ HỆ THỐNG THẬT.** LostLink có 18 model trong `prisma/schema.prisma`, và Chương 13 sẽ dựng đủ cả 18 kèm sơ đồ quan hệ. Hai model ở trên là phần lõi. Model `Item` cố ý gộp cả tin báo mất và tin báo nhặt được vào một table, phân biệt bằng field `kind`, thay vì tách thành hai table riêng — vì matching engine ở Chương 24 phải so mọi tin thuộc loại này với mọi tin thuộc loại kia, và một table duy nhất làm truy vấn đó gọn hơn hẳn.

---

## 10.11 Migration: cách database thay đổi mà không mất dữ liệu

Bạn vừa mô tả cấu trúc mong muốn trong `schema.prisma`. Database thật thì vẫn rỗng. Cầu nối giữa hai thứ là **migration** — một bước thay đổi cấu trúc database, được ghi lại thành file và đánh số theo thứ tự.

```bash
# chạy trong thư mục lostlink-school/
npx prisma migrate dev --name init
```

Lệnh này làm bốn việc, theo đúng thứ tự.

Thứ nhất, nó so `schema.prisma` với trạng thái hiện tại của database và tính ra phần chênh lệch. Thứ hai, nó viết phần chênh lệch ấy thành SQL và lưu vào một thư mục mới trong `prisma/migrations/`. Thứ ba, nó chạy file SQL đó lên database. Thứ tư, nó sinh lại Prisma Client để code TypeScript của bạn biết về cấu trúc mới.

Kết quả trên đĩa:

```text
prisma/
├── schema.prisma
└── migrations/
    ├── migration_lock.toml
    ├── 20260828093000_init/
    │   └── migration.sql
    └── 20260901142200_add_search_text_index/
        └── migration.sql
```

Tên thư mục bắt đầu bằng thời điểm tạo, nên thứ tự chạy luôn xác định. Mỗi `migration.sql` là SQL thuần, mở ra đọc được:

```sql
-- prisma/migrations/20260901142200_add_search_text_index/migration.sql
CREATE INDEX "items_search_text_idx" ON "items"("search_text");
```

Database cũng giữ một table riêng tên `_prisma_migrations` ghi lại những migration đã chạy. Nhờ vậy Prisma biết chính xác cần chạy thêm những file nào khi bạn kéo code mới về.

**Vì sao không được sửa một migration đã chạy.** Đây là quy tắc quan trọng nhất của mục này, và vi phạm nó gây ra loại lỗi khó chịu nhất.

Giả sử bạn tạo migration `init`, chạy trên máy mình, rồi push lên Git. Bạn nhận ra quên một column, nên mở `migration.sql` ra sửa thêm vào. Trên máy bạn không có gì xảy ra, vì migration đó đã được ghi là "đã chạy" và Prisma không chạy lại.

Nhưng người khác kéo code về, database của họ chưa có gì, nên họ chạy bản đã sửa. Bây giờ hai database có cấu trúc khác nhau dù cùng một lịch sử migration. Prisma phát hiện điều đó bằng cách so mã băm nội dung file, và nó sẽ báo lỗi `migration ... was modified after it was applied` — thông báo trông đáng sợ nhưng thật ra là nó đang cứu bạn khỏi một sự cố lớn hơn nhiều.

Cách làm đúng: **migration chỉ thêm, không sửa.** Quên một column thì thêm nó vào `schema.prisma` rồi chạy `prisma migrate dev --name add_missing_column`, sinh ra một migration mới. Lịch sử database giống hệt lịch sử Git ở điểm này — nó là chuỗi các thay đổi đã xảy ra, không phải bản mô tả trạng thái hiện tại.

Ngoại lệ duy nhất: migration chưa từng được chia sẻ với ai và chưa chạy ở đâu ngoài máy bạn. Lúc đó xoá thư mục migration đó, reset database local, rồi tạo lại là chấp nhận được.

**Ba lệnh, ba mục đích khác nhau.**

| Lệnh | Dùng khi | Cảnh báo |
|---|---|---|
| `prisma migrate dev` | Đang phát triển, muốn tạo migration mới | Không bao giờ chạy trên production |
| `prisma migrate deploy` | Trên server thật, chạy những migration đã có | Không tạo migration mới, không hỏi gì |
| `prisma db push` | Thử nghiệm nhanh, chưa cần lịch sử | Không tạo file migration, có thể mất dữ liệu |

> **CHẾ ĐỘ HỎNG.** `prisma migrate dev` phát hiện database lệch khỏi lịch sử migration sẽ hỏi bạn có muốn reset không — và reset nghĩa là **xoá toàn bộ dữ liệu**. Trên máy local, chấp nhận được, chạy lại seed là xong. Trên bất kỳ database nào có dữ liệu thật thì đây là thảm hoạ. Vì vậy quy tắc cứng: `migrate dev` chỉ chạy với `DATABASE_URL` trỏ tới database local; trên server chỉ dùng `migrate deploy`. Chương 46 sẽ dựng đường ống deploy theo đúng ranh giới đó.

---

## 10.12 Prisma Client: truy vấn có type đầy đủ

Prisma Client là thư viện sinh ra từ schema. Trước hết, tạo một instance dùng chung:

```ts
// src/server/db.ts
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

Đoạn giữ instance trong `globalThis` không phải mẹo vặt, nó giải quyết một vấn đề thật: ở chế độ dev, Next.js nạp lại module mỗi lần bạn sửa file, và nếu mỗi lần nạp lại tạo một `PrismaClient` mới thì sau vài chục lần sửa, database từ chối kết nối vì hết chỗ. Ở production module chỉ nạp một lần nên không cần.

**Đọc dữ liệu.** `findMany` trả về mảng, `findUnique` tìm theo field unique và trả về một row hoặc `null`, `findFirst` lấy row đầu tiên khớp điều kiện.

```ts
// src/server/services/item.ts
import { prisma } from "@/server/db";

export function listRecentItems() {
  return prisma.item.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export function getItemById(id: string) {
  return prisma.item.findUnique({ where: { id } });
}
```

**`include` và `select` giải quyết hai bài toán khác nhau.** `include` giữ nguyên mọi field của model rồi *thêm* dữ liệu quan hệ. `select` chọn *chính xác* những field muốn lấy, và mọi field không liệt kê sẽ không có trong kết quả.

```ts
// Lấy đủ mọi field của item, kèm tên vị trí và danh sách ảnh
prisma.item.findUnique({
  where: { id },
  include: {
    location: { select: { id: true, name: true } },
    images: { orderBy: { order: "asc" } },
  },
});

// Chỉ lấy đúng bốn field — kết quả gọn hơn nhiều
prisma.item.findMany({
  where: { status: "ACTIVE" },
  select: {
    id: true,
    title: true,
    kind: true,
    location: { select: { name: true } },
  },
});
```

Không dùng cả hai cùng một cấp — Prisma báo lỗi ngay, vì hai lệnh mâu thuẫn nhau về ý định. Lời khuyên thực dụng: dùng `select` cho danh sách dài, vì mỗi field thừa nhân với hai trăm row là hai trăm giá trị đi qua mạng vô ích; dùng `include` cho trang chi tiết, nơi bạn cần gần hết mọi thứ.

Điểm đáng giá nhất: **type trả về thay đổi theo truy vấn.** Viết `select` bốn field thì TypeScript biết object trả về chỉ có bốn field đó, và truy cập field thứ năm sẽ bị gạch đỏ ngay trong trình soạn thảo.

**`where` nâng cao.** Prisma diễn đạt được gần như mọi điều kiện SQL thông thường.

```ts
// src/server/services/item.ts
export function searchItems(params: {
  keyword: string;
  categories: Category[];
  since: Date;
}) {
  return prisma.item.findMany({
    where: {
      status: { in: ["ACTIVE", "MATCHED"] },
      category: { in: params.categories },
      happenedAt: { gte: params.since },
      OR: [
        { searchText: { contains: params.keyword } },
        { brand: { contains: params.keyword, mode: "insensitive" } },
      ],
      NOT: { storageState: "RETURNED" },
      location: { isActive: true },
      images: { some: { url: { not: "" } } },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 30,
  });
}
```

Dòng 9 lọc theo danh sách giá trị. Dòng 11 lấy từ một thời điểm trở đi (`gte` là lớn hơn hoặc bằng; còn có `gt`, `lt`, `lte`). Dòng 12–15 là `OR` giữa hai điều kiện. Dòng 17 loại trừ. Dòng 18 lọc theo field của bảng quan hệ — Prisma tự dịch thành `JOIN`. Dòng 19 dùng `some`: chỉ lấy item có *ít nhất một* ảnh thoả điều kiện; hai từ khoá anh em là `every` (mọi ảnh đều thoả) và `none` (không ảnh nào thoả).

**Ghi dữ liệu.**

```ts
// Tạo mới, kèm tạo luôn các row quan hệ
const item = await prisma.item.create({
  data: {
    kind: "FOUND",
    title: "Bình nước Lock&Lock xanh",
    description: "Bình giữ nhiệt màu xanh, có dán sticker hình mèo",
    category: "BOTTLE",
    colors: ["BLUE", "WHITE"],
    searchText: "binh nuoc lock lock xanh binh giu nhiet sticker meo",
    happenedAt: new Date(),
    reporterId: user.id,
    locationId: "loc_a1",
    images: {
      create: [{ url: "https://.../a.webp", order: 0 }],
    },
  },
});

// Sửa
await prisma.item.update({
  where: { id },
  data: { status: "RETURNED" },
});

// Xoá
await prisma.item.delete({ where: { id } });

// Có thì sửa, chưa có thì tạo
await prisma.userBadge.upsert({
  where: { userId_badgeId: { userId, badgeId } },
  update: { awardedAt: new Date() },
  create: { userId, badgeId, awardedAt: new Date() },
});
```

`upsert` cần một field unique để quyết định "đã có hay chưa". Ở đây `userId_badgeId` là tên Prisma tự đặt cho constraint `@@unique([userId, badgeId])` khai trong model.

**Đếm và gom nhóm.**

```ts
// src/server/services/stats.ts
export async function getDashboardStats() {
  const [totalActive, byCategory] = await Promise.all([
    prisma.item.count({ where: { status: "ACTIVE" } }),
    prisma.item.groupBy({
      by: ["category"],
      where: { status: { in: ["ACTIVE", "RETURNED"] } },
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 5,
    }),
  ]);

  return { totalActive, byCategory };
}
```

`groupBy` là bản Prisma của `GROUP BY` trong SQL. `by` nói gom theo column nào, `_count` là phép đếm, và có thể sắp xếp theo chính kết quả đếm đó.

**`$transaction` có hai dạng, dùng cho hai tình huống.**

Dạng mảng chạy nhiều thao tác độc lập trong một transaction:

```ts
await prisma.$transaction([
  prisma.item.update({ where: { id: itemId }, data: { status: "RETURNED" } }),
  prisma.claim.update({ where: { id: claimId }, data: { status: "HANDED_OVER" } }),
]);
```

Dạng hàm dùng khi thao tác sau cần kết quả của thao tác trước, hoặc khi có logic rẽ nhánh ở giữa:

```ts
// src/server/services/claim.ts
export async function handOverItem(claimId: string, supervisorId: string) {
  return prisma.$transaction(async (tx) => {
    const claim = await tx.claim.findUnique({
      where: { id: claimId },
      select: { id: true, itemId: true, requesterId: true, status: true },
    });
    if (!claim || claim.status !== "APPROVED") {
      throw new Error("CLAIM_NOT_APPROVED");
    }

    await tx.claim.update({
      where: { id: claim.id },
      data: { status: "HANDED_OVER", reviewerId: supervisorId, reviewedAt: new Date() },
    });

    const item = await tx.item.update({
      where: { id: claim.itemId },
      data: { status: "RETURNED" },
    });

    await tx.user.update({
      where: { id: item.reporterId },
      data: { returnedCount: { increment: 1 } },
    });

    return item;
  });
}
```

Dòng 3 mở transaction và nhận `tx` — bên trong khối này, **mọi truy vấn phải dùng `tx` chứ không dùng `prisma`**. Gọi nhầm `prisma` sẽ khiến thao tác đó chạy ngoài transaction, và khi có lỗi thì nó không được huỷ cùng những thao tác kia. Lỗi này im lặng và rất khó phát hiện, nên đáng để tự kiểm mỗi lần viết `$transaction`.

Dòng 8–10 ném exception khi trạng thái không hợp lệ. Ném lỗi trong khối transaction là cách huỷ toàn bộ: Prisma bắt được, huỷ mọi thay đổi, rồi ném tiếp ra ngoài cho bạn xử lý. Dòng 26 dùng `increment` — cộng thêm trực tiếp ở database thay vì đọc rồi cộng rồi ghi, nên hai lần cộng đồng thời không đè lên nhau. Đây đúng là cách tránh bài toán lost update ở mục 10.1.

---

## 10.13 N+1: một truy vấn hoá thành hai trăm

Đây là vấn đề hiệu năng phổ biến nhất khi dùng ORM, và nó sinh ra từ một đoạn code trông rất hợp lý.

```ts
// SAI — 1 truy vấn lấy danh sách, rồi N truy vấn lấy vị trí
const items = await prisma.item.findMany({ where: { status: "ACTIVE" }, take: 200 });

for (const item of items) {
  const location = await prisma.location.findUnique({
    where: { id: item.locationId! },
  });
  console.log(item.title, location?.name);
}
```

Đọc thì thấy hai lời gọi Prisma. Chạy thì database nhận 201 câu lệnh: một câu lấy danh sách, rồi hai trăm câu lấy vị trí. Tên gọi N+1 đến từ đó — một truy vấn gốc cộng N truy vấn con.

Trên máy local, database nằm ngay trong Docker cùng máy, mỗi truy vấn mất chưa tới một mili giây, và bạn không nhận ra gì. Trên production, database nằm ở một máy khác, mỗi truy vấn tốn vài mili giây đi về, và hai trăm truy vấn thành gần một giây chỉ để dựng một trang. Đây là lý do N+1 hầu như luôn được phát hiện muộn.

Cách sửa là để Prisma lấy sẵn dữ liệu quan hệ trong cùng một lần:

```ts
// ĐÚNG — một truy vấn duy nhất
const items = await prisma.item.findMany({
  where: { status: "ACTIVE" },
  take: 200,
  include: { location: { select: { name: true } } },
});

for (const item of items) {
  console.log(item.title, item.location?.name);
}
```

Ba dấu hiệu nhận ra N+1 trong code của mình: có `await` bên trong một vòng lặp; có `.map(async ...)` gọi Prisma; hoặc có một hàm nhận `id` và tự truy vấn, mà hàm ấy được gọi cho từng phần tử của một mảng.

Khi vòng lặp không tránh được — chẳng hạn bạn cần dữ liệu từ nhiều nguồn không quan hệ với nhau — hãy gom id lại rồi lấy một lần bằng `in`:

```ts
const locationIds = [...new Set(items.map((i) => i.locationId).filter(Boolean))];
const locations = await prisma.location.findMany({
  where: { id: { in: locationIds as string[] } },
});
const byId = new Map(locations.map((l) => [l.id, l]));
```

> **DỪNG LẠI VÀ THỬ.** Bật log truy vấn bằng cấu hình `log: ["query"]` trong `src/server/db.ts` như đoạn code ở mục 10.12, rồi mở trang feed và đếm số dòng SQL in ra terminal. Sửa một chỗ dùng `include` thành vòng lặp `findUnique`, tải lại trang, đếm lại. Nhìn thấy con số nhảy từ một lên hàng trăm là cách nhớ N+1 lâu nhất.

---

## 10.14 Prisma Studio: nhìn thẳng vào dữ liệu

```bash
# chạy trong thư mục lostlink-school/
npx prisma studio
```

Lệnh mở một giao diện web ở `http://localhost:5555`, liệt kê mọi model trong schema, cho xem từng row, sửa giá trị, thêm và xoá row, lọc và sắp xếp, và đi theo relation bằng cách bấm vào.

Ba việc Studio làm tốt hơn mọi cách khác. **Kiểm tra sau khi seed** — chạy `prisma db seed` xong, mở Studio và nhìn xem dữ liệu có đúng hình dạng mong đợi không. **Dò một bug về dữ liệu** — khi giao diện hiện sai, câu hỏi đầu tiên luôn là "dữ liệu trong database sai, hay code hiển thị sai", và Studio trả lời câu đó trong mười giây. **Sửa tay một row lúc phát triển** — đổi `role` của tài khoản test thành `ADMIN` để thử khu quản trị, nhanh hơn viết một câu SQL.

Một cảnh báo đi kèm: Studio kết nối tới database mà `DATABASE_URL` đang trỏ tới, và mọi thay đổi ở đây là thay đổi thật, không có bước xác nhận và không có nút hoàn tác. Trước khi bấm sửa hay xoá, hãy nhìn lại xem `DATABASE_URL` trong `.env` đang trỏ tới đâu.

> **GÕ GÌ, GÕ Ở ĐÂU.** Chuỗi lệnh cho một vòng làm việc thường ngày với database, tất cả chạy trong thư mục `lostlink-school/`: `docker compose up -d` khởi động PostgreSQL 17 trong container; `npx prisma migrate dev --name ten_thay_doi` sau khi sửa `schema.prisma`; `npx prisma db seed` nạp dữ liệu mẫu; `npx prisma studio` mở giao diện xem dữ liệu. Nếu lệnh đầu báo lỗi không kết nối được Docker daemon, nghĩa là Docker Desktop chưa khởi động — mở nó lên và đợi biểu tượng chuyển sang trạng thái đang chạy.

---

## 10.15 Tự kiểm tra

1. Mô tả lại tình huống lost update ở mục 10.1 bằng lời của bạn. Vì sao không có thông báo lỗi nào?
2. Vì sao chép tên vị trí vào từng row của `items` là sai? Nêu ba hậu quả cụ thể.
3. Relation n-n cần thêm cái gì so với relation 1-n, và vì sao không đặt foreign key thẳng được?
4. Vì sao luôn dùng `timestamptz` thay vì `timestamp`? Chuyện gì xảy ra nếu chọn sai?
5. `WHERE` và `HAVING` khác nhau ở điểm nào? Cho một ví dụ chỉ viết được bằng `HAVING`.
6. `JOIN` và `LEFT JOIN` cho kết quả khác nhau ở đâu? Nêu một báo cáo sẽ thiếu số liệu nếu dùng nhầm.
7. Index giúp gì cho đọc và tốn gì cho ghi? Vì sao thứ tự column trong index quan trọng?
8. Vì sao `WHERE lower(title) LIKE ...` không dùng được index thường trên `title`? LostLink giải quyết thế nào?
9. Giải thích bốn chữ trong ACID, mỗi chữ bằng một câu, dùng ví dụ bàn giao đồ của LostLink.
10. Nêu một vi phạm 3NF có thể xảy ra trong table `items`, và hậu quả của nó.
11. LostLink cố tình phi chuẩn hoá ở hai chỗ nào? Cái giá phải trả là gì, và trả bằng cách nào?
12. `prisma migrate dev` làm bốn việc gì, theo thứ tự nào?
13. Vì sao không được sửa một migration đã chạy? Ngoại lệ duy nhất là gì?
14. `include` khác `select` ở chỗ nào? Khi nào dùng cái nào?
15. Trong khối `$transaction(async (tx) => ...)`, gọi nhầm `prisma` thay vì `tx` gây hậu quả gì?
16. Nêu ba dấu hiệu nhận ra N+1 trong code, và hai cách sửa.

---

## 10.16 Prompt cho chương này

### Prompt 1 — Viết `schema.prisma` cho hai model

```text
# ROLE
Bạn là database engineer thành thạo PostgreSQL 17 và Prisma 7, cẩn thận về index,
về quy tắc onDelete, và về đặt tên column theo quy ước snake_case.

# CONTEXT
Dự án: LostLink School — web báo mất đồ và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Prisma 7 dùng generator tên "prisma-client" và bắt buộc khai output trỏ tới thư mục
trong dự án; generator "prisma-client-js" của các bản cũ không còn dùng.
Đã có sẵn model User với primary key id kiểu String.
Quy ước dự án: field trong code viết camelCase, column trong database viết snake_case,
tên table viết số nhiều và snake_case.

# GOAL
Viết phần schema cho hai model Location và Item, kèm các enum chúng dùng.
Kết quả cuối cùng là một đoạn schema.prisma chạy được với prisma migrate dev.

# CONSTRAINTS
- generator client dùng provider "prisma-client" và output "../src/generated/prisma"
- datasource provider là postgresql, url đọc từ env("DATABASE_URL")
- Primary key dùng String @id @default(cuid()), không dùng Int autoincrement, không dùng uuid
- Enum ItemKind có đúng 2 giá trị; ItemStatus đúng 7; Category đúng 14; ColorTag đúng 12;
  LocationType đúng 12; StorageState đúng 3
- Item.reporter dùng onDelete: Cascade; Item.location dùng onDelete: SetNull
- Không dùng kiểu Decimal, không dùng kiểu Bytes
- Không tự thêm model nào ngoài hai model được yêu cầu

# RULES
1. Dòng đầu của khối code là comment ghi đường dẫn file prisma/schema.prisma.
2. Mọi field có tên nhiều từ phải có @map sang snake_case; mọi model phải có @@map
   sang tên table số nhiều.
3. Mỗi model có createdAt @default(now()) và updatedAt @updatedAt.
4. Item phải có index tổ hợp cho truy vấn "lọc theo kind và status, sắp theo createdAt
   giảm dần", cộng index riêng cho mỗi foreign key.
5. Item phải có field searchText kiểu String để lưu bản chuẩn hoá đã bỏ dấu, và field này
   phải được index.
6. Field cho phép trống phải khai rõ bằng dấu ?; không dùng @default("") để né null.

# OUTPUT
Trả về đúng một khối code prisma chứa generator, datasource, các enum và hai model,
theo thứ tự đó. Không kèm lời dẫn, không giải thích, không ví dụ truy vấn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] generator dùng "prisma-client" và có output, không phải "prisma-client-js"
- [ ] Đếm lại số giá trị của từng enum, khớp đúng con số ghi ở CONSTRAINTS
- [ ] Mọi field nhiều từ đều có @map, mọi model đều có @@map
- [ ] onDelete của reporter là Cascade, của location là SetNull
- [ ] Có index tổ hợp [kind, status, createdAt] và index cho searchText
- [ ] Đúng hai model, không thừa model nào
```

**Vì sao prompt này viết như vậy.** Ba dòng về generator trong CONTEXT là phần đắt nhất: Prisma 7 đổi tên generator, và mô hình đã học hàng triệu dòng schema dùng `prisma-client-js`, nên không nói ra thì nó gần như chắc chắn viết theo bản cũ và bạn nhận về một schema không chạy. Việc ghi rõ *số lượng* giá trị của từng enum thay vì liệt kê chúng cho một mục đích cụ thể: nếu bạn liệt kê hết, mô hình chỉ chép lại; nếu bạn cho số lượng, nó phải tự nghĩ ra danh sách hợp lý cho ngữ cảnh trường học, và gạch kiểm tương ứng trong EVALUATION bắt nó đếm lại — đây là cách rẻ để nhận một danh sách vừa hợp lý vừa đúng số. CONSTRAINTS về `onDelete` viết ra rõ ràng vì đó là quyết định nghiệp vụ mà mô hình không đoán được: nó thường đặt `Cascade` cho tất cả, và như mục 10.10 đã nói, `Cascade` trên vị trí sẽ xoá mất lịch sử. RULES số 6 chặn một thói quen hay gặp là dùng chuỗi rỗng thay cho `NULL`, làm mất khả năng phân biệt "chưa có thông tin" với "có thông tin và nó rỗng".

### Prompt 2 — Tìm và sửa N+1 trong một service

```text
# ROLE
Bạn là reviewer chuyên soát hiệu năng truy vấn trong code dùng Prisma, tập trung vào
vấn đề N+1 và vào việc lấy thừa dữ liệu.

# CONTEXT
Dự án LostLink School. Prisma 7.10, PostgreSQL 17, TypeScript 5.9 strict.
File cần soát: src/server/services/feed.ts (dán nguyên văn ở cuối prompt).
Schema có: Item thuộc về một Location (locationId nullable) và một User (reporterId),
Item có nhiều ItemImage. Feed hiển thị tối đa 30 item mỗi trang.
Instance prisma được import từ "@/server/db".

# GOAL
Viết lại file này sao cho mỗi hàm chạy đúng một truy vấn tới database, và chỉ lấy
những field mà giao diện thật sự dùng. Kết quả cuối cùng là file mới, kèm một bảng
liệt kê từng chỗ đã sửa và số truy vấn trước và sau.

# CONSTRAINTS
- Giữ nguyên tên hàm, thứ tự tham số, và hình dạng dữ liệu trả về mà nơi gọi đang dùng
- Không đổi schema Prisma
- Không dùng $queryRaw hay SQL viết tay
- Không thêm cache; bài này chỉ nói về số lượng truy vấn
- Không dùng any

# RULES
1. Mọi await nằm trong vòng lặp phải bị loại bỏ.
2. Dữ liệu quan hệ lấy bằng include hoặc select lồng, không lấy bằng truy vấn riêng.
3. Danh sách dài dùng select liệt kê đúng field cần, không dùng include trần.
4. Khi buộc phải lấy dữ liệu từ nhiều id, gom id lại và dùng where: { id: { in: [...] } },
   không lặp findUnique.
5. Nếu một hàm cần nhiều truy vấn thật sự độc lập, gói chúng trong Promise.all và ghi rõ
   lý do bằng một comment.
6. Bảng cuối có bốn cột: tên hàm, số truy vấn trước, số truy vấn sau, cách sửa.

# OUTPUT
Trả về theo thứ tự: (1) một khối code TypeScript chứa toàn bộ file mới, có comment đường
dẫn ở dòng đầu; (2) bảng Markdown bốn cột như RULES số 6. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không còn await nào nằm trong for, while, hay .map async
- [ ] Mọi hàm trả về đúng hình dạng dữ liệu như bản gốc
- [ ] Danh sách feed dùng select chứ không include trần
- [ ] Số truy vấn ghi trong bảng đếm được từ chính code mới, không phải ước lượng
- [ ] Không có any và không có $queryRaw

<dán nguyên văn file feed.ts tại đây>
```

**Vì sao prompt này viết như vậy.** Yêu cầu bảng "số truy vấn trước và sau" ép mô hình phải *đếm*, và đếm là việc buộc nó đọc lại code mình vừa viết — nếu chỉ hỏi "hãy sửa N+1", bạn thường nhận về một bản viết lại trông gọn hơn nhưng vẫn còn một vòng lặp `await` ở cuối file. CONSTRAINTS "giữ nguyên hình dạng dữ liệu trả về" là bức tường quan trọng nhất: cách sửa N+1 nhanh nhất là đổi luôn cấu trúc kết quả cho tiện, và bạn sẽ phải đi sửa mọi component đang dùng nó. Cấm `$queryRaw` vì đó là lối thoát mà mô hình hay chọn khi truy vấn hơi khó — SQL viết tay mất hết type safety và mất luôn giá trị của Prisma. RULES số 5 buộc mô hình phân biệt hai trường hợp khác nhau: nhiều truy vấn vì viết sai là lỗi, nhiều truy vấn vì dữ liệu thật sự không liên quan là hợp lý, và bắt nó viết lý do ra ngăn việc gộp bừa hai truy vấn không gộp được.

### Prompt 3 — Viết một thao tác nhiều bước bằng `$transaction`

```text
# ROLE
Bạn là backend engineer viết logic nghiệp vụ trên Prisma 7, cẩn thận về tính nguyên tử
của thao tác nhiều bước và về race condition khi nhiều người cùng thao tác.

# CONTEXT
Dự án LostLink School. Prisma 7.10, PostgreSQL 17, TypeScript 5.9 strict.
Instance prisma import từ "@/server/db".
Các model liên quan và field cần dùng:
  - Item: id, status (ItemStatus), reporterId
  - Claim: id, itemId, requesterId, status (ClaimStatus), reviewerId, reviewedAt
  - User: id, returnedCount (Int, mặc định 0)
  - GoodDeed: id, userId, itemId, points (Int), createdAt
  - AuditLog: id, actorId, action (String), entity (String), entityId, payload (Json), createdAt
  - Notification: id, userId, type (NotificationType), payload (Json), readAt, createdAt
Enum ClaimStatus: PENDING | VERIFYING | APPROVED | REJECTED | HANDED_OVER | CANCELLED
Enum ItemStatus: DRAFT | ACTIVE | MATCHED | CLAIMED | RETURNED | ARCHIVED | REJECTED
Hai giám thị có thể cùng mở một claim và cùng bấm bàn giao gần như đồng thời.

# GOAL
Viết hàm handOverItem(claimId: string, supervisorId: string) trong file
src/server/services/claim.ts. Hàm chuyển một claim từ APPROVED sang HANDED_OVER, đổi item
sang RETURNED, cộng điểm việc tốt cho người đã đăng tin nhặt được, ghi audit log, và tạo
thông báo cho người nhận lại đồ. Kết quả cuối cùng là một hàm hoặc thành công trọn vẹn,
hoặc không để lại thay đổi nào.

# CONSTRAINTS
- Toàn bộ năm thao tác nằm trong một prisma.$transaction dạng hàm
- Bên trong transaction chỉ dùng tham số tx, tuyệt đối không dùng biến prisma
- Cộng điểm bằng { increment: 1 } chứ không đọc rồi ghi lại
- Không dùng try/catch nuốt lỗi bên trong transaction
- Không dùng any, không dùng $queryRaw
- Thông báo lỗi ném ra là mã lỗi dạng chuỗi viết hoa, không phải câu tiếng Việt

# RULES
1. Dòng đầu file là comment ghi đường dẫn src/server/services/claim.ts.
2. Đọc claim bằng tx ngay trong transaction và kiểm tra status phải là APPROVED;
   không tin vào trạng thái mà nơi gọi truyền xuống.
3. Nếu status không hợp lệ, ném Error với mã CLAIM_NOT_APPROVED.
4. Kiểm tra item liên quan phải đang ở trạng thái CLAIMED hoặc MATCHED; nếu không,
   ném Error với mã ITEM_STATE_INVALID.
5. AuditLog ghi action là "CLAIM_HANDED_OVER", entity là "Claim", entityId là claim.id,
   payload chứa itemId và supervisorId.
6. Hàm trả về object { itemId, requesterId } để nơi gọi dùng cho revalidatePath.
7. Khai type trả về tường minh, không để TypeScript tự suy ra.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không ví dụ
cách gọi, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mọi truy vấn bên trong transaction đều dùng tx, không có chỗ nào dùng prisma
- [ ] Trạng thái claim và item đều được đọc lại và kiểm tra bên trong transaction
- [ ] returnedCount được cộng bằng increment, không đọc rồi ghi
- [ ] Đủ năm thao tác: update claim, update item, update user, create GoodDeed và AuditLog,
      create Notification
- [ ] Không có any, không có try/catch bao trọn transaction
```

**Vì sao prompt này viết như vậy.** Câu "hai giám thị có thể cùng mở một claim và cùng bấm bàn giao gần như đồng thời" ở cuối CONTEXT là dữ kiện thay đổi hẳn lời giải: không có nó, mô hình sẽ đọc claim ở ngoài transaction rồi truyền trạng thái vào trong, và hai lần bấm sẽ cùng đi qua. RULES số 2 nói rõ "không tin vào trạng thái mà nơi gọi truyền xuống", vì mọi kiểm tra ở giao diện đều là gợi ý chứ không phải bảo vệ — cùng một nguyên tắc với việc kiểm quyền trong Server Action ở Chương 9. Ràng buộc "chỉ dùng `tx`" được nhắc ở cả CONSTRAINTS lẫn EVALUATION, không phải vì thừa mà vì đây là lỗi im lặng: code chạy đúng trong mọi lần thử tay, và chỉ sai khi có một thao tác thất bại giữa chừng — đúng lúc bạn cần transaction nhất. Yêu cầu mã lỗi viết hoa thay vì câu tiếng Việt tách hai việc ra đúng chỗ: service ném mã máy đọc được, còn lớp gọi nó mới quyết định hiển thị câu gì cho người dùng và bằng ngôn ngữ nào.

---

## 10.17 Nếu bị kẹt

**`Can't reach database server at localhost:5432`.** PostgreSQL chưa chạy. Kiểm tra Docker Desktop đã khởi động chưa, rồi chạy `docker compose up -d` và `docker compose ps` để xác nhận container ở trạng thái đang chạy.

**`Environment variable not found: DATABASE_URL`.** Ở Prisma 7, `prisma.config.ts` không tự nạp `.env`. Thêm `import "dotenv/config";` vào dòng đầu file đó. Nếu vẫn lỗi, kiểm tra file có đúng tên `.env` chứ không phải `.env.txt` — Windows mặc định giấu phần mở rộng.

**`The migration ... was modified after it was applied`.** Bạn đã sửa một migration đã chạy. Nếu migration đó chưa chia sẻ với ai, khôi phục nội dung cũ hoặc reset database local. Nếu đã push lên Git, đừng sửa nữa — tạo một migration mới để bù phần còn thiếu.

**`Unique constraint failed on the fields: (slug)`.** Bạn đang ghi một giá trị đã tồn tại ở column có `@unique`. Đây là database làm đúng việc của nó. Xử lý bằng `upsert`, hoặc kiểm tra trước khi tạo, hoặc bắt lỗi và trả về thông báo cho người dùng.

**`Foreign key constraint failed on the field: locationId`.** Bạn ghi một `locationId` không tồn tại trong table `locations`. Kiểm tra id có đúng không, và kiểm tra dữ liệu seed đã chạy chưa.

**Sửa `schema.prisma` xong mà code TypeScript vẫn báo lỗi field không tồn tại.** Prisma Client chưa được sinh lại. Chạy `npx prisma generate`, rồi khởi động lại TypeScript server trong VS Code bằng bảng lệnh, mục `TypeScript: Restart TS Server`.

**Truy vấn chậm dần khi dữ liệu nhiều lên.** Bật `log: ["query"]`, tìm câu SQL chậm, chạy nó với `EXPLAIN ANALYZE` trong Prisma Studio hoặc `psql`. Thấy `Seq Scan` trên table lớn thì thêm index cho đúng column trong `WHERE` và `ORDER BY`.

**Trang feed mất vài giây để tải ở production nhưng nhanh ở local.** Gần như chắc chắn là N+1. Đếm số dòng SQL trong log khi mở trang. Đọc lại mục 10.13.

**Prisma Studio mở ra nhưng không thấy model nào.** Studio đọc `schema.prisma` qua đường dẫn khai trong `prisma.config.ts`. Kiểm tra đường dẫn đó đúng chưa, và chạy lại lệnh từ thư mục gốc dự án chứ không phải từ thư mục con.

**Đọc thêm ở đâu.** Tài liệu Prisma tại `prisma.io/docs` và tài liệu PostgreSQL tại `postgresql.org/docs` là hai nguồn chuẩn. Khi tìm trên mạng, thêm chữ `prisma 7` vào truy vấn — phần lớn bài viết hiện có nói về Prisma 5 và 6, nơi generator mang tên khác, chưa có `prisma.config.ts`, và `.env` được nạp tự động. Ba khác biệt ấy đủ để một hướng dẫn cũ không chạy được một dòng nào.

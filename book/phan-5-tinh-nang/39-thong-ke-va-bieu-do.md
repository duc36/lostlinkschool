# Chương 39 — Thống kê và biểu đồ: con số thay cho cảm tính

> **Sau chương này bạn làm được gì**
> - Dùng `groupBy` của Prisma để đếm theo nhóm mà không kéo dữ liệu về RAM, và biết khi nào nó không đủ
> - Viết `$queryRaw` cho truy vấn thời gian với `date_trunc`, và xử lý đúng kiểu `bigint` mà PostgreSQL trả về
> - Giải thích được vì sao biểu đồ cần bảng màu riêng, tách khỏi màu thương hiệu, và vì sao cặp đỏ–xanh lá là cặp tệ nhất
> - Đọc được các con số ΔE ghi trong file bảng màu và nói chúng đo cái gì
> - Áp dụng sáu quy tắc vẽ mark: mảnh, bo góc 4px, khe 2px, lưới mờ hơn dữ liệu, chữ dùng màu chữ, legend khi có từ hai series
> - Nói được vì sao biểu đồ hai trục y là lỗi biểu đồ phổ biến nhất, và làm gì thay cho nó
> - Dựng một khung `Figure` bắt buộc mọi biểu đồ phải có nút chuyển sang bảng số
> - Điền đủ ngày trống trong biểu đồ đường, và giải thích hình dạng sai xảy ra nếu không điền
> - Xuất CSV có BOM và escape đúng, để Excel trên Windows không làm vỡ tiếng Việt
>
> **Bạn cần có trước:** Chương 15 (Prisma), Chương 18 (Client Component và theme), Chương 26 (bản đồ và điểm nóng).   **Thời gian ước lượng:** 210 phút

Cuối học kỳ, phòng hội đồng. Nhà trường phải viết báo cáo tổng kết công tác học sinh, và có một mục về đồ thất lạc. Trước khi có LostLink, dòng đó được viết như sau: *"Trong học kỳ vừa qua, tình trạng thất lạc đồ dùng cá nhân vẫn còn diễn ra."*

Câu đó đúng. Nó cũng hoàn toàn vô dụng. Không ai đọc xong biết nên làm gì tiếp.

Bây giờ có dữ liệu. Nhưng dữ liệu tự nó cũng chưa giải quyết được gì — một bảng năm nghìn dòng cũng vô dụng ngang câu văn kia, chỉ khác là nó dài hơn. Thứ có ích là những câu như *nhóm hay thất lạc nhất là bình nước*, *hành lang tầng hai toà A là nơi có nhiều tin nhất*, *bảy mươi hai phần trăm số tin kết thúc bằng việc trả lại đồ*, và *thời gian trung bình từ lúc đăng tin tới lúc trả xong là ba mươi mốt giờ*.

Bốn câu đó dẫn thẳng tới bốn hành động: nhắc học sinh giữ bình nước, đặt tủ đồ thất lạc ở hành lang tầng hai, tìm chỗ tắc trong khâu bàn giao, và biết mình đang ở đâu so với mục tiêu bốn mươi tám giờ.

Chương này nói về con đường từ một bảng `items` tới bốn câu đó — và về những cách con đường ấy hỏng mà vẫn trông đẹp.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới hai cách bác bảo vệ báo cáo về sổ đồ thất lạc. Cách một: đưa cả cuốn sổ, bảo "thầy xem đi". Cách hai: nói "tháng này mất nhiều nhất là bình nước, ba mươi hai cái, chỗ hay mất nhất là sân bóng". Cách hai mất công hơn cho bác bảo vệ và tiết kiệm hơn rất nhiều cho người nghe. Biểu đồ là cách hai, làm bằng máy. Và cũng như bác bảo vệ, máy có thể tóm tắt sai — nói đúng con số mà cho ra ấn tượng lệch. Phần lớn chương này là về chuyện đó.

---

## 39.1 Đếm ở đâu: database hay JavaScript

Câu hỏi đầu tiên khi làm thống kê là câu hỏi về chỗ. Bạn có năm nghìn dòng trong bảng `items` và cần biết mỗi loại đồ có bao nhiêu tin. Hai đường đi.

**Đường một: lấy hết về rồi đếm bằng JavaScript.** Gọi `db.item.findMany()`, nhận về một mảng năm nghìn phần tử, chạy một vòng lặp cộng dồn vào một `Map`. Cách này ai cũng viết được ngay và không cần biết gì thêm.

Nó có hai vấn đề, và vấn đề thứ hai nặng hơn vấn đề thứ nhất. Thứ nhất là chuyển năm nghìn record qua mạng chỉ để cộng ra mười bốn con số. Thứ hai là dữ liệu đó phải nằm trong RAM cùng lúc — và số dòng thì tăng theo thời gian, còn code thì không tự biết điều đó. Cách này chạy tốt trong năm đầu và chết vào năm thứ ba, im lặng, không có cảnh báo nào.

**Đường hai: để database đếm.** Database sinh ra để làm việc này. Nó có index, nó không phải chuyển gì qua mạng để đếm, và nó trả về đúng mười bốn dòng.

Prisma cho đường hai qua `groupBy`:

```ts
// src/server/services/items.ts
/** Số tin theo loại đồ, dùng cho biểu đồ cột ở trang thống kê. */
export async function getCategoryStats() {
  const rows = await db.item.groupBy({
    by: ['category', 'kind'],
    _count: { _all: true },
  })
  return rows.map((r) => ({ category: r.category, kind: r.kind, count: r._count._all }))
}
```

`by: ['category', 'kind']` gom theo hai cột cùng lúc. Kết quả là mỗi tổ hợp một dòng: bình nước–mất, bình nước–nhặt được, máy tính–mất, và cứ thế. Với mười bốn loại đồ và hai loại tin, tối đa hai mươi tám dòng thay cho năm nghìn.

`_count: { _all: true }` yêu cầu đếm mọi dòng trong mỗi nhóm. Chữ `_all` phân biệt với việc đếm dòng có một cột cụ thể khác `NULL` — ở đây ta muốn đếm tất.

Phần `map` cuối làm phẳng `r._count._all` thành `count`. Không bắt buộc, nhưng nó giữ cho hình dạng dữ liệu mà tầng giao diện nhận được không phụ thuộc vào cách Prisma đặt tên bên trong. Nếu sau này đổi ORM, chỉ file này phải sửa.

Một biến thể phức tạp hơn nằm ở `getHotspots`:

```ts
// src/server/services/items.ts
/** Điểm nóng: nơi mất đồ nhiều nhất. Đây là dữ liệu cho bản đồ nhiệt. */
export async function getHotspots(limit = 12) {
  const rows = await db.item.groupBy({
    by: ['locationId'],
    where: { locationId: { not: null } },
    _count: { _all: true },
    orderBy: { _count: { locationId: 'desc' } },
    take: limit,
  })

  const ids = rows.map((r) => r.locationId!).filter(Boolean)
  if (ids.length === 0) return []

  const locations = await db.location.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      code: true,
      name: true,
      type: true,
      building: true,
      floor: true,
      mapX: true,
      mapY: true,
    },
  })
  const byId = new Map(locations.map((l) => [l.id, l]))

  return rows
    .map((r) => {
      const location = byId.get(r.locationId!)
      return location ? { ...location, count: r._count._all } : null
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
}
```

**Dòng 3–9** gom theo `locationId`, bỏ tin không có vị trí, sắp giảm dần theo số đếm, lấy mười hai dòng đầu.

**Dòng 11–26** là chỗ lộ ra giới hạn của `groupBy`: nó **không kèm được dữ liệu quan hệ**. Kết quả chỉ có `locationId` và số đếm, không có tên phòng. Nên phải chạy truy vấn thứ hai lấy thông tin vị trí, rồi ghép lại.

Cách ghép ở dòng 26 đáng học. Dựng một `Map` từ id sang location rồi tra, thay vì với mỗi dòng lại `locations.find(...)`. Với mười hai dòng thì không đo được khác biệt; thói quen này quan trọng vì nó là khác biệt giữa một vòng lặp tuyến tính và một vòng lặp bậc hai, và bậc hai thì chết ở quy mô mà bạn không nhìn thấy trước.

**Dòng 32** là một mẹo TypeScript đáng nhớ: `(x): x is NonNullable<typeof x> => x !== null` là một **type guard** — một hàm nói với TypeScript rằng sau bộ lọc này, kiểu đã hẹp lại. Không có nó, TypeScript vẫn nghĩ mảng có thể chứa `null` và mọi lần dùng sau đó đều phải kiểm lại.

Điều quan trọng cần thấy: hai truy vấn ở đây vẫn tốt hơn nhiều so với một truy vấn kéo hết dữ liệu về. Số truy vấn không phải thứ cần tối thiểu hoá bằng mọi giá; **lượng dữ liệu chuyển qua mạng mới là thứ quyết định**.

---

## 39.2 `$queryRaw`: khi Prisma không đủ

Có hai loại câu hỏi mà `groupBy` không trả lời được, và cả hai đều xuất hiện ở trang thống kê.

**Loại thứ nhất: gom theo một giá trị được tính ra.** Câu hỏi "mỗi ngày có bao nhiêu tin" cần gom theo *ngày* của cột `createdAt`. Nhưng `createdAt` là một mốc thời gian chính xác tới mili giây — hai tin lúc 8:15:03 và 8:47:21 cùng ngày nhưng khác giá trị, nên `groupBy` theo cột đó cho ra mỗi tin một nhóm.

Cần một hàm biến mốc thời gian thành ngày trước khi gom, và PostgreSQL có sẵn:

```ts
// src/server/services/items.ts
/** Số tin theo ngày trong N ngày gần nhất, cho biểu đồ đường. */
export async function getDailyTrend(days = 30) {
  const rows = await db.$queryRaw<Array<{ day: Date; kind: ItemKind; count: bigint }>>`
    SELECT date_trunc('day', "createdAt") AS day, kind, COUNT(*) AS count
    FROM items
    WHERE "createdAt" >= NOW() - (${days}::int * INTERVAL '1 day')
    GROUP BY 1, 2
    ORDER BY 1 ASC
  `
  return rows.map((r) => ({
    day: r.day.toISOString().slice(0, 10),
    kind: r.kind,
    count: Number(r.count),
  }))
}
```

`date_trunc('day', "createdAt")` cắt mọi phần nhỏ hơn ngày, biến `2026-08-14 08:47:21` thành `2026-08-14 00:00:00`. Bây giờ mọi tin trong cùng một ngày có cùng giá trị và gom được.

`GROUP BY 1, 2` gom theo cột thứ nhất và thứ hai trong danh sách `SELECT`. Viết `GROUP BY date_trunc('day', "createdAt"), kind` cũng đúng và dài hơn; dạng số thứ tự là quy ước SQL phổ biến.

Ba chi tiết nữa đáng dừng lại.

**Tham số được truyền bằng template literal có tag.** Chuỗi `${days}` trong một `$queryRaw` **không** bị nối thẳng vào SQL. Prisma biến nó thành một tham số riêng gửi cho database, nên không có đường nào để một giá trị lạ trở thành câu lệnh. Đây là điểm khác biệt sống còn giữa `$queryRaw` và `$queryRawUnsafe` — hàm thứ hai nhận một chuỗi thường và mở thẳng cửa cho **SQL injection**, tức tấn công chèn câu lệnh. Quy tắc: dùng `$queryRaw` với template literal, không bao giờ tự nối chuỗi.

**Tên cột có dấu ngoặc kép.** `"createdAt"` phải có ngoặc kép vì PostgreSQL mặc định chuyển tên không có ngoặc thành chữ thường, và cột do Prisma tạo có chữ hoa ở giữa. Còn `items` và `kind` toàn chữ thường nên không cần. Quên ngoặc kép cho ra lỗi `column "createdat" does not exist` — một lỗi mà lần đầu gặp sẽ mất mười phút vì mắt đọc thấy tên đúng.

**`count: bigint`.** `COUNT(*)` trong PostgreSQL trả về kiểu `bigint`, số nguyên 64 bit, và JavaScript ánh xạ nó thành kiểu `BigInt` chứ không phải `number`. Hai kiểu này không trộn được: `1n + 1` ném lỗi, và `JSON.stringify` trên một `BigInt` cũng ném lỗi. Vì kết quả này sẽ được gửi từ Server Component xuống Client Component qua JSON, không đổi sang `Number` thì trang sẽ vỡ với thông báo `Do not know how to serialize a BigInt`. Dòng `count: Number(r.count)` là chỗ chặn đúng lỗi đó.

**Loại thứ hai: phép tính trên hiệu hai cột.**

```ts
// src/server/services/items.ts
      db.$queryRaw<Array<{ avg: number | null }>>`
      SELECT AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600)::float AS avg
      FROM items
      WHERE "resolvedAt" IS NOT NULL
    `,
```

Đọc từ trong ra ngoài. `"resolvedAt" - "createdAt"` cho ra một khoảng thời gian. `EXTRACT(EPOCH FROM ...)` đổi khoảng đó thành số giây. Chia 3600 thành số giờ. `AVG(...)` lấy trung bình. `::float` ép sang kiểu số thực để JavaScript nhận được `number` thay vì một object `Decimal`.

`WHERE "resolvedAt" IS NOT NULL` loại những tin chưa xử lý xong. Nếu không loại, `resolvedAt` là `NULL` và phép trừ cũng ra `NULL` — may là `AVG` bỏ qua `NULL`, nhưng viết rõ điều kiện thì người đọc code không phải nhớ luật đó.

Còn `avgHours[0]?.avg ?? null` ở nơi dùng xử lý trường hợp chưa có tin nào được trả: khi đó `AVG` trả về `NULL`, và trang hiện dấu gạch ngang thay vì số 0. Khác biệt giữa "chưa có dữ liệu" và "bằng không" là khác biệt thật, và trộn hai thứ đó là một cách nói dối bằng số.

> **ĐÁNH ĐỔI.** `$queryRaw` cho bạn toàn bộ sức mạnh của SQL, và lấy đi ba thứ. Một: **không còn type safety** — Prisma tin vào kiểu bạn khai trong `<...>`, và nếu bạn khai sai thì không ai báo cho tới lúc chạy. Hai: **không còn chạy được trên database khác** — `date_trunc` và `EXTRACT(EPOCH ...)` là cú pháp PostgreSQL, đổi sang MySQL phải viết lại. Ba: **không được kiểm khi bạn đổi schema** — đổi tên cột `createdAt` thì Prisma sửa mọi chỗ khác cho bạn, còn chuỗi SQL này im lặng và hỏng lúc chạy. Vì vậy quy tắc là: dùng API của Prisma bất cứ khi nào nó đủ, và `$queryRaw` chỉ ở những chỗ nó không đủ — trong toàn bộ LostLink có đúng hai chỗ như vậy, cả hai đều trong file này.

Vì mất type safety, cách làm việc với `$queryRaw` cũng khác: đừng viết SQL thẳng trong file TypeScript rồi chạy thử qua trình duyệt. Chạy nó ở nơi database nói chuyện với bạn trực tiếp trước.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn thử một câu SQL trước khi đưa vào code? Trong thư mục `lostlink-school/`, gõ `docker compose exec db psql -U lostlink -d lostlink`. Bạn vào thẳng dấu nhắc của PostgreSQL. Dán câu `SELECT date_trunc('day', "createdAt") AS day, kind, COUNT(*) FROM items GROUP BY 1, 2 ORDER BY 1;` và bấm Enter — kết quả hiện ra dạng bảng ngay. Gõ `\d items` để xem cấu trúc bảng và tên cột chính xác, `\q` để thoát. Thử ở đây nhanh hơn sửa code rồi tải lại trang, và bạn thấy được lỗi SQL nguyên văn thay vì bản đã bị Prisma bọc lại.

---

## 39.3 Vì sao biểu đồ cần bảng màu riêng

Đây là mục quan trọng nhất chương, và nó không nói về code.

Giao diện LostLink dùng màu đỏ cho "đồ bị mất" và màu xanh lá cho "đồ nhặt được". Chọn như vậy có lý: đỏ là mất mát, xanh lá là tìm thấy, và ai cũng đọc được ngay.

Với biểu đồ thì cặp màu đó là lựa chọn tệ nhất có thể. Comment đầu file bảng màu nói thẳng vì sao:

```ts
// src/config/chart-palette.ts
/**
 * src/config/chart-palette.ts — bảng màu dành riêng cho biểu đồ.
 *
 * Vì sao biểu đồ có bảng màu riêng, không dùng chung màu thương hiệu:
 *
 * Màu thương hiệu được chọn để nhìn đẹp. Màu biểu đồ phải được chọn để **phân
 * biệt được**, kể cả với người mù màu — khoảng 8% nam giới, tức khoảng một
 * bạn trong mỗi lớp. Cặp đỏ–xanh lá mà giao diện đang dùng cho "mất" và "nhặt
 * được" là cặp tệ nhất có thể với người mù màu đỏ–lục: hai màu đó gần như
 * trùng nhau trong mắt họ.
 */
```

Câu "khoảng một bạn trong mỗi lớp" là cách đúng để nghĩ về con số tám phần trăm. Tám phần trăm nghe nhỏ. Một bạn trong mỗi lớp nghe khác hẳn — và trong một trường bốn mươi lớp thì đó là bốn mươi học sinh, cộng một phần trong số thầy cô.

**Mù màu đỏ–lục** là dạng phổ biến nhất, và tên gọi hơi gây hiểu nhầm: người mắc không phải "không thấy màu", họ thấy màu nhưng dải đỏ tới lục bị nén lại thành một dải vàng–nâu hẹp. Một cột đỏ và một cột xanh lá cạnh nhau, với họ, là hai cột gần như cùng màu. Không có cách nào bù bằng cách chọn sắc đỏ đậm hơn hay sắc lục nhạt hơn — vấn đề nằm ở chỗ hai màu đó khác nhau ở đúng chiều mà mắt họ không phân biệt được.

Điều đáng nói là **giao diện vẫn giữ đỏ và xanh lá**. Không ai bắt bỏ chúng, vì trong giao diện, màu không bao giờ là thông tin duy nhất: thẻ "đồ bị mất" có chữ "Đồ bị mất" viết trên đó, có icon riêng, có vị trí riêng trong bố cục. Người mù màu đọc chữ.

Biểu đồ thì khác. Trong một biểu đồ cột nhóm, thứ duy nhất phân biệt cột "mất" với cột "nhặt được" **là màu**. Không có chữ trên cột. Không có icon. Chỉ có một ô vuông màu trong legend và một cột màu trong hình, và người đọc phải nối hai thứ đó bằng mắt.

Đó là toàn bộ lý do có một file bảng màu riêng: **màu trong giao diện là trang trí có hỗ trợ, màu trong biểu đồ là dữ liệu.**

---

## 39.4 Các con số đo được, không phải chọn bằng mắt

```ts
// src/config/chart-palette.ts
 * Bảng dưới đây đã được kiểm bằng công cụ đo, không phải chọn bằng mắt. Kết
 * quả đo trên nền tối #131826, khoảng cách nhỏ nhất giữa hai màu liền kề:
 *
 *   deuteranopia (mù lục)  ΔE 9.4   — ngưỡng cần đạt là 8
 *   thị lực thường          ΔE 26.5  — ngưỡng cần đạt là 15
 *   tương phản với nền      đều ≥ 3:1
 *
 * Ở chế độ sáng, hai màu aqua và vàng tụt xuống dưới 3:1 so với nền trắng. Khi
 * đó quy tắc bù trừ được áp dụng: mọi biểu đồ dùng chúng đều **hiện số trực
 * tiếp trên mark** và có nút chuyển sang bảng số. Màu không bao giờ là dấu
 * hiệu duy nhất.
 */
```

**ΔE** đọc là "delta E", và nó là khoảng cách giữa hai màu trong một không gian màu được thiết kế sao cho khoảng cách số tương ứng với khoảng cách mà mắt người cảm nhận. Trong không gian RGB thông thường, hai màu cách nhau 30 đơn vị ở kênh xanh và hai màu cách nhau 30 đơn vị ở kênh đỏ trông khác nhau rất khác nhau — mắt nhạy với các dải khác nhau ở mức khác nhau. ΔE sửa chuyện đó: cùng một con số nghĩa là cùng một mức "khác nhau" với mắt.

Ba dòng số nói ba việc.

**`deuteranopia (mù lục) ΔE 9.4 — ngưỡng cần đạt là 8`** nghĩa là: đem bảng màu này chạy qua một bộ mô phỏng mắt người mù lục, rồi đo khoảng cách giữa hai màu gần nhau nhất, được 9,4. Ngưỡng 8 là mức mà dưới nó thì hai màu bắt đầu bị nhầm trong điều kiện xem thực tế. Cận biên, nhưng đạt.

**`thị lực thường ΔE 26.5 — ngưỡng cần đạt là 15`** là cùng phép đo với mắt thường. Dư dả.

**`tương phản với nền đều ≥ 3:1`** là một phép đo khác hẳn: không phải giữa hai màu series với nhau, mà giữa mỗi màu với nền phía sau. Nếu một cột màu vàng nhạt trên nền trắng thì dù nó khác hẳn cột xanh cạnh bên, người ta vẫn không thấy nó ở đâu. Tỷ lệ 3:1 là ngưỡng mà tiêu chuẩn WCAG — bộ tiêu chuẩn tiếp cận web — đặt cho thành phần đồ hoạ mang thông tin.

Đoạn cuối là chỗ tôi thích nhất trong cả file, vì nó thừa nhận một thất bại thay vì giấu đi. Ở chế độ sáng, hai màu tụt xuống dưới 3:1. Có ba cách xử lý.

Cách một: đổi màu cho đạt ngưỡng. Nghe hợp lý, nhưng đổi một màu thì khoảng cách ΔE với các màu khác đổi theo, và bạn có thể phải đổi cả bốn — rồi đo lại từ đầu, rồi phát hiện chế độ tối lại tụt.

Cách hai: giả vờ không thấy. Cách phổ biến nhất trong thực tế.

Cách ba, và là cách được chọn: **thừa nhận, rồi bù bằng một kênh thông tin khác.** Nếu màu không đủ để đọc, hãy làm cho màu không phải thứ duy nhất để đọc. Số hiện thẳng trên đầu cột. Legend có chữ. Nút chuyển sang bảng số luôn có mặt.

Đây là một nguyên tắc dùng được xa hơn chuyện màu sắc: **khi một kênh truyền tin không đủ tin cậy, đừng cố sửa nó tới hoàn hảo — hãy thêm một kênh thứ hai.** Câu cuối của comment viết ra nguyên tắc đó bằng bảy chữ: *Màu không bao giờ là dấu hiệu duy nhất.*

Bảng màu thật gồm bốn màu cho mỗi chế độ:

```ts
// src/config/chart-palette.ts
export const CHART_COLORS = {
  light: {
    series: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'],
    grid: 'rgba(15, 23, 42, 0.08)',
    axis: 'rgba(15, 23, 42, 0.45)',
    surface: '#ffffff',
  },
  dark: {
    series: ['#3987e5', '#d95926', '#199e70', '#c98500'],
    grid: 'rgba(226, 232, 240, 0.08)',
    axis: 'rgba(226, 232, 240, 0.42)',
    surface: '#131826',
  },
} as const
```

Bốn màu chứ không phải mười hai. Con số này là một quyết định: mắt người không theo dõi được quá bốn hoặc năm series trong một hình. Một biểu đồ mười hai đường là một biểu đồ mà không ai đọc, kể cả người vẽ ra nó. Giới hạn bảng màu ở bốn là cách buộc chính mình phải chia hình khi dữ liệu phức tạp lên.

Chú ý hai bộ màu **không phải một bộ bị đảo**. `#2a78d6` ở chế độ sáng và `#3987e5` ở chế độ tối là hai màu xanh khác nhau, mỗi màu được đo riêng với nền của chế độ đó. Nền tối cần màu sáng hơn một chút để đạt tương phản, nền sáng cần màu đậm hơn. Dùng chung một bộ cho cả hai chế độ là cách chắc chắn để một trong hai chế độ đọc kém.

Còn `grid` và `axis` đều là màu có độ trong suốt rất thấp — 8% và 42%. Lưới ở mức 8% gần như chỉ là một gợi ý về vị trí. Quay lại chuyện này ở mục 39.6.

> **DỪNG LẠI VÀ THỬ.** Mở trang `/thong-ke`. Chụp màn hình biểu đồ "Số tin theo loại đồ". Tìm trên mạng một công cụ mô phỏng mù màu — gõ "color blindness simulator" và chọn cái nào cho tải ảnh lên. Chọn chế độ deuteranopia và xem ảnh. Hai màu series vẫn phân biệt được. Bây giờ làm lại với một ảnh chụp bất kỳ biểu đồ nào dùng cặp đỏ–xanh lá, chẳng hạn một biểu đồ chứng khoán. So sánh hai kết quả. Mười phút này sẽ làm mục 39.3 thành thứ bạn không quên.

---

## 39.5 Màu theo thực thể, không theo thứ hạng

```ts
// src/config/chart-palette.ts
/**
 * Gán màu theo **thực thể**, không theo thứ hạng.
 *
 * Quy tắc: "Đồ bị mất" luôn là slot 1, "Đồ nhặt được" luôn là slot 2, dù bộ
 * lọc có làm một trong hai biến mất. Nếu gán theo thứ hạng thì bỏ một series
 * đi sẽ khiến series còn lại đổi màu — và người đọc tưởng dữ liệu đã đổi.
 */
export const SERIES_SLOT = {
  LOST: 0,
  FOUND: 1,
  RETURNED: 2,
  OTHER: 3,
} as const
```

Cách viết tự nhiên nhất khi vẽ biểu đồ là lấy màu theo chỉ số của vòng lặp: series đầu tiên màu đầu tiên, series thứ hai màu thứ hai. Cách đó chạy đúng cho tới lúc số series thay đổi.

Hình dung một trang có bộ lọc. Ban đầu hai series: "đồ bị mất" màu xanh, "đồ nhặt được" màu cam. Người dùng bấm tắt "đồ bị mất". Bây giờ chỉ còn một series, và nó là series đầu tiên, nên nó nhận màu đầu tiên — màu xanh. Cột vừa đổi từ cam sang xanh mà dữ liệu không đổi gì.

Người đọc thấy gì? Họ thấy màu đổi và kết luận rằng thứ họ đang nhìn đã đổi. Đây là một dạng nói dối bằng hình mà không ai cố ý.

`SERIES_SLOT` chặn chuyện đó bằng cách gán màu cho **cái tên** chứ không cho **vị trí**. `LOST` luôn là chỉ số 0 trong mảng màu, dù nó có được vẽ hay không, dù nó đứng đâu trong danh sách. Ở nơi dùng:

```tsx
// src/components/charts/stats-charts.tsx
          <Bar
            dataKey="lost"
            name="Đồ bị mất"
            fill={colors.series[SERIES_SLOT.LOST]}
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
          >
```

`colors.series[SERIES_SLOT.LOST]` đọc lên thành một câu: màu của series "đồ bị mất". So với `colors.series[0]`, nó nói ra ý định và không thể trôi khi ai đó đổi thứ tự các thẻ `<Bar>`.

Nguyên tắc rộng hơn: **màu là một phần của định danh, không phải một phần của thứ tự.** Trên toàn bộ ứng dụng, "đồ bị mất" phải cùng một màu ở biểu đồ cột, ở biểu đồ đường, ở ô số, ở bản đồ nhiệt. Người dùng học màu đó một lần và dùng lại ở mọi trang.

> **TỪ HỆ THỐNG THẬT.** Nguyên tắc đó được áp dụng cả ở chỗ không phải biểu đồ. Trong `src/app/(app)/thong-ke/page.tsx`, dòng 88–116, bốn ô số ở đầu trang có trường `slot`: ô "Đang tìm" là `slot: 0`, ô "Đã trả về chủ" là `slot: 2`. Hai con số này không nằm trong biểu đồ nào, nhưng chúng mang cùng chấm màu với series tương ứng bên dưới. Hai ô còn lại — "Tổng số tin" và "Thời gian xử lý trung bình" — không có `slot`, và `StatTiles` bỏ luôn chấm màu cho chúng. Đó là quyết định đúng: chỉ tô màu cho thứ có một series tương ứng để mắt nối được, còn tô màu cho mọi thứ thì màu không còn nghĩa gì.

---

## 39.6 Sáu quy tắc vẽ mark

**Mark** là từ chung cho mọi hình vẽ ra dữ liệu: cột, đường, điểm, vùng. Comment đầu file `stats-charts.tsx` liệt kê sáu quy tắc áp dụng cho cả bốn biểu đồ:

```tsx
// src/components/charts/stats-charts.tsx
/**
 * src/components/charts/stats-charts.tsx — bốn biểu đồ của trang thống kê.
 *
 * Quy ước áp dụng cho cả bốn, và chúng là lý do biểu đồ đọc được chứ không chỉ
 * nhìn được:
 *
 *   · mark mảnh, bo góc 4px ở đầu cột, chân cột dính đúng vào trục
 *   · khe 2px giữa hai cột cạnh nhau, để mắt tách được hai series
 *   · đường 2px, điểm mốc ≥ 8px khi hover
 *   · lưới và trục mờ hơn dữ liệu — chúng là bối cảnh, không phải nội dung
 *   · chữ luôn dùng màu chữ, không bao giờ dùng màu series
 *   · mỗi hình có nút chuyển sang bảng số
 *
 * Một quy tắc bị vi phạm nhiều nhất ở nơi khác mà ở đây không: **không có
 * biểu đồ hai trục y**. Hai đại lượng khác thang đo thì vẽ thành hai hình.
 */
```

**Mark mảnh.** `maxBarSize={22}` cho biểu đồ cột dọc, `maxBarSize={18}` cho cột ngang. Không có giới hạn này, Recharts giãn cột cho đầy chiều rộng, và với năm loại đồ thì mỗi cột rộng bằng nửa màn hình. Cột quá dày không thêm thông tin gì — chiều dài mới là thứ mang dữ liệu, chiều rộng chỉ là mực. Cột mảnh cũng làm mắt so sánh chiều cao dễ hơn, vì nó gần với việc so sánh hai đường thẳng.

**Bo góc 4px ở đầu cột, chân dính vào trục.**

```tsx
// src/components/charts/stats-charts.tsx
            radius={[4, 4, 0, 0]}
```

Bốn số là bán kính bốn góc theo chiều kim đồng hồ từ trên trái. Hai số đầu bo đầu cột, hai số cuối để vuông. Vì sao không bo cả bốn? Vì chân cột phải chạm đúng vạch số 0. Bo góc dưới làm cột nhìn như đang lơ lửng, và nó **đọc sai giá trị**: mắt lấy điểm thấp nhất của hình làm mốc, và điểm đó bây giờ cao hơn số 0 vài pixel. Với một cột giá trị nhỏ, sai số đó là đáng kể theo tỷ lệ.

Ở biểu đồ cột ngang, mảng đổi thành `[0, 4, 4, 0]` — bo bên phải, để bên trái vuông vì đó mới là chân cột.

**Khe 2px giữa hai cột.**

```tsx
// src/components/charts/stats-charts.tsx
        <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 4, left: -18 }} barGap={2}>
```

`barGap={2}` là khoảng cách giữa hai cột của hai series trong cùng một nhóm. Hai pixel nghe như không có gì, và đó chính là mục đích: đủ để mắt thấy hai hình riêng biệt, không đủ để chúng trông như thuộc hai nhóm khác nhau. Đặt 0 thì hai cột dính thành một khối và người đọc phải dựa hoàn toàn vào màu — quay lại đúng vấn đề ở mục 39.3. Đặt 8 thì nhóm bị xé ra và mắt bắt đầu nhóm nhầm cột của nhóm này với cột của nhóm bên cạnh.

Chú ý `barGap` khác `barCategoryGap` — cái sau là khoảng cách giữa các nhóm, và biểu đồ điểm nóng dùng nó với giá trị 6.

**Đường 2px, điểm mốc lớn khi hover.**

```tsx
// src/components/charts/stats-charts.tsx
            strokeWidth={2}
            fill="url(#fillLost)"
            activeDot={{ r: 4.5, strokeWidth: 2, stroke: colors.surface }}
```

Đường 1px biến mất trên màn hình có mật độ điểm ảnh cao; đường 3px làm hai đường gần nhau dính vào nhau. `activeDot` có `r: 4.5` cộng viền 2px cho ra một điểm đường kính 13px — đủ to để thấy rõ đang hover vào đâu. Viền của điểm dùng `colors.surface`, tức màu nền, nên điểm luôn có một vành sáng tách nó khỏi đường phía sau.

**Lưới và trục mờ hơn dữ liệu.** Đây là quy tắc dễ hiểu nhất và bị vi phạm nhiều nhất. Lưới ở 8% opacity, trục ở 42%, còn màu series ở 100%. Mực đậm nhất phải nằm trên thứ mang thông tin.

```tsx
// src/components/charts/stats-charts.tsx
          <CartesianGrid vertical={false} stroke={colors.grid} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: colors.axis }}
```

Ba thứ bị tắt hẳn ở đây. `vertical={false}` bỏ lưới dọc, vì với biểu đồ cột thì lưới dọc không giúp đọc giá trị nào — mắt đọc chiều cao, và chiều cao cần lưới ngang. `tickLine={false}` bỏ những vạch nhỏ chìa ra từ trục. `axisLine={false}` bỏ luôn cả đường trục. Nhãn chữ đã đủ nói vị trí; một đường kẻ đen thêm vào chỉ là mực.

**Chữ dùng màu chữ.** Nhìn lại `tick={{ fill: colors.axis }}` và:

```tsx
// src/components/charts/stats-charts.tsx
            <LabelList dataKey="lost" position="top" fontSize={10} fill={colors.axis} />
```

Con số trên đầu cột "đồ bị mất" **không** mang màu của series "đồ bị mất". Nó mang `colors.axis` — màu chữ mờ.

Lý do là về độ đọc được: màu series được chọn để phân biệt với nhau trên nền, không được chọn để đọc chữ. Một con số 10px màu vàng cam trên nền tối rất khó đọc dù cái cột màu vàng cam đó nhìn rất rõ. Chữ thì phải đọc, và thứ quyết định đọc được là tương phản với nền, không phải khác biệt với màu khác.

Cùng nguyên tắc trong tooltip:

```tsx
// src/components/charts/figure.tsx
/**
 * Tooltip dùng chung cho mọi biểu đồ Recharts.
 * Chữ trong tooltip dùng màu chữ bình thường; chỉ chấm nhỏ mang màu series.
 */
```

Một chấm vuông 8px mang màu series để nối với hình, còn tên và số dùng màu chữ. Chấm làm nhiệm vụ nhận diện, chữ làm nhiệm vụ đọc.

---

## 39.7 Không bao giờ dùng biểu đồ hai trục y

Câu cuối comment đầu file gọi tên lỗi biểu đồ phổ biến nhất:

```tsx
// src/components/charts/stats-charts.tsx
 * Một quy tắc bị vi phạm nhiều nhất ở nơi khác mà ở đây không: **không có
 * biểu đồ hai trục y**. Hai đại lượng khác thang đo thì vẽ thành hai hình.
```

**Biểu đồ hai trục y** là biểu đồ có một trục số bên trái và một trục số khác bên phải, mỗi trục cho một đại lượng khác nhau. Chẳng hạn: cột là số tin mỗi ngày, đọc theo trục trái từ 0 tới 40; đường là tỷ lệ trả lại, đọc theo trục phải từ 0% tới 100%.

Nó rất hấp dẫn. Một hình thay cho hai, và trông như đang cho thấy một mối liên hệ.

Nó cũng là một cách nói dối, và lý do rất cụ thể: **vị trí giao nhau của hai đường là do bạn chọn thang, không phải do dữ liệu.**

Hãy nghĩ kỹ. Trục trái chạy từ 0 tới 40. Trục phải chạy từ 0% tới 100%. Hai con số đó là lựa chọn của người vẽ. Đổi trục phải thành 0% tới 80% thì đường tỷ lệ nhô cao hơn hẳn và cắt qua đỉnh các cột ở chỗ khác. Đổi thành 0% tới 200% thì nó tụt xuống đáy. Dữ liệu không đổi một chữ số. Hình thì kể ba câu chuyện khác nhau.

Người đọc không biết điều đó. Họ nhìn thấy hai đường cùng lên và kết luận có tương quan. Họ thấy chúng cắt nhau ở tháng Ba và nghĩ có gì đó xảy ra ở tháng Ba. Cả hai kết luận đều được sinh ra bởi lựa chọn thang đo, không bởi dữ liệu.

Còn một vấn đề thứ hai, nhẹ hơn nhưng vẫn thật: đọc một biểu đồ hai trục đòi hỏi người xem phải nhớ mark nào đọc trục nào. Mỗi lần mắt di chuyển giữa hai mark là một lần phải chuyển hệ quy chiếu. Với một người xem lướt trong ba giây — tức phần lớn người xem — họ sẽ đọc nhầm ít nhất một lần.

Vậy làm gì thay thế? Ba cách, theo thứ tự nên thử.

**Vẽ hai hình xếp cạnh nhau, dùng chung trục x.** Đây là cách LostLink dùng: `TrendChart` và `ReturnRateGauge` nằm cạnh nhau trên cùng một hàng. Mắt vẫn so sánh được theo thời gian, và mỗi hình có thang đo riêng, rõ ràng, không lẫn.

**Chuyển cả hai về cùng đơn vị.** Nếu thật sự cần một hình, hãy đổi cả hai thành phần trăm so với mốc đầu kỳ. Lúc đó chúng cùng thang và chồng lên nhau hợp lệ.

**Vẽ thẳng mối quan hệ.** Nếu câu hỏi là "hai đại lượng này có liên hệ không", thì biểu đồ đúng là biểu đồ phân tán — mỗi ngày một điểm, trục x là đại lượng thứ nhất, trục y là đại lượng thứ hai. Hình đó trả lời đúng câu hỏi, còn hai trục y chỉ gợi ý một câu trả lời.

> **ĐÁNH ĐỔI.** Bỏ hai trục y tốn diện tích: hai hình chiếm gấp đôi chỗ của một hình. Trên màn hình điện thoại, hai hình xếp dọc nghĩa là phải cuộn. Đó là cái giá thật, và nó vẫn đáng trả — vì cái giá bên kia là người đọc rút ra một kết luận sai từ một hình đúng. Chỉ có một trường hợp hai trục y chấp nhận được: khi hai trục đo **cùng một đại lượng ở hai đơn vị** đã có tỷ lệ chuyển đổi cố định, chẳng hạn độ C bên trái và độ F bên phải. Lúc đó thang không phải lựa chọn của bạn, và không có gì để nói dối.

---

## 39.8 `Figure`: cái khung bắt buộc mọi biểu đồ phải tử tế

Một quy tắc chỉ nằm trong tài liệu là một quy tắc sẽ bị quên. Cách làm cho nó không bị quên là biến nó thành một thứ mà code bắt buộc phải có.

```tsx
// src/components/charts/figure.tsx
/**
 * src/components/charts/figure.tsx — khung chung của mọi biểu đồ.
 *
 * Mỗi biểu đồ trong dự án đều được bọc bởi component này, và nó lo bốn thứ mà
 * người vẽ biểu đồ hay quên:
 *
 *   1. **Tiêu đề nói ra kết luận**, không nói ra tên trục. "Đồ hay mất nhất là
 *      máy tính cầm tay" tốt hơn "Số tin theo loại đồ".
 *   2. **Chú giải (legend)** khi có từ hai series trở lên — màu không bao giờ
 *      là dấu hiệu duy nhất.
 *   3. **Nút chuyển sang bảng số.** Bắt buộc: có người không phân biệt được
 *      màu, có người dùng trình đọc màn hình, và có người chỉ muốn con số.
 *   4. **Màu theo theme hiện tại.** Bảng màu tối và sáng là hai bộ khác nhau
 *      đã được kiểm riêng, không phải một bộ bị đảo ngược.
 */
```

**Tiêu đề nói ra kết luận.** So sánh hai câu. *"Số tin theo loại đồ"* mô tả trục — người đọc phải tự nhìn hình và tự rút ra kết luận. *"Nhóm hay thất lạc nhất là bình nước"* đã rút kết luận sẵn, và biểu đồ trở thành bằng chứng cho câu đó.

Trong code, tiêu đề được tính từ chính dữ liệu:

```tsx
// src/components/charts/stats-charts.tsx
  const top = rows[0]

  return (
    <Figure
      title={top ? `Nhóm hay thất lạc nhất là ${top.name.toLowerCase()}` : 'Số tin theo loại đồ'}
```

Vì `rows` đã được sắp giảm dần, `rows[0]` là nhóm cao nhất. Có dữ liệu thì tiêu đề nói ra kết luận; không có dữ liệu thì lùi về tên mô tả. Một dòng, và nó là khác biệt giữa một biểu đồ người ta phải giải mã với một biểu đồ người ta đọc được trong hai giây.

**Nút chuyển sang bảng số là bắt buộc về mặt kiểu.** Đây là chi tiết thiết kế API đáng học nhất trong file:

```tsx
// src/components/charts/figure.tsx
  /** Bảng số tương đương — bắt buộc với mọi biểu đồ có dữ liệu. */
  table: { head: string[]; rows: Array<Array<string | number>> }
```

Trường `table` **không có dấu hỏi**. Trong TypeScript, đó là bắt buộc. Ai vẽ một biểu đồ mới mà quên bảng số thì code không compile được — không phải bị nhắc trong code review, không phải bị bắt lúc chạy, mà là không build được.

Cách này gọi là **làm cho trạng thái sai không biểu diễn được**. Nó mạnh hơn mọi tài liệu, mọi checklist, mọi lời nhắc, vì nó không dựa vào việc ai đó nhớ.

Vì sao bảng số quan trọng tới mức đó? Ba nhóm người cần nó, và không nhóm nào là thiểu số nhỏ. Người không phân biệt được màu — mục 39.3. Người dùng trình đọc màn hình, vì một `<svg>` biểu đồ với họ là một vùng trống. Và người chỉ muốn con số: một thầy giáo cần đúng con số để chép vào báo cáo thì không cần hình, thầy cần chữ số.

Nút chuyển được dựng như một cặp nút chia sẻ trạng thái:

```tsx
// src/components/charts/figure.tsx
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              aria-pressed={view === value}
              aria-label={label}
              title={label}
```

`aria-pressed` nói cho trình đọc màn hình biết nút nào đang được bật — không có nó, người dùng nghe thấy hai nút giống nhau và không biết mình đang ở chế độ nào. `aria-label` cho nút chỉ có icon một cái tên đọc được. `title` cho người dùng chuột thấy chú thích khi rê chuột.

**Legend chỉ hiện khi có từ hai series:**

```tsx
// src/components/charts/figure.tsx
      {legend && legend.length >= 2 && (
```

Điều kiện `>= 2` là cố ý. Một biểu đồ một series không cần legend — chỉ có một thứ trong hình, và tiêu đề đã nói nó là gì. Thêm một chú giải cho một series là thêm mực và thêm một thứ mắt phải xử lý mà không thu được gì. Biểu đồ điểm nóng nói thẳng điều đó trong caption của chính nó:

```tsx
// src/components/charts/stats-charts.tsx
      caption="Chỉ một series nên không cần chú giải — độ dài cột đã nói hết. Số hiện ngay đầu cột để không phải dò sang trục."
```

Còn phần chọn màu theo theme:

```tsx
// src/components/charts/figure.tsx
/**
 * Bảng màu biểu đồ theo theme đang dùng.
 *
 * Trước khi component chạy ở trình duyệt, ta chưa biết người dùng chọn theme
 * nào — giá trị đó nằm trong localStorage. Trả về bảng màu tối làm mặc định:
 * server và client cùng vẽ một thứ ở lần render đầu, nên không có mismatch.
 */
export function useChartColors() {
  const { resolvedTheme } = useTheme()
  const mounted = useMounted()
  const mode: ChartMode = mounted && resolvedTheme === 'light' ? 'light' : 'dark'
  return { ...CHART_COLORS[mode], mode, mounted }
}
```

Vấn đề ở đây là **hydration mismatch** — server dựng HTML một kiểu, client dựng lại một kiểu khác, và React báo lỗi. Server không đọc được `localStorage` nên không biết theme. Nếu client đọc được ngay và vẽ màu sáng trong khi server đã vẽ màu tối, hai bản không khớp.

Cách sửa là `useMounted`: ở lần render đầu tiên, `mounted` là `false` ở cả hai phía, nên cả hai cùng chọn bảng tối. Sau khi component đã gắn vào DOM, `mounted` thành `true`, theme thật được đọc, và React vẽ lại. Một lần nhấp nháy nhỏ đổi lấy việc không có lỗi hydration.

---

## 39.9 Tỷ lệ trả lại: vòng cung, không phải biểu đồ tròn

```tsx
// src/components/charts/stats-charts.tsx
/**
 * Đây không phải biểu đồ tròn. Nó là **một con số** được vẽ thành vòng cung để
 * mắt ước lượng được ngay "đã đi được bao nhiêu phần đường".
 *
 * Biểu đồ tròn nhiều lát bị bỏ có chủ đích: người ta so sánh độ dài tốt hơn so
 * sánh diện tích hình quạt. Ở đây chỉ có một tỷ lệ, nên vòng cung là hợp lý.
 */
```

Lý do bỏ biểu đồ tròn nhiều lát nằm ở cách mắt người hoạt động, và nó đã được đo từ lâu trong các nghiên cứu về nhận thức đồ hoạ. Xếp theo độ chính xác giảm dần, mắt người đọc: vị trí trên một trục chung tốt nhất, rồi tới độ dài, rồi tới góc và diện tích, rồi tới màu sắc và độ đậm nhạt.

Biểu đồ tròn bắt người đọc dùng đúng hai công cụ yếu nhất trong nửa danh sách trên: góc và diện tích. Hãy thử tự kiểm — nhìn một biểu đồ tròn có năm lát và xếp thứ tự chúng từ lớn tới nhỏ mà không đọc số. Với hai lát chênh nhau dưới mười phần trăm, gần như không ai làm đúng.

Cùng dữ liệu đó vẽ thành năm cột ngang thì việc xếp thứ tự trở nên tức thì, vì bây giờ mắt so sánh độ dài trên một trục chung — công cụ mạnh nhất nó có.

Vậy vì sao ở đây vẫn dùng vòng cung? Vì **không có gì để so sánh**. Chỉ có một con số: bảy mươi hai phần trăm. Người đọc không phải xếp thứ tự gì cả, họ chỉ cần cảm giác "đã đi được bao xa trong đoạn đường từ 0 tới 100".

Với việc đó, vòng cung làm tốt: nó có điểm đầu, có điểm cuối, và phần được tô nói ngay đã đi được bao nhiêu. Nó không đòi mắt so sánh hai diện tích với nhau, vì chỉ có một.

Và quan trọng hơn cả: **con số được viết thẳng ra ở giữa**.

```tsx
// src/components/charts/stats-charts.tsx
          <text
            x="100"
            y="86"
            textAnchor="middle"
            className="fill-[var(--fg)] font-mono text-[34px] font-bold"
          >
            {Math.round(rate * 100)}%
          </text>
```

Hình chỉ là hỗ trợ. Ai muốn con số chính xác thì đọc chữ số 34px ở giữa; ai muốn cảm giác về tỷ lệ thì nhìn vòng cung. Không ai phải ước lượng góc.

Cách dựng vòng cung bằng SVG thuần đáng đọc một lượt:

```tsx
// src/components/charts/stats-charts.tsx
  const rate = total > 0 ? returned / total : 0
  const radius = 78
  const circumference = Math.PI * radius // nửa vòng tròn
```

```tsx
// src/components/charts/stats-charts.tsx
          <path
            d={`M 22 100 A ${radius} ${radius} 0 0 1 178 100`}
            fill="none"
            stroke={colors.series[SERIES_SLOT.RETURNED]}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - rate)}
            style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.16,1,0.3,1)' }}
          />
```

Có hai thẻ `<path>` vẽ **cùng một đường cong**: cái thứ nhất màu lưới làm nền, cái thứ hai màu series vẽ đè lên. Thuộc tính `d` giống hệt nhau.

Mẹo nằm ở hai thuộc tính cuối. `strokeDasharray={circumference}` biến nét vẽ thành nét đứt với một đoạn dài đúng bằng chu vi nửa đường tròn — nghĩa là một đoạn liền phủ hết cung, rồi một khoảng trống dài bằng thế. `strokeDashoffset` dịch mẫu nét đứt đó đi. Với `rate = 0.72`, offset bằng 28% chu vi, và kết quả là 72% cung được tô.

Không dùng thư viện nào. Hai thẻ `<path>`, một phép nhân.

Một chi tiết tiếp cận đáng chú ý:

```tsx
// src/components/charts/stats-charts.tsx
          role="img"
          aria-label={`Tỷ lệ trả lại ${Math.round(rate * 100)} phần trăm`}
```

`role="img"` nói với trình đọc màn hình rằng cả khối SVG này là một hình đơn, đừng đi vào bên trong đọc từng thẻ `<path>`. `aria-label` là lời mô tả thay cho hình. Không có hai dòng này, người dùng trình đọc màn hình nghe thấy một mớ không có nghĩa, hoặc không nghe thấy gì.

---

## 39.10 Điền đủ ngày trống

Đây là một lỗi im lặng, và nó đáng một mục riêng vì nó xuất hiện ở mọi biểu đồ theo thời gian mà người ta từng vẽ.

```tsx
// src/components/charts/stats-charts.tsx
  const rows = useMemo(() => {
    // Dựng đủ mọi ngày trong khoảng, kể cả ngày không có tin nào. Bỏ ngày
    // trống đi sẽ làm đường biểu đồ nén lại và trông như có nhiều tin hơn thật.
    const byDay = new Map<string, { lost: number; found: number }>()
    const today = new Date()
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      byDay.set(date.toISOString().slice(0, 10), { lost: 0, found: 0 })
    }
    for (const row of data) {
      const entry = byDay.get(row.day)
      if (!entry) continue
      if (row.kind === 'LOST') entry.lost += row.count
      else entry.found += row.count
    }
    return [...byDay.entries()].map(([day, value]) => ({
      day,
      label: `${day.slice(8, 10)}/${day.slice(5, 7)}`,
      ...value,
    }))
  }, [data, days])
```

Câu `GROUP BY` ở mục 39.2 chỉ trả về những ngày **có tin**. Ngày Chủ nhật không ai đi học, không ai đăng tin, và ngày đó không có dòng nào trong kết quả.

Nếu đưa thẳng kết quả đó vào biểu đồ, chuyện gì xảy ra? Recharts vẽ mỗi phần tử trong mảng thành một điểm, cách đều nhau trên trục x. Nó không biết gì về ngày tháng — với nó, đó chỉ là một dãy nhãn.

Kết quả là **trục thời gian bị bóp méo**. Thứ Bảy và thứ Hai nằm sát nhau như hai ngày liên tiếp, dù giữa chúng có một ngày trống. Một tuần nghỉ Tết biến mất hoàn toàn, và biểu đồ hiện ra như thể hoạt động diễn ra liên tục.

Hậu quả cụ thể thì đúng như comment nói: đường bị nén lại và trông như có nhiều tin hơn thật. Ba mươi ngày trong đó chỉ hai mươi ngày có tin, vẽ thành hai mươi điểm trên cùng một chiều rộng, cho ra một đường dày đặc hơn hẳn thực tế. Và những khoảng nghỉ — thông tin có thật và thường là thông tin thú vị nhất — biến mất.

**Dòng 6–10** dựng sẵn ba mươi ngày, mỗi ngày một entry với giá trị 0. Vòng lặp chạy từ `days - 1` xuống 0 nên ngày cũ nhất được thêm trước và `Map` giữ đúng thứ tự chèn — trong JavaScript, `Map` là cấu trúc duy nhất bảo đảm thứ tự chèn cho khoá dạng chuỗi, và đó là lý do dùng nó thay cho một object thường.

**Dòng 11–16** đổ dữ liệu thật vào những ô đã dựng sẵn. Dòng `if (!entry) continue` bỏ qua dữ liệu nằm ngoài khoảng — phòng trường hợp truy vấn trả về nhiều hơn mong đợi.

**Dòng 17–21** biến `Map` thành mảng và thêm nhãn hiển thị dạng `14/08`.

Chú ý nhãn hiển thị khác khoá. Khoá là `2026-08-14` — dạng ISO, sắp xếp được bằng chuỗi và không nhập nhằng. Nhãn là `14/08` — ngắn, đúng thứ tự người Việt đọc. Giữ hai thứ tách nhau là quyết định đúng: định dạng hiển thị không bao giờ nên là khoá dữ liệu.

> **CHẾ ĐỘ HỎNG.** Biểu đồ đường trông kỳ lạ: có đoạn dốc đứng, các mốc trên trục x nhảy cách quãng, và tổng số tin ở tiêu đề không khớp với cảm giác nhìn hình. Kiểm ba thứ theo thứ tự. Một: mảng đưa vào chart có đúng bằng số ngày không — thêm tạm `console.log(rows.length)` và so với `days`. Hai: nếu ít hơn, vòng lặp điền ngày trống đã bị bỏ hoặc bị sửa. Ba: nếu đủ số ngày mà vẫn lệch, kiểm định dạng khoá — `date.toISOString().slice(0, 10)` cho ra ngày theo giờ UTC, còn dữ liệu từ database cũng theo UTC, nên hai bên khớp; nhưng nếu ai đó đổi một trong hai sang giờ địa phương thì ở Việt Nam sẽ lệch đúng một ngày cho những tin đăng trước 7 giờ sáng.

---

## 39.11 Xuất CSV: BOM và bốn ký tự phải escape

Biểu đồ trả lời câu hỏi "chuyện gì đang xảy ra". Nhưng khi thầy cô cần đưa số vào báo cáo, họ cần một file mở được bằng Excel.

```ts
// src/app/api/export/route.ts
/**
 * src/app/api/export/route.ts
 *
 * Xuất dữ liệu ra CSV cho nhà trường. Đây là tính năng nhỏ nhưng quan trọng
 * với người dùng thật: thầy cô cần một file mở được bằng Excel để đưa vào báo
 * cáo cuối học kỳ, chứ không cần một API.
 *
 * Hai chi tiết dễ sai với tiếng Việt trong Excel:
 *   1. Phải thêm BOM (Byte Order Mark) ở đầu file, nếu không Excel trên Windows
 *      đọc UTF-8 thành ký tự rác: "Bình nước" thành "BÃ¬nh nÆ°á»›c".
 *   2. Trường có chứa dấu phẩy, dấu ngoặc kép hoặc xuống dòng phải được bọc
 *      trong dấu ngoặc kép, và dấu ngoặc kép bên trong phải nhân đôi.
 */
```

**BOM (Byte Order Mark)** là ba byte vô hình đặt ở đầu file: `EF BB BF`. Chúng không hiện ra thành ký tự nào; nhiệm vụ duy nhất của chúng là nói với chương trình đọc file rằng nội dung phía sau là UTF-8.

Vì sao cần? Vì Excel trên Windows, khi mở một file `.csv` không có BOM, đoán encoding theo cấu hình vùng của máy — thường là một bảng mã cũ chứ không phải UTF-8. Chữ "Bình nước" trong UTF-8 gồm những byte mà bảng mã cũ diễn giải thành `BÃ¬nh nÆ°á»›c`. File hoàn toàn đúng, Excel đọc sai, và người dùng thấy một bảng rác.

Đây là một trong những lỗi làm người dùng Việt Nam mất niềm tin nhanh nhất, vì nó xảy ra ở đúng bước cuối cùng — sau khi mọi thứ khác đã chạy đúng.

Trong code, BOM nằm ở một chỗ mà mắt gần như không thấy:

```ts
// src/app/api/export/route.ts
function toCsv(rows: Array<Record<string, unknown>>, headers: Array<[string, string]>): string {
  const head = headers.map(([, label]) => csvCell(label)).join(',')
  const body = rows.map((row) => headers.map(([key]) => csvCell(row[key])).join(',')).join('\r\n')
  return `﻿${head}\r\n${body}\r\n`
}
```

Giữa dấu backtick mở và `${head}` có một ký tự BOM thật. Nó không chiếm chỗ trên màn hình. Đây là loại code cần một comment, và comment đó đã có ở đầu file — không có nó, người sửa sau này sẽ tưởng đó là khoảng trắng thừa và xoá đi, rồi tuần sau có người báo file CSV bị lỗi tiếng Việt.

Một cách viết rõ ràng hơn là dùng `'﻿'` — cùng ký tự đó viết bằng mã. Cách hiện tại ngắn hơn và có comment giải thích, nên chấp nhận được; nếu bạn tự viết lại, dùng dạng có mã sẽ đỡ rủi ro hơn.

**Xuống dòng dùng `\r\n`** chứ không phải `\n`. Chuẩn CSV quy định như vậy, và Excel trên Windows là chương trình nghiêm khắc nhất về chuyện này.

**Escape từng ô:**

```ts
// src/app/api/export/route.ts
function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value)
  if (/[",\n\r;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}
```

Bảy dòng chặn cả một lớp lỗi làm vỡ file.

Hình dung tên món đồ là `Bình nước Lock&Lock, màu xanh`. Có một dấu phẩy trong đó. Không escape thì dòng CSV có thêm một dấu phẩy, và Excel đọc thành hai ô — mọi cột từ đó trở đi bị đẩy sang phải một ô. Cả dòng lệch.

Quy tắc là: ô nào chứa ký tự đặc biệt thì bọc trong dấu ngoặc kép, và dấu ngoặc kép bên trong ô thì nhân đôi. Một tên `Bút bi "Thiên Long"` trở thành `"Bút bi ""Thiên Long"""`. Trông kỳ cục, và đó là đúng chuẩn.

Năm ký tự trong biểu thức `[",\n\r;]` đáng giải thích. Dấu ngoặc kép và dấu phẩy thì rõ. `\n` và `\r` cho trường hợp ai đó gõ xuống dòng trong ô mô tả. Còn dấu chấm phẩy có mặt vì **Excel ở một số cấu hình vùng dùng dấu chấm phẩy làm dấu phân cách cột thay cho dấu phẩy** — thêm nó vào danh sách là phòng cho những máy đó.

Còn `value == null` với hai dấu bằng, không phải ba, là cố ý: nó bắt cả `null` lẫn `undefined` trong một phép so sánh. Đây là một trong số rất ít chỗ mà `==` được coi là đúng trong code hiện đại.

Phần trả về file:

```ts
// src/app/api/export/route.ts
function csvResponse(csv: string, basename: string) {
  const stamp = new Date().toISOString().slice(0, 10)
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${basename}-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
```

`content-disposition: attachment` là thứ biến một response thành một lần tải file thay vì hiển thị trong tab. Thiếu nó, trình duyệt hiện nội dung CSV dưới dạng chữ trên màn hình.

`filename` có kèm ngày tháng, nên thầy cô tải ba lần trong ba tuần thì có ba file phân biệt được, không phải `items (1).csv` và `items (2).csv`.

Và một chi tiết ở phía giao diện có cả một comment giải thích:

```tsx
// src/app/(app)/thong-ke/page.tsx
        {/* Link tải file, không phải điều hướng trong ứng dụng — phải là <a>
            thật chứ không phải <Link>. */}
        {isStaff && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a
            href="/api/export?kind=items"
```

`<Link>` của Next.js chặn hành vi mặc định của trình duyệt và điều hướng bằng JavaScript, và với một endpoint trả file thì kết quả là không có gì xảy ra — hoặc tệ hơn, ứng dụng cố render nội dung CSV thành một trang. Tải file phải là một thẻ `<a>` thật. Dòng `eslint-disable` kèm comment giải thích là cách đúng để tắt một quy tắc: nói ra vì sao trường hợp này là ngoại lệ.

Cuối cùng, quyền được kiểm ở cả hai phía. Giao diện chỉ hiện nút khi `isStaff`, còn Route Handler tự kiểm lại:

```ts
// src/app/api/export/route.ts
  try {
    await requireStaff()
  } catch {
    return new Response('Bạn không có quyền xuất dữ liệu.', { status: 403 })
  }
```

Giấu nút đi không phải bảo mật — ai cũng gõ được URL thẳng vào thanh địa chỉ. Kiểm ở giao diện là để giao diện gọn; kiểm ở server mới là để an toàn.

> **TỪ HỆ THỐNG THẬT.** Route xuất CSV nằm ở `src/app/api/export/route.ts` và giới hạn `take: 5000` ở dòng 79. Con số đó là một quyết định có ý thức chứ không phải quên: không có giới hạn nào thì sau vài năm, một lần bấm nút sẽ kéo toàn bộ bảng `items` vào RAM rồi nối thành một chuỗi khổng lồ, và cả hai bước đó đều có thể làm chết tiến trình. Năm nghìn dòng đủ cho nhiều năm ở quy mô một trường. Nếu tới lúc không đủ, cách đúng không phải nâng số lên mà là chuyển sang trả về stream và ghi từng lô — cùng kỹ thuật `ReadableStream` ở Chương 36, nhưng nguồn là truy vấn phân trang thay vì một bus.

---

## 39.12 Tự kiểm tra

1. Nêu hai vấn đề của việc lấy hết dữ liệu về rồi đếm bằng JavaScript. Vấn đề nào nặng hơn và vì sao?
2. `by: ['category', 'kind']` cho ra tối đa bao nhiêu dòng với 14 loại đồ? Vì sao ít hơn có thể xảy ra?
3. `_count: { _all: true }` khác gì với đếm theo một cột cụ thể?
4. Vì sao `getHotspots` phải chạy hai truy vấn? Giới hạn nào của `groupBy` gây ra chuyện đó?
5. Vì sao dựng một `Map` rồi tra, thay vì gọi `locations.find(...)` trong vòng lặp?
6. Type guard `(x): x is NonNullable<typeof x> => x !== null` giải quyết vấn đề gì cho TypeScript?
7. Vì sao `groupBy` theo cột `createdAt` không cho ra biểu đồ theo ngày? `date_trunc` sửa chuyện đó thế nào?
8. `$queryRaw` khác `$queryRawUnsafe` ở điểm nào? Tại sao khác biệt đó là chuyện an toàn chứ không phải chuyện tiện lợi?
9. Vì sao `"createdAt"` phải có dấu ngoặc kép còn `items` thì không?
10. `COUNT(*)` trả về kiểu gì? Chuyện gì xảy ra nếu không gọi `Number()` trước khi gửi xuống client?
11. Đọc câu SQL tính thời gian trung bình từ trong ra ngoài và giải thích từng lớp.
12. Vì sao phải phân biệt "chưa có dữ liệu" với "bằng không" ở `averageResolveHours`?
13. Kể ba thứ `$queryRaw` lấy đi so với API của Prisma.
14. Vì sao giao diện vẫn dùng đỏ và xanh lá cho "mất" và "nhặt được", nhưng biểu đồ thì không được?
15. ΔE đo cái gì? Vì sao không đo bằng khoảng cách RGB?
16. Ba dòng số trong comment bảng màu đo ba thứ khác nhau. Kể tên từng thứ.
17. Ở chế độ sáng, hai màu tụt dưới ngưỡng 3:1. Ba cách xử lý là gì, và vì sao cách được chọn là cách đúng?
18. Vì sao bảng màu chỉ có bốn màu, không phải mười hai?
19. Vì sao bảng màu sáng và tối là hai bộ riêng chứ không phải một bộ bị đảo?
20. Mô tả tình huống hỏng nếu gán màu theo chỉ số vòng lặp thay vì theo `SERIES_SLOT`.
21. `radius={[4, 4, 0, 0]}` bo hai góc nào? Vì sao không bo cả bốn?
22. `barGap={2}` khác `barCategoryGap` ở chỗ nào? Đặt `barGap` bằng 0 và bằng 8 thì hỏng khác nhau thế nào?
23. Vì sao `LabelList` dùng `colors.axis` chứ không dùng màu series?
24. Vì sao `CartesianGrid` có `vertical={false}` ở biểu đồ cột dọc nhưng `horizontal={false}` ở biểu đồ cột ngang?
25. Biểu đồ hai trục y nói dối bằng cách nào? Nêu chính xác thứ do người vẽ chọn chứ không do dữ liệu.
26. Kể ba cách thay thế biểu đồ hai trục y, theo thứ tự nên thử.
27. Trường hợp duy nhất nào hai trục y chấp nhận được?
28. Trường `table` trong props của `Figure` không có dấu hỏi. Hậu quả cụ thể là gì với người viết một biểu đồ mới?
29. Kể ba nhóm người cần nút chuyển sang bảng số.
30. Vì sao legend chỉ hiện khi có từ hai series?
31. `useMounted` trong `useChartColors` chống lại lỗi gì? Cái giá phải trả là gì?
32. Xếp bốn cách mã hoá dữ liệu theo độ chính xác mà mắt người đọc được.
33. Vì sao vòng cung chấp nhận được ở đây trong khi biểu đồ tròn nhiều lát thì không?
34. `strokeDasharray` và `strokeDashoffset` phối hợp thế nào để vẽ ra 72% cung?
35. `role="img"` trên thẻ `<svg>` làm gì cho người dùng trình đọc màn hình?
36. Mô tả chính xác hình dạng sai xảy ra nếu bỏ bước điền ngày trống.
37. Vì sao dùng `Map` chứ không dùng object thường để giữ ba mươi ngày?
38. Vì sao khoá là `2026-08-14` còn nhãn là `14/08`? Gộp làm một thì hỏng gì?
39. BOM gồm mấy byte, và nó nói với Excel điều gì?
40. Vì sao dấu chấm phẩy có mặt trong biểu thức `[",\n\r;]`?
41. Ô chứa `Bút bi "Thiên Long"` sau khi escape trông thế nào?
42. Vì sao nút tải CSV phải là `<a>` chứ không phải `<Link>`?
43. Quyền được kiểm ở cả giao diện lẫn Route Handler. Chỗ nào là bảo mật thật, chỗ nào không?
44. `take: 5000` là quyết định gì? Khi nó không còn đủ thì cách sửa đúng là gì?

---

## 39.13 Prompt cho chương này

### Prompt 1 — Bảng màu biểu đồ đo được

```text
# ROLE
Bạn là design engineer chọn bảng màu cho biểu đồ, và bạn coi màu trong biểu đồ là DỮ LIỆU
chứ không phải trang trí. Bạn kiểm màu bằng công cụ đo, không bằng mắt.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường THPT.
Stack: Next.js 16.3, TypeScript 5.9 strict, Tailwind CSS 4.3, recharts 3.
Giao diện có hai chế độ: nền tối #131826 và nền sáng #ffffff. Dark mode là mặc định.
Giao diện đang dùng màu đỏ cho "đồ bị mất" và xanh lá cho "đồ nhặt được", và hai màu đó
sẽ được GIỮ NGUYÊN trong giao diện.
Thực tế cần biết:
  - Khoảng 8% nam giới mù màu đỏ–lục, tức khoảng một bạn trong mỗi lớp. Cặp đỏ–xanh lá
    là cặp tệ nhất có thể với họ.
  - Trong giao diện, màu không bao giờ là thông tin duy nhất: thẻ có chữ, có icon, có vị
    trí. Trong biểu đồ cột nhóm, màu LÀ thứ duy nhất phân biệt hai series.
  - Mắt người không theo dõi được quá bốn hoặc năm series trong một hình.
  - Bộ lọc có thể làm một series biến mất khỏi biểu đồ.

# GOAL
Tạo file src/config/chart-palette.ts export CHART_COLORS cho hai chế độ, SERIES_SLOT, và
type ChartMode. Kết quả cuối cùng là một bảng màu mà hai series cạnh nhau vẫn phân biệt
được khi mô phỏng deuteranopia.

# CONSTRAINTS
- Không dùng cặp đỏ và xanh lá cạnh nhau trong danh sách series
- Mỗi chế độ có ĐÚNG bốn màu series, không nhiều hơn
- Bảng màu sáng và tối là hai bộ giá trị riêng, không phải một bộ bị đảo ngược
- Mọi màu series phải đạt tương phản tối thiểu 3:1 với nền của chế độ tương ứng, hoặc
  nếu không đạt thì phải ghi rõ trong comment kèm quy tắc bù trừ
- as const cho mọi object export

# RULES
1. Comment đầu file phải trả lời câu hỏi "vì sao biểu đồ có bảng màu riêng, không dùng
   chung màu thương hiệu", và nêu thẳng rằng cặp đỏ–xanh lá của giao diện là cặp tệ nhất
   với người mù màu đỏ–lục.
2. Comment phải ghi lại KẾT QUẢ ĐO: khoảng cách ΔE nhỏ nhất giữa hai màu liền kề khi mô
   phỏng deuteranopia, ΔE với thị lực thường, và tương phản với nền — mỗi con số kèm
   ngưỡng cần đạt.
3. Nếu một chế độ có màu không đạt ngưỡng, comment phải thừa nhận và nêu quy tắc bù trừ:
   hiện số trực tiếp trên mark và có nút chuyển sang bảng số. Kết thúc bằng câu "Màu không
   bao giờ là dấu hiệu duy nhất."
4. Mỗi chế độ export series (mảng bốn mã hex), grid, axis, surface. grid phải mờ hơn axis
   rõ rệt, và cả hai mờ hơn series.
5. SERIES_SLOT gán chỉ số cố định cho từng THỰC THỂ: LOST, FOUND, RETURNED, OTHER. Kèm
   comment giải thích vì sao gán theo thực thể chứ không theo thứ hạng, và mô tả tình
   huống hỏng nếu làm ngược lại.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không bảng
so sánh màu, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có màu đỏ và màu xanh lá đứng cạnh nhau trong mảng series
- [ ] Đúng bốn màu mỗi chế độ
- [ ] Hai bộ màu có giá trị hex KHÁC nhau, không phải cùng giá trị
- [ ] Comment có con số đo được kèm ngưỡng, không chỉ có lời khẳng định
- [ ] SERIES_SLOT gán theo tên thực thể, kèm lý do và tình huống hỏng
- [ ] grid mờ hơn axis, axis mờ hơn series
```

**Vì sao prompt này viết như vậy.** Câu "khoảng một bạn trong mỗi lớp" trong CONTEXT làm việc mà con số 8% không làm được: nó biến một thống kê thành một người cụ thể, và mô hình xử lý ràng buộc về người cụ thể chặt chẽ hơn ràng buộc về tỷ lệ phần trăm. Câu tiếp theo — phân biệt màu-trong-giao-diện với màu-trong-biểu-đồ — là chỗ chặn một phản ứng rất hay gặp: mô hình sẽ đề nghị đổi luôn màu giao diện cho nhất quán, và như vậy là giải sai bài toán. RULES số 2 đòi **con số đo được kèm ngưỡng** chứ không chỉ đòi "màu phải phân biệt được với người mù màu"; không có yêu cầu về con số, mô hình viết một câu khẳng định chung chung mà không ai kiểm được, còn có yêu cầu thì nó phải chọn màu sao cho dám viết ra một con số. RULES số 3 yêu cầu **thừa nhận** trường hợp không đạt thay vì che đi, và đây là chỗ khác biệt lớn nhất giữa một file cấu hình tử tế với một file trông tử tế: mô hình mặc định sẽ tuyên bố mọi thứ đều đạt. Gạch thứ ba trong EVALUATION kiểm hai bộ màu có giá trị khác nhau, vì cách nhanh nhất mô hình "làm hai bộ" là chép một bộ rồi đổi tên.

### Prompt 2 — Khung `Figure` cho mọi biểu đồ

```text
# ROLE
Bạn là frontend engineer thiết kế API của component, và bạn tin rằng cách chắc chắn nhất
để một quy tắc không bị quên là làm cho code vi phạm nó không compile được.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3,
recharts 3, motion 13, next-themes, lucide-react.
Giao diện dark mode mặc định, dùng biến CSS --fg, --fg-muted, --fg-subtle, --border,
--card-hover, --bg-sunken, --bg-elevated, và class .glass.
Đã có sẵn:
  - src/config/chart-palette.ts export CHART_COLORS { light, dark } và type ChartMode
  - src/hooks/use-mounted.ts export useMounted(): boolean
  - src/lib/utils.ts export cn(...)
Thực tế cần biết:
  - Server không đọc được localStorage nên không biết người dùng chọn theme nào. Render
    lần đầu ở hai phía phải giống hệt nhau, nếu không React báo hydration mismatch.
  - Ba nhóm người cần bảng số thay cho hình: người không phân biệt được màu, người dùng
    trình đọc màn hình, và người chỉ cần con số để chép vào báo cáo.
  - Một biểu đồ chỉ có một series không cần chú giải; thêm chú giải vào chỉ là thêm mực.
  - Tiêu đề "Số tin theo loại đồ" bắt người đọc tự rút kết luận; tiêu đề "Nhóm hay thất
    lạc nhất là bình nước" đã rút sẵn.

# GOAL
Tạo file src/components/charts/figure.tsx export useChartColors(), component Figure, và
component ChartTooltip. Kết quả cuối cùng là một khung mà không ai vẽ được một biểu đồ
thiếu bảng số.

# CONSTRAINTS
- "use client" ở dòng đầu tiên tuyệt đối
- Prop table là BẮT BUỘC trong kiểu, không được có dấu hỏi
- Không dùng any
- Mọi nút chỉ có icon phải có aria-label
- Không hardcode màu; đọc từ CHART_COLORS

# RULES
1. Comment đầu file liệt kê bốn thứ component này lo hộ, mỗi thứ kèm lý do. Mục về tiêu
   đề phải có ví dụ đối chiếu hai câu tiêu đề.
2. useChartColors trả về bảng màu TỐI khi chưa mounted, để render đầu ở server và client
   giống nhau. Kèm comment giải thích.
3. Figure nhận title, caption tuỳ chọn, legend tuỳ chọn, table bắt buộc, children, height
   mặc định 300. Prop title có JSDoc nói nó phải nói ra điều cần rút ra.
4. Hai nút chuyển chế độ xem dùng aria-pressed để trình đọc màn hình biết nút nào đang bật.
5. Legend chỉ render khi legend tồn tại VÀ có từ 2 phần tử trở lên.
6. Chế độ bảng: thẻ table thật với thead có scope="col", cột đầu căn trái, các cột số căn
   phải dùng font mono và tabular-nums, và vùng bảng cuộn ngang được.
7. ChartTooltip: chữ dùng màu chữ bình thường, chỉ một chấm nhỏ mang màu series. Chấm có
   aria-hidden.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không ví dụ cách dùng.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] table không có dấu hỏi trong định nghĩa props
- [ ] useChartColors mặc định về bảng tối khi chưa mounted
- [ ] Legend có điều kiện length >= 2
- [ ] Hai nút có aria-pressed và aria-label
- [ ] Trong ChartTooltip, không có chữ nào mang màu series
- [ ] Các ô số trong bảng có tabular-nums
```

**Vì sao prompt này viết như vậy.** ROLE ở đây không mô tả một chức danh mà mô tả một **niềm tin kỹ thuật**: "cách chắc chắn nhất để một quy tắc không bị quên là làm cho code vi phạm nó không compile được". Câu đó định hình cả file, và nó là lý do mô hình đặt `table` thành bắt buộc thay vì thêm một dòng cảnh báo trong comment — mô hình mặc định sẽ chọn cách lịch sự hơn là làm prop tuỳ chọn rồi ghi chú "nên truyền". Ba nhóm người cần bảng số được liệt kê trong CONTEXT chứ không trong RULES, vì đó là lý do tồn tại của tính năng; đặt lý do ở CONTEXT khiến mô hình thiết kế xung quanh nó, còn đặt ở RULES thì nó chỉ tick. Sự thật về hydration mismatch là thứ cứu RULES số 2 khỏi bị "sửa" — không có nó, mô hình thấy một hook trả về màu tối dù người dùng chọn sáng và coi đó là bug cần sửa cho đúng ngay từ lần render đầu. Hai gạch cuối EVALUATION kiểm hai chi tiết nhỏ tới mức không ai nhớ trong code review nhưng thay đổi hẳn chất lượng đọc: chữ trong tooltip không được mang màu series, và cột số phải có `tabular-nums` để các chữ số thẳng hàng.

### Prompt 3 — Route Handler xuất CSV cho Excel tiếng Việt

```text
# ROLE
Bạn là backend engineer viết Route Handler cho Next.js 16 App Router, và bạn đã từng
nhận phản hồi "file tải về mở lên toàn ký tự lạ" nên bạn biết chuyện gì gây ra nó.

# CONTEXT
Dự án LostLink School. Next.js 16.3, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const db
  - src/server/session.ts export async function requireStaff() — throw khi không đủ quyền
  - src/config/taxonomy.ts export CATEGORY_META, ITEM_STATUS_META, ITEM_KIND_META, mỗi
    cái có field label tiếng Việt
  - src/lib/format.ts export formatDateTime(date): string
  - model Item: publicId, kind, status, title, category, locationId, occurredAt,
    contactName, contactClass, createdAt, resolvedAt, quan hệ location và reporter
  - model SurveyResponse: respondentClass, grade, lostCount, recoveredCount,
    lostCategories (String[]), lostLocations (String[]), comment, createdAt
Thực tế cần biết:
  - Người dùng cuối là thầy cô, và họ mở file bằng Excel trên Windows để chép vào báo cáo
    cuối học kỳ. Họ không dùng API.
  - Excel trên Windows đoán encoding theo cấu hình vùng khi file không có BOM, và đọc
    UTF-8 tiếng Việt thành ký tự rác.
  - Tên đồ vật do học sinh nhập và thường chứa dấu phẩy; đôi khi chứa dấu ngoặc kép.
  - Excel ở một số cấu hình vùng dùng dấu chấm phẩy làm dấu phân cách cột.
  - Giấu nút tải trên giao diện không phải bảo mật; ai cũng gõ được URL vào thanh địa chỉ.

# GOAL
Tạo file src/app/api/export/route.ts trả về file CSV cho hai loại dữ liệu, chọn bằng query
param kind: 'items' (mặc định) và 'survey'.
Kết quả cuối cùng là file mà thầy cô bấm tải, mở bằng Excel, và thấy tiếng Việt đúng cùng
các cột không lệch.

# CONSTRAINTS
- runtime 'nodejs' và dynamic 'force-dynamic'
- Kiểm quyền bằng requireStaff TRƯỚC khi chạy bất kỳ truy vấn nào; không đủ quyền thì trả
  403 với thông báo tiếng Việt
- Không thêm dependency CSV nào; tự viết
- Tiêu đề cột phải là tiếng Việt có dấu, không phải tên field
- Có giới hạn số dòng lấy ra, không lấy toàn bộ bảng

# RULES
1. Comment đầu file nêu hai chi tiết dễ sai với tiếng Việt trong Excel: thiếu BOM, và
   thiếu escape cho trường chứa ký tự đặc biệt. Ví dụ minh hoạ chuỗi bị hỏng phải có thật.
2. Hàm csvCell nhận unknown, đổi null và undefined thành chuỗi rỗng, và bọc trong dấu
   ngoặc kép khi giá trị chứa một trong các ký tự " , \n \r ; — dấu ngoặc kép bên trong
   phải nhân đôi.
3. Hàm toCsv nhận mảng dòng và mảng cặp [key, nhãn tiếng Việt], và chuỗi trả về phải bắt
   đầu bằng BOM. Xuống dòng dùng \r\n.
4. Header response gồm content-type text/csv kèm charset utf-8, content-disposition
   attachment với filename có kèm ngày dạng YYYY-MM-DD, và cache-control no-store.
5. Bản xuất items gồm ít nhất: mã tin, loại tin, trạng thái, tên đồ vật, phân loại, vị trí,
   thời điểm xảy ra, người đăng, lớp, ngày đăng, ngày xử lý xong — dùng label tiếng Việt
   từ taxonomy chứ không xuất giá trị enum thô.
6. Vị trí xuất dạng "MÃ — Tên", chuỗi rỗng khi tin không có vị trí.
7. Người đăng lấy tên tài khoản, và khi không có tài khoản thì lấy contactName.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không hướng dẫn
mở file bằng Excel.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Chuỗi CSV bắt đầu bằng BOM và mọi dòng kết thúc bằng \r\n
- [ ] csvCell nhân đôi dấu ngoặc kép bên trong, không chỉ bọc ngoài
- [ ] Dấu chấm phẩy nằm trong danh sách ký tự cần escape
- [ ] requireStaff chạy trước mọi truy vấn
- [ ] Không có cột nào xuất giá trị enum thô ra file
- [ ] Có giới hạn số dòng
```

**Vì sao prompt này viết như vậy.** ROLE mô tả một trải nghiệm — "bạn đã từng nhận phản hồi file tải về toàn ký tự lạ" — thay vì mô tả một kỹ năng, và cách viết đó khiến mô hình đặt BOM ở đúng chỗ ngay từ lần đầu thay vì thêm nó sau như một chú thích. Sự thật về dấu chấm phẩy trong CONTEXT là thứ mô hình gần như không bao giờ tự nghĩ ra: mọi ví dụ CSV nó từng thấy đều escape ba ký tự `" , \n`, và cấu hình vùng dùng chấm phẩy là kiến thức của người đã hỗ trợ người dùng thật. RULES số 1 đòi ví dụ minh hoạ chuỗi bị hỏng **phải có thật** vì một comment kiểu "sẽ bị lỗi font" không giúp người đọc sau này nhận ra triệu chứng, còn chuỗi `BÃ¬nh nÆ°á»›c` viết ra thì lần sau ai thấy nó cũng biết ngay phải tìm ở đâu. RULES số 5 nhấn mạnh dùng label tiếng Việt thay cho enum thô vì mô hình mặc định xuất thẳng `LOST` và `RETURNED` — đúng về kỹ thuật, và vô dụng với một thầy giáo đang chép vào báo cáo. Câu cuối trong CONTEXT về việc giấu nút không phải bảo mật là lý do CONSTRAINTS bắt kiểm quyền ở server: nếu không nói, mô hình hay giả định rằng giao diện đã lọc rồi nên endpoint không cần kiểm lại.

---

## 39.14 Nếu bị kẹt

**`Do not know how to serialize a BigInt`.** Một truy vấn `$queryRaw` có `COUNT(*)` và kết quả đang được gửi từ Server Component xuống Client Component. Thêm `Number(...)` cho cột đó trước khi trả về. Xem mục 39.2.

**`column "createdat" does not exist`.** Thiếu dấu ngoặc kép quanh tên cột trong SQL. PostgreSQL chuyển tên không có ngoặc thành chữ thường, còn Prisma tạo cột với chữ hoa ở giữa.

**Biểu đồ không hiện gì, vùng trống hoàn toàn.** Kiểm hai thứ. Một: `ResponsiveContainer` cần phần tử cha có chiều cao xác định — trong `Figure` thì `style={{ height }}` lo việc đó, nhưng nếu bạn dùng Recharts ở nơi khác thì phải tự đặt. Hai: mảng `data` có rỗng không.

**Màu biểu đồ nhấp nháy một lần khi tải trang.** Đúng như thiết kế. `useChartColors` trả bảng tối ở lần render đầu để tránh hydration mismatch, rồi đổi sang bảng đúng sau khi mounted. Muốn bỏ nhấp nháy hoàn toàn thì phải đặt theme vào một cookie thay vì `localStorage` để server đọc được — một thay đổi lớn hơn nhiều so với lợi ích.

**Console báo `Warning: Text content did not match` ở trang có biểu đồ.** Có chỗ nào đó đọc theme trước khi mounted mà không qua `useChartColors`. Tìm mọi lời gọi `useTheme()` trực tiếp trong các file biểu đồ.

**Cột trong biểu đồ dày như tường.** Thiếu `maxBarSize`. Mặc định Recharts giãn cột cho đầy khoảng trống.

**Hai series dính vào nhau thành một khối.** `barGap` đang là 0 hoặc không được đặt. Đặt 2.

**Con số trên đầu cột khó đọc.** `LabelList` đang dùng `fill` là màu series. Đổi sang `colors.axis`.

**Biểu đồ đường có đoạn dốc đứng bất thường và trục x nhảy cách quãng.** Bước điền ngày trống bị bỏ. Xem hộp CHẾ ĐỘ HỎNG ở mục 39.10.

**Số ngày trên biểu đồ lệch đúng một ngày so với thực tế.** Vấn đề múi giờ. `toISOString()` cho ra ngày theo UTC, và Việt Nam ở UTC+7, nên một tin đăng lúc 6 giờ sáng giờ Việt Nam thuộc về ngày hôm trước theo UTC. Cách sửa đúng là chọn một chuẩn và dùng nó ở cả hai đầu — hoặc cả hai theo UTC, hoặc cả hai `date_trunc` với `AT TIME ZONE 'Asia/Ho_Chi_Minh'` — không được trộn.

**File CSV mở bằng Excel toàn ký tự lạ kiểu `BÃ¬nh nÆ°á»›c`.** Thiếu BOM. Kiểm ký tự đầu tiên trong chuỗi template ở hàm `toCsv` — nó vô hình nên rất dễ bị xoá nhầm. Cách kiểm chắc chắn: mở file tải về bằng một editor cho xem byte thô và tìm ba byte `EF BB BF` ở đầu.

**File CSV mở ra bị lệch cột.** Một ô chứa dấu phẩy mà không được escape. Kiểm hàm `csvCell` có được gọi cho **mọi** ô không, kể cả ô tiêu đề.

**Bấm nút tải CSV mà không có gì xảy ra.** Nút đang là `<Link>` của Next.js thay vì thẻ `<a>` thật. Xem mục 39.11.

**Tải CSV trả về 403 dù bạn là admin.** `requireStaff` đọc session, và session của một request tải file vẫn đi kèm cookie như mọi request khác — nên nếu 403 thì kiểm role trong database trước, sau đó kiểm xem có đang mở link trong tab ẩn danh không.

**Trang thống kê chậm.** Kiểm thứ tự: các truy vấn có nằm trong một `Promise.all` không, hay đang `await` tuần tự; `revalidate` có được đặt không; và câu `$queryRaw` tính trung bình có quét toàn bảng không — nếu bảng lớn thì cột `resolvedAt` cần một index.

**Đọc thêm ở đâu.** Với phần trực quan hoá, hai cuốn của Edward Tufte và Stephen Few là nguồn gốc của phần lớn quy tắc trong chương này; nếu chỉ đọc được một thứ ngắn, tìm bài viết về "data-ink ratio" — tỷ lệ giữa mực vẽ dữ liệu và tổng mực trên hình. Với Recharts, đọc thẳng trang API của từng component thay vì đọc ví dụ, vì các ví dụ trên trang chủ đều dùng cấu hình mặc định và cấu hình mặc định vi phạm gần hết sáu quy tắc ở mục 39.6. Với màu và tiếp cận, tiêu chuẩn WCAG mục "Non-text Contrast" định nghĩa chính xác ngưỡng 3:1 và nó áp dụng cho cái gì.

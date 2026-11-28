# Chương 7 — TypeScript: bắt lỗi trước khi trang web kịp mở

> **Sau chương này bạn làm được gì**
> - Cài TypeScript vào một thư mục trống và chạy được `npx tsc --noEmit` để soát lỗi cả dự án trong vài giây.
> - Mô tả được hình dạng dữ liệu của một món đồ thất lạc bằng `interface`, và để máy tự bắt mọi chỗ gõ sai tên trường.
> - Giải thích được vì sao type biến mất hoàn toàn khi code chạy, và hệ quả trực tiếp của chuyện đó lên cách bạn viết chương trình.
> - Viết một hàm generic dùng lại được cho nhiều kiểu dữ liệu, thay vì chép ba bản gần giống nhau.
> - Viết `lostItemSchema` bằng Zod, dùng đúng một schema cho hai việc: kiểm tra dữ liệu lúc chạy và suy ra type lúc viết.
> - Đọc được một thông báo lỗi TypeScript dài mười dòng và chỉ đúng chỗ sai trong vòng một phút.
>
> **Bạn cần có trước:** Chương 6 trọn vẹn, đặc biệt là mục 6.9 về object và mục 6.15 về đọc lỗi.   **Thời gian ước lượng:** 240–330 phút, chia làm hai buổi.

Có một buổi tối tôi mất ba tiếng cho một chữ.

Trang danh sách đồ thất lạc chạy đúng suốt một tuần. Rồi tôi thêm một tính năng nhỏ: dưới mỗi món đồ hiện thêm dòng chữ ghi nơi tìm thấy. Tôi viết một hàm dựng dòng đó, chạy thử, và trên màn hình hiện ra `Nhặt được tại undefined`. Không có lỗi đỏ nào. Không có gì sập. Chỉ có chữ `undefined` nằm chình ình giữa trang.

Tôi kiểm tra dữ liệu trong Console — trường `location` có, giá trị đúng. Tôi kiểm tra hàm gọi — truyền đúng object. Tôi thêm `console.log` vào bảy chỗ. Tới chỗ thứ bảy tôi mới nhìn ra: trong hàm dựng chuỗi tôi viết `item.locaton`. Thiếu một chữ `i`.

JavaScript không thấy đó là vấn đề. Với nó, đọc một trường không tồn tại trên object là chuyện hợp lệ, và câu trả lời là `undefined`. Nó không hỏi lại, không cảnh báo, không dừng. Nó chỉ lặng lẽ đưa cho tôi một giá trị sai và để tôi tự phát hiện ba tiếng sau.

Nếu tôi viết đoạn đó bằng TypeScript, chuyện đã kết thúc ở giây thứ hai. Ngay khi tôi gõ xong chữ `locaton`, VS Code gạch chân đỏ dưới nó và hiện dòng: *Property 'locaton' does not exist on type 'LostItem'. Did you mean 'location'?* Không cần chạy. Không cần mở trình duyệt. Không cần bảy dòng `console.log`.

Đó là toàn bộ lý do tồn tại của chương này.

---

## 7.1 TypeScript thật ra là cái gì

TypeScript không phải một ngôn ngữ mới thay thế JavaScript. Nó là JavaScript cộng thêm một lớp chú thích về **type** — kiểu dữ liệu — và một chương trình đi kiểm tra những chú thích ấy có mâu thuẫn nhau không.

Mọi file JavaScript hợp lệ đều là file TypeScript hợp lệ. Đổi đuôi `.js` thành `.ts` là xong, code vẫn chạy y nguyên. Từ đó bạn thêm chú thích dần, chỗ nào thêm được thì thêm.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một kho đồ thất lạc của trường. Mỗi ngăn tủ có một tờ phiếu dán ngoài, ghi rõ ngăn này đựng loại gì: ngăn A đựng chìa khoá, ngăn B đựng áo. Khi ai đó định nhét một chiếc ô vào ngăn A, bác thủ kho nhìn tờ phiếu và ngăn lại ngay tại cửa. Không có tờ phiếu, chiếc ô vẫn vào được, và ba tháng sau có người mở ngăn A tìm chìa khoá thì thấy một chiếc ô. TypeScript là hệ thống phiếu dán ngoài ngăn tủ, cộng với bác thủ kho đứng ở cửa.

Cần nói ngay một điều để bạn không kỳ vọng sai: TypeScript **không** làm chương trình chạy nhanh hơn, không sinh ra code tốt hơn, và không ngăn được mọi loại lỗi. Nó bắt đúng một họ lỗi — họ lỗi về hình dạng dữ liệu. Gõ sai tên trường, truyền thiếu tham số, quên xử lý trường hợp `null`, trả về kiểu này mà bên gọi chờ kiểu khác. Trong một dự án cỡ LostLink School với mười tám model dữ liệu, họ lỗi đó chiếm phần lớn thời gian debug.

### Cài và chạy lần đầu

```powershell
# chạy trong thư mục cha của thư mục học tập
mkdir hoc-ts
cd hoc-ts
npm init -y
npm install --save-dev typescript tsx
npx tsc --init
```

Lệnh cuối tạo ra file `tsconfig.json` — bản cấu hình cho trình kiểm tra kiểu. Mục 7.14 sẽ đọc kỹ file này; bây giờ cứ để nguyên.

```ts
// hoc-ts/dau-tien.ts
const tenTruong: string = 'THPT Nguyễn Du';
const soMonDangMat: number = 12;

function chao(ten: string): string {
  return `Xin chào ${ten}`;
}

console.log(chao(tenTruong));
console.log(soMonDangMat);
```

```powershell
# chạy trong thư mục hoc-ts/
npx tsx dau-tien.ts
```

Terminal in ra hai dòng. Cú pháp mới nằm ở dấu hai chấm: `ten: string` nghĩa là "tham số này phải là chuỗi", và `): string` sau danh sách tham số nghĩa là "hàm này trả về chuỗi".

Bây giờ sửa dòng cuối thành `console.log(chao(soMonDangMat));` và chạy lệnh soát lỗi:

```powershell
# chạy trong thư mục hoc-ts/
npx tsc --noEmit
```

```text
dau-tien.ts:9:19 - error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.
```

Một lỗi, kèm số dòng, số cột, và mã lỗi `TS2345`. Chương trình chưa từng chạy. Đây là toàn bộ ý tưởng.

> **GÕ GÌ, GÕ Ở ĐÂU.** Hai lệnh bạn sẽ gõ suốt phần còn lại của cuốn sách. `npx tsx <tên file>.ts` chạy một file TypeScript ngay, dùng khi muốn thấy kết quả. `npx tsc --noEmit` soát kiểu toàn bộ dự án và không sinh file nào ra, dùng khi muốn biết còn lỗi chỗ nào. Trong VS Code bạn còn được báo lỗi ngay lúc gõ, nhưng đừng vì thế mà bỏ lệnh thứ hai — VS Code chỉ soát những file đang mở.

---

## 7.2 Type sống lúc nào, và chết lúc nào

Đây là ý quan trọng nhất chương. Nếu bạn chỉ nhớ một mục, nhớ mục này.

Một chương trình có hai thời điểm hoàn toàn khác nhau. **Compile time** là lúc bạn đang viết code và trình kiểm tra đang đọc nó. **Runtime** là lúc code đã chạy trên máy người dùng, trong trình duyệt của Đức hoặc trên máy chủ.

Mọi thứ thuộc về TypeScript chỉ tồn tại ở compile time. Trước khi chạy, toàn bộ chú thích kiểu bị **xoá hết**. Không phải chuyển thành lệnh kiểm tra, không phải giữ lại ở đâu đó — bị xoá.

Xem tận mắt. Tạo file này:

```ts
// hoc-ts/xoa-type.ts
interface LostItem {
  id: string;
  title: string;
  location: string;
}

function motTa(item: LostItem): string {
  return `${item.title} — ${item.location}`;
}

const a: LostItem = { id: 'itm_1', title: 'Ô gấp', location: 'Thư viện' };
console.log(motTa(a));
```

```powershell
# chạy trong thư mục hoc-ts/
npx tsc xoa-type.ts --outFile ket-qua.js --target es2022
```

Mở file `ket-qua.js` vừa sinh ra:

```js
// hoc-ts/ket-qua.js — file do tsc sinh ra
function motTa(item) {
    return `${item.title} — ${item.location}`;
}
const a = { id: 'itm_1', title: 'Ô gấp', location: 'Thư viện' };
console.log(motTa(a));
```

Cả `interface LostItem` biến mất không để lại dấu vết. Chú thích `: LostItem` và `: string` cũng vậy. Thứ chạy trên máy người dùng là JavaScript thuần, đúng như bạn viết ở Chương 6.

Ba hệ quả trực tiếp, và cả ba đều ảnh hưởng tới cách bạn viết code hằng ngày.

**Hệ quả một: type không kiểm tra được dữ liệu đến từ bên ngoài.** Khi bạn gọi một API và viết `const item = await res.json() as LostItem`, bạn chỉ đang nói với trình kiểm tra "tin tôi đi, cái này có hình dạng như thế". Nếu máy chủ trả về thiếu trường `location`, không có gì phát hiện được. Chương trình chạy tiếp và bạn lại thấy `undefined`. Đây chính xác là lý do mục 7.13 tồn tại.

**Hệ quả hai: không viết được `if (x is LostItem)`.** Ở runtime, khái niệm `LostItem` không còn tồn tại nữa để mà hỏi. Muốn kiểm tra lúc chạy, bạn phải kiểm tra bằng thứ có thật ở runtime: `typeof x === 'string'`, `'location' in x`, `Array.isArray(x)`. Mục 7.8 dạy đúng chuyện này.

**Hệ quả ba: type không tốn một chút hiệu năng nào.** Không có lệnh kiểm tra nào được sinh ra, không có dòng code thừa nào. Cái giá của TypeScript nằm ở thời gian bạn viết chú thích và thời gian chạy `tsc`, không nằm ở tốc độ chương trình.

```text
   VIẾT CODE           tsc               CHẠY
  ┌──────────┐     ┌──────────┐     ┌──────────┐
  │ .ts      │ ──► │ soát kiểu│ ──► │ .js      │
  │ có type  │     │ rồi XOÁ  │     │ không    │
  │          │     │ type đi  │     │ còn type │
  └──────────┘     └──────────┘     └──────────┘
       ▲                                  │
       │ lỗi báo ở đây                    ▼
       └── không bao giờ báo ở ─────► chỗ này
```

*Rút ra: mọi lời hứa của TypeScript đều được kiểm ở nửa trái của sơ đồ; nửa phải là JavaScript trần và không ai canh cửa.*

> **ĐÁNH ĐỔI.** Vì type bị xoá, TypeScript cho bạn một cảm giác an toàn có ranh giới rất rõ. Bên trong ranh giới — code do bạn viết, gọi qua gọi lại giữa các file của bạn — sự an toàn là thật. Bên ngoài ranh giới — response từ API, dữ liệu đọc từ `localStorage`, tham số trên thanh địa chỉ, nội dung form người dùng gõ — sự an toàn hoàn toàn là ảo tưởng nếu bạn không tự kiểm tra. Người mới học TypeScript thường tin nhầm rằng ranh giới đó không tồn tại, và đó là lỗi tốn kém nhất họ mắc phải.

---

## 7.3 Kiểu cơ bản, và chuyện suy luận kiểu

```ts
// hoc-ts/kieu-co-ban.ts
const title: string = 'Chìa khoá xe đạp';
const soAnh: number = 3;
const daDuyet: boolean = true;
const tags: string[] = ['chìa khoá', 'xe đạp'];
const chuaAiNhan: null = null;
const chuaGan: undefined = undefined;
```

Tên kiểu viết thường hết: `string` chứ không phải `String`. Có tồn tại `String` viết hoa, nhưng nó là một thứ khác và bạn không nên dùng.

Phần lớn thời gian bạn **không cần viết** những chú thích đó. TypeScript tự suy ra:

```ts
// hoc-ts/kieu-co-ban.ts
const a = 'Chìa khoá xe đạp';   // TypeScript biết: string
let b = 3;                       // number
const c = ['chìa khoá'];         // string[]

// a = 5;   // error TS2322: Type 'number' is not assignable to type 'string'
```

Cơ chế này tên là **type inference** — suy luận kiểu. Quy tắc làm việc rất đơn giản: **để TypeScript tự suy khi nó suy đúng, chỉ viết chú thích khi bạn cần nói rõ hơn thứ nó đoán được.** Viết `const a: string = 'abc'` là thừa và làm code rối mắt.

Hai chỗ luôn nên viết chú thích: tham số của hàm, vì TypeScript không có cách nào đoán được; và giá trị trả về của hàm ở cấp cao nhất, vì nó biến hàm đó thành một hợp đồng mà máy giữ hộ bạn.

Có một khác biệt tinh tế giữa `const` và `let` mà bạn cần thấy:

```ts
// hoc-ts/kieu-co-ban.ts
const kindA = 'LOST';   // kiểu là: "LOST"  ← đúng một giá trị duy nhất
let kindB = 'LOST';     // kiểu là: string  ← bất kỳ chuỗi nào
```

Với `const`, giá trị không đổi được nữa nên TypeScript suy ra kiểu hẹp nhất có thể: đúng chuỗi `"LOST"`. Đây gọi là **literal type** — kiểu chỉ gồm một giá trị cụ thể — và mục 7.7 sẽ khai thác triệt để nó.

---

## 7.4 `any`, `unknown`, `never`

Ba kiểu đặc biệt, và hiểu chúng là hiểu được phần lớn cách TypeScript suy nghĩ.

### `any` — tắt hết mọi kiểm tra

```ts
// hoc-ts/any-unknown.ts
let x: any = 'Chìa khoá';
x = 42;
x = { title: 'Ô gấp' };
x.khongHeTonTai.chayDi();     // không lỗi lúc viết
console.log(x.title.toUpperCase());   // không lỗi lúc viết, sập lúc chạy
```

Gán kiểu `any` cho một biến là nói với trình kiểm tra: đừng hỏi gì về biến này nữa. Mọi phép truy cập đều được cho qua. Bạn quay lại đúng tình trạng của JavaScript thuần, nhưng tệ hơn — vì giờ bạn tưởng mình đang được bảo vệ.

Vấn đề lớn nhất của `any` là nó **lây**. Một hàm trả về `any` khiến biến nhận nó thành `any`, biến đó truyền vào hàm khác lại khiến chỗ đó thành `any`. Một `any` đặt ở đầu chuỗi có thể vô hiệu hoá việc kiểm tra kiểu của cả một mạch dữ liệu, và không ai nhận ra vì không có lỗi nào hiện lên.

Vì thế trong LostLink School, `any` được coi là một khoản **nợ kỹ thuật**: nó cho bạn đi tiếp hôm nay và bắt bạn trả giá vào một ngày không hẹn trước, thường là lúc có người dùng thật. Khi buộc phải dùng, luôn kèm một comment ghi rõ vì sao và bao giờ gỡ.

### `unknown` — thứ thay thế đúng đắn

```ts
// hoc-ts/any-unknown.ts
let y: unknown = JSON.parse('{"title":"Ô gấp"}');

// console.log(y.title);
// error TS18046: 'y' is of type 'unknown'.

if (typeof y === 'object' && y !== null && 'title' in y) {
  console.log(y.title);   // giờ mới được phép
}
```

`unknown` cũng nhận được mọi giá trị như `any`, nhưng nó chặn mọi thao tác cho tới khi bạn chứng minh được giá trị đó là gì. Nó nói: "tôi không biết cái này là gì, và bạn cũng vậy, nên hãy kiểm tra trước đã."

Quy tắc: **mọi chỗ bạn định viết `any` cho dữ liệu đến từ bên ngoài, hãy viết `unknown`.** Trình kiểm tra sẽ ép bạn viết đoạn kiểm tra mà lẽ ra bạn nên viết.

### `never` — trường hợp không bao giờ xảy ra

```ts
// hoc-ts/any-unknown.ts
function khongBaoGioTraVe(thongDiep: string): never {
  throw new Error(thongDiep);
}
```

Kiểu `never` mô tả giá trị không tồn tại. Một hàm luôn ném lỗi thì không bao giờ trả về gì, nên kiểu trả về của nó là `never`.

Nghe như một chi tiết học thuật, nhưng `never` có một công dụng thực tế rất đáng giá gọi là exhaustiveness check — kiểm tra đã xét hết mọi trường hợp chưa. Mục 7.8 sẽ dùng nó.

---

## 7.5 Array, tuple và object type

```ts
// hoc-ts/hinh-dang.ts

// array — nhiều phần tử, cùng kiểu, số lượng tuỳ ý
const tags: string[] = ['kính', 'cận'];
const diem: number[] = [0.8, 0.6, 0.95];
const dsHonHop: (string | number)[] = ['kính', 3];

// tuple — số lượng cố định, mỗi vị trí một kiểu riêng
const toaDo: [number, number] = [10.762622, 106.660172];
const capKhoaGiaTri: [string, number] = ['Thư viện', 3];

// object type viết trực tiếp
const item: { id: string; title: string; anh: number } = {
  id: 'itm_001',
  title: 'Áo khoác đồng phục',
  anh: 2
};
```

Có hai cách viết mảng, `string[]` và `Array<string>`, hoàn toàn tương đương. LostLink School dùng cách thứ nhất vì nó ngắn hơn.

Tuple hữu ích khi một hàm cần trả về hai giá trị có ý nghĩa khác nhau. Toạ độ trên bản đồ trường ở Chương 33 là một cặp `[number, number]` — và tuple giúp máy bắt được lỗi đảo ngược thứ tự hai số đó nếu bạn khai báo hai kiểu khác nhau.

Viết object type trực tiếp trong khai báo như ví dụ trên chỉ ổn khi nó xuất hiện đúng một lần. Dùng lại ở ba nơi thì phải đặt tên cho nó, và đó là việc của mục tiếp theo.

---

## 7.6 `interface` và `type` — chọn cái nào

Hai cách đặt tên cho một hình dạng dữ liệu.

```ts
// hoc-ts/interface-type.ts
interface LostItem {
  id: string;
  title: string;
  kind: 'LOST' | 'FOUND';
  location: string;
  anh: number;
  tags: string[];
}

type FoundItem = {
  id: string;
  title: string;
  storageState: 'WITH_FINDER' | 'AT_OFFICE' | 'RETURNED';
};
```

Chín mươi lăm phần trăm trường hợp, hai cách này thay thế nhau được và không ai nhận ra khác biệt. Ba điểm khác thật sự:

**`interface` mở rộng được bằng cách khai báo lại.** Viết `interface LostItem` hai lần ở hai chỗ, TypeScript gộp cả hai lại. Tính chất này gọi là declaration merging, nó cần thiết khi bạn phải bổ sung kiểu cho một thư viện bên ngoài, và nó nguy hiểm trong code của chính bạn — hai người vô tình đặt trùng tên `interface` sẽ không nhận được cảnh báo nào.

**`type` mô tả được những thứ không phải object.** Union, tuple, kiểu hàm, kiểu tính toán từ kiểu khác — `interface` không làm được:

```ts
// hoc-ts/interface-type.ts
type ItemKind = 'LOST' | 'FOUND';
type ToaDo = [number, number];
type HamLoc = (item: LostItem) => boolean;
type ChiDocLostItem = Readonly<LostItem>;
```

**Cách nối hai hình dạng lại khác nhau về cú pháp:**

```ts
// hoc-ts/interface-type.ts
interface CoDauVet {
  createdAt: string;
  updatedAt: string;
}

interface ItemDayDu extends LostItem, CoDauVet {
  status: string;
}

type ItemDayDu2 = LostItem & CoDauVet & { status: string };
```

Quy ước của LostLink School, ghi ra đây để bạn theo cho nhất quán: dùng `interface` cho hình dạng của một thực thể trong domain — `LostItem`, `User`, `Claim`; dùng `type` cho mọi thứ còn lại — union, kiểu hàm, kiểu suy ra từ Zod, kiểu props của component React. Đây là quy ước tuỳ ý. Nhiều dự án tốt dùng `type` cho tất cả và cũng không sao. Điều quan trọng là cả dự án theo một luật.

---

## 7.7 Union, và literal union thay cho enum

Union là "hoặc cái này hoặc cái kia", viết bằng dấu `|`.

```ts
// hoc-ts/union.ts
type Id = string | number;
type CoTheTrong = string | null;
```

Sức mạnh thật sự lộ ra khi các vế của union là literal type:

```ts
// hoc-ts/union.ts
type ItemKind = 'LOST' | 'FOUND';
type ItemStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'MATCHED'
  | 'CLAIMED'
  | 'RETURNED'
  | 'ARCHIVED'
  | 'REJECTED';

let s: ItemStatus = 'ACTIVE';
// s = 'active';
// error TS2322: Type '"active"' is not assignable to type 'ItemStatus'.
//   Did you mean '"ACTIVE"'?
```

Bảy giá trị của `ItemStatus` ở trên là đúng bảy giá trị trong enum `ItemStatus` của LostLink School. Từ giờ mọi biến khai báo kiểu này chỉ nhận được đúng bảy chuỗi ấy, và VS Code gợi ý sẵn cả bảy khi bạn gõ dấu nháy.

TypeScript còn có từ khoá `enum` riêng:

```ts
// hoc-ts/union.ts — cách KHÔNG dùng trong LostLink School
enum ItemStatusEnum {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE'
}
```

LostLink School không dùng `enum`, và lý do liên quan trực tiếp tới mục 7.2. Literal union bị xoá hoàn toàn khi compile, đúng như mọi type khác. Còn `enum` **sinh ra code JavaScript thật** — một object tồn tại lúc chạy. Nó phá vỡ nguyên tắc "type không để lại dấu vết", gây rắc rối khi dùng chung giữa các file cấu hình khác nhau, và không ghép được với chuỗi thường một cách tự nhiên.

Thêm một lý do rất thực tế: dữ liệu từ database và từ API đến dưới dạng chuỗi. Với literal union, chuỗi `'ACTIVE'` đã là một giá trị hợp lệ ngay lập tức. Với `enum`, bạn phải chuyển đổi qua lại ở mọi ranh giới.

> **TỪ HỆ THỐNG THẬT.** LostLink School có mười enum trong `app/prisma/schema.prisma` — `Role`, `ItemKind`, `ItemStatus`, `Category`, `ColorTag`, `LocationType`, `MatchStatus`, `ClaimStatus`, `NotificationType`, `StorageState`. Prisma sinh sẵn type TypeScript cho cả mười, và trong code ứng dụng chúng được dùng dưới dạng union chuỗi. Chương 13 sẽ viết file schema đó, Chương 10 giải thích cách Prisma sinh type.

---

## 7.8 Type narrowing: thu hẹp từ union về một nhánh

Khi một giá trị có kiểu union, TypeScript không cho bạn dùng nó như một nhánh cụ thể cho tới khi bạn chứng minh nó thuộc nhánh nào. Quá trình chứng minh đó gọi là **narrowing** — thu hẹp.

### Thu hẹp bằng `typeof`

```ts
// hoc-ts/narrowing.ts
function docId(id: string | number): string {
  if (typeof id === 'number') {
    return `itm_${id.toFixed(0)}`;   // ở đây id chắc chắn là number
  }
  return id.trim();                   // ở đây id chắc chắn là string
}

console.log(docId(7));          // itm_7
console.log(docId('  itm_9 ')); // itm_9
```

Bên trong khối `if`, TypeScript biết `id` là `number` nên cho phép gọi `.toFixed()`. Sau khối `if`, nhánh `number` đã bị loại nên còn lại `string`, và `.trim()` được chấp nhận. Trình kiểm tra đọc theo đúng nhánh rẽ trong code của bạn và suy luận theo.

### Thu hẹp bằng `in`

```ts
// hoc-ts/narrowing.ts
interface DoBiMat {
  kind: 'LOST';
  title: string;
  lastSeenAt: string;
}

interface DoNhatDuoc {
  kind: 'FOUND';
  title: string;
  storageState: 'WITH_FINDER' | 'AT_OFFICE';
}

type Item = DoBiMat | DoNhatDuoc;

function moTa(item: Item): string {
  if ('lastSeenAt' in item) {
    return `${item.title}, thấy lần cuối lúc ${item.lastSeenAt}`;
  }
  return `${item.title}, đang giữ ở ${item.storageState}`;
}
```

Toán tử `in` kiểm tra một object có trường nào đó không, và nó có thật ở runtime — đúng như hệ quả hai ở mục 7.2 đòi hỏi.

### Discriminated union — cách gọn nhất

Cách dùng `in` chạy được nhưng phụ thuộc vào chi tiết cấu trúc. Có một pattern tốt hơn: cho mỗi nhánh một trường chung mang literal type khác nhau. Trường đó gọi là **discriminant** — trường phân biệt. Trong ví dụ trên, `kind` chính là nó.

```ts
// hoc-ts/narrowing.ts
function nhan(item: Item): string {
  switch (item.kind) {
    case 'LOST':
      return `Mất: ${item.title} (${item.lastSeenAt})`;
    case 'FOUND':
      return `Nhặt được: ${item.title} (${item.storageState})`;
  }
}
```

Trong nhánh `case 'LOST'`, TypeScript biết chắc `item` là `DoBiMat` và cho truy cập `lastSeenAt`. Trong nhánh kia nó biết `item` là `DoNhatDuoc`. Không cần ép kiểu, không cần kiểm tra thủ công.

Giờ thêm bảo hiểm bằng `never`:

```ts
// hoc-ts/narrowing.ts
function nhanDayDu(item: Item): string {
  switch (item.kind) {
    case 'LOST':
      return `Mất: ${item.title}`;
    case 'FOUND':
      return `Nhặt được: ${item.title}`;
    default: {
      const chuaXet: never = item;
      throw new Error(`Chưa xử lý kind: ${JSON.stringify(chuaXet)}`);
    }
  }
}
```

Nhánh `default` chỉ chạy khi `item` không thuộc hai nhánh trên. Nếu bạn đã xét hết, TypeScript suy ra `item` ở đó có kiểu `never`, và gán `never` vào `never` là hợp lệ. Nhưng ngày nào đó có người thêm một nhánh thứ ba vào `type Item` mà quên sửa hàm này, `item` ở nhánh `default` sẽ có kiểu của nhánh mới, gán vào `never` sẽ báo lỗi ngay.

> **CHẾ ĐỘ HỎNG.** Đây là kỹ thuật đáng giá nhất trong cả mục. Không có nó, thêm một `ItemStatus` mới vào hệ thống là một thay đổi im lặng: mọi `switch` cũ vẫn compile, vẫn chạy, chỉ là rơi vào nhánh mặc định và hiển thị sai. Bạn phát hiện ra khi có người dùng báo. Có nó, `npx tsc --noEmit` liệt kê ngay tất cả những chỗ cần sửa, kèm số dòng. Thông báo lỗi sẽ trông như `Type 'DoDaHuy' is not assignable to type 'never'` — thoạt nhìn khó hiểu, nhưng khi đã biết pattern thì nó là câu "bạn quên xét một nhánh ở đây".

### Thu hẹp `null` và `undefined`

```ts
// hoc-ts/narrowing.ts
function tenChuSoHuu(item: { owner?: { name: string } | null }): string {
  if (!item.owner) {
    return 'Chưa xác định';
  }
  return item.owner.name;
}
```

Một câu `if` chặn sớm là đủ. Sau nó, TypeScript biết `item.owner` không phải `null` cũng không phải `undefined`. Pattern viết `if (!x) return` ở đầu hàm gọi là early return, và nó vừa làm code phẳng hơn vừa giúp narrowing hoạt động tự nhiên.

---

## 7.9 `optional`, `readonly`, và kiểu của hàm

```ts
// hoc-ts/optional-readonly.ts
interface LostItem {
  readonly id: string;          // gán một lần lúc tạo, không sửa được nữa
  title: string;
  description?: string;         // có thể không có trường này
  claimedBy: string | null;     // luôn có trường này, giá trị có thể là null
  readonly tags: readonly string[];
}

const item: LostItem = {
  id: 'itm_001',
  title: 'Áo khoác đồng phục',
  claimedBy: null,
  tags: ['áo khoác']
};

// item.id = 'itm_002';
// error TS2540: Cannot assign to 'id' because it is a read-only property.

// item.tags.push('mới');
// error TS2339: Property 'push' does not exist on type 'readonly string[]'.
```

Dấu `?` sau tên trường nghĩa là trường đó **có thể vắng mặt**. Kiểu thật của `description` khi đó là `string | undefined`, và TypeScript buộc bạn kiểm tra trước khi dùng.

Phân biệt cho rõ hai thứ hay bị nhầm. `description?: string` nghĩa là trường có thể không tồn tại — `'description' in item` cho `false`. `claimedBy: string | null` nghĩa là trường luôn tồn tại, nhưng giá trị có thể là `null` — có mặt, và mang một cái trống có chủ ý. Đúng đường phân biệt giữa `undefined` và `null` ở mục 6.3.

`readonly` là lời hứa ở compile time, và chỉ ở compile time. Nhớ lại mục 7.2: sau khi compile, `readonly` biến mất và không có gì ngăn code JavaScript khác sửa trường đó. Muốn khoá thật lúc chạy thì cần `Object.freeze`, một cơ chế hoàn toàn khác.

### Kiểu của hàm

```ts
// hoc-ts/ham.ts
type HamLoc = (item: LostItem) => boolean;
type HamSoSanh<T> = (a: T, b: T) => number;

const chiCoAnh: HamLoc = (item) => item.tags.length > 0;

function locItems(items: LostItem[], dieuKien: HamLoc): LostItem[] {
  return items.filter(dieuKien);
}
```

Cú pháp `(tham số) => kiểu trả về` mô tả hình dạng của một hàm. Chú ý dòng khai báo `chiCoAnh`: vì bên trái đã ghi kiểu `HamLoc`, TypeScript tự suy ra `item` là `LostItem` mà bạn không cần viết lại. Cơ chế này tên là contextual typing, và nó là lý do khiến code TypeScript viết đúng cách vẫn ngắn gần bằng JavaScript.

Với tham số tuỳ chọn và giá trị mặc định:

```ts
// hoc-ts/ham.ts
function motTaNgan(item: LostItem, doDaiToiDa: number = 60): string {
  return item.title.length <= doDaiToiDa
    ? item.title
    : item.title.slice(0, doDaiToiDa - 1) + '…';
}

function timTheoId(items: LostItem[], id: string): LostItem | undefined {
  return items.find((i) => i.id === id);
}
```

Kiểu trả về `LostItem | undefined` của hàm thứ hai là một chi tiết nhỏ nhưng quan trọng. `find` có thể không tìm thấy, và TypeScript ghi nhận điều đó. Bên gọi buộc phải xử lý trường hợp `undefined` trước khi truy cập vào trường nào — đúng cái lỗi ba tiếng ở đầu chương.

---

## 7.10 Generic: khi bạn sắp chép cùng một hàm lần thứ ba

Hãy đi từ vấn đề thật. Bạn cần lấy phần tử đầu tiên của một mảng, an toàn với mảng rỗng.

```ts
// hoc-ts/generic.ts — bản chưa dùng generic
function dauTienItem(ds: LostItem[]): LostItem | undefined {
  return ds.length > 0 ? ds[0] : undefined;
}

function dauTienChuoi(ds: string[]): string | undefined {
  return ds.length > 0 ? ds[0] : undefined;
}

function dauTienSo(ds: number[]): number | undefined {
  return ds.length > 0 ? ds[0] : undefined;
}
```

Ba hàm, thân hàm giống hệt nhau từng ký tự. Chỉ khác nhau ở một chỗ: kiểu của phần tử. Nếu ngày mai bạn cần thêm cho `User`, bạn chép lần thứ tư.

Có một lối thoát tồi:

```ts
// hoc-ts/generic.ts — cách tồi
function dauTienAny(ds: any[]): any {
  return ds.length > 0 ? ds[0] : undefined;
}

const a = dauTienAny(['x', 'y']);
a.khongTonTai();   // không lỗi lúc viết, sập lúc chạy
```

Một hàm dùng chung được, nhưng đổi lại mọi thông tin về kiểu bị vứt bỏ. Bạn nhận về `any` và mất trắng phần bảo vệ.

**Generic** là lối thoát đúng: viết một hàm nhận thêm một tham số, và tham số đó là một *kiểu*.

```ts
// hoc-ts/generic.ts
function dauTien<T>(ds: T[]): T | undefined {
  return ds.length > 0 ? ds[0] : undefined;
}

const x = dauTien(['Sân sau', 'Thư viện']);   // x: string | undefined
const y = dauTien([1, 2, 3]);                  // y: number | undefined
const z = dauTien<LostItem>([]);               // z: LostItem | undefined
```

Chữ `T` trong cặp ngoặc nhọn là một chỗ trống dành cho một kiểu, giống như `ds` là chỗ trống dành cho một giá trị. Khi bạn gọi `dauTien(['Sân sau'])`, TypeScript nhìn vào đối số, thấy đó là `string[]`, và tự điền `T = string`. Bạn hầu như không bao giờ phải viết `<string>` ra như dòng cuối — chỉ khi TypeScript không suy được, ví dụ với mảng rỗng.

Tên `T` là quy ước, viết `<Item>` hay `<TPhanTu>` đều được. Dự án lớn thường dùng tên có nghĩa; dự án nhỏ dùng `T`, `K`, `V`.

### Ràng buộc generic bằng `extends`

Đôi khi bạn cần biết một chút về `T` để làm việc với nó:

```ts
// hoc-ts/generic.ts
function nhomTheo<T, K extends keyof T>(ds: T[], truong: K): Map<T[K], T[]> {
  const kq = new Map<T[K], T[]>();
  for (const phanTu of ds) {
    const khoa = phanTu[truong];
    const nhom = kq.get(khoa) ?? [];
    nhom.push(phanTu);
    kq.set(khoa, nhom);
  }
  return kq;
}

const items: LostItem[] = [
  { id: 'itm_1', title: 'Ô gấp', claimedBy: null, tags: ['ô'] },
  { id: 'itm_2', title: 'Kính cận', claimedBy: null, tags: ['kính'] }
];

const theoTitle = nhomTheo(items, 'title');
// nhomTheo(items, 'locaton');
// error TS2345: Argument of type '"locaton"' is not assignable to
//   parameter of type 'keyof LostItem'.
```

Đọc chậm dòng đầu tiên. Có hai tham số kiểu: `T` là kiểu phần tử, `K` là kiểu của tên trường. Cụm `K extends keyof T` ràng buộc rằng `K` phải là **một trong các tên trường của `T`**, chứ không phải chuỗi bất kỳ. Kiểu trả về `Map<T[K], T[]>` nói: khoá của Map có kiểu bằng kiểu của trường đó, giá trị là mảng phần tử.

Kết quả là dòng bị chú thích ở cuối báo lỗi ngay lúc viết. Gõ sai tên trường — đúng cái bug mở đầu chương — bị chặn ngay cả trong một hàm tiện ích tổng quát.

Generic là chỗ TypeScript bắt đầu khó. Nếu mục này còn mờ, cứ đi tiếp; bạn sẽ gặp lại nó ở Chương 8 với `useState<T>` và ở Chương 21 với Server Action, và mỗi lần gặp nó sẽ rõ thêm một chút.

---

## 7.11 Utility type: sáu cái dùng hằng ngày

TypeScript có sẵn một bộ type nhận vào một type và trả ra một type khác. Chúng tiết kiệm rất nhiều công viết lại.

Dùng chung một `LostItem` làm gốc:

```ts
// hoc-ts/utility.ts
interface LostItem {
  id: string;
  title: string;
  description: string;
  kind: 'LOST' | 'FOUND';
  location: string;
  status: 'ACTIVE' | 'MATCHED' | 'RETURNED';
  anh: number;
}
```

**`Partial<T>`** biến mọi trường thành tuỳ chọn. Dùng cho hàm cập nhật, nơi người gọi chỉ gửi lên vài trường muốn đổi.

```ts
// hoc-ts/utility.ts
function capNhat(id: string, thayDoi: Partial<LostItem>): void {
  console.log('Cập nhật', id, thayDoi);
}
capNhat('itm_1', { status: 'RETURNED' });   // hợp lệ, không cần đủ 7 trường
```

**`Pick<T, K>`** giữ lại đúng những trường bạn kể tên. Dùng cho danh sách, nơi bạn không cần tải cả object.

```ts
// hoc-ts/utility.ts
type ItemTrongFeed = Pick<LostItem, 'id' | 'title' | 'kind' | 'location'>;

const dong: ItemTrongFeed = {
  id: 'itm_1',
  title: 'Ô gấp',
  kind: 'FOUND',
  location: 'Thư viện'
};
```

**`Omit<T, K>`** làm ngược lại: bỏ đi những trường bạn kể tên. Dùng cho dữ liệu lúc tạo mới, khi `id` chưa có vì database chưa sinh ra.

```ts
// hoc-ts/utility.ts
type ItemMoi = Omit<LostItem, 'id' | 'status'>;
```

**`Record<K, V>`** dựng một object có khoá thuộc tập `K` và giá trị kiểu `V`. Dùng cho bảng tra.

```ts
// hoc-ts/utility.ts
const nhanTrangThai: Record<LostItem['status'], string> = {
  ACTIVE: 'Đang tìm',
  MATCHED: 'Có gợi ý ghép nối',
  RETURNED: 'Đã trả'
};
```

Cái hay nằm ở chỗ nếu bạn thêm một `status` thứ tư vào `LostItem` mà quên bổ sung nhãn ở đây, `tsc` báo lỗi ngay. Bảng tra và union luôn đồng bộ với nhau, không cần ai nhớ.

**`Awaited<T>`** lấy ra kiểu bên trong một Promise.

```ts
// hoc-ts/utility.ts
async function layItem(id: string): Promise<LostItem | null> {
  return null;
}

type KetQua = Awaited<ReturnType<typeof layItem>>;   // LostItem | null
```

**`ReturnType<T>`** lấy ra kiểu trả về của một hàm. Chú ý cú pháp `typeof layItem` — ở vị trí này, `typeof` không phải toán tử runtime của Chương 6 mà là toán tử của hệ thống kiểu, nghĩa là "lấy kiểu của biến này".

Cặp `Awaited<ReturnType<typeof f>>` là pattern bạn sẽ gõ liên tục từ Chương 21, khi cần biết một Server Action trả về cái gì mà không muốn khai báo lại type ấy lần thứ hai.

---

## 7.12 `as const`: khoá giá trị lại thành literal

```ts
// hoc-ts/as-const.ts
const a = { kind: 'LOST' };
// kiểu suy ra: { kind: string }

const b = { kind: 'LOST' } as const;
// kiểu suy ra: { readonly kind: "LOST" }
```

Mặc định, TypeScript nới rộng kiểu của trường trong object thành `string`, vì object sửa được nên giá trị có thể đổi. `as const` nói: không có gì trong đây sẽ đổi, hãy giữ đúng giá trị làm kiểu.

Công dụng chính là dựng một danh sách hằng và suy ra union từ nó, thay vì viết cả hai rồi phải giữ chúng đồng bộ bằng tay:

```ts
// hoc-ts/as-const.ts
export const TRANG_THAI = [
  'DRAFT',
  'ACTIVE',
  'MATCHED',
  'CLAIMED',
  'RETURNED',
  'ARCHIVED',
  'REJECTED'
] as const;

export type ItemStatus = (typeof TRANG_THAI)[number];
// ItemStatus = 'DRAFT' | 'ACTIVE' | ... | 'REJECTED'

let s: ItemStatus = 'ACTIVE';
console.log(TRANG_THAI.includes(s));   // true
```

Dòng cuối cùng của khối là chỗ đáng dừng lại. `TRANG_THAI` là một mảng có thật ở runtime, dùng được để đổ vào một thẻ `<select>` hoặc để kiểm tra bằng `includes`. `ItemStatus` là một type, bị xoá lúc compile. Cả hai đến từ **một nguồn duy nhất**, nên không thể lệch nhau. Thêm một trạng thái vào mảng là type tự cập nhật theo.

Cú pháp `(typeof TRANG_THAI)[number]` đọc là: lấy kiểu của mảng, rồi lấy kiểu của phần tử tại một chỉ số bất kỳ. Trông lạ ở lần đầu, nhưng bạn sẽ gặp nó ở mọi dự án TypeScript nghiêm túc.

> **DỪNG LẠI VÀ THỬ.** Tạo file `hoc-ts/mau-sac.ts`. Viết một mảng `MAU_SAC` gồm sáu chuỗi màu — `'BLACK'`, `'WHITE'`, `'RED'`, `'BLUE'`, `'GREEN'`, `'SILVER'` — kèm `as const`, rồi suy ra `type ColorTag` từ nó. Sau đó viết một `Record<ColorTag, string>` ánh xạ mỗi màu sang tên tiếng Việt. Xoá đi một dòng trong Record rồi chạy `npx tsc --noEmit` và đọc thông báo lỗi. Năm phút này dạy bạn nhiều hơn hai trang giải thích.

---

## 7.13 Kiểm tra ở ranh giới với Zod: một schema, hai công dụng

Quay lại hệ quả một ở mục 7.2. Type bị xoá lúc chạy, nên dữ liệu đến từ bên ngoài hoàn toàn không được kiểm tra. Hãy nhìn thẳng vào vấn đề:

```ts
// hoc-ts/ranh-gioi.ts — cách SAI
interface LostItem {
  id: string;
  title: string;
  location: string;
}

async function layItem(id: string): Promise<LostItem> {
  const res = await fetch(`/api/items/${id}`);
  const data = await res.json();
  return data as LostItem;    // ← lời nói dối
}
```

Dòng cuối cùng không kiểm tra gì cả. Từ khoá `as` chỉ là bạn nói với trình kiểm tra "cứ coi cái này là `LostItem`". Nếu máy chủ trả về thiếu `location`, hoặc trả về `location` là một số, hoặc trả về một thông báo lỗi — không có gì phản đối. Bạn đã đặt một lỗ thủng ngay tại ranh giới và dán lên đó tấm biển "an toàn".

Cần một thứ kiểm tra thật, ở runtime. Đó là việc của **Zod** — thư viện mô tả hình dạng dữ liệu bằng code chạy được.

```powershell
# chạy trong thư mục hoc-ts/
npm install zod
```

### `lostItemSchema` — schema thật của LostLink School

```ts
// hoc-ts/schema/item.ts
import { z } from 'zod';

export const ITEM_KIND = ['LOST', 'FOUND'] as const;
export const ITEM_STATUS = [
  'DRAFT',
  'ACTIVE',
  'MATCHED',
  'CLAIMED',
  'RETURNED',
  'ARCHIVED',
  'REJECTED'
] as const;

export const lostItemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(ITEM_KIND),
  title: z
    .string()
    .trim()
    .min(3, 'Tiêu đề phải có ít nhất 3 ký tự')
    .max(120, 'Tiêu đề không quá 120 ký tự'),
  description: z.string().trim().max(2000).optional(),
  category: z.string().min(1),
  location: z.string().min(1, 'Phải chọn vị trí'),
  status: z.enum(ITEM_STATUS).default('ACTIVE'),
  imageCount: z.number().int().min(0).max(6),
  tags: z.array(z.string().trim().min(1)).max(10).default([]),
  reportedAt: z.iso.datetime({ offset: true }),
  claimedById: z.string().nullable()
});

export type LostItem = z.infer<typeof lostItemSchema>;
```

Đây là **một schema, hai công dụng**, và đây là pattern LostLink School dùng ở mọi ranh giới.

Công dụng thứ nhất nằm ở chính object `lostItemSchema`. Nó là một giá trị JavaScript có thật, tồn tại lúc chạy, và bạn gọi được method trên nó để kiểm tra dữ liệu.

Công dụng thứ hai nằm ở dòng cuối. `z.infer<typeof lostItemSchema>` đọc ngược schema và sinh ra một type TypeScript đầy đủ. Bạn không viết `interface LostItem` lần nào — nó được suy ra.

Vì sao chuyện đó đáng giá? Vì cách làm thông thường là viết hai thứ: một `interface` cho compile time và một hàm kiểm tra cho runtime. Hai thứ đó **sẽ lệch nhau**. Ai đó thêm một trường vào interface mà quên sửa hàm kiểm tra, hoặc ngược lại. Với Zod, chỉ có một nguồn sự thật duy nhất, và lệch nhau là chuyện không thể xảy ra về mặt cấu trúc.

### Dùng schema ở ranh giới

```ts
// hoc-ts/ranh-gioi.ts
import { lostItemSchema, type LostItem } from './schema/item.js';

export async function layItem(id: string): Promise<LostItem | null> {
  const res = await fetch(`https://vi-du.local/api/items/${id}`);
  if (!res.ok) return null;

  const thoLieu: unknown = await res.json();
  const kq = lostItemSchema.safeParse(thoLieu);

  if (!kq.success) {
    console.error('Dữ liệu từ API không đúng hình dạng:');
    for (const loi of kq.error.issues) {
      console.error(`  ${loi.path.join('.')}: ${loi.message}`);
    }
    return null;
  }

  return kq.data;   // kiểu là LostItem, và lần này là sự thật
}
```

Dòng 7 khai báo dữ liệu thô là `unknown` chứ không phải `any`, đúng theo quy tắc ở mục 7.4 — trình kiểm tra sẽ không cho đụng vào nó cho tới khi qua kiểm tra.

Dòng 8 gọi `safeParse`. Method này không bao giờ ném lỗi; nó trả về một object có trường `success`. Có một anh em của nó tên `parse` ném lỗi khi dữ liệu sai, dùng khi bạn muốn dừng ngay tại chỗ.

Dòng 10–16 xử lý trường hợp sai. Mảng `kq.error.issues` liệt kê từng vấn đề, mỗi cái có `path` chỉ đúng trường nào và `message` nói vấn đề gì. In ra được `title: Tiêu đề phải có ít nhất 3 ký tự` — thông báo bạn đã viết trong schema, dùng lại được luôn cho giao diện.

Dòng 18 là phần thưởng. Bên trong nhánh này, TypeScript **biết** `kq.data` có kiểu `LostItem`, và lần này thông tin đó có bằng chứng ở runtime chứ không phải một lời hứa suông. Cơ chế phía sau chính là discriminated union ở mục 7.8: `kq` là union của `{ success: true; data: LostItem }` và `{ success: false; error: ... }`, và `if (!kq.success)` thu hẹp nó về nhánh đúng.

### Cùng một schema, dùng lại cho form

```ts
// hoc-ts/schema/item.ts
export const taoItemSchema = lostItemSchema.omit({
  id: true,
  status: true,
  reportedAt: true,
  claimedById: true
});

export type TaoItemInput = z.infer<typeof taoItemSchema>;
```

Schema cho form tạo mới được dẫn xuất từ schema gốc bằng `.omit()`, đúng tinh thần của `Omit<T, K>` ở mục 7.11 nhưng lần này ở cả hai tầng cùng lúc. Thêm một trường vào `lostItemSchema` là form tự có trường đó.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink School, schema Zod nằm ở `app/src/lib/` và được nhập vào ba nơi khác nhau: Server Action ở `app/src/server/actions/` gọi `safeParse` trước khi ghi database; form ở phía trình duyệt dùng chung schema qua `@hookform/resolvers` để hiện lỗi ngay khi người dùng gõ; và test ở `app/tests/` dùng nó để dựng dữ liệu giả đúng hình dạng. Ba nơi, một định nghĩa. Chương 21 viết đầy đủ đường đi này.

> **ĐÁNH ĐỔI.** Zod không miễn phí. Nó thêm một dependency, làm bundle nặng thêm, và mỗi lần `safeParse` là một lượt duyệt qua dữ liệu lúc chạy. Với một mảng hai nghìn phần tử trong vòng lặp nóng, chi phí đó đo được. Nguyên tắc: kiểm tra **ở ranh giới**, không kiểm tra ở mọi hàm. Dữ liệu vào hệ thống một lần, được kiểm một lần, rồi đi lại giữa các hàm nội bộ dưới dạng type đã tin cậy. Ranh giới của LostLink School gồm bốn chỗ: response từ API bên ngoài, dữ liệu form gửi lên, tham số trên thanh địa chỉ, và biến môi trường lúc khởi động.

---

## 7.14 `tsconfig.json`: tám cờ đáng biết

File `tsconfig.json` quyết định trình kiểm tra nghiêm khắc tới đâu và hiểu code của bạn theo chuẩn nào. File `npx tsc --init` sinh ra có hơn một trăm dòng comment; dưới đây là bản gọn dùng được, kèm giải thích tám cờ quan trọng.

```json
// hoc-ts/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*.ts", "*.ts"],
  "exclude": ["node_modules"]
}
```

**`strict`** là cờ quan trọng nhất, và nó bật cùng lúc khoảng tám cờ con. Hai cờ con đáng nói nhất: `strictNullChecks` bắt `null` và `undefined` phải được xét riêng thay vì lẫn vào mọi kiểu; và `noImplicitAny` báo lỗi khi TypeScript không suy được kiểu của một tham số và đành gán `any` ngầm. Tắt `strict` là vứt đi phần lớn giá trị của TypeScript. LostLink School bật nó từ dòng đầu tiên của dự án, và bạn nên làm vậy — bật muộn ở một dự án đã lớn là một buổi tối rất dài.

**`noUncheckedIndexedAccess`** không nằm trong `strict` nhưng đáng bật. Nó thêm `| undefined` vào kết quả của mọi phép truy cập bằng chỉ số:

```ts
// hoc-ts/vi-du-index.ts
const ds: string[] = ['Sân sau', 'Thư viện'];
const dau = ds[0];          // kiểu: string | undefined
// console.log(dau.length); // error TS18048: 'dau' is possibly 'undefined'.
console.log(dau?.length);   // cách viết đúng
```

Thoạt đầu nó phiền, vì nói cho đúng thì `ds[0]` của một mảng hai phần tử chắc chắn tồn tại. Nhưng TypeScript không biết mảng có bao nhiêu phần tử, và `ds[5]` cũng qua kiểu y hệt trong khi giá trị là `undefined`. Cờ này chính là thứ bắt được nửa số lỗi `Cannot read properties of undefined` mà bạn đã gặp ở Chương 6.

**`target`** quyết định code sinh ra dùng cú pháp JavaScript đời nào. `ES2022` là mức an toàn cho mọi trình duyệt còn được hỗ trợ và cho Node từ phiên bản 18.

**`lib`** khai báo những API có sẵn mà trình kiểm tra được phép giả định. Có `DOM` thì `document.querySelector` mới được nhận. Code chỉ chạy trên máy chủ thì bỏ `DOM` đi, và bạn sẽ được cảnh báo nếu vô tình gọi API của trình duyệt ở đó.

**`module`** và **`moduleResolution`** quyết định cách hiểu `import`. Cặp `ESNext` cộng `bundler` là cấu hình đúng cho dự án Next.js, và Chương 17 sẽ dùng đúng cặp này.

**`noEmit`** nói: chỉ soát kiểu, đừng sinh file `.js` nào. Trong một dự án Next.js, việc dịch code do Turbopack lo, `tsc` chỉ đóng vai người soát. Với thư mục học tập `hoc-ts/` bạn cũng dùng `tsx` để chạy nên không cần file sinh ra.

**`skipLibCheck`** bỏ qua việc soát kiểu bên trong các file khai báo của thư viện trong `node_modules`. Nghe như một sự nhân nhượng, và đúng là vậy — nhưng nó rút thời gian soát xuống rất nhiều, và lỗi kiểu bên trong thư viện thì bạn cũng không sửa được. Gần như mọi dự án đều bật.

**`paths`** cho phép viết `import { chuanHoa } from '@/lib/text-vi'` thay vì `'../../../lib/text-vi'`. Đường dẫn tương đối dài ba tầng là thứ vỡ ngay khi bạn di chuyển file, còn `@/` thì không. LostLink School dùng đúng bí danh này.

---

## 7.15 Đọc một thông báo lỗi TypeScript dài ngoằng

Lỗi TypeScript nổi tiếng là dài. Đây là một lỗi thật, năm dòng, thụt vào dần:

```text
src/components/item/ItemCard.tsx:14:7 - error TS2322: Type '{ item: { id: string; title: string; kind: string; location: string; }; }' is not assignable to type 'IntrinsicAttributes & ItemCardProps'.
  Type '{ item: { id: string; title: string; kind: string; location: string; }; }' is not assignable to type 'ItemCardProps'.
    Types of property 'item' are incompatible.
      Type '{ id: string; title: string; kind: string; location: string; }' is not assignable to type 'LostItem'.
        Types of property 'kind' are incompatible.
          Type 'string' is not assignable to type '"LOST" | "FOUND"'.
```

Phản xạ tự nhiên là đọc từ dòng đầu. Đừng. Dòng đầu là câu hỏi to nhất và mơ hồ nhất — "hai object này không khớp nhau". Mỗi dòng thụt vào sâu hơn là một bước TypeScript đi sâu thêm để tìm chỗ không khớp. **Dòng thụt sâu nhất là câu trả lời.**

Chiến thuật ba bước, và nó hoạt động với gần như mọi lỗi TypeScript:

**Bước một, đọc dòng cuối cùng.** `Type 'string' is not assignable to type '"LOST" | "FOUND"'`. Ngắn, cụ thể, hiểu ngay: có chỗ đang đưa một chuỗi bất kỳ vào nơi chỉ nhận đúng hai giá trị.

**Bước hai, đọc ngược lên đúng một dòng để biết chỗ đó tên gì.** `Types of property 'kind' are incompatible`. Vậy trường có vấn đề là `kind`.

**Bước ba, đọc dòng đầu tiên để biết ở đâu.** `ItemCard.tsx:14:7`. File nào, dòng nào.

Ba bước, khoảng hai mươi giây, và bạn đã biết: dòng 14 của `ItemCard.tsx` truyền vào một object mà trường `kind` của nó có kiểu `string` thay vì literal union.

Nguyên nhân gốc gần như chắc chắn là ở nơi tạo ra object đó. Nhớ lại mục 7.3: `let kind = 'LOST'` cho ra kiểu `string`, và một object literal không dùng `as const` cũng vậy. Cách sửa đúng là khai báo kiểu ở nguồn — `const item: LostItem = {...}` — chứ không phải ép kiểu ở nơi dùng.

Bốn thông báo lỗi hay gặp nhất, kèm nghĩa thật:

| Mã và thông báo | Nghĩa thật |
|---|---|
| `TS2339: Property 'x' does not exist on type 'Y'` | Gõ sai tên trường, hoặc type `Y` chưa khai báo trường đó |
| `TS2345: Argument of type 'A' is not assignable to parameter of type 'B'` | Truyền sai kiểu vào hàm; đọc `A` và `B` rồi so |
| `TS18048: 'x' is possibly 'undefined'` | Bạn quên xét trường hợp không có giá trị; thêm `if (!x) return` hoặc `?.` |
| `TS2739: Type 'A' is missing the following properties from type 'B': ...` | Thiếu trường; danh sách trường thiếu nằm ngay sau dấu hai chấm |

> **CHẾ ĐỘ HỎNG.** Có một cám dỗ rất mạnh khi gặp lỗi khó: gõ `as any` hoặc thêm dấu `!` vào cuối biểu thức để dập tắt lỗi. Cả hai đều hoạt động, và cả hai đều chuyển lỗi từ compile time sang runtime — tức là từ chỗ bạn thấy ngay sang chỗ người dùng thấy. Dấu hiệu nhận ra bạn đang mắc thói quen này: file có nhiều hơn hai dấu `as any` mà không có comment giải thích. Cách xử lý theo thứ tự: một, tìm nguồn của giá trị và khai báo kiểu ở đó; hai, nếu là dữ liệu bên ngoài thì thêm một schema Zod; ba, nếu thật sự bí thì viết `as unknown as X` kèm comment ghi rõ lý do, để lần sau ai đọc cũng biết đây là chỗ tạm.

---

## 7.16 Tự kiểm tra

Trả lời không nhìn lại sách.

1. TypeScript bắt được họ lỗi nào, và nó **không** bắt được họ lỗi nào?
2. Sau khi compile, `interface LostItem` còn lại gì trong file `.js`? Hệ quả trực tiếp của câu trả lời đó là gì?
3. Vì sao `const kind = 'LOST'` và `let kind = 'LOST'` cho ra hai kiểu khác nhau?
4. Khác biệt giữa `any` và `unknown`, và vì sao dữ liệu từ `res.json()` nên là `unknown`?
5. `description?: string` và `description: string | null` khác nhau thế nào?
6. Vì sao LostLink School dùng literal union thay cho `enum`? Nêu hai lý do.
7. Discriminated union là gì, và trường discriminant phải có tính chất gì?
8. Đoạn `const chuaXet: never = item;` trong nhánh `default` phục vụ việc gì?
9. Viết kiểu của một hàm nhận `LostItem[]` và một chuỗi, trả về `LostItem | undefined`.
10. `Pick<LostItem, 'id' | 'title'>` và `Omit<LostItem, 'id' | 'title'>` cho ra hai type như thế nào?
11. Một schema Zod cho bạn hai thứ. Hai thứ đó là gì, và vì sao việc chúng đến từ cùng một nguồn lại quan trọng?
12. `safeParse` khác `parse` ở chỗ nào?
13. `noUncheckedIndexedAccess` làm gì, và nó bắt được loại bug nào của Chương 6?
14. Trong một lỗi TypeScript sáu dòng thụt dần, bạn đọc dòng nào trước?

**Ba bài làm tay.**

Bài một: chuyển file `hoc-web/lib/loc.js` ở Chương 6 sang TypeScript. Khai báo `interface Item` đủ mười trường, chú thích kiểu cho cả hai hàm, rồi chạy `npx tsc --noEmit` cho tới khi không còn lỗi nào.

Bài hai: viết `claimSchema` bằng Zod cho một yêu cầu nhận đồ, gồm `itemId` (chuỗi không rỗng), `answer` (chuỗi từ 5 tới 500 ký tự), `status` (union sáu giá trị của `ClaimStatus`, mặc định `'PENDING'`), và `createdAt` (chuỗi ISO có offset). Suy ra type bằng `z.infer`. Viết ba lời gọi `safeParse` thử: một hợp lệ, một thiếu trường, một sai kiểu — rồi in ra `error.issues` của hai lần sau.

Bài ba: viết hàm generic `sapXepTheo<T, K extends keyof T>(ds: T[], truong: K, chieu: 'tang' | 'giam'): T[]` trả về mảng mới đã sắp, không sửa mảng gốc. Thử với `items` sắp theo `title` và theo `imageCount`, rồi thử gọi với một tên trường không tồn tại và đọc thông báo lỗi.

---

## 7.17 Prompt cho chương này

### Prompt 1 — Nhờ chuyển một file JavaScript sang TypeScript

```text
# ROLE
Bạn là một TypeScript engineer chuyển đổi code JavaScript sang TypeScript ở chế độ strict.
Bạn không viết lại logic; bạn chỉ thêm type và sửa đúng những chỗ type buộc phải sửa.

# CONTEXT
Dự án LostLink School, thư mục học tập hoc-ts/.
tsconfig.json đang bật: strict, noUncheckedIndexedAccess, noEmit, target ES2022,
moduleResolution bundler. Chưa cài thư viện nào ngoài typescript và tsx.
File JavaScript cần chuyển, hiện đang ở hoc-web/lib/loc.js:

[dán code JavaScript vào đây]

Hình dạng dữ liệu items mà file này xử lý:
id (string), kind ('LOST' | 'FOUND'), title (string), category (string),
color (string), location (string), status ('ACTIVE' | 'MATCHED' | 'RETURNED'),
reportedAt (chuỗi ISO 8601), anh (number), tags (mảng string).

# GOAL
Trả về file .ts tương đương, chạy qua `npx tsc --noEmit` không còn lỗi nào,
và hành vi lúc chạy giống hệt bản JavaScript gốc.

# CONSTRAINTS
- KHÔNG dùng `any` ở bất kỳ đâu.
- KHÔNG dùng `as` để ép kiểu, trừ khi kèm comment giải thích lý do.
- KHÔNG đổi tên hàm, không đổi tên biến, không đổi thứ tự tham số.
- KHÔNG thêm thư viện.
- Giữ nguyên ES module, mọi import phải ghi đuôi .js theo chuẩn ES module.

# RULES
1. Khai báo `interface Item` ở đầu file, đủ mười trường theo mô tả trên.
2. Chú thích kiểu cho mọi tham số và cho kiểu trả về của mọi hàm được export.
3. Không chú thích kiểu cho biến cục bộ mà TypeScript đã suy đúng.
4. Nếu noUncheckedIndexedAccess làm phát sinh lỗi, xử lý bằng kiểm tra thật,
   không dùng dấu chấm than để dập tắt.
5. Ghi đường dẫn file ở dòng comment đầu tiên của khối code.

# OUTPUT
Trả về đúng một khối code ```ts.
Sau khối code, thêm đúng một đoạn tối đa 80 từ liệt kê những chỗ bạn buộc phải sửa logic
và lý do. Nếu không sửa gì thì ghi "Không sửa logic".

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Còn chữ `any` nào trong file không?
- [ ] Còn dấu `!` nào dùng để dập tắt lỗi undefined không?
- [ ] Mọi hàm export đã có kiểu trả về tường minh chưa?
- [ ] Tên hàm và tên tham số có giống hệt bản gốc không?
```

**Vì sao prompt này viết như vậy.** Khối liệt kê cấu hình `tsconfig` trong `# CONTEXT` là phần nhiều người bỏ qua và trả giá ngay. Không có nó, mô hình giả định `strict: false` và trả về code chạy được ở máy nó nhưng đỏ lòm ở máy bạn, vì `noUncheckedIndexedAccess` sinh ra một họ lỗi mà nó chưa từng xét tới. Hai ràng buộc viết hoa — không `any`, không `as` — nhắm đúng hai đường thoát mà mô hình luôn chọn khi gặp khó, và nếu không chặn thì bạn nhận về một file `.ts` không hơn gì file `.js` cũ. Quy tắc số 3 tồn tại vì mô hình có xu hướng chú thích kiểu cho mọi biến, kể cả `const n = 0`, làm code dài gấp rưỡi mà không thêm thông tin nào. Đoạn 80 từ ở cuối `# OUTPUT` quan trọng hơn vẻ ngoài: nó buộc mô hình khai báo những chỗ nó đã âm thầm đổi hành vi, thay vì giấu chúng giữa bốn mươi dòng code.

### Prompt 2 — Nhờ viết một schema Zod cho một ranh giới

```text
# ROLE
Bạn là một engineer chuyên viết validation ở ranh giới hệ thống bằng Zod 4.
Bạn viết schema chặt, thông báo lỗi bằng tiếng Việt, và luôn suy type từ schema
thay vì khai báo interface riêng.

# CONTEXT
Dự án LostLink School — hệ thống báo mất và nhặt được đồ trong trường THPT.
Stack: Next.js 16, TypeScript 5.9 strict, Zod 4, Prisma 7 + PostgreSQL.
Đã có sẵn file hoc-ts/schema/item.ts export lostItemSchema và type LostItem.
Ranh giới cần bảo vệ: [mô tả rõ, ví dụ "form gửi yêu cầu nhận lại đồ" hoặc
"response từ API tra cứu mã QR"].

Các trường và luật nghiệp vụ:
[liệt kê từng trường: tên, kiểu, bắt buộc hay không, giới hạn, giá trị mặc định]

# GOAL
Viết một file schema dùng được ở cả ba nơi: Server Action kiểm tra dữ liệu gửi lên,
form phía trình duyệt hiện lỗi, và test dựng dữ liệu giả.

# CONSTRAINTS
- Zod 4, cú pháp mới; KHÔNG dùng z.string().datetime() đã bị thay bằng z.iso.datetime().
- KHÔNG khai báo interface hay type thủ công; mọi type phải đến từ z.infer.
- Mọi thông báo lỗi viết bằng tiếng Việt, ngắn, nói rõ phải làm gì.
- KHÔNG dùng z.any() và z.unknown() cho bất kỳ trường nào.
- Danh sách giá trị cố định phải khai báo bằng mảng `as const` rồi đưa vào z.enum.

# RULES
1. Export schema, export type suy ra từ nó, và export cả mảng hằng dùng cho z.enum.
2. Mọi chuỗi do người dùng nhập phải có .trim() trước khi kiểm tra độ dài.
3. Trường tuỳ chọn dùng .optional(); trường luôn có mà giá trị rỗng dùng .nullable().
   Nói rõ trong comment vì sao chọn cái nào ở từng trường có nghi ngờ.
4. Kèm một schema dẫn xuất cho form tạo mới, dùng .omit() chứ không viết lại.
5. Ghi đường dẫn file ở dòng comment đầu tiên.

# OUTPUT
Trả về hai khối code ```ts:
  khối 1 — file schema;
  khối 2 — ba lời gọi safeParse thử nghiệm: một hợp lệ, một thiếu trường bắt buộc,
  một sai kiểu, mỗi lời gọi kèm comment ghi kết quả mong đợi.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có interface hay type nào được khai báo thủ công không?
- [ ] Mọi thông báo lỗi đã bằng tiếng Việt chưa?
- [ ] Schema form tạo mới có được dẫn xuất bằng .omit() không, hay bị viết lại?
- [ ] Ba lời gọi thử có thật sự phủ ba trường hợp khác nhau không?
```

**Vì sao prompt này viết như vậy.** Dòng ràng buộc về `z.iso.datetime()` là loại chi tiết chỉ người đã vấp mới nghĩ ra viết vào: Zod 4 đổi cú pháp so với Zod 3, và mô hình được huấn luyện trên rất nhiều code Zod 3 nên mặc định trả về cú pháp cũ. Nêu rõ phiên bản trong `# CONTEXT` là chưa đủ, phải chỉ đích danh cái cần tránh. Ràng buộc "không khai báo interface thủ công" bảo vệ đúng luận điểm trung tâm của mục 7.13 — một nguồn sự thật duy nhất — vì mô hình rất hay lịch sự thêm một `interface` bên cạnh schema cho "dễ đọc", và thế là bạn có hai thứ sẽ lệch nhau. Quy tắc số 3 buộc mô hình nói ra lý do chọn giữa `.optional()` và `.nullable()`, một quyết định nhỏ nhưng ảnh hưởng tới cả cột trong database ở Chương 13. Ba lời gọi `safeParse` ở `# OUTPUT` biến câu trả lời thành thứ chạy thử được ngay, thay vì thứ bạn phải tin.

### Prompt 3 — Nhờ giải mã một lỗi TypeScript dài

```text
# ROLE
Bạn là một engineer đọc lỗi TypeScript giúp người mới học. Bạn giải thích lỗi bằng cách
đọc từ dòng thụt sâu nhất trở lên, và bạn luôn phân biệt sửa từ nguồn với dập tắt lỗi.

# CONTEXT
Tôi đang học Chương 7 của cuốn "Dựng LostLink School từ số không".
Tôi đã học: kiểu cơ bản, interface, type, union, literal union, narrowing,
optional/readonly, generic cơ bản, utility type, as const, Zod.
Tôi CHƯA học: React, JSX, decorator, class, module augmentation, conditional type.
tsconfig đang bật strict và noUncheckedIndexedAccess.

Thông báo lỗi đầy đủ, chép nguyên từ terminal:
[dán toàn bộ lỗi, giữ nguyên phần thụt đầu dòng]

Code ở đúng dòng bị báo lỗi và khoảng 15 dòng xung quanh:
[dán code]

Khai báo của mọi type xuất hiện trong thông báo lỗi:
[dán interface/type liên quan]

# GOAL
Hiểu chính xác lỗi này nói gì, vì sao nó xảy ra, và sửa ở đâu là sửa từ nguồn.

# CONSTRAINTS
- Không dùng khái niệm nào trong danh sách "CHƯA học".
- Không đề xuất `as any`, `as unknown as X`, hay dấu `!` làm cách sửa chính.
- Không đề xuất tắt bất kỳ cờ nào trong tsconfig.
- Không viết lại toàn bộ file.

# RULES
1. Dịch dòng thụt sâu nhất của thông báo lỗi sang tiếng Việt đời thường, một câu.
2. Đi ngược lên từng dòng, nói mỗi dòng thêm thông tin gì. Không quá 5 dòng.
3. Nêu nguyên nhân gốc: giá trị sai kiểu này được tạo ra ở đâu.
4. Đưa ra hai cách sửa: cách sửa từ nguồn và cách vá tại chỗ. Nói rõ nên chọn cái nào
   và trong hoàn cảnh nào cái còn lại mới chấp nhận được.
5. Mọi khối code ghi đường dẫn file ở dòng comment đầu tiên.

# OUTPUT
Bốn phần có tiêu đề: LỖI NÓI GÌ / VÌ SAO XẢY RA / SỬA TỪ NGUỒN / VÁ TẠM.
Tổng cộng không quá 450 từ. Code trong khối ```ts. Không kèm lời chào.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đã bắt đầu từ dòng thụt sâu nhất, không phải dòng đầu tiên?
- [ ] Có nêu được chỗ giá trị sai kiểu được tạo ra không, hay chỉ nói chỗ nó bị dùng?
- [ ] Cách sửa chính có chứa `as any` hoặc `!` không?
- [ ] Đã tránh hết danh sách "CHƯA học" chưa?
```

**Vì sao prompt này viết như vậy.** Ba khối dữ liệu bắt buộc — thông báo lỗi nguyên vẹn, code xung quanh, và khai báo của mọi type xuất hiện trong lỗi — là bộ ba tối thiểu. Thiếu khối thứ ba là lỗi phổ biến nhất: người ta dán lỗi nhắc tới `LostItem` nhưng không dán định nghĩa `LostItem`, và mô hình buộc phải tưởng tượng ra một định nghĩa rồi trả lời dựa trên thứ nó tự bịa. Câu "giữ nguyên phần thụt đầu dòng" nghe vụn vặt nhưng chính cấu trúc thụt ấy mang thông tin về thứ tự suy luận; dán vào mất thụt là mất luôn manh mối. Ràng buộc cấm `as any` và cấm tắt cờ tsconfig chặn hai lối tắt mà mô hình gợi ý rất thường xuyên và đều biến một lỗi compile time thành một lỗi runtime. Quy tắc số 4 — bắt đưa ra cả hai cách sửa rồi nói rõ nên chọn cái nào — dạy bạn thứ có giá trị lâu dài hơn cả bản sửa: cách tự cân nhắc giữa nhanh và đúng.

---

## 7.18 Nếu bị kẹt

**`Cannot find module './abc.js' or its corresponding type declarations`.** Trong ES module, đường dẫn import phải ghi đuôi. Viết `from './schema/item.js'` chứ không phải `'./schema/item'`, kể cả khi file thật là `.ts`. Nghe ngược đời nhưng đó là chuẩn: bạn ghi đường dẫn của file **sau khi compile**.

**`Parameter 'x' implicitly has an 'any' type`.** Cờ `noImplicitAny` trong `strict` đang làm việc. Thêm chú thích kiểu cho tham số đó. Nếu bạn không biết nó là kiểu gì, đó chính là câu hỏi bạn cần trả lời trước khi viết tiếp.

**`Object is possibly 'undefined'` ở một chỗ bạn chắc chắn có giá trị.** Thường do `noUncheckedIndexedAccess` khi bạn truy cập `ds[0]`, hoặc do `find` trả về `undefined`. Sửa bằng một câu `if` chặn sớm, hoặc bằng `?.`. Đừng dùng dấu `!` — nó chỉ giấu lỗi đi.

**`Type 'string' is not assignable to type '"LOST" | "FOUND"'`.** Giá trị của bạn có kiểu `string` rộng vì được tạo bởi `let` hoặc bởi một object literal không chú thích. Sửa ở nguồn: chú thích kiểu cho biến chứa nó, hoặc thêm `as const`.

**Chạy `npx tsc --noEmit` báo hàng trăm lỗi trong `node_modules`.** Thêm `"skipLibCheck": true` vào `compilerOptions`.

**VS Code báo lỗi nhưng `tsc` thì không, hoặc ngược lại.** Hai bên đang dùng hai phiên bản TypeScript khác nhau. Trong VS Code nhấn `Ctrl` + `Shift` + `P`, gõ `TypeScript: Select TypeScript Version`, chọn `Use Workspace Version`.

**Zod báo lỗi nhưng bạn không biết trường nào.** Đừng in cả `kq.error`. In `kq.error.issues` và duyệt qua nó, mỗi phần tử có `path` và `message` — `console.error(loi.path.join('.'), loi.message)` cho bạn đúng tên trường.

**Lỗi quá dài, đọc không nổi.** Áp dụng đúng ba bước ở mục 7.15: dòng cuối nói vấn đề gì, dòng ngay trên nói trường nào, dòng đầu nói ở đâu. Nếu vẫn không ra, tạo một file mới ba dòng tái hiện đúng lỗi đó với dữ liệu cứng. Lỗi trong ba dòng bao giờ cũng dễ đọc hơn lỗi trong bốn mươi dòng.

Chương sau bắt đầu dựng giao diện thật bằng React, và mọi component bạn viết từ đó trở đi đều có type. Hai chương vừa rồi là nền cho toàn bộ phần còn lại của cuốn sách — nếu còn chỗ nào mờ, quay lại đọc mục đó một lần nữa trước khi đi tiếp sẽ tiết kiệm hơn nhiều so với đọc tiếp rồi quay lại sau.

# Chương 19 — Seed dữ liệu: dựng một trường học giả để nhìn thấy hệ thống thật

> **Sau chương này bạn làm được gì**
> - Nói được vì sao một database rỗng khiến bạn không đánh giá được bất cứ thứ gì mình vừa viết
> - Đọc hiểu toàn bộ `prisma/seed.ts`: 30 vị trí, 12 lớp, 24 người dùng, 29 tin viết tay và khoảng 33 tin sinh máy
> - Chỉ ra năm cặp mất–nhặt được cài sẵn trong dữ liệu, và nói được mỗi cặp được dựng để kiểm tra thành phần nào của matching engine
> - Giải thích vì sao seed không import được `engine.ts`, và gọi thẳng `score.ts` thay vào đó
> - Vẽ ảnh minh hoạ bằng code: dựng chuỗi SVG rồi cho `sharp` chuyển thành PNG, và nói được vì sao không bật `dangerouslyAllowSVG`
> - Viết một hàm random có hạt giống, để cùng một tin luôn cho ra cùng một ảnh qua mọi lần seed
> - Chạy `npm run db:seed`, đọc từng dòng output, và biết dòng nào cho biết seed đã thành công
>
> **Bạn cần có trước:** Chương 18 (database chạy được, migration đã áp dụng, `npx prisma studio` mở được), Chương 13 (`src/lib/text-vi.ts`), Chương 16 (bộ chấm điểm `score.ts`).   **Thời gian ước lượng:** 180 phút

Có một khoảnh khắc mà gần như ai học lập trình web cũng đi qua, và gần như ai cũng nản ở đó. Bạn vừa viết xong trang danh sách. Code không lỗi. Bạn mở trình duyệt, và nhận về một khoảng trắng có đúng một dòng chữ nhỏ ở giữa: *Chưa có tin nào.*

Trang ấy đúng về mặt kỹ thuật. Nó cũng vô dụng về mặt đánh giá. Bạn không biết card có bị vỡ layout khi tên món đồ dài không. Không biết ba mươi tấm ảnh xếp cạnh nhau thì trang có nặng không. Không biết bộ lọc theo màu có chạy không, vì chẳng có gì để lọc. Không biết matching engine — thứ bạn vừa viết mất hai buổi — chấm ra điểm bao nhiêu, vì không có cặp nào để chấm. Và nếu tối nay có người hỏi "cho xem thử đi", bạn không có gì để cho xem.

Bác bảo vệ trong Chương 18 nếu vừa nhận cuốn sổ mới toanh thì cũng ở tình cảnh y hệt. Cuốn sổ trắng tinh không nói được gì về việc bốn cột kia có đủ không, về chuyện ngày nào trong tuần nhiều đồ thất lạc nhất, về chuyện có cần thêm cột "đã trả cho ai" hay không. Phải có vài chục dòng đã ghi thì mới thấy.

Chương này viết ra vài chục dòng ấy. Kết thúc chương, gõ một lệnh là bạn có một ngôi trường đầy đủ: ba mươi phòng có toạ độ trên bản đồ, mười hai lớp, hai mươi tư người dùng với mật khẩu đăng nhập được, hơn sáu mươi tin trải trên hai tháng, ảnh minh hoạ cho từng tin, và năm cặp mất–nhặt được cài sẵn để matching engine tìm ra. Từ đây trở đi, mọi chương sau đều làm việc trên dữ liệu này.

---

## 19.1 Seed không phải chuyện phụ

Từ `seed` trong ngành nghĩa là gieo hạt — nạp một mớ dữ liệu ban đầu vào database trống. Nhiều hướng dẫn xếp nó vào mục "tuỳ chọn, làm sau cũng được". Với một dự án học nghiêm túc thì ngược lại: seed là thứ quyết định bạn có nhìn thấy sản phẩm của mình hay không.

**Không có dữ liệu thì không nhìn thấy giao diện thật.** Một card hiển thị món đồ trông rất ổn khi bạn viết nó với dữ liệu giả gõ tay: tên hai chữ, mô tả một dòng. Đưa vào tên thật — "Máy tính Casio FX-580VN X" — cộng mô tả hai câu, cộng ảnh 1200×900, cộng một badge trạng thái, thì mới lộ ra chữ tràn ra ngoài viền, ảnh bị méo tỉ lệ, và hàng badge xuống dòng xấu trên màn hình điện thoại. Những lỗi đó không có cách nào phát hiện bằng cách nhìn code.

**Không có dữ liệu thì không đo được engine.** Matching engine của LostLink chấm điểm sáu thành phần và trả về một con số từ 0 tới 1. Con số ấy chỉ có nghĩa khi bạn so được: cặp máy tính Casio phải ăn điểm cao hơn hẳn cặp "bình nước xanh" với "cặp sách xám". Muốn so thì phải có cả hai cặp trong database. Chương 16 viết bộ chấm điểm, nhưng phải tới chương này bạn mới biết nó chấm đúng hay sai trên dữ liệu giống thật.

**Không có dữ liệu thì không demo được.** Đây là lý do thực dụng nhất và cũng hay bị coi nhẹ nhất. Một sản phẩm học sinh làm ra thường được đánh giá trong mười phút: thầy cô mở lên, bấm vài nút, xem có gì. Nếu mười phút ấy diễn ra trên một database rỗng, mọi công sức của bốn mươi chương trước không được nhìn thấy.

Còn một lý do thứ tư, ít hiển nhiên hơn: **seed là dữ liệu tái lập được**. Bạn xoá database, chạy lại một lệnh, và có lại đúng ngôi trường ấy. Nhờ vậy khi một bài test thất bại, bạn biết chắc nó thất bại vì code chứ không phải vì hôm qua bạn lỡ tay xoá mất một vị trí. Với dữ liệu gõ tay thì mỗi lần dựng lại là một ngôi trường khác.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một cửa hàng vừa sơn xong, kệ đã lắp, đèn đã sáng, nhưng chưa có món hàng nào. Chủ cửa hàng nhìn vào không biết kệ cao thế có với tới không, lối đi giữa hai dãy có đủ rộng cho hai người tránh nhau không, và biển giá dán ở đâu thì khách đọc được. Phải bày hàng lên mới biết. Seed là buổi bày hàng ấy — chỉ khác là món hàng do chính bạn nghĩ ra, và bày lại từ đầu chỉ mất ba mươi giây.

---

## 19.2 Đọc phần đầu `seed.ts`: những quyết định nằm ngay trong tám dòng import

Mở `prisma/seed.ts`. Ba mươi dòng đầu tiên đã chứa hai quyết định kỹ thuật đáng nói.

```ts
// prisma/seed.ts
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import type {
  Category,
  ColorTag,
  ItemKind,
  LocationType,
  StorageState,
} from '../src/generated/prisma/enums.ts'
import { scoreMatch } from '../src/server/matching/score.ts'
// Dung THANG cac ham that trong `src/lib/text-vi.ts`, khong chep lai.
// Ban dau seed co mot ban sao rut gon cua file nay; hai ban da bat dau troi xa
// nhau (ban chep khong co synonym), va seed sinh ra du lieu khac voi du lieu
// ma ung dung that sinh ra — dung kieu sai lam matching engine trong "kem hon
// thuc te" ma khong ai biet vi sao.
import { keywordList, toSearchText } from '../src/lib/text-vi.ts'
import { generateSeedImage } from './seed-images.ts'
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const db = new PrismaClient({ adapter })

// Doc thang tu env thay vi import `server-rules.ts`: file do co
// `import 'server-only'` nen chay duoi tsx se nem loi.
const MIN_SCORE = Number(process.env.MATCH_MIN_SCORE ?? 0.42)
```

Dòng 1 nạp `.env`. Seed chạy bằng `tsx` — một trình chạy TypeScript trực tiếp, không qua bước build — chứ không chạy bên trong Next.js, nên không có ai nạp biến môi trường hộ nó. Thiếu dòng này thì `process.env.DATABASE_URL` là `undefined` và Prisma báo lỗi kết nối, còn thông báo lỗi thì không hề nhắc tới `.env`.

Các dòng import đường dẫn tương đối kèm đuôi `.ts` (`'../src/lib/text-vi.ts'`) chứ không dùng alias `@/lib/text-vi` như code trong `src/`. Lý do: alias là một quy ước do `tsconfig.json` và bundler của Next.js dịch ra; `tsx` chạy ngoài bundler nên không biết `@/` là gì. Ai chép nguyên dòng import từ `src/` sang seed sẽ gặp `Cannot find module '@/lib/text-vi'` ngay lập tức.

Hai dòng tạo client thì giống hệt `src/server/db.ts` ở Chương 18: Prisma 7 không còn engine binary mặc định, nên phải truyền adapter vào constructor.

Dòng cuối là quyết định thứ hai, và cũng là câu trả lời cho một câu hỏi tự nhiên: vì sao seed đọc thẳng `process.env.MATCH_MIN_SCORE` trong khi dự án đã có sẵn một file cấu hình cho đúng giá trị đó?

```ts
// src/config/server-rules.ts
import 'server-only'

export const serverRules = {
  /** Điểm tối thiểu để hệ thống dám gợi ý một cặp ghép nối. */
  matchMinScore: Number(process.env.MATCH_MIN_SCORE ?? 0.42),
  /** Số gợi ý tối đa lưu cho mỗi tin. Nhiều hơn thế chỉ làm người dùng rối. */
  matchMaxSuggestions: Number(process.env.MATCH_MAX_SUGGESTIONS ?? 8),
} as const
```

`server-only` là một package rất nhỏ có đúng một tác dụng: nếu file chứa nó bị kéo vào bundle của client, quá trình build thất bại kèm thông báo rõ ràng. Cơ chế ấy bảo vệ bạn khỏi việc vô tình gửi mã bí mật xuống trình duyệt. Cái giá là gói này cũng từ chối chạy ở mọi nơi không phải bundler của Next — kể cả `tsx`. Seed import nó là seed hỏng.

Cách xử lý ở đây là chép lại đúng một dòng biểu thức thay vì kéo cả file vào. Chép code là thứ chương này sẽ chỉ trích ở mục sau, nên phải nói cho công bằng: chép **một biểu thức đọc env** khác hẳn chép **một thuật toán**. Biểu thức kia có một hành vi duy nhất, không có nhánh rẽ, và nếu ai đó đổi giá trị mặc định ở `server-rules.ts` mà quên seed thì hậu quả chỉ là seed dùng ngưỡng khác — nhìn ra ngay ở output. Thuật toán tách token tiếng Việt thì không có tính chất nào trong ba tính chất đó.

---

## 19.3 Câu chuyện thật: hai bản `text-vi` trôi xa nhau

Khối comment dài nhất trong phần import không nói về kỹ thuật. Nó ghi lại một lỗi đã xảy ra.

Bản `seed.ts` đầu tiên không import `src/lib/text-vi.ts`. Nó có một bản sao rút gọn nằm ngay trong file: một hàm bỏ dấu tiếng Việt, một hàm tách chuỗi thành token, đủ để điền hai column `searchText` và `keywords` cho mỗi tin. Lựa chọn ấy có lý do nghe rất hợp lý lúc đó — seed là script phụ, không nên phụ thuộc vào code ứng dụng, và bản rút gọn ngắn hơn hai mươi dòng.

Vài ngày sau, `src/lib/text-vi.ts` được bổ sung bảng synonym: "bình nước" và "bình giữ nhiệt" cho ra cùng một token, "máy tính" đứng cạnh "casio" thì hiểu là máy tính cầm tay chứ không phải laptop. Đó là bước quan trọng nhất của pipeline xử lý tiếng Việt, vì người mất đồ và người nhặt được đồ gần như không bao giờ gọi cùng một món bằng cùng một chữ.

Bản sao trong seed không được sửa theo. Không ai cố ý bỏ quên — chỉ là khi sửa `text-vi.ts` thì không có gì nhắc rằng có một bản thứ hai ở chỗ khác.

Hậu quả không hiện ra dưới dạng lỗi. Không có exception, không có test đỏ, không có cảnh báo lúc build. Nó hiện ra dưới dạng một cảm giác sai: engine chạy trên dữ liệu seed cho ra điểm thấp hơn hẳn kỳ vọng, và cặp "bình nước xanh" ↔ "bình giữ nhiệt xanh dương" — cặp được dựng riêng để chứng minh synonym có tác dụng — lại chỉ được chấm bằng những cặp thường. Suốt một buổi, nghi ngờ đổ hết lên `score.ts`: chắc trọng số keyword đặt sai, chắc hàm coverage tính nhầm.

Sự thật là `score.ts` không sai. Dữ liệu trong database sai. Column `keywords` của mọi tin do seed tạo ra được sinh bằng bản rút gọn không có synonym, còn tin do ứng dụng thật tạo ra thì sinh bằng bản đầy đủ. Hai loại dữ liệu nằm chung một table, nhìn giống hệt nhau trong Prisma Studio, và cư xử khác nhau.

> **CHẾ ĐỘ HỎNG.** Kiểu hỏng này có tên: dữ liệu dẫn xuất được sinh bằng hai đoạn code khác nhau. Dấu hiệu nhận ra: một hàm chạy đúng trong test đơn vị nhưng cho kết quả lạ trên dữ liệu thật; hoặc hai bản ghi trông y hệt nhau lại được xử lý khác nhau. Thứ tự dò: (1) tìm xem column dẫn xuất đó được ghi ở những chỗ nào — `grep -rn "keywords:" src/ prisma/`; (2) nếu có nhiều hơn một chỗ tính ra giá trị, đó gần như chắc chắn là nguyên nhân; (3) sửa bằng cách để **một** hàm duy nhất chịu trách nhiệm, mọi chỗ khác import nó. Đừng sửa bằng cách đồng bộ hai bản sao — chúng sẽ lại trôi xa nhau.

Cách sửa nằm gọn trong một dòng: xoá bản sao, `import { keywordList, toSearchText } from '../src/lib/text-vi.ts'`. Từ lúc đó, sửa `text-vi.ts` là sửa cho cả ứng dụng lẫn seed, và không thể sửa một nửa.

Bài học chung hơn: **dữ liệu seed phải được sinh ra bằng đúng đoạn code mà ứng dụng thật dùng.** Nếu không, seed không còn là bản mô phỏng của hệ thống nữa — nó là một hệ thống thứ hai với luật riêng, và mọi kết luận rút ra từ nó đều đáng ngờ.

> **TỪ HỆ THỐNG THẬT.** Comment ghi lại lỗi này nằm ngay phía trên dòng import ở `prisma/seed.ts`, không nằm trong tài liệu riêng. Vị trí ấy có tính toán: người tiếp theo bị cám dỗ chép lại `text-vi` vào seed sẽ đọc thấy nó đúng lúc đang định làm việc đó. Một ghi chú nằm trong `docs/` thì không ai đọc vào đúng khoảnh khắc cần đọc.

---

## 19.4 Dữ liệu nguồn: ngôi trường được mô tả bằng bốn mảng

Phần giữa `seed.ts` là bốn mảng hằng mô tả ngôi trường. Chúng chiếm phần lớn số dòng của file nhưng gần như không có logic — cứ đọc lướt qua là hiểu.

`LOCATIONS` có **30 phần tử**, mỗi phần tử là một vị trí trong trường:

```ts
// prisma/seed.ts
const LOCATIONS: LocationSeed[] = [
  {
    code: 'A101',
    name: 'Phòng A101',
    type: 'CLASSROOM',
    building: 'A',
    floor: 1,
    mapX: 18,
    mapY: 26,
  },
  // …
  {
    code: 'AHL1',
    name: 'Hành lang tầng 1 toà A',
    type: 'CORRIDOR',
    building: 'A',
    floor: 1,
    mapX: 24,
    mapY: 31,
    hotspot: true,
  },
```

`mapX` và `mapY` là toạ độ phần trăm trên bản đồ SVG của Chương 35 — 0 là mép trái/mép trên, 100 là mép phải/mép dưới. Chọn hệ phần trăm thay vì pixel để bản đồ co giãn theo màn hình mà không phải tính lại gì.

`building` và `floor` không chỉ để hiển thị. Bộ chấm điểm dùng chúng cho thành phần `location`: hai vị trí cùng toà, cùng tầng thì gần nhau hơn hai vị trí cùng toà khác tầng. Vì vậy khi thêm vị trí mới, bỏ trống hai field này là làm yếu engine chứ không chỉ làm xấu giao diện.

`hotspot: true` đánh dấu những chỗ hay mất đồ — hành lang, căn tin, sân trường, nhà xe. Heatmap ở Chương 35 đọc cờ này.

`CLASSES` có 12 lớp trải đều ba khối 10, 11, 12. `STUDENT_NAMES` có 20 tên tiếng Việt đầy đủ họ–đệm–tên, cố ý chọn nhiều họ khác nhau và nhiều tên có dấu để kiểm tra chỗ nào trong giao diện bị vỡ vì chữ có dấu, và để `locale` tiếng Việt đã cấu hình ở Chương 18 có thứ để sắp xếp.

Cộng thêm ba tài khoản nhân sự và một tài khoản demo, tổng là **24 người dùng**:

```ts
// prisma/seed.ts
  console.log('› Tạo người dùng…')
  const password = await bcrypt.hash('lostlink123', 12)

  const admin = await db.user.create({
    data: {
      name: 'Nguyễn Văn Mạnh',
      email: 'admin@lostlink.school',
      passwordHash: password,
      role: 'ADMIN',
      points: 0,
    },
    select: { id: true },
  })
```

Chú ý `bcrypt.hash` được gọi **một lần** rồi dùng lại chuỗi kết quả cho cả 24 tài khoản. Băm mật khẩu với cost 12 mất khoảng một phần tư giây mỗi lần — con số ấy là cố ý, Chương 20 sẽ nói kỹ. Gọi 24 lần là thêm sáu giây vào mỗi lần seed mà không đổi lấy gì, vì mọi tài khoản đều dùng chung mật khẩu `lostlink123`. Trên hệ thống thật thì ngược lại: mỗi người một hash riêng, và hai người trùng mật khẩu vẫn phải ra hai chuỗi khác nhau.

`BADGES` có 8 huy hiệu, mỗi cái gồm `metric` (đo theo cái gì) và `threshold` (mốc để đạt). Ba metric: `found_count`, `returned_count`, `points`. Cấu trúc dữ liệu này để phần gán huy hiệu ở cuối `main()` viết được thành một vòng lặp chung thay vì tám câu `if`.

> **DỪNG LẠI VÀ THỬ.** Mở `prisma/seed.ts`, tìm mảng `LOCATIONS`, và thêm một vị trí mới mô tả đúng một chỗ trong trường bạn — phòng thí nghiệm, sân sau, chỗ để xe đạp. Đặt `code` viết hoa không dấu, `mapX`/`mapY` cứ đoán một cặp số trong khoảng 0–100. Chạy `npm run db:seed`, rồi mở `npx prisma studio` xem table `locations` đã có dòng mới chưa. Năm phút, và bạn sẽ nhớ cấu trúc file này lâu hơn đọc mười lần.

---

## 19.5 Năm cặp mất–nhặt được thiết kế sẵn

Mảng `ITEMS` có **29 phần tử**. Chín phần tử đầu không phải chín tin độc lập — chúng là năm cặp, mỗi cặp gồm một tin `LOST` và một tin `FOUND` mô tả cùng một món đồ, được viết ra để matching engine tìm thấy nhau.

Năm cặp này là xương sống của phần còn lại cuốn sách. Chương 16 dùng chúng làm ví dụ chấm điểm, Chương 25 dùng chúng để chụp màn hình trang gợi ý, Chương 30 dùng cặp thứ tư để minh hoạ luồng claim với đồ nhạy cảm. Vì vậy chúng không được viết ngẫu nhiên: mỗi cặp nhắm vào một thành phần khác nhau của điểm số.

Nhắc lại sáu thành phần và trọng số của chúng, lấy từ `src/config/site.ts`:

```ts
// src/config/site.ts
/** Trọng số của sáu thành phần điểm ghép nối. Tổng đúng bằng 1. */
export const MATCH_WEIGHTS = {
  category: 0.22,
  color: 0.13,
  keyword: 0.3,
  location: 0.15,
  time: 0.12,
  brand: 0.08,
} as const
```

**Cặp 1 — máy tính Casio.** Đây là cặp "mọi thành phần đều ăn điểm", dùng làm mốc trên cho cả hệ thống.

```ts
// prisma/seed.ts
  // Cặp 1 — máy tính Casio, khớp rất cao
  {
    kind: 'LOST',
    title: 'Máy tính Casio FX-580VN X',
    description:
      'Em để quên máy tính trên bàn cuối lớp sau tiết Toán. Máy màu đen, có dán sticker 12A1 ở mặt sau.',
    marks: 'Sticker "12A1" mặt sau, góc phải bị xước',
    category: 'CALCULATOR',
    color: 'BLACK',
    brand: 'Casio',
    location: 'A203',
    daysAgo: 6,
    hour: 10,
  },
  {
    kind: 'FOUND',
    title: 'Máy tính cầm tay Casio có sticker',
    description:
      'Nhặt được một cái máy tính Casio màu đen ở hành lang tầng 2 toà A, mặt sau có dán sticker ghi 12A1.',
    marks: 'Có sticker lớp 12A1',
    category: 'CALCULATOR',
    color: 'BLACK',
    brand: 'Casio FX-580VN X',
    location: 'AHL2',
    daysAgo: 6,
    hour: 12,
    storage: 'AT_OFFICE',
  },
```

Cùng `category`, cùng `color`, cùng `brand` (một bên ghi `Casio`, bên kia ghi `Casio FX-580VN X` — cố ý lệch, để kiểm tra rằng thành phần brand chấp nhận quan hệ chứa nhau chứ không đòi bằng nhau tuyệt đối). Chuỗi `12A1` xuất hiện ở cả hai mô tả, và đó là loại token quý nhất với engine: nó hiếm, nên trùng nó gần như chắc chắn không phải trùng ngẫu nhiên. Vị trí `A203` và `AHL2` là hai chỗ khác nhau nhưng cùng toà A cùng tầng 2 — hành lang ngay ngoài cửa phòng học. Thời gian: mất lúc 10 giờ, nhặt được lúc 12 giờ **cùng ngày**, đúng chiều nhân quả mà thành phần `time` mong đợi.

**Cặp 2 — bình nước.** Cặp này tồn tại để chứng minh bảng synonym có tác dụng, và nó chính là cặp đã lộ ra lỗi ở Mục 19.3.

```ts
// prisma/seed.ts
  // Cặp 2 — bình giữ nhiệt, khớp qua synonym
  {
    kind: 'LOST',
    title: 'Bình nước màu xanh',
    description:
      'Mình để quên bình nước ở căn tin lúc ăn trưa. Bình màu xanh dương, có dán hình con mèo.',
    marks: 'Hình dán con mèo trắng ở thân bình',
    category: 'BOTTLE',
    color: 'BLUE',
    location: 'CT',
    daysAgo: 4,
    hour: 12,
  },
  {
    kind: 'FOUND',
    title: 'Bình giữ nhiệt xanh dương có sticker con mèo',
    description:
      'Thấy một bình giữ nhiệt màu xanh để trên bàn căn tin từ trưa tới chiều không ai lấy. Trên bình có sticker con mèo.',
    category: 'BOTTLE',
    color: 'BLUE',
    brand: 'Lock&Lock',
    location: 'CT',
    daysAgo: 4,
    hour: 16,
    storage: 'AT_OFFICE',
  },
```

Người mất viết "bình nước" và "hình dán"; người nhặt viết "bình giữ nhiệt" và "sticker". Không có một từ chỉ đồ vật nào trùng nhau theo nghĩa đen. Nếu engine chỉ so token thô, cặp này rơi xuống mức không được gợi ý. Nhờ bảng synonym trong `text-vi.ts`, cả hai cụm quy về cùng một token, và điểm keyword lên đúng mức nó đáng được.

Cặp này còn có một tính chất đáng giá thứ hai: bên `LOST` không có `brand`, bên `FOUND` có `Lock&Lock`. Thành phần brand vì vậy **không chấm được**, và trọng số 0,08 của nó được chia lại cho năm thành phần còn lại thay vì tính 0. Không có cơ chế chia lại đó, người mất đồ viết mô tả sơ sài sẽ bị phạt hai lần — một lần vì thiếu thông tin, một lần nữa vì điểm bị kéo xuống.

**Cặp 3 — áo khoác.** Cặp duy nhất đã kết thúc.

```ts
// prisma/seed.ts
  // Cặp 3 — áo khoác, đã trả xong
  {
    kind: 'LOST',
    title: 'Áo khoác đồng phục màu đen',
    description:
      'Em bỏ quên áo khoác ở thư viện chiều thứ Tư. Áo đen, thêu tên trường trước ngực, túi trái có bút bi.',
    marks: 'Thêu tên trường, túi trái có bút',
    category: 'CLOTHING',
    color: 'BLACK',
    location: 'TV',
    daysAgo: 21,
    hour: 15,
    returned: true,
  },
```

Cờ `returned: true` khiến vòng lặp tạo item đặt `status: 'RETURNED'` và điền `resolvedAt`. Nhờ vậy dữ liệu seed có ít nhất một câu chuyện trọn vẹn từ đầu đến cuối, và ba chỗ trong hệ thống mới có gì để hiển thị: bảng vàng ở Chương 38, biểu đồ tỉ lệ tìm lại được ở Chương 36, và trang chi tiết ở trạng thái đã đóng. Không có cặp này, mọi con số "đã trả lại" trên toàn hệ thống đều bằng 0, và bạn sẽ không phân biệt được "chưa có ai trả" với "chỗ hiển thị bị hỏng".

`daysAgo: 21` đặt cặp này lùi ba tuần, để trục thời gian của biểu đồ không dồn hết vào một tuần gần đây.

**Cặp 4 — thẻ học sinh.** Cặp này nhắm vào luồng đồ nhạy cảm.

```ts
// prisma/seed.ts
  // Cặp 4 — thẻ học sinh
  {
    kind: 'LOST',
    title: 'Thẻ học sinh lớp 11C3',
    description: 'Mất thẻ học sinh khi đi qua nhà xe. Thẻ có ảnh và tên mình, đeo dây màu đỏ.',
    category: 'CARD_ID',
    color: 'RED',
    location: 'NX',
    daysAgo: 3,
    hour: 17,
  },
```

Điểm mấu chốt nằm ở `category: 'CARD_ID'`, vì vòng lặp tạo item có dòng này:

```ts
// prisma/seed.ts
        isSensitive: seed.category === 'CARD_ID' || seed.category === 'WALLET',
```

Thẻ học sinh và ví là hai loại đồ mà đăng công khai đầy đủ thông tin sẽ gây hại: thẻ có ảnh và tên thật, ví có giấy tờ. Cờ `isSensitive` bật lên khiến hệ thống ẩn bớt chi tiết với người lạ và siết luồng xác minh. Có cặp này trong seed nghĩa là bạn kiểm tra được cơ chế ấy ngay, thay vì phải tự tạo tin nhạy cảm bằng tay mỗi lần muốn thử.

Cặp thứ tư cũng là cặp có `location` trùng nhau tuyệt đối (`NX` — nhà xe) và cách nhau đúng một giờ. Nó cho bạn một mốc so sánh sạch: khi hai bên cùng chỗ cùng lúc thì thành phần `location` và `time` phải chạm gần mức tối đa.

**Cặp 5 — tai nghe.** Cặp này kiểm tra `distinguishingMarks` và luồng người nhặt tự giữ đồ.

```ts
// prisma/seed.ts
  // Cặp 5 — tai nghe
  {
    kind: 'LOST',
    title: 'Tai nghe không dây màu trắng',
    description:
      'Rơi hộp tai nghe ở sân trường lúc tập thể dục. Hộp màu trắng, nắp có vết xước dài.',
    marks: 'Vết xước dài ở nắp hộp',
    category: 'ELECTRONICS',
    color: 'WHITE',
    brand: 'Soundcore',
    location: 'SAN',
    daysAgo: 9,
    hour: 7,
  },
  {
    kind: 'FOUND',
    title: 'Hộp tai nghe trắng nhặt ở sân trường',
    description:
      'Nhặt được hộp tai nghe bluetooth màu trắng ở sân trường sau giờ thể dục, nắp hộp bị xước.',
    category: 'ELECTRONICS',
    color: 'WHITE',
    location: 'SAN',
    daysAgo: 9,
    hour: 9,
    storage: 'WITH_FINDER',
  },
```

Chi tiết "nắp có vết xước" xuất hiện ở cả hai bên nhưng diễn đạt khác nhau, và ở bên `LOST` nó nằm trong field `marks` riêng. Bộ chấm điểm gộp `title`, `description`, `distinguishingMarks` và `brand` thành một khối văn bản trước khi tách token, nên đặc điểm nhận dạng vẫn được tính vào. Cặp này để bạn kiểm tra rằng việc gộp ấy hoạt động.

`storage: 'WITH_FINDER'` khiến món đồ nằm trong tay người nhặt chứ không ở văn phòng. Luồng bàn giao ở Chương 30 rẽ nhánh theo giá trị này: đồ ở văn phòng thì hẹn tại văn phòng, đồ ở tay người nhặt thì hai bên phải hẹn nhau. Bốn cặp kia không có cặp nào ở trạng thái đó.

Hai mươi tin còn lại trong mảng là tin đơn lẻ — chín tin `LOST` và mười một tin `FOUND` không được thiết kế để khớp với nhau. Chúng cần thiết vì một database chỉ có toàn cặp hoàn hảo sẽ cho bạn ấn tượng sai về engine. Trong đời thật, phần lớn tin không có cặp, và engine phải im lặng đúng lúc chứ không gợi ý bừa.

> **ĐÁNH ĐỔI.** Dữ liệu seed được thiết kế để engine thành công là con dao hai lưỡi. Mặt lợi: bạn có ví dụ ổn định để dạy, để chụp màn hình, để viết test. Mặt hại: nếu chỉ đo engine trên năm cặp này, bạn đang chấm bài chính mình ra đề. Điểm cao trên seed **không** chứng minh engine chạy tốt trên dữ liệu thật của một trường. Khi **không** nên tin seed: lúc quyết định ngưỡng `MATCH_MIN_SCORE`, lúc so sánh hai thuật toán chấm điểm, lúc báo cáo độ chính xác. Ba việc đó cần dữ liệu bạn không viết ra.

---

## 19.6 Ba mươi ba tin sinh máy, và vì sao chúng không giống nhau mỗi ngày

29 tin viết tay đủ để giao diện có gì hiển thị, nhưng chưa đủ cho biểu đồ. Một biểu đồ đường vẽ 29 điểm rải trên 30 ngày trông như một đường thẳng có vài cái gai — không ai nhìn ra xu hướng nào từ đó, và bạn cũng không kiểm tra được phần code tính chuỗi thời gian có đúng không.

Hàm `seedFillerItems` sinh thêm khoảng ba mươi ba tin nữa, rải trên 60 ngày theo một phân bố gần thực tế:

```ts
// prisma/seed.ts
  for (let dayOffset = 59; dayOffset >= 0; dayOffset--) {
    const date = new Date()
    date.setDate(date.getDate() - dayOffset)
    const weekday = date.getDay()

    // Cuối tuần trường vắng nên gần như không có tin.
    if (weekday === 0 || weekday === 6) continue

    // Tuần thứ ba tính từ hôm nay là tuần kiểm tra: học sinh mang nhiều đồ hơn.
    const isExamWeek = dayOffset >= 14 && dayOffset <= 20
    const perDay = isExamWeek ? 2 + Math.floor(Math.random() * 2) : Math.random() < 0.55 ? 1 : 0
```

Vòng lặp đi ngược từ 59 ngày trước tới hôm nay. Ngày Chủ nhật và thứ Bảy bị bỏ qua hoàn toàn — trường vắng thì không ai mất đồ ở trường. Bảy ngày nằm trong khoảng 14–20 được coi là tuần kiểm tra và sinh 2 hoặc 3 tin mỗi ngày; ngày thường thì 55% khả năng có một tin, 45% không có tin nào.

Nhân ra: 60 ngày có khoảng 43 ngày trong tuần, trong đó khoảng 5 ngày rơi vào tuần kiểm tra cho ra chừng 12 tin, 38 ngày còn lại cho ra chừng 21 tin. Tổng khoảng 33 — con số bạn sẽ thấy ở output.

Hai chi tiết trong phần thân vòng lặp đáng dừng lại.

```ts
// prisma/seed.ts
      const occurredAt = new Date(date)
      occurredAt.setHours(7 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60), 0, 0)
      // …
          occurredAt,
          createdAt: new Date(occurredAt.getTime() + 45 * 60_000),
```

`occurredAt` là lúc món đồ thất lạc; `createdAt` là lúc người ta ngồi xuống đăng tin. Hai mốc ấy được đặt cách nhau 45 phút chứ không bằng nhau, vì trong đời thật không ai vừa rơi đồ đã đăng tin ngay. Sự chênh lệch này quan trọng với bất kỳ biểu đồ nào phân biệt "thời điểm xảy ra" với "thời điểm báo cáo", và với chính thành phần `time` của engine — nó chấm theo `occurredAt`.

```ts
// prisma/seed.ts
          searchText: toSearchText(text),
          keywords: keywordList(text),
```

Đúng hai hàm nhập từ `text-vi.ts`. Mọi tin trong database — viết tay hay sinh máy — đều đi qua cùng một cặp hàm này, và cũng là cặp hàm mà `createItemAction` gọi khi có người đăng tin thật.

Khối comment ngay trên hàm còn ghi một quy tắc dùng dữ liệu:

```ts
// prisma/seed.ts
 * Dữ liệu sinh máy KHÔNG được đưa vào ví dụ trong sách — nó chỉ để giao diện
 * và biểu đồ trông đúng như khi hệ thống đã chạy được vài tháng.
```

Lý do: tin sinh máy dùng `Math.random()` không hạt giống, nên chúng khác nhau ở mỗi lần seed. Một ví dụ trong sách trỏ tới tin `L023` sẽ đúng hôm nay và sai sau lần seed kế tiếp. Năm cặp viết tay thì luôn có cùng nội dung, cùng `publicId` từ `L001` tới `F005`, nên chúng mới trích dẫn được.

Nhân đây, một quan sát nhỏ nhưng đúng tinh thần chương này: khối comment mô tả mảng `ITEMS` viết "34 tin viết tay" trong khi mảng thật có 29 phần tử, và nói "khoảng 40 tin nữa" trong khi phép tính ở trên ra khoảng 33. Comment đã trôi khỏi code — đúng loại lệch mà Mục 19.3 kể, chỉ khác là lần này nó vô hại vì comment không được máy chạy. Nếu bạn thêm hoặc bớt tin trong mảng, sửa luôn con số ấy.

---

## 19.7 `seedMatches`: chấm điểm mọi cặp có thể

Sau khi tin đã nằm trong database, seed chạy matching engine trên chúng. Đây là chỗ thể hiện rõ nhất vì sao Chương 16 tách bộ chấm điểm ra khỏi tầng truy vấn.

```ts
// prisma/seed.ts
async function seedMatches(): Promise<number> {
  const [lost, found] = await Promise.all([
    db.item.findMany({
      where: { kind: 'LOST' },
      select: scorableFields,
    }),
    db.item.findMany({
      where: { kind: 'FOUND' },
      select: scorableFields,
    }),
  ])

  let count = 0
  for (const l of lost) {
    const results = found
      .map((f) => ({ f, result: scoreMatch(l, f) }))
      .filter((r) => r.result.score >= MIN_SCORE)
      .sort((a, b) => b.result.score - a.result.score)
      .slice(0, 8)

    for (const { f, result } of results) {
      await db.matchCandidate.create({
        data: {
          lostItemId: l.id,
          foundItemId: f.id,
          score: result.score,
          breakdown: result as unknown as object,
        },
      })
      count++
    }

    if (results.length > 0) {
      await db.item.updateMany({
        where: { id: { in: [l.id, ...results.map((r) => r.f.id)] }, status: 'ACTIVE' },
        data: { status: 'MATCHED' },
      })
    }
  }
  return count
}
```

Dòng 3–12 lấy toàn bộ tin `LOST` và toàn bộ tin `FOUND` về bộ nhớ, chỉ chọn những column mà `scoreMatch` cần. Dòng 15–19 chấm điểm **mọi cặp có thể** — tích Descartes — rồi giữ lại những cặp vượt ngưỡng, sắp xếp giảm dần và cắt tám cặp đầu. Dòng 21–31 ghi từng cặp vào table `match_candidates`, kèm nguyên bảng giải thích điểm vào column `breakdown` kiểu Json. Dòng 33–38 chuyển trạng thái của những tin liên quan từ `ACTIVE` sang `MATCHED`.

Quét toàn bộ tích Descartes là cách làm mà bản chạy thật **không** dùng. Comment ngay trên hàm nói rõ:

```ts
// prisma/seed.ts
 * Ở đây quét toàn bộ tích Descartes vì seed chỉ có vài chục tin. Bản chạy thật
 * trong `src/server/matching/engine.ts` lọc thô bằng index trước rồi mới chấm.
```

Với 30 tin mỗi phía thì 900 phép chấm điểm chạy xong trong tích tắc. Với 3.000 tin mỗi phía thì là 9 triệu phép, và người dùng ngồi chờ. `engine.ts` giải bài toán ấy bằng cách lọc thô bằng SQL và index trước — đúng phía, còn hiệu lực, cùng category hoặc trùng ít nhất một keyword, thời gian trong cửa sổ hợp lý — rồi mới chấm kỹ vài chục ứng viên sống sót.

Và đây là chỗ gặp lại vấn đề `server-only`. Seed không gọi được `runMatching` từ `engine.ts`, vì file đó bắt đầu bằng:

```ts
// src/server/matching/engine.ts
import 'server-only'
import { db } from '@/server/db'
import { serverRules } from '@/config/server-rules'
```

Ba dòng, ba lý do khiến `tsx` không chạy nổi: `server-only` từ chối chạy ngoài bundler, còn hai dòng sau dùng alias `@/`. Cách xử lý là gọi thẳng `scoreMatch` từ `src/server/matching/score.ts` — file hàm thuần, không import `server-only`, không chạm database, không async. Seed tự viết lấy phần truy vấn của riêng nó, phần đơn giản hơn hẳn vì không cần lọc thô.

Cách chia này không phải giải pháp chữa cháy. Nó là lý do bộ chấm điểm được tách ra ngay từ đầu: phần khó nhất và cần test nhiều nhất của engine nằm trong một hàm thuần, dùng lại được ở mọi ngữ cảnh — trong request của Next.js, trong `vitest`, và trong một script chạy bằng `tsx`.

---

## 19.8 `seed-images.ts`: vẽ ảnh bằng code

Mỗi tin cần ít nhất một ảnh. Ba cách lấy ảnh, và hai cách đầu đều có vấn đề.

Lấy ảnh thật của học sinh thì không được — dữ liệu mẫu trong một cuốn sách công khai không nên chứa ảnh người thật. Tải ảnh từ một dịch vụ ảnh mẫu trên mạng cũng không ổn: seed sẽ cần Internet mới chạy được, dịch vụ có thể đổi hoặc chết, và bạn phụ thuộc vào giấy phép sử dụng của người khác.

Cách thứ ba là vẽ ảnh bằng chính code. `prisma/seed-images.ts` dựng một chuỗi SVG — định dạng ảnh vector mô tả bằng văn bản — gồm nền gradient, vài khối tròn mờ, một lưới ô, một ký hiệu hai chữ cái ở giữa và tên món đồ ở dưới. Rồi đưa chuỗi ấy cho `sharp` chuyển thành PNG.

```ts
// prisma/seed-images.ts
export async function generateSeedImage(
  publicId: string,
  category: string,
  label: string,
): Promise<GeneratedImage> {
  await mkdir(OUT_DIR, { recursive: true })

  const svg = buildSvg(category, label, publicId)
  const buffer = Buffer.from(svg)

  const png = await sharp(buffer).png({ quality: 82, compressionLevel: 9 }).toBuffer()
  const filename = `${publicId.toLowerCase()}.png`
  await writeFile(path.join(OUT_DIR, filename), png)

  const tiny = await sharp(buffer).resize(14, 11).webp({ quality: 40 }).toBuffer()

  return {
    url: `/uploads/seed/${filename}`,
    width: 1200,
    height: 900,
    blurDataUrl: `data:image/webp;base64,${tiny.toString('base64')}`,
  }
}
```

Câu hỏi tự nhiên: đã có SVG rồi, sao không lưu thẳng file `.svg` cho nhẹ?

Vì SVG không phải là ảnh theo nghĩa thông thường. Nó là một tài liệu XML, và đặc tả SVG cho phép nhúng thẻ `<script>`, nhúng `<foreignObject>` chứa HTML, nhúng cả CSS gọi ra ngoài. Một file `.svg` do người lạ gửi lên và được trình duyệt hiển thị ở cùng origin với ứng dụng của bạn là một trang web chạy được code trong ngữ cảnh của bạn — nghĩa là một lỗ XSS hoàn chỉnh.

Comment đầu file nói thẳng điều đó:

```ts
// prisma/seed-images.ts
 * Cách làm: dựng một chuỗi SVG (gradient + hình khối + chữ), rồi đưa cho
 * `sharp` chuyển thành PNG. Kết quả là ảnh thật, đúng kích thước, có thể đi
 * qua `next/image` như mọi ảnh khác — khác hẳn với việc nhúng SVG trực tiếp,
 * thứ buộc phải bật `dangerouslyAllowSVG` và mở ra một lỗ bảo mật.
```

`next/image` từ chối tối ưu hoá file SVG cho tới khi bạn đặt `dangerouslyAllowSVG: true` trong `next.config.ts`. Chữ `dangerously` trong tên khoá là do đội Next.js cố tình đặt: nó buộc người viết phải gõ ra chữ "nguy hiểm" bằng chính tay mình. Trong LostLink, khoá đó **không** xuất hiện ở `next.config.ts`, và đây là một trong những dòng code có giá trị nhất — dòng không tồn tại.

Chuyển SVG thành PNG gỡ bỏ toàn bộ vấn đề. PNG là một mảng pixel; không có chỗ nào trong định dạng ấy để giấu script. Ảnh ra khỏi `sharp` là ảnh thuần tuý, đi qua `next/image` như mọi ảnh chụp bằng điện thoại.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hai kiểu file ảnh này khác nhau như một bức tranh và một tờ công thức nấu ăn. PNG là bức tranh: nó là những chấm màu đã vẽ xong, treo lên tường thì chỉ nhìn được. SVG là tờ công thức: nó ghi "vẽ một vòng tròn ở đây, tô màu này", và máy phải **làm theo** thì mới ra hình. Cái gì làm theo được thì cũng có thể bị viết thêm một dòng lệnh lạ vào giữa. Đưa tờ công thức cho máy vẽ ra bức tranh rồi chỉ giữ bức tranh — đó chính xác là việc `sharp` làm ở đây.

Hàm còn trả về `blurDataUrl`: một ảnh 14×11 pixel nén thành WebP rồi mã hoá base64 nhúng thẳng vào HTML. Chuỗi ấy dài chừng vài trăm ký tự, tải về cùng trang, và hiện ra dưới dạng một mảng màu mờ đúng tông với ảnh thật trong lúc ảnh thật đang tải. Người dùng thấy một khối màu chuyển dần thành ảnh, thay vì thấy một ô trắng nhảy giật khi ảnh về.

---

## 19.9 Random có hạt giống: vì sao cùng một tin phải luôn cho cùng một ảnh

Ảnh sinh ra có năm khối tròn đặt ở vị trí ngẫu nhiên. Nếu vị trí ấy lấy từ `Math.random()`, mỗi lần seed sẽ cho ra một bộ ảnh khác. Nghe vô hại, nhưng hậu quả thì không: mọi ảnh chụp màn hình trong sách, trong tài liệu, trong bài thuyết trình sẽ lệch với thứ người đọc nhìn thấy sau khi họ tự chạy seed. Một người mới học sẽ ngồi tự hỏi mình làm sai chỗ nào.

Cách chữa là một hàm sinh số giả ngẫu nhiên có hạt giống:

```ts
// prisma/seed-images.ts
function seededRandom(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}
```

Dòng 2–6 biến chuỗi hạt giống thành một số nguyên 32 bit bằng thuật toán băm FNV-1a. Dòng 7–11 trả về một hàm: mỗi lần gọi, nó xáo trộn số ấy theo một công thức cố định rồi chia cho 2³² để ra một số thực trong khoảng 0 đến 1.

Điểm cốt lõi nằm ở chỗ **không có gì trong hàm này phụ thuộc vào thời gian hay trạng thái bên ngoài**. Cùng một chuỗi hạt giống thì luôn cho cùng một dãy số, hôm nay cũng như tháng sau, máy bạn cũng như máy người đọc. Ở `buildSvg`, hạt giống là `publicId` của tin — `L001`, `F002` — nên tin `L001` luôn có đúng bộ năm khối tròn ấy.

Chữ "giả ngẫu nhiên" (pseudo-random) mô tả đúng bản chất: dãy số trông ngẫu nhiên khi nhìn vào, nhưng hoàn toàn xác định khi biết hạt giống. Với việc rải khối màu trang trí thì tính chất đó là điều ta muốn. Với việc sinh mật khẩu hay token bảo mật thì đúng tính chất đó lại là lỗ hổng chết người — ai biết hạt giống sẽ đoán được toàn bộ dãy. Đó là lý do `saveImage` ở Chương 22 dùng `randomUUID()` từ `node:crypto` chứ không dùng hàm này.

> **ĐÁNH ĐỔI.** Random có hạt giống đổi tính bất ngờ lấy tính tái lập được. Chọn nó cho: dữ liệu mẫu, ảnh minh hoạ, dữ liệu test, mọi thứ cần giống nhau giữa các lần chạy. **Không** chọn nó cho: mã bàn giao sáu số ở Chương 30, token đặt lại mật khẩu, tên file upload, ID phiên làm việc. Phép thử một câu: *nếu có người đoán được giá trị tiếp theo, ta mất gì?* Mất một bức ảnh nhìn khác đi thì dùng được; mất quyền truy cập tài khoản người khác thì không.

---

## 19.10 `main()`: thứ tự là toàn bộ nội dung

Hàm `main()` dài nhưng không phức tạp — nó chỉ là một chuỗi bước theo đúng thứ tự bắt buộc. Thứ tự ấy do foreign key quyết định, và làm sai thứ tự là cách nhanh nhất để nhận một thông báo lỗi khó hiểu.

Bước đầu là xoá dữ liệu cũ, và nó đi **ngược** chiều phụ thuộc:

```ts
// prisma/seed.ts
  console.log('› Xoá dữ liệu cũ…')
  await db.$transaction([
    db.goodDeed.deleteMany(),
    db.userBadge.deleteMany(),
    db.notification.deleteMany(),
    db.claim.deleteMany(),
    db.matchCandidate.deleteMany(),
    db.itemImage.deleteMany(),
    db.item.deleteMany(),
    db.qrCode.deleteMany(),
    db.auditLog.deleteMany(),
    db.surveyResponse.deleteMany(),
    db.session.deleteMany(),
    db.account.deleteMany(),
  ])
  await db.user.deleteMany()
  await db.schoolClass.deleteMany()
  await db.location.deleteMany()
  await db.badge.deleteMany()
```

`ItemImage` trỏ tới `Item`, nên phải xoá ảnh trước rồi mới xoá tin. `Item` trỏ tới `User` và `Location`, nên tin phải đi trước người dùng và vị trí. Xoá ngược thứ tự thì Postgres từ chối bằng lỗi vi phạm foreign key constraint — và đó là Postgres làm đúng việc của nó, giữ cho database không bao giờ có một dòng trỏ tới một dòng không tồn tại.

Mười hai lệnh đầu nằm trong một `$transaction`: hoặc cả mười hai cùng thành công, hoặc không lệnh nào có tác dụng. Không có transaction, một lỗi ở lệnh thứ bảy sẽ để database ở trạng thái nửa vời — vừa mất tin, vừa còn ảnh mồ côi.

Sau đó là chuỗi tạo, đi **xuôi** chiều phụ thuộc: lớp trước, vì người dùng trỏ tới lớp; vị trí và huy hiệu; người dùng; mã QR (trỏ tới vị trí và tới người tạo); rồi mới tới tin. Mỗi bước in một dòng bắt đầu bằng ký tự `›` để bạn biết seed đang đứng ở đâu khi nó chạy lâu.

Trong vòng lặp tạo tin có một dòng đáng chú ý về mặt kiến trúc:

```ts
// prisma/seed.ts
    // Ảnh minh hoạ được vẽ bằng code (xem `seed-images.ts`), không lấy từ mạng.
    const image = await generateSeedImage(item.publicId, seed.category, seed.title)
    await db.itemImage.create({
      data: {
        itemId: item.id,
        url: image.url,
        width: image.width,
        height: image.height,
        blurDataUrl: image.blurDataUrl,
        order: 0,
      },
    })
```

Ảnh được vẽ **sau** khi tin đã được tạo, vì tên file lấy từ `publicId` mà `publicId` chỉ có sau khi ghi vào database. Thứ tự này cũng khiến ảnh và dòng `item_images` luôn khớp nhau: không bao giờ có ảnh trên đĩa mà không có dòng trong database.

Ba bước cuối — cộng điểm việc tốt, sinh tin lấp đầy, chạy matching — phải đứng sau tất cả, vì chúng đọc lại dữ liệu vừa tạo.

---

## 19.11 Chạy seed và đọc output

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở terminal tại thư mục gốc `lostlink-school/` — thư mục có `package.json`, không phải thư mục `prisma/`. Trước khi gõ lệnh seed, kiểm tra hai thứ: `docker compose ps` báo container `lostlink-db` ở trạng thái `(healthy)`, và file `.env` tồn tại với `DATABASE_URL` trỏ đúng cổng 5433. Nếu bạn vừa sửa `schema.prisma`, chạy `npx prisma migrate dev` trước — seed ghi vào table, table phải có sẵn.

```bash
# chạy trong thư mục lostlink-school/
npm run db:seed
```

Script trong `package.json` là `tsx prisma/seed.ts`. Không có bước build, không có bước generate — `tsx` biên dịch TypeScript trong bộ nhớ rồi chạy luôn.

Output trông như sau:

```text
› Xoá dữ liệu cũ…
› Tạo lớp…
› Tạo vị trí và mã QR…
› Tạo huy hiệu…
› Tạo người dùng…
› Tạo mã QR cho từng vị trí…
› Tạo tin báo mất và báo nhặt được…
› Cộng điểm việc tốt…
› Sinh thêm tin để biểu đồ có dữ liệu…
› Chạy matching engine trên dữ liệu vừa tạo…
› Tạo phiếu khảo sát mẫu…
› Gán huy hiệu…

─────────────────────────────────────────
  Seed xong.
  Lớp: 12 · Vị trí: 30 · Người dùng: 24
  Tin: 62 (29 viết tay + 33 sinh thêm)
  Gợi ý ghép nối: 41

  Tài khoản đăng nhập (mật khẩu chung: lostlink123)
    admin@lostlink.school     — quản trị
    giamthi@lostlink.school   — giám thị
    gvcn@lostlink.school      — giáo viên chủ nhiệm
    duc@lostlink.school       — học sinh (demo)
    hs01@lostlink.school …    — học sinh
─────────────────────────────────────────
```

Bốn con số đầu là bốn thứ cần kiểm. **Lớp 12** và **Vị trí 30** phải khớp đúng độ dài hai mảng hằng — lệch nghĩa là một `create` nào đó thất bại im lặng. **Người dùng 24** tính bằng `students.length + 4`. **Tin** gồm hai phần, phần viết tay luôn là 29, phần sinh thêm dao động vài đơn vị quanh 33 sau mỗi lần chạy vì nó dùng `Math.random()`.

Con số cuối là con số đáng nhìn nhất: **gợi ý ghép nối**. Nó cho biết có bao nhiêu cặp vượt ngưỡng `MATCH_MIN_SCORE`. Số này cũng dao động, vì tin sinh máy đổi mỗi lần. Nhưng nếu nó bằng 0 thì có chuyện — năm cặp viết tay được dựng để chắc chắn vượt ngưỡng, nên số 0 nghĩa là engine hoặc pipeline tiếng Việt đang hỏng ở đâu đó. Còn nếu nó vọt lên vài trăm thì ngược lại: ngưỡng đang đặt quá thấp và engine gợi ý bừa.

Kiểm tra bằng mắt: mở Prisma Studio và nhìn thẳng vào dữ liệu.

```bash
# chạy trong thư mục lostlink-school/
npx prisma studio
```

Vào table `items`, tìm tin có `publicId` là `L001`. Column `keywords` phải là một mảng token không dấu, và trong đó phải có `casio`. Vào table `match_candidates`, sắp xếp giảm dần theo `score`; cặp đứng đầu phải là cặp máy tính Casio. Mở column `breakdown` của dòng đó ra — bạn sẽ thấy nguyên bảng sáu thành phần kèm câu giải thích tiếng Việt cho từng thành phần. Đó là dữ liệu mà trang chi tiết ở Chương 25 sẽ hiển thị.

> **CHẾ ĐỘ HỎNG.** `Unique constraint failed on the fields: (publicId)` khi chạy seed lần thứ hai. Nguyên nhân: bước xoá không chạy hết. Hay gặp nhất là khi bạn vừa thêm một model mới vào `schema.prisma` mà quên thêm dòng `deleteMany()` tương ứng vào khối `$transaction` ở đầu `main()`. Cách dò: đọc tên table trong thông báo lỗi, tìm nó trong khối xoá, nếu không có thì thêm vào **đúng vị trí theo chiều phụ thuộc** — trước model mà nó trỏ tới. Cách chữa nhanh khi đang vội: `npm run db:reset`, lệnh này chạy `prisma migrate reset --force` rồi seed lại từ database trống.

---

## 19.12 Tự kiểm tra

1. Nêu bốn lý do seed đáng được viết cẩn thận. Lý do nào chỉ lộ ra khi bạn làm việc nhóm hoặc viết test?
2. Vì sao `seed.ts` import bằng đường dẫn tương đối kèm đuôi `.ts` thay vì alias `@/`? Thông báo lỗi bạn nhận được nếu dùng alias là gì?
3. `import 'server-only'` có tác dụng gì, và vì sao nó khiến seed không import được `engine.ts` lẫn `server-rules.ts`?
4. Seed gọi `scoreMatch` thay vì `runMatching`. Nêu hai khác biệt giữa hai hàm đó, và nói vì sao khác biệt ấy chấp nhận được với dữ liệu seed.
5. Kể lại lỗi "hai bản `text-vi` trôi xa nhau": nó biểu hiện ra sao, vì sao khó dò, và một dòng nào đã chữa dứt điểm nó?
6. Liệt kê năm cặp mất–nhặt được thiết kế sẵn. Với mỗi cặp, nói nó nhắm vào thành phần nào của điểm số.
7. Cặp 2 có `brand` ở một bên và không có ở bên kia. Điều gì xảy ra với trọng số 0,08 của thành phần brand, và vì sao cách xử lý đó công bằng hơn cách tính 0?
8. Vì sao mảng `ITEMS` cần cả những tin đơn lẻ không có cặp?
9. Trong `seedFillerItems`, `occurredAt` và `createdAt` cách nhau 45 phút. Nếu đặt bằng nhau thì phần nào của hệ thống mất ý nghĩa?
10. Vì sao dữ liệu sinh máy không được dùng làm ví dụ trong sách, còn 29 tin viết tay thì được?
11. `bcrypt.hash` được gọi một lần cho cả 24 tài khoản. Vì sao được phép làm vậy ở seed nhưng không được phép ở `signUpAction`?
12. Giải thích cho một bạn chưa biết gì: vì sao lưu ảnh dạng PNG an toàn hơn lưu dạng SVG?
13. `seededRandom` khác `Math.random()` ở chỗ nào? Nêu hai chỗ trong dự án nên dùng cái này và hai chỗ tuyệt đối không được dùng.
14. Khối `$transaction` ở đầu `main()` xoá theo chiều nào, và vì sao đảo thứ tự thì Postgres từ chối?
15. Sau khi seed xong, bạn kiểm tra những con số nào trong output, và mỗi con số sai thì gợi ý lỗi nằm ở đâu?

---

## 19.13 Prompt cho chương này

### Prompt 1 — Viết phần dữ liệu nguồn cho seed

```text
# ROLE
Bạn là backend engineer viết script seed cho một dự án Next.js 16 + Prisma 7,
chú trọng dữ liệu mẫu giống thật và chạy lại được nhiều lần.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường THPT
Việt Nam. Prisma 7.10, PostgreSQL 17, chạy bằng `tsx prisma/seed.ts`.
Model Location có các field: code (String, unique), name, type (enum
LocationType), building (String?), floor (Int?), mapX (Float?), mapY (Float?),
isHotspot (Boolean).
mapX và mapY là toạ độ PHẦN TRĂM trên bản đồ SVG của trường: 0 là mép trái
hoặc mép trên, 100 là mép phải hoặc mép dưới.
Enum LocationType gồm: CLASSROOM, CORRIDOR, LIBRARY, CANTEEN, YARD, GYM, LAB,
OFFICE, PARKING, GATE, TOILET, OTHER.
Matching engine dùng building và floor để chấm thành phần "vị trí gần nhau",
nên hai field này không được bỏ trống ở phòng học và hành lang.

# GOAL
Viết mảng hằng LOCATIONS gồm đúng 30 vị trí mô tả một trường THPT Việt Nam.
Kết quả cuối cùng là một mảng TypeScript dán thẳng vào prisma/seed.ts được,
`npm run typecheck` không lỗi.

# CONSTRAINTS
- Không viết hàm, không viết lệnh Prisma, chỉ viết mảng hằng
- Không dùng tên trường học có thật
- Không đặt hai vị trí trùng code
- Không đặt mapX hoặc mapY ngoài khoảng 0–100
- Tên vị trí viết bằng tiếng Việt có dấu; code viết hoa không dấu

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Có ít nhất: 8 phòng học chia hai toà A và B, 4 hành lang, 1 thư viện,
   1 căn tin, 1 sân trường, 1 nhà xe, 1 cổng trường, 1 văn phòng giám thị,
   2 phòng máy tính, 2 phòng thí nghiệm.
3. Toạ độ phải nhất quán về mặt hình học: phòng cùng một toà có mapX gần
   nhau; tầng cao hơn có mapY nhỏ hơn.
4. Đặt isHotspot true cho đúng những chỗ đông người qua lại và hay mất đồ:
   hành lang, căn tin, sân trường, nhà xe. Không đặt cho phòng học.
5. Vị trí văn phòng giám thị phải có code là VP, vì code khác nơi trong seed
   tham chiếu tới nó bằng chuỗi đó.

# OUTPUT
Trả về đúng một khối code TypeScript chứa mảng LOCATIONS.
Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đúng 30 phần tử
- [ ] Không có code nào lặp lại
- [ ] Mọi phòng học và hành lang đều có building và floor
- [ ] Có đúng một phần tử code là VP
- [ ] Mọi mapX, mapY nằm trong 0–100
- [ ] isHotspot chỉ bật ở nơi công cộng
```

**Vì sao prompt này viết như vậy.** Câu giải thích "mapX và mapY là toạ độ PHẦN TRĂM" nằm ở CONTEXT vì không có nó, mô hình sẽ trả về toạ độ pixel kiểu 640/480 — hợp lý với một người quen làm đồ hoạ, và sai hoàn toàn với bản đồ co giãn của dự án. RULES số 3 nói rõ ràng buộc hình học, vì mô hình rất giỏi sinh ra ba mươi con số hợp lệ mà không con số nào liên quan tới con số khác; kết quả là một bản đồ có phòng A101 và A102 nằm ở hai đầu trường. RULES số 5 chặn một lỗi cụ thể đã gặp: chỗ khác trong seed tra vị trí văn phòng bằng `locationByCode.get('VP')!` và dấu chấm than ở cuối nghĩa là "chắc chắn có" — nếu không có, seed chết bằng lỗi `undefined` ở một dòng cách xa nguyên nhân. Câu "không dùng tên trường học có thật" trong CONSTRAINTS là chuyện đạo đức chứ không phải kỹ thuật: dữ liệu mẫu công khai không nên gắn với một cơ sở có thật.

### Prompt 2 — Viết một cặp mất–nhặt để kiểm tra một thành phần điểm

```text
# ROLE
Bạn là engineer viết dữ liệu test cho một matching engine xử lý tiếng Việt,
hiểu rằng dữ liệu test phải kiểm tra được một giả thuyết cụ thể.

# CONTEXT
Dự án LostLink School. Matching engine chấm điểm 0..1 bằng tổng có trọng số
của sáu thành phần:
  category 0.22 · color 0.13 · keyword 0.30 · location 0.15 ·
  time 0.12 · brand 0.08
Thành phần keyword chạy trên token tiếng Việt đã bỏ dấu, có bảng synonym gộp
những cách gọi khác nhau của cùng một món đồ.
Khi một thành phần không đủ dữ liệu ở cả hai phía, nó bị loại khỏi phép tính
và trọng số của nó được chia lại cho các thành phần còn lại.
Kiểu dữ liệu của một phần tử trong mảng ITEMS:
  kind: 'LOST' | 'FOUND'
  title: string
  description: string
  marks?: string
  category: Category
  color?: ColorTag
  brand?: string
  location: string   // là code của một Location, ví dụ 'A203', 'CT', 'TV'
  daysAgo: number
  hour?: number
  storage?: 'WITH_FINDER' | 'AT_OFFICE' | 'RETURNED'
  returned?: boolean

# GOAL
Viết một cặp gồm đúng hai phần tử — một LOST và một FOUND — mô tả cùng một
món đồ, được thiết kế để kiểm tra riêng thành phần keyword thông qua synonym.
Kết quả cuối cùng là hai object dán thẳng vào mảng ITEMS được.

# CONSTRAINTS
- Hai mô tả KHÔNG được dùng chung một danh từ chỉ món đồ; phải là hai cách
  gọi khác nhau của cùng một vật
- Không đặt brand ở cả hai phía (để thành phần brand bị loại và ta quan sát
  được cơ chế chia lại trọng số)
- Không đặt daysAgo lệch nhau; hai tin phải cùng ngày
- Giờ của tin FOUND phải sau giờ của tin LOST
- Mô tả viết bằng tiếng Việt tự nhiên như học sinh cấp ba viết, không viết
  kiểu mô tả sản phẩm

# RULES
1. Dòng đầu là comment ghi đường dẫn file, dòng thứ hai là comment một dòng
   nói cặp này kiểm tra cái gì.
2. Cả hai mô tả phải nhắc tới cùng một đặc điểm nhận dạng, nhưng diễn đạt
   bằng hai cụm từ khác nhau.
3. Tin FOUND phải có storage.
4. Sau khối code, viết một bảng hai cột liệt kê sáu thành phần điểm và dự
   đoán mỗi thành phần chấm cao, trung bình, thấp hay bị loại — kèm lý do
   một dòng.
5. Không bịa thêm field nào ngoài danh sách ở CONTEXT.

# OUTPUT
Trả về theo thứ tự: (1) một khối code TypeScript chứa hai object;
(2) bảng Markdown hai cột như RULES số 4. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Hai title không chứa cùng một danh từ chỉ món đồ
- [ ] Không phần tử nào có brand
- [ ] daysAgo bằng nhau, hour của FOUND lớn hơn hour của LOST
- [ ] Đặc điểm nhận dạng xuất hiện ở cả hai mô tả bằng hai cách nói
- [ ] Bảng có đúng sáu dòng và có ít nhất một dòng ghi "bị loại"
```

**Vì sao prompt này viết như vậy.** GOAL nói rõ cặp này **kiểm tra một giả thuyết**, không phải "viết dữ liệu mẫu cho đẹp" — khác biệt ấy đổi hẳn thứ mô hình trả về. Không có nó, bạn nhận về một cặp mà mọi field đều trùng khít, tức là cặp không kiểm tra được gì ngoài chuyện engine biết cộng. CONSTRAINTS "không đặt brand ở cả hai phía" là ràng buộc phục vụ mục đích quan sát chứ không phải sở thích, và câu giải thích trong ngoặc giữ cho mô hình không "sửa giúp" bằng cách thêm brand vào. RULES số 4 — bảng dự đoán sáu thành phần — biến output thành thứ bạn đối chiếu được với `breakdown` thật sau khi seed; nếu dự đoán và thực tế lệch nhau, một trong hai bên sai và bạn có ngay chỗ để dò. RULES số 5 chặn thói quen thêm field kiểu `value` hay `imageUrl` mà kiểu dữ liệu không có, thứ chỉ lộ ra khi `tsc` báo lỗi ở một dòng khó hiểu.

### Prompt 3 — Sinh ảnh minh hoạ không phụ thuộc mạng

```text
# ROLE
Bạn là engineer viết script sinh ảnh minh hoạ cho dữ liệu mẫu, ưu tiên tính
tái lập được và an toàn.

# CONTEXT
Dự án LostLink School, Node.js 20+, TypeScript strict, package `sharp` ^0.35
đã cài. Script chạy bằng `tsx`, không chạy trong Next.js.
Ảnh dùng cho dữ liệu seed. Không được tải ảnh từ Internet: seed phải chạy
được khi máy không có mạng, và dự án không muốn phụ thuộc giấy phép ảnh
của bên thứ ba.
Ảnh sẽ đi qua `next/image`. Dự án KHÔNG bật `dangerouslyAllowSVG`, nên định
dạng lưu ra phải là ảnh raster.
Seed được chạy lại nhiều lần, và ảnh chụp màn hình trong tài liệu phải khớp
với thứ người đọc thấy sau khi họ tự chạy seed.

# GOAL
Viết module `prisma/seed-images.ts` export một hàm nhận (publicId, category,
label) và trả về { url, width, height, blurDataUrl }.
Kết quả cuối cùng là file ghi được ảnh vào public/uploads/seed/ và trả về
đường dẫn công khai.

# CONSTRAINTS
- Không gọi fetch, không tải bất cứ thứ gì từ mạng
- Không dùng Math.random()
- Không dùng thư viện vẽ nào ngoài sharp
- Không ghi file ra ngoài thư mục public/uploads/seed/
- Không dùng `any`

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Dựng nội dung ảnh bằng cách nối chuỗi SVG, rồi cho sharp chuyển sang PNG.
   Không lưu file .svg ra đĩa.
3. Mọi giá trị ngẫu nhiên phải đến từ một hàm sinh số giả ngẫu nhiên có hạt
   giống, và hạt giống là publicId. Cùng một publicId phải luôn cho cùng một
   ảnh.
4. Chuỗi `label` do người dùng nhập nên phải được escape trước khi nhúng vào
   XML, và cắt độ dài để không tràn khỏi ảnh.
5. blurDataUrl là ảnh dưới 20 pixel mã hoá base64 dạng data URL.
6. Tạo thư mục đích nếu chưa có, không giả định nó tồn tại.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung file.
Không kèm lời dẫn, không giải thích ngoài comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có Math.random() ở bất kỳ đâu
- [ ] Có hàm escape XML và nó xử lý cả năm ký tự &, <, >, " và độ dài
- [ ] Không có file .svg nào được ghi ra đĩa
- [ ] Có mkdir với recursive: true trước khi ghi
- [ ] Hàm trả về đủ bốn field url, width, height, blurDataUrl
- [ ] Không có `any` và không có `fetch`
```

**Vì sao prompt này viết như vậy.** Hai câu trong CONTEXT — "không được tải ảnh từ Internet" và "dự án KHÔNG bật `dangerouslyAllowSVG`" — là hai chỗ mô hình chắc chắn đi sai nếu không được nói. Yêu cầu "sinh ảnh minh hoạ" gần như luôn dẫn tới một lời gọi tới dịch vụ ảnh mẫu nào đó, và khi bị cấm gọi mạng thì lựa chọn tiếp theo của nó là lưu thẳng file SVG. Chặn cả hai đường mới ép được ra lời giải thứ ba. RULES số 3 mô tả yêu cầu bằng **hệ quả quan sát được** ("cùng một publicId phải luôn cho cùng một ảnh") chứ không chỉ bằng lệnh cấm `Math.random()`; nói cả hai cách thì mô hình hiểu ý định chứ không chỉ tuân thủ chữ. RULES số 4 tồn tại vì nhúng chuỗi chưa escape vào XML là một lỗ hổng thật — dấu `<` trong tên món đồ đủ để phá cấu trúc file, và với SVG hiển thị trực tiếp thì nó thành XSS; ở đây chỉ làm hỏng ảnh, nhưng thói quen escape thì nên có ở mọi chỗ. Mục EVALUATION liệt kê từng ký tự cần escape thay vì viết "escape XML đúng cách", vì một checklist đếm được thì mô hình tự kiểm được, còn một tính từ thì không.

---

## 19.14 Nếu bị kẹt

**`Environment variable not found: DATABASE_URL` hoặc `Can't reach database server`.** Ba khả năng theo thứ tự: container chưa chạy (`docker compose ps`, tìm chữ `healthy`); file `.env` chưa tồn tại — chép từ `.env.example`; hoặc `seed.ts` thiếu dòng `import 'dotenv/config'` ở đầu. Trên Windows còn khả năng thứ tư: file tên `.env.txt` vì Explorer giấu phần mở rộng.

**`Cannot find module '@/lib/text-vi'`.** Bạn đang dùng alias trong seed. `tsx` chạy ngoài bundler của Next nên không dịch được `@/`. Đổi sang đường dẫn tương đối kèm đuôi `.ts`: `'../src/lib/text-vi.ts'`.

**`This module cannot be imported from a Client Component module` hoặc lỗi nhắc tới `server-only`.** Seed đang import một file có `import 'server-only'` — thường là `engine.ts` hoặc `server-rules.ts`. Xem Mục 19.2 và 19.7: gọi thẳng `score.ts`, và đọc env trực tiếp thay vì qua `server-rules.ts`.

**`The table 'public.items' does not exist`.** Migration chưa được áp dụng. Chạy `npx prisma migrate dev` trước, rồi seed lại.

**`Unique constraint failed on the fields: (publicId)`.** Xem hộp CHẾ ĐỘ HỎNG ở Mục 19.11. Cách chữa nhanh: `npm run db:reset`.

**`Foreign key constraint violated` khi xoá dữ liệu cũ.** Thứ tự `deleteMany()` trong khối `$transaction` sai — một table đang bị table khác trỏ tới nhưng lại bị xoá trước. Mở `schema.prisma`, tìm model nào có field trỏ tới model đang lỗi, và đặt lệnh xoá của model đó lên trước.

**`Cannot find module 'sharp'` hoặc lỗi nhắc tới `libvips`.** `sharp` có phần mã máy biên dịch sẵn theo hệ điều hành. Chạy `npm install` lại; nếu vẫn lỗi, xoá `node_modules` và `package-lock.json` rồi cài lại. Trên Windows, lỗi này đôi khi do đường dẫn dự án có dấu tiếng Việt hoặc khoảng trắng — thử chuyển dự án sang một thư mục có tên thuần ASCII.

**Seed chạy xong nhưng "Gợi ý ghép nối: 0".** Bộ chấm điểm hoặc pipeline tiếng Việt đang hỏng. Kiểm theo thứ tự: (1) mở Prisma Studio, xem column `keywords` của `L001` có phải mảng rỗng không — rỗng nghĩa là `keywordList` hỏng; (2) chạy `npm test` xem `tests/score.test.ts` và `tests/text-vi.test.ts` có đỏ không; (3) kiểm `MATCH_MIN_SCORE` trong `.env` có bị đặt thành một số quá lớn không.

**Ảnh không hiện trên giao diện dù seed báo xong.** Kiểm tra thư mục `public/uploads/seed/` đã có file `.png` chưa. Nếu có file mà trang vẫn trống, khả năng cao là `next.config.ts` hoặc `matcher` của `proxy.ts` đang chặn đường dẫn `/uploads` — Chương 20 nói về `matcher`.

**Ảnh đổi sau mỗi lần seed.** `buildSvg` đang gọi `Math.random()` ở đâu đó thay vì dùng `seededRandom(seed)`. Tìm bằng `grep -n "Math.random" prisma/seed-images.ts` — file này không được có kết quả nào.

**Đọc thêm ở đâu.** Tài liệu seed của Prisma nằm ở `prisma.io/docs/orm/prisma-migrate/workflows/seeding`, nhớ chọn version 7 ở thanh trên. `sharp.pixelplumbing.com` có tham chiếu đầy đủ mọi phép biến đổi ảnh, và phần `Output options` là chỗ đáng đọc nhất. Với SVG, `developer.mozilla.org/en-US/docs/Web/SVG` giải thích từng thẻ, còn phần rủi ro bảo mật thì tra "SVG XSS" trên `owasp.org`.

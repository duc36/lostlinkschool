# Chương 22 — Upload ảnh: bốn việc bắt buộc, và đúng thứ tự đó

> **Sau chương này bạn làm được gì**
> - Nói được vì sao upload file là nơi tập trung nhiều vulnerability nhất trong một web app
> - Kể ra bốn việc bắt buộc khi nhận file từ người dùng, và giải thích vì sao thứ tự giữa chúng không đảo được
> - Nhận dạng định dạng ảnh bằng magic number, và nói được vì sao không tin phần mở rộng lẫn `Content-Type`
> - Tự đặt tên file mới, và giải thích vì sao `../../.env` là một cái tên hợp lệ với hệ điều hành
> - Dùng `sharp` giải mã lại rồi ghi lại ảnh, và kể ba thứ bước đó loại bỏ được
> - Giải thích `rotate()` không tham số làm gì với thẻ EXIF Orientation
> - Sinh `blurDataUrl` 16px và biết nó xuất hiện ở đâu trên giao diện
> - Chuyển giữa hai driver `local` và Vercel Blob bằng đúng một biến môi trường
> - Gán `input.files` bằng JavaScript qua `DataTransfer`, và giải phóng blob URL bằng `revokeObjectURL`
>
> **Bạn cần có trước:** Chương 21 (`createItemAction` và cách nó gọi `saveImages`), Chương 19 (đã thấy `sharp` làm việc một lần ở `seed-images.ts`).   **Thời gian ước lượng:** 200 phút

Bác bảo vệ nhận một gói hàng ở cổng trường. Trên gói ghi "Sách giáo khoa lớp 12 — 2 kg". Bác có ba lựa chọn.

Bác tin dòng chữ và mang thẳng vào phòng đoàn đội. Bác nhấc thử thấy nặng hơn hai cân nên hỏi lại người giao. Hoặc bác mở gói ra, xem bên trong đúng là sách không, rồi đóng lại bằng giấy gói của trường và ghi lại nhãn bằng chữ của mình.

Cách thứ ba nghe phiền phức nhất và là cách duy nhất đúng. Dòng chữ trên gói do người gửi viết — nó mô tả thứ người gửi *nói* là có bên trong, không phải thứ thật sự có bên trong. Cân nặng thì đo được nhưng không nói gì về nội dung. Chỉ có mở ra nhìn mới biết, và chỉ có gói lại bằng giấy của mình mới chắc rằng cái nhãn khớp với ruột.

Bốn việc mà `src/server/services/upload.ts` làm là đúng ba lựa chọn trên, cộng một việc mà bác bảo vệ không cần: đặt lại tên gói. Chương này đi qua từng việc, và giải thích vì sao thứ tự giữa chúng không đảo được.

---

## 22.1 Vì sao upload là nơi nhiều vulnerability nhất

Mọi biên giới nhận dữ liệu đều nguy hiểm, nhưng biên giới nhận **file** nguy hiểm hơn hẳn, vì bốn lý do cộng dồn.

**File lớn.** Một form văn bản nhận nhiều nhất vài kilobyte. Một form upload nhận thứ người ta gửi lên, và không có giới hạn tự nhiên nào. Ai đó gửi một file hai gigabyte là ổ đĩa của bạn đầy, và server ngừng phục vụ mọi người khác.

**File được lưu lại.** Một chuỗi độc trong ô mô tả gây hại một lần rồi thôi nếu bạn escape đúng lúc hiển thị. Một file độc nằm trên ổ đĩa mãi mãi, và mỗi lần có ai mở nó ra là một cơ hội nữa.

**File được phục vụ lại qua HTTP.** Thư mục `public/uploads/` được máy chủ web trả về cho bất kỳ ai biết đường dẫn. Nếu một file HTML lọt vào đó với đuôi `.jpg`, và nếu máy chủ đoán kiểu nội dung theo cách nào đó mà trả về `text/html`, bạn vừa cho phép người lạ đăng một trang web lên tên miền của mình.

**File có cấu trúc phức tạp.** Một chuỗi thì chỉ là chuỗi. Một file JPEG có header, có bảng lượng tử hoá, có nhiều segment metadata, và có chỗ để nhét dữ liệu tuỳ ý mà mọi trình xem ảnh vẫn mở được bình thường. Thư viện giải mã ảnh là phần mềm phức tạp, và phần mềm phức tạp thì có lỗi.

Comment đầu file nói gọn cả bốn:

```ts
// src/server/services/upload.ts
/**
 * src/server/services/upload.ts — nhận ảnh người dùng gửi lên.
 *
 * Upload file là nơi tập trung nhiều vulnerability nhất trong một web app.
 * Bốn việc bắt buộc, làm theo đúng thứ tự này:
 *
 *   1. kiểm tra kích thước  — chặn người ta bơm 2 GB vào ổ đĩa
 *   2. kiểm tra **nội dung thật** của file, không tin phần mở rộng và cũng
 *      không tin `Content-Type` do trình duyệt khai
 *   3. tự đặt tên file mới — không bao giờ dùng tên người dùng gửi lên,
 *      vì "../../.env" là một cái tên hợp lệ với hệ điều hành
 *   4. **giải mã lại và ghi lại ảnh** bằng `sharp`. Bước này vừa lấy được
 *      kích thước thật, vừa loại bỏ mọi thứ lẫn trong file mà không phải pixel:
 *      metadata EXIF (chứa toạ độ GPS chỗ chụp), và cả payload giấu trong phần
 *      đuôi của một file JPEG hợp lệ.
 */
```

Bốn việc ấy là nội dung chính của chương. Thứ tự giữa chúng không phải sở thích trình bày — mỗi việc chỉ có nghĩa khi việc trước nó đã xong.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Nghĩ tới khâu nhận đồ ở kho hàng. Bốn bước theo đúng thứ tự: cân xem có quá tải trọng xe nâng không; mở ra xem bên trong đúng là thứ được khai không; dán lại một mã kho của riêng mình thay cho mã của người gửi; và sang tay hàng qua thùng của kho, bỏ lại thùng cũ ngoài sân. Không ai đảo bước một xuống cuối, vì lúc đó bạn đã khuân cả tấn hàng vào trong. Không ai bỏ bước bốn, vì cái thùng của người lạ có thể có ngăn đôi.

---

## 22.2 Việc thứ nhất: kiểm kích thước, trước mọi thứ khác

```ts
// src/server/services/upload.ts
/** Ghi một file ảnh, trả về URL công khai kèm kích thước và ảnh mờ. */
export async function saveImage(file: File): Promise<UploadResult> {
  if (file.size === 0) throw new UploadError('File rỗng.')
  if (file.size > rules.maxImageBytes) {
    throw new UploadError(
      `Ảnh nặng quá ${Math.round(rules.maxImageBytes / 1024 / 1024)} MB. Chụp lại ở chất lượng thấp hơn hoặc chọn ảnh khác.`,
    )
  }
```

Hạn mức lấy từ cấu hình chung:

```ts
// src/config/site.ts
  /** Số ảnh tối đa cho một tin. */
  maxImagesPerItem: 5,
  /** Kích thước ảnh tối đa, byte. */
  maxImageBytes: 6 * 1024 * 1024,
```

Sáu megabyte là con số chọn theo thực tế: ảnh chụp bằng điện thoại phổ thông ở Việt Nam thường nằm trong khoảng hai tới năm megabyte, và ảnh nào vượt sáu thì gần như chắc chắn là ảnh chụp ở chế độ cao nhất mà người dùng không hề cần.

Vì sao bước này phải đứng **trước** mọi bước khác? Vì mọi bước sau đều đọc toàn bộ file vào bộ nhớ:

```ts
// src/server/services/upload.ts
  const raw = Buffer.from(await file.arrayBuffer())
```

`arrayBuffer()` nạp cả file vào RAM. Với một file hai gigabyte, dòng ấy hoặc làm tiến trình chết vì hết bộ nhớ, hoặc chiếm hai gigabyte trong lúc bạn đang phục vụ những người khác. Kiểm kích thước trước là kiểm tra thứ **không tốn gì để kiểm** trước khi làm thứ tốn kém.

Thông báo lỗi đáng để ý: nó không chỉ nói cái gì sai mà còn nói phải làm gì — "Chụp lại ở chất lượng thấp hơn hoặc chọn ảnh khác". Một người dùng nghe "File quá lớn" sẽ không biết chỗ nào trong ứng dụng chụp ảnh có nút đổi chất lượng; một người nghe câu trên thì ít nhất biết mình cần tìm cái gì.

Còn một lớp giới hạn nữa nằm ở tầng gọi:

```ts
// src/server/services/upload.ts
/** Nhận nhiều file cùng lúc, bỏ qua ô trống của form. */
export async function saveImages(files: File[]): Promise<UploadResult[]> {
  const real = files.filter((f) => f && f.size > 0).slice(0, rules.maxImagesPerItem)
  const results: UploadResult[] = []
  for (const file of real) {
    results.push(await saveImage(file))
  }
  return results
}
```

`.slice(0, rules.maxImagesPerItem)` cắt danh sách xuống năm file, bất kể client gửi bao nhiêu. Không có dòng này, sáu megabyte nhân một trăm file vẫn là sáu trăm megabyte.

Vòng lặp chạy tuần tự với `await` trong thân, không dùng `Promise.all`. Đây là lựa chọn có ý: `sharp` xử lý ảnh tốn CPU, và chạy năm ảnh song song trên một server nhỏ chỉ làm mọi thứ chậm đều chứ không nhanh hơn.

---

## 22.3 Việc thứ hai: magic number, và vì sao không tin tên file

Bây giờ file đã nằm trong bộ nhớ. Câu hỏi tiếp theo: nó có thật sự là ảnh không?

Có ba nguồn thông tin trả lời câu hỏi ấy, và hai nguồn đầu đều không đáng tin.

**Phần mở rộng của tên file.** `anh.jpg` chỉ là một chuỗi ký tự. Đổi tên `virus.exe` thành `virus.jpg` mất một giây và không đổi một byte nào trong nội dung.

**Header `Content-Type` do trình duyệt gửi kèm.** Nghe đáng tin hơn vì trình duyệt tự điền. Nhưng request không bắt buộc phải đến từ trình duyệt — một dòng `curl -F "images=@shell.php;type=image/jpeg"` khai bất kỳ kiểu nào.

**Vài byte đầu tiên của chính file.** Đây mới là thứ đáng tin, vì nó là một phần của dữ liệu chứ không phải một lời khai kèm theo. Mọi định dạng file nghiêm túc đều bắt đầu bằng một dãy byte cố định gọi là **magic number** — chữ ký nhận dạng. Một file JPEG luôn bắt đầu bằng `FF D8 FF`; một file PNG luôn bắt đầu bằng `89 50 4E 47`, trong đó ba byte sau là mã ASCII của chữ `PNG`.

```ts
// src/server/services/upload.ts
/**
 * Chữ ký nhận dạng định dạng ảnh (magic number) — vài byte đầu tiên của file.
 * Đây là thứ duy nhất đáng tin để biết một file thật sự là ảnh gì.
 */
const SIGNATURES: Array<{ ext: string; mime: string; test: (bytes: Uint8Array) => boolean }> = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    mime: 'image/png',
    test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    test: (b) =>
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    ext: 'gif',
    mime: 'image/gif',
    test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46,
  },
]

function detectImage(bytes: Uint8Array) {
  return SIGNATURES.find((sig) => sig.test(bytes)) ?? null
}
```

WebP là định dạng duy nhất trong bốn cái cần kiểm hai cụm byte tách rời. Lý do: WebP nằm trong một container tên RIFF, nên bốn byte đầu là `RIFF` (`52 49 46 46`), bốn byte tiếp theo là kích thước, rồi mới tới `WEBP` (`57 45 42 50`) ở vị trí 8. Bỏ qua cụm thứ hai thì mọi file RIFF — kể cả file âm thanh WAV — đều được nhận là ảnh.

Chỗ gọi chỉ đọc mười sáu byte đầu:

```ts
// src/server/services/upload.ts
  const signature = detectImage(raw.subarray(0, 16))
  if (!signature) {
    throw new UploadError('File này không phải ảnh JPG, PNG, WebP hay GIF.')
  }
```

`subarray` không sao chép dữ liệu — nó tạo một khung nhìn lên cùng vùng bộ nhớ. Với một file sáu megabyte thì đó là khác biệt giữa không tốn gì và tốn thêm một bản sao.

> **ĐÁNH ĐỔI.** Kiểm magic number là kiểm điều kiện cần, không phải điều kiện đủ. Một file bắt đầu bằng `FF D8 FF` rồi chứa toàn rác vẫn qua được bước này — nó chỉ chết ở bước bốn khi `sharp` không giải mã nổi. Ngược lại, cách kiểm này từ chối cả những ảnh hợp lệ ở định dạng không nằm trong danh sách: HEIC của iPhone, AVIF, TIFF, BMP. Với LostLink thì bốn định dạng là đủ, vì iPhone tự chuyển HEIC sang JPEG khi upload qua trình duyệt. Khi **không** nên giới hạn danh sách hẹp như vậy: khi ứng dụng phục vụ người làm thiết kế hoặc nhiếp ảnh, những người thật sự cần TIFF và AVIF.

---

## 22.4 Việc thứ ba: tự đặt tên file mới

File đã là ảnh thật. Bây giờ phải lưu nó, và câu hỏi là lưu dưới tên gì.

Cám dỗ là dùng lại tên người dùng gửi lên. Nó tiện, nó giữ được thông tin, và nó là lỗ hổng.

```ts
// src/server/services/upload.ts
  const filename = `${new Date().toISOString().slice(0, 7)}-${randomUUID()}.webp`
```

Một dòng, và ba quyết định trong đó.

`new Date().toISOString().slice(0, 7)` cho ra chuỗi kiểu `2026-08` — năm và tháng. Nó không phục vụ bảo mật; nó phục vụ con người. Sáu tháng nữa, khi thư mục `uploads` có vài nghìn file, tiền tố tháng cho bạn sắp xếp và dọn dẹp theo thời gian mà không phải mở database.

`randomUUID()` từ `node:crypto` sinh một chuỗi ngẫu nhiên 36 ký tự, và nguồn ngẫu nhiên của nó là bộ sinh số ngẫu nhiên mã hoá của hệ điều hành — khác hẳn `Math.random()` và khác hẳn `seededRandom` ở Chương 19. Ở đây tính không đoán trước được là bắt buộc: nếu ai đó đoán được tên file tiếp theo, họ đoán được đường dẫn tới ảnh của người khác trước cả khi người đó đăng tin.

`.webp` là đuôi cố định, vì bước bốn sẽ chuyển mọi ảnh sang WebP. Đuôi luôn khớp với nội dung thật, không phụ thuộc vào thứ người dùng gửi lên.

### `../../.env` là một cái tên hợp lệ

Vì sao không dùng tên gốc? Hãy thử tưởng tượng cách viết ngây thơ:

```ts
// KHÔNG viết như thế này — chứa lỗ hổng
await writeFile(path.join(process.cwd(), 'public', 'uploads', file.name), processed)
```

Trông vô hại. `path.join` ghép ba mảnh thành một đường dẫn, và `file.name` là tên file người dùng chọn.

Bây giờ giả sử `file.name` là `../../.env`. `path.join` không phải hàm bảo mật — nó là hàm ghép đường dẫn, và nhiệm vụ của nó là chuẩn hoá kết quả. `..` nghĩa là "lùi lên một thư mục", và `path.join` hiểu đúng như vậy. Kết quả cuối cùng không nằm trong `public/uploads/` nữa; nó là `.env` ở thư mục gốc dự án.

File `.env` chứa `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_SECRET`, `BLOB_READ_WRITE_TOKEN`. Ghi đè nó là làm hỏng ứng dụng ngay lập tức. Với một tên file khác, ví dụ `../../src/app/page.tsx`, hậu quả còn nặng hơn.

Kiểu tấn công này tên là **path traversal** — đi xuyên qua cây thư mục bằng cách nhét `..` vào tên. Nó không cần kỹ thuật gì; nó chỉ cần một người biết rằng tên file cũng là dữ liệu từ người dùng.

Và tên file có thể chứa nhiều thứ nữa ngoài `..`: ký tự null cắt chuỗi ở tầng hệ điều hành, tên dài hai nghìn ký tự, tên trùng với file đã có nên ghi đè, tên là `CON` hay `PRN` — những tên thiết bị mà Windows vẫn coi là đặc biệt.

Cách chữa duy nhất đáng tin không phải là lọc tên. Lọc là đuổi bắt, và bạn sẽ luôn thiếu một trường hợp. Cách chữa là **không dùng tên người dùng gửi lên, cho bất cứ việc gì**. Sinh tên mới hoàn toàn, và tên gốc thì vứt đi — hoặc nếu cần hiển thị lại thì lưu nó vào một column trong database, nơi nó chỉ là một chuỗi chứ không phải một đường dẫn.

> **CHẾ ĐỘ HỎNG.** Nếu bạn thấy trong một dự án dòng nào ghép `file.name` vào một đường dẫn ổ đĩa, đó là lỗ hổng path traversal cho tới khi chứng minh được ngược lại. Cách dò trong cả repo: `grep -rn "file.name\|originalname" src/` rồi đọc từng kết quả. Ba dấu hiệu nguy hiểm: tên gốc đi vào `path.join`, `writeFile`, hoặc bất kỳ hàm nào nhận đường dẫn. Cách chữa: thay bằng `randomUUID()` và đuôi do server quyết định. Đừng chữa bằng `file.name.replace('..', '')` — chuỗi `....//` sau khi xoá một lần `..` sẽ thành `../`, và bạn vừa tạo ra lỗ hổng từ chính đoạn code chống lỗ hổng.

---

## 22.5 Việc thứ tư: giải mã lại và ghi lại

Đây là bước làm nhiều việc nhất, và cũng là bước mà người mới hay bỏ vì tưởng nó chỉ để thu nhỏ ảnh.

```ts
// src/server/services/upload.ts
  try {
    // `rotate()` không tham số nghĩa là: xoay theo thẻ EXIF Orientation rồi bỏ
    // thẻ đó đi. Không có nó, ảnh chụp dọc bằng iPhone sẽ nằm ngang.
    const pipeline = sharp(raw).rotate().resize({
      width: MAX_EDGE,
      height: MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })

    const output = await pipeline.webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
    processed = output.data
    width = output.info.width
    height = output.info.height

    const tiny = await sharp(raw)
      .rotate()
      .resize(16, 16, { fit: 'inside' })
      .webp({ quality: 40 })
      .toBuffer()
    blurDataUrl = `data:image/webp;base64,${tiny.toString('base64')}`
  } catch {
    // File qua được bước kiểm magic number nhưng sharp không giải mã nổi —
    // gần như chắc chắn là file hỏng hoặc file cố tình dựng sai cấu trúc.
    throw new UploadError('Không đọc được ảnh này. Thử chụp lại hoặc chọn ảnh khác.')
  }
```

Ý tưởng cốt lõi nằm ở chữ **ghi lại**. `sharp` không sửa file cũ; nó đọc file cũ, giải mã thành một mảng pixel trong bộ nhớ, rồi mã hoá mảng pixel ấy thành một file WebP hoàn toàn mới. File ra khỏi bước này không còn một byte nào của file vào, ngoài chính hình ảnh.

Bốn thứ đạt được từ một bước.

### Lấy được kích thước thật

```ts
// src/server/services/upload.ts
    const output = await pipeline.webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
    processed = output.data
    width = output.info.width
    height = output.info.height
```

`resolveWithObject: true` bảo `sharp` trả về cả buffer lẫn thông tin về ảnh đã ghi. `width` và `height` ở đây là kích thước **sau khi** thu nhỏ, tức là kích thước thật của file sắp lưu.

Hai con số ấy được lưu vào database rồi truyền cho `next/image`, và chúng ngăn một hiện tượng khó chịu tên là layout shift: trang đã vẽ xong, ảnh tải về, và mọi thứ dưới ảnh bị đẩy xuống vì trình duyệt đến lúc đó mới biết ảnh cao bao nhiêu. Biết trước tỉ lệ thì trình duyệt chừa sẵn chỗ.

`MAX_EDGE` có một comment ngắn giải thích con số:

```ts
// src/server/services/upload.ts
/** Cạnh dài nhất sau khi thu nhỏ. Ảnh điện thoại 4000px không giúp ai nhận ra đồ. */
const MAX_EDGE = 1600
```

`fit: 'inside'` giữ nguyên tỉ lệ và thu nhỏ sao cho cả hai cạnh nằm trong khung 1600×1600 — không cắt xén, không bóp méo. `withoutEnlargement: true` là điều kiện quan trọng đi kèm: ảnh nhỏ hơn 1600 thì để nguyên, không phóng to. Phóng to một ảnh 400px lên 1600px chỉ làm nó mờ và nặng gấp mười sáu lần.

### Gỡ metadata EXIF

Ảnh chụp bằng điện thoại mang theo một khối dữ liệu tên EXIF: ngày giờ chụp, kiểu máy, khẩu độ, và — với hầu hết điện thoại ở cấu hình mặc định — **toạ độ GPS của chỗ đứng khi bấm máy**.

Với LostLink, chuyện này nghiêm trọng hơn ở phần lớn ứng dụng khác. Một bạn học sinh chụp ảnh chiếc máy tính nhặt được, ngay trong lớp mình. Ảnh lên trang công khai. Bất kỳ ai tải ảnh về và mở EXIF ra đều đọc được toạ độ chính xác tới vài mét — nghĩa là biết bạn ấy học phòng nào, ở đó vào giờ nào.

Bước ghi lại xoá sạch chuyện đó, không phải bằng một lệnh xoá metadata mà bằng cách đơn giản hơn: file mới được dựng từ mảng pixel, và mảng pixel không mang EXIF. `sharp` chỉ giữ metadata khi bạn gọi `.withMetadata()` một cách rõ ràng. Không gọi thì không có.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Mỗi bức ảnh chụp bằng điện thoại giống một tấm ảnh in có ghi chú viết ở mặt sau: chụp lúc mấy giờ, bằng máy gì, và ở toạ độ nào trên bản đồ. Người xem ảnh nhìn mặt trước thì không thấy gì, nhưng ai lật ra sau là đọc được hết. Chép lại bức ảnh bằng máy scan rồi in ra tờ mới cho bạn đúng hình ảnh ấy với mặt sau trắng tinh. Đó chính xác là việc `sharp` làm.

### Loại bỏ payload giấu trong file hợp lệ

Định dạng JPEG cho phép nhiều thứ nằm sau phần dữ liệu ảnh, và phần lớn trình xem ảnh bỏ qua chúng. Kỹ thuật gọi là polyglot file: một file vừa là ảnh JPEG hợp lệ, vừa là một file kiểu khác khi được đọc bằng chương trình khác. Nối một file ZIP vào đuôi một file JPEG là chuyện làm được bằng một lệnh, và kết quả mở bằng trình xem ảnh thì ra ảnh, đổi đuôi thành `.zip` rồi giải nén thì ra nội dung ZIP.

Chuyện ấy nguy hiểm khi file được phục vụ lại qua HTTP và có một chương trình nào đó ở phía sau đọc nó theo cách khác với trình xem ảnh.

Bước ghi lại giải quyết triệt để: `sharp` đọc phần ảnh, dựng file WebP mới từ pixel, và mọi thứ nối thêm ở đuôi file cũ không bao giờ đi vào file mới. Không cần biết payload là gì, không cần nhận dạng nó — nó chỉ đơn giản là không được chép sang.

### `rotate()` không tham số

```ts
// src/server/services/upload.ts
    // `rotate()` không tham số nghĩa là: xoay theo thẻ EXIF Orientation rồi bỏ
    // thẻ đó đi. Không có nó, ảnh chụp dọc bằng iPhone sẽ nằm ngang.
    const pipeline = sharp(raw).rotate().resize({
```

Điện thoại có cảm biến biết bạn đang cầm dọc hay ngang, nhưng cảm biến ảnh thì cố định. Khi bạn chụp dọc, phần lớn điện thoại **không** xoay dữ liệu pixel — chúng lưu ảnh nằm ngang và ghi vào EXIF một thẻ tên Orientation nói "khi hiển thị, hãy xoay 90 độ".

Cách làm ấy tiết kiệm và nó phụ thuộc vào việc mọi chương trình đọc ảnh đều đọc thẻ đó. Nhiều chương trình có đọc. Nhưng khi bạn vừa quyết định gỡ hết EXIF ở phần trên, thẻ Orientation cũng biến mất theo — và ảnh nằm ngang thì nằm ngang vĩnh viễn.

`rotate()` gọi không tham số làm đúng việc cần: đọc thẻ Orientation, xoay **dữ liệu pixel** cho đúng chiều, rồi bỏ thẻ đi vì nó không còn cần nữa. Ảnh ra khỏi bước này đúng chiều với mọi trình xem, kể cả trình không biết EXIF là gì.

Chú ý `rotate()` xuất hiện **hai lần**, một lần cho ảnh chính và một lần cho ảnh mờ. Bỏ lần thứ hai thì ảnh mờ nằm ngang trong khi ảnh thật nằm dọc, và người dùng thấy một khối màu xoay đột ngột đúng lúc ảnh tải xong.

> **DỪNG LẠI VÀ THỬ.** Chụp một tấm ảnh dọc bằng điện thoại, gửi vào máy tính bằng cách nào giữ nguyên file gốc (email hoặc cáp, không qua ứng dụng nhắn tin vì chúng nén và xoá metadata). Mở bằng cách bấm chuột phải → Properties → Details trên Windows, kéo xuống mục Camera và GPS — bạn sẽ thấy toạ độ nếu điện thoại có bật định vị. Bây giờ upload ảnh ấy qua form `/bao-nhat` của LostLink, rồi tìm file kết quả trong `public/uploads/` và mở Properties của nó. Mọi mục ấy trống. Mười phút, và bạn sẽ không bao giờ quên vì sao bước bốn tồn tại.

### Vì sao `catch` bắt lỗi ở đây

```ts
// src/server/services/upload.ts
  } catch {
    // File qua được bước kiểm magic number nhưng sharp không giải mã nổi —
    // gần như chắc chắn là file hỏng hoặc file cố tình dựng sai cấu trúc.
    throw new UploadError('Không đọc được ảnh này. Thử chụp lại hoặc chọn ảnh khác.')
  }
```

Một file có ba byte đầu đúng chuẩn JPEG nhưng phần còn lại là rác sẽ qua được bước hai và chết ở bước bốn. Đó là hành vi đúng và cũng là lý do bước hai không đủ một mình.

`UploadError` là một class lỗi riêng của module, và nó tồn tại để tầng gọi phân biệt được lỗi nghiệp vụ với lỗi hệ thống — đúng nguyên tắc ở Chương 21. Ở `createItemAction`, thông báo của nó được đưa thẳng cho người dùng:

```ts
// src/server/actions/items.ts
      return fail(error instanceof Error ? error.message : 'Không tải được ảnh lên.')
```

---

## 22.6 `blurDataUrl`: mười sáu pixel đổi lấy cảm giác nhanh

```ts
// src/server/services/upload.ts
    const tiny = await sharp(raw)
      .rotate()
      .resize(16, 16, { fit: 'inside' })
      .webp({ quality: 40 })
      .toBuffer()
    blurDataUrl = `data:image/webp;base64,${tiny.toString('base64')}`
```

Ảnh được thu nhỏ xuống mười sáu pixel cạnh dài nhất, nén WebP ở chất lượng thấp, rồi mã hoá base64 thành một chuỗi `data:` URL. Chuỗi ấy dài chừng vài trăm ký tự — đủ nhỏ để nhúng thẳng vào HTML mà không tốn thêm một request nào.

Kiểu trả về ghi rõ vai trò của nó:

```ts
// src/server/services/upload.ts
export type UploadResult = {
  url: string
  size: number
  mime: string
  width: number
  height: number
  /** Ảnh 16px nhúng thẳng vào HTML, hiện mờ trong lúc ảnh thật đang tải. */
  blurDataUrl: string
}
```

Trên giao diện, `next/image` nhận chuỗi ấy qua thuộc tính `blurDataURL` cùng `placeholder="blur"`, và hiển thị nó phóng to kèm hiệu ứng làm mờ trong lúc ảnh thật đang tải. Người dùng thấy một khối màu đúng tông với ảnh sắp hiện — thay vì thấy một ô trắng, rồi ảnh nhảy vào.

Mười sáu pixel nghe ít, và nó đủ vì mục đích không phải cho người ta nhìn ra món đồ. Mục đích là cho họ biết chỗ ấy sắp có ảnh, và ảnh ấy tông màu gì.

---

## 22.7 Hai driver: local khi học, Blob khi deploy

Cùng một hàm `saveImage` ghi ảnh vào hai nơi khác nhau tuỳ môi trường:

```ts
// src/server/services/upload.ts
  if (process.env.UPLOAD_DRIVER === 'blob') {
    const uploaded = await uploadToBlob(filename, processed, 'image/webp')
    return { ...uploaded, width, height, blurDataUrl }
  }

  const dir = path.join(process.cwd(), 'public', 'uploads')
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, filename), processed)

  return {
    url: `/uploads/${filename}`,
    size: processed.byteLength,
    mime: 'image/webp',
    width,
    height,
    blurDataUrl,
  }
```

Driver mặc định là `local`: ghi thẳng vào `public/uploads/`, và trả về đường dẫn tương đối. Next.js phục vụ mọi thứ trong `public/` như file tĩnh, nên ảnh có thể xem được ngay.

`mkdir` với `recursive: true` tạo thư mục nếu chưa có và không báo lỗi nếu đã có — dòng này cần thiết vì `public/uploads/` không nằm trong Git (nó chứa dữ liệu người dùng, không phải mã nguồn), nên một người vừa clone dự án về sẽ không có nó.

Lý do cần driver thứ hai nằm ở comment đầu file:

```ts
// src/server/services/upload.ts
 * Hai driver: `local` ghi vào `public/uploads` (dùng khi học và khi chạy trên
 * máy mình), `blob` đẩy lên Vercel Blob (dùng khi deploy, vì filesystem của
 * Vercel là read-only và biến mất sau mỗi lần deploy).
```

Vercel — và phần lớn nền tảng serverless — chạy code trong một môi trường tạm thời, dựng lên khi có request và dọn đi sau đó. Filesystem ở đó chỉ đọc, trừ thư mục tạm; và kể cả ghi được thì thứ ghi ra cũng biến mất khi instance bị dọn. Ghi ảnh vào `public/uploads/` trên Vercel là ghi vào chỗ sẽ không còn.

Giải pháp là dịch vụ lưu trữ object bên ngoài:

```ts
// src/server/services/upload.ts
/**
 * Đẩy lên Vercel Blob bằng REST API thay vì SDK.
 *
 * Lý do không cài `@vercel/blob`: một dependency nữa chỉ để gọi đúng một
 * endpoint HTTP. Đoạn dưới đây làm đúng việc đó và đọc được từ đầu đến cuối.
 */
async function uploadToBlob(
  filename: string,
  buffer: Buffer,
  mime: string,
): Promise<{ url: string; size: number; mime: string }> {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) throw new UploadError('Chưa cấu hình BLOB_READ_WRITE_TOKEN.')

  const response = await fetch(`https://blob.vercel-storage.com/${encodeURIComponent(filename)}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${token}`,
      'x-content-type': mime,
      'x-api-version': '7',
      'x-add-random-suffix': '0',
      'x-cache-control-max-age': '31536000',
    },
    body: new Uint8Array(buffer),
  })

  if (!response.ok) {
    throw new UploadError(`Không tải được ảnh lên (HTTP ${response.status}).`)
  }

  const data = (await response.json()) as { url: string }
  return { url: data.url, size: buffer.byteLength, mime }
}
```

`x-add-random-suffix: '0'` tắt hành vi mặc định của Vercel Blob là chèn thêm một hậu tố ngẫu nhiên vào tên file. Tắt nó là hợp lý ở đây vì tên đã chứa một UUID rồi — thêm nữa chỉ làm URL dài hơn.

`x-cache-control-max-age: '31536000'` là 365 ngày. Cache lâu như vậy an toàn vì mỗi tên file là duy nhất và nội dung của nó không bao giờ đổi; muốn đổi ảnh thì upload file mới với tên mới.

Đổi driver là đổi đúng một biến trong `.env`:

```bash
# lostlink-school/.env
UPLOAD_DRIVER="local"
BLOB_READ_WRITE_TOKEN=""
```

> **GÕ GÌ, GÕ Ở ĐÂU.** Khi học và khi chạy trên máy mình, giữ `UPLOAD_DRIVER="local"` và để `BLOB_READ_WRITE_TOKEN` trống — không cần tài khoản Vercel để làm hết chương này. Kiểm tra thư mục `public/uploads/` sau khi upload thử một ảnh: mở terminal ở `lostlink-school/` rồi gõ `ls public/uploads/` trên Git Bash hoặc `Get-ChildItem public\uploads` trên PowerShell. Bạn sẽ thấy file `.webp` có tên dạng `2026-08-<uuid>.webp`, và một thư mục con `seed/` chứa ảnh do Chương 19 sinh ra. Thư mục này không nằm trong Git — kiểm tra `.gitignore` nếu bạn thấy Git đòi commit ảnh.

Chuỗi `/uploads` không chỉ sống ở file này, và đó là chỗ dễ sai khi ai đó dọn dẹp cấu trúc thư mục.

> **TỪ HỆ THỐNG THẬT.** Đường dẫn `/uploads` xuất hiện ở ba chỗ, và cả ba phải khớp nhau. Ở `src/server/services/upload.ts` là nơi ảnh được ghi ra và URL được sinh. Ở `src/lib/validation.ts`, `imageUrlSchema` chấp nhận chuỗi bắt đầu bằng `/uploads/` và từ chối chuỗi chứa `..`. Ở `src/proxy.ts`, `matcher` loại `uploads` khỏi danh sách đường dẫn đi qua proxy, để mỗi lần tải một tấm ảnh không kích hoạt một lần chạy hàm. Đổi tên thư mục mà quên một trong ba chỗ thì ảnh hoặc không hiện, hoặc hiện chậm mà không rõ vì sao.

---

## 22.8 Phía client: hai API trình duyệt ít gặp

Form báo tin của LostLink cho phép chọn ảnh, xem trước, xoá bớt, rồi mới gửi. Hai API trình duyệt làm được chuyện đó, và cả hai đều có một chi tiết đáng biết.

### `DataTransfer` để gán `input.files`

Bài toán: người dùng chọn ảnh ở bước 2 của form năm bước, xoá một tấm, thêm một tấm khác. Danh sách cuối cùng nằm trong React state. Nhưng thứ gửi lên server là `FormData` dựng từ các thẻ `<input>`, nên danh sách trong state phải quay lại được vào một `<input type="file">`.

Và ở đây gặp một rào chắn:

```tsx
// src/components/forms/report-form.tsx
/**
 * Đưa một File đã chọn trở lại vào form.
 *
 * Bài toán: người dùng chọn ảnh ở bước 2, nhưng `<input type="file">` không
 * gán giá trị bằng JavaScript được (vì lý do bảo mật — nếu gán được thì một
 * trang web có thể tự đính file bất kỳ trên máy bạn). Cách hợp lệ duy nhất là
 * dựng một `DataTransfer` rồi gán `input.files` từ đó.
 */
function HiddenFile({ name, file }: { name: string; file: File }) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const transfer = new DataTransfer()
    transfer.items.add(file)
    ref.current.files = transfer.files
  }, [file])

  return <input ref={ref} type="file" name={name} className="hidden" tabIndex={-1} aria-hidden />
}
```

Lý do trình duyệt cấm gán `input.value` cho ô chọn file đáng hiểu rõ. Nếu gán được, một trang web bất kỳ chỉ cần chạy một dòng `input.value = 'C:/Users/ban/Documents/cmnd.jpg'` rồi tự bấm nút gửi, và họ có file của bạn mà bạn không hề chọn. Hộp thoại chọn file tồn tại chính là để mỗi file gửi đi đều đi kèm một hành động có ý thức của người dùng.

`DataTransfer` là con đường hợp lệ, vì nó chỉ chứa được những `File` mà JavaScript **đã có trong tay** — tức là những file người dùng đã chọn qua hộp thoại hoặc đã kéo thả vào trang. Bạn không dựng được một `File` trỏ tới một đường dẫn tuỳ ý trên ổ đĩa; bạn chỉ đóng gói lại thứ mình đã được trao.

Ba thuộc tính cuối của thẻ input đều phục vụ accessibility: `className="hidden"` ẩn khỏi mắt, `tabIndex={-1}` bỏ khỏi thứ tự Tab, `aria-hidden` bỏ khỏi trình đọc màn hình. Một ô input ẩn mà vẫn nhận được focus là cái bẫy cho người dùng bàn phím — họ Tab tới một chỗ không nhìn thấy gì.

### `createObjectURL` và `revokeObjectURL`

Muốn hiện ảnh xem trước, cần một URL trỏ tới file người dùng vừa chọn. `URL.createObjectURL(file)` tạo ra một URL kiểu `blob:http://localhost:3000/<uuid>` trỏ vào bản sao file đang nằm trong bộ nhớ trình duyệt.

```ts
// src/components/forms/report-form.tsx
      accepted.push({ file, preview: URL.createObjectURL(file) })
```

Chi tiết đáng biết: URL ấy **không tự biến mất**. Trình duyệt giữ file trong bộ nhớ cho tới khi tab bị đóng hoặc cho tới khi bạn nói rõ là không cần nữa. Một người chọn rồi xoá hai chục tấm ảnh sáu megabyte sẽ để lại một trăm hai mươi megabyte không ai dùng trong RAM của trình duyệt.

Vì vậy có hai chỗ giải phóng. Một là khi người dùng xoá một ảnh:

```ts
// src/components/forms/report-form.tsx
  function removeImage(index: number) {
    setImages((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.preview)
      return prev.filter((_, i) => i !== index)
    })
  }
```

Hai là khi component bị gỡ khỏi trang:

```ts
// src/components/forms/report-form.tsx
  // Dọn URL xem trước khi component bị gỡ, nếu không trình duyệt giữ blob
  // trong bộ nhớ tới khi đóng tab.
  useEffect(() => {
    return () => images.forEach((image) => URL.revokeObjectURL(image.preview))
  }, [images])
```

Hàm trả về từ `useEffect` là hàm dọn dẹp — React gọi nó khi component bị gỡ, và cả khi effect chạy lại vì dependency đổi.

Còn một lớp kiểm tra nữa ở phía client, và đoạn code nói rõ nó không phải bảo mật:

```ts
// src/components/forms/report-form.tsx
  function addImages(files: FileList | null) {
    if (!files) return
    const room = rules.maxImagesPerItem - images.length
    if (room <= 0) {
      toast.error(`Mỗi tin chỉ đính được tối đa ${rules.maxImagesPerItem} ảnh.`)
      return
    }
    const accepted: Array<{ file: File; preview: string }> = []
    for (const file of Array.from(files).slice(0, room)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" không phải ảnh.`)
        continue
      }
      if (file.size > rules.maxImageBytes) {
        toast.error(`"${file.name}" nặng quá ${Math.round(rules.maxImageBytes / 1024 / 1024)} MB.`)
        continue
      }
      accepted.push({ file, preview: URL.createObjectURL(file) })
    }
    setImages((prev) => [...prev, ...accepted])
  }
```

Chú ý `file.type.startsWith('image/')` — đây chính là `Content-Type` mà Mục 22.3 nói là không đáng tin. Ở phía client nó vẫn đáng dùng, vì mục đích khác hẳn: báo cho người dùng biết ngay rằng họ chọn nhầm file, thay vì để họ điền hết năm bước rồi mới nhận lỗi. Kiểm tra thật vẫn là bốn bước ở server.

Cùng logic ấy áp dụng cho hạn mức năm ảnh và sáu megabyte: client kiểm để phản hồi nhanh, server kiểm để chặn thật. Cả hai đọc chung một hằng `rules`, nên hai con số không thể lệch nhau.

> **CHẾ ĐỘ HỎNG.** Ảnh xem trước hiện đúng lúc chọn rồi biến thành ô vỡ sau vài giây. Nguyên nhân gần như luôn là `revokeObjectURL` được gọi quá sớm — thường vì effect dọn dẹp có mảng dependency sai, khiến nó chạy lại và thu hồi URL đang được dùng. Kiểm bằng cách xem mảng dependency của effect dọn: nếu nó chứa một biến đổi ở mỗi lần render, effect sẽ dọn và dựng lại liên tục. Triệu chứng ngược lại — tab trình duyệt ăn dần bộ nhớ khi người dùng chọn rồi xoá nhiều ảnh — là dấu hiệu thiếu `revokeObjectURL`; kiểm bằng cách mở `chrome://blob-internals` và đếm số blob còn sống.

---

## 22.9 Tự kiểm tra

1. Nêu bốn lý do khiến upload file nguy hiểm hơn các biên giới nhận dữ liệu khác.
2. Kể bốn việc bắt buộc theo đúng thứ tự. Với mỗi cặp liền nhau, nói vì sao không đảo được.
3. Vì sao kiểm kích thước phải đứng trước `await file.arrayBuffer()`?
4. Ngoài `saveImage`, còn chỗ nào giới hạn số lượng và kích thước? Bỏ chỗ đó thì hỏng thế nào?
5. Vì sao `saveImages` chạy tuần tự thay vì `Promise.all`?
6. Ba nguồn thông tin nói một file là ảnh gì. Vì sao chỉ nguồn thứ ba đáng tin?
7. Magic number của JPEG và PNG là gì? Vì sao WebP cần kiểm hai cụm byte tách rời?
8. `subarray(0, 16)` khác `slice(0, 16)` ở chỗ nào, và vì sao khác biệt đó có ý nghĩa với file sáu megabyte?
9. Kiểm magic number là điều kiện cần hay điều kiện đủ? Nêu một file qua được bước này mà vẫn không dùng được.
10. Giải thích path traversal bằng ví dụ `../../.env`. Vì sao `path.join` không cứu bạn?
11. Vì sao lọc tên file bằng `replace('..', '')` là cách chữa sai? Cho một chuỗi vượt qua được nó.
12. Ba mảnh trong tên file mới lần lượt phục vụ việc gì?
13. Vì sao dùng `randomUUID()` chứ không dùng `Math.random()` hay hàm random có hạt giống ở Chương 19?
14. Bước "giải mã lại và ghi lại" đạt được bốn thứ. Kể ra và giải thích mỗi thứ bằng một câu.
15. EXIF chứa gì? Vì sao chuyện đó nghiêm trọng riêng với LostLink?
16. Vì sao ghi lại ảnh xoá được EXIF mà không cần một lệnh xoá metadata nào?
17. Polyglot file là gì? Vì sao bước bốn loại bỏ nó mà không cần nhận dạng nó?
18. `rotate()` không tham số làm gì? Vì sao nó bắt buộc phải có khi ta đã quyết định gỡ EXIF?
19. Vì sao `rotate()` xuất hiện hai lần trong `saveImage`? Bỏ lần thứ hai thì người dùng thấy gì?
20. `fit: 'inside'` và `withoutEnlargement: true` mỗi cái làm gì?
21. `blurDataUrl` là gì, dài bao nhiêu, và xuất hiện ở đâu trên giao diện?
22. Vì sao không thể dùng driver `local` khi deploy lên Vercel?
23. `x-add-random-suffix: '0'` tắt hành vi gì, và vì sao tắt được ở đây?
24. Vì sao trình duyệt cấm gán `input.value` cho ô chọn file? `DataTransfer` khác gì mà được phép?
25. Hai chỗ gọi `revokeObjectURL` là hai chỗ nào? Bỏ mỗi chỗ thì hậu quả khác nhau thế nào?
26. `file.type.startsWith('image/')` ở client dùng chính thứ mà server không tin. Vì sao vẫn hợp lý?

---

## 22.10 Prompt cho chương này

### Prompt 1 — Viết service nhận ảnh an toàn

```text
# ROLE
Bạn là security engineer viết luồng upload file cho một web app, quen với các
lỗi phổ biến của khâu này.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Next.js 16 App Router, TypeScript 5.9 strict, Node.js 20+, sharp ^0.35.
File chạy ở server, có `import 'server-only'` ở đầu.
Ảnh do học sinh chụp bằng điện thoại rồi upload qua form. Ảnh sẽ được hiển
thị công khai trên trang chi tiết của tin, ai cũng xem được mà không cần
đăng nhập.
Ảnh chụp bằng điện thoại mang theo metadata EXIF, trong đó có toạ độ GPS chỗ
chụp, và có thẻ Orientation quyết định chiều hiển thị.
Hằng cấu hình có sẵn ở '@/config/site': rules.maxImageBytes (6 MB) và
rules.maxImagesPerItem (5).
Ảnh sẽ đi qua `next/image`, cần biết trước width và height để tránh layout
shift, và cần một ảnh mờ nhúng thẳng vào HTML.

# GOAL
Viết module src/server/services/upload.ts export `saveImage(file: File)` và
`saveImages(files: File[])`, trả về { url, size, mime, width, height,
blurDataUrl }.
Kết quả cuối cùng là file mà `createItemAction` gọi được và mọi ảnh lưu ra
đều sạch metadata.

# CONSTRAINTS
- Không tin phần mở rộng của tên file
- Không tin header Content-Type do trình duyệt khai
- Không dùng tên file người dùng gửi lên cho bất kỳ việc gì
- Không dùng thư viện nhận dạng file bên ngoài; tự kiểm magic number
- Không dùng `any`
- Không gọi .withMetadata() của sharp

# RULES
1. Dòng đầu là comment ghi đường dẫn file, kèm khối comment liệt kê các bước
   bắt buộc theo đúng thứ tự và nói VÌ SAO thứ tự đó.
2. Kiểm kích thước trước khi đọc file vào bộ nhớ.
3. Nhận dạng định dạng bằng magic number, hỗ trợ JPEG, PNG, WebP và GIF.
   Với WebP phải kiểm cả cụm "RIFF" lẫn cụm "WEBP" ở vị trí byte thứ 8.
4. Sinh tên file mới bằng randomUUID từ node:crypto, kèm tiền tố năm-tháng
   để dễ dọn dẹp về sau. Đuôi file do server quyết định, không do input.
5. Giải mã lại và ghi lại ảnh bằng sharp. Xoay theo EXIF Orientation, thu nhỏ
   cạnh dài nhất về 1600 mà không phóng to ảnh nhỏ, xuất ra WebP.
6. Sinh thêm một ảnh 16 pixel mã hoá base64 làm blurDataUrl.
7. Bọc riêng phần xử lý ảnh trong try/catch, và biến lỗi giải mã thành một
   thông báo tiếng Việt nói người dùng cần làm gì.
8. Ném lỗi bằng một class UploadError riêng, không ném Error thường.

# OUTPUT
Trả về đúng một khối code TypeScript là toàn bộ nội dung file.
Không kèm lời dẫn, không giải thích ngoài comment trong code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Kiểm kích thước nằm trước arrayBuffer()
- [ ] Có bảng magic number cho đủ bốn định dạng, WebP kiểm hai cụm byte
- [ ] file.name không xuất hiện ở bất kỳ đâu trong file
- [ ] Có randomUUID từ node:crypto
- [ ] Có .rotate() không tham số, và nó xuất hiện cho cả ảnh chính lẫn ảnh mờ
- [ ] Có withoutEnlargement: true
- [ ] Không có .withMetadata()
- [ ] Mọi lỗi ném ra đều là UploadError
```

**Vì sao prompt này viết như vậy.** Hai câu ở CONTEXT về EXIF và về việc ảnh hiển thị công khai là hai câu ép mô hình tìm ra bước bốn. Nếu chỉ yêu cầu "nhận ảnh và lưu lại", lời giải tự nhiên nhất là ghi thẳng buffer ra đĩa — nhanh, đúng chức năng, và giữ nguyên toạ độ GPS của một học sinh trên một trang công khai. Nói ra **hậu quả** thay vì ra lệnh giúp mô hình hiểu vì sao và không "tối giản" bước đó đi. RULES số 3 nêu đích danh chi tiết WebP vì đây là chỗ mô hình hay sai: bảng magic number sinh ra theo trí nhớ thường chỉ kiểm bốn byte `RIFF`, và bảng ấy nhận nhầm file WAV là ảnh. Mục EVALUATION có dòng "file.name không xuất hiện ở bất kỳ đâu trong file" vì đó là thứ **grep được** — bạn kiểm lại kết quả bằng một lệnh tìm kiếm chứ không phải bằng cách đọc kỹ. CONSTRAINTS "không gọi .withMetadata()" chặn một sửa đổi có thiện chí mà tai hại: mô hình biết `sharp` mặc định xoá metadata, và đôi khi nó "sửa giúp" bằng cách giữ lại metadata cho ảnh "đầy đủ thông tin hơn".

### Prompt 2 — Viết component chọn ảnh phía client

```text
# ROLE
Bạn là React engineer viết component upload ảnh cho form nhiều bước, chú
trọng trải nghiệm trên điện thoại và không rò rỉ bộ nhớ.

# CONTEXT
Dự án LostLink School. React 19.2, Next.js 16 App Router, TypeScript strict.
Form là một thẻ <form action={serverAction}> duy nhất chia làm năm bước; các
bước không hiện được ẩn bằng CSS chứ không gỡ khỏi DOM, để FormData chứa đủ
mọi field khi bấm Gửi.
Người dùng chọn ảnh ở bước 2, có thể xoá bớt và chọn thêm, rồi gửi ở bước 5.
Danh sách ảnh cuối cùng nằm trong React state.
Trình duyệt KHÔNG cho gán input.value của <input type="file"> bằng JavaScript.
Cách hợp lệ duy nhất để đưa một File đã có vào input là dựng một DataTransfer.
URL sinh bởi URL.createObjectURL không tự giải phóng; trình duyệt giữ blob
trong bộ nhớ tới khi đóng tab hoặc tới khi gọi URL.revokeObjectURL.
Hằng cấu hình có sẵn: rules.maxImagesPerItem (5), rules.maxImageBytes (6 MB).
Thư viện toast có sẵn: `import { toast } from 'sonner'`.

# GOAL
Viết phần chọn ảnh của form: nút chọn file, lưới ảnh xem trước có nút xoá
từng ảnh, và cơ chế đưa danh sách cuối cùng trở lại vào form khi gửi.
Kết quả cuối cùng là đoạn code dán được vào src/components/forms/report-form.tsx.

# CONSTRAINTS
- Không dùng thư viện upload bên ngoài
- Không gán input.value hay input.files trực tiếp từ một chuỗi
- Không để một blob URL nào sống sót sau khi ảnh bị xoá hoặc component bị gỡ
- Không coi kiểm tra ở client là bảo mật; ghi rõ điều đó bằng comment
- Không dùng `any`

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Tách một component nhỏ chuyên việc đưa một File vào một input ẩn bằng
   DataTransfer, và giải thích bằng comment vì sao trình duyệt cấm cách trực
   tiếp.
3. Input ẩn phải không nhận được focus bằng phím Tab và không bị trình đọc
   màn hình đọc.
4. Gọi revokeObjectURL ở đúng hai chỗ: khi người dùng xoá một ảnh, và khi
   component bị gỡ.
5. Từ chối file không phải ảnh và file quá nặng ngay ở client, kèm toast nói
   rõ tên file nào bị từ chối và vì sao.
6. Cắt danh sách theo số ảnh còn được phép thêm, tính từ số ảnh đã có.
7. Mọi thông báo viết bằng tiếng Việt tự nhiên.

# OUTPUT
Trả về đúng một khối code TypeScript React. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Có DataTransfer và transfer.items.add
- [ ] Input ẩn có tabIndex -1 và aria-hidden
- [ ] revokeObjectURL xuất hiện đúng hai chỗ
- [ ] Effect dọn dẹp trả về một hàm, không gọi trực tiếp
- [ ] Có comment nói rõ kiểm tra ở client không phải bảo mật
- [ ] Số ảnh tối đa và kích thước tối đa đọc từ rules, không viết số cứng
```

**Vì sao prompt này viết như vậy.** Ba đoạn CONTEXT mô tả **ba ràng buộc của nền tảng** mà mô hình không tự nhớ: form một thẻ với các bước ẩn bằng CSS, lệnh cấm gán `input.value`, và chuyện blob URL không tự giải phóng. Thiếu đoạn thứ hai, mô hình viết `input.value = ...` và code chạy im lặng mà không có file nào được gửi — lỗi tệ nhất trong ba loại lỗi, vì không có thông báo nào. Thiếu đoạn thứ ba, không ai gọi `revokeObjectURL` và rò rỉ bộ nhớ chỉ lộ ra sau khi người dùng chọn hai chục tấm ảnh. RULES số 3 về `tabIndex` và `aria-hidden` là yêu cầu accessibility mà gần như không mô hình nào tự thêm, và bỏ nó tạo ra một cái bẫy thật: người dùng bàn phím Tab tới một ô vô hình rồi không hiểu con trỏ đang ở đâu. CONSTRAINTS "không coi kiểm tra ở client là bảo mật; ghi rõ bằng comment" vừa là ràng buộc kỹ thuật vừa là ràng buộc tài liệu — buộc viết ra thì người đọc code sau này không hiểu nhầm rằng đã có lớp bảo vệ ở đây.

### Prompt 3 — Rà soát một luồng upload có sẵn

```text
# ROLE
Bạn là security reviewer rà soát code, không sửa code trừ khi được yêu cầu.
Bạn chỉ báo cáo những gì thật sự thấy trong đoạn code được dán, không suy
đoán về phần không được dán.

# CONTEXT
Dự án Next.js App Router, TypeScript, Node.js, có thư viện sharp trong
package.json. Đoạn code cần rà soát là một luồng nhận ảnh từ form và lưu lên
server; nó được dán nguyên văn ở cuối prompt.
Ảnh sau khi lưu sẽ được phục vụ lại qua HTTP từ thư mục public, và hiển thị
công khai cho người không đăng nhập.
Bốn việc bắt buộc của một luồng upload an toàn:
  1. kiểm kích thước trước khi đọc file vào bộ nhớ
  2. nhận dạng định dạng bằng magic number, không tin extension và không tin
     Content-Type
  3. tự sinh tên file mới, không dùng tên người dùng gửi lên
  4. giải mã lại và ghi lại ảnh, để gỡ EXIF và loại payload giấu trong file

# GOAL
Rà soát đoạn code đã dán theo bốn việc trên cộng các lỗi thường gặp khác.
Kết quả cuối cùng là một báo cáo mà người viết code đọc xong biết phải sửa
gì trước, sửa gì sau.

# CONSTRAINTS
- Không viết lại toàn bộ file
- Không báo cáo lỗi phong cách, đặt tên biến hay định dạng code
- Không suy đoán về hàm hoặc file không được dán; nếu cần chúng để kết luận,
  ghi rõ là "cần xem thêm <tên>"
- Không dùng từ "có thể có lỗ hổng" mà không nêu được đường đi cụ thể từ đầu
  vào của kẻ tấn công tới hậu quả

# RULES
1. Bắt đầu bằng một bảng bốn dòng, mỗi dòng một việc trong bốn việc bắt buộc,
   ba cột: việc, có làm hay không, dòng số mấy.
2. Sau bảng, liệt kê từng phát hiện theo thứ tự mức độ giảm dần. Mỗi phát
   hiện gồm: mức độ (cao/trung bình/thấp), dòng số, đường đi tấn công viết
   thành một câu, và cách sửa ngắn gọn.
3. Với mỗi phát hiện mức cao, viết một chuỗi hoặc một file mẫu cụ thể mà kẻ
   tấn công sẽ gửi lên để khai thác.
4. Nếu một việc trong bốn việc đã được làm đúng, ghi rõ là đúng thay vì bỏ
   qua — người đọc cần biết chỗ nào không phải sửa.
5. Kết thúc bằng thứ tự sửa, đánh số, tối đa năm bước.

# OUTPUT
Trả về theo thứ tự: (1) bảng bốn dòng; (2) danh sách phát hiện;
(3) thứ tự sửa. Không kèm lời dẫn, không kèm code đã sửa.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Bảng có đúng bốn dòng và mỗi dòng trỏ tới một số dòng cụ thể
- [ ] Mỗi phát hiện mức cao đều có một ví dụ đầu vào cụ thể
- [ ] Không có phát hiện nào về phong cách code
- [ ] Không có kết luận nào dựa trên code không được dán
- [ ] Thứ tự sửa có tối đa năm bước và bước đầu là bước nguy hiểm nhất
```

**Vì sao prompt này viết như vậy.** Đây là loại prompt khác hẳn hai cái trên: nó không tạo code mà đánh giá code, và loại này thất bại theo một kiểu riêng — mô hình liệt kê ba mươi nhận xét chung chung, trong đó hai mươi lăm cái về đặt tên biến, và bạn không tìm ra lỗ hổng thật giữa đống ấy. CONSTRAINTS "không báo cáo lỗi phong cách" và RULES số 2 về thứ tự mức độ cùng nhắm vào chuyện đó. RULES số 3 — bắt viết ra một chuỗi hoặc file mẫu cụ thể — là bộ lọc mạnh nhất trong cả prompt: một phát hiện thật thì luôn viết ra được đầu vào khai thác, còn một phát hiện bịa thì không, nên yêu cầu này khiến những cảnh báo mơ hồ tự rụng. CONSTRAINTS về việc không suy đoán chặn thói quen tệ nhất khi nhờ AI rà soát: nó bình luận về những hàm nó chưa thấy, dựa trên tên hàm, và bạn mất một buổi kiểm tra những chỗ vốn không có vấn đề. RULES số 4 — ghi rõ chỗ nào đã đúng — phục vụ người đọc: một báo cáo chỉ liệt kê lỗi để lại cảm giác rằng mọi thứ đều hỏng, và người đọc không biết dừng ở đâu.

---

## 22.11 Nếu bị kẹt

**`Cannot find module 'sharp'` hoặc lỗi nhắc tới `libvips`.** `sharp` có phần mã máy biên dịch sẵn theo hệ điều hành và kiến trúc CPU. Chạy `npm install` lại; nếu vẫn lỗi, xoá `node_modules` cùng `package-lock.json` rồi cài lại. Trên Windows, lỗi này đôi khi do đường dẫn dự án chứa dấu tiếng Việt hoặc khoảng trắng — thử chuyển dự án sang thư mục có tên thuần ASCII.

**`ENOENT: no such file or directory, open '.../public/uploads/...'`.** Thư mục chưa tồn tại. Dòng `mkdir(dir, { recursive: true })` phải chạy trước `writeFile`. Nếu code đã có dòng đó mà vẫn lỗi, kiểm tra `process.cwd()` — khi chạy bằng một script ở thư mục khác, đường dẫn gốc không phải thư mục dự án.

**`File này không phải ảnh JPG, PNG, WebP hay GIF` với một ảnh rõ ràng là ảnh.** Ba khả năng: (1) ảnh ở định dạng HEIC — iPhone chụp mặc định ở định dạng này, và tuy trình duyệt thường tự chuyển sang JPEG khi upload, một số cấu hình thì không; đổi cài đặt Camera sang "Tương thích nhất" trên iPhone để thử; (2) file đã bị hỏng khi truyền; (3) bảng `SIGNATURES` bị sửa và dòng kiểm sai chỉ số byte.

**`Không đọc được ảnh này` sau khi qua được bước magic number.** `sharp` không giải mã nổi. Kiểm bằng cách mở file bằng trình xem ảnh của hệ điều hành — nếu nó cũng không mở được thì file hỏng thật. Nếu nó mở được mà `sharp` thì không, khả năng cao là định dạng có biến thể lạ; log lỗi thật ra console tạm thời bằng cách đổi `catch {` thành `catch (e) { console.error(e)` để xem `sharp` nói gì.

**Ảnh hiện nằm ngang dù chụp dọc.** Thiếu `.rotate()` trong pipeline, hoặc `.rotate()` được gọi **sau** `.resize()`. Thứ tự có ý nghĩa: xoay trước rồi mới thu nhỏ, vì `fit: 'inside'` tính theo chiều thật của ảnh.

**Ảnh mờ nằm ngang trong khi ảnh thật nằm dọc.** Thiếu `.rotate()` ở pipeline sinh `blurDataUrl`. Xem Mục 22.5.

**Ảnh lưu được nhưng không hiện trên trang.** Kiểm theo thứ tự: (1) file có thật trong `public/uploads/` không; (2) URL lưu trong database có bắt đầu bằng `/uploads/` không; (3) `matcher` của `src/proxy.ts` có loại `uploads` ra không — nếu không, proxy chạy cho mỗi ảnh và có thể chuyển hướng chúng; (4) `imageUrlSchema` ở `src/lib/validation.ts` có chấp nhận dạng URL đó không.

**`Chưa cấu hình BLOB_READ_WRITE_TOKEN` khi chạy trên máy mình.** Biến `UPLOAD_DRIVER` đang là `blob`. Đổi về `local` trong `.env` rồi khởi động lại `npm run dev`.

**Ảnh xem trước biến thành ô vỡ sau vài giây.** Xem hộp CHẾ ĐỘ HỎNG ở Mục 22.8.

**Form gửi đi nhưng server không nhận được ảnh nào.** Ba khả năng: (1) thẻ `<input type="file">` thiếu thuộc tính `name`, nên nó không vào `FormData`; (2) `name` không khớp với chuỗi trong `formData.getAll('images')`; (3) component `HiddenFile` không được render vì nằm trong một bước đã bị gỡ khỏi DOM — nhớ rằng các bước phải được ẩn bằng CSS chứ không bị gỡ.

**Đọc thêm ở đâu.** `sharp.pixelplumbing.com` là tài liệu chính thức; hai mục đáng đọc nhất là *Resizing images* và *Output options*. Với magic number của các định dạng khác, tra "list of file signatures" trên Wikipedia — bảng ở đó đầy đủ và có cả offset. Với các lỗi thường gặp của khâu upload, "OWASP File Upload Cheat Sheet" liệt kê đủ bốn việc trong chương này cộng vài việc nữa dành cho ứng dụng nhận file không phải ảnh. Với `DataTransfer` và blob URL, `developer.mozilla.org` có phần tham chiếu đầy đủ và ví dụ chạy được ngay trên trang.

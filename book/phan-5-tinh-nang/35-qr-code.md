# Chương 35 — Mã QR: nối thế giới thật vào hệ thống

> **Sau chương này bạn làm được gì**
> - Giải thích được vì sao mã QR chứa một URL ngắn chứ không chứa dữ liệu, và đổi tên phòng vẫn không phải in lại giấy
> - Sinh mã ngẫu nhiên bằng bảng chữ cái đã bỏ các ký tự dễ đọc nhầm, và nói được vì sao bỏ đúng những ký tự đó
> - Vẽ mã QR ra SVG và data URI bằng thư viện `qrcode`, rồi phục vụ SVG qua một Route Handler có cache một năm
> - Dựng trang in A4 dùng được trong hành lang thật, với `@media print` không đốt mực
> - Quét mã bằng camera điện thoại với `@zxing/browser`, nạp thư viện bằng dynamic import
> - Xử lý đủ ba trường hợp bắt buộc: quyền camera bị từ chối, trang không chạy HTTPS, và stream chưa được dọn khi rời trang
>
> **Bạn cần có trước:** Chương 9 (Next.js, Route Handler), Chương 31 (form nhiều bước), một chiếc điện thoại có camera.   **Thời gian ước lượng:** 200 phút

Có một thao tác trong LostLink mà người dùng hay bỏ dở nhất, và nó không phải thao tác khó nhất. Nó là ô "Nhặt được ở đâu".

Hình dung một bạn học sinh vừa nhặt được cái tai nghe ở hành lang tầng hai toà A, giữa giờ ra chơi năm phút. Bạn ấy mở điện thoại, vào trang báo nhặt được, chụp ảnh, gõ mô tả. Rồi tới ô địa điểm. Đây là hành lang gì? Tầng hai hay tầng ba? Toà A hay toà B — hai toà giống hệt nhau. Bạn ấy chọn đại một cái, hoặc bỏ trống, hoặc đóng trang lại vì trống báo vào lớp.

Địa điểm bị bỏ trống là mất mát lớn hơn nó có vẻ. Bộ matching ở Chương 24 dùng vị trí làm một trong sáu thành phần chấm điểm, chiếm 15% trọng số. Một tin không có vị trí là một tin bị cắt mất 15% khả năng tìm thấy chủ.

Cách sửa không nằm ở giao diện. Không có cách sắp xếp ô select nào giúp một người đang đứng giữa hành lang biết mình đang đứng ở đâu. Cách sửa nằm ở chỗ khác: **để bức tường tự nói ra nó là bức tường nào.**

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Trong siêu thị, mỗi món hàng có một mã vạch. Mã vạch đó không chứa giá tiền — nó chỉ chứa một dãy số. Máy quét đọc dãy số, tra vào máy tính của siêu thị, rồi mới biết đó là hộp sữa giá bao nhiêu. Nhờ vậy khi siêu thị đổi giá, họ sửa trong máy tính chứ không phải in lại nhãn cho từng hộp sữa. Mã QR dán trên tường trường học hoạt động y hệt: mã chỉ là dãy số, còn "đây là phòng A203" nằm trong database.

---

## 35.1 Ý tưởng, và cái nó tiết kiệm

Mỗi phòng học, mỗi hành lang, mỗi khu vực trong trường có một tờ giấy A4 dán tường. Trên tờ giấy có tên phòng, một mã QR to, và một dãy tám ký tự in dưới cùng.

Ai nhặt được đồ ở đó mở camera điện thoại, hướng vào mã, và trình duyệt mở ra một trang đã biết sẵn người dùng đang ở đâu. Bấm "Tôi nhặt được đồ ở đây", form báo nhặt hiện ra với ô địa điểm đã điền.

Comment đầu file service nói đúng giá trị của việc đó:

```ts
// src/server/services/qr.ts
/**
 * src/server/services/qr.ts — sinh và quản lý mã QR theo vị trí.
 *
 * Ý tưởng: mỗi phòng học, mỗi khu vực có một tờ giấy dán tường in mã QR.
 * Ai nhặt được đồ ở đó chỉ cần mở camera, quét mã, và form báo nhặt hiện ra
 * với ô địa điểm đã điền sẵn. Bớt được đúng thao tác mà người ta hay bỏ dở:
 * gõ tên phòng.
 *
 * Mã QR chứa một URL dạng `https://…/q/K7M2P9QW`. Không nhúng dữ liệu vào
 * chính mã, vì như vậy khi đổi tên phòng sẽ phải in lại toàn bộ giấy dán.
 */
```

Chú ý cách đặt vấn đề: không phải "thêm tính năng QR cho hiện đại", mà "bớt được đúng thao tác người ta hay bỏ dở". Một tính năng không trả lời được câu hỏi *nó bớt việc gì cho ai* thì thường là tính năng thừa.

---

## 35.2 Mã chứa URL, không chứa dữ liệu — và vì sao đó là quyết định đúng

Mã QR chứa được tới vài nghìn ký tự. Bạn hoàn toàn có thể nhét cả một chuỗi JSON vào đó:

```
{"building":"A","floor":2,"room":"A203","name":"Phòng học A203"}
```

Cách đó có một ưu điểm thật: quét xong là biết ngay mọi thứ, không cần gọi server. Và nó có một nhược điểm huỷ diệt: **thông tin đông cứng lại tại thời điểm in.**

Trường đổi số phòng sau đợt sửa chữa hè. Phòng A203 thành A205. Bây giờ mọi tờ giấy đã dán trên tường đang nói dối, và cách sửa duy nhất là in lại — chín mươi tờ, dán lại chín mươi chỗ, trong khi vẫn phải nhớ chỗ nào đã đổi chỗ nào chưa.

LostLink chọn cách còn lại. Mã QR chứa đúng một URL:

```ts
// src/server/services/qr.ts
/** URL mà mã QR trỏ tới. */
export function qrUrl(code: string): string {
  return `${siteConfig.url}/q/${code}`
}
```

Kết quả là một chuỗi kiểu `https://lostlink.school/q/K7M2P9QW`. Tám ký tự sau `/q/` là toàn bộ thông tin trong mã. Tên phòng, toà nhà, tầng, mô tả — tất cả nằm trong database, tra ra từ tám ký tự đó.

Đổi tên phòng bây giờ là sửa một dòng trong bảng `locations`. Tờ giấy trên tường không cần chạm tới.

Còn một lợi ích thứ hai, ít người nghĩ tới ngay: **URL ngắn thì mã QR có ô vuông to.** Mã QR mã hoá càng nhiều ký tự thì lưới ô vuông càng dày, và ô càng nhỏ thì càng khó quét từ xa hoặc dưới ánh sáng yếu. Một chuỗi JSON 80 ký tự tạo ra một mã dày đặc mà camera điện thoại cũ phải đưa lại gần 20cm mới bắt được. Một URL 35 ký tự tạo ra mã thưa, quét được từ một mét.

Trang đích cũng nói đúng lý do đó ngay ở comment đầu file:

```tsx
// src/app/q/[code]/page.tsx
/**
 * src/app/q/[code]/page.tsx — trang đích khi quét một mã QR.
 *
 * Đường dẫn cố tình rất ngắn (`/q/K7M2P9QW`) vì nó được in ra giấy: mã QR càng
 * chứa ít ký tự thì các ô vuông càng to, và càng dễ quét từ xa hoặc dưới ánh
 * sáng yếu ở hành lang.
 *
 * Trang này nằm ngoài route group `(app)` để nó nhẹ nhất có thể — người vừa
 * quét xong đang đứng giữa hành lang với mạng 3G.
 */
```

Đường dẫn là `/q/` chứ không phải `/quet-ma-qr/` — bốn ký tự tiết kiệm được không phải chuyện làm màu, chúng là bốn ký tự ít hơn trong lưới QR.

> **ĐÁNH ĐỔI.** Cách "mã chứa URL" đòi hỏi người quét phải có mạng. Không có mạng thì quét xong chỉ thấy trang lỗi, trong khi cách "mã chứa dữ liệu" vẫn hiện được tên phòng. Trong trường học có wifi phủ hành lang thì đánh đổi này gần như không tốn gì. Nếu bạn làm hệ thống tương tự cho một nơi không có mạng — kho hàng trong hầm, công trường — cân nhắc nhúng một phần dữ liệu tối thiểu vào mã và coi database là nguồn cập nhật khi có mạng.

---

## 35.3 Bảng chữ cái bỏ ký tự dễ nhầm

Mã tám ký tự được sinh ngẫu nhiên, nhưng không ngẫu nhiên từ toàn bộ bảng chữ cái.

```ts
// src/lib/ids.ts
/**
 * Bảng chữ cái bỏ các ký tự dễ đọc nhầm: 0/O, 1/I/l.
 * Mã QR dán ở hành lang sẽ có người gõ tay khi camera hỏng.
 */
const UNAMBIGUOUS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

const nanoQr = customAlphabet(UNAMBIGUOUS, 8)

/** Mã QR dán tại một vị trí. Ví dụ: "K7M2P9QW". */
export function newQrCode(): string {
  return nanoQr()
}
```

Đếm kỹ chuỗi `UNAMBIGUOUS`: bắt đầu từ `2` chứ không phải `0`, và trong phần chữ cái thiếu `I`, `L`, `O`. Ba mươi mốt ký tự thay vì ba mươi sáu.

Năm ký tự bị loại vì đúng một lý do: **có người sẽ gõ tay mã này.** Camera hỏng, ống kính mờ vì để trong túi quần, điện thoại đời cũ không quét được, hoặc đơn giản là người dùng đang dùng máy tính phòng máy. Lúc đó tám ký tự in dưới tờ giấy là đường thoát duy nhất.

Và khi người ta gõ tay từ một tờ giấy in:

- `0` và `O` gần như không phân biệt được ở font sans-serif thông thường.
- `1`, `I`, `l` cũng vậy — chữ I hoa, chữ l thường và số 1 vẽ gần giống nhau.

Một người gõ `KOM2P9QW` thay vì `K0M2P9QW` sẽ nhận thông báo "mã không tồn tại", thử lại, gõ sai tiếp, rồi bỏ cuộc. Loại năm ký tự đó ra khỏi bảng làm cho sai lầm ấy không thể xảy ra — không phải khó xảy ra, mà **không thể**.

Cái giá là không gian mã nhỏ đi: 31⁸ thay vì 36⁸. Con số nhỏ hơn vẫn là hơn tám trăm nghìn tỷ tổ hợp, còn số phòng trong một trường là vài trăm. Đánh đổi này không có mặt xấu nào đáng nói.

Cùng file còn có hai bảng chữ cái khác cho hai mục đích khác, và so sánh chúng cho thấy nguyên tắc chung:

```ts
// src/lib/ids.ts
const nanoQr = customAlphabet(UNAMBIGUOUS, 8)
const nanoHandover = customAlphabet('0123456789', 6)
const nanoToken = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 21)
```

Mã bàn giao chỉ có chữ số vì nó được **đọc thành tiếng** (Chương 34). Token cho link đặt lại mật khẩu dùng toàn bộ bảng chữ số vì nó không bao giờ được đọc hay gõ tay — nó nằm trong một đường link người dùng bấm vào. Mã QR nằm ở giữa: vừa được máy đọc, vừa có thể bị gõ tay.

**Mỗi mã được thiết kế theo cách nó sẽ được truyền đi.** Đó là quy tắc, và nó áp dụng được cho mọi mã bạn sẽ sinh sau này.

> **DỪNG LẠI VÀ THỬ.** In ra giấy hai dòng sau bằng font mặc định của Word, cỡ 12: `K0M2P9QW` và `KOM2P9QW`. Đưa cho một người bạn và nhờ họ gõ lại. Rồi thử với `1lI` và `l1I`. Năm phút này sẽ giải thích mục 35.3 tốt hơn bất kỳ đoạn văn nào.

---

## 35.4 Vẽ mã QR: SVG và data URI

Thư viện `qrcode` làm một việc duy nhất: nhận một chuỗi, trả về hình. Nó có nhiều dạng đầu ra; LostLink dùng hai.

```ts
// src/server/services/qr.ts
/** Sinh ảnh QR dạng data URI để nhúng thẳng vào trang in. */
export async function renderQrDataUrl(code: string): Promise<string> {
  return QRCode.toDataURL(qrUrl(code), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 512,
    color: { dark: '#0b1020', light: '#ffffff' },
  })
}

/** Sinh QR dạng SVG — nét sắc ở mọi khổ giấy, và nhẹ hơn PNG. */
export async function renderQrSvg(code: string): Promise<string> {
  return QRCode.toString(qrUrl(code), {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 1,
    color: { dark: '#0b1020', light: '#ffffff' },
  })
}
```

Bốn tuỳ chọn, mỗi cái có lý do.

**`errorCorrectionLevel: 'M'`** — mức sửa lỗi. Mã QR có khả năng đọc được cả khi bị che một phần, và mức này quyết định che được bao nhiêu. Bốn mức là `L` (khoảng 7%), `M` (15%), `Q` (25%), `H` (30%). Mức càng cao thì lưới càng dày, ô càng nhỏ. `M` là điểm cân bằng cho giấy dán tường: chịu được một vết bẩn, một góc bị bong, mà không làm mã dày quá.

**`margin: 1`** — viền trắng quanh mã, tính bằng số ô. Mặc định của thư viện là 4, quá rộng cho một tờ A4 muốn mã to. Nhưng không được đặt 0: chuẩn QR yêu cầu có vùng trắng quanh mã để máy quét nhận ra ranh giới, và mã sát mép giấy in ra thường không quét được.

**`width: 512`** chỉ có ở data URI, vì PNG là ảnh raster — số pixel phải quyết định từ trước. SVG không cần vì nó là hình vector, phóng to bao nhiêu cũng sắc.

**`color: { dark: '#0b1020', light: '#ffffff' }`** — không dùng đen tuyệt đối mà dùng màu nền tối của dự án, một sắc xanh rất sẫm. Độ tương phản với nền trắng vẫn thừa cho máy quét, và tờ giấy trông thuộc về cùng một hệ thống với trang web.

Vì sao có cả hai hàm? Trang in nhúng data URI thẳng vào thẻ `<img>` để không phải gọi thêm mấy chục request khi in bốn mươi tờ. Còn thẻ vị trí trong khu admin dùng SVG qua một endpoint riêng, để trình duyệt cache lại.

---

## 35.5 Route Handler trả SVG, cache một năm

```ts
// src/app/api/qr/[code]/route.ts
/**
 * src/app/api/qr/[code]/route.ts
 *
 * Trả ảnh QR dạng SVG cho một mã. Dùng ở trang in của admin và ở thẻ vị trí.
 *
 * SVG chứ không phải PNG vì QR sẽ được in ra giấy A4 rồi dán tường: SVG là
 * hình vector nên nét vẫn sắc ở mọi khổ, và file nhỏ hơn PNG cùng chất lượng.
 *
 * Chú ý cú pháp Next 16: `params` là một Promise, phải `await`.
 */

import { renderQrSvg } from '@/server/services/qr'

export const runtime = 'nodejs'

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params

  if (!/^[0-9A-Z]{6,12}$/i.test(code)) {
    return new Response('Mã không hợp lệ.', { status: 400 })
  }

  const svg = await renderQrSvg(code.toUpperCase())

  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      // Nội dung của một mã QR không bao giờ đổi, nên cache được rất lâu.
      'cache-control': 'public, max-age=31536000, immutable',
    },
  })
}
```

Ba mươi dòng, và mỗi phần trả lời một câu hỏi.

**Vì sao là Route Handler chứ không phải Server Action?** Vì đầu ra không phải dữ liệu cho React — nó là một file ảnh, và cái cần ở đây là một URL bỏ được vào `src` của thẻ `<img>`. Server Action không cho bạn một URL như vậy. Đây là một trong bốn tình huống thật sự cần `route.ts` mà Chương 9 đã liệt kê.

**Dòng regex** là kiểm tra đầu vào, và nó cần thiết ngay cả khi trông vô hại. `code` đến từ URL, tức là từ người dùng, tức là có thể là bất cứ gì. Không kiểm thì mọi chuỗi rác đều được đưa vào thư viện `qrcode` và sinh ra một hình — tốn CPU cho không ai. Regex chặn ở cửa: sáu tới mười hai ký tự, chỉ chữ và số.

**`code.toUpperCase()`** cho phép người dùng gõ `k7m2p9qw` và vẫn ra đúng mã. Chi tiết nhỏ, nhưng nó là chênh lệch giữa "chạy được" và "dùng được".

**Header `cache-control`** là phần đáng học nhất. Đọc từng mảnh:

- `public` — mọi cache đều được giữ, kể cả CDN, không chỉ trình duyệt của một người.
- `max-age=31536000` — giữ trong 31.536.000 giây, đúng một năm. Đây là giá trị lớn nhất mà thực tế nên dùng.
- `immutable` — lời hứa với trình duyệt: nội dung ở URL này **sẽ không bao giờ đổi**. Trình duyệt hiểu vậy thì thậm chí không gửi request kiểm tra lại, kể cả khi người dùng nhấn tải lại trang.

Lời hứa đó có giữ được không? Có, và đây là chỗ thiết kế ở mục 35.2 trả công. Mã `K7M2P9QW` luôn sinh ra đúng một hình QR, mãi mãi, vì hình chỉ mã hoá URL chứ không mã hoá tên phòng. Đổi tên phòng cũng không đổi hình. Nếu mã có nhúng dữ liệu, `immutable` sẽ là một lời nói dối, và người dùng sẽ nhìn thấy mã cũ trong cả năm sau khi bạn sửa.

**`export const runtime = 'nodejs'`** vì thư viện `qrcode` dùng API của Node. Edge Runtime không có chúng.

> **TỪ HỆ THỐNG THẬT.** Mở `http://localhost:3000/api/qr/K7M2P9QW` trong trình duyệt sau khi chạy seed. Bạn sẽ thấy một mã QR đen trên nền trắng. Bấm Ctrl+U để xem nguồn — đó là một file SVG với vài trăm thẻ `<rect>`, mỗi thẻ là một ô vuông. Mở tab Network, tải lại trang lần hai: dòng request hiện `(disk cache)` và kích thước 0 byte. Đó là `immutable` đang làm việc.

---

## 35.6 Sinh mã hàng loạt, và vì sao phải dùng lại mã cũ

Admin không tạo từng mã một. Họ chọn một loạt vị trí rồi bấm sinh.

```ts
// src/server/services/qr.ts
/**
 * Tạo mã QR cho một loạt vị trí. Vị trí nào đã có mã đang hoạt động thì
 * dùng lại mã cũ, để không phải thay giấy dán đã in.
 */
export async function generateQrCodes(locationIds: string[], createdById: string, label?: string) {
  const existing = await db.qrCode.findMany({
    where: { locationId: { in: locationIds }, isActive: true },
    select: { id: true, code: true, locationId: true },
  })
  const covered = new Set(existing.map((q) => q.locationId))
  const missing = locationIds.filter((id) => !covered.has(id))

  const created = await Promise.all(
    missing.map((locationId) =>
      db.qrCode.create({
        data: { code: newQrCode(), locationId, createdById, label: label || null },
        select: { id: true, code: true, locationId: true },
      }),
    ),
  )

  if (created.length > 0) {
    await audit({
      actorId: createdById,
      action: 'qr.generate',
      entity: 'QrCode',
      after: { count: created.length, locationIds: missing },
    })
  }

  return { created, reused: existing }
}
```

Hàm này **không bao giờ tạo mã thứ hai cho một vị trí đã có mã đang hoạt động**. Ba dòng đầu tra xem vị trí nào đã có, `Set` để tra nhanh, `missing` là phần còn lại, và chỉ phần còn lại mới được tạo.

Nghe như tối ưu vặt. Không phải. Hình dung không có nó: một hôm giám thị vào trang QR, chọn "Chọn tất cả", bấm sinh. Bốn mươi mã mới được tạo cho bốn mươi vị trí vốn đã có mã. Bốn mươi tờ giấy đang dán trên tường bây giờ trỏ tới những mã cũ — vẫn còn trong database, vẫn hoạt động, nhưng bên cạnh chúng có bốn mươi mã mới không ai in. Bảng QR trong admin có tám mươi dòng, một nửa số đó chưa từng được quét, và không ai biết dòng nào đang dán ở đâu.

Kết quả trả về `{ created, reused }` để giao diện nói cho người dùng biết chính xác chuyện gì vừa xảy ra:

```ts
// src/server/actions/admin.ts
  revalidatePath('/admin/qr')
  return succeed(
    `Đã tạo ${result.created.length} mã mới${
      result.reused.length > 0 ? `, dùng lại ${result.reused.length} mã đã có` : ''
    }.`,
    { created: result.created.length, reused: result.reused.length },
  )
```

"Đã tạo 3 mã mới, dùng lại 37 mã đã có" là một câu người dùng đọc xong thì hiểu ngay, và nó cũng ngăn họ bấm lại lần nữa vì tưởng chưa chạy.

Trang quản lý còn hiện một cột mà lúc mới làm bạn sẽ không nghĩ tới:

```tsx
// src/app/admin/qr/page.tsx
/**
 * src/app/admin/qr/page.tsx — quản lý mã QR.
 *
 * Một mã QR gắn với một vị trí, và nó tồn tại mãi. Đổi tên phòng không làm mã
 * hỏng, vì mã chỉ chứa một chuỗi ngẫu nhiên trỏ về database — không chứa tên
 * phòng. Nhờ vậy tờ giấy đã in không bao giờ phải in lại vì lý do đổi tên.
 *
 * Cột "Số lần quét" là dữ liệu đáng giá: mã nào không ai quét thì có thể dán
 * sai chỗ, dán quá cao, hoặc bị che.
 */
```

Số lần quét được tăng mỗi lần có người mở trang `/q/[code]`:

```ts
// src/server/services/qr.ts
  await db.qrCode
    .update({
      where: { id: qr.id },
      data: { scanCount: { increment: 1 }, lastScannedAt: new Date() },
    })
    .catch(() => {})
```

`.catch(() => {})` nuốt lỗi có chủ đích. Nếu việc đếm hỏng, người vừa quét mã vẫn phải xem được trang. Bộ đếm là dữ liệu phụ; nội dung trang là dữ liệu chính. Đây là cùng một nguyên tắc với `audit` ở Chương 34: **chức năng phụ hỏng không được làm hỏng chức năng chính.**

---

## 35.7 Trang đích: người vừa quét đang đứng ở hành lang

```tsx
// src/app/q/[code]/page.tsx
export default async function QrLandingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const qr = await resolveQrCode(code)
  if (!qr) notFound()

  const location = qr.location

  // Những tin gần đây gắn với đúng vị trí này. Rất hay có chuyện người nhặt
  // được đồ quét mã và thấy ngay tin báo mất của người kia ở cùng chỗ.
  const nearby = await db.item.findMany({
    where: { locationId: location.id, status: { in: ['ACTIVE', 'MATCHED'] } },
    select: itemCardSelect,
    orderBy: { createdAt: 'desc' },
    take: 4,
  })
```

Trang trả về hai lối đi, và cả hai đều mang theo vị trí:

```tsx
// src/app/q/[code]/page.tsx
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href={`/bao-nhat?vitri=${location.id}`}
                className="from-brand-600 to-aqua-500 group flex flex-col gap-2 rounded-2xl bg-gradient-to-br p-6 text-white transition-[filter] hover:brightness-110"
              >
                <HandHeart className="size-7" />
                <span className="text-lg font-semibold">Tôi nhặt được đồ ở đây</span>
                <span className="text-sm text-white/80">
                  Chụp ảnh, mô tả ngắn, và cho biết bạn giữ hay đã nộp văn phòng.
                </span>
              </Link>

              <Link
                href={`/bao-mat?vitri=${location.id}`}
                className="glass glass-hover group flex flex-col gap-2 rounded-2xl p-6"
              >
                <SearchX className="size-7 text-rose-300" />
                <span className="text-lg font-semibold">Tôi mất đồ ở đây</span>
                <span className="text-sm text-[var(--fg-muted)]">
                  Mô tả món đồ, hệ thống sẽ tìm trong các tin nhặt được.
                </span>
              </Link>
            </div>
```

Vị trí được truyền qua query parameter `?vitri=<id>` chứ không qua session hay cookie. Lý do: link đó copy được, gửi được, và mở lại vẫn ra đúng kết quả. Trạng thái nằm trên URL là trạng thái chia sẻ được — nguyên tắc đã gặp ở Chương 30 với bộ lọc feed, và nó áp dụng ở đây y hệt.

Danh sách "tin gần đây tại vị trí này" là một chi tiết nhỏ với hiệu ứng bất ngờ. Một bạn nhặt được cái ô ở sảnh, quét mã, và nhìn thấy ngay tin "Mất ô gấp màu xanh, sảnh chính, sáng nay" đăng cách đó bốn mươi phút. Hệ thống matching chưa cần chạy — hai người tìm thấy nhau chỉ vì cùng đứng ở một chỗ.

Còn một dòng đáng chú ý ở `generateMetadata`:

```tsx
// src/app/q/[code]/page.tsx
  return {
    title: qr ? `Bạn đang ở ${qr.location.name}` : 'Mã QR không hợp lệ',
    robots: { index: false },
  }
```

`robots: { index: false }` bảo công cụ tìm kiếm đừng lập chỉ mục trang này. Không phải vì nó bí mật, mà vì nó vô nghĩa với người tìm trên Google: bốn mươi trang gần giống hệt nhau, mỗi trang chỉ có ích cho người đang đứng đúng chỗ đó.

---

## 35.8 Trang in A4: ba quyết định cho hành lang thật

Đây là chỗ nhiều dự án học đường thất bại, và thất bại không phải vì code. Mã QR sinh ra rất đẹp trên màn hình, in ra thì nhỏ bằng con tem, dán lên tường thì không ai quét được, và hết một hộp mực vì trang web nền tối.

```tsx
// src/app/admin/qr/in/page.tsx
/**
 * src/app/admin/qr/in/page.tsx — trang in mã QR ra giấy A4.
 *
 * Ba điều khiến tờ giấy này dùng được trong hành lang thật, và cả ba đều là
 * quyết định có chủ đích:
 *
 *   1. **Mã QR to.** Ô vuông càng lớn thì camera càng bắt được từ xa và trong
 *      ánh sáng yếu. Mỗi tờ chỉ chứa hai mã, không nhồi tám mã cho tiết kiệm giấy.
 *   2. **In kèm mã chữ.** Camera hỏng, điện thoại cũ, hoặc ống kính mờ — lúc đó
 *      người ta gõ tay tám ký tự. Bảng chữ cái đã bỏ các ký tự dễ nhầm (0/O, 1/I).
 *   3. **Nền trắng, chữ đen.** Giao diện tối rất đẹp trên màn hình và rất tốn
 *      mực trên giấy. Quy tắc `@media print` trong globals.css lo việc này.
 */
```

**Quyết định một** hiện ra ở lưới: `sm:grid-cols-2` và mỗi thẻ chiếm `print:h-[48vh]` — nghĩa là hai tờ trên một trang A4, mỗi tờ gần nửa chiều cao trang. Cắt đôi là ra hai tờ dán tường.

Cám dỗ ở đây rất lớn: tám mã một trang thì bốn mươi vị trí chỉ tốn năm tờ giấy thay vì hai mươi. Nhưng mã QR in ở khổ 4cm dán trên tường cao 1m8 thì phải đứng sát mới quét được, mà hành lang giờ ra chơi thì không ai đứng sát tường được. Tiết kiệm mười lăm tờ giấy để đánh đổi lấy một hệ thống không ai dùng là một phép tính sai.

**Quyết định hai** là dòng cuối tờ giấy:

```tsx
// src/app/admin/qr/in/page.tsx
            <div>
              <p className="text-sm font-semibold print:text-slate-900">
                Nhặt được đồ ở đây? Quét mã này.
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)] print:text-slate-600">
                Camera không quét được thì mở {siteConfig.url.replace(/^https?:\/\//, '')}/quet-qr rồi
                nhập mã dưới đây.
              </p>
            </div>

            <p className="font-mono text-2xl font-bold tracking-[0.3em] print:text-slate-900">
              {qr.code}
            </p>
```

Mã in cỡ chữ 24px, font mono, giãn chữ `0.3em`. Font mono để mỗi ký tự chiếm cùng chiều rộng, dễ dò từng ký tự khi gõ. Giãn chữ để mắt không dính hai ký tự liền nhau thành một. Và tất nhiên, bảng chữ cái ở mục 35.3 khiến việc gõ tay này khả thi ngay từ đầu.

**Quyết định ba** nằm ở `globals.css`:

```css
/* src/app/globals.css */
@media print {
  .no-print {
    display: none !important;
  }
  body {
    background: #fff !important;
    color: #000 !important;
  }
  .glass {
    background: #fff !important;
    backdrop-filter: none !important;
    border: 1px solid #ddd !important;
  }
}
```

`@media print` là một media query giống `@media (max-width: 640px)`, chỉ khác là nó áp dụng khi trang được in hoặc xem trước khi in. Ba quy tắc trong đó làm ba việc: giấu những phần không nên in (`.no-print` gắn cho thanh điều hướng và mấy dòng mẹo), lật nền tối thành nền trắng, và biến hiệu ứng kính mờ thành viền xám mảnh — vì `backdrop-filter` in ra thường thành một mảng xám đặc.

`!important` ở đây là đúng chỗ. Tailwind sinh ra hàng nghìn class có độ ưu tiên riêng, và quy tắc in phải thắng tất cả chúng.

Trang cũng nhắc người dùng cấu hình máy in:

```tsx
// src/app/admin/qr/in/page.tsx
        <p className="text-sm text-[var(--fg-muted)]">
          {codes.length} tờ. Nhấn Ctrl+P (hoặc Cmd+P) để in, chọn khổ A4, bỏ tick phần header/footer.
        </p>
```

"Bỏ tick phần header/footer" là chi tiết một người từng in thật mới nghĩ ra: mặc định trình duyệt in thêm URL và số trang ở lề, và chúng chiếm mất chỗ.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở trình duyệt tại `http://localhost:3000/admin/qr/in` sau khi đã đăng nhập bằng tài khoản giám thị. Nhấn `Ctrl+P` trên Windows. Trong hộp thoại in, chọn "Save as PDF" thay vì máy in thật, chọn khổ A4, bỏ tick "Headers and footers". Mở file PDF ra và **đo thử bằng thước**: mã QR nên rộng ít nhất 5cm. Nhỏ hơn thế thì tăng `width` trong `renderQrDataUrl` hoặc giảm số cột trong lưới.

> **CHẾ ĐỘ HỎNG.** In ra giấy mà mã QR hiện thành một ô đen đặc, hoặc không hiện gì. Nguyên nhân gần như luôn là một trong ba: máy in đang ở chế độ tiết kiệm mực nên lưới bị nhoè thành mảng; trình duyệt bật "Background graphics" tắt nên `<img>` data URI không được in — bật lại trong hộp thoại in; hoặc bạn đang xem trang ở chế độ tối và quy tắc `@media print` chưa được nạp vì file `globals.css` chưa import. Thử lần lượt theo thứ tự đó.

---

## 35.9 Quét bằng camera: `@zxing/browser` và dynamic import

Đọc mã QR trong trình duyệt cần hai thứ: lấy được hình từ camera, và giải mã hình đó. Trình duyệt cho bạn thứ nhất qua `navigator.mediaDevices.getUserMedia`. Thứ hai cần thư viện, và LostLink dùng `@zxing/browser`.

```tsx
// src/components/qr/qr-scanner.tsx
'use client'

/**
 * src/components/qr/qr-scanner.tsx — quét mã QR bằng camera điện thoại.
 *
 * Dùng `@zxing/browser`, thư viện đọc mã vạch chạy hoàn toàn trong trình duyệt.
 * Không có ảnh nào rời khỏi máy người dùng: khung hình được giải mã ngay tại
 * chỗ, và chỉ chuỗi kết quả mới đi tiếp.
 *
 * Ba thứ bắt buộc phải xử lý, và mỗi thứ đều đã làm hỏng một bản nháp:
 *
 *   1. **Quyền camera.** Người dùng có thể từ chối. Khi đó phải hiện đường
 *      thoát khác (nhập mã bằng tay), không để họ mắc kẹt.
 *   2. **HTTPS.** Trình duyệt chỉ cho truy cập camera trên trang HTTPS hoặc
 *      localhost. Chạy thử qua địa chỉ IP trong mạng LAN sẽ bị chặn.
 *   3. **Dọn dẹp.** Không tắt stream khi rời trang thì đèn camera vẫn sáng và
 *      pin vẫn tụt. Đây là lỗi người dùng nhìn thấy được ngay.
 */
```

Câu "không có ảnh nào rời khỏi máy người dùng" đáng nói với nhà trường khi trình bày dự án. Toàn bộ việc giải mã chạy trong trình duyệt; server không nhận khung hình nào. Với một hệ thống dùng camera trong trường học, đó là điều đầu tiên phụ huynh sẽ hỏi.

Phần nạp thư viện:

```tsx
// src/components/qr/qr-scanner.tsx
    try {
      // Nạp thư viện ngay lúc cần chứ không lúc tải trang: nó nặng khoảng
      // vài trăm kilobyte và phần lớn người vào trang sẽ không quét.
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      const reader = new BrowserQRCodeReader()

      const controls = await reader.decodeFromVideoDevice(
        undefined, // undefined = để trình duyệt tự chọn, thường là camera sau
        videoRef.current!,
        (result, error) => {
          if (result) handleCode(result.getText())
          // `error` bắn liên tục ở mỗi khung hình không có mã — bỏ qua là đúng.
          void error
        },
      )

      controlsRef.current = controls
      setStatus('scanning')
    } catch (error) {
```

`await import('@zxing/browser')` là **dynamic import** — nhập module tại thời điểm chạy thay vì tại thời điểm dựng bundle. Khác biệt rất cụ thể: với `import` thường ở đầu file, thư viện nằm trong gói JavaScript mà mọi người tải về khi mở trang. Với dynamic import, nó nằm trong một file riêng chỉ được tải khi dòng này chạy — tức là khi người dùng bấm nút "Bật camera".

Phần lớn người mở trang `/quet-qr` sẽ quét thật, nên nghe như không tiết kiệm được gì. Nhưng bundle của Next.js được chia theo route, và thư viện này nếu import tĩnh sẽ dính vào chunk chung nếu có bất kỳ component nào khác chạm tới nó sau này. Dynamic import cắt hẳn khả năng đó.

`decodeFromVideoDevice` nhận ba tham số. Tham số đầu là id thiết bị; truyền `undefined` để trình duyệt tự chọn — trên điện thoại, mặc định là camera sau, đúng cái bạn cần. Tham số hai là thẻ `<video>` để thư viện gắn stream vào. Tham số ba là callback chạy ở **mỗi khung hình**.

Dòng `void error` đáng dừng lại. Callback được gọi khoảng ba mươi lần một giây, và trong đa số lần đó không có mã QR nào trong khung — thư viện báo lỗi "không tìm thấy". Đó là hoạt động bình thường, không phải sự cố. Viết `void error` thay vì bỏ trống là cách nói với người đọc code: *tôi biết có tham số này, tôi cố ý không dùng*. Bỏ trống thì ESLint kêu, còn `console.error(error)` thì làm ngập console ba mươi dòng mỗi giây.

Khi có kết quả:

```tsx
// src/components/qr/qr-scanner.tsx
  const handleCode = useCallback(
    (text: string) => {
      // Mã có thể là URL đầy đủ ("https://…/q/K7M2P9QW") hoặc chỉ phần mã.
      const match = /\/q\/([0-9A-Z]{6,12})/i.exec(text) ?? /^([0-9A-Z]{6,12})$/i.exec(text.trim())
      if (!match) {
        setMessage('Mã này không phải mã của LostLink School.')
        return
      }
      controlsRef.current?.stop()
      router.push(`/q/${match[1]!.toUpperCase()}`)
    },
    [router],
  )
```

Hai regex nối bằng `??`: thử khớp dạng URL trước, không được thì thử khớp dạng mã trần. Cùng một hàm phục vụ được cả camera (đọc ra URL đầy đủ) lẫn ô nhập tay (người dùng gõ tám ký tự).

`controlsRef.current?.stop()` **trước** khi chuyển trang. Nếu không dừng, stream còn sống trong lúc Next.js đang chuyển route, và trên vài trình duyệt điện thoại đèn camera sáng thêm mấy giây sau khi trang đã đổi.

Và câu lỗi khi không khớp là "Mã này không phải mã của LostLink School", không phải "Invalid QR code". Người dùng vừa quét trúng mã QR trên vỏ hộp sữa cần biết mình quét nhầm, chứ không cần biết regex nào thất bại.

---

## 35.10 Ba thứ bắt buộc xử lý

Ba mục nhỏ dưới đây là phần tách một bản demo khỏi một tính năng dùng được.

### Thứ nhất: quyền camera bị từ chối

```tsx
// src/components/qr/qr-scanner.tsx
    } catch (error) {
      const name = (error as { name?: string })?.name
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStatus('denied')
        setMessage(
          'Bạn đã từ chối quyền camera. Mở phần cài đặt quyền của trình duyệt để bật lại, hoặc nhập mã bằng tay.',
        )
      } else if (name === 'NotFoundError') {
        setStatus('error')
        setMessage('Không tìm thấy camera nào trên thiết bị này.')
      } else {
        setStatus('error')
        setMessage('Không mở được camera. Thử tải lại trang, hoặc nhập mã bằng tay.')
      }
    }
```

Trình duyệt hỏi quyền camera đúng một lần. Người dùng bấm "Chặn" — có thể vì đang vội, có thể vì bấm nhầm — và từ đó trở đi mọi lời gọi `getUserMedia` đều ném lỗi ngay, không hỏi lại.

Ba nhánh xử lý ba tình huống khác nhau, và mỗi nhánh nói cho người dùng biết **làm gì tiếp**. `NotAllowedError` nghĩa là bị từ chối quyền — hướng dẫn mở cài đặt, và nhắc luôn đường thoát. `NotFoundError` nghĩa là máy không có camera — không có gì để bật lại, chỉ còn cách nhập tay. Nhánh cuối gom mọi thứ còn lại, và câu chữ chung chung nhưng vẫn kèm hai lối đi.

Điều **không** được làm ở đây: hiện một màn hình trắng, hoặc hiện chữ "Error", hoặc chỉ log ra console. Người đang cầm điện thoại ở hành lang không mở được console.

### Thứ hai: HTTPS bắt buộc

Trình duyệt hiện đại chỉ cho phép truy cập camera trên **secure context** — ngữ cảnh an toàn. Có đúng hai loại được coi là an toàn: trang phục vụ qua HTTPS, và `localhost`.

Hệ quả rất cụ thể cho việc chạy thử. `npm run dev` in ra `http://localhost:3000`, và mở địa chỉ đó trên máy tính thì camera chạy bình thường. Nhưng bạn muốn thử trên điện thoại thật, nên mở `http://192.168.1.7:3000` — cùng máy chủ, cùng code, và camera không mở được. Không phải code sai. `192.168.1.7` không phải `localhost`, và `http://` không phải `https://`.

Code kiểm tra khả năng dùng camera ngay từ đầu:

```tsx
// src/components/qr/qr-scanner.tsx
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      setMessage(
        'Trình duyệt này không cho phép dùng camera. Trên máy tính, hãy nhập mã bằng tay ở ô bên dưới.',
      )
      return
    }
```

`navigator.mediaDevices` là `undefined` trong ngữ cảnh không an toàn — không phải một object rỗng, mà không tồn tại. Optional chaining `?.` chặn được cả hai khả năng.

Có ba cách để thử camera trên điện thoại thật trong lúc phát triển. Một là dùng `ngrok` hoặc dịch vụ tương tự để có một URL HTTPS công khai trỏ về máy bạn. Hai là deploy một bản lên Vercel — Vercel cấp HTTPS mặc định. Ba là cấu hình Next.js chạy dev với chứng chỉ tự ký. Cách thứ hai đơn giản nhất và cũng là cách nên dùng, vì nó thử luôn cả điều kiện production.

### Thứ ba: dọn stream khi rời trang

```tsx
// src/components/qr/qr-scanner.tsx
  useEffect(() => {
    return () => controlsRef.current?.stop()
  }, [])
```

Bốn dòng, và chúng là bốn dòng người ta hay quên nhất.

`useEffect` với mảng phụ thuộc rỗng chạy một lần khi component được gắn vào cây. Hàm nó **trả về** — gọi là cleanup function — chạy khi component bị gỡ ra. Ở đây cleanup gọi `stop()` trên đối tượng điều khiển mà `decodeFromVideoDevice` trả về, và `stop()` tắt hẳn stream camera.

Bỏ đoạn này đi thì chuyện gì xảy ra? Người dùng quét xong, chuyển sang trang khác. Component `QrScanner` biến mất khỏi màn hình. Nhưng stream camera vẫn sống, vì không ai bảo nó dừng. Đèn xanh cạnh camera vẫn sáng. Pin vẫn tụt. Trên một số điện thoại Android, ứng dụng camera khác không mở được vì camera đang bị chiếm.

Đây là loại lỗi rất dễ bỏ qua khi test trên máy tính — màn hình vẫn chạy, không có gì báo động — và rất dễ bị người dùng phát hiện trên điện thoại, vì đèn camera là thứ ai cũng nhìn thấy.

`controlsRef` là một `useRef` chứ không phải `useState`, và đó là lựa chọn đúng: giá trị này không bao giờ cần vẽ lại giao diện khi đổi, nó chỉ cần sống sót qua các lần render để cleanup còn với tới được.

> **ĐÁNH ĐỔI.** `@zxing/browser` cộng `@zxing/library` là vài trăm kilobyte. Có những cách nhẹ hơn: `BarcodeDetector` là API có sẵn trong trình duyệt, không cần thư viện nào, nhưng tới thời điểm dự án này được viết nó chỉ chạy trên Chrome Android và một phần Chrome desktop — Safari trên iPhone không có. Với một trường học nơi iPhone chiếm phần lớn, chọn API đó nghĩa là một nửa học sinh không quét được. Vài trăm kilobyte tải một lần rồi cache là cái giá rẻ hơn.

---

## 35.11 Đường thoát: nhập mã bằng tay

Mọi thứ ở mục 35.10 dẫn tới cùng một kết luận: camera có thể không dùng được, vì rất nhiều lý do khác nhau, và không lý do nào là lỗi của người dùng. Nên phải có đường khác.

```tsx
// src/components/qr/qr-scanner.tsx
      <div className="glass max-w-md space-y-3 rounded-2xl p-5">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Keyboard className="size-4" />
          Hoặc nhập mã dưới tờ giấy
        </p>
        <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
          Mỗi tờ giấy QR đều in kèm một mã 8 ký tự ở dưới. Gõ mã đó vào đây nếu camera không dùng
          được.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            handleCode(manual)
          }}
          className="flex gap-2"
        >
          <Input
            value={manual}
            onChange={(event) => setManual(event.target.value.toUpperCase())}
            placeholder="K7M2P9QW"
            maxLength={12}
            className="font-mono tracking-[0.18em] uppercase"
            aria-label="Mã QR"
          />
          <button
            type="submit"
            disabled={manual.length < 6}
            className="from-brand-600 to-aqua-500 h-12 shrink-0 rounded-xl bg-gradient-to-r px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Đi tới
          </button>
        </form>
      </div>
```

Ô nhập này **luôn hiện**, kể cả khi camera đang chạy tốt. Không giấu nó sau một nút "gặp vấn đề?" — người đang gặp vấn đề là người ít có kiên nhẫn đi tìm nhất.

Bốn chi tiết nhỏ đáng chép lại:

`onChange` gọi `.toUpperCase()` ngay khi gõ, nên người dùng thấy chữ hoa hiện ra dù họ gõ thường. Kết hợp với `className="uppercase"` để hiển thị nhất quán, và với `code.toUpperCase()` ở phía server — ba lớp cùng chấp nhận cả hoa lẫn thường.

`font-mono tracking-[0.18em]` cho ô nhập, giống hệt cách mã được in trên giấy. Người dùng đang dò từng ký tự từ tờ giấy sang màn hình, và hai bên nhìn giống nhau thì dò dễ hơn.

`disabled={manual.length < 6}` khoá nút cho tới khi đủ ký tự tối thiểu. Không phải để chặn — server vẫn kiểm — mà để người dùng không bấm rồi nhận lỗi.

`aria-label="Mã QR"` vì ô này không có `<label>` nhìn thấy được. Trình đọc màn hình cần một cái tên; Chương 41 sẽ nói kỹ hơn.

Cuối cùng, đường thoát này chỉ có nghĩa vì tờ giấy in kèm mã chữ (mục 35.8) và vì mã dùng bảng chữ cái không gây nhầm (mục 35.3). Ba quyết định ở ba file khác nhau, và chúng chỉ có giá trị khi đủ cả ba.

> **DỪNG LẠI VÀ THỬ.** Mở `/quet-qr` trên máy tính, bấm "Bật camera", rồi bấm "Chặn" khi trình duyệt hỏi quyền. Xem màn hình chuyển sang trạng thái nào và câu chữ nói gì. Sau đó vào cài đặt quyền của trình duyệt (biểu tượng ổ khoá cạnh thanh địa chỉ), xoá quyền đã lưu, tải lại trang và thử lại. Bạn vừa đi qua đúng đường mà một học sinh bấm nhầm sẽ đi.

---

## 35.12 Tự kiểm tra

1. Mã QR của LostLink chứa gì? Kể **hai** lợi ích của việc không nhúng dữ liệu vào mã.
2. Trường đổi tên phòng A203 thành A205. Với thiết kế hiện tại, phải làm những gì? Với thiết kế nhúng dữ liệu thì phải làm những gì?
3. Bảng `UNAMBIGUOUS` bỏ năm ký tự nào, và vì sao đúng năm ký tự đó?
4. Mã bàn giao ở Chương 34 chỉ dùng chữ số, mã QR dùng 31 ký tự, token đặt lại mật khẩu dùng 36. Giải thích quy tắc chung quyết định ba lựa chọn khác nhau này.
5. `errorCorrectionLevel: 'M'` nghĩa là gì? Đặt `'H'` thì được gì và mất gì?
6. Vì sao `margin` không được đặt về 0?
7. Route Handler QR trả header `cache-control: public, max-age=31536000, immutable`. Lời hứa `immutable` có giữ được không, và nhờ quyết định thiết kế nào ở mục 35.2?
8. `generateQrCodes` dùng lại mã cũ thay vì tạo mã mới. Mô tả tình huống hỏng nếu bỏ đoạn đó đi.
9. Vì sao lời gọi tăng `scanCount` có `.catch(() => {})`?
10. Kể ba quyết định thiết kế của trang in A4 và nêu hậu quả cụ thể nếu bỏ từng cái.
11. `@media print` làm ba việc trong `globals.css`. Kể tên và giải thích vì sao dùng `!important`.
12. `await import('@zxing/browser')` khác `import ... from '@zxing/browser'` ở đầu file như thế nào?
13. Vì sao callback của `decodeFromVideoDevice` có dòng `void error` thay vì log lỗi ra?
14. Bạn chạy `npm run dev`, mở `http://192.168.1.7:3000/quet-qr` trên điện thoại và camera không bật. Giải thích nguyên nhân và nêu ba cách sửa.
15. Bốn dòng `useEffect` cuối cùng làm gì? Người dùng nhìn thấy triệu chứng gì nếu xoá chúng?
16. Vì sao ô nhập mã bằng tay luôn hiện, không giấu sau một nút "gặp vấn đề"?

---

## 35.13 Prompt cho chương này

### Prompt 1 — Service sinh và quản lý mã QR theo vị trí

```text
# ROLE
Bạn là backend engineer viết tầng service cho Next.js 16 App Router, dùng Prisma 7,
TypeScript strict, và thư viện qrcode phiên bản 1.5.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường học.
Stack: Next.js 16.3, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17, qrcode 1.5.
Đã có sẵn:
  - src/server/db.ts export const db
  - src/config/site.ts export siteConfig với field url (ví dụ "https://lostlink.school")
  - src/lib/ids.ts export function newQrCode(): string — sinh 8 ký tự từ bảng chữ cái
    đã bỏ 0, O, 1, I, L
  - src/server/services/audit.ts export async function audit(...)
  - model QrCode: id, code (unique), label, scanCount, lastScannedAt, isActive,
    locationId, createdById
  - model Location: id, code, name, type, building, floor, description
Mã QR sẽ được IN RA GIẤY A4 rồi dán tường. Tờ giấy đã in không được phép trở nên vô nghĩa
khi nhà trường đổi tên phòng.

# GOAL
Tạo file src/server/services/qr.ts với các hàm: qrUrl, renderQrDataUrl, renderQrSvg,
generateQrCodes, resolveQrCode, listQrCodesForPrint. Kết quả cuối cùng là một file
compile được, phục vụ được cả trang in lẫn trang đích khi quét.

# CONSTRAINTS
- Dòng đầu là 'server-only', dòng thứ hai là comment ghi đường dẫn file
- Mã QR chỉ được mã hoá một URL, tuyệt đối không nhúng tên phòng hay bất kỳ dữ liệu nào khác
- Không dùng any
- Không throw khi việc đếm số lần quét thất bại
- generateQrCodes không được tạo mã thứ hai cho một vị trí đã có mã đang hoạt động

# RULES
1. qrUrl(code) trả về `${siteConfig.url}/q/${code}` — đường dẫn ngắn có chủ đích.
2. renderQrDataUrl dùng QRCode.toDataURL với errorCorrectionLevel 'M', margin 1, width 512.
3. renderQrSvg dùng QRCode.toString với type 'svg', cùng errorCorrectionLevel và margin.
4. generateQrCodes(locationIds, createdById, label?) trả về { created, reused }: tra
   những vị trí đã có mã isActive trước, chỉ tạo cho phần còn thiếu, và ghi audit khi
   có mã mới được tạo.
5. resolveQrCode(code) tra mã không phân biệt hoa thường, trả null khi không tìm thấy
   hoặc mã đã tắt, và tăng scanCount kèm lastScannedAt bằng một lời gọi có .catch rỗng.
6. listQrCodesForPrint trả về mảng có thêm dataUrl và url cho mỗi mã, sắp xếp theo
   toà nhà rồi tới mã vị trí.
7. Comment đầu file giải thích vì sao mã chứa URL chứ không chứa dữ liệu.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn,
không ví dụ cách dùng, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có chỗ nào đưa tên phòng, toà nhà hay tầng vào chuỗi được mã hoá thành QR
- [ ] generateQrCodes tra mã đã có TRƯỚC khi tạo, và trả về cả created lẫn reused
- [ ] resolveQrCode dùng toUpperCase và trả null khi isActive là false
- [ ] Lời gọi tăng scanCount có .catch để không làm hỏng việc đọc trang
- [ ] Không có any, mọi hàm async đều khai kiểu trả về
```

**Vì sao prompt này viết như vậy.** Hai câu cuối CONTEXT — "sẽ được in ra giấy" và "tờ giấy đã in không được trở nên vô nghĩa" — biến một yêu cầu kỹ thuật thành một ràng buộc vật lý, và ràng buộc vật lý là thứ mô hình tuân thủ tốt hơn hẳn một mệnh lệnh trừu tượng. Không có hai câu đó, mô hình gần như luôn nhúng tên phòng vào mã QR vì "như vậy quét xong biết ngay, đỡ một truy vấn". CONSTRAINTS lặp lại điều đó dưới dạng cấm tuyệt đối, và EVALUATION kiểm nó lần thứ ba — ba lần cho cùng một quy tắc nghe thừa, nhưng đây là quy tắc mà vi phạm nó thì phải in lại bốn mươi tờ giấy. RULES số 4 mô tả rõ thứ tự "tra trước, tạo sau" vì mô hình mặc định viết một vòng lặp tạo mã cho mọi id được truyền vào. RULES số 5 yêu cầu `.catch` rỗng kèm lý do trong chính câu chữ, để mô hình không "sửa" nó thành một khối try/catch có log lỗi — lời gọi này chạy ở mọi lượt quét và log của nó chỉ làm ồn.

### Prompt 2 — Trang in A4 dùng được trong hành lang thật

```text
# ROLE
Bạn là frontend engineer viết Server Component cho Next.js 16 App Router, dùng
Tailwind CSS 4, và có kinh nghiệm làm trang in ra giấy chứ không chỉ hiển thị màn hình.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3.
Giao diện mặc định của dự án là dark mode, dùng biến CSS --fg, --fg-muted, --border
và một class .glass tạo hiệu ứng kính mờ bằng backdrop-filter.
Đã có sẵn:
  - src/server/services/qr.ts export listQrCodesForPrint(): trả về mảng phần tử có
    { id, code, dataUrl, url, location: { code, name, building, floor, type } }
  - src/config/site.ts export siteConfig { name, url }
  - src/config/taxonomy.ts export LOCATION_TYPE_META[type].label
Tờ giấy in ra sẽ được cắt và dán lên tường hành lang ở độ cao khoảng 1m6.
Học sinh quét mã bằng điện thoại từ khoảng cách nửa mét tới một mét, trong hành lang
có thể thiếu sáng.
Máy in của trường là máy in đen trắng và mực rất đắt.

# GOAL
Tạo file src/app/admin/qr/in/page.tsx render toàn bộ mã QR thành các tờ để in,
và bổ sung khối @media print vào src/app/globals.css. Kết quả cuối cùng là một trang
mà bấm Ctrl+P rồi lưu PDF là ra tệp dán tường được ngay.

# CONSTRAINTS
- Server Component, không "use client", không hook nào
- Mỗi trang A4 chứa tối đa hai tờ, không nhồi thêm cho tiết kiệm giấy
- Không dùng thư viện in nào; chỉ dùng CSS
- Không để phần tử nào bị cắt ngang qua ranh giới trang
- Text hiển thị bằng tiếng Việt

# RULES
1. Mỗi tờ gồm theo thứ tự từ trên xuống: tên hệ thống, tên vị trí cỡ lớn, loại vị trí
   kèm toà nhà và tầng, ảnh QR, một câu kêu gọi, một câu hướng dẫn khi camera hỏng,
   và mã 8 ký tự in cỡ lớn font mono.
2. Ảnh QR dùng next/image với thuộc tính unoptimized, vì nguồn là data URI.
3. Dùng class break-inside-avoid cho mỗi tờ.
4. Thanh điều hướng và các dòng mẹo phải mang class no-print.
5. Khối @media print trong globals.css phải: giấu .no-print, đặt nền trắng chữ đen cho
   body, và biến .glass thành nền trắng viền xám không có backdrop-filter. Dùng !important
   vì phải thắng class của Tailwind.
6. Có một dòng nhắc người dùng chọn khổ A4 và bỏ tick header/footer khi in.
7. Khi không có mã nào, hiện một câu hướng dẫn quay lại trang sinh mã.

# OUTPUT
Trả về hai khối code: (1) toàn bộ file page.tsx, (2) khối @media print để chèn vào
globals.css. Mỗi khối mở đầu bằng comment ghi đường dẫn. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có "use client" và không có hook nào trong page.tsx
- [ ] Mỗi tờ có cả mã QR lẫn mã 8 ký tự dạng chữ, không thiếu cái nào
- [ ] Lưới tối đa hai cột, mỗi tờ có break-inside-avoid
- [ ] @media print đặt nền trắng và tắt backdrop-filter
- [ ] Có class no-print trên mọi phần tử không nên xuất hiện trên giấy
- [ ] Có dòng nhắc chọn A4 và bỏ tick header/footer
```

**Vì sao prompt này viết như vậy.** Ba câu cuối CONTEXT mô tả điều kiện vật lý: độ cao dán, khoảng cách quét, và máy in đen trắng mực đắt. Chúng thay thế cho ba mệnh lệnh mà nếu viết thẳng thì mô hình sẽ tuân thủ máy móc rồi vi phạm ở chỗ khác — "mã to" là gì nếu không biết quét từ đâu? RULES số 1 liệt kê **thứ tự** các phần tử trên tờ giấy chứ không chỉ liệt kê chúng, vì thứ tự quyết định mắt người đọc gì trước khi giơ điện thoại lên. RULES số 2 nói rõ `unoptimized` vì `next/image` mặc định cố xử lý ảnh qua bộ tối ưu của Next, và một data URI đưa vào đó sẽ báo lỗi lúc build — đây là lỗi mô hình mắc gần như chắc chắn nếu không được nhắc. CONSTRAINTS "tối đa hai tờ mỗi trang" đi kèm lời giải thích "không nhồi thêm cho tiết kiệm giấy" để chặn trước lập luận tối ưu hoá mà mô hình rất hay tự đưa ra. Gạch cuối EVALUATION kiểm dòng nhắc in — một chi tiết chỉ người từng in thật mới nghĩ tới, và nếu không liệt kê ra thì nó biến mất.

### Prompt 3 — Component quét QR bằng camera

```text
# ROLE
Bạn là frontend engineer viết Client Component cho Next.js 16, React 19, quen với
Media Devices API của trình duyệt và cẩn thận về việc dọn tài nguyên.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3,
motion 13, lucide-react.
Thư viện quét: @zxing/browser 0.1 — export class BrowserQRCodeReader có method
decodeFromVideoDevice(deviceId, videoElement, callback) trả về Promise của một object
có method stop().
Mã QR của hệ thống mã hoá URL dạng https://tenmien/q/XXXXXXXX, trong đó XXXXXXXX là
6 tới 12 ký tự chữ và số.
Đã có sẵn src/components/ui/field.tsx export Input.
Thực tế cần biết:
  - Trình duyệt chỉ cho truy cập camera trên HTTPS hoặc localhost.
  - Người dùng có thể từ chối quyền camera, và sau đó trình duyệt không hỏi lại.
  - Không gọi stop() khi rời trang thì đèn camera vẫn sáng và pin vẫn tụt.
  - Thư viện nặng vài trăm kilobyte và phần lớn người mở trang có thể không quét.

# GOAL
Tạo file src/components/qr/qr-scanner.tsx: một component quét mã QR bằng camera, có
đường thoát nhập mã bằng tay, và điều hướng tới /q/<mã> khi đọc được.
Kết quả cuối cùng là component chạy được trên điện thoại thật, không để người dùng
mắc kẹt ở bất kỳ nhánh lỗi nào.

# CONSTRAINTS
- "use client" ở dòng đầu tiên tuyệt đối
- Nạp @zxing/browser bằng dynamic import bên trong hàm bật camera, không import ở đầu file
- Không gửi khung hình nào lên server; toàn bộ giải mã chạy trong trình duyệt
- Không dùng thư viện form nào
- Mọi thông báo hiển thị bằng tiếng Việt, mỗi thông báo phải nói người dùng làm gì tiếp
- Ô nhập mã bằng tay luôn hiện, không giấu sau một nút phụ

# RULES
1. Khai một union type Status gồm: idle, starting, scanning, denied, unsupported, error.
2. Trước khi gọi thư viện, kiểm tra navigator.mediaDevices?.getUserMedia; nếu không có
   thì đặt status unsupported và hướng dẫn nhập mã bằng tay.
3. Phân biệt ít nhất ba nhánh lỗi theo error.name: NotAllowedError hoặc
   PermissionDeniedError, NotFoundError, và phần còn lại. Mỗi nhánh một câu khác nhau.
4. Giữ object điều khiển trong useRef, và có một useEffect với cleanup gọi stop().
5. Callback mỗi khung hình phải bỏ qua tham số error, vì nó bắn liên tục khi trong khung
   không có mã — kèm comment giải thích.
6. Hàm xử lý kết quả nhận cả URL đầy đủ lẫn mã trần, gọi stop() trước khi điều hướng.
7. Ô nhập tay tự chuyển sang chữ hoa khi gõ, dùng font mono, có aria-label, và nút gửi
   bị disable khi chưa đủ 6 ký tự.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không hướng dẫn
cài đặt, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] @zxing/browser chỉ xuất hiện trong một await import bên trong hàm, không ở đầu file
- [ ] Có useEffect với cleanup gọi stop(), và object điều khiển nằm trong useRef
- [ ] Ba nhánh lỗi có ba câu tiếng Việt khác nhau, mỗi câu nêu bước tiếp theo
- [ ] Ô nhập tay hiện ở mọi trạng thái, kể cả khi camera đang chạy
- [ ] stop() được gọi trước router.push
- [ ] Không có console.error trong callback mỗi khung hình
```

**Vì sao prompt này viết như vậy.** Khối "Thực tế cần biết" ở cuối CONTEXT là bốn sự thật về môi trường, không phải bốn yêu cầu — và đặt chúng ở CONTEXT chứ ở RULES là có ý: mô hình xử lý sự thật môi trường bằng cách thiết kế xung quanh chúng, còn xử lý yêu cầu bằng cách đánh dấu tick. Dòng "sau đó trình duyệt không hỏi lại" đặc biệt quan trọng, vì không có nó thì mô hình viết nhánh `NotAllowedError` thành "thử lại xem sao" — một lời khuyên vô ích khi trình duyệt đã khoá. RULES số 4 nói rõ `useRef` chứ không `useState` vì đây là lỗi kinh điển: giữ object điều khiển trong state khiến mỗi lần cập nhật là một lần render lại, và cleanup có thể bắt được giá trị cũ. RULES số 5 yêu cầu comment giải thích vì sao bỏ qua error — không có nó, mô hình hoặc thêm `console.error` (làm ngập console ba mươi dòng mỗi giây) hoặc thêm `setMessage` (làm nhấp nháy màn hình). CONSTRAINTS "ô nhập mã luôn hiện" chống một thói quen thiết kế phổ biến là giấu đường thoát vào một nút "Gặp vấn đề?", trong khi người gặp vấn đề chính là người ít kiên nhẫn tìm nhất.

---

## 35.14 Nếu bị kẹt

**Camera không bật, console báo `NotAllowedError`.** Bạn hoặc ai đó đã bấm "Chặn" ở hộp thoại quyền. Bấm vào biểu tượng ổ khoá cạnh thanh địa chỉ, tìm mục Camera, chọn "Hỏi" hoặc "Cho phép", rồi tải lại trang.

**Camera không bật, `navigator.mediaDevices` là `undefined`.** Trang không chạy trong secure context. Kiểm địa chỉ trên thanh: phải là `https://...` hoặc `http://localhost:...`. Địa chỉ IP dạng `192.168.x.x` với `http://` sẽ luôn bị chặn.

**Quét được trên máy tính, không quét được trên điện thoại.** Gần như luôn là vấn đề HTTPS ở trên. Cách nhanh nhất để thử thật: deploy một bản preview lên Vercel và mở link đó trên điện thoại.

**Đèn camera vẫn sáng sau khi chuyển trang.** Thiếu cleanup trong `useEffect`, hoặc `controlsRef.current` là `null` lúc cleanup chạy vì object điều khiển được lưu vào `useState` thay vì `useRef`.

**Mã QR in ra không quét được.** Đo kích thước trên giấy: dưới 4cm là quá nhỏ cho hành lang. Kiểm tiếp `margin` — đặt về 0 thì máy quét không nhận ra ranh giới mã. Cuối cùng kiểm chế độ tiết kiệm mực của máy in.

**`Error: Invalid src prop ... hostname not configured`** ở trang in. `next/image` đang cố tối ưu một data URI. Thêm `unoptimized` vào thẻ `<Image>`.

**Trang in ra vẫn nền tối.** Hai khả năng: trình duyệt tắt "Background graphics" trong hộp thoại in (bật lên), hoặc khối `@media print` chưa có `!important` nên bị class Tailwind ghi đè.

**Quét mã xong ra trang 404.** Mã có tồn tại trong database không? Mở `npx prisma studio`, xem bảng `qr_codes`, kiểm cột `isActive`. `resolveQrCode` trả `null` cho mọi mã đã tắt, và `null` dẫn tới `notFound()`.

**`scanCount` không tăng.** Trang `/q/[code]` có `export const dynamic = 'force-dynamic'` chưa? Không có dòng đó, Next.js có thể phục vụ bản đã dựng sẵn và không chạy lại truy vấn.

**Đọc thêm ở đâu.** Tài liệu MDN về `MediaDevices.getUserMedia()` là nguồn chính xác nhất cho phần camera, đặc biệt mục "Security" nói về secure context. Với thư viện quét, đọc README của `@zxing/browser` trên GitHub — nó ngắn và có ví dụ chạy được. Tránh những bài blog cũ dùng `@zxing/library` trực tiếp với `<canvas>` tự vẽ; cách đó vẫn chạy nhưng dài gấp ba và bạn phải tự quản lý stream.

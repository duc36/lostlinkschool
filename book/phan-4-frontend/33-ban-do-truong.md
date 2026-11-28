# Chương 33 — Bản đồ trường: SVG viết tay, và vì sao không cần thư viện bản đồ

> **Sau chương này bạn làm được gì**
> - Quyết định được khi nào một sơ đồ nên vẽ tay bằng SVG và khi nào phải dùng thư viện bản đồ, dựa trên bốn câu hỏi cụ thể chứ không dựa trên cảm giác
> - Đặt hệ toạ độ theo phần trăm 0–100 để đổi kích thước khung nhìn mà không phải tính lại một con số nào
> - Đọc và viết được `viewBox` cùng `preserveAspectRatio`, và nói được chuyện gì xảy ra khi khung chứa có tỷ lệ khác khung nhìn
> - Vẽ heatmap bằng `radialGradient` mà không cần canvas, không cần thư viện biểu đồ
> - Làm mỗi chấm trên bản đồ thành một phần tử focus được bằng bàn phím và đọc được bằng trình đọc màn hình
> - Nhận ra vấn đề N+1 trong một đoạn code trông hoàn toàn bình thường, và chữa nó bằng một `groupBy` cộng một `Map`
> - Chọn được dải màu cho heatmap sao cho nó đọc được cả với người mù màu và cả trong dark mode
>
> **Bạn cần có trước:** Chương 18 (model `Location` với hai cột `mapX`, `mapY`), Chương 25 (Tailwind và token màu), Chương 27 (motion primitives), Chương 30 (feed). Database đã có seed.   **Thời gian ước lượng:** 170 phút

Cuối học kỳ, cô tổng phụ trách hỏi Đức một câu rất cụ thể: *"Trường định mua thêm hai cái tủ đồ thất lạc. Đặt ở đâu?"*

Câu trả lời theo cảm tính thì ai cũng có: đặt ở phòng giám thị, vì xưa nay vẫn thế. Câu trả lời theo dữ liệu thì khác — LostLink đã ghi lại vị trí của từng tin báo mất và từng tin nhặt được suốt một học kỳ, và những con số ấy có thể nói ra chỗ nào thật sự hay thất lạc đồ.

Nhưng một bảng số liệu ba mươi dòng thì không ai nhìn ra điều gì. Cô tổng phụ trách không có thời gian đọc bảng, và cả Đức cũng không. Cái mà cả hai cần là một **hình**: sơ đồ trường, với những chỗ hay mất đồ sáng lên.

Chương này dựng cái hình đó. Và câu hỏi đầu tiên — câu hỏi mà phần lớn người mới trả lời sai — là: dùng thư viện bản đồ nào?

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới sự khác nhau giữa tấm bản đồ thành phố treo ở bến xe và tờ sơ đồ chỗ ngồi mà rạp chiếu phim đưa cho bạn. Cả hai đều là "bản đồ" theo nghĩa thông thường, nhưng chúng là hai loại vật hoàn toàn khác. Tấm bản đồ thành phố phải đúng tỷ lệ, phải xử lý chuyện Trái Đất tròn mà giấy thì phẳng, phải phóng to thu nhỏ được, và phải khớp với một hệ toạ độ mà cả thế giới cùng dùng. Tờ sơ đồ rạp chiếu phim thì không cần gì trong số đó — nó chỉ cần cho bạn biết ghế G12 nằm ở đâu so với màn hình. Vẽ tờ sơ đồ rạp bằng công nghệ làm bản đồ thành phố thì vừa nặng vừa thừa. Cả chương này bắt đầu từ việc nhận ra sơ đồ trường thuộc loại thứ hai.

---

## 33.1 Vì sao SVG viết tay

Phản xạ đầu tiên khi nghe chữ "bản đồ" là đi tìm thư viện: Leaflet, Mapbox, Google Maps. Cả ba đều tốt, và cả ba đều sai cho bài toán này.

Lý do được ghi ngay ở đầu file:

```tsx
// src/components/map/campus-map.tsx — chú thích đầu file
/**
 * src/components/map/campus-map.tsx — bản đồ trường tương tác.
 *
 * Bản đồ vẽ bằng SVG viết tay chứ không dùng thư viện bản đồ. Ba lý do:
 *
 *   1. Đây là **sơ đồ mặt bằng một ngôi trường**, không phải bản đồ Trái Đất.
 *      Không cần phép chiếu, không cần tile, không cần toạ độ GPS.
 *   2. SVG là DOM: mỗi phòng là một phần tử, gắn được sự kiện, focus được bằng
 *      bàn phím, và trình đọc màn hình đọc được nhãn của nó.
 *   3. Không tốn một dependency nào, và không gọi ra Internet — quan trọng khi
 *      hệ thống chạy trong mạng nội bộ của trường.
 *
 * Toạ độ `mapX`/`mapY` lưu trong database theo **phần trăm** (0–100), nên khi
 * đổi kích thước khung nhìn không phải tính lại gì cả.
 */
```

Ba lý do ấy đáng mở ra từng cái.

**Lý do thứ nhất — không cần thứ mà thư viện bản đồ tồn tại để làm.** Một thư viện bản đồ giải ba bài toán khó: **phép chiếu** — cách trải bề mặt cong của Trái Đất lên một mặt phẳng mà không méo quá đáng; **tile** — cách chia bản đồ thành hàng nghìn ô ảnh nhỏ rồi chỉ tải những ô đang nhìn thấy; và **hệ toạ độ toàn cầu** — kinh độ vĩ độ, để một điểm ở Hà Nội và một điểm ở Paris nằm trên cùng một hệ.

Sơ đồ một ngôi trường không có bài toán nào trong ba bài toán đó. Sân trường phẳng. Toàn bộ sơ đồ vừa một màn hình nên không cần tile. Và không ai cần biết toạ độ GPS của căn tin — người ta chỉ cần biết nó nằm ở giữa, hơi lệch phải.

Dùng Leaflet ở đây giống như thuê một chiếc xe tải để chở một cái cặp: không sai, chỉ là bạn trả tiền cho những thứ bạn không dùng.

**Lý do thứ hai — SVG là DOM.** Đây là lý do nặng nhất, và cũng là lý do phân biệt SVG với `<canvas>`.

Với `<canvas>`, bạn vẽ bằng lệnh JavaScript lên một bề mặt pixel. Kết quả là một bức tranh: trình duyệt biết ở toạ độ đó có màu cam, nhưng không biết đó là "một chấm đại diện cho căn tin". Muốn bấm vào một chấm, bạn phải tự tính xem con trỏ chuột có nằm trong bán kính chấm nào không. Muốn dùng bằng bàn phím thì gần như không làm được. Trình đọc màn hình chỉ thấy một hình chữ nhật trống.

Với SVG, mỗi chấm là một phần tử `<circle>` thật trong cây DOM. Nó nhận `onClick` như một cái nút. Nó nhận `tabIndex` để vào được thứ tự Tab. Nó nhận `aria-label` để trình đọc màn hình đọc lên. Và bạn tô màu nó bằng CSS như mọi phần tử khác.

**Lý do thứ ba — không gọi ra Internet.** Mọi thư viện bản đồ đều tải ảnh nền từ một máy chủ bên ngoài. Với LostLink, điều đó có hai hệ quả thật: hệ thống có thể được chạy trong mạng nội bộ của trường nơi Internet bị chặn hoặc rất chậm, và mỗi lần tải bản đồ là một lần gửi thông tin về việc ai đang xem cái gì tới một công ty thứ ba.

> **ĐÁNH ĐỔI.** SVG viết tay đổi tính tổng quát lấy sự vừa vặn. Cái giá là thật: sơ đồ này chỉ đúng cho **một** ngôi trường, và toạ độ các khối nhà được viết cứng trong một mảng trong code. Trường khác dùng LostLink sẽ phải sửa mảng đó bằng tay, không có công cụ nào giúp. Zoom và pan cũng không có sẵn — muốn có thì phải tự viết. Khi **không** nên chọn cách này: nếu sản phẩm của bạn phục vụ nhiều địa điểm khác nhau, hoặc cần đúng tỷ lệ với thực địa, hoặc cần chỉ đường, thì một thư viện bản đồ là câu trả lời đúng và tự viết là sai lầm. Ranh giới nằm ở bốn câu hỏi: có cần phép chiếu không, có cần tile không, có cần toạ độ toàn cầu không, có phục vụ nhiều địa điểm không. Trả lời "không" cả bốn thì vẽ tay.

---

## 33.2 Toạ độ theo phần trăm: 0 tới 100

Câu hỏi kế tiếp: lưu vị trí của căn tin trong database dưới dạng gì?

Câu trả lời sai và hấp dẫn là lưu theo pixel. Bạn mở Figma, vẽ sơ đồ rộng 800 pixel, thấy căn tin nằm ở toạ độ (544, 416), và lưu đúng hai số đó.

Cách ấy hỏng vào ngày đầu tiên ai đó đổi kích thước. Bản đồ hiển thị 800 pixel trên laptop nhưng chỉ 340 pixel trên điện thoại. Nếu toạ độ tính theo pixel của bản gốc, mọi chấm phải được nhân với một hệ số tỷ lệ trước khi vẽ, và hệ số ấy phải được tính lại mỗi lần cửa sổ đổi kích thước. Bạn kết thúc với một `useEffect` theo dõi kích thước khung, một biến `scale`, và mười ba chỗ nhân với nó — mười ba chỗ để quên.

LostLink lưu theo **phần trăm khung nhìn**, giá trị từ 0 tới 100. Căn tin có `mapX: 68, mapY: 52` nghĩa là nó nằm ở 68% chiều rộng tính từ trái và 52% chiều cao tính từ trên.

```prisma
// prisma/schema.prisma — trích model Location
  mapX        Float?
  mapY        Float?
```

Hai cột `Float?` cho phép null, vì không phải vị trí nào cũng cần đặt lên bản đồ — "Văn phòng đoàn đội" có thể chưa được ai chấm toạ độ, và điều đó hợp lệ.

Lợi ích của hệ toạ độ phần trăm không dừng ở chỗ hiển thị. Bạn đã gặp nó ở Chương 24, trong công thức tính khoảng cách của matching engine:

```ts
// src/server/matching/score.ts — trích scoreLocation
    // Toạ độ lưu theo phần trăm khung bản đồ (0..100), nên khoảng cách tối đa
    // trên đường chéo là khoảng 141.
    const distance = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY)
    const raw = Math.max(0, 0.45 * (1 - distance / 45))
```

Hằng số 45 trong công thức ấy chỉ có nghĩa vì toạ độ tính theo thang 0–100. Nếu toạ độ theo pixel, con số này sẽ phải đổi mỗi lần thiết kế đổi kích thước bản vẽ, và không ai nhớ để đổi.

**Một hệ toạ độ tốt là hệ mà mọi thứ dùng nó đều không cần biết kích thước hiển thị thật.** Database không biết, matching engine không biết, và component vẽ bản đồ cũng gần như không biết — bạn sẽ thấy ở mục sau.

> **TỪ HỆ THỐNG THẬT.** Toạ độ của từng vị trí được đặt lần đầu trong `prisma/seed.ts`, và sau đó sửa được ở khu quản trị qua trang `/admin/locations` — hai cột `mapX` và `mapY` là hai ô nhập số bình thường. Đó là lý do câu chú thích dưới bản đồ nói *"Đây là sơ đồ tượng trưng — vị trí các khối nhà được đặt theo `mapX` và `mapY` trong bảng `locations`, sửa được ở khu quản trị."* Cách chấm toạ độ trong thực tế đơn giản hơn bạn tưởng: mở trang `/ban-do`, ước lượng bằng mắt xem phòng đó nằm ở khoảng bao nhiêu phần trăm chiều ngang và chiều dọc, nhập hai số, tải lại trang, rồi chỉnh lại. Ba vòng như vậy là đủ chính xác cho mục đích của sơ đồ này.

---

## 33.3 `viewBox` và `preserveAspectRatio`

Đây là hai thuộc tính làm cho hệ toạ độ phần trăm hoạt động, và chúng là hai thuộc tính bị hiểu sai nhiều nhất trong SVG.

```tsx
// src/components/map/campus-map.tsx — trích
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
            className="aspect-[4/3] w-full"
            role="img"
            aria-label="Sơ đồ mặt bằng trường với các điểm thất lạc"
          >
```

`viewBox="0 0 100 100"` khai một **hệ toạ độ nội bộ**: bốn số lần lượt là toạ độ x góc trên trái, toạ độ y góc trên trái, chiều rộng, chiều cao. Nói cách khác, "bên trong thẻ SVG này, thế giới trải từ 0 tới 100 theo cả hai chiều".

Điểm mấu chốt: những con số ấy **không phải pixel**. Chúng là đơn vị của riêng SVG này. Khi bạn viết `<circle cx="68" cy="52" r="2" />`, bạn nói "vẽ một đường tròn ở 68% chiều ngang, 52% chiều dọc, bán kính 2% chiều ngang". Trình duyệt lo phần quy đổi ra pixel thật.

Đó là lý do `mapX` và `mapY` đi thẳng từ database vào thuộc tính `cx` và `cy` mà không qua phép nhân nào.

`className="aspect-[4/3] w-full"` quyết định kích thước thật trên trang: rộng bằng khung chứa, cao theo tỷ lệ 4:3.

Bây giờ tới chỗ thú vị. `viewBox` là hình vuông 100 × 100, còn khung hiển thị là hình chữ nhật 4:3. Hai tỷ lệ khác nhau. Chuyện gì xảy ra?

`preserveAspectRatio` trả lời câu hỏi đó, và nó có hai phần.

Phần thứ hai, `meet`, nghĩa là: co hình sao cho **toàn bộ** viewBox nằm lọt trong khung, kể cả khi phải chừa lại khoảng trống ở hai bên. Giá trị đối lập là `slice` — phóng hình cho đầy khung và chấp nhận cắt bớt phần thừa, giống như `object-fit: cover` của ảnh.

Phần thứ nhất, `xMidYMid`, nói khoảng trống ấy chia thế nào: căn giữa theo cả hai trục. Các giá trị khác gồm `xMin` (dồn về trái), `xMax` (dồn về phải) và tương tự cho trục y.

Với khung 4:3 và viewBox vuông, `meet` chọn ràng buộc chặt hơn là chiều cao, nên hình vuông 100 × 100 được vẽ vừa chiều cao, và hai bên trái phải mỗi bên chừa một dải trống. `xMidYMid` khiến hai dải ấy bằng nhau.

Hệ quả thực tế mà bạn cần biết: **một chấm ở `mapX: 0` sẽ không nằm sát mép trái của khung**, mà nằm ở mép trái của vùng hình vuông đã được căn giữa. Nếu bạn thấy các chấm trông như bị dồn vào giữa và không hiểu vì sao, đây là nguyên nhân.

Muốn hình lấp đầy khung theo cả hai chiều thì đặt `preserveAspectRatio="none"` — nhưng khi đó hình bị kéo méo, và các đường tròn thành hình bầu dục. Với sơ đồ này, giữ hình tròn là quan trọng hơn lấp đầy khung.

Thuộc tính `role="img"` cộng `aria-label` biến cả thẻ SVG thành một hình có tên với trình đọc màn hình. Không có chúng, trình đọc màn hình sẽ cố đọc từng phần tử con bên trong và cho ra một tràng vô nghĩa.

> **DỪNG LẠI VÀ THỬ.** Mở `/ban-do` trên máy bạn, bật DevTools, chọn thẻ `<svg>` và đổi `viewBox` từ `"0 0 100 100"` thành `"0 0 50 50"`. Quan sát: hình phóng to gấp đôi và chỉ còn thấy góc trên bên trái của sơ đồ. Rồi đổi `preserveAspectRatio` thành `"none"` và xem các chấm tròn biến thành hình bầu dục. Cuối cùng đổi thành `"xMinYMid meet"` và xem sơ đồ dồn về sát mép trái. Ba phút nghịch trực tiếp như vậy dạy hai thuộc tính này nhanh hơn đọc mười trang tài liệu.

---

## 33.4 Khối nhà: nền của sơ đồ

Trước khi vẽ chấm, cần vẽ nền để người xem biết mình đang nhìn cái gì.

```tsx
// src/components/map/campus-map.tsx
/** Khối nhà vẽ nền, toạ độ theo cùng hệ phần trăm với điểm. */
const BUILDINGS = [
  { id: 'A', label: 'Toà A — Khối phòng học', x: 8, y: 8, w: 32, h: 28 },
  { id: 'B', label: 'Toà B — Khối chuyên và Tin học', x: 48, y: 8, w: 34, h: 28 },
  { id: 'C', label: 'Thư viện và Căn tin', x: 32, y: 40, w: 46, h: 20 },
  { id: 'D', label: 'Nhà thi đấu', x: 70, y: 62, w: 22, h: 16 },
  { id: 'Y', label: 'Sân trường', x: 22, y: 60, w: 42, h: 24 },
  { id: 'P', label: 'Nhà xe', x: 6, y: 68, w: 18, h: 20 },
]
```

Sáu khối, mỗi khối bốn con số theo cùng hệ toạ độ 0–100 với các chấm. Toà A bắt đầu ở 8% từ trái, 8% từ trên, rộng 32% và cao 28%.

Mảng này là **dữ liệu viết cứng trong code**, và đó là một quyết định cần nói thẳng ra. Nó đúng cho một trường. Trường khác dùng lại LostLink sẽ phải sửa sáu dòng này bằng tay. Nếu sau này cần hỗ trợ nhiều trường, chỗ đúng để đặt dữ liệu này là một table trong database hoặc một file cấu hình — nhưng làm sẵn chuyện đó khi mới có một trường là giải một bài toán chưa ai đặt ra.

Phần vẽ:

```tsx
// src/components/map/campus-map.tsx — trích
            {/* Khối nhà */}
            {BUILDINGS.map((building) => (
              <g key={building.id} className="text-[var(--fg)]">
                <rect
                  x={building.x}
                  y={building.y}
                  width={building.w}
                  height={building.h}
                  rx="2"
                  fill="url(#buildingFill)"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="0.3"
                />
                <text
                  x={building.x + 1.5}
                  y={building.y + 3}
                  fontSize="1.9"
                  fill="currentColor"
                  fillOpacity="0.42"
                  className="font-medium"
                >
                  {building.label}
                </text>
              </g>
            ))}
```

`<g>` là phần tử nhóm của SVG — tương đương `<div>` bên HTML. Class `text-[var(--fg)]` đặt màu chữ cho cả nhóm, và hai phần tử con dùng `currentColor` để kế thừa nó. Đây là kỹ thuật khiến sơ đồ tự đổi màu theo dark mode: chỉ một biến CSS đổi, mọi nét vẽ đổi theo.

Các con số kích thước trông rất nhỏ — `strokeWidth="0.3"`, `fontSize="1.9"` — vì chúng cũng nằm trong hệ toạ độ 0–100. Nét viền 0,3 nghĩa là 0,3% chiều rộng bản đồ. Trên một khung rộng 800 pixel thì đó là 2,4 pixel.

Chữ được đặt ở `building.y + 3` chứ không phải `building.y`, vì trong SVG, toạ độ y của `<text>` là vị trí của **đường cơ sở** chữ, không phải mép trên. Đặt đúng bằng `y` thì chữ nằm ngay trên viền và nhô ra ngoài khối.

`fill="url(#buildingFill)"` trỏ tới một gradient khai trong khối `<defs>`:

```tsx
// src/components/map/campus-map.tsx — trích
            <defs>
              <linearGradient id="buildingFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.1" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
              </linearGradient>
```

`<defs>` chứa những thứ được **định nghĩa nhưng không vẽ ngay** — chúng chỉ hiện ra khi có phần tử khác tham chiếu tới bằng `url(#id)`. Gradient này đi chéo từ góc trên trái xuống góc dưới phải, mờ dần từ 10% xuống 3% độ đục, cho khối nhà một chiều sâu nhẹ mà không tốn màu.

---

## 33.5 Heatmap bằng `radialGradient`

Vẽ vùng nhiệt — vùng sáng lên ở những chỗ hay thất lạc đồ — thường được nghĩ là việc của `<canvas>` hoặc của một thư viện biểu đồ. Với sơ đồ này thì không cần cả hai.

```tsx
// src/components/map/campus-map.tsx — trích defs
              <radialGradient id="heat">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.55" />
                <stop offset="55%" stopColor="#f97316" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
              </radialGradient>
```

`radialGradient` toả từ tâm ra ngoài. Ba mốc: ở tâm là màu cam với 55% độ đục, ở 55% bán kính giảm còn 18%, và ở mép ngoài về 0 — trong suốt hoàn toàn.

Mốc giữa ở 55% là chi tiết làm nên hình dạng. Nếu chỉ có hai mốc (tâm 0,55 và mép 0), độ đục giảm tuyến tính và vùng sáng trông như một cái đĩa có viền rõ. Thêm mốc giữa khiến độ đục tụt nhanh ở nửa trong rồi thoải dần ở nửa ngoài, cho ra hình dạng mềm giống một vệt sáng thật.

Mốc cuối cùng bằng 0 là điều bắt buộc để nhiều vùng nhiệt chồng lên nhau mà không lộ ranh giới hình tròn.

Phần vẽ:

```tsx
// src/components/map/campus-map.tsx — trích
            {/* Vùng nhiệt — vẽ trước để nằm dưới các chấm */}
            {points
              .filter((p) => p.mapX != null && p.mapY != null && countOf(p, mode) > 0)
              .map((point) => {
                const intensity = countOf(point, mode) / maxCount
                return (
                  <circle
                    key={`heat-${point.id}`}
                    cx={point.mapX!}
                    cy={point.mapY!}
                    r={4 + intensity * 11}
                    fill="url(#heat)"
                    opacity={0.35 + intensity * 0.65}
                  />
                )
              })}
```

Mỗi vùng nhiệt là một `<circle>` tô bằng gradient. Cường độ được mã hoá bằng **hai** kênh cùng lúc: bán kính từ 4 tới 15 đơn vị, và độ đục từ 0,35 tới 1.

Dùng hai kênh thay vì một là quyết định có lý do. Chỉ đổi bán kính thì hai điểm nóng gần nhau trông như một vùng lớn. Chỉ đổi độ đục thì khác biệt giữa 3 tin và 12 tin trở nên khó thấy, nhất là trên màn hình điện thoại ngoài nắng. Kết hợp cả hai cho ra một tín hiệu rõ ràng hơn tổng của từng cái.

`intensity` là tỷ lệ so với điểm nóng nhất, chứ không phải một con số tuyệt đối:

```tsx
// src/components/map/campus-map.tsx — trích
  const maxCount = useMemo(
    () => Math.max(1, ...points.map((p) => countOf(p, mode))),
    [points, mode],
  )
```

`Math.max(1, ...)` chặn dưới ở 1 để tránh chia cho 0 khi chưa có tin nào. Không có nó, `intensity` thành `NaN`, và `r={4 + NaN * 11}` khiến SVG không vẽ gì — im lặng, không lỗi console, chỉ là bản đồ trống.

Đây là **thang tương đối**: điểm nóng nhất luôn sáng nhất, bất kể nó có 3 tin hay 300 tin. Cách này cho ra một hình luôn đọc được, kể cả tuần đầu khi dữ liệu còn ít. Cái giá là bạn không so được hai học kỳ với nhau bằng cách nhìn hai ảnh chụp — vì thang đã đổi.

Bình luận `{/* Vùng nhiệt — vẽ trước để nằm dưới các chấm */}` nhắc một luật của SVG: **không có `z-index`**. Thứ tự chồng lớp là thứ tự xuất hiện trong tài liệu — phần tử viết sau nằm đè lên phần tử viết trước. Vùng nhiệt phải được viết trước các chấm, nếu không những vệt cam mờ sẽ phủ lên chấm và làm chúng khó nhìn.

> **CHẾ ĐỘ HỎNG.** Bản đồ hiện ra nhưng không có vùng nhiệt nào. Kiểm ba thứ theo thứ tự. Một: `maxCount` có bằng 0 không — nếu bạn viết `Math.max(...points.map(...))` mà quên tham số `1` và mọi điểm đều có 0 tin, `intensity` là `NaN` và mọi `r` cũng vậy; SVG bỏ qua phần tử có thuộc tính không hợp lệ mà không báo gì. Hai: `id` của gradient trong `<defs>` có khớp chính xác với chuỗi trong `fill="url(#heat)"` không — SVG phân biệt chữ hoa chữ thường và một `id` sai chỉ khiến hình không được tô, vẫn không có lỗi. Ba: bộ lọc `countOf(p, mode) > 0` đang loại hết mọi điểm vì dữ liệu chưa có tin nào — chạy `npm run db:seed` rồi thử lại.

---

## 33.6 Mỗi chấm là một phần tử DOM

Đây là chỗ lý do thứ hai ở mục 33.1 trả cổ tức.

```tsx
// src/components/map/campus-map.tsx — trích
            {/* Điểm vị trí */}
            {points
              .filter((p) => p.mapX != null && p.mapY != null)
              .map((point, index) => {
                const count = countOf(point, mode)
                const intensity = count / maxCount
                const isSelected = selected?.id === point.id
                return (
                  <g key={point.id}>
                    {count >= maxCount * 0.6 && count > 0 && (
                      <circle
                        cx={point.mapX!}
                        cy={point.mapY!}
                        r="2"
                        fill="none"
                        stroke="#fb923c"
                        strokeWidth="0.25"
                        className="animate-pulse-ring origin-center"
                        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                      />
                    )}
                    <motion.circle
                      cx={point.mapX!}
                      cy={point.mapY!}
                      r={isSelected ? 2 : 1.2 + intensity * 1.1}
                      fill={count > 0 ? '#f97316' : 'var(--fg-subtle)'}
                      stroke="white"
                      strokeWidth={isSelected ? 0.5 : 0.25}
                      strokeOpacity={0.85}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: index * 0.015, duration: 0.4 }}
                      className="cursor-pointer"
                      onClick={() => setSelected(point)}
                      tabIndex={0}
                      role="button"
                      aria-label={`${point.name}, ${count} tin`}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelected(point)
                        }
                      }}
                    />
                  </g>
                )
              })}
```

Bốn thuộc tính ở cuối biến một hình tròn thành một control dùng được.

`tabIndex={0}` đưa phần tử vào thứ tự Tab tự nhiên của trang. Giá trị 0 nghĩa là "theo thứ tự xuất hiện trong tài liệu" — khác với một số dương, vốn ép phần tử lên trước mọi phần tử có `tabIndex` bằng 0 và gần như luôn là một ý tồi.

`role="button"` nói với trình đọc màn hình rằng đây là một nút. Không có nó, phần tử được đọc là "hình" hoặc bị bỏ qua, và người dùng không biết mình bấm được vào đó.

`aria-label={`${point.name}, ${count} tin`}` cho nút một cái tên có nghĩa: *"Căn tin, 12 tin"*. Đây là điểm mà SVG bỏ xa `<canvas>`: cùng một thông tin mà mắt đọc được từ kích thước và màu sắc, tai cũng đọc được từ nhãn.

`onKeyDown` xử lý Enter và phím cách. Với một thẻ `<button>` thật, trình duyệt tự làm việc này; với một phần tử được gán `role="button"`, bạn phải tự viết. Đó là luật chung của ARIA: **gán role nghĩa là nhận trách nhiệm cài đặt mọi hành vi mà role ấy hứa hẹn**.

`event.preventDefault()` trong nhánh phím cách là bắt buộc. Mặc định, phím cách cuộn trang xuống. Không chặn thì người dùng bấm chọn một điểm và trang nhảy xuống một màn hình.

Vòng nhấp nháy ở trên chỉ hiện cho những điểm đạt từ 60% mức cao nhất trở lên. Điều kiện `count > 0` đứng thêm ở đó để chặn một trường hợp biên: khi mọi điểm đều có 0 tin, `maxCount` là 1 và `0 >= 0.6` là sai — nhưng viết thêm điều kiện thứ hai làm ý định rõ ràng hơn cho người đọc.

Hai dòng `style={{ transformBox: 'fill-box', transformOrigin: 'center' }}` xử lý một khác biệt giữa SVG và HTML. Mặc định, phép biến hình trong SVG lấy gốc toạ độ của cả canvas SVG làm tâm, nên một hoạt ảnh phóng to sẽ đẩy phần tử bay về góc trên trái thay vì nở ra tại chỗ. `transformBox: 'fill-box'` đổi hệ quy chiếu về hộp bao của chính phần tử, và `transformOrigin: 'center'` đặt tâm vào giữa nó.

Chấm không có tin nào được tô `var(--fg-subtle)` thay vì màu cam. Chúng vẫn hiện, vẫn bấm được, vẫn có nhãn — chỉ mờ đi. Giữ chúng lại là quyết định đúng: một vị trí chưa có tin nào cũng là thông tin, và đó thường là chỗ người ta muốn bấm vào để báo tin đầu tiên.

> **TỪ HỆ THỐNG THẬT.** Bộ test end-to-end của LostLink tìm phần tử theo vai trò, và nó đã phát hiện ra bảy trang thiếu thẻ `<h1>` mà mắt thường nhìn qua thì thấy hoàn toàn bình thường — vì tiêu đề vẫn to và đậm, chỉ là được viết bằng thẻ `<div>`. Cùng nguyên lý áp dụng cho bản đồ này: nếu các chấm không có `role="button"` và `aria-label`, chúng vô hình với cả trình đọc màn hình lẫn bộ test. Đây là một hiện tượng lặp lại xuyên suốt dự án: **thứ làm cho trang dùng được bằng trình đọc màn hình cũng làm cho trang test được**, vì cả hai đều nhìn trang qua cây accessibility chứ không qua pixel.

---

## 33.7 Chọn màu cho heatmap

Màu của một heatmap không phải chuyện thẩm mỹ. Nó là chuyện mã hoá thông tin, và một lựa chọn tồi làm hình mất nghĩa.

LostLink dùng **một sắc cam duy nhất, thay đổi theo độ đục và bán kính**. Mã màu là `#f97316` cho vùng nhiệt và chấm, `#fb923c` cho vòng nhấp nháy — hai bậc của cùng dải cam trong bảng màu Tailwind.

Ba lý do cho lựa chọn ấy.

**Lý do thứ nhất: dải một sắc đọc được với mọi kiểu mù màu.** Bảng màu cầu vồng quen thuộc — xanh dương sang xanh lá sang vàng sang đỏ — là lựa chọn phổ biến nhất và cũng là lựa chọn tệ nhất. Với người mù màu đỏ lục, chiếm khoảng 8% nam giới, phần xanh lá và phần đỏ của dải ấy trở nên gần như không phân biệt được, và hình mất hẳn nghĩa. Một dải đơn sắc thì không có vấn đề đó: mọi người đều phân biệt được đậm với nhạt.

**Lý do thứ hai: cam không trùng với hai màu đã mang nghĩa khác trong sản phẩm.** LostLink dùng đỏ hồng cho tin báo mất và xanh lục cho tin nhặt được — bạn thấy chúng trong panel bên phải ở mục sau. Nếu heatmap cũng dùng hai màu ấy, người xem sẽ tưởng vùng sáng đang nói về loại tin chứ không phải về số lượng. Chọn một màu thứ ba, chưa mang nghĩa nào, giữ cho hai hệ ký hiệu không lẫn vào nhau.

**Lý do thứ ba: cam đủ tương phản trên cả nền sáng lẫn nền tối.** Sơ đồ này chạy trong cả light mode lẫn dark mode. Một màu quá nhạt sẽ chìm trên nền trắng; một màu quá đậm sẽ chìm trên nền tối. Cam ở bậc 500 nằm giữa, và độ đục thấp của gradient khiến nó hoà với nền mà không biến mất.

Còn một luật nữa được tuân thủ, và nó ít người biết: **màu không bao giờ là kênh thông tin duy nhất**. Ở đây, số tin được mã hoá bằng bán kính vùng nhiệt, bán kính chấm, độ đục, và một vòng nhấp nháy cho những điểm nóng nhất — bốn tín hiệu thị giác. Cộng thêm hai kênh không dùng mắt: `aria-label` đọc ra con số, và danh sách "Năm điểm nóng nhất" viết ra tên kèm số.

Chú thích màu nằm ở góc dưới bản đồ:

```tsx
// src/components/map/campus-map.tsx — trích
          <div className="absolute right-4 bottom-4 flex items-center gap-3 rounded-xl bg-[var(--bg)]/75 px-3.5 py-2 text-[11px] backdrop-blur-md">
            <span className="text-[var(--fg-subtle)]">Ít</span>
            <span className="h-2 w-24 rounded-full bg-gradient-to-r from-slate-500/40 via-orange-500/60 to-orange-500" />
            <span className="text-[var(--fg-subtle)]">Nhiều</span>
          </div>
```

Chú thích này là HTML thường đặt chồng lên SVG bằng `absolute`, không phải một phần của SVG. Cách ấy đơn giản hơn nhiều so với vẽ chú thích bằng `<rect>` và `<text>` bên trong SVG, và nó thừa hưởng mọi tiện ích của Tailwind — `backdrop-blur-md` làm mờ nền phía sau để chữ đọc được dù nằm đè lên một vùng nhiệt.

Hai chữ "Ít" và "Nhiều" ở hai đầu là phần bắt buộc. Một dải màu không có nhãn chỉ nói rằng có sự khác biệt, không nói chiều nào là nhiều.

---

## 33.8 Một `groupBy` thay cho ba mươi truy vấn

Phần dữ liệu nằm ở trang bọc ngoài, và nó giải một bài toán mà mọi người viết ứng dụng web đều gặp.

```tsx
// src/app/(app)/ban-do/page.tsx — chú thích đầu file
/**
 * src/app/(app)/ban-do/page.tsx — bản đồ điểm nóng thất lạc.
 *
 * Số liệu được tính bằng một truy vấn `groupBy` duy nhất cho cả hai loại tin,
 * rồi ghép vào danh sách vị trí trong bộ nhớ. Cách này gọi database đúng hai
 * lần, thay vì gọi một lần cho mỗi vị trí (vấn đề N+1 kinh điển).
 */
```

### N+1 là gì

Hãy hình dung bạn là người phụ trách thư viện, và bạn cần biết mỗi lớp trong trường đang mượn bao nhiêu quyển sách.

**Cách N+1:** bạn lấy danh sách ba mươi lớp (một lần tra). Rồi với lớp 10A1, bạn đi vào kho, đếm sách của lớp đó, đi ra. Rồi với lớp 10A2, bạn lại đi vào kho, đếm, đi ra. Ba mươi lượt đi vào đi ra. Tổng cộng ba mươi mốt lần tra — một cho danh sách, ba mươi cho từng lớp. Đó là chữ "N+1": một truy vấn ban đầu, cộng N truy vấn cho N phần tử.

Điều làm cách này nguy hiểm là **quãng đường đi vào đi ra**, không phải việc đếm. Mỗi lượt vào kho tốn thời gian đi lại, và ba mươi lượt đi lại cộng dồn lại lớn hơn nhiều so với công việc thật. Với database thì "quãng đường" là latency — độ chậm của một lượt đi về trên mạng — giữa server ứng dụng và server database — thường vài mili giây mỗi lượt, và trên production khi hai máy nằm ở hai nơi thì hơn thế.

**Cách đúng:** bạn vào kho **một lần**, mang theo giấy bút, đếm sách của cả trường và ghi lại theo từng lớp. Ra ngoài, đối chiếu với danh sách ba mươi lớp. Hai lần đi lại thay vì ba mươi mốt.

Code viết theo cách N+1 trông hoàn toàn bình thường, và đó là lý do lỗi này phổ biến:

```tsx
// KHÔNG dùng — đây là vấn đề N+1, để đối chiếu
const locations = await db.location.findMany({ where: { isActive: true } })
const points = await Promise.all(
  locations.map(async (location) => ({
    ...location,
    lostCount: await db.item.count({ where: { locationId: location.id, kind: 'LOST' } }),
    foundCount: await db.item.count({ where: { locationId: location.id, kind: 'FOUND' } }),
  })),
)
```

Sáu dòng, đọc rất xuôi, và với ba mươi vị trí thì nó bắn ra **sáu mươi mốt** truy vấn. Trên máy bạn với database chạy trong Docker cùng máy, nó vẫn nhanh — latency gần như bằng 0. Trên production với Neon, nó chậm hẳn. Và nó chậm dần theo số vị trí, tức chậm dần theo thời gian, mà không có commit nào để đổ lỗi.

Chú ý là `Promise.all` không cứu được. Nó khiến các truy vấn chạy song song thay vì nối tiếp, nhưng sáu mươi mốt truy vấn song song thì chiếm hết connection pool và làm mọi request khác phải xếp hàng — đổi một vấn đề lấy một vấn đề khác.

### Cách của LostLink

```tsx
// src/app/(app)/ban-do/page.tsx
  const [locations, grouped] = await Promise.all([
    db.location.findMany({
      where: { isActive: true },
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
      orderBy: { code: 'asc' },
    }),
    db.item.groupBy({
      by: ['locationId', 'kind'],
      where: { locationId: { not: null } },
      _count: { _all: true },
    }),
  ])
```

Hai truy vấn, chạy song song vì chúng độc lập.

Truy vấn thứ hai là `groupBy` — nó gộp theo cặp `(locationId, kind)` và đếm số dòng trong mỗi nhóm. Với ba mươi vị trí và hai loại tin, nó trả về tối đa sáu mươi dòng, mỗi dòng dạng `{ locationId: 'abc', kind: 'LOST', _count: { _all: 12 } }`. Postgres làm toàn bộ việc đếm bằng một lần quét, không phải sáu mươi lần.

Phần ghép chạy trong bộ nhớ:

```tsx
// src/app/(app)/ban-do/page.tsx
  const counts = new Map<string, { lost: number; found: number }>()
  for (const row of grouped) {
    if (!row.locationId) continue
    const entry = counts.get(row.locationId) ?? { lost: 0, found: 0 }
    if (row.kind === 'LOST') entry.lost += row._count._all
    else entry.found += row._count._all
    counts.set(row.locationId, entry)
  }

  const points: MapPoint[] = locations.map((location) => ({
    ...location,
    lostCount: counts.get(location.id)?.lost ?? 0,
    foundCount: counts.get(location.id)?.found ?? 0,
  }))
```

Vòng lặp đầu dựng một `Map` từ `locationId` sang cặp số. Vòng thứ hai duyệt danh sách vị trí và tra `Map` cho từng cái.

Vì sao `Map` chứ không phải mảng cộng `find`? Vì `Map.get` có chi phí không đổi, còn `array.find` phải duyệt. Với ba mươi phần tử thì khác biệt không đo được, nhưng viết bằng `Map` diễn đạt đúng ý định: đây là một bảng tra, không phải một cuộc tìm kiếm.

`counts.get(location.id)?.lost ?? 0` xử lý vị trí chưa có tin nào — `get` trả về `undefined`, toán tử `?.` dừng lại thay vì báo lỗi, và `?? 0` cho giá trị mặc định.

**Nhận ra N+1 bằng một phép thử đơn giản:** tìm mọi chỗ có `await` bên trong một vòng lặp hoặc bên trong hàm truyền cho `.map()`. Gần như mọi trường hợp N+1 đều có hình dạng ấy.

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn nhìn tận mắt số truy vấn mà một trang bắn ra, mở `src/server/db.ts` và thêm tạm `'query'` vào mảng `log` của `PrismaClient`, rồi chạy `npm run dev` trong thư mục `lostlink-school/` và mở `http://localhost:3000/ban-do`. Terminal sẽ in ra từng câu SQL. Đếm số dòng `SELECT`. Với bản hiện tại bạn thấy hai; với bản N+1 ở trên bạn sẽ thấy hơn sáu mươi. **Nhớ xoá `'query'` đi sau khi thử** — nếu để nguyên, terminal ngập câu SQL và bạn không đọc được gì khác.

---

## 33.9 Panel bên phải: chọn một điểm, và năm điểm nóng nhất

Bản đồ trả lời câu hỏi "chỗ nào hay mất đồ". Panel bên phải trả lời hai câu hỏi tiếp theo: "chỗ này cụ thể là bao nhiêu" và "làm gì với thông tin đó".

State chỉ có hai biến:

```tsx
// src/components/map/campus-map.tsx — trích
export function CampusMap({ points, focusId }: { points: MapPoint[]; focusId?: string }) {
  const [selected, setSelected] = useState<MapPoint | null>(
    () => points.find((p) => p.id === focusId) ?? null,
  )
  const [mode, setMode] = useState<'lost' | 'found' | 'all'>('all')
```

`useState` với một **hàm khởi tạo** thay vì một giá trị trực tiếp. Khác biệt: hàm chỉ chạy đúng một lần ở lần render đầu, còn nếu viết `useState(points.find(...))` thì biểu thức `find` chạy lại ở **mọi** lần render và kết quả bị bỏ đi. Với một mảng ba mươi phần tử thì chi phí không đáng kể, nhưng thói quen này quan trọng khi giá trị khởi tạo đắt hơn.

`focusId` đến từ query string của URL, cho phép một link như `/ban-do?vitri=abc123` mở thẳng vào một vị trí — đúng nguyên tắc "state nằm trên URL" mà Chương 30 đã dựng.

Ba nút lọc đổi `mode`:

```tsx
// src/components/map/campus-map.tsx — trích
          {(
            [
              ['all', 'Tất cả'],
              ['lost', 'Nơi hay mất đồ'],
              ['found', 'Nơi hay nhặt được'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={cn(
                'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                mode === value
                  ? 'from-brand-600 to-aqua-500 bg-gradient-to-r text-white'
                  : 'glass text-[var(--fg-muted)] hover:text-[var(--fg)]',
              )}
              aria-pressed={mode === value}
            >
              {label}
            </button>
          ))}
```

`aria-pressed={mode === value}` là thuộc tính biến một nút thường thành **nút bật tắt** với trình đọc màn hình: nó đọc "Nơi hay mất đồ, nút, đã bấm". Không có nó, người dùng không nghe được nút nào đang hoạt động — thông tin mà mắt đọc được từ nền gradient.

Nhãn của ba nút được viết bằng tiếng Việt đời thường: "Nơi hay mất đồ" chứ không phải "Lọc theo LOST". Người đọc trang này là giáo viên và cán bộ đoàn đội, không phải lập trình viên.

Toàn bộ ba chế độ được gói vào một hàm ở cuối file:

```tsx
// src/components/map/campus-map.tsx
function countOf(point: MapPoint, mode: 'lost' | 'found' | 'all') {
  if (mode === 'lost') return point.lostCount
  if (mode === 'found') return point.foundCount
  return point.lostCount + point.foundCount
}
```

Bảy dòng, nhưng nó được gọi ở năm chỗ khác nhau: tính `maxCount`, lọc vùng nhiệt, tính cường độ vùng nhiệt, tính bán kính chấm, và sắp xếp danh sách điểm nóng. Nếu logic ấy được viết lặp lại ở cả năm chỗ, thêm một chế độ thứ tư sẽ là năm chỗ phải sửa và ít nhất một chỗ sẽ bị quên.

Danh sách năm điểm nóng:

```tsx
// src/components/map/campus-map.tsx — trích
          <ol className="mt-3 space-y-1.5">
            {[...points]
              .sort((a, b) => countOf(b, mode) - countOf(a, mode))
              .slice(0, 5)
              .map((point, index) => (
                <li key={point.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(point)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-[var(--card-hover)]"
                  >
```

`[...points]` sao chép mảng trước khi `sort`, và đây là một chi tiết dễ bỏ qua với hậu quả thật. `Array.prototype.sort` sắp xếp **tại chỗ** — nó sửa chính mảng gốc. Mảng `points` đến từ props, và sửa props là vi phạm một nguyên tắc cơ bản của React: một component không được thay đổi dữ liệu mà nó nhận. Hậu quả cụ thể ở đây là thứ tự các chấm trên bản đồ sẽ đổi mỗi lần người dùng bấm nút lọc, khiến hoạt ảnh xuất hiện tuần tự chạy lại theo một trật tự khác.

Danh sách dùng `<ol>` chứ không phải `<div>`, vì nó thật sự là một danh sách có thứ tự — và trình đọc màn hình sẽ thông báo "danh sách 5 mục" trước khi đọc.

> **CHẾ ĐỘ HỎNG.** Bỏ ba dấu chấm trong `[...points]` đi thì không có lỗi nào xuất hiện. Danh sách năm điểm nóng vẫn đúng, bản đồ vẫn vẽ, console vẫn im. Triệu chứng chỉ lộ ra khi người dùng bấm nút lọc: các chấm trên sơ đồ chạy lại hoạt ảnh xuất hiện theo một trật tự khác, vì `sort` đã đảo lại chính mảng `points` mà vòng `map` vẽ chấm đang dùng — và `transition={{ delay: index * 0.015 }}` tính thời điểm bắt đầu hoạt ảnh theo chỉ số trong mảng đó. Lớp lỗi này có một dấu hiệu chung dễ nhớ: **mọi phương thức sửa mảng tại chỗ đều nguy hiểm khi mảng đến từ props**. Bốn cái hay gặp là `sort`, `reverse`, `splice` và `push`. Cách chữa luôn giống nhau: sao chép trước bằng `[...arr]`, hoặc dùng các phương thức bản mới không sửa tại chỗ là `toSorted` và `toReversed`.

Panel chi tiết hiện khi có điểm được chọn:

```tsx
// src/components/map/campus-map.tsx — trích
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-rose-500/10 px-3 py-2.5">
                  <dd className="text-xl font-bold text-rose-300 tabular-nums">
                    {selected.lostCount}
                  </dd>
                  <dt className="text-[11px] text-[var(--fg-subtle)]">tin báo mất</dt>
                </div>
                <div className="rounded-xl bg-emerald-500/10 px-3 py-2.5">
                  <dd className="text-xl font-bold text-emerald-300 tabular-nums">
                    {selected.foundCount}
                  </dd>
                  <dt className="text-[11px] text-[var(--fg-subtle)]">tin nhặt được</dt>
                </div>
              </dl>
```

`tabular-nums` bật biến thể chữ số có chiều rộng bằng nhau. Không có nó, số 1 hẹp hơn số 8 trong phần lớn font, và hai con số cạnh nhau trông lệch hàng.

Cặp `<dt>`/`<dd>` được đảo thứ tự trên màn hình — con số hiện trên, nhãn hiện dưới — nhưng trong HTML thì `<dd>` viết trước `<dt>`. Cách này chạy được về mặt hiển thị và không hoàn toàn đúng chuẩn; cách chuẩn hơn là giữ đúng thứ tự trong HTML rồi đảo bằng `flex-col-reverse`.

Cuối panel là hai nút dẫn tới hành động, và đó là điểm khiến bản đồ này khác một biểu đồ thống kê:

```tsx
// src/components/map/campus-map.tsx — trích
                <Link
                  href={`/tin?locationId=${selected.id}`}
                  className="glass glass-hover block rounded-xl px-4 py-2.5 text-center text-sm font-medium"
                >
                  Xem mọi tin tại đây
                </Link>
                <Link
                  href={`/bao-nhat?vitri=${selected.id}`}
                  className="from-brand-600 to-aqua-500 block rounded-xl bg-gradient-to-r px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Báo nhặt được ở đây
                </Link>
```

Link thứ hai mang `?vitri=` — chính tham số mà form ở Chương 31 đọc để điền sẵn vị trí. Người dùng nhìn thấy điểm nóng ở căn tin, bấm một nút, và form báo nhặt được mở ra với ô vị trí đã chọn sẵn.

Và một câu ở cuối nói ra mục đích thật của cả trang:

```tsx
// src/components/map/campus-map.tsx — trích
          <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
            Con số này dùng để quyết định đặt tủ đồ thất lạc ở đâu, và dán mã QR tại chỗ nào trước.
          </p>
```

Đó là câu trả lời cho câu hỏi của cô tổng phụ trách ở đầu chương.

---

## 33.10 Tự kiểm tra

1. Nêu bốn câu hỏi để quyết định giữa SVG viết tay và thư viện bản đồ. Trả lời cả bốn cho trường hợp LostLink.
2. Kể ba bài toán mà thư viện bản đồ tồn tại để giải. Vì sao sơ đồ một ngôi trường không gặp bài toán nào trong đó?
3. So sánh SVG với `<canvas>` về khả năng tương tác và accessibility. Nêu một việc mà SVG làm được dễ dàng còn canvas thì rất khó.
4. Vì sao `mapX` và `mapY` lưu theo phần trăm chứ không theo pixel? Kể một chỗ ngoài component bản đồ cũng hưởng lợi từ quyết định đó.
5. `viewBox="0 0 100 100"` nghĩa là gì? Bốn con số lần lượt là gì?
6. `preserveAspectRatio="xMidYMid meet"` gồm hai phần. Giải thích từng phần, và nói chuyện gì xảy ra khi khung chứa có tỷ lệ 4:3 còn viewBox là hình vuông.
7. Đổi `meet` thành `slice` thì hình đổi thế nào? Đổi thành `none` thì sao?
8. Trong SVG, `strokeWidth="0.3"` tương ứng bao nhiêu pixel trên một khung rộng 800 pixel? Giải thích cách tính.
9. `radialGradient` cho heatmap có ba mốc `stop`. Vì sao cần mốc giữa ở 55%, và vì sao mốc cuối phải có `stopOpacity="0"`?
10. Cường độ vùng nhiệt được mã hoá bằng hai kênh. Kể tên cả hai, và nói vì sao dùng hai kênh tốt hơn một.
11. `Math.max(1, ...points.map(...))` — vì sao có tham số `1`? Mô tả triệu chứng nếu bỏ nó đi.
12. Vì sao vùng nhiệt phải được viết trước các chấm trong JSX? Luật nào của SVG khiến chuyện này quan trọng?
13. Bốn thuộc tính nào biến một `<circle>` thành một control dùng được bằng bàn phím và trình đọc màn hình? Kể tên và công dụng từng cái.
14. Vì sao `onKeyDown` phải gọi `event.preventDefault()` khi bắt phím cách?
15. Gán `role="button"` cho một phần tử kéo theo trách nhiệm gì? Nêu nguyên tắc chung.
16. Vì sao heatmap dùng một sắc màu duy nhất thay vì dải cầu vồng? Nêu con số về tỷ lệ người bị ảnh hưởng.
17. Vì sao chọn cam chứ không chọn đỏ hay xanh lục cho heatmap của LostLink?
18. Kể bốn kênh thị giác và hai kênh phi thị giác mà số tin được mã hoá vào. Nguyên tắc chung là gì?
19. Giải thích vấn đề N+1 bằng một hình ảnh đời thường, không dùng chữ "truy vấn".
20. Với ba mươi vị trí, đoạn code N+1 ở mục 33.8 bắn ra bao nhiêu truy vấn? Bản đúng bắn ra bao nhiêu?
21. `Promise.all` có chữa được N+1 không? Giải thích.
22. Nêu phép thử nhanh để phát hiện N+1 khi đọc code.
23. Vì sao `[...points].sort(...)` chứ không phải `points.sort(...)`? Mô tả triệu chứng cụ thể nếu viết sai.
24. `useState(() => points.find(...))` khác `useState(points.find(...))` ở điểm nào?

---

## 33.11 Prompt cho chương này

### Prompt 1 — Vẽ sơ đồ mặt bằng bằng SVG

```text
# ROLE
Bạn là frontend engineer vẽ sơ đồ tương tác bằng SVG viết tay, quen với hệ
toạ độ của viewBox và với việc không dùng thư viện khi không cần.

# CONTEXT
Dự án LostLink School — hệ thống báo mất và trả lại đồ thất lạc trong trường
học Việt Nam. Next.js 16 App Router, React 19.2, TypeScript 5.9 strict,
Tailwind CSS 4, motion (Framer Motion) 13.
File đích: src/components/map/campus-map.tsx, là Client Component.
Đây là SƠ ĐỒ MẶT BẰNG MỘT NGÔI TRƯỜNG, không phải bản đồ Trái Đất: không cần
phép chiếu, không cần tile, không cần toạ độ GPS, và hệ thống có thể chạy
trong mạng nội bộ nơi Internet bị chặn.
Dữ liệu vào là mảng points, mỗi phần tử có id, code, name, type, building,
floor, mapX, mapY, lostCount, foundCount. Hai toạ độ mapX và mapY lưu theo
PHẦN TRĂM khung bản đồ, giá trị 0 tới 100, và có thể là null với những vị trí
chưa được chấm toạ độ.
Trang chạy trong cả light mode lẫn dark mode; màu nét vẽ phải theo biến CSS
--fg để tự đổi theo theme.

# GOAL
Viết component CampusMap vẽ sơ đồ trường với các khối nhà làm nền và một chấm
cho mỗi vị trí.
Kết quả cuối cùng là một SVG co giãn theo chiều rộng khung chứa mà KHÔNG cần
tính lại toạ độ nào, và mỗi chấm bấm được bằng chuột lẫn bằng bàn phím.

# CONSTRAINTS
- Không dùng thư viện bản đồ nào (Leaflet, Mapbox, Google Maps)
- Không dùng thư viện biểu đồ nào
- Không dùng thẻ <canvas>
- Không tải ảnh hay font từ máy chủ bên ngoài
- Không nhân toạ độ với một hệ số tỷ lệ nào trong JavaScript
- Không dùng useEffect để theo dõi kích thước cửa sổ

# RULES
1. Dòng đầu là comment ghi đường dẫn file, sau đó 'use client', sau đó JSDoc
   nêu ba lý do chọn SVG viết tay và nhắc hệ toạ độ phần trăm.
2. Thẻ svg phải có viewBox="0 0 100 100" và preserveAspectRatio="xMidYMid meet",
   cùng role="img" và aria-label mô tả nội dung sơ đồ.
3. Khối nhà khai trong một mảng hằng ngoài component, mỗi khối có id, label,
   x, y, w, h theo cùng hệ toạ độ 0–100.
4. Màu nét khối nhà dùng currentColor, và màu đó đặt trên thẻ <g> bao ngoài
   bằng class Tailwind trỏ tới biến --fg.
5. mapX và mapY đi thẳng vào cx và cy, không qua phép nhân nào.
6. Vị trí có mapX hoặc mapY bằng null phải bị lọc bỏ trước khi vẽ.
7. Mỗi chấm có tabIndex={0}, role="button", aria-label dạng "<tên>, <n> tin",
   và onKeyDown xử lý cả Enter lẫn phím cách, có gọi preventDefault.

# OUTPUT
Trả về đúng một khối code TSX chứa mảng hằng khối nhà và component CampusMap.
Sau khối code, thêm một đoạn dưới 100 chữ giải thích chuyện gì xảy ra khi
khung chứa có tỷ lệ 4:3 còn viewBox là hình vuông.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có phép nhân toạ độ nào trong output
- [ ] Không có useEffect nào theo dõi resize
- [ ] Thẻ svg có đủ viewBox, preserveAspectRatio, role và aria-label
- [ ] Mọi chấm có đủ bốn thuộc tính: tabIndex, role, aria-label, onKeyDown
- [ ] onKeyDown bắt cả 'Enter' lẫn ' ' và có preventDefault
- [ ] Có bộ lọc loại bỏ điểm thiếu toạ độ trước khi map
```

**Vì sao prompt này viết như vậy.** Câu viết hoa ở CONTEXT — *"Đây là SƠ ĐỒ MẶT BẰNG MỘT NGÔI TRƯỜNG, không phải bản đồ Trái Đất"* — làm một việc quan trọng: nó **loại bỏ một khung tư duy** trước khi mô hình kịp bước vào. Chữ "bản đồ" kích hoạt rất mạnh liên tưởng tới Leaflet và Mapbox, và nếu không chặn ngay từ đầu, mô hình sẽ trả về một component bọc quanh một thư viện dù CONSTRAINTS đã cấm — hoặc tệ hơn, nó viết một SVG nhưng vẫn dựng một hệ toạ độ kiểu kinh vĩ độ vì đó là thứ nó thấy nhiều nhất. Hai gạch cuối của CONSTRAINTS — không nhân toạ độ với hệ số tỷ lệ, không dùng `useEffect` theo dõi kích thước — chặn đúng lối làm sai phổ biến nhất: mô hình rất hay thêm một `useEffect` đo chiều rộng khung rồi nhân toạ độ, vì nó chưa nhận ra `viewBox` đã lo phần đó. Cấm hai thứ ấy buộc nó phải dùng `viewBox` cho đúng công dụng. RULES số 7 liệt kê đủ bốn thuộc tính accessibility thay vì nói "làm cho chấm dùng được bằng bàn phím", vì yêu cầu chung chung thường được đáp ứng bằng một `tabIndex` lẻ loi — có focus nhưng không bấm được bằng Enter, và không có tên gọi. Đoạn giải thích dưới 100 chữ ở cuối OUTPUT là một phép thử: nếu mô hình mô tả đúng hành vi của `meet` với hai tỷ lệ khác nhau thì nó hiểu `viewBox`; nếu nó vòng vo, hãy đọc lại code cẩn thận.

### Prompt 2 — Thêm lớp heatmap

```text
# ROLE
Bạn là engineer làm trực quan hoá dữ liệu, chú trọng việc hình vẽ đọc được với
người mù màu và trong cả hai chế độ sáng tối.

# CONTEXT
Dự án LostLink School. File src/components/map/campus-map.tsx đã có sẵn một
SVG với viewBox="0 0 100 100" vẽ các khối nhà và một chấm cho mỗi vị trí.
Mỗi vị trí có lostCount và foundCount. Người dùng chọn được ba chế độ xem:
tất cả, chỉ tin báo mất, chỉ tin nhặt được.
Bảng màu sản phẩm đã dùng hai màu mang nghĩa cố định: rose cho tin báo mất,
emerald cho tin nhặt được. Heatmap KHÔNG được dùng lại hai màu đó, vì người
xem sẽ tưởng vùng sáng đang nói về loại tin chứ không phải về số lượng.
Trang chạy trong cả light mode lẫn dark mode.
Khoảng 8% nam giới bị mù màu đỏ lục, nên dải màu cầu vồng (xanh dương → xanh
lá → vàng → đỏ) không dùng được: phần xanh lá và phần đỏ trở nên gần như
không phân biệt được và hình mất nghĩa.
Trong SVG không có z-index; thứ tự chồng lớp là thứ tự xuất hiện trong tài liệu.

# GOAL
Thêm một lớp heatmap vẽ vùng sáng tại mỗi vị trí, đậm và rộng theo số tin.
Kết quả cuối cùng là người xem nhìn một cái là chỉ ra được ba chỗ hay thất lạc
nhất, kể cả khi họ bị mù màu đỏ lục hoặc đang xem trên màn hình ngoài nắng.

# CONSTRAINTS
- Không dùng thư viện biểu đồ, không dùng canvas
- Không dùng dải màu cầu vồng hay bất kỳ dải nhiều sắc nào
- Không dùng màu rose hay emerald
- Không để màu là kênh thông tin duy nhất
- Không để phép chia cho 0 xảy ra khi mọi vị trí đều có 0 tin

# RULES
1. Dòng đầu của mỗi khối code là comment ghi đường dẫn file.
2. Vùng nhiệt vẽ bằng <circle> tô bằng một radialGradient khai trong <defs>.
3. radialGradient có ba mốc stop; mốc cuối phải có stopOpacity bằng 0 để nhiều
   vùng chồng nhau không lộ ranh giới hình tròn.
4. Cường độ mã hoá bằng HAI kênh cùng lúc: bán kính và độ đục.
5. Cường độ tính tương đối so với vị trí có nhiều tin nhất, và mẫu số phải
   được chặn dưới ở 1.
6. Lớp heatmap phải được viết TRƯỚC các chấm trong JSX, kèm một comment ngắn
   nói vì sao.
7. Có một chú thích màu ở góc bản đồ, là HTML thường đặt chồng lên SVG bằng
   absolute, với nhãn chữ ở hai đầu dải.

# OUTPUT
Trả về hai khối code TSX: khối <defs> chứa gradient, và khối JSX vẽ lớp
heatmap cùng chú thích màu.
Sau đó thêm một bảng Markdown hai cột: kênh mã hoá, và thông tin nó truyền tải.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Chỉ dùng MỘT sắc màu cho toàn bộ heatmap
- [ ] Không xuất hiện chuỗi 'rose' hay 'emerald' trong output
- [ ] Mốc stop cuối cùng có stopOpacity="0"
- [ ] Mẫu số của phép tính cường độ có Math.max(1, ...)
- [ ] Có comment giải thích vì sao heatmap vẽ trước các chấm
- [ ] Chú thích màu có nhãn chữ ở CẢ HAI đầu dải
- [ ] Bảng cuối có ít nhất ba dòng, trong đó ít nhất một kênh không dùng mắt
```

**Vì sao prompt này viết như vậy.** Con số 8% trong CONTEXT làm được điều mà câu "hãy chú ý người mù màu" không làm được: nó biến một lời khuyên đạo đức thành một ràng buộc kỹ thuật có kích thước. Mô hình đã học rất nhiều heatmap dùng dải cầu vồng — đó là mặc định của gần như mọi thư viện — nên phải nêu **lý do dải đó hỏng** chứ không chỉ cấm dùng, nếu không nó sẽ chọn một dải nhiều sắc khác và nghĩ mình đã tuân thủ. Đoạn về rose và emerald cũng vậy: nó không nói "đừng dùng hai màu này" mà nói **hậu quả** — người xem sẽ hiểu nhầm ý nghĩa của vùng sáng — nên mô hình hiểu đây là bài toán mã hoá thông tin chứ không phải bài toán phối màu. Câu về z-index đặt ở cuối CONTEXT là một sự thật kỹ thuật mà mô hình hay quên, và hậu quả của việc quên nó thì thấy ngay nhưng khó chẩn đoán: các chấm bị vệt cam phủ lên và trông mờ, mà không có gì trong code nói rằng thứ tự viết là nguyên nhân. Bảng "kênh mã hoá" ở OUTPUT, cộng với mục EVALUATION đòi ít nhất một kênh không dùng mắt, buộc mô hình nghĩ tới `aria-label` và danh sách chữ — hai thứ mà một prompt về heatmap gần như không bao giờ khiến mô hình nhớ tới.

### Prompt 3 — Lấy số liệu cho bản đồ mà không rơi vào N+1

```text
# ROLE
Bạn là backend engineer viết tầng lấy dữ liệu cho Server Component, chú trọng
số lượng truy vấn chứ không chỉ chú trọng kết quả đúng.

# CONTEXT
Dự án LostLink School. Next.js 16 App Router, Prisma 7.10, PostgreSQL 17.
File đích: src/app/(app)/ban-do/page.tsx, là Server Component async.
Model Location có: id, code, name, type, building, floor, mapX, mapY, isActive.
Model Item có: id, kind (enum LOST|FOUND), locationId (nullable), và nhiều cột
khác không cần dùng ở đây.
Trường hiện có khoảng 30 vị trí đang hoạt động, và con số này sẽ tăng dần.
Trên môi trường production, server ứng dụng và database nằm ở hai nơi khác
nhau, nên mỗi lượt gọi database tốn vài mili giây latency mạng — và latency ấy
lớn hơn nhiều so với thời gian database thật sự làm việc.
Component CampusMap cần một mảng MapPoint, mỗi phần tử là toàn bộ trường của
Location cộng hai số lostCount và foundCount.

# GOAL
Viết Server Component lấy dữ liệu và dựng mảng MapPoint.
Kết quả cuối cùng là trang gọi database ĐÚNG HAI LẦN bất kể có bao nhiêu vị
trí — 30 vị trí hay 300 vị trí đều là hai lần.

# CONSTRAINTS
- Không có await nào nằm bên trong một vòng lặp hay bên trong hàm truyền cho .map()
- Không dùng raw SQL; chỉ dùng Prisma Client API
- Không gọi db.item.count() riêng cho từng vị trí
- Không select toàn bộ cột của Location; chỉ lấy những cột component cần
- Không để vị trí chưa có tin nào bị loại khỏi kết quả

# RULES
1. Dòng đầu là comment ghi đường dẫn file, sau đó JSDoc nêu vì sao dùng một
   groupBy thay vì đếm cho từng vị trí, có nhắc tên gọi của vấn đề đó.
2. Hai truy vấn chạy song song bằng Promise.all, vì chúng độc lập nhau.
3. Truy vấn đếm dùng db.item.groupBy gộp theo cặp ['locationId', 'kind'].
4. Ghép số liệu vào danh sách vị trí bằng một Map tra theo locationId, không
   dùng array.find trong vòng lặp.
5. Vị trí chưa có tin nào phải nhận lostCount và foundCount bằng 0, không phải
   undefined.
6. searchParams của Next.js 16 là một Promise và phải được await.

# OUTPUT
Trả về đúng một khối code TSX là toàn bộ nội dung file.
Sau khối code, thêm một bảng Markdown ba cột: cách làm, số truy vấn với 30 vị
trí, số truy vấn với 300 vị trí.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đếm số lời gọi db.* trong output: phải đúng bằng 2
- [ ] Không có await nào bên trong .map() hay bên trong for
- [ ] groupBy gộp theo đúng hai cột và có _count
- [ ] Việc ghép dùng Map.get, không dùng array.find
- [ ] Có ?? 0 hoặc tương đương cho vị trí chưa có tin
- [ ] searchParams được await
- [ ] Bảng cuối cho thấy bản đúng giữ nguyên 2 truy vấn ở cả hai cột
```

**Vì sao prompt này viết như vậy.** Câu quan trọng nhất nằm ở GOAL và nó được phát biểu như một **bất biến kiểm được**: đúng hai lần gọi database, bất kể số vị trí. Nếu chỉ nói "tránh N+1", mô hình sẽ gật đầu rồi vẫn viết `Promise.all` bọc quanh một mảng `count` — vì trong đầu nó, chạy song song đã là "tối ưu". Vì thế CONSTRAINTS phải chặn thẳng hình dạng code sai (`await` bên trong `.map()`) chứ không chỉ chặn tên gọi của vấn đề. Đoạn về latency mạng ở CONTEXT giải thích **vì sao** số truy vấn quan trọng hơn là công việc mà mỗi truy vấn làm; không có đoạn đó, mô hình có thể lý luận rằng ba mươi phép `count` đều rất nhẹ nên không sao — một lý luận đúng về CPU và sai về tổng thời gian. Ràng buộc "không để vị trí chưa có tin bị loại khỏi kết quả" chặn một lỗi tinh vi: `groupBy` chỉ trả về những nhóm **có dòng**, nên nếu bạn dựng danh sách điểm từ kết quả `groupBy` thay vì từ danh sách `Location`, mọi vị trí chưa có tin sẽ biến mất khỏi bản đồ — và đó chính là những vị trí mà người dùng cần nhìn thấy nhất để báo tin đầu tiên. Bảng ba cột ở OUTPUT với hai mức quy mô buộc mô hình đối chiếu hai cách làm bằng số, và một mô hình vừa viết code N+1 sẽ tự lộ ra ở cột thứ ba.

---

## 33.12 Nếu bị kẹt

**Bản đồ hiện ra trống trơn, không có khối nhà nào.** Kiểm `viewBox` có đúng `"0 0 100 100"` không. Nếu bạn để mặc định không có `viewBox`, đơn vị trong SVG trở thành pixel, và một khối nhà rộng `32` sẽ là 32 pixel — nhỏ tới mức gần như không thấy.

**Các chấm dồn về góc trên bên trái.** Toạ độ đang được coi là pixel chứ không phải đơn vị viewBox. Kiểm lại `viewBox`, và kiểm xem có ai đó nhân toạ độ với một hệ số nào không.

**Các chấm dồn vào giữa và hai bên có dải trống.** Đây không phải lỗi. `preserveAspectRatio="xMidYMid meet"` cộng với khung chứa tỷ lệ 4:3 và viewBox vuông cho ra đúng kết quả đó. Nếu bạn muốn hình lấp đầy, đổi `aspect-[4/3]` thành `aspect-square`, hoặc đổi `viewBox` thành `"0 0 100 75"` và điều chỉnh lại toạ độ khối nhà cho khớp.

**Đường tròn biến thành hình bầu dục.** `preserveAspectRatio="none"` đang bật, hoặc bị bỏ hẳn trong khi khung có tỷ lệ khác viewBox. Đặt lại `"xMidYMid meet"`.

**Vùng nhiệt không hiện.** Xem hộp CHẾ ĐỘ HỎNG ở mục 33.5. Ba nguyên nhân theo thứ tự: `maxCount` bằng 0 dẫn tới `NaN`, `id` của gradient không khớp chuỗi trong `url(#...)`, hoặc dữ liệu chưa có tin nào.

**Vùng nhiệt phủ lên các chấm và làm chúng mờ.** Bạn viết lớp heatmap sau lớp chấm. SVG không có `z-index`; đổi thứ tự trong JSX.

**Hoạt ảnh phóng to làm chấm bay về góc trên trái.** Thiếu `transformBox: 'fill-box'` và `transformOrigin: 'center'`. Mặc định, phép biến hình trong SVG lấy gốc toạ độ của cả canvas làm tâm.

**Chữ tên toà nhà bị cắt hoặc nhô ra ngoài khối.** Toạ độ `y` của `<text>` là đường cơ sở của chữ, không phải mép trên. Cộng thêm một khoảng bằng khoảng cỡ chữ, như `building.y + 3` trong code thật.

**Chữ trên bản đồ quá nhỏ hoặc quá to.** `fontSize` cũng nằm trong hệ toạ độ viewBox. Với `viewBox` 100 đơn vị, `fontSize="1.9"` nghĩa là chữ cao 1,9% chiều rộng bản đồ. Đừng đặt `fontSize="14"` theo thói quen CSS — trên bản đồ này nó sẽ chiếm 14% chiều cao.

**Tab không tới được các chấm.** Thiếu `tabIndex={0}`. Nhớ rằng phần tử SVG **không** tự nằm trong thứ tự Tab như thẻ `<button>` của HTML.

**Bấm Enter vào một chấm thì không có gì xảy ra, hoặc bấm phím cách thì trang cuộn xuống.** Thiếu `onKeyDown`, hoặc có nhưng thiếu `event.preventDefault()`. Gán `role="button"` là nhận trách nhiệm cài đặt hành vi của một nút, và trình duyệt không làm hộ.

**Trang `/ban-do` tải chậm hẳn trên production trong khi ở máy local thì nhanh.** Gần như chắc chắn là N+1. Bật log query theo hộp GÕ GÌ, GÕ Ở ĐÂU ở mục 33.8 và đếm số dòng `SELECT`. Trên máy local, database chạy cùng máy nên latency gần bằng 0 và lỗi này không lộ ra.

**Vài vị trí biến mất khỏi bản đồ sau khi bạn sửa phần lấy dữ liệu.** Bạn đang dựng danh sách điểm từ kết quả `groupBy` thay vì từ danh sách `Location`. `groupBy` chỉ trả về những nhóm có ít nhất một dòng, nên mọi vị trí chưa có tin nào sẽ không có mặt. Danh sách gốc phải là `locations`, và số liệu được ghép vào đó.

**Thứ tự các chấm đổi mỗi lần bấm nút lọc.** Bạn đang gọi `points.sort(...)` trực tiếp trên props. `sort` sắp xếp tại chỗ và sửa mảng gốc. Sao chép trước bằng `[...points]`.

**Bản đồ trông đúng ở dark mode nhưng nhạt nhoà ở light mode.** Nét vẽ đang dùng một màu viết cứng thay vì `currentColor` cộng biến `--fg`. Kiểm mọi thuộc tính `stroke` và `fill` của khối nhà.

**Đọc thêm ở đâu.** Với `viewBox` và `preserveAspectRatio`, trang MDN về `viewBox` có một loạt ví dụ tương tác đáng nghịch thử, và bài "How to Scale SVG" trên CSS-Tricks giải thích trọn vẹn quan hệ giữa ba thuộc tính kích thước. Với gradient trong SVG, MDN có trang riêng cho `linearGradient` và `radialGradient` kèm mọi thuộc tính. Với việc chọn màu cho dữ liệu, `colorbrewer2.org` là công cụ chọn bảng màu có bộ lọc "an toàn với người mù màu" và "in đen trắng vẫn đọc được" — nó dành cho bản đồ chuyên đề nhưng nguyên tắc áp dụng cho mọi hình. Với vấn đề N+1, phần "Query optimization" trong tài liệu Prisma có mục riêng, và nhớ kiểm thanh chọn version đang là 7.

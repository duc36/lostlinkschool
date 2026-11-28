# Chương 38 — Điểm việc tốt, huy hiệu, bảng vàng

> **Sau chương này bạn làm được gì**
> - Nói được hai điều kiện để một bảng vàng có tác dụng giáo dục, và nhận ra bảng vàng nào không có
> - Thiết kế một thang điểm mà phần thưởng lớn nhất nằm ở bước cuối, và giải thích được hậu quả cụ thể nếu làm ngược lại
> - Viết `awardPoints` với `$transaction` để hai lần ghi không bao giờ lệch nhau
> - Dựng hệ huy hiệu theo ba metric mà thêm huy hiệu mới chỉ cần thêm một dòng dữ liệu, không sửa code
> - Dựng bảng vàng cá nhân và bảng vàng theo lớp, và nói được vì sao ở trường phổ thông thì bảng theo lớp mới là bảng có sức nặng
> - Kể ra bốn cách gian lận cụ thể và chỉ ra chỗ nào trong thiết kế chặn từng cách
>
> **Bạn cần có trước:** Chương 15 (Prisma, quan hệ), Chương 33 (luồng claim và bàn giao), Chương 37 (`notify`).   **Thời gian ước lượng:** 150 phút

Trong phòng hội đồng, cuối tuần thi đua. Cô giáo chủ nhiệm lớp 11A3 đọc bản tổng kết: đi học đúng giờ, vệ sinh lớp, điểm kiểm tra, và một dòng mới thêm từ học kỳ này — *điểm việc tốt trên LostLink: 214*.

Con số đó có nghĩa là gì? Nếu nó có nghĩa là học sinh lớp 11A3 đã đăng hai trăm mười bốn cái tin, thì nó vô nghĩa. Đăng tin mất mười lăm giây, và một bạn muốn cày điểm cho lớp có thể ngồi trong giờ ra chơi đăng ba mươi tin về ba mươi cái bút bi tưởng tượng.

Nếu nó có nghĩa là đã có chừng chín món đồ thật về đúng tay chủ nhờ lớp 11A3, thì nó rất có nghĩa — và không cách nào làm giả được, vì mỗi lần cộng hai mươi lăm điểm ứng với một lần thầy giám thị đứng ở phòng bàn giao, đọc mã sáu số, và trao món đồ cho một người khác.

Cùng một con số trên bảng thi đua. Khác nhau ở chỗ điểm được cộng lúc nào.

Chương này nói về cách thiết kế cái "lúc nào" đó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới một quán cà phê phát thẻ tích điểm. Có hai cách in thẻ. Cách một: đóng dấu mỗi lần khách bước vào cửa. Cách hai: đóng dấu mỗi lần khách mua một ly. Cách một dễ làm hơn, và trong một tuần sẽ có người đi ra đi vào ba mươi lần để lấy dấu. Cách hai khó gian hơn, vì muốn có dấu thì phải thật sự trả tiền cho một ly cà phê. Toàn bộ chương này là chuyện chọn cách hai, và chọn cho đúng cái "một ly cà phê" trong hệ thống của mình.

---

## 38.1 Hai điều kiện, viết ngay trong comment trang

Comment đầu trang bảng vàng không mô tả code. Nó phát biểu điều kiện để tính năng này có tác dụng:

```tsx
// src/app/(app)/bang-vang/page.tsx
/**
 * src/app/(app)/bang-vang/page.tsx — bảng vàng trung thực.
 *
 * Đây là phần "giáo dục ý thức" trong mục tiêu dự án, và nó chỉ có tác dụng
 * nếu thoả hai điều kiện:
 *
 *   1. **Điểm phải khó kiếm và khó gian.** Điểm chỉ cộng khi món đồ thật sự về
 *      tay chủ, sau khi giám thị bàn giao. Đăng tin không đủ.
 *   2. **Bảng phải nhìn thấy được.** Xếp hạng lớp quan trọng không kém xếp
 *      hạng cá nhân, vì thi đua ở trường phổ thông diễn ra theo lớp.
 */
```

Hai điều kiện này không thừa, và chúng không đối xứng.

**Điều kiện thứ nhất là điều kiện về tính thật.** Một hệ điểm mà ai cũng biết cách cày sẽ mất giá trị trong đúng một tuần — không phải vì có nhiều người gian, mà vì chỉ cần một người gian được và khoe ra là những người còn lại thôi coi trọng nó. Sau đó bảng xếp hạng vẫn chạy, vẫn hiện số, và không ai nhìn nữa.

**Điều kiện thứ hai là điều kiện về sự chú ý.** Một hệ điểm hoàn hảo mà nằm ở một trang không ai mở thì cũng không thay đổi hành vi của ai. Ở trường phổ thông Việt Nam, thứ được nhìn hàng tuần là bảng thi đua giữa các lớp — nó được đọc trong giờ chào cờ, dán ở bảng tin, và ảnh hưởng tới cả lớp chứ không riêng ai. Nối vào đó là cách rẻ nhất để một hệ điểm có người nhìn.

Cần thừa nhận thẳng một giới hạn: gamification — dùng cơ chế trò chơi cho việc không phải trò chơi — không phải lúc nào cũng tốt. Có cả một dòng nghiên cứu về việc thưởng cho một hành vi vốn được làm vì lý do bên trong có thể làm giảm chính động lực đó. Một bạn học sinh trả lại đồ vì bạn ấy thấy nên làm vậy; khi có điểm, hành vi ấy có nguy cơ chuyển thành một giao dịch.

LostLink đứng ở giữa bằng hai lựa chọn cụ thể. Điểm không đổi được thành phần thưởng vật chất nào — nó chỉ hiện lên bảng. Và bảng nhấn mạnh **cả lớp** chứ không chỉ cá nhân, nên phần thưởng mang tính chung. Đó là quyết định thiết kế, không phải chân lý, và nếu một trường thấy nó không hợp thì tắt hẳn trang bảng vàng cũng không làm hỏng phần nào khác của hệ thống.

---

## 38.2 Thang điểm: vì sao phần thưởng lớn nhất nằm ở bước cuối

Bốn con số nằm trong file cấu hình dùng chung:

```ts
// src/config/site.ts
  /** Điểm việc tốt cho từng hành động. */
  points: {
    reportFound: 5,
    submitToOffice: 10,
    itemReturned: 25,
    confirmMatch: 3,
  },
```

Đọc theo thứ tự thời gian của một món đồ: nhặt được và đăng tin (5), mang nộp cho văn phòng thay vì giữ trong cặp (10), xác nhận một gợi ý ghép nối (3), và món đồ về đúng tay chủ (25).

Hai mươi lăm điểm cho bước cuối là **năm lần** điểm cho bước đầu. Con số đó không ngẫu nhiên, và trang bảng vàng nói thẳng lý do cho người dùng đọc:

```tsx
// src/app/(app)/bang-vang/page.tsx
              <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
                Thang điểm cố ý đặt phần thưởng lớn nhất ở bước cuối. Nếu đăng tin được nhiều điểm
                hơn, hệ thống sẽ biến thành cuộc thi xem ai đăng nhiều nhất — chứ không phải ai giúp
                được nhiều nhất.
              </p>
```

Hãy thử đảo ngược để thấy rõ. Giả sử `reportFound: 25` và `itemReturned: 5`.

Bây giờ hành động sinh điểm nhanh nhất là đăng tin, và đăng tin là thao tác một người tự làm được, một mình, không cần ai xác nhận. Trong hai tuần, feed ngập tin nhặt được về những món đồ mơ hồ: "một cái bút", "một tờ giấy", "một cái kẹp tóc". Bộ matching ở Chương 24 phải chấm điểm với hàng nghìn tin rác, và chất lượng gợi ý tụt xuống. Người thật sự mất đồ mở feed ra và không tìm thấy gì giữa đống nhiễu.

Cần chú ý: hệ thống lúc đó **vẫn chạy đúng**. Không có bug nào. Mọi test vẫn xanh. Nó chỉ đơn giản là đang thưởng cho hành vi sai, và người dùng — hoàn toàn hợp lý — làm theo thứ được thưởng.

Đây là bài học lớn nhất của chương, và nó rộng hơn chuyện điểm số: **bất cứ con số nào bạn thưởng, người dùng sẽ tối đa hoá con số đó.** Không phải vì họ xấu, mà vì đó là thứ hệ thống nói ra rằng nó coi trọng. Vậy nên câu hỏi khi thiết kế một hệ điểm không phải "hành động nào đáng khen" mà là "nếu ai đó cố gắng đạt điểm cao nhất bằng mọi cách hợp lệ, hệ thống sẽ trông thế nào".

Thang điểm hiện tại trả lời được câu đó. Muốn nhiều điểm, bạn phải có nhiều món đồ về tay chủ. Muốn có nhiều món đồ về tay chủ, bạn phải nhặt được đồ thật, mô tả đủ rõ để bộ matching tìm ra chủ, và đi qua toàn bộ luồng bàn giao. Không có đường tắt nào ngắn hơn việc thật sự giúp được người khác.

Còn hai con số ở giữa cũng có lý do riêng. `submitToOffice: 10` gấp đôi `reportFound: 5` vì nộp đồ cho văn phòng là một hành vi tốn công hơn — phải đi bộ tới phòng giám thị — nhưng làm cho món đồ dễ về tay chủ hơn hẳn so với việc giữ trong cặp rồi quên. Còn `confirmMatch: 3` là con số nhỏ nhất, vì xác nhận một gợi ý chỉ là bấm một nút; nó có điểm để khuyến khích người ta phản hồi cho bộ matching, nhưng ít tới mức không ai đi cày.

> **ĐÁNH ĐỔI.** Phần thưởng dồn vào bước cuối có một cái giá thật: **phần thưởng đến rất muộn.** Một bạn nhặt được đồ hôm thứ Hai có thể tới thứ Sáu mới thấy hai mươi lăm điểm, khi chủ nhân xuất hiện và nhận đồ. Trong lý thuyết về động lực, phần thưởng càng gần hành vi thì càng có sức. Đó chính là lý do vẫn giữ năm điểm cho bước đăng tin — một phản hồi nhỏ ngay lập tức để hành động không rơi vào im lặng — chứ không đặt về không. Nếu đo được và thấy người ta bỏ dở nhiều, có thể cân nhắc nâng bước đầu lên bảy hoặc tám, nhưng không bao giờ nâng tới gần hai mươi lăm.

---

## 38.3 Bốn chỗ điểm được cộng

Điểm không tự cộng. Có đúng ba lời gọi `awardPoints` trong toàn bộ dự án, và mỗi lời gọi nằm ở một chỗ đáng chú ý.

Chỗ thứ nhất, ngay sau khi một tin nhặt được tạo xong:

```ts
// src/server/actions/items.ts
  if (user && input.kind === 'FOUND') {
    await awardPoints(
      user.id,
      input.storageState === 'AT_OFFICE' ? 'submitToOffice' : 'reportFound',
      item.id,
    )
  }
```

Hai điều kiện lồng nhau. Chỉ tin `FOUND` mới có điểm — báo mất đồ là việc cho chính mình, không phải việc tốt. Và loại điểm phụ thuộc `storageState`: đồ đang ở văn phòng thì mười điểm, đồ còn giữ trong tay thì năm.

Chỗ thứ hai, khi người dùng xác nhận một gợi ý ghép nối:

```ts
// src/server/actions/matches.ts
    await awardPoints(user.id, 'confirmMatch', match.foundItem.id)
```

Chỗ thứ ba là chỗ quan trọng nhất, nằm trong service xử lý bàn giao:

```ts
// src/server/services/claims.ts
  if (claim.item.reporterId) {
    await awardPoints(claim.item.reporterId, 'itemReturned', claim.item.id)
```

Ba chi tiết trong ba dòng này.

**Điểm cộng cho `claim.item.reporterId`, không phải cho người đang thao tác.** Người bấm nút "Đã trao đồ" là thầy giám thị. Người xứng đáng nhận điểm là bạn học sinh đã nhặt được và đăng tin. Nhầm chỗ này là một lỗi rất dễ mắc — hàm nào cũng có sẵn một biến `user` là người đang đăng nhập, và viết `awardPoints(user.id, ...)` là phản xạ.

**Có kiểm `if (claim.item.reporterId)`** vì tin có thể do giám thị đăng hộ mà không gắn với người nhặt nào. Không có điểm nào cho một người không tồn tại.

**Lời gọi nằm sau khối `$transaction` đổi trạng thái món đồ.** Nghĩa là điểm chỉ được cộng sau khi việc bàn giao đã được ghi nhận thành công.

Còn tham số thứ ba, `item.id`, phục vụ một việc mà chương sau sẽ dùng tới: mỗi lần cộng điểm đều biết nó gắn với món đồ nào, nên khi có tranh chấp thì tra ngược lại được.

> **TỪ HỆ THỐNG THẬT.** Ba lời gọi `awardPoints` nằm ở `src/server/actions/items.ts` dòng 132, `src/server/actions/matches.ts` dòng 68, và `src/server/services/claims.ts` dòng 311. Đáng chú ý là **không có** lời gọi nào trong `src/app/` — không một component nào tự cộng điểm. Mọi con đường tới điểm đều đi qua tầng server, sau khi một sự kiện nghiệp vụ đã xảy ra. Đó là lý do không có API nào để một trang gọi "cộng cho tôi mười điểm".

---

## 38.4 `awardPoints` và vì sao cần `$transaction`

```ts
// src/server/services/gamification.ts
/** Cộng điểm và ghi lại lý do. Trả về tổng điểm mới của người đó. */
export async function awardPoints(
  userId: string,
  reason: PointReason,
  itemId?: string | null,
): Promise<number> {
  const points = rules.points[reason]

  const [, user] = await db.$transaction([
    db.goodDeed.create({
      data: { userId, itemId: itemId ?? null, points, reason: REASON_LABEL[reason] },
    }),
    db.user.update({
      where: { id: userId },
      data: { points: { increment: points } },
      select: { points: true },
    }),
  ])

  await checkBadges(userId)
  return user.points
}
```

Hàm này ghi vào hai chỗ, và hai chỗ đó phải luôn khớp nhau.

Bảng `good_deeds` là **sổ ghi từng dòng**: mỗi lần cộng điểm là một record với người nhận, số điểm, lý do bằng tiếng Việt, và món đồ liên quan. Cột `points` trên bảng `users` là **tổng đã tính sẵn**.

Vì sao lưu cả hai khi tổng có thể tính lại từ sổ bất cứ lúc nào? Vì bảng vàng phải sắp xếp theo điểm. Nếu chỉ có sổ, mỗi lần mở trang bảng vàng là một phép `SUM` gộp nhóm trên toàn bộ lịch sử của mọi người. Với vài trăm học sinh sau một năm học, đó là hàng chục nghìn dòng phải cộng lại cho mỗi lượt xem trang. Giữ sẵn tổng biến việc đó thành một câu `ORDER BY points DESC` chạy trên một index.

Cách này gọi là **denormalization** — cố ý lưu trùng một dữ liệu đã suy ra được, để đọc nhanh. Và mọi denormalization đều mang theo cùng một rủi ro: hai bản có thể trôi ra khỏi nhau.

Hãy hình dung không có `$transaction`. Hàm ghi một dòng vào `good_deeds` thành công. Rồi giữa hai lời gọi, kết nối database rớt, hoặc tiến trình bị dừng vì một lần deploy. Câu `update` cộng điểm không bao giờ chạy. Kết quả: sổ nói bạn ấy có 25 điểm, tổng nói 0. Không có lỗi nào được ghi ở đâu — chỉ có một sự lệch, và nó sẽ nằm đó cho tới khi có người đối chiếu tay.

Lệch kiểu này rất khó phát hiện vì nó không gây ra triệu chứng nào. Trang vẫn chạy, số vẫn hiện, chỉ là số sai. Và nó tích luỹ: mỗi lần hỏng lại lệch thêm một chút.

`db.$transaction([...])` bọc cả hai câu lệnh vào một transaction ở tầng database. Database bảo đảm một trong hai kết quả: cả hai câu cùng thành công, hoặc không câu nào có tác dụng. Không có trạng thái ở giữa, kể cả khi tiến trình chết giữa chừng.

Ba chi tiết cú pháp đáng ghi nhớ.

**Dạng mảng chứ không dạng callback.** Prisma có hai kiểu `$transaction`. Truyền một mảng câu lệnh như ở đây là kiểu ngắn, dùng khi các câu lệnh độc lập và không cần dùng kết quả của nhau. Kiểu còn lại nhận một hàm và cho phép chạy logic ở giữa, nhưng nó giữ kết nối lâu hơn.

**`const [, user] =`** là destructuring có bỏ trống phần tử đầu. Mảng trả về có hai phần tử theo đúng thứ tự câu lệnh; phần tử đầu là record `GoodDeed` vừa tạo mà hàm không dùng tới, nên dấu phẩy đứng một mình bỏ qua nó. Cách viết này gọn hơn `result[1]` và nói rõ mảng có hai phần tử.

**`{ increment: points }`** là chỗ đáng học nhất. Nó dịch thành `SET points = points + 25` chạy thẳng trong database, chứ không phải đọc giá trị hiện tại ra rồi cộng ở JavaScript rồi ghi lại. Khác biệt lộ ra khi hai lời gọi chạy gần nhau: nếu đọc rồi ghi, cả hai cùng đọc được 100, cả hai cùng ghi 125, và một lần cộng biến mất. Đây là **lost update**, và `increment` làm cho nó không xảy ra được vì phép cộng do database làm dưới khoá của chính nó.

Còn `await checkBadges(userId)` nằm **ngoài** transaction là cố ý. Việc trao huy hiệu chậm hơn, đụng tới nhiều bảng, và nếu nó hỏng thì điểm vẫn phải được cộng — một huy hiệu chậm vài phút không ai chết, một điểm mất thì lệch sổ.

> **DỪNG LẠI VÀ THỬ.** Mở `npx prisma studio` trong thư mục `lostlink-school/`. Mở bảng `users`, chọn một người có điểm, ghi lại con số ở cột `points`. Sang bảng `good_deeds`, lọc theo `userId` của người đó, cộng tay cột `points`. Hai số phải bằng nhau. Bây giờ sửa tay cột `points` ở bảng `users` thành một số khác và mở lại trang `/bang-vang` — bạn sẽ thấy bảng vàng tin vào con số bạn vừa bịa, không tin vào sổ. Đó chính xác là thứ `$transaction` tồn tại để ngăn.

---

## 38.5 Huy hiệu: ba metric và một vòng lặp

Điểm là một con số tăng dần và không có mốc nào. Huy hiệu là cách đánh dấu những mốc đáng nhớ.

LostLink có tám huy hiệu, chia theo ba chỉ tiêu:

```ts
// src/server/services/gamification.ts
/**
 * Kiểm tra và trao huy hiệu mới.
 *
 * Ba loại chỉ tiêu:
 *   returned_count — số món đồ mình nhặt được đã về tay chủ
 *   found_count    — số tin nhặt được đã đăng
 *   points         — tổng điểm việc tốt
 */
```

Ba metric này đo ba thứ khác nhau về một người, và đó là lý do có cả ba.

**`returned_count`** đo kết quả thật. Đây là metric khó nhất và cao quý nhất, nên huy hiệu vàng nằm ở đây.

**`found_count`** đo sự tham gia. Dễ hơn nhiều, nên chỉ có hai huy hiệu ở bậc thấp — đủ để một bạn mới dùng lần đầu nhận được phản hồi ngay lập tức, không đủ để ai đó cày.

**`points`** đo tích luỹ tổng hợp qua thời gian, và nó là metric duy nhất có huy hiệu bậc cao nhất.

Dữ liệu huy hiệu nằm trong seed chứ không nằm trong code:

```ts
// prisma/seed.ts
  {
    code: 'FIRST_RETURN',
    name: 'Trả lại nguyên vẹn',
    description: 'Có 1 món đồ nhặt được đã về đúng tay chủ.',
    icon: 'PackageCheck',
    tier: 'BRONZE' as const,
    threshold: 1,
    metric: 'returned_count',
  },
  {
    code: 'THREE_RETURN',
    name: 'Địa chỉ tin cậy',
    description: 'Có 3 món đồ nhặt được đã về đúng tay chủ.',
    icon: 'ShieldCheck',
    tier: 'SILVER' as const,
    threshold: 3,
    metric: 'returned_count',
  },
  {
    code: 'TEN_RETURN',
    name: 'Huyền thoại trung thực',
    description: 'Có 10 món đồ nhặt được đã về đúng tay chủ.',
    icon: 'Crown',
    tier: 'GOLD' as const,
    threshold: 10,
    metric: 'returned_count',
  },
```

Mỗi huy hiệu là một hàng trong bảng `badges` với đúng hai trường quyết định logic: `metric` nói đo cái gì, `threshold` nói cần bao nhiêu.

Đó là một quyết định kiến trúc đáng gọi tên: **đưa quy tắc vào dữ liệu thay vì vào code.** Muốn thêm huy hiệu "Có 25 món đồ đã về tay chủ", bạn thêm một hàng vào bảng — không sửa một dòng code nào, không deploy lại. Thầy cô quản lý hệ thống có thể tự thêm qua khu admin.

Cái giá là thêm một tầng gián tiếp: đọc code không thấy ngay huy hiệu nào tồn tại, phải mở database ra xem. Với tám huy hiệu thì đánh đổi này rõ ràng có lợi; với hai huy hiệu cố định mãi mãi thì viết thẳng vào code lại dễ đọc hơn.

> **GÕ GÌ, GÕ Ở ĐÂU.** Tám huy hiệu này chỉ có trong database sau khi seed chạy. Trong thư mục `lostlink-school/`, gõ `npx prisma db seed`. Rồi mở `npx prisma studio`, vào bảng `badges`, và bạn sẽ thấy đúng tám hàng với ba giá trị khác nhau ở cột `metric`. Muốn thêm một huy hiệu thứ chín, bấm "Add record" ngay trong Prisma Studio: điền `code` là một chuỗi chưa ai dùng, `metric` là đúng một trong ba chuỗi có sẵn, `threshold` là con số bạn muốn. Không sửa file nào, không chạy lại gì. Lần cộng điểm tiếp theo, `checkBadges` sẽ thấy nó.

---

## 38.6 `checkBadges`: một vòng lặp thay cho tám nhánh `if`

```ts
// src/server/services/gamification.ts
export async function checkBadges(userId: string) {
  const [badges, owned, user, returnedCount, foundCount] = await Promise.all([
    db.badge.findMany(),
    db.userBadge.findMany({ where: { userId }, select: { badgeId: true } }),
    db.user.findUnique({ where: { id: userId }, select: { points: true } }),
    db.item.count({ where: { reporterId: userId, kind: 'FOUND', status: 'RETURNED' } }),
    db.item.count({ where: { reporterId: userId, kind: 'FOUND' } }),
  ])

  if (!user) return []

  const ownedIds = new Set(owned.map((o) => o.badgeId))
  const metrics: Record<string, number> = {
    returned_count: returnedCount,
    found_count: foundCount,
    points: user.points,
  }

  const earned: string[] = []
  for (const badge of badges) {
    if (ownedIds.has(badge.id)) continue
    const value = metrics[badge.metric] ?? 0
    if (value < badge.threshold) continue

    await db.userBadge.create({ data: { userId, badgeId: badge.id } }).catch(() => {})
    earned.push(badge.name)

    await notify({
      userId,
      type: 'BADGE_EARNED',
      title: `Bạn vừa nhận huy hiệu "${badge.name}"`,
      body: badge.description,
      url: '/toi',
    })
  }

  return earned
}
```

**Dòng 2–9** chạy năm truy vấn cùng lúc bằng `Promise.all`. Năm truy vấn này độc lập với nhau, nên chạy tuần tự sẽ mất tổng thời gian của cả năm, còn chạy song song chỉ mất thời gian của cái chậm nhất. Với một hàm chạy sau mỗi lần cộng điểm, khác biệt đó đáng giữ.

Chú ý hai truy vấn `count` cuối chỉ khác nhau một điều kiện: cái đầu thêm `status: 'RETURNED'`. Đó là toàn bộ khác biệt giữa "số tin đã đăng" và "số món thật sự về tay chủ" — và cũng là toàn bộ khác biệt giữa một metric dễ cày và một metric không cày được.

**Dòng 13** dựng một `Set` các huy hiệu đã có. Dùng `Set` chứ không phải mảng vì phép kiểm `has` trên `Set` là hằng thời gian, còn `includes` trên mảng phải quét. Với tám huy hiệu thì không đo được khác biệt; đây là thói quen đúng chứ không phải tối ưu cần thiết.

**Dòng 14–18** là chỗ đáng học nhất trong hàm. Ba metric được gom vào một object có khoá là chuỗi. Nhờ vậy, dòng `metrics[badge.metric]` tra được giá trị tương ứng với bất kỳ metric nào, và vòng lặp không cần biết có bao nhiêu loại.

Hãy so sánh với cách viết mà phần lớn người mới sẽ chọn: tám nhánh `if`, mỗi nhánh cho một huy hiệu. Cách đó chạy được, và nó hỏng theo hai kiểu. Thêm huy hiệu phải sửa code. Và tám nhánh `if` viết bằng tay thì sớm muộn có một nhánh dùng nhầm biến — một lỗi copy-paste kinh điển, và là loại lỗi mà test không bắt được nếu bạn cũng copy-paste luôn cả test.

**Dòng 21–23** bỏ qua huy hiệu đã có và huy hiệu chưa đủ chỉ tiêu. Dùng `continue` chứ không lồng `if` vào nhau giữ cho phần thân vòng lặp phẳng và dễ đọc.

**Dòng 25** có một chi tiết nhỏ đáng nói: `.catch(() => {})`. Bảng `user_badges` có `@@unique([userId, badgeId])`, nên tạo trùng sẽ ném lỗi. Trùng xảy ra khi nào? Khi hai lời gọi `awardPoints` chạy gần nhau — chẳng hạn một bạn xác nhận ghép nối rồi giám thị bàn giao ngay sau đó — và cả hai cùng thấy chỉ tiêu đã đủ. Nuốt lỗi ở đây là đúng, vì kết quả mong muốn đã đạt được: người đó có huy hiệu. Ném lỗi ra chỉ làm hỏng lời gọi `awardPoints` đang bọc ngoài, mà cộng điểm thì đã xong rồi.

**Dòng 28–34** gửi thông báo. Không đặt `external: true`, nên tin này chỉ hiện trong ứng dụng — nhận huy hiệu là chuyện vui nhưng không đáng làm phiền ai bằng email lúc mười giờ đêm.

Cần chỉ ra một giới hạn thật của hàm này: khi nhận nhiều huy hiệu một lúc, các lời gọi `create` và `notify` chạy tuần tự trong vòng lặp chứ không song song. Với tám huy hiệu và trường hợp thường gặp là nhận một cái, đó không phải vấn đề. Nếu số huy hiệu lên tới hàng chục thì gom chúng lại và ghi một lần sẽ đúng hơn.

---

## 38.7 Bảng vàng cá nhân

```ts
// src/server/services/gamification.ts
/** Bảng vàng cá nhân. */
export async function getLeaderboard(limit = 20) {
  const users = await db.user.findMany({
    where: { points: { gt: 0 }, isActive: true },
    select: {
      id: true,
      name: true,
      image: true,
      points: true,
      class: { select: { name: true } },
      badges: { select: { badge: { select: { code: true, name: true, icon: true, tier: true } } } },
      _count: { select: { reportedItems: { where: { kind: 'FOUND' } } } },
    },
    orderBy: [{ points: 'desc' }, { createdAt: 'asc' }],
    take: limit,
  })

  return users.map((user, index) => ({
    rank: index + 1,
    id: user.id,
    name: user.name ?? 'Ẩn danh',
    image: user.image,
    points: user.points,
    className: user.class?.name ?? null,
    foundCount: user._count.reportedItems,
    badges: user.badges.map((b) => b.badge),
  }))
}
```

**`where: { points: { gt: 0 } }`** loại người chưa có điểm nào. Một bảng vàng dài hai trăm dòng mà một trăm chín mươi dòng cuối đều là số không thì không nói lên gì, và nó biến việc "chưa có điểm" thành một thứ bị trưng ra công khai.

**`isActive: true`** loại tài khoản đã bị vô hiệu hoá.

**`orderBy` có hai tiêu chí.** Đây là chi tiết dễ bỏ qua nhất và đáng học nhất trong hàm. Sắp xếp chỉ theo `points` thì hai người cùng điểm sẽ có thứ tự do database quyết định, và thứ tự đó không cố định giữa hai lần chạy. Người dùng mở trang thấy mình hạng 4, tải lại thấy hạng 5, tải lại nữa thấy hạng 4. Không có gì hỏng, nhưng người ta sẽ báo lỗi — và họ đúng.

Thêm `{ createdAt: 'asc' }` làm tiêu chí phụ cho ra một thứ tự xác định: cùng điểm thì ai vào hệ thống trước đứng trên. Quy tắc phá hoà nào cũng được, miễn là có một quy tắc. Đây là luật chung cho mọi bảng xếp hạng: **nếu tiêu chí sắp xếp có thể hoà, phải có tiêu chí phá hoà.**

**`_count` với điều kiện lồng bên trong** đếm số tin `FOUND` của người đó ngay trong cùng một truy vấn. Không có nó, bạn phải chạy thêm một truy vấn đếm cho mỗi người trong bảng — hai mươi truy vấn cho một trang. Đây là bài toán **N+1 query** kinh điển, và Prisma giải nó bằng `_count`.

**Phần `map` cuối** biến dữ liệu database thành dữ liệu giao diện. Ba việc xảy ra ở đây: gán `rank` theo vị trí trong mảng, thay `null` bằng chữ đọc được — `'Ẩn danh'` cho tên, `null` giữ nguyên cho lớp để giao diện tự quyết — và làm phẳng cấu trúc `badges` lồng hai tầng thành một mảng thẳng.

Chuyện gán `rank` ở đây, không ở giao diện, là quyết định đúng: chỉ có tầng này biết thứ tự thật vì chỉ nó biết quy tắc sắp xếp.

> **CHẾ ĐỘ HỎNG.** Một bạn báo "hạng của em cứ nhảy qua nhảy lại". Bạn tải trang mười lần và thấy bạn ấy lúc hạng 6, lúc hạng 7. Không có gì trong log. Nguyên nhân: hai người cùng 45 điểm, và `orderBy` không có tiêu chí phá hoà nên PostgreSQL trả về theo thứ tự nó thấy tiện — thứ tự đó phụ thuộc vào kế hoạch truy vấn và có thể đổi giữa hai lần chạy. Cách sửa là thêm một cột phụ vào `orderBy`. Cách **không** sửa được là sắp xếp lại ở giao diện, vì mảng nhận về đã sai thứ tự từ trước. Cùng loại lỗi này xuất hiện ở mọi chỗ có phân trang: nếu thứ tự không xác định, một record có thể xuất hiện ở cả trang 1 lẫn trang 2, hoặc biến mất khỏi cả hai.

---

## 38.8 Bảng vàng theo lớp, và vì sao nó tính bằng JavaScript

```ts
// src/server/services/gamification.ts
/**
 * Bảng vàng theo lớp: tổng điểm của mọi thành viên trong lớp.
 * Đây là con số nhà trường dùng để tính vào thi đua tuần.
 */
export async function getClassLeaderboard(limit = 15) {
  const rows = await db.schoolClass.findMany({
    select: {
      id: true,
      name: true,
      grade: true,
      members: { select: { points: true } },
      _count: { select: { members: true } },
    },
  })

  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      grade: row.grade,
      memberCount: row._count.members,
      totalPoints: row.members.reduce((sum, m) => sum + m.points, 0),
    }))
    .filter((row) => row.totalPoints > 0)
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, limit)
    .map((row, index) => ({ ...row, rank: index + 1 }))
}
```

Hàm này khác hàm trước ở một điểm cơ bản: nó lấy **toàn bộ** lớp về rồi tính bằng JavaScript, thay vì để database làm.

Vì sao? Vì thứ cần sắp xếp là một tổng, và tổng đó chưa tồn tại trong database. Prisma không cho phép `orderBy` theo một giá trị tổng hợp của quan hệ trong cùng một truy vấn `findMany`. Có hai đường đi tiếp: viết SQL thô bằng `$queryRaw` như Chương 39 sẽ làm cho biểu đồ thời gian, hoặc lấy về rồi tính.

Ở đây cách thứ hai đúng, và lý do là con số cụ thể: một trường có chừng ba mươi tới sáu mươi lớp. Lấy về sáu mươi hàng, mỗi hàng kèm một mảng điểm của các thành viên, là vài nghìn số — không đáng kể. Đổi lại, code đọc được bằng mắt thường và không cần ai biết SQL để sửa.

Cần nói rõ chỗ cách này sẽ sai: nếu đây là một hệ thống cho cả một sở giáo dục với hàng nghìn lớp và hàng trăm nghìn học sinh, lấy hết về RAM là hỏng. Lúc đó phải viết `$queryRaw` với `GROUP BY`, hoặc giữ sẵn một cột `totalPoints` trên bảng `classes` và cập nhật mỗi lần cộng điểm.

Chuỗi năm phép biến đổi ở cuối đọc từ trên xuống như một câu: tính tổng cho từng lớp, bỏ lớp chưa có điểm, sắp giảm dần, lấy mười lăm lớp đầu, gắn thứ hạng. Mỗi phép làm đúng một việc và trả về một mảng mới.

Thứ tự có ý nghĩa và không đổi được: `slice` phải sau `sort`, nếu không bạn lấy mười lăm lớp bất kỳ rồi mới sắp xếp. Và `map` gắn `rank` phải sau `slice`, vì thứ hạng chỉ đúng khi mảng đã ở dạng cuối cùng.

`memberCount` được tính nhưng trang hiện tại không hiện. Nó có ở đó cho một câu hỏi công bằng mà sớm muộn sẽ có người hỏi: một lớp bốn mươi lăm học sinh dĩ nhiên dễ có tổng điểm cao hơn lớp ba mươi. Có `memberCount` thì tính điểm trung bình đầu người được ngay, và đó là một hướng mở rộng — nhưng nói rõ, hiện tại bảng đang xếp theo tổng, không theo trung bình.

> **ĐÁNH ĐỔI.** Xếp theo tổng thưởng cho lớp đông. Xếp theo trung bình thì lớp ba mươi người trong đó một bạn rất tích cực sẽ vượt lớp bốn mươi lăm người cùng cố gắng đều — và như vậy phần thưởng lại rơi vào lớp nhỏ. Không có cách chia nào công bằng tuyệt đối. Cách hiện tại được chọn vì nó dễ giải thích trong ba giây ở giờ chào cờ: *cả lớp cộng lại được bao nhiêu*. Một quy tắc dễ hiểu và hơi lệch thường tốt hơn một quy tắc chính xác mà không ai giải thích nổi.

---

## 38.9 Trang bảng vàng: ba quyết định giao diện

Trang `/bang-vang` lấy bốn thứ cùng lúc rồi chia làm hai cột. Ba chi tiết đáng nói.

**Ba hạng đầu được dựng thành bục.**

```tsx
// src/app/(app)/bang-vang/page.tsx
              {/* Ba hạng đầu được nhấn mạnh bằng bục, giống lễ trao giải thật. */}
              <Stagger className="grid gap-3 sm:grid-cols-3">
                {people.slice(0, 3).map((person, index) => (
```

Từ hạng 4 trở đi là danh sách dòng bình thường. Cách chia này bắt chước một thứ ai cũng đã thấy ngoài đời, và nó có lý do thực dụng: mắt người đọc bảng xếp hạng chỉ thật sự dừng ở vài dòng đầu và ở dòng có tên mình. Cho ba dòng đầu một hình dạng khác biệt là làm việc đó dễ hơn.

**Thanh so sánh cho bảng lớp.**

```tsx
// src/app/(app)/bang-vang/page.tsx
                      <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                        <div
                          className="from-brand-500 to-aqua-400 h-full rounded-full bg-gradient-to-r"
                          style={{ width: `${(item.totalPoints / max) * 100}%` }}
                        />
                      </div>
```

Với `max` lấy từ lớp đứng đầu. Kết quả là lớp nhất luôn đầy thanh, còn các lớp sau hiện tỷ lệ so với lớp nhất. Đây là một biểu đồ thanh rất nhỏ nhúng vào danh sách, và nó trả lời một câu hỏi mà con số trần không trả lời được: *lớp mình kém lớp nhất bao nhiêu, còn đuổi kịp được không*. Chương 39 sẽ nói kỹ hơn về việc so sánh độ dài dễ hơn so sánh con số.

**Bảng "Điểm được cộng khi nào" đọc thẳng từ config.**

```tsx
// src/app/(app)/bang-vang/page.tsx
                {[
                  ['Đăng tin nhặt được đồ', rules.points.reportFound],
                  ['Nộp đồ nhặt được cho văn phòng', rules.points.submitToOffice],
                  ['Xác nhận một gợi ý ghép nối', rules.points.confirmMatch],
                  ['Món đồ về đúng tay chủ', rules.points.itemReturned],
                ].map(([label, points]) => (
```

Con số hiện cho người dùng đến từ đúng cái object mà `awardPoints` dùng. Viết `+5` thẳng vào JSX cho nhanh thì hôm nào đó ai sửa `rules.points.reportFound` thành 7, trang này vẫn nói 5, và không có test nào bắt được vì cả hai đều đúng cú pháp. Bài học ngắn: **một con số xuất hiện ở hai nơi là một con số sẽ lệch.**

Chú ý cả thứ tự bốn dòng: không theo giá trị điểm mà theo trình tự thời gian của một món đồ, kết thúc bằng dòng nhiều điểm nhất — rồi ngay dưới là câu giải thích vì sao. Người đọc đi hết bảng và tự thấy đường dốc lên.

> **TỪ HỆ THỐNG THẬT.** Bảng "Điểm được cộng khi nào" nằm ở `src/app/(app)/bang-vang/page.tsx`, dòng 215–239, và nó là khối duy nhất trên trang giải thích luật chơi. Đặt nó ở cột phải, dưới danh sách huy hiệu, là một quyết định có thể tranh luận — có lý do để đưa lên đầu trang, vì người mở lần đầu cần nó nhất. Lý do giữ nó ở đó: người mở lần đầu vào trang bảng vàng thường vào vì tò mò xem ai đứng đầu, không vào để đọc luật. Đặt luật ở nơi mắt đi qua sau khi đã xem xong bảng xếp hạng là đặt nó ở đúng lúc người ta bắt đầu có câu hỏi.

Còn một dòng nữa quyết định trang này chạy thế nào:

```tsx
// src/app/(app)/bang-vang/page.tsx
export const revalidate = 120
```

Trang được dựng sẵn và dùng lại trong hai phút. Bảng xếp hạng không cần chính xác tới từng giây — nó là thứ người ta mở ra xem một hai lần một ngày. Hai phút cache biến một trang có sáu truy vấn nặng thành một trang gần như không tốn gì, và cái giá là một người vừa nhận điểm có thể phải chờ tối đa hai phút mới thấy mình nhích lên.

---

## 38.10 Chống gian lận

Hãy nghĩ như một bạn học sinh muốn lên đầu bảng mà không nhặt được món đồ nào. Bốn cách, và mỗi cách gặp một rào chắn khác nhau.

**Cách 1: đăng thật nhiều tin nhặt được giả.** Mỗi tin năm điểm, đăng bốn mươi tin là hai trăm điểm.

Chặn bởi ba thứ cùng lúc. Thang điểm làm cách này không bõ công: bốn mươi tin rác chỉ bằng tám món đồ trả thật, mà công gõ mô tả cho bốn mươi tin thì lâu hơn nhiều. Rate limit ở `rules.rateLimit.createItem` giới hạn mười tin mỗi giờ. Và tin rác hiện công khai trên feed dưới tên người đăng — một bạn có bốn mươi tin nhặt được mà không món nào về tay chủ là thứ nhìn phát hiện ra ngay, cả bằng mắt lẫn bằng trang thống kê của admin.

**Cách 2: nhờ bạn đóng vai người mất rồi cùng nhau chạy hết luồng.** Đây là cách nguy hiểm nhất vì nó vượt được mọi kiểm tra tự động.

Chặn bởi một thứ không nằm trong code: luồng bàn giao ở Chương 34 có một con người thật đứng giữa. Giám thị nhập mã sáu số và trao đồ tận tay. Muốn gian bằng cách này, hai bạn phải cùng đứng trước mặt thầy giám thị và diễn một vở kịch về một món đồ không tồn tại — và món đồ phải tồn tại thật, vì thầy phải cầm nó lên trao.

Đây là một mẫu đáng ghi nhớ: **khi không thể chặn gian lận bằng code, hãy để một bước bắt buộc đi qua thế giới thật.** Không phải hệ thống nào cũng có sẵn một bước như vậy, nhưng khi có thì nó là rào chắn chắc nhất bạn có.

**Cách 3: tự tạo nhiều tài khoản.** Chặn bởi việc đăng ký gắn với tài khoản trường và với lớp, cộng với việc cách 2 vẫn phải qua giám thị. Nhiều tài khoản không giúp gì nếu bước cuối vẫn cần một món đồ thật và một người lớn xác nhận.

**Cách 4: gọi thẳng API cộng điểm.** Không có API nào như vậy. `awardPoints` không được export ra bất kỳ Route Handler hay Server Action nào; nó chỉ được gọi từ bên trong ba luồng nghiệp vụ, sau khi sự kiện tương ứng đã ghi vào database. Không có endpoint để gọi, kể cả khi bạn có token của admin.

> **DỪNG LẠI VÀ THỬ.** Năm phút cho cách 4. Mở DevTools ở tab đang đăng nhập, sang thẻ Network, và thử tìm một request nào cộng điểm cho bạn. Làm hết luồng đăng một tin nhặt được và xem từng request đi ra. Bạn sẽ không tìm thấy request nào tên kiểu `award` hay `points` — chỉ có một lời gọi Server Action tạo tin, và điểm là hệ quả xảy ra ở server sau khi tin đã được ghi. Bây giờ thử ngược lại: mở `src/server/services/gamification.ts` và tìm chuỗi `'use server'`. Không có. Đó là lý do không ai gọi được `awardPoints` từ trình duyệt.

Tóm lại thành một nguyên tắc dùng được ở mọi hệ thống có điểm: **cộng điểm là hệ quả của một sự kiện đã được ghi nhận, không bao giờ là một hành động độc lập.** Nếu trong hệ thống của bạn tồn tại một đường đi thẳng tới việc cộng điểm mà không đi qua một sự kiện nghiệp vụ, đó là đường mà người ta sẽ tìm ra.

Còn một lớp cuối cùng, và nó là lớp duy nhất hoạt động sau khi mọi lớp trên đã thủng: `good_deeds` giữ nguyên vẹn lịch sử từng lần cộng điểm, kèm lý do và món đồ liên quan. Khi có nghi ngờ, người quản trị mở lịch sử của một người ra và nhìn thấy toàn bộ đường đi tới con số hiện tại. Đây là chỗ trang lịch sử việc tốt trở nên có ích:

```ts
// src/server/services/gamification.ts
/** Lịch sử việc tốt của một người, hiện ở trang cá nhân. */
export async function getGoodDeeds(userId: string, limit = 30) {
  return db.goodDeed.findMany({
    where: { userId },
    include: { item: { select: { id: true, publicId: true, title: true, kind: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}
```

Mỗi dòng có `item` đi kèm, nên từ một lần cộng điểm tra ngược ra được món đồ nào, và từ món đồ tra ra được ai đã nhận nó. Một hệ điểm không có sổ ghi là một hệ điểm không tranh luận được.

> **CHẾ ĐỘ HỎNG.** Một bạn báo "em trả lại đồ rồi mà không thấy cộng điểm". Kiểm theo thứ tự. Một: mở bảng `items`, xem `status` của món đồ đó có phải `RETURNED` chưa — nếu vẫn là `CLAIMED` thì bàn giao chưa hoàn tất và điểm chưa tới lượt. Hai: xem cột `reporterId` của món đồ có đúng là bạn ấy không; nếu tin do giám thị đăng hộ thì `reporterId` là giám thị và điểm đã vào tài khoản đó. Ba: mở bảng `good_deeds` lọc theo `userId` xem có dòng nào với lý do "Đồ đã về đúng tay chủ" không. Bốn: nếu có dòng đó mà cột `points` trên `users` không khớp thì bạn đang có một lệch dữ liệu thật — cộng lại tổng từ `good_deeds` và sửa, rồi đi tìm chỗ nào ghi vào `users.points` mà không qua `awardPoints`.

---

## 38.11 Tự kiểm tra

1. Hai điều kiện để một bảng vàng có tác dụng giáo dục là gì? Điều kiện nào là về tính thật, điều kiện nào là về sự chú ý?
2. Kể một hệ điểm bạn từng thấy vi phạm điều kiện thứ nhất. Chuyện gì xảy ra với nó sau đó?
3. Bốn mức điểm của LostLink là bao nhiêu, ứng với hành động nào?
4. Giả sử đảo `reportFound` thành 25 và `itemReturned` thành 5. Mô tả hệ thống sau hai tuần. Có bug nào không?
5. Vì sao `submitToOffice` gấp đôi `reportFound`?
6. Nêu cái giá của việc dồn phần thưởng vào bước cuối, và cách LostLink giảm nhẹ nó.
7. Có ba lời gọi `awardPoints` trong dự án. Mỗi lời gọi ở file nào và cộng cho ai?
8. Trong `claims.ts`, điểm cộng cho `claim.item.reporterId` chứ không cho người đang thao tác. Vì sao? Ai là người đang thao tác?
9. Vì sao lưu cả sổ `good_deeds` lẫn tổng `users.points` khi tổng suy ra được từ sổ?
10. Mô tả trạng thái lệch xảy ra nếu `awardPoints` không dùng `$transaction`. Người dùng thấy triệu chứng gì?
11. `{ increment: points }` khác gì với đọc giá trị ra rồi cộng ở JavaScript? Nêu tình huống mà khác biệt lộ ra.
12. Vì sao `checkBadges` nằm ngoài `$transaction`?
13. Ba metric của huy hiệu là gì? Metric nào khó cày nhất và vì sao?
14. Vì sao dữ liệu huy hiệu nằm trong database thay vì viết thẳng vào code? Cái giá là gì?
15. Hai truy vấn `count` trong `checkBadges` chỉ khác nhau một điều kiện. Điều kiện đó là gì và nó tạo ra khác biệt gì về ý nghĩa?
16. Viết lại vòng lặp trao huy hiệu bằng tám nhánh `if`. Kể hai cách cách đó hỏng.
17. Vì sao `db.userBadge.create(...)` có `.catch(() => {})`? Tình huống nào làm nó ném lỗi?
18. `orderBy` của `getLeaderboard` có hai tiêu chí. Bỏ tiêu chí thứ hai đi thì người dùng thấy gì?
19. `_count` với điều kiện lồng bên trong tránh được bài toán nào? Không có nó thì một trang bảng vàng chạy bao nhiêu truy vấn?
20. Vì sao `getClassLeaderboard` tính tổng bằng JavaScript thay vì bằng database? Khi nào cách đó sai?
21. Trong chuỗi `map`–`filter`–`sort`–`slice`–`map`, đổi chỗ `sort` và `slice` thì kết quả sai thế nào?
22. `memberCount` được tính nhưng không hiện. Nó phục vụ câu hỏi nào?
23. Nêu đánh đổi giữa xếp lớp theo tổng điểm và theo điểm trung bình đầu người.
24. Bảng "Điểm được cộng khi nào" đọc từ `rules.points`. Viết `+5` thẳng vào JSX thì hỏng thế nào, và vì sao không test nào bắt được?
25. `revalidate = 120` cho gì và mất gì?
26. Kể bốn cách gian lận và chỉ ra rào chắn cho từng cách.
27. Phát biểu nguyên tắc chung về chỗ đặt lời gọi cộng điểm trong một hệ thống.

---

## 38.12 Prompt cho chương này

### Prompt 1 — Service điểm việc tốt và huy hiệu

```text
# ROLE
Bạn là backend engineer viết tầng service cho Next.js 16 App Router, dùng Prisma 7,
TypeScript strict, và bạn hiểu rằng một hệ điểm sai thiết kế sẽ định hình hành vi người
dùng theo hướng sai.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường THPT.
Stack: Next.js 16.3, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const db
  - src/config/site.ts export rules.points = { reportFound: 5, submitToOffice: 10,
    itemReturned: 25, confirmMatch: 3 }
  - src/server/notifications/notify.ts export async function notify({ userId, type,
    title, body, url })
  - model GoodDeed: id, userId, itemId (nullable), points, reason, createdAt
  - model User: id, points (Int), isActive, class
  - model Badge: id, code, name, description, icon, tier, threshold (Int), metric (String)
  - model UserBadge: id, userId, badgeId, earnedAt, có @@unique([userId, badgeId])
  - model Item: id, reporterId, kind (LOST|FOUND), status (... RETURNED ...)
Thực tế cần biết:
  - Người dùng sẽ tối đa hoá đúng con số mà hệ thống thưởng. Thang điểm cố ý đặt phần
    thưởng lớn nhất ở bước cuối, khi món đồ đã về tay chủ.
  - Bảng vàng phải sắp xếp theo điểm, nên tổng điểm được giữ sẵn trên bảng users chứ
    không tính lại từ lịch sử mỗi lần đọc.
  - Hai lời gọi cộng điểm có thể chạy gần nhau và cùng thấy một huy hiệu đã đủ chỉ tiêu.
  - Số huy hiệu sẽ tăng theo thời gian và do người quản trị thêm, không do lập trình viên.

# GOAL
Tạo file src/server/services/gamification.ts với các hàm awardPoints, checkBadges,
getLeaderboard, getClassLeaderboard, getGoodDeeds. Kết quả cuối cùng là một service mà
sổ điểm và tổng điểm không bao giờ lệch nhau.

# CONSTRAINTS
- import 'server-only' ngay sau comment header
- Không dùng any
- Không được để tổng điểm trên users lệch với tổng cột points trong good_deeds
- Không viết một nhánh if riêng cho từng huy hiệu
- Không export bất kỳ hàm nào cho phép cộng điểm tuỳ ý từ bên ngoài luồng nghiệp vụ

# RULES
1. Comment đầu file phải phát biểu nguyên tắc thiết kế điểm: chỉ cộng cho hành vi ĐÃ
   ĐƯỢC XÁC NHẬN, và nêu hậu quả cụ thể nếu đăng tin được nhiều điểm hơn trả lại đồ.
2. awardPoints(userId, reason, itemId?) dùng db.$transaction dạng mảng để ghi một record
   GoodDeed và increment users.points trong cùng một transaction, rồi trả về tổng mới.
3. Cộng điểm dùng { increment: points }, tuyệt đối không đọc giá trị cũ ra rồi cộng ở
   JavaScript.
4. checkBadges gom ba metric returned_count, found_count, points vào một Record<string,
   number> rồi duyệt mọi badge, tra metrics[badge.metric] và so với badge.threshold.
   Thêm một loại huy hiệu mới không được đòi sửa hàm này.
5. Lời gọi tạo UserBadge phải có .catch rỗng, vì @@unique có thể ném lỗi khi hai lời gọi
   chạy gần nhau — và kết quả mong muốn đã đạt được.
6. getLeaderboard sắp xếp theo points giảm dần VÀ createdAt tăng dần làm tiêu chí phá hoà,
   dùng _count có điều kiện để đếm tin FOUND trong cùng một truy vấn, và gán rank ở tầng này.
7. getClassLeaderboard lấy mọi lớp kèm điểm thành viên, tính tổng bằng reduce, lọc bỏ lớp
   có tổng bằng 0, sắp giảm dần, cắt theo limit, rồi mới gán rank.
8. checkBadges được gọi ở cuối awardPoints nhưng NGOÀI transaction.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không ví dụ
cách dùng, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Ghi GoodDeed và increment users.points nằm trong CÙNG một $transaction
- [ ] Không có chỗ nào đọc points ra rồi cộng ở JavaScript
- [ ] Không có nhánh if nào viết riêng cho một huy hiệu cụ thể
- [ ] orderBy của getLeaderboard có tiêu chí phá hoà
- [ ] rank được gán sau slice, không trước
- [ ] Comment đầu file nói rõ vì sao bước cuối được nhiều điểm nhất
```

**Vì sao prompt này viết như vậy.** Câu "người dùng sẽ tối đa hoá đúng con số mà hệ thống thưởng" trong CONTEXT là một sự thật về hành vi, không phải một yêu cầu kỹ thuật, và nó là thứ khiến mô hình giữ nguyên tỷ lệ điểm thay vì "làm tròn cho đẹp" — mô hình rất hay tự ý sửa 25 thành 20 hoặc gộp `submitToOffice` với `reportFound` cho gọn. RULES số 3 cấm đọc-rồi-cộng một cách tuyệt đối vì đó là cách viết tự nhiên nhất với người mới và nó sinh ra lost update, một lỗi chỉ xuất hiện khi có tải và không bao giờ xuất hiện lúc bạn thử tay. RULES số 4 kết thúc bằng câu "thêm một loại huy hiệu mới không được đòi sửa hàm này" — một tiêu chí kiểm được, thay cho lời khuyên mơ hồ "viết code dễ mở rộng"; mô hình hiểu tiêu chí kiểm được và bỏ qua lời khuyên mơ hồ. RULES số 5 giải thích *vì sao* `.catch` rỗng là đúng ngay trong câu chữ, để mô hình không "sửa" nó thành một khối try/catch có log — một khối như vậy sẽ ghi ra log mỗi lần có người nhận huy hiệu ở hai luồng gần nhau, và log đó không nói lên gì. Gạch "rank được gán sau slice" trong EVALUATION bắt đúng một lỗi thứ tự mà mắt người rất khó thấy khi đọc lướt.

### Prompt 2 — Trang bảng vàng

```text
# ROLE
Bạn là frontend engineer viết Server Component cho Next.js 16 App Router với Tailwind
CSS 4, và bạn thiết kế bảng xếp hạng cho học sinh cấp ba chứ không cho bảng điều khiển
doanh nghiệp.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3,
lucide-react, motion 13.
Giao diện mặc định là dark mode, dùng biến CSS --fg, --fg-muted, --fg-subtle, --border,
--card-hover, --bg-sunken.
Đã có sẵn:
  - src/server/services/gamification.ts export getLeaderboard(limit) trả về mảng
    { rank, id, name, image, points, className, foundCount, badges[] } và
    getClassLeaderboard(limit) trả về { rank, id, name, grade, memberCount, totalPoints }
  - src/config/site.ts export rules.points
  - src/components/ui/primitives export Avatar, Badge, Card, Container, SectionHeading
  - src/components/motion/reveal export Reveal, Stagger, StaggerItem
  - src/components/motion/counter export Counter
Thực tế cần biết:
  - Thi đua ở trường phổ thông diễn ra THEO LỚP. Con số tổng điểm của lớp được đọc trong
    giờ chào cờ và nộp vào bảng thi đua tuần.
  - Mắt người đọc bảng xếp hạng chỉ dừng ở vài dòng đầu và ở dòng có tên mình.
  - Người dùng sẽ hỏi "sao bạn kia nhiều điểm hơn em" nếu trang không nói rõ điểm cộng
    khi nào.

# GOAL
Tạo file src/app/(app)/bang-vang/page.tsx: trang bảng vàng có xếp hạng cá nhân, xếp hạng
lớp, danh sách huy hiệu, và bảng giải thích thang điểm.
Kết quả cuối cùng là một trang mà một học sinh mở lần đầu hiểu ngay cách kiếm điểm.

# CONSTRAINTS
- Server Component, không "use client", không hook nào
- Lấy dữ liệu bằng một Promise.all duy nhất
- Con số điểm hiển thị phải đọc từ rules.points, không viết thẳng vào JSX
- Trang phải có đúng một thẻ h1
- Mọi chuỗi hiển thị bằng tiếng Việt

# RULES
1. Comment đầu file nêu hai điều kiện để bảng vàng có tác dụng: điểm phải khó kiếm và
   khó gian, và bảng phải nhìn thấy được với xếp hạng lớp ngang tầm xếp hạng cá nhân.
2. Ba hạng đầu render thành ba thẻ dạng bục có huy chương màu vàng, bạc, đồng; từ hạng 4
   trở đi render thành danh sách dòng gọn.
3. Mỗi dòng trong bảng lớp có một thanh ngang với chiều rộng tính theo tỷ lệ so với lớp
   đứng đầu.
4. Có một khối "Điểm được cộng khi nào" liệt kê bốn hành động theo TRÌNH TỰ THỜI GIAN của
   một món đồ, kết thúc bằng hành động nhiều điểm nhất, rồi tới một câu giải thích vì sao
   phần thưởng lớn nhất đặt ở bước cuối.
5. Khi chưa có ai trên bảng, hiện một câu mời gọi thay vì một bảng trống.
6. Số điểm dùng font mono và class tabular-nums để các chữ số thẳng cột.
7. export const revalidate = 120.
8. Mô tả trong metadata phải nói rõ điểm chỉ cộng khi món đồ về đúng tay chủ.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có "use client" và không có hook nào
- [ ] Mọi con số điểm đọc từ rules.points
- [ ] Có đúng một h1 trên trang
- [ ] Ba hạng đầu có hình dạng khác phần còn lại
- [ ] Bảng lớp có thanh so sánh tỷ lệ, không chỉ có con số
- [ ] Có nhánh xử lý danh sách rỗng
- [ ] tabular-nums có mặt ở mọi chỗ hiện điểm
```

**Vì sao prompt này viết như vậy.** Sự thật "thi đua ở trường phổ thông diễn ra theo lớp" là lý do duy nhất khiến bảng lớp không bị mô hình xếp xuống cuối trang như một phần phụ — không có câu đó, mọi mô hình đều dựng một bảng xếp hạng cá nhân to đùng và nhét bảng lớp vào chân trang, vì đó là hình dạng của mọi leaderboard nó từng thấy. Sự thật thứ hai về mắt người đọc dẫn thẳng tới RULES số 2, và nói lý do trước rồi mới ra luật khiến mô hình giữ đúng tinh thần thay vì làm ba thẻ đầu to hơn một chút cho có. CONSTRAINTS "con số phải đọc từ rules.points" chặn một hành vi rất khó phát hiện: mô hình viết `+5` thẳng vào JSX thì kết quả trông đúng hệt, chạy đúng, và chỉ sai vào ngày ai đó đổi cấu hình. Gạch "có đúng một h1" trong EVALUATION là hệ quả trực tiếp của lỗi thật số 4 trong dự án — bảy trang thiếu `<h1>` mà chỉ bộ test e2e tìm phần tử theo vai trò mới phát hiện ra, và Chương 41 sẽ kể lại chuyện đó.

### Prompt 3 — Bộ test cho thang điểm

```text
# ROLE
Bạn là engineer viết unit test bằng Vitest 4 cho tầng service của một ứng dụng Next.js 16,
và bạn viết test để bảo vệ QUYẾT ĐỊNH THIẾT KẾ chứ không chỉ để phủ dòng code.

# CONTEXT
Dự án LostLink School. TypeScript 5.9 strict, Vitest 4, Prisma 7.10.
Đã có sẵn:
  - src/config/site.ts export rules.points = { reportFound: 5, submitToOffice: 10,
    itemReturned: 25, confirmMatch: 3 }
  - src/server/services/gamification.ts export awardPoints, checkBadges, getLeaderboard,
    getClassLeaderboard
  - tests/ đã có sẵn cấu hình mock cho db bằng vi.mock('@/server/db')
Thực tế cần biết:
  - Thang điểm là một quyết định thiết kế: phần thưởng lớn nhất phải nằm ở bước cuối. Nếu
    ai đó sửa cấu hình cho reportFound cao hơn itemReturned, hệ thống vẫn chạy đúng về mặt
    kỹ thuật nhưng sai về mục tiêu giáo dục, và không có test thông thường nào bắt được.
  - getLeaderboard phải cho ra thứ tự XÁC ĐỊNH khi hai người cùng điểm.
  - getClassLeaderboard gán rank sau khi đã cắt danh sách, và đổi thứ tự hai bước đó cho
    ra kết quả sai một cách im lặng.

# GOAL
Tạo file tests/services/gamification.test.ts kiểm ba nhóm: bất biến của thang điểm, thứ
tự của bảng vàng cá nhân, và thứ tự cùng cách gán rank của bảng vàng lớp.
Kết quả cuối cùng là bộ test thất bại ngay khi ai đó phá một trong ba quyết định trên.

# CONSTRAINTS
- Vitest 4 với cú pháp describe/it/expect
- Không gọi database thật; mock db bằng vi.mock
- Mỗi test kiểm đúng một điều
- Tên test viết bằng tiếng Việt, mô tả HÀNH VI chứ không mô tả tên hàm

# RULES
1. Nhóm 1 kiểm bất biến của thang điểm, không mock gì: itemReturned phải lớn hơn mọi mức
   còn lại, submitToOffice phải lớn hơn reportFound, và mọi mức phải là số nguyên dương.
2. Nhóm 2 mock db.user.findMany trả về hai người cùng điểm với createdAt khác nhau, rồi
   kiểm người vào trước đứng trên. Thêm một test kiểm rank được gán liên tục từ 1.
3. Nhóm 3 mock db.schoolClass.findMany với ba lớp, trong đó lớp có tổng bằng 0 phải bị
   loại, và kiểm rank của kết quả cắt theo limit bắt đầu từ 1 chứ không giữ thứ hạng cũ.
4. Mỗi test có một dòng comment nói rõ nó bảo vệ quyết định thiết kế nào.
5. Không viết test chỉ để tăng độ phủ, chẳng hạn test rằng một hàm trả về mảng.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file test. Không kèm lời dẫn, không
hướng dẫn chạy test.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Nhóm 1 thất bại nếu ai đó đặt reportFound = 30
- [ ] Nhóm 2 thất bại nếu bỏ tiêu chí phá hoà createdAt
- [ ] Nhóm 3 thất bại nếu đổi chỗ slice và bước gán rank
- [ ] Mỗi test kiểm đúng một điều và có comment nói nó bảo vệ gì
- [ ] Không có test nào chỉ kiểm kiểu dữ liệu trả về
```

**Vì sao prompt này viết như vậy.** Câu quan trọng nhất nằm ở ROLE: "viết test để bảo vệ quyết định thiết kế chứ không chỉ để phủ dòng code". Không có câu đó, mô hình sinh ra hai mươi test kiểu "awardPoints gọi db.goodDeed.create một lần" — đúng, chạy được, và không bảo vệ điều gì, vì chúng chỉ chép lại phần thân hàm dưới dạng khác. Ba gạch đầu tiên của EVALUATION viết dưới dạng *test này phải thất bại khi ai đó làm X*, và đó là cách diễn đạt mạnh nhất cho một yêu cầu về test: nó buộc mô hình nghĩ ngược từ cách hỏng về phía test, thay vì nghĩ xuôi từ code về phía test. RULES số 1 đáng chú ý vì nó tạo ra một loại test hiếm gặp — test cho một file cấu hình, không mock gì, không gọi hàm nào. Loại test đó trông kỳ cục cho tới lúc có người sửa cấu hình rồi cả team mất hai tuần mới nhận ra hệ thống đang thưởng nhầm hành vi. RULES số 5 cấm test tăng độ phủ vì đó là thứ mô hình sinh ra nhiều nhất khi không bị cấm, và một bộ test đầy loại đó làm người đọc mất niềm tin vào cả những test thật sự có ích.

---

## 38.13 Nếu bị kẹt

**Người dùng trả lại đồ mà điểm không tăng.** Xem hộp CHẾ ĐỘ HỎNG ở mục 38.10 và kiểm theo đúng bốn bước ở đó. Nghi phạm số một luôn là `status` chưa chuyển sang `RETURNED`.

**Tổng `users.points` lệch với tổng trong `good_deeds`.** Có chỗ nào đó ghi thẳng vào `users.points` mà không qua `awardPoints`. Chạy `grep -rn "points:" src/server/` và tìm mọi lời gọi `user.update` có đụng tới cột này. Sau khi bịt chỗ rò, sửa lại số bằng cách cộng lại từ `good_deeds`.

**Huy hiệu không được trao dù đã đủ chỉ tiêu.** Ba khả năng. Một: `metric` trong bảng `badges` gõ sai chính tả — phải đúng một trong ba chuỗi `returned_count`, `found_count`, `points`, và dòng `metrics[badge.metric] ?? 0` sẽ im lặng trả về 0 cho mọi chuỗi lạ. Hai: `checkBadges` chưa được gọi, vì nó chỉ chạy sau `awardPoints`. Ba: người đó đã có huy hiệu rồi và `ownedIds` đang bỏ qua.

**Huy hiệu được trao hai lần và có lỗi trong log.** Kiểm `@@unique([userId, badgeId])` có trong `schema.prisma` không, và migration đã chạy chưa. Không có constraint này thì `.catch` rỗng không cứu được gì — bản ghi trùng sẽ tạo thành công.

**Thứ hạng nhảy lung tung giữa hai lần tải trang.** Thiếu tiêu chí phá hoà trong `orderBy`. Xem lại mục 38.7.

**Trang bảng vàng không cập nhật sau khi cộng điểm.** `revalidate = 120` nghĩa là bản dựng sẵn được dùng tối đa hai phút. Chờ, hoặc trong lúc dev thì đổi tạm thành `export const dynamic = 'force-dynamic'` để thấy ngay.

**Bảng lớp trống dù có học sinh có điểm.** Học sinh chưa được gắn vào lớp nào, nên `class` là `null` và họ không thuộc lớp nào để cộng vào. Kiểm cột `classId` trên bảng `users`.

**Thanh so sánh trong bảng lớp tràn ra ngoài.** Biến `max` đang là 0 hoặc `undefined`, và phép chia cho ra `Infinity` hoặc `NaN`. Dòng `classes[0]?.totalPoints ?? 1` phòng chuyện đó; kiểm nó còn nguyên không.

**Bảng vàng chậm khi có nhiều học sinh.** Kiểm hai chỗ trước khi nghi ngờ chỗ khác. Một: bảng `users` có index trên cột `points` chưa. Hai: `getClassLeaderboard` đang lấy toàn bộ lớp về RAM — nếu số lớp lên tới hàng nghìn thì đã tới lúc viết `$queryRaw` với `GROUP BY` như mục 38.8 đã báo trước.

**Muốn đổi thang điểm.** Sửa `rules.points` trong `src/config/site.ts` là đủ — cả `awardPoints` lẫn bảng hiển thị đều đọc từ đó. Nhưng nhớ: điểm đã cộng trong quá khứ giữ nguyên giá trị cũ trong `good_deeds`, nên sau khi đổi thang, bảng xếp hạng sẽ trộn lẫn hai hệ. Nếu chuyện đó không chấp nhận được, phải tính lại toàn bộ từ sổ bằng một script chạy một lần.

**Đọc thêm ở đâu.** Với phần transaction, tài liệu Prisma mục "Transactions and batch queries" phân biệt rõ hai dạng `$transaction` và nói khi nào dùng dạng nào — đọc trước khi tự chọn. Với phần thiết kế động lực, tìm đọc về khái niệm *overjustification effect* để hiểu chỗ gamification có thể phản tác dụng; đó là kiến thức tâm lý học chứ không phải kỹ thuật, nhưng nó là thứ quyết định bạn nên thưởng cái gì. Tránh những bài viết bán "gamification framework" với mười tám loại huy hiệu — số lượng huy hiệu không phải thứ làm nên tác dụng, chỗ đặt điểm mới là.

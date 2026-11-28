# Chương 40 — Khu quản trị: công cụ cho người phải xử lý việc thật

> **Sau chương này bạn làm được gì**
> - Kiểm quyền ở layout thay vì ở từng page, và giải thích được vì sao cách đó bảo vệ cả những trang chưa được viết
> - Nói rõ vì sao `proxy.ts` một mình không đủ để bảo vệ khu admin
> - Thiết kế một bảng điều khiển quanh câu hỏi "sáng nay tôi làm gì trước" thay vì quanh những biểu đồ đẹp
> - Chọn đúng giữa bảng và lưới thẻ, và nói được tiêu chí chọn
> - Viết một component dùng cho cả thêm lẫn sửa, và kể ra cặp bug mà việc tách đôi chúng sinh ra
> - Dựng một nhật ký thao tác chỉ đọc, ghi được cả IP lẫn user-agent, và không bao giờ làm hỏng nghiệp vụ khi nó ghi lỗi
> - Dựng một trang vừa để duyệt vừa để đo chất lượng của chính bộ ghép nối
> - Gọi Server Action bằng `FormData` dựng thủ công, và biết vì sao không đặt `<form>` trong `DropdownMenu.Item`
>
> **Bạn cần có trước:** Chương 19 (RBAC và `session.ts`), Chương 20 (Server Actions), Chương 24 (matching engine), Chương 34 (luồng claim).   **Thời gian ước lượng:** 190 phút

Bảy giờ mười lăm sáng thứ Ba. Thầy giám thị mở máy tính trong phòng trực, còn mười lăm phút trước khi trống vào tiết.

Thầy cần biết một thứ: **hôm nay có việc gì đang chờ mình?**

Không phải "hệ thống đang có bao nhiêu tin". Không phải "tỷ lệ trả lại tháng này là bao nhiêu" — cái đó để cuối kỳ. Không phải một biểu đồ tròn nào cả. Chỉ một câu: có ai đang chờ mình duyệt không, có món đồ nào đang nằm lại quá lâu không, có gợi ý ghép nối nào chưa ai quyết định không.

Phần lớn khu quản trị mà bạn từng thấy trả lời sai câu hỏi này. Chúng mở ra với bốn biểu đồ to đùng về những con số tổng, và việc cần làm thì nằm sau ba lần bấm. Chúng được thiết kế cho người **đi xem**, trong khi người dùng thật là người **đi làm**.

Chương này nói về cách xây một khu quản trị cho người đi làm — và về những quyết định nhỏ khiến nó khác biệt.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy nghĩ tới hai cách bố trí phòng trực của bảo vệ. Cách một: trên tường treo một tấm bảng lớn ghi tổng số lượt ra vào trong năm, đẹp và trang trọng. Cách hai: ngay trước mặt là một khay đựng những tờ giấy cần xử lý hôm nay, xếp theo mức gấp. Cách một để khách tới thăm nhìn. Cách hai để người trực làm việc. Một khu quản trị tốt là khay giấy, không phải tấm bảng.

---

## 40.1 Kiểm quyền ở layout, không ở page

Đây là quyết định kiến trúc quan trọng nhất của cả khu admin, và nó nằm trong sáu dòng comment:

```tsx
// src/app/admin/layout.tsx
/**
 * src/app/admin/layout.tsx — khung của khu quản trị.
 *
 * Kiểm tra quyền ở **layout**, không ở từng trang. Một trang mới thêm vào
 * `/admin/` sau này sẽ tự động được bảo vệ, không phụ thuộc vào việc người
 * viết trang đó có nhớ kiểm tra hay không.
 *
 * Đây là lý do `middleware`/`proxy` một mình không đủ: middleware chặn được
 * đường dẫn, nhưng layout mới là nơi đọc được role thật từ database.
 */
```

Cách làm phổ biến là kiểm quyền ở đầu mỗi page. Mười trang, mười lần lặp lại cùng một đoạn code. Nó chạy đúng, và nó có một cách hỏng không thể tránh được: **nó phụ thuộc vào trí nhớ của con người.**

Hình dung ba tháng sau. Ai đó cần thêm một trang `/admin/bao-cao`. Họ copy một page có sẵn, xoá nội dung, viết nội dung mới — và trong lúc xoá thì xoá luôn mấy dòng kiểm quyền vì chúng trông giống code của trang cũ. Trang mới lên production, và bất cứ ai gõ đúng URL cũng vào được.

Không có lỗi nào. Không có test nào đỏ, trừ khi có người nghĩ tới việc viết một test riêng cho trang chưa tồn tại lúc bộ test được viết. Lỗ hổng nằm im cho tới khi có người tình cờ tìm ra.

Kiểm ở layout xoá bỏ toàn bộ lớp lỗi đó:

```tsx
// src/app/admin/layout.tsx
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) redirect('/dang-nhap?callbackUrl=/admin')
  if (!hasRole(user, 'SUPERVISOR')) {
    redirect('/?loi=khong-du-quyen')
  }
```

Trong App Router của Next.js, layout bọc mọi route con của nó. Mọi trang trong `src/app/admin/` — kể cả trang được thêm vào ngày mai, kể cả trang lồng sâu ba tầng — đều render bên trong layout này. Layout chạy trước, và `redirect()` dừng luôn việc render.

Đây là một mẫu đáng ghi nhớ vượt ra ngoài Next.js: **đặt luật ở chỗ mà quên nó là chuyện không thể, thay vì ở chỗ phải nhớ.** Cùng tinh thần với chuyện prop `table` bắt buộc ở Chương 39 — làm cho trạng thái sai không biểu diễn được.

Hai lần `redirect` phân biệt hai tình huống khác nhau, và phân biệt đó có ý nghĩa với người dùng.

Chưa đăng nhập thì về trang đăng nhập, kèm `callbackUrl=/admin` để sau khi đăng nhập xong họ quay lại đúng chỗ đang muốn tới. Đã đăng nhập nhưng không đủ quyền thì về trang chủ với một tham số giải thích. Gộp cả hai thành một là làm cho một thầy giáo lỡ bấm nhầm link phải đăng nhập lại dù đang đăng nhập rồi.

Còn câu cuối trong comment nói về một hiểu nhầm phổ biến, và đáng dừng lại:

**`proxy.ts` một mình không đủ.** Trong Next.js 16, file `proxy.ts` — trước đây tên là `middleware.ts` — chạy trước mọi request và chặn được theo đường dẫn. Nghe như đủ để bảo vệ `/admin`.

Nó không đủ, vì proxy chạy ở Edge Runtime và không nói chuyện được với database. Thứ nó có là cookie session, và cookie chỉ nói người này *đã đăng nhập*, không nói *họ có role gì lúc này*. Một tài khoản bị hạ quyền từ ADMIN xuống STUDENT sáng nay vẫn còn cookie hợp lệ cho tới khi session hết hạn. Proxy nhìn cookie thấy hợp lệ và cho qua.

Layout thì đọc được database. `getCurrentUser()` tra role thật, ngay lúc này. Đó là khác biệt giữa "có vé" và "vé còn giá trị".

Vậy `proxy.ts` để làm gì? Nó chặn sớm và rẻ, trước khi tốn một lần khởi động React. Hai lớp phục vụ hai mục đích: proxy lọc thô, layout kiểm thật.

> **ĐÁNH ĐỔI.** Kiểm ở layout có một cái giá: layout chạy cho **mọi** request vào khu admin, kể cả những request chuyển trang phía client. Mỗi lần là một truy vấn đọc user. Trong LostLink con số đó không đáng kể vì `getCurrentUser` đã được cache trong phạm vi một request. Nếu kiểm quyền của bạn phức tạp hơn — đọc nhiều bảng, tính quyền động — thì cân nhắc cache kết quả trong phạm vi request thay vì bỏ việc kiểm ở layout. Đừng đánh đổi ngược lại: chuyển việc kiểm xuống page để tiết kiệm một truy vấn là đổi an toàn lấy vài mili giây.

---

## 40.2 Bảng điều khiển trả lời "sáng nay tôi làm gì trước"

```tsx
// src/app/admin/page.tsx
/**
 * src/app/admin/page.tsx — bảng điều khiển của giám thị.
 *
 * Thiết kế theo một câu hỏi duy nhất: **sáng nay tôi phải làm gì trước?**
 * Vì vậy phần trên cùng không phải biểu đồ đẹp, mà là danh sách việc đang chờ
 * người xử lý, xếp theo mức khẩn.
 */
```

Thứ tự trên trang là toàn bộ thiết kế. Đọc từ trên xuống: bốn ô "việc đang chờ", rồi danh sách yêu cầu nhận đồ cần xử lý, rồi mới tới bốn ô số tổng, rồi hai công cụ.

Bốn ô đầu tiên không phải bốn con số. Chúng là bốn **hàng đợi công việc**:

```tsx
// src/app/admin/page.tsx
  const tiles = [
    {
      label: 'Yêu cầu chờ xử lý',
      value: pendingClaims.length,
      href: '/admin/claims',
      icon: ShieldQuestion,
      urgent: pendingClaims.length > 0,
    },
    { label: 'Gợi ý chưa ai quyết định', value: newMatches, href: '/admin/matches', icon: Link2 },
    {
      label: 'Đồ nhặt được chưa nộp văn phòng',
      value: unstoredFound,
      href: '/admin/items?storage=WITH_FINDER',
      icon: Package,
    },
    {
      label: 'Tin quá 30 ngày chưa xử lý',
      value: staleItems,
      href: '/admin/items?stale=1',
      icon: Clock,
    },
  ]
```

Ba chi tiết đáng học.

**Mỗi ô có `href`, và href đó dẫn tới đúng danh sách đã lọc sẵn.** Không phải `/admin/items` chung chung mà `/admin/items?storage=WITH_FINDER`. Người dùng thấy "12 món đồ nhặt được chưa nộp văn phòng", bấm vào, và đang đứng trước đúng mười hai món đó. Không phải lọc lại bằng tay.

Đây là khác biệt giữa một con số để đọc và một con số để **hành động**. Một số liệu không dẫn tới việc gì thì không nên có mặt trên bảng điều khiển của người đang làm việc.

**Nhãn viết bằng ngôn ngữ của người dùng.** "Đồ nhặt được chưa nộp văn phòng" chứ không phải "Items with storageState = WITH_FINDER". Thầy giám thị không biết `storageState` là gì và không cần biết.

**Chỉ một loại việc được đánh dấu khẩn.**

```tsx
// src/app/admin/page.tsx
      urgent: pendingClaims.length > 0,
```

Chỉ ô "Yêu cầu chờ xử lý" có cờ `urgent`, và nó bật khi có ít nhất một yêu cầu. Ô đó đổi màu viền sang hổ phách và thêm một icon cảnh báo.

Vì sao chỉ một? Vì một yêu cầu nhận đồ đang chờ nghĩa là **có một học sinh đang chờ thật**, và mỗi giờ trôi qua là một giờ bạn ấy chưa có đồ. Ba loại việc còn lại quan trọng nhưng không có ai đứng chờ ở đầu bên kia.

Nếu đánh dấu khẩn cả bốn thì không cái nào khẩn nữa. Đây là quy tắc chung cho mọi hệ thống cảnh báo: **cảnh báo chỉ có giá trị khi nó hiếm.** Một bảng điều khiển đỏ rực mỗi sáng là một bảng điều khiển mà người ta học cách không nhìn.

Danh sách yêu cầu bên dưới có một chi tiết nhỏ mà đúng:

```tsx
// src/app/admin/page.tsx
        orderBy: { createdAt: 'asc' },
        take: 8,
```

Sắp **tăng dần** theo thời gian tạo — cũ nhất lên đầu. Ngược với gần như mọi danh sách khác trong ứng dụng, nơi mới nhất lên đầu.

Đây là một hàng đợi công việc, không phải một bảng tin. Trong hàng đợi công việc, thứ chờ lâu nhất là thứ cần làm trước, vì đó là người đã chờ lâu nhất. Sắp giảm dần sẽ tạo ra một tình huống mà những yêu cầu cũ trôi xuống dưới và không bao giờ được xử lý — trong lý thuyết hàng đợi, hiện tượng đó gọi là **starvation**, tức bị bỏ đói.

Và trạng thái rỗng cũng được viết cẩn thận:

```tsx
// src/app/admin/page.tsx
          <Card className="mt-4 p-8 text-center text-sm text-[var(--fg-muted)]">
            Không còn yêu cầu nào đang chờ. Mọi thứ đã được xử lý.
          </Card>
```

"Không còn yêu cầu nào đang chờ" là một tin tốt, và câu chữ nói ra điều đó. So với một khoảng trống hoặc một dòng "Không có dữ liệu" — cùng một trạng thái, hai cảm giác khác nhau ở người đọc lúc bảy giờ sáng.

> **DỪNG LẠI VÀ THỬ.** Mở bất kỳ khu quản trị nào bạn có quyền vào — một trang quản lý website, một công cụ nội bộ ở chỗ thực tập, thậm chí trang quản trị của một dịch vụ bạn đang dùng. Đếm xem trong màn hình đầu tiên có bao nhiêu con số **dẫn tới một việc cụ thể** và bao nhiêu con số chỉ để đọc. Rồi thử bấm vào một con số — nó có đưa bạn tới đúng danh sách đó không, hay tới một trang chung phải lọc lại? Năm phút này sẽ làm bạn nhìn mọi bảng điều khiển khác đi.

---

## 40.3 Bảng cho dữ liệu tra cứu, lưới thẻ cho duyệt

Trang `/tin` công khai hiển thị các tin dưới dạng lưới thẻ có ảnh. Trang `/admin/items` hiển thị cùng dữ liệu đó dưới dạng bảng. Comment giải thích vì sao:

```tsx
// src/app/admin/items/page.tsx
/**
 * src/app/admin/items/page.tsx — bảng quản lý tin.
 *
 * Khác trang `/tin` ở chỗ: đây là **bảng**, không phải lưới thẻ. Giám thị cần
 * quét nhanh 50 dòng để tìm một mã tin, chứ không cần xem ảnh đẹp.
 *
 * Bảng dùng cho dữ liệu tra cứu — đúng chỗ để dùng bảng.
 */
```

Hai giao diện, hai công việc khác nhau.

Học sinh mở `/tin` để **duyệt**: lướt qua, hy vọng nhận ra đồ của mình. Với việc đó, ảnh là thông tin quan trọng nhất — người ta nhận ra chiếc bình nước của mình bằng mắt trước khi đọc chữ. Lưới thẻ cho ảnh nhiều chỗ và cho mắt lướt tự do theo hai chiều.

Giám thị mở `/admin/items` để **tìm**: có một mã tin trong tay, hoặc cần biết những tin nào đang ở trạng thái nào. Với việc đó, ảnh là nhiễu. Thứ cần là nhiều dòng trên một màn hình, các cột thẳng hàng để mắt quét dọc, và một thứ tự xác định.

Tiêu chí chọn giữa hai dạng, phát biểu cho gọn: **lưới thẻ khi người dùng chưa biết mình tìm gì, bảng khi họ đã biết.**

Bảng có một sức mạnh mà lưới thẻ không có: các cột thẳng hàng cho phép so sánh theo chiều dọc. Mắt chạy dọc cột "Trạng thái" và thấy ngay ba dòng nào đang `CLAIMED`. Trong lưới thẻ, thông tin đó nằm rải rác ở những vị trí khác nhau trong từng thẻ.

Đây cũng là chỗ luật "bảng dùng cho dữ liệu tra cứu, không dùng để né việc viết văn" trong sách được áp dụng ngược trở lại vào giao diện: bảng là công cụ đúng khi có nhiều bản ghi cùng cấu trúc cần so sánh, và là công cụ sai khi chỉ có vài mục cần đọc như một đoạn.

Một chi tiết trong file cùng đáng đọc, dù không liên quan tới bảng:

```tsx
// src/app/admin/items/page.tsx
/**
 * Tách `Date.now()` ra khỏi thân component.
 *
 * Đọc đồng hồ ngay trong thân một component là một phép tính không thuần: cùng
 * một đầu vào cho hai kết quả khác nhau. Với Server Component nó chưa gây hại
 * thấy được, nhưng nó chặn mọi tối ưu dựa trên giả định "render lại cho cùng
 * kết quả", và đó là lý do React Compiler cảnh báo.
 */
function thirtyDaysAgo() {
  return new Date(Date.now() - 30 * 24 * 3_600_000)
}
```

**Hàm thuần (pure function)** là hàm mà cùng đầu vào luôn cho cùng đầu ra và không đụng vào gì bên ngoài. `Date.now()` phá cả hai tính chất. React Compiler dựa vào giả định thuần để quyết định có được bỏ qua một lần render hay không, nên một lời gọi đọc đồng hồ nằm giữa thân component là thứ nó phải từ chối tối ưu.

Tách ra thành một hàm có tên không làm nó thuần hơn, nhưng nó đặt sự không thuần vào một chỗ có tên và có comment. Đó là cách xử lý đúng với thứ không thể tránh: cô lập nó, đặt tên cho nó, và nói rõ vì sao nó ở đó.

---

## 40.4 Một component cho cả thêm và sửa

```tsx
// src/components/admin/location-editor.tsx
/**
 * src/components/admin/location-editor.tsx — hộp thoại thêm/sửa vị trí.
 *
 * Cùng một component dùng cho cả hai việc: không truyền `location` thì nó là
 * nút "Thêm vị trí", truyền vào thì nó là nút "Sửa". Server Action nhận biết
 * qua việc có `id` hay không.
 *
 * Đây là pattern nên dùng lại: hai form thêm và sửa của cùng một thực thể
 * hầu như luôn giống nhau, và tách đôi chúng là nguồn của những cặp bug kiểu
 * "sửa được nhưng thêm thì lỗi".
 */
```

Cụm từ đáng nhớ nhất trong cả chương nằm ở dòng cuối: **cặp bug "sửa được nhưng thêm thì lỗi"**.

Hình dung dự án có `AddLocationDialog.tsx` và `EditLocationDialog.tsx`. Hai file, mỗi file khoảng hai trăm dòng, và chín mươi lăm phần trăm nội dung giống hệt nhau.

Bây giờ nhà trường muốn thêm một trường "Ghi chú cho giám thị". Bạn mở `EditLocationDialog.tsx`, thêm ô nhập, thêm vào schema, thử — chạy đúng. Xong.

Ba tuần sau, có người báo: thêm vị trí mới thì ghi chú không lưu. Vì `AddLocationDialog.tsx` chưa được sửa.

Loại bug này có ba đặc điểm khiến nó đặc biệt khó chịu. Nó **luôn xuất hiện thành cặp** — mỗi lần sửa một file là một cơ hội quên file kia. Nó **không lộ ra khi test bằng tay**, vì bạn vừa thử đúng luồng mình vừa sửa. Và nó **tích luỹ**: sau một năm, hai file trôi xa nhau tới mức không ai dám gộp lại nữa.

Trong LostLink, đó không phải chuyện giả định — mục 9 của brief ghi lại hai lỗi thật cùng loại: `Avatar` chép lại hàm `initials` rồi hai bản lệch nhau, và `seed.ts` chép một bản rút gọn của `text-vi.ts` rồi hai bản trôi xa nhau.

Cách LostLink làm gọn tới mức gần như không thấy có gì:

```tsx
// src/components/admin/location-editor.tsx
export function LocationEditor({ location }: { location?: LocationInput }) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(saveLocationAction, idleState)
  const router = useRouter()
  const isEdit = Boolean(location)
```

Một prop tuỳ chọn. Có nó là sửa, không có là thêm. Ba chỗ trong component đọc `isEdit`, và toàn bộ phần còn lại giống hệt nhau.

Chỗ thứ nhất là nút mở hộp thoại. Ở chế độ sửa, nút là một icon bút chì nhỏ nằm cuối dòng trong bảng, kèm `aria-label` nói rõ đang sửa vị trí nào:

```tsx
// src/components/admin/location-editor.tsx
            aria-label={`Sửa vị trí ${location!.code}`}
```

Chi tiết này quan trọng hơn nó có vẻ. Một bảng ba mươi dòng có ba mươi nút bút chì giống hệt nhau; người dùng trình đọc màn hình nghe "nút, nút, nút" ba mươi lần. Nhét mã vị trí vào nhãn biến chúng thành ba mươi nút phân biệt được.

Ở chế độ thêm, nút là một nút lớn có nền gradient và chữ "Thêm vị trí". Cùng một component, hai hình dạng hoàn toàn khác nhau, vì hai vị trí đó trong giao diện có vai trò khác nhau.

Chỗ thứ hai là tiêu đề hộp thoại và chữ trên nút gửi: `Sửa A203` hay `Thêm vị trí mới`, `Lưu thay đổi` hay `Thêm vị trí`.

Chỗ thứ ba là một dòng, và nó là mấu chốt của cả cơ chế:

```tsx
// src/components/admin/location-editor.tsx
                  {location && <input type="hidden" name="id" value={location.id} />}
```

Một `<input>` ẩn mang `id`, chỉ xuất hiện ở chế độ sửa. Và mọi trường khác dùng cùng một mẫu:

```tsx
// src/components/admin/location-editor.tsx
                          name="code"
                          defaultValue={location?.code}
```

`location?.code` — toán tử optional chaining trả về `undefined` khi `location` không có, và một `defaultValue` là `undefined` nghĩa là ô trống. Không cần nhánh `if` nào.

Phía Server Action, việc phân biệt cũng chỉ là một dòng:

```ts
// src/server/actions/admin.ts
    const location = id
      ? await db.location.update({ where: { id }, data: payload, select: { id: true } })
      : await db.location.create({ data: payload, select: { id: true } })

    await audit({
      actorId: staff.id,
      action: id ? 'location.update' : 'location.create',
```

Cùng schema kiểm dữ liệu, cùng `payload`, cùng lời gọi `audit` — chỉ khác một toán tử ba ngôi. Thêm một trường mới nghĩa là sửa **một** chỗ trong component và **một** chỗ trong schema. Không có file thứ hai để quên.

> **ĐÁNH ĐỔI.** Gộp thêm và sửa không phải luôn đúng. Khi hai luồng thật sự khác nhau — chẳng hạn form đăng ký tài khoản có bước xác thực email mà form sửa hồ sơ không có, hoặc form thêm có một wizard nhiều bước mà form sửa chỉ có một trang — thì gộp lại tạo ra một component đầy `if` và khó đọc hơn hai file riêng. Phép thử: **đếm số nhánh điều kiện phụ thuộc vào chế độ.** Ba nhánh như ở đây là dấu hiệu nên gộp. Mười lăm nhánh là dấu hiệu hai luồng thật sự khác nhau và nên tách — nhưng khi đó hãy tách phần *chung* ra thành component thứ ba, đừng chép.

---

## 40.5 Nhật ký thao tác: một nhật ký xoá được thì không còn là nhật ký

```ts
// src/server/services/audit.ts
/**
 * src/server/services/audit.ts — nhật ký thao tác.
 *
 * Mọi hành động làm thay đổi trạng thái quan trọng đều để lại một dòng ở đây:
 * ai làm, làm gì, trên bản ghi nào, trước và sau ra sao.
 *
 * Vì sao cần: hệ thống này giữ đồ của người khác. Khi có tranh chấp — "em nộp
 * cái máy tính rồi mà sao giờ không thấy" — thứ trả lời được câu hỏi đó không
 * phải trí nhớ của ai, mà là một dòng log có dấu thời gian.
 */
```

Câu hỏi trong ngoặc kép là lý do tồn tại của cả file. Đây không phải một hệ thống ghi chú; nó giữ tài sản của người khác, và tài sản thì có tranh chấp.

Trang hiển thị nói thẳng nguyên tắc:

```tsx
// src/app/admin/audit/page.tsx
 * Nhật ký chỉ đọc, không sửa, không xoá. Một nhật ký xoá được thì không còn là
 * nhật ký.
```

Câu cuối đáng dừng lại vì nó là một lập luận logic, không phải một khẩu hiệu.

Giá trị của một nhật ký nằm ở chỗ nó là **bằng chứng**. Bằng chứng có giá trị vì người có động cơ xoá nó thì không xoá được. Nếu tài khoản admin xoá được một dòng nhật ký, thì khi đứng trước một dòng ghi "admin X đã đổi trạng thái món đồ Y", bạn không thể kết luận gì cả — bạn chỉ biết dòng đó chưa bị xoá, và bạn không biết có bao nhiêu dòng khác đã biến mất.

Nói cách khác: **một nhật ký có thể xoá không chứng minh được gì, kể cả những dòng còn lại trong đó.** Khả năng xoá không làm giảm giá trị của nó, nó xoá sạch giá trị.

Trong LostLink, tính chất đó được giữ bằng cách rất đơn giản: **không có đường nào để xoá.** Không có Server Action nào xoá `AuditLog`. Không có nút nào trên giao diện. Route Handler duy nhất đụng tới bảng này là để đọc. Không phải vì có một cơ chế chống xoá phức tạp, mà vì không ai viết code xoá cả.

Cần nói thẳng giới hạn: ai có quyền truy cập trực tiếp vào database vẫn xoá được bằng SQL. Chống chuyện đó cần những biện pháp ở tầng hạ tầng — quyền chỉ-ghi-thêm ở tầng database, hoặc chuyển log sang một dịch vụ ghi ngoài. Ở quy mô một trường học, "không có nút xoá trong ứng dụng" là mức phòng thủ hợp lý, và biết mình đang ở mức nào là quan trọng hơn giả vờ ở mức cao hơn.

Hàm ghi có ba đặc điểm đáng học:

```ts
// src/server/services/audit.ts
export async function audit(input: {
  actorId?: string | null
  action: AuditAction
  entity: string
  entityId?: string | null
  before?: Prisma.InputJsonValue
  after?: Prisma.InputJsonValue
}) {
  const context = await requestContext()
  try {
    await db.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        before: input.before,
        after: input.after,
        ip: context.ip,
        userAgent: context.userAgent,
      },
    })
  } catch (error) {
    // Ghi log hỏng không được làm hỏng nghiệp vụ.
    console.error('[audit] ghi thất bại:', error)
  }
}
```

**`action` có kiểu union, không phải `string`.** Kiểu `AuditAction` liệt kê mười bảy giá trị hợp lệ. Gõ nhầm `'item.updated'` thay vì `'item.update'` là lỗi lúc compile, không phải một dòng log sai nằm im trong database. Chuyện này quan trọng vì nhật ký được lọc theo `action`, và một giá trị gõ sai là một dòng không bao giờ hiện ra trong bộ lọc nào.

**`before` và `after` là JSON.** Cùng một hàm dùng được cho mọi loại thực thể mà không cần một bảng riêng cho từng loại. Cái giá là không truy vấn được vào bên trong JSON một cách dễ dàng — nhưng nhật ký chủ yếu được đọc theo dòng, không phải truy vấn theo trường.

**Lỗi ghi log không bao giờ bay ra ngoài.** Cùng nguyên tắc với kênh thông báo ở Chương 37, và vì cùng một lý do: hàm này được gọi *sau* khi nghiệp vụ đã xong. Món đồ đã được bàn giao. Nếu việc ghi một dòng nhật ký thất bại mà làm rollback cả giao dịch đó thì hệ thống vừa đánh đổi một sự thật đã xảy ra lấy một dòng ghi chép về nó.

Hàm lấy ngữ cảnh request cũng có một chi tiết thực tế:

```ts
// src/server/services/audit.ts
/**
 * Lấy IP và user-agent từ header của request hiện tại.
 * Trên Vercel, IP thật nằm ở `x-forwarded-for`, phần tử đầu tiên.
 */
async function requestContext() {
  try {
    const h = await headers()
    const forwarded = h.get('x-forwarded-for')
    return {
      ip: forwarded?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? null,
      userAgent: h.get('user-agent')?.slice(0, 300) ?? null,
    }
  } catch {
    // Gọi ngoài ngữ cảnh request (ví dụ từ script seed).
    return { ip: null, userAgent: null }
  }
}
```

**`x-forwarded-for` là một danh sách, không phải một giá trị.** Khi request đi qua nhiều proxy, mỗi proxy nối thêm IP nó nhìn thấy vào cuối, ngăn bằng dấu phẩy. Phần tử **đầu tiên** là IP gốc của client. Lấy cả chuỗi vào database là lưu cả đường đi thay vì lưu người gửi.

Cần thừa nhận một điều về header này: nó do client gửi lên và về nguyên tắc có thể bị giả. Trên Vercel, hạ tầng ghi đè giá trị đó nên nó tin được. Nếu bạn tự host mà không cấu hình proxy đúng, IP trong nhật ký có thể là thứ người dùng tự khai. Đó là kiến thức cần có trước khi dùng con số này làm bằng chứng.

**`.slice(0, 300)`** cắt user-agent. Chuỗi này có thể rất dài, và không có giới hạn nào ở phía client. Cắt ở tầng ứng dụng là phòng cho việc ai đó gửi một chuỗi vài megabyte để làm phình database.

**Khối `catch` bọc quanh `headers()`** xử lý trường hợp hàm được gọi ngoài ngữ cảnh request — chẳng hạn từ script seed. Không có nó, `npx prisma db seed` sẽ thất bại với một lỗi khó hiểu về `headers()`.

> **TỪ HỆ THỐNG THẬT.** Cột "Chi tiết" trong bảng nhật ký ở `src/app/admin/audit/page.tsx` hiển thị `JSON.stringify(log.after)` trong một ô có `max-w-72 truncate` — tức là chuỗi JSON bị cắt cụt bằng CSS. Đây là một giải pháp thô và cố ý: nó đủ để người xem nhận ra hành động đã ghi cái gì, và khi cần chi tiết đầy đủ thì mở thẳng bảng `audit_logs` trong Prisma Studio. Dựng một giao diện xem JSON có thể mở rộng là việc đáng làm, và nó không nằm trong phạm vi cần thiết của bản đầu tiên. Biết chỗ nào dừng lại cũng là một phần của việc dựng hệ thống.

---

## 40.6 Trang vừa để duyệt, vừa để đo chính bộ ghép nối

Trang `/admin/matches` làm hai việc, và việc thứ hai là thứ ít khu quản trị nào có:

```tsx
// src/app/admin/matches/page.tsx
/**
 * src/app/admin/matches/page.tsx — bảng theo dõi chất lượng ghép nối.
 *
 * Trang này không chỉ để duyệt gợi ý. Nó còn là **công cụ đo chính bộ chấm
 * điểm**: tỷ lệ gợi ý được xác nhận đúng trên tổng số gợi ý đã có người quyết
 * định cho biết trọng số hiện tại đang tốt tới đâu.
 *
 * Nếu tỷ lệ đó thấp, có hai khả năng: ngưỡng `MATCH_MIN_SCORE` đặt quá thấp
 * nên hệ thống gợi ý bừa, hoặc trọng số đang đặt sai chỗ. Cả hai đều sửa được
 * bằng biến môi trường, không cần sửa code.
 */
```

Con số được tính bằng bốn dòng:

```tsx
// src/app/admin/matches/page.tsx
  const confirmed = byStatus.CONFIRMED ?? 0
  const rejected = byStatus.REJECTED ?? 0
  const decided = confirmed + rejected
  const precision = decided > 0 ? confirmed / decided : null
```

Chỉ số này có tên trong ngành: **precision** — độ chính xác, tỷ lệ những thứ hệ thống chỉ ra mà thật sự đúng. Ở đây là: trong số những gợi ý đã có người quyết định, bao nhiêu phần trăm được xác nhận là đúng.

Mẫu số là `decided`, không phải tổng số gợi ý. Chi tiết này quan trọng: những gợi ý chưa ai quyết định thì chưa biết đúng hay sai, và đưa chúng vào mẫu số sẽ kéo tỷ lệ xuống một cách vô nghĩa — càng nhiều gợi ý mới thì tỷ lệ càng tệ, dù chất lượng không đổi.

`precision` là `null` khi chưa có gợi ý nào được quyết định, và giao diện hiện chữ "chưa đủ dữ liệu" thay vì `0%`. Cùng nguyên tắc với `averageResolveHours` ở Chương 39: không trộn "chưa biết" với "bằng không".

Điều làm trang này đáng học nằm ở chỗ nó **đóng vòng phản hồi**. Bộ matching ở Chương 24 chấm điểm bằng sáu thành phần với trọng số cố định. Trọng số đó được chọn bằng suy luận, và suy luận có thể sai. Không có gì trong code tự nói cho bạn biết nó sai.

Vòng phản hồi ở đây là: hệ thống gợi ý → người thật quyết định đúng hay sai → tỷ lệ được tính ra → người vận hành đọc tỷ lệ → chỉnh ngưỡng hoặc trọng số → chạy lại. Mỗi lần giám thị bấm "xác nhận" hay "bác bỏ", họ đang vừa xử lý việc vừa dán nhãn dữ liệu cho việc đo chất lượng.

Trang còn hiện thẳng những tham số đang dùng:

```tsx
// src/app/admin/matches/page.tsx
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
          Ngưỡng gợi ý hiện tại là {formatPercent(serverRules.matchMinScore)} — cặp nào chấm dưới
          mức này thì hệ thống im lặng. Mỗi tin giữ tối đa {serverRules.matchMaxSuggestions} gợi ý.
        </p>
```

Đọc thẳng từ `serverRules`, nên con số hiện ra luôn là con số đang chạy thật. Cùng nguyên tắc với bảng điểm ở Chương 38: một con số xuất hiện ở hai nơi là một con số sẽ lệch.

> **CHẾ ĐỘ HỎNG.** Tỷ lệ gợi ý đúng tụt xuống dưới năm mươi phần trăm. Đọc theo thứ tự này. Một: xem số "Đang chờ quyết định" — nếu nó rất lớn thì có thể chỉ những gợi ý dễ bác bỏ mới được xử lý, và tỷ lệ đang bị lệch chứ không phải bộ chấm điểm tệ. Hai: mở vài gợi ý bị bác bỏ và đọc bảng giải thích điểm ở trang chi tiết — thành phần nào đang kéo điểm lên trong khi lẽ ra không nên. Ba: nếu phần lớn gợi ý sai đều được kéo lên bởi thành phần `keyword`, nhớ lại lỗi thật số 1 trong dự án — `keywordList` từng cắt mất toàn bộ synonym vì một hằng số giới hạn 40 phần tử, và một pipeline tiếng Việt bị vô hiệu hoá thì điểm keyword trở thành gần như ngẫu nhiên. Bốn: chỉ sau ba bước trên mới chỉnh `MATCH_MIN_SCORE`.

---

## 40.7 `FormData` dựng thủ công, và vì sao không đặt `<form>` trong `DropdownMenu.Item`

```tsx
// src/components/admin/user-role-menu.tsx
/**
 * src/components/admin/user-role-menu.tsx — đổi quyền và khoá tài khoản.
 *
 * Gọi Server Action bằng cách dựng `FormData` thủ công thay vì qua thẻ `<form>`.
 * Lý do: hành động này nằm trong một menu dropdown, và đặt `<form>` bên trong
 * `DropdownMenu.Item` sẽ làm hỏng cơ chế đóng menu của Radix.
 */
```

Trong toàn bộ dự án, mọi thao tác ghi dữ liệu đều đi qua một thẻ `<form>` với `action={formAction}`. Đây là ngoại lệ duy nhất, và ngoại lệ thì cần lý do viết ra.

Vấn đề nằm ở cách Radix dựng `DropdownMenu`. Một `DropdownMenu.Item` không phải một `<button>` thường; nó là một phần tử có `role="menuitem"`, có quản lý focus riêng, và có một vòng đời: bấm vào nó sẽ bắn `onSelect`, đóng menu, rồi trả focus về nút mở menu.

Đặt một `<form>` vào bên trong tạo ra hai luồng xử lý sự kiện chạy đua nhau. Form muốn submit và điều hướng theo cách của nó; Radix muốn đóng menu và di chuyển focus. Kết quả trong thực tế là những triệu chứng khó tái hiện: menu đóng trước khi form kịp submit, hoặc form submit rồi menu vẫn mở, hoặc focus rơi vào `<body>` và người dùng bàn phím mất dấu con trỏ.

Còn một vấn đề về HTML thuần: một `<form>` không được lồng trong một `<form>` khác, và cấu trúc DOM của Radix có thể đặt menu ở nơi bạn không kiểm soát — đặc biệt khi dùng `Portal`.

Cách đi vòng gọn tới bất ngờ:

```tsx
// src/components/admin/user-role-menu.tsx
  function changeRole(next: Role) {
    startTransition(async () => {
      const formData = new FormData()
      formData.set('userId', userId)
      formData.set('role', next)
      const result = await setUserRoleAction({ ok: false }, formData)
      if (result.ok) toast.success(result.message ?? 'Đã đổi quyền.')
      else toast.error(result.message ?? 'Không đổi được quyền.')
      router.refresh()
    })
  }
```

Điều đáng nhận ra: **Server Action chỉ là một hàm async.** Cái `<form>` với `action={...}` là một tiện ích của React để tự thu thập giá trị các ô nhập rồi gọi hàm đó. Nếu bạn đã có sẵn dữ liệu, bạn tự dựng `FormData` và gọi thẳng.

**Dòng 3–5** dựng `FormData` với đúng hai trường mà Server Action cần.

**Dòng 6** gọi hàm. Tham số đầu là `_prevState` — chữ ký của một action dùng với `useActionState` luôn nhận trạng thái trước làm tham số đầu. Ở đây không có trạng thái trước nên truyền `{ ok: false }`, một giá trị khởi tạo mà action bỏ qua.

**Dòng 7–8** hiện toast trực tiếp thay vì qua `useActionResult`. Không có `useActionState` nên không có `state` để theo dõi; kết quả nằm ngay trong biến `result`.

**Dòng 9** gọi `router.refresh()` để Server Component vẽ lại với dữ liệu mới. Không có dòng này, bảng vẫn hiện role cũ cho tới khi người dùng tự tải lại trang.

**`startTransition` bọc toàn bộ** đánh dấu cập nhật này là không khẩn cấp, và cho ra biến `pending` để hiện icon xoay:

```tsx
// src/components/admin/user-role-menu.tsx
          disabled={pending}
```

Nút bị vô hiệu hoá trong lúc chờ. Không có nó, người dùng bấm hai lần và hai request đổi quyền chạy đua nhau.

Cần nói rõ cái giá của cách này. Bạn mất `useActionState`, nên mất luôn cơ chế hiện lỗi theo từng trường và mất trạng thái pending tự động của form. Với một menu đổi quyền — không có ô nhập nào, không có lỗi theo trường nào — cái giá đó bằng không. Với một form thật thì nó là một mất mát lớn.

Nguyên tắc rút ra: **dùng `<form>` mặc định; dựng `FormData` thủ công chỉ khi có một lý do cụ thể viết ra được, và viết nó ra ngay tại chỗ.**

> **GÕ GÌ, GÕ Ở ĐÂU.** Muốn tự thấy vấn đề Radix? Trong thư mục `lostlink-school/`, mở `src/components/admin/user-role-menu.tsx` và thử bọc một `DropdownMenu.Item` bằng một thẻ `<form action={...}>`. Chạy `npm run dev`, mở `/admin/users` bằng tài khoản admin, và thử đổi quyền một người. Rồi thử lại chỉ bằng bàn phím: Tab tới nút ba chấm, Enter để mở menu, mũi tên xuống, Enter. Chú ý xem sau đó con trỏ focus đang ở đâu. Nhớ hoàn nguyên lại sau khi thử — `git checkout src/components/admin/user-role-menu.tsx`.

---

## 40.8 Menu quản trị: một cột trên máy tính, một hàng trên điện thoại

```tsx
// src/components/admin/admin-nav.tsx
/**
 * src/components/admin/admin-nav.tsx — menu dọc của khu quản trị.
 *
 * Trên màn hình lớn nó là một cột dính (sticky). Trên điện thoại nó thành một
 * hàng cuộn ngang — giám thị thường xử lý yêu cầu bằng điện thoại ngay tại
 * văn phòng, nên khu này phải dùng được bằng một tay.
 */
```

Câu cuối là một quan sát về người dùng thật, và nó dẫn tới một quyết định kỹ thuật cụ thể. Nhiều khu quản trị bỏ qua điện thoại hoàn toàn với lý do "admin thì ngồi máy tính". Ở đây thì không, vì việc bàn giao đồ diễn ra ở quầy, đứng, tay kia đang cầm món đồ.

Toàn bộ chuyển đổi nằm trong một chuỗi class:

```tsx
// src/components/admin/admin-nav.tsx
      className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:px-0"
      aria-label="Điều hướng khu quản trị"
```

Mặc định — tức trên điện thoại — là `flex` ngang, cuộn được theo chiều ngang, và `-mx-4 px-4` cho phép nội dung cuộn tràn ra sát mép màn hình trong khi vẫn có khoảng đệm ở trạng thái nghỉ. Từ breakpoint `lg` trở lên, `lg:flex-col` đổi thành cột và `lg:sticky lg:top-24` làm nó dính lại khi cuộn.

`aria-label` trên thẻ `<nav>` là chi tiết nhỏ có ý nghĩa lớn với trình đọc màn hình. Một trang có nhiều vùng `<nav>` — menu chính, menu admin, breadcrumb — và không có nhãn thì người dùng nghe thấy "navigation, navigation, navigation". Chương 41 sẽ nói kỹ hơn về việc đặt tên cho landmark.

Còn phần lọc mục theo role:

```tsx
// src/components/admin/admin-nav.tsx
/** Vài mục chỉ ADMIN mới thấy. */
const ADMIN_ONLY = new Set(['/admin/users'])

export function AdminNav({ items, role }: { items: NavItem[]; role: Role }) {
  const pathname = usePathname()
  const visible = items.filter((item) => role === 'ADMIN' || !ADMIN_ONLY.has(item.href))
```

Cần nói rõ: **đây là chuyện gọn gàng giao diện, không phải bảo mật.** Giấu một link đi không ngăn ai gõ `/admin/users` vào thanh địa chỉ. Việc chặn thật nằm ở phía server, trong chính trang đó và trong Server Action mà nó gọi. Cùng nguyên tắc với nút xuất CSV ở Chương 39: kiểm ở giao diện để giao diện gọn, kiểm ở server để an toàn.

Một chi tiết cuối về cách đánh dấu mục đang mở:

```tsx
// src/components/admin/admin-nav.tsx
        const active =
          item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
```

Trường hợp `/admin` phải so sánh bằng, còn các mục khác dùng `startsWith`. Vì sao? Vì `'/admin/users'.startsWith('/admin')` là `true` — nếu dùng chung một luật thì mục "Tổng quan" luôn được đánh dấu đang mở ở mọi trang admin. Còn `startsWith` cho các mục khác là cố ý: khi đứng ở `/admin/claims/abc123`, mục "Yêu cầu nhận đồ" vẫn nên sáng.

Và:

```tsx
// src/components/admin/admin-nav.tsx
            aria-current={active ? 'page' : undefined}
```

`aria-current="page"` nói với trình đọc màn hình rằng đây là trang hiện tại. Nền sáng do `motion.span` vẽ chỉ nói điều đó với người nhìn thấy.

---

## 40.9 Tự kiểm tra

1. Vì sao kiểm quyền ở layout an toàn hơn kiểm ở từng page? Mô tả tình huống hỏng cụ thể của cách thứ hai.
2. `proxy.ts` chặn được gì và không chặn được gì? Vì sao nó không đọc được role thật?
3. Một tài khoản bị hạ quyền lúc 8 giờ sáng. Với cách kiểm ở layout, khi nào họ mất quyền vào khu admin? Với cách chỉ dùng proxy thì sao?
4. Vì sao hai lần `redirect` trong layout dẫn tới hai đích khác nhau?
5. `callbackUrl=/admin` phục vụ gì?
6. Bảng điều khiển admin trả lời câu hỏi nào? Kể ba thứ **không** nên đứng ở đầu trang đó.
7. Vì sao mỗi ô trong "Việc đang chờ" có `href` dẫn tới danh sách đã lọc sẵn thay vì danh sách chung?
8. Chỉ một ô được đánh dấu khẩn. Ô nào, và vì sao chỉ ô đó?
9. Phát biểu quy tắc chung về cảnh báo mà mục 40.2 rút ra.
10. Danh sách yêu cầu sắp `createdAt: 'asc'` — ngược với hầu hết danh sách khác. Vì sao? Hiện tượng gì xảy ra nếu sắp giảm dần?
11. Nêu tiêu chí chọn giữa lưới thẻ và bảng, trong một câu.
12. Sức mạnh nào của bảng mà lưới thẻ không có?
13. Vì sao `Date.now()` bị tách ra khỏi thân component? Hàm thuần là gì?
14. Mô tả cặp bug "sửa được nhưng thêm thì lỗi". Ba đặc điểm khiến nó khó chịu là gì?
15. `LocationEditor` có bao nhiêu chỗ đọc `isEdit`? Kể ra từng chỗ.
16. Một dòng nào trong form quyết định Server Action sẽ tạo mới hay cập nhật?
17. `defaultValue={location?.code}` xử lý chế độ thêm thế nào mà không cần nhánh `if`?
18. Nêu phép thử để biết khi nào **không** nên gộp form thêm và sửa.
19. Vì sao `aria-label` của nút sửa có kèm mã vị trí?
20. Giải thích lập luận "một nhật ký xoá được thì không còn là nhật ký" bằng lời của bạn.
21. LostLink giữ tính chất chỉ-ghi-thêm của nhật ký bằng cách nào? Giới hạn của cách đó là gì?
22. Vì sao `action` có kiểu union thay vì `string`? Hậu quả của việc gõ nhầm một giá trị là gì?
23. Vì sao `audit` bọc mọi thứ trong `try/catch` với `catch` chỉ log?
24. `x-forwarded-for` là gì, và vì sao chỉ lấy phần tử đầu tiên?
25. IP trong nhật ký có tin được không? Điều kiện nào làm nó tin được?
26. Vì sao `user-agent` bị cắt ở 300 ký tự?
27. Vì sao `requestContext` có `try/catch` quanh `headers()`?
28. Precision được tính thế nào? Vì sao mẫu số là `decided` chứ không phải tổng số gợi ý?
29. Mô tả vòng phản hồi mà trang `/admin/matches` khép lại.
30. Vì sao `precision` là `null` thay vì 0 khi chưa có dữ liệu?
31. Chuyện gì hỏng nếu đặt một `<form>` bên trong `DropdownMenu.Item`? Kể hai loại vấn đề.
32. Server Action thực chất là gì? Cái `<form action={...}>` làm thêm việc gì?
33. Vì sao truyền `{ ok: false }` làm tham số đầu khi gọi `setUserRoleAction` thủ công?
34. `router.refresh()` cần thiết vì lý do gì? Bỏ nó đi thì người dùng thấy gì?
35. Kể cái giá phải trả khi dựng `FormData` thủ công thay vì dùng `<form>`.
36. Vì sao `active` cho `/admin` dùng so sánh bằng còn các mục khác dùng `startsWith`?
37. Lọc mục menu theo role có phải bảo mật không? Việc chặn thật nằm ở đâu?

---

## 40.10 Prompt cho chương này

### Prompt 1 — Layout khu quản trị

```text
# ROLE
Bạn là backend-leaning fullstack engineer viết layout cho Next.js 16 App Router, và bạn
thiết kế cơ chế bảo vệ sao cho một người viết trang mới sáu tháng sau không thể làm hỏng nó.

# CONTEXT
Dự án: LostLink School — web báo mất và trả lại đồ thất lạc trong trường THPT.
Stack: Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3, Prisma 7.10.
Đã có sẵn:
  - src/server/session.ts export getCurrentUser(): Promise<User | null> và
    hasRole(user, minRole): boolean — thứ bậc STUDENT < TEACHER < SUPERVISOR < ADMIN
  - src/config/site.ts export adminNav — mảng { href, label, icon }
  - src/config/taxonomy.ts export ROLE_META[role].label — nhãn tiếng Việt
  - src/components/ui/primitives export Badge, Container
  - src/components/admin/admin-nav.tsx export AdminNav({ items, role })
Thực tế cần biết:
  - Khu /admin sẽ có thêm trang mới trong tương lai, do người khác viết, bằng cách copy
    một trang có sẵn rồi xoá nội dung.
  - proxy.ts chạy ở Edge và KHÔNG đọc được database. Nó chỉ thấy cookie session, và cookie
    nói người này đã đăng nhập chứ không nói role hiện tại của họ.
  - Một tài khoản bị hạ quyền vẫn còn cookie hợp lệ cho tới khi session hết hạn.
  - Trang quản trị không được để công cụ tìm kiếm đánh chỉ mục.

# GOAL
Tạo file src/app/admin/layout.tsx: khung của khu quản trị, gồm kiểm quyền, header có tên
và role người đăng nhập, và bố cục hai cột với menu bên trái.
Kết quả cuối cùng là một layout mà mọi trang thêm vào /admin sau này tự động được bảo vệ.

# CONSTRAINTS
- Server Component async, không "use client"
- Kiểm quyền ở ĐÂY, không ở từng page
- Hai tình huống "chưa đăng nhập" và "không đủ quyền" phải dẫn tới hai đích khác nhau
- metadata phải chặn index của công cụ tìm kiếm
- Mọi chuỗi hiển thị bằng tiếng Việt

# RULES
1. Comment đầu file giải thích vì sao kiểm ở layout chứ không ở page, và vì sao proxy một
   mình không đủ. Nói rõ layout mới là nơi đọc được role thật từ database.
2. Chưa đăng nhập thì redirect về trang đăng nhập kèm callbackUrl trỏ về /admin.
3. Không đủ quyền SUPERVISOR thì redirect về trang chủ kèm một query param nói rõ lý do.
4. metadata có title dạng template và robots { index: false, follow: false }.
5. Header hiện tên hoặc email người đăng nhập cùng nhãn role tiếng Việt, và một link về
   trang chính.
6. Bố cục grid hai cột từ breakpoint lg, cột trái rộng cố định cho menu, cột phải chứa
   children và có min-w-0 để nội dung rộng không phá vỡ grid.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có "use client"
- [ ] Kiểm quyền nằm trước mọi lời gọi lấy dữ liệu khác
- [ ] Hai redirect dẫn tới hai đích khác nhau
- [ ] robots index false có trong metadata
- [ ] Cột chứa children có min-w-0
- [ ] Comment đầu file nói rõ giới hạn của proxy
```

**Vì sao prompt này viết như vậy.** Sự thật đầu tiên trong "Thực tế cần biết" mô tả **cách một lỗ hổng sẽ được tạo ra trong tương lai**: người khác copy một trang rồi xoá nội dung. Câu đó là thứ khiến mô hình đặt việc kiểm quyền ở layout thay vì rải ra từng page — không có nó, mô hình viết layout chỉ lo bố cục và thêm một comment "nhớ kiểm quyền ở mỗi page", đúng cái lời khuyên sẽ bị bỏ qua. Hai câu về proxy và cookie chặn một phản ứng khác cũng rất hay gặp: mô hình đề nghị chuyển việc kiểm sang `middleware.ts` cho "sạch", và đề nghị đó nghe hợp lý cho tới khi bạn nhớ ra Edge không nói chuyện được với database. RULES số 6 nói rõ `min-w-0` vì đó là một lỗi CSS grid rất khó tìm: một cột grid mặc định có `min-width: auto`, nên một bảng rộng bên trong sẽ đẩy cả grid tràn ra ngoài màn hình thay vì cuộn trong ô của nó — và triệu chứng xuất hiện ở một trang khác chứ không ở layout, nên rất khó lần ngược về đây.

### Prompt 2 — Nhật ký thao tác chỉ ghi thêm

```text
# ROLE
Bạn là backend engineer viết tầng ghi nhật ký cho một hệ thống giữ tài sản của người khác,
và bạn hiểu rằng một nhật ký có thể xoá thì không chứng minh được gì.

# CONTEXT
Dự án LostLink School. Next.js 16.3, TypeScript 5.9 strict, Prisma 7.10, PostgreSQL 17.
Đã có sẵn:
  - src/server/db.ts export const db
  - model AuditLog: id, actorId (nullable), action, entity, entityId (nullable),
    before (Json?), after (Json?), ip (nullable), userAgent (nullable), createdAt
  - Quan hệ actor trỏ về model User có name, email, role
Thực tế cần biết:
  - Hàm ghi nhật ký được gọi SAU KHI nghiệp vụ đã hoàn tất. Món đồ có thể đã được bàn giao
    tận tay học sinh rồi.
  - Hàm này cũng được gọi từ script seed, nơi không có ngữ cảnh request nào.
  - Trên Vercel, IP thật nằm ở header x-forwarded-for, và header đó là một DANH SÁCH ngăn
    bằng dấu phẩy — phần tử đầu tiên là client gốc.
  - user-agent do client gửi và không có giới hạn độ dài.
  - Nhật ký được lọc theo trường action, nên một giá trị action gõ sai sẽ không bao giờ
    xuất hiện trong bất kỳ bộ lọc nào.

# GOAL
Tạo file src/server/services/audit.ts export type AuditAction, hàm audit(input) để ghi,
và hàm listAuditLogs(options) để đọc có phân trang bằng cursor.
Kết quả cuối cùng là một module mà việc ghi nhật ký không bao giờ làm hỏng nghiệp vụ, và
không có hàm nào cho phép xoá.

# CONSTRAINTS
- import 'server-only'
- KHÔNG viết hàm xoá hay hàm sửa bản ghi nhật ký
- audit không được ném lỗi ra ngoài trong bất kỳ trường hợp nào
- action phải là union type liệt kê giá trị hợp lệ, không phải string
- Không dùng any

# RULES
1. Comment đầu file nói rõ vì sao hệ thống này cần nhật ký, dùng một câu hỏi tranh chấp
   cụ thể làm ví dụ.
2. AuditAction liệt kê các hành động theo dạng "thực_thể.hành_động", bao phủ item, match,
   claim, user, location và qr.
3. Một hàm riêng lấy ip và userAgent từ headers(), bọc trong try/catch trả về hai giá trị
   null khi gọi ngoài ngữ cảnh request. Kèm comment nói vì sao.
4. ip lấy phần tử đầu của x-forwarded-for sau khi tách theo dấu phẩy và trim, dự phòng
   bằng x-real-ip, cuối cùng là null.
5. userAgent cắt còn tối đa 300 ký tự.
6. audit bọc lời gọi create trong try/catch, khối catch chỉ console.error kèm comment nói
   rõ ghi log hỏng không được làm hỏng nghiệp vụ.
7. listAuditLogs nhận entity, entityId, actorId, cursor, take; giới hạn take tối đa 200;
   lấy take + 1 bản ghi để biết còn trang sau; trả về { items, nextCursor }.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Không kèm lời dẫn, không ví dụ
cách dùng.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có hàm nào xoá hoặc sửa bản ghi nhật ký
- [ ] audit không thể ném lỗi ra ngoài trong bất kỳ nhánh nào
- [ ] AuditAction là union type, không phải string
- [ ] ip chỉ lấy phần tử ĐẦU TIÊN của x-forwarded-for
- [ ] userAgent có giới hạn độ dài
- [ ] listAuditLogs lấy take + 1 và không trả về phần tử thừa đó cho người gọi
```

**Vì sao prompt này viết như vậy.** ROLE nói ra một mệnh đề logic — "một nhật ký có thể xoá thì không chứng minh được gì" — thay vì mô tả một kỹ năng, và mệnh đề đó là thứ khiến CONSTRAINTS "không viết hàm xoá" trở thành hợp lý thay vì tuỳ tiện. Không có nó, mô hình gần như luôn thêm một hàm `deleteAuditLog` hoặc `pruneOldLogs` vì "dọn dữ liệu cũ là thực hành tốt" — một lập luận đúng ở nhiều nơi và sai ở đây. Sự thật về `x-forwarded-for` là một danh sách được viết in hoa chữ DANH SÁCH vì đây là lỗi mà mô hình mắc gần như chắc chắn nếu không được nhắc: nó lấy nguyên chuỗi header và lưu thẳng, và bạn chỉ phát hiện ra khi hệ thống đã chạy sau một proxy thứ hai. Sự thật cuối trong CONTEXT — về việc action gõ sai không bao giờ hiện trong bộ lọc — là lý do đứng sau CONSTRAINTS về union type; nói ra hậu quả khiến mô hình giữ union type kể cả khi nó thấy danh sách dài mười bảy phần tử và bị cám dỗ đơn giản hoá thành `string`. Gạch cuối EVALUATION kiểm cả hai nửa của mẫu phân trang cursor: lấy thừa một bản ghi để biết còn trang sau, và **không** trả phần tử thừa đó ra — nửa sau là chỗ mô hình hay quên, và hậu quả là mỗi trang hiện dư một dòng bị lặp lại ở đầu trang kế.

### Prompt 3 — Component thêm/sửa dùng chung

```text
# ROLE
Bạn là frontend engineer viết Client Component cho Next.js 16 App Router, và bạn đã từng
sửa một cặp bug kiểu "sửa được nhưng thêm thì lỗi" nên bạn không tách form thêm và form sửa
thành hai file.

# CONTEXT
Dự án LostLink School. Next.js 16.3, React 19.2, TypeScript 5.9 strict, Tailwind CSS 4.3,
radix-ui, motion 13, lucide-react, sonner.
Giao diện dark mode mặc định với biến CSS --fg, --fg-muted, --border, --border-strong,
--card-hover, và class .glass.
Đã có sẵn:
  - src/server/actions/admin.ts export saveLocationAction(prevState, formData) — nhận biết
    thêm hay sửa qua việc formData có trường id hay không
  - src/server/actions/types.ts export idleState
  - src/hooks/use-action-result.ts export useActionResult(state, { onSuccess, onError })
  - src/components/ui/field.tsx export Field, Input, Select, Textarea — Field nhận id,
    label, required, error, hint và children là một hàm nhận props
  - src/config/taxonomy.ts export LOCATION_TYPE_META
Thực tế cần biết:
  - Nút "Sửa" nằm ở cuối mỗi dòng trong một bảng có thể tới ba mươi dòng. Ba mươi nút icon
    giống hệt nhau sẽ được trình đọc màn hình đọc thành "nút, nút, nút".
  - Hai form thêm và sửa của cùng một thực thể hầu như luôn giống nhau, và tách đôi chúng
    là nguồn của bug "thêm một trường mới, sửa được nhưng thêm thì lỗi".
  - Sau khi lưu thành công, bảng phía sau phải hiện dữ liệu mới ngay.

# GOAL
Tạo file src/components/admin/location-editor.tsx: một hộp thoại dùng cho CẢ thêm lẫn sửa
một vị trí, phân biệt bằng prop location tuỳ chọn.
Kết quả cuối cùng là component mà thêm một trường mới chỉ phải sửa đúng một chỗ.

# CONSTRAINTS
- "use client" ở dòng đầu tiên tuyệt đối
- ĐÚNG một component cho cả hai chế độ; không được tạo hai component rồi bọc lại
- Số nhánh điều kiện phụ thuộc chế độ không quá ba
- Mọi chuỗi hiển thị bằng tiếng Việt
- Nút submit disabled khi đang gửi

# RULES
1. Comment đầu file nói rõ pattern này và nêu tên cặp bug mà việc tách đôi sinh ra.
2. Prop location là tuỳ chọn. Có nó là chế độ sửa, không có là chế độ thêm.
3. Chế độ sửa render một nút icon bút chì nhỏ với aria-label CÓ KÈM mã vị trí; chế độ thêm
   render một nút lớn có chữ "Thêm vị trí".
4. Ở chế độ sửa, form có một input hidden mang name="id". Đây là thứ duy nhất báo cho
   Server Action biết đang cập nhật.
5. Mọi trường dùng defaultValue={location?.field} với optional chaining; không viết nhánh
   if cho chế độ thêm.
6. Dùng useActionResult: thành công thì toast, đóng hộp thoại, và gọi router.refresh().
7. Lỗi theo từng trường lấy từ state.errors và truyền vào prop error của Field. Lỗi chung
   hiện trong một khối có role="alert".
8. Hộp thoại dùng Dialog của radix-ui với Portal forceMount bọc trong AnimatePresence để
   có animation lúc đóng.

# OUTPUT
Trả về đúng một khối code TSX chứa toàn bộ file. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Đúng một component export, dùng cho cả hai chế độ
- [ ] Đếm được không quá ba nhánh phụ thuộc isEdit
- [ ] input hidden name="id" chỉ render khi có location
- [ ] Mọi defaultValue dùng optional chaining, không có if nào cho chế độ thêm
- [ ] aria-label của nút sửa có kèm mã vị trí
- [ ] Có router.refresh() sau khi lưu thành công
```

**Vì sao prompt này viết như vậy.** ROLE mô tả một kinh nghiệm đau — "bạn đã từng sửa một cặp bug kiểu sửa được nhưng thêm thì lỗi" — và cách viết đó ăn hơn hẳn một mệnh lệnh, vì nó cho mô hình một lý do thay vì một luật. CONSTRAINTS "số nhánh điều kiện phụ thuộc chế độ không quá ba" là một **tiêu chí đếm được**, và tiêu chí đếm được luôn tốt hơn lời khuyên "giữ code đơn giản": mô hình có thể tự kiểm nó, còn "đơn giản" thì mỗi lần đọc lại hiểu một kiểu. RULES số 5 cấm hẳn nhánh `if` cho chế độ thêm vì đó là cách mô hình mặc định xử lý — nó viết `location ? location.code : ''` cho từng trường, và với mười trường thì bạn có mười nhánh, tức là đã vi phạm ràng buộc ở trên mà không nhận ra. Sự thật về ba mươi nút icon giống hệt nhau trong CONTEXT là lý do RULES số 3 nhấn mạnh `aria-label` phải kèm mã vị trí; không có câu đó, mô hình đặt `aria-label="Sửa"` và về mặt kỹ thuật là đã có nhãn, chỉ là nhãn vô dụng.

---

## 40.11 Nếu bị kẹt

**Vào `/admin` bị đá về trang chủ dù đang đăng nhập bằng tài khoản admin.** Kiểm role trong database trước: mở `npx prisma studio`, bảng `users`, cột `role`. Nếu role đúng thì kiểm `hasRole` — hàm này so sánh theo thứ bậc, và một role viết sai chính tả trong database sẽ rơi xuống dưới mọi ngưỡng.

**Vào `/admin` bị đá về trang đăng nhập, đăng nhập xong lại bị đá về.** Session không được đọc đúng. Kiểm `AUTH_SECRET` trong `.env` có giống với lúc session được tạo không — đổi secret làm mọi session cũ trở nên không đọc được.

**Thêm một trang mới vào `/admin` mà nó không được bảo vệ.** Trang đó có nằm trong `src/app/admin/` không, hay nằm ở một route group khác? Layout chỉ bọc route con của chính thư mục nó. Một trang đặt ở `src/app/(admin)/bao-cao/page.tsx` trông giống nhưng không được `src/app/admin/layout.tsx` bọc.

**Bảng trong khu admin tràn ra ngoài màn hình thay vì cuộn.** Ô grid chứa nó thiếu `min-w-0`. Đây là hành vi mặc định của CSS grid: mỗi ô có `min-width: auto`, nên nội dung rộng đẩy cả grid ra thay vì bị giới hạn.

**Sửa vị trí thì lưu được, thêm mới thì báo lỗi.** Nếu bạn đang gặp đúng cái bug mà mục 40.4 nói tới, kiểm hai chỗ: schema có bắt buộc trường `id` không (nó phải là tuỳ chọn), và Server Action có nhánh `create` không hay chỉ có `update`.

**Hộp thoại thêm/sửa đóng lại nhưng bảng vẫn hiện dữ liệu cũ.** Thiếu `router.refresh()` trong `onSuccess`. Server Component không tự vẽ lại sau một Server Action gọi từ client.

**Sửa xong, mở lại hộp thoại thì vẫn thấy dữ liệu cũ.** `defaultValue` chỉ được đọc lúc phần tử được gắn vào DOM lần đầu. Vì `Dialog.Portal` dùng `forceMount` bọc trong `AnimatePresence`, nội dung bị gỡ khi đóng và gắn lại khi mở, nên bình thường chuyện này không xảy ra. Nếu nó xảy ra, kiểm xem `open && (...)` còn nguyên không — bỏ điều kiện đó đi thì nội dung luôn nằm trong DOM và `defaultValue` đông cứng ở giá trị đầu tiên.

**Đổi quyền trong menu dropdown mà không có gì xảy ra.** Mở DevTools thẻ Console. Nếu thấy lỗi về form lồng nhau, ai đó đã bọc `DropdownMenu.Item` bằng một thẻ `<form>` — xem mục 40.7.

**Menu dropdown đóng ngay khi vừa mở, không kịp bấm.** Cùng nguyên nhân: có một `<form>` hoặc một phần tử submit bên trong `DropdownMenu.Item` đang tranh chấp sự kiện với Radix.

**Nhật ký không ghi gì dù thao tác đã chạy.** Ba khả năng theo thứ tự. Một: lời gọi `audit` bị đặt trong một nhánh không chạy tới. Hai: nó đang ném lỗi và bị nuốt — xem log server tìm dòng `[audit] ghi thất bại`. Ba: nó chạy nhưng bạn đang lọc theo một `entity` không khớp.

**Cột IP trong nhật ký toàn là `—`.** Ứng dụng đang chạy ở localhost, nơi không có proxy nào thêm `x-forwarded-for`. Trên production thì có. Nếu production cũng trống, kiểm cấu hình proxy phía trước có chuyển tiếp header đó không.

**Tỷ lệ gợi ý đúng hiện "chưa đủ dữ liệu" mãi.** Chưa có gợi ý nào được xác nhận hoặc bác bỏ. Vào `/admin/matches`, quyết định vài gợi ý, rồi tải lại.

**Trang admin chậm.** Kiểm hai thứ. Một: mọi truy vấn trong page có nằm trong một `Promise.all` không. Hai: `dynamic = 'force-dynamic'` nghĩa là không có cache — với khu admin đó là đúng, vì dữ liệu phải mới, nhưng nó cũng nghĩa là mọi lần vào trang là một lần chạy đủ mọi truy vấn.

**Đọc thêm ở đâu.** Với phần layout và route group, tài liệu Next.js mục "Routing: Layouts and Templates" nói chính xác thứ tự chạy và phạm vi bọc — đọc kỹ phần về route group vì đó là chỗ hay hiểu nhầm nhất. Với Radix, đọc mục "Composition" trong tài liệu của họ để biết `asChild` hoạt động thế nào; phần lớn vấn đề kiểu "component Radix cư xử lạ" đều xuất phát từ việc lồng sai thứ vào bên trong. Tránh những bài viết dựng khu quản trị bằng một thư viện admin sinh giao diện tự động từ schema — chúng nhanh cho bản demo và trở thành rào cản ngay khi bạn cần một quyết định thiết kế riêng, mà cả chương này là về những quyết định đó.

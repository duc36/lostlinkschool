# Chương 8 — React: giao diện là một hàm của state

> **Sau chương này bạn làm được gì**
> - Viết được một component React nhận `props` có type đầy đủ và trả về JSX
> - Dựng được `ItemCard` và `ItemList` của LostLink từ một mảng dữ liệu tĩnh, có filter chạy thật
> - Chỉ ra được vì sao dùng index của mảng làm `key` là một bug chứ không phải một lựa chọn phong cách
> - Phân biệt được form controlled và uncontrolled, và chọn đúng loại cho từng tình huống
> - Nhận ra ba trường hợp `useEffect` bị dùng sai, và viết lại chúng mà không cần `useEffect`
> - Dùng được `useActionState`, `useOptimistic`, `useFormStatus` và `use()` của React 19
>
> **Bạn cần có trước:** Chương 6 (JavaScript) và Chương 7 (TypeScript). Node 22 trở lên đã cài.   **Thời gian ước lượng:** 180 phút

Ở cuối Chương 6, Đức viết một trang liệt kê đồ thất lạc bằng JavaScript thuần. Trang chạy được. Có ô tìm kiếm, có nút lọc theo hai loại "mất" và "nhặt được", có bộ đếm hiển thị số món đang khớp. Đức chạy thử, thấy đúng, và đóng máy đi ngủ với cảm giác đã xong.

Hôm sau bạn cùng lớp nhắn: bấm nút lọc "Nhặt được" rồi gõ vào ô tìm kiếm thì bộ đếm hiển thị sai. Đức mở file ra dò. Chỗ xử lý ô tìm kiếm có gọi hàm cập nhật danh sách, nhưng quên gọi hàm cập nhật bộ đếm. Đức thêm một dòng. Ba hôm sau lại có người báo: xoá một món xong thì nút lọc nhảy về trạng thái cũ. Lại thêm một dòng nữa. Đến lần thứ năm, file có bốn biến trạng thái nằm rải rác và mười ba chỗ sửa DOM — Document Object Model, cây các phần tử mà trình duyệt dựng từ HTML — và Đức không còn chắc mình đã cập nhật đủ mọi chỗ hay chưa.

Đây không phải lỗi của Đức. Đây là bản chất của cách viết đó. Khi bạn tự tay sửa DOM, mỗi lần dữ liệu đổi bạn phải nhớ *tất cả* những chỗ trên màn hình phụ thuộc vào dữ liệu ấy. Số cặp "dữ liệu — chỗ hiển thị" tăng nhanh hơn số tính năng, còn trí nhớ của con người thì không tăng.

React đưa ra một cách khác. Thay vì mô tả *từng bước sửa màn hình*, bạn mô tả *màn hình trông thế nào ứng với một bộ dữ liệu*. Khi dữ liệu đổi, React tự tính lại và tự sửa DOM. Đó là toàn bộ ý tưởng, và chương này sẽ đi tới tận đáy của nó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng một tấm bảng thông báo ở sảnh trường. Cách thứ nhất: mỗi khi có tin mới, bác bảo vệ phải nhớ gỡ tờ giấy cũ ở đúng chỗ, dán tờ mới vào, rồi sửa lại con số "tổng cộng 12 tin" ở góc bảng, rồi sửa lại tờ mục lục treo bên cạnh. Quên một bước là bảng sai. Cách thứ hai: bác chỉ cập nhật cuốn sổ gốc, và có một cái máy tự in lại toàn bộ tấm bảng theo cuốn sổ đó. Cách thứ hai là React.

---

## 8.1 Cùng một tính năng, viết hai lần

Cách nhanh nhất để hiểu React là nhìn cùng một tính năng viết theo hai kiểu. Tính năng ở đây rất nhỏ: một danh sách đồ, một ô tìm kiếm, và một dòng hiển thị số món đang khớp.

Bản viết bằng DOM tay trông như thế này.

```js
// src/legacy/list-vanilla.js — bản viết tay, giữ lại để so sánh
const items = [
  { id: "i1", title: "Bình nước Lock&Lock xanh", kind: "FOUND" },
  { id: "i2", title: "Thẻ học sinh lớp 10A3", kind: "LOST" },
  { id: "i3", title: "Ô gấp màu đen", kind: "FOUND" },
];

let keyword = "";

const listEl = document.querySelector("#list");
const countEl = document.querySelector("#count");
const inputEl = document.querySelector("#keyword");

function matched() {
  return items.filter((it) => it.title.toLowerCase().includes(keyword));
}

function renderList() {
  listEl.innerHTML = "";
  for (const it of matched()) {
    const li = document.createElement("li");
    li.textContent = it.title;
    listEl.appendChild(li);
  }
}

function renderCount() {
  countEl.textContent = `Có ${matched().length} món khớp`;
}

inputEl.addEventListener("input", (e) => {
  keyword = e.target.value.toLowerCase();
  renderList();
  renderCount();
});

renderList();
renderCount();
```

Đọc kỹ hai dòng cuối của hàm xử lý `input`. Chúng là chỗ hỏng. Người viết phải tự nhớ rằng khi `keyword` đổi thì có *hai* chỗ trên màn hình cần vẽ lại. Ngày mai thêm một dòng "Đang lọc theo từ khoá: ..." thì thành ba chỗ, và bạn phải quay lại đây thêm một lời gọi nữa. Bỏ sót một lần là giao diện lệch khỏi dữ liệu, mà kiểu lỗi đó thì không có thông báo lỗi nào cả — trang vẫn chạy, chỉ hiển thị sai.

Bản React của cùng tính năng đó:

```tsx
// src/components/item/ItemSearchDemo.tsx
"use client";

import { useState } from "react";

const items = [
  { id: "i1", title: "Bình nước Lock&Lock xanh", kind: "FOUND" },
  { id: "i2", title: "Thẻ học sinh lớp 10A3", kind: "LOST" },
  { id: "i3", title: "Ô gấp màu đen", kind: "FOUND" },
];

export function ItemSearchDemo() {
  const [keyword, setKeyword] = useState("");

  const matched = items.filter((it) =>
    it.title.toLowerCase().includes(keyword.toLowerCase()),
  );

  return (
    <div>
      <input
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder="Tìm theo tên món đồ"
      />
      <p>Có {matched.length} món khớp</p>
      <ul>
        {matched.map((it) => (
          <li key={it.id}>{it.title}</li>
        ))}
      </ul>
    </div>
  );
}
```

Không có `renderList`, không có `renderCount`, không có lời gọi nào phải nhớ. Bạn mô tả một lần: "với `keyword` này thì màn hình trông như thế này". Thêm một dòng hiển thị mới chỉ là thêm một dòng JSX; không có chỗ nào khác phải sửa theo.

Cái giá là bạn phải học một mô hình tư duy mới, và mô hình đó có vài chỗ phản trực giác. Phần còn lại của chương là để trả cái giá ấy.

> **ĐÁNH ĐỔI.** React không miễn phí. Bạn phải tải thêm thư viện về máy người dùng, phải chấp nhận một tầng trung gian giữa code của bạn và DOM, và phải học vài quy tắc không tự nhiên (`key`, quy tắc của hook, cách state cập nhật không đồng bộ). Với một trang tĩnh ba đoạn văn và một cái nút, React là thừa — HTML với vài dòng JavaScript gọn hơn nhiều. React bắt đầu có lãi khi số trạng thái trên màn hình đủ nhiều để bạn không nhớ hết. LostLink có feed, filter, form nhiều bước, thông báo realtime và bản đồ tương tác, nên nó nằm hẳn ở phía có lãi.

---

> **GÕ GÌ, GÕ Ở ĐÂU.** Chương này chưa dựng dự án thật — Chương 9 mới làm việc đó. Để thử code ở đây, cách nhanh nhất là mở terminal ở thư mục bạn muốn chứa dự án tạm rồi chạy `npm create vite@latest thu-react -- --template react-ts`, sau đó `cd thu-react` và `npm install`, cuối cùng `npm run dev`. Mọi file trong chương đặt theo đúng đường dẫn ghi ở dòng comment đầu mỗi khối code, tính từ thư mục gốc của dự án. Nếu bạn muốn bỏ qua bước này và đọc trước rồi gõ sau, cũng được — nhưng đừng bỏ qua ba hộp "Dừng lại và thử".

## 8.2 Component là một hàm trả về JSX

Một **component** — một mảnh giao diện tự chứa, dùng lại được — trong React là một hàm JavaScript bình thường. Hàm đó nhận vào một object dữ liệu và trả về mô tả của giao diện. Không có class, không có cú pháp riêng, không có gì phải học thêm ngoài chuyện *hàm này trả về JSX*.

Quy ước duy nhất bắt buộc: **tên component phải viết hoa chữ cái đầu.** Đây là quy ước, không phải chân lý kỹ thuật, nhưng React dựa vào nó để phân biệt `<div>` (thẻ HTML thật) với `<ItemCard>` (component của bạn). Viết `<itemCard />` thì React sẽ đi tìm một thẻ HTML tên `itemcard` và không tìm thấy gì.

Bắt đầu dựng ví dụ xuyên suốt của chương. LostLink hiển thị mỗi món đồ dưới dạng một thẻ: tiêu đề, loại (mất hay nhặt được), vị trí, thời điểm. Component đầu tiên chỉ chứa dữ liệu cứng, để tập trung vào cú pháp trước đã.

```tsx
// src/components/item/ItemCard.tsx
export function ItemCard() {
  return (
    <article className="item-card">
      <span className="item-card__badge">Nhặt được</span>
      <h3 className="item-card__title">Bình nước Lock&amp;Lock xanh</h3>
      <p className="item-card__meta">Hành lang tầng 2 · 12/03 lúc 15:20</p>
    </article>
  );
}
```

Component này chưa hữu ích vì nó luôn hiển thị đúng một món. Nhưng nó đã là một component hợp lệ: một hàm, trả về JSX, tên viết hoa, được `export` để file khác dùng lại.

Muốn dùng nó, một component khác gọi nó như gọi một thẻ:

```tsx
// src/components/item/ItemList.tsx
import { ItemCard } from "./ItemCard";

export function ItemList() {
  return (
    <section>
      <h2>Đồ mới đăng</h2>
      <ItemCard />
      <ItemCard />
      <ItemCard />
    </section>
  );
}
```

Ba thẻ giống hệt nhau, vì `ItemCard` chưa nhận dữ liệu từ bên ngoài. Mục 8.4 sẽ sửa chuyện đó.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink, mọi component hiển thị món đồ nằm ở `src/components/item/`, còn các primitive dùng chung như `Button`, `Card`, `Input` nằm ở `src/components/ui/`. Cách chia này không phải quy tắc của React — React không quan tâm bạn để file ở đâu — mà là quy ước của dự án: `ui/` chứa thứ không biết gì về nghiệp vụ, `item/` chứa thứ chỉ có nghĩa trong ngữ cảnh đồ thất lạc.

---

## 8.3 JSX trông giống HTML nhưng không phải HTML

Đoạn nằm giữa `return (` và `)` ở trên gọi là **JSX** — cú pháp cho phép viết cấu trúc giao diện ngay trong JavaScript. Trình duyệt không hiểu JSX. Trước khi chạy, một công cụ dịch nó thành lời gọi hàm JavaScript thuần. Dòng `<h3 className="t">Xin chào</h3>` trở thành đại khái `jsx("h3", { className: "t", children: "Xin chào" })`.

Bạn không cần nhớ dạng đã dịch. Nhưng nhớ *rằng nó là JavaScript* thì giải thích được gần hết những chỗ JSX khác HTML.

| Trong HTML | Trong JSX | Vì sao |
|---|---|---|
| `class="card"` | `className="card"` | `class` là từ khoá của JavaScript, không dùng làm tên thuộc tính object được |
| `for="email"` | `htmlFor="email"` | `for` cũng là từ khoá của JavaScript |
| `onclick="f()"` | `onClick={f}` | Tên sự kiện viết camelCase, và giá trị là một hàm thật chứ không phải chuỗi |
| `style="color:red"` | `style={{ color: "red" }}` | Giá trị là một object JavaScript, nên có hai lớp ngoặc nhọn |
| `<br>` | `<br />` | Mọi thẻ phải được đóng, kể cả thẻ rỗng |
| `tabindex` | `tabIndex` | Thuộc tính nhiều từ viết camelCase |
| Nhiều thẻ gốc cạnh nhau | Phải có **một** gốc duy nhất | Một hàm chỉ trả về được một giá trị |
| Text thuần | `{bieuThuc}` để nhúng giá trị | Cặp ngoặc nhọn mở một biểu thức JavaScript |

Ba dòng cuối bảng là ba chỗ người mới vấp nhiều nhất, nên nói kỹ từng dòng.

**Một gốc duy nhất.** Đoạn dưới đây không dịch được, vì hàm đang cố trả về hai thứ:

```tsx
// SAI — hai phần tử ở cấp cao nhất
return (
  <h3>Bình nước xanh</h3>
  <p>Hành lang tầng 2</p>
);
```

Cách sửa hiển nhiên là bọc vào một `<div>`. Nhưng thêm một `<div>` chỉ để làm vừa lòng React sẽ làm bẩn cấu trúc HTML và có khi phá vỡ layout CSS. React cho một thẻ rỗng gọi là **Fragment**, viết là `<>` và `</>`, không sinh ra phần tử nào trong DOM:

```tsx
// src/components/item/ItemHeading.tsx
export function ItemHeading() {
  return (
    <>
      <h3>Bình nước xanh</h3>
      <p>Hành lang tầng 2</p>
    </>
  );
}
```

**Ngoặc nhọn nhúng biểu thức.** Bên trong `{}` bạn viết được bất kỳ *biểu thức* JavaScript nào — thứ có giá trị. Viết được `{item.title}`, `{a + b}`, `{list.length}`, `{cond ? "A" : "B"}`. Không viết được `if`, `for`, `while`, vì chúng là *câu lệnh*, không có giá trị. Muốn rẽ nhánh trong JSX, dùng toán tử ba ngôi hoặc `&&`:

```tsx
// src/components/item/ItemBadge.tsx
type ItemBadgeProps = { kind: "LOST" | "FOUND"; isNew: boolean };

export function ItemBadge({ kind, isNew }: ItemBadgeProps) {
  return (
    <span>
      {kind === "LOST" ? "Đang tìm" : "Nhặt được"}
      {isNew && <em> · mới</em>}
    </span>
  );
}
```

**Một cái bẫy của `&&`.** Nếu vế trái là số `0`, React sẽ in ra chữ `0` chứ không in gì cả. Viết `{items.length && <p>Có đồ</p>}` mà danh sách rỗng thì trên màn hình hiện một số 0 lạc lõng. Cách viết an toàn là ép về boolean: `{items.length > 0 && <p>Có đồ</p>}`.

> **CHẾ ĐỘ HỎNG.** Lỗi `Objects are not valid as a React child (found: object with keys {id, title})` nghĩa là bạn nhúng thẳng một object vào JSX, kiểu `{item}` thay vì `{item.title}`. React biết in chuỗi, số, và mảng các phần tử; nó không biết in một object bất kỳ. Sửa theo thứ tự: tìm cặp `{}` trong đoạn JSX vừa sửa, kiểm tra giá trị bên trong bằng `console.log`, rồi thay bằng đúng field muốn hiện. Nếu thật sự muốn xem cả object lúc đang debug, dùng `{JSON.stringify(item)}`.

---

## 8.4 Props: dữ liệu đi từ ngoài vào

Một component không có `props` thì chỉ hiển thị được đúng một thứ. **Props** — dữ liệu component nhận từ nơi gọi nó — là tham số của hàm component, và trong React chúng luôn được gói thành một object duy nhất.

Trước hết định nghĩa type cho món đồ, đặt ở một chỗ dùng chung:

```ts
// src/types/item.ts
export type ItemKind = "LOST" | "FOUND";

export type ItemSummary = {
  id: string;
  kind: ItemKind;
  title: string;
  locationName: string | null;
  happenedAt: string;
  imageUrl: string | null;
};
```

Rồi cho `ItemCard` nhận một `ItemSummary`:

```tsx
// src/components/item/ItemCard.tsx
import type { ItemSummary } from "@/types/item";

type ItemCardProps = {
  item: ItemSummary;
  onSelect?: (id: string) => void;
};

export function ItemCard({ item, onSelect }: ItemCardProps) {
  return (
    <article className="item-card" onClick={() => onSelect?.(item.id)}>
      <span className="item-card__badge">
        {item.kind === "LOST" ? "Đang tìm" : "Nhặt được"}
      </span>
      <h3 className="item-card__title">{item.title}</h3>
      <p className="item-card__meta">
        {item.locationName ?? "Chưa rõ vị trí"} · {item.happenedAt}
      </p>
    </article>
  );
}
```

Dòng 4–7 khai báo type của props: một object có field `item` bắt buộc và field `onSelect` tuỳ chọn. Dấu `?` sau tên field nghĩa là nơi gọi có thể bỏ qua field đó. Dòng 9 dùng destructuring — tách các field của object ra thành biến rời — ngay ở danh sách tham số, nên trong thân hàm gọi thẳng `item` thay vì `props.item`. Dòng 11 gọi `onSelect?.(item.id)`: dấu `?.` bảo "nếu `onSelect` là `undefined` thì đừng gọi, cũng đừng báo lỗi".

Nơi dùng truyền dữ liệu vào giống như truyền thuộc tính HTML, nhưng giá trị nằm trong ngoặc nhọn khi nó không phải chuỗi:

```tsx
// src/components/item/ItemList.tsx
import type { ItemSummary } from "@/types/item";
import { ItemCard } from "./ItemCard";

const demoItems: ItemSummary[] = [
  {
    id: "i1",
    kind: "FOUND",
    title: "Bình nước Lock&Lock xanh",
    locationName: "Hành lang tầng 2",
    happenedAt: "12/03 15:20",
    imageUrl: null,
  },
  {
    id: "i2",
    kind: "LOST",
    title: "Thẻ học sinh lớp 10A3",
    locationName: "Sân bóng rổ",
    happenedAt: "12/03 07:45",
    imageUrl: null,
  },
];

export function ItemList() {
  return (
    <section>
      <h2>Đồ mới đăng</h2>
      {demoItems.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </section>
  );
}
```

**Props chỉ đọc.** Bên trong `ItemCard`, gán `item.title = "khác"` là sai — không phải vì TypeScript cấm (nó có cấm, nếu bạn khai `readonly`), mà vì component cha không biết gì về thay đổi đó và sẽ không vẽ lại. Dữ liệu trong React chảy một chiều: từ cha xuống con. Muốn con tác động ngược lên cha, cha truyền xuống một hàm — đúng như `onSelect` ở trên — và con gọi hàm đó.

**`children` là một prop đặc biệt.** Thứ bạn viết giữa thẻ mở và thẻ đóng của một component sẽ tới component đó qua prop tên `children`:

```tsx
// src/components/ui/Card.tsx
import type { ReactNode } from "react";

type CardProps = { title: string; children: ReactNode };

export function Card({ title, children }: CardProps) {
  return (
    <section className="card">
      <h3 className="card__title">{title}</h3>
      <div className="card__body">{children}</div>
    </section>
  );
}
```

Type `ReactNode` bao trùm mọi thứ React vẽ được: chuỗi, số, phần tử JSX, mảng của chúng, và `null`. Dùng `Card` như sau:

```tsx
<Card title="Thống kê tuần này">
  <p>Đã trả về chủ: 14 món</p>
</Card>
```

> **DỪNG LẠI VÀ THỬ.** Thêm vào `ItemSummary` một field `isUrgent: boolean`, rồi sửa `ItemCard` để khi `isUrgent` là `true` thì hiện thêm chữ "Cần gấp" cạnh badge. Đặt `isUrgent: true` cho món thứ nhất và `false` cho món thứ hai. Nếu TypeScript báo đỏ ở mảng `demoItems`, đó chính là nó đang làm đúng việc của mình: bạn thêm một field bắt buộc mà chưa điền đủ dữ liệu.

---

## 8.5 State: giao diện là một hàm của state

Đây là ý cốt lõi của cả chương, và nếu bạn chỉ nhớ được một câu từ Chương 8 thì hãy nhớ câu này: **giao diện là một hàm của state.**

**State** — dữ liệu có thể thay đổi mà một component tự giữ — khác props ở chỗ props do bên ngoài đưa vào, còn state do chính component sở hữu và tự sửa. Khi state đổi, React chạy lại hàm component, so kết quả mới với kết quả cũ, rồi sửa đúng những chỗ khác nhau trên DOM.

Khai báo state bằng hook `useState`:

```tsx
// src/components/item/ItemFilter.tsx
"use client";

import { useState } from "react";
import type { ItemKind } from "@/types/item";

export function ItemFilter() {
  const [kind, setKind] = useState<ItemKind | "ALL">("ALL");

  return (
    <div className="item-filter">
      <button onClick={() => setKind("ALL")} aria-pressed={kind === "ALL"}>
        Tất cả
      </button>
      <button onClick={() => setKind("LOST")} aria-pressed={kind === "LOST"}>
        Đang tìm
      </button>
      <button onClick={() => setKind("FOUND")} aria-pressed={kind === "FOUND"}>
        Nhặt được
      </button>
    </div>
  );
}
```

`useState("ALL")` trả về một mảng hai phần tử: giá trị hiện tại, và hàm để đổi giá trị đó. Cú pháp `const [kind, setKind] = ...` là array destructuring, nên hai cái tên là do bạn đặt — nhưng quy ước `x` và `setX` phổ biến tới mức đi ngược lại chỉ gây khó cho người đọc code của bạn sau này.

Phần `<ItemKind | "ALL">` sau `useState` là **type argument**, nói cho TypeScript biết state này chứa gì. Không có nó, TypeScript nhìn giá trị khởi tạo `"ALL"` rồi suy ra type là `string`, và `setKind("bậy bạ")` sẽ lọt qua.

**Hai điều phản trực giác về state.** Thứ nhất, gọi `setKind("LOST")` *không* đổi giá trị biến `kind` ngay lập tức. Đoạn này in ra `"ALL"` chứ không phải `"LOST"`:

```tsx
function handleClick() {
  setKind("LOST");
  console.log(kind); // vẫn là "ALL"
}
```

Lý do: `kind` là một hằng số được tạo ra ở *lần chạy hiện tại* của hàm component. Gọi `setKind` là đặt lịch cho một lần chạy *tiếp theo*, và ở lần chạy đó `kind` sẽ là một hằng số mới mang giá trị `"LOST"`. Đây không phải bug, đây là hệ quả trực tiếp của mô hình "giao diện là một hàm của state".

Thứ hai, khi giá trị mới phụ thuộc giá trị cũ, hãy truyền một hàm thay vì một giá trị:

```tsx
setCount(count + 1);          // dựa trên ảnh chụp cũ — sai khi gọi liên tiếp
setCount((prev) => prev + 1); // dựa trên giá trị mới nhất — luôn đúng
```

Gọi dòng đầu ba lần liên tiếp trong cùng một hàm xử lý thì kết quả tăng 1, không phải 3, vì cả ba lần đều đọc cùng một `count` cũ. Dòng thứ hai tăng đủ 3.

**React so sánh state bằng danh tính, không bằng nội dung.** Sửa một mảng hay object tại chỗ rồi gọi hàm set với chính nó thì React thấy "vẫn là object cũ" và bỏ qua:

```tsx
// SAI — sửa tại chỗ, React không thấy gì thay đổi
items.push(newItem);
setItems(items);

// ĐÚNG — tạo mảng mới
setItems([...items, newItem]);
```

Quy tắc rút ra: **coi mọi state là bất biến.** Muốn thêm thì trải mảng cũ ra rồi thêm; muốn sửa một phần tử thì `map` sang mảng mới; muốn xoá thì `filter`.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Giống như bạn không tẩy xoá trên bản gốc của một tờ đơn đã nộp. Bạn photo ra một bản mới, sửa trên bản mới, rồi nộp bản mới đè lên bản cũ. Cách làm ấy có vẻ tốn giấy, nhưng đổi lại người xử lý nhận ra "có tờ mới rồi" chỉ bằng cách nhìn xem tờ đang cầm có phải tờ cũ hay không, mà không phải đọc lại từng dòng.

---

## 8.6 Re-render thật sự nghĩa là gì

Nhiều người mới hình dung "re-render" là React xoá cả trang rồi vẽ lại. Không phải, và hiểu sai chỗ này dẫn tới việc lo sợ hiệu năng ở những nơi không có vấn đề gì.

Một lần re-render gồm ba giai đoạn. **Render** là React gọi lại hàm component của bạn và thu về một mô tả giao diện mới — thuần JavaScript, chưa đụng tới DOM. **Reconcile** là React so mô tả mới với mô tả cũ để tìm ra khác biệt. **Commit** là React sửa đúng những chỗ khác nhau đó trên DOM thật.

Trong ví dụ ô tìm kiếm ở mục 8.1, gõ thêm một ký tự khiến hàm component chạy lại, danh sách được `filter` lại, mô tả mới được dựng lại. Nhưng nếu kết quả lọc không đổi thì ở bước commit React không đụng tới một dòng nào trong DOM. Gọi lại một hàm JavaScript thì rẻ; sửa DOM mới đắt. React đánh đổi cái rẻ để tránh cái đắt.

Một component re-render trong ba trường hợp: state của chính nó đổi, props nó nhận đổi, hoặc component cha của nó re-render. Trường hợp thứ ba làm nhiều người bất ngờ — cha chạy lại thì con cũng chạy lại, kể cả khi props của con y hệt lần trước.

Với React 19 kèm **React Compiler** — công cụ tự chèn cơ chế ghi nhớ vào code lúc dựng — chuyện này gần như không còn là vấn đề. Compiler phân tích component và tự bỏ qua những phần tính lại vô ích. Đó là lý do chương này gần như không nói tới `memo`, và mục 8.10 sẽ giải thích rõ khi nào ba công cụ tối ưu thủ công còn cần thiết.

> **ĐÁNH ĐỔI.** React Compiler chỉ hoạt động đúng khi component của bạn tuân thủ quy tắc: không sửa props, không sửa state tại chỗ, không đọc hay ghi biến bên ngoài trong lúc render. Nếu code vi phạm, compiler bỏ qua component đó thay vì tối ưu sai — an toàn, nhưng bạn mất phần lợi. Cái giá của việc được tự động hoá là phải viết code có kỷ luật hơn, và ESLint plugin của React sẽ nhắc bạn ở những chỗ vi phạm.

---

## 8.7 Render một danh sách, và vì sao `key` không phải chuyện nhỏ

Vẽ danh sách trong React là dùng `map` để biến mảng dữ liệu thành mảng phần tử JSX. Bạn đã thấy cách viết ở mục 8.4. Phần chưa giải thích là thuộc tính `key`.

React cần một cách nhận ra "phần tử thứ ba của lần render này chính là phần tử thứ ba của lần trước, hay là một phần tử hoàn toàn khác". Nếu không nhận ra, nó không biết nên sửa DOM cũ hay dựng DOM mới. `key` là câu trả lời bạn đưa cho React: một chuỗi ổn định, duy nhất trong phạm vi danh sách đó, gắn liền với *dữ liệu* chứ không gắn với vị trí.

Đây là chỗ index của mảng thất bại. Xét danh sách hai món, mỗi món có một ô input để người dùng ghi chú:

```tsx
// SAI — dùng index làm key
{items.map((item, i) => (
  <ItemRowWithNote key={i} item={item} />
))}
```

Người dùng đang gõ dở ghi chú ở dòng thứ hai. Lúc đó có một món mới được thêm vào *đầu* danh sách. Sau khi thêm, món cũ ở vị trí 0 chuyển sang vị trí 1, món ở vị trí 1 chuyển sang 2. Nhưng `key` của chúng lần lượt vẫn là 0, 1, 2 — vì key là index, mà index thì gắn với chỗ ngồi chứ không gắn với người ngồi. React nhìn vào và kết luận: "phần tử key=1 vẫn là phần tử key=1, chỉ có dữ liệu bên trong đổi". Nó giữ nguyên DOM cũ, giữ nguyên state nội bộ của ô input, và ghi chú người dùng đang gõ dở bây giờ nằm ở dòng của một món đồ khác.

Không có thông báo lỗi. Không có màn hình đỏ. Chỉ có dữ liệu sai chỗ, và nó chỉ xuất hiện khi danh sách bị chèn hoặc sắp xếp lại — nghĩa là thường không xuất hiện lúc bạn test, mà xuất hiện lúc có người dùng thật.

Dùng `key={item.id}` thì React thấy ngay: key `i2` trước ở vị trí 0, giờ ở vị trí 1, nội dung không đổi — chỉ cần dịch chuyển DOM node đó xuống, giữ nguyên state của nó. Đúng như người dùng mong đợi.

| Chọn key thế nào | Đánh giá |
|---|---|
| `id` lấy từ database | Tốt nhất — ổn định qua mọi lần render và mọi lần tải lại trang |
| Một field thật sự unique như `slug`, `code` | Dùng được, miễn là chắc chắn không trùng |
| `crypto.randomUUID()` gọi ngay trong `map` | Rất tệ — mỗi lần render sinh key mới, React dựng lại toàn bộ DOM |
| `index` | Chỉ chấp nhận được khi danh sách không bao giờ đổi thứ tự, không thêm, không xoá, và phần tử không giữ state |

> **CHẾ ĐỘ HỎNG.** Cảnh báo `Warning: Each child in a list should have a unique "key" prop` trong console không phải chuyện làm phiền để bỏ qua. Nó nghĩa là React đang phải tự đoán, và ở lần đầu danh sách bị sắp xếp lại, giao diện sẽ sai theo kiểu rất khó dò. Sửa theo thứ tự: tìm mọi lời gọi `.map` trả về JSX trong component vừa sửa, thêm `key` lấy từ một field ổn định của dữ liệu; nếu dữ liệu chưa có field nào ổn định, hãy sinh `id` ở chỗ tạo dữ liệu chứ đừng sinh trong lúc render.

---

## 8.8 Form: controlled hay uncontrolled

Một ô input HTML tự nó đã giữ giá trị người dùng gõ. Câu hỏi là: giá trị "thật" nằm ở đâu — trong DOM, hay trong state React? Hai câu trả lời cho hai kiểu form.

**Uncontrolled** để giá trị nằm trong DOM. React không biết người dùng đang gõ gì cho tới lúc bạn hỏi:

```tsx
// src/components/item/QuickSearchUncontrolled.tsx
"use client";

import { useRef } from "react";

export function QuickSearchUncontrolled() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    console.log("Từ khoá:", inputRef.current?.value);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input ref={inputRef} name="keyword" defaultValue="" />
      <button type="submit">Tìm</button>
    </form>
  );
}
```

**Controlled** để giá trị nằm trong state React, và ô input chỉ hiển thị lại state đó:

```tsx
// src/components/item/QuickSearchControlled.tsx
"use client";

import { useState } from "react";

export function QuickSearchControlled() {
  const [keyword, setKeyword] = useState("");
  const tooShort = keyword.length > 0 && keyword.length < 3;

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <input value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      {tooShort && <p role="alert">Nhập ít nhất 3 ký tự</p>}
      <button type="submit" disabled={tooShort}>
        Tìm
      </button>
    </form>
  );
}
```

Khác biệt thực dụng nằm ở một câu hỏi: bạn có cần *phản ứng theo từng ký tự* không? Dòng cảnh báo "Nhập ít nhất 3 ký tự" và nút bị vô hiệu hoá theo độ dài chỉ làm được với controlled, vì chỉ controlled mới đưa giá trị vào state để phần còn lại của giao diện đọc được.

| Tình huống | Chọn |
|---|---|
| Validate hiện ngay khi gõ, gợi ý tìm kiếm, đếm ký tự còn lại | Controlled |
| Một field phụ thuộc field khác (chọn toà nhà rồi mới hiện danh sách phòng) | Controlled |
| Form dài, chỉ cần dữ liệu lúc bấm gửi | Uncontrolled |
| Ô chọn file (`<input type="file">`) | Bắt buộc uncontrolled — trình duyệt không cho gán giá trị |

Từ React 19, uncontrolled còn được thêm một lợi thế: form gửi thẳng tới một Server Action mà không cần một dòng JavaScript nào ở phía client. Mục 8.13 và Chương 9 sẽ dùng đúng cách đó cho form báo mất đồ của LostLink.

> **CHẾ ĐỘ HỎNG.** `Warning: A component is changing an uncontrolled input to be controlled` xuất hiện khi bạn khởi tạo state là `undefined` rồi sau đó gán chuỗi vào. Ô input ban đầu không có `value` (uncontrolled), sau đó có (controlled), và React không xử lý được cú chuyển ấy. Sửa bằng cách luôn khởi tạo state chuỗi bằng `useState("")` chứ không phải `useState()`, và với dữ liệu từ server thì viết `useState(data.title ?? "")`.

---

## 8.9 `useEffect` là để đồng bộ, không phải để mô tả vòng đời

Đây là hook bị dùng sai nhiều nhất, và nguyên nhân nằm ở tài liệu cũ. Nhiều bài viết dạy `useEffect` như bản thay thế cho `componentDidMount` và `componentDidUpdate` của React đời class, khiến người đọc hình dung nó là "chỗ để chạy code sau khi render". Cách hình dung ấy dẫn thẳng tới ba lỗi ở dưới.

Cách hình dung đúng: `useEffect` dùng để **đồng bộ component với một hệ thống nằm ngoài React**. Ngoài React nghĩa là gì? Là những thứ React không quản: một kết nối SSE — Server-Sent Events, kênh để server đẩy dữ liệu về trình duyệt — một `setInterval`, một sự kiện gắn vào `window`, một thư viện bản đồ tự vẽ lên canvas, hay tiêu đề tab trình duyệt. Nếu thứ bạn định làm không nằm ngoài React, gần như chắc chắn bạn không cần `useEffect`.

Một effect đúng chuẩn có ba phần: thân hàm làm việc kết nối, hàm trả về để dọn dẹp, và mảng dependency liệt kê mọi giá trị mà effect đọc.

```tsx
// src/hooks/useItemStream.ts
"use client";

import { useEffect, useState } from "react";
import type { ItemSummary } from "@/types/item";

export function useItemStream(locationId: string) {
  const [latest, setLatest] = useState<ItemSummary | null>(null);

  useEffect(() => {
    const source = new EventSource(`/api/stream/items?location=${locationId}`);

    source.onmessage = (event) => {
      setLatest(JSON.parse(event.data) as ItemSummary);
    };

    return () => source.close();
  }, [locationId]);

  return latest;
}
```

Dòng 11 mở kết nối. Dòng 13–15 xử lý mỗi tin nhắn tới. Dòng 17 trả về hàm dọn dẹp — React gọi hàm này khi component bị gỡ khỏi màn hình, và cũng gọi trước mỗi lần chạy lại effect. Dòng 18 khai `[locationId]`: effect phụ thuộc `locationId`, nên khi người dùng đổi vị trí, React đóng kết nối cũ rồi mở kết nối mới. Thiếu hàm dọn dẹp, mỗi lần đổi vị trí sẽ để lại một kết nối treo, và sau mười lần bạn có mười kết nối cùng đẩy dữ liệu về.

Bây giờ tới ba lỗi phổ biến.

**Lỗi thứ nhất: dùng `useEffect` để tính giá trị dẫn xuất.** Đây là lỗi hay gặp nhất.

```tsx
// SAI
const [items, setItems] = useState<ItemSummary[]>([]);
const [keyword, setKeyword] = useState("");
const [matched, setMatched] = useState<ItemSummary[]>([]);

useEffect(() => {
  setMatched(items.filter((it) => it.title.includes(keyword)));
}, [items, keyword]);
```

Đoạn này chạy được, nhưng nó bắt React render hai lần cho mỗi ký tự người dùng gõ: lần một với `matched` cũ, rồi effect chạy, gọi `setMatched`, gây lần render thứ hai. Giữa hai lần đó có một khoảnh khắc giao diện hiển thị kết quả cũ. Với danh sách dài, người dùng nhìn thấy nó nhấp nháy.

`matched` không phải state. Nó là thứ *tính được* từ `items` và `keyword`. Viết thẳng:

```tsx
// ĐÚNG
const matched = items.filter((it) => it.title.includes(keyword));
```

Phép thử: nếu một state luôn được tính lại từ state khác và không bao giờ được đặt từ chỗ nào khác, nó không nên là state.

**Lỗi thứ hai: dùng `useEffect` để phản ứng với một hành động của người dùng.**

```tsx
// SAI
const [submitted, setSubmitted] = useState(false);

useEffect(() => {
  if (submitted) {
    toast.success("Đã đăng tin");
    setSubmitted(false);
  }
}, [submitted]);
```

Người viết muốn "sau khi gửi form thì hiện thông báo". Nhưng "sau khi gửi form" là một *sự kiện*, và chỗ xử lý sự kiện là hàm xử lý sự kiện, không phải effect. Đoạn trên tạo ra một biến state chỉ tồn tại để làm tín hiệu, và biến đó lại gây thêm một vòng render nữa. Viết thẳng trong hàm xử lý:

```tsx
// ĐÚNG
async function handleSubmit(formData: FormData) {
  await createItem(formData);
  toast.success("Đã đăng tin");
}
```

Phép thử: `useEffect` trả lời câu hỏi "trạng thái này *đang* là gì". Hàm xử lý sự kiện trả lời "người dùng *vừa* làm gì". Nếu bạn mô tả được logic bằng chữ "vừa", nó không thuộc về effect.

**Lỗi thứ ba: bỏ dependency ra khỏi mảng để tránh vòng lặp vô hạn.**

```tsx
// SAI
useEffect(() => {
  loadItems(filters).then(setItems);
}, []); // cố tình bỏ filters vì để vào thì chạy liên tục
```

Bỏ `filters` khỏi mảng làm effect ngừng chạy lại khi filter đổi, nên danh sách hiển thị vĩnh viễn kết quả của filter đầu tiên. Đây là kiểu sửa che triệu chứng. Nguyên nhân thật thường là `filters` được tạo mới ở mỗi lần render — một object literal viết ngay trong thân component — nên React thấy nó "khác" ở mỗi lần. Cách sửa đúng là làm cho `filters` ổn định: nâng nó lên thành state, hoặc rút các field nguyên thuỷ ra làm dependency (`[filters.kind, filters.category]`), hoặc tốt hơn cả trong LostLink là để Server Component ở Chương 9 lấy dữ liệu, thay vì lấy trong effect.

> **DỪNG LẠI VÀ THỬ.** Mở lại `ItemSearchDemo` ở mục 8.1. Thêm cố tình một `useEffect` tính `matched` theo kiểu lỗi thứ nhất, mở DevTools tab Console rồi đặt `console.log("render")` ở đầu component. Gõ ba ký tự và đếm số dòng log. Sau đó bỏ effect đi, tính thẳng, đếm lại. Con số chênh nhau chính là cái giá bạn vừa tiết kiệm được.

---

## 8.10 `useRef`, `useMemo`, `useCallback` — và khi nào chúng thừa

Ba hook này hay bị rắc lên khắp nơi vì nghe có vẻ "chuyên nghiệp". Trong React 19 với React Compiler, hai cái sau hiếm khi cần tới. Cái đầu thì vẫn cần, nhưng cho một việc rất cụ thể.

**`useRef` giữ một giá trị qua các lần render mà không gây re-render.** Hai công dụng chính. Thứ nhất, cầm lấy một DOM node thật để gọi phương thức của trình duyệt lên nó:

```tsx
// src/components/item/PhotoInput.tsx
"use client";

import { useRef } from "react";

export function PhotoInput() {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*" hidden />
      <button type="button" onClick={() => fileRef.current?.click()}>
        Chọn ảnh món đồ
      </button>
    </>
  );
}
```

Thứ hai, nhớ một giá trị kỹ thuật mà giao diện không hiển thị — id của một `setTimeout` để huỷ nó về sau, hoặc lần cuối người dùng gõ để chống rung.

Điểm phân biệt với state rất rõ: đổi `ref.current` thì màn hình *không* vẽ lại. Nếu giá trị có xuất hiện trên màn hình, nó phải là state. Nếu nó chỉ là công cụ hậu trường, nó là ref.

Một thay đổi đáng chú ý của React 19: **`ref` bây giờ là một prop bình thường.** Trước đây, muốn component của bạn nhận `ref` từ bên ngoài thì phải bọc trong `forwardRef`. Bây giờ chỉ cần khai nó trong type của props:

```tsx
// src/components/ui/Input.tsx
import type { ComponentPropsWithRef } from "react";

type InputProps = ComponentPropsWithRef<"input"> & { invalid?: boolean };

export function Input({ invalid, ...rest }: InputProps) {
  return <input {...rest} aria-invalid={invalid} className="ui-input" />;
}
```

Thứ `{...rest}` là spread: mọi prop còn lại — kể cả `ref`, `name`, `placeholder`, `onChange` — được chuyển thẳng xuống thẻ `<input>`. Code cũ dùng `forwardRef` vẫn chạy, nhưng viết mới thì không cần nữa.

**`useMemo` ghi nhớ kết quả một phép tính. `useCallback` ghi nhớ chính một hàm.** Cả hai tồn tại để tránh tính lại thứ đắt tiền, hoặc để giữ nguyên danh tính một giá trị giữa các lần render.

Câu hỏi thật là: bạn có cần chúng không? Trong dự án React 19 đã bật Compiler, câu trả lời phần lớn là không. Compiler đọc code của bạn và tự chèn phần ghi nhớ ở chỗ nó có ích, kể cả những chỗ bạn không nghĩ ra. Viết tay `useMemo` khắp nơi lúc này chỉ làm code khó đọc, và mỗi `useMemo` cũng có chi phí riêng của nó.

Ba trường hợp còn lại đáng viết tay:

| Trường hợp | Vì sao Compiler không lo hộ |
|---|---|
| Phép tính thật sự nặng, ví dụ chấm điểm matching cho vài nghìn item ngay trong trình duyệt | Compiler ghi nhớ theo dependency, nhưng bạn có thể muốn kiểm soát chính xác cái gì được ghi nhớ |
| Giá trị được truyền vào `value` của một Context và Context đó có rất nhiều consumer | Danh tính của object ảnh hưởng tới toàn bộ cây bên dưới, nên đáng viết rõ ra |
| Dependency của một `useEffect` mà bạn không tách được thành field nguyên thuỷ | Effect nằm ngoài phạm vi Compiler xử lý được |

> **ĐÁNH ĐỔI.** Tối ưu sớm ở đây có giá rất cụ thể: mỗi `useMemo` là một dòng thừa để đọc, một mảng dependency nữa để giữ đúng, và một chỗ nữa để sai. Quy trình lành mạnh là viết code thẳng trước, đo bằng React DevTools Profiler khi thấy chậm, rồi mới thêm ghi nhớ đúng chỗ đã đo. Đo trước, sửa sau — không làm ngược lại.

---

## 8.11 Context và composition: hai cách trị prop drilling

**Prop drilling** — truyền một prop qua nhiều tầng component chỉ để đưa nó xuống tầng dưới cùng — là triệu chứng thường gặp khi cây component sâu dần. Trong LostLink, thông tin người đăng nhập hiện tại cần cho header, cho nút "Đây là đồ của tôi" ở `ItemCard`, và cho khu admin. Truyền tay qua bốn tầng là bốn chỗ để quên.

**Context** là kênh cho phép một component ở trên cung cấp giá trị, và bất kỳ component nào bên dưới đọc thẳng, bỏ qua các tầng ở giữa.

```tsx
// src/components/layout/SessionContext.tsx
"use client";

import { createContext, useContext, type ReactNode } from "react";

export type CurrentUser = {
  id: string;
  displayName: string;
  role: "STUDENT" | "TEACHER" | "SUPERVISOR" | "ADMIN";
};

const SessionContext = createContext<CurrentUser | null>(null);

export function SessionProvider({
  user,
  children,
}: {
  user: CurrentUser | null;
  children: ReactNode;
}) {
  return (
    <SessionContext value={user}>{children}</SessionContext>
  );
}

export function useCurrentUser() {
  return useContext(SessionContext);
}
```

Dòng 12 tạo context với giá trị mặc định `null`. Dòng 22 dùng một tiện ích của React 19: `<SessionContext>` được dùng thẳng làm provider, không cần viết `<SessionContext.Provider>` như trước. Dòng 26–28 gói `useContext` vào một hook riêng — quy ước tốt, vì nơi dùng chỉ cần biết `useCurrentUser()` mà không phải import context object.

Nơi dùng gọn hẳn:

```tsx
// src/components/item/ClaimButton.tsx
"use client";

import { useCurrentUser } from "@/components/layout/SessionContext";

export function ClaimButton({ itemId }: { itemId: string }) {
  const user = useCurrentUser();
  if (!user) return <a href="/dang-nhap">Đăng nhập để nhận lại</a>;
  return <button type="button">Đây là đồ của tôi</button>;
}
```

Nhưng Context không phải câu trả lời cho mọi trường hợp prop drilling, và đây là chỗ nhiều người dùng quá tay. Context tạo ra một phụ thuộc vô hình: nhìn vào `ClaimButton` bạn không biết nó cần gì cho tới khi đọc thân hàm, và tách nó ra dùng ở chỗ khác thì nó im lặng nhận `null`.

Cách thứ hai thường tốt hơn là **composition** — thay vì truyền dữ liệu xuống, hãy truyền *thành phần đã dựng sẵn* xuống qua `children`. So sánh hai cách viết cùng một layout:

```tsx
// Cách 1 — truyền dữ liệu xuống ba tầng
<PageShell user={user}>
  <Sidebar user={user} />
</PageShell>

// Cách 2 — dựng sẵn ở tầng trên, truyền phần tử xuống
<PageShell sidebar={<Sidebar user={user} />}>
  <Feed />
</PageShell>
```

Ở cách 2, `PageShell` không biết gì về `user` và cũng không cần biết. Nó chỉ nhận một chỗ để đặt sidebar vào. Số tầng phải "biết" về `user` giảm từ ba xuống một.

Quy tắc chọn: nếu dữ liệu chỉ đi qua hai hoặc ba tầng, hãy thử composition trước. Dùng Context cho những thứ thật sự mang tính toàn cục và ổn định — người dùng hiện tại, theme sáng tối, ngôn ngữ giao diện.

> **TỪ HỆ THỐNG THẬT.** LostLink có ba context ở `src/components/layout/`: session, theme (dark mode), và locale (vi/en). Ba thứ này thoả cả hai tiêu chí: mọi trang đều cần, và giá trị của chúng hiếm khi đổi. Dữ liệu của một item thì không bao giờ đi qua Context — nó được Server Component lấy từ database rồi truyền xuống bằng props, đúng như Chương 9 sẽ trình bày.

---

## 8.12 Error boundary: một lỗi không được làm trắng cả trang

Khi một component ném exception trong lúc render, React mặc định gỡ toàn bộ cây khỏi màn hình. Người dùng thấy một trang trắng. Lựa chọn đó nghe có vẻ hà khắc, nhưng có lý: một giao diện hiển thị sai dữ liệu còn nguy hiểm hơn một giao diện trống.

**Error boundary** là một component bắt lỗi của cây bên dưới nó và hiển thị giao diện dự phòng thay vì để lỗi lan lên trên. Đây là chỗ duy nhất trong React hiện đại còn cần cú pháp class, vì hai phương thức bắt lỗi chưa có bản hook tương đương:

```tsx
// src/components/layout/ErrorBoundary.tsx
"use client";

import { Component, type ReactNode } from "react";

type Props = { fallback: ReactNode; children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("[ErrorBoundary]", error);
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}
```

Dòng 12–14 chạy khi có lỗi và đổi state sang `hasError`. Dòng 16–18 là chỗ gửi lỗi đi nơi khác — trong LostLink là ghi vào log server. Dòng 21 quyết định hiển thị fallback hay nội dung thật.

Bọc quanh phần có rủi ro, không bọc quanh cả ứng dụng:

```tsx
<ErrorBoundary fallback={<p>Không tải được bản đồ trường. Thử lại sau.</p>}>
  <SchoolMap />
</ErrorBoundary>
```

Đặt boundary đúng chỗ là một quyết định thiết kế. Bọc quanh `<SchoolMap />` nghĩa là bản đồ hỏng thì phần còn lại của trang vẫn dùng được. Bọc quanh cả trang nghĩa là một lỗi nhỏ ở góc màn hình cũng xoá hết mọi thứ.

Có hai loại lỗi error boundary **không** bắt được: lỗi trong hàm xử lý sự kiện, và lỗi trong `Promise` không được `await`. Chúng xảy ra ngoài lúc render, nên phải xử lý bằng `try/catch` bình thường tại chỗ. Chương 9 sẽ cho thấy Next.js gói sẵn cơ chế này thành file `error.tsx`, để bạn không phải tự viết class trong phần lớn trường hợp.

---

## 8.13 React 19: Actions, `useActionState`, `useOptimistic`, `useFormStatus`, `use()`

Nhóm tính năng này ra đời để giải quyết một việc lặp đi lặp lại trong mọi ứng dụng: gửi dữ liệu lên server, chờ, xử lý lỗi, hiển thị trạng thái đang gửi. Trước React 19, mỗi form phải tự viết ba biến state cho ba việc đó.

**Action** là một hàm async được truyền thẳng vào thuộc tính `action` của `<form>`. React tự gọi nó với `FormData` của form, tự đánh dấu giai đoạn đang chạy, và tự reset form khi xong.

**`useActionState`** bọc một action lại và trả về trạng thái kèm theo. Đây là công cụ chính cho form của LostLink:

```tsx
// src/components/item/ReportLostForm.tsx
"use client";

import { useActionState } from "react";
import { createLostItem, type CreateItemState } from "@/server/actions/item";

const initialState: CreateItemState = { ok: false, error: null, fieldErrors: {} };

export function ReportLostForm() {
  const [state, formAction, isPending] = useActionState(
    createLostItem,
    initialState,
  );

  return (
    <form action={formAction}>
      <label htmlFor="title">Tên món đồ</label>
      <input id="title" name="title" required />
      {state.fieldErrors.title && (
        <p role="alert">{state.fieldErrors.title}</p>
      )}

      <label htmlFor="description">Mô tả chi tiết</label>
      <textarea id="description" name="description" rows={4} />

      <button type="submit" disabled={isPending}>
        {isPending ? "Đang gửi..." : "Đăng tin báo mất"}
      </button>

      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

Dòng 10–13 nhận ba thứ: `state` là giá trị action trả về ở lần chạy gần nhất, `formAction` là hàm để gắn vào form, `isPending` là `true` trong lúc action đang chạy. Dòng 16 gắn action vào form — không có `onSubmit`, không có `preventDefault`, không có `fetch`. Dòng 19–21 hiển thị lỗi theo từng field mà server trả về. Dòng 26–28 dùng `isPending` để vô hiệu hoá nút và đổi chữ, việc trước đây phải tự quản bằng một state riêng.

Chữ ký của action mà `useActionState` cần có hai tham số: state trước đó, rồi `FormData`.

```ts
// src/server/actions/item.ts
"use server";

export type CreateItemState = {
  ok: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
};

export async function createLostItem(
  _prev: CreateItemState,
  formData: FormData,
): Promise<CreateItemState> {
  const title = String(formData.get("title") ?? "").trim();
  if (title.length < 3) {
    return {
      ok: false,
      error: null,
      fieldErrors: { title: "Tên món đồ cần ít nhất 3 ký tự" },
    };
  }
  // ... ghi vào database, phần này Chương 10 và Chương 21 sẽ viết đủ
  return { ok: true, error: null, fieldErrors: {} };
}
```

**`useFormStatus`** đọc trạng thái của form gần nhất phía trên nó trong cây. Công dụng là viết một nút gửi dùng lại được, không cần nhận `isPending` qua props:

```tsx
// src/components/ui/SubmitButton.tsx
"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Đang gửi..." : children}
    </button>
  );
}
```

Ràng buộc quan trọng: `useFormStatus` chỉ đọc được form là **cha** của component gọi nó. Đặt nó trong chính component chứa `<form>` thì `pending` luôn là `false` — một lỗi rất khó đoán nếu không biết trước quy tắc này. Chú ý cả chỗ import: hook này thuộc `react-dom`, không thuộc `react`.

**`useOptimistic`** hiển thị kết quả *trước khi* server trả lời, rồi tự sửa lại nếu thực tế khác. Trong LostLink, nút "Tôi đã thấy món này" nên phản hồi tức thì thay vì đứng chờ một vòng mạng:

```tsx
// src/components/item/SeenButton.tsx
"use client";

import { useOptimistic, startTransition } from "react";
import { markSeen } from "@/server/actions/item";

export function SeenButton({ itemId, seenCount }: { itemId: string; seenCount: number }) {
  const [optimisticCount, addOptimistic] = useOptimistic(
    seenCount,
    (current: number, delta: number) => current + delta,
  );

  return (
    <button
      type="button"
      onClick={() => {
        startTransition(async () => {
          addOptimistic(1);
          await markSeen(itemId);
        });
      }}
    >
      Đã thấy ({optimisticCount})
    </button>
  );
}
```

Dòng 8–11 khai báo: giá trị thật là `seenCount`, và cách áp một thay đổi tạm thời là cộng thêm `delta`. Dòng 18 tăng số ngay lập tức trên màn hình. Dòng 19 mới thật sự gọi server. Nếu server thất bại, React tự bỏ giá trị lạc quan và trả về `seenCount` cũ — bạn không phải viết code hoàn tác.

> **ĐÁNH ĐỔI.** Cập nhật lạc quan mua sự phản hồi tức thì bằng nguy cơ hiển thị sai trong khoảnh khắc. Nó phù hợp với hành động gần như chắc chắn thành công và ít hậu quả: thả tim, đánh dấu đã đọc, tăng bộ đếm. Nó không phù hợp với thanh toán, với bước "duyệt trả đồ cho học sinh", hay bất cứ việc gì mà người dùng sẽ hành động dựa trên kết quả hiển thị. Với những việc đó, để người dùng chờ và thấy kết quả thật là lựa chọn đúng.

**`use()`** đọc một giá trị chưa sẵn sàng — một Promise hoặc một Context — và khác mọi hook khác ở chỗ nó gọi được trong nhánh `if`. Khi tham số là Promise chưa xong, component tạm dừng và `<Suspense>` gần nhất hiển thị fallback:

```tsx
// src/components/item/MatchSuggestions.tsx
"use client";

import { use } from "react";
import type { ItemSummary } from "@/types/item";

export function MatchSuggestions({
  suggestionsPromise,
}: {
  suggestionsPromise: Promise<ItemSummary[]>;
}) {
  const suggestions = use(suggestionsPromise);

  if (suggestions.length === 0) return <p>Chưa có gợi ý ghép nối nào.</p>;
  return (
    <ul>
      {suggestions.map((s) => (
        <li key={s.id}>{s.title}</li>
      ))}
    </ul>
  );
}
```

Mẫu dùng phổ biến nhất là Server Component bắt đầu một truy vấn rồi truyền Promise chưa `await` xuống Client Component, để phần còn lại của trang hiện ngay còn phần chậm hiện sau. Chương 9 sẽ ghép mẫu này với `<Suspense>` để làm streaming cho trang chi tiết item.

> **DỪNG LẠI VÀ THỬ.** Viết một `SubmitButton` như trên rồi đặt nó *trong* component chứa `<form>` (tức là ngang hàng với thẻ form, không phải con của nó). Bấm gửi và quan sát nút không hề đổi chữ. Sau đó chuyển nó vào bên trong `<form>` và thử lại. Năm phút này giúp bạn nhớ quy tắc "phải là con của form" lâu hơn mọi lời giải thích.

---

## 8.14 Tự kiểm tra

Trả lời bằng lời trước, rồi mở lại mục tương ứng để đối chiếu. Chỗ nào bạn phải mở sách mới trả lời được thì đọc lại cả mục đó.

1. Trong bản viết bằng DOM tay ở mục 8.1, nếu thêm một dòng "Đang lọc theo: ..." thì phải sửa những chỗ nào? Trong bản React thì sao?
2. Vì sao JSX dùng `className` chứ không dùng `class`? Câu trả lời liên quan tới điều gì về bản chất của JSX?
3. Viết `{items.length && <p>Có đồ</p>}` khi `items` rỗng thì màn hình hiện gì, và vì sao?
4. Gọi `setCount(count + 1)` ba lần liên tiếp trong một hàm xử lý thì `count` tăng bao nhiêu? Sửa thế nào để tăng đủ 3?
5. Một danh sách dùng `key={index}`, người dùng đang gõ vào ô input ở dòng 2, rồi một phần tử mới được chèn vào đầu. Mô tả chính xác thứ người dùng nhìn thấy.
6. Nêu một trường hợp bắt buộc dùng uncontrolled input, và một trường hợp bắt buộc dùng controlled.
7. Ba lỗi `useEffect` ở mục 8.9 lần lượt được sửa bằng cách nào? Nêu phép thử để nhận ra từng lỗi.
8. `useRef` khác `useState` ở điểm nào khiến bạn không thể dùng ref để lưu thứ hiển thị trên màn hình?
9. Khi nào chọn composition thay vì Context? Nêu tiêu chí, không nêu ví dụ.
10. `useFormStatus` trả về `pending` luôn bằng `false` — nguyên nhân khả dĩ nhất là gì?
11. Kể một hành động trong LostLink hợp với `useOptimistic`, và một hành động không hợp. Giải thích tiêu chí phân biệt.

---

## 8.15 Prompt cho chương này

Ba prompt dưới đây dùng được ngay với bất kỳ trợ lý AI nào. Điểm chung của chúng là không để chỗ nào cho AI tự suy đoán về version, về cấu trúc thư mục, hay về những thứ đã có sẵn trong dự án.

### Prompt 1 — Dựng `ItemCard` và `ItemList` từ dữ liệu tĩnh

```text
# ROLE
Bạn là một React engineer đã làm việc nhiều năm với React 19 và TypeScript strict mode.
Bạn viết code gọn, có type đầy đủ, và không thêm dependency ngoài những gì được liệt kê.

# CONTEXT
Dự án: LostLink School — web giúp học sinh báo mất đồ và báo nhặt được đồ trong trường.
Stack: React 19.2, TypeScript 5.9 (strict), Next.js 16.3 App Router.
Đã có sẵn file src/types/item.ts với nội dung:
  export type ItemKind = "LOST" | "FOUND";
  export type ItemSummary = {
    id: string; kind: ItemKind; title: string;
    locationName: string | null; happenedAt: string; imageUrl: string | null;
  };
Alias import đã cấu hình: "@/" trỏ tới thư mục src/.
Chưa cài Tailwind ở bước này — dùng className thường theo quy ước BEM.

# GOAL
Tạo hai file: src/components/item/ItemCard.tsx và src/components/item/ItemList.tsx.
ItemCard hiển thị một ItemSummary. ItemList nhận mảng ItemSummary, có ô tìm kiếm theo
title và ba nút lọc theo kind (Tất cả / Đang tìm / Nhặt được), hiển thị số món đang khớp.
Kết quả cuối cùng là hai file compile được, không có lỗi TypeScript.

# CONSTRAINTS
- React 19.2, không dùng forwardRef (React 19 nhận ref như prop thường)
- Không dùng useEffect trong cả hai file
- Không dùng useMemo, useCallback, memo
- Không import thư viện ngoài; chỉ import từ "react" và từ "@/types/item"
- Không dùng any; mọi props phải có type khai báo tường minh
- Giao diện tiếng Việt, tên biến và comment tiếng Anh

# RULES
1. Mỗi file bắt đầu bằng một dòng comment ghi đúng đường dẫn file.
2. File nào dùng hook thì đặt "use client" ở dòng đầu tiên, trước cả comment đường dẫn.
3. Danh sách render bằng .map và key lấy từ item.id, tuyệt đối không dùng index.
4. Kết quả lọc là giá trị dẫn xuất tính thẳng trong thân component, không phải state riêng.
5. Nút lọc dùng aria-pressed để báo trạng thái đang chọn.
6. Khi không có món nào khớp, hiển thị dòng "Không có món đồ nào khớp." thay cho danh sách rỗng.

# OUTPUT
Trả về đúng hai khối code, mỗi khối là toàn bộ nội dung một file, có ghi đường dẫn ở dòng
comment đầu. Không kèm lời dẫn, không giải thích, không tóm tắt sau code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có useEffect, useMemo, useCallback, memo trong cả hai file
- [ ] Mọi .map trả về JSX đều có key lấy từ item.id
- [ ] Không có chữ any nào trong file
- [ ] Số món đang khớp được tính từ mảng đã lọc, không lưu thành state
- [ ] Nhánh danh sách rỗng đã được xử lý
```

**Vì sao prompt này viết như vậy.** Phần CONTEXT chép nguyên nội dung `src/types/item.ts` thay vì mô tả bằng lời, vì AI không đọc được ổ đĩa của bạn; mô tả bằng lời gần như chắc chắn dẫn tới việc nó tự bịa ra một type khác rồi code không compile. Ba dòng đầu của CONSTRAINTS chặn đúng ba thói quen từ tài liệu React cũ mà mô hình học được rất nhiều: `forwardRef`, `useEffect` để lọc dữ liệu, và rắc `useMemo` khắp nơi. RULES số 4 nhắm thẳng vào lỗi phổ biến nhất ở mục 8.9 — nếu không viết ra, kết quả trả về thường có một `useState` cho danh sách đã lọc kèm một `useEffect` cập nhật nó. RULES số 2 nói rõ thứ tự "use client" trước comment, vì directive phải là câu lệnh đầu tiên của file và AI hay đặt nhầm sau comment. EVALUATION lặp lại các ràng buộc dưới dạng câu hỏi kiểm tra, buộc mô hình đọc lại code nó vừa viết trước khi trả lời — đây là phần rẻ nhất và có tác dụng nhất của cả prompt.

### Prompt 2 — Sửa một component đang lạm dụng `useEffect`

```text
# ROLE
Bạn là reviewer React chuyên đi tìm những chỗ useEffect bị dùng sai và viết lại chúng.
Bạn giải thích ngắn gọn, không lên lớp, và không đổi hành vi mà người dùng nhìn thấy.

# CONTEXT
Dự án LostLink School, React 19.2 + TypeScript 5.9 strict.
File cần sửa: src/components/item/ItemFeed.tsx (dán nguyên văn ở cuối prompt này).
Component nhận props items: ItemSummary[] và hiển thị danh sách có tìm kiếm, có bộ đếm,
có toast báo "Đã đăng tin" sau khi người dùng gửi form.
Dự án đã bật React Compiler nên không cần memo hoá thủ công.

# GOAL
Viết lại file này sao cho không còn useEffect nào ngoài những effect thật sự đồng bộ với
hệ thống bên ngoài React. Kết quả cuối cùng là một file duy nhất thay thế file cũ, cộng
với một bảng liệt kê từng effect đã bị bỏ và lý do.

# CONSTRAINTS
- Giữ nguyên tên component, tên props, và mọi text tiếng Việt hiển thị trên màn hình
- Không thêm dependency mới
- Không đổi chữ ký hàm mà file khác đang import
- Không dùng useMemo hay useCallback để thay thế useEffect
- Nếu một effect thật sự cần giữ lại, phải có hàm cleanup và mảng dependency đầy đủ

# RULES
1. Mọi state chỉ được tính lại từ state khác phải chuyển thành biến dẫn xuất thường.
2. Mọi logic phản ứng với hành động người dùng phải chuyển vào hàm xử lý sự kiện.
3. Không được xoá một dependency khỏi mảng để chặn vòng lặp; phải sửa nguyên nhân gốc.
4. Nếu một chỗ cần dữ liệu từ server, ghi rõ "chỗ này nên chuyển sang Server Component"
   dưới dạng comment thay vì tự viết fetch trong effect.
5. Bảng liệt kê phải có ba cột: effect cũ, cách xử lý, lý do.

# OUTPUT
Trả về theo đúng thứ tự: (1) một khối code chứa toàn bộ file mới, có comment đường dẫn ở
dòng đầu; (2) một bảng Markdown ba cột như RULES số 5. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Mỗi useEffect còn lại đều đồng bộ với thứ nằm ngoài React, và có cleanup
- [ ] Không có state nào chỉ được set bên trong một useEffect
- [ ] Mọi text hiển thị giữ nguyên từng ký tự so với bản gốc
- [ ] Bảng có đúng số dòng bằng số effect trong file gốc

<dán nguyên văn file ItemFeed.tsx tại đây>
```

**Vì sao prompt này viết như vậy.** GOAL yêu cầu *hai* thứ — file mới và bảng giải thích — vì bảng ép mô hình phải nêu lý do cho từng thay đổi, và một thay đổi không nêu được lý do thường là thay đổi sai. CONSTRAINTS "giữ nguyên mọi text tiếng Việt" nghe thừa nhưng không thừa: mô hình rất hay "cải thiện" chữ hiển thị trong lúc refactor, và bạn sẽ mất thời gian so từng dòng để phát hiện. RULES số 3 chặn đúng lỗi thứ ba ở mục 8.9, vốn là cách sửa mà mô hình đề xuất nhiều nhất vì nó làm cảnh báo biến mất. RULES số 4 quan trọng với dự án Next.js: nếu không nói, mô hình sẽ tự viết một `fetch` trong effect và bạn nhận về đúng thứ Chương 9 dạy cách tránh. Dòng cuối của EVALUATION đếm số dòng bảng bằng số effect gốc — một phép kiểm rất rẻ để phát hiện mô hình bỏ sót một effect nào đó.

### Prompt 3 — Form React 19 với `useActionState` và `useFormStatus`

```text
# ROLE
Bạn là engineer chuyên viết form cho ứng dụng Next.js App Router dùng React 19,
quen với Server Actions và các API form mới của React 19.

# CONTEXT
Dự án LostLink School. Stack: Next.js 16.3 App Router, React 19.2, TypeScript 5.9 strict.
Đã có sẵn Server Action tại src/server/actions/item.ts:
  export type CreateItemState = {
    ok: boolean; error: string | null; fieldErrors: Record<string, string>;
  };
  export async function createFoundItem(
    prev: CreateItemState, formData: FormData
  ): Promise<CreateItemState>;
Đã có sẵn component src/components/ui/SubmitButton.tsx dùng useFormStatus.
Alias "@/" trỏ tới src/.

# GOAL
Tạo file src/components/item/ReportFoundForm.tsx: form báo nhặt được đồ, gồm các field
title (bắt buộc), description, category (select 14 giá trị của enum Category),
locationId (select, danh sách truyền vào qua props), storageState (radio: WITH_FINDER,
AT_OFFICE). Kết quả cuối cùng là một Client Component gửi form qua Server Action đã có.

# CONSTRAINTS
- Dùng useActionState, không dùng useState cho trạng thái gửi form
- Không dùng fetch, không dùng axios, không viết onSubmit
- Không dùng react-hook-form ở bước này
- Mọi input phải có label gắn bằng htmlFor và id trùng nhau
- Lỗi theo field lấy từ state.fieldErrors, hiển thị bằng thẻ có role="alert"
- Text hiển thị bằng tiếng Việt, tên biến tiếng Anh

# RULES
1. Dòng đầu file là "use client", dòng thứ hai là comment ghi đường dẫn file.
2. Form gắn action bằng formAction lấy từ useActionState, không gắn onSubmit.
3. Nút gửi dùng SubmitButton đã có sẵn, không tự viết lại logic pending.
4. Danh sách location nhận qua props có type { id: string; name: string }[].
5. Trạng thái ban đầu của action khai thành hằng số ở phạm vi module, không tạo mới
   trong thân component.
6. Không tự bịa thêm field nào ngoài danh sách ở GOAL.

# OUTPUT
Trả về đúng một khối code TypeScript chứa toàn bộ file. Đường dẫn file ghi ở dòng comment
thứ hai. Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có useState, không có onSubmit, không có fetch trong file
- [ ] useActionState được gọi với đúng hai tham số: action và initialState
- [ ] Mọi input có label với htmlFor trùng id
- [ ] SubmitButton được import chứ không được định nghĩa lại
- [ ] Số field đúng bằng năm field liệt kê ở GOAL, không thừa không thiếu
```

**Vì sao prompt này viết như vậy.** CONTEXT dán nguyên chữ ký của Server Action, vì `useActionState` yêu cầu action có đúng dạng `(prevState, formData)` — mô tả bằng lời thì mô hình rất hay viết ra action một tham số rồi cả hai bên không khớp. CONSTRAINTS "không dùng `useState` cho trạng thái gửi form" và "không viết `onSubmit`" chặn thẳng phản xạ từ React 18 mà mô hình đã học rất nhiều: tự quản `isSubmitting` bằng state và tự gọi `fetch`. RULES số 5 nhắm vào một lỗi tinh vi — tạo object `initialState` mới trong thân component làm danh tính đổi mỗi lần render. RULES số 6 và dòng cuối EVALUATION cùng chống một xu hướng cụ thể: mô hình thích "giúp đỡ" bằng cách thêm field ngày giờ, thêm ô upload ảnh, thêm checkbox điều khoản — những thứ bạn chưa có Server Action để xử lý, và mỗi field thừa là một chỗ phải xoá tay.

---

## 8.16 Nếu bị kẹt

**Trang trắng và console có `Objects are not valid as a React child`.** Bạn đang nhúng cả object vào JSX. Tìm cặp `{}` gần nhất ở đoạn vừa sửa, đổi `{item}` thành `{item.title}`.

**`Cannot read properties of undefined (reading 'map')`.** Prop dạng mảng chưa tới. Kiểm tra chỗ gọi component xem có truyền đúng tên prop không, và tạm thời viết `{(items ?? []).map(...)}` để xác nhận nguyên nhân trước khi sửa gốc.

**`Rendered more hooks than during the previous render`.** Bạn đang gọi hook bên trong `if`, trong vòng lặp, hoặc sau một `return` sớm. Mọi hook phải nằm ở cấp cao nhất của component và luôn chạy theo cùng một thứ tự. Ngoại lệ duy nhất là `use()` của React 19.

**Nhập một ký tự thì ô input mất focus.** Bạn định nghĩa một component *bên trong* thân của một component khác. Mỗi lần render sinh ra một component mới hoàn toàn, React dựng lại DOM từ đầu. Chuyển định nghĩa ra ngoài, đặt ở phạm vi module.

**Gọi hàm set state xong `console.log` vẫn ra giá trị cũ.** Đây không phải lỗi. Đọc lại mục 8.5. Muốn xem giá trị mới, `console.log` ngay trong thân component chứ đừng log trong hàm xử lý.

**Bấm nút mà không có gì xảy ra, cũng không có lỗi.** Kiểm tra bạn viết `onClick={handleClick}` chứ không phải `onClick={handleClick()}`. Dạng thứ hai gọi hàm ngay lúc render rồi truyền kết quả (`undefined`) làm handler.

**`useFormStatus` luôn trả `pending: false`.** Component gọi nó phải nằm *bên trong* thẻ `<form>`, và phải import từ `react-dom` chứ không phải `react`.

**Danh sách hiển thị đúng nhưng ô input trong từng dòng nhảy lung tung sau khi sắp xếp.** Bạn đang dùng index làm `key`. Đọc lại mục 8.7.

**Đọc thêm ở đâu.** Tài liệu chính thức tại `react.dev` là nguồn tốt nhất cho chương này, đặc biệt hai trang "You Might Not Need an Effect" và "Reacting to Input with State". Khi tìm trên mạng, luôn thêm chữ `react 19` vào truy vấn — phần lớn bài viết trên Internet hiện vẫn nói về React 17 và 18, và ba mục 8.10, 8.13 của chương này sẽ mâu thuẫn trực tiếp với chúng.

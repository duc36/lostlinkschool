# Chương 18 — Postgres trong Docker và Prisma 7: chỗ mọi hướng dẫn cũ sẽ làm bạn sai

> **Sau chương này bạn làm được gì**
> - Bật một PostgreSQL 17 chạy trên máy mình bằng đúng một lệnh, và tắt nó đi mà không mất dữ liệu
> - Đọc được từng dòng `docker-compose.yml` và nói được vì sao cổng là 5433 chứ không phải 5432
> - Kiểm tra database đã sẵn sàng bằng `pg_isready` thay vì đoán
> - Nêu được năm điểm Prisma 7 khác Prisma 6, và nhận ra ngay một hướng dẫn trên mạng đã lỗi thời
> - Viết `prisma.config.ts` và `prisma/schema.prisma` đầy đủ 21 model của LostLink
> - Chạy `prisma migrate dev --name init`, mở file `migration.sql` sinh ra và đọc hiểu nó
> - Viết `src/server/db.ts` và giải thích vì sao PrismaClient phải cache vào `globalThis`
>
> **Bạn cần có trước:** Chương 10 (Database và Prisma), Chương 17 (dự án đã chạy `npm run dev` được), Docker Desktop đã cài và đang chạy.   **Thời gian ước lượng:** 220 phút

Bác bảo vệ trường Đức có một cuốn sổ. Ai nhặt được gì thì bác ghi một dòng: ngày, món đồ, nhặt ở đâu, ai nhặt. Cuốn sổ ấy để trong ngăn kéo bàn bác, khoá lại mỗi tối.

Cuốn sổ có ba tính chất mà Đức cần giữ nguyên khi chuyển sang máy tính. Thứ nhất, nó là **một chỗ duy nhất** — không có cuốn thứ hai ở phòng đoàn đội với nội dung khác. Thứ hai, viết vào là **còn mãi**, kể cả khi mất điện hay bác nghỉ phép. Thứ ba, nó có **cấu trúc**: mỗi dòng đủ bốn cột, không ai ghi được một dòng thiếu ngày tháng.

Database làm đúng ba việc đó. Chương 10 đã giải thích table, row, foreign key, index và transaction. Chương này cài một database thật lên máy bạn, và nối nó với Prisma.

Phần khó không nằm ở Docker — Docker chỉ có một file cấu hình mười lăm dòng. Phần khó nằm ở Prisma 7. Đây là một bản nâng cấp đổi khá nhiều thứ so với Prisma 6, và trên mạng hiện có hàng chục nghìn bài hướng dẫn viết cho bản cũ. Chúng vẫn nằm ở đầu kết quả tìm kiếm, vẫn trông hoàn toàn hợp lý, và làm theo thì bạn sẽ nhận một chuỗi lỗi không ai giải thích được. Mục 18.4 là mục quan trọng nhất chương, và có lẽ là một trong những mục đáng đọc kỹ nhất cả cuốn sách.

---

## 18.1 Vì sao Docker chứ không cài Postgres thẳng vào máy

Cài PostgreSQL trực tiếp lên Windows là chuyện làm được: tải bộ cài, bấm Next vài lần, xong. Vậy vì sao lại thêm một lớp Docker vào giữa?

Hãy nghĩ về sự khác nhau giữa việc **mua một cái bếp gắn cứng vào tường nhà** và **mượn một cái bếp di động đã lắp sẵn**. Cái gắn tường thì tiện dùng hằng ngày, nhưng khi bạn muốn thử một loại bếp khác, hoặc khi cần dọn đúng cái bếp ấy đi để nhà sạch lại như cũ, thì phải đục tường. Cái di động thì đẩy vào đẩy ra được, và ba người cùng mượn từ một kho sẽ nhận về ba cái giống hệt nhau.

Bốn lý do cụ thể.

**Version khớp nhau chính xác.** File `docker-compose.yml` ghi `postgres:17-alpine`. Bạn, bạn cùng nhóm, và máy chấm điểm của ban giám khảo đều chạy đúng bản đó. Cài trực tiếp thì máy bạn có thể là 16, máy bạn kia là 17.2, và một khác biệt nhỏ trong cách so sánh chuỗi tiếng Việt sẽ đủ để một bài test đúng ở đây và sai ở kia.

**Xoá đi làm lại trong ba mươi giây.** Khi bạn học, việc phá hỏng database là chuyện hằng ngày: một migration sai, một seed chạy nửa chừng. Với Docker, `docker compose down -v` rồi `docker compose up -d` là xong, máy sạch như mới. Với bản cài trực tiếp, gỡ Postgres trên Windows là một buổi chiều và thường còn sót lại dịch vụ nền cùng thư mục dữ liệu.

**Không đụng vào máy.** Postgres cài trực tiếp sẽ đăng ký một Windows Service chạy nền mỗi lần khởi động máy, chiếm cổng 5432 và một phần bộ nhớ, kể cả những ngày bạn không code. Container chỉ chạy khi bạn bật.

**Nó là bước tập cho việc thật.** Ở Chương 46, database production nằm trên Neon — một dịch vụ Postgres trên đám mây. Cách code nói chuyện với nó giống hệt cách code nói chuyện với container trên máy bạn: cùng một chuỗi kết nối, chỉ khác giá trị. Học Docker ở đây là học đúng mô hình sẽ dùng sau này.

> **ĐÁNH ĐỔI.** Docker đổi sự đơn giản lúc đầu lấy sự nhất quán về sau. Cái giá phải trả là thật: Docker Desktop trên Windows chiếm khoảng 2 GB RAM khi chạy, cần bật ảo hoá trong BIOS, và nếu máy bạn chỉ có 8 GB RAM thì mở cùng lúc Docker, VS Code và Chrome sẽ chật. Khi **không** nên dùng Docker: máy quá yếu, hoặc bạn chỉ cần một database duy nhất cho một dự án duy nhất và không định chia sẻ code với ai. Trong hai trường hợp đó, cài Postgres trực tiếp rồi sửa `DATABASE_URL` cho khớp là hoàn toàn hợp lệ — phần còn lại của sách vẫn chạy nguyên vẹn.

---

## 18.2 `docker-compose.yml`: mười tám dòng, đọc từng dòng

Tạo file `docker-compose.yml` ở thư mục gốc của dự án.

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:17-alpine
    container_name: lostlink-db
    restart: unless-stopped
    environment:
      POSTGRES_USER: lostlink
      POSTGRES_PASSWORD: lostlink
      POSTGRES_DB: lostlink
      POSTGRES_INITDB_ARGS: "--locale-provider=icu --icu-locale=vi-VN --encoding=UTF8"
    ports:
      - "5433:5432"
    volumes:
      - lostlink-pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U lostlink -d lostlink"]
      interval: 5s
      timeout: 5s
      retries: 20

volumes:
  lostlink-pgdata:
```

**`services:`** mở danh sách các container. Dự án này chỉ có một, tên `db`. Nếu sau này bạn thêm Redis hay MailHog, chúng sẽ là những mục ngang hàng với `db`.

**`image: postgres:17-alpine`** chỉ định ảnh container. `postgres` là ảnh chính thức. `17` là phiên bản chính. `alpine` là biến thể dựng trên Alpine Linux — một bản Linux rất nhỏ, khiến ảnh chỉ nặng khoảng 90 MB thay vì hơn 400 MB. Với một database dùng để học, không có lý do gì tải bản lớn.

**`container_name: lostlink-db`** đặt tên cố định. Không có dòng này, Docker tự sinh tên kiểu `lostlink-school-db-1`. Đặt tên rõ ràng giúp mọi lệnh về sau ngắn hơn: `docker logs lostlink-db` thay vì phải tra tên.

**`restart: unless-stopped`** bảo Docker tự bật lại container nếu nó thất bại hoặc nếu máy khởi động lại — trừ khi chính bạn đã dừng nó bằng tay. Nhờ vậy sáng mai bật máy lên là database đã sẵn sàng, không cần nhớ gõ lệnh.

**`environment:`** là bốn biến mà ảnh Postgres đọc lúc khởi tạo lần đầu.

Ba biến đầu tạo ra một user tên `lostlink`, mật khẩu `lostlink`, và một database tên `lostlink`. Mật khẩu trùng tên user và dễ đoán như vậy là **cố ý** và **chỉ hợp lệ trên máy bạn**: container này không mở ra Internet, và giá trị của nó nằm ở chỗ ai clone dự án về cũng nối được ngay mà không phải hỏi mật khẩu. Trên production, chuỗi kết nối do Neon cấp và có mật khẩu ngẫu nhiên dài.

Biến thứ tư đáng chú ý:

```text
POSTGRES_INITDB_ARGS: "--locale-provider=icu --icu-locale=vi-VN --encoding=UTF8"
```

`locale` quyết định database sắp xếp và so sánh chuỗi theo quy tắc của ngôn ngữ nào. Với mặc định `C` hoặc `en_US`, Postgres sắp xếp theo mã ký tự Unicode, và kết quả là "Ánh" đứng sau "Bình" — vì chữ Á có mã lớn hơn chữ B. Với `icu-locale=vi-VN`, Postgres dùng thư viện ICU và sắp xếp theo bảng chữ cái tiếng Việt, nên "Ánh" đứng trước "Bình" như trong danh sách lớp.

Với LostLink, chuyện này ảnh hưởng trực tiếp tới hai chỗ: danh sách người dùng trong khu admin và bảng vàng ở Chương 38. `--encoding=UTF8` là mã hoá ký tự, bắt buộc để lưu được dấu tiếng Việt.

Một điều phải nhớ: **`POSTGRES_INITDB_ARGS` chỉ có tác dụng ở lần khởi tạo đầu tiên.** Nếu volume đã tồn tại, Postgres bỏ qua nó hoàn toàn. Đổi locale sau khi đã có dữ liệu thì phải xoá volume và tạo lại.

**`ports: - "5433:5432"`** ánh xạ cổng. Số bên phải là cổng bên trong container — Postgres luôn nghe ở 5432, không đổi. Số bên trái là cổng trên máy bạn.

Vì sao 5433 chứ không 5432? Vì rất nhiều máy đã có sẵn một Postgres nào đó chiếm 5432: một bản cài từ trước, một dự án khác, hoặc PostgreSQL đi kèm một phần mềm bạn đã quên. Chọn 5433 tránh được xung đột ấy, và cũng cho bạn chạy song song database của LostLink với database của dự án khác. Cái giá là bạn phải nhớ ghi đúng `5433` trong `DATABASE_URL` — và đây là lỗi phổ biến nhất chương này.

**`volumes: - lostlink-pgdata:/var/lib/postgresql/data`** là dòng giữ cho dữ liệu không biến mất.

Container về bản chất là thứ dùng xong bỏ đi: xoá container thì mọi thứ nó ghi trong hệ thống file của nó cũng mất theo. Postgres ghi dữ liệu vào `/var/lib/postgresql/data` bên trong container. Dòng này gắn một **volume** — một vùng lưu trữ do Docker quản lý, nằm ngoài container — vào đúng đường dẫn ấy. Kết quả: xoá container, dữ liệu vẫn còn; tạo container mới trỏ vào cùng volume, dữ liệu quay lại nguyên vẹn.

Khối `volumes:` ở cuối file khai báo volume ấy tồn tại. Không có nó, Docker báo lỗi tên volume chưa được định nghĩa.

**`healthcheck:`** là cách Docker tự hỏi container đã sẵn sàng chưa.

```yaml
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U lostlink -d lostlink"]
      interval: 5s
      timeout: 5s
      retries: 20
```

`pg_isready` là công cụ có sẵn trong ảnh Postgres; nó trả về mã 0 khi database nhận kết nối được. Docker chạy lệnh này mỗi 5 giây, chờ tối đa 5 giây mỗi lần, và thử tối đa 20 lần trước khi kết luận container hỏng.

Vì sao cần? Vì một container "đang chạy" không có nghĩa là database "sẵn sàng nhận kết nối". Lần khởi động đầu, Postgres phải khởi tạo thư mục dữ liệu, tạo user, tạo database — mất vài giây. Trong khoảng đó, `docker ps` báo container `Up` nhưng mọi kết nối đều bị từ chối. Healthcheck cho bạn phân biệt hai trạng thái đó.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một quán ăn vừa mở cửa. Biển hiệu đã sáng, cửa đã mở — nhưng bếp chưa nhóm xong lửa. Khách vào lúc này sẽ bị từ chối dù quán rõ ràng "đang mở". Healthcheck là người phục vụ đứng ở cửa cứ năm giây lại ngó vào bếp một lần, và chỉ mời khách vào khi bếp thật sự sẵn sàng. Nếu sau hai mươi lần ngó mà bếp vẫn chưa nhóm được lửa, người đó biết là có chuyện và đi báo.

---

## 18.3 Bật database, và kiểm tra bằng bằng chứng chứ không bằng cảm giác

```bash
# chạy trong thư mục lostlink-school/
docker compose up -d
```

Hoặc dùng script đã đặt sẵn ở Chương 17: `npm run db:up`. Hai lệnh giống hệt nhau.

Cờ `-d` là *detached* — chạy nền và trả terminal lại cho bạn. Bỏ cờ này thì log của Postgres đổ thẳng ra màn hình và terminal bị chiếm cho tới khi bạn bấm Ctrl+C, mà bấm Ctrl+C thì container dừng luôn.

Lần đầu chạy, Docker tải ảnh về nên mất một hai phút. Những lần sau chỉ mất vài giây.

Kiểm tra:

```bash
# chạy trong thư mục lostlink-school/
docker compose ps
```

```text
NAME           IMAGE                COMMAND                  SERVICE   STATUS                   PORTS
lostlink-db    postgres:17-alpine   "docker-entrypoint.s…"   db        Up 12 seconds (healthy)   0.0.0.0:5433->5432/tcp
```

Chữ cần tìm là **`(healthy)`** trong cột STATUS. `Up` một mình chỉ nghĩa là container còn sống. `(healthy)` nghĩa là `pg_isready` đã trả lời thành công — database nhận kết nối được.

Nếu thấy `(health: starting)`, chờ mươi giây rồi chạy lại. Nếu sau một phút vẫn vậy, hoặc thấy `(unhealthy)`, đọc log:

```bash
# chạy trong thư mục lostlink-school/
docker compose logs db --tail 40
```

Bạn cũng có thể gọi `pg_isready` trực tiếp:

```bash
# chạy trong thư mục lostlink-school/
docker compose exec db pg_isready -U lostlink -d lostlink
```

```text
/var/run/postgresql:5432 - accepting connections
```

`docker compose exec db` nghĩa là "chạy lệnh sau bên trong container tên `db`". Đây là cách vào bên trong container mà không cần cài gì lên máy mình. Cùng cơ chế đó cho bạn mở luôn một phiên psql — công cụ dòng lệnh của Postgres:

```bash
# chạy trong thư mục lostlink-school/
docker compose exec db psql -U lostlink -d lostlink
```

Trong psql, gõ `\dt` để liệt kê table (hiện giờ chưa có gì), `\l` để liệt kê database, và `\q` để thoát.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mọi lệnh `docker compose` đều phải chạy tại thư mục có file `docker-compose.yml`, tức thư mục gốc `lostlink-school/`. Chạy từ thư mục khác thì Docker báo `no configuration file provided`. Trước khi gõ lệnh đầu tiên, kiểm tra Docker Desktop đã chạy chưa — biểu tượng con cá voi ở khay hệ thống góc phải màn hình phải ở trạng thái xanh. Nếu Docker Desktop chưa mở, mọi lệnh sẽ báo `error during connect` và thông báo đó không hề nhắc bạn mở Docker Desktop.

Hai lệnh tắt, khác nhau ở một chỗ rất quan trọng:

```bash
# chạy trong thư mục lostlink-school/
docker compose down       # dừng và xoá container, GIỮ dữ liệu
docker compose down -v    # dừng, xoá container, và XOÁ LUÔN volume
```

`down` thường ngày là an toàn: bật lại là dữ liệu còn nguyên. `down -v` xoá sạch, dùng khi bạn muốn bắt đầu lại hoàn toàn hoặc khi cần đổi `POSTGRES_INITDB_ARGS`.

---

## 18.4 Prisma 7 khác Prisma 6 ở đâu: năm thay đổi, và vì sao mục này quan trọng

Đây là mục dài nhất chương. Đọc chậm.

Vấn đề như thế này. Bạn gõ "prisma nextjs tutorial" lên Google. Kết quả trả về hàng nghìn bài, phần lớn viết trong giai đoạn Prisma 4 tới 6. Chúng chi tiết, có ảnh minh hoạ, được nhiều người khen ở phần bình luận. Và mọi bài trong số đó, nếu làm theo từng chữ, sẽ dẫn bạn tới ít nhất ba lỗi mà thông báo lỗi không hề gợi ý nguyên nhân thật.

Tệ hơn: nếu bạn hỏi một mô hình AI, khả năng cao nó cũng trả về code Prisma 6, vì nó học từ chính những bài viết ấy. Chương 52 sẽ nói kỹ hơn về hiện tượng này. Ở đây bạn cần một danh sách để đối chiếu.

### Thay đổi 1 — Generator đổi tên và bắt buộc có `output`

Prisma 6 và trước đó:

```prisma
// KHÔNG dùng — đây là cú pháp Prisma 6, để đối chiếu
generator client {
  provider = "prisma-client-js"
}
```

Không có `output`, và client được sinh vào bên trong `node_modules/.prisma/client`. Bạn import bằng `import { PrismaClient } from '@prisma/client'`.

Prisma 7:

```prisma
// prisma/schema.prisma — phần generator
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

Ba khác biệt. Tên provider bỏ hậu tố `-js`. `output` trở thành **bắt buộc** — thiếu nó là lỗi ngay lúc `prisma generate`. Và đường dẫn tính tương đối so với vị trí file `schema.prisma`, nên `../src/generated/prisma` nghĩa là `lostlink-school/src/generated/prisma`.

Hệ quả kéo theo: đường dẫn import đổi hẳn. Không còn `@prisma/client` nữa.

```ts
// src/server/db.ts — trích dòng import
import { PrismaClient } from '@/generated/prisma/client'
```

Và enum nằm ở một module riêng:

```ts
// src/server/session.ts — trích dòng import
import type { Role } from '@/generated/prisma/enums'
```

Vì sao Prisma đổi như vậy? Vì sinh code vào trong `node_modules` là một thói quen kỳ lạ: `node_modules` là thư mục do trình quản lý package sở hữu, xoá đi cài lại bất cứ lúc nào, và không công cụ nào coi nó là code của dự án. Sinh vào `src/generated/` thì trình soạn thảo hiểu, TypeScript hiểu, và bạn mở ra đọc được khi cần biết Prisma đã sinh ra chính xác cái gì.

Cái giá là bạn phải nhớ hai việc: thêm `/src/generated` vào `.gitignore` (Chương 17 đã làm) và thêm `src/generated/**` vào `ignores` của ESLint (cũng đã làm) — vì lint vài nghìn dòng code máy sinh chỉ tốn thời gian và in ra cảnh báo bạn không sửa được.

### Thay đổi 2 — `url` không còn nằm trong `datasource`

Đây là thay đổi gây bối rối nhất, vì nó đi ngược lại thứ mà mọi tài liệu, mọi bài blog, và cả bộ nhớ của chính bạn từ Chương 10 đang nói.

Prisma 6:

```prisma
// KHÔNG dùng — cú pháp Prisma 6, để đối chiếu
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Prisma 7, trong LostLink:

```prisma
// prisma/schema.prisma — phần datasource
datasource db {
  provider = "postgresql"
}
```

Chỉ có `provider`. Chuỗi kết nối chuyển sang `prisma.config.ts`:

```ts
// prisma.config.ts
import 'dotenv/config'
import { defineConfig, env } from '@prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
})
```

Lý do của thay đổi này: `schema.prisma` là file mô tả **cấu trúc dữ liệu**, còn chuỗi kết nối là chuyện **môi trường**. Trộn hai loại thông tin vào một file khiến việc chạy cùng một schema trên nhiều database — local, staging, production — phải dùng mẹo. Tách ra thì `schema.prisma` thành một file thuần mô tả, và mọi thứ thay đổi theo môi trường nằm gọn ở `prisma.config.ts`.

> **CHẾ ĐỘ HỎNG.** Nếu bạn để `url = env("DATABASE_URL")` trong `datasource` theo hướng dẫn cũ, Prisma 7 báo lỗi validate schema với thông báo đại ý `The datasource block does not accept the "url" property`. Thông báo này rõ ràng, nên lỗi dễ sửa. Trường hợp ngược lại mới khó: bạn xoá `url` khỏi schema đúng như sách nói, nhưng quên khai `datasource.url` trong `prisma.config.ts`, và Prisma báo `Error: Prisma schema validation - Argument "url" is missing` hoặc `P1012`. Sửa theo thứ tự: mở `prisma.config.ts`, kiểm tra khối `datasource` có tồn tại không; kiểm tra `env('DATABASE_URL')` gọi đúng tên biến; rồi kiểm tra file `.env` có dòng đó không.

### Thay đổi 3 — Cần driver adapter, và query engine binary biến mất

Prisma 6 đi kèm một **query engine** viết bằng Rust: một file nhị phân khoảng 15 MB, được tải về lúc `prisma generate` và chạy như một tiến trình con. Prisma Client trong JavaScript gửi câu lệnh cho tiến trình ấy, tiến trình ấy nói chuyện với Postgres.

Prisma 7 bỏ mô hình đó ở cấu hình mặc định. Thay vào đó, client nói chuyện với database qua **driver adapter** — một lớp mỏng bọc quanh chính thư viện Node mà mọi ứng dụng khác vẫn dùng để nối Postgres. Với PostgreSQL, đó là `pg`, và adapter là `@prisma/adapter-pg`.

Đây là lý do `package.json` ở Chương 17 có cả ba dòng: `@prisma/client`, `@prisma/adapter-pg`, và `pg`.

Cách dùng nằm ở `src/server/db.ts`, và Mục 18.9 sẽ đọc kỹ file đó. Phần cốt lõi là hai dòng:

```ts
// src/server/db.ts — trích phần tạo client
const adapter = new PrismaPg({ connectionString })
return new PrismaClient({ adapter, /* … */ })
```

Ba lợi ích thật: bundle nhỏ hơn hẳn vì không còn file nhị phân 15 MB; chạy được ở những môi trường không cho phép tiến trình con; và khi cần đọc log kết nối hay chỉnh pool, bạn chỉnh trên `pg` như mọi ứng dụng Node bình thường.

Cái giá: bạn phải nhớ truyền `adapter` mỗi lần tạo `PrismaClient`. Quên thì lỗi lúc chạy, và thông báo lỗi không nói thẳng là "bạn quên adapter".

### Thay đổi 4 — `prisma.config.ts` không tự nạp `.env`

Thay đổi này nhỏ về mặt code và lớn về mặt số người bị vướng.

Prisma 6 tự đọc file `.env` ở thư mục gốc trước khi làm bất cứ việc gì. Prisma 7 thì không: `prisma.config.ts` là một file TypeScript thường, chạy bằng Node, và Node không tự đọc `.env`.

Vì vậy dòng đầu tiên của file bắt buộc phải là:

```ts
// prisma.config.ts — dòng đầu tiên, không được thiếu
import 'dotenv/config'
```

Dòng này nạp `.env` vào `process.env` ngay khi module được load. Nó phải đứng **trước** dòng `import { defineConfig, env } from '@prisma/config'` — không phải vì thứ tự import quan trọng trong mọi trường hợp, mà vì `env('DATABASE_URL')` được gọi lúc file chạy, và lúc đó `process.env` phải đã có giá trị.

Đây cũng là lý do `dotenv` nằm trong `dependencies` chứ không phải `devDependencies`: `prisma migrate deploy` chạy trên server lúc deploy, và nó cần đọc được file cấu hình này.

Cùng một lý do, `prisma/seed.ts` cũng mở đầu bằng `import 'dotenv/config'`. Chương 19 sẽ mở file đó ra.

### Thay đổi 5 — Cấu hình seed chuyển chỗ

Prisma 6 đọc lệnh seed từ `package.json`:

```json
// package.json — cách của Prisma 6
  "prisma": { "seed": "tsx prisma/seed.ts" }
```

Prisma 7 đọc từ `prisma.config.ts`:

```ts
// prisma.config.ts — trích khối migrations
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
```

LostLink khai **cả hai chỗ**, và đó là một quyết định có chủ ý chứ không phải sơ suất. Trong giai đoạn chuyển tiếp, một số công cụ bên thứ ba vẫn đọc mục `prisma` trong `package.json`. Giữ cả hai, với cùng một giá trị, thì công cụ nào cũng tìm thấy. Cái giá là hai chỗ phải sửa khi đổi lệnh seed — nhỏ, và có thể chấp nhận. Khi hệ sinh thái ổn định, mục trong `package.json` sẽ bỏ được.

> **TỪ HỆ THỐNG THẬT.** Bảng năm thay đổi trên chính là danh sách bạn nên dán vào phần CONTEXT mỗi khi nhờ AI viết code Prisma cho dự án này. Prompt 3 ở Mục 18.13 làm đúng điều đó. Nếu không nói, mô hình sẽ trả về code Prisma 6 với xác suất rất cao — không phải vì nó kém, mà vì lượng code Prisma 6 trên Internet lớn hơn lượng code Prisma 7 hàng trăm lần.

---

## 18.5 `schema.prisma`: 21 model, viết theo từng nhóm

Mở `prisma/schema.prisma`. File này dài khoảng 540 dòng và chia thành sáu nhóm rõ rệt. Bạn sẽ gõ lần lượt từng nhóm, và chạy `npx prisma format` sau mỗi nhóm để Prisma tự căn chỉnh và báo lỗi cú pháp sớm.

Đầu file:

```prisma
// prisma/schema.prisma
// LostLink School — Prisma schema
// PostgreSQL 17. Client được sinh vào src/generated/prisma (Prisma 7 style).

generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

### Nhóm 1 — Mười một enum

Enum là một kiểu dữ liệu chỉ nhận một trong các giá trị đã liệt kê. Ở Postgres nó thành một type thật, và database sẽ từ chối mọi giá trị ngoài danh sách — đây là điểm khác biệt lớn so với việc lưu chuỗi tự do.

```prisma
// prisma/schema.prisma — phần enum (rút gọn: bỏ 5 enum, giữ 6 enum tiêu biểu)
enum Role {
  STUDENT
  TEACHER
  SUPERVISOR
  ADMIN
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
  CALCULATOR
  ELECTRONICS
  STATIONERY
  BOOK
  CLOTHING
  BOTTLE
  BAG
  KEY
  CARD_ID
  WALLET
  JEWELRY
  SPORTS
  UMBRELLA
  OTHER
}

enum MatchStatus {
  SUGGESTED
  CONFIRMED
  REJECTED
  EXPIRED
}

enum StorageState {
  WITH_FINDER
  AT_OFFICE
  RETURNED
}
```

*(File thật còn năm enum nữa: `ColorTag` với 12 màu, `LocationType` với 13 loại vị trí, `ClaimStatus` với 6 trạng thái, `NotificationType` với 10 loại thông báo, và `BadgeTier` với 4 bậc. Chép đủ từ `prisma/schema.prisma`.)*

Hai điểm về `ItemStatus` đáng dừng lại. Thứ nhất, bảy trạng thái này mô tả **vòng đời** của một tin, và thứ tự không phải ngẫu nhiên: `ACTIVE` → `MATCHED` khi engine tìm ra ứng viên → `CLAIMED` khi có người xin nhận → `RETURNED` khi đã bàn giao xong. Thứ hai, `ARCHIVED` và `REJECTED` là hai nhánh rẽ ra khỏi vòng đời chính, và Chương 21 sẽ dùng chúng.

`Category` có đúng 14 giá trị, và `OTHER` đứng cuối. Con số 14 không phải tự nghĩ ra: nó đến từ phiếu khảo sát mô tả ở Chương 11, gom các món học sinh thật sự hay làm mất. `OTHER` tồn tại vì danh sách nào cũng thiếu, và `src/server/services/items.ts` có một hàm `guessCategory` cố đoán lại loại đồ khi người dùng để nguyên `OTHER`.

Chỉ nhìn `enum ItemKind { LOST FOUND }` bạn đã thấy quyết định thiết kế trung tâm của cả hệ thống: tin báo mất và tin báo nhặt được **cùng một table**, phân biệt bằng một cột. Chương 13 đã lập luận cho lựa chọn này; hệ quả trực tiếp là matching engine ở Chương 24 chỉ cần một truy vấn với `kind: oppositeKind` thay vì phải nối hai table.

### Nhóm 2 — Ba model của Auth.js

```prisma
// prisma/schema.prisma — nhóm Auth.js
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@index([userId])
  @@map("accounts")
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("sessions")
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
  @@map("verification_tokens")
}
```

Ba model này có hình dạng **do Auth.js quy định**, không phải do bạn thiết kế. Adapter `@auth/prisma-adapter` đọc và ghi đúng những tên field này. Đổi `providerAccountId` thành `provider_account_id` cho đẹp mắt là hỏng.

Vì vậy mới có mấy field tên kiểu `refresh_token` và `session_state` — viết theo snake_case giữa một file toàn camelCase. Đó là dấu vết của chuẩn OAuth, và giữ nguyên là đúng.

`@db.Text` trên ba field token đổi kiểu Postgres từ `VARCHAR` sang `TEXT`. Token OAuth của Google có thể dài hơn nghìn ký tự, vượt giới hạn mặc định.

`@@map("accounts")` đổi tên table trong database. Model tên `Account` (số ít, viết hoa, kiểu TypeScript) nhưng table tên `accounts` (số nhiều, viết thường, kiểu SQL). Toàn bộ 21 model của LostLink đều có `@@map`, và đó là một quy ước nhất quán chứ không phải chuyện ngẫu hứng: code TypeScript đọc theo kiểu TypeScript, SQL đọc theo kiểu SQL.

`onDelete: Cascade` nghĩa là xoá một `User` thì mọi `Account` và `Session` của người đó bị xoá theo. Đây là hành vi đúng: một account OAuth không còn ý nghĩa gì khi người sở hữu đã bị xoá.

### Nhóm 3 — Người dùng và lớp

```prisma
// prisma/schema.prisma — model User
model User {
  id             String    @id @default(cuid())
  name           String?
  email          String?   @unique
  emailVerified  DateTime?
  image          String?
  passwordHash   String?
  role           Role      @default(STUDENT)
  studentCode    String?   @unique
  phone          String?
  telegramChatId String?
  locale         String    @default("vi")
  points         Int       @default(0)
  isActive       Boolean   @default(true)
  lastSeenAt     DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  classId String?
  class   SchoolClass? @relation("ClassMembers", fields: [classId], references: [id], onDelete: SetNull)

  homeroomOf     SchoolClass[]    @relation("Homeroom")
  accounts       Account[]
  sessions       Session[]
  reportedItems  Item[]           @relation("Reporter")
  receivedItems  Item[]           @relation("ReturnedTo")
  claims         Claim[]          @relation("Claimant")
  reviewedClaims Claim[]          @relation("ClaimReviewer")
  decidedMatches MatchCandidate[] @relation("MatchDecider")
  notifications  Notification[]
  goodDeeds      GoodDeed[]
  badges         UserBadge[]
  auditLogs      AuditLog[]
  createdQrCodes QrCode[]

  @@index([role])
  @@index([classId])
  @@index([points(sort: Desc)])
  @@map("users")
}
```

`passwordHash` là `String?` — cho phép null. Người đăng nhập bằng Google không có mật khẩu trong hệ thống này, và đó là trạng thái hợp lệ chứ không phải dữ liệu thiếu. `src/server/auth.ts` ở Chương 20 xử lý đúng trường hợp ấy.

`role` mặc định `STUDENT`. Nguyên tắc đặt mặc định cho quyền: **luôn chọn mức thấp nhất**. Người mới đăng ký là học sinh; muốn thành giám thị phải có admin nâng lên. Đảo ngược lại — mặc định `ADMIN` rồi hạ xuống — là một lỗ hổng chờ ngày xảy ra.

`points` có index sắp xếp giảm dần: `@@index([points(sort: Desc)])`. Bảng vàng ở Chương 38 luôn truy vấn "20 người điểm cao nhất", và index theo đúng chiều sắp xếp cho phép Postgres đọc thẳng hai mươi dòng đầu thay vì sắp xếp lại cả table.

Hai quan hệ tới `SchoolClass` cần tên riêng, và đây là chỗ dễ nhầm nhất khi mới học Prisma. `class` là lớp mà người này **thuộc về** (một học sinh, một lớp). `homeroomOf` là danh sách lớp mà người này **chủ nhiệm** (một giáo viên, có thể nhiều lớp). Hai quan hệ cùng nối `User` với `SchoolClass`, nên Prisma không tự đoán được cái nào ghép với cái nào — phải đặt tên `"ClassMembers"` và `"Homeroom"` để chỉ rõ.

`onDelete: SetNull` trên `classId`: xoá một lớp thì học sinh vẫn còn, chỉ mất liên kết lớp. Khác hẳn `Cascade` ở nhóm Auth.js. Chọn giữa hai hành vi này bằng một câu hỏi: **bản ghi con còn ý nghĩa khi bản ghi cha biến mất không?** Một `Account` không, nên `Cascade`. Một `User` thì có, nên `SetNull`.

```prisma
// prisma/schema.prisma — model SchoolClass
model SchoolClass {
  id        String   @id @default(cuid())
  name      String   @unique
  grade     Int
  createdAt DateTime @default(now())

  homeroomTeacherId String?
  homeroomTeacher   User?   @relation("Homeroom", fields: [homeroomTeacherId], references: [id], onDelete: SetNull)

  members User[] @relation("ClassMembers")

  @@index([grade])
  @@map("school_classes")
}
```

### Nhóm 4 — Vị trí và QR

```prisma
// prisma/schema.prisma — model Location
model Location {
  id          String       @id @default(cuid())
  code        String       @unique
  name        String
  type        LocationType @default(CLASSROOM)
  building    String?
  floor       Int?
  description String?
  mapX        Float?
  mapY        Float?
  isHotspot   Boolean      @default(false)
  isActive    Boolean      @default(true)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  qrCodes    QrCode[]
  items      Item[]   @relation("ItemLocation")
  storedHere Item[]   @relation("StorageLocation")

  @@index([type])
  @@index([building, floor])
  @@map("locations")
}
```

`code` là mã ngắn con người đọc được: `A203`, `TV`, `CT`. Nó `@unique` vì một mã chỉ trỏ tới một chỗ.

`mapX` và `mapY` là toạ độ trên bản đồ trường dạng SVG ở Chương 33, tính theo phần trăm khung nhìn — giá trị từ 0 tới 100. Chọn phần trăm thay vì pixel là quyết định có tính toán: bản đồ co giãn theo kích thước màn hình, và toạ độ theo phần trăm không cần đổi theo. Matching engine ở Chương 24 dùng đúng hai giá trị này để tính khoảng cách giữa hai vị trí, nên hằng số `45` trong công thức của nó cũng tính theo thang phần trăm.

`isActive` cho phép ngừng dùng một vị trí mà không xoá nó. Xoá thì mọi tin cũ trỏ tới đó mất liên kết; đánh dấu ngừng dùng thì lịch sử còn nguyên và vị trí ấy chỉ biến mất khỏi danh sách chọn. Nguyên tắc chung, và bạn sẽ gặp lại nó nhiều lần: **với dữ liệu có lịch sử, đánh dấu ngừng dùng chứ đừng xoá.**

Hai quan hệ tới `Item` lại cần tên riêng, vì một tin có hai loại vị trí khác nhau: `ItemLocation` là nơi mất hoặc nhặt được, `StorageLocation` là nơi món đồ đang được cất giữ.

```prisma
// prisma/schema.prisma — model QrCode
model QrCode {
  id            String    @id @default(cuid())
  code          String    @unique
  label         String?
  scanCount     Int       @default(0)
  lastScannedAt DateTime?
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())

  locationId String
  location   Location @relation(fields: [locationId], references: [id], onDelete: Cascade)

  createdById String?
  createdBy   User?   @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([locationId])
  @@map("qr_codes")
}
```

`scanCount` và `lastScannedAt` là dữ liệu vận hành: mã dán ở đâu hay được quét, mã nào dán rồi không ai đụng tới. Chương 40 dùng hai cột này để gợi ý chỗ nên dán thêm mã.

### Nhóm 5 — Item, trung tâm của hệ thống

`Item` là model lớn nhất, 40 field. Nó chia thành sáu khối.

```prisma
// prisma/schema.prisma — model Item
model Item {
  id       String     @id @default(cuid())
  publicId String     @unique
  kind     ItemKind
  status   ItemStatus @default(ACTIVE)

  title               String
  category            Category  @default(OTHER)
  colorTag            ColorTag?
  brand               String?
  description         String
  distinguishingMarks String?
  approximateValue    Int?
  isSensitive         Boolean   @default(false)

  locationId   String?
  location     Location? @relation("ItemLocation", fields: [locationId], references: [id], onDelete: SetNull)
  locationNote String?
  occurredAt   DateTime

  reporterId   String?
  reporter     User?   @relation("Reporter", fields: [reporterId], references: [id], onDelete: SetNull)
  contactName  String
  contactClass String?
  contactPhone String?
  contactEmail String?

  storageState      StorageState @default(WITH_FINDER)
  holderName        String?
  holderContact     String?
  storageLocationId String?
  storageLocation   Location?    @relation("StorageLocation", fields: [storageLocationId], references: [id], onDelete: SetNull)
  storageNote       String?

  searchText String   @default("")
  keywords   String[] @default([])

  viewCount    Int       @default(0)
  resolvedAt   DateTime?
  returnedToId String?
  returnedTo   User?     @relation("ReturnedTo", fields: [returnedToId], references: [id], onDelete: SetNull)
  expiresAt    DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  images         ItemImage[]
  matchesAsLost  MatchCandidate[] @relation("LostSide")
  matchesAsFound MatchCandidate[] @relation("FoundSide")
  claims         Claim[]
  goodDeeds      GoodDeed[]

  @@index([kind, status, createdAt(sort: Desc)])
  @@index([category])
  @@index([colorTag])
  @@index([locationId])
  @@index([occurredAt])
  @@index([reporterId])
  @@map("items")
}
```

`publicId` bên cạnh `id` là chuyện đáng giải thích. `id` là cuid — một chuỗi kiểu `cm3x8q2p40000` do Prisma sinh, không đoán được, dùng trong quan hệ và trong URL. `publicId` là `L001` hoặc `F042`, dùng khi con người nói chuyện với nhau. Bác bảo vệ đọc "L001" qua loa được; đọc "cm3x8q2p40000" thì không. `src/lib/ids.ts` sinh nó, và Chương 21 sẽ nói về việc `nextPublicId` dùng `count + 1`.

`contactName` là `String` không cho null, trong khi `reporterId` thì cho. Đây là một quyết định sản phẩm quan trọng: **người chưa đăng nhập vẫn báo được đồ**. Rào cản đăng nhập ở đúng lúc người ta vừa nhặt được một chiếc ví là cách chắc chắn nhất để chiếc ví ấy không bao giờ được báo. Vì vậy `reporterId` có thể null, nhưng luôn phải có một cái tên để liên hệ.

`isSensitive` đánh dấu những món cần giấu bớt thông tin công khai — ví, thẻ học sinh, giấy tờ. Với những tin này, giao diện ở Chương 32 ẩn ảnh và ẩn một phần mô tả với người chưa đăng nhập, vì mô tả đầy đủ một chiếc ví là đủ để người khác nhận vơ.

`searchText` và `keywords` là hai cột **dữ liệu dẫn xuất** — chúng không phải thông tin mới, mà là kết quả xử lý từ `title`, `description`, `distinguishingMarks` và `brand`. Chương 13 gọi đây là phi chuẩn hoá có chủ đích: lưu thừa để đọc nhanh. `keywords` là kiểu `String[]`, tức mảng text của Postgres, và `hasSome` của Prisma ánh xạ sang toán tử giao mảng của Postgres — chính là bước lọc thô của matching engine ở Chương 24.

Cái giá của dữ liệu dẫn xuất là nó có thể lệch với nguồn. Cách LostLink chặn: mọi chỗ tạo hoặc sửa `Item` đều đi qua `buildSearchFields` trong `src/server/matching/engine.ts`, không có ngoại lệ.

Sáu index. Cái đầu là index tổ hợp `[kind, status, createdAt(sort: Desc)]`, và nó phục vụ đúng truy vấn của trang feed: "lấy tin loại LOST, trạng thái ACTIVE, mới nhất trước". Thứ tự cột trong index tổ hợp có ý nghĩa — Postgres dùng được index này cho truy vấn lọc theo `kind` một mình, hoặc theo `kind` và `status`, nhưng không dùng được cho truy vấn chỉ lọc theo `status`. Quy tắc: cột lọc bằng dấu bằng đứng trước, cột sắp xếp đứng cuối.

```prisma
// prisma/schema.prisma — model ItemImage
model ItemImage {
  id          String   @id @default(cuid())
  itemId      String
  url         String
  width       Int?
  height      Int?
  blurDataUrl String?
  order       Int      @default(0)
  createdAt   DateTime @default(now())

  item Item @relation(fields: [itemId], references: [id], onDelete: Cascade)

  @@index([itemId])
  @@map("item_images")
}
```

`blurDataUrl` là một ảnh cực nhỏ — mười mấy pixel — mã hoá thành chuỗi base64 nhúng thẳng vào HTML. `next/image` hiển thị nó làm nền mờ trong lúc ảnh thật đang tải, nên người dùng thấy một mảng màu đúng thay vì một ô trắng. Chương 19 sẽ sinh giá trị này bằng `sharp`.

### Nhóm 6 — Ghép nối, claim, và phần còn lại

```prisma
// prisma/schema.prisma — model MatchCandidate
model MatchCandidate {
  id        String      @id @default(cuid())
  score     Float
  breakdown Json
  status    MatchStatus @default(SUGGESTED)

  lostItemId  String
  lostItem    Item   @relation("LostSide", fields: [lostItemId], references: [id], onDelete: Cascade)
  foundItemId String
  foundItem   Item   @relation("FoundSide", fields: [foundItemId], references: [id], onDelete: Cascade)

  decidedById String?
  decidedBy   User?     @relation("MatchDecider", fields: [decidedById], references: [id], onDelete: SetNull)
  decidedAt   DateTime?
  notifiedAt  DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([lostItemId, foundItemId])
  @@index([status, score(sort: Desc)])
  @@index([lostItemId])
  @@index([foundItemId])
  @@map("match_candidates")
}
```

`@@unique([lostItemId, foundItemId])` là một constraint làm được rất nhiều việc: nó bảo đảm một cặp tin chỉ có đúng một dòng gợi ý. Nhờ nó, `runMatching` ở Chương 24 tra được cặp đã tồn tại chưa bằng đúng một truy vấn, và cũng nhờ nó mà hai request chạy song song không thể tạo ra hai dòng trùng — database từ chối dòng thứ hai.

`breakdown Json` lưu toàn bộ bảng giải thích điểm: sáu thành phần, điểm thô, trọng số, và câu tiếng Việt giải thích. Vì sao lưu vào một cột `Json` thay vì tách thành sáu cột? Vì cấu trúc ấy có thể đổi — thêm một thành phần thứ bảy là chuyện Chương 24 để ngỏ — và vì không có truy vấn nào cần lọc theo từng thành phần. Cột `Json` là chỗ đúng cho **dữ liệu đọc nguyên khối, không cần truy vấn vào bên trong**.

```prisma
// prisma/schema.prisma — model Claim
model Claim {
  id     String      @id @default(cuid())
  status ClaimStatus @default(PENDING)

  itemId String
  item   Item   @relation(fields: [itemId], references: [id], onDelete: Cascade)

  claimantId String
  claimant   User   @relation("Claimant", fields: [claimantId], references: [id], onDelete: Cascade)

  message      String?
  answers      Json     @default("[]")
  evidenceUrls String[] @default([])

  handoverCode    String?
  reviewedById    String?
  reviewedBy      User?     @relation("ClaimReviewer", fields: [reviewedById], references: [id], onDelete: SetNull)
  reviewedAt      DateTime?
  handedOverAt    DateTime?
  rejectionReason String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([itemId])
  @@index([claimantId])
  @@index([status])
  @@map("claims")
}
```

`claimantId` bắt buộc — muốn xin nhận lại đồ thì phải đăng nhập. Đây là chỗ duy nhất trong hệ thống bắt buộc danh tính, và lý do nằm ở Chương 34: nhận đồ của người khác cần một người chịu trách nhiệm có tên.

`handoverCode` là mã sáu số mà giám thị nhập lúc trao đồ. Nó chỉ có giá trị sau khi claim được duyệt, nên là `String?`.

Bốn model còn lại — `Notification`, `GoodDeed`, `Badge`, `UserBadge` — và ba model vận hành — `AuditLog`, `SurveyResponse`, `SystemSetting` — chép nguyên từ `prisma/schema.prisma`. Chúng đơn giản hơn và Chương 36 tới 40 sẽ dùng tới.

Sau khi gõ xong, kiểm tra cú pháp:

```bash
# chạy trong thư mục lostlink-school/
npx prisma format
npx prisma validate
```

`format` căn chỉnh lại file cho thẳng cột và báo lỗi cú pháp. `validate` kiểm tra sâu hơn: quan hệ có khớp không, tên quan hệ có đủ không, index có trỏ tới field tồn tại không.

> **DỪNG LẠI VÀ THỬ.** Trong `schema.prisma`, tạm xoá `@relation("Reporter")` ở field `reporter` của model `Item`, rồi chạy `npx prisma validate`. Đọc kỹ thông báo lỗi — nó sẽ nói về việc `User` và `Item` có nhiều quan hệ mà không phân biệt được. Đây là lỗi bạn chắc chắn sẽ gặp khi tự thêm quan hệ mới, và nhận ra nó ngay giúp bạn tiết kiệm nửa giờ. Trả lại dòng đã xoá rồi chạy `validate` lần nữa để chắc chắn file sạch trước khi migrate.

---

## 18.6 `prisma migrate dev --name init`

Bây giờ schema đã mô tả cấu trúc mong muốn, còn database thì vẫn rỗng. Migration là cầu nối.

```bash
# chạy trong thư mục lostlink-school/
npx prisma migrate dev --name init
```

Terminal in ra đại ý:

```text
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "lostlink", schema "public" at "localhost:5433"

Applying migration `20260828063507_init`

The following migration(s) have been created and applied from new schema changes:

migrations/
  └─ 20260828063507_init/
    └─ migration.sql

Your database is now in sync with your schema.

Running generate... Generated Prisma Client to ./src/generated/prisma
```

Đọc bốn dòng đầu để xác nhận: biến môi trường đã nạp, schema đã đọc, và — quan trọng nhất — đang nối tới `localhost:5433`. Nếu dòng đó ghi `5432`, bạn đang nối nhầm vào một Postgres khác trên máy.

Lệnh này làm bốn việc theo thứ tự. So `schema.prisma` với trạng thái database; viết phần chênh lệch thành SQL và lưu vào `prisma/migrations/<timestamp>_init/migration.sql`; chạy file SQL ấy lên database; rồi gọi `prisma generate` sinh lại client.

Tên thư mục bắt đầu bằng thời điểm tạo theo định dạng `YYYYMMDDHHMMSS`, nên thứ tự chạy luôn xác định dù bạn tạo migration trên máy nào.

Chương 10 đã nêu quy tắc quan trọng nhất về migration, và nó đáng nhắc lại: **migration đã chạy thì chỉ thêm, không sửa.** Prisma lưu mã băm nội dung mỗi file vào table `_prisma_migrations`; sửa file đã chạy thì lần sau nó báo `migration was modified after it was applied` và từ chối đi tiếp.

---

## 18.7 Mở `migration.sql` ra đọc

File vừa sinh ra dài khoảng 510 dòng. Đọc nó là cách nhanh nhất để hiểu Prisma thật sự làm gì với schema của bạn.

```sql
-- prisma/migrations/20260828063507_init/migration.sql (trích 5 enum đầu trong tổng số 11)
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'TEACHER', 'SUPERVISOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "ItemKind" AS ENUM ('LOST', 'FOUND');

-- CreateEnum
CREATE TYPE "ItemStatus" AS ENUM ('DRAFT', 'ACTIVE', 'MATCHED', 'CLAIMED', 'RETURNED', 'ARCHIVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('CALCULATOR', 'ELECTRONICS', 'STATIONERY', 'BOOK', 'CLOTHING', 'BOTTLE', 'BAG', 'KEY', 'CARD_ID', 'WALLET', 'JEWELRY', 'SPORTS', 'UMBRELLA', 'OTHER');

-- CreateEnum
CREATE TYPE "ColorTag" AS ENUM ('BLACK', 'WHITE', 'GRAY', 'RED', 'ORANGE', 'YELLOW', 'GREEN', 'BLUE', 'PURPLE', 'PINK', 'BROWN', 'MULTICOLOR');
```

Enum trong Prisma thành `CREATE TYPE ... AS ENUM` thật của Postgres. Từ giờ, ghi một giá trị ngoài danh sách vào cột `category` sẽ bị database từ chối — không phải bởi TypeScript, không phải bởi Zod, mà bởi tầng cuối cùng. Đó là ba lớp bảo vệ chồng lên nhau, và Chương 21 sẽ nói về lớp giữa.

```sql
-- prisma/migrations/20260828063507_init/migration.sql (trích table items)
-- CreateTable
CREATE TABLE "items" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "kind" "ItemKind" NOT NULL,
    "status" "ItemStatus" NOT NULL DEFAULT 'ACTIVE',
    "title" TEXT NOT NULL,
    "category" "Category" NOT NULL DEFAULT 'OTHER',
    "colorTag" "ColorTag",
    "brand" TEXT,
    "description" TEXT NOT NULL,
    "distinguishingMarks" TEXT,
    "approximateValue" INTEGER,
    "isSensitive" BOOLEAN NOT NULL DEFAULT false,
    "locationId" TEXT,
    "locationNote" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "reporterId" TEXT,
    "contactName" TEXT NOT NULL,
    "contactClass" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "storageState" "StorageState" NOT NULL DEFAULT 'WITH_FINDER',
    "holderName" TEXT,
    "holderContact" TEXT,
    "storageLocationId" TEXT,
    "storageNote" TEXT,
    "searchText" TEXT NOT NULL DEFAULT '',
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "resolvedAt" TIMESTAMP(3),
    "returnedToId" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);
```

Đối chiếu với schema Prisma ở Mục 18.5 và bạn thấy quy tắc dịch rất thẳng. Field không có dấu `?` thành `NOT NULL`. Field có `?` thì không có `NOT NULL`. `@default(...)` thành `DEFAULT ...`. `String` thành `TEXT`, `Int` thành `INTEGER`, `Boolean` thành `BOOLEAN`, `DateTime` thành `TIMESTAMP(3)` — số 3 là số chữ số phần nghìn giây.

Dòng đáng chú ý nhất: `"keywords" TEXT[] DEFAULT ARRAY[]::TEXT[]`. Postgres có kiểu mảng thật, không cần table phụ. `ARRAY[]::TEXT[]` là mảng rỗng được ép kiểu tường minh — cú pháp bắt buộc, vì `ARRAY[]` một mình thì Postgres không biết mảng của kiểu gì.

`updatedAt` là `TIMESTAMP(3) NOT NULL` nhưng **không có** `DEFAULT`. Đó là vì `@updatedAt` của Prisma được xử lý ở tầng client chứ không ở database: Prisma tự điền giá trị mới mỗi lần `update`. Hệ quả cần biết: nếu bạn chạy `UPDATE` bằng SQL thuần, cột này không tự cập nhật.

```sql
-- prisma/migrations/20260828063507_init/migration.sql (trích index của items)
CREATE UNIQUE INDEX "items_publicId_key" ON "items"("publicId");

CREATE INDEX "items_kind_status_createdAt_idx" ON "items"("kind", "status", "createdAt" DESC);

CREATE INDEX "items_category_idx" ON "items"("category");

CREATE INDEX "items_colorTag_idx" ON "items"("colorTag");

CREATE INDEX "items_locationId_idx" ON "items"("locationId");

CREATE INDEX "items_occurredAt_idx" ON "items"("occurredAt");

CREATE INDEX "items_reporterId_idx" ON "items"("reporterId");
```

`@unique` thành `CREATE UNIQUE INDEX` — vừa là constraint vừa là index, một mũi tên trúng hai đích. `@@index([kind, status, createdAt(sort: Desc)])` thành index ba cột với `DESC` ở cột cuối, đúng như đã nói ở Mục 18.5.

```sql
-- prisma/migrations/20260828063507_init/migration.sql (trích foreign key của items)
ALTER TABLE "items" ADD CONSTRAINT "items_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "items" ADD CONSTRAINT "items_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
```

Foreign key được thêm ở **cuối** file, sau khi mọi table đã tồn tại. Thứ tự này bắt buộc: không thể tham chiếu tới một table chưa được tạo.

`ON DELETE SET NULL` chính là `onDelete: SetNull` bạn viết trong schema. `ON UPDATE CASCADE` thì Prisma tự thêm và không có trong schema — nó nói rằng nếu `id` của bản ghi cha đổi thì con cập nhật theo. Với cuid thì `id` không bao giờ đổi, nên dòng này chỉ là lớp phòng thủ.

Cuối cùng, xác nhận bằng psql:

```bash
# chạy trong thư mục lostlink-school/
docker compose exec db psql -U lostlink -d lostlink -c "\dt"
```

Bạn sẽ thấy danh sách 21 table cộng thêm `_prisma_migrations` — table do Prisma tự tạo để ghi lịch sử migration đã chạy.

---

## 18.8 Vì sao `docker compose exec` và `npx prisma` cùng nói tới một database

Một điểm hay gây bối rối: `npx prisma migrate` chạy trên máy bạn, còn Postgres chạy bên trong container. Hai thứ ở hai nơi. Chúng gặp nhau bằng cách nào?

Bằng dòng `ports: - "5433:5432"`.

```text
┌────────────────────── máy của bạn ──────────────────────┐
│                                                          │
│   npx prisma migrate ──┐                                 │
│   npm run dev ─────────┼──► localhost:5433               │
│   Prisma Studio ───────┘          │                      │
│                                   │ Docker chuyển tiếp   │
│   ┌───────── container lostlink-db ▼ ─────────┐          │
│   │   PostgreSQL 17 nghe ở cổng 5432          │          │
│   │   dữ liệu ghi vào volume lostlink-pgdata  │          │
│   └────────────────────────────────────────────┘          │
└──────────────────────────────────────────────────────────┘
```

*Điều cần rút ra: mọi công cụ trên máy bạn đều nối tới `localhost:5433`, và Docker là thứ chuyển tiếp kết nối đó vào cổng 5432 bên trong container. Đổi số 5433 ở một chỗ mà quên chỗ kia là nguyên nhân của gần như mọi lỗi "không nối được database" trong chương này.*

Ba chỗ phải khớp nhau: `docker-compose.yml` (`"5433:5432"`), `.env` (`DATABASE_URL` có `:5433`), và bất kỳ công cụ GUI nào bạn dùng.

---

## 18.9 `src/server/db.ts`: một instance duy nhất, và vì sao phải cache vào `globalThis`

```ts
// src/server/db.ts
/**
 * src/server/db.ts — một instance PrismaClient duy nhất cho cả tiến trình.
 *
 * Vì sao phải cache vào `globalThis`: ở chế độ dev, Next.js nạp lại module mỗi
 * lần bạn sửa file. Nếu tạo `new PrismaClient()` ở top level thì sau vài chục
 * lần lưu file sẽ có vài chục connection pool cùng mở, và Postgres từ chối
 * connection mới với lỗi "too many clients already".
 *
 * Prisma 7 bỏ query engine binary mặc định: client nói chuyện với Postgres
 * qua driver adapter (`@prisma/adapter-pg`), tức là qua đúng thư viện `pg` mà
 * mọi ứng dụng Node khác vẫn dùng.
 */

import 'server-only'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(
    'Thiếu DATABASE_URL. Copy .env.example thành .env rồi điền chuỗi kết nối Postgres.',
  )
}

function createClient() {
  const adapter = new PrismaPg({ connectionString })
  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === 'development'
        ? [{ emit: 'stdout', level: 'warn' }, { emit: 'stdout', level: 'error' }]
        : [{ emit: 'stdout', level: 'error' }],
  })
}

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> }

export const db = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}

export type Db = typeof db
```

**Dòng `import 'server-only'`** là chốt cửa đã nói ở Chương 17. Nếu một ngày nào đó file này bị kéo vào bundle của trình duyệt — thường là do một Client Component lỡ import nhầm — build sẽ thất bại ngay thay vì lặng lẽ gửi chuỗi kết nối database ra Internet.

**Dòng kiểm tra `connectionString`** ném lỗi ngay lúc module được load, với một thông báo bằng tiếng Việt nói rõ phải làm gì. Đây là một quyết định thiết kế nhỏ mà có giá trị: lỗi xuất hiện lúc khởi động server, chỉ đúng nguyên nhân và chỉ đúng cách sửa. Không có nó, `DATABASE_URL` là `undefined` và bạn sẽ nhận một lỗi từ sâu trong thư viện `pg` ở một request ngẫu nhiên nào đó, với thông báo không nhắc gì tới file `.env`.

**Hàm `createClient`** tạo adapter rồi truyền vào `PrismaClient` — đúng mô hình Prisma 7 ở Mục 18.4. Mục `log` bật cảnh báo và lỗi ở dev, chỉ lỗi ở production. Không bật `level: 'query'` mặc định vì nó in ra mọi câu SQL và làm terminal không đọc được nữa; khi cần dò một truy vấn cụ thể thì bật tạm rồi tắt.

**Ba dòng cuối là phần đáng học nhất của file.**

Ở chế độ dev, Next.js dùng hot reload: bạn sửa file, nó nạp lại module đó cùng mọi module liên quan, mà không khởi động lại tiến trình Node. Cơ chế này giúp bạn thấy thay đổi sau chưa đầy một giây. Nhưng nó có một hệ quả: mã ở cấp cao nhất của module chạy lại mỗi lần nạp lại.

Nếu file này viết đơn giản là `export const db = new PrismaClient({ adapter })`, thì mỗi lần bạn lưu một file bất kỳ trong chuỗi import, một `PrismaClient` mới ra đời. Mỗi client mở một **connection pool** — một nhóm kết nối tới Postgres được giữ sẵn để tái sử dụng, mặc định khoảng mười kết nối.

Sửa file mười lần trong một buổi sáng là một trăm kết nối. Postgres mặc định cho tối đa 100 kết nối đồng thời. Đến lần thứ mười một, mọi truy vấn thất bại với `FATAL: sorry, too many clients already` — một thông báo không hề gợi ý rằng nguyên nhân là hot reload.

`globalThis` là object toàn cục của Node, và nó **không** bị hot reload xoá đi. Vì vậy: lần đầu, `globalForPrisma.prisma` là `undefined` nên `createClient()` chạy và kết quả được gán vào `globalThis`. Những lần nạp lại sau, giá trị cũ vẫn còn nên toán tử `??` trả về nó luôn và không tạo client mới.

Dòng `if (process.env.NODE_ENV !== 'production')` giới hạn việc gán vào `globalThis` cho môi trường dev. Trên production không có hot reload, module chỉ nạp một lần, nên không cần cache — và không ghi vào `globalThis` là thói quen tốt.

Chi tiết `globalThis as unknown as { prisma?: ... }` là cách nói với TypeScript rằng bạn biết mình đang thêm một thuộc tính không có trong định nghĩa chuẩn. Ép qua `unknown` trước là bắt buộc vì hai type không chồng lên nhau.

> **CHẾ ĐỘ HỎNG.** Nếu bạn gặp `FATAL: sorry, too many clients already` dù đã viết đúng file trên, kiểm tra ba thứ theo thứ tự. Một: có chỗ nào trong dự án gọi `new PrismaClient()` trực tiếp thay vì import `db` không — tìm bằng cách tìm chuỗi `new PrismaClient` trong toàn bộ `src/`. Hai: `prisma/seed.ts` tạo client riêng (và điều đó là đúng, Chương 19 giải thích), nhưng nó phải gọi `$disconnect()` khi xong. Ba: Prisma Studio cũng mở kết nối riêng — đóng nó đi rồi thử lại. Cách chữa nhanh nhất khi đang kẹt: `docker compose restart db` để cắt hết kết nối cũ.

---

## 18.10 Prisma Studio: nhìn thẳng vào dữ liệu

```bash
# chạy trong thư mục lostlink-school/
npx prisma studio
```

Hoặc `npm run db:studio`. Một tab trình duyệt mở ra ở `http://localhost:5555` với danh sách 21 model bên trái. Bấm vào một model để xem dữ liệu dạng bảng, sửa trực tiếp trên ô, thêm dòng, xoá dòng.

Hiện tại mọi table đều rỗng. Chương 19 sẽ đổ dữ liệu vào, và lúc đó Studio mới thật sự hữu ích.

Hai điều nên biết. Thứ nhất, Studio ghi thẳng vào database, **bỏ qua toàn bộ logic ứng dụng**: không chạy Zod, không cập nhật `searchText`, không chạy matching engine. Sửa `description` của một tin bằng Studio thì cột `keywords` giữ nguyên giá trị cũ và matching engine sẽ chấm điểm theo dữ liệu lỗi thời. Vì vậy Studio là công cụ **để nhìn**, còn để sửa thì chỉ dùng khi bạn hiểu rõ hệ quả.

Thứ hai, đóng Studio khi không dùng. Nó giữ một kết nối tới database suốt thời gian mở.

---

## 18.11 Tự kiểm tra

1. Nêu bốn lý do dùng Docker thay vì cài Postgres trực tiếp. Nêu hai trường hợp nên làm ngược lại.
2. Trong `"5433:5432"`, số nào là cổng trên máy bạn, số nào bên trong container? Vì sao không dùng 5432 ở cả hai?
3. `POSTGRES_INITDB_ARGS` có tác dụng ở lần chạy nào? Muốn đổi locale sau khi đã có dữ liệu thì phải làm gì?
4. Phân biệt `docker compose down` và `docker compose down -v`. Cái nào an toàn cho việc hằng ngày?
5. Trong `docker compose ps`, `Up` và `Up (healthy)` khác nhau thế nào, và vì sao khác biệt đó quan trọng?
6. Kể năm thay đổi của Prisma 7 so với Prisma 6. Với mỗi cái, nêu thông báo lỗi bạn sẽ gặp nếu làm theo cách cũ.
7. Vì sao `prisma.config.ts` bắt buộc phải có `import 'dotenv/config'` ở dòng đầu?
8. Ba package `@prisma/client`, `@prisma/adapter-pg`, `pg` mỗi cái làm gì? Thiếu cái nào thì hỏng thế nào?
9. `@@map("items")` làm gì? Vì sao toàn bộ model của LostLink đều có nó?
10. Khi nào dùng `onDelete: Cascade`, khi nào dùng `onDelete: SetNull`? Nêu phép thử bằng một câu hỏi.
11. Vì sao `User` và `SchoolClass` cần tên quan hệ `"ClassMembers"` và `"Homeroom"`?
12. `searchText` và `keywords` là dữ liệu dẫn xuất. Rủi ro của chúng là gì, và LostLink chặn rủi ro đó ở đâu?
13. Index `[kind, status, createdAt(sort: Desc)]` phục vụ truy vấn nào? Nó có dùng được cho truy vấn chỉ lọc theo `status` không, vì sao?
14. `@@unique([lostItemId, foundItemId])` bảo vệ hệ thống khỏi chuyện gì khi có hai request chạy song song?
15. Giải thích ba dòng cuối của `src/server/db.ts` cho một bạn chưa biết hot reload là gì.

---

## 18.12 Prompt cho chương này

### Prompt 1 — Viết `docker-compose.yml` cho Postgres local

```text
# ROLE
Bạn là DevOps engineer viết cấu hình Docker Compose cho môi trường phát triển
trên máy cá nhân, chú trọng việc chạy lại được và không mất dữ liệu.

# CONTEXT
Dự án LostLink School — web báo mất và trả lại đồ thất lạc trong trường học Việt Nam.
Database: PostgreSQL 17. Chạy trên máy Windows 11 có Docker Desktop.
Máy của người dùng có thể đã có một PostgreSQL khác đang chiếm cổng 5432.
Dữ liệu trong database có nhiều chuỗi tiếng Việt có dấu, và giao diện có
danh sách người dùng cùng bảng xếp hạng cần sắp xếp đúng theo bảng chữ cái
tiếng Việt (chữ Á phải đứng trước chữ B).
Ứng dụng nối tới database bằng chuỗi:
postgresql://lostlink:lostlink@localhost:5433/lostlink?schema=public

# GOAL
Tạo file docker-compose.yml cho một service PostgreSQL duy nhất.
Kết quả cuối cùng là file chạy được bằng `docker compose up -d`, và
`docker compose ps` báo trạng thái healthy trong vòng một phút.

# CONSTRAINTS
- Chỉ một service, tên là db
- Dùng ảnh biến thể alpine để nhẹ
- Không dùng khoá `version:` ở đầu file (đã bỏ trong Compose v2)
- Không đặt mật khẩu phức tạp — đây là môi trường local, ưu tiên ai clone về
  cũng chạy được ngay
- Không mount thư mục trên máy host làm nơi chứa dữ liệu; dùng named volume

# RULES
1. Dòng đầu là comment ghi đường dẫn file.
2. Cổng ánh xạ phải khớp chuỗi kết nối nêu ở CONTEXT.
3. Đặt container_name cố định để các lệnh docker sau này ngắn gọn.
4. restart phải là unless-stopped.
5. Cấu hình locale cho tiếng Việt qua POSTGRES_INITDB_ARGS, dùng
   locale-provider là icu, và encoding UTF8.
6. Có healthcheck dùng pg_isready với đúng user và database, interval 5 giây,
   timeout 5 giây, tối đa 20 lần thử.
7. Khai named volume ở khối volumes cuối file.

# OUTPUT
Trả về đúng một khối code YAML là toàn bộ nội dung docker-compose.yml.
Không kèm lời dẫn, không giải thích.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Cổng bên trái là 5433, bên phải là 5432
- [ ] POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB đều là "lostlink"
- [ ] Có POSTGRES_INITDB_ARGS với icu và vi-VN
- [ ] healthcheck dùng CMD-SHELL và pg_isready, đủ ba tham số thời gian
- [ ] Có khối volumes ở cuối, tên volume khớp với chỗ mount
- [ ] Không có khoá version: ở đầu file
```

**Vì sao prompt này viết như vậy.** Đoạn CONTEXT về "máy có thể đã có PostgreSQL khác chiếm 5432" là lý do cho cổng 5433, và nói lý do thay vì chỉ ra lệnh giúp mô hình không "sửa lại cho chuẩn" thành 5432 — điều nó rất hay làm khi thấy một con số lệch khỏi mặc định. Đoạn về sắp xếp tiếng Việt tồn tại vì `POSTGRES_INITDB_ARGS` là thứ mô hình gần như không bao giờ tự thêm; phải mô tả **hệ quả người dùng nhìn thấy** ("chữ Á phải đứng trước chữ B") thì nó mới hiểu tại sao cần. CONSTRAINTS "không dùng `version:`" chặn một thói quen cũ: khoá đó bắt buộc ở Compose v1 và đã bị bỏ ở v2, nhưng vẫn xuất hiện trong hầu hết ví dụ trên mạng, và Docker hiện nay in cảnh báo khi gặp nó. Câu "không mount thư mục trên máy host" chặn một lỗi thật trên Windows: mount thư mục Windows vào nơi chứa dữ liệu Postgres gây lỗi quyền truy cập rất khó dò.

### Prompt 2 — Viết `schema.prisma` cho một nhóm model

```text
# ROLE
Bạn là database engineer viết Prisma schema cho PostgreSQL 17, thành thạo
Prisma 7 và phân biệt được nó với Prisma 6.

# CONTEXT
Dự án LostLink School. Prisma 7.10, PostgreSQL 17, Next.js 16 App Router.
Prisma 7 khác Prisma 6 ở những điểm sau, và schema phải theo Prisma 7:
  - generator provider là "prisma-client", KHÔNG phải "prisma-client-js"
  - generator BẮT BUỘC có output; dự án này dùng "../src/generated/prisma"
  - khối datasource CHỈ có provider; url nằm ở prisma.config.ts, không nằm ở đây
Quy ước của dự án:
  - mọi model có @@map sang tên table snake_case số nhiều
  - id là String @id @default(cuid())
  - mọi model có createdAt DateTime @default(now())
Đã có sẵn trong schema: enum Role, ItemKind, ItemStatus, Category, ColorTag,
LocationType, MatchStatus, ClaimStatus, StorageState, NotificationType, BadgeTier;
và các model User, SchoolClass, Location, QrCode, Item, ItemImage.

# GOAL
Viết ba model còn thiếu: MatchCandidate, Claim, Notification.
Kết quả cuối cùng là đoạn schema chạy `npx prisma validate` không lỗi.

# CONSTRAINTS
- Không viết lại generator, datasource, enum hay model đã có
- Không dùng url trong datasource
- Không dùng kiểu Decimal, không dùng @db.VarChar
- Không tạo thêm model nào ngoài ba model được yêu cầu

# RULES
1. MatchCandidate nối hai Item: một phía LOST, một phía FOUND. Vì có hai quan hệ
   cùng trỏ tới Item, phải đặt tên quan hệ cho từng cái.
2. MatchCandidate có score kiểu Float, breakdown kiểu Json, status kiểu MatchStatus
   mặc định SUGGESTED, và một unique tổ hợp trên cặp (lostItemId, foundItemId).
3. Claim có claimantId bắt buộc (không nullable) và reviewedById tuỳ chọn;
   hai quan hệ này cùng trỏ tới User nên phải đặt tên quan hệ.
4. Notification thuộc về đúng một User, xoá User thì xoá theo.
5. Với mỗi foreign key, chọn onDelete theo nguyên tắc: bản ghi con mất hết
   ý nghĩa khi cha biến mất thì Cascade, còn giữ được ý nghĩa thì SetNull.
6. Mỗi model phải có @@index phục vụ ít nhất một truy vấn thực tế, và ghi
   một comment ngắn phía trên nêu truy vấn đó.

# OUTPUT
Trả về đúng một khối code Prisma chứa ba model. Dòng đầu là comment ghi
đường dẫn file. Không kèm lời dẫn, không giải thích ngoài code.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không có khối generator, datasource hay enum nào trong output
- [ ] Mọi cặp quan hệ trùng đích đều có tên quan hệ khác nhau ở cả hai đầu
- [ ] MatchCandidate có @@unique([lostItemId, foundItemId])
- [ ] Mỗi model có @@map sang tên snake_case số nhiều
- [ ] Mỗi onDelete đều giải thích được bằng nguyên tắc ở RULES số 5
```

**Vì sao prompt này viết như vậy.** Ba gạch đầu dòng về Prisma 7 nằm ở CONTEXT chứ không ở CONSTRAINTS, và đó là lựa chọn có tính toán: chúng là **sự thật về công cụ**, không phải sở thích của bạn. Mô hình xử lý sự thật khác với xử lý lệnh cấm — nó áp dụng sự thật một cách nhất quán hơn. Không có ba dòng này, xác suất nhận về `provider = "prisma-client-js"` và một `url = env("DATABASE_URL")` trong datasource là rất cao, và cả hai đều làm `prisma validate` thất bại ngay. RULES số 1 và số 3 nói thẳng "vì có hai quan hệ cùng trỏ tới… phải đặt tên quan hệ" thay vì để mô hình tự phát hiện — đây là lỗi số một khi viết Prisma schema bằng AI, và thông báo lỗi mà Prisma đưa ra khá dài nên người mới rất khó lần ra. RULES số 5 dạy mô hình một **nguyên tắc** thay vì đưa đáp án, nên nó áp dụng đúng cho cả những foreign key bạn chưa nghĩ tới. RULES số 6 buộc mỗi index phải gắn với một truy vấn thật, chặn thói quen đánh index lên mọi cột — mỗi index làm chậm mọi lệnh ghi.

### Prompt 3 — Chuyển một đoạn code Prisma 6 sang Prisma 7

```text
# ROLE
Bạn là engineer chuyên nâng cấp dự án từ Prisma 6 lên Prisma 7, biết chính xác
những gì đã đổi và những gì giữ nguyên.

# CONTEXT
Dự án LostLink School. Next.js 16.3 App Router, TypeScript 5.9 strict,
PostgreSQL 17 chạy trong Docker ở cổng 5433.
Package đã cài: @prisma/client 7.10.0, @prisma/adapter-pg ^7.10.0, pg ^8.23.0,
prisma 7.10.0, dotenv ^17.4.2, tsx 4.23.12.
Năm thay đổi của Prisma 7 so với Prisma 6:
  1. generator provider "prisma-client" thay cho "prisma-client-js", và output bắt buộc
  2. url chuyển từ khối datasource sang prisma.config.ts
  3. không còn query engine binary mặc định — phải truyền driver adapter
     (PrismaPg từ @prisma/adapter-pg) vào constructor PrismaClient
  4. prisma.config.ts không tự nạp .env — phải import 'dotenv/config'
  5. lệnh seed khai trong prisma.config.ts ở migrations.seed
Đường dẫn import mới: '@/generated/prisma/client' cho PrismaClient,
'@/generated/prisma/enums' cho các enum.
Code Prisma 6 cần chuyển được dán nguyên văn ở cuối prompt.

# GOAL
Chuyển đoạn code đã dán sang Prisma 7. Kết quả cuối cùng là các file mới
chạy được với `npx prisma generate` và `npx prisma migrate dev`, không cảnh báo.

# CONSTRAINTS
- Không đổi tên model, tên field, tên table hay tên quan hệ nào
- Không thêm hay bớt model, field, index
- Không đổi hành vi onDelete của bất kỳ quan hệ nào
- Không cài thêm package ngoài danh sách đã nêu ở CONTEXT
- Không dùng PrismaClient không có adapter

# RULES
1. Trả về từng file riêng biệt, mỗi file một khối code, dòng đầu là comment
   ghi đường dẫn.
2. Nếu một thay đổi tạo ra file mới (ví dụ prisma.config.ts), tạo file đó đầy đủ.
3. Sau các khối code, thêm một bảng ba cột: thay đổi, file bị ảnh hưởng,
   lỗi sẽ gặp nếu bỏ qua thay đổi đó.
4. Nếu code đã dán có chỗ nào không cần đổi, giữ nguyên từng ký tự và nói rõ
   trong bảng là "không đổi".
5. Không suy đoán về phần code không được dán; nếu thiếu thông tin, ghi rõ
   thiếu gì thay vì tự bịa.

# OUTPUT
Trả về theo thứ tự: (1) các khối code, mỗi khối một file đầy đủ;
(2) bảng Markdown ba cột như RULES số 3. Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không còn "prisma-client-js" ở bất kỳ đâu
- [ ] Khối datasource chỉ còn provider, không còn url
- [ ] Mọi chỗ tạo PrismaClient đều truyền adapter
- [ ] prisma.config.ts có import 'dotenv/config' ở dòng đầu tiên
- [ ] Đường dẫn import đã đổi sang @/generated/prisma/...
- [ ] Không có model hay field nào bị đổi tên
```

**Vì sao prompt này viết như vậy.** Đây là prompt quan trọng nhất chương, và nó minh hoạ một kỹ thuật chung: khi mô hình có xu hướng mạnh trả về phiên bản cũ của một công nghệ, cách chữa là **đưa thẳng danh sách khác biệt vào CONTEXT** thay vì hy vọng nó tự biết. Năm gạch đầu dòng ấy chính là Mục 18.4 rút gọn. RULES số 3 — bảng "lỗi sẽ gặp nếu bỏ qua" — phục vụ bạn chứ không phục vụ mô hình: nó biến output thành tài liệu học, và nếu mô hình không điền được cột thứ ba cho một thay đổi nào đó thì nhiều khả năng nó đang bịa ra thay đổi đó. RULES số 5 chặn thói quen tệ nhất khi nhờ AI sửa code: nó "sửa" luôn những phần bạn không dán vào, dựa trên tưởng tượng, và bạn chép đè lên code thật rồi mất nửa ngày dò. CONSTRAINTS "không đổi hành vi onDelete" tồn tại vì đó là loại thay đổi im lặng nguy hiểm nhất — đổi `SetNull` thành `Cascade` không gây lỗi lúc build, không gây lỗi lúc chạy, và chỉ lộ ra vào ngày ai đó xoá một bản ghi và mất theo hàng trăm bản ghi khác.

---

## 18.13 Nếu bị kẹt

**`error during connect` khi gõ lệnh docker.** Docker Desktop chưa chạy. Mở nó lên, chờ biểu tượng con cá voi chuyển sang xanh, rồi thử lại.

**`bind: address already in use` khi `docker compose up`.** Cổng 5433 đã bị chiếm. Tìm xem ai đang giữ: trên PowerShell gõ `Get-NetTCPConnection -LocalPort 5433`. Hoặc đổi sang cổng khác trong `docker-compose.yml` và sửa `DATABASE_URL` cho khớp — nhớ sửa cả hai chỗ.

**Container ở trạng thái `(unhealthy)`.** Đọc log bằng `docker compose logs db --tail 50`. Nguyên nhân hay gặp nhất là `POSTGRES_INITDB_ARGS` sai cú pháp — thiếu dấu ngoặc kép, hoặc tên locale viết sai. Sửa file rồi `docker compose down -v && docker compose up -d`, vì tham số khởi tạo chỉ đọc ở lần đầu.

**`Can't reach database server at localhost:5433`.** Ba khả năng theo thứ tự phổ biến: container chưa chạy (`docker compose ps` để kiểm tra); `DATABASE_URL` ghi 5432 thay vì 5433; hoặc file `.env` chưa tồn tại.

**`Environment variable not found: DATABASE_URL`.** File `.env` chưa có, hoặc `prisma.config.ts` thiếu dòng `import 'dotenv/config'`. Trên Windows, còn một khả năng thứ ba: file tên `.env.txt` vì Explorer giấu phần mở rộng — bật hiển thị đuôi file trong View để kiểm tra.

**`The datasource block does not accept the "url" property`.** Bạn đang viết theo Prisma 6. Xoá dòng `url` khỏi `datasource` trong `schema.prisma` và khai nó ở `prisma.config.ts`. Xem lại Mục 18.4, thay đổi số 2.

**`PrismaClientInitializationError` nhắc tới engine hoặc binary.** Bạn tạo `PrismaClient` mà không truyền adapter. Xem lại `src/server/db.ts` ở Mục 18.9, và tìm trong toàn bộ `src/` xem còn chỗ nào gọi `new PrismaClient()` không.

**`Cannot find module '@/generated/prisma/client'`.** Chưa chạy `prisma generate`, hoặc `output` trong generator trỏ sai chỗ. Chạy `npx prisma generate` rồi kiểm tra thư mục `src/generated/prisma/` đã có file chưa.

**`FATAL: sorry, too many clients already`.** Xem hộp CHẾ ĐỘ HỎNG ở Mục 18.9. Cách chữa nhanh: `docker compose restart db`.

**`migrate dev` hỏi có muốn reset database không.** Database đang lệch khỏi lịch sử migration. Trên máy local, chấp nhận reset rồi chạy lại `npm run db:seed` là xong. Trên bất kỳ database nào có dữ liệu thật, **không bao giờ** trả lời có — dừng lại và tìm hiểu vì sao lệch.

**Chữ tiếng Việt hiện thành dấu hỏi hoặc ký tự lạ trong psql.** Đây là vấn đề của terminal chứ không phải của database. Trên PowerShell, gõ `chcp 65001` để chuyển sang UTF-8 rồi mở lại psql.

**Đọc thêm ở đâu.** `prisma.io/docs` là nguồn duy nhất đáng tin, và khi đọc hãy kiểm tra thanh chọn version ở góc trên bên phải có đang là 7 không — tài liệu Prisma giữ cả bản cũ, và giao diện hai bản trông giống hệt nhau. Với Docker Compose, `docs.docker.com/compose` có phần tham chiếu đầy đủ mọi khoá. Với Postgres, `postgresql.org/docs/17` chia theo phiên bản rất rõ ràng.

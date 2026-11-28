# Phụ lục B — Mọi lệnh terminal dùng trong sách

Bảng tra. Mỗi lệnh ghi rõ **chạy ở đâu**, vì phần lớn thời gian mất vì gõ đúng
lệnh ở sai thư mục.

Quy ước: mọi lệnh có ghi *"trong thư mục dự án"* nghĩa là thư mục `lostlink-school/`
— nơi có `package.json`. Gõ `pwd` (Git Bash) hoặc `cd` (PowerShell) để biết mình
đang ở đâu.

---

## B.1 Di chuyển và xem file

| Việc | Git Bash | PowerShell |
|---|---|---|
| Xem đang ở đâu | `pwd` | `cd` hoặc `Get-Location` |
| Liệt kê file | `ls -la` | `ls` hoặc `Get-ChildItem` |
| Vào thư mục | `cd ten-thu-muc` | `cd ten-thu-muc` |
| Lên một cấp | `cd ..` | `cd ..` |
| Về thư mục nhà | `cd ~` | `cd ~` |
| Tạo thư mục | `mkdir ten` | `New-Item -ItemType Directory ten` |
| Tạo thư mục nhiều cấp | `mkdir -p a/b/c` | `New-Item -ItemType Directory -Force a/b/c` |
| Xem nội dung file | `cat file.txt` | `Get-Content file.txt` |
| Xem 20 dòng đầu | `head -20 file.txt` | `Get-Content file.txt -TotalCount 20` |
| Xem 20 dòng cuối | `tail -20 file.txt` | `Get-Content file.txt -Tail 20` |
| Tìm chữ trong file | `grep "chuoi" file.txt` | `Select-String "chuoi" file.txt` |
| Tìm file theo tên | `find . -name "*.ts"` | `Get-ChildItem -Recurse -Filter *.ts` |
| Xoá file | `rm file.txt` | `Remove-Item file.txt` |
| Xoá thư mục | `rm -rf ten` | `Remove-Item -Recurse -Force ten` |
| Chép file | `cp a.txt b.txt` | `Copy-Item a.txt b.txt` |
| Đổi tên hoặc di chuyển | `mv a.txt b.txt` | `Move-Item a.txt b.txt` |

> **CẨN THẬN.** `rm -rf` và `Remove-Item -Recurse -Force` xoá không hỏi lại và
> không vào thùng rác. Chạy `ls` trước để chắc chắn bạn đang ở đúng chỗ.

---

## B.2 Kiểm tra công cụ đã cài

```bash
node -v          # phải in ra v20 trở lên, dự án này dùng v24
npm -v
git --version
docker -v
npx prisma -v    # in ra version Prisma CLI và các engine
```

---

## B.3 Git

| Việc | Lệnh | Chạy ở đâu |
|---|---|---|
| Khởi tạo repository | `git init` | thư mục dự án |
| Đặt tên và email | `git config --global user.name "Trần Minh Đức"` | bất kỳ đâu |
| | `git config --global user.email "duc@example.com"` | |
| Xem trạng thái | `git status` | thư mục dự án |
| Xem thay đổi chưa staged | `git diff` | thư mục dự án |
| Xem thay đổi đã staged | `git diff --staged` | thư mục dự án |
| Đưa file vào staging | `git add ten-file` | thư mục dự án |
| Đưa tất cả vào staging | `git add .` | thư mục dự án |
| Tạo commit | `git commit -m "feat: them trang ban do"` | thư mục dự án |
| Xem lịch sử | `git log --oneline --graph -20` | thư mục dự án |
| Tạo nhánh và chuyển sang | `git switch -c ten-nhanh` | thư mục dự án |
| Chuyển nhánh | `git switch ten-nhanh` | thư mục dự án |
| Gộp nhánh | `git merge ten-nhanh` | thư mục dự án |
| Bỏ thay đổi ở một file | `git restore ten-file` | thư mục dự án |
| Gỡ file khỏi staging | `git restore --staged ten-file` | thư mục dự án |
| Nối tới GitHub | `git remote add origin <url>` | thư mục dự án |
| Đẩy lần đầu | `git push -u origin main` | thư mục dự án |
| Đẩy các lần sau | `git push` | thư mục dự án |
| Kéo về | `git pull` | thư mục dự án |
| Tải một repo về | `git clone <url>` | thư mục cha |

> **`git restore` xoá thay đổi vĩnh viễn.** Nó không có Ctrl+Z. Chạy `git diff`
> trước để nhìn thứ mình sắp mất.

---

## B.4 npm

| Việc | Lệnh |
|---|---|
| Cài mọi thư viện trong `package.json` | `npm install` |
| Thêm một thư viện | `npm i ten-goi` |
| Thêm thư viện chỉ dùng khi phát triển | `npm i -D ten-goi` |
| Gỡ một thư viện | `npm uninstall ten-goi` |
| Xem version mới nhất của một gói | `npm view ten-goi version` |
| Xem mọi version có sẵn | `npm view ten-goi versions` |
| Chạy một script trong `package.json` | `npm run ten-script` |
| Chạy một công cụ không cần cài | `npx ten-cong-cu` |

Tất cả đều chạy trong thư mục dự án.

---

## B.5 Mọi lệnh của LostLink School

Đọc từ `package.json` thật. Tất cả chạy trong thư mục dự án.

### Dựng lần đầu

```bash
cp .env.example .env      # tạo file cấu hình (PowerShell: Copy-Item .env.example .env)
npm install               # cài thư viện
npm run setup             # bật database, sinh client, migrate, seed
npm run dev               # chạy, mở http://localhost:3000
```

`npm run setup` gộp bốn lệnh: `npm install && npm run db:up && npm run db:generate
&& npm run db:migrate && npm run db:seed`.

### Chạy hằng ngày

| Lệnh | Nó làm gì |
|---|---|
| `npm run dev` | Chạy ở chế độ phát triển, tự nạp lại khi bạn lưu file |
| `npm run build` | Dựng bản production. Chạy trước khi deploy để chắc không lỗi |
| `npm run start` | Chạy bản đã dựng. Phải `build` trước |
| `npm run typecheck` | Kiểm type toàn dự án mà không dựng |
| `npm run lint` | Kiểm quy ước code |
| `npm run format` | Định dạng lại toàn bộ code bằng Prettier |

### Database

| Lệnh | Nó làm gì |
|---|---|
| `npm run db:up` | Bật PostgreSQL trong Docker |
| `npm run db:down` | Tắt container (dữ liệu vẫn còn) |
| `npm run db:generate` | Sinh Prisma Client từ schema |
| `npm run db:migrate` | Tạo và áp dụng migration mới từ thay đổi trong schema |
| `npm run db:deploy` | Áp dụng migration đã có, không tạo mới. Dùng cho production |
| `npm run db:push` | Đẩy schema thẳng vào database, không sinh migration. Chỉ khi nghịch thử |
| `npm run db:seed` | Nạp lại dữ liệu mẫu |
| `npm run db:studio` | Mở giao diện xem database ở trình duyệt |
| `npm run db:reset` | Xoá sạch, migrate lại từ đầu, rồi seed |

### Test

| Lệnh | Nó làm gì |
|---|---|
| `npm test` | Chạy 140 test đơn vị một lần |
| `npm run test:watch` | Chạy lại tự động mỗi khi bạn lưu file |
| `npm run test:cov` | Chạy kèm báo cáo coverage |
| `npm run e2e` | Chạy 28 test end-to-end bằng trình duyệt thật |
| `npm run e2e:ui` | Mở giao diện xem lại từng bước test |

Chạy một file test riêng:
```bash
npx vitest run tests/score.test.ts
npx playwright test --project=chromium e2e/02-bao-tin.spec.ts
```

Chạy một test theo tên:
```bash
npx vitest run -t "cặp đúng luôn được chấm cao hơn"
npx playwright test -g "đi hết năm bước"
```

---

## B.6 Docker

Tất cả chạy trong thư mục dự án (nơi có `docker-compose.yml`).

| Việc | Lệnh |
|---|---|
| Bật database | `docker compose up -d` |
| Tắt (giữ dữ liệu) | `docker compose down` |
| Tắt và **xoá cả dữ liệu** | `docker compose down -v` |
| Xem container đang chạy | `docker compose ps` |
| Xem log | `docker compose logs db` |
| Xem log liên tục | `docker compose logs -f db` |
| Kiểm database sẵn sàng chưa | `docker exec lostlink-db pg_isready -U lostlink -d lostlink` |
| Vào dòng lệnh psql | `docker exec -it lostlink-db psql -U lostlink -d lostlink` |
| Chạy một câu SQL | `docker exec lostlink-db psql -U lostlink -d lostlink -c "SELECT count(*) FROM items;"` |

### Vài lệnh psql đáng nhớ

Sau khi vào psql bằng lệnh ở trên:

| Lệnh | Nó làm gì |
|---|---|
| `\dt` | Liệt kê mọi table |
| `\d items` | Xem cấu trúc table `items` |
| `\di items_*` | Liệt kê index của `items` |
| `\dx` | Liệt kê extension đã cài (`pg_trgm` phải có) |
| `\q` | Thoát |

---

## B.7 Prisma

| Việc | Lệnh |
|---|---|
| Sinh client sau khi sửa schema | `npx prisma generate` |
| Tạo migration mới | `npx prisma migrate dev --name ten_mo_ta` |
| Tạo migration mà chưa chạy | `npx prisma migrate dev --name ten --create-only` |
| Áp dụng migration lên production | `npx prisma migrate deploy` |
| Xem trạng thái migration | `npx prisma migrate status` |
| Đặt lại database | `npx prisma migrate reset --force` |
| Mở giao diện xem dữ liệu | `npx prisma studio` |
| Định dạng lại schema | `npx prisma format` |
| Kiểm schema có hợp lệ không | `npx prisma validate` |

> **`--create-only` dùng khi nào.** Khi bạn cần thêm SQL viết tay vào migration —
> ví dụ index GIN hay extension mà Prisma không khai báo được. Tạo file trước,
> sửa, rồi mới chạy `npx prisma migrate deploy`.

---

## B.8 Playwright

| Việc | Lệnh |
|---|---|
| Cài trình duyệt (một lần) | `npx playwright install chromium` |
| Chạy toàn bộ | `npx playwright test` |
| Chỉ chạy trên máy tính | `npx playwright test --project=chromium` |
| Chỉ chạy trên mobile | `npx playwright test --project=mobile` |
| Mở giao diện xem từng bước | `npx playwright test --ui` |
| Xem trình duyệt chạy thật | `npx playwright test --headed` |
| Chạy chậm lại để nhìn | `npx playwright test --headed --slow-mo=500` |
| Xem báo cáo lần chạy gần nhất | `npx playwright show-report` |
| Xem lại trace của một test đỏ | `npx playwright show-trace test-results/.../trace.zip` |

---

## B.9 Deploy

| Việc | Lệnh | Chạy ở đâu |
|---|---|---|
| Sinh `AUTH_SECRET` (Git Bash) | `openssl rand -base64 32` | bất kỳ đâu |
| Sinh `AUTH_SECRET` (PowerShell) | `[Convert]::ToBase64String((1..32 \| ForEach-Object { Get-Random -Max 256 }))` | bất kỳ đâu |
| Kiểm build trước khi deploy | `npm run build` | thư mục dự án |
| Áp dụng migration lên production | `npx prisma migrate deploy` | thư mục dự án, với `DATABASE_URL` trỏ production |

---

## B.10 Gỡ rối

| Tình huống | Lệnh |
|---|---|
| Xem gì đang giữ cổng 3000 (PowerShell) | `Get-NetTCPConnection -LocalPort 3000 -State Listen` |
| Tắt tiến trình giữ cổng 3000 (PowerShell) | `Get-NetTCPConnection -LocalPort 3000 -State Listen \| Select-Object -ExpandProperty OwningProcess -Unique \| ForEach-Object { Stop-Process -Id $_ -Force }` |
| Xoá cache của Next | `rm -rf .next` |
| Cài lại toàn bộ thư viện | `rm -rf node_modules package-lock.json && npm install` |
| Gỡ khoá migration bị kẹt | `docker exec lostlink-db psql -U lostlink -d lostlink -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='lostlink' AND pid <> pg_backend_pid();"` |
| Xem một biến môi trường (Git Bash) | `echo $DATABASE_URL` |
| Xem một biến môi trường (PowerShell) | `$env:DATABASE_URL` |

> **Cài lại `node_modules` là cách cuối cùng, không phải cách đầu tiên.** Nó mất
> vài phút và thường không phải nguyên nhân. Thử ba việc rẻ hơn trước: đọc kỹ
> thông báo lỗi, nhớ lại thay đổi gần nhất, và xoá `.next`.

---

## B.11 Trình tự chạy được, từ máy trống tới trang chạy

Chép nguyên khối này khi bạn phải dựng lại từ đầu.

```bash
# 1. Lấy code về
git clone <url-repo>
cd lostlink-school

# 2. Cấu hình
cp .env.example .env
#    Mở .env, điền AUTH_SECRET. Các biến khác để nguyên là chạy được ở local.

# 3. Cài và dựng
npm install
npm run db:up
#    Chờ tới khi lệnh dưới in ra "accepting connections"
docker exec lostlink-db pg_isready -U lostlink -d lostlink
npm run db:generate
npm run db:migrate
npm run db:seed

# 4. Kiểm mọi thứ ổn
npm run typecheck
npm run lint
npm test

# 5. Chạy
npm run dev
#    Mở http://localhost:3000
#    Đăng nhập: duc@lostlink.school / lostlink123
```

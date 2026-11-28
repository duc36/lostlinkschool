# Chương 3 — Git và GitHub

> **Sau chương này bạn làm được gì**
> - Khởi tạo một repository cho thư mục dự án và ghi lại từng bước thay đổi bằng commit có nội dung đọc được
> - Đọc `git status`, `git log`, `git diff` để biết mình đang đứng ở đâu trong lịch sử của dự án
> - Tạo branch, merge branch, và tự tay sửa một merge conflict từ đầu đến cuối mà không cần ai gỡ hộ
> - Đẩy code lên GitHub, mở pull request, và lấy dự án về một máy khác bằng `git clone`
> - Quay ngược lại khi lỡ tay xoá file, commit nhầm, hoặc commit cả mật khẩu vào lịch sử
>
> **Bạn cần có trước:** Chương 1 (terminal, đường dẫn thư mục), Git đã cài theo Chương 03 phần Mở đầu, một tài khoản GitHub.  **Thời gian ước lượng:** 150 phút

Hãy mở thư mục `Documents` trên máy bạn ra và nhìn thật lâu. Nếu bạn từng làm bài tập nhóm, gần như chắc chắn ở đó có một dãy file trông giống thế này: `bai_tap.docx`, `bai_tap_v2.docx`, `bai_tap_final.docx`, `bai_tap_final_sua.docx`, `bai_tap_final_v2_that_su_cuoi.docx`, và nếu hôm đó có thầy trả bài, thêm một cái nữa tên `bai_tap_final_v2_that_su_cuoi_SUA_THEO_THAY.docx`.

Dãy file đó là một hệ thống quản lý phiên bản. Nó thật sự là một hệ thống — có quy ước đặt tên, có thứ tự thời gian, có cả cách đánh dấu bản nào là bản nộp. Vấn đề không nằm ở chỗ nó thô sơ. Vấn đề nằm ở chỗ nó trả lời được rất ít câu hỏi. Bạn không biết giữa `final` và `final_sua` đã đổi những gì. Bạn không biết đoạn kết luận ở trang cuối xuất hiện lần đầu ở bản nào. Khi bạn của bạn gửi lại một bản nữa qua Zalo, bạn không có cách nào ghép phần nó sửa vào phần bạn sửa, ngoài việc mở hai cửa sổ Word cạnh nhau và đọc bằng mắt. Và nếu chẳng may bạn lưu đè, phần cũ biến mất vĩnh viễn.

Với một bài tập Word, cái giá của những vấn đề đó là một buổi tối bực mình. Với LostLink School — hệ thống mà bạn sẽ dựng suốt cuốn sách này, gồm hàng trăm file code liên quan chằng chịt với nhau — cái giá là dự án không thể tiếp tục. Bạn sẽ sửa một chỗ, ba chỗ khác hỏng, và bạn không còn cách nào quay về trạng thái lúc mọi thứ còn chạy được.

Chương này giới thiệu Git — một công cụ chuyên làm đúng việc đó — và GitHub, nơi cất bản sao của dự án trên Internet. Hai cái tên hay bị nói liền nhau nên nhiều người tưởng là một. Chúng khác nhau, và phân biệt được ngay từ đầu sẽ tiết kiệm cho bạn rất nhiều nhầm lẫn về sau.

## 3.1 Version control giải quyết đúng bốn vấn đề

**Git** là một **version control system** — hệ thống ghi lại lịch sử thay đổi của một tập hợp file. Nó chạy hoàn toàn trên máy của bạn, không cần Internet, và không cần tài khoản gì cả. **GitHub** là một dịch vụ web giữ bản sao của những lịch sử đó trên máy chủ của họ, kèm giao diện để nhiều người cùng nhìn vào một dự án. Git là công cụ; GitHub là một nơi để đặt kết quả của công cụ ấy. Bạn dùng Git được mà không cần GitHub. Ngược lại thì không.

Bốn vấn đề Git giải quyết, theo đúng thứ tự bạn sẽ gặp chúng.

Thứ nhất là **lịch sử**. Mỗi lần bạn nói với Git "chốt trạng thái hiện tại lại", nó lưu một bản chụp toàn bộ dự án tại thời điểm đó, kèm thời gian, tên người làm, và một dòng mô tả do bạn viết. Bản chụp ấy gọi là một **commit** — một lần ghi thay đổi vào lịch sử. Ba tháng sau bạn vẫn xem lại được dự án hôm nay trông ra sao.

Thứ hai là **so sánh**. Git biết chính xác giữa hai commit bất kỳ, dòng nào được thêm, dòng nào bị xoá, ở file nào. Không phải "file này có vẻ khác", mà là từng dòng một.

Thứ ba là **quay lui**. Vì mọi commit đều còn nguyên, bạn quay về bất kỳ điểm nào trong quá khứ được, và quay lại hiện tại cũng được. Đây là thứ đổi hẳn cách bạn làm việc: khi biết chắc mình quay lui được, bạn dám thử những thay đổi lớn.

Thứ tư là **làm song song**. Bạn dựng tính năng bản đồ trong khi bạn cùng nhóm dựng form báo mất đồ, hai người sửa cùng lúc, rồi ghép lại. Git có cơ chế riêng cho việc này gọi là **branch** — một nhánh lịch sử tách ra chạy song song.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy tưởng tượng một cuốn sổ ghi chép mà mỗi lần bạn viết xong một đoạn, có người chụp lại nguyên trang rồi dán vào một cuốn album theo thứ tự ngày tháng, kèm một dòng bạn tự ghi: "hôm nay thêm phần địa chỉ". Album đó không bao giờ mất trang nào. Bạn giở lại được trang của tuần trước, đặt nó cạnh trang hôm nay và thấy ngay chỗ nào khác. Nếu hai người cùng chép cuốn sổ ấy ở hai nơi, có một cách chuẩn để nhập hai bản chép làm một mà không ai phải chép tay lại từ đầu.

## 3.2 Khai báo bạn là ai, một lần cho tất cả

Trước khi tạo commit đầu tiên, Git cần biết tên và email của bạn để ghi vào mỗi commit. Nếu bỏ qua bước này, lần commit đầu tiên sẽ dừng lại với một thông báo dài yêu cầu bạn khai báo, và lúc đó bạn sẽ hoang mang giữa chừng.

```bash
# chạy ở bất kỳ thư mục nào, một lần duy nhất trên máy này
git config --global user.name "Nguyen Van Duc"
git config --global user.email "duc@example.com"
git config --global init.defaultBranch main
```

Cờ `--global` nghĩa là cấu hình này áp dụng cho mọi dự án trên máy, không riêng dự án nào. Dòng thứ ba đặt tên nhánh mặc định là `main`; nếu không đặt, Git cũ hơn dùng tên `master` và bạn sẽ lệch với hướng dẫn trong sách này cũng như với GitHub. Email nên trùng với email bạn đăng ký GitHub, để GitHub gắn commit vào đúng tài khoản của bạn.

Kiểm tra lại bằng `git config --list --global`. Nếu ba dòng vừa gõ hiện ra, xong.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mọi lệnh trong chương này gõ trong **PowerShell** trên Windows 11. Mở bằng cách nhấn phím Windows, gõ `powershell`, Enter. Riêng những lệnh có ghi chú `# chạy trong thư mục lostlink-school/` thì trước khi gõ, bạn phải chuyển vào đúng thư mục đó bằng `cd`. Gõ `pwd` để xem mình đang đứng ở thư mục nào — đây là lệnh bạn nên gõ theo phản xạ mỗi khi một lệnh Git báo lỗi lạ.

## 3.3 Ba vùng, và đây là chỗ hầu hết người mới bị rối

Phần lớn sự khó hiểu của Git nằm ở một chi tiết: khi bạn sửa một file, thay đổi ấy chưa nằm trong lịch sử. Nó phải đi qua hai bước, không phải một. Git chia không gian làm việc thành ba vùng.

```text
   máy của bạn
 ┌──────────────────────────────────────────────────────────────────────┐
 │                                                                      │
 │  WORKING DIRECTORY        STAGING AREA           REPOSITORY          │
 │  (thư mục thật, bạn       (giỏ hàng: những       (.git/ — lịch sử,   │
 │   mở bằng File            thứ sẽ vào commit       không xoá được      │
 │   Explorer và sửa)         kế tiếp)               bằng tay)          │
 │                                                                      │
 │   index.html  ──────►  index.html  ──────────►  commit a3f9c21       │
 │                git add            git commit     "feat: them trang    │
 │   style.css                                       bao mat do"         │
 │   (sửa nhưng chưa add,                                                │
 │    sẽ KHÔNG vào commit)                                               │
 │                                                                      │
 │         ◄────────────────────────────────────────────                │
 │                    git restore / git checkout                        │
 └──────────────────────────────────────────────────────────────────────┘
```

*Một file chỉ vào lịch sử khi đã đi hết hai chặng: `git add` rồi `git commit`. Quên chặng đầu là lý do phổ biến nhất khiến một commit thiếu mất file bạn tưởng đã lưu.*

**Working directory** là thư mục thật trên ổ đĩa, thứ bạn thấy khi mở File Explorer. Bạn sửa file ở đây bằng VS Code như bình thường. Git nhìn thấy mọi thay đổi ở vùng này nhưng không tự làm gì cả.

**Staging area** — còn gọi là **index** — là một danh sách trung gian chứa những thay đổi bạn đã chọn để đưa vào commit kế tiếp. Hình dung nó như cái giỏ hàng trong siêu thị: bạn đi khắp cửa hàng (working directory), bỏ vào giỏ những món định mua (`git add`), rồi ra quầy thanh toán một lượt (`git commit`). Món nào không bỏ vào giỏ thì không được tính tiền, dù bạn có cầm nó đi khắp cửa hàng.

**Repository** là thư mục ẩn `.git/` nằm ngay trong dự án. Toàn bộ lịch sử nằm ở đó. Bạn không bao giờ mở nó ra sửa bằng tay.

Vì sao lại cần vùng giữa, thay vì commit thẳng? Vì trong một buổi làm việc bạn thường đụng vào nhiều thứ không liên quan nhau: sửa một lỗi ở form, đổi màu một cái nút, thêm ghi chú vào file README. Nếu gộp cả ba vào một commit, sáu tháng sau khi lỗi ở form quay lại, bạn không thể quay lui riêng phần sửa form mà không kéo theo màu nút. Staging area cho bạn chia một buổi làm việc lộn xộn thành nhiều commit gọn gàng, mỗi commit một ý.

> **ĐÁNH ĐỔI.** Staging area là chỗ Git khó học hơn hẳn các công cụ khác — Dropbox hay Google Docs lưu tự động, không bắt bạn nghĩ. Cái giá là bạn phải nhớ hai lệnh thay vì không lệnh nào. Cái được là quyền kiểm soát từng dòng đi vào lịch sử. Nếu dự án của bạn là một file văn bản cá nhân không ai đọc, cái giá đó không đáng. Với code có người khác đọc lại, nó đáng. Trong ba tháng tới bạn sẽ commit vài trăm lần, và mỗi commit gọn gàng là một lần bạn tự cứu mình trong tương lai.

## 3.4 Vòng đời một commit, gõ từng lệnh một

Ta làm thật. Tạo một thư mục dự án, khởi tạo Git, tạo một file, và commit.

```bash
# chạy trong thư mục bạn muốn đặt dự án, ví dụ D:\PROJECTS
mkdir lostlink-school
cd lostlink-school
git init
```

`git init` tạo thư mục ẩn `.git/` và báo `Initialized empty Git repository`. Từ giây phút này, thư mục `lostlink-school` là một repository. Không có gì thay đổi với các file của bạn; chỉ có một cuốn sổ trống vừa được đặt vào góc phòng.

Tạo một file để có thứ mà commit:

```bash
# chạy trong thư mục lostlink-school/
echo "# LostLink School" > README.md
git status
```

`git status` là lệnh bạn sẽ gõ nhiều nhất trong đời làm Git. Nó trả lời câu hỏi "bây giờ đang thế nào". Kết quả:

```text
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        README.md

nothing added to commit but untracked files present (use "git add" to track)
```

Đọc từng phần. `On branch main` — bạn đang ở nhánh `main`. `No commits yet` — lịch sử còn trống. `Untracked files` — Git nhìn thấy `README.md` nhưng chưa theo dõi nó, tức file này chưa từng được add lần nào. Git luôn kèm gợi ý lệnh tiếp theo trong dấu ngoặc; hãy đọc chúng, chúng gần như luôn đúng.

```bash
# chạy trong thư mục lostlink-school/
git add README.md
git status
```

Bây giờ `README.md` chuyển sang mục `Changes to be committed`. File đã nằm trong giỏ hàng. Thanh toán:

```bash
# chạy trong thư mục lostlink-school/
git commit -m "chore: khoi tao repository"
```

Cờ `-m` kèm theo dòng mô tả. Nếu bỏ `-m`, Git mở một trình soạn thảo văn bản trong terminal và rất nhiều người mới bị kẹt ở đó — nếu lỡ rơi vào màn hình lạ đầy chữ, nhấn `Esc` rồi gõ `:q!` và Enter để thoát.

Xem lịch sử:

```bash
# chạy trong thư mục lostlink-school/
git log --oneline --graph --decorate
```

Một dòng cho mỗi commit, kèm bảy ký tự đầu của mã băm. Mỗi commit có một mã định danh dài bốn mươi ký tự hex, ví dụ `a3f9c21d4b...`, tính từ chính nội dung commit. Bạn hầu như luôn chỉ dùng bảy ký tự đầu.

Sửa file rồi xem Git nói gì:

```bash
# chạy trong thư mục lostlink-school/
echo "He thong bao mat do cho truong hoc." >> README.md
git diff
```

`git diff` so sánh **working directory** với **staging area**, tức là "những gì tôi vừa sửa mà chưa add". Dòng bắt đầu bằng `+` là dòng thêm vào, `-` là dòng bị xoá. Sau khi `git add`, `git diff` sẽ không hiện gì nữa — vì lúc đó working directory và staging area đã giống nhau. Muốn xem cái đang nằm trong giỏ hàng, gõ `git diff --staged`.

Ba lệnh `status`, `diff`, `log` trả lời ba câu hỏi khác nhau và bạn nên tập phản xạ dùng đúng cái: *đang thế nào* (`status`), *khác chỗ nào* (`diff`), *đã đi qua những đâu* (`log`).

> **DỪNG LẠI VÀ THỬ.** Năm phút. Trong `lostlink-school/`, tạo hai file bằng `echo "a" > mot.txt` và `echo "b" > hai.txt`. Chỉ `git add mot.txt`, rồi gõ `git status` và đọc kỹ: một file ở mục `Changes to be committed`, một file ở mục `Untracked files`. Commit lại, rồi `git log --oneline`. Kiểm tra xem `hai.txt` có nằm trong commit vừa rồi không bằng `git show --stat HEAD`. Bạn vừa tự tay dựng lại đúng cái lỗi mà mọi người mới đều mắc: commit thiếu file.

## 3.5 `.gitignore`, và vì sao `node_modules` không bao giờ được commit

Không phải file nào trong thư mục dự án cũng đáng đưa vào lịch sử. Ba nhóm nên bị loại hẳn.

Nhóm thứ nhất là thứ máy tự sinh ra được. Khi bạn chạy `npm install` ở Chương 17, npm tải về hàng nghìn thư viện và đặt vào thư mục `node_modules/`. Thư mục đó thường nặng vài trăm megabyte và chứa hàng chục nghìn file. Toàn bộ nội dung của nó được tái tạo lại chính xác từ hai file rất nhỏ là `package.json` và `package-lock.json`. Commit `node_modules` là commit thứ mà bất kỳ ai cũng dựng lại được bằng một lệnh, đổi lại repository phình lên hàng trăm megabyte, mọi lần `git status` chậm đi vài giây, và mọi merge trở thành cực hình. Cùng nhóm này còn có `.next/` — kết quả build của Next.js — và `dist/`, `build/`.

Nhóm thứ hai là **credential** — thông tin đăng nhập. File `.env` chứa mật khẩu database, khoá API. Một khi đã commit, chúng nằm trong lịch sử vĩnh viễn, và nếu repository từng được push lên GitHub công khai thì phải coi như đã lộ, kể cả sau khi bạn xoá file đi. Có những chương trình quét GitHub liên tục để tìm khoá bị lộ, tính bằng giây chứ không phải giờ.

Nhóm thứ ba là rác của hệ điều hành và trình soạn thảo: `Thumbs.db` do Windows sinh, `.DS_Store` trên macOS, thư mục `.vscode/` chứa cấu hình riêng của máy bạn.

Cách bảo Git bỏ qua chúng là một file tên `.gitignore` đặt ở gốc dự án. Tên bắt đầu bằng dấu chấm, không có phần mở rộng.

```gitignore
# lostlink-school/.gitignore

# thu vien tai ve, tai tao duoc tu package-lock.json
node_modules/

# ket qua build cua Next.js
.next/
out/
build/

# bien moi truong va credential
.env
.env.local
.env*.local

# log
npm-debug.log*
*.log

# rac cua he dieu hanh va editor
Thumbs.db
.DS_Store
.vscode/*
!.vscode/extensions.json
```

Dòng có dấu `#` là comment. Dấu `/` cuối tên nghĩa là "chỉ khớp thư mục". Dấu `*` khớp bất kỳ chuỗi ký tự nào, nên `*.log` khớp mọi file kết thúc bằng `.log`. Dấu `!` ở đầu là ngoại lệ: dòng cuối nói "bỏ qua toàn bộ `.vscode/` trừ file `extensions.json`", vì file đó là danh sách extension nên cài, đáng chia sẻ cho cả nhóm.

`.gitignore` chỉ có tác dụng với file **chưa được track**. Nếu bạn lỡ commit `node_modules` rồi mới thêm dòng ignore, Git vẫn tiếp tục theo dõi nó. Phải gỡ ra khỏi index trước:

```bash
# chạy trong thư mục lostlink-school/
git rm -r --cached node_modules
git commit -m "chore: ngung track node_modules"
```

`--cached` nghĩa là chỉ gỡ khỏi staging area và lịch sử về sau, không xoá file thật trên đĩa. Bỏ `--cached` đi là xoá thật.

> **CHẾ ĐỘ HỎNG.** Bạn commit `.env` chứa mật khẩu database, rồi push lên GitHub. Dấu hiệu: mở repository trên GitHub thấy file `.env` hiện trong danh sách file. Sửa theo thứ tự này, không đảo thứ tự. Bước một, **đổi ngay mật khẩu và khoá API đó ở nơi cấp chúng** — Neon, Google Cloud, bất cứ đâu — vì khoá cũ phải coi như đã nằm trong tay người khác. Bước hai, thêm `.env` vào `.gitignore` và chạy `git rm --cached .env`, commit, push. Bước ba, nếu repository là public và bạn muốn xoá cả dấu vết trong lịch sử, dùng công cụ `git filter-repo`; nhưng đừng coi bước ba là biện pháp cứu — bước một mới là. Rất nhiều người làm bước hai rồi yên tâm, và đó là hiểu sai nguy hiểm nhất trong cả chương này.

> **TỪ HỆ THỐNG THẬT.** Trong LostLink School, `.gitignore` nằm ở gốc thư mục dự án, cạnh `package.json` và `docker-compose.yml` (xem cây thư mục ở `_meta/PROJECT_BRIEF.md`, mục 3). File `.env.example` thì ngược lại — được commit có chủ đích. Nó liệt kê **tên** của mọi biến môi trường mà dự án cần, với giá trị rỗng hoặc giả, để người mới clone về biết mình phải điền những gì. Quy ước "commit `.env.example`, không commit `.env`" xuất hiện ở hầu hết dự án Node và bạn nên coi nó là mặc định.

## 3.6 Branch: tách một nhánh để thử mà không phá thứ đang chạy

Đến lúc này lịch sử của bạn là một đường thẳng: commit này nối commit kia. **Branch** là một nhánh tách ra từ đường thẳng ấy, để bạn làm một việc riêng mà không đụng vào nhánh chính.

Hình dung bạn đang viết một bài luận đã nộp được cho thầy đọc. Bạn muốn thử viết lại hẳn phần mở bài theo hướng khác, nhưng chưa chắc hướng mới hay hơn. Cách an toàn là photo bài ra một bản, viết nháp trên bản photo, và chỉ khi thấy tốt hơn mới chép vào bài chính. Branch làm đúng việc đó, nhưng không tốn giấy: Git chỉ ghi thêm một cái tên trỏ vào một commit, nên tạo branch tốn gần như không có chi phí gì.

```bash
# chạy trong thư mục lostlink-school/
git switch -c feat/trang-bao-mat
```

`switch -c` nghĩa là tạo branch mới rồi chuyển sang nó luôn (`-c` là create). Gõ `git branch` để xem danh sách branch, dấu sao đánh dấu branch bạn đang đứng.

Từ đây mọi commit bạn tạo đều rơi vào nhánh `feat/trang-bao-mat`. Nhánh `main` đứng yên tại chỗ cũ. Quay về `main` bằng `git switch main`, và bạn sẽ thấy các file trong thư mục *đổi nội dung ngay lập tức* trở lại trạng thái của `main`. Lần đầu nhìn thấy File Explorer tự thay đổi như vậy hơi giật mình, nhưng đó chính là việc Git làm: nó viết lại working directory cho khớp với branch bạn vừa chuyển sang.

Về tên branch, quy ước phổ biến là `<loại>/<mô-tả-ngắn>`, dùng dấu gạch ngang thay khoảng trắng, không dấu tiếng Việt: `feat/qr-scanner`, `fix/form-validate-sdt`, `docs/huong-dan-cai-dat`. Đây là quy ước tuỳ ý, không phải luật của Git — Git chấp nhận gần như mọi tên. Nhưng khi nhóm có mười branch cùng lúc, một tên tốt tiết kiệm rất nhiều lần phải hỏi nhau.

Xong việc trên nhánh, ghép nó trở lại `main`:

```bash
# chạy trong thư mục lostlink-school/
git switch main
git merge feat/trang-bao-mat
git branch -d feat/trang-bao-mat
```

Thứ tự quan trọng: bạn phải **đứng ở nhánh nhận** rồi mới merge nhánh kia vào. Câu `git merge X` đọc là "kéo X vào chỗ tôi đang đứng". Lệnh cuối xoá cái tên branch đã dùng xong; các commit vẫn nằm nguyên trong lịch sử của `main`.

Nếu `main` không có commit nào mới kể từ lúc bạn tách nhánh, Git chỉ việc dời cái nhãn `main` tới trước — trường hợp này gọi là **fast-forward**, và bạn sẽ thấy chữ đó trong output. Nếu cả hai nhánh đều có commit mới, Git tạo thêm một **merge commit** để nối hai đường lại. Cả hai đều bình thường.

## 3.7 Conflict: khi hai người sửa cùng một dòng

Git ghép tự động được rất nhiều thứ. Hai người sửa hai file khác nhau: ghép được. Hai người sửa hai chỗ khác nhau trong cùng một file: vẫn ghép được. Nhưng khi hai người sửa **cùng một dòng** theo hai cách khác nhau, Git dừng lại. Nó không đoán, vì đoán sai thì hỏng lặng lẽ, và hỏng lặng lẽ là kiểu hỏng tệ nhất.

Ta dựng một conflict thật để bạn nhìn tận mắt. Bắt đầu từ `main`, tạo file slogan và commit:

```bash
# chạy trong thư mục lostlink-school/
git switch main
echo "Slogan: Nhat duoc do that lac" > slogan.txt
git add slogan.txt
git commit -m "docs: them slogan ban dau"
```

Tạo nhánh và sửa dòng đó theo một hướng:

```bash
# chạy trong thư mục lostlink-school/
git switch -c docs/slogan-moi
echo "Slogan: Nhat duoc khong con la chuyen may man" > slogan.txt
git commit -am "docs: doi slogan theo huong may man"
```

Cờ `-a` trong `commit -am` là viết tắt của "add mọi file **đã được track** rồi commit luôn". Nó tiện, nhưng chỉ dùng khi bạn chắc chắn muốn đưa hết mọi sửa đổi vào cùng một commit; file mới toanh vẫn phải `git add` thủ công.

Bây giờ quay về `main` và sửa **cùng dòng đó** theo hướng khác, giả vờ như bạn cùng nhóm vừa làm việc này:

```bash
# chạy trong thư mục lostlink-school/
git switch main
echo "Slogan: Tra lai tro thanh dieu de dang" > slogan.txt
git commit -am "docs: doi slogan theo huong tra lai"
git merge docs/slogan-moi
```

Git dừng lại:

```text
Auto-merging slogan.txt
CONFLICT (content): Merge conflict in slogan.txt
Automatic merge failed; fix conflicts and then commit the result.
```

Mở `slogan.txt` bằng VS Code. Nội dung bây giờ là:

```text
<<<<<<< HEAD
Slogan: Tra lai tro thanh dieu de dang
=======
Slogan: Nhat duoc khong con la chuyen may man
>>>>>>> docs/slogan-moi
```

Đọc bảy ký tự đánh dấu này cho kỹ, vì bạn sẽ gặp lại chúng nhiều lần. Khối giữa `<<<<<<< HEAD` và `=======` là phiên bản của nhánh **bạn đang đứng** — `HEAD` luôn nghĩa là "chỗ tôi đang ở". Khối giữa `=======` và `>>>>>>>` là phiên bản của nhánh **bạn đang kéo vào**, và tên nhánh đó ghi ngay sau bảy dấu lớn hơn.

Sửa conflict là việc của người, không phải của máy. Bạn quyết định kết quả cuối cùng nên là gì, rồi **xoá cả ba dòng đánh dấu**. Ở ví dụ này, câu slogan thật của LostLink gồm cả hai vế, nên kết quả đúng là ghép lại:

```text
Slogan: Nhat duoc khong con la chuyen may man - Tra lai tro thanh dieu de dang
```

Lưu file. Báo cho Git biết bạn đã xử lý xong, rồi hoàn tất merge:

```bash
# chạy trong thư mục lostlink-school/
git add slogan.txt
git commit -m "docs: gop hai ve slogan sau khi merge"
git log --oneline --graph
```

`git log --graph` bây giờ vẽ hai nhánh chụm lại thành một. Bạn vừa sửa xong một conflict.

Ba điều đáng nhớ. Thứ nhất, nếu file còn sót lại dù chỉ một dấu `<<<<<<<`, code sẽ hỏng và thông báo lỗi thường rất khó hiểu; hãy tìm kiếm chuỗi `<<<<<<<` trong toàn dự án trước khi commit. Thứ hai, giữa chừng mà thấy rối, `git merge --abort` đưa mọi thứ về trạng thái trước khi merge, không mất gì. Thứ ba, VS Code hiện sẵn bốn nút nhỏ phía trên vùng conflict — *Accept Current*, *Accept Incoming*, *Accept Both*, *Compare* — dùng chúng cũng được, nhưng hãy tự sửa bằng tay vài lần trước đã, để hiểu mình đang chọn cái gì.

> **CHẾ ĐỘ HỎNG.** Bạn merge, gặp conflict, hoảng, và gõ `git checkout .` hoặc đóng terminal đi làm việc khác. Dấu hiệu: `git status` báo `You have unmerged paths` và mọi lệnh commit tiếp theo đều từ chối chạy. Sửa theo thứ tự: gõ `git status` để xem danh sách file còn conflict; nếu muốn làm lại từ đầu thì `git merge --abort`; nếu muốn tiếp tục thì mở từng file trong danh sách, xoá hết dấu đánh dấu, `git add` từng file, rồi `git commit`. Repository chưa hỏng — Git chỉ đang đợi bạn.

## 3.8 GitHub: đưa lịch sử lên Internet

Đến đây toàn bộ lịch sử dự án chỉ nằm trên ổ đĩa máy bạn. Ổ đĩa hỏng thì mất hết, và bạn cùng nhóm không có cách nào xem được. **GitHub** giải quyết cả hai: nó giữ một bản sao trên máy chủ, gọi là **remote** — một repository ở xa mà repository trên máy bạn biết đường tới.

Đăng nhập github.com, bấm nút *New repository*, đặt tên `lostlink-school`, chọn Private nếu bạn chưa muốn công khai, và **không tích** ô "Add a README file" — vì bạn đã có sẵn README ở máy, tích vào sẽ tạo ra lịch sử lệch nhau và bạn sẽ gặp lỗi ngay ở lệnh push đầu tiên.

GitHub hiện ra một trang hướng dẫn kèm địa chỉ repository. Nối máy bạn với nó:

```bash
# chạy trong thư mục lostlink-school/
git remote add origin https://github.com/<ten-tai-khoan>/lostlink-school.git
git remote -v
git push -u origin main
```

`origin` là cái tên bạn đặt cho remote đó. Không có gì thần thánh ở chữ `origin`; đó chỉ là quy ước, gần như mọi dự án đều dùng nó cho remote chính. `git remote -v` in ra danh sách remote để bạn kiểm tra đã gõ đúng địa chỉ chưa.

`git push` đẩy các commit ở máy lên remote. Cờ `-u` (viết đầy đủ là `--set-upstream`) chỉ cần ở lần đầu: nó ghi nhớ rằng nhánh `main` ở máy tương ứng với nhánh `main` trên `origin`, để từ lần sau bạn gõ gọn `git push` là đủ.

Lần đầu push, một cửa sổ đăng nhập GitHub hiện lên. Đăng nhập bằng trình duyệt như bình thường. Windows lưu lại credential nên bạn không phải làm lại.

Chiều ngược lại là `git pull`, lấy commit mới từ remote về máy. Bạn cần nó khi bạn cùng nhóm đã push thứ gì đó, hoặc khi chính bạn sửa file trực tiếp trên giao diện web GitHub. Thói quen tốt: **pull trước khi bắt đầu làm việc mỗi ngày**, và pull một lần nữa trước khi push. Bỏ qua thói quen này là nguồn của phần lớn conflict không đáng có.

Còn `git clone` dùng khi bạn muốn lấy một dự án đã có về một máy trắng:

```bash
# chạy ở thư mục cha, ví dụ D:\PROJECTS
git clone https://github.com/<ten-tai-khoan>/lostlink-school.git
cd lostlink-school
```

`clone` làm ba việc trong một lệnh: tạo thư mục, tải toàn bộ lịch sử về, và tự đặt sẵn remote `origin`. Sau khi clone xong bạn không cần `git init` hay `git remote add` gì nữa.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Cuốn album ảnh ở mục trước đang nằm trong ngăn kéo nhà bạn. GitHub giống như gửi một bản sao của cả cuốn album vào một tủ ở thư viện thành phố. Mỗi lần bạn dán thêm trang mới ở nhà, bạn mang bản sao lên thư viện cập nhật — đó là push. Khi bạn của bạn cũng dán thêm trang vào bản ở thư viện, bạn mang bản của mình lên đối chiếu và chép về phần thiếu — đó là pull. Và nếu ai đó muốn có cuốn album từ con số không, họ mượn về chép nguyên cuốn — đó là clone.

## 3.9 Pull request: chỗ code được đọc trước khi vào nhánh chính

Merge trực tiếp vào `main` bằng `git merge` là chuyện của một người làm một mình. Khi có từ hai người trở lên, hoặc khi bạn muốn giữ `main` luôn ở trạng thái chạy được, quy trình chuẩn là **pull request** — viết tắt PR — một lời đề nghị chính thức trên GitHub: "tôi có nhánh này, xin ghép vào `main`, mời đọc trước".

Luồng đầy đủ, sáu bước:

```bash
# chạy trong thư mục lostlink-school/
git switch main
git pull
git switch -c feat/form-bao-mat
# ... sửa code, git add, git commit vài lần ...
git push -u origin feat/form-bao-mat
```

Sau lệnh push cuối, GitHub in ra ngay trong terminal một đường dẫn để mở PR. Mở nó, viết tiêu đề và phần mô tả nói rõ *bạn đã thay đổi gì và vì sao*, rồi bấm *Create pull request*.

Giá trị của PR nằm ở ba thứ. Nó cho người khác đọc từng dòng thay đổi trên giao diện web và để lại nhận xét gắn thẳng vào dòng đó. Nó cho phép chạy kiểm tra tự động — test, lint — và chặn merge nếu kiểm tra thất bại; phần này bạn sẽ dựng ở Chương 42. Và nó để lại một trang lưu vĩnh viễn giải thích vì sao thay đổi ấy tồn tại, thứ mà `git log` một mình không kể được.

Sau khi PR được duyệt và merge trên web, nhánh `main` trên GitHub đã có commit mới còn máy bạn thì chưa. Đồng bộ lại và dọn nhánh cũ:

```bash
# chạy trong thư mục lostlink-school/
git switch main
git pull
git branch -d feat/form-bao-mat
```

Kể cả khi làm một mình, tôi vẫn khuyên bạn dùng PR cho những thay đổi lớn. Đọc lại thay đổi của chính mình trên giao diện diff của GitHub, sau khi đã rời mắt khỏi code vài giờ, bắt được lỗi ở tần suất cao đến mức đáng ngạc nhiên.

## 3.10 Commit message: viết cho người sẽ đọc bạn sáu tháng nữa

Một commit message tệ trông như thế này: `update`, `sua loi`, `abc`, `asdasd`, `final`. Cả năm cái đều đúng ngữ pháp và đều vô dụng. Sáu tháng sau, khi bạn đang dò tìm commit nào làm hỏng chức năng gửi thông báo, một trăm dòng `update` không giúp bạn thu hẹp được gì.

Một commit message tốt trả lời được câu hỏi *thay đổi này làm gì*, đọc trong hai giây, không cần mở diff ra xem. Quy ước được dùng rộng rãi nhất tên là **Conventional Commits**, và cấu trúc của nó là:

```text
<loai>(<pham-vi>): <mo ta ngan, khong viet hoa, khong dau cham cuoi>

<phan than tuy chon, giai thich VI SAO>
```

Bảy loại bạn sẽ dùng gần như hằng ngày:

| Loại | Dùng khi | Ví dụ |
|---|---|---|
| `feat` | Thêm một tính năng người dùng thấy được | `feat(item): them form bao mat do` |
| `fix` | Sửa một lỗi | `fix(auth): chan dang nhap khi email chua xac thuc` |
| `docs` | Chỉ sửa tài liệu, không đụng code | `docs: bo sung huong dan cai Docker` |
| `style` | Định dạng, xuống dòng, dấu chấm phẩy — không đổi hành vi | `style: chay prettier toan bo src` |
| `refactor` | Sửa cấu trúc code, hành vi giữ nguyên | `refactor(matching): tach ham chuan hoa tieng Viet` |
| `test` | Thêm hoặc sửa test | `test(score): them case dau tieng Viet` |
| `chore` | Việc phụ trợ: cấu hình, dependency, script | `chore: nang Prisma len 7.10` |

Phần `<pham-vi>` trong ngoặc là tuỳ chọn, thường là tên module: `item`, `auth`, `qr`, `matching`. Phần thân dưới dòng trống dành cho câu hỏi *vì sao*, và đây mới là phần có giá trị nhất. Diff đã nói *cái gì thay đổi*; chỉ có bạn nói được *vì sao đổi*.

Ba luật nhỏ nhưng đáng giữ. Viết ở thì hiện tại như đang ra lệnh — `them form`, không phải `da them form` — vì message mô tả việc commit này làm với codebase. Dòng đầu dưới bảy mươi hai ký tự, để `git log --oneline` không bị cắt. Và một commit nên chứa **một ý**; nếu message của bạn buộc phải có chữ "và", có lẽ nó nên là hai commit.

Về dấu tiếng Việt trong message: sách này dùng không dấu, vì một số terminal cũ trên Windows hiển thị sai dấu tiếng Việt và biến message thành một dãy ký tự lạ. Nếu terminal của bạn hiện đúng, dùng có dấu cũng không sao — miễn là cả nhóm thống nhất một kiểu.

## 3.11 `restore` và `reset`: ba mức, và mức nào cắn

Đây là phần bạn nên đọc chậm, vì đúng một lệnh trong mục này có khả năng xoá công sức nhiều giờ mà không hỏi lại.

Bắt đầu từ hai lệnh an toàn. `git restore <file>` vứt bỏ những sửa đổi trong working directory và đưa file về đúng trạng thái ở commit gần nhất. Dùng khi bạn sửa lung tung một file rồi muốn bỏ hết, quay lại điểm xuất phát. Lưu ý: những sửa đổi ấy chưa từng được commit nên **không có cách nào lấy lại**.

`git restore --staged <file>` gỡ file ra khỏi staging area nhưng giữ nguyên nội dung bạn đã sửa. Dùng khi bạn lỡ `git add` một file không định đưa vào commit này. Lệnh này hoàn toàn an toàn.

Bây giờ tới `git reset`, lệnh dời con trỏ nhánh lùi về một commit trước đó. Nó có ba mức, khác nhau ở chỗ chúng động tới vùng nào trong ba vùng ở mục 3.3.

```text
                  repository   staging area   working directory
git reset --soft      lui           giu             giu
git reset --mixed     lui           lui             giu       (mac dinh)
git reset --hard      lui           lui             LUI  <-- mat sua doi
```

*Càng xuống dưới càng xoá nhiều. `--hard` là dòng duy nhất có thể làm bạn mất việc đã làm.*

`git reset --soft HEAD~1` bỏ commit gần nhất nhưng giữ mọi thay đổi nằm nguyên trong staging area. `HEAD~1` đọc là "lùi một commit so với chỗ đang đứng". Dùng khi bạn vừa commit xong thì nhận ra message viết sai hoặc quên thêm một file: reset soft, add nốt file, commit lại.

`git reset HEAD~1` — mức `--mixed`, mặc định khi không ghi cờ nào — cũng bỏ commit, giữ thay đổi, nhưng đẩy chúng về working directory. Dùng khi bạn muốn chia lại commit vừa rồi thành nhiều commit nhỏ.

`git reset --hard HEAD~1` bỏ commit **và xoá luôn mọi thay đổi** trong staging area lẫn working directory. Sau lệnh này thư mục của bạn giống hệt lúc ở commit trước. Không có hộp thoại xác nhận, không có thùng rác. Chỉ dùng khi bạn chắc chắn muốn ném đi những gì vừa làm.

Có một lối thoát, và bạn nên biết nó tồn tại trước khi cần đến. Git ghi nhật ký mọi lần `HEAD` di chuyển vào một chỗ gọi là **reflog**. Kể cả sau `reset --hard`, commit cũ vẫn còn nằm trong repository, chỉ là không còn nhánh nào trỏ tới:

```bash
# chạy trong thư mục lostlink-school/
git reflog
git reset --hard a3f9c21
```

`git reflog` in ra danh sách những chỗ `HEAD` từng đứng, mới nhất ở trên. Tìm mã băm của trạng thái bạn muốn quay lại, rồi reset về đó. Reflog cứu được rất nhiều tình huống tưởng là mất trắng — nhưng chỉ với những gì đã từng được commit. Thay đổi chưa commit mà bị `reset --hard` xoá thì reflog không giúp gì.

Một lệnh nữa đáng nhớ và an toàn hơn hẳn reset: `git revert <ma-bam>`. Thay vì xoá commit khỏi lịch sử, nó tạo một commit mới có nội dung ngược lại, đưa code về như trước. Lịch sử dài thêm chứ không mất đi. Đây là lệnh **bắt buộc** dùng khi commit sai đã được push lên GitHub, vì `reset` trên nhánh chung sẽ làm hỏng lịch sử của mọi người khác.

> **ĐÁNH ĐỔI.** `reset --hard` cho bạn một lịch sử gọn, không có commit "sửa lỗi của commit trước". `revert` cho bạn một lịch sử trung thực nhưng dài hơn và có vẻ lộn xộn. Ranh giới chọn giữa hai cái rất rõ: nếu commit **chưa từng rời khỏi máy bạn**, dùng cái nào cũng được, reset gọn hơn. Nếu nó **đã được push**, luôn dùng revert. Người khác đã pull commit ấy về máy họ; xoá nó khỏi lịch sử chung nghĩa là lần pull tiếp theo của họ sẽ vỡ, và bạn sẽ phải giải thích rất lâu.

## 3.12 Tôi lỡ tay làm X, cứu thế nào

Bảng dưới đây là thứ bạn nên đánh dấu lại và mở ra mỗi khi thấy hoảng. Cột giữa là lệnh, cột phải là điều cần biết trước khi gõ.

| Tôi lỡ tay… | Gõ | Cần biết trước |
|---|---|---|
| Sửa lung tung một file, muốn bỏ hết về như cũ | `git restore ten-file.txt` | Sửa đổi chưa commit sẽ mất hẳn, không lấy lại được |
| `git add` nhầm một file | `git restore --staged ten-file.txt` | Nội dung file giữ nguyên, chỉ gỡ khỏi giỏ hàng |
| Viết sai commit message vừa xong | `git commit --amend -m "message dung"` | Chỉ dùng khi commit chưa push |
| Quên một file trong commit vừa xong | `git add file-quen && git commit --amend --no-edit` | `--no-edit` giữ nguyên message cũ |
| Commit rồi mới nhận ra chưa muốn commit | `git reset --soft HEAD~1` | Thay đổi vẫn nằm trong staging area |
| Muốn xoá hẳn commit cuối và mọi thay đổi của nó | `git reset --hard HEAD~1` | Không hỏi lại, không thùng rác. Chỉ khi chưa push |
| Commit sai đã push lên GitHub | `git revert <ma-bam>` rồi `git push` | Đừng dùng `reset` trên nhánh chung |
| Xoá nhầm một file rồi commit luôn | `git restore --source=HEAD~1 ten-file.txt` | Lấy file từ commit trước về working directory |
| `reset --hard` xong mới thấy cần lại | `git reflog` rồi `git reset --hard <ma-bam>` | Chỉ cứu được thứ đã từng commit |
| Đang ở nhầm branch, đã sửa nhưng chưa commit | `git stash` → `git switch <branch-dung>` → `git stash pop` | `stash` cất tạm sửa đổi vào một ngăn riêng |
| Merge bị conflict, muốn huỷ toàn bộ | `git merge --abort` | Về đúng trạng thái trước khi gõ merge |
| Commit `.env` chứa mật khẩu | Đổi mật khẩu ngay, rồi `git rm --cached .env` | Bước đổi mật khẩu quan trọng hơn bước xoá file |
| `git push` bị từ chối vì remote có commit mới | `git pull --rebase` rồi `git push` | Có thể sinh conflict, xử lý như mục 3.7 |
| Muốn xem file này ba commit trước ra sao | `git show HEAD~3:duong/dan/file.txt` | Chỉ in ra màn hình, không đụng file hiện tại |
| Không biết mình đang ở đâu, mọi thứ đều lạ | `git status` rồi `git log --oneline -5` | Hai lệnh này không bao giờ làm hỏng gì |

Quy tắc chung khi hoảng: **`git status` trước, đừng gõ lệnh lạ**. Git rất khó làm mất dữ liệu đã commit. Gần như mọi trường hợp mất thật đều rơi vào một trong hai loại: thay đổi chưa bao giờ được commit, hoặc `reset --hard` gõ trong lúc hoảng. Cả hai đều tránh được bằng cách commit thường xuyên hơn.

## 3.13 Tự kiểm tra

Trả lời không nhìn lại sách. Nếu có câu nào phải mở lại, đọc lại đúng mục đó chứ đừng đọc lại cả chương.

Kể tên ba vùng của Git và nói rõ lệnh nào chuyển một thay đổi từ vùng này sang vùng kia. Giải thích vì sao một file mới tạo mà không `git add` thì không có trong commit, dù bạn đã `git commit`.

Bạn vừa gõ `git status` và thấy `README.md` nằm ở mục `Changes not staged for commit`, còn `style.css` nằm ở mục `Changes to be committed`. Nếu gõ `git commit -m "..."` ngay bây giờ, file nào vào commit?

`node_modules/` nặng ba trăm megabyte và tái tạo được bằng `npm install`. Nêu hai lý do cụ thể để không commit nó, và nói xem `.gitignore` có tự động gỡ nó ra không nếu bạn đã lỡ commit từ trước.

Bạn đang ở nhánh `main` và gõ `git merge feat/qr`. Sau lệnh đó, nhánh nào có thêm commit mới? Nhánh `feat/qr` có thay đổi gì không?

Trong một file conflict, khối nằm giữa `<<<<<<< HEAD` và `=======` thuộc về nhánh nào? Sau khi sửa xong, hai việc bắt buộc phải làm trước khi merge hoàn tất là gì?

Phân biệt `git push` và `git pull` bằng một câu mỗi lệnh. Nói rõ `origin` là gì và ai đặt cái tên đó.

Viết commit message theo Conventional Commits cho ba thay đổi sau: thêm nút quét QR ở trang chủ; sửa lỗi form nhận số điện thoại có dấu cách; nâng version Tailwind trong `package.json`.

Ba mức của `git reset` khác nhau ở chỗ nào? Mức nào có thể làm mất việc bạn đã làm, và trong tình huống nào bạn phải dùng `git revert` thay vì `git reset`?

Bạn `reset --hard` mất một commit chứa hai giờ làm việc. Nêu lệnh đầu tiên bạn gõ, và giải thích vì sao lệnh đó cứu được commit dù nó đã bị "xoá".

## 3.14 Prompt cho chương này

Hai prompt dưới đây viết theo cấu trúc bảy phần mà Chương 50 sẽ mổ xẻ kỹ. Bạn dán chúng vào một trợ lý AI bất kỳ. Đọc phần giải thích sau mỗi prompt — đó mới là chỗ đáng học, vì cùng một yêu cầu, cách viết khác nhau cho kết quả chênh lệch rất xa.

### Prompt 1 — Sinh file `.gitignore` cho dự án

```text
# ROLE
Ban la mot senior engineer chuyen setup du an Next.js, quen voi cac loi
bao mat pho bien khi dung Git.

# CONTEXT
Du an: LostLink School, mot web app bao mat do cho truong hoc.
Stack: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5.9,
Tailwind CSS 4, Prisma 7 + PostgreSQL 17, chay local bang Docker Compose.
Hien tai thu muc goc du an co: package.json, package-lock.json,
next.config.ts, tsconfig.json, docker-compose.yml, prisma/, src/, public/.
Toi lam viec tren Windows 11, dung VS Code.
Repository se duoc push len GitHub o che do private.

# GOAL
Tao noi dung day du cho file .gitignore dat o goc du an, sao cho:
khong commit thu vien tai ve, khong commit ket qua build, va tuyet doi
khong commit credential.

# CONSTRAINTS
- Chi dung cu phap .gitignore chuan cua Git, khong dung cong cu ngoai.
- Phai giu lai file .env.example (file nay CAN duoc commit).
- Phai giu lai .vscode/extensions.json (danh sach extension chia se cho nhom).
- Khong ignore thu muc public/ va prisma/migrations/.
- Khong dung wildcard qua rong kieu * hoac ** o dau file.

# RULES
1. Nhom cac dong theo chu de, moi nhom co mot dong comment tieng Viet
   khong dau giai thich nhom do la gi.
2. Moi dong ignore mot thu muc phai co dau / o cuoi.
3. Voi moi muc, neu ly do trong comment neu ly do khong hien nhien.
4. Neu co file nao thuong bi ignore nham trong du an Next.js + Prisma,
   noi ro o phan ghi chu cuoi cau tra loi.

# OUTPUT
Tra ve dung mot khoi code duy nhat, dong dau tien la comment
"# lostlink-school/.gitignore". Sau khoi code, them toi da 5 dong
ghi chu ngan. Khong kem loi dan, khong giai thich Git la gi.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Da co node_modules/, .next/, .env va cac bien the .env*.local chua?
- [ ] .env.example co bi ignore nham khong?
- [ ] .vscode/extensions.json co con duoc commit khong?
- [ ] prisma/migrations/ co bi ignore nham khong?
- [ ] Moi dong ignore thu muc deu ket thuc bang / chua?
```

**Vì sao prompt này viết như vậy.** Phần CONTEXT liệt kê stack và version cụ thể, vì `.gitignore` cho Next.js khác hẳn cho Vite hay cho một dự án Python — không nói stack thì mô hình đoán, và đoán sai thì bạn nhận về một file dài gấp ba với một nửa số dòng vô nghĩa. Ba dòng đầu của CONSTRAINTS chính là ba cái bẫy thật: rất nhiều `.gitignore` sinh tự động ignore luôn `.env*` và nuốt mất `.env.example`, hoặc ignore cả `.vscode/`, hoặc tệ nhất là ignore `prisma/migrations/` — thư mục bắt buộc phải commit, vì thiếu nó thì không ai dựng lại được database. Phần EVALUATION biến chính ba cái bẫy đó thành checklist để mô hình tự soát, và trong thực tế đây là phần cứu bạn nhiều nhất. Cuối cùng, OUTPUT chỉ định "dung mot khoi code duy nhat" vì bạn sắp copy nguyên khối vào file; mọi lời dẫn thừa đều là thứ bạn phải xoá bằng tay.

### Prompt 2 — Viết commit message từ diff thật

```text
# ROLE
Ban la nguoi review code trong mot nhom nho, viet commit message theo
chuan Conventional Commits.

# CONTEXT
Du an LostLink School. Nhom quy uoc: commit message viet tieng Viet
KHONG DAU, dong dau khong qua 72 ky tu, cac loai duoc phep la
feat, fix, docs, style, refactor, test, chore. Pham vi (scope) dat trong
ngoac, lay theo ten module: item, auth, qr, matching, admin, ui.

Duoi day la ket qua cua lenh `git diff --staged` tren may toi:

<<<DAN KET QUA git diff --staged VAO DAY>>>

# GOAL
Doc diff tren va de xuat commit message. Neu diff chua nhieu thay doi
khong lien quan nhau, de xuat CHIA thanh nhieu commit va noi ro file nao
thuoc commit nao.

# CONSTRAINTS
- Chi dua tren noi dung diff, khong suy dien them tinh nang khong co trong diff.
- Khong dung dau tieng Viet trong commit message.
- Dong dau khong viet hoa chu cai dau, khong co dau cham cuoi.
- Neu diff co dau hieu credential (chuoi giong API key, password, token),
  DUNG lai va canh bao thay vi de xuat message.

# RULES
1. Moi commit gom: mot dong tieu de, mot dong trong, phan than giai thich
   VI SAO thay doi nay ton tai (toi da 3 dong).
2. Neu phai chia nhieu commit, danh so theo thu tu nen commit truoc/sau.
3. Neu khong du thong tin de biet VI SAO, ghi ro "can bo sung ly do"
   thay vi bia ly do.

# OUTPUT
Voi moi commit de xuat, tra ve mot khoi code chua nguyen van message.
Truoc moi khoi, mot dong ghi danh sach file thuoc commit do.
Khong giai thich Conventional Commits la gi.

# EVALUATION
Tu kiem truoc khi tra loi:
- [ ] Moi dong tieu de co duoi 72 ky tu khong?
- [ ] Loai (feat/fix/...) co khop voi ban chat thay doi trong diff khong?
- [ ] Co dau tieng Viet nao con sot lai khong?
- [ ] Phan than co tra loi VI SAO, hay chi lap lai CAI GI?
- [ ] Co chuoi nao trong diff trong giong credential khong?
```

**Vì sao prompt này viết như vậy.** Điểm mấu chốt là chỗ `<<<DAN KET QUA git diff --staged VAO DAY>>>`: bạn đưa **dữ liệu thật** thay vì mô tả bằng lời. Nếu bạn chỉ viết "tôi vừa sửa form báo mất đồ", mô hình phải đoán bạn sửa gì và sẽ viết ra một message nghe hợp lý nhưng không khớp code. Dòng đầu CONSTRAINTS — "khong suy dien them tinh nang khong co trong diff" — chặn đúng thói quen của mô hình ngôn ngữ là viết cho hay hơn sự thật; một commit message mô tả tính năng không tồn tại còn tệ hơn message `update`, vì nó gây hiểu nhầm chủ động. Quy tắc số 3 trong RULES cho mô hình một lối thoát hợp lệ khi thiếu thông tin, thay vì buộc nó phải bịa. Và dòng cuối CONSTRAINTS biến prompt này thành một lớp bảo vệ nhỏ: mỗi lần bạn dán diff vào, mô hình sẽ quét giúp bạn xem có khoá bí mật nào lọt vào staging area không — đúng loại lỗi mà mục 3.5 nói là không sửa lại được.

### Prompt 3 — Chẩn đoán một repo Git đang rối

```text
# ROLE
Bạn là người chẩn đoán trạng thái Git. Bạn đọc dữ liệu tôi đưa, mô tả tình trạng
hiện tại, rồi mới đề xuất cách gỡ. Bạn không chạy lệnh thay tôi.

# CONTEXT
Tôi đang học Git. Tôi biết: add, commit, status, log, diff, branch, checkout,
switch, restore, reset (ba mức soft/mixed/hard), push, pull, và cách viết commit
message.
Tôi làm gì đó sai và giờ không hiểu repo đang ở trạng thái nào.

Điều tôi định làm: [mô tả bằng lời, một hai câu]
Điều tôi đã gõ: [dán các lệnh đã chạy, theo đúng thứ tự]

Đây là kết quả của ba lệnh chẩn đoán:

git status
<<<
[dán nguyên văn]
>>>

git log --oneline -10
<<<
[dán nguyên văn]
>>>

git branch -a
<<<
[dán nguyên văn]
>>>

# GOAL
Hiểu repo đang ở trạng thái nào, rồi quay về trạng thái tôi muốn mà không mất
công việc chưa commit.

# CONSTRAINTS
- Không đề xuất `git reset --hard`, `git push --force`, `git clean -fd`, hay bất
  kỳ lệnh nào xoá dữ liệu, cho tới khi bạn đã hỏi tôi và tôi đã trả lời.
- Không đề xuất xoá thư mục `.git` rồi `git init` lại. Đó không phải cách sửa.
- Nếu ba lệnh trên chưa đủ để kết luận, nói rõ bạn cần lệnh nào nữa và dừng lại
  đó. Đừng đoán.
- Mỗi lệnh đề xuất phải kèm câu trả lời cho câu hỏi: nếu tôi gõ nhầm lệnh này,
  tôi mất gì.

# RULES
1. Chia câu trả lời làm ba phần theo đúng thứ tự: repo đang ở đâu, vì sao nó tới
   đó, làm gì tiếp.
2. Ở phần một, chỉ mô tả. Không đánh giá, không đề xuất.
3. Ở phần hai, trỏ đúng lệnh nào trong danh sách tôi đã gõ gây ra tình trạng này.
4. Ở phần ba, đưa các lệnh theo thứ tự chạy, mỗi lệnh một dòng, kèm một câu nói
   nó làm gì.
5. Nếu có công việc chưa commit đang có nguy cơ mất, bước đầu tiên phải là lệnh
   cất nó đi an toàn.

# OUTPUT
Ba mục có tiêu đề. Các lệnh nằm trong code block riêng, mỗi lệnh một dòng, có
comment. Không kèm lời trấn an.

# EVALUATION
- [ ] Phần một không chứa lệnh nào
- [ ] Nguyên nhân được trỏ vào đúng một lệnh cụ thể tôi đã gõ
- [ ] Không lệnh xoá dữ liệu nào xuất hiện mà không hỏi tôi trước
- [ ] Mỗi lệnh đề xuất đều nói rõ hậu quả nếu gõ nhầm
- [ ] Nếu tôi có thay đổi chưa commit, bước đầu tiên là cất chúng đi
```

**Vì sao prompt này viết như vậy.** Prompt này tồn tại vì Git là chỗ mà lời khuyên sai gây thiệt hại thật. Tìm trên mạng "git undo commit" thì kết quả đầu tiên rất hay là `git reset --hard`, và lệnh đó xoá sạch mọi thứ bạn chưa commit mà không hỏi lại — mục 3.11 đã nói nó là mức "cắn". Danh sách lệnh bị chặn ở `CONSTRAINTS` không phải để cấm vĩnh viễn; nó bắt mô hình phải hỏi trước, và một câu hỏi là đủ để bạn dừng lại đọc kỹ. Việc yêu cầu dán kết quả của đúng ba lệnh chẩn đoán thay vì mô tả bằng lời là điểm mấu chốt: người mới học thường mô tả tình trạng repo bằng cảm nhận ("hình như mất hết code rồi"), và một chẩn đoán dựa trên cảm nhận thì sai. Quy tắc số 2 — phần một chỉ mô tả, không đề xuất — ép câu trả lời tách chẩn đoán khỏi đơn thuốc, giống cách bác sĩ làm; khi hai thứ đó dính vào nhau, bạn không kiểm tra được chẩn đoán trước khi uống thuốc. Và quy tắc số 5 phản ánh thứ tự ưu tiên thật: công việc chưa commit là thứ duy nhất trong repo không có bản sao ở đâu khác.

## 3.15 Nếu bị kẹt

`git` không phải là lệnh nhận diện được. Git chưa cài, hoặc đã cài nhưng PowerShell chưa nạp lại biến môi trường. Đóng hẳn cửa sổ PowerShell, mở lại, gõ `git --version`. Nếu vẫn lỗi, cài lại từ git-scm.com và nhớ chọn tuỳ chọn thêm Git vào PATH.

`fatal: not a git repository`. Bạn đang đứng ở thư mục chưa `git init`, hoặc đứng ở thư mục cha của dự án. Gõ `pwd` xem mình ở đâu, `ls` xem có thư mục `.git` không (`ls -Force` trên PowerShell để thấy file ẩn), rồi `cd` vào đúng chỗ.

`Please tell me who you are`. Chưa khai báo `user.name` và `user.email`. Quay lại mục 3.2.

Push bị từ chối với `Updates were rejected because the remote contains work that you do not have locally`. Remote có commit mà máy bạn chưa có, thường vì bạn đã sửa file trực tiếp trên web GitHub. Gõ `git pull --rebase` để lấy về và xếp commit của bạn lên trên, rồi push lại. Nếu conflict xuất hiện, xử lý như mục 3.7 rồi `git rebase --continue`.

`error: Your local changes to the following files would be overwritten by checkout`. Bạn đang có sửa đổi chưa commit và muốn chuyển branch. Ba lựa chọn: commit chúng lại, hoặc `git stash` để cất tạm rồi `git stash pop` sau khi chuyển, hoặc `git restore <file>` nếu chắc chắn muốn vứt bỏ.

Terminal đột nhiên hiện đầy chữ với dòng `~` bên trái và không gõ được gì. Bạn đang trong trình soạn thảo Vim vì đã gõ `git commit` mà quên `-m`. Nhấn `Esc`, gõ `:q!`, Enter.

Lần push đầu tiên không hiện cửa sổ đăng nhập mà báo lỗi xác thực. GitHub không còn nhận mật khẩu tài khoản qua dòng lệnh. Cài Git Credential Manager (đi kèm bộ cài Git trên Windows) hoặc tạo một Personal Access Token trong Settings của GitHub và dùng token đó thay mật khẩu.

`git status` báo hàng nghìn file thay đổi mà bạn không đụng vào file nào. Gần như chắc chắn `node_modules/` đang bị track. Kiểm tra `.gitignore` đã có dòng `node_modules/` chưa, rồi chạy `git rm -r --cached node_modules` và commit.

Bạn thấy dấu `<<<<<<<` trong một file code và chương trình báo lỗi cú pháp lạ. Một conflict cũ chưa được dọn hết. Dùng chức năng tìm kiếm toàn dự án của VS Code (`Ctrl+Shift+F`) tìm chuỗi `<<<<<<<`, dọn từng chỗ, rồi commit.

Nếu vẫn không thoát ra được, có một nút thoát hiểm ai cũng dùng ít nhất một lần: sao chép thư mục dự án sang chỗ khác làm bản dự phòng, `git clone` lại từ GitHub về một thư mục mới, rồi chép tay những file bạn vừa sửa sang bản mới. Không đẹp, nhưng luôn hoạt động, và tốn ít thời gian hơn một buổi tối vật lộn với một lịch sử bạn chưa hiểu.

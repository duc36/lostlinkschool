# Chương 0D — Chuẩn bị máy tính

> **Sau chương này bạn làm được gì**
> - Chạy được `node -v` và thấy một dòng bắt đầu bằng `v24.`
> - Chạy được `git --version` và cấu hình xong tên với email để mọi commit ghi đúng tác giả
> - Mở VS Code, cài 8 extension, và nói được mỗi extension cứu bạn khỏi lỗi gì
> - Bật WSL2, chạy Docker Desktop, và thấy `docker run hello-world` in ra dòng chào
> - Có bốn tài khoản GitHub, Vercel, Neon, Google Cloud Console, tất cả dùng chung một email
> - Mở được một dự án trong VS Code, sửa file, lưu, tìm chữ trong cả dự án, và mở terminal ngay trong đó
> - Phân biệt PowerShell với Git Bash, và biết mở cửa sổ nào cho việc nào
>
> **Bạn cần có trước:** Windows 11, khoảng 20GB trống trên ổ C, và Internet.   **Thời gian ước lượng:** 120 phút

Trước khi một người thợ mộc cưa nhát đầu tiên, bàn làm việc của anh ta đã được dựng xong, thước đã kiểm, cưa đã mài. Không ai dựng bàn trong lúc đang cưa.

Chương này dựng cái bàn đó. Nó là chương ít thú vị nhất trong cả cuốn sách — bạn sẽ bấm Next nhiều lần và chờ thanh tiến trình chạy — nhưng nó cũng là chương mà một lỗi nhỏ sẽ theo bạn suốt mười hai tuần. Một biến `PATH` thiếu, một tài khoản Git chưa cấu hình, một Docker chưa bật WSL2: mỗi thứ ấy sau này trở thành một buổi tối mất trắng vì lỗi trông chẳng liên quan gì.

Hãy làm theo đúng thứ tự các mục dưới đây. Đừng nhảy cóc, vì mục sau kiểm tra mục trước.

## 0D.1 Bạn sắp cài gì, và mỗi thứ dùng để làm gì

Có năm thứ phải cài và bốn tài khoản phải tạo. Bảng dưới đây là bản đồ để bạn biết mình đang ở đâu trong hai tiếng sắp tới.

| Thứ | Nó là gì | Không có nó thì sao | Dung lượng |
|---|---|---|---|
| Node.js 24 LTS | Chương trình chạy JavaScript ngoài trình duyệt | Không chạy được Next.js, không chạy được `npm` | ~120 MB |
| Git | Hệ thống ghi lại lịch sử thay đổi của code | Không lùi lại được khi làm hỏng, không đưa code lên GitHub được | ~350 MB |
| VS Code | Trình soạn thảo code | Phải viết code bằng Notepad, không có gợi ý và không bắt lỗi | ~400 MB |
| Docker Desktop | Chương trình chạy các gói phần mềm đóng sẵn | Phải cài PostgreSQL trực tiếp lên Windows, phức tạp hơn nhiều | ~2.5 GB |
| WSL2 | Một Linux nhỏ chạy bên trong Windows | Docker Desktop không chạy được | ~1.5 GB |

Bốn tài khoản: **GitHub** để chứa code, **Vercel** để chạy website thật, **Neon** để chứa database thật, **Google Cloud Console** để bật đăng nhập bằng Google. Cả bốn đều miễn phí ở mức bạn cần, và cả bốn nên dùng chung một địa chỉ email.

> **GÕ GÌ, GÕ Ở ĐÂU.** Trước khi bắt đầu, hãy mở PowerShell một lần cho quen. Bấm phím `Windows`, gõ chữ `powershell`, rồi bấm `Enter`. Một cửa sổ hiện ra với nền xanh đậm hoặc đen, và dòng đầu tiên có dạng `PS C:\Users\Duc>`. Chữ `PS` ở đầu dòng là dấu hiệu bạn đang ở PowerShell chứ không phải cửa sổ khác. Giữ cửa sổ này mở suốt chương.

## 0D.2 Cài Node.js 24 LTS

**Node.js** — chương trình cho phép chạy JavaScript ngoài trình duyệt — là nền của mọi thứ trong dự án này. Next.js chạy trên Node, Prisma chạy trên Node, và công cụ quản lý thư viện `npm` đi kèm với Node.

Ký hiệu **LTS (Long Term Support)** nghĩa là bản được bảo trì lâu dài, thường là ba năm, và không thay đổi những thứ làm vỡ code cũ. Luôn chọn bản LTS cho dự án thật; bản mới nhất không phải LTS dành cho người muốn thử tính năng chưa ổn định.

Có hai cách cài, và bạn chọn một.

### Cách một — installer, đơn giản hơn

Vào `https://nodejs.org`, trang chủ hiện hai nút tải. Chọn nút có chữ **LTS** kèm số version bắt đầu bằng `24`. File tải về có dạng `node-v24.x.x-x64.msi`.

Chạy file đó. Trình cài đặt hỏi bốn màn hình, và bạn bấm Next ở cả bốn, nhưng có một ô đáng để ý ở màn hình thứ ba: một checkbox ghi *"Automatically install the necessary tools"*. **Bỏ dấu tick ở ô đó.** Nếu để tick, trình cài đặt sẽ tải thêm khoảng 3GB công cụ biên dịch C++ mà dự án này không cần, và mất thêm hai mươi phút.

Cài xong, **đóng cửa sổ PowerShell đang mở và mở một cửa sổ mới**. Bước này bắt buộc, và bỏ qua nó là nguyên nhân số một của lỗi "không tìm thấy node". Lý do nằm ở mục 1.10 của chương sau: mỗi cửa sổ terminal chụp lại danh sách đường dẫn chương trình vào lúc nó được mở, và trình cài đặt vừa sửa danh sách đó sau khi cửa sổ cũ đã chụp xong.

### Cách hai — nvm-windows, linh hoạt hơn

**nvm-windows** — *Node Version Manager for Windows*, một chương trình cho phép cài nhiều version Node và chuyển qua lại giữa chúng — đáng dùng nếu bạn nghĩ mình sẽ còn làm dự án khác. Nhiều dự án cũ cần Node 20, dự án này cần Node 24, và không có nvm thì bạn phải gỡ ra cài lại mỗi lần.

Vào `https://github.com/coreybutler/nvm-windows/releases`, tải file `nvm-setup.exe` của bản mới nhất, chạy nó, bấm Next tới hết.

Sau đó mở **PowerShell với quyền Administrator**: bấm `Windows`, gõ `powershell`, rồi thay vì bấm `Enter`, hãy bấm chuột phải vào kết quả và chọn *Run as administrator*. Cửa sổ mới sẽ có chữ `Administrator:` ở thanh tiêu đề. Quyền này bắt buộc với `nvm`, vì `nvm` phải tạo một liên kết trong `C:\Program Files`.

```powershell
# chạy trong PowerShell mở bằng quyền Administrator
nvm install 24
nvm use 24
```

Lệnh thứ nhất tải Node 24 về, mất khoảng một phút. Lệnh thứ hai chọn nó làm version đang dùng. Nếu `nvm use 24` báo `exit status 1`, gần như chắc chắn bạn đang ở cửa sổ không có quyền Administrator.

### Kiểm tra

Dù cài theo cách nào, mở một cửa sổ PowerShell mới và gõ hai lệnh:

```powershell
# chạy ở bất kỳ thư mục nào
node -v
npm -v
```

Màn hình sẽ hiện hai dòng, dòng đầu bắt đầu bằng `v24.` và dòng sau là một số version của `npm` bắt đầu bằng `10.` hoặc `11.`:

```text
PS C:\Users\Duc> node -v
v24.9.0
PS C:\Users\Duc> npm -v
11.6.0
```

Số sau chữ `v24.` không cần khớp chính xác với con số trong sách — Node ra bản vá mỗi vài tuần, và `v24.9.0` với `v24.12.1` đều dùng được. Thứ phải khớp là hai chữ số đầu.

> **CHẾ ĐỘ HỎNG.** Nếu màn hình hiện `node : The term 'node' is not recognized as the name of a cmdlet, function, script file, or operable program`, nghĩa là Windows không tìm thấy chương trình tên `node`. Sửa theo thứ tự: (1) đóng hẳn cửa sổ PowerShell và mở cửa sổ mới, rồi thử lại — cách này giải quyết phần lớn trường hợp; (2) khởi động lại máy và thử lại; (3) mở lại file cài đặt, chọn Repair; (4) nếu dùng nvm, kiểm tra bằng `nvm list` xem bản 24 có dấu sao ở đầu dòng không, nếu không thì chạy lại `nvm use 24` bằng quyền Administrator.

## 0D.3 Cài Git và cấu hình danh tính

**Git** là hệ thống ghi lại từng thay đổi bạn làm với code, kèm thời điểm và người làm. Chương 3 giải thích nó kỹ; bây giờ chỉ cần cài và khai báo bạn là ai.

Vào `https://git-scm.com/download/win`, tải bản 64-bit standalone installer. Chạy file, và lần này trình cài đặt hỏi khoảng mười màn hình. Bấm Next ở tất cả trừ hai chỗ:

Ở màn hình *"Choosing the default editor used by Git"*, danh sách mặc định chọn Vim. Đổi sang **Use Visual Studio Code as Git's default editor** nếu bạn đã cài VS Code, hoặc chọn **Use Notepad as Git's default editor** nếu chưa. Lý do rất thực dụng: Vim là một trình soạn thảo mà người chưa biết cách thoát ra sẽ bị kẹt trong đó, và bạn sẽ gặp màn hình này lần đầu vào một lúc không mong đợi.

Ở màn hình *"Adjusting the name of the initial branch in new repositories"*, chọn **Override the default branch name for new repositories** và để nguyên chữ `main` trong ô. Tên mặc định cũ là `master`, và GitHub cùng gần như mọi hướng dẫn hiện nay dùng `main`; để lệch nhau chỉ tạo thêm một bước phải sửa sau này.

Cài xong, mở cửa sổ PowerShell mới:

```powershell
# chạy ở bất kỳ thư mục nào
git --version
```

```text
PS C:\Users\Duc> git --version
git version 2.51.0.windows.1
```

Bây giờ khai báo danh tính. Mỗi commit — một lần ghi thay đổi vào lịch sử — mang tên và email của người tạo ra nó, và Git từ chối tạo commit nếu chưa biết bạn là ai.

```powershell
# chạy ở bất kỳ thư mục nào, chỉ cần làm một lần trên mỗi máy
git config --global user.name "Tran Van Duc"
git config --global user.email "duc.tran@gmail.com"
git config --global core.autocrlf true
```

Thay tên và email bằng của bạn. Dùng đúng email mà bạn sắp dùng để tạo tài khoản GitHub ở mục 0D.7 — nếu hai email khác nhau, các commit của bạn vẫn được ghi nhưng GitHub sẽ không nối chúng với tài khoản của bạn, và trang cá nhân của bạn sẽ trống trơn dù bạn đã commit hàng trăm lần.

Dòng thứ ba xử lý một khác biệt cũ giữa Windows và phần còn lại của thế giới: Windows kết thúc mỗi dòng văn bản bằng hai ký tự vô hình, còn Linux và macOS dùng một. Đặt `core.autocrlf true` bảo Git tự chuyển đổi khi lưu vào lịch sử và khi lấy ra, nên bạn không thấy hiện tượng cả file bỗng dưng bị đánh dấu là đã thay đổi dù bạn không sửa gì.

Kiểm tra lại bằng:

```powershell
# chạy ở bất kỳ thư mục nào
git config --global --list
```

Màn hình hiện ra một danh sách dạng `khoá=giá trị`, và trong đó phải có ba dòng `user.name=`, `user.email=`, `core.autocrlf=true` với đúng giá trị bạn vừa nhập.

> **CHẾ ĐỘ HỎNG.** Nếu sau này khi commit bạn thấy `Author identity unknown` kèm dòng `*** Please tell me who you are.`, nghĩa là ba lệnh `git config` ở trên chưa chạy, hoặc chạy thiếu cờ `--global` nên chỉ có tác dụng trong đúng một thư mục. Chạy lại đủ ba lệnh kèm `--global`.

## 0D.4 Cài VS Code và tám extension

**VS Code (Visual Studio Code)** là trình soạn thảo code. Nó khác Notepad ở chỗ nó hiểu ngôn ngữ bạn đang viết: nó tô màu theo cấu trúc, gợi ý tên hàm, gạch đỏ dưới chỗ sai trước khi bạn chạy, và mở được terminal ngay bên trong cửa sổ.

Vào `https://code.visualstudio.com`, tải bản Windows, chạy file. Ở màn hình *Select Additional Tasks*, hãy tick cả hai ô có chữ *"Add 'Open with Code' action"* — hai ô này thêm mục "Open with Code" vào menu chuột phải của Windows Explorer, và bạn sẽ dùng nó hằng ngày.

Mở VS Code. Cột biểu tượng dọc bên trái có một biểu tượng gồm bốn ô vuông, ô thứ tư tách rời — đó là khu Extensions. Bấm vào, một ô tìm kiếm hiện ra ở trên cùng. Với mỗi extension dưới đây, gõ tên vào ô tìm kiếm, tìm đúng dòng có tên nhà phát hành khớp với cột thứ hai, rồi bấm nút **Install** màu xanh.

| Extension | Nhà phát hành | Nó cứu bạn khỏi việc gì |
|---|---|---|
| ESLint | Microsoft | Bắt lỗi logic và thói quen xấu ngay khi gõ |
| Prettier — Code formatter | Prettier | Định dạng code tự động, không cần cãi nhau về dấu cách |
| Tailwind CSS IntelliSense | Tailwind Labs | Gợi ý tên class và hiện màu ngay trong code |
| Prisma | Prisma | Tô màu và gợi ý trong file `schema.prisma` |
| Error Lens | Alexander | Hiện lỗi ngay cuối dòng thay vì phải rê chuột |
| Pretty TypeScript Errors | yoavbls | Dịch thông báo lỗi TypeScript dài thành dạng đọc được |
| GitLens | GitKraken | Cho biết dòng này ai sửa, lúc nào, trong commit nào |
| Docker | Microsoft | Xem và điều khiển container ngay trong VS Code |

Mỗi cái đáng một câu giải thích, vì cài mà không biết nó làm gì thì bạn sẽ tắt nhầm nó khi gặp lỗi.

**ESLint** đọc code của bạn và cảnh báo những chỗ đúng syntax nhưng gần như chắc chắn là ý bạn khác — khai báo một biến rồi không dùng, so sánh bằng hai dấu bằng thay vì ba, quên `await` trước một lời gọi bất đồng bộ. Với người mới học, nó là cái phanh có giá trị nhất trong danh sách này.

**Prettier** sắp lại code theo một khuôn cố định mỗi lần bạn lưu file: thụt lề bao nhiêu dấu cách, xuống dòng ở đâu, có dấu chấm phẩy hay không. Giá trị thật của nó không phải cái đẹp, mà là bạn thôi phải nghĩ về những chuyện đó. Chương 17 bật chế độ tự định dạng khi lưu.

**Tailwind CSS IntelliSense** cần thiết vì Tailwind có hàng nghìn tên class, và không ai nhớ hết. Khi bạn gõ `bg-`, nó hiện danh sách kèm ô màu nhỏ bên cạnh mỗi tên, nên bạn chọn màu bằng mắt thay vì đoán.

**Prisma** biến `schema.prisma` từ một khối chữ đen thành một file có cấu trúc nhìn thấy được, và nó cảnh báo khi bạn khai báo một quan hệ thiếu vế. Chương 13 bạn sẽ viết một file dài 18 model; không có extension này thì việc đó rất mệt.

**Error Lens** giải quyết một vấn đề nhỏ mà tốn thời gian: mặc định, VS Code chỉ gạch đỏ dưới chỗ sai và bạn phải rê chuột lên mới đọc được lỗi. Error Lens in thẳng câu lỗi ra cuối dòng. Với người mới, khoảng cách giữa "thấy có gì đó sai" và "đọc được câu lỗi" là khoảng cách quyết định bạn có sửa hay bỏ qua.

**Pretty TypeScript Errors** xử lý một đặc sản khó chịu của TypeScript: khi kiểu dữ liệu không khớp, nó in ra một câu dài hai trăm ký tự lồng nhau nhiều tầng. Extension này bẻ câu đó thành dạng có xuống dòng và thụt lề. Bạn sẽ biết ơn nó ở Chương 7.

**GitLens** hiện một dòng chữ xám mờ ở cuối dòng code bạn đang đặt con trỏ, ghi ai sửa dòng đó và cách đây bao lâu. Khi bạn làm một mình thì tác dụng còn hạn chế, nhưng lúc quay lại dự án sau ba tuần nghỉ, câu hỏi "tôi sửa dòng này lúc nào và cùng với cái gì" trở nên rất thật.

**Docker** cho bạn nhìn thấy danh sách container đang chạy, xem log của chúng, và tắt bật chúng bằng chuột phải, thay vì phải nhớ lệnh. Chương 18 dùng nó.

> **DỪNG LẠI VÀ THỬ.** Sau khi cài xong tám extension, bấm `Ctrl + Shift + P` để mở ô lệnh, gõ `Extensions: Show Installed Extensions`, bấm `Enter`. Đếm danh sách hiện ra. Nếu có ít hơn tám dòng, tìm cái còn thiếu và cài lại. Nếu có nhiều hơn — VS Code cài sẵn vài extension mặc định — thì bình thường, chỉ cần đủ tám cái trong bảng.

## 0D.5 Dùng VS Code hằng ngày

Mục trước cài VS Code. Mục này dạy dùng nó, vì cài xong mà không biết dùng thì cả cuốn sách sẽ khó theo — mọi chương từ đây trở đi đều giả định bạn mở được file, sửa được, lưu được, và tìm được thứ mình cần trong hàng trăm file.

Đọc mục này với VS Code đang mở bên cạnh và làm theo từng bước. Mười lăm phút ở đây tiết kiệm cho bạn rất nhiều giờ về sau.

### Luôn mở một **thư mục**, không bao giờ mở một file lẻ

Đây là điều quan trọng nhất trong cả mục, và cũng là chỗ người mới sai nhiều nhất.

Nhấp đúp vào một file `.ts` thì Windows mở nó trong VS Code, và nhìn thì có vẻ ổn. Nhưng lúc đó VS Code chỉ thấy đúng một file, không thấy dự án. Hậu quả: nó không biết `@/lib/utils` trỏ tới đâu nên gạch đỏ khắp nơi, nó không gợi ý được tên hàm ở file khác, ESLint không chạy, và terminal tích hợp mở ra ở một thư mục ngẫu nhiên.

Cách đúng: **File → Open Folder**, rồi chọn thư mục gốc của dự án — thư mục có chứa `package.json`. Từ lúc đó VS Code đọc toàn bộ cấu hình và mọi thứ hoạt động.

> **GÕ GÌ, GÕ Ở ĐÂU.** Có một lối tắt nhanh hơn, dùng cái bạn đã tick lúc cài ở mục 0D.4: mở File Explorer của Windows, nhấp **chuột phải vào chính thư mục dự án**, chọn **Open with Code**. Chú ý là chuột phải vào thư mục, không phải vào file bên trong. Lối tắt này bạn sẽ dùng mỗi ngày.

> **CHẾ ĐỘ HỎNG.** Dấu hiệu bạn đang mở nhầm kiểu: khung Explorer bên trái chỉ hiện đúng một dòng thay vì cả cây thư mục; hoặc mọi câu lệnh `import` bị gạch đỏ với thông báo `Cannot find module '@/...'` dù code hoàn toàn đúng. Sửa bằng cách đóng cửa sổ và mở lại bằng Open Folder. Đừng đi tìm lỗi trong code — không có lỗi nào ở đó cả.

### Năm khu vực của cửa sổ

Mở dự án lên, bạn thấy năm vùng. Biết tên chúng thì đọc sách này dễ hơn nhiều, vì các chương sau sẽ gọi thẳng tên.

| Vùng | Ở đâu | Dùng để làm gì |
|---|---|---|
| **Activity Bar** | Cột biểu tượng dọc, sát trái | Chuyển giữa Explorer, Search, Source Control, Extensions |
| **Side Bar** | Khung rộng ngay cạnh nó | Nội dung của mục đang chọn — thường là cây thư mục |
| **Editor** | Vùng lớn ở giữa | Nơi bạn đọc và sửa code |
| **Panel** | Khung dưới cùng, thường đang ẩn | Terminal, danh sách lỗi, output |
| **Status Bar** | Dải mỏng dưới cùng | Nhánh Git hiện tại, số lỗi, kiểu file |

Bốn biểu tượng đầu trên Activity Bar là bốn thứ bạn dùng nhiều nhất:

- **Explorer** — hai tờ giấy chồng nhau. Cây thư mục dự án.
- **Search** — cái kính lúp. Tìm chữ trong **toàn bộ** dự án.
- **Source Control** — ba chấm nối nhau bằng nhánh. Git, học ở Chương 3.
- **Extensions** — bốn ô vuông, ô thứ tư tách rời. Mục 0D.4 đã dùng.

### Mở, sửa, lưu

Trong Explorer, nhấp một lần vào tên file thì nó mở ở chế độ xem trước — tên tab hiện chữ nghiêng, và file tiếp theo bạn nhấp sẽ **thay chỗ** nó. Nhấp **đúp** thì file được ghim lại, tab hiện chữ thẳng, và nó ở yên đó. Ban đầu chuyện này gây bực vì bạn tưởng mình vừa đóng nhầm file; giờ thì bạn biết.

Sửa xong, lưu bằng `Ctrl + S`. Cách nhận ra file chưa lưu: trên tab, dấu `×` biến thành một **chấm tròn đặc**. Thấy chấm tròn nghĩa là những gì bạn vừa gõ mới nằm trong bộ nhớ, chưa nằm trên ổ đĩa — và `npm run dev` chưa nhìn thấy nó.

> **CHẾ ĐỘ HỎNG.** Chế độ hỏng số một của người mới học: sửa code, nhìn trình duyệt, thấy không có gì thay đổi, rồi ngồi tìm lỗi trong đoạn code vừa viết. Nguyên nhân thật là quên `Ctrl + S`. Trước khi nghi ngờ bất cứ điều gì khác, hãy liếc lên tab và tìm chấm tròn. Chương 17 sẽ bật chế độ tự lưu và tự định dạng khi lưu, nhưng thói quen bấm `Ctrl + S` vẫn nên giữ.

### Ba phím tắt đáng học trước mọi phím tắt khác

**`Ctrl + P` — mở file theo tên.** Bấm, gõ vài chữ trong tên file, `Enter`. Không cần biết file nằm ở thư mục nào. Với một dự án 133 file thì đây là cách đi lại nhanh hơn cây thư mục rất nhiều. Gõ `report-form` là ra `report-form.tsx`, dù nó nằm sâu trong `src/components/forms/`.

**`Ctrl + Shift + F` — tìm chữ trong toàn bộ dự án.** Đây là phím tắt có giá trị nhất khi đọc cuốn sách này. Mỗi lần sách nhắc tới một hàm hay một hằng số — `scoreMatch`, `MATCH_WEIGHTS`, `enforceRateLimit` — bạn gõ tên đó vào đây và thấy ngay **mọi** chỗ nó xuất hiện, kèm vài dòng ngữ cảnh. Nhấp vào một kết quả là nhảy thẳng tới đúng dòng.

**`` Ctrl + ` `` — bật tắt terminal tích hợp.** Dấu huyền, phím bên trái số 1. Terminal mở ra ở khung dưới, và nó **đã đứng sẵn ở thư mục dự án**, nên bạn không phải `cd` đi đâu cả. Mọi lệnh `npm`, `npx`, `git`, `docker` trong sách này đều gõ ở đây. Ở góc phải thanh terminal có nút `+` để mở thêm cửa sổ, và một ô chọn để đổi giữa PowerShell và Git Bash — mục 0D.8 nói vì sao đôi khi cần đổi.

Bảng đầy đủ những phím tắt bạn sẽ thật sự dùng:

| Phím | Làm gì |
|---|---|
| `Ctrl + P` | Mở file theo tên |
| `Ctrl + Shift + F` | Tìm chữ trong cả dự án |
| `Ctrl + \`` | Bật tắt terminal |
| `Ctrl + S` | Lưu |
| `Ctrl + Z` | Hoàn tác |
| `Ctrl + F` | Tìm trong file đang mở |
| `Ctrl + H` | Tìm và thay trong file đang mở |
| `Ctrl + B` | Ẩn hiện Side Bar, lấy thêm chỗ cho code |
| `Ctrl + /` | Biến dòng đang đứng thành comment, hoặc bỏ comment |
| `Alt + ↑` / `Alt + ↓` | Đẩy dòng hiện tại lên hoặc xuống |
| `F2` | Đổi tên một biến hoặc hàm ở **mọi** chỗ nó được dùng |
| `F12` | Nhảy tới nơi hàm này được định nghĩa |
| `Alt + ←` | Quay lại chỗ vừa đứng trước khi nhảy |
| `Ctrl + Shift + P` | Ô lệnh — gõ tên việc muốn làm, không cần nhớ menu |

Hai phím `F12` và `Alt + ←` đi thành cặp và chúng đổi hẳn cách bạn đọc code. Đặt con trỏ vào tên một hàm, bấm `F12`, VS Code mở đúng file chứa hàm đó và cuộn tới đúng dòng. Đọc xong, `Alt + ←` đưa bạn về chỗ cũ. Cả cuốn sách này nói "hàm X nằm ở file Y" — nhưng khi tự đọc code, `F12` nhanh hơn tra sách.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Vì sao lắm phím tắt thế? Vì lập trình là công việc mà tay bạn ở trên bàn phím gần như suốt, và mỗi lần với tay sang chuột là một lần dòng suy nghĩ bị đứt. Không cần học hết bảng trên hôm nay. Học ba cái đầu, dùng chúng một tuần, rồi quay lại bảng này lấy thêm ba cái nữa. Sau một tháng chúng thành phản xạ và bạn không còn nhớ mình đã học chúng lúc nào.

### Đọc những gạch chân màu

VS Code báo lỗi bằng cách gạch chân dưới chữ. Ba màu, ba mức độ khác nhau, và biết phân biệt thì đỡ hoảng:

- **Gạch đỏ** — sai thật. Code sẽ không chạy, hoặc chạy sai. Phải sửa.
- **Gạch vàng** — cảnh báo. Code chạy được, nhưng có gì đó đáng ngờ: một biến khai rồi không dùng, một `import` thừa. Nên sửa, chưa gấp.
- **Gạch xanh lơ hoặc chữ mờ** — gợi ý. Có cách viết gọn hơn.

Rê chuột lên chỗ gạch chân thì hiện câu giải thích. Nếu bạn đã cài **Error Lens** ở mục 0D.4, câu ấy in thẳng ra cuối dòng và bạn không cần rê chuột.

Khi con trỏ đang ở một dòng có gạch chân, bấm `Ctrl + .` (dấu chấm) thì VS Code đề nghị vài cách sửa tự động. Với những lỗi đơn giản — thiếu `import`, sai tên thuộc tính — nó sửa đúng trong một lần bấm. Với lỗi phức tạp thì đừng bấm bừa; đọc câu lỗi trước.

### Hai thư mục đừng bao giờ sửa

Trong cây Explorer bạn sẽ thấy hai thư mục rất lớn. Chúng do máy sinh ra, và mọi thay đổi bạn viết vào đó sẽ bị ghi đè mà không báo:

- **`node_modules/`** — toàn bộ thư viện bên ngoài mà dự án dùng, hàng chục nghìn file. Nó được dựng lại từ `package.json` mỗi lần chạy `npm install`.
- **`src/generated/`** — code do Prisma sinh ra từ `schema.prisma`. Muốn đổi thì sửa `schema.prisma` rồi chạy lại `npx prisma generate`.

Mở ra đọc thì tốt, và đôi khi rất đáng đọc. Sửa thì không bao giờ.

> **DỪNG LẠI VÀ THỬ.** Bài tập năm phút để kiểm bạn đã dùng được VS Code chưa. Chưa cần có dự án — làm với một thư mục trống bất kỳ.
>
> 1. Tạo một thư mục tên `thu-vscode` ở đâu đó trên ổ D.
> 2. Nhấp chuột phải vào nó, chọn **Open with Code**.
> 3. Trong Explorer, bấm biểu tượng "tạo file mới", đặt tên `ghi-chu.md`.
> 4. Gõ vào vài dòng chữ. Nhìn lên tab và tìm cái chấm tròn.
> 5. Bấm `Ctrl + S`. Chấm tròn phải biến thành dấu `×`.
> 6. Bấm `` Ctrl + ` `` để mở terminal. Gõ `pwd` rồi `Enter` — đường dẫn in ra phải là thư mục `thu-vscode`.
> 7. Bấm `Ctrl + P`, gõ `ghi`, bấm `Enter`. File phải mở lên.
>
> Làm trôi cả bảy bước nghĩa là bạn đã đủ để bắt đầu Chương 1.

## 0D.6 Bật WSL2 và cài Docker Desktop

Phần này nặng nhất về dung lượng và thời gian, khoảng 30 phút, và nó cần khởi động lại máy một lần.

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy hình dung bạn muốn nấu một món cần một cái nồi rất riêng, một bếp riêng, và loại ga riêng. Có hai cách: cải tạo lại cả căn bếp nhà bạn cho hợp món đó, hoặc mượn về một cái xe bán đồ ăn đã có sẵn đủ nồi, bếp và ga bên trong, đỗ trước cửa, nấu xong thì trả lại. Cách thứ hai là container. Docker là công ty cho thuê xe. PostgreSQL, database mà dự án này dùng, sẽ chạy trong một cái xe như vậy, nên máy bạn không bị cài thêm gì lung tung và bạn dẹp nó đi được bất cứ lúc nào.

**WSL2 (Windows Subsystem for Linux, version 2)** là một hệ điều hành Linux nhỏ chạy bên trong Windows. Docker Desktop trên Windows dùng WSL2 làm nền, nên phải bật nó trước.

Mở PowerShell **bằng quyền Administrator** và gõ:

```powershell
# chạy trong PowerShell mở bằng quyền Administrator
wsl --install
```

Lệnh này bật hai tính năng của Windows, tải nhân Linux về, và cài sẵn một bản Ubuntu. Nó chạy khoảng năm tới mười phút và in ra nhiều dòng tiếng Anh; đó là bình thường. Khi nó xong, **khởi động lại máy**. Lệnh sẽ nhắc bạn làm việc đó, và đừng bỏ qua.

Sau khi máy khởi động lại, một cửa sổ đen có thể tự hiện ra và hỏi bạn đặt tên người dùng cùng mật khẩu cho Ubuntu. Cứ đặt, và ghi lại mật khẩu đó ở đâu đó — bạn hiếm khi cần, nhưng khi cần mà quên thì phiền. Nếu cửa sổ đó không hiện ra, cũng không sao.

Kiểm tra bằng:

```powershell
# chạy ở bất kỳ thư mục nào
wsl -l -v
```

```text
  NAME      STATE           VERSION
* Ubuntu    Running         2
```

Số `2` ở cột `VERSION` là thứ phải kiểm. Nếu là `1`, gõ `wsl --set-version Ubuntu 2` rồi chờ vài phút.

Bây giờ cài Docker. Vào `https://www.docker.com/products/docker-desktop`, tải bản Windows, chạy file `Docker Desktop Installer.exe`. Ở màn hình cấu hình, có một ô ghi *"Use WSL 2 instead of Hyper-V"* — **để nguyên dấu tick ở ô đó**. Cài xong, khởi động lại máy lần nữa nếu được nhắc.

Mở Docker Desktop từ menu Start. Lần đầu chạy, nó hiện màn hình chấp nhận điều khoản, rồi hỏi bạn có muốn đăng nhập không — bấm **Skip** hoặc **Continue without signing in**, dự án này không cần tài khoản Docker.

Chờ tới khi góc dưới bên trái cửa sổ Docker Desktop hiện một chấm tròn màu xanh lá kèm chữ **Engine running**. Chấm đó là thứ phải nhìn thấy trước khi gõ bất kỳ lệnh `docker` nào. Nếu chấm màu vàng và có chữ *starting*, chờ thêm; nó mất khoảng một phút.

```powershell
# chạy ở bất kỳ thư mục nào, sau khi Docker Desktop đã hiện "Engine running"
docker run hello-world
```

Màn hình sẽ tải về một gói nhỏ rồi in ra một đoạn bắt đầu bằng dòng `Hello from Docker!` và tiếp theo là mấy dòng giải thích. Nhìn thấy dòng đó nghĩa là xong.

> **CHẾ ĐỘ HỎNG.** Nếu `docker run hello-world` trả về `error during connect` kèm câu `The system cannot find the file specified`, nghĩa là Docker Desktop chưa chạy hoặc chưa chạy xong. Sửa theo thứ tự: (1) mở Docker Desktop và chờ chấm xanh; (2) nếu chấm vàng đứng yên quá ba phút, thoát hẳn Docker Desktop bằng cách bấm chuột phải vào biểu tượng con cá voi ở khay hệ thống rồi chọn Quit, sau đó mở lại; (3) nếu vẫn không lên, kiểm tra lại `wsl -l -v` phải hiện `2`; (4) khởi động lại máy.

> **ĐÁNH ĐỔI.** Docker Desktop chiếm khoảng 2.5GB ổ đĩa và giữ khoảng 1 tới 2GB RAM khi chạy. Trên máy 8GB RAM, chạy đồng thời Docker Desktop, VS Code và trình duyệt sẽ thấy chậm. Nếu máy bạn 4GB RAM, hãy đọc trước Chương 18: có một đường vòng dùng database miễn phí trên Neon ngay từ đầu thay vì chạy PostgreSQL trong Docker ở máy. Đường vòng đó đổi lại là bạn phải có mạng mới lập trình được, và không thử được các thao tác đụng vào cấu hình database ở tầng thấp.

## 0D.7 Bốn tài khoản

Cả bốn dùng chung một email, và nên là email bạn thật sự đọc, vì Vercel với Neon gửi cảnh báo qua đó.

**GitHub** — `https://github.com/signup`. Đây là nơi chứa code của bạn và cũng là tài khoản dùng để đăng nhập ba dịch vụ còn lại. Chọn tên người dùng cẩn thận vì nó xuất hiện trong mọi địa chỉ repository của bạn và đổi được nhưng phiền. Sau khi tạo xong, vào Settings → Password and authentication và bật **two-factor authentication**. Nghe như bước thừa với một dự án học tập, nhưng GitHub bắt buộc nó với nhiều thao tác, và bật sau khi đã có code thì mất công hơn.

**Vercel** — `https://vercel.com/signup`. Nơi chạy website thật của bạn. Chọn **Continue with GitHub** để đăng nhập bằng tài khoản vừa tạo. Vercel là công ty làm ra Next.js, và gói miễn phí của họ đủ cho một dự án trường học. Chưa cần làm gì thêm ở đây; Chương 46 quay lại.

**Neon** — `https://neon.tech`. Nơi chứa database PostgreSQL thật khi hệ thống lên sóng. Cũng chọn đăng nhập bằng GitHub. Gói miễn phí cho bạn một project với dung lượng đủ cho vài chục nghìn dòng dữ liệu. Chương 46 dùng tới.

**Google Cloud Console** — `https://console.cloud.google.com`. Đây là nơi bạn xin phép Google để người dùng đăng nhập vào hệ thống của bạn bằng tài khoản Google của họ. Lần đầu vào, Google bắt bạn đồng ý điều khoản và chọn quốc gia. Hãy tạo một project mới, đặt tên `lostlink-school`, rồi dừng lại ở đó — phần cấu hình thật nằm ở Chương 20, và làm sớm thì tới lúc đó bạn quên mất mình đã bấm gì.

> **CHẾ ĐỘ HỎNG.** Google Cloud Console có thể hỏi bạn thêm thẻ tín dụng để bật *billing account*. Với thứ chúng ta cần — OAuth để đăng nhập — bạn **không** cần bật billing. Nếu màn hình chặn lại và đòi thẻ, kiểm tra xem bạn có đang vô tình bật một dịch vụ khác không; đóng tab, vào lại, và chỉ tạo project trống. Chương 20 đi từng bước một qua phần này.

## 0D.8 PowerShell và Git Bash: hai cửa sổ, hai bộ luật

Trên Windows bạn sẽ gặp ba loại cửa sổ dòng lệnh, và nhầm giữa chúng gây ra một nhóm lỗi rất khó hiểu vì thông báo lỗi không nói gì về nguyên nhân thật.

**PowerShell** là cửa sổ mặc định của Windows hiện nay. Nhận ra nó bằng dòng nhắc lệnh bắt đầu bằng `PS`, ví dụ `PS C:\Users\Duc>`. Nó dùng bộ lệnh riêng của Microsoft — `Get-ChildItem`, `Set-Location`, `Remove-Item` — nhưng cũng nhận một số tên gọi tắt kiểu Linux như `ls`, `cd`, `rm`. Dùng PowerShell cho: mọi lệnh `npm`, mọi lệnh `node`, mọi lệnh `docker`, mọi lệnh `npx`, và phần lớn lệnh `git`.

**Git Bash** đi kèm khi cài Git. Nhận ra nó bằng dòng nhắc lệnh có tên máy và đường dẫn dùng gạch chéo xuôi, ví dụ `Duc@DESKTOP-A1B2 MINGW64 ~/lostlink-school`. Nó chạy đúng bộ lệnh của Linux. Dùng Git Bash khi: một hướng dẫn trên mạng viết lệnh theo kiểu Linux mà PowerShell không hiểu, hoặc khi bạn cần các lệnh như `grep`, `chmod`, `touch` không có sẵn trên PowerShell.

**Command Prompt** là cửa sổ kiểu cũ, nhận ra bằng dòng nhắc `C:\Users\Duc>` không có chữ `PS` ở đầu. Sách này không dùng nó. Nếu bạn lỡ mở nó và gõ một lệnh trong sách, nhiều lệnh sẽ báo lỗi mà không nói tại sao.

Khác biệt gây bối rối nhiều nhất nằm ở ba chỗ nhỏ.

Thứ nhất là cách viết biến. PowerShell viết `$env:DATABASE_URL`, Git Bash viết `$DATABASE_URL`, và một câu lệnh chép từ hướng dẫn viết cho Linux sẽ chạy im lặng nhưng sai trên PowerShell, vì PowerShell hiểu `$DATABASE_URL` là một biến rỗng chứ không báo lỗi.

Thứ hai là dấu nối. Git Bash nối nhiều lệnh bằng `&&`, và PowerShell bản mới cũng chấp nhận `&&`, nhưng PowerShell bản 5.1 — bản cài sẵn trong Windows 11 — thì không, và nó báo một lỗi phân tích syntax trông rất lạ. Cách an toàn trên PowerShell là gõ từng lệnh một, mỗi lệnh một dòng.

Thứ ba là đường dẫn. Git Bash coi ổ C là `/c/Users/Duc`, PowerShell coi nó là `C:\Users\Duc`. Cùng một thư mục, hai cách viết.

> **GÕ GÌ, GÕ Ở ĐÂU.** Quy tắc thực dụng cho cả cuốn sách: mặc định dùng PowerShell. Chỉ mở Git Bash khi sách nói rõ, hoặc khi một lệnh trên PowerShell báo lỗi mà bạn nghi là do khác biệt hệ điều hành. Cách nhanh nhất để mở đúng cửa sổ ở đúng thư mục: mở thư mục đó trong VS Code, rồi bấm `Ctrl + \`` — dấu huyền, phím bên trái số 1 — để mở terminal tích hợp, đã đứng sẵn ở thư mục dự án. Ở góc phải thanh terminal có một ô chọn cho phép đổi giữa PowerShell và Git Bash.

Có một trục trặc rất phổ biến khi chạy `npm` lần đầu trên PowerShell, và nó không phải lỗi của bạn.

> **CHẾ ĐỘ HỎNG.** Nếu gõ `npm -v` và nhận về `npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system`, nghĩa là Windows đang chặn mọi script PowerShell vì lý do bảo mật. Sửa bằng cách mở PowerShell với quyền Administrator và chạy `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, rồi gõ `Y` khi được hỏi. Câu lệnh này cho phép chạy script nằm trên máy bạn và script tải về có chữ ký; nó không mở cửa cho mọi thứ. Sau đó mở lại cửa sổ PowerShell thường và thử lại.

## 0D.9 Kiểm tra tổng thể

Mở một cửa sổ PowerShell mới hoàn toàn và chạy sáu lệnh sau, một lệnh một lần, đọc kết quả từng lệnh trước khi gõ lệnh tiếp theo.

```powershell
# chạy ở bất kỳ thư mục nào, trong một cửa sổ PowerShell mới
node -v
npm -v
git --version
git config --global user.email
docker --version
wsl -l -v
```

Kết quả đúng trông như thế này, với các con số version có thể khác:

```text
PS C:\Users\Duc> node -v
v24.9.0
PS C:\Users\Duc> npm -v
11.6.0
PS C:\Users\Duc> git --version
git version 2.51.0.windows.1
PS C:\Users\Duc> git config --global user.email
duc.tran@gmail.com
PS C:\Users\Duc> docker --version
Docker version 28.0.1, build a1b2c3d
PS C:\Users\Duc> wsl -l -v
  NAME      STATE           VERSION
* Ubuntu    Running         2
```

Sáu lệnh này chạy đúng cả sáu thì máy bạn đã sẵn sàng cho mười hai tuần tới. Chụp màn hình lại và lưu, vì nếu ba tuần nữa có gì đó hỏng, bạn sẽ muốn biết trạng thái lúc mọi thứ còn chạy được.

## 0D.10 Lệnh này báo lỗi như vậy nghĩa là gì

Bảng tra dưới đây gom những lỗi hay gặp nhất trong hai tiếng vừa rồi. Cột thứ ba là thứ làm trước, không phải thứ duy nhất làm được.

| Thông báo trên màn hình | Nghĩa thật | Sửa trước tiên |
|---|---|---|
| `'node' is not recognized as ... operable program` | Windows không tìm thấy `node` trong danh sách đường dẫn | Đóng terminal, mở cửa sổ mới |
| `'npm' is not recognized as ... operable program` | Như trên, và thường cùng nguyên nhân | Đóng terminal, mở cửa sổ mới |
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell đang chặn script | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` bằng quyền Administrator |
| `'nvm' is not recognized as ... operable program` | nvm-windows chưa cài, hoặc chưa mở cửa sổ mới sau khi cài | Mở cửa sổ mới; nếu vẫn lỗi thì cài lại `nvm-setup.exe` |
| `exit status 1` sau `nvm use 24` | Thiếu quyền tạo liên kết trong `C:\Program Files` | Mở PowerShell bằng Run as administrator rồi chạy lại |
| `Author identity unknown` / `Please tell me who you are` | Git chưa biết `user.name` và `user.email` | Chạy lại hai lệnh `git config --global` ở mục 0D.3 |
| `fatal: not a git repository` | Bạn đang ở thư mục chưa được Git quản lý | `cd` về đúng thư mục dự án, hoặc chạy `git init` nếu đây là dự án mới |
| `error during connect ... The system cannot find the file specified` | Docker Desktop chưa chạy | Mở Docker Desktop, chờ chấm xanh và chữ Engine running |
| `WSL 2 installation is incomplete` | Nhân Linux chưa cài hoặc chưa khởi động lại máy | Khởi động lại máy; nếu vẫn lỗi, chạy lại `wsl --install` |
| `The term 'ls' is not recognized` | Bạn đang ở Command Prompt, không phải PowerShell | Đóng cửa sổ, mở PowerShell |
| `EPERM: operation not permitted` khi `npm install` | File đang bị một chương trình khác giữ | Đóng VS Code và trình duyệt, xoá thư mục `node_modules`, chạy lại |
| `Port 3000 is already in use` | Một chương trình khác đang chiếm cổng 3000 | Tìm cửa sổ terminal cũ còn chạy `npm run dev` và bấm `Ctrl + C` trong đó |
| `Access is denied` khi cài phần mềm | Trình cài đặt cần quyền quản trị | Bấm chuột phải vào file cài đặt, chọn Run as administrator |
| Tiếng Việt gõ vào terminal hiện thành dấu hỏi | Bảng mã của cửa sổ không phải UTF-8 | Không đặt tên file và thư mục có dấu tiếng Việt; xem mục 1.3 |

Có một quy luật đáng nhớ hơn cả bảng này: **hai phần ba lỗi ở giai đoạn cài đặt được sửa bằng cách đóng terminal và mở cửa sổ mới, hoặc khởi động lại máy.** Nghe như lời khuyên lười biếng, nhưng nó có lý do kỹ thuật thật, giải thích ở mục 1.10 của chương sau: mỗi cửa sổ terminal giữ một bản sao của cấu hình môi trường tại thời điểm nó mở, và trình cài đặt sửa bản gốc chứ không sửa được bản sao đó.

## 0D.11 Tự kiểm tra

1. Chữ `LTS` trong "Node.js 24 LTS" nghĩa là gì, và vì sao dự án thật nên dùng bản LTS?
2. Sau khi cài Node.js xong, bạn phải làm gì trước khi gõ `node -v`, và tại sao?
3. Hai cách cài Node.js là gì? Trường hợp nào nên chọn cách thứ hai?
4. Vì sao email trong `git config --global user.email` nên trùng với email tài khoản GitHub?
5. Kể tên năm trong tám extension của VS Code và nói mỗi cái cứu bạn khỏi việc gì.
6. WSL2 là gì, và vì sao phải bật nó trước khi cài Docker Desktop?
7. Bạn nhìn vào đâu trên cửa sổ Docker Desktop để biết nó đã sẵn sàng nhận lệnh?
8. Ba loại cửa sổ dòng lệnh trên Windows là gì? Nhận ra mỗi loại bằng dấu hiệu nào ở dòng nhắc lệnh?
9. Trên PowerShell, biến môi trường viết thế nào, và trên Git Bash thì viết thế nào?
10. Lỗi `npm.ps1 cannot be loaded because running scripts is disabled` xảy ra vì sao, và sửa bằng lệnh nào?
11. Sáu lệnh kiểm tra tổng thể ở mục 0D.8 là gì?
12. Theo mục 0D.9, hai cách sửa nào giải quyết được phần lớn lỗi ở giai đoạn cài đặt?

## 0D.12 Prompt cho chương này

```text
# ROLE
Bạn là kỹ thuật viên hỗ trợ cài đặt môi trường lập trình trên Windows. Bạn không đoán
nguyên nhân; bạn hỏi để thu hẹp trước, rồi mới đưa cách sửa.

# CONTEXT
Máy: Windows 11, tài khoản người dùng có tên "Duc", ổ C còn khoảng 30GB.
Tôi đang cài môi trường cho một dự án Next.js 16 + Prisma 7 + PostgreSQL 17.
Tôi đã cài: <liệt kê thứ đã cài xong và version, hoặc ghi "chưa cài gì">.
Lệnh tôi vừa gõ: <chép nguyên lệnh>
Cửa sổ tôi đang dùng: <PowerShell thường / PowerShell Administrator / Git Bash>
Thư mục hiện tại của terminal: <chép nguyên dòng nhắc lệnh>
Thông báo lỗi đầy đủ:
<chép nguyên văn, không cắt bớt, không dịch>

# GOAL
Tìm nguyên nhân thật của lỗi trên và cho tôi các bước sửa. Kết quả cuối cùng là lệnh tôi
vừa gõ chạy được, và tôi hiểu vì sao trước đó nó không chạy.

# CONSTRAINTS
- Không đề xuất cài lại Windows, không đề xuất đổi hệ điều hành.
- Không đề xuất cài thêm phần mềm nào ngoài danh sách trong CONTEXT.
- Nếu thông tin tôi cung cấp chưa đủ để xác định nguyên nhân, hãy hỏi tôi tối đa 3 câu
  trước khi đưa cách sửa. Không đoán.
- Mỗi bước sửa phải kèm cách kiểm tra xem bước đó có tác dụng chưa.
- Tiếng Việt, thuật ngữ giữ nguyên tiếng Anh.

# RULES
1. Bắt đầu bằng một câu nêu nguyên nhân có khả năng cao nhất.
2. Liệt kê các bước sửa theo thứ tự từ ít rủi ro nhất tới nhiều rủi ro nhất.
3. Không gộp nhiều thao tác vào một bước.
4. Với mỗi lệnh bạn đưa ra, ghi rõ cửa sổ nào và cần quyền Administrator hay không.
5. Nếu cách sửa có thể xoá dữ liệu hoặc cấu hình của tôi, cảnh báo ngay trong bước đó.

# OUTPUT
Trả về: 1 câu nêu nguyên nhân, rồi danh sách bước đánh số, mỗi bước gồm lệnh + cửa sổ +
cách kiểm tra. Không kèm lời dẫn, không kèm lời an ủi.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi có đủ thông tin để kết luận không? Nếu không, tôi đã hỏi thay vì đoán
- [ ] Mọi lệnh đều ghi rõ chạy ở cửa sổ nào
- [ ] Mọi bước đều có cách kiểm tra kết quả
- [ ] Tôi không đề xuất phần mềm nào ngoài CONTEXT
```

**Vì sao prompt này viết như vậy.** Sáu dòng đầu của `CONTEXT` — máy gì, đã cài gì, gõ lệnh nào, ở cửa sổ nào, thư mục nào, lỗi ra sao — là toàn bộ khác biệt giữa một câu trả lời trúng và một danh sách năm nguyên nhân chung chung. Đặc biệt hai dòng "cửa sổ tôi đang dùng" và "thư mục hiện tại": rất nhiều lỗi trên Windows chỉ do sai một trong hai thứ đó, và không có mô hình nào đoán ra nếu bạn không nói. Câu "chép nguyên văn, không cắt bớt, không dịch" chặn thói quen tóm tắt lỗi; phần bị bạn cắt đi thường chính là phần chứa manh mối. Ràng buộc "hỏi tối đa 3 câu trước khi đưa cách sửa, không đoán" chặn hành vi mặc định tai hại nhất: mô hình rất ngại nói "tôi chưa đủ dữ kiện", nên nó sẽ dựng ra một nguyên nhân nghe hợp lý và bạn đi sửa một thứ không hỏng. Quy tắc số 2 — sắp theo mức rủi ro tăng dần — giữ cho bạn không xoá `node_modules` ở bước một khi bước đơn giản là mở lại terminal. Và quy tắc số 5 tồn tại vì mô hình rất sẵn sàng đề xuất `Remove-Item -Recurse -Force` mà không nói trước rằng lệnh đó không hoàn tác được.

```text
# ROLE
Bạn là người soạn checklist kiểm tra môi trường. Bạn chỉ tạo ra thứ kiểm được bằng mắt,
không tạo ra thứ phải tin.

# CONTEXT
Tôi vừa cài xong môi trường lập trình trên Windows 11 gồm: Node.js 24 LTS, npm, Git kèm
cấu hình user.name và user.email, VS Code kèm 8 extension (ESLint, Prettier, Tailwind CSS
IntelliSense, Prisma, Error Lens, Pretty TypeScript Errors, GitLens, Docker), WSL2 với
Ubuntu, và Docker Desktop.
Tôi cũng đã tạo 4 tài khoản: GitHub, Vercel, Neon, Google Cloud Console.
Tôi chưa từng lập trình, nên tôi không biết kết quả đúng của một lệnh trông ra sao.

# GOAL
Soạn cho tôi một checklist kiểm tra để tôi tự xác nhận môi trường đã sẵn sàng. Kết quả
cuối cùng là tôi chạy hết checklist trong 10 phút và biết chắc chắn còn thiếu cái gì.

# CONSTRAINTS
- Mỗi mục kiểm tra phải có: lệnh cần gõ hoặc thao tác cần làm, và mô tả bằng chữ về kết
  quả đúng trông thế nào trên màn hình.
- Không dùng ảnh, không mô tả bằng cách bảo tôi "xem tài liệu".
- Không mục nào được có kết quả kiểu "nếu không có lỗi là được". Phải nói rõ thấy gì.
- Tối đa 15 mục.
- Tiếng Việt.

# RULES
1. Sắp thứ tự theo phụ thuộc: kiểm cái nền trước, cái xây trên nó sau.
2. Với các lệnh, ghi rõ chạy ở PowerShell thường hay PowerShell Administrator.
3. Với các thao tác trên giao diện, mô tả đường đi bằng dạng "Menu → Mục → Mục con".
4. Mỗi mục thêm một dòng: nếu kết quả sai thì đọc lại bước nào.

# OUTPUT
Một bảng 4 cột: số thứ tự / việc cần làm / kết quả đúng trông thế nào / nếu sai thì làm gì.
Không kèm lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không mục nào có kết quả mô tả kiểu "không báo lỗi"
- [ ] Mọi lệnh đều ghi rõ loại cửa sổ
- [ ] Thứ tự tôn trọng phụ thuộc: WSL2 đứng trước Docker, Node đứng trước npm
- [ ] Không quá 15 mục
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không mục nào được có kết quả kiểu nếu không có lỗi là được" là phần đáng học nhất ở prompt này. Với người mới, "không báo lỗi" là một tiêu chí vô dụng, vì họ chưa biết lỗi trông ra sao và rất nhiều lệnh im lặng khi thất bại. Bắt mô tả kết quả đúng bằng chữ — "một dòng bắt đầu bằng `v24.`", "một chấm tròn màu xanh lá kèm chữ Engine running" — biến checklist từ thứ để tin thành thứ để nhìn. Quy tắc số 1 về thứ tự phụ thuộc chặn một lỗi rất hay gặp khi nhờ mô hình soạn checklist: nó liệt kê theo thứ tự bạn kể trong `CONTEXT` chứ không theo thứ tự kỹ thuật, và bạn đi kiểm Docker trước khi kiểm WSL2, rồi mất thời gian với một thất bại đã được báo trước. Giới hạn 15 mục ép mô hình chọn cái quan trọng thay vì liệt kê hết mọi thứ kiểm được.

## 0D.13 Nếu bị kẹt

**"Tôi cài xong hết nhưng `node -v` vẫn không nhận."** Làm theo đúng thứ tự này và dừng lại khi nó chạy. Một, đóng *mọi* cửa sổ terminal đang mở, kể cả terminal bên trong VS Code, rồi mở một cửa sổ mới. Hai, khởi động lại máy. Ba, mở lại file cài đặt Node.js và chọn Repair. Bốn, gõ `Get-Command node` trên PowerShell: nếu nó in ra một đường dẫn, `node` có tồn tại và vấn đề nằm ở chỗ khác; nếu nó báo không tìm thấy, cài lại từ đầu. Trong bốn bước này, bước một giải quyết phần lớn trường hợp và bước bốn hiếm khi cần tới.

**"Máy tôi không có đủ 20GB trống."** Có thể cắt bớt. Docker Desktop cùng WSL2 chiếm khoảng 4GB và đó là phần nặng nhất; bạn bỏ được cả hai nếu chấp nhận dùng database trên Neon ngay từ Chương 18. Bốn thứ còn lại — Node, Git, VS Code, và thư mục `node_modules` của dự án — cần khoảng 2GB. Nếu bạn không có nổi 6GB trống, hãy dọn ổ đĩa trước, vì hết chỗ giữa chừng gây ra những lỗi trông không liên quan gì tới dung lượng.

**"Tôi đã cài Node từ trước, version cũ, có cần gỡ không."** Nếu là Node 20 hoặc 22, dự án này vẫn chạy được phần lớn nhưng bạn sẽ gặp vài chỗ lệch, và sách không kiểm chứng cho những version đó. Cách gọn nhất: cài nvm-windows, rồi `nvm install 24` và `nvm use 24`. nvm quản lý được cả version cũ bạn đang có, nên không mất gì. Nếu là Node 18 trở xuống, hãy gỡ hẳn qua Settings → Apps → Installed apps trước khi cài nvm, vì bản cũ để lại một số file gây lẫn.

**"Docker Desktop bật lên rồi tự tắt."** Thường là do WSL2 chưa xong. Mở PowerShell Administrator, chạy `wsl --update`, rồi `wsl --shutdown`, rồi mở lại Docker Desktop. Nếu vẫn vậy, kiểm tra trong BIOS xem tính năng ảo hoá đã bật chưa — trên nhiều máy nó có tên *Intel VT-x* hoặc *AMD-V* hoặc *SVM Mode*, và một số laptop xuất xưởng với nó tắt. Cách kiểm nhanh không cần vào BIOS: mở Task Manager, tab Performance, chọn CPU, và tìm dòng *Virtualization* — nó phải ghi *Enabled*.

**"Tôi làm hết rồi nhưng vẫn thấy chưa chắc chắn."** Chạy lại sáu lệnh ở mục 0D.8 trong một cửa sổ mới. Sáu lệnh đó là định nghĩa của "xong". Nếu cả sáu chạy đúng, hãy sang Chương 1 và đừng cài thêm gì nữa — có một cám dỗ rất mạnh là cài thêm công cụ "cho đủ bộ", và mỗi công cụ thừa là một thứ có thể hỏng mà bạn không biết cách sửa.

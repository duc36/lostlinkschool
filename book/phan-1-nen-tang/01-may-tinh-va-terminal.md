# Chương 1 — Máy tính và terminal

> **Sau chương này bạn làm được gì**
> - Nói được một đường dẫn bất kỳ trên máy bạn là tuyệt đối hay tương đối, và nó trỏ tới đâu
> - Di chuyển giữa các thư mục, tạo, xoá, chép, đổi tên file bằng terminal mà không dùng chuột
> - Dùng thành thạo 25 lệnh dòng lệnh, cả bản kiểu Unix lẫn bản PowerShell tương đương
> - Đọc một thông báo lỗi và tách nó thành ba phần: hỏng cái gì, ở đâu, gợi ý gì
> - Xem và đặt biến môi trường, và giải thích được vì sao `PATH` quyết định máy có tìm thấy `node` hay không
> - Dựng bằng lệnh một cây thư mục ba tầng giống cấu trúc thật của dự án
>
> **Bạn cần có trước:** đã làm xong Chương 0D, sáu lệnh kiểm tra ở mục 0D.9 đều chạy đúng.   **Thời gian ước lượng:** 180 phút

Bác bảo vệ ở đầu Chương 0A có một cuốn sổ và một cái thùng carton. Bác biết chính xác cái thùng nằm ở đâu, và bác lấy đồ ra bằng tay. Nếu trường có ba trăm cái thùng như vậy, xếp thành hai mươi hàng trong một cái kho, thì bác sẽ cần một cách khác: một cách để nói *"hàng thứ tư, kệ thứ hai, thùng thứ bảy"* mà không cần đi bộ tới đó xem thử.

Máy tính của bạn có khoảng vài trăm nghìn file. Từ trước tới nay bạn tìm chúng bằng cách nhìn và bấm — mở thư mục này, cuộn xuống, mở thư mục kia. Cách đó chạy tốt với vài chục file. Nó ngừng chạy tốt khi bạn cần bảo máy làm cùng một việc với hai trăm file, hoặc khi bạn cần nói cho một chương trình khác biết một file nằm ở đâu, hoặc khi bạn cần lặp lại chính xác chuỗi thao tác hôm qua.

Chương này dạy bạn cách nói chuyện với máy tính bằng chữ. Đó là chương ít hấp dẫn nhất trong Phần 1 và cũng là chương bạn dùng lại nhiều nhất — mỗi buổi làm việc trong mười một tuần tới đều bắt đầu bằng vài lệnh trong chương này.

## 1.1 File và thư mục

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hãy hình dung một cái tủ hồ sơ. Trong tủ có các ngăn kéo, trong ngăn kéo có các cặp tài liệu, trong cặp có các tờ giấy, và một cặp cũng đựng được cặp nhỏ hơn. Tờ giấy là thứ chứa nội dung; cặp chỉ chứa những thứ khác. Máy tính tổ chức đúng như vậy: tờ giấy gọi là file, cặp gọi là thư mục, và mỗi thứ có một địa chỉ đầy đủ mô tả đường đi từ ngoài vào.

Một **file** là một mẩu dữ liệu có tên, nằm trên ổ đĩa. Ảnh chụp là một file. Bài văn bạn gõ là một file. Một dòng code cũng nằm trong một file. Điểm chung: file chứa nội dung.

Một **thư mục** — *folder* trong tiếng Anh của Windows, *directory* trong tiếng Anh của lập trình, và sách này dùng chữ thư mục — không chứa nội dung. Nó chỉ chứa tên của những file và thư mục khác. Một thư mục nằm trong thư mục khác, tầng này qua tầng kia, và cấu trúc lồng nhau ấy gọi là **cây thư mục**.

Trên Windows, gốc của mỗi cây là một ổ đĩa: `C:`, đôi khi có thêm `D:`. Mọi thứ trong máy bạn nằm đâu đó bên dưới một trong các gốc ấy.

```text
C:\
├── Program Files\
├── Users\
│   └── Duc\
│       ├── Desktop\
│       ├── Documents\
│       └── lostlink-school\
│           ├── app\
│           └── README.md
└── Windows\
```

*Cây thư mục là một cấu trúc lồng nhau có đúng một gốc, nên mọi file trên máy đều có đúng một đường đi từ gốc tới nó — và đó là lý do một địa chỉ file không bao giờ mơ hồ.*

Thư mục `C:\Users\Duc` có tên riêng là **home directory** — thư mục nhà của bạn. Mọi thứ thuộc về bạn nằm trong đó. Terminal thường mở ra ở đúng chỗ này, và trong nhiều ngữ cảnh nó được viết tắt bằng dấu ngã `~`.

## 1.2 Đường dẫn: tuyệt đối và tương đối

Một **path** — đường dẫn, chuỗi chữ mô tả vị trí của một file hoặc thư mục — có hai kiểu, và nhầm giữa hai kiểu này là nguồn của rất nhiều lỗi trong tuần đầu.

**Đường dẫn tuyệt đối** bắt đầu từ gốc và mô tả trọn đường đi. Trên Windows nó bắt đầu bằng tên ổ đĩa:

```text
C:\Users\Duc\lostlink-school\app\src\lib\text-vi.ts
```

Đường dẫn tuyệt đối luôn trỏ tới cùng một chỗ, bất kể bạn đang đứng ở đâu. Nó dài, nhưng nó không bao giờ mơ hồ.

**Đường dẫn tương đối** không bắt đầu từ gốc. Nó mô tả đường đi tính từ **thư mục hiện tại** — chỗ terminal của bạn đang đứng lúc này. Nếu terminal đang ở `C:\Users\Duc\lostlink-school`, thì:

```text
app\src\lib\text-vi.ts
```

trỏ tới đúng cùng một file. Ngắn hơn nhiều, nhưng nó chỉ đúng khi bạn đang đứng đúng chỗ.

Hai ký hiệu đặc biệt xuất hiện khắp nơi và cần nhớ kỹ:

Dấu chấm đơn `.` nghĩa là **chính thư mục hiện tại**. Lệnh `code .` nghĩa là "mở VS Code với thư mục tôi đang đứng". Đường dẫn `./app/src` và `app/src` trỏ tới cùng một chỗ; dấu `./` chỉ để nói rõ rằng đây là đường dẫn tương đối chứ không phải tên một chương trình.

Hai dấu chấm `..` nghĩa là **thư mục cha**, tức là lùi ra một tầng. Nếu bạn đang ở `lostlink-school\app\src`, thì `..` là `lostlink-school\app`, và `..\..` là `lostlink-school`. Bạn ghép được với tên thư mục khác: `..\prisma\schema.prisma` nghĩa là lùi ra một tầng rồi đi vào `prisma`.

| Bạn đang ở | Bạn gõ | Kết quả trỏ tới |
|---|---|---|
| `C:\Users\Duc\lostlink-school` | `app` | `C:\Users\Duc\lostlink-school\app` |
| `C:\Users\Duc\lostlink-school` | `.\app` | cùng chỗ, viết rõ hơn |
| `C:\Users\Duc\lostlink-school\app` | `..` | `C:\Users\Duc\lostlink-school` |
| `C:\Users\Duc\lostlink-school\app\src` | `..\..` | `C:\Users\Duc\lostlink-school` |
| `C:\Users\Duc\lostlink-school\app\src` | `..\..\README.md` | file `README.md` ở gốc dự án |
| bất kỳ đâu | `C:\Windows` | luôn là `C:\Windows` |

Về dấu gạch chéo: Windows dùng gạch ngược `\`, còn Linux, macOS và gần như mọi công cụ lập trình dùng gạch xuôi `/`. Tin tốt là PowerShell chấp nhận cả hai, và mọi code bạn viết trong dự án này dùng gạch xuôi. Sách viết gạch xuôi trong code và trong đường dẫn dự án, viết gạch ngược khi mô tả một đường dẫn Windows đầy đủ kiểu `C:\Users\Duc`.

> **DỪNG LẠI VÀ THỬ.** Mở PowerShell. Gõ `pwd` và đọc dòng trả về — đó là thư mục hiện tại của bạn. Gõ `cd ..` rồi `pwd` lại, xem nó lùi ra một tầng. Gõ `cd ..` thêm hai lần nữa và quan sát: tới lúc nào thì nó ngừng lùi được? Cuối cùng gõ `cd ~` để về thẳng home directory. Ba phút này dạy bạn nhiều hơn ba đoạn văn.

## 1.3 Đuôi file, và một quy tắc đặt tên bạn nên theo từ hôm nay

Phần sau dấu chấm cuối cùng trong tên file gọi là **extension** — đuôi file. `text-vi.ts` có đuôi `ts`, `README.md` có đuôi `md`, `schema.prisma` có đuôi `prisma`.

Điều quan trọng cần hiểu đúng ngay từ đầu: **đuôi file không quyết định nội dung file, nó chỉ là một quy ước để con người và chương trình đoán nội dung.** Bạn đổi tên `anh.jpg` thành `anh.txt` thì nội dung không đổi một byte nào; chỉ có Windows là thôi mở nó bằng trình xem ảnh. Ngược lại, một file `.ts` chỉ là văn bản thuần; thứ biến nó thành TypeScript là những gì bạn viết bên trong.

Windows mặc định **giấu đuôi file**, và đây là một cài đặt bạn phải tắt ngay bây giờ. Khi đuôi bị giấu, bạn tạo một file tên `index` và tưởng đã tạo `index.ts`, hoặc bạn tạo `index.ts.txt` mà không hề biết.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở File Explorer bằng `Windows + E`. Trên thanh công cụ, bấm **View → Show → File name extensions** và tick vào ô đó. Trong cùng menu, tick luôn **Hidden items**, vì nhiều file cấu hình quan trọng của dự án bắt đầu bằng dấu chấm — `.env`, `.gitignore` — và Windows coi chúng là file ẩn. Sau khi tick, tên file trong Explorer sẽ hiện đầy đủ dạng `README.md` thay vì chỉ `README`.

Những đuôi file bạn sẽ gặp trong dự án này:

| Đuôi | Nội dung bên trong | Xuất hiện ở đâu |
|---|---|---|
| `.ts` | TypeScript, code chạy trên server hoặc dùng chung | `src/lib/`, `src/server/` |
| `.tsx` | TypeScript có kèm syntax giao diện React | `src/app/`, `src/components/` |
| `.css` | Quy tắc trình bày | `src/app/globals.css` |
| `.json` | Dữ liệu có cấu trúc, dạng máy đọc | `package.json`, `tsconfig.json` |
| `.md` | Văn bản có định dạng đơn giản | `README.md`, cả cuốn sách này |
| `.prisma` | Mô tả cấu trúc database | `prisma/schema.prisma` |
| `.env` | Cấu hình chứa mật khẩu và khoá, không đưa lên GitHub | gốc thư mục `app/` |
| `.yml` | Cấu hình, thường cho công cụ vận hành | `docker-compose.yml` |

Về đặt tên: **đừng dùng dấu tiếng Việt, đừng dùng khoảng trắng, đừng dùng chữ hoa trong tên file code.** Ba quy tắc này không phải chân lý kỹ thuật, chúng là quy ước, nhưng đi ngược lại chúng thì bạn trả giá.

Dấu tiếng Việt gây lỗi vì nhiều công cụ dòng lệnh xử lý bảng mã không nhất quán, và một file tên `bảo-mật.ts` có thể mở được trên máy bạn nhưng thất bại khi deploy lên server chạy Linux. Khoảng trắng gây lỗi vì terminal tách lệnh theo khoảng trắng, nên `cd bao mat` bị hiểu thành hai tham số riêng biệt; nếu buộc phải dùng, bạn phải bọc trong dấu ngoặc kép: `cd "bao mat"`. Chữ hoa gây lỗi kiểu tinh vi nhất: Windows coi `Item.tsx` và `item.tsx` là cùng một file, còn Linux — nơi code của bạn sẽ chạy sau khi deploy — coi chúng là hai file khác nhau. Code chạy ngon trên máy bạn rồi thất bại trên Vercel với lỗi "không tìm thấy module" là một trong những cách mất thời gian khó chịu nhất, và nó bắt nguồn từ đúng chỗ này.

Quy ước của dự án này: tên file viết thường, các từ nối bằng dấu gạch ngang, kiểu `text-vi.ts`, `bao-mat/page.tsx`, `match-candidate.ts`. Ngoại lệ duy nhất là tên file React component, viết theo kiểu `ItemCard.tsx` với chữ đầu mỗi từ viết hoa — đó là quy ước riêng của cộng đồng React, và Chương 8 giải thích vì sao.

## 1.4 Terminal là gì, và vì sao đáng học

**Terminal** là một cửa sổ để ra lệnh cho máy tính bằng chữ. Bạn gõ một dòng, bấm `Enter`, máy làm và in kết quả ra. Hết. Không có gì bí ẩn ở đây, và cũng không có gì đáng sợ — mọi thứ bạn làm bằng chuột đều làm được bằng chữ, chỉ khác cách nói.

Câu hỏi hợp lý là vì sao phải học một cách khó hơn để làm cùng một việc. Có bốn lý do, và chúng đều thực dụng.

Lý do thứ nhất là **lặp lại chính xác**. Chuỗi năm cú bấm chuột hôm nay bạn nhớ; hai tuần nữa bạn không nhớ, và không ghi lại được. Một dòng lệnh thì chép ra file được, dán vào tài liệu được, và ba tháng sau chạy lại vẫn cho đúng kết quả cũ.

Lý do thứ hai là **rất nhiều công cụ chỉ có giao diện dòng lệnh**. Prisma, npm, Git, Docker, Playwright — không cái nào có nút bấm cho mọi việc bạn cần làm. Đây không phải sự bất tiện do lười thiết kế; một giao diện chữ ghép được với giao diện chữ khác, còn hai giao diện đồ hoạ thì không nói chuyện với nhau được.

Lý do thứ ba là **kết quả nói rõ ràng hơn**. Khi một thao tác thất bại, cửa sổ đồ hoạ thường hiện "Đã xảy ra lỗi". Terminal in ra tên file, số dòng, và câu mô tả. Thông tin đó là thứ bạn cần để sửa.

Lý do thứ tư là **bạn ghép được các lệnh lại**. Kết quả của lệnh này chuyển thành đầu vào của lệnh kia, và từ ba lệnh đơn giản bạn dựng được một việc phức tạp mà không ai viết sẵn chương trình cho.

> **ĐÁNH ĐỔI.** Terminal không tha thứ. Bấm nút Delete trong Explorer thì file vào Recycle Bin và lấy lại được; chạy `Remove-Item -Recurse -Force` thì file biến mất không có bước trung gian nào. Không có hộp thoại "Bạn có chắc không", không có nút Undo. Cái giá của tốc độ là bạn phải đọc lại lệnh trước khi bấm `Enter`, đặc biệt là mọi lệnh có chữ `rm`, `Remove`, hoặc cờ `-Force`. Một thói quen đáng tập từ hôm nay: trước khi chạy một lệnh xoá, chạy lệnh `ls` với cùng đường dẫn đó trước, để nhìn xem mình sắp xoá đúng những gì.

## 1.5 Giải phẫu một dòng lệnh

Mọi lệnh đều có cùng cấu trúc, và nhìn ra cấu trúc đó thì mọi lệnh lạ đều bớt lạ.

```text
PS C:\Users\Duc> Get-ChildItem -Path .\app -Recurse
   ↑              ↑             ↑            ↑
   |              |             |            └─ cờ, bật một chế độ
   |              |             └────────────── tham số kèm giá trị
   |              └──────────────────────────── tên lệnh
   └─────────────────────────────────────────── dòng nhắc lệnh, máy tự in
```

**Dòng nhắc lệnh** là phần máy in ra để nói "tôi đang chờ". Trên PowerShell nó có dạng `PS <đường dẫn>>`, và cái đường dẫn nằm giữa cho bạn biết terminal đang đứng ở đâu — thông tin quan trọng nhất trên màn hình. Bạn không gõ phần này.

**Tên lệnh** là từ đầu tiên. Nó là tên của một chương trình hoặc một lệnh có sẵn.

**Tham số** là những thứ đứng sau, cung cấp dữ liệu cho lệnh: tên file, đường dẫn, chuỗi ký tự.

**Cờ** — *flag* hay *option* — là tham số đặc biệt bật hoặc tắt một chế độ. Trên PowerShell chúng bắt đầu bằng một dấu gạch ngang: `-Recurse`, `-Force`. Ở bản lệnh kiểu Unix, cờ ngắn dùng một gạch và một chữ cái (`-r`), cờ dài dùng hai gạch và một từ (`--recursive`).

Khoảng trắng tách các phần. Chính vì vậy mà tên file có khoảng trắng gây rắc rối, và chính vì vậy mà `cd Program Files` thất bại trong khi `cd "Program Files"` thành công.

## 1.6 Hai mươi lăm lệnh dùng hằng ngày

Bảng dưới đây là bảng tra bạn sẽ quay lại nhiều lần. Cột thứ hai là tên lệnh mà bạn gõ được ở cả PowerShell lẫn Git Bash; cột thứ ba là tên đầy đủ của PowerShell, dùng khi bạn cần cờ riêng của Windows hoặc khi cần tra tài liệu.

| # | Gõ được ở cả hai | Tên đầy đủ PowerShell | Làm gì |
|---|---|---|---|
| 1 | `pwd` | `Get-Location` | In đường dẫn thư mục hiện tại |
| 2 | `ls` | `Get-ChildItem` | Liệt kê file và thư mục con |
| 3 | `cd <thư mục>` | `Set-Location` | Đi vào một thư mục |
| 4 | `cd ..` | `Set-Location ..` | Lùi ra thư mục cha |
| 5 | `cd ~` | `Set-Location $HOME` | Về home directory |
| 6 | `mkdir <tên>` | `New-Item -ItemType Directory` | Tạo thư mục mới |
| 7 | — | `New-Item <tên> -ItemType File` | Tạo một file rỗng |
| 8 | `rm <file>` | `Remove-Item` | Xoá một file |
| 9 | `rm -r <thư mục>` | `Remove-Item -Recurse` | Xoá thư mục và mọi thứ bên trong |
| 10 | `cp <nguồn> <đích>` | `Copy-Item` | Sao chép file |
| 11 | `mv <cũ> <mới>` | `Move-Item` | Di chuyển, hoặc đổi tên |
| 12 | `cat <file>` | `Get-Content` | In toàn bộ nội dung file ra màn hình |
| 13 | — | `Get-Content <file> -TotalCount 20` | In 20 dòng đầu |
| 14 | — | `Get-Content <file> -Tail 20` | In 20 dòng cuối |
| 15 | `echo "chuỗi"` | `Write-Output` | In một chuỗi ra màn hình |
| 16 | `echo "x" > f.txt` | như bên trái | Ghi chuỗi vào file, xoá nội dung cũ |
| 17 | `echo "x" >> f.txt` | như bên trái | Nối chuỗi vào cuối file, giữ nội dung cũ |
| 18 | — | `Select-String "chuỗi" <file>` | Tìm những dòng có chứa chuỗi |
| 19 | — | `Get-ChildItem -Recurse -Filter "*.ts"` | Tìm file theo tên, cả trong thư mục con |
| 20 | `tree` | `tree /F` | Vẽ cây thư mục ra màn hình |
| 21 | `clear` | `Clear-Host` | Xoá màn hình cho dễ nhìn |
| 22 | — | `Get-Command <tên>` | Chương trình này nằm ở file nào |
| 23 | — | `Get-History` | Danh sách lệnh đã gõ trong phiên làm việc này |
| 24 | — | `Get-Help <lệnh>` | Đọc hướng dẫn của một lệnh |
| 25 | `exit` | `exit` | Đóng cửa sổ terminal |

Ba dòng đầu là ba lệnh bạn dùng nhiều nhất, cộng lại chiếm khoảng tám mươi phần trăm số lần gõ. Nếu chỉ nhớ được ba lệnh, hãy nhớ `pwd`, `ls`, `cd`.

Vài chỗ đáng nói kỹ hơn.

**Lệnh số 7, tạo file rỗng.** Trên Linux và Git Bash, lệnh này tên là `touch`. PowerShell không có `touch`, và đây là chỗ người mới hay vấp khi làm theo hướng dẫn trên mạng. Bản PowerShell là `New-Item ten-file.ts -ItemType File`. Trong thực tế bạn ít dùng lệnh này, vì tạo file trong VS Code bằng chuột nhanh hơn.

**Lệnh số 9, xoá thư mục.** Đây là lệnh nguy hiểm nhất trong bảng. `Remove-Item -Recurse -Force node_modules` xoá hàng chục nghìn file trong vài giây và không hoàn tác được. Trước khi chạy, hãy chạy `pwd` để chắc chắn bạn đang ở đâu.

**Lệnh số 16 và 17, chuyển hướng đầu ra.** Dấu `>` lấy thứ mà lệnh định in ra màn hình và ghi vào file, xoá sạch nội dung cũ của file. Dấu `>>` cũng vậy nhưng nối vào cuối. Nhầm `>` với `>>` là một cách mất file rất nhanh.

**Lệnh số 18 và 19, tìm kiếm.** Trên Linux hai lệnh này là `grep` và `find`, hai cái tên bạn sẽ thấy khắp nơi trong tài liệu tiếng Anh. PowerShell dùng tên khác. Ví dụ thật: muốn tìm mọi file TypeScript có nhắc tới `normalizeVi`, bạn gõ `Get-ChildItem -Recurse -Filter "*.ts" | Select-String "normalizeVi"`. Dấu `|` — gọi là *pipe* — chuyển kết quả của lệnh bên trái làm đầu vào cho lệnh bên phải, và đó chính là khả năng ghép lệnh đã nói ở mục 1.4.

**Lệnh số 22, tìm chương trình.** `Get-Command node` in ra đường dẫn đầy đủ tới file `node.exe` mà máy sẽ chạy khi bạn gõ `node`. Đây là công cụ chẩn đoán số một khi một lệnh "không tìm thấy" hoặc khi máy chạy nhầm version.

Có ba phím bấm quan trọng không phải lệnh nhưng tiết kiệm thời gian hơn phần lớn lệnh trong bảng.

Phím `Tab` **tự điền nốt tên**. Gõ `cd lost` rồi bấm `Tab`, PowerShell điền nốt thành `cd lostlink-school\`. Bạn nên dùng phím này cho mọi tên file và thư mục, không phải vì lười mà vì nó loại bỏ hẳn lỗi gõ sai tên — một trong hai nguồn lỗi lớn nhất của tuần đầu.

Phím `mũi tên lên` **gọi lại lệnh vừa gõ**. Bấm nhiều lần để đi ngược lịch sử. Khi bạn đang sửa lỗi và phải chạy đi chạy lại cùng một lệnh, phím này là thứ bạn dùng nhiều nhất trong cả buổi.

Tổ hợp `Ctrl + C` **dừng chương trình đang chạy**. Khi bạn chạy `npm run dev`, terminal bị chiếm và không nhận lệnh mới; `Ctrl + C` trả nó về. Nếu terminal có vẻ treo, `Ctrl + C` là thứ thử đầu tiên.

> **DỪNG LẠI VÀ THỬ.** Mở PowerShell, gõ `cd ~` rồi `mkdir thu-nghiem`, `cd thu-nghiem`. Bây giờ gõ `echo "dong mot" > ghi-chu.txt`, rồi `echo "dong hai" >> ghi-chu.txt`, rồi `cat ghi-chu.txt`. Bạn phải thấy hai dòng. Bây giờ gõ `echo "dong ba" > ghi-chu.txt` rồi `cat` lại — hai dòng cũ biến mất. Đó là khác biệt giữa `>` và `>>`, và thấy nó một lần thì nhớ mãi. Dọn dẹp bằng `cd ..` rồi `rm -r thu-nghiem`.

## 1.7 Ký tự đại diện

Ký tự `*` thay cho "bất kỳ chuỗi nào". `ls *.ts` liệt kê mọi file có đuôi `.ts`. `rm test-*.txt` xoá mọi file có tên bắt đầu bằng `test-` và kết thúc bằng `.txt`. Ký tự `?` thay cho đúng một ký tự bất kỳ.

Chúng tiết kiệm rất nhiều gõ, và chúng cũng là cách xoá nhầm hàng loạt nhanh nhất từng được phát minh. Quy tắc an toàn: **chạy `ls` với cùng mẫu đó trước khi chạy `rm`.** Nếu `ls test-*.txt` in ra đúng những file bạn định xoá, thì `rm test-*.txt` an toàn. Nếu nó in ra thêm thứ gì lạ, bạn vừa tránh được một tai nạn.

## 1.8 Đọc một thông báo lỗi

Người mới học có một phản xạ chung khi thấy chữ đỏ trên terminal: nhìn lướt, thấy dài và khó, rồi đi copy nguyên khối vào Google. Cách đó đôi khi có tác dụng, nhưng nó bỏ qua thứ đáng giá nhất — thông báo lỗi thường đã nói thẳng ra vấn đề, chỉ là nói bằng một giọng lạ.

Gần như mọi thông báo lỗi có ba phần, và tách được ba phần này thì một khối chữ đáng sợ trở thành ba mẩu thông tin.

**Phần một — chuyện gì hỏng.** Thường ở dòng đầu, và thường có một từ khoá: `not found`, `cannot be loaded`, `is not recognized`, `permission denied`, `already in use`, `unexpected token`.

**Phần hai — ở đâu.** Tên file và số dòng, dạng `src/lib/text-vi.ts:14:22` nghĩa là file đó, dòng 14, ký tự thứ 22. Với lỗi từ terminal, "ở đâu" có thể là tên chương trình hoặc đường dẫn.

**Phần ba — gợi ý.** Nhiều công cụ hiện đại in thêm một câu bắt đầu bằng `Did you mean`, `Try running`, hoặc `For more information`. Phần này bị bỏ qua nhiều nhất và lại đúng nhiều nhất.

Đây là một lỗi thật, mổ xẻ ra:

```text
PS C:\Users\Duc> nod -v
nod : The term 'nod' is not recognized as the name of a cmdlet, function,
script file, or operable program. Check the spelling of the name, or if a
path was included, verify that the path is correct and try again.
At line:1 char:1
+ nod -v
+ ~~~
    + CategoryInfo          : ObjectNotFound: (nod:String) [], CommandNotFoundException
    + FullyQualifiedErrorId : CommandNotFoundException
```

Phần một là `is not recognized as the name of a cmdlet` — Windows không tìm thấy chương trình. Phần hai là `nod`, chính cái tên bạn gõ, và dấu ngã `~~~` ở dưới chỉ đúng ba ký tự có vấn đề. Phần ba là `Check the spelling of the name` — kiểm tra chính tả. Ở đây gợi ý đúng: `nod` thiếu chữ `e`.

Sáu dòng cuối cùng — `CategoryInfo`, `FullyQualifiedErrorId` — là thông tin dành cho công cụ khác đọc, không dành cho bạn. Bỏ qua chúng.

Một lỗi khác, kiểu khác hẳn:

```text
PS C:\Users\Duc\lostlink-school\app> npm run dev
Error: listen EADDRINUSE: address already in use :::3000
    at Server.setupListenHandle [as _listen2] (node:net:1897:16)
```

Phần một là `address already in use` — một chương trình khác đang chiếm chỗ. Phần hai là `:::3000`, tức cổng 3000. Không có phần ba, và ở đây bạn phải tự suy: chương trình đang chiếm cổng 3000 gần như chắc chắn là một lần chạy `npm run dev` trước đó mà bạn quên tắt. Tìm cửa sổ terminal cũ và bấm `Ctrl + C` trong đó.

Khi mà cả ba phần đều không giúp, hãy dán vào ô tìm kiếm **chỉ phần một**, bỏ đi mọi thứ riêng của máy bạn — tên người dùng, đường dẫn tuyệt đối, số dòng. Tìm `EADDRINUSE address already in use` cho kết quả tốt; tìm cả khối bao gồm `C:\Users\Duc\lostlink-school` thì gần như không ra gì, vì không ai khác trên đời có đường dẫn đó.

## 1.9 Biến môi trường

> **NÓI CHO NGƯỜI NGOÀI NGÀNH.** Hình dung một văn phòng có một tấm bảng treo ở lối vào, ghi vài dòng: "Kho ở tầng 3", "Thủ quỹ tên Lan", "Mã cửa sau là 4821". Ai vào làm cũng đọc tấm bảng đó thay vì phải hỏi từng người. Khi thủ quỹ đổi, người ta sửa một dòng trên bảng chứ không sửa tất cả tài liệu trong văn phòng. Máy tính có một tấm bảng như thế cho mọi chương trình đang chạy.

**Biến môi trường** — *environment variable* — là một cặp tên và giá trị mà hệ điều hành giữ sẵn, và mọi chương trình đọc được. Chúng tồn tại để tách **cấu hình** ra khỏi **code**.

Vì sao cần tách? Một ví dụ rất thật từ dự án này. Địa chỉ database khi bạn chạy trên máy mình là `postgresql://postgres:matkhau@localhost:5432/lostlink`, còn khi chạy trên Vercel là một địa chỉ Neon hoàn toàn khác, kèm một mật khẩu thật. Nếu địa chỉ đó nằm trong code, bạn phải sửa code mỗi lần deploy, và mật khẩu thật sẽ nằm trong lịch sử Git nơi ai xem repository cũng đọc được. Đặt nó vào biến môi trường thì code chỉ viết "đọc biến `DATABASE_URL`", còn giá trị cụ thể do môi trường cung cấp.

Xem toàn bộ biến môi trường hiện có:

```powershell
# chạy ở bất kỳ thư mục nào
Get-ChildItem Env:
```

Màn hình in ra hai cột, tên và giá trị, khoảng năm mươi dòng. Bạn sẽ thấy `USERNAME`, `USERPROFILE`, `TEMP`, và một biến rất dài tên `Path`.

Xem một biến cụ thể:

```powershell
# chạy ở bất kỳ thư mục nào
$env:USERNAME
$env:USERPROFILE
```

Cú pháp `$env:TÊN` là của PowerShell. Trên Git Bash và Linux, cùng biến đó viết là `$TÊN` — `$USERNAME`. Khác biệt nhỏ này gây ra một lớp lỗi im lặng: chép một lệnh từ hướng dẫn viết cho Linux vào PowerShell, biến không được thay giá trị, và lệnh chạy với một chuỗi rỗng thay vì báo lỗi.

Đặt một biến cho phiên làm việc hiện tại:

```powershell
# chạy ở bất kỳ thư mục nào
$env:MY_TEST = "xin chao"
$env:MY_TEST
```

Biến này chỉ sống trong đúng cửa sổ terminal đó. Đóng cửa sổ là mất. Đó là hành vi đúng và mong muốn — bạn không muốn mọi thử nghiệm đều ghi vĩnh viễn vào máy.

Trong dự án thật, bạn hiếm khi đặt biến bằng tay như vậy. Thay vào đó, Next.js đọc một file tên `.env` nằm ở gốc thư mục dự án, mỗi dòng một cặp:

```bash
# app/.env — file này KHÔNG được đưa lên GitHub
DATABASE_URL="postgresql://postgres:matkhau@localhost:5432/lostlink"
AUTH_SECRET="mot-chuoi-ngau-nhien-rat-dai"
```

Chương 17 tạo file này, và Chương 3 giải thích `.gitignore` — cơ chế giữ cho nó không bao giờ bị đẩy lên GitHub.

> **CHẾ ĐỘ HỎNG.** Nếu ứng dụng báo `Environment variable not found: DATABASE_URL`, nghĩa là chương trình đọc biến đó và nhận về rỗng. Sửa theo thứ tự: (1) kiểm tra file `.env` có tồn tại đúng ở gốc thư mục `app/` không, bằng `ls -Force` để thấy cả file ẩn; (2) kiểm tra tên biến viết đúng từng ký tự, kể cả chữ hoa; (3) kiểm tra không có khoảng trắng quanh dấu bằng — `DATABASE_URL = "..."` với khoảng trắng là sai ở một số công cụ; (4) tắt hẳn `npm run dev` bằng `Ctrl + C` và chạy lại, vì file `.env` chỉ được đọc lúc khởi động.

## 1.10 PATH: vì sao gõ `node` là chạy được Node

Trong danh sách biến môi trường có một biến đặc biệt tên `Path`, và nó trả lời một câu hỏi mà có thể bạn chưa từng đặt ra: khi bạn gõ `node`, làm sao máy biết phải chạy file nào?

Máy không tìm khắp ổ đĩa — làm vậy sẽ mất vài giây cho mỗi lệnh. Thay vào đó nó có một danh sách thư mục để tìm, theo thứ tự, và dừng lại ở kết quả đầu tiên. Danh sách đó chính là `PATH`.

```powershell
# chạy ở bất kỳ thư mục nào
$env:PATH -split ';'
```

Lệnh này in danh sách ra mỗi thư mục một dòng, dễ đọc hơn nhiều so với một chuỗi dài nối bằng dấu chấm phẩy. Bạn sẽ thấy trong đó có `C:\Program Files\nodejs\` — đó là lý do gõ `node` thì chạy được.

Ba hệ quả đáng nhớ.

**Hệ quả thứ nhất: trình cài đặt phải thêm thư mục của nó vào `PATH`, và nếu nó quên thì lệnh "không tìm thấy".** Đây là nguyên nhân gốc của hàng loạt lỗi ở Chương 0D.

**Hệ quả thứ hai: mỗi cửa sổ terminal chụp lại `PATH` vào lúc nó được mở.** Trình cài đặt sửa bản gốc nằm trong Windows, nhưng cửa sổ đang mở vẫn giữ bản chụp cũ. Đây, cuối cùng, là lời giải thích cho câu "đóng terminal và mở cửa sổ mới" đã lặp lại nhiều lần ở chương trước. Nó không phải mê tín; nó là cách buộc cửa sổ chụp lại danh sách.

**Hệ quả thứ ba: thứ tự trong `PATH` quyết định version nào được chạy.** Nếu máy bạn có hai bản Node ở hai thư mục khác nhau và cả hai đều nằm trong `PATH`, bản nào đứng trước sẽ thắng. `Get-Command node` cho bạn biết bản nào đang thắng.

> **DỪNG LẠI VÀ THỬ.** Gõ `Get-Command node` và đọc cột `Source` — đó là file thật sẽ chạy. Bây giờ gõ `$env:PATH -split ';' | Select-String "node"` và xem thư mục chứa file đó có trong danh sách không. Hai lệnh này là bộ công cụ chẩn đoán đầy đủ cho mọi lỗi kiểu "không tìm thấy lệnh", và biết chúng thì bạn tự gỡ được một nhóm lỗi mà nhiều người phải đi hỏi.

## 1.11 Bài tập: dựng cây thư mục của dự án

Bài tập này dựng bằng lệnh một phần cấu trúc thật của LostLink School. Bạn sẽ không dùng thư mục này về sau — Chương 17 tạo dự án thật bằng một công cụ tự động — nhưng làm bằng tay một lần cho bạn thấy rõ hình dạng thứ mình sắp xây.

> **GÕ GÌ, GÕ Ở ĐÂU.** Mở PowerShell. Gõ `cd ~` để chắc chắn bạn đang ở home directory. Kiểm tra bằng `pwd`, dòng trả về phải có dạng `C:\Users\<tên bạn>`. Mọi lệnh dưới đây chạy tiếp từ đó.

Bước một, tạo thư mục gốc và đi vào:

```powershell
# chạy ở C:\Users\<tên bạn>
mkdir tap-cay-thu-muc
cd tap-cay-thu-muc
```

Bước hai, tạo bốn thư mục con cùng lúc. PowerShell nhận nhiều tên cách nhau bằng dấu phẩy:

```powershell
# chạy trong tap-cay-thu-muc
mkdir prisma, public, src, tests
```

Bước ba, tạo các tầng sâu bên trong `src`. Lệnh `mkdir` tự tạo cả những thư mục cha còn thiếu:

```powershell
# chạy trong tap-cay-thu-muc
mkdir src/app, src/components, src/server, src/lib
mkdir src/components/ui, src/components/item
mkdir src/server/actions, src/server/services, src/server/matching
mkdir src/app/(app), src/app/(auth)
```

Dòng cuối có dấu ngoặc tròn trong tên thư mục, và đó không phải lỗi đánh máy — Next.js dùng quy ước đặt tên đó cho *route group*, một cách nhóm các trang lại mà không làm địa chỉ dài thêm. Chương 9 giải thích. Nếu PowerShell báo lỗi ở dòng này, hãy bọc từng tên trong dấu ngoặc kép: `mkdir "src/app/(app)", "src/app/(auth)"`.

Bước bốn, tạo vài file rỗng ở đúng chỗ:

```powershell
# chạy trong tap-cay-thu-muc
New-Item prisma/schema.prisma -ItemType File
New-Item src/lib/text-vi.ts -ItemType File
New-Item src/server/db.ts -ItemType File
New-Item README.md -ItemType File
```

Bước năm, ghi một dòng vào `README.md` rồi đọc lại:

```powershell
# chạy trong tap-cay-thu-muc
echo "# LostLink School" > README.md
echo "He thong bao mat do va nhat duoc do cho truong hoc." >> README.md
cat README.md
```

Bước sáu, nhìn thành quả:

```powershell
# chạy trong tap-cay-thu-muc
tree /F
```

Kết quả trên màn hình phải có hình dạng như sau, với ký tự vẽ khung có thể khác đôi chút tuỳ cấu hình máy:

```text
C:\USERS\DUC\TAP-CAY-THU-MUC
│   README.md
│
├───prisma
│       schema.prisma
│
├───public
├───src
│   ├───app
│   │   ├───(app)
│   │   └───(auth)
│   ├───components
│   │   ├───item
│   │   └───ui
│   ├───lib
│   │       text-vi.ts
│   │
│   └───server
│       │   db.ts
│       │
│       ├───actions
│       ├───matching
│       └───services
└───tests
```

So sánh cây này với mục 3 của `_meta/PROJECT_BRIEF.md`: bạn vừa dựng lại đúng bộ xương của dự án mình sắp xây trong mười một tuần tới.

Bước bảy, ba bài tập nhỏ để tự làm, không có lời giải sẵn.

Bài một: đứng ở `tap-cay-thu-muc/src/server/matching`, hãy dùng **một lệnh `cat` duy nhất với đường dẫn tương đối** để in nội dung `README.md` ở gốc. Gợi ý: bạn cần lùi ra mấy tầng?

Bài hai: sao chép `src/lib/text-vi.ts` thành `src/lib/format.ts` bằng một lệnh, rồi kiểm tra bằng `ls src/lib`.

Bài ba: tìm mọi file có đuôi `.ts` trong toàn bộ cây, kể cả trong thư mục con, bằng một lệnh. Gợi ý: xem lệnh số 19 trong bảng ở mục 1.6.

Dọn dẹp khi xong:

```powershell
# chạy ở C:\Users\<tên bạn>
cd ~
rm -r tap-cay-thu-muc
```

Trước khi gõ dòng cuối, hãy chạy `pwd` một lần. Bạn đang xoá cả một cây thư mục, và lệnh đó không hỏi lại.

## 1.12 Tự kiểm tra

1. Khác biệt giữa đường dẫn tuyệt đối và đường dẫn tương đối là gì? Cho một ví dụ mỗi loại trên máy bạn.
2. `.` và `..` nghĩa là gì? Nếu đang ở `C:\Users\Duc\app\src`, thì `..\..\README.md` trỏ tới file nào?
3. Đuôi file có quyết định nội dung file không? Giải thích bằng một ví dụ.
4. Ba quy tắc đặt tên file mà chương này khuyên là gì, và mỗi quy tắc tránh được lỗi nào?
5. Kể bốn lý do đáng học terminal dù mọi việc đều làm được bằng chuột.
6. Trong dòng `Get-ChildItem -Path .\app -Recurse`, đâu là tên lệnh, đâu là tham số, đâu là cờ?
7. Ba lệnh bạn dùng nhiều nhất là gì? Nêu lệnh PowerShell đầy đủ tương đương của cả ba.
8. Khác biệt giữa `>` và `>>` là gì? Nhầm lẫn giữa chúng gây hậu quả gì?
9. PowerShell không có lệnh nào tương ứng với `touch` của Linux. Bạn tạo file rỗng bằng lệnh gì?
10. Ba phần của một thông báo lỗi là gì? Khi tìm kiếm trên mạng, bạn nên dán phần nào và bỏ phần nào?
11. Biến môi trường tồn tại để giải quyết vấn đề gì? Cho một ví dụ cụ thể trong dự án LostLink School.
12. Biến môi trường viết thế nào trên PowerShell, và thế nào trên Git Bash?
13. `PATH` là gì, và nó liên quan thế nào tới lỗi `'node' is not recognized`?
14. Vì sao đóng terminal rồi mở cửa sổ mới lại sửa được nhiều lỗi sau khi cài phần mềm?
15. Trước khi chạy một lệnh `rm` có ký tự `*`, bạn nên chạy lệnh gì trước, và vì sao?

## 1.13 Prompt cho chương này

```text
# ROLE
Bạn là người ra bài tập dòng lệnh. Bạn ra đề và chấm, bạn không làm hộ.

# CONTEXT
Tôi mới học dùng terminal, chạy Windows 11 và dùng PowerShell.
Tôi đã học 25 lệnh: pwd, ls, cd, cd .., cd ~, mkdir, New-Item, rm, rm -r, cp, mv, cat,
Get-Content -TotalCount, Get-Content -Tail, echo, >, >>, Select-String,
Get-ChildItem -Recurse -Filter, tree, clear, Get-Command, Get-History, Get-Help, exit.
Tôi cũng đã học đường dẫn tuyệt đối và tương đối, ký hiệu . và .., ký tự đại diện *,
biến môi trường $env:TEN, và biến PATH.
Tôi chưa học lập trình, chưa học Git.

# GOAL
Ra cho tôi 8 bài tập dòng lệnh tăng dần độ khó, làm được hết trong 45 phút. Kết quả cuối
cùng là tôi tự tin di chuyển và thao tác file bằng terminal mà không cần chuột.

# CONSTRAINTS
- Chỉ dùng những lệnh có trong danh sách ở CONTEXT. Không giới thiệu lệnh mới.
- Mọi bài tập phải làm trong một thư mục nháp và xoá được sạch sau khi xong.
- Không bài nào được đụng tới thư mục hệ thống, ổ C ngoài home directory, hay Program Files.
- Không đưa lời giải. Chỉ đưa đề và cách tôi tự kiểm tra kết quả đúng.
- Tiếng Việt.

# RULES
1. Bài 1 đến 3 chỉ dùng pwd, ls, cd, mkdir.
2. Bài 4 đến 6 thêm cp, mv, rm, echo, cat.
3. Bài 7 và 8 dùng đường dẫn tương đối nhiều tầng, ký tự đại diện, và tìm kiếm.
4. Mỗi bài gồm đúng ba phần: đề bài, kết quả mong đợi mô tả bằng chữ, cách tự kiểm tra.
5. Không bài nào cần quá 6 lệnh để giải.

# OUTPUT
8 bài, đánh số. Mỗi bài đúng 3 phần như RULES quy định. Không kèm lời dẫn, không kèm lời
giải, không kèm gợi ý trừ khi tôi hỏi.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Không lệnh nào nằm ngoài danh sách trong CONTEXT
- [ ] Không bài nào đụng ra ngoài thư mục nháp
- [ ] Mỗi bài đều có cách tự kiểm tra cụ thể, không phải "kiểm tra xem có đúng không"
- [ ] Đủ 8 bài, độ khó tăng dần
```

**Vì sao prompt này viết như vậy.** Việc liệt kê đủ 25 lệnh trong `CONTEXT` thay vì viết "các lệnh cơ bản" là chỗ quyết định. Không có danh sách đó, mô hình sẽ ra bài dùng `awk`, `xargs` hay `sed` — những lệnh có thật, phổ biến trong tài liệu Linux, và hoàn toàn vô dụng với bạn lúc này. Ràng buộc "không đụng thư mục hệ thống" nghe thừa nhưng không thừa: một bài tập dòng lệnh do mô hình sinh ra hoàn toàn có thể bảo bạn chạy lệnh xoá trong `C:\Windows`, và bạn chưa đủ kinh nghiệm để nhận ra trước khi gõ. Quy tắc số 4 buộc mỗi bài phải có cách tự kiểm tra, biến bài tập thành thứ bạn tự chấm được khi không có ai ngồi cạnh — đúng tình huống của Đức. Và câu "không đưa lời giải" trong `OUTPUT` là phần dễ bị quên nhất; mô hình có thói quen kèm đáp án ngay dưới đề, và một bài tập có sẵn đáp án thì không còn là bài tập.

```text
# ROLE
Bạn là người dịch thông báo lỗi. Bạn chia một thông báo lỗi thành các phần và giải thích
từng phần cho người mới học, không đưa cách sửa cho tới khi được hỏi.

# CONTEXT
Tôi đang học dùng terminal trên Windows 11, PowerShell. Tôi chưa biết lập trình.
Tôi đã biết rằng một thông báo lỗi thường có ba phần: (1) chuyện gì hỏng, (2) hỏng ở đâu,
(3) gợi ý sửa. Tôi muốn tập tự đọc lỗi thay vì dán ngay vào Google.
Thông báo lỗi tôi vừa nhận được:
<chép nguyên văn toàn bộ, không cắt, không dịch>
Lệnh tôi vừa gõ: <chép nguyên lệnh>
Thư mục hiện tại: <chép nguyên dòng nhắc lệnh>

# GOAL
Giúp tôi đọc hiểu thông báo lỗi này. Kết quả cuối cùng là tôi tự nói lại được bằng lời của
mình rằng máy đang phàn nàn chuyện gì.

# CONSTRAINTS
- Không đưa cách sửa ở lượt trả lời đầu tiên.
- Không dịch nguyên văn thông báo lỗi sang tiếng Việt. Giải thích ý, giữ nguyên từ khoá
  tiếng Anh, vì tôi cần nhận ra chúng ở lần sau.
- Nếu trong thông báo có phần dành cho công cụ đọc chứ không dành cho người, hãy chỉ ra và
  nói rõ tôi được phép bỏ qua phần đó.
- Tiếng Việt.

# RULES
1. Chia thông báo thành 3 phần theo khung ở CONTEXT. Nếu thiếu phần nào, nói rõ là thiếu.
2. Với mỗi phần, trích đúng đoạn chữ tương ứng rồi giải thích trong tối đa 2 câu.
3. Sau đó, đặt cho tôi một câu hỏi để kiểm tra tôi đã hiểu, và dừng lại chờ tôi trả lời.
4. Nếu tôi trả lời đúng, khi đó mới đưa cách sửa.

# OUTPUT
Lượt đầu: 3 phần đã tách kèm giải thích, rồi 1 câu hỏi. Không có cách sửa. Không lời dẫn.

# EVALUATION
Tự kiểm trước khi trả lời:
- [ ] Tôi chưa đưa cách sửa nào
- [ ] Mỗi phần đều có trích dẫn đúng chữ từ thông báo gốc, không diễn giải lại
- [ ] Tôi đã chỉ ra phần nào không dành cho người đọc
- [ ] Tôi kết thúc bằng đúng một câu hỏi
```

**Vì sao prompt này viết như vậy.** Ràng buộc "không đưa cách sửa ở lượt đầu" đảo ngược hẳn hành vi mặc định, và đó chính là chỗ học nằm. Hỏi AI về một lỗi thì bạn nhận về ngay một lệnh để dán, lỗi biến mất, và bạn không giỏi hơn chút nào — lần sau gặp lỗi tương tự bạn vẫn phải hỏi. Bắt nó tách và giải thích trước biến mỗi lỗi thành một bài học ngắn. Câu "không dịch nguyên văn sang tiếng Việt, giữ nguyên từ khoá tiếng Anh" phục vụ một mục đích rất cụ thể: `EADDRINUSE`, `is not recognized`, `permission denied` là những chuỗi bạn cần nhận mặt, vì lần sau bạn sẽ tra chúng bằng tiếng Anh. Quy tắc số 3 chèn một điểm dừng bắt buộc, chống lại thói quen đọc lướt tới đoạn code rồi dán. Và yêu cầu "trích đúng đoạn chữ, không diễn giải lại" chặn một kiểu sai khó phát hiện: mô hình đôi khi giải thích một thông báo lỗi mà nó tưởng tượng ra chứ không phải cái bạn dán vào.

### Prompt 3 — Dịch một hướng dẫn viết cho macOS sang PowerShell

```text
# ROLE
Bạn là người phiên dịch giữa hai hệ điều hành. Bạn dịch lệnh, không dịch ý định
thành lệnh khác.

# CONTEXT
Tôi chạy Windows 11 và dùng PowerShell trong terminal của VS Code. Tôi có cài
Git Bash nhưng chưa quen.
Tôi đã học 25 lệnh cơ bản: pwd, ls, cd, mkdir, rm, cp, mv, cat, echo, và các
lệnh liên quan tới biến môi trường.
Tôi tìm được một hướng dẫn trên mạng nhưng nó viết cho macOS. Đoạn hướng dẫn đó
là:

<<<
[dán nguyên văn đoạn hướng dẫn vào đây, giữ cả phần chữ giải thích>>>
>>>

# GOAL
Cho tôi phiên bản chạy được trên PowerShell của máy tôi, kèm đủ thông tin để tôi
hiểu chỗ nào đã đổi và vì sao.

# CONSTRAINTS
- Không đổi mục đích của bất kỳ bước nào. Nếu một bước không có lệnh tương đương
  trên Windows, nói thẳng là không có thay vì thay bằng thứ gần giống.
- Không dùng `sudo`, `chmod`, `chown`, `brew`, `apt` — chúng không tồn tại ở đây.
- Không đề nghị tôi cài WSL hay Docker để chạy lệnh Linux. Nếu bước đó chỉ chạy
  được trên Linux, hãy nói vậy và dừng.
- Nếu một lệnh có thể xoá hoặc ghi đè file, đánh dấu nó rõ ràng.

# RULES
1. Giữ nguyên thứ tự các bước của hướng dẫn gốc, đánh số như bản gốc.
2. Với mỗi bước, viết ba dòng: lệnh gốc, lệnh PowerShell tương đương, và một câu
   nói rõ chỗ khác nhau.
3. Nếu lệnh giống hệt nhau ở cả hai hệ, ghi "giống nhau" thay vì lặp lại.
4. Đường dẫn phải viết theo kiểu Windows và bọc trong dấu ngoặc kép nếu có
   khoảng trắng.
5. Cuối cùng, liệt kê riêng những bước bạn không dịch được và lý do.

# OUTPUT
Một danh sách đánh số theo đúng số bước của bản gốc. Sau đó một mục ngắn tên
"Không dịch được". Không kèm lời mở đầu, không kèm lời chúc.

# EVALUATION
- [ ] Số bước trong bản dịch bằng số bước trong bản gốc
- [ ] Mọi lệnh đều chạy được trong PowerShell, không lệnh nào cần cài thêm gì
- [ ] Các lệnh xoá hoặc ghi đè đã được đánh dấu
- [ ] Mục "Không dịch được" có mặt, kể cả khi nó rỗng
```

**Vì sao prompt này viết như vậy.** Đây là tình huống bạn sẽ gặp gần như hằng tuần: phần lớn hướng dẫn lập trình trên mạng viết cho macOS hoặc Linux, còn máy bạn chạy Windows. Ràng buộc quan trọng nhất là câu "nếu một bước không có lệnh tương đương, nói thẳng là không có". Không có nó, mô hình sẽ luôn tìm ra *một cái gì đó* để đưa cho bạn, vì đưa ra câu trả lời là hành vi mặc định của nó — và cái gì đó ấy có thể làm việc hơi khác, theo cách bạn không nhận ra cho tới lúc mọi thứ hỏng. Câu chặn "không đề nghị cài WSL" chặn một lối thoát rất hay được dùng: thay vì dịch, mô hình bảo bạn dựng cả một máy Linux ảo — đúng về kỹ thuật, nhưng biến một việc năm phút thành một buổi chiều. Quy tắc số 2 bắt in cả lệnh gốc bên cạnh lệnh dịch, để lần sau gặp `chmod +x` bạn tự nhận ra nó là gì mà không cần hỏi lại. Và yêu cầu đánh dấu lệnh xoá tồn tại vì mục 1.7 đã nói: `rm` trên PowerShell không đưa file vào Recycle Bin.

## 1.14 Nếu bị kẹt

**"Tôi gõ `cd` một thư mục có thật mà nó báo không tìm thấy."** Ba nguyên nhân, theo thứ tự khả năng. Một, bạn đang đứng ở thư mục khác chỗ bạn tưởng — chạy `pwd` để xác nhận, rồi `ls` để xem thư mục đó có thật sự nằm ở đây không. Hai, tên có khoảng trắng — bọc trong dấu ngoặc kép. Ba, gõ sai một ký tự — dùng phím `Tab` để máy tự điền thay vì gõ tay, và lỗi này biến mất vĩnh viễn.

**"Terminal của tôi bị treo, gõ gì cũng không hiện."** Thử theo thứ tự: bấm `Ctrl + C` để dừng chương trình đang chạy; nếu không được, bấm `Enter` vài lần phòng khi terminal đang chờ bạn gõ nốt một chuỗi chưa đóng ngoặc; nếu vẫn không được, bấm `Ctrl + C` hai lần liên tiếp; cuối cùng, đóng cửa sổ và mở cái mới. Đóng cửa sổ terminal không làm hỏng gì cả, trừ khi bạn đang chạy một lệnh sửa file dở dang.

**"Tôi lỡ xoá nhầm một thư mục bằng `rm -r`."** Nói thật: thường là không lấy lại được. `rm` trên PowerShell không đưa vào Recycle Bin. Nếu thư mục đó nằm trong một dự án đã dùng Git và bạn đã commit gần đây, Chương 3 dạy cách khôi phục — đó là một trong những lý do lớn nhất để dùng Git. Nếu chưa có Git, bài học rút ra là quy tắc ở mục 1.7: chạy `ls` trước, và đọc lại đường dẫn trước khi bấm `Enter`.

**"Tôi làm theo hướng dẫn trên mạng nhưng lệnh không chạy trên máy tôi."** Khả năng cao là hướng dẫn viết cho Linux hoặc macOS. Ba dấu hiệu nhận ra: lệnh có `sudo` ở đầu, đường dẫn bắt đầu bằng `/` thay vì `C:\`, hoặc dùng những lệnh như `touch`, `grep`, `chmod`. Có hai cách xử lý — mở Git Bash và chạy ở đó, hoặc tìm lệnh PowerShell tương đương trong bảng ở mục 1.6.

**"Bảng 25 lệnh nhiều quá, tôi không nhớ nổi."** Đừng nhớ. Học thuộc bảng này không phải mục tiêu, và không ai trong nghề thuộc hết. Thứ cần nhớ là ba lệnh `pwd`, `ls`, `cd`, cộng với ba phím `Tab`, `mũi tên lên`, `Ctrl + C`. Sáu thứ đó chiếm phần lớn số lần bạn gõ. Những cái còn lại thì tra bảng, và sau khoảng hai tuần dùng thật, chúng sẽ tự vào đầu mà bạn không cố.

**"Tôi làm xong bài tập ở mục 1.11 nhưng `tree /F` không ra giống trong sách."** So sánh từng dòng và tìm chỗ lệch. Thiếu một thư mục nghĩa là một lệnh `mkdir` chưa chạy hoặc chạy khi bạn đang đứng ở chỗ khác. Thừa một thư mục lồng sai chỗ thường do bạn gõ `mkdir` khi đang ở bên trong `src` thay vì ở gốc — kiểm tra bằng `pwd` trước mỗi bước. Cách chữa nhanh nhất là xoá cả cây bằng `rm -r` rồi làm lại từ bước một, lần này chạy `pwd` trước mỗi lệnh `mkdir`.

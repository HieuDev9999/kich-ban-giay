# Kịch Bản Giây

Công cụ bấm giờ kịch bản cho người làm TikTok, Reels, YouTube và thu lời thuyết minh: dán kịch bản tiếng Việt vào, biết đọc hết mấy giây trước khi quay. Chạy ngay trong trình duyệt, không cần cài đặt, không cần tài khoản.

![Kịch bản mẫu 33 giây](docs/man-hinh.jpg)

## Làm được gì

- Tính giờ theo giọng của bạn. Bạn đọc một đoạn ngắn có sẵn, bấm bắt đầu và bấm dừng một lần. Công cụ lưu số tiếng bạn đọc mỗi giây. Lưu được nhiều giọng.
- Đếm theo tiếng đọc lên, không theo ký tự. Tự đọc số, tiền, phần trăm, ngày, giờ, số điện thoại, đơn vị, chữ tắt. Từ mượn như "livestream" được ước lượng số tiếng. Chỗ nào bạn đọc khác thì bấm "Sửa".
- Cộng nhịp nghỉ ở dấu câu và chỗ xuống dòng. Muốn nghỉ lâu hơn thì ghi `[nghỉ 2s]`.
- Chia cảnh theo dòng trống, "Cảnh 1:" hoặc "#". Mỗi cảnh có lời đọc, chữ trên màn hình, ghi chú hình và thời lượng tối thiểu nếu cần.
- So với mốc 15, 30, 60, 90 giây, 3 phút hoặc số bạn tự đặt. Báo quá hay thiếu mấy giây.
- Khi quá mốc, gạch chân những câu dài mà nhiều từ đệm để bạn xem lại trước. Công cụ không tự sửa lời của bạn.
- Tô đúng những tiếng bạn kịp nói trong 3 giây đầu.
- "Đọc thử" cho chữ chạy theo đúng nhịp đọc.
- Máy nhắc chữ toàn màn hình: tô từng chữ theo nhịp, chỉnh tốc độ, cỡ chữ, lật gương, chạy bằng phím hoặc chạm. Giữ sáng màn hình nếu máy cho phép.
- Xuất bảng cảnh quay ra Excel, CSV hoặc bản in. Xuất phụ đề nháp .srt không ngắt dòng giữa số và chữ đi sau nó.
- Có bốn mẫu: bán hàng, giới thiệu bất động sản, đánh giá sản phẩm, kể chuyện. Nội dung mẫu là tự nghĩ ra.

## Dùng ngay

1. Tải tệp `dist/kich-ban-giay.html`.
2. Mở bằng Chrome, Edge, Firefox hoặc Safari bản mới.
3. Bấm "Dán kịch bản". Bấm vào tên giọng ở góc trên để đo giọng của bạn.

Phím dùng trong máy nhắc chữ: phím cách để chạy và dừng, mũi tên lên xuống để đổi tốc độ, mũi tên trái phải để sang cảnh, `+` và `-` để đổi cỡ chữ, `M` để lật gương, `Esc` để đóng.

## Ví dụ

Đưa vào một cảnh:

```
Bạn có biết không? Căn hộ 68m² ở TP.HCM này giá 2,85 tỷ, trả trước 30%.
Nhắn tin trước 25/12/2026 để giữ chỗ nhé.
```

Công cụ đọc là:

| Trong kịch bản | Đọc lên | Số tiếng |
| --- | --- | --- |
| 68m² | sáu mươi tám mét vuông | 5 |
| TP.HCM | thành phố Hồ Chí Minh | 5 |
| 2,85 | hai phẩy tám mươi lăm | 5 |
| 30% | ba mươi phần trăm | 4 |
| 25/12/2026 | hai mươi lăm tháng mười hai năm hai nghìn không trăm hai mươi sáu | 14 |

Kết quả: 52 tiếng, 13,2 giây với mức "Đọc vừa" (4,4 tiếng mỗi giây). Ba giây đầu nói được 11 tiếng, tới hết "68m²". Nếu bạn đọc xong đoạn đo giọng trong 11,8 giây thì giọng của bạn là 5,08 tiếng mỗi giây, và cảnh này còn 11,5 giây.

Phụ đề nháp khổ dọc, câu thứ hai:

```
2
00:00:01,477 --> 00:00:06,523
Căn hộ 68m² ở TP.HCM
này giá 2,85 tỷ,
```

Ví dụ này nằm trong bộ kiểm thử.

## Đi cùng Phụ Đề Việt

Tệp .srt ở đây là bản nháp, giờ tính từ chữ chứ không nghe âm thanh. Thu xong, bạn mở tệp đó trong dự án riêng tên là phu-de-viet để dời giờ theo video và chia lại dòng theo từ ghép.

## Giới hạn

- Thời gian là ước lượng. Bạn diễn chậm lại, cười hay ngừng lấy hơi thì sẽ lệch. Nên đo lại giọng khi đổi kiểu đọc.
- Ba mức "Đọc chậm", "Đọc vừa", "Đọc nhanh" là số chọn sẵn để thử, không phải số đo từ người thật.
- Mỗi tiếng được tính dài bằng nhau. Nhịp nghỉ theo tỷ lệ cố định với tốc độ đọc: dấu phẩy bằng 1,2 tiếng, dấu chấm 2,5 tiếng, chuyển cảnh 3 tiếng.
- Chữ mơ hồ có thể đọc sai ý bạn. "3/4" được hiểu là ba phần tư, "ngày 3/4" mới là ngày ba tháng tư. Bảng bên phải cho thấy cách công cụ đang đọc.
- Từ nước ngoài và tên riêng chỉ đếm gần đúng.
- Gợi ý cắt chỉ dựa vào độ dài và số từ đệm, không hiểu nội dung. Câu bị gạch vẫn có thể là câu hay nhất.
- Một kịch bản tối đa 60.000 ký tự và 300 cảnh.
- Trong tệp Excel, cột giây là chữ (ví dụ "7,9") nên không cộng bằng công thức được.
- iPhone không cho trang web bật toàn màn hình, máy nhắc chữ sẽ chiếm cả cửa sổ trình duyệt.

## Dữ liệu và riêng tư

Kịch bản và giọng chỉ lưu trong trình duyệt của bạn. Trang không gửi gì đi, không có mã theo dõi. Đo giọng chỉ bấm giờ, không dùng micro. Vạch âm lượng là tùy chọn: chỉ khi bạn bật thì trang mới xin micro, dùng để vẽ mức to nhỏ, không thu và không lưu âm thanh, và tắt khi bạn đóng hộp đo giọng.

Xóa dữ liệu duyệt web có thể làm mất kịch bản. Vào "Kịch bản khác" rồi bấm "Sao lưu ra tệp" để giữ một bản, "Khôi phục từ tệp" để mở lại.

## Cho người viết code

```
index.html, style.css   giao diện
app.js                  nối giao diện với phần xử lý
core.js                 đọc số, đếm tiếng, tính giờ, chia cảnh, gợi ý cắt, xuất (không đụng DOM, chạy được trong Node)
lib/                    motion.js, xlsx-lite.js
fonts/                  phông chữ
test/                   kiểm thử phần xử lý và giao diện
dist/                   bản một tệp
```

```
npm install
npm test
npm run build
```

Dùng lại phần xử lý trong Node:

```js
const C = require('./core.js');
C.readInt(1205);                                   // "một nghìn hai trăm linh năm"
C.analyze('Giá 1.500.000đ').syl;                   // 7
C.timeline([{ voice: 'Xin chào các bạn' }], 4.4);  // giờ của từng tiếng
```

## Cách dự án này có thể kiếm tiền

Không có gì bảo đảm là sẽ có thu nhập. Giấy phép MIT cho phép người khác chép và bán lại.

- Bán bộ kịch bản mẫu theo ngành (mỹ phẩm, đồ ăn, nhà đất), viết sẵn đúng mốc giây.
- Nhận viết hoặc rút gọn kịch bản cho cửa hàng và kênh video, dùng công cụ để giao bài đúng thời lượng.
- Nhận cài và chỉnh riêng cho nhóm quay: chữ tắt của ngành, mẫu bảng cảnh quay có logo, mốc giờ theo từng kênh.
- Bán một bản mở rộng riêng, không nằm trong kho này. Ví dụ: nhiều người cùng sửa một kịch bản, hoặc điều khiển máy nhắc chữ bằng điện thoại thứ hai.

## Giấy phép

Mã nguồn theo giấy phép MIT, xem `LICENSE`.

Phông chữ Inter Tight và Newsreader theo giấy phép SIL Open Font License, xem `fonts/LICENSE-inter-tight.txt` và `fonts/LICENSE-newsreader.txt`.

## English

Kịch Bản Giây is an offline, single-file script timer for Vietnamese short videos and voice-overs. It counts spoken syllables rather than characters: numbers, money, dates, phone numbers, units and abbreviations are expanded the way they are read aloud, and loanwords are estimated. You calibrate it to your own pace by reading one short passage between a start and a stop press. It splits scripts into scenes, compares the total with a target, marks long low-content sentences to review, and highlights the syllables that fit in the first three seconds. It also has a paced teleprompter with mirror mode, and exports a shot list (.xlsx, .csv, print) and a rough .srt that can be polished in the separate project phu-de-viet. Open `dist/kich-ban-giay.html` in a modern browser. Nothing is uploaded and no microphone is needed. Run `npm install`, `npm test`, `npm run build` to work on it. MIT licensed. All timings are estimates.

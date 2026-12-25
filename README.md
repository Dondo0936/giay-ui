# Giấy UI

Giao diện web tiếng Việt, mã nguồn mở. Nền trắng, một bầu trời gradient, còn lại là giấy.

*Open-source Vietnamese web UI: React, TypeScript, plain CSS and Paper Shaders. Three pages so far: pricing, a video editor and an AI agent workspace.*

[![Phim giới thiệu Giấy UI: tờ giấy ghi Giấy UI đứng giữa bầu trời gradient](docs/giay-ui.jpg)](docs/giay-ui.mp4)

Bấm vào hình để xem phim giới thiệu, dài 16 giây, có tiếng.

## Chạy thử

```bash
pnpm install
pnpm dev
```

| Trang | Địa chỉ |
| --- | --- |
| Bảng giá | `http://localhost:5173/` |
| Dựng phim | `http://localhost:5173/dung-phim/` |
| Trợ lý AI | `http://localhost:5173/tro-ly/` |

`pnpm build` kiểm tra kiểu rồi đóng gói vào `dist/`.

## Trang bảng giá

Trang mẫu bán một phần mềm tính tiền tên là Quầy (không có thật). Thay vì bày ba cột gói, trang hỏi một câu: **bạn có mấy cửa hàng?** Câu trả lời quyết định luôn gói và giá, còn hóa đơn bên phải cho thấy phép tính.

Muốn đổi sang sản phẩm của bạn thì sửa [`src/pages/pricing/plans.ts`](src/pages/pricing/plans.ts). Giá, tên gói, tính năng và hỏi đáp đều nằm ở đó.

| Thành phần | Việc nó làm |
| --- | --- |
| [`Street`](src/pages/pricing/Street.tsx) | Phố giấy trên hàng số. Chọn tới số nào thì nhà dựng lên tới đó, bấm vào nhà cũng là chọn số. |
| [`Sky`](src/pages/pricing/Sky.tsx) | Trời rạng đông sau dãy phố, là shader Grain Gradient. |
| [`Segmented`](src/components/Segmented.tsx) | Nhóm radio có nền trượt. Dùng cho hàng số và kỳ trả tiền. |
| [`Receipt`](src/components/Receipt.tsx) | Tờ hóa đơn với ba loại giấy: giấy ô ly, giấy máy tính tiền, hóa đơn đỏ. Mặt giấy là shader Paper Texture. |
| [`Tick`](src/components/Tick.tsx) | Dấu tích tự vẽ nét khi một tính năng được mở. |

## Chi tiết nào đặt ở đâu

- **Màu.** Nền trắng, chữ đen, nút đen. Màu chỉ có ở phố: mỗi cửa hàng là một căn nhà một màu, đứng trước trời rạng đông.
- **Trời.** Shader Grain Gradient đứng yên. Đỉnh sóng nằm bên phải để tiêu đề đứng trên nền trắng, mép dưới dừng đúng giữa hàng số. Trên điện thoại trời chỉ bắt đầu từ mái nhà, vì chữ nằm ngay phía trên.
- **Hóa đơn lên đời theo gói.** Gói Gánh là giấy ô ly kẹp hơi nghiêng, chữ viết bằng bút bi. Gói Tiệm là giấy cuộn hẹp, mép răng cưa, in ra từng nấc. Gói Chuỗi là hóa đơn đỏ rộng nhất, có khung đôi, hoa văn và con dấu đóng xuống sau cùng. Chữ và nút giữ nguyên thứ tự, chỉ đổi loại giấy, nên không phải tìm lại chỗ bấm.
- **Phố giấy.** Mỗi con số là một lô đất, nhà đứng đúng giữa con số của nó ở mọi cỡ màn hình. Lô chưa chọn chỉ có bóng nhà màu trắng mờ. Gánh hàng rong đứng ở số 0 và luôn ở đó, vì gói nào cũng có đủ phần của gói Gánh.
- **Chữ.** Chỉ một kiểu là Momo Trust Sans. Tiêu đề và tổng tiền dùng độ đậm 500, chữ kéo sát lại. Chữ viết tay Momo Signature, màu xanh bút bi, chỉ dùng cho thứ người bán tự ghi: cả tờ giấy ô ly và khoản được bớt.
- **Dấu tiếng Việt.** Tiêu đề giãn dòng 1.12. Mức này đủ cho câu đang dùng, nhưng câu có dấu nặng nằm ngay trên chữ hoa mang dấu (Ấ, Ẫ) vẫn chạm nhau, nên đổi câu thì phải nhìn lại.
- **Góc bo.** Bo ngoài = bo trong + khoảng đệm (16 = 12 + 4), nên viền đều nhau ở góc. Giấy thì vuông góc, chỉ thứ bấm được mới bo tròn.
- **Số tiền.** Canh phải. Momo Trust Sans không có chữ số rộng bằng nhau, nên `tabular-nums` không có tác dụng. Bảng nhiều dòng số ở các trang sau cần một kiểu chữ khác.
- **Thanh giá.** Khi trang còn một cột, hóa đơn nằm dưới hàng số nên đổi số mà không thấy giá. Thanh ở đáy hiện giá đó, rồi tự rút đi khi nút trên hóa đơn đã vào tầm mắt.
- **Vạch dưới hàng số.** Mỗi vạch dài đúng bằng những con số thuộc gói đó, nên đọc được cách tính giá mà không cần bảng.
- **Khe máy in.** Nằm ngang đỉnh chữ hoa của tiêu đề, thu lại thành cái kẹp khi là giấy ô ly. Hóa đơn đi theo khi cuộn trang.
- **Danh sách tính năng.** Gói sau có đủ thứ của gói trước, nên chỉ cần một danh sách. Phần chưa mở thì mất dấu tích, chữ nhạt đi và ghi rõ cần mấy cửa hàng.
- **Chuyển động.** Khi mở trang, hóa đơn in ra và nhà dựng lên một lần. Thanh giá trên điện thoại trượt theo lúc cuộn. Còn lại chỉ chạy khi người dùng bấm, và mở chậm hơn đóng. Ai bật giảm chuyển động thì tắt hết.

## Trang dựng phim

Trình dựng phim tên là Kéo (không có thật), vì kéo vừa là cây kéo vừa là động tác kéo. Thêm được phim, ảnh, nhạc của bạn và xuất ra tệp MP4 thật. Mọi thứ chạy ngay trong trình duyệt, tệp không gửi đi đâu.

Bố cục theo lối quen của các trình dựng phim: kho bên trái, màn chiếu ở giữa, ngăn chỉnh sửa bên phải, bàn dựng nhiều hàng ở dưới. Phần riêng của Giấy UI là chất liệu: cảnh là mảnh giấy, chỗ nối là miếng băng dính, đường cắt là nét đứt có cây kéo, và xuất xong thì nhận hóa đơn 0 ₫.

| Tệp | Việc nó làm |
| --- | --- |
| [`film.ts`](src/pages/editor/film.ts) | Phép dựng phim: cắt, kéo mép, đổi chỗ, xếp hàng, hoàn tác. Hàm thuần, lấy riêng ra dùng được. |
| [`draw.ts`](src/pages/editor/draw.ts) | Vẽ một khung hình. Màn chiếu và tệp xuất ra cùng dùng hàm này nên luôn giống nhau. |
| [`export.ts`](src/pages/editor/export.ts) | Ghi MP4 720p hoặc 1080p, trộn tiếng, bằng Mediabunny. |
| [`library.ts`](src/pages/editor/library.ts) | Phim mẫu, hình dán, kiểu chữ, nhạc, và cách đọc tệp của người dùng. Đổi kho của bạn ở đây. |
| [`Stage`](src/pages/editor/Stage.tsx) | Màn chiếu. Bấm, kéo, phóng, xoay thẳng trên hình. |
| [`Timeline`](src/pages/editor/Timeline.tsx) | Bàn dựng: hàng, mảnh giấy, đường cắt. |
| [`Panels`](src/pages/editor/Panels.tsx), [`Script`](src/pages/editor/Script.tsx) | Kho bên trái và lời của phim. |
| [`Inspector`](src/pages/editor/Inspector.tsx) | Ngăn bên phải, luôn nói về thứ đang chọn. |
| [`Palette`](src/pages/editor/Palette.tsx) | Ô tìm lệnh. |

| Phím | Việc |
| --- | --- |
| Phím cách | Phát, dừng |
| `S` | Cắt ở đường cắt |
| `Q` `W` | Bỏ phần bên trái, bên phải đường cắt |
| `Enter` giữa câu | Cắt câu và cắt phim ở đó |
| `←` `→` | Lùi, tới một khung hình. Giữ `Shift` thì một giây |
| `⌘D` `Delete` | Nhân đôi, xóa |
| `N` `L` | Bật tắt hít vào mép, bật tắt lớp đi theo cảnh |
| `+` `-` `⇧Z` | Phóng to, thu nhỏ, vừa cả phim. `Ctrl` + lăn chuột cũng được |
| `⌘K` | Tìm lệnh, gõ không dấu cũng ra |
| `⌘Z` `⇧⌘Z` | Hoàn tác, làm lại (Windows dùng `Ctrl`) |

- **Lời và phim là một.** Mỗi cảnh đi kèm một câu. Cắt phim thì câu ngắt theo, ưu tiên ngay sau dấu câu. Nhấn Enter giữa câu thì phim cũng cắt ở đó. Enter lúc bộ gõ còn đang ghép chữ thì chỉ chốt chữ.
- **Hàng Phim không có chỗ trống.** Xóa hay đổi chỗ cảnh nào thì các cảnh sau tự dồn lại, chữ và hình dán đi theo cảnh của nó. Tắt "Lớp đi theo cảnh" nếu không muốn.
- **Hàng tự mở, tự đóng.** Kéo một lớp lên quá hàng trên cùng là có hàng mới, hàng hết đồ thì biến mất.
- **Chọn gì thì thấy nấy.** Bấm một mảnh giấy ở xa thì đường cắt nhảy tới đó. Vật đang sửa hiện trọn vẹn, dù hiệu ứng vào của nó chưa chạy xong.
- **Ngăn bên phải không bao giờ trống.** Không chọn gì thì nó nói về cả bộ phim và liệt kê phím tắt.
- **Kéo mép cảnh.** Màn chiếu hiện đúng hình ở mép đang kéo. Kéo mép trái thì mép phải đứng yên, thả tay mới dồn lại. Một lần kéo là một lần hoàn tác.
- **Khóa là khóa.** Hàng đang khóa thì mọi cách sửa đều bị chặn, kể cả qua danh sách lời, bảng bên phải hay phím tắt. Đổi chỗ hoặc xóa cảnh cũng không làm vật trên hàng khóa xê dịch.
- **Cây kéo** kéo đi thì tua, bấm một cái thì cắt. Chỗ nào không cắt được thì nó nhạt màu.
- **Phím cách sau khi bấm chuột.** Bấm vào nút không lấy tiêu điểm, nên phím cách vẫn là phát và dừng.
- **Đồng hồ.** Mỗi chữ số nằm trong một ô rộng bằng nhau, nên số chạy mà không rung.
- **Màu.** Các ngăn trắng trơn. Màu chỉ hắt ra từ màn chiếu, là shader Grain Gradient lấy màu theo cảnh đang chiếu.
- **Màn hẹp.** Dưới 900px, kho và ngăn chỉnh sửa thành tấm trượt lên từ thanh dưới cùng. Trên màn cảm ứng, vuốt mảnh giấy chưa chọn là cuộn, kéo mảnh đang chọn là dời.
- **Chưa có.** Chọn nhiều vật cùng lúc, keyframe, và lưu phim: tải lại trang là về phim mẫu.
- **Trình duyệt.** Mới thử trên Chrome. Xuất phim cần WebCodecs.

Hình trong phim mẫu và hình dán tạo bằng Google Flow (Nano Banana). Phim mẫu làm chuyển động bằng cách nắn hình 12 lần mỗi giây. Nhạc, tiếng kéo và chuông xe là tiếng tổng hợp. Tiếng lật giấy (davidbain) và máy in (kalisemorrison) là CC0. Tất cả nằm trong [`src/assets`](src/assets).

## Trang trợ lý AI

Chỗ làm việc với một nhóm trợ lý AI tên là Hội (không có thật). **Đây là giao diện, chưa có AI.** Câu trả lời, ứng dụng, đơn hàng và cuộc gọi đều là kịch bản mẫu: không gửi gì ra ngoài, không mở micro. Gõ câu không có trong kịch bản thì trợ lý nói thẳng là nó chưa có bộ não thật.

Bên trái là danh sách trợ lý, không phải danh sách cuộc trò chuyện. Mỗi trợ lý một việc, một khung chat dài mãi, một máy tính riêng và một chiếc mặt nạ giấy bồi. Mắt mặt nạ cho biết nó đang rảnh, đang nghĩ, đang làm, chờ bạn, vừa xong hay đang ngủ.

Thử theo thứ tự này là gặp gần hết các trạng thái:

1. Ở chat của Kho, sửa số ký rồi bấm **Duyệt**. Cuống phiếu rời ra, dấu đóng xuống, Kho lên máy đặt hàng, tới bước mã xác nhận thì chờ bạn nhập.
2. Nhắn Thư "Trả lời chị Hạnh giúp mình". Thư xin nối hộp thư, nối xong thì soạn thư để bạn sửa rồi mới gửi.
3. Mở **Kết nối ứng dụng** và nối Ngân hàng. Lần đầu cố ý hỏng để thấy trạng thái lỗi.
4. Bấm nút gọi, rồi `Esc` để thu nhỏ cuộc gọi.
5. Bấm `+` cạnh ô nhắn, chọn **Dạy một việc mới**, làm thử trên máy của trợ lý rồi lưu thành kỹ năng. Nhắn đúng tên việc đó, hoặc gõ `/` rồi chọn, là trợ lý làm lại theo các bước bạn đã dạy. Tới bước đặt hàng thì nó đưa đơn cho bạn duyệt trước.

### Nối AI thật

Giao diện chỉ vẽ lại một dòng sự kiện. Kịch bản mẫu trong [`script.ts`](src/pages/agent/script.ts) là các hàm `async function*` phát ra những sự kiện đó, nên muốn nối mô hình của bạn thì viết một hàm đọc luồng trả lời của máy chủ rồi phát đúng các sự kiện này, và cho `sceneFor` trả về nó:

| Sự kiện | Hiện ra thành |
| --- | --- |
| `think` `say` `end` | Dòng đang nghĩ, chữ chạy ra, hết một đoạn |
| `step` `fail` | Một bước đang làm, hoặc bước bị bỏ qua kèm lý do |
| `card` | Tấm phiếu: đơn hàng, thư, xin nối ứng dụng, câu hỏi, biểu đồ, bảng giá, biên nhận |
| `screen` | Con trỏ và trang đang mở trên máy của trợ lý |
| `file` `remember` `job` `routine` | Tệp mới, điều cần nhớ, việc chính, việc định kỳ ở ngăn bên |
| `suggest` | Câu gợi ý dưới tin cuối |
| `turn` | Đổi người nói trong nhóm |

Cần người dùng quyết thì gọi `ctx.answer(...)`: kịch bản dừng ở đó cho tới khi phiếu được trả lời.

| Tệp | Việc nó làm |
| --- | --- |
| [`hoi.ts`](src/pages/agent/hoi.ts) | Kiểu dữ liệu và kho trạng thái |
| [`sample.ts`](src/pages/agent/sample.ts) | Trợ lý, ứng dụng và tin nhắn mẫu. Đổi sang sản phẩm của bạn ở đây |
| [`play.ts`](src/pages/agent/play.ts) | Chạy kịch bản: xếp hàng tin nhắn, dừng, làm lại, chờ duyệt, mất mạng |
| [`Chat`](src/pages/agent/Chat.tsx), [`Composer`](src/pages/agent/Composer.tsx) | Khung chat và ô nhắn |
| [`Cards`](src/pages/agent/Cards.tsx) | Các tấm phiếu |
| [`Computer`](src/pages/agent/Computer.tsx) | Máy của trợ lý: xem nó làm, làm thay, dạy việc mới |
| [`Call`](src/pages/agent/Call.tsx) | Cuộc gọi |
| [`Apps`](src/pages/agent/Apps.tsx) | Kết nối ứng dụng |
| [`Side`](src/pages/agent/Side.tsx), [`Forms`](src/pages/agent/Forms.tsx) | Ngăn bên và các hộp thoại |
| [`popups.tsx`](src/pages/agent/popups.tsx) | Hộp thoại, trình đơn, tên nút. Dùng lại được ở trang khác |

| Phím | Việc |
| --- | --- |
| `⌘K` | Tìm trợ lý, việc, ứng dụng, tin nhắn. Gõ không dấu cũng ra |
| `⌘B` | Mở hoặc đóng ngăn bên |
| `⌥↑` `⌥↓` | Trợ lý phía trên, phía dưới |
| `Enter` `⇧Enter` | Gửi, xuống dòng |
| `Esc` | Đóng thứ đang mở, không có gì mở thì dừng việc đang làm |
| `@` `/` | Nhắc một trợ lý, chọn việc có sẵn (trong nhóm chỉ có `@`) |
| `?` | Bảng phím tắt |

- **Nét đứt là chưa xong, nét liền là xong.** Bước đang làm, dây chưa nối, cuống phiếu chưa xé, ô mã chưa nhập đều là nét đứt. Xong việc thì nét liền lại.
- **Đỏ son là cần bạn để ý:** việc chờ bạn duyệt, tin chưa đọc, chỗ bị lỗi. Ngoài ra đỏ chỉ có ở con dấu, sóng tiếng lúc đọc cho máy viết, nút gác máy và nút xóa.
- **Phiếu cần duyệt có cuống.** Nút nằm trên cuống. Trả lời xong thì cuống rời ra, phiếu còn lại là bằng chứng và không bấm lại được. Nhắn việc khác khi phiếu còn mở thì phiếu hết hạn, riêng phiếu lưu kỹ năng thì vẫn chờ bạn.
- **Bước làm tự gấp lại.** Đang làm thì thấy từng bước, làm xong chỉ còn một dòng, bấm vào là mở ra xem.
- **Trời theo giờ thật.** Hình nền máy của trợ lý và màn hình gọi là shader Grain Gradient, đổi màu sáng, trưa, chiều, tối. Phần còn lại của trang trắng trơn.
- **Một cuộc gọi, một hộp thoại.** Thông báo nằm sau hộp thoại đang mở để không che nút.
- **Nhắn khi trợ lý đang bận** thì tin xếp hàng. Mất mạng thì tin chờ, có mạng lại tự gửi.
- **Làm lại chỉ có ở câu trả lời chưa để lại gì.** Phiếu đã trả lời, tệp, lịch hay việc đã giao thì không làm lại, để khỏi mất bằng chứng hoặc tạo thêm lần nữa.
- **Xóa trợ lý thì hoàn tác được trong vài giây.** Đơn đang chờ duyệt vẫn chờ tiếp, việc đang làm dở thì dừng lại.
- **Enter lúc bộ gõ còn đang ghép chữ** chỉ chốt chữ, không gửi.
- **Màn hẹp.** Dưới 1080px ngăn bên thành tấm trượt. Dưới 720px mỗi lúc chỉ thấy danh sách hoặc khung chat.
- **Chạy nhanh hơn.** Thêm `?nhip=4` vào địa chỉ để kịch bản chạy nhanh gấp bốn, tiện lúc thử và lúc quay phim.
- **Chưa có.** Lưu lại: tải lại trang là về bản mẫu. Mới thử trên Chrome.

Mặt nạ tạo bằng Google Flow (Nano Banana), nằm ở [`src/assets/mat-na`](src/assets/mat-na). Ảnh gốc màu xám, màu giấy do CSS nhuộm nên thêm màu mới không cần thêm ảnh.

## Thư viện

Ba trang hiện có dùng mười một thư viện đầu. Những thư viện còn lại dành cho các trang sau, kèm chỗ hợp để đặt.

| Thư viện | Giấy phép | Chỗ đặt |
| --- | --- | --- |
| [Paper Shaders](https://github.com/paper-design/shaders) | Apache-2.0 | **Đang dùng.** Trời sau dãy phố, mặt giấy của hóa đơn, ánh sáng quanh màn hình, hình nền máy của trợ lý |
| [NumberFlow](https://github.com/barvian/number-flow) | MIT | **Đang dùng.** Số tiền đổi theo lựa chọn |
| [Sonner](https://github.com/emilkowalski/sonner) | MIT | **Đang dùng.** Báo đã chọn gói, báo trợ lý làm xong, hoàn tác |
| [dnd kit](https://github.com/clauderic/dnd-kit) | MIT | **Đang dùng.** Đổi chỗ các câu trong lời phim |
| [cmdk](https://github.com/dip/cmdk) | MIT | **Đang dùng.** Ô tìm của trang dựng phim và trang trợ lý |
| [React Dropzone](https://github.com/react-dropzone/react-dropzone) | MIT | **Đang dùng.** Thả phim, ảnh, nhạc vào trang dựng phim, thả tệp vào khung chat |
| [Floating UI](https://github.com/floating-ui/floating-ui) | MIT | **Đang dùng.** Tên nút kèm phím tắt, trình đơn, hộp thoại |
| [Mediabunny](https://github.com/Vanilagy/mediabunny) | MPL-2.0 | **Đang dùng.** Đọc phim của người dùng và ghi MP4. Chỉ tải khi cần |
| [Input OTP](https://github.com/guilhermerodz/input-otp) | MIT | **Đang dùng.** Nhập mã xác nhận trên máy của trợ lý |
| [DayPicker](https://github.com/gpbl/react-day-picker) | MIT | **Đang dùng.** Chọn ngày cho việc hẹn một lần |
| [use-stick-to-bottom](https://github.com/samdenty/use-stick-to-bottom) | MIT | **Đang dùng.** Khung chat bám đáy khi chữ chạy ra, thả ra khi bạn cuộn lên |
| [TanStack Table](https://github.com/TanStack/table) | MIT | Danh sách đơn hàng, tồn kho |
| [Embla Carousel](https://github.com/davidjerleke/embla-carousel) | MIT | Xem ảnh một món hàng |

Ảnh phố giấy và người gánh hàng được tạo bằng Google Flow (Nano Banana) rồi tách nền, nằm ở [`src/assets/pho`](src/assets/pho).

Chữ là [Momo Trust Sans](https://fontsource.org/fonts/momo-trust-sans) và [Momo Signature](https://fontsource.org/fonts/momo-signature), đều theo giấy phép OFL-1.1.

## Phim giới thiệu

Tiếng Việt có rất nhiều thứ bắt đầu bằng chữ "Giấy": giấy nháp, giấy tính tiền, giấy đi chợ, giấy hẹn. Phim giữ một tờ giấy đứng yên giữa khung hình, thế giới quanh nó đổi theo từng nhịp, và hầu hết các thứ giấy ngoài đời cắt thẳng sang giao diện của chúng trong repo này.

- **Giao diện** quay từ chính ba trang ở đây, phóng cho tờ giấy trên màn hình rộng bằng tờ giấy trong ảnh. Riêng ba cảnh bảng giá ẩn tiêu đề trang cho đỡ rối.
- **Ảnh** không phải ảnh chụp. Chúng được tạo bằng Google Flow (Nano Banana) từ một khuôn có sẵn ô giấy, rồi nắn cho khớp đúng ô giấy.
- **Nhạc**, tiếng đóng dấu, xé giấy và nghe máy là tiếng tổng hợp. Tiếng máy in (kalisemorrison), bút viết (elliotlp) và nhấp chuột (Masgame) lấy từ Freesound, đều là CC0.

Mã nguồn phim nằm ở [`video`](video), viết bằng HTML và dựng bằng [HyperFrames](https://github.com/heygen-com/hyperframes). Bảng phân cảnh từng khung ở [`video/SPEC.md`](video/SPEC.md).

```bash
cd video
npm run dev      # xem và sửa
npm run render   # xuất phim
```

## Học từ đâu

**Trang bảng giá** học từ hai trang [tải app](https://www.momo.vn/tai-app) và [trợ thủ tài chính](https://www.momo.vn/tro-thu-tai-chinh) của MoMo, xem tháng 12/2026. Giấy UI không liên quan tới MoMo.

- **Lấy:** chữ viết tay dành cho phần có lợi cho khách, nút chính luôn ở đáy màn hình điện thoại.
- **Không lấy:** mỗi khối một màu, nhân vật minh họa, hộp mã QR nổi che mất chữ.

**Trang dựng phim** học từ ba trình dựng phim, xem tháng 12/2026. Giấy UI không liên quan tới bên nào, và không dùng mã nguồn của họ.

- [HeyGen AI Studio](https://www.heygen.com/blog/how-to-edit-ai-videos-faster-with-ai-studio): lời nằm bên trái và chia theo cảnh, sửa thẳng trên hình.
- [HyperFrames Studio](https://github.com/heygen-com/hyperframes): ngăn bên phải đổi theo thứ đang chọn, mỗi hàng có tên kèm nút ẩn.
- [OpenCut](https://github.com/OpenCut-app/OpenCut): thanh biểu tượng cạnh kho, bỏ phần trái và phần phải, nút hít vào mép.

**Trang trợ lý AI** học từ Grok Bot, xem tháng 12/2026. Giấy UI không liên quan tới xAI, không dùng hình hay mã nguồn của họ.

- [Trợ lý](https://docs.x.ai/grok-bot/bots) và [trò chuyện](https://docs.x.ai/grok-bot/chat-and-collaboration): danh sách trợ lý thay cho lịch sử chat, một trợ lý chính ở trên cùng, tự chọn hình và màu, nhóm nhiều trợ lý.
- [Máy tính và ứng dụng](https://docs.x.ai/grok-bot/computer-and-apps): xem trợ lý làm trên máy, làm thay khi cần, kho ứng dụng để nối.
- [Kỹ năng và việc định kỳ](https://docs.x.ai/grok-bot/skills-routines-and-automations): dạy bằng cách làm mẫu, hẹn theo giờ hoặc theo sự kiện.
- [Duyệt](https://docs.x.ai/grok-bot/approvals-security-and-privacy): cho một lần, luôn cho, hoặc không.

**Phim giới thiệu** học cách giữ một vật đứng yên giữa khung hình qua mọi cảnh từ phim nửa vòng tròn của Claude và phim ra mắt của Zerion, xem tháng 12/2026. Giấy UI không liên quan tới hai bên, không dùng hình, nhạc hay mã nguồn của họ.

## Giấy phép

[MIT](LICENSE)

# Giấy UI

[English](README.md) | **Tiếng Việt**

Giao diện web tiếng Việt, mã nguồn mở. Nền trắng, một bầu trời gradient, còn lại là giấy.

[Dùng thử trực tiếp trên GitHub Pages](https://dondo0936.github.io/giay-ui/)

![Luồng thao tác thật trên năm trang Giấy UI: bảng giá nhà giấy và hóa đơn đỏ, dựng phim xé giấy gắn hình dán, trợ lý AI duyệt đơn và nhập mã OTP, viết mã chọn phần tử xem thử và góp ý diff, cùng phiếu gập mở sửa hàng hóa](docs/giay-ui.gif)

## Chạy thử

```bash
pnpm install
pnpm dev
```

## Các trang

### Bảng giá

Chọn số cửa hàng, rồi gói, giá và hóa đơn đổi theo.

[Dùng thử](https://dondo0936.github.io/giay-ui/) | Đường dẫn `/`, dữ liệu mẫu ở [`plans.ts`](src/pages/pricing/plans.ts)

![Thao tác bảng giá: chọn số cửa hàng, đổi sang trả cả năm và chọn gói](docs/bang-gia.gif)

| Máy tính | Điện thoại |
| :---: | :---: |
| ![Trang bảng giá với bốn căn nhà giấy và tờ hóa đơn đỏ trả cả năm](docs/bang-gia.webp) | ![Trang bảng giá trên điện thoại với ba căn nhà giấy, hóa đơn đỏ và thanh chọn gói](docs/bang-gia-mobile.webp) |

### Dựng phim

Cắt phim, thêm phụ đề và xuất MP4 ngay trong trình duyệt. Không tải gì lên mạng.

[Dùng thử](https://dondo0936.github.io/giay-ui/dung-phim/) | Đường dẫn `/dung-phim/`, dữ liệu mẫu ở [`library.ts`](src/pages/editor/library.ts)

![Thao tác dựng phim: cắt lời, kéo cảnh chuyển xé giấy, gắn hình dán và mở khung xuất video](docs/dung-phim.gif)

| Bàn dựng | Tìm lệnh | Biên lai xuất |
| :---: | :---: | :---: |
| ![Trang dựng phim giữa cảnh chuyển xé giấy cùng hình dán và bàn dựng](docs/dung-phim.webp) | ![Bảng tìm lệnh gõ tìm hình dán trong trang dựng phim](docs/dung-phim-lenh.webp) | ![Tờ biên lai xuất video MP4 ngay trong trình duyệt](docs/dung-phim-xuat.webp) |

### Trợ lý AI

Trò chuyện với một nhóm trợ lý và duyệt việc họ làm. Bản mẫu chạy theo kịch bản, chưa nối AI.

[Dùng thử](https://dondo0936.github.io/giay-ui/tro-ly/) | Đường dẫn `/tro-ly/`, dữ liệu mẫu ở [`sample.ts`](src/pages/agent/sample.ts), [`script.ts`](src/pages/agent/script.ts)

![Thao tác trợ lý AI: sửa và đóng dấu duyệt đơn, theo dõi máy của trợ lý điền đơn và nhập mã xác nhận SMS](docs/tro-ly.gif)

| Khung chat và duyệt đơn | Máy của trợ lý nhập mã |
| :---: | :---: |
| ![Trang trợ lý AI với đơn hàng chờ duyệt và cửa sổ máy của trợ lý](docs/tro-ly.webp) | ![Cửa sổ máy của trợ lý hiện mã xác nhận qua tin nhắn SMS](docs/tro-ly-may.webp) |
| **Gọi thoại** | **Việc định kỳ** |
| ![Cửa sổ gọi thoại với nền giấy, mặt nạ và phụ đề trực tiếp](docs/tro-ly-goi.webp) | ![Hộp thoại đặt việc định kỳ với lịch tiếng Việt và xem trước lịch chạy](docs/tro-ly-lich.webp) |

### Viết mã

Giao việc cho một trợ lý viết mã, nhận xét từng chỗ nó sửa, rồi commit và merge. Trợ lý chạy theo kịch bản, còn tệp, test, trang xem thử và terminal chạy thật trong trình duyệt. PR chỉ có trong trang này.

[Dùng thử](https://dondo0936.github.io/giay-ui/viet-ma/) | Đường dẫn `/viet-ma/`, dữ liệu mẫu ở [`sample.ts`](src/pages/coder/sample.ts), [`script.ts`](src/pages/coder/script.ts)

![Thao tác viết mã: kéo thanh chia tiền trên bản xem thử, chọn phần tử giao diện, gửi nhận xét diff, chạy test và merge PR](docs/viet-ma.gif)

| Không gian làm việc | Duyệt chạy lệnh | Terminal và tệp |
| :---: | :---: | :---: |
| ![Trang viết mã với khung chat, chọn phần tử xem thử và nhận xét trên diff](docs/viet-ma.webp) | ![Thẻ hỏi duyệt chạy lệnh có rủi ro kèm danh sách tệp bị ảnh hưởng](docs/viet-ma-lenh.webp) | ![Terminal chạy test trong trình duyệt bên cạnh danh sách tệp](docs/viet-ma-terminal.webp) |

### Hàng hóa

Xem, thêm, sửa và xóa hàng của một cửa hàng. Phiên bản, đơn vị, giá sỉ và nhà cung cấp nằm gọn trong một phiếu gập mở được. Chỉ lưu trong trình duyệt của bạn.

[Dùng thử](https://dondo0936.github.io/giay-ui/hang-hoa/) | Đường dẫn `/hang-hoa/`, dữ liệu mẫu ở [`sample.ts`](src/pages/goods/sample.ts)

![Thao tác hàng hóa: mở phiên bản, sửa giá nhanh trong phiếu gập mở, lưu thay đổi và đổi nhóm nhiều món](docs/hang-hoa.gif)

| Bảng và phiếu sửa | Đổi nhóm nhiều món | Điện thoại |
| :---: | :---: | :---: |
| ![Bảng hàng hóa với phiếu sửa gập mở và ghi chú giá sỉ](docs/hang-hoa.webp) | ![Bảng hàng hóa chọn hai món và mở hộp thoại đổi nhóm](docs/hang-hoa-doi-nhom.webp) | ![Trang hàng hóa trên điện thoại mở chi tiết giá bán, tồn kho và phiên bản](docs/hang-hoa-mobile.webp) |

Mới thử trên Chrome.

## Làm bằng gì

React, TypeScript, Vite và CSS thường, cùng với [Paper Shaders](https://github.com/paper-design/shaders), [NumberFlow](https://github.com/barvian/number-flow), [Sonner](https://github.com/emilkowalski/sonner), [dnd kit](https://github.com/clauderic/dnd-kit), [cmdk](https://github.com/dip/cmdk), [React Dropzone](https://github.com/react-dropzone/react-dropzone), [Floating UI](https://github.com/floating-ui/floating-ui), [TanStack Table](https://github.com/TanStack/table), [Mediabunny](https://github.com/Vanilagy/mediabunny), [Input OTP](https://github.com/guilhermerodz/input-otp), [DayPicker](https://github.com/gpbl/react-day-picker) và [use-stick-to-bottom](https://github.com/samdenty/use-stick-to-bottom).

Phim giới thiệu trước đó dựng bằng [HyperFrames](https://github.com/heygen-com/hyperframes), mã nguồn nằm ở [`video`](video) (bản MP4 nằm ở [`docs/giay-ui.mp4`](docs/giay-ui.mp4)).

## Ghi nguồn

- **Hình** tạo bằng Google Flow, kể cả cảnh đường phố trong phim. Đó không phải ảnh chụp.
- **Tiếng** của davidbain, kalisemorrison, elliotlp và Masgame lấy từ Freesound, đều là CC0. Phần còn lại, kể cả nhạc, là tiếng tổng hợp.
- **Chữ** là Momo Trust Sans, Momo Signature và Google Sans Code, đều theo OFL-1.1.
- **Ý tưởng** học từ [MoMo](https://www.momo.vn/tai-app) (bảng giá), [HeyGen](https://www.heygen.com/blog/how-to-edit-ai-videos-faster-with-ai-studio), HyperFrames Studio và [OpenCut](https://github.com/OpenCut-app/OpenCut) (dựng phim), [Grok Bot](https://docs.x.ai/grok-bot/bots) (trợ lý AI), [Claude Code](https://code.claude.com/docs/en/desktop) và [Codex](https://developers.openai.com/codex/app/review) (viết mã), [KiotViet](https://www.kiotviet.vn/huong-dan-su-dung-kiotviet/retail-hang-hoa/danh-sach-hang-hoa/) (cửa hàng cần ghi những gì) và [Shopify](https://www.shopify.com/blog/variant-redesign) (sửa nhiều phiên bản) cho trang hàng hóa, cùng phim ra mắt của Claude và Zerion. Giấy UI không liên quan tới bên nào, và các trang không dùng mã nguồn hay hình ảnh của họ.

## Giấy phép

[MIT](LICENSE). Paper Shaders theo Apache-2.0, Mediabunny theo MPL-2.0, các thư viện khác theo MIT.

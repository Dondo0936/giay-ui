# Giấy UI

[English](README.md) | **Tiếng Việt**

Giao diện web tiếng Việt, mã nguồn mở. Nền trắng, một bầu trời gradient, còn lại là giấy.

[![Phim giới thiệu Giấy UI: tờ giấy ghi Giấy UI đứng trước bầu trời gradient](docs/giay-ui.jpg)](docs/giay-ui.mp4)

Bấm vào hình để xem phim giới thiệu (16 giây, có tiếng).

## Chạy thử

```bash
pnpm install
pnpm dev
```

## Các trang

| Trang | Đường dẫn | Mô tả | Dữ liệu mẫu |
| --- | --- | --- | --- |
| Bảng giá | `/` | Chọn số cửa hàng, rồi gói, giá và hóa đơn đổi theo. | [`plans.ts`](src/pages/pricing/plans.ts) |
| Dựng phim | `/dung-phim/` | Cắt phim, thêm phụ đề và xuất MP4 ngay trong trình duyệt. Không tải gì lên mạng. | [`library.ts`](src/pages/editor/library.ts) |
| Trợ lý AI | `/tro-ly/` | Trò chuyện với một nhóm trợ lý và duyệt việc họ làm. Bản mẫu chạy theo kịch bản, chưa nối AI. | [`sample.ts`](src/pages/agent/sample.ts), [`script.ts`](src/pages/agent/script.ts) |
| Viết mã | `/viet-ma/` | Giao việc cho một trợ lý viết mã, nhận xét từng chỗ nó sửa, rồi commit và merge. Trợ lý chạy theo kịch bản, còn tệp, test, trang xem thử và terminal chạy thật trong trình duyệt. PR chỉ có trong trang này. | [`sample.ts`](src/pages/coder/sample.ts), [`script.ts`](src/pages/coder/script.ts) |

Mới thử trên Chrome.

## Làm bằng gì

React, TypeScript, Vite và CSS thường, cùng với [Paper Shaders](https://github.com/paper-design/shaders), [NumberFlow](https://github.com/barvian/number-flow), [Sonner](https://github.com/emilkowalski/sonner), [dnd kit](https://github.com/clauderic/dnd-kit), [cmdk](https://github.com/dip/cmdk), [React Dropzone](https://github.com/react-dropzone/react-dropzone), [Floating UI](https://github.com/floating-ui/floating-ui), [Mediabunny](https://github.com/Vanilagy/mediabunny), [Input OTP](https://github.com/guilhermerodz/input-otp), [DayPicker](https://github.com/gpbl/react-day-picker) và [use-stick-to-bottom](https://github.com/samdenty/use-stick-to-bottom).

Phim giới thiệu dựng bằng [HyperFrames](https://github.com/heygen-com/hyperframes), mã nguồn nằm ở [`video`](video).

## Ghi nguồn

- **Hình** tạo bằng Google Flow, kể cả cảnh đường phố trong phim. Đó không phải ảnh chụp.
- **Tiếng** của davidbain, kalisemorrison, elliotlp và Masgame lấy từ Freesound, đều là CC0. Phần còn lại, kể cả nhạc, là tiếng tổng hợp.
- **Chữ** là Momo Trust Sans, Momo Signature và Google Sans Code, đều theo OFL-1.1.
- **Ý tưởng** học từ [MoMo](https://www.momo.vn/tai-app) (bảng giá), [HeyGen](https://www.heygen.com/blog/how-to-edit-ai-videos-faster-with-ai-studio), HyperFrames Studio và [OpenCut](https://github.com/OpenCut-app/OpenCut) (dựng phim), [Grok Bot](https://docs.x.ai/grok-bot/bots) (trợ lý AI), [Claude Code](https://code.claude.com/docs/en/desktop) và [Codex](https://developers.openai.com/codex/app/review) (viết mã), cùng phim ra mắt của Claude và Zerion. Giấy UI không liên quan tới bên nào, và các trang không dùng mã nguồn hay hình ảnh của họ.

## Giấy phép

[MIT](LICENSE). Paper Shaders theo Apache-2.0, Mediabunny theo MPL-2.0, các thư viện khác theo MIT.

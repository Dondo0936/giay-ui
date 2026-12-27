# Giấy UI

**English** | [Tiếng Việt](README.vi.md)

Open-source Vietnamese web UI. White pages, one gradient sky, and everything else is paper.

[Try it live on GitHub Pages](https://dondo0936.github.io/giay-ui/)

![Real UI flow across all five Giấy UI pages: pricing shophouses and red invoice, paper-tear video editor with stickers, AI agent approval and OTP modal, coding agent preview picker and diff review, and folding goods form](docs/giay-ui.gif)

## Run it

```bash
pnpm install
pnpm dev
```

## Pages

### Pricing

Say how many shops you have, and the plan, price and bill follow.

[Live demo](https://dondo0936.github.io/giay-ui/) | Path `/`, sample data in [`plans.ts`](src/pages/pricing/plans.ts)

![Pricing flow: choosing shop count, switching to annual billing and picking a plan](docs/bang-gia.gif)

| Desktop | Mobile |
| :---: | :---: |
| ![Pricing page with four paper shophouses and a red annual invoice](docs/bang-gia.webp) | ![Mobile pricing view with three shophouses, red invoice and sticky bottom bar](docs/bang-gia-mobile.webp) |

### Video editor

Cut, caption and export MP4 in the browser. Nothing is uploaded.

[Live demo](https://dondo0936.github.io/giay-ui/dung-phim/) | Path `/dung-phim/`, sample data in [`library.ts`](src/pages/editor/library.ts)

![Video editor flow: splitting script lines, scrubbing paper-tear transition, placing stickers and opening export](docs/dung-phim.gif)

| Workspace | Command palette | Export receipt |
| :---: | :---: | :---: |
| ![Video editor mid-paper-tear transition with stickers and timeline](docs/dung-phim.webp) | ![Command palette searching stickers in the video editor](docs/dung-phim-lenh.webp) | ![Thermal export receipt after rendering an MP4](docs/dung-phim-xuat.webp) |

### AI agents

Chat with a team of assistants and approve their work. Scripted demo, no AI connected.

[Live demo](https://dondo0936.github.io/giay-ui/tro-ly/) | Path `/tro-ly/`, sample data in [`sample.ts`](src/pages/agent/sample.ts), [`script.ts`](src/pages/agent/script.ts)

![AI agents flow: editing and stamping an order slip, watching the agent fill the supplier form and confirming SMS OTP](docs/tro-ly.gif)

| Chat and approval | Agent computer OTP |
| :---: | :---: |
| ![AI agent chat with an order waiting for approval and mini computer](docs/tro-ly.webp) | ![Agent computer modal showing SMS verification code](docs/tro-ly-may.webp) |
| **Voice call** | **Recurring task** |
| ![Voice call dialog with paper sky, mask and live captions](docs/tro-ly-goi.webp) | ![Recurring task dialog with Vietnamese calendar and schedule preview](docs/tro-ly-lich.webp) |

### Coding agent

Give an agent coding tasks, comment on its diffs, then commit and merge. The agent is scripted; files, tests, preview and terminal run for real in the browser. PRs stay on the page.

[Live demo](https://dondo0936.github.io/giay-ui/viet-ma/) | Path `/viet-ma/`, sample data in [`sample.ts`](src/pages/coder/sample.ts), [`script.ts`](src/pages/coder/script.ts)

![Coding agent flow: dragging the live preview slider, picking a page element, sending a diff comment, running tests and merging a PR](docs/viet-ma.gif)

| Workspace | Command approval | Terminal and files |
| :---: | :---: | :---: |
| ![Coding agent with chat, live preview element picker and inline diff comment](docs/viet-ma.webp) | ![Risky shell command approval prompt listing affected files](docs/viet-ma-lenh.webp) | ![In-browser terminal running tests beside the file tree](docs/viet-ma-terminal.webp) |

### Goods table

List, add, edit and delete a shop's goods, with sizes, units, wholesale prices and suppliers in one folding form. Saved in your browser only.

[Live demo](https://dondo0936.github.io/giay-ui/hang-hoa/) | Path `/hang-hoa/`, sample data in [`sample.ts`](src/pages/goods/sample.ts)

![Goods table flow: unfolding variants, editing prices with shorthand in the folding form, saving and bulk-changing category](docs/hang-hoa.gif)

| Desktop and form | Bulk category change | Mobile |
| :---: | :---: | :---: |
| ![Goods table with the folding edit form and wholesale price tooltip open](docs/hang-hoa.webp) | ![Goods table with two rows selected and bulk category dialog open](docs/hang-hoa-doi-nhom.webp) | ![Mobile goods view with expanded item details and variants](docs/hang-hoa-mobile.webp) |

Tested in Chrome only.

## Built with

React, TypeScript, Vite and plain CSS, plus [Paper Shaders](https://github.com/paper-design/shaders), [NumberFlow](https://github.com/barvian/number-flow), [Sonner](https://github.com/emilkowalski/sonner), [dnd kit](https://github.com/clauderic/dnd-kit), [cmdk](https://github.com/dip/cmdk), [React Dropzone](https://github.com/react-dropzone/react-dropzone), [Floating UI](https://github.com/floating-ui/floating-ui), [TanStack Table](https://github.com/TanStack/table), [Mediabunny](https://github.com/Vanilagy/mediabunny), [Input OTP](https://github.com/guilhermerodz/input-otp), [DayPicker](https://github.com/gpbl/react-day-picker) and [use-stick-to-bottom](https://github.com/samdenty/use-stick-to-bottom).

The earlier launch film is made with [HyperFrames](https://github.com/heygen-com/hyperframes). Its source is in [`video`](video) (rendered MP4 in [`docs/giay-ui.mp4`](docs/giay-ui.mp4)).

## Credits

- **Images** are generated with Google Flow, including the street scenes in the film. They are not photographs.
- **Sounds** by davidbain, kalisemorrison, elliotlp and Masgame are CC0 from Freesound. The rest, music included, is synthesised.
- **Fonts** are Momo Trust Sans, Momo Signature and Google Sans Code, all OFL-1.1.
- **Ideas** came from [MoMo](https://www.momo.vn/tai-app) (pricing), [HeyGen](https://www.heygen.com/blog/how-to-edit-ai-videos-faster-with-ai-studio), HyperFrames Studio and [OpenCut](https://github.com/OpenCut-app/OpenCut) (editor), [Grok Bot](https://docs.x.ai/grok-bot/bots) (agents), [Claude Code](https://code.claude.com/docs/en/desktop) and [Codex](https://developers.openai.com/codex/app/review) (coding agent), [KiotViet](https://www.kiotviet.vn/huong-dan-su-dung-kiotviet/retail-hang-hoa/danh-sach-hang-hoa/) (which fields a shop needs) and [Shopify](https://www.shopify.com/blog/variant-redesign) (editing sizes) for the goods table, and launch films by Claude and Zerion. Giấy UI is not affiliated with any of them, and its pages use none of their code or assets.

## License

[MIT](LICENSE). Paper Shaders is Apache-2.0 and Mediabunny is MPL-2.0. The other libraries are MIT.

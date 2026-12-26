# Giấy UI

**English** | [Tiếng Việt](README.vi.md)

Open-source Vietnamese web UI. White pages, one gradient sky, and everything else is paper.

![Giấy UI launch film: one sheet of paper stays still while the world changes around it](docs/giay-ui.gif)

[Watch it with sound](docs/giay-ui.mp4)

## Run it

```bash
pnpm install
pnpm dev
```

## Pages

### Pricing

Say how many shops you have, and the plan, price and bill follow.

Path `/`, sample data in [`plans.ts`](src/pages/pricing/plans.ts)

![Pricing page with three paper shophouses and a red invoice](docs/bang-gia.webp)

### Video editor

Cut, caption and export MP4 in the browser. Nothing is uploaded.

Path `/dung-phim/`, sample data in [`library.ts`](src/pages/editor/library.ts)

![Video editor with script, picture, settings and timeline](docs/dung-phim.webp)

### AI agents

Chat with a team of assistants and approve their work. Scripted demo, no AI connected.

Path `/tro-ly/`, sample data in [`sample.ts`](src/pages/agent/sample.ts), [`script.ts`](src/pages/agent/script.ts)

![AI agent chat with an order waiting for approval](docs/tro-ly.webp)

### Coding agent

Give an agent coding tasks, comment on its diffs, then commit and merge. The agent is scripted; files, tests, preview and terminal run for real in the browser. PRs stay on the page.

Path `/viet-ma/`, sample data in [`sample.ts`](src/pages/coder/sample.ts), [`script.ts`](src/pages/coder/script.ts)

![Coding agent with chat, live preview and code changes](docs/viet-ma.webp)

Tested in Chrome only.

## Built with

React, TypeScript, Vite and plain CSS, plus [Paper Shaders](https://github.com/paper-design/shaders), [NumberFlow](https://github.com/barvian/number-flow), [Sonner](https://github.com/emilkowalski/sonner), [dnd kit](https://github.com/clauderic/dnd-kit), [cmdk](https://github.com/dip/cmdk), [React Dropzone](https://github.com/react-dropzone/react-dropzone), [Floating UI](https://github.com/floating-ui/floating-ui), [Mediabunny](https://github.com/Vanilagy/mediabunny), [Input OTP](https://github.com/guilhermerodz/input-otp), [DayPicker](https://github.com/gpbl/react-day-picker) and [use-stick-to-bottom](https://github.com/samdenty/use-stick-to-bottom).

The film is made with [HyperFrames](https://github.com/heygen-com/hyperframes). Its source is in [`video`](video).

## Credits

- **Images** are generated with Google Flow, including the street scenes in the film. They are not photographs.
- **Sounds** by davidbain, kalisemorrison, elliotlp and Masgame are CC0 from Freesound. The rest, music included, is synthesised.
- **Fonts** are Momo Trust Sans, Momo Signature and Google Sans Code, all OFL-1.1.
- **Ideas** came from [MoMo](https://www.momo.vn/tai-app) (pricing), [HeyGen](https://www.heygen.com/blog/how-to-edit-ai-videos-faster-with-ai-studio), HyperFrames Studio and [OpenCut](https://github.com/OpenCut-app/OpenCut) (editor), [Grok Bot](https://docs.x.ai/grok-bot/bots) (agents), [Claude Code](https://code.claude.com/docs/en/desktop) and [Codex](https://developers.openai.com/codex/app/review) (coding agent), and launch films by Claude and Zerion. Giấy UI is not affiliated with any of them, and its pages use none of their code or assets.

## License

[MIT](LICENSE). Paper Shaders is Apache-2.0 and Mediabunny is MPL-2.0. The other libraries are MIT.

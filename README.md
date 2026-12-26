# Giấy UI

**English** | [Tiếng Việt](README.vi.md)

Open-source Vietnamese web UI. White pages, one gradient sky, and everything else is paper.

[![Giấy UI launch film: a sheet of paper reading Giấy UI in front of a gradient sky](docs/giay-ui.jpg)](docs/giay-ui.mp4)

Click the image for the launch film (16 seconds, with sound).

## Run it

```bash
pnpm install
pnpm dev
```

## Pages

| Page | Path | Description | Sample data |
| --- | --- | --- | --- |
| Pricing | `/` | Say how many shops you have, and the plan, price and bill follow. | [`plans.ts`](src/pages/pricing/plans.ts) |
| Video editor | `/dung-phim/` | Cut, caption and export MP4 in the browser. Nothing is uploaded. | [`library.ts`](src/pages/editor/library.ts) |
| AI agents | `/tro-ly/` | Chat with a team of assistants and approve their work. Scripted demo, no AI connected. | [`sample.ts`](src/pages/agent/sample.ts), [`script.ts`](src/pages/agent/script.ts) |
| Coding agent | `/viet-ma/` | Give an agent coding tasks, comment on its diffs, then commit and merge. The agent is scripted; files, tests, preview and terminal run for real in the browser. PRs stay on the page. | [`sample.ts`](src/pages/coder/sample.ts), [`script.ts`](src/pages/coder/script.ts) |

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

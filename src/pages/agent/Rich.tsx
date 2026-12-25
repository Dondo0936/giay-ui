import { Fragment, type ReactNode } from 'react';
import { get, plain, type Bot, type Source } from './hoi';
import { Face } from './Mask';
import { openChat } from './play';
import { Peek } from './popups';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type Props = { text: string; live?: boolean; sources?: Source[] };

/** Chữ của trợ lý: **đậm**, `mã`, @tên, [1] nguồn và gạch đầu dòng. Đang viết thì từng từ hiện dần. */
export function Rich({ text, live, sources }: Props) {
  const bots = get().bots;
  const names = bots.map((bot) => escape(bot.name)).sort((a, b) => b.length - a.length);
  const token = new RegExp(`(\\*\\*[^*]+\\*\\*|\`[^\`]+\`|\\[\\d\\]|@(?:${names.join('|')})(?!\\p{L}))`, 'u');
  // Đang viết dở chữ đậm thì đóng tạm lại, để dấu sao không lộ ra
  const whole = live && (text.split('**').length - 1) % 2 ? `${text}**` : text;

  const words = (piece: string): ReactNode =>
    live
      ? piece.split(/(?<=\s)/).map((word, i) => (
          <span key={i} className="tu-moi">
            {word}
          </span>
        ))
      : piece;

  const inline = (line: string) =>
    line.split(token).map((piece, i) => {
      if (piece.startsWith('**') && piece.length > 4) return <strong key={i}>{words(piece.slice(2, -2))}</strong>;
      if (piece.startsWith('`')) return <code key={i}>{piece.slice(1, -1)}</code>;
      if (/^\[\d\]$/.test(piece))
        return <Cite key={i} number={Number(piece[1])} source={sources?.[Number(piece[1]) - 1]} />;
      const bot = piece.startsWith('@') && bots.find((one) => one.name === piece.slice(1));
      if (bot) return <Mention key={i} bot={bot} />;
      return <Fragment key={i}>{words(piece)}</Fragment>;
    });

  const blocks: ReactNode[] = [];
  let bullets: ReactNode[] = [];
  const flush = () => {
    if (bullets.length) blocks.push(<ul key={blocks.length}>{bullets}</ul>);
    bullets = [];
  };
  for (const line of whole.split('\n')) {
    if (line.startsWith('- ')) bullets.push(<li key={bullets.length}>{inline(line.slice(2))}</li>);
    else {
      flush();
      if (line.trim()) blocks.push(<p key={blocks.length}>{inline(line)}</p>);
    }
  }
  flush();
  return <div className="chu">{blocks}</div>;
}

function Mention({ bot }: { bot: Bot }) {
  return (
    <button type="button" className="nhac" onClick={() => openChat(bot.id)}>
      <Face bot={bot} size={18} still />
      {bot.name}
    </button>
  );
}

export function Cite({ number, source }: { number: number; source?: Source }) {
  if (!source) return <sup className="nguon">{number}</sup>;
  return (
    <Peek label={`Nguồn ${number}: ${source.title}`} className="nguon" trigger={number}>
      <b>{source.title}</b>
      <span>{source.site}</span>
      <span>{source.at}</span>
    </Peek>
  );
}

/** Tô phần chữ trùng với từ đang tìm. */
export function Mark({ text, query }: { text: string; query: string }) {
  const at = query ? plain(text).indexOf(plain(query)) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

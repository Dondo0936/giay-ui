import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useStickToBottom } from 'use-stick-to-bottom';
import caPhe from '../../assets/dan/ca-phe.webp';
import denLong from '../../assets/dan/den-long.webp';
import hoaSen from '../../assets/dan/hoa-sen.webp';
import matTroi from '../../assets/dan/mat-troi.webp';
import toPho from '../../assets/dan/to-pho.webp';
import {
  botOf,
  clock,
  dayName,
  jobOf,
  patchBot,
  patchMessage,
  type Bot,
  type Message,
  type Part,
  type Step,
} from './hoi';
import * as Icon from './icons';
import { CardView, DocRow, moodText } from './Cards';
import { Face } from './Mask';
import { again, isBusy, redoOf, resend, send } from './play';
import { Tool, type Item } from './popups';
import { Rich } from './Rich';
import { useBotItems } from './Roster';

const STICKERS: Record<string, { name: string; image: string }> = {
  sun: { name: 'Mặt trời', image: matTroi },
  lotus: { name: 'Hoa sen', image: hoaSen },
  coffee: { name: 'Cà phê', image: caPhe },
  pho: { name: 'Tô phở', image: toPho },
  lamp: { name: 'Đèn lồng', image: denLong },
};

type HeadProps = {
  bot: Bot;
  panel: boolean;
  onBack: () => void;
  onCall: () => void;
  onPanel: () => void;
  onComputer: () => void;
};

export function ChatHead({ bot, panel, onBack, onCall, onPanel, onComputer }: HeadProps) {
  const items = useBotItems(bot);
  return (
    <header className="khung__dau">
      <button type="button" className="cong-cu khung__ve" aria-label="Về danh sách" onClick={onBack}>
        <Icon.Back />
      </button>
      <button type="button" className="khung__ai" aria-expanded={panel} onClick={onPanel}>
        <Face bot={bot} size={40} />
        <span>
          <h2>{bot.name}</h2>
          <small data-mood={bot.mood}>
            {bot.members
              ? bot.members
                  .map((id) => botOf(id)?.name)
                  .filter(Boolean)
                  .join(', ')
              : moodText(bot)}
          </small>
        </span>
      </button>
      {!bot.members && (
        <>
          <Tool label={`Gọi cho ${bot.name}`} side="bottom" icon={<Icon.Phone />} onClick={onCall} />
          <Tool label={`Máy của ${bot.name}`} side="bottom" icon={<Icon.Screen />} onClick={onComputer} />
        </>
      )}
      <Tool
        label={panel ? 'Đóng ngăn bên' : 'Mở ngăn bên'}
        keys="⌘B"
        side="bottom"
        icon={<Icon.Panel />}
        pressed={panel}
        onClick={onPanel}
      />
      <Tool label="Tùy chọn" side="bottom" icon={<Icon.More />} items={items as Item[]} />
    </header>
  );
}

type TalkProps = { bot: Bot; onReply: (message: Message) => void };

export function Talk({ bot, onReply }: TalkProps) {
  const { scrollRef, contentRef, isAtBottom, scrollToBottom } = useStickToBottom({
    initial: 'instant',
    resize: 'smooth',
  });
  const [ready, setReady] = useState(!!bot.seen);

  // Lần đầu mở một trợ lý thì có khung chờ, như lúc tải tin nhắn cũ về
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => {
      setReady(true);
      patchBot(bot.id, { seen: true });
    }, 520);
    return () => clearTimeout(timer);
  }, [ready, bot.id]);

  // Vừa gửi tin thì về cuối, dù đang đọc lại ở trên
  const sent = bot.messages.filter((one) => one.from === 'me').length;
  const before = useRef(sent);
  useEffect(() => {
    if (sent > before.current) void scrollToBottom();
    before.current = sent;
  }, [sent, scrollToBottom]);

  // Cuống phiếu rời ra làm khung chat ngắn lại, thư viện tưởng bạn cuộn lên nên thôi chạy theo.
  // Đang ở cuối mà có phần mới thì xuống theo.
  const parts = bot.messages.reduce((sum, one) => sum + one.parts.length, 0);
  const shown = useRef(parts);
  useEffect(() => {
    if (parts > shown.current && isAtBottom) void scrollToBottom();
    shown.current = parts;
  }, [parts, isAtBottom, scrollToBottom]);

  if (!ready) return <Skeleton />;

  const last = bot.messages.findLast((one) => one.from !== 'note' && one.from !== 'me' && one.parts.length);
  const said = bot.messages.filter((one) => one.state !== 'queued');
  const queued = bot.messages.filter((one) => one.state === 'queued');
  const row = (message: Message, i: number, all: Message[]) => {
    const before = all[i - 1];
    const newDay =
      message.state !== 'queued' &&
      (!before || new Date(before.at).toDateString() !== new Date(message.at).toDateString());
    return (
      <div key={message.id} className="luot" data-near={(!newDay && before?.from === message.from) || undefined}>
        {newDay && <p className="ngay">{`${dayName(message.at)}, ${clock(message.at)}`}</p>}
        <Bubble
          chat={bot}
          message={message}
          last={message === last && !isBusy(bot) && bot.mood !== 'wait'}
          onReply={onReply}
        />
      </div>
    );
  };

  return (
    <div className="khung__giua">
      <div className="khung__cuon" ref={scrollRef}>
        <div className="khung__trong" ref={contentRef}>
          {bot.messages.length === 0 && bot.mood === 'idle' ? (
            <div className="trong">
              <Face bot={bot} size={112} />
              <h3>{bot.name}</h3>
              <p>{jobOf(bot)}</p>
            </div>
          ) : (
            <div role="log" aria-label={`Tin nhắn với ${bot.name}`} aria-busy={isBusy(bot)}>
              {said.map(row)}
              {bot.mood === 'think' && <Thinking bot={bot} />}
              {queued.map(row)}
            </div>
          )}
          {bot.suggests.length > 0 && !isBusy(bot) && bot.mood !== 'wait' && (
            <div className="goi-y" role="group" aria-label="Gợi ý">
              {bot.suggests.map((text, i) => (
                <button
                  key={text}
                  type="button"
                  className="nut"
                  style={{ animationDelay: `${i * 60}ms` }}
                  onClick={() => send(bot.id, text)}
                >
                  {text}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        className="xuong"
        aria-label="Xuống tin mới nhất"
        data-on={!isAtBottom || undefined}
        inert={isAtBottom}
        onClick={() => void scrollToBottom()}
      >
        <Icon.ArrowDown />
      </button>
    </div>
  );
}

function Thinking({ bot }: { bot: Bot }) {
  // Trong nhóm, người đang nghĩ là người của tin cuối
  const who = bot.members ? botOf(bot.messages.findLast((one) => bot.members!.includes(one.from))?.from ?? '') : bot;
  return (
    <div className="tin nghi" role="status">
      <Face bot={who ? { ...who, mood: 'think' } : bot} size={32} />
      <p>{bot.doing}</p>
    </div>
  );
}

type BubbleProps = { chat: Bot; message: Message; last: boolean; onReply: (message: Message) => void };

const Bubble = memo(function Bubble({ chat, message, last, onReply }: BubbleProps) {
  if (message.from === 'note') return <p className="ghi-chu">{textOf(message)}</p>;
  // Tin chưa có chữ nào thì để dòng "đang nghĩ" nói thay
  if (!message.parts.length && !message.files) return null;
  const mine = message.from === 'me';
  const who = mine ? undefined : botOf(message.from);
  const sender = !mine && message.from !== chat.id;
  const card = message.parts.find((part) => part.kind === 'card' && part.card.kind === 'prices');
  const sources = card?.kind === 'card' && card.card.kind === 'prices' ? card.card.sources : undefined;

  const body = (
    <>
      {message.reply && (
        <blockquote>
          <b>{message.reply.from}</b>
          {message.reply.text}
        </blockquote>
      )}
      {message.files && (
        <div className="cac-tep">
          {message.files.map((doc) => (
            <DocRow key={doc.id} doc={doc} />
          ))}
        </div>
      )}
      {message.parts.map((part, i) => (
        <PartView key={i} chat={chat} part={part} sources={sources} />
      ))}
    </>
  );

  return (
    <article
      id={message.id}
      className="tin"
      data-mine={mine || undefined}
      data-state={message.state}
      tabIndex={-1}
      aria-label={mine ? 'Bạn' : who?.name}
    >
      {!mine && (who ? <Face bot={who} size={32} still={!last} /> : <span className="mat" />)}
      <div className="tin__than">
        {sender && <p className="tin__ai">{who?.name ?? 'Đã rời nhóm'}</p>}
        {mine ? <div className="to-nho">{body}</div> : body}
        {message.sticker && (
          <button
            type="button"
            className="nhan-dan"
            aria-label={`Gỡ hình dán ${STICKERS[message.sticker].name}`}
            onClick={() => patchMessage(chat.id, message.id, (one) => ({ ...one, sticker: undefined }))}
          >
            <img src={STICKERS[message.sticker].image} alt="" />
          </button>
        )}
        {message.state === 'queued' && <p className="tin__luu-y">Sẽ gửi khi {chat.name} xong việc</p>}
        {message.state === 'failed' && (
          <button type="button" className="tin__loi" onClick={() => resend(chat.id, message.id)}>
            <Icon.Alert />
            Chưa gửi được. Gửi lại
          </button>
        )}
        {!message.state && <Actions chat={chat} message={message} last={last} onReply={onReply} />}
      </div>
    </article>
  );
});

export const textOf = (message: Message) =>
  message.parts
    .map((part) => (part.kind === 'text' ? part.text : ''))
    .filter(Boolean)
    .join('\n');

function Actions({ chat, message, last, onReply }: BubbleProps) {
  const text = textOf(message).replaceAll('**', '');
  const asked = last ? redoOf(chat) : undefined;
  const stick = (id: string) => patchMessage(chat.id, message.id, (one) => ({ ...one, sticker: id }));
  return (
    <div className="tin__nut" data-last={last || undefined}>
      {text && (
        <Tool
          label="Chép"
          side="bottom"
          icon={<Icon.Copy />}
          onClick={() =>
            void navigator.clipboard.writeText(text).then(
              () => toast('Đã chép'),
              () => toast('Trình duyệt không cho chép. Bạn bôi đen rồi chép tay giúp nhé.'),
            )
          }
        />
      )}
      <Tool label="Trả lời" side="bottom" icon={<Icon.Reply />} onClick={() => onReply(message)} />
      <Tool
        label="Dán hình"
        side="bottom"
        icon={<Icon.Smile />}
        items={Object.entries(STICKERS).map(([id, one]) => ({
          label: one.name,
          icon: <img src={one.image} alt="" />,
          run: () => stick(id),
        }))}
      />
      {asked && <Tool label="Làm lại" side="bottom" icon={<Icon.Again />} onClick={() => again(chat.id, asked)} />}
    </div>
  );
}

function PartView({
  chat,
  part,
  sources,
}: {
  chat: Bot;
  part: Part;
  sources?: Parameters<typeof Rich>[0]['sources'];
}): ReactNode {
  if (part.kind === 'text') return <Rich text={part.text} live={part.live} sources={sources} />;
  if (part.kind === 'card') return <CardView chat={chat} card={part.card} />;
  return <Steps {...part} />;
}

/** Từng bước đang làm. Vòng nét đứt là đang làm, nét liền là xong. Làm hết thì gom lại thành một dòng. */
function Steps({ steps, took, stopped }: Extract<Part, { kind: 'steps' }>) {
  const [open, setOpen] = useState(false);
  const done = took !== undefined;
  const failed = steps.filter((one) => one.state === 'failed').length;
  return (
    <div className="viec" data-done={done || undefined}>
      {done && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {stopped ? `Dừng ở bước ${steps.length}` : `Làm ${steps.length} bước trong ${took} giây`}
          {failed > 0 && !stopped && `, bỏ qua ${failed}`}
          <Icon.Down />
        </button>
      )}
      <div className="viec__gap" data-open={!done || open || undefined} inert={done && !open}>
        <ol>
          {steps.map((step) => (
            <StepRow key={step.id} step={step} />
          ))}
        </ol>
      </div>
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  const Shape = Icon.STEP[step.icon];
  return (
    <li data-state={step.state}>
      <svg className="vong" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" pathLength="24" />
        <path d={step.state === 'failed' ? 'm9 9 6 6m0-6-6 6' : 'm8 12.3 2.8 2.8 5.2-5.8'} pathLength="1" />
      </svg>
      <span>
        <Shape />
        {step.text}
        {step.detail && step.state !== 'now' && <small>{step.detail}</small>}
      </span>
      <span className="an">{{ now: 'đang làm', done: 'xong', failed: 'không được' }[step.state]}</span>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="khung__giua" role="status" aria-label="Đang tải tin nhắn">
      <div className="khung__trong cho">
        <i style={{ width: '46%' }} data-mine />
        <i style={{ width: '88%' }} />
        <i style={{ width: '71%' }} />
        <i style={{ width: '32%' }} data-mine />
        <i style={{ width: '79%' }} />
      </div>
    </div>
  );
}

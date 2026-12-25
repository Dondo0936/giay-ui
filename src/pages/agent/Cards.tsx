import NumberFlow from '@number-flow/react';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  dong,
  length,
  newId,
  patchBot,
  patchCard,
  plain,
  set,
  sumOf,
  useBot,
  useHoi,
  type Bot,
  type Card,
  type Line,
  type Verdict,
} from './hoi';
import * as Icon from './icons';
import { Face, Mask } from './Mask';
import { openChat, settle } from './play';
import { useShow } from './popups';
import { Cite } from './Rich';
import { appOf } from './sample';
import { BIG, BIG_RULE } from './script';

type Of<K extends Card['kind']> = { chat: Bot; card: Extract<Card, { kind: K }> };

export function CardView({ chat, card }: { chat: Bot; card: Card }) {
  switch (card.kind) {
    case 'order':
      return <Order chat={chat} card={card} />;
    case 'letter':
      return <Letter chat={chat} card={card} />;
    case 'connect':
      return <Connect chat={chat} card={card} />;
    case 'takeover':
      return <Takeover chat={chat} card={card} />;
    case 'question':
      return <Question chat={chat} card={card} />;
    case 'skill':
      return <SkillCard chat={chat} card={card} />;
    case 'receipt':
      return <Bill card={card} />;
    case 'chart':
      return <Chart card={card} />;
    case 'prices':
      return <Prices card={card} />;
    case 'file':
      return <DocRow doc={card.doc} />;
    case 'hand':
      return (
        <ul className="giao">
          {card.tasks.map((task) => (
            <Task key={task.bot} {...task} />
          ))}
        </ul>
      );
    case 'call':
      return <CallCard card={card} />;
  }
}

/* Tờ phiếu có cuống xé. Nút nằm trên cuống: trả lời xong là cuống rời ra, không ai bấm nhầm lần nữa. */

type SlipProps = {
  state: Verdict;
  label: string;
  stamps: [yes: string, no: string];
  stub: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Trả lời xong thì nút vừa bấm mất đi, nên chuyển tiêu điểm lên tấm phiếu để người dùng bàn phím không bị lạc. */
function useAnswered<T extends HTMLElement>(state: string) {
  const box = useRef<T>(null);
  useLayoutEffect(() => {
    if (state !== 'open' && box.current!.contains(document.activeElement)) box.current!.focus({ preventScroll: true });
  }, [state]);
  return box;
}

function Slip({ state, label, stamps, stub, children, className = '' }: SlipProps) {
  const [torn, setTorn] = useState(state !== 'open');
  const slip = useAnswered<HTMLElement>(state);
  return (
    <section ref={slip} tabIndex={-1} className={`phieu ${className}`} data-state={state} aria-label={label}>
      <div className="phieu__than">
        {state !== 'open' && (
          <p className="moc" data-state={state}>
            {state === 'yes' ? stamps[0] : state === 'no' ? stamps[1] : 'Hết hạn'}
          </p>
        )}
        {children}
      </div>
      {!torn && (
        <div className="phieu__bao">
          <div
            className="phieu__cuong"
            inert={state !== 'open'}
            onAnimationEnd={(event) => event.animationName === 'xe-cuong' && setTorn(true)}
          >
            {stub}
          </div>
        </div>
      )}
    </section>
  );
}

function Order({ chat, card }: Of<'order'>) {
  const { lines } = card;
  const open = card.state === 'open';
  const sum = sumOf(lines);
  const change = (id: string, count: number) =>
    patchCard(chat.id, card.id, { lines: lines.map((one) => (one.id === id ? { ...one, count } : one)) });
  const approve = (rule: boolean) => {
    const kept = lines.filter((one) => one.count > 0);
    if (rule) patchBot(chat.id, ({ rules }) => ({ rules: [...new Set([...rules, BIG_RULE])] }));
    settle(chat.id, card, 'yes', kept, { lines: kept, rule });
  };
  return (
    <Slip
      state={card.state}
      label={`Đơn đặt hàng ở ${card.to}`}
      stamps={['Đã duyệt', 'Không duyệt']}
      stub={
        <>
          <button type="button" className="nut nut--den" disabled={!sum} onClick={() => approve(false)}>
            Duyệt
          </button>
          <button type="button" className="nut" disabled={!sum || sum >= BIG} onClick={() => approve(true)}>
            Luôn duyệt dưới 6 triệu
          </button>
          <button type="button" className="nut nut--trong" onClick={() => settle(chat.id, card, 'no', false)}>
            Không duyệt
          </button>
        </>
      }
    >
      <header>
        <h3>{card.to}</h3>
        <p>Giao tới Quận 3 trước 6 giờ sáng mai</p>
      </header>
      <ul className="dong">
        {lines.map((line) => (
          <li key={line.id} data-off={!line.count || undefined}>
            <span>{line.name}</span>
            {open ? (
              <Count line={line} onChange={(count) => change(line.id, count)} />
            ) : (
              <span className="dong__so">{`${line.count} ${line.unit}`}</span>
            )}
            <span className="dong__tien">{dong(line.count * line.price)}</span>
          </li>
        ))}
      </ul>
      <p className="tong">
        <span>Tổng cộng</span>
        <NumberFlow value={sum} locales="vi-VN" suffix=" ₫" />
      </p>
      {card.rule && card.state === 'yes' && <p className="nho">Duyệt theo quy tắc dưới 6 triệu</p>}
    </Slip>
  );
}

function Count({ line, onChange }: { line: Line; onChange: (count: number) => void }) {
  return (
    <span className="dem" role="group" aria-label={`Số ${line.unit} ${line.name}`}>
      <button
        type="button"
        aria-label={`Bớt ${line.name}`}
        disabled={!line.count}
        onClick={() => onChange(line.count - 1)}
      >
        <Icon.Minus />
      </button>
      <input
        inputMode="numeric"
        aria-label={`${line.name}, ${line.unit}`}
        value={line.count}
        onChange={(event) => onChange(Math.min(999, Number(event.target.value.replace(/\D/g, ''))))}
      />
      <button
        type="button"
        aria-label={`Thêm ${line.name}`}
        disabled={line.count >= 999}
        onClick={() => onChange(line.count + 1)}
      >
        <Icon.Plus />
      </button>
    </span>
  );
}

function Letter({ chat, card }: Of<'letter'>) {
  const open = card.state === 'open';
  return (
    <Slip
      className="phieu--thu"
      state={card.state}
      label={`Thư gửi ${card.to}`}
      stamps={['Đã gửi', 'Giữ nháp']}
      stub={
        <>
          <button
            type="button"
            className="nut nut--den"
            disabled={!card.body.trim()}
            onClick={() => settle(chat.id, card, 'yes', card.body)}
          >
            Gửi thư
          </button>
          <button type="button" className="nut" onClick={() => settle(chat.id, card, 'no', false)}>
            Giữ làm nháp
          </button>
        </>
      }
    >
      <p className="thu__ai">
        <span>Gửi</span> {card.to}
      </p>
      <label className="thu__ai">
        <span>Tiêu đề</span>
        <textarea
          rows={1}
          value={card.subject}
          readOnly={!open}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
          }}
          onChange={(event) => patchCard(chat.id, card.id, { subject: event.target.value.replaceAll('\n', ' ') })}
        />
      </label>
      <textarea
        aria-label="Nội dung thư"
        value={card.body}
        readOnly={!open}
        onChange={(event) => patchCard(chat.id, card.id, { body: event.target.value })}
      />
    </Slip>
  );
}

/** Đường nối giữa mặt nạ và ứng dụng: nét đứt là chưa xong, nét liền là đã nối. */
export function Wire({ bot, app }: { bot?: Bot; app: string }) {
  const state = useHoi((now) => now.apps[app]);
  const main = useHoi((now) => now.bots.find((one) => one.main))!;
  return (
    <div className="day" data-state={state} aria-hidden="true">
      {bot ? (
        <Face bot={bot} size={52} />
      ) : (
        <Mask shape={main.shape} color={main.color} size={52} mood={state === 'on' ? 'done' : 'idle'} />
      )}
      <svg viewBox="0 0 80 24">
        <path d="M2 12h76" pathLength="96" />
        <g>
          <circle cx="40" cy="12" r="9" />
          <path d={state === 'failed' ? 'm37 9 6 6m0-6-6 6' : 'm35.8 12.3 2.9 2.9 5.4-6'} pathLength="1" />
        </g>
      </svg>
      <AppIcon id={app} size={48} />
    </div>
  );
}

export function AppIcon({ id, size = 36 }: { id: string; size?: number }) {
  const app = appOf(id);
  const Shape = Icon.APP[app.icon];
  return (
    <span className="ung-dung" style={{ '--co': `${size}px`, '--mau': app.color } as CSSProperties} aria-hidden="true">
      <Shape />
    </span>
  );
}

function Connect({ chat, card }: Of<'connect'>) {
  const show = useShow();
  const app = appOf(card.app);
  const state = useHoi((now) => now.apps[card.app]);
  return (
    <Slip
      className="phieu--noi"
      state={card.state}
      label={`Nối ${app.name}`}
      stamps={['Đã nối', 'Để sau']}
      stub={
        <>
          <button
            type="button"
            className="nut nut--den"
            disabled={state === 'linking'}
            onClick={() => show({ kind: 'apps', app: card.app, ask: true })}
          >
            {state === 'linking' ? 'Đang nối' : `Nối ${app.name}`}
          </button>
          <button type="button" className="nut nut--trong" onClick={() => settle(chat.id, card, 'no', false)}>
            Để sau
          </button>
        </>
      }
    >
      <Wire bot={chat} app={card.app} />
      <h3>{`${chat.name} cần vào ${app.name}`}</h3>
      <p>{app.what}. Bạn ngắt lúc nào cũng được.</p>
    </Slip>
  );
}

function Takeover({ chat, card }: Of<'takeover'>) {
  const show = useShow();
  return (
    <Slip
      state={card.state}
      label="Cần bạn nhập mã"
      stamps={['Đã nhập', 'Đã hủy']}
      stub={
        <>
          <button
            type="button"
            className="nut nut--den"
            onClick={() => show({ kind: 'computer', bot: chat.id, mode: 'code' })}
          >
            <Icon.Screen />
            {`Mở máy của ${chat.name}`}
          </button>
          <button type="button" className="nut nut--trong" onClick={() => settle(chat.id, card, 'no', false)}>
            Hủy đơn
          </button>
        </>
      }
    >
      <h3>Cần bạn nhập mã</h3>
      <p>{card.why}</p>
    </Slip>
  );
}

function Question({ chat, card }: Of<'question'>) {
  const open = card.state === 'open';
  const box = useAnswered<HTMLDivElement>(card.state);
  return (
    <div ref={box} tabIndex={-1} className="hoi-chon" role="group" aria-label={card.ask}>
      <p>{open ? card.ask : card.state === 'expired' ? 'Câu hỏi đã hết hạn' : 'Bạn đã chọn'}</p>
      <div>
        {(open ? card.options : [card.picked ?? '']).filter(Boolean).map((option) => (
          <button
            key={option}
            type="button"
            className="nut"
            disabled={!open}
            onClick={() => settle(chat.id, card, 'yes', option, { picked: option })}
          >
            {!open && <Icon.Check />}
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function SkillCard({ chat, card }: Of<'skill'>) {
  const { steps } = card;
  const name = card.name.trim();
  const open = card.state === 'open';
  // Trùng tên thì bản mới thay bản cũ
  const save = () => {
    set((now) => ({
      ...now,
      skills: [...now.skills.filter((one) => plain(one.name) !== plain(name)), { id: newId('ky-nang'), name, steps }],
    }));
    settle(chat.id, card, 'yes', true, { name });
  };
  return (
    <Slip
      state={card.state}
      label="Kỹ năng mới"
      stamps={['Đã nhớ', 'Đã bỏ']}
      stub={
        <>
          <button type="button" className="nut nut--den" disabled={!name || !steps.length} onClick={save}>
            Lưu kỹ năng
          </button>
          <button type="button" className="nut nut--trong" onClick={() => settle(chat.id, card, 'no', false)}>
            Bỏ
          </button>
        </>
      }
    >
      {open ? (
        <input
          className="ten-ky-nang"
          aria-label="Tên kỹ năng"
          value={card.name}
          onChange={(event) => patchCard(chat.id, card.id, { name: event.target.value })}
        />
      ) : (
        <h3>{card.name}</h3>
      )}
      <ol className="cac-buoc">
        {steps.map((step, i) => (
          <li key={`${i}-${step.key}`}>
            <span>{step.text}</span>
            {open && (
              <button
                type="button"
                aria-label={`Bỏ bước ${i + 1}`}
                onClick={() => patchCard(chat.id, card.id, { steps: steps.filter((_, at) => at !== i) })}
              >
                <Icon.Close />
              </button>
            )}
          </li>
        ))}
      </ol>
      {open && <p className="nho">{`Lần sau gõ / rồi chọn tên này, ${chat.name} sẽ làm lại đúng các bước trên.`}</p>}
    </Slip>
  );
}

function Bill({ card }: { card: Extract<Card, { kind: 'receipt' }> }) {
  return (
    <div className="bien-lai">
      <section aria-label={`Biên nhận ${card.code}`}>
        <h3>Vựa Bảy Hạnh</h3>
        <p>{`Đơn ${card.code}`}</p>
        <ul>
          {card.lines.map((line) => (
            <li key={line.id}>
              <span>{`${line.name} ${line.count} ${line.unit}`}</span>
              <i />
              <span>{dong(line.count * line.price)}</span>
            </li>
          ))}
        </ul>
        <p className="tong">
          <span>Trả khi nhận</span>
          <span>{dong(sumOf(card.lines))}</span>
        </p>
      </section>
    </div>
  );
}

function Chart({ card }: { card: Extract<Card, { kind: 'chart' }> }) {
  const [at, setAt] = useState(card.days.length - 1);
  const id = useId();
  const top = Math.max(...card.days.map((one) => one.value));
  const show = (value: number) => value.toLocaleString('vi-VN');
  return (
    <figure className="bieu-do" aria-labelledby={id}>
      <figcaption id={id}>{card.title}</figcaption>
      <div className="bieu-do__cot" onPointerLeave={() => setAt(card.days.length - 1)}>
        {card.days.map((one, i) => (
          <button
            key={one.day}
            type="button"
            data-on={i === at || undefined}
            aria-label={`${one.day}: ${show(one.value)} triệu`}
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
          >
            <b>{show(one.value)}</b>
            <i style={{ height: `${(one.value / top) * 100}%`, animationDelay: `${i * 45}ms` }} />
            <span>{one.day}</span>
          </button>
        ))}
      </div>
    </figure>
  );
}

function Prices({ card }: { card: Extract<Card, { kind: 'prices' }> }) {
  const least = Math.min(...card.rows.map((row) => row.price));
  return (
    <table className="gia">
      <caption>Giá bò tái, một ký</caption>
      <tbody>
        {card.rows.map((row) => (
          <tr key={row.place} data-best={row.price === least || undefined}>
            <th scope="row">
              {row.place} <Cite number={row.source} source={card.sources[row.source - 1]} />
              <small>{row.note}</small>
            </th>
            <td>
              {dong(row.price)}
              <small>{row.price === least ? 'Rẻ nhất' : `Hơn ${dong(row.price - least)}`}</small>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DocRow({ doc }: { doc: Extract<Card, { kind: 'file' }>['doc'] }) {
  const show = useShow();
  const Shape = Icon.DOC[doc.kind];
  const ext = doc.name.split('.').at(-1)!;
  return (
    <button type="button" className="tep" data-kind={doc.kind} onClick={() => show({ kind: 'doc', doc })}>
      {doc.kind === 'image' ? <img src={doc.content} alt="" /> : <Shape />}
      <span>
        {doc.name}
        <small>{doc.kind === 'table' ? 'Bảng tính' : doc.kind === 'image' ? 'Hình ảnh' : `Tệp ${ext}`}</small>
      </span>
    </button>
  );
}

export const moodText = (bot: Bot) =>
  bot.doing ??
  { idle: 'Đang rảnh', think: 'Đang nghĩ', work: 'Đang làm', wait: 'Chờ bạn', done: 'Vừa làm xong', sleep: 'Đang ngủ' }[
    bot.mood
  ];

function Task({ bot: id, text }: { bot: string; text: string }) {
  const bot = useBot(id);
  if (!bot) return null;
  return (
    <li>
      <button type="button" onClick={() => openChat(id)}>
        <Face bot={bot} size={32} />
        <span>
          <b>{bot.name}</b> {text}
          <small data-wait={bot.mood === 'wait' || undefined}>{moodText(bot)}</small>
        </span>
        <Icon.Next />
      </button>
    </li>
  );
}

function CallCard({ card }: { card: Extract<Card, { kind: 'call' }> }) {
  return (
    <details className="cuoc-goi">
      <summary>
        <Icon.Phone />
        {`Cuộc gọi ${length(card.seconds)}`}
        <Icon.Down />
      </summary>
      {card.lines.map((line, i) => (
        <p key={i} data-me={line.me || undefined}>
          {line.text}
        </p>
      ))}
    </details>
  );
}

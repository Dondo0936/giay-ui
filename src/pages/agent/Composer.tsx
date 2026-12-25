import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { get, length, plain, useHoi, type Attached, type Bot, type Message } from './hoi';
import * as Icon from './icons';
import { Face } from './Mask';
import { isBusy, release, send, stop } from './play';
import { Tool, useShow } from './popups';

/** Chữ viết dở của từng khung chat, để đi xem chỗ khác rồi quay lại vẫn còn. */
const drafts = new Map<string, string>();

const COMMANDS = [
  { name: 'dat-hang', text: 'Đặt hàng cho ngày mai', icon: <Icon.STEP.app /> },
  { name: 'so-gia', text: 'So giá bò tái tuần này', icon: <Icon.STEP.web /> },
  { name: 'chot-so', text: 'Chốt sổ hôm nay', icon: <Icon.STEP.sum /> },
  { name: 'tra-loi', text: 'Trả lời chị Hạnh giúp mình', icon: <Icon.STEP.mail /> },
  { name: 'giao-viec', text: 'Giao việc cho cả hội', icon: <Icon.People /> },
];

type Props = {
  bot: Bot;
  input: RefObject<HTMLTextAreaElement | null>;
  reply?: Message['reply'];
  onReply: (reply?: Message['reply']) => void;
  files: Attached[];
  onFiles: (change: (files: Attached[]) => Attached[]) => void;
  onAttach: () => void;
  onPaste: (files: File[]) => void;
  onCall: () => void;
};

export function Composer({ bot, input, reply, onReply, files, onFiles, onAttach, onPaste, onCall }: Props) {
  const show = useShow();
  const bots = useHoi((now) => now.bots);
  const skills = useHoi((now) => now.skills);
  const online = useHoi((now) => now.online);
  const [text, setText] = useState(drafts.get(bot.id) ?? '');
  const [hint, setHint] = useState<{ sign: '@' | '/'; query: string; from: number } | null>(null);
  const [active, setActive] = useState(0);
  const [talking, setTalking] = useState(false);
  const busy = isBusy(bot);
  const ready = (text.trim() || files.length > 0) && files.every((one) => one.ready);

  const write = (next: string) => {
    setText(next);
    drafts.set(bot.id, next);
  };

  useLayoutEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = 'auto';
    // Khung đang ẩn (điện thoại, ở danh sách) thì chưa đo được, để cao một dòng
    if (box.scrollHeight) box.style.height = `${Math.min(box.scrollHeight, 200)}px`;
  }, [text, input, talking]);

  // Gõ @ để nhắc một trợ lý, gõ / ở đầu để chọn việc có sẵn
  const look = () => {
    const box = input.current!;
    const before = box.value.slice(0, box.selectionStart);
    const at = before.match(/(?:^|\s)@([\p{L}\p{M}\d ]{0,20})$/u);
    // Vừa chọn xong một tên thì thôi, dù còn tên khác dài hơn
    const named = at?.[1].endsWith(' ') && bots.some((one) => plain(one.name) === plain(at[1].trimEnd()));
    // Việc có sẵn là của từng trợ lý, trong nhóm thì không có
    const slash = bot.members ? null : before.match(/^\/([\p{L}\p{M}\d-]*)$/u);
    const next = slash
      ? { sign: '/' as const, query: slash[1], from: 0 }
      : at && !named
        ? { sign: '@' as const, query: at[1], from: before.length - at[1].length - 1 }
        : null;
    setHint(next);
    if (next?.query !== hint?.query) setActive(0);
  };

  const options: { key: string; icon: ReactNode; label: string; note: string; put: string }[] = !hint
    ? []
    : hint.sign === '@'
      ? bots
          .filter((one) => one.id !== bot.id && !one.members && plain(one.name).startsWith(plain(hint.query)))
          .map((one) => ({
            key: one.id,
            icon: <Face bot={one} size={28} still />,
            label: one.name,
            note: one.job,
            put: `@${one.name} `,
          }))
      : [
          ...COMMANDS.map((one) => ({
            key: one.name,
            icon: one.icon,
            label: one.text,
            note: `/${one.name}`,
            put: one.text,
          })),
          ...skills.map((one) => ({
            key: one.id,
            icon: <Icon.Record />,
            label: one.name,
            note: `${one.steps.length} bước đã dạy`,
            put: one.name,
          })),
        ].filter((one) => plain(`${one.label} ${one.note}`).includes(plain(hint.query)));

  const choose = (put: string) => {
    const box = input.current!;
    const next = text.slice(0, hint!.from) + put + text.slice(box.selectionStart);
    const caret = hint!.from + put.length;
    write(next);
    setHint(null);
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(caret, caret);
    });
  };

  const submit = () => {
    if (!ready) return;
    send(bot.id, text.trim(), { files: files.map(({ ready: _, ...doc }) => doc), reply });
    write('');
    setHint(null);
    onFiles(() => []);
    onReply(undefined);
    input.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Bộ gõ tiếng Việt đang ghép chữ thì Enter là của bộ gõ
    if (event.nativeEvent.isComposing) return;
    if (options.length) {
      const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (move) {
        event.preventDefault();
        setActive((active + move + options.length) % options.length);
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        choose(options[active].put);
        return;
      }
      if (event.key === 'Escape') {
        event.stopPropagation();
        setHint(null);
        return;
      }
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const paste = (event: ClipboardEvent) => {
    if (!event.clipboardData.files.length) return;
    event.preventDefault();
    onPaste([...event.clipboardData.files]);
  };

  return (
    <div className="soan">
      {hint && options.length > 0 && (
        <ul
          className="chon-nhanh"
          role="listbox"
          id="chon-nhanh"
          aria-label={hint.sign === '@' ? 'Nhắc trợ lý' : 'Việc có sẵn'}
        >
          {options.map((one, i) => (
            <li
              key={one.key}
              id={`chon-nhanh-${i}`}
              role="option"
              aria-selected={i === active}
              ref={(node) => void (i === active && node?.scrollIntoView({ block: 'nearest' }))}
              onPointerMove={() => i !== active && setActive(i)}
              onPointerDown={(event) => {
                event.preventDefault();
                choose(one.put);
              }}
            >
              {one.icon}
              {one.label}
              <small>{one.note}</small>
            </li>
          ))}
        </ul>
      )}
      {!online && (
        <p className="mat-mang" role="status">
          <Icon.Alert />
          Mất mạng. Tin bạn viết sẽ tự gửi khi có mạng lại.
        </p>
      )}
      <div className="soan__o">
        {reply && (
          <p className="soan__dap">
            <Icon.Reply />
            <span>
              <b>{reply.from}</b> {reply.text}
            </span>
            <button type="button" aria-label="Bỏ trả lời" onClick={() => onReply(undefined)}>
              <Icon.Close />
            </button>
          </p>
        )}
        {files.length > 0 && (
          <ul className="soan__tep">
            {files.map((doc) => {
              const Shape = Icon.DOC[doc.kind];
              return (
                <li key={doc.id} data-ready={doc.ready || undefined}>
                  {doc.kind === 'image' && doc.ready ? <img src={doc.content} alt="" /> : <Shape />}
                  <span>{doc.name}</span>
                  <button
                    type="button"
                    aria-label={`Bỏ ${doc.name}`}
                    onClick={() => {
                      onFiles((all) => all.filter((one) => one.id !== doc.id));
                      release(doc);
                    }}
                  >
                    <Icon.Close />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {talking ? (
          <Dictation
            onCancel={() => {
              setTalking(false);
              requestAnimationFrame(() => input.current?.focus());
            }}
            onDone={(heard) => {
              write(text ? `${text.trimEnd()} ${heard}` : heard);
              setTalking(false);
              requestAnimationFrame(() => input.current?.focus());
            }}
          />
        ) : (
          <div className="soan__hang">
            <Tool
              label="Thêm vào tin"
              icon={<Icon.Plus />}
              items={[
                { label: 'Đính kèm tệp', icon: <Icon.Clip />, run: onAttach },
                {
                  label: 'Hẹn việc định kỳ',
                  icon: <Icon.Clock />,
                  disabled: !!bot.members,
                  run: () => show({ kind: 'routine', bot: bot.id }),
                },
                {
                  label: 'Dạy một việc mới',
                  icon: <Icon.Record />,
                  disabled: !!bot.members || busy || bot.mood === 'wait',
                  run: () => show({ kind: 'computer', bot: bot.id, mode: 'teach' }),
                },
                { label: 'Nối thêm ứng dụng', icon: <Icon.Plug />, run: () => show({ kind: 'apps' }) },
              ]}
            />
            <textarea
              ref={input}
              rows={1}
              value={text}
              placeholder={
                busy ? `Nhắn tiếp, ${bot.members ? 'cả nhóm' : bot.name} sẽ đọc khi xong` : `Nhắn cho ${bot.name}`
              }
              aria-label={`Nhắn cho ${bot.name}`}
              aria-expanded={options.length > 0}
              aria-controls="chon-nhanh"
              aria-activedescendant={options.length ? `chon-nhanh-${active}` : undefined}
              onChange={(event) => {
                write(event.target.value);
                look();
              }}
              onSelect={look}
              onBlur={() => setHint(null)}
              onKeyDown={onKeyDown}
              onPaste={paste}
            />
            <Tool label="Đọc cho máy viết" icon={<Icon.Mic />} onClick={() => setTalking(true)} />
            {busy && !ready ? (
              <Tool label="Dừng lại" keys="Esc" className="gui" icon={<Icon.Stop />} onClick={() => stop(bot.id)} />
            ) : ready || bot.members || files.length > 0 ? (
              <Tool label="Gửi" keys="↵" className="gui" disabled={!ready} icon={<Icon.ArrowUp />} onClick={submit} />
            ) : (
              <Tool label={`Gọi cho ${bot.name}`} className="gui" icon={<Icon.Phone />} onClick={onCall} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const HEARD = 'Đặt hàng cho ngày mai, nhớ lấy thêm rau thơm';

/** Đọc cho máy viết. Bản mẫu không mở micro, chỉ gõ ra một câu có sẵn để bạn xem lại trước khi gửi. */
function Dictation({ onCancel, onDone }: { onCancel: () => void; onDone: (text: string) => void }) {
  const [began] = useState(() => performance.now());
  const [now, setNow] = useState(began);
  const words = HEARD.split(' ');
  const seconds = (now - began) / 1000;
  const heard = words.slice(0, Math.floor(Math.max(0, seconds - 0.6) * 4)).join(' ');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current!.focus();
    const timer = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(timer);
  }, []);
  return (
    <div
      ref={box}
      className="ghi"
      role="group"
      aria-label="Đang nghe"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel();
        // Enter trên chính khung này là xong, còn trên nút thì để nút lo
        if (event.key !== 'Enter' || event.target !== box.current || !heard) return;
        event.preventDefault();
        onDone(heard);
      }}
    >
      <Tool label="Bỏ" keys="Esc" icon={<Icon.Close />} onClick={onCancel} />
      <span className="song" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${-i * 0.23}s` }} />
        ))}
      </span>
      <p aria-live="polite">{heard || 'Đang nghe'}</p>
      <span className="ghi__gio">{length(seconds)}</span>
      <button
        type="button"
        className="gui"
        aria-label="Xong, xem lại chữ"
        disabled={!heard}
        onClick={() => onDone(heard)}
      >
        <Icon.Check />
      </button>
    </div>
  );
}

export const nameOf = (id: string) => (id === 'me' ? 'Bạn' : (get().bots.find((bot) => bot.id === id)?.name ?? ''));

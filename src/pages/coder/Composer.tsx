import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { MenuList, Tool, type Item } from '../agent/popups';
import * as Icon from './icons';
import { READY } from './script';
import { plain, type Files, type Mode, type Model, type Pin } from './tho';

export const MODES: Record<Mode, string> = {
  ask: 'Hỏi trước khi sửa',
  edits: 'Tự sửa tệp',
  plan: 'Lên kế hoạch trước',
  auto: 'Tự làm hết',
};
const MODELS: Record<Model, string> = { master: 'Nghĩ kỹ', main: 'Cân bằng', junior: 'Nhanh' };

/** Máy có chuột thì coi như có bàn phím thật. Trên điện thoại không tự mở bàn phím ảo. */
const hasKeys = matchMedia('(hover: hover)').matches;

/** Chữ viết dở của từng việc, để đi xem chỗ khác rồi quay lại vẫn còn. */
const drafts = new Map<string, string>();

type Props = {
  /** Mã việc, hoặc 'moi' ở trang tạo việc. */
  id: string;
  project: string;
  files: Files;
  mode: Mode;
  model: Model;
  pins?: Pin[];
  /** Số nhận xét viết ở ngăn Thay đổi, sẽ gửi kèm tin này. */
  notes?: number;
  onNotes?: () => void;
  busy?: boolean;
  /** Phía trên đang có câu hỏi chờ trả lời. */
  asking?: boolean;
  placeholder: string;
  hint?: string;
  /** Chữ đưa vào ô nhắn từ bên ngoài, như khi quay lại một tin cũ. */
  given?: string;
  onGiven?: () => void;
  onMode: (mode: Mode) => void;
  onModel: (model: Model) => void;
  onPins: (pins: Pin[]) => void;
  onSend: (text: string, pins?: Pin[]) => void;
  onStop?: () => void;
};

export function Composer(props: Props) {
  const { id, project, files, mode, model, pins = [], notes = 0, busy, asking, placeholder, hint, given, onGiven } = props;
  const [text, setText] = useState(drafts.get(id) ?? '');
  const [menu, setMenu] = useState<{ sign: '@' | '/'; query: string; from: number }>();
  const [active, setActive] = useState(0);
  const input = useRef<HTMLTextAreaElement>(null);
  const ready = text.trim().length > 0 || (notes > 0 && !busy);

  const type = (next: string) => {
    setText(next);
    drafts.set(id, next);
  };

  useEffect(() => {
    if (hasKeys) input.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (given === undefined) return;
    // Đang gõ dở thì nối vào sau, không xóa mất
    type(given && text ? `${given}\n${text}` : given);
    onGiven?.();
    input.current?.focus();
  }, [given]);
  useLayoutEffect(() => {
    const box = input.current!;
    box.style.height = 'auto';
    if (box.scrollHeight) box.style.height = `${Math.min(box.scrollHeight, 240)}px`;
  }, [text]);

  // Gõ / ở đầu để chọn việc có sẵn, gõ @ để nhắc một tệp
  const look = () => {
    const box = input.current!;
    const before = box.value.slice(0, box.selectionStart);
    const slash = before.match(/^\/([\p{L}\p{M}\d-]*)$/u);
    const at = before.match(/(?:^|\s)@([\w./-]*)$/);
    const next = slash
      ? { sign: '/' as const, query: slash[1], from: 0 }
      : at
        ? { sign: '@' as const, query: at[1], from: before.length - at[1].length - 1 }
        : undefined;
    setMenu(next);
    if (next?.query !== menu?.query) setActive(0);
  };

  const options = !menu
    ? []
    : menu.sign === '@'
      ? Object.keys(files)
          .filter((path) => plain(path).includes(plain(menu.query)))
          .slice(0, 8)
          .map((path) => ({ key: path, icon: <Icon.File />, label: path, note: '', put: `@${path} ` }))
      : [
          ...READY.filter((one) => !one.project || one.project === project).map((one) => ({
            key: one.name,
            icon: <Icon.Pen />,
            label: one.text,
            note: `/${one.name}`,
            put: one.text,
          })),
          { key: 'test', icon: <Icon.Terminal />, label: 'Chạy test', note: '/test', put: '!pnpm test' },
        ].filter((one) => plain(`${one.label} ${one.note}`).includes(plain(menu.query)));

  const choose = (put: string) => {
    const box = input.current!;
    const next = text.slice(0, menu!.from) + put + text.slice(box.selectionStart);
    const caret = menu!.from + put.length;
    type(next);
    setMenu(undefined);
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(caret, caret);
    });
  };

  const submit = () => {
    if (!ready) return;
    props.onSend(text.trim(), pins.length ? pins : undefined);
    type('');
    setMenu(undefined);
    if (pins.length) props.onPins([]);
  };

  const nextMode = () => {
    const all = Object.keys(MODES) as Mode[];
    props.onMode(all[(all.indexOf(mode) + 1) % all.length]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Bộ gõ tiếng Việt đang ghép chữ thì Enter là của bộ gõ
    if (event.nativeEvent.isComposing) return;
    if (event.altKey && event.code === 'KeyM') {
      event.preventDefault();
      nextMode();
      return;
    }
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
        setMenu(undefined);
        return;
      }
    }
    if (event.key === 'Tab' && !event.shiftKey && hint && !text) {
      event.preventDefault();
      type(hint);
    } else if (event.key === 'Enter' && !event.shiftKey) {
      // Ô trống mà nhấn ⌘↵ là trả lời thứ đang hỏi ở trên
      if ((event.metaKey || event.ctrlKey) && !text.trim() && (asking || !ready)) return;
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="t-soan">
      {options.length > 0 && (
        <ul className="chon-nhanh" role="listbox" id="t-chon" aria-label={menu!.sign === '@' ? 'Tệp' : 'Việc có sẵn'}>
          {options.map((one, i) => (
            <li
              key={one.key}
              id={`t-chon-${i}`}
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
              {one.note && <small>{one.note}</small>}
            </li>
          ))}
        </ul>
      )}
      <div className="t-soan__o">
        {(pins.length > 0 || notes > 0) && (
          <ul className="t-soan__ghim">
            {notes > 0 && (
              <li>
                <button type="button" onClick={props.onNotes}>
                  <Icon.Diff />
                  {notes} nhận xét
                </button>
              </li>
            )}
            {pins.map((pin, i) => (
              <li key={i}>
                {pin.kind === 'file' ? <Icon.File /> : <Icon.Target />}
                <span>{pin.label}</span>
                <button type="button" aria-label={`Bỏ ${pin.label}`} onClick={() => props.onPins(pins.filter((_, n) => n !== i))}>
                  <Icon.Close />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="t-soan__chu">
          <textarea
            ref={input}
            rows={1}
            value={text}
            placeholder={hint ?? placeholder}
            aria-label="Nhắn cho Thợ"
            aria-expanded={options.length > 0}
            aria-controls="t-chon"
            aria-activedescendant={options.length ? `t-chon-${active}` : undefined}
            onChange={(event) => {
              type(event.target.value);
              look();
            }}
            onBlur={() => setMenu(undefined)}
            onKeyDown={onKeyDown}
          />
          {hint && !text && (
            <button
              type="button"
              className="t-soan__tab"
              aria-label={`Điền: ${hint}`}
              onClick={() => {
                type(hint);
                input.current?.focus();
              }}
            >
              <kbd>{hasKeys ? 'Tab' : 'Điền'}</kbd>
            </button>
          )}
          {busy && !ready ? (
            <Tool label="Dừng lại" keys="Esc" className="t-gui" icon={<Icon.Stop />} onClick={props.onStop} />
          ) : (
            <Tool label="Gửi" keys="↵" className="t-gui" disabled={!ready} icon={<Icon.ArrowUp />} onClick={submit} />
          )}
        </div>
      </div>
      <div className="t-soan__hang">
        <Choice label="Thợ được tự làm tới đâu" keys="⌥M" options={MODES} value={mode} onChange={props.onMode} />
        <Tool
          label="Thêm vào tin"
          icon={<Icon.Plus />}
          items={[
            { label: 'Nhắc một tệp', icon: <Icon.File />, run: () => insert('@') },
            { label: 'Chọn việc có sẵn', icon: <Icon.Pen />, disabled: !!text, run: () => insert('/') },
            { label: 'Tự chạy một lệnh', icon: <Icon.Terminal />, disabled: !!text, run: () => insert('!') },
          ]}
        />
        <Choice label="Thợ nghĩ kỹ tới đâu" options={MODELS} value={model} onChange={props.onModel} />
      </div>
    </div>
  );

  function insert(sign: string) {
    type(text && !text.endsWith(' ') ? `${text} ${sign}` : text + sign);
    // Chờ trình đơn trả tiêu điểm xong
    setTimeout(() => {
      const box = input.current!;
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
      look();
    }, 30);
  }
}

type ChoiceProps<T extends string> = {
  label: string;
  keys?: string;
  options: Record<T, string>;
  value: T;
  onChange: (next: T) => void;
};

/** Nút chọn một trong vài thứ, chữ trên nút là thứ đang chọn. */
export function Choice<T extends string>({ label, keys, options, value, onChange }: ChoiceProps<T>) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  const items = Object.entries<string>(options).map(
    ([key, name]): Item => ({
      label: name,
      icon: key === value ? <Icon.Check /> : <span className="hinh" />,
      run: () => onChange(key as T),
    }),
  );
  return (
    <>
      <button
        type="button"
        className="t-chon"
        aria-label={`${label}: ${options[value]}`}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        aria-keyshortcuts={keys && 'Alt+M'}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        <span>{options[value]}</span>
        <Icon.Down />
      </button>
      {anchor && <MenuList label={label} items={items} anchor={anchor} side="top-start" onClose={() => setAnchor(null)} />}
    </>
  );
}

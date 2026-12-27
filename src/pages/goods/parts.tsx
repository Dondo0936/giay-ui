import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingNode,
  FloatingPortal,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useFloatingNodeId,
  useFocus,
  useHover,
  useInteractions,
  useListNavigation,
  useRole,
} from '@floating-ui/react';
import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { toast, type ExternalToast } from 'sonner';
import { fold, has, MOST, num, readNumber, same } from './goods';
import { Photo, Question } from './icons';

const pictures = import.meta.glob<string>('../../assets/hang/*.webp', { eager: true, import: 'default', query: '?url' });

export const Picture = ({ image }: { image: string }) => (
  <span className="anh">
    {image ? <img src={pictures[`../../assets/hang/${image}.webp`] ?? image} alt="" draggable={false} /> : <Photo />}
  </span>
);

export function useMedia(query: string) {
  const listen = useCallback(
    (run: () => void) => {
      const media = matchMedia(query);
      media.addEventListener('change', run);
      return () => media.removeEventListener('change', run);
    },
    [query],
  );
  return useSyncExternalStore(listen, () => matchMedia(query).matches);
}

/** Dấu hỏi nhỏ cạnh tên ô. Chỉ gắn vào chỗ người mới bán hàng dễ không hiểu. */
export function Tip({ about, children }: { about: string; children: ReactNode }) {
  const nodeId = useFloatingNodeId();
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    nodeId,
    open,
    onOpenChange: setOpen,
    placement: 'top',
    middleware: [offset(6), flip(), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { delay: { open: 100, close: 60 } }),
    useFocus(context),
    useDismiss(context, { bubbles: false }),
    useRole(context, { role: 'tooltip' }),
  ]);
  return (
    <FloatingNode id={nodeId}>
      <button
        ref={refs.setReference}
        type="button"
        className="meo"
        aria-label={`Giải thích: ${about}`}
        {...getReferenceProps({
          onClick: () => setOpen(true),
          onKeyDown: (event) => {
            // Esc chỉ đóng lời giải thích, không đóng luôn cả phiếu
            if (event.key !== 'Escape' || !open) return;
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          },
        })}
      >
        <Question />
      </button>
      {open && (
        <FloatingPortal>
          <div ref={refs.setFloating} className="meo__chu" style={floatingStyles} {...getFloatingProps()}>
            {children}
          </div>
        </FloatingPortal>
      )}
    </FloatingNode>
  );
}

/** Phần gập lại được. Đóng thì vẫn giữ chỗ đang nhập, chỉ không bấm hay Tab vào được. */
export const Fold = ({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) => (
  <div className="gap" id={id} data-open={open || undefined} inert={!open}>
    <div>{children}</div>
  </div>
);

/** Nút thả ra một tấm nhỏ, tấm ở lại cho tới khi bấm ra ngoài. */
export function Drop({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  const nodeId = useFloatingNodeId();
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    nodeId,
    open,
    onOpenChange: setOpen,
    placement: 'bottom-end',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role: 'dialog' }),
  ]);
  return (
    <FloatingNode id={nodeId}>
      <button ref={refs.setReference} type="button" className="h-loc" {...getReferenceProps()}>
        {icon}
        {label}
      </button>
      {open && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false}>
            <div
              ref={refs.setFloating}
              className="thuc-don"
              style={floatingStyles}
              aria-label={label}
              {...getFloatingProps()}
            >
              {children}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </FloatingNode>
  );
}

/* Ô nhập. Lỗi chỉ hiện sau khi rời ô, hoặc sau khi đã bấm Lưu. */

let pressing = false;
const waiting: (() => void)[] = [];
const release = () =>
  setTimeout(() => {
    pressing = false;
    waiting.splice(0).forEach((run) => run());
  });
addEventListener('pointerdown', () => (pressing = true), true);
addEventListener('pointerup', release, true);
addEventListener('pointercancel', release, true);

/** Rời ô bằng một cú bấm thì đợi bấm xong mới đổi bố cục, kẻo nút bên dưới chạy khỏi con trỏ. */
export const afterPress = (run: () => void) => void (pressing ? waiting.push(run) : run());

/**
 * Gọi trước khi bỏ một dòng. Nút vừa bấm mất theo dòng đó thì tiêu điểm sang ô còn lại gần nhất, kẻo bàn phím bị lạc.
 * Mặc định tìm về phía sau, back thì tìm về phía trước.
 */
export function keepFocus(back = false) {
  const from = document.activeElement;
  const area = from?.closest('.h-phan > .gap, .h-phieu');
  if (!from || !area) return;
  // Máy chạm mà nhảy vào ô chữ thì bàn phím bật lên che mất phiếu
  const kind = matchMedia('(hover: none)').matches ? 'button' : 'button, input:not([type="file"]), select, textarea, [role="button"]';
  const boxes = [...area.querySelectorAll<HTMLElement>(kind)];
  const at = boxes.findIndex((one) => one === from);
  const before = boxes.slice(0, Math.max(at, 0)).reverse();
  const after = boxes.slice(at + 1);
  requestAnimationFrame(() => {
    if (from.isConnected) return;
    const next = (back ? [...before, ...after] : [...after, ...before]).find(
      (one) => one.isConnected && !one.closest('[inert]'),
    );
    (next ?? area.closest<HTMLElement>('.h-phieu'))?.focus({ preventScroll: true });
  });
}

let told: string | number | undefined;
type Show = (text: string, more?: ExternalToast) => string | number;
/**
 * Lời nhắn mới thay lời nhắn cũ. Không dùng lại id của Sonner: cái dùng lại nằm yên chỗ cũ, có khi khuất sau thông báo
 * khác, và mất luôn nếu cái cũ đang tan.
 */
export const tell = (show: Show, text: string, more?: ExternalToast) => {
  if (told !== undefined) toast.dismiss(told);
  told = show(text, more);
};

export const SAVE_KEYS = /Mac|iP/.test(navigator.platform) ? '⌘S' : 'Ctrl S';

export const FormContext = createContext<{ errorOf: (id: string) => string | undefined; leave: (id: string) => unknown }>({
  errorOf: () => undefined,
  leave: () => {},
});

function useBox(id: string) {
  const { errorOf, leave } = use(FormContext);
  const error = errorOf(id);
  return {
    error,
    props: {
      id,
      autoComplete: 'off',
      spellCheck: false,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${id}-loi` : undefined,
      onBlur: () => afterPress(() => leave(id)),
    },
  };
}

type FieldProps = { id: string; label: string; tip?: ReactNode; hint?: ReactNode; className?: string; children: ReactNode };

export function Field({ id, label, tip, hint, className = '', children }: FieldProps) {
  const { error } = useBox(id);
  return (
    <div className={`truong ${className}`}>
      <div className="truong__ten">
        <label htmlFor={id}>{label}</label>
        {tip && <Tip about={label}>{tip}</Tip>}
      </div>
      {children}
      <Below id={id}>{!error && hint}</Below>
    </div>
  );
}

/** Dòng dưới ô: lỗi nếu có, không thì lời nhắc. */
export function Below({ id, children }: { id: string; children?: ReactNode }) {
  const { error } = useBox(id);
  if (error) return <p className="loi" id={`${id}-loi`}>{error}</p>;
  return children ? <p className="h-nhac">{children}</p> : null;
}

type TextProps = {
  id: string;
  value: string;
  onChange: (next: string) => void;
  label?: string;
  placeholder?: string;
  numeric?: boolean;
};

export function Text({ id, value, onChange, label, placeholder, numeric }: TextProps) {
  const { props } = useBox(id);
  return (
    <input
      {...props}
      className="hop-chu"
      value={value}
      aria-label={label}
      placeholder={placeholder}
      inputMode={numeric ? 'numeric' : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

type NumProps = {
  id: string;
  value: number | null;
  onChange: (next: number | null) => void;
  /** Tiền và số đếm thì không có phần lẻ. */
  money?: boolean;
  whole?: boolean;
  onLeave?: () => void;
  unit?: string;
  label?: string;
  placeholder?: string;
};

const write = (value: number | null) => (has(value) ? num(value) : '');
const digits = (text: string) => text.replace(/\D/g, '');

/**
 * Ô số tự chấm hàng nghìn mà con trỏ không nhảy.
 * Gõ 85k hay dán cả dòng giá thì giữ nguyên chữ cho tới khi rời ô. Không đọc được thì chữ ở lại và ô báo lỗi.
 */
export function Num({ id, value, onChange, money, whole = money, onLeave, unit, label, placeholder }: NumProps) {
  const { props } = useBox(id);
  const box = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [focus, setFocus] = useState(false);
  /** Số chữ số đứng sau con trỏ trước khi chấm lại. */
  const after = useRef<number | null>(null);
  const odd = Number.isNaN(value);
  const text = typed !== null && (focus || odd) ? typed : write(value);

  useLayoutEffect(() => {
    if (after.current === null) return;
    let at = text.length;
    for (let left = after.current; left > 0 && at > 0; at--) if (/\d/.test(text[at - 1]!)) left--;
    box.current?.setSelectionRange(at, at);
    after.current = null;
  });

  const change = (raw: string, at: number, forward: boolean) => {
    let head = 0;
    while (head < text.length && text[head] === raw[head]) head++;
    let tail = 0;
    while (tail < Math.min(text.length, raw.length) - head && text.at(-1 - tail) === raw.at(-1 - tail)) tail++;
    const added = raw.slice(head, raw.length - tail);
    let next = raw;
    if (text === write(value) && !/\D/.test(added)) {
      // Xóa trúng dấu chấm thì xóa luôn chữ số cạnh nó, không thì phím xóa như bị kẹt
      if (!added && text.slice(head, text.length - tail) === '.')
        next = forward ? raw.slice(0, at) + raw.slice(at + 1) : raw.slice(0, at - 1) + raw.slice(at);
      next = next.replaceAll('.', '');
    }
    // Dài quá mức, như khi quét nhầm mã vạch vào ô giá, thì để nguyên và báo lỗi chứ không cắt thành số khác
    const neat = /^(\d*|[1-9]\d{0,2}(\.\d{3})+)$/.test(next) && Number(digits(next)) <= MOST;
    if (neat || next !== raw) after.current = digits(raw.slice(at)).length - (forward && digits(next) !== digits(raw) ? 1 : 0);
    setTyped(neat ? null : next);
    onChange(neat ? (next ? Number(digits(next)) : null) : readNumber(next, whole));
  };

  return (
    <span className="hop-so" style={unit ? ({ '--dai': Math.min(unit.length, 7) } as CSSProperties) : undefined}>
      <input
        {...props}
        ref={box}
        className="hop-chu"
        inputMode={money ? 'text' : whole ? 'numeric' : 'decimal'}
        value={text}
        aria-label={label}
        placeholder={placeholder}
        onChange={(event) => {
          const { value: raw, selectionStart } = event.target;
          const kind = 'inputType' in event.nativeEvent ? event.nativeEvent.inputType : '';
          change(raw, selectionStart ?? raw.length, kind === 'deleteContentForward');
        }}
        onFocus={() => {
          setFocus(true);
          if (!odd) setTyped(null);
        }}
        onBlur={() => {
          setFocus(false);
          onLeave?.();
          props.onBlur();
        }}
      />
      {unit && <i>{unit}</i>}
    </span>
  );
}

type SuggestProps = Omit<TextProps, 'numeric'> & {
  options: string[];
  /** Mở lên trên, cho ô nằm ngay trên hàng nút. */
  above?: boolean;
};

/** Ô chữ có gợi ý. Gõ không dấu vẫn tìm ra, gõ tên chưa có thì thành tên mới. */
export function Suggest({ id, value, onChange, options, label, placeholder, above }: SuggestProps) {
  const { props } = useBox(id);
  const nodeId = useFloatingNodeId();
  const list = useRef<(HTMLElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  /** Mới mở thì cho xem hết, bắt đầu gõ mới lọc. */
  const [typed, setTyped] = useState(false);
  const found = typed ? options.filter((one) => fold(one).includes(fold(value))) : options;
  const { refs, floatingStyles, context } = useFloating({
    nodeId,
    open: open && found.length > 0,
    onOpenChange: (next) => {
      setOpen(next);
      if (next) setTyped(false);
    },
    placement: above ? 'top-start' : 'bottom-start',
    middleware: [
      offset(4),
      flip(),
      size({
        padding: 8,
        apply: ({ elements, rects, availableHeight }) =>
          void Object.assign(elements.floating.style, {
            width: `${Math.max(200, rects.reference.width)}px`,
            maxHeight: `${Math.min(272, availableHeight)}px`,
          }),
      }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context, { toggle: false, keyboardHandlers: false }),
    useDismiss(context, { bubbles: false }),
    useRole(context, { role: 'listbox' }),
    useListNavigation(context, { listRef: list, activeIndex: active, onNavigate: setActive, virtual: true, loop: true }),
  ]);
  const pick = (one: string) => {
    onChange(one);
    setOpen(false);
    setActive(null);
  };
  return (
    <FloatingNode id={nodeId}>
      <input
        ref={refs.setReference}
        className="hop-chu"
        value={value}
        aria-label={label}
        aria-autocomplete="list"
        placeholder={placeholder}
        {...props}
        {...getReferenceProps({
          onChange: (event) => {
            onChange((event.target as HTMLInputElement).value);
            setTyped(true);
            setOpen(true);
            setActive(null);
          },
          onKeyDown: (event) => {
            if (event.key === 'Enter' && open && active !== null && found[active]) {
              event.preventDefault();
              pick(found[active]);
            }
            if (event.key === 'Escape' && open && found.length > 0) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            }
          },
          onBlur: () => {
            setOpen(false);
            const twin = options.find((one) => same(one, value));
            if (twin && twin !== value) onChange(twin);
            props.onBlur();
          },
        })}
      />
      {open && found.length > 0 && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            className="thuc-don goi-san"
            style={floatingStyles}
            {...getFloatingProps({ onMouseDown: (event) => event.preventDefault() })}
          >
            {found.map((one, i) => (
              <div
                key={one}
                ref={(node) => void (list.current[i] = node)}
                role="option"
                aria-selected={same(one, value)}
                data-active={active === i || undefined}
                {...getItemProps({ onClick: () => pick(one) })}
              >
                {one}
              </div>
            ))}
          </div>
        </FloatingPortal>
      )}
    </FloatingNode>
  );
}

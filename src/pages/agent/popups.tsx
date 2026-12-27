import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingNode,
  FloatingOverlay,
  FloatingPortal,
  offset,
  shift,
  size,
  useDelayGroup,
  useDismiss,
  useFloating,
  useFloatingNodeId,
  useFocus,
  useHover,
  useInteractions,
  useListNavigation,
  useRole,
  useTypeahead,
  type Placement,
} from '@floating-ui/react';
import { createContext, use, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Doc, Routine } from './hoi';
import { Close } from './icons';

/* Mỗi lúc chỉ có một hộp thoại. Chỗ nào trong trang cũng mở được bằng useShow(). */

export type Popup =
  | { kind: 'apps'; app?: string; ask?: boolean }
  | { kind: 'mask'; bot?: string }
  | { kind: 'group' }
  | { kind: 'routine'; bot: string; routine?: Routine }
  | { kind: 'doc'; doc: Doc }
  | { kind: 'computer'; bot: string; mode?: 'code' | 'teach' }
  | { kind: 'keys' };

export const PopupContext = createContext<(popup: Popup) => void>(() => {});
export const useShow = () => use(PopupContext);

type DialogProps = {
  title: string;
  onClose: () => void;
  className?: string;
  bare?: boolean;
  /** Đóng xong thì tiêu điểm về đâu. Không nói thì về nút đã mở hộp. */
  back?: RefObject<HTMLElement | null>;
  /** Mở ra thì tiêu điểm vào phần tử thứ mấy trong hộp. Không nói thì vào nút đóng. */
  first?: number;
  children: ReactNode;
};

/** Hộp thoại giữa màn hình. Trên điện thoại thành tấm giấy kéo từ dưới lên. */
export function Dialog({ title, onClose, className = '', bare, back, first, children }: DialogProps) {
  const nodeId = useFloatingNodeId();
  const { refs, context } = useFloating({ nodeId, open: true, onOpenChange: (open) => !open && onClose() });
  const { getFloatingProps } = useInteractions([
    // Bấm đúp vào nút mở hộp thì cú bấm thứ hai không được đóng hộp lại
    useDismiss(context, { outsidePressEvent: 'mousedown', outsidePress: (event) => event.detail < 2, bubbles: false }),
    useRole(context, { role: 'dialog' }),
  ]);
  return (
    <FloatingNode id={nodeId}>
      <FloatingPortal>
        <FloatingOverlay className="nen-mo" lockScroll>
          <FloatingFocusManager
            context={context}
            initialFocus={bare ? refs.floating : first}
            returnFocus={back ?? true}
          >
            <div ref={refs.setFloating} className={`hop ${className}`} aria-label={title} {...getFloatingProps()}>
              {!bare && (
                <header className="hop__dau">
                  <h2>{title}</h2>
                  <button type="button" className="cong-cu" aria-label="Đóng" onClick={onClose}>
                    <Close />
                  </button>
                </header>
              )}
              {children}
            </div>
          </FloatingFocusManager>
        </FloatingOverlay>
      </FloatingPortal>
    </FloatingNode>
  );
}

export type Item =
  { label: string; icon?: ReactNode; keys?: string; danger?: boolean; disabled?: boolean; run: () => void } | 'line';
export type Point = { x: number; y: number };

type MenuProps = { label: string; items: Item[]; anchor: Element | Point; side?: Placement; onClose: () => void };

/** Trình đơn thả xuống, hoặc bung ra ngay tại con trỏ khi bấm chuột phải. */
export function MenuList({ label, items, anchor, side = 'bottom-end', onClose }: MenuProps) {
  const nodeId = useFloatingNodeId();
  const [active, setActive] = useState<number | null>(null);
  const list = useRef<(HTMLElement | null)[]>([]);
  const real = items.filter((one) => one !== 'line');
  const names = useRef<string[]>([]);
  const at = anchor instanceof Element ? undefined : anchor;
  const { refs, floatingStyles, context } = useFloating({
    nodeId,
    open: true,
    onOpenChange: (open) => !open && onClose(),
    placement: at ? 'right-start' : side,
    middleware: [offset(at ? 2 : 6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
    elements: { reference: at ? null : (anchor as Element) },
  });
  useLayoutEffect(() => {
    names.current = real.map((one) => one.label);
  });
  const x = at?.x;
  const y = at?.y;
  useLayoutEffect(() => {
    if (x !== undefined) refs.setPositionReference({ getBoundingClientRect: () => new DOMRect(x, y, 0, 0) });
  }, [refs, x, y]);
  const { getFloatingProps, getItemProps } = useInteractions([
    useDismiss(context, { bubbles: false }),
    useRole(context, { role: 'menu' }),
    useListNavigation(context, { listRef: list, activeIndex: active, onNavigate: setActive, loop: true }),
    useTypeahead(context, { listRef: names, activeIndex: active, onMatch: setActive }),
  ]);
  let index = -1;
  return (
    <FloatingNode id={nodeId}>
      <FloatingPortal>
        <FloatingFocusManager context={context} modal={false}>
          <div
            ref={refs.setFloating}
            className="thuc-don"
            style={floatingStyles}
            aria-label={label}
            {...getFloatingProps()}
          >
            {items.map((item, i) => {
              if (item === 'line') return <hr key={i} />;
              const mine = ++index;
              return (
                <button
                  key={item.label}
                  ref={(node) => void (list.current[mine] = node)}
                  type="button"
                  role="menuitem"
                  tabIndex={active === mine ? 0 : -1}
                  disabled={item.disabled}
                  data-danger={item.danger || undefined}
                  {...getItemProps({
                    onClick: () => {
                      onClose();
                      item.run();
                    },
                  })}
                >
                  {item.icon}
                  {item.label}
                  {item.keys && <kbd>{item.keys}</kbd>}
                </button>
              );
            })}
          </div>
        </FloatingFocusManager>
      </FloatingPortal>
    </FloatingNode>
  );
}

/** Tên nút hiện ra khi rê chuột hoặc Tab tới. */
function useTip(side: Placement, off = false) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open: open && !off,
    onOpenChange: setOpen,
    placement: side,
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  const { delay } = useDelayGroup(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { delay, move: false, mouseOnly: true }),
    useFocus(context),
    useDismiss(context, { referencePress: true }),
    useRole(context, { role: 'label' }),
  ]);
  const show = (label: string, keys?: string) =>
    context.open && (
      <FloatingPortal>
        <div ref={refs.setFloating} className="ten" style={floatingStyles} {...getFloatingProps()}>
          {label}
          {keys && <kbd>{keys}</kbd>}
        </div>
      </FloatingPortal>
    );
  return { ref: refs.setReference, props: getReferenceProps, show };
}

type ToolProps = {
  label: string;
  keys?: string;
  icon: ReactNode;
  className?: string;
  pressed?: boolean;
  disabled?: boolean;
  side?: Placement;
  /** Có items thì bấm vào sẽ thả trình đơn. */
  items?: Item[];
  onClick?: () => void;
};

export function Tool({
  label,
  keys,
  icon,
  className = 'cong-cu',
  pressed,
  disabled,
  side = 'top',
  items,
  onClick,
}: ToolProps) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  const tip = useTip(side, anchor !== null);
  return (
    <>
      <button
        ref={tip.ref}
        type="button"
        className={className}
        aria-pressed={pressed}
        aria-haspopup={items && 'menu'}
        aria-expanded={items && anchor !== null}
        disabled={disabled}
        {...tip.props({
          onClick: (event) => {
            if (items) setAnchor(anchor && event.detail < 2 ? null : event.currentTarget);
            else onClick?.();
          },
        })}
        aria-label={label}
      >
        {icon}
      </button>
      {tip.show(label, keys)}
      {items && anchor && (
        <MenuList
          label={label}
          items={items}
          anchor={anchor}
          side={side.startsWith('top') ? 'top-start' : 'bottom-end'}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
}

/** Thẻ nhỏ nổi lên cạnh chữ: rê, chạm hoặc Tab tới đều mở. */
export function Peek({
  label,
  trigger,
  className,
  children,
}: {
  label: string;
  trigger: ReactNode;
  className: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'top',
    middleware: [
      offset(8),
      flip(),
      shift({ padding: 12 }),
      size({
        apply: ({ elements, availableWidth }) =>
          void (elements.floating.style.maxWidth = `${Math.min(280, availableWidth)}px`),
      }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { delay: { open: 120, close: 80 } }),
    useFocus(context),
    useDismiss(context),
    useRole(context, { role: 'tooltip' }),
  ]);
  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        className={className}
        aria-label={label}
        {...getReferenceProps({ onClick: () => setOpen(true) })}
      >
        {trigger}
      </button>
      {open && (
        <FloatingPortal>
          <div ref={refs.setFloating} className="the-nho" style={floatingStyles} {...getFloatingProps()}>
            {children}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

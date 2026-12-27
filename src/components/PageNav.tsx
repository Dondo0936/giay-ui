import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingPortal,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useListNavigation,
  useRole,
} from '@floating-ui/react';
import { useRef, useState, type MouseEvent } from 'react';
import './page-nav.css';

export type PageId = 'pricing' | 'editor' | 'agent' | 'coder' | 'goods';

type PageItem = {
  id: PageId;
  label: string;
  brand: string;
  path: string;
};

const BASE = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

export const PAGES: PageItem[] = [
  { id: 'pricing', label: 'Bảng giá', brand: 'Quầy', path: '' },
  { id: 'editor', label: 'Dựng phim', brand: 'Kéo', path: 'dung-phim/' },
  { id: 'agent', label: 'Trợ lý AI', brand: 'Hội', path: 'tro-ly/' },
  { id: 'coder', label: 'Viết mã', brand: 'Thợ', path: 'viet-ma/' },
  { id: 'goods', label: 'Hàng hóa', brand: 'Sạp', path: 'hang-hoa/' },
];

type Props = {
  current: PageId;
  /** Nhãn hiện trên nút mở trình đơn. Không truyền thì dùng tên thương hiệu của trang. */
  label?: string;
  /** 'menu' là nút thả trình đơn; 'bar' hiện hàng liên kết trên màn rộng và thu gọn dưới 680px. */
  variant?: 'menu' | 'bar';
};

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Bộ chuyển trang dùng chung cho 5 trang Giấy UI. */
export function PageNav({ current, label, variant = 'menu' }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const list = useRef<(HTMLElement | null)[]>([]);
  const activePage = PAGES.find((page) => page.id === current) ?? PAGES[0]!;
  const triggerText = label ?? (variant === 'bar' ? 'Các trang' : activePage.brand);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next) => {
      setOpen(next);
      if (!next) setActive(null);
    },
    placement: variant === 'bar' ? 'bottom-end' : 'bottom-start',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context),
    useDismiss(context, { bubbles: false }),
    useRole(context, { role: 'menu' }),
    useListNavigation(context, {
      listRef: list,
      activeIndex: active,
      onNavigate: setActive,
      loop: true,
      focusItemOnHover: false,
    }),
  ]);

  const trigger = (
    <button
      ref={refs.setReference}
      type="button"
      className={variant === 'bar' ? 'giay-nav__nut giay-nav__nut--bar' : 'giay-nav__nut'}
      {...getReferenceProps()}
    >
      <span>{triggerText}</span>
      <svg className="giay-nav__mui" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4.2 6.2 8 10l3.8-3.8" />
      </svg>
    </button>
  );

  const menu = open && (
    <FloatingPortal>
      <FloatingFocusManager context={context} modal={false}>
        <div
          ref={refs.setFloating}
          className="thuc-don giay-nav__menu"
          style={floatingStyles}
          aria-label="Các trang Giấy UI"
          {...getFloatingProps()}
        >
          {PAGES.map((page, index) => {
            const here = page.id === current;
            return (
              <a
                key={page.id}
                ref={(node) => void (list.current[index] = node)}
                href={`${BASE}${page.path}`}
                className="giay-nav__muc"
                role="menuitem"
                aria-current={here ? 'page' : undefined}
                tabIndex={active === index ? 0 : -1}
                {...getItemProps({
                  onClick: (event) => {
                    if (here && isPlainClick(event)) event.preventDefault();
                    setOpen(false);
                  },
                  onKeyDown: (event) => {
                    if (event.key === ' ') {
                      event.preventDefault();
                      event.currentTarget.click();
                    }
                  },
                })}
              >
                <span className="giay-nav__ten">{page.label}</span>
                <span className="giay-nav__hieu">{page.brand}</span>
                <svg className="giay-nav__dau" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m3.5 8.4 3 3 6-6.4" />
                </svg>
              </a>
            );
          })}
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );

  if (variant === 'bar') {
    return (
      <nav className="giay-nav giay-nav--bar" aria-label="Các trang Giấy UI">
        <ul className="giay-nav__hang">
          {PAGES.map((page) => {
            const here = page.id === current;
            return (
              <li key={page.id}>
                <a
                  href={`${BASE}${page.path}`}
                  className="giay-nav__link"
                  aria-current={here ? 'page' : undefined}
                  onClick={(event) => {
                    if (here && isPlainClick(event)) event.preventDefault();
                  }}
                >
                  {page.label}
                </a>
              </li>
            );
          })}
        </ul>
        {trigger}
        {menu}
      </nav>
    );
  }

  return (
    <>
      {trigger}
      {menu}
    </>
  );
}

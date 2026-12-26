import type { ReactNode } from 'react';

export {
  Alert,
  ArrowDown,
  ArrowUp,
  Again,
  Back,
  Bin,
  Check,
  Close,
  Copy,
  Down,
  Keys,
  More,
  Next,
  Panel,
  Pen,
  Pin,
  Plus,
  Screen,
  Search,
  Stop,
} from '../agent/icons';

const icon = (children: ReactNode) => () => (
  <svg className="hinh" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const Sidebar = icon(
  <>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <path d="M9.5 5v14" />
  </>,
);
export const File = icon(<path d="M6.5 3.5h7l4.5 4.5v12.5h-11.5v-17ZM13.5 3.5V8H18" />);
export const Terminal = icon(<path d="m5 7 5 5-5 5M12.5 17.5H19" />);
export const Target = icon(
  <path d="M10 20H6.5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2V10M12 12l8.5 3.2-3.6 1.7L15.2 20.5 12 12Z" />,
);
export const Archive = icon(<path d="M4 5h16v4H4zM5.5 9v10h13V9M10 13h4" />);
export const Undo = icon(<path d="M8.5 5 4.5 9l4 4M4.5 9h9a5.5 5.5 0 0 1 0 11H8" />);
export const Phone = icon(
  <>
    <rect x="7" y="3.5" width="10" height="17" rx="2.5" />
    <path d="M11 17.5h2" />
  </>,
);
export const Folder = icon(
  <path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4L11 8h8A1.5 1.5 0 0 1 20.5 9.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5V7Z" />,
);
export const Diff = icon(
  <>
    <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
    <path d="M12 7.5v5M9.5 10h5M9.5 16h5" />
  </>,
);
export const Pull = icon(
  <>
    <circle cx="7" cy="6" r="2.3" />
    <circle cx="7" cy="18" r="2.3" />
    <circle cx="17" cy="18" r="2.3" />
    <path d="M7 8.3v7.4M17 15.7V9a2.5 2.5 0 0 0-2.5-2.5H11M13.2 4 10.7 6.5 13.2 9" />
  </>,
);
export const Merged = icon(
  <>
    <circle cx="7" cy="6" r="2.3" />
    <circle cx="7" cy="18" r="2.3" />
    <circle cx="17" cy="13" r="2.3" />
    <path d="M7 8.3v7.4M7 8.3c0 3 3 4.7 7.7 4.7" />
  </>,
);
export const Rows = icon(<path d="M5 7h14M5 12h14M5 17h9" />);

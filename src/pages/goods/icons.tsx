import type { ReactNode } from 'react';

export { Alert, ArrowDown, ArrowUp, Bin, Check, Close, Copy, Down, More, Next, Back, Pen, Plus, Search } from '../agent/icons';

const icon = (children: ReactNode) => () => (
  <svg className="hinh" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const Question = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.7.4-1.1.8-1.1 1.6M12 16.4v.01" />
  </>,
);
export const Columns = icon(
  <>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <path d="M9.2 5v14M14.8 5v14" />
  </>,
);
export const Photo = icon(
  <>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <path d="m4 16.5 4.5-4.5 4 4 2.5-2.5 5 4.5M15.5 9.2v.01" />
  </>,
);
export const Stop = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m6.2 6.2 11.6 11.6" />
  </>,
);
export const Undo = icon(<path d="M8 5 4 9l4 4M4.5 9H14a5.5 5.5 0 0 1 0 11h-3" />);
export const Chevron = icon(<path d="m9.5 6 6 6-6 6" />);
export const Star = icon(<path d="m12 4.5 2.3 4.8 5.2.7-3.8 3.7.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10l5.2-.7L12 4.5Z" />);
export const Reload = icon(<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4L19.5 9M19.5 4.5V9H15" />);

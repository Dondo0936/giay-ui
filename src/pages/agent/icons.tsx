import type { ReactNode } from 'react';

const icon = (children: ReactNode) => () => (
  <svg className="hinh" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const Plus = icon(<path d="M12 5v14M5 12h14" />);
export const Minus = icon(<path d="M5 12h14" />);
export const Close = icon(<path d="m6 6 12 12M18 6 6 18" />);
export const Check = icon(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const Back = icon(<path d="m15 5-7 7 7 7" />);
export const Next = icon(<path d="m9 5 7 7-7 7" />);
export const Down = icon(<path d="m6 9 6 6 6-6" />);
export const ArrowDown = icon(<path d="M12 5v14m-6-6 6 6 6-6" />);
export const ArrowUp = icon(<path d="M12 19V5m-6 6 6-6 6 6" />);
export const Search = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </>,
);
export const More = icon(
  <>
    <circle className="dac" cx="5.5" cy="12" r="1.6" />
    <circle className="dac" cx="12" cy="12" r="1.6" />
    <circle className="dac" cx="18.5" cy="12" r="1.6" />
  </>,
);
export const Phone = icon(
  <path d="M7.2 4H5.4A1.9 1.9 0 0 0 3.5 6C4 13.8 10.2 20 18 20.5a1.9 1.9 0 0 0 2-1.9v-1.8a1.5 1.5 0 0 0-1.1-1.5l-2.7-.7a1.5 1.5 0 0 0-1.6.6l-.7 1a11 11 0 0 1-5.1-5.1l1-.7a1.5 1.5 0 0 0 .6-1.6l-.7-2.7A1.5 1.5 0 0 0 7.2 4Z" />,
);
export const Panel = icon(
  <>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <path d="M14.5 5v14" />
  </>,
);
export const Screen = icon(
  <>
    <rect x="3.5" y="4.5" width="17" height="11.5" rx="2" />
    <path d="M9 20h6m-3-4v4" />
  </>,
);
export const Mic = icon(
  <>
    <rect x="9" y="3.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />
  </>,
);
export const MicOff = icon(
  <>
    <path d="M15 10V6.5a3 3 0 0 0-5.8-1M9 9.5v2a3 3 0 0 0 4.5 2.6M5.5 11.5A6.5 6.5 0 0 0 16 16.6M18.5 11.5a6.4 6.4 0 0 1-.4 2.2M12 18v2.5M4.5 4l15 16" />
  </>,
);
export const Clip = icon(
  <path d="m19 11.5-7.3 7.3a4.6 4.6 0 0 1-6.5-6.5l7.6-7.6a3 3 0 0 1 4.3 4.3l-7.5 7.5a1.5 1.5 0 0 1-2.2-2.1l6.9-6.9" />,
);
export const Reply = icon(<path d="m9.5 6-5.5 5.5L9.5 17M4.5 11.5h9a6 6 0 0 1 6 6v1" />);
export const Copy = icon(
  <>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
    <path d="M15.5 5.5v-.2A1.8 1.8 0 0 0 13.7 3.5H5.3A1.8 1.8 0 0 0 3.5 5.3v8.4a1.8 1.8 0 0 0 1.8 1.8h.2" />
  </>,
);
export const Again = icon(<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4L19.5 9M19.5 4.5V9H15" />);
export const Smile = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 14a4.2 4.2 0 0 0 7 0M9 9.5v.5M15 9.5v.5" />
  </>,
);
export const Pin = icon(<path d="M9 4h6l-.7 6 3.2 3.5H6.5L9.7 10 9 4ZM12 13.5V20" />);
export const Pen = icon(
  <path d="m14.5 6 3.5 3.5M5 19l.8-3.8L15.5 5.5a1.7 1.7 0 0 1 2.4 0l.6.6a1.7 1.7 0 0 1 0 2.4L8.8 18.2 5 19Z" />,
);
export const Eye = icon(
  <>
    <path d="M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6Z" />
    <circle cx="12" cy="12" r="2.5" />
  </>,
);
export const EyeOff = icon(
  <path d="M9.5 6.4A9.3 9.3 0 0 1 12 6c5.8 0 9 6 9 6a15 15 0 0 1-2.6 3.3M6.2 8A14.7 14.7 0 0 0 3 12s3.2 6 9 6a9 9 0 0 0 4-.9M4.5 4.5l15 15" />,
);
export const Bin = icon(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12h9.4l.8-12M10.2 10.5v5M13.8 10.5v5" />);
export const Dot = icon(<circle className="dac" cx="12" cy="12" r="4.5" />);
export const Plug = icon(<path d="M9 3.5V8M15 3.5V8M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0V8ZM12 17v3.5" />);
export const Download = icon(<path d="M12 4v11m-5-5 5 5 5-5M5 19.5h14" />);
export const Play = icon(<path d="M8 5.5v13l10.5-6.5L8 5.5Z" />);
export const Stop = icon(<rect className="dac" x="7" y="7" width="10" height="10" rx="1.5" />);
export const Record = icon(
  <>
    <circle cx="12" cy="12" r="8" />
    <circle className="dac" cx="12" cy="12" r="3.5" />
  </>,
);
export const People = icon(
  <>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.2a5.5 5.5 0 0 1 3 4.8" />
  </>,
);
export const Keys = icon(
  <>
    <rect x="3" y="6.5" width="18" height="11" rx="2" />
    <path d="M7 10.5v.01M11 10.5v.01M15 10.5v.01M8 14h8" />
  </>,
);
export const Alert = icon(<path d="M12 8v5M12 16v.01M12 3.5 21 19H3L12 3.5Z" />);
export const Shrink = icon(<path d="M5 14h5v5M19 10h-5V5M10 14l-6 6M14 10l6-6" />);
export const Clock = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
);

/* Bước việc và tệp */
const Mail = icon(
  <>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
    <path d="m4 7.5 8 6 8-6" />
  </>,
);
const Calendar = icon(
  <>
    <rect x="4" y="5.5" width="16" height="14" rx="2" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </>,
);
const Grid = icon(
  <>
    <rect x="4" y="4.5" width="16" height="15" rx="1.5" />
    <path d="M4 9.5h16M4 14.5h16M10 4.5v15" />
  </>,
);
const Counter = icon(
  <path d="M4.5 10v9h15v-9M3.5 10l2-5.5h13l2 5.5a2.8 2.8 0 0 1-5.6 0 2.9 2.9 0 0 1-5.8 0 2.8 2.8 0 0 1-5.6 0Z" />,
);
const Sun = icon(
  <>
    <circle cx="12" cy="12" r="3.8" />
    <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" />
  </>,
);
const Globe = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c5 5 5 12 0 17-5-5-5-12 0-17Z" />
  </>,
);
const Sum = icon(<path d="M17.5 7V4.5h-11L12.5 12l-6 7.5h11V17" />);

export const STEP = {
  app: Counter,
  weather: Sun,
  write: Pen,
  computer: Screen,
  mail: Mail,
  calendar: Calendar,
  web: Globe,
  check: Check,
  sum: Sum,
};
export const DOC = {
  table: Grid,
  letter: Mail,
  image: icon(
    <>
      <rect x="4" y="4.5" width="16" height="15" rx="1.5" />
      <circle cx="9" cy="9.5" r="1.5" />
      <path d="m4.5 17 4.5-4 3 2.5 3.5-4 4 4" />
    </>,
  ),
  other: icon(<path d="M6.5 3.5h7l4.5 4.5v12.5h-11.5v-17ZM13.5 3.5V8H18" />),
};
export const APP: Record<string, () => ReactNode> = {
  counter: Counter,
  mail: Mail,
  calendar: Calendar,
  grid: Grid,
  sun: Sun,
  truck: icon(
    <>
      <path d="M3.5 6.5h10v10h-10zM13.5 10h3.7l3.3 3.2v3.3h-7" />
      <circle cx="7.5" cy="17" r="1.8" fill="var(--nen-hinh, #fff)" />
      <circle cx="16.5" cy="17" r="1.8" fill="var(--nen-hinh, #fff)" />
    </>,
  ),
  flag: icon(<path d="M5.5 20.5v-16h12l-2.5 4 2.5 4h-12" />),
  bubble: icon(<path d="M4 5.5h16v11h-8.5L7 20v-3.5H4z" />),
  bank: icon(<path d="M4 9.5 12 4.5l8 5H4ZM6.5 10v7M10.2 10v7M13.8 10v7M17.5 10v7M4 19.5h16" />),
  folder: icon(<path d="M3.5 6h6l2 2.5h9V18.5h-17z" />),
  scissors: icon(
    <>
      <circle cx="6.5" cy="7" r="2.5" />
      <circle cx="6.5" cy="17" r="2.5" />
      <path d="M8.6 8.4 20 16.5M8.6 15.6 20 7.5" />
    </>,
  ),
  pin: icon(
    <>
      <path d="M12 20.5s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11Z" />
      <circle cx="12" cy="9.5" r="2.2" />
    </>,
  ),
};

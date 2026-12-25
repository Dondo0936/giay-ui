import type { ReactNode } from 'react';

const icon = (children: ReactNode) => () => (
  <svg className="hinh" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const Play = icon(
  <path className="dac" d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7Z" />,
);
export const Pause = icon(<path className="dac" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />);
export const Back = icon(<path d="M7 5v14M18 6l-7 6 7 6V6Z" />);
export const Next = icon(<path d="M17 5v14M6 6l7 6-7 6V6Z" />);
export const Undo = icon(<path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3" />);
export const Redo = icon(<path d="M15.5 5 20 9.5 15.5 14M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3" />);
export const Sound = icon(
  <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
);
export const Muted = icon(<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM16 9.5l5 5M21 9.5l-5 5" />);
export const Bin = icon(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />);
export const Minus = icon(<path d="M6 12h12" />);
export const Plus = icon(<path d="M6 12h12M12 6v12" />);
export const Close = icon(<path d="m7 7 10 10M17 7 7 17" />);
export const Copy = icon(<path d="M9 9h11v11H9zM15 9V4H4v11h5" />);
export const CutLeft = icon(<path d="M13 3v18M17 7h3v10h-3M4 8l5 8M9 8l-5 8" />);
export const CutRight = icon(<path d="M11 3v18M7 7H4v10h3M15 8l5 8M20 8l-5 8" />);
export const Magnet = icon(<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4H6ZM6 8h4M14 8h4" />);
export const Link = icon(
  <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17" />,
);
export const Fit = icon(<path d="M4 5v14M20 5v14M8 12h8M10.5 9 7.5 12l3 3M13.5 9l3 3-3 3" />);
export const Full = icon(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />);
export const Eye = icon(
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </>,
);
export const EyeOff = icon(<path d="M3 10.5c2 2.7 5 4.5 9 4.5s7-1.8 9-4.5M5.5 13.5 4 16M12 15v3M18.5 13.5 20 16" />);
export const Lock = icon(<path d="M5.5 11h13v9h-13zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />);
export const Unlock = icon(<path d="M5.5 11h13v9h-13zM8.5 11V7.5a3.5 3.5 0 0 1 6.8-1.2" />);
export const Join = icon(<path d="M4 6h5v12H4zM15 6h5v12h-5zM9 12h6" />);
export const Lines = icon(<path d="M4 6.5h16M4 12h16M4 17.5h9" />);
export const Reel = icon(<path d="M3.5 5h17v14h-17zM8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5" />);
export const Letter = icon(<path d="M5 7.5V5h14v2.5M12 5v14M9 19h6" />);
export const Sticker = icon(<path d="M4 4h16v9.5L13.5 20H4V4ZM20 13.5h-6.5V20" />);
export const Note = icon(
  <>
    <path d="M9 17.5V5.5l10-2v12" />
    <circle cx="6.5" cy="17.5" r="2.5" />
    <circle cx="16.5" cy="15.5" r="2.5" />
  </>,
);
export const Knobs = icon(
  <>
    <path d="M4 8h7M16 8h4M4 16h3M12 16h8" />
    <circle cx="13.5" cy="8" r="2.5" />
    <circle cx="9.5" cy="16" r="2.5" />
  </>,
);
export const Search = icon(
  <>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5 5" />
  </>,
);
export const Up = icon(<path d="M12 19V5M6 11l6-6 6 6" />);
export const Down = icon(<path d="M12 5v14M6 13l6 6 6-6" />);
export const Grip = icon(
  <path
    className="dac"
    d="M8 5h2.5v2.5H8zM13.5 5H16v2.5h-2.5zM8 10.75h2.5v2.5H8zM13.5 10.75H16v2.5h-2.5zM8 16.5h2.5V19H8zM13.5 16.5H16V19h-2.5z"
  />,
);

/** Hai lưỡi kéo nằm trong hai nhóm riêng để khép lại được khi cắt. */
export function Scissors() {
  return (
    <svg className="hinh keo" viewBox="0 0 24 24" aria-hidden="true">
      <g>
        <path d="M8.4 16 15 3" />
        <circle cx="7" cy="18.5" r="2.7" />
      </g>
      <g>
        <path d="M15.6 16 9 3" />
        <circle cx="17" cy="18.5" r="2.7" />
      </g>
    </svg>
  );
}

import { createContext, useContext } from 'react';
import type { Clock } from './clock';
import type { Film, Shot } from './film';
import type { Library, Media, TextStyle } from './library';

export type Tab = 'script' | 'film' | 'text' | 'sticker' | 'sound';

/** Thứ đang được thêm vào phim, bằng cách bấm hoặc kéo từ ngăn bên trái. */
export type Payload = { media: Media } | { text: string; style: TextStyle };

/** Chỗ muốn đặt. Không nói gì thì đặt ngay đường cắt. */
export type Spot = {
  time?: number;
  index?: number;
  track?: string;
  fresh?: boolean;
  layer?: boolean;
  x?: number;
  y?: number;
};

export type Command = {
  id: string;
  label: string;
  keys?: string;
  group: string;
  icon?: React.ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  run: () => void;
};

export type Editor = {
  film: Film;
  shots: Shot[];
  total: number;
  library: Library;
  clock: Clock;
  playing: boolean;
  /** Đang kéo mép một cảnh, lúc đó khung hình bỏ qua hiệu ứng nối. */
  trimming: boolean;
  setTrimming: (on: boolean) => void;
  /** id của cảnh hoặc vật đang chọn, hoặc 'caption'. */
  selected?: string;
  select: (id?: string) => void;
  /** Các bước cùng key gộp thành một lần hoàn tác. Đụng vào hàng đang khóa thì không sửa và trả về false. */
  edit: (film: Film, key?: string) => boolean;
  seek: (time: number) => void;
  add: (payload: Payload, spot?: Spot) => void;
  /** Mở hộp chọn tệp. */
  browse: () => void;
  linked: boolean;
  snapping: boolean;
  zoom: number;
  setZoom: (zoom: number) => void;
  command: (id: string) => Command;
  /** Mở ngăn chỉnh sửa. Trên màn rộng ngăn này luôn mở sẵn. */
  inspect: () => void;
};

const Context = createContext<Editor>(null!);
export const EditorProvider = Context.Provider;
export const useEditor = () => useContext(Context);

/** Vật đang kéo từ ngăn trái. Trình duyệt không cho đọc dữ liệu kéo thả khi còn đang rê, nên phải nhớ ở đây. */
export const carried: { now?: Payload } = {};

/** Theo ngón tay hoặc chuột tới lúc thả ra. Nghe trên window, vì món đang kéo có thể đổi hàng giữa chừng. */
export function dragging(
  start: { clientX: number; clientY: number; pointerId: number },
  move: (event: PointerEvent) => void,
  done?: (moved: boolean) => void,
) {
  let moved = false;
  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return;
    if (!moved && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 3) return;
    moved = true;
    move(event);
  };
  const onEnd = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    done?.(moved);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
}

/** 1 phút 5 giây thành 1:05. */
export const minutes = (time: number) => `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
/** 2.5 thành "2,5". */
export const comma = (value: number, digits = 1) => String(Number(value.toFixed(digits))).replace('.', ',');

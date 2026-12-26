import { createContext, use } from 'react';

export type Pane = 'page' | 'changes' | 'terminal' | 'files';

type Desk = {
  /** Các ngăn đang mở. */
  open: Pane[];
  /** Mở một ngăn, có thể nhảy thẳng tới một tệp. */
  show: (pane: Pane, path?: string) => void;
  close: (pane: Pane) => void;
  /** Khung chat hiện từng bước hay chỉ dòng tóm tắt. */
  steps: boolean;
};

export const DeskContext = createContext<Desk>({ open: [], show: () => {}, close: () => {}, steps: false });
export const useDesk = () => use(DeskContext);

/* Dùng làm ref. Phải là một hàm cố định: hàm viết thẳng trong ref sẽ chạy lại ở mỗi lần vẽ và giành mất con trỏ. */
export const focusOnce = (box: HTMLElement | null) => box?.focus();
export const selectOnce = (box: HTMLInputElement | null) => box?.select();

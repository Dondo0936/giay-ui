import type { ReactNode } from 'react';
import { Tool } from '../agent/popups';
import { useDesk, type Pane } from './desk';
import * as Icon from './icons';

/** Đầu của mỗi ngăn: tên, nút riêng của ngăn, rồi nút đóng. */
export function PaneHead({ pane, title, children }: { pane: Pane; title: ReactNode; children?: ReactNode }) {
  const { close } = useDesk();
  return (
    <header className="t-o__dau">
      <h2>{title}</h2>
      {children}
      <Tool label="Đóng" icon={<Icon.Close />} side="bottom" onClick={() => close(pane)} />
    </header>
  );
}

import { Command } from 'cmdk';
import type { Command as Action } from './editor';

/** "Cắt" và "cat" là một: gõ có dấu hay không dấu đều tìm ra. */
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D').toLowerCase();

function score(value: string, search: string) {
  const text = plain(value);
  const words = plain(search).split(' ').filter(Boolean);
  if (!words.every((word) => text.includes(word))) return 0;
  // Gõ đúng dấu, hoặc trúng ngay đầu tên, thì đứng trước
  return (value.toLowerCase().includes(search.toLowerCase()) ? 0.6 : 0.4) + (text.startsWith(words[0] ?? '') ? 0.4 : 0);
}

type Props = { open: boolean; onOpen: (open: boolean) => void; actions: Action[] };

export function Palette({ open, onOpen, actions }: Props) {
  const groups = [...new Set(actions.map((one) => one.group))];
  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpen}
      label="Tìm lệnh"
      filter={score}
      contentClassName="tim"
      overlayClassName="tim__nen"
      loop
    >
      <Command.Input placeholder="Tìm lệnh, chữ, hình dán, nhạc" />
      <Command.List>
        <Command.Empty>Không có lệnh nào như vậy. Thử “cắt”, “nhạc” hoặc “mặt trời”.</Command.Empty>
        {groups.map((group) => (
          <Command.Group key={group} heading={group}>
            {actions
              .filter((one) => one.group === group)
              .map((one) => (
                <Command.Item
                  key={one.id}
                  value={`${one.label} ${group}`}
                  disabled={one.disabled}
                  onSelect={() => {
                    onOpen(false);
                    one.run();
                  }}
                >
                  <i>{one.icon}</i>
                  {one.label}
                  {one.keys && <kbd>{one.keys}</kbd>}
                </Command.Item>
              ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}

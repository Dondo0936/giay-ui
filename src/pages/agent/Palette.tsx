import { Command } from 'cmdk';
import { useState, type ReactNode } from 'react';
import { jobOf, matches, useHoi } from './hoi';
import * as Icon from './icons';
import { AppIcon } from './Cards';
import { textOf } from './Chat';
import { Face } from './Mask';
import { openChat } from './play';
import { useShow } from './popups';
import { Mark } from './Rich';
import { APPS } from './sample';

type Entry = { key: string; icon: ReactNode; label: string; note?: string; run: () => void };

/** Tìm mọi thứ: trợ lý, việc, ứng dụng và cả trong tin nhắn cũ. Gõ có dấu hay không đều được. */
export function Palette({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void }) {
  const show = useShow();
  const bots = useHoi((now) => now.bots);
  const [query, setQuery] = useState('');
  const close = (next: boolean) => {
    onOpen(next);
    setQuery('');
  };

  const jump = (chat: string, message: string) => {
    openChat(chat);
    // Chờ khung chat vẽ xong rồi mới cuộn tới
    setTimeout(() => {
      const target = document.getElementById(message);
      target?.scrollIntoView({ block: 'center' });
      target?.focus({ preventScroll: true });
    }, 700);
  };

  const groups: [string, Entry[]][] = [
    [
      'Trợ lý',
      bots.map((bot) => ({
        key: bot.id,
        icon: <Face bot={bot} size={28} still />,
        label: bot.name,
        note: jobOf(bot),
        run: () => openChat(bot.id),
      })),
    ],
    [
      'Việc',
      [
        { key: 'moi', icon: <Icon.Smile />, label: 'Trợ lý mới', run: () => show({ kind: 'mask' }) },
        { key: 'nhom', icon: <Icon.People />, label: 'Nhóm mới', run: () => show({ kind: 'group' }) },
        { key: 'noi', icon: <Icon.Plug />, label: 'Kết nối ứng dụng', run: () => show({ kind: 'apps' }) },
        { key: 'phim', icon: <Icon.Keys />, label: 'Phím tắt', run: () => show({ kind: 'keys' }) },
      ],
    ],
    [
      'Ứng dụng',
      query
        ? APPS.map((app) => ({
            key: `app-${app.id}`,
            icon: <AppIcon id={app.id} size={28} />,
            label: app.name,
            note: app.what,
            run: () => show({ kind: 'apps', app: app.id }),
          }))
        : [],
    ],
    [
      'Tin nhắn',
      query.length > 1
        ? bots.flatMap((bot) =>
            bot.messages
              .filter((one) => one.from !== 'note' && textOf(one))
              .map((one) => ({
                key: one.id,
                icon: <Face bot={bot} size={28} still />,
                label: textOf(one).replaceAll('**', ''),
                note: bot.name,
                run: () => jump(bot.id, one.id),
              })),
          )
        : [],
    ],
  ];
  const found = groups
    .map(
      ([name, list]) =>
        [name, list.filter((one) => matches(`${one.label} ${one.note ?? ''}`, query)).slice(0, 8)] as const,
    )
    .filter(([, list]) => list.length);

  return (
    <Command.Dialog
      open={open}
      onOpenChange={close}
      label="Tìm"
      shouldFilter={false}
      contentClassName="tim"
      overlayClassName="tim__nen"
      loop
    >
      <Command.Input value={query} onValueChange={setQuery} placeholder="Tìm trợ lý, việc, tin nhắn" />
      <Command.List>
        {!found.length && <p className="tim__trong">{`Không thấy gì khớp với “${query}”.`}</p>}
        {found.map(([name, list]) => (
          <Command.Group key={name} heading={name}>
            {list.map((one) => (
              <Command.Item
                key={one.key}
                value={one.key}
                onSelect={() => {
                  close(false);
                  one.run();
                }}
              >
                <i>{one.icon}</i>
                <span>
                  <Mark text={one.label} query={query.trim()} />
                </span>
                {one.note && <small>{one.note}</small>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}

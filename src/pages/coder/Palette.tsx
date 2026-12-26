import { Command } from 'cmdk';
import { useState, type ReactNode } from 'react';
import type { Pane } from './desk';
import * as Icon from './icons';
import { Status } from './List';
import { openJob } from './play';
import { matches, useTho, type Job } from './tho';

type Entry = { key: string; icon: ReactNode; label: string; note?: string; run: () => void };
type Props = {
  open: boolean;
  job?: Job;
  onOpen: (open: boolean) => void;
  onShow: (pane: Pane, path?: string) => void;
  onKeys: () => void;
};

/** Tìm việc, lệnh và tệp. Gõ có dấu hay không đều được. */
export function Palette({ open, job, onOpen, onShow, onKeys }: Props) {
  const jobs = useTho((now) => now.jobs);
  const [query, setQuery] = useState('');
  const close = (next: boolean) => {
    onOpen(next);
    setQuery('');
  };

  const groups: [string, Entry[]][] = [
    [
      'Việc',
      jobs.map((one) => ({
        key: one.id,
        icon: one.archived ? <Icon.Archive /> : <Status job={one} />,
        label: one.title,
        note: one.project,
        run: () => openJob(one.id),
      })),
    ],
    [
      'Lệnh',
      [
        { key: 'moi', icon: <Icon.Plus />, label: 'Việc mới', note: '⌥N', run: () => openJob(null) },
        ...(job
          ? [
              { key: 'thu', icon: <Icon.Screen />, label: 'Xem thử', note: '⌥1', run: () => onShow('page') },
              { key: 'doi', icon: <Icon.Diff />, label: 'Thay đổi', note: '⌥2', run: () => onShow('changes') },
              { key: 'lenh', icon: <Icon.Terminal />, label: 'Terminal', note: '⌥3', run: () => onShow('terminal') },
              { key: 'tep', icon: <Icon.Folder />, label: 'Tệp', note: '⌥4', run: () => onShow('files') },
            ]
          : []),
        { key: 'phim', icon: <Icon.Keys />, label: 'Phím tắt', note: '?', run: onKeys },
      ],
    ],
    [
      'Tệp',
      query && job
        ? Object.keys(job.now).map((path) => ({
            key: `tep-${path}`,
            icon: <Icon.File />,
            label: path,
            run: () => onShow('files', path),
          }))
        : [],
    ],
  ];
  const found = groups
    .map(([name, list]) => [name, list.filter((one) => matches(`${one.label} ${one.note ?? ''}`, query)).slice(0, 8)] as const)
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
      <Command.Input value={query} onValueChange={setQuery} placeholder="Tìm việc, lệnh, tệp" />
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
                <span>{one.label}</span>
                {one.note && <small>{one.note}</small>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}

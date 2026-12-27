import { useState, type ReactNode } from 'react';
import { PageNav } from '../../components/PageNav';
import { MenuList, Tool, type Item, type Point } from '../agent/popups';
import { selectOnce } from './desk';
import * as Icon from './icons';
import { archive, openJob } from './play';
import { ago, patchJob, useTho, type Job } from './tho';

type Props = { onSearch: () => void; onKeys: () => void; onPick: () => void; onClose: () => void };

/** Danh sách việc, xếp theo dự án. */
export function List({ onSearch, onKeys, onPick, onClose }: Props) {
  const open = useTho((now) => now.open);
  const all = useTho((now) => now.jobs);
  const projects = useTho((now) => now.projects);
  const [old, setOld] = useState(false);
  const jobs = all.filter((one) => !one.archived === !old);
  const groups: [string, ReactNode, Job[]][] = [
    ['Đã ghim', <Icon.Pin />, jobs.filter((one) => one.pinned)],
    ...Object.entries(projects).map(([id, { name }]): [string, ReactNode, Job[]] => [
      name,
      <Icon.Folder />,
      jobs.filter((one) => one.project === id && !one.pinned),
    ]),
  ];
  const go = (id: string | null) => {
    openJob(id);
    onPick();
  };

  return (
    <nav className="t-ds" aria-label="Việc">
      <header className="t-dau">
        <Tool label="Đóng danh sách" keys="⌘B" icon={<Icon.Sidebar />} side="bottom" onClick={onClose} />
        <h1>
          <PageNav current="coder" />
        </h1>
      </header>
      <div className="t-ds__lenh">
        <Line icon={<Icon.Plus />} label="Việc mới" keys="⌥N" current={open === null} onClick={() => go(null)} />
        <Line icon={<Icon.Search />} label="Tìm" keys="⌘K" onClick={onSearch} />
      </div>
      <div className="t-ds__cuon">
        {old && <p>Việc đã cất</p>}
        {groups.map(
          ([name, icon, list]) =>
            list.length > 0 && (
              <section key={name}>
                <h2>
                  {icon}
                  {name}
                </h2>
                {list.map((one) => (
                  <Row key={one.id} job={one} current={one.id === open} onOpen={() => go(one.id)} />
                ))}
              </section>
            ),
        )}
      </div>
      <footer className="t-ds__lenh">
        {(old || all.some((one) => one.archived)) && (
          <Line
            icon={old ? <Icon.Back /> : <Icon.Archive />}
            label={old ? 'Về danh sách việc' : 'Việc đã cất'}
            onClick={() => setOld(!old)}
          />
        )}
        <Line icon={<Icon.Keys />} label="Phím tắt" keys="?" onClick={onKeys} />
      </footer>
    </nav>
  );
}

type LineProps = { icon: ReactNode; label: string; keys?: string; current?: boolean; onClick: () => void };

function Line({ icon, label, keys, current, onClick }: LineProps) {
  return (
    <button type="button" className="t-dong" aria-current={current || undefined} onClick={onClick}>
      {icon}
      <span>{label}</span>
      {keys && <kbd>{keys}</kbd>}
    </button>
  );
}

export function menuOf(job: Job, rename: () => void): Item[] {
  return [
    { label: 'Đổi tên', icon: <Icon.Pen />, run: rename },
    {
      label: job.pinned ? 'Bỏ ghim' : 'Ghim lên đầu',
      icon: <Icon.Pin />,
      run: () => patchJob(job.id, { pinned: !job.pinned }),
    },
    {
      label: 'Chép tên nhánh',
      icon: <Icon.Copy />,
      run: () => void navigator.clipboard.writeText(job.branch),
    },
    job.archived
      ? { label: 'Lấy ra lại', icon: <Icon.Archive />, run: () => patchJob(job.id, { archived: false }) }
      : { label: 'Cất đi', icon: <Icon.Archive />, run: () => archive(job.id) },
  ];
}

/** Ký hiệu đầu dòng cho biết việc đang ra sao. Không có gì đáng nói thì để trống. */
export function Status({ job }: { job: Job }) {
  if (job.state === 'busy') return <Ring />;
  if (job.state === 'wait') return <i className="t-cham" data-wait />;
  if (job.unread) return <i className="t-cham" role="img" aria-label="Vừa xong, chưa xem" />;
  if (job.pull?.state === 'merged') return <Icon.Merged />;
  if (job.pull) return <Icon.Pull />;
  return <i />;
}

function Row({ job, current, onOpen }: { job: Job; current: boolean; onOpen: () => void }) {
  const [naming, setNaming] = useState(false);
  const [menu, setMenu] = useState<Point>();
  const items = menuOf(job, () => setNaming(true));
  if (naming) return <Rename job={job} onClose={() => setNaming(false)} />;
  return (
    <div
      className="t-hang"
      onContextMenu={(event) => {
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      <button type="button" className="t-dong" aria-current={current || undefined} onClick={onOpen}>
        <Status job={job} />
        <span>{job.title}</span>
        {job.state === 'wait' ? <em>Chờ bạn</em> : job.state === 'idle' && <time>{ago(job.at)}</time>}
      </button>
      <Tool label="Thêm" className="cong-cu cong-cu--nho" icon={<Icon.More />} items={items} />
      {menu && <MenuList label={job.title} items={items} anchor={menu} onClose={() => setMenu(undefined)} />}
    </div>
  );
}

export function Ring() {
  return (
    <svg className="vong" viewBox="0 0 20 20" data-turn role="img" aria-label="Đang làm">
      <circle cx="10" cy="10" r="6.5" pathLength={40} />
    </svg>
  );
}

export function Rename({ job, onClose }: { job: Job; onClose: () => void }) {
  const save = (text: string) => {
    if (text.trim()) patchJob(job.id, { title: text.trim() });
    onClose();
  };
  return (
    <input
      className="t-ten"
      defaultValue={job.title}
      aria-label="Tên việc"
      ref={selectOnce}
      onBlur={(event) => save(event.target.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') save(event.currentTarget.value);
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    />
  );
}

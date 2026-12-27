import '../agent/agent.css';
import './coder.css';
import { FloatingDelayGroup, FloatingTree } from '@floating-ui/react';
import { Fragment, useCallback, useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Dialog, Tool } from '../agent/popups';
import { Changes } from './Changes';
import { DeskContext, type Pane } from './desk';
import { Folder } from './Folder';
import * as Icon from './icons';
import { List, menuOf, Rename } from './List';
import { NewJob } from './NewJob';
import { Palette } from './Palette';
import { answerOpen, begin, halt, openJob } from './play';
import { Preview } from './Preview';
import { Terminal } from './Terminal';
import { get, useJob, useTho, type Job } from './tho';
import { Thread } from './Thread';

const wide = (px: number) => matchMedia(`(min-width: ${px}px)`).matches;
/** Từ cỡ này trở lên thì danh sách, khung chat và các ngăn đứng cạnh nhau. */
const LIST = 1180;
const DESK = 900;

/** Các ngăn, theo thứ tự từ trên xuống. */
export const PANES: { value: Pane; label: string; icon: ReactNode }[] = [
  { value: 'page', label: 'Xem thử', icon: <Icon.Screen /> },
  { value: 'changes', label: 'Thay đổi', icon: <Icon.Diff /> },
  { value: 'terminal', label: 'Terminal', icon: <Icon.Terminal /> },
  { value: 'files', label: 'Tệp', icon: <Icon.Folder /> },
];
const LOW = 96;

export function CoderPage() {
  const open = useTho((now) => now.open);
  const job = useJob(open);
  const needs = useTho((now) => now.jobs.filter((one) => one.state === 'wait').length);
  /** Danh sách đang đóng mà có việc chờ bạn hoặc vừa xong thì chấm lên nút mở. */
  const news = useTho((now) =>
    now.jobs.some((one) => one.id !== now.open && one.state === 'wait') ? 'wait' : now.jobs.some((one) => one.unread) ? 'new' : undefined,
  );
  const [list, setList] = useState(() => wide(LIST));
  const [panes, setPanes] = useState<Pane[]>(() => (wide(DESK) ? ['page', 'changes'] : []));
  const [target, setTarget] = useState<{ path: string }>();
  const [width, setWidth] = useState(50);
  const [share, setShare] = useState<Record<Pane, number>>({ page: 100, changes: 100, terminal: 60, files: 90 });
  const [steps, setSteps] = useState(false);
  const [searching, setSearching] = useState(false);
  const [keys, setKeys] = useState(false);

  useEffect(begin, []);
  useEffect(() => {
    document.title = needs ? `(${needs}) Thợ` : 'Thợ';
  }, [needs]);
  useEffect(() => setTarget(undefined), [open]);

  const close = useCallback((pane: Pane) => setPanes((now) => now.filter((one) => one !== pane)), []);
  const show = useCallback((pane: Pane, path?: string) => {
    // Màn hình hẹp thì mỗi lúc chỉ một ngăn, phủ lên khung chat
    setPanes((now) => (!wide(DESK) ? [pane] : now.includes(pane) ? now : [...now, pane]));
    setTarget(path ? { path } : undefined);
  }, []);
  const context = useMemo(() => ({ open: panes, show, close, steps }), [panes, show, close, steps]);
  const toggle = (pane: Pane) => (panes.includes(pane) ? close(pane) : show(pane));

  // Esc dừng việc đang làm, trừ khi có thứ gì đang mở cần Esc để đóng. Nghe ở chặng đầu để xem trước khi nó kịp đóng.
  useEffect(() => {
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      if (document.querySelector('.hop, .tim, .thuc-don, .chon-nhanh, [data-picking]')) return;
      // Đang gõ ở ô nào có Esc riêng thì Esc đóng ô đó
      if (document.activeElement?.closest('.t-nx--viet, .t-ten, form.t-nhanh')) return;
      if (list && !wide(LIST)) setList(false);
      else if (panes.length && !wide(DESK)) setPanes([]);
      else if (job?.state === 'busy') halt(job.id);
      else if (job?.state === 'wait') answerOpen(job.id, 'no');
    };
    addEventListener('keydown', onEscape, true);
    return () => removeEventListener('keydown', onEscape, true);
  }, [job, list, panes]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (keys || event.defaultPrevented) return;
      const typing = (event.target as Element).closest?.('input, textarea');
      const command = event.metaKey || event.ctrlKey;
      const place = PANES[Number(event.code.replace('Digit', '')) - 1];
      if (command && event.key.toLowerCase() === 'k') setSearching((now) => !now);
      else if (searching) return;
      else if (command && event.key.toLowerCase() === 'b') setList((now) => !now);
      else if (command && event.key === 'Enter' && job?.state === 'wait') answerOpen(job.id, 'yes');
      else if (event.ctrlKey && event.key.toLowerCase() === 'o') setSteps((now) => !now);
      else if (event.altKey && event.code === 'KeyN') openJob(null);
      else if (event.altKey && place && job) toggle(place.value);
      else if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        const { jobs, projects, open: current } = get();
        const archived = !!job?.archived;
        const pool = jobs.filter((one) => !!one.archived === archived);
        const ordered = [
          ...pool.filter((one) => one.pinned),
          ...Object.keys(projects).flatMap((id) => pool.filter((one) => one.project === id && !one.pinned)),
        ];
        if (ordered.length) {
          const at = ordered.findIndex((one) => one.id === current);
          const next =
            at === -1
              ? event.key === 'ArrowDown'
                ? 0
                : ordered.length - 1
              : (at + (event.key === 'ArrowDown' ? 1 : -1) + ordered.length) % ordered.length;
          openJob(ordered[next].id);
        }
      } else if (event.key === '?' && !typing) setKeys(true);
      else return;
      event.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const resize = (next: number) => setWidth(Math.min(68, Math.max(32, next)));
  const shown = PANES.filter((one) => panes.includes(one.value));

  /** Kéo vạch giữa hai ngăn: ngăn trên cao thêm bao nhiêu thì ngăn dưới thấp đi bấy nhiêu. */
  const split = (above: Pane, below: Pane, line: HTMLElement, by: number) => {
    const top = line.previousElementSibling!.getBoundingClientRect().height;
    const all = top + line.nextElementSibling!.getBoundingClientRect().height;
    const next = Math.min(all - LOW, Math.max(LOW, top + by));
    setShare((now) => {
      const sum = now[above] + now[below];
      return { ...now, [above]: (sum * next) / all, [below]: (sum * (all - next)) / all };
    });
  };

  return (
    <DeskContext value={context}>
      <FloatingTree>
        <FloatingDelayGroup delay={{ open: 450, close: 80 }} timeoutMs={300}>
          <div className="tho" data-list={list || undefined}>
            {list && (
              <>
                <div className="t-man" onClick={() => setList(false)} />
                <List
                  onSearch={() => setSearching(true)}
                  onKeys={() => setKeys(true)}
                  onPick={() => !wide(LIST) && setList(false)}
                  onClose={() => setList(false)}
                />
              </>
            )}
            <div
              className="t-ban"
              data-desk={(job && shown.length > 0) || undefined}
              style={{ '--rong': `${width}%` } as CSSProperties}
            >
              <main className="t-khung">
                <header className="t-dau">
                  {!(list && wide(LIST)) && (
                    <Tool
                      label={news === 'wait' ? 'Mở danh sách, có việc chờ bạn' : news ? 'Mở danh sách, có việc vừa xong' : 'Mở danh sách'}
                      keys="⌘B"
                      icon={
                        <>
                          <Icon.Sidebar />
                          {news && <i className="t-cham" data-wait={news === 'wait' || undefined} />}
                        </>
                      }
                      side="bottom"
                      onClick={() => setList(true)}
                    />
                  )}
                  {job ? (
                    <>
                      <Title job={job} steps={steps} onSteps={() => setSteps(!steps)} />
                      <Tool
                        label="Mở ngăn"
                        className="cong-cu t-dau__ngan"
                        icon={<Icon.Panel />}
                        side="bottom-end"
                        items={PANES.map((one) => ({ label: one.label, icon: one.icon, run: () => show(one.value) }))}
                      />
                      {PANES.map((one, i) => (
                        <Tool
                          key={one.value}
                          className="cong-cu t-dau__rieng"
                          label={one.label}
                          keys={`⌥${i + 1}`}
                          icon={one.icon}
                          side="bottom"
                          pressed={panes.includes(one.value)}
                          onClick={() => toggle(one.value)}
                        />
                      ))}
                    </>
                  ) : (
                    <h2>Việc mới</h2>
                  )}
                </header>
                {job ? <Thread key={job.id} job={job} /> : <NewJob />}
              </main>
              {job && shown.length > 0 && (
                <>
                  <Line
                    label="Đổi bề rộng"
                    vertical
                    value={width}
                    onMove={(line, by) => resize(width - (by / line.parentElement!.clientWidth) * 100)}
                  />
                  <div className="t-ngan">
                    {shown.map(({ value }, i) => (
                      <Fragment key={value}>
                        {i > 0 && (
                          <Line
                            label="Đổi chiều cao"
                            value={(share[shown[i - 1].value] / (share[shown[i - 1].value] + share[value])) * 100}
                            onMove={(line, by) => split(shown[i - 1].value, value, line, by)}
                          />
                        )}
                        <section
                          className="t-o"
                          aria-label={PANES.find((one) => one.value === value)!.label}
                          style={{ flexGrow: share[value] }}
                        >
                          {value === 'changes' && <Changes key={job.id} job={job} target={target} />}
                          {value === 'page' && <Preview key={job.id} job={job} />}
                          {value === 'terminal' && <Terminal key={job.id} job={job} />}
                          {value === 'files' && <Folder key={job.id} job={job} target={target} />}
                        </section>
                      </Fragment>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {keys && <KeysView onClose={() => setKeys(false)} />}
          <Palette open={searching} job={job} onOpen={setSearching} onShow={show} onKeys={() => setKeys(true)} />
          {/*
            Bấm thông báo xong thì trả tiêu điểm lại ngay, tránh việc thư viện kéo con trỏ về chỗ cũ khi người dùng đã chuyển sang ô khác.
          */}
          <div
            onClick={() => {
              const at = document.activeElement;
              if (at instanceof HTMLElement && at.closest('[data-sonner-toaster]')) at.blur();
            }}
          >
            <Toaster
              position="top-center"
              containerAriaLabel="Thông báo"
              offset={{ top: 52 }}
              mobileOffset={{ top: 52 }}
              toastOptions={{ className: 'bao' }}
            />
          </div>
        </FloatingDelayGroup>
      </FloatingTree>
    </DeskContext>
  );
}

type LineProps = {
  label: string;
  vertical?: boolean;
  value: number;
  /** Vạch vừa được kéo đi mấy điểm ảnh, sang phải hoặc xuống dưới là số dương. */
  onMove: (line: HTMLElement, by: number) => void;
};

/** Vạch kéo giữa hai ngăn. Phím mũi tên cũng kéo được. */
function Line({ label, vertical, value, onMove }: LineProps) {
  const at = (event: { clientX: number; clientY: number }) => (vertical ? event.clientX : event.clientY);
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const line = event.currentTarget;
    if (!line.hasPointerCapture(event.pointerId)) return;
    const box = line.getBoundingClientRect();
    onMove(line, at(event) - (vertical ? box.left : box.top));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const by = { [vertical ? 'ArrowLeft' : 'ArrowUp']: -24, [vertical ? 'ArrowRight' : 'ArrowDown']: 24 }[event.key];
    if (by && !event.altKey) onMove(event.currentTarget, by);
  };
  return (
    <div
      className="t-vach"
      role="separator"
      aria-label={label}
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
    />
  );
}

function Title({ job, steps, onSteps }: { job: Job; steps: boolean; onSteps: () => void }) {
  const project = useTho((now) => now.projects[job.project].name);
  const [naming, setNaming] = useState(false);
  if (naming) return <Rename job={job} onClose={() => setNaming(false)} />;
  return (
    <div className="t-dau__ten">
      <span>{project} /</span>
      <h2>{job.title}</h2>
      <Tool
        label="Thêm"
        icon={<Icon.More />}
        side="bottom-start"
        items={[
          ...menuOf(job, () => setNaming(true)),
          'line',
          { label: steps ? 'Chỉ hiện tóm tắt các bước' : 'Hiện từng bước', icon: <Icon.Rows />, keys: '⌃O', run: onSteps },
        ]}
      />
    </div>
  );
}

const KEYS: [string, string][] = [
  ['Tìm việc, lệnh, tệp', '⌘ K'],
  ['Việc mới', '⌥ N'],
  ['Việc phía trên, phía dưới', '⌥ ↑ ↓'],
  ['Mở hoặc đóng danh sách', '⌘ B'],
  ['Mở hoặc đóng từng ngăn', '⌥ 1 2 3 4'],
  ['Hiện từng bước', '⌃ O'],
  ['Đổi quyền tự làm', '⌥ M'],
  ['Nhận câu gợi ý', 'Tab'],
  ['Cho phép', '⌘ ↵'],
  ['Không cho, hoặc dừng việc đang làm', 'Esc'],
  ['Chỗ sửa sau, trước', 'J K'],
  ['Nhận xét, hoàn lại chỗ sửa', 'C X'],
  ['Đánh dấu tệp đã xem', 'V'],
  ['Gửi các nhận xét', '⌘ ↵'],
];

function KeysView({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Phím tắt" className="hop--nho" onClose={onClose}>
      <dl className="phim">
        {KEYS.map(([what, list]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>
              {list.split(' ').map((one) => (
                <kbd key={one}>{one}</kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}

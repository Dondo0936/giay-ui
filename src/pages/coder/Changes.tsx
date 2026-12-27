import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { toast } from 'sonner';
import { Tick } from '../../components/Tick';
import { Tool } from '../agent/popups';
import { follow, unpatch, type Block, type FileDiff, type Patch, type Row } from './diff';
import * as Icon from './icons';
import { Ink } from './Ink';
import { PaneHead } from './Pane';
import { sendNotes } from './play';
import { diffAll, draftsOf, newId, patchJob, sumOf, write, type Job, type Note } from './tho';

/** Ô đang viết: dòng nào của tệp nào, và nhận xét cũ nếu đang sửa lại. */
type Writing = { path: string; at: number; text: string; note?: Note };

/** Mọi chỗ khác với main. Nhận xét theo dòng, hoàn lại từng chỗ, đánh dấu từng tệp đã xem. */
export function Changes({ job, target }: { job: Job; target?: { path: string } }) {
  const files = useMemo(() => diffAll(job.id, job.main, job.now), [job.id, job.main, job.now]);
  const seen = (file: FileDiff) => file.patches.length > 0 && file.patches.every((one) => job.kept.includes(one.key));
  /** Chỗ đang chọn bằng phím J, K. */
  const [active, setActive] = useState<string>();
  const [writing, setWriting] = useState<Writing>();
  /** Con trỏ có đang ở ô nhận xét không. Dòng đổi thì ô được vẽ lại, và chỉ khi đó mới giành lại con trỏ. */
  const typing = useRef(false);
  // Tệp đổi trong lúc đang viết thì ô đi theo dòng của nó, chữ đang gõ vẫn còn
  const [seenFiles, setSeenFiles] = useState(job.now);
  if (seenFiles !== job.now) {
    setSeenFiles(job.now);
    const before = writing && seenFiles[writing.path];
    const after = writing && job.now[writing.path];
    if (writing && before !== undefined && after !== undefined && before !== after) {
      setWriting({ ...writing, at: follow(before, after, writing.at) });
    }
  }
  const [folded, setFolded] = useState(() => files.filter(seen).map((one) => one.path));
  const box = useRef<HTMLDivElement>(null);
  const drafts = draftsOf(job).length;
  const busy = job.state === 'busy';

  useEffect(() => {
    if (!target) return;
    setFolded((all) => all.filter((one) => one !== target.path));
    const file = box.current?.querySelector(`[data-path="${CSS.escape(target.path)}"]`);
    file?.scrollIntoView({ block: 'start' });
  }, [target]);

  /** Trả con trỏ về danh sách để J, K dùng tiếp được. */
  const back = () => box.current?.focus({ preventScroll: true });
  const open = (next: Writing) => {
    typing.current = true;
    setWriting(next);
  };
  const close = () => {
    setWriting(undefined);
    back();
  };

  const fold = (path: string, on: boolean) => setFolded((all) => (on ? [...all, path] : all.filter((one) => one !== path)));

  const go = (key?: string) => {
    setActive(key);
    requestAnimationFrame(() => box.current?.querySelector('.t-sua[data-active]')?.scrollIntoView({ block: 'nearest' }));
  };

  const check = (file: FileDiff, on: boolean) => {
    const keys = file.patches.map((one) => one.key);
    patchJob(job.id, ({ kept }) => ({ kept: on ? [...kept, ...keys] : kept.filter((one) => !keys.includes(one)) }));
    fold(file.path, on);
  };

  const revert = (patch: Patch, file: FileDiff) => {
    const last = job.now[patch.path];
    const places = new Map(job.notes.map((one) => [one.id, one.at]));
    write(job.id, { [patch.path]: file.state === 'new' ? undefined : unpatch(last, patch) });
    back();
    toast(`Đã hoàn lại một chỗ ở ${patch.path}`, {
      id: 'hoan',
      action: {
        label: 'Hoàn tác',
        onClick: () => {
          write(job.id, { [patch.path]: last });
          // Nhận xét cũng về đúng dòng cũ
          patchJob(job.id, ({ notes }) => ({ notes: notes.map((one) => ({ ...one, at: places.get(one.id) ?? one.at })) }));
        },
      },
    });
  };

  const onKey = (event: KeyboardEvent) => {
    const inBox = (event.target as Element).closest('textarea');
    // Đang chờ duyệt thì ⌘↵ để dành cho câu hỏi
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && drafts && !inBox && job.state === 'idle') {
      event.preventDefault();
      sendNotes(job.id);
    }
    if (event.metaKey || event.ctrlKey || event.altKey || inBox) return;
    // Tệp đang gập thì bỏ qua
    const patches = files.filter((one) => !folded.includes(one.path)).flatMap((one) => one.patches);
    const at = patches.findIndex((one) => one.key === active);
    const patch = patches[at];
    const file = files.find((one) => one.patches.includes(patch));
    if (event.key === 'j') go(patches[Math.min(at + 1, patches.length - 1)]?.key);
    else if (event.key === 'k') go(patches[Math.max(at - 1, 0)]?.key);
    else if (event.key === 'v' && file) {
      check(file, !seen(file));
      go(patches.slice(at).find((one) => one.path !== file.path)?.key);
    } else if (event.key === 'x' && patch && file && !busy) revert(patch, file);
    else if (event.key === 'c' && patch?.adds[0]) open({ path: patch.path, at: patch.adds[0].now!, text: '' });
    else return;
    event.preventDefault();
  };

  return (
    <>
      <PaneHead
        pane="changes"
        title={
          <>
            Thay đổi{' '}
            {files.length > 0 && (
              <span>
                {files.length} tệp <Counts {...sumOf(files)} />
              </span>
            )}
          </>
        }
      >
        {drafts > 0 && (
          <button type="button" className="nut nut--den" disabled={busy} onClick={() => sendNotes(job.id)}>
            Gửi {drafts} nhận xét
          </button>
        )}
      </PaneHead>
      <div className="t-doi" ref={box} tabIndex={0} onKeyDown={onKey}>
        {!files.length && <p className="t-trong">Chưa có thay đổi nào</p>}
        {files.map((file) => {
          const text = file.blocks.length > 0;
          const unfolded = text && !folded.includes(file.path);
          return (
            <section key={file.path} className="t-ma" data-path={file.path}>
              <header>
                <button
                  type="button"
                  aria-expanded={text ? unfolded : undefined}
                  disabled={!text}
                  onClick={() => fold(file.path, unfolded)}
                >
                  {text ? <Icon.Next /> : <i />}
                  <code>{file.path}</code>
                  {file.state === 'gone' ? 'Đã xóa' : <Counts add={file.add} del={file.del} />}
                </button>
                {file.state === 'gone' ? (
                  <Tool
                    label="Lấy lại tệp"
                    className="cong-cu cong-cu--nho"
                    icon={<Icon.Undo />}
                    disabled={busy}
                    onClick={() => write(job.id, { [file.path]: job.main[file.path] })}
                  />
                ) : (
                  text && (
                    <label>
                      Đã xem
                      <input type="checkbox" checked={seen(file)} onChange={(event) => check(file, event.target.checked)} />
                    </label>
                  )
                )}
              </header>
              {unfolded && (
                <div>
                  {file.blocks.map((block, i) => {
                    const lines = { job, path: file.path, writing, typing, onOpen: open, onText: setWriting, onClose: close, onBack: back };
                    if (block.kind === 'same') {
                      return <Same key={i} block={block} first={!i} last={i === file.blocks.length - 1} {...lines} />;
                    }
                    const { patch } = block;
                    return (
                      <div
                        key={patch.key}
                        className="t-sua"
                        data-active={active === patch.key || undefined}
                        onClick={() => setActive(patch.key)}
                      >
                        <Lines rows={[...patch.dels, ...patch.adds]} {...lines} />
                        <button type="button" className="nut" disabled={busy} onClick={() => revert(patch, file)}>
                          Hoàn lại
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function Counts({ add, del }: { add: number; del: number }) {
  return (
    <span className="t-dem" aria-label={`thêm ${add} dòng, bỏ ${del} dòng`}>
      {add > 0 && <b>+{add}</b>} {del > 0 && <s>−{del}</s>}
    </span>
  );
}

type LinesProps = {
  job: Job;
  path: string;
  writing?: Writing;
  typing: RefObject<boolean>;
  onOpen: (next: Writing) => void;
  onText: (next: Writing) => void;
  onClose: () => void;
  onBack: () => void;
};

const NEAR = 3;

/** Đoạn không đổi. Dài quá thì chỉ chừa vài dòng cạnh chỗ sửa. */
function Same({ block, first, last, ...lines }: LinesProps & { block: Extract<Block, { kind: 'same' }>; first: boolean; last: boolean }) {
  const [open, setOpen] = useState(false);
  const { rows } = block;
  const head = first ? 0 : NEAR;
  const tail = last ? 0 : NEAR;
  const hidden = rows.length - head - tail;
  const noted = [...lines.job.notes, ...(lines.writing ? [lines.writing] : [])].some(
    (one) => one.path === lines.path && one.at >= rows[0].now! + head && one.at < rows[0].now! + rows.length - tail,
  );
  if (open || noted || hidden < 3) return <Lines rows={rows} {...lines} />;
  return (
    <>
      <Lines rows={rows.slice(0, head)} {...lines} />
      <button type="button" className="t-ma__mo" onClick={() => setOpen(true)}>
        <Icon.Down />
        {hidden} dòng không đổi
      </button>
      <Lines rows={rows.slice(rows.length - tail)} {...lines} />
    </>
  );
}

const SIGN = { same: '', add: '+', del: '−' };

/** Một dòng mã: số dòng, dấu cộng hoặc trừ, rồi chữ. */
export function Code({ row, onNote }: { row: Row; onNote?: () => void }) {
  const number = (row.now ?? row.old)! + 1;
  return (
    <div className="t-dma" data-kind={row.kind}>
      <span>{number}</span>
      {onNote && (
        <button
          type="button"
          aria-label={`Nhận xét dòng ${number}`}
          // Phím Tab chỉ dừng ở dòng mới, không đi qua cả trăm dòng cũ
          tabIndex={row.kind === 'add' ? undefined : -1}
          onClick={onNote}
        >
          <Icon.Plus />
        </button>
      )}
      <i>{SIGN[row.kind]}</i>
      <code>
        <Ink {...row} />
      </code>
    </div>
  );
}

function Lines({ rows, ...lines }: LinesProps & { rows: Row[] }) {
  const { job, path, writing, onOpen, onBack } = lines;
  return rows.map((row) => {
    if (row.now === undefined) return <Code key={`cu-${row.old}`} row={row} />;
    const at = row.now;
    const notes = job.notes.filter((one) => one.path === path && one.at === at && one.id !== writing?.note?.id);
    const here = writing?.path === path && writing.at === at;
    return (
      <div key={at}>
        <Code row={row} onNote={() => onOpen({ path, at, text: '' })} />
        {notes.map((note) => (
          <div key={note.id} className="t-nx" data-state={note.state}>
            <p>{note.text}</p>
            {note.state === 'sent' && <span>Đã gửi</span>}
            {note.state === 'done' && (
              <span>
                <Tick /> Đã sửa
              </span>
            )}
            {note.state === 'draft' && (
              <>
                <Tool
                  label="Sửa nhận xét"
                  className="cong-cu cong-cu--nho"
                  icon={<Icon.Pen />}
                  onClick={() => onOpen({ path, at, text: note.text, note })}
                />
                <Tool
                  label="Xóa nhận xét"
                  className="cong-cu cong-cu--nho"
                  icon={<Icon.Bin />}
                  onClick={() => {
                    patchJob(job.id, ({ notes: all }) => ({ notes: all.filter((one) => one.id !== note.id) }));
                    onBack();
                  }}
                />
              </>
            )}
          </div>
        ))}
        {here && <Write key={writing.note?.id} {...lines} writing={writing} />}
      </div>
    );
  });
}

function Write({ job, writing, typing, onText, onClose }: LinesProps & { writing: Writing }) {
  const input = useRef<HTMLTextAreaElement>(null);
  const { text } = writing;
  useEffect(() => {
    const box = input.current!;
    if (!typing.current) return;
    box.focus();
    // Ô vừa được vẽ lại thì con trỏ nằm ở đầu, đưa về cuối để gõ tiếp
    box.setSelectionRange(box.value.length, box.value.length);
  }, [typing]);
  const save = () => {
    const words = text.trim();
    if (!words) return;
    const { path, at, note } = writing;
    patchJob(job.id, ({ notes }) => ({
      notes: note
        ? notes.map((one) => (one.id === note.id ? { ...one, text: words } : one))
        : [...notes, { id: newId('nx'), path, at, text: words, state: 'draft' }],
    }));
    onClose();
  };
  return (
    <div className="t-nx t-nx--viet">
      <textarea
        ref={input}
        rows={1}
        value={text}
        aria-label={`Nhận xét dòng ${writing.at + 1}`}
        placeholder="Dòng này cần sửa gì?"
        onChange={(event) => onText({ ...writing, text: event.target.value })}
        onFocus={() => (typing.current = true)}
        onBlur={() => (typing.current = false)}
        onKeyDown={(event) => {
          // Bộ gõ tiếng Việt đang ghép chữ thì Enter là của bộ gõ
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            save();
          } else if (event.key === 'Escape') {
            event.stopPropagation();
            onClose();
          }
        }}
      />
      <button type="button" className="nut" onClick={onClose}>
        Bỏ
      </button>
      <button type="button" className="nut nut--den" disabled={!text.trim()} onClick={save}>
        {writing.note ? 'Lưu' : 'Thêm'}
      </button>
    </div>
  );
}

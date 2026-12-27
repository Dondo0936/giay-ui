import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useStickToBottom } from 'use-stick-to-bottom';
import { Tick } from '../../components/Tick';
import { Tool } from '../agent/popups';
import { Branch } from './Branch';
import { Code, Counts } from './Changes';
import { Composer } from './Composer';
import { useDesk } from './desk';
import { diffFile } from './diff';
import * as Icon from './icons';
import { Ring } from './List';
import { decide, halt, rewind, send, sendNotes } from './play';
import { draftsOf, patchJob, type Files, type Job, type Part, type Step, type Todo, type Turn } from './tho';

/** Khung chat của một việc. */
export function Thread({ job }: { job: Job }) {
  const { show } = useDesk();
  const { scrollRef, contentRef, isAtBottom, scrollToBottom } = useStickToBottom({ initial: 'instant', resize: 'smooth' });
  const drafts = draftsOf(job);
  return (
    <>
      <div className="t-chat" ref={scrollRef}>
        <div className="t-chat__giua" ref={contentRef}>
          {job.turns.map((turn, i) => (
            <TurnView key={turn.id} job={job} turn={turn} live={i === job.turns.length - 1 && job.state === 'busy'} />
          ))}
        </div>
      </div>
      <div className="t-day">
        {!isAtBottom && (
          <Tool label="Xuống cuối" className="t-xuong" icon={<Icon.ArrowDown />} onClick={() => void scrollToBottom()} />
        )}
        {job.todo.length > 0 && <Plan todo={job.todo} />}
        {job.queue.length > 0 && (
          <ul className="t-cho" aria-label="Tin đang chờ">
            {job.queue.map((one, i) => (
              <li key={i}>
                <span>{one.text}</span>
                <Tool
                  label="Bỏ tin này"
                  className="cong-cu cong-cu--nho"
                  icon={<Icon.Close />}
                  onClick={() => patchJob(job.id, ({ queue }) => ({ queue: queue.filter((_, n) => n !== i) }))}
                />
              </li>
            ))}
          </ul>
        )}
        <Branch key={job.commits.length} job={job} />
        <Composer
          id={job.id}
          project={job.project}
          files={job.now}
          mode={job.mode}
          model={job.model}
          pins={job.pins}
          notes={drafts.length}
          onNotes={() => show('changes', drafts[0].path)}
          busy={job.state === 'busy'}
          asking={job.state === 'wait'}
          placeholder={job.state === 'busy' ? 'Nhắn tiếp, Thợ đọc khi làm xong' : 'Nhắn cho Thợ hoặc gõ /'}
          hint={job.state === 'idle' && !drafts.length ? job.hint : undefined}
          given={job.draft}
          onGiven={() => patchJob(job.id, { draft: undefined })}
          onMode={(mode) => patchJob(job.id, { mode })}
          onModel={(model) => patchJob(job.id, { model })}
          onPins={(pins) => patchJob(job.id, { pins })}
          onSend={(text, pins) => {
            // Đang làm dở, đang trả lời câu hỏi hay tự chạy lệnh thì nhận xét để lại cho tin sau
            if (drafts.length && !text.startsWith('!') && (!text || job.state === 'idle')) sendNotes(job.id, text, pins);
            else send(job.id, text, pins);
            void scrollToBottom();
          }}
          onStop={() => halt(job.id)}
        />
      </div>
    </>
  );
}

/** Kế hoạch đang tới đâu. Bấm vào để xem đủ các bước. */
function Plan({ todo }: { todo: Todo[] }) {
  const [open, setOpen] = useState(false);
  const now = todo.find((one) => one.state === 'now') ?? todo.find((one) => one.state === 'todo') ?? todo.at(-1)!;
  const done = todo.filter((one) => one.state === 'done').length;
  return (
    <div className="t-ke">
      {open && (
        <ol>
          {todo.map((one) => (
            <li key={one.text} data-state={one.state}>
              {one.state === 'done' ? <Tick /> : one.state === 'now' ? <Ring /> : <i />}
              <span>
                <Words text={one.text} />
              </span>
            </li>
          ))}
        </ol>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          {done}/{todo.length}
        </span>
        <span>{open ? 'Kế hoạch' : <Words text={now.text} />}</span>
        <Icon.Down />
      </button>
    </div>
  );
}

function TurnView({ job, turn, live }: { job: Job; turn: Turn; live: boolean }) {
  return (
    <article className="t-luot">
      <div className="t-nhan">
        <div>
          {turn.text && <p>{turn.text}</p>}
          {turn.notes?.map((note, i) => (
            <p key={i}>
              <code>
                {note.path}:{note.line}
              </code>
              {note.text}
            </p>
          ))}
          {turn.pins?.map((pin, i) => (
            <code key={`${pin.label}-${i}`}>{pin.label}</code>
          ))}
        </div>
        <Tool
          label="Quay lại trước tin này"
          className="cong-cu cong-cu--nho"
          icon={<Icon.Undo />}
          onClick={() => {
            const undo = rewind(job.id, turn.id);
            toast('Tệp và khung chat đã về lúc trước tin này', { action: { label: 'Hoàn tác', onClick: undo } });
          }}
        />
      </div>
      {turn.text.startsWith('!') ? (
        <Output part={turn.parts[0]} />
      ) : (
        turn.parts.map((part, i) => <PartView key={i} job={job} part={part} />)
      )}
      {!live && !turn.parts.length && <p className="t-nghi">Đã dừng</p>}
      {live && (
        <p className="t-nghi">
          <Ring />
          <span role="status">{job.doing}</span>
          <Clock from={turn.at} />
        </p>
      )}
    </article>
  );
}

/** Lượt này đã chạy bao lâu. */
function Clock({ from }: { from: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - from) / 1000));
  return <time>{seconds < 60 ? `${seconds} giây` : `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`}</time>;
}

/** Lệnh bạn tự chạy thì chỉ cần thấy nó in ra gì. */
function Output({ part }: { part?: Part }) {
  const step = part?.kind === 'steps' ? part.steps[0] : undefined;
  if (step?.state === 'now') return <Ring />;
  return (
    <pre className="t-ra" data-bad={step?.state === 'failed' || undefined}>
      {step?.out || 'Lệnh này không in ra gì'}
    </pre>
  );
}

function PartView({ job, part }: { job: Job; part: Part }) {
  const { open, show } = useDesk();
  switch (part.kind) {
    case 'text':
      return <Say text={part.text} files={job.now} />;
    case 'steps':
      return <Steps part={part} />;
    case 'ask':
      return <Slip job={job} part={part} />;
    case 'view':
      // Ngăn Xem thử đang mở sẵn thì không cần chỉ đường nữa
      return open.includes('page') ? null : (
        <button type="button" className="t-mo" onClick={() => show('page')}>
          <Icon.Screen />
          Mở trang xem thử
        </button>
      );
  }
}

/** Chữ của Thợ: **đậm**, `mã` và đoạn mới. Mã trùng tên một tệp thì bấm vào là mở tệp đó. */
function Say({ text, files }: { text: string; files: Files }) {
  return (
    <div className="t-loi">
      {text.split('\n\n').map((line, i) => (
        <p key={i}>
          <Words text={line} files={files} />
        </p>
      ))}
    </div>
  );
}

function Words({ text, files }: { text: string; files?: Files }): ReactNode {
  const { show } = useDesk();
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((piece, i) => {
    if (piece.startsWith('**') && piece.length > 4) return <strong key={i}>{piece.slice(2, -2)}</strong>;
    if (!piece.startsWith('`') || piece.length < 3) return <Fragment key={i}>{piece}</Fragment>;
    const word = piece.slice(1, -1);
    if (!files || files[word] === undefined) return <code key={i}>{word}</code>;
    return (
      <button key={i} type="button" className="t-tro" onClick={() => show('files', word)}>
        {word}
      </button>
    );
  });
}

/* Các bước đã làm */

const DID: Record<Step['kind'], [doing: string, done: string]> = {
  read: ['Đang đọc', 'Đọc'],
  find: ['Đang tìm', 'Tìm'],
  edit: ['Đang sửa', 'Sửa'],
  run: ['Đang chạy', 'Chạy'],
};

function summary(steps: Step[]) {
  const count = (kind: Step['kind']) => new Set(steps.filter((one) => one.kind === kind).map((one) => one.what)).size;
  const runs = steps.filter((one) => one.kind === 'run').length;
  const parts = [
    count('read') && `đọc ${count('read')} tệp`,
    count('find') && `tìm ${count('find')} chỗ`,
    count('edit') && `sửa ${count('edit')} tệp`,
    runs && `chạy ${runs} lệnh`,
  ].filter(Boolean);
  const text = parts.join(', ');
  return text[0].toUpperCase() + text.slice(1);
}

/** Đang làm thì hiện từng bước. Làm xong thì gọn lại một dòng, trừ khi bạn chọn hiện từng bước. */
function Steps({ part }: { part: Extract<Part, { kind: 'steps' }> }) {
  const { steps: all } = useDesk();
  const running = !part.done;
  const [picked, setOpen] = useState<boolean>();
  useEffect(() => setOpen(undefined), [all]);
  const open = running || (picked ?? all);
  return (
    <div className="t-buoc">
      {!running && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {part.stopped ? 'Đã dừng. ' : ''}
          {summary(part.steps)}
          <Icon.Next />
        </button>
      )}
      {open && (
        <ol>
          {part.steps.map((one) => (
            <StepRow key={one.id} step={one} />
          ))}
        </ol>
      )}
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  const { show } = useDesk();
  const [open, setOpen] = useState(false);
  const { kind, what, state, out } = step;
  const file = kind === 'read' || kind === 'edit';
  const inside = (
    <>
      <span>{DID[kind][state === 'now' ? 0 : 1]}</span>
      <code>{what}</code>
      {step.add !== undefined && <Counts add={step.add} del={step.del ?? 0} />}
      {kind === 'find' && state !== 'now' && <span>{out ? `${out.split('\n').length} chỗ` : 'không thấy chỗ nào'}</span>}
      {kind === 'run' && state === 'failed' && <span>không đạt</span>}
      {(file || out) && state !== 'now' && <Icon.Next />}
    </>
  );
  return (
    <li data-state={state}>
      {file ? (
        <button type="button" onClick={() => show(kind === 'edit' ? 'changes' : 'files', what)}>
          {inside}
        </button>
      ) : out ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {inside}
        </button>
      ) : (
        <p>{inside}</p>
      )}
      {open && out && <pre>{out}</pre>}
    </li>
  );
}

/* Thứ cần bạn quyết. Trả lời xong thì gọn lại thành một dòng. */

const TITLE = { run: 'Chạy lệnh này?', edit: 'Sửa tệp này?', plan: 'Làm theo kế hoạch này?' };

function Slip({ job, part }: { job: Job; part: Extract<Part, { kind: 'ask' }> }) {
  const { id, ask, state, picked } = part;
  const answer = (verdict: 'yes' | 'no', more?: Parameters<typeof decide>[3]) => decide(job.id, id, verdict, more);
  const open = state === 'open';

  if (ask.kind === 'pick') {
    if (!open) {
      return (
        <p className="t-da">
          {ask.question} <b>{picked ?? 'Đã bỏ qua'}</b>
        </p>
      );
    }
    return (
      <section className="t-xin" aria-label={ask.question}>
        <h3>{ask.question}</h3>
        <ul className="t-xin__chon">
          {ask.options.map((one) => (
            <li key={one}>
              <button type="button" onClick={() => answer('yes', { picked: one })}>
                {one}
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (!open && ask.kind !== 'plan') {
    const what = ask.kind === 'run' ? 'chạy' : 'sửa';
    return (
      <p className="t-da">
        {state === 'yes' ? `Bạn đã cho ${what}` : state === 'no' ? `Bạn không cho ${what}` : `Đã bỏ qua việc ${what}`}{' '}
        <code>{ask.kind === 'run' ? ask.command : ask.path}</code>
      </p>
    );
  }

  const change = ask.kind === 'edit' ? diffFile(ask.path, job.now[ask.path], ask.text) : undefined;
  return (
    <section className="t-xin" aria-label={TITLE[ask.kind]}>
      <header>
        <h3>{open ? TITLE[ask.kind] : 'Kế hoạch'}</h3>
        {!open && <span>{state === 'yes' ? 'Bạn đã duyệt' : 'Đã bỏ'}</span>}
        {ask.kind === 'edit' && (
          <>
            <code>{ask.path}</code>
            {change && <Counts add={change.add} del={change.del} />}
          </>
        )}
      </header>
      {ask.kind === 'run' && <pre>{[ask.command, ...(ask.touches ?? []).map((path) => `  ${path}`)].join('\n')}</pre>}
      {ask.kind === 'edit' && (
        <div className="t-xin__ma">
          {change?.patches.map((patch) => (
            <div key={patch.key}>
              {[...patch.dels, ...patch.adds].map((row, i) => (
                <Code key={i} row={row} />
              ))}
            </div>
          ))}
        </div>
      )}
      {ask.kind === 'plan' && (
        <ol>
          {ask.lines.map((line) => (
            <li key={line}>
              <Words text={line} />
            </li>
          ))}
        </ol>
      )}
      {open && (
        <footer>
          <button type="button" className="nut nut--den" onClick={() => answer('yes')}>
            {ask.kind === 'run' ? 'Chạy' : ask.kind === 'edit' ? 'Sửa' : 'Bắt đầu làm'} <kbd>⌘↵</kbd>
          </button>
          {ask.kind === 'run' && (
            <button type="button" className="nut" onClick={() => answer('yes', { always: ask.command })}>
              Luôn cho chạy
            </button>
          )}
          <button type="button" className="nut" onClick={() => answer('no')}>
            {ask.kind === 'plan' ? 'Bỏ kế hoạch' : 'Không cho'} <kbd>Esc</kbd>
          </button>
        </footer>
      )}
    </section>
  );
}

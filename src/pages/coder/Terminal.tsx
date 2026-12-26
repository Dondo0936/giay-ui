import { useEffect, useRef, useState } from 'react';
import { PaneHead } from './Pane';
import { shell } from './shell';
import type { Job } from './tho';

type Line = { command: string; out: string; ok: boolean };
/** Những gì đã in ra ở từng việc, để đi xem chỗ khác rồi quay lại vẫn còn. */
const printed = new Map<string, Line[]>();

/** Lệnh chạy thật trên các tệp của việc. */
export function Terminal({ job }: { job: Job }) {
  const [lines, setLines] = useState(printed.get(job.id) ?? []);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [back, setBack] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const prompt = job.project;

  const show = (next: Line[]) => {
    printed.set(job.id, next);
    setLines(next);
  };
  useEffect(() => {
    // Trình duyệt mới trả về một Promise từ scrollTo, nên không được để effect trả nó ra
    box.current?.scrollTo(0, box.current.scrollHeight);
  }, [lines, busy]);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  const run = async () => {
    const command = text.trim();
    setText('');
    setBack(0);
    if (command === 'clear') return show([]);
    setBusy(true);
    const result = await shell(job.id, command);
    setBusy(false);
    show([...lines, { command, ...result }]);
  };

  return (
    <>
      <PaneHead pane="terminal" title="Terminal" />
      <div
        className="t-lenh"
        ref={box}
        onClick={() => {
          // Đang bôi đen để chép thì thôi
          if (!getSelection()?.toString()) input.current?.focus();
        }}
      >
        {lines.map((line, i) => (
          <div key={i}>
            <p>
              <b>{prompt} $</b> {line.command}
            </p>
            {line.out && <pre data-bad={!line.ok || undefined}>{line.out}</pre>}
          </div>
        ))}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) void run();
          }}
        >
          <b>{prompt} $</b>
          <input
            ref={input}
            value={text}
            aria-label="Lệnh"
            placeholder={lines.length ? undefined : 'help'}
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
              if (!step) return;
              event.preventDefault();
              const at = Math.max(0, Math.min(lines.length, back + step));
              setBack(at);
              setText(at ? lines[lines.length - at].command : '');
            }}
          />
        </form>
      </div>
    </>
  );
}

import { toast } from 'sonner';
import { diffFile } from './diff';
import { arrival, clean, sceneFor, type Event, type Reply, type Scene } from './script';
import { search, shell } from './shell';
import {
  changesTo,
  get,
  jobOf,
  draftsOf,
  newId,
  patchJob,
  pause,
  set,
  write,
  type Ask,
  type Job,
  type Mode,
  type Model,
  type Note,
  type Part,
  type Pin,
  type Step,
  type Turn,
  type Verdict,
} from './tho';

/** Thợ nghĩ kỹ thì lâu hơn. */
const THINK: Record<Model, number> = { master: 1500, main: 900, junior: 400 };

const runs = new Map<string, AbortController>();
const waiting = new Map<string, (answer: { state: Verdict; picked?: string }) => void>();

/* Ghi vào lượt cuối của một việc */

function patchParts(id: string, change: (parts: Part[]) => Part[]) {
  patchJob(id, ({ turns }) => ({
    turns: turns.map((one, i) => (i === turns.length - 1 ? { ...one, parts: change(one.parts) } : one)),
  }));
}

const swapLast = (parts: Part[], part: Part) => [...parts.slice(0, -1), part];

/** Khép lại thứ đang dở: chữ thôi chạy, nhóm bước gập lại, câu hỏi chưa trả lời thì hết hạn. */
const close = (parts: Part[], stopped = false): Part[] =>
  parts.map((part) => {
    if (part.kind === 'text' && part.live) return { kind: 'text', text: part.text };
    if (part.kind === 'ask' && part.state === 'open' && stopped) return { ...part, state: 'expired' };
    if (part.kind !== 'steps' || part.done) return part;
    return {
      ...part,
      stopped,
      done: true,
      steps: part.steps.map((one) => (one.state === 'now' ? { ...one, state: stopped ? 'failed' : 'done' } : one)),
    };
  });

function openStep(id: string, step: Pick<Step, 'kind' | 'what'>) {
  const now: Step = { ...step, id: newId('buoc'), state: 'now' };
  patchParts(id, (parts) => {
    const last = parts.at(-1);
    if (last?.kind === 'steps' && !last.done) return swapLast(parts, { ...last, steps: [...last.steps, now] });
    return [...close(parts), { kind: 'steps', steps: [now] }];
  });
  return (change: Partial<Step>) =>
    patchParts(id, (parts) =>
      parts.map((part) =>
        part.kind === 'steps'
          ? { ...part, steps: part.steps.map((one) => (one.id === now.id ? { ...one, state: 'done', ...change } : one)) }
          : part,
      ),
    );
}

/** Hỏi bạn rồi chờ trả lời. */
async function ask(id: string, what: Ask, signal: AbortSignal) {
  const key = newId('hoi');
  // Nhóm bước gập lại xong rồi mới hỏi, để nút trả lời không chạy khỏi tay bạn
  if (jobOf(id)!.turns.at(-1)?.parts.at(-1)?.kind === 'steps') {
    patchParts(id, close);
    await pause(360, signal);
  }
  patchParts(id, (parts) => [...close(parts), { kind: 'ask', id: key, ask: what, state: 'open' }]);
  patchJob(id, { state: 'wait' });
  const answer = await new Promise<{ state: Verdict; picked?: string }>((done, stop) => {
    waiting.set(key, done);
    signal.addEventListener('abort', () => stop(signal.reason), { once: true });
  }).finally(() => waiting.delete(key));
  patchJob(id, { state: 'busy' });
  await pause(420, signal);
  return answer;
}

/** Trả lời một câu hỏi. always là lần sau cứ chạy lệnh đó. */
export function decide(id: string, key: string, state: 'yes' | 'no', more: { picked?: string; always?: string } = {}) {
  if (!waiting.has(key)) return;
  patchParts(id, (parts) =>
    parts.map((one) => (one.kind === 'ask' && one.id === key ? { ...one, state, picked: more.picked } : one)),
  );
  if (more.always) patchJob(id, (job) => ({ always: [...job.always, more.always!] }));
  waiting.get(key)?.({ state, picked: more.picked });
}

/** Cho hoặc không cho thứ đang hỏi, bằng phím tắt. Câu hỏi chọn thì phải tự chọn. */
export function answerOpen(id: string, state: 'yes' | 'no') {
  const last = jobOf(id)?.turns.at(-1)?.parts.at(-1);
  if (last?.kind === 'ask' && last.state === 'open' && last.ask.kind !== 'pick') decide(id, last.id, state);
}

/** Lệnh chỉ xem, không đổi gì. */
const HARMLESS = /^(ls|cat|grep|pwd|git (status|diff|log|branch))\b/;
const mustAsk = (job: Job, event: Extract<Event, { type: 'run' }>) => {
  if (job.mode === 'auto' || job.always.includes(event.command) || HARMLESS.test(event.command)) return false;
  return event.risky || job.mode === 'ask';
};

async function apply(id: string, event: Event, signal: AbortSignal): Promise<Reply> {
  const job = jobOf(id)!;
  const wait = (ms: number) => pause(ms, signal);
  switch (event.type) {
    case 'title':
      // Tên và nhánh chỉ đặt theo tin đầu tiên. Bạn đã tự đổi tên thì giữ tên của bạn.
      if (job.turns.length > 1) return;
      patchJob(id, { branch: event.branch, title: job.title === job.turns[0]?.text ? event.text : job.title });
      return;
    case 'think':
      patchJob(id, { doing: event.text });
      return void (await wait(THINK[job.model]));
    case 'plan': {
      if (job.mode === 'plan') {
        const { state } = await ask(id, { kind: 'plan', lines: event.lines }, signal);
        if (state !== 'yes') return { ok: false };
        patchJob(id, { mode: 'edits' });
      }
      patchJob(id, { todo: event.lines.map((text) => ({ text, state: 'todo' })) });
      return { ok: true };
    }
    case 'at':
      patchJob(id, ({ todo }) => ({
        todo: todo.map((one, i) => ({ ...one, state: i < event.index ? 'done' : i === event.index ? 'now' : 'todo' })),
      }));
      return;
    case 'say': {
      patchParts(id, (parts) => [...close(parts), { kind: 'text', text: '', live: true }]);
      for (const word of event.text.split(/(?<=\s)/)) {
        await wait(26);
        patchParts(id, (parts) => {
          const last = parts.at(-1);
          return last?.kind === 'text' ? swapLast(parts, { ...last, text: last.text + word }) : parts;
        });
      }
      patchParts(id, close);
      return void (await wait(200));
    }
    case 'read': {
      const done = openStep(id, { kind: 'read', what: event.path });
      patchJob(id, { doing: `Đang đọc ${event.path}` });
      await wait(480);
      done(job.now[event.path] === undefined ? { state: 'failed', out: 'Tệp này không còn' } : {});
      return;
    }
    case 'find': {
      const done = openStep(id, { kind: 'find', what: event.words });
      patchJob(id, { doing: `Đang tìm ${event.words}` });
      await wait(600);
      const found = search(jobOf(id)!.now, event.words);
      done({ out: found.join('\n') });
      return { count: found.length };
    }
    case 'edit': {
      if (job.mode === 'ask') {
        const { state } = await ask(id, { kind: 'edit', path: event.path, text: event.text }, signal);
        if (state !== 'yes') return { ok: false };
      }
      const done = openStep(id, { kind: 'edit', what: event.path });
      patchJob(id, { doing: `Đang sửa ${event.path}` });
      await wait(900);
      const change = diffFile(event.path, jobOf(id)!.now[event.path], event.text);
      write(id, { [event.path]: event.text });
      done({ add: change?.add ?? 0, del: change?.del ?? 0 });
      await wait(350);
      return { ok: true };
    }
    case 'run': {
      if (mustAsk(job, event)) {
        const { state } = await ask(id, { kind: 'run', command: event.command, touches: event.touches }, signal);
        if (state !== 'yes') return { ok: false };
      }
      const done = openStep(id, { kind: 'run', what: event.command });
      patchJob(id, { doing: `Đang chạy ${event.command}` });
      const [result] = await Promise.all([shell(id, event.command), wait(1100)]);
      done({ out: result.out, state: result.ok ? 'done' : 'failed' });
      return result;
    }
    case 'pick': {
      const { picked } = await ask(id, { kind: 'pick', question: event.question, options: event.options }, signal);
      return { picked };
    }
    case 'view':
      patchParts(id, (parts) => [...close(parts), { kind: 'view' }]);
      return;
    case 'fixed':
      patchJob(id, ({ notes }) => ({
        notes: notes.map((one) => (event.notes.includes(one.id) ? { ...one, state: 'done' } : one)),
      }));
      return;
    case 'hint':
      patchJob(id, { hint: event.text });
  }
}

/* Chạy một lượt */

async function start(id: string, scene: Scene, { text = '', notes = [] as Note[] } = {}) {
  const control = new AbortController();
  runs.set(id, control);
  patchJob(id, { state: 'busy', hint: undefined, todo: [], doing: 'Đang nghĩ', at: Date.now() });
  const { mode, good } = jobOf(id)!;
  const events = scene({ files: () => jobOf(id)!.now, mode, good, notes, text });
  try {
    let reply: Reply;
    for (;;) {
      const { value, done } = await events.next(reply);
      control.signal.throwIfAborted();
      if (done) break;
      reply = await apply(id, value, control.signal);
    }
    patchParts(id, close);
    patchJob(id, ({ now }) => ({ good: now }));
  } catch (error) {
    // stop() đã khép lại lượt này rồi
    if (!control.signal.aborted) throw error;
  }
  // Đã có lượt khác thay chỗ thì để lượt đó lo
  if (runs.get(id) !== control) return;
  runs.delete(id);
  const job = jobOf(id);
  if (!job) return;
  patchJob(id, { state: 'idle', doing: undefined, todo: [], at: Date.now(), unread: get().open !== id });
  if (job.queue.length && !control.signal.aborted) {
    const [next, ...queue] = job.queue;
    patchJob(id, { queue });
    send(id, next.text, next.pins);
  }
}

const addTurn = (id: string, turn: Omit<Turn, 'id' | 'at' | 'parts' | 'before'>) =>
  patchJob(id, ({ turns, now }) => ({
    turns: [...turns, { ...turn, id: newId('luot'), at: Date.now(), parts: [], before: now }],
  }));

export function send(id: string, text: string, pins?: Pin[]) {
  const job = jobOf(id)!;
  // Đang hỏi thì câu gõ vào là câu trả lời
  const last = job.turns.at(-1)?.parts.at(-1);
  if (job.state === 'wait' && last?.kind === 'ask' && last.ask.kind === 'pick') {
    decide(id, last.id, 'yes', { picked: text });
    return;
  }
  if (job.state === 'busy') {
    patchJob(id, ({ queue }) => ({ queue: [...queue, { text, pins }] }));
    return;
  }
  // Đang chờ duyệt mà nhắn việc khác thì câu hỏi cũ hết hạn
  stop(id);
  if (text.startsWith('!')) return void runAlone(id, text.slice(1).trim());
  addTurn(id, { text, pins });
  void start(id, sceneFor(text, job.project, []), { text });
}

/** Tin bắt đầu bằng ! là lệnh bạn tự chạy, Thợ không làm gì. */
async function runAlone(id: string, command: string) {
  addTurn(id, { text: `!${command}` });
  const done = openStep(id, { kind: 'run', what: command });
  const { ok, out } = await shell(id, command);
  done({ out, state: ok ? 'done' : 'failed' });
  patchParts(id, close);
}

export function stop(id: string) {
  const control = runs.get(id);
  if (!control) return;
  runs.delete(id);
  control.abort();
  patchParts(id, (parts) => close(parts, true));
  patchJob(id, { state: 'idle', doing: undefined, todo: [] });
}

/** Bạn bấm dừng. Tin đang chờ thì về lại ô nhắn, để không tự chạy và cũng không mất. */
export function halt(id: string) {
  const { queue } = jobOf(id)!;
  stop(id);
  if (!queue.length) return;
  patchJob(id, ({ pins = [] }) => ({
    queue: [],
    draft: queue.map((one) => one.text).join('\n'),
    pins: [...pins, ...queue.flatMap((one) => one.pins ?? [])],
  }));
}

/** Gửi mọi nhận xét đang viết, có thể kèm một câu. */
export function sendNotes(id: string, text = '', pins?: Pin[]) {
  const job = jobOf(id)!;
  const notes = draftsOf(job);
  if (!notes.length || job.state === 'busy') return;
  stop(id);
  patchJob(id, ({ notes: all }) => ({
    notes: all.map((one) => (notes.includes(one) ? { ...one, state: 'sent' } : one)),
  }));
  addTurn(id, { text, pins, notes: notes.map(({ id: note, path, at, text }) => ({ id: note, path, line: at + 1, text })) });
  void start(id, sceneFor(text, job.project, notes), { text, notes });
}

/** Quay lại trước một tin: tệp và khung chat về đúng lúc đó, tin thì về lại ô nhắn. Trả về cách hoàn tác. */
export function rewind(id: string, turn: string) {
  stop(id);
  const job = jobOf(id)!;
  const at = job.turns.findIndex((one) => one.id === turn);
  const { before, text, pins } = job.turns[at];
  write(id, changesTo(job.now, before));
  // Nhận xét gửi sau lúc đó thì về lại bản nháp
  const undone = job.turns.slice(at).flatMap((one) => one.notes?.map((note) => note.id) ?? []);
  patchJob(id, ({ notes }) => ({
    turns: job.turns.slice(0, at),
    draft: text,
    pins,
    queue: [],
    notes: notes.map((one) => (undone.includes(one.id) ? { ...one, state: 'draft' } : one)),
  }));
  return () => patchJob(id, { ...job, draft: '' });
}

/* Việc */

export function openJob(id: string | null) {
  set((now) => ({ ...now, open: id }));
  if (id) patchJob(id, { unread: false });
}

type Fresh = { project: string; mode: Mode; model: Model; pins?: Pin[] };
export function createJob(text: string, { project, mode, model, pins }: Fresh) {
  const { files } = get().projects[project];
  const id = newId('viec');
  const job: Job = {
    id,
    project,
    title: text,
    branch: `tho/${id}`,
    mode,
    model,
    turns: [],
    main: files,
    head: files,
    now: files,
    kept: [],
    notes: [],
    todo: [],
    state: 'idle',
    commits: [],
    queue: [],
    always: [],
    at: Date.now(),
  };
  set((now) => ({ ...now, jobs: [job, ...now.jobs], open: id }));
  send(id, text, pins);
}

export function archive(id: string) {
  stop(id);
  patchJob(id, { archived: true });
  const { open, jobs } = get();
  if (open === id) openJob(jobs.find((one) => !one.archived)?.id ?? null);
  toast(`Đã cất ${jobOf(id)!.title}`, {
    action: {
      label: 'Hoàn tác',
      onClick: () => {
        patchJob(id, { archived: false });
        openJob(id);
      },
    },
  });
}

/* Lúc mở trang: một việc đang chờ bạn, một việc đang làm */

let began = false;
export function begin() {
  if (began) return;
  began = true;
  void start('don-anh', clean);
  void start('gio-vao', arrival);
}

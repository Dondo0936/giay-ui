import { toast } from 'sonner';
import {
  botOf,
  get,
  newId,
  patchBot,
  patchCard,
  patchMessage,
  set,
  type Bot,
  type Card,
  type Doc,
  type Message,
  type Part,
} from './hoi';
import { appOf, HOME } from './sample';
import { huntPrice, sceneFor, waitOrder, type Context, type Event, type Scene } from './script';

/** ?nhip=4 cho kịch bản chạy nhanh gấp bốn. Tiện lúc thử và lúc quay phim. */
const PACE = Number(new URLSearchParams(location.search).get('nhip')) || 1;

/** message là tin đang được viết vào, asked là tin đang được trả lời, waits là tấm phiếu đang chờ người dùng. */
type Run = { control: AbortController; message: string; asked?: string; waits?: string };
const runs = new Map<string, Run>();
/** Khóa là "mã khung chat:mã phiếu", vì hai trợ lý có thể cùng chờ một ứng dụng. */
const waiting = new Map<string, (value: unknown) => void>();

export const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((done, stop) => {
    const cancel = () => {
      clearTimeout(timer);
      stop(signal!.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      done();
    }, ms / PACE);
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, { once: true });
  });

/* Ghi sự kiện vào kho */

function patchParts(chat: string, change: (parts: Part[]) => Part[]) {
  const run = runs.get(chat);
  if (run) patchMessage(chat, run.message, (one) => ({ ...one, parts: change(one.parts) }));
}

/** Mở một tin mới để viết vào, đứng trước các tin còn đang chờ. */
function openMessage(chat: string, from: string) {
  const run = runs.get(chat);
  const message: Message = { id: newId('tin'), from, at: Date.now(), parts: [], answers: run?.asked };
  if (run) run.message = message.id;
  patchBot(chat, ({ messages }) => ({
    messages: [...messages.filter((one) => !one.state), message, ...messages.filter((one) => one.state)],
  }));
}

/** Câu trả lời này đã tạo ra thứ còn nằm lại, nên không làm lại được nữa. */
function keep(chat: string) {
  const run = runs.get(chat);
  if (run) patchMessage(chat, run.message, (one) => ({ ...one, kept: true }));
}

/** Đóng việc đang làm dở: bước cuối thành xong, ghi lại đã mất bao lâu. */
const closeSteps = (parts: Part[], stopped = false): Part[] =>
  parts.map((part) => {
    if (part.kind === 'text' && part.live) return { kind: 'text', text: part.text };
    if (part.kind !== 'steps' || part.took !== undefined) return part;
    return {
      ...part,
      stopped,
      took: Math.max(1, Math.round(((Date.now() - part.began) * PACE) / 1000)),
      steps: part.steps.map((one) => (one.state === 'now' ? { ...one, state: stopped ? 'failed' : 'done' } : one)),
    };
  });

const swapLast = (parts: Part[], part: Part) => [...parts.slice(0, -1), part];

function apply(chat: string, event: Event) {
  const bot = botOf(chat);
  if (!bot) return;
  if (['remember', 'job', 'file', 'routine'].includes(event.type)) keep(chat);
  switch (event.type) {
    case 'turn':
      patchParts(chat, closeSteps);
      openMessage(chat, event.from);
      break;
    case 'think':
      patchBot(chat, { mood: 'think', doing: event.text });
      break;
    case 'step':
      patchBot(chat, { mood: 'work', doing: event.text });
      patchParts(chat, (parts) => {
        const { type, ...step } = event;
        const now = { ...step, id: newId('buoc'), state: 'now' as const };
        const part = parts.at(-1);
        if (part?.kind !== 'steps' || part.took !== undefined) {
          return [...closeSteps(parts), { kind: 'steps', steps: [now], began: Date.now() }];
        }
        const before = part.steps.map((one) => (one.state === 'now' ? { ...one, state: 'done' as const } : one));
        return swapLast(parts, { ...part, steps: [...before, now] });
      });
      break;
    case 'fail':
      patchParts(chat, (parts) => {
        const part = parts.at(-1);
        if (part?.kind !== 'steps') return parts;
        const steps = part.steps.map((one) =>
          one.state === 'now' ? { ...one, state: 'failed' as const, detail: event.detail } : one,
        );
        return swapLast(parts, { ...part, steps });
      });
      break;
    case 'say':
      if (bot.mood !== 'work') patchBot(chat, { mood: 'work' });
      patchParts(chat, (parts) => {
        const part = parts.at(-1);
        if (part?.kind === 'text' && part.live) return swapLast(parts, { ...part, text: part.text + event.text });
        return [...closeSteps(parts), { kind: 'text', text: event.text, live: true }];
      });
      break;
    case 'end':
      patchParts(chat, closeSteps);
      break;
    case 'card':
      patchParts(chat, (parts) => [...closeSteps(parts), { kind: 'card', card: event.card }]);
      break;
    case 'screen':
      patchBot(chat, ({ screen }) => ({
        screen: {
          ...screen,
          ...event.change,
          values: event.change.page
            ? (event.change.values ?? screen.values)
            : { ...screen.values, ...event.change.values },
        },
      }));
      break;
    case 'remember':
      patchBot(chat, ({ memory }) => ({ memory: [...memory, event.text] }));
      break;
    case 'job':
      patchBot(chat, { job: event.text });
      break;
    case 'file':
      patchBot(chat, ({ files }) => ({ files: [event.doc, ...files] }));
      break;
    case 'routine':
      patchBot(chat, ({ routines }) => ({ routines: [...routines, event.routine] }));
      break;
    case 'suggest':
      patchBot(chat, { suggests: event.texts });
      break;
  }
}

/* Chạy kịch bản */

type Start = { text?: string; files?: string[]; asked?: string; resume?: boolean };

async function start(chat: string, scene: Scene, { text = '', files = [], asked, resume }: Start = {}) {
  const run: Run = { control: new AbortController(), message: botOf(chat)!.messages.at(-1)?.id ?? '', asked };
  const { signal } = run.control;
  runs.set(chat, run);
  const bot = botOf(chat)!;
  patchBot(chat, { suggests: [], mood: 'think', doing: 'Đang nghĩ', screen: HOME });
  if (!resume && !bot.members) openMessage(chat, chat);

  // Phiếu có sẵn từ lúc mở trang thì khỏi báo, các lần chờ sau đó vẫn báo
  let quiet = resume;
  const ctx: Context = {
    text,
    files,
    bot: () => botOf(chat)!,
    sleep: (ms) => pause(ms, signal),
    answer: <T>(key: string, why: string) =>
      new Promise<T>((done, stop) => {
        // Vừa nối xong ứng dụng ở chỗ khác thì khỏi hỏi nữa
        const card = openCard(botOf(chat)!, key);
        if (card?.kind === 'connect' && get().apps[card.app] === 'on') {
          patchCard(chat, card.id, { state: 'yes' });
          done(true as T);
          return;
        }
        patchParts(chat, closeSteps);
        patchBot(chat, { mood: 'wait', doing: why });
        if (!quiet) nudge(chat, why);
        quiet = false;
        run.waits = key;
        waiting.set(`${chat}:${key}`, done as (value: unknown) => void);
        const cancel = () => {
          waiting.delete(`${chat}:${key}`);
          stop(signal.reason);
        };
        signal.addEventListener('abort', cancel, { once: true });
      }).finally(() => {
        run.waits = undefined;
      }),
    hand: (other, task) => {
      keep(chat);
      send(other, task, { from: chat });
    },
  };

  try {
    for await (const event of scene(ctx)) {
      if (signal.aborted) break;
      apply(chat, event);
    }
  } catch (error) {
    if (!signal.aborted) throw error;
  }
  if (runs.get(chat) !== run) return;
  patchParts(chat, (parts) => closeSteps(parts, signal.aborted));
  runs.delete(chat);
  finish(chat, signal.aborted);
}

function finish(chat: string, stopped: boolean) {
  if (!botOf(chat)) return;
  // Bị dừng trước khi kịp nói gì thì bỏ tin rỗng đi
  patchBot(chat, (now) => ({ messages: now.messages.filter((one) => one.parts.length || one.files) }));
  patchBot(chat, { mood: stopped ? 'idle' : 'done', doing: undefined, screen: HOME });
  if (stopped) note(chat, 'Bạn đã dừng việc này');
  else {
    nudge(chat, 'Đã làm xong');
    setTimeout(() => {
      if (botOf(chat)?.mood === 'done') patchBot(chat, { mood: 'idle' });
    }, 2600);
  }
  takeNext(chat);
}

/** Làm tới tin đang chờ. Mất mạng thì tin đó thành chưa gửi, có mạng lại mới gửi. */
function takeNext(chat: string) {
  const next = botOf(chat)!.messages.find((one) => one.state === 'queued');
  if (!next) return;
  if (!get().online) {
    patchBot(chat, ({ messages }) => ({
      messages: messages.map((one) => (one.state === 'queued' ? { ...one, state: 'failed' } : one)),
    }));
    return;
  }
  // Tin đang chờ xuống cuối, ngay trước câu trả lời của nó
  patchBot(chat, (now) => ({
    messages: [...now.messages.filter((one) => one !== next), { ...next, state: undefined, at: Date.now() }],
  }));
  answer(chat, next);
}

/** Không nhìn thấy khung chat này thì báo bằng dấu chấm và một dòng thông báo. */
function nudge(chat: string, what: string) {
  const { open, view } = get();
  if (open === chat && (view === 'chat' || !matchMedia('(max-width: 719px)').matches)) return;
  patchBot(chat, { unread: true });
  toast(`${botOf(chat)!.name}: ${what.toLowerCase()}`, {
    id: `goi-${chat}`,
    action: { label: 'Xem', onClick: () => openChat(chat) },
  });
}

const words = (message: Message) => message.parts.map((part) => (part.kind === 'text' ? part.text : '')).join(' ');

function answer(chat: string, message: Message) {
  const text = words(message);
  const files = message.files?.map((one) => one.name);
  void start(chat, sceneFor(botOf(chat)!, text), { text, files, asked: message.id });
}

/* Những việc người dùng làm */

export function note(chat: string, text: string) {
  patchBot(chat, (bot) => ({
    messages: [...bot.messages, { id: newId('ghi'), from: 'note', at: Date.now(), parts: [{ kind: 'text', text }] }],
  }));
}

type Extra = { files?: Doc[]; reply?: Message['reply']; from?: string };

export function send(chat: string, text: string, { files, reply, from = 'me' }: Extra = {}) {
  const bot = botOf(chat);
  if (!bot) return;
  const run = runs.get(chat);
  const asked = run?.waits;
  const card = asked && openCard(bot, asked);
  const { online } = get();
  const line = bot.messages.some((one) => one.state === 'queued');
  const message: Message = {
    id: newId('tin'),
    from,
    at: Date.now(),
    parts: text ? [{ kind: 'text', text }] : [],
    files: files?.length ? files : undefined,
    reply,
    state: !online ? 'failed' : (run && !asked) || line ? 'queued' : undefined,
  };
  // Đang hỏi thì câu gõ vào là câu trả lời
  if (card && card.kind === 'question' && text && online) {
    patchCard(chat, card.id, { state: 'yes', picked: text });
    push(chat, { ...message, state: undefined });
    openMessage(chat, chat);
    tell(chat, card.id, text);
    return;
  }
  // Đang chờ duyệt mà nhắn việc khác thì phiếu cũ hết hạn
  if (asked && online) {
    runs.delete(chat);
    run!.control.abort();
    if (card) patchCard(chat, card.id, { state: 'expired' });
  }
  push(chat, message);
  if (!message.state) answer(chat, message);
  // Có tin xếp hàng từ trước thì tin đó tới lượt trước
  else if (!runs.has(chat)) takeNext(chat);
}

function push(chat: string, message: Message) {
  patchBot(chat, (bot) => ({ messages: [...bot.messages, message] }));
}

function openCard(bot: Bot, key: string): Extract<Card, { state: unknown }> | undefined {
  for (const message of bot.messages) {
    for (const part of message.parts) {
      if (part.kind !== 'card' || !('state' in part.card) || part.card.state !== 'open') continue;
      if (part.card.id === key || (part.card.kind === 'connect' && `app:${part.card.app}` === key)) return part.card;
    }
  }
}

function tell(chat: string, key: string, value: unknown) {
  waiting.get(`${chat}:${key}`)?.(value);
  waiting.delete(`${chat}:${key}`);
}

/** Trả lời một tấm phiếu. */
export function settle(chat: string, card: Card, state: 'yes' | 'no', value: unknown, change: object = {}) {
  patchCard(chat, card.id, { state, ...change });
  tell(chat, card.kind === 'connect' ? `app:${card.app}` : card.id, value);
}

export function stop(chat: string) {
  runs.get(chat)?.control.abort();
}

export function resend(chat: string, id: string) {
  const message = botOf(chat)!.messages.find((one) => one.id === id)!;
  if (!get().online) {
    toast('Vẫn chưa có mạng. Có mạng lại là tin tự gửi.');
    return;
  }
  patchBot(chat, ({ messages }) => ({ messages: messages.filter((one) => one.id !== id) }));
  send(chat, words(message), message);
}

function resendAll(chat: string) {
  for (const one of botOf(chat)!.messages) if (one.state === 'failed') resend(chat, one.id);
}

/**
 * Mã của tin có thể làm lại câu trả lời, nếu có. Phải là tin cuối bạn nhắn và đã được trả lời.
 * Phiếu đã trả lời là bằng chứng, tệp và lịch đã tạo thì còn đó, nên những câu ấy không làm lại.
 */
export function redoOf(bot: Bot) {
  const talk = bot.messages.filter((one) => one.from !== 'note' && !one.state);
  const asked = talk.at(-1)?.answers;
  if (!asked || talk.findLast((one) => !one.answers)?.id !== asked) return;
  const settled = (part: Part) => part.kind === 'card' && 'state' in part.card && part.card.state !== 'open';
  if (talk.some((one) => one.answers === asked && (one.kept || one.parts.some(settled)))) return;
  return asked;
}

/** Làm lại câu trả lời cho tin asked. Chỉ bỏ câu trả lời cũ, các tin khác giữ nguyên. */
export function again(chat: string, asked: string) {
  if (runs.has(chat)) return;
  if (!get().online) {
    toast('Đang mất mạng. Có mạng lại thì bạn bấm Làm lại nhé.');
    return;
  }
  const { messages } = botOf(chat)!;
  const from = messages.findIndex((one) => one.id === asked);
  patchBot(chat, {
    messages: messages.filter((one, i) => one.answers !== asked && !(one.from === 'note' && i > from)),
  });
  answer(chat, messages[from]);
}

export function runScene(chat: string, scene: Scene) {
  void start(chat, scene);
}

/** Trợ lý tự gửi một tấm phiếu, không cần chạy kịch bản. */
export function post(chat: string, card: Card) {
  push(chat, { id: newId('tin'), from: chat, at: Date.now(), parts: [{ kind: 'card', card }] });
}

export const isBusy = (bot: Bot) => bot.mood === 'think' || bot.mood === 'work';

export function openChat(chat: string) {
  if (!botOf(chat)) {
    toast('Trợ lý này đã bị xóa');
    return;
  }
  set((now) => ({ ...now, open: chat, view: 'chat' }));
  patchBot(chat, { unread: false });
}

/** Xóa một trợ lý. Đang chờ bạn thì việc vẫn nằm đó để hoàn tác là chờ tiếp, đang làm dở thì dừng. */
export function removeBot(chat: string) {
  const run = runs.get(chat);
  if (run && !run.waits) {
    runs.delete(chat);
    run.control.abort();
    patchBot(chat, ({ messages }) => ({
      mood: 'idle',
      doing: undefined,
      screen: HOME,
      messages: messages
        .map((one) => ({ ...one, parts: closeSteps(one.parts, true) }))
        .filter((one) => one.parts.length || one.files),
    }));
    note(chat, 'Việc đang làm đã dừng');
  }
  const last = botOf(chat)!;
  const bot: Bot = last.mood === 'done' ? { ...last, mood: 'idle' } : last;
  // Nhóm có trợ lý này thì đổi vỏ, để giao diện đếm lại thành viên
  const recount = (bots: Bot[]) => bots.map((one) => (one.members?.includes(chat) ? { ...one } : one));
  toast.dismiss(`goi-${chat}`);
  set((now) => {
    const left = recount(now.bots.filter((one) => one.id !== chat));
    if (now.open !== chat) return { ...now, bots: left };
    return { ...now, bots: left, open: left.find((one) => one.main)!.id, view: 'list' };
  });
  return {
    undo() {
      set((now) => ({ ...now, bots: [...recount(now.bots), bot].sort((a, b) => a.place - b.place) }));
      openChat(chat);
      settleLinked(chat);
      if (get().online) resendAll(chat);
      if (!runs.has(chat)) takeNext(chat);
    },
    /** Hết hạn hoàn tác thì bỏ hẳn. */
    forget() {
      if (botOf(chat)) return;
      const left = runs.get(chat);
      runs.delete(chat);
      left?.control.abort();
      for (const doc of [...(bot.attached ?? []), ...bot.messages.flatMap((one) => one.files ?? [])]) release(doc);
    },
  };
}

/** Trả lại bộ nhớ của một tệp người dùng đưa vào. */
export function release(doc: Doc) {
  if (doc.content.startsWith('blob:')) URL.revokeObjectURL(doc.content);
}

/* Nối ứng dụng */

const tried = new Set<string>();

export async function link(id: string) {
  const mark = (state: 'linking' | 'failed' | 'on') => set((now) => ({ ...now, apps: { ...now.apps, [id]: state } }));
  mark('linking');
  await pause(1900);
  if (get().apps[id] !== 'linking') return;
  // Ngân hàng luôn hỏng ở lần đầu, để thấy lúc đứt kết nối trông thế nào
  if (id === 'bank' && !tried.has(id)) {
    tried.add(id);
    mark('failed');
    return;
  }
  mark('on');
  toast(`Đã nối ${appOf(id).name}`);
  for (const bot of get().bots) settleLinked(bot.id);
}

/** Phiếu xin nối nào mà ứng dụng đã nối rồi thì đóng dấu luôn. */
function settleLinked(chat: string) {
  for (const part of botOf(chat)!.messages.flatMap((one) => one.parts)) {
    if (part.kind !== 'card' || part.card.kind !== 'connect' || part.card.state !== 'open') continue;
    if (get().apps[part.card.app] === 'on') settle(chat, part.card, 'yes', true);
  }
}

export function unlink(id: string) {
  set((now) => ({ ...now, apps: { ...now.apps, [id]: 'off' } }));
}

/* Lúc mở trang: Kho đang chờ duyệt, Tin đang làm dở */

let begun = false;
export function begin() {
  if (begun) return;
  begun = true;
  void start('kho', waitOrder('don-mau'), { resume: true });
  void start('tin', huntPrice, { asked: botOf('tin')!.messages.at(-1)!.id });
  addEventListener('online', () => {
    set((now) => ({ ...now, online: true }));
    for (const bot of get().bots) resendAll(bot.id);
  });
  addEventListener('offline', () => set((now) => ({ ...now, online: false })));
}

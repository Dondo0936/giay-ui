import { useSyncExternalStore } from 'react';
import { sample } from './sample';

/* Kiểu dữ liệu của cả trang. Nối máy chủ thật thì giữ nguyên các kiểu này. */

export type Shape = 'cop' | 'trau' | 'meo' | 'tho' | 'ga' | 'coc' | 'ca' | 'voi';

/** Đôi mắt trên mặt nạ đổi theo trạng thái này. */
export type Mood = 'idle' | 'think' | 'work' | 'wait' | 'done' | 'sleep';

export type When =
  | { kind: 'week'; days: number[]; time: string }
  | { kind: 'once'; date: string; time: string }
  | { kind: 'event'; event: string };
export type Routine = { id: string; text: string; when: When; on: boolean };

export type Doc = {
  id: string;
  name: string;
  kind: 'table' | 'letter' | 'image' | 'other';
  at: number;
  content: string;
};

export type StepIcon = 'app' | 'weather' | 'write' | 'computer' | 'mail' | 'calendar' | 'web' | 'check' | 'sum';
export type Step = { id: string; icon: StepIcon; text: string; detail?: string; state: 'now' | 'done' | 'failed' };

export type Line = { id: string; name: string; unit: string; count: number; price: number };
export type Verdict = 'open' | 'yes' | 'no' | 'expired';

export type Card =
  | { kind: 'order'; id: string; to: string; lines: Line[]; state: Verdict; rule?: boolean }
  | { kind: 'letter'; id: string; to: string; subject: string; body: string; state: Verdict }
  | { kind: 'connect'; id: string; app: string; state: Verdict }
  | { kind: 'takeover'; id: string; why: string; state: Verdict }
  | { kind: 'question'; id: string; ask: string; options: string[]; picked?: string; state: Verdict }
  | { kind: 'receipt'; id: string; code: string; lines: Line[] }
  | { kind: 'chart'; id: string; title: string; days: { day: string; value: number }[] }
  | {
      kind: 'prices';
      id: string;
      rows: { place: string; price: number; note: string; source: number }[];
      sources: Source[];
    }
  | { kind: 'file'; id: string; doc: Doc }
  | { kind: 'hand'; id: string; tasks: { bot: string; text: string }[] }
  | { kind: 'skill'; id: string; name: string; steps: SkillStep[]; state: Verdict }
  | { kind: 'call'; id: string; seconds: number; lines: { me: boolean; text: string }[] };
/** key là chỗ đã chạm trên máy (mo-shop, bo, dat), value là chữ đã điền vào đó. */
export type SkillStep = { key: string; text: string; value?: string };
export type Source = { title: string; site: string; at: string };

export type Part =
  | { kind: 'text'; text: string; live?: boolean }
  | { kind: 'steps'; steps: Step[]; began: number; took?: number; stopped?: boolean }
  | { kind: 'card'; card: Card };

export type Message = {
  id: string;
  /** 'me' là bạn, 'note' là dòng ghi chú giữa trang, còn lại là mã của trợ lý. */
  from: string;
  at: number;
  parts: Part[];
  files?: Doc[];
  reply?: { from: string; text: string };
  sticker?: string;
  state?: 'queued' | 'failed';
  /** Mã của tin mà tin này trả lời. */
  answers?: string;
  /** Lúc trả lời đã tạo tệp, lịch, lời nhớ hoặc giao việc, nên không làm lại để khỏi tạo thêm lần nữa. */
  kept?: boolean;
};

/** Tệp đang đính kèm. Chưa đọc xong thì viền còn nét đứt. */
export type Attached = Doc & { ready: boolean };

/** Màn hình máy tính của trợ lý. cursor là data-dich của chỗ con trỏ đang chỉ. */
export type Screen = {
  page: 'home' | 'shop' | 'code' | 'bought' | 'sheet' | 'search';
  values: Record<string, string>;
  cursor?: string;
  press: number;
};

export type Bot = {
  id: string;
  /** Thứ tự trong danh sách, để hoàn tác xóa là về đúng chỗ. */
  place: number;
  name: string;
  job: string;
  shape: Shape;
  color: string;
  /** Có thành viên thì đây là một nhóm. Mã của trợ lý đã xóa vẫn nằm lại, để hoàn tác là về nhóm. */
  members?: string[];
  main?: boolean;
  pinned?: boolean;
  hidden?: boolean;
  unread?: boolean;
  /** Đã mở lần nào chưa. Lần đầu mở thì hiện khung chờ. */
  seen?: boolean;
  mood: Mood;
  doing?: string;
  messages: Message[];
  suggests: string[];
  memory: string[];
  rules: string[];
  routines: Routine[];
  files: Doc[];
  screen: Screen;
  /** Tin đang soạn: tệp đính kèm và câu đang trả lời. Đi chỗ khác rồi quay lại vẫn còn. */
  attached?: Attached[];
  quote?: Message['reply'];
};

export type AppState = 'off' | 'linking' | 'on' | 'failed';
export type Skill = { id: string; name: string; steps: SkillStep[] };
export type Hoi = {
  open: string;
  /** Trên điện thoại mỗi lúc chỉ thấy danh sách hoặc khung chat. */
  view: 'list' | 'chat';
  bots: Bot[];
  apps: Record<string, AppState>;
  skills: Skill[];
  online: boolean;
};

/* Kho dữ liệu. Nằm ngoài React để kịch bản chạy lâu vẫn luôn sửa trên bản mới nhất. */

let state: Hoi = sample();
const listeners = new Set<() => void>();

export const get = () => state;

export function set(change: (now: Hoi) => Hoi) {
  state = change(state);
  for (const tell of listeners) tell();
}

function subscribe(tell: () => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}

/** pick phải trả về đúng thứ đang nằm trong kho, đừng tạo mảng hay vật mới. */
export const useHoi = <T>(pick: (now: Hoi) => T) => useSyncExternalStore(subscribe, () => pick(state));

export const botOf = (id: string) => state.bots.find((one) => one.id === id);
export const useBot = (id: string) => useHoi((now) => now.bots.find((one) => one.id === id));

export function patchBot(id: string, change: Partial<Bot> | ((bot: Bot) => Partial<Bot>)) {
  set((now) => ({
    ...now,
    bots: now.bots.map((bot) =>
      bot.id === id ? { ...bot, ...(typeof change === 'function' ? change(bot) : change) } : bot,
    ),
  }));
}

export function patchMessage(chat: string, id: string, change: (message: Message) => Message) {
  patchBot(chat, (bot) => ({ messages: bot.messages.map((one) => (one.id === id ? change(one) : one)) }));
}

export function patchCard(chat: string, id: string, change: object) {
  const swap = (part: Part): Part =>
    part.kind === 'card' && part.card.id === id ? { ...part, card: { ...part.card, ...change } as Card } : part;
  patchBot(chat, (bot) => ({
    messages: bot.messages.map((one) =>
      one.parts.some((part) => part.kind === 'card' && part.card.id === id)
        ? { ...one, parts: one.parts.map(swap) }
        : one,
    ),
  }));
}

let count = 0;
export const newId = (what: string) => `${what}-${++count}`;

/* Chữ nghĩa */

/** "Sổ" và "so" là một: tìm có dấu hay không dấu đều ra. */
export const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D').toLowerCase();

export const matches = (text: string, query: string) =>
  plain(query)
    .split(' ')
    .filter(Boolean)
    .every((word) => plain(text).includes(word));

export const dong = (value: number) => `${value.toLocaleString('vi-VN')} ₫`;
export const sumOf = (lines: Line[]) => lines.reduce((sum, one) => sum + one.count * one.price, 0);
export const clock = (at: number) => new Date(at).toLocaleTimeString('vi-VN', { hour: 'numeric', minute: '2-digit' });
export const length = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function dayName(at: number) {
  const day = new Date(at).toDateString();
  if (day === new Date().toDateString()) return 'Hôm nay';
  if (day === new Date(Date.now() - 864e5).toDateString()) return 'Hôm qua';
  return new Date(at).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });
}

const DAYS = ['chủ nhật', 'thứ hai', 'thứ ba', 'thứ tư', 'thứ năm', 'thứ sáu', 'thứ bảy'];

export function whenText(when: When) {
  if (when.kind === 'event') return `Khi ${when.event}`;
  if (when.kind === 'once') {
    return `Ngày ${new Date(`${when.date}T00:00`).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })} lúc ${when.time}`;
  }
  if (when.days.length === 7) return `Mỗi ngày lúc ${when.time}`;
  const names = [...when.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((day) => DAYS[day]);
  return `Mỗi ${names.join(', ')} lúc ${when.time}`;
}

/** Lần chạy kế tiếp, viết theo cách người ta nói. */
export function nextRun(when: When, now = new Date()) {
  if (when.kind === 'event') return 'Chờ sẵn';
  if (when.kind === 'once')
    return new Date(`${when.date}T${when.time.padStart(5, '0')}`) < now ? 'Đã qua ngày hẹn' : 'Chạy một lần';
  const [hour, minute] = when.time.split(':').map(Number);
  for (let ahead = 0; ahead < 8; ahead++) {
    const day = new Date(now);
    day.setDate(day.getDate() + ahead);
    day.setHours(hour, minute, 0, 0);
    if (day <= now || !when.days.includes(day.getDay())) continue;
    const name =
      ahead === 0 ? 'Hôm nay' : ahead === 1 ? 'Ngày mai' : DAYS[day.getDay()].replace(/^./, (a) => a.toUpperCase());
    return `${name} ${when.time}`;
  }
  return 'Chưa có lịch';
}

export const jobOf = (bot: Bot) => (bot.members ? `Nhóm ${bot.members.filter(botOf).length} trợ lý` : bot.job);

/** Một dòng tóm tắt cho danh sách trợ lý. */
export function lastLine(bot: Bot) {
  const last = bot.messages.findLast((one) => one.from !== 'note');
  if (!last) return jobOf(bot);
  const part = last.parts.at(-1);
  const who = last.from === 'me' ? 'Bạn: ' : bot.members ? `${botOf(last.from)?.name ?? ''}: ` : '';
  if (!part) return last.files ? `${who}${last.files.length} tệp` : jobOf(bot);
  if (part.kind === 'text')
    return (
      who +
      part.text
        .replaceAll('**', '')
        .replace(/\[\d\]/g, '')
        .replace(/\s+/g, ' ')
    );
  if (part.kind === 'steps') return who + (part.steps.at(-1)?.text ?? '');
  const names: Record<Card['kind'], string> = {
    order: 'Đơn hàng',
    letter: 'Thư nháp',
    connect: 'Nối ứng dụng',
    takeover: 'Cần bạn một bước',
    question: 'Đang hỏi bạn',
    receipt: 'Đã đặt hàng',
    chart: 'Biểu đồ',
    prices: 'Bảng so giá',
    file: 'Gửi tệp',
    hand: 'Đã giao việc',
    skill: 'Kỹ năng mới',
    call: 'Cuộc gọi',
  };
  return who + names[part.card.kind];
}

import { useSyncExternalStore } from 'react';
import { diffFile, follow, isBinary, type FileDiff } from './diff';
import { sample } from './sample';

/* Kiểu dữ liệu của cả trang. Nối máy chủ thật thì giữ nguyên các kiểu này. */

/** Đường dẫn và nội dung của mọi tệp trong dự án. */
export type Files = Record<string, string>;

/** Thợ được tự làm tới đâu. */
export type Mode = 'ask' | 'edits' | 'plan' | 'auto';
export type Model = 'master' | 'main' | 'junior';

export type Step = {
  id: string;
  kind: 'read' | 'find' | 'edit' | 'run';
  /** Đường dẫn, chữ cần tìm hoặc câu lệnh. */
  what: string;
  add?: number;
  del?: number;
  out?: string;
  state: 'now' | 'done' | 'failed';
};

export type Verdict = 'open' | 'yes' | 'no' | 'expired';
export type Ask =
  | { kind: 'run'; command: string; touches?: string[] }
  | { kind: 'edit'; path: string; text: string }
  | { kind: 'plan'; lines: string[] }
  | { kind: 'pick'; question: string; options: string[] };

export type Part =
  | { kind: 'text'; text: string; live?: boolean }
  | { kind: 'steps'; steps: Step[]; done?: boolean; stopped?: boolean }
  | { kind: 'ask'; id: string; ask: Ask; state: Verdict; picked?: string }
  /** Có trang để xem thử. */
  | { kind: 'view' };

/** Nhận xét trên một dòng mã. at là số dòng ở bản mới, đếm từ 0. */
export type Note = { id: string; path: string; at: number; text: string; state: 'draft' | 'sent' | 'done' };

/** Thứ ghim kèm tin nhắn: một tệp, hoặc một phần tử chọn từ trang đang chạy. */
export type Pin = { kind: 'file' | 'element'; label: string };

export type Turn = {
  id: string;
  at: number;
  text: string;
  pins?: Pin[];
  notes?: { id: string; path: string; line: number; text: string }[];
  parts: Part[];
  /** Tệp lúc chưa làm gì, để quay lại. */
  before: Files;
};

export type Todo = { text: string; state: 'todo' | 'now' | 'done' };
export type Report = { passed: string[]; failed: { name: string; why: string }[] };
export type Pull = {
  number: number;
  state: 'checking' | 'passed' | 'failed' | 'conflict' | 'merged';
  report?: Report;
};

export type Job = {
  id: string;
  project: string;
  title: string;
  branch: string;
  mode: Mode;
  model: Model;
  turns: Turn[];
  /** Bản ở nhánh main lúc bắt đầu, bản đã commit, và bản đang có trên đĩa. */
  main: Files;
  head: Files;
  now: Files;
  /** Bản gần nhất Thợ làm xong mà chạy được. */
  good?: Files;
  /** Khóa của các chỗ sửa bạn đã xem. */
  kept: string[];
  notes: Note[];
  todo: Todo[];
  state: 'idle' | 'busy' | 'wait';
  doing?: string;
  commits: { id: string; text: string; at: number }[];
  pull?: Pull;
  queue: { text: string; pins?: Pin[] }[];
  /** Câu nên nhắn tiếp, nhấn Tab là điền vào. */
  hint?: string;
  /** Lệnh đã được cho chạy luôn. */
  always: string[];
  draft?: string;
  pins?: Pin[];
  at: number;
  unread?: boolean;
  pinned?: boolean;
  archived?: boolean;
};

export type State = {
  jobs: Job[];
  projects: Record<string, { name: string; files: Files }>;
  /** Mã của việc đang mở. Trống là đang ở trang tạo việc mới. */
  open: string | null;
};

/* Kho trạng thái */

let state: State = sample();
const listeners = new Set<() => void>();

export const get = () => state;
export function set(change: (now: State) => State) {
  state = change(state);
  for (const tell of listeners) tell();
}
const listen = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
export const useTho = <T>(pick: (now: State) => T) => useSyncExternalStore(listen, () => pick(state));

export const jobOf = (id: string | null) => state.jobs.find((one) => one.id === id);
export const useJob = (id: string | null) => useTho((now) => now.jobs.find((one) => one.id === id));

export function patchJob(id: string, change: Partial<Job> | ((job: Job) => Partial<Job>)) {
  set((now) => ({
    ...now,
    jobs: now.jobs.map((one) =>
      one.id === id ? { ...one, ...(typeof change === 'function' ? change(one) : change) } : one,
    ),
  }));
}

/** Đổi các tệp của một việc. Nhận xét bám theo dòng của nó. text trống là xóa tệp. */
export function write(id: string, changes: Record<string, string | undefined>) {
  patchJob(id, (job) => {
    const now = { ...job.now };
    let notes = job.notes;
    for (const [path, text] of Object.entries(changes)) {
      const before = now[path];
      if (text === undefined) delete now[path];
      else now[path] = text;
      if (before === undefined || text === undefined || isBinary(before)) continue;
      notes = notes.map((one) => (one.path === path ? { ...one, at: follow(before, text, one.at) } : one));
    }
    return { now, notes };
  });
}

/* Hàm nhỏ */

let count = 0;
export const newId = (kind: string) => `${kind}-${++count}`;

/** ?nhip=4 cho kịch bản chạy nhanh gấp bốn. Tiện lúc thử và lúc quay phim. */
const PACE = Number(new URLSearchParams(location.search).get('nhip')) || 1;
/** Chờ một lúc, bị dừng giữa chừng thì báo lỗi. */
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

/** Nhận xét đang viết, chưa gửi. Tệp không còn khác main thì nhận xét của nó cũng ẩn theo. */
export const draftsOf = (job: Job) =>
  job.notes.filter(
    (one) => one.state === 'draft' && job.now[one.path] !== undefined && job.now[one.path] !== job.main[one.path],
  );

/** Bỏ dấu để tìm: gõ "chia tien" cũng ra "Chia tiền". */
export const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D').toLowerCase();
export const matches = (text: string, query: string) =>
  plain(query)
    .split(/\s+/)
    .every((word) => plain(text).includes(word));

const memo = new Map<string, { before?: string; after?: string; diff?: FileDiff }>();
/** Mọi tệp khác nhau giữa hai bản. Tệp nào không đổi từ lần trước thì dùng lại kết quả cũ. */
export function diffAll(slot: string, before: Files, after: Files): FileDiff[] {
  const paths = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  return paths.flatMap((path) => {
    const key = `${slot}\n${path}`;
    const old = memo.get(key);
    if (!old || old.before !== before[path] || old.after !== after[path]) {
      memo.set(key, { before: before[path], after: after[path], diff: diffFile(path, before[path], after[path]) });
    }
    return memo.get(key)!.diff ?? [];
  });
}

export const sameFiles = (a: Files, b: Files) =>
  Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((path) => a[path] === b[path]);

/** Những tệp phải đổi để từ bản này thành bản kia. Trống là xóa tệp. */
export const changesTo = (from: Files, to: Files) =>
  Object.fromEntries(
    [...new Set([...Object.keys(from), ...Object.keys(to)])]
      .filter((path) => from[path] !== to[path])
      .map((path) => [path, to[path] as string | undefined]),
  );

export const sumOf = (files: FileDiff[]) => ({
  add: files.reduce((all, one) => all + one.add, 0),
  del: files.reduce((all, one) => all + one.del, 0),
});

export function ago(at: number) {
  const minutes = Math.round((Date.now() - at) / 60_000);
  if (minutes < 1) return 'Mới';
  if (minutes < 60) return `${minutes} phút`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} giờ`;
  return `${Math.round(minutes / 60 / 24)} ngày`;
}

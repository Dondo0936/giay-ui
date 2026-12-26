/* So hai bản của một tệp và chia thành từng chỗ sửa. Hàm thuần, lấy riêng ra dùng được. */

export type Row = {
  kind: 'same' | 'add' | 'del';
  text: string;
  /** Số dòng, đếm từ 0, ở bản cũ và bản mới. */
  old?: number;
  now?: number;
  /** Khoảng chữ thật sự khác, khi chỉ một phần của dòng đổi. */
  mark?: [from: number, to: number];
};

/** Một chỗ sửa: thay các dòng dels ở bản cũ bằng các dòng adds ở bản mới. */
export type Patch = { key: string; path: string; old: number; now: number; dels: Row[]; adds: Row[] };
export type Block = { kind: 'same'; rows: Row[] } | { kind: 'patch'; patch: Patch };
export type FileDiff = {
  path: string;
  state: 'new' | 'gone' | 'edit';
  blocks: Block[];
  patches: Patch[];
  add: number;
  del: number;
};

/** Tệp không phải chữ được ghi là "\0" kèm số KB. */
export const isBinary = (text = '') => text.startsWith('\0');

export const toLines = (text = '') => (text ? text.replace(/\n$/, '').split('\n') : []);
export const toText = (lines: string[]) => (lines.length ? `${lines.join('\n')}\n` : '');

/** Các dòng chung dài nhất của a và b, trả về từng cặp vị trí. */
function common(a: string[], b: string[]) {
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a.at(-1 - tail) === b.at(-1 - tail)) tail++;

  const rows = a.length - head - tail;
  const cols = b.length - head - tail;
  const best = Array.from({ length: rows + 1 }, () => new Uint32Array(cols + 1));
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      best[i][j] =
        a[head + i] === b[head + j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  const pairs: [number, number][] = Array.from({ length: head }, (_, i) => [i, i]);
  for (let i = 0, j = 0; i < rows && j < cols; ) {
    if (a[head + i] === b[head + j]) pairs.push([head + i++, head + j++]);
    else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  for (let i = tail; i > 0; i--) pairs.push([a.length - i, b.length - i]);
  return pairs;
}

type Span = { old: number; dels: number; now: number; adds: number };

/** Chỗ khác nhau giữa a và b, theo vị trí dòng. */
export function spans(a: string[], b: string[]): Span[] {
  const found: Span[] = [];
  let i = 0;
  let j = 0;
  for (const [x, y] of [...common(a, b), [a.length, b.length] as const]) {
    if (x > i || y > j) found.push(slide(b, { old: i, dels: x - i, now: j, adds: y - j }, a.length - x));
    i = x + 1;
    j = y + 1;
  }
  return found;
}

/** Đoạn chỉ thêm vào có thể trượt lên xuống mà kết quả không đổi. Chọn chỗ đọc xuôi mắt: trọn một khối, dòng trống ở cuối. */
function slide(b: string[], span: Span, after: number): Span {
  if (span.dels || !span.adds) return span;
  const score = (at: number) => {
    const first = b[at];
    const last = b[at + span.adds - 1];
    return (/^\S/.test(first) ? 2 : 0) + (last === '' ? 2 : 0) + (/^\s*(\/\*\*|<\w)/.test(first) ? 1 : 0);
  };
  let best = 0;
  for (let up = 1; up <= span.old && b[span.now - up] === b[span.now - up + span.adds]; up++) {
    if (score(span.now - up) > score(span.now + best)) best = -up;
  }
  for (let down = 1; down <= after && b[span.now + down - 1] === b[span.now + down - 1 + span.adds]; down++) {
    if (score(span.now + down) > score(span.now + best)) best = down;
  }
  return { ...span, old: span.old + best, now: span.now + best };
}

/** Phần chữ khác nhau của hai dòng gần giống nhau. */
function mark(before: string, after: string): Pick<Row, 'mark'>[] {
  let head = 0;
  while (head < before.length && before[head] === after[head]) head++;
  let tail = 0;
  const room = Math.min(before.length, after.length) - head;
  while (tail < room && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  // Giống nhau quá ít thì tô cả dòng cũng như không
  if (before.slice(0, head).trim().length + tail < Math.max(before.length, after.length) / 3) return [{}, {}];
  return [{ mark: [head, before.length - tail] }, { mark: [head, after.length - tail] }];
}

export function diffFile(path: string, before: string | undefined, after: string | undefined): FileDiff | undefined {
  if (before === after) return;
  const state = before === undefined ? 'new' : after === undefined ? 'gone' : 'edit';
  if (isBinary(before) || isBinary(after)) return { path, state, blocks: [], patches: [], add: 0, del: 0 };

  const a = toLines(before);
  const b = toLines(after);
  const blocks: Block[] = [];
  const patches: Patch[] = [];
  let i = 0;
  let j = 0;
  const same = (until: number) => {
    const rows: Row[] = [];
    while (i < until) rows.push({ kind: 'same', text: a[i], old: i++, now: j++ });
    if (rows.length) blocks.push({ kind: 'same', rows });
  };
  for (const span of spans(a, b)) {
    same(span.old);
    const dels: Row[] = a.slice(i, i + span.dels).map((text, n) => ({ kind: 'del', text, old: i + n }));
    const adds: Row[] = b.slice(j, j + span.adds).map((text, n) => ({ kind: 'add', text, now: j + n }));
    if (dels.length === adds.length) {
      dels.forEach((del, n) => {
        const [old, now] = mark(del.text, adds[n].text);
        Object.assign(del, old);
        Object.assign(adds[n], now);
      });
    }
    const key = JSON.stringify([path, dels.map((one) => one.text), adds.map((one) => one.text)]);
    const patch = { key, path, old: i, now: j, dels, adds };
    patches.push(patch);
    blocks.push({ kind: 'patch', patch });
    i += span.dels;
    j += span.adds;
  }
  same(a.length);
  const sum = (list: 'adds' | 'dels') => patches.reduce((all, one) => all + one[list].length, 0);
  return { path, state, blocks, patches, add: sum('adds'), del: sum('dels') };
}

/** Hoàn lại một chỗ sửa: trả các dòng cũ về chỗ. */
export function unpatch(after: string, patch: Patch) {
  const lines = toLines(after);
  lines.splice(patch.now, patch.adds.length, ...patch.dels.map((one) => one.text));
  return toText(lines);
}

/** Dòng số n của bản trước đang nằm ở đâu trong bản sau. */
export function follow(before: string, after: string, n: number) {
  const a = toLines(before);
  const b = toLines(after);
  let shift = 0;
  for (const span of spans(a, b)) {
    if (n < span.old) break;
    if (n < span.old + span.dels) {
      const at = span.now + Math.min(n - span.old, span.adds - 1);
      return Math.max(0, Math.min(at, b.length - 1));
    }
    shift = span.now + span.adds - (span.old + span.dels);
  }
  return n + shift;
}

/** Gộp hai nhánh cùng tách ra từ base. Hai bên sửa chồng lên nhau thì trả về undefined, còn force thì chỗ đó lấy theirs. */
export function merge(base: string, ours: string, theirs: string, force = false): string | undefined {
  const root = toLines(base);
  const read = (text: string) => {
    const lines = toLines(text);
    return spans(root, lines).map((one) => ({ ...one, put: lines.slice(one.now, one.now + one.adds) }));
  };
  const mine = read(theirs);
  const hits = (a: Span) => mine.some((b) => a.old < b.old + b.dels && b.old < a.old + a.dels);
  const all = [...read(ours).filter((one) => !force || !hits(one)), ...mine]
    .sort((x, y) => x.old - y.old || x.dels - y.dels);
  const out: string[] = [];
  let at = 0;
  let last: (typeof all)[number] | undefined;
  for (const one of all) {
    if (last && one.old === last.old && one.dels === last.dels && toText(one.put) === toText(last.put)) continue;
    if (one.old < at) return;
    out.push(...root.slice(at, one.old), ...one.put);
    at = one.old + one.dels;
    last = one;
  }
  return toText([...out, ...root.slice(at)]);
}

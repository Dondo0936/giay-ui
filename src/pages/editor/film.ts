/**
 * Phép dựng phim, không dính tới giao diện: vào một bộ phim, ra một bộ phim mới.
 *
 * Phim có một hàng cảnh nối đuôi nhau, không bao giờ hở. Chữ, hình dán và phim chồng nằm ở các lớp phía trên,
 * âm thanh nằm ở các hàng phía dưới, đặt tự do theo giờ. Mọi mốc đều nằm đúng khung hình.
 */

export const FPS = 24;
/** Đoạn ngắn nhất còn giữ được, tính bằng giây. */
export const MIN = 0.25;

export type Look = 'none' | 'sun' | 'rain' | 'old' | 'ink' | 'bold';
export type Join = 'none' | 'fade' | 'push' | 'tear';
export type Enter = 'none' | 'fade' | 'rise' | 'drop' | 'write';
export type Exit = 'none' | 'fade' | 'fall';
export type Paper = 'none' | 'paper' | 'ink' | 'tape';

/** Một cảnh là một đoạn của phim gốc và đi kèm đúng một câu. */
export type Scene = {
  id: string;
  source: string;
  from: number;
  to: number;
  speed: number;
  volume: number;
  text: string;
  /** Phóng hình. x và y (0 tới 1) là phần được giữ lại khi hình lớn hơn khung. */
  zoom: number;
  x: number;
  y: number;
  look: Look;
  strength: number;
  /** Cách nối với cảnh đứng trước, và nối trong bao lâu. */
  join: Join;
  joining: number;
};

type Timed = { id: string; track: string; start: number; length: number };

/** Vật đặt trên khung hình. x, y là tâm (0 tới 1), size tính theo cạnh ngắn của khung hình. */
type Placed = Timed & {
  x: number;
  y: number;
  size: number;
  turn: number;
  opacity: number;
  enter: Enter;
  exit: Exit;
};

export type TextItem = Placed & {
  kind: 'text';
  text: string;
  font: 'sans' | 'hand';
  bold: boolean;
  color: string;
  paper: Paper;
};
export type PictureItem = Placed & { kind: 'picture'; source: string };
export type VideoItem = Placed & { kind: 'video'; source: string; from: number; speed: number; volume: number };
export type SoundItem = Timed & {
  kind: 'sound';
  source: string;
  from: number;
  volume: number;
  fadeIn: number;
  fadeOut: number;
};
export type Layer = TextItem | PictureItem | VideoItem;
export type Item = Layer | SoundItem;

/** off: ẩn với hàng hình, tắt tiếng với hàng tiếng. */
export type Track = { id: string; kind: 'layer' | 'film' | 'sound'; off: boolean; locked: boolean };

export type Caption = {
  look: 'paper' | 'word' | 'plain' | 'off';
  y: number;
  size: number;
};

export type Film = {
  title: string;
  ratio: '16:9' | '1:1' | '9:16';
  scenes: Scene[];
  items: Item[];
  /** Từ lớp trên cùng xuống hàng tiếng dưới cùng. */
  tracks: Track[];
  caption: Caption;
};

export type Shot = { scene: Scene; start: number; end: number };

const TINY = 1e-6;
export const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
export const toFrame = (time: number) => Math.round(time * FPS) / FPS;

let made = 0;
export const newId = (name: string) => `${name}-${++made}`;

export const isScene = (one: Scene | Item): one is Scene => !('track' in one);

/** Xếp các cảnh nối đuôi nhau. */
export function lay(scenes: Scene[]): Shot[] {
  let start = 0;
  return scenes.map((scene) => {
    const end = start + (scene.to - scene.from) / scene.speed;
    const shot = { scene, start, end };
    start = end;
    return shot;
  });
}

export const lengthOf = (film: Film) => lay(film.scenes).at(-1)?.end ?? 0;

/** Cảnh ở giây đó. Đứng ngay mối nối thì tính cho cảnh sau, chưa có cảnh nào thì -1. */
export function indexAt(shots: Shot[], time: number) {
  const index = shots.findIndex((shot) => time < shot.end - TINY);
  return index < 0 ? shots.length - 1 : index;
}

export const sourceTime = ({ scene, start }: Shot, time: number) =>
  clamp(scene.from + (time - start) * scene.speed, scene.from, scene.to - 1 / FPS);

export const find = (film: Film, id?: string) =>
  film.scenes.find((one) => one.id === id) ?? film.items.find((one) => one.id === id);

/** Đổi vài thuộc tính của một cảnh hoặc một vật. Không đổi giờ giấc, việc đó có hàm riêng. */
export function patch(film: Film, id: string, change: object): Film {
  const swap = <T extends { id: string }>(list: T[]) =>
    list.map((one) => (one.id === id ? { ...one, ...change } : one));
  return film.scenes.some((one) => one.id === id)
    ? { ...film, scenes: swap(film.scenes) }
    : { ...film, items: swap(film.items) };
}

/* Các hàng */

const overlaps = (a: Timed, b: Timed) => a.start < b.start + b.length - TINY && b.start < a.start + a.length - TINY;

/**
 * Đặt một vật vào hàng mong muốn. Chỗ đó có vật khác thì lên hàng trên (tiếng thì xuống hàng dưới),
 * hết hàng thì mở hàng mới. Hàng trống tự biến mất. Hàng đang ẩn chỉ nhận khi được gọi đúng tên.
 */
export function put(film: Film, item: Item, wanted?: string, fresh = false): Film {
  const others = film.items.filter((one) => one.id !== item.id);
  // Vật nằm một mình một hàng thì hàng đó vẫn phải còn, không thì nhích một chút là nó nhảy sang hàng khác
  const tracks = film.tracks.filter(
    (one) => one.kind === 'film' || (one.id === wanted && !fresh) || others.some(({ track }) => track === one.id),
  );
  const kind = item.kind === 'sound' ? 'sound' : 'layer';
  const rows = tracks.filter((one) => one.kind === kind);
  // Lớp thì tìm từ dưới lên, tiếng thì tìm từ trên xuống: luôn đi xa dần hàng phim
  if (kind === 'layer') rows.reverse();
  const from = Math.max(
    rows.findIndex((one) => one.id === wanted),
    0,
  );
  const free = [...rows.slice(from), ...rows.slice(0, from).reverse()].find(
    (row) =>
      !row.locked &&
      (!row.off || row.id === wanted) &&
      !others.some((one) => one.track === row.id && overlaps(one, item)),
  );
  if (free && !fresh) return tidy({ ...film, tracks, items: [...others, { ...item, track: free.id }] });

  let id = `hang-${item.id}`;
  while (tracks.some((one) => one.id === id)) id += '+';
  const row: Track = { id, kind, off: false, locked: false };
  return tidy({
    ...film,
    tracks: kind === 'layer' ? [row, ...tracks] : [...tracks, row],
    items: [...others, { ...item, track: id }],
  });
}

export function moveItem(film: Film, id: string, start: number, track?: string, fresh = false) {
  const item = film.items.find((one) => one.id === id)!;
  return put(film, { ...item, start: Math.max(toFrame(start), 0) }, track ?? item.track, fresh);
}

/** Đưa cả lớp lên trên hoặc xuống dưới một bậc. */
export function raise(film: Film, track: string, by: 1 | -1): Film {
  const from = film.tracks.findIndex((one) => one.id === track);
  const to = from - by;
  if (film.tracks[from].kind !== 'layer' || film.tracks[to]?.kind !== 'layer') return film;
  return { ...film, tracks: film.tracks.toSpliced(from, 1).toSpliced(to, 0, film.tracks[from]) };
}

/** Hàng đang khóa thì mọi thứ trên đó phải còn nguyên. */
export const keepsLocks = (film: Film, next: Film) =>
  film.tracks.every(
    ({ id, kind, locked }) =>
      !locked ||
      (kind === 'film'
        ? next.scenes === film.scenes
        : film.items.every((one) => one.track !== id || next.items.includes(one))),
  );

/* Hàng phim. Cảnh đổi chỗ thì các lớp dính trên cảnh đó đi theo. */

function withScenes(film: Film, scenes: Scene[], linked: boolean): Film {
  const next = { ...film, scenes };
  if (!linked) return next;
  const locked = new Set(film.tracks.filter((one) => one.locked).map((one) => one.id));
  const before = lay(film.scenes);
  const after = new Map(lay(scenes).map((shot) => [shot.scene.id, shot.start]));
  const items: Item[] = [];
  const moved: Item[] = [];
  for (const item of film.items) {
    const stays = item.kind === 'sound' || locked.has(item.track);
    const shot = stays ? undefined : before[indexAt(before, item.start)];
    const start = shot && after.get(shot.scene.id);
    if (!shot || start === shot.start) items.push(item);
    else if (start !== undefined) moved.push({ ...item, start: toFrame(item.start + start - shot.start) });
    // Cảnh bị xóa thì lớp dính trên nó cũng đi theo
  }
  next.items = [...items, ...moved];
  // Dời xong mà hai vật đè lên nhau thì một vật sang hàng khác
  return moved.reduce((one, item) => put(one, item, item.track), tidy(next));
}

const tidy = (film: Film): Film => ({
  ...film,
  tracks: film.tracks.filter((one) => one.kind === 'film' || film.items.some(({ track }) => track === one.id)),
});

export function addScene(film: Film, scene: Scene, index: number, linked = true) {
  return withScenes(film, film.scenes.toSpliced(index, 0, scene), linked);
}

export function moveScene(film: Film, from: number, to: number, linked = true) {
  if (from === to) return film;
  return withScenes(film, film.scenes.toSpliced(from, 1).toSpliced(to, 0, film.scenes[from]), linked);
}

/** Đổi tốc độ một cảnh. Các cảnh sau dời theo. */
export function setSpeed(film: Film, id: string, speed: number, linked = true) {
  return withScenes(film, patch(film, id, { speed }).scenes, linked);
}

/* Cắt */

/** Chia câu theo tỉ lệ, ưu tiên ngắt sau dấu câu để không chẻ đôi một cụm từ. */
export function splitWords(text: string, share: number): [string, string] {
  const words = text.split(' ');
  let best = words.length;
  let least = Infinity;
  for (let i = 1; i < words.length; i++) {
    const cost = Math.abs(i / words.length - share) - (/[,.;:!?]$/.test(words[i - 1]) ? 0.2 : 0);
    if (cost < least) [best, least] = [i, cost];
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

function splitScene(film: Film, index: number, at: number, words: [string, string]): Film {
  const scene = film.scenes[index];
  const cut = toFrame(at);
  if (cut - scene.from < MIN - TINY || scene.to - cut < MIN - TINY) return film;
  const right: Scene = { ...scene, id: newId('canh'), from: cut, join: 'none', text: words[1] };
  return { ...film, scenes: film.scenes.toSpliced(index, 1, { ...scene, to: cut, text: words[0] }, right) };
}

/**
 * Cắt ở giây đó. Đang chọn một vật và đường cắt đi qua nó thì cắt vật đó, không thì cắt cảnh, và câu của cảnh cũng bị cắt theo.
 * Không cắt được thì trả về đúng bộ phim cũ.
 */
export function cut(film: Film, time: number, id?: string): Film {
  const item = film.items.find((one) => one.id === id);
  if (item && time > item.start + TINY && time < item.start + item.length - TINY) {
    const at = toFrame(time);
    const length = at - item.start;
    if (length < MIN - TINY || item.length - length < MIN - TINY) return film;
    const left = { ...item, length } as Item;
    const right = { ...item, id: newId('vat'), start: at, length: item.length - length } as Item;
    if ('from' in right) right.from += length * ('speed' in right ? right.speed : 1);
    if (left.kind === 'sound') left.fadeOut = 0;
    else left.exit = 'none';
    if (right.kind === 'sound') right.fadeIn = 0;
    else right.enter = 'none';
    return { ...film, items: film.items.flatMap((one) => (one === item ? [left, right] : one)) };
  }
  const shots = lay(film.scenes);
  const index = indexAt(shots, time);
  if (index < 0) return film;
  const { scene, start } = shots[index];
  const at = scene.from + (time - start) * scene.speed;
  return splitScene(film, index, at, splitWords(scene.text, (at - scene.from) / (scene.to - scene.from)));
}

/** Cắt câu tại con trỏ: dải phim cũng bị cắt theo. */
export function cutText(film: Film, id: string, caret: number): Film {
  const index = film.scenes.findIndex((one) => one.id === id);
  const { from, to, text } = film.scenes[index];
  const share = text ? caret / text.length : 0.5;
  const at = clamp(from + (to - from) * share, from + MIN, to - MIN);
  return splitScene(film, index, at, [text.slice(0, caret).trim(), text.slice(caret).trim()]);
}

/* Kéo mép */

export type Edge = 'start' | 'end';

/** Kéo mép cảnh tới một mốc trên phim gốc, không vượt quá phần đã quay. */
export function trimScene(film: Film, id: string, edge: Edge, at: number, limit: number, linked = true): Film {
  const scene = film.scenes.find((one) => one.id === id)!;
  const from = edge === 'start' ? clamp(toFrame(at), 0, scene.to - MIN) : scene.from;
  const to = edge === 'end' ? clamp(toFrame(at), scene.from + MIN, limit) : scene.to;
  if (from === scene.from && to === scene.to) return film;
  return withScenes(film, patch(film, id, { from, to }).scenes, linked);
}

/** Kéo mép một vật tới giây đó. Dừng lại khi chạm vật bên cạnh hoặc hết phim gốc. */
export function trimItem(film: Film, id: string, edge: Edge, time: number, limit = Infinity): Film {
  const item = film.items.find((one) => one.id === id)!;
  const end = item.start + item.length;
  const speed = 'speed' in item ? item.speed : 1;
  const from = 'from' in item ? item.from : 0;
  const beside = film.items.filter((one) => one.track === item.track && one !== item);
  if (edge === 'start') {
    const wall = Math.max(0, ...beside.map((one) => one.start + one.length).filter((at) => at <= item.start + TINY));
    const low = 'from' in item ? Math.max(wall, item.start - from / speed) : wall;
    const start = clamp(toFrame(time), low, end - MIN);
    const change = { start, length: end - start };
    return patch(film, id, 'from' in item ? { ...change, from: from + (start - item.start) * speed } : change);
  }
  const wall = Math.min(Infinity, ...beside.map((one) => one.start).filter((at) => at >= end - TINY));
  const high = 'from' in item ? Math.min(wall, item.start + (limit - from) / speed) : wall;
  return patch(film, id, { length: clamp(toFrame(time), item.start + MIN, high) - item.start });
}

/** Bỏ phần bên trái hoặc bên phải đường cắt. */
export function cutAway(film: Film, side: Edge, time: number, id?: string, linked = true): Film {
  const item = film.items.find((one) => one.id === id);
  if (item && time > item.start && time < item.start + item.length) return trimItem(film, item.id, side, time);
  const shots = lay(film.scenes);
  const shot = shots[indexAt(shots, time)];
  if (!shot || time <= shot.start + TINY || time >= shot.end - TINY) return film;
  const at = shot.scene.from + (time - shot.start) * shot.scene.speed;
  return trimScene(film, shot.scene.id, side, at, shot.scene.to, linked);
}

/* Xóa, nhân đôi */

export function remove(film: Film, id: string, linked = true): Film {
  if (film.scenes.some((one) => one.id === id)) {
    return withScenes(
      film,
      film.scenes.filter((one) => one.id !== id),
      linked,
    );
  }
  return tidy({ ...film, items: film.items.filter((one) => one.id !== id) });
}

/** Bản sao nằm ngay sau bản gốc. */
export function duplicate(film: Film, id: string, linked = true): [Film, string] {
  const copy = newId('ban-sao');
  const index = film.scenes.findIndex((one) => one.id === id);
  if (index >= 0) return [addScene(film, { ...film.scenes[index], id: copy, join: 'none' }, index + 1, linked), copy];
  const item = film.items.find((one) => one.id === id)!;
  return [put(film, { ...item, id: copy, start: item.start + item.length }, item.track), copy];
}

/** Hít vào mốc gần nhất. Thử cả mép đầu lẫn mép cuối của vật đang kéo. */
export function snapTo(start: number, length: number, points: number[], within: number) {
  let best: { start: number; at?: number } = { start };
  let least = within;
  for (const at of points) {
    for (const gap of [at - start, at - start - length]) {
      if (Math.abs(gap) < least) [best, least] = [{ start: start + gap, at }, Math.abs(gap)];
    }
  }
  return best;
}

/* Hoàn tác */

export type History = { past: Film[]; now: Film; future: Film[]; key?: string };
export type Edit = { type: 'edit'; film: Film; key?: string } | { type: 'undo' } | { type: 'redo' };

/** Các bước cùng `key` (gõ một câu, kéo một mép) gộp thành một lần hoàn tác. */
export function history(state: History, edit: Edit): History {
  const { past, now, future, key } = state;
  if (edit.type === 'undo') {
    return past.length ? { past: past.slice(0, -1), now: past.at(-1)!, future: [now, ...future] } : state;
  }
  if (edit.type === 'redo') {
    return future.length ? { past: [...past, now], now: future[0], future: future.slice(1) } : state;
  }
  if (edit.film === now) return state;
  return { past: edit.key && edit.key === key ? past : [...past, now], now: edit.film, future: [], key: edit.key };
}

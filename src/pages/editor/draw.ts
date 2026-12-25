import { clamp, FPS, indexAt, type Caption, type Film, type Layer, type Scene, type Shot, type TextItem } from './film';

/** Vẽ một khung hình lên canvas. Màn xem trước và tệp xuất ra cùng dùng chỗ này, nên luôn giống hệt nhau. */

export type Picture = { image: CanvasImageSource; width: number; height: number };
/** Lấy hình đang chiếu của một cảnh hoặc một vật, theo id. */
export type Fetch = (id: string) => Picture | undefined;

type Ctx = CanvasRenderingContext2D;
type Box = { width: number; height: number };

const SANS = '"Momo Trust Sans Variable", system-ui, sans-serif';
const HAND = '"Momo Signature", cursive';
const ENTER = 0.5;
const EXIT = 0.35;

const out = (t: number) => 1 - (1 - t) ** 3;
const both = (t: number) => t * t * (3 - 2 * t);

export function draw(ctx: Ctx, film: Film, shots: Shot[], time: number, pick: Fetch) {
  const { width: W, height: H } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);

  const index = indexAt(shots, time);
  const shot = shots[index];
  if (!film.tracks.find((one) => one.kind === 'film')?.off && shot) drawScenes(ctx, shots, index, time, pick);

  for (const track of film.tracks.toReversed()) {
    if (track.kind !== 'layer' || track.off) continue;
    for (const item of film.items) {
      if (item.track === track.id && item.kind !== 'sound' && isOn(item, time)) drawLayer(ctx, item, time, pick);
    }
  }
  if (shot) drawCaption(ctx, film.caption, shot, time);
}

export const isOn = (item: { start: number; length: number }, time: number) =>
  time >= item.start - 1e-6 && time < item.start + item.length - 1e-6;

/* Cảnh */

const spares: HTMLCanvasElement[] = [];
/** Tờ nháp, để vẽ riêng từng cảnh trước khi nối. */
function spare(at: number, W: number, H: number) {
  const canvas = (spares[at] ??= document.createElement('canvas'));
  if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, { width: W, height: H });
  return canvas.getContext('2d')!;
}

function drawScenes(ctx: Ctx, shots: Shot[], index: number, time: number, pick: Fetch) {
  const { width: W, height: H } = ctx.canvas;
  const { scene, start } = shots[index];
  const before = shots[index - 1];
  const share = before && scene.join !== 'none' ? (time - start) / scene.joining : 1;
  if (share >= 1) return drawScene(ctx, scene, pick(scene.id));

  const old = spare(0, W, H);
  const now = spare(1, W, H);
  drawScene(old, before.scene, pick(before.scene.id));
  drawScene(now, scene, pick(scene.id));
  if (scene.join === 'fade') {
    ctx.drawImage(old.canvas, 0, 0);
    ctx.globalAlpha = share;
    ctx.drawImage(now.canvas, 0, 0);
    ctx.globalAlpha = 1;
  } else if (scene.join === 'push') {
    const shift = Math.round(out(share) * W);
    ctx.drawImage(old.canvas, -shift, 0);
    ctx.drawImage(now.canvas, W - shift, 0);
  } else {
    ctx.drawImage(now.canvas, 0, 0);
    tear(ctx, old.canvas, both(share));
  }
}

/** Mép giấy xé: số ngẫu nhiên cố định, để xem trước và xuất ra xé giống nhau. */
const RAGGED = Array.from({ length: 49 }, (_, i) => {
  const noise = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return noise - Math.floor(noise);
});

/** Cảnh cũ là tờ giấy nằm trên, bị xé dần sang phải để lộ cảnh mới. */
function tear(ctx: Ctx, old: HTMLCanvasElement, share: number) {
  const { width: W, height: H } = ctx.canvas;
  const fibre = W * 0.022;
  const x = -fibre * 2 + share * (W + fibre * 4);
  const edge = (rough: number, shift: number) => {
    const path = new Path2D();
    path.moveTo(W + 9, -9);
    RAGGED.forEach((value, i) => {
      const lean = (i / (RAGGED.length - 1) - 0.5) * W * 0.06;
      path.lineTo(x + shift + lean + (value - 0.5) * rough, (i / (RAGGED.length - 1)) * H * 1.02 - H * 0.01);
    });
    path.lineTo(W + 9, H + 9);
    path.closePath();
    return path;
  };
  ctx.save();
  ctx.shadowColor = 'rgb(0 0 0 / 0.45)';
  ctx.shadowBlur = W * 0.02;
  ctx.shadowOffsetX = -W * 0.004;
  ctx.fillStyle = '#fff';
  ctx.fill(edge(fibre * 0.9, 0));
  ctx.restore();
  ctx.save();
  ctx.clip(edge(fibre * 0.5, fibre * 0.8));
  ctx.drawImage(old, 0, 0);
  ctx.restore();
}

/** Hình phủ kín khung. Phần thừa bị cắt theo điểm người dùng muốn giữ. */
export function coverBox(scene: Scene, picture: Box, { width: W, height: H }: Box) {
  const scale = Math.max(W / picture.width, H / picture.height) * scene.zoom;
  const width = picture.width * scale;
  const height = picture.height * scale;
  return { x: (W - width) * scene.x, y: (H - height) * scene.y, width, height };
}

function drawScene(ctx: Ctx, scene: Scene, picture?: Picture) {
  if (!picture) return;
  const { x, y, width, height } = coverBox(scene, picture, ctx.canvas);
  ctx.drawImage(picture.image, x, y, width, height);
  dye(ctx, scene.look, scene.strength);
}

/** Màu phim làm bằng cách phủ mực lên hình, chạy được trên mọi trình duyệt (Safari không có ctx.filter). */
const INKS: Record<Scene['look'], [GlobalCompositeOperation, string, number][]> = {
  none: [],
  sun: [
    ['soft-light', '#ffb347', 0.75],
    ['screen', '#ff8a3c', 0.1],
  ],
  rain: [
    ['saturation', '#808080', 0.45],
    ['soft-light', '#235a96', 0.6],
  ],
  old: [
    ['color', '#a8824a', 0.62],
    ['screen', '#5c4020', 0.22],
  ],
  ink: [['saturation', '#808080', 1]],
  bold: [['saturation', '#ff0000', 0.18]],
};

function dye(ctx: Ctx, look: Scene['look'], strength: number) {
  const { width: W, height: H } = ctx.canvas;
  ctx.save();
  for (const [mode, color, alpha] of INKS[look]) {
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = alpha * strength;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, W, H);
  }
  if (look === 'ink' || look === 'bold') {
    // Hình tự phủ lên chính nó thì đậm nhạt rõ hơn
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.6 * strength;
    ctx.drawImage(ctx.canvas, 0, 0);
  }
  ctx.restore();
}

/* Vật đặt trên khung hình */

const fontOf = (item: Pick<TextItem, 'font' | 'bold'>, px: number) =>
  item.font === 'hand' ? `400 ${px}px ${HAND}` : `${item.bold ? 700 : 500} ${px}px ${SANS}`;

/** Phông chữ cần tải trước khi vẽ. */
export const fontsOf = (film: Film): [string, string][] => [
  [`600 40px ${SANS}`, film.scenes.map((one) => one.text).join('')],
  ...film.items.flatMap((one): [string, string][] => (one.kind === 'text' ? [[fontOf(one, 40), one.text]] : [])),
];

function setFont(ctx: Ctx, font: string, spacing: number) {
  ctx.font = font;
  ctx.letterSpacing = `${spacing}px`;
}

function breakLines(ctx: Ctx, text: string, max: number) {
  return text.split('\n').flatMap((part) => {
    const lines: string[] = [];
    let line = '';
    for (const word of part.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  });
}

function layText(ctx: Ctx, item: TextItem, { width: W, height: H }: Box) {
  const px = item.size * Math.min(W, H);
  const hand = item.font === 'hand';
  setFont(ctx, fontOf(item, px), hand ? 0 : -0.03 * px);
  const lines = breakLines(ctx, item.text || ' ', W * 0.92);
  const widths = lines.map((line) => ctx.measureText(line).width);
  const step = px * (hand ? 1.45 : item.paper === 'none' ? 1.2 : 1.42);
  const pad = item.paper === 'none' ? px * 0.08 : px * (item.paper === 'tape' ? 0.7 : 0.34);
  return { px, lines, widths, step, pad, width: Math.max(...widths) + pad * 2, height: step * lines.length };
}

/** Bề ngang và bề cao của một vật trên khung hình, chưa xoay. */
export function sizeOf(ctx: Ctx, item: Layer, pick: Fetch): Box {
  if (item.kind === 'text') return layText(ctx, item, ctx.canvas);
  const picture = pick(item.id) ?? { width: 1, height: 1 };
  const height = item.size * Math.min(ctx.canvas.width, ctx.canvas.height);
  return { width: (height * picture.width) / picture.height, height };
}

function drawLayer(ctx: Ctx, item: Layer, time: number, pick: Fetch) {
  const { width: W, height: H } = ctx.canvas;
  const came = clamp((time - item.start) / Math.min(ENTER, item.length / 2), 0, 1);
  const left = clamp((item.start + item.length - time) / Math.min(EXIT, item.length / 2), 0, 1);
  const short = Math.min(W, H);

  ctx.save();
  ctx.translate(item.x * W, item.y * H);
  let alpha = item.opacity;
  if (item.enter === 'fade') alpha *= came;
  if (item.enter === 'rise') {
    alpha *= clamp(came * 2, 0, 1);
    ctx.translate(0, (1 - out(came)) * short * 0.09);
  }
  if (item.enter === 'drop') {
    alpha *= clamp(came * 4, 0, 1);
    const high = (1 - came) ** 2;
    ctx.scale(1 + high * 0.55, 1 + high * 0.55);
    ctx.rotate(high * -0.22);
  }
  if (item.exit === 'fade') alpha *= left;
  if (item.exit === 'fall') {
    const low = (1 - left) ** 2;
    alpha *= clamp(left * 3, 0, 1);
    ctx.translate(0, low * short * 0.22);
    ctx.rotate(low * 0.35);
  }
  ctx.globalAlpha = alpha;
  ctx.rotate((item.turn * Math.PI) / 180);
  if (item.kind === 'text') drawText(ctx, item, item.enter === 'write' ? came : 1);
  else drawPicture(ctx, item, pick);
  ctx.restore();
}

function drawPicture(ctx: Ctx, item: Exclude<Layer, TextItem>, pick: Fetch) {
  const picture = pick(item.id);
  if (!picture) return;
  const { width, height } = sizeOf(ctx, item, pick);
  ctx.shadowColor = 'rgb(0 0 0 / 0.35)';
  ctx.shadowBlur = height * 0.05;
  ctx.shadowOffsetY = height * 0.02;
  if (item.kind === 'video') {
    // Phim chồng lên phim thì in thành tấm ảnh có viền trắng
    const rim = height * 0.035;
    ctx.fillStyle = '#fff';
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(picture.image, rim - width / 2, rim - height / 2, width - rim * 2, height - rim * 2);
  } else ctx.drawImage(picture.image, -width / 2, -height / 2, width, height);
}

function drawText(ctx: Ctx, item: TextItem, written: number) {
  const { px, lines, widths, step, pad, width, height } = layText(ctx, item, ctx.canvas);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  if (item.paper === 'tape') {
    // Miếng băng dính, hai đầu răng cưa
    const teeth = Math.max(4, Math.round(height / (px * 0.22)));
    const bite = px * 0.09;
    ctx.beginPath();
    for (let i = 0; i <= teeth; i++) ctx.lineTo(width / 2 - (i % 2) * bite, -height / 2 + (i / teeth) * height);
    for (let i = teeth; i >= 0; i--) ctx.lineTo(-width / 2 + (i % 2) * bite, -height / 2 + (i / teeth) * height);
    ctx.closePath();
    ctx.fillStyle = 'rgb(255 232 150 / 0.92)';
    paperShadow(ctx, px);
    ctx.fill();
    ctx.shadowColor = 'transparent';
  }

  lines.forEach((line, i) => {
    const y = (i + 0.5) * step - height / 2;
    const share = clamp(written * lines.length - i, 0, 1);
    if (!share || !line) return;
    ctx.save();
    if (written < 1) {
      ctx.beginPath();
      ctx.rect(-widths[i] / 2 - px, y - step, (widths[i] + px * 2) * share, step * 2);
      ctx.clip();
    }
    if (item.paper === 'paper' || item.paper === 'ink') {
      ctx.fillStyle = item.paper === 'ink' ? '#151515' : '#fff';
      ctx.fillRect(-widths[i] / 2 - pad, y - step / 2 - 0.5, widths[i] + pad * 2, step + 1);
    }
    if (item.paper === 'none') {
      ctx.shadowColor = 'rgb(0 0 0 / 0.4)';
      ctx.shadowBlur = px * 0.22;
      ctx.shadowOffsetY = px * 0.03;
    }
    ctx.fillStyle = item.color;
    ctx.fillText(line, -widths[i] / 2, y + px * 0.04);
    ctx.restore();
  });
}

function paperShadow(ctx: Ctx, px: number) {
  ctx.shadowColor = 'rgb(0 0 0 / 0.25)';
  ctx.shadowBlur = px * 0.18;
  ctx.shadowOffsetY = px * 0.05;
}

/* Phụ đề */

function layCaption(ctx: Ctx, caption: Caption, text: string) {
  const { width: W, height: H } = ctx.canvas;
  const px = Math.max(0.054 * Math.min(W, H) * caption.size, 8);
  setFont(ctx, `600 ${px}px ${SANS}`, -0.015 * px);
  let lines = breakLines(ctx, text, W * 0.84);
  // Chia đều các dòng: thu hẹp dần chừng nào chưa phải thêm dòng
  for (let max = W * 0.8; lines.length > 1 && max > W * 0.2; max -= W * 0.03) {
    const next = breakLines(ctx, text, max);
    if (next.length > lines.length) break;
    lines = next;
  }
  const widths = lines.map((line) => ctx.measureText(line).width);
  const step = px * 1.6;
  const pad = px * 0.5;
  // y là mép dưới của phụ đề, nên thêm dòng thì phụ đề cao lên chứ không tràn xuống
  const top = clamp(caption.y * H - step * lines.length, 0, H - step * lines.length);
  return { px, lines, widths, step, pad, top };
}

export function captionBox(ctx: Ctx, caption: Caption, text: string) {
  const { lines, widths, step, pad, top } = layCaption(ctx, caption, text);
  return { top, height: step * lines.length, width: Math.max(...widths) + pad * 2 };
}

function drawCaption(ctx: Ctx, caption: Caption, { scene, start, end }: Shot, time: number) {
  if (caption.look === 'off' || !scene.text) return;
  const { px, lines, widths, step, pad, top } = layCaption(ctx, caption, scene.text);
  const middle = ctx.canvas.width / 2;
  // Chừa một khung hình cuối để chữ cuối kịp sáng lên
  const letters = scene.text.length * clamp((time - start) / (end - start - 1 / FPS), 0, 1);
  let passed = 0;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => {
    const left = middle - widths[i] / 2;
    const y = top + (i + 0.5) * step;
    if (caption.look === 'plain') {
      ctx.shadowColor = 'rgb(0 0 0 / 0.65)';
      ctx.shadowBlur = px * 0.3;
      ctx.shadowOffsetY = px * 0.04;
      ctx.fillStyle = '#fff';
      ctx.fillText(line, left, y + px * 0.04);
      return;
    }
    ctx.fillStyle = '#fff';
    ctx.fillRect(left - pad, y - step / 2 - 0.5, widths[i] + pad * 2, step + 1);
    ctx.fillStyle = '#151515';
    if (caption.look === 'paper') {
      ctx.fillText(line, left, y + px * 0.04);
      return;
    }
    // Từng chữ: chữ đang đọc nằm trên mảnh giấy đen
    let x = left;
    const gap = ctx.measureText(' ').width;
    for (const word of line.split(' ')) {
      const width = ctx.measureText(word).width;
      const on = letters >= passed && letters < passed + word.length + 1;
      ctx.fillStyle = '#151515';
      if (on) ctx.fillRect(x - px * 0.16, y - step * 0.4, width + px * 0.32, step * 0.8);
      ctx.fillStyle = on ? '#fff' : '#151515';
      ctx.fillText(word, x, y + px * 0.04);
      passed += word.length + 1;
      x += width + gap;
    }
  });
  ctx.restore();
}

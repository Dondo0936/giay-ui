import caPhe from '../../assets/dan/ca-phe.webp';
import denLong from '../../assets/dan/den-long.webp';
import ganhHang from '../../assets/dan/ganh-hang.webp';
import hoaSen from '../../assets/dan/hoa-sen.webp';
import matTroi from '../../assets/dan/mat-troi.webp';
import may from '../../assets/dan/may.webp';
import nhaDo from '../../assets/dan/nha-do.webp';
import nhaXanh from '../../assets/dan/nha-xanh.webp';
import nonLa from '../../assets/dan/non-la.webp';
import toPho from '../../assets/dan/to-pho.webp';
import xeMay from '../../assets/dan/xe-may.webp';
import demThumbs from '../../assets/phim/dem.webp';
import dem from '../../assets/phim/dem.mp4';
import muaThumbs from '../../assets/phim/mua.webp';
import mua from '../../assets/phim/mua.mp4';
import phoThumbs from '../../assets/phim/pho.webp';
import pho from '../../assets/phim/pho.mp4';
import sangThumbs from '../../assets/phim/sang.webp';
import sang from '../../assets/phim/sang.mp4';
import filmSound from '../../assets/phim/song-am.json';
import truaThumbs from '../../assets/phim/trua.webp';
import trua from '../../assets/phim/trua.mp4';
import chuongXe from '../../assets/tieng/chuong-xe.mp3';
import demKhuya from '../../assets/tieng/dem-khuya.mp3';
import keoCat from '../../assets/tieng/keo-cat.mp3';
import latGiay from '../../assets/tieng/lat-giay.mp3';
import mayIn from '../../assets/tieng/may-in.mp3';
import phoDong from '../../assets/tieng/pho-dong.mp3';
import sangSom from '../../assets/tieng/sang-som.mp3';
import tune from '../../assets/tieng/song-am.json';
import { newId, type Film, type PictureItem, type Scene, type SoundItem, type TextItem, type VideoItem } from './film';

export type Media = {
  id: string;
  kind: 'video' | 'picture' | 'sound';
  name: string;
  src: string;
  /** Hình thì vô hạn, muốn chiếu bao lâu cũng được. */
  duration: number;
  /** Dải ảnh nhỏ xếp ngang, cứ `step` giây một ảnh 16:9. */
  thumbs?: string;
  step?: number;
  /** Độ to của tiếng, 20 mẫu mỗi giây, từ 0 tới 1. */
  sound?: number[];
  /** Ánh sáng hắt ra quanh màn hình khi cảnh này đang chiếu. */
  light?: string[];
  /** Người dùng tự thêm vào. */
  mine?: boolean;
  /** Tiếng ngắn, đặt đúng một lúc chứ không trải cả phim. */
  short?: boolean;
};

const film = (id: keyof typeof filmSound, name: string, src: string, thumbs: string, light: string[]): Media => ({
  id,
  kind: 'video',
  name,
  src,
  thumbs,
  step: 0.5,
  ...filmSound[id],
  light,
});
const sticker = (id: string, name: string, src: string): Media => ({
  id,
  kind: 'picture',
  name,
  src,
  duration: Infinity,
});
const sound = (id: keyof typeof tune, name: string, src: string, short = false): Media => ({
  id,
  kind: 'sound',
  name,
  src,
  ...tune[id],
  short,
});

export const FILMS = [
  film('sang', 'Sáng sớm', sang, sangThumbs, ['#7cc0f5', '#cfe6f7', '#ffd9bd', '#ff9fae', '#ffb08a']),
  film('pho', 'Quán phở', pho, phoThumbs, ['#9ccbe8', '#dcecf5', '#ffd8c4', '#ff8f7d', '#ff7a66']),
  film('trua', 'Chợ trưa', trua, truaThumbs, ['#4fb4ff', '#b5e2ff', '#e4f5ff', '#ffc2e2', '#ff8fc4']),
  film('mua', 'Mưa chiều', mua, muaThumbs, ['#8fb4d6', '#cfe0ee', '#d3f0e4', '#7fd4b8', '#ffd76e']),
  film('dem', 'Đèn đêm', dem, demThumbs, ['#7d86ff', '#c3c4ff', '#ffd3e4', '#ff9db5', '#ffb469']),
];

export const STICKERS = [
  sticker('mat-troi', 'Mặt trời', matTroi),
  sticker('may', 'Mây', may),
  sticker('den-long', 'Đèn lồng', denLong),
  sticker('to-pho', 'Tô phở', toPho),
  sticker('xe-may', 'Xe máy', xeMay),
  sticker('non-la', 'Nón lá', nonLa),
  sticker('ca-phe', 'Cà phê phin', caPhe),
  sticker('hoa-sen', 'Hoa sen', hoaSen),
  sticker('ganh-hang', 'Gánh hàng', ganhHang),
  sticker('nha-do', 'Nhà đỏ', nhaDo),
  sticker('nha-xanh', 'Nhà xanh', nhaXanh),
];

export const SOUNDS = [
  sound('sang-som', 'Phố dậy', sangSom),
  sound('pho-dong', 'Phố đông', phoDong),
  sound('dem-khuya', 'Phố ngủ', demKhuya),
  sound('chuong-xe', 'Chuông xe đạp', chuongXe, true),
  sound('keo-cat', 'Kéo cắt', keoCat, true),
  sound('lat-giay', 'Lật giấy', latGiay, true),
  sound('may-in', 'Máy in', mayIn, true),
];

export const BUILT_IN = new Map([...FILMS, ...STICKERS, ...SOUNDS].map((one) => [one.id, one]));
export type Library = Map<string, Media>;

/** Mẫu chữ trong ngăn Chữ. */
export type TextStyle = Pick<TextItem, 'font' | 'bold' | 'color' | 'paper' | 'size' | 'turn' | 'enter' | 'exit'>;
export const TEXTS: { name: string; sample: string; style: TextStyle }[] = [
  {
    name: 'Tiêu đề',
    sample: 'Tiêu đề lớn',
    style: {
      font: 'sans',
      bold: true,
      color: '#ffffff',
      paper: 'none',
      size: 0.16,
      turn: 0,
      enter: 'rise',
      exit: 'fade',
    },
  },
  {
    name: 'Nhãn giấy',
    sample: 'Nhãn giấy',
    style: {
      font: 'sans',
      bold: true,
      color: '#151515',
      paper: 'paper',
      size: 0.1,
      turn: 0,
      enter: 'write',
      exit: 'fade',
    },
  },
  {
    name: 'Viết tay',
    sample: 'Viết tay',
    style: {
      font: 'hand',
      bold: false,
      color: '#ffffff',
      paper: 'none',
      size: 0.17,
      turn: -4,
      enter: 'write',
      exit: 'fade',
    },
  },
  {
    name: 'Băng dính',
    sample: 'Băng dính',
    style: {
      font: 'sans',
      bold: false,
      color: '#151515',
      paper: 'tape',
      size: 0.075,
      turn: -3,
      enter: 'drop',
      exit: 'fall',
    },
  },
  {
    name: 'Giấy đen',
    sample: 'Giấy đen',
    style: {
      font: 'sans',
      bold: true,
      color: '#ffffff',
      paper: 'ink',
      size: 0.1,
      turn: 0,
      enter: 'rise',
      exit: 'fade',
    },
  },
];

/* Biến một thứ trong kho thành một thứ trên phim */

export const asScene = (media: Media): Scene => ({
  id: newId('canh'),
  source: media.id,
  from: 0,
  to: Math.min(media.duration, media.kind === 'picture' ? 4 : 600),
  speed: 1,
  volume: 1,
  text: '',
  zoom: 1,
  x: 0.5,
  y: 0.5,
  look: 'none',
  strength: 1,
  join: 'none',
  joining: 0.5,
});

const PLACED = { track: '', x: 0.5, y: 0.5, turn: 0, opacity: 1 };

export const asText = (text: string, style: TextStyle, start: number): TextItem => ({
  ...PLACED,
  id: newId('chu'),
  kind: 'text',
  text,
  start,
  length: 3,
  ...style,
});

export const asPicture = (media: Media, start: number): PictureItem => ({
  ...PLACED,
  id: newId('dan'),
  kind: 'picture',
  source: media.id,
  start,
  length: 3,
  size: 0.42,
  enter: 'drop',
  exit: 'fade',
});

export const asVideo = (media: Media, start: number): VideoItem => ({
  ...PLACED,
  id: newId('chong'),
  kind: 'video',
  source: media.id,
  start,
  length: Math.min(media.duration, 4),
  from: 0,
  speed: 1,
  volume: 0,
  size: 0.42,
  enter: 'drop',
  exit: 'fade',
});

export const asSound = (media: Media, start: number): SoundItem => ({
  id: newId('tieng'),
  track: '',
  kind: 'sound',
  source: media.id,
  start,
  length: media.duration,
  from: 0,
  volume: media.short ? 1 : 0.7,
  fadeIn: 0,
  fadeOut: media.short ? 0 : 1.5,
});

/* Phim mẫu: Một ngày ở phố giấy */

const scene = (id: string, from: number, to: number, text: string, more?: Partial<Scene>): Scene => ({
  ...asScene(BUILT_IN.get(id)!),
  id,
  from,
  to,
  text,
  volume: 0.5,
  ...more,
});

export const SAMPLE: Film = {
  title: 'Một ngày ở phố giấy',
  ratio: '16:9',
  caption: { look: 'paper', y: 0.93, size: 1 },
  scenes: [
    scene('sang', 0.5, 5, 'Năm giờ sáng, gánh hàng đã ra phố.'),
    scene('pho', 0.25, 4.25, 'Nồi phở đầu ngày vừa sôi.', { join: 'tear', joining: 0.75 }),
    scene('trua', 0.5, 4.5, 'Trưa, xe chở hàng về tới cửa tiệm.'),
    scene('mua', 0.25, 5.25, 'Chiều mưa, cả phố kéo bạt.', { join: 'push' }),
    scene('dem', 0.5, 5.5, 'Tối đến, đèn lồng sáng thay mặt trời.', { join: 'fade', joining: 0.75 }),
  ],
  tracks: [
    { id: 'hang-chu', kind: 'layer', off: false, locked: false },
    { id: 'hang-dan', kind: 'layer', off: false, locked: false },
    { id: 'hang-phim', kind: 'film', off: false, locked: false },
    { id: 'hang-nhac', kind: 'sound', off: false, locked: false },
    { id: 'hang-tieng', kind: 'sound', off: false, locked: false },
  ],
  items: [
    { ...asText('Phố giấy', TEXTS[0].style, 0.5), id: 'ten-phim', track: 'hang-chu', length: 3.5, size: 0.24, y: 0.3 },
    { ...asText('mưa rồi, vào đây!', TEXTS[2].style, 13.5), id: 'mua-roi', track: 'hang-chu', y: 0.17, size: 0.13 },
    { ...asPicture(BUILT_IN.get('mat-troi')!, 1), id: 'troi', track: 'hang-dan', x: 0.89, y: 0.21, size: 0.34 },
    { ...asPicture(BUILT_IN.get('non-la')!, 9), id: 'non', track: 'hang-dan', x: 0.17, y: 0.26, size: 0.28, turn: -9 },
    {
      ...asPicture(BUILT_IN.get('den-long')!, 18.25),
      id: 'den',
      track: 'hang-dan',
      x: 0.86,
      y: 0.3,
      size: 0.5,
      length: 4,
    },
    { ...asSound(BUILT_IN.get('sang-som')!, 0), id: 'nhac', track: 'hang-nhac', length: 22.5, fadeOut: 2.5 },
    { ...asSound(BUILT_IN.get('lat-giay')!, 4.25), id: 'lat', track: 'hang-tieng' },
    { ...asSound(BUILT_IN.get('chuong-xe')!, 9.5), id: 'chuong', track: 'hang-tieng' },
  ],
};

/* Phim, hình và tiếng của người dùng. Tệp ở lại trong trình duyệt, không gửi đi đâu. */

export async function importFile(file: File): Promise<Media> {
  const base = {
    id: newId('tep'),
    name: file.name.replace(/\.[^.]+$/, ''),
    src: URL.createObjectURL(file),
    mine: true,
  };
  if (file.type.startsWith('image/')) {
    const image = await createImageBitmap(file);
    return { ...base, kind: 'picture', duration: Infinity, light: lightOf(image) };
  }
  if (file.type.startsWith('audio/')) {
    const { duration, sound } = await listen(file);
    return { ...base, kind: 'sound', duration, sound, short: duration < 5 };
  }

  const { ALL_FORMATS, BlobSource, CanvasSink, Input } = await import('mediabunny');
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) throw new Error('Trình duyệt không đọc được hình trong tệp này');
  const duration = await track.computeDuration();
  const first = await track.getFirstTimestamp();
  const step = Math.max(0.5, duration / 60);
  const times = Array.from({ length: Math.ceil(duration / step) }, (_, i) => first + i * step);
  const strip = document.createElement('canvas');
  Object.assign(strip, { width: 228 * times.length, height: 128 });
  const pen = strip.getContext('2d')!;
  let x = 0;
  const sink = new CanvasSink(track, { width: 228, height: 128, fit: 'cover', poolSize: 2 });
  for await (const frame of sink.canvasesAtTimestamps(times)) {
    if (frame) pen.drawImage(frame.canvas, x, 0);
    x += 228;
  }
  const blob = await new Promise<Blob>((done) => strip.toBlob((made) => done(made!), 'image/webp', 0.8));
  // Phim không có tiếng thì thôi
  const { sound } = await listen(file).catch(() => ({ sound: undefined }));
  return { ...base, kind: 'video', duration, thumbs: URL.createObjectURL(blob), step, sound, light: lightOf(strip) };
}

async function listen(file: File) {
  const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await file.arrayBuffer());
  const data = audio.getChannelData(0);
  const size = Math.floor(audio.sampleRate / 20);
  const loud = Array.from({ length: Math.floor(data.length / size) }, (_, i) => {
    let sum = 0;
    for (let j = i * size; j < (i + 1) * size; j += 8) sum += data[j] ** 2;
    return Math.sqrt(sum);
  });
  const top = loud.reduce((a, b) => Math.max(a, b), 1e-6);
  return { duration: audio.duration, sound: loud.map((one) => (one / top) ** 0.7) };
}

/** Lấy năm màu từ hình rồi pha trắng, để chữ đen đặt lên vẫn đọc được. */
function lightOf(image: CanvasImageSource) {
  const small = document.createElement('canvas');
  Object.assign(small, { width: 5, height: 1 });
  const pen = small.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(image, 0, 0, 5, 1);
  const { data } = pen.getImageData(0, 0, 5, 1);
  return [1, 0, 2, 3, 4].map((i) => {
    const color = [...data.slice(i * 4, i * 4 + 3)];
    const grey = (color[0] + color[1] + color[2]) / 3;
    const lift = 205 - grey;
    return `rgb(${color.map((one) => Math.round(Math.min(Math.max(grey + (one - grey) * 1.8 + lift, 110), 255))).join(' ')})`;
  });
}

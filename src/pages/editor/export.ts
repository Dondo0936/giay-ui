import { draw, fontsOf, isOn, type Picture } from './draw';
import { clamp, FPS, indexAt, lay, lengthOf, sourceTime, type Film } from './film';
import type { Library } from './library';

type Options = {
  film: Film;
  library: Library;
  /** Cạnh ngắn của khung hình: 720 hoặc 1080. */
  short: number;
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  onProgress: (share: number) => void;
};

const RATE = 48000;

/** Xuất phim thành MP4 ngay trong trình duyệt, không gửi gì lên máy chủ. */
export async function exportFilm({ film, library, short, canvas, signal, onProgress }: Options) {
  // Chỉ tải thư viện này khi thật sự xuất phim
  const media = await import('mediabunny');
  const { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality } = media;

  const long = (short * 16) / 9;
  const [width, height] = { '16:9': [long, short], '1:1': [short, short], '9:16': [short, long] }[film.ratio];
  Object.assign(canvas, { width, height });
  const pen = canvas.getContext('2d')!;
  const shots = lay(film.scenes);
  const total = lengthOf(film);
  const quality = new Quality('high');

  const videoCodec = await media.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height, quality });
  if (!videoCodec) throw new Error('Trình duyệt này chưa ghi được video');
  const audioCodec = await media.getFirstEncodableAudioCodec(['aac', 'opus'], {
    numberOfChannels: 2,
    sampleRate: RATE,
    quality,
  });

  await Promise.all(fontsOf(film).map(([font, text]) => document.fonts.load(font, text)));
  const mixed = audioCodec ? await mix(film, library, total) : undefined;
  const reels = await openReels(film, library);

  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  const pictures = new CanvasSource(canvas, { codec: videoCodec, quality });
  output.addVideoTrack(pictures, { frameRate: FPS });
  const sounds = mixed && audioCodec ? new AudioBufferSource({ codec: audioCodec, quality }) : undefined;
  if (sounds) output.addAudioTrack(sounds);
  output.setMetadataTags({ title: film.title });

  try {
    await output.start();
    const count = Math.round(total * FPS);
    if (sounds) {
      await sounds.add(mixed!);
      sounds.close();
    }
    for (let i = 0; i < count; i++) {
      signal.throwIfAborted();
      const time = i / FPS;
      const now = new Map<string, Picture>();
      const index = indexAt(shots, time);
      for (const at of [index - 1, index]) {
        const shot = shots[at];
        if (!shot) continue;
        // Cảnh trước chỉ cần khi đang nối, và đứng yên ở khung hình cuối
        const { scene: next, start } = shots[index];
        if (at < index && (next.join === 'none' || time - start >= next.joining)) continue;
        const picture = await reels.get(shot.scene.id)!.at(sourceTime(shot, time));
        if (picture) now.set(shot.scene.id, picture);
      }
      for (const one of film.items) {
        if ((one.kind !== 'picture' && one.kind !== 'video') || !isOn(one, time)) continue;
        const at = one.kind === 'video' ? one.from + (time - one.start) * one.speed : 0;
        const picture = await reels.get(one.id)!.at(at);
        if (picture) now.set(one.id, picture);
      }
      draw(pen, film, shots, time, (id) => now.get(id));
      await pictures.add(time, 1 / FPS);
      onProgress((i + 1) / count);
    }
    await output.finalize();
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  } finally {
    for (const reel of reels.values()) reel.close();
  }
  return new Blob([output.target.buffer!], { type: 'video/mp4' });
}

type Reel = { at: (time: number) => Promise<Picture | undefined>; close: () => void };

/** Mỗi cảnh một cuộn phim, đọc xuôi từ đầu tới cuối nên không phải tua lại lần nào. */
async function openReels(film: Film, library: Library) {
  const { ALL_FORMATS, CanvasSink, Input, UrlSource } = await import('mediabunny');
  const reels = new Map<string, Reel>();
  for (const one of [...film.scenes, ...film.items]) {
    if (!('source' in one) || ('kind' in one && one.kind === 'sound')) continue;
    const { kind, src } = library.get(one.source)!;
    if (kind === 'picture') {
      const image = new Image();
      image.src = src;
      await image.decode();
      const picture = { image, width: image.naturalWidth, height: image.naturalHeight };
      reels.set(one.id, { at: async () => picture, close() {} });
      continue;
    }
    const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(src) });
    const track = (await input.getPrimaryVideoTrack())!;
    const first = await track.getFirstTimestamp();
    const from = 'from' in one ? one.from : 0;
    let frames: ReturnType<InstanceType<typeof CanvasSink>['canvases']> | undefined;
    let now: Picture | undefined;
    let next: { picture: Picture; at: number } | undefined;
    const pull = async () => {
      const { value, done } = await frames!.next();
      next = done
        ? undefined
        : {
            picture: { image: value.canvas, width: value.canvas.width, height: value.canvas.height },
            at: value.timestamp - first,
          };
    };
    reels.set(one.id, {
      async at(time) {
        if (!frames) {
          frames = new CanvasSink(track, { poolSize: 3 }).canvases(first + from);
          await pull();
        }
        while (next && (!now || next.at <= time + 1e-4)) {
          now = next.picture;
          await pull();
        }
        return now;
      },
      close() {
        frames?.return();
        input.dispose();
      },
    });
  }
  return reels;
}

/** Trộn mọi thứ có tiếng thành một dải. */
async function mix(film: Film, library: Library, total: number) {
  const room = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE);
  const heard = new Map<string, Promise<AudioBuffer | undefined>>();
  const listen = (source: string) => {
    if (!heard.has(source)) {
      const { src } = library.get(source)!;
      const load = async () => room.decodeAudioData(await (await fetch(src)).arrayBuffer());
      heard.set(
        source,
        load().catch(() => undefined),
      ); // phim không có tiếng
    }
    return heard.get(source)!;
  };

  const off = new Set(film.tracks.filter((one) => one.off).map((one) => one.id));
  const silent = film.tracks.some((one) => one.kind === 'film' && one.off);
  const parts = [
    ...lay(film.scenes).map(({ scene, start, end }) => ({
      ...scene,
      start,
      length: end - start,
      volume: silent || library.get(scene.source)!.kind === 'picture' ? 0 : scene.volume,
      fadeIn: 0,
      fadeOut: 0,
    })),
    ...film.items.flatMap((one) =>
      one.kind === 'sound' || one.kind === 'video'
        ? [{ speed: 1, fadeIn: 0, fadeOut: 0, ...one, volume: off.has(one.track) ? 0 : one.volume }]
        : [],
    ),
  ];

  let some = false;
  for (const part of parts) {
    if (!part.volume || part.start >= total) continue;
    const buffer = await listen(part.source);
    if (!buffer) continue;
    some = true;
    const node = new AudioBufferSourceNode(room, { buffer, playbackRate: part.speed });
    const gain = new GainNode(room, { gain: 0 });
    // Ít nhất 1/100 giây để hai mép không nổ lách tách
    const rise = clamp(part.fadeIn, 0.01, part.length / 2);
    const fall = clamp(part.fadeOut, 0.01, part.length / 2);
    const { start } = part;
    const end = start + part.length;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(part.volume, start + rise);
    gain.gain.setValueAtTime(part.volume, end - fall);
    gain.gain.linearRampToValueAtTime(0, end);
    node.connect(gain).connect(room.destination);
    node.start(start, part.from, part.length * part.speed);
  }
  return some ? room.startRendering() : undefined;
}

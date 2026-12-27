import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useTime } from './clock';
import { captionBox, coverBox, draw, fontsOf, isOn, sizeOf, type Fetch } from './draw';
import { carried, dragging, useEditor } from './editor';
import { clamp, find, FPS, indexAt, isScene, patch, sourceTime, type Film, type Layer } from './film';

const RATIO = { '16:9': 16 / 9, '1:1': 1, '9:16': 9 / 16 };
const images = new Map<string, HTMLImageElement>();

/** Màn chiếu: một canvas, vẽ từ các thẻ video ẩn. Bấm vào thứ gì trên hình là chọn thứ đó. */
export function Stage({ volume }: { volume: number }) {
  const editor = useEditor();
  const { film, shots, clock, library, playing, trimming, selected, select, edit, add, browse, inspect } = editor;
  const canvas = useRef<HTMLCanvasElement>(null);
  const players = useRef(new Map<string, HTMLMediaElement>());
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [, setLoaded] = useState(0);
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const ratio = RATIO[film.ratio];

  // Chỉ giữ thẻ video và audio của những thứ sắp chiếu, phim dài mấy cũng nhẹ
  const near = useTime(clock, (time) => {
    const index = indexAt(shots, time);
    const scenes = film.scenes.slice(Math.max(index - 1, 0), index + 2);
    const items = film.items.filter(
      (one) => 'from' in one && one.start < time + 3 && one.start + one.length > time - 1,
    );
    return [...scenes, ...items]
      .filter((one) => 'source' in one && library.get(one.source)!.kind !== 'picture')
      .map((one) => one.id)
      .join(' ');
  });

  const pick: Fetch = (id) => {
    const one = find(film, id);
    if (!one || !('source' in one)) return;
    const media = library.get(one.source)!;
    if (media.kind === 'picture') {
      let image = images.get(media.src);
      if (!image) {
        image = new Image();
        image.src = media.src;
        image.onload = () => setLoaded((count) => count + 1);
        images.set(media.src, image);
      }
      return image.naturalWidth ? { image, width: image.naturalWidth, height: image.naturalHeight } : undefined;
    }
    const video = players.current.get(id) as HTMLVideoElement | undefined;
    return video && video.readyState > 1
      ? { image: video, width: video.videoWidth, height: video.videoHeight }
      : undefined;
  };

  function tick() {
    const time = clock.get();
    const index = indexAt(shots, time);
    for (const [id, player] of players.current) {
      const one = find(film, id);
      if (!one || !('from' in one)) continue;
      const speed = 'speed' in one ? one.speed : 1;
      if (isScene(one)) {
        const at = film.scenes.indexOf(one);
        const on = at === index;
        const off = film.tracks.some((track) => track.kind === 'film' && track.off);
        // Cảnh trước đứng ở khung hình cuối để nối, cảnh sau chờ sẵn ở khung hình đầu
        const to = on ? sourceTime(shots[at], time) : at < index ? one.to - 1 / FPS : one.from;
        follow(player, to, playing && on, speed, off ? 0 : one.volume * volume);
      } else {
        const on = isOn(one, time);
        const inside = clamp(time - one.start, 0, one.length - 1 / FPS);
        let loud = film.tracks.some((track) => track.id === one.track && track.off) ? 0 : one.volume * volume;
        if (one.kind === 'sound') {
          if (one.fadeIn) loud *= clamp(inside / one.fadeIn, 0, 1);
          if (one.fadeOut) loud *= clamp((one.length - inside) / one.fadeOut, 0, 1);
        }
        follow(player, one.from + inside * speed, playing && on, speed, loud);
      }
    }
    // Video chưa tua xong thì giữ nguyên hình cũ, thà chậm một nhịp còn hơn nháy trắng
    if (index >= 0 && !pick(shots[index].scene.id)) return;
    const pen = canvas.current!.getContext('2d')!;
    // Đang dừng thì mọi lớp trên khung hình đều hiện trọn vẹn, dù đứng ngay mép vào hay mép ra
    const shown = playing
      ? film
      : {
          ...film,
          items: film.items.map((one) =>
            one.kind !== 'sound' ? ({ ...one, enter: 'none', exit: 'none' } as Layer) : one,
          ),
        };
    const cuts = shots.map((shot) => ({ ...shot, scene: { ...shot.scene, join: 'none' as const } }));
    draw(pen, shown, trimming ? cuts : shots, time, pick);
  }

  // Luôn gọi bản mới nhất của tick, dù ai gọi: đồng hồ, video vừa tua xong, hay lần vẽ này
  const latest = useRef(tick);
  latest.current = tick;
  useLayoutEffect(() => latest.current());
  useEffect(() => clock.listen(() => latest.current()), [clock]);

  const fonts = fontsOf(film);
  const fontKey = fonts.join();
  useEffect(() => {
    let live = true;
    Promise.all(fonts.map(([font, text]) => document.fonts.load(font, text))).then(() => {
      if (live) setLoaded((count) => count + 1);
    });
    return () => void (live = false);
  }, [fontKey]);

  useLayoutEffect(() => {
    const watch = new ResizeObserver(([{ contentRect }]) => {
      const width = Math.min(Math.round(contentRect.width * devicePixelRatio), 1600);
      setSize({ width, height: Math.round(width / ratio) });
    });
    watch.observe(canvas.current!);
    return () => watch.disconnect();
  }, [ratio]);

  /** Điểm trên khung hình, từ 0 tới 1. */
  function pointOf(event: { clientX: number; clientY: number }) {
    const { left, top, width, height } = canvas.current!.getBoundingClientRect();
    return { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
  }

  function hit({ x, y }: { x: number; y: number }) {
    const pen = canvas.current!.getContext('2d')!;
    const { width: W, height: H } = pen.canvas;
    const time = clock.get();
    for (const track of film.tracks) {
      if (track.kind !== 'layer' || track.off || track.locked) continue;
      const item = film.items.find((one) => one.track === track.id && isOn(one, time)) as Layer | undefined;
      if (!item) continue;
      const { width, height } = sizeOf(pen, item, pick);
      const turn = (-item.turn * Math.PI) / 180;
      const dx = (x - item.x) * W;
      const dy = (y - item.y) * H;
      const inX = Math.abs(dx * Math.cos(turn) - dy * Math.sin(turn)) <= width / 2;
      if (inX && Math.abs(dx * Math.sin(turn) + dy * Math.cos(turn)) <= height / 2) return item.id;
    }
    const scene = shots[indexAt(shots, time)]?.scene;
    if (scene?.text && film.caption.look !== 'off') {
      const { top, width, height } = captionBox(pen, film.caption, scene.text);
      if (y * H >= top && y * H <= top + height && Math.abs(x - 0.5) * W <= width / 2) return 'caption';
    }
    return film.tracks.some((track) => track.kind === 'film' && track.locked) ? undefined : scene?.id;
  }

  function grab(event: PointerEvent, id = hit(pointOf(event))) {
    if (event.button) return;
    select(id);
    if (!id) return;
    const from = pointOf(event);
    const key = `keo:${id}:${event.timeStamp}`;
    const one = find(film, id);
    const { width: W, height: H } = canvas.current!;

    dragging(
      event,
      (now) => {
        const to = pointOf(now);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        if (id === 'caption') {
          edit({ ...film, caption: { ...film.caption, y: clamp(film.caption.y + dy, 0.12, 1) } }, key);
        } else if (one && isScene(one)) {
          const picture = pick(id);
          if (!picture) return;
          const { width, height } = coverBox(one, picture, { width: W, height: H });
          const pan = (value: number, moved: number, spare: number) =>
            spare < -1 ? clamp(value + moved / spare, 0, 1) : value;
          edit(patch(film, id, { x: pan(one.x, dx * W, W - width), y: pan(one.y, dy * H, H - height) }), key);
        } else if (one && 'x' in one) {
          const x = magnet(one.x + dx);
          const y = magnet(one.y + dy);
          setGuides({ x: x === 0.5 ? x : undefined, y: y === 0.5 ? y : undefined });
          edit(patch(film, id, { x, y }), key);
        }
      },
      () => setGuides({}),
    );
  }

  function onDrop(event: DragEvent) {
    if (!carried.now) return;
    event.preventDefault();
    event.stopPropagation();
    add(carried.now, pointOf(event));
  }

  const chosen = find(film, selected);

  return (
    <div className="man" style={{ '--ti-le': ratio } as React.CSSProperties}>
      {/* Khung chọn nằm đè lên canvas, nên bấm đúp và thả phải bắt ở đây */}
      <div
        className="khung"
        onDoubleClick={() => {
          inspect();
          document.getElementById('noi-dung')?.focus();
        }}
        onDragOver={(event) => carried.now && event.preventDefault()}
        onDrop={onDrop}
      >
        <div className="khung__nguon" aria-hidden="true">
          {near
            .split(' ')
            .filter(Boolean)
            .map((id) => {
              const one = find(film, id);
              if (!one || !('source' in one)) return null;
              const media = library.get(one.source)!;
              const Player = media.kind === 'sound' ? 'audio' : 'video';
              return (
                <Player
                  key={id}
                  ref={(player: HTMLVideoElement & HTMLAudioElement) => {
                    players.current.set(id, player);
                    return () => void players.current.delete(id);
                  }}
                  src={media.src}
                  preload="auto"
                  playsInline
                  onLoadedData={() => latest.current()}
                  onSeeked={() => latest.current()}
                />
              );
            })}
        </div>
        <canvas
          ref={canvas}
          width={size.width || 1}
          height={size.height || 1}
          role="img"
          aria-label="Khung hình đang chiếu"
          onPointerDown={grab}
        />
        {guides.x !== undefined && <i className="khung__giong" data-chieu="doc" />}
        {guides.y !== undefined && <i className="khung__giong" data-chieu="ngang" />}
        {chosen && !isScene(chosen) && chosen.kind !== 'sound' && !playing && size.width > 1 && (
          <Frame key={chosen.id} item={chosen} film={film} pick={pick} canvas={canvas.current!} onGrab={grab} />
        )}
        {!shots.length && (
          <div className="khung__trong">
            <p>Chưa có cảnh nào</p>
            <button type="button" className="nut nut--den" onClick={browse}>
              Thêm phim của bạn
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const magnet = (value: number) => (Math.abs(value - 0.5) < 0.012 ? 0.5 : clamp(value, 0, 1));

/** Đồng hồ nằm ngoài. Khi phát, video tự chạy và chỉ bị kéo về nếu lệch quá 0,2 giây. */
function follow(player: HTMLMediaElement, at: number, playing: boolean, speed: number, volume: number) {
  if (player.playbackRate !== speed) player.playbackRate = speed;
  player.preservesPitch = false; // tệp xuất ra cũng đổi cao độ theo tốc độ
  player.volume = clamp(volume, 0, 1);
  if (playing) {
    if (Math.abs(player.currentTime - at) > 0.2) player.currentTime = at;
    if (player.paused) player.play().catch(() => {});
  } else {
    if (!player.paused) player.pause();
    if (!player.seeking && Math.abs(player.currentTime - at) > 0.5 / FPS) player.currentTime = at;
  }
}

type FrameProps = {
  item: Layer;
  film: Film;
  pick: Fetch;
  canvas: HTMLCanvasElement;
  onGrab: (event: PointerEvent, id: string) => void;
};

/** Khung quanh vật đang chọn: kéo góc để phóng, kéo nút tròn để xoay, phím mũi tên để nhích. */
function Frame({ item, film, pick, canvas, onGrab }: FrameProps) {
  const { clock, edit } = useEditor();
  const on = useTime(clock, (time) => isOn(item, time));
  if (!on || film.tracks.some((track) => track.id === item.track && (track.off || track.locked))) return null;
  const { width, height } = sizeOf(canvas.getContext('2d')!, item, pick);

  function reach(event: PointerEvent, turning: boolean) {
    event.stopPropagation();
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + item.x * rect.width;
    const cy = rect.top + item.y * rect.height;
    const far = (one: { clientX: number; clientY: number }) => Math.hypot(one.clientX - cx, one.clientY - cy);
    const angle = (one: { clientX: number; clientY: number }) =>
      (Math.atan2(one.clientY - cy, one.clientX - cx) * 180) / Math.PI;
    const key = `${turning ? 'xoay' : 'phong'}:${item.id}:${event.timeStamp}`;
    const start = { far: far(event), angle: angle(event) };
    dragging(event, (now) => {
      if (!turning) {
        edit(patch(film, item.id, { size: clamp((item.size * far(now)) / start.far, 0.03, 2) }), key);
        return;
      }
      const turn = ((item.turn + angle(now) - start.angle + 540) % 360) - 180;
      const right = Math.round(turn / 90) * 90;
      edit(patch(film, item.id, { turn: Math.abs(turn - right) < 4 ? right : Math.round(turn) }), key);
    });
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = event.shiftKey ? 0.05 : 0.005;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!by) return;
    event.preventDefault();
    event.stopPropagation();
    const to = { x: clamp(item.x + by[0], 0, 1), y: clamp(item.y + by[1], 0, 1) };
    edit(patch(film, item.id, to), `nhich:${item.id}`);
  }

  return (
    <div
      className="nam"
      role="group"
      tabIndex={0}
      aria-label="Vật đang chọn. Phím mũi tên để dời chỗ."
      style={{
        left: `${item.x * 100}%`,
        top: `${item.y * 100}%`,
        width: `${(width / canvas.width) * 100}%`,
        height: `${(height / canvas.height) * 100}%`,
        rotate: `${item.turn}deg`,
      }}
      onPointerDown={(event) => onGrab(event, item.id)}
      onKeyDown={onKeyDown}
    >
      {['tay-bac', 'dong-bac', 'dong-nam', 'tay-nam'].map((corner) => (
        <i key={corner} data-goc={corner} onPointerDown={(event) => reach(event, false)} />
      ))}
      <i data-goc="xoay" onPointerDown={(event) => reach(event, true)} />
    </div>
  );
}

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointer,
  type Ref,
} from 'react';
import { useTime } from './clock';
import { Tool } from './controls';
import { carried, dragging, minutes, useEditor, type Spot } from './editor';
import {
  clamp,
  cut,
  FPS,
  lay,
  lengthOf,
  moveItem,
  moveScene,
  snapTo,
  toFrame,
  trimItem,
  trimScene,
  type Edge,
  type Item,
  type Shot,
  type Track,
} from './film';
import { Eye, EyeOff, Join, Lock, Muted, Plus, Scissors, Sound, Unlock } from './icons';
import type { Media } from './library';

/** Số pixel cho một giây. */
export const ZOOM = { min: 6, max: 260 };
/** Chỗ trống trước giây 0, để cây kéo không bị tên hàng che. */
const GAP = 18;

export type TimelineHandle = { fit: () => void };
type Ghost = { index: number } | { start: number; length: number; track?: string };

/** Bàn dựng: tên hàng bên trái, giấy bên phải, đường cắt chạy suốt từ trên xuống. */
export function Timeline({ ref }: { ref: Ref<TimelineHandle> }) {
  const editor = useEditor();
  const { film, shots, total, library, clock, playing, selected, select, edit, seek, add, setTrimming } = editor;
  const { linked, snapping, zoom, setZoom, command } = editor;
  const box = useRef<HTMLDivElement>(null);
  const zero = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const keep = useRef<{ time: number; x: number }>(undefined);
  const dragged = useRef(false);
  const [lift, setLift] = useState<{ id: string; start: number; index: number }>();
  const [held, setHeld] = useState<{ id: string; shift: number }>();
  const [near, setNear] = useState<number>();
  const [ghost, setGhost] = useState<Ghost>();

  // Đang nhấc một cảnh thì các cảnh còn lại xếp sẵn theo chỗ mới
  const view = lift
    ? moveScene(
        film,
        film.scenes.findIndex((one) => one.id === lift.id),
        lift.index,
        linked,
      )
    : film;
  const laid = lift ? lay(view.scenes) : shots;

  const timeAt = (x: number) => (x - zero.current!.getBoundingClientRect().left) / zoom;
  /** Bề ngang nhìn thấy được của phần giấy. */
  const room = () =>
    box.current!.getBoundingClientRect().right - zero.current!.getBoundingClientRect().left - box.current!.scrollLeft;

  // Phóng to nhỏ thì chỗ đang trỏ vào đứng yên. Phóng bằng nút hay thanh trượt thì đường cắt đứng yên.
  const zoomed = useRef(zoom);
  useLayoutEffect(() => {
    const head = { time: clock.get(), x: zero.current!.getBoundingClientRect().left + clock.get() * zoomed.current };
    const { time, x } = keep.current ?? head;
    if (zoom !== zoomed.current) box.current!.scrollLeft += (time - timeAt(x)) * zoom;
    zoomed.current = zoom;
    keep.current = undefined;
  }, [zoom]);

  function zoomTo(wanted: number, still: { time: number; x: number }) {
    const next = clamp(wanted, ZOOM.min, ZOOM.max);
    if (next !== zoom) keep.current = still;
    setZoom(next);
  }

  const fit = () => {
    box.current!.scrollLeft = 0;
    zoomTo((room() - 56) / Math.max(total, 1), { time: 0, x: zero.current!.getBoundingClientRect().left });
  };
  useImperativeHandle(ref, () => ({ fit }));
  useLayoutEffect(fit, []);

  useEffect(() => {
    const el = box.current!;
    // React gắn wheel ở chế độ passive nên phải tự gắn mới chặn được trình duyệt phóng cả trang
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomTo(zoom * Math.exp(-event.deltaY * 0.01), { time: timeAt(event.clientX), x: event.clientX });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  // Đường cắt đi theo đồng hồ, không cần vẽ lại cả bàn dựng
  useLayoutEffect(() => {
    const place = () => {
      const x = clock.get() * zoom;
      line.current!.style.translate = `${x}px`;
      if (!playing) return;
      const seen = room();
      const { scrollLeft } = box.current!;
      if (x > scrollLeft + seen - 40 || x < scrollLeft - 4) box.current!.scrollLeft = x - seen * 0.12;
    };
    place();
    return clock.listen(place);
  }, [clock, zoom, playing]);

  /** Tới gần mép thì bàn dựng tự cuộn. */
  function creep(x: number) {
    const { right } = box.current!.getBoundingClientRect();
    const left = right - room();
    if (x > right - 32) box.current!.scrollLeft += 12;
    else if (x < left + 16) box.current!.scrollLeft -= 12;
  }

  /** Những mốc hút: đường cắt, đầu và cuối của mọi thứ khác. */
  function points(id?: string) {
    if (!snapping) return [];
    return [
      0,
      clock.get(),
      ...shots.map((shot) => shot.end),
      ...film.items.flatMap((one) => (one.id === id ? [] : [one.start, one.start + one.length])),
    ];
  }
  const within = 8 / zoom;

  /** Chọn thứ gì thì màn chiếu phải đang có thứ đó, không thì sửa mà chẳng thấy gì đổi. */
  function choose(one: Shot | Item) {
    const id = 'scene' in one ? one.scene.id : one.id;
    const end = 'scene' in one ? one.end : one.start + one.length;
    select(id);
    if (!('scene' in one) && one.kind === 'sound') return;
    if (clock.get() < one.start || clock.get() >= end) seek(Math.min(one.start + 1, (one.start + end) / 2));
  }

  function scrub(event: ReactPointer) {
    if (event.button) return;
    seek(timeAt(event.clientX));
    dragging(event, (now) => {
      creep(now.clientX);
      seek(timeAt(now.clientX));
    });
  }

  /** Nắm vào cây kéo mà tua. Bấm lệch tâm thì đường cắt không nhảy theo con trỏ. */
  function grabHead(event: ReactPointer, moved: () => void) {
    const grab = timeAt(event.clientX) - clock.get();
    dragging(event, (now) => {
      moved();
      creep(now.clientX);
      seek(timeAt(now.clientX) - grab);
    });
  }

  function liftScene(event: ReactPointer, shot: Shot) {
    const { id } = shot.scene;
    const grab = timeAt(event.clientX) - shot.start;
    const length = shot.end - shot.start;
    const from = film.scenes.indexOf(shot.scene);
    const others = lay(film.scenes.filter((one) => one.id !== id));
    let last: { index: number } | undefined;
    dragging(
      event,
      (now) => {
        creep(now.clientX);
        const start = timeAt(now.clientX) - grab;
        const index = others.filter((one) => (one.start + one.end) / 2 < start + length / 2).length;
        last = { index };
        setLift({ id, start, index });
      },
      (moved) => {
        setLift(undefined);
        if (!moved || !last || last.index === from) return;
        const next = moveScene(film, from, last.index, linked);
        if (!edit(next)) return;
        dragged.current = true;
        const placed = lay(next.scenes)[last.index];
        seek(Math.min(Math.ceil(placed.start * FPS - 1e-6) / FPS, (placed.start + placed.end) / 2));
      },
    );
  }

  function slide(event: ReactPointer, item: Item) {
    const grab = timeAt(event.clientX) - item.start;
    const key = `doi:${item.id}:${event.timeStamp}`;
    // Chỗ của các hàng lúc vừa nhấc lên. Kéo tới đâu cũng so với bộ này, để hàng không nhảy qua nhảy lại.
    const kind = item.kind === 'sound' ? 'sound' : 'layer';
    const rows = [...box.current!.querySelectorAll<HTMLElement>(`[data-hang="${kind}"]`)].map((row) => ({
      id: row.id,
      top: row.getBoundingClientRect().top,
      bottom: row.getBoundingClientRect().bottom,
    }));
    dragging(
      event,
      (now) => {
        creep(now.clientX);
        const { start, at } = snapTo(timeAt(now.clientX) - grab, item.length, points(item.id), within);
        const y = now.clientY;
        const row = rows.find(({ top, bottom }) => y >= top && y < bottom);
        const beyond = kind === 'layer' ? y < rows[0].top - 6 : y > rows.at(-1)!.bottom + 6;
        setNear(at);
        edit(moveItem(film, item.id, start, row?.id, beyond), key);
      },
      () => setNear(undefined),
    );
  }

  function trim(event: ReactPointer, one: Shot | Item, edge: Edge) {
    event.stopPropagation();
    const key = `mep:${edge}:${event.timeStamp}`;
    if ('scene' in one) {
      const { scene, start, end } = one;
      const limit = library.get(scene.source)!.duration;
      setTrimming(true);
      seek(clock.get());
      const edgeAt = edge === 'start' ? start : end;
      // Chốt mốc hút lúc bắt đầu kéo để đường cắt đi theo mép không tự hút ngược lại
      const targets = points().filter((at) => Math.abs(at - edgeAt) > 1.5 / FPS);
      dragging(
        event,
        (now) => {
          creep(now.clientX);
          const { start: to, at } = snapTo(timeAt(now.clientX), 0, targets, within);
          const next = trimScene(film, scene.id, edge, scene.from + (to - start) * scene.speed, limit, linked);
          const trimmed = next.scenes.find(({ id }) => id === scene.id)!;
          // Kéo mép trái: phần bên phải đứng yên tới khi thả tay, rồi mới khép lại
          setHeld(edge === 'start' ? { id: scene.id, shift: (trimmed.from - scene.from) / scene.speed } : undefined);
          setNear(at);
          edit(next, key);
          const nextEnd = start + (trimmed.to - trimmed.from) / trimmed.speed;
          // Không dùng seek: nó dừng ở cuối phim cũ, trong khi cảnh cuối đang dài ra
          clock.set(edge === 'start' ? start : toFrame(nextEnd) - 1 / FPS);
        },
        () => {
          setTrimming(false);
          setHeld(undefined);
          setNear(undefined);
        },
      );
      return;
    }
    const limit = 'source' in one ? library.get(one.source)!.duration : Infinity;
    const targets = points(one.id);
    dragging(
      event,
      (now) => {
        creep(now.clientX);
        const { start: to, at } = snapTo(timeAt(now.clientX), 0, targets, within);
        setNear(at);
        edit(trimItem(film, one.id, edge, to, limit), key);
      },
      () => setNear(undefined),
    );
  }

  /** Nhích mép bằng phím mũi tên, mỗi lần một khung hình. */
  function nudge(event: KeyboardEvent, one: Shot | Item, edge: Edge) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    event.stopPropagation();
    const step = (by * (event.shiftKey ? 6 : 1)) / FPS;
    if ('scene' in one) {
      const { scene } = one;
      const at = (edge === 'start' ? scene.from : scene.to) + step;
      edit(trimScene(film, scene.id, edge, at, library.get(scene.source)!.duration, linked), `mep:${scene.id}`);
    } else {
      const at = one.start + (edge === 'end' ? one.length : 0) + step;
      const limit = 'source' in one ? library.get(one.source)!.duration : Infinity;
      edit(trimItem(film, one.id, edge, at, limit), `mep:${one.id}`);
    }
  }

  /* Kéo một món từ ngăn bên trái thả vào bàn dựng */

  function aim(event: DragEvent): { ghost: Ghost; spot: Spot } {
    const time = Math.max(timeAt(event.clientX), 0);
    const payload = carried.now!;
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-hang]');
    const kind = row?.dataset.hang;
    const media = 'media' in payload ? payload.media : undefined;
    const sound = media?.kind === 'sound';
    const scene = media && !sound && (media.kind === 'video' || media.mine) && kind !== 'layer' && kind !== 'tren';
    if (scene) {
      const index = shots.filter((shot) => (shot.start + shot.end) / 2 < time).length;
      return { ghost: { index }, spot: { index } };
    }
    const length = sound ? media.duration : 3;
    const { start } = snapTo(time, length, points(), within);
    const track = kind === (sound ? 'sound' : 'layer') ? row!.id : undefined;
    return { ghost: { start, length, track }, spot: { time: start, track, fresh: !track, layer: true } };
  }

  const drop = {
    onDragOver(event: DragEvent) {
      if (!carried.now) return;
      event.preventDefault();
      setGhost(aim(event).ghost);
    },
    onDragLeave: (event: DragEvent) =>
      event.currentTarget.contains(event.relatedTarget as Node | null) || setGhost(undefined),
    onDrop(event: DragEvent) {
      if (!carried.now) return;
      event.preventDefault();
      add(carried.now, aim(event).spot);
      setGhost(undefined);
    },
  };
  const loose = ghost && 'start' in ghost ? ghost : undefined;
  const seam = ghost && 'index' in ghost ? ghost.index : undefined;

  /* Vẽ */

  const step = [1, 2, 5, 10, 15, 30, 60, 120].find((seconds) => seconds * zoom >= 56) ?? 300;
  const heldAt = held ? shots.findIndex((shot) => shot.scene.id === held.id) : -1;
  const end = lengthOf(view);

  function row(track: Track) {
    const items = view.items.filter((one) => one.track === track.id);
    const kinds = new Set(items.map((one) => one.kind));
    const long = items.some((one) => one.kind === 'sound' && !library.get(one.source)!.short);
    const name =
      track.kind === 'film'
        ? 'Phim'
        : track.kind === 'sound'
          ? long
            ? 'Nhạc'
            : 'Tiếng'
          : kinds.size > 1
            ? 'Lớp'
            : { text: 'Chữ', picture: 'Hình dán', video: 'Phim chồng', sound: '' }[items[0].kind];
    const sound = track.kind === 'sound';
    const flip = (change: Partial<Track>) =>
      edit({ ...film, tracks: film.tracks.map((one) => (one.id === track.id ? { ...one, ...change } : one)) });
    return (
      <div
        key={track.id}
        id={track.id}
        className="hang"
        data-hang={track.kind}
        data-off={track.off}
        data-locked={track.locked}
      >
        <div className="hang__ten">
          <span>{name}</span>
          <Tool
            small
            label={
              sound
                ? track.off
                  ? `Mở tiếng hàng ${name}`
                  : `Tắt tiếng hàng ${name}`
                : track.off
                  ? `Hiện hàng ${name}`
                  : `Ẩn hàng ${name}`
            }
            pressed={track.off}
            icon={sound ? track.off ? <Muted /> : <Sound /> : track.off ? <EyeOff /> : <Eye />}
            onClick={() => flip({ off: !track.off })}
          />
          <Tool
            small
            label={track.locked ? `Mở khóa hàng ${name}` : `Khóa hàng ${name}`}
            pressed={track.locked}
            icon={track.locked ? <Lock /> : <Unlock />}
            onClick={() => {
              if (!track.locked) select(undefined);
              flip({ locked: !track.locked });
            }}
          />
        </div>
        <div className="hang__giay">
          {track.kind === 'film' ? laid.map((shot, i) => scene(shot, i)) : items.map((item) => piece(item, track))}
          {track.kind === 'film' && (
            <button
              type="button"
              className="hang__them"
              style={{ left: end * zoom + 6 }}
              aria-label="Thêm cảnh vào cuối phim"
              onClick={editor.browse}
            >
              <Plus />
            </button>
          )}
          {track.kind === 'film' && seam !== undefined && (
            <i className="hang__chen" style={{ left: (shots[seam]?.start ?? total) * zoom }} />
          )}
          {loose && loose.track === track.id && <Shade ghost={loose} zoom={zoom} />}
        </div>
      </div>
    );
  }

  function scene(shot: Shot, i: number) {
    const { scene: one, start, end } = shot;
    const media = library.get(one.source)!;
    const lifted = lift?.id === one.id;
    const shift = heldAt >= 0 && i >= heldAt ? held!.shift : 0;
    const left = lifted ? lift.start : start + shift;
    return (
      <div key={one.id}>
        <div
          className="manh manh--canh"
          role="button"
          tabIndex={0}
          aria-label={`Cảnh ${i + 1}: ${one.text || media.name}`}
          aria-pressed={selected === one.id}
          data-lifted={lifted || undefined}
          data-noi={(i > 0 && one.join !== 'none') || undefined}
          style={{ left: left * zoom, width: (end - start) * zoom }}
          onPointerDown={(event) => {
            event.stopPropagation();
            if (event.button || (event.pointerType !== 'mouse' && selected !== one.id)) return;
            dragged.current = false;
            select(one.id);
            liftScene(event, shot);
          }}
          onClick={() => {
            if (dragged.current) {
              dragged.current = false;
              return;
            }
            choose(shot);
          }}
          onKeyDown={(event) => event.key === 'Enter' && choose(shot)}
        >
          <div className="manh__giay">
            <p>{one.text || media.name}</p>
            <Tiles media={media} from={one.from} to={one.to} scale={zoom / one.speed} height={44} />
            {media.sound && <Wave sound={media.sound} from={one.from} to={one.to} quiet={!one.volume} />}
          </div>
          {selected === one.id && <Edges one={shot} onTrim={trim} onNudge={nudge} />}
        </div>
        {i > 0 && !lift && !held && (
          <button
            type="button"
            className="noi"
            data-kieu={one.join}
            style={{ left: start * zoom }}
            aria-label={`Kiểu nối cảnh ${i} với cảnh ${i + 1}`}
            title="Kiểu nối hai cảnh"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              select(one.id);
              editor.inspect();
              requestAnimationFrame(() => document.getElementById('kieu-noi')?.scrollIntoView({ block: 'nearest' }));
            }}
          >
            <Join />
          </button>
        )}
      </div>
    );
  }

  function piece(item: Item, track: Track) {
    const media = 'source' in item ? library.get(item.source)! : undefined;
    const name = item.kind === 'text' ? item.text : media!.name;
    return (
      <div
        key={item.id}
        className={`manh manh--${item.kind}`}
        role="button"
        tabIndex={track.locked ? -1 : 0}
        aria-label={name}
        aria-pressed={selected === item.id}
        data-late={item.start >= end || undefined}
        style={{ left: item.start * zoom, width: item.length * zoom }}
        onPointerDown={(event) => {
          event.stopPropagation();
          if (event.button || (event.pointerType !== 'mouse' && selected !== item.id)) return;
          select(item.id);
          slide(event, item);
        }}
        onClick={() => choose(item)}
        onKeyDown={(event) => event.key === 'Enter' && choose(item)}
      >
        <div className="manh__giay">
          {item.kind === 'text' && <p data-font={item.font}>{item.text.replaceAll('\n', ' ')}</p>}
          {item.kind === 'picture' && (
            <>
              <img src={media!.src} alt="" draggable={false} />
              <p>{name}</p>
            </>
          )}
          {item.kind === 'video' && (
            <Tiles
              media={media!}
              from={item.from}
              to={item.from + item.length * item.speed}
              scale={zoom / item.speed}
              height={34}
            />
          )}
          {item.kind === 'sound' && (
            <>
              <p>{name}</p>
              {media!.sound && (
                <Wave sound={media!.sound} from={item.from} to={item.from + item.length} quiet={!item.volume} />
              )}
              <Fade side="vao" width={item.fadeIn * zoom} />
              <Fade side="ra" width={item.fadeOut * zoom} />
            </>
          )}
        </div>
        {selected === item.id && <Edges one={item} onTrim={trim} onNudge={nudge} />}
      </div>
    );
  }

  return (
    <div
      className="ban-dung"
      ref={box}
      role="group"
      aria-label="Bàn dựng"
      style={{ '--giay-px': `${zoom}px` } as CSSProperties}
      {...drop}
    >
      <div
        className="ban-dung__trong"
        style={{ width: `calc(var(--ten) + ${GAP + total * zoom}px + 40%)` }}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest('.hang__ten') || event.pointerType !== 'mouse') return;
          select(undefined);
          scrub(event);
        }}
        onClick={(event) => {
          // Ngón tay thì vuốt là cuộn, chạm vào chỗ trống mới là tua
          const target = event.target as HTMLElement;
          if (
            (event.nativeEvent as PointerEvent).pointerType !== 'mouse' &&
            !target.closest('button, .manh, .hang__ten')
          ) {
            seek(timeAt(event.clientX));
          }
        }}
      >
        <div
          className="thuoc"
          data-hang="tren"
          onPointerDown={(event) => {
            event.stopPropagation();
            scrub(event);
          }}
        >
          <div className="thuoc__giay" ref={zero} style={{ width: total * zoom }}>
            {Array.from({ length: Math.floor(total / step + 1e-6) + 1 }, (_, i) => (
              <span key={i} style={{ left: i * step * zoom }}>
                {minutes(i * step)}
              </span>
            ))}
          </div>
        </div>

        {loose && !loose.track && (
          <div className="hang hang--moi">
            <div className="hang__ten">Hàng mới</div>
            <div className="hang__giay">
              <Shade ghost={loose} zoom={zoom} />
            </div>
          </div>
        )}
        {view.tracks.map(row)}

        {near !== undefined && <i className="giong" style={{ left: `calc(var(--ten) + ${GAP + near * zoom}px)` }} />}
        <div className="duong" ref={line}>
          <Head onGrab={grabHead} onCut={command('cut').run} />
        </div>
      </div>
    </div>
  );
}

/** Cây kéo ở đầu đường cắt: kéo đi để tua, bấm một cái để cắt. Chỗ không cắt được thì cây kéo nhạt đi. */
function Head({ onGrab, onCut }: { onGrab: (event: ReactPointer, moved: () => void) => void; onCut: () => void }) {
  const { clock, film, selected } = useEditor();
  const able = useTime(clock, (time) => cut(film, time, selected) !== film);
  const moved = useRef(false);
  return (
    <button
      type="button"
      className="duong__keo"
      aria-label="Cắt ở đường cắt"
      aria-disabled={!able}
      title="Bấm để cắt (S), kéo để tua"
      onPointerDown={(event) => {
        event.stopPropagation();
        moved.current = false;
        onGrab(event, () => (moved.current = true));
      }}
      onClick={() => moved.current || onCut()}
    >
      <Scissors />
    </button>
  );
}

function Shade({ ghost, zoom }: { ghost: { start: number; length: number }; zoom: number }) {
  return <i className="hang__bong" style={{ left: ghost.start * zoom, width: ghost.length * zoom }} />;
}

function Fade({ side, width }: { side: 'vao' | 'ra'; width: number }) {
  return width > 2 ? <i className="manh__mo" data-phia={side} style={{ width }} /> : null;
}

type EdgesProps = {
  one: Shot | Item;
  onTrim: (event: ReactPointer, one: Shot | Item, edge: Edge) => void;
  onNudge: (event: KeyboardEvent, one: Shot | Item, edge: Edge) => void;
};

function Edges({ one, onTrim, onNudge }: EdgesProps) {
  const start = one.start;
  const end = 'scene' in one ? one.end : one.start + one.length;
  return (['start', 'end'] as const).map((edge) => (
    <button
      key={edge}
      type="button"
      className="mep"
      role="slider"
      data-mep={edge}
      aria-label={edge === 'start' ? 'Mép đầu' : 'Mép cuối'}
      aria-valuenow={Number((edge === 'start' ? start : end).toFixed(2))}
      aria-valuetext={`giây ${(edge === 'start' ? start : end).toFixed(2).replace('.', ',')}`}
      onPointerDown={(event) => event.button || onTrim(event, one, edge)}
      onKeyDown={(event) => onNudge(event, one, edge)}
    />
  ));
}

/** Các ảnh nhỏ trải dọc mảnh giấy. Chỉ vẽ phần đang giữ lại. */
function Tiles({
  media,
  from,
  to,
  scale,
  height,
}: {
  media: Media;
  from: number;
  to: number;
  scale: number;
  height: number;
}) {
  const wide = Math.round((height * 16) / 9);
  const first = Math.floor((from * scale) / wide);
  const last = Math.ceil((to * scale) / wide);
  const count = media.thumbs ? Math.ceil(media.duration / media.step! - 1e-6) : 1;
  return (
    <div className="manh__hinh" style={{ height }}>
      {Array.from({ length: last - first }, (_, i) => {
        const x = (first + i) * wide;
        const at = Math.min(Math.floor(x / scale / (media.step ?? 1)), count - 1);
        const look = media.thumbs
          ? {
              backgroundImage: `url("${media.thumbs}")`,
              backgroundSize: `auto ${height}px`,
              backgroundPositionX: -wide * at,
            }
          : { backgroundImage: `url("${media.src}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
        return <i key={first + i} style={{ left: x - from * scale, width: wide, ...look }} />;
      })}
    </div>
  );
}

const paths = new WeakMap<number[], string>();
function Wave({ sound, from, to, quiet }: { sound: number[]; from: number; to: number; quiet: boolean }) {
  let path = paths.get(sound);
  if (!path) {
    const top = sound.map((level, i) => `${i} ${-Math.max(level, 0.04)}`);
    const bottom = sound.map((level, i) => `${i} ${Math.max(level, 0.04)}`).reverse();
    path = `M${[...top, ...bottom].join('L')}Z`;
    paths.set(sound, path);
  }
  return (
    <svg
      className="manh__tieng"
      viewBox={`${from * 20} -1 ${(to - from) * 20} 2`}
      preserveAspectRatio="none"
      data-quiet={quiet || undefined}
    >
      <path d={path} />
    </svg>
  );
}

/** Phút:giây:khung hình. Chữ số của Momo Trust Sans rộng hẹp khác nhau, nên mỗi số nằm trong một ô cố định cho khỏi rung. */
export function Clock({ of, label }: { of?: number; label: string }) {
  const { clock } = useEditor();
  const frames = useTime(clock, (time) => Math.round((of ?? time) * FPS));
  const two = (value: number) => String(value).padStart(2, '0');
  const text = `${Math.floor(frames / FPS / 60)}:${two(Math.floor(frames / FPS) % 60)}:${two(frames % FPS)}`;
  return (
    <span className="gio" role="img" aria-label={`${label} ${text}`}>
      {[...text].map((char, i) => (
        <i key={i} data-dau={char === ':' || undefined}>
          {char}
        </i>
      ))}
    </span>
  );
}

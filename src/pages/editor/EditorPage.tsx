import { FloatingDelayGroup } from '@floating-ui/react';
import { GrainGradient } from '@paper-design/shaders-react';
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Toaster, toast } from 'sonner';
import { PageNav } from '../../components/PageNav';
import { makeClock, useTime } from './clock';
import { Tool } from './controls';
import { EditorProvider, type Command, type Editor, type Payload, type Spot, type Tab } from './editor';
import { ExportCard } from './ExportCard';
import {
  addScene,
  clamp,
  cut,
  cutAway,
  cutText,
  duplicate,
  find,
  FPS,
  history,
  indexAt,
  isScene,
  keepsLocks,
  lay,
  put,
  remove,
  toFrame,
  type Film,
} from './film';
import {
  Back,
  Bin,
  Copy,
  CutLeft,
  CutRight,
  Fit,
  Full,
  Knobs,
  Link,
  Magnet,
  Minus,
  Muted,
  Next,
  Pause,
  Play,
  Plus,
  Redo,
  Scissors,
  Search,
  Sound,
  Undo,
} from './icons';
import { Inspector } from './Inspector';
import {
  asPicture,
  asScene,
  asSound,
  asText,
  asVideo,
  BUILT_IN,
  FILMS,
  importFile,
  SAMPLE,
  SOUNDS,
  STICKERS,
  TEXTS,
  type Library,
  type Media,
} from './library';
import { Palette } from './Palette';
import { Panel, Rail } from './Panels';
import { Stage } from './Stage';
import { Clock, Timeline, ZOOM, type TimelineHandle } from './Timeline';
import './editor.css';

const FRAME = 1 / FPS;
const NO_SCENE = ['#7cc0f5', '#cfe6f7', '#ffd9bd', '#ff9fae', '#ffb08a'];

export function EditorPage() {
  const [work, dispatch] = useReducer(history, { past: [], now: SAMPLE, future: [] });
  const [library, setLibrary] = useState<Library>(BUILT_IN);
  const [clock] = useState(() => makeClock(1.75));
  const [playing, setPlaying] = useState(false);
  const [trimming, setTrimming] = useState(false);
  const [selected, select] = useState<string | undefined>('ten-phim');
  const [tab, setTab] = useState<Tab>('script');
  /** Chỉ có nghĩa trên màn hẹp, nơi hai ngăn trượt lên từ dưới. */
  const [sheet, setSheet] = useState<'kho' | 'sua'>();
  const [linked, setLinked] = useState(true);
  const [snapping, setSnapping] = useState(true);
  const [volume, setVolume] = useState(1);
  const [zoom, setZoom] = useState(40);
  const [tall, setTall] = useState(() => clamp(window.innerHeight * 0.38, 240, 344));
  const [searching, setSearching] = useState(false);
  const [exporting, setExporting] = useState(false);
  const timeline = useRef<TimelineHandle>(null);
  const focusNext = useRef<string>(null);

  const film = work.now;
  const shots = useMemo(() => lay(film.scenes), [film.scenes]);
  const total = shots.at(-1)?.end ?? 0;
  const light = useTime(clock, (time) => shots[indexAt(shots, time)]?.scene.source);

  // Xóa hay cắt ngắn mà đường cắt nằm ngoài phim thì kéo về cuối phim
  useLayoutEffect(() => {
    if (clock.get() > total) clock.set(total);
  }, [clock, total]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(at) {
      const next = clock.get() + Math.min(at - last, 100) / 1000;
      last = at;
      clock.set(Math.min(next, total));
      if (next >= total) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      // Dừng lại luôn là dừng đúng một khung hình, để vật thêm vào hiện ra ngay
      clock.set(Math.min(toFrame(clock.get()), total));
    };
  }, [playing, total, clock]);

  // Vừa cắt câu thì con trỏ sang đầu câu mới
  useLayoutEffect(() => {
    if (!focusNext.current) return;
    const field = document.getElementById(`loi-${focusNext.current}`) as HTMLTextAreaElement;
    focusNext.current = null;
    field.focus();
    field.setSelectionRange(0, 0);
  }, [film]);

  function edit(next: Film, key?: string) {
    if (!keepsLocks(film, next)) {
      toast('Hàng này đang khóa. Mở khóa rồi hãy sửa.', { id: 'khoa' });
      return false;
    }
    dispatch({ type: 'edit', film: next, key });
    return true;
  }

  function seek(time: number) {
    setPlaying(false);
    clock.set(Math.min(toFrame(Math.max(time, 0)), total));
  }

  function play() {
    if (!playing && clock.get() >= total - FRAME / 2) clock.set(0);
    setPlaying(!playing && total > 0);
  }

  /** Vật đang chọn mà đường cắt đi qua. Không có thì các lệnh cắt áp vào cảnh. */
  const underHead = () => {
    const item = film.items.find((one) => one.id === selected);
    return item && clock.get() > item.start && clock.get() < item.start + item.length ? item.id : undefined;
  };

  function cutLine(id: string, caret: number) {
    const next = cutText(film, id, caret);
    if (next === film || !edit(next)) return;
    const right = film.scenes.findIndex((one) => one.id === id) + 1;
    focusNext.current = next.scenes[right].id;
    setPlaying(false);
    clock.set(lay(next.scenes)[right].start);
  }

  /** Bỏ phần trái của một cảnh thì đường cắt về đầu phần còn lại. */
  function dropLeft() {
    const id = underHead();
    const shot = shots[indexAt(shots, clock.get())];
    if (!id && !shot) return;
    const next = cutAway(film, 'start', clock.get(), id, linked);
    if (next !== film && edit(next) && !id && shot) clock.set(shot.start);
  }

  /** Không chọn gì thì các lệnh xóa, nhân đôi áp vào cảnh dưới đường cắt. */
  const target = () => find(film, selected) ?? shots[indexAt(shots, clock.get())]?.scene;

  function drop() {
    if (selected === 'caption') {
      edit({ ...film, caption: { ...film.caption, look: 'off' } });
      select(undefined);
      return;
    }
    const one = target();
    if (!one) return;
    const next = remove(film, one.id, linked);
    if (!edit(next)) return;
    select(undefined);
    const gone = film.items.length - next.items.length;
    if (isScene(one) && gone) {
      toast(`Đã xóa cảnh cùng ${gone} lớp dính trên đó.`, {
        action: { label: 'Hoàn tác', onClick: () => dispatch({ type: 'undo' }) },
      });
    }
  }

  function copy() {
    const one = target();
    if (!one || selected === 'caption') return;
    const [next, id] = duplicate(film, one.id, linked);
    if (edit(next)) select(id);
  }

  function add(payload: Payload, spot: Spot = {}) {
    const start = toFrame(spot.time ?? clock.get());
    setPlaying(false);
    const at = { x: spot.x ?? 0.5, y: spot.y ?? 0.5 };
    setSheet(undefined);
    if ('text' in payload) {
      const item = { ...asText(payload.text, payload.style, start), ...at };
      if (!edit(put(film, item, spot.track, spot.fresh))) return;
      select(item.id);
      setSheet('sua');
      // Chữ vừa thêm được bôi đen sẵn để gõ đè lên
      requestAnimationFrame(() => {
        const field = document.getElementById('noi-dung') as HTMLTextAreaElement | null;
        field?.focus({ preventScroll: true });
        field?.select();
      });
      return;
    }
    const { media } = payload;
    if (media.kind === 'sound') {
      const item = asSound(media, start);
      // Nhạc dài hơn phim thì dừng cùng lúc với phim
      item.length = Math.min(item.length, Math.max(total - start, 1));
      edit(put(film, item, spot.track, spot.fresh));
      select(item.id);
    } else if (!spot.layer && spot.x === undefined && (media.kind === 'video' || media.mine)) {
      const scene = asScene(media);
      const index = spot.index ?? indexAt(shots, clock.get()) + 1;
      const next = addScene(film, scene, index, linked);
      if (!edit(next)) return;
      select(scene.id);
      clock.set(lay(next.scenes)[index].start);
    } else {
      const item = { ...(media.kind === 'video' ? asVideo : asPicture)(media, start), ...at };
      edit(put(film, item, spot.track, spot.fresh));
      select(item.id);
    }
  }

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    open: browse,
  } = useDropzone({
    noClick: true,
    noKeyboard: true,
    accept: { 'video/*': [], 'image/*': [], 'audio/*': [] },
    async onDrop(files, refused) {
      for (const { file } of refused) toast(`Kéo chưa mở được "${file.name}". Hãy thử phim, ảnh hoặc nhạc.`);
      if (!files.length) return;
      const reading = toast.loading('Đang đọc tệp của bạn');
      const made: Media[] = [];
      for (const file of files) {
        try {
          made.push(await importFile(file));
        } catch {
          toast(`Trình duyệt này không đọc được "${file.name}".`);
        }
      }
      toast.dismiss(reading);
      if (made.length) bring.current(made);
    },
  });

  /** Đưa các tệp vừa đọc xong vào cuối phim. */
  function bringIn(made: Media[]) {
    setLibrary((now) => new Map([...now, ...made.map((media) => [media.id, media] as const)]));
    let next = film;
    let last = '';
    for (const media of made) {
      const one = media.kind === 'sound' ? asSound(media, 0) : asScene(media);
      next = 'kind' in one ? put(next, one) : addScene(next, one, next.scenes.length, linked);
      last = one.id;
    }
    setTab(made.at(-1)!.kind === 'sound' ? 'sound' : 'film');
    if (!edit(next)) return;
    select(last);
    const shot = lay(next.scenes).find(({ scene }) => scene.id === last);
    if (shot) {
      setPlaying(false);
      clock.set(shot.start);
    }
  }
  // Đọc tệp lớn mất vài giây, lúc xong thì phim có thể đã sửa rồi. Phải thêm vào bản mới nhất.
  const bring = useRef(bringIn);
  bring.current = bringIn;

  function step(type: 'undo' | 'redo') {
    dispatch({ type });
    setPlaying(false);
  }

  function clear() {
    const empty: Film = {
      ...film,
      title: 'Phim mới',
      scenes: [],
      items: [],
      tracks: film.tracks.filter((one) => one.kind === 'film'),
    };
    if (!edit(empty)) return;
    select(undefined);
    setTab('film');
  }

  const grow = (by: number) => {
    setZoom(clamp(zoom * by, ZOOM.min, ZOOM.max));
  };

  /* Mọi lệnh nằm ở một chỗ: nút bấm, phím tắt và ô tìm lệnh cùng đọc danh sách này */
  const commands: Command[] = [
    {
      id: 'play',
      label: playing ? 'Dừng' : 'Phát',
      keys: 'Phím cách',
      icon: playing ? <Pause /> : <Play />,
      run: play,
    },
    {
      id: 'cut',
      label: 'Cắt',
      keys: 'S',
      icon: <Scissors />,
      disabled: !total,
      run: () => edit(cut(film, clock.get(), underHead())),
    },
    {
      id: 'cut-start',
      label: 'Bỏ phần bên trái',
      keys: 'Q',
      icon: <CutLeft />,
      disabled: !total,
      run: dropLeft,
    },
    {
      id: 'cut-end',
      label: 'Bỏ phần bên phải',
      keys: 'W',
      icon: <CutRight />,
      disabled: !total,
      run: () => edit(cutAway(film, 'end', clock.get(), underHead(), linked)),
    },
    { id: 'copy', label: 'Nhân đôi', keys: '⌘D', icon: <Copy />, disabled: !total, run: copy },
    { id: 'remove', label: 'Xóa', keys: '⌫', icon: <Bin />, disabled: !total && !selected, run: drop },
    { id: 'undo', label: 'Hoàn tác', keys: '⌘Z', icon: <Undo />, disabled: !work.past.length, run: () => step('undo') },
    {
      id: 'redo',
      label: 'Làm lại',
      keys: '⇧⌘Z',
      icon: <Redo />,
      disabled: !work.future.length,
      run: () => step('redo'),
    },
    {
      id: 'snap',
      label: 'Hít vào mép',
      keys: 'N',
      icon: <Magnet />,
      pressed: snapping,
      run: () => setSnapping(!snapping),
    },
    {
      id: 'link',
      label: 'Lớp đi theo cảnh',
      keys: 'L',
      icon: <Link />,
      pressed: linked,
      run: () => setLinked(!linked),
    },
    { id: 'fit', label: 'Vừa cả phim', keys: '⇧Z', icon: <Fit />, run: () => timeline.current!.fit() },
    { id: 'zoom-in', label: 'Phóng to bàn dựng', keys: '+', icon: <Plus />, run: () => grow(1.4) },
    { id: 'zoom-out', label: 'Thu nhỏ bàn dựng', keys: '−', icon: <Minus />, run: () => grow(1 / 1.4) },
    {
      id: 'full',
      label: 'Xem toàn màn hình',
      keys: 'F',
      icon: <Full />,
      run: () => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          document.querySelector('.khung')?.requestFullscreen().catch(() => {});
        }
      },
    },
    { id: 'palette', label: 'Tìm lệnh', keys: '⌘K', icon: <Search />, run: () => setSearching((open) => !open) },
    { id: 'export', label: 'Xuất video', icon: <Next />, run: () => setExporting(true) },
    { id: 'import', label: 'Thêm tệp của bạn', icon: <Plus />, run: () => browse() },
    { id: 'clear', label: 'Dọn bàn, làm phim mới', icon: <Bin />, run: clear },
  ].map((one) => ({ group: 'Lệnh', ...one }));
  const command = (id: string) => commands.find((one) => one.id === id)!;

  const picture = (src: string) => <img src={src} alt="" />;
  const actions: Command[] = [
    ...commands.filter((one) => one.id !== 'palette'),
    ...TEXTS.map((one) => ({
      id: one.name,
      group: 'Chữ',
      label: `Thêm ${one.name.toLowerCase()}`,
      run: () => add({ text: one.name, style: one.style }),
    })),
    ...STICKERS.map((media) => ({
      id: media.id,
      group: 'Hình dán',
      label: media.name,
      icon: picture(media.src),
      run: () => add({ media }),
    })),
    ...SOUNDS.map((media) => ({
      id: media.id,
      group: 'Âm thanh',
      label: media.name,
      icon: <Sound />,
      run: () => add({ media }),
    })),
    ...FILMS.map((media) => ({
      id: media.id,
      group: 'Phim',
      label: media.name,
      icon: <Play />,
      run: () => add({ media }),
    })),
  ];

  function onKeyDown(event: KeyboardEvent) {
    const on = event.target as HTMLElement;
    const key = event.key.toLowerCase();
    if ((event.metaKey || event.ctrlKey) && key === 'k') {
      if (exporting) return;
      event.preventDefault();
      setSearching((open) => !open);
      return;
    }
    if (searching || exporting || on.closest('[role="dialog"], [role="menu"]')) return;
    if (event.metaKey || event.ctrlKey) {
      const name = { z: event.shiftKey ? 'redo' : 'undo', y: 'redo', d: 'copy' }[key];
      if (!name) return;
      event.preventDefault();
      if (!command(name).disabled) command(name).run();
      return;
    }
    if (event.altKey) return;
    if (on.matches('textarea, select, input:not([type="radio"], [type="range"])')) {
      if (key === 'escape' && !on.matches('select')) {
        event.preventDefault();
        on.blur();
        if (on.id === 'noi-dung') select(undefined);
      }
      return;
    }
    const field = on.matches('input');
    const nudge = event.shiftKey ? 1 : FRAME;
    const invoke = (id: string) => {
      const one = command(id);
      return one.disabled ? undefined : one.run;
    };
    const run = {
      ' ': on.matches('button') ? undefined : play,
      arrowleft: field ? undefined : () => seek(clock.get() - nudge),
      arrowright: field ? undefined : () => seek(clock.get() + nudge),
      home: () => seek(0),
      end: () => seek(total),
      escape: () => select(undefined),
      s: invoke('cut'),
      q: invoke('cut-start'),
      w: invoke('cut-end'),
      n: invoke('snap'),
      l: invoke('link'),
      f: invoke('full'),
      z: event.shiftKey ? invoke('fit') : undefined,
      '+': () => grow(1.4),
      '=': () => grow(1.4),
      '-': () => grow(1 / 1.4),
      delete: invoke('remove'),
      backspace: invoke('remove'),
    }[key];
    if (!run) return;
    event.preventDefault();
    run();
  }

  // Bộ lắng nghe gắn một lần, luôn gọi hàm của lần vẽ mới nhất
  const keys = useRef(onKeyDown);
  keys.current = onKeyDown;
  useEffect(() => {
    const listen = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  const editor: Editor = {
    film,
    shots,
    total,
    library,
    clock,
    playing,
    trimming,
    setTrimming,
    selected,
    select,
    edit,
    seek,
    add,
    browse,
    linked,
    snapping,
    zoom,
    setZoom,
    command,
    inspect: () => setSheet('sua'),
  };

  const tool = (id: string, small = false) => {
    const { label, keys, icon, pressed, disabled, run } = command(id);
    return (
      <Tool
        key={id}
        small={small}
        label={label}
        keys={keys}
        icon={icon}
        pressed={pressed}
        disabled={disabled}
        onClick={run}
      />
    );
  };

  /** Kéo mép trên của bàn dựng để chia lại chỗ. */
  function resize(event: React.PointerEvent) {
    const from = event.clientY + tall;
    event.currentTarget.setPointerCapture(event.pointerId);
    const el = event.currentTarget as HTMLElement;
    const move = (now: PointerEvent) => setTall(clamp(from - now.clientY, 190, window.innerHeight - 330));
    el.addEventListener('pointermove', move);
    el.addEventListener('lostpointercapture', () => el.removeEventListener('pointermove', move), { once: true });
  }

  return (
    <EditorProvider value={editor}>
      <FloatingDelayGroup delay={{ open: 450, close: 80 }} timeoutMs={300}>
        {/* Bấm chuột vào nút không lấy tiêu điểm, để phím cách vẫn là phát và dừng */}
        <div
          {...getRootProps({
            className: 'ban',
            style: { '--cao-dung': `${tall}px` },
            onMouseDown: (event: React.MouseEvent) => {
              if (!(event.target as HTMLElement).closest('button:not([draggable])')) return;
              event.preventDefault();
              const at = document.activeElement;
              if (at instanceof HTMLElement && at.matches('input, textarea, select') && !at.closest('[role="dialog"]')) {
                at.blur();
              }
            },
          } as object)}
        >
          <input {...getInputProps({ 'aria-label': 'Chọn tệp phim, ảnh hoặc nhạc' })} />

          <header className="dau">
            <PageNav current="editor" />
            <input
              className="dau__ten"
              value={film.title}
              aria-label="Tên phim"
              onChange={(event) => edit({ ...film, title: event.target.value }, 'ten-phim')}
            />
            <div className="dau__giua">
              {tool('undo')}
              {tool('redo')}
            </div>
            <button type="button" className="dau__tim" onClick={() => setSearching(true)}>
              <Search />
              <span>Tìm lệnh</span>
              <kbd>⌘K</kbd>
            </button>
            <ExportCard open={exporting} onOpen={setExporting} />
          </header>

          <Rail
            tab={tab}
            open={sheet === 'kho'}
            onTab={(next) => {
              setSheet(sheet === 'kho' && next === tab ? undefined : 'kho');
              setTab(next);
            }}
          >
            <button
              type="button"
              className="gay__sua"
              aria-pressed={sheet === 'sua'}
              onClick={() => setSheet(sheet === 'sua' ? undefined : 'sua')}
            >
              <Knobs />
              Sửa
            </button>
          </Rail>
          <aside className="ngan" data-open={sheet === 'kho'} aria-label="Kho">
            <Panel tab={tab} onCut={cutLine} />
          </aside>

          <main className="chieu">
            <GrainGradient
              className="chieu__sang"
              aria-hidden="true"
              speed={0}
              frame={3000}
              shape="wave"
              colorBack="#ffffff"
              colors={(light && library.get(light)?.light) || NO_SCENE}
              softness={1}
              intensity={0.25}
              noise={0.08}
              scale={2.2}
              offsetX={0}
              offsetY={0.36}
            />
            <Stage volume={volume} />
            <div className="phat">
              <div className="phat__gio">
                <Clock label="Đang ở" />
                <Clock label="Cả phim" of={total} />
              </div>
              <div className="phat__giua">
                <Tool label="Lùi một khung hình" keys="←" icon={<Back />} onClick={() => seek(clock.get() - FRAME)} />
                <button
                  type="button"
                  className="phat__nut"
                  aria-label={playing ? 'Dừng' : 'Phát'}
                  title="Phím cách"
                  onClick={play}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <Tool label="Tới một khung hình" keys="→" icon={<Next />} onClick={() => seek(clock.get() + FRAME)} />
              </div>
              <div className="phat__phai">
                <Tool
                  label={volume ? 'Tắt loa' : 'Mở loa'}
                  icon={volume ? <Sound /> : <Muted />}
                  onClick={() => setVolume(volume ? 0 : 1)}
                />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  aria-label="Loa"
                  style={{ '--day': volume } as React.CSSProperties}
                  onChange={(event) => setVolume(Number(event.target.value))}
                />
                {tool('full')}
              </div>
            </div>
          </main>

          <aside className="sua" data-open={sheet === 'sua'} aria-label="Chỉnh sửa">
            <Inspector />
          </aside>

          <section className="dung" aria-label="Dựng phim">
            <div
              className="dung__mep"
              role="separator"
              aria-orientation="horizontal"
              aria-label="Chiều cao bàn dựng"
              aria-valuenow={tall}
              tabIndex={0}
              onPointerDown={resize}
              onDoubleClick={() => setTall(344)}
              onKeyDown={(event) => {
                const by = { ArrowUp: 16, ArrowDown: -16 }[event.key];
                if (by) setTall(clamp(tall + by, 190, window.innerHeight - 330));
              }}
            />
            <div className="cu" role="toolbar" aria-label="Đồ nghề">
              {['cut', 'cut-start', 'cut-end', 'copy', 'remove'].map((id) => tool(id))}
              <span className="cu__khoang" />
              {['snap', 'link'].map((id) => tool(id))}
              <div className="cu__phong">
                {tool('zoom-out')}
                <input
                  type="range"
                  min={Math.log(ZOOM.min)}
                  max={Math.log(ZOOM.max)}
                  step={0.01}
                  value={Math.log(zoom)}
                  aria-label="Độ phóng bàn dựng"
                  style={{ '--day': Math.log(zoom / ZOOM.min) / Math.log(ZOOM.max / ZOOM.min) } as React.CSSProperties}
                  onChange={(event) => setZoom(Math.exp(Number(event.target.value)))}
                />
                {tool('zoom-in')}
              </div>
              {tool('fit')}
            </div>
            <Timeline ref={timeline} />
          </section>

          {isDragActive && (
            <div className="tha-tep">
              <p>Thả vào đây</p>
            </div>
          )}
          <Palette open={searching} onOpen={setSearching} actions={actions} />
          {/*
            Bấm vào thông báo xong thì bỏ tiêu điểm ngay để thư viện không tự kéo tiêu điểm về nút cũ
            khi người dùng đã bấm sang ô khác.
          */}
          <div
            style={{ display: 'contents' }}
            onClick={() => {
              const at = document.activeElement;
              if (at instanceof HTMLElement && at.closest('[data-sonner-toaster]')) at.blur();
            }}
          >
            <Toaster position="bottom-center" containerAriaLabel="Thông báo" toastOptions={{ className: 'bao' }} />
          </div>
        </div>
      </FloatingDelayGroup>
    </EditorProvider>
  );
}

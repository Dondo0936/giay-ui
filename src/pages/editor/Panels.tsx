import { useEffect, useRef, useState, type DragEvent, type MouseEvent, type PointerEvent } from 'react';
import { carried, minutes, useEditor, type Payload, type Tab } from './editor';
import { Letter, Lines, Note, Pause, Play, Plus, Reel, Sticker } from './icons';
import { FILMS, SOUNDS, STICKERS, TEXTS, type Media } from './library';
import { Script } from './Script';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'script', label: 'Lời', icon: <Lines /> },
  { id: 'film', label: 'Phim', icon: <Reel /> },
  { id: 'text', label: 'Chữ', icon: <Letter /> },
  { id: 'sticker', label: 'Hình dán', icon: <Sticker /> },
  { id: 'sound', label: 'Âm thanh', icon: <Note /> },
];

type RailProps = { tab: Tab; open: boolean; onTab: (tab: Tab) => void; children?: React.ReactNode };

export function Rail({ tab, open, onTab, children }: RailProps) {
  return (
    <nav className="gay" aria-label="Kho" data-open={open}>
      {TABS.map(({ id, label, icon }) => (
        <button key={id} type="button" aria-pressed={id === tab} onClick={() => onTab(id)}>
          {icon}
          {label}
        </button>
      ))}
      {children}
    </nav>
  );
}

/** Kéo được vào bàn dựng hoặc khung hình, bấm thì đặt ngay đường cắt. */
function useCarry(payload: Payload) {
  const { add } = useEditor();
  return {
    draggable: true,
    onClick(event: MouseEvent<HTMLButtonElement>) {
      add(payload);
      // Bấm bằng chuột thì trả tiêu điểm lại, để phím cách phát phim chứ không thêm lần nữa
      if (event.detail) event.currentTarget.blur();
    },
    onDragStart(event: DragEvent) {
      carried.now = payload;
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.setData('text/plain', 'media' in payload ? payload.media.name : payload.text);
    },
    onDragEnd: () => (carried.now = undefined),
  };
}

export function Panel({ tab, onCut }: { tab: Tab; onCut: (id: string, caret: number) => void }) {
  const { film, library, select, inspect, browse, shots } = useEditor();
  const mine = [...library.values()].filter((one) => one.mine);
  const caption = { paper: 'Nhãn giấy', word: 'Từng chữ', plain: 'Chữ trơn', off: 'Đang tắt' }[film.caption.look];

  if (tab === 'script') {
    return (
      <>
        <div className="ngan__cuon">
          <Script onCut={onCut} />
          {shots.length > 0 && <p className="meo">Nhấn Enter giữa câu để cắt cả phim ngay chỗ đó.</p>}
        </div>
        <button
          type="button"
          className="ngan__chan"
          onClick={() => {
            select('caption');
            inspect();
          }}
        >
          Phụ đề <span>{caption}</span>
        </button>
      </>
    );
  }

  if (tab === 'film') {
    const footage = mine.filter((one) => one.kind !== 'sound');
    return (
      <div className="ngan__cuon">
        <button type="button" className="tha" onClick={browse}>
          <Plus />
          <b>Thêm phim, ảnh, nhạc</b>
          <span>hoặc thả tệp vào bất cứ đâu. Tệp ở lại trong máy bạn.</span>
        </button>
        {footage.length > 0 && <Grid title="Của bạn" list={footage} />}
        <Grid title="Phim mẫu" list={FILMS} />
      </div>
    );
  }

  if (tab === 'text') {
    return (
      <div className="ngan__cuon">
        <div className="mau-chu">
          {TEXTS.map((one) => (
            <TextCard key={one.name} {...one} />
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'sticker') {
    return (
      <div className="ngan__cuon">
        <div className="dan">
          {STICKERS.map((one) => (
            <StickerCard key={one.id} media={one} />
          ))}
        </div>
      </div>
    );
  }

  const songs = mine.filter((one) => one.kind === 'sound');
  return (
    <div className="ngan__cuon">
      {songs.length > 0 && <Sounds title="Của bạn" list={songs} />}
      <Sounds title="Nhạc" list={SOUNDS.filter((one) => !one.short)} />
      <Sounds title="Tiếng" list={SOUNDS.filter((one) => one.short)} />
      <button type="button" className="nut" onClick={browse}>
        Thêm nhạc của bạn
      </button>
    </div>
  );
}

function Grid({ title, list }: { title: string; list: Media[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="kho">
        {list.map((one) => (
          <FilmCard key={one.id} media={one} />
        ))}
      </div>
    </section>
  );
}

/** Rê chuột ngang tấm hình là xem lướt cả đoạn phim. */
function FilmCard({ media }: { media: Media }) {
  const { film } = useEditor();
  const [share, setShare] = useState(0);
  const count = media.thumbs ? Math.ceil(media.duration / media.step! - 1e-6) : 1;
  const used = film.scenes.some((one) => one.source === media.id);
  const at = Math.min(Math.floor(share * count), count - 1);
  return (
    <button
      type="button"
      className="tam"
      aria-label={`Thêm ${media.name}`}
      {...useCarry({ media })}
      onPointerMove={(event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        const { left, width } = event.currentTarget.getBoundingClientRect();
        setShare(Math.min(Math.max((event.clientX - left) / width, 0), 1));
      }}
      onPointerLeave={() => setShare(0)}
    >
      <i
        style={
          media.thumbs
            ? {
                backgroundImage: `url("${media.thumbs}")`,
                backgroundSize: `${count * 100}% 100%`,
                backgroundPositionX: count > 1 ? `${(at / (count - 1)) * 100}%` : 0,
              }
            : { backgroundImage: `url("${media.src}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
        }
      />
      <span>
        {media.name}
        <small>{used ? 'Đã dùng' : media.thumbs ? minutes(media.duration) : 'Ảnh'}</small>
      </span>
    </button>
  );
}

function TextCard({ name, sample, style }: (typeof TEXTS)[number]) {
  return (
    <button
      type="button"
      className="mau"
      data-font={style.font}
      data-paper={style.paper}
      aria-label={`Thêm chữ kiểu ${name}`}
      {...useCarry({ text: name, style })}
    >
      <span style={{ rotate: `${style.turn}deg` }}>{sample}</span>
    </button>
  );
}

function StickerCard({ media }: { media: Media }) {
  return (
    <button type="button" aria-label={`Dán ${media.name}`} title={media.name} {...useCarry({ media })}>
      <img src={media.src} alt="" draggable={false} />
    </button>
  );
}

function Sounds({ title, list }: { title: string; list: Media[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul className="nhac">
        {list.map((one) => (
          <SoundRow key={one.id} media={one} />
        ))}
      </ul>
    </section>
  );
}

/** Một lúc chỉ nghe thử một bài. */
let heard: HTMLAudioElement | undefined;

function SoundRow({ media }: { media: Media }) {
  const [on, setOn] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => () => audio.current?.pause(), []);

  function listen() {
    audio.current ??= Object.assign(new Audio(media.src), {
      onplay: () => setOn(true),
      onpause: () => setOn(false),
    });
    if (on) return audio.current.pause();
    heard?.pause();
    heard = audio.current;
    heard.currentTime = 0;
    heard.play().catch(() => {});
  }

  const bars = Array.from({ length: 36 }, (_, i) => media.sound![Math.floor((i / 36) * media.sound!.length)] ?? 0);
  return (
    <li>
      <button type="button" aria-label={on ? `Dừng ${media.name}` : `Nghe thử ${media.name}`} onClick={listen}>
        {on ? <Pause /> : <Play />}
      </button>
      <button type="button" className="nhac__ten" aria-label={`Thêm ${media.name}`} {...useCarry({ media })}>
        <span>{media.name}</span>
        <svg viewBox="0 0 72 16" aria-hidden="true">
          {bars.map((level, i) => (
            <rect key={i} x={i * 2} y={8 - level * 7 - 0.5} width="1" height={level * 14 + 1} />
          ))}
        </svg>
        <small>{media.short ? `${media.duration.toFixed(1).replace('.', ',')}s` : minutes(media.duration)}</small>
      </button>
    </li>
  );
}

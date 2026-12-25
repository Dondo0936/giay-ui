import type { ReactNode } from 'react';
import { Segmented } from '../../components/Segmented';
import { Choices, Slider, Tool } from './controls';
import { comma, minutes, useEditor } from './editor';
import {
  clamp,
  find,
  isScene,
  patch,
  raise,
  setSpeed,
  type Enter,
  type Exit,
  type Film,
  type Join,
  type Layer,
  type Look,
  type Paper,
  type Scene,
  type SoundItem,
  type TextItem,
  type VideoItem,
} from './film';
import { Close, Down, Up } from './icons';

const percent = (value: number) => `${Math.round(value * 100)}%`;
const seconds = (value: number) => `${comma(value, 2)} giây`;

const SPEEDS = [0.5, 1, 1.5, 2].map((value) => ({ value, label: `${comma(value)}×` }));
const LOOKS: { value: Look; label: string }[] = [
  { value: 'none', label: 'Gốc' },
  { value: 'sun', label: 'Nắng' },
  { value: 'rain', label: 'Mưa' },
  { value: 'old', label: 'Giấy cũ' },
  { value: 'ink', label: 'Mực đen' },
  { value: 'bold', label: 'Đậm' },
];
const JOINS: { value: Join; label: string }[] = [
  { value: 'none', label: 'Cắt thẳng' },
  { value: 'fade', label: 'Dán mờ' },
  { value: 'push', label: 'Đẩy sang' },
  { value: 'tear', label: 'Xé giấy' },
];
const ENTERS: { value: Enter; label: string }[] = [
  { value: 'none', label: 'Hiện luôn' },
  { value: 'fade', label: 'Mờ dần' },
  { value: 'rise', label: 'Trồi lên' },
  { value: 'drop', label: 'Dán xuống' },
  { value: 'write', label: 'Viết ra' },
];
const EXITS: { value: Exit; label: string }[] = [
  { value: 'none', label: 'Mất luôn' },
  { value: 'fade', label: 'Mờ dần' },
  { value: 'fall', label: 'Rơi xuống' },
];
const PAPERS: { value: Paper; label: string }[] = [
  { value: 'none', label: 'Không' },
  { value: 'paper', label: 'Trắng' },
  { value: 'ink', label: 'Đen' },
  { value: 'tape', label: 'Băng dính' },
];
const COLORS = ['#151515', '#ffffff', '#2438c4', '#b3122a', '#ffcf4a', '#ff7a66'];
const COLOR_NAMES = ['Mực đen', 'Trắng', 'Bút bi', 'Đỏ mộc', 'Vàng', 'San hô'];
const RATIOS: { value: Film['ratio']; label: string }[] = [
  { value: '16:9', label: '16:9' },
  { value: '1:1', label: '1:1' },
  { value: '9:16', label: '9:16' },
];

/** Ngăn bên phải luôn nói về thứ đang chọn. Không chọn gì thì nói về cả bộ phim. */
export function Inspector() {
  const { film, shots, selected, select, library } = useEditor();
  const one = find(film, selected);
  let title = 'Cả phim';
  let body: ReactNode = <Whole />;
  if (selected === 'caption') [title, body] = ['Phụ đề', <CaptionForm key="caption" />];
  else if (one && isScene(one)) {
    title = `Cảnh ${shots.findIndex((shot) => shot.scene === one) + 1}`;
    body = <SceneForm key={one.id} scene={one} />;
  } else if (one?.kind === 'sound') {
    title = library.get(one.source)!.name;
    body = <SoundForm key={one.id} item={one} />;
  } else if (one) {
    title = one.kind === 'text' ? 'Chữ' : library.get(one.source)!.name;
    body = <LayerForm key={one.id} item={one} />;
  }
  return (
    <>
      <header className="sua__dau">
        <h2>{title}</h2>
        {title !== 'Cả phim' && (
          <Tool label="Bỏ chọn" keys="Esc" icon={<Close />} small onClick={() => select(undefined)} />
        )}
      </header>
      <div className="sua__cuon">{body}</div>
    </>
  );
}

/** Sửa một thứ. Kéo một thanh trượt là một lần hoàn tác. */
function useChange(id: string) {
  const { film, edit } = useEditor();
  return (change: object) => edit(patch(film, id, change), `sua:${id}:${Object.keys(change)}`);
}

function Whole() {
  const { film, edit, total, shots, command } = useEditor();
  const keys = ['play', 'cut', 'cut-start', 'cut-end', 'copy', 'remove', 'undo', 'palette'];
  return (
    <>
      <Choices
        name="khung"
        legend="Khung hình"
        across={3}
        value={film.ratio}
        options={RATIOS.map((one) => ({ ...one, art: <i className="ti-le" data-ti-le={one.value} /> }))}
        onChange={(ratio) => edit({ ...film, ratio })}
      />
      <dl className="so-lieu">
        <div>
          <dt>Dài</dt>
          <dd>{minutes(total)}</dd>
        </div>
        <div>
          <dt>Cảnh</dt>
          <dd>{shots.length}</dd>
        </div>
        <div>
          <dt>Lớp</dt>
          <dd>{film.items.filter((one) => one.kind !== 'sound').length}</dd>
        </div>
      </dl>
      <section className="phim-tat">
        <h3>Phím tắt</h3>
        <ul>
          {keys.map(command).map((one) => (
            <li key={one.id}>
              {one.label} <kbd>{one.keys}</kbd>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function CaptionForm() {
  const { film, edit } = useEditor();
  const { caption } = film;
  const change = (next: Partial<Film['caption']>) =>
    edit({ ...film, caption: { ...caption, ...next } }, `phu-de:${Object.keys(next)}`);
  return (
    <>
      <Choices
        name="kieu-phu-de"
        legend="Kiểu"
        across={2}
        value={caption.look}
        options={[
          { value: 'paper', label: 'Nhãn giấy', art: <Sample look="paper" /> },
          { value: 'word', label: 'Từng chữ', art: <Sample look="word" /> },
          { value: 'plain', label: 'Chữ trơn', art: <Sample look="plain" /> },
          { value: 'off', label: 'Tắt', art: <Sample look="off" /> },
        ]}
        onChange={(look) => change({ look })}
      />
      <Slider
        label="Cỡ"
        value={caption.size}
        min={0.6}
        max={2}
        step={0.05}
        rest={1}
        show={percent}
        onChange={(size) => change({ size })}
      />
      <Slider
        label="Chỗ đứng"
        value={1 - caption.y}
        min={0}
        max={0.88}
        step={0.01}
        rest={0.07}
        show={percent}
        onChange={(up) => change({ y: 1 - up })}
      />
      <p className="meo">Lời phụ đề lấy từ ngăn Lời. Kéo phụ đề trên khung hình cũng đổi được chỗ đứng.</p>
    </>
  );
}

const Sample = ({ look }: { look: Film['caption']['look'] }) => (
  <i className="mau-phu-de" data-kieu={look}>
    <b>chào</b> <b>phố</b>
  </i>
);

function SceneForm({ scene }: { scene: Scene }) {
  const { film, library, linked, edit } = useEditor();
  const change = useChange(scene.id);
  const media = library.get(scene.source)!;
  const thumb = media.thumbs
    ? { backgroundImage: `url("${media.thumbs}")`, backgroundSize: 'auto 100%' }
    : { backgroundImage: `url("${media.src}")`, backgroundSize: 'cover' };
  const first = film.scenes[0] === scene;
  return (
    <>
      <Slider
        label="Phóng hình"
        value={scene.zoom}
        min={1}
        max={3}
        step={0.02}
        rest={1}
        show={percent}
        onChange={(zoom) => change({ zoom })}
      />
      <Choices
        name="mau-phim"
        legend="Màu phim"
        across={3}
        value={scene.look}
        options={LOOKS.map((one) => ({ ...one, art: <i className="mau-phim" data-mau={one.value} style={thumb} /> }))}
        onChange={(look) => change({ look })}
      />
      {scene.look !== 'none' && (
        <Slider
          label="Độ đậm"
          value={scene.strength}
          min={0}
          max={1}
          step={0.01}
          rest={1}
          show={percent}
          onChange={(strength) => change({ strength })}
        />
      )}
      {media.kind === 'video' && (
        <>
          <Field label="Tốc độ">
            <Segmented
              name="toc-do"
              options={SPEEDS}
              value={scene.speed}
              onChange={(speed) => edit(setSpeed(film, scene.id, speed, linked))}
            />
          </Field>
          <Slider
            label="Tiếng của cảnh"
            value={scene.volume}
            min={0}
            max={1}
            step={0.01}
            rest={1}
            show={percent}
            onChange={(volume) => change({ volume })}
          />
        </>
      )}
      {!first && (
        <div id="kieu-noi">
          <Choices
            name="kieu-noi"
            legend="Nối với cảnh trước"
            across={2}
            value={scene.join}
            options={JOINS.map((one) => ({ ...one, art: <i className="mau-noi" data-kieu={one.value} /> }))}
            onChange={(join) => change({ join })}
          />
          {scene.join !== 'none' && (
            <Slider
              label="Nối trong"
              value={scene.joining}
              min={0.25}
              max={1.5}
              step={0.05}
              rest={0.5}
              show={seconds}
              onChange={(joining) => change({ joining })}
            />
          )}
        </div>
      )}
    </>
  );
}

function LayerForm({ item }: { item: Layer }) {
  const { film, edit } = useEditor();
  const change = useChange(item.id);
  const layers = film.tracks.filter((one) => one.kind === 'layer');
  const at = layers.findIndex((one) => one.id === item.track);
  return (
    <>
      {item.kind === 'text' && <TextForm item={item} />}
      {item.kind === 'video' && <VideoForm item={item} />}
      <Slider
        label="Cỡ"
        value={item.size}
        min={item.kind === 'text' ? 0.03 : 0.08}
        max={item.kind === 'text' ? 0.5 : 1.5}
        step={0.005}
        rest={item.kind === 'text' ? 0.12 : 0.42}
        show={percent}
        onChange={(size) => change({ size })}
      />
      <Slider
        label="Xoay"
        value={item.turn}
        min={-180}
        max={180}
        step={1}
        rest={0}
        show={(turn) => `${turn}°`}
        onChange={(turn) => change({ turn })}
      />
      <Slider
        label="Độ rõ"
        value={item.opacity}
        min={0}
        max={1}
        step={0.01}
        rest={1}
        show={percent}
        onChange={(opacity) => change({ opacity })}
      />
      <div className="vao-ra">
        <Pull
          label="Vào"
          options={ENTERS.filter((one) => item.kind === 'text' || one.value !== 'write')}
          value={item.enter}
          onChange={(enter) => change({ enter })}
        />
        <Pull label="Ra" options={EXITS} value={item.exit} onChange={(exit) => change({ exit })} />
      </div>
      {layers.length > 1 && (
        <Field label="Thứ tự lớp">
          <Tool
            label="Đưa lên trên"
            icon={<Up />}
            disabled={at === 0}
            onClick={() => edit(raise(film, item.track, 1))}
          />
          <Tool
            label="Đưa xuống dưới"
            icon={<Down />}
            disabled={at === layers.length - 1}
            onClick={() => edit(raise(film, item.track, -1))}
          />
        </Field>
      )}
    </>
  );
}

function TextForm({ item }: { item: TextItem }) {
  const change = useChange(item.id);
  return (
    <>
      <textarea
        id="noi-dung"
        className="o-chu"
        rows={2}
        value={item.text}
        aria-label="Nội dung chữ"
        onChange={(event) => change({ text: event.target.value })}
      />
      <Segmented
        name="phong"
        options={[
          { value: 'sans', label: 'Chữ in' },
          { value: 'bold', label: 'In đậm' },
          { value: 'hand', label: 'Viết tay' },
        ]}
        value={item.font === 'hand' ? 'hand' : item.bold ? 'bold' : 'sans'}
        onChange={(font) => change({ font: font === 'hand' ? 'hand' : 'sans', bold: font === 'bold' })}
      />
      <Choices
        name="giay"
        legend="Nền"
        across={4}
        value={item.paper}
        options={PAPERS.map((one) => ({ ...one, art: <i className="mau-giay" data-giay={one.value} /> }))}
        onChange={(paper) => {
          // Đổi nền mà chữ chìm mất thì đổi luôn màu chữ
          const lost = paper === 'ink' ? item.color === '#151515' : paper !== 'none' && item.color === '#ffffff';
          change(lost ? { paper, color: paper === 'ink' ? '#ffffff' : '#151515' } : { paper });
        }}
      />
      <fieldset className="mau-muc">
        <legend>Màu chữ</legend>
        {COLORS.map((color, i) => (
          <label key={color} title={COLOR_NAMES[i]} style={{ background: color }}>
            <input
              type="radio"
              name="mau-chu"
              aria-label={COLOR_NAMES[i]}
              checked={item.color === color}
              onChange={() => change({ color })}
            />
          </label>
        ))}
        <label className="mau-muc__khac" title="Màu khác" style={{ '--mau': item.color } as React.CSSProperties}>
          <input
            type="color"
            aria-label="Màu khác"
            value={item.color}
            onChange={(event) => change({ color: event.target.value })}
          />
        </label>
      </fieldset>
    </>
  );
}

function VideoForm({ item }: { item: VideoItem }) {
  const { library } = useEditor();
  const change = useChange(item.id);
  const rest = library.get(item.source)!.duration - item.from;
  return (
    <>
      <Field label="Tốc độ">
        <Segmented
          name="toc-do-lop"
          options={SPEEDS}
          value={item.speed}
          onChange={(speed) => change({ speed, length: Math.min(item.length, rest / speed) })}
        />
      </Field>
      <Slider
        label="Tiếng"
        value={item.volume}
        min={0}
        max={1}
        step={0.01}
        rest={0}
        show={percent}
        onChange={(volume) => change({ volume })}
      />
    </>
  );
}

function SoundForm({ item }: { item: SoundItem }) {
  const change = useChange(item.id);
  const most = Math.min(item.length / 2, 6);
  return (
    <>
      <Slider
        label="Âm lượng"
        value={item.volume}
        min={0}
        max={1}
        step={0.01}
        rest={0.7}
        show={percent}
        onChange={(volume) => change({ volume })}
      />
      <Slider
        label="To dần lúc đầu"
        value={clamp(item.fadeIn, 0, most)}
        min={0}
        max={most}
        step={0.05}
        rest={0}
        show={seconds}
        onChange={(fadeIn) => change({ fadeIn })}
      />
      <Slider
        label="Nhỏ dần lúc cuối"
        value={clamp(item.fadeOut, 0, most)}
        min={0}
        max={most}
        step={0.05}
        rest={0}
        show={seconds}
        onChange={(fadeOut) => change({ fadeOut })}
      />
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="dong">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

type PullProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

function Pull<T extends string>({ label, options, value, onChange }: PullProps<T>) {
  return (
    <label>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((one) => (
          <option key={one.value} value={one.value}>
            {one.label}
          </option>
        ))}
      </select>
    </label>
  );
}

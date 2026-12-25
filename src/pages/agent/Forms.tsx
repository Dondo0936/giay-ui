import { DayPicker } from '@daypicker/react';
import { vi } from '@daypicker/react/locale/vi';
import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Segmented } from '../../components/Segmented';
import {
  get,
  newId,
  patchBot,
  set,
  useBot,
  useHoi,
  whenText,
  type Bot,
  type Doc,
  type Routine,
  type Shape,
  type When,
} from './hoi';
import * as Icon from './icons';
import { Face, Mask, SHAPES } from './Mask';
import { openChat, runScene } from './play';
import { Dialog } from './popups';
import { blank, COLORS } from './sample';
import { meet } from './script';

type FormProps = {
  title: string;
  ok: string;
  ready: boolean;
  className?: string;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
};

function Form({ title, ok, ready, className, onClose, onSave, children }: FormProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    onSave();
    onClose();
  };
  return (
    <Dialog title={title} className={className} onClose={onClose}>
      <form className="mau-don" onSubmit={submit}>
        {children}
        <div className="hop__nut">
          <button type="button" className="nut" onClick={onClose}>
            Thôi
          </button>
          <button type="submit" className="nut nut--den" disabled={!ready}>
            {ok}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const taken = (name: string, id?: string) =>
  get().bots.some((bot) => bot.id !== id && bot.name.toLowerCase() === name.toLowerCase());

/** Tạo trợ lý mới, hoặc sửa tên và mặt nạ của trợ lý đang có. */
export function MaskForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const bot = useBot(id ?? '');
  const [name, setName] = useState(bot?.name ?? '');
  const [job, setJob] = useState(bot?.job ?? '');
  const [shape, setShape] = useState<Shape>(bot?.shape ?? 'tho');
  const [color, setColor] = useState(bot?.color ?? '#ef6a9c');
  const clean = name.trim();
  const same = clean !== '' && taken(clean, id);

  const save = () => {
    if (bot) {
      patchBot(bot.id, bot.members ? { name: clean } : { name: clean, job: job.trim() || bot.job, shape, color });
      return;
    }
    const made = blank({ id: newId('tro-ly'), name: clean, job: 'Trợ lý mới', shape, color, seen: true });
    set((now) => ({ ...now, bots: [...now.bots, made] }));
    openChat(made.id);
    runScene(made.id, meet);
  };

  return (
    <Form
      title={bot ? (bot.members ? 'Đổi tên nhóm' : `Sửa ${bot.name}`) : 'Trợ lý mới'}
      ok={bot ? 'Lưu' : 'Tạo trợ lý'}
      ready={clean !== '' && !same}
      onClose={onClose}
      onSave={save}
    >
      {!bot?.members && (
        <div className="thu-mat">
          <Mask key={shape} shape={shape} color={color} size={136} mood={clean ? 'idle' : 'wait'} />
        </div>
      )}
      <label className="o">
        <span>Tên</span>
        <input
          value={name}
          maxLength={24}
          placeholder="Ví dụ: Ca, Bếp, Quảng cáo"
          aria-invalid={same}
          aria-describedby="ten-loi"
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <p id="ten-loi" className="loi" role="alert">
        {same && `Đã có ${clean} rồi. Đặt tên khác để khi nhắc @ không bị lẫn.`}
      </p>
      {bot && !bot.members && (
        <label className="o">
          <span>Việc chính</span>
          <input value={job} maxLength={60} onChange={(event) => setJob(event.target.value)} />
        </label>
      )}
      {!bot?.members && (
        <>
          <fieldset className="chon-mat">
            <legend>Mặt nạ</legend>
            {(Object.keys(SHAPES) as Shape[]).map((key) => (
              <label key={key}>
                <input
                  type="radio"
                  name="mat-na"
                  checked={key === shape}
                  aria-label={SHAPES[key].name}
                  onChange={() => setShape(key)}
                />
                <Mask shape={key} color={color} size={48} />
              </label>
            ))}
          </fieldset>
          <fieldset className="chon-mau">
            <legend>Màu giấy</legend>
            {COLORS.map((one) => (
              <label key={one.value} style={{ '--mau': one.value } as CSSProperties}>
                <input
                  type="radio"
                  name="mau"
                  checked={one.value === color}
                  aria-label={one.name}
                  onChange={() => setColor(one.value)}
                />
                <i />
              </label>
            ))}
          </fieldset>
        </>
      )}
    </Form>
  );
}

export function GroupForm({ onClose }: { onClose: () => void }) {
  const bots = useHoi((now) => now.bots);
  const [name, setName] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const clean = name.trim();
  const same = clean !== '' && taken(clean);
  const save = () => {
    const id = newId('nhom');
    const group = blank({
      id,
      name: clean,
      job: '',
      shape: 'cop',
      color: '#ef6a9c',
      members,
      seen: true,
      suggests: ['Mọi người giới thiệu đi', 'Mọi người làm tới đâu rồi?'],
    });
    set((now) => ({ ...now, bots: [...now.bots, group] }));
    openChat(id);
  };
  return (
    <Form
      title="Nhóm mới"
      ok="Tạo nhóm"
      ready={clean !== '' && !same && members.length > 1}
      onClose={onClose}
      onSave={save}
    >
      <label className="o">
        <span>Tên nhóm</span>
        <input
          value={name}
          maxLength={32}
          placeholder="Ví dụ: Tết Đinh Mùi"
          aria-invalid={same}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <p className="loi" role="alert">
        {same && `Đã có nhóm hoặc trợ lý tên ${clean}.`}
      </p>
      <fieldset className="chon-nguoi">
        <legend>Chọn từ 2 tới 6 trợ lý</legend>
        {bots
          .filter((bot) => !bot.members)
          .map((bot) => {
            const on = members.includes(bot.id);
            return (
              <label key={bot.id}>
                <Face bot={bot} size={36} still />
                <span>
                  {bot.name}
                  <small>{bot.job}</small>
                </span>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!on && members.length >= 6}
                  onChange={() => setMembers(on ? members.filter((id) => id !== bot.id) : [...members, bot.id])}
                />
              </label>
            );
          })}
      </fieldset>
    </Form>
  );
}

const WEEK: [day: number, short: string, name: string][] = [
  [1, 'T2', 'Thứ hai'],
  [2, 'T3', 'Thứ ba'],
  [3, 'T4', 'Thứ tư'],
  [4, 'T5', 'Thứ năm'],
  [5, 'T6', 'Thứ sáu'],
  [6, 'T7', 'Thứ bảy'],
  [0, 'CN', 'Chủ nhật'],
];
const EVENTS = ['một món sắp hết', 'có đơn trên 500.000 ₫', 'khách nhắn tin', 'giá bò đổi quá 5%'];
const isoDay = (day: Date) =>
  `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;

/** Hẹn việc định kỳ. Câu trên cùng đọc lại đúng điều vừa chọn. */
export function RoutineForm({ bot, routine, onClose }: { bot: Bot; routine?: Routine; onClose: () => void }) {
  const old = routine?.when;
  const [text, setText] = useState(routine?.text ?? '');
  const [kind, setKind] = useState<When['kind']>(old?.kind ?? 'week');
  const [days, setDays] = useState(old?.kind === 'week' ? old.days : [1, 2, 3, 4, 5]);
  const [time, setTime] = useState(old && old.kind !== 'event' ? old.time.padStart(5, '0') : '08:00');
  const [date, setDate] = useState(old?.kind === 'once' ? old.date : isoDay(new Date(Date.now() + 864e5)));
  const [event, setEvent] = useState(old?.kind === 'event' ? old.event : EVENTS[0]);

  const shown = time.replace(/^0/, '');
  const when: When =
    kind === 'week' ? { kind, days, time: shown } : kind === 'once' ? { kind, date, time: shown } : { kind, event };
  const past = kind === 'once' && new Date(`${date}T${time}`) <= new Date();
  const ready =
    text.trim() !== '' && (kind !== 'week' || days.length > 0) && (kind === 'event' || time !== '') && !past;
  const task = text.trim().replace(/^./u, (first) => first.toLowerCase());

  const save = () => {
    const next: Routine = { id: routine?.id ?? newId('viec'), text: text.trim(), when, on: routine?.on ?? true };
    patchBot(bot.id, ({ routines }) => ({
      routines: routine ? routines.map((one) => (one.id === routine.id ? next : one)) : [...routines, next],
    }));
  };

  return (
    <Form
      title={routine ? 'Sửa việc định kỳ' : 'Việc định kỳ mới'}
      ok={routine ? 'Lưu' : 'Hẹn việc'}
      ready={ready}
      onClose={onClose}
      onSave={save}
    >
      <p className="doc-lai" data-ready={ready || undefined}>
        <Face bot={bot} size={40} still />
        <span>
          {past
            ? 'Giờ này đã qua rồi, bạn chọn giờ khác nhé.'
            : kind === 'week' && !days.length
              ? 'Chọn ít nhất một ngày.'
              : `${whenText(when)}, ${bot.name} sẽ ${task || '…'}`}
        </span>
      </p>
      <label className="o">
        <span>Việc cần làm</span>
        <input
          value={text}
          maxLength={80}
          placeholder="Ví dụ: Soạn đơn đặt hàng"
          onChange={(change) => setText(change.target.value)}
        />
      </label>
      <Segmented
        name="khi-nao"
        options={[
          { value: 'week', label: 'Hằng tuần' },
          { value: 'once', label: 'Một lần' },
          { value: 'event', label: 'Khi có việc' },
        ]}
        value={kind}
        onChange={setKind}
      />
      {kind === 'week' && (
        <div className="cac-thu" role="group" aria-label="Những ngày chạy">
          {WEEK.map(([day, short, name]) => (
            <button
              key={day}
              type="button"
              aria-label={name}
              aria-pressed={days.includes(day)}
              onClick={() => setDays(days.includes(day) ? days.filter((one) => one !== day) : [...days, day])}
            >
              {short}
            </button>
          ))}
        </div>
      )}
      {kind === 'once' && (
        <DayPicker
          mode="single"
          required
          locale={vi}
          weekStartsOn={1}
          disabled={{ before: new Date() }}
          selected={new Date(`${date}T00:00`)}
          defaultMonth={new Date(`${date}T00:00`)}
          onSelect={(day: Date) => setDate(isoDay(day))}
          classNames={{
            root: 'lich',
            months: 'lich__cac',
            month: 'lich__thang',
            nav: 'lich__nut',
            month_grid: 'lich__o',
            month_caption: 'lich__ten',
            day_button: 'lich__ngay',
            selected: 'la-chon',
            today: 'la-nay',
            disabled: 'la-tat',
            outside: 'la-ngoai',
          }}
        />
      )}
      {kind !== 'event' && (
        <label className="o o--ngang">
          <span>Lúc</span>
          <input type="time" value={time} onChange={(change) => setTime(change.target.value)} />
        </label>
      )}
      {kind === 'event' && (
        <fieldset className="su-kien">
          <legend className="an">Khi nào thì chạy</legend>
          {[...new Set([...EVENTS, event])].map((one) => (
            <label key={one}>
              <input type="radio" name="su-kien" checked={one === event} onChange={() => setEvent(one)} />
              {one.replace(/^./u, (first) => first.toUpperCase())}
            </label>
          ))}
        </fieldset>
      )}
    </Form>
  );
}

/* Xem tệp */

export function download(doc: Doc) {
  const mine = doc.content.startsWith('blob:');
  const url = mine ? doc.content : URL.createObjectURL(new Blob([`\ufeff${doc.content}`], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: doc.name }).click();
  if (!mine) setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Cắt một dòng CSV. Ô nằm trong ngoặc kép thì dấu phẩy ở trong là chữ. */
const cellsOf = (line: string) =>
  [...`${line},`.matchAll(/(?:"((?:[^"]|"")*)"|([^,]*)),/g)].map(
    ([, quoted, bare]) => quoted?.replaceAll('""', '"') ?? bare,
  );

export function DocView({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const rows = doc.kind === 'table' ? doc.content.trim().split(/\r?\n/).map(cellsOf) : [];
  const nice = (cell: string) => (/^\d{4,}$/.test(cell) ? Number(cell).toLocaleString('vi-VN') : cell);
  return (
    <Dialog title={doc.name} className="hop--tep" onClose={onClose}>
      <div className="xem">
        {doc.kind === 'table' && (
          <table>
            <thead>
              <tr>
                {rows[0].map((cell, i) => (
                  <th key={i}>{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(1).map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{nice(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {doc.kind === 'image' && <img src={doc.content} alt={doc.name} />}
        {doc.kind === 'letter' && <p>{doc.content}</p>}
        {doc.kind === 'other' && <p className="ben__trong">Loại tệp này chưa xem trước được. Bạn tải về để mở.</p>}
      </div>
      <div className="hop__nut">
        <button type="button" className="nut nut--den" onClick={() => download(doc)}>
          <Icon.Download />
          Tải về
        </button>
      </div>
    </Dialog>
  );
}

const KEYS: [string, string][] = [
  ['Tìm trợ lý, việc, tin nhắn', '⌘K'],
  ['Mở hoặc đóng ngăn bên', '⌘B'],
  ['Trợ lý phía trên, phía dưới', '⌥↑ ⌥↓'],
  ['Gửi tin', '↵'],
  ['Xuống dòng', '⇧↵'],
  ['Dừng việc đang làm', 'Esc'],
  ['Nhắc một trợ lý', '@'],
  ['Chọn việc có sẵn', '/'],
  ['Mở bảng này', '?'],
];

export function KeysView({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Phím tắt" className="hop--nho" onClose={onClose}>
      <dl className="phim">
        {KEYS.map(([what, keys]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>
              {keys.split(' ').map((one) => (
                <kbd key={one}>{one}</kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}

import { useState } from 'react';
import { toast } from 'sonner';
import { Segmented } from '../../components/Segmented';
import { jobOf, matches, nextRun, patchBot, useHoi, whenText, type Bot, type Routine } from './hoi';
import * as Icon from './icons';
import { AppIcon, DocRow, moodText } from './Cards';
import { Machine } from './Computer';
import { Face } from './Mask';
import { isBusy, note, openChat, runScene } from './play';
import { Tool, useShow } from './popups';
import { appOf } from './sample';
import { sceneFor } from './script';

/** Ngăn bên phải: trợ lý đang làm gì trên máy, việc định kỳ, điều nó nhớ và tệp nó làm ra. */
export function Side({ bot, onClose }: { bot: Bot; onClose: () => void }) {
  const show = useShow();
  const [tab, setTab] = useState<'work' | 'files'>('work');
  const [query, setQuery] = useState('');
  return (
    <aside className="ben" aria-label={`Về ${bot.name}`}>
      <header className="ben__dau">
        <Tool label="Đóng ngăn bên" keys="⌘B" side="bottom" icon={<Icon.Close />} onClick={onClose} />
      </header>
      <div className="ben__cuon">
        <div className="ben__ai">
          <button
            type="button"
            aria-label={bot.members ? 'Đổi tên nhóm' : 'Đổi tên và mặt nạ'}
            onClick={() => show({ kind: 'mask', bot: bot.id })}
          >
            <Face bot={bot} size={88} />
          </button>
          <h2>{bot.name}</h2>
          <p>{jobOf(bot)}</p>
        </div>
        {bot.members ? (
          <Members bot={bot} />
        ) : (
          <>
            <Segmented
              name={`ngan-${bot.id}`}
              options={[
                { value: 'work', label: 'Công việc' },
                { value: 'files', label: bot.files.length ? `Tệp ${bot.files.length}` : 'Tệp' },
              ]}
              value={tab}
              onChange={setTab}
            />
            {tab === 'work' ? <Work bot={bot} /> : <Files bot={bot} query={query} onQuery={setQuery} />}
          </>
        )}
      </div>
    </aside>
  );
}

function Work({ bot }: { bot: Bot }) {
  const show = useShow();
  const apps = useHoi((now) => now.apps);
  const on = Object.keys(apps).filter((id) => apps[id] === 'on');
  return (
    <>
      <section>
        <div className="may-nho">
          <Machine bot={bot} />
          <button type="button" data-mood={bot.mood} onClick={() => show({ kind: 'computer', bot: bot.id })}>
            <span className="an">{`Mở máy của ${bot.name}: `}</span>
            {bot.mood === 'sleep'
              ? 'Máy đang ngủ'
              : isBusy(bot) || bot.mood === 'wait'
                ? moodText(bot)
                : 'Máy đang rảnh'}
            <Icon.Next />
          </button>
        </div>
      </section>

      <section>
        <header>
          <h3>Việc định kỳ</h3>
          <Tool
            label="Thêm việc định kỳ"
            className="cong-cu cong-cu--nho"
            icon={<Icon.Plus />}
            onClick={() => show({ kind: 'routine', bot: bot.id })}
          />
        </header>
        {bot.routines.length === 0 && (
          <p className="ben__trong">Chưa có. Hẹn một việc để khỏi phải nhắc lại mỗi ngày.</p>
        )}
        <ul className="dinh-ky">
          {bot.routines.map((routine) => (
            <RoutineRow key={routine.id} bot={bot} routine={routine} />
          ))}
        </ul>
      </section>

      <section>
        <h3>Được tự làm</h3>
        {bot.rules.length === 0 && <p className="ben__trong">Việc gì gửi ra ngoài cũng phải hỏi bạn trước.</p>}
        <Lines bot={bot} field="rules" name="quyền" />
      </section>

      <section>
        <h3>Điều đã nhớ</h3>
        <Lines bot={bot} field="memory" name="điều đã nhớ" />
        <Remember bot={bot} />
      </section>

      <section>
        <header>
          <h3>Ứng dụng dùng được</h3>
          <Tool
            label="Nối thêm ứng dụng"
            className="cong-cu cong-cu--nho"
            icon={<Icon.Plus />}
            onClick={() => show({ kind: 'apps' })}
          />
        </header>
        <div className="ben__ung-dung">
          {on.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={appOf(id).name}
              title={appOf(id).name}
              onClick={() => show({ kind: 'apps', app: id })}
            >
              <AppIcon id={id} size={36} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

function RoutineRow({ bot, routine }: { bot: Bot; routine: Routine }) {
  const show = useShow();
  const change = (next: Partial<Routine>) =>
    patchBot(bot.id, ({ routines }) => ({
      routines: routines.map((one) => (one.id === routine.id ? { ...one, ...next } : one)),
    }));
  const drop = () => {
    const at = bot.routines.indexOf(routine);
    patchBot(bot.id, ({ routines }) => ({ routines: routines.filter((one) => one.id !== routine.id) }));
    toast(`Đã xóa “${routine.text}”`, {
      action: {
        label: 'Hoàn tác',
        onClick: () => patchBot(bot.id, ({ routines }) => ({ routines: routines.toSpliced(at, 0, routine) })),
      },
    });
  };
  const run = () => {
    note(bot.id, `Chạy thử “${routine.text}”`);
    runScene(bot.id, sceneFor(bot, routine.text));
  };
  return (
    <li data-off={!routine.on || undefined}>
      <button type="button" onClick={() => show({ kind: 'routine', bot: bot.id, routine })}>
        {routine.text}
        <small>{whenText(routine.when)}</small>
        <small>{routine.on ? nextRun(routine.when) : 'Đang tắt'}</small>
      </button>
      <input
        type="checkbox"
        role="switch"
        className="gat"
        aria-label={`Bật ${routine.text}`}
        checked={routine.on}
        onChange={() => change({ on: !routine.on })}
      />
      <Tool
        label={`Tùy chọn cho ${routine.text}`}
        className="cong-cu cong-cu--nho"
        side="bottom"
        icon={<Icon.More />}
        items={[
          { label: 'Chạy thử ngay', icon: <Icon.Play />, disabled: isBusy(bot) || bot.mood === 'wait', run },
          { label: 'Sửa', icon: <Icon.Pen />, run: () => show({ kind: 'routine', bot: bot.id, routine }) },
          'line',
          { label: 'Xóa', icon: <Icon.Bin />, danger: true, run: drop },
        ]}
      />
    </li>
  );
}

function Lines({ bot, field, name }: { bot: Bot; field: 'rules' | 'memory'; name: string }) {
  return (
    <ul className="dieu">
      {bot[field].map((text) => (
        <li key={text}>
          {text}
          <button
            type="button"
            aria-label={`Bỏ ${name}: ${text}`}
            onClick={() => patchBot(bot.id, (now) => ({ [field]: now[field].filter((one) => one !== text) }))}
          >
            <Icon.Close />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Remember({ bot }: { bot: Bot }) {
  const [text, setText] = useState('');
  return (
    <form
      className="nho-them"
      onSubmit={(event) => {
        event.preventDefault();
        const line = text.trim();
        if (line) patchBot(bot.id, ({ memory }) => ({ memory: [...new Set([...memory, line])] }));
        setText('');
      }}
    >
      <input
        value={text}
        placeholder={`Dặn ${bot.name} thêm một điều`}
        aria-label={`Dặn ${bot.name} thêm một điều`}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" className="cong-cu cong-cu--nho" aria-label="Lưu lời dặn" disabled={!text.trim()}>
        <Icon.Plus />
      </button>
    </form>
  );
}

function Files({ bot, query, onQuery }: { bot: Bot; query: string; onQuery: (query: string) => void }) {
  const found = bot.files.filter((doc) => matches(doc.name, query));
  if (!bot.files.length)
    return (
      <p className="ben__trong ben__trong--to">{`${bot.name} chưa làm ra tệp nào. Bảng tính, thư và hình sẽ nằm ở đây.`}</p>
    );
  return (
    <section>
      <label className="o-tim">
        <Icon.Search />
        <input type="search" value={query} placeholder="Tìm tệp" onChange={(event) => onQuery(event.target.value)} />
      </label>
      <div className="cac-tep">
        {found.map((doc) => (
          <DocRow key={doc.id} doc={doc} />
        ))}
      </div>
      {!found.length && <p className="ben__trong">{`Không có tệp nào tên “${query}”.`}</p>}
    </section>
  );
}

function Members({ bot }: { bot: Bot }) {
  const bots = useHoi((now) => now.bots);
  const inside = bots.filter((one) => bot.members!.includes(one.id));
  const outside = bots.filter((one) => !one.members && !bot.members!.includes(one.id));
  const setMembers = (members: string[]) => patchBot(bot.id, { members });
  return (
    <section>
      <header>
        <h3>Trong nhóm</h3>
        <Tool
          label="Thêm trợ lý vào nhóm"
          className="cong-cu cong-cu--nho"
          side="bottom"
          icon={<Icon.Plus />}
          disabled={!outside.length || inside.length >= 6}
          items={outside.map((one) => ({
            label: one.name,
            icon: <Face bot={one} size={24} still />,
            run: () => setMembers([...bot.members!, one.id]),
          }))}
        />
      </header>
      <ul className="thanh-vien">
        {inside.map((one) => (
          <li key={one.id}>
            <button type="button" onClick={() => openChat(one.id)}>
              <Face bot={one} size={36} />
              <span>
                {one.name}
                <small>{one.job}</small>
              </span>
            </button>
            <button
              type="button"
              className="cong-cu cong-cu--nho"
              aria-label={`Đưa ${one.name} ra khỏi nhóm`}
              disabled={inside.length <= 2}
              onClick={() => setMembers(bot.members!.filter((id) => id !== one.id))}
            >
              <Icon.Close />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

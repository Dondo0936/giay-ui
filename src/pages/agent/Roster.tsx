import { useState } from 'react';
import { toast } from 'sonner';
import { PageNav } from '../../components/PageNav';
import { clock, get, lastLine, newId, patchBot, set, useHoi, type Bot } from './hoi';
import * as Icon from './icons';
import { Face } from './Mask';
import { isBusy, openChat, removeBot } from './play';
import { MenuList, Tool, useShow, type Item, type Point } from './popups';

const time = (at: number) => {
  const days = Math.floor((new Date().setHours(24, 0, 0, 0) - at) / 864e5);
  return days === 0 ? clock(at) : days === 1 ? 'Hôm qua' : `${days} ngày`;
};

const pinnedFirst = (a: Bot, b: Bot) => Number(!!b.pinned) - Number(!!a.pinned);

/** Danh sách trợ lý. Trợ lý điều phối đứng riêng trên cùng, ai cần bạn thì có chấm đỏ. */
export function Roster({ onSearch }: { onSearch: () => void }) {
  const show = useShow();
  const bots = useHoi((now) => now.bots);
  const open = useHoi((now) => now.open);
  const linked = useHoi((now) => now.apps);
  const [showHidden, setShowHidden] = useState(false);
  const main = bots.find((bot) => bot.main);
  const hidden = bots.filter((bot) => bot.hidden);
  const rest = bots.filter((bot) => !bot.main && !bot.hidden);
  const singles = rest.filter((bot) => !bot.members).sort(pinnedFirst);
  const groups = rest.filter((bot) => bot.members).sort(pinnedFirst);
  const count = Object.values(linked).filter((state) => state === 'on').length;
  const row = (bot: Bot) => <Row key={bot.id} bot={bot} on={bot.id === open} onPick={() => openChat(bot.id)} />;

  return (
    <aside className="ds" aria-label="Trợ lý của bạn">
      <header className="ds__dau">
        <h1>
          <PageNav current="agent" />
        </h1>
        <Tool label="Tìm" keys="⌘K" side="bottom" icon={<Icon.Search />} onClick={onSearch} />
        <Tool
          label="Thêm"
          side="bottom"
          icon={<Icon.Plus />}
          items={[
            { label: 'Trợ lý mới', icon: <Icon.Smile />, run: () => show({ kind: 'mask' }) },
            { label: 'Nhóm mới', icon: <Icon.People />, run: () => show({ kind: 'group' }) },
          ]}
        />
      </header>
      <nav className="ds__cuon">
        {main && (
          <button
            type="button"
            className="ds__ca"
            aria-current={main.id === open || undefined}
            onClick={() => openChat(main.id)}
          >
            <Face bot={main} size={72} />
            <b>{main.name}</b>
            <span>{isBusy(main) || main.mood === 'wait' ? main.doing : main.job}</span>
            {main.unread && <i className="cham" role="img" aria-label="Có tin mới" />}
          </button>
        )}
        <ul>{singles.map(row)}</ul>
        {groups.length > 0 && <h2>Nhóm</h2>}
        <ul>{groups.map(row)}</ul>
        {hidden.length > 0 && (
          <>
            <button
              type="button"
              className="ds__an"
              aria-expanded={showHidden}
              onClick={() => setShowHidden(!showHidden)}
            >
              <Icon.Down />
              {`Đang ẩn ${hidden.length}`}
            </button>
            {showHidden && <ul>{hidden.map(row)}</ul>}
          </>
        )}
      </nav>
      <footer className="ds__cuoi">
        <button type="button" onClick={() => show({ kind: 'apps' })}>
          <Icon.Plug />
          <span>
            Kết nối ứng dụng
            <small>{`${count} ứng dụng đã nối`}</small>
          </span>
        </button>
        <Tool label="Phím tắt" keys="?" icon={<Icon.Keys />} onClick={() => show({ kind: 'keys' })} />
      </footer>
    </aside>
  );
}

function Row({ bot, on, onPick }: { bot: Bot; on: boolean; onPick: () => void }) {
  const [menu, setMenu] = useState<Point | null>(null);
  const items = useBotItems(bot);
  const live = isBusy(bot) || bot.mood === 'wait';
  const last = bot.messages.at(-1);
  return (
    <li
      className="hang"
      data-on={on || undefined}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      <button type="button" className="hang__nut" aria-current={on || undefined} onClick={onPick}>
        <Face bot={bot} size={40} />
        <span className="hang__ten">
          <b>{bot.name}</b>
          {bot.pinned && <Icon.Pin />}
          {last && !live && <time>{time(last.at)}</time>}
        </span>
        <span className="hang__dong" data-mood={live ? bot.mood : undefined}>
          {live ? bot.doing : lastLine(bot)}
        </span>
      </button>
      {bot.unread && <i className="cham" role="img" aria-label="Có tin mới" />}
      <Tool
        label={`Tùy chọn cho ${bot.name}`}
        className="cong-cu hang__them"
        icon={<Icon.More />}
        items={items}
        side="bottom"
      />
      {menu && (
        <MenuList label={`Tùy chọn cho ${bot.name}`} items={items} anchor={menu} onClose={() => setMenu(null)} />
      )}
    </li>
  );
}

/** Những việc làm được với một trợ lý. Dùng chung cho danh sách và đầu khung chat. */
export function useBotItems(bot: Bot): Item[] {
  const show = useShow();
  return [
    {
      label: bot.members ? 'Đổi tên nhóm' : 'Sửa tên và mặt nạ',
      icon: <Icon.Pen />,
      run: () => show({ kind: 'mask', bot: bot.id }),
    },
    ...(bot.main
      ? []
      : ([
          {
            label: bot.pinned ? 'Bỏ ghim' : 'Ghim lên đầu',
            icon: <Icon.Pin />,
            run: () => patchBot(bot.id, { pinned: !bot.pinned }),
          },
          {
            label: bot.hidden ? 'Hiện lại' : 'Ẩn khỏi danh sách',
            icon: bot.hidden ? <Icon.Eye /> : <Icon.EyeOff />,
            run: () => patchBot(bot.id, { hidden: !bot.hidden }),
          },
        ] satisfies Item[])),
    {
      label: 'Đánh dấu chưa đọc',
      icon: <Icon.Dot />,
      disabled: bot.unread,
      run: () => patchBot(bot.id, { unread: true }),
    },
    ...(bot.members ? [] : ([{ label: 'Nhân đôi', icon: <Icon.Copy />, run: () => copy(bot) }] satisfies Item[])),
    ...(bot.main
      ? []
      : ([
          'line',
          {
            label: bot.members ? 'Xóa nhóm' : 'Xóa trợ lý',
            icon: <Icon.Bin />,
            danger: true,
            run: () => remove(bot),
          },
        ] satisfies Item[])),
  ];
}

function copy(bot: Bot) {
  const id = newId('tro-ly');
  const base = bot.name.replace(/ \d+$/, '');
  let number = 2;
  while (get().bots.some((one) => one.name === `${base} ${number}`)) number++;
  const next = get().bots[get().bots.indexOf(bot) + 1]?.place ?? bot.place + 1;
  const twin: Bot = {
    ...bot,
    id,
    place: (bot.place + next) / 2,
    name: `${base} ${number}`,
    main: false,
    pinned: false,
    unread: false,
    seen: true,
    mood: 'idle',
    doing: undefined,
    messages: [],
    attached: undefined,
    quote: undefined,
    suggests: ['Bạn làm được những gì?'],
  };
  set((now) => ({ ...now, bots: now.bots.flatMap((one) => (one.id === bot.id ? [one, twin] : [one])) }));
  openChat(id);
}

/** Xóa ngay, nhưng còn vài giây để đổi ý. */
function remove(bot: Bot) {
  const { undo, forget } = removeBot(bot.id);
  toast(`Đã xóa ${bot.name}`, { action: { label: 'Hoàn tác', onClick: undo }, onAutoClose: forget, onDismiss: forget });
}

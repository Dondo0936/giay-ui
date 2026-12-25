import { GrainGradient } from '@paper-design/shaders-react';
import { OTPInput, REGEXP_ONLY_DIGITS } from 'input-otp';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { clock, dong, newId, patchBot, useBot, type Bot, type Card, type Screen, type SkillStep } from './hoi';
import * as Icon from './icons';
import { moodText } from './Cards';
import { Face, Mask } from './Mask';
import { isBusy, pause, post, settle, stop } from './play';
import { Dialog } from './popups';
import { HOME, LINES } from './sample';

/** Mã giả mà vựa "nhắn" về điện thoại. */
const CODE = '482913';

const NIGHT = ['#1c2a6b', '#4b3fa0', '#8a5bd1', '#2f6fd0'];
const SKIES: [until: number, colors: string[]][] = [
  [5, NIGHT],
  [10, ['#5aa9ff', '#bfe0ff', '#ffd9bd', '#ff86a8', '#ff9d5c']],
  [16, ['#4a9dff', '#9fd2ff', '#e6f4ff', '#ffe6c7']],
  [19, ['#ff9d5c', '#ff7a90', '#c78bff', '#5aa9ff']],
  [24, NIGHT],
];
const skyNow = () => SKIES.find(([until]) => new Date().getHours() < until)![1];
export const isNight = () => skyNow() === NIGHT;

/** Trời theo giờ thật, là mảng màu duy nhất của trang. */
export function Sky({ moving }: { moving?: boolean }) {
  const colors = skyNow();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <GrainGradient
      className="troi"
      aria-hidden="true"
      speed={moving && !still ? 0.5 : 0}
      frame={3000}
      shape="wave"
      colorBack={colors === NIGHT ? '#141d52' : '#ffffff'}
      colors={colors}
      softness={1}
      intensity={0.3}
      noise={0.1}
      scale={2}
      offsetY={-0.1}
    />
  );
}

type MachineProps = {
  bot: Bot;
  /** Người dùng đang cầm chuột. */
  mine?: boolean;
  /** Được gọi mỗi khi người dùng làm một việc trên máy, để ghi lại thành kỹ năng. */
  onAct?: (key: string, text: string, value?: string) => void;
};

/** Máy tính của trợ lý. Cùng một màn hình cho bản thu nhỏ và bản mở to, chữ co theo bề rộng. */
export function Machine({ bot, mine = false, onAct }: MachineProps) {
  const root = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  const { screen } = bot;

  // Con trỏ bay tới đúng thứ trợ lý đang chạm vào
  useLayoutEffect(() => {
    const place = () => {
      const box = root.current!.getBoundingClientRect();
      const target = screen.cursor && root.current!.querySelector(`[data-dich="${screen.cursor}"]`);
      if (!target || !pointer.current) return;
      const at = target.getBoundingClientRect();
      pointer.current.style.translate = `${at.left - box.left + at.width * 0.6}px ${at.top - box.top + at.height * 0.6}px`;
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, [screen.cursor, screen.page]);

  // Vựa đang chờ mã thì mở lại vựa là về đúng trang nhập mã
  const go = (page: Screen['page']) =>
    patchBot(bot.id, { screen: { ...HOME, page: page === 'shop' && cardOf(bot) ? 'code' : page } });
  const type = (key: string, value: string, name: string) => {
    patchBot(bot.id, (now) => ({ screen: { ...now.screen, values: { ...now.screen.values, [key]: value } } }));
    onAct?.(key, `Điền ${value || 'trống'} vào ô ${name}`, value);
  };

  return (
    <div className="may" ref={root}>
      <div className="may__trong" inert={!mine}>
        <Sky />
        {screen.page === 'home' ? (
          <div className="may__nha" data-dem={isNight() || undefined}>
            <time>{clock(Date.now())}</time>
            <div>
              {(
                [
                  ['shop', 'Vựa Bảy Hạnh', 'counter', '#3aa65a'],
                  ['sheet', 'Bảng tính', 'grid', '#2c8a4b'],
                  ['search', 'Tìm kiếm', 'pin', '#2f86eb'],
                ] as const
              ).map(([page, name, icon, color]) => {
                const Shape = Icon.APP[icon];
                return (
                  <button
                    key={page}
                    type="button"
                    onClick={() => {
                      onAct?.(`mo-${page}`, `Mở ${name}`);
                      go(page);
                    }}
                  >
                    <span className="ung-dung" style={{ background: color }}>
                      <Shape />
                    </span>
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <Window page={screen.page} onClose={() => go('home')}>
            {screen.page === 'shop' && (
              <Shop screen={screen} type={type} onOrder={() => (onAct?.('dat', 'Bấm Đặt hàng'), go('bought'))} />
            )}
            {screen.page === 'code' && <CodePage bot={bot} />}
            {screen.page === 'bought' && <Bought />}
            {screen.page === 'sheet' && <Sheet screen={screen} type={type} />}
            {screen.page === 'search' && (
              <Results screen={screen} onOpen={(key, title) => onAct?.(key, `Mở ${title}`)} />
            )}
          </Window>
        )}
      </div>
      {screen.cursor && !mine && (
        <div className="tro" ref={pointer} style={{ color: bot.color }} aria-hidden="true">
          <i key={screen.press} data-on={screen.press > 0 || undefined} />
          <svg viewBox="0 0 24 24">
            <path
              d="M4 3l15 7-6.5 2.2L9.5 19z"
              fill="currentColor"
              stroke="#fff"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          <b>{bot.name}</b>
        </div>
      )}
      {bot.mood === 'sleep' && (
        <div className="may__ngu" aria-hidden="true">
          <Mask shape={bot.shape} color={bot.color} mood="sleep" size={56} />
        </div>
      )}
    </div>
  );
}

const SITES: Record<Screen['page'], string> = {
  home: '',
  shop: 'vuabayhanh.vn/dat-hang',
  code: 'vuabayhanh.vn/xac-nhan',
  bought: 'vuabayhanh.vn/don/BH-2291',
  sheet: 'Sổ bán hàng',
  search: 'Tìm: giá bò tái tuần này',
};

function Window({ page, onClose, children }: { page: Screen['page']; onClose: () => void; children: ReactNode }) {
  return (
    <div className="cua-so">
      <header>
        <button type="button" aria-label="Đóng cửa sổ" onClick={onClose}>
          <Icon.Close />
        </button>
        <span>{SITES[page]}</span>
      </header>
      <div className="cua-so__trong">{children}</div>
    </div>
  );
}

type PageProps = { screen: Screen; type: (key: string, value: string, name: string) => void };
/** Tiền thì cho dấu chấm ngăn hàng nghìn, số ký thì chỉ có số. */
const money = (text: string) => text.replace(/[^\d.]/g, '').slice(0, 11);
const whole = (text: string) => text.replace(/\D/g, '').slice(0, 3);

function Shop({ screen, type, onOrder }: PageProps & { onOrder: () => void }) {
  const sum = LINES.reduce((all, line) => all + line.price * Number(screen.values[line.id] || 0), 0);
  return (
    <div className="vua">
      <h4>Vựa Bảy Hạnh</h4>
      <p>Đặt trước 22 giờ, giao trước 6 giờ sáng</p>
      {LINES.map((line) => (
        <label key={line.id}>
          <span>{line.name}</span>
          <small>{`${dong(line.price)}/${line.unit}`}</small>
          <input
            data-dich={line.id}
            inputMode="numeric"
            placeholder="0"
            value={screen.values[line.id] ?? ''}
            onChange={(event) => type(line.id, whole(event.target.value), line.name)}
          />
        </label>
      ))}
      <footer>
        <b>{dong(sum)}</b>
        <button type="button" data-dich="dat" onClick={onOrder}>
          Đặt hàng
        </button>
      </footer>
    </div>
  );
}

const cardOf = (bot: Bot) => {
  for (const message of bot.messages)
    for (const part of message.parts)
      if (part.kind === 'card' && part.card.kind === 'takeover' && part.card.state === 'open') return part.card as Card;
};

function CodePage({ bot }: { bot: Bot }) {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [told, setTold] = useState(false);
  const card = cardOf(bot);
  const says = useId();
  useEffect(() => {
    const timer = setTimeout(() => setTold(true), 1300);
    return () => clearTimeout(timer);
  }, []);
  const check = (value: string) => {
    if (value !== CODE) {
      setWrong(true);
      setCode('');
      return;
    }
    setCode(value);
    if (card) settle(bot.id, card, 'yes', true);
  };
  return (
    <div className="ma">
      <h4>Nhập mã xác nhận</h4>
      <p id={says} role="alert" data-wrong={wrong || undefined}>
        {wrong ? 'Mã chưa đúng. Bạn xem lại tin nhắn rồi nhập lại.' : 'Vựa vừa nhắn 6 số về điện thoại của bạn'}
      </p>
      <OTPInput
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
        value={code}
        aria-label="Mã xác nhận 6 số"
        aria-describedby={says}
        onChange={(value) => {
          setCode(value);
          if (value) setWrong(false);
        }}
        onComplete={check}
        containerClassName="ma__o"
        render={({ slots }) => (
          <div data-wrong={wrong || undefined}>
            {slots.map((slot, i) => (
              <span key={i} data-on={slot.isActive || undefined}>
                {slot.char ?? (slot.hasFakeCaret && <i />)}
              </span>
            ))}
          </div>
        )}
      />
      {told && card && (
        <button type="button" className="ma__tin" onClick={() => check(CODE)}>
          <b>Tin nhắn từ Vựa Bảy Hạnh</b>
          <span>Mã xác nhận của bạn là 482 913</span>
          <small>Chạm để điền</small>
        </button>
      )}
    </div>
  );
}

function Bought() {
  return (
    <div className="ma">
      <svg className="vong vong--to" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12.3 2.8 2.8 5.2-5.8" pathLength="1" />
      </svg>
      <h4>Vựa đã nhận đơn BH-2291</h4>
      <p>Giao tới Quận 3 trước 6 giờ sáng mai</p>
    </div>
  );
}

const SHOPS = [
  ['q3', 'Quận 3'],
  ['bt', 'Bình Thạnh'],
  ['td', 'Thủ Đức'],
];

function Sheet({ screen, type }: PageProps) {
  const cell = (key: string, name: string) => (
    <td>
      <input
        data-dich={key}
        inputMode="numeric"
        aria-label={name}
        value={screen.values[key] ?? ''}
        onChange={(event) => type(key, money(event.target.value), name)}
      />
    </td>
  );
  return (
    <table className="so-sach">
      <thead>
        <tr>
          <th>Cửa hàng</th>
          <th>Tiền mặt</th>
          <th>Chuyển khoản</th>
        </tr>
      </thead>
      <tbody>
        {SHOPS.map(([id, name]) => (
          <tr key={id}>
            <th scope="row">{name}</th>
            {cell(`${id}-mat`, `${name}, tiền mặt`)}
            {cell(`${id}-khoan`, `${name}, chuyển khoản`)}
          </tr>
        ))}
        {[0, 1, 2].map((row) => (
          <tr key={row} aria-hidden="true">
            <th />
            <td />
            <td />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const FOUND = [
  ['Bảng giá chợ đầu mối hôm nay', 'chodaumoi.vn', 'Bò tái loại 1 từ 274.000 ₫ một ký, cập nhật 5 giờ sáng.'],
  ['Lò mổ Tân Phú, báo giá sỉ', 'lomotanphu.vn', 'Giao trong nội thành, nhận đơn từ 30 ký.'],
  ['Thịt bò tươi, thùng 10 kg', 'sieuthisi.vn', 'Giá 289.000 ₫ một ký, miễn phí giao từ 20 ký.'],
];

function Results({ screen, onOpen }: { screen: Screen; onOpen: (key: string, title: string) => void }) {
  return (
    <div className="ket-qua">
      {FOUND.map(([title, site, text], i) => (
        <button
          key={site}
          type="button"
          data-dich={`kq-${i + 1}`}
          data-on={screen.cursor === `kq-${i + 1}` || undefined}
          onClick={() => onOpen(`kq-${i + 1}`, title)}
        >
          <small>{site}</small>
          <b>{title}</b>
          <span>{text}</span>
        </button>
      ))}
    </div>
  );
}

/* Bản mở to: xem trợ lý làm, cầm chuột làm thay, hoặc dạy một việc mới */

type ViewProps = { id: string; mode?: 'code' | 'teach'; onClose: () => void };

export function ComputerView({ id, mode, onClose }: ViewProps) {
  const bot = useBot(id)!;
  const [mine, setMine] = useState(mode !== undefined);
  const [boot, setBoot] = useState(bot.mood === 'sleep' || mode === 'teach');
  const [steps, setSteps] = useState<SkillStep[]>([]);
  const teach = mode === 'teach';
  const page = bot.screen.page;
  const needsCode = page === 'code' && bot.mood === 'wait';
  // Vựa còn chờ mã thì máy là của bạn, dù bạn mở từ đâu và đang ở trang nào
  const hold = mine || !!cardOf(bot);

  useEffect(() => {
    if (!boot) return;
    const control = new AbortController();
    pause(1300, control.signal).then(
      () => {
        patchBot(id, ({ mood }) => ({ mood: mood === 'sleep' ? 'idle' : mood, screen: teach ? HOME : bot.screen }));
        setBoot(false);
      },
      () => {},
    );
    return () => control.abort();
    // Chỉ khởi động một lần lúc mở
  }, []);

  // Nhập mã xong thì xem vựa nhận đơn một chút rồi tự đóng
  const coded = useRef(needsCode);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (needsCode) coded.current = true;
    if (page !== 'bought' || !coded.current || teach) return;
    setMine(false);
    setLeaving(true);
  }, [page, needsCode, teach]);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onClose, 1900);
    return () => clearTimeout(timer);
  }, [leaving, onClose]);

  // Vựa còn chờ mã thì máy luôn nghỉ ở trang nhập mã, để lần sau mở ra là nhập được
  const rest = (): Screen => (cardOf(bot) ? { ...HOME, page: 'code' } : HOME);
  const close = () => {
    if (hold && !needsCode && !isBusy(bot)) patchBot(id, { screen: rest() });
    onClose();
  };
  const finish = () => {
    post(id, {
      kind: 'skill',
      id: newId('ky-nang'),
      name: steps[0]?.text.replace('Mở ', 'Việc ở ') ?? 'Việc mới',
      steps,
      state: 'open',
    });
    close();
  };

  return (
    <Dialog title={teach ? `Dạy ${bot.name} một việc` : `Máy của ${bot.name}`} className="hop--may" onClose={close}>
      <div className="may-to">
        {boot ? (
          <div className="may khoi-dong" role="status">
            <svg className="vong vong--to" viewBox="0 0 24 24" aria-hidden="true" data-turn>
              <circle cx="12" cy="12" r="9" pathLength="24" />
            </svg>
            Đang mở máy
          </div>
        ) : (
          <Machine
            bot={bot}
            mine={hold}
            onAct={
              teach
                ? (key, text, value) =>
                    setSteps((all) =>
                      all.at(-1)?.key === key
                        ? [...all.slice(0, -1), { key, text, value }]
                        : [...all, { key, text, value }],
                    )
                : undefined
            }
          />
        )}
      </div>
      {teach && (
        <ol className="cac-buoc cac-buoc--ghi" aria-label="Các bước đã ghi" aria-live="polite">
          {steps.length ? (
            steps.map((step, i) => <li key={i}>{step.text}</li>)
          ) : (
            <li data-empty>Cứ làm như bình thường. Mỗi việc bạn làm trên máy sẽ hiện ở đây.</li>
          )}
        </ol>
      )}
      <footer className="hop__cuoi">
        <Face bot={bot} size={32} />
        <p>
          {teach
            ? `Đang ghi, ${steps.length} bước`
            : needsCode
              ? 'Cần bạn nhập mã'
              : hold
                ? 'Bạn đang cầm máy'
                : isBusy(bot)
                  ? moodText(bot)
                  : 'Máy đang rảnh'}
        </p>
        {teach ? (
          <button type="button" className="nut nut--den" disabled={!steps.length} onClick={finish}>
            Dạy xong
          </button>
        ) : needsCode ? null : hold ? (
          <button
            type="button"
            className="nut nut--den"
            onClick={() => {
              setMine(false);
              patchBot(id, { screen: rest() });
            }}
          >
            {`Trả máy cho ${bot.name}`}
          </button>
        ) : (
          <>
            {isBusy(bot) && (
              <button type="button" className="nut" onClick={() => stop(id)}>
                Dừng lại
              </button>
            )}
            <button
              type="button"
              className="nut nut--den"
              disabled={boot}
              onClick={() => {
                if (isBusy(bot)) stop(id);
                setMine(true);
              }}
            >
              Để mình làm
            </button>
          </>
        )}
      </footer>
    </Dialog>
  );
}

import { useRef, useState } from 'react';
import { matches, useHoi } from './hoi';
import * as Icon from './icons';
import { AppIcon, Wire } from './Cards';
import { Face } from './Mask';
import { link, unlink } from './play';
import { Dialog } from './popups';
import { APPS, appOf, type AppInfo } from './sample';

const GROUPS = ['Tất cả', ...new Set(APPS.map((app) => app.group))];

/** Kết nối ứng dụng: tìm, xem quyền, đồng ý, chờ nối, hỏng thì thử lại, ngắt thì hỏi lại. */
export function Apps({ start, ask, onClose }: { start?: string; ask?: boolean; onClose: () => void }) {
  const states = useHoi((now) => now.apps);
  const [page, setPage] = useState(start);
  const [group, setGroup] = useState('Tất cả');
  const [query, setQuery] = useState('');
  const on = APPS.filter((app) => states[app.id] === 'on');
  const found = APPS.filter(
    (app) => (group === 'Tất cả' || app.group === group) && matches(`${app.name} ${app.what}`, query),
  );

  if (page)
    return (
      <AppPage app={appOf(page)} ask={ask && page === start} onBack={() => setPage(undefined)} onClose={onClose} />
    );

  return (
    <Dialog title="Kết nối ứng dụng" className="hop--rong" onClose={onClose}>
      <div className="noi__dau">
        <p className="noi__dem">
          <span aria-hidden="true">
            {on.slice(0, 5).map((app) => (
              <AppIcon key={app.id} id={app.id} size={28} />
            ))}
          </span>
          {on.length ? `Đã nối ${on.length} ứng dụng` : 'Chưa nối ứng dụng nào'}
        </p>
        <label className="o-tim">
          <Icon.Search />
          <input
            type="search"
            value={query}
            placeholder="Tìm ứng dụng"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="loc" role="group" aria-label="Lọc theo nhóm">
          {GROUPS.map((name) => (
            <button key={name} type="button" aria-pressed={name === group} onClick={() => setGroup(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <ul className="noi__ds">
        {found.map((app) => (
          <li key={app.id}>
            <button type="button" className="noi__app" onClick={() => setPage(app.id)}>
              <AppIcon id={app.id} size={40} />
              <span>
                {app.name}
                <small>{app.what}</small>
              </span>
            </button>
            <State app={app} onOpen={() => setPage(app.id)} />
          </li>
        ))}
      </ul>
      {!found.length && (
        <p className="noi__trong">{`Không có ứng dụng nào khớp với “${query}”. Thử “thư” hoặc “lịch”.`}</p>
      )}
    </Dialog>
  );
}

function State({ app, onOpen }: { app: AppInfo; onOpen: () => void }) {
  const state = useHoi((now) => now.apps[app.id]);
  if (state === 'on') {
    return (
      <span className="da-noi">
        <Icon.Check />
        Đã nối
      </span>
    );
  }
  return (
    <button
      type="button"
      className="nut"
      disabled={state === 'linking'}
      aria-label={`Nối ${app.name}`}
      onClick={onOpen}
    >
      {state === 'linking' ? 'Đang nối' : state === 'failed' ? 'Thử lại' : 'Nối'}
    </button>
  );
}

type PageProps = { app: AppInfo; ask?: boolean; onBack: () => void; onClose: () => void };

function AppPage({ app, ask, onBack, onClose }: PageProps) {
  const state = useHoi((now) => now.apps[app.id]);
  const bots = useHoi((now) => now.bots);
  const [asking, setAsking] = useState(ask && state !== 'on' ? 'link' : '');
  // Nối hay ngắt đều là một nút này, hộp hỏi lại đóng xong thì tiêu điểm về đây
  const main = useRef<HTMLButtonElement>(null);
  return (
    <Dialog title={app.name} className="hop--rong" onClose={onClose}>
      <div className="mot-app" data-state={state}>
        <button type="button" className="ve" onClick={onBack}>
          <Icon.Back />
          Tất cả ứng dụng
        </button>
        <Wire app={app.id} />
        <h3>
          {state === 'linking'
            ? `Đang nối ${app.name}`
            : state === 'failed'
              ? `${app.name} không trả lời`
              : state === 'on'
                ? `${app.name} đã nối`
                : app.name}
        </h3>
        <p role="status">
          {state === 'linking'
            ? 'Thường mất vài giây.'
            : state === 'failed'
              ? 'Có thể bên kia đang bận. Bạn thử lại, thông tin vừa rồi vẫn còn.'
              : `${app.what}.`}
        </p>
        {state === 'on' ? (
          <button ref={main} type="button" className="nut" onClick={() => setAsking('unlink')}>
            Ngắt kết nối
          </button>
        ) : (
          <button
            ref={main}
            type="button"
            className="nut nut--den"
            // Không dùng disabled, để tiêu điểm còn ở nút này suốt lúc nối
            aria-disabled={state === 'linking'}
            onClick={() => {
              if (state === 'failed') void link(app.id);
              else if (state !== 'linking') setAsking('link');
            }}
          >
            {state === 'linking' ? 'Đang nối' : state === 'failed' ? 'Thử lại' : `Nối ${app.name}`}
          </button>
        )}
        <section>
          <h4>Trợ lý làm được gì</h4>
          <ul className="lam-duoc">
            {app.can.map((text) => (
              <li key={text}>
                <Icon.Check />
                {text}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h4>Ai dùng được</h4>
          <p className="ai-dung">
            {bots
              .filter((bot) => !bot.members)
              .map((bot) => (
                <Face key={bot.id} bot={bot} size={32} still />
              ))}
            <span>Cả hội</span>
          </p>
        </section>
      </div>
      {asking === 'link' && (
        <Dialog title={`Cho phép vào ${app.name}?`} className="hop--nho" back={main} onClose={() => setAsking('')}>
          <ul className="lam-duoc">
            {app.can.map((text) => (
              <li key={text}>
                <Icon.Check />
                {text}
              </li>
            ))}
          </ul>
          <p className="nho">Bản mẫu này không đăng nhập vào đâu và không gửi gì ra ngoài.</p>
          <div className="hop__nut">
            <button type="button" className="nut" onClick={() => setAsking('')}>
              Thôi
            </button>
            <button
              type="button"
              className="nut nut--den"
              onClick={() => {
                setAsking('');
                void link(app.id);
              }}
            >
              Cho phép
            </button>
          </div>
        </Dialog>
      )}
      {asking === 'unlink' && (
        <Dialog title={`Ngắt ${app.name}?`} className="hop--nho" back={main} onClose={() => setAsking('')}>
          <p>Các trợ lý sẽ không vào {app.name} được nữa. Việc định kỳ nào cần ứng dụng này sẽ hỏi lại bạn.</p>
          <div className="hop__nut">
            <button type="button" className="nut" onClick={() => setAsking('')}>
              Giữ lại
            </button>
            <button
              type="button"
              className="nut nut--do"
              onClick={() => {
                setAsking('');
                unlink(app.id);
              }}
            >
              Ngắt kết nối
            </button>
          </div>
        </Dialog>
      )}
    </Dialog>
  );
}

import { FloatingDelayGroup, FloatingTree } from '@floating-ui/react';
import type { ColumnVisibilityState, RowSelectionState, SortingState } from '@tanstack/react-table';
import { useCallback, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { toast, Toaster } from 'sonner';
import { PageNav } from '../../components/PageNav';
import { Segmented } from '../../components/Segmented';
import { Dialog, Tool, type Item } from '../agent/popups';
import '../agent/agent.css';
import '../coder/coder.css';
import './goods.css';
import { Form, type Handle } from './Form';
import { copyOf, emptyDraft, fold, needsStock, num, stockOf, vnd, worthOf, type Draft, type Goods } from './goods';
import { Bin, Check, Close, Columns, Copy, Down, More, Plus, Reload, Search, Stop, Undo } from './icons';
import { Drop, Suggest, tell, useMedia } from './parts';
import { allGoods, patch, putBack, remove, startOver, useGoods } from './store';
import { BRIEF, COLUMNS, columnsFor, Table, TIGHT } from './Table';

type View = 'tat-ca' | 'can-nhap' | 'ngung';
/** key đổi thì phiếu dựng lại từ đầu, không giữ gì của món trước. */
type Open = { key: number; start: Draft; adding: boolean };

const lower = (text: string) => text.toLocaleLowerCase('vi');
const nameOf = (list: Goods[]) => (list.length === 1 ? list[0]!.name : `${list.length} món`);

/** Cách xếp trên danh sách hẹp, nơi không còn tiêu đề cột để bấm. */
const ORDERS: Record<string, string> = {
  'updated.true': 'Mới sửa',
  'stock.false': 'Tồn ít nhất',
  'name.false': 'Tên A đến Z',
  'price.false': 'Giá thấp nhất',
  'price.true': 'Giá cao nhất',
  'profit.false': 'Lãi ít nhất',
};

export function GoodsPage() {
  const all = useGoods();
  const [view, setView] = useState<View>('tat-ca');
  const [groups, setGroups] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [shown, setShown] = useState<ColumnVisibilityState>(() => columnsFor(innerWidth));
  const [sorting, setSorting] = useState<SortingState>([{ id: 'updated', desc: true }]);
  const [choosing, setChoosing] = useState(false);
  const [selected, setSelected] = useState<RowSelectionState>({});
  const [form, setForm] = useState<Open | null>(null);
  /** Việc sẽ làm sau khi người dùng quyết định về phiếu chưa lưu. */
  const [waiting, setWaiting] = useState<(() => void) | null>(null);
  const [deleting, setDeleting] = useState<Goods[] | null>(null);
  const [moving, setMoving] = useState(false);
  const [saved, setSaved] = useState<{ id: string }>();
  const handle = useRef<Handle>(null);
  const search = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const returning = useRef(0);

  // Phiếu phủ lên bảng thì bảng phía sau không được nhận bàn phím
  const narrow = useMedia('(max-width: 1079px)');
  const main = useRef<HTMLElement>(null);
  const [size, setSize] = useState<'hep' | 'vua' | 'rong'>('rong');
  useLayoutEffect(() => {
    const box = main.current;
    if (!box) return;
    const measure = () => setSize(box.clientWidth < 600 ? 'hep' : box.clientWidth < 830 ? 'vua' : 'rong');
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  const compact = size === 'hep';
  const query = useDeferredValue(fold(text));
  const names = useMemo(
    () => [...new Set(all.map((one) => one.group))].sort((a, b) => a.localeCompare(b, 'vi')),
    [all],
  );
  const match = useCallback(
    (one: Goods) => {
      if (view === 'can-nhap' && !needsStock(one)) return false;
      if (view === 'ngung' && one.selling) return false;
      if (groups.length && !groups.includes(one.group)) return false;
      const words = fold([one.name, one.code, one.brand, one.shelf, ...one.variants.map((row) => row.barcode)].join(' '));
      return query.split(/\s+/).every((word) => words.includes(word));
    },
    [view, groups, query],
  );
  const goods = useMemo(() => all.filter(match), [all, match]);
  const picked = goods.filter((one) => selected[one.id]);
  const filter = `${view}|${groups.join()}|${query}`;
  const filtered = view !== 'tat-ca' || groups.length > 0 || query !== '';
  const clear = () => {
    setView('tat-ca');
    setGroups([]);
    setText('');
  };

  /* Mở, đóng và rời phiếu */

  const leave = (run: () => void) => {
    if (handle.current?.dirty()) setWaiting(() => run);
    else run();
  };
  const show = (start: Draft, adding: boolean) =>
    leave(() => {
      // Lưu xong mở luôn món khác thì tiêu điểm thuộc về phiếu mới, không trả về bảng nữa
      cancelAnimationFrame(returning.current);
      if (!form) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setForm({ key: Date.now(), start, adding });
    });
  const add = (name = '') => show({ ...emptyDraft(), name, group: groups.length === 1 ? groups[0]! : '' }, true);
  const edit = (one: Goods) => form?.start.id === one.id || show(one, false);
  /** Dòng vừa bấm biến mất thì đưa tiêu điểm sang chỗ khác, đợi hộp hỏi và thực đơn đóng xong đã. */
  const refocus = (pick: () => HTMLElement | null | undefined) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => (pick() ?? search.current)?.focus({ preventScroll: true })),
    );
  const close = () => {
    setForm(null);
    // Trả tiêu điểm về nút đã mở phiếu, để người dùng bàn phím không bị lạc
    returning.current = requestAnimationFrame(() => {
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
    });
  };
  const onSaved = (one: Goods, more: boolean) => {
    const adding = form?.adding;
    if (more) setForm({ key: Date.now(), start: { ...emptyDraft(), group: one.group }, adding: true });
    else close();
    setSaved({ id: one.id });
    // Món vừa lưu bị bộ lọc che mất thì nói ra, đừng để người dùng tưởng chưa lưu
    const hidden = !match(one);
    tell(toast.success, adding ? `Đã thêm ${one.name}, mã ${one.code}` : `Đã lưu ${one.name}`, {
      description: hidden ? 'Bộ lọc đang che món này' : undefined,
      action: hidden ? { label: 'Bỏ lọc', onClick: clear } : undefined,
    });
  };
  useEffect(() => {
    if (!saved) return;
    const off = setTimeout(() => setSaved(undefined), 2400);
    return () => clearTimeout(off);
  }, [saved]);

  /* Việc làm trên một hay nhiều món. Việc nào cũng hoàn tác được. */

  const busy = picked.length > 0 || (compact && choosing);
  const unpick = () => {
    setSelected({});
    setChoosing(false);
    refocus(() => main.current?.querySelector('.h-bang thead input, .h-loc-doc .h-chu'));
  };
  /** Vừa làm xong đúng những món đang chọn thì thôi chọn. Làm trên một món khác thì phần đang chọn vẫn giữ. */
  const done = (list: Goods[]) => {
    if (list.length === picked.length && list.every((one) => selected[one.id])) unpick();
  };
  const undo = (old: Goods[], field?: keyof Goods) => ({
    duration: 8000,
    action: { label: 'Hoàn tác', onClick: () => void putBack(old, field) },
  });
  const sell = (list: Goods[], selling: boolean) => {
    if (
      patch(
        list.map((one) => one.id),
        { selling },
      )
    )
      toast(`${selling ? 'Bán lại' : 'Đã ngừng bán'} ${nameOf(list)}`, undo(list, 'selling'));
  };
  const erase = (list: Goods[]) => {
    const ids = list.map((one) => one.id);
    const run = () => {
      const old = allGoods().filter((one) => ids.includes(one.id));
      const lines = [...(main.current?.querySelectorAll<HTMLElement>('button.h-ten') ?? [])];
      const at = lines.findIndex((line) => ids.some((id) => line.closest(`#hang-${id}`)));
      if (form && ids.includes(form.start.id)) setForm(null);
      if (!remove(ids)) return;
      toast(`Đã xóa ${nameOf(old)}`, undo(old));
      done(list);
      refocus(() => [...lines.slice(at + 1), ...lines.slice(0, at).reverse()].find((line) => line.isConnected));
    };
    setDeleting(null);
    // Món đang sửa dở thì hỏi trước, đừng để phần vừa gõ mất theo
    if (form && ids.includes(form.start.id)) leave(run);
    else run();
  };
  const askErase = (list: Goods[]) => (list.some((one) => stockOf(one) > 0) ? setDeleting(list) : erase(list));

  const menuOf = (one: Goods): Item[] => [
    { label: 'Sao chép', icon: <Copy />, run: () => show(copyOf(one), true) },
    one.selling
      ? { label: 'Ngừng bán', icon: <Stop />, run: () => sell([one], false) }
      : { label: 'Bán lại', icon: <Undo />, run: () => sell([one], true) },
    'line',
    { label: 'Xóa', icon: <Bin />, danger: true, run: () => askErase([one]) },
  ];

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[role="dialog"], [role="menu"], [role="listbox"]')) return;
    if (event.key === 'Escape') {
      if (!form || event.defaultPrevented) return;
      leave(close);
    } else {
      if (target?.closest('input:not([type="checkbox"], [type="radio"]), textarea, select')) return;
      if (event.key === '/') search.current?.focus();
      else if (event.key === 'n' && !form) add();
      else return;
    }
    event.preventDefault();
  });
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* Hai bố cục dùng chung mấy mảnh này, chỉ khác chỗ đặt */

  const order = sorting[0] ? `${sorting[0].id}.${sorting[0].desc}` : '';
  const find = (
    <label className="h-tim">
      <Search />
      <input
        ref={search}
        type="search"
        placeholder="Tìm tên, mã hoặc mã vạch"
        aria-label="Tìm hàng"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setSelected({});
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          if (text) setText('');
          else event.currentTarget.blur();
        }}
      />
      {text ? (
        <button type="button" aria-label="Xóa chữ đang tìm" onClick={() => (setText(''), search.current?.focus())}>
          <Close />
        </button>
      ) : (
        <kbd>/</kbd>
      )}
    </label>
  );
  const tabs = (
    <Segmented<View>
      name="xem"
      label="Lọc theo tình trạng"
      options={[
        { value: 'tat-ca', label: `Tất cả ${all.length}` },
        { value: 'can-nhap', label: `Cần nhập ${all.filter(needsStock).length}` },
        { value: 'ngung', label: `Ngừng bán ${all.filter((one) => !one.selling).length}` },
      ]}
      value={view}
      onChange={setView}
    />
  );
  const byGroup = (
    <Drop
      label={!groups.length ? 'Nhóm hàng' : groups.length === 1 ? groups[0]! : `${groups.length} nhóm`}
      icon={<Down />}
    >
      {names.map((name) => (
        <Choice
          key={name}
          on={groups.includes(name)}
          count={all.filter((one) => one.group === name).length}
          onChange={(on) => setGroups(on ? [...groups, name] : groups.filter((one) => one !== name))}
        >
          {name}
        </Choice>
      ))}
    </Drop>
  );
  const more = (
    <Tool
      label="Việc khác"
      icon={<More />}
      side="bottom"
      items={[
        {
          label: 'Nạp lại hàng mẫu',
          icon: <Reload />,
          run: () =>
            leave(() => {
              const old = allGoods();
              setForm(null);
              if (!startOver()) return;
              clear();
              toast('Đã nạp lại 24 món mẫu', {
                action: {
                  label: 'Hoàn tác',
                  onClick: () => {
                    remove(allGoods().map((one) => one.id));
                    putBack(old);
                  },
                },
              });
            }),
        },
      ]}
    />
  );
  const jobs = (
    <>
      <button type="button" className="nut" disabled={!picked.length} onClick={() => setMoving(true)}>
        Đổi nhóm
      </button>
      {!picked.length || picked.some((one) => one.selling) ? (
        <button
          type="button"
          className="nut"
          disabled={!picked.length}
          onClick={() => {
            sell(
              picked.filter((one) => one.selling),
              false,
            );
            unpick();
          }}
        >
          Ngừng bán
        </button>
      ) : (
        <button type="button" className="nut" onClick={() => (sell(picked, true), unpick())}>
          Bán lại
        </button>
      )}
      <button type="button" className="nut" data-do disabled={!picked.length} onClick={() => askErase(picked)}>
        Xóa
      </button>
    </>
  );

  const deletingStock = deleting?.filter((one) => stockOf(one) > 0) ?? [];

  return (
    <FloatingTree>
      <FloatingDelayGroup delay={{ open: 400, close: 80 }} timeoutMs={300}>
        <div className="sap" data-phieu={form ? true : undefined}>
          <main ref={main} inert={form !== null && narrow} data-hep={compact || undefined}>
            <header className="h-thanh">
              <h1>
                <PageNav current="goods" label="Hàng hóa" />
              </h1>
              {compact ? more : find}
              <button type="button" className="nut nut--den h-moi" onClick={() => add()}>
                <Plus />
                Thêm hàng
              </button>
            </header>

            {compact && <div className="h-dinh">{find}</div>}

            {busy ? (
              <div className="h-loc-thanh" role="toolbar" aria-label="Việc cho các món đã chọn">
                <Tool label="Bỏ chọn" icon={<Close />} onClick={unpick} />
                <b>Đã chọn {picked.length}</b>
                {picked.length < goods.length && (
                  <button
                    type="button"
                    className="h-chu"
                    onClick={() => setSelected(Object.fromEntries(goods.map((one) => [one.id, true as const])))}
                  >
                    Chọn cả {goods.length}
                  </button>
                )}
                <span className="h-day" />
                {!compact && jobs}
              </div>
            ) : compact ? (
              <div className="h-loc-doc">
                {tabs}
                <div>
                  {byGroup}
                  <select
                    className="h-xep"
                    aria-label="Xếp theo"
                    value={order}
                    onChange={(event) => {
                      const [id = '', desc] = event.target.value.split('.');
                      setSorting([{ id, desc: desc === 'true' }]);
                    }}
                  >
                    {!ORDERS[order] && <option value={order}>Theo cột đã bấm</option>}
                    {Object.entries(ORDERS).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="h-chu" onClick={() => setChoosing(true)}>
                    Chọn
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-loc-thanh">
                {tabs}
                {byGroup}
                {filtered && (
                  <button type="button" className="h-chu" onClick={clear}>
                    Bỏ lọc
                  </button>
                )}
                <span className="h-day" />
                {!form && (
                  <Drop label="Cột" icon={<Columns />}>
                    {Object.entries(COLUMNS).map(([id, column]) => (
                      <Choice
                        key={id}
                        on={shown[id] !== false}
                        onChange={(on) => setShown({ ...shown, [id]: on })}
                      >
                        {column.label}
                      </Choice>
                    ))}
                  </Drop>
                )}
                {more}
              </div>
            )}

            <Table
              goods={goods}
              compact={compact}
              choosing={busy}
              onClear={filtered ? clear : undefined}
              shown={form ? (size === 'vua' ? TIGHT : BRIEF) : shown}
              sorting={sorting}
              onSort={setSorting}
              selected={selected}
              onSelect={setSelected}
              filter={filter}
              editing={form && !form.adding ? form.start.id : undefined}
              saved={saved}
              onEdit={edit}
              menuOf={menuOf}
              empty={
                all.length === 0 ? (
                  <div className="h-trong">
                    <h2>Chưa có món nào</h2>
                    <p>Thêm món đầu tiên, chỉ cần tên, nhóm và giá bán.</p>
                    <div>
                      <button type="button" className="nut nut--den" onClick={() => add()}>
                        Thêm hàng
                      </button>
                      <button type="button" className="nut" onClick={() => startOver()}>
                        Nạp hàng mẫu
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-trong">
                    <h2>{text ? `Không có món nào khớp “${text.trim()}”` : 'Không có món nào ở đây'}</h2>
                    <p>
                      {view === 'can-nhap' && !text && !groups.length
                        ? 'Hàng nào cũng còn trên mức báo.'
                        : 'Thử bớt chữ hoặc bỏ bộ lọc.'}
                    </p>
                    <div>
                      <button type="button" className="nut" onClick={clear}>
                        Xem tất cả
                      </button>
                      {text.trim() && (
                        <button type="button" className="nut" onClick={() => add(text.trim())}>
                          Thêm “{text.trim()}”
                        </button>
                      )}
                    </div>
                  </div>
                )
              }
            />
            {compact && busy && (
              <div className="h-viec" role="toolbar" aria-label="Việc cho các món đã chọn">
                {jobs}
              </div>
            )}
          </main>

          {form && <div className="h-man" onClick={() => leave(close)} />}
          {form && (
            <aside>
              <Form
                key={form.key}
                ref={handle}
                start={form.start}
                adding={form.adding}
                onClose={() => leave(close)}
                onSaved={onSaved}
              />
            </aside>
          )}
        </div>

        {waiting && (
          <Dialog title="Phiếu này chưa lưu" onClose={() => setWaiting(null)}>
            <p>Bỏ đi thì những gì vừa gõ sẽ mất.</p>
            <div className="hop__nut">
              <button
                type="button"
                className="nut nut--trong"
                onClick={() => {
                  waiting();
                  setWaiting(null);
                }}
              >
                Bỏ, không lưu
              </button>
              <button type="button" className="nut" onClick={() => setWaiting(null)}>
                Sửa tiếp
              </button>
              <button
                type="button"
                className="nut nut--den"
                onClick={() => {
                  const run = waiting;
                  setWaiting(null);
                  if (handle.current?.save()) run();
                }}
              >
                Lưu
              </button>
            </div>
          </Dialog>
        )}

        {deleting && (
          <Dialog title={`Xóa ${nameOf(deleting)}?`} onClose={() => setDeleting(null)}>
            <p>
              {deleting.length === 1
                ? `Món này còn ${num(stockOf(deleting[0]!))} ${lower(deleting[0]!.units[0]?.name ?? '')} trong kho`
                : `${deletingStock.length} món còn hàng trong kho`}
              , vốn {vnd(deletingStock.reduce((sum, one) => sum + worthOf(one), 0))}.
              {deleting.some((one) => one.selling) && ' Ngừng bán thì món vẫn nằm trong sổ, bán lại lúc nào cũng được.'}
            </p>
            <div className="hop__nut">
              <button type="button" className="nut nut--trong" data-do onClick={() => erase(deleting)}>
                Vẫn xóa
              </button>
              <button type="button" className="nut" onClick={() => setDeleting(null)}>
                Để lại
              </button>
              {deleting.some((one) => one.selling) && (
                <button
                  type="button"
                  className="nut nut--den"
                  onClick={() => {
                    sell(
                      deleting.filter((one) => one.selling),
                      false,
                    );
                    done(deleting);
                    setDeleting(null);
                  }}
                >
                  Ngừng bán
                </button>
              )}
            </div>
          </Dialog>
        )}

        {moving && (
          <Move
            goods={picked}
            names={names}
            onClose={() => setMoving(false)}
            onMove={(group) => {
              if (
                patch(
                  picked.map((one) => one.id),
                  { group },
                )
              )
                toast(`Đã chuyển ${nameOf(picked)} sang ${group}`, undo(picked, 'group'));
              setMoving(false);
              unpick();
            }}
          />
        )}

        {/*
          Bấm nút trong thông báo xong thì trả tiêu điểm lại ngay. Để thư viện tự trả thì nó đợi thông báo cuối cùng tắt,
          vài giây sau mới kéo con trỏ về ô cũ, đúng lúc người dùng đang gõ ở ô khác.
        */}
        <div
          onClick={() => {
            const at = document.activeElement;
            if (at instanceof HTMLElement && at.closest('[data-sonner-toaster]')) at.blur();
          }}
        >
          <Toaster
            position="bottom-center"
            containerAriaLabel="Thông báo"
            offset={{ bottom: 56 }}
            mobileOffset={{ bottom: 68 }}
            toastOptions={{ className: 'bao' }}
          />
        </div>
      </FloatingDelayGroup>
    </FloatingTree>
  );
}

type ChoiceProps = { on: boolean; count?: number; onChange: (on: boolean) => void; children: string };

const Choice = ({ on, count, onChange, children }: ChoiceProps) => (
  <label className="h-muc">
    <input type="checkbox" className="an" checked={on} onChange={(event) => onChange(event.target.checked)} />
    <Check />
    {children}
    {count !== undefined && <span>{count}</span>}
  </label>
);

type MoveProps = { goods: Goods[]; names: string[]; onClose: () => void; onMove: (group: string) => void };

function Move({ goods, names, onClose, onMove }: MoveProps) {
  const [group, setGroup] = useState('');
  const name = group.trim().replace(/\s+/g, ' ');
  return (
    // Mở ra là gõ được ngay. Máy chạm thì để người dùng tự chạm, kẻo bàn phím bật lên che mất hộp.
    <Dialog
      title={`Đổi nhóm cho ${nameOf(goods)}`}
      onClose={onClose}
      first={matchMedia('(hover: none)').matches ? 0 : 1}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name) onMove(name);
        }}
      >
        <div className="truong">
          <div className="truong__ten">
            <label htmlFor="nhom-moi">Nhóm mới</label>
          </div>
          <Suggest
            id="nhom-moi"
            value={group}
            onChange={setGroup}
            options={names}
            placeholder="Chọn hoặc gõ tên mới"
            above
          />
        </div>
        <div className="hop__nut">
          <button type="button" className="nut" onClick={onClose}>
            Đóng
          </button>
          <button type="submit" className="nut nut--den" disabled={!name}>
            Chuyển
          </button>
        </div>
      </form>
    </Dialog>
  );
}

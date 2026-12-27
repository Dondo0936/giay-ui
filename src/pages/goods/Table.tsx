import {
  columnVisibilityFeature,
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnVisibilityState,
  type ExpandedState,
  type Row,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Tool, type Item } from '../agent/popups';
import { Detail } from './Detail';
import { num, rangeOf, span, stockNote, stockOf, vnd, worthOf, type Goods } from './goods';
import { ArrowDown, ArrowUp, Back, Chevron, More, Next, Pen } from './icons';
import { List, STEP } from './List';
import { Picture, Tip } from './parts';

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSelectionFeature,
  rowExpandingFeature,
  columnVisibilityFeature,
});
type Line = Row<typeof features, Goods>;

const byText = (a: Line, b: Line, id: string) => String(a.getValue(id)).localeCompare(String(b.getValue(id)), 'vi');
const byNumber = (a: Line, b: Line, id: string) => Number(a.getValue(id)) - Number(b.getValue(id));

/** Cột bật tắt được, kèm bề rộng. Cột tên thì luôn có và lấy phần còn lại. */
export const COLUMNS: Record<string, { label: string; width: number; right?: boolean }> = {
  group: { label: 'Nhóm', width: 148 },
  price: { label: 'Giá bán', width: 164, right: true },
  cost: { label: 'Giá vốn', width: 164, right: true },
  profit: { label: 'Lãi', width: 84, right: true },
  stock: { label: 'Tồn kho', width: 132, right: true },
  shelf: { label: 'Vị trí', width: 88 },
  supplier: { label: 'Nguồn chính', width: 180 },
  updated: { label: 'Sửa lần cuối', width: 124 },
};
export const HIDDEN: ColumnVisibilityState = { cost: false, supplier: false };
/** Khi phiếu mở bên cạnh thì bảng chỉ giữ mấy cột cần để tìm món. */
export const BRIEF: ColumnVisibilityState = {
  cost: false,
  profit: false,
  shelf: false,
  supplier: false,
  updated: false,
};
/** Chỗ còn hẹp nữa thì bỏ luôn cột nhóm. */
export const TIGHT: ColumnVisibilityState = { ...BRIEF, group: false };
/** Lần đầu mở trên máy nhỏ thì tắt bớt cột cho vừa màn hình, bật lại lúc nào cũng được. */
export const columnsFor = (width: number): ColumnVisibilityState =>
  width < 930 ? { ...HIDDEN, shelf: false, updated: false, group: false, profit: false }
  : width < 1130 ? { ...HIDDEN, shelf: false, updated: false }
  : HIDDEN;
const NAME = 268;
/** Cột tên co được tới chừng này trước khi bảng phải cuộn ngang. */
const NAME_LEAST = 188;
const EDGES = 40 + 76;

const lower = (text: string) => text.toLocaleLowerCase('vi');
const least = (goods: Goods, field: 'price' | 'cost') => rangeOf(goods.variants, field)?.[0] ?? -1;
/** Phần lãi trên giá bán, tính theo phiên bản lãi ít nhất. */
const profitOf = (goods: Goods) => {
  const all = goods.variants.flatMap((one) => (one.cost === null ? [] : (one.price - one.cost) / one.price));
  return all.length ? Math.round(Math.min(...all) * 100) : null;
};

const clock = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
export function ago(time: number) {
  const minutes = Math.round((time - Date.now()) / 60_000);
  if (minutes > -1) return 'Vừa xong';
  if (minutes > -60) return clock.format(minutes, 'minute');
  if (minutes > -1440) return clock.format(Math.round(minutes / 60), 'hour');
  if (minutes > -43_200) return clock.format(Math.round(minutes / 1440), 'day');
  return new Date(time).toLocaleDateString('vi-VN');
}

function Money({ goods, field }: { goods: Goods; field: 'price' | 'cost' }) {
  const range = rangeOf(goods.variants, field);
  return range ? span(range) : <span className="mo">Chưa có</span>;
}

function Stock({ goods }: { goods: Goods }) {
  const { urgent, text } = stockNote(goods);
  return (
    <span className="h-ton" data-can={urgent || undefined}>
      <span>
        <b>{num(stockOf(goods))}</b> {lower(goods.units[0]?.name ?? '')}
      </span>
      {text && <small>{text}</small>}
    </span>
  );
}

const helper = createColumnHelper<typeof features, Goods>();
const columns = helper.columns([
  helper.accessor('name', { sortFn: byText, enableHiding: false, header: 'Tên hàng' }),
  helper.accessor('group', { sortFn: byText, header: 'Nhóm' }),
  helper.accessor((goods) => least(goods, 'price'), {
    id: 'price',
    sortFn: byNumber,
    header: 'Giá bán',
    cell: ({ row }) => <Money goods={row.original} field="price" />,
  }),
  helper.accessor((goods) => least(goods, 'cost'), {
    id: 'cost',
    sortFn: byNumber,
    header: 'Giá vốn',
    cell: ({ row }) => <Money goods={row.original} field="cost" />,
  }),
  helper.accessor((goods) => profitOf(goods) ?? -1000, {
    id: 'profit',
    sortFn: byNumber,
    header: 'Lãi',
    cell: ({ row }) => {
      const profit = profitOf(row.original);
      return profit === null ? <span className="mo">Chưa có</span> : `${num(profit)}%`;
    },
  }),
  helper.accessor(stockOf, {
    id: 'stock',
    sortFn: byNumber,
    // Bấm lần đầu thì món sắp hết lên trên
    sortDescFirst: false,
    header: 'Tồn kho',
    cell: ({ row }) => <Stock goods={row.original} />,
  }),
  helper.accessor('shelf', { sortFn: byText, header: 'Vị trí' }),
  helper.accessor((goods) => goods.suppliers[0]?.name ?? '', { id: 'supplier', sortFn: byText, header: 'Nguồn chính' }),
  helper.accessor('updated', {
    sortFn: byNumber,
    sortDescFirst: true,
    header: 'Sửa lần cuối',
    cell: ({ row }) => (
      <time dateTime={new Date(row.original.updated).toISOString()}>{ago(row.original.updated)}</time>
    ),
  }),
]);

type Props = {
  goods: Goods[];
  /** Hẹp quá thì bảng thành danh sách, choosing là lúc đang chọn nhiều món. */
  compact: boolean;
  choosing: boolean;
  onClear?: () => void;
  shown: ColumnVisibilityState;
  sorting: SortingState;
  onSort: (next: SortingState) => void;
  selected: RowSelectionState;
  onSelect: (next: RowSelectionState) => void;
  /** Đổi bộ lọc thì về trang đầu. */
  filter: string;
  /** Món đang mở trong phiếu, và món vừa lưu xong. */
  editing?: string;
  saved?: { id: string };
  empty: ReactNode;
  onEdit: (goods: Goods) => void;
  menuOf: (goods: Goods) => Item[];
};

export function Table(props: Props) {
  const { goods, compact, choosing, onClear, shown, sorting, onSort } = props;
  const { selected, onSelect, filter, editing, saved, empty, onEdit, menuOf } = props;
  /** Danh sách hẹp không chia trang, chỉ dài dần ra. */
  const [limit, setLimit] = useState(STEP);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 20 });
  const scroll = useRef<HTMLDivElement>(null);
  const table = useTable({
    features,
    columns,
    data: goods,
    getRowId: (one) => one.id,
    getRowCanExpand: () => true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    autoResetPageIndex: false,
    state: { sorting, expanded, pagination, rowSelection: selected, columnVisibility: shown },
    onSortingChange: (next) => onSort(typeof next === 'function' ? next(sorting) : next),
    onExpandedChange: setExpanded,
    onPaginationChange: setPagination,
    onRowSelectionChange: (next) => onSelect(typeof next === 'function' ? next(selected) : next),
  });
  const rows = table.getRowModel().rows;
  const pages = Math.max(1, table.getPageCount());
  const { pageIndex, pageSize } = pagination;

  const order = sorting[0] ? `${sorting[0].id}${sorting[0].desc}` : '';
  useLayoutEffect(() => {
    setPagination((old) => ({ ...old, pageIndex: 0 }));
    setLimit(STEP);
    (compact ? scroll.current?.closest('main') : scroll.current)?.scrollTo(0, 0);
  }, [filter, order, compact]);
  // Xóa hết trang cuối thì lùi về trang còn hàng
  if (pageIndex >= pages) setPagination({ pageIndex: pages - 1, pageSize });

  // Lưu xong thì lật tới trang có món đó
  const turnTo = useEffectEvent((id: string) => {
    const at = table.getSortedRowModel().rows.findIndex((row) => row.id === id);
    if (at < 0) return;
    setPagination((old) => ({ ...old, pageIndex: Math.floor(at / old.pageSize) }));
    setLimit((old) => Math.max(old, at + 1));
    requestAnimationFrame(() => document.getElementById(`hang-${id}`)?.scrollIntoView({ block: 'nearest' }));
  });
  useEffect(() => {
    if (saved) turnTo(saved.id);
  }, [saved]);

  const visible = table.getVisibleLeafColumns().map((column) => column.id);
  const widthOf = (id: string) => COLUMNS[id]?.width ?? NAME;
  const total = visible.reduce((sum, id) => sum + widthOf(id), 0);
  const all = table.getIsAllPageRowsSelected();
  const some = !all && table.getIsSomePageRowsSelected();

  /** Mũi tên lên xuống đi qua từng dòng. */
  const walk = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !(event.target instanceof HTMLElement) || !event.target.matches('.h-ten')) return;
    const names = [...event.currentTarget.querySelectorAll<HTMLElement>('.h-ten')];
    const next = names[names.indexOf(event.target) + step];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  if (compact)
    return (
      <div className="h-cuon" ref={scroll}>
        {rows.length === 0 ? (
          empty
        ) : (
          <List
            all={goods}
            entries={table
              .getSortedRowModel()
              .rows.slice(0, limit)
              .map((row) => ({
                goods: row.original,
                open: row.getIsExpanded(),
                chosen: row.getIsSelected(),
                onOpen: () => row.toggleExpanded(),
                onChoose: () => row.toggleSelected(),
              }))}
            choosing={choosing}
            editing={editing}
            saved={saved?.id}
            onMore={() => setLimit(limit + STEP)}
            onClear={onClear}
            onEdit={onEdit}
            menuOf={menuOf}
          />
        )}
      </div>
    );

  const from = pageIndex * pageSize;
  return (
    <>
      <div className="h-cuon" ref={scroll}>
        {rows.length === 0 ? (
          empty
        ) : (
          <table className="h-bang" style={{ minWidth: total + EDGES - NAME + NAME_LEAST }} onKeyDown={walk}>
            <caption className="an">Danh sách hàng hóa. Bấm vào tên để xem phiên bản và chi tiết.</caption>
            <colgroup>
              <col className="h-cot-chon" />
              {visible.map((id) => (
                // Dư chỗ thì cột nào cũng rộng thêm theo tỷ lệ, không dồn hết vào cột tên
                <col
                  key={id}
                  data-cot={id}
                  style={{
                    width:
                      id === 'name'
                        ? `max(${NAME_LEAST}px, min((100cqi - ${EDGES}px) * ${NAME / total}, 100cqi - ${EDGES + total - NAME}px))`
                        : `max(${widthOf(id)}px, (100cqi - ${EDGES}px) * ${widthOf(id) / total})`,
                  }}
                />
              ))}
              <col className="h-cot-nut" />
            </colgroup>
            <thead>
              <tr>
                <th className="h-chon">
                  <label>
                    <input
                      type="checkbox"
                      aria-label="Chọn cả trang"
                      checked={all}
                      ref={(box) => void (box && (box.indeterminate = some))}
                      onChange={table.getToggleAllPageRowsSelectedHandler()}
                    />
                  </label>
                </th>
                {table.getHeaderGroups()[0]?.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      data-cot={header.id}
                      data-phai={COLUMNS[header.id]?.right || undefined}
                      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      <button
                        type="button"
                        data-dang={sorted || undefined}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <table.FlexRender header={header} />
                        {sorted === 'desc' ? <ArrowDown /> : <ArrowUp />}
                      </button>
                    </th>
                  );
                })}
                <th className="h-nut">
                  <span className="an">Việc làm được</span>
                </th>
              </tr>
            </thead>
            {rows.map((row) => {
              const one = row.original;
              const open = row.getIsExpanded();
              const count = one.variants.length;
              return (
                <tbody
                  key={row.id}
                  id={`hang-${row.id}`}
                  data-mo={open || undefined}
                  data-chon={row.getIsSelected() || undefined}
                  data-sua={editing === row.id || undefined}
                  data-ngung={!one.selling || undefined}
                  data-luu={saved?.id === row.id || undefined}
                >
                  <tr
                    // Bấm chỗ nào trên dòng cũng mở, trừ nút, ô chọn và lúc đang bôi chữ
                    onClick={(event) => {
                      const target = event.target;
                      if (target instanceof Element && target.closest('button, label, input')) return;
                      if (!getSelection()?.toString()) row.toggleExpanded();
                    }}
                  >
                    <td className="h-chon">
                      <label>
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${one.name}`}
                          checked={row.getIsSelected()}
                          onChange={row.getToggleSelectedHandler()}
                        />
                      </label>
                    </td>
                    {row.getVisibleCells().map((cell) =>
                      cell.column.id === 'name' ? (
                        <th key={cell.id} scope="row" data-cot="name">
                          <div className="h-mon">
                            <Picture image={one.image} />
                            <span>
                              <button
                                type="button"
                                className="h-ten"
                                aria-expanded={open}
                                onClick={row.getToggleExpandedHandler()}
                              >
                                <span>{one.name}</span>
                                <Chevron />
                              </button>
                              <small>
                                <span>{one.code}</span>
                                {count > 1 && <span>{count} phiên bản</span>}
                                {!one.selling && <em>Ngừng bán</em>}
                              </small>
                            </span>
                          </div>
                        </th>
                      ) : (
                        <td key={cell.id} data-cot={cell.column.id} data-phai={COLUMNS[cell.column.id]?.right || undefined}>
                          <table.FlexRender cell={cell} />
                        </td>
                      ),
                    )}
                    <td className="h-nut">
                      <Tool label={`Sửa ${one.name}`} icon={<Pen />} onClick={() => onEdit(one)} />
                      <Tool label={`Việc khác với ${one.name}`} icon={<More />} items={menuOf(one)} />
                    </td>
                  </tr>
                  {open && (
                    <tr className="h-chi-tiet">
                      <td colSpan={visible.length + 2}>
                        <Detail goods={one} onEdit={() => onEdit(one)} menu={menuOf(one)} />
                      </td>
                    </tr>
                  )}
                </tbody>
              );
            })}
          </table>
        )}
      </div>
      <footer className="h-chan">
        <p>
          Vốn trong kho <b>{vnd(goods.reduce((sum, one) => sum + worthOf(one), 0))}</b>
          <Tip about="Vốn trong kho">
            Số tồn nhân giá vốn, cộng lại cho {num(goods.length)} món đang hiện. Phiên bản chưa có giá vốn thì tính là 0.
          </Tip>
        </p>
        {goods.length > 0 && (
          <nav aria-label="Trang">
            <label className="h-so-dong">
              <span>Mỗi trang</span>
              <select
                value={pageSize}
                onChange={(event) => setPagination({ pageIndex: 0, pageSize: Number(event.target.value) })}
              >
                {[10, 20, 50].map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
            <span aria-live="polite">
              {num(from + 1)} đến {num(Math.min(from + pageSize, goods.length))} trong {num(goods.length)}
            </span>
            <Tool
              label="Trang trước"
              icon={<Back />}
              disabled={!table.getCanPreviousPage()}
              onClick={() => (table.previousPage(), scroll.current?.scrollTo(0, 0))}
            />
            <Tool
              label="Trang sau"
              icon={<Next />}
              disabled={!table.getCanNextPage()}
              onClick={() => (table.nextPage(), scroll.current?.scrollTo(0, 0))}
            />
          </nav>
        )}
      </footer>
    </>
  );
}

import type { ReactNode } from 'react';
import type { Item } from '../agent/popups';
import { Detail } from './Detail';
import { num, rangeOf, span, stockNote, stockOf, vnd, worthOf, type Goods } from './goods';
import { Down } from './icons';
import { Picture, Tip } from './parts';

/** Một dòng của danh sách, việc mở và chọn do bảng giữ. */
export type Entry = { goods: Goods; open: boolean; chosen: boolean; onOpen: () => void; onChoose: () => void };

type Props = {
  entries: Entry[];
  all: Goods[];
  /** Đang chọn nhiều món thì chạm vào dòng là chọn, không mở. */
  choosing: boolean;
  editing?: string;
  saved?: string;
  onMore: () => void;
  onClear?: () => void;
  onEdit: (goods: Goods) => void;
  menuOf: (goods: Goods) => Item[];
};

const lower = (text: string) => text.toLocaleLowerCase('vi');

const Fact = ({ name, alert, children }: { name: string; alert?: boolean; children: ReactNode }) => (
  <div data-can={alert || undefined}>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);

/** Bảng khi màn hình hẹp. Không còn tiêu đề cột nên số nào cũng mang tên của nó, và tên hàng xuống dòng chứ không cắt. */
export function List({ entries, all, choosing, editing, saved, onMore, onClear, onEdit, menuOf }: Props) {
  const rest = all.length - entries.length;
  return (
    <>
      <div className="h-tong">
        <p>
          {num(all.length)} món, vốn trong kho <b>{vnd(all.reduce((sum, one) => sum + worthOf(one), 0))}</b>
          <Tip about="Vốn trong kho">Số tồn nhân giá vốn. Phiên bản chưa có giá vốn thì tính là 0.</Tip>
        </p>
        {onClear && (
          <button type="button" className="h-chu" onClick={onClear}>
            Bỏ lọc
          </button>
        )}
      </div>
      <ul className="h-ds">
        {entries.map(({ goods, open, chosen, onOpen, onChoose }) => {
          const price = rangeOf(goods.variants, 'price');
          const note = stockNote(goods, true);
          const shown = open && !choosing;
          return (
            <li
              key={goods.id}
              id={`hang-${goods.id}`}
              data-mo={shown || undefined}
              data-chon={(choosing && chosen) || undefined}
              data-sua={editing === goods.id || undefined}
              data-ngung={!goods.selling || undefined}
              data-luu={saved === goods.id || undefined}
            >
              <div
                className="h-ds__dong"
                onClick={(event) => {
                  if (event.target instanceof Element && event.target.closest('button, label')) return;
                  if (choosing) onChoose();
                  else onOpen();
                }}
              >
                {choosing && (
                  <label className="h-chon">
                    <input type="checkbox" aria-label={`Chọn ${goods.name}`} checked={chosen} onChange={onChoose} />
                  </label>
                )}
                <Picture image={goods.image} />
                <div>
                  {choosing ? (
                    <b className="h-ten">{goods.name}</b>
                  ) : (
                    <button type="button" className="h-ten" aria-expanded={open} onClick={onOpen}>
                      {goods.name}
                    </button>
                  )}
                  <p>
                    {goods.code}
                    {goods.variants.length > 1 && `, ${goods.variants.length} phiên bản`}
                    {!goods.selling && <em>Ngừng bán</em>}
                  </p>
                  <dl>
                    <Fact name="Giá bán">{price && `${span(price)}\u00a0₫`}</Fact>
                    <Fact name="Tồn kho" alert={note.urgent}>
                      {num(stockOf(goods))} {lower(goods.units[0]?.name ?? '')}
                      {note.text && <small>{note.text}</small>}
                    </Fact>
                  </dl>
                </div>
                {!choosing && <Down />}
              </div>
              {shown && <Detail goods={goods} compact onEdit={() => onEdit(goods)} menu={menuOf(goods)} />}
            </li>
          );
        })}
      </ul>
      <div className="h-het">
        <p aria-live="polite">
          {rest > 0 ? `Đang xem ${num(entries.length)} trong ${num(all.length)} món` : `Đã xem hết ${num(all.length)} món`}
        </p>
        {rest > 0 && (
          <button type="button" className="nut" onClick={onMore}>
            Xem thêm {num(Math.min(rest, STEP))} món
          </button>
        )}
      </div>
    </>
  );
}

/** Mỗi lần xem thêm mấy món. */
export const STEP = 20;

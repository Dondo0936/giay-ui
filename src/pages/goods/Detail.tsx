import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Item } from '../agent/popups';
import { labelOf, num, offAt, rangeOf, sizeOf, span, TAX, type Goods } from './goods';
import { Pen } from './icons';

const FEW = 6;
const lower = (text: string) => text.toLocaleLowerCase('vi');

/** Phần mở ra dưới một dòng: từng phiên bản bên trái, thông tin đi kèm bên phải. */
type Props = { goods: Goods; compact?: boolean; onEdit: () => void; menu: Item[] };

export function Detail({ goods, compact, onEdit, menu }: Props) {
  const [all, setAll] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Mở món nằm sát đáy bảng thì kéo lên cho thấy hết, đợi phần này bung xong mới đo
  useEffect(() => {
    const wait = setTimeout(
      () => box.current?.closest('[data-mo]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      280,
    );
    return () => clearTimeout(wait);
  }, []);
  const { options, variants, units, tiers, suppliers, low, high } = goods;
  const base = lower(units[0]?.name ?? '');
  const rows = all ? variants : variants.slice(0, FEW);
  const price = rangeOf(variants, 'price');
  const tax = TAX[goods.tax];

  const facts: [string, ReactNode][] = [];
  if (units.length > 1)
    facts.push([
      'Đơn vị',
      units.slice(1).map((unit, i) => {
        const size = sizeOf(units, i + 1) ?? 1;
        const off = offAt(tiers, size);
        const [a, b] = price ?? [0, 0];
        const whole = (one: number) => Math.round(one * size * (1 - off / 100));
        return (
          <p key={unit.id}>
            1 {lower(unit.name)} = {num(size)} {base}
            <small>
              {span([whole(a), whole(b)])}{'\u00a0'}₫{off > 0 && `, đã giảm ${num(off)}%`}
            </small>
          </p>
        );
      }),
    ]);
  if (tiers.length)
    facts.push([
      'Giá sỉ',
      tiers.map((tier) => (
        <p key={tier.id}>
          Từ {num(tier.from)} {base} giảm {num(tier.off)}%
        </p>
      )),
    ]);
  if (low !== null || high !== null)
    facts.push([
      'Định mức',
      <p key="muc">
        {[low !== null && `Báo khi còn ${num(low)}`, high !== null && `nhiều nhất ${num(high)}`].filter(Boolean).join(', ')}
      </p>,
    ]);
  if (suppliers.length)
    facts.push([
      'Nhà cung cấp',
      suppliers.map((one) => (
        <p key={one.id}>
          {one.name}
          {(one.days !== null || one.least !== null) && (
            <small>
              {[one.days !== null && `Giao ${num(one.days)} ngày`, one.least !== null && `đặt từ ${num(one.least)} ${base}`]
                .filter(Boolean)
                .join(', ')}
            </small>
          )}
        </p>
      )),
    ]);
  if (goods.shelf) facts.push(['Vị trí', goods.shelf]);
  if (goods.brand) facts.push(['Thương hiệu', goods.brand]);
  if (goods.weight !== null) facts.push(['Khối lượng', `${num(goods.weight)} g mỗi ${base}`]);
  facts.push(['Thuế', `${tax.name}: ${num(tax.vat)}% GTGT, ${num(tax.income)}% TNCN`]);
  if (goods.note) facts.push(['Ghi chú', goods.note]);

  const actions = (
    <div className="h-mo__nut">
      <button type="button" className="nut nut--den" onClick={onEdit}>
        <Pen />
        Sửa
      </button>
      {menu.map(
        (item) =>
          item !== 'line' && (
            <button
              key={item.label}
              type="button"
              className="nut"
              data-do={item.danger || undefined}
              onClick={item.run}
            >
              {item.icon}
              {item.label}
            </button>
          ),
      )}
    </div>
  );

  return (
    <div className="h-mo" ref={box}>
      <div className="h-mo__trong">
        {compact && actions}
        <div className="h-pb">
          {compact ? (
            <table>
              <thead>
                <tr>
                  <th>{options.length ? 'Phiên bản' : 'Mã vạch'}</th>
                  <th data-phai>Giá bán</th>
                  <th data-phai>Giá vốn</th>
                  <th data-phai>Tồn</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((one) => (
                  <tr key={one.key}>
                    <td>
                      {options.length > 0 && labelOf(one.key, options).join(', ')}
                      <small>{one.barcode || 'Chưa có mã vạch'}</small>
                    </td>
                    <td data-phai>
                      {num(one.price)}
                      {one.cost !== null && (
                        <small>
                          {one.price < one.cost ? 'lỗ' : 'lãi'} {num(Math.abs(one.price - one.cost))}
                        </small>
                      )}
                    </td>
                    <td data-phai>{one.cost === null ? <span className="mo">Chưa có</span> : num(one.cost)}</td>
                    <td data-phai data-het={(goods.selling && one.stock === 0) || undefined}>
                      {one.stock ? num(one.stock) : 'Hết'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  {options.length ? options.map((one) => <th key={one.id}>{one.name}</th>) : <th>Mã vạch</th>}
                  <th data-phai>Giá bán</th>
                  <th data-phai>Giá vốn</th>
                  <th data-phai>Lãi</th>
                  <th data-phai>Tồn</th>
                  {options.length > 0 && <th className="h-ma">Mã vạch</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((one) => (
                  <tr key={one.key}>
                    {options.length ? (
                      labelOf(one.key, options).map((label, i) => <td key={options[i]?.id}>{label}</td>)
                    ) : (
                      <td>{one.barcode || <span className="mo">Chưa có</span>}</td>
                    )}
                    <td data-phai>{num(one.price)}</td>
                    <td data-phai>{one.cost === null ? <span className="mo">Chưa có</span> : num(one.cost)}</td>
                    <td data-phai>{one.cost === null ? '' : num(one.price - one.cost)}</td>
                    <td data-phai data-het={(goods.selling && one.stock === 0) || undefined}>
                      {one.stock ? num(one.stock) : 'Hết'}
                    </td>
                    {options.length > 0 && <td className="h-ma">{one.barcode}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {variants.length > FEW && (
            <button type="button" className="h-chu" onClick={() => setAll(!all)}>
              {all ? 'Thu gọn' : `Xem thêm ${variants.length - FEW} phiên bản`}
            </button>
          )}
        </div>
        <dl>
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {!compact && actions}
      </div>
    </div>
  );
}

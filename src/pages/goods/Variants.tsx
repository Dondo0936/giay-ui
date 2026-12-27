import { use, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  has,
  labelOf,
  MOST_VARIANTS,
  newId,
  num,
  reshape,
  same,
  settle,
  type Draft,
  type Option,
  type Value,
  type Variant,
} from './goods';
import { Bin, Chevron, Close, Down, Plus } from './icons';
import { afterPress, Below, Field, Fold, FormContext, keepFocus, Num, Suggest, tell, Text, Tip, useMedia } from './parts';
import { Tool } from '../agent/popups';

const COMMON = ['Khổ', 'Cỡ', 'Màu', 'Định lượng', 'Ruột', 'Bìa', 'Đường kính', 'Chất liệu'];
type Row = Variant<number | null>;
type Money = 'price' | 'cost';

const lower = (text: string) => text.toLocaleLowerCase('vi');
/** Một số nếu mọi dòng giống nhau, còn khác nhau thì null. */
const shared = (rows: Row[], field: Money) =>
  rows.every((one) => one[field] === rows[0]?.[field]) ? (rows[0]?.[field] ?? null) : null;
const total = (rows: Row[]) => rows.reduce((sum, one) => sum + (one.stock || 0), 0);

type Props = {
  draft: Draft;
  change: (next: (now: Draft) => Draft) => void;
  /** Báo vừa bỏ thứ mang mã này, kèm nút hoàn tác. */
  gone: (message: string, id: string) => void;
  folded: string[];
  onFold: (id: string) => void;
};

export function Variants({ draft, change, gone, folded, onFold }: Props) {
  const { options, variants } = draft;
  const live = options.filter((one) => one.values.length);
  const unit = lower(draft.units[0]?.name || 'cái');
  const fresh = useRef<string | null>(null);
  // Dưới mức này lưới không đủ chỗ cho tên phiên bản. Máy chạm cần sớm hơn vì ô to hơn.
  const cards = useMedia('(max-width: 599px), (max-width: 719px) and (hover: none)');

  useEffect(() => {
    if (!fresh.current) return;
    document.getElementById(`${fresh.current}.name`)?.focus();
    fresh.current = null;
  }, [options.length]);

  const put = (rows: Row[]) =>
    change((now) => ({ ...now, variants: now.variants.map((one) => rows.find((row) => row.key === one.key) ?? one) }));
  const edit = (id: string, part: Partial<Option>) => (now: Draft) => ({
    ...now,
    options: now.options.map((one) => (one.id === id ? { ...one, ...part } : one)),
  });
  /** Chữ vừa gõ thành giá trị mới, mỗi giá trị thêm một loạt phiên bản. */
  const commit = (id: string, typing: string) => {
    const next = edit(id, { typing })(draft);
    if (settle(next) === next && typing.trim())
      tell(toast.error, `Một món có nhiều nhất ${MOST_VARIANTS} phiên bản. Tách thành hai món thì dễ bán hơn.`);
    change((now) => settle(edit(id, { typing })(now)));
  };
  const cut = (next: Option[], message?: string, id = '') => {
    if (message) gone(message, id);
    else keepFocus();
    change((now) => ({ ...now, options: next, variants: reshape(now.variants, next) }));
  };
  const add = () => {
    const id = newId();
    fresh.current = id;
    change((now) => ({ ...now, options: [...now.options, { id, name: '', values: [] }] }));
  };

  return (
    <>
      {options.length > 0 && (
        <div className="h-tt__dau" aria-hidden="true">
          <span>Thuộc tính</span>
          <span>Các loại</span>
        </div>
      )}
      {options.length > 0 && (
        <ul className="h-tt">
          {options.map((option, i) => (
            <li key={option.id}>
              <span className="h-tt__ten" aria-hidden="true">
                Thuộc tính {i + 1}
              </span>
              <Suggest
                id={`${option.id}.name`}
                label={`Tên thuộc tính ${i + 1}`}
                placeholder="Khổ, màu, cỡ…"
                value={option.name}
                onChange={(name) => change(edit(option.id, { name }))}
                options={COMMON.filter((name) => !options.some((one) => one !== option && same(one.name, name)))}
              />
              <span className="h-tt__ten" aria-hidden="true">
                {option.name ? `Các loại ${lower(option.name)}` : 'Các loại'}
              </span>
              <Values
                option={option}
                onType={(typing) => change(edit(option.id, { typing: typing || undefined }))}
                onCommit={(typing) => commit(option.id, typing)}
                onLeave={() => change(settle)}
                onDrop={(value) =>
                  cut(
                    options.map((one) => (one === option ? { ...one, values: one.values.filter((old) => old !== value) } : one)),
                    `Đã bỏ ${value.label}`,
                    value.id,
                  )
                }
              />
              <Tool
                label={`Bỏ thuộc tính ${option.name}`}
                icon={<Bin />}
                onClick={() =>
                  cut(
                    options.filter((one) => one !== option),
                    option.values.length ? `Đã bỏ ${option.name || 'thuộc tính'}, tồn kho được cộng dồn lại` : undefined,
                    option.id,
                  )
                }
              />
              <Below id={`${option.id}.name`} />
              <Below id={`${option.id}.values`} />
            </li>
          ))}
        </ul>
      )}

      {live.length === 0 ? (
        <Single row={variants[0]!} unit={unit} patch={(part) => put([{ ...variants[0]!, ...part }])} />
      ) : cards ? (
        <>
        <p className="h-nhac h-cach">Chạm vào từng phiên bản để sửa.</p>
        <ul className="h-cac-the" aria-label="Các phiên bản">
          {variants.length > 1 && <SharedPrice rows={variants} groups={live.length > 1 ? live[0]!.values : []} put={put} />}
          {variants.map((row) => (
            <Card
              key={row.key}
              row={row}
              unit={unit}
              name={labelOf(row.key, options).join(', ')}
              patch={(part) => put([{ ...row, ...part }])}
            />
          ))}
        </ul>
        </>
      ) : (
        <div className="h-luoi" role="group" aria-label="Các phiên bản">
          <div className="h-luoi__dau" aria-hidden="true">
            <span>Phiên bản</span>
            <span>Giá bán</span>
            <span>Giá vốn</span>
            <span>Tồn ({unit})</span>
            <span>Mã vạch</span>
          </div>
          {variants.length > 1 && (
            <Bulk
              id="tat-ca"
              name="Cả món"
              rows={variants}
              put={put}
            />
          )}
          {live.length > 1
            ? live[0]!.values.map((value) => {
                const rows = variants.filter((one) => one.key.split('.')[0] === value.id);
                const open = !folded.includes(value.id);
                return (
                  <div key={value.id} className="h-nhom">
                    <Bulk
                      id={value.id}
                      name={value.label}
                      rows={rows}
                      open={open}
                      onFold={() => onFold(value.id)}
                      put={put}
                    />
                    <Fold open={open} id={`nhom-${value.id}`}>
                      {rows.map((row) => (
                        <Line
                          key={row.key}
                          row={row}
                          name={labelOf(row.key, options).slice(1).join(', ')}
                          full={labelOf(row.key, options).join(', ')}
                          patch={(part) => put([{ ...row, ...part }])}
                        />
                      ))}
                    </Fold>
                  </div>
                );
              })
            : variants.map((row) => {
                const name = labelOf(row.key, options).join(', ');
                return <Line key={row.key} row={row} name={name} full={name} patch={(part) => put([{ ...row, ...part }])} />;
              })}
        </div>
      )}

      {options.length < 3 && (
        <div className="h-them">
          <button type="button" className="h-chu" onClick={add}>
            <Plus />
            {options.length ? 'Thêm thuộc tính' : 'Món này có nhiều khổ, màu hoặc cỡ'}
          </button>
          {options.length === 0 && (
            <Tip about="Thuộc tính">
              Ví dụ giấy A4 và A3 là cùng một món nhưng khác giá, khác tồn. Thêm thuộc tính Khổ thì mỗi khổ có một dòng
              riêng.
            </Tip>
          )}
        </div>
      )}
    </>
  );
}

function Single({ row, unit, patch }: { row: Row; unit: string; patch: (part: Partial<Row>) => void }) {
  const profit = row.price && has(row.cost) ? row.price - row.cost : null;
  return (
    <div className="h-o2">
      <Field id={`${row.key}:price`} label="Giá bán" hint={`Cho 1 ${unit}. Gõ 85k hay 1tr2 cũng được.`}>
        <Num id={`${row.key}:price`} money unit="₫" value={row.price} onChange={(price) => patch({ price })} />
      </Field>
      <Field
        id={`${row.key}:cost`}
        label="Giá vốn"
        tip="Số tiền bạn bỏ ra để có một đơn vị hàng, gồm tiền nhập và phí chở. Dùng để tính lãi và vốn trong kho, khách không thấy."
        hint={
          profit !== null &&
          (profit < 0 ? (
            <span className="h-canh">Đang bán lỗ {num(-profit)} ₫</span>
          ) : (
            `Lãi ${num(profit)} ₫, bằng ${Math.round((profit / (row.price ?? 1)) * 100)}% giá bán`
          ))
        }
      >
        <Num id={`${row.key}:cost`} money unit="₫" value={row.cost} onChange={(cost) => patch({ cost })} />
      </Field>
      <Field id={`${row.key}:stock`} label="Tồn kho">
        <Num id={`${row.key}:stock`} unit={unit} value={row.stock} onChange={(stock) => patch({ stock })} />
      </Field>
      <Field id={`${row.key}:barcode`} label="Mã vạch">
        <Text
          id={`${row.key}:barcode`}
          numeric
          placeholder="Quét hoặc gõ"
          value={row.barcode}
          onChange={(text) => patch({ barcode: text.trim() })}
        />
      </Field>
    </div>
  );
}

/* Trên điện thoại, lưới ô số không đọc nổi vì tiêu đề cột trôi mất. Mỗi phiên bản thành một dòng có tóm tắt,
   chạm vào thì mở ra đủ bốn ô có tên. */

function Card({ row, name, unit, patch }: { row: Row; name: string; unit: string; patch: (part: Partial<Row>) => void }) {
  const { errorOf } = use(FormContext);
  const [open, setOpen] = useState(false);
  const wrong = ['price', 'cost', 'stock', 'barcode'].some((field) => errorOf(`${row.key}:${field}`));
  // Có ô sai thì tự mở, sửa xong vẫn để mở cho gõ tiếp
  if (wrong && !open) setOpen(true);
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={`the-${row.key}`} onClick={() => setOpen(!open)}>
        <span>
          <b>{name}</b>
          <small>
            {has(row.price) ? `${num(row.price)}\u00a0₫` : 'Chưa có giá'}, còn {num(row.stock || 0)} {unit}
          </small>
        </span>
        <Down />
      </button>
      <Fold open={open} id={`the-${row.key}`}>
        <Single row={row} unit={unit} patch={patch} />
      </Fold>
    </li>
  );
}

type SharedNumProps = { id: string; rows: Row[]; field: Money; put: (rows: Row[]) => void; unit?: string; label?: string };

/** Ô giá chung. Gõ ra số nào thì mọi phiên bản nhận số đó, xóa trắng thì từng phiên bản về lại giá trước khi gõ. */
function SharedNum({ id, rows, field, put, unit, label }: SharedNumProps) {
  const before = useRef(rows);
  const [typed, setTyped] = useState<number | null>();
  const restore = () =>
    put(rows.map((one) => ({ ...one, [field]: before.current.find((old) => old.key === one.key)?.[field] ?? null })));
  return (
    <Num
      id={id}
      money
      unit={unit}
      label={label}
      placeholder={rows.some((one) => one[field] !== null) ? 'Nhiều giá' : ''}
      value={typed === undefined ? shared(rows, field) : typed}
      onChange={(value) => {
        if (typed === undefined) before.current = rows;
        setTyped(value);
        if (value === null) restore();
        else put(rows.map((one) => ({ ...one, [field]: value })));
      }}
      onLeave={() => {
        if (Number.isNaN(typed)) {
          restore();
          tell(toast.error, 'Chưa đọc được giá vừa gõ, các phiên bản giữ giá cũ');
        }
        setTyped(undefined);
      }}
    />
  );
}

type SharedProps = { rows: Row[]; groups: Value[]; put: (rows: Row[]) => void };

function SharedPrice({ rows, groups, put }: SharedProps) {
  const [open, setOpen] = useState(() => rows.every((one) => one.price === null));
  const [scope, setScope] = useState('');
  const chosen = groups.some((one) => one.id === scope) ? rows.filter((one) => one.key.split('.')[0] === scope) : rows;
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls="the-chung" onClick={() => setOpen(!open)}>
        <span>
          <b>Đặt giá chung</b>
          <small>Gõ một lần cho nhiều phiên bản</small>
        </span>
        <Down />
      </button>
      <Fold open={open} id="the-chung">
        {groups.length > 0 && (
          <Field id="gop-cho" label="Áp dụng cho">
            <select id="gop-cho" className="hop-chu" value={scope} onChange={(event) => setScope(event.target.value)}>
              <option value="">Mọi phiên bản</option>
              {groups.map((one) => (
                <option key={one.id} value={one.id}>
                  Chỉ {one.label}
                </option>
              ))}
            </select>
          </Field>
        )}
        <div className="h-o2">
          {(['price', 'cost'] as const).map((field) => (
            <Field key={field} id={`gop-${field}`} label={field === 'price' ? 'Giá bán' : 'Giá vốn'}>
              <SharedNum key={scope} id={`gop-${field}`} rows={chosen} field={field} put={put} unit="₫" />
            </Field>
          ))}
        </div>
      </Fold>
    </li>
  );
}

type BulkProps = {
  id: string;
  name: string;
  rows: Row[];
  put: (rows: Row[]) => void;
  open?: boolean;
  onFold?: () => void;
};

/** Dòng gộp: gõ một lần thì mọi phiên bản bên trong nhận cùng giá. */
function Bulk({ id, name, rows, put, open, onFold }: BulkProps) {
  const label = onFold ? `mọi phiên bản ${name}` : 'mọi phiên bản';
  return (
    <div className="h-dong h-dong--gop">
      {onFold ? (
        <button type="button" className="h-gap" aria-expanded={open} aria-controls={`nhom-${id}`} onClick={onFold}>
          <Chevron />
          <span>{name}</span>
          <small>{rows.length}</small>
        </button>
      ) : (
        <span className="h-dong__ten">
          {name}
          <Tip about="Dòng Cả món">Gõ giá ở đây thì mọi phiên bản nhận cùng một giá. Sau đó vẫn sửa riêng từng dòng được.</Tip>
        </span>
      )}
      {(['price', 'cost'] as const).map((field) => (
        <SharedNum
          key={field}
          id={`${id}:gop-${field}`}
          rows={rows}
          field={field}
          put={put}
          label={`${field === 'price' ? 'Giá bán' : 'Giá vốn'} cho ${label}`}
        />
      ))}
      <span className="h-dong__tong">{num(total(rows))}</span>
    </div>
  );
}

function Line({ row, name, full, patch }: { row: Row; name: string; full: string; patch: (part: Partial<Row>) => void }) {
  const loss = has(row.price) && has(row.cost) && row.price > 0 && row.price < row.cost;
  return (
    <div className="h-dong">
      <span className="h-dong__ten" title={full}>
        {name}
      </span>
      <Num
        id={`${row.key}:price`}
        money
        label={`Giá bán ${full}`}
        value={row.price}
        onChange={(price) => patch({ price })}
      />
      <Num id={`${row.key}:cost`} money label={`Giá vốn ${full}`} value={row.cost} onChange={(cost) => patch({ cost })} />
      <Num id={`${row.key}:stock`} label={`Tồn ${full}`} value={row.stock} onChange={(stock) => patch({ stock })} />
      <Text
        id={`${row.key}:barcode`}
        numeric
        label={`Mã vạch ${full}`}
        placeholder="Mã vạch"
        value={row.barcode}
        onChange={(text) => patch({ barcode: text.trim() })}
      />
      <div className="h-dong__loi">
        <Below id={`${row.key}:price`} />
        <Below id={`${row.key}:cost`} />
        <Below id={`${row.key}:stock`} />
        <Below id={`${row.key}:barcode`} />
        {loss && <p className="h-canh">Bán lỗ {num((row.cost ?? 0) - (row.price ?? 0))} ₫</p>}
      </div>
    </div>
  );
}

type ValuesProps = {
  option: Option;
  onType: (typing: string) => void;
  onCommit: (typing: string) => void;
  onLeave: () => void;
  onDrop: (value: Value) => void;
};

/** Ô nhập nhiều giá trị: Enter hoặc dấu phẩy để thêm, Backspace để bỏ cái cuối. */
function Values({ option, onType, onCommit, onLeave, onDrop }: ValuesProps) {
  const { errorOf, leave } = use(FormContext);
  const id = `${option.id}.values`;
  const { typing = '' } = option;
  return (
    <div className="h-gt" data-loi={errorOf(id) ? true : undefined}>
      {option.values.map((value) => (
        <span key={value.id}>
          <span>{value.label}</span>
          <button type="button" aria-label={`Bỏ ${value.label}`} onClick={() => onDrop(value)}>
            <Close />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={typing}
        autoComplete="off"
        aria-label={`Giá trị của ${option.name || 'thuộc tính'}`}
        aria-invalid={errorOf(id) ? true : undefined}
        aria-describedby={errorOf(id) ? `${id}-loi` : undefined}
        placeholder={option.values.length ? 'Thêm nữa' : 'A4, A3, A5'}
        onChange={(event) => (/[,;\n]/.test(event.target.value) ? onCommit : onType)(event.target.value)}
        onKeyDown={(event) => {
          // Bộ gõ tiếng Việt đang ghép dấu thì Enter là của bộ gõ
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter' && typing.trim()) {
            event.preventDefault();
            onCommit(typing);
          }
          const last = option.values.at(-1);
          // Giữ phím để xóa chữ thì dừng ở chữ, không xóa lan sang các giá trị
          if (event.key === 'Backspace' && !event.repeat && !typing && last) onDrop(last);
        }}
        onBlur={() =>
          afterPress(() => {
            onLeave();
            leave(id);
          })
        }
      />
    </div>
  );
}

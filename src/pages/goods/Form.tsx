import {
  useCallback,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { flushSync } from 'react-dom';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { Segmented } from '../../components/Segmented';
import { Dialog, Tool } from '../agent/popups';
import {
  alike,
  bringBack,
  check,
  dropUnit,
  finish,
  has,
  merge,
  newId,
  nextCode,
  num,
  offAt,
  rangeOf,
  same,
  SECTIONS,
  settle,
  sizeOf,
  span,
  stockOf,
  TAX,
  type Draft,
  type Goods,
  type SectionId,
  type Supplier,
  type Tax,
} from './goods';
import { Bin, Chevron, Close, Photo, Plus, Star } from './icons';
import { Below, Field, Fold, FormContext, keepFocus, Num, Picture, SAVE_KEYS, Suggest, tell, Text, Tip } from './parts';
import { allGoods, save as store, useGoods } from './store';
import { ago } from './Table';
import { Variants } from './Variants';

const TITLES: Record<SectionId, string> = {
  chinh: 'Thông tin chính',
  donVi: 'Đơn vị tính',
  gia: 'Giá và tồn kho',
  si: 'Giá sỉ',
  nhap: 'Nhập hàng',
  khac: 'Thông tin khác',
};
const UNITS = ['Cái', 'Tờ', 'Quyển', 'Cuộn', 'Ram', 'Tập', 'Xấp', 'Lốc', 'Bó', 'Hộp', 'Thùng', 'Bịch', 'Kg', 'Mét'];

const lower = (text: string) => text.toLocaleLowerCase('vi');
const unique = (names: string[]) =>
  [...new Set(names.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
/** Nhiều phiên bản quá thì chỉ mở nhóm đầu, các nhóm sau gập lại. */
const manyGroups = ({ options, variants }: Draft) =>
  options.length > 1 && variants.length > 6 ? options[0]!.values.slice(1).map((one) => one.id) : [];
const isTax = (value: string): value is Tax => value in TAX;

/** Thu ảnh về cạnh 256 để vừa chỗ lưu của trình duyệt. */
async function shrink(file: File) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.85);
}

/** Câu tóm tắt hiện khi phần đó đang gập. */
function summaryOf(draft: Draft): Record<SectionId, string> {
  const base = lower(draft.units[0]?.name ?? '');
  const price = rangeOf(draft.variants, 'price');
  const [main, ...others] = draft.suppliers;
  const list = (...parts: (string | 0 | false | null | undefined)[]) => {
    const text = parts.filter(Boolean).join(', ');
    return text.charAt(0).toLocaleUpperCase('vi') + text.slice(1);
  };
  return {
    chinh: '',
    donVi: list(
      draft.units[0]?.name,
      ...draft.units.slice(1).map((unit, i) => {
        const size = sizeOf(draft.units, i + 1);
        return size && `${lower(unit.name)} ${num(size)} ${base}`;
      }),
    ),
    gia: list(
      price && `${span(price)} ₫`,
      `còn ${num(stockOf(draft))} ${base}`,
      draft.variants.length > 1 && `${draft.variants.length} phiên bản`,
    ),
    si: list(...draft.tiers.map((tier) => tier.from && tier.off && `từ ${num(tier.from)} giảm ${num(tier.off)}%`)),
    nhap: list(
      has(draft.low) && `báo khi còn ${num(draft.low)}`,
      main?.name,
      others.length > 0 && `thêm ${others.length} nguồn`,
    ),
    khac: list(
      draft.shelf && `để ở ${draft.shelf}`,
      has(draft.weight) && `${num(draft.weight)} g`,
      `thuế ${lower(TAX[draft.tax].name)}`,
      draft.note && 'có ghi chú',
    ),
  };
}

export type Handle = { dirty: () => boolean; save: () => boolean };
type Props = {
  start: Draft;
  adding: boolean;
  onClose: () => void;
  /** more là lưu xong thì mở tiếp một phiếu trắng. */
  onSaved: (goods: Goods, more: boolean) => void;
  ref: Ref<Handle>;
};

export function Form({ start, adding, onClose, onSaved, ref }: Props) {
  const all = useGoods();
  const [base, setBase] = useState(start);
  const [draft, setDraft] = useState(start);
  const [open, setOpen] = useState<SectionId[]>(['chinh', 'gia']);
  /** Nhóm phiên bản đang gập, và thẻ nhà cung cấp đang mở. */
  const [folded, setFolded] = useState(() => manyGroups(start));
  const [cards, setCards] = useState<string[]>([]);
  const [left, setLeft] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [clash, setClash] = useState<Goods | 'gone' | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);

  const dirty = useMemo(() => !alike(draft, base), [draft, base]);
  const issues = useMemo(() => check(draft, all), [draft, all]);
  const summary = useMemo(() => summaryOf(draft), [draft]);
  const set = useCallback((change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change })), []);
  const toggle = (id: string) => (list: string[]) => (list.includes(id) ? list.filter((one) => one !== id) : [...list, id]);

  // Món này vừa đổi ở chỗ khác thì lấy bản mới cho những chỗ phiếu chưa sửa. Sửa trùng chỗ thì để tới lúc lưu mới hỏi.
  const now = all.find((one) => one.id === draft.id);
  const merged = !adding && now && now.version !== base.version ? merge(base, draft, now) : null;
  if (now && merged) {
    setBase(now);
    setDraft(merged);
  }

  /** Mỗi thứ vừa bỏ có một nút hoàn tác riêng, và chỉ trả lại đúng thứ đó. */
  const removed = useRef<(string | number)[]>([]);
  const latest = useRef(draft);
  useLayoutEffect(() => {
    latest.current = draft;
  }, [draft]);
  const gone = (message: string, id: string, back = false) => {
    const before = latest.current;
    keepFocus(back);
    removed.current.push(
      toast(message, {
        duration: 8000,
        action: { label: 'Hoàn tác', onClick: () => setDraft((now) => bringBack(now, before, id)) },
      }),
    );
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    // Thêm mới thì gõ tên được ngay. Sửa thì chỉ đưa bàn phím vào phiếu.
    // Hộp hỏi vừa đóng sẽ trả tiêu điểm về chỗ cũ, nên phiếu phải nhận sau nó một nhịp.
    queueMicrotask(() => (adding ? document.getElementById('name') : form.current)?.focus());
    const ids = removed.current;
    return () => ids.splice(0).forEach((id) => toast.dismiss(id));
  }, [adding]);

  const context = useMemo(
    () => ({
      errorOf: (id: string) => (tried || left.includes(id) ? issues.find((one) => one.path === id)?.text : undefined),
      // Phiếu còn trắng thì đi ngang qua ô trống chưa phải là sai
      leave: (id: string) => dirty && setLeft((old) => (old.includes(id) ? old : [...old, id])),
    }),
    [issues, left, tried, dirty],
  );

  const reset = (next: Draft) => {
    removed.current.splice(0).forEach((id) => toast.dismiss(id));
    setBase(next);
    setDraft(next);
    setLeft([]);
    setTried(false);
    setClash(null);
    setFolded(manyGroups(next));
    setCards([]);
  };

  const save = ({ more = false, over = false } = {}) => {
    const fresh = allGoods();
    const saved = fresh.find((one) => one.id === draft.id);
    if (!adding && !dirty && saved) {
      tell(toast, 'Chưa có gì thay đổi');
      return false;
    }
    // Giá trị gõ dở mà chưa Enter thì vẫn tính
    const ready = settle(draft);
    setDraft(ready);
    const wrong = check(ready, fresh);
    const [first] = wrong;
    if (first) {
      flushSync(() => {
        setTried(true);
        setOpen((old) => [...new Set([...old, ...wrong.map((one) => one.section)])]);
        setFolded((old) => old.filter((id) => !wrong.some((one) => one.inside === id)));
        setCards((old) => [...new Set([...old, ...wrong.flatMap((one) => one.inside ?? [])])]);
      });
      tell(toast.error, `Sửa ${wrong.length} chỗ rồi lưu lại`);
      requestAnimationFrame(() => {
        // Phần vừa mở bung ra ngay, có đủ chiều cao thì mới cuộn đúng tới ô sai đầu tiên
        body.current?.getAnimations({ subtree: true }).forEach((one) => one instanceof CSSTransition && one.finish());
        const box = document.getElementById(first.path);
        box?.focus({ preventScroll: true });
        box?.scrollIntoView({ block: 'center' });
      });
      return false;
    }
    if (!adding && !over && saved?.version !== base.version) {
      setClash(saved ?? 'gone');
      return false;
    }
    const goods = finish({ ...ready, version: saved?.version ?? 0 }, fresh);
    if (!store(goods)) return false;
    setClash(null);
    onSaved(goods, more);
    return true;
  };

  useImperativeHandle(ref, () => ({ dirty: () => dirty, save: () => save() }));
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 's' || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    if (!document.querySelector('.hop')) save();
  });
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const unit = lower(draft.units[0]?.name || 'cái');
  const twin = draft.name.trim() && all.find((one) => one.id !== draft.id && same(one.name, draft.name));

  const section = (id: SectionId, children: ReactNode, tip?: ReactNode) => {
    const shown = open.includes(id);
    const wrong = issues.filter((one) => one.section === id && context.errorOf(one.path)).length;
    return (
      <section className="h-phan" data-mo={shown || undefined}>
        <h3>
          <button
            type="button"
            aria-expanded={shown}
            aria-controls={`phan-${id}`}
            aria-describedby={`tom-${id}`}
            onClick={() => setOpen((old) => SECTIONS.filter((one) => (one === id ? !shown : old.includes(one))))}
          >
            <Chevron />
            {TITLES[id]}
          </button>
          {tip && <Tip about={TITLES[id]}>{tip}</Tip>}
          <span id={`tom-${id}`} data-sai={wrong > 0 || undefined}>
            {wrong > 0 ? `${wrong} chỗ cần sửa` : !shown && (summary[id] || 'Chưa có')}
          </span>
        </h3>
        <Fold open={shown} id={`phan-${id}`}>
          {children}
        </Fold>
      </section>
    );
  };

  return (
    <FormContext value={context}>
      <form
        ref={form}
        tabIndex={-1}
        className="h-phieu"
        aria-label={adding ? 'Thêm hàng' : `Sửa ${base.name}`}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        onKeyDown={(event) => {
          // Enter trong ô chữ không tự lưu, vì phiếu này dài
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
        }}
      >
        <header>
          <h2>{adding ? 'Thêm hàng' : base.name}</h2>
          {dirty && <span className="h-chua">Chưa lưu</span>}
          <Tool label="Đóng" keys="Esc" side="bottom" icon={<Close />} onClick={onClose} />
        </header>

        <div className="h-phieu__than" ref={body}>
          <div className="h-dau-phieu">
            <PictureBox
              image={draft.image}
              onChange={(image) => {
                if (!image) keepFocus(true);
                set({ image });
              }}
            />
            <div>
              <Field
                id="name"
                label="Tên hàng"
                hint={twin && <span className="h-canh">Đã có món cùng tên, mã {twin.code}. Vẫn lưu được.</span>}
              >
                <Text id="name" value={draft.name} onChange={(name) => set({ name })} placeholder="Giấy in văn phòng" />
              </Field>
              <div className="h-o2">
                <Field id="group" label="Nhóm hàng">
                  <Suggest
                    id="group"
                    value={draft.group}
                    onChange={(group) => set({ group })}
                    options={unique(all.map((one) => one.group))}
                    placeholder="Chọn hoặc gõ"
                  />
                </Field>
                <Field
                  id="code"
                  label="Mã hàng"
                  tip={`Mã riêng của tiệm để tìm và in tem, mỗi món một mã. Để trống thì máy tự đánh số, lần này là ${nextCode(all)}.`}
                >
                  <Text
                    id="code"
                    value={draft.code}
                    onChange={(code) => set({ code })}
                    placeholder="Tự đánh số"
                  />
                </Field>
              </div>
            </div>
          </div>

          {section(
            'gia',
            <Variants
              draft={draft}
              change={setDraft}
              gone={gone}
              folded={folded}
              onFold={(id) => setFolded(toggle(id))}
            />,
          )}

          {section(
            'donVi',
            <Units draft={draft} set={set} gone={gone} />,
            'Đơn vị nhỏ nhất là đơn vị bạn bán lẻ. Đơn vị lớn hơn thì khai bằng mấy đơn vị ngay trước nó, giá và tồn tự quy đổi theo.',
          )}

          {section(
            'si',
            <>
              {draft.tiers.map((tier) => {
                const price = rangeOf(draft.variants, 'price');
                const edit = (part: Partial<typeof tier>) =>
                  set({ tiers: draft.tiers.map((one) => (one.id === tier.id ? { ...one, ...part } : one)) });
                const after = (one: number) => Math.round(one * (1 - (tier.off ?? 0) / 100));
                return (
                  <div key={tier.id} className="h-dong-si">
                    <span>Mua từ</span>
                    <Num
                      id={`${tier.id}.from`}
                      label="Mua từ mấy đơn vị"
                      unit={unit}
                      value={tier.from}
                      onChange={(from) => edit({ from })}
                    />
                    <span>giảm</span>
                    <Num id={`${tier.id}.off`} label="Giảm mấy phần trăm" unit="%" value={tier.off} onChange={(off) => edit({ off })} />
                    <small>{price && tier.off && tier.off < 100 ? `còn ${span([after(price[0]), after(price[1])])} ₫` : ''}</small>
                    <Tool
                      label="Bỏ mức này"
                      icon={<Bin />}
                      onClick={() => {
                        gone('Đã bỏ một mức giá sỉ', tier.id);
                        set({ tiers: draft.tiers.filter((one) => one !== tier) });
                      }}
                    />
                    <Below id={`${tier.id}.from`} />
                    <Below id={`${tier.id}.off`} />
                  </div>
                );
              })}
              <Add
                label="Thêm mức giá sỉ"
                onAdd={() => {
                  const id = newId();
                  set({ tiers: [...draft.tiers, { id, from: null, off: null }] });
                  return `${id}.from`;
                }}
              />
            </>,
            'Khách mua càng nhiều càng rẻ. Mức áp dụng cho mọi phiên bản, tính theo đơn vị nhỏ nhất.',
          )}

          {section(
            'nhap',
            <>
              <div className="h-o2">
                <Field
                  id="low"
                  label="Báo khi còn"
                  tip="Tồn xuống tới mức này thì món đó vào mục Cần nhập. Tính tổng mọi phiên bản."
                >
                  <Num id="low" unit={unit} value={draft.low} onChange={(low) => set({ low })} />
                </Field>
                <Field
                  id="high"
                  label="Nhiều nhất"
                  tip="Nhập quá mức này thì bảng nhắc, để khỏi đọng vốn hoặc chật kho. Để trống thì không giới hạn."
                >
                  <Num id="high" unit={unit} value={draft.high} onChange={(high) => set({ high })} />
                </Field>
              </div>
              <Suppliers
                draft={draft}
                set={set}
                gone={gone}
                unit={unit}
                open={cards}
                onToggle={(id) => setCards(toggle(id))}
                names={unique(all.flatMap((one) => one.suppliers.map((supplier) => supplier.name)))}
              />
            </>,
          )}

          {section(
            'khac',
            <>
              <div className="h-o2">
                <Field id="brand" label="Thương hiệu">
                  <Suggest
                    id="brand"
                    value={draft.brand}
                    onChange={(brand) => set({ brand })}
                    options={unique(all.map((one) => one.brand))}
                  />
                </Field>
                <Field id="shelf" label="Vị trí trong tiệm">
                  <Suggest
                    id="shelf"
                    value={draft.shelf}
                    onChange={(shelf) => set({ shelf })}
                    options={unique(all.map((one) => one.shelf))}
                    placeholder="Kệ, ngăn hoặc kho"
                  />
                </Field>
                <Field id="weight" label={`Khối lượng 1 ${unit}`} tip="Dùng để tính phí gửi hàng.">
                  <Num id="weight" unit="g" value={draft.weight} onChange={(weight) => set({ weight })} />
                </Field>
                <Field
                  id="tax"
                  label="Nhóm thuế"
                  tip="Tỷ lệ tính trên doanh thu, dành cho hộ kinh doanh. Doanh thu cả năm dưới ngưỡng chịu thuế thì không phải nộp."
                  hint={`Bán 100.000 ₫ thì ${num(TAX[draft.tax].vat * 1000)} ₫ GTGT, ${num(TAX[draft.tax].income * 1000)} ₫ TNCN`}
                >
                  <select
                    id="tax"
                    className="hop-chu"
                    value={draft.tax}
                    onChange={(event) => isTax(event.target.value) && set({ tax: event.target.value })}
                  >
                    {Object.entries(TAX).map(([id, one]) => (
                      <option key={id} value={id}>
                        {one.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field id="note" label="Ghi chú">
                <textarea
                  id="note"
                  className="hop-chu"
                  rows={2}
                  value={draft.note}
                  onChange={(event) => set({ note: event.target.value })}
                />
              </Field>
              <div className="h-ban">
                <Segmented
                  name="ban"
                  label="Trạng thái bán"
                  options={[
                    { value: 'ban', label: 'Đang bán' },
                    { value: 'ngung', label: 'Ngừng bán' },
                  ]}
                  value={draft.selling ? 'ban' : 'ngung'}
                  onChange={(next) => set({ selling: next === 'ban' })}
                />
              </div>
            </>,
          )}
        </div>

        <footer>
          <button type="button" className="nut nut--trong" onClick={onClose}>
            Đóng
          </button>
          {adding && (
            <button type="button" className="nut" onClick={() => save({ more: true })}>
              Lưu và thêm tiếp
            </button>
          )}
          <button type="submit" className="nut nut--den">
            Lưu
            <kbd>{SAVE_KEYS}</kbd>
          </button>
        </footer>
      </form>

      {clash && (
        <Dialog
          title={clash === 'gone' ? 'Món này đã bị xóa ở chỗ khác' : 'Món này vừa được sửa ở chỗ khác'}
          onClose={() => setClash(null)}
        >
          <p>
            {clash === 'gone'
              ? 'Phiếu của bạn vẫn còn nguyên. Lưu lại thì món này có mặt trong danh sách như cũ.'
              : `Bản kia lưu ${lower(ago(clash.updated))}. Ghi đè thì bản đó mất, còn lấy bản mới thì những gì bạn vừa gõ sẽ mất.`}
          </p>
          <div className="hop__nut">
            {clash === 'gone' ? (
              <button type="button" className="nut" onClick={() => setClash(null)}>
                Để xem lại
              </button>
            ) : (
              <button type="button" className="nut" onClick={() => reset(clash)}>
                Lấy bản mới
              </button>
            )}
            <button type="button" className="nut nut--den" onClick={() => save({ over: true })}>
              {clash === 'gone' ? 'Lưu lại món này' : 'Ghi đè'}
            </button>
          </div>
        </Dialog>
      )}
    </FormContext>
  );
}

/** Nút thêm một dòng, thêm xong thì con trỏ nhảy vào ô đầu của dòng mới. */
function Add({ label, onAdd }: { label: string; onAdd: () => string }) {
  return (
    <button
      type="button"
      className="h-chu"
      onClick={() => {
        // Phải nằm trong chính cú chạm thì iPhone mới bật bàn phím
        const id = flushSync(onAdd);
        document.getElementById(id)?.focus();
      }}
    >
      <Plus />
      {label}
    </button>
  );
}

function PictureBox({ image, onChange }: { image: string; onChange: (image: string) => void }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': [] },
    multiple: false,
    onDrop: ([file]) => {
      if (!file) {
        toast.error('Chỉ nhận tệp ảnh');
        return;
      }
      shrink(file).then(onChange, () => toast.error('Không mở được ảnh này. Thử ảnh JPG hoặc PNG.'));
    },
  });
  return (
    <div className="h-anh">
      <div
        {...getRootProps({ role: 'button', 'aria-label': image ? 'Đổi ảnh' : 'Thêm ảnh' })}
        data-keo={isDragActive || undefined}
        data-co={image ? true : undefined}
      >
        <input {...getInputProps()} />
        {image ? <Picture image={image} /> : <Photo />}
        <span>{isDragActive ? 'Thả vào đây' : image ? 'Đổi ảnh' : 'Thêm ảnh'}</span>
      </div>
      {image && <Tool label="Bỏ ảnh" className="h-anh__bo" icon={<Close />} onClick={() => onChange('')} />}
    </div>
  );
}

type PartProps = {
  draft: Draft;
  set: (change: Partial<Draft>) => void;
  gone: (message: string, id: string, back?: boolean) => void;
};

function Units({ draft, set, gone }: PartProps) {
  const { units, tiers } = draft;
  const price = rangeOf(draft.variants, 'price');
  const base = units[0]!;
  const edit = (id: string, part: Partial<(typeof units)[number]>) =>
    set({ units: units.map((one) => (one.id === id ? { ...one, ...part } : one)) });
  return (
    <>
      <div className="h-dv h-dv--goc">
        <span>Nhỏ nhất là</span>
        <Suggest
          id={`${base.id}.name`}
          label="Đơn vị nhỏ nhất"
          value={base.name}
          onChange={(name) => edit(base.id, { name })}
          options={UNITS}
        />
        <Below id={`${base.id}.name`} />
      </div>
      {units.slice(1).map((unit, i) => {
        const before = units[i]!;
        const size = sizeOf(units, i + 1);
        const off = size ? offAt(tiers, size) : 0;
        const whole = (one: number) => Math.round(one * (size ?? 0) * (1 - off / 100));
        return (
          <div key={unit.id} className="h-dv">
            <span>1</span>
            <Suggest
              id={`${unit.id}.name`}
              label="Tên đơn vị lớn hơn"
              placeholder="Thùng"
              value={unit.name}
              onChange={(name) => edit(unit.id, { name })}
              options={UNITS.filter((name) => !units.some((one) => one !== unit && same(one.name, name)))}
            />
            <span>=</span>
            <Num
              id={`${unit.id}.times`}
              label={`Bằng mấy ${lower(before.name)}`}
              unit={lower(before.name)}
              whole
              value={unit.times}
              onChange={(times) => edit(unit.id, { times })}
            />
            <Tool
              label={`Bỏ ${unit.name || 'đơn vị này'}`}
              icon={<Bin />}
              onClick={() => {
                gone(`Đã bỏ ${lower(unit.name) || 'một đơn vị'}`, unit.id);
                set({ units: dropUnit(units, i + 1) });
              }}
            />
            <Below id={`${unit.id}.name`} />
            <Below id={`${unit.id}.times`} />
            {size && size > 1 && (
              <small>
                {i > 0 && `Bằng ${num(size)} ${lower(base.name)}. `}
                {price && `Bán cả ${lower(unit.name) || 'đơn vị'} ${span([whole(price[0]), whole(price[1])])} ₫`}
                {price && off > 0 && `, đã giảm ${num(off)}% theo giá sỉ`}
              </small>
            )}
          </div>
        );
      })}
      {units.length < 4 && (
        <Add
          label="Thêm đơn vị lớn hơn"
          onAdd={() => {
            const id = newId();
            set({ units: [...units, { id, name: '', times: null }] });
            return `${id}.name`;
          }}
        />
      )}
    </>
  );
}

type SupplierProps = PartProps & { unit: string; open: string[]; onToggle: (id: string) => void; names: string[] };

function Suppliers({ draft, set, gone, unit, open, onToggle, names }: SupplierProps) {
  const { suppliers } = draft;
  const edit = (id: string, part: Partial<Supplier<number | null>>) =>
    set({ suppliers: suppliers.map((one) => (one.id === id ? { ...one, ...part } : one)) });
  return (
    <div className="h-ncc">
      <h4>
        Nhà cung cấp
        <Tip about="Nhà cung cấp">Nguồn chính đứng đầu, là nơi gọi trước khi hết hàng. Các nguồn sau để dự phòng.</Tip>
      </h4>
      {suppliers.length > 0 && (
        <ul>
          {suppliers.map((one, i) => {
            const shown = open.includes(one.id);
            const id = (field: string) => `${one.id}.${field}`;
            return (
              <li key={one.id} data-mo={shown || undefined}>
                <div className="h-ncc__dau">
                  <button type="button" aria-expanded={shown} aria-controls={`ncc-${one.id}`} onClick={() => onToggle(one.id)}>
                    <Chevron />
                    <b>{one.name || 'Nguồn mới'}</b>
                    <span>
                      {i === 0
                        ? 'Nguồn chính'
                        : [has(one.days) && `giao ${num(one.days)} ngày`, has(one.least) && `từ ${num(one.least)} ${unit}`]
                            .filter(Boolean)
                            .join(', ')}
                    </span>
                  </button>
                  {i > 0 && (
                    <Tool
                      label="Đặt làm nguồn chính"
                      icon={<Star />}
                      onClick={() => {
                        keepFocus(true);
                        set({ suppliers: [one, ...suppliers.filter((other) => other !== one)] });
                      }}
                    />
                  )}
                  <Tool
                    label={`Bỏ ${one.name || 'nguồn này'}`}
                    icon={<Bin />}
                    onClick={() => {
                      gone(`Đã bỏ ${one.name || 'một nguồn'}`, one.id);
                      set({ suppliers: suppliers.filter((other) => other !== one) });
                    }}
                  />
                </div>
                <Fold open={shown} id={`ncc-${one.id}`}>
                  <Field id={id('name')} label="Tên">
                    <Suggest id={id('name')} value={one.name} onChange={(name) => edit(one.id, { name })} options={names} />
                  </Field>
                  <div className="h-o2">
                    <Field id={id('days')} label="Giao trong">
                      <Num id={id('days')} unit="ngày" whole value={one.days} onChange={(days) => edit(one.id, { days })} />
                    </Field>
                    <Field id={id('least')} label="Đặt ít nhất">
                      <Num id={id('least')} unit={unit} value={one.least} onChange={(least) => edit(one.id, { least })} />
                    </Field>
                  </div>
                  <Field id={id('note')} label="Ghi chú">
                    <Text id={id('note')} value={one.note} onChange={(note) => edit(one.id, { note })} />
                  </Field>
                </Fold>
              </li>
            );
          })}
        </ul>
      )}
      <Add
        label={suppliers.length ? 'Thêm nguồn dự phòng' : 'Thêm nhà cung cấp'}
        onAdd={() => {
          const id = newId();
          set({ suppliers: [...suppliers, { id, name: '', days: null, least: null, note: '' }] });
          onToggle(id);
          return `${id}.name`;
        }}
      />
    </div>
  );
}

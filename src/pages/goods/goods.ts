/*
 * Dữ liệu hàng hóa và mọi phép tính trên đó.
 * N là kiểu của ô số: hàng đã lưu thì luôn là số, phiếu đang nhập thì có thể còn trống.
 */

export type Unit<N = number> = {
  id: string;
  name: string;
  /** Bằng mấy lần đơn vị ngay phía trên. Đơn vị đầu tiên luôn là 1. */
  times: N;
};
export type Value = { id: string; label: string };
export type Option = {
  id: string;
  name: string;
  values: Value[];
  /** Chữ đang gõ dở trong ô giá trị, chưa thành giá trị nào. Hàng đã lưu thì không có. */
  typing?: string;
};
export type Variant<N = number> = {
  /** Mã các giá trị thuộc tính, nối bằng dấu chấm. Hàng không có thuộc tính thì là chuỗi rỗng. */
  key: string;
  barcode: string;
  price: N;
  cost: N | null;
  stock: N;
};
export type Tier<N = number> = { id: string; from: N; off: N };
export type Supplier<N = number> = { id: string; name: string; days: N | null; least: N | null; note: string };
export type Tax = keyof typeof TAX;

export type Goods<N = number> = {
  id: string;
  code: string;
  name: string;
  group: string;
  brand: string;
  /** Tên ảnh mẫu, hoặc ảnh người dùng chọn đã thu nhỏ. */
  image: string;
  selling: boolean;
  /** Đơn vị đầu là đơn vị nhỏ nhất. Giá và tồn đều tính theo đơn vị này. */
  units: Unit<N>[];
  options: Option[];
  /** Luôn có ít nhất một phiên bản. */
  variants: Variant<N>[];
  tiers: Tier<N>[];
  low: N | null;
  high: N | null;
  /** Nhà cung cấp đầu tiên là nguồn chính. */
  suppliers: Supplier<N>[];
  shelf: string;
  /** Gram cho mỗi đơn vị nhỏ nhất. */
  weight: N | null;
  tax: Tax;
  note: string;
  updated: number;
  version: number;
};
export type Draft = Goods<number | null>;

/** Tỷ lệ thuế tính trên doanh thu của hộ kinh doanh, áp dụng từ 2026. */
export const TAX = {
  ban: { name: 'Bán hàng hóa', vat: 1, income: 0.5 },
  lam: { name: 'Sản xuất, dịch vụ gắn với hàng', vat: 3, income: 1.5 },
  dichVu: { name: 'Dịch vụ', vat: 5, income: 2 },
  khac: { name: 'Hoạt động khác', vat: 2, income: 1 },
};
export const MOST_VARIANTS = 100;

export const newId = () => crypto.randomUUID().slice(0, 8);
export const fold = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D').toLowerCase().trim();
export const same = (a: string, b: string) => fold(a) === fold(b);

export const num = (value: number) => value.toLocaleString('vi-VN');
export const vnd = (value: number) => `${num(Math.round(value))}\u00a0₫`;
export const span = ([least, most]: [number, number]) => (least === most ? num(least) : `${num(least)} đến ${num(most)}`);

/** Có số thật. Ô trống là null, còn NaN là người dùng đã gõ mà máy không đọc được. */
export const has = (value: number | null | undefined): value is number => value != null && !Number.isNaN(value);

export const MOST = 99_999_999_999;
/** 1.200.000 hoặc 1,200,000, phần lẻ nếu có thì dùng dấu còn lại. */
const GROUPED = /^[1-9]\d{0,2}(?:(?:\.\d{3})+(?:,(\d+))?|(?:,\d{3})+(?:\.(\d+))?)$/;
const TIMES: Record<string, number> = { k: 1e3, ngan: 1e3, nghin: 1e3, tr: 1e6, trieu: 1e6, ty: 1e9, ti: 1e9 };

function readPlain(text: string) {
  const grouped = GROUPED.exec(text);
  if (!grouped) return /^\d+([.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
  const part = grouped[1] ?? grouped[2];
  const head = part ? text.slice(0, -part.length - 1) : text;
  return Number(`${head.replace(/\D/g, '')}.${part ?? 0}`);
}

/**
 * Đọc số theo cách người Việt hay gõ: 85.000, 85k, 1tr2, 1tr200k, 1,5 triệu.
 * Không chắc thì trả về NaN để ô đó báo lỗi, không bao giờ đoán bừa ra một số khác.
 */
export function readNumber(text: string, whole = false): number | null {
  const plain = fold(text).replace(/\s|(vnd|dong|d|₫)$/g, '');
  if (!plain) return null;
  const short = /^([\d.,]+)(k|ngan|nghin|trieu|tr|ty|ti)(?:(\d+)(k|ngan|nghin|trieu|tr)?)?$/.exec(plain);
  let value = readPlain(plain);
  if (short) {
    const [, head = '', word = '', tail, small] = short;
    const times = TIMES[word]!;
    // 1tr2 là 1,2 triệu, còn 1tr200k là 1 triệu cộng 200 nghìn
    const rest = !tail ? 0 : small ? Number(tail) * TIMES[small]! : Number(`0.${tail}`) * times;
    value = rest < times ? Math.round((readPlain(head) * times + rest) * 1000) / 1000 : NaN;
  } else if (whole && /[.,]/.test(plain) && !GROUPED.test(plain)) {
    // 85.00 có thể là 85 đồng, cũng có thể là 85.000 gõ thiếu
    value = NaN;
  }
  return value <= MOST && !(whole && !Number.isInteger(value)) ? value : NaN;
}

const combos = (options: Option[]) =>
  options.reduce<Value[][]>(
    (rows, option) => (option.values.length ? rows.flatMap((row) => option.values.map((one) => [...row, one])) : rows),
    [[]],
  );
export const countVariants = (options: Option[]) => combos(options).length;
export const labelOf = (key: string, options: Option[]) => {
  const ids = key.split('.');
  return options.flatMap((option) => option.values.filter((one) => ids.includes(one.id)).map((one) => one.label));
};

/**
 * Đổi thuộc tính mà không làm mất số đã nhập.
 * Tách một phiên bản ra nhiều thì tồn dồn vào cái đầu, gộp nhiều cái lại thì tồn cộng dồn.
 */
export function reshape(variants: Variant<number | null>[], options: Option[]): Variant<number | null>[] {
  const split = new Set<string>();
  return combos(options).map((values) => {
    const ids = values.map((one) => one.id);
    const key = ids.join('.');
    const kept = variants.find((one) => one.key === key);
    if (kept) return kept;
    const parts = variants.map((one) => ({ one, ids: one.key ? one.key.split('.') : [] }));
    const merged = parts.filter((part) => ids.every((id) => part.ids.includes(id)));
    if (merged.length) {
      const [first] = merged;
      const stock = merged.reduce((sum, part) => sum + (part.one.stock || 0), 0);
      return { ...first!.one, key, stock, barcode: merged.length === 1 ? first!.one.barcode : '' };
    }
    const shared = (part: { ids: string[] }) => part.ids.filter((id) => ids.includes(id)).length;
    const near = parts.reduce((best, part) => (shared(part) > shared(best) ? part : best));
    const whole = near.ids.every((id) => ids.includes(id)) && !split.has(near.one.key);
    if (whole) split.add(near.one.key);
    return whole ? { ...near.one, key } : { ...near.one, key, stock: 0, barcode: '' };
  });
}

/** Biến chữ đang gõ dở thành giá trị. Vượt quá số phiên bản cho phép thì để nguyên, ô đó sẽ báo lỗi. */
export function settle(draft: Draft): Draft {
  if (!draft.options.some((one) => one.typing?.trim())) return draft;
  const options = draft.options.map(({ typing = '', ...option }) => {
    const labels = typing
      .split(/[,;\n]/)
      .map((one) => one.trim())
      .filter((one, i, all) => one && all.findIndex((other) => same(other, one)) === i)
      .filter((one) => !option.values.some((value) => same(value.label, one)));
    return { ...option, values: [...option.values, ...labels.map((label) => ({ id: newId(), label }))] };
  });
  if (countVariants(options) > MOST_VARIANTS) return draft;
  return { ...draft, options, variants: reshape(draft.variants, options) };
}

const putIn = <T extends { id: string }>(now: T[], before: T[], id: string) => {
  const at = before.findIndex((one) => one.id === id);
  if (at < 0 || now.some((one) => one.id === id)) return now;
  return [...now.slice(0, at), before[at]!, ...now.slice(at)];
};

/** Hoàn tác việc bỏ một thứ trong phiếu. Những gì gõ sau lúc bỏ vẫn giữ nguyên. */
export function bringBack(now: Draft, before: Draft, id: string): Draft {
  const next = {
    ...now,
    tiers: putIn(now.tiers, before.tiers, id),
    suppliers: putIn(now.suppliers, before.suppliers, id),
    units: putIn(now.units, before.units, id),
  };
  // Lúc bỏ một đơn vị ở giữa, đơn vị kế tiếp đã nhận phần của nó. Trả lại, trừ khi số đó vừa được gõ khác.
  const at = before.units.findIndex((one) => one.id === id);
  const after = before.units[at + 1];
  if (at > 0 && after)
    next.units = next.units.map((one) =>
      one.id === after.id && one.times === dropUnit(before.units, at)[at]?.times ? { ...one, times: after.times } : one,
    );

  const values = before.options.some((one) => one.id === id || one.values.some((value) => value.id === id));
  if (!values) return next;
  const options = putIn(
    now.options.map((one) => ({
      ...one,
      values: putIn(one.values, before.options.find((old) => old.id === one.id)?.values ?? [], id),
    })),
    before.options,
    id,
  );
  if (countVariants(options) > MOST_VARIANTS) return now;
  const missing = before.variants.filter((old) => !now.variants.some((one) => one.key === old.key));
  return { ...next, options, variants: reshape([...now.variants, ...missing], options) };
}

const text = (value: unknown) => JSON.stringify(value, (_, one) => (Number.isNaN(one) ? 'NaN' : one));
export const alike = (a: unknown, b: unknown) => text(a) === text(b);

/**
 * Món này vừa đổi ở chỗ khác trong lúc phiếu đang mở. Chỗ nào phiếu chưa đụng tới thì lấy bản mới.
 * Hai bên cùng sửa một chỗ thì trả về null, để người dùng tự chọn.
 */
export function merge(base: Draft, mine: Draft, theirs: Draft): Draft | null {
  const parts = [
    ['options', 'variants'],
    ...Object.keys(theirs).filter((one) => !['options', 'variants', 'updated', 'version'].includes(one)).map((one) => [one]),
  ] as (keyof Draft)[][];
  const of = (from: Draft, part: (keyof Draft)[]) => part.map((one) => from[one]);
  const next: Record<string, unknown> = { ...theirs };
  for (const part of parts) {
    const old = of(base, part);
    if (alike(old, of(mine, part))) continue;
    if (!alike(old, of(theirs, part)) && !alike(of(mine, part), of(theirs, part))) return null;
    for (const one of part) next[one] = mine[one];
  }
  return next as Draft;
}

/** Bỏ một đơn vị ở giữa thì đơn vị kế tiếp vẫn phải giữ đúng số lượng. */
export const dropUnit = (units: Unit<number | null>[], index: number) =>
  units.flatMap((unit, i) => {
    if (i === index) return [];
    const gone = units[index]?.times;
    return [i === index + 1 && gone && unit.times ? { ...unit, times: unit.times * gone } : unit];
  });

/** Một đơn vị bằng bao nhiêu đơn vị nhỏ nhất. Còn thiếu số thì trả về null. */
export const sizeOf = (units: Unit<number | null>[], index: number) =>
  units.slice(1, index + 1).reduce<number | null>((size, unit) => (size && unit.times ? size * unit.times : null), 1);
export const offAt = (tiers: Tier<number | null>[], count: number) =>
  Math.max(0, ...tiers.map((tier) => (tier.from && tier.off && tier.from <= count ? tier.off : 0)));

export function rangeOf(variants: Variant<number | null>[], field: 'price' | 'cost'): [number, number] | null {
  const all = variants.map((one) => one[field]).filter(has);
  return all.length ? [Math.min(...all), Math.max(...all)] : null;
}
export const stockOf = (goods: Draft) => goods.variants.reduce((sum, one) => sum + (one.stock || 0), 0);
export const worthOf = (goods: Goods) => goods.variants.reduce((sum, one) => sum + one.stock * (one.cost ?? 0), 0);

export type StockState = 'het' | 'thap' | 'cao' | 'du';
export function stockState(goods: Goods): StockState {
  const stock = stockOf(goods);
  if (stock === 0) return 'het';
  if (goods.low !== null && stock <= goods.low) return 'thap';
  return goods.high !== null && stock > goods.high ? 'cao' : 'du';
}
/** Hàng ngừng bán thì hết cũng không cần nhập. */
export const needsStock = (goods: Goods) => goods.selling && ['het', 'thap'].includes(stockState(goods));

export const nextCode = (all: Goods[]) =>
  `SP${String(Math.max(0, ...all.map((one) => Number(/^SP(\d+)$/i.exec(one.code)?.[1] ?? 0))) + 1).padStart(4, '0')}`;

export const emptyDraft = (): Draft => ({
  id: newId(),
  code: '',
  name: '',
  group: '',
  brand: '',
  image: '',
  selling: true,
  units: [{ id: newId(), name: 'Cái', times: 1 }],
  options: [],
  variants: [{ key: '', barcode: '', price: null, cost: null, stock: 0 }],
  tiers: [],
  low: null,
  high: null,
  suppliers: [],
  shelf: '',
  weight: null,
  tax: 'ban',
  note: '',
  updated: 0,
  version: 0,
});

/** Bản sao thì tên khác, còn mã, mã vạch và tồn phải nhập lại. */
export const copyOf = (goods: Goods): Draft => ({
  ...goods,
  id: newId(),
  code: '',
  name: `${goods.name} (bản sao)`,
  variants: goods.variants.map((one) => ({ ...one, barcode: '', stock: 0 })),
  version: 0,
});

/* Kiểm phiếu */

/** Theo đúng thứ tự trên phiếu, để ô sai đầu tiên cũng là ô nằm trên cùng. */
export const SECTIONS = ['chinh', 'gia', 'donVi', 'si', 'nhap', 'khac'] as const;
export type SectionId = (typeof SECTIONS)[number];
export type Issue = {
  /** Trùng với id của ô nhập. */
  path: string;
  text: string;
  section: SectionId;
  /** Nhóm hoặc thẻ con phải mở ra mới thấy ô. */
  inside?: string;
};

const badBarcode = (code: string) => {
  if (!/^\d+$/.test(code)) return 'Mã vạch chỉ gồm chữ số';
  if (code.length !== 13) return code.length < 8 ? 'Mã vạch cần ít nhất 8 số' : null;
  const sum = [...code].slice(0, 12).reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(code[12]) ? null : 'Sai số kiểm tra, xem lại số cuối';
};

export function check(draft: Draft, all: Goods[]): Issue[] {
  const issues: Issue[] = [];
  const add = (section: SectionId, path: string, text: string | false | null | undefined, inside?: string) => {
    if (text && !issues.some((one) => one.path === path)) issues.push({ section, path, text, inside });
  };
  const others = all.filter((one) => one.id !== draft.id);
  const odd = (value: number | null, whole = false) => Number.isNaN(value) && (whole ? 'Gõ số tròn, như 12' : 'Gõ số, như 12 hoặc 2,5');
  const oddMoney = (value: number | null) => Number.isNaN(value) && 'Chưa đọc được giá này. Gõ như 85.000 hoặc 85k';

  add('chinh', 'name', !draft.name.trim() && 'Nhập tên hàng');
  add('chinh', 'group', !draft.group.trim() && 'Chọn hoặc gõ tên nhóm');
  const twin = draft.code.trim() && others.find((one) => same(one.code, draft.code));
  add('chinh', 'code', twin && `Mã này đang dùng cho ${twin.name}`);

  draft.units.forEach((unit, i) => {
    add('donVi', `${unit.id}.name`, !unit.name.trim() && 'Nhập tên đơn vị');
    add('donVi', `${unit.id}.name`, draft.units.slice(0, i).some((one) => same(one.name, unit.name)) && 'Trùng đơn vị ở trên');
    add('donVi', `${unit.id}.times`, odd(unit.times, true));
    add('donVi', `${unit.id}.times`, i > 0 && (unit.times ?? 0) < 2 && 'Từ 2 trở lên');
  });

  draft.options.forEach((option, i) => {
    add('gia', `${option.id}.name`, !option.name.trim() && 'Nhập tên thuộc tính');
    add('gia', `${option.id}.name`, draft.options.slice(0, i).some((one) => same(one.name, option.name)) && 'Trùng thuộc tính ở trên');
    add('gia', `${option.id}.values`, option.typing?.trim() && `Mỗi món có nhiều nhất ${MOST_VARIANTS} phiên bản`);
    add('gia', `${option.id}.values`, !option.values.length && 'Thêm ít nhất một giá trị');
  });
  const used = new Map(others.flatMap((one) => one.variants.map((variant) => [variant.barcode, one.name] as const)));
  for (const one of draft.variants) {
    const inside = groupOf(one.key, draft.options);
    add('gia', `${one.key}:price`, oddMoney(one.price), inside);
    add('gia', `${one.key}:price`, !one.price && 'Nhập giá bán', inside);
    add('gia', `${one.key}:cost`, oddMoney(one.cost), inside);
    add('gia', `${one.key}:stock`, odd(one.stock), inside);
    if (one.barcode) {
      add('gia', `${one.key}:barcode`, badBarcode(one.barcode), inside);
      const owner = used.get(one.barcode);
      add('gia', `${one.key}:barcode`, owner && `Đang dùng cho ${owner}`, inside);
      used.set(one.barcode, 'phiên bản khác');
    }
  }

  draft.tiers.forEach((tier, i) => {
    add('si', `${tier.id}.from`, odd(tier.from));
    add('si', `${tier.id}.from`, (tier.from ?? 0) < 2 && 'Từ 2 trở lên');
    add('si', `${tier.id}.from`, draft.tiers.slice(0, i).some((one) => one.from === tier.from) && 'Trùng mức ở trên');
    add('si', `${tier.id}.off`, odd(tier.off));
    add('si', `${tier.id}.off`, !(tier.off && tier.off >= 1 && tier.off <= 99) && 'Từ 1 đến 99');
    const better = draft.tiers.find((one) => one.from && tier.from && one.from < tier.from && (one.off ?? 0) > (tier.off ?? 0));
    add('si', `${tier.id}.off`, better && `Mua từ ${num(better.from ?? 0)} đã giảm ${num(better.off ?? 0)}%, mức này phải giảm nhiều hơn`);
  });

  add('nhap', 'low', odd(draft.low));
  add('nhap', 'high', odd(draft.high));
  add('nhap', 'high', draft.low !== null && draft.high !== null && draft.high <= draft.low && 'Phải lớn hơn mức thấp nhất');
  draft.suppliers.forEach((supplier, i) => {
    add('nhap', `${supplier.id}.name`, !supplier.name.trim() && 'Nhập tên nhà cung cấp', supplier.id);
    add('nhap', `${supplier.id}.name`, draft.suppliers.slice(0, i).some((one) => same(one.name, supplier.name)) && 'Đã có ở trên', supplier.id);
    add('nhap', `${supplier.id}.days`, odd(supplier.days, true), supplier.id);
    add('nhap', `${supplier.id}.least`, odd(supplier.least), supplier.id);
  });
  add('khac', 'weight', odd(draft.weight));
  return issues.sort((a, b) => SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section));
}

/** Bảng phiên bản gom theo thuộc tính đầu tiên khi có từ hai thuộc tính. */
export const groupOf = (key: string, options: Option[]) =>
  options.filter((one) => one.values.length).length > 1 ? key.split('.')[0]! : 'tat-ca';

/** Chỉ gọi khi check() không còn lỗi, nên các ô bắt buộc đều đã có số. */
export function finish(draft: Draft, all: Goods[]): Goods {
  const trim = (text: string) => text.trim().replace(/\s+/g, ' ');
  return {
    ...draft,
    code: draft.code.trim() || nextCode(all),
    name: trim(draft.name),
    group: trim(draft.group),
    brand: trim(draft.brand),
    shelf: trim(draft.shelf),
    note: draft.note.trim(),
    units: draft.units.map((unit) => ({ ...unit, name: trim(unit.name), times: unit.times ?? 1 })),
    options: draft.options.map(({ id, name, values }) => ({ id, name: trim(name), values })),
    variants: draft.variants.map((one) => ({ ...one, price: one.price ?? 0, stock: one.stock ?? 0 })),
    tiers: draft.tiers
      .map((tier) => ({ ...tier, from: tier.from ?? 0, off: tier.off ?? 0 }))
      .sort((a, b) => a.from - b.from),
    suppliers: draft.suppliers.map((supplier) => ({ ...supplier, name: trim(supplier.name) })),
  };
}

/** Lời nhắc cạnh số tồn. Màn hình hẹp thì nói dài hơn, vì ở đó không có cột nào để so. */
export function stockNote(goods: Goods, long = false) {
  const urgent = needsStock(goods);
  const text = {
    het: goods.selling ? 'Hết hàng' : '',
    thap: goods.selling ? `${long ? 'Sắp hết, báo' : 'Báo'} khi còn ${num(goods.low ?? 0)}` : '',
    cao: `Quá mức ${num(goods.high ?? 0)}`,
    du: '',
  }[stockState(goods)];
  return { urgent, text };
}

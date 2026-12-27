import { type Goods, type Supplier, type Tax } from './goods';

/* Một tiệm giấy ở phố Hàng Mã. Tên hãng và nhà cung cấp đều là tên đặt ra. */

type Row = [price: number, cost: number, stock: number];
type Seed = {
  name: string;
  group: string;
  brand?: string;
  image: string;
  /** Đơn vị nhỏ nhất đứng đầu, ví dụ 'Ram', 'Thùng 5'. */
  units: string[];
  options?: Record<string, string[]>;
  rows: Row[];
  tiers?: [from: number, off: number][];
  low?: number;
  high?: number;
  from?: (keyof typeof SUPPLIERS)[];
  shelf?: string;
  weight?: number;
  tax?: Tax;
  note?: string;
  off?: boolean;
  /** Sửa lần cuối cách đây mấy giờ. */
  ago: number;
};

const SUPPLIERS = {
  buoi: { name: 'Xưởng giấy Bưởi', days: 3, least: 10, note: '' },
  phong: { name: 'Giấy Phong Phú', days: 2, least: 5, note: 'Giao buổi sáng, trước 10 giờ' },
  dongCao: { name: 'Làng dó Đống Cao', days: 14, least: 100, note: 'Mùa mưa phơi lâu hơn, đặt sớm một tuần' },
  minhTam: { name: 'Văn phòng phẩm Minh Tâm', days: 1, least: null, note: '' },
  thuanAn: { name: 'Bao bì Thuận An', days: 5, least: 50, note: 'In logo thì cộng thêm 3 ngày' },
  hoaMai: { name: 'Xưởng in Hoa Mai', days: 7, least: 200, note: '' },
} satisfies Record<string, Omit<Supplier, 'id'>>;

const SEEDS: Seed[] = [
  { name: 'Giấy in văn phòng', group: 'Giấy in', brand: 'Mây', image: 'ram-giay', units: ['Ram', 'Thùng 5'], options: { Khổ: ['A4', 'A3'], 'Định lượng': ['70 gsm', '80 gsm'] }, rows: [[78000, 64000, 142], [89000, 73000, 96], [156000, 128000, 24], [178000, 147000, 18]], tiers: [[5, 3], [20, 8]], low: 60, high: 500, from: ['buoi', 'phong'], shelf: 'A1', weight: 2500, ago: 2 },
  { name: 'Vở ô ly 96 trang', group: 'Vở, sổ', brand: 'Hoa Cau', image: 'vo-o-ly', units: ['Quyển', 'Lốc 10', 'Thùng 20'], options: { Bìa: ['Xanh lá', 'Xanh dương', 'Hồng'] }, rows: [[9000, 6200, 420], [9000, 6200, 385], [9000, 6200, 60]], tiers: [[10, 5], [200, 12]], low: 200, from: ['minhTam'], shelf: 'B2', weight: 140, ago: 5 },
  { name: 'Giấy dó thủ công', group: 'Giấy mỹ thuật', brand: 'Đống Cao', image: 'giay-do', units: ['Tờ', 'Tập 50'], options: { Khổ: ['60 × 80 cm', '40 × 60 cm'], Màu: ['Mộc', 'Trắng', 'Nâu củ nâu'] }, rows: [[38000, 24000, 120], [42000, 27000, 80], [48000, 31000, 0], [22000, 13500, 210], [25000, 15000, 164], [29000, 18000, 35]], tiers: [[50, 10]], low: 100, from: ['dongCao'], shelf: 'C1', weight: 18, tax: 'lam', note: 'Cất nằm, tránh nắng. Khách hay hỏi giấy để in khắc gỗ.', ago: 26 },
  { name: 'Bao lì xì đỏ trơn', group: 'Bao bì', image: 'li-xi', units: ['Cái', 'Xấp 10', 'Hộp 50'], rows: [[2000, 900, 340]], tiers: [[100, 15], [1000, 30]], low: 2000, high: 20000, from: ['hoaMai', 'thuanAn'], shelf: 'D1', note: 'Tết 2027 rơi vào ngày 6/2, nhập trước 10/1.', ago: 1 },
  { name: 'Giấy kraft cuộn', group: 'Giấy gói', brand: 'Mây', image: 'kraft', units: ['Cuộn', 'Bó 6'], options: { 'Khổ rộng': ['60 cm', '80 cm', '120 cm'] }, rows: [[65000, 46000, 32], [85000, 61000, 27], [125000, 92000, 9]], tiers: [[6, 5]], low: 30, from: ['phong'], shelf: 'E1', weight: 1800, ago: 49 },
  { name: 'Giấy nhớ vàng 76 mm', group: 'Giấy nhớ, nhãn', brand: 'Hoa Cau', image: 'giay-nho', units: ['Tập', 'Lốc 12'], rows: [[12000, 7500, 264]], tiers: [[12, 8]], low: 60, from: ['minhTam'], shelf: 'B4', weight: 60, ago: 73 },
  { name: 'Giấy in bill nhiệt K80', group: 'Giấy in', image: 'giay-bill', units: ['Cuộn', 'Thùng 50'], options: { 'Đường kính': ['45 mm', '80 mm'] }, rows: [[7500, 5200, 34], [18000, 13000, 12]], tiers: [[50, 10], [200, 18]], low: 150, from: ['phong', 'minhTam'], shelf: 'A3', weight: 95, ago: 8 },
  { name: 'Sổ lò xo A5', group: 'Vở, sổ', brand: 'Hoa Cau', image: 'so-lo-xo', units: ['Quyển'], options: { Ruột: ['Kẻ ngang', 'Chấm', 'Trơn'] }, rows: [[32000, 21000, 48], [34000, 22500, 52], [32000, 21000, 17]], low: 30, from: ['minhTam'], shelf: 'B3', weight: 210, ago: 97 },
  { name: 'Bìa màu 180 gsm', group: 'Giấy mỹ thuật', brand: 'Mây', image: 'bia-mau', units: ['Tờ', 'Tập 100'], options: { Khổ: ['A4', 'A3'], Màu: ['Đỏ', 'Vàng', 'Xanh lá', 'Xanh dương'] }, rows: [[1500, 850, 900], [1500, 850, 1240], [1500, 850, 760], [1500, 850, 1105], [3000, 1700, 300], [3000, 1700, 420], [3000, 1700, 180], [3000, 1700, 95]], tiers: [[100, 12]], low: 1000, from: ['buoi'], shelf: 'C2', weight: 11, ago: 120 },
  { name: 'Phong bì trắng', group: 'Bao bì', brand: 'Mây', image: 'phong-bi', units: ['Cái', 'Xấp 100'], options: { Cỡ: ['12 × 22 cm', '16 × 23 cm', '25 × 34 cm'] }, rows: [[500, 260, 3200], [900, 480, 1800], [1800, 1050, 640]], tiers: [[100, 10], [1000, 20]], low: 1000, from: ['thuanAn'], shelf: 'D2', weight: 5, ago: 144 },
  { name: 'Giấy gấp origami 15 cm', group: 'Giấy mỹ thuật', brand: 'Hoa Cau', image: 'origami', units: ['Tập'], rows: [[25000, 15500, 74]], low: 20, from: ['minhTam'], shelf: 'C4', weight: 120, ago: 170 },
  { name: 'Giấy pơ-luya gói hoa', group: 'Giấy gói', image: 'po-luya', units: ['Tờ', 'Xấp 40'], options: { Màu: ['Hồng', 'Trắng', 'Be', 'Tím nhạt'] }, rows: [[1200, 600, 880], [1200, 600, 960], [1200, 600, 410], [1300, 680, 0]], tiers: [[40, 15]], low: 400, from: ['phong'], shelf: 'E2', weight: 4, ago: 31 },
  { name: 'Hóa đơn bán lẻ 2 liên', group: 'Sổ sách, biểu mẫu', brand: 'Hoa Mai', image: 'hoa-don', units: ['Quyển', 'Thùng 60'], options: { Khổ: ['A5', 'A4'] }, rows: [[16000, 10500, 122], [28000, 19000, 46]], tiers: [[10, 6]], low: 40, from: ['hoaMai'], shelf: 'F1', weight: 190, ago: 200 },
  { name: 'Túi giấy kraft quai xoắn', group: 'Bao bì', image: 'tui-giay', units: ['Cái', 'Bó 50'], options: { Cỡ: ['S', 'M', 'L'], Màu: ['Nâu', 'Trắng'] }, rows: [[2800, 1700, 450], [3200, 2000, 300], [3600, 2300, 520], [4100, 2600, 240], [4800, 3100, 150], [5400, 3500, 80]], tiers: [[50, 8], [500, 18]], low: 500, from: ['thuanAn'], shelf: 'D3', weight: 32, ago: 12 },
  { name: 'Hộp carton 3 lớp', group: 'Bao bì', image: 'hop-carton', units: ['Hộp', 'Bó 25'], options: { Cỡ: ['20 × 15 × 10', '30 × 20 × 15', '40 × 30 × 25'] }, rows: [[3500, 2100, 275], [6200, 3900, 190], [11500, 7600, 48]], tiers: [[25, 7], [100, 15]], low: 100, from: ['thuanAn'], shelf: 'Kho sau', weight: 160, ago: 55 },
  { name: 'Giấy gói quà lá xanh', group: 'Giấy gói', brand: 'Hoa Mai', image: 'goi-qua', units: ['Cuộn'], rows: [[35000, 21000, 6]], low: 10, from: ['hoaMai'], shelf: 'E3', weight: 220, ago: 18 },
  { name: 'Giấy vẽ màu nước 300 gsm', group: 'Giấy mỹ thuật', brand: 'Mây', image: 'mau-nuoc', units: ['Tập'], options: { Khổ: ['A5', 'A4', 'A3'] }, rows: [[68000, 47000, 26], [125000, 88000, 19], [235000, 168000, 7]], low: 15, from: ['buoi'], shelf: 'C3', weight: 480, ago: 80 },
  { name: 'Giấy can 73 gsm', group: 'Giấy mỹ thuật', image: 'giay-can', units: ['Cuộn'], options: { Khổ: ['A1', 'A0'] }, rows: [[185000, 138000, 11], [320000, 242000, 5]], low: 4, from: ['phong'], shelf: 'C5', weight: 1400, ago: 260 },
  { name: 'Tem nhãn tròn trắng', group: 'Giấy nhớ, nhãn', image: 'tem-nhan', units: ['Tờ', 'Tập 20'], options: { 'Đường kính': ['25 mm', '40 mm'] }, rows: [[2500, 1300, 340], [2500, 1300, 285]], tiers: [[20, 10]], low: 100, from: ['minhTam'], shelf: 'B5', weight: 8, ago: 300 },
  { name: 'Bìa hồ sơ nút bấm', group: 'Sổ sách, biểu mẫu', brand: 'Hoa Cau', image: 'bia-ho-so', units: ['Cái', 'Lốc 12'], options: { Màu: ['Vàng', 'Xanh dương'] }, rows: [[6000, 3600, 96], [6000, 3600, 88]], tiers: [[12, 6]], low: 48, from: ['minhTam'], shelf: 'F2', weight: 45, ago: 330 },
  { name: 'Giấy nhún làm hoa', group: 'Giấy mỹ thuật', brand: 'Hoa Cau', image: 'giay-nhun', units: ['Cuộn', 'Lốc 10'], options: { Màu: ['Đỏ', 'Cam', 'Vàng'] }, rows: [[8000, 4800, 0], [8000, 4800, 0], [8000, 4800, 0]], low: 30, from: ['phong'], shelf: 'C6', weight: 50, ago: 40 },
  { name: 'Ly giấy trắng', group: 'Bao bì', image: 'ly-giay', units: ['Cái', 'Cây 50', 'Thùng 20'], options: { Cỡ: ['8 oz', '12 oz'] }, rows: [[700, 430, 1500], [950, 590, 2350]], tiers: [[50, 10], [1000, 22]], low: 1000, from: ['thuanAn'], shelf: 'Kho sau', weight: 9, ago: 15 },
  { name: 'Lịch bloc 2027', group: 'Hàng Tết', brand: 'Hoa Mai', image: 'lich-bloc', units: ['Cuốn', 'Thùng 24'], options: { Cỡ: ['Trung', 'Đại'] }, rows: [[95000, 58000, 42], [165000, 104000, 23]], tiers: [[24, 12]], low: 24, high: 120, from: ['hoaMai'], shelf: 'D1', weight: 650, note: 'Sau mùng 10 Tết thì trả lại hàng dư.', ago: 3 },
  { name: 'Sổ kế toán bìa cứng', group: 'Sổ sách, biểu mẫu', brand: 'Hoa Cau', image: 'so-ke-toan', units: ['Quyển'], options: { Trang: ['200', '300'] }, rows: [[58000, 39000, 14], [79000, 54000, 9]], from: ['minhTam'], shelf: 'F3', weight: 620, off: true, ago: 720 },
];

/** Mã vạch nội bộ bắt đầu bằng 200, để không trùng mã của hãng nào. */
function barcode(goods: number, row: number) {
  const head = `200${String(goods + 1).padStart(4, '0')}${String(row + 1).padStart(5, '0')}`;
  const sum = [...head].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  return head + ((10 - (sum % 10)) % 10);
}

export const sampleGoods = (): Goods[] =>
  SEEDS.map((seed, n) => {
    const id = `mau-${n + 1}`;
    const options = Object.entries(seed.options ?? {}).map(([name, labels], i) => ({
      id: `${id}-t${i}`,
      name,
      values: labels.map((label, j) => ({ id: `${id}-t${i}g${j}`, label })),
    }));
    const keys = options.reduce<string[][]>(
      (rows, option) => rows.flatMap((row) => option.values.map((one) => [...row, one.id])),
      [[]],
    );
    return {
      id,
      code: `SP${String(n + 1).padStart(4, '0')}`,
      name: seed.name,
      group: seed.group,
      brand: seed.brand ?? '',
      image: seed.image,
      selling: !seed.off,
      units: seed.units.map((text, i) => {
        const [name = '', times] = text.split(' ');
        return { id: `${id}-d${i}`, name, times: Number(times ?? 1) };
      }),
      options,
      variants: seed.rows.map(([price, cost, stock], i) => ({
        key: keys[i]!.join('.'),
        barcode: barcode(n, i),
        price,
        cost,
        stock,
      })),
      tiers: (seed.tiers ?? []).map(([from, off], i) => ({ id: `${id}-s${i}`, from, off })),
      low: seed.low ?? null,
      high: seed.high ?? null,
      suppliers: (seed.from ?? []).map((key) => ({ id: `${id}-${key}`, ...SUPPLIERS[key] })),
      shelf: seed.shelf ?? '',
      weight: seed.weight ?? null,
      tax: seed.tax ?? 'ban',
      note: seed.note ?? '',
      updated: Date.now() - seed.ago * 3_600_000,
      version: 1,
    };
  });

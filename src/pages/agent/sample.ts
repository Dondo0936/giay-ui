import type { AppState, Bot, Doc, Hoi, Line, Message, Part, Screen } from './hoi';

/** Giấy thủ công: mười màu cho mặt nạ. */
export const COLORS = [
  { name: 'Son', value: '#e5482f' },
  { name: 'Cam', value: '#f0812d' },
  { name: 'Nghệ', value: '#eda21c' },
  { name: 'Lá', value: '#3aa65a' },
  { name: 'Lam', value: '#1f9e9a' },
  { name: 'Trời', value: '#2f86eb' },
  { name: 'Chàm', value: '#5b57d6' },
  { name: 'Sim', value: '#9b51c9' },
  { name: 'Sen', value: '#ef6a9c' },
  { name: 'Mực', value: '#555a63' },
];

export type AppInfo = {
  id: string;
  name: string;
  what: string;
  group: string;
  color: string;
  icon: string;
  can: string[];
};

export const APPS: AppInfo[] = [
  {
    id: 'quay',
    name: 'Quầy',
    what: 'Đơn bán, tồn kho, doanh thu',
    group: 'Bán hàng',
    color: '#151515',
    icon: 'counter',
    can: ['Xem đơn bán và tồn kho', 'Sửa số lượng tồn'],
  },
  {
    id: 'ship',
    name: 'Giao hàng',
    what: 'Gọi xe và theo dõi đơn đang giao',
    group: 'Bán hàng',
    color: '#1f9e9a',
    icon: 'truck',
    can: ['Xem đơn đang giao', 'Gọi xe tới lấy hàng'],
  },
  {
    id: 'page',
    name: 'Trang của quán',
    what: 'Đăng bài và trả lời bình luận',
    group: 'Bán hàng',
    color: '#2f86eb',
    icon: 'flag',
    can: ['Đọc bình luận', 'Soạn bài nháp', 'Đăng bài'],
  },
  {
    id: 'mail',
    name: 'Hộp thư',
    what: 'Đọc thư, soạn nháp, gửi khi bạn duyệt',
    group: 'Liên lạc',
    color: '#e5482f',
    icon: 'mail',
    can: ['Đọc thư gửi tới quán', 'Soạn thư nháp', 'Gửi thư sau khi bạn duyệt'],
  },
  {
    id: 'chat',
    name: 'Nhắn tin',
    what: 'Trả lời tin nhắn của khách',
    group: 'Liên lạc',
    color: '#3aa65a',
    icon: 'bubble',
    can: ['Đọc tin nhắn', 'Trả lời sau khi bạn duyệt'],
  },
  {
    id: 'calendar',
    name: 'Lịch',
    what: 'Xem lịch quán và đặt bàn',
    group: 'Liên lạc',
    color: '#f0812d',
    icon: 'calendar',
    can: ['Xem lịch', 'Thêm lịch hẹn'],
  },
  {
    id: 'sheet',
    name: 'Bảng tính',
    what: 'Đọc và ghi sổ sách',
    group: 'Sổ sách',
    color: '#2c8a4b',
    icon: 'grid',
    can: ['Đọc bảng tính', 'Ghi thêm dòng mới'],
  },
  {
    id: 'bank',
    name: 'Ngân hàng',
    what: 'Xem tiền vào ra, không chuyển tiền',
    group: 'Sổ sách',
    color: '#5b57d6',
    icon: 'bank',
    can: ['Xem số dư', 'Xem lịch sử giao dịch'],
  },
  {
    id: 'files',
    name: 'Kho tệp',
    what: 'Tìm, đọc và cất tệp của quán',
    group: 'Sổ sách',
    color: '#eda21c',
    icon: 'folder',
    can: ['Đọc tệp', 'Cất tệp mới'],
  },
  {
    id: 'keo',
    name: 'Kéo',
    what: 'Dựng phim ngắn cho quán',
    group: 'Khác',
    color: '#ef6a9c',
    icon: 'scissors',
    can: ['Mở phim của bạn', 'Dựng bản nháp'],
  },
  {
    id: 'weather',
    name: 'Thời tiết',
    what: 'Dự báo theo từng cửa hàng',
    group: 'Khác',
    color: '#4aa3f0',
    icon: 'sun',
    can: ['Xem dự báo'],
  },
  {
    id: 'map',
    name: 'Bản đồ',
    what: 'Tìm đường và giờ mở cửa',
    group: 'Khác',
    color: '#9b51c9',
    icon: 'pin',
    can: ['Tìm địa điểm'],
  },
];
export const appOf = (id: string) => APPS.find((one) => one.id === id)!;

export const LINES: Line[] = [
  { id: 'bo', name: 'Bò tái', unit: 'kg', count: 12, price: 265000 },
  { id: 'banh', name: 'Bánh phở', unit: 'kg', count: 40, price: 16000 },
  { id: 'xuong', name: 'Xương ống', unit: 'kg', count: 25, price: 62000 },
  { id: 'hanh', name: 'Hành lá', unit: 'kg', count: 6, price: 28000 },
  { id: 'rau', name: 'Rau thơm', unit: 'kg', count: 4, price: 45000 },
];

export const HOME: Screen = { page: 'home', values: {}, press: 0 };

const now = Date.now();
const ago = (minutes: number) => now - minutes * 6e4;
let made = 0;
const say = (from: string, minutes: number, ...parts: (string | Part)[]): Message => ({
  id: `mau-${++made}`,
  from,
  at: ago(minutes),
  parts: parts.map((part) => (typeof part === 'string' ? { kind: 'text', text: part } : part)),
});
const steps = (took: number, ...list: [Parameters<typeof one>[0], string, string?][]): Part => ({
  kind: 'steps',
  began: now,
  took,
  steps: list.map(([icon, text, detail]) => one(icon, text, detail)),
});
const one = (
  icon: 'app' | 'weather' | 'write' | 'mail' | 'calendar' | 'web' | 'check' | 'sum',
  text: string,
  detail?: string,
) => ({ id: `mau-${++made}`, icon, text, detail, state: 'done' }) as const;
const doc = (name: string, kind: Doc['kind'], minutes: number, content: string): Doc => ({
  id: `mau-${++made}`,
  name,
  kind,
  at: ago(minutes),
  content,
});

let placed = 0;
export const blank = (bot: Pick<Bot, 'id' | 'name' | 'job' | 'shape' | 'color'> & Partial<Bot>): Bot => ({
  place: ++placed,
  mood: 'idle',
  messages: [],
  suggests: [],
  memory: [],
  rules: [],
  routines: [],
  files: [],
  screen: HOME,
  ...bot,
});

const EVERY = [0, 1, 2, 3, 4, 5, 6];

export function sample(): Hoi {
  const apps: Record<string, AppState> = Object.fromEntries(APPS.map((app) => [app.id, 'off']));
  for (const id of ['quay', 'sheet', 'weather', 'calendar']) apps[id] = 'on';
  return {
    open: 'kho',
    view: 'list',
    online: navigator.onLine,
    apps,
    skills: [
      {
        id: 'mau-ky-nang',
        name: 'Đặt hàng ở vựa Bảy Hạnh',
        steps: [
          { key: 'mo-shop', text: 'Mở trang vựa' },
          { key: 'so-luong', text: 'Điền số lượng' },
          { key: 'dat', text: 'Bấm Đặt hàng' },
        ],
      },
    ],
    bots: [
      blank({
        id: 'ca',
        name: 'Cả',
        job: 'Điều phối cả hội',
        shape: 'cop',
        color: '#e5482f',
        main: true,
        messages: [
          say(
            'ca',
            96,
            'Chào buổi sáng. Tối qua ba cửa hàng bán được **33,5 triệu**, nhiều nhất tuần này. Cửa hàng Quận 3 hết bánh phở lúc 20 giờ nên mình đã nhờ @Kho đặt dư ra.',
          ),
          say('me', 92, 'ok, nhắc Thư trả lời chị Hạnh vụ đặt tiệc nhé'),
          say('ca', 92, 'Mình nhắn @Thư rồi. Thư đang chờ bạn nối hộp thư của quán.'),
        ],
        suggests: ['Sáng nay cả hội có gì?', 'Giao việc cho cả hội'],
        memory: [
          'Bạn có ba cửa hàng: Quận 3, Bình Thạnh, Thủ Đức',
          'Báo cáo buổi sáng gửi trước 7 giờ',
          'Không nhắn sau 22 giờ, trừ việc gấp',
        ],
        routines: [
          { id: 'mau-bao', text: 'Tóm tắt buổi sáng', when: { kind: 'week', days: EVERY, time: '6:45' }, on: true },
        ],
      }),
      blank({
        id: 'kho',
        name: 'Kho',
        job: 'Đặt hàng',
        shape: 'coc',
        color: '#3aa65a',
        seen: true,
        messages: [
          say('me', 7, 'Đặt hàng cho ngày mai giúp mình nhé'),
          say(
            'kho',
            6,
            steps(
              14,
              ['app', 'Xem tồn kho ở Quầy', 'Năm món dưới mức tối thiểu'],
              ['weather', 'Xem thời tiết ngày mai', '19 độ, có mưa nhỏ'],
              ['write', 'Soạn đơn cho vựa Bảy Hạnh'],
            ),
            'Mai trời trở lạnh, phở thường bán chạy hơn nên mình đặt dư ra một chút. Bạn xem lại số lượng giúp mình. Chưa duyệt thì mình chưa gửi gì cả.',
            { kind: 'card', card: { kind: 'order', id: 'don-mau', to: 'Vựa Bảy Hạnh', lines: LINES, state: 'open' } },
          ),
        ],
        memory: ['Đặt hàng trước 22 giờ để kịp giao sáng hôm sau', 'Bánh phở chỉ lấy loại sợi nhỏ'],
        rules: ['Xem tồn kho', 'Soạn đơn nháp'],
        routines: [
          { id: 'mau-het', text: 'Soạn đơn đặt thêm', when: { kind: 'event', event: 'một món sắp hết' }, on: true },
        ],
        files: [
          doc(
            'Đơn vựa Bảy Hạnh tuần trước.csv',
            'table',
            60 * 26,
            'Món,Số lượng,Đơn giá\nBò tái,10 kg,262000\nBánh phở,34 kg,16000\nXương ống,22 kg,62000',
          ),
        ],
      }),
      blank({
        id: 'thu',
        name: 'Thư',
        job: 'Trả lời khách',
        shape: 'meo',
        color: '#2f86eb',
        unread: true,
        messages: [
          say('thu', 88, 'Chị Hạnh hỏi đặt tiệc 20 người. Mình trả lời được ngay khi bạn nối hộp thư của quán.'),
        ],
        suggests: ['Trả lời chị Hạnh giúp mình', 'Có thư nào chưa đọc không?'],
        memory: ['Xưng "quán" với khách, không dùng biểu tượng cảm xúc'],
      }),
      blank({
        id: 'tin',
        name: 'Tin',
        job: 'Nghe ngóng giá cả',
        shape: 'ga',
        color: '#eda21c',
        messages: [say('me', 1, 'So giá bò tái tuần này giúp mình')],
        memory: ['Quan tâm nhất: bò, bánh phở, rau thơm'],
        routines: [
          { id: 'mau-gia', text: 'So giá bò tái', when: { kind: 'week', days: [1, 4], time: '9:00' }, on: true },
        ],
      }),
      blank({
        id: 'so',
        name: 'Sổ',
        job: 'Sổ sách',
        shape: 'trau',
        color: '#5b57d6',
        mood: 'sleep',
        messages: [
          say(
            'so',
            60 * 10,
            steps(
              21,
              ['app', 'Lấy đơn bán ở Quầy', '412 đơn'],
              ['sum', 'Cộng tiền mặt và chuyển khoản', 'Khớp với ba cửa hàng'],
            ),
            'Đã chốt sổ hôm qua: **33.500.000 ₫**, không lệch đồng nào. Mình nghỉ đây, 22 giờ mình dậy.',
          ),
        ],
        suggests: ['Chốt sổ hôm nay luôn đi', 'Tuần này bán thế nào?'],
        memory: ['Lệch dưới 20.000 ₫ thì bỏ qua'],
        routines: [
          { id: 'mau-chot', text: 'Chốt sổ cuối ngày', when: { kind: 'week', days: EVERY, time: '22:00' }, on: true },
        ],
        files: [
          doc(
            'Chốt sổ hôm qua.csv',
            'table',
            60 * 10,
            'Cửa hàng,Tiền mặt,Chuyển khoản\nQuận 3,4200000,9100000\nBình Thạnh,3600000,7300000\nThủ Đức,2900000,6400000',
          ),
        ],
      }),
      blank({
        id: 'khai-truong',
        name: 'Khai trương Thủ Đức',
        job: 'Nhóm 3 trợ lý',
        shape: 'cop',
        color: '#ef6a9c',
        members: ['ca', 'thu', 'tin'],
        messages: [
          say('me', 60 * 28, 'Chủ nhật tuần sau khai trương lại quán Thủ Đức, mọi người chuẩn bị giúp mình'),
          say(
            'ca',
            60 * 28,
            'Mình chia việc nhé: @Thư soạn lời mời khách quen, @Tin xem quanh đó quán nào cũng khai trương.',
          ),
          say('thu', 60 * 27, 'Mình có 126 khách quen ở Thủ Đức. Lời mời nháp sẽ xong trong hôm nay.'),
          say('tin', 60 * 27, 'Hôm đó có chợ phiên cách quán 300 mét, từ 7 tới 11 giờ. Khách đi bộ sẽ đông.'),
        ],
        suggests: ['Mọi người làm tới đâu rồi?'],
      }),
    ],
  };
}

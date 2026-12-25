import {
  botOf,
  get,
  newId,
  plain,
  sumOf,
  type Bot,
  type Card,
  type Doc,
  type Line,
  type Routine,
  type Screen,
  type Skill,
  type SkillStep,
  type StepIcon,
} from './hoi';
import { appOf, HOME, LINES } from './sample';

/*
 * Kịch bản mẫu. Mỗi kịch bản phát ra một dòng sự kiện, giao diện chỉ vẽ lại các sự kiện đó.
 * Nối AI thật: viết một Scene đọc luồng trả lời của máy chủ rồi yield đúng các sự kiện này.
 */

export type Event =
  /** Trong nhóm: từ đây tới lượt trợ lý này nói. */
  | { type: 'turn'; from: string }
  | { type: 'think'; text: string }
  | { type: 'step'; icon: StepIcon; text: string; detail?: string }
  | { type: 'fail'; detail: string }
  | { type: 'say'; text: string }
  | { type: 'end' }
  | { type: 'card'; card: Card }
  | { type: 'screen'; change: Partial<Screen> }
  | { type: 'remember'; text: string }
  | { type: 'job'; text: string }
  | { type: 'file'; doc: Doc }
  | { type: 'routine'; routine: Routine }
  | { type: 'suggest'; texts: string[] };

export type Context = {
  text: string;
  /** Tên các tệp người dùng gửi kèm. */
  files: string[];
  bot: () => Bot;
  sleep: (ms: number) => Promise<void>;
  /** Chờ người dùng trả lời một tấm phiếu. why hiện trong danh sách trợ lý. */
  answer: <T>(key: string, why: string) => Promise<T>;
  /** Giao việc cho một trợ lý khác. */
  hand: (bot: string, text: string) => void;
};
export type Scene = (ctx: Context) => AsyncGenerator<Event>;

/* Vài câu ngắn để viết kịch bản cho gọn */

async function* say(ctx: Context, text: string): AsyncGenerator<Event> {
  for (const word of text.split(/(?<=\s)/)) {
    yield { type: 'say', text: word };
    await ctx.sleep(/[.,:;?!]\s$/.test(word) ? 120 : 36);
  }
  yield { type: 'end' };
}

async function* step(ctx: Context, icon: StepIcon, text: string, ms: number, detail?: string): AsyncGenerator<Event> {
  yield { type: 'step', icon, text, detail };
  await ctx.sleep(ms);
}

let presses = 0;
async function* press(ctx: Context, target: string): AsyncGenerator<Event> {
  yield { type: 'screen', change: { cursor: target } };
  await ctx.sleep(560);
  yield { type: 'screen', change: { press: ++presses } };
  await ctx.sleep(160);
}

async function* fill(ctx: Context, target: string, text: string): AsyncGenerator<Event> {
  yield* press(ctx, target);
  for (let i = 1; i <= text.length; i++) {
    yield { type: 'screen', change: { values: { [target]: text.slice(0, i) } } };
    await ctx.sleep(70);
  }
}

const file = (name: string, kind: Doc['kind'], content: string): Doc => ({
  id: newId('tep'),
  name,
  kind,
  at: Date.now(),
  content,
});

/** Cần một ứng dụng thì hỏi nối trước. Trả về false khi người dùng để sau. */
async function* need(ctx: Context, app: string, without: string): AsyncGenerator<Event, boolean> {
  if (get().apps[app] === 'on') return true;
  const { name } = appOf(app);
  yield* say(ctx, `Mình chưa vào được ${name}. Bạn nối một lần, lần sau mình tự vào được.`);
  yield { type: 'card', card: { kind: 'connect', id: newId('noi'), app, state: 'open' } };
  if (await ctx.answer(`app:${app}`, `Chờ nối ${name}`)) {
    yield { type: 'think', text: `Đang mở ${name}` };
    await ctx.sleep(500);
    return true;
  }
  yield* say(ctx, without);
  return false;
}

/* Kho */

const planOrder: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang xem tồn kho' };
  await ctx.sleep(900);
  if (!(yield* need(ctx, 'quay', 'Không xem được tồn kho nên mình chưa soạn đơn. Khi nào nối Quầy thì bạn nhắn mình.')))
    return;
  yield* step(ctx, 'app', 'Xem tồn kho ở Quầy', 1100, 'Năm món dưới mức tối thiểu');
  if (get().apps.weather === 'on') yield* step(ctx, 'weather', 'Xem thời tiết ngày mai', 900, '19 độ, có mưa nhỏ');
  yield* step(ctx, 'write', 'Soạn đơn cho vựa Bảy Hạnh', 900);
  yield* propose(ctx, LINES);
};

export const BIG = 6e6;
export const BIG_RULE = 'Tự đặt đơn dưới 6 triệu ở vựa Bảy Hạnh';

/** Đưa đơn ra. Nằm trong mức được tự đặt thì đặt luôn, không thì chờ duyệt. Trả về true khi vựa đã nhận. */
async function* propose(ctx: Context, lines: Line[]): AsyncGenerator<Event, boolean> {
  const id = newId('don');
  const card = { kind: 'order', id, to: 'Vựa Bảy Hạnh', lines } as const;
  if (ctx.bot().rules.includes(BIG_RULE) && sumOf(lines) < BIG) {
    yield* say(ctx, 'Đơn này nằm trong mức bạn cho mình tự đặt, nên mình đặt luôn.');
    yield { type: 'card', card: { ...card, state: 'yes', rule: true } };
    await ctx.sleep(700);
    return yield* buy(ctx, lines);
  }
  yield* say(ctx, 'Đơn đây, bạn sửa số lượng ngay trên phiếu được. Chưa duyệt thì mình chưa gửi gì cả.');
  yield { type: 'card', card: { ...card, state: 'open' } };
  return yield* approved(ctx, id);
}

async function* approved(ctx: Context, id: string): AsyncGenerator<Event, boolean> {
  const lines = await ctx.answer<Line[] | false>(id, 'Chờ bạn duyệt đơn');
  if (lines) return yield* buy(ctx, lines);
  yield* say(ctx, 'Vậy mình để đó, chưa đặt gì cả. Cần đổi món hay đổi vựa thì bạn nhắn mình.');
  return false;
}

/** Nửa sau của việc đặt hàng, tính từ lúc phiếu đã nằm trong khung chat. */
export const waitOrder =
  (id: string): Scene =>
  (ctx) =>
    approved(ctx, id);

const atShop = ({ key }: SkillStep) => ['mo-shop', 'so-luong'].includes(key) || LINES.some((line) => line.id === key);

/** Số lượng bạn đã điền lúc dạy. Bước "Điền số lượng" chung chung thì lấy theo đơn thường ngày. */
const taught = (steps: SkillStep[]) =>
  steps.some((one) => one.key === 'so-luong')
    ? LINES
    : LINES.map((line) => ({
        ...line,
        count: Number(steps.findLast((one) => one.key === line.id)?.value ?? 0),
      })).filter((line) => line.count > 0);

/** Làm lại một việc bạn đã dạy, đúng từng bước. Tới chỗ đặt hàng thì đưa đơn cho bạn duyệt trước. */
const useSkill = ({ steps }: Skill): Scene =>
  async function* (ctx) {
    yield { type: 'think', text: 'Đang nhớ lại cách làm' };
    await ctx.sleep(900);
    for (let i = 0; i < steps.length; i++) {
      const order = steps.findIndex((one, at) => at >= i && !atShop(one));
      if (steps[order]?.key === 'dat') {
        const lines = taught(steps.slice(i, order));
        if (!lines.length) {
          yield* say(
            ctx,
            'Lúc dạy bạn chưa điền món nào nên mình không đặt gì cả. Bạn dạy lại, điền số lượng trước khi bấm Đặt hàng nhé.',
          );
          return;
        }
        yield* step(ctx, 'write', `Nhớ lại ${order - i + 1} bước đặt hàng`, 900);
        if (!(yield* propose(ctx, lines))) return;
        i = order;
        continue;
      }
      const { key, text, value } = steps[i];
      if (key.startsWith('mo-')) {
        const page = key.slice(3) as Screen['page'];
        yield { type: 'screen', change: { page, values: {}, cursor: undefined } };
      }
      yield { type: 'step', icon: 'computer', text };
      if (value !== undefined) yield* fill(ctx, key, value);
      else if (!key.startsWith('mo-')) yield* press(ctx, key);
      await ctx.sleep(800);
    }
    if (steps.at(-1)?.key !== 'dat') yield* say(ctx, `Xong. Mình đã làm lại đủ ${steps.length} bước bạn dạy.`);
  };

async function* buy(ctx: Context, lines: Line[]): AsyncGenerator<Event, boolean> {
  yield { type: 'think', text: 'Đang mở trang của vựa' };
  await ctx.sleep(700);
  yield { type: 'screen', change: { page: 'shop', values: {}, cursor: undefined } };
  yield* step(ctx, 'computer', 'Mở trang đặt hàng của vựa Bảy Hạnh', 1200, 'vuabayhanh.vn');
  yield { type: 'step', icon: 'computer', text: 'Điền số lượng', detail: `${lines.length} món` };
  for (const line of lines) yield* fill(ctx, line.id, String(line.count));
  yield* press(ctx, 'dat');
  yield { type: 'screen', change: { page: 'code', cursor: undefined } };
  await ctx.sleep(500);
  const id = newId('ma');
  yield {
    type: 'card',
    card: {
      kind: 'takeover',
      id,
      why: 'Vựa gửi mã xác nhận về điện thoại của bạn. Mã là của riêng bạn, nên bước này bạn nhập giúp mình.',
      state: 'open',
    },
  };
  if (!(await ctx.answer(id, 'Cần bạn nhập mã'))) {
    yield* say(ctx, 'Mình dừng ở bước nhập mã nên vựa chưa nhận đơn nào. Khi nào muốn đặt lại, bạn nhắn mình.');
    return false;
  }
  yield { type: 'screen', change: { page: 'bought' } };
  yield* step(ctx, 'check', 'Vựa đã nhận đơn', 900, 'BH-2291');
  yield* say(ctx, 'Xong rồi. Hàng tới cửa hàng Quận 3 trước 6 giờ sáng mai, trả tiền khi nhận.');
  yield { type: 'card', card: { kind: 'receipt', id: newId('bill'), code: 'BH-2291', lines } };
  const table = [
    'Món,Số lượng,Đơn giá',
    ...lines.map((one) => `${one.name},${one.count} ${one.unit},${one.price}`),
    `Tổng cộng,,${sumOf(lines)}`,
  ];
  yield { type: 'file', doc: file('Đơn BH-2291.csv', 'table', table.join('\n')) };
  yield { type: 'suggest', texts: ['Tối mai tự soạn đơn cho mình', 'Đặt hàng cho ngày kia'] };
  await ctx.sleep(2600);
  yield { type: 'screen', change: HOME };
  return true;
}

const remind: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang đặt lịch' };
  await ctx.sleep(800);
  const routine: Routine = {
    id: newId('viec'),
    text: 'Nhắc việc buổi sáng',
    when: { kind: 'week', days: [0, 1, 2, 3, 4, 5, 6], time: '07:00' },
    on: true,
  };
  yield { type: 'routine', routine };
  yield* say(
    ctx,
    'Được. 7 giờ mỗi sáng mình nhắn bạn những việc trong ngày. Bạn đổi giờ ở mục **Việc định kỳ** bên phải.',
  );
};

const watchStock: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang đặt lịch' };
  await ctx.sleep(800);
  const routine: Routine = {
    id: newId('viec'),
    text: 'Soạn đơn đặt hàng cho ngày hôm sau',
    when: { kind: 'week', days: [0, 1, 2, 3, 4, 5, 6], time: '20:30' },
    on: true,
  };
  yield { type: 'routine', routine };
  yield* say(
    ctx,
    'Được. Từ nay 20:30 mỗi tối mình soạn đơn rồi nhắn bạn duyệt. Bạn đổi giờ hoặc tắt ở mục **Việc định kỳ** bên phải.',
  );
};

/* Thư */

const replyMail: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang tìm thư của khách' };
  await ctx.sleep(1000);
  if (!(yield* need(ctx, 'mail', 'Không sao. Khi nào nối hộp thư thì bạn nhắn, mình trả lời chị Hạnh ngay.'))) return;
  yield* step(ctx, 'mail', 'Đọc 3 thư chưa trả lời', 1200, 'Đặt tiệc, giờ mở cửa, xin hóa đơn');
  if (get().apps.calendar === 'on')
    yield* step(ctx, 'calendar', 'Xem lịch quán chủ nhật tuần sau', 1000, 'Tầng hai còn trống');
  yield* step(ctx, 'write', 'Soạn thư trả lời chị Hạnh', 900);
  yield* say(ctx, 'Chị Hạnh muốn đặt tiệc 20 người. Mình soạn sẵn thư này, bạn sửa thẳng vào thư nếu cần.');
  const id = newId('thu');
  yield {
    type: 'card',
    card: {
      kind: 'letter',
      id,
      to: 'Chị Hạnh',
      subject: 'Đặt tiệc 20 người, trưa chủ nhật',
      body: 'Chào chị Hạnh,\n\nTrưa chủ nhật tuần sau tầng hai của quán còn trống, vừa đủ 20 chỗ ngồi. Quán giữ bàn cho chị từ 11 giờ và chuẩn bị sẵn ba nồi lẩu bò.\n\nChị cho quán biết có bé nhỏ đi cùng không để quán xếp ghế nhé.\n\nQuán Phở Giấy',
      state: 'open',
    },
  };
  const sent = await ctx.answer<string | false>(id, 'Chờ bạn duyệt thư');
  if (!sent) {
    yield* say(ctx, 'Mình giữ thư ở mục nháp, chưa gửi. Bạn muốn đổi giọng hay đổi nội dung thì cứ nói.');
    return;
  }
  yield { type: 'think', text: 'Đang gửi thư' };
  await ctx.sleep(1100);
  yield* step(ctx, 'check', 'Đã gửi cho chị Hạnh', 500);
  yield* say(ctx, 'Gửi rồi nhé. Hai thư còn lại hỏi giờ mở cửa và xin hóa đơn, bạn muốn mình trả lời luôn không?');
  yield { type: 'suggest', texts: ['Trả lời luôn hai thư kia', 'Để mai rồi tính'] };
};

const restMail: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang viết hai thư' };
  await ctx.sleep(900);
  if (!(yield* need(ctx, 'mail', 'Không sao. Khi nào nối hộp thư thì bạn nhắn, mình trả lời hai thư đó ngay.'))) return;
  yield* step(ctx, 'write', 'Trả lời giờ mở cửa', 900, '6:00 tới 22:00, cả chủ nhật');
  yield* step(ctx, 'mail', 'Gửi hóa đơn cho anh Phúc', 900, 'HD-0418.pdf');
  yield* say(ctx, 'Xong cả hai. Hộp thư của quán không còn thư nào chờ trả lời.');
};

const later: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang nghĩ' };
  await ctx.sleep(600);
  yield* say(ctx, 'Ừ, mình để đó. Mai bạn nhắn một tiếng là mình làm tiếp.');
};

/* Sổ */

const closeBook: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang mở sổ' };
  await ctx.sleep(900);
  const without = 'Thiếu ứng dụng này mình chưa chốt sổ được. Khi nào nối thì bạn nhắn mình.';
  if (!(yield* need(ctx, 'quay', without)) || !(yield* need(ctx, 'sheet', without))) return;
  yield* step(ctx, 'app', 'Lấy đơn bán ở Quầy', 1100, '398 đơn');
  yield { type: 'screen', change: { page: 'sheet', values: {}, cursor: undefined } };
  yield { type: 'step', icon: 'computer', text: 'Ghi vào bảng tính', detail: 'Ba cửa hàng' };
  await ctx.sleep(700);
  const cells: [string, string][] = [
    ['q3-mat', '3.900.000'],
    ['q3-khoan', '8.700.000'],
    ['bt-mat', '3.300.000'],
    ['bt-khoan', '6.900.000'],
    ['td-mat', '2.600.000'],
    ['td-khoan', '5.800.000'],
  ];
  for (const [cell, value] of cells) yield* fill(ctx, cell, value);
  if (get().apps.bank === 'on') yield* step(ctx, 'sum', 'Cộng và so với ngân hàng', 1000, 'Khớp');
  else yield* step(ctx, 'sum', 'Cộng ba cửa hàng', 1000, 'Chưa so với ngân hàng vì chưa nối');
  yield* say(
    ctx,
    'Hôm nay ba cửa hàng bán được **31,2 triệu**. Thấp hơn hôm qua một chút, nhưng vẫn là ngày bán chạy thứ hai trong tuần.',
  );
  const days = [21.4, 18.9, 19.6, 22.1, 27.8, 33.5, 31.2].map((value, i) => ({
    day:
      i === 6
        ? 'Nay'
        : new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('vi-VN', { weekday: 'short' }).replace('Th ', 'T'),
    value,
  }));
  yield { type: 'card', card: { kind: 'chart', id: newId('bieu-do'), title: 'Doanh thu 7 ngày, triệu đồng', days } };
  const doc = file(
    'Chốt sổ hôm nay.csv',
    'table',
    'Cửa hàng,Tiền mặt,Chuyển khoản\nQuận 3,3900000,8700000\nBình Thạnh,3300000,6900000\nThủ Đức,2600000,5800000',
  );
  yield { type: 'file', doc };
  yield { type: 'card', card: { kind: 'file', id: newId('the-tep'), doc } };
  await ctx.sleep(1500);
  yield { type: 'screen', change: HOME };
};

/* Tin */

export const huntPrice: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang tìm giá' };
  await ctx.sleep(1200);
  yield { type: 'screen', change: { page: 'search', values: {}, cursor: undefined } };
  yield* step(ctx, 'web', 'Tìm giá bò tái tuần này', 1600, '9 kết quả');
  yield { type: 'screen', change: { cursor: 'kq-1' } };
  yield* step(ctx, 'web', 'Đọc bảng giá chợ đầu mối', 1700, 'Cập nhật sáng nay');
  yield { type: 'screen', change: { cursor: 'kq-2' } };
  yield { type: 'step', icon: 'web', text: 'Mở trang lò mổ Tân Phú' };
  await ctx.sleep(1900);
  yield { type: 'fail', detail: 'Trang không mở được, mình bỏ qua chỗ này' };
  yield { type: 'screen', change: { cursor: 'kq-3' } };
  yield* step(ctx, 'web', 'Đọc giá ở siêu thị sỉ', 1500, 'Giá theo thùng 10 kg');
  yield* step(ctx, 'sum', 'Quy về giá một ký', 900);
  yield* say(
    ctx,
    'Vựa Bảy Hạnh vẫn rẻ nhất [1], thấp hơn chợ đầu mối 9.000 ₫ một ký [2]. Siêu thị sỉ đắt hơn nhưng giao miễn phí từ 20 ký [3].',
  );
  yield {
    type: 'card',
    card: {
      kind: 'prices',
      id: newId('gia'),
      rows: [
        { place: 'Vựa Bảy Hạnh', price: 265000, note: 'Giao trước 6 giờ', source: 1 },
        { place: 'Chợ đầu mối', price: 274000, note: 'Tự tới lấy', source: 2 },
        { place: 'Siêu thị sỉ', price: 289000, note: 'Miễn phí giao từ 20 kg', source: 3 },
      ],
      sources: [
        { title: 'Bảng giá sỉ trong ngày', site: 'vuabayhanh.vn', at: 'Sáng nay' },
        { title: 'Giá thịt tại chợ đầu mối', site: 'chodaumoi.vn', at: 'Sáng nay' },
        { title: 'Thịt bò tươi, thùng 10 kg', site: 'sieuthisi.vn', at: 'Hôm qua' },
      ],
    },
  };
  yield { type: 'suggest', texts: ['Báo mình khi giá đổi', 'Đặt hàng ở vựa Bảy Hạnh'] };
  await ctx.sleep(900);
  yield { type: 'screen', change: HOME };
};

const watchPrice: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang đặt lịch' };
  await ctx.sleep(800);
  yield {
    type: 'routine',
    routine: {
      id: newId('viec'),
      text: 'Báo khi giá bò đổi',
      when: { kind: 'event', event: 'giá bò đổi quá 5%' },
      on: true,
    },
  };
  yield* say(ctx, 'Mình canh giúp bạn. Giá bò lên hoặc xuống quá 5% là mình nhắn ngay.');
};

/* Cả */

const morning: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang hỏi từng bạn' };
  await ctx.sleep(1200);
  const waiting = get().bots.filter((bot) => bot.mood === 'wait');
  const busy = get().bots.filter((bot) => bot.id !== ctx.bot().id && (bot.mood === 'work' || bot.mood === 'think'));
  yield* say(
    ctx,
    waiting.length
      ? `Có ${waiting.length} việc đang chờ bạn:\n${waiting.map((bot) => `- @${bot.name}: ${(bot.doing ?? '').toLowerCase()}`).join('\n')}\n`
      : 'Không có việc nào phải chờ bạn cả.\n',
  );
  yield* say(
    ctx,
    busy.length
      ? `${busy.map((bot) => `@${bot.name}`).join(', ')} đang làm dở, xong sẽ nhắn bạn.`
      : 'Các bạn còn lại đang rảnh, bạn muốn giao gì thì cứ nói với mình.',
  );
};

const delegate: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang chia việc' };
  await ctx.sleep(1200);
  const tasks = [
    { bot: 'kho', text: 'Đặt hàng cho ngày mai' },
    { bot: 'tin', text: 'So giá bò tái tuần này' },
    { bot: 'so', text: 'Chốt sổ hôm nay' },
  ].filter(({ bot }) => botOf(bot));
  yield* say(ctx, 'Mình chia việc như thế này. Bạn cứ làm việc khác, bạn nào cần bạn duyệt sẽ tự gọi.');
  yield { type: 'card', card: { kind: 'hand', id: newId('giao'), tasks } };
  for (const { bot, text } of tasks) {
    await ctx.sleep(500);
    ctx.hand(bot, text);
  }
};

/* Nhóm */

const together: Scene = async function* (ctx) {
  const asked = plain(ctx.text);
  const hello = /gioi thieu|la ai|lam duoc/.test(asked);
  const progress = /toi dau|tinh hinh|the nao|ra sao|chuan bi|khai truong/.test(asked);
  const members = (ctx.bot().members ?? []).map(botOf).filter((bot) => bot !== undefined);
  if (!members.length) {
    yield { type: 'turn', from: ctx.bot().id };
    yield* say(ctx, 'Nhóm chưa có ai. Bạn thêm trợ lý ở ngăn bên nhé.');
    return;
  }
  if (!hello && !progress) {
    yield { type: 'turn', from: members[0].id };
    yield* lost(ctx);
    yield { type: 'suggest', texts: ['Mọi người giới thiệu đi', 'Mọi người làm tới đâu rồi?'] };
    return;
  }
  const lines: Record<string, string> = {
    ca: 'Còn hai việc trước ngày mở lại: duyệt lời mời và chốt món tặng. Mình nhắc bạn vào sáng mai.',
    thu: 'Lời mời đã xong bản nháp. Mình viết ngắn, có giờ mở cửa và chỉ đường, đang chờ bạn đọc lại.',
    tin: 'Chợ phiên gần quán đã xác nhận mở từ 7 giờ. Mình đề nghị phát nước sâm ở cổng chợ.',
    kho: 'Hàng cho ngày khai trương mình tính gấp rưỡi ngày thường, sẽ soạn đơn trước hai hôm.',
    so: 'Quỹ khai trương còn 4,2 triệu. Mình ghi riêng để cuối đợt dễ xem.',
  };
  for (const bot of members) {
    // Vừa bị xóa trong lúc cả nhóm đang nói thì thôi
    if (!botOf(bot.id)) continue;
    yield { type: 'turn', from: bot.id };
    yield { type: 'think', text: `${bot.name} đang viết` };
    await ctx.sleep(1100);
    // Tiến độ khai trương chỉ có ở nhóm mẫu, nhóm mới thì chưa ai được giao gì
    const news = ctx.bot().id === 'khai-truong' ? lines[bot.id] : undefined;
    const job = bot.job.toLowerCase();
    yield* say(
      ctx,
      hello
        ? `Mình là ${bot.name}, mình lo phần ${job}.`
        : (news ?? `Phần ${job} trong nhóm này mình chưa được giao gì. Bạn giao cụ thể là mình làm ngay.`),
    );
    await ctx.sleep(300);
  }
};

/* Trợ lý mới */

export const meet: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang làm quen' };
  await ctx.sleep(1100);
  yield* say(ctx, `Chào bạn, mình là **${ctx.bot().name}**. Bạn muốn mình lo việc gì?`);
  const id = newId('hoi');
  yield {
    type: 'card',
    card: {
      kind: 'question',
      id,
      ask: 'Chọn một việc, hoặc gõ việc của bạn vào ô bên dưới',
      options: ['Xếp ca nhân viên', 'Trả lời bình luận', 'Theo dõi đối thủ'],
      state: 'open',
    },
  };
  const job = await ctx.answer<string>(id, 'Chờ bạn giao việc');
  yield { type: 'job', text: job };
  yield { type: 'remember', text: `Việc chính: ${job.toLowerCase()}` };
  await ctx.sleep(600);
  yield* say(
    ctx,
    `Mình nhớ rồi: việc chính của mình là **${job.toLowerCase()}**. Trước khi gửi gì ra ngoài mình sẽ hỏi bạn.`,
  );
  yield { type: 'suggest', texts: ['Bạn làm được những gì?', 'Nhắc mình mỗi sáng'] };
};

const about: Scene = async function* (ctx) {
  const { name, job } = ctx.bot();
  yield { type: 'think', text: 'Đang nghĩ' };
  await ctx.sleep(800);
  yield* say(
    ctx,
    `Mình là ${name}, việc chính là **${job.toLowerCase()}**. Mình cũng làm được mấy việc này:\n- Đặt hàng, xin bạn duyệt trước khi gửi\n- So giá ở nhiều chỗ, có ghi nguồn\n- Chốt sổ rồi gửi bảng tính\n- Đọc và trả lời thư khách\n`,
  );
  yield* say(ctx, 'Việc nào chưa biết, bạn mở máy lên làm một lần cho mình xem là được.');
  yield { type: 'suggest', texts: ['Đặt hàng cho ngày mai', 'So giá bò tái tuần này'] };
};

/* Không khớp kịch bản nào */

const lost: Scene = async function* (ctx) {
  yield { type: 'think', text: 'Đang nghĩ' };
  await ctx.sleep(1300);
  if (ctx.files.length) yield* say(ctx, `Mình nhận được ${ctx.files.map((name) => `**${name}**`).join(', ')}.\n`);
  yield* say(
    ctx,
    'Đây là bản mẫu giao diện nên mình chưa có bộ não thật để trả lời câu này. Bạn nối mô hình của mình vào `script.ts` là được. Còn bây giờ, bạn thử một việc mình đã tập sẵn nhé:',
  );
  yield {
    type: 'suggest',
    texts: ['Đặt hàng cho ngày mai', 'So giá bò tái tuần này', 'Chốt sổ hôm nay', 'Trả lời chị Hạnh giúp mình'],
  };
};

const SCENES: { when: RegExp; run: Scene }[] = [
  { when: /lam duoc (nhung )?gi|giup duoc gi|gioi thieu/, run: about },
  { when: /^(de mai|de sau|khong can)/, run: later },
  { when: /nhac minh|moi sang/, run: remind },
  { when: /tu soan|dinh ky|moi (toi|ngay)/, run: watchStock },
  { when: /bao minh khi|canh gia/, run: watchPrice },
  { when: /dat hang|nhap hang|soan don|ton kho/, run: planOrder },
  { when: /hai thu|tra loi luon/, run: restMail },
  { when: /tra loi|chi hanh|doc thu|thu nao|hop thu/, run: replyMail },
  { when: /chot so|doanh thu|(tuan|hom) nay ban/, run: closeBook },
  { when: /so gia|gia bo|gia ca|tim gia/, run: huntPrice },
  { when: /giao viec|chia viec/, run: delegate },
  { when: /sang nay|co gi\b|tinh hinh|tom tat|buoi sang/, run: morning },
];

export function sceneFor(bot: Bot, text: string): Scene {
  if (bot.members) return together;
  const asked = plain(text).trim();
  const skill = get().skills.find((one) => plain(one.name) === asked);
  if (skill) return useSkill(skill);
  return SCENES.find((one) => one.when.test(asked))?.run ?? lost;
}

/* Cuộc gọi. Bản mẫu không dùng micro: người dùng chạm vào câu muốn nói. */

export type Phrase = { text: string; reply: string; end?: boolean; routine?: Omit<Routine, 'id'> };

export function callFor(bot: Bot): { hello: string; phrases: Phrase[] } {
  const waiting = get()
    .bots.filter((one) => one.mood === 'wait')
    .map((one) => one.name);
  return {
    hello: `Alô, ${bot.name} nghe đây. Bạn cần gì cứ nói nhé.`,
    phrases: [
      {
        text: 'Hôm nay có gì cần mình làm không?',
        reply: waiting.length
          ? `Có. ${waiting.join(' và ')} đang chờ bạn trả lời. Xong mấy việc đó là hôm nay nhẹ rồi.`
          : 'Không có gì gấp cả. Hôm nay bạn nghỉ sớm được đấy.',
      },
      {
        text: 'Nhắc mình đặt hàng lúc 8 giờ tối nhé',
        reply: 'Được, tám giờ tối mỗi ngày mình sẽ nhắc. Mình đã ghi vào việc định kỳ.',
        routine: {
          text: 'Nhắc đặt hàng',
          when: { kind: 'week', days: [0, 1, 2, 3, 4, 5, 6], time: '20:00' },
          on: true,
        },
      },
      { text: 'Vậy thôi, cảm ơn nhé', reply: 'Dạ, chào bạn. Cần gì cứ gọi mình.', end: true },
    ],
  };
}

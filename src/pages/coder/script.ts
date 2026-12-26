import { isBinary } from './diff';
import type { Files, Mode, Note } from './tho';

/*
 * Kịch bản mẫu. Mỗi kịch bản là một hàm phát ra các sự kiện, và nhận lại kết quả của từng sự kiện.
 * Nối mô hình thật thì viết một hàm đọc luồng trả lời của máy chủ rồi phát đúng các sự kiện này.
 */

export type Event =
  /** Đặt tên việc và tên nhánh. */
  | { type: 'title'; text: string; branch: string }
  /** Kế hoạch. Chế độ lên kế hoạch thì dừng chờ bạn, trả về true nếu được làm. */
  | { type: 'plan'; lines: string[] }
  /** Đang ở bước thứ mấy của kế hoạch. */
  | { type: 'at'; index: number }
  | { type: 'think'; text: string }
  | { type: 'say'; text: string }
  | { type: 'read'; path: string }
  /** Trả về số chỗ tìm thấy. */
  | { type: 'find'; words: string }
  /** Ghi nội dung mới vào tệp, trả về false nếu bạn không cho. */
  | { type: 'edit'; path: string; text: string }
  /** Chạy lệnh thật trên các tệp. risky là luôn hỏi trước, trừ khi được tự làm hết. */
  | { type: 'run'; command: string; risky?: boolean; touches?: string[] }
  /** Hỏi bạn chọn, trả về câu đã chọn. */
  | { type: 'pick'; question: string; options: string[] }
  /** Có trang để xem thử. */
  | { type: 'view' }
  /** Các nhận xét này đã sửa xong. */
  | { type: 'fixed'; notes: string[] }
  | { type: 'hint'; text: string };

export type Reply = { ok?: boolean; out?: string; count?: number; picked?: string } | undefined;
export type Context = { files: () => Files; mode: Mode; good?: Files; notes: Note[]; text: string };
export type Scene = (ctx: Context) => AsyncGenerator<Event, void, Reply>;

const say = (text: string): Event => ({ type: 'say', text });
const read = (path: string): Event => ({ type: 'read', path });
const edit = (path: string, text: string): Event => ({ type: 'edit', path, text });
const TEST: Event = { type: 'run', command: 'pnpm test' };

/** Chèn một đoạn vào ngay trước chỗ có mốc. Không còn mốc thì thêm vào cuối. */
const before = (text = '', mark: string, piece: string) =>
  text.includes(mark) ? text.replace(mark, () => piece + mark) : `${text.trimEnd()}\n\n${piece.trim()}\n`;
const append = (text = '', piece: string) => `${text.trimEnd()}\n${piece}`;

const MONEY = '/** 485000 thành';
const END = '    </main>';
const NO = 'Mình dừng ở đây. Bạn muốn làm khác chỗ nào?';

/* Việc mẫu đang mở: chia tiền. Bản cuối của các tệp dựng từ đây. */

const splitWith = (body: string) => `/** Chia đều, làm tròn tới 1.000 ₫. Phần lẻ dồn cho những người đầu. */
function splitBill(amount, people) {
${body}
}

`;

export function splitFiles(files: Files): Files {
  return {
    ...files,
    'bill.js': before(
      files['bill.js'],
      MONEY,
      splitWith(`  const share = Math.floor(amount / people / 1000) * 1000;
  const extra = (amount - share * people) / 1000;
  return Array.from({ length: people }, (_, i) => (i < extra ? share + 1000 : share));`),
    ),
    'table.js': append(
      files['table.js'],
      `
const people = document.querySelector('#people');

function showShares() {
  const shares = splitBill(total(dishes), Number(people.value));
  document.querySelector('#count').textContent = \`\${people.value} người\`;
  document.querySelector('#shares').innerHTML = shares.map((share) => \`<li>\${money(share)}</li>\`).join('');
}

people.addEventListener('input', showShares);
showShares();
`,
    ),
    'index.html': before(
      files['index.html'],
      END,
      `      <section class="split">
        <label for="people">Chia cho <b id="count"></b></label>
        <input id="people" type="range" min="1" max="8" value="4" />
        <ul id="shares"></ul>
      </section>
`,
    ),
    'style.css': append(
      files['style.css'].replace('padding: 8px 20px 20px;', 'padding: 8px 20px 32px;'),
      `
.split {
  margin-top: 20px;
}

.split label {
  display: flex;
  justify-content: space-between;
}

.split input {
  width: 100%;
  margin: 10px 0;
  accent-color: var(--ink);
}

.split ul {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.split li {
  padding: 8px 0;
  border: 1px solid var(--line);
  font-size: 14px;
  text-align: center;
  white-space: nowrap;
}
`,
    ),
    'bill.test.js': append(
      files['bill.test.js'],
      `
test('Chia xong cộng lại vẫn đủ tiền', () => {
  const shares = splitBill(485000, 4);
  equal(shares.reduce((a, b) => a + b), 485000);
});

test('Phần lẻ dồn cho người đầu', () => {
  equal(splitBill(485000, 4), [122000, 121000, 121000, 121000]);
});
`,
    ),
  };
}

/* Sửa theo nhận xét */

const readNotes: Scene = async function* ({ files, notes }) {
  yield { type: 'think', text: 'Đang đọc nhận xét' };
  const named = notes.filter((one) => /1000|1\.000|so nay|dat ten|hang so/i.test(simple(one.text)));
  const others = notes.filter((one) => !named.includes(one));
  const bill = files()['bill.js'] ?? '';

  if (named.length && bill.includes('function splitBill')) {
    yield read('bill.js');
    if (!bill.includes('SMALLEST_NOTE')) {
      const head = '/** Chia đều, làm tròn';
      const start = bill.indexOf(head);
      const end = bill.indexOf('\n}\n', start);
      const body = bill.slice(start, end).replace(/\b1000\b/g, 'SMALLEST_NOTE');
      const next = `${bill.slice(0, start)}/** Tờ tiền nhỏ nhất quán còn nhận. */\nconst SMALLEST_NOTE = 1000;\n\n${body}${bill.slice(end)}`;
      const done = yield edit('bill.js', next);
      if (!done?.ok) return void (yield say(NO));
    }
    const tested = yield TEST;
    yield { type: 'fixed', notes: named.map((one) => one.id) };
    yield say(
      tested?.ok
        ? 'Đã đặt tên cho số đó là `SMALLEST_NOTE`. Sau này quán không nhận tờ 1.000 ₫ nữa thì chỉ sửa một chỗ. Test vẫn đạt hết.'
        : 'Đã đặt tên cho số đó là `SMALLEST_NOTE`, nhưng có test đang hỏng. Bạn xem ở bước chạy test phía trên.',
    );
  }
  if (others.length || !named.length) yield say(unknown(others.length > 1 ? 'mấy nhận xét này' : 'nhận xét này'));
};

const simple = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const unknown = (what: string) =>
  `Mình chưa sửa theo ${what} được. Đây là giao diện mẫu, chưa nối mô hình AI nào, nên chỉ làm được các việc có sẵn. Gõ \`/\` để xem.`;

/* Nhắn tiếp trong việc chia tiền */

const twelve: Scene = async function* ({ files }) {
  yield { type: 'think', text: 'Đang tìm chỗ giới hạn số người' };
  yield { type: 'find', words: 'max="8"' };
  const page = files()['index.html'] ?? '';
  if (!page.includes('max="8"')) {
    yield say('Không thấy chỗ giới hạn 8 người trong `index.html`. Có thể chỗ sửa đó đã được hoàn lại.');
    return;
  }
  const done = yield edit('index.html', page.replace('max="8"', 'max="12"'));
  if (!done?.ok) return void (yield say(NO));
  yield TEST;
  yield say('Giờ kéo được tới 12 người. Phép chia không phải sửa gì vì nó nhận số người bất kỳ.');
  yield { type: 'view' };
};

/* Việc mới: giao diện tối */

const dark: Scene = async function* ({ files }) {
  yield { type: 'title', text: 'Giao diện tối cho ca đêm', branch: 'tho/ca-dem' };
  yield { type: 'think', text: 'Đang xem màu đặt ở đâu' };
  yield read('style.css');
  yield read('index.html');
  yield read('table.js');
  const plan = yield {
    type: 'plan',
    lines: ['Thêm bộ màu tối vào `style.css`', 'Đổi sang màu tối khi vào ca đêm', 'Chạy test'],
  };
  if (!plan?.ok) return void (yield say(NO));
  const answer = yield {
    type: 'pick',
    question: 'Vào ca đêm thì đổi màu thế nào?',
    options: ['Bấm nút trên màn hình', 'Tự đổi sau 18 giờ'],
  };
  const button = answer?.picked !== 'Tự đổi sau 18 giờ';

  yield { type: 'at', index: 0 };
  const colors = yield edit(
    'style.css',
    before(
      files()['style.css'],
      'body {',
      `.night {
  --paper: #14161c;
  --ink: #f2f3f5;
  --line: #2b2f38;
}

`,
    ) +
      (button
        ? `
#night {
  margin-left: auto;
  padding: 4px 12px;
  border: 1px solid;
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
}
`
        : ''),
  );
  if (!colors?.ok) return void (yield say(NO));

  yield { type: 'at', index: 1 };
  if (button) {
    yield edit(
      'index.html',
      before(files()['index.html'], '    </header>', '      <button id="night" type="button">Ca đêm</button>\n'),
    );
  }
  yield edit(
    'table.js',
    append(
      files()['table.js'],
      button
        ? `
document.querySelector('#night').addEventListener('click', () => {
  document.body.classList.toggle('night');
});
`
        : `
const hour = new Date().getHours();
document.body.classList.toggle('night', hour >= 18 || hour < 5);
`,
    ),
  );

  yield { type: 'at', index: 2 };
  yield TEST;
  yield { type: 'at', index: 3 };
  yield say(
    button
      ? 'Xong. Bấm **Ca đêm** ở trang xem thử để đổi màu. Mọi màu đều lấy từ biến trong `style.css`, nên chỗ nào thêm sau này cũng tự tối theo.'
      : 'Xong. Từ 18 giờ tới 5 giờ sáng trang tự tối. Ngoài giờ đó bạn sẽ chưa thấy khác gì.',
  );
  yield { type: 'view' };
};

/* Việc mới: tiền thừa. Lần đầu viết sai, test thật bắt được rồi mới sửa. */

const changeCode = (body: string) => `/** Tiền thừa trả khách. Khách đưa thiếu thì chưa có tiền thừa. */
function changeFor(amount, paid) {
  return ${body};
}

`;

const change: Scene = async function* ({ files }) {
  yield { type: 'title', text: 'Tính tiền thừa trả khách', branch: 'tho/tien-thua' };
  yield { type: 'think', text: 'Đang xem cách tính tiền' };
  yield read('bill.js');
  yield read('bill.test.js');
  yield read('index.html');
  const plan = yield {
    type: 'plan',
    lines: ['Viết phép tính tiền thừa trong `bill.js`', 'Viết test cho lúc khách đưa thiếu', 'Thêm ô nhập tiền khách đưa'],
  };
  if (!plan?.ok) return void (yield say(NO));

  yield { type: 'at', index: 0 };
  const first = yield edit('bill.js', before(files()['bill.js'], MONEY, changeCode('paid - amount')));
  if (!first?.ok) return void (yield say(NO));

  yield { type: 'at', index: 1 };
  yield edit(
    'bill.test.js',
    append(
      files()['bill.test.js'],
      `
test('Trả lại đúng tiền thừa', () => {
  equal(changeFor(485000, 500000), 15000);
});

test('Khách đưa thiếu thì không có tiền thừa', () => {
  equal(changeFor(485000, 400000), 0);
});
`,
    ),
  );
  const tested = yield TEST;
  if (!tested?.ok) {
    yield say('Khách đưa thiếu thì phép tính ra số âm. Mình chặn lại ở 0.');
    yield edit('bill.js', (files()['bill.js'] ?? '').replace('return paid - amount', 'return Math.max(0, paid - amount)'));
    yield TEST;
  }

  yield { type: 'at', index: 2 };
  yield edit(
    'index.html',
    before(
      files()['index.html'],
      END,
      `      <section class="paid">
        <label for="paid">Khách đưa</label>
        <input id="paid" inputmode="numeric" value="500000" />
        <p>Thừa <b id="change"></b></p>
      </section>
`,
    ),
  );
  yield edit(
    'table.js',
    append(
      files()['table.js'],
      `
const paid = document.querySelector('#paid');

function showChange() {
  document.querySelector('#change').textContent = money(changeFor(total(dishes), Number(paid.value)));
}

paid.addEventListener('input', showChange);
showChange();
`,
    ),
  );
  yield edit(
    'style.css',
    append(
      files()['style.css'],
      `
.paid {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-top: 20px;
}

.paid input {
  width: 96px;
  padding: 6px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
}

.paid p {
  margin: 0 0 0 auto;
}
`,
    ),
  );
  yield { type: 'at', index: 3 };
  yield say('Xong. Gõ số tiền khách đưa ở trang xem thử là thấy tiền thừa. Bàn này đưa 500.000 ₫ thì thừa 15.000 ₫.');
  yield { type: 'view' };
};

/* Hai việc đang chạy sẵn lúc mở trang */

export const clean: Scene = async function* ({ files }) {
  const old = Object.keys(files()).filter((path) => path.startsWith('img/old/'));
  const size = old.reduce((sum, path) => sum + Number(files()[path].slice(1)), 0) / 1000;
  const done = yield { type: 'run', command: 'rm -r img/old', risky: true, touches: old };
  if (!done?.ok) {
    yield say('Mình giữ nguyên các ảnh đó.');
    return;
  }
  yield TEST;
  yield say(`Đã xóa ${old.length} ảnh, dự án nhẹ đi ${size.toFixed(1).replace('.', ',')} MB. Trang vẫn chạy như cũ.`);
};

export const arrival: Scene = async function* ({ files }) {
  yield { type: 'think', text: 'Đang xem đầu trang' };
  yield read('index.html');
  yield read('table.js');
  yield { type: 'plan', lines: ['Lưu giờ khách vào ở `table.js`', 'Hiện giờ dưới tên bàn', 'Chạy test'] };
  yield { type: 'at', index: 0 };
  yield { type: 'think', text: 'Đang tìm chỗ lưu giờ' };
  yield { type: 'find', words: 'Bàn 5' };
  const page = files()['index.html'];
  yield edit('table.js', `const arrivedAt = '18:20';\n${append(files()['table.js'], `document.querySelector('#arrived').textContent = arrivedAt;\n`)}`);
  yield { type: 'at', index: 1 };
  yield { type: 'think', text: 'Đang đặt giờ vào đầu trang' };
  yield edit(
    'index.html',
    page.replace('      <h1>Bàn 5</h1>\n', '      <h1>Bàn 5</h1>\n      <p>Vào lúc <time id="arrived"></time></p>\n'),
  );
  yield edit('style.css', before(files()['style.css'], 'main {', 'header p {\n  margin: 0;\n}\n\n'));
  yield { type: 'at', index: 2 };
  yield TEST;
  yield { type: 'at', index: 3 };
  yield say('Giờ khách vào đã hiện cạnh tên bàn.');
  yield { type: 'view' };
};

/* Sửa lỗi: đưa lại những chỗ sửa mà phần còn lại đang cần */

const repair: Scene = async function* ({ files, good }) {
  yield { type: 'think', text: 'Đang tìm chỗ hỏng' };
  const tested = yield TEST;
  const lost = Object.keys(good ?? {}).filter((path) => good![path] !== files()[path] && !isBinary(good![path]));
  if (!good || !lost.length) {
    yield say(tested?.ok ? 'Test đạt hết, mình không thấy chỗ nào hỏng.' : unknown('lỗi này'));
    return;
  }
  const names = lost.map((path) => `\`${path}\``).join(', ');
  yield say(`Bản chạy được gần nhất khác bây giờ ở ${names}. Mình đưa ${lost.length > 1 ? 'các tệp đó' : 'tệp đó'} về bản ấy.`);
  for (const path of lost) {
    const done = yield edit(path, good[path]);
    if (!done?.ok) return void (yield say(NO));
  }
  const again = yield TEST;
  yield say(again?.ok ? 'Chạy lại được rồi, test đạt hết.' : 'Vẫn còn test hỏng, bạn xem ở bước cuối phía trên.');
  yield { type: 'view' };
};

const lost: Scene = async function* () {
  yield { type: 'think', text: 'Đang đọc' };
  yield say(unknown('việc này'));
};

/** Các việc có sẵn. Gõ / trong ô nhắn là thấy. */
export const READY: { name: string; text: string; scene: Scene; test: RegExp; project?: string }[] = [
  { name: 'ca-dem', text: 'Thêm giao diện tối cho ca đêm', scene: dark, test: /giao dien toi|ca dem/, project: 'quay' },
  { name: 'tien-thua', text: 'Tính tiền thừa trả khách', scene: change, test: /tien thua|tien thoi/, project: 'quay' },
  { name: 'sua-loi', text: 'Tìm và sửa chỗ đang hỏng', scene: repair, test: /dang hong|sua (loi|test)|bi loi/ },
];

export function sceneFor(text: string, project: string, notes: Note[]): Scene {
  if (notes.length) {
    if (!text) return readNotes;
    // Nhận xét gửi kèm một câu thì làm cả hai
    const rest = sceneFor(text, project, []);
    return async function* (now) {
      yield* readNotes(now);
      yield* rest(now);
    };
  }
  const words = simple(text).toLowerCase();
  if (/12 nguoi/.test(words)) return twelve;
  return READY.find((one) => (!one.project || one.project === project) && one.test.test(words))?.scene ?? lost;
}

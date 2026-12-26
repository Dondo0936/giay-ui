import { diffFile } from './diff';
import { splitFiles } from './script';
import type { Files, Job, State, Step } from './tho';

/* Dự án và việc mẫu. Đổi sang sản phẩm của bạn ở đây. */

const raw = import.meta.glob<string>('./mau/**/*', { query: '?raw', import: 'default', eager: true });
const folder = (name: string): Files =>
  Object.fromEntries(
    Object.entries(raw).flatMap(([path, text]) => {
      const root = `./mau/${name}/`;
      return path.startsWith(root) ? [[path.slice(root.length), text]] : [];
    }),
  );

/** Ảnh ghi là "\0" kèm số KB, xem isBinary. */
const QUAY: Files = {
  ...folder('quay'),
  'img/old/banner-tet-2024.png': '\x002140',
  'img/old/banner-trung-thu.png': '\x001870',
  'img/old/logo-cu.png': '\x00320',
  'img/old/menu-chup.jpg': '\x001460',
  'img/old/qr-thu.png': '\x00310',
};
const MENU = folder('menu-qr');

const minutes = (n: number) => Date.now() - n * 60_000;

const LATER = { mode: 'edits', model: 'master' } as const;
const EMPTY = { kept: [], notes: [], todo: [], commits: [], queue: [], always: [] };

export function sample(): State {
  const split = splitFiles(QUAY);
  const menu = { ...MENU, 'index.html': MENU['index.html'].replace('<h1>Menu cuối tuần</h1>', '<h1>Món cuối tuần</h1>') };

  let id = 0;
  const step = (kind: Step['kind'], what: string, more: Partial<Step> = {}): Step => ({
    id: `mau-${++id}`,
    kind,
    what,
    state: 'done',
    ...more,
  });
  const edited = (path: string) => {
    const { add, del } = diffFile(path, QUAY[path], split[path])!;
    return step('edit', path, { add, del });
  };
  const lineOf = (path: string, words: string) => split[path].split('\n').findIndex((line) => line.includes(words));
  const tests = diffFile('bill.test.js', QUAY['bill.test.js'], split['bill.test.js'])!;

  const jobs: Job[] = [
    {
      ...LATER,
      ...EMPTY,
      id: 'chia-tien',
      project: 'quay',
      title: 'Chia tiền theo đầu người',
      branch: 'tho/chia-tien',
      main: QUAY,
      head: QUAY,
      now: split,
      good: split,
      kept: tests.patches.map((one) => one.key),
      notes: [
        {
          id: 'nx-mau',
          path: 'bill.js',
          at: lineOf('bill.js', 'const extra'),
          text: 'Số 1000 lặp lại nhiều quá, đặt tên cho nó đi',
          state: 'draft',
        },
      ],
      state: 'idle',
      hint: 'Cho chia tới 12 người',
      at: minutes(4),
      turns: [
        {
          id: 'luot-mau',
          at: minutes(6),
          text: 'Khách hay chia tiền theo đầu người. Thêm chỗ chọn số người rồi hiện mỗi người trả bao nhiêu, làm tròn tới 1.000 ₫.',
          before: QUAY,
          parts: [
            {
              kind: 'steps',
              done: true,
              steps: [step('read', 'index.html'), step('read', 'table.js'), step('read', 'bill.js'), step('read', 'bill.test.js')],
            },
            {
              kind: 'text',
              text: 'Tổng tiền tính ở `bill.js`, tách khỏi phần vẽ màn hình. Mình viết phép chia ở đó để thử được bằng test, rồi mới vẽ.',
            },
            {
              kind: 'steps',
              done: true,
              steps: [
                step('edit', 'bill.js', { add: 5, del: 0 }),
                edited('bill.test.js'),
                step('run', 'pnpm test', {
                  state: 'failed',
                  out: 'đạt   Cộng đúng tiền các món\nđạt   Viết tiền kiểu Việt Nam\nhỏng  Chia xong cộng lại vẫn đủ tiền\n      nhận được 484000, cần 485000\nhỏng  Phần lẻ dồn cho người đầu\n      nhận được [121000,121000,121000,121000], cần [122000,121000,121000,121000]\n\n2 test hỏng, 2 đạt',
                }),
                step('edit', 'bill.js', { add: 3, del: 1 }),
                step('run', 'pnpm test', {
                  out: 'đạt   Cộng đúng tiền các món\nđạt   Viết tiền kiểu Việt Nam\nđạt   Chia xong cộng lại vẫn đủ tiền\nđạt   Phần lẻ dồn cho người đầu\n\n4 test đạt',
                }),
                edited('index.html'),
                edited('table.js'),
                edited('style.css'),
              ],
            },
            {
              kind: 'text',
              text: 'Xong. Bàn 5 hết 485.000 ₫, chia 4 người thì một người trả 122.000 ₫, ba người còn lại 121.000 ₫.\n\nLần đầu mình chỉ làm tròn xuống nên cộng lại thiếu 1.000 ₫, test bắt được. Giờ phần lẻ dồn cho những người đầu.',
            },
            { kind: 'view' },
          ],
        },
      ],
    },
    {
      ...LATER,
      ...EMPTY,
      id: 'don-anh',
      project: 'quay',
      title: 'Xóa ảnh không dùng',
      branch: 'tho/xoa-anh',
      main: QUAY,
      head: QUAY,
      now: QUAY,
      state: 'idle',
      at: minutes(1),
      turns: [
        {
          id: 'luot-anh',
          at: minutes(2),
          text: 'Thư mục img nặng quá, xóa mấy ảnh không còn dùng đi',
          before: QUAY,
          parts: [
            {
              kind: 'steps',
              done: true,
              steps: [step('run', 'ls img/old', { out: 'banner-tet-2024.png\nbanner-trung-thu.png\nlogo-cu.png\nmenu-chup.jpg\nqr-thu.png' }), step('find', 'img/old', { out: '' })],
            },
            { kind: 'text', text: 'Không tệp nào gọi tới 5 ảnh trong `img/old`, nên xóa được cả thư mục.' },
          ],
        },
      ],
    },
    {
      ...LATER,
      ...EMPTY,
      id: 'gio-vao',
      project: 'quay',
      title: 'Hiện giờ khách vào bàn',
      branch: 'tho/gio-vao',
      main: QUAY,
      head: QUAY,
      now: QUAY,
      state: 'idle',
      at: minutes(0),
      turns: [
        { id: 'luot-gio', at: minutes(0), text: 'Hiện giờ khách vào ngay cạnh tên bàn', before: QUAY, parts: [] },
      ],
    },
    {
      ...LATER,
      ...EMPTY,
      id: 'ten-menu',
      project: 'menu-qr',
      title: 'Đổi tên menu cuối tuần',
      branch: 'tho/ten-menu',
      main: MENU,
      head: menu,
      now: menu,
      state: 'idle',
      at: minutes(60 * 26),
      commits: [{ id: '4c1f0be', text: 'Đổi tên menu cuối tuần', at: minutes(60 * 26) }],
      pull: { number: 7, state: 'merged' },
      turns: [
        {
          id: 'luot-menu',
          at: minutes(60 * 26),
          text: 'Đổi "Menu cuối tuần" thành "Món cuối tuần"',
          before: MENU,
          parts: [
            { kind: 'steps', done: true, steps: [step('edit', 'index.html', { add: 1, del: 1 })] },
            { kind: 'text', text: 'Đã đổi ở `index.html`.' },
            { kind: 'view' },
          ],
        },
      ],
    },
  ];

  return {
    jobs,
    projects: { quay: { name: 'quay', files: QUAY }, 'menu-qr': { name: 'menu-qr', files: menu } },
    open: 'chia-tien',
  };
}

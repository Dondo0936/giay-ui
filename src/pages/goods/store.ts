import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import type { Goods } from './goods';
import { sampleGoods } from './sample';

/* Hàng hóa nằm trong trình duyệt của người xem. Mở hai cửa sổ thì hai bên thấy cùng một danh sách. */

const KEY = 'giay-ui:hang-hoa';
const listeners = new Set<() => void>();

const read = (): Goods[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (Array.isArray(saved) && saved.every((one) => one?.variants && one.units && one.options)) return saved;
  } catch {
    // Chưa lưu lần nào, hoặc dữ liệu đã hỏng
  }
  return sampleGoods();
};
let list = read();

const tell = () => listeners.forEach((run) => run());
window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return;
  list = read();
  tell();
});

function write(next: Goods[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    toast.error('Trình duyệt hết chỗ lưu. Bỏ bớt ảnh rồi lưu lại.');
    return false;
  }
  list = next;
  tell();
  return true;
}

export const useGoods = () =>
  useSyncExternalStore(
    (run) => {
      listeners.add(run);
      return () => void listeners.delete(run);
    },
    () => list,
  );
export const allGoods = () => list;

/** Thêm mới hoặc ghi đè, mỗi lần lưu tăng một phiên bản. */
export const save = (goods: Goods) =>
  write([
    { ...goods, version: goods.version + 1, updated: Date.now() },
    ...list.filter((one) => one.id !== goods.id),
  ]);

export const patch = (ids: string[], change: Partial<Goods>) =>
  write(
    list.map((one) =>
      ids.includes(one.id) ? { ...one, ...change, version: one.version + 1, updated: Date.now() } : one,
    ),
  );

export const remove = (ids: string[]) => write(list.filter((one) => !ids.includes(one.id)));

/**
 * Đưa hàng về như trước khi bấm. Món đã xóa thì thêm lại.
 * Món nào sửa tiếp sau đó thì chỉ trả đúng chỗ vừa đổi, phần sửa sau vẫn giữ.
 */
export const putBack = (old: Goods[], field?: keyof Goods) =>
  write([
    ...old.map((before) => {
      const now = list.find((one) => one.id === before.id);
      if (!now) return before;
      if (!field) return now;
      if (now.version === before.version + 1) return before;
      return { ...now, [field]: before[field], version: now.version + 1, updated: Date.now() };
    }),
    ...list.filter((one) => !old.some((before) => before.id === one.id)),
  ]);

export const startOver = () => write(sampleGoods());

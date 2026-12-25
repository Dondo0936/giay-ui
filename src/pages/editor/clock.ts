import { useSyncExternalStore } from 'react';

/** Đồng hồ của phim. Nằm ngoài React, để lúc phát chỉ những chỗ cần giờ mới phải vẽ lại. */
export type Clock = {
  get: () => number;
  set: (time: number) => void;
  listen: (call: () => void) => () => void;
};

export function makeClock(time: number): Clock {
  const calls = new Set<() => void>();
  return {
    get: () => time,
    set(next) {
      if (next === time) return;
      time = next;
      for (const call of calls) call();
    },
    listen(call) {
      calls.add(call);
      return () => calls.delete(call);
    },
  };
}

/** Theo dõi một điều tính ra từ giờ. Điều đó không đổi thì không vẽ lại. */
export const useTime = <T extends string | number | boolean | undefined>(clock: Clock, read: (time: number) => T) =>
  useSyncExternalStore(clock.listen, () => read(clock.get()));

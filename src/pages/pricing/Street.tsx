import { useState, type CSSProperties } from 'react';

// Tên tệp là số cửa hàng: 0 là gánh hàng rong, 1–7 là từng căn nhà.
const IMAGES = Object.values(
  import.meta.glob<string>('../../assets/pho/*.webp', { eager: true, import: 'default', query: '?url' }),
);

/** Phố giấy đứng trên hàng số: chọn tới số nào thì nhà dựng lên tới đó. Bấm vào nhà cũng là chọn số. */
export function Street({ name, shops }: { name: string; shops: number }) {
  // Nhớ số trước đó để các căn lần lượt dựng lên, hoặc gập xuống, từ chỗ đang đứng.
  const [move, setMove] = useState({ from: 0, to: shops });
  if (move.to !== shops) setMove({ from: move.to, to: shops });

  return (
    <div className="pho">
      {IMAGES.map((src, lot) => {
        const turn = lot > move.from ? (lot - move.from - 1) * 60 : (move.from - lot) * 35;
        return (
          <label
            key={src}
            htmlFor={`${name}-${lot}`}
            data-on={lot <= shops}
            style={{ '--tre': `${turn}ms` } as CSSProperties}
          >
            <img src={src} alt="" />
          </label>
        );
      })}
    </div>
  );
}

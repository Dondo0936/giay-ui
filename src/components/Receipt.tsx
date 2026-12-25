import { PaperTexture } from '@paper-design/shaders-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './receipt.css';

/** note: giấy ô ly viết tay. till: giấy in từ máy tính tiền. invoice: hóa đơn đỏ có đóng mộc. */
export type BillKind = 'note' | 'till' | 'invoice';

/** Tờ hóa đơn treo dưới khe máy in. Đổi loại thì tờ cũ rút đi rồi tờ mới mới chạy ra. */
export function Receipt({ children, label, kind }: { children: ReactNode; label: string; kind: BillKind }) {
  const paper = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(kind);

  // Tờ cũ giữ nguyên chữ của nó cho tới khi rút đi hết
  const written = useRef(children);
  useEffect(() => {
    if (kind === shown) written.current = children;
  });

  useEffect(() => {
    if (kind === shown) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const leave = paper.current!.animate(
      shown === 'note' ? { translate: '0 40px', rotate: '5deg', opacity: 0 } : { translate: '0 -104%' },
      { duration: still ? 0 : 200, easing: 'ease-in', fill: 'forwards' },
    );
    leave.onfinish = () => setShown(kind);
    return () => leave.cancel();
  }, [kind, shown]);

  return (
    <section className="hoadon" aria-label={label} data-kind={shown}>
      <div className="hoadon__khe" aria-hidden="true" />
      <div className="hoadon__cua">
        <div className="hoadon__to" ref={paper}>
          <div className="hoadon__bong" aria-hidden="true">
            <div className="hoadon__mat">
              {/* Mặt giấy là shader Paper Texture, đứng yên và không màu */}
              <PaperTexture
                className="hoadon__van"
                fit="cover"
                scale={1}
                colorBack="#ffffff"
                colorPaper="#ffffff"
                colorShadow="#d6d6d6"
                distortion={0}
                roughness={0.12}
                roughnessSize={0.2}
                fiber={0.22}
                fiberSize={0.4}
                folds={0}
                wrinkles={0.2}
                wrinkleSize={0.8}
                crumples={0}
                drops={0}
              />
              {shown === 'invoice' && <Rosette />}
            </div>
          </div>
          {kind === shown ? children : written.current}
          {shown === 'invoice' && <Stamp />}
        </div>
      </div>
    </section>
  );
}

// Hoa văn chống giả: nhiều đường cong giống nhau, mỗi đường lệch pha một chút
const ROSETTE = Array.from({ length: 14 }, (_, line) => {
  const points = Array.from({ length: 361 }, (_, degree) => {
    const angle = (degree * Math.PI) / 180;
    const radius = 118 + 46 * Math.sin(9 * angle + (line * Math.PI) / 7) + 22 * Math.cos(18 * angle);
    return `${(200 + radius * Math.cos(angle)).toFixed(1)} ${(200 + radius * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
}).join('');

function Rosette() {
  return (
    <svg className="hoadon__hoa" viewBox="0 0 400 400">
      <path d={ROSETTE} />
    </svg>
  );
}

function Stamp() {
  return (
    <svg className="hoadon__moc" viewBox="0 0 100 100" role="img" aria-label="Đã gồm thuế">
      <circle cx="50" cy="50" r="47" strokeWidth="3" />
      <circle cx="50" cy="50" r="40.5" strokeWidth="1.2" />
      <text x="50" y="46">
        Đã gồm
      </text>
      <text x="50" y="66">
        thuế
      </text>
    </svg>
  );
}

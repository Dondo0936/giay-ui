import type { CSSProperties } from 'react';
import ca from '../../assets/mat-na/ca.webp';
import coc from '../../assets/mat-na/coc.webp';
import cop from '../../assets/mat-na/cop.webp';
import ga from '../../assets/mat-na/ga.webp';
import meo from '../../assets/mat-na/meo.webp';
import tho from '../../assets/mat-na/tho.webp';
import trau from '../../assets/mat-na/trau.webp';
import voi from '../../assets/mat-na/voi.webp';
import { botOf, type Bot, type Mood, type Shape } from './hoi';

/** Chỗ đặt mắt trên từng mặt nạ, tính theo phần trăm: tâm giữa hai mắt, khoảng cách tới mỗi mắt, cỡ mắt. */
export const SHAPES: Record<Shape, { name: string; image: string; x: number; y: number; gap: number; r: number }> = {
  cop: { name: 'Hổ', image: cop, x: 49, y: 43, gap: 16, r: 7 },
  trau: { name: 'Trâu', image: trau, x: 49.5, y: 45, gap: 11, r: 6.2 },
  meo: { name: 'Mèo', image: meo, x: 50, y: 51, gap: 18, r: 7.6 },
  tho: { name: 'Thỏ', image: tho, x: 49.5, y: 65, gap: 12, r: 6.4 },
  ga: { name: 'Gà', image: ga, x: 50, y: 57, gap: 14, r: 6.8 },
  coc: { name: 'Cóc', image: coc, x: 49, y: 23, gap: 28.5, r: 8 },
  ca: { name: 'Cá chép', image: ca, x: 50.5, y: 54, gap: 12.5, r: 6.8 },
  voi: { name: 'Voi', image: voi, x: 49, y: 39, gap: 12.5, r: 6.4 },
};

type Props = { shape: Shape; color: string; mood?: Mood; size?: number; talk?: boolean };

/** Mặt nạ giấy bồi. Tờ giấy nhuộm màu nằm dưới, bóng nếp gấp nhân lên trên, đôi mắt vẽ sau cùng. */
export function Mask({ shape, color, mood = 'idle', size = 36, talk }: Props) {
  const { image, x, y, gap, r } = SHAPES[shape];
  const shut = mood === 'sleep' || mood === 'done';
  const style = {
    '--co': `${size}px`,
    '--mau': color,
    '--hinh': `url("${image}")`,
    // Mỗi mặt nạ chớp mắt một nhịp riêng
    '--tre': `${-(x * 7 + y * 3 + size) % 5}s`,
  } as CSSProperties;
  return (
    <span className="mat" data-mood={mood} data-talk={talk || undefined} style={style} aria-hidden="true">
      <i />
      <svg viewBox="0 0 100 100">
        {[x - gap, x + gap].map((at) =>
          shut ? (
            <path
              key={at}
              className="mat__nham"
              d={
                mood === 'sleep'
                  ? `M${at - r} ${y} q${r} ${r * 1.1} ${2 * r} 0`
                  : `M${at - r} ${y + r * 0.4} q${r} ${-r * 1.7} ${2 * r} 0`
              }
            />
          ) : (
            <g key={at} className="mat__mat" style={{ transformOrigin: `${at}px ${y}px` }}>
              <ellipse cx={at} cy={y} rx={r} ry={r * 1.14} fill="#fff" />
              <g className="mat__nguoi">
                <circle cx={at} cy={y} r={r * 0.58} fill="#151515" />
                <circle cx={at + r * 0.2} cy={y - r * 0.22} r={r * 0.18} fill="#fff" />
              </g>
            </g>
          ),
        )}
      </svg>
    </span>
  );
}

/** Mặt của một trợ lý, hoặc ba mặt chụm lại nếu là nhóm. */
export function Face({ bot, size = 36, still }: { bot: Bot; size?: number; still?: boolean }) {
  if (!bot.members) return <Mask shape={bot.shape} color={bot.color} mood={still ? 'idle' : bot.mood} size={size} />;
  const members = bot.members
    .map(botOf)
    .filter((one) => one !== undefined)
    .slice(0, 3);
  if (members.length < 2) {
    const { shape, color, mood } = members[0] ?? bot;
    return <Mask shape={shape} color={color} mood={still ? 'idle' : mood} size={size} />;
  }
  return (
    <span className="chum" style={{ width: size, height: size }}>
      {members.map((one) => (
        <Mask key={one.id} shape={one.shape} color={one.color} mood={one.mood} size={size * 0.58} />
      ))}
    </span>
  );
}

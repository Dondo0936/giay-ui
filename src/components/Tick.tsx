import './tick.css';

/** Dấu tích tự vẽ nét khi `on` chuyển thành true. */
export function Tick({ on = true, delay = 0 }: { on?: boolean; delay?: number }) {
  return (
    <svg className="tick" data-on={on} style={{ transitionDelay: `${on ? delay : 0}ms` }} viewBox="0 0 16 16" aria-hidden="true">
      <path pathLength={1} d="M3 8.5 6.5 12 13 4.5" />
    </svg>
  );
}
